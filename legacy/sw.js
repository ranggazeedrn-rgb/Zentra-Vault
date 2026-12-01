/* Zentra Vault — Service Worker (offline-first, cache strategi: cache-first + revalidate) */

const CACHE_NAME = 'zentra-vault-v8';

const PRECACHE_ASSETS = [
  './',
  './index.html',
  './login.html',
  './dashboard.html',
  './manifest.json',
  './assets/icon.svg',
  './styles/variables.css',
  './styles/main.css',
  './scripts/landing.js',
  './scripts/login.js',
  './scripts/app.js',
  './scripts/storage.js',
  './scripts/crypto.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;

  if (request.method !== 'GET' || !request.url.startsWith(self.location.origin)) {
    return;
  }

  // Navigasi halaman: network-first dengan fallback cache (agar update HTML terbaru terambil).
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => caches.match(request).then((cached) => cached || caches.match('./index.html')))
    );
    return;
  }

  // Aset statis: cache-first, lalu perbarui cache di belakang (stale-while-revalidate).
  event.respondWith(
    caches.match(request).then((cached) => {
      const networkFetch = fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => cached);
      return cached || networkFetch;
    })
  );
});
