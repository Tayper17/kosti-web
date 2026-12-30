// При каждом обновлении игры увеличивайте номер версии
const VERSION = 'v14';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'qr.js', 'jsqr.js', 'table.js', 'net.js', 'p2p.js', 'hot.js'];
self.addEventListener('install', e => e.waitUntil(
  caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, {cache: 'reload'}))))));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(k => Promise.all(k.filter(x => x !== VERSION).map(x => caches.delete(x)))).then(() => clients.claim())));
self.addEventListener('message', e => { if (e.data === 'update') self.skipWaiting(); });
self.addEventListener('fetch', e => e.respondWith(
  caches.match(e.request, {ignoreSearch: true}).then(r => r || fetch(e.request))));
