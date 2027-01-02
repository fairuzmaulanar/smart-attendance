# Smart Attendance: Frontend PWA

Sistem absensi online dan manajemen karyawan. Absensi memakai **verifikasi wajah, deteksi liveness, dan GPS**. Dashboard dipakai HRD, Owner, dan Super Admin.

- **Frontend** (folder ini): PWA statis HTML/CSS/JS untuk **GitHub Pages**, tanpa framework dan tanpa CDN.
- **Backend**: Google Apps Script (REST API JSON) + Google Sheets + Google Drive. Berkas `.gs` diberikan terpisah, tidak ada di repositori ini.

## Mulai cepat

1. Isi `js/config.js` dengan URL Web App Apps Script (berakhiran `/exec`):
   ```js
   window.CONFIG = { GAS_API_URL: 'https://script.google.com/macros/s/AKfycb…/exec' };
   ```
   Jika dikosongkan (`''`), aplikasi berjalan dalam **MODE DEMO**. Datanya tersimpan di peramban, cocok untuk mencoba tampilan. Akun demo: `admin`, `hrd`, `owner`, `manager`, `karyawan` dengan sandi `Demo12345`.

   Halaman login juga punya tombol akun demo tanpa sandi (data contoh di peramban, server tidak dihubungi). Matikan dengan `TOMBOL_DEMO: false` saat aplikasi mulai dipakai karyawan.
2. Unggah folder ini ke GitHub, lalu aktifkan **Settings → Pages → Deploy from a branch → main / (root)** dan centang **Enforce HTTPS** (wajib untuk kamera & GPS).
3. Langkah lengkap ada di `PANDUAN-INSTALASI.md`.

## Struktur

```
index.html              kerangka aplikasi
manifest.webmanifest    identitas PWA (pasang di layar utama HP)
DESIGN.md               arahan desain: dial, alasan tiap keputusan, catatan antislop
.github/                memasang server Apps Script dari GitHub (PANDUAN-INSTALASI.md bagian G14)
sw.js                   service worker: cache aset (API tidak pernah di-cache) dan menampilkan notifikasi HP
css/app.css             sistem desain berbasis token (navy #0F2A4A + emas #C9A227), tema terang & gelap
js/tema.js              tema Terang / Gelap / Ikuti sistem (dimuat lebih dulu agar tanpa kedipan)
js/config.js            SATU-SATUNYA berkas yang diubah: GAS_API_URL, NAMA_PERUSAHAAN (opsional), TOMBOL_DEMO
js/inti.js              API, cache SWR + batch + prefetch, sesi, router, notifikasi HP, tabel, grafik SVG
js/luring.js            absen tanpa sinyal: bekal dari server, antrean di HP, kirim otomatis
js/karyawan.js          beranda, absen (kamera+liveness+GPS), riwayat, jadwal, pengajuan, profil
js/wajah.js             face-api.js: deteksi, landmark, ekspresi, deskriptor 128-d (dimuat saat absen)
js/admin.js             dashboard & halaman admin (dimuat hanya untuk peran admin)
js/operasional.js       kunjungan, klaim biaya, slip gaji, dan penggajian (dimuat saat dibuka)
js/dokumen.js           dokumen karyawan dan kontak darurat (dimuat saat dibuka)
js/peringatan.js        surat teguran dan surat peringatan, termasuk PDF-nya (dimuat saat dibuka)
js/pinjaman.js          pinjaman karyawan dan surat persetujuan potongan gajinya (dimuat saat dibuka)
js/lapor.js             bahan lapor PPh 21 dan BPJS, serta data pajak karyawan (dimuat saat dibuka)
js/orang-contoh.js      ilustrasi orang tanpa wajah untuk karyawan contoh (dimuat hanya bila ada)
js/ikon.js              sprite ikon Lucide (dibangun otomatis)
demo/demo.js            mode demo: backend yang sama berjalan di peramban (boleh dihapus setelah TOMBOL_DEMO: false)
vendor/                 face-api + model, Leaflet, SheetJS, jsPDF, html5-qrcode, font (lihat vendor/LICENSES)
icons/                  ikon PWA (SEMENTARA: monogram "SA", ganti dengan logo perusahaan)
gambar/                 foto halaman login (sumber dan lisensi: gambar/LISENSI.md)
```

## Logo & tampilan

- **Logo belum resmi.** Ikon di `icons/` adalah placeholder berupa monogram "SA" di atas navy. Untuk memakai logo perusahaan, ganti `icons/icon.svg` dan `icons/icon-maskable.svg` (atau langsung file PNG dengan ukuran yang sama), lalu naikkan `VERSI` di `sw.js`.
- **Tema:** pengguna memilih Terang, Gelap, atau Ikuti sistem di menu **Profil**. Admin juga bisa memilihnya dari kotak nama di kaki sidebar.
- Arahan desain dan alasannya ada di `DESIGN.md`. Hasil audit antislop ada di folder `anti-slop/` milik proyek (tidak ikut repositori ini).

## Keamanan (ringkas & jujur)

- Semua keputusan absensi divalidasi **di server**: sesi HMAC, perangkat terdaftar, jam server (absen tanpa sinyal memakai jam HP dan ditinjau HRD), radius GPS (Haversine + akurasi), kecocokan wajah (deskriptor terenkripsi), tantangan liveness acak sekali pakai, dan absensi ganda.
- Server memberi **skor risiko** dari sinyal tidak langsung: selisih jam HP, akurasi GPS janggal, lompatan lokasi, koordinat identik, perangkat baru, peramban otomatis, dan kecocokan wajah di batas. Absensi berisiko ditandai untuk ditinjau HRD.
- **Batasan:** peramban dan Apps Script **tidak dapat** mendeteksi root, emulator, atau Fake GPS secara tegas. Itu memerlukan aplikasi Android native + Google Play Integrity API (fase berikutnya). Tidak ada klaim keamanan 100%.
- Tidak ada rahasia di frontend. Token dan kunci enkripsi hanya ada di **Script Properties** backend.
- Dokumen karyawan (KTP, ijazah, kontrak) tersimpan di Google Drive pemilik aplikasi tanpa tautan berbagi, tidak pernah disimpan di HP, dan setiap pembukaan oleh orang lain dicatat.
- Surat peringatan hanya bisa dibaca karyawannya, atasannya, dan peran yang diberi hak. Isinya tidak disimpan di HP, dan notifikasinya tidak menyebut kata peringatan.
- Pinjaman hanya bisa dilihat karyawannya, HRD, Owner, dan Super Admin. Atasan langsung tidak bisa melihatnya. Datanya tidak disimpan di HP.
- Ketukan istirahat yang belum terkirim disimpan di HP (`istirahat_<akun>`) sampai server menerimanya. Jamnya dihitung server dari selisih jam HP saat ditekan dan saat dikirim, lalu ditandai "Tanpa sinyal".
- NIK KTP dan nomor BPJS hanya bisa dilihat karyawannya, HRD, Owner, dan Super Admin. Manager tidak bisa melihatnya. Datanya tidak disimpan di HP, di Audit Log hanya tertulis 4 angka terakhir, dan setiap unduhan dicatat.

## Lisensi pihak ketiga

face-api.js (MIT, vladmandic), Leaflet (BSD-2), SheetJS CE (Apache-2.0), jsPDF & jsPDF-AutoTable (MIT), html5-qrcode (Apache-2.0), qrcode-generator (MIT), ikon Lucide (ISC), Plus Jakarta Sans (OFL). Teks lisensi ada di `vendor/LICENSES/`. Peta © kontributor OpenStreetMap.
