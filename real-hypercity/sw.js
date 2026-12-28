/* Real HyperCity cache-killer service worker (v7.1+). The game is
   online-only; the old precache SW trapped players on stale builds.
   This worker deletes all caches, unregisters itself and reloads open
   windows once onto the fresh build. Do NOT add precaching here. */
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (event) {
  event.waitUntil((async function () {
    try {
      var keys = await caches.keys();
      await Promise.all(keys.map(function (k) { return caches.delete(k); }));
    } catch (e) {}
    /* claim() first: WindowClient.navigate() rejects for clients this
       worker does not control (verified headless — without claim the
       reload silently never happens). Navigate, then unregister last. */
    try { await self.clients.claim(); } catch (e) {}
    try {
      var clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      /* Do NOT await navigate(): navigation waits for this worker's
         activation to finish, so awaiting it here deadlocks (verified
         headless — navigate never commits). Fire-and-forget, then
         unregister and let activation complete. */
      clients.forEach(function (c) {
        if (!('navigate' in c)) return;
        /* Marker param: the fresh page's registerSW.js sees it, sets its
           reload guard and strips it — otherwise it may find this
           registration not-yet-unregistered and reload a second time. */
        var target = c.url;
        if (target.indexOf('rhc-sw-killed') === -1) {
          target += (target.indexOf('?') === -1 ? '?' : '&') + 'rhc-sw-killed=1';
        }
        c.navigate(target).catch(function () {});
      });
    } catch (e) {}
    try { await self.registration.unregister(); } catch (e) {}
  })());
});
