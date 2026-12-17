// Kill switch for the retired Parle! app. Installed copies check /parle/sw.js for
// updates; this version replaces the old worker, deletes its caches, unregisters
// itself and reloads open windows so they show the "retired" page.
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (event) {
  event.waitUntil((async function () {
    const keys = await caches.keys();
    await Promise.all(keys.map(function (k) { return caches.delete(k); }));
    await self.registration.unregister();
    const clients = await self.clients.matchAll({ type: 'window' });
    clients.forEach(function (c) { c.navigate(c.url); });
  })());
});
