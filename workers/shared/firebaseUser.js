// Who is asking? Checks a Firebase ID token (signature, project, expiry) and returns the user's uid, or null.
// Used by private Worker routes, so numbers meant for the owner never leave without the owner's own sign-in.
const PROJECT_ID = 'pumgoda';
const JWKS_URL = 'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';

const bytes = (s) => {
  s = s.replace(/-/g, '+').replace(/_/g, '/');
  while (s.length % 4) s += '=';
  return Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
};
const part = (s) => JSON.parse(new TextDecoder().decode(bytes(s)));

export async function firebaseUid(request, now = Math.floor(Date.now() / 1000)) {
  const h = request.headers.get('Authorization') || '';
  if (!h.startsWith('Bearer ')) return null;
  try {
    const p = h.slice(7).split('.');
    if (p.length !== 3) return null;
    const head = part(p[0]), body = part(p[1]);
    if (head.alg !== 'RS256') return null;
    if (body.aud !== PROJECT_ID || body.iss !== 'https://securetoken.google.com/' + PROJECT_ID) return null;
    if (!(body.exp > now) || !(body.iat <= now + 300)) return null;
    const { keys = [] } = await (await fetch(JWKS_URL)).json();
    const jwk = keys.find((k) => k.kid === head.kid);
    if (!jwk) return null;
    const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, bytes(p[2]), new TextEncoder().encode(p[0] + '.' + p[1]));
    return ok && typeof body.sub === 'string' && body.sub ? body.sub : null;
  } catch { return null; }
}
