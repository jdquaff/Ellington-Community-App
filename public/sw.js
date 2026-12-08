// EllingtonHub service worker: makes the app open offline and load fast.
// - Page navigations: network first, fall back to the cached app shell.
// - Calendar and program data: network first, fall back to the last copy.
// - Built assets (hashed file names) and icons: cache first.
const CACHE = 'ellingtonhub-v2';
const SCOPE = self.registration.scope;
const SHELL = SCOPE; // index.html served at the scope root

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll([SHELL])).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // weather etc. go straight to the network

  if (req.mode === 'navigate') {
    event.respondWith(networkFirst(req, SHELL));
  } else if (url.pathname.includes('/data/')) {
    event.respondWith(networkFirst(req));
  } else if (url.pathname.includes('/assets/') || url.pathname.includes('/icons/')) {
    event.respondWith(cacheFirst(req));
  }
});

async function networkFirst(req, fallbackUrl) {
  const cache = await caches.open(CACHE);
  try {
    const res = await fetch(req);
    if (res.ok) cache.put(fallbackUrl ?? req, res.clone());
    return res;
  } catch {
    return (await cache.match(fallbackUrl ?? req)) ?? Response.error();
  }
}

async function cacheFirst(req) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok) cache.put(req, res.clone());
  return res;
}
