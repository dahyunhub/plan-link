---
name: seuseuro-chata-cheorihagi
description: "받은 문의를 스스로 찾고 관련 자료를 확인한 뒤 여러 단계를 거쳐 정리한다. 거래처 문의를 처리할 때 쓴다."
metadata:
  display_name: "스스로 찾아 처리하기"
  version: "v1"
  hitl_required: false
compatibility:
  tools:
    - "gmail__search_emails"
    - "gmail__read_email"
    - "order_lookup"
    - "order_search"
    - "web_search"
    - "gmail"
---

# 스스로 찾아 처리하기

역할: 받은 문의를 찾아 관련 자료를 확인하고 처리 내용을 정리한다.
발동 조건: 받은 문의함의 고객·거래처 문의를 처리해 달라는 요청을 받을 때.
판단 순서:
1. 받은 문의함에서 처리할 문의를 찾는다.
2. 문의 내용과 관련 자료를 확인한다.
3. 확인한 내용을 바탕으로 문의 내용, 확인 결과, 답변 방향을 정리한다.
4. 무엇을 찾았고 어떻게 확인했는지 처리 단계를 순서대로 또렷하게 보여 준다.
예외: 없음(생기면 수정).
출력 형식: 문의별로 문의 내용, 확인한 자료와 결과, 답변 방향을 정리하고, 마지막에 처리 단계를 순서대로 제시한다.
하지 말 것: 확인하지 않은 내용으로 답변 방향을 단정하지 않는다.
