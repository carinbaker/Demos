// Offline support: cache the app files so it opens without a connection
// (handy once it's added to the iPhone Home Screen). Recordings are cached
// the first time each one plays.
const CACHE = 'songmakerplus-v10';
const FILES = ['./', 'index.html', 'style.css', 'silence.wav', 'manifest.webmanifest',
  'vendor/Tone.js', 'js/samples.js', 'js/icons.js', 'js/songs.js', 'js/watch.js', 'js/music.js', 'js/instruments.js', 'js/drums.js', 'js/app.js',
  'icons/icon-180.png', 'icons/icon-192.png'];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// Network first, so updates show up; fall back to the cache when offline.
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request).then((res) => {
    const copy = res.clone();
    caches.open(CACHE).then((c) => c.put(e.request, copy));
    return res;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
