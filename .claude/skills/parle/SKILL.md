---
name: parle
description: Run, verify and ship changes to Parle! (Québec French pronunciation coach: speech in/out, CEFR-levelled units, spaced repetition, Google sync, self-updating PWA). Use when editing anything under parle/, adding phrases or units, or changing its userParle Firestore rule.
---

Read `parle/CLAUDE.md` first. Live at `https://pumbafluffycorgi.com/parle/`. **Never add Parle! to the landing page**
(`index.html`) or suggest it: the owner doesn't want a card there.

## Run
`preview_start` with name `parle` (port 5175) → `http://localhost:5175/parle/` (vite dev: no service worker).
To test the PWA, auto-update or shortcuts, use a production build (`npm run build`). The preview browser can only
serve folders inside the session's checkout, so copy `dist/` to `<checkout>/parle/` and use `admin-static` (5178).
Remove that copy afterwards, and don't let the session's working folder move into it.

## Adding content (`src/content.js`)
- **Append-only.** Saved scores and review dates are keyed by position (`"unitIndex-itemIndex"`, in localStorage
  and Firestore). Add units and items at the END; never reorder, insert or delete. `test/content.test.js` pins the
  first seven unit names; extend it when you add units.
- Each unit has a CEFR `level` (A1–B2). The screen order is `ORDER` (easy → hard), not array order.
- Item = `[french, soundsLike, english, tip]`. Write phrases in words, never digits (the test checks this);
  recognizers return digits, and `grade.js` spells them out (`numberToFrench`, `8 h 30`, `-20`).
- Use real Québec usage and say so in the tip (piasse, pour apporter, char, -tu questions, ts/dz before i/u).

## Verify
- `npm test` in `parle/` (Node's runner, no install): scoring, numbers, content shape, progress merge, spaced
  repetition (`test/srs.test.js`) and the mic listener with a fake recognizer (`test/listen.test.js`).
- Speak tab: Listen / Slowly / Word by word; type a phrase in the box and Check (coloured words, score, dots,
  "Next review…" note). The preview browser blocks the mic: you can only check the "blocked" fallback there,
  so real speech must be tested on a phone.
- Spaced repetition: seed `localStorage["parle-srs"]` with due entries (`{ t, s, i, d }`, `d` = `dayOf(now)` or
  less, see `src/srs.js`) and reload. The first chip must read "↻ Review · N"; Review → Next walks the due phrases
  weakest first, then shows "All reviews done". With nothing due, the chip is "★ Weakest phrase" again.
- Shortcuts: `/parle/?go=weak` (due review first, else weakest) and `/parle/?tab=ear`.
- Auto-update: serve a CI-style build (`GITHUB_ACTIONS=true npm run build`, no "+" in the version), load it, then
  raise the served `version.json` and touch `sw.js`. When the page is brought to the front it must show
  "Updating…" and reload once.
- Ear training, EN/TH, dark mode at 375×812.
- Sign-in: Claude can't complete the Google popup. Ask the user to sign in, then check `userParle/{uid}`.

## Ship
1. `npm run build`, `npm test`, then the ESLint `no-undef` gate (root `CLAUDE.md`).
2. If `firestore.rules` changed (new field in `userParle`): ask the user, deploy rules **first** (skill
   `deploy-firestore-rules`), then merge. Otherwise signed-in saves fail with permission-denied. Keep new fields
   optional in the rule so older open copies can still save.
3. Squash-merge, watch the Pages deploy, then check the live `version.json` matches the bundle's version.
   Open copies update themselves; the owner's phone shows "Updating…" on the next open.
