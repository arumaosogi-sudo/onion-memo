/* Onion Memo push service worker (Firebase Cloud Messaging).
   Shows the daily 08:00 reminder even when the app is closed. */
importScripts('https://www.gstatic.com/firebasejs/13.4.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/13.4.0/firebase-messaging-compat.js');

firebase.initializeApp({
  apiKey: 'AIzaSyCOounY1yaM-2sYk5_7Ta10WKRNFsx5opY',
  authDomain: 'onion-memo-fbbe4.firebaseapp.com',
  projectId: 'onion-memo-fbbe4',
  storageBucket: 'onion-memo-fbbe4.firebasestorage.app',
  messagingSenderId: '736297519543',
  appId: '1:736297519543:web:e9bed70bfd60d1780c4032',
});

const messaging = firebase.messaging();
const scopeUrl = self.registration.scope; // e.g. https://arumaosogi-sudo.github.io/onion-memo/

// Data-only messages: we render the notification ourselves so icon/link use the right base path.
messaging.onBackgroundMessage((payload) => {
  const d = payload.data || {};
  return self.registration.showNotification(d.title || 'Onion Memo', {
    body: d.body || '',
    icon: scopeUrl + 'icon-192.png',
    badge: scopeUrl + 'icon-192.png',
    tag: d.tag || 'onion-memo-due',
    renotify: true,
    data: { url: scopeUrl + (d.path || '') },
  });
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || scopeUrl;
  event.waitUntil((async () => {
    const all = await clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of all) {
      if (c.url.startsWith(scopeUrl) && 'focus' in c) return c.focus();
    }
    return clients.openWindow(url);
  })());
});
