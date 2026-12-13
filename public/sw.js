/* Fix It San Antonio service worker.
 *
 * Makes the site installable (with public/manifest.webmanifest), shows an
 * offline page when there's no connection, and handles web push.
 *
 * Push: fixit-server sends through Firebase Cloud Messaging to the token the
 * page registered (src/lib/webPush.js). This worker shows each push and, when
 * it's clicked, opens the page it's about (routeFor). It doesn't load the
 * Firebase SDK; the push arrives as plain JSON with `notification` and `data`.
 */
const CACHE = 'fixit-v1';
const OFFLINE = '/offline.html';
const ICON = '/icons/icon-192.png';
const BADGE = '/icons/badge-96.png';
const MAX_ASSETS = 80;
// No caching on a dev server, where file names don't change between edits.
const LOCAL = ['localhost', '127.0.0.1'].includes(self.location.hostname);

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll([OFFLINE, ICON]))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// Pages: always from the network, the offline page when there isn't one.
// Built files under /assets and /fonts never change once named, so they come
// from the cache after the first visit. Everything else (the API, Firebase,
// Stripe) goes straight to the network.
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || LOCAL) return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (req.mode === 'navigate') {
    event.respondWith(fetch(req).catch(() => caches.match(OFFLINE)));
    return;
  }
  if (url.pathname.startsWith('/assets/') || url.pathname.startsWith('/fonts/')) {
    event.respondWith(fromCache(req));
  }
});

async function fromCache(req) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok) {
    await cache.put(req, res.clone());
    // Old builds' files pile up otherwise.
    const keys = await cache.keys();
    const assets = keys.filter((k) => /\/(assets|fonts)\//.test(k.url));
    await Promise.all(assets.slice(0, Math.max(0, assets.length - MAX_ASSETS)).map((k) => cache.delete(k)));
  }
  return res;
}

// Where a push opens on this site. Keep in step with PUSH_TYPES in
// fixit-server/src/utils/push.js. Admin and crew pushes never come here: the
// server sends those to the app and to xtm-construction.com.
function routeFor(data) {
  switch (data.type) {
    case 'xtm-update':
      return data.messageId ? `/account?message=${encodeURIComponent(data.messageId)}` : '/account';
    case 'outreach':
      if (/^https:\/\/\S+/i.test(data.url || '')) return data.url;
      return data.open === 'plans' ? '/#plans' : '/account';
    default:
      // request, billing, and anything newer than this worker
      return '/account';
  }
}

// One notification per ticket: a newer push about the same thing replaces it.
const tagFor = (d) => {
  const id = d.requestId || d.quoteId || d.messageId || d.outreachId || '';
  return id ? `${d.type}-${id}` : undefined;
};

self.addEventListener('push', (event) => {
  let msg = {};
  try {
    msg = event.data ? event.data.json() : {};
  } catch {
    msg = {};
  }
  const n = msg.notification || {};
  const data = msg.data || {};
  const tag = tagFor(data);
  event.waitUntil(
    (async () => {
      // Every push shows a notification: Safari stops delivering to sites that
      // skip it. Open pages also hear about it, so they can refresh.
      const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      wins.forEach((w) => w.postMessage({ type: 'fixit-push', data }));
      await self.registration.showNotification(n.title || 'Fix It San Antonio', {
        body: n.body || '',
        icon: ICON,
        badge: BADGE,
        tag,
        renotify: Boolean(tag),
        data: { url: routeFor(data) },
      });
    })(),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const target = new URL(event.notification.data?.url || '/account', self.location.origin);
  event.waitUntil(
    (async () => {
      if (target.origin === self.location.origin) {
        const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
        const win = wins.find((w) => new URL(w.url).origin === target.origin);
        if (win) {
          // The open tab goes there without a reload (src/lib/webPush.js).
          await win.focus();
          win.postMessage({ type: 'fixit-open', url: target.pathname + target.search + target.hash });
          return;
        }
      }
      await self.clients.openWindow(target.href);
    })(),
  );
});
