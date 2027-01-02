/* ============================================================
   SMART ATTENDANCE: INTI FRONTEND
   API (POST text/plain, tanpa preflight) · Data SWR + batch + prefetch
   · Sesi & boot · Router instan · Shell · komponen UI · grafik SVG
   (pola gas-scale-turbo2 + gas-instant-ux-pro)
   ============================================================ */
'use strict';
var CFG = window.CONFIG || {};
var ADA_SERVER = !!CFG.GAS_API_URL && !/^demo$/i.test(CFG.GAS_API_URL);
/* TAB_DEMO: demo yang dibuka lewat tombol di halaman masuk. Hanya berlaku di tab itu (sessionStorage), server tidak dihubungi. */
var TAB_DEMO = false; try { TAB_DEMO = ADA_SERVER && CFG.TOMBOL_DEMO !== false && sessionStorage.getItem('sa_demo') === '1'; } catch (e) { }
var MODE_DEMO = !ADA_SERVER || TAB_DEMO;
var VERSI_APP = '1.20.0';
/* Penyimpanan data akun. Selama TAB_DEMO isinya dialihkan ke sessionStorage berawalan demo_, supaya token, antrean scan,
   dan nama perusahaan milik akun asli di perangkat ini tidak tertimpa data contoh. */
var Gudang = {
  getItem: function (k) { return TAB_DEMO ? sessionStorage.getItem('demo_' + k) : localStorage.getItem(k); },
  setItem: function (k, v) { if (TAB_DEMO) sessionStorage.setItem('demo_' + k, v); else localStorage.setItem(k, v); },
  removeItem: function (k) { if (TAB_DEMO) sessionStorage.removeItem('demo_' + k); else localStorage.removeItem(k); }
};

/* ---------- Utilitas ---------- */
function $(s, el) { return (el || document).querySelector(s); }
function $$(s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); }
function esc(s) { return String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function debounce(fn, ms) { var t; return function () { var a = arguments, s = this; clearTimeout(t); t = setTimeout(function () { fn.apply(s, a); }, ms); }; }
function jeda(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
function uid(n) { var a = new Uint8Array(n || 16); crypto.getRandomValues(a); return Array.prototype.map.call(a, function (x) { return (x % 36).toString(36); }).join(''); }
function ikon(n, kls) { return '<svg class="ik ' + (kls || '') + '" aria-hidden="true"><use href="#i-' + n + '"/></svg>'; }
/* avatar inisial dengan warna tetap per nama, supaya orang yang sama mudah dikenali di semua daftar */
var WARNA_ORANG = ['w-biru', 'w-hijau', 'w-ungu', 'w-jingga', 'w-mawar'];
function warnaOrang(n) { for (var i = 0, h = 7, t = String(n || ''); i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) >>> 0; return WARNA_ORANG[h % WARNA_ORANG.length]; }
function avatar(nama, kelas) { return '<span class="avatar ' + warnaOrang(nama) + (kelas ? ' ' + kelas : '') + '" data-n="' + esc(nama) + '" aria-hidden="true">' + isiAvatar(nama) + '</span>'; }
function isiAvatar(nama) { var u = FotoContoh.url(nama); return u ? '<img src="' + u + '" width="56" height="56" alt="">' : esc(inisial(nama)); }
/* Foto profil orang tanpa wajah: hanya untuk karyawan contoh (penanda CONTOH dari server). Karyawan asli selalu inisial,
   juga bila namanya kebetulan sama. Daftarnya diperbarui setiap kali daftar karyawan diterima, jadi hilang sendiri setelah data contoh dihapus. */
var FotoContoh = {
  orang: {}, gambar: {},
  url: function (n) {
    if (!this.orang[n] || !window.gambarContoh_) return '';
    return this.gambar[n] || (this.gambar[n] = 'data:image/svg+xml,' + encodeURIComponent(gambarContoh_(n, this.orang[n], 'profil', '40 56 220 220')));
  },
  adalah: function (k) { return !!k && [].concat(k.penanda || []).indexOf('CONTOH') > -1; },
  /** dari karyawan.list: satu-satunya sumber yang tahu siapa saja karyawan contoh */
  dariDaftar: function (daftar) {
    var o = {}, asli = {}, self = this;
    (daftar || []).forEach(function (k) { if (self.adalah(k)) o[k.nama] = k.jenis_kelamin || 'L'; else asli[k.nama] = 1; });
    Object.keys(asli).forEach(function (n) { delete o[n]; });
    try { if (Object.keys(o).length) Gudang.setItem('sa_contoh', JSON.stringify(o)); else Gudang.removeItem('sa_contoh'); } catch (e) { }
    this.pakai(o);
  },
  /** saat masuk: karyawan biasa hanya tahu dirinya sendiri, admin memakai daftar terakhir sampai yang baru diterima */
  dariBoot: function (b) {
    var o = {}, me = b.me;
    if (b.menu.indexOf('karyawan') > -1) { try { o = JSON.parse(Gudang.getItem('sa_contoh') || '{}') || {}; } catch (e) { } if (MODE_DEMO && !Object.keys(o).length) Object.keys(window.ORANG_CONTOH || {}).forEach(function (n) { o[n] = 'L'; }); }
    if (this.adalah(me)) o[me.nama] = o[me.nama] || 'L'; else delete o[me.nama];
    this.pakai(o);
  },
  pakai: function (o) {
    var self = this, sama = JSON.stringify(o) === JSON.stringify(this.orang); this.orang = o; if (sama) return;
    this.gambar = {};
    if (window.gambarContoh_ || !Object.keys(o).length) this.pasang(); else muatSkrip('js/orang-contoh.js').then(function () { self.pasang(); }, function () { });
  },
  pasang: function () { $$('.avatar[data-n]').forEach(function (e) { var isi = isiAvatar(e.dataset.n); if (e.innerHTML !== isi) e.innerHTML = isi; }); }
};
function inisial(n) { return String(n || '?').trim().split(/\s+/).slice(0, 2).map(function (x) { return x[0]; }).join('').toUpperCase(); }
var BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
var BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
var HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
function tglIndo(t, panjang) { t = String(t || ''); if (t.length < 10) return t || '-'; var b = +t.slice(5, 7) - 1; return (+t.slice(8, 10)) + ' ' + (panjang ? BULAN[b] : BLN[b]) + ' ' + t.slice(0, 4); }
/* rentang jam ditulis utuh dalam satu baris; masukannya teks yang sudah di-esc */
function jamUtuh(t) { return t.replace(/\d\d[:.]\d\d ?[–-] ?\d\d[:.]\d\d/g, '<span class="utuh">$&</span>'); }
/* "2026-12-21 08:44" → "21 Des 2026, 08:44" */
function waktuIndo(w) { w = String(w || ''); return tglIndo(w) + (w.length >= 16 ? ', ' + w.slice(11, 16) : ''); }
function hariIndo(t) { return HARI[new Date(String(t).slice(0, 10) + 'T12:00:00Z').getUTCDay()]; }
function bulanIndo(b) { return BULAN[+String(b).slice(5, 7) - 1] + ' ' + String(b).slice(0, 4); }
function angka(n, d) { return Number(n || 0).toLocaleString('id-ID', { maximumFractionDigits: d === undefined ? 1 : d }); }
function tglLokal(ms, zona) { return new Intl.DateTimeFormat('en-CA', { timeZone: zona || 'Asia/Jakarta' }).format(new Date(ms)); }
function jamLokal(ms, zona, detik) { return new Intl.DateTimeFormat('id-ID', { timeZone: zona || 'Asia/Jakarta', hour: '2-digit', minute: '2-digit', second: detik ? '2-digit' : undefined, hourCycle: 'h23' }).format(new Date(ms)).replace(/\./g, ':'); }
function tambahHari(t, n) { var d = new Date(t + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
function haversine(a, b, c, d) { var R = 6371000, r = Math.PI / 180, x = (c - a) * r, y = (d - b) * r, h = Math.sin(x / 2) * Math.sin(x / 2) + Math.cos(a * r) * Math.cos(c * r) * Math.sin(y / 2) * Math.sin(y / 2); return 2 * R * Math.asin(Math.min(1, Math.sqrt(h))); }
function zonaSingkat(z) { return { 'Asia/Jakarta': 'WIB', 'Asia/Makassar': 'WITA', 'Asia/Jayapura': 'WIT' }[z] || 'WIB'; }
function hashData(d) { var s = JSON.stringify(d), h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return h; }
function salin(teks, pesan) {
  var cadangan = function () { var t = document.createElement('textarea'); t.value = teks; t.style.cssText = 'position:fixed;top:0;opacity:0'; document.body.appendChild(t); t.select(); var ok = false; try { ok = document.execCommand('copy'); } catch (e) { } t.remove(); if (!ok) throw new Error('gagal'); };
  return (navigator.clipboard ? navigator.clipboard.writeText(teks).catch(cadangan) : new Promise(function (ok) { cadangan(); ok(); }))
    .then(function () { Toast.sukses(pesan || 'Disalin ke papan klip.'); }, function () { Toast.peringatan('Tidak bisa menyalin otomatis. Salin secara manual.'); });
}
function unduhBlob(blob, nama) { var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nama; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500); }
var _skrip = {};
function muatSkrip(src) {
  if (_skrip[src]) return _skrip[src];
  return (_skrip[src] = new Promise(function (ok, gagal) {
    var s = document.createElement('script'); s.src = src + (src.indexOf('?') > -1 ? '' : '?v=' + VERSI_APP); s.async = true;
    s.onload = ok; s.onerror = function () { delete _skrip[src]; gagal(new Error('Gagal memuat ' + src + '. Periksa koneksi.')); }; document.head.appendChild(s);
  }));
}
function muatCss(href) { if ($('link[href^="' + href + '"]')) return; var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = href; document.head.appendChild(l); }
var STATUS_UI = {
  valid: ['l-valid', 'Valid', 'check'], hadir: ['l-valid', 'Hadir', 'check'], terlambat: ['l-telat', 'Terlambat', 'clock'], pulang_cepat: ['l-info', 'Pulang cepat', 'log-out'],
  ditandai: ['l-tandai', 'Ditandai', 'flag'], ditolak: ['l-tolak', 'Ditolak', 'x'], izin: ['l-info', 'Izin', 'file-text'], cuti: ['l-info', 'Cuti', 'palmtree'],
  libur: ['l-netral', 'Libur', 'moon'], alpa: ['l-tolak', 'Alpa', 'x'], belum: ['l-netral', 'Belum absen', 'clock'], menunggu: ['l-telat', 'Menunggu', 'hourglass'], menunggu_rekan: ['l-telat', 'Menunggu rekan', 'hourglass'],
  disetujui: ['l-valid', 'Disetujui', 'check'], dibatalkan: ['l-netral', 'Dibatalkan', 'ban'], aktif: ['l-valid', 'Aktif', 'check'], nonaktif: ['l-netral', 'Nonaktif', 'ban'],
  diblokir: ['l-tolak', 'Diblokir', 'ban'], diganti: ['l-netral', 'Diganti', 'repeat'], dilepas: ['l-netral', 'Dilepas', 'ban'], baru: ['l-tandai', 'Baru', 'flag'], diterima: ['l-valid', 'Diterima', 'check'],
  minta_ulang: ['l-info', 'Minta ulang', 'rotate-ccw'], tinggi: ['l-tolak', 'Tinggi', 'alert-triangle'], sedang: ['l-tandai', 'Sedang', 'alert-triangle'], rendah: ['l-telat', 'Rendah', 'alert-triangle'],
  dikoreksi: ['l-info', 'Dikoreksi', 'pencil'], berlaku: ['l-valid', 'Berlaku', 'check'], rencana: ['l-info', 'Rencana', 'calendar-clock'], lewat: ['l-netral', 'Lewat', 'history'],
  berjalan: ['l-info', 'Berjalan', 'circle-dot'], selesai: ['l-valid', 'Selesai', 'check'], tidak_ditutup: ['l-telat', 'Tidak ditutup', 'clock'], dibayar: ['l-valid', 'Dibayar', 'banknote'],
  draf: ['l-info', 'Draf', 'pencil'], diajukan: ['l-telat', 'Diajukan', 'hourglass'], dikembalikan: ['l-tandai', 'Dikembalikan', 'undo-2'], terbit: ['l-valid', 'Terbit', 'check'], belum_dihitung: ['l-netral', 'Belum dihitung', 'calculator'], gaji_kosong: ['l-telat', 'Data gaji kosong', 'alert-circle'],
  boleh_ulang: ['l-info', 'Boleh daftar ulang', 'rotate-ccw'], dihapus: ['l-netral', 'Dihapus', 'trash-2'], belum_wajah: ['l-netral', 'Belum daftar', 'scan-face']
};
function lencana(st, teks) { var u = STATUS_UI[st] || ['l-netral', st || '-', 'circle']; return '<span class="lencana ' + u[0] + '">' + ikon(u[2]) + esc(teks || u[1]) + '</span>'; }

/* ---------- Jam server ---------- */
var Jam = { off: 0, zona: 'Asia/Jakarta', _off: null,   // _off: selisih yang sudah tersimpan di HP; null = belum tahu, jadi jawaban pertama selalu disimpan
  setel: function (ms) { if (!ms) return; this.off = ms - Date.now(); if (this._off === null || Math.abs(this.off - this._off) > 2000) { this._off = this.off; try { Gudang.setItem('sa_off', Math.round(this.off)); } catch (e) { } } },
  /** selisih terakhir yang diketahui, dipakai sampai server menjawab lagi */
  pulih: function () { try { this.off = this._off = +Gudang.getItem('sa_off') || 0; } catch (e) { } },
  sekarang: function () { return Date.now() + this.off; } };

/* ---------- Bilah progres ---------- */
var Muat = { n: 0, el: null, mulai: function () { this.n++; var e = this.el || (this.el = $('#bilah-muat')); if (!e) return; e.classList.add('jalan'); e.style.width = '30%'; clearTimeout(this.t); this.t = setTimeout(function () { e.style.width = '70%'; }, 400); },
  selesai: function () { this.n = Math.max(0, this.n - 1); var e = this.el; if (!e || this.n) return; e.style.width = '100%'; setTimeout(function () { e.classList.remove('jalan'); e.style.width = '0'; }, 250); } };

/* ---------- Toast ---------- */
var Toast = {
  tampil: function (jenis, pesan, opsi) {
    opsi = opsi || {};
    var w = $('#toast') || document.body.appendChild(Object.assign(document.createElement('div'), { id: 'toast', className: 'toast-wadah' }));
    var t = document.createElement('div'); t.className = 'toast ' + jenis; t.setAttribute('role', jenis === 'galat' ? 'alert' : 'status');
    t.innerHTML = ikon({ sukses: 'check-circle-2', galat: 'alert-circle', peringatan: 'alert-triangle', info: 'info' }[jenis] || 'info') + '<div style="flex:1">' + esc(pesan) + (opsi.aksi ? ' <button class="btn btn-kecil btn-garis" style="margin-top:6px">' + esc(opsi.aksi) + '</button>' : '') + '</div>';
    if (opsi.aksi) t.querySelector('button').onclick = function () { opsi.klik(); tutup(); };
    w.appendChild(t);
    function tutup() { t.classList.add('keluar'); setTimeout(function () { t.remove(); }, 220); }
    setTimeout(tutup, opsi.lama || (jenis === 'galat' ? 6000 : 3500));
  },
  sukses: function (p, o) { this.tampil('sukses', p, o); }, galat: function (p, o) { this.tampil('galat', p, o); }, info: function (p, o) { this.tampil('info', p, o); }, peringatan: function (p, o) { this.tampil('peringatan', p, o); }
};
function pesanGalat(e) { return (e && e.message) || 'Terjadi kesalahan.'; }

/* ---------- Modal, laci, konfirmasi ---------- */
var _tumpukan = [];
function kunciGulir(on) { document.body.style.overflow = on ? 'hidden' : ''; }
var Modal = {
  buka: function (o) {
    var lapis = document.createElement('div'); lapis.className = 'lapis';
    lapis.innerHTML = '<div class="modal ' + (o.lebar || '') + '" role="dialog" aria-modal="true" aria-label="' + esc(o.judul) + '"><div class="m-kepala"><h2>' + esc(o.judul) + '</h2><button class="btn btn-hantu btn-ikon" data-tutup aria-label="Tutup">' + ikon('x') + '</button></div>' +
      '<div class="m-isi">' + (o.isi || '') + '</div>' + (o.kaki !== false ? '<div class="m-kaki">' + (o.kaki || '') + '</div>' : '') + '</div>';
    return Panel_._pasang(lapis, o);
  }
};
var Laci = {
  buka: function (o) {
    var lapis = document.createElement('div'); lapis.className = 'laci-wadah';
    lapis.innerHTML = '<div class="laci-panel ' + (o.lebar || '') + '" role="dialog" aria-modal="true" aria-label="' + esc(o.judul) + '"><div class="l-kepala"><h2>' + esc(o.judul) + '</h2>' + (o.kepala || '') +
      '<button class="btn btn-hantu btn-ikon" data-tutup aria-label="Tutup">' + ikon('x') + '</button></div><div class="l-isi">' + (o.isi || '') + '</div>' + (o.kaki ? '<div class="l-kaki">' + o.kaki + '</div>' : '') + '</div>';
    return Panel_._pasang(lapis, o);
  }
};
var Panel_ = {
  _pasang: function (lapis, o) {
    var fokusLama = document.activeElement, api = { el: lapis, isi: lapis.querySelector('.m-isi, .l-isi') };
    api.tutup = function (nilai) {
      if (api.ditutup) return; api.ditutup = true; lapis.remove(); _tumpukan.splice(_tumpukan.indexOf(api), 1); if (!_tumpukan.length) kunciGulir(false);
      if (fokusLama && fokusLama.focus) try { fokusLama.focus(); } catch (e) { }
      if (o.saatTutup) o.saatTutup(nilai);
    };
    lapis.addEventListener('click', function (e) {
      if (e.target === lapis && o.tutupLuar !== false) api.tutup();
      var t = e.target.closest('[data-tutup]'); if (t) api.tutup();
      var a = e.target.closest('[data-aksi]'); if (a && o.aksi && o.aksi[a.dataset.aksi]) o.aksi[a.dataset.aksi](a, e, api);
    });
    document.body.appendChild(lapis); _tumpukan.push(api); kunciGulir(true);
    var f = lapis.querySelector('[autofocus], input:not([type=hidden]), select, textarea, button:not([data-tutup])'); if (f && window.innerWidth > 640) setTimeout(function () { f.focus(); }, 30);
    if (o.siap) o.siap(api);
    return api;
  }
};
document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && _tumpukan.length) _tumpukan[_tumpukan.length - 1].tutup(); });
function konfirmasi(judul, pesan, o) {
  o = o || {};
  return new Promise(function (ok) {
    var m = Modal.buka({ judul: judul, isi: '<p class="redup">' + pesan + '</p>' + (o.catatan ? '<div class="bidang" style="margin-top:14px"><label for="kf-catatan" class="' + (o.catatanWajib ? 'wajib' : '') + '">' + esc(o.catatan) + '</label><textarea class="textarea" id="kf-catatan" rows="3"></textarea></div>' : ''),
      kaki: '<button class="btn btn-garis" data-tutup>Batal</button><button class="btn ' + (o.bahaya ? 'btn-bahaya' : 'btn-primer') + '" data-aksi="ya">' + esc(o.label || 'Lanjutkan') + '</button>',
      aksi: { ya: function (b, e, api) { var c = $('#kf-catatan', api.el); if (o.catatanWajib && c && c.value.trim().length < 3) { c.classList.add('salah'); c.focus(); return; } api.hasil = c ? c.value.trim() : true; api.tutup(); } },
      saatTutup: function () { ok(m && m.hasil !== undefined ? m.hasil : false); } });
  });
}

/* Lembar pilihan: beberapa tindakan di balik satu tombol, untuk kepala halaman di HP. pilihan = [[nilai, ikon, judul, keterangan], …]; hasilnya nilai yang diketuk, atau false. */
function pilihLembar(judul, pilihan) {
  return new Promise(function (ok) {
    var m = Modal.buka({ judul: judul, kaki: false, isi: '<div class="daftar">' + pilihan.map(function (p) {
        return '<button type="button" class="baris-klik" data-aksi="pilih" data-v="' + p[0] + '"><span class="avatar w-abu">' + ikon(p[1]) + '</span><span class="isi"><b>' + p[2] + '</b>' + (p[3] ? '<small>' + p[3] + '</small>' : '') + '</span></button>'; }).join('') + '</div>',
      aksi: { pilih: function (b, e, api) { api.hasil = b.dataset.v; api.tutup(); } },
      saatTutup: function () { ok(m && m.hasil !== undefined ? m.hasil : false); } });
  });
}

/* ---------- Uang ---------- */
/* 1250000 → "Rp1.250.000", gaya yang sama dengan pesan dari server */
function rp(n) { n = Math.round(+n || 0); return (n < 0 ? '-' : '') + 'Rp' + angka(Math.abs(n), 0); }
function nilaiRp(v) { return +String(v === undefined || v === null ? '' : v).replace(/\D/g, '') || 0; }
/* isian nominal: titik ribuan muncul sendiri saat mengetik. nama boleh kosong (isian berulang dibaca lewat data-j), nilai '' = belum diisi */
function isianRp(nama, nilai, label) {
  return '<div class="isian-rp"><span aria-hidden="true">Rp</span><input class="input num" type="text" inputmode="numeric" autocomplete="off" data-rp' + (nama ? ' name="' + nama + '" id="rp-' + nama + '"' : ' data-j') + (label ? ' aria-label="' + esc(label) + '"' : '') + ' value="' + (nilai === '' ? '' : angka(nilai, 0)) + '" placeholder="0"></div>';
}
document.addEventListener('input', function (e) {
  var el = e.target; if (!el.matches || !el.matches('input[data-rp]')) return;
  var kanan = el.value.slice(el.selectionEnd).replace(/\D/g, '').length, d = el.value.replace(/\D/g, '').replace(/^0+(?=\d)/, '').slice(0, 11), t = d ? angka(+d, 0) : '', i = t.length, n = 0;
  if (el.value === t) return; el.value = t;
  while (i > 0 && n < kanan) { if (/\d/.test(t[i - 1])) n++; i--; }                // kursor tetap di antara angka yang sama
  try { el.setSelectionRange(i, i); } catch (x) { }
}, true);

/* huruf bawaan PDF hanya mengenal huruf Latin: tanda kutip miring dari papan ketik HP diluruskan, emoji dibuang */
function teksPdf(t) { return t.replace(/[\u2018-\u201B\u2032]/g, "'").replace(/[\u201C-\u201F\u2033]/g, '"').replace(/[\u2010-\u2015\u2212\u2022]/g, '-').replace(/\u2026/g, '...').replace(/[\u00A0\u2000-\u200A\u202F]/g, ' ').replace(/[^\n\x20-\x7E\u00A1-\u00FF]/g, ''); }

/* ---------- Form ---------- */
function bacaForm(f) {
  var o = {};
  $$('input, select, textarea', f).forEach(function (el) {
    if (!el.name) return;
    if (el.type === 'checkbox') { if (el.dataset.multi) { o[el.name] = o[el.name] || []; if (el.checked) o[el.name].push(el.value); } else o[el.name] = el.checked; }
    else if (el.type === 'radio') { if (el.checked) o[el.name] = el.value; }
    else o[el.name] = el.value.trim();
  });
  return o;
}
function bersihGalat(f) { $$('.salah', f).forEach(function (e) { e.classList.remove('salah'); }); $$('.galat[data-g]', f).forEach(function (e) { e.remove(); }); }
function tampilGalat(f, err) {
  bersihGalat(f); var fields = err && err.fields;
  if (fields) Object.keys(fields).forEach(function (k) {
    var el = f.querySelector('[name="' + k + '"]'); if (!el) return; el.classList.add('salah');
    var g = document.createElement('div'); g.className = 'galat'; g.dataset.g = 1; g.textContent = fields[k]; (el.closest('.bidang') || el.parentNode).appendChild(g);
  });
  var pertama = f.querySelector('.salah'); if (pertama) pertama.focus();
  Toast.galat(pesanGalat(err));
}
/* Bilah simpan: menempel di bawah layar begitu ada isian yang berubah. Isian awal dicatat saat dipasang. */
function bilahSimpan(teks) { return '<div class="bilah-simpan"><span data-jumlah role="status">Belum ada perubahan</span><div class="grup-btn"><button type="button" class="btn btn-garis" data-aksi="batal-ubah" disabled>Batalkan</button><button class="btn btn-primer" data-sibuk="Menyimpan…" disabled>' + ikon('check') + (teks || 'Simpan perubahan') + '</button></div></div>'; }
/* tanda galat pada satu isian hilang begitu isian itu diperbaiki, tidak menunggu dikirim ulang */
['input', 'change'].forEach(function (ev) {
  document.addEventListener(ev, function (e) {
    var el = e.target; if (!el.classList || !el.classList.contains('salah')) return; el.classList.remove('salah');
    var g = (el.closest('.bidang') || el.parentNode).querySelector('.galat[data-g]'); if (g) g.remove();
  });
});
function pantauUbah(f, tambahan) {
  var isi = function (el) { return el.type === 'checkbox' ? String(el.checked) : el.value.trim(); }, el = $$('input, select, textarea', f), awal = el.map(isi), api = {};
  api.ubah = function () { return el.filter(function (x, n) { return isi(x) !== awal[n]; }); };
  api.jumlah = function () { return api.ubah().length + (tambahan ? tambahan() : 0); };
  api.segar = function () {
    var n = api.jumlah(), b = $('.bilah-simpan', f); b.classList.toggle('aktif', n > 0); if (n) f.dataset.ubah = n; else delete f.dataset.ubah;
    $('[data-jumlah]', b).textContent = n ? n + ' perubahan belum disimpan' : 'Belum ada perubahan'; $$('button', b).forEach(function (x) { x.disabled = !n; });
  };
  f.addEventListener('input', api.segar); f.addEventListener('change', api.segar); return api;
}
function sibuk(btn, janji) {
  if (!btn) return janji; var isi = btn.innerHTML; btn.disabled = true; btn.innerHTML = '<span class="putar"></span>' + (btn.dataset.sibuk || 'Memproses…');
  return janji.then(function (r) { btn.disabled = false; btn.innerHTML = isi; return r; }, function (e) { btn.disabled = false; btn.innerHTML = isi; throw e; });
}

/* ============================================================
   API: POST text/plain (simple request, tanpa preflight CORS)
   ============================================================ */
var BACA = {};
function aksiBaca(daftar) { daftar.split(/\s+/).forEach(function (a) { if (a) BACA[a] = 1; }); }
aksiBaca('cuti.saldo cuti.kalender jadwal.riwayat auth.lupaInfo auth.boot badge.data beranda.data absen.mulai absen.riwayat absen.foto jadwal.saya profil.data pengajuan.saya pengajuan.lampiran tukar.pilih persetujuan.list dash.data monitor.list monitor.detail ' +
  'curiga.list karyawan.list org.list jadwal.list perangkat.list ref.data laporan.data scan.index scan.report blast.list set.get notif.get audit.list akses.get migrasi.pindai ' +
  'kunjungan.saya kunjungan.foto kunjungan.list klaim.saya klaim.bukti klaim.list gaji.list gaji.detail gaji.thr gaji.kompensasi gaji.rekap slip.saya slip.detail pengumuman.saya blast.pembaca notif.belumHp dokumen.saya dokumen.berkas dokumen.list dokumen.orang kontak.orang kontak.list sp.saya sp.list sp.detail sp.orang pinjaman.saya pinjaman.list pinjaman.detail lapor.data lapor.tahun lapor.saya');
function ApiError(code, message, fields, reason) { this.code = code || 'SERVER'; this.message = message || 'Terjadi kesalahan.'; this.fields = fields || null; this.reason = reason || ''; }
ApiError.prototype = Object.create(Error.prototype);
/* Kode server (Apps Script) diperbarui terpisah dari tampilan, jadi bisa tertinggal. Jawaban server lama dilengkapi di sini
   agar halaman tetap terbuka; yang memang belum bisa dikerjakan server disembunyikan atau dijelaskan, bukan dibiarkan gagal. */
var SERVER_MIN = '1.1.0';
function versiServer() { return API.versiServer || (Sesi.boot && Sesi.boot.server && Sesi.boot.server.versi) || ''; }
function serverLama() { return serverSebelum(SERVER_MIN); }
function serverSebelum(min) {
  var v = versiServer(); if (!v) return false;
  var a = v.split('.'), b = min.split('.'); for (var i = 0; i < 3; i++) { var d = (+a[i] || 0) - (+b[i] || 0); if (d) return d < 0; } return false;
}
function catatanServer(teks) { return serverLama() ? '<div class="peringatan-kotak">' + ikon('alert-triangle') + '<div><b>Server perlu diperbarui.</b> Server masih versi ' + esc(versiServer()) + ', sedangkan aplikasi ini butuh ' + SERVER_MIN + '. ' + teks + '</div></div>' : ''; }
var LENGKAPI = {
  'karyawan.list': function (d) { FotoContoh.dariDaftar(d.daftar); },
  'jadwal.list': function (d) { (d.karyawan || []).forEach(function (k) { k.rotasi = k.rotasi || []; k.rencana = k.rencana || 0; }); },
  'pengajuan.saya': function (d) { var s = d.saldo; if (s && s.berhak === undefined) { s.berhak = true; s.bawaan = s.bawaan || 0; } d.aturan = d.aturan || {}; }
};
function lengkapi(aksi, r) {
  if (!r) return;
  if (r.ok && r.data && LENGKAPI[aksi]) LENGKAPI[aksi](r.data);
  if (!r.ok && r.error && /^Aksi tidak dikenal/.test(r.error.message || '')) r.error = { code: 'SERVER_LAMA', message: 'Fitur ini belum ada di server' + (versiServer() ? ' versi ' + versiServer() : '') + '. Server perlu diperbarui ke versi ' + SERVER_MIN + '.' };
}
var API = {
  putus: false, lastMs: 0, versiServer: '',
  panggil: function (action, payload, o) {
    o = o || {};
    var self = this, sesi = Sesi.ke, req = { action: action, token: Sesi.token || '', payload: payload || {} };
    // tulis + baca ulang data halaman dalam SATU panggilan (_sesudah, turbo2 §3.10)
    if (!BACA[action] && action !== 'batch' && o.sesudah === undefined && !o.tanpaSegar) {
      var dk = Halaman[Router.kini]; if (dk && dk.muat && !dk.penuh) o.sesudah = dk.muat(Router.q).concat(dk.susulan ? dk.susulan(Router.q) : []).slice(0, 6).map(function (x) { return [x[0], x[1] || {}]; });
      if (o.sesudah && o.sesudah.length < 6 && Sesi.me && Sesi.me.admin && !o.sesudah.some(function (x) { return x[0] === 'badge.data'; })) o.sesudah.push(['badge.data', {}]);   // angka di menu ikut segar dalam panggilan yang sama
    }
    if (o.sesudah) req.payload._sesudah = o.sesudah;
    if (!BACA[action] && action !== 'batch') { req.payload._reqId = o.reqId || uid(12); req.payload._ua = navigator.userAgent.slice(0, 120); }
    if (!o.diam) Muat.mulai();
    var janji = this._kirim(req, o, 0).then(function (res) {
      if (!o.diam) Muat.selesai();
      var kini = sesi === Sesi.ke, tokenLama = kini && action !== 'auth.gantiSandi' && !o.ulangSesi && (!!Sesi.tukar || req.token !== Sesi.token);
      if (kini && action === 'auth.gantiSandi' && res.ok && res.data && res.data.token) Sesi.simpanToken(res.data.token);
      else if (res.tokenBaru && kini && req.token === Sesi.token) Sesi.simpanToken(res.tokenBaru);
      if (res.st) Jam.setel(res.st + Math.min(800, (res.ms || 0) / 4));
      if (res.ms != null) self.lastMs = res.ms;
      if (res.nq > 0) kurasNotif();
      if (!res.ok) {
        var er = res.error || {};
        // ditolak karena kata sandi baru saja diganti selagi permintaan ini di jalan: ulangi dengan sesi yang baru, jangan keluarkan orangnya
        if (tokenLama && action !== 'auth.login' && (er.code === 'AUTH_REQUIRED' || er.code === 'GANTI_SANDI')) return Promise.resolve(Sesi.tukar).then(function () { return self.panggil(action, payload, Object.assign({}, o, { ulangSesi: true })); });
        if (kini && er.code === 'AUTH_REQUIRED' && action !== 'auth.login') Sesi.berakhir(er.message);
        if (kini && er.code === 'GANTI_SANDI') Router.ke('#/ganti-sandi');
        if (kini && er.reason === 'AKSES_PERAN') Sesi.segarkanBoot();
        throw new ApiError(er.code, er.message, er.fields, er.reason);
      }
      if (kini && !BACA[action] && action !== 'batch' && !o.tanpaSegar) Data.setelahTulis(o.sesudah, res.sesudah);
      return o.lengkap ? res : res.data;
    }, function (err) {
      if (!o.diam) Muat.selesai();
      throw err instanceof ApiError ? err : new ApiError('JARINGAN', (err && err.message) || 'Koneksi gagal.');
    });
    if (action === 'auth.gantiSandi') { var beres = function () { Sesi.tukar = null; }; Sesi.tukar = janji.then(beres, beres); }
    return janji;
  },
  _kirim: function (req, o, coba) {
    var self = this, bolehUlang = !o.sekali && (BACA[req.action] || req.action === 'batch' || !!req.payload._reqId), body = JSON.stringify(req);
    var p;
    if (MODE_DEMO) p = DEMO.post(body);
    else {
      var ctrl = window.AbortController ? new AbortController() : null;
      var batas = setTimeout(function () { if (ctrl) ctrl.abort(); }, o.batasMs || (BACA[req.action] ? 30000 : 60000));
      p = fetch(CFG.GAS_API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: body, redirect: 'follow', signal: ctrl ? ctrl.signal : undefined })
        .then(function (r) { clearTimeout(batas); if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
        .then(function (t) { try { return JSON.parse(t); } catch (e) { throw new Error('Respons server bukan JSON. Periksa URL /exec dan akses "Anyone".'); } }, function (e) { clearTimeout(batas); throw e; });
    }
    return p.then(function (res) {
      if (self.putus) { self.putus = false; Shell.statusJaringan(); }
      if (res.v) self.versiServer = res.v;
      Luring.tersambung();
      lengkapi(req.action, res);
      if (req.action === 'batch' && res.ok) (res.data || []).forEach(function (r, n) { lengkapi((req.payload.calls[n] || {}).action, r); });
      (res.sesudah || []).forEach(function (r, n) { lengkapi((req.payload._sesudah && req.payload._sesudah[n] || [])[0], r); });
      if (!res.ok && res.error && res.error.code === 'SERVER_BUSY' && coba < 3) return jeda(700 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
      return res;
    }, function (err) {
      if (bolehUlang && coba < 2 && navigator.onLine !== false) return jeda(800 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
      self.putus = true; Shell.statusJaringan();
      throw new ApiError('JARINGAN', err && err.name === 'AbortError' ? 'Server tidak merespons. Coba lagi.' : navigator.onLine === false ? 'Tidak ada koneksi internet.' : 'Tidak dapat terhubung ke server.');
    });
  },
  hangatkan: function (lingkup) {
    if (MODE_DEMO) return;
    try { var k = 'warm_' + lingkup, t = +sessionStorage.getItem(k) || 0; if (Date.now() - t < 240000) return; sessionStorage.setItem(k, Date.now());
      fetch(CFG.GAS_API_URL + '?w=' + lingkup, { mode: 'no-cors' }).catch(function () { }); } catch (e) { }
  }
};
var kurasNotif = debounce(function () { API.panggil('notif.kuras', {}, { diam: true, tanpaSegar: true }).catch(function () { }); }, 600);

/* ---------- Data: SWR + dedupe + epoch + batcher + prefetch + simpan sesi ---------- */
var Data = {
  c: {}, inflight: {}, epoch: 0, dipakai: {}, antre: null, SEGAR: 30000,
  kunci: function (a, p) { return a + '|' + JSON.stringify(p || {}); },
  ambil: function (a, p, o) {
    o = o || {}; var k = this.kunci(a, p), e = this.c[k], segar = o.ttl == null ? this.SEGAR : o.ttl;
    this.dipakai[k] = 1;
    if (e && !o.paksa && (!e.tulis || (Shell.putus() && Luring.LEWAT.test(k)))) { if (e.basi || Date.now() - e.t > segar) this._jaringan(a, p, k, true); return Promise.resolve(e.d); }
    var self = this, j = this._jaringan(a, p, k, false, o.paksa);
    return e && Luring.LEWAT.test(k) ? j.catch(function (er) { if (er.code !== 'JARINGAN' || self.c[k] !== e) throw er; return e.d; }) : j;   // sinyal hilang sesudah menyimpan sesuatu: salinan lama lebih berguna daripada layar galat
  },
  _jaringan: function (a, p, k, latar, segarServer) {
    var self = this, ep = this.epoch, sesi = Sesi.ke;
    if (this.inflight[k]) return this.inflight[k];
    var pr = this._antre(a, segarServer ? Object.assign({ _fresh: true }, p) : p, latar).then(function (d) {
      if (sesi !== Sesi.ke) return d;   // milik akun sebelumnya: jangan masuk ke simpanan akun sekarang
      delete self.inflight[k];
      if (ep !== self.epoch && latar) return d;
      var lama = self.c[k], h = hashData(d);
      self.c[k] = { d: d, t: Date.now(), h: h };
      self.simpanSesi();
      if (latar && lama && lama.h !== h && self.dipakai[k]) Router.segarkanDiam();
      return d;
    }, function (er) { if (sesi === Sesi.ke) delete self.inflight[k]; if (latar) return null; throw er; });
    this.inflight[k] = pr; return pr;
  },
  _antre: function (a, p, diam) {
    var self = this;
    return new Promise(function (ok, gagal) {
      if (!self.antre) { self.antre = []; setTimeout(function () { self._kirimAntre(); }, 0); }
      self.antre.push({ a: a, p: p, ok: ok, gagal: gagal, diam: diam });
    });
  },
  _kirimAntre: function () {
    var q = this.antre; this.antre = null;
    while (q && q.length) {
      var paket = q.splice(0, 10), sesi = Sesi.ke, tokenKirim = Sesi.token;
      if (paket.length === 1) { var j = paket[0]; API.panggil(j.a, j.p, { diam: j.diam }).then(j.ok, j.gagal); continue; }
      (function (paket) {
        API.panggil('batch', { calls: paket.map(function (j) { return { action: j.a, payload: j.p }; }) }, { diam: paket.every(function (j) { return j.diam; }) }).then(function (hasil) {
          paket.forEach(function (j, i) {
            var r = hasil[i] || {};
            var kini = sesi === Sesi.ke;
            if (r.tokenBaru && kini && tokenKirim === Sesi.token) Sesi.simpanToken(r.tokenBaru);
            if (r.ok) j.ok(r.data);
            else { var er = r.error || {}; if (kini && er.code === 'AUTH_REQUIRED' && (Sesi.tukar || tokenKirim !== Sesi.token)) { Promise.resolve(Sesi.tukar).then(function () { return API.panggil(j.a, j.p, { diam: j.diam, ulangSesi: true }); }).then(j.ok, j.gagal); return; } if (kini && er.code === 'AUTH_REQUIRED') Sesi.berakhir(er.message); if (kini && er.reason === 'AKSES_PERAN') Sesi.segarkanBoot(); j.gagal(new ApiError(er.code, er.message, er.fields, er.reason)); }
          });
        }, function (er) { paket.forEach(function (j) { j.gagal(er); }); });
      })(paket);
    }
  },
  setelahTulis: function (minta, hasil) {
    this.epoch++; var c = this.c, self = this;
    Object.keys(c).forEach(function (k) { c[k].basi = true; c[k].tulis = true; });
    (hasil || []).forEach(function (r, i) { var q = minta && minta[i]; if (r && r.ok && q) self.c[self.kunci(q[0], q[1])] = { d: r.data, t: Date.now(), h: hashData(r.data) }; if (r && r.ok && q && q[0] === 'badge.data') Polling.lencana(r.data); });
  },
  hapusSemua: function () { this.c = {}; this.inflight = {}; this.dipakai = {}; this.epoch++; try { sessionStorage.removeItem('swr_' + Sesi.uid); } catch (e) { } },
  prefetch: function (daftar, segera) {
    var self = this, f = function () { daftar.forEach(function (x) { var k = self.kunci(x[0], x[1]); if (!self.c[k] && !self.inflight[k]) self._jaringan(x[0], x[1] || {}, k, true); }); };
    if (segera) f(); else if (window.requestIdleCallback) requestIdleCallback(f, { timeout: 2500 }); else setTimeout(f, 900);
  },
  segarkan: function (daftar) { var self = this; daftar.forEach(function (x) { var k = self.kunci(x[0], x[1]); if (!self.inflight[k]) self._jaringan(x[0], x[1] || {}, k, true); }); },
  TAK_DISIMPAN: /^(absen\.foto|pengajuan\.lampiran|kunjungan\.foto|klaim\.bukti|gaji\.|slip\.|dokumen\.|kontak\.|sp\.|pinjaman\.|lapor\.)/,   // foto terlalu besar; data gaji, pinjaman, pajak, dokumen, kontak darurat, dan surat peringatan tidak boleh tertinggal di perangkat
  simpanSesi: debounce(function () { try { var o = {}; Object.keys(Data.c).sort(function (a, b) { return Data.c[b].t - Data.c[a].t; }).slice(0, 30).forEach(function (k) { if (!Data.TAK_DISIMPAN.test(k)) o[k] = Data.c[k]; }); sessionStorage.setItem('swr_' + Sesi.uid, JSON.stringify(o)); } catch (e) { } Luring.potret(); }, 1200),
  pulihkanSesi: function () { try { var o = JSON.parse(sessionStorage.getItem('swr_' + Sesi.uid) || '{}'); Object.keys(o).forEach(function (k) { o[k].basi = true; lengkapi(k.split('|')[0], { ok: true, data: o[k].d }); Data.c[k] = o[k]; }); } catch (e) { } }
};
function Q(a, p, o) { return Data.ambil(a, p || {}, o); }
function T(a, p, o) { return API.panggil(a, p || {}, o); }
var Foto = { c: {}, ambil: function (p) { var k = JSON.stringify(p); if (this.c[k]) return Promise.resolve(this.c[k]); var self = this; return Q('absen.foto', p, { ttl: 3600e3 }).then(function (d) { self.c[k] = d.url; return d.url; }); } };

/* ---------- Perangkat (device binding ringan) ---------- */
var Perangkat = {
  id: function () { var v = null; try { v = localStorage.getItem('sa_dev'); if (!v) { v = 'dv-' + uid(32); localStorage.setItem('sa_dev', v); } } catch (e) { v = 'dv-sementara-' + uid(20); } return v; },
  model: function () {
    var ua = navigator.userAgent, m;
    if ((m = ua.match(/Android [\d.]+; ([^;)]+)/))) return 'Android · ' + m[1].replace(/ Build.*/, '').trim();
    if (/iPhone/.test(ua)) return 'iPhone · iOS ' + ((ua.match(/OS (\d+)_/) || [])[1] || '');
    if (/iPad/.test(ua)) return 'iPad'; if (/Windows/.test(ua)) return 'Windows · ' + (/Edg\//.test(ua) ? 'Edge' : /Chrome/.test(ua) ? 'Chrome' : 'Peramban');
    if (/Mac OS/.test(ua)) return 'Mac · ' + (/Chrome/.test(ua) ? 'Chrome' : /Safari/.test(ua) ? 'Safari' : 'Peramban'); if (/Linux/.test(ua)) return 'Linux · ' + (/Chrome/.test(ua) ? 'Chrome' : /Firefox/.test(ua) ? 'Firefox' : 'Peramban'); return 'Perangkat lain';
  },
  info: function () { return { id: this.id(), model: this.model(), ua: navigator.userAgent.slice(0, 160), webdriver: !!navigator.webdriver, layar: screen.width + 'x' + screen.height }; }
};

/* ============================================================
   SESI & BOOT
   ============================================================ */
var Sesi = {
  token: '', uid: '', boot: null, me: null, tukar: null, ke: 0,   // tukar: ganti sandi yang sedang berjalan. ke: nomor sesi. Jawaban server untuk sesi sebelumnya tidak boleh mengubah sesi sekarang
  _uidDari: function (t) { try { var b = String(t).split('.')[0].replace(/-/g, '+').replace(/_/g, '/'); while (b.length % 4) b += '='; return JSON.parse(atob(b)).u || ''; } catch (e) { return ''; } },
  muat: function () { try { this.token = Gudang.getItem('sa_token') || ''; } catch (e) { } this.uid = this.token ? this._uidDari(this.token) : ''; return !!this.token; },
  simpanToken: function (t) { this.token = t; try { Gudang.setItem('sa_token', t); } catch (e) { } },
  simpan: function (t) { this.ke++; this.simpanToken(t); this.uid = this._uidDari(t); },
  hapus: function () {
    Luring.lupakan(); Data.hapusSemua(); try { Gudang.removeItem('sa_token'); sessionStorage.removeItem('boot_' + this.uid); Object.keys(sessionStorage).forEach(function (k) { if (/^(swr_|boot_|hst)/.test(k)) sessionStorage.removeItem(k); }); } catch (e) { }
    this.token = ''; this.uid = ''; this.boot = null; this.me = null; this.ke++; HST = {}; Router.seq++;   // halaman yang masih dimuat untuk akun tadi tidak jadi digambar
  },
  berakhir: function (pesan) { if (!this.token) return; if (TAB_DEMO) return Demo.keluar(); this.hapus(); Toast.peringatan(pesan || 'Sesi berakhir. Silakan masuk kembali.'); Router.ke('#/login'); },
  bootTersimpan: function () { try { return JSON.parse(sessionStorage.getItem('boot_' + this.uid) || 'null'); } catch (e) { return null; } },
  terapkanBoot: function (b, salinan) {   // salinan: dari simpanan, jadi jam server di dalamnya sudah lewat
    this.boot = b; this.me = b.me; if (salinan) Jam.pulih(); else { Jam.setel(b.server.waktu); Luring.catat({ boot: b }); NotifHP.selaras(); } Jam.zona = b.server.zona || 'Asia/Jakarta'; FotoContoh.dariBoot(b);
    try { sessionStorage.setItem('boot_' + this.uid, JSON.stringify(b)); Gudang.setItem('sa_admin', b.me.admin ? '1' : '0'); } catch (e) { }
    if (b.me.admin && !window.HalAdmin) muatSkrip('js/admin.js').catch(function () { });
    siapkanOperasional(b.menu); Kabar.jadwalkan(4000);
  },
  muatBoot: function () { var self = this; return API.panggil('auth.boot', {}, { diam: true }).then(function (b) { self.terapkanBoot(b); return b; }); },
  segarkanBoot: debounce(function () { if (!Sesi.token) return; var t = +sessionStorage.getItem('sa_sb') || 0; if (Date.now() - t < 15000) return; sessionStorage.setItem('sa_sb', Date.now());
    API.panggil('auth.boot', { _fresh: true }, { diam: true }).then(function (b) { Sesi.terapkanBoot(b); Shell.gambarMenu(); if (!Router.boleh(Router.kini)) Router.ke('#/' + halamanAwal()); }).catch(function () { }); }, 300),
  masuk: function (id, sandi) { return this.masukLewat('auth.login', { id: id, sandi: sandi }); },
  /** auth.login atau auth.pulihkan (lupa sandi): keduanya menjawab dengan token */
  masukLewat: function (aksi, isian) {
    Data.hapusSemua();
    var tujuan = halamanAwal(true), def = Halaman[tujuan], muat = def && def.muat ? def.muat({}) : [];
    // desktop: sertakan data dashboard (admin) & beranda sekaligus → login sampai halaman awal = 1 panggilan
    if (window.innerWidth >= 1024 && tujuan !== 'dashboard') muat = [['dash.data', { tanggal: '', id_cabang: '' }], ['ref.data', {}]].concat(Halaman.beranda.muat({}));
    return T(aksi, Object.assign({ _ua: navigator.userAgent.slice(0, 120) }, isian), { lengkap: true, sesudah: [['auth.boot', {}]].concat(muat), tanpaSegar: true }).then(function (res) {
      Sesi.simpan(res.data.token);
      (res.sesudah || []).forEach(function (r, i) { var q = [['auth.boot', {}]].concat(muat)[i]; if (r && r.ok && i > 0) Data.c[Data.kunci(q[0], q[1])] = { d: r.data, t: Date.now(), h: hashData(r.data) }; });
      var boot = res.sesudah && res.sesudah[0];
      if (!boot || !boot.ok) return Sesi.muatBoot();
      Sesi.terapkanBoot(boot.data); Data.simpanSesi(); return boot.data;
    });
  },
  keluar: function () { if (TAB_DEMO) return Demo.keluar(); NotifHP.lepas(); this.hapus(); Router.ke('#/login'); },
  /** tanya dulu bila keluar sekarang merugikan: ada absen yang belum terkirim, atau tidak ada sinyal untuk masuk lagi */
  mintaKeluar: function (selalu) {
    if (TAB_DEMO) return Demo.keluar();
    var n = Luring.menunggu().length, putus = Shell.putus(), ist = !n && Istirahat.antre().length, p = (ist ? '<b>Catatan istirahat Anda belum terkirim.</b> Tetap tersimpan di HP ini, tetapi baru dikirim setelah Anda masuk lagi. ' : n ? '<b>' + n + ' absen belum terkirim.</b> Absen itu tetap tersimpan di HP ini, tetapi baru dikirim setelah Anda masuk lagi. ' : '') + (putus ? 'Sekarang tidak ada sinyal, jadi Anda belum bisa masuk lagi sampai ada internet.' : 'Anda perlu masuk kembali untuk absen berikutnya.');
    if (!n && !ist && !putus && !selalu) return this.keluar();
    konfirmasi('Keluar dari aplikasi?', p, { label: 'Keluar', bahaya: !!(n || ist) }).then(function (y) { if (y) Sesi.keluar(); });
  },
  boleh: function (menu) { return !!(this.boot && this.boot.menu.indexOf(menu) > -1); },
  akses: function (fitur) { var a = this.me && this.me.akses; if (this.me && this.me.role === 'SUPERADMIN') return 'crud'; return a ? (a[fitur] || 'tidak') : null; },
  /** boleh menulis di fitur: pakai akses khusus bila diatur, jika tidak pakai daftar peran bawaan */
  bolehUbah: function (fitur, peranBawaan) { var lv = this.akses(fitur); if (lv) return lv === 'crud'; return peranBawaan.indexOf(this.me.role) > -1; }
};
function halamanAwal(tebak) {
  var me = Sesi.me;
  if (!me) { var adm = false; try { adm = Gudang.getItem('sa_admin') === '1'; } catch (e) { } return adm && window.innerWidth >= 1024 && Halaman.dashboard ? 'dashboard' : 'beranda'; }
  if (me.admin && Sesi.boleh('dashboard') && window.innerWidth >= 1024) return 'dashboard';
  return 'beranda';
}

/* ============================================================
   ROUTER INSTAN (skeleton hanya bila > 90 ms, penjaga seq)
   ============================================================ */
var Halaman = {}, HST = {};
var MENU_UI = {
  beranda: ['Beranda', 'home'], absen: ['Absen', 'scan-face'], riwayat: ['Riwayat', 'history'], jadwal: ['Jadwal Saya', 'calendar-days'], pengajuan: ['Pengajuan', 'file-text'], profil: ['Profil', 'circle-user-round'],
  kunjungan: ['Kunjungan', 'route'], klaim: ['Klaim Biaya', 'receipt'], pinjaman: ['Pinjaman', 'hand-coins'], 'pinjaman-tim': ['Pinjaman Karyawan', 'hand-coins'], slip: ['Slip Gaji', 'wallet'], dokumen: ['Dokumen', 'folder-lock'], 'dokumen-tim': ['Dokumen Karyawan', 'folder-lock'], surat: ['Surat dari HRD', 'mail'], peringatan: ['Surat Peringatan', 'file-warning'], kabar: ['Pengumuman', 'megaphone'], 'kunjungan-tim': ['Kunjungan Tim', 'route'], 'klaim-tim': ['Klaim Tim', 'receipt'], penggajian: ['Penggajian', 'wallet'], lapor: ['Lapor Pajak & BPJS', 'file-spreadsheet'],
  dashboard: ['Dashboard', 'layout-dashboard'], monitoring: ['Monitoring Absensi', 'monitor-check'], kecurigaan: ['Pusat Kecurigaan', 'shield-alert'], persetujuan: ['Persetujuan', 'check-check'], 'kalender-tim': ['Kalender Cuti', 'calendar-range'],
  karyawan: ['Karyawan', 'users'], organisasi: ['Departemen & Cabang', 'building-2'], 'jadwal-kerja': ['Jadwal Kerja', 'calendar-clock'], perangkat: ['Perangkat & Wajah', 'smartphone'],
  laporan: ['Laporan', 'file-bar-chart'], scan: ['Pos Scan QR', 'scan-line'], 'rekap-scan': ['Rekap Scan QR', 'clipboard-list'], pengumuman: ['Kirim Pengumuman', 'send'],
  pengaturan: ['Pengaturan', 'settings'], 'hak-akses': ['Hak Akses', 'key-round'], audit: ['Audit Log', 'scroll-text'], migrasi: ['Migrasi Data', 'database']
};
var GRUP_UI = [['saya', 'Absensi Saya', ['beranda', 'riwayat', 'jadwal', 'pengajuan', 'kunjungan', 'klaim', 'pinjaman', 'slip', 'dokumen', 'surat', 'kabar', 'profil']], ['pantau', 'Monitoring', ['dashboard', 'monitoring', 'kunjungan-tim', 'kecurigaan', 'persetujuan', 'kalender-tim']],
  ['gaji', 'Biaya & Gaji', ['klaim-tim', 'pinjaman-tim', 'penggajian', 'lapor']],
  ['data', 'Data Master', ['karyawan', 'dokumen-tim', 'peringatan', 'organisasi', 'jadwal-kerja', 'perangkat']], ['laporan', 'Laporan & Scan', ['laporan', 'scan', 'rekap-scan']], ['sistem', 'Sistem', ['pengumuman', 'pengaturan', 'hak-akses', 'audit', 'migrasi']]];
var HAL_ADMIN = ['dashboard', 'monitoring', 'kecurigaan', 'persetujuan', 'karyawan', 'organisasi', 'jadwal-kerja', 'perangkat', 'laporan', 'rekap-scan', 'pengumuman', 'pengaturan', 'hak-akses', 'audit', 'migrasi', 'scan', 'kunjungan-tim', 'klaim-tim', 'penggajian', 'kalender-tim', 'dokumen-tim', 'peringatan', 'pinjaman-tim', 'lapor'];
var HAL_OPERASIONAL = ['kunjungan', 'klaim', 'slip', 'kunjungan-tim', 'klaim-tim', 'penggajian', 'lapor'], HAL_DOKUMEN = ['dokumen', 'dokumen-tim'], HAL_PERINGATAN = ['surat', 'peringatan'], HAL_PINJAMAN = ['pinjaman', 'pinjaman-tim'];
/* skrip yang masih perlu dimuat sebelum halaman ini bisa tampil; halaman tim memakai alat dari admin.js, jadi urutannya penting */
function skripHalaman(id) { return [HAL_ADMIN.indexOf(id) > -1 && !window.HalAdmin && 'js/admin.js', HAL_OPERASIONAL.indexOf(id) > -1 && !window.HalOperasional && 'js/operasional.js', HAL_DOKUMEN.indexOf(id) > -1 && !window.HalDokumen && 'js/dokumen.js', HAL_PERINGATAN.indexOf(id) > -1 && !window.HalPeringatan && 'js/peringatan.js', HAL_PINJAMAN.indexOf(id) > -1 && !window.HalPinjaman && 'js/pinjaman.js', id === 'lapor' && !window.HalLapor && 'js/lapor.js'].filter(Boolean); }
/* dimuat saat senggang supaya ketukan pertama ke Kunjungan, Klaim, atau Slip langsung terbuka, dan tetap ada saat sinyal hilang */
var siapkanOperasional = debounce(function (menu) {
  if (window.HalOperasional || (navigator.connection && navigator.connection.saveData) || !(menu || []).some(function (m) { return HAL_OPERASIONAL.indexOf(m) > -1; })) return;
  muatSkrip('js/operasional.js').catch(function () { });
}, 3000);
var Router = {
  seq: 0, kini: '', q: {}, _sk: null,
  daftar: function (id, def) { Halaman[id] = def; },
  urai: function (h) { h = (h || location.hash || '').replace(/^#\/?/, ''); var bag = h.split('?'), q = {}; (bag[1] || '').split('&').forEach(function (x) { if (!x) return; var kv = x.split('='); q[decodeURIComponent(kv[0])] = decodeURIComponent(kv[1] || ''); }); return { id: bag[0] || '', q: q }; },
  ke: function (h) { if (location.hash === h) this.tampilkan(); else location.hash = h; },
  boleh: function (id) { return ['login', 'ganti-sandi', 'daftar-wajah'].indexOf(id) > -1 || Sesi.boleh(id); },
  tampilkan: function (opsi) {
    opsi = opsi || {};
    var u = this.urai(), id = u.id, self = this;
    if (!Sesi.token) { if (id !== 'login') { location.replace('#/login'); return; } return Login.tampil(); }
    if (id === 'login' || !id) { location.replace('#/' + halamanAwal()); return; }
    if (Sesi.me && Sesi.me.wajib_ganti_sandi && id !== 'ganti-sandi') { if (this.kini === 'ganti-sandi') Toast.info('Ganti kata sandi awal dulu. Setelah tersimpan, semua menu terbuka.'); location.replace('#/ganti-sandi'); return; }
    if (!this.boleh(id)) { Toast.peringatan('Menu tidak tersedia untuk akun Anda.'); location.replace('#/' + halamanAwal()); return; }
    var def = Halaman[id], perlu = opsi.dimuat ? [] : skripHalaman(id);
    if (perlu.length) {
      Shell.pastikan(); Muat.mulai();
      perlu.reduce(function (p, s) { return p.then(function () { return muatSkrip(s); }); }, Promise.resolve()).then(function () { Muat.selesai(); self.tampilkan(Object.assign({}, opsi, { dimuat: 1 })); }, function (e) { Muat.selesai(); Toast.galat(pesanGalat(e)); }); return;
    }
    if (!def) { location.replace('#/' + halamanAwal()); return; }
    Shell.pastikan();
    var pindah = this.kini !== id || JSON.stringify(this.q) !== JSON.stringify(u.q);
    if (!opsi.diam && this._defKini && this._defKini.keluar) { try { this._defKini.keluar(); } catch (e) { } }
    if (pindah && !opsi.diam && this.kini && this.kini !== id) this.sebelumnya = this.kini;
    this._defKini = def; this.kini = id; this.q = u.q;
    var seq = ++this.seq, el = document.createElement('div'); el.className = 'isi-hal';
    var antrNanti = [];
    var ctx = { id: id, q: u.q, el: el, st: HST[id] = HST[id] || {}, basi: function () { return seq !== self.seq; }, nanti: function (fn) { antrNanti.push(fn); },
      aksi: function (peta) { el.addEventListener('click', function (e) { var t = e.target.closest('[data-aksi]'); if (t && el.contains(t) && peta[t.dataset.aksi]) { e.preventDefault(); peta[t.dataset.aksi](t, e); } }); },
      on: function (ev, sel, fn) { el.addEventListener(ev, function (e) { var t = e.target.closest(sel); if (t && el.contains(t)) fn(t, e); }); },
      data: function () { return Promise.all((def.muat ? def.muat(u.q, ctx) : []).map(function (x) { return Q(x[0], x[1], x[2]); })); },
      // data pelengkap (def.susulan): halaman tampil dulu, bagian ini menyusul. Yang gagal menjadi null, halaman tetap jalan.
      susulan: function () { return Promise.all(def.susulan(u.q).map(function (x) { return Q(x[0], x[1], x[2]).catch(function () { return null; }); })); },
      muatUlang: function () { self.muatUlang(); } };
    Shell.aktifkan(id, def);
    if (def.penuh) { def.render(ctx); return; }
    var isi = $('#isi');
    clearTimeout(this._sk);
    if (!opsi.diam && pindah) this._sk = setTimeout(function () { if (seq === self.seq) { isi.innerHTML = '<div class="isi-hal">' + kerangka(def.kerangka || 'kartu') + '</div>'; } }, 90);
    var gulir = opsi.diam ? window.scrollY : 0;
    var selesai = function () {
      if (seq !== self.seq) return; clearTimeout(self._sk);
      if (opsi.diam) el.style.animation = 'none';
      var h1 = el.querySelector('.kepala-hal h1'); if (h1 && h1.textContent === $('#judul-hal').textContent) h1.classList.add('judul-sama');   // di HP judul ini sudah tertulis di kepala aplikasi
      isi.innerHTML = ''; isi.appendChild(el); rapikanGeser(el);
      if (opsi.diam) window.scrollTo(0, gulir); else if (pindah) window.scrollTo(0, 0);
      antrNanti.forEach(function (f) { try { f(); } catch (e) { console.error(e); } });
    };
    var hasil;
    try { hasil = def.render(ctx); } catch (e) { hasil = Promise.reject(e); }
    Promise.resolve(hasil).then(selesai, function (e) {
      if (seq !== self.seq) return; clearTimeout(self._sk); console.error(e);
      if (opsi.diam) return;
      el.innerHTML = '<div class="kartu">' + kosong('wifi-off', 'Gagal memuat halaman', pesanGalat(e), '<button class="btn btn-primer" data-aksi="ulang">' + ikon('rotate-ccw') + 'Coba lagi</button>') + '</div>';
      ctx.aksi({ ulang: function () { self.muatUlang(); } }); selesai();
    });
    if (def.muat) {                               // prefetch menu tetangga setelah render
      Data.prefetch(menuPrefetch());
    }
  },
  segarkanDiam: debounce(function () { if (!Sesi.token || _tumpukan.length || $('#isi form[data-ubah]')) return;   // isian yang belum disimpan tidak ditimpa
    var d = Halaman[Router.kini]; if (d && !d.penuh && !d.tanpaSegarDiam) Router.tampilkan({ diam: true }); }, 120),
  muatUlang: function () { var isi = $('#isi .isi-hal'); if (isi) isi.classList.add('redupkan'); this.tampilkan({ diam: true }); }
};
function menuPrefetch() {
  var out = [], menu = ((Sesi.boot && Sesi.boot.menu) || []).slice();
  if (Sesi.me && Sesi.me.admin) menu.sort(function (a, b) { var ia = HAL_ADMIN.indexOf(a), ib = HAL_ADMIN.indexOf(b); return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib); });
  menu.filter(function (m) { return m !== Router.kini && m !== 'scan' && m !== 'laporan'; }).slice(0, 5).forEach(function (m) { var d = Halaman[m]; if (d && d.muat && !d.tanpaPrefetch) out = out.concat(d.muat({})); });
  return out;
}
var _niat = {};
['mouseover', 'touchstart', 'focusin'].forEach(function (ev) {
  document.addEventListener(ev, function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#/"]'); if (!a || !Sesi.token) return;
    var u = Router.urai(a.getAttribute('href')), d = Halaman[u.id]; if (!d || !d.muat || Date.now() - (_niat[u.id] || 0) < 30000) return;
    _niat[u.id] = Date.now(); Data.prefetch(d.muat(u.q), true);
  }, { passive: true });
});
window.addEventListener('hashchange', function () { if (_tumpukan.length) _tumpukan.slice().forEach(function (p) { p.tutup(); }); Router.tampilkan(); });

/* ---------- Baris yang digeser menyamping (tab, chip, kartu shift) ---------- */
/* Pilihan yang aktif selalu digulir ke tampilan, dan tepi yang masih menyimpan isi dibuat memudar supaya terlihat bisa digeser. */
var GESER = '.tab-garis, .baris-chip, .kisi-shift';
function tandaiGeser(w) {
  var sisa = w.scrollWidth - w.clientWidth;
  w.classList.toggle('lagi-kanan', sisa - w.scrollLeft > 4); w.classList.toggle('lagi-kiri', sisa > 4 && w.scrollLeft > 4);
}
function rapikanGeser(akar) {
  $$(GESER, akar).forEach(function (w) {
    var a = w.querySelector('.aktif'), r = w.getBoundingClientRect(), ra = a && a.getBoundingClientRect();
    if (a && w.scrollWidth > w.clientWidth + 1) w.scrollLeft += ra.left - r.left - (w.clientWidth - ra.width) / 2;
    tandaiGeser(w); w.addEventListener('scroll', function () { tandaiGeser(w); }, { passive: true });
  });
}
window.addEventListener('resize', debounce(function () { $$(GESER + ', .pakai-ringkas thead tr').forEach(tandaiGeser); }, 150));

/* ---------- Kerangka muat & kosong ---------- */
function kerangka(tipe) {
  var t = function (w) { return '<div class="skel skel-teks" style="width:' + w + '"></div>'; };
  if (tipe === 'dashboard') return '<div class="skel skel-judul"></div><div class="skel" style="height:128px;border-radius:20px"></div><div class="kisi kisi-tindak" style="margin-top:16px"><div class="skel" style="height:420px;border-radius:20px"></div><div class="skel" style="height:420px;border-radius:20px"></div></div>';
  if (tipe === 'tabel') return '<div class="skel skel-judul"></div><div class="kartu kartu-isi">' + t('30%') + '<div style="height:12px"></div>' + '<div class="skel skel-baris"></div>'.repeat(7) + '</div>';
  if (tipe === 'beranda') return '<div class="hal-beranda"><div class="sapa-kepala"><div class="skel" style="width:48px;height:48px;border-radius:16px"></div><div style="flex:1">' + t('60%') + t('40%') + '</div></div><div class="kisi-beranda"><div class="kol"><div class="skel" style="height:250px;border-radius:28px"></div></div><div class="kol"><div class="skel" style="height:170px;border-radius:20px"></div><div class="skel" style="height:130px;border-radius:20px"></div></div></div></div>';
  return '<div class="hal-sempit"><div class="skel skel-judul"></div><div class="kartu kartu-isi">' + t('80%') + t('60%') + t('70%') + '</div><div class="kartu kartu-isi" style="margin-top:16px">' + t('50%') + t('90%') + t('40%') + '</div></div>';
}
function kosong(ik, judul, pesan, aksi) {
  return '<div class="kosong"><svg class="ilus" viewBox="0 0 132 100" fill="none" aria-hidden="true"><circle class="ilus-latar" cx="66" cy="50" r="44"/><rect class="ilus-kertas" x="38" y="26" width="56" height="48" rx="10" stroke-width="1.5"/>' +
    '<path class="ilus-baris" d="M48 42h36M48 52h24M48 62h30" stroke-width="3" stroke-linecap="round"/></svg>' +
    '<h2>' + esc(judul) + '</h2>' + (pesan ? '<p>' + esc(pesan) + '</p>' : '') + (aksi || '') + '</div>';
}

/* ---------- Pilihan tema (terang / gelap / ikuti sistem) ---------- */
function pilihTemaHtml() {
  var kini = window.Tema ? Tema.mode() : 'sistem';
  return '<div class="pilih-tema"><span class="label" id="label-tema">Tampilan</span><div class="segmen" role="group" aria-labelledby="label-tema">' + [['terang', 'Terang'], ['gelap', 'Gelap'], ['sistem', 'Ikuti sistem']].map(function (t) {
    return '<button type="button" data-aksi="tema" data-tema="' + t[0] + '" aria-pressed="' + (kini === t[0]) + '" class="' + (kini === t[0] ? 'aktif' : '') + '">' + t[1] + '</button>';
  }).join('') + '</div></div>';
}
function pilihTema(b) {
  if (!window.Tema) return; Tema.atur(b.dataset.tema);
  $$('[data-aksi=tema]').forEach(function (x) { var on = x.dataset.tema === b.dataset.tema; x.classList.toggle('aktif', on); x.setAttribute('aria-pressed', on); });
}
// grafik & warna berbasis token digambar ulang saat tema berganti
/* Ganti tema: gambar ulang diam-diam agar grafik ikut warna baru. Halaman yang memakai kamera (tanpaSegarDiam) tidak digambar ulang, warnanya cukup dari CSS. */
window.addEventListener('temaberubah', function () { if (Sesi.token && Shell.terpasang && !_tumpukan.length && !(Router._defKini && Router._defKini.tanpaSegarDiam)) Router.tampilkan({ diam: true }); });

/* ---------- Label isian: hubungkan <label> dengan kolomnya (for/id) ---------- */
var _idLabel = 0;
function sambungLabel(akar) {
  $$('.bidang > label:not([for]):not([data-grup])', akar || document).forEach(function (lab) {
    if (lab.querySelector('input, select, textarea')) return;                    // label pembungkus sudah terhubung
    var b = lab.parentElement, grup = b.querySelector('.hari-pilih, .grup-centang');
    if (grup) { if (!lab.id) lab.id = 'lbl-' + (++_idLabel); grup.setAttribute('role', 'group'); grup.setAttribute('aria-labelledby', lab.id); lab.dataset.grup = '1'; return; }
    var k = b.querySelector('input:not([type=hidden]):not([type=checkbox]):not([type=radio]), select, textarea'); if (!k) return;
    if (!k.id) k.id = 'isian-' + (++_idLabel);
    lab.htmlFor = k.id;
  });
}
if (window.MutationObserver) {
  var _antrLabel = false;
  new MutationObserver(function () { if (_antrLabel) return; _antrLabel = true; Promise.resolve().then(function () { _antrLabel = false; sambungLabel(document); }); })
    .observe(document.documentElement, { childList: true, subtree: true });
}

/* ============================================================
   SHELL: sidebar, topbar, navigasi bawah, status jaringan
   ============================================================ */
var Shell = {
  terpasang: false,
  pastikan: function () { if (!this.terpasang) this.gambar(); },
  gambar: function () {
    var app = $('#app'); this.terpasang = true;
    app.className = 'app' + (localStorage.getItem('sa_ciut') === '1' ? ' ciut' : '');
    // Merek ditulis sebagai teks: logo resmi belum diberikan (placeholder jujur, lihat DESIGN.md)
    app.innerHTML = '<aside class="sidebar" id="sidebar"><div class="merek"><span class="panjang">Smart Attendance</span><span class="singkat" aria-hidden="true">SA</span><small id="nama-pt"></small></div><nav id="nav-samping" aria-label="Menu utama"></nav>' +
      '<div class="kaki"><button type="button" class="pengguna" id="pengguna-kaki" aria-haspopup="dialog"><span class="avatar" id="av-kaki"></span><div style="min-width:0"><b id="nama-kaki" style="font-size:13px;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis"></b><small id="peran-kaki"></small></div></button></div></aside>' +
      '<div class="tirai" id="tirai"></div><div class="utama"><header class="topbar"><button class="btn btn-hantu btn-ikon" id="btn-menu" aria-label="Buka atau tutup menu">' + ikon('menu') + '</button>' +
      '<div class="judul-hal" id="judul-hal"></div>' + (MODE_DEMO ? '<span class="lencana l-info hanya-desktop" title="Data contoh, tersimpan di peramban ini saja">Demo</span>' : '') + '<span class="lencana l-netral hanya-desktop" id="jam-top" style="font-variant-numeric:tabular-nums"></span>' + tombolInstal() +
      '<button class="btn btn-hantu btn-ikon lonceng" id="btn-lonceng" aria-label="Notifikasi">' + ikon('bell') + '<span class="bdg" id="bdg-lonceng" hidden></span></button></header>' +
      '<div class="offline-bar" id="bar-offline" hidden>' + ikon('wifi-off', 'ik-k') + '<span>Tidak ada koneksi. Data yang tampil adalah salinan terakhir.</span></div>' + (MODE_DEMO ? Demo.bilah() : '') +
      '<main class="konten" id="isi"></main><footer class="kaki-app">Smart Attendance · versi ' + VERSI_APP + (MODE_DEMO ? ' · mode demo' : '') + '</footer></div><nav class="bawahnav" id="bawahnav" aria-label="Navigasi bawah"></nav>';
    $('#btn-menu').onclick = function () {
      if (window.innerWidth >= 1024) { app.classList.toggle('ciut'); localStorage.setItem('sa_ciut', app.classList.contains('ciut') ? '1' : '0'); return; }
      app.classList.toggle('laci'); if (app.classList.contains('laci')) { var m = $('#nav-samping .menu'); if (m) setTimeout(function () { m.focus(); }, 260); }
    };
    $('#tirai').onclick = function () { app.classList.remove('laci'); };
    // laci menu HP ditutup dengan Escape, fokus kembali ke tombol menu
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && app.classList.contains('laci') && !_tumpukan.length) { app.classList.remove('laci'); var b = $('#btn-menu'); if (b) b.focus(); } });
    $('#pengguna-kaki').onclick = Shell.menuPengguna;
    $('#btn-lonceng').onclick = Shell.panelNotif;
    if (MODE_DEMO) Demo.pasangBilah();
    $('#nav-samping').addEventListener('click', function (e) { if (e.target.closest('a')) app.classList.remove('laci'); });
    this.gambarMenu(); this.statusJaringan(); PWA.segar();
    clearInterval(this._jam); this._jam = setInterval(function () { var e = $('#jam-top'); if (e) e.textContent = jamLokal(Jam.sekarang(), Jam.zona) + ' ' + zonaSingkat(Jam.zona); }, 1000);
  },
  gambarMenu: function () {
    if (!this.terpasang || !Sesi.boot) return;
    var b = Sesi.boot, me = b.me, badge = b.badge || {}, menu = b.menu.filter(function (m) { return (m !== 'surat' || badge.surat_ada) && (m !== 'pinjaman' || badge.pinjaman_ada); }), kabar = Kabar.belum().length, html = '', pd = $('#demo-peran'); if (pd) pd.value = Demo.peran();
    // Sandi awal belum diganti: menu belum bisa dipakai, jadi jangan ditampilkan sebagai tautan yang tidak berfungsi.
    var wajibSandi = !!((Sesi.me && Sesi.me.wajib_ganti_sandi) || me.wajib_ganti_sandi);
    $('#app').classList.toggle('mode-sandi', wajibSandi);
    if (wajibSandi) {
      $('#nav-samping').innerHTML = '<p class="catatan-sandi">Menu akan muncul setelah kata sandi awal diganti.</p><div class="grup">Akun</div><button type="button" class="menu" data-keluar>' + ikon('log-out') + '<span class="teks-menu">Keluar</span></button>';
      $('#nav-samping [data-keluar]').onclick = function (e) { e.preventDefault(); Sesi.keluar(); };
      $('#bawahnav').innerHTML = '';
      $('#nama-kaki').textContent = me.nama; $('#peran-kaki').textContent = me.labelPeran || ''; this.avatarKaki(me.nama);
      return;
    }
    GRUP_UI.forEach(function (g) {
      var isi = g[2].filter(function (m) { return menu.indexOf(m) > -1; });
      if (!isi.length || (g[0] === 'saya' && !me.admin)) { if (g[0] === 'saya' && !me.admin) isi = g[2].filter(function (m) { return menu.indexOf(m) > -1 || (m !== 'kabar' && m !== 'dokumen' && m !== 'surat' && m !== 'pinjaman' && HAL_OPERASIONAL.indexOf(m) < 0); }); else return; }
      html += '<div class="grup">' + g[1] + '</div>' + isi.map(function (m) {
        var n = m === 'persetujuan' ? badge.persetujuan : m === 'kecurigaan' ? badge.kecurigaan : m === 'perangkat' ? badge.perangkat : m === 'klaim-tim' ? badge.klaim : m === 'penggajian' ? badge.gaji : m === 'kabar' ? kabar : m === 'pengajuan' ? badge.tukar : m === 'dokumen' ? badge.dokumen_ulang : m === 'dokumen-tim' ? badge.dokumen : m === 'surat' ? badge.surat : m === 'peringatan' ? badge.usulan_sp : m === 'pinjaman' ? badge.pinjaman_jawab : m === 'pinjaman-tim' ? (badge.pinjaman || 0) + (badge.pinjaman_cair || 0) : 0;
        return '<a class="menu" href="#/' + m + (m === 'penggajian' && badge.gaji_periode ? '?periode=' + badge.gaji_periode : '') + '" data-m="' + m + '" title="' + MENU_UI[m][0] + '">' + ikon(MENU_UI[m][1]) + '<span class="teks-menu">' + MENU_UI[m][0] + '</span>' + (n ? '<span class="bdg">' + n + '</span>' : '') + '</a>';
      }).join('');
    });
    html += '<div class="grup">Akun</div><button type="button" class="menu" data-keluar>' + ikon('log-out') + '<span class="teks-menu">Keluar</span></button>';
    $('#nav-samping').innerHTML = html;
    $('#nav-samping [data-keluar]').onclick = function (e) { e.preventDefault(); Sesi.mintaKeluar(true); };
    var adaLain = me.admin;
    $('#bawahnav').innerHTML = [['beranda', 'Beranda', 'home'], ['riwayat', 'Riwayat', 'history'], ['pengajuan', 'Pengajuan', 'file-text'], adaLain ? ['lainnya', 'Menu', 'layout-grid'] : ['profil', 'Profil', 'circle-user-round']].map(function (x) {
      var bdg = x[0] === 'lainnya' && (badge.persetujuan || badge.kecurigaan || badge.perangkat || badge.klaim || badge.gaji || badge.dokumen || badge.dokumen_ulang || badge.surat || badge.usulan_sp || badge.pinjaman_jawab || badge.pinjaman || badge.pinjaman_cair || kabar) || x[0] === 'pengajuan' && badge.tukar || x[0] === 'profil' && (badge.dokumen_ulang || badge.surat || badge.pinjaman_jawab) ? '<span class="bdg" aria-hidden="true"></span>' : '', isi = '<span class="pil">' + ikon(x[2]) + bdg + '</span>' + x[1];
      if (x[0] === 'lainnya') return '<button type="button" data-m="lainnya" aria-label="Menu lainnya' + (bdg ? ', ada tugas menunggu' : '') + '">' + isi + '</button>';
      return '<a href="#/' + x[0] + '" data-m="' + x[0] + '">' + isi + (bdg ? '<span class="sr">, ' + (x[0] === 'profil' ? (badge.surat ? 'ada surat dari HRD' : badge.pinjaman_jawab ? 'ada pinjaman yang perlu jawaban Anda' : 'ada dokumen yang perlu diunggah ulang') : 'ada ajakan tukar shift') + '</span>' : '') + '</a>';
    }).join('');
    var lain = $('#bawahnav [data-m=lainnya]'); if (lain) lain.onclick = function () { $('#app').classList.add('laci'); var m = $('#nav-samping .menu'); if (m) setTimeout(function () { m.focus(); }, 260); };
    $('#nama-pt').textContent = b.setting.NAMA_PERUSAHAAN || ''; try { Gudang.setItem('sa_pt', b.setting.NAMA_PERUSAHAAN || ''); } catch (e) { } $('#nama-kaki').textContent = me.nama; $('#peran-kaki').textContent = me.labelPeran + (me.departemen ? ' · ' + me.departemen : '');
    this.avatarKaki(me.nama);
    var tot = (badge.persetujuan || 0) + (badge.kecurigaan || 0) + (badge.perangkat || 0) + (badge.klaim || 0) + (badge.gaji || 0) + (badge.tukar || 0) + (badge.dokumen || 0) + (badge.dokumen_ulang || 0) + (badge.surat || 0) + (badge.usulan_sp || 0) + (badge.pinjaman_jawab || 0) + (badge.pinjaman || 0) + (badge.pinjaman_cair || 0) + kabar; $('#bdg-lonceng').hidden = !tot;
    this.aktifkan(Router.kini);
  },
  avatarKaki: function (nama) { var e = $('#av-kaki'); e.dataset.n = nama; e.innerHTML = isiAvatar(nama); },
  aktifkan: function (id, def) {
    if (!this.terpasang) return;
    $('#app').classList.toggle('di-beranda', id === 'beranda');
    $$('#nav-samping a.menu, #bawahnav a').forEach(function (a) { var on = a.dataset.m === id; a.classList.toggle('aktif', on); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    var j = (def && def.judul) || (MENU_UI[id] || [''])[0]; $('#judul-hal').textContent = j; document.title = j + ' · Smart Attendance';
  },
  putus: function () { return navigator.onLine === false || API.putus; },
  statusJaringan: function () {
    var b = $('#bar-offline'); if (!b) return; b.hidden = !this.putus();
    if (!b.hidden) $('span', b).textContent = Luring.bisa() ? 'Tidak ada sinyal. Anda tetap bisa absen.' : 'Tidak ada koneksi. Data yang tampil adalah salinan terakhir.';
  },
  menuPengguna: function () {
    var me = Sesi.me;
    Modal.buka({ judul: me.nama, isi: '<div class="baris" style="margin-bottom:12px">' + avatar(me.nama, 'besar') + '<div><b>' + esc(me.labelPeran) + '</b><div class="redup kecil">' + esc(me.jabatan || '') + (me.departemen ? ' · ' + esc(me.departemen) : '') + '</div><div class="redup kecil">NIK ' + esc(me.nik) + '</div></div></div>' + pilihTemaHtml(),
      kaki: '<button class="btn btn-garis" data-aksi="profil">' + ikon('circle-user-round') + 'Profil</button><button class="btn btn-bahaya" data-aksi="keluar">' + ikon('log-out') + 'Keluar</button>',
      aksi: { profil: function (b, e, m) { m.tutup(); Router.ke('#/profil'); }, keluar: function (b, e, m) { m.tutup(); Sesi.mintaKeluar(); }, tema: function (b) { pilihTema(b); } } });
  },
  panelNotif: function () {
    var b = (Sesi.boot && Sesi.boot.badge) || {}, baris = [];
    if (b.surat) baris.push(['surat?buka=1', 'mail', b.surat > 1 ? b.surat + ' surat dari HRD belum Anda baca' : 'Ada surat dari HRD untuk Anda', 'u-oranye']);
    if (b.pinjaman_jawab) baris.push(['pinjaman', 'hand-coins', 'Pengajuan pinjaman Anda perlu dijawab', 'u-oranye']);
    if (b.tukar) baris.push(['pengajuan', 'repeat', b.tukar + ' ajakan tukar shift menunggu jawaban Anda', 'u-kuning']);
    if (b.persetujuan) baris.push(['persetujuan', 'check-check', b.persetujuan + ' pengajuan menunggu keputusan Anda', 'u-kuning']);
    if (b.klaim) baris.push(['klaim-tim', 'receipt', b.klaim + ' klaim biaya menunggu keputusan Anda', 'u-kuning']);
    if (b.pinjaman) baris.push(['pinjaman-tim?tab=menunggu', 'hand-coins', b.pinjaman + ' pengajuan pinjaman menunggu keputusan Anda', 'u-kuning']);
    if (b.pinjaman_cair) baris.push(['pinjaman-tim?tab=berjalan', 'banknote', b.pinjaman_cair + ' pinjaman disetujui dan menunggu dicairkan', 'u-biru']);
    if (b.gaji) baris.push(['penggajian?periode=' + b.gaji_periode, 'wallet', 'Gaji ' + bulanIndo(b.gaji_periode) + (['OWNER', 'SUPERADMIN'].indexOf(Sesi.me.role) > -1 ? ' menunggu persetujuan Anda' : ' dikembalikan Owner') + (b.gaji > 1 ? ', dan ' + (b.gaji - 1) + ' bulan lain' : ''), 'u-kuning']);
    if (b.kecurigaan) baris.push(['kecurigaan', 'shield-alert', b.kecurigaan + ' absensi ditandai perlu ditinjau', 'u-oranye']);
    if (b.perangkat) baris.push(['perangkat', 'smartphone', b.perangkat + ' perangkat menunggu persetujuan', 'u-biru']);
    if (b.usulan_sp) baris.push(['peringatan?tab=usulan', 'file-warning', b.usulan_sp + ' usulan surat peringatan menunggu keputusan', 'u-kuning']);
    if (b.dokumen) baris.push(['dokumen-tim?tab=periksa', 'folder-lock', b.dokumen + ' dokumen karyawan perlu diperiksa', 'u-biru']);
    if (b.dokumen_ulang) baris.push(['dokumen', 'rotate-ccw', b.dokumen_ulang + ' dokumen Anda perlu diunggah ulang', 'u-oranye']);
    var kb = Kabar.belum(), satu = kb.length === 1 && Kabar.cari(kb[0]);
    if (kb.length) baris.push(['kabar' + (satu ? '?id=' + satu.id : ''), 'megaphone', satu ? satu.judul : kb.length + ' pengumuman belum dibaca', 'u-biru']);
    Modal.buka({ judul: 'Notifikasi', kaki: false, isi: (baris.length ? '<div class="daftar">' + baris.map(function (x) {
      return '<a href="#/' + x[0] + '" style="color:inherit"><span class="kpi" style="padding:0"><span class="ubin ' + x[3] + '">' + ikon(x[1]) + '</span></span><span class="isi"><b>' + esc(x[2]) + '</b><small>Ketuk untuk membuka</small></span>' + ikon('chevron-right', 'ik-k') + '</a>';
    }).join('') + '</div>' : kosong('bell', 'Semua beres', 'Tidak ada tugas yang menunggu Anda.')) + (Kabar.ada() ? '<a class="btn btn-garis btn-blok panel-kaki" href="#/kabar">' + ikon('megaphone') + 'Semua pengumuman</a>' : '') + (NotifHP.bisaDitawarkan() ? '<a class="btn btn-garis btn-blok panel-kaki" href="#/profil?lihat=notif">' + ikon('bell-ring') + 'Nyalakan notifikasi di ' + NotifHP.alat() + ' ini</a>' : '') });
  }
};
window.addEventListener('online', function () { API.putus = false; Shell.statusJaringan(); Router.segarkanDiam(); });
window.addEventListener('offline', function () { Shell.statusJaringan(); });

/* ============================================================
   PENGUMUMAN YANG BELUM DIBACA
   Tanda baca dicatat dulu di HP, lalu dikirim bersama beberapa detik kemudian. Jadi pengumuman tetap bisa dibuka dan dikonfirmasi
   tanpa sinyal, dan server tidak menerima ratusan kiriman pada detik yang sama setelah notifikasi masuk.
   Server sebelum 1.9.0 tidak mengirim menu "kabar": semua bagian ini diam.
   ============================================================ */
var Kabar = {
  KUNCI: 'sa_baca', _t: null, _jalan: false,
  ada: function () { return Sesi.boleh('kabar'); },
  _semua: function () { try { return JSON.parse(Gudang.getItem(this.KUNCI) || '{}') || {}; } catch (e) { return {}; } },
  /** {id pengumuman: {t: waktu dibaca, k: 1 bila sudah sampai di server}} */
  tanda: function () { return this._semua()[Sesi.uid] || {}; },
  _simpan: function (m) { try { var s = this._semua(); s[Sesi.uid] = m; Gudang.setItem(this.KUNCI, JSON.stringify(s)); } catch (e) { } },
  belum: function () { var m = this.tanda(); return (((Sesi.boot || {}).badge || {}).kabar || []).filter(function (id) { return !m[id]; }); },
  cari: function (id) { var c = Data.c[Data.kunci('pengumuman.saya', {})] || Data.c[Data.kunci('beranda.data', {})]; return c && (c.d.daftar || c.d.kabar || []).filter(function (x) { return x.id === id; })[0]; },
  /** daftar dari server ditambah tanda baca yang belum terkirim */
  timpa: function (daftar) { var m = this.tanda(); return daftar.map(function (x) { return x.dibaca || !m[x.id] ? x : Object.assign({}, x, { baru: 0, dibaca: tglLokal(m[x.id].t) + ' ' + jamLokal(m[x.id].t) }); }); },
  /** nomor yang belum dibaca menurut data halaman, lebih baru daripada yang dibawa saat masuk */
  selaras: function (daftar) {
    var b = Sesi.boot && Sesi.boot.badge, ids = (daftar || []).map(function (x) { return x.id; }); if (!b || !daftar || !this.ada() || JSON.stringify(b.kabar || []) === JSON.stringify(ids)) return;
    b.kabar = ids; Shell.gambarMenu();
  },
  tandai: function (id, segera) { var m = this.tanda(); if (m[id]) return; m[id] = { t: Math.round(Jam.sekarang()) }; this._simpan(m); Shell.gambarMenu(); this.jadwalkan(segera ? 100 : undefined); },
  jadwalkan: function (ms) { var self = this; clearTimeout(this._t); this._t = setTimeout(function () { self.kirim(); }, ms === undefined ? 1500 + Math.random() * 4000 : ms); },
  kirim: function () {
    var self = this, m = this.tanda(), milik = Sesi.uid, antre = Object.keys(m).filter(function (id) { return !m[id].k; });
    if (!antre.length || this._jalan || !Sesi.token || !this.ada() || navigator.onLine === false) return;
    this._jalan = true;
    API.panggil('pengumuman.dibaca', { daftar: antre.map(function (id) { return { id: id, t: m[id].t }; }) }, { diam: true, tanpaSegar: true }).then(function () {
      self._jalan = false; if (milik !== Sesi.uid) return;
      var s = self.tanda(), lewat = Date.now() - 14 * 864e5, sisa = 0; antre.forEach(function (id) { if (s[id]) s[id].k = 1; });
      Object.keys(s).forEach(function (id) { if (!s[id].k) sisa++; else if (s[id].t < lewat) delete s[id]; }); self._simpan(s); if (sisa) self.jadwalkan();
    }, function () { self._jalan = false; self.jadwalkan(60000); });
  }
};
window.addEventListener('online', function () { Kabar.jadwalkan(2000); });

/* ---------- Polling adaptif (badge) ---------- */
var Polling = {
  lencana: function (b) { if (b && Sesi.boot && hashData(b) !== hashData(Sesi.boot.badge)) { Sesi.boot.badge = b; Shell.gambarMenu(); } },
  /** angka di menu dan isi halaman yang sedang terbuka. semua: ada kabar baru, jadi halaman yang tidak dipantau berkala ikut disegarkan */
  tarik: function (semua) {
    if (!Sesi.token || !Sesi.me || document.visibilityState !== 'visible' || navigator.onLine === false) return;
    if (Sesi.me.admin || (semua && Kabar.ada())) API.panggil('badge.data', {}, { diam: true }).then(this.lencana).catch(function () { });
    var d = Halaman[Router.kini]; if (d && d.muat && !d.penuh && (d.polling || semua)) Data.segarkan(d.muat(Router.q).concat(d.susulan ? d.susulan(Router.q) : []));
  },
  aktif: Date.now(), mulai: function () {
    var self = this;['click', 'keydown', 'touchstart', 'scroll'].forEach(function (ev) { window.addEventListener(ev, function () { self.aktif = Date.now(); }, { passive: true }); });
    var tik = function () {
      var jeda = Date.now() - self.aktif > 120000 ? 180000 : 60000;
      self.t = setTimeout(function () {
        self.tarik(); tik();
      }, jeda);
    };
    tik();
  }
};

/* ============================================================
   DAFTAR DI HP: kartu ringkas & filter yang dilipat
   ============================================================ */
/* Isi satu baris di HP: judul + status, lalu 1-3 baris keterangan. Semua nilai berupa HTML yang sudah di-esc oleh pemanggil.
   o = { orang: nama untuk avatar (opsional), judul, kanan, baris: [..], aksi } */
/* Lama pengajuan atau klaim menunggu keputusan. Server sebelum 1.8.1 tidak mengirimnya, dan yang baru masuk hari ini tidak perlu disebut. */
function lamaTunggu(x) {
  var w = x.status === 'menunggu' && x.tunggu; if (!w || w.hari < 1) return '';
  return '<span class="' + (w.lama ? 'teks-bahaya' : 'redup') + '">' + (w.lama ? w.hari + ' hari kerja menunggu ' + (Sesi.me && w.siapa === Sesi.me.nama ? 'Anda' : esc(w.siapa)) : 'Menunggu ' + w.hari + ' hari kerja') + '</span>';
}
function ringkasHp(o) {
  return '<div class="rk">' + (o.orang ? avatar(o.orang) : '') +
    '<div class="rk-isi"><div class="rk-atas"><b>' + o.judul + '</b>' + (o.kanan ? '<span class="rk-kanan">' + o.kanan + '</span>' : '') + '</div>' +
    (o.baris || []).filter(Boolean).map(function (b) { return '<div class="rk-baris">' + b + '</div>'; }).join('') +
    (o.aksi ? '<div class="rk-aksi">' + o.aksi + '</div>' : '') + '</div></div>';
}
/* Filter: berjajar di desktop, dilipat di balik tombol "Filter" di HP. Nilai bawaan tiap isian ditulis di data-awal (kosong bila tidak ada). */
var Saring = {
  buka: {},
  html: function (kunci, isi) {
    var b = !!this.buka[kunci];
    return '<button type="button" class="btn btn-garis btn-saring" data-saring="' + kunci + '" aria-expanded="' + b + '" aria-controls="saring-' + kunci + '">' + ikon('sliders-horizontal') + 'Filter<span class="jml" hidden></span></button>' +
      '<div class="tbl-saring' + (b ? ' buka' : '') + '" id="saring-' + kunci + '">' + isi + '</div>';
  },
  hitung: function (akar) {
    $$('.tbl-saring', akar).forEach(function (p) {
      var n = $$('select, input', p).filter(function (x) { return x.value !== (x.dataset.awal || ''); }).length, j = p.parentElement.querySelector('.btn-saring .jml');
      if (j) { j.hidden = !n; j.innerHTML = n ? n + '<span class="sr"> aktif</span>' : ''; }
    });
  }
};
document.addEventListener('click', function (e) {
  var b = e.target.closest && e.target.closest('[data-saring]'); if (!b) return;
  var buka = Saring.buka[b.dataset.saring] = !Saring.buka[b.dataset.saring];
  b.setAttribute('aria-expanded', buka); b.parentElement.querySelector('.tbl-saring').classList.toggle('buka', buka);
});
document.addEventListener('change', function (e) { var p = e.target.closest && e.target.closest('.tbl-saring'); if (p) Saring.hitung(p.parentElement); });

/* ============================================================
   TABEL (cari, urut, halaman; di HP memakai o.ringkas, atau ditumpuk bila tidak ada)
   ============================================================ */
function Tabel(o) {
  var st = o.st || {}; st.q = st.q || ''; st.hal = st.hal || 1; st.urut = st.urut || o.urutAwal || null;
  var wadah = document.createElement('div'), per = o.perHalaman || 25, data = o.data || [], terpilih = {};
  wadah.innerHTML = (o.cari || o.alat || o.saringan ? '<div class="tbl-alat">' + (o.cari ? '<div class="input-ikon">' + ikon('search') + '<input class="input" type="search" placeholder="' + esc(o.placeholder || 'Cari…') + '" value="' + esc(st.q) + '" aria-label="' + esc(o.labelCari || (o.placeholder ? String(o.placeholder).replace(/…$/, '') : 'Cari di tabel')) + '"></div>' : '') + (o.saringan ? Saring.html(o.saringan.kunci, o.saringan.isi) : '') + (o.alat || '') + '</div>' : '') +
    '<div class="tbl-bungkus"><table class="tbl ' + (o.tumpuk === false ? '' : 'tumpuk-hp') + (o.ringkas ? ' pakai-ringkas' : '') + '"><thead><tr>' + (o.pilih ? '<th style="width:44px"><label class="kotak-sentuh"><input type="checkbox" aria-label="Pilih semua baris di halaman ini" data-semua></label></th>' : '') +
    o.kolom.map(function (k) { var u = k.urut !== false && k.k; return '<th class="' + (u ? 'urut ' : '') + (k.angka ? 'angka' : '') + '" data-k="' + (k.k || '') + '"' + (k.w ? ' style="width:' + k.w + '"' : '') + (u ? ' aria-sort="none"' : '') + '>' + (u ? '<button type="button" class="urut-btn">' + esc(k.label) + '<span class="panah" aria-hidden="true"></span></button>' : esc(k.label)) + '</th>'; }).join('') +
    '</tr></thead><tbody></tbody></table></div><div class="tbl-kaki"></div>';
  var tbody = wadah.querySelector('tbody'), kaki = wadah.querySelector('.tbl-kaki'), judul = wadah.querySelector('thead tr');
  judul.addEventListener('scroll', function () { tandaiGeser(judul); }, { passive: true });   // di tablet judul kolom menjadi bilah "Urutkan" yang bisa digeser
  if (o.saringan) Saring.hitung(wadah);
  function saring() {
    var q = st.q.toLowerCase(), rows = data;
    if (q && o.cari) rows = rows.filter(function (r) { return o.cari(r).toLowerCase().indexOf(q) > -1; });
    if (o.saring) rows = rows.filter(o.saring);
    if (st.urut) { var k = st.urut.k, a = st.urut.a, kol = o.kolom.filter(function (x) { return x.k === k; })[0] || {}; rows = rows.slice().sort(function (x, y) { var p = kol.nilai ? kol.nilai(x) : x[k], q2 = kol.nilai ? kol.nilai(y) : y[k]; return (p > q2 ? 1 : p < q2 ? -1 : 0) * a; }); }
    return rows;
  }
  function gambar() {
    var rows = saring(), hal = Math.max(1, Math.ceil(rows.length / per)); if (st.hal > hal) st.hal = hal;
    var irisan = rows.slice((st.hal - 1) * per, st.hal * per);
    tbody.innerHTML = irisan.length ? irisan.map(function (r) {
      var id = r[o.kunci || 'id'];
      return '<tr class="' + (o.klik ? 'klik ' : '') + (terpilih[id] ? 'terpilih ' : '') + (o.kelasBaris ? o.kelasBaris(r) : '') + '" data-id="' + esc(id) + '"' + (o.klik ? ' tabindex="0" aria-label="' + esc((o.labelBaris ? o.labelBaris(r) : (r.nama || id)) + ', buka detail') + '"' : '') + '>' + (o.pilih ? '<td class="sel-pilih" data-l=""><label class="kotak-sentuh"><input type="checkbox" aria-label="Pilih ' + esc(r.nama || id) + '" data-pilih ' + (terpilih[id] ? 'checked' : '') + '></label></td>' : '') +
        o.kolom.map(function (k, i) { var v = k.render ? k.render(r) : esc(r[k.k] === undefined || r[k.k] === '' ? '-' : r[k.k]); return '<td class="' + (k.angka ? 'angka ' : '') + (k.kelas || '') + (i === 0 && !o.pilih ? ' utama-hp' : '') + '" data-l="' + esc(k.label) + '">' + (o.ringkas || v === '' ? v : '<div class="sel-nilai">' + v + '</div>') + '</td>'; }).join('') + (o.ringkas ? '<td class="sel-ringkas">' + o.ringkas(r) + '</td>' : '') + '</tr>';
    }).join('') : '<tr><td class="sel-kosong" colspan="' + (o.kolom.length + (o.pilih ? 1 : 0)) + '">' + (o.kosong || kosong('inbox', 'Tidak ada data', st.q ? 'Tidak ada hasil untuk "' + st.q + '".' : 'Belum ada data untuk ditampilkan.')) + '</td></tr>';
    kaki.innerHTML = '<span>' + (rows.length ? ((st.hal - 1) * per + 1) + '–' + Math.min(st.hal * per, rows.length) + ' dari ' + rows.length : '0 data') + '</span>' + (hal > 1 ? '<div class="halaman">' + halamanTombol(st.hal, hal) + '</div>' : '');
    $$('th.urut', wadah).forEach(function (th) { var aktif = st.urut && st.urut.k === th.dataset.k; th.querySelector('.panah').textContent = aktif ? (st.urut.a > 0 ? '▲' : '▼') : ''; th.setAttribute('aria-sort', aktif ? (st.urut.a > 0 ? 'ascending' : 'descending') : 'none'); });
    if (o.saatGambar) o.saatGambar(irisan, rows);
    requestAnimationFrame(function () { tandaiGeser(judul); });
  }
  function halamanTombol(h, n) {
    var b = '<button data-hal="' + (h - 1) + '" ' + (h <= 1 ? 'disabled' : '') + ' aria-label="Sebelumnya">‹</button>', set = {};
    [1, h - 1, h, h + 1, n].forEach(function (x) { if (x >= 1 && x <= n) set[x] = 1; });
    var urut = Object.keys(set).map(Number).sort(function (a, c) { return a - c; }), lalu = 0;
    urut.forEach(function (x) { if (x - lalu > 1) b += '<button disabled>…</button>'; b += '<button data-hal="' + x + '" class="' + (x === h ? 'aktif' : '') + '">' + x + '</button>'; lalu = x; });
    return b + '<button data-hal="' + (h + 1) + '" ' + (h >= n ? 'disabled' : '') + ' aria-label="Berikutnya">›</button>';
  }
  var cariEl = wadah.querySelector('input[type=search]');
  if (cariEl) cariEl.addEventListener('input', debounce(function () { st.q = cariEl.value.trim(); st.hal = 1; gambar(); }, 250));
  wadah.addEventListener('click', function (e) {
    var th = e.target.closest('th.urut'); if (th) { var k = th.dataset.k; st.urut = st.urut && st.urut.k === k ? { k: k, a: -st.urut.a } : { k: k, a: 1 }; gambar(); var a = th.getBoundingClientRect(), b = judul.getBoundingClientRect(); judul.scrollLeft += Math.max(0, a.right - b.right + 40) || Math.min(0, a.left - b.left - 40); return; }
    var hb = e.target.closest('[data-hal]'); if (hb && !hb.disabled) { st.hal = +hb.dataset.hal; gambar(); wadah.scrollIntoView({ block: 'nearest' }); return; }
    if (e.target.matches('[data-semua]')) { saring().slice((st.hal - 1) * per, st.hal * per).forEach(function (r) { if (e.target.checked) terpilih[r[o.kunci || 'id']] = r; else delete terpilih[r[o.kunci || 'id']]; }); gambar(); if (o.saatPilih) o.saatPilih(api.terpilih()); return; }
    var tr = e.target.closest('tbody tr[data-id]'); if (!tr) return;
    var row = data.filter(function (r) { return String(r[o.kunci || 'id']) === tr.dataset.id; })[0];
    if (e.target.matches('[data-pilih]')) { if (e.target.checked) terpilih[tr.dataset.id] = row; else delete terpilih[tr.dataset.id]; tr.classList.toggle('terpilih', e.target.checked); if (o.saatPilih) o.saatPilih(api.terpilih()); return; }
    if (e.target.closest('button, a, input, label, select, [data-aksi]')) return;
    if (o.klik && row) o.klik(row, tr);
  });
  // baris yang membuka detail bisa dipakai dengan keyboard: Enter atau Spasi
  wadah.addEventListener('keydown', function (e) {
    if ((e.key !== 'Enter' && e.key !== ' ') || !o.klik) return;
    var tr = e.target.closest && e.target.matches('tbody tr.klik') ? e.target : null; if (!tr) return;
    e.preventDefault(); var row = data.filter(function (r) { return String(r[o.kunci || 'id']) === tr.dataset.id; })[0]; if (row) o.klik(row, tr);
  });
  var api = { el: wadah, setData: function (d) { data = d; gambar(); }, gambar: gambar, terpilih: function () { return Object.keys(terpilih).map(function (k) { return terpilih[k]; }); }, kosongkanPilihan: function () { terpilih = {}; gambar(); }, tersaring: saring };
  gambar();
  return api;
}

/* ============================================================
   GRAFIK (tanpa pustaka): garis, batang, batang mendatar
   ============================================================ */
// Warna grafik diambil dari token CSS (--c-*) agar mengikuti tema terang/gelap yang aktif
var WARNA = {};
[['navy', 'navy'], ['biru', 'biru'], ['biruMuda', 'biru-muda'], ['emas', 'emas'], ['hijau', 'hijau'], ['merah', 'merah'], ['oranye', 'oranye'], ['ungu', 'ungu'], ['abu', 'abu'], ['kuning', 'kuning']].forEach(function (w) {
  Object.defineProperty(WARNA, w[0], { enumerable: true, get: function () { return getComputedStyle(document.documentElement).getPropertyValue('--c-' + w[1]).trim() || '#1F4E8C'; } });
});
var Grafik = {
  _tip: function (el) { var t = el.querySelector('.grafik-tip'); if (!t) { t = document.createElement('div'); t.className = 'grafik-tip'; el.appendChild(t); } return t; },
  _skala: function (maks) { if (maks <= 0) return { maks: 4, langkah: 1 }; var p = Math.pow(10, Math.floor(Math.log10(maks))), n = maks / p, l = n <= 1 ? .2 : n <= 2 ? .5 : n <= 5 ? 1 : 2; l = Math.max(1, l * p); return { maks: Math.max(l, Math.ceil(maks / l) * l), langkah: l }; },
  garis: function (el, o) {
    var W = Math.max(220, Math.round(el.clientWidth || 640)), H = o.tinggi || 240, pl = 36, pr = 12, pt = 12, pb = 28, n = o.label.length;
    var maks = 0; o.seri.forEach(function (s) { s.data.forEach(function (v) { maks = Math.max(maks, v || 0); }); });
    var sk = this._skala(o.maks || maks), x = function (i) { return pl + (n <= 1 ? 0 : i * (W - pl - pr) / (n - 1)); }, y = function (v) { return pt + (H - pt - pb) * (1 - (v || 0) / sk.maks); };
    var g = '<g class="kisi-g">'; for (var v = 0; v <= sk.maks + 1e-9; v += sk.langkah) g += '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + y(v) + '" y2="' + y(v) + '"/>'; g += '</g><g class="sumbu">';
    for (v = 0; v <= sk.maks + 1e-9; v += sk.langkah) g += '<text x="' + (pl - 8) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + angka(v, 0) + '</text>';
    var lompat = Math.ceil(n / Math.max(3, Math.floor(W / 80))); o.label.forEach(function (l, i) { if (i === n - 1 || (i % lompat === 0 && n - 1 - i >= lompat)) g += '<text x="' + x(i) + '" y="' + (H - 8) + '" text-anchor="middle">' + esc(l) + '</text>'; }); g += '</g>';
    o.seri.forEach(function (s, si) {
      var pts = s.data.map(function (v, i) { return x(i) + ',' + y(v); });
      if (o.area !== false && si === 0) g += '<path d="M' + x(0) + ',' + y(0) + ' L' + pts.join(' L') + ' L' + x(n - 1) + ',' + y(0) + 'Z" fill="' + s.warna + '" opacity=".08"/>';
      g += '<polyline points="' + pts.join(' ') + '" fill="none" stroke="' + s.warna + '" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>';
      s.data.forEach(function (v, i) { g += '<circle class="titik-data" cx="' + x(i) + '" cy="' + y(v) + '" r="' + (n > 20 ? 0 : 3) + '" stroke="' + s.warna + '" stroke-width="2"/>'; });
    });
    g += '<line class="kursor" x1="0" x2="0" y1="' + pt + '" y2="' + (H - pb) + '" stroke-dasharray="3 3" opacity="0"/>';
    el.innerHTML = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(o.judul || 'Grafik garis') + '">' + g + '<rect x="' + pl + '" y="0" width="' + (W - pl - pr) + '" height="' + H + '" fill="transparent" class="tangkap"/></svg>';
    this._hover(el, W, function (px) { var i = Math.max(0, Math.min(n - 1, Math.round((px - pl) / ((W - pl - pr) / Math.max(1, n - 1))))); return { i: i, x: x(i) }; }, function (i) {
      return '<div>' + esc(o.labelPanjang ? o.labelPanjang[i] : o.label[i]) + '</div>' + o.seri.map(function (s) { return '<div><span class="titik" style="background:' + s.warna + '"></span> ' + esc(s.nama) + ': <b>' + angka(s.data[i]) + (o.satuan || '') + '</b></div>'; }).join('');
    });
  },
  batang: function (el, o) {
    var W = Math.max(220, Math.round(el.clientWidth || 640)), H = o.tinggi || 240, pl = 36, pr = 8, pt = 12, pb = 28, n = o.label.length, ns = o.seri.length, tumpuk = !!o.tumpuk;
    var maks = 0; for (var i = 0; i < n; i++) { var t = 0; o.seri.forEach(function (s) { t = tumpuk ? t + (s.data[i] || 0) : Math.max(t, s.data[i] || 0); }); maks = Math.max(maks, t); }
    var sk = this._skala(maks), y = function (v) { return pt + (H - pt - pb) * (1 - v / sk.maks); }, lebarGrup = (W - pl - pr) / Math.max(1, n), lb = Math.min(36, lebarGrup * .6 / (tumpuk ? 1 : ns));
    var g = '<g class="kisi-g">'; for (var v = 0; v <= sk.maks + 1e-9; v += sk.langkah) g += '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + y(v) + '" y2="' + y(v) + '"/>'; g += '</g><g class="sumbu">';
    for (v = 0; v <= sk.maks + 1e-9; v += sk.langkah) g += '<text x="' + (pl - 8) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + angka(v, 0) + '</text>';
    var maksH = Math.max(3, Math.floor(lebarGrup / 6.5)); o.label.forEach(function (l, i) { g += '<text x="' + (pl + lebarGrup * (i + .5)) + '" y="' + (H - 8) + '" text-anchor="middle">' + esc(String(l).length > maksH ? String(l).slice(0, maksH - 1) + '…' : l) + '</text>'; }); g += '</g>';
    for (i = 0; i < n; i++) {
      var dasar = 0, cx = pl + lebarGrup * (i + .5);
      o.seri.forEach(function (s, si) {
        var val = s.data[i] || 0, x0 = tumpuk ? cx - lb / 2 : cx - (lb * ns) / 2 + si * lb, y0 = y(dasar + (tumpuk ? val : val)), y1 = y(tumpuk ? dasar : 0);
        var warna = s.warnaTiap ? s.warnaTiap[i] : s.warna;
        if (val > 0) g += '<rect x="' + (x0 + (tumpuk ? 0 : 1)) + '" y="' + y0 + '" width="' + (lb - (tumpuk ? 0 : 2)) + '" height="' + Math.max(1, y1 - y0) + '" rx="' + (tumpuk && si < ns - 1 ? 0 : 4) + '" fill="' + warna + '"/>';
        if (tumpuk) dasar += val;
      });
    }
    el.innerHTML = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(o.judul || 'Grafik batang') + '">' + g + '<line class="kursor" opacity="0"/><rect x="' + pl + '" y="0" width="' + (W - pl - pr) + '" height="' + H + '" fill="transparent"/></svg>';
    this._hover(el, W, function (px) { var i = Math.max(0, Math.min(n - 1, Math.floor((px - pl) / lebarGrup))); return { i: i, x: pl + lebarGrup * (i + .5) }; }, function (i) {
      return '<div>' + esc(o.labelPanjang ? o.labelPanjang[i] : o.label[i]) + '</div>' + o.seri.map(function (s) { return '<div><span class="titik" style="background:' + (s.warnaTiap ? s.warnaTiap[i] : s.warna) + '"></span> ' + esc(s.nama) + ': <b>' + angka(s.data[i]) + (o.satuan || '') + '</b></div>'; }).join('');
    });
  },
  /* Batang mendatar: nama kategori tampil utuh dan angkanya tertulis, jadi tidak bergantung pada warna.
     data = [{ label, nilai, warna: nama token --c-*, teks, kecil }]; total = pembanding penuh (bawaan: nilai terbesar) */
  datar: function (el, data, total) {
    var maks = total || Math.max.apply(null, data.map(function (x) { return x.nilai || 0; }).concat(1));
    el.innerHTML = '<div class="batang-datar">' + data.map(function (x) {
      return '<div><span class="nama">' + esc(x.label) + (x.kecil ? '<small>' + esc(x.kecil) + '</small>' : '') + '</span><span class="meter" aria-hidden="true"><i style="width:' + Math.round((x.nilai || 0) / maks * 1000) / 10 + '%;background:var(--c-' + x.warna + ')"></i></span><b>' + esc(x.teks) + '</b></div>';
    }).join('') + '</div>';
  },
  _hover: function (el, W, cari, isi) {
    var svg = el.querySelector('svg'), tip = this._tip(el), kur = svg.querySelector('.kursor');
    var gerak = function (ev) {
      var r = svg.getBoundingClientRect(), px = ((ev.touches ? ev.touches[0].clientX : ev.clientX) - r.left) * W / r.width, h = cari(px);
      tip.innerHTML = isi(h.i); tip.classList.add('tampil'); tip.style.left = (h.x * r.width / W) + 'px'; tip.style.top = '0px';
      if (kur && kur.getAttribute('x1') !== null) { kur.setAttribute('x1', h.x); kur.setAttribute('x2', h.x); kur.setAttribute('opacity', 1); }
    };
    svg.addEventListener('mousemove', gerak); svg.addEventListener('touchstart', gerak, { passive: true });
    svg.addEventListener('mouseleave', function () { tip.classList.remove('tampil'); if (kur) kur.setAttribute('opacity', 0); });
  }
};
function legenda(items) { return '<div class="legenda">' + items.map(function (x) { return '<span><span class="titik" style="background:' + x[1] + '"></span>' + esc(x[0]) + '</span>'; }).join('') + '</div>'; }

/* ============================================================
   LOGIN
   ============================================================ */
var Login = {
  id: '',   // isian email/NIK terakhir, dibawa ke langkah lupa sandi dan kembali lagi
  bingkai: function () {
    var app = $('#app'), ada = $('.login .panel-form', app); app.className = ''; if (ada) return ada;   // berpindah ke Lupa sandi tidak memuat ulang fotonya
    // Nama perusahaan: dari sesi terakhir (Pengaturan), lalu dari js/config.js. Bila belum ada, nama aplikasi yang tampil besar.
    var pt = ''; try { pt = Gudang.getItem('sa_pt') || ''; } catch (e) { } pt = pt || CFG.NAMA_PERUSAHAAN || '';
    // Panel merek: foto kota berlapis navy, logo, lalu nama. Tanpa slogan atau klaim. Bila foto gagal dimuat, bidang navy tetap ada.
    app.innerHTML = '<div class="login"><header class="panel-merek">' +
      '<img class="foto-login" onerror="this.remove()" src="./gambar/login-1014.webp" srcset="./gambar/login-640.webp 640w, ./gambar/login-1014.webp 1014w" sizes="(max-width: 900px) 100vw, 50vw" width="1014" height="1014" alt="" fetchpriority="high" decoding="async">' +
      '<img class="logo-login" src="./icons/icon-192.png" width="56" height="56" alt="">' +
      '<div class="identitas"><p class="nama-app">' + esc(pt || 'Smart Attendance') + '</p><div class="garis-emas" aria-hidden="true"></div><p class="sub">' + (pt ? 'Smart Attendance, absensi karyawan' : 'Absensi dan manajemen karyawan') + '</p></div></header>' +
      '<main class="panel-form"></main><footer class="versi kaki-login"><span>Smart Attendance · versi ' + VERSI_APP + '</span> ' +
      // Kredit foto wajib tampil (lisensi CC BY-SA 2.0). Hapus baris ini hanya bila fotonya diganti; lihat gambar/LISENSI.md.
      '<span>Foto: <a href="https://www.flickr.com/photos/thisisinbalitimur/42534174610/" target="_blank" rel="noopener noreferrer">Ya, saya inBaliTimur</a>, <a href="https://creativecommons.org/licenses/by-sa/2.0/deed.id" target="_blank" rel="noopener noreferrer">CC BY-SA 2.0</a>, dipotong</span></footer></div>';
    return $('.panel-form', app);
  },
  bidangSandi: function (id, nama, label, isi, bawah) {
    return '<div class="bidang"><label for="' + id + '" class="wajib">' + label + '</label><div class="input-ikon">' + ikon('lock') + '<input class="input" id="' + id + '" name="' + nama + '" type="password" autocomplete="' + isi + '" required style="padding-right:48px"><button type="button" class="btn btn-hantu btn-ikon ujung lihat-sandi" aria-label="Tampilkan sandi" aria-pressed="false">' + ikon('eye') + '</button></div>' + (bawah || '') + '</div>';
  },
  bidangId: function (id) { return '<div class="bidang"><label for="' + id + '" class="wajib">Email atau NIK</label><div class="input-ikon">' + ikon('user-round') + '<input class="input" id="' + id + '" name="id" autocomplete="username" autocapitalize="none" spellcheck="false" required value="' + esc(this.id) + '"></div></div>'; },
  pasangLihat: function (f) { $$('.lihat-sandi', f).forEach(function (b) { b.onclick = function () { var s = $('input', b.parentNode), lihat = s.type === 'password'; s.type = lihat ? 'text' : 'password'; b.setAttribute('aria-pressed', lihat); b.setAttribute('aria-label', lihat ? 'Sembunyikan sandi' : 'Tampilkan sandi'); }; }); },
  /** jangan merebut kursor dari isian yang sudah dipilih; di HP papan ketik tidak dibuka sendiri */
  fokus: function (f, sel) { if (window.innerWidth > 640) setTimeout(function () { var i = $(sel, f); if (i && !f.contains(document.activeElement)) i.focus(); }, 50); },
  selesai: function (kata) { this.id = ''; this.lupakan(); Toast.sukses(kata + Sesi.me.nama.split(' ')[0] + '!'); Router.ke('#/' + (Sesi.me.wajib_ganti_sandi ? 'ganti-sandi' : halamanAwal())); Luring.bangun(); },

  tampil: function () {
    Shell.terpasang = false; clearInterval(this._hitung);
    var lupa = Router.urai().q.lupa, main = this.bingkai(), self = this;
    if (lupa) return this.lupa(main);
    document.title = 'Masuk · Smart Attendance';
    main.innerHTML = '<form id="f-login" novalidate><h1>Masuk ke akun Anda</h1><p>Gunakan email perusahaan atau NIK terdaftar.</p><div id="info-kunci"></div>' + (Luring.tertinggal() ? '<div class="info-kotak" style="margin-bottom:16px">' + ikon('hourglass') + '<div><b>' + Luring.tertinggal() + ' absen belum terkirim dari HP ini.</b> Masuk dengan akun yang tadi dipakai absen untuk mengirimnya.</div></div>' : '') +
      this.bidangId('l-id') + this.bidangSandi('l-sandi', 'sandi', 'Kata sandi', 'current-password') +
      '<p class="baris-lupa"><a href="#/login?lupa=1">' + (this.ingat() ? 'Sudah punya kode? Buat sandi baru' : 'Lupa sandi?') + '</a></p>' +
      '<button class="btn btn-primer btn-besar btn-blok" id="l-masuk" data-sibuk="Masuk…">Masuk</button>' +
      (Demo.tampil() ? '<section class="akun-demo" aria-labelledby="jd-demo"><h2 id="jd-demo">Akun demo, masuk cepat sebagai</h2><div class="pil-demo">' + Demo.AKUN.map(function (a) { return '<button type="button" class="btn" data-demo="' + a[0] + '" data-sibuk="Menyiapkan…">' + ikon(a[2]) + a[1] + '</button>'; }).join('') + '</div><p>Tanpa sandi, untuk melihat isi menu tiap peran dengan data contoh.</p></section>' : '') +
      '</form>';
    var f = $('#f-login'), jalan = false;   // jalan: satu proses masuk pada satu waktu, supaya token akun asli tidak tersimpan sebagai akun demo
    this.pasangLihat(f); $('#l-id').addEventListener('input', function () { self.id = this.value.trim(); });
    var kunciForm = function (ya) { jalan = ya; $$('button', f).forEach(function (b) { b.disabled = ya; }); };
    $$('[data-demo]').forEach(function (b) { b.onclick = function () {
      if (jalan) return; bersihGalat(f); var janji = Demo.masuk(b.dataset.demo); janji = sibuk(b, janji); kunciForm(true);
      janji.then(function () { jalan = false; }, function (er) { kunciForm(false); Toast.galat(pesanGalat(er)); });
    }; });
    f.addEventListener('submit', function (e) {
      e.preventDefault(); if (jalan) return; var d = bacaForm(f), g = {};
      if (!d.id) g.id = 'Email atau NIK wajib diisi.'; if (!d.sandi) g.sandi = 'Kata sandi wajib diisi.';
      if (Object.keys(g).length) return tampilGalat(f, { message: 'Lengkapi isian.', fields: g });
      bersihGalat(f);
      var janji = sibuk($('#l-masuk'), Sesi.masuk(d.id, d.sandi)); kunciForm(true);
      janji.then(function (r) { kunciForm(false); return r; }, function (er) { kunciForm(false); throw er; }).then(function () { self.selesai('Selamat datang, '); }, function (er) {
        if (er.code === 'TERKUNCI') $('#info-kunci').innerHTML = '<div class="peringatan-kotak">' + ikon('lock') + '<div><b>Akun dikunci sementara</b><br>' + esc(er.message) + '<div class="aksi-kotak"><a class="btn btn-garis btn-kecil" href="#/login?lupa=1">Lupa sandi? Buat yang baru</a></div></div></div>';
        tampilGalat(f, er);
      });
    });
    API.hangatkan('login');
    try { if (Gudang.getItem('sa_admin') === '1') muatSkrip('js/admin.js').catch(function () { }); } catch (e) { }
    this.fokus(f, this.id ? '#l-sandi' : '#l-id');
  },

  /* ---------- Lupa sandi: 1) NIK/email, kode dikirim; 2) kode + sandi baru, langsung masuk ----------
     Alamatnya #/login?lupa=1, jadi tombol Kembali HP kembali ke halaman masuk. Permintaan terakhir diingat selama kodenya berlaku:
     HP sering memuat ulang aplikasi saat orang pindah ke WhatsApp atau email untuk membaca kodenya. Kode dan sandi tidak pernah disimpan. */
  ingat: function () { try { var o = JSON.parse(Gudang.getItem('sa_lupa') || 'null'); return o && o.sampai > Date.now() && o.sampai < Date.now() + 36e5 ? o : null; } catch (e) { return null; } },
  lupakan: function () { try { Gudang.removeItem('sa_lupa'); } catch (e) { } },
  saluran: function (k) { return k.length > 1 ? 'WhatsApp dan email' : k[0] === 'WA' ? 'WhatsApp' : 'email'; },
  lupa: function (main) {
    var self = this, o = this.ingat(); document.title = 'Lupa sandi · Smart Attendance';
    if (o) return this.kode(main, o);
    main.innerHTML = '<form id="f-lupa" novalidate><a class="kembali-login" href="#/login">' + ikon('arrow-left') + 'Halaman masuk</a><h1 tabindex="-1">Lupa kata sandi</h1><div id="lupa-isi"><p id="lupa-ket">Masukkan email atau NIK Anda. Kode untuk membuat sandi baru dikirim ke kontak Anda yang tercatat di HRD.</p>' + this.bidangId('u-id') +
      '<button class="btn btn-primer btn-besar btn-blok" data-sibuk="Mengirim kode…">Kirim kode</button><p class="kecil redup kaki-form">Nomor HP atau email Anda belum tercatat? Hubungi HRD untuk reset sandi.</p></div></form>';
    var f = $('#f-lupa', main), mati = function (teks) { if (!document.contains(f)) return; $('#lupa-isi', f).innerHTML = '<div class="info-kotak" style="margin:16px 0 20px">' + ikon('info') + '<div>' + teks + '</div></div><a class="btn btn-garis btn-besar btn-blok" href="#/login">Kembali ke halaman masuk</a>'; };
    // server lama, setelan dimatikan, atau tidak ada saluran: katakan sekarang, jangan setelah orangnya mengisi
    var taksiap = 'Sandi belum bisa dibuat ulang lewat aplikasi. <b>Hubungi HRD untuk reset sandi.</b> Anda akan diberi sandi sementara.';
    if (MODE_DEMO) return mati('Ini mode demo, jadi tidak ada kode yang dikirim. Pilih salah satu akun demo di halaman masuk.');
    T('auth.lupaInfo', {}, { diam: true }).then(function (r) { if (!r.kanal.length) return mati(taksiap); var k = $('#lupa-ket', f); if (k) k.textContent = 'Masukkan email atau NIK Anda. Kode 6 angka untuk membuat sandi baru dikirim ke ' + self.saluran(r.kanal) + ' Anda yang tercatat di HRD.'; }, function (er) { if (er.code === 'SERVER_LAMA') mati(taksiap); });
    f.addEventListener('submit', function (e) {
      e.preventDefault(); var id = $('#u-id', f).value.trim(); self.id = id; if (!id) return tampilGalat(f, { message: 'Isi email atau NIK Anda.', fields: { id: 'Email atau NIK wajib diisi.' } });
      bersihGalat(f); sibuk($('.btn-primer', f), self.minta(id)).then(function (o) { if (document.contains(f)) self.kode(main, o); }, function (er) { if (er.code === 'LUPA_MATI' || er.code === 'SERVER_LAMA') return mati(er.code === 'LUPA_MATI' ? esc(er.message) : taksiap); tampilGalat(f, er); });
    });
    this.fokus(f, '#u-id');
  },
  /** minta kode. Ditolak karena baru saja diminta berarti kodenya sudah dikirim: lanjut ke langkah berikutnya */
  minta: function (id) {
    var simpan = function (o) { try { Gudang.setItem('sa_lupa', JSON.stringify(o)); } catch (e) { } return o; }, self = this;
    return T('auth.lupa', { id: id }, { tanpaSegar: true }).then(function (r) { return simpan({ id: id, kanal: r.kanal, sampai: Date.now() + r.menit * 60000, lagi: Date.now() + r.jeda * 1000 }); }, function (er) {
      if (er.code !== 'JEDA') throw er; var lama = self.ingat(), n = +(er.message.match(/\d+/) || [60])[0];
      return simpan({ id: id, kanal: lama && lama.kanal || [], sampai: lama && lama.id === id ? lama.sampai : Date.now() + 54e4, lagi: Date.now() + n * 1000, jeda: er.message });
    });
  },
  kode: function (main, o) {
    var self = this; document.title = 'Buat sandi baru · Smart Attendance'; clearInterval(this._hitung); this.id = o.id;
    main.innerHTML = '<form id="f-kode" novalidate><button type="button" class="kembali-login" data-l="ulang">' + ikon('arrow-left') + 'Ganti email atau NIK</button><h1 tabindex="-1">Buat sandi baru</h1>' +
      '<p>Bila <b class="utuh-id">' + esc(o.id) + '</b> terdaftar, kode 6 angka sudah dikirim ke ' + (o.kanal.length ? this.saluran(o.kanal) : 'kontak Anda') + ' yang tercatat di HRD. Berlaku sampai pukul ' + jamLokal(o.sampai, Jam.zona) + '.</p>' +
      '<input class="sr" type="text" name="username" autocomplete="username" tabindex="-1" aria-hidden="true" readonly value="' + esc(o.id) + '">' +
      '<div class="bidang"><label for="k-kode" class="wajib">Kode 6 angka</label><input class="input isian-kode" id="k-kode" name="kode" inputmode="numeric" autocomplete="one-time-code" maxlength="7" required></div>' +
      this.bidangSandi('k-baru', 'baru', 'Kata sandi baru', 'new-password', '<div class="bantu">Minimal 8 karakter, memuat huruf dan angka.</div>') +
      '<button class="btn btn-primer btn-besar btn-blok" data-sibuk="Menyimpan…">Simpan dan masuk</button>' +
      '<div class="kaki-form kecil redup"><p>Belum menerima kode? <button type="button" class="tautan-tombol" data-l="lagi" data-sibuk="Mengirim…">Kirim ulang</button><span id="k-tunggu"></span></p><p>' + (o.kanal.indexOf('EMAIL') > -1 || !o.kanal.length ? 'Periksa juga folder spam. ' : '') + 'Bila tetap tidak ada, minta HRD memeriksa nomor HP dan email Anda.</p></div></form>';
    var f = $('#f-kode', main), lagi = $('[data-l=lagi]', f), jalan = false; this.pasangLihat(f);
    var hitung = function () { if (!document.contains(f)) return clearInterval(self._hitung); var n = Math.ceil((o.lagi - Date.now()) / 1000), t = $('#k-tunggu', f); lagi.hidden = n > 0; t.textContent = n > 0 ? 'Bisa dikirim ulang dalam ' + n + ' detik.' : ''; if (n <= 0) clearInterval(self._hitung); };
    var mulai = function () { clearInterval(self._hitung); hitung(); self._hitung = setInterval(hitung, 1000); }; mulai();
    $('[data-l=ulang]', f).onclick = function () { self.lupakan(); self.lupa(main); };
    lagi.onclick = function () { if (jalan) return; bersihGalat(f); jalan = true; sibuk(lagi, self.minta(o.id)).then(function (b) { if (!document.contains(f)) return; self.kode(main, b); if (b.jeda) Toast.info(b.jeda); else Toast.sukses('Kode baru diminta. Pakai kode yang terakhir Anda terima.'); }, function (er) { jalan = false; Toast.galat(pesanGalat(er)); }); };
    f.addEventListener('submit', function (e) {
      e.preventDefault(); if (jalan) return; var d = bacaForm(f), g = {}, kode = d.kode.replace(/\D/g, '');
      if (kode.length !== 6) g.kode = 'Kode terdiri dari 6 angka.'; if (d.baru.length < 8 || !/\d/.test(d.baru) || !/[A-Za-z]/.test(d.baru)) g.baru = d.baru ? 'Sandi belum memenuhi syarat ini.' : 'Isi kata sandi baru.';
      if (Object.keys(g).length) return tampilGalat(f, { message: g.kode || g.baru, fields: g });
      bersihGalat(f); jalan = true;
      sibuk($('.btn-primer', f), Sesi.masukLewat('auth.pulihkan', { id: o.id, kode: kode, baru: d.baru })).then(function () { self.selesai('Sandi baru tersimpan. Selamat datang, '); }, function (er) { jalan = false; tampilGalat(f, er); });
    });
    window.scrollTo(0, 0); if (window.innerWidth > 640) this.fokus(f, '#k-kode'); else $('h1', f).focus({ preventScroll: true });
  }
};

/* ============================================================
   DEMO: masuk cepat tiap peran tanpa sandi (matikan dengan TOMBOL_DEMO: false di js/config.js)
   Aplikasi dan aturannya sama, tetapi datanya contoh dan seluruhnya berjalan di peramban ini (demo/demo.js).
   ============================================================ */
var Demo = {
  AKUN: [['admin', 'Super Admin', 'shield-check'], ['hrd', 'HRD', 'users'], ['owner', 'Owner', 'building-2'], ['manager', 'Manager', 'user-check'], ['karyawan', 'Karyawan', 'user-round']],
  tampil: function () { return !ADA_SERVER || CFG.TOMBOL_DEMO !== false; },
  siapkan: function () { return muatSkrip('js/orang-contoh.js').then(function () { return muatSkrip('demo/demo.js'); }).then(function () { return DEMO.siap(); }); },
  /** dari halaman masuk, atau berganti peran saat demo sudah berjalan */
  masuk: function (id) {
    var self = this, baru = !MODE_DEMO;
    if (baru) { TAB_DEMO = MODE_DEMO = true; try { sessionStorage.setItem('sa_demo', '1'); } catch (e) { } }
    return this.siapkan().then(function () {
      if (Sesi.token) Sesi.hapus();
      if (DEMO.pulihkan) DEMO.pulihkan(id);
      return Sesi.masuk(id, 'Demo12345');
    }).then(function () {
      Shell.terpasang = false; Router.kini = '';   // tanpa toast: di HP toast menutupi bilah demo, dan bilah itu sudah menyebut perannya
      Router.ke('#/' + halamanAwal());
    }, function (e) { if (baru) self.lepas(); throw e; });
  },
  peran: function () { return { SUPERADMIN: 'admin', HRD: 'hrd', OWNER: 'owner', MANAGER: 'manager' }[Sesi.me && Sesi.me.role] || 'karyawan'; },
  bilah: function () {
    return '<div class="bilah-demo" role="region" aria-label="Mode demo"><p><b>Mode demo</b><span>Absen di sini tidak tercatat<span class="lbr">, semua data hanya contoh</span></span></p>' +
      '<select class="select" id="demo-peran" aria-label="Lihat sebagai peran">' + this.AKUN.map(function (a) { return '<option value="' + a[0] + '">' + a[1] + '</option>'; }).join('') + '</select>' +
      '<button type="button" class="btn btn-garis" id="demo-keluar" aria-label="Keluar dari mode demo">' + ikon('log-out') + '<span class="lbr">Keluar demo</span></button></div>';
  },
  pasangBilah: function () {
    var p = $('#demo-peran');
    p.onchange = function () {
      p.disabled = true; Demo.fokus = true;
      Demo.masuk(p.value).catch(function (e) { Toast.galat(pesanGalat(e)); Sesi.keluar(); });
    };
    $('#demo-keluar').onclick = function () { Sesi.keluar(); };
    if (this.fokus) { this.fokus = false; p.focus({ preventScroll: true }); }   // bilah digambar ulang setelah ganti peran
  },
  /** kembali ke mode biasa tanpa memuat ulang */
  lepas: function () {
    try { Object.keys(sessionStorage).forEach(function (k) { if (k === 'sa_demo' || k.indexOf('demo_') === 0) sessionStorage.removeItem(k); }); } catch (e) { }
    TAB_DEMO = false; MODE_DEMO = !ADA_SERVER;
  },
  /** keluar dari tab demo: semua jejak data contoh dibuang, lalu halaman dimuat ulang dalam mode biasa */
  keluar: function () {
    this.usai = true; Sesi.hapus(); try { sessionStorage.clear(); } catch (e) { }   // mode demo tetap berlaku sampai halaman dimuat ulang, jadi permintaan yang tersisa tidak sampai ke server
    history.replaceState(null, '', location.pathname + '#/login'); location.reload();
  }
};

/* ============================================================
   PWA: service worker, pembaruan, dan tombol instal
   ============================================================ */
/* Tombol instal: elemen beratribut data-instal (kepala aplikasi, kepala Beranda, dan Profil).
   - Chrome, Edge, dan Samsung Internet mengirim beforeinstallprompt: satu ketukan membuka jendela instal bawaan peramban.
   - iPhone tidak memberi situs cara membuka jendela itu, dan Chrome bisa belum siap pada kunjungan pertama. Yang terbuka: langkah singkat sesuai perangkatnya.
   - Tombol di kepala hilang bila aplikasi dibuka dari layar utama atau sudah ditandai terpasang (sa_terpasang). Di Profil tetap ada. */
var PWA = {
  prompt: null, lembar: null,
  daftar: function () {
    if (!('serviceWorker' in navigator) || location.protocol === 'file:') return;
    navigator.serviceWorker.register('./sw.js').then(function (reg) {
      reg.addEventListener('updatefound', function () {
        var w = reg.installing; if (!w) return;
        w.addEventListener('statechange', function () { if (w.state === 'installed' && navigator.serviceWorker.controller) Toast.info('Versi baru aplikasi tersedia.', { aksi: 'Muat ulang', klik: function () { location.reload(); }, lama: 15000 }); });
      });
    }).catch(function () { });
  },
  dengar: function () {
    window.addEventListener('beforeinstallprompt', function (e) {
      e.preventDefault(); PWA.prompt = e; PWA.tandai(false);                    // peramban menyatakan belum terpasang, mis. setelah dicopot
      if (PWA.lembar && !PWA.lembar.ditutup) {                                  // sedang membaca langkah manual: ganti dengan cara satu ketukan
        PWA.lembar.isi.innerHTML = '<p class="redup">Peramban Anda sudah siap. Ketuk tombol di bawah, lalu pilih <b>Instal</b>.</p>';
        $('.m-kaki', PWA.lembar.el).innerHTML = '<button type="button" class="btn btn-garis" data-tutup>Nanti</button><button type="button" class="btn btn-primer" data-aksi="langsung">' + ikon('download') + 'Instal sekarang</button>';
      }
    });
    window.addEventListener('appinstalled', function () {
      PWA.prompt = null; PWA.tandai(true); if (PWA.lembar) PWA.lembar.tutup();
      Toast.sukses(PWA.alat().hp ? 'Aplikasi terpasang. Buka Smart Absen dari layar utama.' : 'Aplikasi terpasang. Buka Smart Absen dari daftar aplikasi.', { lama: 6000 });
    });
    document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('[data-instal]')) PWA.instal(); });
    if (this.mandiri()) this.tandai(true);
  },
  mandiri: function () { return navigator.standalone === true || ['standalone', 'minimal-ui', 'window-controls-overlay'].some(function (m) { return window.matchMedia && matchMedia('(display-mode: ' + m + ')').matches; }); },
  alat: function () {
    var u = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(u) || (/Macintosh/.test(u) && navigator.maxTouchPoints > 1), android = /Android/.test(u);
    return { hp: ios || android, ios: ios, samsung: /SamsungBrowser/.test(u), iosLain: ios && /CriOS|EdgiOS|FxiOS|OPT\//.test(u),
      // halaman dibuka di dalam aplikasi lain (Instagram, Facebook, dan sejenisnya): dari sana tidak bisa diinstal
      tempelan: /FBAN|FBAV|FB_IAB|Instagram|Line\/|TikTok|musical_ly|BytedanceWebview|MicroMessenger/.test(u) || (android && /; wv\)/.test(u)) || (ios && !/Safari\//.test(u)) };
  },
  bisa: function () { return location.protocol !== 'file:' && !this.mandiri() && (!!this.prompt || this.alat().hp); },
  perlu: function () { try { if (localStorage.getItem('sa_terpasang') === '1') return false; } catch (e) { } return this.bisa(); },
  tandai: function (ya) { try { if (ya) localStorage.setItem('sa_terpasang', '1'); else localStorage.removeItem('sa_terpasang'); } catch (e) { } this.segar(); },
  segar: function () {
    var perlu = this.perlu(), bisa = this.bisa(), app = $('#app');
    $$('[data-instal=kepala]').forEach(function (b) { b.hidden = !perlu; }); $$('[data-wadah-instal]').forEach(function (b) { b.hidden = !bisa; });
    if (app) app.classList.toggle('ada-instal', perlu);
  },
  instal: function () {
    var p = this.prompt; if (!p) return this.panduan();
    this.prompt = null;                                                         // satu kiriman peramban hanya bisa dipakai sekali; bila dibatalkan, peramban mengirim yang baru
    try { Promise.resolve(p.prompt()).catch(function () { }); } catch (e) { return this.panduan(); }
    Promise.resolve(p.userChoice).then(function (h) { if (h && h.outcome === 'accepted') PWA.tandai(true); else setTimeout(function () { PWA.segar(); }, 1500); }).catch(function () { });
  },
  panduan: function () {
    var a = this.alat(), salinTautan = a.tempelan || a.iosLain;
    var langkah = a.tempelan ? [['ellipsis-vertical', 'Ketuk menu titik tiga di pojok layar.'], ['external-link', a.ios ? 'Pilih <b>Buka di Safari</b>.' : 'Pilih <b>Buka di Chrome</b> atau <b>Buka di browser</b>.'], ['download', 'Masuk lagi, lalu ketuk <b>Instal aplikasi</b>.']]
      : a.ios ? [['share', a.iosLain ? 'Ketuk <b>Bagikan</b> di dekat kolom alamat.' : 'Ketuk <b>Bagikan</b> di bilah Safari. Bila tidak terlihat, ketuk titik tiga dulu.'], ['square-plus', 'Gulir ke bawah, lalu pilih <b>Tambah ke Layar Utama</b>.'], ['check', 'Ketuk <b>Tambah</b>.']]
      : [a.samsung ? ['menu', 'Ketuk menu tiga garis di kanan bawah.'] : ['ellipsis-vertical', 'Ketuk menu titik tiga di samping kolom alamat.'], ['square-plus', a.samsung ? 'Pilih tambah halaman, lalu layar depan.' : 'Pilih <b>Instal aplikasi</b> atau <b>Tambahkan ke layar utama</b>.'], ['check', a.samsung ? 'Ketuk <b>Tambah</b>.' : 'Ketuk <b>Instal</b>.']];
    this.lembar = Modal.buka({ judul: 'Instal Smart Attendance',
      isi: '<p class="redup">' + (a.tempelan ? 'Halaman ini sedang dibuka di dalam aplikasi lain. Pindahkan dulu ke peramban HP Anda.' : 'Setelah terpasang, absen dibuka langsung dari layar utama seperti aplikasi lain.') + '</p>' +
        '<ol class="langkah-instal">' + langkah.map(function (l) { return '<li><span>' + l[1] + '</span>' + ikon(l[0]) + '</li>'; }).join('') + '</ol>' +
        (a.iosLain ? '<p class="redup kecil">Tidak ada pilihan itu? Salin tautannya, lalu buka di Safari.</p>' : a.ios && !a.tempelan ? '<p class="redup kecil">Saat pertama dibuka dari layar utama, Anda perlu masuk sekali lagi.</p>' : ''),
      kaki: (salinTautan ? '<button type="button" class="btn btn-garis" data-aksi="salin">' + ikon('copy') + 'Salin tautan</button>' : '<button type="button" class="btn btn-garis" data-aksi="sudah">Sudah terpasang</button>') + '<button type="button" class="btn btn-primer" data-tutup>Mengerti</button>',
      aksi: {
        salin: function () { salin(location.origin + location.pathname, 'Tautan disalin.'); },
        sudah: function (b, e, api) { api.tutup(); PWA.tandai(true); Toast.info('Tombol instal disembunyikan. Masih ada di halaman Profil.'); },
        langsung: function (b, e, api) { api.tutup(); PWA.instal(); }
      },
      saatTutup: function () { PWA.lembar = null; } });
  }
};
function tombolInstal() { return '<button type="button" class="btn btn-instal" data-instal="kepala" aria-label="Instal aplikasi"' + (PWA.perlu() ? '' : ' hidden') + '>' + ikon('download') + '<span>Instal<span class="lbr"> aplikasi</span></span></button>'; }
PWA.dengar();

/* ============================================================
   NOTIFIKASI LANGSUNG KE HP (Web Push). Server: 17_NotifikasiHP.gs, penerima: sw.js
   Karyawan menyalakannya sendiri di Profil. Peramban memberi alamat kirim, server menyimpannya satu baris per HP.
   Penanda di HP ini: { u: id karyawan yang menyalakan, e: ekor alamatnya, n: sudah berapa kali didaftarkan ulang diam-diam }
   ============================================================ */
var NotifHP = {
  _sibuk: false,
  /** boot.hp tidak ada = server sebelum 1.8.0, null = dimatikan admin */
  ada: function () { return !MODE_DEMO && !!(Sesi.boot && Sesi.boot.hp) && location.protocol !== 'file:'; },
  dukung: function () { return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window; },
  alat: function () { return PWA.alat().hp ? 'HP' : 'komputer'; },
  tanda: function () { try { return JSON.parse(localStorage.getItem('sa_notif') || 'null'); } catch (e) { return null; } },
  tandai: function (t) { try { if (t) localStorage.setItem('sa_notif', JSON.stringify(t)); else localStorage.removeItem('sa_notif'); } catch (e) { } },
  ekor: function (s) { return s.endpoint.slice(-24); },
  tercatat: function (s) { return !!Sesi.boot && !!Sesi.boot.hp && Sesi.boot.hp.daftar.indexOf(this.ekor(s)) > -1; },
  milikku: function () { var t = this.tanda(); return !!t && !!Sesi.me && t.u === Sesi.me.id; },
  /** alamat yang dibuat dengan kunci server lama tidak bisa dikirimi server yang sekarang */
  cocok: function (s) { var k = s.options && s.options.applicationServerKey; return !k || btoa(String.fromCharCode.apply(null, new Uint8Array(k))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') === Sesi.boot.hp.kunci; },
  langganan: function () { return navigator.serviceWorker.getRegistration().then(function (r) { return r && r.pushManager ? r.pushManager.getSubscription() : null; }); },
  buat: function () {
    var kunci = Sesi.boot.hp.kunci.replace(/-/g, '+').replace(/_/g, '/'), siap = Promise.race([navigator.serviceWorker.ready, jeda(15000).then(function () { throw new ApiError('SW', 'Aplikasi belum selesai disiapkan. Muat ulang halaman, lalu coba lagi.'); })]);
    while (kunci.length % 4) kunci += '=';
    return siap.then(function (r) {
      return r.pushManager.getSubscription().then(function (s) { return s && s.unsubscribe(); }).then(function () { return r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: Uint8Array.from(atob(kunci), function (c) { return c.charCodeAt(0); }) }); });
    }).catch(function (e) {
      if (e instanceof ApiError) throw e;
      throw new ApiError('PUSH', e && e.name === 'NotAllowedError' ? 'Izin notifikasi belum diberikan.' : 'Layanan notifikasi di ' + NotifHP.alat() + ' ini tidak bisa dihubungi. Periksa internetnya, lalu coba lagi. HP tanpa layanan Google memang belum bisa menerimanya.');
    });
  },
  /** s: alamat yang dipakai lagi, atau kosong untuk membuat yang baru */
  sambung: function (s, diam) {
    var self = this, me = Sesi.me.id, lama = this.tanda();
    return Promise.resolve(s || this.buat()).then(function (s) {
      var j = s.toJSON().keys || {}; if (!Sesi.me || Sesi.me.id !== me) return;
      return T('hp.daftar', { endpoint: s.endpoint, p256dh: j.p256dh, auth: j.auth, perangkat: Perangkat.id(), nama: Perangkat.model(), diam: !!diam }, { diam: !!diam, tanpaSegar: true }).then(function () {
        var e = self.ekor(s); self.tandai({ u: me, e: e, n: diam && lama && lama.e === e ? (lama.n || 0) + 1 : 0 });
        if (Sesi.boot && Sesi.boot.hp && !self.tercatat(s)) Sesi.boot.hp.daftar.push(e);
      });
    });
  },
  /** harus dipanggil langsung dari ketukan: peramban menolak permintaan izin yang muncul sendiri */
  nyalakan: function () {
    var self = this, izin; if (Shell.putus()) return Promise.reject(new ApiError('JARINGAN', 'Perlu internet untuk menyalakannya.'));
    try { izin = Notification.requestPermission(); } catch (e) { izin = null; }
    return Promise.resolve(izin).then(function (h) {
      h = h || Notification.permission; if (h !== 'granted') throw new ApiError('IZIN', h === 'denied' ? 'Notifikasi diblokir di ' + self.alat() + ' ini. Lihat cara membukanya di Profil.' : 'Izin belum diberikan. Coba lagi, lalu pilih Izinkan.');
      self._sibuk = true; return self.langganan().then(function (s) { return self.sambung(s && self.cocok(s) && self.tercatat(s) ? s : null); });
    }).then(function (x) { self._sibuk = false; return x; }, function (e) { self._sibuk = false; throw e; });
  },
  matikan: function () {
    var self = this; if (Shell.putus()) return Promise.reject(new ApiError('JARINGAN', 'Perlu internet untuk mematikannya.'));
    return this.langganan().then(function (s) {
      return T('hp.cabut', { endpoint: s ? s.endpoint : '', perangkat: Perangkat.id() }, { tanpaSegar: true }).then(function () { self.tandai(null); self.tunda(); if (s && Sesi.boot && Sesi.boot.hp) Sesi.boot.hp.daftar = Sesi.boot.hp.daftar.filter(function (e) { return e !== self.ekor(s); }); return s && s.unsubscribe(); });
    });
  },
  /** keluar akun: HP ini berhenti menerima saat itu juga, juga tanpa sinyal. Penandanya tetap, jadi menyala lagi bila orang yang sama masuk */
  lepas: function () {
    if (!this.dukung() || !this.milikku() || MODE_DEMO) return;
    API.panggil('hp.cabut', { perangkat: Perangkat.id() }, { diam: true, tanpaSegar: true }).catch(function () { });
    this.langganan().then(function (s) { return s && s.unsubscribe(); }).catch(function () { });
  },
  /** setiap boot dari server: betulkan yang tidak lagi cocok (sandi diganti, alamat diganti peramban, HP dipakai orang lain) */
  selaras: function () {
    var self = this; clearTimeout(this._t); if (!this.dukung()) return;
    this._t = setTimeout(function () {
      var t = self.tanda(), me = Sesi.me && Sesi.me.id; if (!t || !me || !self.ada() || self._sibuk || Shell.putus()) return;
      self._sibuk = true;
      self.langganan().then(function (s) {
        if (t.u !== me) return (s ? T('hp.cabut', { endpoint: s.endpoint }, { diam: true, tanpaSegar: true }).then(function () { return s.unsubscribe(); }) : Promise.resolve()).then(function () { self.tandai(null); });
        if (Notification.permission !== 'granted') return;
        if (s && self.cocok(s) && self.tercatat(s)) { if (t.n) self.tandai({ u: t.u, e: t.e, n: 0 }); return; }
        return self.sambung(s && self.cocok(s) && !(t.e === self.ekor(s) && t.n) ? s : null, true);     // alamat yang sudah pernah didaftarkan ulang lalu hilang lagi berarti memang mati
      }).catch(function () { }).then(function () { self._sibuk = false; if (Router.kini === 'profil') self.gambarKartu(); });
    }, 1500);
  },
  uji: function () {
    var self = this; return this.langganan().then(function (s) { return T('hp.uji', { endpoint: s ? s.endpoint : '' }, { tanpaSegar: true }); }).catch(function (e) {
      if (e.code !== 'HP_LEPAS') throw e;                                       // layanan pesan menyatakan alamatnya mati: buat yang baru, orangnya tidak perlu mematikan dan menyalakan sendiri
      return self.sambung(null, true).then(function () { throw new ApiError('HP_BARU', 'Alamat notifikasi ' + self.alat() + ' ini baru diperbarui. Kirim uji sekali lagi.'); });
    });
  },

  /* ---------- tampilan ---------- */
  tunda: function () { try { localStorage.setItem('sa_notif_nanti', Date.now()); } catch (e) { } },
  bisaDitawarkan: function () { return this.ada() && this.dukung() && Notification.permission !== 'denied' && !this.milikku(); },
  /** ajakan di Beranda: sekali, bisa ditutup, dan muncul lagi paling cepat 30 hari kemudian */
  ajakan: function () {
    var t = 0; try { t = +localStorage.getItem('sa_notif_nanti') || 0; } catch (e) { return ''; }
    if (!this.bisaDitawarkan() || Date.now() - t < 30 * 864e5) return '';
    return '<div class="info-kotak kotak-luring" id="ajak-notif">' + ikon('bell-ring') + '<div><b>Mau diingatkan untuk absen?</b> Pengingat dan kabar pengajuan muncul di layar ' + this.alat() + ' ini, juga saat aplikasi ditutup.<div class="aksi-kotak"><button type="button" class="btn btn-garis btn-kecil" data-aksi="notif-nyala" data-sibuk="Menyalakan…">Nyalakan</button><button type="button" class="btn btn-hantu btn-kecil" data-aksi="notif-nanti">Nanti saja</button></div></div></div>';
  },
  /** → [keadaan, keterangan (html), lencana] */
  keadaan: function () {
    var self = this, a = PWA.alat(), ini = this.alat();
    if (!this.dukung()) return Promise.resolve(a.tempelan ? ['takada', 'Halaman ini dibuka di dalam aplikasi lain, jadi notifikasi tidak bisa dinyalakan. Buka lewat ' + (a.ios ? 'Safari' : 'Chrome') + '.'] : a.ios && !PWA.mandiri() ? ['pasang', 'Di iPhone, notifikasi hanya bisa dinyalakan dari aplikasi yang sudah terpasang di layar utama. Instal dulu, buka dari layar utama, lalu kembali ke halaman ini.']
      : a.ios ? ['takada', 'Perlu iOS 16.4 atau lebih baru. Perbarui iPhone Anda lewat Pengaturan, Umum, Pembaruan Perangkat Lunak.'] : ['takada', 'Peramban ini belum mendukung notifikasi. Coba buka lewat Chrome.']);
    if (Notification.permission === 'denied') return Promise.resolve(['blokir', a.ios ? 'Buka <b>Pengaturan</b> iPhone, pilih <b>Notifikasi</b>, cari <b>Smart Absen</b>, lalu nyalakan <b>Izinkan Notifikasi</b>.' : PWA.mandiri() && a.hp ? 'Tekan lama ikon <b>Smart Absen</b> di layar utama, pilih <b>Info aplikasi</b>, lalu <b>Notifikasi</b>, dan izinkan.' : 'Ketuk ikon di sebelah kiri alamat situs, pilih <b>Izin</b> atau <b>Setelan situs</b>, lalu izinkan <b>Notifikasi</b>.', 'Diblokir']);
    return this.langganan().catch(function () { return null; }).then(function (s) {
      return s && Notification.permission === 'granted' && self.milikku() && self.tercatat(s) ? ['nyala', 'Pengingat absen dan kabar pengajuan muncul di layar ' + ini + ' ini, juga saat aplikasi ditutup.', 'Menyala'] : ['mati', 'Terima pengingat absen dan kabar pengajuan langsung di layar ' + ini + ' ini, juga saat aplikasi ditutup.'];
    });
  },
  kartu: function () { return !this.ada() ? '' : '<section class="kartu" id="kartu-notif" style="margin-top:16px"><div class="kartu-kepala"><h2>Notifikasi di ' + this.alat() + ' ini</h2><div id="st-notif"></div></div><div class="kartu-isi"><p class="redup kecil" id="ket-notif">Memeriksa…</p><div class="aksi-kotak" id="aksi-notif"></div></div></section>'; },
  gambarKartu: function (akar) {
    var e = $('#ket-notif', akar || document), t = $('#st-notif', akar || document), b = $('#aksi-notif', akar || document); if (!e) return;
    this.keadaan().then(function (k) {
      var tombol = function (aksi, ik, teks, sibuk, kelas) { return '<button type="button" class="btn ' + (kelas || 'btn-garis') + ' btn-kecil" data-aksi="' + aksi + '"' + (sibuk ? ' data-sibuk="' + sibuk + '"' : '') + '>' + (ik ? ikon(ik) : '') + teks + '</button>'; };
      e.innerHTML = k[1]; t.innerHTML = k[2] ? lencana(k[0] === 'nyala' ? 'aktif' : 'nonaktif', k[2]) : '';
      b.innerHTML = k[0] === 'nyala' ? tombol('notif-uji', 'send', 'Kirim uji', 'Mengirim…') + tombol('notif-mati', '', 'Matikan', 'Mematikan…', 'btn-hantu') : k[0] === 'mati' ? tombol('notif-nyala', 'bell-ring', 'Nyalakan', 'Menyalakan…', 'btn-primer') : k[0] === 'blokir' ? tombol('notif-cek', 'rotate-ccw', 'Periksa lagi') : k[0] === 'pasang' ? '<button type="button" class="btn btn-garis btn-kecil" data-instal="notif">' + ikon('download') + 'Cara instal</button>' : '';
      b.hidden = !b.innerHTML;
    });
  },
  /** dipakai Profil dan Beranda */
  aksi: function (lain) {
    var self = this, uji = function (b) { sibuk(b, self.uji()).then(function (r) { Toast.sukses(r.pesan); }, function (e) { Toast[e.code === 'HP_BARU' ? 'info' : 'galat'](pesanGalat(e)); }); };
    return Object.assign({
      'notif-nyala': function (b) { sibuk(b, self.nyalakan()).then(function () { var a = $('#ajak-notif'); if (a) a.remove(); self.gambarKartu(); Toast.sukses('Notifikasi menyala di ' + self.alat() + ' ini.', { aksi: 'Kirim uji', klik: function () { uji(null); }, lama: 8000 }); }, function (e) { self.gambarKartu(); Toast[e.code === 'IZIN' ? 'peringatan' : 'galat'](pesanGalat(e), { lama: 6000 }); }); },
      'notif-nanti': function (b) { self.tunda(); b.closest('.kotak-luring').remove(); },
      'notif-mati': function (b) { sibuk(b, self.matikan()).then(function () { Toast.info('Notifikasi di ' + self.alat() + ' ini dimatikan.'); }, function (e) { Toast.galat(pesanGalat(e)); }).then(function () { self.gambarKartu(); }); },
      'notif-uji': uji, 'notif-cek': function () { self.gambarKartu(); if (Notification.permission === 'denied') Toast.peringatan('Masih diblokir.'); }
    }, lain || {});
  },
  dengar: function () {
    if (!('serviceWorker' in navigator)) return;
    navigator.serviceWorker.addEventListener('message', function (e) {
      var d = e.data || {}; if (MODE_DEMO) return;
      if (d.jenis === 'buka' && /^#\/[\w-]/.test(d.u)) Router.ke(d.u); else if (d.jenis === 'notif-masuk') Polling.tarik(true);
    });
  }
};
NotifHP.dengar();

/* ============================================================
   MULAI
   ============================================================ */
function mulaiAplikasi() {
  PWA.daftar();
  // js/config.js tidak termuat, biasanya karena tanpa internet: jangan dikira mode demo
  if (!window.CONFIG) { $('#app').innerHTML = kosong('wifi-off', 'Tidak dapat terhubung', 'Periksa koneksi internet, lalu coba lagi.', '<button class="btn btn-primer" onclick="location.reload()">Coba lagi</button>'); return; }
  Polling.mulai();
  if (TAB_DEMO && !Gudang.getItem('sa_token')) Demo.lepas();
  var siap = MODE_DEMO ? Demo.siapkan() : Promise.resolve();
  if (TAB_DEMO) siap = siap.catch(function (e) { Demo.lepas(); Toast.galat(pesanGalat(e)); });
  siap.then(function () {
    var punya = Sesi.muat();
    if (!punya) { Router.tampilkan(); return; }
    var bootLama = Sesi.bootTersimpan(), salinan = bootLama ? null : Luring.boot(), tampil = false;
    var pakai = function (b) { tampil = true; Sesi.terapkanBoot(b, true); if (bootLama) Data.pulihkanSesi(); else Luring.pulihkan(); Router.tampilkan(); Luring.bangun(); };
    var segar = function (b, lama) { if (hashData(b) !== hashData(lama)) { Shell.gambarMenu(); if (Router.kini && !Router.boleh(Router.kini)) Router.ke('#/' + halamanAwal()); } };
    if (bootLama) {                                           // F5 tanpa menunggu: gambar dari boot tersimpan
      pakai(bootLama);
      API.panggil('auth.boot', {}, { diam: true }).then(function (b) { Sesi.terapkanBoot(b); segar(b, bootLama); }).catch(function () { });
      return;
    }
    $('#app').innerHTML = '<div style="min-height:100vh;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:14px;background:var(--navy);color:#fff"><img src="icons/icon-192.png" width="64" height="64" style="border-radius:16px" alt=""><span class="putar" style="width:22px;height:22px;border:2px solid #C9A227;border-right-color:transparent;border-radius:50%;animation:putar .7s linear infinite"></span></div>';
    // aplikasi pernah dibuka di HP ini: tanpa sinyal langsung tampil dari salinan, sinyal lemah menunggu sebentar saja
    var tunggu = salinan && navigator.onLine !== false ? setTimeout(function () { if (!tampil) pakai(salinan); }, 4000) : 0;
    if (salinan && navigator.onLine === false) pakai(salinan);
    API.hangatkan('boot');
    Sesi.muatBoot().then(function (b) { clearTimeout(tunggu); if (tampil) return segar(b, salinan); tampil = true; Router.tampilkan(); Luring.bangun(); }, function (e) {
      clearTimeout(tunggu); if (e.code === 'AUTH_REQUIRED' || tampil) return;
      if (salinan) return pakai(salinan);
      Toast.galat(pesanGalat(e)); $('#app').innerHTML = kosong('wifi-off', 'Tidak dapat terhubung', pesanGalat(e), '<button class="btn btn-primer" onclick="location.reload()">Coba lagi</button>');
    });
  }, function (e) { $('#app').innerHTML = kosong('alert-circle', 'Gagal memulai', pesanGalat(e)); });
}
