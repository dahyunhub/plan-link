import { defineConfig } from 'vite'

// 다른 포트의 API로 보낼 때: API_PROXY=http://127.0.0.1:8010 npm run dev
const proxy = { '/api': process.env.API_PROXY ?? 'http://127.0.0.1:8000' }

export default defineConfig({
  oxc: { jsx: { runtime: 'automatic' } },
  server: { proxy },
  preview: { proxy },
})
