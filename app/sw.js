/* Gym Diary – działanie bez internetu (wersja webowa / iPhone) */
const V = new URL(location).searchParams.get('v') || '0', C = 'gymdiary-' + V;
const FILES = ['./', 'index.html', 'app.js', 'i18n.js', 'storage.js', 'version.js', 'vendor/jszip.min.js', 'manifest.webmanifest',
  'icon-192.png', 'icon-512.png', 'apple-touch-icon.png', 'logo-mark.png', 'oswald-latin-700-normal.woff2', 'oswald-latin-ext-700-normal.woff2'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('gymdiary-') && x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  if (r.mode === 'navigate' || /version\.js$/.test(new URL(r.url).pathname)) {
    // najpierw sieć (żeby dostać nową wersję), bez internetu – kopia
    e.respondWith(Promise.race([fetch(r).then(x => { if (x.ok) { const y = x.clone(); caches.open(C).then(c => c.put(r, y)); } return x; }), new Promise((_, no) => setTimeout(no, 3500))])
      .catch(() => caches.match(r, { ignoreSearch: true }).then(x => x || caches.match('index.html'))));
    return;
  }
  e.respondWith(caches.open(C).then(c => c.match(r, { ignoreSearch: true }).then(x => x || fetch(r).then(y => { if (y.ok) c.put(r, y.clone()); return y; }))));
});
