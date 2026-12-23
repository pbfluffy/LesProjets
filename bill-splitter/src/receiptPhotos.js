// Receipt photos, kept on this device only (IndexedDB), so anyone at the table can check the bill
// against the real receipt. The bill itself only stores photo ids (`receiptPhotos: [id]`):
//   - localStorage is one small quota shared by every app on this origin; a few photos would fill it and
//     bills would stop saving.
//   - ids are harmless in cloud sync. On another device the id is simply not found and nothing is shown.
//   - share links drop them (share.js): a receipt can show a card number or a member name, and share links
//     are publicly readable.
import { v4 as uuid } from 'uuid'

const DB = 'bill-splitter-photos'
const STORE = 'photos'
// Photos no bill uses any more are kept this long before tidying, in case the bill comes back (cloud sync
// can replace the whole list).
const ORPHAN_MS = 30 * 24 * 60 * 60 * 1000

let dbPromise = null
function openDb() {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB, 1)
      req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'id' })
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => reject(req.error)
    })
    dbPromise.catch(() => { dbPromise = null })
  }
  return dbPromise
}

async function run(mode, fn) {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode)
    const req = fn(tx.objectStore(STORE))
    tx.oncomplete = () => resolve(req?.result)
    tx.onerror = () => reject(tx.error)
    tx.onabort = () => reject(tx.error)
  })
}

export const photoSrc = (base64) => `data:image/jpeg;base64,${base64}`

// Saves the compressed JPEG the scanner already made. Returns its id, or null when this browser can't store it
// (private mode, full disk): the scanned items still go into the bill.
export async function savePhoto(base64) {
  const id = uuid()
  try {
    await run('readwrite', (s) => s.put({ id, savedAt: Date.now(), base64 }))
    return id
  } catch (e) {
    console.warn('[receipt photo] not saved:', e)
    return null
  }
}

export async function loadPhotos(ids) {
  const out = []
  for (const id of ids) {
    try {
      const row = await run('readonly', (s) => s.get(id))
      if (row?.base64) out.push({ id, src: photoSrc(row.base64) })
    } catch { /* not readable here: show the others */ }
  }
  return out
}

export async function deletePhotos(ids) {
  for (const id of ids) {
    try { await run('readwrite', (s) => s.delete(id)) } catch { /* tidied later */ }
  }
}

export const photoIdsOf = (state) => (Array.isArray(state?.receiptPhotos) ? state.receiptPhotos : [])

// `usedIds`: every id that a saved bill or a draft still points at.
export async function tidyPhotos(usedIds) {
  try {
    const used = new Set(usedIds)
    // A cursor, not getAll(), so old photos aren't all held in memory at once.
    await run('readwrite', (s) => {
      const req = s.openCursor()
      req.onsuccess = () => {
        const c = req.result
        if (!c) return
        if (!used.has(c.value.id) && Date.now() - (c.value.savedAt || 0) > ORPHAN_MS) c.delete()
        c.continue()
      }
      return null
    })
  } catch { /* best effort */ }
}
