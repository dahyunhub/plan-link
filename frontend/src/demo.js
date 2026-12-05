import { demoOptions, demoReview } from './demoData.js'

/** GitHub Pages처럼 서버가 없는 곳에서는 VITE_DEMO=1로 빌드해 미리 받아 둔 AI 응답으로 흐름을 보여줘요. */
export const demo = import.meta.env?.VITE_DEMO === '1'

const delays = { review: 2600, options: 1400, draft: 2000 }
const wait = ms => new Promise(resolve => setTimeout(resolve, ms))
const clone = value => JSON.parse(JSON.stringify(value))

function options(finding) {
  return demoOptions.find(item => item.finding === finding)?.options ?? []
}

/** 보기의 수정안이 모두 문서에 들어가 있으면 그 보기를 반영한 것으로 봐요. */
function applied(option, lines) {
  return option.edits.length > 0 && option.edits.every(edit => lines[edit.document]?.[edit.line] === edit.after)
}

export function demoRecheck(documents) {
  const lines = Object.fromEntries(documents.map(doc => [doc.id, doc.text.split('\n')]))
  const solved = new Set(demoReview.findings
    .filter(finding => options(finding.key).some(option => option.resolves && applied(option, lines)))
    .map(finding => finding.key))
  const findings = clone(demoReview.findings).filter(finding => !solved.has(finding.key))
  for (const finding of findings) {
    for (const ref of finding.evidence) {
      const source = lines[ref.document]
      if (!source) continue
      ref.version = 2
      ref.quote = source.slice(ref.start_line - 1, ref.end_line).join('\n').trim() || ref.quote
    }
  }
  const issues = demoReview.issues.map(issue => ({ ...issue, status: solved.has(issue.key) ? 'resolved' : 'open' }))
  return {
    ...clone(demoReview),
    review_id: 'review-demo00000002',
    findings,
    issues,
    resolutions: issues.filter(issue => issue.status === 'resolved')
      .map(issue => ({ issue_id: issue.id, reason: '수정본에서 관련 문서가 같은 결정으로 맞춰졌어요.', evidence: [] })),
  }
}

export function demoDraft(decisions) {
  const edits = []
  const notes = []
  for (const decision of decisions) {
    const option = options(decision.finding).find(item => item.label === decision.text)
    if (!option) {
      notes.push({ finding: decision.finding, text: '데모에서는 AI가 제안한 보기를 고를 때만 수정안을 보여드려요. 실제 서비스에서는 직접 입력한 결정도 문서에 반영해요.' })
      continue
    }
    edits.push(...clone(option.edits))
    notes.push(...clone(option.notes))
  }
  return { edits, notes }
}

export async function demoRequest(path, body) {
  if (path === '/extract-text') throw new Error('데모에서는 파일을 첨부할 수 없어요.')
  if (path === '/reviews') {
    await wait(delays.review)
    return { ...clone(demoReview), workspace_id: 'demo', access_token: 'demo' }
  }
  if (path.endsWith('/recheck')) {
    await wait(delays.review)
    return demoRecheck(body.documents)
  }
  if (path.endsWith('/decision-options')) {
    await wait(delays.options)
    return { items: body.findings.map(finding => ({
      finding, options: options(finding).map(({ label, hint }) => ({ label, hint })),
    })) }
  }
  if (path.endsWith('/draft-edits')) {
    await wait(delays.draft)
    return demoDraft(body.decisions)
  }
  throw new Error('데모에서 지원하지 않는 요청이에요.')
}
