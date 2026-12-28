// Kasa Fit ja no té app web. Aquest service worker substitueix el de l'antiga app: esborra la seva memòria cau,
// es dona de baixa i torna a carregar la pàgina, que ara porta a Google Play.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) await caches.delete(k);
    await self.registration.unregister();
    for (const c of await self.clients.matchAll({ type: 'window' })) c.navigate(c.url);
  })());
});
