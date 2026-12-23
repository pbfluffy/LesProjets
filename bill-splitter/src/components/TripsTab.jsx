/**
 * TripsTab — Trip mode UI (#128)
 *
 * Views:
 *   'list'   — all trips
 *   'detail' — single trip (bills + summary + settlement)
 *   'new'    — create trip form
 *   'edit'   — edit trip name/members/currency
 */
import { useState, useRef, useEffect } from 'react'
import { useLang } from '../LangContext'
import { useTripsStore, calcBillResult, pairwiseSettlements } from '../hooks/useTripsStore'
import Avatar from './Avatar'
import styles from './TripsTab.module.css'
import { compressImage, receiptCharges, scanReceipt, localizeError, getScanCount, bumpScanCount, resetScanCount, SCAN_CAP, CURRENCY_FLAGS } from './receiptScanUtils'
import { ShareIcon } from './icons'
import { buildShareUrl, createShortLink, shareLink } from '../share'
import { normaliseCurrency } from '../currencies'
import { shareToLine, isInLine } from '../liff.js'
import PayTargetDetails from './PayTargetDetails'
import PayTargetInput from './PayTargetInput'
import { isValidPayTarget, parseBankTarget } from '../promptpay'
import { getThbRates } from '../fx.js'
import { money } from '../money'
import { photoSrc, savePhoto } from '../receiptPhotos'
import { ReceiptThumb } from './ReceiptPhotos'

function fmtDate(ts) {
  if (!ts) return ''
  return new Date(ts).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
}

function fmtAmount(n, currency = 'THB') {
  const sym = { THB:'฿', KRW:'₩', JPY:'¥', USD:'$', EUR:'€', SGD:'S$', HKD:'HK$', GBP:'£', AUD:'A$', CNY:'¥' }[currency] ?? currency
  const decimals = (currency === 'KRW' || currency === 'JPY') ? 0 : 2
  return `${sym}${money(n, decimals)}`
}

// ── Trip form (new + edit) ──────────────────────────────────────────────────
function TripForm({ initial, onSave, onCancel, title }) {
  const { t } = useLang()
  const [name, setName] = useState(initial?.name ?? '')

  return (
    <div className={styles.form} data-update-hold>
      <h2 className={styles.formTitle}>{title}</h2>
      <label className={styles.label}>{t.tripName ?? 'Trip name'}</label>
      <input
        className={styles.input}
        value={name}
        onChange={e => setName(e.target.value)}
        onKeyDown={e => e.key === 'Enter' && name.trim() && onSave(name)}
        placeholder={t.tripNamePlaceholder ?? 'e.g. Korea June 2026'}
        maxLength={60}
        autoFocus
      />
      <div style={{ fontSize: 12, color: 'var(--color-text-muted)', marginTop: 6 }}>
        {t.tripMembersAutoHint}
      </div>
      <div className={styles.formActions}>
        <button className={styles.saveBtn} onClick={() => { if (name.trim()) onSave(name) }} disabled={!name.trim()}>
          {initial ? t.tripSave : t.tripCreate}
        </button>
        <button className={styles.cancelBtn} onClick={onCancel}>{t.receiptCancel}</button>
      </div>
    </div>
  )
}

// ── Settlement + summary section ────────────────────────────────────────────
function TripSummarySection({ trip, summary, rate, rates, rateLoading, missingRates = [], onConvertToggle,convOwed, convPaid, convSettlements, mixedConv, savedPayees = [] }) {
  const { t } = useLang()
  const [openQr, setOpenQr] = useState(null) // "from→to" whose QR is showing
  if (!summary) return null
  if (!trip.billIds.length) return null
  if (!summary.hasData) return (
    <div className={styles.summarySection}>
      <div style={{ fontSize: 13, color: 'var(--color-text-muted)', textAlign: 'center', padding: '8px 0' }}>
        {t.tripSummaryNoData ?? 'Bill data unavailable — bills were deleted from history'}
      </div>
    </div>
  )

  const hasOwedData = trip.members.some(m => (summary.owed[m] ?? 0) > 0)
  const isTHB = summary.currency === 'THB'
  const orig = (n) => fmtAmount(n, summary.currency)

  // convOwed/convSettlements/mixedConv passed down from TripDetail (already
  // computed there) so share buttons and TripSummarySection use the same values
  const _converted = (rates && !isTHB) || (rate && !isTHB)
  // summary.settlements is already [] for a mixed-currency trip (see
  // tripSummary in useTripsStore.js — it never sums raw cross-currency
  // numbers). unresolvedMixed distinguishes THAT "can't tell yet, no rates
  // loaded" empty state from a genuine "0 transfers, already settled" one,
  // which must not render as either an empty list or a false "All settled."
  const unresolvedMixed = summary.mixedCurrencies && !_converted
  const displaySettlements = _converted ? convSettlements : summary.settlements
  const displayCurrency = _converted ? 'THB' : summary.currency
  const currencyFlag = CURRENCY_FLAGS[summary.currency] ?? ''
  const currencyLabel = summary.mixedCurrencies
    ? (t.tripMixedCurrencies ?? 'Mixed currencies')
    : `${currencyFlag ? `${currencyFlag} ` : ''}${summary.currency}`

  return (
    <div className={styles.summarySection}>
      <div className={styles.summaryHeader}>
        <div className={styles.summaryTitle} style={{ margin: 0 }}>{t.tripSummaryTitle ?? 'Summary'}</div>
        {!isTHB && (
          <div className={styles.currencyStatus}>
            <div className={styles.currencyStatusText}>
              <span>{t.currencyOriginal}: {summary.mixedCurrencies ? t.currencyMixed : summary.currency}</span>
              <strong>{currencyLabel}</strong>
              <span>{t.currencyDisplay}: {_converted ? 'THB' : summary.currency}</span>
              {rate && <span>1 {summary.currency} = ฿{rate.toFixed(4)}</span>}
              {rates && !rate && <span>{t.tripRatesLoaded}</span>}
            </div>
            <button
              onClick={onConvertToggle}
              className={`${styles.currencyToggle} ${_converted ? styles.currencyToggleOn : ''}`}
            >
              {rateLoading ? '…' : _converted ? 'THB' : (t.tripConvertBtn ?? 'Convert to ฿')}
            </button>
          </div>
        )}
      </div>

      {/* For mixed-currency trips without rates: raw summary.owed is meaningless (adds different currencies).
           Rates auto-load on open (see the effect above), so !rates here means either
           that brief loading window, a failed fetch, or the user tapped back to
           "original" — the wording below has to hold for all three, not assert a
           failure that may not have happened. */}
      {missingRates.length > 0 && !rateLoading && (
        <div style={{ fontSize: 12, color: 'var(--color-amber)', marginBottom: 8 }}>
          {(t.tripConvertMissing ?? 'No exchange rate for {codes} right now — showing original currencies').replace('{codes}', missingRates.join(', '))}
        </div>
      )}
      {summary.mixedCurrencies && !rates
        ? (missingRates.length > 0 && !rateLoading) ? null : (
            <div style={{ fontSize: 12, color: 'var(--color-text-muted)', marginBottom: 8 }}>
              {rateLoading
                ? (t.tripConvertLoading ?? 'Loading exchange rates…')
                : (t.tripConvertHint ?? 'Showing original currencies — tap "Convert to ฿" for totals')}
            </div>
          )
        : hasOwedData
          ? trip.members.filter(m => (summary.owed[m] ?? 0) > 0 || (summary.paid?.[m] ?? 0) > 0).map(m => (
              <div key={m} className={styles.summaryRow}>
                <span className={styles.summaryName}>
                  <Avatar name={m} size={20} />
                  <span className={styles.summaryNameText}>
                    {m}
                    {(summary.paid?.[m] ?? 0) > 0 && (
                      <span className={styles.summaryPaid}>
                        {t.tripPaidLabel ?? 'paid'} {rates && !isTHB ? fmtAmount(convPaid?.[m] ?? 0, 'THB') : orig(summary.paid[m])}
                      </span>
                    )}
                  </span>
                </span>
                <span className={styles.summaryAmt}>
                  {rates && !isTHB
                    ? <><span>฿{(convOwed[m] ?? 0).toLocaleString()}</span>{!summary.mixedCurrencies && <span style={{ fontSize: 11, color: 'var(--color-text-muted)', marginLeft: 4 }}>{orig(summary.owed[m] ?? 0)}</span>}</>
                    : orig(summary.owed[m] ?? 0)
                  }
                </span>
              </div>
            ))
          : (
              <div style={{ fontSize: 12, color: 'var(--color-text-muted)', marginBottom: 8 }}>
                {t.tripSummaryAddHint ?? 'Open each bill and tap Save to record per-person amounts'}
              </div>
            )
      }

      <div className={styles.summaryTotal}>
        <span>{t.tripSummaryTotal ?? 'Total'}</span>
        <span>
          {rates && !isTHB
            ? <><span>฿{Object.values(convOwed).reduce((a,v)=>a+(v||0),0).toLocaleString()}</span>{!summary.mixedCurrencies && <span style={{ fontSize: 13, fontWeight: 400, color: 'var(--color-text-muted)', marginLeft: 6 }}>{orig(summary.grandTotal)}</span>}</>
            : summary.mixedCurrencies ? <span style={{ color: 'var(--color-text-muted)', fontSize: 12 }}>—</span> : orig(summary.grandTotal)
          }
        </span>
      </div>

      {summary.hasPayers && !unresolvedMixed && displaySettlements.length > 0 && (
        <>
          <div className={styles.summaryTitle} style={{ marginTop: 14 }}>{t.tripSummaryTransfers ?? 'Who pays whom'}</div>
          {/* One card per person who receives money, listing who pays them
              what. A payer's row opens a QR / transfer card for that exact
              amount — one at a time, instead of a QR on every transfer. */}
          {(() => {
            const groups = []
            displaySettlements.forEach(s => {
              let g = groups.find(x => x.to === s.to)
              if (!g) { g = { to: s.to, rows: [], total: 0 }; groups.push(g) }
              g.rows.push(s); g.total += s.amount
            })
            return groups.map(g => {
              const tripPP = trip.memberPromptPay?.[g.to]
              const savedPP = savedPayees.find(p => p.name === g.to && p.promptPay)?.promptPay
              const target = tripPP || savedPP
              const canPay = !!target && displayCurrency === 'THB' && isValidPayTarget(target)
              return (
                <div key={g.to} className={styles.paymentCard}>
                  <div className={styles.receiveHead}>
                    <Avatar name={g.to} size={22} />
                    <span className={styles.receiveName}><strong>{g.to}</strong> {t.tripReceives ?? 'receives'}</span>
                    <span className={styles.paymentAmount}>{fmtAmount(g.total, displayCurrency)}</span>
                  </div>
                  {g.rows.map(s => {
                    const key = s.from + '→' + s.to
                    const qrOk = canPay && s.amount >= 1
                    return (
                      <div key={key}>
                        <button
                          type="button"
                          className={styles.payRow}
                          onClick={() => qrOk && setOpenQr(openQr === key ? null : key)}
                          aria-expanded={qrOk ? openQr === key : undefined}
                          style={qrOk ? undefined : { cursor: 'default' }}
                        >
                          <Avatar name={s.from} size={18} />
                          <span className={styles.payRowName}>{s.from}</span>
                          <span className={styles.payRowAmt}>{fmtAmount(s.amount, displayCurrency)}</span>
                          {qrOk && <span className={styles.payRowQr} data-snapshot-hide>{openQr === key ? '▾' : (t.tripShowQr ?? 'QR')}</span>}
                        </button>
                        {qrOk && openQr === key && (
                          <div className={styles.payRowDetails} data-snapshot-hide>
                            <PayTargetDetails target={target} amount={s.amount} qrAmount={Math.round(s.amount)} size={150} name={g.to} reference={trip.name} />
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              )
            })
          })()}
        </>
      )}

      {summary.hasPayers && !unresolvedMixed && displaySettlements.length === 0 && (
        <div style={{ fontSize: 12, color: 'var(--color-text-muted)', marginTop: 10, textAlign: 'center' }}>
          {t.tripSummaryAllSettled ?? 'All settled'}
        </div>
      )}

      {!summary.hasPayers && (
        <div style={{ fontSize: 12, color: 'var(--color-text-muted)', marginTop: 10 }}>
          {t.tripSummaryNoPayers ?? 'Select who paid each bill to calculate transfers'}
        </div>
      )}
    </div>
  )
}


// ── Inline receipt scanner for trip tab ────────────────────────────────────
function TripReceiptScanner({ trip, onSaveBill, onAddBillToTrip }) {
  const { t } = useLang()
  const fileRef = useRef(null)
  const savingRef = useRef(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [capReached, setCapReached] = useState(false)
  const [preview, setPreview] = useState(null) // { photo, items, billName, currency, vat, scRate, discounts }

  async function onFile(e) {
    const f = e.target.files?.[0]
    if (!f) return
    if (getScanCount() >= SCAN_CAP) { setError(t.receiptCapReached ?? 'Scan limit reached'); setCapReached(true); return }
    setLoading(true); setError(null); setCapReached(false)
    try {
      const base64 = await compressImage(f)
      const r = await scanReceipt(base64)
      if (r.error) throw new Error(r.error)
      bumpScanCount()
      const items = Array.isArray(r.items) ? r.items.filter(i => i.price > 0) : []
      setPreview({
        photo: base64,
        items,
        billName: r.merchantName || '',
        currency: normaliseCurrency(r.currency),
        ...receiptCharges(r),
      })
    } catch (err) {
      setError(localizeError(err.message, t))
    } finally {
      setLoading(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  async function handleConfirm() {
    if (!preview || savingRef.current) return
    savingRef.current = true // saving the photo takes a moment; a second tap must not add the bill twice
    const photoId = await savePhoto(preview.photo)
    savingRef.current = false
    const state = {
      billName: preview.billName,
      members: trip.members,
      foods: preview.items.map((item, i) => ({
        id: String(i),
        name: item.name || item.originalName || '',
        price: String(item.price),
        who: [...trip.members],
      })),
      vatEnabled: preview.vat,
      serviceChargeEnabled: preview.scRate !== null,
      serviceChargeRate: String(preview.scRate ?? 10),
      billDiscounts: preview.discounts.map((d, i) => ({ id: `d${i}`, amount: String(d.amount), label: d.label, who: null })),
      currency: preview.currency ?? 'THB',
      promptPay: '', bankInfo: '', notes: '', roundTotalEnabled: false,
      ...(photoId ? { receiptPhotos: [photoId] } : {}),
    }
    const entry = onSaveBill('split', state)
    if (entry && entry.ok === false) {
      // Storage full — nothing was saved, so don't add a bill the trip can't find.
      setError(t.saveFailed)
      return
    }
    if (entry) {
      // TripDetail's onAddBillToTrip supplies the bill-history entries itself;
      // members are auto-derived from bills in useTripsStore
      onAddBillToTrip(trip.id, entry.id)
    }
    setPreview(null)
  }

  return (
    <div style={{ marginTop: 8 }}>
      <input ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={onFile} />
      <button
        onClick={() => fileRef.current?.click()}
        disabled={loading}
        style={{
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
          width: '100%', padding: '10px 0', borderRadius: 10,
          border: '1.5px dashed var(--color-border)',
          background: 'none', color: loading ? 'var(--color-text-muted)' : 'var(--color-text)',
          fontSize: 13, fontFamily: 'var(--font-body)', cursor: loading ? 'default' : 'pointer',
        }}
      >
        <span>{loading ? (t.receiptScanning ?? 'Scanning…') : (t.tripScanNew)}</span>
      </button>
      {error && (
        <div style={{ fontSize: 12, color: 'var(--color-error,#c00)', marginTop: 6, padding: '0 4px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <span>{error}</span>
          {capReached && (
            <button
              type="button"
              onClick={() => { resetScanCount(); setCapReached(false); setError(null) }}
              style={{ flex: '0 0 auto', minHeight: 32, padding: '4px 14px', border: '0.5px solid currentColor', borderRadius: 999, background: 'none', color: 'inherit', fontSize: 12, fontWeight: 600 }}
            >
              {t.receiptCapReset}
            </button>
          )}
        </div>
      )}

      {/* Preview modal */}
      {preview && (
        <div role="dialog" aria-modal="true" style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)',
          zIndex: 1000, display: 'flex', alignItems: 'flex-end',
        }} onClick={e => { if (e.target === e.currentTarget) setPreview(null) }}>
          <div style={{
            background: 'var(--color-bg)', borderRadius: '16px 16px 0 0',
            padding: '20px 16px 32px', width: '100%', maxHeight: '80vh', overflowY: 'auto',
          }}>
            <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 12 }}>
              {preview.billName || (t.untitledBill ?? '(untitled)')}
              <span style={{ fontSize: 12, fontWeight: 400, marginLeft: 8, color: 'var(--color-text-muted)' }}>
                {CURRENCY_FLAGS[preview.currency] ?? ''} {preview.currency}
              </span>
            </div>
            <div style={{ marginBottom: 12 }}><ReceiptThumb src={photoSrc(preview.photo)} /></div>
            {preview.items.map((item, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, padding: '4px 0', borderBottom: '0.5px solid var(--color-border)' }}>
                <span>{item.name}{item.originalName && item.originalName !== item.name ? ` (${item.originalName})` : ''}</span>
                <span style={{ fontVariantNumeric: 'tabular-nums' }}>{Number(item.price).toLocaleString()}</span>
              </div>
            ))}
            {preview.items.length === 0 && <div style={{ fontSize: 13, color: 'var(--color-text-muted)', marginBottom: 12 }}>{t.noItemsDetected}</div>}
            <div style={{ marginTop: 12, fontSize: 12, color: 'var(--color-text-muted)' }}>
              {[
                preview.vat && `${t.vat} 7%`,
                preview.scRate !== null && `${t.serviceCharge} ${preview.scRate}%`,
                ...preview.discounts.map(d => `−${fmtAmount(d.amount, preview.currency ?? 'THB')}${d.label ? ` (${d.label})` : ''}`),
              ].filter(Boolean).join(' · ')}
              {trip.members.length > 0 && <div>{t.tripSplitBetween}: {trip.members.join(', ')}</div>}
            </div>
            <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
              <button onClick={() => setPreview(null)} style={{ flex: 1, padding: '10px', borderRadius: 8, border: '1px solid var(--color-border)', background: 'none', fontFamily: 'var(--font-body)', cursor: 'pointer', color: 'var(--color-text)' }}>
                {t.receiptCancel}
              </button>
              <button onClick={handleConfirm} style={{ flex: 2, padding: '10px', borderRadius: 8, border: 'none', background: 'var(--color-text)', color: 'var(--color-bg)', fontFamily: 'var(--font-body)', fontWeight: 600, cursor: 'pointer' }}>
                {t.tripScanAdd}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// ── Trip detail view ────────────────────────────────────────────────────────
function TripDetail({ trip, entries, tripSummary, onBack, onAddBill, onRemoveBill, onLoadBill, onEditTrip, onDeleteTrip, onSetPayer, onSaveBill, onAddBillToTrip, user, sharedSnapshot, readOnly = false, onUpdateTrip, savedPayees = [] }) {
  const { t, lang } = useLang()
  const tripBills = trip.billIds.map(id => entries.find(e => e.id === id) ?? { id, _missing: true })
  const paidBy = trip.paidBy || {}

  // Backfill members from bills when trip.members is empty (e.g. existing trips
  // created before member-merge was implemented)
  useEffect(() => {
    if (sharedSnapshot) return // read-only shared view
    const hasLocal = tripBills.some(e => !e._missing)
    if (!hasLocal) return // no local bills to derive from
    if (trip.members.length > 0) return // already has members
    const derived = [...new Set(tripBills.flatMap(entry => {
      if (entry._missing) return []
      return [
        ...(entry.state?.members ?? []),
        ...(entry.state?.people ?? []),
      ]
    }))]
    if (derived.length > 0) onUpdateTrip(trip.id, { members: derived })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trip.id, trip.members.length])
  const summary = tripSummary(trip.id, entries) ?? (sharedSnapshot ? { ...sharedSnapshot, hasData: true, mixedCurrencies: !!sharedSnapshot.mixedCurrencies } : null)
  const detailCurrency = summary?.currency ?? trip.currency
  const isTHB = detailCurrency === 'THB'
  const [fetchedRates, setRates] = useState(null) // null | { [currency]: thbRate }
  const [rateLoading, setRateLoading] = useState(false)
  // Only treat the trip as convertible when EVERY non-THB currency in it has
  // a rate. This used to fall back to a factor of 1 for a missing code, which
  // silently showed e.g. ₩10,000 as ฿10,000 and put that into settlements
  // and PromptPay QRs. A partial rate map now counts as "no rates": the trip
  // stays in its original currencies and the summary names what's missing.
  // (Bills with no currency field predate multi-currency and are THB.)
  const tripCurrencies = new Set([detailCurrency])
  tripBills.forEach(entry => {
    if (entry._missing) return
    const c = (entry._sharedBill ?? calcBillResult(entry)).currency
    if (c) tripCurrencies.add(c)
  })
  const missingRates = fetchedRates
    ? [...tripCurrencies].filter(c => c !== 'THB' && !(fetchedRates[c] > 0))
    : []
  const rates = fetchedRates && missingRates.length === 0 ? fetchedRates : null
  const rate = rates ? rates[detailCurrency] ?? null : null // backwards-compat for single-currency toggle label
  const captureRef = useRef(null)
  const [capturing, setCapturing] = useState(false)
  const [shareStatus, setShareStatus] = useState(null) // null | 'creating' | 'copied' | 'shared' | 'error'
  const [showPPSettings, setShowPPSettings] = useState(false)
  const [toast, setToast] = useState(null)
  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(null), 2500) }
  const fetchRates = async (force = false) => {
    setRateLoading(true)
    try {
      const map = await getThbRates({ force })
      if (map) setRates(map)
    } finally { setRateLoading(false) }
  }
  // Auto-load conversion rates as soon as a trip has any non-THB amount to
  // show, rather than making the user find and tap "Convert to ฿" first —
  // a mixed-currency trip's total is otherwise just a blank "—" until they
  // do. getThbRates() is cheap after the first call (cached per calendar
  // day), so this doesn't mean a network round-trip on every trip open.
  useEffect(() => {
    if (!isTHB && !fetchedRates && !rateLoading) fetchRates()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trip.id, isTHB])
  const handleConvertToggle = () => {
    if (rates) { setRates(null); return } // "show original" — re-tapping re-fetches (instant if same-day cached)
    // Rates came back without one of this trip's currencies: bypass the
    // same-day cache, since the cached map would be missing it too.
    if (!isTHB) fetchRates(missingRates.length > 0)
  }
  // A shared trip's "paid" is added up from its bills: the snapshot in older links could hold yen next to totals
  // already in baht.
  const sharedPaid = {}
  if (sharedSnapshot && trip.id === '__shared__') {
    tripBills.forEach(entry => {
      const payer = paidBy[entry.id]
      if (payer && entry._sharedBill) sharedPaid[payer] = (sharedPaid[payer] || 0) + (Number(entry._sharedBill.grandTotal) || 0)
    })
    if (summary) summary.paid = sharedPaid
  }
  const conv = (n) => rate !== null ? n * rate : n
  const dispCurrency = rate !== null ? 'THB' : detailCurrency

  // Compute mixed-currency conversion in TripDetail so both share buttons
  // and TripSummarySection can use the same values
  const getMixedConvOwed = () => {
    if (!rates || !summary?.mixedCurrencies) return null
    const o = Object.fromEntries(trip.members.map(m => [m, 0]))
    const p = Object.fromEntries(trip.members.map(m => [m, 0]))
    tripBills.forEach(entry => {
      if (entry._missing) return
      const _pre = entry._sharedBill
      const { grandTotal: bt, totals: bTotals, currency: bCurr } = _pre ?? calcBillResult(entry)
      const factor = (bCurr && bCurr !== 'THB') ? rates[bCurr] : 1 // present: `rates` is null unless complete
      Object.entries(bTotals || {}).forEach(([m, v]) => {
        if (o[m] !== undefined) o[m] += Math.round((Number(v) || 0) * factor)
      })
      const payer = (trip.paidBy || {})[entry.id]
      if (payer && p[payer] !== undefined) p[payer] += Math.round((bt || 0) * factor)
    })
    return { owed: o, paid: p }
  }
  const mixedConv = (rates && summary?.mixedCurrencies) ? getMixedConvOwed() : null
  const convOwed = mixedConv?.owed ?? (rates && !isTHB
    ? Object.fromEntries(trip.members.map(m => [m, Math.round((summary?.owed[m] ?? 0) * (rate ?? 1))]))
    : (summary?.owed ?? {}))

  // Who pays whom (pairwiseSettlements), per bill: each person pays whoever
  // paid a bill they were part of. `factorOf(currency)` converts a bill's
  // shares to the shown currency (1 = as is).
  const settleWith = (factorOf) => pairwiseSettlements(
    tripBills.filter(e => !e._missing).map(entry => {
      const _pre = entry._sharedBill
      const { totals: bTotals, currency: bCurr } = _pre ?? calcBillResult(entry)
      const f = factorOf(bCurr ?? detailCurrency)
      return {
        payer: (trip.paidBy || {})[entry.id] || _pre?.payer || '',
        totals: Object.fromEntries(Object.entries(bTotals || {}).map(([m, v]) => [m, (Number(v) || 0) * f])),
      }
    }),
    trip.members,
  )
  // People who paid at least one bill, in member order — the only ones who receive transfers.
  const payers = trip.members.filter(m => Object.values(trip.paidBy || {}).includes(m))
  const convPaid = mixedConv?.paid ?? (rates && !isTHB
    ? Object.fromEntries(trip.members.map(m => [m, Math.round((summary?.paid?.[m] ?? 0) * (rate ?? 1))]))
    : (summary?.paid ?? {}))
  const toThb = (c) => (c && c !== 'THB' ? rates[c] : 1)
  const convSettlements = summary?.hasPayers && rates ? settleWith(toThb) : []
  // A shared trip's summary is the snapshot taken when it was shared; work its
  // transfers out again from the embedded bills rather than trusting the
  // snapshot's (older links were made with the pooled method).
  if (summary && sharedSnapshot && trip.id === '__shared__' && summary.hasPayers) {
    summary.settlements = settleWith(() => 1)
  }

  return (
    <div className={styles.detail}>
      <div className={styles.detailHeader}>
        <button className={styles.backBtn} onClick={onBack}>← {t.tripBack ?? 'Trips'}</button>
        {!readOnly && <div style={{ display: 'flex', gap: 6 }}>
          <button className={styles.editBtn} onClick={onEditTrip} aria-label={t.tripEdit}>✏️</button>
          <button
            className={styles.editBtn}
            onClick={() => {
              if (window.confirm(t.tripDeleteConfirm.replace('{name}', trip.name))) {
                onDeleteTrip(trip.id)
              }
            }}
            style={{ color: 'var(--color-error, #c62828)' }}
            title={t.tripDelete}
          >🗑️</button>
        </div>}
      </div>
      <div ref={captureRef} style={{ padding: '0 0 8px', background: 'var(--color-bg)' }}>
      <h2 className={styles.tripTitle}>{trip.name}</h2>
      <div className={styles.tripMeta}>{fmtDate(trip.createdAt)}</div>
      <div className={styles.memberChips} style={{ marginBottom: 16 }}>
        {(() => {
          // If no bills are locally available (e.g. viewing on another device),
          // skip the amount filter and show all trip members
          const hasLocalBills = tripBills.some(e => !e._missing && !e._sharedBill)
          return trip.members.filter(m => {
            if (!hasLocalBills) return true // can't filter by amounts — show all
            const isPayer = Object.values(trip.paidBy || {}).includes(m)
            if (isPayer) return true
            return tripBills.some(entry => {
              if (entry._missing) return false
              const _pre = entry._sharedBill
              const { totals } = _pre ?? calcBillResult(entry)
              return (totals[m] ?? 0) > 0
            })
          }).map(m => (
            <span key={m} className={styles.memberChip}>
              <Avatar name={m} size={18} />{m}
            </span>
          ))
        })()}
      </div>

      {/* Bills first: "who paid" on each bill drives everything below. */}
      <div className={styles.billsTitle}>{t.tripBills ?? 'Bills'} ({tripBills.length})</div>
      {tripBills.length === 0 && (
        <p className={styles.empty}>{t.tripNoBills ?? 'No bills yet — add one below'}</p>
      )}
      {tripBills.map(entry => {
        // Missing entry — bill was deleted from history but trip still references it
        if (entry._missing) return (
          <div key={entry.id} className={styles.billCard} style={{ flexDirection: 'column', alignItems: 'stretch', opacity: 0.5 }}>
            <div style={{ display: 'flex', alignItems: 'center', padding: '10px 14px' }}>
              <span style={{ flex: 1, fontSize: 13, color: 'var(--color-text-muted)', fontStyle: 'italic' }}>
                {t.tripBillMissing}
              </span>
              {!readOnly && <button className={styles.billCardRemove} onClick={() => onRemoveBill(trip.id, entry.id)} aria-label={t.tripRemoveBill}>×</button>}
            </div>
          </div>
        )
        const _pre = entry._sharedBill
        const { grandTotal: totalAmt, currency: _billCurr, totals } = _pre ?? calcBillResult(entry)
        const billCurrency = (_pre?.currency) ?? _billCurr ?? detailCurrency
        const payer = paidBy[entry.id] || ''
        return (
          <div key={entry.id} className={styles.billCard} style={{ flexDirection: 'column', alignItems: 'stretch' }}>
            <div style={{ display: 'flex', alignItems: 'center' }}>
              <button className={styles.billCardMain} onClick={() => !entry._sharedBill && onLoadBill(entry)} style={{ cursor: entry._sharedBill ? 'default' : undefined }}>
                <span className={styles.billCardName}>{(() => {
                  const name = entry.billName || (t.untitledBill ?? '(untitled)')
                  const idx = tripBills.findIndex(b => b.id === entry.id)
                  const dupesBefore = tripBills.slice(0, idx).filter(b => (b.billName || (t.untitledBill ?? '(untitled)')) === name).length
                  return dupesBefore > 0 ? `${name} (${dupesBefore + 1})` : name
                })()}</span>
                <span className={styles.billCardDate}>{fmtDate(entry.savedAt)}</span>
                {totalAmt > 0 && (
                  <span className={styles.billCardAmt}>
                    {fmtAmount(totalAmt, billCurrency)}
                    {rate && billCurrency !== 'THB' && (
                      <span style={{fontSize:11,color:'var(--color-text-muted)',marginLeft:4}}>≈฿{Math.round(totalAmt*rate).toLocaleString()}</span>
                    )}
                  </span>
                )}
              </button>
              {!readOnly && <button className={styles.billCardRemove} onClick={() => onRemoveBill(trip.id, entry.id)} aria-label={t.tripRemoveBill} data-snapshot-hide>×</button>}
            </div>
            {/* Per-person totals */}
            {trip.members.length > 0 && Object.keys(totals).some(m => trip.members.includes(m)) && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, padding: '6px 14px 8px' }}>
                {trip.members.map(m => totals[m] != null ? (
                  <span key={m} style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 12, color: 'var(--color-text-muted)' }}>
                    <Avatar name={m} size={14} />
                    {fmtAmount(totals[m] ?? 0, billCurrency)}
                    {rate && billCurrency !== 'THB' && (
                      <span style={{fontSize:10,color:'var(--color-text-muted)',marginLeft:3}}>≈฿{Math.round((totals[m]??0)*rate).toLocaleString()}</span>
                    )}
                  </span>
                ) : null)}
              </div>
            )}
            {readOnly && payer && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 14px 10px', borderTop: '0.5px solid var(--color-border)', fontSize: 12, color: 'var(--color-text-muted)' }}>
                <Avatar name={payer} size={16} /> {payer} {t.tripPaidLabel}
              </div>
            )}
            {!readOnly && trip.members.length > 0 && (
              <div data-snapshot-hide style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 14px 10px', borderTop: '0.5px solid var(--color-border)' }}>
                <span style={{ fontSize: 12, color: 'var(--color-text-muted)', flexShrink: 0 }}>
                  {payer ? '' : t.tripWhoPaid}
                </span>
                {payer && <Avatar name={payer} size={16} />}
                <select
                  value={payer}
                  onChange={e => onSetPayer(trip.id, entry.id, e.target.value)}
                  style={{
                    fontSize: 13,
                    border: '0.5px solid var(--color-border)',
                    borderRadius: 6,
                    background: 'var(--color-surface)',
                    color: payer ? 'var(--color-text)' : 'var(--color-text-muted)',
                    padding: '3px 6px',
                    fontFamily: 'var(--font-body)',
                    cursor: 'pointer',
                  }}
                >
                  <option value="">— {t.tripChoose} —</option>
                  {trip.members.map(m => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              </div>
            )}
          </div>
        )
      })}
      {!readOnly && <div data-snapshot-hide style={{ marginBottom: 16 }}>
        <button className={styles.addBillBtn} style={{ marginTop: 8 }} onClick={onAddBill}>
          + {t.tripAddBill ?? 'Add bill to trip'}
        </button>
        <TripReceiptScanner trip={trip} onSaveBill={onSaveBill} onAddBillToTrip={onAddBillToTrip} />
      </div>}

      {/* Payment details (PromptPay / bank) — only for people who paid a bill:
          they're the only ones anyone transfers to. data-snapshot-hide so it
          doesn't appear in the share image. */}
      {trip.members.length > 0 && !sharedSnapshot && (
        <div data-snapshot-hide style={{ marginBottom: 12 }}>
          <button
            onClick={() => setShowPPSettings(v => !v)}
            style={{ background: 'none', border: 'none', fontSize: 12, color: 'var(--color-text-muted)', cursor: 'pointer', padding: '2px 0', fontFamily: 'var(--font-body)', display: 'flex', alignItems: 'center', gap: 4, userSelect: 'none' }}
          >
            <img src="https://pumbafluffycorgi.com/promptpay-logo.png" alt="PromptPay" style={{ height: 14, objectFit: 'contain', opacity: 0.7 }} />
            {lang === 'th' ? 'ช่องทางรับเงินของคนที่จ่าย' : 'Payment details for who paid'} <span style={{ display: 'inline-block', transition: 'transform 0.2s', transform: showPPSettings ? 'rotate(90deg)' : 'rotate(0deg)' }}>›</span>
          </button>
          {showPPSettings && (
            <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 14 }}>
              {payers.length === 0 && (
                <span style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>
                  {lang === 'th' ? 'เลือก ใครจ่าย? ในแต่ละบิลด้านล่างก่อน แล้วใส่ช่องทางรับเงินของคนนั้นที่นี่' : 'Pick who paid each bill below first, then add their payment details here.'}
                </span>
              )}
              {payers.map(m => {
                const v = trip.memberPromptPay?.[m] ?? ''
                const invalid = v.trim() !== '' && !isValidPayTarget(v)
                return (
                  <div key={m} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Avatar name={m} size={20} />
                      <span style={{ fontSize: 13 }}>{m}</span>
                    </div>
                    <PayTargetInput
                      value={v}
                      onChange={val => onUpdateTrip(trip.id, {
                        memberPromptPay: { ...(trip.memberPromptPay ?? {}), [m]: val }
                      })}
                    />
                    {invalid && (
                      <span style={{ fontSize: 11, color: '#e53e3e' }}>
                        {parseBankTarget(v) ? t.bankAccountInvalid : t.promptPayInvalid}
                      </span>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}

      <TripSummarySection trip={trip} summary={summary} rate={rate} rates={rates} rateLoading={rateLoading} missingRates={missingRates} onConvertToggle={handleConvertToggle} convOwed={convOwed} convPaid={convPaid} convSettlements={convSettlements} mixedConv={mixedConv} savedPayees={savedPayees} />

      {/* Buttons: Share link | Line | Save image — matches Bill Splitter ResultSection */}
      {summary && summary.hasData && (
        <div className={styles.shareBtnGroup} data-snapshot-hide>

          {/* 1. Share link ↗ — purple */}
          <button
            className={styles.shareBtn}
            style={{ background: 'var(--color-accent)', color: 'var(--color-accent-text)' }}
            disabled={shareStatus === 'creating'}
            onClick={async () => {
              setShareStatus('creating')
              try {
                // Use THB-converted values in snapshot if rates loaded
                // For mixed trips, re-derive per bill; for single currency use dominant rate
                const _snapRate = rates ? rate : null
                const snapOwed = mixedConv?.owed ?? (_snapRate && !isTHB
                  ? Object.fromEntries(trip.members.map(m => [m, Math.round((summary.owed[m] ?? 0) * _snapRate)]))
                  : summary.owed)
                const _snapGrand = rates ? tripBills.reduce((acc, entry) => {
                  if (entry._missing) return acc
                  const _pre = entry._sharedBill
                  const { grandTotal: bt, currency: bCurr } = _pre ?? calcBillResult(entry)
                  const f = (bCurr && bCurr !== 'THB') ? rates[bCurr] : 1
                  return acc + Math.round((bt || 0) * f)
                }, 0) : summary.grandTotal
                const snapSettlements = (_snapRate || mixedConv) && summary.hasPayers
                  ? convSettlements
                  : summary.settlements
                const snapTotal = rates ? _snapGrand : (_snapRate && !isTHB ? Math.round(summary.grandTotal * _snapRate) : summary.grandTotal)
                const snapCurrency = rates ? 'THB' : (_snapRate && !isTHB ? 'THB' : summary.currency)
                // Embed bill display data so recipients see bill list without needing local history
                const billsData = trip.billIds.map(id => {
                  const entry = entries.find(e => e.id === id)
                  if (!entry) return null
                  const { grandTotal: bt, totals: bTotals, currency: bCurr } = calcBillResult(entry)
                  const _bRate = rates ? (rates[bCurr] ?? null) : (rate && bCurr !== 'THB' ? rate : null)
                  const dispCurr = _bRate ? 'THB' : (bCurr ?? detailCurrency)
                  const dispTotal = _bRate ? Math.round(bt * _bRate) : bt
                  const dispTotals = _bRate
                    ? Object.fromEntries(Object.entries(bTotals).map(([m, v]) => [m, Math.round(v * _bRate)]))
                    : bTotals
                  return {
                    id: entry.id,
                    billName: entry.billName || '',
                    savedAt: entry.savedAt,
                    grandTotal: dispTotal,
                    currency: dispCurr,
                    totals: dispTotals,
                    payer: (trip.paidBy || {})[id] || '',
                  }
                }).filter(Boolean)
                const payload = {
                  name: trip.name,
                  members: trip.members,
                  billIds: trip.billIds,
                  paidBy: trip.paidBy || {},
                  currency: snapCurrency,
                  bills: billsData,
                  snapshot: {
                    owed: snapOwed,
                    paid: rates ? convPaid : summary.paid,
                    mixedCurrencies: !rates && summary.mixedCurrencies,
                    grandTotal: snapTotal,
                    settlements: snapSettlements,
                    hasPayers: summary.hasPayers,
                    currency: snapCurrency,
                  },
                }
                const url = user
                  ? await createShortLink('trips', payload, user.uid)
                  : buildShareUrl('trips', payload)
                const result = await shareLink({ title: trip.name, text: `${t.tabTrips}: ${trip.name}`, url })
                // Only show toast for clipboard copy — share sheet is its own confirmation
                if (result !== 'shared') showToast(t.linkCopied)
              } catch { showToast(t.shareFailed) }
              finally { setShareStatus(null) }
            }}
          >
            {shareStatus === 'creating' ? (t.shareCreating ?? 'Creating…') : <><ShareIcon width={14} height={14} /> {t.shareLink ?? 'Share link ↗'}</>}
          </button>

          {/* 2. Line — inside Line app: skip image, go straight to shareTargetPicker with text */}
          <button
            className={styles.shareBtn}
            style={{ background: '#06C755', color: 'white' }}
            disabled={capturing}
            onClick={async () => {
              setCapturing(true)
              try {
                // Build text summary (shared by both paths)
                const dispCurrency = rates ? 'THB' : detailCurrency
                const dispOwed = mixedConv?.owed ?? (rate && !isTHB
                  ? Object.fromEntries(trip.members.map(m => [m, Math.round((summary.owed[m] ?? 0) * rate)]))
                  : summary.owed)
                const dispSettlements = (rates || (rate && !isTHB)) && summary.hasPayers
                  ? convSettlements
                  : summary.settlements
                const dispTotal = rates ? Object.values(dispOwed).reduce((a, v) => a + (v || 0), 0) : (rate && !isTHB ? Math.round(summary.grandTotal * rate) : summary.grandTotal)
                const lines = [trip.name, '']
                if (summary?.hasPayers && dispSettlements?.length > 0) {
                  lines.push(`${t.tripSummaryTransfers}:`)
                  dispSettlements.forEach(s => lines.push(`  ${s.from} → ${s.to}: ${fmtAmount(s.amount, dispCurrency)}`))
                  lines.push('')
                }
                if (trip.members.length > 0 && dispOwed) {
                  lines.push(`${t.tripPerPerson}:`)
                  trip.members.forEach(m => lines.push(`  ${m}: ${fmtAmount(dispOwed[m] ?? 0, dispCurrency)}`))
                  lines.push('')
                }
                lines.push(`${t.tripSummaryTotal}: ${fmtAmount(dispTotal, dispCurrency)}`)
                const text = lines.join('\n')

                // Inside Line: skip image capture, go straight to shareTargetPicker
                if (isInLine()) {
                  await shareToLine(text)
                  return
                }

                // Browser: capture image → Web Share → text fallback
                if (!captureRef.current) return
                const html2canvas = (await import('html2canvas')).default
                const el = captureRef.current
                const prevStyle = el.getAttribute('style') || ''
                el.setAttribute('style', (prevStyle + ';background:#ffffff;color:#1a1a1a;--color-surface:#ffffff;--color-surface-alt:#f5f5f4;--color-text:#1a1a1a;--color-text-muted:#6b7280;--color-text-faint:#9ca3af;--color-border:rgba(0,0,0,0.08);--color-border-strong:rgba(0,0,0,0.15);--color-accent:#1a1a1a;--color-accent-text:#ffffff;').replace(/^;/, ''))
                const canvas = await html2canvas(el, { backgroundColor: '#ffffff', scale: 2, useCORS: true, ignoreElements: el => el.hasAttribute && el.hasAttribute('data-snapshot-hide') })
                el.setAttribute('style', prevStyle)
                const blob = await new Promise(res => canvas.toBlob(res, 'image/png'))
                if (!blob) { showToast(t.imageFailed ?? 'Failed'); return }
                const safeName = (trip.name || 'trip').replace(/[^\w\u0E00-\u0E7F-]+/g, '_')
                const file = new File([blob], `${safeName}.png`, { type: 'image/png' })
                if (navigator.canShare && navigator.canShare({ files: [file] }) && navigator.share) {
                  try { await navigator.share({ files: [file], title: trip.name }); return } catch (e) { if (e?.name === 'AbortError') return }
                }
                await shareToLine(text)
              } catch { showToast(t.imageFailed ?? 'Failed') } finally { setCapturing(false) }
            }}
          >
            <svg width={14} height={14} viewBox="0 0 24 24" fill="currentColor" style={{display:'inline',verticalAlign:'middle',marginRight:4}}><path d="M19.365 9.863c.349 0 .63.285.63.631 0 .345-.281.63-.63.63H17.61v1.125h1.755c.349 0 .63.283.63.63 0 .344-.281.629-.63.629h-2.386c-.345 0-.627-.285-.627-.629V8.108c0-.345.282-.63.627-.63h2.386c.349 0 .63.285.63.63 0 .349-.281.63-.63.63H17.61v1.125h1.755zm-3.855 3.016c0 .27-.174.51-.432.596-.064.021-.133.031-.199.031-.211 0-.391-.09-.51-.25l-2.443-3.317v2.94c0 .344-.279.629-.631.629-.346 0-.626-.285-.626-.629V8.108c0-.27.173-.51.43-.595.06-.023.136-.033.194-.033.195 0 .375.104.495.254l2.462 3.33V8.108c0-.345.282-.63.63-.63.345 0 .63.285.63.63v4.771zm-5.741 0c0 .344-.282.629-.631.629-.345 0-.627-.285-.627-.629V8.108c0-.345.282-.63.627-.63.349 0 .631.285.631.63v4.771zm-2.466.629H4.917c-.345 0-.63-.285-.63-.629V8.108c0-.345.285-.63.63-.63.348 0 .63.285.63.63v4.141h1.756c.348 0 .629.283.629.63 0 .344-.281.629-.629.629M24 10.314C24 4.943 18.615.572 12 .572S0 4.943 0 10.314c0 4.811 4.27 8.842 10.035 9.608.391.082.923.258 1.058.59.12.301.079.766.038 1.08l-.164 1.02c-.045.301-.24 1.186 1.049.645 1.291-.539 6.916-4.070 9.436-6.975C23.176 14.393 24 12.458 24 10.314"/></svg> Line
          </button>

          {/* 3. Save image — matches Bill Splitter (no More dropdown) */}
          <button
            className={styles.shareBtn}
            disabled={capturing}
            onClick={async () => {
              if (!captureRef.current || capturing) return
              setCapturing(true)
              try {
                const html2canvas = (await import('html2canvas')).default
                const el = captureRef.current
                const prevStyle = el.getAttribute('style') || ''
                el.setAttribute('style', (prevStyle + ';background:#ffffff;color:#1a1a1a;--color-surface:#ffffff;--color-surface-alt:#f5f5f4;--color-text:#1a1a1a;--color-text-muted:#6b7280;--color-text-faint:#9ca3af;--color-border:rgba(0,0,0,0.08);--color-border-strong:rgba(0,0,0,0.15);--color-accent:#1a1a1a;--color-accent-text:#ffffff;').replace(/^;/, ''))
                const canvas = await html2canvas(el, { backgroundColor: '#ffffff', scale: 2, useCORS: true, ignoreElements: el => el.hasAttribute && el.hasAttribute('data-snapshot-hide') })
                el.setAttribute('style', prevStyle)
                const blob = await new Promise(res => canvas.toBlob(res, 'image/png'))
                if (!blob) { showToast(t.imageFailed ?? 'Failed'); return }
                const safeName = (trip.name || 'trip').replace(/[^\w\u0E00-\u0E7F-]+/g, '_')
                const file = new File([blob], `${safeName}.png`, { type: 'image/png' })
                if (navigator.canShare && navigator.canShare({ files: [file] }) && navigator.share) {
                  try { await navigator.share({ files: [file], title: trip.name }); return } catch (e) { if (e?.name === 'AbortError') return }
                }
                const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `${safeName}.png`; document.body.appendChild(a); a.click(); a.remove()
                showToast(t.imageSaved ?? 'Image saved')
              } catch { showToast(t.imageFailed ?? 'Failed') } finally { setCapturing(false) }
            }}
          >
            {t.saveImage ?? 'Save image'}
          </button>

        </div>
      )}
      {toast && <div className={styles.toast}>{toast}</div>}

      </div>{/* /captureRef: bills + summary */}
    </div>
  )
}

// ── Trip list ───────────────────────────────────────────────────────────────
function TripList({ trips, onSelect, onNew, onDelete }) {
  const { t } = useLang()
  return (
    <div className={styles.list}>
      <div className={styles.listHeader}>
        <h2 className={styles.listTitle}>{t.tabTrips ?? 'Trips'}</h2>
        <button className={styles.newTripBtn} onClick={onNew} data-tour="trip-new">+ {t.tripNew ?? 'New'}</button>
      </div>
      {trips.length === 0 && (
        <p className={styles.empty}>{t.tripEmpty ?? 'No trips yet — create one to group bills together'}</p>
      )}
      {trips.map(trip => (
        <div key={trip.id} className={styles.tripCard} style={{ position: 'relative', cursor: 'pointer' }} onClick={() => onSelect(trip)}>
          <button
            className={styles.editBtn}
            style={{ position: 'absolute', top: 10, right: 10, fontSize: 16, opacity: 0.5 }}
            onClick={e => {
              e.stopPropagation()
              if (window.confirm(t.tripDeleteConfirm.replace('{name}', trip.name))) onDelete(trip.id)
            }}
            aria-label={t.tripDelete}
          >🗑️</button>
          <div className={styles.tripCardName} style={{ paddingRight: 28 }}>{trip.name}</div>
          <div className={styles.tripCardMeta}>
            {trip.members.length} {t.tripMembers ?? 'members'} · {trip.billIds.length} {t.tripBills ?? 'bills'} · {fmtDate(trip.createdAt)}
          </div>
          <div className={styles.tripCardAvatars}>
            {trip.members.slice(0, 5).map(m => <Avatar key={m} name={m} size={22} />)}
            {trip.members.length > 5 && <span className={styles.moreAvatars}>+{trip.members.length - 5}</span>}
          </div>
        </div>
      ))}
    </div>
  )
}

// ── Bill picker ─────────────────────────────────────────────────────────────
// Its own component, not one made inside TripsTab: that was a new component on every render, so a sync arriving
// while someone was choosing cleared the ticks.
function BillPicker({ trip, entries, onAdd, onClose }) {
  const available = entries.filter(e => !trip.billIds.includes(e.id))
  const { t } = useLang()
  const [selected, setSelected] = useState(new Set())
  const toggleSelect = (id) => setSelected(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n })
  const selectAll = () => setSelected(available.length === selected.size ? new Set() : new Set(available.map(e => e.id)))

  const handleConfirmAdd = () => {
    const ids = [...selected].filter(id => entries.some(e => e.id === id))
    if (ids.length) onAdd(ids)
  }

  return (
    <div className={styles.picker} data-update-hold>
      <div className={styles.pickerHeader}>
        <span>{t.tripPickBill ?? 'Select bills to add'}</span>
        <button className={styles.closeBtn} onClick={onClose}>×</button>
      </div>
      {available.length === 0 && <p className={styles.empty}>{t.tripNoBillsToAdd ?? 'No saved bills to add'}</p>}
      {available.length > 1 && (
        <button onClick={selectAll} style={{ fontSize: 12, color: 'var(--color-text-muted)', background: 'none', border: 'none', cursor: 'pointer', padding: '4px 12px 8px', fontFamily: 'var(--font-body)', display: 'block' }}>
          {selected.size === available.length ? t.tripSelectNone : t.tripSelectAll}
        </button>
      )}
      {available.map(entry => {
        const isSelected = selected.has(entry.id)
        const { grandTotal, currency: billCurr } = calcBillResult(entry)
        return (
          <button key={entry.id}
            onClick={() => toggleSelect(entry.id)}
            style={{
              display: 'flex', alignItems: 'center', gap: 10,
              width: '100%', textAlign: 'left', padding: '10px 12px',
              background: isSelected ? 'var(--color-surface-hover, rgba(0,0,0,0.04))' : 'none',
              border: 'none', borderBottom: '0.5px solid var(--color-border)',
              cursor: 'pointer', fontFamily: 'var(--font-body)',
            }}
          >
            <span style={{
              width: 18, height: 18, borderRadius: 4, flexShrink: 0,
              border: `2px solid ${isSelected ? 'var(--color-text)' : 'var(--color-border)'}`,
              background: isSelected ? 'var(--color-text)' : 'none',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: 'var(--color-bg)', fontSize: 11, fontWeight: 700,
            }}>{isSelected ? '✓' : ''}</span>
            <span style={{ flex: 1, minWidth: 0 }}>
              <span style={{ fontSize: 14, fontWeight: 500, display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: 'var(--color-text)' }}>{entry.billName || (t.untitledBill ?? '(untitled)')}</span>
              <span style={{ fontSize: 11, color: 'var(--color-text-muted)' }}>{fmtDate(entry.savedAt)}</span>
            </span>
            {grandTotal > 0 && <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--color-text)', flexShrink: 0 }}>{fmtAmount(grandTotal, billCurr ?? 'THB')}</span>}
          </button>
        )
      })}
      <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
        <button className={styles.cancelBtn} style={{ flex: 1 }} onClick={onClose}>{t.receiptCancel}</button>
        <button className={styles.saveBtn} style={{ flex: 2, opacity: selected.size ? 1 : 0.4 }} disabled={!selected.size} onClick={handleConfirmAdd}>
          + {t.tripAddBills.replace('{n}', selected.size)}
        </button>
      </div>
    </div>
  )
}

// ── Main export ─────────────────────────────────────────────────────────────
export default function TripsTab({ entries, onLoadBill, onNewBillForTrip, onSaveBill, user, sharedTrip, onExitShared, savedPayees = [] }) {
  const { t } = useLang()
  const { trips, createTrip, updateTrip, deleteTrip, addBillToTrip, removeBillFromTrip, setBillPayer, getTrip, tripSummary, syncTripMembers, recomputeAllTripMembers } = useTripsStore()

  // Resync all trip members whenever entries change (covers edits from the main split tab)
  useEffect(() => {
    if (!entries?.length || !trips?.length) return
    recomputeAllTripMembers(entries)
  }, [entries])
  const [view, setView] = useState('list')   // 'list' | 'detail' | 'new' | 'edit'
  const [activeTrip, setActiveTrip] = useState(null)
  const [addingBill, setAddingBill] = useState(false)

  const handleNew = () => setView('new')

  const handleCreate = (name) => {
    const trip = createTrip(name, [], 'THB')
    setActiveTrip(trip)
    setView('detail')
  }

  const handleEdit = (name) => {
    updateTrip(activeTrip.id, { name: name.trim().slice(0, 60) })
    setActiveTrip(prev => ({ ...prev, name: name.trim().slice(0, 60) }))
    setView('detail')
  }

  const handleSelect = (trip) => { setActiveTrip(trip); setView('detail') }
  const handleBack = () => { setActiveTrip(null); setView('list') }
  const handleAddBill = () => setAddingBill(true)

  const handleRemoveBill = (tripId, billId) => {
    removeBillFromTrip(tripId, billId, entries)
    setActiveTrip(prev => prev ? { ...prev, billIds: prev.billIds.filter(b => b !== billId) } : prev)
  }

  const handleSetPayer = (tripId, billId, payer) => {
    setBillPayer(tripId, billId, payer)
    setActiveTrip(prev => {
      if (!prev || prev.id !== tripId) return prev
      return { ...prev, paidBy: { ...(prev.paidBy || {}), [billId]: payer } }
    })
  }

  // Shared trip read-only view
  if (sharedTrip) {
    const fakeTrip = {
      id: '__shared__',
      name: sharedTrip.name || 'Shared Trip',
      members: sharedTrip.members || [],
      billIds: sharedTrip.billIds || [],
      paidBy: sharedTrip.paidBy || {},
      currency: sharedTrip.currency || 'THB',
      createdAt: null,
    }
    // Use embedded snapshot for summary (fakeTrip id won't be found in local store)
    const sharedSnapshot = sharedTrip.snapshot || null
    // Build fake entries from embedded bills so bill cards render without local history
    const sharedEntries = sharedTrip.bills
      ? sharedTrip.bills.map(b => ({
          id: b.id,
          billName: b.billName,
          savedAt: b.savedAt,
          tab: 'split',
          // state is minimal — calcBillResult won't be called; we pass pre-computed totals via _sharedBill
          state: {},
          _sharedBill: { grandTotal: b.grandTotal, currency: b.currency, totals: b.totals, payer: b.payer },
        }))
      : entries
    return (
      <div>
        {onExitShared && (
          <div style={{ background: 'var(--color-surface-alt)', padding: '8px 12px', borderRadius: 8, marginBottom: 12, display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 13 }}>
            <span style={{ color: 'var(--color-text-muted)' }}>{t.viewingSharedTrip}</span>
            <button onClick={onExitShared} style={{ background: 'none', border: 'none', fontSize: 12, color: 'var(--color-text-muted)', cursor: 'pointer', fontFamily: 'var(--font-body)' }}>{t.exit}</button>
          </div>
        )}
        <TripDetail
          trip={fakeTrip}
          entries={sharedEntries}
          tripSummary={tripSummary}
          sharedSnapshot={sharedSnapshot}
          onBack={onExitShared ?? (() => {})}
          onAddBill={() => {}}
          onRemoveBill={() => {}}
          onLoadBill={() => {}}
          onEditTrip={() => {}}
          onDeleteTrip={() => {}}
          onSetPayer={() => {}}
          onSaveBill={onSaveBill}
          onAddBillToTrip={() => {}}
          user={user}
          readOnly
        />
      </div>
    )
  }

  if (addingBill && activeTrip) return (
    <BillPicker
      trip={getTrip(activeTrip.id) ?? activeTrip}
      entries={entries}
      onClose={() => setAddingBill(false)}
      onAdd={(ids) => {
        ids.forEach(id => addBillToTrip(activeTrip.id, id, entries)) // members auto-derived in useTripsStore
        setActiveTrip(prev => ({ ...prev, billIds: [...prev.billIds, ...ids] }))
        setAddingBill(false)
      }}
    />
  )
  if (view === 'new') return <TripForm title={t.tripNew} onSave={handleCreate} onCancel={() => setView('list')} />
  if (view === 'edit' && activeTrip) {
    const trip = getTrip(activeTrip.id) ?? activeTrip
    return <TripForm title={t.tripEdit} initial={trip} onSave={handleEdit} onCancel={() => setView('detail')} />
  }
  if (view === 'detail' && activeTrip) {
    const trip = getTrip(activeTrip.id) ?? activeTrip
    return (
      <TripDetail
        trip={trip}
        entries={entries}
        tripSummary={tripSummary}
        onBack={handleBack}
        onAddBill={handleAddBill}
        onSaveBill={(tab, snapshot) => {
          const saved = onSaveBill(tab, snapshot)
          if (saved?.id) syncTripMembers(saved.id, entries, { id: saved.id, state: snapshot })
          return saved
        }}
        user={user}
        onUpdateTrip={(id, patch) => { updateTrip(id, patch); setActiveTrip(prev => prev?.id === id ? { ...prev, ...patch } : prev) }}
        onAddBillToTrip={(tripId, billId) => {
          addBillToTrip(tripId, billId, entries)
          setActiveTrip(prev => prev ? { ...prev, billIds: [...prev.billIds, billId] } : prev)
        }}
        onRemoveBill={handleRemoveBill}
        onLoadBill={onLoadBill}
        onEditTrip={() => setView('edit')}
        onDeleteTrip={(id) => { deleteTrip(id); handleBack() }}
        onSetPayer={handleSetPayer}
        savedPayees={savedPayees}
      />
    )
  }
  return <TripList trips={trips} onSelect={handleSelect} onNew={handleNew} onDelete={(id) => { deleteTrip(id); if (activeTrip?.id === id) setActiveTrip(null) }} />
}
