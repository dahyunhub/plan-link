import { useState } from 'react'
import { downloadText } from './agenda.js'
import { applyEdits } from './draft.js'

const decisionValues = { custom: '직접 입력', hold: '다음 회의로 보류' }

export function Decide({ agenda, decisions, options, busy, error, onChoose, onOptions, onDraft, onBack }) {
  const invalid = agenda.some(item => {
    const decision = decisions[item.key]
    return decision?.kind === 'custom' && !decision.text.trim()
  })
  return <section className="hero stack">
    <div><button className="quiet" type="button" disabled={!!busy} onClick={onBack}>← 안건 정리로 돌아가기</button></div>
    <h1>회의에서 정한 내용을 입력하세요.</h1>
    <p>보기에서 선택하거나 직접 적어 주세요. 결정하지 않은 안건은 보류로 남겨요.</p>
    <div><button className="soft" type="button" disabled={!!busy} onClick={onOptions}>결정 보기 만들기</button></div>
    {agenda.map(item => {
      const decision = decisions[item.key]
      return <fieldset className="card stack" key={item.key} disabled={!!busy}>
        <legend>{item.question}</legend>
        {(options[item.key] ?? []).map(option => <label className="option" key={option.label}>
          <input type="radio" name={item.key} checked={decision?.kind === 'option' && decision.text === option.label}
            onChange={() => onChoose(item.key, { kind: 'option', text: option.label })} />
          <span>{option.label}<small>{option.hint}</small></span>
        </label>)}
        {Object.entries(decisionValues).map(([kind, label]) => <label className="option" key={kind}>
          <input type="radio" name={item.key} checked={decision?.kind === kind}
            onChange={() => onChoose(item.key, { kind, text: kind === 'custom' ? decision?.customText ?? '' : '',
              customText: decision?.customText ?? '' })} />
          <span>{label}</span>
        </label>)}
        {decision?.kind === 'custom' && <textarea className="agenda-input" value={decision.text}
          maxLength={2000} aria-label={`${item.title}에 대한 결정`} placeholder="회의에서 정한 내용을 입력하세요."
          onChange={event => onChoose(item.key, { kind: 'custom', text: event.target.value, customText: event.target.value })} />}
      </fieldset>
    })}
    {busy && <p className="card" role="status">{busy}이에요.</p>}
    {error && <p className="card error" role="alert">{error}</p>}
    <div className="actions"><button className="primary" type="button" disabled={!!busy || invalid} onClick={onDraft}>수정안 만들기 →</button></div>
  </section>
}

export function Apply({ agenda, documents, draft, accepted, busy, error, onAccept, onBack, onRetry, onApply, onFinish }) {
  const [message, setMessage] = useState('')
  const edits = draft?.edits ?? []
  const selected = edits.filter((_, index) => accepted[index])
  const sourceNames = new Map(agenda.map(item => [item.key, item.question]))
  async function copyRequest(doc, editsForDoc) {
    try {
      await navigator.clipboard.writeText(editsForDoc.map(edit =>
        `${sourceNames.get(edit.finding)}\n${edit.kind === 'insert' ? '삽입' : '교체'} · ${edit.line + 1}번째 줄\n${edit.before}\n→ ${edit.after}`).join('\n\n'))
      setMessage(`${doc.name} 수정 요청을 복사했어요.`)
    } catch {
      setMessage('복사할 수 없어요.')
    }
  }

  return <section className="hero stack">
    <div><button className="quiet" type="button" disabled={!!busy} onClick={onBack}>← 결정 입력으로 돌아가기</button></div>
    <h1>문서에 반영할 수정안을 확인하세요.</h1>
    {busy && <p className="card" role="status">{busy}이에요.</p>}
    {error && <p className="card error" role="alert">{error}</p>}
    {error && !draft && <div><button type="button" disabled={!!busy} onClick={onRetry}>수정안 다시 만들기</button></div>}
    {draft && <>
      <p>수정 {edits.length}곳 중 {selected.length}곳을 선택했어요.</p>
      {documents.map(doc => {
        const changes = edits.map((edit, index) => ({ edit, index })).filter(({ edit }) => edit.document === doc.id)
        if (!changes.length) return null
        const chosen = selected.filter(edit => edit.document === doc.id)
        return <section className="card stack" key={doc.id}>
          <h2>{doc.name}</h2>
          {changes.map(({ edit, index }) => <article className="change stack" key={index}>
            <label className="option"><input type="checkbox" checked={accepted[index]} disabled={!!busy}
              onChange={event => onAccept(index, event.target.checked)} />
              <span>{edit.line + 1}번째 줄 · {edit.kind === 'insert' ? '앞에 삽입' : '교체'}<small>{sourceNames.get(edit.finding)}</small></span>
            </label>
            <div className="diff"><div><strong>수정 전</strong><pre>{edit.before || '빈 줄'}</pre></div>
              <div><strong>수정 후</strong><pre>{edit.after}</pre></div></div>
          </article>)}
          <div className="row">
            <button type="button" disabled={!chosen.length || !!busy} onClick={() => copyRequest(doc, chosen)}>수정 요청 복사</button>
            <button type="button" disabled={!chosen.length || !!busy}
              onClick={() => downloadText(`${doc.name.replace(/[\\/:*?"<>|]/g, '_')}_${doc.role === 'base' ? '결정반영본' : '수정본'}.md`,
                applyEdits([doc], chosen)[0].text)}>수정본 받기</button>
          </div>
        </section>
      })}
      {!!draft.notes.length && <section className="card stack"><h2>직접 확인할 안건</h2>
        <ul>{draft.notes.map((note, index) => <li key={index}>{sourceNames.get(note.finding)} · {note.text}</li>)}</ul>
      </section>}
      <p role="status" className="muted">{message}</p>
      <div className="actions">
        <button type="button" disabled={!!busy} onClick={onFinish}>결정 기록 보기</button>
        <button className="primary" type="button" disabled={!!busy || !selected.length} onClick={() => onApply(selected)}>수정본으로 다시 검토 →</button>
      </div>
    </>}
  </section>
}

export function Done({ summary, onBack, onNew, onReuse }) {
  const [message, setMessage] = useState('')
  const remaining = summary.result.issues.filter(issue => issue.status !== 'resolved')

  async function copyRecord() {
    try {
      await navigator.clipboard.writeText(summary.record)
      setMessage('결정 기록을 복사했어요.')
    } catch {
      setMessage('복사할 수 없어요. Markdown 파일로 받을 수 있어요.')
    }
  }

  return <section className="hero stack">
    <h1>회의 결정과 검토 결과를 정리했어요.</h1>
    <div className="card stack">
      <h2>해결 {summary.result.issues.length - remaining.length}개 · 남은 안건 {remaining.length}개</h2>
      {summary.result.coverage === 'partial' && <p>부분 검토 결과예요.</p>}
      {!!remaining.length && <ul>{remaining.map(issue => <li key={issue.id}>{issue.title}
        {issue.needs_recheck && ' · 다시 확인 필요'}</li>)}</ul>}
      <button className="quiet" type="button" onClick={onBack}>검토 결과 보기</button>
    </div>
    <div className="card stack">
      <h2>결정 기록</h2>
      <pre className="record">{summary.record}</pre>
      <div className="row">
        <button type="button" onClick={copyRecord}>결정 기록 복사</button>
        <button type="button" onClick={() => downloadText('회의결정기록.md', summary.record)}>결정 기록 받기</button>
      </div>
      <p className="muted" role="status">{message}</p>
    </div>
    {!!summary.files.length && <div className="card stack">
      <h2>반영한 문서 받기</h2>
      {summary.files.map(doc => {
        const name = `${doc.name.replace(/[\\/:*?"<>|]/g, '_')}_${doc.role === 'base' ? '결정반영본' : '수정본'}.md`
        return <div key={doc.id}><button type="button" onClick={() => downloadText(name, doc.text)}>{name}</button></div>
      })}
    </div>}
    <div className="actions">
      <button type="button" onClick={onNew}>빈 화면으로</button>
      <button className="primary" type="button" onClick={onReuse}>이 문서들로 새 검토</button>
    </div>
  </section>
}
