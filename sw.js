/* Darik Coffee & Darik Delivery Progressive Web App Service Worker */
const CACHE_NAME = 'darik-pwa-v5';
const PRECACHE_URLS = [
  './',
  './qrcode.js',
  './manifest.webmanifest',
  './delivery.webmanifest',
  './icon.svg',
  './delivery-icon.svg',
  './apple-touch-icon.png',
  './delivery-apple-touch-icon.png',
  './pwa-192x192.png',
  './pwa-512x512.png',
  './delivery-192x192.png',
  './delivery-512x512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => Promise.allSettled(PRECACHE_URLS.map((u) => cache.add(new URL(u, self.registration.scope).href))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (!/^https?:$/.test(url.protocol)) return;

  // Never cache live sync, Firebase RTDB, or API calls
  if (
    url.pathname.includes('/api/') ||
    url.hostname.includes('firebaseio.com') ||
    url.hostname.includes('identitytoolkit.googleapis.com') ||
    url.hostname.includes('securetoken.googleapis.com')
  ) {
    return;
  }

  const scopeRoot = self.registration.scope;

  // Navigation requests: Network-first, fallback to cached app shell
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() =>
          caches.match(req)
            .then((hit) => hit || caches.match(scopeRoot))
        )
    );
    return;
  }

  // Static assets, fonts, and icons: Cache-first with background refresh
  const isCacheableStatic =
    url.origin === self.location.origin ||
    url.hostname === 'fonts.googleapis.com' ||
    url.hostname === 'fonts.gstatic.com' ||
    url.hostname === 'www.gstatic.com' ||
    url.hostname === 'cdn.tailwindcss.com';

  if (isCacheableStatic && !url.pathname.endsWith('.mp4')) {
    event.respondWith(
      caches.match(req).then((cached) => {
        const netFetch = fetch(req)
          .then((res) => {
            if (res && (res.ok || res.type === 'opaque')) {
              const copy = res.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
            }
            return res;
          })
          .catch(() => cached);
        return cached || netFetch;
      })
    );
  }
});
