const CACHE = "chudbet-v8";
const ASSETS = [
  "./",
  "./index.html",
  "./css/style.css",
  "./js/app.js",
  "./js/sound.js",
  "./js/confetti.js",
  "./manifest.json",
  "./assets/music.mp3",
  "./assets/cats/wife-beater-chud.png",
  "./assets/cats/durag-chud.png",
  "./assets/cats/chinese-chud.png",
  "./assets/cats/pimp-chud.png",
  "./assets/cats/genie-chud.png",
  "./assets/cats/tier-3-wizard-chud.png",
  "./assets/cats/perturbed-chud.png",
  "./assets/cats/chud.png",
  "./assets/icons/icon-192.png",
  "./assets/icons/icon-512.png",
  "./assets/icons/apple-touch-icon.png",
  "./assets/icons/favicon.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(ASSETS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(event.request, copy)).catch(() => {});
          return response;
        })
        .catch(() => cached);
    })
  );
});
