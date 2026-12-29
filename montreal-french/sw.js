// Montreal French schedule service worker: lets the installed app open offline.
// Scope is this folder only (/montreal-french/), and every cache name starts with "montreal-french-",
// because all apps on the site share one origin. VERSION is replaced with the commit at deploy (deploy.yml);
// a new version clears the old cache. Cloudflare must not edge-cache sw.js (Cache Rule, see bill-splitter/README.md).
const VERSION = 'dev';
const CACHE = 'montreal-french-' + VERSION;
// Firebase SDK and Google Fonts are cached so the page works offline. Sign-in and Firestore requests are never
// cached here: Firestore keeps its own offline copy of the schedule (persistentLocalCache in index.html).
const CDN = ['https://www.gstatic.com/firebasejs/', 'https://fonts.googleapis.com/', 'https://fonts.gstatic.com/'];
const FILES = ['./', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.all(FILES.map((u) => cache.add(new Request(u, { cache: 'no-cache' })).catch(() => { /* optional */ })));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) if (key.startsWith('montreal-french-') && key !== CACHE) await caches.delete(key);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || req.cache === 'no-store') return; // no-store = the page's "new version" check: always the server
  const url = new URL(req.url);
  const scope = new URL(self.registration.scope);
  const ours = url.origin === scope.origin && url.pathname.startsWith(scope.pathname);
  // The page: network first so a new deploy shows up right away; the cached copy when offline.
  if (req.mode === 'navigate' && ours) {
    event.respondWith((async () => {
      try {
        // no-cache = always ask the server (a 304 when unchanged). Plain fetch(req) let GitHub Pages' 10-minute
        // max-age serve the old page from the HTTP cache, so a deploy took up to 10 minutes to show.
        const res = await fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' });
        if (res.ok) (await caches.open(CACHE)).put('./', res.clone());
        return res;
      } catch {
        return (await caches.match('./')) || Response.error();
      }
    })());
    return;
  }
  // The year plan (titles and dates): network first too, or the first visit after a deploy still showed the old plan.
  if (ours && url.pathname.endsWith('/year-plan.json')) {
    event.respondWith((async () => {
      try {
        const res = await fetch(req.url, { cache: 'no-cache' });
        if (res.ok) (await caches.open(CACHE)).put(req.url, res.clone());
        return res;
      } catch { return (await caches.match(req.url)) || Response.error(); }
    })());
    return;
  }
  // Icons, manifest and the CDN files above: cache first.
  if ((ours && !url.pathname.endsWith('/sw.js')) || CDN.some((p) => req.url.startsWith(p))) {
    event.respondWith((async () => {
      const hit = await caches.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok || res.type === 'opaque') (await caches.open(CACHE)).put(req, res.clone());
      return res;
    })());
  }
});
