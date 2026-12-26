// Stops private data and secrets before they reach this PUBLIC repo, where old commits stay readable for good.
//   node .github/lint/privacy-check.cjs                 staged changes (pre-commit hook)
//   node .github/lint/privacy-check.cjs --range A..B    every commit in a range, not only the end result (pre-push hook)
// Looks only at added lines. NEVER prints the value it found, only the place and the kind.
// A line that is truly made-up or already public can carry the words "privacy-ok".
const { execFileSync } = require('node:child_process')

const SECRETS = [
  ['AWS key', /\b(AKIA|ASIA)[A-Z0-9]{16}\b/],
  ['Claude or OpenAI key', /\bsk-[A-Za-z0-9_-]{20,}/],
  ['GitHub token', /\b(gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,})/],
  ['Slack token', /\bxox[abprs]-[A-Za-z0-9-]{10,}/],
  ['private key', /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ['password or secret written in code', /\b(password|passwd|client_?secret|api_?secret|access_?token)\b["']?\s*[:=]\s*["'][^"'\s${}]{12,}["']/i],
]
const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/g
const EMAIL_OK = /@(example\.(com|org|net)|(users\.)?noreply\.[a-z.]+|anthropic\.com|system\.gserviceaccount\.com|fcm\.googleapis\.com|(mail\.)?pumbafluffycorgi\.com|[a-z0-9.-]+\.(test|example|invalid|png|jpe?g|svg|webp|js|css))$/i
// Apps about money, pay or the owner's CV: an exact-looking amount in them is suspicious.
const MONEY_APPS = /^(growing-up|job-search|stock-ranges|bill-splitter|workers\/job-search-ai)\//
const SKIP = /(^|\/)(package-lock\.json|node_modules\/.*|dist\/.*)$|\.(png|jpe?g|webp|gif|ico|woff2?|mp3|ogg|pdf)$/i

function thaiId(line) {
  for (const m of line.matchAll(/(?<![\d.])\d(?:-?\d){12}(?![\d.])/g)) {
    const d = m[0].replace(/-/g, '')
    if (d.length !== 13 || d[0] === '0') continue
    let sum = 0
    for (let i = 0; i < 12; i++) sum += Number(d[i]) * (13 - i)
    // 13-digit times in milliseconds (1.6e12 to 2e12) look the same, so only flag those when written with dashes.
    if ((11 - (sum % 11)) % 10 === Number(d[12]) && (m[0].includes('-') || !/^1[6-9]/.test(d))) return true
  }
  return false
}

// Money in a test, example or note: 5+ digits before the decimals and not a round thousand.
function exactAmount(file, line) {
  if (!MONEY_APPS.test(file) || !/(test|example|sample|fixture|demo|\.md$|\.csv$)/i.test(file)) return false
  const clean = line.replace(/https?:\/\/\S+/g, '').replace(/\d{4}-\d{2}-\d{2}/g, '')
  return [...clean.matchAll(/(?<![\w.#-])(\d{1,3}(?:[,_]\d{3})+|\d{5,9})(\.\d+)?(?![\w-])/g)].some(m => {
    const n = Number(m[1].replace(/[,_]/g, ''))
    return n >= 10000 && (n % 1000 !== 0 || Number(m[2] || 0) > 0)
  })
}

function problems(file, line) {
  if (SKIP.test(file) || /privacy-ok/.test(line)) return []
  const out = SECRETS.filter(([, re]) => re.test(line)).map(([k]) => k)
  if ((line.match(EMAIL) || []).some(e => !EMAIL_OK.test(e))) out.push('email address')
  if (thaiId(line)) out.push('number shaped like a Thai ID')
  if (exactAmount(file, line)) out.push('exact-looking amount: use made-up round numbers')
  return out
}

function scanDiff(diff) {
  const found = []
  let file = '', n = 0, inHunk = false
  for (const raw of diff.split('\n')) {
    const line = raw.replace(/\r$/, '')
    if (line.startsWith('diff --git ')) { inHunk = false; continue }
    if (!inHunk && line.startsWith('+++ ')) { file = line.slice(4).replace(/^b\//, ''); continue }
    const h = /^@@ -\S+ \+(\d+)/.exec(line)
    if (h) { n = Number(h[1]); inHunk = true; continue }
    if (!inHunk || !line.startsWith('+')) continue
    for (const kind of problems(file, line.slice(1))) found.push({ file, line: n, kind })
    n++
  }
  return found
}

const git = (...a) => execFileSync('git', a, { encoding: 'utf8', maxBuffer: 1 << 28 })
const DIFF = ['-c', 'core.quotePath=false']
const FLAGS = ['-U0', '--no-color', '--no-ext-diff', '--no-prefix']

function main(args) {
  const found = []
  if (args[0] === '--range') {
    for (const c of git('rev-list', ...args.slice(1)).split('\n').filter(Boolean)) {
      for (const f of scanDiff(git(...DIFF, 'show', '--format=', ...FLAGS, c))) found.push({ ...f, where: c.slice(0, 8) })
      git('log', '-1', '--format=%B', c).split('\n').forEach((l, i) => {
        for (const kind of problems('commit message', l)) found.push({ file: 'commit message', line: i + 1, kind, where: c.slice(0, 8) })
      })
    }
  } else {
    found.push(...scanDiff(git(...DIFF, 'diff', '--cached', ...FLAGS)))
  }
  if (!found.length) return 0
  console.error('STOPPED: possible private data or secret (values not shown):')
  for (const f of found) console.error(`  ${f.where ? f.where + ' ' : ''}${f.file}:${f.line}  ${f.kind}`)
  console.error('This repo is public. See .claude/skills/security-first/SKILL.md')
  return 1
}

module.exports = { problems, scanDiff }
if (require.main === module) process.exit(main(process.argv.slice(2)))
