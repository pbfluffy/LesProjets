# montreal-french (release schedule)

Private production board for the owner's "Montreal French with Pumba" YouTube series: next release with countdown,
a 10-day release strip, an editable episode table (status, release time in Montreal, upload day in Bangkok, link) and
the upload plan (warns past 5 uploads a day, YouTube's limit for an unverified channel). Live: `/montreal-french/`.

- **Static, no build**: `index.html`, plus the PWA files `manifest.webmanifest`, `sw.js` and `icons/` (Pumba on staircase
  green). `deploy.yml` copies the folder and stamps the commit into `sw.js`'s `VERSION`, so each deploy refreshes the
  installed app's cache. The service worker caches the page (network first), icons and the Firebase/Fonts CDN files;
  never sign-in or Firestore traffic.
- **Offline**: Firestore uses `persistentLocalCache` (IndexedDB, multi-tab), so the installed app opens with the last
  schedule and queues edits made offline.
- **Data**: one Firestore doc `montrealFrench/schedule` = `{ episodes: [...], updatedAt }`. The rule lets only `isOwner()`
  read or write it, so any other Google account gets "This account can't open this page". Edits save the whole list
  (single owner, so no merge conflicts to handle).
- On first sign-in with no doc (checked against the server, not a cache) the page writes the season 1 plan (`SEASON1`).
  Entries added to `SEASON1` later (the intro, `ep00`, n 0, shown as "Intro") are appended once to a saved schedule.
- "Live" is never stored: a scheduled episode shows as live once its release time has passed.
- Release times are entered in Montreal time and stored as UTC ISO; `mtlToUtc()` handles daylight saving.
- Follows the shared theme (`localStorage["theme"]` plain string); `noindex`.
- Video files, scripts and the render pipeline are NOT in this repo: they live in the owner's Documents folder
  (user skill `montreal-french-videos`).
- Preview with launch config `admin-static` → `http://localhost:5178/montreal-french/` (sign-in needs the real auth domain).
