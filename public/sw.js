self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open('silbo-app-shell-v2').then((cache) =>
      cache.addAll(['/', '/site.webmanifest', '/favicon.svg', '/apple-touch-icon.png', '/pwa-192x192.png']),
    ),
  )
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key.startsWith('silbo-app-shell-') && key !== 'silbo-app-shell-v2').map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return

  const url = new URL(event.request.url)
  if (url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return

  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          // Keep the home shell as the offline entry, never an event/private/error page.
          if (url.pathname === '/' && response.ok && !response.redirected && !/no-store|private/i.test(response.headers.get('Cache-Control') || '')) {
            const copy = response.clone()
            event.waitUntil(caches.open('silbo-app-shell-v2').then((cache) => cache.put('/', copy)))
          }
          return response
        })
        .catch(async () => await caches.match('/') || new Response('<!doctype html><html lang="en"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Silbo Sports — offline</title><h1>You’re offline</h1><p>Reconnect to load your latest schedule.</p><p><a href="/">Try again</a></p></html>', { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } })),
    )
    return
  }

  event.respondWith(caches.match(event.request).then((cached) => cached || fetch(event.request)))
})

self.addEventListener('push', (event) => {
  let payload = {}
  try {
    payload = event.data ? event.data.json() : {}
  } catch {
    payload = {}
  }

  const title = payload.title || 'Silbo Sports alert'
  const options = {
    body: payload.body || 'A schedule you follow has an update.',
    icon: '/assets/brand/notification-icon.png',
    badge: '/assets/brand/notification-badge.png',
    tag: typeof payload.tag === 'string' ? payload.tag : undefined,
    data: { url: safeNotificationTarget(payload.url) },
  }

  event.waitUntil(self.registration.showNotification(title, options))
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const target = safeNotificationTarget(event.notification.data?.url)
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windows) => {
      const existing = windows.find((client) => new URL(client.url).origin === self.location.origin)
      if (existing) return existing.navigate(target).then(client => (client || existing).focus())
      return clients.openWindow(target)
    }),
  )
})

// A notification must return to this app, including when a malformed payload arrives.
function safeNotificationTarget(value) {
  try {
    const url = new URL(typeof value === 'string' ? value : '/settings/alerts', self.location.origin)
    if (url.origin === self.location.origin && url.protocol === 'https:') return url.href
    if (url.origin === self.location.origin && self.location.hostname === '127.0.0.1') return url.href
  } catch { /* Use the alert settings page. */ }
  return `${self.location.origin}/settings/alerts`
}
