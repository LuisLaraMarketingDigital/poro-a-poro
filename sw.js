// Red primero; si no hay conexión, usa la última copia guardada.
const CACHE = 'poro-a-poro';
const FILES = ['./', 'css/style.css', 'js/art.js', 'js/audio.js', 'js/game.js', 'manifest.json', 'icons/icon-192.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copy))); return r; }).catch(() => caches.match(e.request)));
});
