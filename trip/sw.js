// Offline cache. Bump VERSION whenever any app-shell file below changes.
// The shared itinerary (data/trip.json) is fetched network-first and falls back to the cached copy offline.
const VERSION = "trip-v11";
const SHELL = [
  "./",
  "./index.html",
  "./style.css",
  "./js/main.js",
  "./js/util.js",
  "./js/store.js",
  "./js/state.js",
  "./js/sprites.js",
  "./js/ui.js",
  "./js/forms.js",
  "./js/views/today.js",
  "./js/views/plan.js",
  "./js/views/talk.js",
  "./js/views/more.js",
  "./js/views/travel.js",
  "./js/secret.js",
  "./js/views/map.js",
  "./js/views/money.js",
  "./js/views/lists.js",
  "./js/views/docs.js",
  "./js/files.js",
  "./vendor/leaflet/leaflet.js",
  "./vendor/leaflet/leaflet.css",
  "./manifest.webmanifest",
  "./icons/apple-touch-icon.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
  "./fonts/Cubic_11.woff2",
];
const DATA = "data/trip.json";
// Map tiles you have looked at stay available offline (kept apart from the app cache so updates keep them).
const TILES = "tiles-trip2027", TILE_HOST = "tile.openstreetmap.org", TILE_MAX = 1500;
async function trimTiles() { const c = await caches.open(TILES); const keys = await c.keys(); for (let i = 0; i < keys.length - TILE_MAX; i++) await c.delete(keys[i]); }

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll([...SHELL, "./" + DATA].map((u) => new Request(u, { cache: "reload" })))));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("trip-") && k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("message", (e) => {
  if (e.data === "skip-waiting") self.skipWaiting();
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method === "GET" && url.hostname === TILE_HOST) {
    e.respondWith(caches.open(TILES).then((c) => c.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok) { c.put(req, res.clone()).then(() => { if (Math.random() < 0.05) trimTiles(); }); }
      return res;
    }))));
    return;
  }
  if (req.method !== "GET" || url.origin !== location.origin || !url.pathname.includes("/trip/")) return;

  if (url.pathname.endsWith("/" + DATA)) {
    e.respondWith(
      fetch(req, { cache: "no-cache" })
        .then((res) => {
          if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put("./" + DATA, copy)); }
          return res;
        })
        .catch(() => caches.match("./" + DATA))
    );
    return;
  }

  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then((hit) => {
      if (hit) return hit;
      return fetch(req).catch(() => (req.mode === "navigate" ? caches.match("./index.html") : Response.error()));
    })
  );
});
