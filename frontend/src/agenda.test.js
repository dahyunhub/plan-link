import assert from 'node:assert/strict'
import test from 'node:test'
import { agendaText } from './agenda.js'

test('exports edited questions in the selected order', () => {
  const items = [{ question: '두 번째 안건\n추가 확인' }, { question: '첫 번째 안건' }]
  assert.equal(agendaText(items, 'md'), '## 다음 회의 안건\n\n1. 두 번째 안건\n   추가 확인\n2. 첫 번째 안건')
  assert.match(agendaText(items, 'text'), /^다음 회의 안건/)
})
