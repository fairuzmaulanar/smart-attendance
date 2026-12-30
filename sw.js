/* Service worker Smart Attendance
   - Aset inti: precache + segarkan di latar (stale-while-revalidate)
   - Pustaka & model wajah (vendor/): cache-dulu (berversi, tidak berubah)
   - Navigasi: jaringan-dulu, cadangan index.html saat offline
   - config.js: jaringan-dulu, salinan terakhir hanya saat tanpa internet
   - API Google Apps Script: TIDAK PERNAH di-cache */
const VERSI = 'sa-1.9.0';
const INTI = ['./', './index.html', './js/tema.js?v=1.9.0', './css/app.css?v=1.9.0', './js/config.js?v=1.9.0', './js/ikon.js?v=1.9.0', './js/inti.js?v=1.9.0', './js/karyawan.js?v=1.9.0', './js/mulai.js?v=1.9.0',
  './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './vendor/fonts/pjs-400.woff2', './vendor/fonts/pjs-500.woff2', './vendor/fonts/pjs-600.woff2', './vendor/fonts/pjs-700.woff2'];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSI).then(c => c.addAll(INTI)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== VERSI && x !== 'sa-vendor').map(x => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET') return;
  if (u.origin !== location.origin) return;                         // GAS, peta OSM: langsung ke jaringan
  if (/\/js\/config\.js/.test(u.pathname)) {                         // konfigurasi selalu terbaru; tanpa internet memakai salinan terakhir
    e.respondWith(caches.open(VERSI).then(c => fetch(r).then(res => { if (res.ok) c.put(r, res.clone()); return res; }).catch(() => c.match(r, { ignoreSearch: true }).then(h => h || Response.error()))));
    return;
  }
  if (r.mode === 'navigate') { e.respondWith(fetch(r).catch(() => caches.match('./index.html'))); return; }
  if (/\/vendor\//.test(u.pathname)) {                              // pustaka & model: cache-dulu
    e.respondWith(caches.open('sa-vendor').then(c => c.match(r).then(h => h || fetch(r).then(res => { if (res.ok) c.put(r, res.clone()); return res; }))));
    return;
  }
  e.respondWith(caches.open(VERSI).then(c => c.match(r).then(h => {
    const jar = fetch(r).then(res => { if (res.ok) c.put(r, res.clone()); return res; }).catch(() => h);
    return h || jar;
  })));
});
