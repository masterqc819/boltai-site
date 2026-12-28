/* Real HyperCity: no service worker (online-only game, v7.1+).
   Unregister leftovers from the old precache SW and clear its caches.
   Reload once only if a registration was actually removed (this page may
   have been served stale from that precache); sessionStorage guard stops
   any reload loop. Never register sw.js from here. */
(function () {
  if (/[?&]rhc-sw-killed=1/.test(location.search)) {
    try { sessionStorage.setItem('rhc-sw-killed', '1'); } catch (e) {}
    try {
      var u = new URL(location.href);
      u.searchParams.delete('rhc-sw-killed');
      history.replaceState(null, '', u.pathname + u.search + u.hash);
    } catch (e) {}
  }
  if (!('serviceWorker' in navigator)) return;
  navigator.serviceWorker.getRegistrations().then(function (regs) {
    var had = regs.length > 0;
    return Promise.all(regs.map(function (r) { return r.unregister(); }))
      .then(function () {
        if (!('caches' in window)) return;
        return caches.keys().then(function (keys) {
          return Promise.all(keys.map(function (k) { return caches.delete(k); }));
        });
      })
      .then(function () {
        if (!had) return;
        try {
          if (sessionStorage.getItem('rhc-sw-killed')) return;
          sessionStorage.setItem('rhc-sw-killed', '1');
        } catch (e) { return; }
        location.reload();
      });
  }).catch(function () {});
})();
