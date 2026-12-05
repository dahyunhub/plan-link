import { demo, demoRequest } from './demo.js'

const origin = (import.meta.env?.VITE_API_ORIGIN ?? '').replace(/\/$/, '')

export async function request(path, { body, token } = {}) {
  if (demo) return demoRequest(path, body)
  const headers = {}
  const multipart = body instanceof FormData
  if (body && !multipart) headers['Content-Type'] = 'application/json'
  if (token) headers.Authorization = `Bearer ${token}`
  let response
  try {
    response = await fetch(`${origin}/api${path}`, {
      method: body ? 'POST' : 'GET',
      headers,
      body: multipart ? body : body && JSON.stringify(body),
    })
  } catch {
    throw new Error('검토 서버에 연결할 수 없어요. 연결을 확인하고 다시 시도해 주세요.')
  }
  const data = await response.json().catch(() => null)
  if (!response.ok || !data) {
    throw new Error(data?.detail || '서버 응답을 확인할 수 없어요. 잠시 후 다시 시도해 주세요.')
  }
  return data
}

export function review(documents, session) {
  return session
    ? request(`/reviews/${session.id}/recheck`, { body: { documents }, token: session.token })
    : request('/reviews', { body: { documents } })
}
