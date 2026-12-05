"""Single-process MVP API backed by the existing local Project store."""
from collections import deque
from contextlib import contextmanager
import fcntl
import hashlib
import json
import logging
import os
from pathlib import Path
import secrets
import shutil
import threading
import time
import uuid

from fastapi import FastAPI, File, Header, HTTPException, UploadFile
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from ai_review import AIError, analyze, structured_response
from drafting import DraftInput, OptionsInput, generate_draft, generate_options
from extract_text import ExtractionError, MAX_UPLOAD_BYTES, extract_text
from review_models import DocumentSet, RecheckInput, ReviewInput
from sync import Project, ROOT, ReviewValidationError, SyncError, atomic_write, json_text

logger = logging.getLogger("uvicorn.error")


class BodyLimit:
    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            return await self.app(scope, receive, send)
        messages = []
        size = 0
        limit = MAX_UPLOAD_BYTES + 65536 if scope["path"] == "/api/extract-text" else 256000
        while True:
            message = await receive()
            if message["type"] == "http.disconnect":
                return
            size += len(message.get("body", b""))
            if size > limit:
                return await JSONResponse({"detail": "입력 크기가 너무 큽니다."}, 413)(scope, receive, send)
            messages.append(message)
            if not message.get("more_body", False):
                break
        iterator = iter(messages)

        async def replay():
            return next(iterator, {"type": "http.disconnect"})

        await self.app(scope, replay, send)


def create_app(data_dir=None, reviewer=analyze, generate=structured_response):
    app = FastAPI(title="기획이음 검토 API")
    root = Path(data_dir or os.environ.get("DATA_DIR", ROOT / "data" / "web")).resolve()
    root.mkdir(parents=True, exist_ok=True, mode=0o700)
    calls = deque()
    gate = threading.Lock()
    extraction_gate = threading.Lock()
    max_calls = int(os.environ.get("MAX_CALLS_PER_HOUR", "30"))
    app.add_middleware(BodyLimit)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=os.environ.get("FRONTEND_ORIGINS", "http://localhost:5173").split(","),
        allow_methods=["GET", "POST"], allow_headers=["Content-Type", "Authorization"],
    )

    @app.exception_handler(RequestValidationError)
    async def invalid_input(request, error):
        # Pydantic's default errors include the submitted document text.
        if request.url.path == "/api/extract-text":
            return JSONResponse({"detail": "추출할 파일을 첨부해 주세요."}, 422)
        if request.url.path.endswith(("/decision-options", "/draft-edits")):
            return JSONResponse({"detail": "선택한 안건과 결정 입력을 확인해 주세요."}, 422)
        return JSONResponse({"detail": "기준 문서 1개와 검토 문서 1~4개가 필요합니다. 문서 이름과 길이(8~30,000자)를 확인해 주세요."}, 422)

    @contextmanager
    def admission():
        if not gate.acquire(blocking=False):
            raise HTTPException(409, "다른 검토가 진행 중입니다. 잠시 후 다시 시도해 주세요.")
        try:
            # Serialize writes across processes; hourly quota assumes one server process.
            with (root / ".api-lock").open("a") as lock:
                try:
                    fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
                except BlockingIOError:
                    raise HTTPException(409, "다른 검토가 진행 중입니다.")
                now = time.monotonic()
                while calls and calls[0] <= now - 3600:
                    calls.popleft()
                if len(calls) >= max_calls:
                    raise HTTPException(429, "서버의 시간당 검토 한도에 도달했습니다.")
                calls.append(now)
                yield
        finally:
            gate.release()

    def authorize(workspace_id, authorization):
        if not isinstance(workspace_id, str) or len(workspace_id) != 32 or any(c not in "0123456789abcdef" for c in workspace_id):
            raise HTTPException(404, "검토 공간을 찾을 수 없습니다.")
        folder = root / workspace_id
        meta = folder / "access.json"
        if not meta.exists():
            raise HTTPException(404, "검토 공간을 찾을 수 없습니다.")
        token = authorization.removeprefix("Bearer ") if authorization else ""
        expected = json.loads(meta.read_text())["token_hash"]
        if not token or not secrets.compare_digest(hashlib.sha256(token.encode()).hexdigest(), expected):
            raise HTTPException(404, "검토 공간을 찾을 수 없습니다.")
        return Project(folder)

    roles = {"base": "기준 문서", "target": "검토 문서"}

    def add_document(project, doc_id, text, title, role="서비스 기획자"):
        if len(text.strip()) < 8:
            raise HTTPException(422, "문서는 공백을 제외한 8자 이상이어야 합니다.")
        source = project.path / (doc_id + ".txt")
        atomic_write(source, text)
        project.add(doc_id, source, title=title, role=role)

    def run_review(project):
        info = project.review()
        try:
            result = reviewer(info["request"])
            atomic_write(Path(info["result_path"]), json_text(result))
            project.apply(info["result_path"])
        except AIError as error:
            logger.warning("Review %s: %s", info["review_id"], error)
            raise HTTPException(error.status, str(error)) from error
        except ReviewValidationError as error:
            logger.warning("Review %s rejected: %s", info["review_id"], error)
            raise HTTPException(502, f"검토 결과 검증 실패 · {error}") from error
        except (SyncError, ValueError, KeyError, TypeError) as error:
            logger.warning("Review %s could not be applied (%s)", info["review_id"], type(error).__name__)
            raise HTTPException(502, "검토 결과를 반영하지 못했습니다. 다시 검토해 주세요.") from error
        return output(project, info["review_id"])

    def output(project, review_id):
        folder = project.path / "reviews" / review_id
        result = json.loads((folder / "accepted-result.json").read_text())
        with project.locked() as state:
            issues = list(state["issues"].values())
        return {"workspace_id": project.path.name, "review_id": review_id,
                "coverage": result["coverage"], "limitations": result["limitations"],
                "findings": result["findings"], "resolutions": result["resolutions"],
                "issues": issues, "changes": result["changes"]}

    def drafting_context(project, review_id, keys):
        with project.locked() as state:
            if (not state["applied_reviews"] or state["applied_reviews"][-1] != review_id
                    or state["last_review_revision"] != state["revision"]):
                raise HTTPException(409, "최신 검토 결과에서 다시 시도해 주세요.")
            documents = [
                {"id": doc["id"], "name": doc["title"],
                 "role": "base" if doc["role"] == roles["base"] or
                                   (doc["id"] == "minutes" and doc["role"] == "서비스 기획자") else "target",
                 "text": project.content(doc, doc["current"])}
                for doc in state["documents"].values() if doc["active"]
            ]
        result = json.loads((project.path / "reviews" / review_id / "accepted-result.json").read_text())
        findings = {finding["key"]: finding for finding in result["findings"]}
        if len(set(keys)) != len(keys) or any(key not in findings for key in keys):
            raise HTTPException(422, "이번 검토에서 확인한 안건을 한 번씩 선택해 주세요.")
        return documents, [findings[key] for key in keys]

    @app.post("/api/reviews/{workspace_id}/decision-options")
    def decision_options(workspace_id: str, body: OptionsInput, authorization: str | None = Header(default=None)):
        project = authorize(workspace_id, authorization)
        with admission():
            try:
                documents, findings = drafting_context(project, body.review_id, body.findings)
                return generate_options(generate, documents, findings)
            except AIError as error:
                raise HTTPException(error.status, str(error)) from error
            except (SyncError, ValueError) as error:
                raise HTTPException(502, "결정 보기를 검증하지 못했어요. 다시 시도해 주세요.") from error

    @app.post("/api/reviews/{workspace_id}/draft-edits")
    def draft_edits(workspace_id: str, body: DraftInput, authorization: str | None = Header(default=None)):
        project = authorize(workspace_id, authorization)
        decisions = [{"finding": decision.finding, "text": decision.text.strip()} for decision in body.decisions]
        if any(not decision["text"] for decision in decisions):
            raise HTTPException(422, "결정 내용을 입력해 주세요.")
        with admission():
            try:
                documents, findings = drafting_context(project, body.review_id, [d["finding"] for d in decisions])
                return generate_draft(generate, documents, findings, decisions)
            except AIError as error:
                raise HTTPException(error.status, str(error)) from error
            except (SyncError, ValueError) as error:
                raise HTTPException(502, "수정안을 검증하지 못했어요. 다시 시도해 주세요.") from error

    @app.post("/api/extract-text")
    def extract(file: UploadFile = File()):
        if not extraction_gate.acquire(blocking=False):
            raise HTTPException(409, "다른 파일을 읽고 있어요. 잠시 후 다시 시도해 주세요.")
        try:
            return {"text": extract_text(file.filename or "", file.file.read(MAX_UPLOAD_BYTES + 1))}
        except ExtractionError as error:
            raise HTTPException(error.status, str(error)) from error
        finally:
            extraction_gate.release()

    @app.get("/api/health")
    def health():
        return {"status": "ok", "ai_configured": bool(os.environ.get("OPENAI_API_KEY") and os.environ.get("OPENAI_MODEL"))}

    @app.post("/api/reviews", status_code=201)
    def review(body: ReviewInput | DocumentSet):
        with admission():
            workspace_id = uuid.uuid4().hex
            project = Project(root / workspace_id)
            project.init("회의록·기획안 검토")
            token = secrets.token_urlsafe(32)
            atomic_write(project.path / "access.json", json_text({"token_hash": hashlib.sha256(token.encode()).hexdigest()}))
            try:
                if isinstance(body, DocumentSet):
                    for doc in body.documents:
                        add_document(project, doc.id, doc.text, doc.name.strip(), roles[doc.role])
                else:
                    add_document(project, "minutes", body.minutes, "지난 회의록")
                    add_document(project, "plan", body.plan, "최신 기획안")
                result = run_review(project)
            except Exception:
                shutil.rmtree(project.path)
                raise
            return {**result, "access_token": token}

    @app.post("/api/reviews/{workspace_id}/recheck")
    def recheck(workspace_id: str, body: RecheckInput | DocumentSet, authorization: str | None = Header(default=None)):
        project = authorize(workspace_id, authorization)
        with admission():
            with project.locked() as state:
                existing = {doc["id"]: (doc["title"], doc["role"])
                            for doc in state["documents"].values() if doc["active"]}
            if isinstance(body, DocumentSet):
                submitted = {doc.id: (doc.name.strip(), roles[doc.role]) for doc in body.documents}
                if submitted != existing:
                    raise HTTPException(422, "재검토에서는 같은 문서의 수정본을 입력해 주세요.")
                for doc in body.documents:
                    add_document(project, doc.id, doc.text, doc.name.strip(), roles[doc.role])
            else:
                if existing != {"minutes": ("지난 회의록", "서비스 기획자"),
                                "plan": ("최신 기획안", "서비스 기획자")}:
                    raise HTTPException(422, "이 검토 공간에는 문서 배열이 필요합니다.")
                add_document(project, "plan", body.plan, "최신 기획안")
            return run_review(project)

    return app


app = create_app()
