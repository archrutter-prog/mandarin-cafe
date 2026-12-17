/* Keeps the whole app on the phone so it works with no signal. */
importScripts('content.js');
const CACHE = 'mandarin-cafe-1', CORE = ['./', 'index.html', 'app.js', 'content.js', 'tune.js', 'mic.js', 'manifest.webmanifest', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png',
  'fonts/andika-400.woff2', 'fonts/andika-400-ext.woff2', 'fonts/andika-700.woff2', 'fonts/andika-700-ext.woff2'];
const SOUNDS = [...Object.keys(CONTENT.words).map(k => 'w-' + k), ...Object.keys(CONTENT.lines).map(k => 's-' + k), ...Object.keys(CONTENT.syllables).flatMap(s => [1, 2, 3, 4].map(n => 't-' + s + n))].map(n => `audio/${n}.mp3`);
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll([...CORE, ...SOUNDS].map(u => new Request(u, {cache: 'no-cache'})))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const saved = () => caches.match(e.request, {ignoreSearch: true});
  // Sounds, fonts and icons come straight from the phone. The page itself checks for a newer version first.
  if (/\/(audio|fonts|icons)\//.test(u.pathname)) e.respondWith(saved().then(r => r || fetch(e.request)));
  else e.respondWith(fetch(e.request.url, {cache: 'no-cache'}).then(r => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); } return r; }).catch(() => saved().then(r => r || caches.match('index.html'))));
});
