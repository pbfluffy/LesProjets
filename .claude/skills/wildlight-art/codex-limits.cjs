// Plain-words Codex usage: reads the newest Codex session files (Codex writes its rate_limits into every token_count event).
// Usage: node codex_limits.cjs     (exit code 0 = Codex can be used now, 2 = wait for the reset, 1 = nothing found)
const fs = require('fs'), path = require('path'), os = require('os');
const root = path.join(os.homedir(), '.codex', 'sessions');
const files = []; (function walk(d) { if (!fs.existsSync(d)) return; for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); e.isDirectory() ? walk(p) : e.name.endsWith('.jsonl') && files.push([fs.statSync(p).mtimeMs, p]); } })(root);
files.sort((a, b) => b[0] - a[0]);
const found = [];
for (const [, f] of files.slice(0, 15)) {                                 // the last codex-limit event of each recent file
  const lines = fs.readFileSync(f, 'utf8').split('\n');
  for (let i = lines.length - 1; i >= 0; i--) {
    if (!lines[i].includes('"limit_id":"codex"')) continue;
    try { const j = JSON.parse(lines[i]), r = (j.payload && j.payload.rate_limits) || j.rate_limits; if (r && r.primary) { found.push({ r, at: j.timestamp }); break; } } catch {}
  }
}
// Parallel runs report slightly different snapshots; usage only grows inside one window, so take the newest window and its highest reading.
let best = null;
if (found.length) {
  const win = Math.max(...found.map(x => x.r.primary.resets_at)), same = found.filter(x => x.r.primary.resets_at === win);
  best = same.reduce((a, b) => (b.r.primary.used_percent > a.r.primary.used_percent ? b : a));
  best = { r: best.r, at: same.map(x => x.at).sort().pop() };
  const sec = same.map(x => x.r.secondary).filter(Boolean).sort((a, b) => b.used_percent - a.used_percent)[0]; if (sec) best.r = Object.assign({}, best.r, { secondary: sec });
}
if (!best) { console.log('No Codex usage found yet. Run any codex command once, then try again.'); process.exit(1); }
// Picture making has its OWN limit (a 429 "usage_limit_reached" from image generation, window 24 h) that the 5-hour/weekly numbers do not show:
// it only appears in the errors of runs that hit it. Look for such errors in the recent session files and keep the latest refill time that is still ahead.
let imgReset = 0;
for (const [mt, f] of files.slice(0, 40)) {
  if (Date.now() - mt > 26 * 3600 * 1000) continue;
  const txt = fs.readFileSync(f, 'utf8');
  if (!txt.includes('image generation failed')) continue;
  for (const m of txt.matchAll(/image generation failed[^]{0,400}?resets_at\\+":(\d+)/g)) imgReset = Math.max(imgReset, Number(m[1]));
}
const now = Date.now(), clock = t => new Date(t * 1000).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
const day = t => new Date(t * 1000).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' });
const left = t => { const m = Math.max(0, Math.round((t * 1000 - now) / 60000)); return m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`; };
const p = best.r.primary, s = best.r.secondary, ageMin = Math.round((now - Date.parse(best.at)) / 60000);
const pDone = p.resets_at * 1000 <= now, sDone = s && s.resets_at * 1000 <= now;
const lines = [];
let verdict, code = 0;
if (pDone) { lines.push(`5-hour limit: the window has reset (it was ${p.used_percent}% used before). You can use Codex now.`); verdict = 'READY'; }
else if (p.used_percent >= 100) { lines.push(`5-hour limit: FULL (100% used). Codex cannot make pictures until ${clock(p.resets_at)} (in ${left(p.resets_at)}).`); verdict = `WAIT until ${clock(p.resets_at)}`; code = 2; }
else { lines.push(`5-hour limit: ${p.used_percent}% used, so ${Math.round(100 - p.used_percent)}% is left. It refills at ${clock(p.resets_at)} (in ${left(p.resets_at)}).`); verdict = p.used_percent >= 85 ? 'READY, but almost used up' : 'READY'; }
if (imgReset * 1000 > now) { lines.unshift(`Picture making (image generation) is BLOCKED until ${clock(imgReset)} (in ${left(imgReset)}): it has its own daily limit that the numbers below do not show.`); verdict = `WAIT until ${clock(imgReset)} (pictures)`; code = 2; }
if (s) lines.push(sDone ? 'Weekly limit: has reset.' : `Weekly limit: ${s.used_percent}% used. It refills ${day(s.resets_at)} at ${clock(s.resets_at)}.`);
lines.push(`Verdict: ${verdict}.`);
lines.push(`(Read from Codex's own files, last updated ${ageMin < 2 ? 'just now' : ageMin + ' min ago'}${ageMin > 20 ? '; it can be out of date, the usage page is the truth' : ''}. The usage page may show a slightly different weekly number.)`);
console.log(lines.join('\n'));
process.exit(code);
