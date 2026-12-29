---
name: studio
description: Run, verify and ship changes to the static "Pumba's Office" page (the Montreal French team). Use when editing anything under studio/.
---

Read `studio/CLAUDE.md` first. Static page — no build.

## Run
`preview_start` with name `admin-static` (port 5178) → `http://localhost:5178/studio/`.

## Verify
- Room: right picture for the season and for Day/Night; labels and name plates never overlap (360, 492, 768, 1280 px; EN and TH; all four
  visiting pairs, which change every hour).
- Pause stops poses and tasks. Music needs a tap to start (autoplay rule); try all styles.
- With GitHub unreachable, "Latest changes" must fall back to the made-up tasks, not error. Commit titles are never
  shown, only the general lines in `CHANGES`; no tool or service names on the page.
- The landing page card shows the same room and friends.
- The page must never read or write `localStorage["theme"]`.

## Ship
Merge to `main` — `deploy.yml` copies the folder. New series pictures need the owner's OK first (they become public).
