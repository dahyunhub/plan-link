// 실제 AI로 예시 회의록·기획안을 검토해 얻은 응답(2026-12-05). 데모 모드에서 서버 대신 사용해요.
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
      "detail": "회의록은 전화번호를 선택 항목으로 정했는데, 기획안은 전화번호를 필수 입력 항목으로 두고 있어 동일 조건에서 요구 수준이 충돌한다. 가입 폼 동작과 검증 정책이 서로 다르게 구현될 수 있다.",
      "action": "기획안의 전화번호 정책을 회의 결정에 맞출지, 아니면 회의 결정을 변경할지 확인해 달라.",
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
      "detail": "회의록은 카카오와 네이버만 우선 지원한다고 했지만, 기획안은 구글 로그인을 추가로 포함한다. 동일 기능 범위가 서로 달라 지원 대상이 일치하지 않는다.",
      "action": "소셜 로그인 지원 범위를 회의록 기준으로 제한할지, 기획안 범위를 확장할지 확인해 달라.",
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
      "detail": "회의록은 이메일 인증 메일의 유효 시간을 24시간으로 정했지만, 기획안은 메일 링크를 누르면 즉시 가입 완료되는 흐름만 적고 있어 인증 만료 정책과 가입 완료 조건이 맞지 않는다.",
      "action": "인증 메일의 24시간 유효시간과 링크 클릭 완료 흐름을 함께 둘지, 어떤 정책이 최종인지 확인해 달라.",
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
      "detail": "회의록은 가입 완료 후 온보딩 화면을 디자인 시안 보고 정하겠다고 보류했는데, 기획안은 3장을 보여준다고 확정했다. 보류 결정과 확정 수치가 달라서 최종 기준이 아직 불명확하다.",
      "action": "온보딩 화면 수를 최종 몇 장으로 할지 회의 보류 결정을 확정해 달라.",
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
      "action": "기획안의 전화번호 정책을 회의 결정에 맞출지, 아니면 회의 결정을 변경할지 확인해 달라.",
      "status": "open",
      "needs_recheck": false
    },
    {
      "id": "ISSUE-0002",
      "key": "social-login-provider-set",
      "title": "소셜 로그인 제공사 범위 불일치",
      "action": "소셜 로그인 지원 범위를 회의록 기준으로 제한할지, 기획안 범위를 확장할지 확인해 달라.",
      "status": "open",
      "needs_recheck": false
    },
    {
      "id": "ISSUE-0003",
      "key": "email-verification-flow",
      "title": "이메일 인증 방식 불일치",
      "action": "인증 메일의 24시간 유효시간과 링크 클릭 완료 흐름을 함께 둘지, 어떤 정책이 최종인지 확인해 달라.",
      "status": "open",
      "needs_recheck": false
    },
    {
      "id": "ISSUE-0004",
      "key": "onboarding-count",
      "title": "가입 후 온보딩 화면 수 차이",
      "action": "온보딩 화면 수를 최종 몇 장으로 할지 회의 보류 결정을 확정해 달라.",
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
        "label": "회의록 기준으로 전화번호를 선택 항목으로 유지한다",
        "hint": "기획안의 전화번호 필수 입력을 선택으로 수정해야 하며, 가입 폼 검증도 선택 입력 기준으로 적용된다.",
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
            "text": "사용자 결정에 따라 전화번호는 선택 항목으로 유지해야 하므로 최신 기획안의 문구만 수정하면 됩니다. 회의록은 이미 해당 결정과 일치합니다."
          }
        ]
      },
      {
        "label": "기획안 기준으로 전화번호를 필수 입력으로 확정한다",
        "hint": "회의 결정보다 기획안을 우선하며, 전화번호 미입력 시 가입을 막는 검증과 필수 입력 UI가 적용된다.",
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
        "label": "카카오·네이버만 우선 지원으로 제한한다",
        "hint": "회의록 범위에 맞춰 구글 로그인을 제외해야 하며, 제공사 목록과 연동 개발 범위가 줄어든다.",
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
        "label": "구글 로그인을 포함해 3개 제공사를 지원한다",
        "hint": "기획안 기준으로 지원 범위를 확장하며, 회의록의 우선 지원 범위를 넘어 추가 연동이 필요하다.",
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
            "text": "기획안은 이미 결정 내용과 일치하므로 실질 수정은 불필요합니다. 기준 문서인 회의록만 결정에 맞게 갱신했습니다."
          }
        ]
      }
    ]
  },
  {
    "finding": "email-verification-flow",
    "options": [
      {
        "label": "이메일 인증은 24시간 유효시간을 두고 링크 클릭 시 가입 완료로 처리한다",
        "hint": "회의록의 만료 정책과 기획안의 완료 흐름을 함께 반영해야 하며, 링크 유효성 검증이 필요하다.",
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
        "label": "링크 클릭 즉시 완료 정책으로 정하고 24시간 유효시간은 적용하지 않는다",
        "hint": "기획안 흐름을 우선하며, 회의록의 24시간 만료 조건은 삭제되거나 별도 정책으로 변경된다.",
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
        "label": "온보딩 화면 수를 3장으로 확정한다",
        "hint": "기획안의 3장 수치를 채택하며, 회의록의 보류 상태는 해소되지만 디자인 시안 기준 검토는 생략된다.",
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
            "text": "최신 기획안은 이미 온보딩 화면을 3장으로 명시하고 있어, 기준 문서인 회의록의 보류 결정을 확정안으로 수정했습니다."
          }
        ]
      },
      {
        "label": "온보딩 화면 수는 디자인 시안 검토 후 다시 정한다",
        "hint": "회의록의 보류 결정을 유지하며, 현재 기획안의 3장 확정안을 수정해야 한다.",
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
            "text": "최신 기획안의 ‘온보딩 화면 3장’은 확정안이 아니라, 사용자 결정에 따라 보류 결정을 유지하고 기준 문서(회의록)만 최종 결정으로 수정했습니다."
          }
        ]
      }
    ]
  }
]
