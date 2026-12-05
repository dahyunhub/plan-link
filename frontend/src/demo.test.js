import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { demoDraft, demoRecheck } from './demo.js'
import { demoOptions, demoReview } from './demoData.js'
import { applyEdits } from './draft.js'

const samples = ['minutes', 'plan'].map((id, index) => ({
  id, role: index ? 'target' : 'base', name: id,
  text: readFileSync(new URL(`../public/samples/${id}.md`, import.meta.url), 'utf8'),
}))

function decide(pick) {
  return demoOptions.map(item => ({ finding: item.finding, text: pick(item.options).label }))
}

test('captured edits still match the sample documents', () => {
  for (const item of demoOptions) {
    for (const option of item.options) {
      assert.doesNotThrow(() => applyEdits(samples, option.edits), `${item.finding}: ${option.label}`)
    }
  }
})

test('recheck resolves findings whose chosen option was fully applied', () => {
  const draft = demoDraft(decide(options => options[0]))
  const result = demoRecheck(applyEdits(samples, draft.edits))
  assert.deepEqual(result.findings, [])
  assert.ok(result.issues.every(issue => issue.status === 'resolved'))
})

test('postponing a decision keeps that finding open with current quotes', () => {
  const draft = demoDraft(decide(options => options.at(-1)))
  const result = demoRecheck(applyEdits(samples, draft.edits))
  assert.deepEqual(result.findings.map(item => item.key), ['onboarding-count'])
  const minutes = result.findings[0].evidence.find(ref => ref.document === 'minutes')
  assert.match(minutes.quote, /디자인 시안 검토 후 다시 정한다/)
})

test('unchanged documents resolve nothing and custom decisions get a note', () => {
  assert.equal(demoRecheck(samples).findings.length, demoReview.findings.length)
  const draft = demoDraft([{ finding: 'phone-number-required', text: '직접 쓴 결정' }])
  assert.deepEqual(draft.edits, [])
  assert.equal(draft.notes.length, 1)
})
