// Updates the claude-progress Worker (the data behind the "Claude Task Progress" iPhone widget).
//   node push-progress.mjs tasks "Intro end screen=100" "IG profile photo=40" ...   replaces the task list
//   node push-progress.mjs codex                                                    sends the current Codex usage
// The write key is read from %USERPROFILE%\.claude-progress-key (made by the owner, see README). It is never printed,
// and Claude never reads that file; this script only passes it to the Worker in the Authorization header.
import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const URL_BASE = 'https://claude-progress.pbfluffygaming.workers.dev';
const SERIES = join(homedir(), 'Documents', 'AI documents', 'Montreal French', 'codex-usage.mjs');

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
  const tasks = args.map((a) => { const i = a.lastIndexOf('='); return i < 0 ? { name: a, pct: 0 } : { name: a.slice(0, i), pct: +a.slice(i + 1) }; });
  await put('/tasks', { tasks });
} else if (cmd === 'codex') {
  const { codexUsage } = await import(pathToFileURL(SERIES).href);
  const u = codexUsage();
  if (u.five == null || u.week == null) { console.error('no Codex usage found'); process.exit(1); }
  const m = u.text.match(/Weekly limit.*?resets ([^,(]+)/);   // "Mon 28 Dec"
  await put('/codex', { fiveHour: u.five, weekly: u.week, weeklyResets: m ? m[1].trim() : '',
    // The separate 24-hour picture limit: how many were made, and until when it blocks (null when it doesn't).
    images: { made: u.imagesMade, until: u.imageBlocked ? new Date(u.imageBlocked).toISOString() : null } });
} else {
  console.error('usage: node push-progress.mjs tasks "Name=pct" ... | codex');
  process.exit(1);
}
