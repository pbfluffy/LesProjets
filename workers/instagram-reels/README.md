# instagram-reels

Posts the Montreal French quiz Shorts to Instagram as Reels, one per day on the days in `schedule.json` (each one day
after the Short goes live on YouTube), at 15:00 Montreal. How it works and why: the header of `worker.js`.

Check it any time at `<PUBLIC_URL>/status`. That shows each Reel as waiting, processing, done, or skipped (with the reason).

## One-time setup

### Owner (needs your Instagram and Meta sign-ins; Claude never sees tokens)

1. In the Instagram app: **Settings → Account type and tools → Switch to professional account → Creator** (or Business).
   This is free, and the account must be public. Only professional accounts can post through the API.
2. On developers.facebook.com: **My Apps → Create app → Other → Business**, then add the product **Instagram**.
   Choose **"API setup with Instagram login"**. You don't need a Facebook Page.
3. In that product's setup, under **Generate access tokens**, add your Instagram account, then click **Generate token** and sign in.
   This gives a long-lived token (60 days), and the page also shows the account's **Instagram user id**.
   The app stays in Development mode. That is fine for posting to your own account, so there's no App Review.
   Permissions needed: `instagram_business_basic` and `instagram_business_content_publish`.
4. In a terminal, in this folder, run this and paste the token at the prompt (not in chat):
   `npx wrangler secret put IG_TOKEN`
5. Send Claude the **Instagram user id**. It's a public number, not a secret.

### Claude (after you approve the deploy)

1. `npx wrangler kv namespace create REELS` and put its id into `wrangler.toml`.
2. Put `IG_USER_ID` and the Worker's address (`PUBLIC_URL`) into `wrangler.toml`.
3. `npx wrangler deploy`, then `./upload-media.sh` (puts the mp4s in KV), then check `/status` and `/media/<file>`.
4. First run with `DRY_RUN = "1"`, then switch it to `"0"` and deploy again. From then on, the Reels go out by themselves.

## Adding more Reels and carousels

Add rows to `schedule.json` (`date` = the day after the YouTube Short, `file`, `caption`), run `./upload-media.sh`,
then `npx wrangler deploy`. Keep captions under 2,200 characters with 3–5 hashtags.

A **carousel** row is `{ date, file: "<id>", images: ["<id>-01.jpg", …], caption }` (2–10 JPEGs; Instagram takes no PNG).
The pictures come from the series folder (`node make-carousels.mjs` → `promo/carousels/<id>/NN.jpg`); `upload-media.sh` puts them in
KV as `media:<id>-NN.jpg` and skips files already there. The Worker makes one container per picture, then the carousel,
and publishes it on the next 15-minute run. Two rows on one day both go out that afternoon, one after the other.

A **feed picture** row is `{ date, file: "p01-name.jpg", caption }`: one JPEG (4:5 to 1.91:1, ours are 1080x1350, 8 MB at most) from
the series folder's `promo/feed/`. It stays on the profile, goes out in one run and may be up to 2 days late.

A **story** row is `{ date, file: "s01-name.jpg", story: true, utc: "08:30", title }`: one 1080x1920 JPEG from the series folder's
`promo/stories/` (`node make-story.mjs`). The API can't add link, poll or quiz stickers. A story goes out in one run and is
never posted on a later day. Any row can set `utc` ("HH:MM", on a quarter hour; `date` is the Montreal day); without it, 20:00 UTC.

## The token (learned 2026-12-22)

Meta's **Unified login** setup gives a Facebook-login token (it starts with EAA). Only graph.facebook.com accepts it,
and the Worker picks that host by itself. Unlike Instagram-login tokens, it can't renew itself without the app
secret, so it lasts until it expires. To see when, paste it into Meta's Access Token Debugger
(developers.facebook.com/tools/debug/accesstoken). If it says about 1 hour, click **Extend Access Token** (60 days) and
put the new one in with `npx wrangler secret put IG_TOKEN`. `/status?check=1` shows whether the token works,
whose account it is and which permissions it has. It needs `instagram_content_publish`.

The token in use is a **System User** token with **Expires: Never** (the owner checked it in the debugger on 2026-12-22), so
there is nothing to renew. It stops working only if the system user, its access or the app is removed in Meta.

## Limits worth knowing

- Instagram accepts Reels of 3 s–15 min, 9:16, MP4 (H.264/AAC). Our Shorts are 1080x1920, 14–17 s.
- Instagram allows at most 50 API posts per account in 24 h. We post 1 a day.
- An Instagram-login token (IGAA…) is renewed in KV every 7 days. A Facebook-login token (EAA…, what Unified login gives)
  is not, so renew it by hand before it expires (see "The token" above).
- If a day is missed, that Reel is still posted up to 2 days late, then skipped. `/status` shows why.

## Numbers for the dashboard

`POST /numbers` (private: the owner's Firebase ID token, anyone else gets 403) returns followers, likes and comments for the dashboard's Performance
tab. Views and reach appear once the token also has `instagram_manage_insights`; until then the Worker asks once, is refused, and leaves them out.
