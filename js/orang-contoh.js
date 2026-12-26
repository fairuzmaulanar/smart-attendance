/* Hanya dimuat bila ada karyawan contoh (penanda CONTOH) atau di mode demo.
   Isinya sama dengan bagian gambar di 15_Foto_Contoh.gs: bila satu diubah, ubah juga yang lain. */
/* ---------- Gambar orang tanpa wajah ----------
   Semua orang di bawah ini fiktif. Penampilannya tetap per nama, jadi foto profil dan foto absensinya selalu orang yang sama.
   Kolom: bentuk rambut, kulit, rambut/kerudung, pakaian, tambahan, tempat kerja. */
var ORANG_CONTOH = {
  'Oki Hermawan': 'belah 1 abu jas:navy kacamata kantor', 'Hana Rahmadani': 'hijab 0 biru blazer:navy - kantor', 'Rudi Hartanto': 'cepak 2 hitam kemeja:putih id kantor', 'Mira Susanti': 'bob 1 coklat blazer:marun - kantor',
  'Budi Santoso': 'belah 2 hitam kemeja:biru id kantor', 'Siti Rahmawati': 'hijab 1 mawar kemeja:krem id kantor', 'Andi Pratama': 'jambul 1 hitam polo:hijau - kantor', 'Theresia Manurung': 'sanggul 2 hitam blazer:abu kacamata kantor',
  'Dewi Puspitasari': 'panjang 0 hitam kemeja:langit id kantor', 'Fajar Nugroho': 'ikal 2 hitam batik:coklat - kantor', 'Kevin Wijaya': 'jambul 0 hitam jas:abu - kantor', 'Putri Anggraini': 'panjang 1 coklat kemeja:putih - kantor',
  'Yoga Saputra': 'belah 1 hitam kemeja:marun - kantor', 'Arif Setiadi': 'cepak 1 hitam polo:navy kacamata,janggut kantor', 'Nur Aisyah': 'hijab 0 hijau kemeja:putih kacamata kantor', 'Dimas Kurniawan': 'ikal 1 hitam polo:abu id kantor',
  'Wayan Sudarsana': 'cepak 3 abu batik:navy - kantor', 'Lina Marlina': 'bob 0 hitam blazer:biru id kantor', 'Hendra Saputra': 'cepak 2 hitam rompi:biru janggut gudang', 'Asep Kurnia': 'belah 2 hitam rompi:abu - gudang',
  'Rina Wulandari': 'hijab 1 ungu polo:navy id gudang', 'Dadang Sumarna': 'cepak 3 hitam satpam:navy - pos', 'Ujang Permana': 'jambul 2 hitam rompi:hijau - gudang', 'Intan Permata': 'sanggul 1 coklat polo:biru id gudang',
  'Bayu Firmansyah': 'belah 1 hitam kemeja:hijau id kantor', 'Maya Sari': 'panjang 2 hitam batik:marun - kantor', 'Eko Prasetyo': 'ikal 3 hitam rompi:abu - gudang', 'Sri Wahyuni': 'hijab 2 krem batik:hijau - kantor',
  'Agus Setiawan': 'cepak 2 hitam kemeja:langit kacamata kantor', 'Slamet Haryanto': 'cepak 3 abu satpam:navy - pos', 'Ayu Kartika': 'bob 1 hitam kemeja:mawar - kantor', 'Rizky Maulana': 'jambul 2 coklat rompi:biru - gudang'
};
/* ragam: 'profil' (latar polos), 'masuk1', 'masuk2', 'pulang1', 'pulang2' (swafoto di tempat kerja). Hasil: teks SVG 300 × 400. */
function gambarContoh_(nama, jk, ragam, kotak) {
  var acak = 7, i, t = String(nama || '');
  for (i = 0; i < t.length; i++) acak = (acak * 31 + t.charCodeAt(i)) >>> 0;
  var pilih = function (a, geser) { return a[((acak >>> 3) + geser) % a.length]; };
  var c = (ORANG_CONTOH[t] || [jk === 'P' ? pilih(['bob', 'panjang', 'sanggul'], 0) : pilih(['belah', 'cepak', 'jambul', 'ikal'], 0), pilih([0, 1, 2, 3], 1), 'hitam', pilih(['kemeja', 'polo'], 2) + ':' + pilih(['biru', 'putih', 'hijau', 'abu'], 3), '-', 'kantor'].join(' ')).split(' ');
  var KULIT = [['#F2CDA9', '#E0B28A'], ['#E8B98F', '#D3A077'], ['#D6A077', '#BE875F'], ['#BC8560', '#A06D4B']][+c[1]], bentuk = c[0], hijab = bentuk === 'hijab';
  var RAMBUT = { hitam: '#2B2A33', coklat: '#5A3D2E', abu: '#7D828C', biru: '#4E74A8', mawar: '#C98A97', hijau: '#5E8C7A', ungu: '#7E6BA3', krem: '#D9C3A0' }[c[2]] || '#2B2A33';
  var WARNA = { navy: '#22395B', putih: '#F4F6FA', biru: '#3F6FA8', marun: '#7E3444', krem: '#E9DCC3', hijau: '#4C7D6A', abu: '#69727F', langit: '#A9C6E6', coklat: '#8A5A36', mawar: '#D9A3AD' };
  var baju = c[3].split(':'), jenis = baju[0], bw = WARNA[baju[1]], tambah = c[4], profil = ragam === 'profil', sore = /^pulang/.test(ragam), dua = /2$/.test(ragam), malam = c[5] === 'pos' && !sore;
  var gel = 'rgba(12,20,38,', s = '', P = function (d, f, x) { return '<path d="' + d + '" fill="' + f + '"' + (x || '') + '/>'; }, R = function (x, y, w, h, f, r) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + f + '"' + (r ? ' rx="' + r + '"' : '') + '/>'; }, E = function (x, y, a, b, f) { return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + a + '" ry="' + b + '" fill="' + f + '"/>'; };
  var garis = function (d, w, f) { return '<path d="' + d + '" fill="none" stroke="' + f + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"/>'; };

  /* latar */
  var latar;
  if (profil) latar = R(0, 0, 300, 400, pilih(['#D9E6F5', '#DDEEE5', '#E8E1F3', '#F7E7D6', '#F6EDCF', '#F5DFE3', '#E3E8EF'], 0));
  else if (c[5] === 'gudang') {
    latar = R(0, 0, 300, 400, sore ? '#C9BBA5' : '#D7DCE3');
    for (i = 0; i < 3; i++) { latar += R(0, 60 + i * 105, 300, 9, '#5F6E82'); for (var q = 0; q < 5; q++) latar += R(6 + q * 62 - (dua ? 26 : 0), 60 + i * 105 - 46 - (q * 7 + i * 5) % 14, 48, 46 + (q * 7 + i * 5) % 14, ['#C99C63', '#B98850', '#D8B27C'][(q + i) % 3], 2); }
    latar += R(dua ? 232 : 22, 0, 9, 400, '#4E5C70');
  } else {
    var langit = malam ? '#1C2B4A' : sore ? (dua ? '#E9A46A' : '#F2C48D') : (dua ? '#BFDCF2' : '#A9D0EE'), x0 = dua ? -30 : 168;
    latar = R(0, 0, 300, 400, malam ? '#7E8796' : sore ? '#E7DACA' : '#E9EDF3') + R(x0, 28, 160, 190, langit) + R(x0 + 14, 128, 34, 90, malam ? '#0F1A30' : '#8FA6C2') + R(x0 + 56, 92, 40, 126, malam ? '#14213C' : '#7C95B5') + R(x0 + 106, 142, 40, 76, malam ? '#0F1A30' : '#9DB2CB') +
      R(x0 + 74, 28, 7, 190, '#FFFFFF') + R(x0 - 5, 22, 170, 8, '#FFFFFF') + R(x0 - 5, 216, 170, 10, '#FFFFFF');
    latar += dua ? R(196, 120, 86, 280, malam ? '#5A6576' : '#C8B79E', 4) + R(208, 134, 62, 110, malam ? '#6C778A' : '#D8CAB4', 3) : R(18, 250, 60, 150, '#8E9BAC', 6) + E(48, 214, 34, 46, '#6F9A7F') + E(28, 238, 24, 32, '#5E8A6E') + E(68, 240, 24, 30, '#7FAA8E');
  }

  /* orang: bahu, leher, kepala, rambut */
  var turun = '<g transform="translate(0 15)">', o = turun, bahu = 'M26 400C26 326 78 298 122 285L178 285C222 298 274 326 274 400Z';
  if (bentuk === 'panjang') o += P('M80 160C74 82 116 62 150 62C186 62 226 82 220 160C220 214 226 262 232 300C208 318 188 306 180 292L120 292C112 306 92 318 68 300C74 262 80 214 80 160Z', RAMBUT);
  if (bentuk === 'bob') o += P('M82 160C76 84 116 64 150 64C186 64 224 84 218 160C218 196 222 220 214 240C196 250 184 244 178 236L122 236C116 244 104 250 86 240C78 220 82 196 82 160Z', RAMBUT);
  if (bentuk === 'sanggul') o += E(150, 58, 27, 24, RAMBUT);
  o += (hijab ? '' : E(150, 134, 54, 60, RAMBUT)) + '</g>' + P(bahu, bw);
  if (jenis === 'batik') for (i = 0; i < 26; i++) { var bx = 52 + (i * 47) % 200, by = 318 + (i * 29) % 78; if (by > 330 || (bx > 84 && bx < 216)) o += '<path d="M' + bx + ' ' + by + 'q7 -9 14 0q-7 9 -14 0z" fill="#EBCB90" fill-opacity=".62"/>'; }
  o += P('M124 214L124 284C132 306 168 306 176 284L176 214Z', KULIT[0]) + P('M124 238C134 264 166 264 176 238L176 258C164 276 136 276 124 258Z', KULIT[1]);
  if (jenis === 'jas' || jenis === 'blazer') {
    o += P('M122 284L150 372L178 284C168 302 132 302 122 284Z', jenis === 'jas' ? '#F4F6FA' : '#F1EDE6') + P('M120 282L96 300L118 330L108 342L150 400L150 374Z', gel + '.20)') + P('M180 282L204 300L182 330L192 342L150 400L150 374Z', gel + '.13)');
    if (jenis === 'jas') o += P('M144 304L156 304L160 316L156 372L150 382L144 372L140 316Z', '#B4893A');
  } else if (jenis === 'rompi') o += P('M58 334C68 316 92 300 116 290L138 400L44 400C44 372 48 350 58 334Z', '#E98B3A') + P('M242 334C232 316 208 300 184 290L162 400L256 400C256 372 252 350 242 334Z', '#E98B3A') + P('M46 366L131 366L134 380L44 380Z', '#F3F1D8') + P('M254 366L169 366L166 380L256 380Z', '#F3F1D8') + P('M122 282L108 296L140 318L150 300L160 318L192 296L178 282C168 300 132 300 122 282Z', gel + '.22)');
  else if (jenis === 'polo') o += P('M122 280L106 296L138 324L150 304L162 324L194 296L178 280C168 300 132 300 122 280Z', gel + '.20)') + garis('M150 306L150 352', 5, gel + '.16)');
  else {
    o += P('M122 278L102 296L134 330L150 302L166 330L198 296L178 278C168 300 132 300 122 278Z', baju[1] === 'putih' || baju[1] === 'krem' ? '#FFFFFF' : 'rgba(255,255,255,.26)') + garis('M150 306L150 400', 2, gel + '.20)') + E(150, 336, 2.6, 2.6, gel + '.34)') + E(150, 368, 2.6, 2.6, gel + '.34)');
    if (jenis === 'satpam') o += R(58, 318, 40, 10, '#D8B24A', 3) + R(202, 318, 40, 10, '#D8B24A', 3) + P('M196 352h30v16q-15 12 -30 0z', '#D8B24A') + R(74, 354, 34, 11, '#F4F6FA', 2);
  }
  if (tambah.indexOf('id') === 0) o += garis('M118 292C124 330 138 348 150 354C162 348 176 330 182 292', 4, '#C9A13B') + R(133, 352, 34, 42, '#FFFFFF', 4) + R(141, 359, 18, 16, '#C5D3E4', 2) + R(139, 380, 22, 3, '#9AA8BA', 1);
  o += turun;
  if (hijab) o += E(150, 130, 52, 50, RAMBUT) + E(150, 130, 52, 50, gel + '.24)');
  if (!hijab) o += E(97, 168, 10, 15, KULIT[1]) + E(203, 168, 10, 15, KULIT[1]);
  o += P('M98 152C98 92 202 92 202 152C202 206 180 242 150 242C120 242 98 206 98 152Z', KULIT[0]) + P('M172 101C196 112 202 132 202 152C202 206 180 242 150 242C178 222 190 170 172 101Z', KULIT[1], ' fill-opacity=".42"');
  if (tambah.indexOf('janggut') > -1) o += P('M99 168C104 196 120 204 150 204C180 204 196 196 201 168C202 214 180 246 150 246C120 246 98 214 99 168Z', RAMBUT, ' fill-opacity=".82"');
  if (hijab) o += '<path fill-rule="evenodd" fill="' + RAMBUT + '" d="M150 58C92 58 74 108 78 168C80 216 60 254 52 300C88 346 212 346 248 300C240 254 220 216 222 168C226 108 208 58 150 58ZM150 96C184 96 198 126 197 160C196 204 176 238 150 238C124 238 104 204 103 160C102 126 116 96 150 96Z"/>' +
    P('M150 86C186 86 204 120 201 158C198 124 182 103 150 103C118 103 102 124 99 158C96 120 114 86 150 86Z', gel + '.20)') + garis('M104 214C116 262 170 276 226 262', 5, gel + '.13)') + garis('M96 240C112 292 168 304 236 288', 5, gel + '.10)') + P('M198 212C214 250 222 292 206 330C230 322 242 312 248 300C240 254 220 216 222 168C220 190 212 204 198 212Z', gel + '.10)');
  else if (bentuk === 'belah') o += P('M92 164C80 96 112 66 154 66C198 66 218 98 208 164C205 142 199 128 190 118C164 122 134 116 118 100C108 116 97 138 92 164Z', RAMBUT);
  else if (bentuk === 'cepak') o += P('M94 154C88 98 116 76 150 76C184 76 212 98 206 154C202 132 196 120 184 112C160 105 140 105 116 112C104 120 98 132 94 154Z', RAMBUT);
  else if (bentuk === 'jambul') o += P('M93 160C84 100 106 82 124 78C132 58 186 54 200 82C216 98 212 134 207 160C204 138 198 126 190 116C160 126 128 116 114 110C102 122 97 138 93 160Z', RAMBUT);
  else if (bentuk === 'ikal') { [[104, 122, 17], [112, 98, 19], [132, 82, 20], [156, 78, 21], [178, 88, 20], [194, 106, 18], [199, 128, 14], [101, 140, 12]].forEach(function (b) { o += E(b[0], b[1], b[2], b[2], RAMBUT); }); o += P('M100 134C104 96 196 96 200 134C186 112 114 112 100 134Z', RAMBUT); }
  else if (bentuk === 'panjang' || bentuk === 'bob') o += P('M92 186C80 104 116 78 162 80C158 112 126 128 104 146C98 158 95 170 92 186Z', RAMBUT) + P('M160 80C202 80 220 118 208 186C205 158 194 122 160 80Z', RAMBUT);
  else o += P('M93 164C82 96 116 70 150 70C184 70 218 96 207 164C202 134 188 112 150 104C112 112 98 134 93 164Z', RAMBUT);
  if (tambah.indexOf('kacamata') > -1) o += garis('M107 160h36v20q-2 9 -18 9t-18 -9zM157 160h36v20q-2 9 -18 9t-18 -9zM143 166q7 -5 14 0' + (hijab ? '' : 'M107 164l-9 -2M193 164l9 -2'), 3.4, '#3A4250');
  o += '</g>';

  /* swafoto: lebih dekat, sedikit miring, latar buram, cahaya pagi atau sore */
  if (profil) s = latar + '<g transform="translate(0 6)">' + o + '</g>';
  else {
    var miring = { masuk1: -2.5, masuk2: 3, pulang1: 2, pulang2: -4 }[ragam], geser = { masuk1: 6, masuk2: -10, pulang1: -5, pulang2: 9 }[ragam] + (acak % 7) - 3;
    s = '<defs><filter id="b" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="3.2"/></filter></defs>' + R(0, 0, 300, 400, '#CBD3DD') + '<g filter="url(#b)">' + latar + '</g>' +
      '<g transform="translate(' + (150 + geser) + ' ' + (232 + (acak >>> 5) % 12) + ') rotate(' + miring + ') scale(1.2) translate(-150 -190)">' + o + '</g>' + R(0, 0, 300, 400, malam ? 'rgba(14,24,56,.30)' : sore ? 'rgba(214,120,40,.08)' : 'rgba(255,248,224,.10)');
  }
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + (kotak || '0 0 300 400') + '" width="' + (kotak ? 240 : 480) + '" height="' + (kotak ? 240 : 640) + '">' + s + '</svg>';
}
