import { Button } from './Button.jsx'
import { Stepper } from './Stepper.jsx'

/** 시안의 각 화면 상단: 왼쪽 돌아가기, 오른쪽 진행 단계 */
export function ScreenHead({ step, backLabel, onBack, disabled }) {
  return <div className="screen-head">
    {onBack && <div className="screen-back">
      <Button variant="ghost" icon="arrowLeft" disabled={disabled} onClick={onBack}>{backLabel}</Button>
    </div>}
    <Stepper current={step} />
  </div>
}
