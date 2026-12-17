# parle

Parle! — Québec (Canadian) French pronunciation coach, EN/TH UI. Live: `/parle/`. Ported from a claude.ai
artifact prototype (v0.1.0, one HTML file); the handoff note with the backlog lives outside the repo in
`C:\Temp\Parler\handoff-complete-parle-v0.1.0.md`.

## Layout

- `src/content.js` — `UNITS` (13 units, 65 phrases: `{ name, level, items: [[french, soundsLike, english, tip]] }`),
  `PAIRS` (minimal pairs), and `ORDER` (screen order, easy → hard by CEFR `level` A1–B2). **Append-only**: saved
  scores are keyed by array position (`"unit-item"`), so add units/items at the end and never reorder or remove;
  `test/content.test.js` guards the first seven. Phrases are written in words, no digits. Meanings and tips are
  English only; UI strings are EN/TH in `src/LangContext.jsx`.
- `src/grade.js` — pure scoring (word alignment + fuzzy similarity). Digits in what the recognizer heard are spelled
  out as French words first (`numberToFrench`, `8 h 30`, `-20`), so the number units score fairly. Tested in `test/grade.test.js` (`npm test`,
  Node's runner, no install). The deploy runs it.
- `src/speech.js` — Web Speech API: `speechSynthesis` out (prefers an fr-CA voice, else any French voice) and
  `SpeechRecognition`/`webkitSpeechRecognition` in (`lang="fr-CA"`, 5 alternatives, best one graded).
- `src/SpeakView.jsx`, `src/EarView.jsx` — the two tabs.
- `src/progress.js` — pure helpers (clean / max-merge best scores, pick the weakest phrase), tested in
  `test/progress.test.js`. `src/useProgress.js` — local + cloud progress and Google sign-in.
- `src/srs.js` — spaced repetition (pure, `test/srs.test.js`): per phrase `{ t, s, i, d }` (last attempt, score,
  interval days, due local day). ≥85% → gap ×2.5 (1, 3, 8, 20, 50, max 60 days); 50–84% → tomorrow; <50% → today.
  `dueList` = due phrases, weakest first. The first chip is "↻ Review · N" when something is due (else "★ Weakest
  phrase"); a review round's Next goes to the next due phrase.
- `src/firebase.js` — gstatic CDN Firebase, loaded with a **dynamic import** so the installed app still opens offline.
- `public/manifest.json` — PWA manifest with home-screen **shortcuts** (long-press the icon): `?go=weak` (weakest
  phrase), `?tab=speak`, `?tab=ear`. App.jsx reads them and then clears the query. iPhone ignores manifest
  shortcuts; it only gets the installed icon.
- Icons and the share picture (`public/og-image.png`, 1200x630) were made by Codex from `tools/codex-art-brief-icon.md`;
  `tools/art-v1/icon-master-1024.png` is the source to resize from. Never ship `.art-scratch-*` (gitignored).

## Data & auth

- Progress: `localStorage["parle-best"]` (`{"u-i": best %}`), `localStorage["parle-srs"]` (review schedule) and
  `localStorage["parle-pos"]` (last phrase).
- Signed in (Google, same Firebase project `pumgoda` as the other apps): `userParle/{uid}` =
  `{ best: map, srs?: map, updatedAt: number }`. Best scores are **max-merged**; review dates keep the latest attempt.
  No conflict prompt.
  Rule block "Parle!" in `firestore.rules` (owner-only, keys and map size bounded); deploy it with skill
  `deploy-firestore-rules` before the frontend, or sync fails with permission-denied.
- Sign-in also writes `userProfiles/{uid}` with `lastApp: 'Parle!'` like bill-splitter.

## Gotchas

- The score says whether the recognizer understood you, not accent detail. Recognizers often "correct" Québec
  forms (ben → bien), so casual phrases can score lower when said the Québec way.
- Chrome sends mic audio to Google for recognition; Safari to Apple. Firefox has no `SpeechRecognition`, so the
  app falls back to the text box + keyboard mic. The mic needs HTTPS or localhost.
- Whether audio sounds Québécois depends on the device having an fr-CA voice; the app says so when it doesn't.
- PWA via vite-plugin-pwa. **Auto-update like Cloudlingo/Wildlight**: the build writes `version.json` (the app version,
  vite.config.js); `src/registerPwaUpdate.js` checks it on open, on return to the front and every 5 min, then
  activates the new service worker and reloads with an "Updating…" bar (not while the mic is listening; once per version). `sw.js` must stay out of the
  Cloudflare edge cache; the site-wide "ends with /sw.js" Cache Rule already covers `/parle/sw.js`.
