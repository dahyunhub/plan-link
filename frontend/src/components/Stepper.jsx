import { Icon } from './Icon.jsx'

const labels = ['검토', '안건 정리', '결정 입력', '수정안 확인']

/** 시안 Stepper.dc.html · current 1~4, 5는 모두 완료 */
export function Stepper({ current }) {
  return <nav aria-label="진행 단계" className="stepper">
    <ol>
      {labels.map((label, index) => {
        const step = index + 1
        const state = step < current ? 'done' : step === current ? 'current' : 'todo'
        return <li key={label} className={`step-${state}`} aria-current={state === 'current' ? 'step' : undefined}>
          <span className="step-dot" aria-hidden="true">
            {state === 'done' ? <Icon name="check" size={12} strokeWidth={3.2} /> : step}
          </span>
          <span className="step-label">{label}{state === 'done' && <span className="sr-only"> (완료)</span>}</span>
          {step < labels.length && <span className="step-line" aria-hidden="true" />}
        </li>
      })}
    </ol>
  </nav>
}
