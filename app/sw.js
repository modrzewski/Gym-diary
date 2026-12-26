/* Gym Diary – działanie bez internetu (wersja webowa / iPhone) */
const V = new URL(location).searchParams.get('v') || '0', C = 'gymdiary-' + V;
const FILES = ['./', 'index.html', 'app.js', 'i18n.js', 'storage.js', 'version.js', 'vendor/jszip.min.js', 'manifest.webmanifest',
  'icon-192.png', 'icon-512.png', 'apple-touch-icon.png', 'logo-mark.png', 'oswald-latin-700-normal.woff2', 'oswald-latin-ext-700-normal.woff2'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('gymdiary-') && x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  // zawsze najpierw sieć (wszystkie pliki z tej samej wersji), bez internetu – kopia z telefonu
  e.respondWith(Promise.race([
    fetch(r, { cache: 'no-cache' }).then(x => { if (x.ok) { const y = x.clone(); caches.open(C).then(c => c.put(r, y)); } return x; }),
    new Promise((_, no) => setTimeout(no, 4000))
  ]).catch(() => caches.match(r, { ignoreSearch: true }).then(x => x || (r.mode === 'navigate' ? caches.match('index.html') : Response.error()))));
});
