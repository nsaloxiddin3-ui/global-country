const CACHE_NAME = "world-academy-v3";
const STATIC_ASSETS = [
  "./",
  "./index.html",
  "./countries.html",
  "./places.html",
  "./add-country.html",
  "./payment.html",
  "./faq.html",
  "./about.html",
  "./login.html",
  "./styles.css",
  "./multi-page.css",
  "./wa-config.js",
  "./countries.js",
  "./facts-generator.js",
  "./learning-data.js",
  "./manifest.json",
  "./assets/logo_image_BAR.png",
  "./assets/hero-world.jpg",
  "./assets/place-registan.jpg",
  "./assets/place-cappadocia.jpg",
  "./assets/place-aurora.jpg",
  "./assets/place-petra.jpg",
  "./assets/place-kyoto.jpg",
  "./assets/place-santorini.jpg"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.pathname.startsWith("/.netlify/") || url.pathname.startsWith("/api/") || url.pathname.endsWith("admin.html")) {
    return;
  }
  event.respondWith(
    caches.match(req).then((cached) => {
      const fetchPromise = fetch(req)
        .then((res) => {
          if (res && res.status === 200 && res.type === "basic") {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => cached);
      return cached || fetchPromise;
    })
  );
});
