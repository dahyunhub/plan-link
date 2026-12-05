import { useEffect, useState } from 'react'
import { Button } from './Button.jsx'

const reviewSteps = ['회의록에서 결정 사항 찾기', '문서마다 문장 대조하기', '확인 안건 정리하기']
const draftSteps = ['결정 내용 읽기', '문서에서 고칠 문장 찾기', '수정 문장 만들기']

/** 단계는 서버 진행률이 아니라 경과 시간으로 넘어가요. 마지막 단계에서는 응답이 올 때까지 머물러요. */
function useElapsedStep(active, total, interval = 4000) {
  const [step, setStep] = useState(0)
  useEffect(() => {
    if (!active) return undefined
    setStep(0)
    const timer = setInterval(() => setStep(current => Math.min(current + 1, total - 1)), interval)
    return () => clearInterval(timer)
  }, [active, total, interval])
  return step
}

/**
 * 시안 StatusPanel.dc.html
 * kind: loading · error · empty · drafting · draftError
 */
export function StatusPanel({ kind, docCount, decisionCount, scopeRows = [], detail, onRetry, onBack }) {
  const drafting = kind === 'drafting' || kind === 'draftError'
  const loading = kind === 'loading' || kind === 'drafting'
  const failed = kind === 'error' || kind === 'draftError'
  const labels = drafting ? draftSteps : reviewSteps
  const step = useElapsedStep(loading, labels.length)

  return <section className="status-panel" role={failed ? 'alert' : 'status'} aria-live="polite">
    {loading && <>
      <div className="status-text">
        <h2>{drafting ? '수정안을 만들고 있어요' : `문서 ${docCount}개를 비교하고 있어요`}</h2>
        <p>{drafting
          ? `결정 ${decisionCount}개를 문서에 맞춰 고치는 중이에요. 끝나면 문서별 수정 전·후가 나타나요.`
          : '검토가 끝나면 이 자리에 확인할 안건이 나타나요.'}</p>
      </div>
      <div className="status-bar" aria-hidden="true">
        <div style={{ width: `${Math.round(((step + 0.5) / labels.length) * 100)}%` }} />
      </div>
      <ol className="status-steps">
        {labels.map((label, index) => <li key={label}
          className={index < step ? 'done' : index === step ? 'current' : ''}>
          <span aria-hidden="true" />{label}
        </li>)}
      </ol>
    </>}

    {failed && <div className="status-error">
      <div className="status-error-body">
        <svg aria-hidden="true" width="40" height="40" viewBox="0 0 40 40">
          <circle cx="20" cy="20" r="20" fill="#FFEDD5" />
          <path d="M20 11v11" stroke="#B5530F" strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="20" cy="28" r="1.8" fill="#B5530F" />
        </svg>
        <div className="status-text">
          <h2>{drafting ? '수정안을 만들지 못했어요' : '검토하지 못했어요'}</h2>
          <p>{drafting
            ? '입력한 결정은 그대로 남아 있어요. 다시 시도하거나, 결정을 고친 뒤 다시 만들어 주세요.'
            : '입력한 문서는 그대로 남아 있으니 다시 시도해 주세요.'}</p>
          {detail && <p className="status-detail">{detail}</p>}
        </div>
      </div>
      <div className="row">
        {onBack && <Button variant="secondary" onClick={onBack}>{drafting ? '결정 고치기' : '돌아가기'}</Button>}
        {onRetry && <Button variant="primary" icon="refresh" onClick={onRetry}>다시 시도</Button>}
      </div>
    </div>}

    {kind === 'empty' && <>
      <svg aria-hidden="true" width="40" height="40" viewBox="0 0 40 40">
        <circle cx="20" cy="20" r="20" fill="#F0EEEC" />
        <path d="M13 20.5l4.5 4.5L27 15.5" fill="none" stroke="#44403C" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <h2 className="status-empty-title">이번 검토에서 확인 안건을 찾지 못했어요</h2>
      <div className="status-scope">
        <span className="status-scope-label">검토 범위</span>
        {scopeRows.map(row => <span key={row.label}>{row.label} — 내용 {row.lines}줄</span>)}
        <span>회의록과 각 문서, 문서끼리 서로 비교했어요.</span>
      </div>
    </>}
  </section>
}
