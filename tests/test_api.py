"""API regression tests with synthetic model answers, not AI accuracy tests."""
import json
import os
from pathlib import Path
import tempfile
import threading
import unittest
from unittest.mock import patch

from fastapi.testclient import TestClient

from ai_review import AIError, analyze
from api import create_app
from review_models import ReviewResult

MINUTES = "회원가입 시 전화번호는 선택 항목으로 한다."
CONFLICT = "회원가입 시 전화번호는 필수 입력 항목이다."
FIXED = "회원가입 시 전화번호는 선택 입력 항목이다."


def answer(request):
    folder = Path(request).parent
    bundle = json.loads((folder / "bundle.json").read_text())
    result = json.loads((folder / "result-template.json").read_text())
    result.update(coverage="complete", limitations=["가상 응답"], reviewed_documents=[
        {"document": d["id"], "version": d["current"], "sha256": d["versions"][str(d["current"])]["sha256"]}
        for d in bundle["documents"]])
    evidence = [{"document": d["id"], "version": d["current"],
                 "quote": d["versions"][str(d["current"])]["text"]} for d in bundle["documents"]]
    if any(CONFLICT == e["quote"] for e in evidence):
        result["findings"] = [{"key": "phone-optional", "kind": "conflict", "severity": "medium",
                               "title": "전화번호 조건 불일치", "detail": "선택과 필수가 다릅니다.",
                               "action": "전화번호를 선택으로 반영할까요?", "roles": ["서비스 기획자"], "evidence": evidence}]
    else:
        result["resolutions"] = [{"issue_id": key, "reason": "현재 기획안을 수정했습니다.", "evidence": evidence}
                                 for key, issue in bundle["issues"].items() if issue["status"] != "resolved"]
    return ReviewResult.model_validate(result).model_dump()


class APITests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.client = TestClient(create_app(self.tmp.name, reviewer=answer))

    def create(self):
        response = self.client.post("/api/reviews", json={"minutes": MINUTES, "plan": CONFLICT})
        self.assertEqual(response.status_code, 201, response.text)
        return response.json()

    def test_review_and_recheck_resolves_same_issue(self):
        result = self.create()
        self.assertEqual(result["issues"][0]["status"], "open")
        response = self.client.post(f"/api/reviews/{result['workspace_id']}/recheck", json={"plan": FIXED},
                                    headers={"Authorization": "Bearer " + result["access_token"]})
        self.assertEqual(response.status_code, 200, response.text)
        self.assertEqual(response.json()["issues"][0]["status"], "resolved")
        self.assertEqual(response.json()["resolutions"][0]["issue_id"], result["issues"][0]["id"])

    def test_document_set_rechecks_base_and_preserves_issue_identity(self):
        documents = [
            {"id": "meeting", "name": "결정 기록", "role": "base", "text": CONFLICT},
            {"id": "plan", "name": "기획안", "role": "target", "text": FIXED},
            {"id": "spec", "name": "API 명세", "role": "target", "text": FIXED},
        ]
        response = self.client.post("/api/reviews", json={"documents": documents})
        self.assertEqual(response.status_code, 201, response.text)
        result = response.json()
        url = f"/api/reviews/{result['workspace_id']}/recheck"
        headers = {"Authorization": "Bearer " + result["access_token"]}
        self.assertEqual(self.client.post(url, headers=headers, json={"documents": documents[:-1]}).status_code, 422)
        self.assertEqual(self.client.post(url, headers=headers, json={"plan": FIXED}).status_code, 422)
        documents[0]["text"] = MINUTES
        response = self.client.post(url, headers=headers, json={"documents": documents})
        self.assertEqual(response.status_code, 200, response.text)
        resolution = response.json()["resolutions"][0]
        self.assertEqual(resolution["issue_id"], result["issues"][0]["id"])
        self.assertEqual({ref["document"]: ref["version"] for ref in resolution["evidence"]},
                         {"meeting": 2, "plan": 1, "spec": 1})

    def test_document_set_rejects_duplicate_ids_and_extra_base(self):
        base = {"id": "meeting", "name": "결정 기록", "role": "base", "text": MINUTES}
        other = {"id": "spec", "name": "명세", "role": "target", "text": FIXED}
        for invalid in [[base, {**other, "id": "meeting"}], [base, {**other, "role": "base"}]]:
            self.assertEqual(self.client.post("/api/reviews", json={"documents": invalid}).status_code, 422)

    def test_options_and_draft_use_latest_authenticated_review_and_validate_source(self):
        incorrect = False

        def generate(instructions, input_text, result_model):
            request = json.loads(input_text)
            self.assertEqual([doc["text"] for doc in request["documents"]], [MINUTES, CONFLICT])
            key = request["findings"][0]["key"]
            if result_model.__name__ == "OptionsResult":
                return {"items": [{"finding": key, "options": [{"label": "선택으로 결정", "hint": "기획안 수정"}]}]}
            self.assertEqual(request["decisions"], [{"finding": key, "text": "선택으로 결정"}])
            return {"edits": [{"document": "plan", "finding": key, "kind": "replace", "line": 0,
                               "before": MINUTES if incorrect else CONFLICT, "after": FIXED}], "notes": []}

        result = self.create()
        self.client = TestClient(create_app(self.tmp.name, reviewer=answer, generate=generate))
        api = f"/api/reviews/{result['workspace_id']}"
        headers = {"Authorization": "Bearer " + result["access_token"]}
        key = result["findings"][0]["key"]
        options = {"review_id": result["review_id"], "findings": [key]}
        draft = {"review_id": result["review_id"], "decisions": [{"finding": key, "text": "선택으로 결정"}]}
        self.assertEqual(self.client.post(api + "/draft-edits", json=draft).status_code, 404)
        reply = self.client.post(api + "/decision-options", headers=headers, json=options)
        self.assertEqual(reply.status_code, 200, reply.text)
        self.assertEqual(reply.json()["items"][0]["options"][0]["label"], "선택으로 결정")
        draft_reply = self.client.post(api + "/draft-edits", headers=headers, json=draft)
        self.assertEqual(draft_reply.status_code, 200, draft_reply.text)
        self.assertEqual(draft_reply.json()["edits"][0]["after"], FIXED)
        incorrect = True
        self.assertEqual(self.client.post(api + "/draft-edits", headers=headers, json=draft).status_code, 502)
        self.assertEqual(self.client.post(api + "/recheck", headers=headers, json={"plan": FIXED}).status_code, 200)
        self.assertEqual(self.client.post(api + "/draft-edits", headers=headers, json=draft).status_code, 409)

    def test_workspace_isolation_and_authorization(self):
        first, second = self.create(), self.create()
        response = self.client.post(f"/api/reviews/{first['workspace_id']}/recheck", json={"plan": FIXED},
                                    headers={"Authorization": "Bearer " + second["access_token"]})
        self.assertEqual(response.status_code, 404)
        self.assertNotEqual(first["workspace_id"], second["workspace_id"])

    def test_invalid_input_does_not_echo_document(self):
        response = self.client.post("/api/reviews", json={"minutes": "secret", "plan": CONFLICT})
        self.assertEqual(response.status_code, 422)
        self.assertNotIn("secret", response.text)
        self.assertEqual(self.client.post("/api/reviews", json={"minutes": " " * 10, "plan": CONFLICT}).status_code, 422)

    def test_request_body_limit(self):
        response = self.client.post("/api/reviews", content=b"x" * 256001)
        self.assertEqual(response.status_code, 413)

    def test_ai_failure_cleans_up_first_review(self):
        def failed(request):
            raise AIError("시간 초과", 504)
        client = TestClient(create_app(self.tmp.name, reviewer=failed))
        self.assertEqual(client.post("/api/reviews", json={"minutes": MINUTES, "plan": CONFLICT}).status_code, 504)
        self.assertFalse(any(path.is_dir() for path in Path(self.tmp.name).iterdir()))

    def test_fabricated_quote_is_rejected(self):
        def fabricated(request):
            result = answer(request)
            result["findings"][0]["evidence"][0]["quote"] = "원문에 없는 내용을 지어냈습니다."
            return result
        client = TestClient(create_app(self.tmp.name, reviewer=fabricated))
        self.assertEqual(client.post("/api/reviews", json={"minutes": MINUTES, "plan": CONFLICT}).status_code, 502)

    def test_failed_recheck_can_retry(self):
        result = self.create()
        def failed(request):
            raise AIError("일시적 실패")
        client = TestClient(create_app(self.tmp.name, reviewer=failed))
        url = f"/api/reviews/{result['workspace_id']}/recheck"
        headers = {"Authorization": "Bearer " + result["access_token"]}
        self.assertEqual(client.post(url, json={"plan": FIXED}, headers=headers).status_code, 502)
        response = self.client.post(url, json={"plan": FIXED}, headers=headers)
        self.assertEqual(response.status_code, 200, response.text)
        self.assertEqual(response.json()["issues"][0]["status"], "resolved")

    def test_hourly_limit(self):
        with patch.dict(os.environ, {"MAX_CALLS_PER_HOUR": "1"}):
            client = TestClient(create_app(self.tmp.name, reviewer=answer))
        body = {"minutes": MINUTES, "plan": CONFLICT}
        self.assertEqual(client.post("/api/reviews", json=body).status_code, 201)
        self.assertEqual(client.post("/api/reviews", json=body).status_code, 429)

    def test_concurrent_call_is_rejected(self):
        entered, release = threading.Event(), threading.Event()
        def slow(request):
            entered.set()
            release.wait(5)
            return answer(request)
        client = TestClient(create_app(self.tmp.name, reviewer=slow))
        body = {"minutes": MINUTES, "plan": CONFLICT}
        responses = []
        thread = threading.Thread(target=lambda: responses.append(client.post("/api/reviews", json=body)))
        thread.start()
        try:
            self.assertTrue(entered.wait(5))
            self.assertEqual(client.post("/api/reviews", json=body).status_code, 409)
        finally:
            release.set()
            thread.join(5)
        self.assertEqual(responses[0].status_code, 201)

    def test_missing_key_returns_configuration_error(self):
        with patch.dict(os.environ, {}, clear=True):
            with self.assertRaises(AIError) as context:
                analyze("unused")
        self.assertEqual(context.exception.status, 503)


class AICallTests(unittest.TestCase):
    def test_sdk_call_and_failure_mapping(self):
        from types import SimpleNamespace
        from unittest.mock import MagicMock
        from openai import APIConnectionError, APITimeoutError

        with tempfile.TemporaryDirectory() as folder:
            request = Path(folder) / "REQUEST.md"
            request.write_text("검토 규칙")
            (Path(folder) / "bundle.json").write_text("{}")
            parsed = MagicMock()
            parsed.model_dump.return_value = {"coverage": "partial"}
            client = MagicMock()
            client.__enter__.return_value = client
            with patch.dict(os.environ, {"OPENAI_API_KEY": "test-key", "OPENAI_MODEL": "test-model"}), patch("ai_review.OpenAI", return_value=client):
                client.responses.parse.return_value = SimpleNamespace(status="completed", output_parsed=parsed)
                self.assertEqual(analyze(request), {"coverage": "partial"})
                self.assertFalse(client.responses.parse.call_args.kwargs["store"])
                client.responses.parse.return_value = SimpleNamespace(status="incomplete", output_parsed=None)
                with self.assertRaises(AIError):
                    analyze(request)
                for error, status in [(APIConnectionError(request=MagicMock()), 502),
                                      (APITimeoutError(request=MagicMock()), 504),
                                      (ValueError("bad JSON"), 502)]:
                    client.responses.parse.side_effect = error
                    with self.assertRaises(AIError) as context:
                        analyze(request)
                    self.assertEqual(context.exception.status, status)
