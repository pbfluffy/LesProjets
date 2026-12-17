// Pure scoring, ported from the prototype. Compares what the recognizer heard
// with the target phrase, so it measures "were you understood", not accent detail
// (real phoneme scoring is backlog #4).
//   exact word = 1, same word apart from accents = 0.85,
//   Levenshtein similarity >= 0.6 → similarity × 0.7, each extra spoken word −0.25.

export const norm = (s) =>
  s.toLowerCase().replace(/[’']/g, ' ').replace(/[^\p{L}\s-]/gu, ' ').replace(/-/g, ' ').split(/\s+/).filter(Boolean)

const bare = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '')

function lev(a, b) {
  const d = [...Array(b.length + 1).keys()]
  for (let i = 1; i <= a.length; i++) {
    let p = d[0]
    d[0] = i
    for (let j = 1; j <= b.length; j++) {
      const t = d[j]
      d[j] = Math.min(d[j] + 1, d[j - 1] + 1, p + (a[i - 1] === b[j - 1] ? 0 : 1))
      p = t
    }
  }
  return d[b.length]
}

export function sim(a, b) {
  if (a === b) return 1
  if (bare(a) === bare(b)) return 0.85
  const l = Math.max(a.length, b.length)
  const s = 1 - lev(bare(a), bare(b)) / l
  return s >= 0.6 ? s * 0.7 : 0
}

// Returns { pct: 0–100, marks: per-target-word similarity (aligned by LCS-style DP) }.
export function grade(target, heard) {
  const T = norm(target), H = norm(heard), n = T.length, m = H.length
  const D = Array.from({ length: n + 1 }, () => Array(m + 1).fill(0))
  for (let i = 1; i <= n; i++)
    for (let j = 1; j <= m; j++)
      D[i][j] = Math.max(D[i - 1][j], D[i][j - 1], D[i - 1][j - 1] + sim(T[i - 1], H[j - 1]))
  const marks = Array(n).fill(0)
  let i = n, j = m
  while (i > 0 && j > 0) {
    const s = sim(T[i - 1], H[j - 1])
    if (s > 0 && Math.abs(D[i][j] - (D[i - 1][j - 1] + s)) < 1e-9) { marks[i - 1] = s; i--; j-- }
    else if (D[i - 1][j] >= D[i][j - 1]) i--
    else j--
  }
  const extra = Math.max(0, m - marks.filter((x) => x > 0).length)
  const pct = n ? Math.max(0, Math.round((100 * (marks.reduce((a, b) => a + b, 0) - extra * 0.25)) / n)) : 0
  return { pct, marks }
}

// The recognizer returns several guesses. Grade each and keep the best, so a
// correct phrase isn't marked down because the top guess was spelled oddly
// (e.g. "tantôt" vs "tantot"). Returns { pct, marks, heard }.
export function gradeBest(target, alternatives) {
  let best = null
  for (const alt of alternatives) {
    const heard = (alt || '').trim()
    if (!heard) continue
    const g = grade(target, heard)
    if (!best || g.pct > best.pct) best = { ...g, heard }
  }
  return best
}

// Colour class per displayed word of the phrase (a word like "t'a-t-il" spans
// several normalized tokens; it takes its weakest token's mark).
export function wordClasses(phrase, marks) {
  let wi = 0
  return phrase.split(/\s+/).map((w) => {
    const parts = norm(w).length
    let c = ''
    if (marks) {
      const ms = marks.slice(wi, wi + parts)
      const v = ms.length ? Math.min(...ms) : 1
      c = v >= 0.95 ? 'g' : v >= 0.5 ? 'm' : 'x'
    }
    wi += parts
    return { w, c }
  })
}
