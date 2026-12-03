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

/* ---- Offline app shell ----
   Same worker as push (a scope has one service worker). Pages: network first, cached copy when offline.
   Build files (/assets/, hashed): cache first. Firebase / Gemini / other sites: never touched.
   asset-manifest.json (written by vite build) lists the current build; files from older builds are dropped. */
const SHELL = 'onion-shell-v1';
const MANIFEST = scopeUrl + 'asset-manifest.json';

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(refreshShell());
});
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== SHELL) await caches.delete(k);
    await self.clients.claim();
  })());
});

async function refreshShell() {
  try {
    const cache = await caches.open(SHELL);
    const res = await fetch(MANIFEST, { cache: 'no-store' });
    if (!res.ok) return;
    const text = await res.clone().text();
    const old = await cache.match(MANIFEST);
    if (old && (await old.text()) === text) return; // same build, nothing to do
    const entries = Object.values(JSON.parse(text));
    const current = new Set(entries.flatMap((e) => [e.file, ...(e.css || [])]).map((f) => scopeUrl + f));
    // Start-up files now; lazy chunks (Firebase, push) get cached the first time they load.
    const startup = entries.filter((e) => e.isEntry).flatMap((e) => [e.file, ...(e.css || [])]).map((f) => scopeUrl + f);
    await cache.addAll([scopeUrl, ...startup]);
    for (const req of await cache.keys()) {
      if (req.url.includes('/assets/') && !current.has(req.url)) await cache.delete(req);
    }
    await cache.put(MANIFEST, res);
  } catch { /* offline or mid-deploy: try again next launch */ }
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || !req.url.startsWith(scopeUrl)) return;
  if (req.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const res = await fetch(req);
        if (res.ok) {
          await (await caches.open(SHELL)).put(scopeUrl, res.clone());
          event.waitUntil(refreshShell());
        }
        return res;
      } catch {
        return (await caches.match(scopeUrl)) || Response.error();
      }
    })());
    return;
  }
  if (url.pathname.includes('/assets/')) {
    event.respondWith((async () => {
      const hit = await caches.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok) (await caches.open(SHELL)).put(req, res.clone());
      return res;
    })());
    return;
  }
  // Icons, manifest, favicon: network, cached copy when offline.
  event.respondWith(fetch(req).then((res) => {
    if (res.ok) { const copy = res.clone(); caches.open(SHELL).then((c) => c.put(req, copy)); }
    return res;
  }).catch(async () => (await caches.match(req)) || Response.error()));
});
