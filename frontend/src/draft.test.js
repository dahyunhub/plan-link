import assert from 'node:assert/strict'
import test from 'node:test'
import { applyEdits, decisionRecord } from './draft.js'

test('applies selected edits using original line positions and normalized line endings', () => {
  const documents = [{ id: 'minutes', text: '이전 결정\r\n다른 안건\r\n' }, { id: 'plan', text: '기획안 원문' }]
  const edits = [
    { document: 'minutes', kind: 'insert', line: 0, before: '이전 결정', after: '회의 기록' },
    { document: 'minutes', kind: 'replace', line: 1, before: '다른 안건', after: '새 안건' },
  ]
  assert.deepEqual(applyEdits(documents, edits).map(doc => doc.text), ['회의 기록\n이전 결정\n새 안건\n', '기획안 원문'])
  assert.throws(() => applyEdits(documents, [{ ...edits[0], before: '다른 원문' }]), /현재 문서와 달라요/)
})

test('exports explicit and held decisions', () => {
  const record = decisionRecord([{ key: 'a', question: '전화번호' }, { key: 'b', question: '메일' }],
    { a: { kind: 'custom', text: '선택으로 확정' } })
  assert.match(record, /전화번호\n   → 선택으로 확정/)
  assert.match(record, /메일\n   → 다음 회의로 보류/)
})
