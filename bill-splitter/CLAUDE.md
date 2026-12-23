# bill-splitter

Mobile-first Thai bill splitter with a Sushiro plate-counter tab. Live: `/bill-splitter/`. Read `README.md` for
the feature list; this file is the working notes.

## Layout

- `src/billMath.js`, `src/money.js`, `src/currencies.js`, `src/fx.js` — all money maths. Change amounts/rounding
  here, not in components, and re-check totals add up to the bill after any change.
- `src/promptpay.js` + `components/QrSvg.jsx` — PromptPay payload/QR. The payee `promptPay` field can also be
  `bank:<code>:<account>[:<qr id>]` (bank-account payee). Don't break that format; saved data uses it.
- `src/hooks/` — `useBillStore`, `useSushiroStore`, `useBillHistory`, `useTripsStore`, `useSavedPayees`,
  `useCloudSync` (built on `shared/useCloudSyncCore.js`).
- `src/liff.js` — LINE LIFF integration. `src/share.js` — text/image share (html2canvas + Web Share).
- `worker/` — `bill-splitter-og-meta` Worker on the zone route `pumbafluffycorgi.com/bill-splitter/*`; rewrites
  `og:` tags (HTMLRewriter) for shared links `?d=<payload>` / `?s=<shortId>`. Not called by the app.
- `../workers/bill-splitter-receipt-worker.js` — separate receipt Worker.

## Data

- localStorage: `bill-splitter.history`, `bill-splitter.lang`, `theme` (plain string).
- `src/cleanReceipt.js` makes the viewer's "Clear" copy (crop, even light, darker print) on the phone each time; it is never
  stored, uploaded or scanned. It must never crop when unsure: a shadow across a full-frame receipt looks like an edge.
- IndexedDB `bill-splitter-photos` (`src/receiptPhotos.js`): receipt photos, on the scanning device only. A bill holds just
  the ids (`receiptPhotos`), and `share.js` drops them from links. With the "Include receipt photo" switch on (off by default,
  signed-in users only) a smaller copy goes to `shareLinks/{shortId}/receipts/{0..2}`, readable by anyone with the link for 7 days.
- Firestore (when signed in): `userBills/{uid}` (bills and trips, see Sync), `userPayees/{uid}`, `shareLinks/{shortId}`
  (must stay **publicly readable** or the Worker's short-link previews fall back to the static tags).
  Rules live in the root `firestore.rules` — a new synced field may need a rule change.

## Sync

- Bills (`history`) and trips (`trips`) share ONE doc, `userBills/{uid}`. Never write it with a plain `setDoc`: that wiped the
  trips on every saved bill. Always save through `src/cloudList.js` (transaction, own field only).
- `src/syncMerge.js` combines this device's list with the cloud's, using what both last agreed on (`bill_sync_base_v1`,
  `bill_trips_base_v1` in localStorage) to tell "new here" from "deleted there". The old "pick one side" question only shows
  when the bills on the device were synced with another account.
- The app keeps 100 bills; the `userBills` rule must allow at least as many.
- `npm test` covers merging (with a random three-device simulation), receipt charges and the discount rule. Run it by hand; the
  deploy does not.
- Receipt scans: `receiptCharges()` decides VAT / service charge for both Split Bill and Trips, checked against the printed total.

## Gotchas

- The app updates itself (`src/registerPwaUpdate.js`) once nobody is using it. A new screen that holds unsaved choices needs
  `role="dialog" aria-modal="true"` or `data-update-hold`, or a reload can wipe them.
- Shared bill links carry the whole bill in the URL; keep payload decoding backward compatible.
- The Worker's `og:` rewrite is best-effort; direct `?d=` links work without it.
- Worker changes are a manual `npx wrangler deploy` in `worker/`, not part of the Pages deploy.
