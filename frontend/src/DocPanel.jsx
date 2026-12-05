import { useRef, useState } from 'react'

const maxBytes = 10 * 1024 * 1024

export function DocPanel({ doc, locked, onChange, onRemove, onRename }) {
  const dialog = useRef(null)
  const input = useRef(null)
  const operation = useRef(0)
  const [file, setFile] = useState('')
  const [error, setError] = useState('')
  const [reading, setReading] = useState(false)
  const [drag, setDrag] = useState(false)

  function changeText(text) {
    operation.current += 1
    setReading(false)
    setFile('')
    setError('')
    onChange(text)
  }

  async function attach(picked) {
    if (!picked || locked) return
    const current = ++operation.current
    setError('')
    setReading(true)
    try {
      if (picked.size > maxBytes) throw new Error('10MB 이하 파일만 올릴 수 있어요.')
      if (!/\.(md|markdown|txt)$/i.test(picked.name)) {
        throw new Error('MD 또는 TXT 파일을 올리거나 문서 내용을 붙여넣어 주세요.')
      }
      const text = await picked.text()
      if (operation.current !== current) return
      if (!text.trim()) throw new Error('파일에서 읽을 수 있는 글자를 찾지 못했어요.')
      onChange(text)
      setFile(picked.name)
      if (onRename && /^검토할 문서 \d+$/.test(doc.name)) {
        onRename(picked.name.replace(/\.[^.]+$/, '').slice(0, 120))
      }
    } catch (err) {
      if (operation.current === current) setError(err.message)
    } finally {
      if (operation.current === current) setReading(false)
    }
  }

  return <section className={`card doc ${drag ? 'drag' : ''}`}
    onDragOver={event => {
      if (!event.dataTransfer.types.includes('Files')) return
      event.preventDefault()
      if (!locked) setDrag(true)
    }}
    onDragLeave={event => {
      if (!event.currentTarget.contains(event.relatedTarget)) setDrag(false)
    }}
    onDrop={event => {
      if (!event.dataTransfer.files.length) return
      event.preventDefault()
      setDrag(false)
      attach(event.dataTransfer.files[0])
    }}>
    <div className="row between">
      <span className="chip">{doc.role === 'base' ? '기준 문서' : '검토할 문서'}</span>
      <div className="row">
        <button type="button" className="quiet" onClick={() => dialog.current.showModal()}>크게 보기</button>
        {onRemove && <button type="button" className="quiet" onClick={onRemove}>빼기</button>}
      </div>
    </div>
    {onRename
      ? <input className="doc-name" aria-label="문서 이름" value={doc.name} maxLength={120}
          onChange={event => onRename(event.target.value)} />
      : <h2><label htmlFor={`doc-${doc.id}`}>{doc.name}</label></h2>}
    <textarea id={`doc-${doc.id}`} aria-label={doc.name || "문서 내용"} value={doc.text} readOnly={locked}
      placeholder={`${doc.name} 내용을 여기에 붙여넣어 주세요.`}
      onChange={event => changeText(event.target.value)} />
    <div className="row between">
      <button type="button" disabled={locked || reading} onClick={() => input.current.click()}>파일 첨부</button>
      <span className="muted">{Array.from(doc.text).length.toLocaleString()} / 30,000자</span>
    </div>
    <input ref={input} type="file" hidden accept=".md,.markdown,.txt"
      onChange={event => {
        attach(event.target.files[0])
        event.target.value = ''
      }} />
    {reading && <p role="status">파일을 읽고 있어요.</p>}
    {file && <p className="muted file-name">{file}</p>}
    {error && <p role="alert" className="error">{error}</p>}
    <dialog ref={dialog} aria-labelledby={`modal-${doc.id}`}>
      <div className="row between">
        <h2 id={`modal-${doc.id}`}>{doc.name}</h2>
        <button type="button" onClick={() => dialog.current.close()}>닫기</button>
      </div>
      <textarea aria-label={doc.name} value={doc.text} readOnly={locked}
        onChange={event => changeText(event.target.value)} />
    </dialog>
  </section>
}
