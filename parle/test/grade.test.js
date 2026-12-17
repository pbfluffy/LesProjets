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

import { numberToFrench } from '../src/grade.js'

test('numberToFrench covers the tricky French numbers', () => {
  const cases = { 1: 'un', 21: 'vingt et un', 22: 'vingt-deux', 70: 'soixante-dix', 71: 'soixante et onze', 80: 'quatre-vingts',
    81: 'quatre-vingt-un', 90: 'quatre-vingt-dix', 99: 'quatre-vingt-dix-neuf', 100: 'cent', 200: 'deux cents', 250: 'deux cent cinquante',
    1000: 'mille', 2026: 'deux mille vingt-six', 80000: 'quatre-vingt mille' }
  for (const [n, w] of Object.entries(cases)) assert.equal(numberToFrench(+n), w, n)
})

test('numbers written as digits score like the words', () => {
  assert.equal(grade('Un, deux, trois, quatre, cinq', '1 2 3 4 5').pct, 100)
  assert.equal(grade('Soixante-dix, quatre-vingts, quatre-vingt-dix', '70 80 90').pct, 100)
  assert.equal(grade('Ça coûte vingt piasses', 'ça coûte 20 piasses').pct, 100)
  assert.equal(grade('Le spectacle commence à huit heures trente', 'le spectacle commence à 8 h 30').pct, 100)
  assert.equal(grade('Il fait moins vingt dehors', 'il fait -20 dehors').pct, 100)
  assert.equal(grade('J\'habite au deux cent cinquante, rue Saint-Denis', 'j\'habite au 250 rue Saint-Denis').pct, 100)
  assert.equal(grade('Mon anniversaire, c\'est le vingt-quatre juin', 'mon anniversaire c\'est le 24 juin').pct, 100)
})
