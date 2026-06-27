/* ============================================================
   Service worker — offline caching for Busan Foodie
   After the first online visit, the site opens with no network.
   Bump CACHE when you change any file so clients refetch.
   ============================================================ */
const CACHE = "busan-foodie-v2";

const ASSETS = [
  "./",
  "./index.html",
  "./styles.css",
  "./script.js",
  "./restaurants.js",
  "./manifest.webmanifest",
  "./assets/icons/icon-192.png",
  "./assets/icons/icon-512.png",
  "./assets/qr/jungang-memil.png",
  "./assets/qr/18-wandang.png",
  "./assets/qr/igane-tteokbokki.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  // Navigations: network-first, fall back to cached index when offline.
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req).catch(() => caches.match("./index.html"))
    );
    return;
  }

  // Same-origin assets: cache-first, then network (and cache it).
  const url = new URL(req.url);
  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.match(req).then((hit) =>
        hit ||
        fetch(req).then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
          return res;
        }).catch(() => hit)
      )
    );
  }
  // Cross-origin (e.g. Naver blog links) — let the browser handle it (needs network).
});
