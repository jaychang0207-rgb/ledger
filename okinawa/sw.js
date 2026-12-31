// 離線快取。改了任何檔案就把 VERSION 加一。
const VERSION = 'okinawa-v1';
const FILES = ['./', 'index.html', 'style.css', 'data.js', 'coast.js', 'app.js', 'manifest.webmanifest', 'fonts/kai.woff2', 'fonts/kai-bold.woff2', 'fonts/boku.woff2', 'img/hero.webp', 'img/d1.webp', 'img/d2.webp', 'img/d3.webp', 'img/d4.webp', 'img/d5.webp', 'img/d6.webp', 'icons/icon-192.png', 'icons/apple-touch-icon.png'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('okinawa-') && k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.open(VERSION).then((c) => c.match(e.request, { ignoreSearch: true })).then((hit) => hit || fetch(e.request)));
});
