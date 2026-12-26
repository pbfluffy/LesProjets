// URL-based sharing for read-only bill views.
// Encodes state as URL-safe base64 in a query param (?d=...) so recipients can view
// the same bill by opening the link. No backend required for ?d= links.
//
// Optional short links (?s=<id>) require Firestore: payload is stored under
// shareLinks/<shortId> with a 7-day TTL. Signed-in users only.
//
// Reader supports three URL formats in priority order:
//   ?s=<8charId>  short link (Firestore-backed, requires async resolve)
//   ?d=<base64>   direct (new default since #60)
//   #<base64>     direct (legacy, pre-#60 shares)

import { db, doc, getDoc, setDoc, deleteDoc, writeBatch, serverTimestamp } from './firebase'
import { photoSrc, shrinkForShare } from './receiptPhotos'

const VERSION = 1
const SHORT_ID_LEN = 8
const SHORT_ID_CHARS = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
const MAX_PAYLOAD_SIZE = 95000
const LINK_MS = 7 * 24 * 60 * 60 * 1000
const MAX_SHARED_PHOTOS = 3 // same as firestore.rules
const SHARED_KEY = 'bs_shared_photos' // links made here that carry photos: [{ id, n, exp }]

function utf8ToB64Url(str) {
  const bytes = new TextEncoder().encode(str)
  let bin = ''
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i])
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function b64UrlToUtf8(s) {
  s = s.replace(/-/g, '+').replace(/_/g, '/')
  while (s.length % 4) s += '='
  const bin = atob(s)
  const bytes = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
  return new TextDecoder().decode(bytes)
}

function generateShortId() {
  let id = ''
  for (let i = 0; i < SHORT_ID_LEN; i++) {
    id += SHORT_ID_CHARS[Math.floor(Math.random() * SHORT_ID_CHARS.length)]
  }
  return id
}

export function encodeShare(tab, state) {
  // These ids only work on this device (receiptPhotos.js), so they mean nothing to whoever opens the link.
  // eslint-disable-next-line no-unused-vars
  const { receiptPhotos, ...shared } = state
  return utf8ToB64Url(JSON.stringify({ v: VERSION, t: tab, s: shared }))
}

export function decodeShare(payload) {
  try {
    const obj = JSON.parse(b64UrlToUtf8(payload))
    if (obj && (obj.t === 'split' || obj.t === 'sushi' || obj.t === 'trips') && obj.s) return obj
  } catch {}
  return null
}

export function buildShareUrl(tab, state) {
  const u = new URL(window.location.href)
  u.hash = ''
  u.searchParams.delete('s')
  u.searchParams.set('d', encodeShare(tab, state))
  return u.toString()
}

// Creates a Firestore short-link doc and returns a URL like '?s=<shortId>'.
// Requires signed-in user. Throws on auth/size/network failure.
//
// `photos` (base64 JPEGs, only when the person switched it on for this bill) go into
// shareLinks/<shortId>/receipts/<0..2>, written together with the link: either both exist or neither does.
// The link's state says how many there are (`sharedPhotos`). They need a signed-in user (firestore.rules), so
// strangers can't use the database as picture storage.
export async function createShortLink(tab, state, uid = null, photos = []) {
  const images = uid ? await Promise.all(photos.slice(0, MAX_SHARED_PHOTOS).map(shrinkForShare)) : []
  const payload = encodeShare(tab, images.length ? { ...state, sharedPhotos: images.length } : state)
  if (payload.length > MAX_PAYLOAD_SIZE) throw new Error('payload too large')
  const shortId = generateShortId()
  const expiresAt = new Date(Date.now() + LINK_MS) // TTL: auto-delete after 7 days
  const link = { payload, createdAt: serverTimestamp(), expiresAt, createdBy: uid || null }
  if (images.length) {
    const batch = writeBatch(db)
    batch.set(doc(db, 'shareLinks', shortId), link)
    images.forEach((image, i) => batch.set(doc(db, 'shareLinks', shortId, 'receipts', String(i)), { image, expiresAt, createdBy: uid }))
    await batch.commit()
    writeShared([...readShared(), { id: shortId, n: images.length, exp: expiresAt.getTime() }])
  } else {
    await setDoc(doc(db, 'shareLinks', shortId), link)
  }
  const u = new URL(window.location.href)
  u.hash = ''
  u.searchParams.delete('d')
  u.searchParams.set('s', shortId)
  return u.toString()
}

function readShared() {
  try { const a = JSON.parse(localStorage.getItem(SHARED_KEY) || '[]'); return Array.isArray(a) ? a : [] } catch { return [] }
}
function writeShared(list) {
  try { list.length ? localStorage.setItem(SHARED_KEY, JSON.stringify(list)) : localStorage.removeItem(SHARED_KEY) } catch { /* best effort */ }
}

// The rules stop serving a shared photo once its 7 days are over; this also deletes it, the next time its owner
// opens the app signed in.
export async function deleteExpiredSharedPhotos() {
  for (const link of readShared().filter(s => s.exp < Date.now())) {
    try {
      for (let i = 0; i < link.n; i++) await deleteDoc(doc(db, 'shareLinks', link.id, 'receipts', String(i)))
      writeShared(readShared().filter(s => s.id !== link.id))
    } catch { /* offline, or signed in as someone else: try again next time */ }
  }
}

// The receipt photos of a shared bill, as image sources.
export async function loadSharedPhotos(shortId, count) {
  const n = Math.min(Number(count) || 0, MAX_SHARED_PHOTOS)
  const snaps = await Promise.all(Array.from({ length: n }, (_, i) => getDoc(doc(db, 'shareLinks', shortId, 'receipts', String(i)))))
  return snaps.filter(s => s.exists()).map((s, i) => ({ id: String(i), src: photoSrc(s.data().image) }))
}

// Resolves a short-link ID to a decoded share.
// Returns:
//   { ok: <data> }     - success
//   { expired: true }  - link over 7 days old (refused by firestore.rules), deleted, or never existed
//   null               - network/decode error
export async function resolveShortLink(shortId) {
  try {
    const snap = await getDoc(doc(db, 'shareLinks', shortId))
    if (!snap.exists()) return { expired: true }
    const decoded = decodeShare(snap.data().payload)
    return decoded ? { ok: decoded } : null
  } catch (e) {
    // The database refuses an expired link even before it is deleted.
    if (e?.code === 'permission-denied') return { expired: true }
    console.error('[shortLink] resolve failed:', e)
    return null
  }
}

// Reads a shared bill from the current URL (synchronous).
// Handles ?d= (post-#60) and # (legacy). Does NOT handle ?s= short links
// (those need resolveShortLink async). Returns null if no direct link found.
export function readShareFromHash() {
  const url = new URL(window.location.href)
  const fromQuery = url.searchParams.get('d')
  if (fromQuery) {
    const decoded = decodeShare(fromQuery)
    if (decoded) return decoded
  }
  const fromHash = window.location.hash.replace(/^#/, '')
  return fromHash ? decodeShare(fromHash) : null
}

// Returns the short-link ID if URL has ?s=, else null.
// Use with resolveShortLink to fetch the actual bill data.
export function getShortLinkId() {
  return new URL(window.location.href).searchParams.get('s')
}

export function clearShareHash() {
  const url = new URL(window.location.href)
  url.searchParams.delete('d')
  url.searchParams.delete('s')
  url.hash = ''
  history.replaceState(null, '', url.pathname + url.search)
}

export async function shareLink({ title, text, url }) {
  if (navigator.share) {
    try {
      await navigator.share({ title, text, url })
      return 'shared'
    } catch (e) {
      if (e && e.name === 'AbortError') return 'cancelled'
    }
  }
  try {
    await navigator.clipboard.writeText(url)
    return 'copied'
  } catch {
    return 'failed'
  }
}
