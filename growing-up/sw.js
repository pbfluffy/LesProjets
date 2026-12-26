// Growing up service worker: lets the installed app open without internet (it then says the figures need a connection).
// It only ever saves the app's own files, the Firebase SDK and the fonts. Sign-in, Firestore and exchange-rate requests
// pass straight through, so no figure is stored on the device.
// Scope is this folder only (/growing-up/), and every cache name starts with "growing-up-", because all apps on the site
// share one origin. VERSION is replaced with the commit at deploy (deploy.yml); a new version clears the old cache.
// Cloudflare must not edge-cache sw.js (Cache Rule, see bill-splitter/README.md).
const VERSION = 'dev';
const CACHE = 'growing-up-' + VERSION;
const CDN = ['https://www.gstatic.com/firebasejs/', 'https://fonts.googleapis.com/', 'https://fonts.gstatic.com/'];
const FILES = ['./', 'app.js', 'calc.js', 'lang.js', 'update.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/apple-touch-icon.png']
  .map((f) => (f === './' ? f : `${f}?v=${VERSION}`));

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.all(FILES.map((u) => cache.add(new Request(u, { cache: 'no-cache' })).catch(() => { /* optional */ })));
    // The Firebase files app.js imports: on the first visit they load before this worker is in charge, so save them here
    // or the app would hang if it is next opened offline.
    const app = await (await cache.match(FILES[1]))?.text() || '';
    await Promise.all([...app.matchAll(/from '(https:\/\/www\.gstatic\.com\/[^']+)'/g)].map((m) => cache.add(m[1]).catch(() => { /* optional */ })));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) if (key.startsWith('growing-up-') && key !== CACHE) await caches.delete(key);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url), scope = new URL(self.registration.scope);
  const ours = url.origin === scope.origin && url.pathname.startsWith(scope.pathname);
  // The page: network first so a new deploy shows up right away; the saved copy when offline.
  if (req.mode === 'navigate' && ours) {
    event.respondWith((async () => {
      try {
        // no-cache = always ask the server, or GitHub Pages' 10-minute max-age delays every deploy.
        const res = await fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' });
        if (res.ok) await (await caches.open(CACHE)).put('./', res.clone());
        return res;
      } catch {
        return (await caches.match('./', { cacheName: CACHE })) || Response.error();
      }
    })());
    return;
  }
  // version.json (the update check) has none, so it always comes from the network.
  // Everything else we keep has a version in its address, so the saved copy is always the right one.
  if ((ours && url.searchParams.has('v')) || CDN.some((p) => req.url.startsWith(p))) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      const hit = await cache.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok || res.type === 'opaque') event.waitUntil(cache.put(req, res.clone()));
      return res;
    })());
  }
});
