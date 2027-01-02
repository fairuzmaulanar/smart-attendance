/* ============================================================
   ABSEN TANPA SINYAL
   Selagi ada sinyal, HP mengambil BEKAL dari server: tiket bertanda tangan, tantangan gerakan wajah, jadwal 7 hari, dan lokasi kantor.
   Saat sinyal hilang, absen direkam di HP memakai bekal itu, lalu dikirim sendiri begitu HP terhubung dan aplikasi terbuka.
   Yang memutuskan sah atau tidak tetap server: wajah, lokasi, dan jam diperiksa ulang di sana.
   Tersimpan di HP:
   - luring_<akun>       salinan menu, beranda, jadwal, dan bekal. Dihapus saat keluar.
   - absen_luring_<akun> absen yang belum terkirim. TIDAK dihapus saat keluar, supaya absen orang tidak hilang.
   - istirahat_<akun>    ketukan istirahat yang belum terkirim (js/karyawan.js). Sama: tidak dihapus saat keluar.
   - sa_jam              jam HP tertinggi sejak terakhir terhubung, untuk mengenali jam yang dimundurkan.
   Mode demo tidak memakai berkas ini: datanya memang di peramban, tidak pernah terputus.
   ============================================================ */
'use strict';
aksiBaca('absen.bekal');
var Luring = {
  SERVER: '1.6.0', SEGAR: 6 * 3600e3, UMUR_GAGAL: 7 * 864e5, LEWAT: /^(beranda\.data|jadwal\.saya|absen\.riwayat|pengumuman\.saya)\|/,   // jawaban server yang ikut disimpan di HP
  MESIN: ['face-api.js', 'model/tiny_face_detector_model-weights_manifest.json', 'model/tiny_face_detector_model.bin', 'model/face_landmark_68_model-weights_manifest.json', 'model/face_landmark_68_model.bin',
    'model/face_expression_model-weights_manifest.json', 'model/face_expression_model.bin', 'model/face_recognition_model-weights_manifest.json', 'model/face_recognition_model.bin'],
  d: null, uid: '', sibuk: false, jeda: 0, _t: null, _dasar: null,

  /* ---------- simpanan ---------- */
  _baca: function (k, kosong) { try { return JSON.parse(localStorage.getItem(k) || 'null') || kosong; } catch (e) { return kosong; } },
  _tulis: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } },
  data: function () { if (this.uid !== Sesi.uid || !this.d) { this.uid = Sesi.uid; this.d = (Sesi.uid && this._baca('luring_' + Sesi.uid, null)) || {}; } return this.d; },
  catat: function (o) { if (MODE_DEMO || !Sesi.uid) return; var d = this.data(); Object.keys(o).forEach(function (k) { d[k] = o[k]; }); this._tulis('luring_' + this.uid, d); },
  lupakan: function () { try { localStorage.removeItem('luring_' + Sesi.uid); } catch (e) { } this.d = null; this.uid = ''; clearTimeout(this._t); },
  /** foto keadaan terakhir: dipakai membuka aplikasi tanpa internet */
  potret: function () {
    if (MODE_DEMO || !Sesi.boot) return; var o = {}, self = this;
    Object.keys(Data.c).forEach(function (k) { if (self.LEWAT.test(k)) o[k] = { d: Data.c[k].d, t: Data.c[k].t, h: Data.c[k].h }; });
    if (Object.keys(o).length) this.catat({ isi: o });
  },
  boot: function () { return MODE_DEMO ? null : this.data().boot || null; },
  /** isi simpanan beranda, jadwal, dan riwayat dari salinan terakhir */
  pulihkan: function () { var o = this.data().isi || {}; Object.keys(o).forEach(function (k) { if (!Data.c[k]) { lengkapi(k.split('|')[0], { ok: true, data: o[k].d }); Data.c[k] = { d: o[k].d, t: o[k].t, h: o[k].h, basi: true }; } }); },

  /* ---------- jam HP: dimundurkan sejak terakhir terhubung? ---------- */
  mundur: function () {
    var kini = Date.now(), dasar = kini - (window.performance ? performance.now() : 0), j = this._baca('sa_jam', null);
    if (this._dasar === null) this._dasar = dasar;
    var m = Math.max(this._dasar - dasar, j ? j.maks - kini : 0); this._dasar = Math.max(this._dasar, dasar);
    if (!j || kini > j.maks) this._tulis('sa_jam', { maks: kini });
    return m > 60000 ? Math.round(m / 1000) : 0;
  },
  /** server baru saja menjawab: jam HP yang sekarang menjadi patokan baru */
  tersambung: function () {
    if (MODE_DEMO) return; var kini = Date.now(); this._dasar = kini - (window.performance ? performance.now() : 0);
    if (kini - (this._kontak || 0) < 20000 && kini >= this._kontak) return; this._kontak = kini; this._tulis('sa_jam', { maks: kini });
    if (this.menunggu().length) this.jadwalkan(1500); else if (Istirahat.antre().length) Istirahat.susul(1500);
  },

  /* ---------- bekal ---------- */
  aktif: function () { return !MODE_DEMO && !!Sesi.boot && !serverSebelum(this.SERVER) && /^(ya|on|1|true)$/i.test((Sesi.boot.setting || {}).ABSEN_OFFLINE || ''); },
  bekal: function () { var b = this.data().bekal; return b && b.aktif && this.aktif() && Jam.sekarang() < b.sampai ? b : null; },
  bebas: function (b) { var q = {}; this.antrean().forEach(function (x) { q[x.id] = 1; }); return b.tantangan.map(function (t, i) { return i; }).filter(function (i) { return !q[b.nomor + '-' + i] && (b.dipakai || []).indexOf(i) < 0; }); },
  /** apakah HP ini punya bekal untuk absen tanpa sinyal sekarang */
  bisa: function () { var b = this.bekal(); return !!(b && this.data().mesin && this.bebas(b).length && this.hari(b, this.tglShift(b))); },
  ambil: function (paksa) {
    var self = this, d = this.data(), b = d.bekal, sesi = Sesi.ke;
    if (!Sesi.token || MODE_DEMO || !Sesi.boot || navigator.onLine === false || this._ambil) return Promise.resolve();
    if (!this.aktif()) { if (b) this.catat({ bekal: null }); return Promise.resolve(); }
    if (!paksa && b && b.diambil && Date.now() - b.diambil < (b.aktif ? this.SEGAR : 18e5) && Date.now() >= b.diambil && (!b.aktif || this.bebas(b).length > 4)) return Promise.resolve();
    return (this._ambil = API.panggil('absen.bekal', { waktu_klien: Date.now(), device: Perangkat.info() }, { diam: true }).then(function (r) {
      if (sesi !== Sesi.ke) return; r.diambil = Date.now(); r.dipakai = []; self.catat({ bekal: r });
      if (r.aktif && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () { });   // minta peramban tidak membuang absen yang belum terkirim
    }).catch(function () { }).then(function () { self._ambil = null; }));
  },
  /* mesin pengenal wajah (±8 MB, sekali saja) harus sudah ada di HP */
  _simpananMesin: function () { return window.caches ? caches.open('sa-vendor') : Promise.reject(new Error('tidak didukung')); },
  mesinKurang: function () {
    var daftar = this.MESIN;
    return this._simpananMesin().then(function (c) { return Promise.all(daftar.map(function (f) { return c.match('vendor/face-api/' + f, { ignoreSearch: true }).then(function (h) { return h ? '' : f; }); })); }).then(function (x) { return x.filter(Boolean); });
  },
  unduhMesin: function () {
    var self = this;
    return this.mesinKurang().then(function (k) { return self._simpananMesin().then(function (c) { return k.reduce(function (p, f) { return p.then(function () { return c.add('vendor/face-api/' + f); }); }, Promise.resolve()); }); });
  },
  /** disiapkan saat senggang. Unduhan besar menunggu koneksi yang layak */
  siapkan: debounce(function () {
    var self = Luring, k = navigator.connection || {};
    self.ambil().then(function () { if (self.bekal() && navigator.onLine !== false && !k.saveData && !/2g|3g/.test(k.effectiveType || '')) return self.unduhMesin(); }).catch(function () { }).then(function () { return self.mesinKurang(); }).then(function (k) { self.catat({ mesin: !k.length }); }).catch(function () { }).then(function () { self.gambarKartu(); Shell.statusJaringan(); });
  }, 4000),
  /** untuk halaman Profil: [siap, judul, keterangan, bisaDiunduh] */
  keadaan: function () {
    var b = this.data().bekal, tgl = function (ms) { return tglIndo(tglLokal(ms, Jam.zona), true); };
    if (serverSebelum(this.SERVER)) return Promise.resolve([false, 'Belum tersedia', 'Server perlu diperbarui dulu oleh admin.']);
    if (!this.aktif()) return Promise.resolve([false, 'Tidak dipakai', 'Perusahaan Anda tidak memakai absen tanpa sinyal.']);
    if (!b) return Promise.resolve([false, 'Belum siap', 'Buka aplikasi sekali lagi saat ada internet.', true]);
    if (!b.aktif) return Promise.resolve([false, 'Belum siap', { WAJAH: 'Daftarkan wajah Anda dulu.', PERANGKAT: 'HP ini belum disetujui HRD.' }[b.alasan] || 'Buka aplikasi sekali lagi saat ada internet.', b.alasan !== 'WAJAH' && b.alasan !== 'PERANGKAT']);
    if (!this.bekal()) return Promise.resolve([false, 'Belum siap', 'HP ini sudah lebih dari 7 hari tidak terhubung. Buka aplikasi saat ada internet.', true]);
    return this.mesinKurang().then(function (k) {
      return k.length ? [false, 'Belum siap', 'Pengenal wajah belum diunduh ke HP ini, sekitar 8 MB dan cukup sekali.', true]
        : [true, 'Siap dipakai', 'Berlaku sampai ' + tgl(b.sampai) + ' dan diperpanjang sendiri setiap aplikasi dibuka saat ada internet.'];
    }, function () { return [false, 'Tidak didukung', 'Peramban ini tidak bisa menyimpan data untuk absen tanpa sinyal. Pakai Chrome atau Safari terbaru.']; });
  },

  /* ---------- jadwal di HP ---------- */
  hari: function (b, tgl) { return (b.hari || []).filter(function (x) { return x.tgl === tgl; })[0] || null; },
  /** tanggal shift, aturannya sama dengan server: shift malam ikut tanggal mulainya */
  tglShift: function (b, ms) {
    ms = ms || Jam.sekarang(); var z = b.zona || Jam.zona, t = tglLokal(ms, z), kemarin = tambahHari(t, -1), jk = this.hari(b, kemarin), menit = function (s) { return +s.slice(0, 2) * 60 + +s.slice(3, 5); };
    if (jk && jk.ada && menit(jk.jam_pulang) <= menit(jk.jam_masuk) && menit(jamLokal(ms, z)) <= menit(jk.jam_pulang) + 240) { var h = this.hari(b, t); if (!(h && h.kerja && h.buka && ms >= h.buka)) return kemarin; }
    return t;
  },
  /** beranda.data menurut keadaan sekarang: ganti hari bila salinannya kemarin, lalu ditimpa absen yang masih tersimpan di HP */
  timpa: function (b) {
    if (MODE_DEMO || !b) return b;
    var bk = this.data().bekal, o = Object.assign({}, b), q;
    if (bk && bk.aktif && Jam.sekarang() - (b.server || 0) > 60000) {
      var t = this.tglShift(bk), h = this.hari(bk, t);
      if (h && t > b.tgl) {
        o.tgl = t; o.jadwal = h; o.masuk = o.pulang = null; o.berikut = 'masuk'; o.istirahat = h.istirahat ? { jatah: h.istirahat, toleransi: b.istirahat ? b.istirahat.toleransi : 5, maks: b.istirahat ? b.istirahat.maks : 6, lokasi: b.istirahat ? b.istirahat.lokasi : 0, menit: 0, tutup: 0, lewat: 0, lupa: 0, jalan: null, daftar: [] } : null; o.status = h.izin ? h.izin.status : h.ada && !h.kerja ? 'libur' : 'belum'; o.label = h.izin ? h.izin.label : o.status === 'libur' ? 'Libur' : 'Belum absen'; o.kategori = h.izin ? h.izin.kategori : '';
        if (t.slice(0, 7) !== b.tgl.slice(0, 7)) { o.bulan = {}; Object.keys(b.bulan).forEach(function (k) { o.bulan[k] = 0; }); }
      }
    }
    q = this.menunggu().filter(function (x) { return x.tgl === o.tgl; });
    q.forEach(function (x) { if (!o[x.jenis]) o[x.jenis] = { jam: x.jam, status: 'menunggu', telat: 0, jarak: x.jarak, skor: null, metode: 'WAJAH', foto: 0, tgl: x.tgl, tunggu: 1 }; });
    if (q.length) { o.berikut = o.pulang ? 'selesai' : 'pulang'; if (o.status === 'belum' || o.status === 'libur') { o.status = 'menunggu'; o.label = 'Belum terkirim'; } }
    return o;
  },
  /** absen yang baru diterima server dicatat juga di salinan, supaya "sudah masuk" tidak lupa bila sinyal langsung hilang */
  hasil: function (h) {
    if (MODE_DEMO || !h || h.status === 'ditolak') return; var k = Data.kunci('beranda.data', {}), e = Data.c[k]; if (!e || !e.d) return;
    var b = this.timpa(e.d); if (b.tgl !== h.tgl) return;
    b = Object.assign({}, b); b[h.jenis] = { id: h.id, jam: String(h.waktu).slice(0, 5), status: h.status, telat: h.telat || 0, jarak: h.jarak, skor: typeof h.skor_wajah === 'number' ? h.skor_wajah : null, metode: 'WAJAH', foto: 1, tgl: h.tgl };
    b.berikut = b.pulang ? 'selesai' : 'pulang'; if (h.jenis === 'masuk') { b.status = h.status === 'valid' ? 'hadir' : h.status; b.label = { hadir: 'Hadir', terlambat: 'Terlambat', ditandai: 'Ditandai' }[b.status] || b.label; }
    e.d = b; this.potret();
  },

  /* ---------- merekam ---------- */
  /** pengganti jawaban absen.mulai saat tidak ada sinyal */
  mulai: function (jenis) {
    var b = this.bekal(), bebas = b ? this.bebas(b) : [], tgl = b && this.tglShift(b), h = b && this.hari(b, tgl), galat = function (kode, pesan) { throw new ApiError(kode, pesan); }, kini = Jam.sekarang();
    if (!b || !bebas.length || !h) galat('JARINGAN', 'HP ini belum disiapkan untuk absen tanpa sinyal. Buka aplikasi sekali saat ada internet, setelah itu absen bisa dilakukan tanpa sinyal.');
    if (jenis === 'masuk' && h.ada && h.kerja && kini < h.buka) galat('BELUM_WAKTUNYA', 'Absen masuk dibuka pukul ' + jamLokal(h.buka, b.zona) + '.');
    if (jenis === 'masuk' && h.ada && h.kerja && kini > h.tPulang) galat('LEWAT_JADWAL', 'Jadwal kerja hari ini sudah berakhir. Ajukan koreksi absen saat ada internet.');
    var n = bebas[(b.giliran || 0) % bebas.length]; b.giliran = (b.giliran || 0) + 1; this.catat({ bekal: b });   // coba lagi = tantangan lain
    return { luring: true, tiket: b.tiket, nomor: b.nomor, ke: n, tantangan: b.tantangan[n], tgl: tgl, cabang: b.cabang, akurasiMaks: b.akurasiMaks, maksJam: b.maksJam };
  },
  /** simpan satu absen di HP. m = jawaban mulai (luring) atau cadangan dari absen.mulai */
  simpan: function (m, isi, jarak) {
    var b = this.data().bekal || {}, wk = isi.waktu_klien, ts = wk + Jam.off, z = b.zona || Jam.zona, id = m.nomor + '-' + m.ke;
    var x = { id: id, jenis: isi.jenis, wk: wk, ts: ts, tgl: m.tgl || tglLokal(ts, z), jam: jamLokal(ts, z), jarak: jarak ? Math.round(jarak.d) : null, cabang: jarak ? jarak.c.nama : '', status: 'menunggu', coba: 0, batas: ts + (m.maksJam || b.maksJam || 48) * 3600e3,
      isi: { tiket: m.tiket, ke: m.ke, jenis: isi.jenis, descriptor: isi.descriptor, liveness: isi.liveness, foto: isi.foto, waktu_klien: wk, device: isi.device, gps: isi.gps, mundur: this.mundur() } };
    var q = this.antrean().filter(function (y) { return y.id !== id; }); q.push(x);
    if (!this._tulis('absen_luring_' + Sesi.uid, q)) throw new ApiError('PENUH', 'Penyimpanan HP penuh, jadi absen tidak bisa disimpan. Hapus beberapa foto atau berkas di HP, lalu coba lagi.');
    if (b.nomor === m.nomor) { b.dipakai = (b.dipakai || []).concat([m.ke]); this.catat({ bekal: b }); }
    this.jadwalkan(15000); return x;
  },

  /* ---------- antrean ---------- */
  antrean: function () { return MODE_DEMO || !Sesi.uid ? [] : this._baca('absen_luring_' + Sesi.uid, []); },
  menunggu: function () { return this.antrean().filter(function (x) { return x.status === 'menunggu'; }).sort(function (a, b) { return a.wk - b.wk; }); },
  gagal: function () { return this.antrean().filter(function (x) { return x.status === 'gagal'; }); },
  ubah: function (id, o) {   // o null = hapus
    var q = this.antrean().filter(function (x) { return x.id !== id || o; }).map(function (x) { return x.id === id ? Object.assign(x, o) : x; });
    try { if (q.length) this._tulis('absen_luring_' + Sesi.uid, q); else localStorage.removeItem('absen_luring_' + Sesi.uid); } catch (e) { }
  },
  /** jumlah absen milik siapa pun yang belum terkirim dari HP ini (halaman masuk) */
  tertinggal: function () {
    var n = 0, self = this; if (MODE_DEMO) return 0;
    try { Object.keys(localStorage).forEach(function (k) { if (k.indexOf('absen_luring_') === 0) n += self._baca(k, []).filter(function (x) { return x.status === 'menunggu'; }).length; }); } catch (e) { } return n;
  },
  jadwalkan: function (ms) { var self = this; clearTimeout(this._t); this._t = setTimeout(function () { self.kirim(); }, ms); },
  /** kirim satu absen. Hasil: 'terkirim' | 'gagal' (jangan diulang) | 'nanti' */
  _satu: function (x, batasMs) {
    var self = this, sesi = Sesi.ke;
    return API.panggil('absen.susulan', Object.assign({}, x.isi, { kirim_klien: Date.now() }), { diam: true, tanpaSegar: true, reqId: 'luring-' + x.id, batasMs: batasMs, sekali: true }).then(function (h) {
      if (sesi !== Sesi.ke) return ['nanti'];
      if (h.status === 'ditolak') { self._tolak(x, h.pesan); return ['gagal', h]; }
      self.ubah(x.id, null); return ['terkirim', h];
    }, function (e) {
      if (sesi !== Sesi.ke) return ['nanti'];
      if (e.code === 'DUPLIKAT') { self.ubah(x.id, null); return ['terkirim', { ganda: true, jenis: x.jenis, pesan: e.message }]; }
      if (/^(JARINGAN|SERVER_BUSY|AUTH_REQUIRED|GANTI_SANDI|SERVER_LAMA|PERANGKAT_MENUNGGU)$/.test(e.code) || (e.code === 'SERVER' && (x.coba || 0) < 8)) { if (e.code !== 'JARINGAN') self.ubah(x.id, { coba: (x.coba || 0) + 1 }); return ['nanti', e]; }
      self._tolak(x, e.message); return ['gagal', e];
    });
  },
  _tolak: function (x, pesan) { this.ubah(x.id, { status: 'gagal', pesan: pesan, isi: null, pada: Date.now() }); },   // foto dan data wajah tidak perlu disimpan lagi
  /** kirim semua yang menunggu, dari yang terlama, satu per satu */
  kirim: function (manual) {
    var self = this, sesi = Sesi.ke, terkirim = [], gagal = [];
    if (this.sibuk || MODE_DEMO || !Sesi.token || !Sesi.me || !this.menunggu().length) return Promise.resolve();
    if (navigator.onLine === false) { if (manual) Toast.peringatan('Masih belum ada sinyal. Absen tetap tersimpan di HP ini.'); return Promise.resolve(); }
    this.sibuk = true;
    var lanjut = function () {
      var x = self.menunggu()[0]; if (!x || sesi !== Sesi.ke) return Promise.resolve('');
      return self._satu(x, 60000).then(function (r) { if (r[0] === 'nanti') return r[1] || ''; (r[0] === 'terkirim' ? terkirim : gagal).push([x, r[1]]); return lanjut(); });
    };
    return lanjut().catch(function () { return ''; }).then(function (e) {
      self.sibuk = false; if (sesi !== Sesi.ke) return;
      if (terkirim.length || gagal.length) {
        self.jeda = 0; Data.setelahTulis();
        if (terkirim.length === 1) { var y = terkirim[0]; Toast.sukses(y[1].ganda ? y[1].pesan : 'Absen ' + y[0].jenis + ' pukul ' + y[0].jam + ' sudah terkirim.'); } else if (terkirim.length) Toast.sukses(terkirim.length + ' absen sudah terkirim.');
        if (gagal.length) Toast.galat(gagal.length === 1 ? 'Absen ' + gagal[0][0].jenis + ' tidak diterima server. Lihat alasannya di Beranda.' : gagal.length + ' absen tidak diterima server. Lihat alasannya di Beranda.');
        self.ambil(true); if (Router.kini && Router.kini !== 'absen') Router.segarkanDiam();
      } else if (manual && e) Toast.peringatan(e.code === 'JARINGAN' ? 'Belum bisa terhubung. Absen tetap tersimpan di HP ini.' : pesanGalat(e));
      if (!self.menunggu().length && Istirahat.antre().length) Istirahat.susul(300);      // istirahat menunggu absen masuknya terkirim dulu
      if (self.menunggu().length) { self.jeda = Math.min(e && e.code === 'JARINGAN' ? 60000 : 9e5, Math.max(45000, self.jeda * 2)); self.jadwalkan(self.jeda); }
    });
  },
  /** dipanggil saat aplikasi terbuka, terlihat lagi, atau terhubung lagi */
  bangun: function () {
    if (MODE_DEMO || !Sesi.token || !Sesi.me) return; this.mundur(); var self = this, lama = Date.now() - this.UMUR_GAGAL;
    this.gagal().forEach(function (x) { if (x.pada < lama) self.ubah(x.id, null); });
    if (this.menunggu().length) this.jadwalkan(800); else if (Istirahat.antre().length) Istirahat.susul(800); this.siapkan();
  },

  /* ---------- tampilan ---------- */
  /** kartu di Profil, digambar lagi sendiri setelah penyiapan selesai */
  gambarKartu: function (akar) {   // akar: halaman yang sedang digambar, belum tentu sudah terpasang di layar
    var e = $('#ket-luring', akar || document), t = $('#st-luring', akar || document); if (!e) return;
    this.keadaan().then(function (k) {
      e.textContent = k[2];
      t.innerHTML = k[0] ? lencana('aktif', k[1]) : k[3] ? '<button type="button" class="btn btn-garis btn-kecil" data-aksi="siapkan-luring" data-sibuk="Menyiapkan…">' + ikon('download') + 'Siapkan</button>' : lencana('nonaktif', k[1]);
    });
  },
  /** kotak di Beranda: absen yang belum terkirim dan yang tidak diterima server */
  kotak: function () {
    var q = this.menunggu(), hariIni = tglLokal(Jam.sekarang(), Jam.zona), kapan = function (x) { return (x.tgl === hariIni ? 'hari ini' : hariIndo(x.tgl) + ', ' + tglIndo(x.tgl)) + ' pukul ' + x.jam; };
    var tiba = q.length ? Math.min.apply(null, q.map(function (x) { return x.batas; })) : 0, tglB = q.length && tglLokal(tiba, Jam.zona);
    return (q.length ? '<div class="info-kotak kotak-luring">' + ikon('hourglass') + '<div><b>' + (q.length === 1 ? 'Absen ' + q[0].jenis + ' ' + kapan(q[0]) : q.length + ' absen') + ' belum terkirim.</b> Tersimpan di HP ini dan dikirim sendiri saat ada sinyal dan aplikasi terbuka, paling lambat ' + hariIndo(tglB) + ' pukul ' + jamLokal(tiba, Jam.zona) + '.' +
      '<div class="aksi-kotak"><button type="button" class="btn btn-garis btn-kecil" data-aksi="kirim-luring" data-sibuk="Mengirim…">' + ikon('send') + 'Kirim sekarang</button></div></div></div>' : '') +
      this.gagal().map(function (x) { return '<div class="peringatan-kotak kotak-luring">' + ikon('alert-triangle') + '<div><b>Absen ' + x.jenis + ' ' + kapan(x) + ' tidak diterima.</b> ' + esc(x.pesan) +
        '<div class="aksi-kotak"><a class="btn btn-garis btn-kecil" href="#/pengajuan?baru=koreksi&tgl=' + x.tgl + '">' + ikon('history') + 'Ajukan koreksi</a><button type="button" class="btn btn-hantu btn-kecil" data-aksi="tutup-luring" data-id="' + esc(x.id) + '">Tutup</button></div></div></div>'; }).join('');
  }
};

/* ---------- pemicu ---------- */
window.addEventListener('online', function () { Luring.jeda = 0; Luring.bangun(); });
document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') Luring.bangun(); else { Luring.mundur(); Luring.potret(); } });
window.addEventListener('pagehide', function () { Luring.potret(); });
setInterval(function () { if (!MODE_DEMO && document.visibilityState === 'visible') Luring.mundur(); }, 20000);
