// The private /numbers route of instagram-reels: only the owner's own, valid sign-in may read it. No network: fetch is faked.
import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../instagram-reels/worker.js';

const OWNER = 'HfksT06CgFUkZ9s4vrzEGs85O562';
const alg = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]) };
const good = await crypto.subtle.generateKey(alg, true, ['sign', 'verify']), other = await crypto.subtle.generateKey(alg, true, ['sign', 'verify']);
const jwk = { ...(await crypto.subtle.exportKey('jwk', good.publicKey)), kid: 'k1' };
const b64 = (x) => Buffer.from(typeof x === 'string' ? x : JSON.stringify(x)).toString('base64url');
const now = () => Math.floor(Date.now() / 1000);
async function idToken(claims = {}, { key = good, head = {} } = {}) {
  const p = b64({ alg: 'RS256', kid: 'k1', ...head }) + '.' + b64({ aud: 'pumgoda', iss: 'https://securetoken.google.com/pumgoda', sub: OWNER, iat: now() - 10, exp: now() + 600, ...claims });
  return p + '.' + Buffer.from(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key.privateKey, new TextEncoder().encode(p))).toString('base64url');
}
let asked = [], insights = false;
globalThis.fetch = async (u) => {
  u = String(u); const J = (o, status = 200) => new Response(JSON.stringify(o), { status });
  if (u.includes('/jwk/')) return J({ keys: [jwk] });
  asked.push(u);
  if (u.includes('/insights')) return insights ? J({ data: [{ name: 'views', values: [{ value: 9 }] }, { name: 'reach', values: [{ value: 7 }] }] }) : J({ error: { message: 'no permission' } }, 403);
  if (u.includes('/media')) return J({ data: [1, 2, 3].map((i) => ({ id: 'm' + i, caption: 'First line\nsecond', media_type: 'VIDEO', media_product_type: 'REELS', permalink: 'https://www.instagram.com/reel/x/', timestamp: '2026-01-01T00:00:00+0000', like_count: i, comments_count: 0 })) });
  return J({ followers_count: 5 });
};
const env = { IG_USER_ID: '1', REELS: { get: async () => ({ value: 'EAAsecret', renewed: Date.now() }), put: async () => {} } };
const call = async (tok, { method = 'POST', origin = 'https://pumbafluffycorgi.com' } = {}) => {
  asked = [];
  return worker.fetch(new Request('https://w.example/numbers', { method, headers: { origin, ...(tok ? { authorization: 'Bearer ' + tok } : {}) } }), env);
};

test('refuses everyone but the owner, and asks Instagram nothing', async () => {
  const bad = { none: '', junk: 'a.b.c', stranger: await idToken({ sub: 'someone' }), expired: await idToken({ exp: now() - 1 }), otherProject: await idToken({ aud: 'x' }),
    otherIssuer: await idToken({ iss: 'https://securetoken.google.com/x' }), forged: await idToken({}, { key: other }), noAlg: await idToken({}, { head: { alg: 'none' } }), unknownKey: await idToken({}, { head: { kid: 'k2' } }), noExpiry: await idToken({ exp: undefined }) };
  for (const [name, t] of Object.entries(bad)) { const r = await call(t); assert.equal(r.status, 403, name); assert.equal(asked.length, 0, name); }
});
test('GET is refused', async () => { assert.equal((await call(await idToken(), { method: 'GET' })).status, 405); });
test('the owner gets likes and comments; one refusal ends the views questions', async () => {
  insights = false; const r = await call(await idToken()), t = await r.text(), j = JSON.parse(t);
  assert.equal(r.status, 200); assert.equal(j.followers, 5); assert.equal(j.insights, false); assert.equal(j.posts[2].likes, 3); assert.equal(j.posts[0].title, 'First line');
  assert.equal(asked.filter((u) => u.includes('/insights')).length, 1); assert.ok(!t.includes('EAAsecret'));
});
test('views and reach show once the permission is there', async () => { insights = true; const j = await (await call(await idToken())).json(); assert.equal(j.insights, true); assert.deepEqual([j.posts[2].views, j.posts[2].reach], [9, 7]); });
test('other websites get no CORS header', async () => { const r = await call(await idToken(), { origin: 'https://evil.example' }); assert.equal(r.headers.get('access-control-allow-origin'), null); });
