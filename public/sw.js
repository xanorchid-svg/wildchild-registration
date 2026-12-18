// Shows message notifications and opens the right chat when one is tapped.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('push', (e) => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch {}
  const shown = self.registration.showNotification(d.title || 'Wild Child', { body: d.body || '', icon: '/icon-180.png', badge: '/icon-180.png', tag: d.tag || 'wc', renotify: true, data: { url: d.url || '/' } });
  const badge = d.count && self.navigator.setAppBadge ? self.navigator.setAppBadge(d.count).catch(() => {}) : null;
  e.waitUntil(Promise.all([shown, badge]));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = new URL(e.notification.data.url || '/', self.location.origin).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async (l) => {
    for (const c of l) { try { await c.focus(); c.postMessage({ go: url }); return; } catch {} }
    return self.clients.openWindow(url);
  }));
});
