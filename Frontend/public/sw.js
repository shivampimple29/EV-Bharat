// EV Bharat lightweight production Service Worker.
// Strict safety rules:
// - NEVER caches backend API calls, SSE streams, auth tokens, or Mapbox tiles/directions.
// - Network-first for HTML navigations so every Vercel deploy updates immediately.
// - Stale-while-revalidate for same-origin hashed static assets & app icons.

const CACHE_NAME = "ev-bharat-shell-v5";
const PRECACHE_URLS = [
  "/",
  "/favicon.svg",
  "/favicon.ico",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  // Never intercept SSE real-time streams
  const accept = request.headers.get("accept") || "";
  if (accept.includes("text/event-stream")) return;

  const url = new URL(request.url);

  // Only handle same-origin requests (never cache Render API, Mapbox tiles/directions, GA, fonts)
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) return;

  // Navigations (SPA routes): network-first so deployments always appear immediately
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put("/", copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match("/"))
    );
    return;
  }

  // Static shell assets (/assets/*, /icons/*, /favicon.*): stale-while-revalidate
  // (manifest.webmanifest is ALWAYS fetched from network so theme_color & icons never stick stale!)
  if (
    url.pathname.startsWith("/assets/") ||
    url.pathname.startsWith("/icons/") ||
    url.pathname.startsWith("/favicon.")
  ) {
    event.respondWith(
      caches.match(request).then((cached) => {
        const networkFetch = fetch(request)
          .then((res) => {
            if (res && res.status === 200 && res.type === "basic") {
              const copy = res.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)).catch(() => {});
            }
            return res;
          })
          .catch(() => cached);
        return cached || networkFetch;
      })
    );
  }
});
