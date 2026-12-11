// montreal-french-youtube — keeps the owner's YouTube permission so the montreal-french dashboard stays connected.
//
// Why: a page with no server only gets 1-hour YouTube access tokens that can't be renewed (Google Identity Services
// token model), so the dashboard had to reconnect every hour. This Worker holds a long-lived refresh token and hands
// the page a fresh access token whenever it asks.
//
// Connecting (once): the page POSTs /start with the owner's Firebase ID token and gets Google's consent URL back, with
// a one-time state saved here for 10 minutes. The page goes there; Google sends the owner back to GET /callback, which
// checks the state, swaps the code for tokens (access_type=offline + prompt=consent, so a refresh token always comes
// back), keeps the refresh token and redirects to the dashboard with ?yt=connected (or ?yt=<error>).
// A server-side redirect is used rather than the GIS popup because only this form can force the offline consent.
//
// POST routes need Authorization: Bearer <Firebase ID token> of the site owner (anyone else gets 403):
//   POST /start             -> { url }  Google consent URL
//   POST /token             -> { access_token, expires_in } | { error: not_connected }  (fresh token from the refresh token)
//   POST /disconnect        revokes the refresh token at Google and forgets it -> { ok: true }
//   GET  /callback          Google's redirect target (registered on the OAuth client as an authorized redirect URI)
//
// Storage: KV namespace YT (key "refresh"). KV is private to the Cloudflare account; the refresh token only allows
// the scope the owner granted (youtube) for this one OAuth client.
// Secret: GOOGLE_CLIENT_SECRET (the "Montreal French dashboard (YouTube)" web client in the pumgoda Cloud project):
//   npx wrangler secret put GOOGLE_CLIENT_SECRET     (the owner types it at the prompt; never in code, toml or chat)

const ALLOW = ['https://pumbafluffycorgi.com', 'http://localhost:5178'];
const PROJECT_ID = 'pumgoda';
const OWNER_UID = 'HfksT06CgFUkZ9s4vrzEGs85O562';
const CLIENT_ID = '675478948836-iq2f6ols8c3vuvgnl9gr95a24qc2jhc2.apps.googleusercontent.com'; // public
const JWKS_URL = 'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';
const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const SCOPE = 'https://www.googleapis.com/auth/youtube';
const DASHBOARD = '/montreal-french/';

function corsFor(req) {
  const o = req.headers.get('Origin');
  return {
    'Access-Control-Allow-Origin': ALLOW.includes(o) ? o : ALLOW[0],
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Authorization, Content-Type',
    'Vary': 'Origin',
  };
}
const json = (o, s, h) => new Response(JSON.stringify(o), { status: s, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...h } });

// ---- Firebase ID token check (same as cloudlingo-invites, owner only) ----
function b64urlToBytes(s) {
  s = s.replace(/-/g, '+').replace(/_/g, '/');
  while (s.length % 4) s += '=';
  const bin = atob(s);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
const b64urlToString = (s) => new TextDecoder().decode(b64urlToBytes(s));
async function verifyIdToken(token) {
  const parts = token.split('.');
  if (parts.length !== 3) throw new Error('malformed token');
  const header = JSON.parse(b64urlToString(parts[0]));
  const payload = JSON.parse(b64urlToString(parts[1]));
  const jwks = await (await fetch(JWKS_URL)).json();
  const jwk = (jwks.keys || []).find((k) => k.kid === header.kid);
  if (!jwk) throw new Error('signing key not found');
  const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64urlToBytes(parts[2]), new TextEncoder().encode(parts[0] + '.' + parts[1]));
  if (!ok) throw new Error('bad signature');
  const now = Math.floor(Date.now() / 1000);
  if (payload.aud !== PROJECT_ID) throw new Error('bad aud');
  if (payload.iss !== 'https://securetoken.google.com/' + PROJECT_ID) throw new Error('bad iss');
  if (payload.exp <= now) throw new Error('expired');
  if (payload.iat > now + 300) throw new Error('iat in future');
  return payload;
}
async function isOwner(request) {
  const h = request.headers.get('Authorization') || '';
  if (!h.startsWith('Bearer ')) return false;
  try { return (await verifyIdToken(h.slice(7))).sub === OWNER_UID; } catch { return false; }
}

async function google(params, env) {
  const body = new URLSearchParams({ client_id: CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET, ...params });
  const r = await fetch(TOKEN_URL, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body });
  return { ok: r.ok, data: await r.json().catch(() => ({})) };
}

export default {
  async fetch(request, env) {
    const cors = corsFor(request);
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    const url = new URL(request.url), path = url.pathname;
    if (request.method === 'GET' && path === '/callback') {
      // No Firebase token here (it's a browser redirect from Google): the one-time state proves the owner started it.
      const state = url.searchParams.get('state') || '';
      const back = state && await env.YT.get('state:' + state);
      if (!back) return new Response('This link has expired. Go back to the dashboard and press Connect YouTube again.', { status: 400 });
      await env.YT.delete('state:' + state);
      const done = (r) => Response.redirect(back + DASHBOARD + '?yt=' + r, 302);
      if (url.searchParams.get('error')) return done('refused');
      const r = await google({ grant_type: 'authorization_code', code: url.searchParams.get('code') || '', redirect_uri: url.origin + '/callback' }, env);
      if (!r.ok || !r.data.refresh_token) return done('failed');
      await env.YT.put('refresh', r.data.refresh_token);
      return done('connected');
    }
    if (request.method !== 'POST') return json({ error: 'method' }, 405, cors);
    if (!(await isOwner(request))) return json({ error: 'forbidden' }, 403, cors);

    if (path === '/start') {
      const state = crypto.randomUUID();
      const back = ALLOW.includes(request.headers.get('Origin')) ? request.headers.get('Origin') : ALLOW[0];
      await env.YT.put('state:' + state, back, { expirationTtl: 600 });
      const q = new URLSearchParams({ client_id: CLIENT_ID, redirect_uri: url.origin + '/callback', response_type: 'code', scope: SCOPE,
        access_type: 'offline', prompt: 'consent', include_granted_scopes: 'true', state });
      return json({ url: 'https://accounts.google.com/o/oauth2/v2/auth?' + q }, 200, cors);
    }

    if (path === '/token') {
      const refresh = await env.YT.get('refresh');
      if (!refresh) return json({ error: 'not_connected' }, 404, cors);
      const r = await google({ grant_type: 'refresh_token', refresh_token: refresh }, env);
      if (!r.ok) {
        // invalid_grant = access removed in the Google account (or the token expired): forget it, ask to reconnect.
        if (r.data.error === 'invalid_grant') { await env.YT.delete('refresh'); return json({ error: 'not_connected' }, 404, cors); }
        return json({ error: 'refresh_failed', detail: r.data.error || '' }, 502, cors);
      }
      return json({ access_token: r.data.access_token, expires_in: r.data.expires_in }, 200, cors);
    }

    if (path === '/disconnect') {
      const refresh = await env.YT.get('refresh');
      if (refresh) await fetch('https://oauth2.googleapis.com/revoke', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ token: refresh }) }).catch(() => {});
      await env.YT.delete('refresh');
      return json({ ok: true }, 200, cors);
    }

    return json({ error: 'not_found' }, 404, cors);
  },
};
