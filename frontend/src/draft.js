export function normalizeText(text) {
  return text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')
}

export function applyEdits(documents, edits) {
  return documents.map(doc => {
    const lines = normalizeText(doc.text).split('\n')
    for (const edit of edits.filter(item => item.document === doc.id).sort((a, b) => b.line - a.line)) {
      if (lines[edit.line] !== edit.before) throw new Error('수정 전 문장이 현재 문서와 달라요. 다시 검토해 주세요.')
      lines.splice(edit.line, edit.kind === 'replace' ? 1 : 0, edit.after)
    }
    return { ...doc, text: lines.join('\n') }
  })
}

export function decisionRecord(agenda, decisions) {
  return ['## 회의 결정 기록', '', ...agenda.map((item, index) => {
    const decision = decisions[item.key]
    const text = !decision || decision.kind === 'hold' ? '다음 회의로 보류' : decision.text.trim()
    return `${index + 1}. ${item.question.trim()}\n   → ${text}`
  })].join('\n')
}
