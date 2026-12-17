// Pure progress helpers (no Firebase), tested in test/progress.test.js.
// best = { "unitIndex-itemIndex": best score 0–100 }.

const KEY_RE = /^\d{1,2}-\d{1,3}$/

// Keep only well-formed entries, so a bad localStorage value or an old doc
// can't break rendering or the Firestore rule (numbers 0–100, short keys).
export function cleanBest(raw) {
  const out = {}
  if (!raw || typeof raw !== 'object') return out
  for (const [k, v] of Object.entries(raw)) {
    if (KEY_RE.test(k) && typeof v === 'number' && v >= 0 && v <= 100) out[k] = Math.round(v)
  }
  return out
}

// Best scores only ever go up, so two devices merge without a "which copy
// wins?" prompt: take the higher score for every phrase.
export function mergeBest(a, b) {
  const out = { ...cleanBest(a) }
  for (const [k, v] of Object.entries(cleanBest(b))) out[k] = Math.max(out[k] ?? 0, v)
  return out
}

export function sameBest(a, b) {
  const ka = Object.keys(a), kb = Object.keys(b)
  return ka.length === kb.length && ka.every((k) => a[k] === b[k])
}

// The phrase to practise next: the lowest-scoring one already tried that is
// still under 85%; if every tried phrase is good, the first one not tried yet;
// if everything is good, the lowest score overall. Returns { u, i }.
// order = unit indexes in screen order (easy → hard), so "first not tried"
// means the easiest one; ties in score also go to the easier unit.
export function weakest(best, units, order = units.map((_, k) => k)) {
  let low = null, untried = null, lowest = null
  order.forEach((u) => units[u].items.forEach((_, i) => {
    const v = best[`${u}-${i}`]
    if (v === undefined) { if (!untried) untried = { u, i }; return }
    if (v < 85 && (!low || v < low.v)) low = { u, i, v }
    if (!lowest || v < lowest.v) lowest = { u, i, v }
  }))
  const pick = low || untried || lowest || { u: order[0] ?? 0, i: 0 }
  return { u: pick.u, i: pick.i }
}
