/* ============================================================
   DOKUMEN KARYAWAN & KONTAK DARURAT (dimuat malas, butuh server 1.12.0)
   Karyawan : Dokumen (unggah, lihat, kontak darurat)
   HRD      : Dokumen Karyawan (memakai js/admin.js, dimuat lebih dulu oleh Router)
   Isi berkas selalu diminta langsung ke server lewat T(), tidak pernah disimpan di HP atau peramban.
   ============================================================ */
'use strict';
window.HalDokumen = true;

var DOK_UI = { sah: ['l-valid', 'Diterima', 'check'], menunggu: ['l-telat', 'Menunggu HRD', 'hourglass'], ulang: ['l-tandai', 'Unggah ulang', 'rotate-ccw'], habis: ['l-tolak', 'Habis berlaku', 'calendar-x'], '': ['l-netral', 'Belum ada', 'circle'] };
var DOK_UI_HRD = { menunggu: 'Perlu diperiksa', ulang: 'Diminta ulang' };
var DOK_IKON = { ktp: 'id-card', sim: 'id-card', kk: 'users', bpjs_kes: 'shield-check', bpjs_tk: 'shield-check', rekening: 'wallet', ijazah: 'scroll-text', sertifikat: 'badge-check', kontak: 'phone' };
var DOK_BERKAS_MAKS = 2900000;                                 // sedikit di bawah batas server (3 MB)
function keadaanDok(x) { return x.status === 'sah' && x.sisa !== null && x.sisa < 0 ? 'habis' : x.status; }
function lencanaDok(s, hrd) { var u = DOK_UI[s] || DOK_UI['']; return '<span class="lencana ' + u[0] + '">' + ikon(u[2]) + ((hrd && DOK_UI_HRD[s]) || u[1]) + '</span>'; }
function berlakuTeks(x) { return !x.berlaku ? '' : 'Berlaku sampai ' + tglIndo(x.berlaku) + (x.sisa < 0 ? ', lewat ' + (-x.sisa) + ' hari' : x.sisa === 0 ? ', habis hari ini' : x.sisa <= 60 ? ', ' + x.sisa + ' hari lagi' : ''); }
function ikonDok(jenis) { return DOK_IKON[jenis] || 'file-text'; }
/* satu baris dokumen di daftar, dipakai karyawan dan HRD */
function barisDok(x, hrd) {
  return '<button type="button" class="baris-klik baris-status" data-aksi="dok" data-id="' + esc(x.id) + '"><span class="avatar w-abu">' + ikon(ikonDok(x.jenis), 'ik-k') + '</span><span class="isi"><b>' + esc(x.nama) + '</b><small>' + (berlakuTeks(x) || 'Diunggah ' + tglIndo(x.diunggah)) + (x.mengganti ? '. Pengganti yang lama' : '') + '</small>' + '</span>' + lencanaDok(keadaanDok(x), hrd) + '</button>';
}

/* ---------- Isi berkas ---------- */
/* Foto tampil di tempat dan bisa diperbesar. PDF dibuka lewat tautan, supaya tidak ditahan pemblokir jendela di HP. */
function muatIsiDok(el, x) {
  var tautan = null, lepas = function () { if (tautan) URL.revokeObjectURL(tautan); tautan = null; };
  el.innerHTML = '<div class="skel" style="height:220px;border-radius:12px" role="status" aria-label="Membuka dokumen"></div>';
  T('dokumen.berkas', { id: x.id }).then(function (d) {
    var pdf = /^data:application\/pdf/.test(d.url), ext = (d.url.match(/^data:\w+\/([\w]+)/) || ['', 'jpg'])[1].replace('jpeg', 'jpg');
    return fetch(d.url).then(function (r) { return r.blob(); }).then(function (b) {
      if (!document.contains(el)) return; tautan = URL.createObjectURL(b); var simpan = '<a class="btn btn-garis btn-kecil" href="' + tautan + '" download="' + esc(d.nama.replace(/[\\/:*?"<>|]+/g, ' ')) + '.' + ext + '">' + ikon('download') + 'Simpan</a>';
      el.innerHTML = pdf ? '<div class="dok-pdf">' + ikon('file-text') + '<div><b>Dokumen PDF</b><div class="grup-btn"><a class="btn btn-primer btn-kecil" href="' + tautan + '" target="_blank" rel="noopener">' + ikon('external-link') + 'Buka PDF</a>' + simpan + '</div></div></div>'
        : '<div class="dok-bingkai"><img src="' + d.url + '" alt="' + esc(d.nama) + '"></div><div class="grup-btn dok-alat"><button type="button" class="btn btn-garis btn-kecil" data-perbesar aria-pressed="false">' + ikon('scan') + '<span>Perbesar</span></button>' + simpan + '</div>';
      var p = $('[data-perbesar]', el); if (p) p.onclick = function () { var b = $('.dok-bingkai', el), on = b.classList.toggle('besar'); p.setAttribute('aria-pressed', on); $('span', p).textContent = on ? 'Perkecil' : 'Perbesar'; if (on) b.scrollLeft = (b.scrollWidth - b.clientWidth) / 2; };
    });
  }).catch(function (e) { if (document.contains(el)) { el.innerHTML = '<div class="peringatan-kotak" style="margin:0">' + ikon('image-off') + '<div>' + esc(pesanGalat(e)) + ' <button type="button" class="tautan-tombol">Coba lagi</button></div></div>'; $('button', el).onclick = function () { muatIsiDok(el, x); }; } });
  return lepas;
}
/* Foto dokumen dikecilkan seperlunya: sisi terpanjang 1800 px supaya tulisan kecil di kartu tetap terbaca. PDF dikirim apa adanya. */
function bacaBerkasDok(f) {
  if (!f) return Promise.resolve(null);
  if (f.type === 'application/pdf' || /\.pdf$/i.test(f.name)) {
    if (f.size > DOK_BERKAS_MAKS) return Promise.reject(new Error('PDF ini ' + angka(f.size / 1e6) + ' MB. Paling besar 3 MB. Kecilkan dulu, atau foto dokumennya.'));
    return new Promise(function (ok, gagal) { var r = new FileReader(); r.onload = function () { ok({ url: String(r.result).replace(/^data:[^;,]*/, 'data:application/pdf'), nama: f.name }); }; r.onerror = function () { gagal(new Error('Berkas ini tidak bisa dibaca. Coba pilih lagi.')); }; r.readAsDataURL(f); });
  }
  return new Promise(function (ok, gagal) {
    var u = URL.createObjectURL(f), g = new Image();
    g.onload = function () {
      var skala = Math.min(1, 1800 / Math.max(g.width, g.height)), c = document.createElement('canvas'), mutu = .84, hasil; c.width = Math.round(g.width * skala); c.height = Math.round(g.height * skala); URL.revokeObjectURL(u);
      if (Math.max(g.width, g.height) < 500) return gagal(new Error('Foto ini terlalu kecil, jadi tulisannya tidak terbaca. Ambil foto langsung dari kamera.'));
      var k = c.getContext('2d'); k.fillStyle = '#fff'; k.fillRect(0, 0, c.width, c.height); k.drawImage(g, 0, 0, c.width, c.height);
      do { hasil = c.toDataURL('image/jpeg', mutu); mutu -= .14; } while (hasil.length * .75 > DOK_BERKAS_MAKS && mutu > .3); ok({ url: hasil, nama: f.name });
    };
    g.onerror = function () { URL.revokeObjectURL(u); gagal(new Error('Foto ini tidak bisa dibaca. Pilih foto JPG atau PNG, atau PDF.')); }; g.src = u;
  });
}

/* ---------- Formulir unggah ---------- */
/* o: { r: data dokumen, jenis, ganti: dokumen yang diganti, orang: karyawan yang diuruskan HRD, sesudah } */
function formDokumen(o) {
  var r = o.r, hrd = !!o.orang, isi = '', J = function (id) { return r.jenis.filter(function (x) { return x.id === id; })[0]; }, pilih = r.jenis.filter(function (x) { return hrd || !x.hrd; }), g = o.ganti, jenis = g ? g.jenis : o.jenis || '', kini = hariIniDok();
  var bidang = function () {
    var j = J($('[name=jenis]', f).value), w = $('#dok-lanjut', f), s = j && (j.tanya || '').split(', mis. '), lb, contoh, lama = j && !j.banyak && r.daftar.filter(function (x) { return x.jenis === j.id && x.status === 'sah'; })[0]; w.hidden = !j; if (!j) return;
    lb = s.length > 1 ? s[0] : /^Mis\. /.test(j.tanya || '') ? 'Nama dokumen' : j.tanya; contoh = s.length > 1 ? 'mis. ' + s[1] : /^Mis\. /.test(j.tanya || '') ? j.tanya.toLowerCase().replace('sk ', 'SK ') : '';
    $('#dok-rinci', f).innerHTML = (lb ? '<div class="bidang"><label for="dok-judul" class="' + (j.judul ? 'wajib' : '') + '">' + esc(lb) + '</label><input class="input" id="dok-judul" name="judul" maxlength="80" autocomplete="off" value="' + esc(g ? g.judul : '') + '" placeholder="' + esc(contoh) + '"></div>' : '') +
      (j.habis ? '<div class="bidang"><label for="dok-berlaku">Berlaku sampai</label><input class="input" type="date" id="dok-berlaku" name="berlaku"' + (hrd ? '' : ' min="' + kini + '"') + '><div class="bantu">Kosongkan bila tidak ada masa berlakunya. Bila diisi, ' + (hrd ? 'karyawan' : 'Anda') + ' diingatkan sebelum tanggal ini.</div></div>' : '') +
      (lama || (g && g.status === 'sah') ? '<div class="info-kotak" style="margin-bottom:16px">' + ikon('info') + '<span>' + (hrd ? 'Dokumen yang sekarang akan diganti.' : 'Dokumen yang sekarang tetap dipakai sampai HRD memeriksa yang baru.') + '</span></div>' : '');
  }, f;
  Laci.buka({ judul: g ? 'Ganti ' + g.nama : hrd ? 'Unggah untuk ' + o.orang.nama : 'Unggah dokumen', isi: '<form id="f-dok" novalidate>' +
    (g && g.status === 'ulang' && g.catatan ? '<div class="peringatan-kotak">' + ikon('rotate-ccw') + '<div><b>Catatan HRD</b><p>' + esc(g.catatan) + '</p></div></div>' : '') +
    (g ? '<input type="hidden" name="jenis" value="' + esc(g.jenis) + '">' : '<div class="bidang"><label class="wajib" for="dok-jenis">Jenis dokumen</label><select class="select" id="dok-jenis" name="jenis"><option value="">Pilih jenis</option>' + pilih.map(function (x) { return '<option value="' + x.id + '"' + (x.id === jenis ? ' selected' : '') + '>' + esc(x.n) + '</option>'; }).join('') + '</select></div>') +
    '<div id="dok-lanjut" hidden><div id="dok-rinci"></div><div class="bidang"><label class="wajib" for="dok-berkas">Foto atau PDF</label><label class="dropzone" data-berkas>' + ikon('camera') + ' <span>Foto dokumennya, atau pilih berkas</span><input type="file" id="dok-berkas" name="berkas" class="sr" accept="image/*,application/pdf"></label><div class="bantu">Pastikan keempat sudutnya terlihat dan tulisannya terbaca. PDF paling besar 3 MB.</div></div></div></form>',
    kaki: '<button class="btn btn-garis" data-tutup>Batal</button><button class="btn btn-primer" data-aksi="kirim" data-sibuk="Mengunggah…">' + ikon('upload') + 'Unggah</button>',
    siap: function (api) {
      f = $('#f-dok', api.el); var inp = $('#dok-berkas', f), z = $('.dropzone', f), label = function (t) { $('span', z).textContent = t; }; bidang(); if (!g) $('[name=jenis]', f).addEventListener('change', bidang);
      inp.onchange = function () {
        var b = inp.files[0]; if (!b) return; label('Menyiapkan…');
        bacaBerkasDok(b).then(function (x) {
          isi = x.url; var lama = $('img', z); if (lama) lama.remove(); if (/^data:image/.test(x.url)) { var gb = new Image(); gb.src = x.url; gb.alt = 'Foto yang dipilih'; z.insertBefore(gb, z.firstChild); label('Ganti foto'); } else label('✓ ' + x.nama); z.classList.add('terisi');
        }, function (e) { isi = ''; var lama = $('img', z); if (lama) lama.remove(); z.classList.remove('terisi'); label('Foto dokumennya, atau pilih berkas'); Toast.galat(pesanGalat(e)); });
      };
    },
    aksi: { kirim: function (b, e, api) {
      var d = bacaForm(f), j = J(d.jenis), s = {}; if (!j) s.jenis = 'Wajib dipilih.'; else { if (j.judul && (d.judul || '').length < 3) s.judul = 'Wajib diisi.'; if (!hrd && d.berlaku && d.berlaku < kini) s.berlaku = 'Sudah lewat. Unggah yang masih berlaku.'; if (!isi) s.berkas = 'Pilih foto atau PDF.'; }
      if (Object.keys(s).length) return tampilGalat(f, { message: 'Lengkapi isian yang ditandai.', fields: s });
      var kirim = { jenis: d.jenis, judul: d.judul || '', berlaku: d.berlaku || '', berkas: isi, ganti: g ? g.id : '' }; if (hrd) kirim.id_karyawan = o.orang.id;
      sibuk(b, T('dokumen.unggah', kirim, { batasMs: 150000 })).then(function (h) { api.tutup(); Toast.sukses(h.pesan); o.sesudah(h); }, function (er) { tampilGalat(f, er); });
    } } });
}
function hariIniDok() { return tglLokal(Jam.sekarang(), Jam.zona); }

/* ---------- Kontak darurat ---------- */
/* o: { kontak, hubungan, maks, orang: karyawan yang diuruskan HRD, sesudah(kontak) } */
function formKontak(o) {
  var hrd = !!o.orang, isi = o.kontak.length ? o.kontak.map(function (x) { return Object.assign({}, x); }) : [{}], maks = o.maks || 3, pilihHp = !!(navigator.contacts && navigator.contacts.select && window.ContactsManager);
  var kosongBaris = function (x) { return !(x.nama || x.no_hp || x.hubungan || x.catatan); }, baca = function () { var d = bacaForm(f); isi = isi.map(function (x, i) { return { nama: d['nama_' + i], hubungan: d['hubungan_' + i], no_hp: d['no_hp_' + i], catatan: d['catatan_' + i] }; }); }, f;
  var gambar = function () {
    f.innerHTML = '<p class="redup" style="margin-bottom:16px">' + (hrd ? 'Orang yang dihubungi bila terjadi sesuatu pada ' + esc(o.orang.nama) + ' saat bekerja.' : 'Orang yang dihubungi perusahaan bila terjadi sesuatu pada Anda saat bekerja. Beri tahu orangnya bahwa nomornya Anda cantumkan.') + '</p>' + isi.map(function (x, i) {
      return '<fieldset class="kontak-isi"><legend class="baris-antara"><b>Kontak ' + (i + 1) + '</b>' + (isi.length > 1 || o.kontak.length ? '<button type="button" class="btn btn-hantu btn-kecil" data-hapus="' + i + '" aria-label="Hapus kontak ' + (i + 1) + '">' + ikon('trash-2') + 'Hapus</button>' : '') + '</legend>' +
        (pilihHp ? '<button type="button" class="btn btn-garis btn-blok" style="margin-bottom:14px" data-hp="' + i + '">' + ikon('contact') + 'Pilih dari kontak HP</button>' : '') +
        '<div class="bidang"><label class="wajib" for="kd-n' + i + '">Nama</label><input class="input" id="kd-n' + i + '" name="nama_' + i + '" maxlength="80" autocomplete="off" value="' + esc(x.nama || '') + '"></div><div class="kisi-2"><div class="bidang"><label class="wajib" for="kd-h' + i + '">Hubungan</label><select class="select" id="kd-h' + i + '" name="hubungan_' + i + '"><option value="">Pilih</option>' + o.hubungan.map(function (h) { return '<option' + (h === x.hubungan ? ' selected' : '') + '>' + esc(h) + '</option>'; }).join('') + '</select></div>' +
        '<div class="bidang"><label class="wajib" for="kd-t' + i + '">Nomor telepon</label><input class="input" type="tel" id="kd-t' + i + '" name="no_hp_' + i + '" maxlength="24" autocomplete="off" value="' + esc(x.no_hp || '') + '" placeholder="0812…"></div></div>' +
        '<div class="bidang"><label for="kd-c' + i + '">Catatan (opsional)</label><input class="input" id="kd-c' + i + '" name="catatan_' + i + '" maxlength="120" autocomplete="off" value="' + esc(x.catatan || '') + '" placeholder="mis. lebih mudah dihubungi sore hari"></div></fieldset>';
    }).join('') + (isi.length < maks ? '<button type="button" class="btn btn-garis btn-blok" data-tambah>' + ikon('plus') + (isi.length ? 'Tambah kontak lain' : 'Tambah kontak') + '</button>' : '');
  };
  Laci.buka({ judul: hrd ? 'Kontak darurat ' + o.orang.nama : 'Kontak darurat', isi: '<form id="f-kd" novalidate></form>', kaki: '<button class="btn btn-garis" data-tutup>Batal</button><button class="btn btn-primer" data-aksi="simpan" data-sibuk="Menyimpan…">' + ikon('check') + 'Simpan</button>',
    siap: function (api) {
      f = $('#f-kd', api.el); gambar(); f.addEventListener('submit', function (e) { e.preventDefault(); });
      f.addEventListener('click', function (e) {
        var h = e.target.closest('[data-hapus]'), t = e.target.closest('[data-tambah]'), p = e.target.closest('[data-hp]');
        if (h) { baca(); isi.splice(+h.dataset.hapus, 1); gambar(); var b = $('[data-tambah]', f); if (b) b.focus(); } if (t) { baca(); isi.push({}); gambar(); $('#kd-n' + (isi.length - 1), f).focus(); }
        if (p) navigator.contacts.select(['name', 'tel'], { multiple: false }).then(function (a) { var c = a && a[0], i = +p.dataset.hp; if (!c) return; baca(); isi[i].nama = String((c.name || [])[0] || isi[i].nama || '').slice(0, 80); isi[i].no_hp = String((c.tel || [])[0] || isi[i].no_hp || '').slice(0, 24); gambar(); $('#kd-h' + i, f).focus(); }).catch(function () { Toast.info('Kontak HP tidak bisa dibuka. Ketik namanya di sini.'); });
      });
    },
    aksi: { simpan: function (b, e, api) {
      baca(); var s = {}, kirim = [], asal = []; isi.forEach(function (x, i) { if (kosongBaris(x)) return; kirim.push(x); asal.push(i); if ((x.nama || '').length < 2) s['nama_' + i] = 'Wajib diisi.'; if (!x.hubungan) s['hubungan_' + i] = 'Wajib dipilih.'; if (String(x.no_hp || '').replace(/\D/g, '').length < 6) s['no_hp_' + i] = 'Nomor tidak valid.'; });
      if (!kirim.length && !o.kontak.length && isi.length) s['nama_0'] = 'Wajib diisi.'; if (!kirim.length && !o.kontak.length && !isi.length) return Toast.peringatan('Belum ada kontak yang diisi.'); if (Object.keys(s).length) return tampilGalat(f, { message: 'Lengkapi isian yang ditandai.', fields: s });
      var simpan = function () { var p = { daftar: kirim }; if (hrd) p.id_karyawan = o.orang.id; sibuk(b, T('kontak.simpan', p)).then(function (h) { api.tutup(); Toast.sukses(h.pesan); o.sesudah(h.kontak); }, function (er) { var g = {}; if (er.fields) Object.keys(er.fields).forEach(function (k) { var m = k.match(/^(\w+)_(\d+)$/); g[m ? m[1] + '_' + asal[+m[2]] : k] = er.fields[k]; }); tampilGalat(f, er.fields ? { message: er.message, fields: g } : er); }); };
      if (kirim.length) return simpan(); konfirmasi('Hapus semua kontak darurat?', 'Perusahaan tidak akan tahu siapa yang harus dihubungi bila terjadi sesuatu.', { bahaya: true, label: 'Hapus' }).then(function (y) { if (y) simpan(); });
    } } });
}

/* ============================================================
   DOKUMEN SAYA (karyawan)
   ============================================================ */
Router.daftar('dokumen', {
  judul: 'Dokumen', kerangka: 'kartu',
  muat: function () { return [['dokumen.saya', {}]]; },
  render: function (ctx) {
    return ctx.data().then(function (h) {
      if (ctx.basi()) return;
      var r = h[0], segar = function () { Router.muatUlang(); }, cari = function (id) { return r.daftar.filter(function (x) { return x.id === id; })[0]; }, ulang = function (jenis) { return r.daftar.filter(function (x) { return x.jenis === jenis && (x.status === 'ulang' || keadaanDok(x) === 'habis'); }).sort(function (a) { return a.status === 'ulang' ? -1 : 1; })[0]; };
      selarasDokumen(r.daftar.filter(function (x) { return x.status === 'ulang'; }).length);
      // jenis wajib yang diminta ulang sudah disebut di daftar "perlu dilengkapi"; yang tidak wajib ikut ditambahkan di sini
      var perlu = r.kurang.map(function (x) { var d = x.keadaan && ulang(x.id); return { id: x.id, n: d ? d.nama : x.n, hrd: x.hrd, ket: x.hrd ? 'Diunggah oleh HRD' : x.keadaan === 'ulang' ? (d && d.catatan) || 'HRD meminta diunggah ulang' : x.keadaan === 'habis' ? 'Masa berlakunya sudah habis. Unggah yang baru' : x.id === 'kontak' ? 'Siapa yang dihubungi bila terjadi sesuatu pada Anda' : 'Belum ada', dok: d ? d.id : '', s: x.keadaan }; })
        .concat(r.daftar.filter(function (x) { return x.status === 'ulang' && !r.kurang.some(function (k) { return k.id === x.jenis; }); }).map(function (x) { return { id: x.jenis, n: x.nama, ket: x.catatan || 'HRD meminta diunggah ulang', dok: x.id, s: 'ulang' }; }));
      ctx.el.innerHTML = '<div class="hal-sempit"><div class="kepala-hal sejajar"><div><h1>Dokumen</h1><p>Berkas kepegawaian<span class="lbr"> dan kontak darurat Anda</span></p></div><button class="btn btn-primer" data-aksi="unggah">' + ikon('upload') + 'Unggah</button></div>' +
        (perlu.length ? '<section class="kartu dok-perlu"><div class="kartu-kepala"><h2>Perlu dilengkapi</h2><span class="lencana l-telat">' + perlu.length + '</span></div><div class="daftar">' + perlu.map(function (x) {
          var dalam = '<span class="avatar ' + (x.s === 'ulang' || x.s === 'habis' ? 'w-jingga' : 'w-biru') + '">' + ikon(x.s === 'ulang' ? 'rotate-ccw' : ikonDok(x.id), 'ik-k') + '</span><span class="isi"><b>' + esc(x.n) + '</b><small>' + esc(x.ket) + '</small></span>';
          return x.hrd ? '<div>' + dalam + '</div>' : '<button type="button" class="baris-klik" data-aksi="lengkapi" data-j="' + esc(x.id) + '" data-id="' + esc(x.dok) + '">' + dalam + ikon('chevron-right', 'ik-k') + '</button>'; }).join('') + '</div></section>' : '') +
        '<section class="kartu" style="margin-top:16px"><div class="kartu-kepala"><h2>Dokumen saya</h2></div><div class="daftar">' + (r.daftar.length ? r.daftar.map(function (x) { return barisDok(x); }).join('') : kosong('folder-lock', 'Belum ada dokumen', 'Unggah KTP, ijazah, atau surat lain yang diminta HRD. Cukup sekali, lalu tersimpan di sini.', '<button class="btn btn-primer" data-aksi="unggah">' + ikon('upload') + 'Unggah dokumen</button>')) + '</div></section>' +
        '<section class="kartu" style="margin-top:16px"><div class="kartu-kepala"><h2>Kontak darurat</h2>' + (r.kontak.length ? '<button class="btn btn-garis btn-kecil" data-aksi="kontak">' + ikon('pencil') + 'Ubah</button>' : '') + '</div>' +
        (r.kontak.length ? '<div class="daftar">' + daftarKontak(r.kontak) + '</div>' : '<div class="kartu-isi"><p class="redup" style="margin-bottom:12px">Belum diisi. Perusahaan perlu tahu siapa yang dihubungi bila terjadi sesuatu pada Anda saat bekerja.</p><button class="btn btn-garis" data-aksi="kontak">' + ikon('phone') + 'Isi kontak darurat</button></div>') + '</section>' +
        '<p class="redup kecil dok-privasi">' + ikon('lock', 'ik-k') + '<span>Isi dokumen hanya bisa dibuka oleh Anda, HRD, pemilik perusahaan, dan admin sistem. Kontak darurat juga terlihat oleh atasan Anda. Setiap kali orang lain membuka dokumen Anda lewat aplikasi ini, waktunya dicatat.</span></p></div>';
      var unggah = function (jenis, g) { formDokumen({ r: r, jenis: jenis, ganti: g, sesudah: segar }); }, kontak = function () { formKontak({ kontak: r.kontak, hubungan: r.hubungan, maks: r.maksKontak, sesudah: segar }); };
      ctx.aksi({ unggah: function () { unggah(''); }, kontak: kontak, lengkapi: function (b) { if (b.dataset.j === 'kontak') return kontak(); unggah(b.dataset.j, b.dataset.id ? cari(b.dataset.id) : null); }, dok: function (b) { detailDok(cari(b.dataset.id), { r: r, sesudah: segar }); } });
      if (ctx.q.isi) ctx.nanti(function () { var x = ctx.q.isi; history.replaceState(null, '', '#/dokumen'); Router.q = {}; if (x === 'kontak') kontak(); });
    });
  }
});

/* ---------- Rincian satu dokumen ---------- */
/* o: { r, orang, urus, sesudah }. Tanpa orang = milik sendiri. */
function detailDok(x, o) {
  if (!x) return; var hrd = !!o.orang, s = keadaanDok(x), lepas = null, j = o.r.jenis.filter(function (y) { return y.id === x.jenis; })[0] || {}, bolehGanti = hrd ? o.urus : !j.hrd, bolehHapus = hrd ? o.urus : x.status !== 'sah';
  Laci.buka({ judul: x.nama, isi: '<div style="margin-bottom:14px">' + lencanaDok(s, hrd) + '</div>' + (x.catatan ? '<div class="peringatan-kotak">' + ikon('rotate-ccw') + '<div><b>' + (hrd ? 'Diminta diunggah ulang' : 'Diminta diunggah ulang oleh HRD') + '</b><p>' + esc(x.catatan) + '</p></div></div>' : '') +
    '<div id="dok-isi" class="dok-isi"><button type="button" class="btn btn-garis btn-blok" data-aksi="lihat">' + ikon('eye') + 'Lihat dokumen</button></div>' +
    '<dl class="kunci-baris">' + (x.berlaku ? '<dt>Berlaku sampai</dt><dd>' + tglIndo(x.berlaku, true) + (x.sisa < 0 ? '<br><span class="teks-bahaya kecil">Lewat ' + (-x.sisa) + ' hari</span>' : x.sisa <= 60 ? '<br><span class="redup kecil">' + (x.sisa ? x.sisa + ' hari lagi' : 'Habis hari ini') + '</span>' : '') + '</dd>' : '') +
    '<dt>Diunggah</dt><dd>' + esc(waktuIndo(x.diunggah)) + (x.oleh ? '<br><span class="redup kecil">oleh ' + esc(x.oleh) + '</span>' : '') + '</dd>' + (x.pemeriksa && x.pemeriksa !== x.oleh ? '<dt>Diperiksa</dt><dd>' + esc(waktuIndo(x.diperiksa)) + '<br><span class="redup kecil">oleh ' + esc(x.pemeriksa) + '</span></dd>' : '') + '</dl>' +
    (bolehHapus || (hrd && o.urus && x.status === 'sah') ? '<hr class="pemisah"><div class="grup-btn">' + (hrd && o.urus && (j.habis || j.tanya) ? '<button type="button" class="btn btn-garis btn-kecil" data-aksi="ubah">' + ikon('pencil') + 'Ubah keterangan</button>' : '') + (hrd && o.urus && x.status === 'sah' && !j.hrd ? '<button type="button" class="btn btn-garis btn-kecil" data-aksi="ulang">' + ikon('rotate-ccw') + 'Minta unggah ulang</button>' : '') + (bolehHapus ? '<button type="button" class="btn btn-bahaya btn-kecil" data-aksi="hapus">' + ikon('trash-2') + 'Hapus</button>' : '') + '</div>' : ''),
    kaki: hrd && o.urus && x.status === 'menunggu' ? '<button class="btn btn-garis" data-aksi="ulang">' + ikon('rotate-ccw') + 'Minta ulang</button><button class="btn btn-sukses" data-aksi="terima" data-sibuk="Menyimpan…">' + ikon('check') + 'Terima</button>' : bolehGanti ? '<button class="btn ' + (x.status === 'ulang' || s === 'habis' ? 'btn-primer' : 'btn-garis') + '" data-aksi="ganti">' + ikon('upload') + (x.status === 'ulang' ? 'Unggah ulang' : 'Unggah yang baru') + '</button>' : '',
    saatTutup: function () { if (lepas) lepas(); },
    aksi: {
      lihat: function (b, e, api) { lepas = muatIsiDok($('#dok-isi', api.el), x); },
      ganti: function (b, e, api) { api.tutup(); formDokumen({ r: o.r, ganti: x, orang: o.orang, sesudah: o.sesudah }); },
      hapus: function (b, e, api) { konfirmasi('Hapus ' + esc(x.nama) + '?', hrd ? 'Dokumen milik ' + esc(o.orang.nama) + ' ini dihapus dari daftar, dan berkasnya dipindahkan ke Sampah Google Drive.' : 'Dokumen ini dihapus. Anda bisa mengunggahnya lagi kapan saja.', { bahaya: true, label: 'Hapus' }).then(function (y) { if (y) T('dokumen.hapus', { id: x.id }).then(function () { api.tutup(); Toast.sukses('Dokumen dihapus.'); o.sesudah(); }, function (er) { Toast.galat(pesanGalat(er)); }); }); },
      terima: function (b, e, api) { sibuk(b, T('dokumen.putus', { id: x.id, keputusan: 'sah', lihat: x.status })).then(function (h) { api.tutup(); Toast.sukses(h.pesan); o.sesudah(); }, function (er) { Toast.galat(pesanGalat(er)); }); },
      ulang: function (b, e, api) { mintaUlang(x, function () { api.tutup(); o.sesudah(); }); },
      ubah: function (b, e, api) { formUbahDok(x, j, function () { api.tutup(); o.sesudah(); }); }
    } });
}
/* alasan yang paling sering tinggal diketuk; kalimatnya masih bisa diubah */
function mintaUlang(x, sesudah) {
  var ALASAN = ['Fotonya buram, tulisannya tidak terbaca.', 'Ada bagian yang terpotong. Foto sampai keempat sudutnya terlihat.', 'Ini bukan dokumen yang diminta.', 'Masa berlakunya sudah habis. Unggah yang baru.'];
  Modal.buka({ judul: 'Minta unggah ulang', isi: '<form id="f-ulang" novalidate><p class="redup" style="margin-bottom:12px">Karyawan menerima catatan ini bersama permintaannya.</p><div class="baris-chip bungkus" style="margin-bottom:14px">' + ['Buram', 'Terpotong', 'Salah dokumen', 'Kedaluwarsa'].map(function (t, i) { return '<button type="button" class="chip" data-aksi="alasan" data-i="' + i + '">' + t + '</button>'; }).join('') + '</div><div class="bidang"><label class="wajib" for="dok-cat">Yang perlu diperbaiki</label><textarea class="textarea" id="dok-cat" name="catatan" rows="3" maxlength="200"></textarea></div></form>',
    kaki: '<button class="btn btn-garis" data-tutup>Batal</button><button class="btn btn-primer" data-aksi="kirim" data-sibuk="Mengirim…">' + ikon('send') + 'Kirim permintaan</button>',
    aksi: { alasan: function (b, e, api) { var t = $('#dok-cat', api.el); t.value = ALASAN[+b.dataset.i]; $$('.chip', api.el).forEach(function (c) { c.classList.toggle('aktif', c === b); }); t.dispatchEvent(new Event('input', { bubbles: true })); },
      kirim: function (b, e, api) { var f = $('#f-ulang', api.el), d = bacaForm(f); if (d.catatan.length < 3) return tampilGalat(f, { message: 'Tuliskan yang perlu diperbaiki.', fields: { catatan: 'Wajib diisi.' } }); sibuk(b, T('dokumen.putus', { id: x.id, keputusan: 'ulang', catatan: d.catatan, lihat: x.status })).then(function (h) { api.tutup(); Toast.sukses(h.pesan); sesudah(); }, function (er) { tampilGalat(f, er); }); } } });
}
function formUbahDok(x, j, sesudah) {
  Modal.buka({ judul: 'Ubah keterangan', isi: '<form id="f-ud" novalidate>' + (j.tanya ? '<div class="bidang"><label for="ud-j" class="' + (j.judul ? 'wajib' : '') + '">Nama atau keterangan</label><input class="input" id="ud-j" name="judul" maxlength="80" value="' + esc(x.judul) + '"></div>' : '') + (j.habis || x.berlaku ? '<div class="bidang"><label for="ud-b">Berlaku sampai</label><input class="input" type="date" id="ud-b" name="berlaku" value="' + esc(x.berlaku) + '"><div class="bantu">Kosongkan bila tidak ada masa berlakunya.</div></div>' : '') + '</form>',
    kaki: '<button class="btn btn-garis" data-tutup>Batal</button><button class="btn btn-primer" data-aksi="simpan" data-sibuk="Menyimpan…">Simpan</button>',
    aksi: { simpan: function (b, e, api) { var f = $('#f-ud', api.el), d = bacaForm(f); sibuk(b, T('dokumen.ubah', { id: x.id, judul: d.judul === undefined ? x.judul : d.judul, berlaku: d.berlaku === undefined ? x.berlaku : d.berlaku })).then(function (h) { api.tutup(); Toast.sukses(h.pesan); sesudah(); }, function (er) { tampilGalat(f, er); }); } } });
}

/* ============================================================
   DOKUMEN KARYAWAN (HRD)
   ============================================================ */
Router.daftar('dokumen-tim', {
  judul: 'Dokumen karyawan', kerangka: 'tabel', polling: true, tanpaPrefetch: true,
  muat: function () { return [['dokumen.list', {}]]; },
  render: function (ctx) {
    var st = ctx.st; st.f = st.f || { dept: '', cabang: '', lengkap: '' };
    return ctx.data().then(function (h) {
      if (ctx.basi()) return;
      var d = h[0], tab = ctx.q.tab, unik = function (k, n) { var m = {}; d.orang.forEach(function (x) { if (x[k]) m[x[k]] = x[n]; }); return Object.keys(m).map(function (i) { return { id: i, nama: m[i] }; }).sort(function (a, b) { return a.nama < b.nama ? -1 : 1; }); }, tagih = d.orang.filter(function (x) { return x.tagih; }), belum = tagih.filter(function (x) { return x.kurang; }), tunggu = function (x) { return d.wajib.some(function (w) { return x.s[w.id] === 'menunggu'; }); }, beres = function (x) { return x.tagih && !x.kurang && !tunggu(x); };
      if (['periksa', 'lengkap', 'habis', 'keluar'].indexOf(tab) < 0) { tab = d.periksa.length ? 'periksa' : 'lengkap'; if (!ctx.q.orang) { history.replaceState(null, '', '#/dokumen-tim?tab=' + tab); Router.q = ctx.q = { tab: tab }; } }
      var tabs = [['periksa', 'Perlu diperiksa', d.periksa.length], ['lengkap', 'Kelengkapan', 0], ['habis', 'Segera habis', d.habis.length]].concat(d.keluar.length || tab === 'keluar' ? [['keluar', 'Sudah keluar', d.keluar.length]] : []);
      var ket = { periksa: ['Perlu diperiksa', 'Yang paling lama menunggu ada di atas'], lengkap: ['Kelengkapan per karyawan', !d.wajib.length ? 'Belum ada dokumen yang diwajibkan. Pilih di Pengaturan' : tagih.filter(beres).length + ' dari ' + tagih.length + ' karyawan sudah lengkap'], habis: ['Masa berlaku hampir habis', 'Dalam ' + d.jendela + ' hari ke depan, atau sudah lewat'], keluar: ['Karyawan yang sudah keluar', 'Dokumennya masih tersimpan'] }[tab];
      ctx.el.innerHTML = '<div class="kepala-hal"><div><h1>Dokumen karyawan</h1><p>Berkas kepegawaian<span class="lbr"> dan masa berlakunya</span></p></div></div><div class="tab-garis' + (tabs.length < 4 ? ' tab-angka' : ' tab-geser') + '">' + tabs.map(function (t) { return '<button data-aksi="tab" data-v="' + t[0] + '" class="' + (tab === t[0] ? 'aktif' : '') + '"><span>' + t[1] + '</span>' + (t[2] ? ' <span class="lencana ' + (t[0] === 'keluar' ? 'l-netral' : 'l-telat') + '">' + t[2] + '</span>' : '') + '</button>'; }).join('') + '</div>' +
        (tab === 'keluar' ? '<div class="info-kotak" style="margin-bottom:16px">' + ikon('info') + '<span>Data pribadi tidak boleh disimpan lebih lama dari yang diperlukan. Hapus dokumennya setelah semua urusan dengan karyawan ini selesai.</span></div>' : '') +
        '<div class="kartu"><div class="kartu-kepala"><div><h2>' + ket[0] + '</h2><div class="redup kecil">' + ket[1] + '</div></div>' + (tab === 'lengkap' || tab === 'habis' ? Ekspor.tombol() : '') + '</div><div id="w-dok"></div></div>';
      var tb, sel = function (s) { var u = DOK_UI[s] || DOK_UI[''], n = { sah: 'Ada', menunggu: 'Menunggu', ulang: 'Diminta ulang', habis: 'Habis' }[s] || 'Belum'; return '<span class="dok-sel ' + u[0] + '">' + ikon(u[2], 'ik-k') + n + '</span>'; }, sebut = function (x, k) { return d.wajib.filter(function (w) { return k.indexOf(x.s[w.id] || '-') > -1; }).map(function (w) { return w.n; }); };
      var orangKolom = { k: 'orang', label: 'Karyawan', render: function (x) { return selOrang(x.orang, x.nik + (x.departemen ? ' · ' + x.departemen : '')); } }, dasarCari = function (x) { return x.orang + ' ' + x.nik + ' ' + (x.departemen || '') + ' ' + (x.nama || ''); };
      if (tab === 'periksa') tb = Tabel({ data: d.periksa, st: st.p = st.p || {}, cari: d.periksa.length > 8 ? dasarCari : null, placeholder: 'Cari nama atau dokumen…', labelBaris: function (x) { return x.nama + ' ' + x.orang; }, klik: function (x) { periksaDok(x, d); }, kosong: kosong('check-check', 'Tidak ada yang menunggu', 'Dokumen yang diunggah karyawan akan muncul di sini.'),
        ringkas: function (x) { return ringkasHp({ orang: x.orang, judul: esc(x.orang), kanan: '<span class="redup kecil">' + tglIndo(x.diunggah) + '</span>', baris: ['<b>' + esc(x.nama) + '</b>' + (x.mengganti ? ' · pengganti' : ''), [x.nik, x.departemen].filter(Boolean).map(esc).join(' · '), berlakuTeks(x)] }); },
        kolom: [orangKolom, { k: 'nama', label: 'Dokumen', render: function (x) { return '<b>' + esc(x.nama) + '</b>' + (x.mengganti ? '<div class="redup-2 kecil">Pengganti yang lama</div>' : ''); } }, { k: 'berlaku', label: 'Berlaku sampai', render: function (x) { return x.berlaku ? tglIndo(x.berlaku) : '<span class="redup-2">-</span>'; } }, { k: 'diunggah', label: 'Diunggah', render: function (x) { return esc(waktuIndo(x.diunggah)); } }] });
      if (tab === 'lengkap') tb = Tabel({ data: d.orang, kunci: 'idk', st: st.l = st.l || {}, cari: dasarCari, placeholder: 'Cari nama atau NIK…', labelBaris: function (x) { return x.orang; }, klik: function (x) { bukaOrangDok(x.idk); }, pilih: d.urus && belum.length > 0, saatPilih: function () { segarTombol(); },
        alat: d.urus && belum.length ? '<button class="btn btn-kecil btn-primer" data-aksi="ingatkan" id="dok-ingat">' + ikon('bell-ring') + '<span></span></button>' : '',
        saringan: { kunci: 'dokumen', isi: '<select class="select" style="width:auto" data-f="lengkap" aria-label="Saring kelengkapan">' + opsiSelect([{ id: 'belum', nama: 'Belum lengkap' }, { id: 'tunggu', nama: 'Menunggu diperiksa' }, { id: 'sudah', nama: 'Sudah lengkap' }], st.f.lengkap, 'Semua karyawan') + '</select><select class="select" style="width:auto" data-f="dept" aria-label="Saring departemen">' + opsiSelect(unik('id_departemen', 'departemen'), st.f.dept, 'Semua departemen') + '</select>' + (unik('id_cabang', 'cabang').length > 1 ? '<select class="select" style="width:auto" data-f="cabang" aria-label="Saring cabang">' + opsiSelect(unik('id_cabang', 'cabang'), st.f.cabang, 'Semua cabang') + '</select>' : '') },
        saring: function (x) { return (!st.f.dept || x.id_departemen === st.f.dept) && (!st.f.cabang || x.id_cabang === st.f.cabang) && (!st.f.lengkap || (st.f.lengkap === 'belum' ? x.tagih && x.kurang > 0 : st.f.lengkap === 'tunggu' ? tunggu(x) : beres(x))); },
        ringkas: function (x) { var k = sebut(x, ['-']), u = sebut(x, ['ulang', 'habis']), m = sebut(x, ['menunggu']); return ringkasHp({ orang: x.orang, judul: esc(x.orang), kanan: !x.tagih ? '' : x.kurang ? '<span class="lencana l-telat">Kurang ' + x.kurang + '</span>' : m.length ? '<span class="lencana l-info">' + ikon('hourglass') + 'Menunggu</span>' : '<span class="lencana l-valid">' + ikon('check') + 'Lengkap</span>', baris: [[x.nik, x.departemen].filter(Boolean).map(esc).join(' · '), x.tagih && k.length ? 'Belum ada: ' + k.map(esc).join(', ') : '', u.length ? 'Perlu diganti: ' + u.map(esc).join(', ') : '', m.length ? 'Menunggu diperiksa: ' + m.map(esc).join(', ') : ''] }); },
        kolom: [orangKolom].concat(d.wajib.map(function (w) { return { k: w.id, label: w.n, nilai: function (x) { return ['', 'ulang', 'habis', 'menunggu', 'sah'].indexOf(x.s[w.id] || ''); }, render: function (x) { return x.tagih || x.s[w.id] ? sel(x.s[w.id]) : '<span class="redup-2">-</span>'; } }; }), [{ k: 'jumlah', label: 'Semua dokumen', angka: true }]) });
      if (tab === 'habis') tb = Tabel({ data: d.habis, st: st.h = st.h || {}, cari: d.habis.length > 8 ? dasarCari : null, placeholder: 'Cari nama atau dokumen…', labelBaris: function (x) { return x.nama + ' ' + x.orang; }, klik: function (x) { bukaOrangDok(x.idk, x.id); }, kosong: kosong('calendar-clock', 'Tidak ada yang hampir habis', 'SIM, sertifikat, dan dokumen lain yang punya masa berlaku akan muncul di sini sebelum habis.'),
        ringkas: function (x) { return ringkasHp({ orang: x.orang, judul: esc(x.orang), kanan: sisaDokUi(x), baris: ['<b>' + esc(x.nama) + '</b>', 'Berlaku sampai ' + tglIndo(x.berlaku), x.pengganti ? 'Penggantinya sudah diunggah, menunggu diperiksa' : ''] }); },
        kolom: [orangKolom, { k: 'nama', label: 'Dokumen', render: function (x) { return '<b>' + esc(x.nama) + '</b>' + (x.pengganti ? '<div class="redup-2 kecil">Penggantinya menunggu diperiksa</div>' : ''); } }, { k: 'berlaku', label: 'Berlaku sampai', render: function (x) { return tglIndo(x.berlaku); } }, { k: 'sisa', label: 'Sisa', render: sisaDokUi }] });
      if (tab === 'keluar') tb = Tabel({ data: d.keluar, kunci: 'idk', st: st.k = st.k || {}, labelBaris: function (x) { return x.orang; }, klik: function (x) { bukaOrangDok(x.idk); }, kosong: kosong('check-check', 'Sudah bersih', 'Tidak ada dokumen karyawan yang sudah keluar.'),
        ringkas: function (x) { return ringkasHp({ orang: x.orang, judul: esc(x.orang), baris: [esc(x.nik) + (x.keluar ? ' · keluar ' + tglIndo(x.keluar) : ''), x.jumlah + ' dokumen' + (x.kontak ? ', ' + x.kontak + ' kontak darurat' : '')] }); },
        kolom: [orangKolom, { k: 'keluar', label: 'Terakhir bekerja', render: function (x) { return x.keluar ? tglIndo(x.keluar) : '<span class="redup-2">-</span>'; } }, { k: 'jumlah', label: 'Dokumen', angka: true }, { k: 'kontak', label: 'Kontak darurat', angka: true }] });
      $('#w-dok', ctx.el).appendChild(tb.el);
      // tanpa pilihan, tombol ini berlaku untuk semua yang sedang tampil
      var sasaran = function () { var p = tab === 'lengkap' ? tb.terpilih() : []; return (p.length ? p : tb.tersaring()).filter(function (x) { return x.kurang; }); }, segarTombol = function () { var b = $('#dok-ingat', ctx.el), n = b && sasaran().length; if (!b) return; b.disabled = !n; $('span', b).textContent = n ? 'Ingatkan ' + n + ' orang' : 'Ingatkan'; };
      segarTombol(); ctx.on('change', '[data-f]', function (el) { st.f[el.dataset.f] = el.value; st.l.hal = 1; tb.gambar(); segarTombol(); }); ctx.on('input', 'input[type=search]', function () { setTimeout(function () { if (document.contains(ctx.el)) segarTombol(); }, 300); });
      ctx.aksi(Object.assign(Ekspor.pasang(function () {
        var b = tb.tersaring(); return tab === 'habis' ? bahanUnduh({ judul: 'Dokumen segera habis', periode: 'per ' + tglIndo(hariIniDok()), kolom: [['nik', 'NIK'], ['orang', 'Nama'], ['departemen', 'Departemen'], ['cabang', 'Cabang'], ['nama', 'Dokumen'], ['berlaku', 'Berlaku sampai'], ['sisa', 'Sisa hari', 'angka']], baris: b })
          : bahanUnduh({ judul: 'Kelengkapan dokumen', periode: 'per ' + tglIndo(hariIniDok()), kolom: [['nik', 'NIK'], ['orang', 'Nama'], ['departemen', 'Departemen'], ['cabang', 'Cabang']].concat(d.wajib.map(function (w) { return ['w_' + w.id, w.n]; }), [['jumlah', 'Semua dokumen', 'angka']]), baris: b.map(function (x) { var o = Object.assign({}, x); d.wajib.forEach(function (w) { o['w_' + w.id] = !x.tagih && !x.s[w.id] ? '' : { sah: 'Ada', menunggu: 'Menunggu diperiksa', ulang: 'Diminta ulang', habis: 'Habis berlaku' }[x.s[w.id]] || 'Belum ada'; }); return o; }), ringkas: { Karyawan: b.length, 'Sudah lengkap': b.filter(function (x) { return beres(x); }).length } });
      }), { tab: function (b) { Router.ke('#/dokumen-tim?tab=' + b.dataset.v); },
        ingatkan: function (b) {
          var a = sasaran(); if (!a.length) return; konfirmasi('Ingatkan ' + a.length + ' karyawan?', 'Mereka menerima pesan berisi dokumen yang belum ada. Satu orang paling sering diingatkan sekali dalam 6 jam.', { label: 'Kirim pengingat' }).then(function (y) {
            if (y) sibuk(b, T('dokumen.ingatkan', { ids: a.map(function (x) { return x.idk; }) })).then(function (r) { var t = [r.terkirim && r.terkirim + ' pengingat dikirim', r.sudah && r.sudah + ' orang baru saja diingatkan', r.tanpaSaluran && r.tanpaSaluran + ' orang belum punya email, WhatsApp, atau notifikasi HP'].filter(Boolean).join(', '); tb.kosongkanPilihan(); segarTombol(); Toast[r.terkirim ? 'sukses' : 'peringatan']((t || 'Tidak ada yang perlu diingatkan. Sisanya menunggu dokumen dari HRD') + '.'); }, function (e) { Toast.galat(pesanGalat(e)); });
          }); } }));
      if (ctx.q.orang) ctx.nanti(function () { var id = ctx.q.orang; history.replaceState(null, '', '#/dokumen-tim?tab=' + tab); Router.q = { tab: tab }; bukaOrangDok(id); });
    });
  }
});
function sisaDokUi(x) { return x.sisa < 0 ? '<span class="lencana l-tolak">' + ikon('calendar-x') + 'Lewat ' + (-x.sisa) + ' hari</span>' : '<span class="lencana ' + (x.sisa <= 14 ? 'l-tandai' : 'l-telat') + '">' + (x.sisa ? x.sisa + ' hari lagi' : 'Hari ini') + '</span>'; }

/* Memeriksa satu per satu: setelah diputuskan, dokumen berikutnya langsung dibuka sampai habis atau ditutup. */
function periksaDok(x, d) {
  var sisa = d.periksa.filter(function (y) { return y.id !== x.id; }), diputus = false, lepas = null, punyaTanggal = !!x.berlaku || ['sim', 'sertifikat', 'sehat'].indexOf(x.jenis) > -1, lanjut = function (api) { diputus = true; d.periksa = sisa; api.tutup(); if (sisa.length) periksaDok(sisa[0], d); else Router.muatUlang(); };
  Laci.buka({ judul: x.nama, isi: kepalaOrang(x.orang, ['NIK ' + esc(x.nik), [x.jabatan, x.departemen].filter(Boolean).map(esc).join(' · ')].filter(Boolean)) + '<p class="redup kecil dok-sisa">' + (sisa.length ? sisa.length + ' dokumen lain menunggu sesudah ini' : 'Ini yang terakhir') + '. Diunggah ' + esc(waktuIndo(x.diunggah)) + '.</p>' + (x.mengganti ? '<div class="info-kotak" style="margin-bottom:14px">' + ikon('info') + '<span>Bila diterima, dokumen ini menggantikan yang lama.</span></div>' : '') +
    '<div id="dok-isi" class="dok-isi"></div><form id="f-prk" novalidate>' + (punyaTanggal ? '<div class="bidang"><label for="prk-b">Berlaku sampai</label><input class="input" type="date" id="prk-b" name="berlaku" value="' + esc(x.berlaku) + '"><div class="bantu">Cocokkan dengan tanggal di dokumennya. Kosongkan bila tidak ada.</div></div>' : '') + '</form>',
    kaki: d.urus ? '<button class="btn btn-garis" data-aksi="ulang">' + ikon('rotate-ccw') + 'Minta ulang</button><button class="btn btn-sukses" data-aksi="terima" data-sibuk="Menyimpan…">' + ikon('check') + 'Terima</button>' : '',
    siap: function (api) { lepas = muatIsiDok($('#dok-isi', api.el), x); if (!d.urus && $('#prk-b', api.el)) $('#prk-b', api.el).disabled = true; },
    saatTutup: function () { if (lepas) lepas(); if (!diputus && d.berubah) Router.muatUlang(); },
    aksi: { terima: function (b, e, api) { var v = bacaForm($('#f-prk', api.el)), p = { id: x.id, keputusan: 'sah', lihat: 'menunggu' }; if (punyaTanggal) p.berlaku = v.berlaku; sibuk(b, T('dokumen.putus', p)).then(function (h) { d.berubah = 1; Toast.sukses(h.pesan); lanjut(api); }, function (er) { tampilGalat($('#f-prk', api.el), er); }); },
      ulang: function (b, e, api) { mintaUlang(x, function () { d.berubah = 1; lanjut(api); }); } } });
}

/* Semua dokumen dan kontak darurat satu orang. idDok: langsung buka dokumen itu. */
function bukaOrangDok(idk, idDok) {
  var r = null, berubah = false, api = null;
  var gambar = function () {
    var o = r.orang, kurang = r.kurang.filter(function (x) { return x.keadaan !== 'ulang'; });
    api.isi.innerHTML = kepalaOrang(o.nama, ['NIK ' + esc(o.nik), [o.jabatan, o.departemen].filter(Boolean).map(esc).join(' · ')].filter(Boolean), o.status === 'aktif' ? '' : lencana('nonaktif', 'Sudah keluar')) +
      (kurang.length ? '<div class="peringatan-kotak">' + ikon('alert-circle') + '<span>Belum lengkap: <b>' + kurang.map(function (x) { return esc(x.n) + (x.keadaan === 'habis' ? ' (habis berlaku)' : ''); }).join(', ') + '</b></span></div>' : '') +
      '<div class="baris-antara dok-judul"><h3>Dokumen</h3>' + (r.urus && o.status === 'aktif' ? '<button type="button" class="btn btn-garis btn-kecil" data-aksi="unggah">' + ikon('upload') + 'Unggah</button>' : '') + '</div>' + (r.daftar.length ? '<div class="daftar">' + r.daftar.map(function (x) { return barisDok(x, true); }).join('') + '</div>' : '<p class="redup kecil">Belum ada dokumen.</p>') +
      '<div class="baris-antara dok-judul"><h3>Kontak darurat</h3>' + (r.urus && o.status === 'aktif' ? '<button type="button" class="btn btn-garis btn-kecil" data-aksi="kontak">' + ikon(r.kontak.length ? 'pencil' : 'plus') + (r.kontak.length ? 'Ubah' : 'Isi') + '</button>' : '') + '</div>' + (r.kontak.length ? '<div class="daftar">' + daftarKontak(r.kontak, true) + '</div>' : '<p class="redup kecil">Belum diisi.</p>') +
      (r.urus && o.status !== 'aktif' && r.daftar.length + r.kontak.length ? '<hr class="pemisah"><button type="button" class="btn btn-bahaya" data-aksi="hapus-semua" data-sibuk="Menghapus…">' + ikon('trash-2') + 'Hapus semua dokumennya</button>' : '');
  };
  var muat = function () { return T('dokumen.orang', { id_karyawan: idk }).then(function (x) { r = x; if (!api.ditutup) gambar(); }); }, segar = function () { berubah = true; muat().catch(function (e) { Toast.galat(pesanGalat(e)); }); }, buka = function (id) { detailDok(r.daftar.filter(function (x) { return x.id === id; })[0], { r: r, orang: r.orang, urus: r.urus, sesudah: segar }); };
  api = Laci.buka({ judul: 'Dokumen karyawan', isi: '<div class="skel" style="height:56px;border-radius:12px;margin-bottom:16px"></div><div class="skel" style="height:200px;border-radius:12px"></div>',
    saatTutup: function () { if (berubah) Router.muatUlang(); },
    aksi: { dok: function (b) { buka(b.dataset.id); }, unggah: function () { formDokumen({ r: r, orang: r.orang, sesudah: segar }); }, kontak: function () { formKontak({ kontak: r.kontak, hubungan: r.hubungan, maks: r.maksKontak, orang: r.orang, sesudah: segar }); },
      'hapus-semua': function (b) { konfirmasi('Hapus semua dokumen ' + esc(r.orang.nama) + '?', r.daftar.length + ' dokumen dan ' + r.kontak.length + ' kontak darurat dihapus. Berkasnya masuk Sampah Google Drive dan hilang permanen setelah 30 hari.', { bahaya: true, label: 'Hapus semua' }).then(function (y) { if (y) sibuk(b, T('dokumen.hapusSemua', { id_karyawan: idk })).then(function () { berubah = true; api.tutup(); Toast.sukses('Semua dokumennya sudah dihapus.'); }, function (e) { Toast.galat(pesanGalat(e)); }); }); } } });
  muat().then(function () { if (idDok && !api.ditutup) buka(idDok); }, function (e) { if (!api.ditutup) api.isi.innerHTML = '<div class="beres">' + ikon('alert-circle') + esc(pesanGalat(e)) + '</div>'; });
}
