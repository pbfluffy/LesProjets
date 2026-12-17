# parle

Parle! — Québec (Canadian) French pronunciation coach, EN/TH UI. Live: `/parle/`. Ported from a claude.ai
artifact prototype (v0.1.0, one HTML file); the handoff note with the backlog lives outside the repo in
`C:\Temp\Parler\handoff-complete-parle-v0.1.0.md`.

## Layout

- `src/content.js` — `UNITS` (7 units, 37 phrases: `[french, soundsLike, english, tip]`) and `PAIRS` (minimal pairs).
  Meanings and tips are English only; UI strings are EN/TH in `src/LangContext.jsx`.
- `src/grade.js` — pure scoring (word alignment + fuzzy similarity). Tested in `test/grade.test.js` (`npm test`,
  Node's runner, no install). The deploy runs it.
- `src/speech.js` — Web Speech API: `speechSynthesis` out (prefers an fr-CA voice, else any French voice) and
  `SpeechRecognition`/`webkitSpeechRecognition` in (`lang="fr-CA"`, 5 alternatives, best one graded).
- `src/SpeakView.jsx`, `src/EarView.jsx` — the two tabs.

## Data

No Firebase yet. Progress is per browser: `localStorage["parle-best"]` (`{"u-i": best %}`) and
`localStorage["parle-pos"]` (last phrase).

## Gotchas

- The score says whether the recognizer understood you, not accent detail. Recognizers often "correct" Québec
  forms (ben → bien), so casual phrases can score lower when said the Québec way.
- Chrome sends mic audio to Google for recognition; Safari to Apple. Firefox has no `SpeechRecognition`, so the
  app falls back to the text box + keyboard mic. The mic needs HTTPS or localhost.
- Whether audio sounds Québécois depends on the device having an fr-CA voice; the app says so when it doesn't.
- No PWA/service worker yet (backlog), so no stale-cache issues on deploy.
