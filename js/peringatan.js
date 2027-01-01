/* ============================================================
   SURAT PERINGATAN (dimuat malas, butuh server 1.13.0)
   Karyawan : Surat dari HRD (baca, tandai sudah dibaca, tanggapi, unduh)
   HRD      : Surat Peringatan (usulan, buat surat, cabut, salinan bertanda tangan)
   Atasan   : mengusulkan surat untuk timnya
   Isi surat disusun sekali di isiSurat(), lalu dipakai untuk layar, pratinjau, dan PDF. Halaman pengurus memakai js/admin.js.
   ============================================================ */
'use strict';
window.HalPeringatan = true;

/* j: kepala surat, k: sebutan di dalam kalimat, lanjut: yang bisa terjadi bila melanggar lagi */
var SP_UI = {
  teguran: { n: 'Teguran tertulis', j: 'Surat Teguran', k: 'teguran tertulis' },
  sp1: { n: 'SP 1', j: 'Surat Peringatan Pertama', k: 'surat peringatan pertama', lanjut: 'surat peringatan kedua' },
  sp2: { n: 'SP 2', j: 'Surat Peringatan Kedua', k: 'surat peringatan kedua', lanjut: 'surat peringatan ketiga' },
  sp3: { n: 'SP 3', j: 'Surat Peringatan Ketiga', k: 'surat peringatan ketiga' },
  akhir: { n: 'SP pertama dan terakhir', j: 'Surat Peringatan Pertama dan Terakhir', k: 'surat peringatan pertama dan terakhir' }
};
var SP_KEADAAN = { usulan: ['l-telat', 'Menunggu HRD', 'hourglass'], berlaku: ['l-tandai', 'Berlaku', 'file-warning'], teguran: ['l-netral', 'Teguran', 'message-square-text'], berakhir: ['l-netral', 'Sudah berakhir', 'history'], dicabut: ['l-netral', 'Dicabut', 'undo-2'], ditolak: ['l-netral', 'Tidak dilanjutkan', 'x'] };
function spUi(x) { return SP_UI[x.tingkat] || { n: 'Usulan', j: 'Usulan surat', k: 'surat' }; }
function lencanaSp(x) { var u = SP_KEADAAN[x.keadaan] || SP_KEADAAN.teguran; return '<span class="lencana ' + u[0] + '">' + ikon(u[2]) + u[1] + '</span>'; }
/* sudah sampai di mana suratnya di tangan karyawan */
function bacaanSp(x) { return x.keadaan === 'usulan' || x.keadaan === 'ditolak' ? null : x.ditanggapi ? ['l-info', 'Ada tanggapan', 'message-square-text'] : x.diterima ? ['l-valid', 'Sudah dibaca', 'check'] : x.dibuka ? ['l-telat', 'Dibuka, belum ditandai', 'eye'] : ['l-telat', 'Belum dibuka', 'mail']; }
function lencanaBaca(x) { var u = bacaanSp(x); return u ? '<span class="lencana ' + u[0] + '">' + ikon(u[2]) + u[1] + '</span>' : ''; }
function masaSp(x) { return x.keadaan === 'berlaku' ? 'Berlaku sampai ' + tglIndo(x.berlaku) + (x.sisa <= 30 ? (x.sisa ? ', ' + x.sisa + ' hari lagi' : ', hari terakhir') : '') : x.keadaan === 'berakhir' ? 'Berakhir ' + tglIndo(x.berlaku) : ''; }
function hariSp() { return tglLokal(Jam.sekarang(), Jam.zona); }
/* sama dengan tambahBulan_ di server: 31 Agustus + 6 bulan = 28 Februari; berlaku sampai sehari sebelumnya */
function akhirSp(tgl, bulan) { var y = +tgl.slice(0, 4), m = +tgl.slice(5, 7) - 1 + bulan, akhir = new Date(Date.UTC(y, m + 1, 0)).getUTCDate(); return tambahHari(new Date(Date.UTC(y, m, Math.min(+tgl.slice(8, 10), akhir), 12)).toISOString().slice(0, 10), -1); }

/* ---------- Isi surat ---------- */
/* x: surat dari server, atau rancangan dari formulir dengan bentuk yang sama */
function isiSurat(x) {
  var k = x.kepala || {}, u = spUi(x), bagian = [['Pelanggaran', x.pelanggaran + ', pada ' + tglIndo(x.kejadian, true) + '.\n' + x.uraian]];
  if (x.dasar) bagian.push(['Dasar', x.dasar]);
  if (k.sebelum) bagian.push(['Surat sebelumnya', k.sebelum + ', yang masih berlaku saat surat ini dibuat.']);
  if (x.alasan) bagian.push(['Dasar pemberian tingkat ini', x.alasan]);
  bagian.push(['Yang harus diperbaiki', x.perbaikan]);
  bagian.push(['Masa berlaku', x.tingkat === 'teguran' ? 'Teguran ini menjadi catatan dan pengingat. Teguran tidak dihitung sebagai surat peringatan.'
    : 'Surat ini berlaku ' + (k.bulan ? k.bulan + ' bulan, ' : '') + 'dari ' + tglIndo(x.surat, true) + ' sampai ' + tglIndo(x.berlaku, true) + '. Bila terjadi pelanggaran lagi dalam masa itu, perusahaan dapat ' + (u.lanjut ? 'memberikan ' + u.lanjut + '.' : 'mengambil langkah selanjutnya menurut peraturan perusahaan dan aturan ketenagakerjaan yang berlaku.')]);
  return { judul: u.j, nomor: x.nomor || '(dibuat saat diterbitkan)', pt: k.pt || '', alamat: k.alamat || '', tanggal: tglIndo(x.surat, true), buka: (k.pt || 'Perusahaan') + ' memberikan ' + u.k + ' kepada:',
    untuk: [['Nama', k.nama], ['NIK', k.nik], ['Jabatan', k.jabatan], ['Departemen', k.departemen]].filter(function (b) { return b[1]; }), bagian: bagian, ttd: k.ttd || '', jabatanTtd: k.jabatan_ttd || '', nama: k.nama || '',
    baca: x.diterima ? 'Ditandai sudah dibaca di aplikasi, ' + waktuIndo(x.diterima) : '', catatan: 'Tanda tangan atau tanda baca berarti surat ini sudah diterima dan dibaca, bukan berarti menyetujui isinya.',
    tanggapan: x.tanggapan ? [x.tanggapan, waktuIndo(x.ditanggapi_pada)] : null, cabut: x.keadaan === 'dicabut' ? ['Dicabut ' + waktuIndo(x.dicabut), x.alasan_cabut] : null };
}
function suratHtml(x) {
  var s = isiSurat(x), p = function (t) { return esc(t).replace(/\n/g, '<br>'); };
  return '<article class="surat' + (s.cabut ? ' surat-batal' : '') + '" aria-label="' + esc(s.judul) + '">' + (s.pt ? '<header class="surat-kop"><b>' + esc(s.pt) + '</b>' + (s.alamat ? '<span>' + esc(s.alamat) + '</span>' : '') + '</header>' : '') +
    '<h3>' + esc(s.judul) + '</h3><p class="surat-no">Nomor ' + esc(s.nomor) + '</p><p>' + esc(s.buka) + '</p><dl class="surat-data">' + s.untuk.map(function (b) { return '<dt>' + b[0] + '</dt><dd>' + esc(b[1]) + '</dd>'; }).join('') + '</dl>' +
    s.bagian.map(function (b) { return '<h4>' + esc(b[0]) + '</h4><p>' + p(b[1]) + '</p>'; }).join('') +
    '<p class="surat-tgl">' + esc(s.tanggal) + '</p><div class="surat-ttd"><div><span>Yang memberikan</span><b>' + esc(s.ttd) + '</b>' + (s.jabatanTtd ? '<small>' + esc(s.jabatanTtd) + '</small>' : '') + '</div><div><span>Yang menerima</span><b>' + esc(s.nama) + '</b>' + (s.baca ? '<small>' + esc(s.baca) + '</small>' : '') + '</div></div><p class="surat-kaki">' + esc(s.catatan) + '</p></article>';
}
/* huruf bawaan PDF hanya mengenal huruf Latin: tanda kutip miring dari papan ketik HP diluruskan, emoji dibuang */
function teksPdf(t) { return t.replace(/[\u2018-\u201B\u2032]/g, "'").replace(/[\u201C-\u201F\u2033]/g, '"').replace(/[\u2010-\u2015\u2212\u2022]/g, '-').replace(/\u2026/g, '...').replace(/[\u00A0\u2000-\u200A\u202F]/g, ' ').replace(/[^\n\x20-\x7E\u00A1-\u00FF]/g, ''); }
/* PDF A4 dengan tempat tanda tangan basah, dibuat di perangkat ini */
function unduhSurat(btn, x) { sibuk(btn, muatSkrip('vendor/jspdf.umd.min.js').then(function () { suratPdf(x); })).then(function () { Toast.sukses('Surat diunduh.'); }, function (e) { Toast.galat(pesanGalat(e)); }); }
function suratPdf(x) {
  var s = JSON.parse(JSON.stringify(isiSurat(x)), function (k, v) { return typeof v === 'string' ? teksPdf(v) : v; }), doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4' }), L = 22, R = 188, y = 24, ruang = function (n) { if (y + n > 276) { doc.addPage(); y = 24; } };
  var huruf = function (gaya, besar, warna) { doc.setFont('helvetica', gaya); doc.setFontSize(besar); doc.setTextColor(warna === undefined ? 27 : warna); };
  var tulis = function (t, lebar, kiri) { String(t).split('\n').forEach(function (par) { doc.splitTextToSize(par, lebar || R - L).forEach(function (b) { ruang(5.4); doc.text(b, kiri || L, y); y += 5.4; }); }); };
  doc.setProperties({ title: s.judul + ' ' + s.nomor });
  if (s.pt) { huruf('bold', 15); doc.text(s.pt, 105, y, { align: 'center' }); y += 6; if (s.alamat) { huruf('normal', 9.5, 91); doc.splitTextToSize(s.alamat, R - L).forEach(function (b) { doc.text(b, 105, y, { align: 'center' }); y += 4.6; }); } doc.setDrawColor(27); doc.setLineWidth(.7); doc.line(L, y, R, y); doc.setLineWidth(.2); doc.line(L, y + 1, R, y + 1); y += 13; }
  huruf('bold', 14); doc.text(s.judul.toUpperCase(), 105, y, { align: 'center' }); y += 6.5; huruf('normal', 10.5); doc.text('Nomor: ' + s.nomor, 105, y, { align: 'center' }); y += 10;
  if (s.cabut) { huruf('bold', 10.5); doc.setTextColor(155, 28, 28); tulis(s.cabut[0] + '. ' + s.cabut[1]); y += 3; }
  huruf('normal', 11); tulis(s.buka); y += 1.5;
  s.untuk.forEach(function (b) { var a = doc.splitTextToSize(String(b[1]), R - L - 40); ruang(a.length * 5.4); doc.text(b[0], L + 4, y); doc.text(':', L + 32, y); doc.text(a, L + 36, y); y += a.length * 5.4 + .6; }); y += 4;
  s.bagian.forEach(function (b) { ruang(13); huruf('bold', 11); tulis(b[0]); huruf('normal', 11); tulis(b[1]); y += 3.4; });
  ruang(56); y += 2; doc.text(s.tanggal, L, y); y += 7; doc.text('Yang memberikan,', L, y); doc.text('Yang menerima,', 116, y); y += 25;
  var kol = function (nama, ket, kiri) { huruf('bold', 11); var a = doc.splitTextToSize(nama || ' ', 70), t; doc.text(a, kiri, y); doc.setDrawColor(150); doc.setLineWidth(.2); doc.line(kiri, y + a.length * 5 - 3.4, kiri + 66, y + a.length * 5 - 3.4); huruf('normal', 9, 91); t = doc.splitTextToSize(ket || '', 70); if (ket) doc.text(t, kiri, y + a.length * 5 + .8); return a.length * 5 + (ket ? t.length * 4.2 : 0); };
  y += Math.max(kol(s.ttd, s.jabatanTtd, L), kol(s.nama, s.baca, 116)) + 7;
  huruf('normal', 9, 91); tulis(s.catatan);
  if (s.tanggapan) { y += 5; ruang(18); huruf('bold', 11); tulis('Tanggapan karyawan, ' + s.tanggapan[1]); huruf('normal', 11); tulis(s.tanggapan[0]); }
  var n = doc.getNumberOfPages(), i; for (i = 1; i <= n; i++) { doc.setPage(i); huruf('normal', 8, 120); doc.text((x.terbit ? 'Diterbitkan ' + waktuIndo(x.terbit) + ' lewat Smart Attendance' : 'Rancangan, belum diterbitkan') + (n > 1 ? '. ' + (x.nomor ? 'Nomor ' + x.nomor + ', ' : '') + 'halaman ' + i + ' dari ' + n : '') + '.', L, 288); }
  doc.save((s.judul + ' ' + s.nama + ' ' + (x.surat || '')).replace(/[^\w\- ]+/g, '').trim() + '.pdf');
}
/* pindaian yang sudah ditandatangani tersimpan di dokumen karyawan */
function lihatSalinan(b, s) { sibuk(b, muatSkrip('js/dokumen.js')).then(function () { var lepas; Laci.buka({ judul: 'Salinan bertanda tangan', isi: '<div id="dok-isi" class="dok-isi"></div>', siap: function (api) { lepas = muatIsiDok($('#dok-isi', api.el), s); }, saatTutup: function () { if (lepas) lepas(); } }); }, function (e) { Toast.galat(pesanGalat(e)); }); }
function kotakTanggapan(x, hrd) { return x.tanggapan ? '<section class="sp-tanggapan"><h3>' + ikon('message-square-text', 'ik-k') + (hrd ? 'Tanggapan karyawan' : 'Tanggapan Anda') + '</h3><p>' + esc(x.tanggapan).replace(/\n/g, '<br>') + '</p><small>' + esc(waktuIndo(x.ditanggapi_pada)) + '</small></section>' : ''; }
function kotakCabut(x) { return x.keadaan === 'dicabut' ? '<div class="info-kotak" style="margin-bottom:16px">' + ikon('undo-2') + '<div><b>Surat ini sudah dicabut dan tidak berlaku.</b><p>' + esc(tglIndo(x.dicabut, true)) + '. ' + esc(x.alasan_cabut) + '</p></div></div>' : ''; }

/* ============================================================
   SURAT DARI HRD (karyawan)
   ============================================================ */
Router.daftar('surat', {
  judul: 'Surat dari HRD', kerangka: 'kartu',
  muat: function () { return [['sp.saya', {}]]; },
  render: function (ctx) {
    return ctx.data().then(function (h) {
      if (ctx.basi()) return;
      var d = h[0].daftar, belum = d.filter(function (x) { return x.keadaan !== 'dicabut' && !x.diterima; }), cari = function (id) { return d.filter(function (x) { return x.id === id; })[0]; }, buka = function (x) { bukaSuratku(x, function () { Router.muatUlang(); }); };
      selarasSurat(belum.length, d.length);
      ctx.el.innerHTML = '<div class="hal-sempit"><div class="kepala-hal"><div><h1>Surat dari HRD</h1><p>' + (belum.length ? belum.length + ' surat belum Anda tandai sudah dibaca' : 'Surat teguran dan peringatan untuk Anda') + '</p></div></div>' +
        '<section class="kartu"><div class="daftar">' + (d.length ? d.map(function (x) {
          var baru = belum.indexOf(x) > -1; return '<button type="button" class="baris-klik baris-status" data-aksi="buka" data-id="' + esc(x.id) + '"><span class="avatar ' + (baru ? 'w-jingga' : 'w-abu') + '">' + ikon(baru ? 'mail' : 'mail-open', 'ik-k') + '</span><span class="isi"><b>' + esc(spUi(x).j) + '</b><small>' + tglIndo(x.surat) + ' · ' + esc(x.nomor) + '</small>' + (masaSp(x) ? '<small>' + masaSp(x) + '</small>' : '') + '</span>' + (baru ? '<span class="lencana l-telat">' + ikon('mail') + 'Belum dibaca</span>' : lencanaSp(x)) + '</button>';
        }).join('') : kosong('mail', 'Tidak ada surat', 'Bila HRD menerbitkan surat teguran atau peringatan untuk Anda, suratnya muncul di sini.')) + '</div></section>' +
        '<p class="redup kecil dok-privasi">' + ikon('lock', 'ik-k') + '<span>Surat ini hanya terlihat oleh Anda, atasan Anda, HRD, pemilik perusahaan, dan admin sistem. Rekan kerja tidak bisa melihatnya.</span></p></div>';
      ctx.aksi({ buka: function (b) { buka(cari(b.dataset.id)); } });
      if (ctx.q.buka) ctx.nanti(function () { history.replaceState(null, '', '#/surat'); Router.q = {}; if (belum.length === 1) buka(belum[0]); });
    });
  }
});
function bukaSuratku(x, sesudah) {
  if (!x) return; var berubah = false, aktif = x.keadaan !== 'dicabut';
  if (!x.dibuka) T('sp.buka', { id: x.id }, { tanpaSegar: true }).then(function (r) { x.dibuka = r.dibuka; berubah = true; }, function () { });      // gagal tercatat tidak menghalangi membaca
  Laci.buka({ judul: spUi(x).j, isi: kotakCabut(x) + suratHtml(x) + kotakTanggapan(x) + (x.salinan ? '<button type="button" class="btn btn-garis btn-blok" data-aksi="salinan">' + ikon('file-check') + 'Lihat salinan bertanda tangan</button>' : '') +
    (aktif && !x.tanggapan ? '<div class="sp-ajak"><p>Ada yang ingin Anda jelaskan? Tanggapan Anda disimpan bersama surat ini dan dibaca HRD.</p><button type="button" class="btn btn-garis btn-kecil" data-aksi="tanggapi">' + ikon('message-square-text') + 'Tulis tanggapan</button></div>' : ''),
    kaki: (aktif && !x.diterima ? '<button class="btn btn-garis btn-ikon" data-aksi="unduh" data-sibuk=" " aria-label="Unduh PDF">' + ikon('download') + '</button><button class="btn btn-primer" data-aksi="terima" data-sibuk="Menyimpan…">' + ikon('check') + 'Saya sudah membaca</button>' : '<button class="btn btn-garis" data-aksi="unduh" data-sibuk="Menyiapkan…">' + ikon('download') + 'Unduh PDF</button>'),
    saatTutup: function () { if (berubah) sesudah(); },
    aksi: { unduh: function (b) { unduhSurat(b, x); }, salinan: function (b) { lihatSalinan(b, x.salinan); },
      terima: function (b, e, api) { sibuk(b, T('sp.terima', { id: x.id })).then(function () { berubah = true; api.tutup(); Toast.sukses('Ditandai sudah dibaca. HRD bisa melihatnya.'); }, function (er) { Toast.galat(pesanGalat(er)); }); },
      tanggapi: function (b, e, api) { formTanggapan(x, function () { berubah = true; api.tutup(); }); } } });
}
function formTanggapan(x, sesudah) {
  Modal.buka({ judul: 'Tanggapan Anda', tutupLuar: false, isi: '<form id="f-tg" novalidate><p class="redup" style="margin-bottom:12px">Ceritakan kejadiannya dari sisi Anda. Tanggapan hanya bisa dikirim sekali dan tidak bisa diubah. Mengirimnya juga menandai surat ini sudah dibaca.</p><div class="bidang"><label class="wajib" for="tg-isi">Tanggapan</label><textarea class="textarea" id="tg-isi" name="isi" rows="6" maxlength="1500"></textarea></div></form>',
    kaki: '<button class="btn btn-garis" data-tutup>Batal</button><button class="btn btn-primer" data-aksi="kirim" data-sibuk="Mengirim…">' + ikon('send') + 'Kirim ke HRD</button>',
    aksi: { kirim: function (b, e, api) { var f = $('#f-tg', api.el), d = bacaForm(f); if (d.isi.length < 5) return tampilGalat(f, { message: 'Tuliskan tanggapan Anda.', fields: { isi: 'Wajib diisi.' } }); sibuk(b, T('sp.tanggapi', { id: x.id, isi: d.isi })).then(function (h) { api.tutup(); Toast.sukses(h.pesan); sesudah(); }, function (er) { tampilGalat(f, er); }); } } });
}

/* ============================================================
   SURAT PERINGATAN (HRD dan atasan)
   ============================================================ */
Router.daftar('peringatan', {
  judul: 'Surat peringatan', kerangka: 'tabel', polling: true, tanpaPrefetch: true,
  muat: function () { return [['sp.list', {}]]; },
  render: function (ctx) {
    var st = ctx.st; st.f = st.f || { dept: '', cabang: '', baca: '' };
    return ctx.data().then(function (h) {
      if (ctx.basi()) return;
      // teguran tidak punya masa berlaku: tetap di depan sampai dibaca karyawannya, sesudah itu masuk riwayat
      var d = h[0], tab = ctx.q.tab, di = function (x) { return x.keadaan === 'usulan' ? 'usulan' : x.keadaan === 'berlaku' || (x.keadaan === 'teguran' && !x.diterima) ? 'berlaku' : 'riwayat'; }, isi = { usulan: [], berlaku: [], riwayat: [] }; d.daftar.forEach(function (x) { isi[di(x)].push(x); }); isi.usulan.reverse();
      if (!isi[tab]) { tab = isi.usulan.length && (d.urus || !isi.berlaku.length) ? 'usulan' : 'berlaku'; if (!ctx.q.surat && !ctx.q.baru) { history.replaceState(null, '', '#/peringatan?tab=' + tab); Router.q = ctx.q = { tab: tab }; } }
      var unik = function (k, n) { var m = {}; isi[tab].forEach(function (x) { if (x[k]) m[x[k]] = x[n]; }); return Object.keys(m).map(function (i) { return { id: i, nama: m[i] }; }).sort(function (a, b) { return a.nama < b.nama ? -1 : 1; }); }, belum = isi.berlaku.filter(function (x) { return !x.diterima; }).length;
      var ket = { usulan: [d.urus ? 'Usulan dari atasan' : 'Menunggu keputusan HRD', d.urus ? 'Periksa ceritanya, lalu buat suratnya atau tidak dilanjutkan' : 'HRD memeriksa, lalu menentukan tingkat suratnya'], berlaku: ['Yang masih berlaku', belum ? belum + ' belum dibaca karyawannya' : 'Semua sudah dibaca karyawannya'], riwayat: ['Riwayat', 'Termasuk teguran yang sudah dibaca'] }[tab]; if (tab === 'berlaku' && !isi.berlaku.length) ket[1] = 'Teguran yang belum dibaca juga muncul di sini';
      ctx.el.innerHTML = '<div class="kepala-hal sejajar"><div><h1>Surat peringatan</h1><p>' + (d.usul ? 'Untuk anggota tim Anda' : 'Teguran<span class="lbr"> tertulis</span> dan SP 1 sampai SP 3') + '</p></div>' + (d.urus ? '<button class="btn btn-primer" data-aksi="baru">' + ikon('plus') + 'Buat surat</button>' : d.usul ? '<button class="btn btn-primer" data-aksi="baru">' + ikon('plus') + 'Usulkan</button>' : '') + '</div>' +
        '<div class="tab-garis tab-angka">' + [['usulan', 'Usulan'], ['berlaku', 'Berlaku'], ['riwayat', 'Riwayat']].map(function (t) { var n = isi[t[0]].length; return '<button data-aksi="tab" data-v="' + t[0] + '" class="' + (tab === t[0] ? 'aktif' : '') + '"><span>' + t[1] + '</span>' + (n && t[0] !== 'riwayat' ? ' <span class="lencana ' + (t[0] === 'usulan' ? 'l-telat' : 'l-netral') + '">' + n + '</span>' : '') + '</button>'; }).join('') + '</div>' +
        '<div class="kartu"><div class="kartu-kepala"><div><h2>' + ket[0] + '</h2><div class="redup kecil">' + ket[1] + '</div></div>' + (tab === 'usulan' ? '' : Ekspor.tombol()) + '</div><div id="w-sp"></div></div>';
      var segar = function () { Router.muatUlang(); }, buka = function (id) { bukaSurat(id, d, segar); }, hp = function (x) { return [x.nik, x.departemen].filter(Boolean).map(esc).join(' · '); }, orangKolom = { k: 'orang', label: 'Karyawan', render: function (x) { return selOrang(x.orang, x.nik + (x.departemen ? ' · ' + x.departemen : '') + (x.aktif ? '' : ' · sudah keluar')); } };
      var kosongUi = { usulan: kosong('inbox', 'Tidak ada usulan', d.usul ? 'Usulkan surat bila anggota tim Anda melanggar aturan. HRD yang memutuskan dan menerbitkannya.' : 'Usulan dari atasan karyawan akan muncul di sini.'), berlaku: kosong('file-warning', 'Tidak ada surat yang berlaku', 'Surat peringatan yang masih berlaku akan muncul di sini.'), riwayat: kosong('history', 'Belum ada riwayat', 'Surat yang sudah berakhir atau dicabut tetap tersimpan di sini.') }[tab];
      var banyak = isi[tab].length > 8, tb = Tabel({ data: isi[tab], st: st[tab] = st[tab] || {}, cari: banyak ? function (x) { return [x.orang, x.nik, x.nomor, x.pelanggaran, spUi(x).n].join(' '); } : null, placeholder: 'Cari nama atau nomor surat…', labelBaris: function (x) { return (x.keadaan === 'usulan' ? 'Usulan' : spUi(x).n) + ' ' + x.orang; }, klik: function (x) { buka(x.id); }, kosong: kosongUi,
        saringan: banyak ? { kunci: 'sp', isi: '<select class="select" style="width:auto" data-f="dept" aria-label="Saring departemen">' + opsiSelect(unik('id_departemen', 'departemen'), st.f.dept, 'Semua departemen') + '</select>' + (unik('id_cabang', 'cabang').length > 1 ? '<select class="select" style="width:auto" data-f="cabang" aria-label="Saring cabang">' + opsiSelect(unik('id_cabang', 'cabang'), st.f.cabang, 'Semua cabang') + '</select>' : '') } : null,
        saring: function (x) { return !banyak || ((!st.f.dept || x.id_departemen === st.f.dept) && (!st.f.cabang || x.id_cabang === st.f.cabang)); },
        ringkas: function (x) { return ringkasHp({ orang: x.orang, judul: esc(x.orang), kanan: tab === 'usulan' ? '<span class="redup kecil">' + tglIndo(x.dibuat) + '</span>' : tab === 'berlaku' ? '<span class="lencana ' + (x.keadaan === 'teguran' ? 'l-netral' : 'l-tandai') + '">' + esc(x.keadaan === 'teguran' ? 'Teguran' : x.tingkat === 'akhir' ? 'SP terakhir' : spUi(x).n) + '</span>' : lencanaSp(x), baris: tab === 'usulan' ? ['<b>' + esc(x.pelanggaran) + '</b>', hp(x), 'Diusulkan ' + esc(x.pengusul || '-')] : [(tab === 'riwayat' && x.tingkat ? '<b>' + esc(spUi(x).n) + '</b> · ' : '') + esc(x.pelanggaran), x.nomor ? esc(x.nomor) : hp(x), masaSp(x), x.keadaan === 'ditolak' ? 'HRD: ' + esc(x.catatan) : '', tab === 'berlaku' ? lencanaBaca(x) : ''] }); },
        kolom: tab === 'usulan' ? [orangKolom, { k: 'pelanggaran', label: 'Pelanggaran', render: function (x) { return esc(x.pelanggaran) + '<div class="redup-2 kecil">' + tglIndo(x.kejadian) + '</div>'; } }, { k: 'pengusul', label: 'Diusulkan oleh' }, { k: 'dibuat', label: 'Dikirim', render: function (x) { return esc(waktuIndo(x.dibuat)); } }].concat(d.urus ? [{ k: 'saran', label: 'Tingkat berikutnya' }] : [])
          : [orangKolom, { k: 'tingkat', label: 'Surat', render: function (x) { return x.tingkat ? '<b>' + esc(spUi(x).n) + '</b><div class="redup-2 kecil">' + esc(x.nomor) + '</div>' : '<span class="redup">Usulan</span>'; } }, { k: 'pelanggaran', label: 'Pelanggaran' }, { k: 'berlaku', label: tab === 'berlaku' ? 'Berlaku sampai' : 'Keadaan', nilai: function (x) { return x.berlaku || '9'; }, render: function (x) { return tab === 'berlaku' ? (x.berlaku ? tglIndo(x.berlaku) + (x.sisa <= 30 ? '<div class="redup-2 kecil">' + (x.sisa ? x.sisa + ' hari lagi' : 'Hari terakhir') + '</div>' : '') : '<span class="redup-2">-</span>') : lencanaSp(x) + (x.keadaan === 'berakhir' ? '<div class="redup-2 kecil">' + tglIndo(x.berlaku) + '</div>' : ''); } }, { k: 'diterima', label: 'Dibaca', render: function (x) { return lencanaBaca(x) || '<span class="redup-2">-</span>'; } }] });
      $('#w-sp', ctx.el).appendChild(tb.el); ctx.on('change', '[data-f]', function (el) { st.f[el.dataset.f] = el.value; st[tab].hal = 1; tb.gambar(); });
      ctx.aksi(Object.assign(Ekspor.pasang(function () { return bahanUnduh({ judul: 'Surat peringatan ' + (tab === 'berlaku' ? 'yang berlaku' : 'riwayat'), periode: 'per ' + tglIndo(hariSp()), kolom: [['nik', 'NIK'], ['orang', 'Nama'], ['departemen', 'Departemen'], ['cabang', 'Cabang'], ['t', 'Surat'], ['nomor', 'Nomor'], ['pelanggaran', 'Pelanggaran'], ['surat', 'Tanggal surat'], ['berlaku', 'Berlaku sampai'], ['k', 'Keadaan'], ['b', 'Dibaca karyawan']], baris: tb.tersaring().map(function (x) { var u = bacaanSp(x); return Object.assign({}, x, { t: x.tingkat ? spUi(x).n : 'Usulan', k: (SP_KEADAAN[x.keadaan] || [])[1], b: u ? u[1] : '' }); }) }); }),
        { tab: function (b) { Router.ke('#/peringatan?tab=' + b.dataset.v); }, baru: function () { pilihOrangSp(d, buatSurat); } }));
      var buatSurat = function (idk) { formSurat({ idk: idk, sesudah: function (r) { segar(); if (d.urus && r.nomor) buka(r.id); } }); };
      if (ctx.q.surat || ctx.q.baru) ctx.nanti(function () { var q = ctx.q; history.replaceState(null, '', '#/peringatan?tab=' + tab); Router.q = { tab: tab }; if (q.surat) buka(q.surat); else if (d.urus || d.usul) buatSurat(q.baru); });
    });
  }
});

/* ---------- Rincian satu surat atau usulan ---------- */
function bukaSurat(id, d, sesudah) {
  var x = null, berubah = false, api = null, muat = function () { return T('sp.detail', { id: id }).then(function (r) { x = r; if (!api.ditutup) gambar(); }); }, segar = function () { berubah = true; muat().catch(function (e) { Toast.galat(pesanGalat(e)); }); };
  var gambar = function () {
    var usul = x.keadaan === 'usulan' || x.keadaan === 'ditolak', kaki = '', fakta = [];
    if (x.pengusul) fakta.push(['Diusulkan', esc(x.pengusul) + '<br><span class="redup kecil">' + esc(waktuIndo(x.diusulkan)) + '</span>']);
    if (!usul) { fakta.push(['Diterbitkan', esc(x.penerbit || '-') + '<br><span class="redup kecil">' + esc(waktuIndo(x.terbit)) + '</span>'], ['Dibuka karyawan', x.dibuka ? esc(waktuIndo(x.dibuka)) : 'Belum'], ['Ditandai sudah dibaca', x.diterima ? esc(waktuIndo(x.diterima)) : 'Belum']); if (x.pencabut) fakta.push(['Dicabut', esc(x.pencabut) + '<br><span class="redup kecil">' + esc(waktuIndo(x.dicabut)) + '</span>']); }
    api.isi.innerHTML = kepalaOrang(x.orang, ['NIK ' + esc(x.nik), [x.jabatan, x.departemen].filter(Boolean).map(esc).join(' · ')].filter(Boolean), x.aktif ? '' : lencana('nonaktif', 'Sudah keluar')) + '<div class="sp-tanda">' + lencanaSp(x) + lencanaBaca(x) + '</div>' + kotakCabut(x) +
      (x.keadaan === 'ditolak' ? '<div class="info-kotak" style="margin-bottom:16px">' + ikon('info') + '<div><b>HRD tidak melanjutkan usulan ini.</b><p>' + esc(x.catatan) + '</p></div></div>' : '') +
      (!usul && x.keadaan !== 'dicabut' && !x.diterima && x.bisaUrus && selisihHariSp(x.terbit) >= 3 ? '<div class="peringatan-kotak">' + ikon('mail') + '<div><b>Sudah ' + selisihHariSp(x.terbit) + ' hari belum dibaca.</b><p>Bicarakan langsung, atau unduh PDF-nya dan serahkan cetakannya untuk ditandatangani.</p></div></div>' : '') +
      (usul ? '<dl class="kunci-baris"><dt>Pelanggaran</dt><dd>' + esc(x.pelanggaran) + '</dd><dt>Tanggal kejadian</dt><dd>' + tglIndo(x.kejadian, true) + '</dd></dl><h3 class="sp-sub">Ceritanya</h3><p class="sp-cerita">' + esc(x.uraian).replace(/\n/g, '<br>') + '</p>' : suratHtml(x)) + kotakTanggapan(x, true) +
      (!usul && (x.salinan || x.bisaSalinan) ? '<section class="sp-salinan"><h3 class="sp-sub">Salinan bertanda tangan</h3>' + (x.salinan ? (x.lihatSalinan ? '<button type="button" class="btn btn-garis btn-kecil" data-aksi="salinan">' + ikon('file-check') + 'Lihat salinan</button>' : '<p class="redup kecil">Sudah disimpan HRD.</p>') : '<p class="redup kecil">Foto atau pindai surat yang sudah ditandatangani. Tersimpan di dokumen karyawan.</p>') + (x.bisaSalinan ? ' <label class="btn btn-garis btn-kecil">' + ikon('upload') + '<span>' + (x.salinan ? 'Ganti' : 'Unggah salinan') + '</span><input type="file" class="sr" accept="image/*,application/pdf" data-salin></label>' : '') + '</section>' : '') +
      '<h3 class="sp-sub">Catatan waktu</h3><dl class="kunci-baris">' + fakta.map(function (f) { return '<dt>' + f[0] + '</dt><dd>' + f[1] + '</dd>'; }).join('') + '</dl>' + (!usul && x.keadaan !== 'dicabut' && x.bisaUrus ? '<hr class="pemisah"><button type="button" class="btn btn-bahaya btn-kecil" data-aksi="cabut">' + ikon('undo-2') + 'Cabut surat</button>' : '');
    if (x.keadaan === 'usulan') kaki = x.bisaUrus ? '<button class="btn btn-garis" data-aksi="tolak">Tidak dilanjutkan</button><button class="btn btn-primer" data-aksi="buat">' + ikon('file-warning') + 'Buat suratnya</button>' : x.usulanku ? '<button class="btn btn-garis" data-aksi="tarik">' + ikon('undo-2') + 'Tarik usulan</button>' : '';
    else if (!usul) kaki = '<button class="btn btn-garis" data-aksi="unduh" data-sibuk="Menyiapkan…">' + ikon('download') + 'Unduh PDF</button>';
    var k = $('.l-kaki', api.el); if (!kaki) { if (k) k.remove(); } else { if (!k) { k = document.createElement('div'); k.className = 'l-kaki'; $('.laci-panel', api.el).appendChild(k); } k.innerHTML = kaki; }
    var inp = $('[data-salin]', api.isi); if (inp) inp.onchange = function () { unggahSalinan(inp, x, segar); };
  };
  var selesai = function (r) { berubah = true; api.tutup(); Toast.sukses(r.pesan); }, gagal = function (e) { Toast.galat(pesanGalat(e)); };
  api = Laci.buka({ judul: 'Surat peringatan', isi: '<div class="skel" style="height:56px;border-radius:12px;margin-bottom:16px"></div><div class="skel" style="height:320px;border-radius:12px"></div>', saatTutup: function () { if (berubah) sesudah(); },
    aksi: { unduh: function (b) { unduhSurat(b, x); }, salinan: function (b) { lihatSalinan(b, x.salinan); },
      buat: function () { api.tutup(); formSurat({ idk: x.idk, usulan: x, sesudah: function (r) { sesudah(); bukaSurat(r.id, d, sesudah); } }); },
      tolak: function () { konfirmasi('Tidak melanjutkan usulan ini?', esc(x.pengusul) + ' diberi tahu beserta alasannya. Karyawannya tidak diberi tahu.', { catatan: 'Alasan', catatanWajib: true, label: 'Tidak dilanjutkan' }).then(function (c) { if (c) T('sp.tolak', { id: id, catatan: c }).then(selesai, gagal); }); },
      tarik: function () { konfirmasi('Tarik usulan ini?', 'Usulannya dihapus dan HRD tidak lagi melihatnya.', { label: 'Tarik usulan' }).then(function (y) { if (y) T('sp.tarik', { id: id }).then(selesai, gagal); }); },
      cabut: function () { konfirmasi('Cabut ' + spUi(x).n + ' ini?', 'Surat tidak berlaku lagi dan tidak dihitung untuk tingkat berikutnya, tetapi tetap tersimpan di riwayat. ' + esc(x.orang) + ' membaca alasan yang Anda tulis.', { catatan: 'Alasan pencabutan', catatanWajib: true, bahaya: true, label: 'Cabut surat' }).then(function (c) { if (c) T('sp.cabut', { id: id, alasan: c }).then(selesai, gagal); }); } } });
  muat().catch(function (e) { if (!api.ditutup) api.isi.innerHTML = '<div class="beres">' + ikon('alert-circle') + esc(pesanGalat(e)) + '</div>'; });
}
function selisihHariSp(w) { return Math.round((new Date(hariSp() + 'T12:00:00Z') - new Date(String(w).slice(0, 10) + 'T12:00:00Z')) / 864e5); }
function unggahSalinan(inp, x, sesudah) {
  var b = inp.files[0], lab = inp.closest('label'), t = $('span', lab), semula = t.textContent; if (!b) return; var pulih = function (e) { lab.classList.remove('sibuk'); inp.disabled = false; t.textContent = semula; if (e) Toast.galat(pesanGalat(e)); }; lab.classList.add('sibuk'); inp.disabled = true; t.textContent = 'Mengunggah…';
  muatSkrip('js/dokumen.js').then(function () { return bacaBerkasDok(b); }).then(function (f) { return T('dokumen.unggah', { id_karyawan: x.idk, jenis: 'surat', judul: (spUi(x).n + ' ' + x.nomor).slice(0, 80), berkas: f.url, sp: x.id, ganti: x.salinan ? x.salinan.id : '' }, { batasMs: 150000 }); }).then(function () { Toast.sukses('Salinan disimpan di dokumen karyawan.'); sesudah(); }, pulih);
}

/* ---------- Pilih karyawan ---------- */
function pilihOrangSp(d, lanjut) {
  var a = d.pilihan || [];
  Laci.buka({ judul: d.urus ? 'Surat untuk siapa?' : 'Usulkan untuk siapa?', isi: a.length ? (a.length > 8 ? '<div class="input-ikon" style="margin-bottom:12px">' + ikon('search') + '<input class="input" type="search" id="sp-cari" placeholder="Cari nama atau NIK…" aria-label="Cari nama atau NIK" autocomplete="off"></div>' : '') + '<div class="daftar sp-orang">' + a.map(function (k) { return '<button type="button" class="baris-klik" data-aksi="pilih" data-id="' + esc(k.id) + '" data-n="' + esc((k.nama + ' ' + k.nik).toLowerCase()) + '">' + avatar(k.nama) + '<span class="isi"><b>' + esc(k.nama) + '</b><small>' + [k.nik, k.departemen].filter(Boolean).map(esc).join(' · ') + '</small></span>' + (k.berlaku ? '<span class="lencana l-tandai">' + esc(k.berlaku) + '</span>' : '') + '</button>'; }).join('') + '<p class="redup" id="sp-nihil" hidden>Tidak ada nama yang cocok.</p></div>'
      : kosong('users', 'Belum ada yang bisa dipilih', d.usul ? 'Anda bisa mengusulkan surat untuk karyawan yang atasannya Anda. Minta HRD mengisi kolom Atasan langsung di data karyawan.' : 'Belum ada karyawan aktif dalam cakupan Anda.'),
    siap: function (api) { var c = $('#sp-cari', api.el); if (c) c.oninput = function () { var q = c.value.trim().toLowerCase(), n = 0; $$('.sp-orang button', api.el).forEach(function (b) { b.hidden = q && b.dataset.n.indexOf(q) < 0; if (!b.hidden) n++; }); $('#sp-nihil', api.el).hidden = n > 0; }; },
    aksi: { pilih: function (b, e, api) { api.tutup(); lanjut(b.dataset.id); } } });
}

/* ---------- Formulir surat dan usulan ---------- */
/* saran isi "yang harus diperbaiki"; hanya mengisi kolom yang masih kosong atau masih berisi saran sebelumnya */
var SP_PERBAIKAN = { 'Tidak masuk tanpa keterangan': 'Masuk kerja sesuai jadwal. Bila berhalangan, ajukan izin lewat aplikasi atau kabari atasan sebelum jam kerja dimulai.', 'Sering terlambat': 'Datang sebelum jam masuk. Bila ada halangan, kabari atasan sebelum jam kerja dimulai.', 'Meninggalkan pekerjaan tanpa izin': 'Tetap di tempat kerja selama jam kerja. Minta izin atasan dulu bila harus pergi.', 'Kecurangan absensi': 'Absen sendiri, di tempat dan waktu yang sebenarnya. Jangan mengabsenkan atau meminta diabsenkan orang lain.',
  'Tidak menjalankan tugas atau perintah kerja': 'Kerjakan tugas sesuai petunjuk atasan. Sampaikan kendala sebelum tenggatnya lewat.', 'Melanggar aturan keselamatan kerja': 'Ikuti aturan keselamatan dan pakai alat pelindung selama bekerja.', 'Perilaku tidak pantas di tempat kerja': 'Jaga sikap dan ucapan kepada rekan kerja, atasan, dan pelanggan.', 'Menyalahgunakan aset atau data perusahaan': 'Pakai aset dan data perusahaan hanya untuk pekerjaan, sesuai izin yang diberikan.' };
/* tanda salah hilang begitu kolomnya diisi */
function lepasGalat(el) { if (!el.value) return; el.classList.remove('salah'); var b = el.closest('.bidang'), x = b && $('[data-g]', b); if (x) x.outerHTML = ''; }
var DRAF_SP = {};                                              // isian yang belum dikirim, hanya selama aplikasi terbuka
/* 2026-11-03, 2026-11-12, 2026-12-01 → "3 dan 12 November 2026, 1 Desember 2026" */
function daftarTglSp(a) { var m = [], k = {}; a.forEach(function (t) { var b = t.slice(0, 7); if (!k[b]) { k[b] = []; m.push(b); } k[b].push(+t.slice(8, 10)); }); return m.map(function (b) { var h = k[b]; return (h.length > 1 ? h.slice(0, -1).join(', ') + ' dan ' : '') + h[h.length - 1] + ' ' + bulanIndo(b); }).join(', '); }
function kalimatAbsenSp(ab, jenis) {
  if (jenis === 'alpa') return 'Tidak masuk kerja tanpa keterangan selama ' + ab.alpa.length + ' hari, yaitu tanggal ' + daftarTglSp(ab.alpa) + '.';
  var maks = Math.max.apply(null, ab.telat.map(function (x) { return x[1]; })); return 'Terlambat masuk ' + ab.telat.length + ' kali, yaitu tanggal ' + daftarTglSp(ab.telat.map(function (x) { return x[0]; })) + (ab.telat.length > 1 ? '. Paling lama ' : ', selama ') + maks + ' menit.';
}
/* o: { idk, usulan, sesudah(hasil) }. HRD membuat surat, atasan mengusulkan. */
function formSurat(o) {
  var r = null, f = null, terkirim = false, api = null, kunci = o.idk + (o.usulan ? o.usulan.id : ''), u = o.usulan;
  var hitung = function () {      // tingkat yang disarankan pada tanggal surat yang dipilih
    var tgl = (f && f.surat && f.surat.value) || r.hariIni, atas = null, urut = function (x) { return (r.tingkat.filter(function (t) { return t.id === x.tingkat; })[0] || {}).urut || 0; };
    r.daftar.forEach(function (x) { if ((x.keadaan === 'berlaku' || x.keadaan === 'berakhir') && urut(x) && x.surat <= tgl && x.berlaku >= tgl && (!atas || urut(x) > urut(atas) || (urut(x) === urut(atas) && x.berlaku > atas.berlaku))) atas = x; });
    var n = atas ? urut(atas) : 0; return { dari: atas, urut: Math.min(3, n + 1), id: 'sp' + Math.min(3, n + 1), mentok: n > 2 };
  };
  var perbarui = function (awal) {
    if (!r.urus) return; var s = hitung(), el = f.tingkat, pilih = el.value, T_ = r.tingkat.filter(function (t) { return t.id === pilih; })[0], lompat = T_ && (T_.urut > s.urut || pilih === 'akhir'), tgl = f.surat.value, b = +f.bulan.value;
    $('#sp-info', f).innerHTML = s.mentok ? '<div class="peringatan-kotak">' + ikon('alert-triangle') + '<div><b>' + esc(spUi(s.dari).n) + ' masih berlaku sampai ' + tglIndo(s.dari.berlaku, true) + '.</b><p>Tidak ada tingkat sesudah ini. Langkah berikutnya diputuskan perusahaan di luar aplikasi, menurut peraturan perusahaan dan aturan ketenagakerjaan.</p></div></div>'
      : '<div class="info-kotak" style="margin-bottom:16px">' + ikon('info') + '<span>' + (s.dari ? '<b>' + esc(spUi(s.dari).n) + '</b> masih berlaku sampai ' + tglIndo(s.dari.berlaku, true) + '. Urutan berikutnya <b>' + esc(SP_UI[s.id].n) + '</b>.' : 'Tidak ada surat peringatan yang sedang berlaku. Urutannya mulai dari <b>SP 1</b>, atau teguran bila masih ringan.') + '</span></div>';
    $$('option', el).forEach(function (op) { if (op.value) op.textContent = SP_UI[op.value].n + (op.value === s.id && !s.mentok ? ' (urutan berikutnya)' : ''); });
    $('#sp-lompat', f).hidden = !lompat; $('#sp-masa', f).hidden = !T_ || !T_.urut; if (T_ && T_.urut && tgl) $('#sp-sampai', f).textContent = 'Sampai ' + tglIndo(akhirSp(tgl, b), true) + '.'; if (awal !== true) f.kejadian.max = tgl || r.hariIni;
  };
  var gambar = function () {
    var ab = r.absen, d = DRAF_SP[kunci] || {}, v = function (k, b) { return esc(d[k] !== undefined ? d[k] : b === undefined ? '' : b); }, s = hitung(), maks = Math.max(6, r.bulan), bulan = [], i; for (i = 1; i <= maks; i++) bulan.push(i);
    var opsi = function (a, n) { return a.map(function (x) { return '<option' + (x === n ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join(''); }, pl = d.pelanggaran || (u && u.pelanggaran) || '';
    api.isi.innerHTML = kepalaOrang(r.orang.orang, ['NIK ' + esc(r.orang.nik), [r.orang.jabatan, r.orang.departemen].filter(Boolean).map(esc).join(' · ')].filter(Boolean)) + '<form id="f-sp" novalidate>' + (r.urus ? '<div id="sp-info"></div>' : '<p class="redup" style="margin-bottom:16px">Ceritakan kejadiannya. HRD memeriksa, lalu menentukan surat apa yang diberikan. Karyawannya belum diberi tahu.</p>') +
      (u ? '<p class="redup kecil" style="margin:-4px 0 16px">Diusulkan ' + esc(u.pengusul || '') + '. Ceritanya bisa Anda rapikan, karena ikut tertulis di surat.</p>' : '') +
      (r.urus ? '<div class="bidang"><label class="wajib" for="sp-t">Jenis surat</label><select class="select" id="sp-t" name="tingkat">' + (s.mentok ? '<option value="">Pilih</option>' : '') + r.tingkat.map(function (t) { return '<option value="' + t.id + '"' + ((d.tingkat !== undefined ? d.tingkat : s.mentok ? '' : s.id) === t.id ? ' selected' : '') + '></option>'; }).join('') + '</select></div><div class="bidang" id="sp-lompat" hidden><label class="wajib" for="sp-a">Dasar memberi di luar urutan</label><textarea class="textarea" id="sp-a" name="alasan" rows="2" maxlength="300" placeholder="mis. Pasal 20 peraturan perusahaan: berkelahi di tempat kerja">' + v('alasan') + '</textarea><div class="bantu">Hanya boleh bila peraturan perusahaan atau perjanjian kerja mengaturnya. Ikut tertulis di surat.</div></div>' : '') +
      '<div class="kisi-2"><div class="bidang"><label class="wajib" for="sp-p">Pelanggaran</label><select class="select" id="sp-p" name="pelanggaran"><option value="">Pilih</option>' + opsi(r.pelanggaran, pl) + '</select></div><div class="bidang"><label class="wajib" for="sp-k">Tanggal kejadian</label><input class="input" type="date" id="sp-k" name="kejadian" max="' + r.hariIni + '" value="' + v('kejadian', u && u.kejadian) + '"></div></div>' +
      (ab.alpa.length || ab.telat.length ? '<div class="sp-absen"><p>Catatan absensi 60 hari terakhir. Ketuk untuk memasukkannya ke uraian.</p><div class="baris-chip bungkus">' + (ab.alpa.length ? '<button type="button" class="chip" data-aksi="absen" data-j="alpa">' + ikon('plus', 'ik-k') + ab.alpa.length + ' hari tanpa keterangan</button>' : '') + (ab.telat.length ? '<button type="button" class="chip" data-aksi="absen" data-j="telat">' + ikon('plus', 'ik-k') + ab.telat.length + ' kali terlambat</button>' : '') + '</div></div>' : '') +
      '<div class="bidang"><label class="wajib" for="sp-u">Uraian kejadian</label><textarea class="textarea" id="sp-u" name="uraian" rows="5" maxlength="1500">' + v('uraian', u && u.uraian) + '</textarea><div class="bantu">Apa yang terjadi, kapan, dan apakah sudah pernah diingatkan. ' + (r.urus ? 'Karyawannya membaca tulisan ini.' : 'Tulis yang Anda lihat atau ketahui sendiri.') + '</div></div>' +
      (r.urus ? '<div class="bidang"><label class="wajib" for="sp-b">Yang harus diperbaiki</label><textarea class="textarea" id="sp-b" name="perbaikan" rows="3" maxlength="600">' + v('perbaikan', SP_PERBAIKAN[pl]) + '</textarea></div><div class="bidang"><label for="sp-d">Aturan yang dilanggar</label><input class="input" id="sp-d" name="dasar" maxlength="300" autocomplete="off" value="' + v('dasar') + '" placeholder="mis. Pasal 12 peraturan perusahaan"><div class="bantu">Boleh kosong, tetapi surat lebih kuat bila pasalnya disebut.</div></div>' +
        '<div class="kisi-2"><div class="bidang"><label class="wajib" for="sp-s">Tanggal surat</label><input class="input" type="date" id="sp-s" name="surat" max="' + r.hariIni + '" value="' + v('surat', r.hariIni) + '"></div><div class="bidang" id="sp-masa"><label for="sp-m">Lama berlaku</label><select class="select" id="sp-m" name="bulan">' + bulan.map(function (n) { return '<option value="' + n + '"' + (n === +(d.bulan || r.bulan) ? ' selected' : '') + '>' + n + ' bulan</option>'; }).join('') + '</select><div class="bantu" id="sp-sampai"></div></div></div>' +
        '<div class="kisi-2"><div class="bidang"><label class="wajib" for="sp-n">Ditandatangani oleh</label><input class="input" id="sp-n" name="ttd" maxlength="80" autocomplete="off" value="' + v('ttd', r.ttd.nama) + '"></div><div class="bidang"><label for="sp-j">Jabatannya</label><input class="input" id="sp-j" name="jabatan_ttd" maxlength="80" autocomplete="off" value="' + v('jabatan_ttd', r.ttd.jabatan) + '"></div></div>' +
        '<div class="bidang"><label for="sp-no">Nomor surat</label><input class="input" id="sp-no" name="nomor" maxlength="60" autocomplete="off" value="' + v('nomor') + '" placeholder="Dibuat otomatis"><div class="bantu">Isi hanya bila surat ini sudah punya nomor, misalnya surat lama di kertas.</div></div>' : '') + '</form>';
    f = $('#f-sp', api.isi); f.addEventListener('submit', function (e) { e.preventDefault(); });
    f.pelanggaran.addEventListener('change', function () { var b = f.perbaikan; if (b && (!b.value.trim() || Object.keys(SP_PERBAIKAN).some(function (k) { return SP_PERBAIKAN[k] === b.value.trim(); }))) b.value = SP_PERBAIKAN[f.pelanggaran.value] || ''; });
    f.addEventListener('change', perbarui); f.addEventListener('input', function (e) { lepasGalat(e.target); }); perbarui(true);
    var k = document.createElement('div'); k.className = 'l-kaki'; k.innerHTML = '<button class="btn btn-garis" data-tutup>Batal</button>' + (r.urus ? '<button class="btn btn-primer" data-aksi="lihat">' + ikon('eye') + 'Lihat suratnya</button>' : '<button class="btn btn-primer" data-aksi="usul" data-sibuk="Mengirim…">' + ikon('send') + 'Kirim ke HRD</button>'); $('.laci-panel', api.el).appendChild(k);
  };
  var periksa = function (d) {
    var s = {}; if (!d.pelanggaran) s.pelanggaran = 'Wajib dipilih.'; if (!d.kejadian) s.kejadian = 'Wajib diisi.'; else if (d.kejadian > (d.surat || r.hariIni)) s.kejadian = r.urus ? 'Tidak boleh sesudah tanggal surat.' : 'Belum terjadi.'; if (d.uraian.length < 15) s.uraian = 'Ceritakan kejadiannya, paling sedikit 15 huruf.';
    if (r.urus) { var g = hitung(), T_ = r.tingkat.filter(function (t) { return t.id === d.tingkat; })[0]; if (!T_) s.tingkat = 'Wajib dipilih.'; else if ((T_.urut > g.urut || d.tingkat === 'akhir') && (d.alasan || '').length < 10) s.alasan = 'Tuliskan dasarnya di peraturan perusahaan atau perjanjian kerja.'; if (d.perbaikan.length < 5) s.perbaikan = 'Wajib diisi.'; if (!d.surat) s.surat = 'Wajib diisi.'; else if (d.surat > r.hariIni) s.surat = 'Paling akhir hari ini.'; if (d.ttd.length < 2) s.ttd = 'Wajib diisi.'; }
    if (!Object.keys(s).length) return true; tampilGalat(f, { message: 'Lengkapi isian yang ditandai.', fields: s }); return false;
  };
  var beres = function (h) { terkirim = true; delete DRAF_SP[kunci]; api.tutup(); Toast.sukses(h.pesan); o.sesudah(h); };
  /* pratinjau = konfirmasi: surat yang terbit tidak bisa diubah, jadi dibaca utuh dulu */
  var pratinjau = function (d) {
    var g = hitung(), T_ = r.tingkat.filter(function (t) { return t.id === d.tingkat; })[0], lompat = T_.urut > g.urut || d.tingkat === 'akhir', b = T_.urut ? +d.bulan : 0, p = Object.assign({ id_karyawan: o.idk, id: u ? u.id : '' }, d, { bulan: b, alasan: lompat ? d.alasan : '' });
    Laci.buka({ judul: 'Periksa suratnya', tutupLuar: false, isi: '<div class="info-kotak" style="margin-bottom:16px">' + ikon('info') + '<span>Setelah terbit, surat tidak bisa diubah. ' + esc(r.orang.orang) + ' langsung diberi tahu.</span></div>' + suratHtml({ tingkat: d.tingkat, nomor: d.nomor, pelanggaran: d.pelanggaran, kejadian: d.kejadian, uraian: d.uraian, dasar: d.dasar, perbaikan: d.perbaikan, alasan: p.alasan, surat: d.surat, berlaku: b ? akhirSp(d.surat, b) : '',
        kepala: { pt: (Sesi.boot.setting || {}).NAMA_PERUSAHAAN || '', alamat: r.alamat || '', nama: r.orang.orang, nik: r.orang.nik, jabatan: r.orang.jabatan, departemen: r.orang.departemen, ttd: d.ttd, jabatan_ttd: d.jabatan_ttd, bulan: b, sebelum: g.dari && b ? spUi(g.dari).n + ' nomor ' + g.dari.nomor : '' } }),
      kaki: '<button class="btn btn-garis" data-tutup>Ubah lagi</button><button class="btn btn-primer" data-aksi="terbit" data-sibuk="Menerbitkan…">' + ikon('send') + 'Terbitkan</button>',
      aksi: { terbit: function (tb, e, pr) { sibuk(tb, T('sp.terbit', p)).then(function (h) { pr.tutup(); beres(h); }, function (er) { if (er.fields) { pr.tutup(); tampilGalat(f, er); } else Toast.galat(pesanGalat(er)); }); } } });
  };
  api = Laci.buka({ judul: u ? 'Buat surat dari usulan' : 'Surat peringatan', tutupLuar: false, isi: '<div class="skel" style="height:56px;border-radius:12px;margin-bottom:16px"></div><div class="skel" style="height:280px;border-radius:12px"></div>',
    saatTutup: function () { if (f && !terkirim) DRAF_SP[kunci] = bacaForm(f); },
    aksi: { lihat: function () { var d = bacaForm(f); if (periksa(d)) pratinjau(d); },
      usul: function (b) { var d = bacaForm(f); if (periksa(d)) sibuk(b, T('sp.usul', { id_karyawan: o.idk, pelanggaran: d.pelanggaran, kejadian: d.kejadian, uraian: d.uraian })).then(beres, function (er) { tampilGalat(f, er); }); },
      absen: function (b) {
        var j = b.dataset.j, t = f.uraian, k = kalimatAbsenSp(r.absen, j), a = j === 'alpa' ? r.absen.alpa : r.absen.telat.map(function (x) { return x[0]; }); if (t.value.indexOf(k) < 0) t.value = (t.value.trim() ? t.value.trim() + '\n' : '') + k; b.disabled = true; b.classList.add('aktif');
        if (!f.pelanggaran.value) { f.pelanggaran.value = j === 'alpa' ? 'Tidak masuk tanpa keterangan' : 'Sering terlambat'; f.pelanggaran.dispatchEvent(new Event('change', { bubbles: true })); } if (!f.kejadian.value) f.kejadian.value = a[a.length - 1]; [t, f.pelanggaran, f.kejadian].concat(f.perbaikan || []).forEach(lepasGalat); t.focus();
      } } });
  T('sp.orang', { id_karyawan: o.idk, form: 1 }).then(function (h) {
    r = h; if (api.ditutup) return; if (!h.orang.bisa) { api.isi.innerHTML = kosong('user-x', 'Tidak bisa diberi surat', h.orang.aktif ? 'Owner dan Super Admin tidak diberi surat lewat aplikasi.' : 'Karyawan ini sudah tidak aktif.'); return; } if (!h.urus && !h.usul) { api.isi.innerHTML = kosong('lock', 'Hanya bisa melihat', 'Surat untuk karyawan ini dibuat oleh HRD.'); return; }
    gambar();
  }, function (e) { if (!api.ditutup) api.isi.innerHTML = '<div class="beres">' + ikon('alert-circle') + esc(pesanGalat(e)) + '</div>'; });
}
