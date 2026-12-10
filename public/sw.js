self.addEventListener('install', (event) => {
  event.waitUntil(self.skipWaiting())
})

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim())
})

// Passthrough: no respondWith, so every request (Supabase, Vercel, assets) goes to the network unchanged.
self.addEventListener('fetch', () => {})
