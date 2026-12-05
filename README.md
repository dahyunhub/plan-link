# 기획이음 (Plan Link)

팀 문서의 요구사항 충돌과 변경사항을 검토하는 AI 에이전트입니다.

React + Vite 웹 앱은 `frontend/`에 있습니다. 회의록·기획안 검토부터 안건 정리, 결정 입력, 수정안 확인, 재검토로 이어집니다. 웹 앱과 FastAPI 서버의 실행·배포는 [API.md](API.md)를 참고하세요. 아래 설명은 기존 로컬 CLI·Codex 채팅 검토 방식입니다.

기존 pre-SKALA 에이전트·스킬·ZIP·영상은 변경하지 않았습니다. 이 폴더에 누적 문서 관리를 위한 실행 도구를 새로 만들었습니다.

문서를 계속 추가하면 이전 버전을 보존하고, 현재 문서들을 자동으로 모아 변경·충돌 검토를 준비합니다. 의미 비교는 사용자가 선택한 방식대로 **이 Codex 채팅에서 진행**합니다. 프로그램은 외부 API에 요청하지 않으며 API 키가 필요하지 않습니다. 채팅 서비스의 이용 한도는 적용됩니다.

현재 누적 검토에 사용하는 것은 `sync.py`와 `REVIEW_RULES.md`입니다. 원래 에이전트의 거래처 응대·학부모 문의·메일·기억·예약 스킬과 도구는 불러오지 않습니다. 플랫폼용 내보내기 자료를 정리한 별도 버전은 [platform-agent](platform-agent/README.md)에 있습니다. 이 정리본은 기존 플랫폼의 단건 문서 검토용이며, 로컬 누적 보관함을 자동으로 연결하지 않습니다.

## 보관된 원본

`archive/`에는 pre-SKALA에서 내보낸 원본 에이전트와 스킬 10개를 보존했습니다. 원본에는 이전 이름과 현재 문서 검토에 사용하지 않는 스킬도 들어 있습니다. 현재 정리본은 `platform-agent/`, 누적 문서 관리 코드는 `sync.py`입니다.

## 가장 쉬운 사용법

이 채팅에 아래처럼 요청하면 문서 등록, 검토 묶음 생성, AI 비교, 검증된 결과 반영까지 이어갈 수 있습니다.

> CANDiY-FiT에 `/실제/경로/인증명세.md`를 문서 ID `auth`, 제목 `계정·인증 명세`, 담당 `백엔드`로 등록해줘. `/실제/경로/AI코칭명세.md`도 ID `ai`, 담당 `AI`로 등록하고 현재 문서들을 비교해줘.

수정본을 추가할 때는 **같은 문서 ID**를 사용합니다.

> `/실제/경로/인증명세-수정.md`를 기존 `auth` 문서의 수정본으로 등록하고, 누적된 다른 문서들과 비교해줘.

승인은 별도입니다. 파일 추가나 AI 결과 반영만으로 정책을 승인하지 않습니다.

> 팀에서 인증 명세 v2를 기준으로 쓰기로 결정했어. 승인 기록 작성자는 ○○이고 근거는 ○월 ○일 회의 결정이야. 기록하고 재검토해줘.

승인 기록은 사용자의 자기보고이며 신원·권한 인증 기능은 없습니다. 채팅의 AI는 명시적인 승인 지시 없이 실제 프로젝트에 `approve`를 실행하지 않아야 합니다. 같은 문서인지 불명확하면 수정본 연결부터 확인합니다.

## 구성과 역할

```text
team-doc-sync/
  sync.py                    실행 프로그램: 버전·승인·쟁점·검증·보고서
  REVIEW_RULES.md             AI 의미 검토 규칙 (과거 정답 없음)
  tests/test_sync.py         프로그램 동작·오류 방지 검사
  examples/                  실제 요구사항과 분리한 가상 문서
  data/
    candiy-fit/              실제 문서를 등록할 빈 보관함
    demo/                    가상 예제와 3단계 검토 결과
      state.json             현재 버전·승인·쟁점·변경 이력 장부
      documents/<ID>/        버전별 원문 복사본
      reviews/<검토ID>/
        REQUEST.md           이 채팅에서 읽을 AI 검토 요청
        bundle.json          현재·직전·승인·이전 검토 원문과 이력
        changes.diff         이전 검토 이후의 텍스트 변화
        result-template.json AI 응답 양식 (초기 상태: 미검토)
        result.json          이 채팅에서 작성한 AI 검토 결과
        accepted-result.json 검증을 통과해 반영한 응답 보관본
        BRIEFING.md          변경·역할별 조치·한계
        CURRENT_STANDARD.md  승인된 기준만 요약
        ISSUES.md            전체 쟁점과 해결 이력
```

원본 경로의 파일은 읽기만 하고 새 보관함에 복사합니다. 보관본은 수정하지 말고 `add`로 새 버전을 등록하세요. `state.json`도 직접 고치지 않습니다. 내용이 같은 최신 문서를 다시 넣으면 버전이 늘어나지 않습니다. 이전 버전의 내용으로 되돌리면 그 되돌림 역시 새 버전으로 남습니다.

## 직접 실행하기

macOS/Linux의 Python 3.10 이상을 사용합니다. 추가 패키지 설치는 없습니다. Windows는 현재 지원하지 않습니다(파일 잠금에 `fcntl` 사용).

```sh
cd plan-link
python3 sync.py init --name 'CANDiY-FiT'
python3 sync.py status
```

새로 내려받았다면 `init`으로 보관함을 한 번 초기화합니다. 기존 보관함이 있으면 `init`을 건너뜁니다. 실제 문서가 저장되는 `data/candiy-fit`과 연습 보관함은 Git에서 제외하고, 가상 자료인 `data/demo`만 포함합니다. 아래 예제는 가상 문서이므로 별도 연습 보관함에서 실행합니다.

```sh
python3 sync.py --project data/practice init --name '가상 연습'
python3 sync.py --project data/practice add auth examples/auth-v1.md --title '계정·인증 명세' --role '백엔드'
python3 sync.py --project data/practice add ai examples/ai-v1.md --title 'AI 코칭 명세' --role 'AI'
python3 sync.py --project data/practice review
```

마지막 명령이 출력하는 `request` 경로를 이 채팅에 주면 됩니다. 에이전트는 `REQUEST.md`와 `bundle.json` 전체를 읽고, 같은 폴더에 `result.json`을 작성한 뒤 다음 명령으로 반영합니다.

```sh
python3 sync.py --project data/practice apply 'data/practice/reviews/실제-검토ID/result.json'
python3 sync.py --project data/practice status
```

`review`는 실제 검토 ID를 생성합니다. 위 `실제-검토ID`는 출력된 값으로 바꿔야 합니다. `result-template.json`을 그대로 반영해도 의미 검토가 완료되는 것은 아닙니다. 실제 읽기·판단을 수행한 `result.json`이 필요합니다.

수정본을 추가하면 승인 버전은 그대로 유지됩니다.

```sh
python3 sync.py --project data/practice add auth examples/auth-v2.md
python3 sync.py --project data/practice review
```

별도 정책 승인 기록, 쟁점 보류, 문서 제외·복원 명령도 있습니다. 아래 승인 예시는 **가상 연습 프로젝트 전용**입니다.

```sh
python3 sync.py --project data/practice approve auth 2 --actor '가상 작성자' --reason '가상 시나리오에서 변경안을 승인함'
python3 sync.py --project data/practice defer ISSUE-0001 --reason '담당자 논의 전까지 보류'
python3 sync.py --project data/practice retire ai --reason '새 명세로 대체 예정'
python3 sync.py --project data/practice restore ai --reason '현재 검토에 다시 포함'
```

`retire`는 삭제하지 않고 비교 대상에서만 제외합니다. 관련 쟁점은 자동 해결되지 않습니다. 승인·보류·제외 이후에는 새 `review`로 다시 검토합니다. 문서 ID가 다른 새 문서와 기존 수정본을 자동 추측해 합치지 않습니다.

## 데모 버전 (GitHub Pages)

서버와 AI 키 없이 화면 흐름만 보여주는 데모를 만들 수 있어요. 예시 회의록·기획안을 실제 AI로 검토해 얻은 응답(`frontend/src/demoData.js`)을 서버 대신 사용하고, 입력 문서는 예시로 고정돼요. 재검토 결과는 고른 결정과 반영한 수정에 따라 달라져요.

```bash
cd frontend && npm run build:demo   # VITE_DEMO=1, base=/plan-link/
```

`.github/workflows/pages.yml`은 push로는 실행되지 않아요. 저장소 Settings → Pages → Source를 "GitHub Actions"로 바꾼 뒤, Actions 탭에서 직접 실행하면 배포돼요.

## 결과를 읽는 법

- `status`의 `current`: 현재 비교할 버전. `approved`: 승인 기록이 있는 버전. 둘이 달라도 정상입니다.
- `review_is_current`: 마지막 보고서가 현재 장부 상태에 해당하는지 여부. `false`면 재검토가 필요합니다.
- `last_review_coverage`: 마지막 검토의 전체/부분 여부. 최신이라는 사실만으로 전체 검토는 아닙니다.
- `BRIEFING.md`: 이전 검토 이후 변경과 우선 조치 최대 5개. 나머지 쟁점은 `ISSUES.md`에 모두 남습니다.
- `CURRENT_STANDARD.md`: 승인 버전의 요약입니다. 미승인 최신 수정안은 섞지 않습니다. 승인 기록이 없으면 기준 요약도 비어 있을 수 있습니다.
- `open`: 조치할 쟁점. `deferred`: 사람이 사유를 남겨 보류. `resolved`: 관련 문서가 수정됐고 AI가 문서상 해결로 판단함.
- `needs_recheck`: 기존 쟁점이 이번 결과에서 빠져 재확인이 필요함. 빠졌다는 이유로 해결 처리하지 않습니다.

프로그램은 새 발견에 고유 번호를 붙입니다. AI가 같은 문제의 안정적인 `key`를 재사용해야 같은 번호로 이어집니다. 의미가 같은데 다른 key를 쓰는 실수까지 프로그램이 자동으로 알아내지는 못합니다.

## 어떤 부분을 프로그램이 검증하나요?

- 원문 보관본과 검토 묶음의 SHA-256 내용 일치
- 검토를 시작한 뒤 문서·승인·쟁점 상태가 바뀌었는지 확인
- 인용한 문장이 해당 문서·버전의 실제 원문에 있는지 확인
- 과거 버전을 현재 충돌의 근거로 쓰거나 미승인 버전을 승인 요약에 넣는 것 차단
- 같은 쟁점의 중복 제출과 같은 검토의 재반영 차단
- 부분 검토, 관련 문서 누락, 문서 수정 없이 해결 처리하는 것 차단
- 쟁점 개수는 저장된 목록에서 계산. AI가 숫자를 작성해도 믿고 사용하지 않음

인용이 존재한다고 논리까지 맞는 것은 아닙니다. 의미 판단, 누락 탐지, 역할 추론, 실제 읽기 여부 신고는 AI 검토와 사람 확인이 필요합니다. 조치 확인만으로 문서상 해결이나 코드 구현 완료를 주장하지 않습니다.

## 지금의 범위

UTF-8 Markdown·텍스트 문서를 지원합니다. PDF·Word·스캔, 실시간 폴더 감시, 외부 자동 발송, 사용자 인증·팀 승인 서버, 코드 의존관계 분석은 포함하지 않았습니다. 일반 문장의 충돌 분석은 사용자가 이 채팅에 검토를 요청했을 때 진행하며, 백그라운드에서 자동 실행되지 않습니다.

전체 활성 문서를 묶으므로 자료가 매우 커지면 AI가 한 번에 다 읽지 못할 수 있습니다. 그 경우 이어 읽거나 부분 검토로 남겨야 합니다. 현재는 한 사용자가 로컬에서 관리하는 소규모 프로젝트를 대상으로 합니다. 백업은 작업 중인 명령이 끝난 뒤 해당 `data/<프로젝트>` 폴더 전체를 복사하면 됩니다.

## 검증 실행

```sh
python3 -m unittest discover -s tests -v
```

테스트의 응답 JSON은 프로그램 검증용 가상 입력입니다. AI의 실제 탐지 정확도나 실무 시간 절감률을 측정하지 않습니다. 별도 예제는 `DEMO.md`에서 입력·결과·한계를 함께 확인하세요.
