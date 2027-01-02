/* ============================================================
   HALAMAN KARYAWAN (mobile-first): beranda, absen, riwayat, jadwal,
   pengajuan, profil, ganti sandi, daftar wajah
   ============================================================ */
'use strict';
function sapaan() { var j = +jamLokal(Jam.sekarang(), Jam.zona).slice(0, 2); return j < 11 ? 'Selamat pagi' : j < 15 ? 'Selamat siang' : j < 18 ? 'Selamat sore' : 'Selamat malam'; }

/* 850 → "850 m", 12.340 → "12,3 km" */
function jarakTeks(m) { return m < 1000 ? angka(m, 0) + '\u00a0m' : angka(m / 1000, m < 1e5 ? 1 : 0) + '\u00a0km'; }
/* alamat email hanya boleh terputus setelah tanda @, bukan di tengah kata */
function emailHtml(e) { return esc(e || '-').replace('@', '@<wbr>'); }

function lamaTeks(menit) { menit = Math.max(0, Math.round(menit)); var j = Math.floor(menit / 60), m = menit % 60; return [j ? j + ' jam' : '', m || !j ? m + ' menit' : ''].filter(Boolean).join(' '); }

/* karyawan yang memang bekerja di luar kantor (penanda dari server): jauh dari kantor bukan masalah baginya */
function orangLapangan() { return [].concat((Sesi.me && Sesi.me.penanda) || []).indexOf('LAPANGAN') > -1; }

/* ---------- ISTIRAHAT ---------- */
/* Tombol istirahat di kartu Beranda. Tiap ketukan dicatat dulu di HP (istirahat_<akun>), baru dikirim: kartunya langsung berganti, tetap tersimpan saat
   sinyal hilang, dan jamnya jam saat tombol ditekan. Yang memutuskan tetap server; yang ditolak dihapus dari HP dan alasannya ditampilkan. */
var Istirahat = {
  janji: null, menahan: false, terakhir: 0, gambar: null, _t: null,
  antre: function () { return Sesi.uid ? Luring._baca('istirahat_' + Sesi.uid, []) : []; },
  _simpan: function (q) { var k = 'istirahat_' + Sesi.uid; if (q.length) return Luring._tulis(k, q); try { localStorage.removeItem(k); } catch (e) { } return true; },
  _ubah: function (nomor, o) { this._simpan(this.antre().filter(function (x) { return x.nomor !== nomor || o; }).map(function (x) { return x.nomor === nomor ? Object.assign(x, o) : x; })); },
  menit: function (a, b) { return Math.max(0, Math.floor(b / 60000) - Math.floor(a / 60000)); },      // menurut jam dan menit yang terlihat, sama dengan server
  /** jawaban server ditimpa ketukan yang belum terkirim */
  timpa: function (b) {
    var self = this, q = b && b.istirahat ? this.antre().filter(function (x) { return x.tgl === b.tgl; }) : []; if (!q.length) return b;
    var i = Object.assign({}, b.istirahat, { daftar: b.istirahat.daftar.slice() });
    q.forEach(function (x) {
      var jam = jamLokal(x.ts, b.zona || Jam.zona), ke = i.daftar.length - 1; while (ke >= 0 && i.daftar[ke].kode !== 'jalan') ke--;
      if (x.aksi === 'mulai') { if (!i.jalan) { i.jalan = { mulai: jam, tMulai: x.ts }; i.daftar.push({ mulai: jam, selesai: '', kode: 'jalan', tunggu: 1 }); } return; }
      if (!i.jalan || ke < 0) return; var n = self.menit(i.jalan.tMulai, x.ts);
      if (x.ts - i.jalan.tMulai < 60000) i.daftar.splice(ke, 1); else { i.daftar[ke] = Object.assign({}, i.daftar[ke], { selesai: jam, menit: n, kode: '', tunggu: 1 }); i.tutup += n; }
      i.jalan = null;
    });
    return Object.assign({}, b, { istirahat: i });
  },
  /** keadaan pada saat ini. Aturan "lupa" sama dengan server: shift sudah selesai dan tombol selesai tidak ditekan */
  hitung: function (b, now) {
    var i = b.istirahat, j = i && i.jalan; if (!i) return null; var lupa = !!j && now > Math.max(b.jadwal.tPulang || 0, j.tMulai + 4 * 36e5); if (lupa || b.pulang) j = null;
    var n = i.tutup + (j ? this.menit(j.tMulai, now) : 0);
    return { jalan: j, menit: n, sisa: i.jatah - n, lewat: n > i.jatah + i.toleransi ? n - i.jatah : 0, habis: j ? j.tMulai + (i.jatah - i.tutup) * 60000 : 0, lupa: lupa };
  },
  _lokasi: function (perlu) {
    return new Promise(function (ok) { if (!perlu || !navigator.geolocation) return ok(null);
      navigator.geolocation.getCurrentPosition(function (p) { ok({ lat: p.coords.latitude, lng: p.coords.longitude, akurasi: Math.round(p.coords.accuracy) }); }, function () { ok(null); }, { enableHighAccuracy: true, timeout: 12000, maximumAge: 15000 }); });
  },
  tekan: function (btn, b, aksi) {
    var self = this, wk = Date.now(), perlu = aksi === 'selesai' && b.istirahat.lokasi; if (this.menahan || Math.abs(wk - this.terakhir) < 1500) return; this.terakhir = wk;      // ketukan ganda tidak langsung mengakhiri
    var x = { aksi: aksi, nomor: 'ist-' + uid(16), tgl: b.tgl, wk: wk, ts: Jam.sekarang() }; this.menahan = true;
    (perlu ? sibuk(btn, this._lokasi(true)) : Promise.resolve(null)).then(function (g) {
      self.menahan = false; if (g) x.gps = g; if (!self._simpan(self.antre().concat([x]))) return Toast.galat('Penyimpanan HP penuh, jadi istirahat tidak bisa dicatat. Hapus beberapa foto atau berkas di HP, lalu coba lagi.');
      if (self.gambar) self.gambar();
      self.kirim().then(function (h) {
        var r = h.filter(function (y) { return y.x.nomor === x.nomor; })[0];
        if (!r) Toast.info(Luring.menunggu().length ? 'Tersimpan di HP ini. Dikirim setelah absen Anda terkirim.' : 'Belum bisa terkirim. Istirahat tersimpan di HP ini dan dikirim sendiri nanti.');
        else if (r.ok) { Toast[r.ok.istirahat && r.ok.istirahat.lewat && aksi === 'selesai' ? 'peringatan' : 'sukses'](r.ok.pesan); if (aksi === 'selesai' && r.ok.id && !r.ok.batal && r.ok.istirahat && r.ok.istirahat.lewat && Router.kini === 'beranda') self.alasan(r.ok); }
        self.kabar(h, x.nomor);
      });
    });
  },
  /** kirim yang menunggu, dari yang terlama. Hasil: [{ x, ok } atau { x, galat }]; yang belum bisa dikirim tetap tersimpan */
  kirim: function () {
    var self = this, sesi = Sesi.ke, hasil = []; if (this.janji) return this.janji.then(function (h) { return self.antre().length && !h.putus ? self.kirim().then(function (y) { return h.concat(y); }) : h; });
    var lanjut = function () {
      var x = self.antre()[0]; if (!x || sesi !== Sesi.ke || !Sesi.token) return hasil;
      if (!MODE_DEMO && (navigator.onLine === false || Luring.menunggu().length)) { hasil.putus = true; return hasil; }      // absen masuk yang belum terkirim harus lebih dulu
      return API.panggil('istirahat.catat', { aksi: x.aksi, nomor: x.nomor, gps: x.gps, waktu_klien: x.wk, kirim_klien: Date.now() }, { diam: true, reqId: x.nomor, batasMs: 25000, sekali: true }).then(function (h) {
        if (sesi !== Sesi.ke) return hasil; self._ubah(x.nomor, null); hasil.push({ x: x, ok: h });
        var e = Data.c[Data.kunci('beranda.data', {})]; if (e && e.d && e.d.tgl === h.tgl && h.istirahat) { e.d = Object.assign({}, e.d, { istirahat: h.istirahat }); Luring.potret(); }
        return lanjut();
      }, function (e) {
        if (sesi !== Sesi.ke) return hasil;
        if (/^(JARINGAN|SERVER_BUSY|AUTH_REQUIRED|GANTI_SANDI|SERVER_LAMA)$/.test(e.code) || (e.code === 'SERVER' && (x.coba || 0) < 8)) { if (e.code !== 'JARINGAN') self._ubah(x.nomor, { coba: (x.coba || 0) + 1 }); hasil.putus = true; return hasil; }
        self._ubah(x.nomor, null); hasil.push({ x: x, galat: e }); return lanjut();
      });
    };
    var beres = function (h) { self.janji = null; if (self.gambar) self.gambar(); if (h.putus) self.susul(60000); return h; };
    return (this.janji = Promise.resolve().then(lanjut).then(beres, function () { hasil.putus = true; return beres(hasil); }));
  },
  /** pengiriman di belakang layar: saat aplikasi terbuka, terhubung lagi, atau absennya baru saja terkirim */
  susul: function (ms) { var self = this; clearTimeout(this._t); this._t = setTimeout(function () { if (Sesi.token && Sesi.me && self.antre().length && !self.janji) self.kirim().then(function (h) { self.kabar(h, ''); }); }, ms); },
  kabar: function (h, kecuali) {
    var lain = h.filter(function (y) { return y.x.nomor !== kecuali; }), ok = lain.filter(function (y) { return y.ok; });
    h.filter(function (y) { return y.galat; }).forEach(function (y) { Toast.galat((y.x.nomor === kecuali ? '' : 'Istirahat pukul ' + jamLokal(y.x.ts, Jam.zona) + ' tidak tercatat. ') + pesanGalat(y.galat)); });
    if (ok.length) Toast.sukses('Catatan istirahat sudah terkirim.'); if (h.length && Router.kini && Router.kini !== 'absen') Router.segarkanDiam();
  },
  /** ditanyakan sekali, boleh dilewati */
  alasan: function (h) {
    Modal.buka({ judul: 'Istirahat lewat ' + h.istirahat.lewat + ' menit', isi: '<form id="f-ist" novalidate><div class="bidang"><label for="ist-alasan">Alasan (boleh dikosongkan)</label><textarea class="textarea" id="ist-alasan" name="alasan" rows="3" maxlength="200" placeholder="mis. antre di kantin"></textarea><div class="bantu">Bisa dibaca HRD dan atasan. Gaji tidak dipotong otomatis.</div></div></form>',
      kaki: '<button class="btn btn-garis" data-tutup>Lewati</button><button class="btn btn-primer" data-aksi="simpan" data-sibuk="Menyimpan…">Simpan alasan</button>', saatTutup: function () { Router.segarkanDiam(); },
      aksi: { simpan: function (t, e, api) { var f = $('#f-ist', api.el), v = bacaForm(f); if (!v.alasan) return api.tutup(); sibuk(t, T('istirahat.alasan', { id: h.id, tgl: h.tgl, alasan: v.alasan })).then(function () { api.tutup(); Toast.sukses('Alasan tersimpan.'); }, function (er) { tampilGalat(f, er); }); } } });
  }
};
/* "12:00 sampai 12:58" dalam bentuk singkat, dipakai di Beranda dan Riwayat */
function jamIstirahat(i) { return i.daftar.map(function (x) { return x.mulai + '–' + (x.selesai || (x.kode === 'jalan' ? 'sekarang' : '?')); }).join(', '); }

/* ---------- BERANDA ---------- */
/* Kartu shift: satu kartu navy untuk satu pertanyaan, "apa yang harus saya lakukan sekarang?". Isinya berganti menurut keadaan:
   belum absen (jam besar + tombol), sedang bekerja (lama kerja + bilah), atau selesai (total hari ini).
   b = beranda.data, now = jam server (ms), jarak = meter ke kantor atau null bila lokasi belum diketahui */
function kartuShift(b, now, jarak) {
  var j = b.jadwal, z = b.zona || Jam.zona, kerja = j.ada && j.kerja, m = b.masuk, p = b.pulang, jenis = b.berikut, izin = b.status === 'izin' || b.status === 'cuti';
  var jauh = !m && jarak !== null && jarak > b.cabang.radius;                       // chip jarak panjang: nama bulan disingkat agar muat
  var ada = b.wajah === 'aktif', rentang = j.jam_masuk + ' – ' + j.jam_pulang, isi, ket = '', tombol, ist = b.istirahat ? Istirahat.hitung(b, now) : null, jeda = m && !p && ist && ist.jalan;
  var chip = function (warna, ik, teks) { return '<span class="ks-chip' + (warna ? ' ' + warna : '') + '">' + ikon(ik) + '<span>' + esc(teks) + '</span></span>'; };
  var tbl = function (aksi, ik, teks, garis) { return '<button type="button" class="tombol-absen' + (garis ? ' garis' : '') + '"' + (aksi ? ' data-aksi="' + aksi + '"' : ' disabled') + '>' + ikon(ik, 'ik-b') + teks + '</button>'; };
  var tanda = p ? (p.tunggu || m && m.tunggu ? chip('kuning', 'hourglass', 'Belum terkirim') : chip('hijau', 'check-circle-2', 'Selesai')) : m && m.tunggu ? chip('kuning', 'hourglass', 'Masuk ' + m.jam) : m ? chip(m.status === 'terlambat' ? 'kuning' : 'hijau', m.status === 'terlambat' ? 'clock' : 'check-circle-2', 'Masuk ' + m.jam)
    : jarak === null ? chip('', 'map-pin', b.cabang ? b.cabang.nama : 'Lokasi belum diatur')
    : !jauh ? chip('hijau', 'map-pin', 'Di area kantor') : chip(orangLapangan() ? '' : 'kuning', 'map-pin', jarakTeks(jarak) + ' dari kantor');
  if (m && p) {
    var total = jamMenitSelisih(m.jam, p.jam); if (total < 0) total += 1440;          // shift malam: pulang di hari berikutnya
    isi = '<p class="ks-label">Total kerja hari ini</p><p class="ks-lama">' + lamaTeks(total) + '</p><dl class="ks-dua"><div><dt>Masuk</dt><dd>' + m.jam + '</dd></div><div><dt>Pulang</dt><dd>' + p.jam + '</dd></div>' + (kerja ? '<div><dt>Jadwal</dt><dd>' + rentang + '</dd></div>' : '') + '</dl>';
    ket = p.tunggu || m.tunggu ? 'Tersimpan di HP ini, menunggu sinyal.' : 'Absensi hari ini selesai.' + (ist && ist.menit ? ' Termasuk istirahat ' + lamaTeks(ist.menit) + '.' : '');
  } else if (jeda) {
    // sedang istirahat: satu angka yang penting, sisa jatahnya
    var jatah = b.istirahat.jatah, tunda = Istirahat.antre().length && !Istirahat.janji; tanda = tunda ? chip('kuning', 'hourglass', 'Belum terkirim') : chip(ist.lewat ? 'kuning' : 'hijau', 'coffee', 'Istirahat ' + jeda.mulai);
    isi = '<p class="ks-label">' + (ist.sisa > 0 ? 'Sisa istirahat' : 'Istirahat sudah habis, lewat') + '</p><p class="ks-lama">' + lamaTeks(Math.abs(ist.sisa)) + '</p><div class="ks-bilah' + (ist.sisa > 0 ? '' : ' habis') + '" role="img" aria-label="Terpakai ' + ist.menit + ' dari ' + jatah + ' menit"><i style="width:' + Math.min(100, Math.round(ist.menit / jatah * 100)) + '%"></i></div>' +
      '<div class="ks-ujung"><span>' + jeda.mulai + '</span><b>' + ist.menit + ' dari ' + jatah + ' menit</b><span>' + (ist.habis > jeda.tMulai ? jamLokal(ist.habis, z) : '') + '</span></div>';
    tombol = '<div class="ks-tombol satu">' + tbl('ist-selesai', 'check', 'Selesai istirahat') + (kerja && now >= j.tPulang ? tbl('absen', 'log-out', 'Absen pulang', true) : '') + '</div>';
    ket = tunda ? 'Tersimpan di HP ini, dikirim sendiri saat ada sinyal.' : ist.sisa > 0 || ist.lewat ? (b.istirahat.lokasi ? 'Diakhiri di area kantor dengan lokasi HP menyala.' : 'Tekan saat Anda kembali bekerja.') : 'Masih dalam toleransi ' + b.istirahat.toleransi + ' menit.';
  } else if (m) {
    var awal = new Date(b.tgl + 'T' + m.jam + ':00' + offsetZona(z)).getTime(); if (j.tMasuk && awal < j.tMasuk - 432e5) awal += 864e5;
    var sisa = kerja ? (j.tPulang - now) / 60000 : 0, pas = !kerja || sisa <= 0, maju = kerja ? Math.max(0, Math.min(100, Math.round((now - j.tMasuk) / (j.tPulang - j.tMasuk) * 100))) : 0;
    isi = '<p class="ks-label">Sudah bekerja</p><p class="ks-lama">' + lamaTeks((now - awal) / 60000) + '</p>' + (kerja ? '<div class="ks-bilah" role="img" aria-label="Shift berjalan ' + maju + ' persen"><i style="width:' + maju + '%"></i></div>' +
      '<div class="ks-ujung"><span>' + j.jam_masuk + '</span><b>' + (sisa > 0 ? lamaTeks(sisa) + ' lagi' : 'Jam pulang sudah lewat') + '</b><span>' + j.jam_pulang + '</span></div>' : '');
    tombol = tbl('absen', 'log-out', 'Absen pulang', !pas);
    if (ist && b.istirahat.daftar.length < b.istirahat.maks) tombol = '<div class="ks-tombol">' + tbl('ist-mulai', 'coffee', '<span><span class="sr">Mulai </span>Istirahat</span>', true) + tombol + '</div>';
    if (ist) ket = ist.menit ? 'Istirahat terpakai ' + ist.menit + ' dari ' + b.istirahat.jatah + ' menit.' : 'Jatah istirahat ' + b.istirahat.jatah + ' menit.';
  } else {
    var ksKanan = izin ? ['Anda sedang', b.label + (b.kategori ? ' ' + b.kategori.toLowerCase() : '')] : kerja ? [j.nama, rentang] : j.ada ? ['Jadwal Anda', 'Hari libur'] : ['Jadwal', 'Fleksibel'];
    isi = '<div class="ks-jam"><p class="ks-kini"><span class="sr">Pukul </span><span id="jam-beranda">' + jamLokal(now, z) + '</span><small>' + zonaSingkat(z) + '</small></p><p class="ks-shift"><small>' + esc(ksKanan[0]) + '</small><b>' + esc(ksKanan[1]) + '</b></p></div>';
    var keMasuk = kerja ? (j.tMasuk - now) / 60000 : 0;
    if (kerja && j.tPulang && now > j.tPulang) { tombol = tbl('', 'clock', 'Jadwal hari ini sudah berakhir'); ket = 'Lupa absen? <a href="#/pengajuan?baru=koreksi&tgl=' + b.tgl + '">Ajukan koreksi</a>'; }
    else {
      tombol = kerja && j.buka && now < j.buka ? tbl('', 'clock', 'Dibuka pukul ' + jamLokal(j.buka, z)) : tbl('absen', 'scan-face', 'Absen masuk', izin || (j.ada && !j.kerja));
      ket = izin ? 'Absen hanya bila Anda tetap masuk kerja.' : j.ada && !j.kerja ? (j.libur ? esc(j.libur) + '. ' : '') + 'Absen hanya bila Anda diminta masuk.' : !kerja ? 'Absen kapan saja sesuai jam kerja Anda.'
        : keMasuk >= 1 ? lamaTeks(keMasuk) + ' lagi jam masuk' + (j.toleransi ? ', toleransi ' + j.toleransi + ' menit' : '') : -keMasuk <= (j.toleransi || 0) ? 'Sudah jam masuk, toleransi sampai ' + jamLokal(j.tMasuk + (j.toleransi || 0) * 60000, z) : 'Jam masuk sudah lewat ' + lamaTeks(-keMasuk);
    }
  }
  // tanpa wajah terdaftar, absen kamera tidak bisa: tombolnya diganti langkah yang harus dikerjakan dulu
  if (!ada && jenis !== 'selesai' && !jeda) {
    tombol = b.wajah === 'minta_ulang' ? tbl('', 'hourglass', 'Menunggu izin daftar ulang') : tbl('daftar-wajah', 'scan-face', 'Daftarkan wajah dulu');
    ket = b.wajah === 'minta_ulang' ? 'Permintaan daftar ulang wajah sedang ditinjau HRD.' : 'Cukup sekali untuk bisa absen dengan wajah.';
    if (m && ist && b.istirahat.daftar.length < b.istirahat.maks) tombol = '<div class="ks-tombol satu">' + tombol + tbl('ist-mulai', 'coffee', 'Mulai istirahat', true) + '</div>';      // absen masuknya lewat Scan QR
  }
  if (j.tukar && !(m && p)) ket = 'Tukar shift dengan ' + esc(j.tukar) + '. ' + (ket || '');
  return '<div class="ks-atas"><span>' + hariIndo(b.tgl) + ', ' + (+b.tgl.slice(8)) + ' ' + (jauh ? BLN : BULAN)[+b.tgl.slice(5, 7) - 1] + '</span>' + tanda + '</div>' + isi + (tombol || '') + (ket ? '<p class="ks-ket">' + ket + '</p>' : '');
}
/* rekaman masuk, istirahat, & pulang hari ini, dalam kalimat biasa */
function catatanHari(b) {
  var i = b.istirahat, baris = [['Masuk', b.masuk], ['Istirahat', i && i.daftar.length ? i : null], ['Pulang', b.pulang]].filter(function (x) { return x[1]; }); if (!baris.length) return '';
  return '<section class="kartu"><h2 class="sr">Catatan absen hari ini</h2><div class="daftar daftar-catat">' + baris.map(function (x) {
    if (x[1] === i) {
      var h = Istirahat.hitung(b, Jam.sekarang()), lupa = h.lupa || i.lupa, tunggu = i.daftar.some(function (y) { return y.tunggu; }) && !Istirahat.janji;
      return '<div><span class="avatar w-biru">' + ikon('coffee') + '</span><div class="isi"><b>Istirahat</b><small>' + jamUtuh(esc(h.lupa ? jamIstirahat(i).replace('sekarang', '?') : jamIstirahat(i))) + (lupa ? '. Jam selesainya tidak tercatat, minta HRD membetulkannya.' : '') + '</small></div><div class="ujung"><b class="num">' + h.menit + ' mnt</b>' +
        (tunggu ? lencana('menunggu', 'Belum terkirim') : h.lewat ? lencana('terlambat', 'Lewat ' + h.lewat + ' mnt') : lupa ? lencana('tidak_ditutup', 'Belum diakhiri') : '') + '</div></div>';
    }
    var r = x[1], cara = r.tunggu ? 'Tersimpan di HP ini' : (r.luring ? 'Tanpa sinyal, ' : '') + { WAJAH: (r.luring ? 'wajah' : 'Wajah') + (r.skor !== null ? ' cocok ' + r.skor + '%' : ' cocok'), QR: 'Scan QR di pos', MANUAL: 'Dicatat petugas pos', VERIFIKASI: 'Menunggu verifikasi HRD', KOREKSI: 'Hasil koreksi', IMPOR: 'Data impor' }[r.metode];
    var warna = r.status === 'terlambat' || r.tunggu ? 'w-kuning' : r.status === 'ditandai' ? 'w-jingga' : 'w-hijau';
    return '<div><span class="avatar ' + warna + '">' + ikon(r.tunggu ? 'hourglass' : x[0] === 'Masuk' ? 'check' : 'log-out') + '</span><div class="isi"><b>Absen ' + x[0].toLowerCase() + '</b><small>' + esc([cara, r.jarak !== null ? angka(r.jarak, 0) + '\u00a0m dari kantor' : ''].filter(Boolean).join(', ')) + '</small></div>' +
      '<div class="ujung"><b class="num">' + r.jam + '</b>' + (r.status === 'terlambat' ? lencana('terlambat', 'Telat ' + r.telat + ' mnt') : r.status !== 'valid' ? lencana(r.status, r.tunggu ? 'Belum terkirim' : r.luring && r.status === 'ditandai' ? 'Ditinjau HRD' : null) : '') + '</div></div>'; }).join('') + '</div></section>';
}
/* hari kerja lalu yang ada absen masuk tanpa absen pulang (dari server 1.7.0): jam kerjanya belum terhitung, jadi ditawarkan koreksi selagi masih boleh */
function kotakLupaPulang(b) {
  var l = b.lupaPulang, x = l && l.hari[0]; if (!x || Gudang.getItem('sa_tutup_pulang') === Sesi.me.id + '|' + x.tgl) return ''; var n = l.hari.length - 1;
  return '<div class="peringatan-kotak kotak-luring" id="lupa-pulang">' + ikon('log-out') + '<div><b>' + (x.tgl === tambahHari(tglLokal(Jam.sekarang(), Jam.zona), -1) ? 'Kemarin' : hariIndo(x.tgl) + ', ' + tglIndo(x.tgl)) + ' belum ada absen pulang.</b> Anda absen masuk pukul ' + x.masuk + (x.jam_pulang ? ', jadwal pulang ' + x.jam_pulang : '') + '.' +
    (n ? ' ' + n + ' hari lain juga belum lengkap, lihat <a href="#/riwayat">Riwayat</a>.' : '') + (l.koreksi ? '' : ' Hubungi HRD untuk membetulkannya.') +
    '<div class="aksi-kotak">' + (l.koreksi ? '<a class="btn btn-garis btn-kecil" href="#/pengajuan?baru=koreksi&tgl=' + x.tgl + '">' + ikon('history') + 'Ajukan koreksi</a>' : '') + '<button type="button" class="btn btn-hantu btn-kecil" data-aksi="tutup-pulang" data-tgl="' + x.tgl + '">Tutup</button></div></div></div>';
}
/* Senin sampai Minggu: yang sudah lewat dari riwayat, yang akan datang dari jadwal. riw & jad boleh null (gagal dimuat) */
function mingguIni(b, riw, jad) {
  var senin = tambahHari(b.tgl, -((new Date(b.tgl + 'T12:00:00Z').getUTCDay() + 6) % 7)), catat = {}, rencana = {};
  riw.forEach(function (r) { (r ? r.hari : []).forEach(function (h) { catat[h.tgl] = h; }); }); (jad ? jad.hari : []).forEach(function (h) { rencana[h.tgl] = h; });
  var rupa = { menunggu: ['telat', 'hourglass'], hadir: ['hadir', 'check'], terlambat: ['telat', 'clock'], ditandai: ['tandai', 'flag'], izin: ['izin', 'file-text'], cuti: ['izin', 'palmtree'], alpa: ['alpa', 'x'], libur: ['libur', ''] };
  return '<ul class="minggu">' + [0, 1, 2, 3, 4, 5, 6].map(function (n) {
    var t = tambahHari(senin, n), kini = t === b.tgl, h = catat[t], x = rencana[t], kode = kini ? b.status : h ? h.kode : '', r = rupa[kode], ket = r ? (kini ? b.label : h.label) : kini ? 'hari ini, belum absen' : '';
    if (!r && !kini && t > b.tgl && x) { if (x.cuti) { r = rupa.cuti; ket = x.cuti; } else if (!x.kerja) { r = rupa.libur; ket = x.libur || 'Libur'; } else ket = 'jadwal ' + x.jam; }
    return '<li class="' + (r ? r[0] : kini ? 'belum' : 'nanti') + (kini ? ' kini' : '') + '"' + (kini ? ' aria-current="date"' : '') + '><small aria-hidden="true">' + hariIndo(t).slice(0, 3) + '</small><span aria-hidden="true">' + (r && r[1] ? ikon(r[1]) : +t.slice(8)) + '</span><i class="sr">' + hariIndo(t) + ' ' + (+t.slice(8)) + (ket ? ': ' + esc(ket) : '') + '</i></li>';
  }).join('') + '</ul>';
}
Router.daftar('beranda', {
  judul: 'Beranda', kerangka: 'beranda', polling: true,
  muat: function () { return [['beranda.data', {}]]; },
  // kunci yang sama dengan halaman Riwayat & Jadwal, jadi datanya dipakai bersama
  susulan: function () {
    var t = tglLokal(Jam.sekarang(), Jam.zona), senin = tambahHari(t, -((new Date(t + 'T12:00:00Z').getUTCDay() + 6) % 7)), out = [['jadwal.saya', { hari: 28 }], ['absen.riwayat', { bulan: t.slice(0, 7) }]];
    if (senin.slice(0, 7) !== t.slice(0, 7)) out.push(['absen.riwayat', { bulan: senin.slice(0, 7) }]);
    return out;
  },
  render: function (ctx) {
    return ctx.data().then(function (h) {
      if (ctx.basi()) return;
      var asal = Luring.timpa(h[0]), b = Istirahat.timpa(asal), me = Sesi.me, z = b.zona || Jam.zona, jenis = b.berikut, bl = b.bulan;
      Kabar.selaras(b.kabar); selarasAjakan(b.ajakan); if (b.dokumen) selarasDokumen(b.dokumen.ulang.length); if (b.surat !== undefined) selarasSurat(b.surat); if (b.pinjaman !== undefined) selarasPinjaman(b.pinjaman);
      if (ctx.st.jarakUntuk !== (b.cabang && b.cabang.nama)) { ctx.st.jarak = null; ctx.st.jarakUntuk = b.cabang && b.cabang.nama; }
      var jarak = function () { return ctx.st.jarak === undefined ? null : ctx.st.jarak; };
      var punya = (Sesi.boot && Sesi.boot.menu) || [], baru = [['Kunjungan', 'route', 'jingga', 'kunjungan'], ['Klaim', 'receipt', 'hijau', 'klaim'], ['Slip gaji', 'wallet', 'kuning', 'slip']].filter(function (x) { return punya.indexOf(x[3]) > -1; });
      var menu = [['Izin', 'clipboard-list', 'biru', 'pengajuan?baru=izin'], ['Cuti', 'palmtree', 'hijau', 'pengajuan?baru=cuti'], ['Lembur', 'timer', 'ungu', 'pengajuan?baru=lembur'], ['Koreksi', 'history', 'jingga', 'pengajuan?baru=koreksi'],
        ['Jadwal', 'calendar-days', 'kuning', 'jadwal'], ['Riwayat', 'file-text', 'biru', 'riwayat'], ['Kartu QR', 'qr-code', 'abu', 'profil?lihat=qr'], ['Profil', 'circle-user-round', 'mawar', 'profil']];
      // selalu delapan ubin. Menu baru menggantikan yang sudah punya jalan lain: Riwayat dan Profil ada di navigasi, Koreksi ada di Riwayat dan Pengajuan
      if (baru.length) { var ubin = function (n) { return menu.filter(function (x) { return x[0] === n; })[0]; }, lama = ['Jadwal', 'Kartu QR', 'Koreksi', 'Riwayat', 'Profil'].map(ubin); menu = ['Izin', 'Cuti', 'Lembur'].map(ubin).concat(baru, lama).slice(0, 8); }
      var kotak = Luring.kotak() + kotakAjakan(b.ajakan) + kotakLupaPulang(b) + kotakSurat(b.surat) + kotakPinjaman(b.pinjaman), pernah = b.masuk || bl.hadir + bl.terlambat + bl.ditandai > 0;
      if (!(b.surat || b.pinjaman) || kotak.split('kotak-luring').length < 3) kotak += kotakKabar(b.kabar);      // surat dari HRD dan pinjaman yang harus dijawab lebih penting daripada pengumuman
      // paling banyak dua kotak di atas kartu absen; sisanya tetap ditandai di lonceng dan menu Profil
      if (kotak.split('kotak-luring').length < 3) kotak += kotakDokumen(b.dokumen, false);
      // ajakan: satu saja, dan hanya bila tidak ada hal lain yang lebih penting. Notifikasi dulu (sekali ketuk, untuk yang sudah pernah absen), sesudah itu dokumen
      if (!kotak && b.wajah === 'aktif' && b.perangkat !== 'menunggu') kotak = (pernah && NotifHP.ajakan()) || kotakDokumen(b.dokumen, true);
      ctx.el.innerHTML = '<div class="hal-beranda"><header class="sapa-kepala"><a class="sapa-foto" href="#/profil" aria-label="Profil saya">' + avatar(me.nama, 'besar') + '</a><div class="sapa-teks"><h1><span>' + sapaan() + ',</span> ' + esc(me.nama.split(' ')[0]) + '</h1><p>' + esc([me.departemen, b.cabang && b.cabang.nama].filter(Boolean).join(' · ') || 'NIK ' + me.nik) + '</p></div>' +
        '<div class="sapa-aksi hanya-hp">' + tombolInstal() + '<button type="button" class="btn btn-ikon lonceng" data-aksi="notif" aria-label="Notifikasi">' + ikon('bell') + '<span class="bdg"' + ($('#bdg-lonceng').hidden ? ' hidden' : '') + '></span></button></div></header>' +
        kotak + (b.perangkat === 'menunggu' ? '<div class="info-kotak" style="margin-bottom:16px">' + ikon('smartphone') + '<div><b>HP ini menunggu persetujuan HRD.</b> Anda bisa absen setelah disetujui.</div></div>' : '') +
        '<div class="kisi-beranda"><div class="kol"><section class="kartu-shift" id="kartu-shift" aria-label="Absensi hari ini">' + kartuShift(b, Jam.sekarang(), jarak()) + '</section>' +
        '<nav class="ubin-menu" aria-label="Menu cepat">' + menu.map(function (x) { return '<a href="#/' + x[3] + '"><span class="w-' + x[2] + '">' + ikon(x[1]) + '</span>' + x[0] + '</a>'; }).join('') + '</nav><div id="catat-hari">' + catatanHari(b) + '</div></div>' +
        '<div class="kol"><section class="kartu"><div class="kartu-kepala"><h2>Minggu ini</h2><a href="#/riwayat" class="kecil tebal tautan-sentuh">Riwayat</a></div><div class="kartu-isi"><div id="minggu-ini"><div class="skel" style="height:62px;border-radius:12px"></div></div>' +
        '<p class="ringkas-bulan"><span class="rb-bulan">' + BULAN[+b.tgl.slice(5, 7) - 1] + ':</span> ' + [[bl.hadir + bl.terlambat + bl.ditandai, 'hadir'], [bl.terlambat, 'terlambat'], [bl.izin + bl.cuti, 'izin atau cuti']].map(function (x) { return '<span><b>' + x[0] + '</b> ' + x[1] + '</span>'; }).join('') + '</p></div></section>' +
        '<a class="kartu kartu-cuti" href="#/pengajuan?baru=cuti"><span class="avatar w-hijau">' + ikon('palmtree') + '</span><span class="isi"><small>Sisa cuti ' + esc(b.saldo.tahun) + '</small><b>' + b.saldo.sisa + ' <i>dari ' + b.saldo.jatah + ' hari</i></b><small>' + (b.menunggu ? b.menunggu + ' pengajuan menunggu persetujuan' : 'Tidak ada pengajuan yang menunggu') + '</small></span>' + ikon('chevron-right') + '</a></div></div></div>';
      ctx.aksi(NotifHP.aksi()); ctx.aksi({ absen: function () { Router.ke('#/absen?jenis=' + jenis); }, 'ist-mulai': function (t) { Istirahat.tekan(t, b, 'mulai'); }, 'ist-selesai': function (t) { Istirahat.tekan(t, b, 'selesai'); }, 'daftar-wajah': function () { Router.ke('#/daftar-wajah'); }, notif: function () { Shell.panelNotif(); },
        'kirim-luring': function (b) { sibuk(b, Luring.kirim(true)); }, 'tutup-luring': function (b) { Luring.ubah(b.dataset.id, null); b.closest('.kotak-luring').remove(); },
        'tunda-dok': function (b) { try { Gudang.setItem('sa_tunda_dok', Sesi.me.id + '|' + (Jam.sekarang() + 7 * 864e5)); } catch (e) { } b.closest('.kotak-luring').remove(); Toast.info('Bisa dilengkapi kapan saja di menu Profil, bagian Dokumen.'); },
        'tutup-pulang': function (b) { try { Gudang.setItem('sa_tutup_pulang', Sesi.me.id + '|' + b.dataset.tgl); } catch (e) { } b.closest('.kotak-luring').remove(); } });
      if (Kabar.belum().length) Data.prefetch([['pengumuman.saya', {}]]);                               // supaya tetap bisa dibuka saat sinyal hilang
      ctx.nanti(function () {
        // digambar ulang hanya bila isinya berubah (tiap menit); fokus tombol dikembalikan
        var gambar = function () {
          var e = $('#kartu-shift', ctx.el); if (!e || Istirahat.menahan) return; var baru = kartuShift(b, Jam.sekarang(), jarak()); if (e._isi === baru) return;
          var fokus = e.contains(document.activeElement); e.innerHTML = e._isi = baru; if (fokus) { var t = $('button', e); if (t) t.focus(); }
        };
        Istirahat.gambar = b.istirahat ? function () { if (!document.contains(ctx.el)) return; var e = Data.c[Data.kunci('beranda.data', {})], s = e && e.d; if (s && s.tgl === asal.tgl && s.istirahat) asal = Object.assign({}, asal, { istirahat: s.istirahat }); b = Istirahat.timpa(asal); gambar(); $('#catat-hari', ctx.el).innerHTML = catatanHari(b); } : null;
        clearInterval(Router._jamB); Router._jamB = setInterval(function () { if (!document.contains(ctx.el)) return clearInterval(Router._jamB); gambar(); }, 1000);
        ctx.susulan().then(function (s) { var e = $('#minggu-ini', ctx.el); if (e) e.innerHTML = mingguIni(b, s.slice(1), s[0]); });
        // jarak ke kantor bila izin lokasi sudah diberikan (tanpa memunculkan dialog izin)
        if (b.cabang && !b.masuk && navigator.permissions && navigator.geolocation) navigator.permissions.query({ name: 'geolocation' }).then(function (p) {
          if (p.state !== 'granted') return;
          navigator.geolocation.getCurrentPosition(function (pos) { ctx.st.jarak = haversine(pos.coords.latitude, pos.coords.longitude, b.cabang.lat, b.cabang.lng); gambar(); }, function () { }, { maximumAge: 60000, timeout: 8000 });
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
      '<div class="atas"><button class="tutup" data-k="tutup" aria-label="Tutup">' + ikon('x') + '</button><span class="chip-k" id="k-gps">' + ikon('map-pin', 'ik-k') + 'Mencari GPS…</span><span class="chip-k warn" id="k-putus" hidden>' + ikon('wifi-off', 'ik-k') + 'Tanpa sinyal</span><span class="chip-k" id="k-jam">' + ikon('clock', 'ik-k') + jamLokal(Jam.sekarang(), Jam.zona, true) + '</span></div>' +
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
        tombol: (k === 'BELUM_DAFTAR_WAJAH' ? '<button class="btn btn-primer btn-besar" data-h="wajah">Daftarkan wajah</button>' : '<button class="btn btn-primer btn-besar" data-h="ulang">' + ikon('rotate-ccw') + 'Coba Lagi</button>') +
          (k === 'MODEL' || k === 'KAMERA' ? kirimManualUI : '') + '<button class="btn btn-hantu" data-h="beranda">Ke Beranda</button>' });
    };
    // langkah 0: status hari ini
    Q('beranda.data').then(function (b) {
      if (!s.aktif) return; b = Luring.timpa(b);
      if (b.wajah !== 'aktif') throw Object.assign(new Error('Daftarkan wajah Anda terlebih dahulu sebelum absen.'), { kode: 'BELUM_DAFTAR_WAJAH' });
      s.jenis = ctx.q.jenis === 'pulang' || b.berikut === 'pulang' ? 'pulang' : 'masuk';
      if (b.berikut === 'selesai') { hasilLayar({ warna: 'u-hijau', ikon: 'check-circle-2', judul: 'Absensi hari ini selesai', pesan: 'Anda sudah absen masuk dan pulang hari ini.', tombol: '<button class="btn btn-primer btn-besar" data-h="beranda">Ke Beranda</button>' }); return; }
      setInstr(s.jenis === 'masuk' ? 'Absen masuk' : 'Absen pulang', 'Menyiapkan kamera', 'Izinkan akses kamera dan lokasi bila diminta', 'camera', .05);
      // GPS, Wajah, dan Liveness ada di js/wajah.js yang dimuat malas: jangan dipakai sebelum berkas itu siap
      // (tombol Absen bisa diketuk segera, atau halaman dibuka lewat pintasan "Absen sekarang").
      var gagalModel = function (e) { throw Object.assign(e, { kode: 'MODEL' }); };
      var modul = muatSkrip('js/wajah.js').then(function () { if (s.aktif) GPS.mulai(function (g, err) { if (!s.aktif) return; perbaruiGps(g, err); }); }, gagalModel);
      return Promise.all([
        mintaMulai(),
        modul.then(function () { return Wajah.siapkan(function (t, p) { if (s.aktif && !s.kamSiap) setInstr('Persiapan', 'Memuat pengenal wajah', t, 'loader', p / 100 * .6); }).catch(gagalModel); }),
        modul.then(function () { if (s.aktif) return Wajah.kameraMulai(video); })
      ]).then(function (r) {
        if (!s.aktif) return;
        s.mulai = r[0]; s.mulaiTs = Date.now(); if (s.mulai.luring) $('#k-putus', lap).hidden = false; s.kamSiap = true; s.live = new Liveness(s.mulai.tantangan); s.fase = 'posisi'; s.pas = 0;
        s.cabang = s.mulai.cabang; perbaruiGps(GPS.terbaik());
        $('#k-titik', lap).innerHTML = s.mulai.tantangan.map(function () { return '<i></i>'; }).join('');
        setInstr('Langkah 1 dari ' + (s.mulai.tantangan.length + 1), 'Posisikan wajah di oval', 'Pastikan wajah terlihat jelas, tanpa masker', 'scan-face', 0);
        loop();
      });
    }).catch(function (e) { if (s.aktif) { lap.style.display = 'none'; galatLayar(e); } });

    // tanpa sinyal, atau server terlalu lama menjawab padahal HP ini punya bekal: absen direkam di HP dulu
    function mintaMulai() {
      if (Luring.bisa() && navigator.onLine === false) return Promise.resolve().then(function () { return Luring.mulai(s.jenis); });
      var bisa = Luring.bisa();
      return API.panggil('absen.mulai', { waktu_klien: Date.now(), device: Perangkat.info() }, { diam: true, sekali: bisa, batasMs: !bisa ? 0 : API.putus ? 7000 : 15000 }).catch(function (e) { if (e.code !== 'JARINGAN' || MODE_DEMO || !Luring.aktif()) throw e; return Luring.mulai(s.jenis); });
    }
    function perbaruiGps(g, err) {
      var chip = $('#k-gps', lap); if (!chip) return;
      if (err && !g) { chip.className = 'chip-k bad'; chip.innerHTML = ikon('map-pin-off', 'ik-k') + err.pesan; if (err.kode === 'IZIN_GPS' && s.aktif) { s.galatGps = err; } return; }
      if (!g) return;
      var teks = 'Akurasi ' + Math.round(g.akurasi) + ' m', kls = 'ok';
      if (s.cabang && s.cabang.length) {
        var d = s.cabang.map(function (c) { return { c: c, d: haversine(g.lat, g.lng, c.lat, c.lng) }; }).sort(function (a, b) { return a.d - b.d; })[0];
        teks = jarakTeks(d.d) + ' dari kantor, akurasi ' + Math.round(g.akurasi) + '\u00a0m'; if (d.d > d.c.radius && !orangLapangan()) kls = 'bad'; s.jarakInfo = d;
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
        if (o.n > 1) setInstr('Perhatian', 'Lebih dari satu wajah', 'Pastikan hanya Anda yang terlihat di kamera', 'users');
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
      s.fase = 'kirim'; setInstr('Memproses', 'Memverifikasi wajah…', 'Mengambil data wajah dan foto bukti', 'loader', 1);
      Wajah.deskriptor(video).then(function (desc) {
        if (!s.aktif) return;
        if (!desc) { s.fase = 'akhir'; setInstr('Ulangi', 'Wajah kurang jelas', 'Hadap ke depan dan diam sejenak', 'scan-face'); s.loopT = setTimeout(loop, 200); return; }
        s.payload = { nonce: s.mulai.nonce, jenis: s.jenis, descriptor: desc, liveness: s.live.hasil(), foto: Wajah.foto(video, 480, .72), waktu_klien: Date.now(), device: Perangkat.info(), clientId: s.mulai.cadangan ? s.mulai.cadangan.nomor + '-0' : uid(16) };   // nomor cadangan: bila jawabannya hilang lalu dikirim lagi sebagai absen tanpa sinyal, server tahu ini absen yang sama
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
      setInstr('Lokasi', g ? 'Menunggu sinyal GPS lebih akurat' : 'Mencari lokasi GPS', g ? 'Akurasi saat ini ' + Math.round(g.akurasi) + ' m (maks. ' + maks + ' m). Pindah ke area terbuka.' : 'Pastikan GPS/lokasi aktif', 'map-pin', 1);
      if (lama > 25000 && g && !s.mulai.luring) return kirim(g);
      if (lama > (s.mulai.luring ? 120000 : 45000)) {   // tanpa bantuan internet, GPS butuh waktu lebih lama untuk mengunci satelit
        lap.style.display = 'none'; return galatLayar({ code: 'GPS_LEMAH', message: 'Lokasi GPS tidak didapat. Aktifkan GPS dan pindah ke area terbuka, lalu coba lagi.' }); }
      setTimeout(tungguGps, 1000);
    }
    function kirim(g) {
      s.payload.gps = { lat: g.lat, lng: g.lng, akurasi: g.akurasi, ts: g.ts, beda: g.ts - g.diterima, alt: g.alt, speed: g.speed };   // beda: jam satelit dibanding jam HP
      s.payload.waktu_klien = Date.now();   // dikirim ulang setelah koneksi putus: jam lama akan disangka jam HP yang salah
      if (s.mulai.luring) return simpanLuring(s.mulai, g, true);
      setInstr('Mengirim', 'Memverifikasi wajah dan lokasi…', 'Server memeriksa wajah, lokasi, dan waktu', 'loader', 1);
      API.panggil('absen.kirim', s.payload, { reqId: s.reqId, diam: true, batasMs: s.mulai.cadangan ? 30000 : 0 }).then(function (h) { tampilHasil(h); }, function (e) {
        if (e.code === 'JARINGAN' && s.aktif && s.mulai.cadangan) return simpanLuring(Object.assign({ ke: 0, tgl: s.mulai.tgl }, s.mulai.cadangan), g);
        if (e.code === 'JARINGAN' && Date.now() - s.mulaiTs < 270000) {              // tahan & kirim ulang otomatis (reqId sama, idempoten)
          setInstr('Terputus', 'Tidak ada koneksi', 'Absensi akan dikirim otomatis saat koneksi kembali…', 'wifi-off', 1);
          s.online = function () { if (s.aktif) kirim(g); }; window.addEventListener('online', s.online, { once: true });
          setTimeout(function () { if (s.aktif && s.fase === 'kirim' && navigator.onLine) kirim(g); }, 6000); return;
        }
        lap.style.display = 'none'; galatLayar(e);
      });
    }
    /* simpan di HP. coba: sinyal mungkin sudah kembali selama merekam, jadi kirim sekali dulu sebelum menampilkan "belum terkirim" */
    function simpanLuring(m, g, coba) {
      var d = s.cabang.map(function (c) { return { c: c, d: haversine(g.lat, g.lng, c.lat, c.lng) }; }).sort(function (a, b) { return a.d - b.d; })[0], x;
      if (d && !orangLapangan() && d.d > d.c.radius + Math.min(g.akurasi, d.c.radius)) { lap.style.display = 'none'; return galatLayar({ code: 'JAUH', message: 'Anda berada ' + jarakTeks(d.d) + ' dari ' + d.c.nama + ' (batas ' + d.c.radius + ' m). Dekati lokasi lalu coba lagi.' }); }
      try { x = Luring.simpan(m, s.payload, d); } catch (e) { lap.style.display = 'none'; return galatLayar(e); }
      var tersimpan = function () {
        if (!s.aktif) return; lap.style.display = 'none'; if (navigator.vibrate) navigator.vibrate(60);
        var tgl = tglLokal(x.batas, Jam.zona);
        hasilLayar({ warna: 'u-kuning', ikon: 'wifi-off', judul: 'Absen ' + x.jenis + ' tersimpan di HP', pesan: 'Belum ada sinyal. Absen dikirim sendiri saat ada sinyal dan aplikasi ini terbuka, paling lambat ' + hariIndo(tgl) + ' pukul ' + jamLokal(x.batas, Jam.zona) + '.',
          ringkas: '<div class="baris" style="margin-bottom:8px"><img class="foto-hasil" src="' + s.fotoLokal + '" width="84" height="84" alt="Foto bukti absensi"><div><b style="font-size:24px" class="num">' + x.jam + '</b><div class="redup kecil">' + tglIndo(x.tgl, true) + '</div></div></div>' +
            (d ? '<div class="baris-antara"><span class="redup">Lokasi</span><b style="text-align:right">' + jarakTeks(d.d) + ' dari ' + esc(d.c.nama) + '</b></div>' : '') + '<div class="baris-antara"><span class="redup">Status</span>' + lencana('menunggu', 'Belum terkirim') + '</div>',
          tombol: '<button class="btn btn-primer btn-besar" data-h="beranda">Ke Beranda</button>' });
      };
      if (!coba || navigator.onLine === false) return tersimpan();
      setInstr('Mengirim', 'Mencoba mengirim absen…', 'Sudah tersimpan di HP, jadi tidak akan hilang', 'loader', 1);
      Luring._satu(x, 20000).then(function (r) { if (!s.aktif) return; if (r[0] === 'terkirim' && !r[1].ganda) return tampilHasil(r[1]); if (r[0] === 'gagal') { Luring.ubah(x.id, null); lap.style.display = 'none'; return r[1].status === 'ditolak' ? tampilHasil(r[1]) : galatLayar(r[1]); } if (r[0] === 'terkirim') return galatLayar({ code: 'DUPLIKAT', message: r[1].pesan }); tersimpan(); });
    }
    function tampilHasil(h) {
      if (!s.aktif) return; lap.style.display = 'none';
      Luring.hasil(h); Data.setelahTulis(); Luring.siapkan(); if (navigator.vibrate) navigator.vibrate(h.status === 'ditolak' ? [80, 60, 80] : 60);
      var cfg = { valid: ['u-hijau', 'check', h.jenis === 'pulang' ? 'Absen pulang berhasil' : 'Absen masuk berhasil'], terlambat: ['u-kuning', 'clock', 'Absen masuk tercatat'], pulang_cepat: ['u-biru', 'log-out', 'Absen pulang tercatat'],
        ditandai: ['u-oranye', 'shield-alert', 'Absensi perlu ditinjau HRD'], ditolak: ['u-merah', 'x', 'Absensi ditolak'] }[h.status];
      var ringkas = h.status === 'ditolak' ? '' : '<div class="baris" style="margin-bottom:8px"><img class="foto-hasil" src="' + s.fotoLokal + '" width="84" height="84" alt="Foto bukti absensi"><div><b style="font-size:24px" class="num">' + esc(h.waktu) + '</b><div class="redup kecil">' + tglIndo(h.tgl, true) + '</div></div></div>' +
        '<div class="baris-antara"><span class="redup">Lokasi</span><b style="text-align:right">' + jarakTeks(h.jarak) + ' dari ' + esc(h.cabang) + '</b></div><div class="baris-antara"><span class="redup">Skor wajah</span><b>' + h.skor_wajah + '%</b></div>' +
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
        '<div class="baris" style="margin-bottom:14px"><span class="avatar besar w-biru">' + ikon('shield-check', 'ik-b') + '</span><div><div class="label-kecil">Langkah 1 dari 2</div><h1 class="judul-sedang">Persetujuan data biometrik</h1></div></div>' +
        '<p class="redup">Sesuai UU Pelindungan Data Pribadi No. 27 Tahun 2022, kami meminta persetujuan Anda sebelum memproses data wajah.</p>' +
        '<ul style="padding-left:18px;margin:14px 0;line-height:1.8">' +
        '<li><b>Tujuan:</b> memastikan absensi dilakukan oleh Anda sendiri (mencegah titip absen).</li>' +
        '<li><b>Yang disimpan:</b> kode numerik wajah (deskriptor) yang <b>dienkripsi</b>, serta satu foto referensi untuk peninjauan HRD.</li>' +
        '<li><b>Foto absensi</b> disimpan sebagai bukti di folder privat perusahaan dan dihapus otomatis sesuai masa retensi.</li>' +
        '<li><b>Akses:</b> hanya HRD/atasan yang berwenang. Pendaftaran, penghapusan, dan setiap keputusan atas absensi Anda tercatat di audit log.</li>' +
        '<li><b>Hak Anda:</b> boleh menolak, atau menarik persetujuan dan meminta data wajah dihapus kapan saja lewat HRD. Tanpa data wajah, absen dilakukan dengan scan QR oleh petugas.</li></ul>' +
        '<label class="centang" style="margin:18px 0"><input type="checkbox" id="w-setuju"><span>Saya telah membaca dan <b>menyetujui</b> pemrosesan data biometrik wajah saya untuk keperluan absensi.</span></label>' +
        '<button class="btn btn-primer btn-besar btn-blok" id="w-lanjut" disabled>' + ikon('scan-face') + 'Lanjut pindai wajah</button></div></div></div>';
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
        '<nav class="pilih-bulan" aria-label="Pilih bulan">' + daftarBulan.map(function (b) { return '<a class="chip ' + (b === pilih ? 'aktif' : '') + '"' + (b === pilih ? ' aria-current="true"' : '') + ' href="#/riwayat?bulan=' + b + '" aria-label="' + bulanIndo(b) + '"><span>' + BLN[+b.slice(5, 7) - 1] + '<span class="lbr"> ' + b.slice(0, 4) + '</span></span></a>'; }).join('') + '</nav>' +
        '<div class="kisi k4 kpi-strip" style="margin-bottom:16px">' + [['Hadir', hit.hadir + hit.terlambat + hit.ditandai, 'u-hijau', 'check'], ['Terlambat', hit.terlambat, 'u-kuning', 'clock'], ['Izin / Cuti', hit.izin + hit.cuti, 'u-biru', 'file-text'], ['Alpa', hit.alpa, 'u-merah', 'x']].map(function (x) {
          return '<div class="kartu kpi"><div class="atas">' + x[0] + '<span class="ubin ' + x[2] + '">' + ikon(x[3]) + '</span></div><div class="nilai">' + x[1] + '</div></div>'; }).join('') + '</div>' +
        (hit.telat_menit ? '<div class="info-kotak" style="margin-bottom:16px">' + ikon('clock') + '<div>Total keterlambatan bulan ini <b>' + hit.telat_menit + ' menit</b>.</div></div>' : '') +
        '<div class="kartu"><div class="daftar" id="daftar-riw">' + (r.hari.length ? r.hari.map(function (x) {
          var ada = x.masuk || x.pulang, libur = x.kode === 'libur' && !ada, kerja = !libur && x.kode !== 'izin' && x.kode !== 'cuti';
          // tanpa rekaman jam: tulis artinya, bukan "--:-- → --:--". Hari libur cukup keterangannya, tanpa lencana
          var judul = ada ? '<b class="num">' + (x.masuk ? x.masuk.jam : '--:--') + ' → ' + (x.pulang ? x.pulang.jam : '--:--') + '</b>'
            : '<b>' + esc(libur ? x.ket || 'Hari libur' : x.kategori ? x.label + ' ' + x.kategori.toLowerCase() : x.kode === 'belum' ? 'Hari ini' : x.kode === 'alpa' ? 'Tidak ada absen' : x.label) + '</b>';
          var ist = x.istirahat, ket = [kerja && x.jadwal ? 'Jadwal ' + x.jadwal : '', ist ? 'istirahat ' + (ist.lupa && !ist.menit ? 'belum diakhiri' : ist.menit + ' menit') : '', x.ditolak ? x.ditolak + ' percobaan ditolak' : ''].filter(Boolean).join(', ');
          return '<div class="riw-item"><button type="button" class="baris-klik baris-status' + (libur ? ' riw-libur' : '') + '" data-aksi="buka" data-tgl="' + x.tgl + '" aria-expanded="false"><span class="riw-tgl"><b class="num">' + (+x.tgl.slice(8)) + '</b><small>' + hariIndo(x.tgl).slice(0, 3) + '</small></span>' +
            '<span class="isi">' + judul + (ket ? '<small>' + esc(ket) + '</small>' : '') + '</span>' +
            (libur ? '' : lencana(x.kode, x.masuk && x.masuk.telat ? 'Telat ' + x.masuk.telat + ' mnt' : x.label)) + '</button><div class="detail-riw" hidden></div></div>';
        }).join('') : kosong('calendar', 'Belum ada riwayat', 'Belum ada catatan absensi pada bulan ini.')) + '</div></div></div>';
      ctx.aksi({ buka: function (el) {
        var det = el.parentElement.querySelector('.detail-riw'), x = r.hari.filter(function (z) { return z.tgl === el.dataset.tgl; })[0]; if (!x) return;
        if (!det.hidden) { det.hidden = true; el.setAttribute('aria-expanded', 'false'); return; } det.hidden = false; el.setAttribute('aria-expanded', 'true');
        var blok = function (rk, label) { return rk ? '<div style="flex:1"><div class="foto-banding" style="grid-template-columns:1fr"><figure><div class="bingkai" style="aspect-ratio:1" data-foto="' + rk.id + '">' + (rk.foto ? ikon('image') : ikon('image-off')) + '</div><figcaption>' + label + ' ' + rk.jam + '</figcaption></figure></div>' +
          '<div class="kecil redup" style="text-align:center">' + (rk.jarak !== null ? angka(rk.jarak, 0) + '\u00a0m' : '') + (rk.skor !== null ? ' · wajah ' + rk.skor + '%' : '') + (rk.metode && rk.metode !== 'WAJAH' ? ' · ' + (rk.metode === 'KOREKSI' ? 'hasil koreksi' : rk.metode) : '') + (rk.luring ? ' · tanpa sinyal' : '') + '</div></div>' : ''; };
        det.innerHTML = '<div class="baris" style="align-items:flex-start">' + blok(x.masuk, 'Masuk') + blok(x.pulang, 'Pulang') + (!x.masuk && !x.pulang ? '<span class="redup kecil">Tidak ada rekaman absen.</span>' : '') + '</div>' + (x.istirahat ? '<p class="kecil ist-riw">' + ikon('coffee', 'ik-k') + '<span>Istirahat ' + jamUtuh(esc(jamIstirahat(x.istirahat))) + (x.istirahat.lewat ? '. <b>Lewat ' + x.istirahat.lewat + ' menit</b> dari jatah ' + x.istirahat.jatah + ' menit' : '') + (x.istirahat.lupa ? '. Jam selesainya tidak tercatat, minta HRD membetulkannya' : '') + '.</span></p>' : '') +
          (r.koreksiDari && x.tgl >= r.koreksiDari && x.kode !== 'izin' && x.kode !== 'cuti' ? '<div style="padding-top:10px"><a class="btn btn-kecil btn-garis" href="#/pengajuan?baru=koreksi&tgl=' + x.tgl + '">' + ikon('history') + 'Ajukan koreksi absen</a></div>' : '');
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
      // jam masuk tidak muat di kotak tanggal pada HP, jadi tiap shift diberi titik berwarna yang dijelaskan di legenda
      var warnaShift = ['var(--teks-2)', 'var(--c-ungu)', 'var(--c-hijau)', 'var(--c-oranye)'], shift = [], sebut = function (x) { return (x.shift ? x.shift + ' ' : '') + x.jam; };
      r.hari.forEach(function (x) { if (x.kerja && !x.cuti && !x.libur && shift.indexOf(sebut(x)) < 0) shift.push(sebut(x)); });
      ctx.el.innerHTML = '<div class="hal-sempit"><div class="kepala-hal"><div><h1>Jadwal Saya</h1><p>' + esc(r.cabang) + '</p></div></div>' +
        '<div class="kisi k-1-2"><section class="kartu kartu-isi"><div class="label-kecil">Shift Anda</div>' + (s ? '<h2 class="judul-sedang" style="margin:6px 0 2px">' + esc(s.nama) + '</h2>' + (r.rotasi && r.rotasi.length ? '<p class="redup kecil" style="margin:0 0 6px">Bergilir tiap minggu: ' + r.rotasi.map(esc).join(' → ') + '</p>' : '') + '<div class="num" style="font-size:28px;font-weight:700">' + s.jam_masuk + ' – ' + s.jam_pulang + '</div>' +
        '<div class="redup kecil" style="margin:6px 0 14px">Toleransi keterlambatan ' + s.toleransi + ' menit</div><div class="hari-pilih">' + ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map(function (d, i) { return '<label><input type="checkbox" disabled ' + (s.hari_kerja.indexOf(i + 1) > -1 ? 'checked' : '') + '><span>' + d + '</span></label>'; }).join('') + '</div>'
          : '<h2 class="judul-sedang" style="margin-top:6px">Fleksibel</h2><p class="redup">Belum ada shift tetap. Hubungi HRD bila perlu.</p>') + '</section>' +
        '<section class="kartu kartu-isi"><div class="baris-antara baris-wrap" style="margin-bottom:12px;gap:4px 12px"><h2>4 minggu ke depan</h2>' + legenda(shift.map(function (n, i) { return [n, warnaShift[i % 4]]; }).concat([['Libur', 'var(--bahaya)'], ['Cuti atau izin', 'var(--tautan)']])) + '</div>' +
        '<div class="kalender">' + ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map(function (d) { return '<div class="h">' + d + '</div>'; }).join('') + '<div></div>'.repeat(geser) +
        r.hari.map(function (x) { return '<div class="t ' + (x.cuti ? 'cuti' : !x.kerja ? 'libur' : '') + (x.tgl === hariIni ? ' hari-ini' : '') + '" title="' + esc(tglIndo(x.tgl) + ' · ' + (x.cuti || x.libur || (x.kerja ? sebut(x) : 'Libur')) + (x.tukar ? ' · tukar dengan ' + x.tukar : '')) + '">' + (+x.tgl.slice(8)) + (x.cuti ? '<small>Cuti</small>' : x.libur ? '<small>Libur</small>'
          : x.kerja ? '<small aria-hidden="true"><span class="titik" style="background:' + warnaShift[shift.indexOf(sebut(x)) % 4] + '"></span><span class="jam">' + (/^\d/.test(x.jam) ? x.jam.slice(0, 5) : '') + '</span></small><span class="sr">' + esc(sebut(x)) + '</span>' : '') + (x.tukar ? '<span class="tk-tanda" aria-hidden="true">' + ikon('repeat') + '</span><span class="sr">, tukar dengan ' + esc(x.tukar) + '</span>' : '') + '</div>'; }).join('') + '</div>' +
        (r.tukar && r.tukar.aktif ? '<div class="ajak-tukar"><p>Perlu masuk di jam atau hari lain? Ajak rekan bertukar.</p><a class="btn btn-garis" href="#/pengajuan?baru=tukar">' + ikon('repeat') + 'Tukar shift</a></div>' : '') + '</section></div>' +
        '<div class="kartu" style="margin-top:16px"><div class="kartu-kepala"><h2>' + (r.hari.some(function (x) { return x.tukar; }) ? 'Libur, cuti, dan tukar shift' : 'Hari libur & cuti mendatang') + '</h2></div><div class="daftar">' + (r.hari.filter(function (x) { return x.libur || x.cuti || x.tukar; }).map(function (x) {
          var tk = x.tukar && !x.cuti && !x.libur;
          return '<div><span class="avatar">' + ikon(tk ? 'repeat' : x.cuti ? 'palmtree' : 'calendar-x', 'ik-k') + '</span><div class="isi"><b>' + esc(tk ? 'Tukar shift dengan ' + x.tukar : x.cuti || x.libur) + '</b><small>' + hariIndo(x.tgl) + ', ' + tglIndo(x.tgl, true) + (tk ? '. ' + (x.kerja ? 'Masuk ' + jamUtuh(esc(sebut(x))) : 'Libur') : '') + '</small></div></div>'; }).join('') || '<div class="redup">Tidak ada dalam 4 minggu ke depan.</div>') + '</div></div></div>';
    });
  }
});

/* ---------- PENGAJUAN ---------- */
/* sebutan pengajuan yang dipakai halaman karyawan & persetujuan */
function judulPengajuan(x) { return x.jenis === 'tukar' ? x.kategori : x.jenis === 'lembur' ? 'Lembur' : x.jenis === 'koreksi' ? 'Koreksi absen' : (x.jenis === 'izin' || x.jenis === 'jam' ? 'Izin ' : 'Cuti ') + String(x.kategori).toLowerCase(); }
function durasiPengajuan(x) { return x.jenis === 'tukar' ? x.hari.length + ' hari' : x.jenis === 'lembur' ? angka(x.durasi) + ' jam' : x.jenis === 'jam' ? angka(x.durasi, 2) + ' jam' : x.jenis === 'koreksi' ? x.kategori : x.durasi + ' ' + (x.satuan || 'hari kerja'); }
function ikonPengajuan(j) { return { izin: 'file-text', jam: 'clock', cuti: 'palmtree', lembur: 'timer', koreksi: 'history', tukar: 'repeat' }[j] || 'file-text'; }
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
      // pengajuan orang lain yang mengajak saya ikut tampil di sini. Yang masih bisa dijawab diletakkan paling atas
      var tk = r.tukar && (r.tukar.aktif || r.dariRekan.length || r.daftar.some(function (x) { return x.jenis === 'tukar'; })), dari = (r.dariRekan || []).map(function (x) { return Object.assign({ aku: 'b' }, x); }), jawab = dari.filter(function (x) { return perluDijawab(x, r); });
      var semua = r.daftar.concat(dari.filter(function (x) { return jawab.indexOf(x) < 0; })).sort(function (a, b) { return a.dibuat < b.dibuat ? 1 : a.dibuat > b.dibuat ? -1 : 0; }); selarasAjakan(r.ajakan);
      var tampil = semua.filter(function (x) { return st.tab === 'semua' || x.jenis === st.tab || (st.tab === 'izin' && x.jenis === 'jam'); });
      var catatanSaldo = !sal.berhak ? 'Cuti tahunan berlaku setelah 12 bulan bekerja, yaitu mulai <b>' + tglIndo(sal.berhakMulai, true) + '</b>. Cuti lain seperti menikah, duka, atau sakit tetap bisa diajukan.' :
        sal.istirahatPanjang ? 'Tahun ini Anda memakai istirahat panjang, sehingga cuti tahunan tahun yang sama tidak berlaku.' :
        sal.bawaan ? 'Termasuk <b>' + sal.bawaan + ' hari</b> sisa tahun lalu yang bisa dipakai sampai ' + tglIndo(sal.bawaanSampai, true) + '.' : '';
      ctx.el.innerHTML = '<div class="hal-sempit"><div class="kepala-hal sejajar"><div><h1>Pengajuan</h1><p>Izin, cuti, lembur, ' + (tk ? 'koreksi absen, dan tukar shift' : 'dan koreksi absen<span class="lbr"> beserta status persetujuan</span>') + '</p></div><button class="btn btn-primer" data-aksi="baru">' + ikon('plus') + 'Ajukan</button></div>' +
        (jawab.length ? '<section class="kartu kartu-ajakan"><div class="kartu-kepala"><h2>Menunggu jawaban Anda</h2></div><div class="daftar">' + jawab.map(function (x) { return '<button type="button" class="baris-klik" data-aksi="detail" data-id="' + x.id + '">' + avatar(x.nama) + '<span class="isi"><b>' + esc(x.nama) + ' mengajak tukar shift</b><small>' + jamUtuh(esc(ringkasTukar(x))) + '</small></span>' + ikon('chevron-right', 'ik-k') + '</button>'; }).join('') + '</div></section>' : '') +
        '<div class="kartu" style="margin-bottom:16px"><div class="tiga">' +
        '<div class="stat-mini"><b>' + sal.sisa + '<small class="redup" style="font-size:13px">/' + (sal.jatah + sal.bawaan) + '</small></b><span>Sisa cuti ' + esc(sal.tahun) + '</span></div>' +
        '<div class="stat-mini"><b style="color:var(--peringatan)">' + r.daftar.filter(function (x) { return x.status === 'menunggu' || x.status === 'menunggu_rekan'; }).length + '</b><span>Menunggu</span></div>' +
        '<div class="stat-mini"><b style="color:var(--tautan)">' + angka(r.lemburTahunIni) + '<small class="redup" style="font-size:13px"> jam</small></b><span>Lembur ' + esc(sal.tahun) + '</span></div></div>' +
        (catatanSaldo ? '<p class="redup kecil" style="margin:0;padding:10px 16px 14px">' + catatanSaldo + '</p>' : '') + '</div>' +
        '<div class="segmen segmen-penuh' + (tk ? ' segmen-enam' : '') + '" style="margin-bottom:14px">' + [['semua', 'Semua'], ['izin', 'Izin'], ['cuti', 'Cuti'], ['lembur', 'Lembur'], ['koreksi', 'Koreksi'], ['tukar', 'Tukar']].filter(function (t) { return t[0] === 'semua' || (t[0] === 'tukar' ? tk : r.kategori[t[0]]); }).map(function (t) { return '<button data-aksi="tab" data-t="' + t[0] + '" class="' + (st.tab === t[0] ? 'aktif' : '') + '">' + t[1] + '</button>'; }).join('') + '</div>' +
        '<div class="kartu"><div class="daftar">' + (tampil.length ? tampil.map(function (x) {
          return '<button type="button" class="baris-klik baris-status" data-aksi="detail" data-id="' + x.id + '"><span class="avatar">' + ikon(ikonPengajuan(x.jenis), 'ik-k') + '</span>' +
            '<span class="isi"><b>' + esc(judulPengajuan(x)) + '</b><small>' + (x.jenis === 'tukar' ? esc(periodeTukar(x)) : esc(x.jenis === 'koreksi' ? '' : durasiPengajuan(x) + ', ') + jamUtuh(esc(x.periode))) + (x.status === 'menunggu' && x.tahap === 2 ? '. Menunggu Owner' : '') + (x.butuhLampiran ? '. <span class="teks-bahaya">Lampiran belum ada</span>' : '') + '</small></span>' + (x.jenis === 'tukar' ? statusTukar(x) : lencana(x.status)) + '</button>';
        }).join('') : st.tab === 'tukar' ? kosong('repeat', 'Belum ada tukar shift', r.tukar.aktif ? 'Ajak rekan bertukar jam kerja atau hari libur. Berlaku setelah rekan dan atasan menyetujui.' : '', r.tukar.aktif ? '<button class="btn btn-primer" data-aksi="baru" data-j="tukar">' + ikon('repeat') + 'Ajak rekan</button>' : '')
          : kosong('file-text', 'Belum ada pengajuan', 'Ajukan izin, cuti, lembur, atau koreksi absen langsung dari sini.', '<button class="btn btn-primer" data-aksi="baru">' + ikon('plus') + 'Ajukan sekarang</button>')) + '</div></div></div>';
      ctx.aksi({
        tab: function (b) { st.tab = b.dataset.t; Router.tampilkan({ diam: true }); },
        baru: function (b) { formPengajuan(r, b.dataset.j || (st.tab === 'tukar' && r.tukar.aktif ? 'tukar' : '')); },
        detail: function (el) { var x = semua.concat(jawab).filter(function (y) { return y.id === el.dataset.id; })[0]; if (x && x.jenis === 'tukar') detailTukar(x, r); else detailPengajuan(x); }
      });
      if (ctx.q.buka) ctx.nanti(function () {                                                        // dari notifikasi atau kotak di Beranda. Salinan di HP bisa lebih lama daripada ajakannya
        var x = semua.concat(jawab).filter(function (y) { return y.id === ctx.q.buka; })[0];
        if (!x && !ctx.st.dicari) { ctx.st.dicari = true; return Q('pengajuan.saya', {}, { paksa: true }).then(function () { if (!ctx.basi()) Router.tampilkan({ diam: true }); }, function () { }); }
        ctx.st.dicari = false; history.replaceState(null, '', '#/pengajuan'); if (!x) return Toast.peringatan('Pengajuan ini tidak ditemukan. Mungkin sudah dibatalkan.');
        if (x.jenis === 'tukar') detailTukar(x, r); else detailPengajuan(x);
      });
      if (ctx.q.baru) { var jn = r.kategori[ctx.q.baru] || (ctx.q.baru === 'tukar' && r.tukar && r.tukar.aktif) ? ctx.q.baru : ''; ctx.nanti(function () { history.replaceState(null, '', '#/pengajuan'); if (ctx.q.baru === 'tukar' && !jn) return Toast.peringatan('Tukar shift lewat aplikasi belum tersedia untuk Anda. Hubungi HRD.'); if (ctx.q.baru === 'koreksi' && !jn) return Toast.peringatan('Koreksi absen lewat aplikasi belum tersedia. Hubungi HRD.'); formPengajuan(r, jn, { tanggal: ctx.q.tgl }); }); }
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
  // izin per jam: jam kerja tiap tanggal dikirim server (r.jam.kerja), tanggal tanpa jam kerja berarti hari libur
  var hariKerja = function () { return r.jam.kerja[tglAwal] ? tglAwal : Object.keys(r.jam.kerja).sort().filter(function (t) { return t >= hariIni; })[0] || hariIni; };
  var menitJam = function (j) { return +j.slice(0, 2) * 60 + +j.slice(3, 5); }, jamMenit = function (m) { m = (m + 1440) % 1440; return ('0' + Math.floor(m / 60)).slice(-2) + ':' + ('0' + m % 60).slice(-2); };
  var paruh = function (tgl) { var j = r.jam.kerja[tgl]; if (!j) return []; var a = menitJam(j[0]), l = (menitJam(j[1]) - a + 1440) % 1440 || 1440, t = jamMenit(a + Math.round(l / 30) * 15); return l / 120 > r.jam.maks ? [] : [['Setengah hari pertama', j[0], t], ['Setengah hari kedua', t, j[1]]]; };
  var isiForm = function () {
    var kat = r.kategori[jenis], h = '<div class="segmen segmen-penuh" style="margin-bottom:16px;display:flex">' + [['izin', 'Izin'], ['cuti', 'Cuti'], ['lembur', 'Lembur'], ['koreksi', 'Koreksi'], ['tukar', 'Tukar']].filter(function (t) { return t[0] === 'tukar' ? r.tukar && r.tukar.aktif : r.kategori[t[0]]; }).map(function (t) { return '<button type="button" data-aksi="jenis" data-j="' + t[0] + '" class="' + (jenis === t[0] || (jenis === 'jam' && t[0] === 'izin') ? 'aktif' : '') + '">' + t[1] + '</button>'; }).join('') + '</div>' +
      (r.kategori.jam && (jenis === 'izin' || jenis === 'jam') ? '<div class="pilih-lama" role="group" aria-label="Lama izin">' + [['izin', 'Seharian', 'Sehari penuh atau lebih'], ['jam', 'Beberapa jam', 'Datang siang atau pulang awal']].map(function (t) { return '<button type="button" data-aksi="jenis" data-j="' + t[0] + '" aria-pressed="' + (jenis === t[0]) + '"><b>' + t[1] + '</b><small>' + t[2] + '</small></button>'; }).join('') + '</div>' : '') + '<form id="f-aju" novalidate>';
    if (jenis === 'tukar') return h + isiFormTukar(r, awal) + '</form>';
    if (jenis !== 'lembur') h += '<div class="bidang"><label class="wajib">' + (jenis === 'koreksi' ? 'Penyebab' : 'Kategori') + '</label><select class="select" name="kategori">' + kat.map(function (k) { return '<option>' + esc(k) + '</option>'; }).join('') + '</select></div>';
    if (jenis === 'lembur') h += bidangTgl('Tanggal lembur', 'tanggal_mulai', hariIni) + '<div class="kisi-2"><div class="bidang"><label class="wajib">Jam mulai</label><input class="input" type="time" name="jam_mulai" value="17:00"></div><div class="bidang"><label class="wajib">Jam selesai</label><input class="input" type="time" name="jam_selesai" value="19:00"></div></div>';
    else if (jenis === 'koreksi') h += bidangTgl('Tanggal absen', 'tanggal_mulai', tglAwal, ' max="' + hariIni + '"' + (r.koreksi.dari ? ' min="' + r.koreksi.dari + '"' : '')) +
      '<div class="kisi-2"><div class="bidang"><label>Jam masuk yang benar</label><input class="input" type="time" name="jam_masuk"></div><div class="bidang"><label>Jam pulang yang benar</label><input class="input" type="time" name="jam_pulang"></div></div>';
    else if (jenis === 'jam') h += bidangTgl('Tanggal', 'tanggal_mulai', hariKerja(), ' min="' + tambahHari(hariIni, -7) + '" max="' + tambahHari(hariIni, 31) + '"') +
      '<div class="kisi-2 jam-dua"><div class="bidang"><label class="wajib">Dari jam</label><input class="input" type="time" name="jam_mulai"></div><div class="bidang"><label class="wajib">Sampai jam</label><input class="input" type="time" name="jam_selesai"></div></div><div class="pintas-jam" id="aju-paruh"></div>';
    else h += '<div class="kisi-2">' + bidangTgl('Tanggal mulai', 'tanggal_mulai', hariIni) + bidangTgl('Tanggal selesai', 'tanggal_selesai', hariIni) + '</div>';
    h += '<div class="info-kotak" id="aju-info" style="margin-bottom:14px"></div>';
    h += '<div class="bidang"><label class="wajib">Alasan</label><textarea class="textarea" name="alasan" maxlength="500" placeholder="Jelaskan singkat alasan pengajuan"></textarea><div class="bantu">Maks. 500 karakter</div></div>';
    if (jenis === 'lembur') h += '<div class="bidang"><label class="centang"><input type="checkbox" name="setuju"><span>Saya bersedia bekerja lembur pada waktu di atas.</span></label></div>';
    if (jenis === 'izin' || jenis === 'cuti' || jenis === 'jam') h += '<div class="bidang"><label id="aju-lamp">Lampiran (opsional)</label><label class="dropzone" id="aju-drop">' + ikon('paperclip') + ' <span>Unggah foto atau PDF (maks. 1 MB)</span><input type="file" accept="image/*,application/pdf" hidden></label></div>';
    return h + '</form>';
  };
  Laci.buka({ judul: 'Buat pengajuan', isi: isiForm(), kaki: '<button class="btn btn-garis" data-tutup>Batal</button><button class="btn btn-primer" data-aksi="kirim" data-sibuk="Mengirim…">' + ikon('send') + 'Kirim pengajuan</button>',
    aksi: {
      jenis: function (b, e, api) { jenis = b.dataset.j; lampiran = ''; api.isi.innerHTML = isiForm(); pasang(api); },
      paruh: function (b, e, api) { var f = $('#f-aju', api.el); $('[name=jam_mulai]', f).value = b.dataset.a; $('[name=jam_selesai]', f).value = b.dataset.b; f.dispatchEvent(new Event('change')); },
      kirim: function (b, e, api) {
        var f = $('#f-aju', api.el), d = bacaForm(f); if (jenis === 'tukar') return kirimTukar(b, f, api);
        d.jenis = jenis; if (lampiran) d.lampiran = lampiran;
        if (jenis === 'jam' && !(d.jam_mulai && d.jam_selesai)) return tampilGalat(f, { message: 'Isi jam mulai dan jam selesai izin.', fields: Object.assign({}, d.jam_mulai ? {} : { jam_mulai: 'Wajib diisi.' }, d.jam_selesai ? {} : { jam_selesai: 'Wajib diisi.' }) });
        if (jenis === 'lembur' && !d.setuju) return tampilGalat(f, { message: 'Centang pernyataan bersedia lembur.', fields: { setuju: 'Lembur hanya boleh dengan persetujuan Anda.' } });
        sibuk(b, T('pengajuan.ajukan', d)).then(function (h) { api.tutup(); Toast.sukses(h.pesan); Router.muatUlang(); }, function (er) { tampilGalat(f, er); });
      }
    }, siap: pasang });
  function pasang(api) {
    var tb = $('[data-aksi=kirim]', api.el); tb.disabled = false; tb.innerHTML = ikon('send') + (jenis === 'tukar' ? 'Kirim ajakan' : 'Kirim pengajuan'); if (jenis === 'tukar') return pasangTukar(api, r);
    var f = $('#f-aju', api.el), info = $('#aju-info', api.el), drop = $('#aju-drop', api.el), nilai = function (n) { var el = $('[name=' + n + ']', f); return el ? el.value : ''; };
    if (drop) $('input', drop).onchange = function () { bacaLampiran(this).then(function (x) { if (x) { lampiran = x.url; $('span', drop).textContent = '✓ ' + x.nama; } }); };
    var tulis = function (nama, teks) { info.innerHTML = ikon(nama) + '<span>' + teks + '</span>'; };
    var segar = function (e) {
      var kat = nilai('kategori'), a = (r.aturan || {})[kat], el = e && e.target, dok = '';
      if (jenis === 'cuti' && el && (el.name === 'kategori' || el.name === 'tanggal_mulai')) { var akhir = akhirCuti(a, nilai('tanggal_mulai')); if (akhir > nilai('tanggal_selesai') || el.name === 'kategori' || (a && (a.bulan || a.satuan === 'kalender'))) $('[name=tanggal_selesai]', f).value = akhir; }
      if (jenis === 'izin') {
        tulis('info', kat === 'Sakit' && r.sakitLampiran ? 'Sakit ' + r.sakitLampiran + ' hari kerja atau lebih perlu surat keterangan dokter. Bila suratnya belum ada, kirim dulu lalu unggah menyusul.' : 'Hari libur dan akhir pekan tidak dihitung.');
        dok = kat === 'Sakit' ? 'Surat keterangan dokter' : '';
      } else if (jenis === 'cuti') {
        var s = r.saldo, batas = a && (a.bulan ? 'Paling lama ' + a.bulan + ' bulan.' : a.maks ? 'Paling lama ' + a.maks + (a.satuan === 'kalender' ? ' hari kalender.' : ' hari kerja.') : '');
        tulis('palmtree', kat === 'Tahunan' ? (s.berhak ? 'Sisa cuti tahunan <b>' + s.sisa + ' hari</b>' + (s.menunggu ? ' (' + s.menunggu + ' hari sedang diajukan)' : '') + '. Hari libur, akhir pekan, dan cuti bersama tidak dihitung.' : 'Cuti tahunan berlaku mulai <b>' + tglIndo(s.berhakMulai, true) + '</b>, setelah 12 bulan bekerja.')
          : [batas, a && a.catatan ? esc(a.catatan) : '', 'Tidak mengurangi cuti tahunan.', a && a.dasar ? 'Dasar: UU 27/2026 ' + esc(a.dasar) + '.' : ''].filter(String).join(' '));
        dok = a ? a.lampiran : '';
      } else if (jenis === 'jam') {
        var jk = r.jam.kerja[nilai('tanggal_mulai')], ja = nilai('jam_mulai'), jb = nilai('jam_selesai'), lj = ja && jb ? jamMenitSelisih(ja, jb) : 0; if (lj < 0) lj += 1440;
        tulis('clock', !jk ? 'Tanggal ini bukan hari kerja Anda. Pilih tanggal lain.' : 'Jam kerja <b class="utuh">' + jk[0] + '–' + jk[1] + '</b>. ' + (lj ? 'Lama izin <b class="utuh">' + lamaTeks(lj) + '</b>, paling lama ' : 'Izin paling lama ') + angka(r.jam.maks) + ' jam.');
        $('#aju-paruh', f).innerHTML = paruh(nilai('tanggal_mulai')).map(function (p) { return '<button type="button" class="btn btn-garis btn-kecil" data-aksi="paruh" data-a="' + p[1] + '" data-b="' + p[2] + '" aria-pressed="' + (p[1] === ja && p[2] === jb) + '">' + p[0] + '</button>'; }).join('');
      } else if (jenis === 'koreksi') {
        tulis('history', r.koreksi.maksHari ? 'Isi hanya jam yang perlu diperbaiki. Berlaku untuk ' + r.koreksi.maksHari + ' hari terakhir. Sisa kuota bulan ini <b>' + r.koreksi.sisa + ' dari ' + r.koreksi.maksBulan + '</b>.' : 'Koreksi lewat aplikasi sedang dimatikan. Hubungi HRD.');
      } else {
        var m = nilai('jam_mulai') && nilai('jam_selesai') ? jamMenitSelisih(nilai('jam_mulai'), nilai('jam_selesai')) : 0; if (m <= 0) m += 1440;
        tulis('timer', 'Durasi: <b>' + angka(m / 60) + ' jam</b>.' + (r.lembur ? ' Batas hari kerja ' + angka(r.lembur.maksHari) + ' jam per hari dan ' + angka(r.lembur.maksMinggu) + ' jam per minggu.' : ''));
      }
      var lb = $('#aju-lamp', api.el); if (lb) lb.textContent = dok ? 'Lampiran: ' + dok.charAt(0).toLowerCase() + dok.slice(1) : 'Lampiran (opsional)';
    };
    f.addEventListener('input', segar); f.addEventListener('change', segar); segar();
  }
}
function detailPengajuan(x) {
  if (!x) return;
  var langkah = x.riwayat.map(function (r) { return '<div class="' + (r.keputusan === 'ditolak' ? 'tolak' : r.keputusan === 'dibatalkan' ? '' : 'ok') + '"><b>' + (r.tahap === 0 ? 'Diajukan' : r.keputusan === 'dibatalkan' ? 'Dibatalkan' : (r.keputusan === 'disetujui' ? 'Disetujui' : 'Ditolak') + ' · Tahap ' + r.tahap) + '</b><div class="redup kecil">' + esc(r.oleh) + ' · ' + esc(waktuIndo(r.waktu)) + '</div>' + (r.catatan ? '<div class="kecil">"' + esc(r.catatan) + '"</div>' : '') + '</div>'; }).join('');
  if (x.status === 'menunggu') langkah += '<div class="tunggu"><b>Menunggu ' + (x.tahap === 2 ? 'persetujuan Owner' : 'persetujuan atasan/HRD') + '</b><div class="redup kecil">' + (x.perluOwner && x.tahap === 1 ? 'Setelah tahap ini, perlu persetujuan Owner.' : '') + '</div></div>';
  var bisaBatal = x.status === 'menunggu' || (x.status === 'disetujui' && x.jenis !== 'koreksi' && x.mulai > tglLokal(Jam.sekarang(), Jam.zona));
  var bisaUnggah = (x.jenis === 'izin' || x.jenis === 'cuti' || x.jenis === 'jam') && (x.status === 'menunggu' || (x.status === 'disetujui' && !x.lampiran));
  Laci.buka({ judul: judulPengajuan(x), isi: '<div class="baris-antara" style="margin-bottom:14px">' + lencana(x.status) + '<span class="redup kecil">Diajukan ' + esc(waktuIndo(x.dibuat)) + '</span></div>' +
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
/* ---------- TUKAR SHIFT ----------
   x.hari dari server: per tanggal, a = jadwal semula pemohon, b = jadwal semula rekannya. Setelah bertukar keduanya saling menempati.
   x.aku = 'b' bila sayalah yang diajak. Server sebelum 1.10.0 tidak mengirim r.tukar: semua bagian ini tidak tampil. */
function selarasAjakan(daftar) { var b = Sesi.boot && Sesi.boot.badge; if (!b || !daftar || (b.tukar || 0) === daftar.length) return; b.tukar = daftar.length; Shell.gambarMenu(); }
function perluDijawab(x, r) { return x.aku === 'b' && x.status === 'menunggu_rekan' && r.ajakan.indexOf(x.id) > -1; }
function lawanTukar(x) { return x.aku === 'b' ? x.nama : x.rekan.nama; }
function periodeTukar(x) { return x.hari.map(function (h, i) { var t = tglIndo(h.tgl), lagi = x.hari[i + 1]; return lagi && lagi.tgl.slice(0, 4) === h.tgl.slice(0, 4) ? t.replace(/ \d{4}$/, '') : t; }).join(' dan ') + ' dengan ' + lawanTukar(x); }
function statusTukar(x) { return x.status === 'menunggu_rekan' && x.aku === 'b' ? lencana('dibatalkan', 'Sudah lewat') : lencana(x.status, x.status === 'menunggu' ? 'Menunggu atasan' : null); }
/* satu baris: apa yang berubah bagi saya */
function ringkasTukar(x) {
  return x.hari.map(function (h) { var baru = x.aku === 'b' ? h.a : h.b; return hariIndo(h.tgl) + ', ' + tglIndo(h.tgl) + ': ' + (baru.kerja ? 'masuk ' + baru.shift + ' ' + baru.jam : 'libur'); }).join('. ');
}
/* semula → sesudah, untuk kedua orang. aku: 'a' atau 'b' menaruh saya di atas, kosong untuk atasan. sebagian: tandai tanggal yang sudah dikembalikan */
function rincianTukar(hari, namaA, namaB, aku, sebagian) {
  var isi = function (j) { return j.kerja ? '<span class="utuh">' + esc(j.shift) + '</span> <span class="utuh">' + esc(j.jam) + '</span>' : 'Libur'; };
  var orang = function (nama, lama, baru) { return '<div><dt>' + esc(nama) + '</dt><dd><span class="sr">semula </span><span class="lama">' + isi(lama) + '</span><span class="sr"> menjadi </span><span class="baru">' + ikon('arrow-right', 'ik-k') + '<b>' + isi(baru) + '</b></span></dd></div>'; };
  return '<div class="tukar">' + hari.map(function (h) {
    var a = orang(aku === 'a' ? 'Anda' : namaA, h.a, h.b), b = orang(aku === 'b' ? 'Anda' : namaB, h.b, h.a), pulih = sebagian && h.batal;
    return '<section' + (pulih ? ' class="pulih"' : '') + '><h3>' + hariIndo(h.tgl) + ', ' + tglIndo(h.tgl, true) + (pulih ? lencana('dibatalkan', 'Kembali ke jadwal semula') : '') + '</h3><dl>' + (aku === 'b' ? b + a : a + b) + '</dl></section>'; }).join('') + '</div>';
}
function langkahTukar(x) {
  return x.riwayat.map(function (r) {
    var awal = r.tahap === 0, apa = r.keputusan === 'diajukan' ? 'Diajukan' : r.keputusan === 'dibatalkan' ? 'Dibatalkan' : awal ? (r.keputusan === 'disetujui' ? 'Rekan setuju' : 'Rekan menolak') : r.keputusan === 'disetujui' ? 'Disetujui atasan' : 'Ditolak atasan';
    return '<div class="' + (r.keputusan === 'ditolak' ? 'tolak' : r.keputusan === 'dibatalkan' ? '' : 'ok') + '"><b>' + apa + '</b><div class="redup kecil">' + esc(r.oleh) + ' · ' + esc(waktuIndo(r.waktu)) + '</div>' + (r.catatan ? '<div class="kecil">"' + esc(r.catatan) + '"</div>' : '') + '</div>'; }).join('') +
    (x.status === 'menunggu_rekan' ? '<div class="tunggu"><b>Menunggu jawaban ' + (x.aku === 'b' ? 'Anda' : esc(x.rekan.nama)) + '</b></div>' : '') + (x.status === 'menunggu' ? '<div class="tunggu"><b>Menunggu persetujuan atasan atau HRD</b></div>' : '');
}
function kotakAjakan(daftar) {
  var x = (daftar || [])[0]; if (!x) return ''; x = Object.assign({ aku: 'b' }, x); var n = daftar.length;
  return '<a class="info-kotak kotak-luring kotak-kabar" href="#/pengajuan' + (n === 1 ? '?buka=' + x.id : '') + '">' + ikon('repeat') + '<span class="isi"><b>' + esc(n === 1 ? x.nama + ' mengajak tukar shift' : n + ' rekan mengajak tukar shift') + '</b><span>' + (n === 1 ? 'Anda ' : '') + jamUtuh(esc(n === 1 ? 'pada ' + ringkasTukar(x) : 'Ketuk untuk melihat dan menjawab')) + '</span></span>' + ikon('chevron-right') + '</a>';
}
function detailTukar(x, r) {
  var aku = x.aku || 'a', jawab = perluDijawab(x, r), tunggu = x.status === 'menunggu_rekan' || x.status === 'menunggu', depan = x.hari.some(function (h) { return !h.batal && h.tgl > tglLokal(Jam.sekarang(), Jam.zona); });
  var ket = jawab ? 'Bila Anda setuju, ajakan diteruskan ke atasan. Jadwal baru berubah setelah atasan atau HRD menyetujui.' : tunggu && !(aku === 'b' && x.status === 'menunggu_rekan') ? 'Jadwal belum berubah selama belum disetujui.' : x.status === 'disetujui' && depan ? 'Sudah berlaku. Bila perlu dibatalkan, hubungi atasan atau HRD.' : '';
  Laci.buka({ judul: aku === 'b' ? 'Ajakan tukar shift' : 'Tukar shift', isi: '<div class="baris-antara" style="margin-bottom:14px">' + (jawab ? lencana('menunggu', 'Menunggu jawaban Anda') : statusTukar(x)) + '<span class="redup kecil">' + esc(waktuIndo(x.dibuat)) + '</span></div>' +
    '<div class="tk-orang">' + avatar(lawanTukar(x)) + '<div><b>' + esc(lawanTukar(x)) + '</b><small>' + esc((aku === 'b' ? x.jabatan : x.rekan.jabatan) || (aku === 'b' ? 'Mengajak Anda' : 'Rekan')) + '</small></div></div>' +
    rincianTukar(x.hari, x.nama, x.rekan.nama, aku, x.status === 'disetujui') + (ket ? '<div class="info-kotak">' + ikon('info') + '<span>' + ket + '</span></div>' : '') +
    '<dl class="kunci-baris" style="margin-top:16px"><dt>Alasan</dt><dd>' + esc(x.alasan) + '</dd></dl><hr class="pemisah"><h2 style="margin-bottom:12px">Riwayat persetujuan</h2><div class="linimasa">' + langkahTukar(x) + '</div>',
    kaki: jawab ? '<button class="btn btn-bahaya" data-aksi="tolak">' + ikon('x') + 'Tidak bisa</button><button class="btn btn-sukses" data-aksi="setuju" data-sibuk="Mengirim…">' + ikon('check') + 'Setuju bertukar</button>'
      : aku === 'a' && tunggu ? '<button class="btn btn-bahaya" data-aksi="batal">' + ikon('x') + 'Batalkan ajakan</button>' : aku === 'b' && x.status === 'menunggu' ? '<button class="btn btn-bahaya" data-aksi="tolak">' + ikon('x') + 'Batal bersedia</button>' : '',
    aksi: {
      setuju: function (b, e, api) { sibuk(b, T('tukar.jawab', { id: x.id, jawaban: 'setuju' })).then(function (h) { api.tutup(); Toast.sukses(h.pesan); Router.muatUlang(); }, function (er) { Toast.galat(pesanGalat(er)); }); },
      tolak: function (b, e, api) {
        konfirmasi(jawab ? 'Tolak ajakan ' + esc(x.nama) + '?' : 'Batal bersedia bertukar?', esc(x.nama) + ' akan diberi tahu. Jadwal Anda tidak berubah.', { bahaya: true, catatan: 'Catatan untuk ' + x.nama + ' (opsional)', label: jawab ? 'Tolak ajakan' : 'Batalkan' }).then(function (c) { if (c === false) return;
          T('tukar.jawab', { id: x.id, jawaban: 'tolak', catatan: c === true ? '' : c }).then(function (h) { api.tutup(); Toast.sukses(h.pesan); Router.muatUlang(); }, function (er) { Toast.galat(pesanGalat(er)); }); }); },
      batal: function (b, e, api) { konfirmasi('Batalkan ajakan ini?', esc(x.rekan.nama) + ' akan diberi tahu. Jadwal Anda tidak berubah.', { bahaya: true, label: 'Batalkan ajakan' }).then(function (y) { if (y) T('pengajuan.batal', { id: x.id }).then(function () { api.tutup(); Toast.sukses('Ajakan dibatalkan.'); Router.muatUlang(); }, function (er) { Toast.galat(pesanGalat(er)); }); }); }
    } });
}
function isiFormTukar(r, awal) {
  var t = r.tukar, tgl = awal.tanggal >= t.dari && awal.tanggal <= t.sampai ? awal.tanggal : t.awal || tambahHari(t.dari, 1);
  return (t.sisa ? '' : '<div class="peringatan-kotak">' + ikon('alert-circle') + '<span>Kuota tukar shift bulan ini sudah habis (' + t.maks + ' kali). Hubungi HRD bila mendesak.</span></div>') +
    '<div class="bidang"><label class="wajib">Tanggal yang ingin ditukar</label><input class="input" type="date" name="tanggal" value="' + tgl + '" min="' + t.dari + '" max="' + t.sampai + '"></div>' +
    '<div id="tk-rekan" aria-live="polite"></div><div id="tk-hasil"></div>' +
    '<div class="bidang"><label class="wajib">Alasan</label><textarea class="textarea" name="alasan" maxlength="300" rows="3" placeholder="Dibaca rekan dan atasan Anda"></textarea></div>' +
    '<div class="info-kotak">' + ikon('info') + '<span>Rekan menjawab dulu, lalu atasan atau HRD memutuskan. Jadwal berubah setelah keduanya setuju.' + (t.sisa ? ' Sisa bulan ini <b>' + t.sisa + ' dari ' + t.maks + '</b> kali.' : '') + '</span></div>';
}
function pasangTukar(api, r) {
  var f = $('#f-aju', api.el), wadah = $('#tk-rekan', f), hasil = $('#tk-hasil', f), tb = $('[data-aksi=kirim]', api.el), d = null, no = 0; tb.disabled = !r.tukar.sisa;
  var dipilih = function () { var c = $('[name=id_rekan]:checked', f); return c && d ? d.rekan.filter(function (x) { return x.id === c.value; })[0] : null; };
  var gambarHasil = function () {
    var o = dipilih(); if (!o) { hasil.innerHTML = ''; return; }
    var c = $('[name=tanggal_ganti]:checked', f), g = o.kerja ? null : o.ganti.filter(function (x) { return c && x.tgl === c.value; })[0] || (o.ganti.length === 1 ? o.ganti[0] : null), libur = { kerja: false };
    var hari = [{ tgl: d.tanggal, a: d.saya, b: o.kerja ? o : libur }]; if (g) hari.push({ tgl: g.tgl, a: libur, b: { kerja: true, shift: g.shift, jam: g.jam } }); hari.sort(function (x, y) { return x.tgl < y.tgl ? -1 : 1; });
    var fokus = document.activeElement && document.activeElement.name === 'tanggal_ganti' ? document.activeElement.value : '';
    hasil.innerHTML = (o.kerja ? '' : '<fieldset class="bidang opsi"><legend class="wajib">Anda menggantikan ' + esc(o.nama) + ' pada</legend><div class="opsi-tgl">' + o.ganti.map(function (x) { return '<label><input type="radio" name="tanggal_ganti" value="' + x.tgl + '"' + (g && g.tgl === x.tgl ? ' checked' : '') + '><span><b>' + hariIndo(x.tgl) + ', ' + tglIndo(x.tgl).replace(/ \d{4}$/, '') + '</b><small>' + esc(x.jam) + '</small></span></label>'; }).join('') + '</div></fieldset>') +
      (o.kerja || g ? '<div class="bidang"><span class="label">Bila disetujui</span>' + rincianTukar(hari, '', o.nama, 'a') + '</div>' : '');
    if (fokus) { var e = $('[name=tanggal_ganti][value="' + fokus + '"]', f); if (e) e.focus(); }
  };
  var gambarRekan = function () {
    var bisa = d.rekan.filter(function (x) { return !x.halang; }), tidak = d.rekan.filter(function (x) { return x.halang; }), sebab = d.halang ? d.halang : '';
    if (sebab) { wadah.innerHTML = '<div class="peringatan-kotak">' + ikon('alert-circle') + '<span>' + esc(sebab) + '</span></div>'; return; }
    wadah.innerHTML = '<p class="shift-saya">Shift Anda hari itu: <b><span class="utuh">' + esc(d.saya.shift) + '</span> <span class="utuh">' + esc(d.saya.jam) + '</span></b></p>' +
      (bisa.length ? '<fieldset class="bidang opsi"><legend class="wajib">Tukar dengan</legend>' + (bisa.length > 8 ? '<input class="input" type="search" id="tk-cari" placeholder="Cari nama rekan" aria-label="Cari nama rekan" autocomplete="off">' : '') + '<div class="opsi-rekan">' + bisa.map(function (x) {
        return '<label data-n="' + esc(x.nama.toLowerCase()) + '"><input type="radio" name="id_rekan" value="' + x.id + '">' + avatar(x.nama) + '<span class="isi"><b>' + esc(x.nama) + '</b><small>' + (x.kerja ? jamUtuh(esc(x.shift + ' ' + x.jam)) : 'Libur hari itu, diganti di hari lain') + '</small></span><span class="bulat" aria-hidden="true"></span></label>'; }).join('') + '</div></fieldset>'
        : '<div class="info-kotak" style="margin-bottom:16px">' + ikon('users') + '<span>Belum ada rekan yang bisa diajak bertukar pada tanggal ini. Coba tanggal lain, atau hubungi HRD.' + (d.sama ? ' ' + d.sama + ' rekan lain bekerja di jam yang sama dengan Anda.' : '') + '</span></div>') +
      (tidak.length ? '<details class="rekan-lain"><summary>' + tidak.length + ' rekan lain tidak bisa di tanggal ini</summary><ul>' + tidak.map(function (x) { return '<li><b>' + esc(x.nama) + '</b><span>' + esc(x.halang) + '</span></li>'; }).join('') + '</ul></details>' : '');
    var cari = $('#tk-cari', wadah); if (cari) cari.oninput = function () { var q = cari.value.trim().toLowerCase(); $$('.opsi-rekan label', wadah).forEach(function (l) { l.hidden = q && l.dataset.n.indexOf(q) < 0 && !$('input', l).checked; }); };
  };
  var muat = function () {
    var t = $('[name=tanggal]', f).value, ke = ++no; d = null; hasil.innerHTML = ''; if (!t) { wadah.innerHTML = ''; return; } wadah.innerHTML = '<div class="skel" style="height:18px;width:70%;margin-bottom:14px"></div><div class="skel" style="height:128px;border-radius:12px;margin-bottom:16px"></div>';
    Q('tukar.pilih', { tanggal: t }, { paksa: true }).then(function (h) { if (ke !== no || api.ditutup || !document.contains(wadah)) return; d = h; gambarRekan(); gambarHasil(); },
      function (er) { if (ke === no && document.contains(wadah)) wadah.innerHTML = '<div class="peringatan-kotak">' + ikon('alert-circle') + '<span>' + esc(pesanGalat(er)) + '</span></div>'; });
  };
  f.addEventListener('change', function (e) { if (e.target.name === 'tanggal') muat(); else if (e.target.name === 'id_rekan' || e.target.name === 'tanggal_ganti') gambarHasil(); });
  muat();
}
function kirimTukar(b, f, api) {
  var v = function (n) { var e = $('[name=' + n + ']:checked', f) || $('[name=' + n + ']:not([type=radio])', f); return e ? e.value : ''; }, d = { tanggal: v('tanggal'), id_rekan: v('id_rekan'), tanggal_ganti: v('tanggal_ganti'), alasan: v('alasan').trim() }, s = {};
  if (!d.tanggal) s.tanggal = 'Wajib diisi.'; if (!d.id_rekan) s.id_rekan = 'Pilih satu rekan.'; if ($('[name=tanggal_ganti]', f) && !d.tanggal_ganti) s.tanggal_ganti = 'Pilih satu tanggal.'; if (d.alasan.length < 5) s.alasan = 'Minimal 5 karakter.';
  if (Object.keys(s).length) return tampilGalat(f, { message: !d.id_rekan && !$('[name=id_rekan]', f) ? 'Pilih tanggal lain yang ada rekannya.' : 'Lengkapi isian yang ditandai.', fields: s });
  sibuk(b, T('tukar.ajukan', d)).then(function (h) { api.tutup(); Toast.sukses(h.pesan); Router.muatUlang(); }, function (er) { tampilGalat(f, er); });
}
function lihatLampiran(url) {
  if (/^data:application\/pdf/.test(url)) { fetch(url).then(function (r) { return r.blob(); }).then(function (b) { window.open(URL.createObjectURL(b), '_blank'); }); return; }
  Modal.buka({ judul: 'Lampiran', lebar: 'lebar', kaki: false, isi: '<img src="' + url + '" width="1200" height="900" style="width:100%;height:auto;border-radius:12px" alt="Lampiran pengajuan">' });
}

/* ---------- PENGUMUMAN (dibaca karyawan) ---------- */
/* Gaya tulis pesan WhatsApp: *tebal*, dan alamat web yang bisa diketuk. Dijalankan setelah esc, jadi isi pesan tidak pernah menjadi HTML. */
function isiKabar(s) {
  return esc(s).replace(/(^|[\s(])\*(?=\S)([^*\n]*[^\s*])\*(?=$|[\s.,;:!?)])/gm, '$1<b>$2</b>').replace(/https?:\/\/(?:(?!&(?:quot|#39|lt|gt);)[^\s<])+/g, function (u) {
    var ekor = (u.match(/[.,;:!?)]+$/) || [''])[0]; u = u.slice(0, u.length - ekor.length);
    return '<a href="' + u + '"' + (u.indexOf(location.origin + '/') === 0 || u === location.origin ? '' : ' target="_blank" rel="noopener noreferrer"') + '>' + u + '</a>' + ekor;
  });
}
function cuplikKabar(s) { var t = String(s).replace(/^\s*(halo|hai|yth\.?|dear)[^\n]*\n+/i, '').replace(/\*(\S[^*\n]*)\*/g, '$1').replace(/\s+/g, ' ').trim(); return t.length > 150 ? t.slice(0, 150).replace(/\s+\S*$/, '') + '…' : t; }
/* kontak darurat di daftar. telepon: pakai tombol telepon (untuk HRD dan atasan) */
function daftarKontak(daftar, telepon) {
  return daftar.map(function (x) {
    return '<div><span class="avatar w-abu">' + ikon('user-round', 'ik-k') + '</span><span class="isi"><b>' + esc(x.nama) + '</b><small>' + esc(x.hubungan) + ' · <span class="num utuh">' + esc(x.no_hp) + '</span></small>' + (x.catatan ? '<small>' + esc(x.catatan) + '</small>' : '') + '</span>' + (telepon ? '<a class="btn btn-garis btn-kecil" href="tel:' + esc(x.no_hp) + '" aria-label="Telepon ' + esc(x.nama) + '">' + ikon('phone') + 'Telepon</a>' : '') + '</div>';
  }).join('');
}
/* angka di menu Dokumen dan titik di Profil mengikuti data yang baru saja diterima */
function selarasDokumen(n) { var b = Sesi.boot && Sesi.boot.badge; if (!b || (b.dokumen_ulang || 0) === n) return; b.dokumen_ulang = n; Shell.gambarMenu(); }
/* surat dari HRD: belum = yang belum ditandai sudah dibaca, ada = semua suratnya (menunya hanya muncul bila ada) */
function selarasSurat(belum, ada) { var b = Sesi.boot && Sesi.boot.badge; if (!b) return; ada = ada === undefined ? Math.max(b.surat_ada || 0, belum) : ada; if ((b.surat || 0) === belum && (b.surat_ada || 0) === ada) return; b.surat = belum; b.surat_ada = ada; Shell.gambarMenu(); }
/* isinya sengaja tidak disebut: layar HP bisa terlihat orang lain */
function kotakSurat(n) { return !n || !Sesi.boleh('surat') ? '' : '<a class="info-kotak kotak-luring kotak-kabar" href="#/surat?buka=1">' + ikon('mail') + '<span class="isi"><b>' + (n > 1 ? n + ' surat dari HRD belum Anda baca' : 'Ada surat dari HRD untuk Anda') + '</b><span>Baca, lalu tandai sudah dibaca.</span></span>' + ikon('chevron-right') + '</a>'; }
/* pinjaman yang diubah HRD dan menunggu jawaban; jumlahnya juga tidak disebut. ada = pernah meminjam atau boleh mengajukan */
function selarasPinjaman(jawab, ada) { var b = Sesi.boot && Sesi.boot.badge; if (!b) return; ada = ada === undefined ? b.pinjaman_ada || (jawab ? 1 : 0) : ada; if ((b.pinjaman_jawab || 0) === jawab && (b.pinjaman_ada || 0) === ada) return; b.pinjaman_jawab = jawab; b.pinjaman_ada = ada; Shell.gambarMenu(); }
function kotakPinjaman(n) { return !n || !Sesi.boleh('pinjaman') ? '' : '<a class="info-kotak kotak-luring kotak-kabar" href="#/pinjaman">' + ikon('hand-coins') + '<span class="isi"><b>Pengajuan pinjaman Anda perlu dijawab</b><span>Ada perubahan dari HRD. Setujui atau batalkan.</span></span>' + ikon('chevron-right') + '</a>'; }
/* Beranda: dokumen yang diminta ulang disebut lebih dulu. Yang belum lengkap cukup sebagai ajakan, hanya bila tidak ada hal lain, dan bisa ditunda seminggu. */
function kotakDokumen(d, sepi) {
  if (!d || !Sesi.boleh('dokumen')) return ''; var u = d.ulang[0];
  if (u) return '<a class="info-kotak kotak-luring kotak-kabar" href="#/dokumen">' + ikon('rotate-ccw') + '<span class="isi"><b>' + esc(u.nama) + ' perlu diunggah ulang</b><span>' + esc(u.catatan) + (d.ulang.length > 1 ? ' Dan ' + (d.ulang.length - 1) + ' dokumen lain.' : '') + '</span></span>' + ikon('chevron-right') + '</a>';
  if (!sepi || !d.kurang.length) return ''; var tunda = ''; try { tunda = Gudang.getItem('sa_tunda_dok') || ''; } catch (e) { } tunda = tunda.split('|'); if (tunda[0] === Sesi.me.id && Jam.sekarang() < +tunda[1]) return '';
  return '<div class="info-kotak kotak-luring kotak-dok">' + ikon('folder-lock') + '<div><b>Lengkapi data kepegawaian Anda</b><p>Belum ada: ' + esc(d.kurang.join(', ')) + '.</p><div class="aksi-kotak"><a class="btn btn-kecil btn-primer" href="#/dokumen">Lengkapi</a><button type="button" class="btn btn-kecil btn-hantu" data-aksi="tunda-dok">Nanti saja</button></div></div></div>';
}
function kotakKabar(daftar) {
  if (!Kabar.ada() || !daftar) return ''; var m = Kabar.tanda(), d = daftar.filter(function (x) { return !m[x.id]; }), x = d.filter(function (y) { return y.penting; })[0] || d[0]; if (!x) return '';
  return '<a class="info-kotak kotak-luring kotak-kabar" href="#/kabar' + (d.length === 1 ? '?id=' + x.id : '') + '">' + ikon('megaphone') + '<span class="isi"><b>' + esc(x.judul) + '</b><span>' +
    (d.length > 1 ? 'Dan ' + (d.length - 1) + ' pengumuman lain belum dibaca' : x.penting ? 'Penting. Ketuk untuk membaca dan mengonfirmasi' : 'Pengumuman baru, ketuk untuk membaca') + '</span></span>' + ikon('chevron-right') + '</a>';
}
Router.daftar('kabar', {
  judul: 'Pengumuman', kerangka: 'kartu',
  muat: function () { return [['pengumuman.saya', {}]]; },
  render: function (ctx) {
    var gambar = function (h) {
      if (ctx.basi()) return;
      Kabar.selaras(h.daftar.filter(function (x) { return x.baru; }));
      var d = Kabar.timpa(h.daftar), x = ctx.q.id ? d.filter(function (y) { return y.id === ctx.q.id; })[0] : null, kembali = '<a class="tautan-kembali" href="#/kabar">' + ikon('arrow-left') + 'Semua pengumuman</a>';
      // dibuka dari notifikasi: salinan di HP bisa lebih lama daripada pengumumannya
      if (ctx.q.id && !x && ctx.st.cari !== ctx.q.id) { ctx.st.cari = ctx.q.id; return Data.ambil('pengumuman.saya', {}, { paksa: true }).then(gambar, function () { gambar(h); }); }
      if (ctx.q.id && !x) { ctx.st.cari = ''; ctx.el.innerHTML = '<div class="hal-sempit">' + kembali + '<div class="kartu">' + (Shell.putus() ? kosong('wifi-off', 'Pengumuman ini belum tersimpan di HP', 'Buka lagi saat ada internet.') : kosong('megaphone', 'Pengumuman tidak tersedia', 'Mungkin sudah ditarik oleh pengirimnya, atau bukan untuk akun ini.')) + '</div></div>'; return; }
      if (x) {
        var konfirmasiDulu = x.penting && !x.dibaca && !x.milik;
        ctx.el.innerHTML = '<div class="hal-sempit hal-kabar">' + kembali + '<article class="kartu kartu-isi"><header>' + (x.penting ? '<span class="lencana l-telat">' + ikon('alert-circle') + 'Penting</span>' : '') + '<h1 class="judul-sedang">' + esc(x.judul) + '</h1><p class="redup kecil">' + esc(x.oleh || 'HRD') + ', ' + hariIndo(x.tanggal) + ' ' + esc(waktuIndo(x.tanggal)) + '</p></header>' +
          '<div class="isi-kabar">' + isiKabar(x.pesan) + '</div>' +
          (konfirmasiDulu ? '<div class="kaki-kabar"><button type="button" class="btn btn-primer btn-besar btn-blok" data-aksi="paham">' + ikon('check') + 'Saya sudah membaca</button><p class="redup kecil">Nama Anda dan waktunya tercatat untuk HRD.</p></div>'
            : x.penting && x.dibaca ? '<p class="kaki-kabar beres" tabindex="-1">' + ikon('check-circle-2') + '<span>Anda mengonfirmasi pada ' + esc(waktuIndo(x.dibaca)) + '</span></p>' : '') + '</article></div>';
        ctx.aksi({ paham: function () { Kabar.tandai(x.id, true); ctx.st.fokus = true; Toast.sukses(Shell.putus() ? 'Tercatat. Dikirim ke HRD saat ada internet.' : 'Terima kasih, sudah tercatat.'); Router.tampilkan({ diam: true }); } });
        if (ctx.st.fokus) ctx.nanti(function () { var k = $('.kaki-kabar.beres', ctx.el); ctx.st.fokus = false; if (k) k.focus({ preventScroll: true }); });      // tombolnya sudah diganti keterangan
        if (!x.dibaca && !x.penting && !x.milik) ctx.nanti(function () { Kabar.tandai(x.id); });
        return;
      }
      ctx.el.innerHTML = '<div class="hal-sempit"><div class="kepala-hal"><div><h1>Pengumuman</h1><p>Tersimpan di sini selama 12 bulan</p></div></div><section class="kartu">' +
        (d.length ? '<div class="daftar daftar-kabar">' + d.map(function (y) {
          return '<a href="#/kabar?id=' + y.id + '"' + (y.baru ? ' class="baru"' : '') + '><span class="avatar ' + (y.baru ? 'w-biru' : 'w-abu') + '">' + ikon('megaphone', 'ik-k') + '</span><span class="isi"><b>' + esc(y.judul) + '</b><small class="cuplikan">' + esc(cuplikKabar(y.pesan)) + '</small><small>' + esc(waktuIndo(y.tanggal)) + '</small></span>' +
            (y.baru ? '<span class="lencana ' + (y.penting ? 'l-telat">' + ikon('alert-circle') + 'Penting' : 'l-info">Baru') + '</span>' : '') + '</a>';
        }).join('') + '</div>' : kosong('megaphone', 'Belum ada pengumuman', 'Kabar dari perusahaan akan tersimpan di sini, jadi bisa dibaca lagi kapan saja.')) + '</section></div>';
    };
    return ctx.data().then(function (h) { return gambar(h[0]); });
  }
});

/* ---------- PROFIL ---------- */
Router.daftar('profil', {
  judul: 'Profil', kerangka: 'kartu',
  muat: function () { return [['profil.data', {}]]; },
  render: function (ctx) {
    return ctx.data().then(function (h) {
      if (ctx.basi()) return;
      var p = h[0], w = p.wajah, qr = null;
      ctx.el.innerHTML = '<div class="hal-sempit"><div class="kartu kartu-isi profil-kepala">' + avatar(p.nama, 'besar') + '<div><h1 class="judul-sedang">' + esc(p.nama) + '</h1><p class="redup">' + ([p.jabatan, p.departemen].filter(Boolean).map(esc).join(', ') || 'NIK ' + esc(p.nik)) + '</p><span class="lencana l-netral">' + esc(p.peran) + '</span></div></div>' +
        (Sesi.boleh('dokumen') ? '<a class="kartu kartu-cuti tautan-dok" href="#/dokumen"><span class="avatar w-biru">' + ikon('folder-lock') + '</span><span class="isi"><b>Dokumen & kontak darurat</b><small>' + ((Sesi.boot.badge || {}).dokumen_ulang ? Sesi.boot.badge.dokumen_ulang + ' dokumen perlu diunggah ulang' : 'KTP, ijazah, kontrak, dan yang dihubungi saat darurat') + '</small></span>' + ikon('chevron-right') + '</a>' : '') +
        (Sesi.boleh('surat') && (Sesi.boot.badge || {}).surat_ada ? '<a class="kartu kartu-cuti tautan-dok" href="#/surat"><span class="avatar ' + (Sesi.boot.badge.surat ? 'w-jingga' : 'w-abu') + '">' + ikon(Sesi.boot.badge.surat ? 'mail' : 'mail-open') + '</span><span class="isi"><b>Surat dari HRD</b><small>' + (Sesi.boot.badge.surat ? Sesi.boot.badge.surat + ' belum Anda baca' : 'Semua sudah Anda baca') + '</small></span>' + ikon('chevron-right') + '</a>' : '') +
        (Sesi.boleh('pinjaman') && (Sesi.boot.badge || {}).pinjaman_ada ? '<a class="kartu kartu-cuti tautan-dok" href="#/pinjaman"><span class="avatar ' + (Sesi.boot.badge.pinjaman_jawab ? 'w-jingga' : 'w-hijau') + '">' + ikon('hand-coins') + '</span><span class="isi"><b>Pinjaman</b><small>' + (Sesi.boot.badge.pinjaman_jawab ? 'Ada perubahan yang perlu Anda jawab' : 'Ajukan, lihat sisa dan jadwal potongannya') + '</small></span>' + ikon('chevron-right') + '</a>' : '') +
        '<div class="kisi k2"><section class="kartu"><div class="kartu-kepala"><h2>Data diri</h2></div><div class="kartu-isi"><dl class="kunci-baris"><dt>NIK</dt><dd class="num">' + esc(p.nik) + '</dd><dt>Email</dt><dd>' + emailHtml(p.email) + '</dd><dt>No. HP</dt><dd class="num">' + esc(p.no_hp || '-') + '</dd>' +
        '<dt>Cabang</dt><dd>' + esc(p.cabang || '-') + '</dd><dt>Jadwal</dt><dd>' + esc(p.jadwal) + '</dd><dt>Bergabung</dt><dd>' + (p.tanggal_masuk ? tglIndo(p.tanggal_masuk, true) : '-') + '</dd></dl><p class="redup kecil" style="margin-top:12px">Perubahan data diri dilakukan oleh HRD.</p></div></section>' +
        '<section class="kartu-qr"><div class="qr" id="qr-saya" aria-label="Kode QR absensi"></div><div class="kq-isi"><div class="label-qr">Kartu QR absensi</div><h2>' + esc(p.nama) + '</h2><div class="num nik">' + esc(p.nik) + '</div>' +
        '<p class="kq-ket">Tunjukkan ke petugas pos bila absen dengan kamera tidak memungkinkan. Jangan bagikan ke orang lain.</p><button class="btn btn-garis" data-aksi="unduh-qr">' + ikon('download') + 'Simpan QR</button></div></section></div>' +
        '<div class="kisi k2" style="margin-top:16px"><section class="kartu"><div class="kartu-kepala"><h2>Perangkat terdaftar</h2><button class="btn btn-kecil btn-garis" data-aksi="daftar-hp">' + ikon('smartphone') + 'Daftarkan HP ini</button></div><div class="daftar">' +
        (p.perangkat.length ? p.perangkat.map(function (d) { return '<div class="baris-status"><span class="avatar">' + ikon('smartphone', 'ik-k') + '</span><div class="isi"><b>' + esc(d.model) + '</b><small>Terdaftar ' + tglIndo(d.tanggal) + '</small></div>' + lencana(d.status) + '</div>'; }).join('') : '<div class="redup">Belum ada. Perangkat otomatis terdaftar saat absen pertama.</div>') +
        '</div><div class="kartu-isi redup kecil" style="padding-top:0">Perangkat ini: ' + esc(Perangkat.model()) + '</div></section>' +
        '<section class="kartu"><div class="kartu-kepala"><h2>Wajah & privasi</h2>' + lencana(w.status === 'belum' ? 'belum_wajah' : w.status) + '</div><div class="kartu-isi">' +
        (w.status === 'aktif' ? '<p class="redup kecil">Terdaftar ' + tglIndo(w.tanggal) + '. Persetujuan biometrik diberikan ' + tglIndo(w.consent) + '.</p><button class="btn btn-garis btn-kecil" style="margin-top:12px" data-aksi="minta-ulang">' + ikon('rotate-ccw') + 'Ajukan daftar ulang wajah</button>'
          : w.status === 'minta_ulang' ? '<p class="redup">Permintaan daftar ulang menunggu persetujuan HRD.</p>' : '<p class="redup">Wajah belum terdaftar.</p><a class="btn btn-primer btn-kecil" style="margin-top:12px" href="#/daftar-wajah">' + ikon('scan-face') + 'Daftarkan wajah</a>') +
        '<hr class="pemisah"><label class="baris-antara"><span><b>Terima pesan pengumuman</b><br><span class="redup kecil">Lewat WhatsApp, email, atau notifikasi HP.' + (Kabar.ada() ? ' Bila dimatikan, isinya tetap bisa dibaca di menu <a href="#/kabar">Pengumuman</a>.' : '') + '</span></span><span class="saklar"><input type="checkbox" data-aksi="optout" ' + (p.optout ? '' : 'checked') + '><span></span></span></label></div></section></div>' +
        NotifHP.kartu() + (MODE_DEMO ? '' : '<section class="kartu" style="margin-top:16px"><div class="kartu-kepala"><h2>Absen tanpa sinyal</h2><div id="st-luring"></div></div><div class="kartu-isi"><p class="redup kecil" id="ket-luring">Memeriksa…</p></div></section>') +
        '<section class="kartu" style="margin-top:16px" data-wadah-instal' + (PWA.bisa() ? '' : ' hidden') + '><div class="kartu-isi baris-antara"><div><h2>Instal aplikasi</h2><p class="redup kecil">Buka absen langsung dari layar utama, tanpa mengetik alamat.</p></div><button type="button" class="btn btn-garis" data-instal="tetap" aria-label="Instal aplikasi">' + ikon('download') + 'Instal</button></div></section>' +
        '<section class="kartu" style="margin-top:16px"><div class="kartu-isi">' + pilihTemaHtml() + '<p class="redup kecil" style="margin-top:8px">Pilihan tampilan tersimpan di peramban ini.</p></div></section>' +
        '<section class="kartu" style="margin-top:16px"><div class="kartu-kepala"><h2>Keamanan akun</h2></div><div class="kartu-isi grup-btn tombol-tumpuk"><a class="btn btn-garis" href="#/ganti-sandi">' + ikon('key-round') + 'Ganti kata sandi</a>' +
        '<button class="btn btn-garis" data-aksi="keluar-semua">' + ikon('log-out') + 'Keluar dari semua perangkat</button><button class="btn btn-bahaya" data-aksi="keluar">' + ikon('log-out') + 'Keluar</button></div></section></div>';
      Luring.gambarKartu(ctx.el); NotifHP.gambarKartu(ctx.el); ctx.aksi(NotifHP.aksi());
      if (ctx.q.lihat) ctx.nanti(function () { var e = $(ctx.q.lihat === 'notif' ? '#kartu-notif' : '#qr-saya'); if (e) e.closest('section').scrollIntoView({ block: 'center' }); history.replaceState(null, '', '#/profil'); Router.q = {}; });
      ctx.nanti(function () { muatSkrip('vendor/qrcode-generator.js').then(function () { var q = qr = qrcode(0, 'M'); q.addData('SA:' + p.token_qr); q.make(); var e = $('#qr-saya'); if (e) e.innerHTML = q.createImgTag(8, 0, 'QR ' + esc(p.nama)); }).catch(function () { }); });
      ctx.aksi({
        'unduh-qr': function () { if (!qr) return; var a = document.createElement('a'); a.href = qr.createDataURL(10, 40); a.download = 'QR-' + p.nik + '.gif'; a.click(); },   // tepi putih 4 modul supaya tetap terbaca dari galeri berlatar gelap
        'daftar-hp': function (b) { sibuk(b, T('perangkat.daftar', { device: Perangkat.info() })).then(function (r) { Toast[r.status === 'aktif' ? 'sukses' : 'info'](r.pesan); Router.muatUlang(); }, function (e) { Toast.galat(pesanGalat(e)); }); },
        'minta-ulang': function () { konfirmasi('Ajukan daftar ulang wajah?', 'HRD akan meninjau permintaan Anda. Setelah disetujui, Anda dapat mendaftarkan wajah kembali.', { catatan: 'Alasan', catatanWajib: true, label: 'Kirim permintaan' }).then(function (al) { if (!al) return; T('wajah.mintaUlang', { alasan: al }).then(function () { Toast.sukses('Permintaan terkirim ke HRD.'); Router.muatUlang(); }, function (e) { Toast.galat(pesanGalat(e)); }); }); },
        optout: function (el) { T('profil.optout', { optout: !el.checked }).then(function () { Toast.sukses(el.checked ? 'Pesan pengumuman diaktifkan.' : 'Anda tidak akan dikirimi pesan pengumuman.'); }, function (e) { el.checked = !el.checked; Toast.galat(pesanGalat(e)); }); },
        'keluar-semua': function () { konfirmasi('Keluar dari semua perangkat?', 'Semua sesi aktif, termasuk di perangkat ini, akan diakhiri.', { bahaya: true, label: 'Keluar semua' }).then(function (y) { if (y) T('auth.keluarSemua').then(function () { Sesi.keluar(); }); }); },
        tema: function (b) { pilihTema(b); },
        'siapkan-luring': function (b) { if (Shell.putus()) return Toast.peringatan('Perlu internet untuk menyiapkannya.'); sibuk(b, Luring.ambil(true).then(function () { return Luring.bekal() ? Luring.unduhMesin().then(function () { Luring.catat({ mesin: true }); }) : null; })).catch(function () { Toast.galat('Unduhan terputus. Coba lagi saat sinyalnya lebih baik.'); }).then(function () { Luring.gambarKartu(); }); },
        keluar: function () { Sesi.mintaKeluar(); }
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
