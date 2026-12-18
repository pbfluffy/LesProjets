// Kill switch for the retired Corgi Farm game. Installed copies check /corgi-farm/sw.js
// for updates; this version replaces the old worker, deletes Corgi Farm's caches,
// unregisters itself and reloads open windows so they show the "retired" page.
//
// Only Corgi Farm's caches: every app shares the pumbafluffycorgi.com origin, so
// caches.keys() also lists the other apps' offline copies. Workbox names the
// precache after the scope (".../corgi-farm/") and the runtime caches were
// "corgi-farm-pages" and "corgi-farm-fonts", so all of them contain "corgi-farm".
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (event) {
  event.waitUntil((async function () {
    const keys = await caches.keys();
    await Promise.all(keys.filter(function (k) { return k.indexOf('corgi-farm') !== -1; })
      .map(function (k) { return caches.delete(k); }));
    await self.registration.unregister();
    const clients = await self.clients.matchAll({ type: 'window' });
    clients.forEach(function (c) { c.navigate(c.url); });
  })());
});
