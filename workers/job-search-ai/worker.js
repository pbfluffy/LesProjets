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
//   POST /agent/get | /agent/set | /agent/off | /agent/dismiss | /agent/run   -> the daily job agent (see below)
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

// ---- daily job agent ----
// Runs by itself (Cron Trigger, hourly) and does at most ONE saved search + scoring per run, so each run is the same
// amount of work as one search from the page and stays inside the Workers plan limits. A run only does work once
// the owner's local morning hour has passed, and each saved search runs at most once a day.
//
// Its settings live in Workers KV (binding AGENT), not Firestore: the scheduled run has no signed-in user, and reading
// the owner-only Firestore doc would need a Google service-account key here. Same reasoning as stock-ranges alerts.
// That means the CV text has a second copy in KV while the agent is on. "Turn off" (/agent/off) deletes every key.
//   cfg   = { on, tz, days, hour, minScore, cv, profile, searches: [{ id, country, code, sources, role, where, permit }] }
//   state = { date, done: [search ids run on that local date], last: { at, role, country, found, fresh, kept, error } }
//   inbox = [{ id, at, country, role, title, company, location, url, posted, salary, permit, summary, match }]  (≤ 40)
//   seen  = [posting keys already shown]  (≤ 600, so the agent never shows the same posting twice)
// The agent only finds and scores. It never applies, emails or sends anything: the owner saves or dismisses on the page.
const AGENT_SEARCHES = 3;
const WEIGHTS = { skills: 40, experience: 25, role: 15, language: 10, location: 10 }; // same weights as the page
const total = (b) => Math.round(Object.entries(WEIGHTS).reduce((t, [k, w]) => t + Math.max(0, Math.min(100, Number(b?.[k]) || 0)) * w / 100, 0));
const jobKey = (j) => String(j.url || j.title + '|' + j.company).toLowerCase().replace(/[?#].*$/, '').replace(/\/+$/, '').slice(0, 300);
const kvGet = async (env, k, d) => (await env.AGENT.get(k, 'json')) ?? d;
const kvPut = (env, k, v) => env.AGENT.put(k, JSON.stringify(v));

function localNow(tz, d = new Date()) {
  let parts;
  try { parts = new Intl.DateTimeFormat('en-US', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23', weekday: 'short' }).formatToParts(d); }
  catch { parts = new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23', weekday: 'short' }).formatToParts(d); }
  const p = Object.fromEntries(parts.map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, hour: Number(p.hour) % 24, weekend: p.weekday === 'Sat' || p.weekday === 'Sun' };
}
function cleanCfg(b) {
  const cv = str(b.cv, 60000);
  if (cv.length < 200) return { error: 'Add your CV first: the agent scores postings against it.' };
  let tz = str(b.tz, 60) || 'UTC';
  try { new Intl.DateTimeFormat('en-US', { timeZone: tz }); } catch { tz = 'UTC'; }
  const searches = (Array.isArray(b.searches) ? b.searches : []).slice(0, AGENT_SEARCHES).map((x, i) => ({
    id: str(x.id, 20) || 's' + i, country: str(x.country, 60), code: /^[A-Z]{2}$/.test(x.code || '') ? x.code : '',
    sources: str(x.sources, 300), role: str(x.role, 120), where: str(x.where, 120), permit: !!x.permit,
  })).filter((x) => x.country && x.role);
  if (!searches.length) return { error: 'Add at least one search for the agent.' };
  const p = b.profile && typeof b.profile === 'object' ? b.profile : {};
  const profile = {};
  for (const k of ['country', 'countryOther', 'roles', 'cities', 'status', 'years', 'langs', 'skills']) profile[k] = str(p[k], 1000);
  const hour = Math.max(0, Math.min(23, Math.round(Number(b.hour)) || 0));
  const minScore = Math.max(0, Math.min(100, Math.round(Number(b.minScore)) || 0));
  return { on: true, tz, days: b.days === 'daily' ? 'daily' : 'weekdays', hour, minScore, cv, profile, searches, updated: Date.now() };
}
// One step of the agent. force = "Run now" from the page: ignores the day and hour, still once per search per day.
async function agentStep(env, force) {
  const cfg = await kvGet(env, 'cfg', null);
  if (!cfg?.on) return { skip: 'off' };
  const now = localNow(cfg.tz);
  if (!force && ((cfg.days === 'weekdays' && now.weekend) || now.hour < cfg.hour)) return { skip: 'not yet' };
  let state = await kvGet(env, 'state', {});
  if (state.date !== now.date) state = { date: now.date, done: [], last: state.last || null };
  const next = cfg.searches.find((x) => !state.done.includes(x.id));
  if (!next) return { skip: 'done today', pending: 0 };
  // Mark it done BEFORE calling Claude: a failing search must not be retried (and billed) every hour.
  state.done.push(next.id);
  await kvPut(env, 'state', state);
  const last = { at: Date.now(), role: next.role, country: next.country };
  try {
    if (!env.ANTHROPIC_API_KEY) throw new Error('ANTHROPIC_API_KEY is not set on the Worker');
    const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });
    const skills = String(cfg.profile.skills || '').split(/[,\n;]/).map((x) => x.trim()).filter(Boolean).slice(0, 8).join(', ');
    const found = await search(client, { ...next, skills });
    if (found.error) throw new Error(found.error);
    const seen = await kvGet(env, 'seen', []);
    const fresh = found.jobs.filter((j) => !seen.includes(jobKey(j)));
    let kept = [];
    if (fresh.length) {
      const sc = await score(client, { country: next.country, cv: cfg.cv, profile: cfg.profile, jobs: fresh.map((r) => ({ title: r.title, company: r.company, location: r.location, permit: r.permit, text: r.summary })) });
      if (sc.error) throw new Error(sc.error);
      (sc.matches || []).forEach((m, k) => { const i = Number.isInteger(m?.i) ? m.i : k; if (fresh[i]) fresh[i].match = m; });
      kept = fresh.filter((r) => r.match && total(r.match.breakdown) >= cfg.minScore).map((r) => ({
        ...r, id: 'a' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), at: Date.now(), country: next.country, role: next.role,
      }));
      await kvPut(env, 'seen', [...fresh.map(jobKey), ...seen].slice(0, 600));
      if (kept.length) await kvPut(env, 'inbox', [...kept, ...(await kvGet(env, 'inbox', []))].slice(0, 40));
    }
    Object.assign(last, { found: found.jobs.length, fresh: fresh.length, kept: kept.length });
  } catch (e) {
    last.error = e instanceof Anthropic.APIError ? 'Claude API error ' + (e.status || '') : String(e.message || e).slice(0, 200);
  }
  state.last = last;
  await kvPut(env, 'state', state);
  return { ran: true, last, pending: cfg.searches.filter((x) => !state.done.includes(x.id)).length };
}
async function agentRoute(env, path, b) {
  if (!env.AGENT) return { error: 'The agent storage (KV binding AGENT) is missing on the Worker' };
  if (path === '/agent/get') {
    const cfg = await kvGet(env, 'cfg', null);
    const view = cfg ? { ...cfg, cv: undefined, cvChars: cfg.cv.length } : null;
    return { cfg: view, state: await kvGet(env, 'state', {}), inbox: await kvGet(env, 'inbox', []) };
  }
  if (path === '/agent/set') {
    const cfg = cleanCfg(b);
    if (cfg.error) return cfg;
    await kvPut(env, 'cfg', cfg);
    return { ok: true };
  }
  if (path === '/agent/off') {
    await Promise.all(['cfg', 'state', 'inbox', 'seen'].map((k) => env.AGENT.delete(k)));
    return { ok: true };
  }
  if (path === '/agent/dismiss') {
    const ids = new Set((Array.isArray(b.ids) ? b.ids : []).map(String));
    await kvPut(env, 'inbox', (await kvGet(env, 'inbox', [])).filter((x) => !ids.has(x.id)));
    return { ok: true };
  }
  if (path === '/agent/run') return agentStep(env, true);
  return null;
}

export default {
  async fetch(request, env) {
    const cors = corsFor(request);
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (request.method !== 'POST') return json({ error: 'not found' }, 404, cors);
    if (!(await isOwner(request))) return json({ error: 'forbidden' }, 403, cors);
    let body;
    try { body = await request.json(); } catch { return json({ error: 'bad json' }, 400, cors); }
    const path = new URL(request.url).pathname;
    try {
      let out;
      if (path.startsWith('/agent/')) out = await agentRoute(env, path, body);
      else {
        if (!env.ANTHROPIC_API_KEY) return json({ error: 'ANTHROPIC_API_KEY is not set on the Worker' }, 500, cors);
        const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });
        out = path === '/search' ? await search(client, body) : path === '/score' ? await score(client, body) : null;
      }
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
  // Cron Trigger (wrangler.toml): hourly. Does nothing unless the agent is on and it's past the owner's morning hour.
  async scheduled(event, env, ctx) {
    if (!env.AGENT) return;
    ctx.waitUntil(agentStep(env, false).then((r) => console.log('job agent', JSON.stringify(r))).catch((e) => console.log('job agent error', e.message)));
  },
};
