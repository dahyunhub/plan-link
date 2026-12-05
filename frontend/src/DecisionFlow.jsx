import { useState } from 'react'
import { downloadText } from './agenda.js'
import { applyEdits } from './draft.js'
import { Button } from './components/Button.jsx'
import { ChangeItem } from './components/ChangeItem.jsx'
import { DecisionCard } from './components/DecisionCard.jsx'
import { ScreenHead } from './components/ScreenHead.jsx'
import { StatusPanel } from './components/StatusPanel.jsx'
import { TypeChip, findingType } from './components/TypeChip.jsx'

export function outputName(doc) {
  return `${doc.name.replace(/[\\/:*?"<>|]/g, '_')}_${doc.role === 'base' ? '결정반영본' : '수정본'}.md`
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}

function decisionLabel(decision) {
  if (!decision) return '미입력 · 보류로 처리'
  if (decision.kind === 'hold') return '보류'
  if (decision.kind === 'custom') return decision.text.trim() ? '직접 입력' : '직접 입력 · 내용 없음'
  return decision.text
}

export function Decide({ agenda, documents, decisions, options, busy, error, onChoose, onOptions, onDraft, onBack }) {
  const invalid = agenda.some(item => {
    const decision = decisions[item.key]
    return decision?.kind === 'custom' && !decision.text.trim()
  })
  const decided = agenda.filter(item => decisions[item.key] && decisions[item.key].kind !== 'hold').length
  const undecided = agenda.filter(item => !decisions[item.key]).length

  return <section className="screen">
    <ScreenHead step={3} backLabel="안건 정리로 돌아가기" onBack={onBack} disabled={!!busy} />
    <div className="screen-title">
      <h1>회의에서 정한 내용을 입력하세요</h1>
      <p>안건마다 회의 결과를 고르면, 결정에 맞게 문서별 수정안을 만들어요. 아직 정하지 못한 안건은 보류로 두면 돼요.</p>
    </div>
    <div className="split">
      <div className="split-main">
        <div className="options-bar">
          <Button variant="soft" icon="refresh" disabled={!!busy} loading={busy === '결정 보기 만드는 중'} onClick={onOptions}>
            {Object.keys(options).length ? '결정 보기 다시 만들기' : '결정 보기 만들기'}
          </Button>
          <span className="muted">AI가 안건마다 고를 수 있는 결정을 제안해요.</span>
        </div>
        {busy && busy !== '결정 보기 만드는 중' && <p className="card" role="status">{busy}이에요.</p>}
        {error && <p className="card error" role="alert">{error}</p>}
        {agenda.map((item, index) => <DecisionCard key={item.key} item={item} num={index + 1} documents={documents}
          options={options[item.key]} decision={decisions[item.key]} disabled={!!busy}
          onChoose={value => onChoose(item.key, value)} />)}
      </div>
      <aside className="split-aside" aria-label="결정 입력 현황">
        <div className="aside-head">
          <h2 className="aside-title">결정 현황</h2>
          <span className="aside-count">{decided} / {agenda.length}</span>
        </div>
        <ol className="decide-summary">
          {agenda.map((item, index) => {
            const decision = decisions[item.key]
            const state = !decision ? 'todo' : decision.kind === 'hold' ? 'hold' : 'done'
            return <li key={item.key}>
              <span className={`summary-dot dot-${state}`} aria-hidden="true" />
              <span><strong>{index + 1}번</strong> <span className="summary-label">{decisionLabel(decision)}</span></span>
            </li>
          })}
        </ol>
        <p className="aside-note">{undecided ? `입력하지 않은 안건 ${undecided}개는 보류로 처리돼요.` : '모든 안건의 결정을 입력했어요.'}</p>
        {invalid && <p className="aside-note error">직접 입력을 고른 안건에 결정 내용을 적어 주세요.</p>}
        <Button variant="primary" size="lg" full iconAfter="arrowRight" disabled={!!busy || invalid} onClick={onDraft}>수정안 만들기</Button>
      </aside>
    </div>
  </section>
}

export function Apply({ agenda, documents, decisions, draft, accepted, busy, error, onAccept, onBack, onRetry, onApply, onFinish }) {
  const [message, setMessage] = useState('')
  const edits = draft?.edits ?? []
  const selected = edits.filter((_, index) => accepted[index])
  const numbers = new Map(agenda.map((item, index) => [item.key, index + 1]))
  const types = new Map(agenda.map(item => [item.key, findingType(item, documents)]))
  const drafting = busy === '수정안 만드는 중'
  const decisionCount = agenda.filter(item => decisions[item.key]?.text?.trim()).length
  const groups = documents.map(doc => ({
    doc,
    changes: edits.map((edit, index) => ({ edit, index })).filter(({ edit }) => edit.document === doc.id),
  })).filter(group => group.changes.length)
  const unchanged = documents.filter(doc => !groups.some(group => group.doc.id === doc.id))
  const logs = [
    ...agenda.flatMap((item, index) => {
      const decision = decisions[item.key]
      return !decision || decision.kind === 'hold' ? [{ num: index + 1, kind: '보류', question: item.question, text: '다음 회의로 넘겨요.' }] : []
    }),
    // AI가 수정안을 낸 결정에도 설명 메모를 붙이는 경우가 있어, 고치지 않은 결정의 메모만 보여줘요.
    ...(draft?.notes ?? []).filter(note => !edits.some(edit => edit.finding === note.finding)).map(note => ({ num: numbers.get(note.finding), kind: '확인 필요',
      question: agenda.find(item => item.key === note.finding)?.question ?? '', text: note.text })),
  ]

  function chosenFor(doc) {
    return selected.filter(edit => edit.document === doc.id)
  }

  async function copyRequest(doc, changes) {
    const lines = [`[기획이음] ‘${doc.name}’ 수정 요청 ${changes.length}곳`, '']
    changes.forEach((edit, index) => {
      lines.push(`${index + 1}. ${numbers.get(edit.finding)}번 안건 · ${decisions[edit.finding]?.text?.trim() ?? ''}`)
      lines.push(`   - 수정 전: ${edit.kind === 'insert' ? `(${edit.line + 1}번째 줄 앞에 새 줄 추가)` : edit.before}`)
      lines.push(`   - 수정 후: ${edit.after}`)
    })
    setMessage(await copyText(lines.join('\n'))
      ? `‘${doc.name}’ 수정 요청을 복사했어요. 작성자에게 보내주세요.` : '복사하지 못했어요. 다시 눌러주세요.')
  }

  function download(doc) {
    downloadText(outputName(doc), applyEdits([doc], chosenFor(doc))[0].text)
    setMessage(`${outputName(doc)} 파일을 내려받았어요.`)
  }

  function downloadAll() {
    const targets = groups.filter(({ doc }) => chosenFor(doc).length)
    targets.forEach(({ doc }) => downloadText(outputName(doc), applyEdits([doc], chosenFor(doc))[0].text))
    setMessage(`파일 ${targets.length}개를 내려받았어요.`)
  }

  async function copyLog() {
    const text = logs.map(log => `${log.num}번 안건 · ${log.kind}\n   ${log.question}\n   → ${log.text}`).join('\n')
    setMessage(await copyText(text) ? '결정 기록을 복사했어요.' : '복사하지 못했어요. 다시 눌러주세요.')
  }

  return <section className="screen">
    <ScreenHead step={4} backLabel="결정 입력으로 돌아가기" onBack={onBack} disabled={!!busy} />
    <div className="screen-title">
      <h1>결정을 문서에 반영한 수정안이에요</h1>
      <p>{draft
        ? `결정 ${decisionCount}개를 문서 ${groups.length}개에 반영하는 수정 ${edits.length}곳을 만들었어요. 반영할 수정만 골라주세요.`
        : '결정 내용을 바탕으로 문서별 수정안을 만들어요.'}</p>
    </div>
    {drafting && <StatusPanel kind="drafting" decisionCount={decisionCount} />}
    {busy && !drafting && busy !== '검토 중' && <p className="card" role="status">{busy}이에요.</p>}
    {error && !draft && !busy && <StatusPanel kind="draftError" detail={error} onRetry={onRetry} onBack={onBack} />}
    {draft && <div className="split">
      <div className="split-main apply-main">
        {error && <p className="card error" role="alert">{error}</p>}
        {!groups.length && <div className="dashed-note">고칠 문서가 없어요. 결정이 모두 보류이거나, 문서를 바꾸지 않는 결정이에요.</div>}
        {groups.map(({ doc, changes }) => {
          const chosen = chosenFor(doc)
          const base = doc.role === 'base'
          return <section className="apply-group" key={doc.id}>
            <div className="apply-group-head">
              <div className="apply-group-title">
                <h2>{base ? `${doc.name} · 결정 반영본` : doc.name}</h2>
                <span>수정 {changes.length}곳 · {chosen.length}곳 반영</span>
              </div>
              <div className="row">
                <Button variant="ghost" size="sm" icon="copy" disabled={!chosen.length || !!busy} onClick={() => copyRequest(doc, chosen)}>수정 요청 복사</Button>
                <Button variant="secondary" size="sm" icon="doc" disabled={!chosen.length || !!busy} onClick={() => download(doc)}>
                  {base ? '결정 반영본 받기' : '이 문서 수정본 받기'}
                </Button>
              </div>
            </div>
            {base && <p className="base-note">회의에서 지난 결정을 바꾼 안건이에요. 원본 회의록은 그대로 두고, 바뀐 결정을 반영한 기준 문서를 새로 만들어요. 다음 검토 때 이 파일을 기준 문서로 넣으세요.</p>}
            {changes.map(({ edit, index }) => <ChangeItem key={index} edit={edit} num={numbers.get(edit.finding)}
              type={types.get(edit.finding)} decision={decisions[edit.finding]?.text?.trim()}
              accepted={!!accepted[index]} disabled={!!busy} onToggle={value => onAccept(index, value)} />)}
          </section>
        })}
        {!!unchanged.length && <p className="unchanged">고칠 곳이 없는 문서: {unchanged.map(doc => <span key={doc.id}>{doc.name}</span>)}</p>}
        {!!logs.length && <section className="card log-card">
          <div className="apply-group-head">
            <div className="apply-group-title">
              <h2>문서를 고치지 않는 결정</h2>
              <span>보류했거나, 고칠 문장을 자동으로 찾지 못한 결정이에요.</span>
            </div>
            <Button variant="secondary" size="sm" icon="copy" onClick={copyLog}>결정 기록 복사</Button>
          </div>
          <ul className="log-list">
            {logs.map((log, index) => <li key={index}>
              <span className={`log-kind${log.kind === '보류' ? '' : ' warn'}`}>{log.kind}</span>
              <strong>{log.num}번 안건 · {log.question}</strong>
              <span className="muted">{log.text}</span>
            </li>)}
          </ul>
        </section>}
      </div>
      <aside className="split-aside" aria-label="수정본 반영">
        <div className="aside-head">
          <h2 className="aside-title">수정본 반영</h2>
          <span className="aside-count">{selected.length} / {edits.length}곳</span>
        </div>
        <p className="aside-note">고른 수정을 문서에 적용한 뒤 다시 검토해요. 남은 안건이 없는지 바로 확인할 수 있어요.</p>
        <Button variant="primary" size="lg" full icon="refresh" loading={busy === '검토 중'} disabled={!!busy || !selected.length}
          onClick={() => onApply(selected)}>수정본으로 다시 검토</Button>
        <Button variant="secondary" full icon="doc" disabled={!!busy || !selected.length} onClick={downloadAll}>수정본 모두 받기 (.md)</Button>
        <Button variant="ghost" full disabled={!!busy} onClick={onFinish}>다시 검토하지 않고 마무리</Button>
        <span className="aside-note" role="status">{message}</span>
      </aside>
    </div>}
  </section>
}

export function Done({ summary, documents, onBack, onNew, onReuse }) {
  const [message, setMessage] = useState('')
  const issues = summary.result.issues
  const remaining = issues.filter(issue => issue.status !== 'resolved')
  const resolvedCount = issues.length - remaining.length
  const files = summary.files
  const skipped = summary.skipped ?? []

  async function copyRemaining() {
    const text = ['다음 회의 안건', '', ...remaining.map((issue, index) => `${index + 1}. ${issue.action || issue.title}`)].join('\n')
    setMessage(await copyText(text) ? '남은 안건을 복사했어요.' : '복사하지 못했어요. 다시 눌러주세요.')
  }

  async function copyRecord() {
    setMessage(await copyText(summary.record) ? '결정 기록을 복사했어요. 이번 회의록에 붙여넣으세요.' : '복사하지 못했어요. 다시 눌러주세요.')
  }

  function downloadAll() {
    files.forEach(doc => downloadText(outputName(doc), doc.text))
    setMessage(`파일 ${files.length}개를 내려받았어요.`)
  }

  return <section className="screen">
    <ScreenHead step={5} backLabel="검토 결과 보기" onBack={onBack} />
    <div className="screen-title">
      <h1>{remaining.length ? `남은 안건 ${remaining.length}개는 다음 회의로 넘겨요` : '이번 검토를 마쳤어요'}</h1>
      <p>{files.length
        ? `결정한 내용을 문서에 반영하고 다시 검토했어요. ${remaining.length ? '남은 안건은 다음 회의 안건으로 가져가세요.' : '남은 안건이 없어요.'}`
        : '수정본으로 다시 검토하지 않았어요. 결정 기록과 남은 안건을 확인하세요.'}</p>
      {summary.result.coverage === 'partial' && <p className="notice">일부 문서만 검토한 결과예요.</p>}
    </div>
    <div className="stat-grid">
      {[['해결한 안건', `${resolvedCount}개`], ['남은 안건', `${remaining.length}개`], ['고친 문서', `${files.length}개`]].map(([label, value]) =>
        <div className="stat-tile" key={label}><span>{label}</span><strong>{value}</strong></div>)}
    </div>
    <div className="split">
      <div className="split-main done-main">
        <section className="card done-section">
          <div className="apply-group-head">
            <div className="apply-group-title">
              <h2>다음 회의로 넘길 안건</h2>
              <span>보류했거나 아직 해결되지 않은 안건이에요.</span>
            </div>
            {!!remaining.length && <Button variant="secondary" size="sm" icon="copy" onClick={copyRemaining}>남은 안건 복사</Button>}
          </div>
          {!remaining.length && <p>남은 안건이 없어요. 모든 결정이 문서에 반영됐어요.</p>}
          {!!remaining.length && <ol className="done-list">
            {remaining.map((issue, index) => <li key={issue.id}>
              <span className="agenda-num agenda-num-sm" aria-hidden="true">{index + 1}</span>
              <div>
                <TypeChip type={findingType(issue, documents)} size="xs" />
                <span>{issue.action || issue.title}{issue.needs_recheck && <span className="muted"> · 다시 확인 필요</span>}</span>
              </div>
            </li>)}
          </ol>}
        </section>

        <section className="card done-section">
          <div className="apply-group-head">
            <div className="apply-group-title">
              <h2>이번 회의 결정 기록</h2>
              <span>이번 회의록에 붙여넣어 두면, 다음 검토 때 기준 문서로 쓸 수 있어요.</span>
            </div>
            <div className="row">
              <Button variant="secondary" size="sm" icon="copy" onClick={copyRecord}>결정 기록 복사</Button>
              <Button variant="ghost" size="sm" icon="doc" onClick={() => downloadText('회의결정기록.md', summary.record)}>.md 받기</Button>
            </div>
          </div>
          <pre className="record">{summary.record}</pre>
        </section>

        <section className="card done-section">
          <div className="apply-group-title">
            <h2>다음 회의가 끝나면</h2>
            <span>기획이음은 결과를 저장하지 않아요. 받아 둔 파일로 새 검토를 시작하면 이번 결정이 이어져요.</span>
          </div>
          <ol className="guide-list">
            <li><span aria-hidden="true">1</span><span><strong>결정 반영본</strong>과 새 회의록을 <strong>기준 문서</strong>에 넣어요.</span></li>
            <li><span aria-hidden="true">2</span><span>각 문서의 <strong>수정본</strong>을 <strong>검토할 문서</strong>에 넣어요.</span></li>
            <li><span aria-hidden="true">3</span><span>검토하면 보류했던 안건과 새로 어긋난 부분을 다시 찾아요.</span></li>
          </ol>
        </section>

        {!!skipped.length && <section className="card done-section">
          <div className="apply-group-title">
            <h2>이번에 다루지 않은 안건</h2>
            <span>이번 회의에서 다루지 않은 안건 {skipped.length}개예요. 다시 검토하면 결과에 그대로 나와요.</span>
          </div>
          <ul className="skipped-list">
            {skipped.map(finding => <li key={finding.key}><TypeChip type={findingType(finding, documents)} size="xs" />{finding.title}</li>)}
          </ul>
        </section>}
      </div>

      <aside className="split-aside" aria-label="받을 파일">
        <h2 className="aside-title">받을 파일</h2>
        {files.length
          ? <>
            <ul className="file-list">
              {files.map(doc => <li key={doc.id}>
                <span className="file-ext" aria-hidden="true">MD</span>
                <div className="file-meta">
                  <span className="file-name">{doc.role === 'base' ? `${doc.name} · 결정 반영본` : `${doc.name} · 수정본`}</span>
                  {summary.counts?.[doc.id] && <span className="file-status">수정 {summary.counts[doc.id]}곳 반영</span>}
                </div>
                <Button variant="icon" icon="doc" ariaLabel={`${outputName(doc)} 받기`} onClick={() => downloadText(outputName(doc), doc.text)} />
              </li>)}
            </ul>
            <Button variant="primary" size="lg" full icon="doc" onClick={downloadAll}>파일 모두 받기</Button>
          </>
          : <p className="aside-note">고친 문서가 없어요. 수정안 확인 화면에서 수정본으로 다시 검토하면 여기에 파일이 생겨요.</p>}
        <span className="aside-note" role="status">{message}</span>
        <div className="aside-divider" />
        <Button variant="secondary" full icon="refresh" onClick={onReuse}>이 문서들로 바로 새 검토</Button>
        <span className="aside-note">탭을 닫기 전이라면, 파일을 받지 않고도 수정본으로 바로 이어서 검토할 수 있어요.</span>
        <Button variant="ghost" full icon="plus" onClick={onNew}>빈 화면에서 새 검토</Button>
      </aside>
    </div>
  </section>
}
