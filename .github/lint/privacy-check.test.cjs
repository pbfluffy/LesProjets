// node --test .github/lint/privacy-check.test.cjs
// Fake secrets are glued together at run time so no scanner mistakes this file for a leak.
const test = require('node:test')
const assert = require('node:assert/strict')
const { problems, scanDiff } = require('./privacy-check.cjs')
const T = 'growing-up/test/x.test.js'
const hit = (f, l) => problems(f, l).length > 0

test('secrets are stopped in any file', () => {
  for (const s of ['AKIA' + 'A'.repeat(16), 'sk-' + 'ant-' + 'a'.repeat(30), 'ghp_' + 'a'.repeat(36), '-----BEGIN ' + 'PRIVATE KEY-----']) {
    assert.ok(hit('studio/index.html', `const k = "${s}"`), s.slice(0, 5))
  }
  assert.ok(hit('a.js', 'pass' + 'word: "abcdefgh12345"'))
})

test('real-looking emails are stopped, made-up ones are not', () => {
  assert.ok(hit('README.md', 'write to someone' + '@' + 'gmail.com'))
  assert.ok(!hit('README.md', 'write to ann@example.com'))
  assert.ok(!hit('README.md', 'Co-Authored-By: Claude <noreply@anthropic.com>'))
})

test('exact amounts are stopped in tests of money apps, round ones are not', () => {
  for (const n of ['1234' + '567', '1,234' + ',567', '98' + '765.43', '1_234' + '_567']) assert.ok(hit(T, `calc(${n})`), n.length)
  for (const n of ['1500000', '1,500,000', '60_000', '2026', '9000']) assert.ok(!hit(T, `calc(${n})`), n)
  assert.ok(!hit('wildlight-expedition/test/a.js', 'hp(' + '12345' + ')'))
  assert.ok(!hit(T, 'calc(' + '1234567' + ') // privacy-ok made-up'))
})

test('Thai ID numbers are stopped, timestamps are not', () => {
  const base = '110170020345'
  const sum = [...base].reduce((s, c, i) => s + Number(c) * (13 - i), 0)
  assert.ok(hit('a.js', 'id ' + base + ((11 - (sum % 11)) % 10)))
  assert.ok(!hit('a.js', 'at: 1798296649227'))
})

test('only added lines are read, with the right place', () => {
  const mail = 'x' + '@' + 'gmail.com'
  const d = `diff --git a.md a.md\n--- a.md\n+++ a.md\n@@ -3 +3,2 @@\n-${mail}\n+fine\n+${mail}\n`
  assert.deepEqual(scanDiff(d), [{ file: 'a.md', line: 4, kind: 'email address' }])
})
