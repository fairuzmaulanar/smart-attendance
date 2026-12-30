/* Service worker Smart Attendance
   - Aset inti: precache + segarkan di latar (stale-while-revalidate)
   - Pustaka & model wajah (vendor/): cache-dulu (berversi, tidak berubah)
   - Navigasi & config.js: jaringan-dulu, salinan terakhir bila tanpa internet atau belum dijawab dalam 4 detik (sinyal lemah)
   - API Google Apps Script: TIDAK PERNAH di-cache */
const VERSI = 'sa-1.10.0';
const INTI = ['./', './index.html', './js/tema.js?v=1.10.0', './css/app.css?v=1.10.0', './js/config.js?v=1.10.0', './js/ikon.js?v=1.10.0', './js/inti.js?v=1.10.0', './js/luring.js?v=1.10.0', './js/karyawan.js?v=1.10.0', './js/mulai.js?v=1.10.0', './js/wajah.js?v=1.10.0',
  './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './vendor/fonts/pjs-400.woff2', './vendor/fonts/pjs-500.woff2', './vendor/fonts/pjs-600.woff2', './vendor/fonts/pjs-700.woff2'];
const segera = jar => Promise.race([jar, new Promise((ok, gagal) => setTimeout(() => gagal(new Error('lambat')), 4000))]);
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSI).then(c => c.addAll(INTI)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== VERSI && x !== 'sa-vendor').map(x => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET') return;
  if (u.origin !== location.origin) return;                         // GAS, peta OSM: langsung ke jaringan
  if (/\/js\/config\.js/.test(u.pathname)) {                         // konfigurasi selalu terbaru; tanpa internet memakai salinan terakhir
    e.respondWith(caches.open(VERSI).then(c => { const jar = fetch(r).then(res => { if (res.ok) c.put(r, res.clone()); return res; }); return segera(jar).catch(() => c.match(r, { ignoreSearch: true }).then(h => h || jar)); }));
    return;
  }
  if (r.mode === 'navigate') { const jar = fetch(r); e.respondWith(segera(jar).catch(() => caches.open(VERSI).then(c => c.match('./index.html')).then(h => h || jar))); return; }
  if (/\/vendor\//.test(u.pathname)) {                              // pustaka & model: cache-dulu, nomor versi aplikasi diabaikan. Bila isi vendor/ diganti, ganti juga nama 'sa-vendor' di berkas ini dan js/luring.js
    e.respondWith(caches.open('sa-vendor').then(c => c.match(r, { ignoreSearch: true }).then(h => h || fetch(r).then(res => { if (res.ok) c.put(r, res.clone()); return res; }))));
    return;
  }
  e.respondWith(caches.open(VERSI).then(c => c.match(r).then(h => {
    const jar = fetch(r).then(res => { if (res.ok) c.put(r, res.clone()); return res; }).catch(() => h);
    return h || jar;
  })));
});
