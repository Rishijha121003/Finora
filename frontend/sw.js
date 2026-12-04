// Finora Production Service Worker (v3.4.1)
const CACHE_NAME = 'finora-shell-v3.4.1';

const STATIC_SHELL_ASSETS = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/css/style.css',
  '/js/app.js',
  '/js/api.js',
  '/js/auth.js',
  '/js/currency.js',
  '/js/views/authView.js',
  '/js/views/overviewView.js',
  '/js/views/planView.js',
  '/js/views/transactionsView.js',
  '/js/views/accountsView.js',
  '/js/views/categoriesView.js',
  '/js/views/profileView.js',
  '/js/views/landingView.js',
  '/js/views/legalView.js',
  '/js/components/transactionModal.js',
  '/js/components/affordabilityModal.js',
  '/js/components/commitmentModal.js',
  '/js/components/confirmModal.js',
  '/assets/favicon.png',
  '/assets/favicon.ico',
  '/assets/apple-touch-icon.png',
  '/assets/logo.png',
  '/assets/icon-192.png',
  '/assets/icon-512.png',
  '/assets/icon-maskable-192.png',
  '/assets/icon-maskable-512.png'
];

// 1. Install Event: Pre-cache Static Application Shell
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(STATIC_SHELL_ASSETS).catch((err) => {
        console.warn('[ServiceWorker] Some shell assets failed to pre-cache:', err);
      });
    }).then(() => self.skipWaiting())
  );
});

// 2. Activate Event: Clean Up Stale Old Cache Stores
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            console.log('[ServiceWorker] Removing old cache store:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

// 3. Fetch Event: Strict Isolation for API vs Static Shell
self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);

  // CRITICAL SECURITY RULE: NEVER cache REST API requests or non-GET methods
  if (url.pathname.includes('/api/') || req.method !== 'GET') {
    return; // Pass through directly to Network
  }

  // Pass through third-party cross-origin requests (e.g., Google Fonts, external CDNs)
  if (url.origin !== self.location.origin) {
    return;
  }

  // Network-First Strategy for Static Shell Assets with Offline Cache Fallback
  event.respondWith(
    fetch(req).then((networkResponse) => {
      if (networkResponse && networkResponse.status === 200 && networkResponse.type === 'basic') {
        const responseToCache = networkResponse.clone();
        caches.open(CACHE_NAME).then((cache) => {
          cache.put(req, responseToCache);
        });
      }
      return networkResponse;
    }).catch(() => {
      // Fallback to cache if network is offline or fails
      return caches.match(req);
    })
  );
});
