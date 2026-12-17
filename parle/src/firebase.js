// Firebase Auth + Firestore from the gstatic CDN, same project (pumgoda) and
// config as every other app on the site. Auth persistence is per-origin, so a
// user signed in on any app at pumbafluffycorgi.com is already signed in here.
// authDomain uses the custom subdomain so iOS Safari's storage partitioning
// doesn't break sign-in.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/12.13.0/firebase-app.js'
import {
  getAuth,
  onAuthStateChanged,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
} from 'https://www.gstatic.com/firebasejs/12.13.0/firebase-auth.js'
import {
  getFirestore,
  doc,
  setDoc,
  serverTimestamp,
  onSnapshot,
} from 'https://www.gstatic.com/firebasejs/12.13.0/firebase-firestore.js'

const firebaseConfig = {
  apiKey: 'AIzaSyCDciJLEz3jOkMSVMOUjEN6_jPkSdKpU_c',
  authDomain: 'auth.pumbafluffycorgi.com',
  databaseURL: 'https://pumgoda-default-rtdb.asia-southeast1.firebasedatabase.app',
  projectId: 'pumgoda',
  storageBucket: 'pumgoda.firebasestorage.app',
  messagingSenderId: '675478948836',
  appId: '1:675478948836:web:3ad94d736b6a677d8495f1',
}

const app = initializeApp(firebaseConfig)
export const auth = getAuth(app)
export const db = getFirestore(app)
export { onAuthStateChanged, doc, setDoc, onSnapshot }

export function signIn() {
  return signInWithPopup(auth, new GoogleAuthProvider())
}
export function signOutUser() {
  return signOut(auth)
}

// Save name / email to userProfiles so the admin console shows who the user
// is (same as bill-splitter). '' rather than null: the rule requires strings.
onAuthStateChanged(auth, (user) => {
  if (!user) return
  setDoc(doc(db, 'userProfiles', user.uid), {
    name: user.displayName || '',
    email: user.email || '',
    photoURL: user.photoURL || null,
    lastSeen: serverTimestamp(),
    lastApp: 'Parle!',
  }, { merge: true }).catch((e) => console.warn('[profile] write failed:', e?.code))
})
