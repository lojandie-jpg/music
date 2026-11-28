/* Fonoteca: guarda la app en el teléfono para que abra sin conexión. Sube el número de versión al cambiar archivos. */
const CACHE = 'fonoteca-v17';
const ASSETS = ['./', './index.html', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png', './icon-maskable-192.png', './icon-maskable-512.png', './peerjs.min.js'];

self.addEventListener('install', e => {
  // cache: 'reload' evita guardar una copia vieja que el navegador tuviera en memoria.
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  const esPagina = req.mode === 'navigate' || /\/(index\.html)?$/.test(url.pathname);
  e.respondWith(
    caches.open(CACHE).then(async cache => {
      if (esPagina) {
        // La página: primero internet (siempre la versión nueva); sin conexión, la guardada.
        try {
          const res = await fetch(req, { cache: 'no-store' });
          if (res && res.ok) cache.put('./index.html', res.clone());
          return res;
        } catch (err) {
          return (await cache.match('./index.html')) || (await cache.match(req, { ignoreSearch: true })) || Response.error();
        }
      }
      const cached = await cache.match(req, { ignoreSearch: true });
      const fresh = fetch(req).then(res => { if (res && res.ok) cache.put(req, res.clone()); return res; }).catch(() => cached);
      return cached || fresh;
    })
  );
});
