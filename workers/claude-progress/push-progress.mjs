// Updates the claude-progress Worker (the data behind the "Claude Task Progress" iPhone widget).
//   node push-progress.mjs tasks "Intro end screen=100" "IG profile photo=40" ...   replaces the task list
//     add --job="Season clothes" and --state=working|waiting|done: the headline on the dashboard's To-do tab
//     (waiting = Claude needs the owner's answer). Public data: short plain names, nothing private.
//   node push-progress.mjs codex                                                    sends the current Codex usage
//   node push-progress.mjs todo                                                     sends the to-do list (TODO.md)
// The write key is read from %USERPROFILE%\.claude-progress-key (made by the owner, see README). It is never printed,
// and Claude never reads that file; this script only passes it to the Worker in the Authorization header.
import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const URL_BASE = 'https://claude-progress.pbfluffygaming.workers.dev';
const FOLDER = join(homedir(), 'Documents', 'AI documents', 'Montreal French');
const SERIES = join(FOLDER, 'codex-usage.mjs');

let key;
try { key = readFileSync(join(homedir(), '.claude-progress-key'), 'utf8').trim(); }
catch { console.error('No key file: create %USERPROFILE%\\.claude-progress-key (see workers/claude-progress/README.md)'); process.exit(1); }

async function put(path, body) {
  const r = await fetch(URL_BASE + path, { method: 'PUT', headers: { Authorization: 'Bearer ' + key, 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) { console.error(path, r.status, d.error || ''); process.exit(1); }
  console.log(path, 'updated at', d.at);
}

const [cmd, ...args] = process.argv.slice(2);
if (cmd === 'tasks') {
  const opt = (k) => args.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
  const tasks = args.filter((a) => !a.startsWith('--')).map((a) => { const i = a.lastIndexOf('='); return i < 0 ? { name: a, pct: 0 } : { name: a.slice(0, i), pct: +a.slice(i + 1) }; });
  const title = opt('job');
  await put('/tasks', { tasks, job: title ? { title, state: opt('state') || 'working' } : null });
} else if (cmd === 'codex') {
  const { codexUsage } = await import(pathToFileURL(SERIES).href);
  const u = codexUsage();
  if (u.five == null || u.week == null) { console.error('no Codex usage found'); process.exit(1); }
  const m = u.text.match(/Weekly limit.*?resets ([^,(]+)/);   // "Mon 28 Dec"
  await put('/codex', { fiveHour: u.five, weekly: u.week, weeklyResets: m ? m[1].trim() : '',
    // The separate 24-hour picture limit: how many were made, and until when it blocks (null when it doesn't).
    images: { made: u.imagesMade, until: u.imageBlocked ? new Date(u.imageBlocked).toISOString() : null } });
} else if (cmd === 'todo') {
  // Only open lines (- [ ]) with a widget note go to the phone, because the Worker's GET is public:
  //   - [ ] The full text <!-- widget: Listen to the Holiday Extras | Hear the Extras | by 2026-12-28 -->
  // Indented lines under it explain it on the dashboard (public too):
  //     - why: One or two plain sentences
  //     - step: What to do | Button text | https://link      (button and link are optional)
  let who = null, cur = null;
  const items = [];
  for (const l of readFileSync(join(FOLDER, 'TODO.md'), 'utf8').split(/\r?\n/)) {
    if (l.startsWith('## ')) who = /^## Owner/.test(l) ? 'you' : /^## Claude/.test(l) ? 'claude' : null;
    const h = cur && l.match(/^\s+- (why|step): (.+)$/);
    if (h) {
      if (h[1] === 'why') cur.why = h[2].trim();
      else { const [text, label, url] = h[2].split('|').map((s) => s.trim()); (cur.steps ??= []).push({ text, label, url }); }
      continue;
    }
    if (/^\S/.test(l)) cur = null;
    const m = who && l.match(/^- \[ \].*<!-- widget: (.*?) -->/);
    if (m) { const [text, short, due] = m[1].split('|').map((s) => s.trim()); cur = { who, text, short: short || text, due: due || '' }; items.push(cur); }
  }
  await put('/todo', { items });
  console.log(items.length, 'to-dos sent');
} else {
  console.error('usage: node push-progress.mjs tasks "Name=pct" ... | codex | todo');
  process.exit(1);
}
