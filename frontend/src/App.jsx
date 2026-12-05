import { useRef, useState } from 'react'
import { Agenda, AgendaPreview } from './Agenda.jsx'
import { DocPanel } from './DocPanel.jsx'
import { review } from './api.js'

function initialDocuments() {
  return [
    { id: 'minutes', role: 'base', name: '지난 회의록', text: '' },
    { id: 'plan', role: 'target', name: '최신 기획안', text: '' },
  ]
}

const kindLabels = {
  conflict: '불일치',
  possible_conflict: '충돌 가능성',
  missing: '반영 누락',
  unreflected: '승인 미반영',
  needs_definition: '추가 확인 필요',
}

export function FindingCard({ finding, documents, children }) {
  return <article className="card finding">
    <span className="chip">{kindLabels[finding.kind] ?? finding.kind}</span>
    <h3>{finding.title}</h3>
    <p>{finding.detail}</p>
    <div className="evidence">
      <h4>원문 근거</h4>
      {finding.evidence.map(({ document, version, quote }, index) => <blockquote key={index}>
        <cite>{documents.find(doc => doc.id === document)?.name ?? document} · v{version}</cite>
        <p>{quote}</p>
      </blockquote>)}
    </div>
    <p className="question">{finding.action}</p>
    {children}
  </article>
}

export default function App() {
  const [documents, setDocuments] = useState(initialDocuments)
  const [result, setResult] = useState(null)
  const [session, setSession] = useState(null)
  const [screen, setScreen] = useState('review')
  const [filter, setFilter] = useState('')
  const [agenda, setAgenda] = useState([])
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const resultsHeading = useRef(null)
  const pending = useRef(false)

  async function run(event) {
    event.preventDefault()
    if (pending.current) return
    setError('')
    if (documents.some(doc => Array.from(doc.text.trim()).length < 8 || Array.from(doc.text).length > 30000)) {
      setError('각 문서는 앞뒤 공백을 제외해 8자 이상, 전체 30,000자 이하여야 해요.')
      return
    }
    pending.current = true
    setBusy('검토 중')
    try {
      const response = await review(documents, session)
      setResult(response)
      const findings = new Map(response.findings.map(item => [item.key, item]))
      setAgenda(previous => previous.filter(item => findings.has(item.key)).map(item => ({
        ...findings.get(item.key), question: item.question,
      })))
      if (!session) setSession({ id: response.workspace_id, token: response.access_token })
      requestAnimationFrame(() => resultsHeading.current?.focus())
    } catch (err) {
      setError(err.message)
    } finally {
      pending.current = false
      setBusy('')
    }
  }

  async function loadExamples() {
    if (pending.current) return
    pending.current = true
    setError('')
    setBusy('예시 불러오는 중')
    try {
      const loaded = await Promise.all(initialDocuments().map(async doc => {
        const response = await fetch(`${import.meta.env.BASE_URL}samples/${doc.id}.md`)
        if (!response.ok) throw new Error('예시 문서를 불러오지 못했어요.')
        return { ...doc, text: await response.text() }
      }))
      setDocuments(loaded)
    } catch (err) {
      setError(err.message)
    } finally {
      pending.current = false
      setBusy('')
    }
  }

  function reset() {
    setDocuments(initialDocuments())
    setResult(null)
    setSession(null)
    setAgenda([])
    setFilter('')
    setError('')
  }

  function addDocument() {
    setDocuments(previous => {
      if (previous.length >= 5) return previous
      return [...previous, {
        id: crypto.randomUUID(), role: 'target', name: `검토할 문서 ${previous.length}`, text: '',
      }]
    })
  }

  function go(next) {
    setScreen(next)
    window.scrollTo(0, 0)
  }

  function toggle(finding) {
    setAgenda(previous => previous.some(item => item.key === finding.key)
      ? previous.filter(item => item.key !== finding.key)
      : [...previous, { ...finding, question: finding.action }])
  }

  const issues = result?.issues ?? []
  const resolved = issues.filter(issue => issue.status === 'resolved')
  const recheck = issues.filter(issue => issue.needs_recheck)

  return <>
    <header><div className="header-inner"><img src={`${import.meta.env.BASE_URL}logo-wordmark.png`} alt="기획이음" /></div></header>
    <main>
      {screen === 'agenda' ? <Agenda items={agenda} onChange={setAgenda} onBack={() => go('review')} /> : <>
      <section className="hero">
        <h1>지난 회의의 결정이 기획안에 반영됐는지 확인하세요.</h1>
        <p>회의록과 기획안을 붙여넣거나 파일로 올리면, 서로 다르게 적힌 부분을 원문 근거와 함께 찾아요.</p>
        {!session && <button className="soft" type="button" disabled={!!busy} onClick={loadExamples}>
          회의록과 기획안 예시 불러오기
        </button>}
      </section>
      <form onSubmit={run}>
        <div className="docs">
          {documents.map(doc => <DocPanel key={doc.id} doc={doc}
            locked={!!busy}
            onRemove={!session && !busy && !['minutes', 'plan'].includes(doc.id)
              ? () => setDocuments(previous => previous.filter(item => item.id !== doc.id)) : undefined}
            onRename={!session && !busy && !['minutes', 'plan'].includes(doc.id)
              ? name => setDocuments(previous => previous.map(item => item.id === doc.id ? { ...item, name } : item)) : undefined}
            onChange={text => setDocuments(previous => previous.map(item => item.id === doc.id ? { ...item, text } : item))} />)}
        </div>
        {!session && documents.length < 5 && <section className="add-doc row between">
          <div><strong>검토할 문서 추가</strong><p className="muted">기획안과 명세를 최대 4개까지 함께 검토할 수 있어요.</p></div>
          <button type="button" disabled={!!busy} onClick={addDocument}>+ 입력칸 추가</button>
        </section>}
        <div className="actions">
          {session && <button type="button" disabled={!!busy} onClick={reset}>새 검토</button>}
          <button className="primary" disabled={!!busy || documents.some(doc => !doc.text.trim() || !doc.name.trim())}>
            {session ? '수정본 검토하기' : '검토하기'}
          </button>
        </div>
        {busy && <p className="card" role="status">{busy}이에요. 잠시 기다려 주세요.</p>}
        {error && <p className="card error" role="alert">{error}</p>}
      </form>
      {result && <section className="results" aria-labelledby="review-results">
        <h2 id="review-results" ref={resultsHeading} tabIndex={-1}>검토 결과</h2>
        {result.coverage === 'partial' && <p className="notice">일부 문서만 검토했어요. 전체 반영 여부는 아직 확인할 수 없어요.</p>}
        {!!result.limitations.length && <ul>{result.limitations.map((message, index) => <li key={index}>{message}</li>)}</ul>}
        {documents.length > 2 && <div className="row" aria-label="문서별 보기" role="group">
          {[{ id: '', name: '전체 문서' }, ...documents].map(doc => <button key={doc.id} type="button"
            className={filter === doc.id ? 'soft' : ''} aria-pressed={filter === doc.id}
            onClick={() => setFilter(doc.id)}>{doc.name}</button>)}
        </div>}
        <div className="result-layout">
        <div className="stack">
        {!!resolved.length && <div className="notice">
          <h3>해결된 안건 {resolved.length}개</h3>
          <ul>{resolved.map(issue => <li key={issue.id}>{issue.title}</li>)}</ul>
        </div>}
        {!!recheck.length && <div className="notice">
          <h3>다시 확인할 안건 {recheck.length}개</h3>
          <ul>{recheck.map(issue => <li key={issue.id}>{issue.title}</li>)}</ul>
        </div>}
        {result.findings.filter(finding => !filter || finding.evidence.some(ref => ref.document === filter)).map(finding => {
          const selected = agenda.some(item => item.key === finding.key)
          return <FindingCard key={finding.key} finding={finding} documents={documents}>
            <button className={selected ? 'soft' : ''} type="button" aria-pressed={selected}
              onClick={() => toggle(finding)}>{selected ? '회의 안건에서 빼기' : '회의 안건에 담기'}</button>
          </FindingCard>
        })}
        {filter && result.findings.length > 0 && !result.findings.some(item => item.evidence.some(ref => ref.document === filter)) && <p className="card">이 문서를 근거로 한 안건이 없어요.</p>}
        {!result.findings.length && <p className="card">이번 검토에서 새로 확인된 안건이 없어요.</p>}
        </div>
        <AgendaPreview items={agenda} onOpen={() => go('agenda')} />
        </div>
      </section>}
      </>}
    </main>
  </>
}
