// Pure scoring, ported from the prototype. Compares what the recognizer heard
// with the target phrase, so it measures "were you understood", not accent detail
// (real phoneme scoring is backlog #4).
//   exact word = 1, same word apart from accents = 0.85,
//   Levenshtein similarity >= 0.6 → similarity × 0.7, each extra spoken word −0.25.

// French number words, for speech recognizers that write numbers as digits
// ("vingt piasses" comes back as "20 piasses"). Hyphens become spaces later in
// norm(), so "quatre-vingt-dix" and "quatre vingt dix" compare equal.
const UNIT_WORDS = ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze',
  'treize', 'quatorze', 'quinze', 'seize', 'dix-sept', 'dix-huit', 'dix-neuf']
const TEN_WORDS = ['', '', 'vingt', 'trente', 'quarante', 'cinquante', 'soixante']

function below100(n) {
  if (n < 20) return UNIT_WORDS[n]
  const t = Math.floor(n / 10), u = n % 10
  if (t <= 6) return u === 0 ? TEN_WORDS[t] : u === 1 ? `${TEN_WORDS[t]} et un` : `${TEN_WORDS[t]}-${UNIT_WORDS[u]}`
  if (t === 7) return u === 1 ? 'soixante et onze' : `soixante-${UNIT_WORDS[10 + u]}`
  if (t === 8) return u === 0 ? 'quatre-vingts' : `quatre-vingt-${UNIT_WORDS[u]}`
  return `quatre-vingt-${UNIT_WORDS[10 + u]}`
}
function below1000(n) {
  const h = Math.floor(n / 100), r = n % 100
  if (h === 0) return below100(r)
  const head = h === 1 ? 'cent' : `${UNIT_WORDS[h]} cent`
  return r ? `${head} ${below100(r)}` : h === 1 ? head : `${head}s`
}
export function numberToFrench(n) {
  if (!Number.isInteger(n) || n < 0 || n > 999999) return String(n)
  const k = Math.floor(n / 1000), r = n % 1000
  if (k === 0) return below1000(r)
  const head = k === 1 ? 'mille' : `${below1000(k).replace(/s$/, '')} mille`
  return r ? `${head} ${below1000(r)}` : head
}

// Digits → words: "8 h 30" → "huit heures trente", "1 h" → "une heure",
// "-20" → "moins vingt", "20 $" → "vingt" (the $ is dropped like other symbols).
function spellNumbers(s) {
  return s
    .replace(/(^|\s)-(?=\d)/g, '$1moins ')
    .replace(/(\d+)\s*h\s*(\d{1,2})?\b/g, (_, h, m) =>
      `${+h === 1 ? 'une heure' : `${numberToFrench(+h)} heures`}${m ? ` ${numberToFrench(+m)}` : ''}`)
    .replace(/\d+/g, (d) => ` ${numberToFrench(+d)} `)
}

export const norm = (s) =>
  spellNumbers(s.toLowerCase()).replace(/[’']/g, ' ').replace(/[^\p{L}\s-]/gu, ' ').replace(/-/g, ' ').split(/\s+/).filter(Boolean)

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
