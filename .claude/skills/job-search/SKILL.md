---
name: job-search
description: Run, verify and ship changes to the private job-search page (job search abroad by country, CV match score, application board; static, Firestore, owner-only) and its job-search-ai Worker. Use when editing anything under job-search/ or workers/job-search-ai/, or adding a country.
---

1. Read `job-search/CLAUDE.md` (data shape, countries, CV reading, Worker, score weights).
2. Edit `job-search/index.html` (markup + CSS) and `job-search/app.js` (module). Check the module parses:
   `node --check` on a copy saved as `.mjs`.
3. Adding a country: a new entry in `COUNTRIES` (ISO code as key) plus its key in `KNOWN`. Every official fact
   (permit names, rules, portals) must be checked on the government site first; say in the entry where it came from
   if it is not obvious.
4. Preview. Sign-in only works on the real auth domain, so test a copy: replace the three gstatic Firebase imports with
   stubs (`onAuthStateChanged` calls back with a fake user; `onSnapshot` keeps its callback; `setDoc` replays into it),
   and fake `fetch` for the Worker URL (`/search` → `{ jobs: [...] }`, `/score` → `{ matches: [{ i, breakdown, summary,
   matched, gaps, tips }] }`). Save as an untracked `_jstest/` in the repo root, serve it locally, delete it
   afterwards. Check 400 px and 1280 px, and switch the country to see the checklist and links change.
5. A change to the stored shape needs the `userJobSearch/{uid}` rule updated and deployed first (skill
   `deploy-firestore-rules`), then merge to `main`.
6. Worker changes: `cd workers/job-search-ai && npx wrangler deploy --dry-run` to check it bundles, then deploy (skill
   `deploy-worker`). Claude API code follows the `claude-api` skill (search on `claude-sonnet-5-5`, scoring on `claude-opus-5-5`, SDK `@anthropic-ai/sdk`,
   zod helper needs `zod/v4`). Secret `ANTHROPIC_API_KEY` is typed by the owner, never in code or chat.
7. After the deploy, check `https://pumbafluffycorgi.com/job-search/` returns 200 (trailing slash). Keep it off the
   landing page unless the owner asks.
