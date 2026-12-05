import { Button } from './Button.jsx'
import { documentName } from './FindingCard.jsx'
import { TypeChip, findingType } from './TypeChip.jsx'

/**
 * 시안 AgendaItem.dc.html
 * compact: 검토 화면 오른쪽 패널 · full: 안건 정리 화면
 */
export function AgendaItem({
  item, num, documents, variant = 'full', expanded, isFirst, isLast,
  onEdit, onReset, onToggleEvidence, onMoveUp, onMoveDown, onRemove,
}) {
  const type = findingType(item, documents)
  if (variant === 'compact') {
    return <div className="agenda-compact">
      <span className="agenda-num agenda-num-sm" aria-hidden="true">{num}</span>
      <div className="agenda-compact-body">
        <TypeChip type={type} size="xs" />
        <span className="agenda-compact-text">{item.question}</span>
      </div>
      {onRemove && <Button variant="icon" icon="close" ariaLabel={`${num}번 안건 빼기`} onClick={onRemove} />}
    </div>
  }

  const edited = item.question !== item.action
  const evidenceId = `agenda-evidence-${item.key}`
  return <article className="agenda-full">
    <div className="agenda-full-main">
      <span className="agenda-num" aria-hidden="true">{num}</span>
      <div className="agenda-full-body">
        <TypeChip type={type} size="sm" />
        <textarea className={`agenda-edit${edited ? ' edited' : ''}`} rows={2} value={item.question} maxLength={2000}
          aria-label={`${num}번 안건 질문`} onChange={event => onEdit(event.target.value)} />
      </div>
      <div className="agenda-move">
        <Button variant="icon" icon="chevronUp" ariaLabel={`${num}번 안건 위로`} disabled={isFirst} onClick={onMoveUp} />
        <Button variant="icon" icon="chevronDown" ariaLabel={`${num}번 안건 아래로`} disabled={isLast} onClick={onMoveDown} />
      </div>
    </div>
    <div className="agenda-full-foot">
      <Button variant="ghost" size="sm" icon={expanded ? 'chevronUp' : 'chevronDown'} expanded={expanded}
        aria-controls={evidenceId} onClick={onToggleEvidence}>
        {expanded ? '근거 접기' : `근거 ${item.evidence.length}개 보기`}
      </Button>
      <div className="row">
        {edited && <Button variant="ghost" size="sm" onClick={onReset}>원래 문구로</Button>}
        <Button variant="secondary" size="sm" ariaLabel={`${num}번 안건 빼기`} onClick={onRemove}>빼기</Button>
      </div>
    </div>
    {expanded && <ul className="agenda-evidence" id={evidenceId}>
      {item.evidence.map((ref, index) => <li key={index}>
        <span>{documentName(documents, ref.document)}</span>
        “{ref.quote}”
      </li>)}
    </ul>}
  </article>
}
