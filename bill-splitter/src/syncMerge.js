// Combines the list on this device with the one in the cloud (saved bills, trips), instead of letting one
// side replace the other: that used to lose bills and trips whenever two devices had both changed something.
//
// `base` is what both sides last agreed on: { uid, items: { id: hash } }, kept per device in localStorage.
// It tells the two look-alike cases apart: an item only on this device is NEW when the base doesn't know it,
// and DELETED ELSEWHERE when it does. Without a base (first run, storage cleared) everything is kept: a deleted
// item may come back once, but nothing is lost.

function canonical(v) {
  if (v === null || typeof v !== 'object') return v
  if (Array.isArray(v)) return v.map(canonical)
  return Object.fromEntries(Object.keys(v).sort().map(k => [k, canonical(v[k])]))
}
export const fingerprint = (v) => JSON.stringify(canonical(v ?? null))

// Short hash, so the base stays small in the localStorage every app here shares.
function hash(v) {
  const s = fingerprint(v)
  let a = 0xdeadbeef, b = 0x41c6ce57
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i)
    a = Math.imul(a ^ c, 2654435761)
    b = Math.imul(b ^ c, 1597334677)
  }
  return (a >>> 0).toString(36) + (b >>> 0).toString(36)
}

export const makeBase = (uid, list) => ({ uid, items: Object.fromEntries(list.map(x => [x.id, hash(x)])) })

// After saving `sent`, the cloud holds `saved`: agree on the items we sent. Others that were merged in are not on
// this device until they are read back, so they must not count as known yet.
export function extendBase(base, uid, sent, saved) {
  const mine = new Set(sent.map(x => x.id))
  const known = base?.uid === uid ? base.items : {}
  return { uid, items: { ...known, ...makeBase(uid, saved.filter(x => mine.has(x.id))).items } }
}

export function readBase(key) {
  try {
    const b = JSON.parse(localStorage.getItem(key) || 'null')
    return b?.uid && b.items ? b : null
  } catch { return null }
}
export function writeBase(key, base) {
  try { localStorage.setItem(key, JSON.stringify(base)) } catch {
    // An out-of-date base could read a new item as deleted; no base at all is safe.
    try { localStorage.removeItem(key) } catch { /* ignore */ }
  }
}

/**
 * @param local, remote  lists of { id, ... }
 * @param base           makeBase() of the last agreed list, or null
 * @param preferLocal    (localItem, remoteItem) => boolean, when both sides changed the same item
 * @param time           (item) => ms, to place items that are only on this device (newest first)
 */
export function mergeLists({ local, remote, base, preferLocal, time }) {
  const known = base?.items ?? {}
  const changed = (x) => known[x.id] !== hash(x) // since the last agreement (or never agreed on)
  const mine = new Map(local.map(x => [x.id, x]))
  const theirs = new Set(remote.map(x => x.id))

  const out = []
  for (const r of remote) {
    const l = mine.get(r.id)
    if (!l) {
      if (changed(r)) out.push(r) // new there, or edited there after being deleted here; else: deleted here
    } else if (!changed(l)) out.push(r)
    else if (!changed(r)) out.push(l)
    else out.push(fingerprint(l) !== fingerprint(r) && preferLocal(l, r) ? l : r)
  }
  const extra = local.filter(l => !theirs.has(l.id) && changed(l)) // unchanged ones were deleted elsewhere
  return extra.length ? [...extra, ...out].sort((a, b) => time(b) - time(a)) : out
}
