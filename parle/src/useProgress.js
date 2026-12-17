import { useCallback, useEffect, useRef, useState } from 'react'
import { cleanBest, mergeBest, sameBest } from './progress.js'
import { cleanSrs, mergeSrs, sameSrs, schedule } from './srs.js'

// Progress = { best, srs }:
//   best  best score per phrase (only goes up → max-merge, progress.js)
//   srs   spaced-repetition schedule per phrase (latest attempt wins, srs.js)
// Kept in localStorage, and synced to Firestore userParle/{uid} when signed in.
// Both merge without a "which copy wins?" prompt.
//
// Firebase is loaded with a dynamic import, not a static one: it comes from the
// gstatic CDN, and a static import of an unreachable CDN would stop the whole
// app from starting when the installed PWA is opened offline.

const BEST_KEY = 'parle-best'
const SRS_KEY = 'parle-srs'
const COLL = 'userParle'
const PUSH_MS = 1500

function load(key, clean) {
  try { return clean(JSON.parse(localStorage.getItem(key))) } catch { return {} }
}
function save(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* storage blocked */ }
}

const merge = (a, b) => ({ best: mergeBest(a.best, b.best), srs: mergeSrs(a.srs, b.srs) })
const same = (a, b) => sameBest(a.best, b.best) && sameSrs(a.srs, b.srs)

export function useProgress() {
  const [data, setData] = useState(() => ({ best: load(BEST_KEY, cleanBest), srs: load(SRS_KEY, cleanSrs) }))
  const [fb, setFb] = useState(null)       // the firebase.js module once loaded
  const [user, setUser] = useState(undefined) // undefined = not known yet, null = signed out
  const [sync, setSync] = useState('idle')  // 'idle' | 'syncing' | 'synced' | 'error' | 'offline'
  const remoteRef = useRef(null)  // last progress we know the server has
  const dataRef = useRef(data)
  const timer = useRef(null)

  useEffect(() => {
    dataRef.current = data
    save(BEST_KEY, data.best)
    save(SRS_KEY, data.srs)
  }, [data])

  useEffect(() => {
    let off = () => {}
    import('./firebase.js')
      .then((m) => {
        setFb(m)
        off = m.onAuthStateChanged(m.auth, (u) => setUser(u || null))
      })
      .catch((e) => {
        console.warn('[parle] Firebase not loaded (offline?):', e?.message)
        setUser(null)
        setSync('offline')
      })
    return () => off()
  }, [])

  const push = useCallback((d) => {
    if (!fb || !user) return
    setSync('syncing')
    fb.setDoc(fb.doc(fb.db, COLL, user.uid), { best: d.best, srs: d.srs, updatedAt: Date.now() })
      .then(() => { remoteRef.current = d; setSync('synced') })
      .catch((e) => { console.warn('[parle] sync failed:', e?.code); setSync('error') })
  }, [fb, user])

  // Signed in: follow the cloud doc and merge it into local progress.
  useEffect(() => {
    if (!fb || !user) { remoteRef.current = null; if (fb) setSync('idle'); return }
    setSync('syncing')
    return fb.onSnapshot(
      fb.doc(fb.db, COLL, user.uid),
      (snap) => {
        const doc = snap.exists() ? snap.data() : {}
        const remote = { best: cleanBest(doc.best), srs: cleanSrs(doc.srs) }
        remoteRef.current = remote
        const merged = merge(dataRef.current, remote)
        if (!same(merged, dataRef.current)) setData(merged)
        // Local had progress the cloud doesn't: write the merged copy back.
        if (!same(merged, remote)) push(merged)
        else setSync('synced')
      },
      (e) => { console.warn('[parle] listen failed:', e?.code); setSync('error') },
    )
  }, [fb, user, push])

  // Local progress changed while signed in: push after a short pause.
  useEffect(() => {
    if (!user || !remoteRef.current || same(data, remoteRef.current)) return
    clearTimeout(timer.current)
    timer.current = setTimeout(() => push(dataRef.current), PUSH_MS)
    return () => clearTimeout(timer.current)
  }, [data, user, push])

  // One checked attempt: raise the best score and reschedule the phrase.
  // Returns the new schedule entry (for the "next review" note).
  const record = useCallback((key, pct) => {
    const entry = schedule(dataRef.current.srs[key], pct, Date.now())
    setData((d) => ({
      best: pct > (d.best[key] ?? -1) ? { ...d.best, [key]: pct } : d.best,
      srs: { ...d.srs, [key]: entry },
    }))
    return entry
  }, [])

  const signIn = useCallback(() => fb?.signIn().catch((e) => {
    if (e?.code !== 'auth/popup-closed-by-user' && e?.code !== 'auth/cancelled-popup-request') {
      console.warn('[parle] sign-in failed:', e?.code)
      setSync('error')
    }
  }), [fb])
  const signOut = useCallback(() => fb?.signOutUser(), [fb])

  return { best: data.best, srs: data.srs, record, user, sync, canSignIn: !!fb, signIn, signOut }
}
