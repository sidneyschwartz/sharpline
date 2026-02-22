/**
 * SharpLine Service Worker
 *
 * Strategy:
 * - Static assets: stale-while-revalidate (fast loads, background updates)
 * - API calls: network-only (we always want fresh odds data)
 */

const CACHE_NAME = 'sharpline-v1'
const STATIC_ASSETS = ['/', '/index.html', '/icon.svg']

// Pre-cache the app shell on install
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then(cache => cache.addAll(STATIC_ASSETS))
      .then(() => self.skipWaiting())
  )
})

// Clean up old caches on activation
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then(keys =>
        Promise.all(
          keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  )
})

// Fetch handler: network-first for API, stale-while-revalidate for assets
self.addEventListener('fetch', (event) => {
  const { request } = event

  // Skip non-GET requests
  if (request.method !== 'GET') return

  // API calls always go to network — we need fresh odds
  if (request.url.includes('api.the-odds-api.com')) return

  // Static assets: serve from cache, update in background
  event.respondWith(
    caches.match(request).then(cached => {
      const fetchPromise = fetch(request)
        .then(response => {
          if (response.ok) {
            const clone = response.clone()
            caches.open(CACHE_NAME).then(cache => cache.put(request, clone))
          }
          return response
        })
        .catch(() => cached)

      return cached || fetchPromise
    })
  )
})
