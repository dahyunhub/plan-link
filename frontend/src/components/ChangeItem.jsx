import { TypeChip } from './TypeChip.jsx'

const stripMarker = text => String(text || '').replace(/^\s*(?:[-*]|\d+\.)\s+/, '')

/** 시안 ChangeItem.dc.html · 수정 전·후 한 줄 */
export function ChangeItem({ edit, num, type, decision, accepted, disabled, onToggle }) {
  const insert = edit.kind === 'insert'
  return <div className={`change-item${accepted ? ' accepted' : ''}`}>
    <div className="change-head">
      <div className="change-title">
        {type && <TypeChip type={type} size="xs" />}
        <span className="change-decision">{num ? `${num}번 안건 · ` : ''}{decision || '결정 내용'}</span>
        <span className="change-where">{edit.line + 1}번째 줄 · {insert ? '앞에 삽입' : '교체'}</span>
      </div>
      <label className="change-accept">
        <input type="checkbox" checked={accepted} disabled={disabled} onChange={event => onToggle(event.target.checked)} />
        반영하기
      </label>
    </div>
    <div className="change-diff">
      <div className="diff-before">
        <span aria-hidden="true">−</span>
        <span className="sr-only">수정 전:</span>
        {insert ? <em>새 줄을 추가해요</em> : <del>{stripMarker(edit.before) || '빈 줄'}</del>}
      </div>
      <div className="diff-after">
        <span aria-hidden="true">+</span>
        <span className="sr-only">수정 후:</span>
        <strong>{stripMarker(edit.after)}</strong>
      </div>
    </div>
  </div>
}
