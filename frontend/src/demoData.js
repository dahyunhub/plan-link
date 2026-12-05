// 실제 AI로 예시 회의록·기획안을 검토해 얻은 응답(2026-12-05). 데모 모드에서 서버 대신 사용해요.
// 화면 문구(설명·질문·보기·메모)는 해요체로 다듬었고, 문서에 들어가는 수정 문구(edits)는 원문 그대로예요.
// resolves: 이 보기의 수정안을 모두 반영했을 때 재검토에서 해결되는지(수정 후 문서끼리 일치하는지).
export const demoReview = {
  "review_id": "review-demo00000001",
  "coverage": "complete",
  "limitations": [],
  "changes": [],
  "resolutions": [],
  "findings": [
    {
      "key": "phone-number-required",
      "kind": "conflict",
      "severity": "high",
      "title": "전화번호 필수/선택 불일치",
      "detail": "회의록은 전화번호를 선택 항목으로 정했는데, 기획안은 필수 입력 항목으로 두고 있어요. 이대로면 가입 폼 동작과 검증 정책이 서로 다르게 구현될 수 있어요.",
      "action": "기획안의 전화번호 정책을 회의 결정에 맞출까요, 아니면 회의 결정을 바꿀까요?",
      "roles": [
        "기획",
        "개발"
      ],
      "evidence": [
        {
          "document": "minutes",
          "version": 1,
          "start_line": 5,
          "end_line": 5,
          "quote": "1. 회원가입 시 전화번호는 선택 항목으로 한다."
        },
        {
          "document": "plan",
          "version": 1,
          "start_line": 6,
          "end_line": 6,
          "quote": "- 전화번호는 필수 입력 항목이다."
        }
      ]
    },
    {
      "key": "social-login-provider-set",
      "kind": "conflict",
      "severity": "medium",
      "title": "소셜 로그인 제공사 범위 불일치",
      "detail": "회의록은 카카오와 네이버만 우선 지원한다고 했지만, 기획안에는 구글 로그인도 들어 있어요. 같은 기능인데 지원 범위가 서로 달라요.",
      "action": "소셜 로그인을 회의록대로 카카오·네이버로 제한할까요, 기획안대로 구글까지 지원할까요?",
      "roles": [
        "기획",
        "개발"
      ],
      "evidence": [
        {
          "document": "minutes",
          "version": 1,
          "start_line": 6,
          "end_line": 6,
          "quote": "2. 소셜 로그인은 카카오, 네이버 두 가지만 우선 지원한다."
        },
        {
          "document": "plan",
          "version": 1,
          "start_line": 9,
          "end_line": 9,
          "quote": "- 카카오, 네이버, 구글 로그인을 지원한다."
        }
      ]
    },
    {
      "key": "email-verification-flow",
      "kind": "conflict",
      "severity": "high",
      "title": "이메일 인증 방식 불일치",
      "detail": "회의록은 인증 메일의 유효 시간을 24시간으로 정했지만, 기획안에는 링크를 누르면 가입이 완료되는 흐름만 있어요. 인증 만료 정책이 기획안에 빠져 있어요.",
      "action": "인증 메일의 24시간 유효 시간을 기획안의 가입 완료 흐름에 함께 넣을까요?",
      "roles": [
        "기획",
        "개발"
      ],
      "evidence": [
        {
          "document": "minutes",
          "version": 1,
          "start_line": 8,
          "end_line": 8,
          "quote": "4. 이메일 인증 메일의 유효 시간은 24시간으로 한다."
        },
        {
          "document": "plan",
          "version": 1,
          "start_line": 15,
          "end_line": 15,
          "quote": "- 인증 메일을 보내고, 사용자가 메일의 링크를 누르면 가입이 완료된다."
        }
      ]
    },
    {
      "key": "onboarding-count",
      "kind": "possible_conflict",
      "severity": "low",
      "title": "가입 후 온보딩 화면 수 차이",
      "detail": "회의록은 온보딩 화면 수를 디자인 시안을 보고 정하기로 보류했는데, 기획안은 3장으로 정해 두었어요. 보류한 결정과 확정한 수치가 달라 최종 기준이 아직 분명하지 않아요.",
      "action": "보류했던 온보딩 화면 수를 몇 장으로 확정할까요?",
      "roles": [
        "기획",
        "디자인",
        "개발"
      ],
      "evidence": [
        {
          "document": "minutes",
          "version": 1,
          "start_line": 10,
          "end_line": 11,
          "quote": "## 보류\n- 가입 완료 후 온보딩 화면은 디자인 시안을 보고 정한다."
        },
        {
          "document": "plan",
          "version": 1,
          "start_line": 17,
          "end_line": 18,
          "quote": "## 가입 완료\n- 가입 완료 후 온보딩 화면 3장을 보여준다."
        }
      ]
    }
  ],
  "issues": [
    {
      "id": "ISSUE-0001",
      "key": "phone-number-required",
      "title": "전화번호 필수/선택 불일치",
      "action": "기획안의 전화번호 정책을 회의 결정에 맞출까요, 아니면 회의 결정을 바꿀까요?",
      "status": "open",
      "needs_recheck": false
    },
    {
      "id": "ISSUE-0002",
      "key": "social-login-provider-set",
      "title": "소셜 로그인 제공사 범위 불일치",
      "action": "소셜 로그인을 회의록대로 카카오·네이버로 제한할까요, 기획안대로 구글까지 지원할까요?",
      "status": "open",
      "needs_recheck": false
    },
    {
      "id": "ISSUE-0003",
      "key": "email-verification-flow",
      "title": "이메일 인증 방식 불일치",
      "action": "인증 메일의 24시간 유효 시간을 기획안의 가입 완료 흐름에 함께 넣을까요?",
      "status": "open",
      "needs_recheck": false
    },
    {
      "id": "ISSUE-0004",
      "key": "onboarding-count",
      "title": "가입 후 온보딩 화면 수 차이",
      "action": "보류했던 온보딩 화면 수를 몇 장으로 확정할까요?",
      "status": "open",
      "needs_recheck": false
    }
  ]
}

export const demoOptions = [
  {
    "finding": "phone-number-required",
    "options": [
      {
        "label": "회의록대로 전화번호를 선택 항목으로 유지해요",
        "hint": "기획안의 전화번호를 선택 입력으로 고치고, 가입 폼 검증도 선택 기준으로 맞춰요.",
        "resolves": true,
        "edits": [
          {
            "document": "plan",
            "finding": "phone-number-required",
            "kind": "replace",
            "line": 5,
            "before": "- 전화번호는 필수 입력 항목이다.",
            "after": "- 전화번호는 선택 입력 항목이다."
          }
        ],
        "notes": [
          {
            "finding": "phone-number-required",
            "text": "회의록은 이미 결정과 같아서 기획안 문구만 고치면 돼요."
          }
        ]
      },
      {
        "label": "기획안대로 전화번호를 필수 입력으로 바꿔요",
        "hint": "회의록의 결정을 바꾸고, 전화번호를 입력하지 않으면 가입할 수 없게 돼요.",
        "resolves": true,
        "edits": [
          {
            "document": "minutes",
            "finding": "phone-number-required",
            "kind": "replace",
            "line": 4,
            "before": "1. 회원가입 시 전화번호는 선택 항목으로 한다.",
            "after": "1. 회원가입 시 전화번호는 필수 항목으로 한다."
          }
        ],
        "notes": []
      }
    ]
  },
  {
    "finding": "social-login-provider-set",
    "options": [
      {
        "label": "카카오·네이버만 우선 지원해요",
        "hint": "기획안에서 구글 로그인을 빼요. 연동 개발 범위가 줄어들어요.",
        "resolves": true,
        "edits": [
          {
            "document": "plan",
            "finding": "social-login-provider-set",
            "kind": "replace",
            "line": 8,
            "before": "- 카카오, 네이버, 구글 로그인을 지원한다.",
            "after": "- 카카오, 네이버 로그인을 지원한다."
          }
        ],
        "notes": []
      },
      {
        "label": "구글까지 3개 서비스를 지원해요",
        "hint": "회의록의 결정을 구글 포함으로 바꿔요. 구글 연동 개발이 추가로 필요해요.",
        "resolves": true,
        "edits": [
          {
            "document": "minutes",
            "finding": "social-login-provider-set",
            "kind": "replace",
            "line": 5,
            "before": "2. 소셜 로그인은 카카오, 네이버 두 가지만 우선 지원한다.",
            "after": "2. 소셜 로그인은 카카오, 네이버, 구글 세 가지만 지원한다."
          }
        ],
        "notes": [
          {
            "finding": "social-login-provider-set",
            "text": "기획안은 이미 결정과 같아서, 기준 문서인 회의록만 고쳤어요."
          }
        ]
      }
    ]
  },
  {
    "finding": "email-verification-flow",
    "options": [
      {
        "label": "인증 메일은 24시간 동안 유효하고, 링크를 누르면 가입이 완료돼요",
        "hint": "두 문서에 만료 정책과 완료 흐름을 함께 적어요. 링크 유효 시간 검증이 필요해요.",
        "resolves": true,
        "edits": [
          {
            "document": "minutes",
            "finding": "email-verification-flow",
            "kind": "replace",
            "line": 7,
            "before": "4. 이메일 인증 메일의 유효 시간은 24시간으로 한다.",
            "after": "4. 이메일 인증 메일은 24시간 유효하며, 사용자가 메일의 링크를 누르면 가입이 완료된다."
          },
          {
            "document": "plan",
            "finding": "email-verification-flow",
            "kind": "replace",
            "line": 14,
            "before": "- 인증 메일을 보내고, 사용자가 메일의 링크를 누르면 가입이 완료된다.",
            "after": "- 인증 메일은 24시간 유효하며, 사용자가 메일의 링크를 누르면 가입이 완료된다."
          }
        ],
        "notes": []
      },
      {
        "label": "유효 시간 없이 링크를 누르면 바로 가입이 완료돼요",
        "hint": "회의록의 24시간 만료 조건을 빼고 기획안 흐름을 따라요.",
        "resolves": true,
        "edits": [
          {
            "document": "minutes",
            "finding": "email-verification-flow",
            "kind": "replace",
            "line": 7,
            "before": "4. 이메일 인증 메일의 유효 시간은 24시간으로 한다.",
            "after": "4. 이메일 인증 메일은 링크 클릭 시 즉시 가입 완료로 처리하며, 24시간 유효시간은 적용하지 않는다."
          },
          {
            "document": "plan",
            "finding": "email-verification-flow",
            "kind": "replace",
            "line": 14,
            "before": "- 인증 메일을 보내고, 사용자가 메일의 링크를 누르면 가입이 완료된다.",
            "after": "- 인증 메일을 보내고, 사용자가 메일의 링크를 누르면 즉시 가입이 완료된다."
          }
        ],
        "notes": []
      }
    ]
  },
  {
    "finding": "onboarding-count",
    "options": [
      {
        "label": "온보딩 화면은 3장으로 확정해요",
        "hint": "기획안의 3장을 그대로 쓰고 보류를 풀어요. 디자인 시안 검토는 건너뛰게 돼요.",
        "resolves": true,
        "edits": [
          {
            "document": "minutes",
            "finding": "onboarding-count",
            "kind": "replace",
            "line": 10,
            "before": "- 가입 완료 후 온보딩 화면은 디자인 시안을 보고 정한다.",
            "after": "- 가입 완료 후 온보딩 화면 3장을 보여준다."
          }
        ],
        "notes": [
          {
            "finding": "onboarding-count",
            "text": "기획안에는 이미 3장으로 적혀 있어서, 회의록의 보류 항목만 확정으로 고쳤어요."
          }
        ]
      },
      {
        "label": "디자인 시안을 본 뒤 다시 정해요",
        "hint": "보류를 유지해요. 기획안의 ‘3장’은 아직 확정이 아니라서 다음 회의에서 다시 다뤄요.",
        "resolves": false,
        "edits": [
          {
            "document": "minutes",
            "finding": "onboarding-count",
            "kind": "replace",
            "line": 10,
            "before": "- 가입 완료 후 온보딩 화면은 디자인 시안을 보고 정한다.",
            "after": "- 가입 완료 후 온보딩 화면 수는 디자인 시안 검토 후 다시 정한다"
          }
        ],
        "notes": [
          {
            "finding": "onboarding-count",
            "text": "보류 결정을 유지하도록 회의록만 고쳤어요. 기획안의 ‘3장’은 다음 회의에서 다시 확인해야 해요."
          }
        ]
      }
    ]
  }
]
