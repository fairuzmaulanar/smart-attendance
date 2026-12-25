# DESIGN.md: Smart Attendance

Arahan desain disusun dari berkas pemilik produk, `smart_attendance_design_system.md` (Google Stitch). Berkas ini hanya merangkum arahan itu, ditambah dial dan alasan satu baris untuk setiap keputusan, agar setiap perubahan tampilan berikutnya punya pegangan.

## Design Read

> Dibaca sebagai: aplikasi absensi dan HR internal untuk karyawan (HP) serta HRD, Owner, dan Super Admin (desktop), bergaya korporat navy dan emas. Dial **ENERGY 1 / RHYTHM 1 / MOTION 1**.

| Dial | Nilai | Artinya di aplikasi ini |
|---|---|---|
| ENERGY | 1 (tenang) | Alat kerja harian dipakai tiap pagi. Tampilannya harus terbaca cepat, bukan memukau. |
| RHYTHM | 1 (seragam) | Kartu dan tabel dengan pola yang sama di semua halaman, supaya pengguna tidak perlu belajar ulang. Keseragaman ini memang disengaja. |
| MOTION | 1 (hanya perubahan status) | Hanya ada transisi hover dan status (150–200 ms), serta panel yang masuk (250 ms). Tidak ada animasi dekoratif. |

## Identitas (dari arahan Stitch)

- **Warna inti:**
  - Navy `#0F2A4A`: fondasi, sidebar, dan tombol utama.
  - Biru `#1F4E8C`: tautan dan fokus.
  - Emas `#C9A227`: satu-satunya aksen, khusus tombol Absen, indikator menu aktif, dan sorotan data utama.
- **Status:** hijau, kuning, oranye, dan merah dengan latar lembut. Status selalu disertai ikon dan label teks, tidak pernah hanya warna.
- **Huruf:** Plus Jakarta Sans, cadangan Inter. Angka memakai `tabular-nums`.
- **Bentuk:** kartu 14 px, tombol dan isian 10 px, lembar bawah (bottom sheet) di HP 20 px. Bentuk pil hanya untuk lencana dan chip.
- **Jarak:** kelipatan 8 px. Padding halaman 16 px di HP dan 24 px di desktop.
- **Target sentuh:** minimal 44 px di HP. Tombol utama 48–58 px.

## Motif identitas

Motif yang diulang di seluruh aplikasi adalah **bidang navy datar dengan aksen emas tunggal**. Bentuknya:
- garis emas di bawah nama aplikasi di halaman masuk dan di ikon;
- batang emas penanda menu aktif;
- tombol Absen berwarna emas;
- jam server besar di kartu sapaan beranda.

## Alasan per keputusan

| Keputusan | Alasan satu baris |
|---|---|
| Palet navy dan emas | Diminta arahan Stitch. Navy memberi kesan dapat dipercaya; emas dipakai hemat agar tombol Absen selalu jadi titik fokus. |
| Plus Jakarta Sans | Diminta arahan Stitch, mudah dibaca untuk teks berbahasa Indonesia, dan angkanya rata dengan `tabular-nums`. |
| Tata letak kartu dan tabel | Data absensi berbentuk tabel; kartu memisahkan kelompok data tanpa garis berlebih (arahan Stitch). |
| Satu angka utama di dashboard | "Hadir hari ini" adalah pertanyaan pertama HRD setiap pagi. Angka lain menjadi baris ringkas yang langsung membuka Monitoring dengan filter. |
| Jarak 8 px | Mengikuti arahan Stitch, supaya ritme antar-bagian seragam di HP dan desktop. |
| Bayangan halus di kartu | Penanda elevasi dari arahan Stitch (`0 2px 8px`); kartu yang bisa diklik naik 2 px saat hover sebagai umpan balik. |
| Gradien | Hanya dipakai di dua tempat yang punya fungsi: kilau skeleton sebagai penanda proses muat, dan lapisan gelap di atas video kamera agar chip status tetap terbaca. Selain itu semua bidang datar. |
| Huruf kapital | Tidak dipakai untuk label. Semua label memakai huruf kapital hanya di awal kalimat; kepala tabel hanya memakai spasi huruf 0,5 px sesuai arahan Stitch. |
| Garis warna di tepi kiri | Hanya pada menu sidebar aktif (arahan Stitch: indikator aktif berwarna emas). Toast tidak memakai garis tepi; jenis pesannya ditunjukkan ikon berwarna dan teks. |
| Ikon Lucide | Diminta arahan Stitch ("Icons: Lucide"). Setiap ikon dipilih karena relevan dengan isinya (scan-face, map-pin, shield-alert), bukan sebagai hiasan. Lihat catatan keputusan di bawah. |
| Tema gelap | Aplikasi dipakai juga saat shift malam dan di ruangan redup. Gelap adalah gagasan yang sama di malam hari: token yang sama, kontras diperiksa di kedua mode. Pilihan ada di Profil: Terang, Gelap, atau Ikuti sistem. |
| Animasi | Hover dan status 150–200 ms memberi umpan balik klik. Modal dan laci masuk 250 ms (arahan Stitch, drawer-enter) agar jelas dari mana panel muncul. Kilau skeleton menandai proses muat. Semuanya berhenti bila sistem meminta gerak dikurangi. |
| Logo | **Sementara.** Monogram "SA" di atas navy dengan garis emas, plus nama aplikasi sebagai teks. Ganti berkas di `icons/` dengan logo perusahaan bila sudah ada (lihat `tools/ikon-placeholder.py`). |

## Catatan keputusan antislop (audit-001)

- **Ikon Lucide (R-04 / R-37):** arahan Stitch meminta Lucide, sedangkan antislop menyebut gaya Lucide sebagai pola yang perlu alasan. Pada perbaikan audit (22 Des 2026), pemilik memilih "semuanya" tanpa menentukan pertahankan atau ganti. Ikon **dipertahankan** sesuai arahan, dengan alasan tertulis di atas. Untuk menggantinya, cukup tukar sprite di `js/ikon.js` (dibangun oleh `tools/bangun-ikon.js`); nama ikon di kode tidak perlu diubah.
- **Logo (R-23):** belum ada logo resmi, jadi aplikasi memakai placeholder yang jujur, yaitu monogram dan nama aplikasi sebagai teks.
- **Mode gelap (R-21):** dibuat lengkap dengan toggle. Kontras kedua tema diperiksa otomatis (lihat `anti-slop/audit-002`).

## Tambahan 1.1.0

- **Aturan disebut di tempat keputusan dibuat.** Form pengajuan dan laci persetujuan menampilkan batas, dasar pasal, dan akibatnya dalam satu kotak info, supaya karyawan dan penyetuju tidak perlu membuka dokumen lain.
- **Kotak oranye hanya untuk hal yang menahan persetujuan** (melebihi batas lembur, lampiran belum ada). Penjelasan biasa memakai kotak biru.
- **Saldo cuti menjadi tab di halaman Karyawan,** bukan menu baru, karena dipakai jarang dan selalu dimulai dari nama karyawan.
- **Tanggal berlaku selalu ditampilkan** saat mengubah jadwal, karena perubahan jadwal memengaruhi penilaian absensi.

## Tambahan 1.1.1

- **Daftar di HP memakai kartu ringkas** (`ringkasHp` di `js/inti.js`, opsi `ringkas` pada `Tabel`). Urutannya tetap: nama dan status di baris pertama, identitas di baris kedua, lalu satu fakta yang paling dibutuhkan halaman itu. Tabel desktop tidak berubah.
- **Lencana di kartu Karyawan hanya untuk pengecualian** (wajah belum daftar, kontrak hampir habis, perangkat menunggu, peran khusus). Tanpa lencana berarti normal.
- **Filter dilipat di balik satu tombol di HP** (`Saring`). Angka di tombol menunjukkan jumlah filter yang aktif, supaya daftar yang tersaring tidak disangka lengkap. Nilai bawaan ditandai `data-awal` dan tidak dihitung.
- **Tindakan massal menempel di atas navigasi bawah** (`.aksi-massal`), supaya tetap terjangkau setelah mencentang baris yang jauh di bawah.
- **Empat angka ringkas menjadi satu strip di HP** (`.kpi-strip`), dan catatan penjelas di Pusat Kecurigaan pindah ke bawah daftar.
