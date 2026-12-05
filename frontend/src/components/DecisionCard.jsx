import { TypeChip, findingType } from './TypeChip.jsx'

function Choice({ name, checked, onChange, label, hint, compact }) {
  return <label className={`choice${checked ? ' checked' : ''}${compact ? ' compact' : ''}`}>
    <input type="radio" name={name} checked={checked} onChange={onChange} />
    <span className="choice-text">
      <span className="choice-label">{label}</span>
      {hint && <span className="choice-hint">{hint}</span>}
    </span>
  </label>
}

/** 시안 DecisionCard.dc.html */
export function DecisionCard({ item, num, documents, options = [], decision, disabled, onChoose }) {
  const name = `decision-${item.key}`
  const status = !decision ? '미입력' : decision.kind === 'hold' ? '보류' : '결정함'
  const custom = decision?.kind === 'custom'
  return <fieldset className={`decision-card${decision ? '' : ' undecided'}`} disabled={disabled}>
    <legend className="sr-only">{num}번 안건 결정: {item.question}</legend>
    <div className="decision-head">
      <span className="agenda-num" aria-hidden="true">{num}</span>
      <div className="decision-title">
        <TypeChip type={findingType(item, documents)} size="sm" />
        <p aria-hidden="true">{item.question}</p>
      </div>
      <span className={`decision-status status-${decision ? decision.kind === 'hold' ? 'hold' : 'done' : 'todo'}`}>{status}</span>
    </div>
    <div className="decision-choices">
      {options.map(option => <Choice key={option.label} name={name} label={option.label} hint={option.hint}
        checked={decision?.kind === 'option' && decision.text === option.label}
        onChange={() => onChoose({ kind: 'option', text: option.label, customText: decision?.customText ?? '' })} />)}
      <Choice name={name} checked={custom} label="직접 입력"
        hint="보기에 없는 결정이면 적어주세요. AI가 결정 내용을 읽고 수정안을 만들어요."
        onChange={() => onChoose({ kind: 'custom', text: decision?.customText ?? '', customText: decision?.customText ?? '' })} />
      {custom && <textarea className="decision-note" rows={2} value={decision.text} maxLength={2000}
        aria-label={`${num}번 안건 결정 직접 입력`} placeholder="회의에서 정한 내용을 입력하세요."
        onChange={event => onChoose({ kind: 'custom', text: event.target.value, customText: event.target.value })} />}
      <Choice name={name} compact checked={decision?.kind === 'hold'} label="다음 회의로 보류"
        onChange={() => onChoose({ kind: 'hold', text: '', customText: decision?.customText ?? '' })} />
    </div>
  </fieldset>
}
