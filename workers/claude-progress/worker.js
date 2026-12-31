// claude-progress — the data behind the owner's "Claude Task Progress" iPhone widget.
//
// Why: the widget first got its data as a file republished with the widget, so a change reached the phone only after a
// republish and iOS noticing it. Now the widget fetches GET / from here at each reload (about every 15 minutes, and at
// once with its refresh button), and Claude updates this Worker after each step of its work.
//
// Routes:
//   GET  /        -> { at, job: { title, state: 'working' | 'waiting' | 'done' }, tasks: [{ name, label, pct }], codex: { fiveHour, weekly, weeklyResets, images, at },
//                      todo: { at, items: [{ who: 'you' | 'claude', text, short, due, why?, steps?: [{ text, label?, url? }] }] } }                      public (the
//                    widget can't send a key), so it holds only short task names, to-dos and usage numbers, nothing private.
//   GET  pumbafluffycorgi.com/studio/status -> { working: true | false }   for the public "Pumba's Office" page, which must not know
//                    more than that (no job names, no times). Working = a job in progress with news in the last 45 minutes, as on the dashboard.
//   PUT  /tasks   body { job, tasks: [...] }         replaces the job and its steps } need Authorization: Bearer PROGRESS_KEY
//   PUT  /codex   body { fiveHour, weekly, weeklyResets, images: { made, until } }  replaces the usage }
//   PUT  /todo    body { items: [...] }              replaces the to-do list  }
// Storage: KV namespace PROGRESS, one key per PUT route: "tasks", "codex", "todo". Until 30 Dec 2026 everything was one key
// ("state") that each PUT read, changed and wrote back, so of two PUTs at the same moment the later one put the old job back
// (the To-do tab showed a finished job at 3%). The old key is only read for a part that hasn't been written since.
// Secret (typed by the owner, never in code, toml, chat or git): npx wrangler secret put PROGRESS_KEY

// The montreal-french dashboard's To-do tab reads GET / in the browser (2026-12-29); only the site and the local preview may.
const ORIGINS = ['https://pumbafluffycorgi.com', 'http://localhost:5178'];
const json = (data, status = 200, origin = '') => new Response(JSON.stringify(data), {
  status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', vary: 'Origin',
    ...(ORIGINS.includes(origin) ? { 'access-control-allow-origin': origin } : {}) },
});

// Constant-time compare, so the key can't be guessed letter by letter from response times.
function sameKey(a, b) {
  if (!a || !b || a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

const pct = (v) => Math.max(0, Math.min(100, Math.round(+v || 0)));
// Codex's separate 24-hour picture limit: pictures made (null = unknown) and, only while it blocks, the ISO time it ends.
const images = (v) => {
  if (!v || typeof v !== 'object') return null;
  const until = Date.parse(v.until ?? '');
  return { made: v.made == null ? null : Math.max(0, Math.min(99999, Math.round(+v.made || 0))), until: isNaN(until) ? null : new Date(until).toISOString() };
};
const short = (s, n) => String(s ?? '').slice(0, n);
// The dashboard's explanation of a to-do: why it matters, and what to do step by step, each with an optional https link.
const help = (x) => {
  const steps = (Array.isArray(x.steps) ? x.steps : []).slice(0, 8).map((s) => {
    const url = /^https:\/\/[^\s"'<>]+$/.test(s?.url ?? '') && s.url.length <= 200 ? s.url : '';
    return { text: short(s?.text, 240), ...(url ? { url, label: short(s.label || 'Open', 30) } : {}) };
  }).filter((s) => s.text);
  return { ...(x.why ? { why: short(x.why, 300) } : {}), ...(steps.length ? { steps } : {}) };
};

// What GET shows: the three parts put together, in the shape the widget and the dashboard have always read.
async function readState(kv) {
  const [tasks, codex, todo] = await Promise.all(['tasks', 'codex', 'todo'].map((k) => kv.get(k, 'json')));
  const old = tasks && codex && todo ? {} : (await kv.get('state', 'json')) || {};
  const t = tasks || { at: old.at ?? null, job: old.job ?? null, tasks: old.tasks || [] }, list = todo || old.todo;
  return { at: t.at, job: t.job, tasks: t.tasks, codex: codex || old.codex || null, ...(list ? { todo: list } : {}) };
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (req.method === 'GET' && url.pathname === '/') return json(await readState(env.PROGRESS), 200, req.headers.get('Origin') || '');
    if (req.method === 'GET' && url.pathname === '/studio/status') {
      const s = await readState(env.PROGRESS), age = Date.now() - Date.parse(s.at ?? '');
      const r = json({ working: s.job?.state === 'working' && age < 45 * 60e3 });
      r.headers.set('cache-control', 'public, max-age=60');
      return r;
    }
    if (req.method !== 'PUT' || !['/tasks', '/codex', '/todo'].includes(url.pathname)) return json({ error: 'not found' }, 404);
    if (!sameKey((req.headers.get('Authorization') || '').replace(/^Bearer /, ''), env.PROGRESS_KEY || '')) return json({ error: 'forbidden' }, 403);
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== 'object') return json({ error: 'bad json' }, 400);
    let part; // only this route's own key is written, never the others
    const now = new Date().toISOString().slice(0, 19) + 'Z';
    if (url.pathname === '/tasks') {
      if (!Array.isArray(body.tasks)) return json({ error: 'tasks must be a list' }, 400);
      // The widget's small size fits 15 characters on a line; 40 rows is its list limit.
      const tasks = body.tasks.slice(0, 40).map((t) => ({ name: short(t.name, 24), label: short(t.name, 60), pct: pct(t.pct) }));
      // The dashboard's "Working on now": what the job is, and whether Claude is working, waiting for the owner, or done.
      const job = body.job?.title ? { title: short(body.job.title, 60), state: ['working', 'waiting', 'done'].includes(body.job.state) ? body.job.state : 'working' } : null;
      part = { at: now, job, tasks };
    } else if (url.pathname === '/todo') {
      if (!Array.isArray(body.items)) return json({ error: 'items must be a list' }, 400);
      // short is for the narrow sizes (13 characters fit on a line); due is "by|from YYYY-MM-DD" or a word or two.
      part = { at: now, items: body.items.slice(0, 20).map((x) => ({ who: x.who === 'you' ? 'you' : 'claude', text: short(x.text, 40), short: short(x.short || x.text, 18), due: short(x.due, 20), ...help(x) })) };
    } else {
      part = { fiveHour: pct(body.fiveHour), weekly: pct(body.weekly), weeklyResets: short(body.weeklyResets, 20), images: images(body.images), at: now };
    }
    await env.PROGRESS.put(url.pathname.slice(1), JSON.stringify(part));
    return json({ ok: true, at: now });
  },
};
