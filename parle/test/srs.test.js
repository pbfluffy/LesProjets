import { test } from 'node:test'
import assert from 'node:assert/strict'
import { schedule, dayOf, cleanSrs, mergeSrs, sameSrs, dueList } from '../src/srs.js'

const DAY = 86400000
const now = new Date(2026, 11, 17, 10, 0).getTime() // 17 Dec 2026, 10:00 local
const today = dayOf(now)

test('dayOf counts local calendar days', () => {
  assert.equal(dayOf(new Date(2026, 11, 17, 23, 59).getTime()), today)
  assert.equal(dayOf(new Date(2026, 11, 18, 0, 1).getTime()), today + 1)
})

test('good scores push the review further out each time', () => {
  let r = schedule(null, 90, now)
  const gaps = [r.i]
  for (let n = 0; n < 6; n++) { r = schedule(r, 95, now); gaps.push(r.i) }
  assert.deepEqual(gaps, [1, 3, 8, 20, 50, 60, 60])
  assert.equal(r.d, today + 60)
})

test('an OK score comes back tomorrow, a weak one today', () => {
  const long = { t: now, s: 95, i: 20, d: today + 20 }
  assert.deepEqual([schedule(long, 70, now).i, schedule(long, 70, now).d], [1, today + 1])
  assert.deepEqual([schedule(long, 30, now).i, schedule(long, 30, now).d], [0, today])
})

test('a good score after a slip starts the ladder again', () => {
  assert.equal(schedule({ t: now, s: 60, i: 1, d: today }, 90, now).i, 1)
})

test('cleanSrs drops bad entries', () => {
  const ok = { t: now, s: 80, i: 1, d: today + 1 }
  assert.deepEqual(cleanSrs({ '0-1': ok, 'x': ok, '0-2': { ...ok, s: 150 }, '0-3': { t: 'no' } }), { '0-1': ok })
})

test('mergeSrs keeps the most recent attempt per phrase', () => {
  const old = { t: now - DAY, s: 95, i: 8, d: today + 7 }
  const recent = { t: now, s: 40, i: 0, d: today }
  assert.deepEqual(mergeSrs({ '0-0': old }, { '0-0': recent, '1-0': old }), { '0-0': recent, '1-0': old })
  assert.deepEqual(mergeSrs({ '0-0': recent }, { '0-0': old }), { '0-0': recent })
  assert.ok(sameSrs({ '0-0': recent }, { '0-0': { ...recent } }))
  assert.ok(!sameSrs({ '0-0': recent }, { '0-0': old }))
})

test('dueList: only due phrases, weakest first, then most overdue, then easy to hard', () => {
  const units = [{ items: [1, 2] }, { items: [1, 2] }, { items: [1] }]
  const srs = {
    '0-0': { t: now, s: 70, i: 1, d: today },       // due, 70
    '0-1': { t: now, s: 90, i: 3, d: today + 3 },   // not due
    '1-0': { t: now, s: 30, i: 0, d: today },       // due, weakest
    '1-1': { t: now, s: 70, i: 1, d: today - 2 },   // due, 70, more overdue
    '2-0': { t: now, s: 70, i: 1, d: today },       // due, 70, same day as 0-0
    '9-0': { t: now, s: 10, i: 0, d: today },       // unit no longer exists
  }
  assert.deepEqual(dueList(srs, units, [2, 0, 1], now), [
    { u: 1, i: 0 }, { u: 1, i: 1 }, { u: 2, i: 0 }, { u: 0, i: 0 }])
  assert.deepEqual(dueList({}, units, [0, 1, 2], now), [])
})
