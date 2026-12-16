# montreal-french (release schedule)

Private production board for the owner's "Montreal French with Pumba" YouTube series: next release with countdown,
a release calendar (one card per release day: date tile, episode, status pill; cards wrap; one per row up to 700 px wide), editable episode cards (status, release date and time in Montreal, upload day in Bangkok, link; one column on phones) and
the upload plan (warns past 10 uploads a day, the limit YouTube enforced on the unverified @PumbaFluffyDaily). Live: `/montreal-french/`.

- **Static, no build**: `index.html`, plus the PWA files `manifest.webmanifest`, `sw.js` and `icons/` (Pumba on staircase
  green). `deploy.yml` copies the folder and stamps the commit into `sw.js`'s `VERSION`, so each deploy refreshes the
  installed app's cache. The service worker caches the page (network first), icons and the Firebase/Fonts CDN files;
  never sign-in or Firestore traffic.
- **Offline**: Firestore uses `persistentLocalCache` (IndexedDB, multi-tab), so the installed app opens with the last
  schedule and queues edits made offline.
- **Data**: one Firestore doc `montrealFrench/schedule` = `{ episodes: [...], uploads: [...], updatedAt }`. The rule lets only `isOwner()`
  read or write it, so any other Google account gets "This account can't open this page". Edits save the whole list
  (single owner, so no merge conflicts to handle).
- On first sign-in with no doc (checked against the server, not a cache) the page writes the season 1 plan (`SEASON1`).
  Entries added to `SEASON1` later (the intro, `ep00`, n 0, shown as "Intro") are appended once to a saved schedule.
- **Upload log** (`uploads`, `{ v, n, at }`, last 14 days): YouTube counts a deleted upload toward the daily limit, but
  the uploads list only shows videos that still exist, so replaced episodes used to drop out of "uploads today". Refresh
  from YouTube adds every video on the channel and never removes one; `SEED_UPLOADS` holds the copies deleted on
  13–14 Dec 2026, before the log existed. The figure is uploads per Bangkok day, with the last 24 h underneath (13
  uploads went through in under 24 h on 13–14 Dec, so the exact window YouTube uses is not known). If you replace an
  episode, press Refresh from YouTube before deleting the old copy, so the log keeps it.
- "Live" is never stored: a scheduled episode shows as live once its release time has passed.
- Release times are entered in Montreal time and stored as UTC ISO; `mtlToUtc()` handles daylight saving.
- Follows the shared theme (`localStorage["theme"]` plain string); `noindex`.
- Video files, scripts and the render pipeline are NOT in this repo: they live in the owner's Documents folder
  (user skill `montreal-french-videos`).
- Preview with launch config `admin-static` → `http://localhost:5178/montreal-french/` (sign-in needs the real auth domain).
- **YouTube connection** ("Connect YouTube" / "Disconnect" in the header): the Worker `montreal-french-youtube` (`workers/montreal-french-youtube`) keeps the owner's refresh token in KV and hands the page 1-hour access tokens (POST /token with the owner's Firebase ID token; anyone else gets 403), so the dashboard stays connected until disconnected or access is removed in the Google account. Connecting once: POST /start returns Google's consent URL (offline access, prompt=consent), Google returns to the Worker's GET /callback, which redirects back here with `?yt=connected|refused|failed`. Web OAuth client "Montreal French dashboard (YouTube)" in the pumgoda Cloud project: origins the site and `http://localhost:5178`, redirect URI `https://montreal-french-youtube.pbfluffygaming.workers.dev/callback`; its client secret exists only as the Worker secret GOOGLE_CLIENT_SECRET (Google no longer shows old secrets: to rotate, Add secret on the client and `npx wrangler secret put GOOGLE_CLIENT_SECRET --name montreal-french-youtube`, typed by the owner). The pumgoda consent screen is **In production** and shared with every app's Firebase sign-in: never switch it back to testing (testing mode also makes refresh tokens expire after 7 days). The youtube scope is not verified, so Google shows its "unverified app" notice (100-user lifetime cap, fine for one owner).
  The series lives on the brand channel **Pumba Fluffy Corgi (@PumbaFluffyDaily, UCjy_6zuTtSzofxaiQES68tA)**, playlist PLfcmum8PTRj0 (moved from @NitiPoE on 11 Dec 2026; the old copies there are private). Connecting must pick that channel on Google's account chooser, since the refresh token belongs to the channel chosen there.
  "Refresh from YouTube" reads the uploads list, matches titles ("Ep. N:" / "(Start here)"), fills links (a link to a video that is not on the connected channel is replaced by the title match, or cleared), upload day and status, and shows YouTube's release time per row. A different time is never overwritten: the row offers "Set on YouTube" (videos.update sending back every writable status field, after a confirm) or "Use YouTube's time". Uploading stays in Studio (API uploads from an unaudited project are locked private).
- **Account card**: the name in the header is a button; it shows the signed-in Google email and the connected YouTube channel (title and @handle, read on Refresh from YouTube), so a wrong account or channel is easy to spot.
- **Published episodes** (live ones) are folded into a "Published" bar at the top of the calendar and of the episode list (closed by default, open state kept in localStorage `mfPubOpen`), so the upcoming ones get the attention. Rows link to the video.
- **Flyer** ("Make a flyer"): canvas drawing of the current schedule as an Instagram post (1080x1350) or story (1080x1920, top and bottom 250 px kept clear for Instagram's bars), Download PNG or Share (system share sheet on phones). Art in `flyer/`: Mont-Royal background and the four cast "happy" poses, shrunk from the series art folder (~280 KB total). Fixed brand colours, not the theme. Footer: QR code `flyer/qr-playlist.svg` (the playlist URL, made with qrcode-generator, level M; regenerate if the playlist changes) and youtube.com/@PumbaFluffyDaily.
- **Year plan** (its own tab next to Schedule, 2026-12-17; tab kept in localStorage `mfTab` and `#year`): all 365 storyboard days from `year-plan.json`, one fold per month (open state in localStorage `mfYpOpen`). Each day has up to 5 content tags (Café, Food, Trip, Iconic place, With Orignal…; rules in the series folder's `year-plan-tags.cjs`), a tag filter and a search box. The production stage is a 5-step progress bar, not a tag: Planned, Scripted, Rendered, Ready (from the files, via `make-year-plan.cjs`), On YouTube (from the schedule or "Refresh from YouTube", remembered in `mfYearYt`). Regenerate with `node make-year-plan.cjs <repo>/montreal-french/year-plan.json`. Phones: the tag row scrolls sideways.
- **Montreal events** (section under Episodes): `EVENTS` in index.html lists real festival and holiday dates with the episode that celebrates each (state ok / moved / check = 2027 date not announced). An amber chip on a calendar card names the event running that day. Kept by hand: when the storyboard (series folder, `storyboard-data.cjs`) moves an event episode, or an organiser announces a date, update the row. Dates checked 2026-12-13.
