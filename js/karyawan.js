/* ============================================================
   HALAMAN KARYAWAN (mobile-first): beranda, absen, riwayat, jadwal,
   pengajuan, profil, ganti sandi, daftar wajah
   ============================================================ */
'use strict';
function sapaan() { var j = +jamLokal(Jam.sekarang(), Jam.zona).slice(0, 2); return j < 11 ? 'Selamat pagi' : j < 15 ? 'Selamat siang' : j < 18 ? 'Selamat sore' : 'Selamat malam'; }
function durasiTeks(menit) { menit = Math.max(0, Math.round(menit)); return Math.floor(menit / 60) + 'j ' + (menit % 60) + 'm'; }

/* ---------- BERANDA ---------- */
Router.daftar('beranda', {
  judul: 'Beranda', kerangka: 'beranda', polling: true,
  muat: function () { return [['beranda.data', {}]]; },
  render: function (ctx) {
    return ctx.data().then(function (h) {
      if (ctx.basi()) return;
      var b = h[0], me = Sesi.me, z = b.zona || Jam.zona, now = Jam.sekarang();
      var j = b.jadwal, jenis = b.berikut, tombol;
      var belumBuka = jenis === 'masuk' && j.ada && j.kerja && j.buka && now < j.buka, lewat = jenis === 'masuk' && j.ada && j.kerja && j.tPulang && now > j.tPulang;
      if (b.wajah !== 'aktif') tombol = '<button class="tombol-absen" data-aksi="daftar-wajah">' + ikon('scan-face', 'ik-b') + (b.wajah === 'minta_ulang' ? 'Menunggu izin daftar ulang' : 'Daftarkan Wajah Dulu') + '</button>';
      else if (jenis === 'selesai') tombol = '<button class="tombol-absen" disabled>' + ikon('check-circle-2', 'ik-b') + 'Absensi hari ini selesai</button>';
      else if (belumBuka) tombol = '<button class="tombol-absen" disabled>' + ikon('clock', 'ik-b') + 'Dibuka pukul ' + jamLokal(j.buka, z) + '</button>';
      else if (lewat) tombol = '<button class="tombol-absen" disabled>' + ikon('clock', 'ik-b') + 'Jadwal hari ini sudah berakhir</button>';
      else tombol = '<button class="tombol-absen ' + (jenis === 'pulang' ? 'pulang' : '') + '" data-aksi="absen">' + ikon(jenis === 'pulang' ? 'log-out' : 'camera', 'ik-b') + (jenis === 'pulang' ? 'Absen Pulang' : 'Absen Masuk') + '</button>';
      var totalMenit = b.masuk && b.pulang ? jamMenitSelisih(b.masuk.jam, b.pulang.jam) : b.masuk ? (now - new Date(b.tgl + 'T' + b.masuk.jam + ':00' + offsetZona(z)).getTime()) / 60000 : 0;
      var peringatan = '';
      if (b.perangkat === 'menunggu') peringatan += '<div class="info-kotak" style="margin-bottom:12px">' + ikon('smartphone') + '<div><b>Perangkat menunggu persetujuan HRD.</b> Anda bisa absen setelah disetujui.</div></div>';
      if (b.wajah === 'belum' || b.wajah === 'boleh_ulang') peringatan += '<div class="peringatan-kotak">' + ikon('scan-face') + '<div><b>Wajah belum terdaftar.</b> Daftarkan wajah sekali untuk mulai absen dengan verifikasi wajah.</div></div>';
      ctx.el.innerHTML = '<div class="hal-sempit">' +
        '<section class="hero-sapa"><div class="baris-antara"><div class="baris"><span class="avatar besar">' + inisial(me.nama) + '</span><div><h1 class="sapa">' + sapaan() + ', ' + esc(me.nama.split(' ')[0]) + '</h1><div class="meta">NIK ' + esc(me.nik) + (me.departemen ? ' • ' + esc(me.departemen) : '') + '</div></div></div>' +
        '<span class="lencana l-emas hanya-desktop">' + esc(me.labelPeran) + '</span></div>' +
        '<div class="jam" id="jam-beranda">' + jamLokal(now, z, true) + '<small>' + zonaSingkat(z) + '</small></div><div class="tgl">' + hariIndo(b.tgl) + ', ' + tglIndo(b.tgl, true) + ' · Jam server</div></section>' +
        '<section class="kartu kartu-isi kartu-hari">' + peringatan +
        '<div class="baris-antara" style="margin-bottom:6px"><span class="label-kecil">Jadwal kerja hari ini</span>' + lencana(b.status === 'belum' ? 'belum' : b.status, b.label + (b.kategori ? ' · ' + b.kategori : '')) + '</div>' +
        '<div class="angka-besar" style="margin-bottom:4px">' + (j.ada ? (j.kerja ? j.jam_masuk + ' – ' + j.jam_pulang + ' ' + zonaSingkat(z) : 'Hari libur') : 'Jadwal fleksibel') + '</div>' +
        '<div class="redup kecil" id="info-lokasi">' + ikon('map-pin', 'ik-k') + ' ' + esc(b.cabang ? b.cabang.nama : 'Lokasi kantor belum diatur') + (j.ada ? ' · ' + esc(j.nama) + (j.toleransi ? ' · toleransi ' + j.toleransi + ' mnt' : '') : '') + (j.libur ? ' · ' + esc(j.libur) : '') + '</div>' +
        '<div style="margin:16px 0 14px">' + tombol + '</div>' +
        '<div class="tiga-jam"><div><b>' + (b.masuk ? b.masuk.jam : '--:--') + '</b><span>Jam Masuk</span></div><div><b>' + (b.pulang ? b.pulang.jam : '--:--') + '</b><span>Jam Pulang</span></div><div><b>' + durasiTeks(totalMenit) + '</b><span>Total Jam</span></div></div>' +
        (b.masuk && b.masuk.status !== 'valid' && b.masuk.status !== b.status ? '<div style="margin-top:12px">' + lencana(b.masuk.status, b.masuk.status === 'terlambat' ? 'Terlambat ' + b.masuk.telat + ' menit' : null) + '</div>' : '') + '</section>' +
        '<div class="kisi k2" style="margin-top:16px"><section class="kartu"><div class="kartu-kepala"><h2>Bulan ini (' + BULAN[+b.tgl.slice(5, 7) - 1] + ')</h2><a href="#/riwayat" class="kecil tebal tautan-sentuh">Riwayat ' + ikon('chevron-right', 'ik-k') + '</a></div>' +
        '<div class="tiga">' + [['hadir', 'Hadir', 'var(--sukses)'], ['terlambat', 'Terlambat', 'var(--peringatan)'], ['izincuti', 'Izin / Cuti', 'var(--tautan)']].map(function (x) {
          var n = x[0] === 'izincuti' ? b.bulan.izin + b.bulan.cuti : x[0] === 'hadir' ? b.bulan.hadir + b.bulan.terlambat + b.bulan.ditandai : b.bulan[x[0]];
          return '<div class="stat-mini"><b style="color:' + x[2] + '">' + n + '</b><span>' + x[1] + '</span></div>'; }).join('') + '</div></section>' +
        '<a class="kartu kartu-klik" href="#/pengajuan" style="display:block;color:inherit"><div class="kartu-isi baris"><span class="kpi" style="padding:0"><span class="ubin u-emas" style="width:44px;height:44px;border-radius:12px">' + ikon('palmtree', 'ik-b') + '</span></span>' +
        '<div style="flex:1"><div class="label-kecil">Sisa cuti tahunan ' + esc(b.saldo.tahun) + '</div><div class="angka-besar">' + b.saldo.sisa + ' <span class="redup" style="font-size:14px;font-weight:500">dari ' + b.saldo.jatah + ' hari</span></div>' +
        '<div class="redup kecil">' + (b.menunggu ? b.menunggu + ' pengajuan menunggu persetujuan' : 'Tidak ada pengajuan menunggu') + '</div></div>' + ikon('chevron-right') + '</div></a></div>' +
        '<div class="grup-btn hanya-hp" style="margin-top:16px"><a class="btn btn-garis" href="#/jadwal">' + ikon('calendar-days') + 'Jadwal saya</a><a class="btn btn-garis" href="#/pengajuan?baru=1">' + ikon('plus') + 'Ajukan izin/cuti</a></div></div>';
      ctx.aksi({ absen: function () { Router.ke('#/absen?jenis=' + jenis); }, 'daftar-wajah': function () { if (b.wajah !== 'minta_ulang') Router.ke('#/daftar-wajah'); }, 'ke-pengajuan': function () { Router.ke('#/pengajuan'); } });
      ctx.nanti(function () {
        clearInterval(Router._jamB); Router._jamB = setInterval(function () { var e = $('#jam-beranda'); if (!e) return clearInterval(Router._jamB); e.innerHTML = jamLokal(Jam.sekarang(), z, true) + '<small>' + zonaSingkat(z) + '</small>'; }, 1000);
        // jarak ke kantor bila izin lokasi sudah diberikan (tanpa memunculkan dialog izin)
        if (b.cabang && navigator.permissions && navigator.geolocation) navigator.permissions.query({ name: 'geolocation' }).then(function (p) {
          if (p.state !== 'granted') return;
          navigator.geolocation.getCurrentPosition(function (pos) { var e = $('#info-lokasi'); if (!e) return; var d = haversine(pos.coords.latitude, pos.coords.longitude, b.cabang.lat, b.cabang.lng);
            e.insertAdjacentHTML('beforeend', ' · <b style="color:' + (d <= b.cabang.radius ? 'var(--sukses)' : 'var(--bahaya)') + '">' + angka(d, 0) + ' m dari titik pusat</b>'); }, function () { }, { maximumAge: 60000, timeout: 8000 });
        }).catch(function () { });
        // siapkan modul wajah saat idle (hemat data: lewati bila mode hemat)
        if (b.wajah === 'aktif' && jenis !== 'selesai' && !(navigator.connection && navigator.connection.saveData)) setTimeout(function () { muatSkrip('js/wajah.js').catch(function () { }); }, 2500);
      });
    });
  }
});
function jamMenitSelisih(a, b) { var x = a.split(':'), y = b.split(':'); return (+y[0] * 60 + +y[1]) - (+x[0] * 60 + +x[1]); }
function offsetZona(z) { return { 'Asia/Makassar': '+08:00', 'Asia/Jayapura': '+09:00' }[z] || '+07:00'; }

/* ---------- ABSEN (kamera layar penuh) ---------- */
Router.daftar('absen', {
  judul: 'Absensi', penuh: true,
  keluar: function () { if (this._s) this._s.tutup(true); },
  render: function (ctx) {
    var def = this, s = def._s = { aktif: true }, lap = document.createElement('div');
    lap.className = 'kamera'; lap.innerHTML = '<h1 class="sr">Absensi dengan verifikasi wajah</h1><video autoplay muted playsinline></video><div class="oval"></div>' +
      '<div class="atas"><button class="tutup" data-k="tutup" aria-label="Tutup">' + ikon('x') + '</button><span class="chip-k" id="k-gps">' + ikon('map-pin', 'ik-k') + 'Mencari GPS…</span><span class="chip-k" id="k-jam">' + ikon('clock', 'ik-k') + jamLokal(Jam.sekarang(), Jam.zona, true) + '</span></div>' +
      '<div class="bawah"><div class="kartu-instruksi"><div class="cincin"><svg viewBox="0 0 56 56"><circle class="jalur" cx="28" cy="28" r="24" fill="none" stroke-width="5"/><circle class="ring" id="k-ring" cx="28" cy="28" r="24" fill="none" stroke-width="5" stroke-linecap="round" stroke-dasharray="150.8" stroke-dashoffset="150.8" style="transition:stroke-dashoffset .3s"/></svg><span id="k-ikon">' + ikon('scan-face') + '</span></div>' +
      '<div style="flex:1;min-width:0"><div class="redup kecil tebal" id="k-langkah">Menyiapkan…</div><h2 id="k-judul">Menyiapkan kamera</h2><div class="redup kecil" id="k-sub">Mohon tunggu sebentar</div><div class="titik-langkah" id="k-titik"></div></div></div></div>';
    document.body.appendChild(lap); kunciGulir(true);
    var video = $('video', lap), oval = $('.oval', lap);
    var setInstr = function (lg, jd, sb, ik, pr) { $('#k-langkah', lap).textContent = lg; $('#k-judul', lap).textContent = jd; $('#k-sub', lap).textContent = sb; if (ik) $('#k-ikon', lap).innerHTML = ikon(ik); if (pr !== undefined) $('#k-ring', lap).style.strokeDashoffset = 150.8 * (1 - pr); };
    s.tutup = function (dariRouter) {
      if (!s.aktif) return; s.aktif = false; clearInterval(s.jam); clearTimeout(s.loopT); if (window.Wajah) Wajah.kameraHenti(); if (window.GPS) GPS.henti();
      lap.remove(); $$('.layar-hasil').forEach(function (x) { x.remove(); }); kunciGulir(false); window.removeEventListener('online', s.online);
      if (!dariRouter) Router.ke('#/' + (Router.sebelumnya && Router.sebelumnya !== 'absen' ? Router.sebelumnya : 'beranda'));
    };
    lap.addEventListener('click', function (e) { if (e.target.closest('[data-k=tutup]')) s.tutup(); });
    s.jam = setInterval(function () { var e = $('#k-jam', lap); if (e) e.innerHTML = ikon('clock', 'ik-k') + jamLokal(Jam.sekarang(), Jam.zona, true); }, 1000);
    var hasilLayar = function (o) {
      var l = document.createElement('div'); l.className = 'layar-hasil';
      l.innerHTML = '<div class="lingkar ' + o.warna + '">' + ikon(o.ikon) + '</div><h2>' + esc(o.judul) + '</h2><p>' + esc(o.pesan) + '</p>' + (o.ringkas ? '<div class="kartu kartu-isi ringkas">' + o.ringkas + '</div>' : '<div style="height:20px"></div>') +
        '<div class="aksi">' + o.tombol + '</div>';
      document.body.appendChild(l);
      l.addEventListener('click', function (e) {
        var t = e.target.closest('[data-h]'); if (!t) return;
        if (t.dataset.h === 'beranda') { l.remove(); s.tutup(true); Router.ke('#/beranda'); }
        if (t.dataset.h === 'ulang') { l.remove(); s.tutup(true); Router.tampilkan(); }
        if (t.dataset.h === 'manual') manual(l);
        if (t.dataset.h === 'wajah') { l.remove(); s.tutup(true); Router.ke('#/daftar-wajah'); }
        if (t.dataset.h === 'profil') { l.remove(); s.tutup(true); Router.ke('#/profil'); }
      });
      if (window.Wajah) Wajah.kameraHenti(); if (window.GPS && GPS.henti) GPS.henti();
    };
    var kirimManualUI = '<button class="btn btn-garis btn-besar" data-h="manual">' + ikon('hand') + 'Minta Verifikasi Manual</button>';
    var galatLayar = function (e) {
      var k = e.kode || e.code, peta = {
        IZIN_KAMERA: ['camera-off', 'Izin kamera ditolak', 'Buka pengaturan peramban → Izin situs → Kamera → Izinkan, lalu coba lagi.'],
        IZIN_GPS: ['map-pin-off', 'Izin lokasi ditolak', 'Absensi wajib memakai GPS. Aktifkan lokasi dan izinkan akses lokasi untuk aplikasi ini.'],
        PERANGKAT_MENUNGGU: ['smartphone', 'Perangkat menunggu persetujuan', e.message], PERANGKAT_DIBLOKIR: ['ban', 'Perangkat diblokir', e.message],
        BELUM_DAFTAR_WAJAH: ['scan-face', 'Wajah belum terdaftar', e.message], JARINGAN: ['wifi-off', 'Tidak ada koneksi', e.message]
      }[k] || ['alert-circle', 'Absensi belum dapat diproses', e.message];
      hasilLayar({ warna: 'u-merah', ikon: peta[0], judul: peta[1], pesan: peta[2] || pesanGalat(e),
        tombol: (k === 'BELUM_DAFTAR_WAJAH' ? '<button class="btn btn-emas btn-besar" data-h="wajah">Daftarkan wajah</button>' : '<button class="btn btn-primer btn-besar" data-h="ulang">' + ikon('rotate-ccw') + 'Coba Lagi</button>') +
          (k === 'MODEL' || k === 'KAMERA' ? kirimManualUI : '') + '<button class="btn btn-hantu" data-h="beranda">Ke Beranda</button>' });
    };
    // langkah 0: status hari ini
    Q('beranda.data').then(function (b) {
      if (!s.aktif) return;
      if (b.wajah !== 'aktif') throw Object.assign(new Error('Daftarkan wajah Anda terlebih dahulu sebelum absen.'), { kode: 'BELUM_DAFTAR_WAJAH' });
      s.jenis = ctx.q.jenis === 'pulang' || b.berikut === 'pulang' ? 'pulang' : 'masuk';
      if (b.berikut === 'selesai') { hasilLayar({ warna: 'u-hijau', ikon: 'check-circle-2', judul: 'Absensi hari ini selesai', pesan: 'Anda sudah absen masuk dan pulang hari ini.', tombol: '<button class="btn btn-primer btn-besar" data-h="beranda">Ke Beranda</button>' }); return; }
      setInstr(s.jenis === 'masuk' ? 'ABSEN MASUK' : 'ABSEN PULANG', 'Menyiapkan kamera', 'Izinkan akses kamera dan lokasi bila diminta', 'camera', .05);
      // GPS, Wajah, dan Liveness ada di js/wajah.js yang dimuat malas: jangan dipakai sebelum berkas itu siap
      // (tombol Absen bisa diketuk segera, atau halaman dibuka lewat pintasan "Absen sekarang").
      var gagalModel = function (e) { throw Object.assign(e, { kode: 'MODEL' }); };
      var modul = muatSkrip('js/wajah.js').then(function () { if (s.aktif) GPS.mulai(function (g, err) { if (!s.aktif) return; perbaruiGps(g, err); }); }, gagalModel);
      return Promise.all([
        API.panggil('absen.mulai', {}, { diam: true }),
        modul.then(function () { return Wajah.siapkan(function (t, p) { if (s.aktif && !s.kamSiap) setInstr('PERSIAPAN', 'Memuat pengenal wajah', t, 'loader', p / 100 * .6); }).catch(gagalModel); }),
        modul.then(function () { if (s.aktif) return Wajah.kameraMulai(video); })
      ]).then(function (r) {
        if (!s.aktif) return;
        s.mulai = r[0]; s.mulaiTs = Date.now(); s.kamSiap = true; s.live = new Liveness(s.mulai.tantangan); s.fase = 'posisi'; s.pas = 0;
        s.cabang = s.mulai.cabang; perbaruiGps(GPS.terbaik());
        $('#k-titik', lap).innerHTML = s.mulai.tantangan.map(function () { return '<i></i>'; }).join('');
        setInstr('Langkah 1 dari ' + (s.mulai.tantangan.length + 1), 'Posisikan wajah di oval', 'Pastikan wajah terlihat jelas, tanpa masker', 'scan-face', 0);
        loop();
      });
    }).catch(function (e) { if (s.aktif) { lap.style.display = 'none'; galatLayar(e); } });

    function perbaruiGps(g, err) {
      var chip = $('#k-gps', lap); if (!chip) return;
      if (err && !g) { chip.className = 'chip-k bad'; chip.innerHTML = ikon('map-pin-off', 'ik-k') + err.pesan; if (err.kode === 'IZIN_GPS' && s.aktif) { s.galatGps = err; } return; }
      if (!g) return;
      var teks = 'GPS • akurasi ' + Math.round(g.akurasi) + ' m', kls = 'ok';
      if (s.cabang && s.cabang.length) {
        var d = s.cabang.map(function (c) { return { c: c, d: haversine(g.lat, g.lng, c.lat, c.lng) }; }).sort(function (a, b) { return a.d - b.d; })[0];
        teks += ' • ' + angka(d.d, 0) + ' m dari kantor'; if (d.d > d.c.radius) kls = 'bad'; s.jarakInfo = d;
      }
      if (s.mulai && g.akurasi > s.mulai.akurasiMaks) kls = 'warn';
      chip.className = 'chip-k ' + kls; chip.innerHTML = ikon('map-pin', 'ik-k') + teks;
    }
    function langkahUI() {
      var t = s.mulai.tantangan, i = s.live.i, inst = INSTRUKSI[t[i]] || INSTRUKSI.depan;
      $$('#k-titik i', lap).forEach(function (el, x) { el.className = x < i ? 'ok' : x === i ? 'kini' : ''; });
      setInstr('Langkah ' + (i + 2) + ' dari ' + (t.length + 1), inst.judul, inst.sub, inst.ikon, (i) / t.length);
    }
    function loop() {
      if (!s.aktif || s.fase === 'kirim') return;
      Wajah.analisis(video).then(function (o) {
        if (!s.aktif) return;
        var pas = o.n === 1 && o.tengah && o.ukuran > .2;
        oval.className = 'oval' + (pas ? ' pas' : o.n > 1 ? ' salah' : '');
        if (s.galatGps) { s.fase = 'kirim'; lap.style.display = 'none'; galatLayar({ kode: 'IZIN_GPS', message: s.galatGps.pesan }); return; }
        if (o.n > 1) setInstr('PERHATIAN', 'Lebih dari satu wajah', 'Pastikan hanya Anda yang terlihat di kamera', 'users');
        else if (o.n === 1 && o.cerah < 45) $('#k-sub', lap).textContent = 'Pencahayaan kurang. Cari tempat yang lebih terang.';
        if (s.fase === 'posisi') { s.pas = pas ? s.pas + 1 : 0; if (s.pas >= 3) { s.fase = 'tantangan'; s.live = new Liveness(s.mulai.tantangan); langkahUI(); } }
        else if (s.fase === 'tantangan' && o.n === 1) {
          var r = s.live.proses(o);
          if (r.berubah) { if (navigator.vibrate) navigator.vibrate(30); if (!r.selesai) langkahUI(); }
          if (r.selesai) { s.fase = 'akhir'; $$('#k-titik i', lap).forEach(function (el) { el.className = 'ok'; }); setInstr('Langkah terakhir', 'Hadap ke depan', 'Diam sejenak untuk pengambilan foto', 'scan-face', 1); }
          if (r.gagalWaktu) { s.live = new Liveness(s.mulai.tantangan); langkahUI(); $('#k-sub', lap).textContent = 'Waktu habis. Ulangi: ' + INSTRUKSI[r.kini].sub.charAt(0).toLowerCase() + INSTRUKSI[r.kini].sub.slice(1); }
        } else if (s.fase === 'akhir' && pas && Math.abs(o.yaw) < .1) { ambilDanKirim(); return; }
        s.loopT = setTimeout(loop, 40);
      }).catch(function () { s.loopT = setTimeout(loop, 300); });
    }
    function ambilDanKirim() {
      s.fase = 'kirim'; setInstr('MEMPROSES', 'Memverifikasi wajah…', 'Mengambil data wajah dan foto bukti', 'loader', 1);
      Wajah.deskriptor(video).then(function (desc) {
        if (!s.aktif) return;
        if (!desc) { s.fase = 'akhir'; setInstr('ULANGI', 'Wajah kurang jelas', 'Hadap ke depan dan diam sejenak', 'scan-face'); s.loopT = setTimeout(loop, 200); return; }
        s.payload = { nonce: s.mulai.nonce, jenis: s.jenis, descriptor: desc, liveness: s.live.hasil(), foto: Wajah.foto(video, 480, .72), waktu_klien: Date.now(), device: Perangkat.info(), clientId: uid(16) };
        s.fotoLokal = s.payload.foto; s.reqId = uid(14);
        tungguGps();
      });
    }
    function tungguGps() {
      if (!s.aktif) return;
      var g = GPS.terbaik(), maks = s.mulai.akurasiMaks;
      if (g && g.akurasi <= maks) return kirim(g);
      s.tungguMulai = s.tungguMulai || Date.now();
      var lama = Date.now() - s.tungguMulai;
      setInstr('LOKASI', g ? 'Menunggu sinyal GPS lebih akurat' : 'Mencari lokasi GPS', g ? 'Akurasi saat ini ' + Math.round(g.akurasi) + ' m (maks. ' + maks + ' m). Pindah ke area terbuka.' : 'Pastikan GPS/lokasi aktif', 'map-pin', 1);
      if (lama > 25000 && g) return kirim(g);
      if (lama > 45000) { lap.style.display = 'none'; return galatLayar({ code: 'GPS_LEMAH', message: 'Lokasi GPS tidak didapat. Aktifkan GPS dan pindah ke area terbuka, lalu coba lagi.' }); }
      setTimeout(tungguGps, 1000);
    }
    function kirim(g) {
      s.payload.gps = { lat: g.lat, lng: g.lng, akurasi: g.akurasi, ts: g.ts, alt: g.alt, speed: g.speed };
      setInstr('MENGIRIM', 'Memverifikasi wajah dan lokasi…', 'Server memeriksa wajah, lokasi, dan waktu', 'loader', 1);
      API.panggil('absen.kirim', s.payload, { reqId: s.reqId, diam: true }).then(function (h) { tampilHasil(h); }, function (e) {
        if (e.code === 'JARINGAN' && Date.now() - s.mulaiTs < 270000) {              // tahan & kirim ulang otomatis (reqId sama, idempoten)
          setInstr('TERPUTUS', 'Tidak ada koneksi', 'Absensi akan dikirim otomatis saat koneksi kembali…', 'wifi-off', 1);
          s.online = function () { if (s.aktif) kirim(g); }; window.addEventListener('online', s.online, { once: true });
          setTimeout(function () { if (s.aktif && s.fase === 'kirim' && navigator.onLine) kirim(g); }, 6000); return;
        }
        lap.style.display = 'none'; galatLayar(e);
      });
    }
    function tampilHasil(h) {
      if (!s.aktif) return; lap.style.display = 'none';
      Data.setelahTulis(); if (navigator.vibrate) navigator.vibrate(h.status === 'ditolak' ? [80, 60, 80] : 60);
      var cfg = { valid: ['u-hijau', 'check', h.jenis === 'pulang' ? 'Absen pulang berhasil' : 'Absen masuk berhasil'], terlambat: ['u-kuning', 'clock', 'Absen masuk tercatat'], pulang_cepat: ['u-biru', 'log-out', 'Absen pulang tercatat'],
        ditandai: ['u-oranye', 'shield-alert', 'Absensi perlu ditinjau HRD'], ditolak: ['u-merah', 'x', 'Absensi ditolak'] }[h.status];
      var ringkas = h.status === 'ditolak' ? '' : '<div class="baris" style="margin-bottom:8px"><img class="foto-hasil" src="' + s.fotoLokal + '" width="84" height="84" alt="Foto bukti absensi"><div><b style="font-size:24px" class="num">' + esc(h.waktu) + '</b><div class="redup kecil">' + tglIndo(h.tgl, true) + '</div></div></div>' +
        '<div class="baris-antara"><span class="redup">Lokasi</span><b>' + angka(h.jarak, 0) + ' m dari ' + esc(h.cabang) + '</b></div><div class="baris-antara"><span class="redup">Skor wajah</span><b>' + h.skor_wajah + '%</b></div>' +
        '<div class="baris-antara"><span class="redup">Status</span>' + lencana(h.status, h.status === 'terlambat' ? 'Terlambat ' + h.telat + ' menit' : null) + '</div>' +
        (h.risiko && h.risiko.length ? '<div class="baris-antara" style="align-items:flex-start"><span class="redup">Catatan</span><span class="kecil" style="text-align:right">' + h.risiko.map(esc).join('<br>') + '</span></div>' : '');
      hasilLayar({ warna: cfg[0], ikon: cfg[1], judul: cfg[2], pesan: h.pesan, ringkas: ringkas,
        tombol: h.status === 'ditolak' ? '<button class="btn btn-primer btn-besar" data-h="ulang">' + ikon('rotate-ccw') + 'Coba Lagi</button>' + kirimManualUI + '<button class="btn btn-hantu" data-h="beranda">Ke Beranda</button>'
          : '<button class="btn btn-primer btn-besar" data-h="beranda">Ke Beranda</button>' });
    }
    function manual(layar) {
      var m = Modal.buka({ judul: 'Minta verifikasi manual', isi: '<p class="redup" style="margin-bottom:14px">Absensi Anda akan ditandai dan ditinjau HRD. Gunakan bila verifikasi wajah gagal berulang. Foto terakhir dan lokasi Anda ikut dikirim.</p>' +
        (s.fotoLokal ? '<img src="' + s.fotoLokal + '" width="120" height="160" style="width:120px;height:auto;border-radius:12px;margin-bottom:12px" alt="Foto wajah terakhir">' : '<div class="dropzone" data-aksi="foto" style="margin-bottom:12px">' + ikon('camera') + '<div>Ambil foto wajah</div><input type="file" accept="image/*" capture="user" hidden></div>') +
        '<div class="bidang"><label class="wajib">Alasan</label><textarea class="textarea" id="m-alasan" placeholder="mis. wajah tidak terbaca karena luka di wajah / kacamata baru"></textarea></div>',
        kaki: '<button class="btn btn-garis" data-tutup>Batal</button><button class="btn btn-primer" data-aksi="kirim">Kirim permintaan</button>',
        aksi: {
          foto: function (el) { var inp = el.querySelector('input'); inp.onchange = function () { var f = inp.files[0]; if (!f) return; kecilkanGambar(f, 640).then(function (u) { s.fotoLokal = u; el.innerHTML = '<img src="' + u + '" width="120" height="160" style="width:120px;height:auto;border-radius:12px;margin:auto" alt="Foto wajah yang diambil">'; }); }; inp.click(); },
          kirim: function (b, e, api) {
            var al = $('#m-alasan', api.el).value.trim(); if (al.length < 5) { $('#m-alasan', api.el).classList.add('salah'); return Toast.galat('Tuliskan alasan minimal 5 karakter.'); }
            if (!s.fotoLokal) return Toast.galat('Foto wajib dilampirkan.');
            var g = GPS.terbaik();
            sibuk(b, T('absen.verifikasiManual', { jenis: s.jenis || 'masuk', alasan: al, foto: s.fotoLokal, gps: g ? { lat: g.lat, lng: g.lng, akurasi: g.akurasi } : {}, device: Perangkat.info(), clientId: uid(16) })).then(function (h) {
              api.tutup(); if (layar) layar.remove(); tampilHasil({ status: 'ditandai', pesan: h.pesan, waktu: h.waktu, tgl: tglLokal(Jam.sekarang(), Jam.zona), jarak: s.jarakInfo ? s.jarakInfo.d : 0, cabang: s.jarakInfo ? s.jarakInfo.c.nama : '-', skor_wajah: '-', jenis: s.jenis });
            }, function (er) { Toast.galat(pesanGalat(er)); });
          }
        } });
    }
  }
});
function kecilkanGambar(file, lebar) {
  return new Promise(function (ok, gagal) {
    var img = new Image(), r = new FileReader();
    r.onload = function () { img.onload = function () { var w = Math.min(lebar, img.width), h = Math.round(img.height * w / img.width), c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(img, 0, 0, w, h); ok(c.toDataURL('image/jpeg', .75)); }; img.onerror = gagal; img.src = r.result; };
    r.onerror = gagal; r.readAsDataURL(file);
  });
}

/* ---------- DAFTAR WAJAH (consent + 3 sudut) ---------- */
Router.daftar('daftar-wajah', {
  judul: 'Pendaftaran Wajah', kerangka: 'kartu',
  keluar: function () { if (this._s) this._s.tutup(true); },
  render: function (ctx) {
    var def = this;
    return Q('profil.data').then(function (p) {
      if (ctx.basi()) return;
      var w = p.wajah.status;
      if (w === 'aktif' || w === 'minta_ulang') {
        ctx.el.innerHTML = '<div class="hal-sempit"><div class="kartu">' + kosong('scan-face', w === 'aktif' ? 'Wajah sudah terdaftar' : 'Menunggu izin HRD', w === 'aktif' ? 'Untuk mendaftar ulang, ajukan permintaan dari halaman Profil.' : 'Permintaan daftar ulang Anda sedang menunggu persetujuan HRD.', '<a class="btn btn-primer" href="#/profil">Ke Profil</a>') + '</div></div>';
        return;
      }
      ctx.el.innerHTML = '<div class="hal-sempit" style="max-width:620px"><div class="kartu"><div class="kartu-isi">' +
        '<div class="baris" style="margin-bottom:14px"><span class="kpi" style="padding:0"><span class="ubin u-navy" style="width:48px;height:48px;border-radius:14px">' + ikon('shield-check', 'ik-b') + '</span></span><div><div class="label-kecil">Langkah 1 dari 2</div><h1 class="judul-sedang">Persetujuan data biometrik</h1></div></div>' +
        '<p class="redup">Sesuai UU Pelindungan Data Pribadi No. 27 Tahun 2022, kami meminta persetujuan Anda sebelum memproses data wajah.</p>' +
        '<ul style="padding-left:18px;margin:14px 0;line-height:1.8">' +
        '<li><b>Tujuan:</b> memastikan absensi dilakukan oleh Anda sendiri (mencegah titip absen).</li>' +
        '<li><b>Yang disimpan:</b> kode numerik wajah (deskriptor) yang <b>dienkripsi</b>, serta satu foto referensi untuk peninjauan HRD.</li>' +
        '<li><b>Foto absensi</b> disimpan sebagai bukti di folder privat perusahaan dan dihapus otomatis sesuai masa retensi.</li>' +
        '<li><b>Akses:</b> hanya HRD/atasan yang berwenang. Pendaftaran, penghapusan, dan setiap keputusan atas absensi Anda tercatat di audit log.</li>' +
        '<li><b>Hak Anda:</b> boleh menolak, atau menarik persetujuan dan meminta data wajah dihapus kapan saja lewat HRD. Tanpa data wajah, absen dilakukan dengan scan QR oleh petugas.</li></ul>' +
        '<label class="centang" style="margin:18px 0"><input type="checkbox" id="w-setuju"><span>Saya telah membaca dan <b>menyetujui</b> pemrosesan data biometrik wajah saya untuk keperluan absensi.</span></label>' +
        '<button class="btn btn-emas btn-besar btn-blok" id="w-lanjut" disabled>' + ikon('scan-face') + 'Lanjutkan ke pemindaian wajah</button></div></div></div>';
      var cb = $('#w-setuju', ctx.el), btn = $('#w-lanjut', ctx.el);
      cb.onchange = function () { btn.disabled = !cb.checked; };
      btn.onclick = function () { pindai(); };
    });
    function pindai() {
      var s = def._s = { aktif: true }, sampel = [], fotoRef = '', urutan = ['depan', 'kiri', 'kanan'], i = 0, stabil = 0;
      var lap = document.createElement('div'); lap.className = 'kamera';
      lap.innerHTML = '<video autoplay muted playsinline></video><div class="oval"></div><div class="atas"><button class="tutup" data-k="tutup" aria-label="Tutup">' + ikon('x') + '</button><span class="chip-k">' + ikon('scan-face', 'ik-k') + 'Pendaftaran wajah</span></div>' +
        '<div class="bawah"><div class="kartu-instruksi"><div class="cincin"><svg viewBox="0 0 56 56"><circle class="jalur" cx="28" cy="28" r="24" fill="none" stroke-width="5"/><circle class="ring" id="w-ring" cx="28" cy="28" r="24" fill="none" stroke-width="5" stroke-linecap="round" stroke-dasharray="150.8" stroke-dashoffset="150.8" style="transition:stroke-dashoffset .3s"/></svg><span id="w-ikon">' + ikon('loader') + '</span></div>' +
        '<div style="flex:1"><div class="redup kecil tebal" id="w-lg">Langkah 2 dari 2</div><h2 id="w-jd">Memuat pengenal wajah…</h2><div class="redup kecil" id="w-sb">Mohon tunggu</div><div class="titik-langkah"><i></i><i></i><i></i></div></div></div></div>';
      document.body.appendChild(lap); kunciGulir(true);
      var video = $('video', lap), oval = $('.oval', lap);
      s.tutup = function (dariRouter) { if (!s.aktif) return; s.aktif = false; clearTimeout(s.t); if (window.Wajah) Wajah.kameraHenti(); lap.remove(); kunciGulir(false); if (!dariRouter) Router.tampilkan(); };
      lap.addEventListener('click', function (e) { if (e.target.closest('[data-k=tutup]')) s.tutup(); });
      var set = function (jd, sb, ik, pr) { $('#w-jd', lap).textContent = jd; $('#w-sb', lap).textContent = sb; if (ik) $('#w-ikon', lap).innerHTML = ikon(ik); if (pr !== undefined) $('#w-ring', lap).style.strokeDashoffset = 150.8 * (1 - pr); $$('.titik-langkah i', lap).forEach(function (el, x) { el.className = x < i ? 'ok' : x === i ? 'kini' : ''; }); };
      muatSkrip('js/wajah.js').then(function () { return Wajah.siapkan(function (t, p) { set('Memuat pengenal wajah', t, 'loader', p / 100 * .3); }); }).then(function () { return Wajah.kameraMulai(video); }).then(function () {
        set(INSTRUKSI.depan.judul, INSTRUKSI.depan.sub, 'scan-face', 0); loop();
      }).catch(function (e) { lap.remove(); kunciGulir(false); Toast.galat(pesanGalat(e)); s.aktif = false; });
      function cocokPose(o) { var u = urutan[i]; return u === 'depan' ? Math.abs(o.yaw) < .08 : u === 'kiri' ? o.yaw > .12 && o.yaw < .4 : o.yaw < -.12 && o.yaw > -.4; }
      function loop() {
        if (!s.aktif) return;
        Wajah.analisis(video).then(function (o) {
          if (!s.aktif) return;
          var pas = o.n === 1 && o.tengah && o.ukuran > .2; oval.className = 'oval' + (pas ? ' pas' : o.n > 1 ? ' salah' : '');
          if (o.n === 1 && o.cerah < 45) $('#w-sb', lap).textContent = 'Pencahayaan kurang. Cari tempat yang lebih terang.';
          stabil = pas && cocokPose(o) ? stabil + 1 : 0;
          if (stabil >= 3) {
            stabil = 0;
            return Wajah.deskriptor(video).then(function (d) {
              if (!d || !s.aktif) { s.t = setTimeout(loop, 100); return; }
              sampel.push(d); if (urutan[i] === 'depan') fotoRef = Wajah.foto(video, 360, .75);
              if (navigator.vibrate) navigator.vibrate(40); i++;
              if (i >= urutan.length) return simpan();
              var ins = { kiri: ['Tengok sedikit ke kiri', 'Putar kepala perlahan ke kiri Anda, lalu tahan'], kanan: ['Tengok sedikit ke kanan', 'Putar kepala perlahan ke kanan Anda, lalu tahan'] }[urutan[i]];
              set(ins[0], ins[1], urutan[i] === 'kiri' ? 'arrow-left' : 'arrow-right', i / 3); s.t = setTimeout(loop, 250);
            });
          }
          s.t = setTimeout(loop, 40);
        }).catch(function () { s.t = setTimeout(loop, 300); });
      }
      function simpan() {
        set('Menyimpan…', 'Data wajah dienkripsi sebelum disimpan', 'loader', 1);
        T('wajah.daftar', { consent: true, descriptors: sampel, foto: fotoRef, versi: Wajah.VERSI }).then(function () {
          s.tutup(true); Wajah.kameraHenti();
          var l = document.createElement('div'); l.className = 'layar-hasil';
          l.innerHTML = '<div class="lingkar u-hijau">' + ikon('check') + '</div><h2>Wajah berhasil didaftarkan</h2><p>Sekarang Anda bisa absen dengan verifikasi wajah.</p><div style="height:20px"></div><div class="aksi"><button class="btn btn-emas btn-besar">' + ikon('camera') + 'Absen sekarang</button><button class="btn btn-hantu" data-b>Ke Beranda</button></div>';
          document.body.appendChild(l);
          l.querySelector('.btn-emas').onclick = function () { l.remove(); Router.ke('#/absen'); };
          l.querySelector('[data-b]').onclick = function () { l.remove(); Router.ke('#/beranda'); };
        }, function (e) { s.tutup(true); Toast.galat(pesanGalat(e)); });
      }
    }
  }
});

/* ---------- RIWAYAT ---------- */
Router.daftar('riwayat', {
  judul: 'Riwayat Absensi', kerangka: 'kartu',
  muat: function (q) { return [['absen.riwayat', { bulan: q.bulan || tglLokal(Jam.sekarang(), Jam.zona).slice(0, 7) }]]; },
  render: function (ctx) {
    var bulanKini = tglLokal(Jam.sekarang(), Jam.zona).slice(0, 7), pilih = ctx.q.bulan || bulanKini, daftarBulan = [];
    for (var i = 0; i < 6; i++) { var d = new Date(bulanKini + '-15T00:00:00Z'); d.setUTCMonth(d.getUTCMonth() - i); daftarBulan.push(d.toISOString().slice(0, 7)); }
    return ctx.data().then(function (h) {
      if (ctx.basi()) return;
      var r = h[0], hit = r.hit;
      ctx.el.innerHTML = '<div class="hal-sempit"><div class="kepala-hal"><div><h1>Riwayat Absensi</h1><p>' + bulanIndo(r.bulan) + '</p></div></div>' +
        '<div class="baris-chip" style="margin-bottom:16px">' + daftarBulan.map(function (b) { return '<a class="chip ' + (b === pilih ? 'aktif' : '') + '" href="#/riwayat?bulan=' + b + '">' + BLN[+b.slice(5, 7) - 1] + ' ' + b.slice(0, 4) + '</a>'; }).join('') + '</div>' +
        '<div class="kisi k4" style="margin-bottom:16px">' + [['Hadir', hit.hadir + hit.terlambat + hit.ditandai, 'u-hijau', 'check'], ['Terlambat', hit.terlambat, 'u-kuning', 'clock'], ['Izin / Cuti', hit.izin + hit.cuti, 'u-biru', 'file-text'], ['Alpa', hit.alpa, 'u-merah', 'x']].map(function (x) {
          return '<div class="kartu kpi"><div class="atas">' + x[0] + '<span class="ubin ' + x[2] + '">' + ikon(x[3]) + '</span></div><div class="nilai">' + x[1] + '</div></div>'; }).join('') + '</div>' +
        (hit.telat_menit ? '<div class="info-kotak" style="margin-bottom:16px">' + ikon('clock') + '<div>Total keterlambatan bulan ini <b>' + hit.telat_menit + ' menit</b>.</div></div>' : '') +
        '<div class="kartu"><div class="daftar" id="daftar-riw">' + (r.hari.length ? r.hari.map(function (x) {
          return '<div class="riw-item"><button type="button" class="baris-klik" data-aksi="buka" data-tgl="' + x.tgl + '" aria-expanded="false"><span style="width:44px;text-align:center;flex:none"><b style="font-size:18px;display:block" class="num">' + (+x.tgl.slice(8)) + '</b><small class="redup-2">' + hariIndo(x.tgl).slice(0, 3) + '</small></span>' +
            '<span class="isi"><b class="num">' + (x.masuk ? x.masuk.jam : '--:--') + ' → ' + (x.pulang ? x.pulang.jam : '--:--') + '</b><small>' + esc(x.jadwal ? 'Jadwal ' + x.jadwal : x.ket || '') + (x.ditolak ? ' · ' + x.ditolak + ' percobaan ditolak' : '') + '</small></span>' +
            lencana(x.kode, x.label + (x.kategori ? ' · ' + x.kategori : '') + (x.masuk && x.masuk.telat ? ' ' + x.masuk.telat + 'm' : '')) + '</button><div class="detail-riw" hidden></div></div>';
        }).join('') : kosong('calendar', 'Belum ada riwayat', 'Belum ada catatan absensi pada bulan ini.')) + '</div></div></div>';
      ctx.aksi({ buka: function (el) {
        var det = el.parentElement.querySelector('.detail-riw'), x = r.hari.filter(function (z) { return z.tgl === el.dataset.tgl; })[0]; if (!x) return;
        if (!det.hidden) { det.hidden = true; el.setAttribute('aria-expanded', 'false'); return; } det.hidden = false; el.setAttribute('aria-expanded', 'true');
        var blok = function (rk, label) { return rk ? '<div style="flex:1"><div class="foto-banding" style="grid-template-columns:1fr"><figure><div class="bingkai" style="aspect-ratio:1" data-foto="' + rk.id + '">' + (rk.foto ? ikon('image') : ikon('image-off')) + '</div><figcaption>' + label + ' ' + rk.jam + '</figcaption></figure></div>' +
          '<div class="kecil redup" style="text-align:center">' + (rk.jarak !== null ? angka(rk.jarak, 0) + ' m' : '') + (rk.skor !== null ? ' · wajah ' + rk.skor + '%' : '') + (rk.metode && rk.metode !== 'WAJAH' ? ' · ' + (rk.metode === 'KOREKSI' ? 'hasil koreksi' : rk.metode) : '') + '</div></div>' : ''; };
        det.innerHTML = '<div class="baris" style="align-items:flex-start;padding-left:56px">' + blok(x.masuk, 'Masuk') + blok(x.pulang, 'Pulang') + (!x.masuk && !x.pulang ? '<span class="redup kecil">Tidak ada rekaman absen.</span>' : '') + '</div>' +
          (r.koreksiDari && x.tgl >= r.koreksiDari && x.kode !== 'izin' && x.kode !== 'cuti' ? '<div style="padding:10px 0 0 56px"><a class="btn btn-kecil btn-garis" href="#/pengajuan?baru=koreksi&tgl=' + x.tgl + '">' + ikon('history') + 'Ajukan koreksi absen</a></div>' : '');
        $$('[data-foto]', det).forEach(function (f) { var rk = x.masuk && x.masuk.id === f.dataset.foto ? x.masuk : x.pulang; if (!rk || !rk.foto) return; Foto.ambil({ id: rk.id, tgl: x.tgl }).then(function (u) { if (u) f.innerHTML = '<img src="' + u + '" width="300" height="300" alt="Foto bukti absensi">'; }).catch(function () { }); });
      } });
    });
  }
});

/* ---------- JADWAL SAYA ---------- */
Router.daftar('jadwal', {
  judul: 'Jadwal Saya', kerangka: 'kartu',
  muat: function () { return [['jadwal.saya', { hari: 28 }]]; },
  render: function (ctx) {
    return ctx.data().then(function (h) {
      if (ctx.basi()) return;
      var r = h[0], hariIni = tglLokal(Jam.sekarang(), Jam.zona), s = r.shift;
      var awal = r.hari[0] ? r.hari[0].tgl : hariIni, geser = (new Date(awal + 'T12:00:00Z').getUTCDay() + 6) % 7;
      ctx.el.innerHTML = '<div class="hal-sempit"><div class="kepala-hal"><div><h1>Jadwal Saya</h1><p>' + esc(r.cabang) + '</p></div></div>' +
        '<div class="kisi k-1-2"><section class="kartu kartu-isi"><div class="label-kecil">Shift Anda</div>' + (s ? '<h2 class="judul-sedang" style="margin:6px 0 2px">' + esc(s.nama) + '</h2>' + (r.rotasi && r.rotasi.length ? '<p class="redup kecil" style="margin:0 0 6px">Bergilir tiap minggu: ' + r.rotasi.map(esc).join(' → ') + '</p>' : '') + '<div class="num" style="font-size:28px;font-weight:700">' + s.jam_masuk + ' – ' + s.jam_pulang + '</div>' +
        '<div class="redup kecil" style="margin:6px 0 14px">Toleransi keterlambatan ' + s.toleransi + ' menit</div><div class="hari-pilih">' + ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map(function (d, i) { return '<label><input type="checkbox" disabled ' + (s.hari_kerja.indexOf(i + 1) > -1 ? 'checked' : '') + '><span>' + d + '</span></label>'; }).join('') + '</div>'
          : '<h2 class="judul-sedang" style="margin-top:6px">Fleksibel</h2><p class="redup">Belum ada shift tetap. Hubungi HRD bila perlu.</p>') + '</section>' +
        '<section class="kartu kartu-isi"><div class="baris-antara" style="margin-bottom:12px"><h2>4 minggu ke depan</h2>' + legenda([['Hari kerja', 'var(--garis)'], ['Libur', 'var(--bahaya)'], ['Cuti/Izin', 'var(--tautan)']]) + '</div>' +
        '<div class="kalender">' + ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map(function (d) { return '<div class="h">' + d + '</div>'; }).join('') + '<div></div>'.repeat(geser) +
        r.hari.map(function (x) { return '<div class="t ' + (x.cuti ? 'cuti' : !x.kerja ? 'libur' : '') + (x.tgl === hariIni ? ' hari-ini' : '') + '" title="' + esc(tglIndo(x.tgl) + ' · ' + (x.cuti || x.libur || (x.kerja ? (x.shift ? x.shift + ' ' : '') + x.jam : 'Libur'))) + '">' + (+x.tgl.slice(8)) + '<small>' + (x.cuti ? 'Cuti' : x.libur ? 'Libur' : x.kerja ? x.jam.slice(0, 5) : '') + '</small></div>'; }).join('') + '</div></section></div>' +
        '<div class="kartu" style="margin-top:16px"><div class="kartu-kepala"><h2>Hari libur & cuti mendatang</h2></div><div class="daftar">' + (r.hari.filter(function (x) { return x.libur || x.cuti; }).map(function (x) {
          return '<div><span class="avatar ' + (x.cuti ? '' : 'emas') + '">' + ikon(x.cuti ? 'palmtree' : 'calendar-x', 'ik-k') + '</span><div class="isi"><b>' + esc(x.cuti || x.libur) + '</b><small>' + hariIndo(x.tgl) + ', ' + tglIndo(x.tgl, true) + '</small></div></div>'; }).join('') || '<div class="redup">Tidak ada dalam 4 minggu ke depan.</div>') + '</div></div></div>';
    });
  }
});

/* ---------- PENGAJUAN ---------- */
/* sebutan pengajuan yang dipakai halaman karyawan & persetujuan */
function judulPengajuan(x) { return x.jenis === 'lembur' ? 'Lembur' : x.jenis === 'koreksi' ? 'Koreksi absen' : (x.jenis === 'izin' ? 'Izin ' : 'Cuti ') + String(x.kategori).toLowerCase(); }
function durasiPengajuan(x) { return x.jenis === 'lembur' ? angka(x.durasi) + ' jam' : x.jenis === 'koreksi' ? x.kategori : x.durasi + ' ' + (x.satuan || 'hari kerja'); }
function ikonPengajuan(j) { return { izin: 'file-text', cuti: 'palmtree', lembur: 'timer', koreksi: 'history' }[j] || 'file-text'; }
function bacaLampiran(input) {                                // foto dikecilkan di HP; PDF maks. 1 MB
  var f = input.files[0]; if (!f) return Promise.resolve(null);
  if (f.size > 1024 * 1024 * 1.2 && f.type === 'application/pdf') { Toast.galat('PDF maksimal 1 MB.'); return Promise.resolve(null); }
  return (f.type.indexOf('image/') === 0 ? kecilkanGambar(f, 1200) : new Promise(function (ok) { var rd = new FileReader(); rd.onload = function () { ok(rd.result); }; rd.readAsDataURL(f); })).then(function (u) { return { url: u, nama: f.name }; });
}
Router.daftar('pengajuan', {
  judul: 'Pengajuan', kerangka: 'kartu',
  muat: function () { return [['pengajuan.saya', {}]]; },
  render: function (ctx) {
    var st = ctx.st; st.tab = st.tab || 'semua';
    return ctx.data().then(function (h) {
      if (ctx.basi()) return;
      var r = h[0], sal = r.saldo;
      var tampil = r.daftar.filter(function (x) { return st.tab === 'semua' || x.jenis === st.tab; });
      var catatanSaldo = !sal.berhak ? 'Cuti tahunan berlaku setelah 12 bulan bekerja, yaitu mulai <b>' + tglIndo(sal.berhakMulai, true) + '</b>. Cuti lain seperti menikah, duka, atau sakit tetap bisa diajukan.' :
        sal.istirahatPanjang ? 'Tahun ini Anda memakai istirahat panjang, sehingga cuti tahunan tahun yang sama tidak berlaku.' :
        sal.bawaan ? 'Termasuk <b>' + sal.bawaan + ' hari</b> sisa tahun lalu yang bisa dipakai sampai ' + tglIndo(sal.bawaanSampai, true) + '.' : '';
      ctx.el.innerHTML = '<div class="hal-sempit"><div class="kepala-hal"><div><h1>Pengajuan</h1><p>Izin, cuti, lembur, dan koreksi absen beserta status persetujuan</p></div><button class="btn btn-emas" data-aksi="baru">' + ikon('plus') + 'Ajukan</button></div>' +
        '<div class="kartu" style="margin-bottom:16px"><div class="tiga">' +
        '<div class="stat-mini"><b style="color:var(--emas-teks)">' + sal.sisa + '<small class="redup" style="font-size:13px">/' + (sal.jatah + sal.bawaan) + '</small></b><span>Sisa cuti ' + esc(sal.tahun) + '</span></div>' +
        '<div class="stat-mini"><b style="color:var(--peringatan)">' + r.daftar.filter(function (x) { return x.status === 'menunggu'; }).length + '</b><span>Menunggu</span></div>' +
        '<div class="stat-mini"><b style="color:var(--tautan)">' + angka(r.lemburTahunIni) + '<small class="redup" style="font-size:13px"> jam</small></b><span>Lembur ' + esc(sal.tahun) + '</span></div></div>' +
        (catatanSaldo ? '<p class="redup kecil" style="margin:0;padding:10px 16px 14px">' + catatanSaldo + '</p>' : '') + '</div>' +
        '<div class="segmen" style="margin-bottom:14px">' + [['semua', 'Semua'], ['izin', 'Izin'], ['cuti', 'Cuti'], ['lembur', 'Lembur'], ['koreksi', 'Koreksi']].map(function (t) { return '<button data-aksi="tab" data-t="' + t[0] + '" class="' + (st.tab === t[0] ? 'aktif' : '') + '">' + t[1] + '</button>'; }).join('') + '</div>' +
        '<div class="kartu"><div class="daftar">' + (tampil.length ? tampil.map(function (x) {
          return '<button type="button" class="baris-klik" data-aksi="detail" data-id="' + x.id + '"><span class="avatar ' + (x.jenis === 'lembur' || x.jenis === 'koreksi' ? '' : 'emas') + '">' + ikon(ikonPengajuan(x.jenis), 'ik-k') + '</span>' +
            '<span class="isi"><b>' + esc(judulPengajuan(x)) + ' · ' + esc(durasiPengajuan(x)) + '</b><small>' + esc(x.periode) + (x.status === 'menunggu' && x.tahap === 2 ? ' · menunggu Owner' : '') + (x.butuhLampiran ? ' · lampiran belum ada' : '') + '</small></span>' + lencana(x.status) + '</button>';
        }).join('') : kosong('file-text', 'Belum ada pengajuan', 'Ajukan izin, cuti, lembur, atau koreksi absen langsung dari sini.', '<button class="btn btn-primer" data-aksi="baru">' + ikon('plus') + 'Ajukan sekarang</button>')) + '</div></div></div>';
      ctx.aksi({
        tab: function (b) { st.tab = b.dataset.t; Router.tampilkan({ diam: true }); },
        baru: function () { formPengajuan(r); },
        detail: function (el) { detailPengajuan(r.daftar.filter(function (x) { return x.id === el.dataset.id; })[0]); }
      });
      if (ctx.q.baru) { var jn = r.kategori[ctx.q.baru] ? ctx.q.baru : ''; ctx.nanti(function () { history.replaceState(null, '', '#/pengajuan'); formPengajuan(r, jn, { tanggal: ctx.q.tgl }); }); }
    });
  }
});
/* tanggal akhir bawaan untuk cuti yang lamanya sudah tertentu (mis. melahirkan 3 bulan) */
function akhirCuti(aturan, mulai) {
  if (!aturan || !mulai) return mulai;
  if (aturan.bulan) { var y = +mulai.slice(0, 4), m = +mulai.slice(5, 7) - 1 + aturan.bulan, h = +mulai.slice(8), akhirBln = new Date(Date.UTC(y, m + 1, 0)).getUTCDate(); return tambahHari(new Date(Date.UTC(y, m, Math.min(h, akhirBln), 12)).toISOString().slice(0, 10), -1); }
  return aturan.satuan === 'kalender' && aturan.maks ? tambahHari(mulai, aturan.maks - 1) : mulai;
}
function formPengajuan(r, jenisAwal, awal) {
  awal = awal || {};
  var hariIni = tglLokal(Jam.sekarang(), Jam.zona), jenis = jenisAwal || 'izin', lampiran = '', tglAwal = /^\d{4}-\d{2}-\d{2}$/.test(awal.tanggal || '') ? awal.tanggal : hariIni;
  var bidangTgl = function (label, nama, nilai, batas) { return '<div class="bidang"><label class="wajib">' + label + '</label><input class="input" type="date" name="' + nama + '" value="' + nilai + '"' + (batas || '') + '></div>'; };
  var isiForm = function () {
    var kat = r.kategori[jenis], h = '<div class="segmen" style="margin-bottom:16px;display:flex">' + [['izin', 'Izin'], ['cuti', 'Cuti'], ['lembur', 'Lembur'], ['koreksi', 'Koreksi']].map(function (t) { return '<button type="button" style="flex:1;padding:0 8px" data-aksi="jenis" data-j="' + t[0] + '" class="' + (jenis === t[0] ? 'aktif' : '') + '">' + t[1] + '</button>'; }).join('') + '</div><form id="f-aju" novalidate>';
    if (jenis !== 'lembur') h += '<div class="bidang"><label class="wajib">' + (jenis === 'koreksi' ? 'Penyebab' : 'Kategori') + '</label><select class="select" name="kategori">' + kat.map(function (k) { return '<option>' + esc(k) + '</option>'; }).join('') + '</select></div>';
    if (jenis === 'lembur') h += bidangTgl('Tanggal lembur', 'tanggal_mulai', hariIni) + '<div class="kisi-2"><div class="bidang"><label class="wajib">Jam mulai</label><input class="input" type="time" name="jam_mulai" value="17:00"></div><div class="bidang"><label class="wajib">Jam selesai</label><input class="input" type="time" name="jam_selesai" value="19:00"></div></div>';
    else if (jenis === 'koreksi') h += bidangTgl('Tanggal absen', 'tanggal_mulai', tglAwal, ' max="' + hariIni + '"' + (r.koreksi.dari ? ' min="' + r.koreksi.dari + '"' : '')) +
      '<div class="kisi-2"><div class="bidang"><label>Jam masuk yang benar</label><input class="input" type="time" name="jam_masuk"></div><div class="bidang"><label>Jam pulang yang benar</label><input class="input" type="time" name="jam_pulang"></div></div>';
    else h += '<div class="kisi-2">' + bidangTgl('Tanggal mulai', 'tanggal_mulai', hariIni) + bidangTgl('Tanggal selesai', 'tanggal_selesai', hariIni) + '</div>';
    h += '<div class="info-kotak" id="aju-info" style="margin-bottom:14px"></div>';
    h += '<div class="bidang"><label class="wajib">Alasan</label><textarea class="textarea" name="alasan" maxlength="500" placeholder="Jelaskan singkat alasan pengajuan"></textarea><div class="bantu">Maks. 500 karakter</div></div>';
    if (jenis === 'lembur') h += '<div class="bidang"><label class="centang"><input type="checkbox" name="setuju"><span>Saya bersedia bekerja lembur pada waktu di atas.</span></label></div>';
    if (jenis === 'izin' || jenis === 'cuti') h += '<div class="bidang"><label id="aju-lamp">Lampiran (opsional)</label><label class="dropzone" id="aju-drop">' + ikon('paperclip') + ' <span>Unggah foto atau PDF (maks. 1 MB)</span><input type="file" accept="image/*,application/pdf" hidden></label></div>';
    return h + '</form>';
  };
  Laci.buka({ judul: 'Buat pengajuan', isi: isiForm(), kaki: '<button class="btn btn-garis" data-tutup>Batal</button><button class="btn btn-primer" data-aksi="kirim" data-sibuk="Mengirim…">' + ikon('send') + 'Kirim pengajuan</button>',
    aksi: {
      jenis: function (b, e, api) { jenis = b.dataset.j; lampiran = ''; api.isi.innerHTML = isiForm(); pasang(api); },
      kirim: function (b, e, api) {
        var f = $('#f-aju', api.el), d = bacaForm(f); d.jenis = jenis; if (lampiran) d.lampiran = lampiran;
        if (jenis === 'lembur' && !d.setuju) return tampilGalat(f, { message: 'Centang pernyataan bersedia lembur.', fields: { setuju: 'Lembur hanya boleh dengan persetujuan Anda.' } });
        sibuk(b, T('pengajuan.ajukan', d)).then(function (h) { api.tutup(); Toast.sukses(h.pesan); Router.muatUlang(); }, function (er) { tampilGalat(f, er); });
      }
    }, siap: pasang });
  function pasang(api) {
    var f = $('#f-aju', api.el), info = $('#aju-info', api.el), drop = $('#aju-drop', api.el), nilai = function (n) { var el = $('[name=' + n + ']', f); return el ? el.value : ''; };
    if (drop) $('input', drop).onchange = function () { bacaLampiran(this).then(function (x) { if (x) { lampiran = x.url; $('span', drop).textContent = '✓ ' + x.nama; } }); };
    var tulis = function (nama, teks) { info.innerHTML = ikon(nama) + '<span>' + teks + '</span>'; };
    var segar = function (e) {
      var kat = nilai('kategori'), a = (r.aturan || {})[kat], el = e && e.target, dok = '';
      if (jenis === 'cuti' && el && (el.name === 'kategori' || el.name === 'tanggal_mulai')) { var akhir = akhirCuti(a, nilai('tanggal_mulai')); if (akhir > nilai('tanggal_selesai') || el.name === 'kategori' || (a && (a.bulan || a.satuan === 'kalender'))) $('[name=tanggal_selesai]', f).value = akhir; }
      if (jenis === 'izin') {
        tulis('info', kat === 'Sakit' ? 'Sakit ' + r.sakitLampiran + ' hari kerja atau lebih perlu surat keterangan dokter. Bila suratnya belum ada, kirim dulu lalu unggah menyusul.' : 'Hari libur dan akhir pekan tidak dihitung.');
        dok = kat === 'Sakit' ? 'Surat keterangan dokter' : '';
      } else if (jenis === 'cuti') {
        var s = r.saldo, batas = a && (a.bulan ? 'Paling lama ' + a.bulan + ' bulan.' : a.maks ? 'Paling lama ' + a.maks + (a.satuan === 'kalender' ? ' hari kalender.' : ' hari kerja.') : '');
        tulis('palmtree', kat === 'Tahunan' ? (s.berhak ? 'Sisa cuti tahunan <b>' + s.sisa + ' hari</b>' + (s.menunggu ? ' (' + s.menunggu + ' hari sedang diajukan)' : '') + '. Hari libur, akhir pekan, dan cuti bersama tidak dihitung.' : 'Cuti tahunan berlaku mulai <b>' + tglIndo(s.berhakMulai, true) + '</b>, setelah 12 bulan bekerja.')
          : [batas, a && a.catatan ? esc(a.catatan) : '', 'Tidak mengurangi cuti tahunan.', a && a.dasar ? 'Dasar: UU 27/2026 ' + esc(a.dasar) + '.' : ''].filter(String).join(' '));
        dok = a ? a.lampiran : '';
      } else if (jenis === 'koreksi') {
        tulis('history', r.koreksi.maksHari ? 'Isi hanya jam yang perlu diperbaiki. Berlaku untuk ' + r.koreksi.maksHari + ' hari terakhir. Sisa kuota bulan ini <b>' + r.koreksi.sisa + ' dari ' + r.koreksi.maksBulan + '</b>.' : 'Koreksi lewat aplikasi sedang dimatikan. Hubungi HRD.');
      } else {
        var m = nilai('jam_mulai') && nilai('jam_selesai') ? jamMenitSelisih(nilai('jam_mulai'), nilai('jam_selesai')) : 0; if (m <= 0) m += 1440;
        tulis('timer', 'Durasi: <b>' + angka(m / 60) + ' jam</b>. Batas hari kerja ' + angka(r.lembur.maksHari) + ' jam per hari dan ' + angka(r.lembur.maksMinggu) + ' jam per minggu.');
      }
      var lb = $('#aju-lamp', api.el); if (lb) lb.textContent = dok ? 'Lampiran: ' + dok.charAt(0).toLowerCase() + dok.slice(1) : 'Lampiran (opsional)';
    };
    f.addEventListener('input', segar); f.addEventListener('change', segar); segar();
  }
}
function detailPengajuan(x) {
  if (!x) return;
  var langkah = x.riwayat.map(function (r) { return '<div class="' + (r.keputusan === 'ditolak' ? 'tolak' : r.keputusan === 'dibatalkan' ? '' : 'ok') + '"><b>' + (r.tahap === 0 ? 'Diajukan' : r.keputusan === 'dibatalkan' ? 'Dibatalkan' : (r.keputusan === 'disetujui' ? 'Disetujui' : 'Ditolak') + ' · Tahap ' + r.tahap) + '</b><div class="redup kecil">' + esc(r.oleh) + ' · ' + esc(r.waktu) + '</div>' + (r.catatan ? '<div class="kecil">"' + esc(r.catatan) + '"</div>' : '') + '</div>'; }).join('');
  if (x.status === 'menunggu') langkah += '<div class="tunggu"><b>Menunggu ' + (x.tahap === 2 ? 'persetujuan Owner' : 'persetujuan atasan/HRD') + '</b><div class="redup kecil">' + (x.perluOwner && x.tahap === 1 ? 'Setelah tahap ini, perlu persetujuan Owner.' : '') + '</div></div>';
  var bisaBatal = x.status === 'menunggu' || (x.status === 'disetujui' && x.jenis !== 'koreksi' && x.mulai > tglLokal(Jam.sekarang(), Jam.zona));
  var bisaUnggah = (x.jenis === 'izin' || x.jenis === 'cuti') && (x.status === 'menunggu' || (x.status === 'disetujui' && !x.lampiran));
  Laci.buka({ judul: judulPengajuan(x), isi: '<div class="baris-antara" style="margin-bottom:14px">' + lencana(x.status) + '<span class="redup kecil">Diajukan ' + esc(String(x.dibuat).slice(0, 16)) + '</span></div>' +
    (x.butuhLampiran ? '<div class="peringatan-kotak">' + ikon('paperclip') + '<span>' + esc(x.butuhLampiran) + ' belum diunggah.' + (x.status === 'menunggu' ? ' Persetujuan menunggu berkas ini.' : '') + '</span></div>' : '') +
    '<dl class="kunci-baris"><dt>Periode</dt><dd>' + esc(x.periode) + '</dd><dt>' + (x.jenis === 'koreksi' ? 'Penyebab' : 'Durasi') + '</dt><dd>' + esc(durasiPengajuan(x)) + '</dd><dt>Alasan</dt><dd>' + esc(x.alasan) + '</dd>' +
    (x.lampiran || bisaUnggah ? '<dt>Lampiran</dt><dd><div class="grup-btn">' + (x.lampiran ? '<button class="btn btn-kecil btn-garis" data-aksi="lampiran">' + ikon('paperclip') + 'Lihat lampiran</button>' : '') +
      (bisaUnggah ? '<label class="btn btn-kecil btn-garis" id="unggah-lamp">' + ikon('upload') + '<span>' + (x.lampiran ? 'Ganti berkas' : 'Unggah berkas') + '</span><input type="file" class="sr" accept="image/*,application/pdf"></label>' : '') + '</div></dd>' : '') + '</dl>' +
    '<hr class="pemisah"><h2 style="margin-bottom:12px">Riwayat persetujuan</h2><div class="linimasa">' + langkah + '</div>',
    kaki: bisaBatal ? '<button class="btn btn-bahaya" data-aksi="batal">' + ikon('x') + 'Batalkan pengajuan</button>' : '',
    siap: function (api) {
      var u = $('#unggah-lamp input', api.el); if (!u) return;
      u.onchange = function () { bacaLampiran(u).then(function (b) { if (!b) return; $('#unggah-lamp span', api.el).textContent = 'Mengunggah…'; T('pengajuan.unggahLampiran', { id: x.id, lampiran: b.url }).then(function (h) { api.tutup(); Toast.sukses(h.pesan); Router.muatUlang(); }, function (er) { $('#unggah-lamp span', api.el).textContent = 'Unggah berkas'; Toast.galat(pesanGalat(er)); }); }); };
    },
    aksi: {
      batal: function (b, e, api) { konfirmasi('Batalkan pengajuan?', 'Pengajuan ' + esc(x.periode) + ' akan dibatalkan' + (x.status === 'disetujui' && x.jenis === 'cuti' && x.kategori === 'Tahunan' ? ' dan saldo cuti dikembalikan' : '') + '.', { bahaya: true, label: 'Batalkan' }).then(function (y) { if (!y) return; T('pengajuan.batal', { id: x.id }).then(function () { api.tutup(); Toast.sukses('Pengajuan dibatalkan.'); Router.muatUlang(); }, function (er) { Toast.galat(pesanGalat(er)); }); }); },
      lampiran: function (b) { sibuk(b, Q('pengajuan.lampiran', { id: x.id })).then(function (d) { lihatLampiran(d.url); }, function (er) { Toast.galat(pesanGalat(er)); }); }
    } });
}
function lihatLampiran(url) {
  if (/^data:application\/pdf/.test(url)) { fetch(url).then(function (r) { return r.blob(); }).then(function (b) { window.open(URL.createObjectURL(b), '_blank'); }); return; }
  Modal.buka({ judul: 'Lampiran', lebar: 'lebar', kaki: false, isi: '<img src="' + url + '" width="1200" height="900" style="width:100%;height:auto;border-radius:12px" alt="Lampiran pengajuan">' });
}

/* ---------- PROFIL ---------- */
Router.daftar('profil', {
  judul: 'Profil', kerangka: 'kartu',
  muat: function () { return [['profil.data', {}]]; },
  render: function (ctx) {
    return ctx.data().then(function (h) {
      if (ctx.basi()) return;
      var p = h[0], devId = Perangkat.id(), w = p.wajah;
      ctx.el.innerHTML = '<div class="hal-sempit"><div class="kartu kartu-isi baris" style="margin-bottom:16px"><span class="avatar besar">' + inisial(p.nama) + '</span><div style="flex:1;min-width:0"><h1 class="judul-sedang">' + esc(p.nama) + '</h1><div class="redup">' + esc(p.jabatan || '-') + ' · ' + esc(p.departemen || '-') + '</div></div><span class="lencana l-emas">' + esc(p.peran) + '</span></div>' +
        '<div class="kisi k2"><section class="kartu"><div class="kartu-kepala"><h2>Data diri</h2></div><div class="kartu-isi"><dl class="kunci-baris"><dt>NIK</dt><dd class="num">' + esc(p.nik) + '</dd><dt>Email</dt><dd>' + esc(p.email || '-') + '</dd><dt>No. HP</dt><dd>' + esc(p.no_hp || '-') + '</dd>' +
        '<dt>Cabang</dt><dd>' + esc(p.cabang || '-') + '</dd><dt>Jadwal</dt><dd>' + esc(p.jadwal) + '</dd><dt>Bergabung</dt><dd>' + (p.tanggal_masuk ? tglIndo(p.tanggal_masuk, true) : '-') + '</dd></dl><p class="redup kecil" style="margin-top:12px">Perubahan data diri dilakukan oleh HRD.</p></div></section>' +
        '<section class="kartu-qr"><div class="qr" id="qr-saya" aria-label="Kode QR absensi"></div><div><div class="label-qr">Kartu QR absensi</div><h2 style="margin:4px 0">' + esc(p.nama) + '</h2><div class="num nik">' + esc(p.nik) + '</div>' +
        '<p style="color:var(--merek-teks-2);font-size:12px;margin-top:8px">Tunjukkan ke petugas pos bila absen dengan kamera tidak memungkinkan. Jangan bagikan ke orang lain.</p><button class="btn btn-kecil btn-emas" style="margin-top:10px" data-aksi="unduh-qr">' + ikon('download') + 'Simpan QR</button></div></section></div>' +
        '<div class="kisi k2" style="margin-top:16px"><section class="kartu"><div class="kartu-kepala"><h2>Perangkat terdaftar</h2><button class="btn btn-kecil btn-garis" data-aksi="daftar-hp">' + ikon('smartphone') + 'Daftarkan HP ini</button></div><div class="daftar">' +
        (p.perangkat.length ? p.perangkat.map(function (d) { return '<div><span class="avatar">' + ikon('smartphone', 'ik-k') + '</span><div class="isi"><b>' + esc(d.model) + '</b><small>Terdaftar ' + esc(String(d.tanggal).slice(0, 10)) + '</small></div>' + lencana(d.status) + '</div>'; }).join('') : '<div class="redup">Belum ada. Perangkat otomatis terdaftar saat absen pertama.</div>') +
        '</div><div class="kartu-isi redup kecil" style="padding-top:0">Perangkat ini: ' + esc(Perangkat.model()) + '</div></section>' +
        '<section class="kartu"><div class="kartu-kepala"><h2>Wajah & privasi</h2>' + lencana(w.status === 'belum' ? 'belum_wajah' : w.status) + '</div><div class="kartu-isi">' +
        (w.status === 'aktif' ? '<p class="redup kecil">Terdaftar ' + esc(String(w.tanggal || '').slice(0, 16)) + '. Persetujuan biometrik diberikan ' + esc(String(w.consent || '').slice(0, 10)) + '.</p><button class="btn btn-garis btn-kecil" style="margin-top:12px" data-aksi="minta-ulang">' + ikon('rotate-ccw') + 'Ajukan daftar ulang wajah</button>'
          : w.status === 'minta_ulang' ? '<p class="redup">Permintaan daftar ulang menunggu persetujuan HRD.</p>' : '<p class="redup">Wajah belum terdaftar.</p><a class="btn btn-emas btn-kecil" style="margin-top:12px" href="#/daftar-wajah">' + ikon('scan-face') + 'Daftarkan wajah</a>') +
        '<hr class="pemisah"><label class="baris-antara"><span><b>Terima pengumuman</b><br><span class="redup kecil">Pengumuman massal via WA/Email dari HRD</span></span><span class="saklar"><input type="checkbox" data-aksi="optout" ' + (p.optout ? '' : 'checked') + '><span></span></span></label></div></section></div>' +
        '<section class="kartu" style="margin-top:16px"><div class="kartu-isi">' + pilihTemaHtml() + '<p class="redup kecil" style="margin-top:8px">Pilihan tampilan tersimpan di peramban ini.</p></div></section>' +
        '<section class="kartu" style="margin-top:16px"><div class="kartu-kepala"><h2>Keamanan akun</h2></div><div class="kartu-isi grup-btn"><a class="btn btn-garis" href="#/ganti-sandi">' + ikon('key-round') + 'Ganti kata sandi</a>' +
        '<button class="btn btn-garis" data-aksi="keluar-semua">' + ikon('log-out') + 'Keluar dari semua perangkat</button><button class="btn btn-garis" data-aksi="pasang" ' + (PWA.prompt ? '' : 'hidden') + '>' + ikon('download') + 'Pasang aplikasi</button><button class="btn btn-bahaya" data-aksi="keluar">' + ikon('log-out') + 'Keluar</button></div></section></div>';
      ctx.nanti(function () { muatSkrip('vendor/qrcode-generator.js').then(function () { var q = qrcode(0, 'M'); q.addData('SA:' + p.token_qr); q.make(); var e = $('#qr-saya'); if (e) e.innerHTML = q.createImgTag(4, 0, 'QR ' + p.nama); }).catch(function () { }); });
      ctx.aksi({
        'unduh-qr': function () { var img = $('#qr-saya img'); if (!img) return; var a = document.createElement('a'); a.href = img.src; a.download = 'QR-' + p.nik + '.gif'; a.click(); },
        'daftar-hp': function (b) { sibuk(b, T('perangkat.daftar', { device: Perangkat.info() })).then(function (r) { Toast[r.status === 'aktif' ? 'sukses' : 'info'](r.pesan); Router.muatUlang(); }, function (e) { Toast.galat(pesanGalat(e)); }); },
        'minta-ulang': function () { konfirmasi('Ajukan daftar ulang wajah?', 'HRD akan meninjau permintaan Anda. Setelah disetujui, Anda dapat mendaftarkan wajah kembali.', { catatan: 'Alasan', catatanWajib: true, label: 'Kirim permintaan' }).then(function (al) { if (!al) return; T('wajah.mintaUlang', { alasan: al }).then(function () { Toast.sukses('Permintaan terkirim ke HRD.'); Router.muatUlang(); }, function (e) { Toast.galat(pesanGalat(e)); }); }); },
        optout: function (el) { T('profil.optout', { optout: !el.checked }).then(function () { Toast.sukses(el.checked ? 'Pengumuman diaktifkan.' : 'Anda tidak akan menerima pengumuman massal.'); }, function (e) { el.checked = !el.checked; Toast.galat(pesanGalat(e)); }); },
        'keluar-semua': function () { konfirmasi('Keluar dari semua perangkat?', 'Semua sesi aktif, termasuk di perangkat ini, akan diakhiri.', { bahaya: true, label: 'Keluar semua' }).then(function (y) { if (y) T('auth.keluarSemua').then(function () { Sesi.keluar(); }); }); },
        pasang: function () { PWA.pasang(); },
        tema: function (b) { pilihTema(b); },
        keluar: function () { Sesi.keluar(); }
      });
    });
  }
});

/* ---------- GANTI SANDI ---------- */
Router.daftar('ganti-sandi', {
  judul: 'Ganti Kata Sandi',
  render: function (ctx) {
    var wajib = Sesi.me && Sesi.me.wajib_ganti_sandi;
    ctx.el.innerHTML = '<div class="hal-sempit" style="max-width:520px"><div class="kartu"><div class="kartu-isi">' + (wajib ? '<div class="info-kotak" style="margin-bottom:16px">' + ikon('shield-check') + '<div><b>Langkah 1 dari 2:</b> demi keamanan, ganti kata sandi awal Anda sebelum memakai aplikasi.</div></div>' : '') +
      '<h1 class="judul-sedang" style="margin-bottom:16px">Ganti kata sandi</h1><form id="f-sandi" novalidate><div class="bidang"><label class="wajib">Kata sandi saat ini</label><input class="input" type="password" name="lama" autocomplete="current-password"></div>' +
      '<div class="bidang"><label class="wajib">Kata sandi baru</label><input class="input" type="password" name="baru" autocomplete="new-password"><div class="meter" style="margin-top:6px"><i id="kuat" style="width:0"></i></div><div class="bantu" id="kuat-teks">Minimal 8 karakter, memuat huruf dan angka.</div></div>' +
      '<div class="bidang"><label class="wajib">Ulangi kata sandi baru</label><input class="input" type="password" name="ulang" autocomplete="new-password"></div>' +
      '<button class="btn btn-primer btn-besar btn-blok" data-sibuk="Menyimpan…">Simpan kata sandi</button>' + (wajib ? '<button type="button" class="btn btn-hantu btn-blok" style="margin-top:8px" id="s-keluar">Keluar</button>' : '') + '</form></div></div></div>';
    var f = $('#f-sandi', ctx.el), baru = $('[name=baru]', f);
    baru.addEventListener('input', function () { var v = baru.value, n = (v.length >= 8) + /\d/.test(v) + /[a-z]/.test(v) + /[A-Z]/.test(v) + /[^A-Za-z0-9]/.test(v) + (v.length >= 12);
      var w = ['#DC2626', '#DC2626', '#E39B1B', '#E39B1B', '#1A875B', '#1A875B', '#1A875B'][n]; $('#kuat').style.width = (n / 6 * 100) + '%'; $('#kuat').style.background = w; $('#kuat-teks').textContent = n < 3 ? 'Lemah' : n < 5 ? 'Cukup' : 'Kuat'; });
    if ($('#s-keluar', f)) $('#s-keluar', f).onclick = function () { Sesi.keluar(); };
    f.addEventListener('submit', function (e) {
      e.preventDefault(); var d = bacaForm(f);
      if (d.baru !== d.ulang) return tampilGalat(f, { message: 'Ulangi kata sandi tidak sama.', fields: { ulang: 'Tidak sama dengan sandi baru.' } });
      sibuk($('button.btn-primer', f), T('auth.gantiSandi', { lama: d.lama, baru: d.baru })).then(function (r) {
        Sesi.simpanToken(r.token); Toast.sukses('Kata sandi berhasil diganti.');
        return Sesi.muatBoot().then(function () { Shell.gambarMenu(); Router.ke('#/' + halamanAwal()); });
      }, function (er) { tampilGalat(f, er); });
    });
  }
});
