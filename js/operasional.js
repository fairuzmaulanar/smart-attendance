/* ============================================================
   HALAMAN OPERASIONAL (dimuat malas, butuh server 1.3.0)
   Karyawan : Kunjungan · Klaim biaya · Slip gaji
   Tim      : Kunjungan Tim · Klaim Tim · Penggajian (memakai js/admin.js, dimuat lebih dulu oleh Router)
   ============================================================ */
'use strict';
window.HalOperasional = true;

/* 1–31 Des 2026, atau 26 Nov – 25 Des 2026 */
function rentangTgl(a, b) { return a === b ? tglIndo(a) : a.slice(0, 7) === b.slice(0, 7) ? (+a.slice(8)) + '–' + tglIndo(b) : (a.slice(0, 4) === b.slice(0, 4) ? tglIndo(a).slice(0, -5) : tglIndo(a)) + ' – ' + tglIndo(b); }
/* tiga angka ringkas: berjajar di layar lebar, menjadi baris label & nilai di HP supaya nominal tidak pernah terpotong */
function tigaAngka(isi) { return '<dl class="kartu uang-tiga">' + isi.map(function (x) { return '<div><dt>' + x[0] + '</dt><dd' + (x[2] ? ' class="' + x[2] + '"' : '') + '>' + x[1] + '</dd></div>'; }).join('') + '</dl>'; }
function hariIniSaya() { return tglLokal(Jam.sekarang(), Jam.zona); }
function linkPeta(lat, lng) { return 'https://www.google.com/maps/search/?api=1&query=' + lat + ',' + lng; }

/* ---------- Lokasi sekali ambil ---------- */
/* Menunggu titik yang cukup teliti (≤ 50 m) paling lama 6 detik sejak titik pertama, lalu memakai yang terbaik.
   Di mode demo tanpa izin lokasi dipakai titik contoh, supaya alurnya tetap bisa dicoba. */
function ambilLokasi() {
  return new Promise(function (ok, gagal) {
    if (!navigator.geolocation) return gagal(new Error('Peramban ini tidak mendukung lokasi.'));
    var terbaik = null, usai = false, sisa = null, id = null;
    var tutup = function (e) {
      if (usai) return; usai = true; clearTimeout(sisa); if (id !== null) navigator.geolocation.clearWatch(id);
      if (terbaik) return ok(terbaik);
      if (MODE_DEMO) return ok({ lat: -6.2247, lng: 106.8077, akurasi: 20, contoh: true });
      gagal(new Error(e && e.code === 1 ? 'Izin lokasi ditolak. Buka pengaturan peramban, pilih izin situs, izinkan Lokasi, lalu coba lagi.' : 'Lokasi belum terbaca. Nyalakan GPS atau pindah ke tempat terbuka, lalu coba lagi.'));
    };
    id = navigator.geolocation.watchPosition(function (p) {
      var g = { lat: p.coords.latitude, lng: p.coords.longitude, akurasi: Math.round(p.coords.accuracy) };
      if (!terbaik || g.akurasi < terbaik.akurasi) terbaik = g;
      if (terbaik.akurasi <= 50) return tutup(); if (!sisa) sisa = setTimeout(tutup, 6000);
    }, tutup, { enableHighAccuracy: true, timeout: 20000, maximumAge: 10000 });
    if (usai) navigator.geolocation.clearWatch(id);
  });
}
/* kotak status lokasi di dalam formulir. Mengembalikan { ambil: () => janji lokasi } */
function kotakLokasi(el) {
  var api = { nilai: null, janji: null }, tulis = function (ik, teks, ulang) { el.innerHTML = ikon(ik) + '<span>' + teks + (ulang ? ' <button type="button" class="tautan-tombol" data-ulang-lokasi>Coba lagi</button>' : '') + '</span>'; };
  var mulai = function () {
    tulis('loader', 'Mencari lokasi Anda…');
    api.janji = ambilLokasi().then(function (g) { api.nilai = g; tulis('map-pin', g.contoh ? 'Mode demo: memakai titik lokasi contoh.' : 'Lokasi terbaca, akurasi ' + angka(g.akurasi, 0) + '\u00a0m.'); return g; }, function (e) { tulis('map-pin-off', esc(pesanGalat(e)), true); throw e; });
    api.janji.catch(function () { });
  };
  el.setAttribute('role', 'status'); el.addEventListener('click', function (e) { if (e.target.closest('[data-ulang-lokasi]')) mulai(); });
  mulai(); return api;
}

/* ---------- Foto & berkas ---------- */
function kotakBerkas(nama, label, wajib, o) {
  return '<div class="bidang"><label class="' + (wajib ? 'wajib' : '') + '" data-label-berkas>' + label + '</label><label class="dropzone" data-berkas>' + ikon(o.ikon) + ' <span>' + o.teks + '</span><input type="file" name="' + nama + '" class="sr" accept="' + o.jenis + '"' + (o.kamera ? ' capture="environment"' : '') + '></label></div>';
}
/* saatAda(url) dipanggil setelah berkas siap. Foto diperlihatkan, PDF ditulis namanya */
function pasangBerkas(akar, saatAda) {
  var z = $('[data-berkas]', akar); if (!z) return; var inp = $('input', z);
  inp.onchange = function () {
    bacaLampiran(inp).then(function (x) {
      if (!x) return; saatAda(x.url); var lama = $('img', z); if (lama) lama.remove();
      if (/^data:image/.test(x.url)) { var g = new Image(); g.src = x.url; g.alt = 'Foto yang dipilih'; z.insertBefore(g, z.firstChild); }
      $('span', z).textContent = /^data:image/.test(x.url) ? 'Ganti foto' : '✓ ' + x.nama; z.classList.add('terisi');
    }, function () { Toast.galat('Berkas tidak bisa dibuka. Pilih foto lain.'); });
  };
}
function tombolBuka(b, janji) { sibuk(b, janji).then(function (d) { lihatLampiran(d.url); }, function (er) { Toast.galat(pesanGalat(er)); }); }

/* ============================================================
   KUNJUNGAN KLIEN (karyawan)
   ============================================================ */
function waktuKunjungan(x) { return '<span class="utuh">' + (x.selesai ? x.mulai + '–' + x.selesai : 'mulai ' + x.mulai) + '</span>' + (x.menit !== null ? ' · <span class="utuh">' + lamaTeks(x.menit) + '</span>' : ''); }
function lencanaKunjungan(x) { return lencana(x.status, x.status === 'tidak_ditutup' && !x.hasil ? 'Belum ditutup' : null); }
Router.daftar('kunjungan', {
  judul: 'Kunjungan', kerangka: 'kartu',
  muat: function () { return [['kunjungan.saya', {}]]; },
  render: function (ctx) {
    return ctx.data().then(function (h) {
      if (ctx.basi()) return;
      var r = h[0], j = r.berjalan, lama = function () { return lamaTeks((Jam.sekarang() - j.ts) / 60000); };
      var riwayat = r.daftar.filter(function (x) { return !j || x.id !== j.id; });
      ctx.el.innerHTML = '<div class="hal-sempit"><div class="kepala-hal sejajar"><div><h1>Kunjungan</h1><p>Catat kunjungan ke klien<span class="lbr"> atau lokasi kerja di luar kantor</span></p></div>' + (j ? '' : '<button class="btn btn-primer" data-aksi="mulai">' + ikon('plus') + 'Mulai</button>') + '</div>' +
        (j ? '<section class="kartu kartu-isi kj-jalan"><div class="baris-antara">' + lencana('berjalan') + '<span class="redup kecil">sejak ' + j.mulai + '</span></div><h2>' + esc(j.klien) + '</h2><p class="redup">' + esc(j.tujuan) + '</p><p class="kj-lama" id="kj-lama">' + lama() + '</p>' +
          '<div class="grup-btn"><button class="btn btn-garis" data-aksi="batal">Batalkan</button><button class="btn btn-primer" data-aksi="selesai">' + ikon('check') + 'Selesaikan kunjungan</button></div></section>' : '') +
        '<div class="kartu" style="margin-bottom:16px"><div class="tiga"><div class="stat-mini"><b>' + r.bulanIni.jumlah + '</b><span>Bulan ini</span></div><div class="stat-mini"><b>' + angka(r.bulanIni.menit / 60, 1) + '<small class="redup" style="font-size:13px"> jam</small></b><span>Total waktu</span></div>' +
        '<div class="stat-mini"><b' + (r.bulanIni.belumDitutup ? ' style="color:var(--peringatan)"' : '') + '>' + r.bulanIni.belumDitutup + '</b><span>Belum ditutup</span></div></div></div>' +
        '<div class="kartu"><div class="daftar">' + (riwayat.length ? riwayat.map(function (x) {
          return '<button type="button" class="baris-klik baris-status" data-aksi="detail" data-id="' + esc(x.id) + '"><span class="avatar">' + ikon('map-pin', 'ik-k') + '</span><span class="isi"><b>' + esc(x.klien) + '</b><small>' + hariIndo(x.tanggal).slice(0, 3) + ', ' + tglIndo(x.tanggal) + ' · ' + waktuKunjungan(x) + '</small></span>' + lencanaKunjungan(x) + '</button>';
        }).join('') : j ? '<div class="beres">' + ikon('route') + 'Belum ada kunjungan lain dalam 60 hari terakhir.</div>' : kosong('route', 'Belum ada kunjungan', 'Ketuk Mulai saat tiba di tempat klien. Foto, jam, dan lokasinya tercatat otomatis.', '<button class="btn btn-primer" data-aksi="mulai">' + ikon('plus') + 'Mulai kunjungan</button>')) + '</div></div></div>';
      ctx.aksi({ mulai: function () { formKunjungan(r); }, selesai: function () { formSelesaiKunjungan(j); },
        batal: function () { konfirmasi('Batalkan kunjungan ke ' + esc(j.klien) + '?', 'Pakai ini bila kunjungan tidak jadi atau salah catat. Catatannya tetap tersimpan sebagai dibatalkan.', { bahaya: true, label: 'Batalkan kunjungan' }).then(function (y) { if (y) T('kunjungan.batal', { id: j.id }).then(function (x) { Toast.sukses(x.pesan); Router.muatUlang(); }, function (e) { Toast.galat(pesanGalat(e)); }); }); },
        detail: function (b) { detailKunjungan(r.daftar.filter(function (x) { return x.id === b.dataset.id; })[0]); } });
      if (j) ctx.nanti(function () { var t = setInterval(function () { var e = $('#kj-lama', ctx.el); if (!e || !document.contains(e)) return clearInterval(t); var k = lama(); if (e.textContent !== k) e.textContent = k; }, 5000); });
      if (ctx.q.baru) ctx.nanti(function () { history.replaceState(null, '', '#/kunjungan'); if (!j) formKunjungan(r); });
    });
  }
});
function formKunjungan(r) {
  var foto = '', lok, klien = {}; r.daftar.forEach(function (x) { klien[x.klien] = 1; });
  Laci.buka({ judul: 'Mulai kunjungan', isi: '<form id="f-kj" novalidate><div class="info-kotak" id="kj-lok" style="margin-bottom:16px"></div>' +
    '<div class="bidang"><label class="wajib" for="kj-klien">Klien atau tempat</label><input class="input" id="kj-klien" name="klien" maxlength="120" list="kj-daftar" autocomplete="off" placeholder="mis. PT Sinar Abadi"><datalist id="kj-daftar">' + Object.keys(klien).slice(0, 30).map(function (k) { return '<option value="' + esc(k) + '">'; }).join('') + '</datalist></div>' +
    '<div class="bidang"><label class="wajib" for="kj-tujuan">Tujuan kunjungan</label><textarea class="textarea" id="kj-tujuan" name="tujuan" maxlength="300" rows="2" placeholder="mis. presentasi penawaran"></textarea></div>' +
    kotakBerkas('foto', 'Foto di lokasi' + (r.fotoWajib ? '' : ' (opsional)'), r.fotoWajib, { ikon: 'camera', teks: 'Ambil foto', jenis: 'image/*', kamera: true }) + '</form>',
    kaki: '<button class="btn btn-garis" data-tutup>Batal</button><button class="btn btn-primer" data-aksi="kirim" data-sibuk="Menyimpan…">' + ikon('check') + 'Mulai kunjungan</button>',
    siap: function (api) { lok = kotakLokasi($('#kj-lok', api.el)); pasangBerkas(api.el, function (u) { foto = u; }); },
    aksi: { kirim: function (b, e, api) {
      var f = $('#f-kj', api.el), d = bacaForm(f), g = {}; d.foto = foto;
      if (d.klien.length < 2) g.klien = 'Wajib diisi.'; if (d.tujuan.length < 3) g.tujuan = 'Wajib diisi.'; if (r.fotoWajib && !foto) g.foto = 'Ambil foto di lokasi dulu.';
      if (Object.keys(g).length) return tampilGalat(f, { message: 'Lengkapi isian yang ditandai.', fields: g });
      sibuk(b, lok.janji.then(function (p) { d.gps = { lat: p.lat, lng: p.lng, akurasi: p.akurasi }; return T('kunjungan.mulai', d); })).then(function (h) { api.tutup(); Toast.sukses(h.pesan); Router.muatUlang(); }, function (er) { tampilGalat(f, er); });
    } } });
}
function formSelesaiKunjungan(x, sesudah) {
  var lok = null, susulan = x.status === 'tidak_ditutup';
  Modal.buka({ judul: susulan ? 'Tulis hasil kunjungan' : 'Selesaikan kunjungan', isi: '<form id="f-kjs" novalidate><p class="redup" style="margin-bottom:16px"><b>' + esc(x.klien) + '</b>, ' + tglIndo(x.tanggal) + ' ' + x.mulai + '</p>' + (susulan ? '<div class="info-kotak" style="margin-bottom:16px">' + ikon('info') + '<span>Sudah lewat hari, jadi jam selesainya tidak terekam.</span></div>' : '<div class="info-kotak" id="kjs-lok" style="margin-bottom:16px"></div>') +
    '<div class="bidang"><label class="wajib" for="kjs-hasil">Hasil kunjungan</label><textarea class="textarea" id="kjs-hasil" name="hasil" maxlength="600" rows="4" placeholder="mis. klien setuju, minta penawaran dikirim Jumat"></textarea></div></form>',
    kaki: '<button class="btn btn-garis" data-tutup>Batal</button><button class="btn btn-primer" data-aksi="kirim" data-sibuk="Menyimpan…">' + ikon('check') + (susulan ? 'Simpan hasil' : 'Selesaikan') + '</button>',
    siap: function (api) { var el = $('#kjs-lok', api.el); if (el) lok = kotakLokasi(el); },
    aksi: { kirim: function (b, e, api) {
      var f = $('#f-kjs', api.el), d = bacaForm(f); d.id = x.id; if (d.hasil.length < 3) return tampilGalat(f, { message: 'Tuliskan hasil kunjungan.', fields: { hasil: 'Wajib diisi.' } });
      // lokasi saat selesai hanya pelengkap: yang gagal dibaca tidak menahan penyimpanan
      sibuk(b, (lok ? lok.janji.catch(function () { return null; }) : Promise.resolve(null)).then(function (p) { if (p) d.gps = { lat: p.lat, lng: p.lng, akurasi: p.akurasi }; return T('kunjungan.selesai', d); })).then(function (h) { api.tutup(); if (sesudah) sesudah(); Toast.sukses(h.pesan); Router.muatUlang(); }, function (er) { tampilGalat(f, er); });
    } } });
}
/* rincian yang sama untuk karyawan dan atasan */
function isiKunjungan(x) {
  var titik = function (lat, lng, ak) { return lat === null ? '<span class="redup">Tidak terbaca</span>' : '<a href="' + linkPeta(lat, lng) + '" target="_blank" rel="noopener">Buka di peta</a>' + (ak ? ' <span class="redup kecil">akurasi ' + angka(ak, 0) + '\u00a0m</span>' : ''); };
  return '<dl class="kunci-baris"><dt>Tujuan</dt><dd>' + esc(x.tujuan) + '</dd><dt>Waktu</dt><dd>' + hariIndo(x.tanggal) + ', ' + tglIndo(x.tanggal, true) + '<br>' + waktuKunjungan(x) + '</dd><dt>Hasil</dt><dd>' + (x.hasil ? esc(x.hasil) : '<span class="redup">Belum ditulis</span>') + '</dd>' +
    '<dt>Lokasi mulai</dt><dd>' + titik(x.lat, x.lng, x.akurasi) + '</dd>' + (x.status === 'selesai' ? '<dt>Lokasi selesai</dt><dd>' + titik(x.lat2, x.lng2) + (x.geser !== undefined ? '<div class="redup kecil">' + jarakTeks(x.geser) + ' dari titik mulai</div>' : '') + '</dd>' : '') +
    (x.catatan ? '<dt>Catatan</dt><dd>' + esc(x.catatan) + '</dd>' : '') + '</dl><div class="kj-foto" id="kj-foto"' + (x.foto ? '' : ' hidden') + '><div class="skel" style="height:200px;border-radius:12px"></div></div>';
}
function muatFotoKunjungan(x, api) {
  if (!x.foto) return;
  Q('kunjungan.foto', { id: x.id }).then(function (d) { var e = $('#kj-foto', api.el); if (e) e.innerHTML = '<img src="' + d.url + '" width="800" height="600" alt="Foto di lokasi kunjungan ' + esc(x.klien) + '">'; }, function () { var e = $('#kj-foto', api.el); if (e) e.innerHTML = '<div class="beres">' + ikon('image-off') + 'Foto belum bisa dimuat.</div>'; });
}
function detailKunjungan(x) {
  if (!x) return; var perluHasil = x.status === 'tidak_ditutup' && !x.hasil, klaim = Sesi.boleh('klaim') && x.status !== 'dibatalkan' && x.tanggal >= tambahHari(hariIniSaya(), -30);
  Laci.buka({ judul: x.klien, isi: '<div class="baris-antara" style="margin-bottom:16px">' + lencanaKunjungan(x) + '</div>' + isiKunjungan(x),
    kaki: (klaim ? '<button class="btn btn-garis" data-aksi="klaim">' + ikon('receipt') + 'Ajukan klaim</button>' : '') + (perluHasil ? '<button class="btn btn-primer" data-aksi="hasil">' + ikon('pencil') + 'Tulis hasil</button>' : ''),
    siap: function (api) { muatFotoKunjungan(x, api); },
    aksi: { hasil: function (b, e, api) { formSelesaiKunjungan(x, function () { api.tutup(); }); }, klaim: function (b, e, api) { api.tutup(); Router.ke('#/klaim?baru=1&kunjungan=' + encodeURIComponent(x.id)); } } });
}

/* ============================================================
   KLAIM BIAYA (karyawan)
   ============================================================ */
/* disetujui tetapi belum dibayar berbeda arti dari pengajuan lain yang disetujui: sebutannya dibuat jelas */
function lencanaKlaim(x) { return lencana(x.status, x.status === 'menunggu' && x.tahap === 2 ? 'Menunggu Owner' : null); }
Router.daftar('klaim', {
  judul: 'Klaim biaya', kerangka: 'kartu',
  muat: function () { return [['klaim.saya', {}]]; },
  render: function (ctx) {
    return ctx.data().then(function (h) {
      if (ctx.basi()) return;
      var r = h[0];
      ctx.el.innerHTML = '<div class="hal-sempit"><div class="kepala-hal sejajar"><div><h1>Klaim biaya</h1><p>Penggantian biaya kerja<span class="lbr"> yang Anda bayar lebih dulu</span></p></div><button class="btn btn-primer" data-aksi="baru">' + ikon('plus') + 'Ajukan</button></div>' +
        tigaAngka([['Menunggu persetujuan', rp(r.jumlah.menunggu)], ['Disetujui, belum dibayar', rp(r.jumlah.disetujui)], ['Dibayar tahun ' + esc(r.tahun), rp(r.jumlah.dibayar)]]) +
        '<div class="kartu"><div class="daftar">' + (r.daftar.length ? r.daftar.map(function (x) {
          return '<button type="button" class="baris-klik baris-status" data-aksi="detail" data-id="' + esc(x.id) + '"><span class="avatar">' + ikon('receipt', 'ik-k') + '</span><span class="isi"><b class="num">' + rp(x.nominal) + '</b><small>' + esc(x.kategori) + ', ' + tglIndo(x.tanggal) + '. ' + esc(x.keterangan) + '</small></span>' + lencanaKlaim(x) + '</button>';
        }).join('') : kosong('receipt', 'Belum ada klaim', 'Bayar parkir, bensin, atau makan untuk urusan kerja? Foto notanya dan ajukan di sini.', '<button class="btn btn-primer" data-aksi="baru">' + ikon('plus') + 'Ajukan klaim</button>')) + '</div></div></div>';
      ctx.aksi({ baru: function () { formKlaim(r); }, detail: function (b) { detailKlaim(r.daftar.filter(function (x) { return x.id === b.dataset.id; })[0], r); } });
      if (ctx.q.baru) ctx.nanti(function () { history.replaceState(null, '', '#/klaim'); formKlaim(r, ctx.q.kunjungan); });
    });
  }
});
function formKlaim(r, idKunjungan) {
  var bukti = '', pilihan = function (list, nilai, kosongTeks) { return '<option value="">' + kosongTeks + '</option>' + list.map(function (x) { return '<option value="' + esc(x.id) + '"' + (x.id === nilai ? ' selected' : '') + '>' + esc(x.nama) + '</option>'; }).join(''); };
  Laci.buka({ judul: 'Ajukan klaim biaya', isi: '<form id="f-klm" novalidate><div class="bidang"><label class="wajib" for="rp-nominal">Nominal</label>' + isianRp('nominal', '') + '</div>' +
    '<div class="kisi-2"><div class="bidang"><label class="wajib" for="klm-kat">Kategori</label><select class="select" id="klm-kat" name="kategori">' + pilihan(r.kategori.map(function (k) { return { id: k, nama: k }; }), '', 'Pilih kategori') + '</select></div>' +
    '<div class="bidang"><label class="wajib" for="klm-tgl">Tanggal pengeluaran</label><input class="input" type="date" id="klm-tgl" name="tanggal" value="' + r.hariIni + '" min="' + r.dari + '" max="' + r.hariIni + '"></div></div>' +
    '<div class="bidang"><label class="wajib" for="klm-ket">Keterangan</label><textarea class="textarea" id="klm-ket" name="keterangan" maxlength="300" rows="2" placeholder="mis. parkir dan tol ke kantor klien"></textarea></div>' +
    (r.kunjungan.length ? '<div class="bidang"><label for="klm-kj">Untuk kunjungan (opsional)</label><select class="select" id="klm-kj" name="id_kunjungan">' + pilihan(r.kunjungan, idKunjungan, 'Tidak terkait kunjungan') + '</select></div>' : '') +
    kotakBerkas('bukti', 'Foto nota atau kuitansi', false, { ikon: 'camera', teks: 'Foto nota atau pilih PDF (maks. 1 MB)', jenis: 'image/*,application/pdf' }) + '<div class="info-kotak" id="klm-info"></div></form>',
    kaki: '<button class="btn btn-garis" data-tutup>Batal</button><button class="btn btn-primer" data-aksi="kirim" data-sibuk="Mengirim…">' + ikon('send') + 'Kirim klaim</button>',
    siap: function (api) {
      var f = $('#f-klm', api.el), lb = $('[data-label-berkas]', f);
      var segar = function () {
        var n = nilaiRp($('[name=nominal]', f).value), wajib = n >= r.buktiMulai && n > 0; lb.textContent = 'Foto nota atau kuitansi' + (wajib || !r.buktiMulai ? '' : ' (opsional)'); lb.classList.toggle('wajib', wajib);
        $('#klm-info', f).innerHTML = ikon('info') + '<span>' + [r.buktiMulai ? 'Nota wajib mulai ' + rp(r.buktiMulai) + '.' : 'Nota selalu wajib dilampirkan.', r.ambangOwner && n > r.ambangOwner ? 'Di atas ' + rp(r.ambangOwner) + ' perlu persetujuan Owner juga.' : '', r.lewatGaji ? 'Setelah disetujui, uangnya diganti bersama gaji.' : 'Setelah disetujui, uangnya diganti oleh bagian keuangan.'].filter(String).join(' ') + '</span>';
      };
      f.addEventListener('input', segar); segar(); pasangBerkas(api.el, function (u) { bukti = u; });
    },
    aksi: { kirim: function (b, e, api) {
      var f = $('#f-klm', api.el), d = bacaForm(f), g = {}; d.nominal = nilaiRp(d.nominal); d.bukti = bukti;
      if (d.nominal < 500) g.nominal = 'Wajib diisi.'; if (!d.kategori) g.kategori = 'Wajib dipilih.'; if (d.keterangan.length < 3) g.keterangan = 'Wajib diisi.'; if (!bukti && d.nominal >= r.buktiMulai) g.bukti = 'Lampirkan foto nota.';
      if (Object.keys(g).length) return tampilGalat(f, { message: 'Lengkapi isian yang ditandai.', fields: g });
      sibuk(b, T('klaim.ajukan', d)).then(function (h) { api.tutup(); Toast.sukses(h.pesan); Router.muatUlang(); }, function (er) { tampilGalat(f, er); });
    } } });
}
function linimasaKlaim(x) {
  var sebut = function (r) { return r.tahap === 0 ? 'Diajukan' : r.keputusan === 'dibayar' ? 'Dibayar' : r.keputusan === 'slip ditarik' ? 'Slip gaji ditarik, menunggu dibayar lagi' : (r.keputusan === 'disetujui' ? 'Disetujui' : r.keputusan === 'dibatalkan' ? 'Dibatalkan' : 'Ditolak') + (r.keputusan === 'dibatalkan' ? '' : ' · Tahap ' + r.tahap); };
  return '<h2 style="margin-bottom:12px">Riwayat</h2><div class="linimasa">' + x.riwayat.map(function (r) {
    return '<div class="' + (r.keputusan === 'ditolak' ? 'tolak' : r.keputusan === 'dibatalkan' || r.keputusan === 'slip ditarik' ? '' : 'ok') + '"><b>' + sebut(r) + '</b><div class="redup kecil">' + (r.oleh && r.oleh !== '-' ? esc(r.oleh) + ' · ' : '') + esc(waktuIndo(r.waktu)) + '</div>' + (r.catatan ? '<div class="kecil">' + (r.keputusan === 'dibayar' ? esc(r.catatan) : '"' + esc(r.catatan) + '"') + '</div>' : '') + '</div>'; }).join('') +
    (x.status === 'menunggu' ? '<div class="tunggu"><b>Menunggu ' + (x.tahap === 2 ? 'persetujuan Owner' : 'persetujuan atasan atau HRD') + '</b>' + (x.perluOwner && x.tahap === 1 ? '<div class="redup kecil">Setelah tahap ini, perlu persetujuan Owner.</div>' : '') + '</div>' : x.status === 'disetujui' ? '<div class="tunggu"><b>Menunggu dibayar</b></div>' : '') + '</div>';
}
function isiKlaim(x) {
  return '<dl class="kunci-baris"><dt>Kategori</dt><dd>' + esc(x.kategori) + '</dd><dt>Tanggal</dt><dd>' + tglIndo(x.tanggal, true) + '</dd><dt>Keterangan</dt><dd>' + esc(x.keterangan) + '</dd>' + (x.kunjungan ? '<dt>Kunjungan</dt><dd>' + esc(x.kunjungan) + '</dd>' : '') +
    '<dt>Nota</dt><dd>' + (x.bukti ? '<button class="btn btn-kecil btn-garis" data-aksi="bukti">' + ikon('paperclip') + 'Lihat nota</button>' : '<span class="redup">Tidak dilampirkan</span>') + '</dd></dl><hr class="pemisah">' + linimasaKlaim(x);
}
function detailKlaim(x) {
  if (!x) return;
  Laci.buka({ judul: 'Klaim ' + x.kategori.toLowerCase(), isi: '<div class="baris-antara" style="margin-bottom:16px"><b class="uang-besar">' + rp(x.nominal) + '</b>' + lencanaKlaim(x) + '</div>' + isiKlaim(x),
    kaki: x.status === 'menunggu' ? '<button class="btn btn-bahaya" data-aksi="batal">' + ikon('x') + 'Batalkan klaim</button>' : '',
    aksi: { bukti: function (b) { tombolBuka(b, Q('klaim.bukti', { id: x.id })); },
      batal: function (b, e, api) { konfirmasi('Batalkan klaim ' + rp(x.nominal) + '?', 'Klaim yang dibatalkan tidak akan ditinjau atasan. Anda bisa mengajukan lagi nanti.', { bahaya: true, label: 'Batalkan klaim' }).then(function (y) { if (y) T('klaim.batal', { id: x.id }).then(function () { api.tutup(); Toast.sukses('Klaim dibatalkan.'); Router.muatUlang(); }, function (er) { Toast.galat(pesanGalat(er)); }); }); } } });
}

/* ============================================================
   SLIP GAJI (karyawan) & lembar slip yang dipakai juga oleh Penggajian
   ============================================================ */
Router.daftar('slip', {
  judul: 'Slip gaji', kerangka: 'kartu', tanpaPrefetch: true,
  muat: function () { return [['slip.saya', {}]]; },
  render: function (ctx) {
    var st = ctx.st;                                                        // nominal disembunyikan dulu: HP sering dibuka di tempat ramai
    return ctx.data().then(function (h) {
      if (ctx.basi()) return;
      var d = h[0].daftar;
      ctx.el.innerHTML = '<div class="hal-sempit"><div class="kepala-hal sejajar"><div><h1>Slip gaji</h1><p>Hanya Anda dan bagian penggajian yang bisa melihatnya</p></div>' + (d.length ? '<button class="btn btn-garis" data-aksi="lihat" aria-pressed="' + !!st.lihat + '">' + ikon('eye') + (st.lihat ? 'Sembunyikan' : 'Tampilkan') + '</button>' : '') + '</div>' +
        '<div class="kartu"><div class="daftar">' + (d.length ? d.map(function (x) {
          return '<button type="button" class="baris-klik" data-aksi="detail" data-id="' + esc(x.id) + '"><span class="avatar w-hijau">' + ikon('wallet') + '</span><span class="isi"><b>' + esc(x.nama) + '</b><small>Terbit ' + tglIndo(x.terbit) + '</small></span><span class="ujung"><b class="num">' + (st.lihat ? rp(x.bersih) : '<span aria-hidden="true">Rp •••••</span><span class="sr">Nominal disembunyikan</span>') + '</b>' + (x.dilihat ? '' : '<span class="lencana l-info" data-baru>' + ikon('circle-dot') + 'Baru</span>') + '</span></button>';
        }).join('') : kosong('wallet', 'Belum ada slip gaji', 'Slip akan muncul di sini setelah diterbitkan bagian penggajian.')) + '</div></div></div>';
      ctx.aksi({ lihat: function () { st.lihat = !st.lihat; Router.tampilkan({ diam: true }); }, detail: function (b) {
        var x = d.filter(function (y) { return y.id === b.dataset.id; })[0], s = null;
        var lc = Laci.buka({ judul: 'Slip gaji ' + x.nama, lebar: 'lebar', isi: kerangka('kartu'), kaki: '<button class="btn btn-garis" data-tutup>Tutup</button><button class="btn btn-primer" data-aksi="pdf" disabled>' + ikon('download') + 'Unduh PDF</button>', aksi: { pdf: function (t) { unduhSlip(t, s); } } });
        Q('slip.detail', { id: x.id }).then(function (r) { if (lc.ditutup) return; s = r; lc.isi.innerHTML = slipHtml(r); $('[data-aksi=pdf]', lc.el).disabled = false; if (!x.dilihat) { x.dilihat = r.dilihat || '1'; var l = $('[data-baru]', b); if (l) l.remove(); } },
          function (e) { if (!lc.ditutup) lc.isi.innerHTML = kosong('wifi-off', 'Slip belum bisa dibuka', esc(pesanGalat(e))); });
      } });
    });
  }
});
var KET_HARI = [['hadir', 'Hadir'], ['dinas', 'Dinas luar'], ['terlambat', 'Terlambat'], ['izin', 'Izin'], ['cuti', 'Cuti'], ['alpa', 'Tanpa keterangan']];
function hariSlip(s) {
  var h = s.rincian.hari || {}, o = KET_HARI.filter(function (k) { return h[k[0]] || k[0] === 'hadir'; }).map(function (k) { return [k[1], (h[k[0]] || 0) + (k[0] === 'terlambat' ? ' kali' : ' hari')]; });
  if (h.jam_lembur) o.push(['Lembur', angka(h.jam_lembur) + ' jam']); return o;
}
function slipHtml(s, tanpaNama) {
  var r = s.rincian, k = s.karyawan, tabel = function (judul, a, total, kosongTeks) { return '<h3>' + judul + '</h3><table class="slip-tbl"><tbody>' + (a.length ? a.map(function (x) { return '<tr><th scope="row">' + esc(x.n) + (x.t ? '<small>' + esc(x.t) + '</small>' : '') + '</th><td>' + rp(x.j) + '</td></tr>'; }).join('') : '<tr><th scope="row" class="redup">' + kosongTeks + '</th><td>Rp0</td></tr>') + '</tbody><tfoot><tr><th scope="row">Jumlah ' + judul.toLowerCase() + '</th><td>' + rp(total) + '</td></tr></tfoot></table>'; };
  return '<article class="slip"><header class="slip-kepala"><div><small>' + esc(s.perusahaan || 'Slip gaji') + '</small><b>' + esc(s.nama) + '</b><small>' + tglIndo(r.dari) + ' sampai ' + tglIndo(r.sampai) + '</small></div><div><small>Gaji bersih</small><b class="num">' + rp(s.bersih) + '</b></div></header>' +
    (tanpaNama ? '' : '<p class="slip-orang"><b>' + esc(k.nama) + '</b><br><span class="redup">' + [k.nik, k.jabatan, k.departemen].filter(Boolean).map(esc).join(' · ') + '</span></p>') +
    tabel('Pendapatan', r.masuk || [], s.pendapatan, 'Belum ada') + tabel('Potongan', r.potong || [], s.potongan, 'Tidak ada potongan') +
    '<h3>Kehadiran</h3><dl class="slip-hari">' + hariSlip(s).map(function (x) { return '<div><dt>' + x[0] + '</dt><dd>' + x[1] + '</dd></div>'; }).join('') + '</dl>' +
    (s.catatan ? '<div class="info-kotak" style="margin-top:16px">' + ikon('info') + '<span>' + esc(s.catatan) + '</span></div>' : '') +
    (s.no_rekening ? '<p class="redup kecil" style="margin-top:16px">Dibayarkan ke rekening ' + esc([s.bank, s.no_rekening].filter(Boolean).join(' ')) + (s.nama_rekening ? ' atas nama ' + esc(s.nama_rekening) : '') + '.</p>' : '') + '</article>';
}
/* PDF satu halaman A4, dibuat di perangkat ini */
function unduhSlip(btn, s) {
  if (!s) return;
  sibuk(btn, muatSkrip('vendor/jspdf.umd.min.js').then(function () { return muatSkrip('vendor/jspdf.plugin.autotable.min.js'); }).then(function () { slipPdf(s); })).then(function () { Toast.sukses('Slip gaji diunduh.'); }, function (e) { Toast.galat(pesanGalat(e)); });
}
function slipPdf(s) {
  var doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4' }), W = 210, r = s.rincian, k = s.karyawan, navy = [15, 42, 74], y;
  doc.setProperties({ title: 'Slip gaji ' + s.nama });
  doc.setFillColor(15, 42, 74); doc.rect(0, 0, W, 26, 'F'); doc.setFillColor(201, 162, 39); doc.rect(0, 26, W, 1.2, 'F');
  doc.setTextColor(255); doc.setFont('helvetica', 'bold'); doc.setFontSize(15); doc.text('Slip gaji ' + s.nama, 14, 12);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5); doc.text((s.perusahaan ? s.perusahaan + '  |  ' : '') + 'Periode ' + tglIndo(r.dari, true) + ' sampai ' + tglIndo(r.sampai, true), 14, 19);
  doc.setTextColor(27, 36, 48); y = 36;
  [['Nama', k.nama, 'Jabatan', k.jabatan], ['NIK', k.nik, 'Departemen', k.departemen]].forEach(function (b) {
    doc.setTextColor(91, 102, 118); doc.text(b[0], 14, y); doc.text(b[2], 112, y); doc.setTextColor(27, 36, 48); doc.setFont('helvetica', 'bold'); doc.text(String(b[1] || '-'), 34, y, { maxWidth: 74 }); doc.text(String(b[3] || '-'), 136, y, { maxWidth: 60 }); doc.setFont('helvetica', 'normal'); y += 6.5; });
  var tabel = function (judul, a, total) {
    doc.autoTable({ startY: y + 2, head: [[judul, 'Keterangan', 'Jumlah']], body: a.map(function (x) { return [x.n, x.t || '', rp(x.j)]; }), foot: [['Jumlah ' + judul.toLowerCase(), '', rp(total)]],
      styles: { fontSize: 9, cellPadding: 1.9, textColor: [27, 36, 48], lineColor: [224, 229, 236] }, headStyles: { fillColor: navy, textColor: 255 }, footStyles: { fillColor: [241, 244, 249], textColor: [27, 36, 48], fontStyle: 'bold' }, alternateRowStyles: { fillColor: [248, 250, 252] },
      columnStyles: { 0: { cellWidth: 66 }, 2: { halign: 'right', cellWidth: 38 } }, margin: { left: 14, right: 14 }, showFoot: 'lastPage', didParseCell: function (c) { if (c.column.index === 2) c.cell.styles.halign = 'right'; } });
    y = doc.lastAutoTable.finalY + 3;
  };
  tabel('Pendapatan', r.masuk || [], s.pendapatan); tabel('Potongan', r.potong || [], s.potongan);
  if (y > 225) { doc.addPage(); y = 16; }
  doc.setFillColor(15, 42, 74); doc.roundedRect(14, y + 2, W - 28, 14, 2, 2, 'F'); doc.setTextColor(255); doc.setFont('helvetica', 'bold'); doc.setFontSize(11.5); doc.text('Gaji bersih', 19, y + 11); doc.text(rp(s.bersih), W - 19, y + 11, { align: 'right' }); y += 24;
  doc.setTextColor(27, 36, 48); doc.setFontSize(9); doc.text('Kehadiran', 14, y); doc.setFont('helvetica', 'normal'); var t = doc.splitTextToSize(hariSlip(s).map(function (x) { return x[0] + ' ' + x[1]; }).join(', '), W - 60); doc.text(t, 46, y); y += t.length * 4.4 + 2;
  if (s.no_rekening) { doc.setFont('helvetica', 'bold'); doc.text('Rekening', 14, y); doc.setFont('helvetica', 'normal'); doc.text([s.bank, s.no_rekening].filter(Boolean).join(' ') + (s.nama_rekening ? ' atas nama ' + s.nama_rekening : ''), 46, y); y += 6.4; }
  if (s.catatan) { doc.setFont('helvetica', 'bold'); doc.text('Catatan', 14, y); doc.setFont('helvetica', 'normal'); doc.text(doc.splitTextToSize(s.catatan, W - 60), 46, y); }
  doc.setFontSize(8); doc.setTextColor(110); doc.text((s.status === 'terbit' ? 'Diterbitkan ' + waktuIndo(s.terbit) : 'Draf, belum diterbitkan') + ' lewat Smart Attendance. Dokumen ini dibuat komputer.', 14, 288);
  doc.save(('Slip gaji ' + s.nama + ' ' + k.nama).replace(/[^\w\- ]+/g, '') + '.pdf');
}

/* ============================================================
   KUNJUNGAN TIM (atasan)
   ============================================================ */
var RENTANG = [['hari', 'Hari ini'], ['7', '7 hari terakhir'], ['30', '30 hari terakhir'], ['bulan', 'Bulan ini'], ['lalu', 'Bulan lalu'], ['pilih', 'Pilih tanggal…']];
function rentangKunjungan(q) {
  var t = hariIniSaya(), r = q.r || '7';
  if (r === 'pilih' && q.dari && q.sampai) return { dari: q.dari, sampai: q.sampai };
  if (r === 'hari') return { dari: t, sampai: t }; if (r === '30') return { dari: tambahHari(t, -29), sampai: t }; if (r === 'bulan') return { dari: t.slice(0, 8) + '01', sampai: t };
  if (r === 'lalu') { var a = tambahHari(t.slice(0, 8) + '01', -1); return { dari: a.slice(0, 8) + '01', sampai: a }; }
  return { dari: tambahHari(t, -6), sampai: t };
}
/* bahan berkas unduhan yang sama untuk ketiga halaman tim */
function bahanUnduh(o) { return Object.assign({ perusahaan: (Sesi.boot && Sesi.boot.setting.NAMA_PERUSAHAAN) || '', oleh: Sesi.me.nama, dibuat: waktuIndo(tglLokal(Jam.sekarang(), Jam.zona) + ' ' + jamLokal(Jam.sekarang(), Jam.zona)) }, o); }
Router.daftar('kunjungan-tim', {
  judul: 'Kunjungan tim', kerangka: 'tabel', polling: true,
  muat: function (q) { return [['kunjungan.list', rentangKunjungan(q)]]; },
  render: function (ctx) {
    var q = ctx.q, st = ctx.st, pilih = q.r || '7'; st.f = st.f || { dept: '', status: '' };
    return ctx.data().then(function (h) {
      if (ctx.basi()) return;
      var d = h[0], r = d.ringkas, dept = {}; d.daftar.forEach(function (x) { if (x.departemen) dept[x.departemen] = 1; });
      var rentangTeks = rentangTgl(d.dari, d.sampai);
      ctx.el.innerHTML = '<div class="kepala-hal"><div><h1>Kunjungan tim</h1><p>' + rentangTeks + '</p></div><div class="grup-btn"><select class="select" id="kj-rentang" style="width:auto" aria-label="Rentang tanggal">' + RENTANG.map(function (x) { return '<option value="' + x[0] + '"' + (pilih === x[0] ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select></div></div>' +
        '<div class="kisi k4 kpi-strip" style="margin-bottom:16px">' + [['Kunjungan', r.kunjungan, 'route', 'u-biru'], ['Klien', r.klien, 'building-2', 'u-biru'], ['Berjalan', r.berjalan, 'circle-dot', 'u-hijau'], ['Tidak ditutup', r.tidakDitutup, 'clock', 'u-kuning']].map(function (x) { return '<div class="kartu kpi"><div class="atas">' + x[0] + '<span class="ubin ' + x[3] + '">' + ikon(x[2]) + '</span></div><div class="nilai">' + x[1] + '</div></div>'; }).join('') + '</div>' +
        '<div class="kartu"><div class="kartu-kepala"><div><h2>Daftar kunjungan</h2><div class="redup kecil">' + r.karyawan + ' karyawan' + (r.rataMenit ? ', rata-rata ' + lamaTeks(r.rataMenit) : '') + '</div></div>' + Ekspor.tombol() + '</div><div id="w-kjt"></div></div>';
      var filter = '<select class="select" style="width:auto" data-f="dept" aria-label="Saring departemen">' + opsiSelect(Object.keys(dept).sort().map(function (x) { return { id: x, nama: x }; }), st.f.dept, 'Semua departemen') + '</select><select class="select" style="width:auto" data-f="status" aria-label="Saring status">' + opsiSelect(['berjalan', 'selesai', 'tidak_ditutup', 'dibatalkan'].map(function (x) { return { id: x, nama: STATUS_UI[x][1] }; }), st.f.status, 'Semua status') + '</select>';
      var tb = Tabel({ data: d.daftar, st: st, saringan: { kunci: 'kunjungan-tim', isi: filter }, placeholder: 'Cari nama atau klien…', cari: function (x) { return x.nama + ' ' + x.nik + ' ' + x.klien + ' ' + x.tujuan; }, saring: function (x) { return (!st.f.dept || x.departemen === st.f.dept) && (!st.f.status || x.status === st.f.status); },
        klik: detailKunjunganTim, labelBaris: function (x) { return x.nama + ' ke ' + x.klien; }, kosong: kosong('route', 'Belum ada kunjungan', 'Tidak ada kunjungan pada rentang ini.'),
        ringkas: function (x) { return ringkasHp({ orang: x.nama, judul: esc(x.nama), kanan: lencana(x.status), baris: ['<b>' + esc(x.klien) + '</b>', tglIndo(x.tanggal) + ' · ' + waktuKunjungan(x), '<span class="rk-pesan">' + esc(x.hasil || x.tujuan) + '</span>'] }); },
        kolom: [{ k: 'nama', label: 'Karyawan', render: function (x) { return selOrang(x.nama, x.departemen || x.nik); } }, { k: 'klien', label: 'Klien', render: function (x) { return '<b>' + esc(x.klien) + '</b><div class="redup-2 kecil" style="max-width:280px">' + esc(x.tujuan) + '</div>'; } },
          { k: 'ts', label: 'Waktu', render: function (x) { return tglIndo(x.tanggal) + '<div class="redup-2 kecil">' + (x.selesai ? x.mulai + '–' + x.selesai : 'mulai ' + x.mulai) + '</div>'; } }, { k: 'menit', label: 'Lama', angka: true, nilai: function (x) { return x.menit === null ? -1 : x.menit; }, render: function (x) { return x.menit === null ? '-' : lamaTeks(x.menit); } },
          { k: 'hasil', label: 'Hasil', urut: false, render: function (x) { return x.hasil ? '<div class="kecil" style="max-width:280px">' + esc(x.hasil) + '</div>' : '<span class="redup-2">-</span>'; } }, { k: 'status', label: 'Status', render: function (x) { return lencana(x.status); } }] });
      $('#w-kjt', ctx.el).appendChild(tb.el);
      ctx.on('change', '[data-f]', function (el) { st.f[el.dataset.f] = el.value; st.hal = 1; tb.gambar(); });
      $('#kj-rentang', ctx.el).addEventListener('change', function () { if (this.value !== 'pilih') return Router.ke('#/kunjungan-tim?r=' + this.value); this.value = pilih; pilihTanggal(d); });
      ctx.aksi(Ekspor.pasang(function () {
        return bahanUnduh({ judul: 'Kunjungan tim', periode: rentangTeks, dari: d.dari, sampai: d.sampai, ringkas: { Kunjungan: r.kunjungan, Karyawan: r.karyawan, Klien: r.klien, 'Tidak ditutup': r.tidakDitutup },
          kolom: [['tanggal', 'Tanggal'], ['nik', 'NIK'], ['nama', 'Nama'], ['departemen', 'Departemen'], ['klien', 'Klien'], ['tujuan', 'Tujuan'], ['mulai', 'Mulai'], ['selesai', 'Selesai'], ['menit', 'Lama (menit)', 'angka'], ['hasil', 'Hasil'], ['sebutan', 'Status'], ['titik', 'Lokasi mulai']],
          baris: tb.tersaring().map(function (x) { return Object.assign({}, x, { sebutan: STATUS_UI[x.status][1], titik: x.lat === null ? '' : x.lat + ', ' + x.lng }); }) });
      }));
    });
  }
});
function pilihTanggal(d) {
  Modal.buka({ judul: 'Pilih tanggal', isi: '<form id="f-rt" novalidate><div class="kisi-2"><div class="bidang"><label class="wajib" for="rt-dari">Dari</label><input class="input" type="date" id="rt-dari" name="dari" value="' + d.dari + '" max="' + hariIniSaya() + '"></div><div class="bidang"><label class="wajib" for="rt-sampai">Sampai</label><input class="input" type="date" id="rt-sampai" name="sampai" value="' + d.sampai + '" max="' + hariIniSaya() + '"></div></div><p class="bantu">Paling lama 3 bulan sekali tampil.</p></form>',
    kaki: '<button class="btn btn-garis" data-tutup>Batal</button><button class="btn btn-primer" data-aksi="pakai">Tampilkan</button>',
    aksi: { pakai: function (b, e, api) {
      var f = $('#f-rt', api.el), v = bacaForm(f); if (!v.dari || !v.sampai || v.sampai < v.dari) return tampilGalat(f, { message: 'Tanggal akhir harus setelah tanggal awal.', fields: { sampai: 'Periksa tanggalnya.' } });
      if ((Date.parse(v.sampai) - Date.parse(v.dari)) / 864e5 > 92) return tampilGalat(f, { message: 'Rentang paling lama 3 bulan.', fields: { dari: 'Terlalu jauh.' } });
      api.tutup(); Router.ke('#/kunjungan-tim?r=pilih&dari=' + v.dari + '&sampai=' + v.sampai);
    } } });
}
function detailKunjunganTim(x) {
  Laci.buka({ judul: 'Kunjungan ke ' + x.klien, lebar: 'lebar', isi: kepalaOrang(x.nama, [esc(x.nik) + ' · ' + esc(x.departemen || '-')], lencana(x.status)) + isiKunjungan(x) + (x.lat !== null ? '<div class="peta kecil" id="kj-peta" style="margin-top:16px"></div>' : ''),
    siap: function (api) {
      muatFotoKunjungan(x, api); if (x.lat === null) return;
      Peta.siap().then(function () { var el = $('#kj-peta', api.el); if (!el || api.ditutup) return; var m = Peta.buat(el, x.lat, x.lng, 16); Peta.titik(m, x.lat, x.lng, '#1A875B', 'Mulai ' + x.mulai); if (x.lat2 !== null) { Peta.titik(m, x.lat2, x.lng2, '#1F4E8C', 'Selesai ' + x.selesai); if (x.geser > 150) m.fitBounds([[x.lat, x.lng], [x.lat2, x.lng2]], { padding: [30, 30] }); } }, function () { var el = $('#kj-peta', api.el); if (el) el.hidden = true; });
    } });
}

/* ============================================================
   KLAIM TIM (atasan & keuangan)
   ============================================================ */
Router.daftar('klaim-tim', {
  judul: 'Klaim tim', kerangka: 'tabel', polling: true,
  muat: function (q) { return [['klaim.list', { mode: q.mode || 'menunggu' }]]; },
  render: function (ctx) {
    var mode = ctx.q.mode || 'menunggu', bolehPutus = Sesi.bolehUbah('klaim', ['SUPERADMIN', 'OWNER', 'HRD', 'MANAGER']), bolehBayar = Sesi.bolehUbah('penggajian', ['SUPERADMIN', 'OWNER', 'HRD']);
    return ctx.data().then(function (h) {
      if (ctx.basi()) return;
      var d = h[0], hit = d.hitung, massal = mode === 'menunggu' ? bolehPutus : mode === 'bayar' ? bolehBayar : false, total = d.daftar.reduce(function (n, x) { return n + (x.status === 'ditolak' || x.status === 'dibatalkan' ? 0 : x.nominal); }, 0);
      ctx.el.innerHTML = '<div class="kepala-hal"><div><h1>Klaim tim</h1><p>Penggantian biaya kerja<span class="lbr"> karyawan dalam cakupan Anda</span></p></div></div>' +
        '<div class="tab-garis tab-angka">' + [['menunggu', 'Menunggu', hit.menunggu], ['bayar', 'Perlu dibayar', hit.bayar], ['riwayat', 'Riwayat', 0]].map(function (t) { return '<button data-aksi="mode" data-v="' + t[0] + '" class="' + (mode === t[0] ? 'aktif' : '') + '"><span>' + t[1] + '</span>' + (t[2] ? ' <span class="lencana l-telat">' + t[2] + '</span>' : '') + '</button>'; }).join('') + '</div>' +
        (mode === 'bayar' && d.lewatGaji && d.daftar.length ? '<div class="info-kotak" style="margin-bottom:16px">' + ikon('info') + '<span>Klaim ini otomatis masuk slip gaji berikutnya. Tandai dibayar hanya bila uangnya sudah diganti di luar gaji.</span></div>' : '') +
        '<div class="kartu"><div class="kartu-kepala"><div><h2>' + { menunggu: 'Menunggu keputusan', bayar: 'Sudah disetujui, belum dibayar', riwayat: 'Riwayat klaim' }[mode] + '</h2><div class="redup kecil">' + d.daftar.length + ' klaim, total <span class="utuh">' + rp(total) + '</span></div></div>' + (mode === 'menunggu' ? '' : Ekspor.tombol()) + '</div><div id="w-klm"></div></div>';
      var alat = massal ? '<span id="aksi-massal" class="aksi-massal" hidden>' + (mode === 'menunggu' ? '<button class="btn btn-kecil btn-sukses" data-aksi="massal" data-t="setujui">' + ikon('check') + 'Setujui terpilih</button> <button class="btn btn-kecil btn-bahaya" data-aksi="massal" data-t="tolak">' + ikon('x') + 'Tolak terpilih</button>' : '<button class="btn btn-kecil btn-primer" data-aksi="bayar">' + ikon('banknote') + 'Tandai dibayar</button>') + '</span>' : '';
      var tb = Tabel({ data: d.daftar, st: ctx.st, alat: alat, pilih: massal && d.daftar.length > 0, saatPilih: function (p) { var a = $('#aksi-massal', ctx.el); if (a) a.hidden = !p.length; }, placeholder: 'Cari nama atau keterangan…', cari: function (x) { return x.nama + ' ' + x.nik + ' ' + x.kategori + ' ' + x.keterangan; },
        klik: function (x) { detailKlaimTim(x, bolehPutus, bolehBayar); }, labelBaris: function (x) { return x.nama + ' ' + rp(x.nominal); },
        kosong: kosong(mode === 'riwayat' ? 'receipt' : 'check-check', mode === 'menunggu' ? 'Tidak ada yang menunggu' : mode === 'bayar' ? 'Semua klaim sudah dibayar' : 'Belum ada riwayat', mode === 'menunggu' ? 'Semua klaim sudah diputuskan.' : ''),
        ringkas: function (x) { return ringkasHp({ orang: x.nama, judul: esc(x.nama), kanan: lencanaKlaim(x), baris: ['<b class="num">' + rp(x.nominal) + '</b> · ' + esc(x.kategori), tglIndo(x.tanggal) + (x.kunjungan ? ' · ' + esc(x.kunjungan) : ''), '<span class="rk-pesan">' + (x.bukti ? ikon('paperclip', 'ik-k') + ' ' : '') + esc(x.keterangan) + '</span>', x.bukti ? '' : '<span class="redup">Tanpa nota</span>', tandaKembar(x)] }); },
        kolom: [{ k: 'nama', label: 'Karyawan', render: function (x) { return selOrang(x.nama, x.departemen || x.nik); } }, { k: 'kategori', label: 'Kategori', render: function (x) { return '<b>' + esc(x.kategori) + '</b><div class="redup-2 kecil">' + tglIndo(x.tanggal) + '</div>'; } },
          { k: 'keterangan', label: 'Keterangan', render: function (x) { return '<div class="kecil" style="max-width:300px">' + esc(x.keterangan) + '</div>' + (x.kunjungan ? '<div class="redup-2 kecil">Kunjungan ' + esc(x.kunjungan) + '</div>' : '') + (x.bukti ? '<span class="redup-2 kecil">' + ikon('paperclip', 'ik-k') + ' nota</span>' : '<span class="redup-2 kecil">Tanpa nota</span>') + (x.kembar ? '<div style="margin-top:4px">' + tandaKembar(x) + '</div>' : ''); } },
          { k: 'nominal', label: 'Nominal', angka: true, render: function (x) { return '<b>' + rp(x.nominal) + '</b>'; } }, { k: 'status', label: 'Status', render: function (x) { return lencanaKlaim(x) + (x.perluOwner && x.tahap === 1 && x.status === 'menunggu' ? '<div class="redup-2 kecil">+ Owner</div>' : '') + (x.cara ? '<div class="redup-2 kecil">' + { gaji: 'Lewat gaji', transfer: 'Transfer', tunai: 'Tunai' }[x.cara] + '</div>' : ''); } }] });
      $('#w-klm', ctx.el).appendChild(tb.el);
      ctx.aksi(Object.assign(Ekspor.pasang(function () {
        return bahanUnduh({ judul: mode === 'bayar' ? 'Klaim perlu dibayar' : 'Riwayat klaim', periode: 'sampai ' + tglIndo(hariIniSaya()), dari: '', kolom: [['tanggal', 'Tanggal'], ['nik', 'NIK'], ['nama', 'Nama'], ['departemen', 'Departemen'], ['kategori', 'Kategori'], ['keterangan', 'Keterangan'], ['nominal', 'Nominal', 'angka'], ['sebutan', 'Status'], ['dibayar', 'Dibayar pada'], ['cara', 'Cara bayar']],
          baris: tb.tersaring().map(function (x) { return Object.assign({}, x, { sebutan: STATUS_UI[x.status][1] }); }), ringkas: { Klaim: d.daftar.length, Total: rp(total) } });
      }), { mode: function (b) { Router.ke('#/klaim-tim?mode=' + b.dataset.v); }, massal: function (b) { putusKlaim(tb.terpilih().filter(function (x) { return x.bisa; }), b.dataset.t, function () { tb.kosongkanPilihan(); }); }, bayar: function () { bayarKlaim(tb.terpilih(), function () { tb.kosongkanPilihan(); }); } }));
    });
  }
});
function putusKlaim(daftar, keputusan, selesai) {
  if (!daftar.length) return Toast.peringatan('Tidak ada klaim yang dapat Anda putuskan.');
  var setuju = keputusan === 'setujui', total = daftar.reduce(function (n, x) { return n + x.nominal; }, 0), apa = daftar.length === 1 ? 'klaim ' + esc(daftar[0].nama) : daftar.length + ' klaim', mirip = daftar.length > 1 ? daftar.filter(function (x) { return x.kembar; }).length : 0;
  konfirmasi((setuju ? 'Setujui ' : 'Tolak ') + apa + '?', 'Total <b>' + rp(total) + '</b>. ' + (setuju ? 'Klaim yang melewati ambang diteruskan ke Owner.' + (mirip ? ' <b>' + mirip + ' di antaranya mirip klaim lain</b> (tanggal dan nominal sama), periksa notanya dulu.' : '') : 'Karyawan akan menerima notifikasi penolakan.'), { catatan: setuju ? 'Catatan (opsional)' : 'Alasan penolakan', catatanWajib: !setuju, bahaya: !setuju, label: setuju ? 'Setujui' : 'Tolak' }).then(function (c) {
    if (c === false) return;
    T('klaim.putus', { ids: daftar.map(function (x) { return x.id; }), keputusan: keputusan, catatan: c === true ? '' : c }).then(function (r) { Toast.sukses(r.diproses + ' klaim diproses' + (r.keOwner ? ', ' + r.keOwner + ' diteruskan ke Owner' : '') + (r.dilewati ? ', ' + r.dilewati + ' dilewati' : '') + '.'); if (selesai) selesai(); Router.muatUlang(); }, function (e) { Toast.galat(pesanGalat(e)); });
  });
}
function bayarKlaim(daftar, selesai) {
  if (!daftar.length) return; var total = daftar.reduce(function (n, x) { return n + x.nominal; }, 0);
  pilihLembar('Tandai ' + (daftar.length === 1 ? '' : daftar.length + ' klaim ') + rp(total) + ' dibayar', [['transfer', 'banknote', 'Transfer bank', 'Uang sudah dikirim ke rekening karyawan'], ['tunai', 'hand', 'Tunai', 'Uang sudah diserahkan langsung']]).then(function (cara) {
    if (!cara) return;
    T('klaim.bayar', { ids: daftar.map(function (x) { return x.id; }), cara: cara }).then(function (r) { Toast.sukses(r.jumlah + ' klaim senilai ' + rp(r.total) + ' ditandai dibayar.'); if (selesai) selesai(); Router.muatUlang(); }, function (e) { Toast.galat(pesanGalat(e)); });
  });
}
/* orang yang sama, tanggal dan nominal yang sama: bisa jadi satu nota diklaim dua kali */
function tandaKembar(x) { return x.kembar && (x.status === 'menunggu' || x.status === 'disetujui') ? '<span class="lencana l-tandai">' + ikon('alert-triangle') + 'Mirip klaim lain</span>' : ''; }
function detailKlaimTim(x, bolehPutus, bolehBayar) {
  Laci.buka({ judul: 'Klaim ' + x.kategori.toLowerCase(), isi: kepalaOrang(x.nama, [esc(x.nik) + ' · ' + esc(x.departemen || '-')], lencanaKlaim(x)) + '<p class="uang-besar" style="margin-bottom:16px">' + rp(x.nominal) + '</p>' + (x.perluOwner && x.status === 'menunggu' && x.tahap === 1 ? '<div class="info-kotak" style="margin-bottom:16px">' + ikon('info') + '<span>Nominalnya melewati ambang, jadi setelah ini masih perlu persetujuan Owner.</span></div>' : '') +
    (x.kembar ? '<div class="peringatan-kotak">' + ikon('alert-triangle') + '<span>Ada klaim lain dari ' + esc(x.nama) + ' dengan tanggal dan nominal yang sama. Bandingkan notanya dulu.</span></div>' : '') + isiKlaim(x),
    kaki: x.bisa && bolehPutus ? '<button class="btn btn-bahaya" data-aksi="tolak">' + ikon('x') + 'Tolak</button><button class="btn btn-sukses" data-aksi="setujui">' + ikon('check') + 'Setujui</button>' : x.status === 'disetujui' && bolehBayar ? '<button class="btn btn-primer" data-aksi="bayar">' + ikon('banknote') + 'Tandai dibayar</button>' : '',
    aksi: { bukti: function (b) { tombolBuka(b, Q('klaim.bukti', { id: x.id })); }, setujui: function (b, e, api) { api.tutup(); putusKlaim([x], 'setujui'); }, tolak: function (b, e, api) { api.tutup(); putusKlaim([x], 'tolak'); }, bayar: function (b, e, api) { api.tutup(); bayarKlaim([x]); } } });
}

/* ============================================================
   PENGGAJIAN
   Urutan kerja tiap bulan: isi data gaji → hitung → periksa → terbitkan. Tombol utama mengikuti urutan itu.
   ============================================================ */
function lencanaGaji(x) { return lencana(x.status === 'belum' ? 'belum_dihitung' : x.status === 'kosong' ? 'gaji_kosong' : x.status, x.status === 'terbit' && x.dilihat ? 'Sudah dibuka' : null); }
function gajiSendiri(id) { return id === Sesi.me.id && ['OWNER', 'SUPERADMIN'].indexOf(Sesi.me.role) < 0; }
Router.daftar('penggajian', {
  judul: 'Penggajian', kerangka: 'tabel', tanpaPrefetch: true,
  muat: function (q) { return [['gaji.list', { periode: q.periode || hariIniSaya().slice(0, 7) }]]; },
  render: function (ctx) {
    var st = ctx.st, boleh = Sesi.bolehUbah('penggajian', ['SUPERADMIN', 'OWNER', 'HRD']); st.f = st.f || { dept: '', status: '' };
    return ctx.data().then(function (h) {
      if (ctx.basi()) return;
      var d = h[0], r = d.ringkas, hitung = function (s) { return d.daftar.filter(function (x) { return x.status === s; }); }, draf = hitung('draf'), belum = hitung('belum'), kosongD = hitung('kosong'), dept = {}, bulan = [], t = hariIniSaya().slice(0, 7);
      d.daftar.forEach(function (x) { if (x.departemen) dept[x.departemen] = 1; });
      for (var i = 0; i < 13; i++) { bulan.push(t); t = tambahHari(t + '-01', -1).slice(0, 7); } if (bulan.indexOf(d.periode) < 0) bulan.push(d.periode);
      var utama = !boleh ? '' : !r.siap ? ['impor', 'upload', 'Isi data gaji'] : draf.length ? ['terbit', 'send', 'Terbitkan ' + draf.length + ' slip'] : belum.length ? ['hitung', 'calculator', 'Hitung gaji'] : '';
      var lain = !boleh ? [] : [['hitung', 'calculator', draf.length ? 'Hitung ulang' : 'Hitung gaji', 'Membuat draf slip dari absensi, lembur, dan klaim'], ['impor', 'upload', 'Impor data gaji', 'Isi gaji banyak karyawan sekaligus dari CSV']].filter(function (x) { return !utama || x[0] !== utama[0]; });
      var kabar = [kosongD.length && r.siap ? '<b>' + kosongD.length + ' karyawan</b> belum punya data gaji, jadi tidak ikut dihitung.' : '', !d.selesai && (draf.length || belum.length) ? 'Periode ini baru berakhir ' + tglIndo(d.sampai) + '. Hitung ulang setelah tanggal itu supaya semua absensi ikut.' : '',
        !d.iuran && r.siap ? 'Potongan BPJS masih 0%.' + (Sesi.boleh('pengaturan') ? ' Isi persentasenya di <a href="#/pengaturan">Pengaturan</a>.' : ' Persentasenya diisi di Pengaturan oleh Super Admin.') : ''].filter(Boolean);
      ctx.el.innerHTML = '<div class="kepala-hal kepala-saring"><div><h1>Penggajian</h1><p>Absensi <span class="utuh">' + rentangTgl(d.dari, d.sampai) + '</span></p></div><div class="grup-btn"><select class="select" id="gj-periode" style="width:auto" aria-label="Periode gaji">' + bulan.map(function (b) { return '<option value="' + b + '"' + (b === d.periode ? ' selected' : '') + '>' + bulanIndo(b) + '</option>'; }).join('') + '</select>' +
        (lain.length ? lain.map(function (x) { return '<button class="btn btn-garis saat-lebar" data-aksi="' + x[0] + '">' + ikon(x[1]) + x[2] + '</button>'; }).join('') + '<button class="btn btn-garis btn-ikon saat-sempit" data-aksi="lain" aria-label="Tindakan lain">' + ikon('ellipsis-vertical') + '</button>' : '') + '</div>' + (utama ? '<button class="btn btn-primer" data-aksi="' + utama[0] + '">' + ikon(utama[1]) + utama[2] + '</button>' : '') + '</div>' +
        (kabar.length ? '<div class="info-kotak" style="margin-bottom:16px">' + ikon('info') + '<div>' + kabar.map(function (k) { return '<p>' + k + '</p>'; }).join('') + '</div></div>' : '') +
        tigaAngka([['Total gaji bersih', rp(r.bersih)], ['Slip terbit', r.terbit + ' dari ' + r.karyawan], ['Sudah dibuka karyawan', r.dibuka + (r.terbit ? ' dari ' + r.terbit : '')]]) +
        '<div class="kartu"><div class="kartu-kepala"><div><h2>Gaji ' + esc(d.nama) + '</h2><div class="redup kecil">' + r.karyawan + ' karyawan</div></div>' + Ekspor.tombol() + '</div><div id="w-gj"></div></div>';
      var filter = '<select class="select" style="width:auto" data-f="dept" aria-label="Saring departemen">' + opsiSelect(Object.keys(dept).sort().map(function (x) { return { id: x, nama: x }; }), st.f.dept, 'Semua departemen') + '</select><select class="select" style="width:auto" data-f="status" aria-label="Saring status">' + opsiSelect([{ id: 'kosong', nama: 'Data gaji kosong' }, { id: 'belum', nama: 'Belum dihitung' }, { id: 'draf', nama: 'Draf' }, { id: 'terbit', nama: 'Terbit' }], st.f.status, 'Semua status') + '</select>';
      var uang = function (n, x) { return x.status === 'draf' || x.status === 'terbit' ? rp(n) : '<span class="redup-2">-</span>'; };
      var tb = Tabel({ data: d.daftar, st: st, saringan: { kunci: 'penggajian', isi: filter }, placeholder: 'Cari nama atau NIK…', cari: function (x) { return x.nama + ' ' + x.nik + ' ' + x.jabatan; }, saring: function (x) { return (!st.f.dept || x.departemen === st.f.dept) && (!st.f.status || x.status === st.f.status); },
        klik: function (x) { detailGaji(x, d, boleh); }, kosong: kosong('wallet', 'Tidak ada karyawan', 'Ubah pencarian atau filter.'),
        ringkas: function (x) { var ada = x.status === 'draf' || x.status === 'terbit'; return ringkasHp({ orang: x.nama, judul: esc(x.nama), kanan: lencanaGaji(x), baris: [ada ? '<b class="num">' + rp(x.bersih) + '</b>' : x.pokok ? 'Gaji pokok <b class="num">' + rp(x.pokok) + '</b>' : 'Gaji belum diisi', ada ? '<span class="utuh">Pendapatan ' + rp(x.pendapatan) + '</span> · <span class="utuh">Potongan ' + rp(x.potongan) + '</span>' : [x.nik, x.jabatan].filter(Boolean).map(esc).join(' · ')] }); },
        kolom: [{ k: 'nama', label: 'Karyawan', render: function (x) { return selOrang(x.nama, [x.nik, x.jabatan].filter(Boolean).join(' · ')); } }, { k: 'pokok', label: 'Gaji pokok', angka: true, render: function (x) { return x.pokok ? rp(x.pokok) : '<span class="redup-2">Belum diisi</span>'; } }, { k: 'pendapatan', label: 'Pendapatan', angka: true, render: function (x) { return uang(x.pendapatan, x); } },
          { k: 'potongan', label: 'Potongan', angka: true, render: function (x) { return uang(x.potongan, x); } }, { k: 'bersih', label: 'Gaji bersih', angka: true, render: function (x) { return '<b>' + uang(x.bersih, x) + '</b>'; } }, { k: 'status', label: 'Status', render: lencanaGaji }] });
      $('#w-gj', ctx.el).appendChild(tb.el);
      ctx.on('change', '[data-f]', function (el) { st.f[el.dataset.f] = el.value; st.hal = 1; tb.gambar(); });
      $('#gj-periode', ctx.el).addEventListener('change', function () { Router.ke('#/penggajian?periode=' + this.value); });
      var aksi = { impor: function () { imporGaji(d); }, hitung: function (b) { hitungGaji(b, d); }, terbit: function (b) { terbitkanGaji(draf, d, b); }, lain: function () { pilihLembar('Penggajian ' + d.nama, lain).then(function (p) { if (p) aksi[p](); }); } };
      ctx.aksi(Object.assign(Ekspor.pasang(function () {
        return bahanUnduh({ judul: 'Gaji ' + d.nama, periode: tglIndo(d.dari) + ' sampai ' + tglIndo(d.sampai), dari: '', ringkas: { Karyawan: r.karyawan, 'Total pendapatan': rp(r.pendapatan), 'Total potongan': rp(r.potongan), 'Total gaji bersih': rp(r.bersih) },
          kolom: [['nik', 'NIK'], ['nama', 'Nama'], ['departemen', 'Departemen'], ['bank', 'Bank'], ['no_rekening', 'No. rekening'], ['nama_rekening', 'Nama rekening'], ['pendapatan', 'Pendapatan', 'angka'], ['potongan', 'Potongan', 'angka'], ['bersih', 'Gaji bersih', 'angka'], ['sebutan', 'Status']],
          baris: tb.tersaring().map(function (x) { return Object.assign({}, x, { sebutan: { kosong: 'Data gaji kosong', belum: 'Belum dihitung', draf: 'Draf', terbit: 'Terbit' }[x.status] }); }) });
      }), aksi));
    });
  }
});
function hitungGaji(b, d, ids, selesai) {
  var janji = T('gaji.hitung', { periode: d.periode, ids: ids || [] }); if (!b) Toast.info('Menghitung gaji…');
  return sibuk(b, janji).then(function (r) { Toast.sukses(r.dihitung ? r.dihitung + ' slip dihitung sebagai draf' + (r.terbit ? ', ' + r.terbit + ' sudah terbit tidak diubah' : '') + '.' : 'Semua slip sudah terbit. Tarik slip dulu bila perlu diubah.'); if (selesai) selesai(); Router.muatUlang(); }, function (e) { Toast.galat(pesanGalat(e)); });
}
function terbitkanGaji(daftar, d, b, selesai) {
  if (!daftar.length) return; var satu = daftar.length === 1 ? daftar[0] : null, total = daftar.reduce(function (n, x) { return n + x.bersih; }, 0);
  konfirmasi(satu ? 'Terbitkan slip ' + esc(satu.nama) + '?' : 'Terbitkan ' + daftar.length + ' slip gaji?', 'Total gaji bersih <b>' + rp(total) + '</b>. Karyawan langsung bisa membuka slipnya, dan klaim biaya di dalamnya ditandai dibayar.' + (d.selesai ? '' : '<br><br><b>Periode ini baru berakhir ' + tglIndo(d.sampai) + '.</b> Absensi setelah hari ini tidak ikut terhitung.'), { label: 'Terbitkan' }).then(function (y) {
    if (!y) return;
    sibuk(b, T('gaji.terbit', { periode: d.periode, ids: daftar.map(function (x) { return x.id; }) })).then(function (r) {
      if (r.terbit) Toast.sukses(r.terbit + ' slip gaji diterbitkan.');
      if (r.berubah.length) Toast.peringatan('Angka ' + r.berubah.slice(0, 3).join(', ') + (r.berubah.length > 3 ? ' dan ' + (r.berubah.length - 3) + ' lainnya' : '') + ' berubah karena ada absensi, klaim, atau data gaji baru. Periksa lagi, lalu terbitkan.');
      if (r.sendiri) Toast.info('Slip Anda sendiri diterbitkan oleh Owner atau Super Admin.'); if (selesai) selesai(); Router.muatUlang();
    }, function (e) { Toast.galat(pesanGalat(e)); });
  });
}
function detailGaji(x, d, boleh) {
  var data = null, sendiri = gajiSendiri(x.id), bisa = boleh && !sendiri, st = x.status;
  var kaki = !bisa ? (st === 'terbit' || st === 'draf' ? '<button class="btn btn-primer" data-aksi="pdf" disabled>' + ikon('download') + 'Unduh PDF</button>' : '') : st === 'kosong' ? '<button class="btn btn-primer" data-aksi="data" disabled>' + ikon('pencil') + 'Isi data gaji</button>' : st === 'belum' ? '<button class="btn btn-primer" data-aksi="hitung">' + ikon('calculator') + 'Hitung slip</button>'
    : st === 'draf' ? '<button class="btn btn-garis" data-aksi="tambahan" disabled>' + ikon('sliders-horizontal') + 'Bonus & potongan</button><button class="btn btn-primer" data-aksi="terbit">' + ikon('send') + 'Terbitkan</button>' : '<button class="btn btn-garis" data-aksi="tarik">' + ikon('undo-2') + 'Tarik slip</button><button class="btn btn-primer" data-aksi="pdf" disabled>' + ikon('download') + 'Unduh PDF</button>';
  var lc = Laci.buka({ judul: 'Gaji ' + d.nama, lebar: 'lebar', isi: kerangka('kartu'), kaki: kaki, aksi: {
    data: function () { formGaji(data, function () { lc.tutup(); }); }, tambahan: function () { formTambahan(x, d, data, function () { lc.tutup(); }); }, pdf: function (b) { unduhSlip(b, data && data.slip); },
    hitung: function (b) { hitungGaji(b, d, [x.id], function () { lc.tutup(); }); }, terbit: function (b) { terbitkanGaji([x], d, b, function () { lc.tutup(); }); },
    tarik: function () { konfirmasi('Tarik slip ' + esc(x.nama) + '?', 'Slip kembali menjadi draf dan karyawan tidak bisa melihatnya sampai diterbitkan lagi. Klaim biaya di dalamnya kembali berstatus belum dibayar.', { catatan: 'Alasan penarikan', catatanWajib: true, bahaya: true, label: 'Tarik slip' }).then(function (c) { if (c) T('gaji.tarik', { periode: d.periode, id_karyawan: x.id, alasan: c }).then(function (r) { lc.tutup(); Toast.sukses(r.pesan); Router.muatUlang(); }, function (e) { Toast.galat(pesanGalat(e)); }); }); }
  } });
  Q('gaji.detail', { periode: d.periode, id_karyawan: x.id }).then(function (r) {
    if (lc.ditutup) return; data = r; var k = r.komponen, baris = function (a) { return a.map(function (n) { return esc(n.n) + ' <span class="utuh">' + rp(n.j) + '</span>'; }).join('<br>'); };
    lc.isi.innerHTML = kepalaOrang(r.karyawan.nama, [[r.karyawan.nik, r.karyawan.jabatan, r.karyawan.departemen].filter(Boolean).map(esc).join(' · ')], lencanaGaji(x)) + (sendiri ? '<div class="info-kotak" style="margin-bottom:16px">' + ikon('info') + '<span>Gaji Anda sendiri diatur dan diterbitkan oleh Owner atau Super Admin.</span></div>' : '') +
      (r.slip ? slipHtml(r.slip, true) + '<hr class="pemisah">' : '') + '<div class="baris-antara" style="margin-bottom:12px"><h2>Data gaji</h2>' + (bisa && k ? '<button class="btn btn-garis btn-kecil" data-aksi="data">' + ikon('pencil') + 'Ubah</button>' : '') + '</div>' +
      (k ? '<dl class="kunci-baris"><dt>Gaji pokok</dt><dd class="num">' + rp(k.gaji_pokok) + '</dd>' + (k.tetap.length ? '<dt>Tunjangan tetap</dt><dd>' + baris(k.tetap) + '</dd>' : '') + (k.harian.length ? '<dt>Per hari hadir</dt><dd>' + baris(k.harian) + '</dd>' : '') + (k.potongan.length ? '<dt>Potongan tetap</dt><dd>' + baris(k.potongan) + '</dd>' : '') +
        '<dt>Iuran BPJS</dt><dd>' + (k.bpjs ? 'Dipotong dari gaji' : 'Tidak dipotong') + '</dd><dt>Rekening</dt><dd>' + (k.no_rekening ? esc([k.bank, k.no_rekening].filter(Boolean).join(' ')) + (k.nama_rekening ? '<br><span class="redup kecil">atas nama ' + esc(k.nama_rekening) + '</span>' : '') : '<span class="redup">Belum diisi</span>') + '</dd></dl>' : '<div class="beres">' + ikon('info') + 'Belum diisi. Isi gaji pokok supaya slipnya bisa dihitung.</div>');
    $$('.l-kaki [disabled]', lc.el).forEach(function (b) { b.disabled = false; });
  }, function (e) { if (!lc.ditutup) lc.isi.innerHTML = kosong('wifi-off', 'Data gaji belum bisa dibuka', esc(pesanGalat(e))); });
}
/* ---------- Daftar nama & nominal yang bisa ditambah ---------- */
function barisNominal(x, contoh, arah) {
  x = x || { n: '', j: 0 };
  return '<div class="nominal-baris' + (arah ? ' berarah' : '') + '">' + (arah ? '<select class="select" data-t aria-label="Jenis"><option value="+"' + (x.t === '-' ? '' : ' selected') + '>Tambah</option><option value="-"' + (x.t === '-' ? ' selected' : '') + '>Potong</option></select>' : '') + '<input class="input" type="text" data-n maxlength="60" aria-label="Nama" placeholder="' + esc(contoh) + '" value="' + esc(x.n) + '">' + isianRp('', x.j || '', 'Nominal') + '<button type="button" class="btn btn-hantu btn-ikon" data-hapus-nominal aria-label="Hapus baris">' + ikon('trash-2') + '</button></div>';
}
function grupNominal(id, judul, ket, isi, contoh, arah) {
  return '<fieldset class="nominal" data-nominal="' + id + '" data-contoh="' + esc(contoh) + '"' + (arah ? ' data-arah' : '') + '><legend>' + judul + '</legend>' + (ket ? '<p class="bantu">' + ket + '</p>' : '') + '<div data-isi>' + isi.map(function (x) { return barisNominal(x, contoh, arah); }).join('') + '</div><button type="button" class="btn btn-garis btn-kecil" data-tambah-nominal>' + ikon('plus') + 'Tambah baris</button></fieldset>';
}
function pasangNominal(akar, saatUbah) {
  akar.addEventListener('click', function (e) {
    var t = e.target.closest('[data-tambah-nominal]'), x = e.target.closest('[data-hapus-nominal]');
    if (t) { var g = t.closest('[data-nominal]'), w = $('[data-isi]', g); w.insertAdjacentHTML('beforeend', barisNominal(null, g.dataset.contoh, g.hasAttribute('data-arah'))); $('[data-n]', w.lastElementChild).focus(); }
    if (x) { var b = x.closest('.nominal-baris'), tb = $('[data-tambah-nominal]', b.closest('[data-nominal]')); b.remove(); tb.focus(); }
    if ((t || x) && saatUbah) saatUbah();
  });
}
/* → { isi: [{n, j, t}], galat: baris yang baru terisi separuh } */
function bacaNominal(akar, id) {
  var o = { isi: [], galat: null };
  $$('[data-nominal="' + id + '"] .nominal-baris', akar).forEach(function (b) {
    var n = $('[data-n]', b), j = $('[data-j]', b), t = $('[data-t]', b), v = { n: n.value.trim(), j: nilaiRp(j.value) }; n.classList.remove('salah'); j.classList.remove('salah');
    if (!v.n && !v.j) return; if (!v.n || !v.j) { var s = v.n ? j : n; s.classList.add('salah'); o.galat = o.galat || s; return; } if (t) v.t = t.value; o.isi.push(v);
  }); return o;
}
function formGaji(r, selesai) {
  var k = r.komponen || { gaji_pokok: 0, tetap: [], harian: [], potongan: [], bpjs: true, bank: '', no_rekening: '', nama_rekening: '' }, o = r.karyawan;
  Laci.buka({ judul: 'Data gaji ' + o.nama, lebar: 'lebar', tutupLuar: false, isi: '<form id="f-gj" novalidate><div class="bidang"><label class="wajib" for="rp-gaji_pokok">Gaji pokok per bulan</label>' + isianRp('gaji_pokok', k.gaji_pokok || '') + '</div>' +
    grupNominal('tetap', 'Tunjangan tetap per bulan', 'Dibayar penuh tiap bulan, berapa pun hari hadirnya.', k.tetap, 'mis. Tunjangan jabatan') + grupNominal('harian', 'Uang per hari hadir', 'Dikalikan jumlah hari hadir dan dinas luar.', k.harian, 'mis. Uang makan') + grupNominal('potongan', 'Potongan tetap per bulan', 'Berlaku tiap bulan sampai dihapus.', k.potongan, 'mis. Cicilan koperasi') +
    '<div class="info-kotak" id="gj-dasar" style="margin-bottom:16px"></div><label class="centang" style="margin-bottom:20px"><input type="checkbox" name="bpjs"' + (k.bpjs ? ' checked' : '') + '><span><b>Potong iuran BPJS</b><br><span class="redup kecil">Persentasenya diatur di Pengaturan, bagian Penggajian.</span></span></label>' +
    '<h2 style="margin-bottom:12px">Rekening</h2><div class="kisi-2"><div class="bidang"><label for="gj-bank">Bank</label><input class="input" id="gj-bank" name="bank" maxlength="40" value="' + esc(k.bank) + '" placeholder="mis. BCA"></div><div class="bidang"><label for="gj-rek">Nomor rekening</label><input class="input num" id="gj-rek" name="no_rekening" inputmode="numeric" maxlength="40" value="' + esc(k.no_rekening) + '"></div></div><div class="bidang"><label for="gj-an">Atas nama</label><input class="input" id="gj-an" name="nama_rekening" maxlength="80" value="' + esc(k.nama_rekening) + '" placeholder="' + esc(o.nama) + '"></div></form>',
    kaki: '<button class="btn btn-garis" data-tutup>Batal</button><button class="btn btn-primer" data-aksi="simpan" data-sibuk="Menyimpan…">' + ikon('check') + 'Simpan</button>',
    siap: function (api) {
      var f = $('#f-gj', api.el), segar = function () { var n = nilaiRp($('[name=gaji_pokok]', f).value) + $$('[data-nominal=tetap] [data-j]', f).reduce(function (a, x) { return a + nilaiRp(x.value); }, 0); $('#gj-dasar', f).innerHTML = ikon('calculator') + '<span>Dasar upah <b class="utuh">' + rp(n) + '</b> (gaji pokok dan tunjangan tetap), dipakai untuk menghitung lembur, iuran, dan potongan.</span>'; };
      pasangNominal(f, segar); f.addEventListener('input', segar); segar();
    },
    aksi: { simpan: function (b, e, api) {
      var f = $('#f-gj', api.el), d = bacaForm(f), g = null; d.gaji_pokok = nilaiRp(d.gaji_pokok); d.id_karyawan = o.id;
      if (!d.gaji_pokok) return tampilGalat(f, { message: 'Isi gaji pokok.', fields: { gaji_pokok: 'Wajib diisi.' } }); bersihGalat(f);
      ['tetap', 'harian', 'potongan'].forEach(function (n) { var x = bacaNominal(f, n); d[n] = x.isi; g = g || x.galat; }); if (g) { g.focus(); return Toast.galat('Isi nama dan nominalnya, atau hapus barisnya.'); }
      sibuk(b, T('gaji.komponenSimpan', d)).then(function (h) { api.tutup(); if (selesai) selesai(); Toast.sukses(h.pesan + (r.slip && r.slip.status === 'draf' ? ' Hitung ulang slipnya supaya ikut berubah.' : '')); Router.muatUlang(); }, function (er) { tampilGalat(f, er); });
    } } });
}
function formTambahan(x, d, r, selesai) {
  var m = (r.slip && r.slip.rincian.manual) || [];
  Laci.buka({ judul: 'Bonus & potongan', tutupLuar: false, isi: '<form id="f-tb" novalidate><p class="redup" style="margin-bottom:16px">Hanya untuk slip <b>' + esc(x.nama) + '</b> bulan ' + esc(d.nama) + '. Pakai untuk bonus, THR, kasbon, atau pajak penghasilan (PPh 21), yang belum dihitung otomatis.</p>' + grupNominal('manual', 'Tambahan bulan ini', '', m.length ? m : [null], 'mis. Bonus proyek', true) +
    '<div class="bidang"><label for="tb-cat">Catatan di slip (opsional)</label><textarea class="textarea" id="tb-cat" name="catatan" maxlength="300" rows="2">' + esc((r.slip && r.slip.catatan) || '') + '</textarea><div class="bantu">Terbaca oleh karyawan.</div></div></form>',
    kaki: '<button class="btn btn-garis" data-tutup>Batal</button><button class="btn btn-primer" data-aksi="simpan" data-sibuk="Menyimpan…">' + ikon('check') + 'Simpan</button>',
    siap: function (api) { pasangNominal($('#f-tb', api.el)); },
    aksi: { simpan: function (b, e, api) {
      var f = $('#f-tb', api.el), n = bacaNominal(f, 'manual'); if (n.galat) { n.galat.focus(); return Toast.galat('Isi nama dan nominalnya, atau hapus barisnya.'); }
      sibuk(b, T('gaji.simpanSlip', { periode: d.periode, id_karyawan: x.id, manual: n.isi, catatan: bacaForm(f).catatan })).then(function (h) { api.tutup(); if (selesai) selesai(); Toast.sukses(h.pesan + ' Gaji bersih ' + rp(h.bersih) + '.'); Router.muatUlang(); }, function (er) { tampilGalat(f, er); });
    } } });
}
/* ---------- Impor data gaji ---------- */
/* "5.000.000,00" atau "5000000.00" → 5000000: dua angka desimal di ujung dibuang sebelum titik ribuan dibersihkan */
function angkaCsv(v) { return nilaiRp(String(v || '').trim().replace(/[.,]\d{1,2}$/, '')); }
function imporGaji(d) {
  var rows = [];
  Modal.buka({ judul: 'Isi data gaji dari CSV', lebar: 'lebar', tutupLuar: false, isi: '<ol class="langkah-instal"><li><div><b>Unduh templat</b><p class="redup">Sudah berisi NIK dan nama ' + d.daftar.length + ' karyawan.</p><button type="button" class="btn btn-garis btn-kecil" data-aksi="templat">' + ikon('download') + 'Unduh templat</button></div></li><li><div><b>Isi di Excel atau Google Sheets</b><p class="redup">Tulis nominal tanpa rumus. Baris yang gaji pokoknya kosong dilewati. Simpan lagi sebagai CSV.</p></div></li><li><div style="flex:1;min-width:0"><b>Pilih berkasnya</b><label class="dropzone" data-berkas style="margin-top:8px">' + ikon('upload') + ' <span id="ig-nama">Pilih berkas CSV</span><input type="file" class="sr" accept=".csv,text/csv"></label></div></li></ol><div id="ig-hasil" aria-live="polite"></div>',
    kaki: '<button class="btn btn-garis" data-tutup>Tutup</button><button class="btn btn-primer" data-aksi="impor" data-sibuk="Menyimpan…" disabled>' + ikon('upload') + 'Simpan data gaji</button>',
    siap: function (api) {
      $('input[type=file]', api.el).onchange = function () {
        var f = this.files[0]; if (!f) return; var rd = new FileReader();
        rd.onload = function () {
          var semua = uraiCsv(rd.result), nama = {}, asing = [], hasil = $('#ig-hasil', api.el); d.daftar.forEach(function (k) { nama[String(k.nik).toLowerCase()] = k.nama; });
          rows = semua.filter(function (r) { return String(r.nik || '').trim() && angkaCsv(r.gaji_pokok); }).map(function (r) { var o = {}; ['nik', 'bank', 'no_rekening', 'nama_rekening'].forEach(function (c) { if (r[c] !== undefined) o[c] = r[c]; }); ['gaji_pokok', 'tunjangan_tetap', 'uang_harian'].forEach(function (c) { if (r[c] !== undefined && String(r[c]).trim() !== '') o[c] = angkaCsv(r[c]); }); return o; });
          rows = rows.filter(function (r) { var kenal = nama[String(r.nik).trim().toLowerCase()]; if (!kenal) asing.push(r.nik); return kenal; });
          $('#ig-nama', api.el).textContent = f.name; $('[data-aksi=impor]', api.el).disabled = !rows.length;
          hasil.innerHTML = !rows.length && !asing.length ? '<div class="peringatan-kotak">' + ikon('alert-triangle') + '<span>Tidak ada baris dengan kolom <code>nik</code> dan <code>gaji_pokok</code> yang terisi.</span></div>'
            : (asing.length ? '<div class="peringatan-kotak">' + ikon('alert-triangle') + '<span>NIK tidak dikenal, akan dilewati: ' + asing.slice(0, 10).map(esc).join(', ') + (asing.length > 10 ? ' dan ' + (asing.length - 10) + ' lainnya' : '') + '.</span></div>' : '') + '<p class="redup" style="margin-bottom:8px">' + rows.length + ' baris siap disimpan' + (rows.length ? '. Periksa beberapa contohnya:' : '.') + '</p><dl class="set-baca">' + rows.slice(0, 4).map(function (r) { return '<div><dt>' + esc(nama[String(r.nik).trim().toLowerCase()] || r.nik) + '<small>' + esc([r.bank, r.no_rekening].filter(Boolean).join(' ') || 'Rekening kosong') + '</small></dt><dd>' + rp(r.gaji_pokok) + '</dd></div>'; }).join('') + '</dl>';
          hasil.scrollIntoView({ block: 'nearest' });
        }; rd.readAsText(f); this.value = '';
      };
    },
    aksi: { templat: function () { unduhBlob(new Blob(['\ufeffnik,nama,gaji_pokok,tunjangan_tetap,uang_harian,bank,no_rekening,nama_rekening\r\n' + d.daftar.map(function (k) { return [k.nik, k.nama, k.pokok || '', '', '', k.bank, k.no_rekening, k.nama_rekening].map(function (v) { v = String(v === undefined || v === null ? '' : v); return /[",;\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(','); }).join('\r\n')], { type: 'text/csv;charset=utf-8' }), 'data-gaji.csv'); },
      impor: function (b, e, api) {
        sibuk(b, T('gaji.impor', { rows: rows })).then(function (h) {
          if (h.tersimpan) Toast.sukses('Data gaji ' + h.tersimpan + ' karyawan tersimpan.'); Router.muatUlang();
          if (!h.galat.length) return api.tutup(); rows = []; b.disabled = true;
          $('#ig-hasil', api.el).innerHTML = '<div class="peringatan-kotak" style="display:block"><b>' + h.tersimpan + ' tersimpan, ' + h.galat.length + ' dilewati</b><br>' + h.galat.map(esc).join('<br>') + '</div>';
        }, function (er) { Toast.galat(pesanGalat(er)); });
      } } });
}
