import { test } from 'node:test'
import assert from 'node:assert/strict'
import { grade, gradeBest, wordClasses } from '../src/grade.js'

test('exact phrase scores 100', () => {
  assert.equal(grade('Tu dis toujours la vérité', 'tu dis toujours la vérité').pct, 100)
})

test('punctuation and case are ignored', () => {
  assert.equal(grade('Ça va ben ?', 'ça va ben').pct, 100)
})

test('missing accents score 85% per word', () => {
  assert.equal(grade('vérité', 'verite').pct, 85)
})

test('extra words cost points', () => {
  assert.ok(grade('Rouge', 'rouge rouge rouge').pct < 100)
})

test('empty or unrelated speech scores low', () => {
  assert.equal(grade('Rouge', '').pct, 0)
  assert.equal(grade('Mon père et ma mère', 'hello world').pct, 0)
})

test('gradeBest keeps the best alternative', () => {
  const r = gradeBest('On se parle tantôt', ['on se parle tant tôt', 'on se parle tantôt'])
  assert.equal(r.pct, 100)
  assert.equal(r.heard, 'on se parle tantôt')
  assert.equal(gradeBest('Rouge', ['', '  ']), null)
})

test('wordClasses marks hyphenated words by their weakest part', () => {
  const { marks } = grade("Ton thé t'a-t-il ôté ta toux ?", "ton thé ôté ta toux")
  const cls = wordClasses("Ton thé t'a-t-il ôté ta toux ?", marks)
  assert.equal(cls[0].c, 'g')
  assert.equal(cls[2].c, 'x')
})
