import { useCallback, useEffect, useRef, useState } from 'react'
import { cleanBest, mergeBest, sameBest } from './progress.js'

// Best score per phrase: kept in localStorage, and synced to Firestore
// userParle/{uid} when signed in. Scores only go up, so syncing is a plain
// max-merge (progress.js) with no "which copy wins?" prompt.
//
// Firebase is loaded with a dynamic import, not a static one: it comes from the
// gstatic CDN, and a static import of an unreachable CDN would stop the whole
// app from starting when the installed PWA is opened offline.

const BEST_KEY = 'parle-best'
const COLL = 'userParle'
const PUSH_MS = 1500

function loadLocal() {
  try { return cleanBest(JSON.parse(localStorage.getItem(BEST_KEY))) } catch { return {} }
}
function saveLocal(best) {
  try { localStorage.setItem(BEST_KEY, JSON.stringify(best)) } catch { /* storage blocked */ }
}

export function useProgress() {
  const [best, setBest] = useState(loadLocal)
  const [fb, setFb] = useState(null)       // the firebase.js module once loaded
  const [user, setUser] = useState(undefined) // undefined = not known yet, null = signed out
  const [sync, setSync] = useState('idle')  // 'idle' | 'syncing' | 'synced' | 'error' | 'offline'
  const remoteRef = useRef(null)  // last best we know the server has
  const bestRef = useRef(best)
  const timer = useRef(null)

  useEffect(() => { bestRef.current = best; saveLocal(best) }, [best])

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

  const push = useCallback((data) => {
    if (!fb || !user) return
    setSync('syncing')
    fb.setDoc(fb.doc(fb.db, COLL, user.uid), { best: data, updatedAt: Date.now() })
      .then(() => { remoteRef.current = data; setSync('synced') })
      .catch((e) => { console.warn('[parle] sync failed:', e?.code); setSync('error') })
  }, [fb, user])

  // Signed in: follow the cloud doc and merge it into local progress.
  useEffect(() => {
    if (!fb || !user) { remoteRef.current = null; if (fb) setSync('idle'); return }
    setSync('syncing')
    return fb.onSnapshot(
      fb.doc(fb.db, COLL, user.uid),
      (snap) => {
        const remote = cleanBest(snap.exists() ? snap.data().best : {})
        remoteRef.current = remote
        const merged = mergeBest(bestRef.current, remote)
        if (!sameBest(merged, bestRef.current)) setBest(merged)
        // Local had scores the cloud doesn't: write the merged copy back.
        if (!sameBest(merged, remote)) push(merged)
        else setSync('synced')
      },
      (e) => { console.warn('[parle] listen failed:', e?.code); setSync('error') },
    )
  }, [fb, user, push])

  // Local scores changed while signed in: push after a short pause.
  useEffect(() => {
    if (!user || !remoteRef.current || sameBest(best, remoteRef.current)) return
    clearTimeout(timer.current)
    timer.current = setTimeout(() => push(bestRef.current), PUSH_MS)
    return () => clearTimeout(timer.current)
  }, [best, user, push])

  const record = useCallback((key, pct) => {
    setBest((b) => (pct > (b[key] ?? -1) ? { ...b, [key]: pct } : b))
  }, [])

  const signIn = useCallback(() => fb?.signIn().catch((e) => {
    if (e?.code !== 'auth/popup-closed-by-user' && e?.code !== 'auth/cancelled-popup-request') {
      console.warn('[parle] sign-in failed:', e?.code)
      setSync('error')
    }
  }), [fb])
  const signOut = useCallback(() => fb?.signOutUser(), [fb])

  return { best, record, user, sync, canSignIn: !!fb, signIn, signOut }
}
