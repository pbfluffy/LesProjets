# studio ("Pumba's Office")

Static ambient page: the six friends of "Montreal French with Pumba" as the tech team that builds it. Live: `/studio/`.
`README.md` has the details.

- **Plain static HTML/CSS/JS, not Vite.** `deploy.yml` just copies the folder. No npm build. Bump `?v=` on both files in
  `index.html` when you change `office.css` or `office.js`.
- `DOGS` in `office.js` holds each friend's role, job line and tasks (EN/TH). Pumba and Gigi are always in the room; two of the other
  four (`FRIENDS`) change every hour (`PLACE`).
- `assets/room/` = the same apartment in 6 looks, picked by `roomName()` (season and day/night). `assets/crew/<who>-<pose>.webp` = 9 poses
  each. They are **small copies of private series art, made public with the owner's OK (29 Dec 2026)**: ask before adding more.
- **Privacy (owner's rule, 29 Dec 2026):** the page never names the tools or services behind the project, and never shows work titles.
  "Latest changes" reads this repo's commit titles only to pick a general line from `CHANGES`; a title that matches nothing isn't shown.
  The `skills` tags stay general too. If GitHub doesn't answer, the made-up tasks fill the list.
- **Break time (31 Dec 2026):** when no work is going on, the team sleeps, sits or has a drink (`rest()`). The page asks `/studio/status`, a yes/no
  answered by the `workers/claude-progress` Worker on this site's own address: never more than `{ working }`. No answer = they work as usual.
  `/studio/?rest` shows the break at any time.
- Labels in the room may never overlap: check 360, 492, 768 and 1280 px, EN and TH, day and night, and all four visiting pairs.
- Day/night is the page's own (`pco.time`): never read or write `localStorage["theme"]`.
- The landing page card (`index.html` in the root, `.studio-widget`) uses the same pictures and the same season rule.
- `worklog-worker.js` is an old Cloudflare Worker the page no longer calls.
- Preview with launch config `admin-static` → `http://localhost:5178/studio/`.
