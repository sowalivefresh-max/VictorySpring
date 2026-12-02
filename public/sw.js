const CACHE_NAME = "vs-portal-cache-v3";

// Install event: skip waiting to activate immediately
self.addEventListener("install", event => {
  self.skipWaiting();
});

// Activate event: clean up old caches
self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.map(cache => {
          if (cache !== CACHE_NAME) {
            return caches.delete(cache);
          }
        })
      );
    })
  );
  self.clients.claim();
});

// Fetch event: Network-first strategy for dynamic Firebase data
self.addEventListener("fetch", event => {
  // Only handle GET requests
  if (event.request.method !== 'GET') {
    return;
  }
  
  // Skip cross-origin requests or firebase API requests
  if (!event.request.url.startsWith(self.location.origin)) {
    return;
  }

  var isAppShell = event.request.mode === "navigate" ||
    event.request.url.endsWith("/manifest.json") ||
    event.request.url.endsWith("/index.html") ||
    event.request.url.endsWith("/Login.html");

  event.respondWith(
    fetch(isAppShell ? new Request(event.request, { cache: "no-cache" }) : event.request)
      .then(response => {
        // Clone and cache the successful response
        if (response && response.status === 200) {
          const responseToCache = response.clone();
          caches.open(CACHE_NAME).then(cache => {
            cache.put(event.request, responseToCache);
          });
        }
        return response;
      })
      .catch(() => {
        // Fallback to cache if offline
        return caches.match(event.request);
      })
  );
});
