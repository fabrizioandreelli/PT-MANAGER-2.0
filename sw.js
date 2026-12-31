/* Service worker PT Manager: network-first con cache-busting per evitare versioni vecchie */
const BUILD = '20261231b';
const CACHE = 'pt-manager-' + BUILD;
const FILES = ['./', './index.html', './PT-GENERATOR.html', './import_schede.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE).then(c => Promise.all(FILES.map(u => {
      const bust = u + (u.includes('?') ? '&' : '?') + 'v=' + BUILD;
      return fetch(bust, {cache:'no-cache'}).then(res => res.ok ? c.put(u, res.clone()) : null).catch(() => null);
    }))).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== self.location.origin) return;
  const url = new URL(e.request.url);
  const isDoc = e.request.mode === 'navigate' || url.pathname.endsWith('/') || /\.html?$/.test(url.pathname);
  const req = isDoc
    ? new Request(url.pathname + (url.search ? url.search + '&' : '?') + 'v=' + BUILD, {cache:'no-cache'})
    : e.request;
  e.respondWith(
    fetch(req).then(res => {
      if (res.ok) {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy));
      }
      return res;
    }).catch(() => caches.match(e.request).then(cached => cached || caches.match('./index.html')))
  );
});
