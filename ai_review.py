"""Generate structured review results without changing document state."""
import os
from pathlib import Path

from openai import APIError, APITimeoutError, OpenAI
from pydantic import ValidationError

from review_models import ReviewResult
from sync import ROOT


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
        status = 503 if getattr(error, "status_code", None) == 429 else 502
        raise AIError("AI 서비스 호출에 실패했습니다. 잠시 후 다시 시도해 주세요.", status) from error
    except (ValidationError, ValueError) as error:
        raise AIError("AI 결과 형식을 확인할 수 없습니다.") from error


def analyze(request_path):
    config = credentials()
    folder = Path(request_path).parent
    instructions = (ROOT / "REVIEW_RULES.md").read_text(encoding="utf-8")
    request = Path(request_path).read_text(encoding="utf-8")
    bundle = (folder / "bundle.json").read_text(encoding="utf-8")
    if len(bundle.encode("utf-8")) > 240000:
        raise AIError("누적 검토 자료가 너무 큽니다. 문서 길이를 줄이거나 새 검토를 시작해 주세요.", 413)
    return structured_response(instructions, request + "\n\n검토 데이터(JSON):\n" + bundle, ReviewResult, config)
