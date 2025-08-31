const CACHE_NAME = 'quran-sign-cache-v2'; // Version bumped for cache update
const urlsToCache = [
  'Quran.html',
  // Since CSS and JS are inline, we don't need to cache them separately.
];

// Install event: cache app shell
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(urlsToCache))
  );
});

// Clean up old caches on activation
self.addEventListener('activate', event => {
  const cacheWhitelist = [CACHE_NAME];
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.map(cacheName => {
          if (cacheWhitelist.indexOf(cacheName) === -1) {
            console.log('Deleting old cache:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
});


// Intercept fetch requests
self.addEventListener('fetch', event => {
  // We only want to cache GET requests.
  if (event.request.method !== 'GET') {
    return;
  }

  const isApiCall = event.request.url.includes('api.quran.com') || event.request.url.includes('verses.quran.com');

  if (isApiCall) {
    // Network falling back to cache strategy for API calls
    event.respondWith(
      caches.open(CACHE_NAME).then(cache => {
        return fetch(event.request)
          .then(response => {
            // If the request is successful, clone it and store it in the cache.
            if (response.ok) {
              cache.put(event.request, response.clone());
            }
            return response;
          })
          .catch(() => {
            // If the network fails, try to get the response from the cache.
            console.log(`Network failed for ${event.request.url}, serving from cache.`);
            return cache.match(event.request);
          });
      })
    );
  } else {
    // Cache first strategy for app shell files
    event.respondWith(
      caches.match(event.request)
        .then(response => response || fetch(event.request))
    );
  }
});
