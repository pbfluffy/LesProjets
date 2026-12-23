// Shared receipt scanning utilities — used by ReceiptScanner and TripReceiptScanner

export const WORKER_URL = 'https://bill-splitter-receipt.pbfluffygaming.workers.dev/'
export const MAX_DIM = 1568
export const JPEG_QUALITY = 0.85
export const SCAN_CAP = 10
export const SCAN_KEY = 'billSplitter_scanCount'

export const CURRENCY_FLAGS = { THB: '🇹🇭', KRW: '🇰🇷', JPY: '🇯🇵', USD: '🇺🇸', EUR: '🇪🇺', SGD: '🇸🇬', HKD: '🇭🇰', GBP: '🇬🇧', AUD: '🇦🇺', CAD: '🇨🇦', CNY: '🇨🇳' }

export function getScanCount() {
  try { return parseInt(sessionStorage.getItem(SCAN_KEY) || '0', 10) || 0 } catch { return 0 }
}
export function bumpScanCount() {
  try { sessionStorage.setItem(SCAN_KEY, String(getScanCount() + 1)) } catch {}
}
// The cap is a soft per-session reminder, not a hard limit: mobile browsers
// keep a "session" alive for days, so users can reset it themselves. Real
// cost protection is the receipt Worker's per-IP rate limit.
export function resetScanCount() {
  try { sessionStorage.removeItem(SCAN_KEY) } catch {}
}

export function localizeError(msg, t) {
  if (typeof msg !== 'string') return String(msg)
  const m = msg.toLowerCase()
  if (m.includes('payment slip')) return t.receiptErrPaymentSlip ?? 'This looks like a payment slip — please scan the itemized order receipt instead.'
  if (m.includes('no receipt')) return t.receiptErrNoReceipt
  if (m.includes('could not load image') || m.includes('could not read image') || m.includes('could not encode image')) return t.receiptErrReadImage
  if (m.startsWith('api ') || m.startsWith('bad json')) return t.receiptErrService
  return msg
}

export async function compressImage(file) {
  const objectUrl = URL.createObjectURL(file)
  try {
    const img = await new Promise((resolve, reject) => {
      const i = new Image()
      i.onload = () => resolve(i)
      i.onerror = () => reject(new Error('Could not load image'))
      i.src = objectUrl
    })
    const scale = Math.min(1, MAX_DIM / Math.max(img.width, img.height))
    const w = Math.round(img.width * scale)
    const h = Math.round(img.height * scale)
    const canvas = document.createElement('canvas')
    canvas.width = w; canvas.height = h
    canvas.getContext('2d').drawImage(img, 0, 0, w, h)
    const blob = await new Promise((resolve, reject) =>
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('Could not encode image'))),
        'image/jpeg', JPEG_QUALITY,
      )
    )
    return await new Promise((resolve, reject) => {
      const r = new FileReader()
      r.onload = () => resolve(r.result.split(',')[1])
      r.onerror = () => reject(new Error('Could not read image'))
      r.readAsDataURL(blob)
    })
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}

const PROMPT = `You are extracting line items from a restaurant or shop receipt photo.

Respond ONLY with valid JSON, no markdown fences, no preamble:

{
  "merchantName": "<the restaurant or shop name translated to English; null if not legible>",
  "currency": "<ISO 4217 currency code detected from the receipt, e.g. THB, KRW, JPY, USD; null if unknown>",
  "items": [
    {"name": "<item name translated to English>", "originalName": "<item name in original language, omit if already English>", "price": <number>}
  ],
  "vatAdded": <true if VAT is charged ON TOP of the item prices; false if the item prices already include VAT (e.g. "VAT INCLUDED", or a VAT line that only shows how much of the total is VAT); null if VAT is not mentioned>,
  "serviceChargeAdded": <true if a service charge is added ON TOP of the item prices; false if included or none; null if unknown>,
  "serviceChargeRate": <the printed service charge percentage as a number, else null>,
  "total": <the final amount to pay as printed, as a number; null if not legible>,
  "billDiscounts": [
    {"amount": <positive number>, "label": "<short description of the discount reason e.g. promo name, coupon code, member discount; empty string if no clear label>"}
  ],
  "confidence": "<high|medium|low>"
}

IMPORTANT: Do NOT include discount line items inside "items". Extract each one as a separate entry in "billDiscounts" instead — if the receipt shows multiple separate discount/coupon/promo/member-discount lines, list each as its own entry rather than combining them into one number. If there are no discounts, "billDiscounts" must be an empty array.
If the image is not a receipt or is a payment slip:
{"error": "no receipt"}
{"error": "payment slip"}`

// What a scan means for the bill's switches, the same for Split Bill and Trips: { vat, scRate, discounts }.
// `vat` / `scRate` say what to ADD to the item prices (the app always adds, it has no "included" setting).
// The model's reading of "added or included?" is checked against the printed total, which settles it whenever
// exactly the other combination adds up.
export function receiptCharges(r) {
  const num = (v) => { const n = typeof v === 'string' ? parseFloat(v.replace(/,/g, '')) : Number(v ?? NaN); return Number.isFinite(n) ? n : NaN }
  const discounts = (Array.isArray(r?.billDiscounts) ? r.billDiscounts : [])
    .map((d) => ({ amount: num(d?.amount), label: typeof d?.label === 'string' ? d.label.trim().slice(0, 60) : '' }))
    .filter((d) => d.amount > 0)
  const printedRate = num(r?.serviceChargeRate) > 0 && num(r.serviceChargeRate) <= 100 ? num(r.serviceChargeRate) : null
  const rate = printedRate ?? 10
  // The app's VAT is Thailand's 7%, so it never applies to a foreign receipt.
  const thai = !r?.currency || String(r.currency).trim().toUpperCase() === 'THB'
  let vat = thai && r?.vatAdded === true
  let sc = r?.serviceChargeAdded === true

  const total = num(r?.total)
  const items = (Array.isArray(r?.items) ? r.items : []).reduce((s, i) => s + (num(i?.price) > 0 ? num(i.price) : 0), 0)
  const net = items - discounts.reduce((s, d) => s + d.amount, 0)
  if (total > 0 && net > 0) {
    const fits = (v, s) => Math.abs(net * (s ? 1 + rate / 100 : 1) * (v ? 1.07 : 1) - total) <= Math.max(1, total * 0.002)
    if (!fits(vat, sc)) {
      const other = [[false, false], [true, false], [false, true], [true, true]].filter(([v, s]) => (thai || !v) && fits(v, s))
      if (other.length === 1) [[vat, sc]] = other
    }
  }
  return { vat, scRate: sc ? rate : null, discounts }
}

export async function scanReceipt(base64Image) {
  const response = await fetch(WORKER_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [
        { inline_data: { mime_type: 'image/jpeg', data: base64Image } },
        { text: PROMPT },
      ]}],
      generationConfig: { responseMimeType: 'application/json' },
    }),
  })
  if (!response.ok) {
    const errText = await response.text()
    throw new Error(`API ${response.status}: ${errText.slice(0, 200)}`)
  }
  const data = await response.json()
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text
  if (!text) throw new Error('No text in response')
  const cleaned = text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```\s*$/i, '').trim()
  try { return JSON.parse(cleaned) } catch { throw new Error(`Bad JSON: ${cleaned.slice(0, 200)}`) }
}
