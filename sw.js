// Welgara minimal service worker — PWA installability only (v163).
// App-shell cache + fetch handler. No other app behavior is changed.
const CACHE = 'welgara-v163';
const SHELL = ['./index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin !== self.location.origin) return; // third-party requests: let the browser handle them
  if (e.request.mode === 'navigate') {
    // Navigations: network first so new deploys reach users at once; offline fallback to cached shell.
    e.respondWith(fetch(e.request).catch(() => caches.match('./index.html')));
    return;
  }
  // Same-origin static assets: serve cache while refreshing it in the background.
  e.respondWith(
    caches.match(e.request).then((hit) => {
      const net = fetch(e.request).then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(e.request, copy));
        }
        return res;
      }).catch(() => hit);
      return hit || net;
    })
  );
});
