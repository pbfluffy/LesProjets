// Reads and writes one list (bills, trips) inside the shared userBills/{uid} doc.
import { auth, db, onSnapshot, runTransaction } from './firebase.js'
import { extendBase, readBase, writeBase } from './syncMerge.js'

const isOffline = (e) => e?.code === 'unavailable' || navigator.onLine === false
const backOnline = () => new Promise(resolve => {
  const done = () => { window.removeEventListener('online', done); clearTimeout(timer); resolve() }
  const timer = setTimeout(done, 20000)
  window.addEventListener('online', done)
})

/**
 * Returns save(ref, list, fields): merges the list into whatever the cloud holds at that moment, in a
 * transaction. A plain write would replace a list another device saved meanwhile, which is exactly what
 * happened when a phone saved offline and reconnected later.
 *   - Only `field` and `fields` are written; the rest of the doc (the other list) is left alone.
 *   - One at a time, and an older list never lands after a newer one.
 *   - Offline: waits and tries again, always with the newest list. If the app closes first, the next start merges.
 */
export function makeListSaver(field, baseKey, merge) {
  let seq = 0
  let queue = Promise.resolve()
  return (ref, list, fields = {}) => {
    const mine = ++seq
    const uid = auth.currentUser?.uid
    const run = async () => {
      for (;;) {
        if (mine !== seq) return // a newer list is waiting behind this one
        if (!uid || auth.currentUser?.uid !== uid) throw new Error('signed out')
        try {
          const saved = await runTransaction(db, async (tx) => {
            const snap = await tx.get(ref)
            const data = snap.exists() ? snap.data() : {}
            const next = Array.isArray(data[field]) ? merge(list, data[field], uid, data) ?? list : list
            tx.set(ref, { ...fields, [field]: next }, { merge: true })
            return next
          })
          writeBase(baseKey, extendBase(readBase(baseKey), uid, list, saved))
          return
        } catch (e) {
          if (!isOffline(e)) throw e
          await backOnline()
        }
      }
    }
    const result = queue.then(run)
    queue = result.catch(() => {})
    return result
  }
}

// Opened offline, Firestore first reports "no such document" from its empty cache. Taking that for a new user
// would write this device's list over the cloud's, so only the server's answers count.
export const onServerSnapshot = (ref, next, error) => onSnapshot(ref, { includeMetadataChanges: true }, (snap) => {
  if (!snap.metadata.fromCache) next(snap)
}, error)
