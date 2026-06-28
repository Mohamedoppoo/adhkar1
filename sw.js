const CACHE = 'adhkar-v1';
const FILES = ['./index.html', './manifest.json', './icon.svg', './sw.js'];

// ── Install ──────────────────────────────────────────────
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)));
  self.skipWaiting();
});

// ── Activate ─────────────────────────────────────────────
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// ── Fetch (offline support) ───────────────────────────────
self.addEventListener('fetch', e => {
  e.respondWith(
    caches.match(e.request).then(r => r || fetch(e.request).catch(() => caches.match('./index.html')))
  );
});

// ── Notification scheduling timers ────────────────────────
const timers = {};

self.addEventListener('message', e => {
  const msg = e.data;
  if (!msg) return;

  if (msg.type === 'SCHEDULE') {
    const { id, label, dhikr, delay } = msg;
    if (timers[id]) clearTimeout(timers[id]);

    timers[id] = setTimeout(() => {
      self.registration.showNotification('أذكار الساعات — ' + label, {
        body: dhikr,
        icon: './icon.svg',
        badge: './icon.svg',
        dir: 'rtl',
        lang: 'ar',
        tag: id,
        renotify: true,
        vibrate: [300, 100, 300],
        data: { url: self.registration.scope }
      });
    }, delay);
  }

  if (msg.type === 'CANCEL_ALL') {
    Object.values(timers).forEach(t => clearTimeout(t));
  }
});

// ── Notification click ────────────────────────────────────
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
      for (const c of list) {
        if (c.url.includes(self.registration.scope) && 'focus' in c) return c.focus();
      }
      return clients.openWindow(e.notification.data?.url || './index.html');
    })
  );
});
