// PTE Studio notifications. The messages come from our server through Firebase as {data: {kind, title, body, url}}.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data.json().data || {}; } catch { /* a push without text still has to show something */ }
  e.waitUntil(self.registration.showNotification(d.title || 'PTE Studio', { body: d.body || 'Open PTE Studio to see what is new.', icon: '/studio/icon-192.png', badge: '/studio/badge.png', tag: d.kind || 'news', renotify: true, data: { url: d.url || '/' } }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  let url = new URL(e.notification.data?.url || '/', self.location.origin);
  if (url.origin !== self.location.origin) url = new URL('/', self.location.origin);
  // Opens a new tab unless that page is already open: an open tab may hold a mock test or an unfinished answer.
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => { const same = list.find(c => c.url === url.href); return same ? same.focus() : self.clients.openWindow(url.href); }));
});
