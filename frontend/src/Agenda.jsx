import { useState } from 'react'
import { agendaText, downloadText } from './agenda.js'
import { AgendaItem } from './components/AgendaItem.jsx'
import { Button } from './components/Button.jsx'
import { ScreenHead } from './components/ScreenHead.jsx'

export function AgendaPreview({ items, documents, disabled, onOpen, onRemove }) {
  return <aside className="card agenda-preview" aria-label="다음 회의 안건 미리보기">
    <div className="row between"><h2 className="aside-title">다음 회의 안건</h2><span className="count-chip">{items.length}개</span></div>
    {items.length
      ? <ol className="agenda-compact-list">{items.map((item, index) => <li key={item.key}>
          <AgendaItem variant="compact" item={item} num={index + 1} documents={documents}
            onRemove={disabled ? undefined : () => onRemove(item)} />
        </li>)}</ol>
      : <p className="muted">카드에서 ‘회의 안건에 담기’를 누르면 여기에 차례로 쌓여요.</p>}
    <Button variant="primary" size="lg" full iconAfter="arrowRight" disabled={disabled || !items.length} onClick={onOpen}>안건 정리하기</Button>
    <span className="muted center">다음 화면에서 문구를 다듬고 복사해요.</span>
  </aside>
}

export function Agenda({ items, documents, onChange, onBack, onDecide, needsReview }) {
  const [format, setFormat] = useState('text')
  const [message, setMessage] = useState('')
  const [expanded, setExpanded] = useState({})
  const ready = items.length > 0 && items.every(item => item.question.trim())

  function move(index, offset) {
    const ordered = [...items]
    const [item] = ordered.splice(index, 1)
    ordered.splice(index + offset, 0, item)
    onChange(ordered)
  }

  function update(key, question) {
    onChange(items.map(entry => entry.key === key ? { ...entry, question } : entry))
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(agendaText(items, format))
      setMessage('안건을 복사했어요.')
    } catch {
      setMessage('복사할 수 없어요. Markdown 파일로 받을 수 있어요.')
    }
  }

  return <section className="hero">
    <ScreenHead step={2} backLabel="검토 결과로 돌아가기" onBack={onBack} />
    <h1>다음 회의 안건</h1>
    <p>{items.length
      ? `고른 안건 ${items.length}개예요. 순서와 문구를 다듬은 뒤 복사해서 회의 문서에 붙여넣으세요.`
      : '아직 고른 안건이 없어요.'}</p>
    <div className="result-layout">
      <div className="stack">
        {!items.length && <div className="card empty-card">
          <p>담은 안건이 없어요. 검토 결과에서 회의에 올릴 안건을 골라주세요.</p>
          <div><Button variant="outline" onClick={onBack}>검토 결과에서 고르기</Button></div>
        </div>}
        {!!items.length && <ol className="agenda-full-list">
          {items.map((item, index) => <li key={item.key}>
            <AgendaItem item={item} num={index + 1} documents={documents} expanded={!!expanded[item.key]}
              isFirst={index === 0} isLast={index === items.length - 1}
              onEdit={question => update(item.key, question)}
              onReset={() => update(item.key, item.action)}
              onToggleEvidence={() => setExpanded(previous => ({ ...previous, [item.key]: !previous[item.key] }))}
              onMoveUp={() => move(index, -1)} onMoveDown={() => move(index, 1)}
              onRemove={() => onChange(items.filter(entry => entry.key !== item.key))} />
          </li>)}
        </ol>}
        {!!items.length && <div className="cta-card">
          <div>
            <h2>회의가 끝났나요?</h2>
            <p>안건마다 정한 내용을 입력하면, 결정에 맞춰 문서별 수정안을 만들어 드려요.</p>
            {needsReview && <p className="muted">문서가 바뀌었어요. 다시 검토하면 결정 입력을 이어갈 수 있어요.</p>}
          </div>
          {onDecide && <Button variant="primary" size="lg" iconAfter="arrowRight" disabled={!ready} onClick={onDecide}>결정 입력하기</Button>}
        </div>}
      </div>
      <aside className="card agenda-preview" aria-label="복사하기">
        <div className="row between">
          <h2 className="aside-title">복사될 내용</h2>
          <div className="segmented" role="group" aria-label="복사 형식">
            {[['text', '텍스트'], ['md', 'Markdown']].map(([value, label]) => <button key={value} type="button"
              aria-pressed={format === value} onClick={() => setFormat(value)}>{label}</button>)}
          </div>
        </div>
        <pre>{agendaText(items, format)}</pre>
        <Button variant="primary" size="lg" full icon="copy" disabled={!ready} onClick={copy}>
          {format === 'md' ? 'Markdown으로 복사' : '텍스트로 복사'}
        </Button>
        <Button variant="secondary" full icon="doc" disabled={!ready}
          onClick={() => downloadText('다음회의안건.md', agendaText(items, 'md'))}>안건 파일로 받기 (.md)</Button>
        <p role="status" className="muted">{message}</p>
      </aside>
    </div>
  </section>
}
