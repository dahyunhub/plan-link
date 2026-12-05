import { request } from './api.js'

export const accept = '.md,.markdown,.txt,.docx,.pdf'
const maxBytes = 10 * 1024 * 1024

export async function readDocument(file) {
  if (file.size > maxBytes) throw new Error('10MB 이하 파일만 올릴 수 있어요.')
  if (/\.hwpx?$/i.test(file.name)) {
    throw new Error('HWP·HWPX는 PDF로 저장해서 올리거나 내용을 붙여넣어 주세요.')
  }
  let text
  if (/\.(md|markdown|txt)$/i.test(file.name)) {
    text = await file.text()
  } else if (/\.(docx|pdf)$/i.test(file.name)) {
    const body = new FormData()
    body.set('file', file)
    text = (await request('/extract-text', { body })).text
  } else {
    throw new Error('MD, TXT, DOCX 또는 PDF 파일을 올려 주세요.')
  }
  if (!text?.trim()) throw new Error('파일에서 읽을 수 있는 글자를 찾지 못했어요.')
  return text
}

export function fileTitle(file) {
  return file.name.replace(/\.[^.]+$/, '').slice(0, 120) || '첨부 문서'
}
