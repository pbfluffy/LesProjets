import { test } from 'node:test'
import assert from 'node:assert/strict'
import { UNITS, PAIRS, ORDER, LEVELS } from '../src/content.js'

test('every unit has a CEFR level and well-formed phrases', () => {
  for (const u of UNITS) {
    assert.ok(LEVELS.includes(u.level), u.name)
    assert.ok(u.items.length > 0, u.name)
    for (const it of u.items) {
      assert.equal(it.length, 4, it[0])
      it.forEach((x) => assert.ok(typeof x === 'string' && x.trim(), it[0]))
      // Phrases are written in words: the scorer compares words, and saved
      // scores would be unfair if a digit were in the target.
      assert.ok(!/\d/.test(it[0]), it[0])
    }
  }
  for (const p of PAIRS) assert.equal(p.length, 2)
})

test('ORDER lists every unit once, easy to hard', () => {
  assert.deepEqual([...ORDER].sort((a, b) => a - b), UNITS.map((_, k) => k))
  const ranks = ORDER.map((k) => LEVELS.indexOf(UNITS[k].level))
  assert.deepEqual(ranks, [...ranks].sort((a, b) => a - b))
})

test('the first seven units keep their place (saved scores are keyed by position)', () => {
  assert.deepEqual(UNITS.slice(0, 7).map((u) => u.name), [
    'Tu & di → tsu & dzi', 'Short i, u, ou', 'Long vowels: paère, maère', 'Nasal vowels',
    'Everyday Québécois', 'The R', 'Tongue twisters'])
})

test('saved-score keys still fit the progress format', () => {
  assert.ok(UNITS.length < 100 && UNITS.every((u) => u.items.length < 1000))
})
