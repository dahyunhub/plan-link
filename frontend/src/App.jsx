import { useEffect, useRef, useState } from 'react'
import { Agenda, AgendaPreview } from './Agenda.jsx'
import { DocPanel } from './DocPanel.jsx'
import { Apply, Decide, Done } from './DecisionFlow.jsx'
import { applyEdits, decisionRecord, normalizeText } from './draft.js'
import { accept, fileTitle, readDocument } from './documentFile.js'
import { request, review } from './api.js'
import { demo } from './demo.js'
import { AppHeader } from './components/AppHeader.jsx'
import { Button } from './components/Button.jsx'
import { ScreenHead } from './components/ScreenHead.jsx'
import { TypeChip, findingType, typeLabels } from './components/TypeChip.jsx'
import { FindingCard } from './components/FindingCard.jsx'
import { StatusPanel } from './components/StatusPanel.jsx'
import { Icon } from './components/Icon.jsx'

function initialDocuments() {
  return [
    { id: 'minutes', role: 'base', name: '지난 회의록', text: '' },
    { id: 'plan', role: 'target', name: '최신 기획안', text: '' },
  ]
}

export default function App() {
  const [documents, setDocuments] = useState(initialDocuments)
  const [result, setResult] = useState(null)
  const [session, setSession] = useState(null)
  const [screen, setScreen] = useState('review')
  const [filter, setFilter] = useState('')
  const [agenda, setAgenda] = useState([])
  const [reviewedDocs, setReviewedDocs] = useState([])
  const [decisions, setDecisions] = useState({})
  const [options, setOptions] = useState({})
  const [draft, setDraft] = useState(null)
  const [accepted, setAccepted] = useState([])
  const [summary, setSummary] = useState(null)
  const [reading, setReading] = useState({})
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [reviewFailed, setReviewFailed] = useState(false)
  const resultsHeading = useRef(null)
  const pending = useRef(false)
  const multiFileInput = useRef(null)
  const nextDocumentId = useRef(0)
  const attaching = Object.values(reading).some(Boolean)

  useEffect(() => {
    if (demo) loadExamples()
  }, [])

  function run(event) {
    event.preventDefault()
    runReview(documents)
  }

  async function runReview(input, record, extra = {}) {
    if (pending.current || attaching) return
    setError('')
    const submitted = input.map(doc => ({ ...doc, name: doc.name.trim(), text: normalizeText(doc.text) }))
    if (submitted.some(doc => Array.from(doc.text.trim()).length < 8 || Array.from(doc.text).length > 30000)) {
      setError('각 문서는 앞뒤 공백을 제외해 8자 이상, 전체 30,000자 이하여야 해요.')
      return
    }
    pending.current = true
    setReviewFailed(false)
    setBusy('검토 중')
    try {
      const response = await review(submitted, session)
      setDocuments(submitted)
      setReviewedDocs(submitted)
      setResult(response)
      setOptions({})
      setDecisions({})
      const findings = new Map(response.findings.map(item => [item.key, item]))
      setAgenda(previous => previous.filter(item => findings.has(item.key)).map(item => ({
        ...findings.get(item.key), question: item.question,
      })))
      if (!session) setSession({ id: response.workspace_id, token: response.access_token })
      if (record) {
        setSummary({
          result: response,
          record,
          files: submitted.filter((doc, index) => doc.text !== reviewedDocs[index]?.text),
          documents: submitted,
          ...extra,
        })
        go('done')
      } else {
        requestAnimationFrame(() => resultsHeading.current?.focus())
      }
    } catch (err) {
      setError(err.message)
      if (!record) setReviewFailed(true)
    } finally {
      pending.current = false
      setBusy('')
    }
  }

  async function loadExamples() {
    if (pending.current || attaching) return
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

  function reset(reuse = false) {
    setDocuments(reuse ? documents : initialDocuments())
    setReading({})
    setReviewedDocs([])
    setOptions({})
    setDecisions({})
    setDraft(null)
    setSummary(null)
    setResult(null)
    setSession(null)
    setAgenda([])
    setFilter('')
    go('review')
    if (demo) loadExamples()
  }

  function target(name, text = '') {
    nextDocumentId.current += 1
    return { id: `target-${nextDocumentId.current}`, role: 'target', name, text }
  }

  function addDocument() {
    const doc = target(`검토할 문서 ${documents.length}`)
    setDocuments(previous => {
      if (previous.length >= 5) return previous
      return [...previous, doc]
    })
  }

  async function attachDocuments(list) {
    if (pending.current || attaching || session) return
    const files = Array.from(list)
    if (!files.length) return
    const available = 5 - documents.length
    pending.current = true
    setBusy('파일 읽는 중')
    setError('')
    const errors = []
    const added = []
    try {
      for (const file of files.slice(0, available)) {
        try {
          const text = await readDocument(file)
          added.push(target(fileTitle(file), text))
        } catch (err) {
          errors.push(`${file.name} · ${err.message}`)
        }
      }
      if (files.length > available) errors.push('문서 개수 제한으로 일부 파일을 추가하지 못했어요.')
      setDocuments(previous => [...previous, ...added])
      setError(errors.join('\n'))
    } finally {
      pending.current = false
      setBusy('')
    }
  }

  function go(next) {
    setError('')
    setReviewFailed(false)
    setScreen(next)
    window.scrollTo(0, 0)
  }

  function toggle(finding) {
    setAgenda(previous => previous.some(item => item.key === finding.key)
      ? previous.filter(item => item.key !== finding.key)
      : [...previous, { ...finding, question: finding.action }])
  }

  async function generateOptions() {
    if (pending.current) return
    pending.current = true
    setError('')
    setBusy('결정 보기 만드는 중')
    try {
      const response = await request(`/reviews/${session.id}/decision-options`, {
        token: session.token,
        body: { review_id: result.review_id, findings: agenda.map(item => item.key) },
      })
      setOptions(Object.fromEntries(response.items.map(item => [item.finding, item.options])))
      setDecisions(previous => Object.fromEntries(Object.entries(previous).filter(([key, decision]) =>
        decision.kind !== 'option' || response.items.some(item => item.finding === key &&
          item.options.some(option => option.label === decision.text)))))
    } catch (err) {
      setError(err.message)
    } finally {
      pending.current = false
      setBusy('')
    }
  }

  async function generateDraft() {
    if (pending.current) return
    const chosen = agenda.flatMap(item => {
      const decision = decisions[item.key]
      return decision?.text.trim() ? [{ finding: item.key, text: decision.text.trim() }] : []
    })
    go('apply')
    setDraft(null)
    setAccepted([])
    if (!chosen.length) {
      setDraft({ edits: [], notes: [] })
      return
    }
    pending.current = true
    setBusy('수정안 만드는 중')
    try {
      const response = await request(`/reviews/${session.id}/draft-edits`, {
        token: session.token, body: { review_id: result.review_id, decisions: chosen },
      })
      setDraft(response)
      setAccepted(response.edits.map(() => true))
    } catch (err) {
      setError(err.message)
    } finally {
      pending.current = false
      setBusy('')
    }
  }

  function applyAndRecheck(edits) {
    try {
      const counts = {}
      for (const edit of edits) counts[edit.document] = (counts[edit.document] ?? 0) + 1
      const skipped = result.findings.filter(finding => !agenda.some(item => item.key === finding.key))
      runReview(applyEdits(reviewedDocs, edits), decisionRecord(agenda, decisions), { counts, skipped })
    } catch (err) {
      setError(err.message)
    }
  }

  const dirty = documents.some((doc, index) => normalizeText(doc.text) !== reviewedDocs[index]?.text)
  const issues = result?.issues ?? []
  const resolved = issues.filter(issue => issue.status === 'resolved')
  const recheck = issues.filter(issue => issue.needs_recheck)
  const findingCount = result?.findings.length ?? 0
  const rechecked = resolved.length > 0 || !!summary?.files?.length
  const resultTitle = rechecked
    ? (findingCount ? `남아 있는 안건 ${findingCount}개` : '남아 있는 안건이 없어요')
    : `확인할 안건 ${findingCount}개`
  const typeCounts = Object.keys(typeLabels).map(type => [type,
    (result?.findings ?? []).filter(finding => findingType(finding, reviewedDocs) === type).length]).filter(([, count]) => count)

  return <>
    <AppHeader />
    <main>
      {screen === 'agenda' && <Agenda items={agenda} documents={reviewedDocs} onChange={setAgenda} onBack={() => go('review')}
        onDecide={dirty ? undefined : () => go('decide')} needsReview={dirty} />}
      {screen === 'decide' && <Decide agenda={agenda} documents={reviewedDocs} decisions={decisions} options={options} busy={busy} error={error}
        onChoose={(key, value) => setDecisions(previous => ({ ...previous, [key]: value }))}
        onOptions={generateOptions} onDraft={generateDraft} onBack={() => go('agenda')} />}
      {screen === 'apply' && <Apply agenda={agenda} documents={reviewedDocs} decisions={decisions} draft={draft} accepted={accepted}
        busy={busy} error={error} onBack={() => go('decide')} onRetry={generateDraft} onApply={applyAndRecheck}
        onAccept={(index, value) => setAccepted(previous => previous.map((item, current) => current === index ? value : item))}
        onFinish={() => {
          setSummary({ result, files: [], documents: reviewedDocs, record: decisionRecord(agenda, decisions),
            skipped: result.findings.filter(finding => !agenda.some(item => item.key === finding.key)) })
          go('done')
        }} />}
      {screen === 'done' && <Done summary={summary} documents={summary.documents ?? reviewedDocs} onBack={() => go('review')}
        onNew={() => reset()} onReuse={() => reset(true)} />}
      {screen === 'review' && <>
      <section className="hero">
        <ScreenHead step={1} />
        <h1>지난 회의의 결정이 기획안에 반영됐는지 확인하세요.</h1>
        <p>회의록과 기획안을 붙여넣거나 파일로 올리면, 서로 다르게 적힌 부분을 원문 근거와 함께 찾아 다음 회의 안건으로 정리해요. 여러 사람이 쓴 명세를 함께 넣으면 문서끼리 어긋난 부분도 찾아요.</p>
        {demo && !session && <p className="demo-hint">예시 회의록과 기획안이 들어 있어요. <strong>검토하기</strong>를 눌러 AI가 어떻게 검토하는지 따라가 보세요.</p>}
        {!session && !demo && <Button variant="soft" icon="doc" disabled={!!busy || attaching}
          loading={busy === '예시 불러오는 중'} onClick={loadExamples}>
          회의록과 기획안 예시 불러오기
        </Button>}
      </section>
      <form onSubmit={run}>
        <div className="docs">
          {documents.map(doc => <DocPanel key={doc.id} doc={doc}
            locked={!!busy || demo}
            onReading={active => setReading(previous => ({ ...previous, [doc.id]: active }))}
            onRemove={!session && !busy && !attaching && !['minutes', 'plan'].includes(doc.id)
              ? () => setDocuments(previous => previous.filter(item => item.id !== doc.id)) : undefined}
            onRename={!session && !busy && !['minutes', 'plan'].includes(doc.id)
              ? name => setDocuments(previous => previous.map(item => item.id === doc.id ? { ...item, name } : item)) : undefined}
            onChange={text => setDocuments(previous => previous.map(item => item.id === doc.id ? { ...item, text } : item))} />)}
        </div>
        {!session && !demo && documents.length < 5 && <section className="add-doc row between"
          onDragOver={event => {
            if (event.dataTransfer.types.includes('Files')) event.preventDefault()
          }}
          onDrop={event => {
            event.preventDefault()
            attachDocuments(event.dataTransfer.files)
          }}>
          <div><strong>검토할 문서 추가</strong><p className="muted">기획안과 명세를 최대 4개까지 검토할 수 있어요.</p></div>
          <div className="row">
            <Button variant="outline" icon="plus" disabled={!!busy || attaching} onClick={addDocument}>입력칸 추가</Button>
            <Button variant="secondary" icon="attach" disabled={!!busy || attaching}
              loading={busy === '파일 읽는 중'} onClick={() => multiFileInput.current.click()}>파일 여러 개 첨부</Button>
            <input type="file" ref={multiFileInput} multiple hidden accept={accept} onChange={event => {
              attachDocuments(event.target.files)
              event.target.value = ''
            }} />
          </div>
        </section>}
        <div className="actions">
          {session && <Button variant="secondary" size="lg" icon="plus" disabled={!!busy || attaching} onClick={() => reset()}>새 검토</Button>}
          <Button variant="primary" size="lg" type="submit" loading={busy === '검토 중'}
            disabled={!!busy || attaching || documents.some(doc => !doc.text.trim() || !doc.name.trim())}>
            {session ? '수정본 검토하기' : '검토하기'}
          </Button>
        </div>
        {busy === '검토 중' && <StatusPanel kind="loading" docCount={documents.length} />}
        {busy && busy !== '검토 중' && <p className="card" role="status">{busy}이에요. 잠시 기다려 주세요.</p>}
        {reviewFailed && !busy && <StatusPanel kind="error" detail={error} onRetry={() => runReview(documents)} />}
        {error && !reviewFailed && <p className="card error" role="alert">{error}</p>}
      </form>
      {result && <section className="results" aria-labelledby="review-results">
        <div className="results-head">
          <div className="results-title">
            <h2 id="review-results" ref={resultsHeading} tabIndex={-1}>{resultTitle}</h2>
            <span>{`회의록 1개와 검토할 문서 ${reviewedDocs.length - 1}개를 비교했어요`}</span>
          </div>
          {!!typeCounts.length && <div className="row">
            {typeCounts.map(([type, count]) => <TypeChip key={type} type={type} count={count} />)}
          </div>}
        </div>
        {result.coverage === 'partial' && <p className="notice">일부 문서만 검토했어요. 전체 반영 여부는 아직 확인할 수 없어요.</p>}
        {!!result.limitations.length && <ul>{result.limitations.map((message, index) => <li key={index}>{message}</li>)}</ul>}
        {reviewedDocs.length > 2 && !!result.findings.length && <div className="filter-row" aria-label="문서별 보기" role="group">
          <span className="filter-label">문서별 보기</span>
          {[{ id: '', name: '전체' }, ...reviewedDocs].map(doc => {
            const count = doc.id ? result.findings.filter(item => item.evidence.some(ref => ref.document === doc.id)).length : result.findings.length
            return <button key={doc.id} type="button" className="filter-pill" aria-pressed={filter === doc.id}
              onClick={() => setFilter(doc.id)}>{doc.name} <span>{count}</span></button>
          })}
        </div>}
        <div className="result-layout">
        <div className="stack">
        {!!resolved.length && <div className="resolved-box">
          <span className="resolved-title">해결된 안건 {resolved.length}개</span>
          {resolved.map(issue => <div className="resolved-row" key={issue.id}>
            <Icon name="check" size={16} />
            <span>{issue.title}</span>
            <span className="resolved-tag">문서에 반영됨</span>
          </div>)}
        </div>}
        {!!recheck.length && <div className="notice">
          <h3>다시 확인할 안건 {recheck.length}개</h3>
          <ul>{recheck.map(issue => <li key={issue.id}>{issue.title}</li>)}</ul>
        </div>}
        {result.findings.filter(finding => !filter || finding.evidence.some(ref => ref.document === filter)).map(finding => {
          const selected = agenda.some(item => item.key === finding.key)
          return <FindingCard key={finding.key} finding={finding} documents={reviewedDocs} selected={selected}
            disabled={!!busy} onToggle={() => toggle(finding)} />
        })}
        {filter && result.findings.length > 0 && !result.findings.some(item => item.evidence.some(ref => ref.document === filter)) && <p className="card">이 문서를 근거로 한 안건이 없어요.</p>}
        {!result.findings.length && !!resolved.length && <div className="all-resolved">지난 회의의 결정이 모든 문서에 반영됐고, 문서끼리 어긋난 부분도 없어요.</div>}
        {!result.findings.length && !resolved.length && <StatusPanel kind="empty" scopeRows={reviewedDocs.map(doc => ({
          label: `${doc.role === 'base' ? '기준' : '검토'} · ${doc.name}`,
          lines: doc.text.split('\n').filter(line => line.trim()).length,
        }))} />}
        </div>
        <AgendaPreview items={agenda} documents={reviewedDocs} disabled={!!busy || attaching}
          onOpen={() => go('agenda')} onRemove={toggle} />
        </div>
      </section>}
      {result && <div className="bottom-bar">
        <div className="bottom-bar-inner">
          <span>다음 회의 안건 <strong>{agenda.length}</strong>개</span>
          <Button variant="primary" iconAfter="arrowRight" disabled={!!busy || attaching || !agenda.length}
            onClick={() => go('agenda')}>안건 정리하기</Button>
        </div>
      </div>}
      </>}
    </main>
  </>
}
