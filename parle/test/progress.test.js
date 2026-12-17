import { test } from 'node:test'
import assert from 'node:assert/strict'
import { cleanBest, mergeBest, sameBest, weakest } from '../src/progress.js'

const UNITS = [{ items: [1, 2, 3] }, { items: [1, 2] }]

test('cleanBest drops bad keys and values', () => {
  assert.deepEqual(cleanBest({ '0-1': 80, 'x': 5, '0-2': 150, '1-0': '9', '1-1': 42.6 }), { '0-1': 80, '1-1': 43 })
  assert.deepEqual(cleanBest(null), {})
})

test('mergeBest keeps the higher score per phrase', () => {
  assert.deepEqual(mergeBest({ '0-0': 50, '0-1': 90 }, { '0-0': 70, '1-0': 20 }), { '0-0': 70, '0-1': 90, '1-0': 20 })
})

test('sameBest compares contents', () => {
  assert.ok(sameBest({ a: 1, b: 2 }, { b: 2, a: 1 }))
  assert.ok(!sameBest({ a: 1 }, { a: 2 }))
})

test('weakest picks the lowest score under 85', () => {
  assert.deepEqual(weakest({ '0-0': 90, '0-1': 40, '1-0': 60 }, UNITS), { u: 0, i: 1 })
})

test('weakest falls back to the first untried, then the lowest', () => {
  assert.deepEqual(weakest({ '0-0': 90 }, UNITS), { u: 0, i: 1 })
  const all = { '0-0': 95, '0-1': 90, '0-2': 99, '1-0': 88, '1-1': 100 }
  assert.deepEqual(weakest(all, UNITS), { u: 1, i: 0 })
  assert.deepEqual(weakest({}, UNITS), { u: 0, i: 0 })
})

test('weakest follows the screen order for untried phrases', () => {
  const units = [{ items: [1] }, { items: [1] }, { items: [1] }]
  assert.deepEqual(weakest({}, units, [2, 0, 1]), { u: 2, i: 0 })
  assert.deepEqual(weakest({ '2-0': 95 }, units, [2, 0, 1]), { u: 0, i: 0 })
})
