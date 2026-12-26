// bill-splitter-receipt — reads a receipt photo with Gemini for Bill Splitter (bill-splitter/src/components/receiptScanUtils.js).
// Limits and checks: ../shared/photoReader.js. Secret, typed by the owner: npx wrangler secret put GOOGLE_API_KEY
import { readPhoto } from '../shared/photoReader.js'
import { PROMPT } from './prompt.js'

export default {
  fetch: (request, env) => readPhoto(request, env, PROMPT),
}
