# 기획이음 검토 API

React에서 회의록과 기획안을 보내면 AI 비교 결과를 기존 Python 검증기로 검증하고 반환합니다. OpenAI Responses API를 사용하며, 계정의 API 키와 구조화된 출력을 지원하는 모델 설정이 필요합니다. API 사용료가 발생합니다.

## 로컬 실행

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
cp -n .env.example .env
```

`.env`에 키와 모델을 입력한 다음 실행합니다. `.env`는 셸에서 읽을 수 있는 형식으로 작성합니다. 프로그램은 환경변수를 읽으며 `.env`를 자동으로 로드하지 않습니다.

```sh
set -a
. ./.env
set +a
.venv/bin/uvicorn api:app --host 127.0.0.1 --port 8000 --workers 1 --no-access-log
```

`http://127.0.0.1:8000/docs`에서 API 입력 형식을 확인합니다. `GET /api/health`의 `ai_configured`는 환경변수 설정 여부이며 모델 호출 성공 여부는 별도 확인합니다.

## 프론트 연결

다른 터미널에서 Vite를 시작합니다.

```sh
cd frontend
npm ci
npm run dev
```

로컬에서는 Vite가 `/api` 요청을 `http://127.0.0.1:8000`으로 전달합니다. 배포 빌드는 `npm run build`로 생성하며 산출물은 `frontend/dist/`에 있습니다. API와 프론트 출처가 다르면 빌드 시 `VITE_API_ORIGIN`에 서버 HTTPS 주소를 지정하고 서버의 `FRONTEND_ORIGINS`에는 프론트 출처를 쉼표로 구분해 입력합니다.

### 최초 검토

`POST /api/reviews`에 JSON을 전송합니다.

```json
{
  "minutes": "회원가입 시 전화번호는 선택 항목으로 한다.",
  "plan": "회원가입 시 전화번호는 필수 입력 항목이다."
}
```

성공 응답은 HTTP 201이며 다음 필드를 포함합니다.

| 필드 | 사용 방법 |
|---|---|
| workspace_id | 수정본 검토 시 경로에 사용 |
| access_token | 최초 응답에만 제공. 브라우저 메모리에 보관하고 재검토 Authorization 헤더에 사용 |
| review_id | 이번 검토 식별자 |
| coverage | complete 또는 partial. partial이면 일부 검토 안내 표시 |
| limitations | 사용자가 확인할 검토 한계 |
| findings | key, kind, severity, title, detail, action, roles, evidence를 가진 이번 발견 목록 |
| resolutions | issue_id, reason, evidence를 가진 이번 해결 목록 |
| issues | 쟁점별 id, status, needs_recheck, history 등을 포함하는 누적 목록 |
| changes | 이번 문서 변경 요약과 근거 |

`evidence`의 document는 `minutes` 또는 `plan`, version은 문서 버전, quote는 실제 인용문입니다. 새 검토의 근거에는 해당 버전에서 빈 줄을 포함해 1부터 세는 `start_line`과 `end_line`도 포함됩니다. `action`은 안건 복사에 사용합니다. 안정적인 쟁점 번호와 해결 상태는 `issues`에서 확인합니다. 표시는 React의 텍스트 렌더링을 사용합니다.

### 수정본 재검토

`POST /api/reviews/{workspace_id}/recheck`에 `Authorization: Bearer {access_token}` 헤더와 다음 JSON을 전송합니다.

```json
{"plan": "회원가입 시 전화번호는 선택 입력 항목이다."}
```

기존 회의록과 쟁점 이력을 유지하고 새 기획안 버전으로 검토합니다. 성공 응답은 HTTP 200입니다. 최초 검토와 같은 결과 필드를 반환하며 access_token은 다시 반환하지 않습니다. 해결된 항목은 resolutions와 issues의 status로 표시합니다. needs_recheck인 항목은 재확인이 필요합니다.

재검토 실패 시 새 기획안 버전은 보존되며 검증된 기존 쟁점 이력은 유지됩니다. 같은 내용으로 재시도하면 문서 버전을 중복 증가시키지 않습니다. 첫 검토 실패 시 아직 접근 토큰을 전달받지 못한 작업 공간은 정리됩니다.

### 여러 문서 검토

최초 검토와 재검토는 같은 경로에서 문서 배열을 받을 수 있습니다.

```json
{
  "documents": [
    {"id": "minutes", "role": "base", "name": "지난 회의록", "text": "전화번호는 선택 항목으로 합의했다."},
    {"id": "plan", "role": "target", "name": "최신 기획안", "text": "전화번호는 필수 항목으로 입력한다."},
    {"id": "spec", "role": "target", "name": "API 명세", "text": "phone 필드는 필수 입력값이다."}
  ]
}
```

기준 문서 1개와 검토 문서 1~4개를 보냅니다. 같은 공간을 재검토할 때 전체 문서 배열의 ID·이름·역할을 유지하고 내용만 고칩니다. 기준 문서의 변경도 같은 이력에 추가됩니다. 기존 두 문서 형식으로 시작한 검토 공간은 기존 형식으로 재검토합니다.

### 결정 보기와 수정안

두 요청 모두 같은 검토 공간의 Bearer 토큰과 최신 `review_id`를 사용합니다.

| 경로 | 요청 | 응답 |
|---|---|---|
| `POST /api/reviews/{workspace_id}/decision-options` | `{ review_id, findings: [finding_key] }` | `{ items: [{ finding, options: [{ label, hint }] }] }` |
| `POST /api/reviews/{workspace_id}/draft-edits` | `{ review_id, decisions: [{ finding, text }] }` | `{ edits: [{ document, finding, kind, line, before, after }], notes: [{ finding, text }] }` |

수정안은 마지막으로 검증한 원문을 기준으로 생성합니다. `line`은 LF로 나눈 0부터 시작하는 줄 번호입니다. `insert`는 `before`에 담긴 기준 줄 앞에 삽입합니다. 두 요청 모두 검토 작업과 같은 호출 한도를 사용합니다. 수정안 생성 요청은 문서를 바꾸지 않습니다. 프론트가 체크된 수정만 원문에 적용하고, 적용한 문서를 재검토 API로 보냅니다.

### 파일에서 텍스트 추출

`POST /api/extract-text`에 multipart의 `file` 필드로 DOCX 또는 PDF 파일 한 개를 보내면 `{ text }`를 반환합니다. 파일은 최대 10MiB, 추출 텍스트는 최대 30,000자이며 PDF는 200쪽까지 지원합니다. 텍스트 레이어가 없는 스캔 PDF는 내용을 붙여넣어 주세요. MD/TXT는 브라우저에서 직접 읽으며 HWP/HWPX는 PDF 변환 또는 붙여넣기로 입력할 수 있습니다.

## 오류 처리

| HTTP 상태 | 프론트 동작 |
|---|---|
| 413 / 422 | 입력 크기·내용 안내 |
| 404 | 접근 정보 확인 또는 새 검토 시작 |
| 409 | 다른 검토가 진행 중임을 알리고 수동 재시도 |
| 429 | 서버의 시간당 호출 한도 안내 |
| 502 | AI 호출·응답·근거 검증 실패 안내와 수동 재시도 |
| 503 | AI 설정 또는 공급자 호출 제한 안내 |
| 504 | 시간 초과 안내와 수동 재시도 |

입력은 문서별 30,000자, 검토 요청 HTTP 본문은 256,000바이트, 누적 검토 묶음은 240,000바이트로 제한합니다. AI 호출은 60초 제한, 자동 재시도는 0회입니다. 서버는 한 번에 한 건을 처리하며 기본 호출 한도는 시간당 30건입니다. 한도는 실패한 요청도 포함하며 프로세스를 재시작하면 초기화됩니다. 이 한도는 공개 체험용이며 계정별 과금 통제를 대체하지 않습니다.

## 배포 실행 설정

Dockerfile은 Linux의 Python 서버에서 사용합니다. 프론트 정적 호스팅과 Python 서버의 배포 주소는 각각 설정합니다. 기존 파일 저장과 fcntl 잠금을 사용하므로 한 서버 인스턴스, Uvicorn worker 1개와 쓰기 가능한 영구 볼륨을 사용합니다.

```sh
docker build -t plan-link-api .
docker volume create plan-link-data
docker run --rm -p 8000:8000 --env-file .env -e DATA_DIR=/data -v plan-link-data:/data plan-link-api
```

호스팅 설정에서 `/data`를 영구 볼륨에 연결하고 HTTPS와 `/api/health` 상태 확인을 설정합니다. 호스팅 프록시의 요청 시간 제한은 모델 호출 제한보다 길게 설정하고, 파일 추출 경로의 요청 크기 제한은 10MiB 파일과 multipart 헤더를 수용하도록 설정합니다. 영구 볼륨 없는 서버리스 환경에서는 재시작·인스턴스 변경 후 문서와 재검토 이력이 유지되지 않습니다.

문서·검토 이력·접근 토큰 해시는 DATA_DIR에 저장됩니다. 현재는 자동 삭제 없이 운영자가 보관 기간을 관리합니다. 체험 종료 후 서버를 중지하고 해당 workspace_id 폴더를 삭제하면 그 검토의 문서와 이력이 제거됩니다. 키와 문서 본문을 애플리케이션 로그에 출력하지 않으며, 호스팅의 요청 본문 기록도 비활성화합니다.

## 검증

```sh
.venv/bin/python -m unittest discover -s tests -v
```

테스트는 합성 AI 응답으로 API·검증·이력 처리를 확인합니다. 실제 모델의 탐지 정확도는 키 설정 후 불일치, 정상 일치, 누락 후보, 수정 후 해결 사례로 별도 확인합니다.
