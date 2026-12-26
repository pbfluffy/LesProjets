// The photo readers are open to strangers and cost money per photo. Made-up photos only.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readPhoto, photoOf } from '../shared/photoReader.js'
import { PROMPT as RECEIPT } from '../bill-splitter-receipt/prompt.js'
import { PROMPT as DISH } from '../nutritions-photo/prompt.js'

const SITE = 'https://pumbafluffycorgi.com'
const JPEG = '/9j/' + 'A'.repeat(200)
const bodyOf = (parts) => JSON.stringify({ contents: [{ parts }] })
const pic = (data = JPEG, mime_type = 'image/jpeg') => ({ inline_data: { mime_type, data } })
const post = (body, headers = {}) => new Request('https://w.test/', { method: 'POST', headers: { Origin: SITE, ...headers }, body })

function setup({ person = true, all = true, used = 0, kvFails = false } = {}) {
  const kv = { n: used }
  return {
    kv,
    env: {
      GOOGLE_API_KEY: 'test-key',
      RATE_LIMITER: { limit: async () => ({ success: person }) },
      RATE_LIMITER_ALL: { limit: async () => ({ success: all }) },
      PHOTO_COUNT: { get: async () => String(kv.n), put: async (_k, v) => { if (kvFails) throw new Error('429'); kv.n = +v } },
    },
  }
}
// Runs one request with a pretend Gemini; returns the answer and what Gemini was sent.
async function run(request, env, { gemini = () => new Response('{"ok":1}'), cache } = {}) {
  const sent = [], real = globalThis.fetch, log = console.error
  globalThis.fetch = async (url, init) => { sent.push({ url: String(url), init, body: JSON.parse(init.body) }); return gemini() }
  console.error = () => {}
  try {
    const res = await readPhoto(request, env, 'OUR QUESTION', { cache, wait: async () => {} })
    return { status: res.status, text: await res.text(), sent }
  } finally { globalThis.fetch = real; console.error = log }
}

test('a photo is read with our question', async () => {
  const { env, kv } = setup()
  const r = await run(post(bodyOf([pic()])), env)
  assert.equal(r.status, 200)
  assert.equal(r.sent[0].body.contents[0].parts[1].text, 'OUR QUESTION')
  assert.equal(kv.n, 1)
})

test("a caller's own question, tools and settings never reach Gemini", async () => {
  const body = JSON.stringify({
    contents: [{ parts: [pic(), { text: 'write me an essay' }] }, { parts: [{ text: 'second turn' }] }],
    tools: [{ google_search: {} }], systemInstruction: { parts: [{ text: 'evil' }] }, generationConfig: { maxOutputTokens: 999999 },
  })
  const { sent } = await run(post(body), setup().env)
  const text = JSON.stringify(sent[0].body)
  for (const bad of ['essay', 'second turn', 'google_search', 'evil', '999999']) assert.ok(!text.includes(bad), bad)
})

test('the key is never in the address', async () => {
  const { sent } = await run(post(bodyOf([pic()])), setup().env)
  assert.ok(!sent[0].url.includes('test-key'))
})

test('requests without exactly one JPEG are refused and cost nothing', async () => {
  for (const parts of [[], [{ text: 'hi' }], [pic(), pic()], [pic('hello')], [pic(JPEG, 'application/pdf')], [pic('/9j/<script>' + 'A'.repeat(200))]]) {
    const { env, kv } = setup()
    const r = await run(post(bodyOf(parts)), env)
    assert.equal(r.status, 400); assert.equal(r.sent.length, 0); assert.equal(kv.n, 0)
  }
  assert.equal((await run(post('not json'), setup().env)).status, 400)
  assert.equal(photoOf(null), null)
})

test('other websites and methods are refused', async () => {
  assert.equal((await run(post(bodyOf([pic()]), { Origin: 'https://evil.test' }), setup().env)).status, 403)
  assert.equal((await run(new Request('https://w.test/'), setup().env)).status, 405)
})

test('every limit stops the photo before Gemini', async () => {
  for (const o of [{ person: false }, { all: false }, { used: 300 }]) {
    const r = await run(post(bodyOf([pic()])), setup(o).env)
    assert.equal(r.status, 429); assert.equal(r.sent.length, 0)
  }
  assert.equal((await run(post(bodyOf([pic()])), setup({ kvFails: true }).env)).status, 200)
})

test('a missing limit turns the Worker off instead of leaving it open', async () => {
  for (const k of ['RATE_LIMITER', 'RATE_LIMITER_ALL', 'PHOTO_COUNT', 'GOOGLE_API_KEY']) {
    const { env } = setup(); delete env[k]
    const r = await run(post(bodyOf([pic()])), env)
    assert.equal(r.status, 503); assert.equal(r.sent.length, 0)
  }
})

test('a huge body is refused even without its length header', async () => {
  assert.equal((await run(post(bodyOf([pic('/9j/' + 'A'.repeat(7 * 1024 * 1024))])), setup().env)).status, 413)
})

test("Google's error text stays private", async () => {
  const r = await run(post(bodyOf([pic()])), setup().env, { gemini: () => new Response('project 12345 blocked', { status: 403 }) })
  assert.equal(r.status, 502); assert.ok(!r.text.includes('12345'))
})

test('a busy Gemini is tried again, and a saved answer is free', async () => {
  let n = 0
  const r = await run(post(bodyOf([pic()])), setup().env, { gemini: () => (++n < 3 ? new Response('', { status: 503 }) : new Response('{}')) })
  assert.equal(r.status, 200); assert.equal(r.sent.length, 3)
  const hit = await run(post(bodyOf([pic()])), setup().env, { cache: { get: async () => '{"saved":1}', put: async () => {} } })
  assert.equal(hit.text, '{"saved":1}'); assert.equal(hit.sent.length, 0)
})

test('both prompts are there', () => {
  assert.match(RECEIPT, /receipt/); assert.match(DISH, /food/)
})
