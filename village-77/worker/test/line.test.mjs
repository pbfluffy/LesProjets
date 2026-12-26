// LINE sign-in hand-off and connecting: `node --test village-77/worker/test/`. LINE, Google's keys and R2 are faked here.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { webcrypto as wc } from 'node:crypto';
import worker from '../src/index.js';

const RSA = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]) };
const keys = await wc.subtle.generateKey(RSA, true, ['sign', 'verify']);
const jwk = { ...(await wc.subtle.exportKey('jwk', keys.publicKey)), kid: 'k' };
const pem = Buffer.from(await wc.subtle.exportKey('pkcs8', keys.privateKey)).toString('base64');
const b64 = (o) => Buffer.from(typeof o === 'string' ? o : JSON.stringify(o)).toString('base64url');
async function idToken(sub) {
  const now = Math.floor(Date.now() / 1000);
  const body = `${b64({ alg: 'RS256', kid: 'k' })}.${b64({ aud: 'pumgoda', iss: 'https://securetoken.google.com/pumgoda', sub, iat: now, exp: now + 3600 })}`;
  return `${body}.${Buffer.from(await wc.subtle.sign('RSASSA-PKCS1-v1_5', keys.privateKey, Buffer.from(body))).toString('base64url')}`;
}
// The "code" LINE returns is simply the LINE user's id here.
globalThis.fetch = async (url, init) => {
  if (String(url).includes('/oauth2/v2.1/token')) return Response.json({ id_token: init.body.get('code') });
  if (String(url).includes('/oauth2/v2.1/verify')) return Response.json({ sub: init.body.get('id_token'), name: 'N' });
  return Response.json({ keys: [jwk] });
};
function setup() {
  const store = new Map(); let n = 0;
  const env = {
    LINE_CHANNEL_ID: '1', LINE_CHANNEL_SECRET: 's', FIREBASE_SERVICE_ACCOUNT: JSON.stringify({ client_email: 'a@b', private_key: pem }),
    BUCKET: {
      async get(k) { const o = store.get(k); return o ? { etag: o.etag, text: async () => o.v } : null; },
      async head(k) { return store.get(k) || null; },
      async put(k, v, o) { if (o?.onlyIf && store.get(k)?.etag !== o.onlyIf.etagMatches) return null; store.set(k, { v, etag: String(++n) }); return {}; },
      async delete(k) { for (const x of [k].flat()) store.delete(x); },
    },
  };
  const post = async (path, body, as) => {
    const headers = { 'Content-Type': 'application/json' };
    if (as) headers.Authorization = `Bearer ${await idToken(as)}`;
    const res = await worker.fetch(new Request(`https://w${path}`, { method: 'POST', headers, body: JSON.stringify(body || {}) }), env);
    return { status: res.status, ...(await res.json()) };
  };
  return { post, store };
}
const uidIn = (token) => JSON.parse(Buffer.from(token.split('.')[1], 'base64url')).uid;
const home = 'https://pumbafluffycorgi.com/', id = 'ab'.repeat(16);
const wrong = (code) => (code === '000000' ? '111111' : '000000');

test('signing in where it started needs no code', async () => {
  const { post } = setup();
  assert.equal(uidIn((await post('/line-auth', { code: 'me', redirectUri: home })).customToken), 'line:me');
});

test('a parked sign-in is only given out with its code, once', async () => {
  const { post } = setup();
  assert.deepEqual(await post('/line-handoff', { handoff: id }), { status: 404, pending: true, needsCode: false });
  const parked = await post('/line-auth', { code: 'victim', redirectUri: home, handoff: id });
  assert.match(parked.code, /^\d{6}$/); assert.equal(parked.customToken, undefined);
  const noCode = await post('/line-handoff', { handoff: id }); // what a link sender could do before
  assert.deepEqual(noCode, { status: 404, pending: true, needsCode: true });
  assert.equal((await post('/line-handoff', { handoff: id, code: wrong(parked.code) })).status, 403);
  assert.equal(uidIn((await post('/line-handoff', { handoff: id, code: parked.code })).customToken), 'line:victim');
  assert.equal((await post('/line-handoff', { handoff: id, code: parked.code })).status, 404);
});

test('five wrong codes end it, also when sent all at once', async () => {
  const a = setup(), p = await a.post('/line-auth', { code: 'v', redirectUri: home, handoff: id });
  const seen = []; for (let i = 0; i < 5; i++) seen.push((await a.post('/line-handoff', { handoff: id, code: wrong(p.code) })).status);
  assert.deepEqual(seen, [403, 403, 403, 403, 410]);
  assert.equal((await a.post('/line-handoff', { handoff: id, code: p.code })).status, 404);

  const b = setup(), q = await b.post('/line-auth', { code: 'v', redirectUri: home, handoff: id });
  const all = await Promise.all(Array.from({ length: 200 }, () => b.post('/line-handoff', { handoff: id, code: wrong(q.code) })));
  assert.ok(all.filter((r) => r.status === 403 || (r.status === 410 && r.error === 'too many tries')).length <= 5);
  assert.ok(all.every((r) => !r.customToken));
});

test('an expired sign-in is refused', async () => {
  const { post, store } = setup(), p = await post('/line-auth', { code: 'v', redirectUri: home, handoff: id });
  const key = `_handoff/${id}`, o = store.get(key); store.set(key, { ...o, v: JSON.stringify({ ...JSON.parse(o.v), expires: 1 }) });
  assert.equal((await post('/line-handoff', { handoff: id, code: p.code })).status, 410);
});

test('connecting: at once when signed in as the same account', async () => {
  const { post } = setup(), { id: linkState } = await post('/line-link-start', {}, 'google1');
  assert.equal((await post('/line-link', { code: 'L', redirectUri: home, linkState }, 'google1')).linked, true);
  assert.equal(uidIn((await post('/line-auth', { code: 'L', redirectUri: home })).customToken), 'google1');
});

test('connecting from another browser needs the code; a stranger’s link connects nothing', async () => {
  const { post } = setup(), { id: linkState } = await post('/line-link-start', {}, 'attacker');
  const r = await post('/line-link', { code: 'victim', redirectUri: home, linkState }, 'victimGoogle'); // the victim opened the link
  assert.equal(r.needsCode, true);
  assert.deepEqual(await post('/line-link-status', {}, 'attacker'), { status: 200, linked: false, needsCode: true });
  assert.equal((await post('/line-link-confirm', { code: wrong(r.code) }, 'attacker')).status, 403);
  assert.equal((await post('/line-link-confirm', { code: r.code }, 'other')).status, 410);
  assert.equal(uidIn((await post('/line-auth', { code: 'victim', redirectUri: home })).customToken), 'line:victim');
  assert.equal((await post('/line-link-confirm', { code: r.code }, 'attacker')).linked, true); // the same person, with the code
  assert.equal((await post('/line-link', { code: 'x', redirectUri: home, linkState })).status, 410); // the link is used up
});

test('connecting needs a sign-in, and wrong codes run out', async () => {
  const { post } = setup(), { id: linkState } = await post('/line-link-start', {}, 'g');
  const r = await post('/line-link', { code: 'L', redirectUri: home, linkState });
  assert.equal((await post('/line-link-confirm', { code: r.code })).status, 401);
  const seen = []; for (let i = 0; i < 5; i++) seen.push((await post('/line-link-confirm', { code: wrong(r.code) }, 'g')).status);
  assert.deepEqual(seen, [403, 403, 403, 403, 410]);
  assert.equal((await post('/line-link-status', {}, 'g')).linked, false);
});
