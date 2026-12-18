---
name: canada-jobs
description: Run, verify and ship changes to the private canada-jobs page (Canada job search, CV match score, application board; static, Firestore, owner-only) and its canada-jobs-ai Worker. Use when editing anything under canada-jobs/ or workers/canada-jobs-ai/.
---

1. Read `canada-jobs/CLAUDE.md` (data shape, CV reading, Worker, score weights).
2. Edit `canada-jobs/index.html` (markup + CSS) and `canada-jobs/app.js` (module). Check the module parses:
   `node --check` on a copy saved as `.mjs`.
3. Preview. Sign-in only works on the real auth domain, so test a copy: replace the three gstatic Firebase imports with
   stubs (`onAuthStateChanged` calls back with a fake user; `onSnapshot` keeps its callback; `setDoc` replays into it),
   and fake `fetch` for the Worker URL (`/search` → `{ jobs: [...] }`, `/score` → `{ matches: [{ i, breakdown, summary,
   matched, gaps, tips }] }`). Save as an untracked `_cjtest/` in the repo root, serve with `admin-static` →
   `http://localhost:5178/_cjtest/`, delete it afterwards. Check 400 px and 1280 px.
4. A change to the stored shape needs the `userCanadaJobs/{uid}` rule updated and deployed first (skill
   `deploy-firestore-rules`), then merge to `main`.
5. Worker changes: `cd workers/canada-jobs-ai && npx wrangler deploy --dry-run` to check it bundles, then deploy (skill
   `deploy-worker`). Claude API code follows the `claude-api` skill (model `claude-opus-5-5`, SDK `@anthropic-ai/sdk`,
   zod helper needs `zod/v4`). Secret `ANTHROPIC_API_KEY` is typed by the owner, never in code or chat.
6. After the deploy, check `https://pumbafluffycorgi.com/canada-jobs/` returns 200 (trailing slash). Keep it off the
   landing page unless the owner asks.
