import {
  auth, db,
  onAuthStateChanged, doc, serverTimestamp,
} from '../firebase.js'
import { useCloudSyncCore } from '../../../shared/useCloudSyncCore.js'
import { makeListSaver, onServerSnapshot } from '../cloudList.js'
import { fingerprint, makeBase, mergeLists, readBase, writeBase } from '../syncMerge.js'

// #75 — thin wrapper over the shared cloud-sync core.
// Bill Splitter saved bills live in /userBills/<uid>, stored under `history`.
const COLL = 'userBills'

function localHasData(entries) {
  return Array.isArray(entries) && entries.length > 0
}

const BASE_KEY = 'bill_sync_base_v1'
const BILL_CAP = 100 // useBillHistory's MAX_ENTRIES and the userBills rule

function mergeBills(local, remote, uid) {
  const base = readBase(BASE_KEY)
  // These bills were synced with another account: only the user knows whether they belong in this one.
  if (base && base.uid !== uid && localHasData(local)) return null
  return mergeLists({
    local, remote,
    base: base?.uid === uid ? base : null,
    preferLocal: (l, r) => (l.savedAt || 0) > (r.savedAt || 0),
    time: (e) => e.savedAt || 0,
  }).slice(0, BILL_CAP)
}

// Merges only our own field: a plain write replaced the whole doc, so every saved bill wiped the trips
// (useTripsStore), which live in the same one.
const saveBills = makeListSaver('history', BASE_KEY, mergeBills)
const setBills = (ref, { history, ...fields }) => saveBills(ref, history, fields)

const billsFp = (entries) => fingerprint(entries || [])

export function useCloudSync({ entries, replaceEntries }) {
  const r = useCloudSyncCore({
    auth, db, onAuthStateChanged, doc, setDoc: setBills, serverTimestamp, onSnapshot: onServerSnapshot,
    collection: COLL,
    logPrefix: '[billSync]',
    localData: entries,
    applyRemote: replaceEntries,
    hasData: localHasData,
    serialize: (e) => ({ history: e, lastEdit: Date.now() }),
    readRemote: (snap) => (snap.exists() && Array.isArray(snap.data().history) ? snap.data().history : null),
    stashPending: (snap) => (snap.data().history || []),
    applyPending: (p) => { replaceEntries(p); return p },
    conflictFp: billsFp,
    echoFp: billsFp,
    mergeRemote: mergeBills,
    onSynced: (bills, uid) => writeBase(BASE_KEY, makeBase(uid, bills)),
    syncingOnChange: false,
  })
  return {
    user: r.user,
    syncStatus: r.syncStatus,
    lastSyncedAt: r.lastSyncedAt,
    pendingServerEntries: r.pendingServer,
    confirmCloudWins: r.confirmCloudWins,
    confirmLocalWins: r.confirmLocalWins,
  }
}
