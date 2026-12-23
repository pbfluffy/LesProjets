/**
 * useTripsStore — Trip mode for Bill Splitter (#128)
 *
 * Shape:
 *   Trip: { id, name, members, currency, createdAt, billIds: string[], paidBy: { [billId]: memberName } }
 */
import { useState, useCallback, useEffect, useRef } from 'react'
import { v4 as uuid } from 'uuid'
import {
  auth, db,
  onAuthStateChanged, doc, serverTimestamp,
} from '../firebase.js'
import { calcSplit } from '../billMath'
import { makeListSaver, onServerSnapshot } from '../cloudList.js'
import { fingerprint, makeBase, mergeLists, readBase, writeBase } from '../syncMerge.js'

const TRIPS_KEY = 'bill_trips_v1'

// Derive members from a list of bill entries (union of all members/people across bills)
function deriveMembersFromEntries(billIds, entries) {
  const set = new Set()
  billIds.forEach(id => {
    const entry = entries.find(e => e.id === id)
    if (!entry) return
    ;(entry.state?.members ?? []).forEach(m => set.add(m))
    ;(entry.state?.people ?? []).forEach(m => set.add(m))
  })
  return [...set]
}
const TRIPS_TS_KEY = 'bill_trips_ts_v1'
const MAX_TRIPS = 50

function readAll() {
  try {
    const raw = localStorage.getItem(TRIPS_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch { return [] }
}

function writeAll(trips) {
  try {
    localStorage.setItem(TRIPS_KEY, JSON.stringify(trips.slice(0, MAX_TRIPS)))
  } catch {}
}

const BASE_KEY = 'bill_trips_base_v1'
const readTs = () => { try { return Number(JSON.parse(localStorage.getItem(TRIPS_TS_KEY) || '0')) || 0 } catch { return 0 } }
const writeTs = (ts) => { try { localStorage.setItem(TRIPS_TS_KEY, JSON.stringify(ts)) } catch {} }

// Both devices' trips, combined (syncMerge.js). When both changed the same trip, the later edit wins.
function mergeTrips(local, remote, uid, data) {
  const base = readBase(BASE_KEY)
  const own = base?.uid === uid
  // Trips synced with another account and untouched since are safe there; don't mix them into this one.
  const mine = base && !own ? mergeLists({ local, remote: [], base, preferLocal: () => true, time: () => 0 }) : local
  return mergeLists({
    local: mine, remote,
    base: own ? base : null,
    preferLocal: () => readTs() > (data.tripsLastEdit || 0),
    time: (t) => t.createdAt || 0,
  }).slice(0, MAX_TRIPS)
}
const saveTrips = makeListSaver('trips', BASE_KEY, mergeTrips)

// Recompute bill result from saved state (result is never persisted in snapshots)
export function calcBillResult(entry) {
  if (!entry?.state) return { grandTotal: 0, totals: {} }
  const s = entry.state

  if (entry.tab === 'sushi') {
    // Sushiro: accumulate subtotal first, multiply once (mirrors BillHistory entryTotal)
    const PLATE_PRICES = { white:30, red:40, silver:60, gold:80, black:100 }
    const people = Array.isArray(s.people) ? s.people : []
    const plates = s.plates || {}
    const snacks = s.snacks || {}
    // Per-person raw subtotals (before SC/VAT)
    const rawShares = {}
    let subtotal = 0
    people.forEach(p => {
      let amt = 0
      const pp = plates[p] || {}
      Object.entries(pp).forEach(([id, count]) => { amt += (count || 0) * (PLATE_PRICES[id] || 0) })
      ;(snacks[p] || []).forEach(snack => { amt += Number(snack.price) || 0 })
      rawShares[p] = amt
      subtotal += amt
    })
    let mul = 1
    if (s.serviceChargeEnabled) mul *= 1.1
    if (s.vatEnabled) mul *= 1.07
    const grand = subtotal * mul
    const round2 = (x) => Math.round((x + Number.EPSILON) * 100) / 100
    // Distribute grand total proportionally — owner absorbs rounding remainder
    const totals = {}
    if (people.length > 0) {
      const owner = people[0]
      let othersSum = 0
      people.forEach(p => {
        if (p === owner) return
        const r = round2(subtotal > 0 ? (rawShares[p] / subtotal) * grand : 0)
        totals[p] = r
        othersSum += r
      })
      totals[owner] = round2(round2(grand) - othersSum)
    }
    const currency = s.currency || 'THB' // Sushiro is always baht
    return { grandTotal: round2(grand), totals, currency }
  }

  // Split bill — same calculation as the bill itself, so discounts and the
  // chosen bill owner are honoured and the trip never disagrees with the bill.
  const { grandTotal, totals } = calcSplit(s)
  // No currency = saved before currency tracking, when every bill was THB.
  // Defaulting here keeps the trip summary, the conversion and the settle-up
  // in TripsTab agreeing (they used to fall back to three different currencies).
  return { grandTotal, totals, currency: s.currency || 'THB' }
}

// Who pays whom on a trip: everyone pays the person who paid each bill they
// were part of (their share of that bill), then what two people owe each
// other is netted into one transfer. Pooling the whole trip into net
// balances instead (fewer transfers) had people paying someone for a bill
// they weren't on — e.g. a songthaew rider who never took the taxi being
// told to pay the taxi's payer.
//   bills:   [{ payer, totals: { member: share } }] — all in one currency
//   members: trip member order, for a stable list (grouped by who receives)
export function pairwiseSettlements(bills, members = []) {
  const owe = new Map() // "from\u0000to" -> amount
  for (const b of bills) {
    if (!b.payer) continue
    for (const [m, v] of Object.entries(b.totals || {})) {
      const amount = Number(v) || 0
      if (m === b.payer || amount <= 0) continue
      const k = m + '\u0000' + b.payer
      owe.set(k, (owe.get(k) || 0) + amount)
    }
  }
  const out = []
  const done = new Set()
  for (const [k, v] of owe) {
    if (done.has(k)) continue
    const [a, b] = k.split('\u0000')
    const back = b + '\u0000' + a
    done.add(k); done.add(back)
    const net = v - (owe.get(back) || 0)
    if (net > 0.005) out.push({ from: a, to: b, amount: net })
    else if (net < -0.005) out.push({ from: b, to: a, amount: -net })
  }
  const pos = (m) => { const i = members.indexOf(m); return i < 0 ? members.length : i }
  return out.sort((x, y) => pos(x.to) - pos(y.to) || pos(x.from) - pos(y.from))
}

export function useTripsStore() {
  const [trips, setTrips] = useState(() => readAll())

  const uidRef = useRef(null)
  const merged = useRef(false) // whether the cloud's trips were read since sign-in

  // Cross-tab sync
  useEffect(() => {
    const onStorage = (e) => { if (e.key === TRIPS_KEY) setTrips(readAll()) }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  // Cloud sync — pull on auth/snapshot, push on every mutation
  useEffect(() => {
    let unsub = null
    const unsubAuth = onAuthStateChanged(auth, (user) => {
      if (unsub) { unsub(); unsub = null }
      uidRef.current = user?.uid ?? null
      if (!user) return
      merged.current = false
      unsub = onServerSnapshot(doc(db, 'userBills', user.uid), (snap) => {
        const data = snap.exists() ? snap.data() : {}
        const local = readAll()
        // No trips field at all doesn't mean "all deleted": older versions of the app wiped it.
        const remote = Array.isArray(data.trips) ? data.trips : null
        const base = readBase(BASE_KEY)
        const otherAccount = base && base.uid !== user.uid
        const next = remote || otherAccount ? mergeTrips(local, remote ?? [], user.uid, data) : local
        if (remote) writeBase(BASE_KEY, makeBase(user.uid, remote))
        merged.current = true
        if (fingerprint(next) !== fingerprint(local)) { writeAll(next); setTrips(next) }
        if (fingerprint(next) !== fingerprint(remote ?? [])) pushToCloudRef.current(next)
      }, (e) => console.warn('[tripsSync] read failed:', e?.code))
    })
    return () => { unsubAuth(); if (unsub) unsub() }
  }, [])

  const pushToCloudRef = useRef(null)
  pushToCloudRef.current = (next) => {
    const uid = uidRef.current
    // Before the cloud's list was read there is nothing to do: reading it merges this device's edits in.
    if (!uid || !merged.current) return
    saveTrips(doc(db, 'userBills', uid), next, { tripsLastEdit: readTs() || Date.now(), lastModified: serverTimestamp() })
      .catch(e => console.warn('[tripsSync] push failed:', e?.code, e?.message))
  }
  const pushToCloud = useCallback((next) => { writeTs(Date.now()); pushToCloudRef.current(next) }, [])

  const createTrip = useCallback((name, members = [], currency = 'THB') => {
    const trip = { id: uuid(), name: name.trim().slice(0, 60), members, currency, createdAt: Date.now(), billIds: [], paidBy: {} }
    let _next
    setTrips(prev => { _next = [trip, ...prev]; writeAll(_next); pushToCloud(_next); return _next })
    return trip
  }, [])

  const updateTrip = useCallback((id, patch) => {
    let _next
    setTrips(prev => { _next = prev.map(t => t.id === id ? { ...t, ...patch } : t); writeAll(_next); pushToCloud(_next); return _next })
  }, [])

  const deleteTrip = useCallback((id) => {
    let _next
    setTrips(prev => { _next = prev.filter(t => t.id !== id); writeAll(_next); pushToCloud(_next); return _next })
  }, [])

  const addBillToTrip = useCallback((tripId, billId, entries = []) => {
    let _next
    setTrips(prev => {
      _next = prev.map(t => {
        if (t.id !== tripId || t.billIds.includes(billId)) return t
        const newBillIds = [...t.billIds, billId]
        const members = deriveMembersFromEntries(newBillIds, entries)
        return { ...t, billIds: newBillIds, members: members.length > 0 ? members : t.members }
      })
      writeAll(_next); pushToCloud(_next); return _next
    })
  }, [])

  const removeBillFromTrip = useCallback((tripId, billId, entries = []) => {
    let _next
    setTrips(prev => {
      _next = prev.map(t => {
        if (t.id !== tripId) return t
        const pb = { ...(t.paidBy || {}) }; delete pb[billId]
        const newBillIds = t.billIds.filter(b => b !== billId)
        const members = deriveMembersFromEntries(newBillIds, entries)
        return { ...t, billIds: newBillIds, paidBy: pb, members }
      })
      writeAll(_next); pushToCloud(_next); return _next
    })
  }, [])

  const setBillPayer = useCallback((tripId, billId, payer) => {
    let _next
    setTrips(prev => { _next = prev.map(t => t.id !== tripId ? t : { ...t, paidBy: { ...(t.paidBy||{}), [billId]: payer } }); writeAll(_next); pushToCloud(_next); return _next })
  }, [])

  // Call after a bill is saved/updated to recompute members for all trips containing that bill
  // Pass updatedEntry = { id, state } so we can use fresh member data without waiting for entries re-render
  const syncTripMembers = useCallback((billId, entries = [], updatedEntry = null) => {
    let _next
    setTrips(prev => {
      const needsUpdate = prev.some(t => t.billIds.includes(billId))
      if (!needsUpdate) return prev
      // Merge updatedEntry into entries for fresh data
      const freshEntries = updatedEntry
        ? entries.map(e => e.id === updatedEntry.id ? { ...e, state: updatedEntry.state } : e)
        : entries
      _next = prev.map(t => {
        if (!t.billIds.includes(billId)) return t
        const members = deriveMembersFromEntries(t.billIds, freshEntries)
        return members.length > 0 ? { ...t, members } : t
      })
      writeAll(_next); pushToCloud(_next); return _next
    })
  }, [])

  // Recompute members for ALL trips from current entries — only writes if something changed
  const recomputeAllTripMembers = useCallback((entries = []) => {
    setTrips(prev => {
      let changed = false
      const next = prev.map(t => {
        if (!t.billIds?.length) return t
        const members = deriveMembersFromEntries(t.billIds, entries)
        if (members.length === 0) return t
        const same = members.length === (t.members?.length ?? 0) &&
          members.every((m, i) => m === (t.members?.[i]))
        if (same) return t
        changed = true
        return { ...t, members }
      })
      if (!changed) return prev // no re-render, no Firestore write
      writeAll(next); pushToCloud(next); return next
    })
  }, [])

  const reorderBills = useCallback((tripId, fromIdx, toIdx) => {
    let _next
    setTrips(prev => { _next = prev.map(t => { if (t.id !== tripId) return t; const ids = [...t.billIds]; const [m] = ids.splice(fromIdx,1); ids.splice(toIdx,0,m); return { ...t, billIds: ids } }); writeAll(_next); pushToCloud(_next); return _next })
  }, [])

  const getTrip = useCallback((id) => trips.find(t => t.id === id) ?? null, [trips])

  const tripSummary = useCallback((tripId, entries) => {
    const trip = trips.find(t => t.id === tripId)
    if (!trip) return null

    // --- Grand total: sum all bill totals regardless of member matching ---
    let grandTotal = 0
    const owed = Object.fromEntries(trip.members.map(m => [m, 0]))
    const paid = Object.fromEntries(trip.members.map(m => [m, 0]))

    const billCurrencies = new Set()
    trip.billIds.forEach(billId => {
      const entry = entries.find(e => e.id === billId)
      if (!entry) return
      const { grandTotal: billTotal, totals, currency: billCurrency } = calcBillResult(entry)
      billCurrencies.add(billCurrency) // always set — see calcBillResult
      grandTotal += billTotal

      // Accumulate per-member owed amounts
      Object.entries(totals).forEach(([m, v]) => {
        if (owed[m] !== undefined) owed[m] += (Number(v) || 0)
      })

      // Accumulate payer: who fronted this bill's total
      const payer = (trip.paidBy || {})[billId]
      if (payer && paid[payer] !== undefined) {
        paid[payer] += billTotal
      }
    })
    // Determine effective display currency
    const uniqueCurrencies = [...billCurrencies]
    const mixedCurrencies = uniqueCurrencies.length > 1
    // For mixed: use the dominant non-THB currency (for toggle rate fetch)
    // For single: use that currency directly
    const nonTHB = uniqueCurrencies.filter(c => c !== 'THB')
    const effectiveCurrency = uniqueCurrencies.length === 1
      ? uniqueCurrencies[0]
      : nonTHB.length > 0 ? nonTHB[0] : trip.currency

    // --- Settlement ---
    const hasPayers = trip.billIds.some(billId => !!(trip.paidBy || {})[billId])
    let settlements = []

    // owed/paid above are raw sums across whatever currencies each bill was
    // actually in — meaningful for a single-currency trip, meaningless for a
    // mixed one (adding THB to JPY is not a number anyone can use). Callers
    // that have fetched conversion rates recompute settlements themselves
    // from converted amounts (see TripsTab's convSettlements); this raw
    // version is only ever correct to hand out when mixedCurrencies is false.
    if (hasPayers && !mixedCurrencies) {
      const bills = trip.billIds.map(billId => {
        const entry = entries.find(e => e.id === billId)
        return entry ? { payer: (trip.paidBy || {})[billId], totals: calcBillResult(entry).totals } : null
      }).filter(Boolean)
      settlements = pairwiseSettlements(bills, trip.members)
    }

    // hasData: false when all bill entries are missing from history (trips still reference deleted bills)
    const hasData = trip.billIds.length > 0 && trip.billIds.some(id => entries.find(e => e.id === id))
    return { owed, paid, grandTotal, currency: effectiveCurrency, mixedCurrencies, settlements, hasPayers, hasData }
  }, [trips])

  return {
    trips,
    createTrip,
    updateTrip,
    deleteTrip,
    addBillToTrip,
    syncTripMembers,
    recomputeAllTripMembers,
    removeBillFromTrip,
    setBillPayer,
    reorderBills,
    getTrip,
    tripSummary,
  }
}
