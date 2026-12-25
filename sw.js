/* Service Worker — GH Performance */
const CACHE = 'gh-performance-v45';
const GIF_CACHE = 'gh-gifs-v1';
const ASSETS = [
  './', './index.html', './manifest.json',
  './icons/icon.svg', './icons/icon-maskable.svg'
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== GIF_CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
function isGifRequest(url){
  return url.hostname === 'raw.githubusercontent.com' &&
    (url.pathname.toLowerCase().endsWith('.gif') || url.pathname.includes('/videos/'));
}
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  /* GIFs dos exercícios: cache próprio, cache-first, continua disponível offline */
  if (isGifRequest(url)){
    e.respondWith(caches.open(GIF_CACHE).then(cache =>
      cache.match(req).then(hit => {
        if (hit) return hit;
        return fetch(req).then(res => {
          if (res && (res.ok || res.type === 'opaque')){
            cache.put(req, res.clone()).catch(() => {});
          }
          return res;
        }).catch(() => cache.match(req).then(x => x || Response.error()));
      })
    ));
    return;
  }
  if (url.origin !== self.location.origin) return;
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
    const copy = res.clone();
    caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {});
    return res;
  }).catch(() => caches.match('./index.html'))));
});
