import { useState } from 'react'
import { agendaText, downloadText } from './agenda.js'

export function AgendaPreview({ items, disabled, onOpen }) {
  return <aside className="card agenda-preview" aria-label="다음 회의 안건 미리보기">
    <div className="row between"><h3>다음 회의 안건</h3><span className="chip">{items.length}개</span></div>
    {items.length ? <ol>{items.map(item => <li key={item.key}>{item.question}</li>)}</ol>
      : <p className="muted">검토 결과에서 다음 회의에 다룰 안건을 담아 주세요.</p>}
    <button className="primary" type="button" disabled={disabled || !items.length} onClick={onOpen}>안건 정리하기 →</button>
  </aside>
}

export function Agenda({ items, onChange, onBack, onDecide, needsReview }) {
  const [format, setFormat] = useState('text')
  const [message, setMessage] = useState('')
  const ready = items.length > 0 && items.every(item => item.question.trim())

  function move(index, offset) {
    const ordered = [...items]
    const [item] = ordered.splice(index, 1)
    ordered.splice(index + offset, 0, item)
    onChange(ordered)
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
    <button className="quiet" type="button" onClick={onBack}>← 검토 결과로 돌아가기</button>
    <h1>다음 회의 안건</h1>
    <p>회의에서 확인할 문구를 다듬고 순서를 정하세요.</p>
    <div className="result-layout">
      <div className="stack">
        {items.map((item, index) => <article className="card stack" key={item.key}>
          <h2>{item.title}</h2>
          <label htmlFor={`agenda-${item.key}`}>안건 문구</label>
          <textarea className="agenda-input" id={`agenda-${item.key}`} value={item.question} maxLength={2000}
            onChange={event => onChange(items.map(entry => entry.key === item.key
              ? { ...entry, question: event.target.value } : entry))} />
          <div className="row">
            <button type="button" disabled={index === 0} onClick={() => move(index, -1)}>위로</button>
            <button type="button" disabled={index === items.length - 1} onClick={() => move(index, 1)}>아래로</button>
            <button type="button" onClick={() => onChange(items.filter(entry => entry.key !== item.key))}>빼기</button>
          </div>
        </article>)}
        {!items.length && <p className="card">담은 안건이 없어요. 검토 결과에서 안건을 골라 주세요.</p>}
      </div>
      <aside className="card agenda-preview">
        <h3>안건 내보내기</h3>
        <label className="row">복사 형식
          <select value={format} onChange={event => setFormat(event.target.value)}>
            <option value="text">텍스트</option><option value="md">Markdown</option>
          </select>
        </label>
        <pre>{agendaText(items, format)}</pre>
        <button type="button" disabled={!ready} onClick={copy}>복사하기</button>
        <button type="button" disabled={!ready} onClick={() => downloadText('다음회의안건.md', agendaText(items, 'md'))}>.md 받기</button>
        {needsReview && <p className="muted">문서가 바뀌었어요. 다시 검토하면 결정 입력을 이어갈 수 있어요.</p>}
        {onDecide && <button className="primary" type="button" disabled={!ready} onClick={onDecide}>결정 입력하기 →</button>}
        <p role="status" className="muted">{message}</p>
      </aside>
    </div>
  </section>
}
