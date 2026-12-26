// nutritions-photo — names the dish in a photo with Gemini for Nutritions Thailand (nutritions-thailand/src/components/PhotoTab.jsx).
// Limits and checks: ../shared/photoReader.js. Secret, typed by the owner: npx wrangler secret put GOOGLE_API_KEY
import { readPhoto } from '../shared/photoReader.js'
import { PROMPT } from './prompt.js'

// #65: the answer for a photo is kept 30 days, so sending the same photo again is free.
// Raise the version after changing the prompt or the model. (v1 answers could come from a caller's own prompt.)
const CACHE_VERSION = 'v2'

async function keyOf(photo) {
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(photo)))
  // The Cache API only matches GET addresses, so this one is made up.
  return new Request(`https://photo-cache.internal/${CACHE_VERSION}/${[...hash].map((b) => b.toString(16).padStart(2, '0')).join('')}`)
}
const cache = {
  get: async (photo) => (await caches.default.match(await keyOf(photo)))?.text(),
  put: async (photo, text) => caches.default.put(await keyOf(photo), new Response(text, {
    headers: { 'content-type': 'application/json', 'cache-control': `max-age=${60 * 60 * 24 * 30}` },
  })),
}

export default {
  fetch: (request, env) => readPhoto(request, env, PROMPT, { cache }),
}
