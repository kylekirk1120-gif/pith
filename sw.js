// Offline support. Raise VERSION whenever app files change. Installed copies fetch the update when opened and show it the next time.
const VERSION = 'pith-v4';
const FILES = ['./', 'index.html', 'styles.css', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png',
  ...['app', 'set', 'store', 'wheel'].map((name) => `js/${name}.js`),
  ...['index', 'mind', 'focus', 'people', 'money', 'nature', 'history', 'philosophy', 'making'].map((name) => `js/ideas/${name}.js`)];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(VERSION).then((cache) => cache.addAll(FILES.map((url) => new Request(url, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((key) => key.startsWith('pith-') && key !== VERSION).map((key) => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(caches.match(event.request, { ignoreSearch: true }).then((saved) => saved || fetch(event.request)));
});
