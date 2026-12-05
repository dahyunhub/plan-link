export function agendaText(items, format) {
  const title = format === 'md' ? '## 다음 회의 안건' : '다음 회의 안건'
  return [
    title, '',
    ...items.map((item, index) => {
      const question = item.question.trim().replaceAll('\n', '\n   ')
      return `${index + 1}. ${question}`
    }),
  ].join('\n')
}

export function downloadText(name, text) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/markdown;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
