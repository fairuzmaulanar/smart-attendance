/* Memasang server (Google Apps Script) dari repositori ini. Dijalankan oleh .github/workflows/pasang-server.yml, tanpa pustaka tambahan.
 *
 * Mode:  periksa    = hanya membaca, tidak mengubah apa pun
 *        pasang     = ganti isi berkas, buat versi baru, arahkan alamat /exec yang sama ke versi itu, lalu pastikan versinya sudah menjawab
 *        kembalikan = pakai lagi versi sebelum pemasangan terakhir
 * Kode server diambil dari demo/demo.js, tempat satu-satunya kode itu disimpan.
 * Berkas di Apps Script yang tidak ada di repositori (appsscript.json, 15_Foto_Contoh) dibiarkan. Bila ada langkah yang gagal, keadaan semula dikembalikan.
 * Log repositori publik bisa dibaca siapa saja: jangan pernah mencetak rahasia, ID proyek, atau balasan mentah dari Google. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const AKAR = path.resolve(__dirname, '../..'), E = process.env;
const API = E.UJI_API || 'https://script.googleapis.com', TOKEN = E.UJI_TOKEN || 'https://oauth2.googleapis.com/token', JEDA = +E.UJI_JEDA || 5000, BATAS = +E.UJI_BATAS || 180000;
const MODE = (E.MODE || 'periksa').trim(), OTOMATIS = E.GITHUB_EVENT_NAME === 'push', JEJAK = /\[sebelumnya v(\d+)\]/;
const jeda = ms => new Promise(r => setTimeout(r, ms)), tulis = t => console.log(t), samarkan = t => { if (E.GITHUB_ACTIONS && t) tulis('::add-mask::' + t); };   // GitHub mengganti nilai ini dengan *** di seluruh log
class Henti extends Error { }
const henti = (t, ditolak) => { const e = new Henti(t); e.ditolak = !!ditolak; throw e; };   // ditolak = Google menolak permintaannya (4xx), jadi tidak ada yang berubah karenanya

/* ---------- kode di repositori */
function berkasRepo() {
  const s = fs.readFileSync(E.UJI_DEMO || path.join(AKAR, 'demo/demo.js'), 'utf8').replace(/\r\n/g, '\n'), re = /\/\* ===== backend\/([\w.]+)[^\n]*===== \*\/\n/g, b = [], out = {}; let m;
  while ((m = re.exec(s))) b.push({ nama: m[1], awal: m.index, isi: re.lastIndex });
  b.forEach((x, i) => {
    if (x.nama === '15_Foto_Contoh.gs') return;                     // di demo hanya potongannya; berkas lengkapnya sudah ada di Apps Script
    const akhir = b[i + 1] ? b[i + 1].awal : s.indexOf('  function __reset()', x.isi); if (akhir < 0) henti('Akhir kode server tidak ditemukan di demo/demo.js.');
    const isi = s.slice(x.isi, akhir).replace(/\s+$/, '') + '\n'; try { new vm.Script(isi, { filename: x.nama }); } catch (e) { henti(x.nama + ' tidak bisa dibaca sebagai kode: ' + e.message); }
    out[x.nama.replace(/\.gs$/, '')] = isi;
  });
  if (Object.keys(out).length < 17 || !out['00_Config'] || !out['04_Kode']) henti('Kode server di repositori tidak lengkap: hanya ' + Object.keys(out).length + ' berkas.');
  return out;
}
const versiDari = isi => ((isi || '').match(/APP_VERSION\s*=\s*'(\d+\.\d+\.\d+)'/) || [])[1] || '';
const banding = (a, b) => { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0); return 0; };
function alamatSitus() {
  const u = (fs.readFileSync(E.UJI_CONFIG || path.join(AKAR, 'js/config.js'), 'utf8').match(/GAS_API_URL:\s*'([^']+)'/) || [])[1] || '', m = u.match(/^https?:\/\/[^/]+\/macros\/s\/([\w-]+)\/exec$/);
  if (!m) henti('Alamat server di js/config.js tidak dikenali.'); return { url: u, id: m[1] };
}

/* ---------- izin yang disimpan sebagai rahasia di GitHub */
function bacaIzin(t) {
  let o; try { o = JSON.parse(t); } catch (e) { henti('Isi rahasia IZIN_APPS_SCRIPT terpotong atau bukan dari berkas .clasprc.json. Salin ulang seluruh isinya.'); }
  const k = o.tokens && (o.tokens.default || Object.values(o.tokens).filter(Boolean)[0]), l = o.token && o.oauth2ClientSettings, c = k || (l && { client_id: l.clientId, client_secret: l.clientSecret, refresh_token: o.token.refresh_token });
  if (!c || !c.client_id || !c.client_secret || !c.refresh_token) henti('Rahasia IZIN_APPS_SCRIPT belum berisi login yang selesai. Ulangi langkah login, lalu salin lagi isinya.');
  samarkan(c.refresh_token); samarkan(c.client_secret); return c;
}
function bacaProyek(t) { const m = t.trim().match(/\/projects\/([\w-]{20,})/) || t.trim().match(/^([\w-]{20,})$/); if (!m) henti('Rahasia PROYEK_APPS_SCRIPT harus berisi alamat proyek Apps Script, yang mengandung /projects/.'); samarkan(m[1]); return m[1]; }
async function masuk(izin) {
  const r = await fetch(TOKEN, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ client_id: izin.client_id, client_secret: izin.client_secret, refresh_token: izin.refresh_token, grant_type: 'refresh_token' }) }).catch(() => null);
  const o = r && await r.json().catch(() => ({})); if (r && r.ok && o.access_token) { samarkan(o.access_token); return o.access_token; }
  henti(o && o.error === 'invalid_grant' ? 'Izin Google sudah tidak berlaku (dicabut, atau lebih dari 6 bulan tidak dipakai). Ulangi langkah login, lalu perbarui rahasia IZIN_APPS_SCRIPT.' : 'Google menolak permintaan masuk' + (r ? ' (kode ' + r.status + ').' : ': tidak tersambung.'));
}

/* ---------- Apps Script API */
function klien(token, proyek) {
  return async function (cara, alamat, isi, ulang) {
    for (let n = 0; ; n++) {
      let r = null, o = {}; try { r = await fetch(API + '/v1/projects/' + proyek + alamat, { method: cara, headers: Object.assign({ authorization: 'Bearer ' + token }, isi ? { 'content-type': 'application/json' } : {}), body: isi ? JSON.stringify(isi) : undefined }); o = await r.json().catch(() => ({})); } catch (e) { }
      if (r && r.ok) return o;
      if (ulang !== false && n < 3 && (!r || r.status === 429 || r.status >= 500)) { await jeda(JEDA * (n + 1)); continue; }
      const p = String(o.error && o.error.message || ''), tolak = !!r && r.status >= 400 && r.status < 500;
      if (/has not enabled the Apps Script API/i.test(p)) henti('Apps Script API belum dinyalakan. Buka script.google.com/home/usersettings dengan akun pemilik aplikasi, nyalakan, tunggu beberapa menit, lalu coba lagi.', tolak);
      if (r && r.status === 404) henti('Proyek Apps Script tidak ditemukan. Periksa rahasia PROYEK_APPS_SCRIPT.', tolak);
      if (r && r.status === 403) henti(/insufficient|scope/i.test(p) ? 'Izin login kurang lengkap. Ulangi langkah login dan centang semua izin yang diminta.' : 'Akun yang login tidak boleh mengubah proyek ini. Login dengan akun Google pemilik aplikasi.', tolak);
      henti('Apps Script menolak ' + cara + ' ' + alamat.replace(/\/deployments\/.*/, '/deployments/…') + (r ? ' (kode ' + r.status + ', ' + String(o.error && o.error.status || 'tanpa keterangan') + ').' : ': tidak tersambung.'), tolak);
    }
  };
}
const ramping = f => ({ name: f.name, type: f.type, source: f.source }), rapi = t => String(t).replace(/\r\n/g, '\n').trimEnd(), sama = (a, b) => rapi(a) === rapi(b);
async function tanya(url, q) { try { const r = await fetch(url + '?' + q, { redirect: 'follow' }), o = await r.json(); return o && o.ok && o.data || ''; } catch (e) { return ''; } }
const versiTayang = async url => (await tanya(url, 'cek=' + Date.now())).versi || '';
async function tungguVersi(url, mau) { const habis = Date.now() + BATAS; let v = ''; for (; ;) { v = await versiTayang(url); if (v === mau || Date.now() > habis) return v; await jeda(JEDA); } }
async function bisaBacaData(url) { for (let n = 1; n <= 7; n++) { if (await tanya(url, 'w=pasang' + Date.now()) === 'ok') return true; await jeda(JEDA * n); } return false; }   // memuat tabel seperti saat aplikasi dibuka; gagal bila akun yang memasang tidak boleh membuka spreadsheet-nya

async function jalan() {
  if (['periksa', 'pasang', 'kembalikan'].indexOf(MODE) < 0) henti('Mode tidak dikenal: ' + MODE);
  const repo = berkasRepo(), vRepo = versiDari(repo['00_Config']), situs = alamatSitus(); if (!vRepo) henti('Nomor versi server tidak ditemukan di kode.');
  tulis('Kode server di GitHub : ' + vRepo + ' (' + Object.keys(repo).length + ' berkas)');
  if (!(E.IZIN_APPS_SCRIPT || '').trim() || !(E.PROYEK_APPS_SCRIPT || '').trim()) {
    const t = 'Pemasangan otomatis belum disiapkan: rahasia IZIN_APPS_SCRIPT dan PROYEK_APPS_SCRIPT belum diisi. Server tidak diubah.'; if (OTOMATIS) { tulis('::notice::' + t); return; } henti(t);
  }
  const api = klien(await masuk(bacaIzin(E.IZIN_APPS_SCRIPT)), bacaProyek(E.PROYEK_APPS_SCRIPT));

  /* pastikan ini proyek yang benar sebelum mengubah apa pun */
  const lama = ((await api('GET', '/content')).files || []).map(ramping), punya = n => lama.filter(f => f.name === n)[0], manifes = punya('appsscript');
  if (!punya('00_Config') || !punya('04_Kode') || !manifes) henti('Proyek ini bukan server Smart Attendance: 00_Config, 04_Kode, atau appsscript.json tidak ada. Periksa rahasia PROYEK_APPS_SCRIPT.');
  const dep = await api('GET', '/deployments/' + situs.id).catch(e => { if (e instanceof Henti && /tidak ditemukan/.test(e.message)) henti('Alamat server di js/config.js bukan milik proyek ini. Periksa rahasia PROYEK_APPS_SCRIPT.'); throw e; });
  const web = d => ((d.entryPoints || []).filter(x => x.entryPointType === 'WEB_APP')[0] || {}).webApp, wa = web(dep), vLama = (dep.deploymentConfig || {}).versionNumber, ket = String((dep.deploymentConfig || {}).description || '');
  if (!wa || !vLama) henti('Deployment yang dipakai situs bukan aplikasi web yang sudah diterbitkan.');
  const tayang = await versiTayang(situs.url), vSkrip = versiDari(punya('00_Config').source);
  tulis('Versi yang tayang     : ' + (tayang || 'tidak menjawab') + ' (versi Apps Script nomor ' + vLama + ')'); tulis('Kode di Apps Script   : ' + (vSkrip || 'tidak diketahui'));

  const arahkan = async (nomor, k) => web(await api('PUT', '/deployments/' + situs.id, { deploymentConfig: { versionNumber: nomor, manifestFileName: 'appsscript', description: k } }));
  const pulihkan = async (isi, sudahArah) => {
    const g = []; if (sudahArah) await arahkan(vLama, ket).catch(() => g.push('alamat server')); if (isi) await api('PUT', '/content', { files: lama }).catch(() => g.push('isi berkas'));
    return g.length ? ' PENTING: ' + g.join(' dan ') + ' gagal dikembalikan. Buka Apps Script → Deploy → Kelola deployment, lalu pilih versi nomor ' + vLama + '.' : ' Keadaan semula sudah dikembalikan.';
  };

  if (MODE === 'kembalikan') {
    const m = ket.match(JEJAK); if (!m) henti('Tidak ada pemasangan otomatis yang bisa dikembalikan.');
    const nomor = +m[1], isi = ((await api('GET', '/content?versionNumber=' + nomor)).files || []).map(ramping), mau = versiDari((isi.filter(f => f.name === '00_Config')[0] || {}).source); if (!mau) henti('Isi versi nomor ' + nomor + ' tidak bisa dibaca.');
    let arah = false; try { await api('PUT', '/content', { files: isi }); arah = true; if (!await arahkan(nomor, 'Smart Attendance ' + mau + ' (dikembalikan)')) henti('Alamat aplikasi web hilang setelah dikembalikan.'); } catch (e) { henti(e.message + await pulihkan(true, arah)); }
    const v = await tungguVersi(situs.url, mau); if (v !== mau) henti('Sudah diarahkan ke versi nomor ' + nomor + ', tetapi server menjawab ' + (v || 'tidak ada') + '. Coba periksa lagi beberapa menit lagi.'); tulis('SELESAI: server kembali ke ' + mau + '.'); return;
  }

  /* gabungkan: ganti yang ada, tambah yang baru, biarkan sisanya */
  let mf; try { mf = JSON.parse(manifes.source); } catch (e) { henti('appsscript.json di Apps Script tidak bisa dibaca.'); }
  const atur = wa.entryPointConfig || {}; let isiMf = manifes.source;
  if (atur.access && atur.executeAs && (!mf.webapp || mf.webapp.access !== atur.access || mf.webapp.executeAs !== atur.executeAs)) { mf.webapp = { executeAs: atur.executeAs, access: atur.access }; isiMf = JSON.stringify(mf, null, 2); }   // tanpa ini, alamat /exec berhenti menjadi aplikasi web
  const baru = lama.map(f => f.name === 'appsscript' ? { name: f.name, type: f.type, source: isiMf } : f.type === 'SERVER_JS' && repo[f.name] ? { name: f.name, type: f.type, source: repo[f.name] } : f);
  Object.keys(repo).sort().forEach(n => { if (!punya(n)) baru.push({ name: n, type: 'SERVER_JS', source: repo[n] }); });
  const ubah = baru.filter(f => !punya(f.name) || !sama(punya(f.name).source, f.source));
  tulis('Berkas yang berubah   : ' + (ubah.length || 'tidak ada')); ubah.forEach(f => tulis('  ' + (punya(f.name) ? 'ganti  ' : 'tambah ') + f.name));
  const diam = baru.filter(f => ubah.indexOf(f) < 0), asing = diam.filter(f => !repo[f.name] && ['appsscript', '15_Foto_Contoh'].indexOf(f.name) < 0); tulis('Berkas yang dibiarkan : ' + diam.length + (asing.length ? ', termasuk ' + asing.length + ' berkas di luar Smart Attendance' : ''));
  if (MODE === 'periksa') { tulis('SELESAI: sambungan berfungsi. Server tidak diubah. Sakelar Apps Script API baru terbaca saat pasang.'); return; }

  if (tayang && banding(vRepo, tayang) < 0) henti('Kode di GitHub (' + vRepo + ') lebih lama daripada yang tayang (' + tayang + '). Server tidak diubah.');
  if (!ubah.length && tayang === vRepo) { tulis('SELESAI: server sudah ' + vRepo + ', tidak ada yang perlu dipasang.'); return; }
  let ditulis = false, diarahkan = false, nomor;
  try {
    await api('PUT', '/content', { files: baru }).catch(e => { ditulis = !e.ditolak; throw e; }); ditulis = true;
    const cek = (await api('GET', '/content')).files || []; baru.forEach(f => { const x = cek.filter(y => y.name === f.name)[0]; if (!x || (f.type === 'SERVER_JS' && !sama(x.source, f.source))) henti('Isi ' + f.name + ' di Apps Script tidak sama dengan yang dikirim.'); });
    nomor = (await api('POST', '/versions', { description: 'Smart Attendance ' + vRepo }, false)).versionNumber; if (!nomor) henti('Versi baru tidak terbentuk.');
    diarahkan = true; const w = await arahkan(nomor, 'Smart Attendance ' + vRepo + ' [sebelumnya v' + vLama + ']'); if (!w || (wa.url && w.url && w.url !== wa.url)) henti('Alamat aplikasi web berubah setelah diterbitkan.');
    const v = await tungguVersi(situs.url, vRepo); if (v !== vRepo) henti('Server baru tidak menjawab dengan benar (menjawab ' + (v || 'kosong') + ').');
    if (!await bisaBacaData(situs.url)) henti('Server baru tidak bisa membaca data. Pastikan login memakai akun Google pemilik aplikasi.');
  } catch (e) { henti((e instanceof Henti ? e.message : 'Kesalahan tak terduga.') + (ditulis ? await pulihkan(true, diarahkan) : ' Server tidak diubah.')); }
  tulis('SELESAI: server ' + vRepo + ' sudah tayang (versi Apps Script nomor ' + nomor + ', sebelumnya nomor ' + vLama + ').');
}
jalan().catch(e => { tulis((E.GITHUB_ACTIONS ? '::error::' : 'GAGAL: ') + (e instanceof Henti ? e.message : 'Kesalahan tak terduga di skrip pemasangan (' + e.name + ').')); process.exit(1); });
