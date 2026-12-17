import { registerSW } from 'virtual:pwa-register'
import { BUILD } from '../../shared/appVersion.js'
import { isListening } from './speech.js'

// ---------- Auto-update (same idea as Cloudlingo and Wildlight) ----------
// Each build writes version.json ({"v": "<app version>"}, see vite.config.js).
// The app checks it when it opens, when it comes back to the front, and every
// 5 minutes. When it names a newer build, the new service worker is activated
// and the page reloads onto it, with a short "Updating…" bar instead of a
// Reload button to tap. Never while the mic is listening: then it waits until
// the attempt is over.

const CHECK_MS = 5 * 60 * 1000
const TRIED_KEY = 'parle-update' // reload at most once per new version
const local = BUILD.version === 'dev' || BUILD.version.endsWith('+') // local builds never self-update

let registration = null
let pending = false

const updateSW = registerSW({
  immediate: true,
  onRegisteredSW(_url, reg) { registration = reg || null },
  // A new service worker has installed (after our update() call, or on its own).
  onNeedRefresh() { applyUpdate() },
})

function showBar() {
  if (document.getElementById('pwa-update-bar')) return
  const bar = document.createElement('div')
  bar.id = 'pwa-update-bar'
  bar.setAttribute('role', 'status')
  bar.textContent = document.documentElement.lang === 'th' ? 'กำลังอัปเดตเป็นเวอร์ชันใหม่…' : 'Updating to the newest version…'
  Object.assign(bar.style, {
    position: 'fixed',
    top: 'calc(env(safe-area-inset-top, 0px) + 12px)',
    left: '50%',
    transform: 'translateX(-50%)',
    zIndex: '2147483647',
    padding: '10px 18px',
    borderRadius: '999px',
    background: '#0a3fa8',
    color: '#fff',
    boxShadow: '0 6px 20px rgba(0, 0, 0, 0.25)',
    font: '700 14px/1.2 Outfit, "Noto Sans Thai", system-ui, sans-serif',
    whiteSpace: 'nowrap',
  })
  document.body.appendChild(bar)
}

function applyUpdate() {
  if (isListening()) { pending = true; return }
  pending = false
  showBar()
  setTimeout(() => {
    // Hand over to the waiting worker; vite-plugin-pwa reloads once it controls
    // the page. That handoff is unreliable in iOS standalone mode, so reload
    // ourselves if it hasn't happened shortly after.
    updateSW(true)
    setTimeout(() => window.location.reload(), 3000)
  }, 1200)
}

async function checkForUpdate() {
  if (local || !navigator.onLine) return
  try {
    const res = await fetch(`${import.meta.env.BASE_URL}version.json?t=${Date.now()}`, { cache: 'no-store' })
    if (!res.ok) return
    const v = (await res.json()).v
    if (!v || v === BUILD.version) return
    let tried = null
    try { tried = sessionStorage.getItem(TRIED_KEY) } catch { /* storage blocked */ }
    if (tried === v) return
    try { sessionStorage.setItem(TRIED_KEY, v) } catch { /* storage blocked */ }
    // Fetch the new sw.js; once installed, onNeedRefresh() applies it. With no
    // service worker (unsupported or failed), a plain reload gets the new page.
    if (registration) registration.update().catch(() => applyUpdate())
    else applyUpdate()
  } catch { /* offline: try again later */ }
}

window.addEventListener('load', () => setTimeout(checkForUpdate, 3000))
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') checkForUpdate() })
setInterval(checkForUpdate, CHECK_MS)
setInterval(() => { if (pending && !isListening()) applyUpdate() }, 4000) // the attempt is over: now it is safe
