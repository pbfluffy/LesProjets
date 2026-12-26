// What Gemini is asked to do with the photo. Used by workers/bill-splitter-receipt/worker.js only: the page sends just the
// picture, so nobody can use the Worker to ask Gemini something else. After a change here, deploy that Worker.
export const PROMPT = `You are extracting line items from a restaurant or shop receipt photo.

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
