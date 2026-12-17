---
name: parle
description: Run, verify and ship changes to Parle! (Québec French pronunciation coach, speech in/out). Use when editing anything under parle/.
---

Read `parle/CLAUDE.md` first.

## Run
`preview_start` with name `parle` (port 5175) → `http://localhost:5175/parle/`.

## Verify
- `npm test` in `parle/` after touching `src/grade.js`.
- Speak tab: Listen / Slowly / Word by word, type a phrase in the box and Check (green/orange/red words, score,
  best-score dots). The mic button only shows where `SpeechRecognition` exists (Chrome, Edge, Safari); the preview
  browser can't grant a mic, so test the real mic on a phone.
- Ear training: answer, tally, replay both words, next pair.
- EN/TH toggle and dark mode.

## Ship
1. `npm run build`, `npm test`, then the ESLint `no-undef` gate (root `CLAUDE.md`).
2. Merge to `main` (static frontend only; no rules or Worker).
