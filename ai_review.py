"""Generate structured review results without changing document state."""
import json
import logging
import os
from pathlib import Path

from openai import APIError, APITimeoutError, OpenAI
from pydantic import ValidationError

from review_models import ReviewAnalysis
from sync import ROOT, digest, json_text


logger = logging.getLogger("uvicorn.error")


class AIError(Exception):
    def __init__(self, message, status=502):
        super().__init__(message)
        self.status = status


def credentials():
    key = os.environ.get("OPENAI_API_KEY")
    model = os.environ.get("OPENAI_MODEL")
    if not key or not model:
        raise AIError("서버의 AI 키와 모델 설정이 필요합니다.", 503)
    return key, model


def structured_response(instructions, input_text, result_model, config=None):
    key, model = config or credentials()
    try:
        with OpenAI(api_key=key, timeout=60, max_retries=0) as client:
            response = client.responses.parse(
                model=model, instructions=instructions,
                input=input_text,
                text_format=result_model, max_output_tokens=8000, store=False,
            )
        if response.status != "completed" or response.output_parsed is None:
            raise AIError("AI가 검토 결과를 완성하지 못했습니다. 다시 시도해 주세요.")
        return response.output_parsed.model_dump()
    except APITimeoutError as error:
        raise AIError("AI 검토 시간이 초과됐습니다. 다시 시도해 주세요.", 504) from error
    except APIError as error:
        provider_status = getattr(error, "status_code", None)
        logger.warning("OpenAI Responses request failed (%s, status=%s)", type(error).__name__, provider_status)
        status = 503 if provider_status == 429 else 502
        raise AIError("AI 서비스 호출에 실패했습니다. 잠시 후 다시 시도해 주세요.", status) from error
    except (ValidationError, ValueError) as error:
        raise AIError("AI 결과 형식을 확인할 수 없습니다.") from error


def analyze(request_path):
    config = credentials()
    folder = Path(request_path).parent
    bundle_text = (folder / "bundle.json").read_text(encoding="utf-8")
    if len(bundle_text.encode("utf-8")) > 240000:
        raise AIError("누적 검토 자료가 너무 큽니다. 문서 길이를 줄이거나 새 검토를 시작해 주세요.", 413)

    bundle = json.loads(bundle_text)
    versions = {}
    for doc in bundle["documents"]:
        numbered = {}
        for version, source in doc["versions"].items():
            lines = source["text"].split("\n")
            versions[doc["id"], int(version)] = (source["sha256"], lines)
            numbered[version] = {"lines": "\n".join(
                f"{number}: {line}" for number, line in enumerate(lines, 1)
            )}
        doc["versions"] = numbered
        if doc["previous_review"] is None:
            doc.pop("diff")

    instructions = (ROOT / "REVIEW_RULES.md").read_text(encoding="utf-8") + """
## 웹 API 응답
결과 JSON 형식과 원문 인용 방식에는 이 절을 우선한다. 응답 스키마를 따른다.
review_id, bundle_sha256, sha256은 서버가 기록한다.
웹 검토의 기준 문서는 비교 기준이다. 사람의 승인 기록이 없으므로 승인 기준 요약은
작성하지 않으며, 쟁점 종류 unreflected도 사용하지 않는다.
issues에 기존 미결 쟁점이 없는 최초 검토에서는 resolutions를 빈 배열로 둔다.
reviewed_documents에는 실제 읽은 현재 문서의 document ID와 version만 담는다.
evidence에는 각 근거의 document ID, version, start_line, end_line을 담는다.
lines에 표시된 줄 번호를 사용한다. 빈 줄에도 번호가 있으며 시작 줄과 끝 줄을 모두 포함한다.
같은 줄을 인용할 때 두 번호를 같게 한다. 앞뒤 공백을 뺀 인용은 최소 8자여야 한다.
제목만으로 근거가 부족하면 관련 본문 줄까지 포함한다. diff와 과거 쟁점은 비교용이며
인용 위치는 반드시 지정한 버전의 lines에서 찾는다. 문서 전체보다 판단을 뒷받침하는
최소한의 연속된 줄을 고른다. 이전 검토나 승인 기록이 없는 경우에도 현재 문서를 비교한다.
"""
    result = structured_response(instructions, json_text(bundle), ReviewAnalysis, config)
    try:
        for ref in result["reviewed_documents"]:
            ref["sha256"] = versions[ref["document"], ref["version"]][0]
        for section in ("changes", "findings", "resolutions"):
            for item in result[section]:
                for ref in item["evidence"]:
                    _, lines = versions[ref["document"], ref["version"]]
                    start, end = ref.pop("start_line"), ref.pop("end_line")
                    if not 1 <= start <= end <= len(lines):
                        raise AIError("AI가 원문에 없는 근거 위치를 반환했어요. 다시 검토해 주세요.")
                    ref["quote"] = "\n".join(lines[start - 1:end]).strip()
    except KeyError as error:
        raise AIError("AI가 검토 범위에 없는 문서나 버전을 반환했어요. 다시 검토해 주세요.") from error
    return {**result, "standards": [], "review_id": bundle["review_id"], "bundle_sha256": digest(bundle_text)}
