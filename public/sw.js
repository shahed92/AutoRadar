// Runs in the background so notifications arrive while AutoRadar is closed. That is all it does:
// it never keeps copies of pages or data.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('push', (event) => {
  let message = {};
  try {
    message = event.data.json();
  } catch {
    // Show the general text below. Phones expect something to be shown every time.
  }
  event.waitUntil(
    self.registration.showNotification(message.title || 'AutoRadar', {
      body: message.body || 'Open AutoRadar to see your tickets.',
      icon: 'icon-192.png',
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      const open = windows.find((w) =>
        w.url.startsWith(self.registration.scope.replace(/\/$/, '')),
      );
      if (!open) return self.clients.openWindow(self.registration.scope);
      open.postMessage('notification-opened');
      return open.focus();
    })(),
  );
});
