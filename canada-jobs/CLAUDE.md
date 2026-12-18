# canada-jobs (Canada job search)

The owner's private job-search workspace for moving to Canada: find current postings, score each one against the CV
as a match % with the reasons, track applications on a board, keep a profile and a readiness checklist. Live:
`/canada-jobs/`. **Not on the landing page** (owner's choice, 2026-12-18); `noindex`.

- **Static, no build**: `index.html` (markup + CSS) and `app.js` (Firebase module). `deploy.yml` copies both and stamps
  the commit into `app.js?v=dev`. No service worker.
- **Owner only**: Google sign-in (same flow as montreal-french). The rule `userCanadaJobs/{uid}` lets only `isOwner()`
  read/write their own doc, because it holds CV text. Any other account gets "This account can't open this page".
- **Data**: `userCanadaJobs/{uid}` = `{ profile, done, cv: { text, from, day }, search: { role, where, at, results[≤10] },
  updatedAt }`, written with `setDoc(..., { merge: true })`; tracked jobs in `userCanadaJobs/{uid}/jobs/{id}`
  (`title, company, city, prov, stage, visa, salary, date, url, desc, notes, match, created, updated`). New fields need
  the rule's `hasOnly` lists updated and deployed first.
- **CV**: the PDF/text file is read in the browser with pdf.js (cdnjs 3.11.174, loaded on demand; its worker script is
  loaded as a plain script so it runs on the main thread, since a cross-origin Worker is blocked). Only the text is
  saved (≤ 60k chars). The file itself is never uploaded: there is no Firebase Storage in this project.
- **Search and scoring**: Worker `canada-jobs-ai` (`workers/canada-jobs-ai`), owner's Firebase ID token required.
  `/search` = Claude (`claude-opus-5-5`) with web search, sent only role / place / skill keywords (never the CV: search
  terms reach outside search providers). `/score` = structured output with five parts. **The page computes the total**
  from fixed weights (skills 40, experience 25, role 15, language 10, location & permit 10), so the % always matches the
  breakdown. Bands: ≥ 75 strong, 55–74 partial, < 55 weak.
- The Worker needs the secret `ANTHROPIC_API_KEY` (owner types it: `npx wrangler secret put ANTHROPIC_API_KEY` in
  `workers/canada-jobs-ai`). Each search is roughly one web-search call plus one scoring call, billed to that key.
- Started as a claude.ai artifact (2026-12-18) and moved here; the artifact's document library (uploaded files) was dropped.
- Preview: launch config `admin-static` → `http://localhost:5178/canada-jobs/` (sign-in needs the real auth domain; the
  Worker allows `http://localhost:5178` for CORS).
