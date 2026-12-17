// Spaced repetition: when each practised phrase should come back.
// Pure (no React, no Firebase), tested in test/srs.test.js.
//
// srs = { "unit-item": { t, s, i, d } }
//   t  last attempt (ms since epoch)    s  that attempt's score, 0–100
//   i  interval in days                 d  due day (local day number, see dayOf)
//
// A Leitner-style ladder, simple enough to explain on screen:
//   score ≥ 85  → the gap grows: 1 → 3 → 8 → 20 → 50 days (×2.5, capped at 60)
//   50–84       → back tomorrow
//   < 50        → due again today
// Only phrases you have tried are scheduled; untried ones are "Weakest phrase"'s job.

const KEY_RE = /^\d{1,2}-\d{1,3}$/
export const GOOD = 85
export const OK = 50
const MAX_DAYS = 60

// Local calendar day as an integer, so "tomorrow" means after midnight where
// the learner is, not 24 hours later.
export function dayOf(ms) {
  const d = new Date(ms)
  return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000)
}

export function schedule(prev, pct, now) {
  let i
  if (pct >= GOOD) i = prev && prev.s >= GOOD && prev.i >= 1 ? Math.min(MAX_DAYS, Math.round(prev.i * 2.5)) : 1
  else if (pct >= OK) i = 1
  else i = 0
  return { t: now, s: Math.round(pct), i, d: dayOf(now) + i }
}

const isRec = (r) => r && typeof r === 'object'
  && [r.t, r.s, r.i, r.d].every((n) => typeof n === 'number' && Number.isFinite(n))
  && r.s >= 0 && r.s <= 100 && r.i >= 0 && r.i <= MAX_DAYS

// Keep only well-formed entries (bad localStorage or an old doc can't break anything).
export function cleanSrs(raw) {
  const out = {}
  if (!raw || typeof raw !== 'object') return out
  for (const [k, r] of Object.entries(raw)) {
    if (KEY_RE.test(k) && isRec(r)) out[k] = { t: r.t, s: r.s, i: r.i, d: r.d }
  }
  return out
}

// Two devices: for each phrase keep the record of the most recent attempt.
export function mergeSrs(a, b) {
  const out = { ...cleanSrs(a) }
  for (const [k, r] of Object.entries(cleanSrs(b))) if (!out[k] || r.t > out[k].t) out[k] = r
  return out
}

export function sameSrs(a, b) {
  const ka = Object.keys(a), kb = Object.keys(b)
  return ka.length === kb.length && ka.every((k) => b[k] && a[k].t === b[k].t && a[k].d === b[k].d)
}

// Phrases due today or earlier, most urgent first: lowest last score, then the
// longest overdue, then easy → hard (order = unit indexes in screen order).
// Entries for phrases that no longer exist are ignored. Returns [{ u, i }].
export function dueList(srs, units, order, now) {
  const today = dayOf(now)
  const rank = new Map(order.map((u, n) => [u, n]))
  return Object.entries(srs)
    .map(([k, r]) => { const [u, i] = k.split('-').map(Number); return { u, i, r } })
    .filter(({ u, i, r }) => units[u]?.items[i] && r.d <= today)
    .sort((a, b) => a.r.s - b.r.s || a.r.d - b.r.d || rank.get(a.u) - rank.get(b.u) || a.i - b.i)
    .map(({ u, i }) => ({ u, i }))
}
