import { Button } from './Button.jsx'
import { TypeChip, findingType } from './TypeChip.jsx'

export function documentName(documents, id) {
  return documents.find(doc => doc.id === id)?.name ?? id
}

export function evidenceWhere({ version, start_line: start, end_line: end }) {
  const parts = [`v${version}`]
  if (Number.isInteger(start) && Number.isInteger(end)) parts.push(start === end ? `${start}줄` : `${start}–${end}줄`)
  return parts.join(' · ')
}

/** 시안 FindingCard.dc.html */
export function FindingCard({ finding, documents, selected, disabled, onToggle }) {
  return <article className="finding-card">
    <div className="finding-head">
      <TypeChip type={findingType(finding, documents)} />
      <h3>{finding.title}</h3>
      {finding.detail && <p className="finding-detail">{finding.detail}</p>}
    </div>
    <div className="evidence-grid">
      {finding.evidence.map((ref, index) => <figure className="evidence-card" key={index}>
        <figcaption>
          <span className="evidence-doc">{documentName(documents, ref.document)}</span>
          <span className="evidence-where">{evidenceWhere(ref)}</span>
        </figcaption>
        <blockquote>“{ref.quote}”</blockquote>
      </figure>)}
    </div>
    <div className="finding-question">
      <span>회의에서 확인할 내용</span>
      <p>{finding.action}</p>
    </div>
    {onToggle && <div className="finding-actions">
      <Button variant={selected ? 'soft' : 'outline'} icon={selected ? 'check' : 'plus'} pressed={selected}
        disabled={disabled} onClick={onToggle}>{selected ? '안건에 담음' : '회의 안건에 담기'}</Button>
    </div>}
  </article>
}
