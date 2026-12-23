import { registerSW } from 'virtual:pwa-register'
import { BUILD } from '../../shared/appVersion.js'

// Updates itself, like Stock Ranges and Cloudlingo: when a new deploy is ready the app reloads onto it with a
// small "Updating…" pill, so nobody has to notice a toast and tap Reload (#80 asked for a tap, and phones
// stayed on old versions).
//
// #80's reason still holds: a refresh must never hit someone in the middle of a bill. So it waits while a
// dialog is open, a field is focused, something is marked data-update-hold, or the screen was touched in the
// last few seconds. What was typed survives the reload anyway (drafts.js), and so does the open tab (App.jsx
// listens for bs-before-update).
//
// The new worker stays "waiting" until that moment (registerType 'prompt'), so the running page never loses
// the old cached files it may still need.

const POLL_MS = 60 * 1000
const RETRY_MS = 3 * 1000
const IDLE_MS = 15 * 1000
const TRIED_KEY = 'bs-update-tried'

let lastTouch = 0
let queued = false
const touched = () => { lastTouch = Date.now() }
for (const ev of ['pointerdown', 'keydown', 'wheel', 'touchmove']) window.addEventListener(ev, touched, { passive: true, capture: true })

const updateSW = registerSW({
  onRegisteredSW(_swUrl, registration) {
    if (!registration) return
    const check = () => registration.update().catch(() => {})
    setInterval(check, POLL_MS)
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'visible') return
      // Coming back from the camera counts as a touch: the photo is about to be read.
      touched()
      check()
    })
  },
  onNeedRefresh() {
    if (queued) return
    queued = true
    // One automatic try per running version. Still on it afterwards means the handover failed (seen in iOS
    // Home Screen apps), so ask for a tap instead of reloading in a loop.
    let tried = null
    try { tried = sessionStorage.getItem(TRIED_KEY) } catch { /* ignore */ }
    if (tried === BUILD.version) showReloadToast()
    else applyWhenIdle()
  },
})

function isBusy() {
  if (Date.now() - lastTouch < IDLE_MS) return true
  if (document.querySelector('[role="dialog"][aria-modal="true"], [data-update-hold]')) return true
  const a = document.activeElement
  if (!a || a === document.body) return false
  return a.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)
}

function applyWhenIdle() {
  if (isBusy()) { setTimeout(applyWhenIdle, RETRY_MS); return }
  try { sessionStorage.setItem(TRIED_KEY, BUILD.version) } catch { showReloadToast(); return }
  showPill()
  setTimeout(reload, 1200)
}

function reload() {
  window.dispatchEvent(new Event('bs-before-update'))
  updateSW(true)
  // iOS Safari doesn't always report the new worker taking over; reload anyway.
  setTimeout(() => window.location.reload(), 3000)
}

function isThai() {
  try { return localStorage.getItem('lang') === 'th' } catch { return false }
}

const BAR =
  'position:fixed;top:calc(env(safe-area-inset-top,0px) + 12px);left:50%;transform:translateX(-50%);z-index:2147483647;' +
  'display:flex;align-items:center;gap:12px;max-width:calc(100vw - 24px);white-space:nowrap;' +
  'background:var(--color-accent,#1a1916);color:var(--color-accent-text,#fff);font:600 13px/1.2 system-ui,sans-serif;' +
  'padding:10px 18px;border-radius:999px;box-shadow:0 6px 20px rgba(0,0,0,.25);'

function showPill() {
  const pill = document.createElement('div')
  pill.id = 'pwa-update-pill'
  pill.setAttribute('role', 'status')
  pill.textContent = isThai() ? 'กำลังอัปเดตเป็นเวอร์ชันล่าสุด…' : 'Updating to the latest version…'
  pill.style.cssText = BAR
  document.body.appendChild(pill)
}

function showReloadToast() {
  if (document.getElementById('pwa-update-toast')) return
  const bar = document.createElement('div')
  bar.id = 'pwa-update-toast'
  bar.setAttribute('role', 'status')
  bar.style.cssText = BAR
  const msg = document.createElement('span')
  msg.textContent = isThai() ? 'มีเวอร์ชันใหม่' : 'New version available'
  const btn = document.createElement('button')
  btn.type = 'button'
  btn.textContent = isThai() ? 'โหลดใหม่' : 'Reload'
  btn.style.cssText = 'border:1px solid currentColor;border-radius:999px;padding:7px 14px;background:none;color:inherit;font:inherit;cursor:pointer;'
  btn.addEventListener('click', () => { btn.disabled = true; btn.textContent = '…'; reload() })
  bar.append(msg, btn)
  document.body.appendChild(bar)
}
