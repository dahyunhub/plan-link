# 누적 검토 예제

아래 자료는 이 도구를 설명하기 위해 새로 만든 가상 문서입니다. 실제 CANDiY-FiT의 명세·팀 승인·성능 측정이 아닙니다.

현재 채팅의 AI가 각 단계의 bundle.json 원문을 읽고 result.json을 작성한 뒤, 프로그램의 apply 검증을 통과시켰습니다. 별도 API나 자동 모델 호출은 사용하지 않았습니다. 입력과 결과를 같은 작업에서 만든 공개 예제이므로 독립적인 정확도 평가가 아닙니다.

| 단계 | 변경·조치 | 승인 기준 | 전체 쟁점 |
|---|---|---|---|
| 1. 처음 등록 — 발견 쟁점 없음 | [브리핑](data/demo/reviews/review-bef911f51aa5/BRIEFING.md) | [기준 요약](data/demo/reviews/review-bef911f51aa5/CURRENT_STANDARD.md) | [쟁점 이력](data/demo/reviews/review-bef911f51aa5/ISSUES.md) |
| 2. 인증 수정 — 문서 충돌 1건 | [브리핑](data/demo/reviews/review-669aa0970d0e/BRIEFING.md) | [기준 요약](data/demo/reviews/review-669aa0970d0e/CURRENT_STANDARD.md) | [쟁점 이력](data/demo/reviews/review-669aa0970d0e/ISSUES.md) |
| 3. AI 문서 수정과 가상 승인 — 같은 쟁점 해결 | [브리핑](data/demo/reviews/review-128b2a511919/BRIEFING.md) | [기준 요약](data/demo/reviews/review-128b2a511919/CURRENT_STANDARD.md) | [쟁점 이력](data/demo/reviews/review-128b2a511919/ISSUES.md) |

## 무슨 일이 일어났나요?

1. auth·ai·frontend v1을 등록했습니다. 가상 기준에서는 계정 활성 상태를 조회 조건에 넣지 않으며 서로 일치했습니다.
2. auth만 v2로 바꿨습니다. 이전 문서들을 다시 등록하지 않아도 AI v1·프론트 v1이 자동으로 포함됐습니다. 비활성 계정을 차단하는 auth v2와 허용하는 ai v1의 충돌을 ISSUE-0001로 기록했습니다. auth의 승인 기준은 여전히 v1이었습니다.
3. ai를 v2로 수정하고 auth·ai v2를 승인한 가상 기록을 추가했습니다. 두 문서의 현재 내용을 다시 인용해 ISSUE-0001을 문서상 해결로 바꿨습니다. 원래 발견 근거와 수정 후 해결 근거가 모두 남습니다.

보고서는 각 시점의 스냅샷입니다. 1·2단계 보고서의 상태가 지금까지 유지된다는 뜻이 아닙니다. 현재 상태는 `python3 sync.py --project data/demo status`로 확인합니다.

실제 문서를 넣는 data/candiy-fit 보관함에는 이 가상 자료와 승인을 넣지 않았습니다.
