---
name: montreal-french
description: Run, verify and ship changes to the private montreal-french release-schedule page (static, Firestore, owner-only, YouTube connection, Instagram flyer). Use when editing anything under montreal-french/.
---

1. Read `montreal-french/CLAUDE.md` (data shape, YouTube connection, flyer, service worker).
2. Edit `montreal-french/index.html` (one file: CSS, render code, Firebase module script). Files are CRLF: node edits need
   `\r?\n`-aware matching, and `sed -i` in Git Bash can strip the CRs (`file index.html` should still say CRLF). After any sed, run `sed -i 's/\r*$/\r/' <file>` before
   committing, and don't chain the commit after `file ... | grep CRLF` (no match silently stops the chain).
3. Check the scripts parse (`node -e` with `new Function` on each non-module script; the module script: `node --check` on a
   copy saved as `.mjs`).
4. Preview. Sign-in only works on the real auth domain, so test a copy instead: strip the three gstatic Firebase imports and
   put stubs in their place (`onAuthStateChanged` calls back with a fake user; `onSnapshot` keeps its callback and `setDoc`
   replays the saved doc into it), seed `window.__data`, set `YT_CLIENT_ID` to any string, and fake `window.google` plus
   `fetch` for `googleapis.com` (channels with `snippet` {title, customUrl} → uploads playlist → playlistItems → videos; echo
   PUTs) and `confirm`. Give the fake user an `email` so the header account card has something to show. Save it as
   an untracked `_mftest/index.html` (with `flyer/` copied) in the repo root, serve with `admin-static` →
   `http://localhost:5178/_mftest/`, and delete the folder afterwards.
5. Check at **492 px** (the owner's phone) and at 1280 px: calendar one card per row up to 700 px, episode cards with nothing
   past the edge, flyer post and story (show the PNG full size to read it). The owner looks at it on the phone, so phone
   layout matters most.
6. A change to the stored shape needs the `montrealFrench/{docId}` rule in `firestore.rules` updated and deployed first
   (skill `deploy-firestore-rules`), then merge to `main`.
7. After the deploy, check `https://pumbafluffycorgi.com/montreal-french/` has the change (curl), then in the owner's Chrome:
   the service worker fetches the page with `cache: no-cache`, but an older installed worker can need two loads.

YouTube connection: tokens come from the Worker `montreal-french-youtube` (skill `deploy-worker`; fake its /token and /start in the test copy). Web OAuth client "Montreal French dashboard (YouTube)" in the pumgoda Cloud project (origins: the site and
`http://localhost:5178`). The pumgoda consent screen is In production and shared by every app's Firebase sign-in: never move it
back to testing. Never call `videos.update` without sending back every writable status field (it clears the rest).
Channel: the series is on **@PumbaFluffyDaily** (UCjy_6zuTtSzofxaiQES68tA, playlist PLfcmum8PTRj0) since 2026-12-11; the old
@NitiPoE copies are private. Refresh from YouTube trusts a stored link only if the video is on the connected channel (otherwise
the title match replaces it, or it is cleared), and for a public video whose planned release is still ahead it takes YouTube's
publish time, so it shows Live. The header name opens an account card (signed-in email + connected channel from
`channels?part=snippet`): the quick answer to "which account or channel is this?".
If the playlist changes, regenerate `flyer/qr-playlist.svg` with `qrcode-generator` (installed in `bill-splitter/node_modules`).
