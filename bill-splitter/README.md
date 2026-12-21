# Bill Splitter

Mobile-first Thai bill-splitting app with a Sushiro plate-counter tab. Part of [pbfluffy/LesProjets](https://github.com/pbfluffy/LesProjets), live at [pumbafluffycorgi.com/bill-splitter/](https://pumbafluffycorgi.com/bill-splitter/).

## Two tabs

### หารบิล (Bill Splitter)

- Add / remove members with avatar initials
- Add food items, assign each item to a subset of members (or everyone)
- Optional VAT 7% and Service Charge 10%
- Per-person breakdown with proportion bars
- **Per-person PromptPay QR** — each person gets their own scan-to-pay QR for their exact share, built from a configurable PromptPay payload (`qrcode-generator`). The payee can also be a bank account (stored as `bank:<code>:<account>[:<qr id>]` in the same `promptPay` field). A bank account gets a copyable transfer card (bank, account no., amount) — Thai banking apps scan the bank-account QR sub-tag (29.04) as a blank PromptPay recipient — unless a QR is attached: "Add QR from bank app" reads the PromptPay id from a screenshot of the bank app's receive-money QR (K PLUS uses a 15-digit reference number, sub-tag 03), and friends then get a scan-to-pay QR with the account shown under it
- **Bill history** — save a bill, browse and reload past bills (`useBillHistory` hook, `BillHistory` panel)
- **Share-as-image** — snapshot the result with `html2canvas` and share via the Web Share API
- Bank account and notes fields, plain-text share to Line

### Sushiro

Plate counter for the actual Sushiro Thailand colour tiers:

| Plate  | Price |
|--------|------:|
| White  | ฿30   |
| Red    | ฿40   |
| Silver | ฿60   |
| Gold   | ฿80   |
| Black  | ฿100  |

- Per-person plate counters
- Per-person snacks (free-text item + price)
- Optional VAT and Service Charge
- Share summary as text or image

## Stack

- React 18, Vite 5
- CSS Modules
- `LangContext` for EN/TH (default: EN) — toggle from the header
- `uuid` for stable list keys
- `qrcode-generator` for PromptPay QRs (alphanumeric mode + quiet zone, `src/components/QrSvg.jsx`)
- `html2canvas` for share-as-image
- `localStorage` for theme, language, and bill history — no backend

## Storage

- `bill-splitter.history` — saved bills
- `theme` — `"dark"` | `"light"` (shared across all apps on the origin; **never JSON-encode**)
- `bill-splitter.lang` — `"en"` | `"th"`

## Dev

```bash
cd bill-splitter
npm install
npm run dev       # http://localhost:5173/bill-splitter/ (the Claude preview uses 5174)
npm run build
npm run preview
```

To build for the root of a custom domain instead of the GitHub Pages sub-path:

```bash
VITE_BASE=/ npm run build
```

## Deploy

Pushes to `main` trigger the monorepo workflow at `.github/workflows/deploy.yml`,
which builds all three Vite apps and publishes them to GitHub Pages.
GitHub Pages serializes deploys — when committing several related files,
space commits ~60s apart so each build finishes before the next starts.

## Dynamic link previews (`worker/`)

Shared bill links (`?d=<payload>` or `?s=<shortId>`) get a dynamic
`og:title`/`og:description` reflecting the actual bill — e.g.
"หารบิล ฿850 ระหว่าง 3 คน" instead of the generic tagline — via a
Cloudflare Worker on the `pumbafluffycorgi.com/bill-splitter/*` zone route
(same pattern as pumgoda-og-meta and dog-near-me's worker). It intercepts
only the app-shell HTML request, decodes the bill payload straight out of
the URL (or a Firestore read for short links), and rewrites the tags in
place with `HTMLRewriter` — no redirect, no workers.dev link shown to
anyone. It's a pure zone-route rewriter with no client-facing API, so
nothing in the app itself needs to call it or know it exists.

```bash
cd bill-splitter/worker
npm install
npm run deploy   # this is a manual step — not part of the GitHub Actions build
```

Short links (`?s=<id>`) need the `shareLinks` collection to be readable
without auth for this to work — paste into the Firebase console → Firestore
→ Rules if not already present:
```
match /shareLinks/{shortId} {
  allow read: if true;
}
```
Best-effort either way: if that rule isn't set, or the payload doesn't
decode, the worker just falls back to the static tags already in
`index.html` — nothing breaks, direct `?d=` links are unaffected regardless
since they carry the payload in the URL itself.

## PWA

Installs as a standalone app on iOS / Android via the manifest + apple-touch-icon meta tags in `index.html`.

### Don't let Cloudflare cache `sw.js`

Installed copies only learn about a new deploy by fetching `sw.js` (then they
show the "New version available · Reload" bar). Cloudflare's edge caches it for
up to 4 hours by default, so after a deploy phones keep getting the old
`sw.js` — and the old app — until that copy expires. This applies to every
app on the domain with a service worker (bill-splitter, nutritions-thailand,
pumgoda, stock-ranges, dog-near-me). One Cache Rule fixes all of them:

1. Cloudflare dashboard → **pumbafluffycorgi.com** → **Caching → Cache Rules**
   → **Create rule**.
2. **Rule name:** `Bypass cache for service workers`.
3. **When incoming requests match…** → **Custom filter expression**:
   - Field **URI Path**, operator **ends with**, value `/sw.js`.
   - If **ends with** isn't offered on the plan, use operator **contains**
     with value `/sw.js` instead (no other files on the site match).
   - Expression-editor equivalent:
     `(ends_with(http.request.uri.path, "/sw.js"))`
4. **Then → Cache eligibility:** **Bypass cache**.
5. **Place at:** First, then **Deploy**.
6. One-time cleanup of copies already cached: **Caching → Configuration →
   Purge Cache → Custom Purge**, purge each app's `sw.js` URL, e.g.
   `https://pumbafluffycorgi.com/bill-splitter/sw.js`.

Check it worked — `cf-cache-status` should read `BYPASS` or `DYNAMIC`, not `HIT`:

```bash
curl -sI https://pumbafluffycorgi.com/bill-splitter/sw.js | grep -i cf-cache-status
```

`sw.js` is ~1 KB and browsers only fetch it on load and once a minute while
the app is open, so bypassing the edge cache costs nothing noticeable.
