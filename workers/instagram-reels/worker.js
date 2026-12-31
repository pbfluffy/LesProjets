// instagram-reels — posts the Montreal French quiz Shorts to Instagram as Reels, one a day, on the days in schedule.json.
//
// Why a Worker: Instagram's Content Publishing API only takes a video by public URL, and a Reel is published in two
// steps (create a container, wait until Instagram has processed the video, then publish it). Processing takes from
// seconds to a few minutes, so the cron runs every 15 minutes and each run in a post's own hour moves it one step on.
// That hour starts at 20:00 UTC (15:00 Montreal in winter), or at the row's own `utc` time, e.g. "08:30":
//   no container yet          -> POST /<ig-user>/media (media_type=REELS, video_url, caption) and remember its id
//   container IN_PROGRESS     -> wait for the next run
//   container FINISHED        -> POST /<ig-user>/media_publish, remember the media id: done
//   container ERROR / EXPIRED -> forget it so the next run starts over (at most 3 tries a Reel, then it is skipped)
// A Reel whose day was missed (Worker down, token expired) is still posted up to 2 days late, never later.
//
// Feed pictures ({ file: "p01-name.jpg", caption }) are one JPEG that stays on the profile, 4:5 to 1.91:1. Like stories they
// go out in a single run; like Reels they may be up to 2 days late.
//
// Stories ({ file: "x.jpg", story: true, utc, title }) are one 1080x1920 JPEG, live for 24 h. The API can't add stickers or
// links to them. They go out in a single run (a picture is ready in seconds) and are never posted on a later day.
//
// Private route: POST /numbers with the owner's Firebase ID token -> followers, likes, comments (and views, reach once the token
// has instagram_manage_insights) for the Performance tab of the dashboard. Anyone else gets 403. Read only.
//
// Public routes (all GET, nothing secret in them):
//   /media/<file>.mp4   the video, read from KV. Instagram downloads it from here, so it must stay public.
//   /status[?check=1]   the schedule with each Reel's state (no token, no ids beyond Instagram's own media ids)
//
// Storage: KV namespace REELS
//   media:<file>.mp4    the video bytes (put there by upload-media.sh)
//   token               the current long-lived Instagram token, renewed here every 7 days
//   state:<file>        { step, container, media, tries, at, error }
// Secret (typed by the owner, never in code, toml, chat or git):
//   npx wrangler secret put IG_TOKEN    the first long-lived token from the Meta app ("Instagram API with Instagram
//                                       login"). Long-lived tokens live 60 days; the Worker renews its KV copy weekly,
//                                       so the secret only matters until the first renewal or if KV is wiped.
// Vars (public, in wrangler.toml): IG_USER_ID (the Instagram professional account id), PUBLIC_URL (this Worker's
// own https address), DRY_RUN ("1" logs what it would do and calls nothing at Instagram).

import SCHEDULE from './schedule.json' with { type: 'json' }; // the 'with' lets the test in workers/test load this file in plain Node
import { firebaseUid } from '../shared/firebaseUser.js';

const OWNER_UID = 'HfksT06CgFUkZ9s4vrzEGs85O562'; // same id as in montreal-french/index.html

// Meta's 'Unified login' setup hands out Facebook-login tokens (EAA…), which only graph.facebook.com accepts; the older
// 'Instagram login' setup gives Instagram tokens (IGAA…) for graph.instagram.com. Same endpoints on both for publishing.
const isFb = (tok) => tok.startsWith('EAA');
const graphBase = (tok) => (isFb(tok) ? 'https://graph.facebook.com' : 'https://graph.instagram.com') + '/v23.0';
const ZONE = 'America/Toronto';           // same clock as the YouTube releases
const LATE_DAYS = 2;                       // a missed Reel is still posted this many days late
const MAX_TRIES = 3;
const RENEW_EVERY = 7 * 86400000;

// The montreal-french dashboard reads /status from the browser. It holds nothing secret (the schedule is public
// once posted), but only our own pages need it, so only they get the CORS header.
const ORIGINS = ['https://pumbafluffycorgi.com', 'http://localhost:5178'];
const json = (data, status = 200, origin = '') => new Response(JSON.stringify(data, null, 1), {
  status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store',
    ...(ORIGINS.includes(origin) ? { 'access-control-allow-origin': origin, vary: 'Origin' } : {}) },
});

// "2026-12-23" for a moment, in Montreal's calendar.
const dayOf = (ms) => new Intl.DateTimeFormat('en-CA', { timeZone: ZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(ms));
const daysBetween = (a, b) => Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 86400000);

async function getState(env, file) { return (await env.REELS.get('state:' + file, 'json')) || { step: 'waiting', tries: 0 }; }
async function putState(env, file, s) { await env.REELS.put('state:' + file, JSON.stringify({ ...s, at: new Date().toISOString() })); }

// The token Instagram accepts now: the KV copy, else the secret. Renewed in place once a week.
async function token(env, now) {
  let t = await env.REELS.get('token', 'json');
  if (!t && env.IG_TOKEN) { t = { value: env.IG_TOKEN.trim(), renewed: 0 }; }
  if (!t) throw new Error('no token: run `npx wrangler secret put IG_TOKEN`');
  // Only Instagram tokens renew themselves; a Facebook token is used until it expires (see /status?check=1 for the date).
  if (!isFb(t.value) && now - (t.renewed || 0) > RENEW_EVERY && env.DRY_RUN !== '1') {
    const r = await fetch('https://graph.instagram.com/refresh_access_token?grant_type=ig_refresh_token&access_token=' + encodeURIComponent(t.value));
    const d = await r.json().catch(() => ({}));
    if (r.ok && d.access_token) { t = { value: d.access_token, renewed: now }; await env.REELS.put('token', JSON.stringify(t)); }
    else console.log('token renewal failed', r.status, d.error && d.error.message);   // keep the old one; it still has days left
  }
  return t.value;
}

// One call to the Graph API. The token goes in the body or header, never in a logged URL.
async function graph(env, tok, method, path, params) {
  const url = graphBase(tok) + path;
  const r = method === 'GET'
    ? await fetch(url + '?' + new URLSearchParams(params), { headers: { Authorization: 'Bearer ' + tok } })
    : await fetch(url, { method, headers: { Authorization: 'Bearer ' + tok, 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(params) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || d.error) throw new Error('Instagram ' + path.split('/').pop() + ': ' + r.status + ' ' + ((d.error && d.error.message) || '').slice(0, 200));
  return d;
}

// The Reel that is due now: the oldest not-done entry whose day has come, at most LATE_DAYS old.
const kindOf = (item) => (item.story ? 'story' : item.images ? 'carousel' : /\.jpe?g$/i.test(item.file) ? 'picture' : 'reel');
const DEFAULT_UTC = '20:00';
const WINDOW_MIN = 60;                     // runs from a row's time until this many minutes later may work on it
function inWindow(item, now) {
  const [h, m] = (item.utc || DEFAULT_UTC).split(':').map(Number), d = new Date(now);
  const since = d.getUTCHours() * 60 + d.getUTCMinutes() - (h * 60 + m);
  return since >= 0 && since < WINDOW_MIN;
}
async function dueReel(env, today, now) {
  for (const item of [...SCHEDULE].sort((a, b) => a.date.localeCompare(b.date))) {
    const late = daysBetween(item.date, today);
    if (late < 0) break;
    if (!inWindow(item, now)) continue;
    const s = await getState(env, item.file);
    if (s.step === 'done' || s.step === 'skipped') continue;
    const max = item.story ? 0 : LATE_DAYS;
    if (late > max) { await putState(env, item.file, { ...s, step: 'skipped', error: 'missed its day' + (max ? ' by more than ' + max + ' days' : '') }); continue; }
    return { item, s };
  }
  return null;
}

async function step(env, now) {
  const today = dayOf(now), due = await dueReel(env, today, now);
  if (!due) return 'nothing due on ' + today;
  const { item } = due; let { s } = due; const dry = env.DRY_RUN === '1';
  // A schedule row is a Reel ({ file: "x.mp4" }) or a carousel ({ file: "<id>", images: ["<id>-01.jpg", …] }, 2–10 JPEGs).
  const base = env.PUBLIC_URL.replace(/\/$/, '') + '/media/', videoUrl = base + item.file;
  const need = item.images || [item.file], kind = kindOf(item), quick = kind === 'story' || kind === 'picture';
  if (dry) return 'DRY RUN: would ' + (s.container ? 'check container of ' : 'create a ' + kind + ' for ') + item.file;
  for (const m of need) if (!(await env.REELS.list({ prefix: 'media:' + m })).keys.length) { await putState(env, item.file, { ...s, step: 'skipped', error: m + ' not uploaded to KV' }); return 'missing ' + m; }
  const tok = await token(env, now);
  try {
    if (!s.container) {
      let c;
      if (item.story) c = await graph(env, tok, 'POST', '/' + env.IG_USER_ID + '/media', { media_type: 'STORIES', image_url: videoUrl });
      else if (kind === 'picture') c = await graph(env, tok, 'POST', '/' + env.IG_USER_ID + '/media', { image_url: videoUrl, caption: item.caption });
      else if (item.images) {
        // One container per picture, then the carousel container that holds them. Pictures are ready at once, so the
        // next run (15 min later) normally finds the carousel FINISHED and publishes it.
        const kids = [];
        for (const m of item.images) kids.push((await graph(env, tok, 'POST', '/' + env.IG_USER_ID + '/media', { image_url: base + m, is_carousel_item: 'true' })).id);
        c = await graph(env, tok, 'POST', '/' + env.IG_USER_ID + '/media', { media_type: 'CAROUSEL', children: kids.join(','), caption: item.caption });
      } else c = await graph(env, tok, 'POST', '/' + env.IG_USER_ID + '/media', { media_type: 'REELS', video_url: videoUrl, caption: item.caption, share_to_feed: 'true' });
      s = { ...s, step: 'processing', container: c.id, tries: (s.tries || 0) + 1, error: null };
      await putState(env, item.file, s);
      if (!quick) return 'container made for ' + item.file;
    }
    let c = await graph(env, tok, 'GET', '/' + s.container, { fields: 'status_code,status' });
    // A single picture is ready in seconds: wait here (20 s at most) so it goes out on time, not 15 minutes later.
    for (let i = 0; quick && c.status_code === 'IN_PROGRESS' && i < 5; i++) {
      await new Promise((r) => setTimeout(r, 4000));
      c = await graph(env, tok, 'GET', '/' + s.container, { fields: 'status_code,status' });
    }
    if (c.status_code === 'FINISHED') {
      const p = await graph(env, tok, 'POST', '/' + env.IG_USER_ID + '/media_publish', { creation_id: s.container });
      // The permalink lets the dashboard link straight to the Reel. Not worth failing a published Reel over.
      const link = await graph(env, tok, 'GET', '/' + p.id, { fields: 'permalink' }).then((x) => x.permalink || null, () => null);
      await putState(env, item.file, { ...s, step: 'done', media: p.id, link, error: null });
      return 'published ' + item.file;
    }
    if (c.status_code === 'ERROR' || c.status_code === 'EXPIRED') {
      const tries = s.tries || 0, next = tries >= MAX_TRIES ? 'skipped' : 'waiting';
      await putState(env, item.file, { step: next, tries, container: null, error: (c.status || c.status_code).slice(0, 200) });
      return item.file + ' failed at Instagram: ' + (c.status || c.status_code);
    }
    return item.file + ' still processing (' + c.status_code + ')';
  } catch (e) {
    await putState(env, item.file, { ...s, error: String(e.message).slice(0, 300) });
    throw e;
  }
}

// The numbers on the profile and its newest posts. Stories are not in Instagram's media list. Views and reach need a permission the
// token may not have: the first refusal ends the asking, and the page then shows likes and comments only.
const INSIGHT_POSTS = 20; // one request each, and a Worker may make 50 per call
export async function numbers(env, now = Date.now()) {
  const tok = await token(env, now);
  const [me, list] = await Promise.all([
    graph(env, tok, 'GET', '/' + env.IG_USER_ID, { fields: 'followers_count,media_count' }),
    graph(env, tok, 'GET', '/' + env.IG_USER_ID + '/media', { fields: 'id,caption,media_type,media_product_type,permalink,timestamp,like_count,comments_count', limit: '40' }),
  ]);
  const posts = (list.data || []).map((m) => ({ id: m.id, title: (m.caption || '').split('\n')[0].slice(0, 140), link: m.permalink || '', at: m.timestamp || '',
    kind: m.media_product_type === 'REELS' ? 'Reel' : m.media_type === 'CAROUSEL_ALBUM' ? 'Carousel' : 'Picture',
    likes: m.like_count ?? null, comments: m.comments_count ?? null, views: null, reach: null }));
  const ask = async (p) => {
    const r = await graph(env, tok, 'GET', '/' + p.id + '/insights', { metric: 'views,reach' });
    for (const x of r.data || []) if (x.name === 'views' || x.name === 'reach') p[x.name] = x.values?.[0]?.value ?? null;
  };
  let insights = false;
  if (posts.length) {
    try { await ask(posts[0]); insights = true; } catch (e) { console.log('numbers: no views or reach,', e.message); }
    if (insights) await Promise.all(posts.slice(1, INSIGHT_POSTS).map((p) => ask(p).catch(() => {})));
  }
  return { at: new Date(now).toISOString(), followers: me.followers_count ?? null, insights, posts: posts.map(({ id, ...p }) => p) };
}

export default {
  async scheduled(event, env, ctx) {
    console.log(await step(env, event.scheduledTime || Date.now()));
  },
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname === '/numbers') {
      const origin = req.headers.get('origin') || '';
      if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: ORIGINS.includes(origin)
        ? { 'access-control-allow-origin': origin, 'access-control-allow-methods': 'POST', 'access-control-allow-headers': 'authorization', vary: 'Origin' } : {} });
      if (req.method !== 'POST') return json({ error: 'method' }, 405, origin);
      if ((await firebaseUid(req)) !== OWNER_UID) return json({ error: 'forbidden' }, 403, origin);
      try { return json(await numbers(env), 200, origin); } catch (e) { console.log('numbers:', e.message); return json({ error: 'instagram' }, 502, origin); }
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('Method not allowed', { status: 405 });
    const m = url.pathname.match(/^\/media\/([\w.-]+\.(mp4|jpg))$/);
    if (m) {
      const obj = await env.REELS.getWithMetadata('media:' + m[1], 'stream');
      if (!obj.value) return new Response('Not found', { status: 404 });
      return new Response(obj.value, { headers: { 'content-type': m[2] === 'jpg' ? 'image/jpeg' : 'video/mp4', 'cache-control': 'public, max-age=86400' } });
    }
    if (url.pathname === '/status') {
      const rows = [];
      for (const item of SCHEDULE) { const s = await getState(env, item.file); rows.push({ date: item.date, file: item.file, utc: item.utc || DEFAULT_UTC, kind: kindOf(item), slides: item.images ? item.images.length : undefined, title: item.title || (item.caption || '').split('\n')[0], lesson: ((item.caption || '').match(/^Full lesson: (.+?)\.?$/m) || [])[1] || null, link: s.link || null, step: s.step, tries: s.tries || 0, media: s.media || null, error: s.error || null, at: s.at || null }); }
      // ?check=1 asks Meta who the token belongs to, what it may do and when it expires (all read-only), so the token
      // can be tested without anyone seeing it.
      let account;
      if (url.searchParams.get('check')) {
        try {
          const tok = await token(env, Date.now());
          const me = await graph(env, tok, 'GET', '/' + env.IG_USER_ID, { fields: 'username' });
          account = { ok: true, username: me.username, kind: isFb(tok) ? 'facebook-login' : 'instagram-login' };
          if (isFb(tok)) {
            const r = await fetch('https://graph.facebook.com/v23.0/debug_token?' + new URLSearchParams({ input_token: tok }), { headers: { Authorization: 'Bearer ' + tok } });
            const raw = await r.json().catch(() => ({})), d = raw.data || {};
            if (raw.error) account.debugError = String(raw.error.message).slice(0, 150);
            const p = await fetch('https://graph.facebook.com/v23.0/me/permissions', { headers: { Authorization: 'Bearer ' + tok } }).then((x) => x.json()).catch(() => ({}));
            account.granted = (p.data || []).filter((x) => x.status === 'granted').map((x) => x.permission);
            account.scopes = d.scopes || null;
            account.expires = d.expires_at ? new Date(d.expires_at * 1000).toISOString().slice(0, 10) : d.expires_at === 0 ? 'never' : null;
          }
        } catch (e) { account = { ok: false, error: String(e.message).slice(0, 200) }; }
      }
      return json({ today: dayOf(Date.now()), dryRun: env.DRY_RUN === '1', account, reels: rows }, 200, req.headers.get('origin') || '');
    }
    return new Response('instagram-reels: see /status', { status: 404 });
  },
};
