# job-search (Job search abroad)

The owner's private job-search workspace for working abroad: find current postings in a chosen country, score each
one against the CV as a match % with the reasons, track applications on a board, keep a profile and a per-country
readiness checklist. Live: `/job-search/`. **Not on the landing page** (owner's choice, 2026-12-18); `noindex`.
Started for Canada; made country-neutral before launch because the owner may look at Singapore or elsewhere later.

- **Static, no build**: `index.html` (markup + CSS) and `app.js` (Firebase module). `deploy.yml` copies both and stamps
  the commit into `app.js?v=dev`. No service worker.
- **Countries**: `COUNTRIES` in `app.js` holds, per country, the checklist, official links, extra scam warnings, the
  search's source hint and the permit wording. Today: `CA` (Canada), `SG` (Singapore) and `OTHER` (any other country,
  typed by name, generic checklist). To add one, copy an entry, check every official fact on the government site, and
  add its key to `KNOWN`. Keys are ISO 3166 codes: the Worker passes them to web search to localise results.
- **Owner only**: Google sign-in (same flow as montreal-french). The rule `userJobSearch/{uid}` lets only `isOwner()`
  read/write their own doc, because it holds CV text. Any other account gets "This account can't open this page".
- **Data**: `userJobSearch/{uid}` = `{ profile: { country, countryOther, roles, cities, status, years, langs, salary,
  start, skills }, done: { "<CODE>_<item>": bool }, cv: { text, from, day }, search: { country, role, where, at,
  results[≤10] }, updatedAt }`, written with `setDoc(..., { merge: true })`. Checklist ticks are per country
  (`CA_noc`, `SG_pass`, `OTHER_permit`). Tracked jobs in `userJobSearch/{uid}/jobs/{id}` (`title, company, country,
  city, stage, visa, salary, date, url, desc, notes, match, created, updated`). New fields need the rule's `hasOnly`
  lists updated and deployed first.
- **CV**: the PDF/text file is read in the browser with pdf.js (cdnjs 3.11.174, loaded on demand; its worker script is
  loaded as a plain script so it runs on the main thread, since a cross-origin Worker is blocked). Only the text is
  saved (≤ 60k chars). The file itself is never uploaded: there is no Firebase Storage in this project.
- **Search and scoring**: Worker `job-search-ai` (`workers/job-search-ai`), owner's Firebase ID token required.
  `/search` = Claude Sonnet 5.5 with at most 5 web searches (cheaper; owner's choice), sent only country / role / place / skill keywords (never the
  CV: search terms reach outside search providers). `/score` = Claude Opus 5.5, structured output with five parts, judged as a
  recruiter in the job's country. **The page computes the total** from fixed weights (skills 40, experience 25, role
  15, language 10, location & permit 10), so the % always matches the breakdown. Bands: ≥ 75 strong, 55–74 partial,
  < 55 weak.
- The Worker needs the secret `ANTHROPIC_API_KEY` (owner types it: `npx wrangler secret put ANTHROPIC_API_KEY` in
  `workers/job-search-ai`). Each search is one web-search call plus one scoring call, billed to that key: estimated US$0.20-0.40
  (scoring one saved job ~$0.05-0.10). Models and the search cap are constants at the top of the Worker.
- **Daily job agent** (added 2026-12-18): the Worker's Cron Trigger runs hourly; once the owner's chosen local hour
  has passed (weekdays or every day), each run does at most ONE saved search (≤ 3) + scoring, so a run is never
  heavier than one search from the page. Each search runs at most once a day and is marked done before calling
  Claude, so a failure is not retried and billed every hour. New postings at or above the minimum score go to the
  "Found by your agent" box (≤ 40); seen postings are remembered (≤ 600) so nothing shows twice. It never applies or
  sends anything. Storage: Workers KV binding `AGENT` (keys `cfg`, `state`, `inbox`, `seen`), not Firestore,
  because the cron has no signed-in user; that means **a second copy of the CV text lives in KV while the agent is
  on**. `/agent/off` deletes all four keys, and removing the CV on the page turns the agent off too. Saving the CV
  or profile re-sends them (`syncAgent`). Cost ≈ US$0.20–0.40 per search run.
- History: started as a claude.ai artifact (2026-12-18); briefly named canada-jobs (`userCanadaJobs`, Worker
  `canada-jobs-ai`) before launch, with no data saved under those names.
- Preview: launch config `admin-static` → `http://localhost:5178/job-search/` (sign-in needs the real auth domain; the
  Worker allows `http://localhost:5178` for CORS).
