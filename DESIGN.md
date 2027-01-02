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
  - Emas `#E2B93B` (`--emas`): satu-satunya aksen, khusus tombol Absen, bidang menu samping yang aktif, dan bilah kemajuan di atas navy (lama kerja, kehadiran). Di atas putih dipakai versi gelapnya `--emas-2` untuk garis tab aktif dan tanda hari ini di kalender. Lencana, avatar, seri grafik, dan tombol lain tidak memakai emas.
  - Warna lembut `--w-*` (biru, hijau, ungu, jingga, kuning, mawar, abu, merah): pasangan latar dan isi untuk ikon menu cepat, avatar, dan ubin angka. Lihat Tambahan 1.2.0.
- **Status:** hijau, kuning, oranye, dan merah dengan latar lembut. Status selalu disertai ikon dan label teks, tidak pernah hanya warna.
- **Huruf:** Plus Jakarta Sans, cadangan Inter. Angka memakai `tabular-nums`.
- **Bentuk:** kartu 20 px, kartu shift 28 px, tombol dan isian 12 px, tombol Absen 18 px, avatar kotak bulat 14 px, lembar bawah (bottom sheet) di HP 24 px. Bentuk pil untuk lencana, chip, dan tab bawah yang aktif.
- **Jarak:** kelipatan 8 px. Padding halaman 16 px di HP dan 24 px di desktop.
- **Target sentuh:** minimal 44 px di HP. Tombol utama 48–58 px.

## Motif identitas

Motif yang diulang di seluruh aplikasi adalah **bidang navy datar dengan aksen emas tunggal**. Bentuknya:
- garis emas di bawah nama aplikasi di halaman masuk dan di ikon;
- kartu shift navy di beranda, dengan jam besar atau lama kerja dan tombol Absen emas;
- kartu kehadiran navy di dashboard, dengan bilah emas;
- bidang emas pada menu samping yang aktif.

## Alasan per keputusan

| Keputusan | Alasan satu baris |
|---|---|
| Palet navy dan emas | Diminta arahan Stitch. Navy memberi kesan dapat dipercaya; emas dipakai hemat agar tombol Absen selalu jadi titik fokus. |
| Plus Jakarta Sans | Diminta arahan Stitch, mudah dibaca untuk teks berbahasa Indonesia, dan angkanya rata dengan `tabular-nums`. |
| Tata letak kartu dan tabel | Data absensi berbentuk tabel; kartu memisahkan kelompok data tanpa garis berlebih (arahan Stitch). |
| Satu angka utama di dashboard | "Hadir hari ini" adalah pertanyaan pertama HRD setiap pagi. Angka lain menjadi baris ringkas yang langsung membuka Monitoring dengan filter. |
| Jarak 8 px | Mengikuti arahan Stitch, supaya ritme antar-bagian seragam di HP dan desktop. |
| Kartu tanpa garis tepi | Kartu putih terpisah dari latar abu kebiruan lewat warna, bukan garis atau bayangan tebal; kartu yang bisa diklik naik 2 px saat hover sebagai umpan balik. |
| Gradien | Hanya dipakai di dua tempat yang punya fungsi: kilau skeleton sebagai penanda proses muat, dan lapisan gelap di atas video kamera agar chip status tetap terbaca. Selain itu semua bidang datar. |
| Huruf kapital | Tidak dipakai untuk label. Semua label memakai huruf kapital hanya di awal kalimat; kepala tabel hanya memakai spasi huruf 0,5 px sesuai arahan Stitch. |
| Garis warna di tepi kiri | Tidak dipakai. Menu aktif berupa bidang emas penuh. Toast tidak memakai garis tepi; jenis pesannya ditunjukkan ikon berwarna dan teks. |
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

## Tambahan 1.1.2

- **Dashboard diurutkan menurut tindakan.** Angka kehadiran, lalu tiga kartu yang perlu dikerjakan (Belum absen, Menunggu keputusan, Kecurigaan terbaru), baru grafik. Setiap kartu paling banyak lima baris dan ditutup tautan ke daftar lengkapnya; tidak ada daftar yang bergulir di dalam kartu.
- **Yang jam masuknya sudah lewat tampil lebih dulu** di Belum absen. Shift yang belum mulai diberi keterangan "shift mulai …" supaya tidak disangka terlambat.
- **Hanya satu grafik yang langsung tampil,** yaitu tren 14 hari. Empat grafik lain dilipat di "Grafik lainnya" (`details.lipat`), digambar saat dibuka, dan pilihannya diingat per perangkat.
- **Perbandingan kategori memakai batang mendatar** (`Grafik.datar`), bukan donat: nama tampil utuh, angkanya tertulis, dan tidak bergantung pada warna. Izin, cuti, dan lembur berdampingan, tidak ditumpuk, karena satuannya berbeda (hari dan kali).
- **Terlambat selalu kuning,** di lencana, peta, dan grafik. Emas bukan warna status.
- **Emas hanya untuk tombol Absen dan penanda posisi.** Tombol utama lain memakai navy (`btn-primer`), peran memakai biru atau netral, dan angka di menu samping memakai putih transparan.
- **Keadaan kosong di dalam kartu cukup satu baris** (`.beres`). Ilustrasi besar (`kosong`) hanya untuk halaman atau tabel yang kosong.

## Tambahan 1.1.3

- **"Ingatkan semua" melewati shift yang belum mulai,** dan pesan hasilnya menyebut berapa orang yang dilewati. Tombol "Ingatkan" per orang tetap bisa dipakai kapan saja, karena itu pilihan yang disengaja.

## Tambahan 1.2.0: arah "Kartu shift"

Pemilik memilih arah ini dari tiga rancangan yang dibandingkan (25 Des 2026), karena tampilan sebelumnya terasa datar dan kaku.

- **Beranda dipimpin satu kartu navy** (`kartuShift` di `js/karyawan.js`) yang isinya berganti menurut keadaan: jam dan tombol Absen sebelum masuk, lama kerja dan bilah kemajuan saat bekerja, total jam setelah pulang. Di HP topbar disembunyikan khusus di beranda (`.app.di-beranda`), karena sapaan sudah menggantikannya.
- **Tombol Absen emas berarti "ini langkah Anda sekarang".** Bila absen masih mungkin tetapi bukan yang diharapkan (pulang sebelum jamnya, hari libur, sedang cuti), tombolnya berupa garis, supaya tidak tertekan tanpa sengaja.
- **Lokasi ditulis sebagai chip** "Di area kantor" atau "350 m dari kantor", hanya bila izin lokasi sudah pernah diberikan. Tanpa izin, chip menyebut nama cabang; beranda tidak memunculkan dialog izin.
- **Menu cepat delapan ikon** dengan bidang berwarna lembut. Warna di sini pengenal tempat, bukan status, dan selalu disertai nama.
- **Minggu ini** menampilkan Senin sampai Minggu dengan ikon per status; hari yang belum datang memakai tanggal. Datanya menyusul (`susulan` pada definisi halaman) agar beranda tetap tampil cepat dan tetap jalan bila bagian ini gagal dimuat.
- **Navigasi bawah empat tab tanpa tombol bulat di tengah.** Absen selalu dimulai dari beranda, tab paling kiri, supaya karyawan melihat keadaan shift-nya sebelum absen.
- **Avatar berwarna tetap per nama** (`avatar()` di `js/inti.js`), supaya orang yang sama mudah dikenali di semua daftar.
- **Dashboard: satu kartu navy, empat ubin, dua kolom.** Merah untuk belum absen, kuning untuk terlambat, biru untuk izin, jingga untuk ditandai. Kolom kiri "Perlu perhatian" menurut keadaan absen, kolom kanan pengajuan yang menunggu keputusan.
- **Angka "Belum absen" hanya menghitung yang jam masuknya sudah lewat.** Shift yang belum mulai ditulis terpisah dalam satu baris, jadi angka merah selalu berarti ada yang perlu dikerjakan.
- **Setujui dan Tolak langsung dari dashboard,** tetap lewat dialog konfirmasi yang menyebut nama pengajuannya. Pengajuan yang melanggar batas atau kurang lampiran hanya diberi tombol "Periksa", sehingga catatannya pasti terbaca dulu.

## Tambahan 1.2.1: server lama dan Pengaturan
- Tampilan dan server (Apps Script) diperbarui terpisah. Versi server minimum ada di `SERVER_MIN` (`js/inti.js`). Jawaban server lama dilengkapi di `LENGKAPI`; halaman tidak boleh gagal hanya karena satu isian belum dikirim server.
- Fitur yang belum bisa dikerjakan server lama disembunyikan atau dijelaskan lewat `catatanServer()`. Penetapan jadwal bergilir ditahan, karena server 1.0.x akan mengosongkan jadwal karyawan.
- Yang tidak boleh mengubah melihat daftar label dan nilai (`.set-baca`), bukan deretan isian mati, beserta cara mendapatkan izin. Izin selalu lewat `Sesi.bolehUbah`, bukan nama peran.
- Form panjang memakai `bilahSimpan()` + `pantauUbah()`: tombol simpan menempel di bawah layar begitu ada perubahan, menyebut jumlahnya, dan hanya yang berubah yang dikirim. Form yang belum disimpan (`data-ubah`) tidak ditimpa penyegaran latar.

## Tambahan 1.3.0: layar HP dan tombol Instal

Semua halaman diperiksa di lebar 280–430 px (tegak), HP mendatar, dan tablet. Ukuran acuan terkecil adalah 320 px; di 280 px (HP lipat) tampilan boleh lebih rapat, tetapi tidak boleh terpotong atau meluber.

**Tombol Instal**
- Tampil di kepala aplikasi setelah masuk, hanya bila aplikasi belum terpasang (`PWA` di `js/inti.js`, elemen beratribut `data-instal`). Di Beranda tombol ini duduk di samping lonceng, dan sapaan turun ke baris sendiri supaya nama tidak terpotong.
- Warnanya biru lembut, bukan emas. Emas tetap milik tombol Absen.
- Android dan desktop: satu ketukan membuka jendela instal peramban. iPhone tidak menyediakan itu untuk situs, jadi yang terbuka adalah tiga langkah singkat beserta ikon yang dicari.
- Kartu "Instal aplikasi" tetap ada di Profil walau tombol di kepala sudah disembunyikan.

**Batas lebar**

| Lebar | Yang berubah |
|---|---|
| ≤ 1023 px | Kerangka HP (menu geser, navigasi bawah). Tabel menjadi baris ringkas; empat angka ringkas menjadi satu strip. Di 761–1023 px judul kolom menjadi bilah "Urutkan" yang bisa digeser. |
| ≤ 760 px | Filter dilipat di balik satu tombol. Tombol kepala halaman satu baris; sisanya masuk "Lainnya" atau "Unduh". Kartu shift digeser menyamping. |
| ≤ 640 px | Isian dua kolom menjadi satu. Kata tambahan pada label disembunyikan (`.lbr`). |
| ≤ 480 px dan ≤ 350 px | Jarak dari tepi mengecil lewat token `--tepi` dan `--isi`. |
| ≤ 300 px | Tombol Instal tinggal ikon; tombol panjang boleh dua baris. |

**Aturan**
- **Nama, judul, dan angka tidak pernah dipotong dengan "…".** Teksnya turun baris. Yang boleh dibatasi hanya ringkasan isi pesan di daftar (`.rk-pesan`) dan pilihan di kotak pilihan, karena teks utuhnya ada di detail.
- **Tanggal, rentang jam, dan satuan tidak terpisah baris:** `.utuh`, `jamUtuh()`, dan spasi tak terputus sebelum "m" atau "km".
- **Label dengan bagian yang disembunyikan ditulis dalam satu `<span>`** (`<span>Kebijakan<span class="lbr"> absensi</span></span>`). Bila langsung di dalam tombol, jarak antar-elemen membuat spasinya melebar.
- **Beberapa tindakan di balik satu tombol memakai `pilihLembar()`,** lembar bawah dengan ikon, nama, dan satu baris keterangan. Hanya satu tindakan utama yang tampil di kepala halaman.
- **Baris yang bisa digeser selalu memudar di tepinya** (`rapikanGeser()`), dan pilihan yang aktif digulir ke tampilan. Halamannya sendiri tidak boleh bergeser menyamping.
- **Kalender jadwal memakai titik berwarna per shift** di HP dengan legenda jam di bawahnya. Jam seperti "08:00" tidak muat di kotak tanggal 320 px.
- **Batas aman notch** memakai token `--aman-*` di setiap bidang yang menempel ke tepi layar, termasuk kiri dan kanan saat HP mendatar.
- **Kamera saat HP mendatar:** oval di tengah, petunjuk di kanan, status di kiri, supaya wajah tidak tertutup.

## Tambahan 1.3.1: foto di halaman login

- **Foto hanya di bidang merek** (`.panel-merek`): setengah layar di komputer, kepala halaman di HP. Formulir selalu di bidang polos.
- **Lapisan navy wajib ada di atas foto.** Lapisan gelapnya menempel pada blok nama (`.identitas::before`), bukan pada tinggi panel, sehingga kontras teks tetap di atas 4,5 : 1 untuk nama panjang dan layar pendek. Ini satu-satunya gradien di halaman login dan fungsinya keterbacaan.
- **Urutan isi:** logo, nama perusahaan (paling besar), garis emas, lalu "Smart Attendance" sebagai keterangan. Nama diambil dari Pengaturan pada sesi terakhir di perangkat itu, lalu `NAMA_PERUSAHAAN` di `js/config.js`. Bila keduanya kosong, "Smart Attendance" yang tampil besar.
- **Tinggi kepala di HP** 40% layar, paling tinggi 340 px. Pada layar dengan tinggi ≤ 600 px logo pindah ke samping nama supaya tombol Masuk tidak terdorong.
- **Foto tanpa orang, papan nama lembaga, layar, atau dokumen.** Berkas ada di `gambar/` (WebP, ±100 KB dan ±45 KB); sumber dan lisensinya di `gambar/LISENSI.md`. Kredit di kaki halaman login wajib tampil selama foto ini dipakai.

## Tambahan 1.4.0: foto karyawan contoh

- **Ilustrasi tanpa wajah** (`gambarContoh_()` di `js/orang-contoh.js`): bidang warna datar, tanpa mata, hidung, dan mulut. Semua orang di dalamnya fiktif.
- **Satu orang satu penampilan.** Rambut atau kerudung, kulit, pakaian, dan kacamata ditetapkan per nama di `ORANG_CONTOH`, jadi foto profil, referensi, dan absennya selalu orang yang sama. Pakaian mengikuti pekerjaannya: rompi untuk gudang, seragam untuk keamanan, batik, kemeja, atau blazer untuk kantor.
- **Foto absen berbeda dari foto profil:** lebih dekat, sedikit miring, latar tempat kerja yang buram. Masuk bercahaya pagi, pulang bercahaya sore, shift malam gelap.
- **Hanya untuk karyawan contoh.** Karyawan asli tetap memakai inisial berwarna, juga bila namanya sama. Foto wajah untuk verifikasi tidak pernah dipakai sebagai foto profil, karena persetujuannya hanya untuk absensi.

## Tambahan 1.5.0: akun demo di halaman login

- **Kotak `.akun-demo` di bawah tombol Masuk,** berisi lima tombol pil berikon. Warnanya netral, supaya tombol Masuk tetap yang utama. Judulnya memakai kapital hanya di awal kalimat, sama dengan label lain.
- **Data contoh, bukan akun asli.** Tombol tidak pernah memakai akun di server, karena halaman login bisa dibuka siapa saja. Sandi yang ditanam di halaman berarti data karyawan terbuka untuk umum.
- **Bilah biru "Mode demo"** (`Demo.bilah()`) selalu ada di atas isi halaman dan menyebut "Absen di sini tidak tercatat". Peran diganti dari bilah itu, tanpa kembali ke halaman login.
- **Penyimpanan terpisah.** Selama `TAB_DEMO`, data akun ditulis lewat `Gudang` ke sessionStorage tab itu. Kunci baru yang menyangkut akun harus lewat `Gudang`; pilihan tampilan (tema, menu ciut) dan id perangkat tetap di localStorage.

## Tambahan 1.6.0: persiapan sebelum dipakai

- **Kartu "Persiapan sebelum dipakai" ada di atas dashboard,** hanya untuk Super Admin. Isinya hanya yang belum beres, lengkap dengan akibatnya bila dilewati, dan kartunya hilang sendiri setelah semua selesai. Bisa disembunyikan, dan ditampilkan lagi dari Pengaturan, tab Sistem.
- **Warnanya biru, bukan merah atau oranye.** Ini daftar pekerjaan, bukan kesalahan.
- **Impor karyawan dikirim bertahap dengan bilah kemajuan.** Sandi awal hanya tampil sekali, jadi kotak unduhnya selalu di urutan pertama, juga ketika impor terhenti di tengah.
- **Peringatan menyebut akibatnya:** "2 karyawan tanpa jadwal" diikuti "tidak pernah dihitung terlambat atau alpa", supaya admin bisa memutuskan tanpa membuka panduan.

## Tambahan 1.7.0: kunjungan, klaim biaya, gaji, izin per jam

- **Satu berkas terpisah.** Halaman kunjungan, klaim, slip, dan penggajian ada di `js/operasional.js`, dimuat hanya bila menunya ada. Menunya datang dari server, jadi perusahaan yang mematikan fiturnya tidak melihat apa pun.
- **Beranda karyawan paling banyak delapan ubin.** Koreksi, Riwayat, dan Profil pindah ke navigasi bawah atau formulir pengajuan. Bila fitur barunya dimatikan, urutan lama yang tampil.
- **Uang:** ditulis `rp()` tanpa spasi dan tanpa desimal ("Rp250.000"), rata kanan di tabel, tidak pernah dipotong "…". Isian uang memakai `isianRp()`, titik ribuannya muncul sendiri sambil mengetik.
- **Tiga angka ringkas berupa baris di HP** (`.uang-tiga`), karena nominal panjang tidak muat dalam tiga kolom.
- **Slip gaji tersembunyi lebih dulu** ("Rp •••••") sampai ditekan "Tampilkan nominal", supaya aman dibuka di tempat umum. Data gaji tidak pernah disimpan di sessionStorage.
- **Urutan slip:** gaji bersih di blok navy, lalu pendapatan, potongan, kehadiran, dan rekening. Setiap baris menyebut asal angkanya ("21 hari × Rp45.000"), supaya karyawan tidak perlu bertanya.
- **Warna:** klaim atau kunjungan yang belum selesai kuning, bukan merah. Potongan gaji memakai warna teks biasa, karena bukan kesalahan. Karyawan lapangan yang jauh dari kantor tidak diberi peringatan.
- **Izin "Seharian" atau "Beberapa jam"** dipilih dari dua kartu di atas formulir. Pintasan setengah hari mengisi jamnya dari jadwal orang itu.
- **Kirim ulang aman.** Klaim atau kunjungan yang sama persis dalam 15 menit dianggap satu, karena biasanya jawaban pertama tidak sampai. Klaim dengan tanggal dan nominal yang sama ditandai "Mirip klaim lain" untuk penyetuju.
- **Tanda galat hilang begitu isiannya diperbaiki,** tanpa menunggu tombol kirim ditekan lagi.

## Tambahan 1.8.0: penggajian untuk HRD dan Owner

- **Satu tombol utama, menurut peran dan keadaan.** HRD: Isi data gaji, Hitung, lalu Ajukan. Owner: Setujui. Tindakan lain ada di menu tiga titik, masing-masing dengan satu kalimat penjelasan.
- **Yang perlu diperiksa disebut lebih dulu,** di kotak di atas tabel: jumlah slip, alasannya, dan "Lihat" yang langsung menyaring tabelnya. Tidak ada tanda yang harus dicari sendiri di baris.
- **Tanda per slip** (minus, lebih dari separuh upah, PTKP kosong, pajak belum setahun) memakai lencana kecil di bawah status. Di rincian, tiap tanda dijelaskan dengan kalimat: apa artinya dan apa yang dilakukan.
- **Dikembalikan Owner** memakai oranye dengan catatannya terlihat penuh, bukan disembunyikan di balik ikon.
- **Pajak bisa ditelusuri.** "Cara menghitung PPh 21" dilipat di bawah potongan, isinya angka dari bruto sampai pajak bulan ini.
- **Yang ditanggung perusahaan dipisah** dari potongan, dengan keterangan bahwa itu tidak mengurangi gaji bersih.
- **Data gaji disimpan, slip drafnya langsung ikut.** Slip yang sudah diajukan atau terbit tidak pernah berubah diam-diam.
- **Persen ditulis dengan koma** (3,7), sama seperti uang ditulis dengan titik ribuan.
- **Baris nominal di layar 360 px ke bawah:** nama dan tombol hapus di baris pertama, jenis dan nominal di baris kedua, supaya Rp125.000.000 tetap terbaca utuh.
- **Angka di menu ikut segar** dalam panggilan simpan yang sama, tanpa menunggu pembaruan berkala.

## Tambahan 1.9.0: aturan penggajian

- **Menandai, bukan menolak.** Gaji di bawah upah minimum dan gaji pokok di bawah 75% ditandai kuning atau oranye, tetapi tetap bisa disimpan dan diterbitkan. Keputusannya di HRD dan Owner. Yang tetap ditolak hanya gaji minus.
- **Peringatan muncul saat mengetik,** tepat di bawah dasar upah pada form data gaji, lengkap dengan selisihnya ("Kurang Rp300.000", "Pindahkan Rp2.000.000 dari tunjangan ke gaji pokok"). Tidak menunggu tombol simpan.
- **Tanda dari data gaji terlihat sebelum slip dihitung,** supaya HRD bisa memperbaikinya lebih dulu. Slip yang sudah terbit tidak ditandai lagi.
- **Kotak peringatan boleh punya tindakan sendiri.** "Lihat" menyaring tabel, sedangkan "Hitung" pada uang kompensasi langsung membuka daftarnya.
- **Uang kompensasi memakai pola yang sama dengan THR:** daftar bercentang, jumlah besar di atas, satu tombol "Masukkan ke slip". Kontrak yang berakhir di periode itu sudah tercentang. Kontrak lama dan harian lepas tampil tanpa centang, karena HRD yang tahu apakah sudah dibayar di luar aplikasi. Baris yang sudah masuk slip terkunci dan menyebut di gaji bulan apa.
- **Memperpanjang kontrak mengisi tanggal mulai sendiri** (sehari setelah kontrak lama berakhir), dan kembali seperti semula bila pilihannya dibatalkan. "Kontrak sebelumnya mulai" hanya muncul bila tanggal itu memang belum tercatat.
- **Sakit dipisahkan dari izin** di bagian Kehadiran pada slip, karena akibatnya terhadap upah berbeda.
- **Tautan di dalam kotak info dan peringatan bergaris bawah,** supaya terlihat bisa ditekan.

## Tambahan 1.10.0: absen tanpa sinyal

- **Tombolnya tetap satu.** Karyawan tidak memilih "mode offline". Tekan Absen seperti biasa, aplikasi yang memutuskan dikirim langsung atau disimpan di HP. Halaman kamera hanya menambah tanda kecil "Tanpa sinyal".
- **Bilah kuning di atas menjawab pertanyaan pertama orang:** "Tidak ada sinyal. Anda tetap bisa absen." Kalimat itu hanya muncul bila HP benar-benar siap (bekal dan pengenal wajah ada). Bila tidak, kalimatnya kembali ke "Data yang tampil adalah salinan terakhir."
- **"Tersimpan di HP" tidak boleh terlihat seperti "berhasil".** Hasilnya kuning dengan ikon sinyal dicoret, bukan centang hijau, dan menyebut hari serta jam terakhir untuk mengirim. Di kartu shift lencananya jam pasir kuning.
- **Jangan menjanjikan yang tidak bisa dilakukan peramban.** Pengiriman terjadi saat ada sinyal *dan aplikasi terbuka*, dan teksnya memang berkata begitu.
- **Absen yang tidak diterima tetap di Beranda** sampai ditutup sendiri oleh karyawan, lengkap dengan alasan dan tombol Ajukan koreksi. Toast saja tidak cukup untuk kabar yang memengaruhi gaji.
- **Bagi karyawan statusnya "Ditinjau HRD", bukan "Ditandai".** Ia tidak berbuat salah, sinyalnya yang tidak ada. Di sisi HRD tetap "Ditandai" karena memang perlu keputusan.
- **Keluar akun menanyakan dulu** bila ada absen yang belum terkirim atau sedang tidak ada sinyal, karena sesudahnya karyawan tidak bisa masuk lagi.
- **Sinyal lemah diperlakukan seperti tanpa sinyal.** Aplikasi menunggu 4 detik, lalu tampil dari salinan terakhir dan menyegarkan diri begitu server menjawab.

## Tambahan 1.11.0: lupa sandi dan pengingat absen pulang

- **Lupa sandi selesai di tempat yang sama.** Hanya isi panel masuk yang berganti, foto dan identitas perusahaan tetap. Dua langkah: minta kode, lalu kode dan sandi baru dalam satu formulir. Sesudahnya langsung masuk, tidak kembali ke formulir login.
- **Alamatnya `#/login?lupa=1`,** jadi tombol Kembali di HP kembali ke halaman masuk, bukan menutup aplikasi.
- **Orang pasti berpindah aplikasi untuk membaca kodenya.** Bila HP memuat ulang halaman, ia kembali ke isian kode, bukan mulai dari awal. Yang diingat hanya email atau NIK dan batas waktunya, tidak pernah kode atau sandinya.
- **Jangan membocorkan siapa yang terdaftar.** Kalimatnya selalu "Bila ... terdaftar, kode sudah dikirim", dan sama untuk semua isian.
- **Bila tidak bisa, katakan di awal.** Server lama, fitur dimatikan, atau tidak ada saluran pengiriman: formulirnya diganti petunjuk menghubungi HRD sebelum orang mengetik apa pun.
- **Kotak "belum ada absen pulang" di Beranda satu saja,** untuk hari terbaru, dengan satu tindakan. Hari lain cukup disebut jumlahnya dan diarahkan ke Riwayat. Kotak yang ditutup tidak muncul lagi untuk hari yang sama.

## Tambahan 1.12.0: notifikasi langsung ke HP

- **Jangan meminta izin tanpa diminta.** Jendela izin peramban hanya muncul setelah orang menekan Nyalakan. Sekali ditolak, peramban tidak bertanya lagi, jadi kesempatan itu tidak boleh terbuang saat aplikasi baru dibuka.
- **Ajakan di Beranda menunggu giliran.** Baru muncul setelah wajah terdaftar dan orangnya pernah absen, hanya bila tidak ada kotak lain, dan "Nanti saja" menyembunyikannya selama 30 hari. Tempat tetapnya di Profil dan di panel lonceng.
- **Satu kartu untuk semua keadaan:** belum menyala, menyala, diblokir, perlu instal dulu (iPhone), dan tidak didukung. Tiap keadaan punya satu kalimat dan satu tindakan yang benar-benar bisa dilakukan.
- **"Menyala" harus bisa dibuktikan.** Tombol Kirim uji selalu ada di sebelahnya.
- **Isi notifikasi pendek dan aman dilihat orang lain.** Terlihat di layar kunci, jadi tanpa nominal gaji, alasan izin, atau sandi. Rinciannya terbuka setelah diketuk.
- **Sebut alatnya dengan benar:** "HP ini" di HP, "komputer ini" di laptop.
- **Yang bisa dibetulkan sendiri tidak dibebankan ke orang.** Alamat notifikasi yang kedaluwarsa, ganti sandi, atau masuk ulang diperbarui diam-diam.
- **Server lama tidak menampilkan apa pun** tentang notifikasi HP, daripada tombol yang tidak berfungsi.

## Tambahan 1.12.1: pengingat per shift dan lama menunggu

- **Lama menunggu ditulis sebagai kalimat, bukan lencana baru.** "Menunggu 1 hari kerja" redup di baris terakhir. Setelah melewati batas HRD menjadi merah dan menyebut orangnya: "3 hari kerja menunggu Rina Marlina". Lencana status tetap satu.
- **Yang masuk hari ini tidak diberi keterangan.** Kalau semua baris punya tanda, tidak ada yang menonjol.
- **"Menunggu Anda" bila memang giliran pembacanya,** nama orang bila giliran orang lain. HRD langsung tahu siapa yang perlu ditanya.
- **Dashboard hanya menandai yang sudah melewati batas,** karena daftarnya pendek dan tujuannya memutuskan, bukan memantau.
- **Satuannya hari kerja,** sama dengan yang dipakai server untuk mengingatkan. Akhir pekan tidak membuat orang terlihat lalai.
- **Pengingat menyebut jam masuk orang itu sendiri,** bukan jam kantor pada umumnya.

## Tambahan 1.13.0: pengumuman yang tersimpan

- **Satu kotak di Beranda, bukan satu per pengumuman.** Yang tampil judul pengumuman penting atau yang terbaru, lalu jumlah sisanya. Seluruh kotak bisa diketuk.
- **Membaca berbeda dengan mengonfirmasi.** Pengumuman biasa terhitung dibaca begitu dibuka. Yang penting baru tercatat setelah menekan "Saya sudah membaca", dan orangnya diberi tahu bahwa namanya tercatat.
- **"Penting" memakai kuning, bukan merah.** Merah hanya untuk yang salah atau terlambat.
- **HRD melihat orang, bukan persentase.** "19 dari 30 sudah membaca" selalu punya tombol ke daftar nama. Yang belum tampil lebih dulu, karena itu yang perlu ditindaklanjuti.
- **Sebut akibatnya sebelum dikirim.** Perkiraan di atas tombol membedakan yang tampil di aplikasi dan yang menerima pesan, dan menyebut jamnya bila sedang jam tenang.
- **Hentikan, tarik, dan ingatkan adalah tiga hal.** Tiap konfirmasi menyebut apa yang tidak bisa dibatalkan.
- **Tanda baca dicatat di HP dulu.** Tombolnya tidak menunggu server, dan tetap bekerja tanpa sinyal.
- **Isian yang tidak berlaku disembunyikan,** misalnya jeda antar pesan saat bukan WhatsApp.
- **Menu "Pengumuman" untuk membaca, "Kirim Pengumuman" untuk HRD.** Dua pekerjaan, dua nama.

## Tambahan 1.14.0: tukar shift

- **Tampilkan sebelum dan sesudah, bukan istilah.** Setiap tanggal menjadi satu kartu: nama, jadwal semula, panah, lalu jadwal baru yang ditebalkan. Kartu yang sama dipakai di formulir, ajakan, dan persetujuan, supaya semua pihak membaca hal yang sama.
- **"Anda" selalu di baris pertama.** Pengajak dan yang diajak melihat susunan yang berbeda dari data yang sama. Atasan melihat kedua nama.
- **Hanya yang bisa dipilih yang tampil sebagai pilihan.** Rekan yang tidak bisa berada di bawah lipatan beserta alasannya, jadi tidak ada pilihan yang baru ditolak setelah dikirim.
- **Tidak ditawarkan bila tidak berguna.** Kantor dengan satu jam kerja tidak melihat tab, tombol, atau kalimat apa pun tentang tukar shift.
- **Ajakan yang menunggu jawaban naik ke atas** halaman Pengajuan dan Beranda, di atas pengumuman, karena ada orang yang menunggu.
- **Status menyebut siapa yang ditunggu:** "Menunggu rekan" lalu "Menunggu atasan", bukan sekadar "Menunggu".
- **Cuti dan sakit rekan tidak dibuka.** Yang tertulis hanya bahwa orang itu tidak bisa bertukar pada tanggal tersebut. Atasan melihat sebabnya.
- **Tanda di kalender kecil dan bukan warna baru.** Warna titik tetap berarti shift; ikon panah berputar di sudut berarti hasil bertukar.

## Tambahan 1.15.0: kalender cuti tim

- **Peringatan muncul di tempat keputusan dibuat.** Atasan membaca "1 dari 2 orang timnya sudah tidak masuk" di baris pengajuan, bukan harus membuka kalender dulu. Kalender ada untuk yang ingin melihat sebulan penuh.
- **Hitungan orang, bukan persentase.** "1 dari 2" dan "4 dari 20" menuntut keputusan yang berbeda, dan angka persen menyembunyikannya.
- **Memberi tahu, tidak melarang.** Tombol Setujui tetap menyala. Aplikasi tidak tahu siapa yang bisa menggantikan siapa.
- **Oranye hanya bila separuh tim atau lebih tidak masuk.** Tumpang tindih kecil ditulis biasa. Kalau semuanya oranye, tidak ada yang dibaca. Bukan merah, karena tidak ada yang salah.
- **Disetujui terisi, menunggu bergaris putus-putus.** Bedanya terbaca tanpa warna. Warnanya sama karena keduanya hal yang sama pada tahap berbeda.
- **Laptop menampilkan nama, HP menampilkan jumlah.** Nama di sel selebar 40 piksel hanya jadi potongan huruf. Setelah tanggal ditekan, keduanya menampilkan panel yang sama.
- **Isi panel dikelompokkan, bukan diberi lencana.** Judul "Disetujui" dan "Menunggu keputusan" cukup sekali, tidak diulang di setiap orang.
- **Sebab yang pribadi tidak dibuka di kalender.** Haid dan keguguran tertulis "Cuti khusus". Kalender dilihat lebih banyak orang daripada pengajuannya.
- **Saringan yang hanya punya satu pilihan tidak ditampilkan.** Kantor dengan satu cabang tidak melihat pilihan cabang.

## Tambahan 1.16.0: dokumen karyawan dan kontak darurat

- **Yang kurang disebut namanya, bukan persentasenya.** "Belum ada: KTP, kontak darurat" bisa langsung dikerjakan. "Profil 60% lengkap" tidak.
- **Ajakan di Beranda hanya muncul bila tidak ada hal lain, dan bisa ditunda seminggu.** Beranda dibuka untuk absen. Paling banyak dua kotak di atas kartu absen, sisanya cukup titik di menu Profil dan lonceng. Ajakan menyalakan notifikasi didahulukan, karena cukup sekali ketuk dan pengingat dokumen juga lewat sana.
- **Permintaan unggah ulang selalu membawa alasannya.** HRD memilih "Buram" atau "Terpotong" dan kalimatnya terisi, karena permintaan tanpa alasan menghasilkan foto yang sama.
- **Memeriksa berjalan beruntun.** Setelah diputuskan, dokumen berikutnya terbuka sendiri. HRD yang memeriksa 40 KTP tidak perlu kembali ke daftar 40 kali.
- **Yang menunggu diperiksa tidak ditulis lengkap.** Karyawannya sudah selesai, HRD belum. Keduanya membaca status yang berbeda: "Menunggu HRD" dan "Perlu diperiksa".
- **Di tabel, tanda dan kata berwarna, bukan lencana.** Tiga kolom lencana di tiga puluh baris membuat semuanya tampak penting.
- **Isi dokumen baru dimuat setelah diminta**, kecuali saat HRD memeriksa. Membuka rincian KTP sendiri di tempat umum tidak langsung menampilkan KTP-nya.
- **PDF dibuka lewat tautan, foto diperbesar di tempat.** Jendela PDF yang dibuka sesudah menunggu server sering ditahan peramban HP. Tautan yang diketuk orangnya tidak.
- **Kontak darurat punya tombol Telepon, bukan hanya nomor.** Halaman ini dibuka saat orang sedang panik.
- **Siapa yang bisa melihat ditulis di halamannya**, termasuk bahwa setiap pembukaan dicatat. Orang lebih mau mengunggah KTP bila tahu siapa yang membacanya.

## Tambahan 1.17.0: surat peringatan

- **Kata "peringatan" tidak muncul sebelum suratnya dibuka.** Notifikasi, lonceng, kotak di Beranda, dan menu karyawan memakai "Surat dari HRD". Layar HP sering terbaca orang di sebelahnya.
- **Menu karyawan baru ada setelah ada suratnya.** Menu kosong bernama "Surat dari HRD" membuat orang bertanya-tanya.
- **"Saya sudah membaca", bukan "Saya setuju".** Di bawahnya tertulis bahwa menandai bukan berarti menyetujui isinya. Orang yang keberatan punya tempat menulis tanggapan, dan tanggapannya ikut tercetak di surat.
- **Pratinjau adalah konfirmasinya.** Surat yang terbit tidak bisa diubah, jadi langkah terakhir menampilkan surat utuh seperti yang akan dibaca karyawan, bukan pertanyaan "Anda yakin?".
- **Satu sumber isi untuk layar dan PDF.** Yang dilihat di pratinjau, dibaca karyawan, dan dicetak tidak mungkin berbeda.
- **Tingkat disarankan, tidak dipaksakan.** SP berikutnya dihitung dari surat yang masih berlaku. Bila HRD memilih di luar urutan, kolom dasarnya muncul dan wajib diisi.
- **Tanggal alpa dan terlambat diambil dari catatan absensi dengan satu ketukan.** Surat yang menyebut tanggal lebih sulit dibantah daripada "sering terlambat", dan HRD tidak perlu membuka laporan lain.
- **SP 3 yang masih berlaku berhenti di sana.** Aplikasi menyebut bahwa langkah berikutnya diputuskan di luar aplikasi. Tombol untuk memberhentikan orang tidak disediakan.
- **Dicabut, bukan dihapus.** Surat yang keliru tetap terlihat beserta alasan pencabutannya, di layar maupun di PDF.
- **Di Beranda paling banyak dua kotak.** Surat dari HRD didahulukan, pengumuman mengalah.

## Tambahan 1.18.0: pinjaman karyawan

- **Yang paling besar adalah sisanya,** bukan jumlah pinjamannya. Itu yang ditanyakan orang setiap bulan. Di bawahnya bilah kemajuan, potongan berikutnya, dan bulan lunasnya.
- **Cicilan dihitung saat angka diketik.** Orang memilih berdasarkan "Rp500.000 sebulan sampai Juli", bukan berdasarkan jumlah pinjamannya.
- **Batas disebut sebagai jalan keluar.** "Gaji Anda hanya bisa dipotong Rp2.600.000 sebulan. Pilih paling sedikit 2 kali", bukan hanya "melebihi batas".
- **Persetujuan menyebut angkanya.** Kalimat di samping centang memuat cicilan, bulan mulai, dan jumlahnya. Bila angkanya diubah, centangnya lepas, karena yang disetujui bukan lagi angka itu.
- **Angka yang diubah HRD harus disetujui lagi.** Karyawan melihat yang diajukan dan yang disetujui berdampingan. Yang tidak berubah ditulis "Tetap", supaya matanya langsung ke yang berbeda.
- **Bahan keputusan ada di tempat memutuskan.** Gaji, ruang potongan, masa kerja, kontrak, dan pinjaman lain tampil di laci pengajuan, tanpa membuka data gaji.
- **Tombolnya "Tandai sudah cair", bukan "Cairkan".** Aplikasi tidak mengirim uang, dan tombol tidak boleh memberi kesan sebaliknya.
- **Sisa pinjaman orang yang berhenti tidak dipotong sekaligus.** Aplikasi memberi tahu lebih awal dan menyerahkan kesepakatannya kepada orangnya.
- **Atasan tidak melihat pinjaman anggota timnya,** dan hal itu ditulis di halaman karyawan. Orang yang sedang butuh uang tidak ingin atasannya tahu.

## Tambahan 1.19.0: absen istirahat

- **Kartu shift berganti isi, bukan bertambah.** Saat istirahat, satu-satunya pertanyaan adalah "sisa berapa menit". Lama bekerja dan tombol lain menyingkir sampai istirahatnya selesai. Absen pulang baru ikut muncul setelah jam pulang lewat.
- **Dua tombol berdampingan, sama-sama bergaris, saat jam kerja.** Keduanya bukan hal yang harus dilakukan sekarang. Tombol kuning hanya untuk satu tindakan yang memang ditunggu: selesai istirahat, atau absen pulang setelah jamnya.
- **Ketukan langsung berhasil, lalu dikirim.** Istirahat dimulai di tangga atau di lift, tempat sinyal sering hilang. Jamnya jam saat ditekan, dan yang belum terkirim ditulis "Belum terkirim", bukan disembunyikan.
- **Ketukan kedua dalam 1,5 detik diabaikan.** Tombol selesai muncul tepat di tempat tombol mulai, jadi ketukan ganda akan langsung mengakhiri istirahat.
- **Tanpa pindai wajah.** Istirahat ditekan dua kali sehari atau lebih. Bila terasa repot, orang berhenti menekannya dan datanya tidak berguna.
- **Lewat batas ditanya alasannya, boleh dilewati.** Aplikasi mencatat, bukan menegur. Kalimatnya menyebut bahwa gaji tidak dipotong otomatis.
- **Lupa menekan selesai tidak dihitung sebagai istirahat lima jam.** Ditulis "Tidak diakhiri" dan menitnya dikosongkan. Angka yang mustahil membuat orang tidak percaya pada angka lain di sebelahnya.
- **Di tabel tertulis "Lewat 10 mnt", di HP "Istirahat lewat 10 mnt".** Di HP tidak ada judul kolom, jadi lencananya harus bisa dibaca sendiri.
- **Menitnya bertambah sendiri di Monitoring.** Halaman ini sering dibiarkan terbuka di layar HRD.

## Tambahan 1.20.0: lapor pajak dan BPJS

- **Satu tab untuk satu laporan, dengan keadaannya di judul tab.** HRD membuka halaman ini untuk satu pertanyaan: mana yang belum. Jawabannya terbaca sebelum tab mana pun dibuka.
- **Angka besar, tenggat, lalu tombol.** Daftar orang di bawahnya hanya untuk mencocokkan. Yang bermasalah diurutkan paling atas, karena yang lengkap tidak perlu dilihat.
- **Peringatan digabung dalam satu kotak per tingkat.** Lima kotak berurutan membuat angkanya terdorong ke luar layar HP, dan semuanya jadi tampak sama pentingnya.
- **"Siap disalin", bukan "siap diunggah".** Berkasnya tidak mengaku sebagai format resmi SIPP atau e-Dabu. Langkah memakainya ada di bawah tombol, dengan nama menu di situsnya.
- **Tanda "sudah dilaporkan" mengingat angkanya.** Kalau slip berubah sesudah itu, tandanya berubah menjadi "Perlu pembetulan" dan menyebut angka lama serta barunya. Tanda yang tetap hijau padahal angkanya sudah lain lebih berbahaya daripada tidak ada tanda.
- **"Bukan bukti potong pajak" ditulis di dalam PDF-nya.** Berkas dikirim ulang lewat WhatsApp tanpa penjelasan dari halaman asalnya.
- **Karyawan mengisi datanya di Slip Gaji, bukan di menu baru.** Di situlah karyawan melihat pajaknya dipotong, jadi alasan mengisinya sudah jelas.
- **Nomornya disamarkan di HP karyawan.** Cukup empat angka terakhir untuk mengenali nomor sendiri.
- **Nomor yang sudah dibulatkan Excel ditolak dengan menyebut sebabnya.** "NIK salah" membuat HRD mengetik ulang berkas yang sama. "Diubah Excel, pakai templat" menyelesaikannya.
