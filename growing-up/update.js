// Version label and auto-update, the same idea as Stock Ranges (stock-ranges/src/registerPwaUpdate.js), but checked every
// 15 seconds while the app is on screen, and right away when it is opened or brought back (the owner wants updates at once). Every deploy writes
// version.json; when it names another version than the one running, the page reloads onto it by itself with a small
// "Updating…" pill. Never while a form is open, something is being typed or a save is on its way: then it waits.
// A file of its own, so a crash in app.js or a blocked Firebase can't stop a fix from arriving.
// BUILD is replaced at deploy (deploy.yml): 1.0000 plus 0.0001 per commit to this folder, so other apps' deploys don't reload it.
const BUILD = 'dev';
const CHECK_MS = 15 * 1000, RETRY_MS = 2 * 1000, IDLE_MS = 10 * 1000, MAX_TRIES = 5, SW_WAIT_MS = 8000, TRIED = 'gu-update';
// Here and not in lang.js, so this file depends on nothing else.
const PILL = { en: 'Updating to the latest version…', th: 'กำลังอัปเดตเป็นเวอร์ชันล่าสุด…', fr: 'Mise à jour vers la dernière version…' };
let registration = null, pending = false, checking = false, lastTouch = 0;
for (const ev of ['pointerdown', 'keydown']) addEventListener(ev, () => { lastTouch = Date.now(); }, { passive: true, capture: true });

const label = document.createElement('div');
label.id = 'build'; label.title = 'App version'; label.textContent = `v${BUILD}`;
document.body.append(label);

// Installable app: sw.js saves the app's files, never any figures.
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').then((r) => { registration = r; }, (e) => console.warn('Service worker not registered:', e));

function busy() {
  if (document.querySelector('dialog[open], [popover]:popover-open')) return true;
  if (document.getElementById('msg').dataset.busy) return true;
  const el = document.activeElement;
  // The company filter keeps the focus after a choice, so it only counts while it's being used.
  if (el?.matches('select')) return Date.now() - lastTouch < IDLE_MS;
  return !!el?.matches('input:not([type=checkbox]), textarea');
}

// Reloading before the new worker is in charge could show the old saved page again, so give it a moment first.
async function newestWorker() {
  try {
    if (!registration) return;
    await registration.update();
    const sw = registration.installing || registration.waiting;
    if (!sw || sw.state === 'activated') return;
    await new Promise((resolve) => {
      const timer = setTimeout(resolve, SW_WAIT_MS);
      sw.addEventListener('statechange', () => { if (sw.state === 'activated') { clearTimeout(timer); resolve(); } });
    });
  } catch { /* best effort: the reload still follows */ }
}

async function apply() {
  if (busy()) { setTimeout(apply, RETRY_MS); return; }
  await newestWorker();
  if (busy()) { setTimeout(apply, RETRY_MS); return; } // a form was opened while we waited
  const pill = document.createElement('div');
  pill.id = 'updating'; pill.setAttribute('role', 'status'); pill.textContent = PILL[document.documentElement.lang] || PILL.en;
  document.body.append(pill);
  setTimeout(() => {
    if (busy()) { pill.remove(); setTimeout(apply, RETRY_MS); } else location.reload();
  }, 1200);
}

async function check() {
  if (BUILD === 'dev' || document.hidden || !navigator.onLine || pending || checking) return;
  checking = true;
  try {
    const res = await fetch(`version.json?t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) return;
    const { v } = await res.json();
    if (!v || v === BUILD) return;
    // A reload can still get the old page from a stale cache. Try again, but a minute later each time and only a few times,
    // so it can never turn into a reload loop. Without storage to count in, don't reload at all.
    let tried = {};
    try { tried = JSON.parse(sessionStorage.getItem(TRIED)) || {}; } catch { /* first try, or the older plain text */ }
    const n = tried.v === v ? tried.n : 0;
    if (n >= MAX_TRIES || (n && Date.now() - tried.at < n * 60 * 1000)) return;
    try { sessionStorage.setItem(TRIED, JSON.stringify({ v, n: n + 1, at: Date.now() })); } catch { return; }
    pending = true;
    apply();
  } catch { /* offline: try again later */ } finally { checking = false; }
}

check();
document.addEventListener('visibilitychange', check);
// An installed iPhone app doesn't always report coming back as a visibility change.
for (const ev of ['pageshow', 'focus', 'online']) addEventListener(ev, check);
setInterval(check, CHECK_MS);
