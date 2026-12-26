// The part both photo readers share (bill-splitter-receipt, nutritions-photo): one photo in, Gemini's answer out.
//
// These two are open to people who aren't signed in, and every photo costs the owner money. The Origin check only
// stops other websites, a script can fake it. So the real protection is here:
//   - the caller sends a picture and nothing else; the question is ours (prompt.js next to each Worker), so the Worker
//     is useless as a free Gemini;
//   - three limits: per person per minute, everybody per minute, everybody per day;
//   - without its limits set up (wrangler.toml) the Worker refuses to work, instead of quietly working without them.
// Cloudflare counts the minute limits per location and roughly, so a short burst can slip through. The daily one bounds the cost.

const ALLOWED_ORIGIN = 'https://pumbafluffycorgi.com'
const GEMINI_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent'
const RETRY_STATUSES = new Set([500, 502, 503, 504])
const MAX_ATTEMPTS = 3
const MAX_BYTES = 6 * 1024 * 1024 // the apps send a 1568 px JPEG, well under 2 MB
const MAX_ANSWER_TOKENS = 16384 // includes the model's own thinking, so not too tight: a cut-off answer is unreadable
const DAILY_MAX = 300 // photos a day (UTC), everybody and both Workers together (they share the counter)

const CORS = {
  'Access-Control-Allow-Origin': ALLOWED_ORIGIN,
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Max-Age': '86400',
  Vary: 'Origin',
}
const reply = (text, status, extra = {}) => new Response(text, { status, headers: { ...CORS, 'Content-Type': 'application/json', ...extra } })
const fail = (error, status) => reply(JSON.stringify({ error }), status)

// The one photo in the request, or null. Older app versions also send their prompt: it is ignored.
export function photoOf(body) {
  const parts = body?.contents?.[0]?.parts
  if (!Array.isArray(parts)) return null
  const photos = parts.filter((p) => p?.inline_data)
  if (photos.length !== 1) return null
  const { mime_type: type, data } = photos[0].inline_data
  if (type !== 'image/jpeg' || typeof data !== 'string' || data.length < 100) return null
  // Every JPEG starts with FF D8 FF, which is "/9j/" in base64.
  return data.startsWith('/9j/') && /^[A-Za-z0-9+/]+={0,2}$/.test(data) ? data : null
}

// Counts the photo and says whether today's total still allows it. Two photos at the same instant can count as one,
// which is fine for a cost limit. A failed write (KV allows one a second per key) must not stop a real user.
async function withinDay(env, now) {
  const key = 'day:' + new Date(now).toISOString().slice(0, 10)
  const used = parseInt(await env.PHOTO_COUNT.get(key), 10) || 0
  if (used >= DAILY_MAX) return false
  try { await env.PHOTO_COUNT.put(key, String(used + 1), { expirationTtl: 2 * 86400 }) } catch { /* see above */ }
  return true
}

async function askGemini(env, prompt, photo, wait) {
  let res
  for (let i = 0; i < MAX_ATTEMPTS; i++) {
    res = await fetch(GEMINI_URL, {
      method: 'POST',
      // In a header, not the address: addresses end up in logs and error messages.
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GOOGLE_API_KEY },
      body: JSON.stringify({
        contents: [{ parts: [{ inline_data: { mime_type: 'image/jpeg', data: photo } }, { text: prompt }] }],
        generationConfig: { responseMimeType: 'application/json', maxOutputTokens: MAX_ANSWER_TOKENS },
      }),
    })
    if (!RETRY_STATUSES.has(res.status)) break
    if (i < MAX_ATTEMPTS - 1) await wait(1000 * (i + 1))
  }
  return res
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

// `cache` (optional): { get(photo), put(photo, text) }, so the same photo isn't paid for twice.
export async function readPhoto(request, env, prompt, { cache = null, wait = sleep } = {}) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS })
  if (request.method !== 'POST') return fail('method not allowed', 405)
  if (request.headers.get('Origin') !== ALLOWED_ORIGIN) return fail('forbidden origin', 403)
  if (!env.GOOGLE_API_KEY || !env.RATE_LIMITER || !env.RATE_LIMITER_ALL || !env.PHOTO_COUNT) return fail('not set up', 503)

  const ip = request.headers.get('CF-Connecting-IP') || 'unknown'
  if (!(await env.RATE_LIMITER.limit({ key: ip })).success) return fail('rate_limited', 429)

  if (Number(request.headers.get('Content-Length') || 0) > MAX_BYTES) return fail('payload too large', 413)
  let photo
  try {
    const raw = await request.text() // Content-Length can be missing, so measure what really came too
    if (raw.length > MAX_BYTES) return fail('payload too large', 413)
    photo = photoOf(JSON.parse(raw))
  } catch { return fail('invalid JSON', 400) }
  if (!photo) return fail('one JPEG photo expected', 400)

  try {
    const saved = cache && await cache.get(photo)
    if (saved) return reply(saved, 200, { 'x-cache': 'HIT' })
    // Checked after the photo itself, so broken requests can't use up everybody's share.
    if (!(await env.RATE_LIMITER_ALL.limit({ key: 'all' })).success) return fail('rate_limited', 429)
    if (!(await withinDay(env, Date.now()))) return fail('daily limit reached', 429)
    const res = await askGemini(env, prompt, photo, wait)
    if (!res.ok) {
      // Google's own message can name the project, so it goes to the log, not to strangers.
      console.error('[photo] Gemini', res.status, (await res.text()).slice(0, 300))
      return fail('photo service unavailable', 502)
    }
    const text = await res.text()
    if (cache) await cache.put(photo, text)
    return reply(text, 200)
  } catch (e) {
    console.error('[photo]', e)
    return fail('photo service unavailable', 502)
  }
}
