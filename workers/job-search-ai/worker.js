// job-search-ai — finds job postings in a given country and scores them against the owner's CV, for /job-search/.
// Country-neutral: the page sends the country name (and ISO code) with every call.
//
// Why a Worker: the page is static, and calling Claude needs an API key that must never reach the browser. The key
// lives here as the encrypted secret ANTHROPIC_API_KEY:
//   npx wrangler secret put ANTHROPIC_API_KEY     (the owner types it at the prompt; never in code, toml or chat)
//
// Only the site owner can call it: every POST needs Authorization: Bearer <Firebase ID token> whose uid is OWNER_UID
// (same check as montreal-french-youtube). Anyone else gets 403, so the key can't be spent by strangers.
//
//   POST /search  { country, code, sources, role, where, skills, permit }  -> { jobs: [...] }
//        Web search for current postings. Only the country, role, place and skill keywords are sent; never the CV
//        or a name, because search terms leave Anthropic for outside search providers.
//   POST /score   { country, cv, profile, jobs: [{ title, company, location, permit, text }] }  -> { matches: [...] }
//        Scores each job against the CV with a fixed weighted rubric (structured output, no web search).
//
// Nothing is stored here: the page keeps the CV text and results in its own Firestore doc (userJobSearch/{uid}).

import Anthropic from '@anthropic-ai/sdk';
import * as z from 'zod/v4'; // the SDK's zod helper is built on zod v4 (zod 3.25 ships it as zod/v4)
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';

const ALLOW = ['https://pumbafluffycorgi.com', 'http://localhost:5178'];
const PROJECT_ID = 'pumgoda';
const OWNER_UID = 'HfksT06CgFUkZ9s4vrzEGs85O562';
const JWKS_URL = 'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';
// Two models to keep each search cheap (owner's choice, 2026-12-18): finding postings is mostly reading search
// results, so it runs on Sonnet 5.5 with at most 5 web searches; scoring against the CV is the judgement that matters,
// so it stays on Opus 5.5. Together roughly US$0.20-0.40 a search instead of ~$0.50 with Opus and 8 searches.
const SEARCH_MODEL = 'claude-sonnet-5-5';
const SCORE_MODEL = 'claude-opus-5-5';
const MAX_SEARCHES = 5;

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

// ---- Firebase ID token check (same as montreal-french-youtube, owner only) ----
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

const str = (v, n) => String(v ?? '').slice(0, n);

// ---- /search ----
async function search(client, b) {
  const country = str(b.country, 60), role = str(b.role, 120), where = str(b.where, 120), skills = str(b.skills, 300);
  const code = /^[A-Z]{2}$/.test(b.code || '') ? b.code : '';
  const sources = str(b.sources, 300) || "the employer's own careers page, the country's main job boards or LinkedIn";
  if (!country || !role) return { error: 'country and role are required' };
  const prompt = `Find up to 8 real, currently open job postings in ${country}.
Role: ${role}
Place: ${where || 'anywhere in ' + country}
Useful skills: ${skills || '-'}
${b.permit ? `Prefer employers that state they can sponsor a work permit or visa for ${country}, or that hire internationally.` : ''}
Prefer ${sources}. Skip postings that look like scams (fees, chat-only contact) and postings that are clearly closed.
When you are done searching, reply with ONLY a JSON array, no prose before or after:
[{"title":"","company":"","location":"","url":"https://...","posted":"e.g. 3 days ago","salary":"","permit":"yes|no|unknown","summary":"2-3 sentences: main duties and the key requirements (skills, years, languages)"}]`;
  const messages = [{ role: 'user', content: prompt }];
  let msg;
  // A long web-search turn can stop with pause_turn: send it back so the server continues (a few times at most).
  for (let i = 0; i < 4; i++) {
    msg = await client.beta.messages.create({
      model: SEARCH_MODEL,
      max_tokens: 16000,
      output_config: { effort: 'medium' },
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      tools: [{ type: 'web_search_20260318', name: 'web_search', max_uses: MAX_SEARCHES, ...(code ? { user_location: { type: 'approximate', country: code } } : {}) }],
      messages,
    });
    if (msg.stop_reason !== 'pause_turn') break;
    messages.push({ role: 'assistant', content: msg.content });
  }
  if (msg.stop_reason === 'refusal') return { error: 'Claude declined this search. Try other words.' };
  const text = msg.content.filter((c) => c.type === 'text').map((c) => c.text).join('\n');
  const m = text.match(/\[[\s\S]*\]/);
  let arr = [];
  try { arr = m ? JSON.parse(m[0]) : []; } catch { arr = []; }
  const jobs = (Array.isArray(arr) ? arr : []).filter((r) => r && r.title).slice(0, 8).map((r) => ({
    title: str(r.title, 160), company: str(r.company, 120), location: str(r.location, 120),
    url: /^https:\/\//i.test(r.url || '') ? str(r.url, 600) : '',
    posted: str(r.posted, 40), salary: str(r.salary, 60),
    permit: r.permit === 'yes' ? 'yes' : r.permit === 'no' ? 'no' : '',
    summary: str(r.summary, 700),
  }));
  return { jobs };
}

// ---- /score ----
const PART = z.object({ skills: z.number(), experience: z.number(), role: z.number(), language: z.number(), location: z.number() });
const MATCH = z.object({ i: z.number(), breakdown: PART, summary: z.string(), matched: z.array(z.string()), gaps: z.array(z.string()), tips: z.array(z.string()) });
const SCORES = z.object({ matches: z.array(MATCH) });
const rubric = (country) => `Score how well the candidate fits each job, as a recruiter in ${country} would. Score each part 0-100:
skills (weight 40%): required and preferred skills, tools and certifications the CV shows.
experience (25%): years and kind of experience against what the job asks.
role (15%): how close the CV's past roles and seniority are to this job.
language (10%): the languages the job needs vs the candidate's languages and levels.
location (10%): whether the candidate can realistically take it: place, remote, and the right to work in ${country} (a candidate who needs a work permit scores low unless the employer can sponsor one).
Be strict and honest: never credit a skill the CV does not show. matched / gaps / tips: short concrete phrases, at most 5 each; tips say what to add or reword in the CV for this job, only if it is true for the candidate.
Return one entry per job, with i = the job's number.`;

async function score(client, b) {
  const country = str(b.country, 60) || 'the job\'s country';
  const cv = str(b.cv, 60000);
  if (cv.length < 200) return { error: 'CV text is missing' };
  const p = b.profile || {};
  const jobs = (Array.isArray(b.jobs) ? b.jobs : []).slice(0, 8);
  if (!jobs.length) return { matches: [] };
  const candidate = `CANDIDATE PROFILE
Target roles: ${str(p.roles, 300) || '-'}
Target places: ${str(p.cities, 300) || '-'}
Main target country: ${str(p.country === 'OTHER' ? p.countryOther : p.country, 60) || '-'}
Right to work there: ${str(p.status, 100) || 'unknown'}
Years of experience: ${str(p.years, 20) || '-'}
Languages: ${str(p.langs, 200) || '-'}

CV TEXT
${cv}`;
  const list = jobs.map((j, i) => `#${i} ${str(j.title, 160)} at ${str(j.company, 120)} (${str(j.location, 120)}). Permit support: ${str(j.permit, 20) || 'unknown'}.\n${str(j.text, 15000)}`).join('\n\n');
  const res = await client.messages.parse({
    model: SCORE_MODEL,
    max_tokens: 16000,
    output_config: { effort: 'medium', format: zodOutputFormat(SCORES) },
    messages: [{ role: 'user', content: `${rubric(country)}\n\nJob country: ${country}\n\n${candidate}\n\nJOBS\n${list}` }],
  });
  if (res.stop_reason === 'refusal') return { error: 'Claude declined to score these jobs.' };
  return { matches: res.parsed_output?.matches || [] };
}

export default {
  async fetch(request, env) {
    const cors = corsFor(request);
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (request.method !== 'POST') return json({ error: 'not found' }, 404, cors);
    if (!(await isOwner(request))) return json({ error: 'forbidden' }, 403, cors);
    if (!env.ANTHROPIC_API_KEY) return json({ error: 'ANTHROPIC_API_KEY is not set on the Worker' }, 500, cors);
    let body;
    try { body = await request.json(); } catch { return json({ error: 'bad json' }, 400, cors); }
    const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });
    const path = new URL(request.url).pathname;
    try {
      const out = path === '/search' ? await search(client, body) : path === '/score' ? await score(client, body) : null;
      if (!out) return json({ error: 'not found' }, 404, cors);
      return json(out, out.error ? 400 : 200, cors);
    } catch (e) {
      // Typed SDK errors: 429 = rate limited, 401 = bad key, 529/5xx = Anthropic overloaded.
      if (e instanceof Anthropic.RateLimitError) return json({ error: 'Claude is busy. Try again in a minute.' }, 429, cors);
      if (e instanceof Anthropic.AuthenticationError) return json({ error: 'The Worker\'s Claude API key is not valid.' }, 500, cors);
      if (e instanceof Anthropic.APIError) return json({ error: 'Claude API error ' + (e.status || '') }, 502, cors);
      return json({ error: 'Worker error: ' + (e.message || e) }, 500, cors);
    }
  },
};
