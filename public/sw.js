// EllingtonHub service worker: makes the app open offline and load fast.
// - Page navigations: network first, fall back to the cached app shell.
// - Calendar and program data: network first, fall back to the last copy.
// - Built assets (hashed file names) and icons: cache first.
// It also shows push notifications, for people who turn them on (About page).
const CACHE = 'ellingtonhub-v2';
// Settings written by the app (push settings from src/lib/push.ts, Smellington
// mode from src/lib/brand.ts); kept across versions.
const SETTINGS = 'ellingtonhub-settings';
const SCOPE = self.registration.scope;
const SHELL = SCOPE; // index.html served at the scope root

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll([SHELL])).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE && k !== SETTINGS).map((k) => caches.delete(k))))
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

// ---- Push notifications ----------------------------------------------------
// Payload from the push service: { topic, title, body, url }. The tag is the
// topic, so a newer notification on the same topic replaces the older one.

// With Smellington mode on (saved by src/lib/brand.ts), the notification gets
// the cow icon and every "Ellington" reads "Smellington", as in the app
// (keep in step with smellify() in src/lib/smellify.ts).
const ADDRESS = /@|:\/\/|^www\.|\.(com|org|gov|net|edu|us|info|io)\b/i;
const smellify = (text) =>
  text.replace(/\S*(Ellington|ELLINGTON)\S*/g, (word) =>
    ADDRESS.test(word) ? word : word.replace(/\bEllington/g, 'Smellington').replace(/\bELLINGTON/g, 'SMELLINGTON'),
  );

self.addEventListener('push', (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { body: event.data?.text() };
  }
  event.waitUntil(
    (async () => {
      const smell = !!(await (await caches.open(SETTINGS)).match('smellington').catch(() => null));
      const name = (text) => (smell ? smellify(text) : text);
      await self.registration.showNotification(name(data.title || 'EllingtonHub'), {
        body: name(data.body || ''),
        icon: `${SCOPE}icons/${smell ? 'cow' : 'icon'}-192.png`,
        tag: data.topic || 'ellingtonhub',
        renotify: true,
        data: { url: data.url || SCOPE },
      });
    })(),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = new URL(event.notification.data?.url || SCOPE, SCOPE).href;
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      const same = windows.find((w) => w.url === url);
      if (same) return same.focus();
      // An app page: reuse an open app window if there is one.
      const app = url.startsWith(SCOPE) && windows.find((w) => w.url.startsWith(SCOPE));
      if (app) {
        try {
          await app.focus();
          return await app.navigate(url);
        } catch {
          /* window not controlled by this worker: open a new one */
        }
      }
      return self.clients.openWindow(url);
    })(),
  );
});

// Browsers occasionally replace a subscription. Re-register the new one with
// the same topics so notifications keep arriving.
self.addEventListener('pushsubscriptionchange', (event) => {
  event.waitUntil(
    (async () => {
      const saved = await (await caches.open(SETTINGS)).match('push');
      if (!saved) return;
      const { api, vapidPublicKey, topics } = await saved.json();
      const sub =
        event.newSubscription ??
        (await self.registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(vapidPublicKey) }));
      const post = (path, body) => fetch(`${api}${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      if (event.oldSubscription) await post('/unsubscribe', { endpoint: event.oldSubscription.endpoint });
      await post('/subscribe', { subscription: sub.toJSON(), topics });
    })(),
  );
});

function keyBytes(base64url) {
  const b64 = base64url.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}
