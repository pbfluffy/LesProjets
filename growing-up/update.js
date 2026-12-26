// Version label and auto-update, the same as Stock Ranges (stock-ranges/src/registerPwaUpdate.js). Every deploy writes
// version.json; when it names another version than the one running, the page reloads onto it by itself with a small
// "Updating…" pill. Never while a form is open, something is being typed or a save is on its way: then it waits.
// A file of its own, so a crash in app.js or a blocked Firebase can't stop a fix from arriving.
// BUILD is replaced at deploy (deploy.yml): 1.0000 plus 0.0001 per commit to this folder, so other apps' deploys don't reload it.
const BUILD = 'dev';
const CHECK_MS = 5 * 60 * 1000, RETRY_MS = 5 * 1000, SW_WAIT_MS = 8000, TRIED = 'gu-update';
// Here and not in lang.js, so this file depends on nothing else.
const PILL = { en: 'Updating to the latest version…', th: 'กำลังอัปเดตเป็นเวอร์ชันล่าสุด…', fr: 'Mise à jour vers la dernière version…' };
let registration = null, pending = false;

const label = document.createElement('div');
label.id = 'build'; label.title = 'App version'; label.textContent = `v${BUILD}`;
document.body.append(label);

// Installable app: sw.js saves the app's files, never any figures.
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').then((r) => { registration = r; }, (e) => console.warn('Service worker not registered:', e));

function busy() {
  if (document.querySelector('dialog[open], [popover]:popover-open')) return true;
  if (document.getElementById('msg').dataset.busy) return true;
  return !!document.activeElement?.matches('input:not([type=checkbox]), textarea, select');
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
  if (BUILD === 'dev' || !navigator.onLine || pending) return;
  try {
    const res = await fetch(`version.json?t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) return;
    const { v } = await res.json();
    if (!v || v === BUILD) return;
    // At most one reload per new version, in case a stale cache serves the old page again.
    let tried = null;
    try { tried = sessionStorage.getItem(TRIED); } catch { /* ignore */ }
    if (tried === v) return;
    try { sessionStorage.setItem(TRIED, v); } catch { /* ignore */ }
    pending = true;
    apply();
  } catch { /* offline: try again later */ }
}

addEventListener('load', () => setTimeout(check, 3000));
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check(); });
setInterval(check, CHECK_MS);
