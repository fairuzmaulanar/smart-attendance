# Panduan Instalasi Smart Attendance v1.1.0

Sistem absensi online dan manajemen karyawan untuk HP dan laptop. Absensi memakai verifikasi wajah, tantangan liveness, dan GPS. Ada dashboard HRD/Owner, pengajuan izin/cuti/lembur dan koreksi absen, laporan XLSX/PDF/CSV, hak akses per peran, audit log, scan QR petugas, dan notifikasi WhatsApp/email.

Panduan ini ditulis untuk orang yang belum pernah memakai Apps Script maupun Git. Kerjakan berurutan, dari atas ke bawah. Total waktunya kira-kira **60–90 menit**.

---

## 0. Yang Anda terima

| Berkas | Isi | Dipakai di |
|---|---|---|
| `appsscript.json` + 19 berkas `.gs` (diberikan satu per satu) | Backend: server API, database, keamanan | Google Apps Script (Tahap A) |
| `smart-attendance-v1.1.0.zip` | Frontend: tampilan aplikasi (PWA) | GitHub Pages (Tahap B) |
| `PANDUAN-INSTALASI.md` | Dokumen ini (salinannya juga ada di dalam ZIP) | Dibaca lebih dulu |

Yang Anda perlukan:
- **Satu akun Google** yang akan menjadi pemilik aplikasi. Spreadsheet database, folder foto, dan email notifikasi memakai akun ini. Sebaiknya akun khusus kantor (Google Workspace lebih longgar kuotanya, lihat Bagian 8).
- Laptop/komputer dengan Chrome atau Edge.
- Akun GitHub (gratis).

### Cara kerja singkat

```
HP / laptop karyawan  ──►  GitHub Pages (tampilan, kamera, GPS, face-api)
                                │  kirim data (HTTPS, JSON)
                                ▼
                       Google Apps Script (server API)
                                │
                 Google Sheets (database) + Google Drive (foto)
```

Kunci rahasia (kunci sesi, kunci enkripsi biometrik, token Fonnte) hanya tersimpan di **Script Properties** proyek Apps Script Anda. Rahasia tidak ada di spreadsheet, di GitHub, maupun di browser.

---

## Tahap A: Backend (Google Apps Script)

### A1. Buat proyek Apps Script
1. Pastikan Chrome sedang masuk dengan akun Google pemilik aplikasi.
2. Buka **https://script.google.com/home/projects/create**.
3. Klik judul **Proyek tanpa judul** di kiri atas, ganti menjadi `Smart Attendance Backend`, lalu klik **Ganti nama**.

### A2. Tampilkan berkas `appsscript.json`
1. Di bilah kiri, klik ikon roda gigi **⚙ Setelan proyek**.
2. Centang **Tampilkan file manifes "appsscript.json" di editor**.
3. Kembali ke **< > Editor**. Sekarang ada `Kode.gs` dan `appsscript.json`.

> Bila Apps Script Anda berbahasa Inggris: **Project Settings** → **Show "appsscript.json" manifest file in editor**. Berkas bawaannya bernama `Code.gs`.

### A3. Tempel 23 berkas backend
Urutan yang disarankan (urutan sebenarnya bebas, karena semua berkas dibaca bersamaan):

| No | Berkas | Isi |
|---|---|---|
| 1 | `appsscript.json` | Zona waktu Asia/Jakarta, runtime V8, setelan Web App |
| 2 | `00_Config.gs` | Skema tabel, peran, menu, pengaturan bawaan |
| 3 | `01_Inti.gs` | Cache, mesin database cepat, utilitas |
| 4 | `02_Keamanan.gs` | Sandi, token sesi, enkripsi biometrik |
| 5 | `03_Akses.gs` | Hak akses per peran |
| 6 | `04_Kode.gs` | Pintu masuk API (`doGet`/`doPost`) |
| 7 | `05_Auth.gs` | Login dan boot aplikasi |
| 8 | `06_Absensi.gs` | Absensi: GPS, wajah, liveness, skor risiko |
| 9 | `07_Wajah.gs` | Pendaftaran wajah (dengan persetujuan UU PDP) |
| 10 | `08_Pengajuan.gs` | Izin, cuti, lembur, koreksi absen, persetujuan |
| 11 | `09_Admin.gs` | Dashboard, monitoring, karyawan, organisasi |
| 12 | `10_Laporan.gs` | Data laporan |
| 13 | `11_ScanQR.gs` | Pos scan QR petugas |
| 14 | `12_Notifikasi.gs` | WhatsApp (Fonnte), email, pengumuman |
| 15 | `13_Migrasi.gs` | Impor dari spreadsheet lama |
| 16 | `14_Setup.gs` | Setup awal, pemicu, backup |
| 17 | `16_Operasional.gs` | Kunjungan, klaim biaya, izin per jam, penggajian |
| 18 | `17_NotifikasiHP.gs` | Notifikasi langsung ke HP |
| 19 | `18_Dokumen.gs` | Dokumen karyawan dan kontak darurat |
| 20 | `19_Peringatan.gs` | Surat teguran dan surat peringatan |
| 21 | `20_Pinjaman.gs` | Pinjaman karyawan dan cicilannya |
| 22 | `21_Istirahat.gs` | Absen istirahat dan laporannya |
| 23 | `22_Lapor.gs` | Bahan lapor pajak dan BPJS |

Cara menempel:
- **`appsscript.json`** sudah ada. Klik berkas itu, tekan **Ctrl+A**, lalu tempel isi berkas `appsscript.json` dari paket dan tekan **Ctrl+S**.
- **Berkas `.gs` pertama (`00_Config`)**: jangan buat baru. Klik **⋮** di samping `Kode.gs` → **Ganti nama** → ketik `00_Config` → Enter. Tempel isinya (Ctrl+A lalu Ctrl+V), lalu Ctrl+S.
- **Berkas lainnya**: klik **+** di samping tulisan **Berkas** → **Skrip** → ketik nama tanpa `.gs` (contoh `01_Inti`) → Enter. Tempel isinya, lalu Ctrl+S.

Pastikan tidak ada titik oranye (tanda belum disimpan) di nama berkas mana pun.

> Lebih mudah: pakai halaman **Panduan Pasang Smart Attendance** (Artifact). Halaman itu punya tombol **Salin nama** dan **Salin isi** untuk setiap berkas.

### A4. Jalankan `setupAppEnvironment` sekali
1. Buka berkas `14_Setup.gs`.
2. Di toolbar atas, pada pilihan fungsi (di sebelah **▷ Jalankan**), pilih **setupAppEnvironment**.
3. Klik **▷ Jalankan**. Saat muncul **Otorisasi diperlukan**, klik **Tinjau izin** dan pilih akun Anda.
4. Google menampilkan **Google belum memverifikasi aplikasi ini**. Ini wajar untuk aplikasi buatan sendiri. Klik **Lanjutan** → **Buka Smart Attendance Backend (tidak aman)** → **Izinkan**.
5. Tunggu sampai **Log eksekusi** menulis `✅ SETUP SELESAI: Smart Attendance 1.1.0`.

Setup ini otomatis membuat:
- Folder Drive **📁 Smart Attendance** dengan subfolder `Bukti_Absensi`, `Referensi_Wajah`, `Lampiran_Pengajuan`, dan `Backup`.
- Spreadsheet **🗃️ Database · Smart Attendance** beserta semua tab (absensi dipisah per bulan: `Absensi_YYYYMM`).
- Rahasia `SESSION_SECRET` dan `ENC_KEY` di Script Properties.
- Pengaturan bawaan, cabang contoh "Kantor Pusat", 4 departemen, 3 shift, dan akun **Super Admin**.
- Pemicu: `pemicuMenit` (antrean notifikasi, pengingat, pemanas cache) dan `pemicuHarian` (backup dan hapus foto lama, pukul 01:00).

Setup aman dijalankan ulang. Rahasia dan data yang sudah ada tidak ditimpa.

### A5. Catat sandi Super Admin
Log eksekusi menampilkan:

```
🔐 AKUN SUPER ADMIN (catat sekarang, hanya tampil sekali di log ini):
   Email/NIK : admin
   Sandi     : k7Qm…(acak)…X2p
```

**Simpan sandi ini sekarang.** Sandi hanya tampil sekali, dan wajib diganti saat masuk pertama kali. Bila hilang, jalankan fungsi `resetSandiSuperAdmin` dari editor. Sandi baru akan muncul di log.

### A6. Terbitkan sebagai Aplikasi Web
1. Klik **Deploy** (kanan atas) → **Deployment baru**.
2. Klik ikon roda gigi di samping **Pilih jenis** → **Aplikasi web**.
3. Isi kolomnya:
   - **Deskripsi**: `v1.1.0`
   - **Jalankan sebagai**: **Saya**
   - **Yang memiliki akses**: **Siapa saja**
4. Klik **Deploy**, lalu salin **URL Aplikasi web** (berakhiran `/exec`).

> ⚠️ Pilih **Siapa saja**, bukan "Siapa saja yang memiliki Akun Google". Data tetap terlindungi karena setiap permintaan diperiksa token login yang ditandatangani server.

### A7. Uji koneksi
Buka URL `/exec` di tab baru. Tes berhasil bila muncul teks yang diawali:

```
{"ok":true,"data":{"app":"Smart Attendance","versi":"1.1.0"
```

---

## Tahap B: Frontend (GitHub Pages)

> Istilah singkat:
> - **Repository** (repo) adalah folder proyek di GitHub.
> - **Commit** berarti menyimpan perubahan beserta catatannya.
> - **Push** berarti mengirim commit ke GitHub.
> - **Branch** adalah cabang versi proyek; yang dipakai di sini bernama `main`.

### B1. Ekstrak ZIP dan kenali folder kerjanya
1. Klik kanan `smart-attendance-v1.1.0.zip` → **Extract All / Ekstrak Semua**.
2. Hasilnya adalah folder **`smart-attendance-v1.1.0`**. Di dalamnya **langsung** ada `index.html`, `sw.js`, `manifest.webmanifest`, serta folder `css`, `js`, `vendor`, `icons`, dan `demo`.

**Folder `smart-attendance-v1.1.0` inilah folder tempat Anda menjalankan `git init`.** Jangan masuk lebih dalam, dan jangan naik satu level. Berkas backend `.gs` sengaja tidak ada di dalam ZIP.

> Bila saat mengekstrak Windows membuat dua folder bersarang (`smart-attendance-v1.1.0\smart-attendance-v1.1.0\`), pakai folder **yang di dalamnya langsung terlihat `index.html`**.

### B2. Isi alamat server di `js/config.js`
Buka `js/config.js` dengan Notepad (klik kanan → **Buka dengan** → **Notepad**). Ganti seluruh isinya dengan baris berikut, memakai URL `/exec` dari langkah A6:

```js
window.CONFIG = { GAS_API_URL: 'https://script.google.com/macros/s/AKfycb…/exec' };
```

Simpan dengan Ctrl+S. Hanya baris ini yang perlu Anda ubah di frontend.

> Bila `GAS_API_URL` dibiarkan kosong (`''`), aplikasi berjalan dalam **mode demo** (ada lencana **Demo** di atas layar): data contoh tersimpan di browser dan tidak tersambung ke server. Mode ini cocok untuk mencoba tampilan.

### B3. Pasang Git (sekali saja)
- **Windows**: unduh dari https://git-scm.com/download/win, lalu klik **Next** sampai selesai.
- **Mac**: buka Terminal, ketik `git --version`, dan ikuti tawaran pemasangan.

Buka **PowerShell** (Windows) atau **Terminal** (Mac), lalu jalankan dua perintah ini. Ganti nama dan email dengan milik Anda:

```bash
git config --global user.name "Nama Lengkap Anda"
git config --global user.email "email-akun-github@contoh.com"
```

### B4. Buat repository di GitHub
1. Buka https://github.com/new.
2. **Repository name**: `smart-attendance`.
3. Pilih **Public**. GitHub Pages gratis hanya tersedia untuk repo publik, dan ini aman karena frontend tidak berisi rahasia apa pun.
4. **Jangan** centang *Add a README file*.
5. Klik **Create repository**.

### B5. Kirim folder ke GitHub
1. Di File Explorer, buka folder `smart-attendance-v1.1.0`. Klik kolom alamat di atas, ketik `powershell`, lalu tekan Enter.
2. **Periksa dulu** dengan perintah berikut. Hasilnya harus menampilkan `index.html`, `css`, dan `js` langsung di daftar:
   ```powershell
   dir
   ```
   Bila yang muncul justru folder lain berisi `index.html`, masuk dulu ke folder itu dengan `cd`. Git tidak akan memperingatkan Anda bila foldernya salah, dan situs nantinya hanya menampilkan 404.
3. Jalankan perintah berikut **satu per satu**:
   ```bash
   git init
   git add .
   git commit -m "Smart Attendance v1.1.0"
   git branch -M main
   git remote add origin https://github.com/USERNAME/smart-attendance.git
   git push -u origin main
   ```
   - Perhatikan **titik** di akhir `git add .`.
   - Ganti `USERNAME` dengan username GitHub Anda.
   - Saat `push`, pilih **Sign in with your browser** bila ditawarkan.
   - Bila diminta **Password**: GitHub tidak menerima sandi akun biasa. Buat token di https://github.com/settings/tokens → **Generate new token (classic)**, centang **repo**, lalu salin token `ghp_…` dan tempel sebagai password. Layar memang tidak menampilkan apa pun saat token ditempel; tekan Enter saja.
   - Berhasil bila muncul `Writing objects: 100%` dan `* [new branch] main -> main`.
   - Peringatan `LF will be replaced by CRLF` boleh diabaikan.

### B6. Aktifkan GitHub Pages
Di halaman repo: **Settings** → **Pages**.

| Kolom | Nilai |
|---|---|
| Source | **Deploy from a branch** |
| Branch | **main** · **/ (root)** → **Save** |
| Enforce HTTPS | ✅ **wajib dicentang** (kamera dan GPS diblokir browser tanpa HTTPS) |

Tunggu 1–2 menit, lalu muat ulang halaman. Akan muncul tulisan **Your site is live at `https://USERNAME.github.io/smart-attendance/`**.

### B7. Cara memperbarui frontend nanti
Dari folder yang sama, jalankan:

```bash
git add .
git commit -m "Keterangan perubahan"
git push
```

Bila Anda mengubah berkas JS/CSS, naikkan juga nilai `VERSI` di `sw.js` (misal dari `'sa-1.1.0'` menjadi `'sa-1.1.1'`). Dengan begitu HP pengguna mengambil versi baru, bukan versi lama dari cache aplikasi.

---

## Tahap C: Masuk pertama & setelan awal (Super Admin)

> Kartu **Persiapan sebelum dipakai** di Dashboard menampilkan langkah yang belum beres, dan hilang sendiri setelah semuanya selesai. Hanya Super Admin yang melihatnya.

1. **Masuk.** Buka `https://USERNAME.github.io/smart-attendance/`. Isi **Email atau NIK**: `admin` dan sandi dari langkah A5. Aplikasi akan meminta Anda membuat sandi baru (minimal 8 karakter, berisi huruf dan angka).
2. **Identitas perusahaan.** Buka menu **Pengaturan** → tab **Kebijakan absensi**. Isi **Nama perusahaan** dan **Alamat aplikasi** (`https://USERNAME.github.io/smart-attendance/`, dipakai untuk tautan di notifikasi), lalu klik **Simpan perubahan**. Kebijakan lain juga bisa diatur di sini:
   - ambang kecocokan wajah;
   - akurasi GPS;
   - jam buka absen;
   - ambang persetujuan Owner;
   - jatah cuti, batas lembur, dan koreksi absen (lihat bagian K);
   - masa simpan foto.
   Isi juga **Mulai dipakai sejak** dengan tanggal pertama karyawan wajib absen. Hari kerja sebelum tanggal itu tidak dihitung alpa. Bila dikosongkan, hitungannya dimulai sejak akun masing-masing karyawan dibuat.
3. **Lokasi kantor.** Buka menu **Departemen & Cabang**. Pada "Kantor Pusat", klik **Ubah cabang**. Klik peta atau geser penanda ke titik pusat kantor, atau tekan **Lokasi saya** bila Anda sedang berada di kantor. Isian **Latitude** dan **Longitude** terisi otomatis. Atur **Radius** (misal 100 m), lalu klik **Simpan**. Tambah cabang lain dengan **Tambah cabang**. Departemen dan hari libur juga diatur di menu ini.
4. **Shift.** Buka menu **Jadwal Kerja**. Sesuaikan shift Reguler, Pagi, dan Malam. Shift yang melewati tengah malam didukung.
5. **Karyawan.** Buka menu **Karyawan**.
   - Satu per satu: klik **Tambah karyawan**. Sandi awal tampil **sekali**; berikan ke karyawan. Mereka wajib menggantinya saat masuk pertama.
   - Banyak sekaligus: klik **Impor CSV** → **Unduh templat CSV**, isi templatnya, lalu unggah. Ada pratinjau sebelum data disimpan. Daftar sandi awal bisa diunduh sebagai CSV; simpan dan bagikan dengan aman.
   - Peran yang tersedia: `KARYAWAN`, `MANAGER`, `HRD`, `OWNER`, `SUPERADMIN`. Petugas pos scan QR diberi centang **Petugas Pos Scan QR** di form karyawan. Kartu QR karyawan dicetak lewat **Cetak kartu QR**.
6. **Hak akses (opsional).** Buka menu **Hak Akses** untuk mencentang **Lihat/Ubah** per fitur bagi setiap peran. Selama belum diatur, berlaku hak bawaan peran.
7. **Notifikasi (opsional).** Buka **Pengaturan** → tab **Notifikasi WA & Email**:
   1. Tempel **Token Fonnte** (dari dashboard fonnte.com). Token disimpan di Script Properties dan setelah itu hanya tampil tersamar.
   2. Nyalakan saklar **WhatsApp** dan/atau **Email**, lalu centang kanal per kejadian.
   3. Klik **Simpan notifikasi**.
   4. Coba dengan **Kirim uji**.
8. **Karyawan mulai absen.** Karyawan membuka alamat situs di HP, masuk, lalu:
   1. Pasang aplikasi ke layar utama (Bagian D).
   2. Ketuk **Daftarkan wajah**, baca dan setujui pernyataan persetujuan data biometrik, lalu ikuti 3 pose.
   3. Ketuk **Absen** dan ikuti tantangan acak (kedip, tengok kiri/kanan, atau senyum). GPS dan wajah diperiksa server.

9. **Logo & tampilan.** Ikon aplikasi saat ini **sementara** (monogram "SA" di atas navy). Bila sudah ada logo perusahaan, ganti berkas di folder `icons/` dengan nama dan ukuran yang sama, naikkan `VERSI` di `sw.js`, lalu kirim ulang ke GitHub. Setiap pengguna bisa memilih tampilan **Terang**, **Gelap**, atau **Ikuti sistem** di menu **Profil**.

HP pertama yang dipakai karyawan otomatis terdaftar sebagai perangkatnya. HP lain, atau browser yang data situsnya dihapus, memerlukan persetujuan HRD: menu **Perangkat & Wajah** → **Setujui perangkat**.

---

## D. Pasang di HP (PWA, tanpa Play Store)

- **Android (Chrome)**: buka alamat situs → menu **⋮** → **Instal aplikasi** (atau **Tambahkan ke layar utama**).
- **iPhone (Safari)**: buka alamat situs → tombol **Bagikan** → **Tambahkan ke Layar Utama** → **Tambah**.

Saat pertama kali absen, izinkan **Kamera** dan **Lokasi**. Bila izin terlanjur ditolak, buka setelan situs di browser lalu ubah ke **Izinkan**.

---

## E. Pindah data dari aplikasi absensi lama (opsional)

Buka menu **Migrasi Data** (khusus Super Admin):
1. Tempel URL atau ID spreadsheet lama. Spreadsheet itu harus ada di akun Google yang sama, dan **hanya dibaca**, tidak pernah diubah.
2. Klik **Pindai** (uji coba tanpa menulis). Anda akan melihat berapa baris yang akan ditambah, diperbarui, atau dilewati. Kolom dicocokkan berdasarkan nama header, termasuk nama yang mirip (alias).
3. Klik **Jalankan**. Proses ini idempoten: menjalankan ulang tidak membuat data ganda. Jalankan sekali lagi tepat sebelum beralih penuh, agar data terbaru dari aplikasi lama ikut pindah.

Untuk rencana pindah ke PostgreSQL nanti, jalankan fungsi `eksporSkemaPostgres` dari editor. Hasilnya adalah DDL tabel di log.

---

## F. Mode demo

Di halaman login ada kotak **Akun demo, masuk cepat sebagai** dengan lima tombol: Super Admin, HRD, Owner, Manager, dan Karyawan. Satu klik langsung masuk, tanpa email dan sandi.

- Isinya data contoh yang berjalan di browser itu saja. Server, spreadsheet, dan akun asli **tidak disentuh**, dan absen di mode demo **tidak tercatat**.
- Bilah biru **Mode demo** di atas halaman dipakai untuk berganti peran tanpa kembali ke halaman login. **Keluar demo** menghapus data percobaan dan kembali ke login biasa.
- Mode demo hanya berlaku di tab itu. Tab lain yang sedang memakai akun asli tidak terpengaruh.

**Matikan tombolnya saat aplikasi mulai dipakai karyawan**, supaya tidak ada yang mengira sudah absen padahal sedang di mode demo. Di `js/config.js`, ubah `TOMBOL_DEMO: true` menjadi `TOMBOL_DEMO: false`, lalu push. Setelah dimatikan, folder `demo/` boleh dihapus dari repo.

Bila `GAS_API_URL` di `js/config.js` dikosongkan, seluruh aplikasi berjalan dalam mode demo. Akun demo `admin`, `hrd`, `owner`, `manager`, dan `karyawan` juga bisa diketik di form dengan sandi `Demo12345`.

### Data contoh di aplikasi sungguhan (opsional)

Untuk uji coba atau presentasi sebelum karyawan asli dimasukkan, isi aplikasi dengan data contoh yang tampak seperti dipakai sehari-hari:

1. Di Apps Script, klik **+** di samping **Berkas** → **Skrip**, beri nama `15_Foto_Contoh`, tempel isi `15_Foto_Contoh.gs`, lalu simpan (Ctrl+S). Berkas ini butuh server versi 1.1.0. Tidak ada berkas lain yang diubah, dan **tidak perlu deploy ulang**.
2. Pilih fungsi **isiContohLengkap**, lalu klik **▷ Jalankan**. Bila log menulis "Belum selesai karena batas waktu", jalankan **isiFotoContoh** sekali lagi: yang sudah jadi tidak diulang.
3. Catat isi **Log eksekusi**: sandi bersama untuk semua akun contoh (hanya tampil sekali) dan empat akun untuk mencoba tiap peran (Owner, HRD, Manager, Karyawan). Akun tersebut bisa masuk dengan NIK atau email.
4. Buka aplikasi lalu muat ulang (Ctrl+Shift+R).

Tanpa `15_Foto_Contoh.gs`, jalankan **isiDataContoh** di `14_Setup.gs`: datanya sama, hanya tanpa foto.

Yang dibuat:
- 32 karyawan di Kantor Pusat, Cabang Bandung, dan Cabang Surabaya, dengan 7 departemen dan 3 shift.
- Absensi 60 hari terakhir sampai jam saat fungsi dijalankan, termasuk yang terlambat, pulang cepat, scan QR oleh petugas, dan kasus mencurigakan (sebagian sudah ditinjau).
- Pengajuan izin, cuti, lembur, dan koreksi absen (menunggu, disetujui, ditolak), lengkap dengan riwayat persetujuan, saldo cuti, dan rekap lembur.
- Perangkat dan wajah terdaftar, termasuk 2 HP yang menunggu persetujuan.
- Foto orang **tanpa wajah** (ilustrasi, bukan orang sungguhan): foto profil, foto referensi, foto absen masuk dan pulang, serta surat sakit bertanda CONTOH. Absen lewat scan QR, centang manual, dan koreksi memang tidak berfoto.
- Shift bergilir, rencana pindah jadwal, dan karyawan kontrak yang segera berakhir.
- Hari libur nasional (Natal dan Tahun Baru) serta cuti bersama 24 Desember 2026.

Catatan:
- Akun coba **Karyawan** sengaja belum mendaftarkan HP dan wajah, dan belum absen hari ini. Dengan begitu Anda bisa mencoba seluruh alur absen dengan wajah Anda sendiri.
- Email contoh memakai domain `example.com`, dan nomor HP contoh dibuat acak. Aplikasi **tidak pernah** mengirim WA atau email ke karyawan contoh, tidak memasukkannya ke pengumuman, dan tidak mengecek nomornya ke Fonnte, karena nomor acak bisa saja milik orang lain.
- **Sebelum dipakai sungguhan**, jalankan fungsi **hapusContohLengkap** (atau **hapusDataContoh** bila tidak memakai `15_Foto_Contoh.gs`). Semua karyawan contoh beserta absensi, pengajuan, perangkat, wajah, kasus, dan scan miliknya akan dihapus. Departemen dan cabang yang dibuat oleh data contoh juga dihapus, kecuali sudah dipakai karyawan asli. Folder Drive "Foto Contoh" dipindahkan ke Sampah. Data asli dan hari libur nasional tidak disentuh.
- Foto profil hanya muncul untuk karyawan contoh. Karyawan asli tetap memakai inisial nama.

---

## G. Pemeliharaan

| Kebutuhan | Caranya |
|---|---|
| Mengubah kode backend langsung di Apps Script | Simpan, lalu **Deploy** → **Kelola deployment** → ikon pensil → **Versi: Versi baru** → **Deploy**. URL `/exec` tetap sama. Bila memakai pemasangan otomatis (**G14**), jangan lakukan ini: perubahannya akan diganti oleh kode dari GitHub |
| Mengedit data langsung di spreadsheet | Hasilnya terlihat di aplikasi dalam ≤ 1 jam. Bila ingin segera: menu **Pengaturan** → tab **Sistem & backup** → **Bersihkan cache server**, atau jalankan `bersihkanCache` dari editor |
| Backup | Otomatis tiap hari pukul 01:00 ke folder `Backup` (jumlah salinan diatur di Pengaturan). Backup manual: **Pengaturan** → tab **Sistem & backup** → **Backup sekarang** |
| Cek kesehatan sistem | Jalankan `cekKesehatan` dari editor: versi, pemicu aktif, sisa kuota email |
| Karyawan lupa sandi | Tekan **Lupa sandi?** di halaman masuk, lihat bagian **G8**. HRD juga tetap bisa mereset dari menu **Karyawan** |
| Lupa sandi Super Admin | Tekan **Lupa sandi?** bila email atau nomor HP-nya sudah diisi. Bila belum, jalankan `resetSandiSuperAdmin` dari editor |
| Curiga ada sesi bocor | Jalankan `rotasiSecretSesi`. Semua pengguna harus masuk ulang |
| Mencoba data contoh | Jalankan `isiDataContoh`, lalu hapus dengan `hapusDataContoh` sebelum dipakai sungguhan. Lihat bagian F |
| Naik dari versi 1.0.x ke 1.1.0 | Lihat bagian **G2** di bawah tabel ini |
| Naik dari versi 1.1.0 ke 1.2.0 | Lihat bagian **G3** |
| Naik dari versi 1.2.0 ke 1.16.0 | Lihat bagian **G4**, atau pasang otomatis lewat **G14** |
| Memasang server dari GitHub tanpa menempel berkas | Lihat bagian **G14** |
| Menghitung dan menerbitkan gaji | Lihat bagian **G5** |
| Absen saat HP tidak ada sinyal | Lihat bagian **G7** |
| Notifikasi langsung ke HP | Lihat bagian **G9** |
| Atasan lama memutuskan pengajuan | Lihat bagian **G10** |
| Mengirim pengumuman dan melihat siapa yang sudah membaca | Lihat bagian **G11** |
| Karyawan bertukar shift dengan rekan | Lihat bagian **G12** |
| Melihat siapa saja yang cuti sebelum menyetujui | Lihat bagian **G13** |
| Mengumpulkan KTP, ijazah, kontrak, dan kontak darurat karyawan | Lihat bagian **G15** |
| Memberi surat teguran atau surat peringatan | Lihat bagian **G16** |
| Memberi pinjaman yang dicicil lewat potongan gaji | Lihat bagian **G17** |
| Mencatat jam istirahat dan melihat siapa yang lewat batas | Lihat bagian **G18** |
| Menyiapkan laporan PPh 21 dan BPJS tiap bulan | Lihat bagian **G19** |

### G2. Naik dari versi 1.0.x ke 1.1.0

1. **Backup dulu.** Di aplikasi, buka **Pengaturan** → **Sistem & backup** → **Backup sekarang**.
2. **Backend.** Di Apps Script, ganti isi 11 berkas berikut, lalu simpan: `00_Config`, `01_Inti`, `04_Kode`, `06_Absensi`, `08_Pengajuan`, `09_Admin`, `10_Laporan`, `11_ScanQR`, `12_Notifikasi`, `13_Migrasi`, `14_Setup`. Bila Anda masih memakai 1.0.0 atau 1.0.1, ganti juga `02_Keamanan`.
3. **Terbitkan.** **Deploy** → **Kelola deployment** → ikon pensil → **Versi: Versi baru** → **Deploy**. Jangan pilih **Deployment baru**, karena alamat `/exec` akan berubah dan aplikasi tidak tersambung.
4. **Frontend.** Timpa isi folder repository dengan isi ZIP 1.1.0, kecuali `js/config.js`. Setelah itu jalankan `git add .` → `git commit -m "v1.1.0"` → `git push`.
5. **Buka aplikasi** dan muat ulang (Ctrl+Shift+R). Pada permintaan pertama, server menambahkan tab dan kolom baru secara otomatis. Data lama tidak berubah, dan `setupAppEnvironment` tidak perlu dijalankan ulang.

Setelah naik versi, HRD perlu melengkapi data berikut:

- **Karyawan**: isi jenis kelamin, tanggal bergabung, dan status kepegawaian. Pakai saringan **Data belum lengkap** di halaman Karyawan, atau impor CSV dengan kolom `nik, nama, jenis_kelamin, tanggal_masuk, status_kerja, akhir_kontrak`.
- **Saldo cuti**: buka **Karyawan** → tab **Saldo cuti**, lalu masukkan cuti yang sudah dipakai sebelum aplikasi dipasang.
- **Hari libur**: tandai cuti bersama dengan jenis **Cuti bersama**, bukan libur resmi.

### G3. Naik dari versi 1.1.0 ke 1.2.0

1. Di aplikasi, buka **Pengaturan** → **Sistem** → **Backup sekarang**.
2. Di Apps Script, ganti isi **4 berkas**, lalu simpan: `00_Config`, `04_Kode`, `06_Absensi`, `09_Admin`.
3. **Deploy** → **Kelola deployment** → ikon pensil → **Versi: Versi baru** → **Deploy**.

Tidak ada tab atau kolom baru, dan data lama tidak berubah. Yang berubah adalah cara menghitung:

- Hari kerja sebelum aplikasi dipakai tidak lagi dihitung alpa (lihat **Mulai dipakai sejak** di Pengaturan).
- Karyawan tanpa jadwal (fleksibel) tidak pernah dihitung alpa atau terlambat.
- Saat server ramai, absen yang dikirim ulang otomatis langsung tercatat tanpa pindai wajah ulang.

### G4. Naik dari versi 1.2.0 ke 1.16.0

Versi ini menambah kunjungan klien, klaim biaya, penggajian lengkap dengan persetujuan Owner dan PPh 21, izin per jam, penanda karyawan lapangan, tanggal terakhir bekerja, upah minimum per cabang, uang kompensasi kontrak, absen tanpa sinyal, lupa sandi mandiri, pengingat absen masuk dan pulang menurut shift tiap orang, pengingat untuk atasan yang belum memutuskan pengajuan, notifikasi langsung ke HP, pengumuman yang tersimpan di aplikasi, tukar shift antar karyawan, kalender cuti tim untuk atasan dan HRD, dokumen karyawan dan kontak darurat, surat peringatan, pinjaman karyawan dengan cicilan otomatis, absen istirahat, serta bahan lapor PPh 21 dan BPJS.

1. Di aplikasi, buka **Pengaturan** → **Sistem & backup** → **Backup sekarang**.
2. Di Apps Script, klik **+** → **Skrip**, beri nama `22_Lapor`, lalu tempel isinya. Ulangi untuk `21_Istirahat`, `20_Pinjaman`, `19_Peringatan`, `18_Dokumen`, `17_NotifikasiHP`, dan `16_Operasional`. Bila berkasnya sudah ada, ganti isinya.
3. Ganti isi **13 berkas** berikut dengan urutan ini, lalu simpan satu per satu: `01_Inti`, `03_Akses`, `04_Kode`, `05_Auth`, `06_Absensi`, `08_Pengajuan`, `09_Admin`, `10_Laporan`, `11_ScanQR`, `12_Notifikasi`, `13_Migrasi`, `14_Setup`, dan **terakhir** `00_Config`. Kerjakan sekaligus sampai selesai, jangan ditinggal di tengah.
4. Pilih fungsi **cekNotifikasiHP**, klik **▷ Jalankan**, lalu lihat hasilnya di Log eksekusi (penjelasannya di **G9**).
5. **Deploy** → **Kelola deployment** → ikon pensil → **Versi: Versi baru** → **Deploy**.
6. Buka aplikasi dan muat ulang. Empat belas tab baru (`Kunjungan`, `Klaim`, `Komponen_Gaji`, `Slip_Gaji`, `LanggananHP`, `Baca_Pengumuman`, `Dokumen_Karyawan`, `Kontak_Darurat`, `Surat_Peringatan`, `Pinjaman`, `Bayar_Pinjaman`, `Data_Lapor`, `Lapor_Bulanan`, dan `Istirahat_` diikuti tahun dan bulan) dibuat otomatis, dan kolom baru ditambahkan di ujung tab `Karyawan`, `Cabang`, `Jadwal`, `Versi_Shift`, `Pengajuan`, `BlastWA`, dan `AntrianNotif`. Data lama tidak berubah.

Naik dari 1.3.0 sampai 1.8.1 memakai langkah yang sama. Dari versi yang lebih baru, cukup ganti isi berkas berikut dengan urutan ini, lalu lanjut ke langkah 5:

- **Dari 1.15.0** (6 berkas): `22_Lapor` (berkas baru), `09_Admin`, `14_Setup`, `17_NotifikasiHP`, `04_Kode`, dan terakhir `00_Config`.
- **Dari 1.14.0** (10 berkas): `22_Lapor` dan `21_Istirahat` (berkas baru), `06_Absensi`, `09_Admin`, `10_Laporan`, `13_Migrasi`, `14_Setup`, `17_NotifikasiHP`, `04_Kode`, dan terakhir `00_Config`.
- **Dari 1.13.0** (15 berkas): sama seperti di atas, ditambah `20_Pinjaman` (berkas baru), `05_Auth`, `08_Pengajuan`, `12_Notifikasi`, dan `16_Operasional` sebelum `04_Kode`.
- **Dari 1.9.0 sampai 1.12.0** (17 berkas): sama seperti dari 1.13.0, ditambah `18_Dokumen` dan `19_Peringatan` sebelum `04_Kode`. Yang belum ada dibuat sebagai berkas baru.

**Yang berubah sendiri di 1.16.0:** HRD, Owner, dan Super Admin melihat menu **Lapor Pajak & BPJS** (lihat **G19**), dan HRD diingatkan 3 hari sebelum tenggat setor atau lapor. Di menu **Slip Gaji**, karyawan melihat pajak yang dipotong setahun dan diminta mengisi NIK KTP serta nomor BPJS. Hitungan gaji, pajak, dan iuran tidak berubah. Menu ini ikut hilang bila Penggajian dimatikan.

**Yang berubah sendiri di 1.15.0:** setelah absen masuk, karyawan melihat tombol **Istirahat** di samping **Absen pulang**. Jatahnya 60 menit sehari dengan toleransi 5 menit. HRD dan atasan melihat kolom **Istirahat** di **Monitoring Absensi** (lihat **G18**). Karyawan yang tidak menekannya tetap bisa absen pulang seperti biasa, dan gaji tidak berubah. Bila belum ingin dipakai, pilih **Tidak** di **Pengaturan** → **Absen istirahat** → **Karyawan mencatat istirahat**.

**Yang berubah sendiri di 1.14.0:** semua karyawan melihat menu **Pinjaman**. Yang sudah bekerja paling sedikit 6 bulan bisa mengajukan sampai satu kali gaji sebulan. HRD, Owner, dan Super Admin melihat menu **Pinjaman Karyawan** (lihat **G17**). Bila perusahaan tidak memberi pinjaman, pilih **Tidak** di **Pengaturan** → **Pinjaman karyawan** → **Pakai menu Pinjaman**. Gaji tidak berubah sampai ada pinjaman yang dicairkan.

**Yang berubah sendiri di 1.13.0:** Super Admin, Owner, HRD, dan Manager melihat menu **Surat Peringatan** (lihat **G16**). Karyawan tidak melihat perubahan apa pun sampai ada surat untuknya. Bila belum ingin dipakai, pilih **Tidak** di **Pengaturan** → **Surat peringatan** → **Pakai menu Surat peringatan**.

**Yang berubah sendiri di 1.12.0:** semua karyawan melihat menu **Dokumen**, dan di Beranda diajak melengkapi KTP, Kartu Keluarga, dan kontak darurat. HRD, Owner, dan Super Admin melihat menu **Dokumen Karyawan** (lihat **G15**). Bila belum ingin dipakai, pilih **Tidak** di **Pengaturan** → **Dokumen & kontak darurat** → **Pakai menu Dokumen**.

**Yang berubah sendiri di 1.11.0:** Super Admin, Owner, HRD, dan Manager melihat menu **Kalender Cuti** (lihat **G13**). Karyawan tidak melihat perubahan apa pun, dan tidak ada aturan cuti yang berubah.

**Yang berubah sendiri di 1.10.0:** karyawan yang rekannya punya jam kerja berbeda melihat pilihan **Tukar** di menu Pengajuan (lihat **G12**). Kantor yang semua orangnya bekerja di jam yang sama tidak melihat perubahan apa pun. Bila belum ingin dipakai, pilih **Tidak** di **Pengaturan** → **Tukar shift**.

**Yang berubah sendiri di 1.9.0:** jam tenang menyala, pukul 21.00 sampai 06.00 (lihat **G11**). Pengumuman yang dikirim sebelum naik versi tidak ikut muncul di aplikasi, tetapi riwayat pengirimannya tetap ada.

**Yang berubah sendiri di 1.8.1:** pengingat absen masuk menyala dan mengikuti shift tiap orang (lihat **G8**), dan atasan diingatkan bila pengajuan belum diputuskan (lihat **G10**). Isian lama **Pengingat absen masuk (jam)** tidak dipakai lagi. Bila WhatsApp Anda aktif, kedua pengingat ini ikut memakai kuota Fonnte. Centangnya bisa dilepas per baris di **Pengaturan** → **Notifikasi**.

Fitur yang tidak dipakai bisa dimatikan di **Pengaturan**, bagian **Kunjungan & klaim biaya** dan **Penggajian**. Menunya langsung hilang untuk semua orang.

Karyawan yang sering bekerja di luar kantor: buka **Karyawan** → ubah datanya → centang **Karyawan lapangan**. Absennya tetap memakai wajah dan GPS, tetapi tidak ditolak karena jauh dari kantor.

Bila data contoh Anda dibuat sebelum versi ini, jalankan `isiContohOperasional` sekali dari editor untuk menambah contoh kunjungan, klaim, dan gaji. Untuk contoh dokumen dan kontak darurat, jalankan `isiContohDokumen`. Untuk contoh pinjaman, jalankan `isiContohPinjaman`. Untuk contoh istirahat, jalankan `isiContohIstirahat`. Untuk contoh data pajak dan BPJS, jalankan `isiContohLapor`.

### G5. Menghitung dan menerbitkan gaji

**Sekali di awal (Super Admin):**

1. **Pengaturan**, bagian **Penggajian**: isi tanggal tutup buku, aturan potongan, dan pilih apakah slip perlu disetujui Owner (bawaannya ya).
2. **Pengaturan**, bagian **BPJS dan pajak**: tekan **Isi angka umum**, cocokkan dengan surat dari BPJS, lalu simpan. Iuran kecelakaan kerja (JKK) berbeda menurut risiko usaha. Persentase bawaannya 0, jadi tidak ada yang dipotong sebelum Anda mengisinya.
3. Ubah **Hitung PPh 21 otomatis** menjadi **Ya** bila pajaknya ingin dihitung aplikasi.
4. **Departemen & Cabang** → **Ubah cabang** → **Upah minimum**: isi UMK kota atau kabupaten tiap cabang. Ulangi setiap awal tahun, isian tahun depan muncul mulai November.
5. **Karyawan**: untuk karyawan kontrak yang sudah pernah diperpanjang, isi **Kontrak ini mulai**. Tanpa tanggal itu uang kompensasinya tidak bisa dihitung.
6. **Penggajian** → menu tiga titik → **Impor data gaji**: unduh templat CSV yang sudah berisi nama karyawan, isi, lalu unggah. Isi juga status PTKP. Bila mulai memakai aplikasi di tengah tahun, isi kolom yang berakhiran `_sebelumnya` supaya pajak bulan Desember benar.

**Setiap bulan:**

1. HRD menekan **Hitung gaji** setelah periode berakhir. Hasilnya draf, belum terlihat oleh karyawan.
2. Buka karyawan yang disebut di kotak peringatan. Bonus, komisi, dan kasbon banyak orang bisa masuk sekaligus lewat **Bonus & potongan**, dan THR lewat **Hitung THR**. Bila ada kontrak yang berakhir atau diperpanjang bulan itu, tekan **Hitung** di kotak peringatan untuk memasukkan **Uang kompensasi kontrak**.
3. HRD menekan **Ajukan**.
4. Owner membuka **Penggajian**, memeriksa **Rekap**, lalu **Setujui** atau **Kembalikan ke HRD** dengan catatan. Setelah disetujui, karyawan bisa membuka slipnya.

Yang perlu Anda ketahui:

- **Jalankan berdampingan dengan hitungan lama selama satu atau dua bulan** dan cocokkan hasilnya dengan bagian keuangan sebelum diterbitkan. Aplikasi memakai rumus umum dan tidak mengenal perjanjian khusus di perusahaan Anda.
- **PPh 21** memakai tarif efektif bulanan (PP 58/2023) dan dihitung setahun di bulan Desember atau bulan terakhir bekerja. Pajak yang ditanggung perusahaan (gross-up) belum ada. Aplikasi tidak melapor ke kantor pajak atau BPJS: angkanya diambil dari **Rekap**.
- **Kenaikan gaji**: isi upah baru, lalu pilih mulai gaji bulan berapa. Slip bulan sebelumnya tetap memakai upah lama. Pilih **Perbaikan salah isi** hanya bila angkanya memang salah sejak awal.
- **Upah harian** dibayar menurut jumlah hari hadir dan dinas luar. Hari sakit atau cuti yang tetap dibayar ditambahkan lewat **Bonus & potongan**.
- **Gaji minus tidak bisa diterbitkan.** Potongan yang melebihi separuh upah ditandai supaya diperiksa.
- **Memperpanjang kontrak**: ubah data karyawannya, pilih perpanjangan ke berapa, lalu isi akhir kontrak yang baru. Kontrak lamanya tetap tercatat di **Riwayat kontrak**. Mengubah tanggalnya saja dianggap perbaikan salah isi, sehingga kontrak lama tidak ikut dihitung.
- **Karyawan keluar**: di **Karyawan**, tekan **Nonaktifkan** dan isi hari terakhir bekerja. Slip terakhirnya tetap muncul di Penggajian dan dihitung sampai hari itu. Tanggalnya boleh diisi dari jauh hari.
- **Absensi atau lembur yang disetujui setelah slip terbit** masuk sebagai koreksi di slip bulan berikutnya. Untuk karyawan yang sudah keluar, tarik slip terakhirnya lalu terbitkan ulang.
- Gaji milik HRD sendiri hanya bisa diatur dan diterbitkan oleh Owner atau Super Admin.
- **Data gaji tersimpan di spreadsheet yang sama.** Jangan membagikan spreadsheet itu kepada siapa pun yang tidak berhak melihat gaji.

### G6. Uji coba kecil sebelum dipakai semua orang

1. Pilih 5 sampai 10 orang dengan HP yang berbeda-beda (Android dan iPhone, merek lama dan baru) selama kira-kira satu minggu.
2. Tetap jalankan absensi yang lama selama uji coba, lalu bandingkan hasilnya setiap hari.
3. Pastikan ada yang mencoba: jam masuk yang ramai, di dalam gedung (GPS lemah), izin atau cuti, lupa absen pulang (koreksi), dan ganti HP.
4. Di hari terakhir, buka **Laporan** dan cocokkan jumlah hadir, terlambat, dan alpa dengan catatan lama.

### G7. Absen saat HP tidak ada sinyal

Fitur ini langsung aktif setelah server 1.6.0 dan aplikasi 1.10.0 terpasang.

**Yang perlu dilakukan karyawan:**

1. Daftarkan wajah dan lakukan absen pertama seperti biasa, supaya HP terdaftar.
2. Buka aplikasi saat ada internet, sebaiknya lewat Wi-Fi. HP mengunduh pengenal wajah (sekitar 8 MB, cukup sekali) dan mengambil bekal untuk 7 hari.
3. Periksa di **Profil** → **Absen tanpa sinyal**. Tulisannya harus **Siap dipakai**. Bila ada tombol **Siapkan**, tekan sekali.

Setelah itu absen tanpa sinyal caranya sama: tekan **Absen masuk**, ikuti gerakan wajah, selesai. Absen tersimpan di HP dan dikirim sendiri begitu ada sinyal **dan aplikasi dibuka**. Peramban tidak mengizinkan pengiriman saat aplikasi tertutup, jadi ingatkan karyawan membuka aplikasi sepulang dari lokasi tanpa sinyal.

**Yang perlu diketahui HRD:**

- Absen tanpa sinyal memakai jam HP, jadi masuk **Pusat Kecurigaan** berstatus **ditandai**. Di sana tertulis jam absen menurut HP, jam server menerimanya, dan kapan HP terakhir terhubung. Pilih beberapa sekaligus untuk menerimanya.
- Jam HP yang dimundurkan setelah terakhir terhubung akan ketahuan dan diberi skor lebih tinggi. Yang tidak bisa dibuktikan: jam yang diubah, dipakai absen, lalu dikembalikan sebelum HP terhubung, bila GPS juga tidak memberi jam.
- Wajah, lokasi, perangkat, dan jadwal tetap diperiksa server saat absen itu tiba. Bila ditolak, alasannya tampil di Beranda karyawan beserta tombol **Ajukan koreksi**.
- Sinyal yang hanya terputus sebentar (kiriman tiba kurang dari 3 menit setelah absen) tidak perlu ditinjau.

**Setelan** di **Pengaturan** → **Absen tanpa sinyal**: boleh atau tidak, perlu ditinjau HRD atau tidak, dan batas waktu mengirim (bawaan 48 jam).

**Batasnya:** absen yang belum terkirim hilang bila data peramban dihapus, aplikasinya dicopot, atau HP-nya rusak. Keluar dari akun tidak menghapusnya. Di iPhone, pasang aplikasi ke layar utama, karena Safari menghapus data situs yang tidak dibuka selama 7 hari. Izin, kunjungan, dan klaim tetap memerlukan sinyal.

### G8. Lupa sandi dan pengingat absen

Lupa sandi dan pengingat absen pulang butuh server 1.7.0 dan aplikasi 1.11.0. Pengingat absen masuk menurut shift butuh server 1.8.1 dan aplikasi 1.12.1.

**Sebelum dipakai, periksa dua hal ini:**

1. **Nomor HP dan email di menu Karyawan sudah benar.** Kode dan pengingat dikirim ke sana. Karyawan yang keduanya kosong tetap harus direset oleh HRD.
2. **WhatsApp aktif** di **Pengaturan** → **Notifikasi** (token Fonnte). Tanpa WhatsApp, kode sandi tetap dikirim lewat email, tetapi pengingat absen hanya sampai ke karyawan yang menyalakan notifikasi di HP-nya (lihat **G9**), atau bila Anda mencentang email pada baris pengingatnya.

**Lupa sandi.** Di halaman masuk, tekan **Lupa sandi?**, isi email atau NIK, masukkan kode 6 angka yang diterima, lalu buat sandi baru. Karyawan langsung masuk.

- Kode berlaku 10 menit dan hangus setelah 5 kali salah. Permintaan dibatasi 3 kali per jam untuk tiap akun dan 60 kali per hari untuk seluruh perusahaan.
- Sesudah sandi diganti, akun itu keluar dari semua HP lain.
- Layar selalu menulis "bila terdaftar", juga untuk NIK yang salah. Ini disengaja supaya orang luar tidak bisa menebak siapa saja karyawan Anda.
- Bisa dimatikan di **Pengaturan** → **Pengingat & lupa sandi**.

**Pengingat absen masuk.** Karyawan yang belum absen masuk mendapat satu pesan 5 menit setelah jam masuknya sendiri. Shift siang yang mulai 14.00 diingatkan 14.05, shift malam 22.00 diingatkan 22.05, menurut zona waktu cabangnya. Bila ada izin per jam di awal hari, pengingatnya menunggu izin itu berakhir. Yang libur, cuti, izin, sakit, atau tanpa jadwal tidak diingatkan. Menitnya bisa diubah di **Pengaturan** → **Pengingat & lupa sandi** (0 berarti mati).

Bila karyawan sudah absen saat HP-nya tidak ada sinyal, server belum mengetahuinya, jadi pengingat bisa tetap datang. Pesannya sudah menyebutkan boleh diabaikan.

**Pengingat absen pulang.** Karyawan yang sudah absen masuk tetapi belum absen pulang mendapat satu pesan 15 menit setelah jam pulangnya. Shift malam mengikuti jam pulang shiftnya, dan lembur yang sudah disetujui ditunggu sampai selesai. Menitnya bisa diubah di **Pengaturan** → **Pengingat & lupa sandi** (0 berarti mati).

Bila pesan itu terlewat, Beranda karyawan menampilkan hari yang belum ada absen pulangnya beserta tombol **Ajukan koreksi**, selama masih dalam batas waktu koreksi. Kotak ini tampil walaupun WhatsApp dan email tidak aktif. Karyawan tanpa jadwal (fleksibel) tidak mendapat pesan pengingat, hanya kotak di Beranda.

### G9. Notifikasi langsung ke HP

Butuh server 1.8.0 dan aplikasi 1.12.0. Notifikasi muncul di layar HP seperti pesan biasa, juga saat aplikasi ditutup. Gratis, tanpa Firebase, dan tidak memakai kuota Fonnte.

**Yang dikirim:** pengingat absen masuk dan pulang, keputusan pengajuan dan klaim, pengajuan baru untuk penyetuju, pengajuan yang belum diputuskan, slip gaji terbit, permintaan absen ulang, kabar untuk HRD dan Owner, serta pengumuman. Mengetuk notifikasi langsung membuka halamannya. Sandi akun baru tidak pernah dikirim lewat jalur ini.

**Setiap orang menyalakannya sendiri**, sekali untuk tiap HP:

1. Buka aplikasi, tekan **Nyalakan** di Beranda atau di **Profil** → **Notifikasi di HP ini**.
2. Pilih **Izinkan** saat HP bertanya.
3. Tekan **Kirim uji**. Notifikasi harus muncul dalam beberapa detik.

**iPhone:** aplikasi harus dipasang dulu ke layar utama (lihat bagian **D**), lalu dibuka dari ikonnya. Perlu iOS 16.4 atau lebih baru. Dari Safari biasa tidak bisa, ini aturan Apple.

**Untuk HRD**, di **Pengaturan** → **Notifikasi**:

- Saklar **Notifikasi HP** menampilkan berapa karyawan yang sudah menyalakan.
- Kolom **HP** pada tabel kejadian menentukan apa saja yang dikirim. Teksnya bisa diubah lewat **Template**. Teks ini terlihat di layar kunci, jadi jangan menulis nominal gaji.
- **Hemat kuota WhatsApp**: karyawan yang HP-nya sudah menerima notifikasi tidak dikirimi WhatsApp untuk kabar yang sama. Bawaannya mati.
- **Lihat yang belum** di sebelah jumlahnya menampilkan nama yang belum menyalakan, dikelompokkan per departemen. Daftarnya bisa disalin untuk dikirim ke grup, atau tekan **Kirim pengumuman** untuk mengirim cara menyalakannya hanya kepada mereka.
- **Pengumuman** punya kanal **Notifikasi HP** (lihat **G11**).

**Memeriksa sambungan server.** Jalankan `cekNotifikasiHP` dari editor. Fungsi ini mengirim pesan percobaan ke alamat palsu di Google, jadi tidak ada HP yang menerimanya. Log menulis **siap** bila server Anda bisa mengirim.

**Batasnya:**

- Bila HP mati atau tidak ada internet, notifikasi muncul begitu HP tersambung lagi. Pengingat absen yang sudah terlalu lama tidak ditampilkan.
- Penghemat baterai di sebagian HP menunda notifikasi. Keluarkan Chrome (atau aplikasinya) dari pembatasan baterai bila sering terlambat.
- HP tanpa layanan Google belum bisa menerimanya lewat Chrome.
- Keluar akun, ganti sandi, atau reset sandi menghentikan notifikasi ke HP itu. Saat orang yang sama masuk lagi, notifikasinya menyala kembali sendiri.
- Jadi, untuk kabar yang benar-benar penting, tetap nyalakan juga WhatsApp atau email.

### G10. Pengajuan yang belum diputuskan

Butuh server 1.8.1 dan aplikasi 1.12.1. Berlaku untuk izin, cuti, lembur, koreksi absen, dan klaim biaya.

| Sudah menunggu | Yang diberi tahu |
|---|---|
| Saat diajukan | Atasan, sekali |
| 1 hari kerja | Atasan (Owner untuk tahap 2) diingatkan pukul 09.00 WIB, lalu setiap hari kerja sampai diputuskan |
| 3 hari kerja | HRD ikut diberi tahu, lengkap dengan nama yang ditunggu |

HRD diberi tahu lebih cepat, mulai hari kerja pertama, bila atasannya sedang cuti atau bila izin yang diajukan mulai hari ini atau besok.

- Setiap orang mendapat paling banyak satu pesan per hari, berisi ringkasan semua yang menunggu. Bukan satu pesan untuk tiap pengajuan.
- Hari dihitung menurut hari kerja penyetujunya. Hari libur, akhir pekan, dan hari liburnya sendiri tidak dihitung, dan pada hari itu ia tidak diganggu.
- Karyawan yang belum punya atasan: pengingatnya langsung ke HRD. Isi atasannya di menu **Karyawan** supaya sampai ke orang yang tepat.
- Aplikasi tidak pernah menyetujui atau menolak sendiri. Keputusan tetap di tangan atasan, HRD, atau Owner.
- Halaman **Persetujuan** dan **Klaim tim** menampilkan sudah berapa hari kerja menunggu. Yang melewati batas HRD ditulis merah dengan nama yang ditunggu.
- Jumlah harinya diubah di **Pengaturan** → **Pengingat & lupa sandi** (0 berarti mati). Kanalnya di **Pengaturan** → **Notifikasi**, baris **Pengajuan belum diputuskan**.

### G11. Pengumuman dan jam tenang

Butuh server 1.9.0 dan aplikasi 1.13.0.

**Mengirim** (HRD dan Super Admin, menu **Kirim Pengumuman**):

1. Isi judul dan pesan. `{nama}`, `{institusi}`, dan `{link}` terisi sendiri. Teks di antara `*bintang*` menjadi tebal.
2. Pilih **Kirim pesan lewat**: WhatsApp, email, atau notifikasi HP. Isi lengkapnya selalu tersimpan di menu **Pengumuman** setiap karyawan, apa pun pilihannya. **Hanya di aplikasi** berarti tidak ada pesan yang dikirim.
3. Batasi penerimanya bila perlu: menurut peran, departemen, cabang, atau hanya yang belum menyalakan notifikasi HP.
4. Centang **Penting, minta konfirmasi** untuk aturan baru atau kabar yang harus dibuktikan sudah dibaca. Karyawan harus menekan **Saya sudah membaca**. Tanpa centang ini, pengumuman terhitung sudah dibaca begitu dibuka.

**Memantau.** Setiap pengumuman di riwayat menampilkan "19 dari 30 sudah membaca".

- **Lihat nama** membuka daftar yang belum dan yang sudah, beserta waktunya. Daftarnya bisa disalin.
- **Ingatkan yang belum** mengirim pesan hanya kepada yang belum membaca, paling banyak sekali sehari.
- **Hentikan** membatalkan pesan yang belum terkirim. **Tarik** menghilangkan pengumuman dari aplikasi. Pesan yang sudah sampai di WhatsApp, email, atau layar HP tidak bisa ditarik.

**Di sisi karyawan.** Yang belum dibaca muncul di Beranda, di lonceng, dan di menu **Pengumuman**. Pengumuman tersimpan 12 bulan, paling banyak 50 yang terbaru. Yang biasa berhenti ditandai belum dibaca setelah 30 hari, yang penting tetap ditandai sampai dikonfirmasi. Tanpa sinyal, pengumuman yang sudah tersimpan di HP tetap bisa dibaca dan dikonfirmasi. Waktu bacanya dikirim setelah ada internet.

Karyawan yang mematikan **Terima pesan pengumuman** di Profil tidak dikirimi pesan, tetapi tetap bisa membacanya di aplikasi.

**Jam tenang.** Bawaannya pukul 21.00 sampai 06.00, menurut zona waktu cabang tiap orang. Kabar yang tidak mendesak ditahan, lalu dikirim setelah jam itu selesai. Diubah atau dimatikan di **Pengaturan** → **Notifikasi**.

- Yang tetap dikirim saat itu juga: pengingat absen masuk dan pulang, permintaan absen ulang, sandi akun baru, dan kode lupa sandi. Karyawan shift malam jadi tetap diingatkan.
- Pengumuman yang dikirim pada jam tenang langsung tampil di aplikasi, tetapi pesannya menunggu. Centang **Mendesak, kirim sekarang juga** bila tidak bisa menunggu, misalnya kantor mendadak tutup besok pagi.

### G12. Tukar shift

Butuh server 1.10.0 dan aplikasi 1.14.0.

**Mengajak rekan** (karyawan):

1. Buka **Pengajuan** → **Ajukan** → **Tukar**, atau tombol **Tukar shift** di **Jadwal Saya**.
2. Pilih tanggal, paling jauh 31 hari ke depan. Aplikasi hanya menampilkan rekan yang memang bisa bertukar pada tanggal itu. Yang tidak bisa tetap terlihat di bawahnya beserta alasannya.
3. Bila rekan libur pada tanggal itu, pilih juga tanggal pengganti: Anda libur di hari pertama, lalu masuk menggantikan rekan di hari kedua. Jumlah hari kerja keduanya tidak berubah.
4. Periksa kotak **Bila disetujui**, isi alasan, lalu tekan **Kirim ajakan**.

**Urutan persetujuan.** Rekan menjawab dulu, lalu atasan atau HRD memutuskan. Jadwal baru berubah setelah keduanya setuju, dan hanya di tanggal itu. Selama belum diputuskan, keduanya boleh mundur.

**Setelah disetujui,** semuanya mengikuti jadwal baru: jam absen, hitungan terlambat, pengingat masuk dan pulang, lembur, laporan, dan gaji. Di **Monitoring** tertulis tukar dengan siapa.

**Yang dijaga aplikasi:**

- Bertukar hanya dengan rekan di cabang yang sama. Super Admin dan Owner tidak ikut bertukar.
- Jeda istirahat antar-shift paling sedikit 8 jam, dan tetap ada hari libur di setiap minggu.
- Tidak bisa di hari libur nasional, atau bila salah satu sedang mengajukan atau menjalani izin dan cuti. Rekan hanya melihat bahwa orang itu tidak bisa, bukan alasannya.
- Ajakan yang tidak dijawab atau tidak diputuskan sampai tanggalnya lewat dibatalkan sendiri.
- Bila HRD mengubah jadwal salah satunya, atau salah satunya berhenti bekerja, tukar shift yang belum dijalani dibatalkan dan keduanya diberi tahu.

**Membatalkan yang sudah disetujui** (atasan atau HRD): **Persetujuan** → **Riwayat** → tab **Tukar** → buka pengajuannya → **Batalkan tukar shift**. Tanggal yang sudah dijalani tidak diubah.

**Mengatur** (Super Admin, **Pengaturan** → **Tukar shift**):

| Isian | Bawaan | Arti |
|---|---|---|
| Karyawan boleh mengajukan tukar shift | Ya | **Tidak** menyembunyikan pilihan Tukar. Yang sudah disetujui tetap berlaku |
| Boleh bertukar dengan | Satu departemen | Bisa dipersempit ke jabatan yang sama, atau diperluas ke siapa saja di cabang |
| Hari pengganti di minggu yang sama | Ya | Supaya jam kerja seminggu tidak bertambah. **Tidak** berarti boleh sampai 14 hari sebelum atau sesudahnya |
| Jeda istirahat antar-shift (jam) | 8 | Paling sedikit antara jam pulang dan jam masuk berikutnya |
| Tukar shift per bulan (kali) | 4 | Dihitung untuk yang mengajak |

### G13. Kalender cuti tim

Butuh server 1.11.0 dan aplikasi 1.15.0. Langsung aktif, tidak ada yang perlu diatur.

**Melihat sebulan penuh:** buka **Kalender Cuti**. Setiap tanggal menampilkan siapa yang tidak masuk karena cuti, izin, atau dinas luar. Kotak terisi berarti sudah disetujui, kotak bergaris putus-putus berarti masih menunggu keputusan. Tekan sebuah tanggal untuk melihat nama, jenis, dan rentang tanggalnya. Di HP kalender menampilkan jumlah orangnya, dan namanya muncul setelah tanggal ditekan.

**Sebelum menyetujui cuti:** di **Persetujuan** dan **Dashboard**, pengajuan yang bertumpuk dengan cuti rekan setimnya diberi keterangan, misalnya "1 dari 2 orang timnya sudah tidak masuk". Buka pengajuannya untuk melihat siapa saja dan berapa orang yang tersisa. Aplikasi hanya memberi tahu. Tombol **Setujui** tetap bisa dipakai, dan keputusannya tetap di tangan atasan.

**Cara menghitungnya:**

- Tim berarti orang di departemen dan cabang yang sama. Untuk karyawan tanpa departemen, timnya seluruh cabang.
- Yang dihitung hanya orang yang dijadwalkan masuk hari itu. Hari libur dan hari kosong menurut shift tidak ikut dihitung.
- Keterangan ditulis oranye tebal bila separuh tim atau lebih tidak akan masuk seandainya pengajuan itu disetujui.
- Izin per jam tidak masuk kalender karena orangnya tetap bekerja hari itu.

**Siapa melihat apa:**

- Super Admin, Owner, dan HRD melihat semua karyawan. Manager hanya melihat timnya.
- Karyawan tetap hanya melihat cutinya sendiri.
- Cuti haid dan keguguran tertulis **Cuti khusus** di kalender. Rinciannya hanya ada di pengajuannya.
- Untuk menyembunyikan kalender dari sebuah peran, buka **Hak Akses** dan matikan fitur persetujuan untuk peran itu. Menu **Persetujuan** ikut hilang.

### G14. Memasang server otomatis dari GitHub

Setelah disiapkan sekali, GitHub yang mengganti isi berkas di Apps Script dan menerbitkan versi barunya. Tidak ada lagi berkas yang ditempel. Alamat `/exec`, data, dan kata sandi tidak berubah.

**Yang diberikan kepada GitHub:** izin mengubah proyek Apps Script dan izin menerbitkannya. Email, Google Drive, dan data lain di akun Google tidak termasuk. Namun orang yang bisa mengubah server bisa membaca data absensi dan gaji lewat kode, jadi jaga akun GitHub dengan verifikasi dua langkah.

**Menyiapkan (sekali, di laptop Windows):**

1. Di aplikasi, buka **Pengaturan** → **Sistem & backup** → **Backup sekarang**.
2. Buka [script.google.com/home/usersettings](https://script.google.com/home/usersettings) dengan akun Google pemilik aplikasi. Klik **Google Apps Script API**, lalu nyalakan.
3. Pasang [Node.js](https://nodejs.org/en/download) versi LTS, lalu buka **PowerShell** yang baru.
4. Siapkan folder sementara:
   ```powershell
   New-Item -ItemType Directory -Force "$HOME\izin-server" | Out-Null; cd "$HOME\izin-server"; '{"scriptId":"izin"}' | Set-Content .clasp.json; '{"oauthScopes":["https://www.googleapis.com/auth/script.projects","https://www.googleapis.com/auth/script.deployments"]}' | Set-Content appsscript.json
   ```
5. Login dengan akun Google **pemilik aplikasi**. Browser terbuka sendiri. Centang semua izin yang diminta (hanya dua):
   ```powershell
   npx.cmd -y "@google/clasp@3.4.1" -A izin.json login --use-project-scopes
   ```
   Tulisan `You are logged in as an unknown user.` itu wajar, karena izin melihat email memang tidak diminta.
6. Di GitHub, buka **Settings** → **Secrets and variables** → **Actions** → **New repository secret**, lalu isi **Name** dengan `IZIN_APPS_SCRIPT`. Kembali ke PowerShell dan salin izinnya (isinya tidak ditampilkan di layar):
   ```powershell
   Get-Content izin.json -Raw | Set-Clipboard
   ```
   Tempel di kotak **Secret**, lalu **Add secret**.
7. Buat satu rahasia lagi bernama `PROYEK_APPS_SCRIPT`. Isinya alamat proyek Apps Script dari kolom alamat browser (`https://script.google.com/…/projects/…/edit`).
8. Hapus salinan izin dari laptop:
   ```powershell
   cd $HOME; Remove-Item izin-server -Recurse -Force; Set-Clipboard " "
   ```

**Jangan** mengirim isi `izin.json` lewat chat, email, atau menaruhnya di dalam repositori.

**Menjalankan:** di GitHub, buka **Actions** → **Pasang server** → **Run workflow**, lalu pilih:

| Pilihan | Yang terjadi |
|---|---|
| **periksa** | Mencoba sambungan dan menyebut berkas mana yang akan berubah. Server tidak diubah |
| **pasang** | Mengganti isi berkas, menerbitkan versi baru, lalu memastikan server menjawab dengan versi baru dan bisa membaca data |
| **kembalikan** | Memakai lagi versi sebelum pemasangan otomatis yang terakhir. Data tidak ikut mundur |

Setelah disiapkan, **pasang** juga berjalan sendiri setiap kali kode server di cabang `main` berubah.

**Pengamannya:**

- Bila satu langkah saja gagal, isi berkas dan alamat server dikembalikan seperti semula.
- Server tidak pernah diganti dengan versi yang lebih lama, kecuali lewat **kembalikan**.
- `appsscript.json`, `15_Foto_Contoh`, dan berkas tambahan buatan Anda tidak dihapus.
- Berkas Smart Attendance yang Anda ubah langsung di Apps Script akan diganti dengan kode dari GitHub.

**Mencabut izinnya:** buka [myaccount.google.com/connections](https://myaccount.google.com/connections) → **clasp** → hapus aksesnya, lalu hapus kedua rahasia di GitHub. Izin juga berhenti sendiri bila 6 bulan tidak dipakai. Untuk menyambung lagi, ulangi langkah 3 sampai 8.

### G15. Dokumen karyawan dan kontak darurat

Butuh server 1.12.0 dan aplikasi 1.16.0. Langsung aktif setelah naik versi.

**Mengatur lebih dulu (Super Admin):** buka **Pengaturan** → **Dokumen & kontak darurat**. Centang dokumen yang wajib dimiliki setiap karyawan. Bawaannya KTP, Kartu Keluarga, dan kontak darurat. Minta hanya yang benar-benar dipakai perusahaan, karena dokumen yang tersimpan juga harus dijaga.

**Karyawan:**

1. Buka **Profil** → **Dokumen & kontak darurat**. Di laptop, ada menu **Dokumen**.
2. Ketuk baris di **Perlu dilengkapi**, lalu foto dokumennya atau pilih PDF (paling besar 3 MB). Foto dikecilkan otomatis.
3. Isi **Kontak darurat**, paling banyak tiga orang. Yang ini tidak perlu diperiksa HRD.

Status dokumen: **Menunggu HRD**, **Diterima**, atau **Unggah ulang** beserta alasannya. Dokumen lama tetap dipakai sampai penggantinya diterima.

**HRD, di menu Dokumen Karyawan:**

| Tab | Gunanya |
|---|---|
| **Perlu diperiksa** | Membuka dokumen satu per satu, lalu **Terima** atau **Minta ulang**. Setelah diputuskan, dokumen berikutnya terbuka sendiri |
| **Kelengkapan** | Melihat siapa yang kurang dan apa yang kurang, mengirim pengingat ke semuanya sekaligus, dan mengunduh daftarnya |
| **Segera habis** | SIM, sertifikat, dan surat lain yang habis dalam 60 hari atau sudah lewat |
| **Sudah keluar** | Karyawan nonaktif yang dokumennya masih tersimpan, dengan tombol untuk menghapus semuanya |

HRD juga bisa mengunggah atas nama karyawan: buka namanya di tab **Kelengkapan** → **Unggah**. Perjanjian kerja dan surat dari perusahaan hanya bisa diunggah HRD, dan karyawannya bisa membacanya.

**Saat keadaan darurat:** buka **Karyawan** → tab **Kontak darurat**, cari namanya, lalu tekan **Telepon**.

**Pengingat otomatis:** karyawan dan HRD diberi tahu 30 dan 7 hari sebelum masa berlaku dokumen habis. Harinya bisa diubah di **Pengaturan**, dan isian kosong berarti tidak ada pengingat. Pesannya bisa diubah di **Pengaturan** → **Notifikasi**.

**Siapa melihat apa:**

- Karyawan hanya melihat miliknya sendiri.
- HRD, Owner, dan Super Admin melihat dokumen semua karyawan. HRD yang dibatasi per cabang hanya melihat cabangnya.
- Manager hanya melihat kontak darurat timnya, tidak melihat dokumennya. Ini bisa diubah di **Hak Akses**.

**Batasnya:** paling banyak 40 dokumen per orang, dan isinya memakai ruang Google Drive pemilik aplikasi. Dokumen yang dihapus masuk Sampah Google Drive dan hilang permanen setelah 30 hari. Aplikasi tidak membaca isi dokumen dan tidak memeriksa keasliannya.

### G16. Surat peringatan

Butuh server 1.13.0 dan aplikasi 1.17.0. Langsung aktif setelah naik versi.

**Mengatur lebih dulu (Super Admin):** buka **Pengaturan** → **Surat peringatan**.

| Pengaturan | Bawaan | Keterangan |
|---|---|---|
| **Pakai menu Surat peringatan** | Ya | Pilih **Tidak** bila belum ingin dipakai. Surat yang sudah ada tetap tersimpan |
| **Lama surat peringatan berlaku (bulan)** | 6 | Ubah hanya bila peraturan perusahaan atau perjanjian kerja menentukan lain |
| **Pola nomor surat peringatan** | `{urut}/{tingkat}/HRD/{bulan}/{tahun}` | Menjadi `001/SP1/HRD/I/2027`. Harus memuat `{urut}`. Nomor tiap surat juga bisa diketik sendiri |

**Jenis surat:** teguran tertulis (tidak dihitung sebagai SP dan tidak punya masa berlaku), SP 1, SP 2, SP 3, serta surat peringatan pertama dan terakhir.

**Atasan, di menu Surat Peringatan:** tekan **Usulkan**, pilih anggota tim, lalu ceritakan kejadiannya. HRD yang memutuskan. Usulan bisa ditarik selama belum diputuskan.

**HRD, di menu Surat Peringatan:**

1. Tekan **Buat surat** lalu pilih karyawannya, atau buka usulan atasan di tab **Usulan** → **Buat suratnya**.
2. Periksa jenis suratnya. Aplikasi menyarankan tingkat berikutnya dari surat yang masih berlaku. Bila Anda memilih di luar urutan, dasarnya wajib ditulis.
3. Isi pelanggaran, tanggal, dan uraiannya. Bila ada hari tanpa keterangan atau terlambat dalam 60 hari terakhir, tanggalnya bisa dimasukkan dengan satu ketukan.
4. Tekan **Lihat suratnya**, baca sekali lagi, lalu **Terbitkan**. Surat yang sudah terbit tidak bisa diubah.
5. Bila perlu tanda tangan basah, tekan **Unduh PDF**, cetak, lalu tekan **Unggah salinan** dan foto surat yang sudah ditandatangani. Salinannya tersimpan di **Dokumen Karyawan**.

Bila suratnya keliru, buka suratnya lalu tekan **Cabut surat** dan tulis alasannya. Setelah itu buat surat yang baru.

**Karyawan:** mendapat notifikasi "Ada surat dari HRD untuk Anda" dan kotak di Beranda. Di dalam surat ada tombol **Saya sudah membaca**, yang berarti sudah membaca dan bukan menyetujui. Karyawan juga bisa menulis satu tanggapan untuk HRD. Bila suratnya belum dibaca, karyawan diingatkan pada hari ke-2 dan ke-5, dan HRD diberi tahu pada hari ke-3.

**Siapa melihat apa:**

- Karyawan hanya melihat suratnya sendiri. Rekan kerja tidak bisa melihatnya.
- Atasan melihat surat anggota timnya, tetapi tidak bisa menerbitkan atau mencabut.
- HRD dan Super Admin membuat dan mencabut surat. Owner melihat semuanya. Ini bisa diubah di **Hak Akses**.
- Tidak ada yang bisa membuat surat untuk dirinya sendiri, dan surat tidak bisa dibuat untuk Owner atau Super Admin.

**Batasnya:** aplikasi mencatat surat, bukan memutuskan pemutusan hubungan kerja. Setelah SP 3, langkah berikutnya mengikuti peraturan perusahaan dan aturan ketenagakerjaan. Tuliskan pasal peraturan perusahaan di kolom **Aturan yang dilanggar**, dan minta penasihat hukum memeriksa bila suratnya akan dipakai sebagai dasar pemutusan hubungan kerja.

### G17. Pinjaman karyawan

Butuh server 1.14.0 dan aplikasi 1.18.0. Langsung aktif setelah naik versi. Pinjamannya tanpa bunga, dan cicilannya masuk sendiri ke slip gaji.

**Mengatur lebih dulu (Super Admin):** buka **Pengaturan** → **Pinjaman karyawan**.

| Pengaturan | Bawaan | Keterangan |
|---|---|---|
| **Pakai menu Pinjaman** | Ya | Pilih **Tidak** bila perusahaan tidak memberi pinjaman. Pinjaman yang sudah ada tetap tersimpan, tetapi cicilannya berhenti dipotong |
| **Karyawan boleh mengajukan sendiri** | Ya | Pilih **Tidak** bila hanya HRD yang mencatat pinjaman |
| **Satu pinjaman sekaligus** | Ya | Pinjaman baru bisa diajukan setelah yang lama lunas |
| **Pinjaman paling banyak (kali gaji sebulan)** | 1 | Dihitung dari gaji pokok dan tunjangan tetap. 0 berarti tanpa batas |
| **Cicilan paling lama (kali)** | 12 | Batas untuk karyawan. HRD bisa memberi sampai 60 kali |
| **Masa kerja paling sedikit (bulan)** | 6 | 0 berarti tanpa syarat |
| **Pinjaman di atas nominal ini perlu Owner** | Rp5.000.000 | Ada di bagian **Persetujuan Owner**. 0 berarti Owner tidak pernah diminta |

**Karyawan, di menu Pinjaman:** tekan **Ajukan**, isi jumlah, berapa kali dicicil, dan mulai dipotong bulan apa. Cicilan sebulannya langsung terlihat. Sebelum dikirim, karyawan mencentang persetujuan potongan gaji yang menyebut angkanya. Setelah berjalan, halaman yang sama menampilkan sisa, jadwal potongan, dan semua pembayaran.

**HRD, di menu Pinjaman Karyawan:**

1. Buka pengajuan di tab **Menunggu**. Gaji, masa kerja, potongan rutin, dan pinjaman lain milik orang itu ditampilkan di tempat yang sama.
2. Tekan **Setujui** atau **Tidak disetujui**. Jumlah dan cicilannya boleh diubah. Bila diubah, karyawan diminta menyetujui angka yang baru sebelum uangnya dicairkan.
3. Berikan uangnya lewat transfer atau tunai, lalu tekan **Tandai sudah cair**. Aplikasi tidak mengirim uang.
4. Selesai. Setiap kali slip gaji terbit, cicilannya tercatat sebagai pembayaran. Menarik slip membatalkan pembayaran itu.

Yang juga bisa dilakukan HRD pada pinjaman yang berjalan:

- **Ubah satu bulan**: melewati satu bulan, atau memotong lebih besar atau lebih kecil di bulan itu. Alasannya dibaca karyawan, dan bulan lunasnya dihitung ulang.
- **Catat pembayaran**: untuk uang yang dibayar langsung, termasuk pelunasan. Catatan yang keliru bisa dibatalkan dengan alasan.
- **Catat pinjaman lama** (di HP tertulis **Catat**): untuk pinjaman yang sudah berjalan sebelum memakai aplikasi. Bila cicilannya selama ini ditulis sebagai potongan rutin di data gaji, hapus dari sana supaya tidak dipotong dua kali. Aplikasi menandai slip yang mungkin memotong dobel.
- **Unduh surat persetujuan**: PDF satu halaman untuk ditandatangani karyawan dan perusahaan.

**Supaya potongan tidak berlebihan:** bila cicilan membuat jumlah semua potongan di satu slip melewati separuh upah, cicilannya dikurangi sendiri, slipnya ditandai, dan kekurangannya ditagih di bulan berikutnya.

**Bila karyawan berhenti sebelum lunas:** slip terakhirnya hanya dipotong cicilan biasa, bukan seluruh sisanya. HRD diberi tahu 7 hari sebelum hari terakhir dan pada hari itu. Sepakati cara melunasinya secara tertulis, lalu pakai **Ubah satu bulan** atau **Catat pembayaran**.

**Siapa melihat apa:**

- Karyawan hanya melihat pinjamannya sendiri. Atasan langsung dan rekan kerja tidak bisa melihatnya.
- HRD melihat karyawan dalam cakupannya, tetapi pinjaman HRD sendiri diurus Owner atau Super Admin. Ini bisa diubah di **Hak Akses**.

**Batasnya:** tidak ada bunga, denda, atau jaminan. Simpan surat persetujuan yang sudah ditandatangani, karena potongan utang dari gaji perlu dasar persetujuan tertulis. Cocokkan juga dengan peraturan perusahaan Anda.

### G18. Absen istirahat

Butuh server 1.15.0 dan aplikasi 1.19.0. Langsung aktif setelah naik versi.

**Mengatur lebih dulu (Super Admin):** buka **Pengaturan** → **Kebijakan absensi** → **Absen istirahat**.

| Pengaturan | Bawaan | Keterangan |
|---|---|---|
| **Karyawan mencatat istirahat** | Ya | Pilih **Tidak** bila perusahaan tidak mencatat istirahat. Tombolnya hilang, catatan lama tetap tersimpan |
| **Jatah istirahat sehari (menit)** | 60 | Paling sedikit 30. Bisa dibagi beberapa kali, yang dihitung jumlahnya |
| **Jatah istirahat hari Jumat (menit)** | 0 | Isi misalnya 90 untuk salat Jumat. Hanya untuk shift yang melewati pukul 12.00. 0 berarti sama dengan hari lain |
| **Toleransi istirahat (menit)** | 5 | Baru dianggap lewat batas setelah jatah ditambah angka ini |
| **Pengingat sebelum istirahat habis (menit)** | 5 | 0 berarti tidak diingatkan. Sampai ke HP yang notifikasinya menyala (lihat **G9**) |
| **Istirahat diakhiri di area kantor** | Tidak | Pilih **Ya** bila karyawan harus sudah kembali ke kantor saat menekan selesai. Karyawan lapangan dikecualikan |

Jatah tiap shift bisa dibedakan di **Jadwal Kerja** → ubah shift → **Jatah istirahat (menit)**. Kosongkan untuk mengikuti Pengaturan, atau isi 0 bila shift itu tidak mencatat istirahat. Perubahan jatah berlaku mulai hari ini, hari yang sudah lewat tetap dinilai dengan jatah lama.

**Karyawan, di Beranda:**

1. Setelah absen masuk, tekan **Istirahat**. Sisa waktunya langsung terlihat.
2. Tekan **Selesai istirahat** saat kembali bekerja. Tidak perlu pindai wajah.
3. Bila lewat batas, aplikasi menanyakan alasannya. Boleh dilewati.

Saat tidak ada sinyal, tombolnya tetap bisa ditekan. Jamnya jam saat ditekan, dan catatannya dikirim sendiri setelah HP tersambung lagi, paling lama 2 hari kemudian.

**HRD dan atasan, di Monitoring Absensi:** kolom **Istirahat** menampilkan siapa yang sedang istirahat, berapa lama, dan siapa yang lewat batas. Dua saringan membantu mencarinya: **Sedang istirahat** dan **Istirahat lewat**. Tekan nama orangnya untuk melihat jam dan alasannya.

**HRD juga bisa membetulkan:** di rincian yang sama, tekan gambar pensil untuk mengubah atau menghapus, atau **Tambah** untuk yang lupa dicatat. Alasannya wajib diisi dan semuanya tercatat di Audit Log. Catatan HRD sendiri harus dibetulkan oleh orang lain.

**Laporan:** buka **Laporan** → **Istirahat**. Bisa disaring menjadi yang lewat batas, yang tidak diakhiri, atau yang tidak tercatat.

**Yang perlu diketahui:**

- Lupa menekan selesai: bila istirahatnya masih dalam jatah saat absen pulang, dianggap selesai bersama absen pulang. Selain itu ditandai **Tidak diakhiri** dan lamanya tidak dihitung, karena jam selesainya memang tidak diketahui. HRD bisa mengisinya.
- Gaji, lembur, dan jam kerja di laporan tidak dipotong otomatis karena istirahat yang lewat.
- Tablet di **Pos Scan QR** belum bisa mencatat istirahat. Karyawan yang hanya absen di sana bisa memakai tombol di HP-nya, atau HRD menambahkannya.

---

### G19. Lapor pajak dan BPJS

Butuh server 1.16.0 dan aplikasi 1.20.0. Menu **Lapor Pajak & BPJS** mengumpulkan angka dari slip gaji yang sudah terbit, supaya HRD tidak menyalinnya satu per satu. Laporannya sendiri tetap dibuat di Coretax DJP, SIPP Online, dan e-Dabu. Aplikasi ini tidak tersambung ke ketiganya.

**Mengatur lebih dulu (Super Admin):** buka **Pengaturan** → **Nomor perusahaan untuk lapor**. Isi NPWP (16 angka), NITKU, nomor pendaftaran BPJS Ketenagakerjaan (NPP), dan kode badan usaha BPJS Kesehatan. Semuanya opsional. Yang terisi ikut tertulis di berkas Excel. NITKU kantor pusat yang dikosongkan diisi NPWP ditambah `000000`.

**Melengkapi data karyawan (sekali saja):** tab **Data** menampilkan siapa yang belum punya NIK KTP, tanggal lahir, atau nomor BPJS. Ada tiga cara:

1. **Ingatkan**: karyawan mengisi sendiri di menu **Slip Gaji** → **Data pajak dan BPJS**.
2. **Impor**: unduh templatnya, isi di Excel, lalu unggah lagi. Pakai templat dari aplikasi, karena Excel membulatkan nomor 16 angka di berkas biasa. Nomor yang sudah dibulatkan ditolak dengan alasannya.
3. Tekan nama orangnya, lalu isi langsung.

**Setiap bulan, sesudah slip gaji terbit:**

| Tab | Isinya | Dipakai di | Tenggat |
|---|---|---|---|
| **PPh 21** | Satu baris untuk satu bukti potong: BPMP (bulan biasa), BPA1 (Desember atau bulan terakhir bekerja), BP21 (pekerja harian) | Coretax DJP, menu e-Bupot | Setor tanggal 15, lapor tanggal 20 bulan berikutnya |
| **BPJS TK** | Nomor peserta, upah, dan iuran JHT, JP, JKK, JKM, serta karyawan yang masuk dan keluar | SIPP Online | Tanggal 15 bulan berikutnya |
| **BPJS Kes** | Nomor kartu, upah, dan iuran, serta karyawan yang masuk dan keluar | e-Dabu | Tanggal 10 |

1. Pilih bulannya, lalu baca peringatan di atas. Slip yang belum terbit belum ikut dihitung.
2. Tekan **Unduh Excel**, lalu masukkan ke situsnya.
   - **BPMP:** lembar **Converter BPMP** sudah berurutan seperti lembar DATA di converter *BPMP Excel to XML* dari situs DJP. Cocokkan judul kolomnya, salin kolom A sampai M sekaligus, lalu ekspor XML dari converter dan impor ke Coretax. Karyawan asing: ganti *Resident* menjadi *Foreign* dan isi nomor paspornya.
   - **BPA1 dan BP21:** belum ada lembar khususnya. Isi dari lembar Data, dan untuk BPA1 dari unduhan tab **Setahun**.
   - **BPJS:** urutan kolomnya tidak sama dengan templat SIPP dan e-Dabu, jadi salin per kolom.
3. Setelah selesai, tekan **Tandai sudah dilaporkan** atau **Tandai sudah disetor**. Bila slipnya berubah sesudah itu, tandanya berganti menjadi **Perlu pembetulan** dengan angka lama dan barunya.

**Setahun:** tab **Setahun** menghitung isi bukti potong tahunan (BPA1) untuk tiap orang: penghasilan, biaya jabatan, iuran JHT dan JP, PTKP, penghasilan kena pajak, dan pajaknya. Yang berhenti di tengah tahun siap sejak slip terakhirnya terbit. Karyawan melihat angka miliknya sendiri di menu **Slip Gaji** → **Pajak setahun**, dan bisa mengunduh ringkasannya sebagai PDF.

**Yang perlu diketahui:**

- PDF ringkasan itu **bukan bukti potong pajak**. Bukti potong yang sah dibuat perusahaan di Coretax. Setelah jadi, unggah berkasnya di **Dokumen Karyawan**, jenis **Bukti potong pajak**, supaya karyawan mengunduhnya sendiri.
- HRD yang hanya memegang sebagian cabang bisa mengunduh data cabangnya, tetapi tidak bisa menandai laporan, karena laporannya dibuat untuk seluruh perusahaan.
- Pajak yang dikembalikan di Desember tampil sebagai angka minus.
- NIK KTP dan nomor BPJS tidak tampil untuk Manager. Setiap unduhan dicatat di Audit Log, tanpa nomornya.
- Berkas Excel berisi data pribadi dan gaji. Simpan di tempat yang aman, dan hapus dari komputer bersama setelah dipakai.

## H. Kuota Google Apps Script (penting)

Kuota bergantung pada jenis akun pemilik:

| Kuota | Akun Gmail biasa | Google Workspace |
|---|---|---|
| Total waktu jalan pemicu | 90 menit/hari | 6 jam/hari |
| Penerima email (MailApp) | 100/hari | 1.500/hari |
| Panggilan UrlFetch (WhatsApp Fonnte) | 20.000/hari | 100.000/hari |
| Lama satu eksekusi | 6 menit | 6 menit |
| Eksekusi bersamaan per pengguna | 30 | 30 |

- `pemicuMenit` berjalan 1.440 kali sehari. Biasanya hanya beberapa ratus milidetik per kali karena langsung berhenti bila antrean kosong. Bila di menu **Eksekusi** Apps Script waktu totalnya mendekati batas, matikan **Hangatkan cache tiap menit** (menu **Pengaturan** → **Kebijakan absensi** → bagian **Data & sistem**). Respons pertama setelah lama tidak dipakai akan sedikit lebih lambat.
- Untuk lebih dari ±150 karyawan, atau bila notifikasi email dipakai banyak, gunakan akun Google Workspace.
- Semua absen/pengajuan tetap tercatat walaupun kuota notifikasi habis. Hanya pengiriman pesan yang tertunda di antrean.

---

## I. Keamanan: apa yang dijaga dan apa batasnya

**Yang dijaga sistem (diperiksa di server):**
- Sesi login bertanda tangan HMAC, kedaluwarsa, dan bisa dicabut. Sandi disimpan sebagai hash bergaram iteratif. Login dikunci 15 menit setelah 5 kali gagal.
- Absensi diterima hanya bila: perangkat terdaftar, waktu memakai jam server (kecuali absen tanpa sinyal, lihat **G7**), berada di dalam radius kantor, wajah cocok dengan deskriptor terenkripsi, tantangan liveness acak sekali pakai berhasil, dan belum ada absen ganda.
- **Skor risiko** dari sinyal tidak langsung:
  - selisih jam HP dengan server;
  - akurasi GPS yang janggal atau data GPS basi;
  - koordinat yang identik persis;
  - lompatan lokasi yang mustahil;
  - perangkat baru;
  - browser otomatis;
  - kecocokan wajah yang hanya di batas.

  Absensi berisiko berstatus **ditandai** dan masuk menu **Pusat Kecurigaan** untuk ditinjau HRD.
- Data biometrik disimpan sebagai deskriptor terenkripsi (HMAC-SHA256 mode CTR + tanda MAC), bukan sebagai foto template. Apps Script tidak menyediakan AES, jadi dipakai konstruksi standar dari HMAC. Persetujuan karyawan dicatat, dan data biometrik bisa dihapus (sesuai UU PDP No. 27/2022). Foto bukti absensi dihapus otomatis setelah masa simpan.
- Dokumen karyawan disimpan di folder `Dokumen_Karyawan` di Google Drive pemilik aplikasi, tanpa tautan berbagi. Aplikasi memeriksa hak akses setiap kali berkas dibuka, tidak menyimpannya di HP, dan mencatat di Audit Log bila dibuka oleh orang lain. Nomor KTP dan NPWP tidak ditulis di spreadsheet.
- Isi notifikasi HP dienkripsi di server Anda dan hanya bisa dibuka oleh HP tujuannya. Google, Apple, atau Mozilla yang meneruskannya tidak bisa membacanya. Kunci pengirimnya disimpan di Script Properties.
- Audit log mencatat setiap perubahan data penting, dengan rahasia disamarkan.

**Batasan yang perlu Anda ketahui (tidak ada sistem yang aman 100%):**
- **Fake GPS, HP root/jailbreak, dan emulator tidak dapat dideteksi secara tegas dari browser maupun Apps Script.** Browser tidak memberi akses ke informasi itu. Sistem hanya menangkap kejanggalan tidak langsung lewat skor risiko di atas. Perlindungan yang lebih kuat memerlukan **aplikasi Android native dengan Google Play Integrity API**. Server sudah menyiapkan kolom sinyal `integritas` untuk tahap itu.
- **Liveness berbasis tantangan** menolak foto diam (sudah diuji: foto statis tertahan di tahap tantangan). Namun video rekaman, atau orang lain yang hadir bersama pemilik akun, masih bisa lolos. Peninjauan HRD atas absensi yang ditandai tetap diperlukan.
- Kecocokan wajah bisa keliru, terutama pada cahaya buruk atau kembar. Ambangnya bisa diatur di **Pengaturan**.
- Pemilik akun Google dan siapa pun yang memiliki akses edit ke proyek Apps Script dapat membaca Script Properties. Batasi akses edit proyek dan spreadsheet hanya untuk orang yang berwenang.
- Orang yang diberi akses ke folder Google Drive atau akun Google pemilik aplikasi bisa membuka dokumen karyawan langsung dari Drive, dan itu tidak tercatat di Audit Log. Jangan membagikan folder itu.
- Bila pemasangan otomatis (**G14**) dipakai, siapa pun yang boleh mengubah repositori GitHub juga bisa mengubah server. Nyalakan verifikasi dua langkah di GitHub, dan jangan menambah kolaborator yang tidak perlu.

---

## J. Jika ada masalah

| Gejala | Penyebab & solusi |
|---|---|
| Situs GitHub menampilkan **404** padahal semua perintah git berhasil | Folder yang di-push salah: `index.html` tidak berada di root repo. Buka repo di GitHub; bila di root terlihat folder (bukan `index.html`), ulangi dari folder yang benar: `git init` → `git add .` → `git commit` → `git remote add origin …` → `git push -u origin main --force`. `--force` menimpa isi repo yang salah |
| Tampilan tanpa warna/gaya | File diunggah lewat **Upload files** di web GitHub sehingga struktur folder rusak. Selalu kirim lewat terminal (B5) |
| Aplikasi menampilkan lencana **Demo** padahal ingin tersambung | `js/config.js` masih kosong. Isi `GAS_API_URL` (B2), lalu `git add .` → `git commit -m "isi config"` → `git push` |
| "Tidak dapat terhubung ke server" / "Respons bukan JSON" | URL harus berakhiran `/exec`, dan deployment harus diatur **Yang memiliki akses: Siapa saja**. Uji URL seperti di A7 |
| Saat menjalankan setup muncul "… is not defined" atau "Berkas belum lengkap: …" | Ada berkas `.gs` yang isinya belum ditempel atau belum disimpan. Contoh: `ZONA_DEFAULT is not defined` berarti `00_Config.gs` masih berisi kode bawaan `function myFunction() {}`. Buka berkas yang disebut, klik area kode, Ctrl+A, tempel isi dari panduan, Ctrl+S, lalu jalankan setup lagi. Folder dan spreadsheet dari percobaan yang gagal akan dipakai ulang, tidak dibuat ganda |
| Kamera/GPS tidak bisa dipakai | Situs harus dibuka lewat **https** (centang Enforce HTTPS). Izinkan kamera dan lokasi di setelan situs browser |
| "Lokasi di luar radius" padahal di kantor | Periksa titik dan radius cabang di **Departemen & Cabang**. Di dalam gedung, akurasi GPS bisa buruk: minta karyawan menyalakan Wi-Fi (meningkatkan akurasi lokasi) dan berdiri dekat jendela, atau perbesar radius secukupnya |
| "Perangkat belum disetujui" | Karyawan memakai HP lain atau data situs terhapus. HRD menyetujui di **Perangkat & Wajah** |
| Wajah sering tidak cocok | Karyawan menekan **Ajukan daftar ulang wajah** di Profil, lalu HRD menekan **Izinkan daftar ulang wajah** (menu **Perangkat & Wajah** atau detail karyawan). Daftar ulang di tempat terang. Bila perlu, longgarkan sedikit **Ambang kecocokan wajah** di **Pengaturan** (misal 0.50 → 0.53) |
| Notifikasi WA tidak terkirim | Cek saklar WhatsApp dan token Fonnte di **Pengaturan → Notifikasi**, perangkat Fonnte harus tersambung, lalu coba **Kirim uji**. Bagian **Antrean terakhir** di tab yang sama menampilkan pesan yang antre, terkirim, dan gagal |
| Pengingat absen masuk tidak datang | Periksa jadwal orang itu di menu **Jadwal Kerja**: yang libur, cuti, atau tanpa jadwal memang tidak diingatkan. Lalu periksa kolom WA, Email, dan HP pada baris **Pengingat belum absen** di **Pengaturan → Notifikasi**. Antrean dikirim bertahap, jadi pesannya bisa datang sedikit lebih lambat dari menit yang diatur |
| Notifikasi HP tidak muncul | Buka **Profil** → **Notifikasi di HP ini**. Bila tertulis **Diblokir**, izinkan notifikasi di setelan situs. Bila **Menyala**, tekan **Kirim uji**. Bila uji pun tidak muncul, periksa mode Jangan Ganggu dan penghemat baterai di HP. Bila semua HP tidak menerima, jalankan `cekNotifikasiHP` dari editor |
| **Pasang server** di GitHub bertanda merah | Buka catatannya. Baris merah menyebut sebab dan perbaikannya, misalnya Apps Script API belum dinyalakan atau izin sudah tidak berlaku. Server tetap memakai versi lama (lihat **G14**) |
| Mengubah kode backend tapi tidak berubah | Buat **Versi baru** pada deployment (lihat Bagian G) |
| Tampilan masih versi lama | Tekan **Ctrl+Shift+R** di laptop. Di HP, tutup aplikasi lalu buka lagi. Bila Anda mengubah berkas frontend, naikkan `VERSI` di `sw.js` |

---

## K. Aturan kerja yang diterapkan aplikasi

Nilai bawaan mengikuti **UU 27/2026 tentang Pelindungan Ketenagakerjaan** (berlaku sejak 28 Oktober 2026, menggantikan UU 13/2003). Peraturan perusahaan atau PKB boleh lebih baik dari angka ini. Ubah lewat **Pengaturan** → **Kebijakan absensi**. Panduan ini bukan nasihat hukum: minta HRD atau penasihat hukum memeriksanya sebelum dipakai.

| Hal | Aturan bawaan | Dasar |
|---|---|---|
| Lembur hari kerja | Paling lama 4 jam per hari dan 18 jam per minggu (Senin sampai Minggu). Karyawan harus menyatakan bersedia | Pasal 116 |
| Lembur hari libur | Tidak ikut batas 4/18 jam, paling lama 12 jam (5 hari kerja) atau 11 jam (6 hari kerja). Bila perusahaan ingin membatasinya juga, ubah **Lembur hari libur ikut dibatasi** | Pasal 125, PP 35/2021 Pasal 26 |
| Jam upah lembur | Hari kerja: jam pertama 1,5 kali, berikutnya 2 kali. Hari libur: 2, 3, lalu 4 kali. Laporan Lembur menampilkan jam upah, dan **Penggajian** menghitung nominalnya: (upah pokok + tunjangan tetap) dibagi 173. Bila keduanya kurang dari 75% seluruh upah, dasarnya menjadi 75% seluruh upah | Pasal 116, 125 |
| Istirahat di tengah jam kerja | 60 menit sehari, bisa diubah per shift, tidak bisa diisi kurang dari 30 menit untuk shift yang lebih dari 4 jam. Yang tidak tercatat istirahat ditandai di laporan, tidak ditolak | Pasal 118 ayat (2): paling sedikit setengah jam setelah bekerja 4 jam terus-menerus |
| Cuti tahunan | 12 hari kerja setelah 12 bulan bekerja. Hak penuh diberikan di tahun kalender saat genap 12 bulan, tanpa dihitung sebagian | Pasal 118 ayat (5) |
| Sisa cuti | Tidak dibawa ke tahun berikutnya, kecuali diatur di Pengaturan (jumlah dan batas tanggalnya) | Kebijakan perusahaan |
| Cuti bersama | Tidak memotong cuti tahunan | Pasal 118 ayat (6) |
| Istirahat panjang | 30 hari kalender setelah setiap 5 tahun. Cuti tahunan pada tahun itu menjadi 0 | Pasal 118 |
| Melahirkan | 3 bulan, bisa ditambah paling lama 3 bulan dengan surat dokter | Pasal 121 |
| Keguguran, haid | 45 hari kalender dengan surat dokter atau bidan; haid sampai 2 hari | Pasal 120, 121 |
| Mendampingi istri | Melahirkan 2 hari, sampai 5 hari bila disepakati; keguguran 2 hari | Pasal 124 |
| Menikah, menikahkan/khitan/baptis anak, duka | 3 hari; 2 hari; 2 hari untuk keluarga inti dan 1 hari untuk anggota serumah | Pasal 149 ayat (4) |
| Koreksi absen | Karyawan: 7 hari ke belakang, 3 kali per bulan, lewat persetujuan. HRD: 90 hari ke belakang, tercatat di Audit Log | Kebijakan perusahaan |
| Kontrak (PKWT) | Akhir kontrak wajib diisi, perpanjangan paling banyak 2 kali. HRD diingatkan 30, 14, dan 10 hari sebelumnya. Pemberitahuan tertulis ke karyawan paling lambat 7 hari sebelum berakhir | Pasal 82 |
| Upah saat sakit dan cuti | Karyawan bulanan tidak dipotong. Pekerja harian dibayar upah sehari untuk hari sakit dan cuti yang disetujui (setelan **Pekerja harian dibayar saat sakit dan cuti**). Uang makan dan izin pribadi tidak ikut. Pengurangan upah untuk sakit lebih dari 4 bulan dihitung sendiri oleh HRD | Pasal 149 |
| Upah minimum | Diisi per cabang dan per tahun di **Departemen & Cabang**. Gaji pokok ditambah tunjangan tetap di bawah angka itu ditandai di Penggajian, tidak ditolak. Boleh kosong untuk usaha mikro dan kecil | PP 36/2021 |
| Gaji pokok paling sedikit 75% | Dari gaji pokok ditambah tunjangan tetap. Yang kurang ditandai, tidak ditolak | PP 36/2021 |
| Batas upah iuran BPJS | BPJS Kesehatan: dari upah minimum sampai Rp12.000.000. Jaminan Pensiun: sampai Rp11.086.300 (sejak Maret 2026). Aplikasi mengingatkan setiap Maret karena angkanya biasanya berubah | Perpres Jaminan Kesehatan, surat BPJS Ketenagakerjaan |
| Uang kompensasi kontrak | Lama kontrak dibagi 12, dikali satu bulan upah (gaji pokok dan tunjangan tetap), setiap kali satu kontrak PKWT berakhir atau diperpanjang, asalkan sudah bekerja satu bulan. Pajaknya dihitung sebagai penghasilan bulan itu, karena belum ada aturan khusus: cocokkan dengan bagian keuangan | Pasal 88, PP 35/2021 Pasal 15 dan 16 |

Yang **tidak** ada di aplikasi: pelaporan pajak dan BPJS, pesangon, dan penilaian kinerja.

### Jadwal dan shift
- Mengubah jam shift berlaku mulai hari ini. Hari yang sudah lewat tetap dinilai dengan jam lama. Untuk memperbaiki salah ketik, centang pilihan **perbaikan salah ketik**.
- Memindahkan karyawan ke shift lain: centang namanya di **Jadwal Kerja**, klik **Tetapkan jadwal terpilih**, lalu isi tanggal berlakunya. Shift bergilir tiap minggu diatur di tempat yang sama.

### Data pribadi karyawan
Aplikasi memproses data wajah, jadi UU 27/2022 tentang Pelindungan Data Pribadi mewajibkan **penilaian dampak** sebelum aplikasi dipakai. Drafnya disediakan sebagai dokumen terpisah: lengkapi, sahkan, dan bagikan pemberitahuan privasinya ke karyawan. PP 33/2026 yang merinci kewajiban ini berlaku mulai 16 Januari 2027.

