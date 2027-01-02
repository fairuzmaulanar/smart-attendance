/* ============================================================
   HALAMAN ADMIN / HRD / OWNER (dimuat malas)
   Dashboard · Monitoring · Kecurigaan · Persetujuan · Karyawan ·
   Organisasi · Jadwal · Perangkat · Laporan · Pos Scan QR · Rekap Scan ·
   Pengumuman · Pengaturan · Hak Akses · Audit · Migrasi
   ============================================================ */
'use strict';
window.HalAdmin = true;
function opsiSelect(list, nilai, kosong, kunci, label) {
  kunci = kunci || 'id'; label = label || 'nama';
  return (kosong !== undefined ? '<option value="">' + esc(kosong) + '</option>' : '') + list.map(function (x) { return '<option value="' + esc(x[kunci]) + '"' + (String(nilai) === String(x[kunci]) ? ' selected' : '') + '>' + esc(typeof label === 'function' ? label(x) : x[label]) + '</option>'; }).join('');
}
function selOrang(nama, sub) { return '<div class="sel-orang">' + avatar(nama) + '<div><b>' + esc(nama) + '</b><small>' + esc(sub || '') + '</small></div></div>'; }
function hariIniTz() { return tglLokal(Jam.sekarang(), Jam.zona); }
/* selisih terhadap hari sebelumnya, dalam kata */
function selisihTeks(kini, lalu) { return kini === lalu ? 'tidak berubah' : Math.abs(kini - lalu) + (kini > lalu ? ' lebih banyak' : ' lebih sedikit'); }
function sisaKontrakUi(sisa, lengkap) { // lengkap: sebut kata "Kontrak" karena di kartu HP tidak ada kepala kolom
  return sisa === null || sisa === undefined ? '' : sisa < 0 ? lencana('ditolak', (lengkap ? 'Kontrak lewat ' : 'Lewat ') + (-sisa) + ' hari') : '<span class="lencana ' + (sisa <= 14 ? 'l-tolak' : sisa <= 45 ? 'l-telat' : 'l-netral') + '">' + (lengkap ? 'Kontrak habis ' : '') + (sisa === 0 ? (lengkap ? 'hari ini' : 'Hari ini') : sisa + ' hari lagi') + '</span>';
}
var REF = function () { return Q('ref.data'); };

/* Kepala lembar detail: orangnya, keterangan, lalu lencana (di HP lencana pindah ke bawah nama) */
function kepalaOrang(nama, ket, tanda) { return '<div class="kepala-orang">' + avatar(nama, 'besar') + '<div><h2>' + esc(nama) + '</h2>' + ket.map(function (k) { return '<div class="redup kecil">' + k + '</div>'; }).join('') + '</div>' + (tanda ? '<span class="ko-tanda">' + tanda + '</span>' : '') + '</div>'; }

/* ---------- Ekspor (SheetJS / jsPDF dimuat saat dibutuhkan) ---------- */
function bahanUnduh(o) { return Object.assign({ perusahaan: (Sesi.boot && Sesi.boot.setting.NAMA_PERUSAHAAN) || '', oleh: Sesi.me.nama, dibuat: waktuIndo(tglLokal(Jam.sekarang(), Jam.zona) + ' ' + jamLokal(Jam.sekarang(), Jam.zona)) }, o); }
var Ekspor = {
  nama: function (lap, ext) { return (lap.judul + ' ' + (lap.dari || '') + (lap.sampai && lap.sampai !== lap.dari ? ' sd ' + lap.sampai : '')).replace(/[^\w\- ]+/g, '').replace(/\s+/g, ' ').trim() + '.' + ext; },
  nilai: function (b, k) { var v = b[k[0]]; return v === undefined || v === null ? '' : v; },
  // isian yang diawali = + - @ dianggap rumus oleh Excel; diberi tanda petik supaya tetap terbaca sebagai teks
  csv: function (lap) {
    var baris = [lap.kolom.map(function (k) { return k[1]; })].concat(lap.baris.map(function (b) { return lap.kolom.map(function (k) { return Ekspor.nilai(b, k); }); }));
    var teks = baris.map(function (r) { return r.map(function (v) { v = String(v); if (/^[=@\t\r]|^[+\-](?![\d\s().,-]*$)/.test(v)) v = "'" + v; return /[",;\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(','); }).join('\r\n');
    unduhBlob(new Blob(['\ufeff' + teks], { type: 'text/csv;charset=utf-8' }), Ekspor.nama(lap, 'csv'));
  },
  xlsx: function (lap) {
    return muatSkrip('vendor/xlsx.mini.min.js').then(function () {
      var kepala = [[lap.perusahaan || ''], [lap.judul], ['Periode: ' + (lap.periode || '')], ['Dibuat: ' + (lap.dibuat || '') + (lap.oleh ? ' oleh ' + lap.oleh : '')], []];
      var data = kepala.concat([lap.kolom.map(function (k) { return k[1]; })]).concat(lap.baris.map(function (b) { return lap.kolom.map(function (k) { var v = Ekspor.nilai(b, k); return k[2] === 'angka' && v !== '' ? Number(v) : v; }); }));
      var ws = XLSX.utils.aoa_to_sheet(data); ws['!cols'] = lap.kolom.map(function (k) { return { wch: Math.max(10, Math.min(40, k[1].length + 4)) }; });
      ws['!merges'] = [0, 1, 2, 3].map(function (r) { return { s: { r: r, c: 0 }, e: { r: r, c: Math.max(0, lap.kolom.length - 1) } }; });
      var wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'Data');
      (lap.lembar || []).forEach(function (l) { XLSX.utils.book_append_sheet(wb, l[1](), l[0]); });
      if (lap.ringkas) XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['Ringkasan', '']].concat(Object.keys(lap.ringkas).map(function (k) { return [k, lap.ringkas[k]]; })).concat(lap.catatan ? [[], [lap.catatan]] : [])), 'Ringkasan');
      XLSX.writeFile(wb, Ekspor.nama(lap, 'xlsx'));
    });
  },
  pdf: function (lap) {
    return muatSkrip('vendor/jspdf.umd.min.js').then(function () { return muatSkrip('vendor/jspdf.plugin.autotable.min.js'); }).then(function () {
      var doc = new window.jspdf.jsPDF({ orientation: lap.kolom.length > 7 ? 'landscape' : 'portrait', unit: 'mm', format: 'a4' }), W = doc.internal.pageSize.getWidth();
      doc.setFillColor(15, 42, 74); doc.rect(0, 0, W, 22, 'F'); doc.setTextColor(255); doc.setFontSize(13); doc.setFont('helvetica', 'bold'); doc.text(lap.judul, 12, 10);
      doc.setFontSize(9); doc.setFont('helvetica', 'normal'); doc.text((lap.perusahaan || '') + ' · Periode ' + (lap.periode || ''), 12, 16); doc.setFillColor(201, 162, 39); doc.rect(0, 22, W, 1.2, 'F');
      doc.setTextColor(27, 36, 48); var y = 30;
      if (lap.ringkas) { doc.setFontSize(9); doc.text(Object.keys(lap.ringkas).map(function (k) { return k + ': ' + lap.ringkas[k]; }).join('   ·   '), 12, y); y += 5; }
      if (lap.catatan) { doc.setFontSize(7.5); var bc = doc.splitTextToSize(lap.catatan, W - 24); doc.text(bc, 12, y); y += bc.length * 3.4 + 2; }
      doc.autoTable({ startY: y, head: [lap.kolom.map(function (k) { return k[1]; })], body: lap.baris.map(function (b) { return lap.kolom.map(function (k) { var v = Ekspor.nilai(b, k); return k[2] === 'angka' && v !== '' && isFinite(v) ? angka(v, 2) : String(v); }); }),
        styles: { fontSize: 7.5, cellPadding: 1.6 }, headStyles: { fillColor: [15, 42, 74], textColor: 255, fontStyle: 'bold' }, alternateRowStyles: { fillColor: [248, 250, 252] }, margin: { left: 10, right: 10 },
        didDrawPage: function () { doc.setFontSize(7.5); doc.setTextColor(120); doc.text('Smart Attendance · dibuat ' + (lap.dibuat || '') + ' · hal. ' + doc.internal.getNumberOfPages(), 10, doc.internal.pageSize.getHeight() - 6); } });
      doc.save(Ekspor.nama(lap, 'pdf'));
    });
  },
  // di HP ketiganya diringkas jadi satu tombol yang membuka lembar pilihan
  tombol: function () { return '<button type="button" class="btn btn-garis btn-kecil saat-sempit" data-aksi="unduh">' + ikon('download') + 'Unduh</button><div class="grup-btn ekspor saat-lebar"><button class="btn btn-garis btn-kecil" data-aksi="xlsx">' + ikon('file-spreadsheet') + 'Excel</button><button class="btn btn-garis btn-kecil" data-aksi="pdf">' + ikon('file-text') + 'PDF</button><button class="btn btn-garis btn-kecil" data-aksi="csv">' + ikon('file-down') + 'CSV</button></div>'; },
  pasang: function (ambilLap) {
    var siap = function () { var lap = ambilLap(); if (lap && lap.baris.length) return lap; Toast.peringatan('Tidak ada data untuk diunduh.'); };
    var jalan = function (fn, b) { var lap = siap(); if (!lap) return; sibuk(b, Promise.resolve(fn(lap))).then(function () { Toast.sukses('Berkas diunduh.'); }, function (e) { Toast.galat(pesanGalat(e)); }); };
    return { xlsx: function (b) { jalan(Ekspor.xlsx, b); }, pdf: function (b) { jalan(Ekspor.pdf, b); }, csv: function (b) { jalan(Ekspor.csv, b); },
      unduh: function (b) { if (siap()) pilihLembar('Unduh data', [['xlsx', 'file-spreadsheet', 'Excel', 'Bisa dihitung dan diolah lagi'], ['pdf', 'file-text', 'PDF', 'Siap dicetak atau dibagikan'], ['csv', 'file-down', 'CSV', 'Untuk dipindahkan ke aplikasi lain']]).then(function (p) { if (p) jalan(Ekspor[p], b); }); } };
  }
};

/* ---------- Peta (Leaflet + OpenStreetMap, dimuat saat dibutuhkan) ---------- */
var Peta = {
  siap: function () { muatCss('vendor/leaflet/leaflet.css'); return muatSkrip('vendor/leaflet/leaflet.js').then(function () { L.Icon.Default.imagePath = 'vendor/leaflet/images/'; }); },
  buat: function (el, lat, lng, zoom) {
    var m = L.map(el, { zoomControl: true, attributionControl: true }).setView([lat || -6.2, lng || 106.82], zoom || 16);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap' }).addTo(m);
    setTimeout(function () { m.invalidateSize(); }, 120); return m;
  },
  titik: function (m, lat, lng, warna, popup) { var c = L.circleMarker([lat, lng], { radius: 7, color: '#fff', weight: 2, fillColor: warna, fillOpacity: 1 }).addTo(m); if (popup) c.bindPopup(popup); return c; },
  kantor: function (m, c) { L.circle([c.lat, c.lng], { radius: c.radius, color: '#1F4E8C', weight: 1.5, fillColor: '#1F4E8C', fillOpacity: .08 }).addTo(m); L.circleMarker([c.lat, c.lng], { radius: 5, color: '#0F2A4A', fillColor: '#C9A227', fillOpacity: 1, weight: 2 }).addTo(m).bindTooltip(c.nama); }
};
var WARNA_STATUS = { hadir: '#1A875B', valid: '#1A875B', terlambat: '#E39B1B', ditandai: '#E07A2E', ditolak: '#C94141', pulang_cepat: '#387AB9' };

/* ---------- Istirahat: dipakai monitoring & laci detail ---------- */
/* x = istirahat satu orang dari server. Menit yang sedang berjalan dihitung di sini supaya tetap benar selama halaman terbuka */
function hitungIst(x, now) { var n = x.sejak ? x.tutup + Istirahat.menit(x.sejak, now) : x.menit; return { menit: n, lewat: x.sejak ? (n > x.jatah + x.toleransi ? n - x.jatah : 0) : x.lewat }; }
function lencanaIst(x, now, lengkap) {      // lengkap: di HP tidak ada judul kolom, jadi kata istirahatnya ikut ditulis
  var h = hitungIst(x, now), lw = lengkap ? 'Istirahat lewat ' : 'Lewat ', l = function (w, ik, t) { return '<span class="lencana ' + w + '">' + ikon(ik) + t + '</span>'; };
  return x.kode === 'jalan' ? (h.lewat ? l('l-tandai', 'coffee', lw + h.lewat + ' mnt') : l('l-info', 'coffee', 'Istirahat ' + h.menit + ' mnt')) : h.lewat ? l('l-telat', 'clock', lw + h.lewat + ' mnt') : x.kode === 'lupa' ? l('l-telat', 'clock', lengkap ? 'Istirahat tidak diakhiri' : 'Tidak diakhiri') : x.kode === 'tanpa' ? '<span class="redup kecil">Tidak tercatat</span>' : '';
}
function bagianIst(d) {
  var i = d.istirahat; if (!i) return '';
  return '<div class="baris-antara" style="margin:18px 0 10px"><h2>Istirahat' + (i.menit ? ' <span class="redup">' + i.menit + ' dari ' + i.jatah + ' menit</span>' : '') + '</h2>' + (d.bisaKoreksi && i.daftar.length < 6 ? '<button type="button" class="btn btn-kecil btn-garis" data-ist="">' + ikon('plus') + 'Tambah</button>' : '') + '</div>' +
    (i.daftar.length ? '<div class="kartu daftar daftar-ist">' + i.daftar.map(function (x) {
      var ket = [x.kode === 'lupa' ? 'Tombol selesai tidak ditekan, jadi lamanya tidak dihitung' : x.kode === 'pulang' ? 'Berakhir bersama absen pulang' : '', x.alasan ? 'Alasan: ' + esc(x.alasan) : '', x.luring ? 'Tanpa sinyal' : '', x.koreksi ? 'Hasil koreksi' : ''].filter(Boolean).join('. ');
      return '<div><div class="isi"><b class="num">' + x.mulai + ' – ' + (x.selesai || (x.kode === 'jalan' ? 'sekarang' : 'belum diakhiri')) + '</b>' + (ket ? '<small>' + ket + '</small>' : '') + '</div><div class="ujung">' + (x.kode === 'lupa' ? '' : '<b class="num">' + x.menit + ' mnt</b>') + '</div>' + (d.bisaKoreksi ? '<button type="button" class="btn btn-ikon btn-hantu" data-ist="' + x.id + '" aria-label="Betulkan istirahat ' + x.mulai + '">' + ikon('pencil') + '</button>' : '') + '</div>'; }).join('') + '</div>' +
      (i.lewat ? '<div class="peringatan-kotak" style="margin-top:10px">' + ikon('coffee') + '<div><b>Lewat ' + i.lewat + ' menit</b> dari jatah ' + i.jatah + ' menit.</div></div>' : '')
      : '<p class="redup">' + (i.kode === 'tanpa' ? 'Belum ada catatan istirahat, padahal sudah bekerja lebih dari 5 jam.' : 'Belum ada catatan istirahat.') + '</p>');
}
function formIstirahat(k, tgl, x, selesai) {
  Modal.buka({ judul: (x ? 'Betulkan' : 'Tambah') + ' istirahat ' + k.nama, isi: '<form id="f-istk" novalidate><p class="redup" style="margin-bottom:14px">' + hariIndo(tgl) + ', ' + tglIndo(tgl, true) + '. Perubahan ini dicatat di Audit Log atas nama Anda.</p>' +
    '<div class="kisi-2"><div class="bidang"><label class="wajib">Jam mulai</label><input class="input" type="time" name="jam_mulai" value="' + (x ? x.mulai : '') + '"></div><div class="bidang"><label class="wajib">Jam selesai</label><input class="input" type="time" name="jam_selesai" value="' + (x && x.kode !== 'pulang' ? x.selesai : '') + '"></div></div>' +
    '<div class="bidang"><label class="wajib">Alasan</label><textarea class="textarea" name="alasan" rows="3" maxlength="300" placeholder="mis. lupa menekan tombol selesai"></textarea></div></form>',
    kaki: (x ? '<button class="btn btn-hantu" data-aksi="hapus" style="margin-right:auto">' + ikon('trash-2') + 'Hapus</button>' : '') + '<button class="btn btn-garis" data-tutup>Batal</button><button class="btn btn-primer" data-aksi="simpan" data-sibuk="Menyimpan…">Simpan</button>',
    aksi: { simpan: function (b, e, api) { kirim(b, api, false); }, hapus: function (b, e, api) { kirim(b, api, true); } } });
  function kirim(b, api, hapus) {
    var f = $('#f-istk', api.el), v = bacaForm(f); v.id_karyawan = k.id; v.tanggal = tgl; if (x) v.id = x.id; if (hapus) v.hapus = true;
    sibuk(b, T('istirahat.koreksi', v)).then(function (r) { api.tutup(); Toast.sukses(r.pesan); if (selesai) selesai(); Router.muatUlang(); }, function (er) { tampilGalat(f, er); });
  }
}

/* ---------- Detail absensi (laci): dipakai monitoring & kecurigaan ---------- */
function detailAbsensi(idk, tgl, setelah) {
  var lc = Laci.buka({ judul: 'Detail absensi', lebar: 'lebar', isi: kerangka('kartu') });
  Q('monitor.detail', { id_karyawan: idk, tanggal: tgl }).then(function (d) {
    if (lc.ditutup) return;
    var sah = function (r) { return r.status !== 'ditolak' && r.status !== 'diganti'; };
    var k = d.karyawan, masuk = d.rekaman.filter(function (r) { return r.jenis === 'masuk' && sah(r); })[0], pulang = d.rekaman.filter(function (r) { return r.jenis === 'pulang' && sah(r); })[0];
    var kasus = d.kecurigaan.filter(function (c) { return c.status === 'baru'; }), bolehTindak = Sesi.bolehUbah('kecurigaan', ['HRD', 'MANAGER']);
    var fig = function (r, label, ref) { return '<figure><div class="bingkai" ' + (ref ? 'data-ref="' + k.id + '"' : r && r.foto ? 'data-f="' + r.id + '"' : '') + '>' + ikon(ref ? 'user-round' : 'image-off') + '</div><figcaption>' + label + (r ? ' · ' + String(r.waktu).slice(11, 16) : '') + '</figcaption></figure>'; };
    lc.isi.innerHTML = kepalaOrang(k.nama, ['NIK ' + esc(k.nik) + ' · ' + esc(k.departemen || '-') + ' · ' + esc(k.cabang || '-'), hariIndo(d.tgl) + ', ' + tglIndo(d.tgl, true) + ' · ' + jamUtuh(esc(d.jadwal))]) +
      '<div class="foto-banding">' + fig(masuk, 'Masuk') + fig(pulang, 'Pulang') + fig(null, 'Referensi wajah', d.foto_ref) + '</div>' +
      (kasus.length ? '<div class="peringatan-kotak" style="margin-top:16px">' + ikon('shield-alert') + '<div><b>' + kasus.length + ' kasus menunggu tinjauan</b><br>' + kasus.map(function (c) { return esc(c.detail); }).join('<br>') + '</div></div>' : '') +
      '<div class="baris-antara" style="margin:18px 0 10px"><h2>Rekaman (' + d.rekaman.length + ')</h2>' + (d.bisaKoreksi ? '<button type="button" class="btn btn-kecil btn-garis" data-koreksi>' + ikon('pencil') + 'Koreksi absen</button>' : '') + '</div>' + (d.rekaman.length ? d.rekaman.map(function (r) {
        return '<div class="kartu kartu-isi" style="margin-bottom:10px;padding:14px"><div class="baris-antara"><b>' + (r.jenis === 'masuk' ? 'Masuk' : 'Pulang') + ' · <span class="num">' + esc(String(r.waktu).slice(11, 19)) + '</span></b>' + lencana(r.status, r.status === 'terlambat' ? 'Terlambat ' + r.telat + 'm' : null) + '</div>' +
          '<dl class="kunci-baris" style="margin-top:10px"><dt>Metode</dt><dd>' + esc({ WAJAH: 'Verifikasi wajah + GPS', QR: 'Scan QR petugas', MANUAL: 'Centang manual petugas', VERIFIKASI: 'Permintaan verifikasi manual', IMPOR: 'Impor / data contoh', KOREKSI: 'Koreksi absen' }[r.metode] || r.metode) + (r.luring ? ', tanpa sinyal' : '') + (r.petugas ? ' · ' + esc(r.petugas) : '') + '</dd>' +
          (r.jarak !== null ? '<dt>Lokasi</dt><dd>' + angka(r.jarak, 0) + '\u00a0m dari kantor · akurasi ' + (r.akurasi !== null ? angka(r.akurasi, 0) + '\u00a0m' : '-') + '</dd>' : '') +
          (r.skor_wajah !== null ? '<dt>Kecocokan wajah</dt><dd><div class="baris"><div class="meter" style="flex:1"><i style="width:' + r.skor_wajah + '%;background:' + (r.skor_wajah >= 70 ? '#1A875B' : '#E39B1B') + '"></i></div><b>' + r.skor_wajah + '%</b></div></dd>' : '') +
          (r.liveness ? '<dt>Liveness</dt><dd>' + (r.liveness === 'lolos' ? 'Lolos' : 'Gagal') + '</dd>' : '') + '<dt>Skor risiko</dt><dd>' + r.risiko + (r.sinyal.length ? ' · ' + r.sinyal.map(esc).join('; ') : '') + '</dd>' +
          (r.waktu_klien ? '<dt>Jam HP</dt><dd>' + esc(r.waktu_klien) + '</dd>' : '') + (r.perangkat ? '<dt>Perangkat</dt><dd>' + esc(r.perangkat) + '</dd>' : '') + (r.catatan ? '<dt>Catatan</dt><dd>' + esc(r.catatan) + '</dd>' : '') + (r.ditinjau ? '<dt>Ditinjau</dt><dd>' + esc(r.ditinjau) + '</dd>' : '') + '</dl></div>';
      }).join('') : '<p class="redup">Tidak ada rekaman absensi.</p>') + bagianIst(d) +
      '<h2 style="margin:18px 0 10px">Lokasi</h2><div class="peta kecil" id="peta-detail"></div>';
    if (kasus.length && bolehTindak) {
      var kaki = document.createElement('div'); kaki.className = 'l-kaki';
      kaki.innerHTML = '<button class="btn btn-garis" data-t="ulang">' + ikon('rotate-ccw') + 'Minta absen ulang</button><button class="btn btn-bahaya" data-t="tolak">' + ikon('x') + 'Tolak</button><button class="btn btn-sukses" data-t="terima">' + ikon('check') + 'Terima</button>';
      $('.laci-panel', lc.el).appendChild(kaki);
      kaki.addEventListener('click', function (e) { var b = e.target.closest('[data-t]'); if (b) tindakKasus(kasus.map(function (c) { return c.id; }), b.dataset.t, function () { lc.tutup(); if (setelah) setelah(); }); });
    }
    var tk = $('[data-koreksi]', lc.isi); if (tk) tk.addEventListener('click', function () { formKoreksiHrd(k, d.tgl, masuk, pulang, function () { lc.tutup(); if (setelah) setelah(); }); });
    $$('[data-ist]', lc.isi).forEach(function (el) { el.addEventListener('click', function () { formIstirahat(k, d.tgl, d.istirahat.daftar.filter(function (x) { return x.id === el.dataset.ist; })[0], function () { lc.tutup(); if (setelah) setelah(); }); }); });
    $$('[data-f]', lc.isi).forEach(function (el) { Foto.ambil({ id: el.dataset.f, tgl: d.tgl }).then(function (u) { if (u) el.innerHTML = '<img src="' + u + '" width="300" height="400" alt="Foto absensi">'; }).catch(function () { }); });
    $$('[data-ref]', lc.isi).forEach(function (el) { Foto.ambil({ ref: el.dataset.ref }).then(function (u) { if (u) el.innerHTML = '<img src="' + u + '" width="300" height="400" alt="Foto referensi wajah">'; }).catch(function () { }); });
    var titik = d.rekaman.filter(function (r) { return r.lat !== null; });
    if (d.cabang || titik.length) Peta.siap().then(function () {
      if (lc.ditutup) return; var p = titik[0] || d.cabang, m = Peta.buat($('#peta-detail', lc.isi), p.lat, p.lng, 17);
      if (d.cabang) Peta.kantor(m, d.cabang);
      titik.forEach(function (r) { Peta.titik(m, r.lat, r.lng, WARNA_STATUS[r.status] || '#5B6676', (r.jenis === 'masuk' ? 'Masuk ' : 'Pulang ') + String(r.waktu).slice(11, 16) + ' · ' + (r.jarak !== null ? angka(r.jarak, 0) + ' m' : '')); });
    }).catch(function () { $('#peta-detail', lc.isi).innerHTML = '<div class="kosong">Peta tidak dapat dimuat.</div>'; });
  }, function (e) { lc.isi.innerHTML = kosong('alert-circle', 'Gagal memuat', pesanGalat(e)); });
}
function formKoreksiHrd(k, tgl, masuk, pulang, selesai) {
  var jam = function (r) { return r ? String(r.waktu).slice(11, 16) : ''; };
  Modal.buka({ judul: 'Koreksi absen ' + k.nama, isi: '<form id="f-kor" novalidate><p class="redup" style="margin-bottom:14px">' + hariIndo(tgl) + ', ' + tglIndo(tgl, true) + '. Kosongkan jam yang tidak diubah. Rekaman lama tetap tersimpan, dan perubahan ini dicatat di Audit Log atas nama Anda.</p>' +
    '<div class="kisi-2"><div class="bidang"><label>Jam masuk</label><input class="input" type="time" name="jam_masuk"><div class="bantu">Tercatat: ' + (jam(masuk) || 'tidak ada') + '</div></div><div class="bidang"><label>Jam pulang</label><input class="input" type="time" name="jam_pulang"><div class="bantu">Tercatat: ' + (jam(pulang) || 'tidak ada') + '</div></div></div>' +
    '<div class="bidang"><label class="wajib">Alasan</label><textarea class="textarea" name="alasan" rows="3" maxlength="300" placeholder="mis. HP rusak, kehadiran dikonfirmasi atasan"></textarea></div></form>',
    kaki: (pulang ? '<button class="btn btn-hantu" data-aksi="batalPulang" style="margin-right:auto">' + ikon('x') + 'Batalkan absen pulang</button>' : '') + '<button class="btn btn-garis" data-tutup>Batal</button><button class="btn btn-primer" data-aksi="simpan" data-sibuk="Menyimpan…">Simpan koreksi</button>',
    aksi: { simpan: function (b, e, api) { kirim(b, api, false); }, batalPulang: function (b, e, api) { kirim(b, api, true); } } });
  function kirim(b, api, hapus) {
    var f = $('#f-kor', api.el), v = bacaForm(f); v.id_karyawan = k.id; v.tanggal = tgl; if (hapus) v.hapusPulang = true;
    sibuk(b, T('absen.koreksiHrd', v)).then(function (r) { api.tutup(); Toast.sukses(r.pesan); if (selesai) selesai(); Router.muatUlang(); }, function (er) { tampilGalat(f, er); });
  }
}
function tindakKasus(ids, aksi, selesai) {
  var teks = { terima: ['Terima absensi?', 'Absensi akan dianggap sah sesuai status dasarnya (valid/terlambat).', 'Terima'], tolak: ['Tolak absensi?', 'Absensi akan ditolak dan tidak dihitung hadir.', 'Tolak'], ulang: ['Minta absen ulang?', 'Absensi ini dibatalkan dan karyawan diberi tahu untuk absen ulang.', 'Kirim permintaan'] }[aksi];
  konfirmasi(teks[0], teks[1], { catatan: aksi === 'terima' ? 'Catatan (opsional)' : 'Catatan untuk karyawan', catatanWajib: aksi !== 'terima', bahaya: aksi === 'tolak', label: teks[2] }).then(function (c) {
    if (c === false) return;
    T('curiga.tindak', { ids: ids, aksi: aksi, catatan: c === true ? '' : c }).then(function (r) { Toast.sukses(r.diproses + ' kasus diproses.'); if (selesai) selesai(); Router.muatUlang(); }, function (e) { Toast.galat(pesanGalat(e)); });
  });
}

/* ============================================================
   DASHBOARD
   ============================================================ */
/* Persiapan sebelum dipakai karyawan: hanya untuk Super Admin, hanya menampilkan yang belum beres, dan hilang sendiri setelah semuanya selesai */
var NAMA_BAWAAN = 'PT Contoh Sejahtera', SERVER_BARU = '1.16.0';
var Persiapan = {
  sembunyi: function (ya) { try { if (ya === undefined) return localStorage.getItem('sa_siap') === '1'; if (ya) localStorage.setItem('sa_siap', '1'); else localStorage.removeItem('sa_siap'); } catch (e) { } return false; },
  bawaan: function (c) { return Math.abs(c.lat + 6.175392) < 1e-5 && Math.abs(c.lng - 106.827153) < 1e-5; },   // titik kantor dari setup: Monas
  daftar: function (siap, cabang) {
    var x = [], nama = (Sesi.boot.setting || {}).NAMA_PERUSAHAAN || '', monas = (cabang || []).filter(Persiapan.bawaan)[0];
    if (serverSebelum(SERVER_BARU)) x.push(['server', 'Perbarui kode server ke ' + SERVER_BARU, 'Server masih versi ' + esc(versiServer()) + '. Tempel berkas terbaru di Apps Script, lalu buat versi baru lewat Kelola deployment.']);
    if (!nama || nama === NAMA_BAWAAN) x.push(['building-2', 'Isi nama perusahaan', nama ? 'Masih "' + esc(nama) + '". Nama ini tampil di aplikasi dan laporan.' : 'Nama ini tampil di aplikasi dan laporan.', '#/pengaturan']);
    if (monas) x.push(['map-pin', 'Atur titik kantor', esc(monas.nama) + ' masih di titik bawaan (Monas), jadi absen karyawan akan ditolak karena terlalu jauh.', '#/organisasi']);
    if (siap && siap.contoh) x.push(['trash-2', 'Hapus ' + siap.contoh + ' karyawan contoh', 'Jalankan <code>hapusContohLengkap</code> di Apps Script sebelum data asli dimasukkan.']);
    if (siap && !siap.asli) x.push(['user-plus', 'Masukkan data karyawan', 'Tambah satu per satu, atau impor dari berkas CSV.', '#/karyawan']);
    if (siap && !siap.mulai) x.push(['calendar-days', 'Isi tanggal mulai dipakai', 'Hari kerja sebelum tanggal ini tidak dihitung alpa.', '#/pengaturan']);
    if (siap && siap.adminTerjadwal) x.push(['user-round', 'Keluarkan akun admin dari hitungan absen', 'Ubah jadwal kerja akun Super Admin menjadi Fleksibel. Bila tidak, akun ini tercatat alpa setiap hari.', '#/karyawan']);
    if (CFG.TOMBOL_DEMO !== false) x.push(['mouse-pointer-click', 'Matikan tombol akun demo', 'Ubah <code>TOMBOL_DEMO</code> menjadi <code>false</code> di js/config.js, supaya tidak ada yang mengira absen di mode demo sudah tercatat.']);
    return x;
  },
  html: function (siap, cabang) {
    if (MODE_DEMO || !Sesi.me || Sesi.me.role !== 'SUPERADMIN' || this.sembunyi()) return '';
    var x = this.daftar(siap, cabang); if (!x.length) return '';
    return '<section class="kartu" id="kartu-siap" style="margin-bottom:16px"><div class="kartu-kepala" style="flex-wrap:nowrap"><h2>Persiapan sebelum dipakai <span class="gp-n w-biru">' + x.length + '</span></h2><button class="btn btn-hantu btn-ikon" data-aksi="siap-tutup" aria-label="Sembunyikan daftar persiapan" title="Sembunyikan">' + ikon('x') + '</button></div><div class="daftar">' +
      x.map(function (b) { var isi = '<span class="avatar w-biru">' + ikon(b[0]) + '</span><div class="isi"><b>' + b[1] + '</b><small>' + b[2] + '</small></div>'; return b[3] ? '<a href="' + b[3] + '">' + isi + ikon('chevron-right', 'ik-k') + '</a>' : '<div>' + isi + '</div>'; }).join('') +
      '<div class="redup kecil">Periksa juga jam kerja di menu Jadwal Kerja, dan hari libur di menu Departemen & Cabang.</div></div></section>';
  }
};
Router.daftar('dashboard', {
  judul: 'Dashboard', kerangka: 'dashboard', polling: true,
  muat: function (q) { return [['dash.data', { tanggal: q.tanggal || '', id_cabang: q.cabang || '' }], ['ref.data', {}]]; },
  // nama yang terlambat & isi pengajuan: kuncinya sama dengan halaman Monitoring & Persetujuan, jadi datanya dipakai bersama
  susulan: function (q) {
    return [Sesi.boleh('monitoring') && ['monitor.list', { tanggal: q.tanggal || '', id_departemen: '', id_cabang: q.cabang || '' }], Sesi.boleh('persetujuan') && ['persetujuan.list', { mode: 'menunggu', jenis: 'semua' }]].filter(Boolean);
  },
  render: function (ctx) {
    return ctx.data().then(function (h) {
      if (ctx.basi()) return;
      var d = h[0], ref = h[1], k = d.kpi, ajuan = [], hariIni = d.tgl === d.hariIni;
      var banding = hariIni ? ' dari kemarin' : ' dari hari sebelumnya';
      var persen = k.terjadwal ? Math.round(k.hadir / k.terjadwal * 100) : 0, hrefM = function (st) { return '#/monitoring?status=' + st + '&tanggal=' + d.tgl; };
      var menu = Sesi.boot.menu || [], badge = Sesi.boot.badge || {}, maksBaris = 5, grafikBuka = false;
      try { grafikBuka = localStorage.getItem('sa_grafik') === '1'; } catch (e) { }
      var bolehIngat = hariIni && Sesi.bolehUbah('dashboard', ['SUPERADMIN', 'HRD', 'MANAGER']), bolehPutus = Sesi.bolehUbah('persetujuan', ['OWNER', 'HRD', 'MANAGER']);
      var beres = function (teks) { return '<div class="beres">' + ikon('check-circle-2') + '<span>' + teks + '</span></div>'; };
      var kaki = function (href, teks) { return '<a class="daftar-kaki" href="' + href + '">' + teks + ikon('chevron-right', 'ik-k') + '</a>'; };
      // yang jam masuknya sudah lewat didahulukan; shift yang belum mulai (mis. malam) di bawah
      // Jam masuk mengikuti zona cabang karyawan, tetapi data ini tidak menyebut zonanya. Maka dipakai zona paling timur yang mungkin
      // menurut bujur cabang: yang shift-nya sudah mulai tidak pernah terlewati, paling jauh sebagian orang diingatkan lebih awal.
      var bujur = Math.max.apply(null, ref.cabang.filter(function (c) { return !ctx.q.cabang || c.id === ctx.q.cabang; }).map(function (c) { return c.lng || 0; }).concat(0));
      var zonaCabang = [Jam.zona].concat(bujur >= 113.7 ? 'Asia/Makassar' : [], bujur >= 124 ? 'Asia/Jayapura' : []);
      var saatIni = function () { var ms = Jam.sekarang(); return zonaCabang.map(function (z) { return tglLokal(ms, z) + ' ' + jamLokal(ms, z); }).sort().pop(); };
      var belumMulai = function (b, saat) { return hariIni && b.jam !== '-' && d.tgl + ' ' + b.jam > saat; }, kini = saatIni();
      var belum = d.belum.slice().sort(function (a, b) { return belumMulai(a, kini) - belumMulai(b, kini) || (a.jam < b.jam ? -1 : a.jam > b.jam ? 1 : 0); });
      var perlu = belum.filter(function (b) { return !belumMulai(b, kini); }), nanti = belum.filter(function (b) { return belumMulai(b, kini); }), nPerlu = k.belum - nanti.length;
      // Empat ubin di samping kartu navy: angka, warna, dan ikon tetap untuk tiap jenis, masing-masing menuju Monitoring dengan filternya
      var ubin = [['belum', hariIni ? 'Belum absen' : 'Tidak absen', nPerlu, 'merah', 'alert-circle', nanti.length ? nanti.length + ' lagi belum mulai shift' : ''], ['terlambat', 'Terlambat', k.terlambat, 'kuning', 'clock', selisihTeks(k.terlambat, d.kemarin.terlambat) + banding],
        ['izin', 'Izin atau cuti', k.izin, 'biru', 'palmtree', ''], ['ditandai', 'Ditandai', k.ditandai, 'jingga', 'flag', hariIni && k.ditandai ? 'absen hari ini' : '']];
      var grup = function (id, judul, n, warna, isi, kanan) { return '<section class="grup-perhatian" id="' + id + '"><div class="gp-kepala"><h3>' + judul + (n ? ' <span class="gp-n w-' + warna + '">' + n + '</span>' : '') + '</h3>' + (kanan || '') + '</div><div class="daftar">' + isi + '</div></section>'; };
      var nIngat = perlu.filter(function (b) { return b.kode === 'belum'; }).length;
      var grupBelum = grup('gp-belum', hariIni ? 'Belum absen' : 'Tidak absen', nPerlu, 'merah', (perlu.length ? perlu.slice(0, maksBaris).map(function (b) {
          return '<div' + (b.kode === 'alpa' ? ' class="baris-status"' : '') + '>' + avatar(b.nama) + '<div class="isi"><b>' + esc(b.nama) + '</b><small>' + esc(b.departemen || '-') + ' · jadwal ' + esc(b.jam) + '</small></div>' + (b.kode === 'alpa' ? lencana('alpa') : !bolehIngat ? '' : b.hp ? '<button class="btn btn-kecil btn-lembut" data-aksi="ingatkan" data-id="' + b.id + '" aria-label="Ingatkan ' + esc(b.nama) + '">Ingatkan</button>' : '<span class="redup kecil">Tanpa nomor HP</span>') + '</div>';
        }).join('') : beres(!k.terjadwal ? 'Tidak ada karyawan yang terjadwal.' : nanti.length ? 'Semua yang sudah masuk jam kerja sudah absen.' : 'Semua karyawan terjadwal sudah absen.')) +
        (nPerlu > maksBaris ? kaki(hrefM('belum'), 'Lihat semua ' + nPerlu + ' orang') : '') +
        (nanti.length ? '<a class="baris-nanti" href="' + hrefM('belum') + '"><span class="avatar w-ungu">' + ikon('moon') + '</span><div class="isi"><b>' + nanti.length + ' orang belum mulai shift</b><small>' + nanti.slice(0, 3).map(function (b) { return esc(b.nama.split(' ')[0]) + ' ' + esc(b.jam); }).join(', ') + (nanti.length > 3 ? ', dan ' + (nanti.length - 3) + ' lainnya' : '') + '</small></div>' + ikon('chevron-right', 'ik-k') + '</a>' : ''),
        bolehIngat && nIngat > 1 ? '<button class="btn btn-kecil btn-garis" data-aksi="ingatkan-semua">' + ikon('bell-ring') + 'Ingatkan ' + nIngat + ' orang</button>' : '');
      var grupTelat = k.terlambat ? grup('gp-telat', 'Terlambat', k.terlambat, 'kuning', '<div class="tunggu-isi"><span class="skel"></span></div>') : '';
      var grupTinjau = d.terbaru.length ? grup('gp-tinjau', 'Perlu ditinjau', ctx.q.cabang ? 0 : badge.kecurigaan, 'jingga', d.terbaru.slice(0, 3).map(function (c) {
          return '<button type="button" class="baris-klik baris-status" data-aksi="curiga" data-k="' + c.id_karyawan + '" data-t="' + c.tanggal + '">' + avatar(c.nama) + '<span class="isi"><b>' + esc(c.nama) + '</b><small class="rk-pesan">' + tglIndo(c.tanggal) + ' · ' + esc(c.detail) + '</small></span>' + lencana(c.tingkat) + '</button>'; }).join('') + (menu.indexOf('kecurigaan') > -1 ? kaki('#/kecurigaan', 'Buka Pusat Kecurigaan') : '')) : '';
      var kartuPutus = menu.indexOf('persetujuan') > -1 ? '<section class="kartu" id="kartu-putus"><div class="kartu-kepala"><h2>Menunggu persetujuan' + (d.menunggu ? ' <span class="gp-n w-biru">' + d.menunggu + '</span>' : '') + '</h2></div><div class="daftar">' + (d.menunggu ? '<div class="tunggu-isi"><span class="skel"></span></div>' : beres('Tidak ada pengajuan yang menunggu Anda.')) + '</div></section>' : '';
      var kontrak = d.kontrak || [], nHp = menu.indexOf('perangkat') > -1 ? badge.perangkat || 0 : 0;
      var kartuLain = kontrak.length || nHp ? '<section class="kartu" id="kartu-lain"><div class="kartu-kepala"><h2>' + (kontrak.length ? nHp ? 'Perangkat dan kontrak' : 'Kontrak segera berakhir' : 'Perangkat baru') + '</h2></div><div class="daftar">' +
        (nHp ? '<a href="#/perangkat?status=menunggu"><span class="avatar w-abu">' + ikon('smartphone') + '</span><div class="isi"><b>' + nHp + ' HP baru menunggu izin</b><small>Karyawan mengganti HP</small></div>' + ikon('chevron-right', 'ik-k') + '</a>' : '') +
        kontrak.slice(0, 3).map(function (c) { return '<div class="baris-status">' + avatar(c.nama) + '<div class="isi"><b>' + esc(c.nama) + '</b><small>' + esc(String(c.status).replace(/ \(.*\)$/, '')) + ' s.d. ' + tglIndo(c.akhir) + '</small></div>' + sisaKontrakUi(c.sisa) + '</div>'; }).join('') +
        (kontrak.length ? kaki('#/laporan?jenis=kontrak&go=1', 'Semua kontrak') : '') + '</div></section>' : '';
      ctx.el.innerHTML = '<div class="kepala-hal kepala-saring"><div><h1>' + hariIndo(d.tgl) + ', ' + (hariIni ? (+d.tgl.slice(8)) + ' ' + BULAN[+d.tgl.slice(5, 7) - 1] : tglIndo(d.tgl, true)) + '</h1><p>' + (k.terjadwal ? k.terjadwal + ' karyawan terjadwal dari ' + d.total + ' yang aktif' : d.total + ' karyawan aktif, tidak ada yang terjadwal') + '</p></div>' +
        '<div class="grup-btn sebaris"><select class="select" style="width:auto" data-f="cabang" aria-label="Cabang">' + opsiSelect(ref.cabang, ctx.q.cabang, 'Semua cabang') + '</select><input class="input" type="date" style="width:auto" data-f="tanggal" value="' + d.tgl + '" max="' + d.hariIni + '" aria-label="Tanggal"></div>' +
        '<button class="btn btn-garis btn-ikon" data-aksi="segar" aria-label="Segarkan" title="Segarkan">' + ikon('rotate-ccw') + '</button></div>' +
        (hariIni && !ctx.q.cabang ? Persiapan.html(d.siap, ref.cabang) : '') +
        '<section class="ringkas-hadir" aria-label="Ringkasan kehadiran"><a class="rh-utama" href="' + hrefM('hadir') + '"><span>' + (hariIni ? 'Sudah hadir' : 'Hadir') + '</span><b class="rh-angka">' + k.hadir + '<small>dari ' + k.terjadwal + (k.terjadwal ? ', atau ' + persen + '%' : '') + '</small></b>' +
        '<span class="ks-bilah" role="img" aria-label="' + persen + ' persen hadir"><i style="width:' + persen + '%"></i></span><span class="rh-ket">' + selisihTeks(k.hadir, d.kemarin.hadir) + banding + '</span></a>' +
        ubin.map(function (x) { return '<a class="rh-ubin w-' + x[3] + '" href="' + hrefM(x[0]) + '">' + ikon(x[4]) + '<b>' + x[2] + '</b><span>' + x[1] + '</span>' + (x[5] ? '<small>' + x[5] + '</small>' : '') + '</a>'; }).join('') + '</section>' +
        '<div class="kisi kisi-tindak"><section class="kartu" id="kartu-perhatian"><div class="kartu-kepala"><h2>Perlu perhatian</h2></div>' + grupBelum + grupTelat + grupTinjau + '</section><div class="tumpuk">' + kartuPutus + kartuLain + '</div></div>' +
        '<div class="kisi k-2-1" style="margin-top:16px"><section class="kartu"><div class="kartu-kepala"><h2>Tren kehadiran 14 hari</h2>' + legenda([['Hadir', WARNA.biru], ['Terlambat', WARNA.kuning], ['Alpa', WARNA.merah]]) + '</div><div class="kartu-isi"><div class="grafik" id="g-tren"></div></div></section>' +
        '<section class="kartu"><div class="kartu-kepala"><h2>Aktivitas terakhir</h2><a href="#/monitoring" class="kecil tebal tautan-sentuh">Lihat semua</a></div><div class="daftar">' + (d.aktivitas.length ? d.aktivitas.slice(0, maksBaris).map(function (a) {
          return '<div>' + avatar(a.nama) + '<div class="isi"><b>' + esc(a.nama) + '</b><small>' + (a.jenis === 'masuk' ? 'Masuk' : 'Pulang') + ' · ' + esc(a.metode === 'WAJAH' ? 'wajah + GPS' : a.metode) + '</small></div><span class="num tebal">' + esc(a.jam) + '</span></div>'; }).join('') : '<div class="redup">Belum ada aktivitas.</div>') + '</div></section></div>' +
        '<details class="lipat" id="grafik-lain"' + (grafikBuka ? ' open' : '') + '><summary>' + ikon('chevron-right', 'ik-k') + '<span><b>Grafik lainnya</b><small>Ketepatan waktu, keterlambatan per departemen, izin dan cuti, kasus mencurigakan</small></span></summary>' +
        '<div class="kisi k2"><section class="kartu"><div class="kartu-kepala"><h2>Ketepatan waktu</h2><span class="redup kecil">Bulan ini</span></div><div class="kartu-isi" id="g-tepat"></div></section>' +
        '<section class="kartu"><div class="kartu-kepala"><h2>Keterlambatan per departemen</h2><span class="redup kecil">Bulan ini</span></div><div class="kartu-isi" id="g-dept"></div></section>' +
        '<section class="kartu"><div class="kartu-kepala"><h2>Izin, cuti, dan lembur</h2>' + legenda([['Izin (hari)', WARNA.biruMuda], ['Cuti (hari)', WARNA.biru], ['Lembur (kali)', WARNA.ungu]]) + '</div><div class="kartu-isi"><div class="grafik" id="g-aju"></div></div></section>' +
        '<section class="kartu"><div class="kartu-kepala"><h2>Kasus mencurigakan per minggu</h2></div><div class="kartu-isi"><div class="grafik" id="g-curiga"></div></div></section></div></details>';
      ctx.nanti(function () {
        ctx.susulan().then(function (s) {
          if (ctx.basi()) return; var mon = null, aju = null; s.forEach(function (x) { if (x && x.baris) mon = x; if (x && x.daftar) aju = x; });
          var et = $('#gp-telat .daftar', ctx.el), ep = $('#kartu-putus .daftar', ctx.el);
          if (et) {
            var telat = (mon ? mon.baris : []).filter(function (b) { return b.kode === 'terlambat' && b.masuk; }).sort(function (x, y) { return y.masuk.telat - x.masuk.telat; });
            et.innerHTML = telat.slice(0, 3).map(function (b) { return '<button type="button" class="baris-klik baris-status" data-aksi="curiga" data-k="' + b.id + '" data-t="' + d.tgl + '">' + avatar(b.nama) + '<span class="isi"><b>' + esc(b.nama) + '</b><small>' + esc(b.departemen || '-') + ' · masuk ' + b.masuk.jam + '</small></span><span class="lencana l-telat">' + lamaTeks(b.masuk.telat) + '</span></button>'; }).join('') +
              (telat.length !== 0 && telat.length <= 3 ? '' : kaki(hrefM('terlambat'), telat.length ? 'Lihat semua ' + k.terlambat + ' orang' : 'Lihat siapa yang terlambat'));
          }
          if (ep && d.menunggu) {
            ajuan = (aju ? aju.daftar : []).filter(function (x) { return x.bisa; });
            var maksAju = window.innerWidth > 640 ? 4 : 3;
            ep.innerHTML = ajuan.slice(0, maksAju).map(function (x) {
              // yang melanggar batas atau kurang lampiran tidak diberi tombol Setujui langsung: harus dibuka dulu
              var awas = [x.langgar && 'Melebihi batas lembur', x.butuhLampiran && !x.lampiran && 'Lampiran belum ada', x.halang && 'Tidak bisa disetujui'].filter(Boolean).join(' · ');
              return '<div class="ajuan"><button type="button" class="ajuan-isi" data-aksi="buka-aju" data-id="' + x.id + '">' + avatar(x.nama) + '<span class="isi"><b>' + esc(x.nama) + '</b><small>' + esc(judulPengajuan(x)) + (x.jenis === 'koreksi' ? '' : ', ' + esc(durasiPengajuan(x))) + '</small><small>' + esc(x.periode) + '</small>' + (awas ? '<small class="teks-bahaya">' + awas + '</small>' : '') + (tandaTim(x) ? '<small>' + tandaTim(x) + '</small>' : '') + (x.tunggu && x.tunggu.lama ? '<small>' + lamaTunggu(x) + '</small>' : '') + '</span></button>' +
                (!bolehPutus ? '' : '<span class="ajuan-aksi">' + (awas ? '<button class="btn btn-kecil btn-garis" data-aksi="buka-aju" data-id="' + x.id + '">Periksa</button>' : '<button class="btn btn-kecil btn-primer" data-aksi="putus" data-k="setujui" data-id="' + x.id + '" aria-label="Setujui pengajuan ' + esc(x.nama) + '">Setujui</button><button class="btn btn-kecil btn-garis" data-aksi="putus" data-k="tolak" data-id="' + x.id + '" aria-label="Tolak pengajuan ' + esc(x.nama) + '">Tolak</button>') + '</span>') + '</div>'; }).join('') +
              (ajuan.length && d.menunggu <= maksAju ? '' : kaki('#/persetujuan', 'Lihat semua ' + d.menunggu + ' pengajuan'));
          }
        });
        // shift berikutnya mulai saat halaman terbuka: daftar disusun ulang agar yang baru mulai ikut terhitung
        clearInterval(Router._jamD); Router._jamD = setInterval(function () {
          if (!document.contains(ctx.el)) return clearInterval(Router._jamD);
          if (nanti.length && saatIni() !== kini && nanti.some(function (b) { return !belumMulai(b, saatIni()); })) Router.segarkanDiam();
        }, 20000);
        d.tren = d.tren.filter(function (t) { return t.terjadwal > 0; });
        Grafik.garis($('#g-tren'), { judul: 'Tren kehadiran 14 hari', label: d.tren.map(function (t) { return t.tgl.slice(8) + '/' + t.tgl.slice(5, 7); }), labelPanjang: d.tren.map(function (t) { return hariIndo(t.tgl) + ', ' + tglIndo(t.tgl) + ' · ' + t.terjadwal + ' terjadwal'; }),
          seri: [{ nama: 'Hadir', data: d.tren.map(function (t) { return t.hadir; }), warna: WARNA.biru }, { nama: 'Terlambat', data: d.tren.map(function (t) { return t.terlambat; }), warna: WARNA.kuning }, { nama: 'Alpa', data: d.tren.map(function (t) { return t.alpa; }), warna: WARNA.merah }], tinggi: 270 });
        // grafik dalam lipatan digambar saat dibuka, karena lebarnya belum diketahui selama masih tertutup
        var lipat = $('#grafik-lain', ctx.el), sudah = false, gambar = function () {
          if (sudah || !lipat.open) return; sudah = true;
          var tot = d.tepat.tepat + d.tepat.terlambat + d.tepat.ditandai;
          Grafik.datar($('#g-tepat'), [['Tepat waktu', d.tepat.tepat, 'hijau'], ['Terlambat', d.tepat.terlambat, 'kuning'], ['Ditandai', d.tepat.ditandai, 'oranye']].map(function (x) { return { label: x[0], nilai: x[1], warna: x[2], teks: (tot ? Math.round(x[1] / tot * 100) : 0) + '%', kecil: angka(x[1]) + ' absen' }; }), tot);
          if (d.perDept.length) Grafik.datar($('#g-dept'), d.perDept.map(function (x) { return { label: x.nama, nilai: x.jumlah, warna: 'biru', teks: x.jumlah + '×' }; }));
          else $('#g-dept').innerHTML = beres('Bulan ini belum ada yang terlambat.');
          Grafik.batang($('#g-aju'), { judul: 'Izin, cuti, dan lembur 6 bulan', label: d.pengajuan.map(function (x) { return BLN[+x.bulan.slice(5) - 1]; }), tinggi: 220, seri: [{ nama: 'Izin (hari)', data: d.pengajuan.map(function (x) { return x.izin; }), warna: WARNA.biruMuda }, { nama: 'Cuti (hari)', data: d.pengajuan.map(function (x) { return x.cuti; }), warna: WARNA.biru }, { nama: 'Lembur (kali)', data: d.pengajuan.map(function (x) { return x.lembur; }), warna: WARNA.ungu }] });
          Grafik.garis($('#g-curiga'), { judul: 'Kasus mencurigakan per minggu', label: d.kecurigaan.map(function (x) { return x.label; }), seri: [{ nama: 'Kasus', data: d.kecurigaan.map(function (x) { return x.jumlah; }), warna: WARNA.merah }], tinggi: 220 });
        };
        lipat.addEventListener('toggle', function () { try { localStorage.setItem('sa_grafik', lipat.open ? '1' : '0'); } catch (e) { } gambar(); }); gambar();
      });
      var nav = function () { var c = $('[data-f=cabang]', ctx.el).value, t = $('[data-f=tanggal]', ctx.el).value; Router.ke('#/dashboard?' + (c ? 'cabang=' + c + '&' : '') + (t && t !== d.hariIni ? 'tanggal=' + t : '')); };
      ctx.on('change', '[data-f]', nav);
      var ingatkan = function (ids, b, ket) { sibuk(b, T('dash.ingatkan', { ids: ids })).then(function (r) { Toast[r.antre ? 'sukses' : 'peringatan'](r.pesan + (ket || ''), ket ? { lama: 6000 } : {}); }, function (e) { Toast.galat(pesanGalat(e)); }); };
      ctx.aksi({
        segar: function (b) { sibuk(b, Q('dash.data', { tanggal: ctx.q.tanggal || '', id_cabang: ctx.q.cabang || '' }, { paksa: true })).then(function () { Router.tampilkan({ diam: true }); }); },
        ingatkan: function (b) { ingatkan([b.dataset.id], b); },
        'siap-tutup': function () { Persiapan.sembunyi(true); $('#kartu-siap', ctx.el).remove(); Toast.info('Daftar persiapan disembunyikan. Tampilkan lagi lewat Pengaturan, tab Sistem.'); },
        // dihitung saat tombol ditekan, karena halaman bisa terbuka sejak pagi
        'ingatkan-semua': function (b) {
          var saat = saatIni(), semua = d.belum.filter(function (x) { return x.kode === 'belum'; }), tuju = semua.filter(function (x) { return !belumMulai(x, saat); }), lewat = semua.length - tuju.length;
          if (!tuju.length) return Toast.info('Belum ada yang perlu diingatkan. ' + lewat + ' karyawan belum mulai shift.');
          ingatkan(tuju.map(function (x) { return x.id; }), b, lewat ? ' ' + lewat + ' orang dilewati karena shift-nya belum mulai.' : '');
        },
        'buka-aju': function (el) { var x = ajuan.filter(function (y) { return y.id === el.dataset.id; })[0]; if (x) detailPersetujuan(x, bolehPutus); },
        putus: function (el) { var x = ajuan.filter(function (y) { return y.id === el.dataset.id; })[0]; if (x) putuskan([x.id], el.dataset.k, null, judulPengajuan(x).toLowerCase() + ' ' + x.nama); },
        curiga: function (el) { detailAbsensi(el.dataset.k, el.dataset.t); }
      });
    });
  }
});

/* ============================================================
   MONITORING ABSENSI
   ============================================================ */
Router.daftar('monitoring', {
  judul: 'Monitoring Absensi', kerangka: 'tabel', polling: true,
  muat: function (q) { return [['monitor.list', { tanggal: q.tanggal || '', id_departemen: q.dept || '', id_cabang: q.cabang || '' }], ['ref.data', {}]]; },
  render: function (ctx) {
    var st = ctx.st; st.status = ctx.q.status || st.status || 'semua'; st.tampil = st.tampil || 'tabel';
    return ctx.data().then(function (h) {
      if (ctx.basi()) return;
      var d = h[0], ref = h[1], r = d.ringkas;
      var semua = d.baris, pakaiIst = !!d.istirahat, istLewat = function (b) { return !!b.istirahat && (b.istirahat.lupa > 0 || hitungIst(b.istirahat, Jam.sekarang()).lewat > 0); }; if (!pakaiIst && /^ist/.test(st.status)) st.status = 'semua';
      var saring = function (b) { var s = st.status; if (s === 'istirahat') return !!b.istirahat && b.istirahat.kode === 'jalan'; if (s === 'ist-lewat') return istLewat(b); if (s === 'semua') return true; if (s === 'hadir') return ['hadir', 'terlambat', 'ditandai'].indexOf(b.kode) > -1; if (s === 'izin') return b.kode === 'izin' || b.kode === 'cuti'; if (s === 'belum') return b.kode === 'belum' || b.kode === 'alpa'; if (s === 'ditolak') return b.ditolak > 0; return b.kode === s; };
      var chip = [['semua', 'Semua', semua.length], ['hadir', 'Hadir', r.hadir], ['terlambat', 'Terlambat', r.terlambat], ['ditandai', 'Ditandai', r.ditandai], ['belum', 'Belum/Alpa', r.belum], ['izin', 'Izin/Cuti', r.izin], ['ditolak', 'Ada penolakan', semua.filter(function (b) { return b.ditolak; }).length]];
      if (pakaiIst) { if (d.tgl === hariIniTz() || st.status === 'istirahat') chip.splice(5, 0, ['istirahat', 'Sedang istirahat', semua.filter(function (b) { return b.istirahat && b.istirahat.kode === 'jalan'; }).length]); chip.splice(chip.findIndex(function (c) { return c[0] === 'izin'; }), 0, ['ist-lewat', 'Istirahat lewat', semua.filter(istLewat).length]); }
      var selIst = function (b, now) { var x = b.istirahat; if (!x) return '<span class="redup-2">-</span>'; var t = lencanaIst(x, now), mnt = x.kode === 'selesai' ? '<b class="num">' + x.menit + ' mnt</b>' : ''; return '<div>' + (mnt || t) + (x.jam ? '<div class="redup-2 kecil num">' + esc(x.jam) + '</div>' : '') + '</div>'; };
      var selJam = function (x, jenis) { if (!x) return '<span class="redup-2">--:--</span>'; return '<div><b class="num">' + x.jam + '</b>' + (x.foto ? ' ' + ikon('image', 'ik-k') : '') + '<div class="redup-2 kecil">' + (x.jarak !== null ? angka(x.jarak, 0) + '\u00a0m' : x.metode === 'KOREKSI' ? 'koreksi' : x.metode) + (x.skor !== null ? ' · ' + x.skor + '%' : '') + '</div></div>'; };
      ctx.el.innerHTML = '<div class="kepala-hal"><div><h1>Monitoring Absensi</h1><p>' + hariIndo(d.tgl) + ', ' + tglIndo(d.tgl, true) + '</p></div><div class="grup-btn"><div class="segmen"><button data-aksi="tampil" data-v="tabel" class="' + (st.tampil === 'tabel' ? 'aktif' : '') + '">' + ikon('table-2', 'ik-k') + ' Tabel</button><button data-aksi="tampil" data-v="peta" class="' + (st.tampil === 'peta' ? 'aktif' : '') + '">' + ikon('map', 'ik-k') + ' Peta</button></div>' + Ekspor.tombol() + '</div></div>' +
        '<div class="kartu" style="margin-bottom:16px"><div class="tbl-alat"><input class="input" type="date" style="width:auto" data-f="tanggal" value="' + d.tgl + '" aria-label="Tanggal">' +
        Saring.html('monitoring', '<select class="select" style="width:auto" data-f="dept" aria-label="Departemen">' + opsiSelect(ref.departemen, ctx.q.dept, 'Semua departemen') + '</select><select class="select" style="width:auto" data-f="cabang" aria-label="Cabang">' + opsiSelect(ref.cabang, ctx.q.cabang, 'Semua cabang') + '</select>') + '</div><div class="baris-chip lega">' + chip.map(function (c) { return '<button class="chip ' + (st.status === c[0] ? 'aktif' : '') + '" data-aksi="status" data-s="' + c[0] + '">' + c[1] + ' <span class="jml">' + c[2] + '</span></button>'; }).join('') + '</div></div>' +
        '<div class="kartu" id="wadah-mon"></div>';
      Saring.hitung(ctx.el);
      var w = $('#wadah-mon', ctx.el), statusMon = function (b) { return lencana(b.kode, b.label + (b.kategori ? ' · ' + b.kategori : '') + (b.masuk && b.masuk.telat ? ' ' + b.masuk.telat + 'm' : '')); };
      if (st.tampil === 'peta') {
        w.innerHTML = '<div class="kartu-isi"><div class="peta" id="peta-mon"></div><div class="baris baris-wrap" style="margin-top:12px">' + legenda([['Hadir', WARNA_STATUS.hadir], ['Terlambat', WARNA_STATUS.terlambat], ['Ditandai', WARNA_STATUS.ditandai], ['Ditolak', WARNA_STATUS.ditolak]]) + '<span class="redup kecil">Lingkaran biru = radius kantor</span></div></div>';
        ctx.nanti(function () { Peta.siap().then(function () {
          var c0 = d.cabang[0] || { lat: -6.2, lng: 106.8 }, m = Peta.buat($('#peta-mon'), c0.lat, c0.lng, 15), batas = [];
          d.cabang.forEach(function (c) { if (c.lat) { Peta.kantor(m, c); batas.push([c.lat, c.lng]); } });
          semua.filter(saring).forEach(function (b) { [['masuk', b.masuk], ['pulang', b.pulang]].forEach(function (x) { var t = x[1]; if (!t || t.lat === null) return; batas.push([t.lat, t.lng]);
            Peta.titik(m, t.lat, t.lng, WARNA_STATUS[t.status] || '#5B6676', '<b>' + esc(b.nama) + '</b><br>' + (x[0] === 'masuk' ? 'Masuk ' : 'Pulang ') + t.jam + (t.jarak !== null ? ' · ' + angka(t.jarak, 0) + '\u00a0m' : '')).on('click', function () { }); }); });
          if (batas.length > 1) m.fitBounds(batas, { padding: [30, 30], maxZoom: 17 });
        }).catch(function () { $('#peta-mon').innerHTML = kosong('map', 'Peta tidak dapat dimuat', 'Periksa koneksi internet.'); }); });
      } else {
        var tb = Tabel({ data: semua, st: st, cari: function (b) { return b.nama + ' ' + b.nik + ' ' + b.departemen; }, placeholder: 'Cari nama / NIK…', saring: saring, klik: function (b) { detailAbsensi(b.id, d.tgl); },
          ringkas: function (b) {
            var jam = [b.masuk && 'Masuk <b class="num">' + b.masuk.jam + '</b>', b.pulang && 'Pulang <b class="num">' + b.pulang.jam + '</b>'].filter(Boolean).join(' · ');
            return ringkasHp({ orang: b.nama, judul: esc(b.nama), kanan: statusMon(b), baris: [esc(b.nik) + ' · ' + esc(b.departemen || '-'), (jam || 'Jadwal ' + esc(b.jadwal || 'fleksibel')) + (b.tukar ? ' · tukar dengan ' + esc(b.tukar) : '') + (b.istirahat && b.istirahat.kode === 'selesai' ? ' · istirahat ' + b.istirahat.menit + ' mnt' : '') + (b.ditolak ? ' · <span class="teks-bahaya">' + b.ditolak + '× ditolak</span>' : ''), b.istirahat && b.istirahat.kode !== 'selesai' && b.istirahat.kode !== 'tanpa' ? '<span data-ist-hidup="' + b.id + '">' + lencanaIst(b.istirahat, Jam.sekarang(), true) + '</span>' : ''] });
          },
          kolom: [{ k: 'nama', label: 'Karyawan', render: function (b) { return selOrang(b.nama, b.nik); } }, { k: 'departemen', label: 'Departemen' }, { k: 'jadwal', label: 'Jadwal', urut: false, render: function (b) { return esc(b.jadwal) + (b.tukar ? '<div class="redup-2 kecil">Tukar dengan ' + esc(b.tukar) + '</div>' : ''); } },
            { k: 'masuk', label: 'Masuk', render: function (b) { return selJam(b.masuk); }, nilai: function (b) { return b.masuk ? b.masuk.jam : 'z'; } }].concat(pakaiIst ? [{ k: 'istirahat', label: 'Istirahat', render: function (b) { return '<span data-ist-sel="' + b.id + '">' + selIst(b, Jam.sekarang()) + '</span>'; }, nilai: function (b) { return b.istirahat ? hitungIst(b.istirahat, Jam.sekarang()).menit : -1; } }] : [], [{ k: 'pulang', label: 'Pulang', render: function (b) { return selJam(b.pulang); }, nilai: function (b) { return b.pulang ? b.pulang.jam : 'z'; } },
            { k: 'kode', label: 'Status', render: function (b) { return statusMon(b) + (b.ditolak ? ' <span class="lencana l-tolak" title="Percobaan ditolak">' + b.ditolak + '×</span>' : ''); } },
            { label: '', urut: false, render: function () { return '<span class="redup-2">' + ikon('chevron-right', 'ik-k') + '</span>'; } }]) });
        w.appendChild(tb.el); st._tb = tb;
        // menit istirahat yang sedang berjalan bertambah sendiri tanpa memuat ulang halaman
        var jalanIst = {}; semua.forEach(function (b) { if (b.istirahat && b.istirahat.sejak) jalanIst[b.id] = b; }); clearInterval(Router._jamM);
        if (Object.keys(jalanIst).length) Router._jamM = setInterval(function () {
          if (Router.kini !== 'monitoring' || ctx.basi()) return clearInterval(Router._jamM); var now = Jam.sekarang();
          $$('[data-ist-hidup], [data-ist-sel]', w).forEach(function (e) { var b = jalanIst[e.dataset.istHidup || e.dataset.istSel]; if (!b) return; var t = e.dataset.istHidup ? lencanaIst(b.istirahat, now, true) : selIst(b, now); if (e._t !== t) e.innerHTML = e._t = t; });
        }, 5000);
      }
      ctx.on('change', '[data-f]', function () { var g = function (n) { return $('[data-f=' + n + ']', ctx.el).value; }; Router.ke('#/monitoring?tanggal=' + g('tanggal') + (g('dept') ? '&dept=' + g('dept') : '') + (g('cabang') ? '&cabang=' + g('cabang') : '') + '&status=' + st.status); });
      ctx.aksi(Object.assign({
        status: function (b) { st.status = b.dataset.s; st.hal = 1; Router.tampilkan({ diam: true }); },
        tampil: function (b) { st.tampil = b.dataset.v; Router.tampilkan({ diam: true }); }
      }, Ekspor.pasang(function () {
        var rows = semua.filter(saring);
        return { judul: 'Monitoring Absensi', periode: tglIndo(d.tgl, true), dari: d.tgl, perusahaan: Sesi.boot.setting.NAMA_PERUSAHAAN, dibuat: new Date().toLocaleString('id-ID'), oleh: Sesi.me.nama,
          kolom: [['nik', 'NIK'], ['nama', 'Nama'], ['departemen', 'Departemen'], ['jadwal', 'Jadwal'], ['masuk', 'Masuk'], ['pulang', 'Pulang'], ['status', 'Status'], ['telat', 'Telat (mnt)', 'angka']].concat(pakaiIst ? [['istirahat', 'Istirahat (mnt)', 'angka'], ['ist_lewat', 'Istirahat lewat (mnt)', 'angka']] : [], [['jarak', 'Jarak (m)', 'angka'], ['skor', 'Skor wajah', 'angka']]),
          baris: rows.map(function (b) { return { nik: b.nik, nama: b.nama, departemen: b.departemen, jadwal: b.jadwal + (b.tukar ? ' (tukar dengan ' + b.tukar + ')' : ''), masuk: b.masuk ? b.masuk.jam : '', pulang: b.pulang ? b.pulang.jam : '', status: b.label + (b.kategori ? ' (' + b.kategori + ')' : ''), telat: b.masuk ? b.masuk.telat : '', istirahat: b.istirahat && b.istirahat.jam ? hitungIst(b.istirahat, Jam.sekarang()).menit : '', ist_lewat: b.istirahat ? hitungIst(b.istirahat, Jam.sekarang()).lewat || '' : '', jarak: b.masuk && b.masuk.jarak !== null ? b.masuk.jarak : '', skor: b.masuk && b.masuk.skor !== null ? b.masuk.skor : '' }; }) };
      })));
    });
  }
});

/* ============================================================
   PUSAT KECURIGAAN
   ============================================================ */
Router.daftar('kecurigaan', {
  judul: 'Pusat Kecurigaan', kerangka: 'tabel', polling: true,
  muat: function (q) { return [['curiga.list', { status: q.status || 'baru', tingkat: q.tingkat || 'semua' }]]; },
  render: function (ctx) {
    var stt = ctx.q.status || 'baru', tk = ctx.q.tingkat || 'semua', bolehTindak = Sesi.bolehUbah('kecurigaan', ['HRD', 'MANAGER']);
    return ctx.data().then(function (h) {
      if (ctx.basi()) return;
      var d = h[0], hit = d.hitung;
      ctx.el.innerHTML = '<div class="urut-hp"><div class="kepala-hal"><div><h1>Pusat Kecurigaan</h1><p>Absensi yang ditandai sistem berdasarkan skor risiko.<span class="lbr"> Sistem memberi sinyal, keputusan tetap di tangan HRD.</span></p></div></div>' +
        '<div class="kisi k4 kpi-strip" style="margin-bottom:16px">' + [['Belum ditinjau', hit.baru, 'u-oranye', 'flag'], ['Risiko tinggi', hit.tinggi || 0, 'u-merah', 'alert-triangle'], ['Risiko sedang', hit.sedang || 0, 'u-kuning', 'alert-triangle'], ['Risiko rendah', hit.rendah || 0, 'u-biru', 'info']].map(function (x) {
          return '<div class="kartu kpi"><div class="atas">' + x[0] + '<span class="ubin ' + x[2] + '">' + ikon(x[3]) + '</span></div><div class="nilai">' + x[1] + '</div></div>'; }).join('') + '</div>' +
        '<div class="info-kotak akhir-hp" style="margin-bottom:16px">' + ikon('info') + '<div>Absen tanpa sinyal ikut tampil di sini karena jamnya memakai jam HP. Cocokkan jam absen dengan jam server menerimanya, dan bisa dipilih banyak untuk diterima sekaligus. Sinyal pada aplikasi web bersifat <b>tidak langsung</b> (selisih jam, akurasi GPS janggal, lompatan lokasi, perangkat baru, kecocokan wajah di batas). Deteksi root/Fake GPS yang tegas membutuhkan aplikasi Android native + Play Integrity (Fase 3).</div></div>' +
        '<div class="kartu" id="w-curiga"></div></div>';
      var alat = '<div class="segmen">' + [['baru', 'Belum ditinjau'], ['ditinjau', 'Ditinjau'], ['semua', 'Semua']].map(function (x) { return '<button data-aksi="st" data-v="' + x[0] + '" class="' + (stt === x[0] ? 'aktif' : '') + '">' + x[1] + '</button>'; }).join('') + '</div>' + (bolehTindak && stt === 'baru' ? '<span id="aksi-massal" class="aksi-massal" hidden><button class="btn btn-kecil btn-sukses" data-aksi="massal" data-t="terima">' + ikon('check') + 'Terima terpilih</button> <button class="btn btn-kecil btn-bahaya" data-aksi="massal" data-t="tolak">' + ikon('x') + 'Tolak terpilih</button></span>' : '');
      var tb = Tabel({ data: d.daftar, st: ctx.st, alat: alat, cari: function (x) { return x.nama + ' ' + x.nik + ' ' + x.detail; }, placeholder: 'Cari nama atau sinyal…', pilih: bolehTindak && stt === 'baru',
        saringan: { kunci: 'kecurigaan', isi: '<select class="select" style="width:auto" data-f="tingkat" aria-label="Tingkat">' + opsiSelect([{ id: 'tinggi', nama: 'Tinggi' }, { id: 'sedang', nama: 'Sedang' }, { id: 'rendah', nama: 'Rendah' }], tk, 'Semua tingkat') + '</select>' },
        saatPilih: function (p) { var a = $('#aksi-massal', ctx.el); if (a) a.hidden = !p.length; },
        klik: function (x) { detailAbsensi(x.id_karyawan, x.tanggal); },
        ringkas: function (x) {
          return ringkasHp({ orang: x.nama, judul: esc(x.nama), kanan: lencana(x.tingkat, STATUS_UI[x.tingkat] ? STATUS_UI[x.tingkat][1] + ' · ' + x.skor : x.tingkat), baris: [tglIndo(x.tanggal) + (x.jenis ? ', ' + (x.jenis === 'masuk' ? 'masuk ' : 'pulang ') + esc(x.jam) : '') + (x.departemen ? ' · ' + esc(x.departemen) : ''),
            '<span class="rk-pesan">' + esc(x.detail) + '</span>', stt === 'baru' ? '' : lencana(x.status) + (x.peninjau ? ' oleh ' + esc(x.peninjau) : '')] });
        },
        kolom: [{ k: 'nama', label: 'Karyawan', render: function (x) { return selOrang(x.nama, x.departemen || x.nik); } }, { k: 'tanggal', label: 'Waktu', render: function (x) { return '<b>' + tglIndo(x.tanggal) + '</b><div class="redup-2 kecil">' + (x.jenis ? (x.jenis === 'masuk' ? 'Masuk ' : 'Pulang ') + x.jam : '') + '</div>'; } },
          { k: 'detail', label: 'Sinyal', render: function (x) { return '<div style="max-width:360px" class="kecil">' + esc(x.detail) + '</div>'; } },
          { k: 'skor', label: 'Skor', angka: true, render: function (x) { return '<div class="baris" style="justify-content:flex-end"><div class="meter" style="width:60px"><i style="width:' + x.skor + '%;background:' + (x.skor >= 70 ? '#C94141' : x.skor >= 40 ? '#E07A2E' : '#E39B1B') + '"></i></div><b>' + x.skor + '</b></div>'; } },
          { k: 'tingkat', label: 'Tingkat', render: function (x) { return lencana(x.tingkat); } }, { k: 'status', label: 'Tindak lanjut', render: function (x) { return lencana(x.status) + (x.peninjau ? '<div class="redup-2 kecil">' + esc(x.peninjau) + '</div>' : ''); } }] });
      $('#w-curiga', ctx.el).appendChild(tb.el);
      ctx.on('change', '[data-f=tingkat]', function (el) { Router.ke('#/kecurigaan?status=' + stt + '&tingkat=' + (el.value || 'semua')); });
      ctx.aksi({ st: function (b) { Router.ke('#/kecurigaan?status=' + b.dataset.v + '&tingkat=' + tk); }, massal: function (b) { var ids = tb.terpilih().map(function (x) { return x.id; }); if (ids.length) tindakKasus(ids, b.dataset.t, function () { tb.kosongkanPilihan(); }); } });
    });
  }
});

/* ============================================================
   PERSETUJUAN IZIN / CUTI / LEMBUR
   ============================================================ */
Router.daftar('persetujuan', {
  judul: 'Persetujuan', kerangka: 'tabel', polling: true,
  muat: function (q) { return [['persetujuan.list', { mode: q.mode || 'menunggu', jenis: q.jenis || 'semua' }]]; },
  render: function (ctx) {
    var mode = ctx.q.mode || 'menunggu', jenis = ctx.q.jenis || 'semua', boleh = Sesi.bolehUbah('persetujuan', ['OWNER', 'HRD', 'MANAGER']);
    return ctx.data().then(function (h) {
      if (ctx.basi()) return;
      var d = h[0], hit = d.hitung;
      ctx.el.innerHTML = '<div class="kepala-hal"><div><h1>Persetujuan</h1><p>Izin, cuti, lembur, ' + (hit.tukar === undefined ? 'dan koreksi absen' : 'koreksi absen, dan tukar shift') + '<span class="lbr"> karyawan dalam cakupan Anda</span></p></div><div class="segmen">' + [['menunggu', 'Menunggu'], ['riwayat', 'Riwayat']].map(function (x) { return '<button data-aksi="mode" data-v="' + x[0] + '" class="' + (mode === x[0] ? 'aktif' : '') + '">' + x[1] + '</button>'; }).join('') + '</div></div>' +
        '<div class="tab-garis' + (mode === 'menunggu' ? ' tab-angka' : '') + '">' + [['semua', 'Semua', hit.izin + hit.cuti + hit.lembur + hit.koreksi + (hit.jam || 0) + (hit.tukar || 0)], ['izin', 'Izin', hit.izin]].concat(hit.jam === undefined ? [] : [['jam', '<span class="saat-lebar">Izin per jam</span><span class="saat-sempit">Jam</span>', hit.jam]], [['cuti', 'Cuti', hit.cuti], ['lembur', 'Lembur', hit.lembur], ['koreksi', 'Koreksi<span class="lbr"> absen</span>', hit.koreksi]], hit.tukar === undefined ? [] : [['tukar', 'Tukar<span class="lbr"> shift</span>', hit.tukar]]).map(function (t) { return '<button data-aksi="jenis" data-v="' + t[0] + '" class="' + (jenis === t[0] ? 'aktif' : '') + '"><span>' + t[1] + '</span>' + (t[2] && mode === 'menunggu' ? ' <span class="lencana l-telat">' + t[2] + '</span>' : '') + '</button>'; }).join('') + '</div><div class="kartu" id="w-aju"></div>';
      var alat = boleh && mode === 'menunggu' ? '<span id="aksi-massal" class="aksi-massal" hidden><button class="btn btn-kecil btn-sukses" data-aksi="massal" data-t="setujui">' + ikon('check') + 'Setujui terpilih</button> <button class="btn btn-kecil btn-bahaya" data-aksi="massal" data-t="tolak">' + ikon('x') + 'Tolak terpilih</button></span>' : '';
      var tb = Tabel({ data: d.daftar, st: ctx.st, alat: alat, cari: function (x) { return x.nama + ' ' + x.nik + ' ' + x.alasan + ' ' + x.kategori + (x.rekan ? ' ' + x.rekan.nama : ''); }, pilih: boleh && mode === 'menunggu',
        saatPilih: function (p) { var a = $('#aksi-massal', ctx.el); if (a) a.hidden = !p.length; }, klik: function (x) { detailPersetujuan(x, boleh); },
        kosong: kosong('check-check', mode === 'menunggu' ? 'Tidak ada yang menunggu' : 'Belum ada riwayat', mode === 'menunggu' ? 'Semua pengajuan sudah diputuskan.' : ''),
        ringkas: function (x) {
          var awas = [x.langgar && 'Melebihi batas lembur', x.butuhLampiran && !x.lampiran && 'Lampiran belum ada', x.halang && 'Tidak bisa disetujui'].filter(Boolean).join(' · ');
          return ringkasHp({ orang: x.nama, judul: esc(x.nama), kanan: lencana(x.status, x.status === 'menunggu' ? (x.tahap === 2 ? 'Menunggu Owner' : 'Tahap 1') : null), baris: ['<b>' + esc(judulPengajuan(x)) + '</b> · ' + esc(durasiPengajuan(x)), esc(x.periode),
            '<span class="rk-pesan">' + (x.lampiran ? ikon('paperclip', 'ik-k') + ' ' : '') + esc(x.alasan) + '</span>', awas ? '<span class="teks-bahaya">' + awas + '</span>' : '', tandaTim(x), lamaTunggu(x)] });
        },
        kolom: [{ k: 'nama', label: 'Karyawan', render: function (x) { return selOrang(x.nama, x.departemen || x.nik); } }, { k: 'jenis', label: 'Jenis', render: function (x) { return '<b class="utuh">' + esc({ izin: 'Izin', jam: 'Izin per jam', cuti: 'Cuti', lembur: 'Lembur', koreksi: 'Koreksi absen', tukar: 'Tukar shift' }[x.jenis] || x.jenis) + '</b>' + (x.jenis === 'lembur' || x.kategori === 'Tukar shift' ? '' : '<div class="redup-2 kecil">' + esc(x.kategori) + '</div>'); } },
          { k: 'mulai', label: 'Periode', render: function (x) { return esc(x.periode) + (x.jenis === 'koreksi' ? '' : '<div class="redup-2 kecil">' + esc(durasiPengajuan(x)) + '</div>') + (x.langgar ? '<div class="kecil teks-bahaya">Melebihi batas lembur</div>' : '') + (x.halang ? '<div class="kecil teks-bahaya">Tidak bisa disetujui</div>' : '') + (tandaTim(x) ? '<div class="kecil">' + tandaTim(x) + '</div>' : ''); } },
          { k: 'alasan', label: 'Alasan', render: function (x) { return '<div class="kecil" style="max-width:280px">' + esc(x.alasan) + '</div>' + (x.lampiran ? '<span class="redup-2 kecil">' + ikon('paperclip', 'ik-k') + ' lampiran</span>' : x.butuhLampiran ? '<span class="kecil teks-bahaya">Lampiran belum ada</span>' : ''); } },
          { k: 'status', label: 'Status', render: function (x) { return lencana(x.status, x.status === 'menunggu' ? (x.tahap === 2 ? 'Menunggu Owner' : 'Tahap 1') : null) + (x.perluOwner && x.tahap === 1 && x.status === 'menunggu' ? '<div class="redup-2 kecil">+ Owner</div>' : ''); } },
          { k: 'dibuat', label: 'Diajukan', render: function (x) { return '<span class="kecil redup">' + esc(waktuIndo(x.dibuat)) + '</span>' + (lamaTunggu(x) ? '<div class="kecil">' + lamaTunggu(x) + '</div>' : ''); } }] });
      $('#w-aju', ctx.el).appendChild(tb.el);
      ctx.aksi({ mode: function (b) { Router.ke('#/persetujuan?mode=' + b.dataset.v + '&jenis=' + jenis); }, jenis: function (b) { Router.ke('#/persetujuan?mode=' + mode + '&jenis=' + b.dataset.v); },
        massal: function (b) {
          var pilih = tb.terpilih().filter(function (x) { return x.bisa; }), ramai = pilih.filter(function (x) { return x.tim && x.tim.ramai; }).length;
          putuskan(pilih.map(function (x) { return x.id; }), b.dataset.t, function () { tb.kosongkanPilihan(); }, '', b.dataset.t === 'setujui' && ramai ? ramai + ' di antaranya jatuh di hari saat timnya sudah banyak yang tidak masuk. Pengajuan yang melewati ambang kewenangan akan diteruskan ke Owner.' : '');
        } });
    });
  }
});
/* apa = sebutan pengajuannya bila hanya satu, mis. "cuti tahunan Dewi Lestari". ket = akibatnya bila bukan yang biasa */
function putuskan(ids, keputusan, selesai, apa, ket) {
  if (!ids.length) return Toast.peringatan('Tidak ada pengajuan yang dapat Anda putuskan.');
  konfirmasi((keputusan === 'setujui' ? 'Setujui ' : 'Tolak ') + (apa || ids.length + ' pengajuan') + '?', ket ? ket : keputusan === 'setujui' ? 'Pengajuan yang melewati ambang kewenangan akan diteruskan ke Owner.' : 'Karyawan akan menerima notifikasi penolakan.',
    { catatan: keputusan === 'setujui' ? 'Catatan (opsional)' : 'Alasan penolakan', catatanWajib: keputusan !== 'setujui', bahaya: keputusan !== 'setujui', label: keputusan === 'setujui' ? 'Setujui' : 'Tolak' }).then(function (c) {
    if (c === false) return;
    T('persetujuan.putus', { ids: ids, keputusan: keputusan, catatan: c === true ? '' : c }).then(function (r) { Toast.sukses(r.diproses + ' diproses' + (r.keOwner ? ', ' + r.keOwner + ' diteruskan ke Owner' : '') + (r.dilewati ? ', ' + r.dilewati + ' dilewati' : '') + '.'); if (r.alasan && r.alasan.length) Toast.peringatan(r.alasan.slice(0, 3).join(' ')); if (selesai) selesai(); Router.muatUlang(); },
      function (e) { Toast.galat(pesanGalat(e)); Polling.tarik(true); });      // keadaannya berubah sejak daftar dimuat: tampilkan yang terbaru
  });
}
/* Siapa lagi di timnya yang tidak masuk selama cuti ini. Hanya memberi tahu: tombol Setujui tidak pernah dikunci. Server sebelum 1.11.0 tidak mengirimnya. */
function hariPendek(a, b) { var bl = function (t) { return +t.slice(8, 10) + ' ' + BLN[+t.slice(5, 7) - 1]; }; return a === b ? bl(a) : a.slice(0, 7) === b.slice(0, 7) ? +a.slice(8, 10) + '\u2013' + bl(b) : bl(a) + ' \u2013 ' + bl(b); }
function tandaTim(x) {
  var t = x.status === 'menunggu' && x.tim; if (!t || !t.absen) return '';
  return '<span class="' + (t.ramai ? 'teks-ramai' : 'redup') + '">' + t.absen + ' dari ' + t.kerja + ' orang timnya sudah tidak masuk</span>';
}
function kotakTim(x) {
  var t = x.status === 'menunggu' && x.tim; if (!t || !t.tgl) return '';
  var hari = hariIndo(t.tgl) + ' ' + hariPendek(t.tgl, t.tgl), sisa = t.kerja - t.absen - 1, sebut = function (l) { return l.map(function (o) { return esc(o.nama) + ' (' + hariPendek(o.mulai, o.selesai) + ')'; }).join(', '); };
  var sudah = t.rekan.filter(function (o) { return !o.tunggu; }), tunggu = t.rekan.filter(function (o) { return o.tunggu; }), lain = t.lebih + t.lain, isi = '';
  if (sudah.length) isi += '<p>' + sebut(sudah) + '</p>'; if (tunggu.length) isi += '<p>Masih menunggu keputusan: ' + sebut(tunggu) + '</p>'; if (lain) isi += '<p>' + (t.rekan.length ? 'Dan ' + lain + ' orang lain' : lain + ' orang di luar tim Anda') + '</p>';
  if (t.absen && t.ramai) isi += '<p>' + (sisa > 0 ? 'Bila disetujui, tinggal ' + sisa + ' orang yang masuk hari itu.' : 'Bila disetujui, tidak ada yang masuk hari itu.') + '</p>';
  var judul = t.absen ? t.absen + ' dari ' + t.kerja + ' orang ' + esc(t.tim) + ' sudah tidak masuk pada ' + hari : isi ? 'Ada rekan ' + esc(t.tim) + ' yang juga mengajukan cuti' : t.kerja < 2 ? 'Hanya ' + esc(x.nama) + ' yang bertugas di ' + esc(t.tim) + ' pada ' + hari : 'Belum ada rekan ' + esc(t.tim) + ' yang cuti di tanggal ini';
  return '<div class="' + (t.ramai ? 'peringatan-kotak' : 'info-kotak') + ' kotak-tim">' + ikon(t.ramai ? 'alert-triangle' : 'users') + '<div><b>' + judul + '</b>' + isi + (Sesi.boleh('kalender-tim') ? '<a class="tautan-tombol" href="' + hrefKalender({ tgl: t.tgl, dept: t.dept, cabang: t.cabang }) + '">Lihat kalender cuti</a>' : '') + '</div></div>';
}
function hrefKalender(q) { return '#/kalender-tim?' + ['bulan', 'tgl', 'dept', 'cabang'].filter(function (k) { return q[k]; }).map(function (k) { return k + '=' + encodeURIComponent(q[k]); }).join('&'); }
function detailPersetujuan(x, boleh) {
  if (x.jenis === 'tukar') return detailTukarAtasan(x, boleh);
  var langkah = x.riwayat.map(function (r) { return '<div class="' + (r.keputusan === 'ditolak' ? 'tolak' : 'ok') + '"><b>' + (r.tahap === 0 ? 'Diajukan' : (r.keputusan === 'disetujui' ? 'Disetujui' : r.keputusan === 'dibatalkan' ? 'Dibatalkan' : 'Ditolak') + ' · Tahap ' + r.tahap) + '</b><div class="redup kecil">' + esc(r.oleh) + ' · ' + esc(waktuIndo(r.waktu)) + '</div>' + (r.catatan ? '<div class="kecil">"' + esc(r.catatan) + '"</div>' : '') + '</div>'; }).join('') +
    (x.status === 'menunggu' ? '<div class="tunggu"><b>Menunggu ' + (x.tahap === 2 ? 'Owner' : 'atasan / HRD') + '</b>' + (lamaTunggu(x) ? '<div class="kecil">' + lamaTunggu(x) + '</div>' : '') + '</div>' : '');
  // hal yang perlu diketahui penyetuju sebelum memutuskan
  var info = [];
  if (x.langgar) info.push(['alert-triangle', x.langgar]);
  if (x.butuhLampiran && x.status === 'menunggu') info.push(['paperclip', x.butuhLampiran + ' belum diunggah. Hanya HRD yang dapat menyetujui tanpa berkas, dengan catatan alasannya.']);
  if (x.status === 'menunggu' && x.saldo && x.saldo.tanpaTanggal && x.kategori === 'Tahunan') info.push(['alert-circle', 'Tanggal masuk kerja belum diisi, jadi hak cuti setelah 12 bulan belum bisa diperiksa.']);
  var terang = [];
  if (x.hak && x.status === 'menunggu') terang.push('Hak karyawan menurut UU 27/2026 ' + x.hak + '. Penolakan perlu alasan yang kuat.');
  if (x.jenis === 'lembur' && x.status === 'menunggu') terang.push('Persetujuan Anda sekaligus menjadi perintah lembur tertulis. Karyawan sudah menyatakan bersedia.');
  if (x.jenis === 'koreksi' && x.status === 'menunggu') terang.push('Bila disetujui, jam di atas menjadi rekaman absen baru. Rekaman lama tetap tersimpan dan perubahan masuk Audit Log.');
  Laci.buka({ judul: 'Pengajuan ' + judulPengajuan(x).toLowerCase(), isi: kepalaOrang(x.nama, [esc(x.nik) + ' · ' + esc(x.departemen || '-')], lencana(x.status)) +
    info.map(function (i) { return '<div class="peringatan-kotak">' + ikon(i[0]) + '<span>' + esc(i[1]) + '</span></div>'; }).join('') + kotakTim(x) +
    '<dl class="kunci-baris"><dt>' + (x.jenis === 'koreksi' ? 'Koreksi' : 'Periode') + '</dt><dd>' + esc(x.periode) + '</dd>' + (x.tercatat ? '<dt>Tercatat sekarang</dt><dd>Masuk ' + (x.tercatat.masuk || 'tidak ada') + ', pulang ' + (x.tercatat.pulang || 'tidak ada') + '</dd><dt>Jadwal</dt><dd>' + esc(x.tercatat.jadwal) + '</dd>' : '') +
    '<dt>' + (x.jenis === 'koreksi' ? 'Penyebab' : 'Durasi') + '</dt><dd>' + esc(durasiPengajuan(x)) + '</dd>' + (x.hariLembur ? '<dt>Jenis hari</dt><dd>' + esc(x.hariLembur) + ', setara ' + angka(x.jamUpah, 2) + ' jam upah</dd>' : '') + '<dt>Alasan</dt><dd>' + esc(x.alasan) + '</dd>' +
    (x.serupa ? '<dt>Riwayat serupa</dt><dd>' + x.serupa + ' kali disetujui dalam 12 bulan terakhir</dd>' : '') +
    (x.saldo && x.kategori === 'Tahunan' ? '<dt>Saldo cuti</dt><dd>Sisa ' + x.saldo.sisa + ' dari ' + (x.saldo.jatah + (x.saldo.bawaan || 0)) + ' hari' + (x.saldo.menunggu ? ' · ' + x.saldo.menunggu + ' hari diajukan' : '') + '</dd>' : '') +
    (x.lampiran ? '<dt>Lampiran</dt><dd><button class="btn btn-kecil btn-garis" data-aksi="lampiran">' + ikon('paperclip') + 'Lihat lampiran</button></dd>' : '') + (x.perluOwner ? '<dt>Kewenangan</dt><dd>Melebihi ambang → perlu persetujuan Owner</dd>' : '') + '</dl>' +
    terang.map(function (t) { return '<div class="info-kotak" style="margin-top:14px">' + ikon('info') + '<span>' + esc(t) + '</span></div>'; }).join('') +
    '<hr class="pemisah"><h2 style="margin-bottom:12px">Riwayat persetujuan</h2><div class="linimasa">' + langkah + '</div>',
    kaki: x.bisa && boleh ? '<button class="btn btn-bahaya" data-aksi="tolak">' + ikon('x') + 'Tolak</button><button class="btn btn-sukses" data-aksi="setujui">' + ikon('check') + 'Setujui</button>' : '',
    aksi: { setujui: function (b, e, api) { api.tutup(); putuskan([x.id], 'setujui'); }, tolak: function (b, e, api) { api.tutup(); putuskan([x.id], 'tolak'); },
      lampiran: function (b) { sibuk(b, Q('pengajuan.lampiran', { id: x.id })).then(function (d) { lihatLampiran(d.url); }, function (er) { Toast.galat(pesanGalat(er)); }); } } });
}

/* tukar shift menyangkut dua orang, jadi yang ditampilkan adalah jadwal keduanya sebelum dan sesudah */
function detailTukarAtasan(x, boleh) {
  var apa = 'tukar shift ' + esc(x.nama) + ' dan ' + esc(x.rekan.nama), bisa = x.bisa && boleh;
  Laci.buka({ judul: 'Pengajuan tukar shift', isi: '<div class="baris-antara" style="margin-bottom:14px">' + lencana(x.status) + '<span class="redup kecil">Diajukan ' + esc(waktuIndo(x.dibuat)) + '</span></div>' +
    '<div class="tk-dua">' + [[x.nama, x.jabatan || x.departemen, 'Mengajukan'], [x.rekan.nama, x.rekan.jabatan, x.riwayat.some(function (r) { return r.tahap === 0 && r.keputusan === 'disetujui'; }) ? 'Bersedia' : 'Diajak']].map(function (o) { return '<div class="tk-orang">' + avatar(o[0]) + '<div><b>' + esc(o[0]) + '</b><small>' + esc([o[2], o[1]].filter(Boolean).join(' · ')) + '</small></div></div>'; }).join('') + '</div>' +
    (x.halang ? '<div class="peringatan-kotak">' + ikon('alert-triangle') + '<div><b>Tidak bisa disetujui sekarang.</b> ' + esc(x.halang) + '</div></div>' : '') + rincianTukar(x.hari, x.nama, x.rekan.nama, '', x.status === 'disetujui') +
    '<dl class="kunci-baris"><dt>Alasan</dt><dd>' + esc(x.alasan) + '</dd></dl>' +
    (x.status === 'menunggu' && !x.halang ? '<div class="info-kotak" style="margin-top:14px">' + ikon('info') + '<span>Bila disetujui, jadwal keduanya langsung bertukar, hanya di tanggal itu. Jumlah hari kerja dan upah masing-masing tidak berubah.</span></div>' : '') +
    '<hr class="pemisah"><h2 style="margin-bottom:12px">Riwayat persetujuan</h2><div class="linimasa">' + langkahTukar(x) + '</div>',
    kaki: bisa ? '<button class="btn btn-bahaya" data-aksi="tolak">' + ikon('x') + 'Tolak</button><button class="btn btn-sukses" data-aksi="setujui"' + (x.halang ? ' disabled' : '') + '>' + ikon('check') + 'Setujui</button>' : x.bisaBatal && boleh ? '<button class="btn btn-bahaya" data-aksi="kembali">' + ikon('undo-2') + 'Batalkan tukar shift</button>' : '',
    aksi: { setujui: function (b, e, api) { api.tutup(); putuskan([x.id], 'setujui', null, apa, 'Jadwal keduanya langsung bertukar di tanggal itu. Keduanya akan diberi tahu.'); }, tolak: function (b, e, api) { api.tutup(); putuskan([x.id], 'tolak', null, apa, 'Jadwal keduanya tidak berubah. Keduanya akan diberi tahu.'); },
      kembali: function (b, e, api) {
        konfirmasi('Batalkan ' + apa + '?', 'Tanggal yang belum dijalani kembali ke jadwal semula, dan keduanya diberi tahu.', { bahaya: true, catatan: 'Alasan pembatalan', catatanWajib: true, label: 'Batalkan tukar shift' }).then(function (c) { if (c === false) return;
          T('tukar.batalkan', { id: x.id, alasan: c }).then(function (h) { api.tutup(); Toast.sukses(h.pesan); Router.muatUlang(); }, function (er) { Toast.galat(pesanGalat(er)); }); }); } } });
}
/* ============================================================
   KALENDER CUTI TIM (atasan & HRD)
   ============================================================ */
Router.daftar('kalender-tim', {
  judul: 'Kalender Cuti', kerangka: 'kartu', polling: true,
  muat: function (q) { return [['cuti.kalender', { bulan: q.bulan || String(q.tgl || '').slice(0, 7), id_departemen: q.dept || '', id_cabang: q.cabang || '' }]]; },
  render: function (ctx) {
    return ctx.data().then(function (h) {
      if (ctx.basi()) return;
      var d = h[0], q = ctx.q, st = ctx.st, per = {}, geser = (new Date(d.bulan + '-01T12:00:00Z').getUTCDay() + 6) % 7; d.hari.forEach(function (x) { per[x.tgl] = x; });
      var pindah = function (n) { var t = new Date(d.bulan + '-15T12:00:00Z'); t.setUTCMonth(t.getUTCMonth() + n); return t.toISOString().slice(0, 7); };
      // tanggal awal: yang diminta tautan, hari ini, atau hari pertama yang ada cutinya
      var pilih = per[q.tgl] ? q.tgl : per[d.hariIni] ? d.hariIni : (d.hari.filter(function (x) { return x.absen.length || x.tunggu.length; })[0] || d.hari.filter(function (x) { return x.kerja; })[0] || d.hari[0]).tgl;
      var singkat = function (n) { var p = String(n).trim().split(/\s+/); return p[0] + (p[1] ? ' ' + p[1][0] + '.' : ''); }, lepas = (d.departemen.length > 1 || d.cabang.length > 1);
      var ringkas = function (x) {
        if (!x.kerja) return x.libur ? 'Hari libur, tidak ada yang dijadwalkan masuk' : 'Tidak ada yang dijadwalkan masuk';
        if (!x.absen.length && !x.tunggu.length) return x.kerja === 1 ? 'Satu-satunya orang yang dijadwalkan masuk' : 'Semua ' + x.kerja + ' orang dijadwalkan masuk';
        return x.absen.length ? x.absen.length + ' dari ' + x.kerja + ' orang tidak masuk' + (x.tunggu.length ? ', ' + x.tunggu.length + ' lagi menunggu keputusan' : '') : x.tunggu.length + ' dari ' + x.kerja + ' orang mengajukan izin atau cuti, menunggu keputusan';
      };
      var kotak = function (x) {
        var orang = x.absen.map(function (i) { return [d.daftar[i], '']; }).concat(x.tunggu.map(function (i) { return [d.daftar[i], ' tunggu']; })), tampil = orang.length > 3 ? 2 : 3;
        return '<button type="button" class="kt-hari' + (x.libur ? ' libur' : '') + (x.kerja ? '' : ' sepi') + (x.tgl === d.hariIni ? ' hari-ini' : '') + '" data-aksi="hari" data-t="' + x.tgl + '" aria-pressed="' + (x.tgl === pilih) + '"><span class="kt-tgl" aria-hidden="true"><b>' + (+x.tgl.slice(8)) + '</b>' + (x.libur ? '<small>' + esc(x.libur) + '</small>' : '') + '</span>' +
          (orang.length ? '<span class="kt-nama" aria-hidden="true">' + orang.slice(0, tampil).map(function (o) { return '<i class="kt-n' + o[1] + '">' + esc(singkat(o[0].nama)) + '</i>'; }).join('') + (orang.length > tampil ? '<i class="kt-lagi">' + (orang.length - tampil) + ' lagi</i>' : '') + '</span>' +
            '<span class="kt-jml" aria-hidden="true">' + (x.absen.length ? '<i class="kt-n">' + x.absen.length + '</i>' : '') + (x.tunggu.length ? '<i class="kt-n tunggu">' + x.tunggu.length + '</i>' : '') + '</span>' : '') +
          '<span class="sr">' + hariIndo(x.tgl) + ' ' + tglIndo(x.tgl, true) + (x.libur && x.kerja ? ', ' + esc(x.libur) : '') + '. ' + ringkas(x) + '</span></button>';
      };
      var panel = function () {
        var x = per[pilih], deret = function (judul, tanda, ix) {
          return !ix.length ? '' : '<h3 class="kt-sub">' + ikon(tanda, 'ik-k') + judul + '</h3><div class="daftar">' + ix.map(function (i) { var o = d.daftar[i];
            return '<div class="kt-orang">' + avatar(o.nama) + '<div class="isi"><b>' + esc(o.nama) + '</b><small>' + esc(o.label) + ' · <span class="utuh">' + hariPendek(o.mulai, o.selesai) + '</span></small>' + (lepas ? '<small>' + esc([o.departemen, d.cabang.length > 1 ? o.cabang : ''].filter(Boolean).join(' · ')) + '</small>' : '') + '</div></div>'; }).join('') + '</div>';
        };
        return '<div class="kartu-kepala"><div><h2>' + hariIndo(x.tgl) + ', ' + tglIndo(x.tgl, true) + '</h2><p class="redup kecil">' + (x.libur ? esc(x.libur) + '. ' : '') + ringkas(x) + '</p></div></div>' +
          deret('Disetujui', 'check', x.absen) + deret('Menunggu keputusan', 'hourglass', x.tunggu) +
          (x.tunggu.length && Sesi.boleh('persetujuan') ? '<div class="kt-kaki"><a class="btn btn-garis btn-blok" href="#/persetujuan">' + ikon('check-check') + 'Buka Persetujuan</a></div>' : '');
      };
      ctx.el.innerHTML = '<div class="kepala-hal kepala-kal"><div><h1>Kalender Cuti</h1><p>Siapa yang tidak masuk karena cuti, izin, atau dinas luar</p></div>' + (lepas ? '<div class="grup-btn">' + Saring.html('kalender-tim', (d.departemen.length > 1 ? '<select class="select" data-f="dept" aria-label="Departemen">' + opsiSelect(d.departemen, q.dept, 'Semua departemen') + '</select>' : '') + (d.cabang.length > 1 ? '<select class="select" data-f="cabang" aria-label="Cabang">' + opsiSelect(d.cabang, q.cabang, 'Semua cabang') + '</select>' : '')) + '</div>' : '') + '</div>' +
        '<div class="kisi k-kalender"><section class="kartu kartu-isi" aria-label="Kalender ' + bulanIndo(d.bulan) + '"><div class="kt-alat"><div class="kt-bulan"><button type="button" class="btn btn-garis btn-ikon balik" data-aksi="bulan" data-n="-1" aria-label="Bulan sebelumnya">' + ikon('chevron-right') + '</button><h2>' + bulanIndo(d.bulan) + '</h2><button type="button" class="btn btn-garis btn-ikon" data-aksi="bulan" data-n="1" aria-label="Bulan berikutnya">' + ikon('chevron-right') + '</button></div>' +
          (per[d.hariIni] ? '' : '<button type="button" class="btn btn-garis" data-aksi="kini">Bulan ini</button>') + '</div>' +
        '<div class="kt-kisi">' + HARI.slice(1).concat(HARI[0]).map(function (n) { return '<div class="kt-h" aria-hidden="true">' + n.slice(0, 3) + '</div>'; }).join('') + '<div></div>'.repeat(geser) + d.hari.map(kotak).join('') + '</div>' +
        '<div class="kt-legenda"><span><i class="kt-n"></i>Disetujui</span><span><i class="kt-n tunggu"></i>Menunggu keputusan</span><span><i class="kt-lbr" aria-hidden="true">1</i>Hari libur</span></div>' +
        (d.orang ? d.daftar.length ? '' : '<p class="redup kt-kosong">Belum ada cuti atau izin di ' + bulanIndo(d.bulan) + '.</p>' : '<p class="redup kt-kosong">Tidak ada karyawan di pilihan ini.</p>') + '</section>' +
        '<section class="kartu kt-panel" aria-live="polite">' + panel() + '</section></div>';
      Saring.hitung(ctx.el);
      var alamat = function (o) { return hrefKalender(Object.assign({ dept: q.dept, cabang: q.cabang }, o)); }, el = $('.kt-panel', ctx.el);
      if (st.fokus) { var f = $('[data-aksi=bulan][data-n="' + st.fokus + '"]', ctx.el); st.fokus = ''; if (f) ctx.nanti(function () { f.focus({ preventScroll: true }); }); }
      ctx.on('change', '[data-f]', function () { var v = function (n) { var s = $('[data-f=' + n + ']', ctx.el); return s ? s.value : q[n]; }; Router.ke(hrefKalender({ bulan: d.bulan, tgl: pilih, dept: v('dept'), cabang: v('cabang') })); });
      ctx.aksi({
        bulan: function (b) { st.fokus = b.dataset.n; Router.ke(alamat({ bulan: pindah(+b.dataset.n) })); }, kini: function () { Router.ke(alamat({ bulan: d.hariIni.slice(0, 7) })); },
        hari: function (b) {
          pilih = q.tgl = b.dataset.t; $$('.kt-hari', ctx.el).forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); el.innerHTML = panel();
          history.replaceState(history.state, '', alamat({ bulan: d.bulan, tgl: pilih }));      // tanggalnya ikut tersimpan saat data dimuat ulang atau tombol Kembali ditekan
          if (el.getBoundingClientRect().top > window.innerHeight - 190) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
        }
      });
    });
  }
});

/* mengubah jadwal atau menonaktifkan orang bisa menggugurkan tukar shift yang sudah direncanakan */
function kabarTukarBatal(n) { if (n) Toast.peringatan(n + ' tukar shift dibatalkan karena jadwalnya berubah. Karyawan yang terkait sudah diberi tahu.'); }

/* ============================================================
   KARYAWAN
   ============================================================ */
Router.daftar('karyawan', {
  judul: 'Karyawan', kerangka: 'tabel',
  muat: function (q) { return q.tab === 'cuti' ? [['cuti.saldo', { tahun: q.tahun || hariIniTz().slice(0, 4) }]] : q.tab === 'kontak' ? [['kontak.list', {}]] : [['karyawan.list', {}], ['ref.data', {}]]; },
  render: function (ctx) {
    var st = ctx.st, boleh = Sesi.bolehUbah('karyawan', ['SUPERADMIN', 'HRD']);
    st.f = st.f || { dept: '', status: 'aktif', role: '' }; if (st.f.kerja === undefined) st.f.kerja = '';
    return ctx.data().then(function (h) {
      if (ctx.basi()) return;
      if (ctx.q.tab === 'cuti') return halSaldoCuti(ctx, h[0], boleh);
      if (ctx.q.tab === 'kontak') return halKontak(ctx, h[0], boleh);
      var data = h[0].daftar, ref = h[1];
      ctx.el.innerHTML = '<div class="kepala-hal"><div><h1>Karyawan</h1><p>' + data.filter(function (k) { return k.status === 'aktif'; }).length + ' aktif · ' + data.filter(function (k) { return k.wajah === 'aktif'; }).length + ' sudah daftar wajah</p></div>' +
        (boleh ? '<div class="grup-btn"><button class="btn btn-garis saat-lebar" data-aksi="impor">' + ikon('upload') + 'Impor CSV</button><button class="btn btn-garis saat-lebar" data-aksi="cetak-qr">' + ikon('qr-code') + 'Cetak kartu QR</button><button class="btn btn-garis saat-sempit" data-aksi="lain">Lainnya</button><button class="btn btn-primer" data-aksi="tambah">' + ikon('user-plus') + 'Tambah karyawan</button></div>' : '') + '</div>' + tabKaryawan('data') + '<div class="kartu" id="w-kar"></div>';
      var filter = '<select class="select" style="width:auto" data-f="dept" aria-label="Saring departemen">' + opsiSelect(ref.departemen, st.f.dept, 'Semua departemen') + '</select><select class="select" style="width:auto" data-f="role" aria-label="Saring peran">' + opsiSelect(ref.peran, st.f.role, 'Semua peran') + '</select>' +
        '<select class="select" style="width:auto" data-f="status" data-awal="aktif" aria-label="Saring status">' + opsiSelect([{ id: 'aktif', nama: 'Aktif' }, { id: 'nonaktif', nama: 'Nonaktif' }], st.f.status, 'Semua status') + '</select>' +
        '<select class="select" style="width:auto" data-f="kerja" aria-label="Saring status kepegawaian">' + opsiSelect((ref.statusKerja || []).map(function (x) { return { id: x, nama: x }; }).concat([{ id: '-', nama: 'Data belum lengkap' }]), st.f.kerja, 'Semua kepegawaian') + '</select>';
      var tb = Tabel({ data: data, st: st, saringan: { kunci: 'karyawan', isi: filter }, cari: function (k) { return k.nama + ' ' + k.nik + ' ' + k.email + ' ' + k.jabatan; }, placeholder: 'Cari nama, NIK, email…',
        // di HP hanya yang perlu perhatian yang diberi lencana; tanpa lencana berarti semuanya normal
        ringkas: function (k) {
          var tanda = [k.role !== 'KARYAWAN' && '<span class="lencana l-info">' + esc(k.labelPeran) + '</span>', k.penanda.indexOf('PETUGAS_SCAN') > -1 && '<span class="lencana l-info">' + ikon('scan-line') + 'Petugas scan</span>', k.penanda.indexOf('LAPANGAN') > -1 && '<span class="lencana l-info">' + ikon('route') + 'Karyawan lapangan</span>',
            k.sisaKontrak !== null && k.sisaKontrak !== undefined && k.sisaKontrak <= 45 && k.status === 'aktif' && sisaKontrakUi(k.sisaKontrak, true),
            k.wajah === 'belum' ? lencana('belum_wajah', 'Wajah belum daftar') : k.wajah !== 'aktif' && lencana(k.wajah, 'Wajah: ' + (STATUS_UI[k.wajah] ? STATUS_UI[k.wajah][1].toLowerCase() : k.wajah)),
            !k.perangkat.aktif && (k.perangkat.menunggu ? lencana('menunggu', 'Perangkat menunggu') : k.wajah === 'aktif' && '<span class="lencana l-netral">' + ikon('smartphone') + 'Belum ada perangkat</span>')].filter(Boolean).join('');
          return ringkasHp({ orang: k.nama, judul: esc(k.nama), kanan: k.status === 'aktif' ? '' : lencana(k.status), baris: [esc(k.nik) + (k.jabatan ? ' · ' + esc(k.jabatan) : ''), [k.departemen, k.cabang, k.status_kerja === 'Tetap' ? '' : k.status_kerja || 'Kepegawaian belum diisi'].filter(Boolean).map(esc).join(' · '), tanda && '<span class="rk-tanda">' + tanda + '</span>'] });
        },
        saring: function (k) { return (!st.f.dept || k.id_departemen === st.f.dept) && (!st.f.role || k.role === st.f.role) && (!st.f.status || k.status === st.f.status) && (!st.f.kerja || (st.f.kerja === '-' ? !k.status_kerja || !k.jenis_kelamin || !k.tanggal_masuk : k.status_kerja === st.f.kerja)); },
        klik: function (k) { menuKaryawan(k, ref, boleh); },
        kolom: [{ k: 'nama', label: 'Karyawan', render: function (k) { return selOrang(k.nama, k.nik + (k.jabatan ? ' · ' + k.jabatan : '')); } }, { k: 'departemen', label: 'Departemen' }, { k: 'cabang', label: 'Cabang' },
          { k: 'role', label: 'Peran', render: function (k) { return '<span class="lencana ' + (k.role === 'KARYAWAN' ? 'l-netral' : 'l-info') + '">' + esc(k.labelPeran) + '</span>' + (k.penanda.indexOf('PETUGAS_SCAN') > -1 ? ' <span class="lencana l-info" title="Petugas scan">' + ikon('scan-line') + '</span>' : '') + (k.penanda.indexOf('LAPANGAN') > -1 ? ' <span class="lencana l-info" title="Karyawan lapangan">' + ikon('route') + '</span>' : ''); } },
          { k: 'status_kerja', label: 'Kepegawaian', render: function (k) { return esc(k.status_kerja || 'Belum diisi') + (k.sisaKontrak !== null && k.sisaKontrak !== undefined && k.sisaKontrak <= 45 && k.status === 'aktif' ? '<div>' + sisaKontrakUi(k.sisaKontrak) + '</div>' : '') + (k.tanggal_keluar ? '<div class="redup kecil">Terakhir bekerja ' + tglIndo(k.tanggal_keluar) + '</div>' : ''); } },
          { k: 'wajah', label: 'Wajah', render: function (k) { return lencana(k.wajah === 'belum' ? 'belum_wajah' : k.wajah); } },
          { k: 'perangkat', label: 'Perangkat', render: function (k) { return k.perangkat.aktif ? lencana('aktif', k.perangkat.aktif + ' aktif') : k.perangkat.menunggu ? lencana('menunggu') : '<span class="redup-2">-</span>'; }, urut: false },
          { k: 'status', label: 'Status', render: function (k) { return lencana(k.status); } }] });
      $('#w-kar', ctx.el).appendChild(tb.el);
      ctx.on('change', '[data-f]', function (el) { st.f[el.dataset.f] = el.value; st.hal = 1; tb.gambar(); });
      ctx.aksi({ tambah: function () { formKaryawan(null, ref); }, impor: function () { imporKaryawan(); }, 'cetak-qr': function () { cetakQr(tb.tersaring()); },
        lain: function () { var n = tb.tersaring().length; pilihLembar('Data karyawan', [['impor', 'upload', 'Impor CSV', 'Tambah atau perbarui banyak karyawan sekaligus'], ['cetak', 'qr-code', 'Cetak kartu QR', n + ' karyawan yang sedang tampil']]).then(function (p) { if (p === 'impor') imporKaryawan(); if (p === 'cetak') cetakQr(tb.tersaring()); }); } });
    });
  }
});
function tabKaryawan(aktif) { if (serverLama()) return ''; return '<nav class="tab-garis" aria-label="Bagian data karyawan">' + [['data', 'Data karyawan', 'users', '#/karyawan'], ['cuti', 'Saldo cuti', 'palmtree', '#/karyawan?tab=cuti']].concat(adaDokumen() ? [['kontak', 'Kontak darurat', 'phone', '#/karyawan?tab=kontak']] : []).map(function (t) { return '<a href="' + t[3] + '" class="' + (aktif === t[0] ? 'aktif' : '') + '"' + (aktif === t[0] ? ' aria-current="page"' : '') + '>' + ikon(t[2], 'ik-k') + t[1] + '</a>'; }).join('') + '</nav>'; }
/* menu Dokumen ada di setiap akun selama servernya mendukung dan modulnya dinyalakan */
function adaDokumen() { return Sesi.boleh('dokumen'); }
/* dipakai saat ada keadaan darurat: cari nama, lalu telepon */
function halKontak(ctx, d, boleh) {
  var st = ctx.st.kontak = ctx.st.kontak || {}, kosongN = d.daftar.filter(function (x) { return x.tagih && !x.kontak.length; }).length, baris = function (x) { return x.kontak.map(function (k) { return esc(k.nama) + ' (' + esc(k.hubungan.toLowerCase()) + ')'; }); }; st.isi = st.isi || '';
  ctx.el.innerHTML = '<div class="kepala-hal"><div><h1>Karyawan</h1><p>Yang dihubungi saat keadaan darurat</p></div></div>' + tabKaryawan('kontak') +
    '<div class="kartu"><div class="kartu-kepala"><div><h2>Kontak darurat</h2><div class="redup kecil">' + (kosongN ? kosongN + ' karyawan belum mengisi' : 'Semua karyawan sudah mengisi') + '</div></div>' + Ekspor.tombol() + '</div><div id="w-kd"></div></div>';
  var tb = Tabel({ data: d.daftar, st: st, cari: function (x) { return x.nama + ' ' + x.nik + ' ' + x.departemen; }, placeholder: 'Cari nama atau NIK…', klik: function (x) { detailKontak(x, boleh); },
    saringan: { kunci: 'kontak', isi: '<select class="select" style="width:auto" data-f="isi" aria-label="Saring kontak darurat">' + opsiSelect([{ id: 'belum', nama: 'Belum mengisi' }, { id: 'sudah', nama: 'Sudah mengisi' }], st.isi, 'Semua karyawan') + '</select>' }, saring: function (x) { return !st.isi || (st.isi === 'sudah' ? x.kontak.length > 0 : x.tagih && !x.kontak.length); },
    ringkas: function (x) { return ringkasHp({ orang: x.nama, judul: esc(x.nama), kanan: x.kontak.length || !x.tagih ? '' : '<span class="lencana l-telat">Belum diisi</span>', baris: [[x.nik, x.departemen].filter(Boolean).map(esc).join(' · ')].concat(baris(x)) }); },
    kolom: [{ k: 'nama', label: 'Karyawan', render: function (x) { return selOrang(x.nama, x.nik + (x.departemen ? ' · ' + x.departemen : '')); } }, { k: 'kontak', label: 'Kontak darurat', nilai: function (x) { return x.kontak.length; }, render: function (x) { return x.kontak.length ? baris(x).join('<br>') : '<span class="' + (x.tagih ? 'teks-bahaya' : 'redup-2') + '">' + (x.tagih ? 'Belum diisi' : '-') + '</span>'; } },
      { k: 'nomor', label: 'Nomor telepon', urut: false, render: function (x) { return x.kontak.map(function (k) { return '<a class="num" href="tel:' + esc(k.no_hp) + '">' + esc(k.no_hp) + '</a>'; }).join('<br>') || '<span class="redup-2">-</span>'; } }] });
  $('#w-kd', ctx.el).appendChild(tb.el); ctx.on('change', '[data-f]', function (el) { st.isi = el.value; st.hal = 1; tb.gambar(); });
  ctx.aksi(Ekspor.pasang(function () {
    var b = []; tb.tersaring().forEach(function (x) { (x.kontak.length ? x.kontak : [{}]).forEach(function (k) { b.push({ nik: x.nik, nama: x.nama, departemen: x.departemen, cabang: x.cabang, hp: x.no_hp, kontak: k.nama || '', hubungan: k.hubungan || '', telepon: k.no_hp || '', catatan: k.catatan || '' }); }); });
    return bahanUnduh({ judul: 'Kontak darurat karyawan', periode: 'per ' + tglIndo(hariIniTz()), kolom: [['nik', 'NIK'], ['nama', 'Nama'], ['departemen', 'Departemen'], ['cabang', 'Cabang'], ['hp', 'HP karyawan'], ['kontak', 'Kontak darurat'], ['hubungan', 'Hubungan'], ['telepon', 'Nomor'], ['catatan', 'Catatan']], baris: b });
  }));
}
function detailKontak(x, boleh) {
  Laci.buka({ judul: 'Kontak darurat', isi: kepalaOrang(x.nama, ['NIK ' + esc(x.nik), [x.jabatan, x.departemen].filter(Boolean).map(esc).join(' · ')].filter(Boolean)) + (x.kontak.length ? '<div class="daftar">' + daftarKontak(x.kontak, true) + '</div>' : '<p class="redup">Belum ada kontak darurat.</p>') + (x.no_hp ? '<hr class="pemisah"><dl class="kunci-baris"><dt>HP karyawan</dt><dd><a class="num" href="tel:' + esc(x.no_hp) + '">' + esc(x.no_hp) + '</a></dd></dl>' : ''),
    kaki: boleh ? '<button class="btn btn-garis" data-aksi="ubah">' + ikon('pencil') + (x.kontak.length ? 'Ubah kontak' : 'Isi kontak') + '</button>' : '',
    aksi: { ubah: function (b, e, api) { sibuk(b, muatSkrip('js/dokumen.js').then(function () { return Q('kontak.orang', { id_karyawan: x.id }); })).then(function (r) { api.tutup(); formKontak({ kontak: r.kontak, hubungan: r.hubungan, maks: r.maksKontak, orang: x, sesudah: function () { Router.muatUlang(); } }); }, function (er) { Toast.galat(pesanGalat(er)); }); } } });
}
function halSaldoCuti(ctx, d, boleh) {
  var th = +hariIniTz().slice(0, 4), kosongTgl = d.daftar.filter(function (x) { return x.tanpaTanggal; }).length;
  ctx.el.innerHTML = '<div class="kepala-hal"><div><h1>Karyawan</h1><p>Saldo cuti tahunan ' + esc(d.tahun) + '</p></div><div class="segmen">' + [th - 1, th, th + 1].map(function (t) { return '<button data-aksi="tahun" data-t="' + t + '" class="' + (String(t) === d.tahun ? 'aktif' : '') + '">' + t + '</button>'; }).join('') + '</div></div>' + tabKaryawan('cuti') +
    (kosongTgl ? '<div class="peringatan-kotak">' + ikon('alert-circle') + '<span><b>' + kosongTgl + ' karyawan</b> belum punya tanggal masuk. Mereka dianggap sudah berhak cuti sampai datanya diisi.</span></div>' : '') + '<div class="kartu" id="w-cuti"></div>';
  var tb = Tabel({ data: d.daftar, st: ctx.st.cuti = ctx.st.cuti || {}, cari: function (x) { return x.nama + ' ' + x.nik + ' ' + x.departemen; }, placeholder: 'Cari nama atau NIK…', klik: boleh ? function (x) { formSaldo(x, d.tahun); } : null,
    ringkas: function (x) {
      return ringkasHp({ orang: x.nama, judul: esc(x.nama), kanan: 'Sisa <b class="num">' + x.sisa + '</b>', baris: [esc(x.nik) + ' · ' + (x.tanggal_masuk ? 'masuk ' + tglIndo(x.tanggal_masuk) : '<span class="teks-bahaya">tanggal masuk belum diisi</span>'),
        'Jatah ' + x.jatah + (x.bawaan ? ' + ' + x.bawaan + ' sisa tahun lalu' : '') + ' · Terpakai ' + x.terpakai + (x.menunggu ? ' · Diajukan ' + x.menunggu : ''), x.istirahatPanjang ? 'Memakai istirahat panjang' : !x.berhak ? 'Berhak mulai ' + tglIndo(x.berhakMulai) : esc(x.catatan || '')] });
    },
    kolom: [{ k: 'nama', label: 'Karyawan', render: function (x) { return selOrang(x.nama, x.nik); } }, { k: 'tanggal_masuk', label: 'Tanggal masuk', render: function (x) { return x.tanggal_masuk ? tglIndo(x.tanggal_masuk) : '<span class="teks-bahaya">Belum diisi</span>'; } },
      { k: 'jatah', label: 'Jatah', angka: true }, { k: 'bawaan', label: 'Sisa tahun lalu', angka: true }, { k: 'terpakai', label: 'Terpakai', angka: true }, { k: 'menunggu', label: 'Diajukan', angka: true }, { k: 'sisa', label: 'Sisa', angka: true, render: function (x) { return '<b>' + x.sisa + '</b>'; } },
      { k: 'catatan', label: 'Keterangan', urut: false, render: function (x) { return '<span class="kecil redup">' + (x.istirahatPanjang ? 'Memakai istirahat panjang' : !x.berhak ? 'Berhak mulai ' + tglIndo(x.berhakMulai) : esc(x.catatan || '')) + '</span>'; } }] });
  $('#w-cuti', ctx.el).appendChild(tb.el);
  ctx.aksi({ tahun: function (b) { Router.ke('#/karyawan?tab=cuti&tahun=' + b.dataset.t); } });
}
function formSaldo(x, tahun) {
  Modal.buka({ judul: 'Saldo cuti ' + x.nama, isi: '<form id="f-sal" novalidate><p class="redup" style="margin-bottom:14px">Tahun ' + esc(tahun) + '. Pakai untuk memasukkan cuti yang sudah diambil sebelum aplikasi dipakai, atau kebijakan khusus perusahaan.</p>' +
    '<div class="kisi-3">' + [['jatah', 'Jatah (hari)'], ['bawaan', 'Sisa tahun lalu'], ['terpakai', 'Terpakai']].map(function (n) { return '<div class="bidang"><label class="wajib">' + n[1] + '</label><input class="input" type="number" min="0" max="90" name="' + n[0] + '" value="' + x[n[0]] + '"></div>'; }).join('') + '</div>' +
    '<div class="bidang"><label class="wajib">Alasan</label><input class="input" name="catatan" maxlength="200" placeholder="mis. cuti Januari sampai Maret sebelum aplikasi dipakai"></div></form>',
    kaki: '<button class="btn btn-garis" data-tutup>Batal</button><button class="btn btn-primer" data-aksi="simpan">Simpan</button>',
    aksi: { simpan: function (b, e, api) { var f = $('#f-sal', api.el), v = bacaForm(f); v.id_karyawan = x.id; v.tahun = tahun; sibuk(b, T('cuti.saldoSimpan', v)).then(function () { api.tutup(); Toast.sukses('Saldo cuti disimpan.'); Router.muatUlang(); }, function (er) { tampilGalat(f, er); }); } } });
}
/* surat peringatan di data karyawan: yang masih berlaku disebut, yang lama cukup jumlahnya */
function suratKaryawan(k, r) {
  var aktif = r.daftar.filter(function (x) { return x.keadaan === 'berlaku' || x.keadaan === 'usulan'; }), lama = r.daftar.length - aktif.length, buat = r.orang.bisa && (r.urus || r.usul); if (!buat && !r.daftar.length) return '';
  return '<div class="baris-antara dok-judul"><h3>Surat peringatan</h3>' + (buat ? '<a class="btn btn-garis btn-kecil" href="#/peringatan?baru=' + k.id + '">' + ikon('file-warning') + (r.urus ? 'Buat surat' : 'Usulkan') + '</a>' : '') + '</div>' + (aktif.length ? '<div class="daftar kar-sp">' + aktif.map(function (x) {
    return '<a href="#/peringatan?surat=' + x.id + '"><span class="isi"><b>' + esc(x.keadaan === 'usulan' ? 'Usulan dari atasan' : x.nama) + '</b><small>' + esc(x.pelanggaran) + (x.berlaku ? ' · sampai ' + tglIndo(x.berlaku) : '') + '</small></span>' + ikon('chevron-right', 'ik-k') + '</a>'; }).join('') + '</div>' : '<p class="redup kecil">Tidak ada yang sedang berlaku.</p>') + (lama ? '<p class="redup kecil">' + lama + ' surat lain ada di riwayat.</p>' : '');
}
function menuKaryawan(k, ref, boleh) {
  var aksiBtn = boleh ? '<button class="btn btn-garis btn-kecil" data-aksi="ubah">' + ikon('pencil') + 'Ubah data</button><button class="btn btn-garis btn-kecil" data-aksi="sandi">' + ikon('key-round') + 'Reset sandi</button>' +
    '<button class="btn btn-garis btn-kecil" data-aksi="qr">' + ikon('qr-code') + 'Kartu QR</button>' + (k.wajah === 'minta_ulang' ? '<button class="btn btn-biru btn-kecil" data-aksi="izin-wajah">' + ikon('rotate-ccw') + 'Izinkan daftar ulang wajah</button>' : '') +
    (k.wajah === 'aktif' || k.wajah === 'minta_ulang' ? '<button class="btn btn-garis btn-kecil" data-aksi="hapus-bio">' + ikon('trash-2') + 'Hapus data wajah</button>' : '') +
    (k.tanggal_keluar ? '<button class="btn btn-garis btn-kecil" data-aksi="keluar">' + ikon('calendar-x') + 'Ubah hari terakhir</button>' : '') +
    (k.status === 'aktif' && k.tanggal_keluar ? '<button class="btn btn-kecil btn-sukses" data-aksi="status">' + ikon('undo-2') + 'Tetap bekerja</button>' : '<button class="btn btn-kecil ' + (k.status === 'aktif' ? 'btn-bahaya' : 'btn-sukses') + '" data-aksi="status">' + ikon(k.status === 'aktif' ? 'user-x' : 'user-check') + (k.status === 'aktif' ? 'Nonaktifkan' : 'Aktifkan') + '</button>') : '';
  Laci.buka({ judul: 'Detail karyawan', isi: kepalaOrang(k.nama, [esc(k.labelPeran) + ' · ' + esc(k.jabatan || '-')], lencana(k.status)) +
    '<dl class="kunci-baris"><dt>NIK</dt><dd>' + esc(k.nik) + '</dd><dt>Email</dt><dd>' + esc(k.email || '-') + '</dd><dt>No. HP</dt><dd>' + esc(k.no_hp || '-') + (k.status_wa ? ' <span class="lencana ' + (k.status_wa === 'Terdaftar' ? 'l-valid' : 'l-tolak') + '">WA ' + esc(k.status_wa) + '</span>' : '') + '</dd>' +
    '<dt>Departemen</dt><dd>' + esc(k.departemen || '-') + '</dd><dt>Cabang</dt><dd>' + esc(k.cabang || '-') + '</dd><dt>Jadwal</dt><dd>' + esc(k.jadwal || 'Fleksibel') + '</dd><dt>Bergabung</dt><dd>' + (k.tanggal_masuk ? tglIndo(k.tanggal_masuk, true) : '-') + '</dd>' + (k.tanggal_keluar ? '<dt>Terakhir bekerja</dt><dd>' + tglIndo(k.tanggal_keluar, true) + (k.status === 'aktif' ? '<br><span class="redup kecil">Akunnya nonaktif otomatis sesudah hari itu</span>' : '') + '</dd>' : '') +
    '<dt>Kepegawaian</dt><dd>' + esc(k.status_kerja || 'Belum diisi') + (k.akhir_kontrak ? ' sampai ' + tglIndo(k.akhir_kontrak, true) + (k.perpanjangan_ke ? ' (perpanjangan ke-' + k.perpanjangan_ke + ')' : '') + ' ' + (k.status === 'aktif' ? sisaKontrakUi(k.sisaKontrak) : '') : '') + '</dd><dt>Jenis kelamin</dt><dd>' + ({ L: 'Laki-laki', P: 'Perempuan' }[k.jenis_kelamin] || 'Belum diisi') + '</dd>' + riwayatKontrakUi(k) +
    '<dt>Wajah</dt><dd>' + lencana(k.wajah === 'belum' ? 'belum_wajah' : k.wajah) + '</dd><dt>Penanda</dt><dd>' + ([k.penanda.indexOf('PETUGAS_SCAN') > -1 && 'Petugas Pos Scan QR', k.penanda.indexOf('LAPANGAN') > -1 && 'Karyawan lapangan', k.penanda.indexOf('CONTOH') > -1 && '<span class="lencana l-netral">Data contoh</span>'].filter(Boolean).join('<br>') || '-') + '</dd></dl>' + (adaDokumen() ? '<div class="baris-antara dok-judul"><h3>Kontak darurat</h3>' + (Sesi.boleh('dokumen-tim') ? '<a class="btn btn-garis btn-kecil" href="#/dokumen-tim?orang=' + k.id + '">' + ikon('folder-lock') + 'Dokumen</a>' : '') + '</div><div id="kar-kontak"><div class="skel" style="height:44px;border-radius:10px"></div></div>' : '') + '<div id="kar-sp"></div><hr class="pemisah"><div class="grup-btn">' + aksiBtn +
    '<a class="btn btn-garis btn-kecil" href="#/laporan?jenis=karyawan&id_karyawan=' + k.id + '">' + ikon('file-bar-chart') + 'Laporan</a></div>',
    siap: function (api) { if (Sesi.boleh('peringatan')) Q('sp.orang', { id_karyawan: k.id }).then(function (r) { var e = $('#kar-sp', api.el); if (e) e.innerHTML = suratKaryawan(k, r); }, function () { });      // di luar cakupan atau data diri sendiri: bagiannya tidak muncul
      if (adaDokumen()) Q('kontak.orang', { id_karyawan: k.id }).then(function (r) { var e = $('#kar-kontak', api.el); if (e) e.innerHTML = r.kontak.length ? '<div class="daftar">' + daftarKontak(r.kontak, true) + '</div>' : '<p class="redup kecil">Belum diisi.</p>'; }, function (er) { var e = $('#kar-kontak', api.el); if (e) e.innerHTML = '<p class="redup kecil">' + esc(pesanGalat(er)) + '</p>'; }); },
    aksi: {
      ubah: function (b, e, api) { api.tutup(); formKaryawan(k, ref); },
      sandi: function () { konfirmasi('Reset kata sandi ' + k.nama + '?', 'Sandi baru dibuat acak dan wajib diganti saat login. Semua sesi aktif karyawan ini berakhir.', { label: 'Reset sandi' }).then(function (y) { if (y) T('karyawan.resetSandi', { id: k.id }).then(function (r) { tampilSandi(k.nik, k.nama, r.sandi_awal); }, function (e) { Toast.galat(pesanGalat(e)); }); }); },
      qr: function () { cetakQr([k]); },
      'izin-wajah': function (b, e, api) { T('wajah.izinkanUlang', { id: k.id }).then(function () { api.tutup(); Toast.sukses('Karyawan dapat mendaftarkan ulang wajah.'); Router.muatUlang(); }, function (er) { Toast.galat(pesanGalat(er)); }); },
      'hapus-bio': function (b, e, api) { konfirmasi('Hapus data wajah?', 'Deskriptor terenkripsi dan foto referensi akan dihapus (hak hapus data UU PDP). Karyawan harus mendaftar ulang untuk absen dengan wajah.', { bahaya: true, label: 'Hapus data wajah' }).then(function (y) { if (y) T('karyawan.hapusBiometrik', { id: k.id }).then(function () { api.tutup(); Toast.sukses('Data wajah dihapus.'); Router.muatUlang(); }, function (er) { Toast.galat(pesanGalat(er)); }); }); },
      keluar: function (b, e, api) { formKeluar(k, api); },
      status: function (b, e, api) {
        if (k.status === 'aktif' && !k.tanggal_keluar && !serverSebelum('1.4.0')) return formKeluar(k, api); var ke = k.status === 'aktif' && !k.tanggal_keluar ? 'nonaktif' : 'aktif', batal = k.status === 'aktif' && ke === 'aktif';
        konfirmasi((batal ? 'Batalkan rencana keluar ' : ke === 'aktif' ? 'Aktifkan ' : 'Nonaktifkan ') + esc(k.nama) + '?', batal ? 'Karyawan tetap aktif dan hari terakhir bekerjanya dihapus.' : ke === 'aktif' ? 'Karyawan dapat login dan absen kembali.' : 'Karyawan tidak dapat login dan semua sesinya berakhir.', { bahaya: ke !== 'aktif', label: batal ? 'Tetap bekerja' : ke === 'aktif' ? 'Aktifkan' : 'Nonaktifkan' }).then(function (y) { if (y) T('karyawan.status', { id: k.id, status: ke }).then(function (h) { api.tutup(); Toast.sukses('Status diperbarui.'); kabarTukarBatal(h.tukarBatal); Router.muatUlang(); }, function (er) { Toast.galat(pesanGalat(er)); }); });
      }
    } });
}
/* kontrak yang sudah lewat ikut disebut, karena uang kompensasinya dihitung per kontrak */
function riwayatKontrakUi(k) {
  var a = k.kontrak || []; if (!a.some(function (x) { return !x.kini; })) return '';
  return '<dt>Riwayat kontrak</dt><dd>' + a.map(function (x) { return (x.ke ? 'Perpanjangan ke-' + x.ke : 'Kontrak pertama') + '<br><span class="redup kecil">' + (x.m ? tglIndo(x.m) + ' sampai ' : 'sampai ') + tglIndo(x.s) + (x.kini ? ' (berjalan)' : '') + '</span>'; }).join('<br>') + '</dd>';
}
/* hari terakhir bekerja menentukan slip gaji terakhir. Tanggal mendatang = tetap aktif sampai hari itu lewat. */
function formKeluar(k, laci) {
  var kini = hariIniTz(), ket = function (t) { return t > kini ? 'Karyawan tetap bisa absen sampai ' + tglIndo(t) + ', lalu akunnya nonaktif otomatis.' : 'Akunnya langsung nonaktif dan semua sesinya berakhir.'; }, awal = k.tanggal_keluar || kini;
  Modal.buka({ judul: k.tanggal_keluar ? 'Ubah hari terakhir ' + k.nama : 'Nonaktifkan ' + k.nama, isi: '<form id="f-kel" novalidate><div class="bidang"><label class="wajib" for="kel-tgl">Hari terakhir bekerja</label><input class="input" type="date" id="kel-tgl" name="tanggal_keluar" value="' + awal + '" max="' + tambahHari(kini, 92) + '"' + (k.tanggal_masuk ? ' min="' + k.tanggal_masuk + '"' : '') + '><div class="bantu" id="kel-ket">' + ket(awal) + '</div></div><p class="redup">Gaji terakhirnya dihitung sampai hari itu dan tetap muncul di Penggajian.' + (k.status_kerja === 'Kontrak (PKWT)' && !serverSebelum('1.5.0') ? ' Uang kompensasi kontraknya juga dihitung sampai hari itu.' : '') + '</p></form>',
    kaki: '<button class="btn btn-garis" data-tutup>Batal</button><button class="btn ' + (k.status === 'aktif' && !k.tanggal_keluar ? 'btn-bahaya' : 'btn-primer') + '" data-aksi="simpan">' + (k.tanggal_keluar ? 'Simpan' : 'Nonaktifkan') + '</button>',
    siap: function (api) { $('#kel-tgl', api.el).addEventListener('input', function () { $('#kel-ket', api.el).textContent = this.value ? ket(this.value) : ''; }); },
    aksi: { simpan: function (b, e, api) {
      var f = $('#f-kel', api.el), t = bacaForm(f).tanggal_keluar; if (!t) return tampilGalat(f, { message: 'Isi hari terakhir bekerja.', fields: { tanggal_keluar: 'Wajib diisi.' } });
      sibuk(b, T('karyawan.status', { id: k.id, status: 'nonaktif', tanggal_keluar: t })).then(function (r) { api.tutup(); laci.tutup(); Toast.sukses(r.terjadwal ? k.nama + ' tetap aktif sampai ' + tglIndo(r.tanggal_keluar) + '.' : 'Hari terakhir bekerja ' + tglIndo(r.tanggal_keluar) + '. Akun nonaktif.'); kabarTukarBatal(r.tukarBatal); Router.muatUlang(); }, function (er) { tampilGalat(f, er); });
    } } });
}
function tampilSandi(nik, nama, sandi) {
  Modal.buka({ judul: 'Sandi awal ' + nama, isi: '<p class="redup">Berikan sandi ini kepada karyawan secara langsung. Sandi <b>hanya tampil sekali</b> dan wajib diganti saat login pertama.</p>' +
    '<div class="kartu kartu-isi" style="margin-top:14px;background:var(--surface-2)"><dl class="kunci-baris"><dt>Login (NIK)</dt><dd class="num">' + esc(nik) + '</dd><dt>Sandi awal</dt><dd class="num" style="font-size:18px;letter-spacing:1px">' + esc(sandi) + '</dd></dl></div>',
    kaki: '<button class="btn btn-garis" data-aksi="salin">' + ikon('copy') + 'Salin</button><button class="btn btn-primer" data-tutup>Selesai</button>', tutupLuar: false,
    aksi: { salin: function () { salin('Login: ' + nik + '\nSandi awal: ' + sandi); } } });
}
function formKaryawan(k, ref) {
  var me = Sesi.me, x = k || { penanda: [], cakupan_cabang: [], role: 'KARYAWAN' }, peran = ref.peran.filter(function (p) { return me.role === 'SUPERADMIN' || ['MANAGER', 'KARYAWAN'].indexOf(p.id) > -1 || p.id === x.role; });
  Laci.buka({ judul: k ? 'Ubah data karyawan' : 'Tambah karyawan', isi: '<form id="f-kar" novalidate>' + catatanServer('Jenis kelamin, status kepegawaian, dan akhir kontrak belum bisa disimpan sampai server diperbarui.') + '<h2 style="margin-bottom:12px">Data pribadi</h2><div class="kisi-2"><div class="bidang"><label class="wajib">NIK</label><input class="input" name="nik" value="' + esc(x.nik || '') + '"></div><div class="bidang"><label class="wajib">Nama lengkap</label><input class="input" name="nama" value="' + esc(x.nama || '') + '"></div></div>' +
    '<div class="kisi-2"><div class="bidang"><label>Email</label><input class="input" type="email" name="email" value="' + esc(x.email || '') + '"></div><div class="bidang"><label>No. HP / WhatsApp</label><input class="input" type="tel" name="no_hp" value="' + esc(x.no_hp || '') + '" placeholder="08xxxxxxxxxx"></div></div>' +
    '<div class="kisi-2"><div class="bidang"><label>Jenis kelamin</label><select class="select" name="jenis_kelamin">' + opsiSelect([{ id: 'P', nama: 'Perempuan' }, { id: 'L', nama: 'Laki-laki' }], x.jenis_kelamin, 'Belum diisi') + '</select><div class="bantu">Menentukan cuti yang berlaku, mis. melahirkan atau mendampingi istri.</div></div></div>' +
    '<h2 style="margin:8px 0 12px">Pekerjaan</h2><div class="kisi-2"><div class="bidang"><label>Jabatan</label><input class="input" name="jabatan" value="' + esc(x.jabatan || '') + '"></div><div class="bidang"><label>Tanggal bergabung</label><input class="input" type="date" name="tanggal_masuk" value="' + esc(x.tanggal_masuk || '') + '"><div class="bantu">Dasar hak cuti tahunan setelah 12 bulan.</div></div></div>' +
    '<div class="kisi-2"><div class="bidang"><label>Status kepegawaian</label><select class="select" name="status_kerja">' + opsiSelect((ref.statusKerja || []).map(function (y) { return { id: y, nama: y }; }), x.status_kerja, 'Belum diisi') + '</select></div><div class="bidang" data-kontrak><label>Akhir kontrak</label><input class="input" type="date" name="akhir_kontrak" value="' + esc(x.akhir_kontrak || '') + '"></div></div>' +
    '<div class="kisi-2" data-pkwt><div class="bidang"><label>Perpanjangan kontrak</label><select class="select" name="perpanjangan_ke">' + opsiSelect([{ id: 0, nama: 'Kontrak pertama' }, { id: 1, nama: 'Perpanjangan ke-1' }, { id: 2, nama: 'Perpanjangan ke-2' }], x.perpanjangan_ke || 0) + '</select></div>' + (serverSebelum('1.5.0') ? '' : '<div class="bidang"><label for="kar-mulai">Kontrak ini mulai</label><input class="input" type="date" id="kar-mulai" name="mulai_kontrak" value="' + esc(x.mulai_kontrak || '') + '"><div class="bantu" id="kar-mulai-ket"></div></div>') + '</div>' + (k ? '<div class="kisi-2" id="kar-lama" hidden><div class="bidang"><label for="kar-mulai-lama">Kontrak sebelumnya mulai</label><input class="input" type="date" id="kar-mulai-lama" name="mulai_lama"><div class="bantu">Belum tercatat, padahal dipakai untuk menghitung uang kompensasi kontrak yang sudah berakhir.</div></div></div>' : '') +
    '<div class="kisi-2"><div class="bidang"><label class="wajib">Departemen</label><select class="select" name="id_departemen">' + opsiSelect(ref.departemen, x.id_departemen, 'Pilih departemen') + '</select></div><div class="bidang"><label class="wajib">Cabang / lokasi absen</label><select class="select" name="id_cabang">' + opsiSelect(ref.cabang, x.id_cabang, 'Pilih cabang') + '</select></div></div>' +
    '<div class="kisi-2"><div class="bidang"><label>Jadwal kerja</label><select class="select" name="id_jadwal">' + opsiSelect(ref.jadwal, x.id_jadwal, 'Fleksibel (tanpa jadwal)', 'id', function (j) { return j.nama + ' · ' + j.jam; }) + '</select>' + (k ? '<div class="bantu">Perubahan berlaku mulai hari ini. Untuk tanggal lain atau shift bergilir, pakai halaman Jadwal Kerja.</div>' : '') + '</div><div class="bidang"><label>Atasan langsung</label><select class="select" name="id_atasan">' + opsiSelect(ref.karyawan.filter(function (o) { return o.id !== x.id; }), x.id_atasan, 'Ikut manager departemen') + '</select></div></div>' +
    '<h2 style="margin:8px 0 12px">Akun & akses</h2><div class="kisi-2"><div class="bidang"><label class="wajib">Peran</label><select class="select" name="role">' + opsiSelect(peran, x.role) + '</select></div>' +
    '<div class="bidang"><label>Cakupan cabang (khusus HRD)</label><select class="select" name="cakupan" ' + (me.role !== 'SUPERADMIN' ? 'disabled' : '') + '>' + opsiSelect(ref.cabang, x.cakupan_cabang[0], 'Semua cabang') + '</select></div></div>' +
    '<label class="centang" style="margin-bottom:12px"><input type="checkbox" name="petugas" ' + (x.penanda.indexOf('PETUGAS_SCAN') > -1 ? 'checked' : '') + '><span><b>Petugas Pos Scan QR</b><br><span class="redup kecil">Boleh mencatat absensi karyawan lain lewat scan QR / centang manual</span></span></label>' +
    (serverSebelum('1.3.0') ? '' : '<label class="centang" style="margin-bottom:12px"><input type="checkbox" name="lapangan" ' + (x.penanda.indexOf('LAPANGAN') > -1 ? 'checked' : '') + '><span><b>Karyawan lapangan</b><br><span class="redup kecil">Boleh absen di luar area kantor, mis. sales, teknisi, atau kurir. Lokasinya tetap dicatat</span></span></label>') +
    (!k ? '<label class="centang"><input type="checkbox" name="kirimAkun"><span>Kirim info akun & sandi awal via WA/Email (bila notifikasi aktif)</span></label>' : '') + '</form>',
    kaki: '<button class="btn btn-garis" data-tutup>Batal</button><button class="btn btn-primer" data-aksi="simpan" data-sibuk="Menyimpan…">' + ikon('check') + 'Simpan</button>',
    siap: function (api) { var f = $('#f-kar', api.el), atur = function () { var v = $('[name=status_kerja]', f).value; $('[data-kontrak]', f).hidden = !v || v === 'Tetap'; $('[data-pkwt]', f).hidden = v !== 'Kontrak (PKWT)'; }; $('[name=status_kerja]', f).addEventListener('change', atur); atur();
      // memilih perpanjangan berikutnya: mulai kontrak terisi sehari setelah kontrak lama berakhir, dan kembali semula bila batal
      var mk = $('#kar-mulai', f), ke = $('[name=perpanjangan_ke]', f), lama = x.status_kerja === 'Kontrak (PKWT)' && x.akhir_kontrak ? x : null; if (!mk) return;
      var kon = x.kontrak || [], berjalan = kon.filter(function (y) { return y.kini; })[0], lalu = kon.filter(function (y) { return !y.kini; }).pop();      // m kosong = tanggal mulainya belum tercatat
      var ket = function () { var naik = lama && +ke.value > (lama.perpanjangan_ke || 0); $('#kar-mulai-ket', f).textContent = naik ? 'Isi juga akhir kontrak yang baru. Kontrak lama sampai ' + tglIndo(lama.akhir_kontrak) + ' tetap tercatat, dan uang kompensasinya muncul di Penggajian.' : +ke.value ? 'Untuk menghitung uang kompensasi. Biasanya sehari setelah kontrak sebelumnya berakhir.' : 'Untuk menghitung uang kompensasi. Kosongkan bila sama dengan tanggal bergabung.'; if (+ke.value === 2) $('#kar-mulai-ket', f).textContent += ' Ini perpanjangan terakhir yang diperbolehkan.'; var kl = $('#kar-lama', f); if (kl) kl.hidden = !(naik ? berjalan && !berjalan.m : lalu && !lalu.m); return naik; };
      ke.addEventListener('change', function () { var naik = ket(), isi = lama ? tambahHari(lama.akhir_kontrak, 1) : ''; if (naik && (!mk.value || mk.value === (lama.mulai_kontrak || ''))) mk.value = isi; else if (!naik && lama && mk.value === isi) mk.value = lama.mulai_kontrak || ''; }); ket(); },
    aksi: { simpan: function (b, e, api) {
      var f = $('#f-kar', api.el), d = bacaForm(f), g = {};
      if (!d.nik) g.nik = 'Wajib diisi.'; if (!d.nama) g.nama = 'Wajib diisi.'; if (!d.id_departemen) g.id_departemen = 'Wajib dipilih.'; if (!d.id_cabang) g.id_cabang = 'Wajib dipilih.';
      if (Object.keys(g).length) return tampilGalat(f, { message: 'Lengkapi isian yang ditandai.', fields: g });
      d.penanda = [d.petugas && 'PETUGAS_SCAN', (d.lapangan === undefined ? x.penanda.indexOf('LAPANGAN') > -1 : d.lapangan) && 'LAPANGAN'].filter(Boolean); d.cakupan_cabang = d.cakupan ? [d.cakupan] : []; if (k) d.id = k.id;
      sibuk(b, T('karyawan.simpan', d)).then(function (r) { api.tutup(); Toast.sukses(k ? 'Data karyawan diperbarui.' : 'Karyawan ditambahkan.'); Router.muatUlang(); if (r.peringatan) Toast.peringatan(r.peringatan); if (r.sandi_awal) tampilSandi(d.nik, d.nama, r.sandi_awal); }, function (er) { tampilGalat(f, er); });
    } } });
}

/* ---------- Impor CSV & cetak QR ---------- */
function uraiCsv(teks) {
  var baris = [], sel = '', kutip = false, row = [], pemisah = (teks.split('\n')[0].match(/;/g) || []).length > (teks.split('\n')[0].match(/,/g) || []).length ? ';' : ',';
  for (var i = 0; i < teks.length; i++) {
    var c = teks[i];
    if (kutip) { if (c === '"' && teks[i + 1] === '"') { sel += '"'; i++; } else if (c === '"') kutip = false; else sel += c; }
    else if (c === '"') kutip = true; else if (c === pemisah) { row.push(sel); sel = ''; } else if (c === '\n' || c === '\r') { if (c === '\r' && teks[i + 1] === '\n') i++; row.push(sel); sel = ''; if (row.join('').trim()) baris.push(row); row = []; } else sel += c;
  }
  row.push(sel); if (row.join('').trim()) baris.push(row);
  if (!baris.length) return [];
  var h = baris[0].map(function (x) { return x.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, ''); });
  var alias = { nip: 'nik', nama_lengkap: 'nama', hp: 'no_hp', no_wa: 'no_hp', whatsapp: 'no_hp', divisi: 'departemen', bagian: 'departemen', lokasi: 'cabang', shift: 'jadwal', peran: 'role', tgl_masuk: 'tanggal_masuk', gender: 'jenis_kelamin', l_p: 'jenis_kelamin', status_kepegawaian: 'status_kerja', status_karyawan: 'status_kerja', tanggal_akhir_kontrak: 'akhir_kontrak', kontrak_berakhir: 'akhir_kontrak', perpanjangan: 'perpanjangan_ke', awal_kontrak: 'mulai_kontrak', tanggal_mulai_kontrak: 'mulai_kontrak', kontrak_mulai: 'mulai_kontrak' };
  h = h.map(function (x) { return alias[x] || x; });
  return baris.slice(1).map(function (r) { var o = {}; h.forEach(function (k, i) { o[k] = (r[i] || '').trim(); }); return o; });
}
/* Tanggal dari Excel Indonesia (31/12/2025, 31-12-2025) menjadi 2025-12-31. Bila ada baris yang angka keduanya lebih dari 12, berkasnya memakai urutan bulan/tanggal. */
function rapikanTanggal(rows, kolom) {
  var pola = /^(\d{1,2})[\/\-. ](\d{1,2})[\/\-. ](\d{4})$/, salah = [], dua = function (n) { return ('0' + n).slice(-2); };
  kolom.forEach(function (k) {
    var bulanDulu = rows.some(function (r) { var m = pola.exec(r[k] || ''); return m && +m[2] > 12 && +m[1] <= 12; });
    rows.forEach(function (r, i) {
      var v = r[k]; if (!v) return; var m = pola.exec(v), y = /^(\d{4})[\/\-. ](\d{1,2})[\/\-. ](\d{1,2})$/.exec(v), t = '';
      if (m) t = m[3] + '-' + dua(bulanDulu ? m[1] : m[2]) + '-' + dua(bulanDulu ? m[2] : m[1]); else if (y) t = y[1] + '-' + dua(y[2]) + '-' + dua(y[3]);
      if (t && !isNaN(Date.parse(t + 'T12:00:00Z')) && new Date(t + 'T12:00:00Z').toISOString().slice(0, 10) === t) r[k] = t; else { salah.push('Baris ' + (i + 2) + ': ' + k + ' "' + v + '" tidak terbaca. Tulis seperti 2025-01-06.'); r[k] = ''; }
    });
  });
  return salah;
}
/* Dikirim bertahap: membuat sandi tiap karyawan butuh waktu di server, jadi ratusan baris sekaligus bisa melewati batas waktu dan daftar
   sandi awalnya hilang. Nomor permintaan tiap tahap diingat, sehingga tahap yang jawabannya hilang di jalan mengembalikan hasil yang sama. */
var IMPOR_SEKALI = 15;
function imporBertahap(rows, reqId, maju) {
  var h = { tambah: 0, ubah: 0, lewati: 0, galat: [], akun: [] }, ada = {}, kirim = [];
  rows.forEach(function (r, i) {
    var n = String(r.nik || '').trim().toLowerCase();
    if (n && ada[n]) { h.lewati++; h.galat.push('Baris ' + (i + 2) + ': NIK ' + r.nik + ' ganda di berkas.'); return; } ada[n] = 1; kirim.push({ r: r, no: i + 2 });
  });
  var tahap = function (n) {
    if (n >= kirim.length) return Promise.resolve(h); var bag = kirim.slice(n, n + IMPOR_SEKALI); maju(n, kirim.length);
    return T('karyawan.impor', { rows: bag.map(function (x) { return x.r; }), dryRun: false }, { tanpaSegar: true, reqId: reqId[n] = reqId[n] || uid(14) }).then(function (x) {
      ['tambah', 'ubah', 'lewati'].forEach(function (k) { h[k] += x[k]; }); h.akun = h.akun.concat(x.akun);
      h.galat = h.galat.concat(x.galat.map(function (g) { return g.replace(/^Baris (\d+)/, function (m, b) { return 'Baris ' + bag[b - 2].no; }); }));
      return tahap(n + IMPOR_SEKALI);
    }, function (e) { h.putus = e; h.sampai = n; return h; });
  };
  return tahap(0);
}
function imporKaryawan() {
  var rows = [], salahTgl = [], reqId = {}, jalanKini = false, jaga = function (e) { e.preventDefault(); e.returnValue = ''; };
  Modal.buka({ judul: 'Impor karyawan dari CSV', lebar: 'lebar', tutupLuar: false, isi: '<p class="redup">Kolom: <code>nik, nama, email, no_hp, jabatan, departemen, cabang, jadwal, role, tanggal_masuk, jenis_kelamin, status_kerja, akhir_kontrak, perpanjangan_ke, mulai_kontrak</code>. Departemen/cabang/jadwal ditulis sesuai nama di aplikasi. Jenis kelamin: L atau P. Status kerja: Tetap, Kontrak (PKWT), Percobaan, Harian lepas, atau Magang. NIK yang sudah ada akan diperbarui (peran & sandi tidak ditimpa).</p>' +
    '<div class="grup-btn" style="margin:12px 0"><button class="btn btn-garis btn-kecil" data-aksi="templat">' + ikon('download') + 'Unduh templat CSV</button></div>' +
    '<label class="dropzone" style="display:block">' + ikon('upload', 'ik-b') + '<div id="imp-nama">Pilih atau seret berkas CSV ke sini</div><input type="file" accept=".csv,text/csv" hidden></label><div id="imp-hasil" style="margin-top:14px" aria-live="polite"></div>',
    kaki: '<button class="btn btn-garis" data-tutup>Tutup</button><button class="btn btn-garis" data-aksi="pindai" disabled>' + ikon('search') + 'Pindai (uji coba)</button><button class="btn btn-primer" data-aksi="jalankan" disabled>' + ikon('upload') + 'Impor sekarang</button>',
    aksi: {
      templat: function () { unduhBlob(new Blob(['\ufeffnik,nama,email,no_hp,jabatan,departemen,cabang,jadwal,role,tanggal_masuk,jenis_kelamin,status_kerja,akhir_kontrak,perpanjangan_ke,mulai_kontrak\n20250001,Contoh Nama,contoh@perusahaan.co.id,081234567890,Staf,Operasional,Kantor Pusat,Reguler,KARYAWAN,2025-01-06,P,Kontrak (PKWT),2027-01-05,1,2026-01-06\n'], { type: 'text/csv' }), 'templat-karyawan.csv'); },
      pindai: function (b, e, api) { pindai(b, api); }, jalankan: function (b, e, api) { jalankan(b, api); }
    }, siap: function (api) {
      var baca = function (f) { if (!f || jalanKini) return; var r = new FileReader(); r.onload = function () { rows = uraiCsv(r.result); salahTgl = rapikanTanggal(rows, ['tanggal_masuk', 'akhir_kontrak', 'mulai_kontrak']); reqId = {}; $('#imp-nama', api.el).textContent = f.name + ' · ' + rows.length + ' baris'; $('#imp-hasil', api.el).innerHTML = ''; $('[data-aksi=pindai]', api.el).disabled = !rows.length; $('[data-aksi=jalankan]', api.el).disabled = true; }; r.readAsText(f); };
      $('input[type=file]', api.el).onchange = function () { baca(this.files[0]); };
      var seret = $('.dropzone', api.el); seret.ondragover = function (e) { e.preventDefault(); }; seret.ondrop = function (e) { e.preventDefault(); baca(e.dataTransfer.files[0]); };
    } });
  var angkaHasil = function (h) { return '<div class="kisi k3" style="grid-template-columns:repeat(3,minmax(0,1fr));gap:8px">' + [['Tambah', h.tambah], ['Perbarui', h.ubah], ['Lewati', h.lewati]].map(function (x) { return '<div class="kartu kpi"><div class="atas">' + x[0] + '</div><div class="nilai">' + x[1] + '</div></div>'; }).join('') + '</div>'; };
  var kotak = function (baris) { return baris.length ? '<div class="peringatan-kotak" style="margin:12px 0 0;display:block">' + baris.slice(0, 50).map(esc).join('<br>') + (baris.length > 50 ? '<br>dan ' + (baris.length - 50) + ' lainnya' : '') + '</div>' : ''; };
  // yang tidak menggagalkan impor, tetapi membuat karyawan tidak bisa absen atau tidak pernah dihitung
  function perhatian() {
    var tanpa = function (k) { return rows.filter(function (r) { return r.nik && r.nama && !r[k]; }).length; }, c = tanpa('cabang'), j = tanpa('jadwal');
    return salahTgl.concat(c ? [c + ' karyawan tanpa cabang. Karyawan baru tidak bisa absen sampai cabangnya diisi.'] : [], j ? [j + ' karyawan tanpa jadwal. Karyawan baru dianggap fleksibel: tidak pernah dihitung terlambat atau alpa.'] : []);
  }
  // di HP hasilnya ada di bawah layar
  function keHasil(el) { el.scrollIntoView({ block: 'start' }); }
  function pindai(b, api) {
    sibuk(b, T('karyawan.impor', { rows: rows, dryRun: true }, { tanpaSegar: true })).then(function (h) {
      $('#imp-hasil', api.el).innerHTML = angkaHasil(h) + kotak(h.galat.concat(perhatian())) + '<p class="redup kecil" style="margin-top:10px">Ini hasil uji coba. Belum ada yang disimpan.</p>';
      keHasil($('#imp-hasil', api.el));
      $('[data-aksi=jalankan]', api.el).disabled = !(h.tambah || h.ubah);
    }, function (er) { Toast.galat(pesanGalat(er)); });
  }
  function jalankan(b, api) {
    var wadah = $('#imp-hasil', api.el), tutup = $$('[data-tutup]', api.el), lain = $('[data-aksi=pindai]', api.el), kunci = function (ya) { jalanKini = ya; tutup.concat(lain, $('input[type=file]', api.el)).forEach(function (x) { x.disabled = ya; }); window[ya ? 'addEventListener' : 'removeEventListener']('beforeunload', jaga); };
    kunci(true); wadah.innerHTML = ''; keHasil(wadah);
    sibuk(b, imporBertahap(rows, reqId, function (n, semua) { wadah.innerHTML = '<p class="redup kecil" style="margin-bottom:8px">Mengimpor ' + n + ' dari ' + semua + ' karyawan. Jangan tutup halaman ini.</p><div class="meter"><i style="width:' + Math.round(n / semua * 100) + '%;background:var(--sukses)"></i></div>'; })).then(function (h) {
      kunci(false); Data.setelahTulis(); b.disabled = !h.putus;
      var unduh = function () { Ekspor.csv({ judul: 'Sandi awal karyawan baru', kolom: [['nik', 'NIK'], ['nama', 'Nama'], ['sandi_awal', 'Sandi awal']], baris: h.akun }); };
      var isi = (h.putus ? '<div class="peringatan-kotak" style="margin:0 0 12px">' + ikon('alert-triangle') + '<div><b>Impor terhenti.</b> ' + esc(pesanGalat(h.putus)) + ' Tekan "Impor sekarang" untuk melanjutkan. Yang sudah masuk tidak akan dobel.</div></div>' : '') +
        (h.akun.length ? '<div class="info-kotak" style="margin-bottom:12px">' + ikon('key-round') + '<div><b>Unduh sandi awal sekarang.</b> Daftar ini hanya tampil sekali. Bagikan ke masing-masing karyawan; mereka diminta menggantinya saat masuk pertama.<div class="grup-btn" style="margin-top:10px"><button class="btn btn-kecil btn-primer" id="unduh-akun">' + ikon('download') + 'Unduh sandi awal (' + h.akun.length + ')</button></div></div></div>' : h.putus ? '' : '<div class="info-kotak" style="margin-bottom:12px">' + ikon('check') + '<div>Impor selesai.</div></div>') + angkaHasil(h) + kotak(h.galat);
      // jendelanya bisa tertutup oleh tombol Esc: hasilnya tetap harus sampai, karena sandi awal tidak bisa ditampilkan lagi
      if (api.ditutup) Modal.buka({ judul: 'Hasil impor karyawan', lebar: 'lebar', isi: isi, kaki: '<button class="btn btn-garis" data-tutup>Tutup</button>', siap: function (m) { var u = $('#unduh-akun', m.el); if (u) u.onclick = unduh; } });
      else { wadah.innerHTML = isi; keHasil(wadah); var u = $('#unduh-akun', wadah); if (u) u.onclick = unduh; }
      Router.muatUlang();
    });
  }
}
function cetakQr(daftar) {
  if (!daftar.length) return Toast.peringatan('Tidak ada karyawan untuk dicetak.');
  muatSkrip('vendor/qrcode-generator.js').then(function () {
    var w = window.open('', '_blank'); if (!w) return Toast.galat('Izinkan pop-up untuk mencetak kartu QR.');
    var pt = esc(Sesi.boot.setting.NAMA_PERUSAHAAN || '');
    w.document.write('<!doctype html><html><head><meta charset="utf-8"><title>Kartu QR Absensi</title><style>body{font-family:Arial,sans-serif;margin:12mm}.g{display:grid;grid-template-columns:repeat(3,1fr);gap:6mm}.k{border:1px solid #CBD3DD;border-radius:4mm;padding:4mm;text-align:center;break-inside:avoid}.k h4{margin:2mm 0 1mm;font-size:11pt}.k small{color:#5B6676}.atas{background:#0F2A4A;color:#fff;margin:-4mm -4mm 3mm;padding:2mm;border-radius:4mm 4mm 0 0;font-size:8pt;letter-spacing:.5px}img{width:38mm;height:38mm;image-rendering:pixelated}</style></head><body><div class="g">' +
      daftar.filter(function (k) { return k.token_qr; }).map(function (k) { var q = qrcode(0, 'M'); q.addData('SA:' + k.token_qr); q.make(); return '<div class="k"><div class="atas">' + pt + ' · KARTU ABSENSI</div>' + q.createImgTag(5, 0) + '<h4>' + esc(k.nama) + '</h4><small>' + esc(k.nik) + ' · ' + esc(k.departemen || '') + '</small></div>'; }).join('') +
      '</div><script>window.onload=function(){window.print()}<\/script></body></html>');
    w.document.close();
  });
}

/* ============================================================
   ORGANISASI: departemen, cabang (peta + radius), hari libur
   ============================================================ */
Router.daftar('organisasi', {
  judul: 'Departemen & Cabang', kerangka: 'tabel',
  muat: function () { return [['org.list', {}]]; },
  render: function (ctx) {
    var st = ctx.st; st.tab = st.tab || 'cabang'; var boleh = Sesi.bolehUbah('organisasi', ['SUPERADMIN']);
    return ctx.data().then(function (h) {
      if (ctx.basi()) return;
      var d = h[0], isi = '';
      if (st.tab === 'cabang') isi = '<div class="kisi k3">' + d.cabang.map(function (c) { return '<section class="kartu"><div class="peta kecil" data-peta="' + c.id + '" style="border-radius:14px 14px 0 0;height:160px"></div><div class="kartu-isi"><div class="baris-antara"><h2>' + esc(c.nama) + '</h2><span class="lencana l-info">' + c.jumlah + ' orang</span></div>' +
        '<p class="redup kecil" style="margin:4px 0 10px">' + esc(c.alamat || '-') + '</p><div class="baris baris-wrap kecil"><span class="lencana l-netral">' + ikon('circle-dot') + 'Radius ' + c.radius + ' m</span><span class="lencana l-netral">' + zonaSingkat(c.zona) + '</span><span class="redup-2 num">' + c.lat.toFixed(5) + ', ' + c.lng.toFixed(5) + '</span></div>' + umkCabangUi(c) +
        (boleh ? '<div class="grup-btn" style="margin-top:12px"><button class="btn btn-kecil btn-garis" data-aksi="ubah-cabang" data-id="' + c.id + '">' + ikon('pencil') + 'Ubah cabang</button><button class="btn btn-kecil btn-hantu" data-aksi="hapus-cabang" data-id="' + c.id + '" aria-label="Hapus cabang ' + esc(c.nama) + '">' + ikon('trash-2') + '</button></div>' : '') + '</div></section>'; }).join('') +
        (boleh ? '<button class="kartu kartu-klik kartu-tambah" data-aksi="ubah-cabang">' + ikon('plus') + '<b>Tambah cabang</b></button>' : '') + '</div>';
      ctx.el.innerHTML = '<div class="kepala-hal sejajar"><div><h1>Departemen & Cabang</h1><p>' + { cabang: 'Lokasi kantor dan radius GPS untuk absen', departemen: 'Manager menyetujui pengajuan tahap 1', libur: 'Hari yang tidak dihitung alpa' }[st.tab] + '</p></div>' +
        (boleh && st.tab !== 'cabang' ? '<button class="btn btn-primer" data-aksi="tambah" aria-label="Tambah ' + (st.tab === 'departemen' ? 'departemen' : 'hari libur') + '">' + ikon('plus') + '<span>Tambah<span class="lbr"> ' + (st.tab === 'departemen' ? 'departemen' : 'hari libur') + '</span></span></button>' : '') + '</div>' +
        '<div class="tab-garis">' + [['cabang', 'Cabang<span class="lbr"> & lokasi</span>', 'map-pin'], ['departemen', 'Departemen', 'building-2'], ['libur', 'Hari libur', 'calendar-x']].map(function (t) { return '<button data-aksi="tab" data-v="' + t[0] + '" class="' + (st.tab === t[0] ? 'aktif' : '') + '">' + ikon(t[2], 'ik-k') + '<span>' + t[1] + '</span></button>'; }).join('') + '</div><div id="w-org">' + isi + '</div>';
      if (st.tab === 'departemen') { var tb = Tabel({ data: d.departemen, cari: function (x) { return x.nama; }, klik: boleh ? function (x) { formDept(x, d); } : null, ringkas: function (x) { return ringkasHp({ judul: esc(x.nama), kanan: x.jumlah + ' orang', baris: ['Manager: ' + esc(x.manager || 'belum ditentukan')] }); }, kolom: [{ k: 'nama', label: 'Departemen', render: function (x) { return '<b>' + esc(x.nama) + '</b>'; } }, { k: 'manager', label: 'Manager (penyetuju tahap 1)' }, { k: 'jumlah', label: 'Karyawan aktif', angka: true }] }); var kw = document.createElement('div'); kw.className = 'kartu'; kw.appendChild(tb.el); $('#w-org', ctx.el).appendChild(kw); }
      if (st.tab === 'libur') { var tl = Tabel({ data: d.libur, klik: boleh ? function (x) { formLibur(x); } : null, urutAwal: { k: 'tanggal', a: 1 }, ringkas: function (x) { return ringkasHp({ judul: esc(x.keterangan || '-'), kanan: x.jenis === 'cuti_bersama' ? '<span class="lencana l-info">Cuti bersama</span>' : '', baris: [hariIndo(x.tanggal) + ', ' + tglIndo(x.tanggal, true)] }); }, kolom: [{ k: 'tanggal', label: 'Tanggal', render: function (x) { return '<b>' + hariIndo(x.tanggal) + ', ' + tglIndo(x.tanggal, true) + '</b>'; } }, { k: 'keterangan', label: 'Keterangan' }, { k: 'jenis', label: 'Jenis', render: function (x) { return x.jenis === 'cuti_bersama' ? '<span class="lencana l-info">Cuti bersama</span>' : '<span class="lencana l-netral">Libur resmi</span>'; } }], kosong: kosong('calendar-x', 'Belum ada hari libur', 'Tambahkan libur nasional dan cuti bersama agar tidak dihitung alpa.') }); var kl = document.createElement('div'); kl.className = 'kartu'; kl.appendChild(tl.el); $('#w-org', ctx.el).appendChild(kl); }
      if (st.tab === 'cabang') ctx.nanti(function () { Peta.siap().then(function () { d.cabang.forEach(function (c) { var el = $('[data-peta="' + c.id + '"]'); if (!el) return; var m = Peta.buat(el, c.lat, c.lng, 16); m.dragging.disable(); m.scrollWheelZoom.disable(); Peta.kantor(m, c); }); }).catch(function () { }); });
      ctx.aksi({
        tab: function (b) { st.tab = b.dataset.v; Router.tampilkan({ diam: true }); },
        tambah: function () { if (st.tab === 'departemen') formDept(null, d); else formLibur(null); },
        'ubah-cabang': function (b) { formCabang(d.cabang.filter(function (c) { return c.id === b.dataset.id; })[0]); },
        'hapus-cabang': function (b) { konfirmasi('Hapus cabang?', 'Cabang tanpa karyawan aktif akan dihapus.', { bahaya: true, label: 'Hapus' }).then(function (y) { if (y) T('cabang.hapus', { id: b.dataset.id }).then(function () { Toast.sukses('Cabang dihapus.'); Router.muatUlang(); }, function (e) { Toast.galat(pesanGalat(e)); }); }); }
      });
    });
  }
});
function formDept(x, d) {
  x = x || {};
  Modal.buka({ judul: x.id ? 'Ubah departemen' : 'Tambah departemen', isi: '<form id="f-dept"><div class="bidang"><label class="wajib">Nama departemen</label><input class="input" name="nama" value="' + esc(x.nama || '') + '"></div><div class="bidang"><label>Manager</label><select class="select" name="id_manager">' + opsiSelect(d.karyawan, x.id_manager, 'Tidak ada') + '</select><div class="bantu">Manager menyetujui pengajuan anggota departemen (tahap 1).</div></div></form>',
    kaki: (x.id ? '<button class="btn btn-hantu" data-aksi="hapus" style="margin-right:auto">' + ikon('trash-2') + 'Hapus</button>' : '') + '<button class="btn btn-garis" data-tutup>Batal</button><button class="btn btn-primer" data-aksi="simpan">Simpan</button>',
    aksi: { simpan: function (b, e, api) { var f = $('#f-dept', api.el), v = bacaForm(f); v.id = x.id; sibuk(b, T('dept.simpan', v)).then(function () { api.tutup(); Toast.sukses('Departemen disimpan.'); Router.muatUlang(); }, function (er) { tampilGalat(f, er); }); },
      hapus: function (b, e, api) { T('dept.hapus', { id: x.id }).then(function () { api.tutup(); Toast.sukses('Departemen dihapus.'); Router.muatUlang(); }, function (er) { Toast.galat(pesanGalat(er)); }); } } });
}
function formLibur(x) {
  x = x || {};
  Modal.buka({ judul: x.id ? 'Ubah hari libur' : 'Tambah hari libur', isi: '<form id="f-lib"><div class="bidang"><label class="wajib">Tanggal</label><input class="input" type="date" name="tanggal" value="' + esc(x.tanggal || '') + '"></div><div class="bidang"><label>Keterangan</label><input class="input" name="keterangan" value="' + esc(x.keterangan || '') + '" placeholder="mis. Hari Raya Idul Fitri"></div><div class="bidang"><label class="wajib">Jenis</label><select class="select" name="jenis">' + opsiSelect([{ id: 'libur', nama: 'Libur resmi (libur nasional)' }, { id: 'cuti_bersama', nama: 'Cuti bersama' }], x.jenis || 'libur') + '</select><div class="bantu">Keduanya tidak dihitung alpa. Cuti bersama tidak memotong cuti tahunan (UU 27/2026 Pasal 118 ayat 6) dan bersifat pilihan bagi perusahaan swasta: tambahkan hanya bila kantor ikut libur.</div></div></form>',
    kaki: (x.id ? '<button class="btn btn-hantu" data-aksi="hapus" style="margin-right:auto">' + ikon('trash-2') + 'Hapus</button>' : '') + '<button class="btn btn-garis" data-tutup>Batal</button><button class="btn btn-primer" data-aksi="simpan">Simpan</button>',
    aksi: { simpan: function (b, e, api) { var f = $('#f-lib', api.el), v = bacaForm(f); v.id = x.id; sibuk(b, T('libur.simpan', v)).then(function () { api.tutup(); Toast.sukses('Hari libur disimpan.'); Router.muatUlang(); }, function (er) { tampilGalat(f, er); }); },
      hapus: function (b, e, api) { T('libur.hapus', { id: x.id }).then(function () { api.tutup(); Router.muatUlang(); }, function (er) { Toast.galat(pesanGalat(er)); }); } } });
}
/* upah minimum berlaku per tahun: tahun ini, dan tahun depan mulai November karena angkanya sudah diumumkan */
function tahunUmk() { var t = hariIniTz(), th = +t.slice(0, 4); return t.slice(5, 7) >= '11' ? [th, th + 1] : [th]; }
function umkCabangUi(c) {
  if (!c.upah_minimum) return ''; var th = tahunUmk()[0], j = c.upah_minimum[th];
  return '<p class="kecil" style="margin:10px 0 0">Upah minimum ' + th + ': ' + (j ? '<b class="num utuh">' + rp(j) + '</b>' : '<span class="redup">belum diisi</span>') + '</p>';
}
function formCabang(c) {
  c = c || { lat: -6.175392, lng: 106.827153, radius: 100, zona: 'Asia/Jakarta' };
  var peta, lingkar, penanda;
  Laci.buka({ judul: c.id ? 'Ubah cabang ' + c.nama : 'Tambah cabang', lebar: 'lebar', isi: '<form id="f-cab"><div class="kisi-2"><div class="bidang"><label class="wajib">Nama cabang</label><input class="input" name="nama" value="' + esc(c.nama || '') + '"></div><div class="bidang"><label>Zona waktu</label><select class="select" name="zona">' + opsiSelect([{ id: 'Asia/Jakarta', nama: 'WIB (Asia/Jakarta)' }, { id: 'Asia/Makassar', nama: 'WITA (Asia/Makassar)' }, { id: 'Asia/Jayapura', nama: 'WIT (Asia/Jayapura)' }], c.zona) + '</select></div></div>' +
    '<div class="bidang"><label>Alamat</label><input class="input" name="alamat" value="' + esc(c.alamat || '') + '"></div><div class="info-kotak" style="margin-bottom:12px">' + ikon('mouse-pointer-click') + '<span>Klik peta atau geser penanda ke titik pusat kantor. Gunakan tombol "Lokasi saya" bila Anda sedang berada di kantor.</span></div>' +
    '<div class="peta" id="peta-cab" style="height:320px"></div><div class="kisi-3" style="margin-top:14px"><div class="bidang"><label class="wajib">Latitude</label><input class="input num" name="lat" value="' + c.lat + '"></div><div class="bidang"><label class="wajib">Longitude</label><input class="input num" name="lng" value="' + c.lng + '"></div>' +
    '<div class="bidang"><label class="wajib">Radius: <b id="rad-l">' + c.radius + '</b> m</label><input type="range" name="radius" min="20" max="1000" step="10" value="' + c.radius + '" style="width:100%;accent-color:var(--primer)"></div></div>' +
    (serverSebelum('1.5.0') ? '' : '<h2 style="margin:8px 0 4px">Upah minimum</h2><p class="bantu" style="margin:0 0 12px">UMK kota atau kabupaten cabang ini, atau UMP bila UMK tidak ada. Dipakai untuk menandai gaji yang terlalu rendah dan sebagai batas terendah iuran BPJS Kesehatan. Boleh kosong untuk usaha mikro dan kecil.</p><div class="kisi-2">' + tahunUmk().map(function (th) { return '<div class="bidang"><label for="rp-um_' + th + '">Tahun ' + th + '</label>' + isianRp('um_' + th, (c.upah_minimum || {})[th] || '') + '</div>'; }).join('') + '</div>') + '</form>',
    kaki: '<button class="btn btn-garis" data-aksi="lokasi">' + ikon('locate-fixed') + 'Lokasi saya</button><button class="btn btn-garis" data-tutup>Batal</button><button class="btn btn-primer" data-aksi="simpan">' + ikon('check') + 'Simpan</button>',
    siap: function (api) {
      var f = $('#f-cab', api.el), set = function (lat, lng) { $('[name=lat]', f).value = lat.toFixed(6); $('[name=lng]', f).value = lng.toFixed(6); if (penanda) { penanda.setLatLng([lat, lng]); lingkar.setLatLng([lat, lng]); } };
      Peta.siap().then(function () {
        peta = Peta.buat($('#peta-cab', api.el), c.lat, c.lng, 17);
        penanda = L.marker([c.lat, c.lng], { draggable: true }).addTo(peta); lingkar = L.circle([c.lat, c.lng], { radius: c.radius, color: '#1F4E8C', fillOpacity: .1 }).addTo(peta);
        penanda.on('dragend', function () { var p = penanda.getLatLng(); set(p.lat, p.lng); });
        peta.on('click', function (e) { set(e.latlng.lat, e.latlng.lng); });
      });
      f.addEventListener('input', function (e) { if (e.target.name === 'radius') { $('#rad-l', api.el).textContent = e.target.value; if (lingkar) lingkar.setRadius(+e.target.value); } if ((e.target.name === 'lat' || e.target.name === 'lng') && penanda) { var la = +$('[name=lat]', f).value, ln = +$('[name=lng]', f).value; if (isFinite(la) && isFinite(ln)) { penanda.setLatLng([la, ln]); lingkar.setLatLng([la, ln]); peta.panTo([la, ln]); } } });
    },
    aksi: {
      lokasi: function (b, e, api) { if (!navigator.geolocation) return; sibuk(b, new Promise(function (ok, no) { navigator.geolocation.getCurrentPosition(ok, no, { enableHighAccuracy: true, timeout: 15000 }); })).then(function (p) { var f = $('#f-cab', api.el); $('[name=lat]', f).value = p.coords.latitude.toFixed(6); $('[name=lng]', f).value = p.coords.longitude.toFixed(6); f.dispatchEvent(new Event('input')); if (penanda) { penanda.setLatLng([p.coords.latitude, p.coords.longitude]); lingkar.setLatLng([p.coords.latitude, p.coords.longitude]); peta.setView([p.coords.latitude, p.coords.longitude], 18); } Toast.info('Akurasi lokasi ±' + Math.round(p.coords.accuracy) + ' m.'); }, function () { Toast.galat('Lokasi tidak dapat dibaca.'); }); },
      simpan: function (b, e, api) { var f = $('#f-cab', api.el), v = bacaForm(f); v.id = c.id; if (!serverSebelum('1.5.0')) { v.upah_minimum = {}; tahunUmk().forEach(function (th) { v.upah_minimum[th] = nilaiRp(v['um_' + th]); delete v['um_' + th]; }); } sibuk(b, T('cabang.simpan', v)).then(function () { api.tutup(); Toast.sukses('Cabang disimpan.'); Router.muatUlang(); }, function (er) { tampilGalat(f, er); }); }
    } });
}

/* ============================================================
   JADWAL KERJA
   ============================================================ */
Router.daftar('jadwal-kerja', {
  judul: 'Jadwal Kerja', kerangka: 'tabel',
  muat: function () { return [['jadwal.list', {}]]; },
  render: function (ctx) {
    var boleh = Sesi.bolehUbah('jadwal', ['SUPERADMIN', 'HRD']), HR = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
    return ctx.data().then(function (h) {
      if (ctx.basi()) return;
      var d = h[0], petaJ = {}; d.jadwal.forEach(function (j) { petaJ[j.id] = j; });
      ctx.el.innerHTML = '<div class="kepala-hal sejajar"><div><h1>Jadwal Kerja</h1><p>Shift<span class="lbr">, toleransi keterlambatan,</span> dan jadwal tiap karyawan<span class="lbr"> menurut tanggal berlakunya</span></p></div>' + (boleh ? '<button class="btn btn-primer" data-aksi="tambah">' + ikon('plus') + 'Tambah shift</button>' : '') + '</div>' +
        '<div class="kisi k4 kisi-shift" style="margin-bottom:16px">' + d.jadwal.map(function (j) { return '<section class="kartu kartu-isi" style="border-top:4px solid ' + j.warna + '"><div class="baris-antara"><h2>' + esc(j.nama) + '</h2><span class="lencana l-netral">' + j.jumlah + ' orang</span></div>' +
          '<div class="num" style="font-size:24px;font-weight:700;margin:6px 0">' + j.jam_masuk + ' – ' + j.jam_pulang + '</div><div class="redup kecil">Toleransi ' + j.toleransi + ' menit' + (d.istirahat ? '<br>' + (j.istirahat === 0 ? 'Istirahat tidak dicatat' : 'Istirahat ' + (j.istirahat || d.istirahat) + ' menit') : '') + '</div><div class="hari-pilih hari-mini">' + HR.map(function (x, i) { return '<label><input type="checkbox" disabled ' + (j.hari_kerja.indexOf(i + 1) > -1 ? 'checked' : '') + '><span>' + x + '</span></label>'; }).join('') + '</div>' + (boleh ? '<button class="btn btn-kecil btn-garis" style="margin-top:12px" data-aksi="ubah" data-id="' + j.id + '" aria-label="Ubah shift ' + esc(j.nama) + '">' + ikon('pencil') + 'Ubah shift</button>' : '') + '</section>'; }).join('') + '</div>' +
        '<div class="kartu"><div class="kartu-kepala"><h2>Penetapan jadwal karyawan</h2>' + (d.tanpa ? '<span class="lencana l-telat">' + d.tanpa + ' tanpa jadwal</span>' : '') + '</div><div id="w-jad"></div></div>';
      var alat = boleh ? '<span id="tetapkan" class="aksi-massal" hidden><button class="btn btn-kecil btn-primer" data-aksi="tetapkan">' + ikon('calendar-clock') + 'Tetapkan jadwal terpilih</button></span>' : '';
      var tb = Tabel({ data: d.karyawan, st: ctx.st, alat: alat, pilih: boleh, cari: function (k) { return k.nama + ' ' + k.nik + ' ' + k.departemen; }, saatPilih: function (p) { var t = $('#tetapkan', ctx.el); if (t) t.hidden = !p.length; }, klik: serverLama() ? null : function (k) { riwayatJadwal(k, boleh, d.jadwal); },
        ringkas: function (k) {
          var j = petaJ[k.id_jadwal];
          return ringkasHp({ orang: k.nama, judul: esc(k.nama), baris: [esc(k.nik) + ' · ' + esc(k.departemen || '-'), j ? '<span class="titik" style="background:' + j.warna + '" aria-hidden="true"></span> ' + esc(j.nama) + ' · <span class="utuh">' + j.jam_masuk + '–' + j.jam_pulang + '</span>' : 'Fleksibel',
            k.rotasi.length ? 'Bergilir: ' + k.rotasi.map(esc).join(' → ') : '', k.rencana ? '<span class="lencana l-info">' + ikon('calendar-clock') + k.rencana + ' rencana perubahan</span>' : ''] });
        },
        kolom: [{ k: 'nama', label: 'Karyawan', render: function (k) { return selOrang(k.nama, k.nik); } }, { k: 'departemen', label: 'Departemen' }, { k: 'id_jadwal', label: 'Jadwal minggu ini', render: function (k) { var j = petaJ[k.id_jadwal]; return (j ? '<span class="lencana l-netral"><span class="titik" style="background:' + j.warna + '" aria-hidden="true"></span>' + esc(j.nama) + ' · ' + j.jam_masuk + '–' + j.jam_pulang + '</span>' : '<span class="lencana l-netral">Fleksibel</span>') + (k.rotasi.length ? '<div class="redup-2 kecil">Bergilir: ' + k.rotasi.map(esc).join(' → ') + '</div>' : ''); } },
          { k: 'rencana', label: 'Rencana', render: function (k) { return k.rencana ? '<span class="lencana l-info">' + ikon('calendar-clock') + k.rencana + ' perubahan</span>' : '<span class="redup-2">-</span>'; } }] });
      $('#w-jad', ctx.el).appendChild(tb.el);
      ctx.aksi({ tambah: function () { formJadwal(null, d.istirahat); }, ubah: function (el) { if (boleh) formJadwal(petaJ[el.dataset.id], d.istirahat); },
        tetapkan: function () { var p = tb.terpilih(); formTetapkan(p, d.jadwal, function () { tb.kosongkanPilihan(); }); } });
    });
  }
});
/* Penetapan berlaku mulai tanggal tertentu; hari sebelumnya tetap memakai jadwal lama */
function formTetapkan(orang, jadwal, selesai) {
  if (!orang.length) return;
  var minggu = 2, hariIni = hariIniTz(), lama = serverLama(), pilihan = function (nama, v) { return '<select class="select" name="' + nama + '">' + opsiSelect(jadwal, v, nama === 'id_jadwal' ? 'Fleksibel (tanpa jadwal)' : undefined, 'id', function (j) { return j.nama + ' · ' + j.jam_masuk + '–' + j.jam_pulang; }) + '</select>'; };
  Modal.buka({ judul: 'Tetapkan jadwal ' + (orang.length === 1 ? orang[0].nama : orang.length + ' karyawan'), isi: '<form id="f-tet" novalidate><div class="bidang"><label class="wajib">Berlaku mulai</label><input class="input" type="date" name="mulai" value="' + hariIni + '" min="' + (lama ? hariIni : tambahHari(hariIni, -62)) + '" max="' + (lama ? hariIni : tambahHari(hariIni, 366)) + '"' + (lama ? ' readonly' : '') + '><div class="bantu" id="tet-info"></div></div>' +
    '<div class="bidang"><label class="wajib">Pola</label><select class="select" name="pola"><option value="tetap">Shift tetap</option>' + (lama ? '' : '<option value="gilir">Bergilir tiap minggu</option>') + '</select></div>' +
    '<div class="bidang" data-tetap><label class="wajib">Shift</label>' + pilihan('id_jadwal', orang[0].id_jadwal) + '</div>' +
    '<div data-gilir hidden><div id="tet-minggu"></div><button type="button" class="btn btn-kecil btn-garis" data-aksi="tambahMinggu" style="margin-bottom:12px">' + ikon('plus') + 'Tambah minggu</button><p class="redup kecil">Minggu ke-1 dimulai pada Senin di minggu tanggal berlaku. Setelah minggu terakhir, urutan kembali ke minggu ke-1.</p></div>' +
    '<div class="bidang" style="margin-top:12px"><label>Catatan</label><input class="input" name="catatan" maxlength="120" placeholder="opsional"></div></form>',
    kaki: '<button class="btn btn-garis" data-tutup>Batal</button><button class="btn btn-primer" data-aksi="simpan" data-sibuk="Menyimpan…">Tetapkan jadwal</button>',
    siap: function (api) {
      var f = $('#f-tet', api.el), segar = function () {
        var g = $('[name=pola]', f).value === 'gilir', m = $('[name=mulai]', f).value; $('[data-tetap]', f).hidden = g; $('[data-gilir]', f).hidden = !g;
        $('#tet-info', f).textContent = lama ? 'Berlaku mulai hari ini. Tanggal lain dan shift bergilir baru bisa dipakai setelah server diperbarui ke versi ' + SERVER_MIN + '.' : m && m < hariIni ? 'Tanggal ini sudah lewat. Status terlambat dan pulang cepat sejak tanggal itu akan dinilai ulang.' : 'Hari sebelum tanggal ini tetap memakai jadwal lama.';
      };
      f.addEventListener('change', segar); gambar(f); segar();
    },
    aksi: {
      tambahMinggu: function (b, e, api) { if (minggu < 8) { minggu++; gambar($('#f-tet', api.el)); } b.hidden = minggu >= 8; },
      simpan: function (b, e, api) {
        var f = $('#f-tet', api.el), v = bacaForm(f), g = v.pola === 'gilir', kirim = { ids: orang.map(function (k) { return k.id; }), mulai: v.mulai, catatan: v.catatan };
        if (g) { kirim.bergilir = true; kirim.rotasi = []; for (var i = 0; i < minggu; i++) kirim.rotasi.push(v['m' + i]); } else kirim.id_jadwal = v.id_jadwal;
        sibuk(b, T('jadwal.tetapkan', kirim)).then(function (r) {
          api.tutup(); Toast.sukses(r.diubah ? 'Jadwal ' + r.diubah + ' karyawan ditetapkan.' + (r.dinilai ? ' ' + r.dinilai + ' rekaman absen dinilai ulang.' : '') : 'Tidak ada perubahan, jadwalnya sudah sama.');
          kabarTukarBatal(r.tukarBatal);
          if (r.adaRencana) Toast.peringatan(r.adaRencana + ' karyawan punya rencana jadwal setelah tanggal itu yang tetap berlaku. Klik namanya untuk melihat.');
          if (selesai) selesai(); Router.muatUlang();
        }, function (er) { tampilGalat(f, er); });
      }
    } });
  function gambar(f) {
    var w = $('#tet-minggu', f), lama = $$('select', w).map(function (x) { return x.value; }), h = '';
    for (var i = 0; i < minggu; i++) h += '<div class="bidang"><label class="wajib">Minggu ke-' + (i + 1) + '</label>' + pilihan('m' + i, lama[i] || (jadwal[i % jadwal.length] || {}).id) + '</div>';
    w.innerHTML = h; sambungLabel(w);
  }
}
function riwayatJadwal(k, boleh, jadwal) {
  var lc = Laci.buka({ judul: 'Jadwal ' + k.nama, isi: kerangka('kartu'), kaki: boleh ? '<button class="btn btn-primer" data-aksi="ubah">' + ikon('calendar-clock') + 'Tetapkan jadwal baru</button>' : '',
    aksi: { ubah: function (b, e, api) { api.tutup(); formTetapkan([k], jadwal); },
      hapus: function (b, e, api) { konfirmasi('Hapus rencana jadwal?', 'Jadwal sebelumnya akan terus berlaku.', { bahaya: true, label: 'Hapus rencana' }).then(function (y) { if (y) T('jadwal.riwayatHapus', { id: b.dataset.id }).then(function (h) { api.tutup(); Toast.sukses('Rencana jadwal dihapus.'); kabarTukarBatal(h.tukarBatal); Router.muatUlang(); }, function (er) { Toast.galat(pesanGalat(er)); }); }); } } });
  Q('jadwal.riwayat', { id_karyawan: k.id }).then(function (r) {
    if (lc.ditutup) return;
    lc.isi.innerHTML = r.daftar.length ? '<div class="daftar">' + r.daftar.map(function (x) {
      return '<div><div class="isi"><b>' + esc(x.jadwal) + '</b><small>' + (x.mulai ? 'Mulai ' + tglIndo(x.mulai, true) : 'Sejak awal') + (x.bergilir ? ' · bergilir tiap minggu' : '') + (x.oleh ? ' · oleh ' + esc(x.oleh) : '') + (x.catatan && x.mulai ? '<br>' + esc(x.catatan) : '') + '</small></div>' + lencana(x.status) +
        (x.bisaHapus && boleh ? '<button class="btn btn-ikon btn-hantu" data-aksi="hapus" data-id="' + x.id + '" aria-label="Hapus rencana mulai ' + tglIndo(x.mulai) + '">' + ikon('trash-2') + '</button>' : '') + '</div>'; }).join('') + '</div>'
      : kosong('calendar-clock', 'Belum pernah berubah', 'Jadwal karyawan ini masih jadwal awalnya.');
  }, function (e) { lc.isi.innerHTML = kosong('alert-circle', 'Gagal memuat', pesanGalat(e)); });
}
function formJadwal(j, ist) {      // ist = jatah istirahat umum dari Pengaturan; kosong bila tidak dipakai atau server belum mengenalnya
  j = j || { hari_kerja: [1, 2, 3, 4, 5], toleransi: 10, warna: '#1F4E8C', jam_masuk: '08:00', jam_pulang: '17:00' };
  Modal.buka({ judul: j.id ? 'Ubah shift' : 'Tambah shift', isi: '<form id="f-jad"><div class="bidang"><label class="wajib">Nama shift</label><input class="input" name="nama" value="' + esc(j.nama || '') + '" placeholder="mis. Reguler, Shift Pagi"></div>' +
    '<div class="kisi-3"><div class="bidang"><label class="wajib">Jam masuk</label><input class="input" type="time" name="jam_masuk" value="' + j.jam_masuk + '"></div><div class="bidang"><label class="wajib">Jam pulang</label><input class="input" type="time" name="jam_pulang" value="' + j.jam_pulang + '"></div><div class="bidang"><label>Toleransi (menit)</label><input class="input" type="number" min="0" max="180" name="toleransi" value="' + j.toleransi + '"></div></div>' +
    '<div class="bidang"><label class="wajib">Hari kerja</label><div class="hari-pilih">' + ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map(function (x, i) { return '<label><input type="checkbox" name="hari_kerja" data-multi="1" value="' + (i + 1) + '" ' + (j.hari_kerja.indexOf(i + 1) > -1 ? 'checked' : '') + '><span>' + x + '</span></label>'; }).join('') + '</div></div>' +
    (ist ? '<div class="bidang"><label>Jatah istirahat (menit)</label><input class="input" type="number" min="0" max="240" inputmode="numeric" name="istirahat" value="' + (j.istirahat === null || j.istirahat === undefined ? '' : j.istirahat) + '" placeholder="' + ist + '"><div class="bantu">Kosong = ikut Pengaturan, sekarang ' + ist + ' menit. 0 = shift ini tidak mencatat istirahat.</div></div>' : '') +
    '<div class="bidang"><label>Warna penanda</label><input type="color" class="isian-warna" name="warna" value="' + j.warna + '"></div><p class="redup kecil">Jam pulang lebih awal dari jam masuk = shift lintas tengah malam (tanggal mengikuti jam masuk).</p>' + (j.id ? '<div class="info-kotak" style="margin:4px 0 12px">' + ikon('info') + '<span>Perubahan jam, hari kerja, dan istirahat berlaku mulai hari ini. Hari yang sudah lewat tetap dinilai dengan jam lama.</span></div><label class="centang"><input type="checkbox" name="berlakuSemua"><span>Ini perbaikan salah ketik: terapkan juga ke hari yang sudah lewat</span></label>' : '') + '</form>',
    kaki: (j.id ? '<button class="btn btn-hantu" data-aksi="hapus" style="margin-right:auto">' + ikon('trash-2') + 'Hapus</button>' : '') + '<button class="btn btn-garis" data-tutup>Batal</button><button class="btn btn-primer" data-aksi="simpan">Simpan</button>',
    aksi: { simpan: function (b, e, api) { var f = $('#f-jad', api.el), v = bacaForm(f); v.id = j.id; v.hari_kerja = (v.hari_kerja || []).map(Number); sibuk(b, T('jadwal.simpan', v)).then(function () { api.tutup(); Toast.sukses('Shift disimpan.'); Router.muatUlang(); }, function (er) { tampilGalat(f, er); }); },
      hapus: function (b, e, api) { T('jadwal.hapus', { id: j.id }).then(function () { api.tutup(); Toast.sukses('Shift dihapus.'); Router.muatUlang(); }, function (er) { Toast.galat(pesanGalat(er)); }); } } });
}

/* ============================================================
   PERANGKAT & PERMINTAAN WAJAH
   ============================================================ */
Router.daftar('perangkat', {
  judul: 'Perangkat & Wajah', kerangka: 'tabel', polling: true,
  muat: function (q) { return [['perangkat.list', { status: q.status || 'semua' }]]; },
  render: function (ctx) {
    var st = ctx.q.status || 'semua', boleh = Sesi.bolehUbah('perangkat', ['SUPERADMIN', 'HRD', 'MANAGER']), bolehW = Sesi.bolehUbah('karyawan', ['SUPERADMIN', 'HRD']);
    return ctx.data().then(function (h) {
      if (ctx.basi()) return;
      var d = h[0], menunggu = d.daftar.filter(function (x) { return x.status === 'menunggu'; });
      ctx.el.innerHTML = '<div class="kepala-hal"><div><h1>Perangkat & Wajah</h1><p>Satu karyawan satu HP aktif. Perangkat baru harus disetujui.</p></div></div>' +
        (menunggu.length ? '<div class="peringatan-kotak">' + ikon('smartphone') + '<div><b>' + menunggu.length + ' perangkat menunggu persetujuan.</b> Pastikan karyawan memang mengganti HP sebelum menyetujui.</div></div>' : '') +
        (d.wajah.length ? '<div class="kartu" style="margin-bottom:16px"><div class="kartu-kepala"><h2>Permintaan daftar ulang wajah</h2></div><div class="daftar">' + d.wajah.map(function (w) { return '<div>' + avatar(w.nama) + '<div class="isi"><b>' + esc(w.nama) + '</b><small>' + esc(w.nik) + ' · ' + esc(waktuIndo(w.tanggal)) + '</small></div>' + (bolehW ? '<button class="btn btn-kecil btn-biru" data-aksi="izin-wajah" data-id="' + w.id + '">Izinkan</button>' : '') + '</div>'; }).join('') + '</div></div>' : '') +
        '<div class="kartu" id="w-dev"></div>';
      var alat = '<div class="segmen">' + [['semua', 'Semua'], ['menunggu', 'Menunggu'], ['aktif', 'Aktif'], ['diblokir', 'Diblokir']].map(function (x) { return '<button data-aksi="st" data-v="' + x[0] + '" class="' + (st === x[0] ? 'aktif' : '') + '">' + x[1] + '</button>'; }).join('') + '</div>';
      // yang masih menunggu tetap punya tombol langsung; "Lepas" dan "Blokir" jarang dipakai, jadi di HP cukup satu tombol titik tiga
      var tombolLain = function (x) { return boleh && x.status === 'aktif' ? '<button class="btn btn-ikon btn-hantu rk-lain" data-aksi="lain" data-id="' + x.id + '" aria-label="Tindakan untuk perangkat ' + esc(x.nama) + '">' + ikon('ellipsis-vertical') + '</button>' : ''; };
      var tombolPutus = function (x) {
        if (!boleh) return '';
        return (x.status !== 'aktif' ? '<button class="btn btn-kecil btn-sukses" data-aksi="putus" data-a="setujui" data-id="' + x.id + '">Setujui</button>' : '') +
          (x.status === 'menunggu' ? '<button class="btn btn-kecil btn-garis" data-aksi="putus" data-a="tolak" data-id="' + x.id + '">Tolak</button>' : '') + (x.status === 'aktif' ? '<button class="btn btn-kecil btn-garis" data-aksi="putus" data-a="lepas" data-id="' + x.id + '">Lepas</button>' : '') +
          (x.status !== 'diblokir' ? '<button class="btn btn-kecil btn-hantu" data-aksi="putus" data-a="blokir" data-id="' + x.id + '" title="Blokir" aria-label="Blokir perangkat ' + esc(x.model || '') + '">' + ikon('ban', 'ik-k') + '</button>' : '');
      };
      var tb = Tabel({ data: d.daftar, st: ctx.st, alat: alat, cari: function (x) { return x.nama + ' ' + x.nik + ' ' + x.model; },
        ringkas: function (x) { return ringkasHp({ orang: x.nama, judul: esc(x.nama), kanan: lencana(x.status) + tombolLain(x), baris: [esc(x.model) + (x.departemen ? ' · ' + esc(x.departemen) : ''), 'Didaftarkan ' + esc(waktuIndo(x.tanggal)), x.catatan ? '<span style="color:var(--tandai-t)">' + esc(x.catatan) + '</span>' : ''], aksi: x.status === 'aktif' ? '' : tombolPutus(x) }); },
        kolom: [{ k: 'nama', label: 'Karyawan', render: function (x) { return selOrang(x.nama, x.departemen || x.nik); } }, { k: 'model', label: 'Perangkat', render: function (x) { return '<b>' + esc(x.model) + '</b>' + (x.catatan ? '<div class="kecil" style="color:var(--tandai-t)">' + esc(x.catatan) + '</div>' : ''); } },
          { k: 'tanggal', label: 'Didaftarkan', render: function (x) { return '<span class="kecil">' + esc(waktuIndo(x.tanggal)) + '</span>'; } }, { k: 'status', label: 'Status', render: function (x) { return lencana(x.status); } },
          { label: '', urut: false, render: function (x) { var t = tombolPutus(x); return t && '<div class="grup-btn" style="justify-content:flex-end">' + t + '</div>'; } }] });
      $('#w-dev', ctx.el).appendChild(tb.el);
      ctx.aksi({ st: function (b) { Router.ke('#/perangkat?status=' + b.dataset.v); },
        lain: function (b) { var x = d.daftar.filter(function (y) { return String(y.id) === b.dataset.id; })[0]; pilihLembar('Perangkat ' + x.nama, [['lepas', 'log-out', 'Lepas perangkat', 'Karyawan harus mendaftarkan HP lagi'], ['blokir', 'ban', 'Blokir perangkat', 'HP ini tidak bisa dipakai absen']]).then(function (a) { if (a) putus(b.dataset.id, a); }); },
        putus: function (b) { putus(b.dataset.id, b.dataset.a); },
        'izin-wajah': function (b) { T('wajah.izinkanUlang', { id: b.dataset.id }).then(function () { Toast.sukses('Karyawan dapat mendaftarkan ulang wajah.'); Router.muatUlang(); }, function (e) { Toast.galat(pesanGalat(e)); }); } });
      function putus(id, a) { var teks = { setujui: 'Setujui perangkat ini? Perangkat aktif lain milik karyawan otomatis diganti.', tolak: 'Tolak permintaan perangkat ini?', lepas: 'Lepas perangkat? Karyawan harus mendaftarkan perangkat lagi.', blokir: 'Blokir perangkat ini untuk absensi?' }[a];
          konfirmasi('Konfirmasi', teks, { bahaya: a === 'blokir', label: { setujui: 'Setujui', tolak: 'Tolak', lepas: 'Lepas', blokir: 'Blokir' }[a] }).then(function (y) { if (y) T('perangkat.putus', { id: id, aksi: a }).then(function () { Toast.sukses('Perangkat diperbarui.'); Router.muatUlang(); }, function (e) { Toast.galat(pesanGalat(e)); }); }); }
    });
  }
});

/* ============================================================
   LAPORAN
   ============================================================ */
/* saldocuti, koreksi, dan kontrak baru ada sejak server 1.1.0 */
function jenisLaporan() { var lama = serverLama(), ist = /^(ya|on|1|true)$/i.test(((Sesi.boot || {}).setting || {}).MODUL_ISTIRAHAT || ''); return JENIS_LAP.filter(function (j) { return (j[0] !== 'istirahat' || ist) && (!lama || ['saldocuti', 'koreksi', 'kontrak'].indexOf(j[0]) < 0); }); }
var JENIS_LAP = [['harian', 'Absensi Harian', 'calendar'], ['mingguan', 'Absensi Mingguan', 'calendar-range'], ['bulanan', 'Absensi Bulanan', 'calendar-days'], ['periode', 'Periode Tertentu', 'calendar-search'], ['karyawan', 'Per Karyawan', 'user-round'],
  ['departemen', 'Per Departemen', 'building-2'], ['keterlambatan', 'Keterlambatan', 'clock'], ['istirahat', 'Istirahat', 'coffee'], ['lembur', 'Lembur', 'timer'], ['izincuti', 'Izin & Cuti', 'palmtree'], ['saldocuti', 'Saldo Cuti Tahunan', 'list-checks'], ['koreksi', 'Koreksi Absen', 'history'], ['kontrak', 'Kontrak Karyawan', 'file-text'], ['kecurigaan', 'Aktivitas Mencurigakan', 'shield-alert']];
Router.daftar('laporan', {
  judul: 'Laporan', kerangka: 'tabel', tanpaPrefetch: true,
  muat: function (q) { var p = laporanParam(q); return p.siap ? [['laporan.data', p.p], ['ref.data', {}]] : [['ref.data', {}]]; },
  render: function (ctx) {
    var q = ctx.q, jenis = q.jenis || 'harian', lp = laporanParam(q);
    return ctx.data().then(function (h) {
      if (ctx.basi()) return;
      var lap = lp.siap ? h[0] : null, ref = lp.siap ? h[1] : h[0], hariIni = hariIniTz();
      var bidangTgl = jenis === 'harian' ? '<div class="bidang"><label>Tanggal</label><input class="input" type="date" name="dari" value="' + (q.dari || hariIni) + '"></div>'
        : jenis === 'mingguan' ? '<div class="bidang"><label>Minggu yang memuat tanggal</label><input class="input" type="date" name="dari" value="' + (q.dari || hariIni) + '"></div>'
        : jenis === 'bulanan' ? '<div class="bidang"><label>Bulan</label><input class="input" type="month" name="bulan" value="' + (q.dari || hariIni).slice(0, 7) + '"></div>'
        : jenis === 'saldocuti' ? '<div class="bidang"><label>Tahun</label><input class="input" type="number" min="2020" max="2100" name="tahun" value="' + (q.dari || hariIni).slice(0, 4) + '"></div>'
        : jenis === 'kontrak' ? ''
        : '<div class="bidang"><label>Dari</label><input class="input" type="date" name="dari" value="' + (q.dari || hariIni.slice(0, 8) + '01') + '"></div><div class="bidang"><label>Sampai</label><input class="input" type="date" name="sampai" value="' + (q.sampai || hariIni) + '"></div>';
      ctx.el.innerHTML = '<div class="kepala-hal"><div><h1>Laporan</h1><p>Pilih jenis laporan dan filternya<span class="lbr">, lalu unduh Excel, PDF, atau CSV</span></p></div></div><div class="kisi" style="grid-template-columns:minmax(220px,260px) minmax(0,1fr)" id="lap-kisi">' +
        '<div class="lap-pilih"><select class="select" id="lap-jenis" aria-label="Jenis laporan">' + jenisLaporan().map(function (j) { return '<option value="' + j[0] + '"' + (jenis === j[0] ? ' selected' : '') + '>' + j[1] + '</option>'; }).join('') + '</select></div>' +
        '<aside class="kartu lap-daftar" style="align-self:start"><div class="daftar">' + jenisLaporan().map(function (j) { return '<a href="#/laporan?jenis=' + j[0] + '"' + (jenis === j[0] ? ' aria-current="page"' : '') + ' style="color:' + (jenis === j[0] ? 'var(--tautan)' : 'var(--teks-2)') + ';font-weight:' + (jenis === j[0] ? 700 : 500) + ';background:' + (jenis === j[0] ? 'var(--biru-tint)' : 'transparent') + '">' + ikon(j[2]) + '<span class="isi">' + j[1] + '</span></a>'; }).join('') + '</div></aside>' +
        '<div class="tumpuk"><section class="kartu kartu-isi"><form id="f-lap"><div class="kisi-form">' + bidangTgl +
        (jenis !== 'kecurigaan' && jenis !== 'lembur' && jenis !== 'izincuti' || true ? '<div class="bidang"><label>Departemen</label><select class="select" name="id_departemen">' + opsiSelect(ref.departemen, q.id_departemen, 'Semua') + '</select></div><div class="bidang"><label>Cabang</label><select class="select" name="id_cabang">' + opsiSelect(ref.cabang, q.id_cabang, 'Semua') + '</select></div>' : '') +
        (jenis === 'karyawan' ? '<div class="bidang"><label class="wajib">Karyawan</label><select class="select" name="id_karyawan">' + opsiSelect(ref.karyawan, q.id_karyawan, 'Pilih karyawan', 'id', function (k) { return k.nama + ' (' + k.nik + ')'; }) + '</select></div>' : '') +
        (jenis === 'keterlambatan' ? '<div class="bidang"><label>Minimal terlambat (menit)</label><input class="input" type="number" min="1" name="ambang" value="' + (q.ambang || 1) + '"></div>' : '') +
        (jenis === 'istirahat' ? '<div class="bidang"><label>Tampilkan</label><select class="select" name="status">' + opsiSelect([{ id: 'lewat', nama: 'Hanya yang lewat batas' }, { id: 'lupa', nama: 'Hanya yang tidak diakhiri' }, { id: 'tanpa', nama: 'Hanya yang tidak tercatat' }], q.status, 'Semua') + '</select></div>' : '') +
        (jenis === 'izincuti' ? '<div class="bidang"><label>Status</label><select class="select" name="status">' + opsiSelect([{ id: 'disetujui', nama: 'Disetujui' }, { id: 'menunggu', nama: 'Menunggu' }, { id: 'ditolak', nama: 'Ditolak' }], q.status, 'Semua status') + '</select></div>' : '') +
        (jenis === 'kecurigaan' ? '<div class="bidang"><label>Tingkat</label><select class="select" name="tingkat">' + opsiSelect([{ id: 'tinggi', nama: 'Tinggi' }, { id: 'sedang', nama: 'Sedang' }, { id: 'rendah', nama: 'Rendah' }], q.tingkat, 'Semua') + '</select></div>' : '') +
        '</div><div class="grup-btn rentang-hp"><button class="btn btn-primer">' + ikon('play') + 'Tampilkan laporan</button></div></form></section>' +
        (lap ? '<section class="kartu" id="hasil-lap"><div class="kartu-kepala lap-kepala"><div><h2>' + esc(lap.judul) + '</h2><div class="redup kecil">' + esc(lap.periode) + ' · ' + lap.baris.length + ' baris</div></div>' + Ekspor.tombol() + '</div>' +
          '<div class="kartu-isi" style="padding-bottom:0"><div class="kpi-lap">' + Object.keys(lap.ringkas || {}).map(function (k) { return '<div class="kartu kpi"><div class="atas">' + esc(k) + '</div><div class="nilai">' + (typeof lap.ringkas[k] === 'number' ? angka(lap.ringkas[k], 2) : esc(lap.ringkas[k])) + '</div></div>'; }).join('') + '</div>' + (lap.catatan ? '<p class="redup kecil" style="margin:12px 0 0;max-width:80ch">' + esc(lap.catatan) + '</p>' : '') + '</div><div id="w-lap"></div></section>'
          : '<section class="kartu">' + kosong('file-bar-chart', 'Atur filter lalu tampilkan', jenis === 'karyawan' ? 'Pilih karyawan terlebih dahulu.' : 'Laporan akan muncul di sini dan dapat diunduh.') + '</section>') + '</div></div>';
      if (window.innerWidth < 900) $('#lap-kisi', ctx.el).style.gridTemplateColumns = 'minmax(0,1fr)';
      // di HP hasilnya ada di bawah isian, jadi layar digulir ke sana. Sekali saja untuk tiap laporan, supaya penyegaran data tidak menggeser layar
      var iniLap = lap ? JSON.stringify(q) : '', baruLap = iniLap && ctx.st.digulir !== iniLap; ctx.st.digulir = iniLap;
      if (baruLap && window.innerWidth < 900) ctx.nanti(function () { $('#hasil-lap', ctx.el).scrollIntoView({ block: 'start' }); });
      $('#lap-jenis', ctx.el).addEventListener('change', function () { Router.ke('#/laporan?jenis=' + this.value); });
      if (lap) {
        var kosongLap = function (v) { return v === '' || v === null || v === undefined; };
        var nilaiLap = function (k, b) {
          var v = b[k[0]];
          if (k[2] === 'tgl') return tglIndo(v);
          if (k[0] === 'status') { var s = String(v).toLowerCase().split(' ')[0]; return STATUS_UI[s] ? lencana(s, v) : esc(v); }
          if (k[2] === 'angka') return kosongLap(v) ? '' : isFinite(v) ? angka(v, 2) : esc(v);
          return kosongLap(v) ? '-' : esc(v);
        };
        // Di HP: laporan satu orang memakai tanggal sebagai judul baris, laporan lain memakai nama. Kolom kosong dilewati, sisanya "label nilai".
        var kolomLap = {}; lap.kolom.forEach(function (k) { kolomLap[k[0]] = k; });
        var perOrang = jenis === 'karyawan' && kolomLap.tanggal, kJudul = perOrang ? kolomLap.tanggal : kolomLap.nama || lap.kolom[0];
        var kSub = ['tanggal', 'nik', 'departemen'].filter(function (n) { return kolomLap[n] && kolomLap[n] !== kJudul && !perOrang; }).map(function (n) { return kolomLap[n]; });
        var kSisa = lap.kolom.filter(function (k) { return k !== kJudul && k[0] !== 'status' && kSub.indexOf(k) < 0 && !(perOrang && ['nama', 'nik', 'departemen'].indexOf(k[0]) > -1); });
        var tb = Tabel({ data: lap.baris.map(function (b, i) { b._i = i; return b; }), kunci: '_i', st: ctx.st, cari: function (b) { return lap.kolom.map(function (k) { return b[k[0]]; }).join(' '); }, perHalaman: 50,
          ringkas: function (b) {
            var ada = function (k) { return !kosongLap(b[k[0]]); };
            return ringkasHp({ judul: nilaiLap(kJudul, b), kanan: kolomLap.status && ada(kolomLap.status) ? nilaiLap(kolomLap.status, b) : '', baris: [kSub.filter(ada).map(function (k) { return nilaiLap(k, b); }).join(' · '),
              '<span class="rk-pasang">' + kSisa.filter(ada).map(function (k) { return '<span>' + esc(k[1]) + ' <b>' + nilaiLap(k, b) + '</b></span>'; }).join('') + '</span>'] });
          },
          kolom: lap.kolom.map(function (k) { return { k: k[0], label: k[1], angka: k[2] === 'angka', render: k[2] === 'tgl' || k[2] === 'angka' || k[0] === 'status' ? function (b) { return nilaiLap(k, b); } : null }; }) });
        $('#w-lap', ctx.el).appendChild(tb.el); }
      $('#f-lap', ctx.el).addEventListener('submit', function (e) {
        e.preventDefault(); ctx.st.digulir = ''; var v = bacaForm(e.target); if (v.bulan) { v.dari = v.bulan + '-01'; delete v.bulan; } if (v.tahun) { v.dari = v.tahun + '-01-01'; delete v.tahun; }
        if (jenis === 'karyawan' && !v.id_karyawan) return tampilGalat(e.target, { message: 'Pilih karyawan.', fields: { id_karyawan: 'Wajib dipilih.' } });
        var qs = Object.keys(v).filter(function (k) { return v[k]; }).map(function (k) { return k + '=' + encodeURIComponent(v[k]); }).join('&');
        Router.ke('#/laporan?jenis=' + jenis + '&go=1&' + qs);
      });
      ctx.aksi(Ekspor.pasang(function () { return lap; }));
    });
  }
});
function laporanParam(q) {
  var p = { jenis: q.jenis || 'harian' };['dari', 'sampai', 'id_departemen', 'id_cabang', 'id_karyawan', 'ambang', 'status', 'tingkat'].forEach(function (k) { if (q[k]) p[k] = q[k]; });
  return { siap: (!!q.go || !!q.id_karyawan) && (p.jenis !== 'karyawan' || !!p.id_karyawan), p: p };
}

/* ============================================================
   POS SCAN QR PETUGAS (gas-scan-qr-petugas)
   ============================================================ */
var Bunyi = { ctx: null, main: function (ok) { try { var c = this.ctx || (this.ctx = new (window.AudioContext || window.webkitAudioContext)()), o = c.createOscillator(), g = c.createGain(); o.connect(g); g.connect(c.destination); o.frequency.value = ok ? 880 : 220; g.gain.value = .12; o.start(); o.stop(c.currentTime + (ok ? .12 : .3)); } catch (e) { } if (navigator.vibrate) navigator.vibrate(ok ? 60 : [90, 60, 90]); } };
var AntreScan = {
  kunci: function () { return 'scanq_' + Sesi.uid; },
  ambil: function () { try { return JSON.parse(Gudang.getItem(this.kunci()) || '[]'); } catch (e) { return []; } },
  simpan: function (a) { try { Gudang.setItem(this.kunci(), JSON.stringify(a)); } catch (e) { } },
  tambah: function (it) { var a = this.ambil(); a.push(it); this.simpan(a); },
  sinkron: function () {
    var a = this.ambil(); if (!a.length || navigator.onLine === false || this._jalan) return Promise.resolve(0);
    this._jalan = true; var self = this;
    return T('scan.sync', { items: a.slice(0, 200) }, { diam: true }).then(function (r) {
      var selesai = {}; r.hasil.forEach(function (h) { if (h.status !== 'ERROR') selesai[h.clientId] = 1; });
      self.simpan(self.ambil().filter(function (x) { return !selesai[x.clientId]; })); self._jalan = false;
      if (r.hasil.length) Toast.info(r.hasil.length + ' scan offline tersinkron.'); return r.hasil.length;
    }, function () { self._jalan = false; return 0; });
  }
};
setInterval(function () { if (Sesi.token && AntreScan.ambil().length) AntreScan.sinkron().then(function (n) { if (n && Router.kini === 'scan') Router.muatUlang(); }); }, 20000);
window.addEventListener('online', function () { if (Sesi.token) AntreScan.sinkron(); });
Router.daftar('scan', {
  judul: 'Pos Scan QR', kerangka: 'kartu', tanpaSegarDiam: true,
  keluar: function () { if (this._qr) { try { var r = this._qr.stop(); if (r && r.catch) r.catch(function () { }); } catch (e) { } this._qr = null; } },
  muat: function () { return [['scan.index', {}, { ttl: 300000 }]]; },
  render: function (ctx) {
    var def = this; if (def._qr) def.keluar();   // gambar ulang: matikan pemindai lama dulu agar kamera tidak tertinggal menyala
    var st = ctx.st, simpanLs = function () { try { Gudang.setItem('scan_pref', JSON.stringify({ jenis: st.jenis, cara: st.cara })); } catch (e) { } };
    try { var pf = JSON.parse(Gudang.getItem('scan_pref') || '{}'); st.jenis = st.jenis || pf.jenis || 'masuk'; st.cara = st.cara || pf.cara || 'qr'; } catch (e) { st.jenis = 'masuk'; st.cara = 'qr'; }
    st.riwayat = st.riwayat || [];
    var indeksLs = function () { try { return JSON.parse(Gudang.getItem('scanidx_' + Sesi.uid) || 'null'); } catch (e) { return null; } };
    return ctx.data().catch(function (e) { var l = indeksLs(); if (l) return [l]; throw e; }).then(function (h) {
      if (ctx.basi()) return;
      var idx = h[0]; try { Gudang.setItem('scanidx_' + Sesi.uid, JSON.stringify(idx)); } catch (e) { }
      var byToken = {}; idx.daftar.forEach(function (x) { byToken[x.t] = x; });
      var antre = AntreScan.ambil(), tercatat = idx.daftar.filter(function (x) { return x.sd.indexOf(st.jenis) > -1; }).length + antre.filter(function (a) { return a.jenis === st.jenis; }).length;
      ctx.el.innerHTML = '<div class="pos-scan"><div class="kepala-hal"><div><h1>Pos Scan QR</h1><p>' + esc(Sesi.me.nama) + ' · petugas</p></div><span class="lencana ' + (navigator.onLine === false ? 'l-tolak' : 'l-valid') + '">' + ikon(navigator.onLine === false ? 'wifi-off' : 'wifi') + (navigator.onLine === false ? 'Offline' : 'Online') + (antre.length ? ' · ' + antre.length + ' antre' : '') + '</span></div>' +
        '<div class="kartu kartu-isi" style="margin-bottom:14px"><div class="label" style="margin-bottom:6px">Layanan</div><div class="segmen" style="display:flex;margin-bottom:12px">' + [['masuk', 'Absen masuk'], ['pulang', 'Absen pulang']].map(function (x) { return '<button style="flex:1" data-aksi="jenis" data-v="' + x[0] + '" class="' + (st.jenis === x[0] ? 'aktif' : '') + '">' + x[1] + '</button>'; }).join('') + '</div>' +
        '<div class="label" style="margin-bottom:6px">Cara</div><div class="segmen" style="display:flex">' + [['qr', 'Scan QR', 'scan-line'], ['manual', 'Centang manual', 'list-checks']].map(function (x) { return '<button style="flex:1" data-aksi="cara" data-v="' + x[0] + '" class="' + (st.cara === x[0] ? 'aktif' : '') + '"><span class="saat-lebar">' + ikon(x[2], 'ik-k') + ' </span>' + x[1] + '</button>'; }).join('') + '</div>' +
        '<div class="baris-antara" style="margin-top:14px"><span class="redup">Tercatat ' + (st.jenis === 'masuk' ? 'masuk' : 'pulang') + ' hari ini</span><b class="num" style="font-size:20px">' + tercatat + ' / ' + idx.daftar.length + '</b></div><div class="meter" style="margin-top:6px"><i style="width:' + (idx.daftar.length ? tercatat / idx.daftar.length * 100 : 0) + '%;background:var(--sukses)"></i></div></div>' +
        '<div id="hasil-scan" style="margin-bottom:14px"></div>' +
        (st.cara === 'qr' ? '<div class="area-scan"><div id="pembaca"></div><div id="scan-mulai" style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;color:#fff;text-align:center;padding:20px">' + ikon('scan-line', 'ik-xl') + '<button class="btn btn-garis btn-besar" data-aksi="kamera">' + ikon('camera') + 'Aktifkan kamera</button><span style="color:#A9B8CB;font-size:12px">Arahkan kamera belakang ke kartu QR karyawan</span></div></div>'
          : '<div class="kartu"><div class="tbl-alat"><div class="input-ikon penuh">' + ikon('search') + '<input class="input" type="search" id="cari-man" placeholder="Cari nama, NIK, departemen…" value="' + esc(st.cm || '') + '"></div><label class="centang kecil"><input type="checkbox" id="sembunyi" ' + (st.sembunyi ? 'checked' : '') + '>Sembunyikan yang sudah</label></div><div class="daftar" id="daftar-man"></div></div>') +
        '<div class="kartu" style="margin-top:14px"><div class="kartu-kepala"><h2>Scan terakhir</h2></div><div class="daftar" id="riw-scan">' + (st.riwayat.length ? '' : '<div class="redup">Belum ada scan di sesi ini.</div>') + '</div></div></div>';
      var tampilRiw = function () { var e = $('#riw-scan', ctx.el); if (e && st.riwayat.length) e.innerHTML = st.riwayat.slice(0, 8).map(function (r) { return '<div><span class="avatar ' + (r.ok ? '' : 'emas') + '">' + ikon(r.ok ? 'check' : 'x', 'ik-k') + '</span><div class="isi"><b>' + esc(r.nama) + '</b><small>' + esc(r.pesan) + '</small></div><span class="num kecil">' + r.jam + '</span></div>'; }).join(''); };
      var tampilHasil = function (st2, judul, pesan) { var kls = { SAH: 'sah', DUPLIKAT: 'duplikat', DITOLAK: 'ditolak', TIDAK_DITEMUKAN: 'tidak', ANTRE: 'tidak', ERROR: 'ditolak' }[st2] || 'tidak', ik = { sah: 'check-circle-2', duplikat: 'copy-x', ditolak: 'x-circle', tidak: 'help-circle' }[kls];
        $('#hasil-scan', ctx.el).innerHTML = '<div class="hasil-scan ' + kls + '">' + ikon(ik, 'ik-b') + '<div><b>' + esc(judul) + '</b><div class="kecil">' + esc(pesan) + '</div></div></div>'; };
      tampilRiw();
      var gps = null; if (navigator.geolocation) navigator.geolocation.getCurrentPosition(function (p) { gps = { lat: p.coords.latitude, lng: p.coords.longitude, akurasi: p.coords.accuracy }; }, function () { }, { maximumAge: 120000, timeout: 10000 });
      var proses = function (item) {
        var it = Object.assign({ jenis: st.jenis, clientId: uid(16), waktu: Date.now(), perangkat: Perangkat.model() }, gps || {}, item);
        var x = item.id_karyawan ? idx.daftar.filter(function (z) { return z.id === item.id_karyawan; })[0] : byToken[(String(item.kode).match(/([A-Z2-9]{10})$/i) || [])[1] ? String(item.kode).match(/([A-Z2-9]{10})$/i)[1].toUpperCase() : ''];
        if (!x) { Bunyi.main(false); tampilHasil('TIDAK_DITEMUKAN', 'Kode tidak dikenal', 'QR bukan kartu absensi karyawan aktif.'); return; }
        if (x.sd.indexOf(st.jenis) > -1) { Bunyi.main(false); tampilHasil('DUPLIKAT', x.n, 'Absen ' + st.jenis + ' sudah tercatat' + (st.jenis === 'masuk' && x.jm ? ' pukul ' + x.jm : st.jenis === 'pulang' && x.jp ? ' pukul ' + x.jp : '') + '.'); return; }
        tampilHasil('ANTRE', x.n, 'Mencatat absen ' + st.jenis + '…');
        var catat = function (ok, pesan) { st.riwayat.unshift({ nama: x.n, pesan: pesan, ok: ok, jam: jamLokal(Date.now(), Jam.zona) }); tampilRiw(); };
        if (navigator.onLine === false) { AntreScan.tambah(it); x.sd.push(st.jenis); Bunyi.main(true); tampilHasil('SAH', x.n, 'Tersimpan offline. Akan dikirim otomatis saat online.'); catat(true, 'offline · ' + st.jenis); return; }
        T('scan.do', it, { diam: true, tanpaSegar: true }).then(function (r) {
          var ok = r.status === 'SAH'; Bunyi.main(ok); tampilHasil(r.status, (r.peserta && r.peserta.nama) || x.n, r.pesan); catat(ok, r.pesan);
          if (ok || r.status === 'DUPLIKAT') { x.sd.push(st.jenis); if (st.jenis === 'masuk') x.jm = r.jam; else x.jp = r.jam; }
          Data.setelahTulis();
        }, function (e) {
          if (e.code === 'JARINGAN') { AntreScan.tambah(it); x.sd.push(st.jenis); Bunyi.main(true); tampilHasil('SAH', x.n, 'Koneksi terputus. Tersimpan di antrean offline.'); catat(true, 'antre offline'); }
          else { Bunyi.main(false); tampilHasil('ERROR', x.n, pesanGalat(e)); }
        });
      };
      var gambarManual = function () {
        var q = (st.cm || '').toLowerCase(), list = idx.daftar.filter(function (x) { return (!q || (x.n + ' ' + x.k + ' ' + x.d).toLowerCase().indexOf(q) > -1) && (!st.sembunyi || x.sd.indexOf(st.jenis) === -1); });
        var n = st.nMan || 40, e = $('#daftar-man', ctx.el); if (!e) return;
        e.innerHTML = list.slice(0, n).map(function (x) { var sudah = x.sd.indexOf(st.jenis) > -1, masuk = st.jenis === 'masuk', jam = masuk ? x.jm : x.jp, lain = masuk ? x.jp && 'pulang ' + x.jp : x.jm && 'masuk ' + x.jm; return '<div>' + avatar(x.n) + '<div class="isi"><b>' + esc(x.n) + '</b><small>' + esc(x.k) + ' · ' + esc(x.d || '-') + (lain ? ' · <span class="utuh">' + lain + '</span>' : '') + '</small></div>' +
          (sudah ? '<span class="lencana l-valid">' + ikon('check') + '<span>' + (jam ? '<span class="sr">Sudah ' + st.jenis + ' pukul </span>' + jam : 'Sudah') + '</span></span>' : '<button class="btn btn-kecil btn-primer" data-aksi="centang" data-id="' + x.id + '" aria-label="Centang ' + esc(x.n) + '"><span class="saat-lebar">' + ikon('check') + '</span>Centang</button>') + '</div>'; }).join('') +
          (list.length > n ? '<div style="justify-content:center"><button class="btn btn-garis btn-kecil" data-aksi="lagi">Tampilkan lebih banyak (' + (list.length - n) + ')</button></div>' : '') + (!list.length ? '<div class="redup">Tidak ada yang cocok.</div>' : '');
      };
      if (st.cara === 'manual') { gambarManual(); ctx.on('input', '#cari-man', debounce(function (el) { st.cm = el.value; st.nMan = 40; gambarManual(); }, 200)); ctx.on('change', '#sembunyi', function (el) { st.sembunyi = el.checked; gambarManual(); }); }
      ctx.aksi({
        jenis: function (b) { st.jenis = b.dataset.v; simpanLs(); def.keluar(); Router.tampilkan({ diam: true }); },
        cara: function (b) { st.cara = b.dataset.v; simpanLs(); def.keluar(); Router.tampilkan({ diam: true }); },
        lagi: function () { st.nMan = (st.nMan || 40) + 40; gambarManual(); },
        centang: function (b) {
          var x = idx.daftar.filter(function (z) { return z.id === b.dataset.id; })[0];
          Modal.buka({ judul: 'Centang manual · absen ' + st.jenis, isi: '<div class="baris" style="margin-bottom:12px">' + avatar(x.n, 'besar') + '<div><h2>' + esc(x.n) + '</h2><div class="redup kecil">' + esc(x.k) + ' · ' + esc(x.d || '-') + ' · ' + esc(x.j || '') + '</div></div></div>' +
            '<p class="redup kecil">Dicatat sebagai <b>Centang manual</b> oleh <b>' + esc(Sesi.me.nama) + '</b> pada ' + jamLokal(Jam.sekarang(), Jam.zona) + '. Tercatat di rekap dan dapat diaudit.</p><label class="centang" style="margin-top:14px"><input type="checkbox" id="konf"><span>Saya sudah memastikan orang ini benar <b>' + esc(x.n) + '</b> dan hadir di depan saya.</span></label>',
            kaki: '<button class="btn btn-garis" data-tutup>Batal</button><button class="btn btn-primer" data-aksi="ya" disabled id="btn-konf">' + ikon('check') + 'Centang sekarang</button>',
            siap: function (api) { $('#konf', api.el).onchange = function () { $('#btn-konf', api.el).disabled = !this.checked; }; },
            aksi: { ya: function (bb, e, api) { api.tutup(); proses({ manual: true, id_karyawan: x.id, kode: '', konfirmasi: true }); setTimeout(gambarManual, 400); } } });
        },
        kamera: function () {
          var mulaiEl = $('#scan-mulai', ctx.el); mulaiEl.innerHTML = '<span class="putar" style="width:24px;height:24px;border:2px solid #fff;border-right-color:transparent;border-radius:50%;animation:putar .7s linear infinite"></span>';
          muatSkrip('vendor/html5-qrcode.min.js').then(function () {
            var qr = def._qr = new Html5Qrcode('pembaca', { verbose: false }), terakhir = { kode: '', t: 0 };
            return qr.start({ facingMode: 'environment' }, { fps: 12, qrbox: function (w, h) { var s = Math.floor(Math.min(w, h) * .7); return { width: s, height: s }; } }, function (kode) {
              if (kode === terakhir.kode && Date.now() - terakhir.t < 3500) return; terakhir = { kode: kode, t: Date.now() }; proses({ kode: kode });
            }, function () { }).then(function () { mulaiEl.remove(); });
          }).catch(function (e) { mulaiEl.innerHTML = '<div>' + ikon('camera-off', 'ik-xl') + '<p style="margin:10px 0">Kamera tidak dapat dibuka: ' + esc(pesanGalat(e)) + '</p><button class="btn btn-garis" data-aksi="cara" data-v="manual">Pakai centang manual</button></div>'; });
        }
      });
      if (antre.length && navigator.onLine !== false) AntreScan.sinkron();
    });
  }
});

/* ============================================================
   REKAP SCAN QR
   ============================================================ */
Router.daftar('rekap-scan', {
  judul: 'Rekap Scan QR', kerangka: 'tabel',
  muat: function (q) { return [['scan.report', { tanggal: q.tanggal || '' }]]; },
  render: function (ctx) {
    var st = ctx.st; st.fm = st.fm || 'semua'; var boleh = Sesi.bolehUbah('rekapscan', ['SUPERADMIN', 'HRD']);
    return ctx.data().then(function (h) {
      if (ctx.basi()) return;
      var d = h[0], m = d.metode;
      ctx.el.innerHTML = '<div class="kepala-hal"><div><h1>Rekap Scan QR</h1><p>Absensi yang dicatat petugas pos · ' + tglIndo(d.tgl, true) + '</p></div><div class="grup-btn"><input class="input" type="date" style="width:auto" data-f="tgl" value="' + d.tgl + '" aria-label="Tanggal rekap">' + Ekspor.tombol() + '</div></div>' +
        '<div class="kisi k4 kpi-strip" style="margin-bottom:16px">' + [['Scan QR', m.qr, 'u-biru', 'scan-line'], ['Centang manual', m.manual, 'u-biru', 'list-checks'], ['Scan ganda<span class="lbr"> ditolak</span>', d.duplikat, 'u-kuning', 'copy-x'], ['Dibatalkan', m.batal, 'u-merah', 'ban']].map(function (x) { return '<div class="kartu kpi"><div class="atas"><span>' + x[0] + '</span><span class="ubin ' + x[2] + '">' + ikon(x[3]) + '</span></div><div class="nilai">' + x[1] + '</div></div>'; }).join('') + '</div>' +
        '<div class="kisi k-1-2"><section class="kartu"><div class="kartu-kepala"><h2>Per petugas</h2></div><div class="daftar">' + (d.petugas.length ? d.petugas.map(function (p) { return '<div>' + avatar(p.nama) + '<div class="isi"><b>' + esc(p.nama) + '</b><small>' + p.qr + ' QR · ' + p.manual + ' manual</small></div><b class="num">' + (p.qr + p.manual) + '</b></div>'; }).join('') : '<div class="redup">Belum ada scan.</div>') + '</div></section>' +
        '<section class="kartu" id="w-rs"></section></div>';
      var alat = '<div class="segmen">' + [['semua', 'Semua'], ['Scan QR', 'Scan QR'], ['Centang manual', 'Manual']].map(function (x) { return '<button data-aksi="fm" data-v="' + x[0] + '" class="' + (st.fm === x[0] ? 'aktif' : '') + '">' + x[1] + '</button>'; }).join('') + '</div>';
      var tb = Tabel({ data: d.baris, st: st, alat: alat, cari: function (x) { return x.nama + ' ' + x.nik + ' ' + x.petugas; }, saring: function (x) { return st.fm === 'semua' || x.metode === st.fm; },
        ringkas: function (x) {
          return ringkasHp({ orang: x.nama, judul: esc(x.nama), kanan: lencana(x.status === 'ditolak' ? 'dibatalkan' : x.status), baris: [esc(x.departemen || x.nik), (x.jenis === 'masuk' ? 'Masuk' : 'Pulang') + ' <b class="num">' + x.jam + '</b> · ' + esc(x.metode) + (x.petugas ? ' oleh ' + esc(x.petugas) : '')],
            aksi: boleh && x.status !== 'ditolak' ? '<button class="btn btn-kecil btn-garis" data-aksi="batal" data-id="' + x.id + '" aria-label="Batalkan scan ' + esc(x.nama || '') + '">Batalkan</button>' : '' });
        },
        kolom: [{ k: 'nama', label: 'Karyawan', render: function (x) { return selOrang(x.nama, x.departemen || x.nik); } }, { k: 'jenis', label: 'Layanan', render: function (x) { return x.jenis === 'masuk' ? 'Masuk' : 'Pulang'; } }, { k: 'jam', label: 'Jam', render: function (x) { return '<b class="num">' + x.jam + '</b>'; } },
          { k: 'metode', label: 'Metode', render: function (x) { return '<span class="lencana ' + (x.metode === 'Scan QR' ? 'l-info' : 'l-netral') + '">' + esc(x.metode) + '</span>'; } }, { k: 'petugas', label: 'Petugas' }, { k: 'status', label: 'Status', render: function (x) { return lencana(x.status === 'ditolak' ? 'dibatalkan' : x.status); } },
          { label: '', urut: false, render: function (x) { return boleh && x.status !== 'ditolak' ? '<button class="btn btn-kecil btn-hantu" data-aksi="batal" data-id="' + x.id + '" title="Batalkan" aria-label="Batalkan scan ' + esc(x.nama || '') + '">' + ikon('x', 'ik-k') + '</button>' : ''; } }] });
      $('#w-rs', ctx.el).appendChild(tb.el);
      ctx.on('change', '[data-f=tgl]', function (el) { Router.ke('#/rekap-scan?tanggal=' + el.value); });
      ctx.aksi(Object.assign({ fm: function (b) { st.fm = b.dataset.v; Router.tampilkan({ diam: true }); },
        batal: function (b) { konfirmasi('Batalkan data scan?', 'Absensi ini akan dibatalkan (tidak dihitung hadir). Tindakan tercatat di audit log.', { bahaya: true, label: 'Batalkan', catatan: 'Alasan' }).then(function (c) { if (c === false) return; T('scan.batal', { id: b.dataset.id, tgl: d.tgl, alasan: c === true ? '' : c }).then(function () { Toast.sukses('Data scan dibatalkan.'); Router.muatUlang(); }, function (e) { Toast.galat(pesanGalat(e)); }); }); }
      }, Ekspor.pasang(function () { return { judul: 'Rekap Scan QR', periode: tglIndo(d.tgl, true), dari: d.tgl, perusahaan: Sesi.boot.setting.NAMA_PERUSAHAAN, dibuat: new Date().toLocaleString('id-ID'), oleh: Sesi.me.nama, ringkas: { 'Scan QR': m.qr, 'Centang manual': m.manual, 'Scan ganda': d.duplikat },
        kolom: [['nik', 'NIK'], ['nama', 'Nama'], ['departemen', 'Departemen'], ['jenis', 'Layanan'], ['jam', 'Jam'], ['metode', 'Metode'], ['petugas', 'Petugas'], ['status', 'Status']], baris: tb.tersaring() }; })));
    });
  }
});

/* ============================================================
   KIRIM PENGUMUMAN: tersimpan di aplikasi, pesannya lewat WA/Email/HP
   ============================================================ */
/* Siapa yang belum menyalakan notifikasi HP; dibuka dari Kirim Pengumuman dan Pengaturan */
function lihatBelumHp(tombol) {
  return sibuk(tombol, API.panggil('notif.belumHp', {}, { diam: true })).then(function (d) {
    var kel = {}, urut = [], bolehKirim = Sesi.boleh('pengumuman') && Sesi.bolehUbah('pengumuman', ['SUPERADMIN', 'HRD']); d.daftar.forEach(function (x) { var k = x.departemen || 'Tanpa departemen'; if (!kel[k]) { kel[k] = []; urut.push(k); } kel[k].push(x); });
    Modal.buka({ judul: 'Belum menyalakan notifikasi HP', isi: d.daftar.length ? '<p class="redup" style="margin-bottom:12px"><b>' + d.daftar.length + ' dari ' + d.karyawan + ' karyawan.</b> Mereka tidak menerima pengingat absen dan kabar pengajuan di layar HP. Hanya pemilik HP yang bisa menyalakannya, dari menu Profil.</p>' +
        urut.map(function (k) { return '<h3 class="judul-kelompok">' + esc(k) + ' <span class="redup">' + kel[k].length + '</span></h3><ul class="daftar-nama">' + kel[k].map(function (x) { return '<li><b>' + esc(x.nama) + '</b><small>' + esc([x.nik, x.cabang].filter(Boolean).join(', ')) + (x.perangkat ? '' : ', HP belum terdaftar') + '</small></li>'; }).join('') + '</ul>'; }).join('') : kosong('bell-ring', 'Semua sudah menyala', 'Semua karyawan sudah menyalakan notifikasi HP.'),
      kaki: d.daftar.length ? '<button class="btn btn-garis" data-aksi="salin">' + ikon('copy') + 'Salin daftar</button>' + (bolehKirim ? '<button class="btn btn-primer" data-aksi="kabari">' + ikon('megaphone') + 'Kirim pengumuman</button>' : '') : false,
      aksi: { salin: function () { salin(urut.map(function (k) { return k + '\n' + kel[k].map(function (x, i) { return (i + 1) + '. ' + x.nama + ' (' + x.nik + ')'; }).join('\n'); }).join('\n\n'), d.daftar.length + ' nama disalin.'); }, kabari: function (b, e, m) { m.tutup(); if (Router.kini === 'pengumuman' && Router.q.untuk === 'belum_hp') return; Router.ke('#/pengumuman?untuk=belum_hp'); } } });
  }, function (e) { Toast.galat(pesanGalat(e)); });
}
var AJAK_HP = { judul: 'Nyalakan notifikasi di HP Anda', pesan: 'Halo {nama},\n\nSupaya tidak lupa absen dan cepat tahu hasil pengajuan, nyalakan notifikasi di HP Anda:\n1. Buka aplikasi: {link}\n2. Ketuk Profil.\n3. Di bagian Notifikasi, ketuk Nyalakan, lalu Izinkan.\n\nDi iPhone, instal dulu aplikasinya ke layar utama lewat tombol Bagikan di Safari.\n\n{institusi}' };
/* siapa yang sudah dan belum membaca satu pengumuman */
function lihatPembaca(tombol, id) {
  return sibuk(tombol, API.panggil('blast.pembaca', { id: id }, { diam: true })).then(function (d) {
    var bagi = { belum: d.daftar.filter(function (x) { return !x.waktu; }), sudah: d.daftar.filter(function (x) { return x.waktu; }) }, tab = bagi.belum.length ? 'belum' : 'sudah', bisa = d.kelola && !d.ditarik && bagi.belum.length && Sesi.bolehUbah('pengumuman', ['SUPERADMIN', 'HRD']), tadi = String(d.diingatkan || '').slice(0, 10) === tglLokal(Jam.sekarang());
    var nama = function () { var a = bagi[tab]; return a.length ? '<ul class="daftar-nama">' + a.map(function (x) { return '<li><b>' + esc(x.nama) + '</b><small>' + esc([x.departemen, x.cabang].filter(Boolean).join(', ')) + (x.waktu ? '' : x.layar ? '' : ', notifikasi HP belum menyala') + '</small>' + (x.waktu ? '<time>' + esc(waktuIndo(x.waktu)) + '</time>' : '') + '</li>'; }).join('') + '</ul>' : '<p class="redup" style="padding:16px 0">' + (tab === 'belum' ? 'Semua sudah membaca.' : 'Belum ada yang membaca.') + '</p>'; };
    var segmen = function () { return [['belum', 'Belum'], ['sudah', 'Sudah']].map(function (s) { return '<button type="button" data-aksi="tab" data-v="' + s[0] + '" class="' + (tab === s[0] ? 'aktif' : '') + '" aria-pressed="' + (tab === s[0]) + '">' + s[1] + ' ' + (d.penting ? 'konfirmasi' : 'dibaca') + ' (' + bagi[s[0]].length + ')</button>'; }).join(''); };
    Modal.buka({ judul: d.judul, isi: '<div class="segmen segmen-penuh" id="sg-baca">' + segmen() + '</div>' + (d.diingatkan ? '<p class="redup kecil" style="margin-top:12px">Terakhir diingatkan ' + esc(waktuIndo(d.diingatkan)) + (tadi && bisa ? '. Bisa diingatkan lagi besok' : '') + '.</p>' : '') + '<div id="nm-baca" style="margin-top:12px">' + nama() + '</div>',
      kaki: '<button class="btn btn-garis" data-aksi="salin">' + ikon('copy') + 'Salin nama</button>' + (bisa && !tadi ? '<button class="btn btn-primer" data-aksi="ingatkan">' + ikon('bell-ring') + 'Ingatkan yang belum</button>' : ''),
      aksi: { tab: function (b, e, m) { tab = b.dataset.v; $('#sg-baca', m.el).innerHTML = segmen(); $('#nm-baca', m.el).innerHTML = nama(); var a = $('#sg-baca .aktif', m.el); if (a) a.focus(); }, salin: function () { if (!bagi[tab].length) return Toast.info('Daftarnya kosong.'); salin(bagi[tab].map(function (x, i) { return (i + 1) + '. ' + x.nama + (x.departemen ? ', ' + x.departemen : ''); }).join('\n'), bagi[tab].length + ' nama disalin.'); },
        ingatkan: function (b, e, m) { sibuk(b, T('blast.ingatkan', { id: id })).then(function (r) { m.tutup(); Toast.sukses(r.dikirim + ' orang diingatkan' + (r.ditahan ? ' setelah jam tenang, pukul ' + r.ditahan : '') + (r.tanpa ? '. ' + r.tanpa + ' lainnya belum bisa dikirimi pesan' : '') + '.'); Router.muatUlang(); }, function (er) { Toast.galat(pesanGalat(er)); }); } } });
  }, function (e) { Toast.galat(pesanGalat(e)); });
}
Router.daftar('pengumuman', {
  judul: 'Kirim Pengumuman', kerangka: 'kartu', polling: true,
  muat: function () { return [['blast.list', {}], ['ref.data', {}]]; },
  render: function (ctx) {
    return ctx.data().then(function (h) {
      if (ctx.basi()) return;
      var d = h[0], ref = h[1], app = !!d.kanal.app, tulis = Sesi.bolehUbah('pengumuman', ['SUPERADMIN', 'HRD']);              // app: server 1.9.0 ke atas menyimpan pengumuman di aplikasi
      var kanalAktif = d.kanal.wa ? 'WA' : d.kanal.email ? 'EMAIL' : d.kanal.hp ? 'HP' : app ? 'APP' : 'WA', namaKanal = { WA: 'WhatsApp', EMAIL: 'Email', HP: 'Notifikasi HP', APP: 'Hanya di aplikasi' }, mati = function (k) { return d.kanal[k] ? '' : ' (nonaktif)'; };
      var pilihan = [{ id: 'WA', nama: 'WhatsApp' + mati('wa') }, { id: 'EMAIL', nama: 'Email' + mati('email') }].concat(d.kanal.hp === undefined ? [] : [{ id: 'HP', nama: 'Notifikasi HP' + mati('hp') }], app ? [{ id: 'APP', nama: 'Hanya di aplikasi, tanpa pesan' }] : []);
      var tenang = app && d.tenang.kini, ajak = app && ctx.q.untuk === 'belum_hp';
      var status = function (b) { return b.ditarik ? lencana('dibatalkan', 'Ditarik') : b.status === 'Selesai' ? lencana('valid', b.kanal === 'APP' ? 'Terbit' : 'Selesai') : b.status === 'Berjalan' ? lencana('menunggu', b.ditahan ? 'Menunggu ' + b.ditahan : 'Berjalan') : lencana('dibatalkan', b.status); };
      var baris = function (b) {
        var p = b.app ? (b.orang ? b.dibaca / b.orang : 0) : b.total ? (b.terkirim + b.gagal) / b.total : 0, kelola = b.kelola && tulis && !b.ditarik;
        var kirim = b.kanal === 'APP' ? '' : b.terkirim + ' dari ' + b.total + ' terkirim' + (b.gagal ? ', ' + b.gagal + ' gagal' : '');
        var tombol = (b.app ? '<button type="button" class="btn btn-kecil btn-garis" data-aksi="baca" data-id="' + b.id + '">' + ikon('users', 'ik-k') + 'Lihat nama</button>' : '') + (b.status === 'Berjalan' && tulis ? '<button type="button" class="btn btn-kecil btn-hantu" data-aksi="henti" data-id="' + b.id + '">Hentikan</button>' : '') + (kelola ? '<button type="button" class="btn btn-kecil btn-hantu" data-aksi="tarik" data-id="' + b.id + '" data-judul="' + esc(b.judul) + '">Tarik</button>' : '');
        return '<div class="riw-kabar"><div class="baris-antara"><b>' + esc(b.judul) + '</b>' + status(b) + '</div>' +
          '<p class="redup kecil">' + [esc(waktuIndo(b.tanggal)), esc(b.oleh), esc(namaKanal[b.kanal] || b.kanal), b.penting ? 'penting' : '', b.sasaran && b.sasaran.belum_hp ? 'untuk yang notifikasi HP-nya belum menyala' : '', kirim && '<span class="utuh">' + kirim + '</span>'].filter(Boolean).join(' · ') + '</p>' +
          (b.app ? '<div class="baca-kabar"><span><b>' + b.dibaca + '</b> dari ' + b.orang + (b.penting ? ' sudah konfirmasi' : ' sudah membaca') + '</span><div class="meter" aria-hidden="true"><i style="width:' + Math.round(p * 100) + '%;background:var(--sukses)"></i></div></div>' : '<div class="meter" aria-hidden="true"><i style="width:' + Math.round(p * 100) + '%;background:var(--sukses)"></i></div>') +
          (tombol ? '<div class="aksi-kotak">' + tombol + '</div>' : '') + '</div>';
      };
      var formulir = '<section class="kartu kartu-isi"><form id="f-blast"><div class="bidang"><label class="wajib">Judul</label><input class="input" name="judul" maxlength="120" placeholder="mis. Rapat bulanan"' + (ajak ? ' value="' + esc(AJAK_HP.judul) + '"' : '') + '></div>' +
        '<div class="bidang"><label class="wajib">Pesan</label><textarea class="textarea" name="pesan" rows="7" maxlength="2000" placeholder="Halo {nama}, …">' + (ajak ? esc(AJAK_HP.pesan) : '') + '</textarea><div class="bantu">{nama}, {institusi}, dan {link} terisi sendiri. Beri *bintang* untuk huruf tebal.</div></div>' +
        '<div class="kisi-2"><div class="bidang" style="grid-column:1/-1"><label>' + (app ? 'Kirim pesan lewat' : 'Kanal') + '</label><select class="select" name="kanal">' + opsiSelect(pilihan, ajak && kanalAktif === 'HP' ? 'APP' : kanalAktif) + '</select>' + (app ? '<div class="bantu">Isi lengkapnya selalu tersimpan di menu Pengumuman setiap karyawan.</div>' : '') + '</div>' +
        '<div class="bidang"><label>Peran</label><select class="select" name="role">' + opsiSelect(ref.peran, '', 'Semua peran') + '</select></div><div class="bidang"><label>Departemen</label><select class="select" name="id_departemen">' + opsiSelect(ref.departemen, '', 'Semua') + '</select></div>' +
        '<div class="bidang"><label>Cabang</label><select class="select" name="id_cabang">' + opsiSelect(ref.cabang, '', 'Semua') + '</select></div><div class="bidang" data-bertahap><label>Dikirim per menit</label><select class="select" name="ukuran_batch"><option>10</option><option selected>20</option><option>50</option></select></div>' +
        '<div class="bidang" data-wa style="grid-column:1/-1"><label>Jeda antar pesan WhatsApp (detik)</label><input class="input" type="number" min="3" max="8" name="jeda_detik" value="5"></div></div>' +
        (app ? '<div class="pilih-kabar">' + (d.kanal.hp ? '<label class="centang" data-bukan-hp><input type="checkbox" name="belum_hp"' + (ajak ? ' checked' : '') + '><span>Hanya yang belum menyalakan notifikasi HP</span></label>' : '') +
          '<label class="centang"><input type="checkbox" name="penting"><span>Penting, minta konfirmasi<br><span class="redup kecil">Karyawan harus menekan “Saya sudah membaca”.</span></span></label>' +
          (tenang ? '<label class="centang" data-pesan><input type="checkbox" name="mendesak"><span>Mendesak, kirim sekarang juga<br><span class="redup kecil">Sedang jam tenang. Tanpa ini, pesannya dikirim pukul ' + esc(tenang) + '.</span></span></label>' : '') + '</div>' : '') +
        '<div class="info-kotak" id="est" aria-live="polite" style="margin-bottom:14px"></div><button class="btn btn-primer btn-blok" data-sibuk="Menyimpan…">' + ikon('send') + '<span id="lb-kirim">Kirim pengumuman</span></button></form></section>';
      ctx.el.innerHTML = '<div class="kepala-hal"><div><h1>Kirim Pengumuman</h1><p>' + (app ? 'Tersimpan di aplikasi, lengkap dengan siapa yang sudah membaca' : 'Kirim pesan ke banyak karyawan sekaligus') + '</p></div></div>' +
        (!app && !d.kanal.wa && !d.kanal.email && !d.kanal.hp ? '<div class="peringatan-kotak">' + ikon('alert-triangle') + '<div>Belum ada kanal aktif. Aktifkan salah satu di pengaturan notifikasi.<div style="margin-top:8px"><a class="btn btn-kecil btn-garis" href="#/pengaturan">Buka Pengaturan</a></div></div></div>' : '') +
        '<div class="kisi ' + (tulis ? 'k-kabar' : '') + '">' + (tulis ? formulir : '') + '<section class="kartu"><div class="kartu-kepala"><h2>Riwayat pengumuman</h2></div><div class="daftar">' + (d.daftar.length ? d.daftar.map(baris).join('') : kosong('megaphone', 'Belum ada pengumuman', 'Pengumuman yang dikirim akan tampil di sini' + (app ? ', beserta siapa yang sudah membacanya.' : ' beserta progresnya.'))) + '</div></section></div>';
      ctx.aksi({
        baca: function (b) { lihatPembaca(b, b.dataset.id); }, 'belum-hp': function (b) { lihatBelumHp(b); },
        henti: function (b) { konfirmasi('Hentikan pengiriman?', 'Pesan yang belum terkirim dibatalkan.' + (app ? ' Isinya tetap tampil di aplikasi. Untuk menghilangkannya juga, pilih Tarik.' : ''), { label: 'Hentikan', bahaya: true }).then(function (y) { if (y) sibuk(b, T('blast.hentikan', { id: b.dataset.id })).then(function () { Toast.sukses('Pengiriman dihentikan.'); Router.muatUlang(); }, function (e) { Toast.galat(pesanGalat(e)); }); }); },
        tarik: function (b) { konfirmasi('Tarik pengumuman ini?', '<b>' + esc(b.dataset.judul) + '</b> tidak lagi tampil di aplikasi karyawan. Pesan yang sudah sampai di WhatsApp, email, atau layar HP tidak bisa ditarik.', { label: 'Tarik', bahaya: true }).then(function (y) { if (y) sibuk(b, T('blast.tarik', { id: b.dataset.id })).then(function (r) { Toast.sukses('Pengumuman ditarik' + (r.dihentikan ? ', pengirimannya dihentikan' : '') + '.'); Router.muatUlang(); }, function (e) { Toast.galat(pesanGalat(e)); }); }); }
      });
      var f = $('#f-blast', ctx.el); if (!f) return;
      var cocok = function (v) { return d.penerima.filter(function (p) { return (!v.role || p.role === v.role) && (!v.id_departemen || p.id_departemen === v.id_departemen) && (!v.id_cabang || p.id_cabang === v.id_cabang) && (!v.belum_hp || !p.layar); }); };
      var jumlah = function (v) { return v.kanal === 'APP' ? 0 : cocok(v).filter(function (p) { return !p.optout && (v.kanal === 'HP' ? p.layar : v.kanal === 'WA' ? p.hp && p.wa !== 'Tidak Terdaftar' : p.email); }).length; };
      // Lama kirim: tiap menit satu batch dilepas; untuk WA, Fonnte memberi jeda per pesan, jadi yang lebih lama yang menentukan.
      var estimasiMenit = function (n, v) { if (v.kanal === 'HP') return Math.max(1, Math.ceil(n / 100)); var batch = Math.ceil(n / (+v.ukuran_batch || 20)), jeda = Math.max(3, Math.min(8, +v.jeda_detik || 5)); return Math.max(1, batch, v.kanal === 'EMAIL' ? 0 : Math.ceil(n * jeda / 60)); };
      var isian = function () { var v = bacaForm(f); if (v.kanal === 'HP') v.belum_hp = false; return v; };
      var hitung = function () {
        var v = isian(), n = jumlah(v), orang = cocok(v).filter(function (p) { return !p.saya; }), redup = orang.filter(function (p) { return !p.layar; }).length, sembunyi = function (s, ya) { $$(s, f).forEach(function (e) { e.hidden = ya; }); };
        sembunyi('[data-bertahap]', v.kanal === 'HP' || v.kanal === 'APP'); sembunyi('[data-wa]', v.kanal !== 'WA'); sembunyi('[data-bukan-hp]', v.kanal === 'HP'); sembunyi('[data-pesan]', v.kanal === 'APP');
        $('#lb-kirim', f).textContent = v.kanal === 'APP' ? 'Terbitkan di aplikasi' : 'Kirim pengumuman';
        var lama = n ? ' · selesai ±' + estimasiMenit(n, v) + ' menit' : '';
        $('#est', f).innerHTML = ikon('users') + '<div>' + (app ? '<b>Tampil di aplikasi untuk ' + orang.length + ' orang.</b>' + (v.kanal === 'APP' ? ' Tanpa pesan, jadi baru terlihat saat aplikasi dibuka.' : '<br>' + n + ' orang juga menerima ' + { WA: 'WhatsApp', EMAIL: 'email', HP: 'notifikasi HP' }[v.kanal] + (tenang && !v.mendesak ? ', dikirim pukul ' + esc(tenang) : lama) + '.') +
          (v.kanal === 'HP' && redup ? ' <button type="button" class="tautan-tombol" data-aksi="belum-hp">' + redup + ' orang belum menyalakannya</button>' : '') : '<b>' + n + ' penerima</b>' + lama + (v.kanal === 'HP' ? ', hanya yang sudah menyalakan notifikasi di HP-nya' : '')) + '</div>';
      };
      hitung(); f.addEventListener('change', hitung); f.addEventListener('input', debounce(hitung, 200)); if (ajak || !app) f.dataset.ubah = ajak ? '1' : ''; if (!f.dataset.ubah) delete f.dataset.ubah;
      f.addEventListener('input', function () { f.dataset.ubah = '1'; });                                        // penyegaran berkala tidak menghapus tulisan yang belum dikirim
      f.addEventListener('submit', function (e) { e.preventDefault(); var v = isian(), n = jumlah(v), orang = cocok(v).filter(function (p) { return !p.saya; }).length; v.sasaran = { role: v.role, id_departemen: v.id_departemen, id_cabang: v.id_cabang, belum_hp: v.belum_hp || undefined }; delete v.belum_hp;
        if (!v.judul || v.pesan.trim().length < 5) return tampilGalat(f, { message: 'Judul dan pesan perlu diisi.', fields: Object.assign({}, v.judul ? {} : { judul: 'Wajib diisi.' }, v.pesan.trim().length < 5 ? { pesan: 'Minimal 5 karakter.' } : {}) });
        var lewat = { WA: 'WhatsApp', EMAIL: 'email', HP: 'notifikasi HP' }[v.kanal];
        konfirmasi(v.kanal === 'APP' ? 'Terbitkan pengumuman?' : 'Kirim pengumuman?', app ? 'Tampil di aplikasi untuk <b>' + orang + ' orang</b>' + (lewat ? ', dan <b>' + n + '</b> di antaranya menerima ' + lewat + (tenang && !v.mendesak ? ' pukul ' + esc(tenang) : '') : '') + '. Pastikan isinya sudah benar.' : 'Pesan akan dikirim ke semua penerima yang cocok lewat ' + lewat + '. Pastikan isi pesan sudah benar.', { label: v.kanal === 'APP' ? 'Terbitkan' : 'Kirim' }).then(function (y) {
          if (!y) return; sibuk($('button.btn-primer', f), T('blast.buat', v)).then(function (r) {
            delete f.dataset.ubah; Toast.sukses(r.orang === undefined ? r.total + ' pesan masuk antrean.' : 'Terbit untuk ' + r.orang + ' orang' + (r.total ? '. ' + r.total + ' pesan ' + (r.ditahan ? 'dikirim pukul ' + r.ditahan : 'masuk antrean') : '') + '.');
            if (ctx.q.untuk) Router.ke('#/pengumuman'); else Router.muatUlang(); }, function (er) { tampilGalat(f, er); }); }); });
    });
  }
});

/* ============================================================
   PENGATURAN: kebijakan · notifikasi · sistem
   ============================================================ */
/* Label pengaturan; dipakai juga untuk menerjemahkan isi audit log */
var LABEL_SET = { NAMA_PERUSAHAAN: 'Nama perusahaan', MULAI_PAKAI: 'Mulai dipakai sejak', WAJAH_AMBANG: 'Ambang kecocokan wajah', WAJAH_AMBANG_TANDAI: 'Ambang tandai wajah', GPS_AKURASI_MAKS: 'Akurasi GPS maksimum (m)', JAM_SELISIH_MAKS: 'Toleransi selisih jam HP (detik)', ABSEN_OFFLINE: 'Boleh absen tanpa sinyal', OFFLINE_TINJAU: 'Absen tanpa sinyal ditinjau HRD', OFFLINE_MAKS_JAM: 'Batas mengirim absen tanpa sinyal (jam)',
  BUKA_SEBELUM_MENIT: 'Absen dibuka sebelum jam masuk (menit)', PERANGKAT_WAJIB_SETUJU: 'Perangkat pertama wajib disetujui', ABSEN_SEMUA_CABANG: 'Boleh absen di semua cabang', SKOR_TANDAI: 'Skor risiko untuk ditandai',
  OWNER_AMBANG_CUTI_HARI: 'Cuti > (hari) perlu Owner', OWNER_AMBANG_LEMBUR_JAM: 'Lembur > (jam) perlu Owner', JATAH_CUTI_TAHUNAN: 'Jatah cuti tahunan (hari)', CUTI_BAWA_MAKS: 'Sisa cuti yang boleh dibawa (hari)', CUTI_BAWA_SAMPAI: 'Sisa cuti dipakai paling lambat', SAKIT_LAMPIRAN_HARI: 'Surat dokter wajib mulai (hari)',
  LEMBUR_MAKS_HARI: 'Batas lembur per hari (jam)', LEMBUR_MAKS_MINGGU: 'Batas lembur per minggu (jam)', LEMBUR_LIBUR_DIBATASI: 'Lembur hari libur ikut dibatasi', KOREKSI_MAKS_HARI: 'Koreksi absen paling lama (hari ke belakang)', KOREKSI_MAKS_BULAN: 'Koreksi absen per bulan (kali)',
  KONTRAK_INGAT_HARI: 'Pengingat kontrak berakhir (hari sebelumnya)', MODUL_DOKUMEN: 'Pakai menu Dokumen', DOKUMEN_WAJIB: 'Yang wajib dilengkapi karyawan', DOKUMEN_INGAT_HARI: 'Pengingat masa berlaku habis (hari sebelumnya)', MODUL_PERINGATAN: 'Pakai menu Surat peringatan', SP_BERLAKU_BULAN: 'Lama surat peringatan berlaku (bulan)', SP_NOMOR: 'Pola nomor surat peringatan', MODUL_PINJAMAN: 'Pakai menu Pinjaman', PINJAMAN_AJUKAN: 'Karyawan boleh mengajukan sendiri', PINJAMAN_MAKS_GAJI: 'Pinjaman paling banyak (kali gaji sebulan)', PINJAMAN_MAKS_KALI: 'Cicilan paling lama (kali)', PINJAMAN_MASA_KERJA: 'Masa kerja paling sedikit (bulan)', PINJAMAN_SATU: 'Satu pinjaman sekaligus', OWNER_AMBANG_PINJAMAN: 'Pinjaman di atas nominal ini perlu Owner', RETENSI_FOTO_BULAN: 'Retensi foto bukti (bulan)', BACKUP_SIMPAN: 'Jumlah salinan backup',
  MODUL_ISTIRAHAT: 'Karyawan mencatat istirahat', ISTIRAHAT_MENIT: 'Jatah istirahat sehari (menit)', ISTIRAHAT_JUMAT_MENIT: 'Jatah istirahat hari Jumat (menit)', ISTIRAHAT_TOLERANSI: 'Toleransi istirahat (menit)', ISTIRAHAT_INGAT_MENIT: 'Pengingat sebelum istirahat habis (menit)', ISTIRAHAT_LOKASI: 'Istirahat diakhiri di area kantor',
  TUKAR_SHIFT: 'Karyawan boleh mengajukan tukar shift', TUKAR_CAKUPAN: 'Boleh bertukar dengan', TUKAR_SEPEKAN: 'Hari pengganti di minggu yang sama', TUKAR_JEDA_JAM: 'Jeda istirahat antar-shift (jam)', TUKAR_MAKS_BULAN: 'Tukar shift per bulan (kali)',
  IZIN_JAM_MAKS: 'Izin per jam paling lama (jam)', MODUL_KUNJUNGAN: 'Pakai menu Kunjungan', KUNJUNGAN_FOTO: 'Foto wajib saat mulai kunjungan', MODUL_KLAIM: 'Pakai menu Klaim biaya', KLAIM_MAKS_HARI: 'Batas mengajukan klaim (hari)', KLAIM_BUKTI_MULAI: 'Nota wajib mulai nominal',
  OWNER_AMBANG_KLAIM: 'Klaim di atas nominal ini perlu Owner', KLAIM_LEWAT_GAJI: 'Klaim dibayar bersama gaji', MODUL_GAJI: 'Pakai menu Penggajian dan Slip gaji', GAJI_TUTUP_BUKU: 'Tanggal tutup buku absensi', GAJI_HARI_PEMBAGI: 'Pembagi upah sehari (hari)', GAJI_POTONG_ALPA: 'Potong upah bila alpa', GAJI_POTONG_IZIN: 'Potong upah untuk izin pribadi',
  DENDA_TERLAMBAT: 'Denda tiap kali terlambat', GAJI_SETUJU_OWNER: 'Slip gaji perlu persetujuan Owner', LEMBUR_DASAR_75: 'Dasar lembur paling sedikit 75% upah', HARIAN_BAYAR_SAKIT_CUTI: 'Pekerja harian dibayar saat sakit dan cuti',
  PPH21_AKTIF: 'Hitung PPh 21 otomatis', NPWP_PERUSAHAAN: 'NPWP perusahaan', NITKU_PERUSAHAAN: 'NITKU tempat kerja', NPP_BPJS_TK: 'NPP BPJS Ketenagakerjaan', KODE_BU_BPJS_KES: 'Kode badan usaha BPJS Kesehatan', BPJS_KES_PERSEN: 'BPJS Kesehatan, bagian karyawan (%)', BPJS_KES_PERUSAHAAN: 'BPJS Kesehatan, bagian perusahaan (%)', BPJS_KES_BATAS: 'Batas upah BPJS Kesehatan', BPJS_JHT_PERSEN: 'Jaminan Hari Tua, bagian karyawan (%)', BPJS_JHT_PERUSAHAAN: 'Jaminan Hari Tua, bagian perusahaan (%)',
  BPJS_JP_PERSEN: 'Jaminan Pensiun, bagian karyawan (%)', BPJS_JP_PERUSAHAAN: 'Jaminan Pensiun, bagian perusahaan (%)', BPJS_JP_BATAS: 'Batas upah Jaminan Pensiun', BPJS_JKK_PERSEN: 'Jaminan Kecelakaan Kerja (%)', BPJS_JKM_PERSEN: 'Jaminan Kematian (%)',
  JAM_PENGINGAT: 'Pengingat absen masuk (jam)', PENGINGAT_MASUK_MENIT: 'Pengingat absen masuk (menit setelah jam masuk)', SETUJU_INGAT_HARI: 'Ingatkan atasan yang belum memutuskan (hari kerja)', SETUJU_HRD_HARI: 'Beri tahu HRD bila tetap tertahan (hari kerja)', PENGINGAT_PULANG_MENIT: 'Pengingat absen pulang (menit setelah jam pulang)', LUPA_SANDI: 'Karyawan bisa membuat sandi baru sendiri', APP_URL: 'Alamat aplikasi (untuk tautan pesan)', KEEP_WARM: 'Hangatkan cache tiap menit' };
var GRUP_SET = [['Umum', ['NAMA_PERUSAHAAN', 'MULAI_PAKAI', 'APP_URL']], ['Lokasi & waktu', ['GPS_AKURASI_MAKS', 'ABSEN_SEMUA_CABANG', 'JAM_SELISIH_MAKS', 'BUKA_SEBELUM_MENIT']], ['Pengingat & lupa sandi', ['JAM_PENGINGAT', 'PENGINGAT_MASUK_MENIT', 'PENGINGAT_PULANG_MENIT', 'SETUJU_INGAT_HARI', 'SETUJU_HRD_HARI', 'LUPA_SANDI']]     /* JAM_PENGINGAT hanya ada di server sebelum 1.8.1 */, ['Absen istirahat', ['MODUL_ISTIRAHAT', 'ISTIRAHAT_MENIT', 'ISTIRAHAT_JUMAT_MENIT', 'ISTIRAHAT_TOLERANSI', 'ISTIRAHAT_INGAT_MENIT', 'ISTIRAHAT_LOKASI']], ['Absen tanpa sinyal', ['ABSEN_OFFLINE', 'OFFLINE_TINJAU', 'OFFLINE_MAKS_JAM']], ['Verifikasi wajah & risiko', ['WAJAH_AMBANG', 'WAJAH_AMBANG_TANDAI', 'SKOR_TANDAI', 'PERANGKAT_WAJIB_SETUJU']],
  ['Cuti tahunan & izin', ['JATAH_CUTI_TAHUNAN', 'CUTI_BAWA_MAKS', 'CUTI_BAWA_SAMPAI', 'SAKIT_LAMPIRAN_HARI', 'IZIN_JAM_MAKS']], ['Lembur', ['LEMBUR_MAKS_HARI', 'LEMBUR_MAKS_MINGGU', 'LEMBUR_LIBUR_DIBATASI']],
  ['Tukar shift', ['TUKAR_SHIFT', 'TUKAR_CAKUPAN', 'TUKAR_SEPEKAN', 'TUKAR_JEDA_JAM', 'TUKAR_MAKS_BULAN']], ['Koreksi absen & kontrak', ['KOREKSI_MAKS_HARI', 'KOREKSI_MAKS_BULAN', 'KONTRAK_INGAT_HARI']], ['Dokumen & kontak darurat', ['MODUL_DOKUMEN', 'DOKUMEN_INGAT_HARI', 'DOKUMEN_WAJIB']], ['Surat peringatan', ['MODUL_PERINGATAN', 'SP_BERLAKU_BULAN', 'SP_NOMOR']], ['Persetujuan Owner', ['OWNER_AMBANG_CUTI_HARI', 'OWNER_AMBANG_LEMBUR_JAM', 'OWNER_AMBANG_KLAIM', 'OWNER_AMBANG_PINJAMAN']],
  ['Kunjungan & klaim biaya', ['MODUL_KUNJUNGAN', 'KUNJUNGAN_FOTO', 'MODUL_KLAIM', 'KLAIM_LEWAT_GAJI', 'KLAIM_MAKS_HARI', 'KLAIM_BUKTI_MULAI']],
  ['Penggajian', ['MODUL_GAJI', 'GAJI_SETUJU_OWNER', 'GAJI_TUTUP_BUKU', 'GAJI_HARI_PEMBAGI', 'GAJI_POTONG_ALPA', 'GAJI_POTONG_IZIN', 'HARIAN_BAYAR_SAKIT_CUTI', 'DENDA_TERLAMBAT', 'LEMBUR_DASAR_75']],
  ['Pinjaman karyawan', ['MODUL_PINJAMAN', 'PINJAMAN_AJUKAN', 'PINJAMAN_SATU', 'PINJAMAN_MAKS_GAJI', 'PINJAMAN_MAKS_KALI', 'PINJAMAN_MASA_KERJA']], ['BPJS dan pajak', ['BPJS_KES_PERSEN', 'BPJS_KES_PERUSAHAAN', 'BPJS_JHT_PERSEN', 'BPJS_JHT_PERUSAHAAN', 'BPJS_JP_PERSEN', 'BPJS_JP_PERUSAHAAN', 'BPJS_JKK_PERSEN', 'BPJS_JKM_PERSEN', 'BPJS_KES_BATAS', 'BPJS_JP_BATAS', 'PPH21_AKTIF']], ['Nomor perusahaan untuk lapor', ['NPWP_PERUSAHAAN', 'NITKU_PERUSAHAAN', 'NPP_BPJS_TK', 'KODE_BU_BPJS_KES']], ['Data & sistem', ['RETENSI_FOTO_BULAN', 'BACKUP_SIMPAN', 'KEEP_WARM']]];
var SET_RP = /^(KLAIM_BUKTI_MULAI|OWNER_AMBANG_KLAIM|OWNER_AMBANG_PINJAMAN|DENDA_TERLAMBAT|BPJS_KES_BATAS|BPJS_JP_BATAS)$/;    // pengaturan berupa nominal rupiah
var SET_PILIH = { TUKAR_CAKUPAN: [{ id: 'jabatan', nama: 'Jabatan dan departemen yang sama' }, { id: 'departemen', nama: 'Satu departemen' }, { id: 'cabang', nama: 'Siapa saja di cabang yang sama' }] };    // pilihan selain ya/tidak
var SET_PERSEN = /^BPJS_.*(PERSEN|PERUSAHAAN)$/;    // ditulis dengan koma: 0,24
/* angka umum untuk mulai; tiap perusahaan mencocokkannya dengan surat dari BPJS (JKK menurut tingkat risiko usaha) */
var BPJS_UMUM = { BPJS_KES_PERSEN: '1', BPJS_KES_PERUSAHAAN: '4', BPJS_KES_BATAS: '12000000', BPJS_JHT_PERSEN: '2', BPJS_JHT_PERUSAHAAN: '3,7', BPJS_JP_PERSEN: '1', BPJS_JP_PERUSAHAAN: '2', BPJS_JP_BATAS: '11086300', BPJS_JKK_PERSEN: '0,24', BPJS_JKM_PERSEN: '0,3' };
Router.daftar('pengaturan', {
  judul: 'Pengaturan', kerangka: 'kartu',
  // _fresh: daftar backup tidak ikut penanda perubahan data di server, tanpa ini backup baru tampak hilang sampai 5 menit
  muat: function () { return [['set.get', { _fresh: true }], ['notif.get', {}]]; },
  render: function (ctx) {
    var st = ctx.st; st.tab = st.tab || 'kebijakan'; var sa = Sesi.bolehUbah('pengaturan', ['SUPERADMIN']);
    return ctx.data().then(function (h) {
      if (ctx.basi()) return;
      var s = h[0], n = h[1], v = s.nilai, isi = '';
      // server lama tidak mengirim semua pengaturan: yang tidak ada dilewati, kelompok yang kosong tidak ditampilkan
      var persen = function (k, x) { return SET_PERSEN.test(k) ? String(x.nilai).replace('.', ',') : x.nilai; }, ya = function (x) { return /^(ya|tidak|on|off)$/.test(x.nilai); }, bantu = function (x) { return x === v.TUKAR_CAKUPAN ? 'Selalu di cabang yang sama.' : esc(x.ket.replace(/^ya = /, 'Bila ya, ').replace(/^on = /, 'Bila aktif, ')); };
      var namaWajib = function (id) { return id === 'kontak' ? 'Kontak darurat' : ((s.jenisDokumen || []).filter(function (j) { return j.id === id; })[0] || { n: id }).n; }, bersih = function (x) { return x.nilai === '-' ? '' : x.nilai; };
      var bidang = function (k) { var x = v[k]; if (!x) return '';
        if (k === 'DOKUMEN_WAJIB') return '<fieldset class="bidang bidang-penuh"><legend class="label">' + esc(LABEL_SET[k]) + '</legend><div class="grup-wajib">' + (s.jenisDokumen || []).map(function (j) { return j.id; }).filter(function (id) { return id !== 'lainnya'; }).concat('kontak').map(function (id) { return '<label class="centang"><input type="checkbox" name="DOKUMEN_WAJIB" data-wj value="' + id + '"' + (x.nilai.split(',').indexOf(id) > -1 ? ' checked' : '') + '><span>' + esc(namaWajib(id)) + '</span></label>'; }).join('') + '</div><div class="bantu">' + bantu(x) + '</div></fieldset>';
        if (k === 'DOKUMEN_INGAT_HARI') x = { nilai: bersih(x), ket: x.ket.replace('Tanda hubung (-)', 'Kosong') };
        return '<div class="bidang"><label>' + esc(LABEL_SET[k] || k) + '</label>' + (ya(x) || SET_PILIH[k] ? '<select class="select" name="' + k + '">' + opsiSelect(SET_PILIH[k] ? SET_PILIH[k] : k === 'KEEP_WARM' ? [{ id: 'on', nama: 'Aktif' }, { id: 'off', nama: 'Mati' }] : [{ id: 'ya', nama: 'Ya' }, { id: 'tidak', nama: 'Tidak' }], x.nilai) + '</select>'
          : SET_RP.test(k) ? isianRp(k, +x.nilai || 0) : '<input class="input" name="' + k + '" value="' + esc(persen(k, x)) + '"' + (k === 'JAM_PENGINGAT' ? ' type="time"' : k === 'MULAI_PAKAI' ? ' type="date"' : /^(NPWP|NITKU)_/.test(k) ? ' inputmode="numeric"' : /^[\d.]+$/.test(x.nilai) && !/^(NPP|KODE_BU)_/.test(k) ? ' inputmode="decimal"' : '') + '>') + '<div class="bantu">' + bantu(x) + '</div></div>'; };
      var baca = function (label, ket, nilai) { return '<div><dt>' + esc(label) + '<small>' + ket + '</small></dt><dd>' + nilai + '</dd></div>'; };
      var barisBaca = function (k) { var x = v[k]; return x ? baca(LABEL_SET[k] || k, bantu(x), bersih(x) === '' ? '<span class="redup">' + (x.nilai ? 'Tidak ada' : 'Belum diisi') + '</span>' : k === 'DOKUMEN_WAJIB' ? esc(x.nilai.split(',').map(namaWajib).join(', ')) : k === 'MULAI_PAKAI' ? tglIndo(x.nilai, true) : SET_RP.test(k) ? rp(x.nilai) : SET_PERSEN.test(k) ? esc(persen(k, x)) + '%' : esc(SET_PILIH[k] ? (SET_PILIH[k].filter(function (o) { return o.id === x.nilai; })[0] || { nama: x.nilai }).nama : { ya: 'Ya', tidak: 'Tidak', on: 'Aktif', off: 'Mati' }[x.nilai] || x.nilai)) : ''; };
      var ketCuti = function (c) { return (c.hukum ? 'Menurut UU: ' + c.hukum + ' hari' : '') + (c.dasar ? ' (' + esc(c.dasar) + ')' : '') + (c.catatan ? '. ' + esc(c.catatan) : ''); }, satuan = function (c) { return c.satuan === 'kalender' ? ' hari kalender' : ' hari kerja'; };
      var bagian = function (judul, isiB, ket) { return isiB ? '<section class="kartu kartu-isi" style="margin-bottom:16px"><h2 style="margin-bottom:' + (ket ? 6 : 14) + 'px">' + judul + '</h2>' + (ket ? '<p class="redup kecil" style="margin-bottom:14px">' + ket + '</p>' : '') + (sa ? '<div class="kisi-2">' + isiB + '</div>' : '<dl class="set-baca">' + isiB + '</dl>') + '</section>' : ''; };
      var cutiK = s.cutiKhusus || [], ketKhusus = 'Boleh lebih besar dari undang-undang, tidak boleh lebih kecil. Cuti ini tidak mengurangi cuti tahunan. Melahirkan (3 bulan, bisa ditambah 3 bulan) mengikuti UU dan tidak diatur di sini.';
      if (st.tab === 'kebijakan') isi = (sa ? '<form id="f-set" novalidate>' : '') + GRUP_SET.map(function (g) { return bagian(g[0], g[1].map(sa ? bidang : barisBaca).join(''), g[0] === 'BPJS dan pajak' && v.BPJS_JKK_PERSEN && sa ? 'Cocokkan dengan surat dari BPJS dan bagian keuangan Anda. JKK berbeda menurut risiko usaha, mulai 0,24%. <button type="button" class="tautan-tombol" data-aksi="bpjs-umum">Isi angka umum</button>' : ''); }).join('') +
        bagian('Jatah cuti khusus', cutiK.map(function (c) { return sa ? '<div class="bidang"><label>' + esc(c.id) + ' (' + satuan(c).trim() + ')</label><input class="input" type="number" min="' + (c.hukum || 1) + '" max="180" data-ck="' + esc(c.id) + '" name="CK ' + esc(c.id) + '" value="' + c.nilai + '"><div class="bantu">' + ketCuti(c) + '</div></div>' : baca(c.id, ketCuti(c), c.nilai + satuan(c)); }).join(''), ketKhusus) +
        (sa ? bilahSimpan() + '</form>' : '');
      var saklar = function (nama, on) { return sa ? '<span class="saklar"><input type="checkbox" name="' + nama + '" ' + (on ? 'checked' : '') + '><span></span></span>' : lencana(on ? 'valid' : 'nonaktif', on ? 'Aktif' : 'Mati'); };
      var adaHp = n.hp_aktif !== undefined;                 // server sebelum 1.8.0 belum mengenal notifikasi HP
      var kanal = function (e, k, nama) { return '<td>' + (e[k] === null ? '<span class="kanal-baca redup-2" title="Pesan ini memuat kata sandi, jadi tidak dikirim lewat HP"><span class="saat-sempit">' + nama + '</span><span aria-hidden="true">–</span><span class="sr">Tidak dikirim lewat ' + nama + ' karena memuat kata sandi</span></span>' : sa ? '<label class="kotak-sentuh"><input type="checkbox" data-ev="' + e.id + '" data-k="' + k + '" ' + (e[k] ? 'checked' : '') + ' aria-label="' + nama + ' untuk ' + esc(e.label) + '"><span class="saat-sempit">' + nama + '</span></label>' : '<span class="kanal-baca"><span class="saat-sempit">' + nama + '</span>' + (e[k] ? '<span style="color:var(--sukses)">' + ikon('check', 'ik-k') + '</span><span class="sr">Dikirim</span>' : '<span class="redup-2" aria-hidden="true">–</span><span class="sr">Tidak dikirim</span>') + '</span>') + '</td>'; };
      var namaKanal = function (k) { return { WA: 'WhatsApp', EMAIL: 'Email', HP: 'Notifikasi HP' }[k] || esc(k); };
      var namaKejadian = function (id) { var e = n.kejadian.filter(function (x) { return x.id === id; })[0]; return e ? e.label : id; }, statusAntre = function (r) { return lencana(r.status === 'Terkirim' ? 'valid' : r.status === 'Antri' ? 'menunggu' : 'ditolak', r.tahan ? 'Menunggu ' + r.tahan : r.status); };
      if (st.tab === 'notifikasi') isi = '<form id="f-notif"><section class="kartu kartu-isi" style="margin-bottom:16px"><h2 style="margin-bottom:14px">Saklar utama</h2>' +
        (adaHp ? '<label class="baris-antara" style="margin-bottom:12px"><span><b>Notifikasi HP</b><br><span class="redup kecil">Gratis, muncul di layar HP. ' + (n.hp.menyala ? n.hp.menyala + ' dari ' + n.hp.karyawan + ' karyawan sudah menyalakannya' : 'Belum ada karyawan yang menyalakannya') + ' di menu Profil.' + (n.tenang && n.hp.menyala < n.hp.karyawan ? ' <button type="button" class="tautan-tombol" data-aksi="belum-hp">Lihat yang belum</button>' : '') + '</span></span>' + saklar('hp_aktif', n.hp_aktif) + '</label>' : '') +
        '<label class="baris-antara" style="margin-bottom:12px"><span><b>WhatsApp (Fonnte)</b><br><span class="redup kecil">Token: ' + (n.token.ada ? esc(n.token.samar) : 'belum diisi') + '</span></span>' + saklar('wa_aktif', n.wa_aktif) + '</label>' +
        '<label class="baris-antara"><span><b>Email (Gmail)</b><br><span class="redup kecil">Sisa kuota hari ini: ' + n.kuotaEmail + ' email</span></span>' + saklar('email_aktif', n.email_aktif) + '</label>' +
        (adaHp ? '<hr class="pemisah"><label class="baris-antara"><span><b>Hemat kuota WhatsApp</b><br><span class="redup kecil">Pesan WhatsApp tidak dikirim ke karyawan yang HP-nya sudah menerima notifikasi yang sama.</span></span>' + saklar('hp_hemat', n.hp_hemat) + '</label>' : '') +
        (n.tenang ? '<hr class="pemisah"><label class="baris-antara"><span><b>Jam tenang</b><br><span class="redup kecil">Kabar yang tidak mendesak ditahan dulu, lalu dikirim setelah jam ini selesai. Pengingat absen tetap dikirim saat itu juga.' + (sa ? '' : ' Berlaku pukul ' + esc(n.tenang.mulai) + ' sampai ' + esc(n.tenang.selesai) + '.') + '</span></span>' + saklar('tenang', n.tenang.aktif) + '</label>' +
          (sa ? '<div class="jam-tenang" id="jam-tenang"' + (n.tenang.aktif ? '' : ' hidden') + '><div class="bidang"><label>Mulai</label><input class="input" type="time" name="tenang_mulai" value="' + esc(n.tenang.mulai) + '"></div><div class="bidang"><label>Selesai</label><input class="input" type="time" name="tenang_selesai" value="' + esc(n.tenang.selesai) + '"></div></div>' : '') : '') +
        (sa ? '<hr class="pemisah"><div class="bidang"><label>Token Fonnte</label><input class="input" name="token" type="password" autocomplete="off" placeholder="' + (n.token.ada ? 'Kosongkan bila tidak diubah' : 'Tempel token dari dashboard Fonnte') + '"><div class="bantu">Disimpan di Script Properties (tidak di spreadsheet), hanya tampil tersamar. Isi <code>__HAPUS__</code> untuk menghapus.</div></div>' : '') + '</section>' +
        '<section class="kartu" style="margin-bottom:16px"><div class="kartu-kepala"><h2>Kejadian & template pesan</h2></div><div class="tbl-bungkus"><table class="tbl matriks tbl-kejadian' + (adaHp ? ' kanal-tiga' : '') + '"><thead><tr><th>Kejadian</th>' + (adaHp ? '<th>HP</th>' : '') + '<th>WA</th><th>Email</th><th></th></tr></thead><tbody>' +
        n.kejadian.map(function (e) { return '<tr><td><b>' + esc(e.label) + '</b><div class="redup-2 kecil saat-lebar">' + esc(e.id) + '</div>' + (e.mendesak && n.tenang && n.tenang.aktif ? '<div class="redup kecil">Juga dikirim saat jam tenang</div>' : '') + '</td>' + (adaHp ? kanal(e, 'hp', 'HP') : '') + kanal(e, 'wa', 'WhatsApp') + kanal(e, 'email', 'Email') +
          '<td>' + (sa ? '<button type="button" class="btn btn-kecil btn-hantu" data-aksi="tpl" data-ev="' + e.id + '" aria-label="Template ' + esc(e.label) + '"><span class="saat-lebar">' + ikon('pencil', 'ik-k') + '</span>Template</button>' : '') + '</td></tr>'; }).join('') + '</tbody></table></div></section>' +
        (sa ? bilahSimpan('Simpan notifikasi') : '') + '</form>' +
        (sa ? '<section class="kartu kartu-isi" style="margin-bottom:16px"><h2 style="margin-bottom:12px">Uji & validasi</h2><div class="baris baris-wrap rentang-hp"><select class="select" style="width:auto" id="uji-kanal"><option value="WA">WhatsApp</option><option value="EMAIL">Email</option></select><input class="input" style="flex:1 1 160px;min-width:0" id="uji-tujuan" placeholder="0812… atau email"><button class="btn btn-garis" data-aksi="uji">' + ikon('send') + 'Kirim uji</button><button class="btn btn-garis" data-aksi="cekwa">' + ikon('badge-check') + 'Cek nomor WA karyawan</button></div>' + (adaHp ? '<p class="redup kecil" style="margin-top:12px">Notifikasi HP diuji dari HP masing-masing: buka <a href="#/profil?lihat=notif">Profil</a>, nyalakan, lalu ketuk Kirim uji.</p>' : '') + '</section>' : '') +
        '<section class="kartu"><div class="kartu-kepala"><h2>Antrean terakhir</h2><span class="redup kecil">' + n.antrean.antri + ' antre · ' + (n.antrean.ditahan ? n.antrean.ditahan + ' menunggu jam tenang selesai · ' : '') + n.antrean.terkirim + ' terkirim · ' + n.antrean.gagal + ' gagal</span></div><div id="w-antre"></div></section>';
      if (st.tab === 'sistem') isi = '<div class="kisi k2"><section class="kartu kartu-isi"><h2 style="margin-bottom:12px">Informasi</h2><dl class="kunci-baris"><dt>Versi server</dt><dd>' + esc(s.info.versi) + (serverLama() ? ' ' + lencana('ditandai', 'Perlu diperbarui') : '') + '</dd><dt>Versi aplikasi</dt><dd>' + VERSI_APP + '</dd><dt>Zona waktu skrip</dt><dd>' + esc(s.info.zona) + '</dd>' +
        '<dt>Database</dt><dd><a href="' + esc(s.info.spreadsheet) + '" target="_blank" rel="noopener" style="display:inline-flex;align-items:center;gap:6px;min-height:var(--target);margin:-12px 0;white-space:nowrap">Buka spreadsheet ' + ikon('external-link', 'ik-k') + '</a></dd><dt>Pemicu aktif</dt><dd>' + (s.info.pemicu.length ? s.info.pemicu.map(esc).join(', ') : '<span style="color:var(--bahaya)">belum ada, jalankan setup</span>') + '</dd>' +
        '<dt>Latensi server terakhir</dt><dd>' + API.lastMs + ' ms</dd><dt>Mode</dt><dd>' + (MODE_DEMO ? 'Demo (peramban)' : 'Produksi (Google Apps Script)') + '</dd></dl>' +
        (sa ? '<hr class="pemisah"><div class="grup-btn"><button class="btn btn-garis" data-aksi="cache">' + ikon('rotate-ccw') + 'Bersihkan cache server</button>' + (Persiapan.sembunyi() && !MODE_DEMO ? '<button class="btn btn-garis" data-aksi="siap-buka">' + ikon('list-checks') + 'Tampilkan daftar persiapan</button>' : '') + '</div><p class="redup kecil" style="margin-top:8px">Gunakan setelah mengedit data langsung di Google Sheets agar perubahan langsung terbaca (tanpa menunggu ≤ 1 jam).</p>' : '') + '</section>' +
        '<section class="kartu"><div class="kartu-kepala"><h2>Backup spreadsheet</h2>' + (sa ? '<button class="btn btn-kecil btn-primer" data-aksi="backup">' + ikon('database-backup') + 'Backup sekarang</button>' : '') + '</div><div class="daftar">' + (s.info.backup.length ? s.info.backup.slice(0, 10).map(function (b) { return '<div><span class="avatar">' + ikon('file-spreadsheet', 'ik-k') + '</span><div class="isi"><b>' + esc(b.nama) + '</b><small>' + esc(waktuIndo(b.waktu)) + '</small></div>' + (b.url ? '<a class="btn btn-kecil btn-ikon btn-hantu" href="' + esc(b.url) + '" target="_blank" rel="noopener" aria-label="Buka ' + esc(b.nama) + '">' + ikon('external-link', 'ik-k') + '</a>' : '') + '</div>'; }).join('') : '<div class="redup">Belum ada backup. Backup otomatis berjalan tiap hari pukul 01:00.</div>') + '</div></section></div>';
      ctx.el.innerHTML = '<div class="kepala-hal"><div><h1>Pengaturan</h1><p>Kebijakan absensi, notifikasi, dan sistem</p></div></div>' +
        catatanServer('Sampai diperbarui, fitur ini belum aktif: saldo cuti dan jatah cuti khusus, batas lembur, koreksi absen, jadwal bergilir, dan data kontrak.') +
        (sa ? '' : '<div class="info-kotak" style="margin-bottom:16px">' + ikon('eye') + '<div>Peran ' + esc(Sesi.me.labelPeran || 'Anda') + ' hanya bisa melihat pengaturan. Untuk mengubahnya, masuk sebagai Super Admin, atau minta Super Admin mencentang <b>Ubah</b> pada "Pengaturan sistem &amp; notifikasi" di menu Hak Akses.</div></div>') + '<div class="tab-garis">' + [['kebijakan', 'Kebijakan<span class="lbr"> absensi</span>', 'sliders-horizontal'], ['notifikasi', 'Notifikasi', 'bell'], ['sistem', 'Sistem<span class="lbr"> & backup</span>', 'server']].map(function (t) { return '<button data-aksi="tab" data-v="' + t[0] + '" class="' + (st.tab === t[0] ? 'aktif' : '') + '">' + ikon(t[2], 'ik-k') + '<span>' + t[1] + '</span></button>'; }).join('') + '</div>' + isi;
      var wAntre = $('#w-antre', ctx.el);
      if (wAntre) wAntre.appendChild(Tabel({ data: n.terakhir.map(function (r, i) { return Object.assign({ _i: i }, r); }), kunci: '_i', kosong: kosong('bell', 'Belum ada notifikasi', 'Pesan yang dikirim sistem akan tercatat di sini.'),
        ringkas: function (r) { return ringkasHp({ judul: esc(namaKejadian(r.event)), kanan: statusAntre(r), baris: [namaKanal(r.kanal) + ' ke ' + esc(r.tujuan), esc(waktuIndo(r.waktu))] }); },
        kolom: [{ k: 'waktu', label: 'Waktu', render: function (r) { return esc(waktuIndo(r.waktu)); } }, { k: 'kanal', label: 'Kanal', render: function (r) { return namaKanal(r.kanal); } }, { k: 'tujuan', label: 'Tujuan' }, { k: 'event', label: 'Kejadian', render: function (r) { return esc(namaKejadian(r.event)); } }, { k: 'status', label: 'Status', render: statusAntre }] }).el);
      var tplUbah = {};
      var fs = $('#f-set', ctx.el), pf = null;
      if (fs) { pf = pantauUbah(fs); fs.addEventListener('submit', function (e) {
        e.preventDefault(); var nl = {}, kurang = {}, ubah = pf.ubah(); if (!ubah.length) return;
        // hanya yang berubah yang dikirim, jadi catatan audit memuat perubahan yang sebenarnya; jatah cuti khusus selalu dikirim utuh
        ubah.forEach(function (el) { if (el.dataset.wj !== undefined) nl.DOKUMEN_WAJIB = $$('[data-wj]:checked', fs).map(function (c) { return c.value; }).join(','); else if (!el.dataset.ck) nl[el.name] = SET_RP.test(el.name) ? String(nilaiRp(el.value)) : el.value.trim(); });
        if (ubah.some(function (el) { return el.dataset.ck; })) { nl.CUTI_KHUSUS = {}; $$('[data-ck]', fs).forEach(function (el) { nl.CUTI_KHUSUS[el.dataset.ck] = el.value; if (!(+el.value >= +el.min)) kurang[el.name] = 'Minimal ' + el.min + ' hari.'; }); }
        if (Object.keys(kurang).length) return tampilGalat(fs, { message: 'Jatah cuti khusus tidak boleh di bawah undang-undang.', fields: kurang });
        sibuk($('button.btn-primer', fs), T('set.simpan', { nilai: nl })).then(function () { delete fs.dataset.ubah; Toast.sukses((ubah.filter(function (el) { return el.dataset.wj === undefined; }).length + (nl.DOKUMEN_WAJIB === undefined ? 0 : 1)) + ' pengaturan disimpan.'); Sesi.segarkanBoot(); Router.muatUlang(); }, function (er) { tampilGalat(fs, er); });
      }); }
      var fn = sa && $('#f-notif', ctx.el), jt = $('#jam-tenang', ctx.el); if (jt) $('[name=tenang]', fn).addEventListener('change', function () { jt.hidden = !this.checked; });
      if (fn) { pf = pantauUbah(fn, function () { return Object.keys(tplUbah).length; }); fn.addEventListener('submit', function (e) {
        e.preventDefault(); var v = bacaForm(fn);
        v.kejadian = n.kejadian.map(function (k) { var t = tplUbah[k.id] || {}; var chp = $('[data-ev="' + k.id + '"][data-k=hp]', fn); return { id: k.id, hp: chp ? chp.checked : undefined, singkat: t.singkat !== undefined ? t.singkat : k.singkat, wa: $('[data-ev="' + k.id + '"][data-k=wa]', fn).checked, email: $('[data-ev="' + k.id + '"][data-k=email]', fn).checked, pesan: t.pesan !== undefined ? t.pesan : k.pesan, subjek: t.subjek !== undefined ? t.subjek : k.subjek }; });
        sibuk($('button.btn-primer', fn), T('notif.simpan', v)).then(function () { delete fn.dataset.ubah; Toast.sukses('Pengaturan notifikasi disimpan.'); Router.muatUlang(); }, function (er) { tampilGalat(fn, er); });
      }); }
      var buangDulu = function (lanjut) { if (!pf || !pf.jumlah()) return lanjut(); konfirmasi('Buang perubahan?', pf.jumlah() + ' perubahan belum disimpan dan akan hilang.', { bahaya: true, label: 'Buang perubahan' }).then(function (y) { if (y) lanjut(); }); };
      ctx.aksi({
        tab: function (b) { if (b.dataset.v !== st.tab) buangDulu(function () { st.tab = b.dataset.v; Router.tampilkan({ diam: true }); }); },
        'bpjs-umum': function () { Object.keys(BPJS_UMUM).forEach(function (k) { var el = $('[name=' + k + ']', fs); if (el) el.value = SET_RP.test(k) ? angka(BPJS_UMUM[k], 0) : BPJS_UMUM[k]; }); pf.segar(); Toast.info('Angka umum terisi. Periksa dulu, lalu tekan Simpan perubahan.'); },
        'batal-ubah': function () { buangDulu(function () { Router.tampilkan({ diam: true }); }); },
        tpl: function (b) { var e = n.kejadian.filter(function (x) { return x.id === b.dataset.ev; })[0], t = tplUbah[e.id] || {};
          Modal.buka({ judul: 'Template: ' + e.label, lebar: 'lebar', isi: '<div class="bidang"><label>' + (e.hp === null || !adaHp ? 'Subjek email' : 'Judul (email dan notifikasi HP)') + '</label><input class="input" id="t-sj" value="' + esc(t.subjek !== undefined ? t.subjek : e.subjek) + '"></div>' + (e.hp === null || !adaHp ? '' : '<div class="bidang"><label>Isi notifikasi HP</label><textarea class="textarea" id="t-hp" rows="2" maxlength="250">' + esc(t.singkat !== undefined ? t.singkat : e.singkat) + '</textarea><div class="bantu">Satu atau dua kalimat. Terlihat di layar kunci, jadi hindari nominal gaji dan data pribadi.</div></div>') + '<div class="bidang"><label>Isi pesan' + (adaHp ? ' WhatsApp dan email' : '') + '</label><textarea class="textarea" id="t-ps" rows="8">' + esc(t.pesan !== undefined ? t.pesan : e.pesan) + '</textarea><div class="bantu">Gunakan {nama}, {institusi}, {link} dan variabel kejadian (mis. {jenis}, {periode}). *teks* = tebal di WhatsApp.</div></div>',
            kaki: '<button class="btn btn-hantu" data-aksi="bawaan" style="margin-right:auto">Kembalikan bawaan</button><button class="btn btn-garis" data-tutup>Batal</button><button class="btn btn-primer" data-aksi="ok">Pakai</button>',
            aksi: { bawaan: function (bb, ev, api) { $('#t-sj', api.el).value = e.bawaan.subjek; $('#t-ps', api.el).value = e.bawaan.pesan; if ($('#t-hp', api.el)) $('#t-hp', api.el).value = e.bawaan.singkat; }, ok: function (bb, ev, api) { tplUbah[e.id] = { subjek: $('#t-sj', api.el).value, pesan: $('#t-ps', api.el).value, singkat: $('#t-hp', api.el) ? $('#t-hp', api.el).value : undefined }; api.tutup(); pf.segar(); Toast.info('Template diubah. Tekan "Simpan notifikasi" untuk menyimpan.'); } } }); },
        uji: function (b) { sibuk(b, T('notif.uji', { kanal: $('#uji-kanal').value, tujuan: $('#uji-tujuan').value }, { tanpaSegar: true })).then(function (r) { Toast.sukses(r.pesan); }, function (e) { Toast.galat(pesanGalat(e)); }); },
        cekwa: function (b) { sibuk(b, T('notif.cekWa', {})).then(function (r) { Toast.sukses(r.dicek + ' nomor dicek, ' + r.terdaftar + ' terdaftar di WhatsApp.'); }, function (e) { Toast.galat(pesanGalat(e)); }); },
        cache: function (b) { sibuk(b, T('sys.bersihkanCache')).then(function () { Data.hapusSemua(); Toast.sukses('Cache server dibersihkan.'); Router.muatUlang(); }, function (e) { Toast.galat(pesanGalat(e)); }); },
        'belum-hp': function (b) { lihatBelumHp(b); },
        'siap-buka': function () { Persiapan.sembunyi(false); Router.ke('#/dashboard'); },
        backup: function (b) { sibuk(b, T('backup.sekarang')).then(function (r) { Toast.sukses('Backup dibuat: ' + r.nama); Router.muatUlang(); }, function (e) { Toast.galat(pesanGalat(e)); }); }
      });
    });
  }
});

/* ============================================================
   HAK AKSES PER PERAN (gas-hak-akses-role)
   ============================================================ */
Router.daftar('hak-akses', {
  judul: 'Hak Akses', kerangka: 'tabel',
  muat: function () { return [['akses.get', {}]]; },
  render: function (ctx) {
    var st = ctx.st;
    return ctx.data().then(function (h) {
      if (ctx.basi()) return;
      var d = h[0]; st.subjek = st.subjek || d.subjek[0].id;
      if (!st.kerja || st.dari !== hashData(d.atur)) { st.kerja = JSON.parse(JSON.stringify(d.atur)); st.dari = hashData(d.atur); }
      var s = d.subjek.filter(function (x) { return x.id === st.subjek; })[0], atur = st.kerja[s.id], khusus = !!atur, berubah = JSON.stringify(st.kerja) !== JSON.stringify(d.atur);
      var lv = function (f) { return khusus ? (atur[f.id] || 'tidak') : s.bawaan[f.id]; };
      var lvPeran = function (x, f) { var a = st.kerja[x.id]; return a ? a[f.id] || 'tidak' : x.bawaan[f.id]; };
      var ikonLv = function (l) { return l === 'crud' ? ikon('pencil', 'ik-k') + '<span class="sr">Lihat dan ubah</span>' : l === 'baca' ? ikon('eye', 'ik-k') + '<span class="sr">Lihat saja</span>' : '<span class="redup-2" aria-hidden="true">–</span><span class="sr">Tidak</span>'; };
      // di HP ringkasan ditulis per fitur: siapa yang bisa mengubah, siapa yang hanya melihat
      var siapa = function (f) { var b = [['crud', 'Ubah'], ['baca', 'Lihat saja']].map(function (g) { var p = d.subjek.filter(function (x) { return lvPeran(x, f) === g[0]; }).map(function (x) { return esc(x.nama); }); return p.length ? g[1] + ': <b>' + p.join(', ') + '</b>' : ''; }).filter(Boolean); return b.length ? b : ['Tidak ada peran yang punya akses']; };
      ctx.el.innerHTML = '<div class="kepala-hal"><div><h1>Hak Akses per Peran</h1><p>Centang <b>Lihat</b> dan <b>Ubah</b> per fitur.<span class="lbr"> Menu otomatis tersembunyi dan server menolak aksi yang tidak diizinkan.</span> ' + esc(d.kebal.join(', ')) + ' selalu memiliki akses penuh.</p></div></div>' +
        '<div class="baris-chip bungkus" style="margin-bottom:16px">' + d.subjek.map(function (x) { return '<button class="chip ' + (x.id === st.subjek ? 'aktif' : '') + '" data-aksi="subjek" data-v="' + x.id + '">' + esc(x.nama) + ' <span class="jml">' + x.anggota + '</span>' + (st.kerja[x.id] ? ' ' + ikon('pencil', 'ik-k') : '') + '</button>'; }).join('') + '</div>' +
        '<section class="kartu"><div class="kartu-kepala"><label class="baris"><span class="saklar"><input type="checkbox" data-aksi="khusus" ' + (khusus ? 'checked' : '') + '><span></span></span><span><b>Diatur khusus</b><br><span class="redup kecil">' + (khusus ? 'Hak akses ' + esc(s.nama) + ' mengikuti centang di bawah.' : 'Mati = hak bawaan peran ' + esc(s.nama) + '.') + '</span></span></label>' +
        (khusus ? '<div class="grup-btn"><button class="btn btn-kecil btn-garis" data-aksi="preset" data-v="baca">Semua lihat saja</button><button class="btn btn-kecil btn-garis" data-aksi="preset" data-v="crud">Semua lihat & ubah</button><button class="btn btn-kecil btn-garis" data-aksi="preset" data-v="tidak">Kosongkan</button><button class="btn btn-kecil btn-garis" data-aksi="preset" data-v="bawaan">Isi bawaan</button></div>' : '') + '</div>' +
        '<div class="tbl-bungkus"><table class="tbl matriks tbl-akses"><thead><tr><th>Fitur</th><th>Lihat</th><th>Ubah</th><th>Hasil</th></tr></thead><tbody>' + d.fitur.map(function (f) { var l = lv(f);
          return '<tr><td><div class="baris">' + ikon(f.icon) + '<div><b>' + esc(f.label) + '</b><div class="redup-2 kecil">bawaan peran: ' + ({ crud: 'lihat & ubah', baca: 'lihat saja', tidak: 'tidak' }[s.bawaan[f.id]]) + '</div></div></div></td>' +
            '<td><label class="kotak-sentuh"><input type="checkbox" data-f="' + f.id + '" data-m="lihat" ' + (l !== 'tidak' ? 'checked' : '') + ' ' + (khusus ? '' : 'disabled') + ' aria-label="Lihat ' + esc(f.label) + '"></label></td><td>' + (f.ubah ? '<label class="kotak-sentuh"><input type="checkbox" data-f="' + f.id + '" data-m="ubah" ' + (l === 'crud' ? 'checked' : '') + ' ' + (khusus ? '' : 'disabled') + ' aria-label="Ubah ' + esc(f.label) + '"></label>' : '<span class="redup-2" aria-label="Tidak berlaku">-</span>') + '</td>' +
            '<td>' + lencana(l === 'crud' ? 'valid' : l === 'baca' ? 'izin' : 'nonaktif', { crud: 'Lihat & ubah', baca: 'Lihat saja', tidak: 'Tidak' }[l]) + '</td></tr>'; }).join('') + '</tbody></table></div></section>' +
        '<section class="kartu" style="margin-top:16px"><div class="kartu-kepala"><h2>Ringkasan semua peran</h2><span class="redup kecil saat-lebar">' + ikon('pencil', 'ik-k') + ' lihat dan ubah &nbsp; ' + ikon('eye', 'ik-k') + ' lihat saja &nbsp; – tidak</span></div><div class="tbl-bungkus"><table class="tbl matriks tumpuk-hp pakai-ringkas"><thead><tr><th>Fitur</th>' + d.subjek.map(function (x) { return '<th>' + esc(x.nama) + '</th>'; }).join('') + '</tr></thead><tbody>' +
        d.fitur.map(function (f) { return '<tr><td>' + esc(f.label) + '</td>' + d.subjek.map(function (x) { return '<td>' + ikonLv(lvPeran(x, f)) + '</td>'; }).join('') + '<td class="sel-ringkas">' + ringkasHp({ judul: esc(f.label), baris: siapa(f) }) + '</td></tr>'; }).join('') + '</tbody></table></div></section>' +
        // menempel di bawah layar: centangnya bisa jauh di bawah kepala halaman
        (berubah ? '<div class="bilah-simpan aktif" style="margin-top:16px"><span role="status">Ada perubahan yang belum disimpan</span><div class="grup-btn"><button class="btn btn-garis" data-aksi="batal">Batalkan</button><button class="btn btn-primer" data-aksi="simpan" data-sibuk="Menyimpan…">' + ikon('check') + 'Simpan hak akses</button></div></div>' : '');
      ctx.on('change', 'input[data-f]', function (el) {
        var f = el.dataset.f, a = st.kerja[s.id], l = a[f] || 'tidak';
        if (el.dataset.m === 'lihat') a[f] = el.checked ? (l === 'crud' ? 'crud' : 'baca') : 'tidak'; else a[f] = el.checked ? 'crud' : (l !== 'tidak' ? 'baca' : 'tidak');
        Router.tampilkan({ diam: true });
      });
      ctx.aksi({
        subjek: function (b) { st.subjek = b.dataset.v; Router.tampilkan({ diam: true }); },
        khusus: function (el) { st.kerja[s.id] = el.checked ? Object.assign({}, s.bawaan) : null; Router.tampilkan({ diam: true }); },
        preset: function (b) { var v = b.dataset.v, a = {}; d.fitur.forEach(function (f) { a[f.id] = v === 'bawaan' ? s.bawaan[f.id] : v === 'crud' && !f.ubah ? 'baca' : v; }); st.kerja[s.id] = a; Router.tampilkan({ diam: true }); },
        batal: function () { st.kerja = JSON.parse(JSON.stringify(d.atur)); Router.tampilkan({ diam: true }); },
        simpan: function (b) { var ubah = {}; d.subjek.forEach(function (x) { if (JSON.stringify(st.kerja[x.id]) !== JSON.stringify(d.atur[x.id])) ubah[x.id] = st.kerja[x.id]; });
          sibuk(b, T('akses.simpan', { atur: ubah })).then(function () { Toast.sukses('Hak akses disimpan. Berlaku saat pengguna membuka menu berikutnya.'); st.dari = null; Router.muatUlang(); }, function (e) { Toast.galat(pesanGalat(e)); }); }
      });
    });
  }
});

/* ============================================================
   AUDIT LOG
   ============================================================ */
/* Server menyimpan nilai lama dan baru sebagai JSON yang dipotong di 4.000 huruf. Yang utuh ditulis per isian,
   yang terpotong ditampilkan apa adanya. Data aslinya tetap bisa dibuka di lembar detail. */
var Jejak = {
  LABEL: { nik: 'NIK', no_ktp: 'NIK KTP', no_bpjs_tk: 'Nomor BPJS Ketenagakerjaan', no_bpjs_kes: 'Nomor BPJS Kesehatan', no_hp: 'No. HP', ua: 'Peramban', wa_aktif: 'WhatsApp aktif', email_aktif: 'Email aktif', token_qr: 'Token QR', role: 'Peran', lat: 'Latitude', lng: 'Longitude' },
  baca: function (s) { if (!s) return {}; try { var o = JSON.parse(s); return o && typeof o === 'object' ? o : { nilai: o }; } catch (e) { return null; } },
  nama: function (k) { k = Jejak.LABEL[k] || LABEL_SET[k] || String(k).replace(/^id_(?=.)/, '').replace(/_/g, ' '); return k.charAt(0).toUpperCase() + k.slice(1); },
  nilai: function (v) {
    if (v === null || v === undefined || v === '') return 'kosong'; if (v === true) return 'ya'; if (v === false) return 'tidak';
    if (Array.isArray(v)) return v.map(Jejak.nilai).join(', ') || 'kosong';
    if (typeof v === 'object') return Object.keys(v).map(function (k) { return Jejak.nama(k) + ' ' + Jejak.nilai(v[k]); }).join(', ') || 'kosong';
    v = String(v); return /^\d{4}-\d{2}-\d{2}( \d{2}:\d{2}(:\d{2})?)?$/.test(v) ? waktuIndo(v) : v;
  },
  /* [[isian, nilai lama atau null, nilai baru atau null], …]; null bila JSON-nya terpotong */
  beda: function (x) {
    var a = Jejak.baca(x.lama), b = Jejak.baca(x.baru), sama = function (v) { return typeof v === 'object' ? JSON.stringify(v) : String(v); }; if (!a || !b) return null;
    return Object.keys(b).concat(Object.keys(a).filter(function (k) { return !(k in b); })).filter(function (k) { return k in a && k in b ? sama(a[k]) !== sama(b[k]) : k in a || (b[k] !== '' && b[k] !== null); })
      .map(function (k) { return [Jejak.nama(k), k in a ? Jejak.nilai(a[k]) : null, k in b ? Jejak.nilai(b[k]) : null]; });
  },
  singkat: function (x) {
    var d = Jejak.beda(x), b = d && d.filter(function (r) { return r[2] !== null; });
    return (d ? (b.length ? b : d).map(function (r) { return r[0] + ' ' + (r[2] === null ? 'sebelumnya ' + r[1] : r[2]); }).join(' · ') : String(x.baru || x.lama || '')).slice(0, 120);
  },
  html: function (x) {
    var d = Jejak.beda(x), mentah = function (judul, s) { if (!s) return ''; var o = Jejak.baca(s); return '<div class="label" style="margin:8px 0 6px">' + judul + '</div><pre class="mentah">' + esc(o ? JSON.stringify(o, null, 2) : s) + '</pre>'; };
    if (!x.lama && !x.baru) return '';
    return '<hr class="pemisah">' + (!d ? '<p class="redup kecil">Catatan ini terlalu panjang sehingga terpotong saat disimpan. Yang tersisa ada di bawah.</p>' : !d.length ? '<p class="redup kecil">Tidak ada isian yang berubah.</p>'
      : '<h3 style="margin-bottom:10px">' + (x.lama ? 'Yang berubah' : 'Isi catatan') + '</h3><dl class="kunci-baris">' + d.map(function (r) { return '<dt>' + esc(r[0]) + '</dt><dd>' + (r[1] === null ? esc(r[2]) : r[2] === null ? '<span class="redup">sebelumnya ' + esc(r[1]) + '</span>' : '<span class="redup">' + esc(r[1]) + ' →</span> ' + esc(r[2])) + '</dd>'; }).join('') + '</dl>') +
      '<details class="mentah-lipat"' + (d ? '' : ' open') + '><summary>Data asli</summary>' + mentah('Nilai lama', x.lama) + mentah('Nilai baru', x.baru) + '</details>';
  }
};
Router.daftar('audit', {
  judul: 'Audit Log', kerangka: 'tabel',
  muat: function (q) { return [['audit.list', { dari: q.dari || '', sampai: q.sampai || '', q: q.q || '' }]]; },
  render: function (ctx) {
    return ctx.data().then(function (h) {
      if (ctx.basi()) return;
      var d = h[0];
      ctx.el.innerHTML = '<div class="kepala-hal kepala-saring"><div><h1>Audit Log</h1><p>Jejak aksi penting<span class="lbr">: login, perubahan data, persetujuan, penindakan, hak akses</span>. Nilai rahasia disamarkan.</p></div><div class="grup-btn dua"><input class="input" type="date" style="width:auto" data-f="dari" value="' + esc(ctx.q.dari || '') + '" aria-label="Dari"><input class="input" type="date" style="width:auto" data-f="sampai" value="' + esc(ctx.q.sampai || '') + '" aria-label="Sampai"></div>' + Ekspor.tombol() + '</div><div class="kartu" id="w-aud"></div>';
      var tb = Tabel({ data: d.daftar.map(function (x, i) { x._i = i; return x; }), kunci: '_i', st: ctx.st, perHalaman: 40, cari: function (x) { return x.nama + ' ' + x.aksi + ' ' + x.tabel + ' ' + x.baru; }, placeholder: 'Cari pengguna, aksi, data…', klik: function (x) {
        Modal.buka({ judul: x.aksi, lebar: 'lebar', kaki: false, isi: '<dl class="kunci-baris"><dt>Waktu</dt><dd>' + tglIndo(x.waktu) + ', ' + esc(String(x.waktu).slice(11)) + '</dd><dt>Pengguna</dt><dd>' + esc(x.nama || 'Sistem') + '</dd><dt>Tabel</dt><dd>' + esc(x.tabel || '-') + '</dd><dt>ID data</dt><dd>' + esc(x.id_data || '-') + '</dd><dt>Perangkat</dt><dd>' + esc(x.perangkat || '-') + '</dd></dl>' + Jejak.html(x) });
      }, ringkas: function (x) { return ringkasHp({ judul: esc(x.nama || 'Sistem'), kanan: esc(waktuIndo(x.waktu)), baris: ['<code>' + esc(x.aksi) + '</code>' + (x.tabel ? ' · ' + esc(x.tabel) : ''), x.baru || x.lama ? '<span class="rk-pesan satu">' + esc(Jejak.singkat(x)) + '</span>' : ''] }); },
        labelBaris: function (x) { return (x.nama || 'Sistem') + ', ' + x.aksi; },
        kolom: [{ k: 'waktu', label: 'Waktu', render: function (x) { return '<span class="num kecil">' + esc(x.waktu) + '</span>'; } }, { k: 'nama', label: 'Pengguna', render: function (x) { return esc(x.nama || 'Sistem'); } },
        { k: 'aksi', label: 'Aksi', render: function (x) { return '<code style="font-size:12px">' + esc(x.aksi) + '</code>'; } }, { k: 'tabel', label: 'Data' }, { k: 'baru', label: 'Ringkasan', urut: false, render: function (x) { return '<span class="kecil redup">' + esc(Jejak.singkat(x)) + '</span>'; } }] });
      $('#w-aud', ctx.el).appendChild(tb.el);
      ctx.on('change', '[data-f]', function () { Router.ke('#/audit?dari=' + $('[data-f=dari]', ctx.el).value + '&sampai=' + $('[data-f=sampai]', ctx.el).value); });
      ctx.aksi(Ekspor.pasang(function () { return { judul: 'Audit Log', periode: (ctx.q.dari || 'awal') + ' – ' + (ctx.q.sampai || 'kini'), perusahaan: Sesi.boot.setting.NAMA_PERUSAHAAN, dibuat: new Date().toLocaleString('id-ID'), oleh: Sesi.me.nama,
        kolom: [['waktu', 'Waktu'], ['nama', 'Pengguna'], ['aksi', 'Aksi'], ['tabel', 'Tabel'], ['id_data', 'ID'], ['lama', 'Nilai lama'], ['baru', 'Nilai baru']], baris: tb.tersaring() }; }));
    });
  }
});

/* ============================================================
   MIGRASI DATA (gas-migrasi-database)
   ============================================================ */
Router.daftar('migrasi', {
  judul: 'Migrasi Data', kerangka: 'kartu', tanpaPrefetch: true,
  render: function (ctx) {
    var st = ctx.st;
    ctx.el.innerHTML = '<div class="hal-sempit"><div class="kepala-hal"><div><h1>Migrasi Data</h1><p>Pindahkan data dari spreadsheet aplikasi absensi lama. Spreadsheet lama hanya <b>dibaca</b>, tidak pernah diubah.</p></div></div>' +
      '<section class="kartu kartu-isi" style="margin-bottom:16px"><ol style="padding-left:18px;margin:0 0 14px;line-height:1.9" class="redup"><li>Spreadsheet lama harus bisa dibuka oleh akun Google pemilik skrip ini.</li><li>Urutan aman: Departemen → Cabang → Jadwal → Karyawan → Hari libur → Absensi.</li><li>Selalu klik <b>Pindai</b> (uji coba) dulu. Jalankan ulang aman: data tidak akan ganda (delta-sync sebelum peralihan).</li></ol>' +
      '<div class="baris baris-wrap rentang-hp"><label for="mg-sumber" class="sr">URL atau ID spreadsheet lama</label><input class="input" style="flex:1 1 240px;min-width:0" id="mg-sumber" placeholder="Tempel URL atau ID spreadsheet lama" value="' + esc(st.sumber || '') + '"><button class="btn btn-primer" data-aksi="baca">' + ikon('search') + 'Baca spreadsheet</button></div></section><div id="mg-isi"></div></div>';
    var gambar = function () {
      var d = st.pindai; if (!d) return;
      $('#mg-isi', ctx.el).innerHTML = '<section class="kartu"><div class="kartu-kepala"><h2>' + esc(d.nama) + '</h2><span class="redup kecil">' + d.sheet.length + ' sheet</span></div><div class="daftar">' + d.sheet.map(function (s, i) {
        var sar = s.saran[0];
        return '<div style="flex-direction:column;align-items:stretch;gap:8px"><div class="baris-antara susun-hp"><div><b>' + esc(s.nama) + '</b> <span class="redup kecil">' + s.baris + ' baris</span><div class="redup-2 kecil">' + esc(s.kolom.slice(0, 10).join(', ')) + (s.kolom.length > 10 ? '…' : '') + '</div></div>' +
          '<div class="baris"><select class="select" style="width:auto" data-tgt="' + i + '">' + opsiSelect(d.target, sar ? sar.target : '', 'Lewati', 'id', 'id') + '</select><button class="btn btn-kecil btn-garis" data-aksi="pindai" data-i="' + i + '">Pindai</button><button class="btn btn-kecil btn-primer" data-aksi="jalankan" data-i="' + i + '">Jalankan</button></div></div>' +
          (sar ? '<div class="kecil redup">Peta kolom: ' + Object.keys(sar.peta).map(function (k) { return '<code>' + esc(sar.peta[k]) + '</code> → ' + esc(k); }).join(', ') + '</div>' : '') + '<div data-hasil="' + i + '"></div></div>';
      }).join('') + '</div></section>';
    };
    gambar();
    var jalan = function (b, dry) {
      var i = +b.dataset.i, s = st.pindai.sheet[i], tgt = $('[data-tgt="' + i + '"]', ctx.el).value; if (!tgt) return Toast.peringatan('Pilih target untuk sheet ini.');
      var lanjut = dry ? Promise.resolve(true) : konfirmasi('Jalankan migrasi ' + s.nama + ' → ' + tgt + '?', 'Data akan ditambahkan/diperbarui di aplikasi baru. Spreadsheet lama tidak diubah.', { label: 'Jalankan' });
      lanjut.then(function (y) { if (!y) return;
        sibuk(b, T('migrasi.jalankan', { sumber: st.sumber, target: tgt, sheet: s.nama, dryRun: dry }, dry ? { tanpaSegar: true } : {})).then(function (r) {
          $('[data-hasil="' + i + '"]', ctx.el).innerHTML = '<div class="' + (dry ? 'info-kotak' : 'info-kotak') + '">' + ikon(dry ? 'search' : 'check') + '<div><b>' + (dry ? 'Hasil pindai (belum disimpan)' : 'Migrasi selesai') + ':</b> ' + r.baca + ' dibaca · ' + r.tambah + ' tambah · ' + r.ubah + ' perbarui · ' + r.lewati + ' lewati' +
            (r.catatan.length ? '<div class="kecil" style="margin-top:4px">' + r.catatan.map(esc).join('<br>') + '</div>' : '') + (r.akun && r.akun.length ? '<div style="margin-top:6px"><button class="btn btn-kecil btn-garis" data-unduh="' + i + '">Unduh sandi awal ' + r.akun.length + ' akun</button></div>' : '') + '</div></div>';
          var u = $('[data-unduh="' + i + '"]', ctx.el); if (u) u.onclick = function () { Ekspor.csv({ judul: 'Sandi awal hasil migrasi', kolom: [['nik', 'NIK'], ['nama', 'Nama'], ['sandi_awal', 'Sandi awal']], baris: r.akun }); };
        }, function (e) { Toast.galat(pesanGalat(e)); });
      });
    };
    ctx.aksi({
      baca: function (b) { st.sumber = $('#mg-sumber', ctx.el).value.trim(); if (!st.sumber) return Toast.peringatan('Masukkan URL/ID spreadsheet lama.');
        sibuk(b, T('migrasi.pindai', { sumber: st.sumber }, { tanpaSegar: true })).then(function (d) { st.pindai = d; gambar(); }, function (e) { Toast.galat(pesanGalat(e)); }); },
      pindai: function (b) { jalan(b, true); }, jalankan: function (b) { jalan(b, false); }
    });
  }
});
