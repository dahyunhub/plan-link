import { useRef, useState } from 'react'

import { accept, fileTitle, readDocument } from './documentFile.js'
import { Button } from './components/Button.jsx'

function fileSize(bytes) {
  if (bytes < 1024) return `${bytes}B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)}KB`
  return `${(bytes / 1024 / 1024).toFixed(1)}MB`
}

function fileInfo(file) {
  return { name: file.name, ext: (file.name.match(/\.([^.]+)$/)?.[1] ?? '').toUpperCase().slice(0, 4), size: fileSize(file.size) }
}

/** 시안 DocPanel.dc.html + 크게 보기 모달 */
export function DocPanel({ doc, locked, onChange, onRemove, onRename, onReading }) {
  const dialog = useRef(null)
  const input = useRef(null)
  const operation = useRef(0)
  const [file, setFile] = useState(null)
  const [error, setError] = useState('')
  const [reading, setReading] = useState(false)
  const [drag, setDrag] = useState(false)
  const roleLabel = doc.role === 'base' ? '기준' : '검토'
  const label = doc.name || '이 문서'
  const count = `${Array.from(doc.text).length.toLocaleString()} / 30,000자`

  function stopReading() {
    setReading(false)
    onReading(false)
  }

  function changeText(text) {
    if (locked) return
    if (reading) {
      operation.current += 1
      stopReading()
    }
    setError('')
    onChange(text)
  }

  function removeFile() {
    operation.current += 1
    stopReading()
    setFile(null)
    setError('')
    onChange('')
  }

  async function attach(picked) {
    if (!picked || locked) return
    const current = ++operation.current
    setError('')
    setFile(fileInfo(picked))
    setReading(true)
    onReading(true)
    try {
      const text = await readDocument(picked)
      if (operation.current !== current) return
      onChange(text)
      if (onRename && /^검토할 문서 \d+$/.test(doc.name)) onRename(fileTitle(picked))
    } catch (err) {
      if (operation.current === current) {
        setFile(null)
        setError(err.message)
      }
    } finally {
      if (operation.current === current) stopReading()
    }
  }

  return <section className="doc-panel" aria-label={`${roleLabel} 문서 · ${label}`}>
    <div className="doc-head">
      <span className={`role-chip role-${doc.role}`}>{roleLabel}</span>
      {onRename
        ? <input className="doc-name" aria-label="문서 이름" value={doc.name} maxLength={120} disabled={locked}
            placeholder="문서 이름 (예: API 명세)" onChange={event => onRename(event.target.value)} />
        : <label className="doc-title" htmlFor={`doc-${doc.id}`}>{doc.name}</label>}
      <div className="doc-tools">
        <Button variant="icon" icon="expand" ariaLabel={`‘${label}’ 크게 보기`} onClick={() => {
          dialog.current.showModal()
          dialog.current.querySelector('textarea')?.focus()
        }} />
        <Button variant="secondary" size="sm" icon="attach" disabled={locked || reading}
          onClick={() => input.current.click()}>파일 첨부</Button>
        {onRemove && <Button variant="icon" icon="trash" ariaLabel={`‘${label}’ 빼기`} onClick={onRemove} />}
      </div>
    </div>
    <input ref={input} type="file" hidden accept={accept}
      onChange={event => {
        attach(event.target.files[0])
        event.target.value = ''
      }} />

    <div className="doc-drop"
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
      <textarea id={`doc-${doc.id}`} className="doc-text" aria-label={`${label} 내용`} value={doc.text} readOnly={locked}
        placeholder="내용을 붙여넣거나 파일을 끌어다 놓으세요"
        onChange={event => changeText(event.target.value)} />
      {(drag || reading) && <div className="doc-overlay" aria-hidden="true">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 15V4M7.5 8.5L12 4l4.5 4.5" /><path d="M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" />
        </svg>
        {reading ? '파일 내용을 불러오는 중…' : '여기에 놓으면 내용을 불러와요'}
      </div>}
    </div>

    {file && <div className="file-chip">
      <span className="file-ext" aria-hidden="true">{file.ext || 'FILE'}</span>
      <div className="file-meta">
        <span className="file-name">{file.name}</span>
        <span className="file-status" role="status">{reading
          ? '파일에서 텍스트를 꺼내는 중…'
          : `${file.size} · 내용을 불러왔어요. 위 입력란에서 확인하고 고칠 수 있어요.`}</span>
      </div>
      {!locked && <Button variant="icon" icon="close" ariaLabel="첨부한 파일 빼기" onClick={removeFile} />}
    </div>}

    <div className="doc-foot">
      {error
        ? <span className="doc-note error" role="alert">{error}</span>
        : <span className="doc-note">MD, TXT, DOCX, PDF · 10MB 이하</span>}
      <span className="doc-count">{count}</span>
    </div>

    <dialog ref={dialog} className="big-doc" aria-labelledby={`modal-${doc.id}`}
      onClick={event => { if (event.target === event.currentTarget) dialog.current.close() }}>
      <div className="big-doc-head">
        <span className={`role-chip role-${doc.role}`}>{roleLabel}</span>
        <div className="big-doc-title">
          <h2 id={`modal-${doc.id}`}>{label}</h2>
          <span>{file?.name ?? '붙여넣은 내용'}</span>
        </div>
        <Button variant="icon" icon="close" ariaLabel="크게 보기 닫기" onClick={() => dialog.current.close()} />
      </div>
      <textarea className="big-doc-text" aria-label={`${label} 내용`} value={doc.text} readOnly={locked}
        placeholder="내용을 붙여넣으세요" onChange={event => changeText(event.target.value)} />
      <div className="big-doc-foot">
        <span>{locked ? '지금은 내용을 고칠 수 없어요.' : '여기서 고친 내용은 입력칸에 그대로 반영돼요. Esc로 닫을 수 있어요.'}</span>
        <div className="row">
          <span className="doc-count">{count}</span>
          <Button variant="primary" onClick={() => dialog.current.close()}>완료</Button>
        </div>
      </div>
    </dialog>
  </section>
}
