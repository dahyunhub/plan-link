---
name: meil-balsongsaram-hwakin-hu
description: "작성한 거래처 문의 회신을 받는 사람과 본문으로 확인받은 뒤 실제 메일로 발송한다. 회신을 최종 검토하고 보낼 때 쓴다."
metadata:
  display_name: "메일 발송(사람 확인 후)"
  version: "v2"
  hitl_required: true
compatibility:
  tools:
    - "gmail__send_email"
    - "gmail__search_emails"
    - "gmail__read_email"
    - "order_lookup"
    - "order_search"
    - "gmail"
---

# 메일 발송(사람 확인 후)

역할: 작성한 답장을 실제 메일로 발송한다.
발동 조건: 답장을 보내 달라는 요청이 있을 때 쓴다.
판단 순서:
1. 발송 전에 받는 사람과 본문을 보여 준다.
2. 사용자의 확인을 받는다.
3. 확인한 뒤에만 발송한다.
예외: 없음(생기면 수정)
출력 형식: 발송 전에는 받는 사람과 본문을 함께 보여 준다. 실제 발송할 메일 본문 맨 아래에는 ‘받는 사람:’을 넣지 않는다.
하지 말 것: 사용자 확인 없이 발송하지 말 것.
