/* Smart Attendance: MODE DEMO (dibangun otomatis oleh tools/bangun-demo.js).
   Menjalankan kode backend Google Apps Script yang SAMA di peramban dengan simulator
   SpreadsheetApp/CacheService/PropertiesService. Data tersimpan di localStorage peramban ini.
   Dipakai bila GAS_API_URL di js/config.js kosong, atau lewat tombol akun demo di halaman masuk (datanya lalu di sessionStorage tab itu). */
/**
 * Simulator layanan Google Apps Script (SpreadsheetApp, CacheService, PropertiesService,
 * LockService, Utilities, DriveApp, MailApp, UrlFetchApp, ContentService, ScriptApp).
 * Dipakai untuk: (1) uji backend di Node, (2) MODE DEMO di peramban (tanpa server).
 * Menghitung getValues/setValues agar anggaran kinerja turbo2 bisa diuji.
 */
(function (root) {
  'use strict';
  /* ---------- SHA-256 & HMAC murni (sinkron, Node + peramban) ---------- */
  var K = new Uint32Array([0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3,
    0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d,
    0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a,
    0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2]);
  function sha256(msg) {                                   // msg: Uint8Array → Uint8Array(32)
    var l = msg.length, nb = ((l + 9 + 63) >> 6) << 6, b = new Uint8Array(nb); b.set(msg); b[l] = 0x80;
    var bits = l * 8; b[nb - 4] = bits >>> 24; b[nb - 3] = bits >>> 16; b[nb - 2] = bits >>> 8; b[nb - 1] = bits; b[nb - 5] = Math.floor(bits / 4294967296);
    var H = new Uint32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]), W = new Uint32Array(64);
    for (var o = 0; o < nb; o += 64) {
      for (var i = 0; i < 16; i++) W[i] = (b[o + i * 4] << 24) | (b[o + i * 4 + 1] << 16) | (b[o + i * 4 + 2] << 8) | b[o + i * 4 + 3];
      for (i = 16; i < 64; i++) {
        var x = W[i - 15], y = W[i - 2];
        var s0 = ((x >>> 7) | (x << 25)) ^ ((x >>> 18) | (x << 14)) ^ (x >>> 3), s1 = ((y >>> 17) | (y << 15)) ^ ((y >>> 19) | (y << 13)) ^ (y >>> 10);
        W[i] = (W[i - 16] + s0 + W[i - 7] + s1) | 0;
      }
      var a = H[0], c = H[1], d = H[2], e = H[3], f = H[4], g = H[5], h = H[6], k = H[7];
      for (i = 0; i < 64; i++) {
        var S1 = ((f >>> 6) | (f << 26)) ^ ((f >>> 11) | (f << 21)) ^ ((f >>> 25) | (f << 7)), ch = (f & g) ^ (~f & h);
        var t1 = (k + S1 + ch + K[i] + W[i]) | 0, S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10)), mj = (a & c) ^ (a & d) ^ (c & d);
        var t2 = (S0 + mj) | 0; k = h; h = g; g = f; f = (e + t1) | 0; e = d; d = c; c = a; a = (t1 + t2) | 0;
      }
      H[0] = (H[0] + a) | 0; H[1] = (H[1] + c) | 0; H[2] = (H[2] + d) | 0; H[3] = (H[3] + e) | 0; H[4] = (H[4] + f) | 0; H[5] = (H[5] + g) | 0; H[6] = (H[6] + h) | 0; H[7] = (H[7] + k) | 0;
    }
    var out = new Uint8Array(32); for (i = 0; i < 8; i++) { out[i * 4] = H[i] >>> 24; out[i * 4 + 1] = H[i] >>> 16; out[i * 4 + 2] = H[i] >>> 8; out[i * 4 + 3] = H[i]; }
    return out;
  }
  function hmac256(key, msg) {
    if (key.length > 64) key = sha256(key);
    var k = new Uint8Array(64); k.set(key);
    var ip = new Uint8Array(64 + msg.length), op = new Uint8Array(96);
    for (var i = 0; i < 64; i++) { ip[i] = k[i] ^ 0x36; op[i] = k[i] ^ 0x5c; }
    ip.set(msg, 64); op.set(sha256(ip), 64); return sha256(op);
  }
  var enc = new TextEncoder(), dec = new TextDecoder();
  function keBytes(v) { if (typeof v === 'string') return enc.encode(v); var u = new Uint8Array(v.length); for (var i = 0; i < v.length; i++) u[i] = v[i] & 0xff; return u; }
  function keSigned(u) { var a = new Array(u.length); for (var i = 0; i < u.length; i++) a[i] = u[i] > 127 ? u[i] - 256 : u[i]; return a; }
  var B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  function b64enc(u) { var s = '', i; for (i = 0; i + 2 < u.length; i += 3) { var n = (u[i] << 16) | (u[i + 1] << 8) | u[i + 2]; s += B64[n >> 18 & 63] + B64[n >> 12 & 63] + B64[n >> 6 & 63] + B64[n & 63]; }
    if (u.length - i === 1) { var m = u[i] << 16; s += B64[m >> 18 & 63] + B64[m >> 12 & 63] + '=='; } else if (u.length - i === 2) { var p = (u[i] << 16) | (u[i + 1] << 8); s += B64[p >> 18 & 63] + B64[p >> 12 & 63] + B64[p >> 6 & 63] + '='; }
    return s; }
  function b64dec(s) { s = String(s).replace(/[^A-Za-z0-9+/]/g, ''); var out = [], bits = 0, val = 0; for (var i = 0; i < s.length; i++) { val = (val << 6) | B64.indexOf(s[i]); bits += 6; if (bits >= 8) { bits -= 8; out.push((val >> bits) & 255); } } return new Uint8Array(out); }
  function uuid() { var r = new Uint8Array(16); (root.crypto && root.crypto.getRandomValues ? root.crypto.getRandomValues(r) : r.forEach(function (_, i) { r[i] = Math.random() * 256 | 0; })); r[6] = (r[6] & 15) | 64; r[8] = (r[8] & 63) | 128;
    var h = Array.prototype.map.call(r, function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); return h.slice(0, 8) + '-' + h.slice(8, 12) + '-' + h.slice(12, 16) + '-' + h.slice(16, 20) + '-' + h.slice(20); }
  var _fmtC = {};
  function formatDate(d, tz, pola) {
    d = d instanceof Date ? d : new Date(d);
    var f = _fmtC[tz] || (_fmtC[tz] = new Intl.DateTimeFormat('en-US', { timeZone: tz || 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }));
    var p = {}; f.formatToParts(d).forEach(function (x) { p[x.type] = x.value; }); if (p.hour === '24') p.hour = '00';
    return pola.replace(/yyyy|MM|dd|HH|mm|ss/g, function (t) { return { yyyy: p.year, MM: p.month, dd: p.day, HH: p.hour, mm: p.minute, ss: p.second }[t]; });
  }

  function buatGas(opsi) {
    opsi = opsi || {};
    var stat = { baca: 0, tulis: 0, eksekusi: 0, cachePut: 0 }, simpan = opsi.simpan || function () { }, dbg = opsi.log || function () { };
    var state = opsi.state || { ss: {}, props: {}, files: {}, folders: {} };
    var cache = {};
    function tandai() { simpan(state); }
    /* ---------- Spreadsheet ---------- */
    function Range(sh, r, c, nr, nc) {
      if (r < 1 || c < 1 || nr < 1 || nc < 1) throw new Error('Koordinat rentang tidak valid (' + r + ',' + c + ',' + nr + ',' + nc + ') di ' + sh.nama);
      if (r + nr - 1 > sh.d.max || c + nc - 1 > (sh.d.maxc || 26)) throw new Error('Rentang di luar batas sheet ' + sh.nama + ' (baris ' + (r + nr - 1) + '/' + sh.d.max + ', kolom ' + (c + nc - 1) + '/' + (sh.d.maxc || 26) + ')');
      this.sh = sh; this.r = r; this.c = c; this.nr = nr; this.nc = nc;
    }
    Range.prototype.getValues = function () {
      stat.baca++; var d = this.sh.d.rows, out = [];
      for (var i = 0; i < this.nr; i++) { var row = d[this.r - 1 + i] || [], o = []; for (var j = 0; j < this.nc; j++) { var v = row[this.c - 1 + j]; o.push(v === undefined || v === null ? '' : v); } out.push(o); }
      return out;
    };
    Range.prototype.setValues = function (v) {
      stat.tulis++; var d = this.sh.d.rows;
      if (v.length !== this.nr || (v[0] && v[0].length !== this.nc)) throw new Error('Ukuran data (' + v.length + 'x' + (v[0] || []).length + ') tidak cocok dengan rentang (' + this.nr + 'x' + this.nc + ').');
      for (var i = 0; i < this.nr; i++) { var ri = this.r - 1 + i; d[ri] = d[ri] || []; for (var j = 0; j < this.nc; j++) { var x = v[i][j]; if (typeof x === 'string' && x[0] === "'") x = x.slice(1); d[ri][this.c - 1 + j] = x; } }
      if (this.r - 1 + this.nr > this.sh.d.max) this.sh.d.max = this.r - 1 + this.nr;
      tandai(); return this;
    };
    Range.prototype.clearContent = function () {
      stat.tulis++; var d = this.sh.d.rows;
      for (var i = 0; i < this.nr; i++) { var row = d[this.r - 1 + i]; if (!row) continue; for (var j = 0; j < this.nc; j++) row[this.c - 1 + j] = ''; }
      tandai(); return this;
    };
    ['setNumberFormat', 'setFontWeight', 'setBackground', 'setFontColor', 'setHorizontalAlignment'].forEach(function (m) { Range.prototype[m] = function () { return this; }; });
    function Sheet(ss, nama) { this.ss = ss; this.nama = nama; this.d = ss.d.sheets[nama]; }
    Sheet.prototype.getName = function () { return this.nama; };
    Sheet.prototype.getLastRow = function () { var r = this.d.rows; for (var i = r.length - 1; i >= 0; i--) { if (r[i] && r[i].some(function (x) { return x !== '' && x !== null && x !== undefined; })) return i + 1; } return 0; };
    Sheet.prototype.getLastColumn = function () { var m = 0; this.d.rows.forEach(function (r) { if (!r) return; for (var j = r.length - 1; j >= 0; j--) if (r[j] !== '' && r[j] !== undefined && r[j] !== null) { m = Math.max(m, j + 1); break; } }); return m; };
    Sheet.prototype.getMaxRows = function () { return this.d.max; };
    Sheet.prototype.getMaxColumns = function () { return this.d.maxc || 26; };
    Sheet.prototype.insertRowsAfter = function (a, n) { this.d.max += n; return this; };
    Sheet.prototype.insertColumnsAfter = function (a, n) { this.d.maxc = (this.d.maxc || 26) + n; return this; };
    Sheet.prototype.deleteColumns = function (a, n) { this.d.maxc = Math.max(1, (this.d.maxc || 26) - n); return this; };
    Sheet.prototype.getRange = function (r, c, nr, nc) { return new Range(this, r, c, nr || 1, nc || 1); };
    Sheet.prototype.getDataRange = function () { return new Range(this, 1, 1, Math.max(1, this.getLastRow()), Math.max(1, this.getLastColumn())); };
    Sheet.prototype.setFrozenRows = function () { return this; };
    function Spreadsheet(id) { this.id = id; this.d = state.ss[id]; }
    Spreadsheet.prototype.getId = function () { return this.id; };
    Spreadsheet.prototype.getName = function () { return this.d.nama; };
    Spreadsheet.prototype.getUrl = function () { return 'https://docs.google.com/spreadsheets/d/' + this.id + '/edit'; };
    Spreadsheet.prototype.getSheetByName = function (n) { return this.d.sheets[n] ? new Sheet(this, n) : null; };
    Spreadsheet.prototype.getSheets = function () { var s = this; return Object.keys(this.d.sheets).map(function (n) { return new Sheet(s, n); }); };
    Spreadsheet.prototype.insertSheet = function (n) { if (this.d.sheets[n]) throw new Error('Sheet ' + n + ' sudah ada'); this.d.sheets[n] = { rows: [], max: 1000, maxc: 26 }; tandai(); return new Sheet(this, n); };
    Spreadsheet.prototype.deleteSheet = function (sh) { delete this.d.sheets[sh.nama]; tandai(); };
    Spreadsheet.prototype.setSpreadsheetTimeZone = function () { return this; };
    var SpreadsheetApp = {
      openById: function (id) { if (!state.ss[id]) throw new Error('Spreadsheet tidak ditemukan: ' + id); return new Spreadsheet(id); },
      create: function (nama) { var id = 'SS' + uuid().replace(/-/g, '').slice(0, 20); state.ss[id] = { nama: nama, sheets: { Sheet1: { rows: [], max: 1000, maxc: 26 } } }; state.files[id] = { nama: nama, jenis: 'ss', dibuat: Date.now() }; tandai(); return new Spreadsheet(id); }
    };
    /* ---------- Cache (batas 100 KB per nilai seperti GAS) ---------- */
    function cHidup(k) { var e = cache[k]; if (!e) return null; if (e.x < Date.now()) { delete cache[k]; return null; } return e.v; }
    var scriptCache = {
      get: function (k) { return cHidup(k); },
      getAll: function (ks) { var o = {}; ks.forEach(function (k) { var v = cHidup(k); if (v !== null) o[k] = v; }); return o; },
      put: function (k, v, ttl) { v = String(v); if (v.length > 100000) throw new Error('Argumen terlalu besar: value'); stat.cachePut++; cache[k] = { v: v, x: Date.now() + (ttl || 600) * 1000 }; },
      putAll: function (m, ttl) { Object.keys(m).forEach(function (k) { scriptCache.put(k, m[k], ttl); }); },
      remove: function (k) { delete cache[k]; }, removeAll: function (ks) { ks.forEach(function (k) { delete cache[k]; }); }
    };
    var CacheService = { getScriptCache: function () { return scriptCache; } };
    /* ---------- Properties ---------- */
    var store = {
      getProperties: function () { return Object.assign({}, state.props); }, getProperty: function (k) { return state.props[k] === undefined ? null : state.props[k]; },
      setProperty: function (k, v) { state.props[k] = String(v); tandai(); return store; }, setProperties: function (o) { Object.keys(o).forEach(function (k) { state.props[k] = String(o[k]); }); tandai(); return store; },
      deleteProperty: function (k) { delete state.props[k]; tandai(); return store; }
    };
    var PropertiesService = { getScriptProperties: function () { return store; } };
    /* ---------- Lock (tidak re-entrant: menangkap kunci bersarang) ---------- */
    function buatLock(nama) { var dipegang = false; return { tryLock: function () { if (dipegang) { dbg('PERINGATAN: kunci ' + nama + ' bersarang'); return false; } dipegang = true; return true; }, waitLock: function () { dipegang = true; }, releaseLock: function () { dipegang = false; }, hasLock: function () { return dipegang; } }; }
    var sLock = buatLock('script'), uLock = buatLock('user');
    var LockService = { getScriptLock: function () { return sLock; }, getUserLock: function () { return uLock; }, getDocumentLock: function () { return sLock; } };
    /* ---------- Utilities ---------- */
    function Blob(bytes, mime, nama) { this.b = bytes; this.m = mime || 'application/octet-stream'; this.n = nama || ''; }
    Blob.prototype.getBytes = function () { return keSigned(this.b); };
    Blob.prototype.getDataAsString = function () { return dec.decode(this.b); };
    Blob.prototype.getContentType = function () { return this.m; };
    Blob.prototype.getName = function () { return this.n; };
    Blob.prototype.setName = function (n) { this.n = n; return this; };
    var Utilities = {
      DigestAlgorithm: { SHA_256: 'SHA_256', MD5: 'MD5' }, Charset: { UTF_8: 'UTF_8' },
      getUuid: uuid,
      computeDigest: function (alg, v) { return keSigned(sha256(keBytes(v))); },
      computeHmacSha256Signature: function (v, k) { return keSigned(hmac256(keBytes(k), keBytes(v))); },
      base64Encode: function (v) { return b64enc(keBytes(v)); },
      base64EncodeWebSafe: function (v) { return b64enc(keBytes(v)).replace(/\+/g, '-').replace(/\//g, '_'); },
      base64Decode: function (s) { return keSigned(b64dec(s)); },
      base64DecodeWebSafe: function (s) { return keSigned(b64dec(String(s).replace(/-/g, '+').replace(/_/g, '/'))); },
      newBlob: function (d, mime, nama) { return new Blob(keBytes(d), mime, nama); },
      formatDate: formatDate, sleep: function () { }
    };
    var Session = { getScriptTimeZone: function () { return 'Asia/Jakarta'; } };
    /* ---------- Drive ---------- */
    function Folder(id) { this.id = id; }
    function iter(arr) { var i = 0; return { hasNext: function () { return i < arr.length; }, next: function () { return arr[i++]; } }; }
    Folder.prototype.getId = function () { return this.id; };
    Folder.prototype.getName = function () { return state.folders[this.id].nama; };
    Folder.prototype.createFolder = function (n) { var id = 'FD' + uuid().slice(0, 13); state.folders[id] = { nama: n, induk: this.id, dibuat: Date.now() }; tandai(); return new Folder(id); };
    Folder.prototype.getFoldersByName = function (n) { var me = this.id; return iter(Object.keys(state.folders).filter(function (k) { return state.folders[k].induk === me && state.folders[k].nama === n && !state.folders[k].trash; }).map(function (k) { return new Folder(k); })); };
    Folder.prototype.getFolders = function () { var me = this.id; return iter(Object.keys(state.folders).filter(function (k) { return state.folders[k].induk === me && !state.folders[k].trash; }).map(function (k) { return new Folder(k); })); };
    Folder.prototype.getFilesByName = function (n) { var me = this.id; return iter(Object.keys(state.files).filter(function (k) { return state.files[k].induk === me && state.files[k].nama === n && !state.files[k].trash; }).map(function (k) { return new File(k); })); };
    Folder.prototype.getFiles = function () { var me = this.id; return iter(Object.keys(state.files).filter(function (k) { return state.files[k].induk === me && !state.files[k].trash; }).map(function (k) { return new File(k); })); };
    Folder.prototype.createFile = function (blob) { var id = 'FL' + uuid().replace(/-/g, '').slice(0, 20); state.files[id] = { nama: blob.n, mime: blob.m, b64: b64enc(blob.b), induk: this.id, dibuat: Date.now() }; tandai(); return new File(id); };
    Folder.prototype.setTrashed = function (t) { state.folders[this.id].trash = !!t; tandai(); return this; };
    function File(id) { this.id = id; }
    File.prototype.getId = function () { return this.id; };
    File.prototype.getName = function () { return state.files[this.id].nama; };
    File.prototype.getUrl = function () { return 'https://drive.google.com/file/d/' + this.id + '/view'; };
    File.prototype.getDateCreated = function () { return new Date(state.files[this.id].dibuat); };
    File.prototype.getBlob = function () { var f = state.files[this.id], ulang = !f.b64 && opsi.gambarUlang ? opsi.gambarUlang(this.id, f) : ''; return new Blob(ulang ? keBytes(ulang) : b64dec(f.b64 || ''), f.mime, f.nama); };
    File.prototype.isTrashed = Folder.prototype.isTrashed = function () { return !!(state.files[this.id] || state.folders[this.id]).trash; };
    File.prototype.setTrashed = function (t) { state.files[this.id].trash = !!t; tandai(); return this; };
    File.prototype.moveTo = function (f) { state.files[this.id].induk = f.id; tandai(); return this; };
    File.prototype.makeCopy = function (n, folder) { var id = 'FL' + uuid().replace(/-/g, '').slice(0, 20); state.files[id] = { nama: n, jenis: 'salinan', induk: folder.id, dibuat: Date.now() }; tandai(); return new File(id); };
    var DriveApp = {
      createFolder: function (n) { var id = 'FD' + uuid().slice(0, 13); state.folders[id] = { nama: n, induk: '', dibuat: Date.now() }; tandai(); return new Folder(id); },
      getRootFolder: function () { return new Folder(''); },
      getFolderById: function (id) { if (!state.folders[id] || state.folders[id].trash) throw new Error('Folder tidak ditemukan'); return new Folder(id); },
      getFileById: function (id) { if (!state.files[id]) throw new Error('Berkas tidak ditemukan'); return new File(id); }
    };
    var terkirim = [];
    var MailApp = { sendEmail: function (o) { terkirim.push({ kanal: 'EMAIL', o: o }); }, getRemainingDailyQuota: function () { return 100; } };
    var UrlFetchApp = { fetchAll: function (d) { return d.map(function (x) { return UrlFetchApp.fetch(x.url, x); }); }, fetch: function (url, o) { terkirim.push({ kanal: 'URL', url: url, o: o });
      var body = /validate/.test(url) ? { status: true, registered: String((o.payload || {}).target || '').split(',').filter(function (x, i) { return i % 5 !== 4; }), not_registered: [] } : { status: true, detail: 'demo: pesan tidak benar-benar dikirim' };
      return { getResponseCode: function () { return 200; }, getContentText: function () { return JSON.stringify(body); } }; } };
    var ContentService = { MimeType: { JSON: 'JSON' }, createTextOutput: function (s) { return { s: s, setMimeType: function () { return this; }, getContent: function () { return this.s; } }; } };
    var builder = { timeBased: function () { return builder; }, everyMinutes: function () { return builder; }, atHour: function () { return builder; }, everyDays: function () { return builder; }, inTimezone: function () { return builder; }, create: function () { return {}; } };
    var ScriptApp = { getProjectTriggers: function () { return []; }, newTrigger: function () { return builder; } };
    var logs = [];
    var Logger = { log: function (s) { logs.push(String(s)); dbg(String(s)); } };
    return { SpreadsheetApp: SpreadsheetApp, CacheService: CacheService, PropertiesService: PropertiesService, LockService: LockService, Utilities: Utilities, Session: Session,
      DriveApp: DriveApp, MailApp: MailApp, UrlFetchApp: UrlFetchApp, ContentService: ContentService, ScriptApp: ScriptApp, Logger: Logger,
      _stat: stat, _state: state, _cache: cache, _terkirim: terkirim, _logs: logs, _sha256: sha256 };
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = { buatGas: buatGas };
  else root.buatGas = buatGas;
})(typeof globalThis !== 'undefined' ? globalThis : this);

window.DEMO = (function () {
  'use strict';
  var KUNCI = window.TAB_DEMO ? 'demo_data' : 'sa_demo_v1', GD = window.TAB_DEMO ? sessionStorage : localStorage, state = null, simpanT = null;
  try { state = JSON.parse(GD.getItem(KUNCI) || 'null'); } catch (e) { state = null; }
  function simpan(st) {
    clearTimeout(simpanT); if (Demo.usai) return;   // sedang keluar dari demo: jangan tulis lagi data yang baru dibuang
    simpanT = setTimeout(function () {
      if (Demo.usai) return;
      var salin = { ss: st.ss, props: st.props, folders: st.folders, files: {} }, ids = Object.keys(st.files).sort(function (a, b) { return st.files[b].dibuat - st.files[a].dibuat; });
      // foto contoh tidak disimpan isinya: digambar ulang saat dibuka, supaya tidak menghabiskan jatah foto absen yang baru
      var contoh = function (f) { return f.mime === 'image/svg+xml'; }, asli = ids.filter(function (id) { return !contoh(st.files[id]); });
      ids.forEach(function (id) { if (contoh(st.files[id])) salin.files[id] = Object.assign({}, st.files[id], { b64: '' }); }); ids = asli;
      ids.forEach(function (id, i) { var f = st.files[id]; salin.files[id] = i < 40 ? f : Object.assign({}, f, { b64: '' }); });
      try { GD.setItem(KUNCI, JSON.stringify(salin)); }
      catch (e) { ids.forEach(function (id, i) { if (i >= 8) salin.files[id] = Object.assign({}, st.files[id], { b64: '' }); }); try { GD.setItem(KUNCI, JSON.stringify(salin)); } catch (e2) { console.warn('Penyimpanan demo penuh'); } }
    }, 500);
  }
  function gambarUlang(id, f) {
    var m = /^(.+)_(profil|masuk1|masuk2|pulang1|pulang2|surat_[\d-]+)\.svg$/.exec(f.nama || ''), k = m && DB.find('Karyawan', function (x) { return x.nik === m[1]; }); if (!k) return '';
    if (m[2].indexOf('surat_') !== 0) return gambarContoh_(k.nama, k.jenis_kelamin, m[2]);
    var p = DB.find('Pengajuan', function (x) { return x.lampiran === id; }); return p ? suratContoh_(k, p) : '';
  }
  var G = buatGas({ state: state || undefined, simpan: simpan, gambarUlang: gambarUlang });
  var SpreadsheetApp = G.SpreadsheetApp, CacheService = G.CacheService, PropertiesService = G.PropertiesService, LockService = G.LockService, Utilities = G.Utilities,
    Session = G.Session, DriveApp = G.DriveApp, MailApp = G.MailApp, UrlFetchApp = G.UrlFetchApp, ContentService = G.ContentService, ScriptApp = G.ScriptApp, Logger = G.Logger;
/* ===== backend/00_Config.gs ===== */
/**
 * ============================================================
 *  SMART ATTENDANCE — Konfigurasi Inti
 *  Berkas ini hanya berisi konstanta literal (aman untuk urutan
 *  muat berkas GAS). Jangan merujuk fungsi/variabel berkas lain
 *  di tingkat atas berkas mana pun.
 * ============================================================
 */
var APP_VERSION = '1.16.0';
var SKEMA_VERSI = '13';                                            // naik bila ada tab/kolom baru → skema ditambah otomatis (lihat pastikanSkema_)
var APP_NAMA = 'Smart Attendance';
var ZONA_DEFAULT = 'Asia/Jakarta';

/* ---------- Peran ---------- */
var SEMUA_PERAN = ['SUPERADMIN', 'OWNER', 'HRD', 'MANAGER', 'KARYAWAN'];
var PERAN_ADMIN = ['SUPERADMIN', 'OWNER', 'HRD', 'MANAGER'];
var LABEL_PERAN = { SUPERADMIN: 'Super Admin', OWNER: 'Owner', HRD: 'HRD', MANAGER: 'Manager', KARYAWAN: 'Karyawan' };
var PENANDA = { PETUGAS_SCAN: 'Petugas Pos Scan QR', LAPANGAN: 'Karyawan lapangan (boleh absen dari lokasi mana pun)' };

/* ---------- Skema database (Google Sheets) ----------
 * Setiap tab: kolom berurutan. Semua tab memakai 'id' sebagai kunci.
 * 'Absensi' dan 'Istirahat' dipartisi per bulan → tab 'Absensi_YYYYMM', 'Istirahat_YYYYMM'.
 * 'log' = tab hanya-tambah (dibaca dari ekor, tidak di-cache utuh).
 */
var SKEMA = {
  Karyawan: ['id', 'nik', 'nama', 'email', 'no_hp', 'id_departemen', 'id_cabang', 'jabatan', 'id_jadwal', 'role', 'status',
    'password_hash', 'salt', 'wajib_ganti_sandi', 'sesi_ver', 'tanggal_masuk', 'id_atasan', 'penanda', 'token_qr',
    'cakupan_cabang', 'optout_pengumuman', 'status_wa', 'jenis_kelamin', 'status_kerja', 'akhir_kontrak', 'perpanjangan_ke', 'mulai_kontrak', 'riwayat_kontrak', 'tanggal_keluar', 'created_at', 'updated_at', 'deleted_at'],
  Departemen: ['id', 'nama', 'id_manager', 'created_at', 'updated_at', 'deleted_at'],
  Cabang: ['id', 'nama', 'alamat', 'lat', 'lng', 'radius_meter', 'zona_waktu', 'upah_minimum', 'created_at', 'updated_at', 'deleted_at'],
  Jadwal: ['id', 'nama_shift', 'jam_masuk', 'jam_pulang', 'toleransi_menit', 'hari_kerja', 'warna', 'istirahat_menit', 'created_at', 'updated_at', 'deleted_at'],      // istirahat_menit kosong = ikut Pengaturan, 0 = tidak dicatat
  // Jadwal berlaku per tanggal: baris terakhir dengan mulai <= tanggal yang dipakai. rotasi = daftar id_jadwal bergilir tiap minggu.
  Riwayat_Jadwal: ['id', 'id_karyawan', 'mulai', 'id_jadwal', 'rotasi', 'catatan', 'oleh', 'created_at', 'updated_at', 'deleted_at'],
  // Isi shift sebelum diubah, berlaku sampai tanggal 'sampai' (agar laporan lama tidak ikut berubah)
  Versi_Shift: ['id', 'id_jadwal', 'sampai', 'nama_shift', 'jam_masuk', 'jam_pulang', 'toleransi_menit', 'hari_kerja', 'istirahat_menit', 'created_at', 'updated_at', 'deleted_at'],
  Hari_Libur: ['id', 'tanggal', 'keterangan', 'jenis', 'created_at', 'updated_at', 'deleted_at'],
  Perangkat: ['id', 'id_karyawan', 'device_hash', 'model', 'status', 'tanggal_daftar', 'terakhir_dipakai', 'catatan', 'created_at', 'updated_at', 'deleted_at'],
  Biometrik: ['id', 'id_karyawan', 'emb', 'versi_model', 'status', 'tanggal_enroll', 'status_consent', 'tanggal_consent', 'foto_ref', 'created_at', 'updated_at', 'deleted_at'],
  Absensi: ['id', 'id_karyawan', 'tanggal', 'jenis', 'waktu_server', 'ts', 'waktu_klien', 'lat', 'lng', 'akurasi_gps', 'jarak_ke_kantor',
    'id_cabang', 'skor_wajah', 'status_liveness', 'id_perangkat', 'link_foto', 'status', 'status_dasar', 'telat_menit', 'skor_risiko',
    'sinyal', 'metode', 'id_petugas', 'client_id', 'catatan', 'ditinjau_oleh', 'created_at', 'updated_at', 'deleted_at'],
  Log_Kecurigaan: ['id', 'id_absensi', 'bulan', 'id_karyawan', 'tanggal', 'jenis_sinyal', 'detail', 'skor', 'tingkat',
    'status_tindak_lanjut', 'ditinjau_oleh', 'catatan_tinjau', 'waktu_tinjau', 'created_at', 'updated_at', 'deleted_at'],
  Pengajuan: ['id', 'id_karyawan', 'jenis', 'kategori', 'tanggal_mulai', 'tanggal_selesai', 'jam_mulai', 'jam_selesai', 'durasi', 'alasan',
    'lampiran', 'status', 'tahap', 'id_penyetuju', 'tanggal_keputusan', 'catatan_penyetuju', 'id_rekan', 'tukar', 'created_at', 'updated_at', 'deleted_at'],   // id_rekan & tukar: hanya untuk tukar shift. tukar = JSON [[tanggal, id jadwal pemohon, id jadwal rekan, 1 bila sudah dikembalikan]]
  Riwayat_Persetujuan: ['id', 'id_pengajuan', 'tahap', 'id_penyetuju', 'keputusan', 'waktu', 'catatan', 'created_at'],
  Saldo_Cuti: ['id', 'id_karyawan', 'tahun', 'jatah', 'terpakai', 'sisa', 'bawaan', 'catatan', 'created_at', 'updated_at'],
  Rekap_Lembur: ['id', 'id_karyawan', 'tanggal', 'jam_mulai', 'jam_selesai', 'total_jam', 'id_pengajuan', 'jenis_hari', 'jam_upah', 'created_at'],
  Pengaturan: ['id', 'nilai', 'keterangan', 'updated_at'],
  Scan_Log: ['id', 'token', 'jenis', 'id_karyawan', 'nama', 'tanggal', 'waktu', 'id_petugas', 'nama_petugas', 'perangkat', 'metode',
    'status', 'client_id', 'id_absensi', 'lat', 'lng', 'created_at'],
  Audit_Log: ['id', 'waktu', 'id_pengguna', 'nama_pengguna', 'aksi', 'tabel', 'id_data', 'nilai_lama', 'nilai_baru', 'perangkat'],
  AntrianNotif: ['id', 'kanal', 'tujuan', 'nama_penerima', 'subjek', 'pesan', 'event', 'ref_id', 'blast_id', 'status', 'percobaan',
    'respon', 'dibuat', 'dikirim', 'zona_tenang'],              // zona_tenang: zona waktu penerima bila pesannya boleh ditahan sampai jam tenang selesai, kosong = kirim kapan saja
  BlastWA: ['id', 'judul', 'pesan', 'sasaran', 'kanal', 'total', 'terkirim', 'gagal', 'ukuran_batch', 'jeda_detik', 'status',
    'dibuat_oleh', 'tanggal', 'selesai', 'di_aplikasi', 'penting', 'mendesak', 'diingatkan_pada', 'ditarik_pada', 'ditarik_oleh'],
  // satu baris per karyawan (id = id karyawan). dibaca = JSON {8 huruf awal id pengumuman: yyMMddHHmm}
  Baca_Pengumuman: ['id', 'id_karyawan', 'dibaca', 'created_at', 'updated_at', 'deleted_at'],
  // satu baris per HP yang menyalakan notifikasi (17_NotifikasiHP.gs). endpoint = alamat kirim dari peramban, p256dh & auth = kunci enkripsi milik HP itu
  LanggananHP: ['id', 'id_karyawan', 'id_perangkat', 'nama_hp', 'endpoint', 'p256dh', 'auth', 'sesi_ver', 'status', 'created_at', 'updated_at', 'deleted_at'],
  // jatah dan toleransi disalin saat istirahat dimulai, supaya mengubah pengaturan tidak mengubah penilaian hari yang sudah lewat
  Istirahat: ['id', 'id_karyawan', 'tanggal', 'waktu_mulai', 'ts_mulai', 'waktu_selesai', 'ts_selesai', 'jatah', 'toleransi', 'jarak_selesai', 'luring', 'diterima', 'client_id', 'client_selesai', 'alasan', 'diingatkan', 'koreksi_oleh', 'catatan', 'created_at', 'updated_at', 'deleted_at'],
  Kunjungan: ['id', 'id_karyawan', 'tanggal', 'klien', 'tujuan', 'waktu_mulai', 'ts_mulai', 'lat_mulai', 'lng_mulai', 'akurasi_mulai', 'foto',
    'waktu_selesai', 'ts_selesai', 'lat_selesai', 'lng_selesai', 'akurasi_selesai', 'hasil', 'status', 'catatan', 'created_at', 'updated_at', 'deleted_at'],
  Klaim: ['id', 'id_karyawan', 'tanggal', 'kategori', 'nominal', 'keterangan', 'bukti', 'id_kunjungan', 'status', 'tahap', 'id_penyetuju',
    'tanggal_keputusan', 'catatan_penyetuju', 'dibayar_pada', 'cara_bayar', 'id_slip', 'created_at', 'updated_at', 'deleted_at'],
  // Data gaji per karyawan. Baris pertama (id = id karyawan) berlaku sejak awal; tiap perubahan upah menambah baris yang berlaku mulai periode 'berlaku' (YYYY-MM).
  // Tunjangan & potongan disimpan sebagai JSON [{n: nama, j: jumlah}]; cicilan ditambah x (berapa kali) dan m (periode mulai).
  Komponen_Gaji: ['id', 'id_karyawan', 'gaji_pokok', 'tunjangan_tetap', 'tunjangan_harian', 'potongan_tetap', 'bpjs', 'bank', 'no_rekening', 'nama_rekening',
    'berlaku', 'jenis', 'ptkp', 'pajak_awal', 'created_at', 'updated_at', 'deleted_at'],
  Slip_Gaji: ['id', 'id_karyawan', 'periode', 'dari', 'sampai', 'status', 'pendapatan', 'potongan', 'bersih', 'rincian', 'catatan', 'dihitung_oleh',
    'dihitung_pada', 'terbit_pada', 'dilihat_pada', 'diajukan_oleh', 'diajukan_pada', 'disetujui_oleh', 'catatan_owner', 'created_at', 'updated_at', 'deleted_at'],
  // berkas = id berkas di folder Drive "Dokumen_Karyawan". menggantikan = id dokumen lama yang dibuang setelah dokumen ini dinyatakan sah
  Dokumen_Karyawan: ['id', 'id_karyawan', 'jenis', 'judul', 'berlaku_sampai', 'berkas', 'tipe', 'ukuran', 'status', 'catatan', 'menggantikan', 'diunggah_oleh', 'diperiksa_oleh', 'diperiksa_pada', 'created_at', 'updated_at', 'deleted_at'],
  Kontak_Darurat: ['id', 'id_karyawan', 'urutan', 'nama', 'hubungan', 'no_hp', 'catatan', 'created_at', 'updated_at', 'deleted_at'],
  // kepala = JSON nama, jabatan, dan penanda tangan saat surat terbit. salinan = id di Dokumen_Karyawan untuk pindaian yang sudah ditandatangani
  Surat_Peringatan: ['id', 'id_karyawan', 'tingkat', 'nomor', 'urut', 'status', 'pelanggaran', 'tanggal_kejadian', 'uraian', 'dasar', 'perbaikan', 'alasan_tingkat', 'tanggal_surat', 'berlaku_sampai', 'kepala', 'diusulkan_oleh', 'diterbitkan_oleh', 'terbit_pada',
    'dibuka_pada', 'diterima_pada', 'tanggapan', 'tanggapan_pada', 'catatan', 'salinan', 'dicabut_oleh', 'dicabut_pada', 'alasan_cabut', 'created_at', 'updated_at', 'deleted_at'],
  // mulai = periode gaji pertama yang dipotong. asal = JSON yang diajukan karyawan bila keputusannya berbeda. ubah = JSON {periode: {j: potongan bulan itu, a: alasan}}. Sisanya tidak disimpan, dihitung dari Bayar_Pinjaman
  Pinjaman: ['id', 'id_karyawan', 'nominal', 'kali', 'cicilan', 'mulai', 'keperluan', 'status', 'tahap', 'id_penyetuju', 'tanggal_keputusan', 'catatan_penyetuju', 'asal', 'setuju_pada', 'setuju_isi', 'cair_pada', 'cair_tanggal', 'cara_cair', 'dibayar_awal', 'ubah', 'lunas_pada', 'dibuat_oleh', 'created_at', 'updated_at', 'deleted_at'],
  Bayar_Pinjaman: ['id', 'id_pinjaman', 'id_karyawan', 'periode', 'tanggal', 'nominal', 'cara', 'id_slip', 'dicatat_oleh', 'catatan', 'created_at', 'updated_at', 'deleted_at'],
  Data_Lapor: ['id', 'id_karyawan', 'no_ktp', 'tanggal_lahir', 'no_bpjs_tk', 'no_bpjs_kes', 'diisi', 'created_at', 'updated_at', 'deleted_at'],      // id = id karyawan; diisi: 'hrd' atau 'sendiri'
  Lapor_Bulanan: ['id', 'jenis', 'periode', 'tanggal', 'nomor', 'catatan', 'angka', 'dicatat_oleh', 'penanda', 'created_at', 'updated_at', 'deleted_at']      // id = jenis_periode; angka = orang dan jumlah saat ditandai
};
var TAB_LOG = { Audit_Log: 1, Scan_Log: 1, AntrianNotif: 1 };   // hanya-tambah
var TAB_PARTISI = { Absensi: 1, Istirahat: 1 };                                 // dipartisi per bulan

/* ---------- Pengaturan bawaan (sheet Pengaturan, Kelas C) ---------- */
var PENGATURAN_DEFAULT = {
  NAMA_PERUSAHAAN: ['PT Contoh Sejahtera', 'Nama perusahaan yang tampil di aplikasi dan laporan'],
  MULAI_PAKAI: ['', 'Hari kerja sebelum tanggal ini tidak dihitung alpa. Kosong = dihitung sejak akun karyawan dibuat'],
  WAJAH_AMBANG: ['0.50', 'Jarak maksimum kecocokan wajah (0.40 = ketat, 0.60 = longgar)'],
  WAJAH_AMBANG_TANDAI: ['0.43', 'Jarak di atas nilai ini (tetapi masih di bawah ambang) ditandai untuk ditinjau'],
  GPS_AKURASI_MAKS: ['100', 'Akurasi GPS terburuk yang masih diterima (meter)'],
  JAM_SELISIH_MAKS: ['120', 'Selisih jam HP dan jam server (detik) sebelum dianggap mencurigakan'],
  ABSEN_OFFLINE: ['ya', 'ya = karyawan tetap bisa absen saat HP tidak ada sinyal. Absen disimpan di HP, lalu dikirim saat ada sinyal'],
  OFFLINE_TINJAU: ['ya', 'ya = setiap absen tanpa sinyal ditinjau HRD, karena jamnya memakai jam HP. tidak = hanya yang mencurigakan'],
  OFFLINE_MAKS_JAM: ['48', 'Absen tanpa sinyal harus sampai ke server paling lama sekian jam setelah dilakukan'],
  BUKA_SEBELUM_MENIT: ['120', 'Absen masuk dibuka sekian menit sebelum jam masuk'],
  PERANGKAT_WAJIB_SETUJU: ['tidak', 'ya = perangkat pertama karyawan juga harus disetujui HRD'],
  ABSEN_SEMUA_CABANG: ['tidak', 'ya = karyawan boleh absen di cabang mana pun'],
  SKOR_TANDAI: ['40', 'Skor risiko minimal agar absensi ditandai untuk ditinjau HRD'],
  OWNER_AMBANG_CUTI_HARI: ['3', 'Cuti lebih dari sekian hari kerja juga harus disetujui Owner'],
  OWNER_AMBANG_LEMBUR_JAM: ['4', 'Lembur lebih dari sekian jam juga harus disetujui Owner'],
  JATAH_CUTI_TAHUNAN: ['12', 'Jatah cuti tahunan per karyawan (hari kerja), berlaku setelah 12 bulan bekerja'],
  CUTI_BAWA_MAKS: ['0', 'Sisa cuti tahunan yang boleh dibawa ke tahun berikutnya (hari). 0 = tidak dibawa'],
  CUTI_BAWA_SAMPAI: ['03-31', 'Batas pakai sisa cuti yang dibawa, format BB-TT (bulan-tanggal)'],
  CUTI_KHUSUS: ['', 'JSON jatah cuti khusus yang berbeda dari bawaan (diatur dari halaman Pengaturan)'],
  SAKIT_LAMPIRAN_HARI: ['2', 'Izin sakit mulai sekian hari kerja wajib melampirkan surat dokter'],
  LEMBUR_MAKS_HARI: ['4', 'Batas lembur per hari pada hari kerja (jam). Batas undang-undang: 4'],
  LEMBUR_MAKS_MINGGU: ['18', 'Batas lembur per minggu, Senin–Minggu (jam). Batas undang-undang: 18'],
  LEMBUR_LIBUR_DIBATASI: ['tidak', 'ya = lembur di hari istirahat/libur nasional ikut dihitung dalam batas harian dan mingguan'],
  KOREKSI_MAKS_HARI: ['7', 'Karyawan boleh mengajukan koreksi absen paling lama sekian hari ke belakang. 0 = dimatikan'],
  KOREKSI_MAKS_BULAN: ['3', 'Jumlah pengajuan koreksi absen paling banyak per karyawan per bulan'],
  TUKAR_SHIFT: ['ya', 'ya = karyawan boleh mengajukan tukar shift dengan rekannya. Berlaku setelah rekan itu, lalu atasan atau HRD, menyetujui'],
  TUKAR_CAKUPAN: ['departemen', 'Rekan yang boleh diajak bertukar. jabatan = jabatan dan departemen yang sama, departemen = satu departemen, cabang = siapa saja. Selalu di cabang yang sama'],
  TUKAR_SEPEKAN: ['ya', 'ya = tanggal pengganti harus di minggu yang sama (Senin–Minggu), supaya jam kerja seminggu tidak bertambah. Bila tidak, boleh sampai 14 hari sebelum atau sesudahnya'],
  TUKAR_JEDA_JAM: ['8', 'Jeda istirahat paling sedikit antara dua shift setelah bertukar (jam)'],
  TUKAR_MAKS_BULAN: ['4', 'Jumlah pengajuan tukar shift paling banyak per karyawan per bulan'],
  IZIN_JAM_MAKS: ['5', 'Izin per jam paling lama sekian jam dalam sehari. Lebih dari itu memakai izin seharian'],
  MODUL_KUNJUNGAN: ['ya', 'ya = menu Kunjungan klien tampil untuk karyawan dan atasan'],
  KUNJUNGAN_FOTO: ['ya', 'ya = foto di lokasi wajib saat memulai kunjungan'],
  MODUL_KLAIM: ['ya', 'ya = menu Klaim biaya tampil untuk karyawan dan atasan'],
  KLAIM_MAKS_HARI: ['30', 'Klaim paling lama diajukan sekian hari setelah pengeluaran'],
  KLAIM_BUKTI_MULAI: ['0', 'Foto nota wajib mulai nominal ini (Rp). 0 = selalu wajib'],
  OWNER_AMBANG_KLAIM: ['0', 'Klaim di atas nominal ini (Rp) juga harus disetujui Owner. 0 = tidak pernah'],
  KLAIM_LEWAT_GAJI: ['ya', 'ya = klaim yang disetujui dibayar bersama slip gaji berikutnya'],
  MODUL_GAJI: ['ya', 'ya = menu Penggajian dan Slip gaji tampil'],
  GAJI_TUTUP_BUKU: ['0', 'Tanggal terakhir yang dihitung untuk gaji (1–27), mis. 25 = tanggal 26 sampai 25. 0 = akhir bulan'],
  GAJI_SETUJU_OWNER: ['ya', 'ya = slip gaji baru terbit setelah disetujui Owner atau Super Admin. tidak = HRD boleh menerbitkan langsung'],
  GAJI_HARI_PEMBAGI: ['0', 'Pembagi upah sehari untuk potongan tidak masuk, mis. 21 atau 25. 0 = jumlah hari kerja pada periode itu'],
  GAJI_POTONG_ALPA: ['ya', 'ya = hari tidak masuk tanpa keterangan memotong upah'],
  GAJI_POTONG_IZIN: ['tidak', 'ya = izin keperluan pribadi dan lainnya memotong upah. Izin sakit dan dinas luar tidak pernah dipotong'],
  HARIAN_BAYAR_SAKIT_CUTI: ['ya', 'ya = pekerja harian tetap dibayar upah sehari saat sakit atau cuti yang disetujui (UU 27/2026 Pasal 149). Izin pribadi tidak dibayar'],
  LEMBUR_DASAR_75: ['ya', 'ya = bila gaji pokok + tunjangan tetap kurang dari 75% seluruh upah, dasar upah lembur memakai 75% seluruh upah (PP 35/2021)'],
  NPWP_PERUSAHAAN: ['', 'NPWP perusahaan, 16 angka. Dipakai di berkas bukti potong PPh 21'],
  NITKU_PERUSAHAAN: ['', 'Nomor identitas tempat kegiatan usaha (NITKU), 22 angka. Kosong = NPWP perusahaan ditambah 000000 (kantor pusat)'],
  NPP_BPJS_TK: ['', 'Nomor pendaftaran perusahaan (NPP) di BPJS Ketenagakerjaan'],
  KODE_BU_BPJS_KES: ['', 'Kode badan usaha di BPJS Kesehatan (e-Dabu)'],
  PPH21_AKTIF: ['tidak', 'ya = PPh 21 dihitung otomatis dengan tarif efektif bulanan; Desember atau bulan terakhir bekerja dihitung setahun'],
  DENDA_TERLAMBAT: ['0', 'Potongan tiap kali terlambat (Rp). 0 = tidak ada. Hanya boleh bila diatur dalam peraturan perusahaan atau perjanjian kerja'],
  BPJS_KES_PERSEN: ['0', 'Iuran BPJS Kesehatan bagian karyawan (%). Umumnya 1'],
  BPJS_KES_BATAS: ['12000000', 'Batas upah untuk iuran BPJS Kesehatan (Rp). 0 = tanpa batas'],
  BPJS_JHT_PERSEN: ['0', 'Iuran Jaminan Hari Tua bagian karyawan (%). Umumnya 2'],
  BPJS_JP_PERSEN: ['0', 'Iuran Jaminan Pensiun bagian karyawan (%). Umumnya 1'],
  BPJS_JP_BATAS: ['11086300', 'Batas upah untuk iuran Jaminan Pensiun (Rp). Rp11.086.300 sejak Maret 2026, disesuaikan tiap Maret menurut surat BPJS Ketenagakerjaan. 0 = tanpa batas'],
  BPJS_KES_PERUSAHAAN: ['0', 'Iuran BPJS Kesehatan yang ditanggung perusahaan (%). Umumnya 4. Tidak memotong gaji, dicatat untuk rekap dan pajak'],
  BPJS_JHT_PERUSAHAAN: ['0', 'Iuran Jaminan Hari Tua yang ditanggung perusahaan (%). Umumnya 3,7'],
  BPJS_JP_PERUSAHAAN: ['0', 'Iuran Jaminan Pensiun yang ditanggung perusahaan (%). Umumnya 2'],
  BPJS_JKK_PERSEN: ['0', 'Iuran Jaminan Kecelakaan Kerja, ditanggung perusahaan (%). 0,24 sampai 1,74 sesuai tingkat risiko pekerjaan'],
  BPJS_JKM_PERSEN: ['0', 'Iuran Jaminan Kematian, ditanggung perusahaan (%). Umumnya 0,3'],
  KONTRAK_INGAT_HARI: ['30,14,10', 'HRD diingatkan sekian hari sebelum kontrak berakhir (pisahkan dengan koma)'],
  MODUL_DOKUMEN: ['ya', 'ya = menu Dokumen tampil: karyawan mengunggah dokumen dan mengisi kontak darurat, HRD memeriksa kelengkapannya'],
  DOKUMEN_WAJIB: ['ktp,kk,kontak', 'Yang wajib dilengkapi setiap karyawan. Yang belum lengkap tampil di Beranda karyawan dan di daftar HRD'],
  DOKUMEN_INGAT_HARI: ['30,7', 'Karyawan dan HRD diingatkan sekian hari sebelum masa berlaku dokumen habis, mis. SIM atau sertifikat (pisahkan dengan koma). Tanda hubung (-) = mati'],
  MODUL_ISTIRAHAT: ['ya', 'ya = karyawan mencatat mulai dan selesai istirahat di Beranda, HRD melihat siapa yang lewat batas'],
  ISTIRAHAT_MENIT: ['60', 'Jatah istirahat sehari (menit). Bisa dibedakan per shift di Jadwal Kerja. Paling sedikit 30 menit setelah bekerja 4 jam terus-menerus (UU 27/2026 Pasal 118)'],
  ISTIRAHAT_JUMAT_MENIT: ['0', 'Jatah istirahat hari Jumat (menit) untuk shift yang melewati pukul 12.00, mis. 90. 0 = sama dengan hari lain'],
  ISTIRAHAT_TOLERANSI: ['5', 'Istirahat baru dianggap lewat batas setelah melebihi jatah sekian menit'],
  ISTIRAHAT_INGAT_MENIT: ['5', 'Karyawan diingatkan sekian menit sebelum istirahatnya habis. 0 = mati'],
  ISTIRAHAT_LOKASI: ['tidak', 'ya = istirahat hanya bisa diakhiri di dalam radius kantor (kecuali karyawan lapangan)'],
  MODUL_PINJAMAN: ['ya', 'ya = karyawan bisa mengajukan pinjaman dan cicilannya dipotong otomatis di slip gaji. tidak = menunya hilang dan cicilannya berhenti dipotong'],
  PINJAMAN_AJUKAN: ['ya', 'ya = karyawan bisa mengajukan lewat aplikasi, tidak = hanya HRD yang mencatat pinjaman'],
  PINJAMAN_MAKS_GAJI: ['1', 'Pinjaman paling banyak sekian kali gaji pokok dan tunjangan tetap, 0 = tanpa batas'],
  PINJAMAN_MAKS_KALI: ['12', 'Cicilan paling lama sekian bulan saat karyawan mengajukan. HRD bisa memberi lebih lama'],
  PINJAMAN_MASA_KERJA: ['6', 'Karyawan bisa mengajukan setelah bekerja sekian bulan, 0 = tanpa syarat'],
  PINJAMAN_SATU: ['ya', 'ya = pinjaman baru hanya bisa diajukan setelah yang lama lunas'],
  OWNER_AMBANG_PINJAMAN: ['5000000', 'Pinjaman di atas nominal ini (Rp) juga harus disetujui Owner. 0 = tidak pernah'],
  MODUL_PERINGATAN: ['ya', 'ya = HRD bisa membuat surat teguran dan surat peringatan, atasan bisa mengusulkan, dan karyawan membacanya di aplikasi'],
  SP_BERLAKU_BULAN: ['6', 'Lama berlaku surat peringatan (bulan). Menurut aturan ketenagakerjaan paling lama 6 bulan, kecuali peraturan perusahaan atau perjanjian kerja menentukan lain'],
  SP_NOMOR: ['{urut}/{tingkat}/HRD/{bulan}/{tahun}', 'Bentuk nomor surat otomatis. {urut} wajib ada dan mulai dari 001 setiap tahun, {tingkat} = SP1, {bulan} = angka romawi'],
  RETENSI_FOTO_BULAN: ['12', 'Foto bukti absensi dihapus otomatis setelah sekian bulan'],
  BACKUP_SIMPAN: ['14', 'Jumlah salinan backup spreadsheet yang disimpan'],
  PENGINGAT_MASUK_MENIT: ['5', 'Karyawan yang belum absen masuk diingatkan sekian menit setelah jam masuk shift-nya, atau setelah izin per jamnya berakhir. 0 = mati'],
  PENGINGAT_PULANG_MENIT: ['15', 'Karyawan yang belum absen pulang diingatkan sekian menit setelah jam pulangnya, atau setelah lembur yang disetujui. 0 = mati. Dikirim lewat WhatsApp, email, atau notifikasi HP yang aktif'],
  SETUJU_INGAT_HARI: ['1', 'Atasan atau Owner diingatkan lagi bila pengajuan atau klaim belum diputuskan setelah sekian hari kerja, lalu setiap hari kerja pukul 09.00 WIB sampai diputuskan. 0 = mati'],
  SETUJU_HRD_HARI: ['3', 'HRD ikut diberi tahu bila sekian hari kerja belum diputuskan. Lebih cepat bila atasan sedang cuti atau izinnya mulai hari ini atau besok. 0 = mati'],
  LUPA_SANDI: ['ya', 'ya = karyawan yang lupa sandi bisa membuat sandi baru sendiri dengan kode yang dikirim ke WhatsApp (bila aktif) dan email di data karyawan'],
  APP_URL: ['', 'Alamat aplikasi (GitHub Pages) untuk tautan di notifikasi'],
  NOTIF_WA_AKTIF: ['tidak', 'Saklar utama notifikasi WhatsApp (Fonnte)'],
  NOTIF_EMAIL_AKTIF: ['tidak', 'Saklar utama notifikasi email (Gmail)'],
  NOTIF_HP_AKTIF: ['ya', 'Saklar utama notifikasi langsung ke HP. Hanya sampai ke karyawan yang menyalakannya di HP masing-masing'],
  NOTIF_HP_HEMAT: ['tidak', 'ya = pesan WhatsApp tidak dikirim ke karyawan yang HP-nya sudah menerima notifikasi langsung'],
  NOTIF_TENANG: ['ya', 'ya = kabar yang tidak mendesak ditahan selama jam tenang, lalu dikirim setelah jam itu selesai'],
  NOTIF_TENANG_MULAI: ['21:00', 'Jam tenang dimulai (HH:mm), menurut zona waktu cabang penerima'],
  NOTIF_TENANG_SELESAI: ['06:00', 'Jam tenang selesai (HH:mm)'],
  NOTIF_MATRIKS: ['', 'JSON kanal per kejadian (diatur dari halaman Pengaturan)'],
  NOTIF_TEMPLATE: ['', 'JSON template pesan khusus per kejadian'],
  KEEP_WARM: ['on', 'on = pemicu tiap menit memanaskan cache agar respons cepat (pukul 05.00–21.00)']
};
var SETTING_PUBLIK = ['NAMA_PERUSAHAAN', 'GPS_AKURASI_MAKS', 'BUKA_SEBELUM_MENIT', 'OWNER_AMBANG_CUTI_HARI', 'ABSEN_OFFLINE', 'MODUL_ISTIRAHAT'];
var SETTING_ANGKA = { WAJAH_AMBANG: [0.3, 0.7], WAJAH_AMBANG_TANDAI: [0.2, 0.7], GPS_AKURASI_MAKS: [5, 1000], JAM_SELISIH_MAKS: [15, 3600], OFFLINE_MAKS_JAM: [1, 168],
  BUKA_SEBELUM_MENIT: [0, 600], SKOR_TANDAI: [10, 100], OWNER_AMBANG_CUTI_HARI: [0, 60], OWNER_AMBANG_LEMBUR_JAM: [0, 24],
  JATAH_CUTI_TAHUNAN: [12, 60], CUTI_BAWA_MAKS: [0, 60], SAKIT_LAMPIRAN_HARI: [1, 30], LEMBUR_MAKS_HARI: [1, 4], LEMBUR_MAKS_MINGGU: [1, 18],
  KOREKSI_MAKS_HARI: [0, 62], KOREKSI_MAKS_BULAN: [0, 31], RETENSI_FOTO_BULAN: [1, 120], BACKUP_SIMPAN: [1, 60], PENGINGAT_PULANG_MENIT: [0, 240], PENGINGAT_MASUK_MENIT: [0, 120], ISTIRAHAT_MENIT: [30, 240], ISTIRAHAT_JUMAT_MENIT: [0, 240], ISTIRAHAT_TOLERANSI: [0, 60], ISTIRAHAT_INGAT_MENIT: [0, 30], SETUJU_INGAT_HARI: [0, 14], SETUJU_HRD_HARI: [0, 30],
  PINJAMAN_MAKS_GAJI: [0, 24], PINJAMAN_MAKS_KALI: [1, 60], PINJAMAN_MASA_KERJA: [0, 120], OWNER_AMBANG_PINJAMAN: [0, 1e9], SP_BERLAKU_BULAN: [1, 24], TUKAR_JEDA_JAM: [0, 16], TUKAR_MAKS_BULAN: [1, 31], IZIN_JAM_MAKS: [0.5, 12], KLAIM_MAKS_HARI: [1, 365], KLAIM_BUKTI_MULAI: [0, 1e9], OWNER_AMBANG_KLAIM: [0, 1e9], GAJI_TUTUP_BUKU: [0, 27], GAJI_HARI_PEMBAGI: [0, 31],
  DENDA_TERLAMBAT: [0, 1e6], BPJS_KES_PERSEN: [0, 5], BPJS_KES_BATAS: [0, 1e9], BPJS_JHT_PERSEN: [0, 6], BPJS_JP_PERSEN: [0, 3], BPJS_JP_BATAS: [0, 1e9],
  BPJS_KES_PERUSAHAAN: [0, 10], BPJS_JHT_PERUSAHAAN: [0, 10], BPJS_JP_PERUSAHAAN: [0, 5], BPJS_JKK_PERSEN: [0, 3], BPJS_JKM_PERSEN: [0, 2] };

/* ---------- Kejadian notifikasi (gas-notifikasi-wa-crm) ---------- */
// mendesak: dikirim saat itu juga, juga di jam tenang
var NOTIF_EVENTS = {
  PENGAJUAN_BARU: { label: 'Pengajuan baru masuk (ke penyetuju)', wa: true, email: true, hp: 'Untuk {periode}. Ketuk untuk memutuskan.', subjek: 'Pengajuan {jenis} dari {nama_pengaju}',
    pesan: 'Halo {nama},\nAda pengajuan *{jenis}* dari *{nama_pengaju}* untuk {periode}.\nAlasan: {alasan}\nTinjau di: {link}\n\n{institusi}' },
  PENGAJUAN_DIPUTUS: { label: 'Pengajuan disetujui / ditolak (ke karyawan)', wa: true, email: true, hp: 'Untuk {periode}. {catatan}', subjek: 'Pengajuan {jenis} {keputusan}',
    pesan: 'Halo {nama},\nPengajuan *{jenis}* Anda untuk {periode} *{keputusan}*.\n{catatan}\n\n{institusi}' },
  TUKAR_AJAKAN: { label: 'Ajakan tukar shift (ke rekan kerja)', wa: true, email: false, hp: '{rincian} Ketuk untuk menjawab.', subjek: '{nama_pengaju} mengajak tukar shift',
    pesan: 'Halo {nama},\n*{nama_pengaju}* mengajak Anda tukar shift.\n{rincian}\nAlasan: {alasan}\nJawab di menu Pengajuan: {link}\n\n{institusi}' },
  TUKAR_KABAR: { label: 'Perkembangan tukar shift (ke kedua karyawan)', wa: true, email: false, hp: '{isi}', subjek: '{judul}',
    pesan: 'Halo {nama},\n*{judul}*\n{isi}\nLihat di: {link}\n\n{institusi}' },
  ABSEN_DITANDAI: { label: 'Absensi ditandai mencurigakan (ke HRD)', wa: true, email: false, hp: 'Absen {jenis} pukul {waktu}. Ketuk untuk meninjau.', subjek: 'Absensi ditandai: {nama_karyawan}',
    pesan: 'Halo {nama},\nAbsensi *{jenis}* {nama_karyawan} pukul {waktu} ditandai: {sinyal}.\nTinjau di Pusat Kecurigaan: {link}\n\n{institusi}' },
  PERANGKAT_BARU: { label: 'Permintaan perangkat baru (ke HRD)', wa: true, email: false, hp: '{model} menunggu persetujuan Anda.', subjek: 'Perangkat baru: {nama_karyawan}',
    pesan: 'Halo {nama},\n{nama_karyawan} meminta persetujuan perangkat baru ({model}).\nTinjau di menu Perangkat: {link}\n\n{institusi}' },
  WAJAH_ULANG: { label: 'Permintaan daftar ulang wajah (ke HRD)', wa: true, email: false, hp: 'Alasan: {alasan}. Ketuk untuk meninjau.', subjek: 'Permintaan daftar ulang wajah: {nama_karyawan}',
    pesan: 'Halo {nama},\n{nama_karyawan} meminta pendaftaran ulang wajah.\nAlasan: {alasan}\nIzinkan di menu Perangkat: {link}\n\n{institusi}' },
  PENGAJUAN_TERTAHAN: { label: 'Pengajuan belum diputuskan (ke penyetuju, lalu HRD)', wa: true, email: true, hp: '{ringkas} Ketuk untuk memutuskan.', subjek: '{jumlah} pengajuan belum diputuskan',
    pesan: 'Halo {nama},\n*{jumlah} pengajuan* belum diputuskan:\n{daftar}\n\nKaryawan menunggu kepastian. Putuskan di: {link}\n\n{institusi}' },
  PENGINGAT_ABSEN: { label: 'Pengingat belum absen (ke karyawan)', mendesak: true, wa: true, email: false, hp: 'Jadwal masuk {jam_masuk}. Ketuk untuk absen.', subjek: 'Anda belum absen masuk',
    pesan: 'Halo {nama},\nAnda belum absen masuk (jadwal {jam_masuk}). Absen di {link}\nBila sudah absen saat tidak ada sinyal, abaikan pesan ini. Absen Anda menyusul begitu HP tersambung.\n\n{institusi}' },
  PENGINGAT_PULANG: { label: 'Pengingat belum absen pulang (ke karyawan)', mendesak: true, wa: true, email: false, hp: 'Jadwal pulang {jam_pulang}. Ketuk untuk absen pulang. Bila masih bekerja, abaikan pesan ini.', subjek: 'Anda belum absen pulang',
    pesan: 'Halo {nama},\nAnda absen masuk pukul {jam_masuk}, tetapi belum absen pulang (jadwal pulang {jam_pulang}). Absen pulang di {link}\nBila sudah meninggalkan kantor, ajukan koreksi di menu Pengajuan. Bila masih bekerja, abaikan pesan ini.\n\n{institusi}' },
  ISTIRAHAT_HABIS: { label: 'Istirahat hampir habis (ke karyawan)', mendesak: true, wa: false, email: false, hp: 'Habis pukul {jam}. Tekan Selesai istirahat saat Anda kembali bekerja.', subjek: 'Istirahat hampir habis',
    pesan: 'Halo {nama},\nIstirahat Anda ({jatah} menit) habis pukul {jam}. Tekan *Selesai istirahat* di aplikasi saat kembali bekerja: {link}\n\n{institusi}' },
  VERIFIKASI_ULANG: { label: 'HRD meminta absen ulang (ke karyawan)', mendesak: true, wa: true, email: true, hp: 'Absen {jenis} tanggal {tanggal} perlu diulang. {catatan}', subjek: 'Mohon absen ulang',
    pesan: 'Halo {nama},\nAbsensi {jenis} Anda tanggal {tanggal} perlu diulang. Catatan HRD: {catatan}\nBuka: {link}\n\n{institusi}' },
  KONTRAK_BERAKHIR: { label: 'Kontrak karyawan akan berakhir (ke HRD)', wa: true, email: true, hp: '{sisa} hari lagi. Ketuk untuk membuka data karyawan.', subjek: 'Kontrak {nama_karyawan} berakhir {tanggal}',
    pesan: 'Halo {nama},\nKontrak *{nama_karyawan}* ({jabatan}) berakhir pada {tanggal}, {sisa} hari lagi.\nBila akan diperpanjang, beri tahu karyawan secara tertulis paling lambat 7 hari sebelum berakhir.\nBuka data karyawan: {link}\n\n{institusi}' },
  PINJAMAN_BARU: { label: 'Pengajuan pinjaman baru (ke HRD atau Owner)', wa: true, email: true, hp: '{rincian}. Ketuk untuk memeriksa.', subjek: '{nama_pengaju} mengajukan pinjaman',
    pesan: 'Halo {nama},\n*{nama_pengaju}* mengajukan pinjaman {rincian}.\nPeriksa di menu Pinjaman Karyawan: {link}\n\n{institusi}' },
  PINJAMAN_KABAR: { label: 'Kabar pinjaman: diputuskan, dicairkan, diubah, lunas (ke karyawan)', wa: true, email: true, hp: '{singkat}', subjek: '{judul}',
    pesan: 'Halo {nama},\n*{judul}*\n{isi}\nLihat di aplikasi: {link}\n\n{institusi}' },
  PINJAMAN_HRD: { label: 'Kabar pinjaman karyawan: siap dicairkan, dibatalkan, belum lunas saat berhenti (ke HRD)', wa: true, email: true, hp: '{singkat}', subjek: '{judul}',
    pesan: 'Halo {nama},\n*{judul}*\n{isi}\nLihat di menu Pinjaman Karyawan: {link}\n\n{institusi}' },
  SP_TERBIT: { label: 'Surat teguran atau peringatan terbit (ke karyawan)', wa: true, email: true, hp: 'Ketuk untuk membacanya.', subjek: 'Ada surat dari HRD untuk Anda',
    pesan: 'Halo {nama},\nAda surat dari HRD untuk Anda, nomor {nomor}. Mohon dibaca, lalu tandai sudah membaca.\nBuka di aplikasi: {link}\n\n{institusi}' },
  SP_INGAT: { label: 'Surat dari HRD belum dibaca (ke karyawan)', wa: true, email: true, hp: 'Nomor {nomor}. Ketuk untuk membacanya.', subjek: 'Surat dari HRD belum Anda baca',
    pesan: 'Halo {nama},\nSurat dari HRD nomor {nomor} belum Anda tandai sudah dibaca.\nBuka di aplikasi: {link}\n\n{institusi}' },
  SP_CABUT: { label: 'Surat teguran atau peringatan dicabut (ke karyawan)', wa: true, email: true, hp: 'Surat itu tidak berlaku lagi. Ketuk untuk melihat.', subjek: 'Surat nomor {nomor} dicabut',
    pesan: 'Halo {nama},\nSurat dari HRD nomor {nomor} sudah dicabut dan tidak berlaku lagi.\nAlasan: {alasan}\nLihat di aplikasi: {link}\n\n{institusi}' },
  SP_BERAKHIR: { label: 'Masa berlaku surat peringatan berakhir (ke karyawan)', wa: true, email: true, hp: 'Mulai hari ini surat itu tidak dihitung lagi.', subjek: 'Masa berlaku surat nomor {nomor} sudah berakhir',
    pesan: 'Halo {nama},\nMasa berlaku surat dari HRD nomor {nomor} sudah berakhir. Mulai hari ini surat itu tidak dihitung lagi.\nLihat di aplikasi: {link}\n\n{institusi}' },
  SP_USULAN: { label: 'Usulan surat peringatan dari atasan (ke HRD)', wa: true, email: true, hp: 'Untuk {nama_karyawan}: {pelanggaran}. Ketuk untuk memeriksa.', subjek: '{pengusul} mengusulkan surat peringatan',
    pesan: 'Halo {nama},\n*{pengusul}* mengusulkan surat peringatan untuk *{nama_karyawan}*.\nPelanggaran: {pelanggaran}\nPeriksa di menu Surat Peringatan: {link}\n\n{institusi}' },
  SP_USULAN_HASIL: { label: 'Usulan surat peringatan diputuskan (ke atasan)', wa: true, email: false, hp: '{catatan}', subjek: 'Usulan surat untuk {nama_karyawan} {keputusan}',
    pesan: 'Halo {nama},\nUsulan surat Anda untuk *{nama_karyawan}* {keputusan}.\n{catatan}\nLihat di: {link}\n\n{institusi}' },
  SP_TANGGAPAN: { label: 'Karyawan menanggapi surat peringatan (ke HRD)', wa: true, email: true, hp: 'Surat nomor {nomor}. Ketuk untuk membacanya.', subjek: '{nama_karyawan} menanggapi surat peringatan',
    pesan: 'Halo {nama},\n*{nama_karyawan}* menulis tanggapan atas surat nomor {nomor}.\nBaca di: {link}\n\n{institusi}' },
  SP_INGAT_HRD: { label: 'Surat peringatan belum dibaca karyawan (ke HRD)', wa: true, email: true, hp: 'Ketuk untuk melihat siapa saja. Serahkan cetakannya bila perlu.', subjek: '{jumlah} surat peringatan belum dibaca karyawan',
    pesan: 'Halo {nama},\nSudah tiga hari, surat berikut belum ditandai sudah dibaca:\n{daftar}\n\nBicarakan langsung, atau cetak dan serahkan suratnya.\nLihat di: {link}\n\n{institusi}' },
  DOKUMEN_ULANG: { label: 'Dokumen diminta diunggah ulang (ke karyawan)', wa: true, email: false, hp: '{catatan} Ketuk untuk mengunggah ulang.', subjek: '{dokumen} perlu diunggah ulang',
    pesan: 'Halo {nama},\nHRD sudah memeriksa *{dokumen}* Anda dan meminta diunggah ulang.\nCatatan: {catatan}\nUnggah di menu Dokumen: {link}\n\n{institusi}' },
  DOKUMEN_KURANG: { label: 'Dokumen belum lengkap (ke karyawan, dikirim HRD)', wa: true, email: true, hp: 'Belum ada: {daftar}. Ketuk untuk melengkapi.', subjek: 'Dokumen Anda belum lengkap',
    pesan: 'Halo {nama},\nData Anda di HRD belum lengkap. Yang belum ada: *{daftar}*.\nLengkapi di menu Dokumen: {link}\n\n{institusi}' },
  DOKUMEN_BERAKHIR: { label: 'Masa berlaku dokumen segera habis (ke karyawan)', wa: true, email: true, hp: 'Berlaku sampai {tanggal}, {sisa}. Ketuk untuk mengunggah yang baru.', subjek: '{dokumen} Anda segera habis masa berlakunya',
    pesan: 'Halo {nama},\n*{dokumen}* Anda berlaku sampai {tanggal}, {sisa}.\nSetelah diperpanjang, unggah yang baru di menu Dokumen: {link}\n\n{institusi}' },
  DOKUMEN_BERAKHIR_HRD: { label: 'Dokumen karyawan segera habis (ke HRD)', wa: true, email: true, hp: '{ringkas} Ketuk untuk melihat daftarnya.', subjek: '{jumlah} dokumen karyawan segera habis masa berlakunya',
    pesan: 'Halo {nama},\n*{jumlah} dokumen* karyawan segera habis masa berlakunya:\n{daftar}\n\nLihat di menu Dokumen Karyawan: {link}\n\n{institusi}' },
  SLIP_TERBIT: { label: 'Slip gaji terbit (ke karyawan)', wa: true, email: true, hp: 'Ketuk untuk membuka slip gaji Anda.', subjek: 'Slip gaji {periode} sudah terbit',
    pesan: 'Halo {nama},\nSlip gaji Anda untuk *{periode}* sudah terbit. Buka menu Slip gaji di aplikasi: {link}\n\n{institusi}' },
  GAJI_DIAJUKAN: { label: 'Gaji menunggu persetujuan (ke Owner)', wa: true, email: true, hp: '{nama_pengaju} mengajukan gaji untuk {jumlah} karyawan. Ketuk untuk memeriksa.', subjek: 'Gaji {periode} menunggu persetujuan Anda',
    pesan: 'Halo {nama},\n{nama_pengaju} mengajukan gaji *{periode}* untuk {jumlah} karyawan, total {total}.\nPeriksa dan setujui di menu Penggajian: {link}\n\n{institusi}' },
  TENGGAT_LAPOR: { label: 'Tenggat setor dan lapor pajak serta BPJS, 3 hari sebelumnya (ke HRD)', wa: true, email: true, hp: '{singkat}', subjek: '{judul}',
    pesan: 'Halo {nama},\n*{judul}*\n{isi}\n\nSiapkan datanya di menu Lapor Pajak & BPJS: {link}\n\n{institusi}' },
  DATA_LAPOR_KURANG: { label: 'Data pajak dan BPJS belum lengkap (ke karyawan, dikirim HRD)', wa: true, email: true, hp: 'Lengkapi {daftar}. Ketuk untuk mengisinya.', subjek: 'Lengkapi data pajak dan BPJS Anda',
    pesan: 'Halo {nama},\nHRD membutuhkan *{daftar}* Anda untuk bukti potong pajak dan iuran BPJS. Isi di menu Slip gaji: {link}\n\n{institusi}' },
  GAJI_DIKEMBALIKAN: { label: 'Gaji dikembalikan Owner (ke pengaju)', wa: true, email: true, hp: '{jumlah} slip perlu diperbaiki. Catatan: {catatan}', subjek: 'Gaji {periode} perlu diperbaiki',
    pesan: 'Halo {nama},\nOwner mengembalikan {jumlah} slip gaji *{periode}*.\nCatatan: {catatan}\nBuka menu Penggajian: {link}\n\n{institusi}' },
  AKUN_BARU: { label: 'Akun baru dibuat (ke karyawan)', mendesak: true, wa: false, email: false, subjek: 'Akun Smart Attendance Anda',
    pesan: 'Halo {nama},\nAkun Smart Attendance Anda sudah aktif.\nMasuk dengan NIK *{nik}* dan sandi awal *{sandi}* di {link}\nSegera ganti sandi setelah masuk.\n\n{institusi}' },
  PENGUMUMAN: { label: 'Pengumuman', wa: true, email: true, hp: '{pesan}', subjek: '{judul}', pesan: '{pesan}' }
};

/* ---------- Katalog fitur untuk Hak Akses (gas-hak-akses-role) ----------
 * Aksi milik pengguna sendiri (absen, pengajuan saya, profil) tidak
 * terdaftar di sini sehingga selalu memakai 'roles' rute.
 */
var FITUR = [
  { id: 'dashboard', label: 'Dashboard & ringkasan', icon: 'layout-dashboard', menu: ['dashboard'], baca: ['dash.data'], tulis: ['dash.ingatkan'] },
  { id: 'absensi', label: 'Monitoring absensi, foto & peta', icon: 'monitor', menu: ['monitoring'], baca: ['monitor.list', 'monitor.detail'], tulis: ['absen.koreksiHrd', 'istirahat.koreksi'] },
  { id: 'kecurigaan', label: 'Pusat kecurigaan', icon: 'shield-alert', menu: ['kecurigaan'], baca: ['curiga.list'], tulis: ['curiga.tindak'] },
  { id: 'persetujuan', label: 'Persetujuan izin, cuti, lembur, koreksi, tukar shift & kalender cuti', icon: 'check-check', menu: ['persetujuan', 'kalender-tim'], baca: ['persetujuan.list', 'cuti.kalender'], tulis: ['persetujuan.putus', 'tukar.batalkan'] },
  { id: 'kunjungan', label: 'Kunjungan klien (tim)', icon: 'route', menu: ['kunjungan-tim'], baca: ['kunjungan.list'], tulis: [] },
  { id: 'klaim', label: 'Klaim biaya (tim)', icon: 'receipt', menu: ['klaim-tim'], baca: ['klaim.list'], tulis: ['klaim.putus'] },
  { id: 'pinjaman', label: 'Pinjaman karyawan', icon: 'hand-coins', menu: ['pinjaman-tim'], baca: ['pinjaman.list', 'pinjaman.detail'], tulis: ['pinjaman.putus', 'pinjaman.cair', 'pinjaman.bayar', 'pinjaman.hapusBayar', 'pinjaman.atur', 'pinjaman.tutup', 'pinjaman.catat'] },
  { id: 'penggajian', label: 'Penggajian, lapor pajak & BPJS, pembayaran klaim', icon: 'wallet', menu: ['penggajian', 'lapor'], baca: ['gaji.list', 'gaji.detail', 'gaji.rekap', 'gaji.thr', 'gaji.kompensasi', 'lapor.data', 'lapor.tahun', 'lapor.unduh', 'lapor.orang'],
    tulis: ['gaji.komponenSimpan', 'gaji.impor', 'gaji.imporTambahan', 'gaji.thrSimpan', 'gaji.kompensasiSimpan', 'gaji.hitung', 'gaji.simpanSlip', 'gaji.ajukan', 'gaji.kembalikan', 'gaji.terbit', 'gaji.tarik', 'klaim.bayar', 'lapor.simpan', 'lapor.impor', 'lapor.tandai', 'lapor.batal', 'lapor.ingatkan'] },
  { id: 'karyawan', label: 'Data karyawan', icon: 'users', menu: ['karyawan'], baca: ['karyawan.list', 'cuti.saldo', 'kontak.list', 'kontak.orang'],
    tulis: ['karyawan.simpan', 'cuti.saldoSimpan', 'karyawan.status', 'karyawan.resetSandi', 'karyawan.impor', 'karyawan.tokenQr', 'karyawan.hapusBiometrik', 'wajah.izinkanUlang'] },
  { id: 'dokumen', label: 'Dokumen karyawan (KTP, ijazah, kontrak)', icon: 'folder-lock', menu: ['dokumen-tim'], baca: ['dokumen.list', 'dokumen.orang'], tulis: ['dokumen.putus', 'dokumen.ubah', 'dokumen.ingatkan', 'dokumen.hapusSemua'] },
  { id: 'peringatan', label: 'Surat peringatan (atasan yang bisa melihat juga bisa mengusulkan)', icon: 'file-warning', menu: ['peringatan'], baca: ['sp.list', 'sp.detail', 'sp.orang', 'sp.usul', 'sp.tarik'], tulis: ['sp.terbit', 'sp.tolak', 'sp.cabut'] },
  { id: 'organisasi', label: 'Departemen, cabang & hari libur', icon: 'building-2', menu: ['organisasi'], baca: ['org.list'],
    tulis: ['dept.simpan', 'dept.hapus', 'cabang.simpan', 'cabang.hapus', 'libur.simpan', 'libur.hapus'] },
  { id: 'jadwal', label: 'Jadwal kerja', icon: 'calendar-clock', menu: ['jadwal-kerja'], baca: ['jadwal.list', 'jadwal.riwayat'], tulis: ['jadwal.simpan', 'jadwal.hapus', 'jadwal.tetapkan', 'jadwal.riwayatHapus'] },
  { id: 'perangkat', label: 'Perangkat terdaftar', icon: 'smartphone', menu: ['perangkat'], baca: ['perangkat.list'], tulis: ['perangkat.putus'] },
  { id: 'laporan', label: 'Laporan & ekspor', icon: 'file-bar-chart', menu: ['laporan'], baca: ['laporan.data'], tulis: [] },
  { id: 'scan', label: 'Pos Scan QR (petugas)', icon: 'scan-line', menu: ['scan'], baca: ['scan.index'], tulis: ['scan.do', 'scan.sync'] },
  { id: 'rekapscan', label: 'Rekap scan QR', icon: 'clipboard-list', menu: ['rekap-scan'], baca: ['scan.report'], tulis: ['scan.batal'] },
  { id: 'pengumuman', label: 'Kirim pengumuman', icon: 'megaphone', menu: ['pengumuman'], baca: ['blast.list', 'blast.pembaca'], tulis: ['blast.buat', 'blast.hentikan', 'blast.tarik', 'blast.ingatkan'] },
  { id: 'pengaturan', label: 'Pengaturan sistem & notifikasi', icon: 'settings', menu: ['pengaturan'], baca: ['set.get', 'notif.get'],
    tulis: ['set.simpan', 'notif.simpan', 'notif.uji', 'notif.cekWa', 'backup.sekarang', 'sys.bersihkanCache'] },
  { id: 'audit', label: 'Audit log', icon: 'history', menu: ['audit'], baca: ['audit.list'], tulis: [] }
];
var LEVEL_AKSES = ['crud', 'baca', 'tidak'];
var PERAN_KEBAL = ['SUPERADMIN'];

/* ---------- Definisi menu (sumber kebenaran visibilitas) ---------- */
var MENU_DEF = [
  // Absensi saya — semua peran
  { id: 'beranda', grup: 'saya' }, { id: 'absen', grup: 'saya' }, { id: 'riwayat', grup: 'saya' }, { id: 'jadwal', grup: 'saya' },
  { id: 'pengajuan', grup: 'saya' }, { id: 'kunjungan', grup: 'saya', modul: 'KUNJUNGAN' }, { id: 'klaim', grup: 'saya', modul: 'KLAIM' }, { id: 'pinjaman', grup: 'saya', modul: 'PINJAMAN' }, { id: 'slip', grup: 'saya', modul: 'GAJI' }, { id: 'dokumen', grup: 'saya', modul: 'DOKUMEN' },
  { id: 'surat', grup: 'saya', modul: 'PERINGATAN' },                                     // aplikasi hanya menampilkan menunya bila orangnya memang punya surat
  { id: 'kabar', grup: 'saya' }, { id: 'profil', grup: 'saya' },
  // Admin
  { id: 'dashboard', grup: 'pantau', fitur: 'dashboard', roles: ['SUPERADMIN', 'OWNER', 'HRD', 'MANAGER'] },
  { id: 'monitoring', grup: 'pantau', fitur: 'absensi', roles: ['SUPERADMIN', 'OWNER', 'HRD', 'MANAGER'] },
  { id: 'kecurigaan', grup: 'pantau', fitur: 'kecurigaan', roles: ['SUPERADMIN', 'OWNER', 'HRD', 'MANAGER'] },
  { id: 'persetujuan', grup: 'pantau', fitur: 'persetujuan', roles: ['SUPERADMIN', 'OWNER', 'HRD', 'MANAGER'] },
  { id: 'kalender-tim', grup: 'pantau', fitur: 'persetujuan', roles: ['SUPERADMIN', 'OWNER', 'HRD', 'MANAGER'] },   // cuti tim: karyawan biasa tidak pernah melihatnya
  { id: 'kunjungan-tim', grup: 'pantau', fitur: 'kunjungan', roles: ['SUPERADMIN', 'OWNER', 'HRD', 'MANAGER'], modul: 'KUNJUNGAN' },
  { id: 'klaim-tim', grup: 'gaji', fitur: 'klaim', roles: ['SUPERADMIN', 'OWNER', 'HRD', 'MANAGER'], modul: 'KLAIM' },
  { id: 'pinjaman-tim', grup: 'gaji', fitur: 'pinjaman', roles: ['SUPERADMIN', 'OWNER', 'HRD'], modul: 'PINJAMAN' },
  { id: 'penggajian', grup: 'gaji', fitur: 'penggajian', roles: ['SUPERADMIN', 'OWNER', 'HRD'], modul: 'GAJI' },
  { id: 'lapor', grup: 'gaji', fitur: 'penggajian', roles: ['SUPERADMIN', 'OWNER', 'HRD'], modul: 'GAJI' },
  { id: 'karyawan', grup: 'data', fitur: 'karyawan', roles: ['SUPERADMIN', 'OWNER', 'HRD', 'MANAGER'] },
  { id: 'dokumen-tim', grup: 'data', fitur: 'dokumen', roles: ['SUPERADMIN', 'OWNER', 'HRD'], modul: 'DOKUMEN' },
  { id: 'peringatan', grup: 'data', fitur: 'peringatan', roles: ['SUPERADMIN', 'OWNER', 'HRD', 'MANAGER'], modul: 'PERINGATAN' },
  { id: 'organisasi', grup: 'data', fitur: 'organisasi', roles: ['SUPERADMIN', 'OWNER', 'HRD'] },
  { id: 'jadwal-kerja', grup: 'data', fitur: 'jadwal', roles: ['SUPERADMIN', 'OWNER', 'HRD', 'MANAGER'] },
  { id: 'perangkat', grup: 'data', fitur: 'perangkat', roles: ['SUPERADMIN', 'HRD', 'MANAGER'] },
  { id: 'laporan', grup: 'laporan', fitur: 'laporan', roles: ['SUPERADMIN', 'OWNER', 'HRD', 'MANAGER'] },
  { id: 'scan', grup: 'laporan', fitur: 'scan', roles: ['SUPERADMIN', 'HRD'], flag: 'PETUGAS_SCAN' },
  { id: 'rekap-scan', grup: 'laporan', fitur: 'rekapscan', roles: ['SUPERADMIN', 'OWNER', 'HRD'] },
  { id: 'pengumuman', grup: 'sistem', fitur: 'pengumuman', roles: ['SUPERADMIN', 'HRD'] },
  { id: 'pengaturan', grup: 'sistem', fitur: 'pengaturan', roles: ['SUPERADMIN', 'OWNER'] },
  { id: 'hak-akses', grup: 'sistem', roles: ['SUPERADMIN'] },
  { id: 'audit', grup: 'sistem', fitur: 'audit', roles: ['SUPERADMIN', 'OWNER'] },
  { id: 'migrasi', grup: 'sistem', roles: ['SUPERADMIN'] }
];

/* ---------- Kategori pengajuan ---------- */
var KATEGORI_PENGAJUAN = {
  izin: ['Sakit', 'Keperluan pribadi', 'Dinas luar', 'Lainnya'],
  cuti: ['Tahunan', 'Istirahat panjang', 'Melahirkan', 'Perpanjangan melahirkan', 'Keguguran', 'Haid', 'Mendampingi istri melahirkan', 'Istri keguguran',
    'Menikah', 'Menikahkan anak', 'Mengkhitankan anak', 'Membaptiskan anak', 'Duka keluarga inti', 'Duka anggota serumah', 'Ibadah wajib agama', 'Lainnya'],
  lembur: ['Lembur'],
  koreksi: ['Lupa absen', 'HP atau aplikasi bermasalah', 'Bertugas di luar kantor', 'Lainnya'],
  jam: ['Keperluan pribadi', 'Keperluan keluarga', 'Berobat', 'Lainnya']                    // izin per jam / setengah hari
};
/* ---------- Jenis dokumen karyawan ----------
 * n: nama, banyak: boleh lebih dari satu, habis: punya masa berlaku, hrd: hanya HRD yang mengunggah, judul: namanya wajib diisi, tanya: petunjuk isian nama */
var JENIS_DOKUMEN = {
  ktp: { n: 'KTP' }, kk: { n: 'Kartu Keluarga' }, npwp: { n: 'NPWP' }, bpjs_kes: { n: 'BPJS Kesehatan' }, bpjs_tk: { n: 'BPJS Ketenagakerjaan' }, rekening: { n: 'Buku rekening' },
  ijazah: { n: 'Ijazah', banyak: 1, tanya: 'Jenjang, mis. SMA atau S1' }, sim: { n: 'SIM', banyak: 1, habis: 1, tanya: 'Golongan, mis. SIM A atau SIM C' }, sertifikat: { n: 'Sertifikat keahlian', banyak: 1, habis: 1, tanya: 'Nama sertifikat, mis. K3 Umum' },
  sehat: { n: 'Surat keterangan sehat', habis: 1 }, kontrak: { n: 'Perjanjian kerja', banyak: 1, hrd: 1, tanya: 'Mis. Kontrak pertama' }, bupot: { n: 'Bukti potong pajak', banyak: 1, hrd: 1, tanya: 'Mis. BPA1 tahun 2026' }, surat: { n: 'Surat dari perusahaan', banyak: 1, hrd: 1, judul: 1, tanya: 'Mis. SK pengangkatan' },
  lainnya: { n: 'Lainnya', banyak: 1, habis: 1, judul: 1, tanya: 'Nama dokumen' }
};
/* ---------- Surat peringatan ----------
 * n: sebutan pendek, judul: kepala surat, urut: urutan (0 = teguran, tidak dihitung sebagai SP dan tidak punya masa berlaku), kode: bagian {tingkat} di nomor surat */
var TINGKAT_SP = {
  teguran: { n: 'Teguran tertulis', judul: 'Surat Teguran', urut: 0, kode: 'ST' }, sp1: { n: 'SP 1', judul: 'Surat Peringatan Pertama', urut: 1, kode: 'SP1' }, sp2: { n: 'SP 2', judul: 'Surat Peringatan Kedua', urut: 2, kode: 'SP2' },
  sp3: { n: 'SP 3', judul: 'Surat Peringatan Ketiga', urut: 3, kode: 'SP3' }, akhir: { n: 'SP pertama dan terakhir', judul: 'Surat Peringatan Pertama dan Terakhir', urut: 3, kode: 'SP-T' }
};
var JENIS_PELANGGARAN = ['Tidak masuk tanpa keterangan', 'Sering terlambat', 'Meninggalkan pekerjaan tanpa izin', 'Kecurangan absensi', 'Tidak menjalankan tugas atau perintah kerja', 'Melanggar aturan keselamatan kerja', 'Perilaku tidak pantas di tempat kerja', 'Menyalahgunakan aset atau data perusahaan', 'Lainnya'];
var KATEGORI_KLAIM = ['Transport', 'Makan', 'Bahan bakar', 'Parkir dan tol', 'Penginapan', 'Pulsa dan internet', 'Perlengkapan kerja', 'Pengobatan', 'Lainnya'];
/* ---------- Aturan cuti ----------
 * Dasar: UU 27/2026 tentang Pelindungan Ketenagakerjaan (berlaku 28 Oktober 2026, mencabut UU 13/2003).
 *  hukum  = jumlah minimum menurut undang-undang (Pengaturan tidak menerima angka di bawah ini)
 *  maks   = jatah bawaan per pengajuan · satuan: 'kerja' (hari kerja) atau 'kalender' · bulan = lama dalam bulan
 *  jk     = khusus P (perempuan) / L (laki-laki) · lampiran = dokumen yang harus ada sebelum disetujui
 *  owner  = ikut ambang persetujuan Owner. Hak yang jumlahnya ditentukan undang-undang tidak perlu naik ke Owner.
 */
var ATURAN_CUTI = {
  'Tahunan': { satuan: 'kerja', owner: true, dasar: 'Pasal 118 ayat (5)' },
  'Istirahat panjang': { hukum: 30, maks: 30, satuan: 'kalender', masaKerja: 60, dasar: 'Pasal 118 ayat (2) dan (4)' },
  'Melahirkan': { bulan: 3, satuan: 'kalender', jk: 'P', lampiran: 'Surat keterangan dokter atau bidan', dasar: 'Pasal 121 ayat (2)' },
  'Perpanjangan melahirkan': { bulan: 3, satuan: 'kalender', jk: 'P', lampiran: 'Surat keterangan dokter', dasar: 'Pasal 121 ayat (2) dan (3)' },
  'Keguguran': { hukum: 45, maks: 45, satuan: 'kalender', jk: 'P', lampiran: 'Surat keterangan dokter atau bidan', dasar: 'Pasal 121 ayat (4)' },
  'Haid': { hukum: 2, maks: 2, satuan: 'kerja', jk: 'P', dasar: 'Pasal 120 ayat (1)' },
  'Mendampingi istri melahirkan': { hukum: 2, maks: 5, satuan: 'kerja', jk: 'L', catatan: '2 hari wajib diberikan. Hari ke-3 sampai ke-5 sesuai kesepakatan.', dasar: 'Pasal 124 ayat (1)' },
  'Istri keguguran': { hukum: 2, maks: 2, satuan: 'kerja', jk: 'L', dasar: 'Pasal 124 ayat (2)' },
  'Menikah': { hukum: 3, maks: 3, satuan: 'kerja', dasar: 'Pasal 149 ayat (4)' },
  'Menikahkan anak': { hukum: 2, maks: 2, satuan: 'kerja', dasar: 'Pasal 149 ayat (4)' },
  'Mengkhitankan anak': { hukum: 2, maks: 2, satuan: 'kerja', dasar: 'Pasal 149 ayat (4)' },
  'Membaptiskan anak': { hukum: 2, maks: 2, satuan: 'kerja', dasar: 'Pasal 149 ayat (4)' },
  'Duka keluarga inti': { hukum: 2, maks: 2, satuan: 'kerja', catatan: 'Suami/istri, orang tua/mertua, anak, atau menantu meninggal.', dasar: 'Pasal 149 ayat (4)' },
  'Duka anggota serumah': { hukum: 1, maks: 1, satuan: 'kerja', dasar: 'Pasal 149 ayat (4)' },
  'Ibadah wajib agama': { satuan: 'kerja', lampiran: 'Bukti keberangkatan atau undangan ibadah', dasar: 'Pasal 149 ayat (2)' },
  'Lainnya': { satuan: 'kerja', owner: true }
};
var STATUS_KERJA = ['Tetap', 'Kontrak (PKWT)', 'Percobaan', 'Harian lepas', 'Magang'];
var PKWT_MAKS_BULAN = 48;                                          // Pasal 82: 2 tahun + 2 perpanjangan, masing-masing paling lama 1 tahun

/* ===== backend/01_Inti.gs ===== */
/**
 * ============================================================
 *  INTI — Script Properties, CacheX, versi cache, mesin DB
 *  (pola gas-scale-turbo2: tabel di memori + L1 berversi,
 *   unit-of-work, tulis blok, write-through)
 * ============================================================
 */

/* ---------- Script Properties: baca sekali, tulis sekali ---------- */
var _PROP = null, _PROP_UBAH = {}, _PROP_HAPUS = {};
function props_() { return PropertiesService.getScriptProperties(); }
function prop_(k, def) {
  if (!_PROP) _PROP = props_().getProperties();
  var v = _PROP[k];
  return v === undefined || v === null || v === '' ? (def === undefined ? '' : def) : v;
}
function setProp_(k, v) { if (!_PROP) _PROP = props_().getProperties(); _PROP[k] = String(v); _PROP_UBAH[k] = String(v); delete _PROP_HAPUS[k]; }
function delProp_(k) { if (!_PROP) _PROP = props_().getProperties(); delete _PROP[k]; delete _PROP_UBAH[k]; _PROP_HAPUS[k] = 1; }
function flushProp_() {
  if (Object.keys(_PROP_UBAH).length) { props_().setProperties(_PROP_UBAH); _PROP_UBAH = {}; }
  Object.keys(_PROP_HAPUS).forEach(function (k) { props_().deleteProperty(k); }); _PROP_HAPUS = {};
}

/* ---------- CacheX: nilai besar dipecah ≤ 90 KB ---------- */
var CacheX = {
  SZ: 60000,
  c: function () { return CacheService.getScriptCache(); },
  get: function (key) {
    try {
      var c = this.c(), head = c.get(key); if (head == null) return null;
      if (head.indexOf('__chunks:') !== 0) return JSON.parse(head);
      var n = +head.slice(9), keys = []; for (var i = 0; i < n; i++) keys.push(key + '#' + i);
      var parts = c.getAll(keys), s = '';
      for (var j = 0; j < n; j++) { if (parts[keys[j]] == null) return null; s += parts[keys[j]]; }
      return JSON.parse(s);
    } catch (e) { return null; }
  },
  put: function (key, val, ttl) {
    try {
      var s = JSON.stringify(val), c = this.c();
      if (s.length <= this.SZ) { c.put(key, s, ttl); return true; }
      var n = Math.ceil(s.length / this.SZ); if (n > 45) return false;      // > ±2,7 MB: tidak di-cache
      var m = {}; for (var i = 0; i < n; i++) m[key + '#' + i] = s.substr(i * this.SZ, this.SZ);
      c.putAll(m, ttl); c.put(key, '__chunks:' + n, ttl); return true;      // kepala ditulis terakhir
    } catch (e) { return false; }
  },
  del: function (key) { try { this.c().remove(key); } catch (e) { } }
};

/* ---------- Versi cache per lingkup ('tab_<nama>' & 'data') ---------- */
var _VERS = null;
function versi_(lingkup) {
  if (!_VERS) { var raw = CacheService.getScriptCache().get('vers'); _VERS = raw ? JSON.parse(raw) : {}; }
  if (!_VERS[lingkup]) { _VERS[lingkup] = Utilities.getUuid().slice(0, 8); CacheService.getScriptCache().put('vers', JSON.stringify(_VERS), 21600); }
  return _VERS[lingkup];
}
function naikkanVersi_(lingkup) {
  var c = CacheService.getScriptCache(), raw = c.get('vers'); _VERS = raw ? JSON.parse(raw) : {};
  lingkup.forEach(function (s) { _VERS[s] = Utilities.getUuid().slice(0, 8); });
  c.put('vers', JSON.stringify(_VERS), 21600);
}
/** Jalankan manual dari editor setelah mengedit langsung di Google Sheets. */
function bersihkanCache() { var c = CacheService.getScriptCache(); c.remove('vers'); Object.keys(TAB_LOG).forEach(function (t) { c.remove('head_' + t); }); _VERS = null; Logger.log('✅ Cache dibersihkan. Data dari Sheets akan dibaca ulang.'); }

/* ---------- Mesin DB ---------- */
var _SS = null, _DB = {}, _PEND = {}, _APP = {}, _NQ = 0, _SH = {};
function ss_() { if (!_SS) { var id = prop_('SPREADSHEET_ID'); if (!id) throw galat_('SETUP', 'Aplikasi belum di-setup. Jalankan setupAppEnvironment() di editor Apps Script.'); _SS = SpreadsheetApp.openById(id); } return _SS; }
function skemaTab_(t) { return SKEMA[t] || SKEMA[t.replace(/_\d{6}$/, '')]; }
function sheet_(t, buat) {
  if (_SH[t]) return _SH[t];
  var sh = ss_().getSheetByName(t);
  if (!sh && buat) sh = buatTab_(ss_(), t);
  if (!sh) return null;
  _SH[t] = sh; return sh;
}
function buatTab_(ss, t) {
  var kol = skemaTab_(t); if (!kol) throw new Error('Skema tab ' + t + ' tidak dikenal.');
  var sh = ss.insertSheet(t);
  if (sh.getMaxColumns() < kol.length) sh.insertColumnsAfter(sh.getMaxColumns(), kol.length - sh.getMaxColumns());
  sh.getRange(1, 1, Math.max(sh.getMaxRows(), 500), kol.length).setNumberFormat('@');   // teks: nol di depan & tanggal aman
  sh.getRange(1, 1, 1, kol.length).setValues([kol]).setFontWeight('bold').setBackground('#0F2A4A').setFontColor('#FFFFFF');
  sh.setFrozenRows(1);
  if (sh.getMaxColumns() > kol.length) sh.deleteColumns(kol.length + 1, sh.getMaxColumns() - kol.length);
  return sh;
}
function keString_(v) {                                   // tanggal → teks stabil
  if (v instanceof Date) {
    var tz = Session.getScriptTimeZone(), jam = Utilities.formatDate(v, tz, 'HH:mm:ss');
    if (v.getFullYear() < 1901) return jam.slice(0, 5);
    return Utilities.formatDate(v, tz, jam === '00:00:00' ? 'yyyy-MM-dd' : 'yyyy-MM-dd HH:mm:ss');
  }
  return v;
}
function muatTabel_(t) {
  if (_DB[t]) return _DB[t];
  var key = 't_' + t + '_' + versi_('tab_' + t), hit = CacheX.get(key);
  if (hit) {                                              // format ringkas: kepala + larik 2D
    var rowsH = hit.d.map(function (r) { var o = {}; hit.h.forEach(function (h, j) { if (h) o[h] = r[j]; }); return o; });
    hit.k.forEach(function (i) { if (rowsH[i]) rowsH[i].__kosong = true; });
    _DB[t] = { head: hit.h, rows: rowsH, n0: rowsH.length, idx: null }; return _DB[t];
  }
  var sh = sheet_(t, false);
  if (!sh) { _DB[t] = { head: (skemaTab_(t) || []).slice(), rows: [], n0: 0, idx: null, baru: true }; return _DB[t]; }
  var last = sh.getLastRow(), lastCol = Math.max(1, sh.getLastColumn());
  var head = sh.getRange(1, 1, 1, lastCol).getValues()[0].map(String);
  var vals = last > 1 ? sh.getRange(2, 1, last - 1, head.length).getValues() : [];
  var kosongIdx = [];
  var rows = vals.map(function (r, i) {
    var o = {}, kosong = true;
    head.forEach(function (h, j) { if (h) { o[h] = keString_(r[j]); if (o[h] !== '') kosong = false; } });
    if (kosong) { o.__kosong = true; kosongIdx.push(i); }
    return o;
  });
  _DB[t] = { head: head, rows: rows, n0: rows.length, idx: null };
  simpanL1_(t, _DB[t]);
  return _DB[t];
}
function simpanL1_(t, d) {
  var data = d.rows.map(function (o) { return d.head.map(function (h) { return h && o[h] !== undefined ? o[h] : ''; }); });
  var k = []; d.rows.forEach(function (o, i) { if (o.__kosong) k.push(i); });
  CacheX.put('t_' + t + '_' + versi_('tab_' + t), { h: d.head, d: data, k: k }, 3600);
}
function indeks_(t) {
  var d = muatTabel_(t);
  if (!d.idx || d.idxN !== d.rows.length) { d.idx = {}; d.rows.forEach(function (r, i) { if (r.id) d.idx[r.id] = i; }); d.idxN = d.rows.length; }
  return d.idx;
}
function sel_(v) {                                         // nilai sel aman (anti formula injection)
  if (v === null || v === undefined) return '';
  if (typeof v === 'object') v = JSON.stringify(v);
  if (typeof v === 'boolean') v = v ? 1 : 0;
  if (typeof v === 'string') { if (v.length > 45000) v = v.slice(0, 45000); if (/^[=+\-@]/.test(v) && !/^-?\d/.test(v)) v = "'" + v; }
  return v;
}
var DB = {
  /** semua baris aktif (tanpa soft-delete) */
  all: function (t, termasukHapus) {
    return muatTabel_(t).rows.filter(function (r) { return !r.__kosong && (termasukHapus || !r.deleted_at); });
  },
  get: function (t, id) { if (!id) return null; var i = indeks_(t)[id]; return i === undefined ? null : muatTabel_(t).rows[i]; },
  find: function (t, fn) { var rs = DB.all(t); for (var i = 0; i < rs.length; i++) if (fn(rs[i])) return rs[i]; return null; },
  insert: function (t, rows) {
    var d = muatTabel_(t), p = _PEND[t] = _PEND[t] || { tambah: [], ubah: {} }, w = waktu_();
    rows.forEach(function (r) {
      if (!r.id) r.id = uuid_();
      if (d.head.indexOf('created_at') > -1 && !r.created_at) r.created_at = w;
      if (d.head.indexOf('updated_at') > -1 && !r.updated_at) r.updated_at = w;
      d.rows.push(r); p.tambah.push(r);
    });
    return rows;
  },
  update: function (t, id, patch) {
    var d = muatTabel_(t), i = indeks_(t)[id]; if (i === undefined) throw new Error('Baris ' + id + ' tidak ada di ' + t + '.');
    if (d.head.indexOf('updated_at') > -1 && patch.updated_at === undefined) patch.updated_at = waktu_();
    Object.keys(patch).forEach(function (k) { d.rows[i][k] = patch[k]; });
    var p = _PEND[t] = _PEND[t] || { tambah: [], ubah: {} };
    if (i < d.n0) p.ubah[i] = 1;
    return d.rows[i];
  },
  hapus: function (t, id) { return DB.update(t, id, { deleted_at: waktu_() }); },
  /** tab hanya-tambah: tidak memuat tabel, langsung ditambahkan saat flush */
  append: function (t, rows) {
    _APP[t] = (_APP[t] || []).concat(rows.map(function (r) { if (!r.id) r.id = uuid_(); return r; }));
    return rows;
  },
  /** baca n baris terakhir tab log (tanpa cache) */
  tail: function (t, n) {
    var sh = sheet_(t, false); if (!sh) return [];
    var last = sh.getLastRow(); if (last < 2) return [];
    var head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String);
    var mulai = Math.max(2, last - n + 1), vals = sh.getRange(mulai, 1, last - mulai + 1, head.length).getValues();
    return vals.map(function (r) { var o = {}; head.forEach(function (h, j) { if (h) o[h] = keString_(r[j]); }); return o; }).reverse();
  }
};
var TAB_SENYAP = { Baca_Pengumuman: 1 };                          // perubahannya tidak menghapus simpanan data semua orang: satu pengumuman bisa dibaca ratusan karyawan dalam beberapa menit
function flush_() {
  var ubahTab = [];
  Object.keys(_PEND).forEach(function (t) {
    var p = _PEND[t], d = _DB[t], sh = sheet_(t, true), head = d.head;
    if (d.baru) { head = d.head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String); d.baru = false; }
    var baris = function (r) { return head.map(function (c) { return c ? sel_(r[c]) : ''; }); };
    var idx = Object.keys(p.ubah).map(Number).sort(function (a, b) { return a - b; }), i = 0;
    while (i < idx.length) {
      var a = idx[i], b = a;
      while (i + 1 < idx.length && idx[i + 1] - b <= 1) { i++; b = idx[i]; }
      sh.getRange(a + 2, 1, b - a + 1, head.length).setValues(d.rows.slice(a, b + 1).map(baris));
      i++;
    }
    if (p.tambah.length) {
      var mulai = d.n0 + 2, perlu = mulai + p.tambah.length - 1, maks = sh.getMaxRows();
      if (perlu > maks) sh.insertRowsAfter(maks, perlu - maks + 500);
      sh.getRange(mulai, 1, p.tambah.length, head.length).setValues(p.tambah.map(baris));
      d.n0 = d.rows.length;
    }
    ubahTab.push(t);
  });
  Object.keys(_APP).forEach(function (t) {                       // tab log: tambahkan setelah baris terakhir
    var rows = _APP[t]; if (!rows.length) return;
    var sh = sheet_(t, true), hk = 'head_' + t, cc = CacheService.getScriptCache(), hs = cc.get(hk), head = hs ? JSON.parse(hs) : null;
    if (!head) { head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String); cc.put(hk, JSON.stringify(head), 21600); }
    var mulai = sh.getLastRow() + 1, perlu = mulai + rows.length - 1, maks = sh.getMaxRows();
    if (perlu > maks) sh.insertRowsAfter(maks, perlu - maks + 500);
    sh.getRange(mulai, 1, rows.length, head.length).setValues(rows.map(function (r) { return head.map(function (c) { return c ? sel_(r[c]) : ''; }); }));
  });
  _APP = {};
  if (ubahTab.length) {
    naikkanVersi_(ubahTab.map(function (t) { return 'tab_' + t; }).concat(ubahTab.every(function (t) { return TAB_SENYAP[t]; }) ? [] : ['data']));
    ubahTab.forEach(function (t) { simpanL1_(t, _DB[t]); });   // write-through
  }
  _PEND = {};
  flushProp_();
}

/* ---------- Kunci tulis pendek ---------- */
function kunci_(fn) {
  var l = LockService.getScriptLock();
  if (!l.tryLock(20000)) throw galat_('SERVER_BUSY', 'Server sedang sibuk. Mencoba ulang otomatis…');
  try { _DB = {}; _VERS = null; var r = fn(); flush_(); return r; }
  catch (e) { _PEND = {}; _APP = {}; _DB = {}; _PROP_UBAH = {}; _PROP_HAPUS = {}; _PROP = null; throw e; }
  finally { l.releaseLock(); }
}
function kunciDanFlush_() { var l = LockService.getScriptLock(); if (!l.tryLock(15000)) return; try { flush_(); } finally { l.releaseLock(); } }
function galat_(code, message, fields) { var e = new Error(message); e.code = code; if (fields) e.fields = fields; return e; }
function wajib_(kondisi, pesan, fields) { if (!kondisi) throw galat_('VALIDATION', pesan, fields); }

/* ---------- Utilitas umum ---------- */
function uuid_() { return Utilities.getUuid(); }
function idPendek_(awalan) { return (awalan || '') + Utilities.getUuid().replace(/-/g, '').slice(0, 12).toUpperCase(); }
function fmt_(d, tz, pola) { return Utilities.formatDate(d instanceof Date ? d : new Date(d), tz || ZONA_DEFAULT, pola); }
function waktu_(tz) { return fmt_(new Date(), tz, 'yyyy-MM-dd HH:mm:ss'); }
function tanggal_(tz, d) { return fmt_(d || new Date(), tz, 'yyyy-MM-dd'); }
function jamMenit_(s) { var m = String(s || '').match(/(\d{1,2})[:.](\d{2})/); return m ? (+m[1]) * 60 + (+m[2]) : null; }
function menitKeJam_(n) { n = ((Math.round(n) % 1440) + 1440) % 1440; return ('0' + Math.floor(n / 60)).slice(-2) + ':' + ('0' + (n % 60)).slice(-2); }
function tambahHari_(tgl, n) { var d = new Date(tgl + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
function tambahBulan_(tgl, n) {                            // tanggal yang tidak ada (mis. 31 Feb) mundur ke akhir bulan
  var y = +tgl.slice(0, 4), m = +tgl.slice(5, 7) - 1 + n, h = +tgl.slice(8, 10), akhir = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  return new Date(Date.UTC(y, m, Math.min(h, akhir), 12)).toISOString().slice(0, 10);
}
function tglValid_(s) { return /^\d{4}-\d{2}-\d{2}$/.test(String(s || '')) && !isNaN(Date.parse(s + 'T12:00:00Z')) && new Date(s + 'T12:00:00Z').toISOString().slice(0, 10) === s; }
function seninDari_(tgl) { return tambahHari_(tgl, 1 - hariIso_(tgl)); }
function hariIso_(tgl) { var g = new Date(tgl + 'T12:00:00Z').getUTCDay(); return g === 0 ? 7 : g; }   // 1=Senin … 7=Minggu
function selisihHari_(a, b) { return Math.round((new Date(b + 'T12:00:00Z') - new Date(a + 'T12:00:00Z')) / 864e5); }
function bulanKey_(tgl) { return String(tgl).slice(0, 4) + String(tgl).slice(5, 7); }
function tabAbsensi_(tgl) { return 'Absensi_' + bulanKey_(tgl); }
function daftarBulan_(dari, sampai) {
  var out = [], y = +dari.slice(0, 4), m = +dari.slice(5, 7), y2 = +sampai.slice(0, 4), m2 = +sampai.slice(5, 7);
  while (y < y2 || (y === y2 && m <= m2)) { out.push(y + ('0' + m).slice(-2)); m++; if (m > 12) { m = 1; y++; } if (out.length > 40) break; }
  return out;
}
function rentangTanggal_(dari, sampai) { var out = [], t = dari, n = 0; while (t <= sampai && n++ < 400) { out.push(t); t = tambahHari_(t, 1); } return out; }
function epochDari_(tgl, jam, tz) {                       // 'yyyy-MM-dd' + 'HH:mm' di zona tz → epoch ms
  var tebakan = Date.parse(tgl + 'T' + (jam || '00:00') + ':00Z');
  var off = offsetMenit_(tz, tebakan);
  return tebakan - off * 60000;
}
function offsetMenit_(tz, ts) {                           // offset zona (menit) pada waktu ts
  var s = fmt_(new Date(ts), tz, 'yyyy-MM-dd HH:mm');
  return Math.round((Date.parse(s.replace(' ', 'T') + ':00Z') - Math.floor(ts / 60000) * 60000) / 60000);
}
function haversine_(lat1, lng1, lat2, lng2) {
  var R = 6371000, r = Math.PI / 180, dLat = (lat2 - lat1) * r, dLng = (lng2 - lng1) * r;
  var a = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(lat1 * r) * Math.cos(lat2 * r) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(a)));
}
function num_(v, def) { var n = Number(v); return isFinite(n) && v !== '' && v !== null && v !== undefined ? n : (def === undefined ? 0 : def); }
function teks_(v, maks) { v = v === null || v === undefined ? '' : String(v).trim(); return maks && v.length > maks ? v.slice(0, maks) : v; }
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function parseJson_(s, def) { try { return s ? JSON.parse(s) : def; } catch (e) { return def; } }
function hashPendek_(s) { return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s)).slice(0, 16); }
function setting_(k) { var r = DB.get('Pengaturan', k); if (r && r.nilai !== '') return String(r.nilai); return PENGATURAN_DEFAULT[k] ? PENGATURAN_DEFAULT[k][0] : ''; }
function settingAngka_(k) { return num_(setting_(k), num_(PENGATURAN_DEFAULT[k] ? PENGATURAN_DEFAULT[k][0] : 0)); }
function settingYa_(k) { return /^(ya|on|1|true)$/i.test(setting_(k)); }
function petaId_(rows) { var m = {}; rows.forEach(function (r) { m[r.id] = r; }); return m; }

/* ---------- Audit log (redaksi otomatis) ---------- */
var POLA_RAHASIA = /(token|password|passwd|sandi|secret|rahasia|credential|api[_-]?key|apikey|hash|salt|authorization|otp|pin|emb)/i;
function redaksi_(o, depth) {
  depth = depth || 0;
  if (o === null || typeof o !== 'object' || depth > 4) return o;
  if (Array.isArray(o)) return o.map(function (x) { return redaksi_(x, depth + 1); });
  var out = {};
  Object.keys(o).forEach(function (k) { out[k] = POLA_RAHASIA.test(k) ? '[DISAMARKAN]' : redaksi_(o[k], depth + 1); });
  return out;
}
function audit_(ctx, aksi, tabel, idData, lama, baru) {
  var me = ctx && ctx.me;
  DB.append('Audit_Log', [{
    waktu: waktu_(), id_pengguna: me ? me.id : '', nama_pengguna: me ? me.nama : '', aksi: aksi, tabel: tabel || '', id_data: idData || '',
    nilai_lama: lama ? JSON.stringify(redaksi_(lama)).slice(0, 4000) : '', nilai_baru: baru ? JSON.stringify(redaksi_(baru)).slice(0, 4000) : '',
    perangkat: ctx && ctx.p && ctx.p._ua ? teks_(ctx.p._ua, 120) : ''
  }]);
}

/* ===== backend/02_Keamanan.gs ===== */
/**
 * ============================================================
 *  KEAMANAN — rahasia Script Properties, hash sandi, token sesi
 *  HMAC tanpa penyimpanan, enkripsi data biometrik, rate-limit.
 *  (pola gas-rahasia-script-properties)
 * ============================================================
 *  Rahasia Kelas A (hanya di Script Properties):
 *   SESSION_SECRET, ENC_KEY, FONNTE_TOKEN
 *  Kelas B: SPREADSHEET_ID, FOLDER_* (Script Properties)
 */

/* ---------- Bilangan acak kriptografis ---------- */
function acak_(n, huruf) {
  huruf = huruf || 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
  var s = '';
  while (s.length < n) {
    Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, Utilities.getUuid() + Math.random())
      .forEach(function (b) { if (s.length < n) s += huruf[(b & 0xff) % huruf.length]; });
  }
  return s;
}
function sandiAcak_(n) { var s = acak_(n || 10, 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789'); return /\d/.test(s) && /[A-Za-z]/.test(s) ? s : sandiAcak_(n); }
function bytesAcak_(n) { var out = []; while (out.length < n) Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, Utilities.getUuid() + Math.random()).forEach(function (b) { if (out.length < n) out.push(b); }); return out; }

/* ---------- Hash sandi iteratif + salt, banding waktu-konstan ---------- */
function hashPass_(pass, salt) {
  var h = String(pass);
  for (var i = 0; i < 300; i++) h = Utilities.base64Encode(Utilities.computeHmacSha256Signature(h + salt, salt));
  return h;
}
function samaAman_(a, b) {
  a = String(a); b = String(b);
  if (a.length !== b.length) return false;
  var r = 0; for (var i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}
function samarkan_(v) { v = String(v || ''); return !v ? '' : v.length <= 8 ? '••••••' : v.slice(0, 4) + '••••••' + v.slice(-3); }
function sha256Hex_(s) { return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(s)).map(function (b) { return ('0' + (b & 0xff).toString(16)).slice(-2); }).join(''); }

/* ---------- Token sesi HMAC (stateless, sliding) ---------- */
var SESI_JAM_ADMIN = 12, SESI_JAM_KARYAWAN = 24 * 30;
function secret_() { var s = prop_('SESSION_SECRET'); if (!s) { s = acak_(64); setProp_('SESSION_SECRET', s); flushProp_(); } return s; }
function hmac_(s) { return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(s, secret_())).replace(/=+$/, ''); }
function signToken_(p) { var body = Utilities.base64EncodeWebSafe(JSON.stringify(p)).replace(/=+$/, ''); return body + '.' + hmac_(body); }
function buatSesi_(k) {
  var now = Date.now(), jam = k.role === 'KARYAWAN' ? SESI_JAM_KARYAWAN : SESI_JAM_ADMIN;
  return signToken_({ u: k.id, r: k.role, v: num_(k.sesi_ver, 0), i: now, x: now + jam * 3600e3 });
}
function bacaToken_(t) {
  try {
    var parts = String(t || '').split('.');
    if (parts.length !== 2 || !samaAman_(hmac_(parts[0]), parts[1])) return null;
    var b = parts[0]; while (b.length % 4) b += '=';
    var p = JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(b)).getDataAsString());
    if (!p.x || p.x < Date.now()) return null;
    return p;
  } catch (e) { return null; }
}
/** verifikasi token + muat karyawan (L1). sesi.tokenBaru diisi bila token lewat separuh umur. */
function sesiDari_(token, sesi) {
  var p = bacaToken_(token); if (!p) return null;
  var k = DB.get('Karyawan', p.u);
  if (!k || k.deleted_at || k.status !== 'aktif') return null;
  if (num_(k.sesi_ver, 0) !== num_(p.v, 0)) return null;          // dicabut (ganti sandi / nonaktif / keluar semua)
  if (Date.now() - p.i > (p.x - p.i) / 2 && sesi) sesi.tokenBaru = buatSesi_(k);
  return meDari_(k);
}
function meDari_(k) {
  return {
    id: k.id, nik: k.nik, nama: k.nama, email: k.email, no_hp: k.no_hp, role: k.role, jabatan: k.jabatan,
    id_departemen: k.id_departemen, id_cabang: k.id_cabang, id_jadwal: k.id_jadwal, id_atasan: k.id_atasan,
    penanda: String(k.penanda || '').split(',').map(function (s) { return s.trim(); }).filter(String),
    cakupan_cabang: String(k.cakupan_cabang || '').split(',').map(function (s) { return s.trim(); }).filter(String),
    wajib_ganti_sandi: num_(k.wajib_ganti_sandi, 0) === 1, token_qr: k.token_qr
  };
}
function punyaPenanda_(me, f) { return !!(me && me.penanda && me.penanda.indexOf(f) > -1); }

/* ---------- Rate-limit login (CacheService, tanpa tulis Sheets) ---------- */
function cekKunciLogin_(kunci) {
  var c = CacheService.getScriptCache(), sampai = Number(c.get('lk_' + kunci) || 0);
  if (sampai > Date.now()) {
    var menit = Math.ceil((sampai - Date.now()) / 60000);
    throw galat_('TERKUNCI', 'Terlalu banyak percobaan gagal. Akun dikunci sementara, coba lagi dalam ' + menit + ' menit.', { sampai: sampai });
  }
}
function catatGagalLogin_(kunci) {
  var c = CacheService.getScriptCache(), n = Number(c.get('lg_' + kunci) || 0) + 1;
  if (n >= 5) { c.put('lk_' + kunci, String(Date.now() + 15 * 60000), 900); c.remove('lg_' + kunci); return 0; }
  c.put('lg_' + kunci, String(n), 900); return 5 - n;
}
function resetGagalLogin_(kunci) { var c = CacheService.getScriptCache(); c.remove('lg_' + kunci); c.remove('lk_' + kunci); }

/* ---------- Enkripsi simetris data biometrik ----------
 * GAS tidak menyediakan AES bawaan. Dipakai konstruksi standar
 * HMAC-SHA256 sebagai PRF mode-CTR (keystream) + tag HMAC
 * (encrypt-then-MAC). Kunci induk ENC_KEY hanya di Script Properties.
 */
function kunciEnc_() { var k = prop_('ENC_KEY'); if (!k) { k = acak_(64); setProp_('ENC_KEY', k); flushProp_(); } return k; }
function keSigned_(b) { b = b & 0xff; return b > 127 ? b - 256 : b; }
function turunanKunci_(label) { return Utilities.computeHmacSha256Signature(label, kunciEnc_()); }
function keystream_(kE, nonceB64, n) {
  var out = [];
  for (var i = 0; out.length < n; i++) Utilities.computeHmacSha256Signature(Utilities.newBlob(nonceB64 + ':' + i).getBytes(), kE).forEach(function (b) { out.push(b); });
  return out.slice(0, n);
}
function enkripsiBytes_(bytes) {
  var kE = turunanKunci_('enc'), kM = turunanKunci_('mac');
  var nonce = Utilities.base64EncodeWebSafe(bytesAcak_(16)).replace(/=+$/, '');
  var ks = keystream_(kE, nonce, bytes.length);
  var ct = bytes.map(function (b, i) { return keSigned_((b & 0xff) ^ (ks[i] & 0xff)); });
  var ctB64 = Utilities.base64EncodeWebSafe(ct).replace(/=+$/, '');
  var tag = Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(Utilities.newBlob(nonce + '.' + ctB64).getBytes(), kM)).slice(0, 22);
  return 'v1.' + nonce + '.' + ctB64 + '.' + tag;
}
function dekripsiBytes_(s) {
  var p = String(s || '').split('.'); if (p.length !== 4 || p[0] !== 'v1') return null;
  var kE = turunanKunci_('enc'), kM = turunanKunci_('mac');
  var tag = Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(Utilities.newBlob(p[1] + '.' + p[2]).getBytes(), kM)).slice(0, 22);
  if (!samaAman_(tag, p[3])) return null;                          // data diubah / kunci salah
  var b = p[2]; while (b.length % 4) b += '=';
  var ct = Utilities.base64DecodeWebSafe(b), ks = keystream_(kE, p[1], ct.length);
  return ct.map(function (x, i) { return keSigned_((x & 0xff) ^ (ks[i] & 0xff)); });
}

/* ---------- Deskriptor wajah (128 dimensi) ---------- */
var SKALA_EMB = 400;
function kuantisasi_(desc) { return desc.map(function (v) { return Math.max(-127, Math.min(127, Math.round(Number(v) * SKALA_EMB))); }); }
function validDeskriptor_(d) { return Array.isArray(d) && d.length === 128 && d.every(function (v) { return typeof v === 'number' && isFinite(v) && Math.abs(v) < 1.5; }); }
function rataDeskriptor_(arr) { var m = []; for (var i = 0; i < 128; i++) { var s = 0; arr.forEach(function (d) { s += d[i]; }); m.push(s / arr.length); } return m; }
function jarakEuklid_(a, b) { var s = 0; for (var i = 0; i < 128; i++) { var x = a[i] - b[i]; s += x * x; } return Math.sqrt(s); }
/** simpan: [rata, d1, d2, d3] → bytes int8 → terenkripsi */
function bungkusEmb_(daftar) {
  var semua = [rataDeskriptor_(daftar)].concat(daftar), bytes = [];
  semua.forEach(function (d) { kuantisasi_(d).forEach(function (q) { bytes.push(q); }); });
  return enkripsiBytes_(bytes);
}
function bukaEmb_(s) {
  var b = dekripsiBytes_(s); if (!b || b.length % 128) return null;
  var out = []; for (var i = 0; i < b.length; i += 128) out.push(b.slice(i, i + 128).map(function (q) { return q / SKALA_EMB; }));
  return out;                                                    // [rata, d1, d2, d3]
}
function jarakTerdekat_(embs, desc) { var m = 9; embs.forEach(function (e) { m = Math.min(m, jarakEuklid_(e, desc)); }); return m; }

/* ---------- Utilitas sekali jalan dari editor ---------- */
function rotasiSecretSesi() { setProp_('SESSION_SECRET', acak_(64)); flushProp_(); Logger.log('✅ SESSION_SECRET dirotasi. Semua sesi aktif berakhir, pengguna harus masuk ulang.'); }

/* ===== backend/03_Akses.gs ===== */
/**
 * ============================================================
 *  HAK AKSES PER PERAN (gas-hak-akses-role, AKSES_SUBJEK='peran')
 *  - Katalog FITUR di 00_Config.gs
 *  - Belum diatur → hak bawaan dari 'roles' rute
 *  - Gerbang server (LAPIS 2): null = cek roles, true = izinkan, false = tolak
 *  - Disimpan sebagai JSON di Pengaturan: AKSES_PERAN_<PERAN>
 * ============================================================
 */
var _FITUR_AKSI = null, _FITUR_MAP = null;
function petaFitur_() {
  if (_FITUR_AKSI) return _FITUR_AKSI;
  _FITUR_AKSI = {}; _FITUR_MAP = {};
  FITUR.forEach(function (f) {
    _FITUR_MAP[f.id] = f;
    f.baca.forEach(function (a) { _FITUR_AKSI[a] = { fitur: f.id, mode: 'baca' }; });
    f.tulis.forEach(function (a) { _FITUR_AKSI[a] = { fitur: f.id, mode: 'tulis' }; });
  });
  return _FITUR_AKSI;
}
function peranBolehDiatur_() { return SEMUA_PERAN.filter(function (r) { return PERAN_KEBAL.indexOf(r) === -1; }); }

/** hak bawaan suatu peran untuk fitur, dihitung dari roles rute */
function bawaanFitur_(f, peran) {
  var R = registry_(), lihat = false, ubah = false;
  f.baca.forEach(function (a) { var x = R[a]; if (x && (!x.roles || x.roles.indexOf(peran) > -1)) lihat = true; });
  f.tulis.forEach(function (a) { var x = R[a]; if (x && (!x.roles || x.roles.indexOf(peran) > -1)) ubah = true; });
  return ubah ? 'crud' : lihat ? 'baca' : 'tidak';
}
/** akses khusus peran pengguna; null = belum diatur (pakai bawaan) */
function aksesSaya_(me) {
  if (!me || PERAN_KEBAL.indexOf(me.role) > -1) return null;
  return aturanPeran_(me.role);
}
/** aturan hak akses yang tersimpan untuk satu peran. Fitur yang belum ada saat aturan itu dibuat memakai hak bawaannya. */
function aturanPeran_(peran) {
  var r = DB.get('Pengaturan', 'AKSES_PERAN_' + peran), a = r && r.nilai ? parseJson_(r.nilai, null) : null; if (!a) return null;
  FITUR.forEach(function (f) { if (a[f.id] === undefined) a[f.id] = bawaanFitur_(f, peran); });
  return a;
}
function levelFitur_(me, fid) {
  if (PERAN_KEBAL.indexOf(me.role) > -1) return 'crud';
  var a = me.akses !== undefined ? me.akses : aksesSaya_(me);
  if (a) return a[fid] || 'tidak';
  petaFitur_(); return _FITUR_MAP[fid] ? bawaanFitur_(_FITUR_MAP[fid], me.role) : 'tidak';
}
function gerbangAkses_(aksi, me) {
  if (PERAN_KEBAL.indexOf(me.role) > -1) return true;
  var fa = petaFitur_()[aksi]; if (!fa) return null;
  var a = me.akses; if (!a) return null;                         // belum diatur → cek roles
  var lv = a[fa.fitur] || 'tidak';
  if (fa.fitur === 'scan' && punyaPenanda_(me, 'PETUGAS_SCAN')) return true;   // penugasan pribadi menang
  if (lv === 'tidak') return false;
  if (fa.mode === 'tulis' && lv !== 'crud') return false;
  return true;
}
function pesanTolakAkses_(aksi) {
  var fa = petaFitur_()[aksi], f = fa && _FITUR_MAP[fa.fitur];
  return f ? 'Peran Anda tidak diberi akses ' + (fa.mode === 'tulis' ? 'mengubah' : 'melihat') + ' "' + f.label + '".' : 'Akses ditolak.';
}
/** level per menu untuk browser */
function aksesMenu_(me) {
  var out = {}; petaFitur_();
  MENU_DEF.forEach(function (m) { if (m.fitur) out[m.id] = levelFitur_(me, m.fitur); });
  return out;
}
/** daftar id menu yang boleh tampil (server = sumber kebenaran) */
function menuBoleh_(me) {
  return MENU_DEF.filter(function (m) {
    if (m.modul && !modulAktif_(m.modul)) return false;          // fitur dimatikan di Pengaturan
    if (m.grup === 'saya') return true;
    if (PERAN_KEBAL.indexOf(me.role) > -1) return true;
    var bawaanPeran = !m.roles || m.roles.indexOf(me.role) > -1;
    var flag = !!(m.flag && punyaPenanda_(me, m.flag));
    if (!m.fitur) return bawaanPeran || flag;
    if (me.akses) return (me.akses[m.fitur] || 'tidak') !== 'tidak' || flag;
    return bawaanPeran || flag;
  }).map(function (m) { return m.id; });
}

function aksiAkses_() {
  return {
    'akses.get': { roles: ['SUPERADMIN'], fn: function () {
      petaFitur_();
      var subjek = peranBolehDiatur_().map(function (p) {
        var bawaan = {}; FITUR.forEach(function (f) { bawaan[f.id] = bawaanFitur_(f, p); });
        var n = DB.all('Karyawan').filter(function (k) { return k.role === p && k.status === 'aktif'; }).length;
        return { id: p, nama: LABEL_PERAN[p], anggota: n, bawaan: bawaan };
      });
      var atur = {};
      subjek.forEach(function (s) { atur[s.id] = aturanPeran_(s.id); });
      return {
        mode: 'peran', kebal: PERAN_KEBAL.map(function (p) { return LABEL_PERAN[p]; }),
        fitur: FITUR.map(function (f) { return { id: f.id, label: f.label, icon: f.icon, menu: f.menu, ubah: f.tulis.length > 0 }; }),
        subjek: subjek, atur: atur
      };
    } },
    'akses.simpan': { roles: ['SUPERADMIN'], tulis: true, fn: function (ctx, p) {
      var atur = p.atur || {}, ringkas = {};
      Object.keys(atur).forEach(function (sid) {
        wajib_(peranBolehDiatur_().indexOf(sid) > -1, 'Peran ' + sid + ' tidak dapat diatur.');
        var key = 'AKSES_PERAN_' + sid, lama = DB.get('Pengaturan', key);
        if (atur[sid] === null) {
          if (lama) DB.update('Pengaturan', key, { nilai: '' });
          ringkas[sid] = 'bawaan';
          return;
        }
        var bersih = {};
        FITUR.forEach(function (f) {
          var lv = atur[sid][f.id]; if (LEVEL_AKSES.indexOf(lv) === -1) lv = 'tidak';
          if (lv === 'crud' && !f.tulis.length) lv = 'baca';
          bersih[f.id] = lv;
        });
        var nilai = JSON.stringify(bersih);
        if (lama) DB.update('Pengaturan', key, { nilai: nilai }); else DB.insert('Pengaturan', [{ id: key, nilai: nilai, keterangan: 'Hak akses peran ' + LABEL_PERAN[sid] }]);
        ringkas[sid] = bersih;
      });
      audit_(ctx, 'akses.simpan', 'Pengaturan', '', null, ringkas);
      return { ok: true };
    } }
  };
}

/* ===== backend/04_Kode.gs ===== */
/**
 * ============================================================
 *  PINTU MASUK REST API (gas-pro-api + gas-scale-turbo2)
 *  Kontrak: POST text/plain { action, token, payload }
 *        → { ok, data, error:{code,message,fields}, ms, v, cached?, tokenBaru?, nq?, sesudah? }
 *  Deploy: Web app · Execute as: Me · Who has access: Anyone
 * ============================================================
 */
var _REG = null;
function registry_() {
  if (_REG) return _REG;
  _REG = {};
  [aksiAuth_(), aksiAkses_(), aksiAbsensi_(), aksiWajah_(), aksiPengajuan_(), aksiAdmin_(), aksiLaporan_(),
    aksiScan_(), aksiNotifikasi_(), aksiMigrasi_(), aksiOperasional_(), aksiNotifHp_(), aksiDokumen_(), aksiPeringatan_(), aksiPinjaman_(), aksiIstirahat_(), aksiLapor_()].forEach(function (m) { Object.keys(m).forEach(function (k) { _REG[k] = m[k]; }); });
  return _REG;
}
function aksi_(nama) { return registry_()[nama]; }

/* Aksi baca berat yang hasilnya di-cache per pengguna 5 menit (L2) */
var CACHE_AKSI = {
  'auth.boot': 1, 'beranda.data': 1, 'absen.riwayat': 1, 'jadwal.saya': 1, 'pengajuan.saya': 1, 'profil.data': 1, 'badge.data': 1, 'pengumuman.saya': 1,
  'dash.data': 1, 'monitor.list': 1, 'monitor.detail': 1, 'curiga.list': 1, 'persetujuan.list': 1, 'karyawan.list': 1, 'org.list': 1,
  'jadwal.list': 1, 'jadwal.riwayat': 1, 'cuti.saldo': 1, 'cuti.kalender': 1, 'perangkat.list': 1, 'laporan.data': 1, 'scan.report': 1, 'scan.index': 1, 'ref.data': 1, 'akses.get': 1,
  'set.get': 1, 'notif.get': 1, 'kunjungan.saya': 1, 'kunjungan.list': 1, 'klaim.saya': 1, 'klaim.list': 1, 'gaji.list': 1, 'gaji.detail': 1, 'gaji.rekap': 1, 'slip.saya': 1, 'dokumen.saya': 1, 'dokumen.list': 1, 'dokumen.orang': 1, 'kontak.orang': 1, 'kontak.list': 1, 'sp.saya': 1, 'sp.list': 1, 'pinjaman.saya': 1, 'pinjaman.list': 1
};     // dokumen.berkas dan semua lapor.* sengaja tidak ada di sini: isi KTP, NIK, dan nomor BPJS tidak boleh tersimpan di cache

function doGet(e) {
  var p = (e && e.parameter) || {};
  if (p.w) return json_({ ok: true, data: hangatkan_(String(p.w)) });       // ping hangatkan dari frontend
  return json_({ ok: true, data: { app: APP_NAMA, versi: APP_VERSION, waktu: Date.now() } });
}

function doPost(e) {
  var t0 = Date.now(), req;
  try { req = JSON.parse(e.postData.contents); }
  catch (x) { return json_({ ok: false, error: { code: 'VALIDATION', message: 'Format permintaan tidak valid.' } }); }
  var res;
  try {
    pastikanSkema_();
    if (req.action === 'batch') {
      var calls = (req.payload && req.payload.calls) || [];
      res = { ok: true, data: calls.slice(0, 10).map(function (c) {
        var a = aksi_(c.action);
        if (!a || a.tulis) return { ok: false, error: { code: 'VALIDATION', message: 'Batch hanya untuk aksi baca.' } };
        return jalankan_({ action: c.action, token: req.token, payload: c.payload || {} });
      }) };
    } else {
      var sesudah = req.payload && req.payload._sesudah;
      if (sesudah) delete req.payload._sesudah;
      res = jalankan_(req);
      if (res.ok && sesudah) res.sesudah = bacaSesudah_(sesudah, res, req.token);
    }
  } catch (err) {
    if (err && err.code) return json_({ ok: false, error: { code: err.code, message: err.message } });
    console.error('doPost: ' + (err && err.stack || err));
    res = { ok: false, error: { code: 'SERVER', message: 'Terjadi kesalahan server. Coba lagi.' } };
  }
  res.ms = Date.now() - t0; res.v = APP_VERSION; res.st = Date.now();
  if (_NQ > 0) res.nq = _NQ;
  if (res.ms > 5000) console.warn('LAMBAT ' + req.action + ' ' + res.ms + ' ms');
  return json_(res);
}

function uidCache_(me) { return me.id + '_' + hashPendek_(JSON.stringify(aksesSaya_(me))); }
function kunciCache_(uid, aksi, p) { return 'r_' + versi_('data') + '_' + uid + '_' + aksi + '_' + hashPendek_(JSON.stringify(p)); }
function jalankan_(req) {
  var a = aksi_(req.action), p = req.payload || {}, kunci = null, sesi = {};
  if (a && !a.tulis && CACHE_AKSI[req.action] && !p._fresh) {
    var uid = 'publik';
    if (!a.publik) { var me = sesiDari_(req.token, sesi); if (!me) return handle_(req); uid = uidCache_(me); }
    kunci = kunciCache_(uid, req.action, p);
    var hit = CacheX.get(kunci);
    if (hit) { hit.cached = true; if (sesi.tokenBaru) hit.tokenBaru = sesi.tokenBaru; return hit; }
  }
  delete p._fresh;
  // Idempotensi tulis: reqId yang sama → hasil lama (aman diulang saat jaringan HP putus)
  var idemKey = a && a.tulis && p._reqId ? 'idem_' + hashPendek_(String(p._reqId) + '|' + req.action) : null;
  if (idemKey) { var lama = CacheX.get(idemKey); if (lama) { lama.ulang = true; return lama; } }
  delete p._reqId; req.idem = idemKey;
  var res = handle_(req);
  if (kunci && res.ok) { var s = {}; Object.keys(res).forEach(function (k) { if (k !== 'tokenBaru') s[k] = res[k]; }); CacheX.put(kunci, s, 300); }
  if (idemKey && res.ok && !res.ulang) CacheX.put(idemKey, res, 21600);
  if (Object.keys(_PEND).length || Object.keys(_APP).length || Object.keys(_PROP_UBAH).length) kunciDanFlush_();
  return res;
}

function handle_(req) {
  var A = aksi_(req.action);
  if (!A) return { ok: false, error: { code: 'VALIDATION', message: 'Aksi tidak dikenal: ' + req.action } };
  var ctx = { action: req.action, p: req.payload || {}, me: null, sesi: {} };
  try {
    if (!A.publik) {
      var me = sesiDari_(req.token, ctx.sesi);
      if (!me) return { ok: false, error: { code: 'AUTH_REQUIRED', message: 'Sesi berakhir. Silakan masuk kembali.' } };
      me.akses = aksesSaya_(me);
      ctx.me = me;
      if (me.wajib_ganti_sandi && !A.saatGantiSandi) return { ok: false, error: { code: 'GANTI_SANDI', message: 'Silakan ganti kata sandi awal terlebih dahulu.' } };
      var g = gerbangAkses_(req.action, me);
      if (g === false) return { ok: false, error: { code: 'FORBIDDEN', message: pesanTolakAkses_(req.action), reason: 'AKSES_PERAN' } };
      if (g !== true && A.roles && A.roles.indexOf(me.role) === -1 && !(A.flag && punyaPenanda_(me, A.flag)))
        return { ok: false, error: { code: 'FORBIDDEN', message: 'Anda tidak memiliki izin untuk aksi ini.' } };
    }
    var ulang = null, data = A.tulis && !A.lockSendiri ? kunci_(function () {
      // permintaan yang sama bisa masih berjalan saat dikirim ulang: sesudah mendapat kunci, lihat dulu apakah hasilnya sudah ada
      if (req.idem && (ulang = CacheX.get(req.idem))) return null;
      var d = A.fn(ctx, ctx.p); if (req.idem) { flush_(); CacheX.put(req.idem, { ok: true, data: d }, 21600); } return d;
    }) : A.fn(ctx, ctx.p);
    var res = ulang ? { ok: true, data: ulang.data, ulang: true } : { ok: true, data: data };
    if (ctx.sesi.tokenBaru) res.tokenBaru = ctx.sesi.tokenBaru;
    return res;
  } catch (e) {
    if (e && e.code) return { ok: false, error: { code: e.code, message: e.message, fields: e.fields || null } };
    console.error(req.action + ': ' + (e && e.stack || e));
    return { ok: false, error: { code: 'SERVER', message: 'Terjadi kesalahan di server. Coba lagi. Bila berulang, hubungi HRD atau admin aplikasi.' } };   // rinciannya hanya di log Apps Script
  }
}

/* _sesudah: tulis + baca dalam satu eksekusi (login → dashboard 1 panggilan) */
function bacaSesudah_(daftar, res, tokenAwal) {
  var token = res.tokenBaru || (res.data && res.data.token) || tokenAwal;
  return (daftar || []).slice(0, 6).map(function (c) {
    var a = aksi_(c[0]);
    if (!a || a.tulis) return { ok: false, error: { code: 'VALIDATION', message: '_sesudah hanya untuk aksi baca.' } };
    return jalankan_({ action: c[0], token: token, payload: c[1] || {} });
  });
}

/* Hangatkan cache L1 tab yang dipakai boot & dashboard */
function hangatkan_(lingkup) {
  var c = CacheService.getScriptCache(), flag = 'warm_' + lingkup;
  if (lingkup === 'tick') { var jam = +fmt_(new Date(), ZONA_DEFAULT, 'HH'); if (jam < 5 || jam > 20) return 'istirahat'; }   // hemat jatah waktu pemicu harian (akun gratis: 90 menit)
  if (c.get(flag)) return 'lewati'; c.put(flag, '1', lingkup === 'tick' ? 50 : 60);
  if (!prop_('SPREADSHEET_ID')) return 'belum-setup';
  try { pastikanSkema_(); } catch (e) { return 'sibuk'; }
  ['Karyawan', 'Pengaturan', 'Cabang', 'Departemen', 'Jadwal', 'Riwayat_Jadwal', 'Versi_Shift', 'Hari_Libur', 'Saldo_Cuti', 'Perangkat', 'Pengajuan', 'Klaim', 'LanggananHP', 'BlastWA', 'Baca_Pengumuman', 'Dokumen_Karyawan', 'Kontak_Darurat', 'Surat_Peringatan', 'Pinjaman', 'Bayar_Pinjaman', tabAbsensi_(tanggal_()), tabIstirahat_(tanggal_())].forEach(function (t) { muatTabel_(t); });
  return 'ok';
}

/* ===== backend/05_Auth.gs ===== */
/**
 * ============================================================
 *  AUTENTIKASI & BOOT
 *  - auth.login (publik) → token + (opsional) _sesudah boot & halaman awal
 *  - auth.boot  → semua kebutuhan kerangka aplikasi dalam 1 panggilan
 *  - auth.lupa  (publik) → kode 6 angka ke WhatsApp/email, auth.pulihkan (publik) → sandi baru + token
 * ============================================================
 */
function cariAkun_(id) {
  id = String(id || '').trim().toLowerCase(); if (!id) return null;
  return DB.find('Karyawan', function (k) { return String(k.nik).toLowerCase() === id || (k.email && String(k.email).toLowerCase() === id); });
}
function pengaturanPublik_() { var o = {}; SETTING_PUBLIK.forEach(function (k) { o[k] = setting_(k); }); return o; }

function badge_(me) {
  var b = { persetujuan: 0, kecurigaan: 0, perangkat: 0, klaim: 0, gaji: 0, tukar: ajakanTukar_(DB.get('Karyawan', me.id)).length, kabar: kabarBaru_(DB.get('Karyawan', me.id)).map(function (x) { return x.b.id; }) };
  if (modulAktif_('DOKUMEN')) b.dokumen_ulang = DB.all('Dokumen_Karyawan').filter(function (d) { return d.status === 'ulang' && d.id_karyawan === me.id; }).length;
  if (modulAktif_('PERINGATAN')) { b.surat = suratBelum_(me.id).length; b.surat_ada = suratSaya_(me.id).length; }
  lencanaPinjaman_(me, b);
  if (PERAN_ADMIN.indexOf(me.role) === -1) return b;
  var lingkup = cakupan_(me); lencanaPinjaman_(me, b, lingkup);
  if (modulAktif_('PERINGATAN') && levelFitur_(me, 'peringatan') === 'crud') { var lingkupSp = cakupanSp_(me); b.usulan_sp = DB.all('Surat_Peringatan').filter(function (x) { return x.status === 'usulan' && lingkupSp(DB.get('Karyawan', x.id_karyawan)); }).length; }
  if (modulAktif_('DOKUMEN') && levelFitur_(me, 'dokumen') === 'crud') b.dokumen = DB.all('Dokumen_Karyawan').filter(function (d) { return d.status === 'menunggu' && lingkup(DB.get('Karyawan', d.id_karyawan)) && DB.get('Karyawan', d.id_karyawan).status === 'aktif'; }).length;
  if (levelFitur_(me, 'persetujuan') !== 'tidak') b.persetujuan = DB.all('Pengajuan').filter(function (p) { return p.status === 'menunggu' && bolehPutus_(me, p, lingkup); }).length;
  if (modulAktif_('KLAIM') && levelFitur_(me, 'klaim') === 'crud') b.klaim = DB.all('Klaim').filter(function (x) { return x.status === 'menunggu' && bolehPutus_(me, x, lingkup); }).length;
  if (modulAktif_('GAJI') && ROLE_GAJI.indexOf(me.role) > -1 && levelFitur_(me, 'penggajian') === 'crud') {           // jumlah periode yang menunggu Owner, atau dikembalikan ke HRD
    var pg = {}, putus = pemutusGaji_(me); DB.all('Slip_Gaji').forEach(function (s) { if (putus ? s.status === 'diajukan' : s.status === 'draf' && s.catatan_owner) pg[s.periode] = 1; }); pg = Object.keys(pg).sort(); b.gaji = pg.length; if (pg.length) b.gaji_periode = pg[0];
  }
  if (levelFitur_(me, 'kecurigaan') !== 'tidak') b.kecurigaan = DB.all('Log_Kecurigaan').filter(function (l) { return l.status_tindak_lanjut === 'baru' && lingkup(DB.get('Karyawan', l.id_karyawan)); }).length;
  if (levelFitur_(me, 'perangkat') !== 'tidak') b.perangkat = DB.all('Perangkat').filter(function (d) { return d.status === 'menunggu' && lingkup(DB.get('Karyawan', d.id_karyawan)); }).length;
  return b;
}

/* ---------- Lupa sandi ----------
 * Kode 6 angka dikirim ke WhatsApp dan email yang tercatat di data karyawan. Kode tidak pernah disimpan utuh: hanya sidik HMAC-nya, di cache,
 * selama LUPA_MENIT. Tidak masuk spreadsheet, antrean notifikasi, atau audit log.
 * Jawaban untuk akun yang ada, tidak ada, nonaktif, atau tanpa nomor sengaja sama, supaya halaman ini tidak bisa dipakai menebak siapa yang terdaftar. */
var LUPA_MENIT = 10, LUPA_COBA = 5, LUPA_JEDA = 60, LUPA_PER_JAM = 3, LUPA_PER_AKUN = 5, LUPA_PER_HARI = 60;   // batas harian menjaga kuota email dan WhatsApp
/** kanal yang bisa dipakai mengirim kode. Email boleh dipakai walau notifikasi email dimatikan, karena hanya dikirim bila diminta */
function kanalLupa_() {
  if (!settingYa_('LUPA_SANDI')) return [];
  var out = waAktif_() ? ['WA'] : []; try { if (MailApp.getRemainingDailyQuota() > 0) out.push('EMAIL'); } catch (e) { } return out;
}
function sidikKode_(kunci, kode) { return hmac_('lupa|' + kunci + '|' + kode); }
function sandiKuat_(s) { return s.length >= 8 && /\d/.test(s) && /[A-Za-z]/.test(s); }
function kodeAngka_(n) { return acak_(n, '0123456789'); }
function gagalKode_(pesan) { return galat_('KODE_SALAH', pesan, { kode: pesan }); }

function aksiAuth_() {
  return {
    'auth.lupaInfo': { publik: true, fn: function () { return { kanal: kanalLupa_(), menit: LUPA_MENIT }; } },

    'auth.lupa': { publik: true, tulis: true, lockSendiri: true, fn: function (ctx, p) {
      var id = teks_(p.id, 120), kanal = kanalLupa_(), c = CacheService.getScriptCache(), now = Date.now();
      wajib_(id, 'Isi NIK atau email Anda.', { id: 'Wajib diisi.' });
      if (!kanal.length) throw galat_('LUPA_MATI', 'Sandi belum bisa diatur ulang lewat aplikasi. Hubungi HRD untuk reset.');
      var kunci = hashPendek_(id.toLowerCase()), kode = kodeAngka_(6);
      var r = kunci_(function () {
        var minta = parseJson_(c.get('lm_' + kunci), []).filter(function (t) { return now - t < 3600e3; }), sisa = minta.length ? LUPA_JEDA - Math.floor((now - minta[minta.length - 1]) / 1000) : 0;
        if (sisa > 0) throw galat_('JEDA', 'Tunggu ' + sisa + ' detik sebelum meminta kode baru.');
        if (minta.length >= LUPA_PER_JAM) throw galat_('TERLALU_CEPAT', 'Kode sudah diminta ' + LUPA_PER_JAM + ' kali. Coba lagi dalam ' + Math.ceil((3600e3 - (now - minta[0])) / 60000) + ' menit, atau hubungi HRD.');
        var hari = tanggal_(), catat = prop_('LUPA_HARI').split('|'), n = catat[0] === hari ? num_(catat[1]) : 0;
        if (n >= LUPA_PER_HARI) throw galat_('LUPA_MATI', 'Permintaan kode hari ini sudah mencapai batas. Hubungi HRD untuk reset sandi.');
        minta.push(now); c.put('lm_' + kunci, JSON.stringify(minta), 3600);
        var k = cariAkun_(id), per = k ? num_(c.get('la_' + k.id)) : 0, boleh = !!k && !k.deleted_at && k.status === 'aktif' && !lewatiNotif_(k) && per < LUPA_PER_AKUN;   // NIK dan email orang yang sama dihitung bersama
        var o = { k: k && k.status === 'aktif' && !lewatiNotif_(k) ? k : null, penuh: per >= LUPA_PER_AKUN, wa: boleh && kanal.indexOf('WA') > -1 && hpValid_(k.no_hp) ? hp62_(k.no_hp) : '', email: boleh && kanal.indexOf('EMAIL') > -1 && emailValid_(k.email) ? String(k.email).trim() : '' };
        var kirim = !!(o.wa || o.email);
        // akun yang tidak dikirimi tetap punya catatan, supaya jawaban saat kode dimasukkan juga sama
        c.put('ls_' + kunci, JSON.stringify({ u: kirim ? k.id : '', v: kirim ? num_(k.sesi_ver, 0) : 0, s: sidikKode_(kunci, kode), n: 0, x: now + LUPA_MENIT * 60000 }), LUPA_MENIT * 60);
        if (kirim) { c.put('la_' + k.id, String(per + 1), 3600); setProp_('LUPA_HARI', hari + '|' + (n + 1)); }
        return o;
      });
      var pt = setting_('NAMA_PERUSAHAAN'), hasil = {};
      var pesan = '*' + kode + '* adalah kode Anda untuk membuat kata sandi baru di Smart Attendance.\nBerlaku ' + LUPA_MENIT + ' menit. Jangan berikan kode ini kepada siapa pun, termasuk HRD.\nBila Anda tidak memintanya, abaikan pesan ini. Sandi Anda tidak berubah.\n\n' + pt;
      var kirimkan = function (x) { return x.ok ? 'terkirim' : 'gagal: ' + x.respon; };
      if (r.wa) hasil.whatsapp = kirimkan(fonnte_('send', { target: r.wa, message: pesan, countryCode: '62' }));
      if (r.email) hasil.email = kirimkan(kirimEmail_({ tujuan: r.email, subjek: 'Kode membuat kata sandi baru', pesan: pesan }));
      if (!r.wa && !r.email) Utilities.sleep(700 + Math.floor(Math.random() * 1100));                   // lama jawaban tidak membedakan akun yang ada dan tidak
      if (r.k) kunci_(function () { audit_(ctx, 'auth.lupa', 'Karyawan', r.k.id, null, Object.assign({ nama: r.k.nama }, r.wa || r.email ? hasil : { tidak_dikirim: r.penuh ? 'terlalu sering diminta' : 'nomor HP atau email belum terisi' })); });
      return { kanal: kanal, menit: LUPA_MENIT, jeda: LUPA_JEDA };
    } },

    'auth.pulihkan': { publik: true, tulis: true, fn: function (ctx, p) {
      var id = teks_(p.id, 120), kode = String(p.kode || '').replace(/\D/g, ''), baru = String(p.baru || ''), f = {}, c = CacheService.getScriptCache();
      wajib_(id, 'Isi NIK atau email Anda.', { id: 'Wajib diisi.' });
      if (kode.length !== 6) f.kode = 'Kode terdiri dari 6 angka.';
      if (!sandiKuat_(baru)) f.baru = 'Minimal 8 karakter, huruf dan angka.';
      if (Object.keys(f).length) throw galat_('VALIDATION', f.kode || 'Sandi baru minimal 8 karakter dan memuat huruf serta angka.', f);   // diperiksa dulu, supaya sandi yang terlalu pendek tidak menghabiskan percobaan
      var kunci = hashPendek_(id.toLowerCase()), now = Date.now(), r = parseJson_(c.get('ls_' + kunci), null);
      if (!r || r.x <= now) throw gagalKode_('Kode sudah tidak berlaku. Minta kode baru.');
      var k = r.u ? DB.get('Karyawan', r.u) : null, cocok = samaAman_(r.s, sidikKode_(kunci, kode));
      if (!cocok || !k || k.deleted_at || k.status !== 'aktif') {
        r.n++; if (r.n >= LUPA_COBA) { c.remove('ls_' + kunci); throw gagalKode_('Kode salah ' + LUPA_COBA + ' kali. Minta kode baru.'); }
        c.put('ls_' + kunci, JSON.stringify(r), Math.max(1, Math.ceil((r.x - now) / 1000)));
        throw gagalKode_('Kode salah. Sisa percobaan: ' + (LUPA_COBA - r.n) + '.');
      }
      c.remove('ls_' + kunci);
      if (num_(k.sesi_ver, 0) !== num_(r.v, 0)) throw gagalKode_('Kode sudah tidak berlaku. Minta kode baru.');                  // sandi sudah diganti lewat jalan lain sesudah kode ini dibuat
      var salt = uuid_(), ver = num_(k.sesi_ver, 0) + 1;
      DB.update('Karyawan', k.id, { password_hash: hashPass_(baru, salt), salt: salt, wajib_ganti_sandi: 0, sesi_ver: ver });      // perangkat lain keluar; HP yang terdaftar untuk absen tidak berubah
      [id, k.nik, k.email].forEach(function (x) { if (x) resetGagalLogin_(hashPendek_(String(x).toLowerCase())); });
      ctx.me = meDari_(k); audit_(ctx, 'auth.pulihkan', 'Karyawan', k.id);
      k.sesi_ver = ver;
      return { token: buatSesi_(k), me: { id: k.id, nama: k.nama, role: k.role, wajib_ganti_sandi: false } };
    } },

    'auth.login': { publik: true, fn: function (ctx, p) {
      var idLogin = teks_(p.id, 120), sandi = String(p.sandi || '');
      wajib_(idLogin && sandi, 'Email/NIK dan kata sandi wajib diisi.');
      var kunciRL = hashPendek_(idLogin.toLowerCase());
      cekKunciLogin_(kunciRL);
      var k = cariAkun_(idLogin);
      if (!k || k.deleted_at || !k.password_hash || !samaAman_(hashPass_(sandi, k.salt), k.password_hash)) {
        var sisa = catatGagalLogin_(kunciRL);
        throw galat_('LOGIN_GAGAL', sisa > 0 ? 'Email/NIK atau kata sandi salah. Sisa percobaan: ' + sisa + '.' : 'Terlalu banyak percobaan gagal. Akun dikunci 15 menit.');
      }
      if (k.status !== 'aktif') throw galat_('LOGIN_GAGAL', 'Akun Anda tidak aktif. Hubungi HRD.');
      resetGagalLogin_(kunciRL);
      ctx.me = meDari_(k);
      audit_(ctx, 'auth.login', 'Karyawan', k.id, null, { ua: teks_(p._ua, 120) });
      return { token: buatSesi_(k), me: { id: k.id, nama: k.nama, role: k.role, wajib_ganti_sandi: num_(k.wajib_ganti_sandi, 0) === 1 } };
    } },

    'auth.boot': { saatGantiSandi: true, fn: function (ctx) {
      var me = ctx.me, k = DB.get('Karyawan', me.id);
      var dept = DB.get('Departemen', k.id_departemen), cab = DB.get('Cabang', k.id_cabang);
      return {
        me: {
          id: me.id, nik: me.nik, nama: me.nama, email: me.email, role: me.role, labelPeran: LABEL_PERAN[me.role], jabatan: me.jabatan,
          departemen: dept ? dept.nama : '', cabang: cab ? cab.nama : '', penanda: me.penanda, wajib_ganti_sandi: me.wajib_ganti_sandi,
          akses: me.akses, aksesMenu: aksesMenu_(me), admin: PERAN_ADMIN.indexOf(me.role) > -1
        },
        menu: menuBoleh_(me),
        setting: pengaturanPublik_(),
        badge: badge_(me), hp: bootHp_(k),
        server: { waktu: Date.now(), zona: cab && cab.zona_waktu || ZONA_DEFAULT, versi: APP_VERSION }
      };
    } },

    'badge.data': { fn: function (ctx) { return badge_(ctx.me); } },

    'auth.gantiSandi': { tulis: true, saatGantiSandi: true, fn: function (ctx, p) {
      var k = DB.get('Karyawan', ctx.me.id), baru = String(p.baru || '');
      wajib_(samaAman_(hashPass_(String(p.lama || ''), k.salt), k.password_hash), 'Kata sandi lama salah.', { lama: 'Kata sandi lama salah.' });
      wajib_(sandiKuat_(baru), 'Sandi baru minimal 8 karakter dan memuat huruf serta angka.', { baru: 'Minimal 8 karakter, huruf dan angka.' });
      wajib_(baru !== String(p.lama), 'Sandi baru harus berbeda dari sandi lama.', { baru: 'Harus berbeda dari sandi lama.' });
      var salt = uuid_(), ver = num_(k.sesi_ver, 0) + 1;
      DB.update('Karyawan', k.id, { password_hash: hashPass_(baru, salt), salt: salt, wajib_ganti_sandi: 0, sesi_ver: ver });
      audit_(ctx, 'auth.gantiSandi', 'Karyawan', k.id);
      k.sesi_ver = ver;
      return { token: buatSesi_(k) };                     // sesi lain di perangkat lain berakhir
    } },

    'auth.keluarSemua': { tulis: true, fn: function (ctx) {
      var k = DB.get('Karyawan', ctx.me.id), ver = num_(k.sesi_ver, 0) + 1;
      DB.update('Karyawan', k.id, { sesi_ver: ver });
      audit_(ctx, 'auth.keluarSemua', 'Karyawan', k.id);
      return { ok: true };
    } }
  };
}

/* ===== backend/06_Absensi.gs ===== */
/**
 * ============================================================
 *  ABSENSI KARYAWAN
 *  Semua keputusan akhir di server: sesi, perangkat, jam server,
 *  radius (Haversine + akurasi), kecocokan wajah, liveness, duplikat,
 *  skor risiko. Foto bukti → Google Drive (folder privat).
 * ============================================================
 */

/* ---------- Referensi karyawan ---------- */
function cabangKaryawan_(k) { return DB.get('Cabang', k.id_cabang); }
function zonaKaryawan_(k) { var c = cabangKaryawan_(k); return (c && c.zona_waktu) || ZONA_DEFAULT; }
/* ---------- Jadwal berlaku per tanggal ----------
 * Karyawan.id_jadwal hanya menyimpan jadwal yang berlaku SEKARANG. Untuk tanggal lain dipakai Riwayat_Jadwal,
 * sehingga memindahkan karyawan ke shift lain tidak mengubah penilaian hari-hari yang sudah lewat.
 * Mengubah isi shift (jam, hari kerja, toleransi) juga menyimpan versi lamanya di Versi_Shift.
 */
var _RJ = null, _VS = null;
function indeksRiwayatJadwal_() {
  var d = muatTabel_('Riwayat_Jadwal');
  if (_RJ && _RJ.d === d && _RJ.n === d.rows.length) return _RJ.m;
  var m = {};
  DB.all('Riwayat_Jadwal').forEach(function (r) { (m[r.id_karyawan] = m[r.id_karyawan] || []).push(r); });
  Object.keys(m).forEach(function (id) { m[id].sort(function (a, b) { return String(a.mulai) < String(b.mulai) ? -1 : String(a.mulai) > String(b.mulai) ? 1 : (String(a.created_at) < String(b.created_at) ? -1 : 1); }); });
  _RJ = { d: d, n: d.rows.length, m: m }; return m;
}
function indeksVersiShift_() {
  var d = muatTabel_('Versi_Shift');
  if (_VS && _VS.d === d && _VS.n === d.rows.length) return _VS.m;
  var m = {};
  DB.all('Versi_Shift').forEach(function (r) { (m[r.id_jadwal] = m[r.id_jadwal] || []).push(r); });
  Object.keys(m).forEach(function (id) { m[id].sort(function (a, b) { return String(a.sampai) < String(b.sampai) ? -1 : 1; }); });
  _VS = { d: d, n: d.rows.length, m: m }; return m;
}
/** entri penempatan jadwal yang berlaku pada tanggal: { id_jadwal, rotasi:[...], mulai } */
function penempatanJadwal_(k, tgl) {
  var daftar = indeksRiwayatJadwal_()[k.id], e = null;
  if (daftar) daftar.forEach(function (r) { if (String(r.mulai || '') <= tgl) e = r; });
  if (!e) return { id_jadwal: k.id_jadwal || '', rotasi: [], mulai: '' };
  var rot = String(e.rotasi || '').split(',').filter(String);
  if (!rot.length) return { id: e.id, id_jadwal: e.id_jadwal || '', rotasi: [], mulai: e.mulai };
  var minggu = Math.floor(selisihHari_(seninDari_(e.mulai), seninDari_(tgl)) / 7);
  return { id: e.id, id_jadwal: rot[((minggu % rot.length) + rot.length) % rot.length], rotasi: rot, mulai: e.mulai };
}
/* ---------- Tukar shift yang sudah disetujui ----------
 * Penempatan jadwal (tab Karyawan dan Riwayat_Jadwal) tidak diubah. Penggantinya hanya berlaku di tanggal yang ditukar, dibaca dari tab Pengajuan. Aturannya ada di 08_Pengajuan. */
var _TK = null;
/** 'id karyawan|tanggal' → { j: id jadwal pengganti, r: id rekan } */
function indeksTukar_() {
  var d = muatTabel_('Pengajuan');
  if (_TK && _TK.d === d && _TK.n === d.rows.length) return _TK.m;
  var m = {};
  DB.all('Pengajuan').forEach(function (p) {
    if (p.jenis !== 'tukar' || p.status !== 'disetujui') return;
    (parseJson_(p.tukar, []) || []).forEach(function (h) { if (h[3]) return; m[p.id_karyawan + '|' + h[0]] = { j: h[2], r: p.id_rekan }; m[p.id_rekan + '|' + h[0]] = { j: h[1], r: p.id_karyawan }; });
  });
  _TK = { d: d, n: d.rows.length, m: m }; return m;
}
/** jadwal menurut penempatannya, tanpa memperhitungkan tukar shift */
function jadwalDasar_(k, tgl) { return jadwalId_(penempatanJadwal_(k, tgl).id_jadwal, tgl); }
/** jadwal yang benar-benar dijalani pada tanggal itu */
function jadwalKaryawan_(k, tgl) {
  tgl = tgl || tanggal_(zonaKaryawan_(k));
  var x = indeksTukar_()[k.id + '|' + tgl]; return (x && jadwalId_(x.j, tgl)) || jadwalDasar_(k, tgl);
}
/** isi satu shift seperti yang berlaku pada tanggal itu */
function jadwalId_(id, tgl) {
  var j = id ? DB.get('Jadwal', id) : null; if (!j) return null;
  var versi = (indeksVersiShift_()[id] || []).filter(function (v) { return String(v.sampai) >= tgl; })[0];
  return versi ? Object.assign({}, j, { nama_shift: versi.nama_shift || j.nama_shift, jam_masuk: versi.jam_masuk, jam_pulang: versi.jam_pulang, toleransi_menit: versi.toleransi_menit, hari_kerja: versi.hari_kerja, istirahat_menit: versi.istirahat_menit }) : j;
}
/** tetapkan jadwal baru mulai tanggal tertentu tanpa mengubah hari sebelumnya. o = { id_jadwal } atau { rotasi:[id,...] } */
function tetapkanJadwal_(k, o, mulai, oleh, catatan) {
  var rot = (o.rotasi || []).filter(String), hariIni = tanggal_(zonaKaryawan_(k));
  if (rot.length === 1) { o = { id_jadwal: rot[0] }; rot = []; }
  var ada = DB.all('Riwayat_Jadwal').filter(function (r) { return r.id_karyawan === k.id; });
  if (!ada.length) DB.insert('Riwayat_Jadwal', [{ id_karyawan: k.id, mulai: '', id_jadwal: k.id_jadwal || '', rotasi: '', catatan: 'Jadwal awal', oleh: '' }]);
  ada.forEach(function (r) { if (r.mulai === mulai) DB.hapus('Riwayat_Jadwal', r.id); });
  DB.insert('Riwayat_Jadwal', [{ id_karyawan: k.id, mulai: mulai, id_jadwal: rot.length ? '' : (o.id_jadwal || ''), rotasi: rot.join(','), catatan: catatan || '', oleh: oleh || '' }]);
  _RJ = null;
  selaraskanJadwal_(k, hariIni);
}
/** samakan kolom Karyawan.id_jadwal dengan jadwal yang berlaku hari ini (dipakai daftar & ekspor) */
function selaraskanJadwal_(k, tgl) {
  var kini = penempatanJadwal_(k, tgl || tanggal_(zonaKaryawan_(k))).id_jadwal;
  if (String(k.id_jadwal || '') !== String(kini || '')) { DB.update('Karyawan', k.id, { id_jadwal: kini || '' }); return true; }
  return false;
}

/* ---------- Hari libur ----------
 * jenis 'cuti_bersama': kantor libur, tetapi bukan libur resmi. Tidak memotong cuti tahunan (UU 27/2026 Pasal 118 ayat (6))
 * dan karyawan yang tetap masuk dihitung bekerja seperti biasa. */
function setLibur_() { var s = {}; DB.all('Hari_Libur').forEach(function (l) { s[String(l.tanggal).slice(0, 10)] = l.keterangan || 'Libur'; }); return s; }
function liburResmi_(tgl) { return !!DB.find('Hari_Libur', function (l) { return String(l.tanggal).slice(0, 10) === tgl && l.jenis !== 'cuti_bersama'; }); }
function hariKerja_(j) { return String(j && j.hari_kerja || '1,2,3,4,5').split(',').map(function (x) { return +x; }); }

/** info jadwal pada tanggal: kerja?, jam, epoch masuk/pulang */
function jadwalPada_(k, tgl, libur) {
  var j = jadwalKaryawan_(k, tgl), tz = zonaKaryawan_(k), tk = indeksTukar_()[k.id + '|' + tgl];
  if (!j) return { ada: false, kerja: true, nama: 'Fleksibel', tgl: tgl };
  var mM = jamMenit_(j.jam_masuk), mP = jamMenit_(j.jam_pulang), lintas = mP !== null && mM !== null && mP <= mM;
  var kerja = hariKerja_(j).indexOf(hariIso_(tgl)) > -1 && !(libur && libur[tgl]);
  var tMasuk = epochDari_(tgl, menitKeJam_(mM), tz), tPulang = epochDari_(lintas ? tambahHari_(tgl, 1) : tgl, menitKeJam_(mP), tz);
  return { ada: true, kerja: kerja, libur: libur && libur[tgl] || '', nama: j.nama_shift, jam_masuk: menitKeJam_(mM), jam_pulang: menitKeJam_(mP),
    toleransi: num_(j.toleransi_menit, 0), lintas: lintas, tMasuk: tMasuk, tPulang: tPulang, tgl: tgl, hariKerja: hariKerja_(j), istirahat: j.istirahat_menit, tukar: tk ? tk.r : '' };   // tukar = id rekan bila shift hari ini hasil bertukar
}
/** tanggal shift yang berlaku sekarang (shift lintas tengah malam ikut tanggal mulai) */
function tanggalShift_(k, now) {
  var tz = zonaKaryawan_(k), hari = tanggal_(tz, new Date(now)), kemarin = tambahHari_(hari, -1), jk = jadwalKaryawan_(k, kemarin);
  if (jk) {
    var mM = jamMenit_(jk.jam_masuk), mP = jamMenit_(jk.jam_pulang), nowM = jamMenit_(fmt_(new Date(now), tz, 'HH:mm'));
    if (mP <= mM && nowM <= mP + 240) {                      // shift kemarin melewati tengah malam dan baru saja selesai
      var jh = jadwalKaryawan_(k, hari), bukaHariIni = jh && hariKerja_(jh).indexOf(hariIso_(hari)) > -1 ? jamMenit_(jh.jam_masuk) - settingAngka_('BUKA_SEBELUM_MENIT') : 1440;
      if (nowM < bukaHariIni) return kemarin;
    }
  }
  return hari;
}
function sah_(r) { return r.status !== 'ditolak' && r.status !== 'diganti'; }   // 'diganti' = rekaman lama yang sudah digantikan koreksi HRD

/* ---------- Data absensi (partisi bulanan) ---------- */
function absensiRentang_(dari, sampai, saring) {
  var out = [];
  daftarBulan_(dari, sampai).forEach(function (bk) {
    DB.all('Absensi_' + bk).forEach(function (r) { if (r.tanggal >= dari && r.tanggal <= sampai && (!saring || saring(r))) out.push(r); });
  });
  return out;
}
function rekamanHari_(rows) {                              // idk|tgl → {masuk, pulang, ditolak:[]}
  var m = {};
  rows.forEach(function (r) {
    var key = r.id_karyawan + '|' + r.tanggal, o = m[key] = m[key] || { masuk: null, pulang: null, lain: [] };
    if (r.status === 'diganti') return;
    if (r.status === 'ditolak') { o.lain.push(r); return; }
    if (r.jenis === 'masuk' && (!o.masuk || r.ts < o.masuk.ts)) o.masuk = r;
    else if (r.jenis === 'pulang' && (!o.pulang || r.ts > o.pulang.ts)) o.pulang = r;
  });
  return m;
}
/** cuti/izin disetujui: idk → [{mulai, selesai, jenis, kategori}] */
function petaCuti_(dari, sampai) {
  var m = {};
  DB.all('Pengajuan').forEach(function (p) {
    if (p.status !== 'disetujui' || (p.jenis !== 'izin' && p.jenis !== 'cuti')) return;
    if (p.tanggal_selesai < dari || p.tanggal_mulai > sampai) return;
    (m[p.id_karyawan] = m[p.id_karyawan] || []).push({ mulai: p.tanggal_mulai, selesai: p.tanggal_selesai, jenis: p.jenis, kategori: p.kategori });
  });
  return m;
}
function konteksHari_(dari, sampai, saring) {
  var rows = absensiRentang_(dari, sampai, saring);
  return { libur: setLibur_(), cuti: petaCuti_(dari, sampai), jam: petaIzinJam_(dari, sampai), rek: rekamanHari_(rows), rows: rows };
}
/** status satu karyawan pada satu tanggal */
/** hari kerja ini terjadi sebelum aplikasi dipakai karyawan tersebut: tidak absen bukan alpa */
function sebelumDipakai_(k, tgl, j) {
  var mulai = String(setting_('MULAI_PAKAI') || '').slice(0, 10); if (mulai && tgl < mulai) return true;
  var buat = String(k.created_at || ''), hariBuat = buat.slice(0, 10); if (!hariBuat || penandaContoh_(k)) return false;
  return tgl < hariBuat || (tgl === hariBuat && buat.slice(11, 16) > j.jam_masuk);      // akun dibuat setelah jam masuk hari itu
}
function statusHari_(k, tgl, kx, now) {
  now = now || Date.now();
  var r = kx.rek[k.id + '|' + tgl] || { masuk: null, pulang: null, lain: [] };
  var j = jadwalPada_(k, tgl, kx.libur);
  var o = { tgl: tgl, masuk: r.masuk, pulang: r.pulang, ditolak: r.lain.length, jadwal: j };
  if ((k.tanggal_masuk && tgl < String(k.tanggal_masuk).slice(0, 10)) || (k.tanggal_keluar && tgl > String(k.tanggal_keluar).slice(0, 10))) { o.kode = 'nonaktif'; return o; }
  if (kx.jam[k.id + '|' + tgl]) o.kategori = kx.jam[k.id + '|' + tgl];                       // izin per jam: tampil sebagai keterangan, statusnya tetap mengikuti absen
  if (r.masuk) { o.kode = r.masuk.status === 'ditandai' ? 'ditandai' : r.masuk.status === 'terlambat' ? 'terlambat' : 'hadir'; return o; }
  var c = (kx.cuti[k.id] || []).filter(function (x) { return x.mulai <= tgl && x.selesai >= tgl; })[0];
  if (c && j.kerja) { o.kode = c.jenis; o.kategori = c.kategori; return o; }
  if (!j.kerja) { o.kode = 'libur'; o.keterangan = j.libur || 'Hari libur'; return o; }
  if (!j.ada) { o.kode = 'nonaktif'; return o; }                 // fleksibel: tidak ada hari wajib, jadi tidak pernah alpa
  var hariIni = tanggal_(zonaKaryawan_(k), new Date(now));
  if (tgl > hariIni) { o.kode = 'akan'; return o; }
  if (tgl === hariIni && now <= j.tPulang) { o.kode = 'belum'; return o; }
  o.kode = sebelumDipakai_(k, tgl, j) ? 'nonaktif' : 'alpa'; return o;
}
var LABEL_STATUS_HARI = { hadir: 'Hadir', terlambat: 'Terlambat', ditandai: 'Ditandai', izin: 'Izin', cuti: 'Cuti', libur: 'Libur', alpa: 'Alpa', belum: 'Belum absen', akan: '-', nonaktif: '-' };

/* ---------- Foto bukti di Drive ---------- */
function subFolder_(f, nama) { var it = f.getFoldersByName(nama); return it.hasNext() ? it.next() : f.createFolder(nama); }
function folderTanggal_(tgl) {
  var key = 'fold_' + tgl, c = CacheService.getScriptCache(), id = c.get(key);
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) { } }
  var root = DriveApp.getFolderById(prop_('FOLDER_BUKTI'));
  var d = subFolder_(subFolder_(subFolder_(root, tgl.slice(0, 4)), tgl.slice(5, 7)), tgl.slice(8, 10));
  c.put(key, d.getId(), 21600); return d;
}
function simpanGambar_(dataUrl, nama, folder, maksByte) {
  var m = String(dataUrl || '').match(/^data:((image\/(jpeg|png|webp))|application\/pdf);base64,(.+)$/); if (!m) return '';
  var bytes = Utilities.base64Decode(m[4]);
  if (bytes.length > (maksByte || 450000)) throw galat_('VALIDATION', 'Ukuran berkas terlalu besar.');
  return folder.createFile(Utilities.newBlob(bytes, m[1], nama)).getId();
}
function ambilFoto_(id) {
  if (!id) return '';
  var key = 'foto_' + id, hit = CacheX.get(key); if (hit) return hit;
  var b = DriveApp.getFileById(id).getBlob(), url = 'data:' + b.getContentType() + ';base64,' + Utilities.base64Encode(b.getBytes());
  CacheX.put(key, url, 21600); return url;
}

/* ---------- Perangkat ---------- */
function statusPerangkat_(k, dev) {
  wajib_(dev && dev.id && String(dev.id).length >= 16, 'Identitas perangkat tidak terbaca. Muat ulang aplikasi.');
  var dh = sha256Hex_('dev|' + dev.id);
  var milik = DB.all('Perangkat').filter(function (d) { return d.id_karyawan === k.id; });
  var cocok = milik.filter(function (d) { return d.device_hash === dh; })[0];
  if (cocok) return { status: cocok.status, row: cocok, hash: dh };
  var lain = DB.find('Perangkat', function (d) { return d.device_hash === dh && d.id_karyawan !== k.id && d.status === 'aktif'; });
  var adaAktif = milik.some(function (d) { return d.status === 'aktif'; });
  if (!adaAktif && !lain && !settingYa_('PERANGKAT_WAJIB_SETUJU')) return { status: 'baru_otomatis', hash: dh };
  return { status: 'perlu_setuju', hash: dh, dipakaiLain: lain ? (DB.get('Karyawan', lain.id_karyawan) || {}).nama : '' };
}
function daftarPerangkat_(k, dev, info, statusBaru) {
  var row = { id_karyawan: k.id, device_hash: info.hash, model: teks_(dev.model || dev.ua, 120), status: statusBaru,
    tanggal_daftar: waktu_(zonaKaryawan_(k)), terakhir_dipakai: '', catatan: info.dipakaiLain ? 'Perangkat juga terdaftar atas nama ' + info.dipakaiLain : '' };
  DB.insert('Perangkat', [row]);
  if (statusBaru === 'menunggu') kirimKeAdmin_('PERANGKAT_BARU', k, { nama_karyawan: k.nama, model: row.model }, row.id);
  return row;
}
function pesanPerangkat_(st) {
  if (st === 'menunggu') return galat_('PERANGKAT_MENUNGGU', 'Perangkat ini menunggu persetujuan HRD. Anda bisa absen setelah disetujui.');
  if (st === 'diblokir') return galat_('PERANGKAT_DIBLOKIR', 'Perangkat ini diblokir untuk absensi. Hubungi HRD.');
  return galat_('PERANGKAT_TIDAK_SAH', 'Perangkat ini tidak terdaftar untuk akun Anda. Hubungi HRD.');
}

/* ---------- Skor risiko (sinyal tidak langsung — bukan deteksi root/Fake GPS) ---------- */
function hitungRisiko_(k, p, now, cab, jarak, distWajah, infoDev, tambahan) {
  var s = (tambahan || []).slice(), tambah = function (kode, bobot, label) { s.push({ k: kode, b: bobot, l: label }); };
  var gps = p.gps || {}, akurasi = num_(gps.akurasi, 999);
  var selisih = Math.abs(now - num_(p.waktu_klien, now));
  if (selisih > settingAngka_('JAM_SELISIH_MAKS') * 1000) tambah('selisih_jam', 30, 'Jam HP berbeda ' + Math.round(selisih / 60000) + ' menit dari server');
  if (akurasi < 1) tambah('akurasi_janggal', 25, 'Akurasi GPS tidak wajar (' + akurasi + ' m)');
  if (gps.ts && now - num_(gps.ts) > 180000) tambah('gps_basi', 15, 'Data lokasi sudah lama (' + Math.round((now - num_(gps.ts)) / 60000) + ' menit)');
  if (cab && !punyaPenanda_(k, 'LAPANGAN') && jarak > num_(cab.radius_meter, 100)) tambah('batas_radius', 20, 'Di tepi radius (' + Math.round(jarak) + ' m, akurasi ' + Math.round(akurasi) + ' m)');
  if (distWajah > settingAngka_('WAJAH_AMBANG_TANDAI')) tambah('wajah_batas', 25, 'Kecocokan wajah mendekati batas');
  if (p.liveness && num_(p.liveness.durasi, 9999) < 1200) tambah('liveness_cepat', 20, 'Tantangan liveness selesai terlalu cepat');
  if (p.device && p.device.webdriver) tambah('otomasi', 50, 'Peramban otomatis terdeteksi');
  if (infoDev && infoDev.status === 'baru_otomatis') tambah('perangkat_baru', 15, 'Perangkat baru pertama kali dipakai');
  if (p.integritas && p.integritas.lolos === false) tambah('integritas', 60, 'Pemeriksaan integritas perangkat gagal: ' + teks_(p.integritas.alasan, 80));
  // lompatan lokasi & koordinat identik dibanding rekaman terakhir
  var tz = zonaKaryawan_(k), hari = tanggal_(tz, new Date(now));
  var lalu = absensiRentang_(tambahHari_(hari, -40), hari, function (r) { return r.id_karyawan === k.id && r.lat !== '' && r.metode === 'WAJAH' && num_(r.ts) <= now; })
    .sort(function (a, b) { return num_(b.ts) - num_(a.ts); })[0];
  if (lalu && gps.lat !== undefined) {
    if (String(Number(lalu.lat).toFixed(7)) === String(Number(gps.lat).toFixed(7)) && String(Number(lalu.lng).toFixed(7)) === String(Number(gps.lng).toFixed(7)))
      tambah('koordinat_identik', 35, 'Koordinat persis sama dengan absensi sebelumnya');
    var d = haversine_(+lalu.lat, +lalu.lng, +gps.lat, +gps.lng), jam = Math.max(1 / 60, (now - num_(lalu.ts)) / 3600e3);
    if (d > 2000 && d / 1000 / jam > 250) tambah('lompatan_lokasi', 40, 'Perpindahan ' + Math.round(d / 1000) + ' km dalam ' + Math.round(jam * 60) + ' menit');
  }
  var skor = Math.min(100, s.reduce(function (a, x) { return a + x.b; }, 0));
  return { skor: skor, sinyal: s, tingkat: skor >= 70 ? 'tinggi' : skor >= 40 ? 'sedang' : 'rendah' };
}

/* ---------- Pilih cabang & jarak ---------- */
function cabangTerdekat_(k, lat, lng) {
  var daftar = settingYa_('ABSEN_SEMUA_CABANG') ? DB.all('Cabang') : [cabangKaryawan_(k)].filter(Boolean);
  var best = null;
  daftar.forEach(function (c) { if (c.lat === '' || c.lng === '') return; var d = haversine_(+c.lat, +c.lng, lat, lng); if (!best || d < best.jarak) best = { cab: c, jarak: d }; });
  return best;
}

/* ---------- Ringkasan bulan karyawan ---------- */
function ringkasBulan_(k, bulan, now) {
  var dari = bulan + '-01', akhir = tambahHari_(tambahHari_(bulan + '-28', 4).slice(0, 8) + '01', -1);
  var kx = konteksHari_(dari, akhir, function (r) { return r.id_karyawan === k.id; });
  var hit = { hadir: 0, terlambat: 0, ditandai: 0, izin: 0, cuti: 0, alpa: 0, libur: 0, telat_menit: 0 };
  var hari = rentangTanggal_(dari, akhir).map(function (t) {
    var s = statusHari_(k, t, kx, now);
    if (hit[s.kode] !== undefined) hit[s.kode]++;
    if (s.masuk) hit.telat_menit += num_(s.masuk.telat_menit);
    return s;
  });
  return { hit: hit, hari: hari, kx: kx };
}
function ringkasRekaman_(r) {
  if (!r) return null;
  return { id: r.id, jam: String(r.waktu_server).slice(11, 16), status: r.status, telat: num_(r.telat_menit), jarak: r.jarak_ke_kantor === '' ? null : Math.round(num_(r.jarak_ke_kantor)),
    skor: r.skor_wajah === '' ? null : num_(r.skor_wajah), metode: r.metode, foto: r.link_foto ? 1 : 0, tgl: r.tanggal, luring: tanpaSinyal_(r) ? 1 : 0 };
}
/** jadwal satu hari dalam bentuk yang dipakai Beranda, juga dibekalkan ke HP untuk absen tanpa sinyal */
function jadwalHari_(j) {
  return { ada: j.ada, kerja: j.kerja, nama: j.nama, jam_masuk: j.jam_masuk, jam_pulang: j.jam_pulang, toleransi: j.toleransi, libur: j.libur, tukar: j.tukar ? namaRef_('Karyawan', j.tukar) : '',
    buka: j.ada ? j.tMasuk - settingAngka_('BUKA_SEBELUM_MENIT') * 60000 : null, tMasuk: j.tMasuk || null, tPulang: j.tPulang || null, istirahat: jatahIstirahat_(j) };
}
/** hari kerja yang sudah lewat, ada absen masuk tetapi tidak ada absen pulang, dan belum diajukan koreksinya. Paling jauh 7 hari dan masih boleh dikoreksi */
function lupaPulang_(k, tgl, hariIni, libur) {
  var bk = batasKoreksi_(k, hariIni), sampai = tambahHari_(tgl, -1), dari = [bk.dari, tambahHari_(hariIni, -7)].sort().pop(); if (sampai < dari) return null;
  var aju = {}, rek = rekamanHari_(absensiRentang_(dari, sampai, function (r) { return r.id_karyawan === k.id; }));
  DB.all('Pengajuan').forEach(function (p) { if (p.id_karyawan === k.id && p.jenis === 'koreksi' && p.status === 'menunggu') aju[p.tanggal_mulai] = 1; });
  var hari = rentangTanggal_(dari, sampai).filter(function (t) { var r = rek[k.id + '|' + t]; return r && r.masuk && !r.pulang && !aju[t]; }).reverse();
  return hari.length ? { hari: hari.map(function (t) { var j = jadwalPada_(k, t, libur); return { tgl: t, masuk: String(rek[k.id + '|' + t].masuk.waktu_server).slice(11, 16), jam_pulang: j.ada ? j.jam_pulang : '' }; }), koreksi: bk.maksHari > 0 && bk.sisa > 0 } : null;
}
function cabangAbsen_(k) {
  return (settingYa_('ABSEN_SEMUA_CABANG') ? DB.all('Cabang') : [cabangKaryawan_(k)].filter(Boolean)).map(function (c) { return { nama: c.nama, lat: num_(c.lat), lng: num_(c.lng), radius: num_(c.radius_meter, 100) }; });
}
/** 2–3 gerakan acak; kedip selalu ada */
function tantanganAcak_() {
  var pilih = ['kedip'], sisa = ['kiri', 'kanan', 'senyum'], b = bytesAcak_(8);
  pilih.push(sisa[(b[0] & 0xff) % 3]);
  if ((b[1] & 0xff) % 2) { var s2 = sisa.filter(function (x) { return pilih.indexOf(x) === -1; }); pilih.push(s2[(b[2] & 0xff) % s2.length]); }
  for (var i = pilih.length - 1; i > 0; i--) { var j = (b[3 + i] & 0xff) % (i + 1), t = pilih[i]; pilih[i] = pilih[j]; pilih[j] = t; }
  return pilih;
}

/* ---------- Absen tanpa sinyal ----------
 * Selagi ada sinyal, HP mengambil BEKAL: tiket bertanda tangan server yang berisi pemilik, perangkat, waktu dibuat, selisih jam HP, dan tantangan liveness acak.
 * Saat sinyal hilang, absen direkam di HP memakai satu nomor dari tiket itu, lalu dikirim lewat absen.susulan.
 * Jam HP bisa diubah orang, jadi jamnya tidak pernah dipercaya begitu saja: kejadian harus berada di antara waktu tiket dibuat dan waktu kiriman diterima,
 * jam HP dibandingkan dua kali (saat mengambil bekal dan saat mengirim), dan bawaannya setiap absen seperti ini ditinjau HRD. */
var BEKAL_HARI = 7, BEKAL_JUMLAH = 16;   // cukup untuk masuk dan pulang selama 7 hari
function tiketAbsen_(p) { var body = Utilities.base64EncodeWebSafe(JSON.stringify(p)).replace(/=+$/, ''); return body + '.' + hmac_('bekal|' + body); }   // awalan 'bekal|': tiket tidak bisa dipakai sebagai token masuk
function bacaTiketAbsen_(t) {
  try {
    var x = String(t || '').split('.'); if (x.length !== 2 || !samaAman_(hmac_('bekal|' + x[0]), x[1])) return null;
    var b = x[0]; while (b.length % 4) b += '=';
    return JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(b)).getDataAsString());
  } catch (e) { return null; }
}
/** isi tiket; tantangan = daftar tantangan, satu untuk tiap nomor */
function buatTiketAbsen_(k, p, hashPerangkat, tantangan) {
  var now = Date.now(), wk = num_(p.waktu_klien, 0), n = acak_(12);
  return { tiket: tiketAbsen_({ u: k.id, d: hashPerangkat.slice(0, 32), i: now, o: wk ? now - wk : null, n: n, c: tantangan }), nomor: n, dibuat: now };
}
function tanpaSinyal_(r) { return String(r.sinyal || '').indexOf('"offline"') > -1; }
/** kiriman dengan nomor yang sama sudah tercatat? (jawaban server hilang di jalan, lalu HP mengirim ulang) */
function kirimanLama_(k, nomor, sejak) {
  return absensiRentang_(tambahHari_(tanggal_(null, new Date(sejak)), -1), tambahHari_(tanggal_(), 1), function (r) { return r.id_karyawan === k.id && r.client_id === nomor; })[0] || null;
}
function hasilKirimanLama_(r) {
  return { status: r.status === 'diganti' ? 'valid' : r.status, pesan: r.status === 'ditolak' ? String(r.catatan || 'Absen ini ditolak.') : 'Absen ' + r.jenis + ' sudah tercatat.', jenis: r.jenis, waktu: String(r.waktu_server).slice(11, 19), tgl: r.tanggal,
    jarak: num_(r.jarak_ke_kantor), cabang: namaRef_('Cabang', r.id_cabang), skor_wajah: num_(r.skor_wajah), telat: num_(r.telat_menit), id: r.id, risiko: [], ulang: true };
}
/** jam kejadian menurut server + tanda bila jam HP tidak dapat dipercaya. b = isi tiket, p = kiriman HP */
function jamKejadian_(b, p, jenis, now) {
  var wk = num_(p.waktu_klien, 0), mundur = Math.max(0, num_(p.mundur, 0)) * 1000, sinyal = [];
  wajib_(wk > 0, 'Jam absen tidak terbaca.');
  var batas = Math.max(settingAngka_('JAM_SELISIH_MAKS'), 120) * 1000 + 60000;   // longgar 1 menit: kiriman lewat sinyal lemah bisa lama di jalan
  var kirim = now - num_(p.kirim_klien, now), ambil = b.o === null || b.o === undefined ? kirim : b.o, beda = Math.abs(kirim - ambil), gps = num_((p.gps || {}).ts, 0), majuGps = num_((p.gps || {}).beda, 0), calon = [wk + ambil, wk + kirim];
  if (beda > batas) sinyal.push({ k: 'jam_berubah', b: 45, l: 'Jam HP bergeser ' + Math.round(beda / 60000) + ' menit antara absen dan pengiriman' });
  if (mundur > 60000) { sinyal.push({ k: 'jam_mundur', b: 45, l: 'Jam HP sempat dimundurkan ' + Math.round(mundur / 60000) + ' menit' }); calon.push(wk + ambil + mundur); }
  if (majuGps > batas && gps && majuGps < 864e5) { sinyal.push({ k: 'jam_gps', b: 45, l: 'Jam satelit GPS lebih maju ' + Math.round(majuGps / 60000) + ' menit dari jam HP' }); calon.push(gps); }
  var geser = Math.min(ambil, kirim); if (Math.abs(geser) < 15000) geser = 0;   // selisih sekecil ini hanya waktu kiriman di jalan, jangan dibebankan ke karyawan
  // jam HP wajar: pakai selisih terkecil (sisanya waktu di jalan). Jam HP janggal: pakai perkiraan yang paling tidak menguntungkan, HRD yang memutuskan
  var ts = !sinyal.length ? wk + geser : jenis === 'masuk' ? Math.max.apply(null, calon) : Math.min.apply(null, calon);
  if (ts < b.i - batas) throw galat_('JAM_TIDAK_WAJAR', 'Jam HP saat absen lebih awal dari terakhir kali HP ini terhubung ke server. Atur jam HP ke otomatis, lalu ajukan koreksi absen.');
  return { ts: Math.round(Math.min(now, Math.max(b.i, ts))), sinyal: sinyal, geser: geser };
}

/** Inti pencatatan absen wajah, dipakai absen langsung (absen.kirim) dan absen tanpa sinyal (absen.susulan).
 *  o = { ts: jam kejadian, tantangan, foto: id foto yang sudah tersimpan, simpanFoto(id), cek(): dijalankan di dalam kunci sebelum menulis, selesai(),
 *        luring: null | { jamHp, tinjau, catatan, sinyal } } */
function catatAbsenWajah_(k, p, o) {
  var now = o.ts, luring = o.luring || null, jenis = p.jenis === 'pulang' ? 'pulang' : 'masuk', tz = zonaKaryawan_(k), libur = setLibur_();
  var tgl = tanggalShift_(k, now), j = jadwalPada_(k, tgl, libur), padaHari = luring ? 'pada ' + tglIndo_(tgl) : 'hari ini';

  // 1) perangkat
  var infoDev = statusPerangkat_(k, p.device || {});
  if (infoDev.status === 'perlu_setuju') {
    kunci_(function () { daftarPerangkat_(k, p.device, infoDev, 'menunggu'); });
    throw galat_('PERANGKAT_MENUNGGU', 'Perangkat baru terdeteksi. Permintaan persetujuan sudah dikirim ke HRD; Anda bisa absen setelah disetujui.');
  }
  if (infoDev.status !== 'aktif' && infoDev.status !== 'baru_otomatis') throw pesanPerangkat_(infoDev.status);

  // 2) jadwal & duplikat
  var rekHariIni = rekamanHari_(DB.all(tabAbsensi_(tgl)).filter(function (r) { return r.id_karyawan === k.id && r.tanggal === tgl; }))[k.id + '|' + tgl] || {};
  if (jenis === 'masuk') {
    if (rekHariIni.masuk) throw galat_('DUPLIKAT', 'Anda sudah absen masuk pukul ' + String(rekHariIni.masuk.waktu_server).slice(11, 16) + '.');
    if (j.ada && j.kerja && now < j.tMasuk - settingAngka_('BUKA_SEBELUM_MENIT') * 60000) throw galat_('BELUM_WAKTUNYA', 'Absen masuk dibuka pukul ' + fmt_(new Date(j.tMasuk - settingAngka_('BUKA_SEBELUM_MENIT') * 60000), tz, 'HH:mm') + '.');
    if (j.ada && j.kerja && now > j.tPulang) throw galat_('LEWAT_JADWAL', 'Jadwal kerja ' + padaHari + ' sudah berakhir. Ajukan verifikasi manual atau izin bila perlu.');
  } else {
    if (!rekHariIni.masuk) throw galat_('BELUM_MASUK', 'Anda belum absen masuk ' + padaHari + '.');
    if (rekHariIni.pulang) throw galat_('DUPLIKAT', 'Anda sudah absen pulang pukul ' + String(rekHariIni.pulang.waktu_server).slice(11, 16) + '.');
  }

  // 3) GPS
  var gps = p.gps || {}, lat = num_(gps.lat, NaN), lng = num_(gps.lng, NaN), akurasi = num_(gps.akurasi, 9999);
  wajib_(isFinite(lat) && isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180, 'Lokasi GPS wajib aktif untuk absensi.');
  if (akurasi > settingAngka_('GPS_AKURASI_MAKS')) throw galat_('GPS_LEMAH', 'Sinyal GPS lemah (akurasi ' + Math.round(akurasi) + ' m). Pindah ke area terbuka lalu coba lagi.');
  var dekat = cabangTerdekat_(k, lat, lng);
  if (!dekat) throw galat_('CABANG_BELUM', 'Lokasi kantor Anda belum diatur. Hubungi HRD.');
  var radius = num_(dekat.cab.radius_meter, 100), jarak = dekat.jarak, lapangan = punyaPenanda_(k, 'LAPANGAN'), jauh = lapangan && jarak > radius + Math.min(akurasi, radius);

  // 4) wajah & liveness
  var bio = DB.get('Biometrik', k.id);
  if (!bio || !bio.emb || bio.status !== 'aktif') throw galat_('BELUM_DAFTAR_WAJAH', 'Daftarkan wajah Anda terlebih dahulu.');
  wajib_(validDeskriptor_(p.descriptor), 'Data wajah tidak lengkap. Ulangi pemindaian wajah.');
  var embs = bukaEmb_(bio.emb); wajib_(embs, 'Data wajah tersimpan tidak dapat dibaca. Hubungi HRD untuk pendaftaran ulang.');
  var dist = jarakTerdekat_(embs, p.descriptor), skorWajah = Math.max(0, Math.min(100, Math.round((1 - dist / 1.2) * 100)));
  var tantanganOk = p.liveness && p.liveness.lolos === true && Array.isArray(p.liveness.langkah) &&
    o.tantangan.every(function (x) { return p.liveness.langkah.indexOf(x) > -1; });

  // 5) keputusan
  var alasanTolak = '';
  if (!tantanganOk) alasanTolak = 'Verifikasi liveness tidak lolos. Ikuti instruksi di layar lalu coba lagi.';
  else if (dist > settingAngka_('WAJAH_AMBANG')) alasanTolak = 'Wajah tidak cocok dengan data terdaftar. Pastikan wajah terlihat jelas tanpa masker, lalu coba lagi.';
  else if (!lapangan && jarak > radius + Math.min(akurasi, radius)) alasanTolak = 'Anda berada ' + Math.round(jarak) + ' m dari ' + dekat.cab.nama + ' (batas radius ' + radius + ' m). Dekati lokasi lalu coba lagi.';
  var risiko = hitungRisiko_(k, p, now, dekat.cab, jarak, dist, infoDev, luring && luring.sinyal);
  var nilai = nilaiAbsen_(k, tgl, jenis, now), statusDasar = nilai.status, telat = nilai.telat;
  var status = alasanTolak ? 'ditolak' : risiko.skor >= settingAngka_('SKOR_TANDAI') || (luring && luring.tinjau) ? 'ditandai' : statusDasar;
  var c = CacheService.getScriptCache(), gagalKey = 'gagalw_' + k.id + '_' + tgl, gagalN = 0;
  if (alasanTolak && dist > settingAngka_('WAJAH_AMBANG')) { gagalN = Number(c.get(gagalKey) || 0) + 1; c.put(gagalKey, String(gagalN), 21600); }

  // 6) foto bukti (di luar kunci)
  var catatan = (!j.kerja && j.ada ? 'Di luar jadwal kerja' + (j.libur ? ' (' + j.libur + ')' : '') : '') + (alasanTolak ? (j.kerja ? '' : '; ') + alasanTolak : '');
  if (jauh) catatan = [catatan, 'Di luar kantor (karyawan lapangan)'].filter(String).join('; ');
  if (luring) catatan = [catatan, luring.catatan].filter(String).join('; ');
  var fotoId = o.foto || '';
  if (!fotoId) try { fotoId = simpanGambar_(p.foto, k.nik + '_' + jenis + '_' + fmt_(new Date(now), tz, 'yyyyMMdd_HHmmss') + '.jpg', folderTanggal_(tgl)); }
  catch (e) { if (e.code) throw e; console.warn('Gagal simpan foto: ' + e.message); }
  if (fotoId && !o.foto && o.simpanFoto) o.simpanFoto(fotoId);

  // 7) tulis di dalam kunci pendek
  var row = kunci_(function () {
    o.cek();
    if (status !== 'ditolak') {
      var cek = rekamanHari_(DB.all(tabAbsensi_(tgl)).filter(function (r) { return r.id_karyawan === k.id && r.tanggal === tgl; }))[k.id + '|' + tgl] || {};
      if (cek[jenis]) throw galat_('DUPLIKAT', 'Absensi ' + jenis + ' Anda sudah tercatat pukul ' + String(cek[jenis].waktu_server).slice(11, 16) + '.');
    }
    var devRow = infoDev.row;
    if (infoDev.status === 'baru_otomatis') devRow = daftarPerangkat_(k, p.device, infoDev, 'aktif');
    var r = { id: uuid_(), id_karyawan: k.id, tanggal: tgl, jenis: jenis, waktu_server: luring ? fmt_(new Date(now), tz, 'yyyy-MM-dd HH:mm:ss') : waktu_(tz), ts: now, waktu_klien: num_(luring ? luring.jamHp : p.waktu_klien) ? fmt_(new Date(num_(luring ? luring.jamHp : p.waktu_klien)), tz, 'yyyy-MM-dd HH:mm:ss') : '',
      lat: lat, lng: lng, akurasi_gps: Math.round(akurasi * 10) / 10, jarak_ke_kantor: Math.round(jarak), id_cabang: dekat.cab.id, skor_wajah: skorWajah,
      status_liveness: tantanganOk ? 'lolos' : 'gagal', id_perangkat: devRow ? devRow.id : '', link_foto: fotoId, status: status, status_dasar: statusDasar,
      telat_menit: telat, skor_risiko: risiko.skor, sinyal: risiko.sinyal.length ? JSON.stringify(risiko.sinyal) : '', metode: 'WAJAH', id_petugas: '',
      client_id: teks_(p.clientId, 60), catatan: catatan, ditinjau_oleh: '' };
    DB.insert(tabAbsensi_(tgl), [r]);
    if (status === 'ditandai') {
      DB.insert('Log_Kecurigaan', [{ id_absensi: r.id, bulan: bulanKey_(tgl), id_karyawan: k.id, tanggal: tgl, jenis_sinyal: risiko.sinyal.map(function (x) { return x.k; }).join(','),
        detail: risiko.sinyal.map(function (x) { return x.l; }).join('; '), skor: risiko.skor, tingkat: risiko.tingkat, status_tindak_lanjut: 'baru' }]);
      // absen tanpa sinyal yang wajar cukup muncul di Pusat Kecurigaan: di lokasi tanpa sinyal jumlahnya bisa puluhan sehari, jangan jadi banjir pesan WA
      if (!luring || risiko.skor >= settingAngka_('SKOR_TANDAI')) kirimKeAdmin_('ABSEN_DITANDAI', k, { nama_karyawan: k.nama, jenis: jenis, waktu: String(r.waktu_server).slice(11, 16), sinyal: risiko.sinyal.map(function (x) { return x.l; }).join(', ') }, r.id);
    }
    if (o.selesai) o.selesai();
    return r;
  });
  var pesan = status === 'ditolak' ? alasanTolak
    : status === 'ditandai' ? 'Absensi tercatat dan akan ditinjau HRD.'
    : status === 'terlambat' ? 'Absen masuk tercatat. Anda terlambat ' + telat + ' menit.'
    : status === 'pulang_cepat' ? 'Absen pulang tercatat sebelum jam pulang (' + j.jam_pulang + ').'
    : 'Absen ' + jenis + ' berhasil.' + (jauh ? ' Dicatat di luar kantor.' : '');
  return { status: status, pesan: pesan, jenis: jenis, lapangan: lapangan, waktu: String(row.waktu_server).slice(11, 19), tgl: tgl, jarak: Math.round(jarak), radius: radius, cabang: dekat.cab.nama,
    skor_wajah: skorWajah, telat: telat, id: row.id, bolehManual: gagalN >= 2, risiko: status === 'ditandai' ? risiko.sinyal.map(function (x) { return x.l; }) : [] };
}

function aksiAbsensi_() {
  return {
    /* Beranda karyawan: status hari ini, jadwal, ringkasan bulan, saldo cuti */
    'beranda.data': { fn: function (ctx) {
      var k = DB.get('Karyawan', ctx.me.id), now = Date.now(), tz = zonaKaryawan_(k), libur = setLibur_();
      var tgl = tanggalShift_(k, now), j = jadwalPada_(k, tgl, libur), cab = cabangKaryawan_(k);
      var rb = ringkasBulan_(k, tgl.slice(0, 7), now);
      var r = rb.kx.rek[k.id + '|' + tgl] || {}, st = statusHari_(k, tgl, rb.kx, now);
      var bio = DB.get('Biometrik', k.id), dev = DB.all('Perangkat').filter(function (d) { return d.id_karyawan === k.id; });
      var saldo = saldoCuti_(k, tgl.slice(0, 4));
      var berikut = !r.masuk ? 'masuk' : !r.pulang ? 'pulang' : 'selesai';
      return {
        tgl: tgl, zona: tz, server: now, jadwal: jadwalHari_(j),
        status: st.kode, label: LABEL_STATUS_HARI[st.kode], kategori: st.kategori || '', masuk: ringkasRekaman_(r.masuk), pulang: ringkasRekaman_(r.pulang), berikut: berikut, istirahat: istirahatBeranda_(k, tgl, st, now),
        cabang: cab ? { nama: cab.nama, lat: num_(cab.lat), lng: num_(cab.lng), radius: num_(cab.radius_meter, 100) } : null,
        bulan: rb.hit, saldo: saldo, wajah: bio && bio.emb ? bio.status : 'belum',
        perangkat: dev.filter(function (d) { return d.status === 'aktif'; }).length ? 'aktif' : dev.some(function (d) { return d.status === 'menunggu'; }) ? 'menunggu' : 'belum',
        menunggu: DB.all('Pengajuan').filter(function (p) { return p.id_karyawan === k.id && (p.status === 'menunggu' || p.status === 'menunggu_rekan'); }).length,
        lupaPulang: lupaPulang_(k, tgl, tanggal_(tz, new Date(now)), libur),
        kabar: kabarBaru_(k).map(function (x) { return { id: x.b.id, judul: x.b.judul, penting: num_(x.b.penting), tanggal: x.b.tanggal }; }),
        ajakan: ajakanTukar_(k).map(function (x) { return ringkasPengajuan_(x, null); }),
        dokumen: tugasDokumen_(k), surat: modulAktif_('PERINGATAN') ? suratBelum_(k.id).length : 0, pinjaman: pinjamanJawab_(k.id)
      };
    } },

    /* Mulai sesi absen: nonce sekali pakai + tantangan liveness acak dari server */
    'absen.mulai': { fn: function (ctx, p) {
      var k = DB.get('Karyawan', ctx.me.id), bio = DB.get('Biometrik', k.id);
      if (!bio || !bio.emb || bio.status !== 'aktif') throw galat_('BELUM_DAFTAR_WAJAH', 'Daftarkan wajah Anda terlebih dahulu.');
      var pilih = tantanganAcak_();
      var nonce = acak_(24);
      CacheService.getScriptCache().put('nonce_' + nonce, JSON.stringify({ u: k.id, t: Date.now(), c: pilih }), 300);
      var now = Date.now(), tgl = tanggalShift_(k, now), libur = setLibur_(), j = jadwalPada_(k, tgl, libur);
      // cadangan: bila sinyal hilang di tengah absen, rekaman ini masih bisa dikirim nanti lewat absen.susulan
      var dev = p.device && String(p.device.id || '').length >= 16 ? sha256Hex_('dev|' + p.device.id) : '';
      return { nonce: nonce, tantangan: pilih, server: now, tgl: tgl, cabang: cabangAbsen_(k), akurasiMaks: settingAngka_('GPS_AKURASI_MAKS'), jadwal: { jam_masuk: j.jam_masuk, jam_pulang: j.jam_pulang, kerja: j.kerja },
        cadangan: dev && settingYa_('ABSEN_OFFLINE') ? buatTiketAbsen_(k, p, dev, [pilih]) : null };
    } },

    /* Bekal absen tanpa sinyal: diambil HP selagi terhubung, berlaku BEKAL_HARI hari */
    'absen.bekal': { fn: function (ctx, p) {
      var k = DB.get('Karyawan', ctx.me.id), bio = DB.get('Biometrik', k.id), now = Date.now(), tz = zonaKaryawan_(k);
      if (!settingYa_('ABSEN_OFFLINE')) return { aktif: false, alasan: 'MATI' };
      if (!bio || !bio.emb || bio.status !== 'aktif') return { aktif: false, alasan: 'WAJAH' };
      var dev = statusPerangkat_(k, p.device || {});
      if (dev.status !== 'aktif' && dev.status !== 'baru_otomatis') return { aktif: false, alasan: 'PERANGKAT' };
      var c = []; while (c.length < BEKAL_JUMLAH) c.push(tantanganAcak_());
      var t = buatTiketAbsen_(k, p, dev.hash, c), hari = tanggal_(tz, new Date(now)), dari = tambahHari_(hari, -1), sampai = tambahHari_(hari, BEKAL_HARI), libur = setLibur_(), cuti = petaCuti_(dari, sampai)[k.id] || [];
      return { aktif: true, tiket: t.tiket, nomor: t.nomor, tantangan: c, dibuat: t.dibuat, sampai: t.dibuat + BEKAL_HARI * 864e5, maksJam: settingAngka_('OFFLINE_MAKS_JAM'), tinjau: settingYa_('OFFLINE_TINJAU'), zona: tz,
        cabang: cabangAbsen_(k), akurasiMaks: settingAngka_('GPS_AKURASI_MAKS'), hari: rentangTanggal_(dari, sampai).map(function (x) {
          var q = cuti.filter(function (y) { return y.mulai <= x && y.selesai >= x; })[0];
          return Object.assign({ tgl: x, izin: q ? { status: q.jenis, label: LABEL_STATUS_HARI[q.jenis], kategori: q.kategori || '' } : null }, jadwalHari_(jadwalPada_(k, x, libur)));
        }) };
    } },

    /* Kirim absensi — validasi final di server */
    'absen.kirim': { tulis: true, lockSendiri: true, fn: function (ctx, p) {
      var c = CacheService.getScriptCache(), now = Date.now(), tiket = 'nonce_' + teks_(p.nonce, 40);
      var n = c.get(tiket), basi = 'Sesi absensi kedaluwarsa. Silakan ulangi dari awal.';
      wajib_(n, basi);
      var nn = JSON.parse(n);                                      // sekali pakai: dibuang setelah dapat giliran menulis
      var k = DB.get('Karyawan', ctx.me.id);
      wajib_(nn.u === k.id && now - nn.t < 300000, 'Sesi absensi tidak sah. Silakan ulangi.');
      return catatAbsenWajah_(k, p, { ts: now, tantangan: nn.c, foto: nn.f || '',
        simpanFoto: function (id) { nn.f = id; c.put(tiket, JSON.stringify(nn), Math.max(1, Math.ceil((nn.t + 300000 - Date.now()) / 1000))); },   // permintaan diulang karena server ramai: foto yang sudah tersimpan dipakai lagi
        cek: function () { wajib_(c.get(tiket), basi); },          // sudah dipakai permintaan lain yang sampai lebih dulu
        selesai: function () { c.remove(tiket); } });
    } },

    /* Absen yang direkam HP saat tidak ada sinyal. Pemeriksaannya sama dengan absen biasa, memakai jam kejadian */
    'absen.susulan': { tulis: true, lockSendiri: true, fn: function (ctx, p) {
      var k = DB.get('Karyawan', ctx.me.id), now = Date.now(), tz = zonaKaryawan_(k), b = bacaTiketAbsen_(p.tiket), ke = num_(p.ke, -1), jenis = p.jenis === 'pulang' ? 'pulang' : 'masuk', koreksi = ' Ajukan koreksi absen.';
      if (!b || b.u !== k.id || !b.c || !b.c[ke]) throw galat_('BEKAL_TIDAK_SAH', 'Absen tanpa sinyal ini tidak dapat dikenali server.' + koreksi);
      var nomor = b.n + '-' + ke, ada = kirimanLama_(k, nomor, b.i); if (ada) return hasilKirimanLama_(ada);
      if (!settingYa_('ABSEN_OFFLINE')) throw galat_('OFFLINE_MATI', 'Absen tanpa sinyal tidak dipakai di perusahaan Anda.' + koreksi);
      if (sha256Hex_('dev|' + ((p.device || {}).id || '')).slice(0, 32) !== b.d) throw galat_('BEKAL_TIDAK_SAH', 'Absen tanpa sinyal ini berasal dari HP lain.' + koreksi);
      var j = jamKejadian_(b, p, jenis, now), maks = settingAngka_('OFFLINE_MAKS_JAM'), hari = tanggal_(tz, new Date(j.ts)), hariKirim = tanggal_(tz, new Date(now)), jam = function (t) { return fmt_(new Date(t), tz, 'HH:mm'); };
      if (j.ts > b.i + BEKAL_HARI * 864e5) throw galat_('BEKAL_HABIS', 'HP ini sudah lebih dari ' + BEKAL_HARI + ' hari tidak terhubung ke server saat absen.' + koreksi);
      if (now - j.ts > maks * 3600e3) throw galat_('LEWAT_BATAS_KIRIM', 'Absen tanpa sinyal harus terkirim paling lama ' + maks + ' jam. Absen ini baru sampai setelah ' + Math.floor((now - j.ts) / 3600e3) + ' jam.' + koreksi);
      var terima = (hariKirim === hari ? '' : tglIndo_(hariKirim).slice(0, -5) + ' ') + jam(now), kontak = (tanggal_(tz, new Date(b.i)) === hari ? '' : tglIndo_(tanggal_(tz, new Date(b.i))).slice(0, -5) + ' ') + jam(b.i);
      // sampai kurang dari 3 menit setelah absen: jamnya masih dibuktikan server, tidak perlu ditinjau orang
      var detik = Math.round((now - j.ts) / 1000), singkat = detik <= 180 && !j.sinyal.length;
      var gps = p.gps || {}, isi = Object.assign({}, p, { waktu_klien: j.ts, clientId: nomor, gps: Object.assign({}, gps, { ts: num_(gps.ts) ? num_(gps.ts) + (num_(gps.beda, 0) > 60000 ? 0 : j.geser) : 0 }) });
      return catatAbsenWajah_(k, isi, { ts: j.ts, tantangan: b.c[ke], foto: '', luring: { jamHp: num_(p.waktu_klien), tinjau: settingYa_('OFFLINE_TINJAU') && !singkat, catatan: singkat ? 'Sinyal terputus saat absen' : 'Tanpa sinyal, diterima server ' + terima,
          sinyal: [singkat ? { k: 'offline', b: 10, l: 'Sinyal terputus saat absen, sampai ke server ' + detik + ' detik kemudian' } : { k: 'offline', b: 20, l: 'Absen tanpa sinyal: jam HP ' + jam(j.ts) + ', diterima server ' + terima + ', terakhir terhubung ' + kontak }].concat(j.sinyal) },
        cek: function () { if (kirimanLama_(k, nomor, b.i)) throw galat_('SERVER_BUSY', 'Kiriman yang sama sedang diproses.'); } });   // HP mencoba lagi, lalu mendapat hasil yang sudah tercatat
    } },

    /* Permintaan verifikasi manual (wajah gagal berulang) — ditinjau HRD, tidak di-bypass otomatis */
    'absen.verifikasiManual': { tulis: true, lockSendiri: true, fn: function (ctx, p) {
      var k = DB.get('Karyawan', ctx.me.id), now = Date.now(), tz = zonaKaryawan_(k), tgl = tanggalShift_(k, now);
      var jenis = p.jenis === 'pulang' ? 'pulang' : 'masuk', alasan = teks_(p.alasan, 300);
      wajib_(alasan.length >= 5, 'Tuliskan alasan singkat (minimal 5 karakter).', { alasan: 'Wajib diisi.' });
      var gps = p.gps || {}, lat = num_(gps.lat, NaN), lng = num_(gps.lng, NaN);
      var dekat = isFinite(lat) ? cabangTerdekat_(k, lat, lng) : null;
      var infoDev = statusPerangkat_(k, p.device || {});
      if (['aktif', 'baru_otomatis'].indexOf(infoDev.status) === -1) throw pesanPerangkat_(infoDev.status === 'perlu_setuju' ? 'menunggu' : infoDev.status);
      var fotoId = simpanGambar_(p.foto, k.nik + '_manual_' + jenis + '_' + fmt_(new Date(now), tz, 'yyyyMMdd_HHmmss') + '.jpg', folderTanggal_(tgl));
      wajib_(fotoId, 'Foto wajib dilampirkan.');
      var nilai = nilaiAbsen_(k, tgl, jenis, now), telat = nilai.telat, dasar = nilai.status;
      return kunci_(function () {
        var cek = rekamanHari_(DB.all(tabAbsensi_(tgl)).filter(function (r) { return r.id_karyawan === k.id && r.tanggal === tgl; }))[k.id + '|' + tgl] || {};
        if (cek[jenis]) throw galat_('DUPLIKAT', 'Absensi ' + jenis + ' Anda sudah tercatat.');
        var r = { id: uuid_(), id_karyawan: k.id, tanggal: tgl, jenis: jenis, waktu_server: waktu_(tz), ts: now, waktu_klien: '', lat: isFinite(lat) ? lat : '', lng: isFinite(lng) ? lng : '',
          akurasi_gps: num_(gps.akurasi, ''), jarak_ke_kantor: dekat ? Math.round(dekat.jarak) : '', id_cabang: dekat ? dekat.cab.id : k.id_cabang, skor_wajah: '', status_liveness: '',
          id_perangkat: infoDev.row ? infoDev.row.id : '', link_foto: fotoId, status: 'ditandai', status_dasar: dasar, telat_menit: telat, skor_risiko: 50,
          sinyal: JSON.stringify([{ k: 'verifikasi_manual', b: 50, l: 'Permintaan verifikasi manual: ' + alasan }]), metode: 'VERIFIKASI', id_petugas: '', client_id: teks_(p.clientId, 60),
          catatan: alasan, ditinjau_oleh: '' };
        DB.insert(tabAbsensi_(tgl), [r]);
        DB.insert('Log_Kecurigaan', [{ id_absensi: r.id, bulan: bulanKey_(tgl), id_karyawan: k.id, tanggal: tgl, jenis_sinyal: 'verifikasi_manual', detail: 'Verifikasi manual: ' + alasan,
          skor: 50, tingkat: 'sedang', status_tindak_lanjut: 'baru' }]);
        kirimKeAdmin_('ABSEN_DITANDAI', k, { nama_karyawan: k.nama, jenis: jenis, waktu: String(r.waktu_server).slice(11, 16), sinyal: 'permintaan verifikasi manual' }, r.id);
        return { status: 'ditandai', pesan: 'Permintaan verifikasi manual terkirim. HRD akan meninjau absensi Anda.', waktu: String(r.waktu_server).slice(11, 19) };
      });
    } },

    /* Riwayat absensi bulanan */
    'absen.riwayat': { fn: function (ctx, p) {
      var k = DB.get('Karyawan', ctx.me.id), now = Date.now(), bulan = /^\d{4}-\d{2}$/.test(p.bulan || '') ? p.bulan : tanggal_(zonaKaryawan_(k)).slice(0, 7);
      var rb = ringkasBulan_(k, bulan, now);
      var hariIniK = tanggal_(zonaKaryawan_(k), new Date(now));
      var bk = batasKoreksi_(k, hariIniK), ist = istirahatRentang_(bulan + '-01', bulan + '-31', function (r) { return r.id_karyawan === k.id; });
      return { bulan: bulan, hit: rb.hit, koreksiDari: bk.dari, hari: rb.hari.filter(function (s) { return s.kode !== 'akan' && s.kode !== 'nonaktif' && s.tgl <= hariIniK; }).reverse().map(function (s) {
        return { tgl: s.tgl, kode: s.kode, label: LABEL_STATUS_HARI[s.kode], kategori: s.kategori || '', ket: s.keterangan || '', masuk: ringkasRekaman_(s.masuk), pulang: ringkasRekaman_(s.pulang),
          ditolak: s.ditolak, jadwal: s.jadwal.ada ? s.jadwal.jam_masuk + '–' + s.jadwal.jam_pulang : '', istirahat: ist[k.id + '|' + s.tgl] ? ringkasIstirahat_(ist[k.id + '|' + s.tgl], s, now) : null };
      }) };
    } },

    /* Foto bukti (endpoint terautentikasi; folder Drive tetap privat) */
    'absen.foto': { fn: function (ctx, p) {
      var me = ctx.me;
      if (p.ref) {                                               // foto referensi wajah: admin dalam cakupan
        var kr = DB.get('Karyawan', p.ref); wajib_(kr, 'Karyawan tidak ditemukan.');
        wajib_(me.id === kr.id || (levelFitur_(me, 'absensi') !== 'tidak' && cakupan_(me)(kr)) || (levelFitur_(me, 'kecurigaan') !== 'tidak' && cakupan_(me)(kr)), 'Tidak berhak melihat foto ini.');
        var b = DB.get('Biometrik', kr.id); return { url: b && b.foto_ref ? ambilFoto_(b.foto_ref) : '' };
      }
      wajib_(/^\d{4}-\d{2}-\d{2}$/.test(p.tgl || ''), 'Tanggal tidak valid.');
      var r = DB.get(tabAbsensi_(p.tgl), p.id); wajib_(r, 'Data absensi tidak ditemukan.');
      var k = DB.get('Karyawan', r.id_karyawan);
      var boleh = r.id_karyawan === me.id || ((levelFitur_(me, 'absensi') !== 'tidak' || levelFitur_(me, 'kecurigaan') !== 'tidak' || levelFitur_(me, 'rekapscan') !== 'tidak') && cakupan_(me)(k));
      wajib_(boleh, 'Tidak berhak melihat foto ini.');
      return { url: r.link_foto ? ambilFoto_(r.link_foto) : '' };
    } },

    /* Jadwal saya (kalender) */
    'jadwal.saya': { fn: function (ctx, p) {
      var k = DB.get('Karyawan', ctx.me.id), tz = zonaKaryawan_(k), dari = /^\d{4}-\d{2}-\d{2}$/.test(p.dari || '') ? p.dari : tanggal_(tz);
      var sampai = tambahHari_(dari, Math.min(41, Math.max(0, num_(p.hari, 14) - 1))), libur = setLibur_(), cuti = petaCuti_(dari, sampai)[k.id] || [];
      var pen = penempatanJadwal_(k, tanggal_(tz)), j = jadwalDasar_(k, tanggal_(tz));
      return { rotasi: pen.rotasi.map(function (id) { return namaRef_('Jadwal', id, 'nama_shift'); }), shift: j ? { nama: j.nama_shift, jam_masuk: j.jam_masuk, jam_pulang: j.jam_pulang, toleransi: num_(j.toleransi_menit), hari_kerja: hariKerja_(j) } : null,
        cabang: (cabangKaryawan_(k) || {}).nama || '',
        hari: rentangTanggal_(dari, sampai).map(function (t) {
          var x = jadwalPada_(k, t, libur), c = cuti.filter(function (q) { return q.mulai <= t && q.selesai >= t; })[0];
          return { tgl: t, kerja: x.kerja, libur: x.libur, shift: x.ada ? x.nama : '', jam: x.ada ? x.jam_masuk + '–' + x.jam_pulang : 'Fleksibel', cuti: c ? (c.jenis === 'cuti' ? 'Cuti ' : 'Izin ') + (c.kategori || '') : '', tukar: x.tukar ? namaRef_('Karyawan', x.tukar) : '' };
        }), tukar: infoTukar_(k) };
    } },

    /* Profil: data diri, perangkat, status wajah, kartu QR */
    'profil.data': { fn: function (ctx) {
      var k = DB.get('Karyawan', ctx.me.id), bio = DB.get('Biometrik', k.id), dept = DB.get('Departemen', k.id_departemen), cab = cabangKaryawan_(k), j = jadwalDasar_(k, tanggal_(zonaKaryawan_(k)));
      return { nik: k.nik, nama: k.nama, email: k.email, no_hp: k.no_hp, jabatan: k.jabatan, departemen: dept ? dept.nama : '', cabang: cab ? cab.nama : '',
        jadwal: j ? j.nama_shift + ' (' + j.jam_masuk + '–' + j.jam_pulang + ')' : 'Fleksibel', tanggal_masuk: k.tanggal_masuk, peran: LABEL_PERAN[k.role], token_qr: k.token_qr,
        wajah: bio ? { status: bio.emb ? bio.status : 'belum', tanggal: bio.tanggal_enroll, consent: bio.tanggal_consent } : { status: 'belum' },
        perangkat: DB.all('Perangkat').filter(function (d) { return d.id_karyawan === k.id; }).map(function (d) { return { id: d.id, model: d.model, status: d.status, tanggal: d.tanggal_daftar }; }),
        optout: num_(k.optout_pengumuman, 0) === 1 };
    } },

    /* Daftarkan perangkat ini (sebelum absen pertama / ganti HP) */
    'perangkat.daftar': { tulis: true, fn: function (ctx, p) {
      var k = DB.get('Karyawan', ctx.me.id), info = statusPerangkat_(k, p.device || {});
      if (info.status === 'aktif') return { status: 'aktif', pesan: 'Perangkat ini sudah terdaftar dan aktif.' };
      if (info.status === 'menunggu') return { status: 'menunggu', pesan: 'Perangkat ini masih menunggu persetujuan HRD.' };
      if (info.status === 'diblokir') throw pesanPerangkat_('diblokir');
      var row = daftarPerangkat_(k, p.device, info, info.status === 'baru_otomatis' ? 'aktif' : 'menunggu');
      audit_(ctx, 'perangkat.daftar', 'Perangkat', row.id, null, { status: row.status, model: row.model });
      return { status: row.status, pesan: row.status === 'aktif' ? 'Perangkat terdaftar dan aktif.' : 'Permintaan persetujuan perangkat terkirim ke HRD.' };
    } },

    'profil.optout': { tulis: true, fn: function (ctx, p) {
      DB.update('Karyawan', ctx.me.id, { optout_pengumuman: p.optout ? 1 : 0 });
      return { optout: !!p.optout };
    } }
  };
}

/* ===== backend/07_Wajah.gs ===== */
/**
 * ============================================================
 *  PENDAFTARAN WAJAH (enrollment) — UU PDP No. 27/2022
 *  - Wajib persetujuan (consent) eksplisit
 *  - Disimpan: deskriptor 128-d terenkripsi (bukan foto sebagai template)
 *  - Foto referensi (opsional, disebut di consent) untuk peninjauan HRD
 *  - Daftar ulang hanya setelah disetujui HRD; tercatat di audit log
 * ============================================================
 */
function aksiWajah_() {
  return {
    'wajah.daftar': { tulis: true, lockSendiri: true, fn: function (ctx, p) {
      var k = DB.get('Karyawan', ctx.me.id), bio = DB.get('Biometrik', k.id);
      wajib_(p.consent === true, 'Persetujuan pemrosesan data biometrik wajib dicentang.');
      wajib_(!bio || !bio.emb || bio.status === 'boleh_ulang', 'Wajah Anda sudah terdaftar. Ajukan pendaftaran ulang ke HRD bila perlu.');
      var d = p.descriptors;
      wajib_(Array.isArray(d) && d.length >= 3 && d.length <= 5 && d.every(validDeskriptor_), 'Data wajah tidak lengkap. Ulangi pemindaian 3 sudut.');
      // konsistensi: semua sampel harus dari wajah yang sama
      for (var i = 0; i < d.length; i++) for (var j = i + 1; j < d.length; j++)
        if (jarakEuklid_(d[i], d[j]) > 0.55) throw galat_('WAJAH_TIDAK_KONSISTEN', 'Sampel wajah tidak konsisten (mungkin wajah berbeda atau gambar buram). Ulangi di tempat terang.');
      var rata = rataDeskriptor_(d);
      // cegah satu wajah dipakai di dua akun (titip absen)
      var mirip = null;
      DB.all('Biometrik').forEach(function (b) {
        if (mirip || b.id_karyawan === k.id || !b.emb || b.status === 'dihapus') return;
        var e = bukaEmb_(b.emb); if (e && jarakEuklid_(e[0], rata) < 0.38) mirip = b.id_karyawan;
      });
      if (mirip) {
        kunci_(function () { audit_(ctx, 'wajah.daftar.ditolak', 'Biometrik', k.id, null, { alasan: 'mirip akun lain', akun_lain: mirip }); });
        throw galat_('WAJAH_GANDA', 'Wajah ini sangat mirip dengan wajah yang sudah terdaftar di akun lain. Pendaftaran ditolak; hubungi HRD.');
      }
      var emb = bungkusEmb_(d), tz = zonaKaryawan_(k), fotoId = '';
      if (p.foto) {
        try { fotoId = simpanGambar_(p.foto, k.nik + '_referensi_' + fmt_(new Date(), tz, 'yyyyMMdd_HHmmss') + '.jpg', DriveApp.getFolderById(prop_('FOLDER_REFERENSI'))); }
        catch (e) { if (e.code) throw e; }
      }
      return kunci_(function () {
        var lama = DB.get('Biometrik', k.id), w = waktu_(tz);
        var row = { emb: emb, versi_model: teks_(p.versi || 'face-api-1.7', 40), status: 'aktif', tanggal_enroll: w, status_consent: 'setuju', tanggal_consent: w, foto_ref: fotoId || (lama && lama.foto_ref) || '' };
        if (lama) DB.update('Biometrik', k.id, row); else { row.id = k.id; row.id_karyawan = k.id; DB.insert('Biometrik', [row]); }
        audit_(ctx, lama ? 'wajah.daftarUlang' : 'wajah.daftar', 'Biometrik', k.id, null, { sampel: d.length, versi: row.versi_model });
        return { status: 'aktif', pesan: 'Wajah berhasil didaftarkan.' };
      });
    } },

    'wajah.mintaUlang': { tulis: true, fn: function (ctx, p) {
      var b = DB.get('Biometrik', ctx.me.id); wajib_(b && b.emb, 'Wajah Anda belum terdaftar.');
      DB.update('Biometrik', b.id, { status: 'minta_ulang' });
      audit_(ctx, 'wajah.mintaUlang', 'Biometrik', b.id, null, { alasan: teks_(p.alasan, 200) });
      kirimKeAdmin_('WAJAH_ULANG', DB.get('Karyawan', ctx.me.id), { nama_karyawan: ctx.me.nama, alasan: teks_(p.alasan, 200) || '-' }, b.id);
      return { status: 'minta_ulang' };
    } },

    /* HRD: izinkan daftar ulang */
    'wajah.izinkanUlang': { tulis: true, roles: ['SUPERADMIN', 'HRD'], fn: function (ctx, p) {
      var k = DB.get('Karyawan', p.id); wajib_(k && cakupan_(ctx.me)(k), 'Karyawan tidak ditemukan dalam cakupan Anda.');
      var b = DB.get('Biometrik', k.id); wajib_(b, 'Karyawan belum pernah mendaftarkan wajah.');
      DB.update('Biometrik', k.id, { status: 'boleh_ulang' });
      audit_(ctx, 'wajah.izinkanUlang', 'Biometrik', k.id);
      return { ok: true };
    } },

    /* HRD/Super Admin: hapus data biometrik (hak hapus data — UU PDP) */
    'karyawan.hapusBiometrik': { tulis: true, roles: ['SUPERADMIN', 'HRD'], fn: function (ctx, p) {
      var k = DB.get('Karyawan', p.id); wajib_(k && cakupan_(ctx.me)(k), 'Karyawan tidak ditemukan dalam cakupan Anda.');
      var b = DB.get('Biometrik', k.id); wajib_(b, 'Tidak ada data biometrik.');
      if (b.foto_ref) { try { DriveApp.getFileById(b.foto_ref).setTrashed(true); } catch (e) { } }
      DB.update('Biometrik', k.id, { emb: '', foto_ref: '', status: 'dihapus', status_consent: 'dicabut' });
      audit_(ctx, 'karyawan.hapusBiometrik', 'Biometrik', k.id);
      return { ok: true };
    } }
  };
}

/* ===== backend/08_Pengajuan.gs ===== */
/**
 * ============================================================
 *  IZIN, CUTI, LEMBUR, KOREKSI ABSEN & TUKAR SHIFT + PERSETUJUAN BERTAHAP
 *  Alur: Karyawan → (tahap 1) Manager departemen / HRD
 *        → (tahap 2) Owner bila melewati ambang kewenangan
 *  Dasar aturan: UU 27/2026 tentang Pelindungan Ketenagakerjaan (lihat ATURAN_CUTI di 00_Config.gs).
 * ============================================================
 */
/* ---------- Saldo cuti tahunan ----------
 * Hak timbul setelah 12 bulan bekerja terus-menerus (Pasal 118 ayat (5)). Tanggal masuk kosong dianggap sudah berhak
 * agar data lama yang belum lengkap tidak menghilangkan hak siapa pun; HRD melihat tandanya di halaman Karyawan. */
function mulaiHakCuti_(k) { return tglValid_(String(k.tanggal_masuk || '').slice(0, 10)) ? tambahBulan_(String(k.tanggal_masuk).slice(0, 10), 12) : ''; }
function cutiTahunan_(k, tahun, daftar) {
  return (daftar || DB.all('Pengajuan')).filter(function (p) { return p.id_karyawan === k.id && p.jenis === 'cuti' && p.kategori === 'Tahunan' && String(p.tanggal_mulai).slice(0, 4) === String(tahun); });
}
function batasBawaan_(tahun) { var m = String(setting_('CUTI_BAWA_SAMPAI')).match(/^(\d{2})-(\d{2})$/); return tahun + '-' + (m ? m[1] + '-' + m[2] : '03-31'); }
/** sisa tahun lalu yang boleh dibawa. Hanya dihitung bila saldo tahun lalu memang tercatat di aplikasi. */
function hitungBawaan_(k, tahun) {
  var maks = settingAngka_('CUTI_BAWA_MAKS'), lalu = DB.get('Saldo_Cuti', k.id + '_' + (Number(tahun) - 1));
  return maks > 0 && lalu ? Math.max(0, Math.min(maks, num_(lalu.jatah) - num_(lalu.terpakai))) : 0;
}
/** saldo pada tanggal tertentu (padaTgl = tanggal cuti yang diajukan; kosong = hari ini) */
function saldoCuti_(k, tahun, padaTgl, daftar) {
  tahun = String(tahun);
  var hariIni = tanggal_(zonaKaryawan_(k)), row = DB.get('Saldo_Cuti', k.id + '_' + tahun), mulai = mulaiHakCuti_(k);
  padaTgl = padaTgl || (hariIni.slice(0, 4) === tahun ? hariIni : hariIni < tahun ? tahun + '-01-01' : tahun + '-12-31');
  var punya = cutiTahunan_(k, tahun, daftar), jumlah = function (st, sampai) { return punya.filter(function (p) { return p.status === st && (!sampai || p.tanggal_mulai <= sampai); }).reduce(function (a, p) { return a + num_(p.durasi); }, 0); };
  var berhak = !mulai || mulai <= padaTgl;
  var panjang = (daftar || DB.all('Pengajuan')).some(function (p) { return p.id_karyawan === k.id && p.kategori === 'Istirahat panjang' && p.status === 'disetujui' && String(p.tanggal_mulai).slice(0, 4) === tahun; });
  var jatah = panjang ? 0 : row ? num_(row.jatah) : !mulai || mulai.slice(0, 4) <= tahun ? settingAngka_('JATAH_CUTI_TAHUNAN') : 0;
  var terpakai = row ? num_(row.terpakai) : 0, menunggu = jumlah('menunggu'), batas = batasBawaan_(tahun);
  var bawaan = row && String(row.bawaan) !== '' && row.bawaan !== undefined ? num_(row.bawaan) : hitungBawaan_(k, tahun);
  if (bawaan && padaTgl > batas) bawaan = Math.min(bawaan, jumlah('disetujui', batas));   // yang tidak dipakai sampai batas menjadi hangus
  return { tahun: tahun, jatah: jatah, bawaan: bawaan, bawaanSampai: bawaan ? batas : '', terpakai: terpakai, sisa: Math.max(0, jatah + bawaan - terpakai), menunggu: menunggu,
    berhak: berhak, berhakMulai: mulai, tanpaTanggal: !mulai, istirahatPanjang: panjang };
}
/** baris saldo: dibuat saat pertama dipakai atau oleh pemicu harian */
function barisSaldo_(k, tahun) {
  var id = k.id + '_' + tahun, row = DB.get('Saldo_Cuti', id); if (row) return row;
  var jatah = settingAngka_('JATAH_CUTI_TAHUNAN');
  return DB.insert('Saldo_Cuti', [{ id: id, id_karyawan: k.id, tahun: String(tahun), jatah: jatah, terpakai: 0, bawaan: hitungBawaan_(k, tahun), sisa: jatah, catatan: '' }])[0];
}
function ubahSaldo_(k, tahun, delta) {
  var row = barisSaldo_(k, tahun), terpakai = Math.max(0, num_(row.terpakai) + delta);
  DB.update('Saldo_Cuti', row.id, { terpakai: terpakai, sisa: num_(row.jatah) + num_(row.bawaan) - terpakai });
  var depan = DB.get('Saldo_Cuti', k.id + '_' + (Number(tahun) + 1));                      // cuti Desember yang baru diputus bulan Januari
  if (depan && !depan.catatan) { var b = hitungBawaan_(k, Number(tahun) + 1); DB.update('Saldo_Cuti', depan.id, { bawaan: b, sisa: num_(depan.jatah) + b - num_(depan.terpakai) }); }
}
/** pemicu harian: siapkan baris saldo tahun berjalan bagi karyawan yang sudah berhak */
function siapkanSaldo_() {
  var n = 0;
  DB.all('Karyawan').forEach(function (k) {
    if (k.status !== 'aktif') return;
    var tgl = tanggal_(zonaKaryawan_(k)), th = tgl.slice(0, 4), mulai = mulaiHakCuti_(k);
    if (DB.get('Saldo_Cuti', k.id + '_' + th) || (mulai && mulai > tgl)) return;
    barisSaldo_(k, th); n++;
  });
  return n;
}

/* ---------- Cuti khusus ---------- */
var ALIAS_KATEGORI = { Duka: 'Duka keluarga inti' };                                       // nama kategori versi 1.0.x
function aturanCuti_(kategori) {
  kategori = ALIAS_KATEGORI[kategori] || kategori;
  var a = ATURAN_CUTI[kategori]; if (!a) return { satuan: 'kerja', owner: true };
  var o = Object.assign({}, a), ubah = parseJson_(setting_('CUTI_KHUSUS'), {})[kategori];
  if (a.maks && ubah) o.maks = Math.max(a.hukum || 1, num_(ubah, a.maks));                 // tidak pernah di bawah angka undang-undang
  return o;
}
function hakUndang_(kategori) { var a = aturanCuti_(kategori); return !!(a.dasar && !a.owner); }
function satuanHari_(p) { return p.jenis === 'cuti' && aturanCuti_(p.kategori).satuan === 'kalender' ? 'hari kalender' : 'hari kerja'; }
/** nama dokumen yang harus ada sebelum disetujui; '' bila tidak perlu */
function butuhLampiran_(p) {
  if (p.jenis === 'izin' && p.kategori === 'Sakit') return num_(p.durasi) >= settingAngka_('SAKIT_LAMPIRAN_HARI') ? 'Surat keterangan dokter' : '';
  return p.jenis === 'cuti' ? aturanCuti_(p.kategori).lampiran || '' : '';
}
function masaKerjaBulan_(k, tgl) { var m = String(k.tanggal_masuk || '').slice(0, 10); if (!tglValid_(m)) return null; var n = 0; while (n < 720 && tambahBulan_(m, n + 1) <= tgl) n++; return n; }
/** periksa aturan cuti selain Tahunan. Mengembalikan durasi; melempar galat bila melanggar. */
function periksaCutiKhusus_(k, kategori, mulai, selesai) {
  var a = aturanCuti_(kategori), punya = DB.all('Pengajuan').filter(function (x) { return x.id_karyawan === k.id && x.jenis === 'cuti' && (x.status === 'menunggu' || x.status === 'disetujui'); });
  wajib_(!a.jk || !k.jenis_kelamin || k.jenis_kelamin === a.jk, 'Cuti ' + kategori.toLowerCase() + ' tidak berlaku untuk data Anda. Bila data jenis kelamin keliru, minta HRD memperbaikinya.', { kategori: 'Tidak berlaku.' });
  var durasi = a.satuan === 'kalender' ? selesaiHari_(mulai, selesai) : hariKerjaAntara_(k, mulai, selesai);
  wajib_(durasi >= 1, 'Tanggal yang dipilih bukan hari kerja Anda.');
  if (a.bulan) wajib_(selesai <= tambahHari_(tambahBulan_(mulai, a.bulan), -1), 'Cuti ' + kategori.toLowerCase() + ' paling lama ' + a.bulan + ' bulan (sampai ' + tglIndo_(tambahHari_(tambahBulan_(mulai, a.bulan), -1)) + ').', { tanggal_selesai: 'Melebihi ' + a.bulan + ' bulan.' });
  if (a.maks) wajib_(durasi <= a.maks, 'Cuti ' + kategori.toLowerCase() + ' paling lama ' + a.maks + (a.satuan === 'kalender' ? ' hari kalender' : ' hari kerja') + ', pilihan Anda ' + durasi + '. Selebihnya ajukan sebagai cuti tahunan.', { tanggal_selesai: 'Maksimal ' + a.maks + ' hari.' });
  if (kategori === 'Perpanjangan melahirkan') wajib_(punya.some(function (x) { return x.kategori === 'Melahirkan' && tambahHari_(x.tanggal_selesai, 1) === mulai; }), 'Perpanjangan harus dimulai sehari setelah cuti melahirkan berakhir. Ajukan cuti melahirkan terlebih dahulu.', { tanggal_mulai: 'Tidak menyambung.' });
  if (a.masaKerja) {
    var bln = masaKerjaBulan_(k, mulai); wajib_(bln !== null, 'Tanggal masuk kerja Anda belum tercatat. Minta HRD melengkapinya dulu.');
    wajib_(bln >= a.masaKerja, 'Istirahat panjang berlaku setelah ' + (a.masaKerja / 12) + ' tahun bekerja terus-menerus (Anda: mulai ' + tglIndo_(tambahBulan_(String(k.tanggal_masuk).slice(0, 10), a.masaKerja)) + ').');
    var awal = tambahBulan_(String(k.tanggal_masuk).slice(0, 10), Math.floor(bln / a.masaKerja) * a.masaKerja);
    var pakai = punya.filter(function (x) { return x.kategori === kategori && x.tanggal_mulai >= awal; }).reduce(function (n, x) { return n + num_(x.durasi); }, 0);
    wajib_(pakai + durasi <= a.maks, 'Istirahat panjang untuk masa kerja ini sudah dipakai ' + pakai + ' dari ' + a.maks + ' hari.');
  }
  return durasi;
}

/* ---------- Lembur ----------
 * Hari kerja: paling lama 4 jam/hari dan 18 jam/minggu, butuh persetujuan pekerja (Pasal 116).
 * Hari istirahat/libur resmi: memakai tabel upah Pasal 125; batas 4/18 tidak berlaku kecuali LEMBUR_LIBUR_DIBATASI = ya. */
function jenisHariLembur_(k, tgl) {
  var j = jadwalKaryawan_(k, tgl); if (liburResmi_(tgl)) return 'libur';
  return !j || hariKerja_(j).indexOf(hariIso_(tgl)) > -1 ? 'kerja' : 'libur';
}
function polaMinggu_(k, tgl) { var j = jadwalDasar_(k, tgl); return j && hariKerja_(j).length >= 6 ? 6 : 5; }
/** jam upah = jam lembur × pengalinya. Dikalikan upah sejam (1/173 upah pokok + tunjangan tetap) oleh bagian penggajian. */
function jamUpah_(jam, jenisHari, pola) {
  var tabel = jenisHari === 'kerja' ? [[1, 1.5], [99, 2]] : pola === 6 ? [[7, 2], [1, 3], [3, 4]] : [[8, 2], [1, 3], [3, 4]], n = 0;
  tabel.forEach(function (x) { var pakai = Math.min(Math.max(jam, 0), x[0]); n += pakai * x[1]; jam -= pakai; });
  return Math.round(n * 100) / 100;
}
function maksLiburJam_(pola) { return pola === 6 ? 11 : 12; }
/** '' bila boleh; selain itu kalimat alasannya. status = pengajuan yang ikut dihitung */
function langgarLembur_(k, tgl, durasi, kecuali, status) {
  var hari = jenisHariLembur_(k, tgl), pola = polaMinggu_(k, tgl), ikut = settingYa_('LEMBUR_LIBUR_DIBATASI');
  if (hari === 'libur') { if (durasi > maksLiburJam_(pola)) return 'Lembur di hari libur paling lama ' + maksLiburJam_(pola) + ' jam.'; if (!ikut) return ''; }
  var maksH = settingAngka_('LEMBUR_MAKS_HARI'), maksM = settingAngka_('LEMBUR_MAKS_MINGGU'), sen = seninDari_(tgl), min = tambahHari_(sen, 6), h = 0, m = 0;
  DB.all('Pengajuan').forEach(function (x) {
    if (x.id_karyawan !== k.id || x.jenis !== 'lembur' || x.id === kecuali || status.indexOf(x.status) === -1 || x.tanggal_mulai < sen || x.tanggal_mulai > min) return;
    if (!ikut && jenisHariLembur_(k, x.tanggal_mulai) === 'libur') return;
    m += num_(x.durasi); if (x.tanggal_mulai === tgl) h += num_(x.durasi);
  });
  var b = function (n) { return String(Math.round(n * 10) / 10).replace('.', ','); };
  if (h + durasi > maksH + 0.001) return 'Lembur ' + tglIndo_(tgl) + ' menjadi ' + b(h + durasi) + ' jam. Batasnya ' + b(maksH) + ' jam per hari.';
  if (m + durasi > maksM + 0.001) return 'Lembur minggu ' + tglIndo_(sen) + ' – ' + tglIndo_(min) + ' menjadi ' + b(m + durasi) + ' jam. Batasnya ' + b(maksM) + ' jam per minggu.';
  return '';
}

/* ---------- Koreksi absen ---------- */
function batasKoreksi_(k, hariIni) {
  var maks = settingAngka_('KOREKSI_MAKS_HARI'), bulan = hariIni.slice(0, 7);
  var pakai = DB.all('Pengajuan').filter(function (p) { return p.id_karyawan === k.id && p.jenis === 'koreksi' && (p.status === 'menunggu' || p.status === 'disetujui') && String(p.created_at).slice(0, 7) === bulan; }).length;
  return { dari: maks > 0 ? tambahHari_(hariIni, -maks) : '', maksHari: maks, sisa: Math.max(0, settingAngka_('KOREKSI_MAKS_BULAN') - pakai), maksBulan: settingAngka_('KOREKSI_MAKS_BULAN') };
}
function rekamanSatuHari_(k, tgl) { return rekamanHari_(DB.all(tabAbsensi_(tgl)).filter(function (r) { return r.id_karyawan === k.id && r.tanggal === tgl; }))[k.id + '|' + tgl] || {}; }
function tsKoreksi_(k, tgl, jenis, jam) {                    // jam pulang shift malam jatuh di tanggal berikutnya
  var j = jadwalPada_(k, tgl, null), m = jamMenit_(jam), esok = jenis === 'pulang' && j.ada && j.lintas && m <= jamMenit_(j.jam_pulang) + 720 && m < jamMenit_(j.jam_masuk);
  return epochDari_(esok ? tambahHari_(tgl, 1) : tgl, menitKeJam_(m), zonaKaryawan_(k));
}
function nilaiAbsen_(k, tgl, jenis, ts) {
  var j = jadwalPada_(k, tgl, setLibur_()), b = batasKerja_(k, tgl, j);   // batas sudah memperhitungkan izin per jam
  if (jenis === 'masuk' && j.ada && j.kerja && ts > b.masuk + j.toleransi * 60000) return { status: 'terlambat', telat: Math.ceil((ts - b.masuk) / 60000) };
  if (jenis === 'pulang' && j.ada && j.kerja && ts < b.pulang) return { status: 'pulang_cepat', telat: 0 };
  return { status: 'valid', telat: 0 };
}
/** periksa jam koreksi terhadap rekaman yang ada → { masuk?, pulang? } (epoch), atau galat */
function periksaKoreksi_(k, tgl, jm, jp) {
  wajib_(jm || jp, 'Isi jam masuk, jam pulang, atau keduanya.', { jam_masuk: 'Isi salah satu.' });
  wajib_(!jm || jamMenit_(jm) !== null, 'Format jam masuk HH:MM.', { jam_masuk: 'Format HH:MM.' }); wajib_(!jp || jamMenit_(jp) !== null, 'Format jam pulang HH:MM.', { jam_pulang: 'Format HH:MM.' });
  var ada = rekamanSatuHari_(k, tgl), o = {}; if (jm) o.masuk = tsKoreksi_(k, tgl, 'masuk', jm); if (jp) o.pulang = tsKoreksi_(k, tgl, 'pulang', jp);
  var m = o.masuk || (ada.masuk ? num_(ada.masuk.ts) : 0), pl = o.pulang || (ada.pulang ? num_(ada.pulang.ts) : 0);
  wajib_(m, 'Belum ada absen masuk pada ' + tglIndo_(tgl) + '. Isi juga jam masuknya.', { jam_masuk: 'Wajib diisi.' });
  wajib_(!pl || pl > m, 'Jam pulang harus setelah jam masuk.', { jam_pulang: 'Harus setelah jam masuk.' });
  wajib_(Math.max(o.masuk || 0, o.pulang || 0) <= Date.now(), 'Jam yang diisi belum terjadi.');
  return o;
}
/** tulis hasil koreksi: rekaman lama ditandai 'diganti' (tetap tersimpan), rekaman baru bermetode KOREKSI */
function terapkanKoreksi_(ctx, k, tgl, ts, alasan) {
  var tab = tabAbsensi_(tgl), ada = rekamanSatuHari_(k, tgl), tz = zonaKaryawan_(k), lama = {}, baru = {};
  ['masuk', 'pulang'].forEach(function (jenis) {
    if (!ts[jenis]) return;
    var x = ada[jenis], n = nilaiAbsen_(k, tgl, jenis, ts[jenis]), waktu = fmt_(new Date(ts[jenis]), tz, 'yyyy-MM-dd HH:mm:ss');
    if (x) {
      lama[jenis] = String(x.waktu_server).slice(0, 16) + ' (' + x.status + ', ' + x.metode + ')';
      DB.update(tab, x.id, { status: 'diganti', catatan: [x.catatan, 'Digantikan koreksi oleh ' + ctx.me.nama].filter(String).join(' | ') });
      DB.all('Log_Kecurigaan').filter(function (l) { return l.id_absensi === x.id && l.status_tindak_lanjut === 'baru'; }).forEach(function (l) {
        DB.update('Log_Kecurigaan', l.id, { status_tindak_lanjut: 'dikoreksi', ditinjau_oleh: ctx.me.id, catatan_tinjau: 'Absen dikoreksi: ' + alasan, waktu_tinjau: waktu_() });
      });
    } else lama[jenis] = '-';
    DB.insert(tab, [{ id_karyawan: k.id, tanggal: tgl, jenis: jenis, waktu_server: waktu, ts: ts[jenis], waktu_klien: '', lat: '', lng: '', akurasi_gps: '', jarak_ke_kantor: '', id_cabang: k.id_cabang, skor_wajah: '',
      status_liveness: '', id_perangkat: '', link_foto: '', status: n.status, status_dasar: n.status, telat_menit: n.telat, skor_risiko: 0, sinyal: '', metode: 'KOREKSI', id_petugas: ctx.me.id, client_id: '',
      catatan: 'Koreksi: ' + alasan, ditinjau_oleh: ctx.me.id }]);
    baru[jenis] = waktu.slice(0, 16) + ' (' + n.status + ')';
  });
  return { lama: lama, baru: baru };
}

function hariKerjaAntara_(k, dari, sampai) {
  var libur = setLibur_(); return rentangTanggal_(dari, sampai).filter(function (t) { return jadwalPada_(k, t, libur).kerja; }).length;
}
/** 'jam' = izin per jam: satu tanggal, durasi dalam jam */
function durasiJam_(mulai, selesai) { var a = jamMenit_(mulai), b = jamMenit_(selesai); if (a === null || b === null) return 0; if (b <= a) b += 1440; return Math.round((b - a) / 6) / 10; }
function perluOwner_(p) {
  if (p.jenis === 'cuti') return !!aturanCuti_(p.kategori).owner && num_(p.durasi) > settingAngka_('OWNER_AMBANG_CUTI_HARI');
  if (p.jenis === 'lembur') return num_(p.durasi) > settingAngka_('OWNER_AMBANG_LEMBUR_JAM');
  return false;
}
function managerDari_(k) {
  if (k.id_atasan) { var a = DB.get('Karyawan', k.id_atasan); if (a && a.status === 'aktif' && a.id !== k.id) return a; }
  var d = DB.get('Departemen', k.id_departemen);
  if (d && d.id_manager && d.id_manager !== k.id) { var m = DB.get('Karyawan', d.id_manager); if (m && m.status === 'aktif') return m; }
  return null;
}
function kelolaKaryawan_(me, k) {                            // manager langsung / manager departemen
  if (!k) return false;
  if (k.id_atasan === me.id) return true;
  var d = DB.get('Departemen', k.id_departemen); return !!(d && d.id_manager === me.id);
}
function bolehPutus_(me, p, lingkup) {
  if (p.status !== 'menunggu' || p.id_karyawan === me.id) return false;
  var k = DB.get('Karyawan', p.id_karyawan); if (!k) return false;
  if (p.jenis === 'tukar') {                                 // menyangkut dua orang: yang memutuskan harus memegang keduanya, dan bukan salah satunya
    if (p.id_rekan === me.id) return false;
    var r = DB.get('Karyawan', p.id_rekan); if (r && me.role === 'MANAGER' && !kelolaKaryawan_(me, r)) return false;
    if (r && me.role !== 'MANAGER' && me.role !== 'SUPERADMIN' && me.role !== 'OWNER' && !(lingkup || cakupan_(me))(r)) return false;
  }
  if (num_(p.tahap, 1) >= 2) return me.role === 'OWNER' || me.role === 'SUPERADMIN';
  if (me.role === 'SUPERADMIN' || me.role === 'OWNER') return true;
  if (me.role === 'HRD') return (lingkup || cakupan_(me))(k);
  if (me.role === 'MANAGER') return kelolaKaryawan_(me, k);
  return levelFitur_(me, p.nominal !== undefined ? 'klaim' : 'persetujuan') === 'crud' && (lingkup || cakupan_(me))(k);
}
function periodeTeks_(p) {
  if (p.jenis === 'tukar') return hariTukar_(p).map(function (h, i, d) { return i < d.length - 1 ? tglIndo_(h[0]).replace(/ \d{4}$/, '') : tglIndo_(h[0]); }).join(' dan ') + ' dengan ' + (namaRef_('Karyawan', p.id_rekan) || 'rekan yang sudah tidak terdaftar');
  if (p.jenis === 'lembur' || p.jenis === 'jam') return tglIndo_(p.tanggal_mulai) + ' ' + p.jam_mulai + '–' + p.jam_selesai;
  if (p.jenis === 'koreksi') return tglIndo_(p.tanggal_mulai) + ': ' + [p.jam_mulai ? 'masuk ' + p.jam_mulai : '', p.jam_selesai ? 'pulang ' + p.jam_selesai : ''].filter(String).join(', ');
  return p.tanggal_mulai === p.tanggal_selesai ? tglIndo_(p.tanggal_mulai) : tglIndo_(p.tanggal_mulai) + ' – ' + tglIndo_(p.tanggal_selesai);
}
var BULAN_ID = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
function tglIndo_(t) { t = String(t || ''); return t.length >= 10 ? (+t.slice(8, 10)) + ' ' + BULAN_ID[+t.slice(5, 7) - 1] + ' ' + t.slice(0, 4) : t; }
function labelJenis_(j) { return { izin: 'Izin', cuti: 'Cuti', lembur: 'Lembur', koreksi: 'Koreksi absen', jam: 'Izin per jam', tukar: 'Tukar shift' }[j] || j; }
/* ---------- Lama menunggu keputusan ---------- */
/** hari kerja orang o menurut jadwalnya (tanpa jadwal: Senin–Jumat), di luar hari libur */
function hariKerjaOrang_(o, tgl, libur) { if (libur[tgl]) return false; var j = o ? jadwalKaryawan_(o, tgl) : null; return (j ? hariKerja_(j) : [1, 2, 3, 4, 5]).indexOf(hariIso_(tgl)) > -1; }
/** bahan yang dipakai bersama saat menghitung banyak pengajuan */
function bahanTunggu_() {
  var w = {}; DB.all('Riwayat_Persetujuan').forEach(function (r) { if (String(r.waktu) > (w[r.id_pengajuan] || '')) w[r.id_pengajuan] = String(r.waktu); });
  return { hari: tanggal_(), libur: setLibur_(), terakhir: w, kerja: {}, me: {} };
}
/** Pengajuan atau klaim x yang masih menunggu: atasan yang harus memutuskan (null = HRD), owner = sudah di tahap Owner, dan sudah berapa hari kerja sejak langkah terakhir.
 *  Atasan tanpa hak memutuskan (misalnya haknya dicabut di Hak akses) dianggap tidak ada, jadi HRD yang diingatkan. */
function tungguPutusan_(x, b) {
  var k = DB.get('Karyawan', x.id_karyawan), owner = num_(x.tahap, 1) >= 2, a = owner || x.cicilan !== undefined ? null : managerDari_(k), n = 0, i = 0;      // pinjaman (punya kolom cicilan) tidak lewat atasan
  if (a) { var me = b.me[a.id] = b.me[a.id] || meDari_(a); if (levelFitur_(me, x.jenis ? 'persetujuan' : 'klaim') !== 'crud' || !bolehPutus_(me, x)) a = null; }
  var sejak = String(b.terakhir[x.id] || x.created_at || b.hari).slice(0, 10), batas = tambahHari_(b.hari, -90), t = sejak < batas ? batas : sejak;     // cukup 90 hari ke belakang
  for (t = tambahHari_(t, 1); t <= b.hari && i < 100; t = tambahHari_(t, 1), i++) { var key = (a ? a.id : '') + '|' + t; if (b.kerja[key] === undefined) b.kerja[key] = hariKerjaOrang_(a, t, b.libur); if (b.kerja[key]) n++; }
  return { atasan: a, owner: owner, sejak: sejak, hari: n, tertahan: n >= (settingAngka_('SETUJU_HRD_HARI') || 3) };
}
/** untuk layar: berapa hari kerja, siapa yang ditunggu, dan apakah sudah terlalu lama */
function ringkasTunggu_(x, b) { var w = tungguPutusan_(x, b); return { hari: w.hari, siapa: w.owner ? 'Owner' : w.atasan ? w.atasan.nama : 'HRD', lama: w.tertahan }; }
function ringkasPengajuan_(p, me, lingkup) {
  var k = DB.get('Karyawan', p.id_karyawan) || {}, d = DB.get('Departemen', k.id_departemen), pj = DB.get('Karyawan', p.id_penyetuju);
  var riw = DB.all('Riwayat_Persetujuan').filter(function (r) { return r.id_pengajuan === p.id; }).sort(function (a, b) { return a.waktu < b.waktu ? -1 : 1; })
    .map(function (r) { var o = DB.get('Karyawan', r.id_penyetuju); return { tahap: num_(r.tahap), oleh: o ? o.nama : r.id_penyetuju ? '-' : 'Sistem', keputusan: r.keputusan, waktu: r.waktu, catatan: r.catatan }; });
  var perlu = p.status === 'menunggu' || p.status === 'disetujui' ? butuhLampiran_(p) : '';
  var o = { satuan: satuanHari_(p), butuhLampiran: perlu && !p.lampiran ? perlu : '', hak: p.jenis === 'cuti' && hakUndang_(p.kategori) ? aturanCuti_(p.kategori).dasar : '', id: p.id, id_karyawan: p.id_karyawan, nama: k.nama || '-', nik: k.nik || '', departemen: d ? d.nama : '', jenis: p.jenis, kategori: p.kategori,
    mulai: p.tanggal_mulai, selesai: p.tanggal_selesai, jam_mulai: p.jam_mulai, jam_selesai: p.jam_selesai, durasi: num_(p.durasi), alasan: p.alasan, lampiran: p.lampiran ? 1 : 0,
    status: p.status, tahap: num_(p.tahap, 1), perluOwner: perluOwner_(p), penyetuju: pj ? pj.nama : '', keputusan_pada: p.tanggal_keputusan, catatan: p.catatan_penyetuju,
    dibuat: p.created_at, periode: periodeTeks_(p), riwayat: riw, bisa: me ? bolehPutus_(me, p, lingkup) : false };
  if (p.jenis === 'tukar') { var rk = DB.get('Karyawan', p.id_rekan) || {}; o.jabatan = k.jabatan || ''; o.rekan = { id: p.id_rekan, nama: rk.nama || '-', jabatan: rk.jabatan || '' }; o.hari = rinciTukar_(p); }
  return o;
}

/* ---------- Kalender cuti tim ----------
 * Hanya untuk atasan, HRD, Owner, dan Super Admin. Karyawan tidak melihat cuti rekannya. Sifatnya memberi tahu: tidak pernah menolak cuti sendiri.
 * Yang dihitung "tidak masuk" hanya hari yang memang harus dikerjakan orang itu menurut jadwalnya. Izin per jam tidak dihitung, karena orangnya tetap masuk. */
var CUTI_PRIBADI = ['Haid', 'Keguguran', 'Istri keguguran'];        // di kalender cukup tertulis "Cuti khusus"
function labelCuti_(x) {
  if (CUTI_PRIBADI.indexOf(x.kategori) > -1) return 'Cuti khusus';
  return x.kategori === 'Dinas luar' ? x.kategori : (x.jenis === 'izin' ? 'Izin ' : 'Cuti ') + String(x.kategori).toLowerCase();
}
/** izin & cuti sehari penuh yang disetujui atau masih menunggu dan menyentuh rentang ini, per karyawan */
function cutiRentang_(dari, sampai) {
  var m = {};
  DB.all('Pengajuan').forEach(function (x) {
    if ((x.jenis !== 'izin' && x.jenis !== 'cuti') || (x.status !== 'disetujui' && x.status !== 'menunggu') || x.tanggal_selesai < dari || x.tanggal_mulai > sampai) return;
    (m[x.id_karyawan] = m[x.id_karyawan] || []).push({ id: x.id, mulai: x.tanggal_mulai, selesai: x.tanggal_selesai, label: labelCuti_(x), status: x.status });
  });
  return m;
}
/** cuti yang berlaku pada tanggal t. Bila ada dua, yang sudah disetujui didahulukan */
function cutiPada_(daftar, t) { var h = (daftar || []).filter(function (c) { return c.mulai <= t && c.selesai >= t; }); return h.filter(function (c) { return c.status === 'disetujui'; })[0] || h[0] || null; }
/** apakah k seharusnya bekerja pada tanggal t. Tanpa jadwal tetap: Senin sampai Jumat; akun pengelola tanpa jadwal hanya dihitung saat ia cuti */
function wajibMasuk_(k, t, libur, c) {
  if (!kerjaSaat_(k, t)) return false; var j = jadwalKaryawan_(k, t); if (j) return !libur[t] && hariKerja_(j).indexOf(hariIso_(t)) > -1;   // sama dengan jadwalPada_().kerja, tanpa menghitung jam dan zona waktu
  return hariIso_(t) < 6 && !libur[t] && (!!c || (k.role !== 'SUPERADMIN' && k.role !== 'OWNER'));
}
/**
 * Keterangan untuk penyetuju: siapa lagi di tim k yang tidak masuk selama pengajuan x. Tim = departemen yang sama di cabang yang sama, atau seluruh cabang bila k tanpa departemen.
 * Angkanya diambil dari hari yang paling sedikit orangnya. Nama rekan di luar cakupan penyetuju tidak dibuka, hanya jumlahnya (lain).
 */
function timCuti_(x, k, me, lingkup, bahan) {
  bahan.cuti = bahan.cuti || cutiRentang_('', '9999-12-31'); bahan.libur = bahan.libur || setLibur_(); bahan.tim = bahan.tim || {};
  var kunci = k.id_cabang + '|' + (k.id_departemen || ''), tim = bahan.tim[kunci] = bahan.tim[kunci] || DB.all('Karyawan').filter(function (o) { return o.status === 'aktif' && o.id_cabang === k.id_cabang && (!k.id_departemen || o.id_departemen === k.id_departemen); });
  var hasil = { tim: namaRef_(k.id_departemen ? 'Departemen' : 'Cabang', k.id_departemen || k.id_cabang), dept: k.id_departemen || '', cabang: k.id_cabang, tgl: '', kerja: 0, absen: 0, tunggu: 0, ramai: false, rekan: [], lebih: 0, lain: 0 }, ada = {}, urut = [];
  var rekan = tim.filter(function (o) { return o.id !== k.id && (bahan.cuti[o.id] || []).some(function (c) { return c.mulai <= x.tanggal_selesai && c.selesai >= x.tanggal_mulai; }); });
  rentangTanggal_(x.tanggal_mulai, x.tanggal_selesai).forEach(function (t) {
    if (hasil.tgl && !rekan.length) return;                         // tidak ada yang bertumpuk: cukup jumlah orang di hari kerja pertama
    if (!wajibMasuk_(k, t, bahan.libur, x)) return;
    var absen = 0, tunggu = 0;
    rekan.forEach(function (o) {
      var c = cutiPada_(bahan.cuti[o.id], t); if (!c || !wajibMasuk_(o, t, bahan.libur, c)) return;
      if (c.status === 'disetujui') absen++; else tunggu++;
      var a = ada[c.id]; if (!a) { a = ada[c.id] = { o: o, mulai: t, tunggu: c.status === 'disetujui' ? 0 : 1 }; urut.push(a); } a.selesai = t;
    });
    if (hasil.tgl && (absen < hasil.absen || (absen === hasil.absen && tunggu <= hasil.tunggu))) return;
    hasil.tgl = t; hasil.absen = absen; hasil.tunggu = tunggu;
  });
  if (hasil.tgl) {                                                 // jumlah orang dihitung sekali saja per tim dan tanggal: satu tim bisa ratusan orang
    var kt = kunci + '|' + hasil.tgl, ids = bahan.hadir = bahan.hadir || {}; if (!ids[kt]) { ids[kt] = {}; tim.forEach(function (o) { if (wajibMasuk_(o, hasil.tgl, bahan.libur, cutiPada_(bahan.cuti[o.id], hasil.tgl))) ids[kt][o.id] = 1; }); }
    hasil.kerja = Object.keys(ids[kt]).length + (ids[kt][k.id] ? 0 : 1);
  }
  urut.sort(function (a, b) { return a.tunggu - b.tunggu || (a.mulai < b.mulai ? -1 : a.mulai > b.mulai ? 1 : a.o.nama < b.o.nama ? -1 : 1); }).forEach(function (a) {
    if (lingkup(a.o) || kelolaKaryawan_(me, a.o)) hasil.rekan.push({ nama: a.o.nama, mulai: a.mulai, selesai: a.selesai, tunggu: a.tunggu }); else hasil.lain++;
  });
  hasil.lebih = Math.max(0, hasil.rekan.length - 8); hasil.rekan = hasil.rekan.slice(0, 8);   // layar cukup 8 nama; selengkapnya di kalender
  hasil.ramai = hasil.absen > 0 && (hasil.absen + 1) * 2 >= hasil.kerja;
  return hasil;
}

/* ---------- Tukar shift ----------
 * Dua bentuk. 'Tukar shift': tanggal yang sama, keduanya bekerja, jamnya berbeda. 'Tukar hari': rekannya libur di tanggal itu, lalu diganti di tanggal lain
 * saat pemohon libur dan rekannya bekerja. Keduanya menjaga jumlah hari kerja masing-masing, jadi upah tidak berubah.
 * Alur: pemohon → rekan (menunggu_rekan) → atasan yang memegang keduanya, atau HRD (menunggu) → disetujui. Sebelum itu jadwal siapa pun belum berubah.
 * Aturannya diperiksa tiga kali: saat diajukan, saat rekan menjawab, dan saat diputuskan. */
var TUKAR_DEPAN = 31, TUKAR_JARAK = 14, TUKAR_AKTIF = ['menunggu_rekan', 'menunggu', 'disetujui'];
var HARI_ID = ['', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];
function hariTgl_(t) { return HARI_ID[hariIso_(t)] + ' ' + tglIndo_(t); }
function hariTukar_(x) { return parseJson_(x.tukar, []) || []; }
function menitShift_(j) { var a = jamMenit_(j.jam_masuk), b = jamMenit_(j.jam_pulang); return [a, b > a ? b : b + 1440]; }
function jamShift_(j) { return menitKeJam_(jamMenit_(j.jam_masuk)) + '–' + menitKeJam_(jamMenit_(j.jam_pulang)); }
function masukKerja_(j, tgl, libur) { return !!j && !libur[tgl] && hariKerja_(j).indexOf(hariIso_(tgl)) > -1; }
function lamaTeks_(m) { var j = Math.floor(m / 60), s = m % 60; return (j || !s ? j + ' jam' : '') + (j && s ? ' ' : '') + (s ? s + ' menit' : ''); }
/** akunnya aktif dan pada tanggal itu ia memang sudah atau masih bekerja */
function kerjaSaat_(o, t) { return !!o && o.status === 'aktif' && !(tglValid_(String(o.tanggal_keluar || '').slice(0, 10)) && t > String(o.tanggal_keluar).slice(0, 10)) && !(tglValid_(String(o.tanggal_masuk || '').slice(0, 10)) && t < String(o.tanggal_masuk).slice(0, 10)); }
/** rekan yang boleh diajak bertukar menurut Pengaturan. Karyawan contoh dan karyawan asli tidak pernah dicampur. Akun pengelola (Super Admin, Owner) tidak ikut bertukar. */
function rekanTukar_(k) {
  var luas = setting_('TUKAR_CAKUPAN'), kelola = function (o) { return o.role === 'SUPERADMIN' || o.role === 'OWNER'; }; if (kelola(k)) return [];
  return DB.all('Karyawan').filter(function (o) {
    return o.id !== k.id && o.status === 'aktif' && !kelola(o) && o.id_cabang === k.id_cabang && (luas === 'cabang' || o.id_departemen === k.id_departemen) &&
      (luas !== 'jabatan' || String(o.jabatan || '').trim().toLowerCase() === String(k.jabatan || '').trim().toLowerCase()) && penandaContoh_(o) === penandaContoh_(k);
  });
}
function kuotaTukar_(k, hariIni) {
  var maks = settingAngka_('TUKAR_MAKS_BULAN'), bulan = hariIni.slice(0, 7);
  var pakai = DB.all('Pengajuan').filter(function (p) { return p.id_karyawan === k.id && p.jenis === 'tukar' && TUKAR_AKTIF.indexOf(p.status) > -1 && String(p.created_at).slice(0, 7) === bulan; }).length;
  return { maks: maks, sisa: Math.max(0, maks - pakai) };
}
/** untuk layar: aktif hanya bila ada rekan yang shift-nya berbeda, supaya kantor dengan satu jam kerja tidak melihat pilihan yang tidak ada gunanya */
function infoTukar_(k) {
  if (!settingYa_('TUKAR_SHIFT')) return { aktif: false };
  var hari = tanggal_(zonaKaryawan_(k)), saya = penempatanJadwal_(k, hari), q = kuotaTukar_(k, hari), geser = function (o, p) { return p.rotasi.length > 0 || rencanaJadwal_(o).length > 0; }, beda = geser(k, saya);
  var ada = !!(saya.id_jadwal || beda) && rekanTukar_(k).some(function (o) { var p = penempatanJadwal_(o, hari); return (p.id_jadwal || p.rotasi.length) && (beda || p.id_jadwal !== saya.id_jadwal || geser(o, p)); });
  var awal = '', libur = ada ? setLibur_() : {}; for (var i = 1; ada && !awal && i <= 14; i++) { var t = tambahHari_(hari, i); if (masukKerja_(jadwalKaryawan_(k, t), t, libur)) awal = t; }                 // hari kerja terdekat, supaya formulir tidak dibuka di hari libur
  return { aktif: ada, sisa: q.sisa, maks: q.maks, sepekan: settingYa_('TUKAR_SEPEKAN'), dari: hari, sampai: tambahHari_(hari, TUKAR_DEPAN), awal: awal };
}
/** bahan bersama, supaya puluhan rekan bisa diperiksa tanpa membaca tab berulang-ulang */
function bahanTukar_(kecuali) {
  var b = { libur: setLibur_(), jeda: settingAngka_('TUKAR_JEDA_JAM') * 60, sepekan: settingYa_('TUKAR_SEPEKAN'), kecuali: kecuali || '', sibuk: {} }, dari = tambahHari_(tanggal_(), -2);
  var catat = function (id, x) { (b.sibuk[id] = b.sibuk[id] || []).push(x); };
  DB.all('Pengajuan').forEach(function (x) {
    if (TUKAR_AKTIF.indexOf(x.status) === -1 || x.jenis === 'koreksi' || x.tanggal_selesai < dari) return;
    catat(x.id_karyawan, x); if (x.jenis === 'tukar' && x.status !== 'menunggu_rekan') catat(x.id_rekan, x);       // sekadar diajak belum menghalangi ajakan lain
  });
  return b;
}
/** pengajuan lain milik orang o yang mengenai tanggal t */
function sibukTukar_(o, t, bh) {
  return (bh.sibuk[o.id] || []).filter(function (x) { return x.id !== bh.kecuali && (x.jenis === 'tukar' ? hariTukar_(x).some(function (h) { return h[0] === t && !h[3]; }) : x.tanggal_mulai <= t && x.tanggal_selesai >= t); })[0] || null;
}
function pesanSibuk_(o, t, x, lihat) {
  if (x.jenis === 'tukar') return 'Shift ' + (o.id === lihat ? 'Anda' : o.nama) + ' pada ' + hariTgl_(t) + (x.status === 'disetujui' ? ' sudah ditukar.' : ' sedang diajukan untuk ditukar.');
  if (o.id === lihat || lihat === null) return (o.id === lihat ? 'Anda' : o.nama) + ' punya pengajuan ' + labelJenis_(x.jenis).toLowerCase() + ' pada ' + hariTgl_(t) + '.';
  return o.nama + ' tidak bisa bertukar pada ' + hariTgl_(t) + '.';                                                                      // rekan tidak perlu tahu bahwa ia sedang cuti atau sakit
}
/** '' bila boleh, selain itu kalimat alasannya. hari = [[tanggal, id jadwal a, id jadwal b]]. lihat = id orang yang membacanya, null = atasan atau HRD */
function langgarTukar_(a, b, hari, bh, lihat) {
  if (!a || !b || a.status !== 'aktif' || b.status !== 'aktif') return 'Salah satu karyawan sudah tidak aktif.';
  if (a.id_cabang !== b.id_cabang) return 'Kedua karyawan sudah tidak di cabang yang sama.';
  var tz = zonaKaryawan_(a), hariIni = tanggal_(tz), berubah = 'Jadwal salah satu karyawan sudah berubah sejak pengajuan ini dibuat. Ajukan lagi dengan jadwal yang baru.', arah = [], i, t;
  var sebut = function (o) { return o.id === lihat ? 'Anda' : o.nama; }, dua = [a, b];
  for (i = 0; i < hari.length; i++) {
    t = hari[i][0]; var ja = jadwalDasar_(a, t), jb = jadwalDasar_(b, t);
    if (!ja || !jb || ja.id !== hari[i][1] || jb.id !== hari[i][2]) return berubah;
    if (bh.libur[t]) return hariTgl_(t) + ' hari libur (' + bh.libur[t] + '), jadi tidak bisa ditukar.';
    var ka = masukKerja_(ja, t, bh.libur), kb = masukKerja_(jb, t, bh.libur); if (hari.length === 1 ? !(ka && kb) : ka === kb) return berubah; arah.push(ka);
    if (t < hariIni) return hariTgl_(t) + ' sudah lewat.';
    if (t === hariIni) {
      var mulai = Math.min(ka ? menitShift_(ja)[0] : 1440, kb ? menitShift_(jb)[0] : 1440); if (Date.now() >= epochDari_(t, menitKeJam_(mulai), tz)) return 'Shift ' + hariTgl_(t) + ' sudah dimulai pukul ' + menitKeJam_(mulai) + '.';
      if (dua.some(function (o) { return rekamanSatuHari_(o, t).masuk; })) return 'Salah satu sudah absen masuk hari ini.';
    }
    for (var n = 0; n < 2; n++) {
      if (!kerjaSaat_(dua[n], t)) return sebut(dua[n]) + ' tidak bekerja lagi pada ' + hariTgl_(t) + '.';
      var s = sibukTukar_(dua[n], t, bh); if (s) return pesanSibuk_(dua[n], t, s, lihat);
    }
  }
  if (hari.length > 1 && arah[0] === arah[1]) return berubah;
  var ganti = function (o, tgl) { for (var x = 0; x < hari.length; x++) if (hari[x][0] === tgl) return jadwalId_(hari[x][o === a ? 2 : 1], tgl); return jadwalKaryawan_(o, tgl); };
  var jeda = function (p, tp, q, tq) { return masukKerja_(p, tp, bh.libur) && masukKerja_(q, tq, bh.libur) ? 1440 + menitShift_(q)[0] - menitShift_(p)[1] : null; };
  for (n = 0; n < 2; n++) for (i = 0; i < hari.length; i++) for (var d = -1; d < 1; d++) {                                                     // shift sehari sebelum dan sesudahnya
    var t1 = tambahHari_(hari[i][0], d), t2 = tambahHari_(t1, 1), p = ganti(dua[n], t1), q = ganti(dua[n], t2), j = jeda(p, t1, q, t2), dulu = jeda(jadwalKaryawan_(dua[n], t1), t1, jadwalKaryawan_(dua[n], t2), t2);
    if (j !== null && j < bh.jeda && (dulu === null || j < dulu)) return (j > 0 ? 'Jeda istirahat ' + sebut(dua[n]) + ' hanya ' + lamaTeks_(j) : 'Shift ' + sebut(dua[n]) + ' bertumpuk') + ': ' + jamShift_(p) + ' pada ' + hariTgl_(t1) + ', lalu ' + jamShift_(q) + ' keesokan harinya. Paling sedikit ' + lamaTeks_(bh.jeda) + '.';
  }
  if (hari.length > 1 && seninDari_(hari[0][0]) !== seninDari_(hari[1][0])) for (n = 0; n < 2; n++) for (i = 0; i < 2; i++) {                         // tiap minggu tetap ada hari istirahat
    var sen = seninDari_(hari[i][0]), baru = 0, lama = 0; for (d = 0; d < 7; d++) { t = tambahHari_(sen, d); if (masukKerja_(ganti(dua[n], t), t, bh.libur)) baru++; if (masukKerja_(jadwalKaryawan_(dua[n], t), t, bh.libur)) lama++; }
    if (baru === 7 && lama < 7) return sebut(dua[n]) + ' jadi bekerja 7 hari tanpa istirahat pada minggu ' + tglIndo_(sen) + ' – ' + tglIndo_(tambahHari_(sen, 6)) + '.';
  }
  return '';
}
/** tanggal pengganti yang boleh dipilih */
function rentangGanti_(t, hariIni, bh) {
  var r = bh.sepekan ? [seninDari_(t), tambahHari_(seninDari_(t), 6)] : [tambahHari_(t, -TUKAR_JARAK), tambahHari_(t, TUKAR_JARAK)];
  return [r[0] < hariIni ? hariIni : r[0], r[1]];
}
/** susun pertukaran antara a (pemohon) dan b → { kategori, hari }, atau { galat, kolom } */
function susunTukar_(a, b, t, ganti, bh) {
  var ja = jadwalDasar_(a, t), jb = jadwalDasar_(b, t); if (!ja || !jb) return { galat: (ja ? b.nama : 'Anda') + ' tidak punya jadwal shift pada ' + hariTgl_(t) + '.', kolom: ja ? 'id_rekan' : 'tanggal' };
  if (!masukKerja_(ja, t, bh.libur)) return { galat: 'Anda libur pada ' + hariTgl_(t) + '. Pilih tanggal saat Anda bekerja.', kolom: 'tanggal' };
  if (masukKerja_(jb, t, bh.libur)) return jamShift_(ja) === jamShift_(jb) ? { galat: 'Jam kerja Anda dan ' + b.nama + ' pada ' + hariTgl_(t) + ' sama.', kolom: 'id_rekan', sama: true } : { kategori: 'Tukar shift', hari: [[t, ja.id, jb.id]] };
  var r = rentangGanti_(t, tanggal_(zonaKaryawan_(a)), bh), k = 'tanggal_ganti'; if (!tglValid_(ganti)) return { galat: b.nama + ' libur pada ' + hariTgl_(t) + '. Pilih tanggal penggantinya.', kolom: k };
  if (ganti === t || ganti < r[0] || ganti > r[1]) return { galat: 'Tanggal pengganti harus antara ' + tglIndo_(r[0]) + ' dan ' + tglIndo_(r[1]) + (bh.sepekan ? ', di minggu yang sama' : '') + '.', kolom: k };
  var ja2 = jadwalDasar_(a, ganti), jb2 = jadwalDasar_(b, ganti);
  if (!masukKerja_(jb2, ganti, bh.libur)) return { galat: b.nama + ' juga libur pada ' + hariTgl_(ganti) + '.', kolom: k };
  if (!ja2 || masukKerja_(ja2, ganti, bh.libur)) return { galat: 'Anda sudah bekerja pada ' + hariTgl_(ganti) + '. Pilih tanggal saat Anda libur.', kolom: k };
  return { kategori: 'Tukar hari', hari: [[t, ja.id, jb.id], [ganti, ja2.id, jb2.id]].sort(function (p, q) { return p[0] < q[0] ? -1 : 1; }) };
}
/** per tanggal: jadwal semula pemohon (a) dan rekan (b). Setelah bertukar, keduanya saling menempati. */
function rinciTukar_(x) {
  var libur = setLibur_(), satu = function (id, t) { var j = jadwalId_(id, t); return { kerja: masukKerja_(j, t, libur), shift: j ? j.nama_shift : '-', jam: j ? jamShift_(j) : '' }; };
  return hariTukar_(x).map(function (h) { return { tgl: h[0], a: satu(h[1], h[0]), b: satu(h[2], h[0]), batal: h[3] ? 1 : 0 }; });
}
/** jadwal satu orang setelah bertukar, dalam kalimat. sisi: 0 = pemohon, 1 = rekan */
function kalimatTukar_(x, sisi) {
  var s = function (j) { return j.kerja ? j.shift + ' ' + j.jam : 'libur'; };
  return rinciTukar_(x).map(function (h) { var lama = sisi ? h.b : h.a, baru = sisi ? h.a : h.b; return hariTgl_(h.tgl) + ': Anda ' + (baru.kerja ? 'masuk ' : '') + s(baru) + ' (semula ' + s(lama) + ').'; }).join('\n');
}
function tglTukar_(x) { return hariTukar_(x).map(function (h) { return tglIndo_(h[0]); }).join(' dan '); }
/** kabar yang menyangkut shift hari ini atau besok tidak ditahan jam tenang */
function segeraTukar_(x) { return hariTukar_(x).some(function (h) { return h[0] <= tambahHari_(tanggal_(), 1); }); }
/** sisi = [0, 1]: siapa yang diberi tahu. isi boleh fungsi(sisi) */
function kabarTukar_(x, sisi, judul, isi) {
  kirimNotif_('TUKAR_KABAR', sisi.map(function (s) { return { s: s, o: DB.get('Karyawan', s ? x.id_rekan : x.id_karyawan) }; }).filter(function (y) { return y.o && y.o.status === 'aktif'; }).map(function (y) {
    return { penerima: penerimaDari_(y.o), vars: { judul: judul, isi: typeof isi === 'function' ? isi(y.s) : isi }, refId: x.id, segera: segeraTukar_(x) };
  }));
}
/** yang akan memutuskan: atasan yang memegang keduanya, selain itu HRD → { orang: [...], nama } */
function penyetujuTukar_(x) {
  var a = DB.get('Karyawan', x.id_karyawan), m = managerDari_(a), uji = Object.assign({}, x, { status: 'menunggu', tahap: 1 }), me = m ? meDari_(m) : null;
  if (me && levelFitur_(me, 'persetujuan') === 'crud' && bolehPutus_(me, uji)) return { orang: [m], nama: m.nama };
  var h = hrdUntuk_(a, x.id_rekan); return { orang: h, nama: h.length && h[0].role !== 'HRD' ? 'Super Admin' : 'HRD' };
}
/** belum ada shift yang dimulai pada tanggal itu, menurut kedua jadwal yang ditukar */
function belumMulaiTukar_(h, tz) {
  var hari = tanggal_(tz); if (h[0] !== hari) return h[0] > hari;
  var awal = [h[1], h[2]].map(function (id) { return jadwalId_(id, h[0]); }).filter(function (j) { return masukKerja_(j, h[0], {}); }).map(function (j) { return menitShift_(j)[0]; });
  return !awal.length || Date.now() < epochDari_(h[0], menitKeJam_(Math.min.apply(null, awal)), tz);
}
/** kembalikan tanggal-tanggal itu ke jadwal semula. Bila tidak ada lagi yang tersisa, pengajuannya menjadi dibatalkan */
function kembalikanTukar_(x, tgl, sebab, oleh) {
  var hari = hariTukar_(x), isi = { catatan_penyetuju: sebab }; hari.forEach(function (h) { if (tgl.indexOf(h[0]) > -1) h[3] = 1; });
  isi.tukar = JSON.stringify(hari); if (hari.every(function (h) { return h[3]; })) isi.status = 'dibatalkan';
  DB.update('Pengajuan', x.id, isi); _TK = null;
  DB.insert('Riwayat_Persetujuan', [{ id_pengajuan: x.id, tahap: num_(x.tahap), id_penyetuju: oleh || '', keputusan: 'dibatalkan', waktu: waktu_(), catatan: sebab }]);
}
/** Tukar yang tidak mungkin jalan lagi dibatalkan: tanggalnya lewat tanpa keputusan, jadwal dasarnya diubah, pindah cabang, atau orangnya berhenti. Dipanggil saat jadwal atau karyawan diubah,
 *  dan tiap malam. ids = { id karyawan: 1 } bila hanya untuk orang tertentu. */
function rapikanTukar_(ids) {
  var n = 0, libur = setLibur_();
  DB.all('Pengajuan').forEach(function (x) {
    if (x.jenis !== 'tukar' || TUKAR_AKTIF.indexOf(x.status) === -1 || (ids && !ids[x.id_karyawan] && !ids[x.id_rekan])) return;
    var a = DB.get('Karyawan', x.id_karyawan), b = DB.get('Karyawan', x.id_rekan), tz = a ? zonaKaryawan_(a) : ZONA_DEFAULT, kini = tanggal_(tz), hari = hariTukar_(x), sisa = hari.filter(function (h) { return !h[3]; }), sebab = '', balik = [];
    var beda = function (h) { var ja = a && jadwalDasar_(a, h[0]), jb = b && jadwalDasar_(b, h[0]); return !ja || !jb || ja.id !== h[1] || jb.id !== h[2]; }, hilang = function (h) { return kerjaSaat_(a, h[0]) ? kerjaSaat_(b, h[0]) ? null : (b || { nama: 'Rekan' }) : (a || { nama: 'Pemohon' }); };
    if (x.status !== 'disetujui') {
      if (sisa.some(function (h) { return h[0] < kini; })) sebab = 'Belum disetujui sampai tanggalnya lewat';
      balik = sisa;
    } else balik = sisa.filter(function (h) { return belumMulaiTukar_(h, tz); });
    if (!balik.length || (x.status === 'disetujui' && x.tanggal_selesai < kini)) return;
    var pergi = sebab ? null : balik.map(hilang).filter(Boolean)[0];
    if (pergi) {
      sebab = pergi.nama + ' tidak bekerja lagi pada tanggal itu';
      if (balik.length < sisa.length) balik = balik.filter(function (h) { return masukKerja_(jadwalId_(pergi === a ? h[2] : h[1], h[0]), h[0], libur); });   // satu tanggal sudah dijalani: hanya dikembalikan bila yang tersisa memang bekerja di tanggal itu
    } else if (!sebab) {
      if (a.id_cabang !== b.id_cabang) sebab = 'Kedua karyawan sudah tidak di cabang yang sama';
      else { var ubah = balik.filter(beda); if (ubah.length) sebab = 'Jadwal salah satu karyawan diubah'; if (balik.length < sisa.length) balik = ubah; }
    }
    if (!sebab || !balik.length) return;
    var disetujui = x.status === 'disetujui', keRekan = x.status !== 'menunggu_rekan', tgl = balik.map(function (h) { return h[0]; });
    kembalikanTukar_(x, tgl, sebab + '.', ''); n++;
    kabarTukar_(x, keRekan ? [0, 1] : [0], 'Tukar shift dibatalkan', function (s) { return 'Tukar shift ' + tgl.map(tglIndo_).join(' dan ') + ' dengan ' + (namaRef_('Karyawan', s ? x.id_karyawan : x.id_rekan) || 'rekan Anda') + ' dibatalkan. ' + sebab + '.' + (disetujui ? ' Ikuti jadwal yang tampil di menu Jadwal saya.' : ' Jadwal Anda tidak berubah.'); });
  });
  if (n) audit_(null, 'sistem.tukarBatal', 'Pengajuan', '', null, { jumlah: n });
  return n;
}
/** ajakan yang menunggu jawaban karyawan k dan masih bisa dijawab */
function ajakanTukar_(k) {
  if (!k) return []; var tz = zonaKaryawan_(k);
  return DB.all('Pengajuan').filter(function (x) { return x.jenis === 'tukar' && x.status === 'menunggu_rekan' && x.id_rekan === k.id && hariTukar_(x).every(function (h) { return belumMulaiTukar_(h, tz); }); })
    .sort(function (p, q) { return p.tanggal_mulai < q.tanggal_mulai ? -1 : 1; });
}

function aksiPengajuan_() {
  return {
    'pengajuan.saya': { fn: function (ctx) {
      var k = DB.get('Karyawan', ctx.me.id), th = tanggal_(zonaKaryawan_(k)).slice(0, 4);
      var daftar = DB.all('Pengajuan').filter(function (p) { return p.id_karyawan === k.id; }).sort(function (a, b) { return a.created_at < b.created_at ? 1 : -1; }).slice(0, 150);
      var lembur = DB.all('Rekap_Lembur').filter(function (r) { return r.id_karyawan === k.id && String(r.tanggal).slice(0, 4) === th; }).reduce(function (a, r) { return a + num_(r.total_jam); }, 0);
      var hariIni = tanggal_(zonaKaryawan_(k)), kat = Object.assign({}, KATEGORI_PENGAJUAN), aturan = {};
      kat.cuti = kat.cuti.filter(function (c) { var a = aturanCuti_(c); return !a.jk || !k.jenis_kelamin || a.jk === k.jenis_kelamin; });
      kat.cuti.forEach(function (c) { var a = aturanCuti_(c); aturan[c] = { maks: a.maks || 0, bulan: a.bulan || 0, satuan: a.satuan, lampiran: a.lampiran || '', catatan: a.catatan || '', dasar: a.dasar || '' }; });
      return { saldo: saldoCuti_(k, th), lemburTahunIni: Math.round(lembur * 10) / 10, kategori: kat, aturan: aturan, sakitLampiran: settingAngka_('SAKIT_LAMPIRAN_HARI'),
        lembur: { maksHari: settingAngka_('LEMBUR_MAKS_HARI'), maksMinggu: settingAngka_('LEMBUR_MAKS_MINGGU') }, koreksi: batasKoreksi_(k, hariIni), jam: { maks: settingAngka_('IZIN_JAM_MAKS'), kerja: jamKerjaForm_(k, hariIni) },
        tukar: infoTukar_(k), ajakan: ajakanTukar_(k).map(function (x) { return x.id; }),
        dariRekan: DB.all('Pengajuan').filter(function (p) { return p.jenis === 'tukar' && p.id_rekan === k.id && !(p.status === 'dibatalkan' && num_(p.tahap) === 0); }).sort(function (a, b) { return a.created_at < b.created_at ? 1 : -1; }).slice(0, 60).map(function (p) { return ringkasPengajuan_(p, null); }),
        daftar: daftar.map(function (p) { return ringkasPengajuan_(p, null); }) };
    } },

    'pengajuan.ajukan': { tulis: true, lockSendiri: true, fn: function (ctx, p) {
      var k = DB.get('Karyawan', ctx.me.id), tz = zonaKaryawan_(k), hariIni = tanggal_(tz);
      var jenis = String(p.jenis || ''); wajib_(KATEGORI_PENGAJUAN[jenis], 'Jenis pengajuan tidak valid.');
      var kategori = jenis === 'lembur' ? 'Lembur' : String(p.kategori || ''); wajib_(KATEGORI_PENGAJUAN[jenis].indexOf(kategori) > -1, 'Pilih kategori pengajuan.', { kategori: 'Wajib dipilih.' });
      var mulai = String(p.tanggal_mulai || ''), selesai = jenis === 'lembur' || jenis === 'koreksi' || jenis === 'jam' ? mulai : String(p.tanggal_selesai || mulai);
      wajib_(tglValid_(mulai) && tglValid_(selesai), 'Tanggal tidak valid.', { tanggal_mulai: 'Wajib diisi.' });
      wajib_(selesai >= mulai, 'Tanggal selesai harus sama atau setelah tanggal mulai.', { tanggal_selesai: 'Tidak boleh sebelum tanggal mulai.' });
      var khusus = jenis === 'cuti' && kategori !== 'Tahunan' && kategori !== 'Lainnya';
      wajib_(selesaiHari_(mulai, selesai) <= (khusus ? 190 : 90), 'Rentang pengajuan maksimal 90 hari.');
      wajib_(mulai >= tambahHari_(hariIni, -30), 'Pengajuan untuk tanggal lebih dari 30 hari lalu tidak dapat dibuat.');
      var alasan = teks_(p.alasan, 500); wajib_(alasan.length >= 5, 'Tuliskan alasan (minimal 5 karakter).', { alasan: 'Minimal 5 karakter.' });
      var durasi = 0, jm = '', js = '', catatanAwal = '', peringatan = '';
      /* aturan jumlah diperiksa lagi di dalam kunci, supaya dua kiriman bersamaan tidak lolos bersama */
      var periksa = function () {
        if (jenis === 'lembur') {
          jm = String(p.jam_mulai || ''); js = String(p.jam_selesai || '');
          wajib_(jamMenit_(jm) !== null && jamMenit_(js) !== null, 'Jam mulai dan selesai lembur wajib diisi.', { jam_mulai: 'Wajib diisi.' });
          jm = menitKeJam_(jamMenit_(jm)); js = menitKeJam_(jamMenit_(js));
          durasi = durasiJam_(jm, js); wajib_(durasi > 0 && durasi <= 12, 'Durasi lembur harus antara 0–12 jam.');
          wajib_(p.setuju === true || p.setuju === 'on' || p.setuju === '1', 'Centang pernyataan bersedia lembur. Lembur hanya boleh dengan persetujuan Anda.', { setuju: 'Wajib dicentang.' });
          var tz2 = zonaKaryawan_(k), t1 = epochDari_(mulai, jm, tz2), t2 = t1 + durasi * 3600000, j = jadwalPada_(k, mulai, setLibur_());
          wajib_(!(j.ada && j.kerja && t1 < j.tPulang && t2 > j.tMasuk), 'Jam lembur bertumpuk dengan jam kerja Anda (' + j.jam_masuk + '–' + j.jam_pulang + ').', { jam_mulai: 'Bertumpuk dengan jam kerja.' });
          var tumpuk = DB.all('Pengajuan').filter(function (x) { if (x.id_karyawan !== k.id || x.jenis !== 'lembur' || (x.status !== 'menunggu' && x.status !== 'disetujui') || x.tanggal_mulai !== mulai) return false; var a1 = epochDari_(mulai, x.jam_mulai, tz2); return a1 < t2 && a1 + num_(x.durasi) * 3600000 > t1; })[0];
          wajib_(!tumpuk, 'Jam ini bertumpuk dengan pengajuan lembur ' + (tumpuk ? periodeTeks_(tumpuk) : '') + '.');
          var langgar = langgarLembur_(k, mulai, durasi, '', ['menunggu', 'disetujui']); wajib_(!langgar, langgar, { jam_selesai: 'Melebihi batas lembur.' });
          catatanAwal = 'Karyawan menyatakan bersedia lembur.';
        } else if (jenis === 'koreksi') {
          var bk = batasKoreksi_(k, hariIni); wajib_(bk.maksHari > 0, 'Koreksi absen lewat aplikasi sedang dimatikan. Hubungi HRD.');
          wajib_(mulai <= hariIni, 'Koreksi hanya untuk hari ini atau hari yang sudah lewat.', { tanggal_mulai: 'Belum terjadi.' });
          wajib_(mulai >= bk.dari, 'Koreksi paling lama ' + bk.maksHari + ' hari ke belakang. Untuk tanggal ini, hubungi HRD.', { tanggal_mulai: 'Terlalu lama.' });
          wajib_(bk.sisa > 0, 'Kuota koreksi bulan ini (' + bk.maksBulan + ' kali) sudah habis. Hubungi HRD.');
          wajib_(!DB.all('Pengajuan').some(function (x) { return x.id_karyawan === k.id && x.jenis === 'koreksi' && x.status === 'menunggu' && x.tanggal_mulai === mulai; }), 'Masih ada koreksi tanggal ini yang menunggu persetujuan.');
          periksaKoreksi_(k, mulai, p.jam_masuk, p.jam_pulang);
          jm = p.jam_masuk ? menitKeJam_(jamMenit_(p.jam_masuk)) : ''; js = p.jam_pulang ? menitKeJam_(jamMenit_(p.jam_pulang)) : ''; durasi = 0;
        } else if (jenis === 'jam') {
          durasi = periksaIzinJam_(k, mulai, p.jam_mulai, p.jam_selesai, hariIni);
          jm = menitKeJam_(jamMenit_(p.jam_mulai)); js = menitKeJam_(jamMenit_(p.jam_selesai));
        } else {
          var bentrok = DB.all('Pengajuan').filter(function (x) { return x.id_karyawan === k.id && (x.jenis === 'izin' || x.jenis === 'cuti' || x.jenis === 'jam') && (x.status === 'menunggu' || x.status === 'disetujui') && !(x.tanggal_selesai < mulai || x.tanggal_mulai > selesai); })[0];
          wajib_(!bentrok, 'Tanggal bentrok dengan pengajuan ' + (bentrok ? labelJenis_(bentrok.jenis).toLowerCase() + ' ' + periodeTeks_(bentrok) : '') + '.');
          durasi = khusus ? periksaCutiKhusus_(k, kategori, mulai, selesai) : hariKerjaAntara_(k, mulai, selesai);
          wajib_(durasi >= 1, 'Tanggal yang dipilih bukan hari kerja Anda.');
          if (jenis === 'cuti' && kategori === 'Tahunan') {
            wajib_(mulai.slice(0, 4) === selesai.slice(0, 4), 'Cuti tahunan lintas tahun harus diajukan terpisah per tahun.');
            var s = saldoCuti_(k, mulai.slice(0, 4), mulai);
            wajib_(s.berhak, 'Cuti tahunan berlaku setelah 12 bulan bekerja, yaitu mulai ' + tglIndo_(s.berhakMulai) + '.', { tanggal_mulai: 'Belum berhak.' });
            wajib_(!s.istirahatPanjang, 'Tahun ini Anda memakai istirahat panjang, sehingga cuti tahunan tahun yang sama tidak berlaku.');
            wajib_(s.sisa - s.menunggu >= durasi, 'Saldo cuti tidak cukup (sisa ' + s.sisa + ' hari, ' + s.menunggu + ' hari sedang diajukan).');
          }
        }
        return durasi;
      };
      periksa();
      var perluDok = butuhLampiran_({ jenis: jenis, kategori: kategori, durasi: durasi });
      if (perluDok && !p.lampiran) peringatan = perluDok + ' belum dilampirkan. Unggah lewat halaman Pengajuan; persetujuan menunggu berkas ini.';
      var lampiranId = '';
      if (p.lampiran) lampiranId = simpanGambar_(p.lampiran, k.nik + '_' + jenis + '_' + mulai + '_' + Date.now() + (/application\/pdf/.test(p.lampiran.slice(0, 40)) ? '.pdf' : '.jpg'),
        DriveApp.getFolderById(prop_('FOLDER_LAMPIRAN')), 1500000);
      var mgr = managerDari_(k);
      var hasil = kunci_(function () {
        k = DB.get('Karyawan', ctx.me.id); periksa();
        var row = { id_karyawan: k.id, jenis: jenis, kategori: kategori, tanggal_mulai: mulai, tanggal_selesai: selesai, jam_mulai: jm, jam_selesai: js, durasi: durasi,
          alasan: alasan, lampiran: lampiranId, status: 'menunggu', tahap: 1, id_penyetuju: mgr ? mgr.id : '', tanggal_keputusan: '', catatan_penyetuju: '' };
        DB.insert('Pengajuan', [row]);
        DB.insert('Riwayat_Persetujuan', [{ id_pengajuan: row.id, tahap: 0, id_penyetuju: k.id, keputusan: 'diajukan', waktu: waktu_(tz), catatan: catatanAwal }]);
        var vars = { jenis: labelJenis_(jenis), nama_pengaju: k.nama, periode: periodeTeks_(row), alasan: alasan };
        if (mgr) kirimNotif_('PENGAJUAN_BARU', [{ penerima: penerimaDari_(mgr), vars: vars, refId: row.id }]);
        else kirimKeAdmin_('PENGAJUAN_BARU', k, vars, row.id);
        audit_(ctx, 'pengajuan.ajukan', 'Pengajuan', row.id, null, { jenis: jenis, kategori: kategori, mulai: mulai, selesai: selesai, durasi: durasi });
        return row;
      });
      return { id: hasil.id, durasi: durasi, pesan: 'Pengajuan ' + labelJenis_(jenis).toLowerCase() + ' terkirim' + (mgr ? ' ke ' + mgr.nama : ' ke HRD') + '.' + (peringatan ? ' ' + peringatan : '') };
    } },

    'pengajuan.batal': { tulis: true, fn: function (ctx, p) {
      var x = DB.get('Pengajuan', p.id); wajib_(x && x.id_karyawan === ctx.me.id, 'Pengajuan tidak ditemukan.');
      var k = DB.get('Karyawan', ctx.me.id), hariIni = tanggal_(zonaKaryawan_(k));
      if (x.jenis === 'tukar') {
        wajib_(x.status !== 'disetujui', 'Tukar shift yang sudah disetujui hanya bisa dibatalkan atasan atau HRD, karena jadwal rekan Anda ikut berubah.');
        wajib_(x.status === 'menunggu' || x.status === 'menunggu_rekan', 'Pengajuan ini sudah ' + x.status + '.');
        kabarTukar_(x, [1], k.nama + ' membatalkan ajakan tukar shift', 'Ajakan tukar shift untuk ' + tglTukar_(x) + ' dibatalkan. Jadwal Anda tidak berubah.');
      } else if (x.status === 'disetujui') {
        wajib_(x.jenis !== 'koreksi', 'Koreksi yang sudah disetujui tidak dapat dibatalkan. Hubungi HRD.');
        wajib_(x.tanggal_mulai > hariIni, 'Pengajuan yang sudah berjalan tidak dapat dibatalkan. Hubungi HRD.');
        if (x.jenis === 'cuti' && x.kategori === 'Tahunan') ubahSaldo_(k, x.tanggal_mulai.slice(0, 4), -num_(x.durasi));
        if (x.jenis === 'lembur') DB.all('Rekap_Lembur').filter(function (r) { return r.id_pengajuan === x.id; }).forEach(function (r) { DB.update('Rekap_Lembur', r.id, { total_jam: 0, jam_upah: 0 }); });
      } else wajib_(x.status === 'menunggu', 'Pengajuan ini sudah ' + x.status + '.');
      DB.update('Pengajuan', x.id, { status: 'dibatalkan' });
      DB.insert('Riwayat_Persetujuan', [{ id_pengajuan: x.id, tahap: num_(x.tahap), id_penyetuju: k.id, keputusan: 'dibatalkan', waktu: waktu_(), catatan: '' }]);
      audit_(ctx, 'pengajuan.batal', 'Pengajuan', x.id, { status: x.status }, { status: 'dibatalkan' });
      return { ok: true };
    } },

    /* lampiran menyusul (surat dokter sering baru ada setelah pengajuan dikirim) */
    'pengajuan.unggahLampiran': { tulis: true, lockSendiri: true, fn: function (ctx, p) {
      var x = DB.get('Pengajuan', p.id); wajib_(x && x.id_karyawan === ctx.me.id, 'Pengajuan tidak ditemukan.');
      wajib_(x.jenis !== 'tukar' && (x.status === 'menunggu' || (x.status === 'disetujui' && !x.lampiran)), 'Lampiran pengajuan ini tidak dapat diubah lagi.');
      wajib_(p.lampiran, 'Pilih berkas lebih dulu.', { lampiran: 'Wajib diisi.' });
      var id = simpanGambar_(p.lampiran, ctx.me.nik + '_' + x.jenis + '_' + x.tanggal_mulai + '_' + Date.now() + (/application\/pdf/.test(String(p.lampiran).slice(0, 40)) ? '.pdf' : '.jpg'), DriveApp.getFolderById(prop_('FOLDER_LAMPIRAN')), 1500000);
      wajib_(id, 'Berkas harus berupa foto atau PDF.', { lampiran: 'Format tidak didukung.' });
      return kunci_(function () {
        var ada = DB.get('Pengajuan', p.id).lampiran ? 1 : 0; DB.update('Pengajuan', p.id, { lampiran: id });
        audit_(ctx, 'pengajuan.unggahLampiran', 'Pengajuan', p.id, { lampiran: ada }, { lampiran: 1 });
        return { pesan: 'Lampiran tersimpan.' };
      });
    } },

    'pengajuan.lampiran': { fn: function (ctx, p) {
      var x = DB.get('Pengajuan', p.id); wajib_(x && x.lampiran, 'Lampiran tidak ditemukan.');
      var k = DB.get('Karyawan', x.id_karyawan), me = ctx.me;
      wajib_(x.id_karyawan === me.id || (levelFitur_(me, 'persetujuan') !== 'tidak' && (cakupan_(me)(k) || kelolaKaryawan_(me, k))), 'Tidak berhak melihat lampiran ini.');
      return { url: ambilFoto_(x.lampiran) };
    } },

    /* ---------- Tukar shift ---------- */
    /** rekan yang bisa diajak pada satu tanggal, beserta tanggal penggantinya bila rekan itu libur */
    'tukar.pilih': { fn: function (ctx, p) {
      var k = DB.get('Karyawan', ctx.me.id), hariIni = tanggal_(zonaKaryawan_(k)), t = String(p.tanggal || ''), bh = bahanTukar_();
      wajib_(settingYa_('TUKAR_SHIFT'), 'Tukar shift lewat aplikasi sedang dimatikan. Hubungi HRD.');
      wajib_(tglValid_(t) && t >= hariIni && t <= tambahHari_(hariIni, TUKAR_DEPAN), 'Pilih tanggal antara hari ini dan ' + tglIndo_(tambahHari_(hariIni, TUKAR_DEPAN)) + '.', { tanggal: 'Di luar rentang.' });
      var j = jadwalDasar_(k, t), kerja = masukKerja_(j, t, bh.libur), s = sibukTukar_(k, t, bh), sama = 0;
      var o = { tanggal: t, saya: { kerja: kerja, shift: j ? j.nama_shift : 'Fleksibel', jam: j ? jamShift_(j) : '' }, sepekan: bh.sepekan, halang: '', sama: 0, rekan: [] };
      o.halang = !j ? 'Anda tidak punya jadwal shift pada tanggal ini.' : bh.libur[t] ? hariTgl_(t) + ' hari libur (' + bh.libur[t] + ').' : !kerja ? 'Anda libur pada ' + hariTgl_(t) + '. Pilih tanggal saat Anda bekerja.' : s ? pesanSibuk_(k, t, s, k.id)
        : t === hariIni && Date.now() >= epochDari_(t, menitKeJam_(menitShift_(j)[0]), zonaKaryawan_(k)) ? 'Shift Anda hari ini sudah dimulai.' : '';
      if (o.halang) return o;
      var r = rentangGanti_(t, hariIni, bh);
      o.rekan = rekanTukar_(k).map(function (x) {
        var jx = jadwalDasar_(x, t); if (!jx) return null;
        var masuk = masukKerja_(jx, t, bh.libur), y = { id: x.id, nama: x.nama, jabatan: x.jabatan || '', kerja: masuk, shift: jx.nama_shift, jam: jamShift_(jx), halang: '', ganti: [] };
        if (masuk) { var c = susunTukar_(k, x, t, '', bh); if (c.sama) { sama++; return null; } y.halang = c.galat || langgarTukar_(k, x, c.hari, bh, k.id); return y; }
        rentangTanggal_(r[0], r[1]).forEach(function (u) { var c = u === t ? { galat: 1 } : susunTukar_(k, x, t, u, bh), ju; if (c.galat || langgarTukar_(k, x, c.hari, bh, k.id)) return; ju = jadwalDasar_(x, u); y.ganti.push({ tgl: u, shift: ju.nama_shift, jam: jamShift_(ju) }); });
        if (!y.ganti.length) y.halang = 'Libur, dan tidak ada tanggal pengganti yang cocok' + (bh.sepekan ? ' di minggu yang sama' : '') + '.';
        return y;
      }).filter(Boolean).sort(function (x, y) { return (x.halang ? 1 : 0) - (y.halang ? 1 : 0) || (x.nama < y.nama ? -1 : 1); }).slice(0, 500);
      o.sama = sama; return o;
    } },
    'tukar.ajukan': { tulis: true, fn: function (ctx, p) {
      var k = DB.get('Karyawan', ctx.me.id), hariIni = tanggal_(zonaKaryawan_(k)), t = String(p.tanggal || ''), alasan = teks_(p.alasan, 300), bh = bahanTukar_();
      wajib_(settingYa_('TUKAR_SHIFT'), 'Tukar shift lewat aplikasi sedang dimatikan. Hubungi HRD.');
      wajib_(tglValid_(t) && t >= hariIni && t <= tambahHari_(hariIni, TUKAR_DEPAN), 'Pilih tanggal antara hari ini dan ' + tglIndo_(tambahHari_(hariIni, TUKAR_DEPAN)) + '.', { tanggal: 'Di luar rentang.' });
      var r = rekanTukar_(k).filter(function (o) { return o.id === p.id_rekan; })[0]; wajib_(r, 'Pilih rekan yang akan diajak bertukar.', { id_rekan: 'Wajib dipilih.' });
      wajib_(alasan.length >= 5, 'Tuliskan alasan (minimal 5 karakter).', { alasan: 'Minimal 5 karakter.' });
      var q = kuotaTukar_(k, hariIni); wajib_(q.sisa > 0, 'Kuota tukar shift bulan ini (' + q.maks + ' kali) sudah habis. Hubungi HRD.');
      var s = susunTukar_(k, r, t, String(p.tanggal_ganti || ''), bh), f = {}; if (s.galat) { f[s.kolom] = s.galat; wajib_(false, s.galat, f); }
      var h = langgarTukar_(k, r, s.hari, bh, k.id); wajib_(!h, h);
      var row = DB.insert('Pengajuan', [{ id_karyawan: k.id, jenis: 'tukar', kategori: s.kategori, tanggal_mulai: s.hari[0][0], tanggal_selesai: s.hari[s.hari.length - 1][0], jam_mulai: '', jam_selesai: '', durasi: s.hari.length,
        alasan: alasan, lampiran: '', status: 'menunggu_rekan', tahap: 0, id_penyetuju: '', tanggal_keputusan: '', catatan_penyetuju: '', id_rekan: r.id, tukar: JSON.stringify(s.hari) }])[0];
      DB.insert('Riwayat_Persetujuan', [{ id_pengajuan: row.id, tahap: 0, id_penyetuju: k.id, keputusan: 'diajukan', waktu: waktu_(), catatan: '' }]);
      kirimNotif_('TUKAR_AJAKAN', [{ penerima: penerimaDari_(r), vars: { nama_pengaju: k.nama, rincian: kalimatTukar_(row, 1), alasan: alasan }, refId: row.id, segera: segeraTukar_(row) }]);
      audit_(ctx, 'tukar.ajukan', 'Pengajuan', row.id, null, { rekan: r.nama, kategori: s.kategori, tanggal: s.hari.map(function (x) { return x[0]; }).join(', ') });
      return { id: row.id, pesan: 'Ajakan terkirim ke ' + r.nama + '. Jadwal belum berubah sampai disetujui.' };
    } },
    'tukar.jawab': { tulis: true, fn: function (ctx, p) {
      var x = DB.get('Pengajuan', p.id), me = DB.get('Karyawan', ctx.me.id), setuju = p.jawaban === 'setuju', catatan = teks_(p.catatan, 300), w = waktu_();
      wajib_(x && x.jenis === 'tukar' && x.id_rekan === me.id, 'Ajakan tukar shift tidak ditemukan.'); wajib_(setuju || p.jawaban === 'tolak', 'Jawaban tidak dikenal.');
      wajib_(x.status === 'menunggu_rekan' || (!setuju && x.status === 'menunggu'), x.status === 'menunggu' ? 'Anda sudah menyetujui ajakan ini.' : 'Ajakan ini sudah ' + x.status + '.');
      var a = DB.get('Karyawan', x.id_karyawan), lama = x.status;
      if (setuju) {
        var h = langgarTukar_(a, me, hariTukar_(x), bahanTukar_(x.id), me.id); wajib_(!h, h);
        var y = penyetujuTukar_(x); DB.update('Pengajuan', x.id, { status: 'menunggu', tahap: 1, id_penyetuju: y.nama === 'HRD' || y.nama === 'Super Admin' ? '' : y.orang[0].id });
        DB.insert('Riwayat_Persetujuan', [{ id_pengajuan: x.id, tahap: 0, id_penyetuju: me.id, keputusan: 'disetujui', waktu: w, catatan: catatan || 'Bersedia bertukar.' }]);
        kabarTukar_(x, [0], me.nama + ' setuju tukar shift', 'Untuk ' + tglTukar_(x) + '. Sekarang menunggu persetujuan ' + y.nama + '. Selama belum disetujui, jadwal Anda belum berubah.');
        kirimNotif_('PENGAJUAN_BARU', y.orang.map(function (o) { return { penerima: penerimaDari_(o), vars: { jenis: labelJenis_('tukar'), nama_pengaju: a.nama, periode: periodeTeks_(x), alasan: x.alasan }, refId: x.id }; }));
        audit_(ctx, 'tukar.jawab', 'Pengajuan', x.id, { status: lama }, { status: 'menunggu' });
        return { status: 'menunggu', pesan: 'Terima kasih. Sekarang menunggu persetujuan ' + y.nama + '.' };
      }
      var st = lama === 'menunggu' ? 'dibatalkan' : 'ditolak';
      DB.update('Pengajuan', x.id, { status: st, id_penyetuju: me.id, tanggal_keputusan: w, catatan_penyetuju: catatan });
      DB.insert('Riwayat_Persetujuan', [{ id_pengajuan: x.id, tahap: 0, id_penyetuju: me.id, keputusan: st, waktu: w, catatan: catatan }]);
      kabarTukar_(x, [0], me.nama + (st === 'ditolak' ? ' tidak bisa tukar shift' : ' membatalkan kesediaannya'), 'Untuk ' + tglTukar_(x) + '. ' + (catatan ? 'Catatan: ' + catatan + '. ' : '') + 'Jadwal Anda tidak berubah. Anda bisa mengajak rekan lain.');
      audit_(ctx, 'tukar.jawab', 'Pengajuan', x.id, { status: lama }, { status: st, catatan: catatan });
      return { status: st, pesan: 'Jawaban terkirim ke ' + (a ? a.nama : 'pemohon') + '.' };
    } },
    /** atasan atau HRD mengembalikan tukar shift yang sudah disetujui. Tanggal yang sudah dijalani tidak diubah. */
    'tukar.batalkan': { tulis: true, roles: ['SUPERADMIN', 'OWNER', 'HRD', 'MANAGER'], fn: function (ctx, p) {
      var x = DB.get('Pengajuan', p.id), alasan = teks_(p.alasan, 300); wajib_(x && x.jenis === 'tukar' && x.status === 'disetujui', 'Tukar shift ini tidak sedang berlaku.');
      wajib_(bolehPutus_(ctx.me, Object.assign({}, x, { status: 'menunggu' })), 'Tukar shift ini di luar wewenang Anda.'); wajib_(alasan.length >= 5, 'Tuliskan alasannya (minimal 5 karakter).', { alasan: 'Minimal 5 karakter.' });
      var a = DB.get('Karyawan', x.id_karyawan), b = DB.get('Karyawan', x.id_rekan), tz = zonaKaryawan_(a), bh = bahanTukar_(x.id), tgl = hariTukar_(x).filter(function (h) { return !h[3] && belumMulaiTukar_(h, tz); }).map(function (h) { return h[0]; });
      wajib_(tgl.length, 'Shift yang ditukar sudah dimulai atau sudah lewat.');
      tgl.forEach(function (t) { [a, b].forEach(function (o) { var s = o && sibukTukar_(o, t, bh); wajib_(!s, s ? pesanSibuk_(o, t, s, null) + ' Selesaikan dulu pengajuan itu.' : ''); }); });
      kembalikanTukar_(x, tgl, 'Dibatalkan: ' + alasan, ctx.me.id);
      kabarTukar_(x, [0, 1], 'Tukar shift dibatalkan', function (s) { return 'Tukar shift ' + tgl.map(tglIndo_).join(' dan ') + ' dengan ' + (namaRef_('Karyawan', s ? x.id_karyawan : x.id_rekan) || 'rekan Anda') + ' dibatalkan ' + ctx.me.nama + '. Alasan: ' + alasan + '. Anda kembali ke jadwal semula.'; });
      audit_(ctx, 'tukar.batalkan', 'Pengajuan', x.id, { status: 'disetujui' }, { tanggal: tgl.join(', '), alasan: alasan });
      return { pesan: 'Jadwal keduanya kembali seperti semula untuk ' + tgl.map(tglIndo_).join(' dan ') + '.' };
    } },

    'persetujuan.list': { roles: ['SUPERADMIN', 'OWNER', 'HRD', 'MANAGER'], fn: function (ctx, p) {
      var me = ctx.me, lingkup = cakupan_(me), mode = p.mode === 'riwayat' ? 'riwayat' : 'menunggu';
      var daftar = DB.all('Pengajuan').filter(function (x) {
        var k = DB.get('Karyawan', x.id_karyawan); if (!k) return false;
        if (!(lingkup(k) || kelolaKaryawan_(me, k) || (x.jenis === 'tukar' && kelolaKaryawan_(me, DB.get('Karyawan', x.id_rekan))))) return false;
        if (p.jenis && p.jenis !== 'semua' && x.jenis !== p.jenis) return false;
        return mode === 'menunggu' ? x.status === 'menunggu' : x.status !== 'menunggu' && x.status !== 'menunggu_rekan';
      }).sort(function (a, b) { return a.created_at < b.created_at ? (mode === 'menunggu' ? -1 : 1) : (mode === 'menunggu' ? 1 : -1); }).slice(0, mode === 'riwayat' ? 300 : 500);
      var hitung = { izin: 0, jam: 0, cuti: 0, lembur: 0, koreksi: 0, tukar: 0 }, bh = null;
      DB.all('Pengajuan').forEach(function (x) { if (x.status === 'menunggu' && bolehPutus_(me, x, lingkup)) hitung[x.jenis]++; });
      var bt = mode === 'menunggu' ? bahanTunggu_() : null, bahanTim = {};
      return { mode: mode, hitung: hitung, daftar: daftar.map(function (x) {
        var o = ringkasPengajuan_(x, me, lingkup), k = DB.get('Karyawan', x.id_karyawan);
        if (bt) o.tunggu = ringkasTunggu_(x, bt);
        if (bt && (x.jenis === 'cuti' || x.jenis === 'izin')) o.tim = timCuti_(x, k, me, lingkup, bahanTim);
        if (x.jenis === 'tukar' && (x.status === 'menunggu' || (x.status === 'disetujui' && x.tanggal_selesai >= tanggal_()))) {
          if (x.status === 'menunggu') { bh = bh || bahanTukar_(); bh.kecuali = x.id; o.halang = langgarTukar_(k, DB.get('Karyawan', x.id_rekan), hariTukar_(x), bh, null); }
          else o.bisaBatal = levelFitur_(me, 'persetujuan') === 'crud' && bolehPutus_(me, Object.assign({}, x, { status: 'menunggu' }), lingkup) && hariTukar_(x).some(function (h) { return !h[3] && belumMulaiTukar_(h, zonaKaryawan_(k)); });
        }
        if (x.jenis === 'cuti') o.saldo = saldoCuti_(k, String(x.tanggal_mulai).slice(0, 4), x.tanggal_mulai);
        if (x.jenis === 'cuti' && x.kategori !== 'Tahunan') o.serupa = DB.all('Pengajuan').filter(function (y) { return y.id !== x.id && y.id_karyawan === k.id && y.jenis === 'cuti' && y.kategori === x.kategori && y.status === 'disetujui' && y.tanggal_mulai >= tambahHari_(x.tanggal_mulai, -365) && y.tanggal_mulai <= x.tanggal_mulai; }).length;
        if (x.status === 'menunggu' && x.jenis === 'lembur') {
          var hr = jenisHariLembur_(k, x.tanggal_mulai); o.hariLembur = hr === 'kerja' ? 'Hari kerja' : 'Hari libur'; o.jamUpah = jamUpah_(num_(x.durasi), hr, polaMinggu_(k, x.tanggal_mulai));
          o.langgar = langgarLembur_(k, x.tanggal_mulai, num_(x.durasi), x.id, ['disetujui']);
        }
        if (x.status === 'menunggu' && x.jenis === 'koreksi') {
          var rk = rekamanSatuHari_(k, x.tanggal_mulai), jd = jadwalPada_(k, x.tanggal_mulai, null);
          o.tercatat = { masuk: rk.masuk ? String(rk.masuk.waktu_server).slice(11, 16) : '', pulang: rk.pulang ? String(rk.pulang.waktu_server).slice(11, 16) : '', jadwal: jd.ada ? jd.jam_masuk + '–' + jd.jam_pulang : 'Fleksibel' };
        }
        return o;
      }) };
    } },

    /** kalender cuti tim sebulan. Isinya nama, jenis, dan tanggal: tanpa alasan, lampiran, NIK, atau nomor HP */
    'cuti.kalender': { roles: ['SUPERADMIN', 'OWNER', 'HRD', 'MANAGER'], fn: function (ctx, p) {
      var hariIni = tanggal_(), bulan = /^20\d{2}-(0[1-9]|1[0-2])$/.test(String(p.bulan || '')) ? p.bulan : hariIni.slice(0, 7), dari = bulan + '-01', sampai = bulan + '-' + new Date(Date.UTC(+bulan.slice(0, 4), +bulan.slice(5), 0)).getUTCDate();
      var semua = karyawanCakupan_(ctx.me), orang = karyawanCakupan_(ctx.me, { id_departemen: p.id_departemen, id_cabang: p.id_cabang }), libur = setLibur_(), cuti = cutiRentang_(dari, sampai), daftar = [], urut = {};
      var pilihan = function (kolom, tab) { var ada = {}; semua.forEach(function (k) { if (k[kolom]) ada[k[kolom]] = 1; }); return Object.keys(ada).map(function (i) { return { id: i, nama: namaRef_(tab, i) }; }).filter(function (o) { return o.nama; }).sort(function (a, b) { return a.nama < b.nama ? -1 : 1; }); };
      orang.sort(function (a, b) { return a.nama < b.nama ? -1 : 1; });
      var hari = rentangTanggal_(dari, sampai).map(function (t) {
        var h = { tgl: t, libur: libur[t] || '', kerja: 0, absen: [], tunggu: [] };
        orang.forEach(function (k) {
          var c = cutiPada_(cuti[k.id], t); if (!wajibMasuk_(k, t, libur, c)) return; h.kerja++; if (!c) return;
          if (urut[c.id] === undefined) { urut[c.id] = daftar.length; daftar.push({ id: c.id, nama: k.nama, departemen: namaRef_('Departemen', k.id_departemen), cabang: namaRef_('Cabang', k.id_cabang), label: c.label, mulai: c.mulai, selesai: c.selesai, status: c.status }); }
          (c.status === 'disetujui' ? h.absen : h.tunggu).push(urut[c.id]);
        });
        return h;
      });
      return { bulan: bulan, hariIni: hariIni, departemen: pilihan('id_departemen', 'Departemen'), cabang: pilihan('id_cabang', 'Cabang'), orang: orang.length, hari: hari, daftar: daftar };
    } },

    'persetujuan.putus': { tulis: true, roles: ['SUPERADMIN', 'OWNER', 'HRD', 'MANAGER'], fn: function (ctx, p) {
      var me = ctx.me, lingkup = cakupan_(me), ids = Array.isArray(p.ids) ? p.ids.slice(0, 100) : [p.id];
      var setuju = p.keputusan === 'setujui', catatan = teks_(p.catatan, 300), hasil = { diproses: 0, keOwner: 0, dilewati: 0, alasan: [] };
      wajib_(setuju || catatan.length >= 3, 'Tuliskan alasan penolakan.', { catatan: 'Wajib diisi saat menolak.' });
      ids.forEach(function (id) {
        var x = DB.get('Pengajuan', id);
        if (!x || !bolehPutus_(me, x, lingkup)) { hasil.dilewati++; return; }
        var k = DB.get('Karyawan', x.id_karyawan), tahap = num_(x.tahap, 1), w = waktu_(), halang = '', ts = null;
        if (setuju) {
          var dok = butuhLampiran_(x);
          if (dok && !x.lampiran && !((me.role === 'HRD' || me.role === 'SUPERADMIN' || me.role === 'OWNER') && catatan.length >= 5)) halang = dok + ' belum dilampirkan. HRD dapat menyetujui tanpa berkas dengan menulis catatan alasannya.';
          if (x.jenis === 'lembur') halang = halang || langgarLembur_(k, x.tanggal_mulai, num_(x.durasi), x.id, ['disetujui']);
          if (x.jenis === 'cuti' && x.kategori === 'Tahunan') { var sc = saldoCuti_(k, String(x.tanggal_mulai).slice(0, 4), x.tanggal_mulai); if (sc.sisa < num_(x.durasi)) halang = 'Saldo cuti ' + k.nama + ' tinggal ' + sc.sisa + ' hari, pengajuannya ' + num_(x.durasi) + ' hari.'; }
          if (x.jenis === 'tukar') halang = langgarTukar_(k, DB.get('Karyawan', x.id_rekan), hariTukar_(x), bahanTukar_(x.id), null);
          if (x.jenis === 'koreksi') { try { ts = periksaKoreksi_(k, x.tanggal_mulai, x.jam_mulai, x.jam_selesai); } catch (e) { halang = e.message; } }
        }
        if (halang) { hasil.dilewati++; hasil.alasan.push(ids.length > 1 ? k.nama + ': ' + halang : halang); return; }
        DB.insert('Riwayat_Persetujuan', [{ id_pengajuan: x.id, tahap: tahap, id_penyetuju: me.id, keputusan: setuju ? 'disetujui' : 'ditolak', waktu: w, catatan: catatan }]);
        var vars = { jenis: labelJenis_(x.jenis), periode: periodeTeks_(x), catatan: catatan ? 'Catatan: ' + catatan : '', nama_pengaju: k.nama, alasan: x.alasan };
        if (setuju && tahap === 1 && perluOwner_(x) && me.role !== 'OWNER' && me.role !== 'SUPERADMIN') {
          DB.update('Pengajuan', x.id, { tahap: 2, id_penyetuju: me.id });
          DB.all('Karyawan').filter(function (o) { return o.role === 'OWNER' && o.status === 'aktif'; }).forEach(function (o) {
            kirimNotif_('PENGAJUAN_BARU', [{ penerima: penerimaDari_(o), vars: vars, refId: x.id }]);
          });
          hasil.keOwner++;
        } else {
          DB.update('Pengajuan', x.id, { status: setuju ? 'disetujui' : 'ditolak', id_penyetuju: me.id, tanggal_keputusan: w, catatan_penyetuju: catatan });
          if (setuju && x.jenis === 'cuti' && x.kategori === 'Tahunan') ubahSaldo_(k, String(x.tanggal_mulai).slice(0, 4), num_(x.durasi));
          if (setuju && x.jenis === 'lembur') {
            var hl = jenisHariLembur_(k, x.tanggal_mulai);
            DB.insert('Rekap_Lembur', [{ id_karyawan: k.id, tanggal: x.tanggal_mulai, jam_mulai: x.jam_mulai, jam_selesai: x.jam_selesai, total_jam: num_(x.durasi), id_pengajuan: x.id, jenis_hari: hl, jam_upah: jamUpah_(num_(x.durasi), hl, polaMinggu_(k, x.tanggal_mulai)) }]);
          }
          if (setuju && x.jenis === 'jam') nilaiUlangHari_(k, x.tanggal_mulai);     // absen yang sudah terekam ikut dinilai ulang
          if (setuju && x.jenis === 'koreksi') {
            var h = terapkanKoreksi_(ctx, k, x.tanggal_mulai, ts, x.kategori + ' (' + x.alasan + ')');
            audit_(ctx, 'absen.koreksi', tabAbsensi_(x.tanggal_mulai), x.id, h.lama, h.baru);
          }
          vars.keputusan = setuju ? 'DISETUJUI' : 'DITOLAK';
          if (x.jenis === 'tukar') {
            _TK = null;
            kabarTukar_(x, [0, 1], setuju ? 'Tukar shift disetujui' : 'Tukar shift tidak disetujui', function (s) { return setuju ? kalimatTukar_(x, s) : 'Tukar shift ' + tglTukar_(x) + ' dengan ' + (namaRef_('Karyawan', s ? x.id_karyawan : x.id_rekan) || 'rekan Anda') + ' tidak disetujui. Catatan: ' + catatan + '. Jadwal Anda tidak berubah.'; });
          } else kirimNotif_('PENGAJUAN_DIPUTUS', [{ penerima: penerimaDari_(k), vars: vars, refId: x.id }]);
        }
        audit_(ctx, 'persetujuan.putus', 'Pengajuan', x.id, { status: x.status, tahap: tahap }, { keputusan: p.keputusan, catatan: catatan });
        hasil.diproses++;
      });
      wajib_(hasil.diproses > 0, hasil.alasan[0] || 'Tidak ada pengajuan yang dapat Anda putuskan.');
      hasil.alasan = hasil.alasan.slice(0, 10);
      return hasil;
    } }
  };
}
function selesaiHari_(a, b) { return selisihHari_(a, b) + 1; }

/* ===== backend/09_Admin.gs ===== */
/**
 * ============================================================
 *  ADMIN: dashboard, monitoring, kecurigaan, karyawan, organisasi,
 *  jadwal, perangkat, pengaturan, audit, backup.
 *  Cakupan data dibatasi di server (cakupan_).
 * ============================================================
 */
/** fungsi penyaring karyawan sesuai cakupan peran */
function cakupan_(me) {
  if (me.role === 'SUPERADMIN' || me.role === 'OWNER') return function (k) { return !!k; };
  if (me.role === 'HRD') {
    var cab = me.cakupan_cabang || [];
    return function (k) { return !!k && (!cab.length || cab.indexOf(k.id_cabang) > -1); };
  }
  if (me.role === 'MANAGER') {
    var dept = DB.all('Departemen').filter(function (d) { return d.id_manager === me.id; }).map(function (d) { return d.id; });
    if (me.id_departemen) dept.push(me.id_departemen);
    return function (k) { return !!k && (dept.indexOf(k.id_departemen) > -1 || k.id_atasan === me.id); };
  }
  return function (k) { return !!k && k.id === me.id; };
}
function karyawanCakupan_(me, filter) {
  var f = cakupan_(me); filter = filter || {};
  return DB.all('Karyawan').filter(function (k) {
    return f(k) && k.status === 'aktif' && (!filter.id_departemen || k.id_departemen === filter.id_departemen) && (!filter.id_cabang || k.id_cabang === filter.id_cabang);
  });
}
function namaRef_(t, id, kol) { var r = DB.get(t, id); return r ? r[kol || 'nama'] : ''; }
function karyawanPublik_(k) {
  return { id: k.id, nik: k.nik, nama: k.nama, email: k.email, no_hp: k.no_hp, jabatan: k.jabatan, id_departemen: k.id_departemen, departemen: namaRef_('Departemen', k.id_departemen),
    id_cabang: k.id_cabang, cabang: namaRef_('Cabang', k.id_cabang), id_jadwal: k.id_jadwal, jadwal: namaRef_('Jadwal', k.id_jadwal, 'nama_shift'), role: k.role, labelPeran: LABEL_PERAN[k.role],
    status: k.status, tanggal_masuk: k.tanggal_masuk, tanggal_keluar: String(k.tanggal_keluar || '').slice(0, 10), id_atasan: k.id_atasan, penanda: String(k.penanda || '').split(',').filter(String), cakupan_cabang: String(k.cakupan_cabang || '').split(',').filter(String),
    status_wa: k.status_wa, token_qr: k.token_qr, jenis_kelamin: k.jenis_kelamin || '', status_kerja: k.status_kerja || '', akhir_kontrak: k.akhir_kontrak || '', perpanjangan_ke: num_(k.perpanjangan_ke, 0),
    mulai_kontrak: k.mulai_kontrak || '', kontrak: daftarKontrak_(k), sisaKontrak: sisaKontrak_(k) };
}
/* ---------- Status kepegawaian ---------- */
function berkontrak_(k) { return !!k.status_kerja && k.status_kerja !== 'Tetap' && tglValid_(k.akhir_kontrak); }
function sisaKontrak_(k) { return berkontrak_(k) ? selisihHari_(tanggal_(zonaKaryawan_(k)), k.akhir_kontrak) : null; }
/* ---- Riwayat kontrak: kontrak yang sudah selesai atau diperpanjang tetap tercatat, karena uang kompensasinya jatuh tempo saat kontrak itu berakhir.
 * riwayat_kontrak = JSON [{ke, m: mulai ('' = belum diketahui), s: selesai}]; kontrak yang sedang berjalan ada di mulai_kontrak, akhir_kontrak, perpanjangan_ke. */
function riwayatKontrak_(k) { return (parseJson_((k || {}).riwayat_kontrak, []) || []).filter(function (x) { return x && tglValid_(x.s); }).map(function (x) { return { ke: Math.round(num_(x.ke)), m: tglValid_(x.m) ? x.m : '', s: x.s }; }); }
/** mulai kontrak yang berjalan: yang diisi HRD, atau sehari setelah kontrak sebelumnya, atau tanggal masuk untuk kontrak pertama. '' = belum diketahui */
function mulaiKontrak_(k) {
  if (tglValid_(k.mulai_kontrak)) return String(k.mulai_kontrak).slice(0, 10); var ke = num_(k.perpanjangan_ke, 0), lalu = riwayatKontrak_(k).filter(function (x) { return x.ke < ke; }).pop();
  return lalu ? tambahHari_(lalu.s, 1) : ke < 1 && tglValid_(k.tanggal_masuk) ? String(k.tanggal_masuk).slice(0, 10) : '';
}
/** semua kontrak yang diketahui, dari yang paling lama. Kontrak berjalan ditandai kini: 1 */
function daftarKontrak_(k) { var a = riwayatKontrak_(k); if (berkontrak_(k)) a.push({ ke: num_(k.perpanjangan_ke, 0), m: mulaiKontrak_(k), s: String(k.akhir_kontrak).slice(0, 10), kini: 1 }); return a; }
/** perubahan data kontrak → { mulai_kontrak, riwayat_kontrak }. Perpanjangan (ke- naik dan akhirnya mundur) atau diangkat tetap: kontrak lama masuk riwayat. Selain itu dianggap perbaikan data.
 * mulaiLama: tanggal mulai kontrak sebelumnya, diisi HRD bila aplikasi belum mengetahuinya (kontrak dari sebelum versi 1.5.0). */
function geserKontrak_(lama, baru, mulaiLama) {
  var riw = riwayatKontrak_(lama), pkwt = 'Kontrak (PKWT)', dulu = lama && lama.status_kerja === pkwt && tglValid_(lama.akhir_kontrak) ? { ke: num_(lama.perpanjangan_ke, 0), m: mulaiKontrak_(lama), s: String(lama.akhir_kontrak).slice(0, 10) } : null, ke = num_(baru.perpanjangan_ke, 0), mulai = tglValid_(baru.mulai_kontrak) ? baru.mulai_kontrak : '', kini = tanggal_();
  if (baru.status_kerja === pkwt) {
    if (dulu && ke > dulu.ke && baru.akhir_kontrak > dulu.s) { if (!mulai || mulai <= dulu.m) mulai = tambahHari_(dulu.s, 1); else if (mulai <= dulu.s) dulu.s = tambahHari_(mulai, -1); riw.push(dulu); }
    riw = riw.filter(function (x) { return x.ke < ke; });
  } else { if (dulu && baru.status_kerja === 'Tetap') { if (dulu.s > kini) dulu.s = kini; if (dulu.s > dulu.m) riw.push(dulu); } if (!berkontrak_(baru)) mulai = ''; }
  var kosong = riw[riw.length - 1]; if (kosong && !kosong.m && tglValid_(mulaiLama) && mulaiLama < kosong.s) kosong.m = mulaiLama;
  return { mulai_kontrak: mulai, riwayat_kontrak: riw.length ? JSON.stringify(riw) : '' };
}
/** hal yang perlu dilihat HRD, bukan penolakan */
function catatanKontrak_(v) {
  if (v.status_kerja !== 'Kontrak (PKWT)' || !tglValid_(v.tanggal_masuk) || !tglValid_(v.akhir_kontrak)) return '';
  return v.akhir_kontrak > tambahHari_(tambahBulan_(v.tanggal_masuk, PKWT_MAKS_BULAN), -1) ? 'Masa kontrak dari tanggal masuk sampai ' + tglIndo_(v.akhir_kontrak) + ' melewati 4 tahun. Batas PKWT: 2 tahun ditambah paling banyak 2 perpanjangan, masing-masing paling lama 1 tahun (UU 27/2026 Pasal 82).' : '';
}
/** akhir kontrak mundur jauh tanpa menaikkan perpanjangan: kemungkinan besar HRD bermaksud memperpanjang */
function catatanPerpanjang_(lama, v) {
  return lama && lama.status_kerja === 'Kontrak (PKWT)' && v.status_kerja === 'Kontrak (PKWT)' && tglValid_(lama.akhir_kontrak) && v.akhir_kontrak > tambahHari_(lama.akhir_kontrak, 27) && num_(v.perpanjangan_ke) === num_(lama.perpanjangan_ke) && String(v.mulai_kontrak || '') === String(lama.mulai_kontrak || '') ?
    'Akhir kontrak dicatat sebagai perbaikan tanggal. Bila kontraknya diperpanjang, pilih juga perpanjangan ke berapa supaya uang kompensasi kontrak lama ikut terhitung.' : '';
}
function dataKepegawaian_(p, lama, f) {
  lama = lama || {}; f = f || {};
  var jkMentah = p.jenis_kelamin === undefined ? lama.jenis_kelamin || '' : String(p.jenis_kelamin || '').trim(), jk = /^(l|laki.*|pria|m|male)$/i.test(jkMentah) ? 'L' : /^(p|perempuan|wanita|f|female)$/i.test(jkMentah) ? 'P' : '';
  var stMentah = p.status_kerja === undefined ? lama.status_kerja || '' : String(p.status_kerja || '').trim(), st = STATUS_KERJA.filter(function (x) { return x.toLowerCase() === stMentah.toLowerCase(); })[0] || (/pkwtt|tetap|permanen/i.test(stMentah) ? 'Tetap' : /pkwt|kontrak/i.test(stMentah) ? 'Kontrak (PKWT)' : /percobaan|probation/i.test(stMentah) ? 'Percobaan' : /magang|intern/i.test(stMentah) ? 'Magang' : /harian/i.test(stMentah) ? 'Harian lepas' : '');
  var ak = p.akhir_kontrak === undefined ? String(lama.akhir_kontrak || '') : String(p.akhir_kontrak || '').trim(), ke = Math.round(num_(p.perpanjangan_ke === undefined ? lama.perpanjangan_ke : p.perpanjangan_ke, 0)), mk = p.mulai_kontrak === undefined ? String(lama.mulai_kontrak || '') : String(p.mulai_kontrak || '').trim();
  if (jkMentah && !jk) f.jenis_kelamin = 'Isi L atau P.'; if (stMentah && !st) f.status_kerja = 'Status kepegawaian tidak dikenal.';
  if (ak && !tglValid_(ak)) f.akhir_kontrak = 'Tanggal tidak valid.';
  if (st === 'Tetap' || !st) { ak = ''; ke = 0; }
  if (st === 'Kontrak (PKWT)') { if (!ak) f.akhir_kontrak = 'Wajib diisi untuk karyawan kontrak.'; if (ke < 0 || ke > 2) f.perpanjangan_ke = 'Perpanjangan paling banyak 2 kali.'; } else ke = 0;
  var tm = p.tanggal_masuk === undefined ? lama.tanggal_masuk : p.tanggal_masuk; if (ak && tm && ak < tm) f.akhir_kontrak = 'Harus setelah tanggal masuk.';
  if (!ak) mk = ''; if (mk && !tglValid_(mk)) f.mulai_kontrak = 'Tanggal tidak valid.'; else if (mk && mk >= ak) f[ke > num_(lama.perpanjangan_ke, 0) && ak === String(lama.akhir_kontrak || '') ? 'akhir_kontrak' : 'mulai_kontrak'] = ke > num_(lama.perpanjangan_ke, 0) && ak === String(lama.akhir_kontrak || '') ? 'Isi akhir kontrak yang baru.' : 'Harus sebelum akhir kontrak.'; else if (mk && tglValid_(tm) && mk < tm) f.mulai_kontrak = 'Tidak boleh sebelum tanggal masuk.';
  var ml = String(p.mulai_lama || '').trim(), lalu = riwayatKontrak_(lama).pop(), akl = lalu && !lalu.m ? lalu.s : String(lama.akhir_kontrak || ''); if (ml && (!tglValid_(ml) || ml >= akl || (tglValid_(tm) && ml < tm))) f.mulai_lama = 'Harus sesudah tanggal bergabung dan sebelum kontrak itu berakhir.';
  return { jenis_kelamin: jk, status_kerja: st, akhir_kontrak: ak, perpanjangan_ke: ke, mulai_kontrak: mk };
}
/** pemicu harian: pengingat ke HRD pada H-n (KONTRAK_INGAT_HARI) */
function ingatkanKontrak_() {
  var hari = String(setting_('KONTRAK_INGAT_HARI')).split(',').map(function (x) { return parseInt(x, 10); }).filter(function (x) { return x >= 0; }), n = 0;
  DB.all('Karyawan').forEach(function (k) {
    var sisa = k.status === 'aktif' ? sisaKontrak_(k) : null; if (sisa === null || hari.indexOf(sisa) === -1 || lewatiNotif_(k)) return;
    n += kirimKeAdmin_('KONTRAK_BERAKHIR', k, { nama_karyawan: k.nama, jabatan: k.jabatan || k.status_kerja, tanggal: tglIndo_(k.akhir_kontrak), sisa: sisa, link: tautan_('karyawan') }, k.id) || 0;
  });
  return n;
}
function tokenQrBaru_() {
  var ada = {}; DB.all('Karyawan', true).forEach(function (k) { if (k.token_qr) ada[k.token_qr] = 1; });
  var t; do { t = acak_(10, 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'); } while (ada[t]); return t;
}
function validasiKaryawan_(me, p, lama) {
  var nik = teks_(p.nik, 30), nama = teks_(p.nama, 100), email = teks_(p.email, 120).toLowerCase(), f = {};
  if (!nik) f.nik = 'NIK wajib diisi.'; if (!nama) f.nama = 'Nama wajib diisi.';
  if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) f.email = 'Format email tidak valid.';
  var dupNik = DB.find('Karyawan', function (k) { return String(k.nik).toLowerCase() === nik.toLowerCase() && (!lama || k.id !== lama.id); });
  if (dupNik) f.nik = 'NIK sudah dipakai ' + dupNik.nama + '.';
  if (email) { var dupE = DB.find('Karyawan', function (k) { return k.email && String(k.email).toLowerCase() === email && (!lama || k.id !== lama.id); }); if (dupE) f.email = 'Email sudah dipakai ' + dupE.nama + '.'; }
  var role = SEMUA_PERAN.indexOf(p.role) > -1 ? p.role : 'KARYAWAN';
  if (me.role !== 'SUPERADMIN' && ['SUPERADMIN', 'OWNER', 'HRD'].indexOf(role) > -1 && (!lama || lama.role !== role)) f.role = 'Hanya Super Admin yang dapat memberi peran ' + LABEL_PERAN[role] + '.';
  if (lama && lama.role === 'SUPERADMIN' && me.role !== 'SUPERADMIN') f.role = 'Hanya Super Admin yang dapat mengubah akun Super Admin.';
  var kp = dataKepegawaian_(p, lama, f);
  if (Object.keys(f).length) throw galat_('VALIDATION', 'Periksa kembali isian yang ditandai.', f);
  var hp = String(p.no_hp || '').replace(/[^\d+]/g, '');
  return { jenis_kelamin: kp.jenis_kelamin, status_kerja: kp.status_kerja, akhir_kontrak: kp.akhir_kontrak, perpanjangan_ke: kp.perpanjangan_ke, mulai_kontrak: kp.mulai_kontrak, nik: nik, nama: nama, email: email, no_hp: hp ? hp08_(hp) : '', jabatan: teks_(p.jabatan, 80), id_departemen: teks_(p.id_departemen, 60), id_cabang: teks_(p.id_cabang, 60),
    id_jadwal: teks_(p.id_jadwal, 60), role: role, tanggal_masuk: /^\d{4}-\d{2}-\d{2}$/.test(p.tanggal_masuk || '') ? p.tanggal_masuk : '', id_atasan: teks_(p.id_atasan, 60),
    penanda: (p.penanda || []).filter(function (x) { return PENANDA[x]; }).concat(penandaContoh_(lama) ? ['CONTOH'] : []).join(','),   // tanda data contoh tidak hilang saat datanya diubah
    cakupan_cabang: (p.cakupan_cabang || []).join(',') };
}
/** hal yang perlu dibereskan sebelum karyawan mulai absen (kartu "Persiapan" di dashboard Super Admin) */
function siapPakai_() {
  var o = { contoh: 0, asli: 0, mulai: setting_('MULAI_PAKAI'), adminTerjadwal: false };
  DB.all('Karyawan').forEach(function (k) {
    if (penandaContoh_(k)) o.contoh++; else if (k.role !== 'SUPERADMIN') { if (k.status === 'aktif') o.asli++; }
    else if (k.nik === 'admin' && k.status === 'aktif' && jadwalKaryawan_(k)) o.adminTerjadwal = true;
  });
  return o;
}
function sinyalDari_(r) { return parseJson_(r.sinyal, []).map(function (s) { return s.l; }); }

function aksiAdmin_() {
  var ADM = ['SUPERADMIN', 'OWNER', 'HRD', 'MANAGER'];
  return {
    /* ---------- Referensi untuk isian ---------- */
    'ref.data': { roles: ADM, fn: function (ctx) {
      return { departemen: DB.all('Departemen').map(function (d) { return { id: d.id, nama: d.nama }; }),
        cabang: DB.all('Cabang').map(function (c) { return { id: c.id, nama: c.nama, lat: num_(c.lat), lng: num_(c.lng), radius: num_(c.radius_meter, 100) }; }),
        jadwal: DB.all('Jadwal').map(function (j) { return { id: j.id, nama: j.nama_shift, jam: j.jam_masuk + '–' + j.jam_pulang }; }),
        karyawan: karyawanCakupan_(ctx.me).map(function (k) { return { id: k.id, nama: k.nama, nik: k.nik, id_departemen: k.id_departemen }; }),
        statusKerja: STATUS_KERJA, peran: SEMUA_PERAN.map(function (r) { return { id: r, nama: LABEL_PERAN[r] }; }), penanda: Object.keys(PENANDA).map(function (k) { return { id: k, nama: PENANDA[k] }; }) };
    } },

    /* ---------- Dashboard ---------- */
    'dash.data': { roles: ADM, fn: function (ctx, p) {
      var me = ctx.me, now = Date.now(), hariIni = tanggal_(), tgl = /^\d{4}-\d{2}-\d{2}$/.test(p.tanggal || '') ? p.tanggal : hariIni;
      var daftar = karyawanCakupan_(me, { id_cabang: p.id_cabang }), ids = {}; daftar.forEach(function (k) { ids[k.id] = 1; });
      var dari = tambahHari_(tgl, -29), bulanMulai = tgl.slice(0, 8) + '01';
      var kx = konteksHari_(dari < bulanMulai ? dari : bulanMulai, tgl, function (r) { return ids[r.id_karyawan]; });
      var kpi = { terjadwal: 0, hadir: 0, terlambat: 0, belum: 0, izin: 0, ditandai: 0, alpa: 0, pulang: 0 }, belum = [], kemarin = { hadir: 0, terlambat: 0 };
      daftar.forEach(function (k) {
        var s = statusHari_(k, tgl, kx, now);
        if (s.kode !== 'libur' && s.kode !== 'nonaktif') kpi.terjadwal++;
        if (s.kode === 'hadir' || s.kode === 'terlambat' || s.kode === 'ditandai') kpi.hadir++;
        if (s.kode === 'terlambat') kpi.terlambat++;
        if (s.kode === 'ditandai') kpi.ditandai++;
        if (s.kode === 'izin' || s.kode === 'cuti') kpi.izin++;
        if (s.kode === 'alpa') kpi.alpa++;
        if (s.pulang) kpi.pulang++;
        if (s.kode === 'belum' || s.kode === 'alpa') { kpi.belum++; belum.push({ id: k.id, nama: k.nama, nik: k.nik, departemen: namaRef_('Departemen', k.id_departemen), jam: s.jadwal.ada ? s.jadwal.jam_masuk : '-', kode: s.kode, hp: k.no_hp ? 1 : 0 }); }
        var sk = statusHari_(k, tambahHari_(tgl, -1), kx, now);
        if (sk.kode === 'hadir' || sk.kode === 'terlambat' || sk.kode === 'ditandai') kemarin.hadir++;
        if (sk.kode === 'terlambat') kemarin.terlambat++;
      });
      // tren 14 hari
      var tren = rentangTanggal_(tambahHari_(tgl, -13), tgl).map(function (t) {
        var o = { tgl: t, hadir: 0, terlambat: 0, alpa: 0, izin: 0, terjadwal: 0 };
        daftar.forEach(function (k) { var s = statusHari_(k, t, kx, now); if (s.kode === 'libur' || s.kode === 'nonaktif' || s.kode === 'akan') return; o.terjadwal++;
          if (s.kode === 'hadir' || s.kode === 'terlambat' || s.kode === 'ditandai') o.hadir++; if (s.kode === 'terlambat') o.terlambat++; if (s.kode === 'alpa') o.alpa++; if (s.kode === 'izin' || s.kode === 'cuti') o.izin++; });
        return o;
      });
      // ketepatan waktu & keterlambatan per departemen (bulan berjalan)
      var tepat = { tepat: 0, terlambat: 0, ditandai: 0 }, perDept = {};
      kx.rows.forEach(function (r) {
        if (r.tanggal < bulanMulai || r.jenis !== 'masuk' || !sah_(r)) return;
        if (r.status === 'terlambat') tepat.terlambat++; else if (r.status === 'ditandai') tepat.ditandai++; else tepat.tepat++;
        if (r.status === 'terlambat' || num_(r.telat_menit) > 0) { var k = DB.get('Karyawan', r.id_karyawan), dn = namaRef_('Departemen', k && k.id_departemen) || 'Tanpa departemen'; perDept[dn] = (perDept[dn] || 0) + 1; }
      });
      // izin/cuti/lembur 6 bulan
      var bulan6 = []; for (var i = 5; i >= 0; i--) { var d = new Date(tgl + 'T12:00:00Z'); d.setUTCMonth(d.getUTCMonth() - i, 1); bulan6.push(d.toISOString().slice(0, 7)); }
      var pengajuan = bulan6.map(function (b) { return { bulan: b, izin: 0, cuti: 0, lembur: 0 }; });
      DB.all('Pengajuan').forEach(function (x) { if (x.status !== 'disetujui' || !ids[x.id_karyawan]) return; var ix = bulan6.indexOf(String(x.tanggal_mulai).slice(0, 7)); if (ix > -1 && pengajuan[ix][x.jenis] !== undefined) pengajuan[ix][x.jenis] += x.jenis === 'lembur' ? 1 : num_(x.durasi, 1); });
      // kecurigaan per minggu (8 minggu)
      var minggu = []; for (var w = 7; w >= 0; w--) minggu.push({ mulai: tambahHari_(tgl, -w * 7 - 6), sampai: tambahHari_(tgl, -w * 7), jumlah: 0 });
      var logs = DB.all('Log_Kecurigaan').filter(function (l) { return ids[l.id_karyawan]; });
      logs.forEach(function (l) { minggu.forEach(function (m) { if (l.tanggal >= m.mulai && l.tanggal <= m.sampai) m.jumlah++; }); });
      var terbaru = logs.filter(function (l) { return l.status_tindak_lanjut === 'baru'; }).sort(function (a, b) { return a.created_at < b.created_at ? 1 : -1; }).slice(0, 8).map(function (l) {
        var k = DB.get('Karyawan', l.id_karyawan) || {}; return { id: l.id, nama: k.nama, tanggal: l.tanggal, detail: l.detail, tingkat: l.tingkat, skor: num_(l.skor), id_absensi: l.id_absensi, id_karyawan: l.id_karyawan };
      });
      var aktivitas = kx.rows.filter(function (r) { return r.tanggal === tgl && sah_(r); }).sort(function (a, b) { return num_(b.ts) - num_(a.ts); }).slice(0, 8).map(function (r) {
        var k = DB.get('Karyawan', r.id_karyawan) || {}; return { nama: k.nama, jenis: r.jenis, jam: String(r.waktu_server).slice(11, 16), status: r.status, metode: r.metode, id_karyawan: r.id_karyawan };
      });
      var kontrak = levelFitur_(me, 'karyawan') === 'tidak' ? [] : daftar.filter(function (k) { var x = sisaKontrak_(k); return x !== null && x <= 45; })
        .map(function (k) { return { id: k.id, nama: k.nama, status: k.status_kerja, akhir: k.akhir_kontrak, sisa: sisaKontrak_(k) }; }).sort(function (a, b) { return a.sisa - b.sisa; });
      return { siap: me.role === 'SUPERADMIN' ? siapPakai_() : null, kontrak: kontrak.slice(0, 20), tgl: tgl, hariIni: hariIni, total: daftar.length, kpi: kpi, kemarin: kemarin, belum: belum.slice(0, 100), tren: tren, tepat: tepat,
        perDept: Object.keys(perDept).map(function (n) { return { nama: n, jumlah: perDept[n] }; }).sort(function (a, b) { return b.jumlah - a.jumlah; }).slice(0, 8),
        pengajuan: pengajuan, kecurigaan: minggu.map(function (m) { return { label: tglIndo_(m.sampai).slice(0, 6), jumlah: m.jumlah }; }), terbaru: terbaru, aktivitas: aktivitas,
        menunggu: DB.all('Pengajuan').filter(function (x) { return x.status === 'menunggu' && bolehPutus_(me, x); }).length };
    } },

    'dash.ingatkan': { tulis: true, roles: ['SUPERADMIN', 'HRD', 'MANAGER'], fn: function (ctx, p) {
      var lingkup = cakupan_(ctx.me), n = 0, ids = (p.ids || []).slice(0, 300);
      ids.forEach(function (id) {
        var k = DB.get('Karyawan', id); if (!k || !lingkup(k)) return;
        var j = jadwalKaryawan_(k);                          // jadwal hari ini
        if (kirimNotif_('PENGINGAT_ABSEN', [{ penerima: penerimaDari_(k), vars: { jam_masuk: j ? j.jam_masuk : '-' }, refId: k.id }], { paksa: true })) n++;
      });
      audit_(ctx, 'dash.ingatkan', 'Karyawan', '', null, { jumlah: ids.length });
      return { antre: n, pesan: n ? n + ' karyawan akan menerima pengingat.' + (ids.length > n ? ' ' + (ids.length - n) + ' lainnya belum bisa dihubungi: nomor atau email kosong, dan notifikasi HP belum dinyalakan.' : '') : 'Tidak ada pengingat terkirim. Nyalakan notifikasi WhatsApp atau email di Pengaturan, atau minta karyawan menyalakan notifikasi di HP masing-masing.' };
    } },

    /* ---------- Monitoring absensi harian ---------- */
    'monitor.list': { roles: ADM, fn: function (ctx, p) {
      var me = ctx.me, now = Date.now(), tgl = /^\d{4}-\d{2}-\d{2}$/.test(p.tanggal || '') ? p.tanggal : tanggal_();
      var daftar = karyawanCakupan_(me, p), ids = {}; daftar.forEach(function (k) { ids[k.id] = 1; });
      var kx = konteksHari_(tgl, tgl, function (r) { return ids[r.id_karyawan]; }), q = String(p.q || '').toLowerCase(), ist = istirahatRentang_(tgl, tgl, function (r) { return ids[r.id_karyawan]; }), pakaiIst = modulAktif_('ISTIRAHAT');
      var barisIst = function (k, s) { var o = ringkasIstirahat_(ist[k.id + '|' + tgl] || [], s, now), kode = kodeIstirahat_(o, s, now); return kode ? { kode: kode, jam: teksIstirahat_(o), menit: o.menit, tutup: o.tutup, jatah: o.jatah, toleransi: o.toleransi, lewat: o.lewat, lupa: o.lupa, sejak: o.jalan ? o.jalan.tMulai : 0 } : null; };
      var baris = daftar.map(function (k) {
        var s = statusHari_(k, tgl, kx, now), m = s.masuk, pl = s.pulang;
        return { id: k.id, nik: k.nik, nama: k.nama, departemen: namaRef_('Departemen', k.id_departemen), id_departemen: k.id_departemen, cabang: namaRef_('Cabang', k.id_cabang),
          istirahat: pakaiIst && m ? barisIst(k, s) : null, kode: s.kode, label: s.kode === 'nonaktif' ? (s.jadwal.ada ? 'Tidak dihitung' : 'Tanpa jadwal') : LABEL_STATUS_HARI[s.kode], kategori: s.kategori || '', jadwal: s.jadwal.ada ? s.jadwal.jam_masuk + '–' + s.jadwal.jam_pulang : 'Fleksibel', tukar: s.jadwal.tukar ? namaRef_('Karyawan', s.jadwal.tukar) : '', ditolak: s.ditolak,
          masuk: m ? { id: m.id, jam: String(m.waktu_server).slice(11, 16), status: m.status, telat: num_(m.telat_menit), jarak: m.jarak_ke_kantor === '' ? null : num_(m.jarak_ke_kantor), skor: m.skor_wajah === '' ? null : num_(m.skor_wajah), metode: m.metode, lat: num_(m.lat, null), lng: num_(m.lng, null), foto: m.link_foto ? 1 : 0 } : null,
          pulang: pl ? { id: pl.id, jam: String(pl.waktu_server).slice(11, 16), status: pl.status, jarak: pl.jarak_ke_kantor === '' ? null : num_(pl.jarak_ke_kantor), skor: pl.skor_wajah === '' ? null : num_(pl.skor_wajah), metode: pl.metode, lat: num_(pl.lat, null), lng: num_(pl.lng, null), foto: pl.link_foto ? 1 : 0 } : null };
      }).filter(function (b) {
        if (q && (b.nama + ' ' + b.nik).toLowerCase().indexOf(q) === -1) return false;
        var st = p.status || 'semua';
        if (st === 'semua') return true;
        if (st === 'hadir') return b.kode === 'hadir' || b.kode === 'terlambat' || b.kode === 'ditandai';
        if (st === 'izin') return b.kode === 'izin' || b.kode === 'cuti';
        if (st === 'belum') return b.kode === 'belum' || b.kode === 'alpa';
        if (st === 'ditolak') return b.ditolak > 0;
        if (st === 'istirahat') return !!b.istirahat && b.istirahat.kode === 'jalan'; if (st === 'ist-lewat') return !!b.istirahat && (b.istirahat.lewat > 0 || b.istirahat.lupa > 0);
        return b.kode === st;
      });
      var ring = { hadir: 0, terlambat: 0, ditandai: 0, belum: 0, izin: 0, libur: 0 };
      baris.forEach(function (b) { if (b.kode === 'hadir' || b.kode === 'terlambat' || b.kode === 'ditandai') ring.hadir++; if (b.kode === 'terlambat') ring.terlambat++; if (b.kode === 'ditandai') ring.ditandai++;
        if (b.kode === 'belum' || b.kode === 'alpa') ring.belum++; if (b.kode === 'izin' || b.kode === 'cuti') ring.izin++; if (b.kode === 'libur') ring.libur++; });
      return { tgl: tgl, baris: baris.sort(function (a, b) { return a.nama < b.nama ? -1 : 1; }), ringkas: ring, istirahat: pakaiIst ? 1 : 0, server: now,
        cabang: DB.all('Cabang').map(function (c) { return { id: c.id, nama: c.nama, lat: num_(c.lat), lng: num_(c.lng), radius: num_(c.radius_meter, 100) }; }) };
    } },

    'monitor.detail': { roles: ADM, fn: function (ctx, p) {
      var k = DB.get('Karyawan', p.id_karyawan); wajib_(k && cakupan_(ctx.me)(k), 'Karyawan tidak ditemukan dalam cakupan Anda.');
      var tgl = /^\d{4}-\d{2}-\d{2}$/.test(p.tanggal || '') ? p.tanggal : tanggal_();
      var rows = DB.all(tabAbsensi_(tgl)).filter(function (r) { return r.id_karyawan === k.id && r.tanggal === tgl; }).sort(function (a, b) { return num_(a.ts) - num_(b.ts); });
      var bio = DB.get('Biometrik', k.id), j = jadwalPada_(k, tgl, setLibur_());
      var logs = DB.all('Log_Kecurigaan').filter(function (l) { return l.id_karyawan === k.id && l.tanggal === tgl; }), rk = rekamanSatuHari_(k, tgl), sx = { masuk: rk.masuk, pulang: rk.pulang, jadwal: j }, ist = modulAktif_('ISTIRAHAT') ? ringkasIstirahat_(istirahatHari_(k, tgl), sx, Date.now()) : null;
      if (ist) ist.kode = kodeIstirahat_(ist, sx, Date.now());
      return { istirahat: ist && (ist.daftar.length || (rk.masuk && ist.jatah)) ? ist : null, bisaKoreksi: levelFitur_(ctx.me, 'absensi') === 'crud' && (ctx.me.role === 'SUPERADMIN' || ctx.me.role === 'HRD') && k.id !== ctx.me.id && tgl <= tanggal_(zonaKaryawan_(k)) && tgl >= tambahHari_(tanggal_(), -KOREKSI_HRD_HARI),
        karyawan: karyawanPublik_(k), tgl: tgl, jadwal: j.ada ? j.nama + ' ' + j.jam_masuk + '–' + j.jam_pulang + (j.tukar ? ' (tukar shift dengan ' + namaRef_('Karyawan', j.tukar) + ')' : '') : 'Fleksibel', foto_ref: bio && bio.foto_ref ? 1 : 0,
        wajah: bio ? (bio.emb ? bio.status : bio.status || 'belum') : 'belum', cabang: (function (c) { return c ? { nama: c.nama, lat: num_(c.lat), lng: num_(c.lng), radius: num_(c.radius_meter, 100) } : null; })(cabangKaryawan_(k)),
        rekaman: rows.map(function (r) {
          var dev = DB.get('Perangkat', r.id_perangkat), pt = DB.get('Karyawan', r.id_petugas), rv = DB.get('Karyawan', r.ditinjau_oleh);
          return { id: r.id, jenis: r.jenis, waktu: r.waktu_server, waktu_klien: r.waktu_klien, status: r.status, status_dasar: r.status_dasar, telat: num_(r.telat_menit),
            lat: num_(r.lat, null), lng: num_(r.lng, null), akurasi: num_(r.akurasi_gps, null), jarak: r.jarak_ke_kantor === '' ? null : num_(r.jarak_ke_kantor), skor_wajah: r.skor_wajah === '' ? null : num_(r.skor_wajah),
            liveness: r.status_liveness, risiko: num_(r.skor_risiko), sinyal: sinyalDari_(r), metode: r.metode, luring: tanpaSinyal_(r) ? 1 : 0, petugas: pt ? pt.nama : '', foto: r.link_foto ? 1 : 0,
            perangkat: dev ? dev.model + ' (' + dev.status + ')' : '', catatan: r.catatan, ditinjau: rv ? rv.nama : '' };
        }),
        kecurigaan: logs.map(function (l) { return { id: l.id, id_absensi: l.id_absensi, detail: l.detail, tingkat: l.tingkat, skor: num_(l.skor), status: l.status_tindak_lanjut, catatan: l.catatan_tinjau }; }) };
    } },

    /* Koreksi langsung oleh HRD: alasan wajib, rekaman lama tetap tersimpan, nilai lama & baru masuk audit log */
    'absen.koreksiHrd': { tulis: true, roles: ['SUPERADMIN', 'HRD'], fn: function (ctx, p) {
      var k = DB.get('Karyawan', p.id_karyawan), tgl = String(p.tanggal || ''); wajib_(k && cakupan_(ctx.me)(k), 'Karyawan tidak ditemukan dalam cakupan Anda.');
      wajib_(k.id !== ctx.me.id, 'Absen Anda sendiri harus dikoreksi oleh orang lain. Ajukan lewat halaman Pengajuan.');
      wajib_(tglValid_(tgl) && tgl <= tanggal_(zonaKaryawan_(k)), 'Tanggal tidak valid.'); wajib_(tgl >= tambahHari_(tanggal_(), -KOREKSI_HRD_HARI), 'Koreksi paling lama ' + KOREKSI_HRD_HARI + ' hari ke belakang.');
      var alasan = teks_(p.alasan, 300); wajib_(alasan.length >= 5, 'Tuliskan alasan koreksi (minimal 5 karakter).', { alasan: 'Minimal 5 karakter.' });
      var h;
      if (p.hapusPulang) {
        var r = rekamanSatuHari_(k, tgl).pulang; wajib_(r, 'Belum ada absen pulang pada tanggal ini.');
        DB.update(tabAbsensi_(tgl), r.id, { status: 'diganti', catatan: [r.catatan, 'Absen pulang dibatalkan oleh ' + ctx.me.nama + ': ' + alasan].filter(String).join(' | '), ditinjau_oleh: ctx.me.id });
        h = { lama: { pulang: String(r.waktu_server).slice(0, 16) + ' (' + r.status + ')' }, baru: { pulang: 'dibatalkan' } };
      } else h = terapkanKoreksi_(ctx, k, tgl, periksaKoreksi_(k, tgl, p.jam_masuk, p.jam_pulang), alasan);
      h.baru.alasan = alasan;
      audit_(ctx, 'absen.koreksi', tabAbsensi_(tgl), k.id, h.lama, h.baru);
      return { pesan: 'Absen ' + k.nama + ' tanggal ' + tglIndo_(tgl) + ' dikoreksi.' };
    } },

    /* ---------- Pusat kecurigaan ---------- */
    'curiga.list': { roles: ADM, fn: function (ctx, p) {
      var lingkup = cakupan_(ctx.me), st = p.status || 'baru';
      var rows = DB.all('Log_Kecurigaan').filter(function (l) {
        var k = DB.get('Karyawan', l.id_karyawan); if (!lingkup(k)) return false;
        if (st !== 'semua' && (st === 'baru' ? l.status_tindak_lanjut !== 'baru' : l.status_tindak_lanjut === 'baru')) return false;
        return !p.tingkat || p.tingkat === 'semua' || l.tingkat === p.tingkat;
      }).sort(function (a, b) { return a.created_at < b.created_at ? 1 : -1; }).slice(0, 400);
      var hitung = { rendah: 0, sedang: 0, tinggi: 0, baru: 0 };
      DB.all('Log_Kecurigaan').forEach(function (l) { if (l.status_tindak_lanjut === 'baru' && lingkup(DB.get('Karyawan', l.id_karyawan))) { hitung.baru++; hitung[l.tingkat] = (hitung[l.tingkat] || 0) + 1; } });
      return { hitung: hitung, daftar: rows.map(function (l) {
        var k = DB.get('Karyawan', l.id_karyawan) || {}, a = DB.get(tabAbsensi_(l.tanggal), l.id_absensi) || {}, rv = DB.get('Karyawan', l.ditinjau_oleh);
        return { id: l.id, id_absensi: l.id_absensi, id_karyawan: l.id_karyawan, nama: k.nama, nik: k.nik, departemen: namaRef_('Departemen', k.id_departemen), tanggal: l.tanggal,
          jam: String(a.waktu_server || '').slice(11, 16), jenis: a.jenis, metode: a.metode, sinyal: String(l.jenis_sinyal || '').split(',').filter(String), detail: l.detail, skor: num_(l.skor),
          tingkat: l.tingkat, status: l.status_tindak_lanjut, catatan: l.catatan_tinjau, peninjau: rv ? rv.nama : '', waktu_tinjau: l.waktu_tinjau, status_absen: a.status };
      }) };
    } },

    'curiga.tindak': { tulis: true, roles: ['HRD', 'MANAGER'], fn: function (ctx, p) {
      var lingkup = cakupan_(ctx.me), ids = Array.isArray(p.ids) ? p.ids.slice(0, 100) : [p.id], aksi = p.aksi, catatan = teks_(p.catatan, 300), n = 0;
      wajib_(['terima', 'tolak', 'ulang'].indexOf(aksi) > -1, 'Tindakan tidak dikenal.');
      wajib_(aksi === 'terima' || catatan.length >= 3, 'Tuliskan catatan untuk karyawan.', { catatan: 'Wajib diisi.' });
      ids.forEach(function (id) {
        var l = DB.get('Log_Kecurigaan', id); if (!l || l.status_tindak_lanjut !== 'baru') return;
        var k = DB.get('Karyawan', l.id_karyawan); if (!lingkup(k)) return;
        var tab = tabAbsensi_(l.tanggal), a = DB.get(tab, l.id_absensi);
        if (a && a.status !== 'diganti') {
          var stBaru = aksi === 'terima' ? (a.status_dasar || 'valid') : 'ditolak';
          DB.update(tab, a.id, { status: stBaru, ditinjau_oleh: ctx.me.id, catatan: [a.catatan, aksi === 'ulang' ? 'Diminta absen ulang: ' + catatan : catatan].filter(String).join(' | ') });
        }
        DB.update('Log_Kecurigaan', l.id, { status_tindak_lanjut: aksi === 'terima' ? 'diterima' : aksi === 'tolak' ? 'ditolak' : 'minta_ulang', ditinjau_oleh: ctx.me.id, catatan_tinjau: catatan, waktu_tinjau: waktu_() });
        if (aksi === 'ulang') kirimNotif_('VERIFIKASI_ULANG', [{ penerima: penerimaDari_(k), vars: { jenis: a ? a.jenis : '', tanggal: tglIndo_(l.tanggal), catatan: catatan }, refId: l.id }]);
        audit_(ctx, 'curiga.tindak', 'Log_Kecurigaan', l.id, { status: 'baru', absensi: a && a.status }, { aksi: aksi, catatan: catatan });
        n++;
      });
      wajib_(n > 0, 'Tidak ada kasus yang dapat ditindak.');
      return { diproses: n };
    } },

    /* ---------- Karyawan ---------- */
    'karyawan.list': { roles: ADM, fn: function (ctx, p) {
      var lingkup = cakupan_(ctx.me), bio = petaId_(DB.all('Biometrik')), dev = {};
      DB.all('Perangkat').forEach(function (d) { var o = dev[d.id_karyawan] = dev[d.id_karyawan] || { aktif: 0, menunggu: 0 }; if (d.status === 'aktif') o.aktif++; if (d.status === 'menunggu') o.menunggu++; });
      return { daftar: DB.all('Karyawan').filter(lingkup).map(function (k) {
        var o = karyawanPublik_(k), b = bio[k.id];
        o.wajah = b ? (b.emb ? b.status : b.status || 'belum') : 'belum'; o.perangkat = dev[k.id] || { aktif: 0, menunggu: 0 };
        return o;
      }).sort(function (a, b) { return a.nama < b.nama ? -1 : 1; }) };
    } },

    'karyawan.simpan': { tulis: true, roles: ['SUPERADMIN', 'HRD'], fn: function (ctx, p) {
      var lama = p.id ? DB.get('Karyawan', p.id) : null;
      if (p.id) wajib_(lama && cakupan_(ctx.me)(lama), 'Karyawan tidak ditemukan dalam cakupan Anda.');
      var v = validasiKaryawan_(ctx.me, p, lama);
      if (ctx.me.role === 'HRD' && ctx.me.cakupan_cabang.length) wajib_(ctx.me.cakupan_cabang.indexOf(v.id_cabang) > -1, 'Cabang di luar cakupan Anda.', { id_cabang: 'Di luar cakupan.' });
      if (lama) {
        var ingat = [catatanKontrak_(v), catatanPerpanjang_(lama, v)].filter(String).join(' '), patch = Object.assign({}, v, geserKontrak_(lama, v, p.mulai_lama)), sebelum = karyawanPublik_(lama), pindah = String(lama.id_jadwal || '') !== v.id_jadwal; delete patch.id_jadwal;
        if (lama.role !== v.role || (lama.status !== 'aktif')) patch.sesi_ver = num_(lama.sesi_ver, 0) + 1;
        DB.update('Karyawan', lama.id, patch);
        if (pindah) tetapkanJadwal_(lama, { id_jadwal: v.id_jadwal }, tanggal_(zonaKaryawan_(lama)), ctx.me.id, 'Diubah dari data karyawan');   // hari yang sudah lewat tetap memakai jadwal lama
        audit_(ctx, 'karyawan.ubah', 'Karyawan', lama.id, sebelum, v); var ids = {}; ids[lama.id] = 1;
        return { id: lama.id, peringatan: ingat, tukarBatal: rapikanTukar_(ids) };
      }
      var sandi = sandiAcak_(10), salt = uuid_();
      var row = Object.assign({ status: 'aktif', password_hash: hashPass_(sandi, salt), salt: salt, wajib_ganti_sandi: 1, sesi_ver: 0, token_qr: tokenQrBaru_(), optout_pengumuman: 0, status_wa: '' }, v);
      DB.insert('Karyawan', [row]);
      audit_(ctx, 'karyawan.tambah', 'Karyawan', row.id, null, v);
      if (p.kirimAkun) kirimNotif_('AKUN_BARU', [{ penerima: penerimaDari_(row), vars: { nik: row.nik, sandi: sandi }, refId: row.id }], { paksa: true });
      return { id: row.id, sandi_awal: sandi, peringatan: catatanKontrak_(v) };
    } },

    'karyawan.status': { tulis: true, roles: ['SUPERADMIN', 'HRD'], fn: function (ctx, p) {
      var k = DB.get('Karyawan', p.id); wajib_(k && cakupan_(ctx.me)(k), 'Karyawan tidak ditemukan.');
      wajib_(k.id !== ctx.me.id, 'Anda tidak dapat menonaktifkan akun sendiri.');
      wajib_(k.role !== 'SUPERADMIN' || ctx.me.role === 'SUPERADMIN', 'Hanya Super Admin yang dapat mengubah akun Super Admin.');
      var st = p.status === 'aktif' ? 'aktif' : 'nonaktif', hariIni = tanggal_(), keluar = '', isi = {};
      if (st === 'nonaktif') {                                                     // hari terakhir bekerja: dasar slip gaji terakhir. Tanggal mendatang = tetap aktif sampai hari itu lewat (pekerjaanHarian_)
        keluar = String(p.tanggal_keluar || '').slice(0, 10) || (k.status === 'nonaktif' ? String(k.tanggal_keluar || '').slice(0, 10) : '') || hariIni; var masuk = String(k.tanggal_masuk || '').slice(0, 10);
        wajib_(tglValid_(keluar), 'Hari terakhir bekerja tidak valid.', { tanggal_keluar: 'Isi tanggal.' }); wajib_(!tglValid_(masuk) || keluar >= masuk, 'Hari terakhir bekerja sebelum tanggal masuk (' + tglIndo_(masuk) + ').', { tanggal_keluar: 'Setelah tanggal masuk.' });
        wajib_(keluar <= tambahHari_(hariIni, 92), 'Hari terakhir bekerja paling lama 3 bulan ke depan.', { tanggal_keluar: 'Paling lama 3 bulan ke depan.' });
        if (keluar > hariIni) st = 'aktif';
      }
      isi = { status: st, tanggal_keluar: keluar }; if (st !== k.status || st === 'nonaktif') isi.sesi_ver = num_(k.sesi_ver, 0) + 1;
      DB.update('Karyawan', k.id, isi);
      audit_(ctx, 'karyawan.status', 'Karyawan', k.id, { status: k.status, tanggal_keluar: k.tanggal_keluar || '' }, { status: st, tanggal_keluar: keluar });
      var ids = {}; ids[k.id] = 1;
      return { status: st, tanggal_keluar: keluar, terjadwal: st === 'aktif' && !!keluar, tukarBatal: rapikanTukar_(ids) };
    } },

    'karyawan.resetSandi': { tulis: true, roles: ['SUPERADMIN', 'HRD'], fn: function (ctx, p) {
      var k = DB.get('Karyawan', p.id); wajib_(k && cakupan_(ctx.me)(k), 'Karyawan tidak ditemukan.');
      wajib_(k.role !== 'SUPERADMIN' || ctx.me.role === 'SUPERADMIN', 'Hanya Super Admin yang dapat mereset akun Super Admin.');
      var sandi = sandiAcak_(10), salt = uuid_();
      DB.update('Karyawan', k.id, { password_hash: hashPass_(sandi, salt), salt: salt, wajib_ganti_sandi: 1, sesi_ver: num_(k.sesi_ver, 0) + 1 });
      audit_(ctx, 'karyawan.resetSandi', 'Karyawan', k.id);
      if (p.kirimAkun) kirimNotif_('AKUN_BARU', [{ penerima: penerimaDari_(k), vars: { nik: k.nik, sandi: sandi }, refId: k.id }], { paksa: true });
      return { sandi_awal: sandi };
    } },

    'karyawan.tokenQr': { tulis: true, roles: ['SUPERADMIN', 'HRD'], fn: function (ctx, p) {
      var k = DB.get('Karyawan', p.id); wajib_(k && cakupan_(ctx.me)(k), 'Karyawan tidak ditemukan.');
      var t = tokenQrBaru_(); DB.update('Karyawan', k.id, { token_qr: t });
      audit_(ctx, 'karyawan.tokenQr', 'Karyawan', k.id);
      return { token_qr: t };
    } },

    /* impor CSV: upsert idempoten berdasarkan NIK (pola gas-migrasi-database), dukung pratinjau */
    'karyawan.impor': { tulis: true, roles: ['SUPERADMIN', 'HRD'], fn: function (ctx, p) {
      var rows = (p.rows || []).slice(0, 2000), dry = p.dryRun !== false, hasil = { tambah: 0, ubah: 0, lewati: 0, galat: [], akun: [] };
      var cariNama = function (t, kol, nama) { nama = String(nama || '').trim().toLowerCase(); if (!nama) return ''; var r = DB.find(t, function (x) { return String(x[kol]).toLowerCase() === nama; }); return r ? r.id : null; };
      var dilihat = {};
      rows.forEach(function (r, i) {
        var nik = teks_(r.nik, 30); if (!nik || !teks_(r.nama)) { hasil.galat.push('Baris ' + (i + 2) + ': NIK dan nama wajib.'); hasil.lewati++; return; }
        if (dilihat[nik.toLowerCase()]) { hasil.galat.push('Baris ' + (i + 2) + ': NIK ' + nik + ' ganda di berkas.'); hasil.lewati++; return; }
        dilihat[nik.toLowerCase()] = 1;
        var dept = cariNama('Departemen', 'nama', r.departemen), cab = cariNama('Cabang', 'nama', r.cabang), jad = cariNama('Jadwal', 'nama_shift', r.jadwal);
        if (dept === null || cab === null || jad === null) { hasil.galat.push('Baris ' + (i + 2) + ': ' + (dept === null ? 'departemen "' + r.departemen + '" ' : '') + (cab === null ? 'cabang "' + r.cabang + '" ' : '') + (jad === null ? 'jadwal "' + r.jadwal + '" ' : '') + 'tidak ditemukan.'); hasil.lewati++; return; }
        var lama = DB.find('Karyawan', function (k) { return String(k.nik).toLowerCase() === nik.toLowerCase(); });
        var role = String(r.role || '').toUpperCase(); if (SEMUA_PERAN.indexOf(role) === -1) role = lama ? lama.role : 'KARYAWAN';
        var data = { nik: nik, nama: teks_(r.nama, 100), email: teks_(r.email, 120).toLowerCase(), no_hp: r.no_hp ? hp08_(String(r.no_hp)) : '', jabatan: teks_(r.jabatan, 80),
          id_departemen: dept || (lama ? lama.id_departemen : ''), id_cabang: cab || (lama ? lama.id_cabang : ''), id_jadwal: jad || (lama ? lama.id_jadwal : ''), role: role,
          tanggal_masuk: /^\d{4}-\d{2}-\d{2}$/.test(r.tanggal_masuk || '') ? r.tanggal_masuk : (lama ? lama.tanggal_masuk : '') };
        ['jenis_kelamin', 'status_kerja', 'akhir_kontrak', 'perpanjangan_ke', 'mulai_kontrak'].forEach(function (f) { if (teks_(r[f])) data[f] = teks_(r[f], 40); });
        try { var sah = validasiKaryawan_(ctx.me, data, lama); ['jenis_kelamin', 'status_kerja', 'akhir_kontrak', 'perpanjangan_ke', 'mulai_kontrak'].forEach(function (f) { data[f] = sah[f]; }); } catch (e) { hasil.galat.push('Baris ' + (i + 2) + ': ' + Object.keys(e.fields || {}).map(function (k) { return e.fields[k]; }).join(' ')); hasil.lewati++; return; }
        if (lama) {
          var beda = ['nama', 'email', 'no_hp', 'jabatan', 'id_departemen', 'id_cabang', 'id_jadwal', 'tanggal_masuk', 'jenis_kelamin', 'status_kerja', 'akhir_kontrak', 'perpanjangan_ke', 'mulai_kontrak'].filter(function (f) { return data[f] && String(lama[f]) !== String(data[f]); });
          if (!beda.length) { hasil.lewati++; return; }
          var patch = {}; beda.forEach(function (f) { patch[f] = data[f]; });                // peran/status/sandi tidak ditimpa
          if (!dry) ubahKaryawan_(lama, patch, ctx.me.id, 'Impor CSV');
          hasil.ubah++;
        } else {
          if (!dry) {
            var sandi = sandiAcak_(10), salt = uuid_();
            DB.insert('Karyawan', [Object.assign({ status: 'aktif', password_hash: hashPass_(sandi, salt), salt: salt, wajib_ganti_sandi: 1, sesi_ver: 0, token_qr: tokenQrBaru_() }, data)]);
            hasil.akun.push({ nik: nik, nama: data.nama, sandi_awal: sandi });
          }
          hasil.tambah++;
        }
      });
      if (!dry && hasil.ubah) rapikanTukar_();
      if (!dry) audit_(ctx, 'karyawan.impor', 'Karyawan', '', null, { tambah: hasil.tambah, ubah: hasil.ubah, lewati: hasil.lewati });
      hasil.dryRun = dry; hasil.galat = hasil.galat.slice(0, 50);
      return hasil;
    } },

    /* ---------- Saldo cuti ---------- */
    'cuti.saldo': { roles: ADM, fn: function (ctx, p) {
      var th = /^\d{4}$/.test(String(p.tahun || '')) ? String(p.tahun) : tanggal_().slice(0, 4), per = {};
      DB.all('Pengajuan').forEach(function (x) { if (x.jenis === 'cuti') (per[x.id_karyawan] = per[x.id_karyawan] || []).push(x); });
      return { tahun: th, daftar: karyawanCakupan_(ctx.me).map(function (k) {
        var s = saldoCuti_(k, th, '', per[k.id] || []), row = DB.get('Saldo_Cuti', k.id + '_' + th);
        return Object.assign({ id: k.id, nik: k.nik, nama: k.nama, departemen: namaRef_('Departemen', k.id_departemen), tanggal_masuk: k.tanggal_masuk, catatan: row ? row.catatan || '' : '' }, s);
      }).sort(function (a, b) { return a.nama < b.nama ? -1 : 1; }) };
    } },
    'cuti.saldoSimpan': { tulis: true, roles: ['SUPERADMIN', 'HRD'], fn: function (ctx, p) {
      var k = DB.get('Karyawan', p.id_karyawan), th = String(p.tahun || ''), f = {}; wajib_(k && cakupan_(ctx.me)(k), 'Karyawan tidak ditemukan dalam cakupan Anda.');
      wajib_(/^20\d{2}$/.test(th), 'Tahun tidak valid.'); wajib_(k.id !== ctx.me.id || ctx.me.role === 'SUPERADMIN', 'Saldo cuti Anda sendiri harus diubah oleh orang lain.');
      var ambil = function (n) { var v = num_(p[n], NaN); if (!isFinite(v) || v < 0 || v > 90) f[n] = 'Angka 0–90.'; return Math.round(v); }, d = { jatah: ambil('jatah'), bawaan: ambil('bawaan'), terpakai: ambil('terpakai') };
      var catatan = teks_(p.catatan, 200); if (catatan.length < 5) f.catatan = 'Tuliskan alasan (minimal 5 karakter).';
      if (!f.terpakai && !f.jatah && !f.bawaan && d.terpakai > d.jatah + d.bawaan) f.terpakai = 'Lebih besar dari jatah + sisa bawaan.';
      if (Object.keys(f).length) throw galat_('VALIDATION', 'Periksa isian saldo cuti.', f);
      var row = barisSaldo_(k, th), lama = { jatah: num_(row.jatah), bawaan: num_(row.bawaan), terpakai: num_(row.terpakai) };
      DB.update('Saldo_Cuti', row.id, Object.assign({ sisa: d.jatah + d.bawaan - d.terpakai, catatan: catatan + ' (' + ctx.me.nama + ', ' + tanggal_() + ')' }, d));
      audit_(ctx, 'cuti.saldoSimpan', 'Saldo_Cuti', row.id, lama, Object.assign({ catatan: catatan }, d));
      return { ok: true };
    } },

    /* ---------- Organisasi ---------- */
    'org.list': { roles: ['SUPERADMIN', 'OWNER', 'HRD'], fn: function () {
      var hitung = function (kol) { var m = {}; DB.all('Karyawan').forEach(function (k) { if (k.status === 'aktif') m[k[kol]] = (m[k[kol]] || 0) + 1; }); return m; };
      var hD = hitung('id_departemen'), hC = hitung('id_cabang');
      return { departemen: DB.all('Departemen').map(function (d) { return { id: d.id, nama: d.nama, id_manager: d.id_manager, manager: namaRef_('Karyawan', d.id_manager), jumlah: hD[d.id] || 0 }; }),
        cabang: DB.all('Cabang').map(function (c) { return { id: c.id, nama: c.nama, alamat: c.alamat, lat: num_(c.lat), lng: num_(c.lng), radius: num_(c.radius_meter, 100), zona: c.zona_waktu || ZONA_DEFAULT, upah_minimum: upahMinimum_(c), jumlah: hC[c.id] || 0 }; }),
        libur: DB.all('Hari_Libur').sort(function (a, b) { return a.tanggal < b.tanggal ? -1 : 1; }).map(function (l) { return { id: l.id, tanggal: l.tanggal, keterangan: l.keterangan, jenis: l.jenis === 'cuti_bersama' ? 'cuti_bersama' : 'libur' }; }),
        karyawan: DB.all('Karyawan').filter(function (k) { return k.status === 'aktif'; }).map(function (k) { return { id: k.id, nama: k.nama }; }) };
    } },
    'dept.simpan': { tulis: true, roles: ['SUPERADMIN'], fn: function (ctx, p) {
      var nama = teks_(p.nama, 80); wajib_(nama, 'Nama departemen wajib diisi.', { nama: 'Wajib diisi.' });
      var dup = DB.find('Departemen', function (d) { return d.nama.toLowerCase() === nama.toLowerCase() && d.id !== p.id; }); wajib_(!dup, 'Nama departemen sudah ada.', { nama: 'Sudah ada.' });
      var data = { nama: nama, id_manager: teks_(p.id_manager, 60) };
      if (p.id) { DB.update('Departemen', p.id, data); audit_(ctx, 'dept.ubah', 'Departemen', p.id, null, data); return { id: p.id }; }
      var r = DB.insert('Departemen', [data])[0]; audit_(ctx, 'dept.tambah', 'Departemen', r.id, null, data); return { id: r.id };
    } },
    'dept.hapus': { tulis: true, roles: ['SUPERADMIN'], fn: function (ctx, p) {
      wajib_(!DB.find('Karyawan', function (k) { return k.id_departemen === p.id && k.status === 'aktif'; }), 'Departemen masih memiliki karyawan aktif.');
      DB.hapus('Departemen', p.id); audit_(ctx, 'dept.hapus', 'Departemen', p.id); return { ok: true };
    } },
    'cabang.simpan': { tulis: true, roles: ['SUPERADMIN'], fn: function (ctx, p) {
      var nama = teks_(p.nama, 80), lat = num_(p.lat, NaN), lng = num_(p.lng, NaN), rad = num_(p.radius, 100), f = {};
      if (!nama) f.nama = 'Wajib diisi.'; if (!isFinite(lat) || Math.abs(lat) > 90) f.lat = 'Latitude tidak valid.'; if (!isFinite(lng) || Math.abs(lng) > 180) f.lng = 'Longitude tidak valid.';
      if (rad < 20 || rad > 5000) f.radius = 'Radius 20–5000 m.';
      var um = upahMinimum_(p.id ? DB.get('Cabang', p.id) : null), isiUm = p.upah_minimum && typeof p.upah_minimum === 'object' ? p.upah_minimum : {};      // hanya tahun yang dikirim yang berubah
      Object.keys(isiUm).forEach(function (th) { var n = Math.round(num_(isiUm[th])); if (!/^20\d{2}$/.test(th)) return; if (n && (n < 5e5 || n > 5e7)) f['um_' + th] = 'Isi nominal sebulan.'; else if (n) um[th] = n; else delete um[th]; });
      if (Object.keys(f).length) throw galat_('VALIDATION', 'Periksa isian cabang.', f);
      var zona = ['Asia/Jakarta', 'Asia/Makassar', 'Asia/Jayapura'].indexOf(p.zona) > -1 ? p.zona : ZONA_DEFAULT;
      var data = { nama: nama, alamat: teks_(p.alamat, 200), lat: lat, lng: lng, radius_meter: Math.round(rad), zona_waktu: zona, upah_minimum: Object.keys(um).length ? JSON.stringify(um) : '' };
      if (p.id) { var lama = DB.get('Cabang', p.id); DB.update('Cabang', p.id, data); audit_(ctx, 'cabang.ubah', 'Cabang', p.id, lama, data); return { id: p.id }; }
      var r = DB.insert('Cabang', [data])[0]; audit_(ctx, 'cabang.tambah', 'Cabang', r.id, null, data); return { id: r.id };
    } },
    'cabang.hapus': { tulis: true, roles: ['SUPERADMIN'], fn: function (ctx, p) {
      wajib_(!DB.find('Karyawan', function (k) { return k.id_cabang === p.id && k.status === 'aktif'; }), 'Cabang masih memiliki karyawan aktif.');
      DB.hapus('Cabang', p.id); audit_(ctx, 'cabang.hapus', 'Cabang', p.id); return { ok: true };
    } },
    'libur.simpan': { tulis: true, roles: ['SUPERADMIN'], fn: function (ctx, p) {
      wajib_(/^\d{4}-\d{2}-\d{2}$/.test(p.tanggal || ''), 'Tanggal wajib diisi.', { tanggal: 'Wajib diisi.' });
      var data = { tanggal: p.tanggal, keterangan: teks_(p.keterangan, 100) || (p.jenis === 'cuti_bersama' ? 'Cuti bersama' : 'Libur'), jenis: p.jenis === 'cuti_bersama' ? 'cuti_bersama' : 'libur' };
      var ada = DB.find('Hari_Libur', function (l) { return l.tanggal === p.tanggal && l.id !== p.id; }); wajib_(!ada, 'Tanggal ini sudah terdaftar sebagai libur.');
      if (p.id) DB.update('Hari_Libur', p.id, data); else DB.insert('Hari_Libur', [data]);
      audit_(ctx, 'libur.simpan', 'Hari_Libur', p.id || '', null, data); return { ok: true };
    } },
    'libur.hapus': { tulis: true, roles: ['SUPERADMIN'], fn: function (ctx, p) { DB.hapus('Hari_Libur', p.id); audit_(ctx, 'libur.hapus', 'Hari_Libur', p.id); return { ok: true }; } },

    /* ---------- Jadwal kerja ---------- */
    'jadwal.list': { roles: ADM, fn: function (ctx) {
      var lingkup = cakupan_(ctx.me), m = {};
      DB.all('Karyawan').forEach(function (k) { if (k.status === 'aktif' && lingkup(k)) m[k.id_jadwal || '-'] = (m[k.id_jadwal || '-'] || 0) + 1; });
      return { jadwal: DB.all('Jadwal').map(function (j) { return { id: j.id, nama: j.nama_shift, jam_masuk: j.jam_masuk, jam_pulang: j.jam_pulang, toleransi: num_(j.toleransi_menit), hari_kerja: hariKerja_(j), warna: j.warna || '#1F4E8C', jumlah: m[j.id] || 0, istirahat: String(j.istirahat_menit === undefined ? '' : j.istirahat_menit) === '' ? null : num_(j.istirahat_menit) }; }),
        istirahat: modulAktif_('ISTIRAHAT') ? settingAngka_('ISTIRAHAT_MENIT') : 0, tanpa: m['-'] || 0, karyawan: karyawanCakupan_(ctx.me).map(function (k) { return { id: k.id, nama: k.nama, nik: k.nik, id_jadwal: k.id_jadwal, departemen: namaRef_('Departemen', k.id_departemen), rotasi: penempatanJadwal_(k, tanggal_(zonaKaryawan_(k))).rotasi.map(function (id) { return namaRef_('Jadwal', id, 'nama_shift'); }), rencana: rencanaJadwal_(k).length }; }) };
    } },
    'jadwal.riwayat': { roles: ADM, fn: function (ctx, p) {
      var k = DB.get('Karyawan', p.id_karyawan); wajib_(k && cakupan_(ctx.me)(k), 'Karyawan tidak ditemukan dalam cakupan Anda.');
      var hariIni = tanggal_(zonaKaryawan_(k)), kini = penempatanJadwal_(k, hariIni).id, d = (indeksRiwayatJadwal_()[k.id] || []).slice().reverse();
      return { nama: k.nama, daftar: d.map(function (r) {
        var rot = String(r.rotasi || '').split(',').filter(String), o = DB.get('Karyawan', r.oleh);
        return { id: r.id, mulai: r.mulai, jadwal: rot.length ? rot.map(function (id) { return namaRef_('Jadwal', id, 'nama_shift'); }).join(' → ') : namaRef_('Jadwal', r.id_jadwal, 'nama_shift') || 'Fleksibel', bergilir: rot.length > 0,
          status: r.id === kini ? 'berlaku' : r.mulai > hariIni ? 'rencana' : 'lewat', catatan: r.catatan, oleh: o ? o.nama : '', bisaHapus: r.mulai > hariIni };
      }) };
    } },
    'jadwal.riwayatHapus': { tulis: true, roles: ['SUPERADMIN', 'HRD'], fn: function (ctx, p) {
      var r = DB.get('Riwayat_Jadwal', p.id), k = r && DB.get('Karyawan', r.id_karyawan); wajib_(r && !r.deleted_at && cakupan_(ctx.me)(k), 'Rencana jadwal tidak ditemukan.');
      wajib_(r.mulai > tanggal_(zonaKaryawan_(k)), 'Jadwal yang sudah berjalan tidak dapat dihapus. Tetapkan jadwal baru sebagai gantinya.');
      DB.hapus('Riwayat_Jadwal', r.id); _RJ = null; audit_(ctx, 'jadwal.riwayatHapus', 'Riwayat_Jadwal', r.id, { mulai: r.mulai, id_jadwal: r.id_jadwal, rotasi: r.rotasi }, null);
      var ids = {}; ids[k.id] = 1; return { ok: true, tukarBatal: rapikanTukar_(ids) };
    } },
    'jadwal.simpan': { tulis: true, roles: ['SUPERADMIN', 'HRD'], fn: function (ctx, p) {
      var f = {}, nama = teks_(p.nama, 60);
      if (!nama) f.nama = 'Wajib diisi.'; if (jamMenit_(p.jam_masuk) === null) f.jam_masuk = 'Format HH:MM.'; if (jamMenit_(p.jam_pulang) === null) f.jam_pulang = 'Format HH:MM.';
      var hk = (p.hari_kerja || []).map(Number).filter(function (x) { return x >= 1 && x <= 7; }); if (!hk.length) f.hari_kerja = 'Pilih minimal satu hari.';
      var ist = p.istirahat === undefined ? undefined : p.istirahat === null ? '' : String(p.istirahat).trim(), lama_ = jamMenit_(p.jam_pulang) - jamMenit_(p.jam_masuk); if (lama_ <= 0) lama_ += 1440;     // aplikasi lama tidak mengirim jatah istirahat: kolomnya dibiarkan
      if (ist) { if (!/^\d{1,3}$/.test(ist) || +ist > 240) f.istirahat = 'Isi 0 sampai 240 menit.'; else if (+ist > 0 && +ist < 30 && lama_ > 240) f.istirahat = 'Paling sedikit 30 menit untuk shift lebih dari 4 jam (UU 27/2026 Pasal 118).'; }
      if (Object.keys(f).length) throw galat_('VALIDATION', 'Periksa isian jadwal.', f);
      var data = { nama_shift: nama, jam_masuk: menitKeJam_(jamMenit_(p.jam_masuk)), jam_pulang: menitKeJam_(jamMenit_(p.jam_pulang)), toleransi_menit: Math.max(0, Math.min(180, num_(p.toleransi, 0))),
        hari_kerja: hk.sort().join(','), warna: /^#[0-9A-Fa-f]{6}$/.test(p.warna || '') ? p.warna : '#1F4E8C' }; if (ist !== undefined) data.istirahat_menit = ist === '' ? '' : +ist;
      if (p.id) {
        var lama = DB.get('Jadwal', p.id); wajib_(lama && !lama.deleted_at, 'Jadwal tidak ditemukan.');
        var isi = ['jam_masuk', 'jam_pulang', 'toleransi_menit', 'hari_kerja', 'istirahat_menit'], dulu = {}; isi.concat('nama_shift').forEach(function (c) { dulu[c] = lama[c] === undefined ? '' : lama[c]; }); isi = isi.filter(function (c) { return data[c] !== undefined; });
        // perubahan jam berlaku mulai hari ini; versi lama disimpan untuk hari-hari sebelumnya, kecuali diminta memperbaiki salah ketik
        if (isi.some(function (c) { return String(dulu[c]) !== String(data[c]); }) && !p.berlakuSemua) {
          var kemarin = tambahHari_(tanggal_(), -1);
          if (!DB.find('Versi_Shift', function (v) { return v.id_jadwal === p.id && v.sampai === kemarin; })) DB.insert('Versi_Shift', [Object.assign({ id_jadwal: p.id, sampai: kemarin }, dulu)]);
          _VS = null;
        }
        DB.update('Jadwal', p.id, data);
        if (p.berlakuSemua) {                                // perbaikan salah ketik: nilai ulang bulan ini & bulan lalu
          var pakai = {}; DB.all('Karyawan').forEach(function (k) { if (k.id_jadwal === p.id || indeksRiwayatJadwal_()[k.id]) pakai[k.id] = 1; });
          hitungUlangStatus_(pakai, tambahBulan_(tanggal_().slice(0, 8) + '01', -1), tanggal_());
        }
        audit_(ctx, 'jadwal.ubah', 'Jadwal', p.id, dulu, data); return { id: p.id };
      }
      var r = DB.insert('Jadwal', [data])[0]; audit_(ctx, 'jadwal.tambah', 'Jadwal', r.id, null, data); return { id: r.id };
    } },
    'jadwal.hapus': { tulis: true, roles: ['SUPERADMIN', 'HRD'], fn: function (ctx, p) {
      var dipakai = DB.find('Karyawan', function (k) {
        if (k.status !== 'aktif') return false; if (k.id_jadwal === p.id) return true;
        var pn = penempatanJadwal_(k, tanggal_(zonaKaryawan_(k))); return pn.rotasi.indexOf(p.id) > -1 || rencanaJadwal_(k).some(function (r) { return r.id_jadwal === p.id || String(r.rotasi).split(',').indexOf(p.id) > -1; });
      });
      wajib_(!dipakai, 'Jadwal masih dipakai atau direncanakan untuk karyawan aktif' + (dipakai ? ' (' + dipakai.nama + ')' : '') + '. Pindahkan dulu karyawannya.');
      DB.hapus('Jadwal', p.id); audit_(ctx, 'jadwal.hapus', 'Jadwal', p.id); return { ok: true };
    } },
    'jadwal.tetapkan': { tulis: true, roles: ['SUPERADMIN', 'HRD'], fn: function (ctx, p) {
      var lingkup = cakupan_(ctx.me), n = 0, adaRencana = 0, hariIni = tanggal_(), mulai = p.mulai ? String(p.mulai) : hariIni, rot = (p.rotasi || []).filter(String).slice(0, 8), dilewati = 0, diubah = {};
      wajib_(tglValid_(mulai), 'Tanggal mulai tidak valid.', { mulai: 'Wajib diisi.' });
      wajib_(mulai >= tambahHari_(hariIni, -62) && mulai <= tambahHari_(hariIni, 366), 'Tanggal mulai paling lama 62 hari ke belakang dan 1 tahun ke depan.', { mulai: 'Di luar rentang.' });
      (rot.length ? rot : p.id_jadwal ? [p.id_jadwal] : []).forEach(function (id) { var j = DB.get('Jadwal', id); wajib_(j && !j.deleted_at, 'Jadwal tidak ditemukan.'); });
      wajib_(!p.bergilir || rot.length >= 2, 'Jadwal bergilir butuh minimal dua minggu.', { rotasi: 'Tambahkan minggu.' });
      (p.ids || []).slice(0, 1000).forEach(function (id) {
        var k = DB.get('Karyawan', id); if (!k || !lingkup(k)) { dilewati++; return; }
        var kini = penempatanJadwal_(k, mulai); if (!rot.length && !kini.rotasi.length && String(kini.id_jadwal || '') === String(p.id_jadwal || '')) return;
        tetapkanJadwal_(k, rot.length ? { rotasi: rot } : { id_jadwal: p.id_jadwal || '' }, mulai, ctx.me.id, teks_(p.catatan, 120));
        diubah[k.id] = 1;
        if (rencanaJadwal_(k, mulai).length) adaRencana++;
        n++;
      });
      var dinilai = mulai <= hariIni ? hitungUlangStatus_(diubah, mulai, hariIni) : 0;
      audit_(ctx, 'jadwal.tetapkan', 'Karyawan', '', null, { id_jadwal: p.id_jadwal || '', rotasi: rot.join(','), mulai: mulai, jumlah: n });
      return { diubah: n, adaRencana: adaRencana, dilewati: dilewati, dinilai: dinilai, tukarBatal: n ? rapikanTukar_(diubah) : 0 };
    } },

    /* ---------- Perangkat ---------- */
    'perangkat.list': { roles: ['SUPERADMIN', 'HRD', 'MANAGER'], fn: function (ctx, p) {
      var lingkup = cakupan_(ctx.me);
      return { daftar: DB.all('Perangkat').filter(function (d) { var k = DB.get('Karyawan', d.id_karyawan); return lingkup(k) && (!p.status || p.status === 'semua' || d.status === p.status); })
        .sort(function (a, b) { return (a.status === 'menunggu' ? 0 : 1) - (b.status === 'menunggu' ? 0 : 1) || (a.tanggal_daftar < b.tanggal_daftar ? 1 : -1); })
        .map(function (d) { var k = DB.get('Karyawan', d.id_karyawan) || {}; return { id: d.id, id_karyawan: d.id_karyawan, nama: k.nama, nik: k.nik, departemen: namaRef_('Departemen', k.id_departemen), model: d.model, status: d.status, tanggal: d.tanggal_daftar, catatan: d.catatan }; }),
        wajah: DB.all('Biometrik').filter(function (b) { return b.status === 'minta_ulang' && lingkup(DB.get('Karyawan', b.id_karyawan)); }).map(function (b) { var k = DB.get('Karyawan', b.id_karyawan) || {}; return { id: k.id, nama: k.nama, nik: k.nik, tanggal: b.updated_at }; }) };
    } },
    'perangkat.putus': { tulis: true, roles: ['SUPERADMIN', 'HRD', 'MANAGER'], fn: function (ctx, p) {
      var d = DB.get('Perangkat', p.id); wajib_(d, 'Perangkat tidak ditemukan.');
      var k = DB.get('Karyawan', d.id_karyawan); wajib_(cakupan_(ctx.me)(k), 'Di luar cakupan Anda.');
      var aksi = p.aksi, baru = { setujui: 'aktif', blokir: 'diblokir', tolak: 'ditolak', lepas: 'dilepas' }[aksi]; wajib_(baru, 'Tindakan tidak dikenal.');
      if (baru === 'aktif') DB.all('Perangkat').forEach(function (x) { if (x.id_karyawan === d.id_karyawan && x.id !== d.id && x.status === 'aktif') DB.update('Perangkat', x.id, { status: 'diganti' }); });
      DB.update('Perangkat', d.id, { status: baru, catatan: [d.catatan, teks_(p.catatan, 120)].filter(String).join(' | ') });
      audit_(ctx, 'perangkat.' + aksi, 'Perangkat', d.id, { status: d.status }, { status: baru });
      return { status: baru };
    } },

    /* ---------- Pengaturan ---------- */
    'set.get': { roles: ['SUPERADMIN', 'OWNER'], fn: function () {
      var nilai = {}; Object.keys(PENGATURAN_DEFAULT).forEach(function (k) { if (k.indexOf('NOTIF_') !== 0) nilai[k] = { nilai: setting_(k), ket: PENGATURAN_DEFAULT[k][1] }; });
      var ss = ss_();
      var khusus = Object.keys(ATURAN_CUTI).filter(function (c) { return ATURAN_CUTI[c].maks; }).map(function (c) { var a = ATURAN_CUTI[c]; return { id: c, hukum: a.hukum || 0, bawaan: a.maks, nilai: aturanCuti_(c).maks, satuan: a.satuan, dasar: a.dasar || '', catatan: a.catatan || '' }; });
      return { nilai: nilai, cutiKhusus: khusus, jenisDokumen: typeof daftarJenis_ === 'function' ? daftarJenis_() : [], info: { versi: APP_VERSION, spreadsheet: ss.getUrl(), zona: Session.getScriptTimeZone(), backup: daftarBackup_(), pemicu: statusPemicu_() } };
    } },
    'set.simpan': { tulis: true, roles: ['SUPERADMIN'], fn: function (ctx, p) {
      var nilai = p.nilai || {}, f = {}, lama = {}, baru = {};
      Object.keys(nilai).forEach(function (k) {
        if (!PENGATURAN_DEFAULT[k] || k.indexOf('NOTIF_') === 0) return;
        var v = teks_(nilai[k], 300);
        if (k === 'CUTI_KHUSUS') { v = bersihCutiKhusus_(nilai[k], f); if (v === null) return; }
        if (k === 'CUTI_BAWA_SAMPAI' && !(/^\d{2}-\d{2}$/.test(v) && tglValid_('2028-' + v))) { f[k] = 'Format BB-TT, mis. 03-31.'; return; }
        if (k === 'DOKUMEN_WAJIB') v = v.split(',').map(function (x) { return x.trim(); }).filter(function (x, i, a) { return (x === 'kontak' || jenisDokumen_(x)) && a.indexOf(x) === i; }).join(',');
        if ((k === 'KONTRAK_INGAT_HARI' || k === 'DOKUMEN_INGAT_HARI') && v && !(v === '-' && k === 'DOKUMEN_INGAT_HARI') && !/^\d{1,3}(\s*,\s*\d{1,3})*$/.test(v)) { f[k] = 'Angka dipisah koma, mis. 30,14,10.'; return; }
        if (k === 'SP_NOMOR' && v && (v.indexOf('{urut}') < 0 || v.length > 50)) { f[k] = 'Harus memuat {urut}, paling panjang 50 huruf.'; return; }
        if (typeof NOMOR_LAPOR !== 'undefined' && NOMOR_LAPOR[k]) { v = bersihNomorLapor_(k, v, f, k === 'NITKU_PERUSAHAAN' ? bersihNomorLapor_('NPWP_PERUSAHAAN', nilai.NPWP_PERUSAHAAN === undefined ? setting_('NPWP_PERUSAHAAN') : nilai.NPWP_PERUSAHAAN, {}) : ''); if (v === null) return; }
        if (k === 'TUKAR_CAKUPAN' && ['jabatan', 'departemen', 'cabang'].indexOf(v) === -1) { f[k] = 'Pilih salah satu.'; return; }
        if (SETTING_ANGKA[k]) { v = v.replace(/^(\d+),(\d+)$/, '$1.$2'); var n = Number(v), r = SETTING_ANGKA[k]; if (!isFinite(n) || n < r[0] || n > r[1]) { f[k] = 'Nilai ' + r[0] + '–' + r[1] + '.'; return; } if (k === 'ISTIRAHAT_JUMAT_MENIT' && n > 0 && n < 30) { f[k] = 'Isi 0, atau paling sedikit 30 menit (UU 27/2026 Pasal 118).'; return; } }
        if ((k === 'DOKUMEN_WAJIB' || k === 'DOKUMEN_INGAT_HARI') && !v) v = '-';                        // isian kosong berarti bawaan, jadi "tidak ada" ditulis sebagai tanda hubung
        if (k === 'MULAI_PAKAI' && v && !tglValid_(v)) { f[k] = 'Tanggal tidak valid.'; return; }
        if (k === 'APP_URL' && v && !/^https:\/\//.test(v)) { f[k] = 'Harus diawali https://'; return; }
        var row = DB.get('Pengaturan', k); lama[k] = row ? row.nilai : ''; baru[k] = v;
        if (row) DB.update('Pengaturan', k, { nilai: v }); else DB.insert('Pengaturan', [{ id: k, nilai: v, keterangan: PENGATURAN_DEFAULT[k][1] }]);
      });
      if (num_(baru.WAJAH_AMBANG_TANDAI || setting_('WAJAH_AMBANG_TANDAI')) > num_(baru.WAJAH_AMBANG || setting_('WAJAH_AMBANG'))) f.WAJAH_AMBANG_TANDAI = 'Harus ≤ ambang wajah.';
      if (Object.keys(f).length) throw galat_('VALIDATION', 'Periksa nilai pengaturan.', f);
      if (baru.PENGINGAT_MASUK_MENIT !== undefined || baru.PENGINGAT_PULANG_MENIT !== undefined) setProp_('PULANG_CEK', prop_('PULANG_CEK').split('|')[0] + '|0');     // waktu pengingat dihitung ulang sekarang, tidak menunggu pemeriksaan berikutnya
      audit_(ctx, 'set.simpan', 'Pengaturan', '', lama, baru);
      return { ok: true };
    } },
    'backup.sekarang': { tulis: true, lockSendiri: true, roles: ['SUPERADMIN'], fn: function (ctx) { var r = buatBackup_(); kunci_(function () { audit_(ctx, 'backup.sekarang', '', '', null, r); }); return r; } },
    'sys.bersihkanCache': { tulis: true, lockSendiri: true, roles: ['SUPERADMIN'], fn: function (ctx) { bersihkanCache(); kunci_(function () { audit_(ctx, 'sys.bersihkanCache'); }); return { ok: true }; } },

    /* ---------- Audit log ---------- */
    'audit.list': { roles: ['SUPERADMIN', 'OWNER'], fn: function (ctx, p) {
      var q = String(p.q || '').toLowerCase(), dari = p.dari || '', sampai = p.sampai || '';
      var rows = DB.tail('Audit_Log', 4000).filter(function (r) {
        var t = String(r.waktu).slice(0, 10);
        if (dari && t < dari) return false; if (sampai && t > sampai) return false;
        if (p.aksi && String(r.aksi).indexOf(p.aksi) !== 0) return false;
        return !q || (r.nama_pengguna + ' ' + r.aksi + ' ' + r.tabel + ' ' + r.id_data + ' ' + r.nilai_baru).toLowerCase().indexOf(q) > -1;
      }).slice(0, 500);
      return { daftar: rows.map(function (r) { return { waktu: r.waktu, nama: r.nama_pengguna, aksi: r.aksi, tabel: r.tabel, id_data: r.id_data, lama: r.nilai_lama, baru: r.nilai_baru, perangkat: r.perangkat }; }) };
    } }
  };
}
var KOREKSI_HRD_HARI = 90;                                   // HRD boleh mengoreksi absen sampai 90 hari ke belakang
/** ubah data karyawan; perpindahan jadwal lewat riwayat supaya hari lama tidak ikut berubah */
function ubahKaryawan_(k, patch, oleh, catatan) {
  var jad = patch.id_jadwal; delete patch.id_jadwal;
  if (['status_kerja', 'akhir_kontrak', 'perpanjangan_ke', 'mulai_kontrak'].some(function (f) { return patch[f] !== undefined; })) Object.assign(patch, geserKontrak_(k, Object.assign({}, k, patch)));
  if (Object.keys(patch).length) DB.update('Karyawan', k.id, patch);
  if (jad !== undefined) tetapkanJadwal_(k, { id_jadwal: jad }, tanggal_(zonaKaryawan_(k)), oleh, catatan);
}
/** penetapan jadwal yang belum mulai (setelah tanggal acuan / hari ini) */
function rencanaJadwal_(k, setelah) {
  var acuan = [setelah || '', tanggal_(zonaKaryawan_(k))].sort().pop(); return (indeksRiwayatJadwal_()[k.id] || []).filter(function (r) { return String(r.mulai || '') > acuan; });
}
/** jadwal ditetapkan mundur → status terlambat/pulang cepat pada rentang itu dinilai ulang; yang ditandai/ditolak tidak disentuh */
function hitungUlangStatus_(ids, dari, sampai) {            // ids = { id_karyawan: 1 }
  var n = 0; if (!Object.keys(ids).length) return 0;
  daftarBulan_(dari, sampai).forEach(function (b) {
    var tab = 'Absensi_' + b;
    DB.all(tab).forEach(function (r) {
      if (!ids[r.id_karyawan] || r.tanggal < dari || r.tanggal > sampai || !sah_(r)) return;
      var k = DB.get('Karyawan', r.id_karyawan), v = nilaiAbsen_(k, r.tanggal, r.jenis, num_(r.ts)); if (r.status_dasar === v.status && num_(r.telat_menit) === v.telat) return;
      DB.update(tab, r.id, { status_dasar: v.status, telat_menit: v.telat, status: r.status === 'ditandai' ? 'ditandai' : v.status }); n++;
    });
  });
  return n;
}
/** jatah cuti khusus dari halaman Pengaturan: hanya kategori yang dikenal, tidak boleh di bawah angka undang-undang */
function bersihCutiKhusus_(mentah, f) {
  var o = typeof mentah === 'object' && mentah ? mentah : parseJson_(String(mentah || ''), {}), out = {}, salah = '';
  Object.keys(o).forEach(function (c) {
    var a = ATURAN_CUTI[c]; if (!a || !a.maks) return; var n = Math.round(num_(o[c], NaN));
    if (!isFinite(n) || n < (a.hukum || 1) || n > 180) { salah = c + ': ' + (a.hukum || 1) + '–180 hari.'; return; }
    if (n !== a.maks) out[c] = n;
  });
  if (salah) { f.CUTI_KHUSUS = salah; return null; }
  return Object.keys(out).length ? JSON.stringify(out) : '';
}

/* ===== backend/10_Laporan.gs ===== */
/**
 * ============================================================
 *  LAPORAN — server menyiapkan baris terstruktur; ekspor XLSX/PDF/CSV
 *  dirakit di browser (hemat kuota GAS).
 * ============================================================
 */
var JENIS_LAPORAN = {
  harian: 'Absensi Harian', mingguan: 'Absensi Mingguan', bulanan: 'Absensi Bulanan', periode: 'Absensi Periode', karyawan: 'Laporan per Karyawan',
  departemen: 'Laporan per Departemen', keterlambatan: 'Laporan Keterlambatan', lembur: 'Laporan Lembur', izincuti: 'Laporan Izin & Cuti', saldocuti: 'Saldo Cuti Tahunan', istirahat: 'Laporan Istirahat', koreksi: 'Laporan Koreksi Absen', kontrak: 'Data Kontrak Karyawan', kecurigaan: 'Aktivitas Mencurigakan'
};
function rentangLaporan_(p) {
  var hariIni = tanggal_(), j = p.jenis;
  var dari = /^\d{4}-\d{2}-\d{2}$/.test(p.dari || '') ? p.dari : hariIni, sampai = /^\d{4}-\d{2}-\d{2}$/.test(p.sampai || '') ? p.sampai : dari;
  if (j === 'harian') sampai = dari;
  if (j === 'mingguan') { var h = hariIso_(dari); dari = tambahHari_(dari, 1 - h); sampai = tambahHari_(dari, 6); }
  if (j === 'bulanan') { dari = dari.slice(0, 8) + '01'; sampai = tambahHari_(tambahHari_(dari, 32).slice(0, 8) + '01', -1); }
  wajib_(sampai >= dari, 'Tanggal akhir harus setelah tanggal awal.');
  wajib_(selisihHari_(dari, sampai) <= 366, 'Rentang laporan maksimal 1 tahun.');
  return { dari: dari, sampai: sampai };
}
function jamKerja_(s) { if (!s.masuk || !s.pulang) return 0; return Math.max(0, Math.round((num_(s.pulang.ts) - num_(s.masuk.ts)) / 360000) / 10); }

function aksiLaporan_() {
  return {
    'laporan.data': { roles: ['SUPERADMIN', 'OWNER', 'HRD', 'MANAGER'], fn: function (ctx, p) {
      var me = ctx.me, jenis = JENIS_LAPORAN[p.jenis] ? p.jenis : 'harian', r = rentangLaporan_({ jenis: jenis, dari: p.dari, sampai: p.sampai }), now = Date.now();
      if (jenis === 'karyawan') wajib_(p.id_karyawan, 'Pilih karyawan untuk laporan per karyawan.', { id_karyawan: 'Wajib dipilih.' });
      var daftar = karyawanCakupan_(me, p).filter(function (k) { return !p.id_karyawan || k.id === p.id_karyawan; }), ids = {};
      daftar.forEach(function (k) { ids[k.id] = 1; });
      var judul = JENIS_LAPORAN[jenis], periode = r.dari === r.sampai ? tglIndo_(r.dari) : tglIndo_(r.dari) + ' – ' + tglIndo_(r.sampai);
      var out = { judul: judul, periode: periode, dari: r.dari, sampai: r.sampai, perusahaan: setting_('NAMA_PERUSAHAAN'), dibuat: waktu_(), oleh: me.nama };

      if (jenis === 'lembur') {
        var hariL = function (x, k) { return x.jenis_hari || jenisHariLembur_(k, x.tanggal); };
        out.kolom = [['tanggal', 'Tanggal', 'tgl'], ['nik', 'NIK'], ['nama', 'Nama'], ['departemen', 'Departemen'], ['jam', 'Jam'], ['hari', 'Jenis Hari'], ['total_jam', 'Total Jam', 'angka'], ['jam_upah', 'Jam Upah', 'angka']];
        out.baris = DB.all('Rekap_Lembur').filter(function (x) { return ids[x.id_karyawan] && x.tanggal >= r.dari && x.tanggal <= r.sampai && num_(x.total_jam) > 0; })
          .sort(function (a, b) { return a.tanggal < b.tanggal ? -1 : 1; }).map(function (x) { var k = DB.get('Karyawan', x.id_karyawan); return { tanggal: x.tanggal, nik: k.nik, nama: k.nama, departemen: namaRef_('Departemen', k.id_departemen), jam: x.jam_mulai + '–' + x.jam_selesai, hari: hariL(x, k) === 'kerja' ? 'Hari kerja' : 'Hari libur', total_jam: num_(x.total_jam), jam_upah: String(x.jam_upah || '') !== '' ? num_(x.jam_upah) : jamUpah_(num_(x.total_jam), hariL(x, k), polaMinggu_(k, x.tanggal)) }; });
        out.catatan = 'Jam upah = jam lembur dikali pengalinya. Hari kerja: jam pertama 1,5 kali, berikutnya 2 kali. Hari libur: 2, 3, lalu 4 kali sesuai pola 5 atau 6 hari kerja. Upah lembur = jam upah × (upah pokok + tunjangan tetap) / 173. Dasar: UU 27/2026 Pasal 116 dan 125.';
        out.ringkas = { 'Total jam upah': Math.round(out.baris.reduce(function (a, b) { return a + b.jam_upah; }, 0) * 100) / 100, 'Total jam lembur': Math.round(out.baris.reduce(function (a, b) { return a + b.total_jam; }, 0) * 10) / 10, 'Jumlah catatan': out.baris.length };
        return out;
      }
      if (jenis === 'izincuti') {
        out.kolom = [['nik', 'NIK'], ['nama', 'Nama'], ['departemen', 'Departemen'], ['jenis', 'Jenis'], ['kategori', 'Kategori'], ['mulai', 'Mulai', 'tgl'], ['selesai', 'Selesai', 'tgl'], ['durasi', 'Hari', 'angka'], ['satuan', 'Satuan'], ['status', 'Status'], ['lampiran', 'Lampiran'], ['alasan', 'Alasan']];
        out.baris = DB.all('Pengajuan').filter(function (x) { return ids[x.id_karyawan] && (x.jenis === 'izin' || x.jenis === 'cuti') && !(x.tanggal_selesai < r.dari || x.tanggal_mulai > r.sampai) && (!p.status || p.status === 'semua' || x.status === p.status); })
          .sort(function (a, b) { return a.tanggal_mulai < b.tanggal_mulai ? -1 : 1; }).map(function (x) { var k = DB.get('Karyawan', x.id_karyawan); return { nik: k.nik, nama: k.nama, departemen: namaRef_('Departemen', k.id_departemen), jenis: labelJenis_(x.jenis), kategori: x.kategori, mulai: x.tanggal_mulai, selesai: x.tanggal_selesai, durasi: num_(x.durasi), satuan: satuanHari_(x).replace('hari ', ''), status: x.status, lampiran: x.lampiran ? 'Ada' : butuhLampiran_(x) ? 'Belum ada' : '', alasan: x.alasan }; });
        var ok = out.baris.filter(function (b) { return b.status === 'disetujui'; });
        out.ringkas = { 'Izin disetujui (hari)': ok.filter(function (b) { return b.jenis === 'Izin'; }).reduce(function (a, b) { return a + b.durasi; }, 0), 'Cuti disetujui (hari)': ok.filter(function (b) { return b.jenis === 'Cuti'; }).reduce(function (a, b) { return a + b.durasi; }, 0), 'Total pengajuan': out.baris.length };
        return out;
      }
      if (jenis === 'saldocuti') {
        var th = r.dari.slice(0, 4), per = {}; DB.all('Pengajuan').forEach(function (x) { if (x.jenis === 'cuti') (per[x.id_karyawan] = per[x.id_karyawan] || []).push(x); });
        out.periode = 'Tahun ' + th;
        out.kolom = [['nik', 'NIK'], ['nama', 'Nama'], ['departemen', 'Departemen'], ['tanggal_masuk', 'Tanggal Masuk', 'tgl'], ['jatah', 'Jatah', 'angka'], ['bawaan', 'Sisa Tahun Lalu', 'angka'], ['terpakai', 'Terpakai', 'angka'], ['menunggu', 'Diajukan', 'angka'], ['sisa', 'Sisa', 'angka'], ['ket', 'Keterangan']];
        out.baris = daftar.map(function (k) { var s = saldoCuti_(k, th, '', per[k.id] || []); return { nik: k.nik, nama: k.nama, departemen: namaRef_('Departemen', k.id_departemen), tanggal_masuk: k.tanggal_masuk, jatah: s.jatah, bawaan: s.bawaan, terpakai: s.terpakai, menunggu: s.menunggu, sisa: s.sisa,
          ket: s.istirahatPanjang ? 'Memakai istirahat panjang' : s.tanpaTanggal ? 'Tanggal masuk belum diisi' : !s.berhak ? 'Berhak mulai ' + tglIndo_(s.berhakMulai) : '' }; }).sort(function (a, b) { return a.nama < b.nama ? -1 : 1; });
        out.ringkas = { 'Karyawan': out.baris.length, 'Terpakai (hari)': out.baris.reduce(function (a, b) { return a + b.terpakai; }, 0), 'Sisa (hari)': out.baris.reduce(function (a, b) { return a + b.sisa; }, 0) };
        return out;
      }
      if (jenis === 'koreksi') {
        out.kolom = [['tanggal', 'Tanggal', 'tgl'], ['nik', 'NIK'], ['nama', 'Nama'], ['departemen', 'Departemen'], ['jenis', 'Jenis'], ['jam', 'Jam Koreksi'], ['jam_lama', 'Jam Semula'], ['status', 'Status'], ['oleh', 'Disahkan Oleh'], ['alasan', 'Alasan']];
        var semua = absensiRentang_(r.dari, r.sampai, function (x) { return ids[x.id_karyawan] && (x.metode === 'KOREKSI' || x.status === 'diganti'); }), ganti = {};
        semua.forEach(function (x) { if (x.status === 'diganti') ganti[x.id_karyawan + '|' + x.tanggal + '|' + x.jenis] = String(x.waktu_server).slice(11, 16); });
        out.baris = semua.filter(function (x) { return x.metode === 'KOREKSI' && sah_(x); }).sort(function (a, b) { return a.tanggal < b.tanggal ? -1 : 1; }).map(function (x) {
          var k = DB.get('Karyawan', x.id_karyawan); return { tanggal: x.tanggal, nik: k.nik, nama: k.nama, departemen: namaRef_('Departemen', k.id_departemen), jenis: x.jenis === 'masuk' ? 'Masuk' : 'Pulang', jam: String(x.waktu_server).slice(11, 16),
            jam_lama: ganti[x.id_karyawan + '|' + x.tanggal + '|' + x.jenis] || 'Tidak absen', status: x.status, oleh: namaRef_('Karyawan', x.id_petugas), alasan: String(x.catatan).replace(/^Koreksi: /, '') }; });
        var orang = {}; out.baris.forEach(function (b) { orang[b.nik] = 1; });
        out.ringkas = { 'Koreksi': out.baris.length, 'Karyawan': Object.keys(orang).length };
        return out;
      }
      if (jenis === 'kontrak') {
        wajib_(levelFitur_(me, 'karyawan') !== 'tidak', 'Laporan ini hanya untuk pengelola data karyawan.');
        out.periode = 'Per ' + tglIndo_(tanggal_());
        out.kolom = [['nik', 'NIK'], ['nama', 'Nama'], ['departemen', 'Departemen'], ['jabatan', 'Jabatan'], ['status_kerja', 'Status'], ['tanggal_masuk', 'Tanggal Masuk', 'tgl'], ['mulai_kontrak', 'Mulai Kontrak', 'tgl'], ['akhir_kontrak', 'Akhir Kontrak', 'tgl'], ['perpanjangan', 'Perpanjangan', 'angka'], ['sisa', 'Sisa (hari)', 'angka'], ['ket', 'Keterangan']];
        out.baris = daftar.filter(function (k) { return k.status_kerja !== 'Tetap'; }).map(function (k) { var sisa = sisaKontrak_(k); return { nik: k.nik, nama: k.nama, departemen: namaRef_('Departemen', k.id_departemen), jabatan: k.jabatan, status_kerja: k.status_kerja || 'Belum diisi', tanggal_masuk: k.tanggal_masuk, mulai_kontrak: berkontrak_(k) ? mulaiKontrak_(k) : '', akhir_kontrak: k.akhir_kontrak || '',
          perpanjangan: num_(k.perpanjangan_ke), sisa: sisa === null ? '' : sisa, ket: sisa !== null && sisa < 0 ? 'Sudah lewat' : catatanKontrak_(k) ? 'Melewati 4 tahun' : '' }; }).sort(function (a, b) { return (a.sisa === '' ? 99999 : a.sisa) - (b.sisa === '' ? 99999 : b.sisa); });
        out.ringkas = { 'Bukan karyawan tetap': out.baris.length, 'Berakhir ≤ 30 hari': out.baris.filter(function (b) { return b.sisa !== '' && b.sisa >= 0 && b.sisa <= 30; }).length, 'Sudah lewat': out.baris.filter(function (b) { return b.sisa !== '' && b.sisa < 0; }).length };
        return out;
      }
      if (jenis === 'kecurigaan') {
        out.kolom = [['tanggal', 'Tanggal', 'tgl'], ['nik', 'NIK'], ['nama', 'Nama'], ['departemen', 'Departemen'], ['detail', 'Sinyal'], ['skor', 'Skor', 'angka'], ['tingkat', 'Tingkat'], ['status', 'Tindak lanjut'], ['catatan', 'Catatan']];
        out.baris = DB.all('Log_Kecurigaan').filter(function (l) { return ids[l.id_karyawan] && l.tanggal >= r.dari && l.tanggal <= r.sampai && (!p.tingkat || p.tingkat === 'semua' || l.tingkat === p.tingkat); })
          .sort(function (a, b) { return a.tanggal < b.tanggal ? -1 : 1; }).map(function (l) { var k = DB.get('Karyawan', l.id_karyawan); return { tanggal: l.tanggal, nik: k.nik, nama: k.nama, departemen: namaRef_('Departemen', k.id_departemen), detail: l.detail, skor: num_(l.skor), tingkat: l.tingkat, status: l.status_tindak_lanjut, catatan: l.catatan_tinjau }; });
        out.ringkas = { 'Total kasus': out.baris.length, 'Tinggi': out.baris.filter(function (b) { return b.tingkat === 'tinggi'; }).length, 'Belum ditinjau': out.baris.filter(function (b) { return b.status === 'baru'; }).length };
        return out;
      }

      var kx = konteksHari_(r.dari, r.sampai, function (x) { return ids[x.id_karyawan]; }), hari = rentangTanggal_(r.dari, r.sampai);
      if (jenis === 'istirahat') return laporanIstirahat_(out, p, r, daftar, hari, kx, ids, now);
      if (jenis === 'keterlambatan') {
        var ambang = num_(p.ambang, 1);
        out.kolom = [['tanggal', 'Tanggal', 'tgl'], ['nik', 'NIK'], ['nama', 'Nama'], ['departemen', 'Departemen'], ['jadwal', 'Jadwal'], ['jam_masuk', 'Jam Masuk'], ['telat', 'Terlambat (menit)', 'angka'], ['metode', 'Metode']];
        out.baris = kx.rows.filter(function (x) { return x.jenis === 'masuk' && sah_(x) && num_(x.telat_menit) >= ambang; }).sort(function (a, b) { return a.tanggal < b.tanggal ? -1 : a.tanggal > b.tanggal ? 1 : num_(b.telat_menit) - num_(a.telat_menit); })
          .map(function (x) { var k = DB.get('Karyawan', x.id_karyawan), j = jadwalPada_(k, x.tanggal, kx.libur); return { tanggal: x.tanggal, nik: k.nik, nama: k.nama, departemen: namaRef_('Departemen', k.id_departemen), jadwal: j.ada ? j.jam_masuk : '-', jam_masuk: String(x.waktu_server).slice(11, 16), telat: num_(x.telat_menit), metode: x.metode }; });
        out.ringkas = { 'Kejadian terlambat': out.baris.length, 'Total menit': out.baris.reduce(function (a, b) { return a + b.telat; }, 0), 'Rata-rata (menit)': out.baris.length ? Math.round(out.baris.reduce(function (a, b) { return a + b.telat; }, 0) / out.baris.length) : 0 };
        return out;
      }
      if (jenis === 'harian' || jenis === 'karyawan') {
        var pakaiIst = modulAktif_('ISTIRAHAT'), ist = istirahatRentang_(r.dari, r.sampai, function (x) { return ids[x.id_karyawan]; });
        out.kolom = [['tanggal', 'Tanggal', 'tgl'], ['nik', 'NIK'], ['nama', 'Nama'], ['departemen', 'Departemen'], ['jadwal', 'Jadwal'], ['masuk', 'Masuk'], ['pulang', 'Pulang'], ['status', 'Status'],
          ['telat', 'Telat (mnt)', 'angka'], ['jam_kerja', 'Jam Kerja', 'angka'], ['jarak', 'Jarak Masuk (m)', 'angka'], ['skor', 'Skor Wajah', 'angka'], ['metode', 'Metode'], ['ket', 'Keterangan']];
        if (pakaiIst) { out.kolom.splice(10, 0, ['istirahat', 'Istirahat (mnt)', 'angka']); out.catatan = 'Jam Kerja dihitung dari absen masuk sampai absen pulang, termasuk waktu istirahat.'; }
        out.baris = [];
        hari.forEach(function (t) {
          daftar.forEach(function (k) {
            var s = statusHari_(k, t, kx, now); if (s.kode === 'akan' || s.kode === 'nonaktif') return;
            out.baris.push({ tanggal: t, nik: k.nik, nama: k.nama, departemen: namaRef_('Departemen', k.id_departemen), jadwal: s.jadwal.ada ? s.jadwal.jam_masuk + '–' + s.jadwal.jam_pulang : 'Fleksibel',
              masuk: s.masuk ? String(s.masuk.waktu_server).slice(11, 16) : '', pulang: s.pulang ? String(s.pulang.waktu_server).slice(11, 16) : '', status: LABEL_STATUS_HARI[s.kode] + (s.kategori ? ' (' + s.kategori + ')' : ''),
              telat: s.masuk ? num_(s.masuk.telat_menit) : 0, jam_kerja: jamKerja_(s), jarak: s.masuk && s.masuk.jarak_ke_kantor !== '' ? num_(s.masuk.jarak_ke_kantor) : '', skor: s.masuk && s.masuk.skor_wajah !== '' ? num_(s.masuk.skor_wajah) : '',
              istirahat: ist[k.id + '|' + t] ? ringkasIstirahat_(ist[k.id + '|' + t], s, now).menit : '', metode: s.masuk ? s.masuk.metode : '', ket: s.keterangan || (s.pulang && s.pulang.status === 'pulang_cepat' ? 'Pulang cepat' : '') });
          });
        });
      }
      // ringkasan per karyawan (mingguan, bulanan, periode) & per departemen
      var rk = daftar.map(function (k) {
        var o = { nik: k.nik, nama: k.nama, departemen: namaRef_('Departemen', k.id_departemen) || 'Tanpa departemen', hari_kerja: 0, hadir: 0, terlambat: 0, telat_menit: 0, izin: 0, cuti: 0, alpa: 0, ditandai: 0, pulang_cepat: 0, jam_kerja: 0 };
        hari.forEach(function (t) {
          var s = statusHari_(k, t, kx, now); if (s.kode === 'akan' || s.kode === 'nonaktif' || s.kode === 'belum') return;
          if (s.kode !== 'libur') o.hari_kerja++;
          if (s.kode === 'hadir' || s.kode === 'terlambat' || s.kode === 'ditandai') o.hadir++;
          if (s.kode === 'terlambat') o.terlambat++; if (s.kode === 'ditandai') o.ditandai++; if (s.kode === 'izin') o.izin++; if (s.kode === 'cuti') o.cuti++; if (s.kode === 'alpa') o.alpa++;
          if (s.masuk) o.telat_menit += num_(s.masuk.telat_menit); if (s.pulang && s.pulang.status === 'pulang_cepat') o.pulang_cepat++; o.jam_kerja += jamKerja_(s);
        });
        o.jam_kerja = Math.round(o.jam_kerja * 10) / 10; o.persen = o.hari_kerja ? Math.round(o.hadir / o.hari_kerja * 1000) / 10 : 0;
        return o;
      });
      if (jenis === 'departemen') {
        var m = {};
        rk.forEach(function (o) { var d = m[o.departemen] = m[o.departemen] || { departemen: o.departemen, karyawan: 0, hari_kerja: 0, hadir: 0, terlambat: 0, telat_menit: 0, izin: 0, cuti: 0, alpa: 0, jam_kerja: 0 };
          d.karyawan++; ['hari_kerja', 'hadir', 'terlambat', 'telat_menit', 'izin', 'cuti', 'alpa', 'jam_kerja'].forEach(function (f) { d[f] += o[f]; }); });
        out.kolom = [['departemen', 'Departemen'], ['karyawan', 'Karyawan', 'angka'], ['hari_kerja', 'Hari Kerja', 'angka'], ['hadir', 'Hadir', 'angka'], ['terlambat', 'Terlambat', 'angka'], ['telat_menit', 'Menit Telat', 'angka'],
          ['izin', 'Izin', 'angka'], ['cuti', 'Cuti', 'angka'], ['alpa', 'Alpa', 'angka'], ['jam_kerja', 'Jam Kerja', 'angka'], ['persen', '% Hadir', 'angka']];
        out.baris = Object.keys(m).sort().map(function (n) { var d = m[n]; d.jam_kerja = Math.round(d.jam_kerja * 10) / 10; d.persen = d.hari_kerja ? Math.round(d.hadir / d.hari_kerja * 1000) / 10 : 0; return d; });
      } else if (jenis !== 'harian' && jenis !== 'karyawan') {
        out.kolom = [['nik', 'NIK'], ['nama', 'Nama'], ['departemen', 'Departemen'], ['hari_kerja', 'Hari Kerja', 'angka'], ['hadir', 'Hadir', 'angka'], ['terlambat', 'Terlambat', 'angka'], ['telat_menit', 'Menit Telat', 'angka'],
          ['izin', 'Izin', 'angka'], ['cuti', 'Cuti', 'angka'], ['alpa', 'Alpa', 'angka'], ['pulang_cepat', 'Pulang Cepat', 'angka'], ['ditandai', 'Ditandai', 'angka'], ['jam_kerja', 'Jam Kerja', 'angka'], ['persen', '% Hadir', 'angka']];
        out.baris = rk.sort(function (a, b) { return a.nama < b.nama ? -1 : 1; });
      }
      var tot = rk.reduce(function (a, o) { a.hk += o.hari_kerja; a.h += o.hadir; a.t += o.terlambat; a.i += o.izin + o.cuti; a.a += o.alpa; return a; }, { hk: 0, h: 0, t: 0, i: 0, a: 0 });
      out.ringkas = { 'Karyawan': daftar.length, 'Kehadiran': tot.hk ? Math.round(tot.h / tot.hk * 1000) / 10 + '%' : '-', 'Terlambat': tot.t, 'Izin/Cuti': tot.i, 'Alpa': tot.a };
      if (jenis === 'karyawan' && daftar.length === 1) out.judul += ': ' + daftar[0].nama;
      return out;
    } }
  };
}

/* ===== backend/11_ScanQR.gs ===== */
/**
 * ============================================================
 *  POS SCAN QR PETUGAS (gas-scan-qr-petugas, disesuaikan untuk absensi)
 *  - 1 karyawan 1 token QR (kartu QR di Profil)
 *  - Layanan: MASUK / PULANG, masing-masing sah 1× per hari kerja
 *  - Centang Manual sebagai cadangan (wajib konfirmasi identitas)
 *  - Jejak petugas & metode di setiap baris; idempoten per clientId
 *  - Antrean offline di HP petugas → scan.sync
 *  Catatan keamanan: QR statis bisa dipinjamkan; karena itu scan QR
 *  hanya oleh petugas yang melihat orangnya langsung, dan metode QR/Manual
 *  ditampilkan terpisah di laporan agar dapat diaudit.
 * ============================================================
 */
var JENIS_SCAN = ['masuk', 'pulang'];
function parseKodeQr_(kode) {
  var s = String(kode || '').trim(), m = s.match(/[?&]t=([A-Za-z0-9]{10})/) || s.match(/^SA:([A-Za-z0-9]{10})$/i) || s.match(/^([A-HJ-NP-Z2-9]{10})$/i);
  return m ? m[1].toUpperCase() : '';
}
function lingkupScan_(me) {
  if (me.role === 'KARYAWAN') { var cab = me.id_cabang; return function (k) { return !!k && (!cab || k.id_cabang === cab); }; }
  return cakupan_(me);
}
function rekamanShift_(k, tgl) {
  return rekamanHari_(DB.all(tabAbsensi_(tgl)).filter(function (r) { return r.id_karyawan === k.id && r.tanggal === tgl; }))[k.id + '|' + tgl] || {};
}
function prosesSatuScan_(me, it, now) {
  var jenis = it.jenis === 'pulang' ? 'pulang' : 'masuk', manual = !!it.manual, cid = teks_(it.clientId, 60);
  var c = CacheService.getScriptCache();
  if (cid) { var lama = c.get('scid_' + cid); if (lama) { var o = JSON.parse(lama); o.ulang = true; return o; } }
  var token = parseKodeQr_(it.kode);
  var k = token ? DB.find('Karyawan', function (x) { return x.token_qr === token; }) : (manual && it.id_karyawan ? DB.get('Karyawan', it.id_karyawan) : null);
  var hasil;
  var simpanHasil = function (h) { if (cid) c.put('scid_' + cid, JSON.stringify(h), 21600); return h; };
  if (!k || k.status !== 'aktif') return simpanHasil({ status: 'TIDAK_DITEMUKAN', pesan: 'Kode QR tidak dikenal atau karyawan tidak aktif.' });
  if (!lingkupScan_(me)(k)) return simpanHasil({ status: 'DITOLAK', pesan: k.nama + ' berada di luar cakupan pos Anda.', peserta: { nama: k.nama, nik: k.nik } });
  var tz = zonaKaryawan_(k), ts = now, offline = false, wk = num_(it.waktu, 0);
  if (it.offline && wk && wk <= now + 120000 && wk >= now - 12 * 3600e3) { ts = wk; offline = true; }
  var tgl = tanggalShift_(k, ts), rek = rekamanShift_(k, tgl), peserta = { nama: k.nama, nik: k.nik, departemen: namaRef_('Departemen', k.id_departemen) };
  if (cid) {
    var sama = DB.all(tabAbsensi_(tgl)).filter(function (r) { return r.client_id === cid; })[0];
    if (sama) return { status: 'SAH', pesan: 'Sudah tercatat (kiriman ulang).', peserta: peserta, jam: String(sama.waktu_server).slice(11, 16), ulang: true };
  }
  var logBase = { token: token || '', jenis: jenis.toUpperCase(), id_karyawan: k.id, nama: k.nama, tanggal: tgl, waktu: fmt_(new Date(ts), tz, 'yyyy-MM-dd HH:mm:ss'), id_petugas: me.id,
    nama_petugas: me.nama, perangkat: (manual ? 'MANUAL · ' : '') + teks_(it.perangkat, 80), metode: manual ? 'MANUAL' : 'QR', client_id: cid, lat: num_(it.lat, ''), lng: num_(it.lng, ''), created_at: waktu_() };
  if (rek[jenis]) {
    var pt = DB.get('Karyawan', rek[jenis].id_petugas);
    hasil = { status: 'DUPLIKAT', pesan: 'Absen ' + jenis + ' ' + k.nama + ' sudah tercatat pukul ' + String(rek[jenis].waktu_server).slice(11, 16) +
      (pt ? ' oleh ' + pt.nama : rek[jenis].metode === 'WAJAH' ? ' (verifikasi wajah)' : '') + '.', peserta: peserta };
    DB.append('Scan_Log', [Object.assign({ status: 'DUPLIKAT', id_absensi: rek[jenis].id }, logBase)]);
    return simpanHasil(hasil);
  }
  if (jenis === 'pulang' && !rek.masuk) {
    hasil = { status: 'DITOLAK', pesan: k.nama + ' belum absen masuk hari ini.', peserta: peserta };
    DB.append('Scan_Log', [Object.assign({ status: 'DITOLAK', id_absensi: '' }, logBase)]);
    return simpanHasil(hasil);
  }
  var nilai = nilaiAbsen_(k, tgl, jenis, ts), st = nilai.status, telat = nilai.telat;
  var row = { id: uuid_(), id_karyawan: k.id, tanggal: tgl, jenis: jenis, waktu_server: fmt_(new Date(ts), tz, 'yyyy-MM-dd HH:mm:ss'), ts: ts, waktu_klien: wk ? fmt_(new Date(wk), tz, 'yyyy-MM-dd HH:mm:ss') : '',
    lat: num_(it.lat, ''), lng: num_(it.lng, ''), akurasi_gps: num_(it.akurasi, ''), jarak_ke_kantor: '', id_cabang: k.id_cabang, skor_wajah: '', status_liveness: '', id_perangkat: '', link_foto: '',
    status: st, status_dasar: st, telat_menit: telat, skor_risiko: 0, sinyal: '', metode: manual ? 'MANUAL' : 'QR', id_petugas: me.id, client_id: cid,
    catatan: (manual ? 'Centang manual petugas' : 'Scan QR petugas') + (offline ? ' (offline, disinkronkan)' : ''), ditinjau_oleh: '' };
  if (isFinite(num_(it.lat, NaN))) { var cab = cabangKaryawan_(k); if (cab && cab.lat !== '') row.jarak_ke_kantor = Math.round(haversine_(+cab.lat, +cab.lng, +it.lat, +it.lng)); }
  DB.insert(tabAbsensi_(tgl), [row]);
  DB.append('Scan_Log', [Object.assign({ status: 'SAH', id_absensi: row.id }, logBase)]);
  hasil = { status: 'SAH', pesan: (jenis === 'masuk' ? 'Absen masuk' : 'Absen pulang') + ' ' + k.nama + ' tercatat' + (st === 'terlambat' ? ' (terlambat ' + telat + ' menit)' : '') + '.',
    peserta: peserta, jam: String(row.waktu_server).slice(11, 16), metode: manual ? 'Centang manual' : 'Scan QR', status_absen: st };
  return simpanHasil(hasil);
}

function aksiScan_() {
  var PETUGAS = ['SUPERADMIN', 'HRD'];
  return {
    'scan.index': { roles: PETUGAS, flag: 'PETUGAS_SCAN', fn: function (ctx) {
      var me = ctx.me, now = Date.now(), lingkup = lingkupScan_(me), hari = tanggal_();
      var rows = absensiRentang_(tambahHari_(hari, -1), hari, function (r) { return sah_(r); });
      var rek = rekamanHari_(rows);
      return { v: versi_('data'), tgl: hari, daftar: DB.all('Karyawan').filter(function (k) { return k.status === 'aktif' && k.token_qr && lingkup(k); }).map(function (k) {
        var tgl = tanggalShift_(k, now), r = rek[k.id + '|' + tgl] || {};
        return { id: k.id, t: k.token_qr, n: k.nama, k: k.nik, d: namaRef_('Departemen', k.id_departemen), j: k.jabatan, sd: [r.masuk ? 'masuk' : '', r.pulang ? 'pulang' : ''].filter(String),
          jm: r.masuk ? String(r.masuk.waktu_server).slice(11, 16) : '', jp: r.pulang ? String(r.pulang.waktu_server).slice(11, 16) : '' };
      }).sort(function (a, b) { return a.n < b.n ? -1 : 1; }) };
    } },
    'scan.do': { tulis: true, roles: PETUGAS, flag: 'PETUGAS_SCAN', fn: function (ctx, p) {
      wajib_(p.kode || (p.manual && p.id_karyawan), 'Kode QR kosong.');
      if (p.manual) wajib_(p.konfirmasi === true, 'Konfirmasi identitas wajib dicentang untuk centang manual.');
      return prosesSatuScan_(ctx.me, p, Date.now());
    } },
    'scan.sync': { tulis: true, roles: PETUGAS, flag: 'PETUGAS_SCAN', fn: function (ctx, p) {
      var now = Date.now();
      return { hasil: (p.items || []).slice(0, 200).map(function (it) {
        var o; try { o = prosesSatuScan_(ctx.me, Object.assign({}, it, { offline: true }), now); } catch (e) { o = { status: 'ERROR', pesan: e.message }; }
        o.clientId = it.clientId; return o;
      }) };
    } },
    'scan.report': { roles: ['SUPERADMIN', 'OWNER', 'HRD'], fn: function (ctx, p) {
      var lingkup = cakupan_(ctx.me), tgl = /^\d{4}-\d{2}-\d{2}$/.test(p.tanggal || '') ? p.tanggal : tanggal_();
      var rows = absensiRentang_(tgl, tgl, function (r) { return (r.metode === 'QR' || r.metode === 'MANUAL'); });
      var perPetugas = {}, metode = { qr: 0, manual: 0, batal: 0 }, baris = [];
      rows.forEach(function (r) {
        var k = DB.get('Karyawan', r.id_karyawan); if (!lingkup(k)) return;
        var pt = DB.get('Karyawan', r.id_petugas), nama = pt ? pt.nama : '-';
        if (r.status === 'ditolak') metode.batal++;
        else { var o = perPetugas[nama] = perPetugas[nama] || { qr: 0, manual: 0 }; if (r.metode === 'QR') { o.qr++; metode.qr++; } else { o.manual++; metode.manual++; } }
        baris.push({ id: r.id, tgl: r.tanggal, nama: k.nama, nik: k.nik, departemen: namaRef_('Departemen', k.id_departemen), jenis: r.jenis, jam: String(r.waktu_server).slice(11, 16),
          status: r.status, metode: r.metode === 'QR' ? 'Scan QR' : 'Centang manual', petugas: nama, catatan: r.catatan });
      });
      var dup = 0; DB.tail('Scan_Log', 3000).forEach(function (l) { if (l.tanggal === tgl && l.status === 'DUPLIKAT') dup++; });
      return { tgl: tgl, baris: baris.sort(function (a, b) { return a.jam < b.jam ? 1 : -1; }), metode: metode, duplikat: dup,
        petugas: Object.keys(perPetugas).map(function (n) { return { nama: n, qr: perPetugas[n].qr, manual: perPetugas[n].manual }; }) };
    } },
    'scan.batal': { tulis: true, roles: ['SUPERADMIN', 'HRD'], fn: function (ctx, p) {
      wajib_(/^\d{4}-\d{2}-\d{2}$/.test(p.tgl || ''), 'Tanggal tidak valid.');
      var tab = tabAbsensi_(p.tgl), r = DB.get(tab, p.id); wajib_(r && (r.metode === 'QR' || r.metode === 'MANUAL'), 'Data scan tidak ditemukan.');
      wajib_(r.status !== 'ditolak', 'Data ini sudah dibatalkan.');
      var k = DB.get('Karyawan', r.id_karyawan); wajib_(cakupan_(ctx.me)(k), 'Di luar cakupan Anda.');
      DB.update(tab, r.id, { status: 'ditolak', catatan: [r.catatan, 'Dibatalkan oleh ' + ctx.me.nama + (p.alasan ? ': ' + teks_(p.alasan, 120) : '')].join(' | ') });
      DB.append('Scan_Log', [{ token: k.token_qr, jenis: String(r.jenis).toUpperCase(), id_karyawan: k.id, nama: k.nama, tanggal: r.tanggal, waktu: waktu_(), id_petugas: ctx.me.id, nama_petugas: ctx.me.nama,
        perangkat: '', metode: r.metode, status: 'BATAL', client_id: '', id_absensi: r.id, lat: '', lng: '', created_at: waktu_() }]);
      audit_(ctx, 'scan.batal', tab, r.id, { status: r.status }, { status: 'ditolak' });
      return { ok: true };
    } }
  };
}

/* ===== backend/12_Notifikasi.gs ===== */
/**
 * ============================================================
 *  NOTIFIKASI WA (Fonnte) + EMAIL + HP + PENGUMUMAN (gas-notifikasi-wa-crm)
 *  - Antrean non-blocking: transaksi hanya menambah baris AntrianNotif
 *  - Pemicu tiap menit / notif.kuras memproses antrean (di luar kunci tulis)
 *  - Dua lapis saklar: saklar kanal + matriks per kejadian
 *  - Token Fonnte hanya di Script Properties (tampil tersamar)
 *  - Nomor: simpan 08…, kirim 62…
 *  - Blast ber-batch dengan jeda (anti-blokir), hormati opt-out
 *  - CRM kontak = data Karyawan (penerima pesan seluruhnya karyawan)
 *  - Kanal HP: satu baris antrean per karyawan, pengirimannya di 17_NotifikasiHP.gs
 *  - Jam tenang: kabar yang tidak mendesak ditahan di antrean sampai jam tenang di zona penerima selesai
 *  - Pengumuman selalu tersimpan di aplikasi, dengan tanda siapa yang sudah membaca (tab Baca_Pengumuman)
 * ============================================================
 */
function hp08_(hp) { var s = String(hp || '').replace(/[^\d]/g, ''); if (s.indexOf('62') === 0) s = '0' + s.slice(2); else if (s.indexOf('8') === 0) s = '0' + s; return s; }
function hp62_(hp) { var s = hp08_(hp); return s.indexOf('0') === 0 ? '62' + s.slice(1) : s; }
function hpValid_(hp) { return /^08\d{7,12}$/.test(hp08_(hp)); }
function emailValid_(e) { return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(e || '').trim()); }
/** alamat halaman di aplikasi untuk pesan. Bila APP_URL belum diisi: kalimat pengganti, bukan kosong */
function tautan_(hal) { var web = setting_('APP_URL').replace(/\/+$/, ''); return web ? web + '/#/' + hal : '(aplikasi Smart Attendance)'; }
function isiTemplate_(t, v) { return String(t || '').replace(/\{(\w+)\}/g, function (m, k) { return v[k] !== undefined && v[k] !== null ? String(v[k]) : ''; }); }
function waAktif_() { return settingYa_('NOTIF_WA_AKTIF') && !!prop_('FONNTE_TOKEN'); }
function emailAktif_() { return settingYa_('NOTIF_EMAIL_AKTIF'); }
function matriksNotif_() {
  var simpan = parseJson_(setting_('NOTIF_MATRIKS'), {}), tpl = parseJson_(setting_('NOTIF_TEMPLATE'), {}), out = {};
  Object.keys(NOTIF_EVENTS).forEach(function (e) {
    var d = NOTIF_EVENTS[e], s = simpan[e] || {}, t = tpl[e] || {};
    out[e] = { label: d.label, wa: s.wa !== undefined ? !!s.wa : d.wa, email: s.email !== undefined ? !!s.email : d.email, hp: d.hp ? s.hp !== false : null, subjek: t.subjek || d.subjek, pesan: t.pesan || d.pesan, singkat: t.singkat || d.hp || '',
      mendesak: d.mendesak ? 1 : 0, bawaan: { subjek: d.subjek, pesan: d.pesan, singkat: d.hp || '' } };   // hp: null = kejadian ini tidak pernah lewat HP (isinya sandi)
  });
  return out;
}
function penerimaDari_(k) { return { id: k.id, nama: k.nama, hp: k.no_hp, email: k.email, contoh: lewatiNotif_(k), zona: zonaKaryawan_(k) }; }
/* Karyawan contoh (penanda CONTOH dari isiDataContoh) tidak pernah dikirimi WA/email dan nomornya tidak dicek ke Fonnte:
   nomor HP contoh dibuat acak dan bisa saja milik orang sungguhan. Di mode demo tidak ada pengiriman nyata, jadi tidak dilewati.
   Notifikasi HP tetap dikirim: yang menerimanya hanya HP yang dipakai masuk dengan akun itu dan menyalakannya sendiri. */
function punyaHp_(id) { var k = DB.get('Karyawan', id); return hpAktif_() && DB.all('LanggananHP').some(function (r) { return r.id_karyawan === id && langgananSah_(r, k); }); }
function penandaContoh_(k) { return !!k && String(k.penanda || '').indexOf('CONTOH') > -1; }
function lewatiNotif_(k) { return penandaContoh_(k) && prop_('DEMO_MODE') !== '1'; }
function barisAntrian_(kanal, tujuan, nama, subjek, pesan, event, refId, blastId, zonaTenang) {
  return { kanal: kanal, tujuan: tujuan, nama_penerima: nama || '', subjek: subjek || '', pesan: pesan, event: event, ref_id: refId || '', blast_id: blastId || '', status: 'Antri', percobaan: 0, respon: '', dibuat: waktu_(), dikirim: '', zona_tenang: zonaTenang || '' };
}
/** jam tenang sedang berlangsung di zona itu → kapan selesainya (epoch), selain itu 0 */
function akhirTenang_(zona, now) {
  if (!settingYa_('NOTIF_TENANG')) return 0;
  now = now || Date.now(); var a = jamMenit_(setting_('NOTIF_TENANG_MULAI')), b = jamMenit_(setting_('NOTIF_TENANG_SELESAI')); if (a === null || b === null || a === b) return 0;
  var tgl = tanggal_(zona, new Date(now)), m = jamMenit_(fmt_(new Date(now), zona, 'HH:mm')); if (a < b ? m < a || m >= b : m >= b && m < a) return 0;
  return epochDari_(a > b && m >= a ? tambahHari_(tgl, 1) : tgl, menitKeJam_(b), zona);
}
function jamTenang_(zona) { var t = akhirTenang_(zona); return t ? fmt_(new Date(t), zona, 'HH:mm') : ''; }
/** masukkan notifikasi ke antrean (tidak mengirim langsung). opsi.paksa = abaikan matriks kejadian. */
function kirimNotif_(event, daftar, opsi) {
  try {
    opsi = opsi || {};
    var waOn = waAktif_(), emOn = emailAktif_(), hpOn = hpAktif_(); if (!waOn && !emOn && !hpOn) return 0;
    var m = matriksNotif_()[event]; if (!m) return 0;
    var pakaiWa = waOn && (m.wa || (opsi.paksa && NOTIF_EVENTS[event].wa)), pakaiEmail = emOn && (m.email || (opsi.paksa && NOTIF_EVENTS[event].email)), pakaiHp = hpOn && !!m.singkat && (m.hp || !!opsi.paksa), hemat = settingYa_('NOTIF_HP_HEMAT');
    if (opsi.paksa && !pakaiWa && !pakaiEmail) { pakaiWa = waOn; pakaiEmail = !waOn && emOn; }
    if (!pakaiWa && !pakaiEmail && !pakaiHp) return 0;
    var dasar = { institusi: setting_('NAMA_PERUSAHAAN'), link: setting_('APP_URL') || '(aplikasi Smart Attendance)' }, rows = [];
    daftar.forEach(function (d) {
      var p = d.penerima || {}, v = Object.assign({}, dasar, { nama: p.nama || 'Bapak/Ibu' }, d.vars || {});
      var keHp = pakaiHp && !!p.id && punyaHp_(p.id), zt = NOTIF_EVENTS[event].mendesak || d.segera ? '' : p.zona || ZONA_DEFAULT;
      if (keHp) rows.push(barisAntrian_('HP', p.id, p.nama, isiTemplate_(m.subjek, v), isiTemplate_(m.singkat, Object.assign({}, v, { link: '' })), event, d.refId, '', zt));
      if (p.contoh) return;
      if (pakaiWa && hpValid_(p.hp) && !(hemat && keHp)) rows.push(barisAntrian_('WA', hp62_(p.hp), p.nama, '', isiTemplate_(m.pesan, v), event, d.refId, '', zt));
      if (pakaiEmail && emailValid_(p.email)) rows.push(barisAntrian_('EMAIL', String(p.email).trim(), p.nama, isiTemplate_(m.subjek, v), isiTemplate_(m.pesan, v), event, d.refId, '', zt));
    });
    if (!rows.length) return 0;
    DB.append('AntrianNotif', rows);
    setProp_('ANTRIAN_ADA', '1');
    _NQ += rows.length;
    return rows.length;
  } catch (e) { console.error('kirimNotif_: ' + e.message); return 0; }
}
/** HRD yang mencakup karyawan k (cadangan: Super Admin) */
/** kecuali = id orang lain yang tidak boleh ikut memutuskan, mis. rekan dalam tukar shift */
function hrdUntuk_(k, kecuali) {
  var hrd = DB.all('Karyawan').filter(function (o) {
    if (o.status !== 'aktif' || o.id === k.id || o.id === kecuali || o.role !== 'HRD') return false;
    var cab = String(o.cakupan_cabang || '').split(',').filter(String); return !cab.length || cab.indexOf(k.id_cabang) > -1;
  });
  return hrd.length ? hrd : DB.all('Karyawan').filter(function (o) { return o.status === 'aktif' && o.role === 'SUPERADMIN' && o.id !== k.id && o.id !== kecuali; });
}
function kirimKeAdmin_(event, k, vars, refId) { return kirimNotif_(event, hrdUntuk_(k).map(function (o) { return { penerima: penerimaDari_(o), vars: vars, refId: refId }; })); }

/* ---------- Pengiriman ---------- */
function fonnte_(path, payload) {
  var token = prop_('FONNTE_TOKEN'); if (!token) return { ok: false, respon: 'Token Fonnte belum diisi' };
  try {
    var r = UrlFetchApp.fetch('https://api.fonnte.com/' + path, { method: 'post', headers: { Authorization: token }, payload: payload, muteHttpExceptions: true });
    var j = parseJson_(r.getContentText(), {});
    return { ok: r.getResponseCode() === 200 && j.status !== false, respon: teks_(j.reason || j.detail || r.getContentText(), 200), json: j };
  } catch (e) { return { ok: false, respon: teks_(e.message, 200) }; }
}
function kirimWaBatch_(items, jeda) {                       // items: [{tujuan, pesan}]
  if (items.length === 1) return fonnte_('send', { target: items[0].tujuan, message: items[0].pesan, countryCode: '62' });
  return fonnte_('send', { data: JSON.stringify(items.map(function (x) { return { target: x.tujuan, message: x.pesan, delay: String(jeda || 2) }; })) });
}
function kirimEmail_(x) {
  try {
    if (MailApp.getRemainingDailyQuota() < 1) return { ok: false, respon: 'Kuota email harian habis' };
    MailApp.sendEmail({ to: x.tujuan, subject: x.subjek || setting_('NAMA_PERUSAHAAN'), body: x.pesan.replace(/\*/g, ''), name: setting_('NAMA_PERUSAHAAN') + ' · Smart Attendance' });
    return { ok: true, respon: 'terkirim' };
  } catch (e) { return { ok: false, respon: teks_(e.message, 200) }; }
}
/** proses antrean (pemicu menit & notif.kuras). Memakai UserLock agar tidak menahan kunci tulis. */
function prosesAntrianNotif(opsi) {
  opsi = opsi || {};
  var ada = num_(prop_('ANTRIAN_ADA')); if (!opsi.paksa && (ada < 1 || ada > Date.now())) return { diproses: 0 };   // 0 = kosong, 1 = ada, selain itu jam tenang berakhir: yang tersisa sedang ditahan semua
  var lock = LockService.getUserLock(); if (!lock.tryLock(opsi.tunggu || 3000)) return { diproses: 0, sibuk: true };
  var hasil = { diproses: 0, terkirim: 0, gagal: 0 };
  try {
    var sh = sheet_('AntrianNotif', false); if (!sh) return hasil;
    var last = sh.getLastRow(), mulai = Math.max(2, num_(prop_('ANTRIAN_MULAI'), 2));
    if (last < mulai) { setProp_('ANTRIAN_ADA', '0'); flushProp_(); return hasil; }
    var head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String), ix = {}; head.forEach(function (h, i) { ix[h] = i; });
    var blast = petaId_(DB.all('BlastWA')), batas = opsi.maks || 30, batasHp = opsi.maks || 100, waBiasa, emailBiasa, hpBiasa, perBlast, n, blok, depan = 0, now = Date.now(), akhir = {}, lanjut = 0;
    var ditahan = function (r) { var z = ix.zona_tenang === undefined ? '' : String(r[ix.zona_tenang] || ''); if (!z) return 0; if (akhir[z] === undefined) akhir[z] = akhirTenang_(z, now); return akhir[z]; };
    // Dibaca per 400 baris dari penunjuk. Bila satu blok isinya hanya yang ditahan jam tenang, blok berikutnya ikut dilihat supaya pengingat absen di belakangnya tetap terkirim.
    for (var awal = mulai, putar = 1; ; awal += n, putar++) {
      n = Math.min(last - awal + 1, 400); blok = sh.getRange(awal, 1, n, head.length).getValues(); waBiasa = []; emailBiasa = []; hpBiasa = []; perBlast = {}; var kirim = 0, batal = 0, tahan = 0;
      blok.forEach(function (r, i) {
        if (r[ix.status] !== 'Antri') return;
        var bid = r[ix.blast_id], b = bid ? blast[bid] : null, t = 0;
        if (bid && (!b || b.status === 'Dihentikan')) { r[ix.status] = 'Batal'; batal++; return; }
        if ((t = ditahan(r))) { tahan = tahan || awal + i; if (!lanjut || t < lanjut) lanjut = t; return; }
        kirim++;
        if (bid) { var arr = perBlast[bid] = perBlast[bid] || []; if (arr.length < (b.kanal === 'HP' ? batasHp : num_(b.ukuran_batch, 20))) arr.push(i); return; }
        if (r[ix.kanal] === 'WA' && waBiasa.length < batas) waBiasa.push(i);
        if (r[ix.kanal] === 'EMAIL' && emailBiasa.length < batas) emailBiasa.push(i);
        if (r[ix.kanal] === 'HP' && hpBiasa.length < batasHp) hpBiasa.push(i);
      });
      if (kirim || awal + n > last || putar >= 10) break;
      if (batal) sh.getRange(awal, 1, n, head.length).setValues(blok);
      depan = depan || tahan;
    }
    var tandai = function (idxs, res) {
      idxs.forEach(function (i) {
        var r = blok[i]; r[ix.percobaan] = num_(r[ix.percobaan]) + 1; r[ix.respon] = res.respon || '';
        if (res.ok) { r[ix.status] = 'Terkirim'; r[ix.dikirim] = waktu_(); hasil.terkirim++; }
        else if (res.akhir || r[ix.percobaan] >= 3) { r[ix.status] = 'Gagal'; hasil.gagal++; }
        hasil.diproses++;
      });
    };
    var keHp = function (idxs) {
      if (!idxs.length) return;
      if (!hpAktif_()) return idxs.forEach(function (i) { tandai([i], { ok: false, akhir: true, respon: 'Notifikasi HP nonaktif' }); });
      kirimAntrianHp_(idxs.map(function (i) { var r = blok[i]; return { id_karyawan: r[ix.tujuan], judul: r[ix.subjek], pesan: r[ix.pesan], event: r[ix.event], ref: r[ix.blast_id] || r[ix.ref_id] }; })).forEach(function (h, n) { tandai([idxs[n]], h); });
    };
    keHp(hpBiasa);                                                 // paling dulu: gratis, dan paling cepat sampai
    if (waBiasa.length) {
      if (waAktif_()) tandai(waBiasa, kirimWaBatch_(waBiasa.map(function (i) { return { tujuan: blok[i][ix.tujuan], pesan: blok[i][ix.pesan] }; }), 2));
      else waBiasa.forEach(function (i) { blok[i][ix.status] = 'Batal'; blok[i][ix.respon] = 'WA nonaktif'; });
    }
    emailBiasa.forEach(function (i) { var r = blok[i]; tandai([i], emailAktif_() ? kirimEmail_({ tujuan: r[ix.tujuan], subjek: r[ix.subjek], pesan: r[ix.pesan] }) : { ok: false, respon: 'Email nonaktif' }); });
    var ringBlast = {};
    Object.keys(perBlast).forEach(function (bid) {
      var idxs = perBlast[bid], b = blast[bid], wa = idxs.filter(function (i) { return blok[i][ix.kanal] === 'WA'; }), em = idxs.filter(function (i) { return blok[i][ix.kanal] === 'EMAIL'; });
      var t0 = hasil.terkirim, g0 = hasil.gagal;
      if (wa.length) tandai(wa, waAktif_() ? kirimWaBatch_(wa.map(function (i) { return { tujuan: blok[i][ix.tujuan], pesan: blok[i][ix.pesan] }; }), num_(b.jeda_detik, 5)) : { ok: false, respon: 'WA nonaktif' });
      em.forEach(function (i) { tandai([i], kirimEmail_({ tujuan: blok[i][ix.tujuan], subjek: blok[i][ix.subjek], pesan: blok[i][ix.pesan] })); });
      keHp(idxs.filter(function (i) { return blok[i][ix.kanal] === 'HP'; }));
      ringBlast[bid] = { t: hasil.terkirim - t0, g: hasil.gagal - g0 };
    });
    if (kirim || batal) sh.getRange(awal, 1, n, head.length).setValues(blok);
    var maju = 0; while (maju < blok.length && blok[maju][ix.status] !== 'Antri') maju++;   // penunjuk antrean: baris pertama yang belum selesai, termasuk yang ditahan
    var masih = awal + n <= last || blok.some(function (r) { return r[ix.status] === 'Antri' && !ditahan(r); }) || sh.getLastRow() > last;   // baris yang masuk selagi kita mengirim jangan sampai terlupa
    setProp_('ANTRIAN_MULAI', String(depan || awal + maju));
    setProp_('ANTRIAN_ADA', masih ? '1' : lanjut ? String(lanjut) : '0');
    flushProp_();
    if (Object.keys(ringBlast).length) kunci_(function () {
      Object.keys(ringBlast).forEach(function (bid) {
        var b = DB.get('BlastWA', bid); if (!b) return;
        var t = num_(b.terkirim) + ringBlast[bid].t, g = num_(b.gagal) + ringBlast[bid].g;
        DB.update('BlastWA', bid, { terkirim: t, gagal: g, status: t + g >= num_(b.total) ? 'Selesai' : b.status, selesai: t + g >= num_(b.total) ? waktu_() : '' });
      });
    });
  } finally { lock.releaseLock(); }
  return hasil;
}
/** ada kanal yang menyala untuk kejadian ini dan bisa menerimanya */
function kanalAda_(event) { var m = matriksNotif_()[event]; return !!m && !!((m.wa && waAktif_()) || (m.email && emailAktif_()) || (m.hp && hpDipakai_())); }
/** akhir lembur yang disetujui: idk|tgl → epoch */
function akhirLembur_(dari, sampai) {
  var m = {};
  DB.all('Pengajuan').forEach(function (p) {
    if (p.jenis !== 'lembur' || p.status !== 'disetujui' || p.tanggal_mulai < dari || p.tanggal_mulai > sampai) return;
    var k = DB.get('Karyawan', p.id_karyawan); if (!k || jamMenit_(p.jam_mulai) === null) return;
    var key = k.id + '|' + p.tanggal_mulai, t = epochDari_(p.tanggal_mulai, p.jam_mulai, zonaKaryawan_(k)) + num_(p.durasi) * 3600e3; if (t > (m[key] || 0)) m[key] = t;
  });
  return m;
}
/** Pengingat absen untuk tiap orang menurut shift-nya sendiri (zona waktu cabang, shift malam, izin per jam, dan lembur ikut diperhitungkan):
 *  belum absen masuk PENGINGAT_MASUK_MENIT setelah jam masuk, belum absen pulang PENGINGAT_PULANG_MENIT setelah jam pulang.
 *  Dipanggil tiap menit, tetapi data baru dibaca saat ada yang jatuh tempo. Waktunya dicatat di properti PULANG_CEK ("terakhir|berikutnya"), paling lama 30 menit
 *  supaya jadwal, izin, dan lembur yang baru berubah ikut terbaca. Tiap orang diingatkan sekali untuk satu jam masuk dan satu jam pulang. */
function pengingatAbsen_() {
  var now = Date.now(), cek = prop_('PULANG_CEK').split('|'); if (now < num_(cek[1])) return 0;
  var mMasuk = kanalAda_('PENGINGAT_ABSEN') ? settingAngka_('PENGINGAT_MASUK_MENIT') : 0, mPulang = kanalAda_('PENGINGAT_PULANG') ? settingAngka_('PENGINGAT_PULANG_MENIT') : 0;
  if (!(mMasuk > 0) && !(mPulang > 0)) return 0;
  var dari = Math.max(num_(cek[0]), now - 3600e3), nanti = now + 1800e3, tempo = { masuk: [], pulang: [] }, ids = {}, hari0 = tambahHari_(tanggal_(), -2), hari9 = tambahHari_(tanggal_(), 1);   // pemicu sempat mati: yang lewat lebih dari sejam tidak dikejar
  var libur = setLibur_(), lembur = akhirLembur_(hari0, hari9), izin = petaIzinJam_(hari0, hari9);
  var periksa = function (jenis, t, o) { if (t > dari && t <= now) { tempo[jenis].push(o); ids[o.k.id] = 1; } else if (t > now && t < nanti) nanti = t; };
  DB.all('Karyawan').forEach(function (k) {
    if (k.status !== 'aktif' || (lewatiNotif_(k) && !punyaHp_(k.id))) return;
    var hari = tanggal_(zonaKaryawan_(k), new Date(now));
    [tambahHari_(hari, -1), hari].forEach(function (tgl) {
      var j = jadwalPada_(k, tgl, libur); if (!j.ada || !j.tPulang) return;
      if (mPulang > 0) periksa('pulang', Math.max(j.tPulang, lembur[k.id + '|' + tgl] || 0) + mPulang * 60000, { k: k, tgl: tgl, j: j });
      if (!(mMasuk > 0) || !j.kerja) return;
      var mulai = izin[k.id + '|' + tgl] ? batasKerja_(k, tgl, j).masuk : j.tMasuk, t = mulai + mMasuk * 60000;
      if (t < j.tPulang) periksa('masuk', t, { k: k, tgl: tgl, j: j, mulai: mulai });
    });
  });
  var tandai = function () { setProp_('PULANG_CEK', now + '|' + nanti); };
  if (!tempo.masuk.length && !tempo.pulang.length) { tandai(); flushProp_(); return 0; }
  return kunci_(function () {
    var tgl = tempo.masuk.concat(tempo.pulang).map(function (x) { return x.tgl; }).sort(), kx = konteksHari_(tgl[0], tgl[tgl.length - 1], function (r) { return ids[r.id_karyawan]; });
    // 'belum' pada saat shift dimulai = hari kerja, belum absen, tidak cuti atau izin. Akun yang baru dibuat setelah jam masuk dilewati.
    var nm = kirimNotif_('PENGINGAT_ABSEN', tempo.masuk.filter(function (x) { return statusHari_(x.k, x.tgl, kx, x.j.tMasuk).kode === 'belum' && !sebelumDipakai_(x.k, x.tgl, x.j); }).map(function (x) {
      return { penerima: penerimaDari_(x.k), vars: { jam_masuk: fmt_(new Date(x.mulai), zonaKaryawan_(x.k), 'HH:mm') }, refId: x.k.id };
    }));
    var np = kirimNotif_('PENGINGAT_PULANG', tempo.pulang.filter(function (x) { var r = kx.rek[x.k.id + '|' + x.tgl]; return r && r.masuk && !r.pulang; }).map(function (x) {
      return { penerima: penerimaDari_(x.k), vars: { jam_masuk: String(kx.rek[x.k.id + '|' + x.tgl].masuk.waktu_server).slice(11, 16), jam_pulang: x.j.jam_pulang }, refId: x.k.id };
    }));
    tandai(); if (nm) audit_(null, 'notif.pengingatMasuk', '', '', null, { jumlah: nm }); if (np) audit_(null, 'notif.pengingatPulang', '', '', null, { jumlah: np });
    return nm + np;
  });
}
/** Pengajuan dan klaim yang belum diputuskan: satu ringkasan per orang per hari kerja, dikirim sekali sesudah pukul 09.00.
 *  Atasan (atau Owner untuk tahap 2) diingatkan mulai SETUJU_INGAT_HARI. HRD ikut diberi tahu mulai SETUJU_HRD_HARI, atau keesokan harinya bila atasannya
 *  sedang cuti atau waktunya sudah dekat. Yang sedang libur atau cuti tidak diganggu. */
function ingatkanPersetujuan_() {
  var hari = tanggal_(), m = jamMenit_(fmt_(new Date(), ZONA_DEFAULT, 'HH:mm')); if (m < 540 || m >= 1020 || prop_('SETUJU_TGL') === hari) return 0;
  var batas = settingAngka_('SETUJU_INGAT_HARI'), batasHrd = settingAngka_('SETUJU_HRD_HARI'); if ((!(batas > 0) && !(batasHrd > 0)) || !kanalAda_('PENGAJUAN_TERTAHAN')) return 0;
  return kunci_(function () {
    var b = bahanTunggu_(), cuti = petaCuti_(hari, hari), besok = tambahHari_(hari, 1), tuju = {}, n = 0, orang = 0;
    var aktif = function (peran) { return DB.all('Karyawan').filter(function (o) { return o.role === peran && o.status === 'aktif'; }); }, pemilik = aktif('OWNER'); if (!pemilik.length) pemilik = aktif('SUPERADMIN');
    var kirimKe = function (daftar, x, w, menunggu) { daftar.forEach(function (o) {
      if (cuti[o.id] || !hariKerjaOrang_(o, hari, b.libur)) return;
      var t = tuju[o.id] = tuju[o.id] || { o: o, isi: [], ada: {} }; if (!t.ada[x.id]) { t.ada[x.id] = 1; t.isi.push({ x: x, w: w, menunggu: menunggu }); }
    }); };
    DB.all('Pengajuan').concat(modulAktif_('KLAIM') ? DB.all('Klaim') : [], modulAktif_('PINJAMAN') ? DB.all('Pinjaman') : []).forEach(function (x) {
      var k = x.status === 'menunggu' ? DB.get('Karyawan', x.id_karyawan) : null; if (!k || lewatiNotif_(k)) return;
      var w = tungguPutusan_(x, b), a = w.atasan, dekat = !!x.jenis && x.jenis !== 'koreksi' && x.tanggal_mulai >= hari && x.tanggal_mulai <= besok; if (w.hari < 1) return;
      var ingat = batas > 0 && w.hari >= batas, naik = batasHrd > 0 && (w.hari >= batasHrd || dekat || !!(a && cuti[a.id]));
      if (w.owner) { if (ingat) kirimKe(pemilik, x, w, ''); }
      else if (ingat) kirimKe(a ? [a] : hrdUntuk_(k, x.id_rekan), x, w, '');
      if (naik && (a || w.owner)) kirimKe(hrdUntuk_(k, x.id_rekan), x, w, 'menunggu ' + (a ? a.nama + (cuti[a.id] ? ' yang sedang cuti' : '') : 'Owner'));
    });
    var link = setting_('APP_URL') ? { link: setting_('APP_URL').replace(/\/+$/, '') + '/#/persetujuan' } : {}, tglPendek = function (t) { return tglIndo_(t).replace(/ \d{4}$/, ''); };
    Object.keys(tuju).forEach(function (id) {
      var t = tuju[id], isi = t.isi.sort(function (p, q) { return p.w.sejak < q.w.sejak ? -1 : p.w.sejak > q.w.sejak ? 1 : 0; }), macam = function (x) { return x.jenis ? 'pengajuan' : x.cicilan !== undefined ? 'pinjaman' : 'klaim'; }, semua = function (m) { return isi.every(function (i) { return macam(i.x) === m; }); }, sebut = function (i) { return (i.x.jenis ? labelJenis_(i.x.jenis) : macam(i.x) === 'klaim' ? 'Klaim biaya' : 'Pinjaman') + ' ' + DB.get('Karyawan', i.x.id_karyawan).nama; };
      var r = kirimNotif_('PENGAJUAN_TERTAHAN', [{ penerima: penerimaDari_(t.o), refId: semua('pinjaman') ? 'pinjaman' : semua('klaim') ? 'klaim' : 'pengajuan', vars: Object.assign({ jumlah: isi.length,
        ringkas: isi.slice(0, 2).map(function (i) { return sebut(i) + ' sejak ' + tglPendek(i.w.sejak); }).join(', ') + (isi.length > 2 ? ', dan ' + (isi.length - 2) + ' lainnya' : '') + '.',
        daftar: isi.slice(0, 8).map(function (i) { return '- ' + sebut(i) + ', ' + (i.x.jenis ? periodeTeks_(i.x) : macam(i.x) === 'klaim' ? klaimTeks_(i.x) : pinjamanTeks_(i.x)) + '. Sejak ' + tglPendek(i.w.sejak) + ' (' + i.w.hari + ' hari kerja)' + (i.menunggu ? ', ' + i.menunggu : ''); }).join('\n') + (isi.length > 8 ? '\n- dan ' + (isi.length - 8) + ' lainnya' : '') }, link, semua('pinjaman') ? { link: tautan_('pinjaman-tim?tab=menunggu') } : {}) }]);
      if (r) { n += r; orang++; }
    });
    setProp_('SETUJU_TGL', hari); if (n) audit_(null, 'notif.ingatkanPersetujuan', '', '', null, { penerima: orang });
    return n;
  });
}

/* ---------- Pengumuman di aplikasi ----------
 * Pengumuman sejak versi 1.9.0 (kolom di_aplikasi) bisa dibuka semua karyawan di sasarannya, lepas dari kanal pesannya dan dari pilihan "Terima pengumuman" di Profil.
 * Belum dibaca = ditujukan ke orang itu, terbit setelah akunnya dibuat, dan belum lebih dari KABAR_BARU_HARI hari. Yang penting tetap menunggu sampai dikonfirmasi. */
var KABAR_BARU_HARI = 30, KABAR_BULAN = 12, KABAR_MAKS = 50;
function kunciKabar_(id) { return String(id).slice(0, 8); }
function cocokKabar_(s, k) {
  return (!s.role || k.role === s.role) && (!s.id_departemen || k.id_departemen === s.id_departemen) && (!s.id_cabang || k.id_cabang === s.id_cabang) &&
    (!s.lingkup || s.lingkup.indexOf(k.id_cabang) > -1) && (!s.hanya || s.hanya.indexOf(kunciKabar_(k.id)) > -1);
}
function bacaKabar_(id) { var r = DB.get('Baca_Pengumuman', id); return r ? parseJson_(r.dibaca, {}) : {}; }
function waktuBaca_(w) { return w ? '20' + w.slice(0, 2) + '-' + w.slice(2, 4) + '-' + w.slice(4, 6) + ' ' + w.slice(6, 8) + ':' + w.slice(8, 10) : ''; }
function sebelumAkun_(b, k) { return String(k.created_at || '').slice(0, 19) > b.tanggal; }
function kabarTampil_(b) { return num_(b.di_aplikasi) === 1 && !b.ditarik_pada; }
/** pengumuman yang bisa dibuka karyawan k, terbaru dulu → [{b, dibaca, baru}] */
function kabarUntuk_(k) {
  var hari = tanggal_(), dari = tambahBulan_(hari, -KABAR_BULAN), batas = tambahHari_(hari, -KABAR_BARU_HARI), baca = null;
  return DB.all('BlastWA').filter(function (b) { return kabarTampil_(b) && b.tanggal >= dari && cocokKabar_(parseJson_(b.sasaran, {}), k); })
    .sort(function (p, q) { return p.tanggal < q.tanggal ? 1 : p.tanggal > q.tanggal ? -1 : 0; }).slice(0, KABAR_MAKS).map(function (b) {
      baca = baca || bacaKabar_(k.id); var w = baca[kunciKabar_(b.id)] || '';
      return { b: b, dibaca: w, baru: !w && b.dibuat_oleh !== k.id && !sebelumAkun_(b, k) && (num_(b.penting) === 1 || b.tanggal >= batas) };
    });
}
function kabarBaru_(k) { return k ? kabarUntuk_(k).filter(function (x) { return x.baru; }) : []; }
/** sasaran satu pengumuman beserta waktu bacanya. Pembuatnya sendiri dan karyawan yang masuk belakangan tidak dihitung. */
function pembacaKabar_(b, kar, baca) {
  var s = parseJson_(b.sasaran, {}), kunci = kunciKabar_(b.id);
  return kar.filter(function (k) { return k.status === 'aktif' && k.id !== b.dibuat_oleh && !sebelumAkun_(b, k) && cocokKabar_(s, k); }).map(function (k) { return { k: k, w: (baca[k.id] || {})[kunci] || '' }; });
}
function semuaBaca_() { var m = {}; DB.all('Baca_Pengumuman').forEach(function (r) { m[r.id] = parseJson_(r.dibaca, {}); }); return m; }
/** boleh menarik atau mengingatkan: pembuatnya, Super Admin, dan HRD yang memegang semua cabang */
function kelolaKabar_(me, b) { return b.dibuat_oleh === me.id || me.role === 'SUPERADMIN' || (me.role === 'HRD' && !(me.cakupan_cabang || []).length); }
function ambilKabar_(ctx, id) {
  var b = DB.get('BlastWA', id); wajib_(b && num_(b.di_aplikasi) === 1, 'Pengumuman tidak ditemukan.'); wajib_(!b.ditarik_pada, 'Pengumuman ini sudah ditarik.');
  if (!kelolaKabar_(ctx.me, b)) throw galat_('FORBIDDEN', 'Pengumuman ini hanya bisa diubah oleh pembuatnya atau HRD pusat.'); return b;
}

function aksiNotifikasi_() {
  return {
    'notif.kuras': { tulis: true, lockSendiri: true, fn: function () { return prosesAntrianNotif({ maks: 15, tunggu: 500 }); } },

    'notif.get': { roles: ['SUPERADMIN', 'OWNER'], fn: function () {
      var token = prop_('FONNTE_TOKEN'), m = matriksNotif_(), ant = { antri: 0, terkirim: 0, gagal: 0 };
      var tenang = {}, tahan = function (r) { var z = r.status === 'Antri' ? r.zona_tenang : ''; if (!z) return ''; if (tenang[z] === undefined) tenang[z] = jamTenang_(z); return tenang[z]; }; ant.ditahan = 0;
      DB.tail('AntrianNotif', 600).forEach(function (r) { if (tahan(r)) ant.ditahan++; else if (r.status === 'Antri') ant.antri++; else if (r.status === 'Terkirim') ant.terkirim++; else if (r.status === 'Gagal') ant.gagal++; });
      var kuota = 0; try { kuota = MailApp.getRemainingDailyQuota(); } catch (e) { }
      var petaHp = petaHp_(), aktif = DB.all('Karyawan').filter(function (k) { return k.status === 'aktif'; }).length;
      return { wa_aktif: settingYa_('NOTIF_WA_AKTIF'), email_aktif: settingYa_('NOTIF_EMAIL_AKTIF'), hp_aktif: settingYa_('NOTIF_HP_AKTIF'), hp_hemat: settingYa_('NOTIF_HP_HEMAT'), hp: { menyala: Object.keys(petaHp).length, karyawan: aktif }, token: { ada: !!token, samar: samarkan_(token) },
        kejadian: Object.keys(m).map(function (e) { return { id: e, label: m[e].label, wa: m[e].wa, email: m[e].email, hp: m[e].hp, subjek: m[e].subjek, pesan: m[e].pesan, singkat: m[e].singkat, mendesak: m[e].mendesak, bawaan: m[e].bawaan }; }),
        kuotaEmail: kuota, antrean: ant, terakhir: DB.tail('AntrianNotif', 15).map(function (r) { return { waktu: r.dibuat, kanal: r.kanal, tujuan: r.kanal === 'HP' ? r.nama_penerima : r.kanal === 'WA' ? String(r.tujuan).slice(0, 5) + '•••' + String(r.tujuan).slice(-3) : r.tujuan, event: r.event, status: r.status, tahan: tahan(r), respon: r.respon }; }),
        tenang: { aktif: settingYa_('NOTIF_TENANG'), mulai: setting_('NOTIF_TENANG_MULAI'), selesai: setting_('NOTIF_TENANG_SELESAI') } };
    } },

    'notif.simpan': { tulis: true, roles: ['SUPERADMIN'], fn: function (ctx, p) {
      var simpanSet = function (k, v) { var r = DB.get('Pengaturan', k); if (r) DB.update('Pengaturan', k, { nilai: v }); else DB.insert('Pengaturan', [{ id: k, nilai: v, keterangan: PENGATURAN_DEFAULT[k][1] }]); };
      if (p.wa_aktif !== undefined) simpanSet('NOTIF_WA_AKTIF', p.wa_aktif ? 'ya' : 'tidak');
      if (p.email_aktif !== undefined) simpanSet('NOTIF_EMAIL_AKTIF', p.email_aktif ? 'ya' : 'tidak');
      if (p.hp_aktif !== undefined) { simpanSet('NOTIF_HP_AKTIF', p.hp_aktif ? 'ya' : 'tidak'); if (p.hp_aktif) siapkanKunciHp_(); }
      if (p.hp_hemat !== undefined) simpanSet('NOTIF_HP_HEMAT', p.hp_hemat ? 'ya' : 'tidak');
      if (p.tenang !== undefined) {
        var tm = String(p.tenang_mulai || setting_('NOTIF_TENANG_MULAI')), ts = String(p.tenang_selesai || setting_('NOTIF_TENANG_SELESAI')), jamSah = /^([01]\d|2[0-3]):[0-5]\d$/, ft = {};
        if (!jamSah.test(tm)) ft.tenang_mulai = 'Isi jamnya, mis. 21:00.'; if (!jamSah.test(ts)) ft.tenang_selesai = 'Isi jamnya, mis. 06:00.';
        var lamaT = Object.keys(ft).length ? 0 : ((jamMenit_(ts) - jamMenit_(tm)) + 1440) % 1440; if (!Object.keys(ft).length && (!lamaT || lamaT > 840)) ft.tenang_selesai = lamaT ? 'Paling lama 14 jam. Periksa, mungkin jam mulai dan selesai tertukar.' : 'Harus berbeda dari jam mulai.';
        if (Object.keys(ft).length) throw galat_('VALIDATION', 'Periksa jam tenang.', ft);
        simpanSet('NOTIF_TENANG', p.tenang ? 'ya' : 'tidak'); simpanSet('NOTIF_TENANG_MULAI', tm); simpanSet('NOTIF_TENANG_SELESAI', ts);
        if (num_(prop_('ANTRIAN_ADA')) > 1) setProp_('ANTRIAN_ADA', '1');                              // yang sedang ditahan dihitung ulang dengan jam yang baru
      }
      if (p.kejadian) {
        var mat = {}, tpl = {}, kini = matriksNotif_();
        (p.kejadian || []).forEach(function (e) {
          if (!NOTIF_EVENTS[e.id]) return; mat[e.id] = { wa: !!e.wa, email: !!e.email, hp: e.hp === undefined || e.hp === null ? kini[e.id].hp !== false : !!e.hp };   // aplikasi lama tidak mengirim hp: pilihan yang ada dipertahankan
          var d = NOTIF_EVENTS[e.id], ps = teks_(e.pesan, 1500), sj = teks_(e.subjek, 150), sk = e.singkat === undefined ? kini[e.id].singkat : teks_(e.singkat, 250);
          if ((ps && ps !== d.pesan) || (sj && sj !== d.subjek) || (d.hp && sk && sk !== d.hp)) tpl[e.id] = { pesan: ps && ps !== d.pesan ? ps : '', subjek: sj && sj !== d.subjek ? sj : '', singkat: d.hp && sk && sk !== d.hp ? sk : '' };
        });
        simpanSet('NOTIF_MATRIKS', JSON.stringify(mat)); simpanSet('NOTIF_TEMPLATE', JSON.stringify(tpl));
      }
      // Rahasia Kelas A: hanya kunci di allowlist, kosong = tidak berubah, __HAPUS__ = hapus
      var tok = String(p.token || '').trim();
      if (tok === '__HAPUS__') delProp_('FONNTE_TOKEN');
      else if (tok) { wajib_(/^[A-Za-z0-9!@#$%^&*()_+\-=.]{10,100}$/.test(tok), 'Format token Fonnte tidak valid.', { token: 'Periksa token.' }); setProp_('FONNTE_TOKEN', tok); }
      audit_(ctx, 'notif.simpan', 'Pengaturan', '', null, { wa_aktif: p.wa_aktif, email_aktif: p.email_aktif, hp_aktif: p.hp_aktif, hp_hemat: p.hp_hemat, jam_tenang: p.tenang === undefined ? undefined : p.tenang ? tm + '-' + ts : 'mati', token: tok ? '[DIUBAH]' : '' });
      return { ok: true };
    } },

    'notif.uji': { tulis: true, lockSendiri: true, roles: ['SUPERADMIN'], fn: function (ctx, p) {
      var kanal = p.kanal === 'EMAIL' ? 'EMAIL' : 'WA', tujuan = String(p.tujuan || '').trim();
      if (kanal === 'WA') { wajib_(hpValid_(tujuan), 'Nomor WA tidak valid (contoh 0812xxxxxxx).', { tujuan: 'Nomor tidak valid.' }); wajib_(prop_('FONNTE_TOKEN'), 'Isi token Fonnte terlebih dahulu.'); }
      else wajib_(emailValid_(tujuan), 'Email tidak valid.', { tujuan: 'Email tidak valid.' });
      var pesan = 'Uji notifikasi Smart Attendance dari ' + setting_('NAMA_PERUSAHAAN') + ' (' + waktu_() + '). Jika pesan ini diterima, pengaturan sudah benar.';
      var r = kanal === 'WA' ? fonnte_('send', { target: hp62_(tujuan), message: pesan, countryCode: '62' }) : kirimEmail_({ tujuan: tujuan, subjek: 'Uji notifikasi Smart Attendance', pesan: pesan });
      kunci_(function () { audit_(ctx, 'notif.uji', '', '', null, { kanal: kanal, ok: r.ok }); });
      if (!r.ok) throw galat_('NOTIF_GAGAL', 'Pengiriman uji gagal: ' + r.respon);
      return { ok: true, pesan: 'Pesan uji terkirim ke ' + tujuan + '.' };
    } },

    'notif.cekWa': { tulis: true, lockSendiri: true, roles: ['SUPERADMIN'], fn: function (ctx) {
      wajib_(prop_('FONNTE_TOKEN'), 'Isi token Fonnte terlebih dahulu.');
      var calon = DB.all('Karyawan').filter(function (k) { return k.status === 'aktif' && hpValid_(k.no_hp) && !k.status_wa && !lewatiNotif_(k); }).slice(0, 50);
      if (!calon.length) calon = DB.all('Karyawan').filter(function (k) { return k.status === 'aktif' && hpValid_(k.no_hp) && !lewatiNotif_(k); }).slice(0, 50);
      if (!calon.length) return { dicek: 0 };
      var r = fonnte_('validate', { target: calon.map(function (k) { return hp62_(k.no_hp); }).join(','), countryCode: '62' });
      if (!r.ok) throw galat_('NOTIF_GAGAL', 'Cek nomor gagal: ' + r.respon);
      var terdaftar = {}; (r.json.registered || []).forEach(function (n) { terdaftar[hp62_(n)] = 1; });
      return kunci_(function () {
        var t = 0; calon.forEach(function (k) { var ok = !!terdaftar[hp62_(k.no_hp)]; if (ok) t++; DB.update('Karyawan', k.id, { status_wa: ok ? 'Terdaftar' : 'Tidak Terdaftar' }); });
        audit_(ctx, 'notif.cekWa', 'Karyawan', '', null, { dicek: calon.length, terdaftar: t });
        return { dicek: calon.length, terdaftar: t };
      });
    } },

    /* ---------- Pengumuman untuk karyawan ---------- */
    'pengumuman.saya': { fn: function (ctx) {
      var k = DB.get('Karyawan', ctx.me.id), v = { nama: k.nama, institusi: setting_('NAMA_PERUSAHAAN'), link: setting_('APP_URL') };
      return { daftar: kabarUntuk_(k).map(function (x) { var b = x.b; return { id: b.id, judul: b.judul, pesan: isiTemplate_(b.pesan, v), tanggal: b.tanggal, oleh: namaRef_('Karyawan', b.dibuat_oleh), penting: num_(b.penting), dibaca: waktuBaca_(x.dibaca), baru: x.baru ? 1 : 0, milik: b.dibuat_oleh === k.id ? 1 : 0 }; }) };
    } },
    /** daftar: [{id, t}], t = saat dibaca menurut jam server di HP (bisa dikirim belakangan bila tadi tidak ada sinyal) */
    'pengumuman.dibaca': { tulis: true, lockSendiri: true, fn: function (ctx, p) {
      var minta = {}; (Array.isArray(p.daftar) ? p.daftar : []).slice(0, 60).forEach(function (x) { if (x && x.id) minta[String(x.id)] = num_(x.t); });
      var n = Object.keys(minta).length ? kunci_(function () {
        var k = DB.get('Karyawan', ctx.me.id), r = DB.get('Baca_Pengumuman', k.id), baca = bacaKabar_(k.id), now = Date.now(), n = 0;
        kabarUntuk_(k).forEach(function (x) {
          var b = x.b; if (minta[b.id] === undefined || x.dibaca || b.dibuat_oleh === k.id) return;
          baca[kunciKabar_(b.id)] = fmt_(new Date(Math.min(now, Math.max(epochDari_(b.tanggal.slice(0, 10), b.tanggal.slice(11, 16), ZONA_DEFAULT), minta[b.id] || now))), ZONA_DEFAULT, 'yyyyMMddHHmm').slice(2); n++;
        });
        if (!n) return 0;
        var kini = {}, bersih = {}; DB.all('BlastWA').sort(function (a, b) { return a.tanggal < b.tanggal ? 1 : -1; }).slice(0, 150).forEach(function (b) { kini[kunciKabar_(b.id)] = 1; });
        Object.keys(baca).forEach(function (x) { if (kini[x]) bersih[x] = baca[x]; });                  // tanda untuk pengumuman yang sangat lama dibuang
        if (r) DB.update('Baca_Pengumuman', k.id, { dibaca: JSON.stringify(bersih) }); else DB.insert('Baca_Pengumuman', [{ id: k.id, id_karyawan: k.id, dibaca: JSON.stringify(bersih) }]);
        return n;
      }) : 0;
      if (n) { var uid = uidCache_(ctx.me); ['pengumuman.saya', 'badge.data', 'beranda.data', 'auth.boot'].forEach(function (a) { CacheX.del(kunciCache_(uid, a, {})); }); }   // cukup simpanan orang ini
      return { ok: true, dicatat: n };
    } },

    /* ---------- Pengumuman untuk HRD ---------- */
    'blast.list': { roles: ['SUPERADMIN', 'HRD'], fn: function (ctx) {
      var lingkup = cakupan_(ctx.me), peta = hpAktif_() ? petaHp_() : {}, kar = DB.all('Karyawan').filter(function (k) { return k.status === 'aktif' && lingkup(k); }), baca = semuaBaca_(), zona = zonaKaryawan_(DB.get('Karyawan', ctx.me.id)), tenang = jamTenang_(zona);
      return { daftar: DB.all('BlastWA').sort(function (a, b) { return a.tanggal < b.tanggal ? 1 : -1; }).slice(0, 50).map(function (b) {
          var o = { id: b.id, judul: b.judul, pesan: b.pesan, sasaran: Object.assign(parseJson_(b.sasaran, {}), { hanya: undefined }), kanal: b.kanal, total: num_(b.total), terkirim: num_(b.terkirim), gagal: num_(b.gagal), ukuran_batch: num_(b.ukuran_batch), jeda: num_(b.jeda_detik), status: b.status, oleh: namaRef_('Karyawan', b.dibuat_oleh), tanggal: b.tanggal, selesai: b.selesai };
          if (b.status === 'Berjalan' && num_(b.mendesak) !== 1) o.ditahan = tenang;
          if (num_(b.di_aplikasi) !== 1) return o;                                                   // dikirim sebelum 1.9.0: tidak pernah tampil di aplikasi
          var orang = pembacaKabar_(b, kar, baca);
          return Object.assign(o, { app: 1, penting: num_(b.penting), orang: orang.length, dibaca: orang.filter(function (x) { return x.w; }).length, ditarik: b.ditarik_pada, diingatkan: b.diingatkan_pada, kelola: kelolaKabar_(ctx.me, b) ? 1 : 0 });
        }),
        kanal: { wa: waAktif_(), email: emailAktif_(), hp: hpAktif_(), app: true }, tenang: { kini: tenang, mulai: settingYa_('NOTIF_TENANG') ? setting_('NOTIF_TENANG_MULAI') : '', selesai: setting_('NOTIF_TENANG_SELESAI') }, tautan: !!setting_('APP_URL'),
        // karyawan contoh membaca di aplikasi dan bisa menerima notifikasi HP, tetapi tidak pernah dikirimi WhatsApp atau email
        penerima: kar.map(function (k) { var c = lewatiNotif_(k); return { layar: peta[k.id] ? 1 : 0, id_departemen: k.id_departemen, id_cabang: k.id_cabang, role: k.role, hp: !c && hpValid_(k.no_hp) ? 1 : 0, email: !c && emailValid_(k.email) ? 1 : 0, optout: num_(k.optout_pengumuman) === 1 ? 1 : 0, wa: k.status_wa, saya: k.id === ctx.me.id ? 1 : 0 }; }) };
    } },
    'blast.buat': { tulis: true, roles: ['SUPERADMIN', 'HRD'], fn: function (ctx, p) {
      var judul = teks_(p.judul, 120), pesan = teks_(p.pesan, 2000), kanal = ['EMAIL', 'HP', 'APP'].indexOf(p.kanal) > -1 ? p.kanal : 'WA', app = kanal === 'APP', f = {};
      if (!judul) f.judul = 'Wajib diisi.'; if (pesan.length < 5) f.pesan = 'Minimal 5 karakter.';
      if (Object.keys(f).length) throw galat_('VALIDATION', 'Periksa isian pengumuman.', f);
      wajib_(app || (kanal === 'HP' ? hpAktif_() : kanal === 'WA' ? waAktif_() : emailAktif_()), 'Kanal ' + { WA: 'WhatsApp', EMAIL: 'email', HP: 'notifikasi HP' }[kanal] + ' belum aktif. Aktifkan di Pengaturan → Notifikasi.');
      var minta = p.sasaran || {}, me = ctx.me, lingkup = cakupan_(me), ukuran = [10, 20, 50].indexOf(num_(p.ukuran_batch)) > -1 ? num_(p.ukuran_batch) : 20, jeda = Math.max(3, Math.min(8, num_(p.jeda_detik, 5)));
      var s = { role: teks_(minta.role, 20), id_departemen: teks_(minta.id_departemen, 60), id_cabang: teks_(minta.id_cabang, 60) }, peta = kanal === 'HP' || minta.belum_hp ? petaHp_() : {};
      var orang = DB.all('Karyawan').filter(function (k) { return k.status === 'aktif' && lingkup(k) && cocokKabar_(s, k) && (!minta.belum_hp || !peta[k.id]); });
      wajib_(orang.some(function (k) { return k.id !== me.id; }), 'Tidak ada karyawan di sasaran ini.');
      var penerima = app ? [] : orang.filter(function (k) {
        return (kanal === 'HP' || !lewatiNotif_(k)) && num_(k.optout_pengumuman) !== 1 && (kanal === 'HP' ? !!peta[k.id] : kanal === 'WA' ? hpValid_(k.no_hp) && k.status_wa !== 'Tidak Terdaftar' : emailValid_(k.email));
      });
      wajib_(app || penerima.length, kanal === 'HP' ? 'Belum ada karyawan di sasaran ini yang menyalakan notifikasi HP.' : 'Tidak ada penerima yang cocok dengan sasaran ini.');
      // cakupan pembuat ikut disimpan, supaya pengumuman HRD satu cabang tidak terbaca cabang lain
      if (minta.belum_hp) { s.belum_hp = 1; s.hanya = orang.map(function (k) { return kunciKabar_(k.id); }); }
      else if (me.role === 'HRD') { if ((me.cakupan_cabang || []).length) s.lingkup = me.cakupan_cabang; }
      else if (me.role !== 'SUPERADMIN' && me.role !== 'OWNER') s.hanya = orang.map(function (k) { return kunciKabar_(k.id); });
      var b = { judul: judul, pesan: pesan, sasaran: JSON.stringify(s), kanal: kanal, total: penerima.length, terkirim: 0, gagal: 0, ukuran_batch: ukuran, jeda_detik: jeda, status: app ? 'Selesai' : 'Berjalan', dibuat_oleh: me.id, tanggal: waktu_(), selesai: app ? waktu_() : '',
        di_aplikasi: 1, penting: p.penting ? 1 : 0, mendesak: p.mendesak ? 1 : 0, diingatkan_pada: '', ditarik_pada: '', ditarik_oleh: '' };
      DB.insert('BlastWA', [b]);
      if (penerima.length) {
        var alamat = setting_('APP_URL').replace(/\/+$/, ''), dasar = { institusi: setting_('NAMA_PERUSAHAAN'), link: setting_('APP_URL'), judul: judul };
        var kaki = kanal !== 'HP' && alamat && pesan.indexOf('{link}') < 0 ? '\n\n' + (b.penting ? 'Mohon konfirmasi di aplikasi: ' : 'Buka di aplikasi: ') + alamat + '/#/kabar?id=' + b.id : '';
        DB.append('AntrianNotif', penerima.map(function (k) {
          return barisAntrian_(kanal, kanal === 'HP' ? k.id : kanal === 'WA' ? hp62_(k.no_hp) : k.email, k.nama, judul, isiTemplate_(pesan, Object.assign({}, dasar, { nama: k.nama })) + kaki, 'PENGUMUMAN', k.id, b.id, b.mendesak ? '' : zonaKaryawan_(k));
        }));
        setProp_('ANTRIAN_ADA', '1');
      }
      audit_(ctx, 'blast.buat', 'BlastWA', b.id, null, { judul: judul, total: penerima.length, kanal: kanal, karyawan: orang.length, penting: b.penting });
      return { id: b.id, total: penerima.length, orang: orang.filter(function (k) { return k.id !== me.id; }).length, ditahan: penerima.length && !b.mendesak ? jamTenang_(zonaKaryawan_(DB.get('Karyawan', me.id))) : '', estimasiMenit: Math.ceil(penerima.length / (kanal === 'HP' ? 100 : ukuran)) };
    } },
    'blast.hentikan': { tulis: true, roles: ['SUPERADMIN', 'HRD'], fn: function (ctx, p) {
      var b = DB.get('BlastWA', p.id); wajib_(b && b.status === 'Berjalan', 'Pengumuman tidak sedang berjalan.');
      DB.update('BlastWA', b.id, { status: 'Dihentikan', selesai: waktu_() });
      audit_(ctx, 'blast.hentikan', 'BlastWA', b.id);
      return { ok: true };
    } },
    'blast.pembaca': { roles: ['SUPERADMIN', 'HRD'], fn: function (ctx, p) {
      var b = DB.get('BlastWA', p.id); wajib_(b && num_(b.di_aplikasi) === 1, 'Pengumuman tidak ditemukan.');
      var peta = hpAktif_() ? petaHp_() : {}, orang = pembacaKabar_(b, DB.all('Karyawan').filter(cakupan_(ctx.me)), semuaBaca_());
      return { id: b.id, judul: b.judul, tanggal: b.tanggal, penting: num_(b.penting), ditarik: b.ditarik_pada, diingatkan: b.diingatkan_pada, kelola: kelolaKabar_(ctx.me, b) ? 1 : 0,
        daftar: orang.map(function (x) { var k = x.k; return { nama: k.nama, nik: k.nik, departemen: namaRef_('Departemen', k.id_departemen), cabang: namaRef_('Cabang', k.id_cabang), waktu: waktuBaca_(x.w), layar: peta[k.id] ? 1 : 0 }; })
          .sort(function (x, y) { return !x.waktu !== !y.waktu ? (x.waktu ? 1 : -1) : x.waktu && x.waktu !== y.waktu ? (x.waktu < y.waktu ? 1 : -1) : x.nama < y.nama ? -1 : 1; }) };
    } },
    /** tidak tampil lagi di aplikasi. Pesan yang sudah sampai di WhatsApp, email, atau layar HP tidak bisa ditarik */
    'blast.tarik': { tulis: true, roles: ['SUPERADMIN', 'HRD'], fn: function (ctx, p) {
      var b = ambilKabar_(ctx, p.id), jalan = b.status === 'Berjalan';
      DB.update('BlastWA', b.id, Object.assign({ ditarik_pada: waktu_(), ditarik_oleh: ctx.me.id }, jalan ? { status: 'Dihentikan', selesai: waktu_() } : {}));
      audit_(ctx, 'blast.tarik', 'BlastWA', b.id, null, { judul: b.judul });
      return { ok: true, dihentikan: jalan };
    } },
    /** sekali sehari per pengumuman: notifikasi HP, dan kanal aslinya untuk yang HP-nya belum menyala */
    'blast.ingatkan': { tulis: true, roles: ['SUPERADMIN', 'HRD'], fn: function (ctx, p) {
      var b = ambilKabar_(ctx, p.id); wajib_(String(b.diingatkan_pada || '').slice(0, 10) !== tanggal_(), 'Hari ini sudah diingatkan. Coba lagi besok.');
      var belum = pembacaKabar_(b, DB.all('Karyawan').filter(cakupan_(ctx.me)), semuaBaca_()).filter(function (x) { return !x.w; }); wajib_(belum.length, 'Semua sudah membaca.');
      var peta = hpAktif_() ? petaHp_() : {}, kanal = b.kanal === 'WA' && waAktif_() ? 'WA' : b.kanal === 'EMAIL' && emailAktif_() ? 'EMAIL' : '', alamat = setting_('APP_URL').replace(/\/+$/, ''), judul = 'Belum dibaca: ' + b.judul, rows = [];
      belum.forEach(function (x) {
        var k = x.k; if (num_(k.optout_pengumuman) === 1) return; var zt = zonaKaryawan_(k);
        if (peta[k.id]) return rows.push(barisAntrian_('HP', k.id, k.nama, judul, num_(b.penting) ? 'Ketuk untuk membuka, lalu konfirmasi bahwa Anda sudah membacanya.' : 'Ketuk untuk membuka pengumuman ini.', 'PENGUMUMAN', b.id, '', zt));
        if (!kanal || lewatiNotif_(k) || (kanal === 'WA' ? !hpValid_(k.no_hp) || k.status_wa === 'Tidak Terdaftar' : !emailValid_(k.email))) return;
        rows.push(barisAntrian_(kanal, kanal === 'WA' ? hp62_(k.no_hp) : k.email, k.nama, judul, 'Halo ' + k.nama + ',\nPengumuman *' + b.judul + '* belum Anda buka di aplikasi.' + (alamat ? '\nBuka di: ' + alamat + '/#/kabar?id=' + b.id : '') + '\n\n' + setting_('NAMA_PERUSAHAAN'), 'PENGUMUMAN', b.id, '', zt));
      });
      wajib_(rows.length, belum.length + ' orang belum membaca, tetapi belum ada yang bisa dikirimi: notifikasi HP mereka belum menyala.');
      DB.append('AntrianNotif', rows); setProp_('ANTRIAN_ADA', '1'); _NQ += rows.length; DB.update('BlastWA', b.id, { diingatkan_pada: waktu_() });
      audit_(ctx, 'blast.ingatkan', 'BlastWA', b.id, null, { judul: b.judul, dikirim: rows.length, belum_baca: belum.length });
      return { ok: true, dikirim: rows.length, tanpa: belum.length - rows.length, ditahan: jamTenang_(zonaKaryawan_(DB.get('Karyawan', ctx.me.id))) };
    } },
    /** siapa yang belum menyalakan notifikasi HP, dalam cakupan yang meminta */
    'notif.belumHp': { roles: ['SUPERADMIN', 'OWNER', 'HRD'], fn: function (ctx) {
      var kar = DB.all('Karyawan').filter(function (k) { return k.status === 'aktif'; }).filter(cakupan_(ctx.me)), peta = petaHp_(), alat = {}; DB.all('Perangkat').forEach(function (d) { if (d.status === 'aktif') alat[d.id_karyawan] = 1; });
      var belum = kar.filter(function (k) { return !peta[k.id]; });
      return { karyawan: kar.length, menyala: kar.length - belum.length, daftar: belum.map(function (k) { return { nama: k.nama, nik: k.nik, departemen: namaRef_('Departemen', k.id_departemen), cabang: namaRef_('Cabang', k.id_cabang), perangkat: alat[k.id] ? 1 : 0 }; }).sort(function (a, b) { return a.departemen === b.departemen ? (a.nama < b.nama ? -1 : 1) : a.departemen < b.departemen ? -1 : 1; }) };
    } }
  };
}

/* ===== backend/13_Migrasi.gs ===== */
/**
 * ============================================================
 *  MIGRASI & SINKRONISASI DATA (gas-migrasi-database)
 *  - Spreadsheet LAMA hanya dibaca (tidak pernah ditulis)
 *  - Pencocokan berdasarkan nama kolom (alias), bukan posisi
 *  - Upsert idempoten per kunci alami + mode Pindai (dry-run)
 *  - Aman diulang untuk delta-sync sebelum cutover
 *  - skemaUpgrade_: menambah kolom baru tanpa menyentuh data
 * ============================================================
 */
var ALIAS_MIGRASI = {
  Karyawan: { nik: ['nik', 'nip', 'no induk', 'nomor induk', 'id karyawan', 'employee id'], nama: ['nama', 'nama lengkap', 'name', 'full name'], email: ['email', 'e mail', 'surel'],
    no_hp: ['no hp', 'hp', 'nomor hp', 'telepon', 'phone', 'whatsapp', 'wa', 'no wa'], jabatan: ['jabatan', 'posisi', 'position', 'title'],
    departemen: ['departemen', 'divisi', 'bagian', 'department', 'unit'], cabang: ['cabang', 'lokasi', 'kantor', 'branch', 'site'], jadwal: ['jadwal', 'shift', 'nama shift'],
    tanggal_masuk: ['tanggal masuk', 'tgl masuk', 'tanggal bergabung', 'join date', 'mulai kerja'], jenis_kelamin: ['jenis kelamin', 'kelamin', 'gender', 'l p', 'sex'],
    status_kerja: ['status kerja', 'status kepegawaian', 'status karyawan', 'jenis kontrak', 'employment status'], akhir_kontrak: ['akhir kontrak', 'tanggal akhir kontrak', 'kontrak berakhir', 'habis kontrak', 'contract end'] },
  Departemen: { nama: ['nama', 'departemen', 'divisi', 'bagian', 'nama departemen'] },
  Cabang: { nama: ['nama', 'cabang', 'nama cabang', 'kantor'], alamat: ['alamat', 'address'], lat: ['lat', 'latitude'], lng: ['lng', 'lon', 'long', 'longitude'], radius: ['radius', 'radius meter'] },
  Jadwal: { nama: ['nama shift', 'nama', 'shift', 'jadwal'], jam_masuk: ['jam masuk', 'masuk', 'start'], jam_pulang: ['jam pulang', 'pulang', 'end', 'selesai'], toleransi: ['toleransi', 'toleransi menit'], hari_kerja: ['hari kerja', 'hari'] },
  Hari_Libur: { tanggal: ['tanggal', 'tgl', 'date'], keterangan: ['keterangan', 'nama', 'libur', 'deskripsi'] },
  Absensi: { nik: ['nik', 'nip', 'id karyawan'], tanggal: ['tanggal', 'tgl', 'date'], jenis: ['jenis', 'tipe', 'type', 'masuk pulang'], jam: ['jam', 'waktu', 'time', 'jam absen'],
    status: ['status', 'keterangan'] }
};
function normKolom_(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); }
function bukaSumber_(idAtauUrl) {
  var m = String(idAtauUrl || '').match(/\/d\/([A-Za-z0-9_-]{20,})/), id = m ? m[1] : String(idAtauUrl || '').trim();
  wajib_(id, 'Masukkan ID atau URL spreadsheet lama.');
  wajib_(id !== prop_('SPREADSHEET_ID'), 'Itu spreadsheet aplikasi baru. Masukkan spreadsheet LAMA.');
  try { return SpreadsheetApp.openById(id); } catch (e) { throw galat_('VALIDATION', 'Spreadsheet tidak dapat dibuka. Pastikan ID benar dan dapat diakses akun pemilik skrip.'); }
}
function bacaSumber_(ss, nama) {
  var sh = ss.getSheetByName(nama); if (!sh) return null;
  var v = sh.getDataRange().getValues(); if (v.length <= 1) return { head: v[0] ? v[0].map(String) : [], rows: [] };
  var h = v[0].map(String);
  return { head: h, rows: v.slice(1).filter(function (r) { return r.join('') !== ''; }).map(function (r) { var o = {}; h.forEach(function (k, i) { if (k) o[k] = keString_(r[i]); }); return o; }) };
}
function tebakPeta_(target, head) {
  var alias = ALIAS_MIGRASI[target] || {}, peta = {};
  Object.keys(alias).forEach(function (f) { var a = alias[f]; head.forEach(function (h) { if (!peta[f] && a.indexOf(normKolom_(h)) > -1) peta[f] = h; }); });
  return peta;
}
function tglNorm_(v) {
  v = String(v || '').trim(); if (/^\d{4}-\d{2}-\d{2}/.test(v)) return v.slice(0, 10);
  var m = v.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})/); return m ? m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2) : '';
}
/** jalankan satu rencana migrasi; dry=true hanya menghitung */
function jalankanMigrasi_(ctx, ss, target, namaSheet, peta, dry) {
  var src = bacaSumber_(ss, namaSheet); wajib_(src, 'Sheet "' + namaSheet + '" tidak ada di spreadsheet lama.');
  peta = peta && Object.keys(peta).length ? peta : tebakPeta_(target, src.head);
  var ambil = function (r, f) { return peta[f] ? r[peta[f]] : ''; }, res = { target: target, baca: src.rows.length, tambah: 0, ubah: 0, lewati: 0, catatan: [], akun: [], peta: peta };
  var byNama = function (t, kol) { var m = {}; DB.all(t).forEach(function (x) { m[String(x[kol]).toLowerCase()] = x; }); return m; };
  if (target === 'Departemen' || target === 'Hari_Libur' || target === 'Cabang' || target === 'Jadwal') {
    var kolNama = target === 'Jadwal' ? 'nama_shift' : target === 'Hari_Libur' ? 'tanggal' : 'nama', ada = byNama(target, kolNama), lihat = {};
    src.rows.forEach(function (r) {
      var kunci = target === 'Hari_Libur' ? tglNorm_(ambil(r, 'tanggal')) : teks_(ambil(r, 'nama'), 80);
      if (!kunci || lihat[kunci.toLowerCase()]) { res.lewati++; return; } lihat[kunci.toLowerCase()] = 1;
      var data;
      if (target === 'Departemen') data = { nama: kunci };
      if (target === 'Hari_Libur') { var kt = teks_(ambil(r, 'keterangan'), 100); data = { tanggal: kunci, keterangan: kt || 'Libur', jenis: /cuti bersama/i.test(kt) ? 'cuti_bersama' : 'libur' }; }
      if (target === 'Cabang') { var la = num_(ambil(r, 'lat'), NaN), ln = num_(ambil(r, 'lng'), NaN); if (!isFinite(la) || !isFinite(ln)) { res.lewati++; res.catatan.push(kunci + ': koordinat kosong'); return; }
        data = { nama: kunci, alamat: teks_(ambil(r, 'alamat'), 200), lat: la, lng: ln, radius_meter: num_(ambil(r, 'radius'), 100) || 100, zona_waktu: ZONA_DEFAULT }; }
      if (target === 'Jadwal') { var jm = jamMenit_(ambil(r, 'jam_masuk')), jp = jamMenit_(ambil(r, 'jam_pulang')); if (jm === null || jp === null) { res.lewati++; res.catatan.push(kunci + ': jam tidak valid'); return; }
        data = { nama_shift: kunci, jam_masuk: menitKeJam_(jm), jam_pulang: menitKeJam_(jp), toleransi_menit: num_(ambil(r, 'toleransi'), 0), hari_kerja: String(ambil(r, 'hari_kerja') || '1,2,3,4,5').replace(/[^\d,]/g, '') || '1,2,3,4,5', warna: '#1F4E8C' }; }
      var lama = ada[kunci.toLowerCase()];
      if (lama) {
        var beda = Object.keys(data).filter(function (f) { return f !== kolNama && data[f] !== '' && String(lama[f]) !== String(data[f]); });
        if (!beda.length) { res.lewati++; return; }
        var patch = {}; beda.forEach(function (f) { patch[f] = data[f]; }); if (!dry) DB.update(target, lama.id, patch); res.ubah++;
      } else { if (!dry) DB.insert(target, [data]); res.tambah++; }
    });
  } else if (target === 'Karyawan') {
    var dep = byNama('Departemen', 'nama'), cab = byNama('Cabang', 'nama'), jad = byNama('Jadwal', 'nama_shift'), lihatN = {};
    src.rows.forEach(function (r, i) {
      var nik = teks_(ambil(r, 'nik'), 30), nama = teks_(ambil(r, 'nama'), 100);
      if (!nik || !nama || lihatN[nik.toLowerCase()]) { res.lewati++; return; } lihatN[nik.toLowerCase()] = 1;
      var dn = teks_(ambil(r, 'departemen'), 80), d = dn ? dep[dn.toLowerCase()] : null;
      if (dn && !d) { if (!dry) d = DB.insert('Departemen', [{ nama: dn }])[0]; else d = { id: '(baru)' }; dep[dn.toLowerCase()] = d; res.catatan.push('Departemen baru: ' + dn); }
      var cn = String(ambil(r, 'cabang') || '').toLowerCase(), jn = String(ambil(r, 'jadwal') || '').toLowerCase();
      if (cn && !cab[cn]) res.catatan.push('Baris ' + (i + 2) + ': cabang "' + ambil(r, 'cabang') + '" belum ada (dikosongkan).');
      var data = { nik: nik, nama: nama, email: teks_(ambil(r, 'email'), 120).toLowerCase(), no_hp: ambil(r, 'no_hp') ? hp08_(ambil(r, 'no_hp')) : '', jabatan: teks_(ambil(r, 'jabatan'), 80),
        id_departemen: d ? d.id : '', id_cabang: cab[cn] ? cab[cn].id : '', id_jadwal: jad[jn] ? jad[jn].id : '', tanggal_masuk: tglNorm_(ambil(r, 'tanggal_masuk')) };
      var kp = dataKepegawaian_({ jenis_kelamin: teks_(ambil(r, 'jenis_kelamin'), 20), status_kerja: teks_(ambil(r, 'status_kerja'), 40), akhir_kontrak: tglNorm_(ambil(r, 'akhir_kontrak')) }, null, {});
      if (kp.jenis_kelamin) data.jenis_kelamin = kp.jenis_kelamin; if (kp.status_kerja) { data.status_kerja = kp.status_kerja; data.akhir_kontrak = kp.akhir_kontrak; }
      var lama = DB.find('Karyawan', function (k) { return String(k.nik).toLowerCase() === nik.toLowerCase(); });
      if (lama) {                                      // kebijakan terarah: peran/status/sandi aplikasi baru tidak ditimpa
        var beda = ['nama', 'email', 'no_hp', 'jabatan', 'id_departemen', 'id_cabang', 'id_jadwal', 'tanggal_masuk', 'jenis_kelamin', 'status_kerja', 'akhir_kontrak'].filter(function (f) { return data[f] && String(lama[f]) !== String(data[f]); });
        if (!beda.length) { res.lewati++; return; }
        var patch = {}; beda.forEach(function (f) { patch[f] = data[f]; }); if (!dry) ubahKaryawan_(lama, patch, ctx.me.id, 'Migrasi data'); res.ubah++;
      } else {
        if (!dry) { var sandi = sandiAcak_(10), salt = uuid_();
          DB.insert('Karyawan', [Object.assign({ role: 'KARYAWAN', status: 'aktif', password_hash: hashPass_(sandi, salt), salt: salt, wajib_ganti_sandi: 1, sesi_ver: 0, token_qr: tokenQrBaru_() }, data)]);
          res.akun.push({ nik: nik, nama: nama, sandi_awal: sandi }); }
        res.tambah++;
      }
    });
  } else if (target === 'Absensi') {
    var nikMap = {}; DB.all('Karyawan').forEach(function (k) { nikMap[String(k.nik).toLowerCase()] = k; });
    var adaKunci = {};
    src.rows.forEach(function (r) {
      var k = nikMap[String(ambil(r, 'nik')).toLowerCase()], tgl = tglNorm_(ambil(r, 'tanggal')), jm = jamMenit_(ambil(r, 'jam'));
      var jenis = /pulang|out|keluar/i.test(String(ambil(r, 'jenis'))) ? 'pulang' : 'masuk';
      if (!k || !tgl || jm === null) { res.lewati++; return; }
      var tab = tabAbsensi_(tgl);
      if (!adaKunci[tab]) { adaKunci[tab] = {}; DB.all(tab).forEach(function (x) { adaKunci[tab][x.id_karyawan + '|' + x.tanggal + '|' + x.jenis] = 1; }); }
      var kunci = k.id + '|' + tgl + '|' + jenis; if (adaKunci[tab][kunci]) { res.lewati++; return; } adaKunci[tab][kunci] = 1;
      var tz = zonaKaryawan_(k), ts = epochDari_(tgl, menitKeJam_(jm), tz), j = jadwalPada_(k, tgl, setLibur_()), st = 'valid', telat = 0;
      if (jenis === 'masuk' && j.ada && j.kerja && ts > j.tMasuk + j.toleransi * 60000) { st = 'terlambat'; telat = Math.ceil((ts - j.tMasuk) / 60000); }
      if (!dry) DB.insert(tab, [{ id_karyawan: k.id, tanggal: tgl, jenis: jenis, waktu_server: tgl + ' ' + menitKeJam_(jm) + ':00', ts: ts, lat: '', lng: '', jarak_ke_kantor: '', id_cabang: k.id_cabang,
        skor_wajah: '', status: st, status_dasar: st, telat_menit: telat, skor_risiko: 0, metode: 'IMPOR', catatan: 'Diimpor dari spreadsheet lama' + (ambil(r, 'status') ? ' (' + teks_(ambil(r, 'status'), 40) + ')' : '') }]);
      res.tambah++;
    });
  } else throw galat_('VALIDATION', 'Target migrasi tidak dikenal.');
  res.catatan = res.catatan.slice(0, 40);
  if (!dry) audit_(ctx, 'migrasi.jalankan', target, '', null, { sumber: ss.getId(), sheet: namaSheet, tambah: res.tambah, ubah: res.ubah, lewati: res.lewati });
  res.dryRun = !!dry;
  return res;
}
/** naik versi tanpa langkah manual: tab/kolom/pengaturan baru dibuat sekali saat SKEMA_VERSI berubah */
function pastikanSkema_() {
  if (prop_('SKEMA_VERSI') === SKEMA_VERSI || !prop_('SPREADSHEET_ID')) return false;
  var l = LockService.getScriptLock(); if (!l.tryLock(20000)) throw galat_('SERVER_BUSY', 'Aplikasi sedang diperbarui. Coba lagi sebentar.');
  try {
    if (PropertiesService.getScriptProperties().getProperty('SKEMA_VERSI') === SKEMA_VERSI) { _PROP = null; return false; }   // sudah dikerjakan permintaan lain
    var ss = ss_(), log = [];
    Object.keys(SKEMA).forEach(function (t) { if (!TAB_PARTISI[t] && !ss.getSheetByName(t)) { buatTab_(ss, t); log.push('tab ' + t); } });
    log = log.concat(skemaUpgrade_(ss));
    CacheService.getScriptCache().remove('vers'); _VERS = null; _DB = {}; _SH = {}; Object.keys(TAB_LOG).forEach(function (t) { CacheService.getScriptCache().remove('head_' + t); });
    Object.keys(PENGATURAN_DEFAULT).forEach(function (k) { if (!DB.get('Pengaturan', k)) DB.insert('Pengaturan', [{ id: k, nilai: PENGATURAN_DEFAULT[k][0], keterangan: PENGATURAN_DEFAULT[k][1] }]); });
    siapkanSaldo_(); siapkanKunciHp_();
    setProp_('SKEMA_VERSI', SKEMA_VERSI); audit_(null, 'sistem.naikVersi', '', '', null, { versi: APP_VERSION, perubahan: log });
    flush_(); console.log('Skema diperbarui: ' + log.join('; '));
    return true;
  } finally { l.releaseLock(); }
}
/** tambahkan kolom skema yang belum ada (idempoten, data tidak tersentuh) */
function skemaUpgrade_(ss) {
  var log = [];
  ss.getSheets().forEach(function (sh) {
    var t = sh.getName(), kol = skemaTab_(t); if (!kol) return;
    var head = sh.getRange(1, 1, 1, Math.max(1, sh.getLastColumn())).getValues()[0].map(String);
    var kurang = kol.filter(function (c) { return head.indexOf(c) === -1; });
    if (!kurang.length) return;
    var mulai = head.filter(String).length + 1;
    if (sh.getMaxColumns() < mulai + kurang.length - 1) sh.insertColumnsAfter(sh.getMaxColumns(), mulai + kurang.length - 1 - sh.getMaxColumns());
    sh.getRange(1, mulai, 1, kurang.length).setValues([kurang]).setFontWeight('bold').setBackground('#0F2A4A').setFontColor('#FFFFFF');
    sh.getRange(2, mulai, Math.max(1, sh.getMaxRows() - 1), kurang.length).setNumberFormat('@');
    log.push(t + ': +' + kurang.join(', '));
  });
  return log;
}
/** Jalankan manual: cetak DDL PostgreSQL untuk rencana migrasi Fase 4 */
function eksporSkemaPostgres() {
  var out = ['-- Smart Attendance ' + APP_VERSION + ': skema PostgreSQL (Absensi_YYYYMM digabung menjadi satu tabel absensi)'];
  Object.keys(SKEMA).forEach(function (t) {
    var kol = SKEMA[t].map(function (c) { var tipe = /^(lat|lng|akurasi_gps|skor_wajah|skor_risiko|jarak_ke_kantor|durasi|total_jam|jatah|terpakai|sisa|radius_meter|toleransi_menit|telat_menit|skor|ts|percobaan|total|terkirim|gagal|ukuran_batch|jeda_detik|ukuran|urutan|urut|nominal|kali|cicilan|dibayar_awal|ts_mulai|ts_selesai|istirahat_menit|toleransi|jarak_selesai)$/.test(c) ? 'numeric' : /(^|_)(at|tanggal|waktu)$|^tanggal_/.test(c) ? 'text' : 'text';
      return '  ' + c + ' ' + (c === 'id' ? 'text primary key' : tipe); });
    out.push('create table if not exists ' + t.toLowerCase() + ' (\n' + kol.join(',\n') + '\n);');
  });
  Logger.log(out.join('\n\n'));
  return out.join('\n\n');
}

function aksiMigrasi_() {
  return {
    'migrasi.pindai': { roles: ['SUPERADMIN'], fn: function (ctx, p) {
      var ss = bukaSumber_(p.sumber);
      return { nama: ss.getName(), sheet: ss.getSheets().map(function (sh) {
        var last = sh.getLastRow(), head = last ? sh.getRange(1, 1, 1, Math.max(1, sh.getLastColumn())).getValues()[0].map(String).filter(String) : [];
        var saran = Object.keys(ALIAS_MIGRASI).map(function (t) { var pt = tebakPeta_(t, head); return { target: t, cocok: Object.keys(pt).length, peta: pt }; })
          .filter(function (x) { return x.cocok > 0; }).sort(function (a, b) { return b.cocok - a.cocok; });
        return { nama: sh.getName(), baris: Math.max(0, last - 1), kolom: head, saran: saran.slice(0, 3) };
      }), target: Object.keys(ALIAS_MIGRASI).map(function (t) { return { id: t, kolom: Object.keys(ALIAS_MIGRASI[t]) }; }) };
    } },
    'migrasi.jalankan': { tulis: true, roles: ['SUPERADMIN'], fn: function (ctx, p) {
      var ss = bukaSumber_(p.sumber);
      return jalankanMigrasi_(ctx, ss, String(p.target || ''), String(p.sheet || ''), p.peta || null, p.dryRun !== false);
    } }
  };
}

/* ===== backend/14_Setup.gs ===== */
/**
 * ============================================================
 *  SETUP, PEMICU, BACKUP & RETENSI
 *  Jalankan setupAppEnvironment() SEKALI dari editor (aman diulang).
 * ============================================================
 */
/* Pastikan ke-22 berkas .gs lain sudah ditempel dan disimpan, SEBELUM membuat apa pun di Drive.
   Setiap berkas diperiksa lewat nama yang ada di bagian akhir isinya, jadi isi yang terpotong juga ketahuan. */
function cekBerkas_() {
  // typeof aman untuk nama yang belum pernah dideklarasikan (tidak melempar ReferenceError)
  var ada = {
    '00_Config': typeof ZONA_DEFAULT !== 'undefined' && typeof KATEGORI_PENGAJUAN !== 'undefined',
    '01_Inti': typeof audit_ === 'function', '02_Keamanan': typeof rotasiSecretSesi === 'function', '03_Akses': typeof aksiAkses_ === 'function',
    '04_Kode': typeof hangatkan_ === 'function', '05_Auth': typeof aksiAuth_ === 'function', '06_Absensi': typeof aksiAbsensi_ === 'function',
    '07_Wajah': typeof aksiWajah_ === 'function', '08_Pengajuan': typeof selesaiHari_ === 'function', '09_Admin': typeof aksiAdmin_ === 'function',
    '10_Laporan': typeof aksiLaporan_ === 'function', '11_ScanQR': typeof aksiScan_ === 'function', '12_Notifikasi': typeof aksiNotifikasi_ === 'function',
    '13_Migrasi': typeof aksiMigrasi_ === 'function', '16_Operasional': typeof isiContohOperasional === 'function', '17_NotifikasiHP': typeof aksiNotifHp_ === 'function', '18_Dokumen': typeof gambarDokContoh_ === 'function', '19_Peringatan': typeof contohPeringatan_ === 'function', '20_Pinjaman': typeof contohPinjaman_ === 'function', '21_Istirahat': typeof contohIstirahat_ === 'function', '22_Lapor': typeof contohLapor_ === 'function'
  };
  var kurang = Object.keys(ada).filter(function (k) { return !ada[k]; }).map(function (k) { return k + '.gs'; });
  if (kurang.length) throw new Error('Berkas belum lengkap: ' + kurang.join(', ') + '. Buka berkas itu di Apps Script, klik area kode, tekan Ctrl+A lalu Ctrl+V dengan isi dari tombol "Salin isi" di panduan, tekan Ctrl+S, lalu jalankan setupAppEnvironment lagi. Belum ada yang dibuat di Drive.');
}

function setupAppEnvironment() {
  cekBerkas_();
  var log = [];
  // 1) Folder Drive & spreadsheet (pakai ulang bila sudah ada, termasuk sisa percobaan setup yang gagal)
  var ss = null, root = null;
  if (prop_('SPREADSHEET_ID')) { try { ss = SpreadsheetApp.openById(prop_('SPREADSHEET_ID')); } catch (e) { ss = null; } }
  if (prop_('FOLDER_ROOT')) { try { root = DriveApp.getFolderById(prop_('FOLDER_ROOT')); } catch (e) { root = null; } }
  if (!root) {
    var lama = DriveApp.getRootFolder().getFoldersByName('📁 Smart Attendance'), calon = lama.hasNext() ? lama.next() : null;
    if (calon && !lama.hasNext()) { root = calon; setProp_('FOLDER_ROOT', root.getId()); log.push('Folder Drive yang sudah ada dipakai ulang.'); }
  }
  if (!root) { root = DriveApp.createFolder('📁 Smart Attendance'); setProp_('FOLDER_ROOT', root.getId()); log.push('Folder Drive dibuat.'); }
  if (!ss) {
    var berkasSs = root.getFilesByName('🗃️ Database · Smart Attendance'), calonSs = berkasSs.hasNext() ? berkasSs.next() : null;
    if (calonSs && !berkasSs.hasNext()) { try { ss = SpreadsheetApp.openById(calonSs.getId()); setProp_('SPREADSHEET_ID', ss.getId()); log.push('Spreadsheet yang sudah ada dipakai ulang: ' + ss.getUrl()); } catch (e) { ss = null; } }
  }
  var pastikanFolder = function (key, nama) { var f = null; if (prop_(key)) { try { f = DriveApp.getFolderById(prop_(key)); } catch (e) { f = null; } } if (!f) { f = subFolder_(root, nama); setProp_(key, f.getId()); } return f; };
  pastikanFolder('FOLDER_BUKTI', 'Bukti_Absensi'); pastikanFolder('FOLDER_REFERENSI', 'Referensi_Wajah'); pastikanFolder('FOLDER_LAMPIRAN', 'Lampiran_Pengajuan'); pastikanFolder('FOLDER_BACKUP', 'Backup');
  if (!ss) {
    ss = SpreadsheetApp.create('🗃️ Database · Smart Attendance');
    DriveApp.getFileById(ss.getId()).moveTo(root);
    setProp_('SPREADSHEET_ID', ss.getId()); log.push('Spreadsheet dibuat: ' + ss.getUrl());
  }
  flushProp_();   // simpan ID folder & spreadsheet sekarang juga: bila langkah berikutnya gagal, setup ulang memakai yang sama
  ss.setSpreadsheetTimeZone(ZONA_DEFAULT);
  _SS = ss; _SH = {};
  // 2) Tab sesuai skema + upgrade kolom
  Object.keys(SKEMA).forEach(function (t) { if (TAB_PARTISI[t]) return; if (!ss.getSheetByName(t)) { buatTab_(ss, t); log.push('Tab ' + t + ' dibuat.'); } });
  [tabAbsensi_(tanggal_()), tabIstirahat_(tanggal_())].forEach(function (t) { if (!ss.getSheetByName(t)) { buatTab_(ss, t); log.push('Tab ' + t + ' dibuat.'); } });
  var awal = ss.getSheetByName('Sheet1') || ss.getSheetByName('Lembar1'); if (awal && ss.getSheets().length > 1) ss.deleteSheet(awal);
  skemaUpgrade_(ss).forEach(function (x) { log.push('Kolom baru → ' + x); });
  setProp_('SKEMA_VERSI', SKEMA_VERSI); CacheService.getScriptCache().remove('vers'); _VERS = null; _DB = {};
  // 3) Rahasia Kelas A (dibangkitkan sekali, tidak ditimpa)
  if (!prop_('SESSION_SECRET')) { setProp_('SESSION_SECRET', acak_(64)); log.push('SESSION_SECRET dibuat.'); }
  if (!prop_('ENC_KEY')) { setProp_('ENC_KEY', acak_(64)); log.push('ENC_KEY (enkripsi biometrik) dibuat.'); }
  if (siapkanKunciHp_()) log.push('Kunci notifikasi HP dibuat.');
  flushProp_();
  // 4) Pengaturan & data awal (hanya bila kosong)
  var akun = null;
  kunci_(function () {
    Object.keys(PENGATURAN_DEFAULT).forEach(function (k) { if (!DB.get('Pengaturan', k)) DB.insert('Pengaturan', [{ id: k, nilai: PENGATURAN_DEFAULT[k][0], keterangan: PENGATURAN_DEFAULT[k][1] }]); });
    if (!DB.all('Cabang').length) DB.insert('Cabang', [{ nama: 'Kantor Pusat', alamat: 'Jl. Medan Merdeka, Jakarta Pusat (ubah sesuai lokasi kantor)', lat: -6.175392, lng: 106.827153, radius_meter: 100, zona_waktu: ZONA_DEFAULT }]);
    if (!DB.all('Departemen').length) DB.insert('Departemen', ['Umum', 'Operasional', 'HRD', 'Keuangan'].map(function (n) { return { nama: n, id_manager: '' }; }));
    if (!DB.all('Jadwal').length) DB.insert('Jadwal', [
      { nama_shift: 'Reguler', jam_masuk: '08:00', jam_pulang: '17:00', toleransi_menit: 10, hari_kerja: '1,2,3,4,5', warna: '#1F4E8C' },
      { nama_shift: 'Shift Pagi', jam_masuk: '07:00', jam_pulang: '15:00', toleransi_menit: 5, hari_kerja: '1,2,3,4,5,6', warna: '#1E9E6A' },
      { nama_shift: 'Shift Malam', jam_masuk: '22:00', jam_pulang: '06:00', toleransi_menit: 5, hari_kerja: '1,2,3,4,5,6,7', warna: '#7C3AED' }]);
    if (!DB.find('Karyawan', function (k) { return k.role === 'SUPERADMIN'; })) {
      var sandi = prop_('DEMO_MODE') === '1' ? 'Demo12345' : sandiAcak_(12), salt = uuid_();
      DB.insert('Karyawan', [{ nik: 'admin', nama: 'Super Admin', email: '', no_hp: '', id_departemen: DB.all('Departemen')[0].id, id_cabang: DB.all('Cabang')[0].id, jabatan: 'Administrator Sistem',
        id_jadwal: DB.all('Jadwal')[0].id, role: 'SUPERADMIN', status: 'aktif', password_hash: hashPass_(sandi, salt), salt: salt, wajib_ganti_sandi: prop_('DEMO_MODE') === '1' ? 0 : 1, sesi_ver: 0,
        tanggal_masuk: tanggal_(), token_qr: tokenQrBaru_(), penanda: '', optout_pengumuman: 0 }]);
      akun = sandi;
    }
  });
  // 5) Pemicu (tidak digandakan)
  if (prop_('DEMO_MODE') !== '1') pasangPemicu_();
  bersihkanCache();
  Logger.log('✅ SETUP SELESAI: Smart Attendance ' + APP_VERSION);
  log.forEach(function (x) { Logger.log('   • ' + x); });
  Logger.log('📄 Spreadsheet : ' + ss.getUrl());
  if (akun) {
    Logger.log('🔐 AKUN SUPER ADMIN (catat sekarang, hanya tampil sekali di log ini):');
    Logger.log('   Email/NIK : admin');
    Logger.log('   Sandi     : ' + akun);
  }
  Logger.log('➡️  Langkah berikut: Deploy → New deployment → Web app (Execute as: Me, Who has access: Anyone), salin URL /exec ke js/config.js frontend.');
  return { spreadsheet: ss.getUrl(), sandiAdmin: akun, log: log };
}
function pasangPemicu_() {
  var ada = {}; ScriptApp.getProjectTriggers().forEach(function (t) { ada[t.getHandlerFunction()] = 1; });
  if (!ada.pemicuMenit) ScriptApp.newTrigger('pemicuMenit').timeBased().everyMinutes(1).create();
  if (!ada.pemicuHarian) ScriptApp.newTrigger('pemicuHarian').timeBased().atHour(1).everyDays(1).inTimezone(ZONA_DEFAULT).create();
}
function statusPemicu_() { try { return ScriptApp.getProjectTriggers().map(function (t) { return t.getHandlerFunction(); }); } catch (e) { return []; } }

/** pemicu tiap 1 menit: antrean notifikasi, pengingat, hangatkan cache */
function pemicuMenit() {
  try { prosesAntrianNotif(); } catch (e) { console.error('antrean: ' + e.message); }
  try { pengingatAbsen_(); } catch (e) { console.error('pengingat absen: ' + e.message); }
  try { if (typeof ingatkanIstirahat_ === 'function') ingatkanIstirahat_(); } catch (e) { console.error('pengingat istirahat: ' + e.message); }
  try { ingatkanPersetujuan_(); } catch (e) { console.error('pengingat persetujuan: ' + e.message); }
  if (prop_('KEEP_WARM', 'on') !== 'off' && setting_('KEEP_WARM') !== 'off') { try { hangatkan_('tick'); } catch (e) { } }
}
/** pemicu harian 01:00: jadwal hari ini, saldo cuti, pengingat kontrak, backup, retensi foto */
function pemicuHarian() {
  try { pastikanSkema_(); kunci_(pekerjaanHarian_); } catch (e) { console.error('harian: ' + e.message); }
  try { buatBackup_(); } catch (e) { console.error('backup: ' + e.message); }
  try { retensiFoto_(); } catch (e) { console.error('retensi: ' + e.message); }
  try { kunci_(function () { audit_(null, 'sistem.harian', '', '', null, { tanggal: tanggal_() }); }); } catch (e) { }
}
function pekerjaanHarian_() {
  var pindah = 0, keluar = 0, hariIni = tanggal_(); DB.all('Karyawan').forEach(function (k) {
    if (k.status !== 'aktif') return;
    if (tglValid_(String(k.tanggal_keluar || '').slice(0, 10)) && String(k.tanggal_keluar).slice(0, 10) < hariIni) { DB.update('Karyawan', k.id, { status: 'nonaktif', sesi_ver: num_(k.sesi_ver, 0) + 1 }); keluar++; return; }   // hari terakhir bekerja sudah lewat
    if (selaraskanJadwal_(k)) pindah++;
  });
  var saldo = siapkanSaldo_(), kontrak = ingatkanKontrak_(), tukar = typeof rapikanTukar_ === 'function' ? rapikanTukar_() : 0, dokumen = typeof ingatkanDokumen_ === 'function' ? ingatkanDokumen_() : 0, surat = typeof ingatkanPeringatan_ === 'function' ? ingatkanPeringatan_() : 0, pinjaman = typeof ingatkanPinjaman_ === 'function' ? ingatkanPinjaman_() : 0, lapor = typeof ingatkanLapor_ === 'function' ? ingatkanLapor_() : 0;     // pemicu memakai kode terbaru: aman walau berkas 08, 18, 19, 20, atau 22 belum ditempel
  if (pindah || keluar || saldo || kontrak || tukar || dokumen || surat || pinjaman || lapor) audit_(null, 'sistem.pekerjaanHarian', '', '', null, { gantiShift: pindah, dinonaktifkan: keluar, saldoCutiDibuat: saldo, pengingatKontrak: kontrak, tukarDibatalkan: tukar, pengingatDokumen: dokumen, pengingatSurat: surat, pengingatPinjaman: pinjaman, pengingatLapor: lapor });
  return { gantiShift: pindah, dinonaktifkan: keluar, saldoCutiDibuat: saldo, pengingatKontrak: kontrak, tukarDibatalkan: tukar, pengingatDokumen: dokumen, pengingatSurat: surat, pengingatPinjaman: pinjaman, pengingatLapor: lapor };
}
function buatBackup_() {
  var folder = DriveApp.getFolderById(prop_('FOLDER_BACKUP')), nama = 'Backup Smart Attendance ' + fmt_(new Date(), ZONA_DEFAULT, 'yyyy-MM-dd HHmm');
  var f = DriveApp.getFileById(prop_('SPREADSHEET_ID')).makeCopy(nama, folder);
  var simpan = settingAngka_('BACKUP_SIMPAN'), semua = [], it = folder.getFiles();
  while (it.hasNext()) { var x = it.next(); semua.push({ f: x, t: x.getDateCreated().getTime() }); }
  semua.sort(function (a, b) { return b.t - a.t; }).slice(simpan).forEach(function (x) { x.f.setTrashed(true); });
  return { nama: nama, id: f.getId(), dihapus: Math.max(0, semua.length - simpan) };
}
function daftarBackup_() {
  try { var it = DriveApp.getFolderById(prop_('FOLDER_BACKUP')).getFiles(), out = []; while (it.hasNext() && out.length < 30) { var f = it.next(); out.push({ nama: f.getName(), waktu: fmt_(f.getDateCreated(), ZONA_DEFAULT, 'yyyy-MM-dd HH:mm'), url: f.getUrl() }); }
    return out.sort(function (a, b) { return a.waktu < b.waktu ? 1 : -1; }); } catch (e) { return []; }
}
/** hapus folder bulan foto bukti yang lebih tua dari RETENSI_FOTO_BULAN */
function retensiFoto_() {
  var bulan = settingAngka_('RETENSI_FOTO_BULAN'), d = new Date(); d.setMonth(d.getMonth() - bulan);
  var batas = fmt_(d, ZONA_DEFAULT, 'yyyyMM'), root = DriveApp.getFolderById(prop_('FOLDER_BUKTI')), n = 0;
  var thIt = root.getFolders();
  while (thIt.hasNext()) {
    var th = thIt.next(); if (!/^\d{4}$/.test(th.getName())) continue;
    var bIt = th.getFolders();
    while (bIt.hasNext()) { var b = bIt.next(); if (/^\d{2}$/.test(b.getName()) && th.getName() + b.getName() < batas) { b.setTrashed(true); n++; } }
  }
  if (n) kunci_(function () { audit_(null, 'sistem.retensiFoto', '', '', null, { folderBulanDihapus: n, batas: batas }); });
  return n;
}

/* ---------- Utilitas editor ---------- */
function resetSandiSuperAdmin() {
  var sandi = sandiAcak_(12);
  kunci_(function () {
    var k = DB.find('Karyawan', function (x) { return x.role === 'SUPERADMIN' && x.nik === 'admin'; }) || DB.find('Karyawan', function (x) { return x.role === 'SUPERADMIN'; });
    if (!k) throw new Error('Akun Super Admin tidak ditemukan. Jalankan setupAppEnvironment().');
    var salt = uuid_(); DB.update('Karyawan', k.id, { password_hash: hashPass_(sandi, salt), salt: salt, wajib_ganti_sandi: 1, status: 'aktif', sesi_ver: num_(k.sesi_ver, 0) + 1 });
    audit_(null, 'sistem.resetSandiSuperAdmin', 'Karyawan', k.id);
    Logger.log('🔐 Sandi baru Super Admin (' + k.nik + '): ' + sandi);
  });
  var c = CacheService.getScriptCache(); c.remove('lk_' + hashPendek_('admin')); c.remove('lg_' + hashPendek_('admin'));
}
function cekKesehatan() {
  var ss = ss_(), info = ss.getSheets().map(function (s) { return s.getName() + ': ' + Math.max(0, s.getLastRow() - 1) + ' baris'; });
  Logger.log('Smart Attendance ' + APP_VERSION + '\n' + info.join('\n') + '\nPemicu: ' + statusPemicu_().join(', ') + '\nKuota email tersisa: ' + MailApp.getRemainingDailyQuota() +
    '\nToken Fonnte: ' + (prop_('FONNTE_TOKEN') ? samarkan_(prop_('FONNTE_TOKEN')) : '(kosong)') + '\nAntrean mulai baris: ' + prop_('ANTRIAN_MULAI', '2'));
}

/* ---------- Data contoh (opsional, untuk uji coba & presentasi) ----------
   isiDataContoh()  : 32 karyawan di 3 kantor, absensi 60 hari terakhir sampai jam sekarang, pengajuan,
                      saldo cuti, lembur, koreksi absen, shift bergilir, kontrak, perangkat, wajah, kecurigaan, scan QR.
   hapusDataContoh(): menghapus SEMUA data contoh tanpa menyentuh data asli.
   Penanda: setiap karyawan contoh membawa penanda CONTOH; departemen/cabang/hari libur yang dibuat
   dicatat di Script Properties (CONTOH_REF). WA/email & cek nomor WA tidak pernah dikirim ke
   karyawan contoh (lihat lewatiNotif_ di 12_Notifikasi). Email memakai domain example.com (cadangan resmi). */
function isiDataContoh() {
  var hasil = [], demo = prop_('DEMO_MODE') === '1', sandiBersama = demo ? 'Demo12345' : sandiAcak_(10);
  var HARI = demo ? 30 : 60, now = Date.now();
  var acak = prngContoh_(20261223), pilih = function (a) { return a[Math.floor(acak() * a.length)]; }, antara = function (a, b) { return a + Math.floor(acak() * (b - a + 1)); };
  kunci_(function () {
    if (DB.find('Karyawan', penandaContoh_)) { hasil.push('Data contoh sudah ada. Jalankan hapusDataContoh() dulu bila ingin membuat ulang.'); return; }
    var ref = { Departemen: [], Cabang: [], Jadwal: [], Hari_Libur: [] }, hariIni = tanggal_();
    // 1) Departemen, cabang, shift (pakai yang sudah ada bila namanya sama)
    var dep = {};
    ['Umum', 'Operasional', 'HRD', 'Keuangan', 'Pemasaran', 'Teknologi Informasi', 'Gudang & Logistik'].forEach(function (n) {
      var d = DB.find('Departemen', function (x) { return x.nama === n; });
      if (!d) { d = DB.insert('Departemen', [{ nama: n, id_manager: '' }])[0]; ref.Departemen.push(d.id); }
      dep[n] = d;
    });
    var pusat = DB.all('Cabang')[0], cab = { pusat: pusat };
    [['bdg', 'Cabang Bandung', 'Jl. Asia Afrika No. 8, Bandung', -6.921831, 107.607048, 120], ['sby', 'Cabang Surabaya', 'Jl. Tunjungan No. 21, Surabaya', -7.262590, 112.738930, 120]].forEach(function (c) {
      var x = DB.find('Cabang', function (y) { return y.nama === c[1]; });
      if (!x) { x = DB.insert('Cabang', [{ nama: c[1], alamat: c[2], lat: c[3], lng: c[4], radius_meter: c[5], zona_waktu: ZONA_DEFAULT }])[0]; ref.Cabang.push(x.id); }
      cab[c[0]] = x;
    });
    var jad = {}, cariShift = function (nama, cadangan) {
      var j = DB.find('Jadwal', function (x) { return x.nama_shift === nama; });
      if (!j) { j = DB.insert('Jadwal', [cadangan])[0]; ref.Jadwal.push(j.id); }
      return j;
    };
    jad.reg = cariShift('Reguler', { nama_shift: 'Reguler', jam_masuk: '08:00', jam_pulang: '17:00', toleransi_menit: 10, hari_kerja: '1,2,3,4,5', warna: '#1F4E8C' });
    jad.pagi = cariShift('Shift Pagi', { nama_shift: 'Shift Pagi', jam_masuk: '07:00', jam_pulang: '15:00', toleransi_menit: 5, hari_kerja: '1,2,3,4,5,6', warna: '#1E9E6A' });
    jad.malam = cariShift('Shift Malam', { nama_shift: 'Shift Malam', jam_masuk: '22:00', jam_pulang: '06:00', toleransi_menit: 5, hari_kerja: '1,2,3,4,5,6,7', warna: '#7C3AED' });
    var th = hariIni.slice(0, 4);
    [[th + '-12-25', 'Hari Raya Natal'], [(+th + 1) + '-01-01', 'Tahun Baru Masehi']].forEach(function (l) {
      if (!DB.find('Hari_Libur', function (x) { return String(x.tanggal).slice(0, 10) === l[0]; })) DB.insert('Hari_Libur', [{ tanggal: l[0], keterangan: l[1], jenis: 'libur' }]);   // libur nasional: tetap ada setelah hapusDataContoh
    });
    if (th === '2026' && !DB.find('Hari_Libur', function (x) { return String(x.tanggal).slice(0, 10) === '2026-12-24'; })) ref.Hari_Libur.push(DB.insert('Hari_Libur', [{ tanggal: '2026-12-24', keterangan: 'Cuti bersama Natal', jenis: 'cuti_bersama' }])[0].id);

    // 2) Karyawan. Kolom: nama, jabatan, departemen, kantor, peran, shift, tahun masuk, kebiasaan, akun coba (mode demo), catatan
    var ORANG = [
      ['Oki Hermawan', 'Direktur Utama', 'Umum', 'pusat', 'OWNER', 'reg', 2012, 'tepat', 'owner'],
      ['Hana Rahmadani', 'HRD Manager', 'HRD', 'pusat', 'HRD', 'reg', 2016, 'tepat', 'hrd', 'scan,mgr'],
      ['Rudi Hartanto', 'Staf HRD', 'HRD', 'pusat', 'KARYAWAN', 'reg', 2020, 'biasa', '', 'scan'],
      ['Mira Susanti', 'Manager Operasional', 'Operasional', 'pusat', 'MANAGER', 'reg', 2015, 'tepat', 'manager', 'mgr'],
      ['Budi Santoso', 'Staf Operasional', 'Operasional', 'pusat', 'KARYAWAN', 'reg', 2019, 'biasa', 'karyawan'],
      ['Siti Rahmawati', 'Staf Operasional', 'Operasional', 'pusat', 'KARYAWAN', 'reg', 2021, 'tepat'],
      ['Andi Pratama', 'Koordinator Operasional', 'Operasional', 'pusat', 'KARYAWAN', 'reg', 2018, 'telat'],
      ['Theresia Manurung', 'Manager Keuangan', 'Keuangan', 'pusat', 'MANAGER', 'reg', 2014, 'tepat', '', 'mgr'],
      ['Dewi Puspitasari', 'Staf Akuntansi', 'Keuangan', 'pusat', 'KARYAWAN', 'reg', 2020, 'tepat'],
      ['Fajar Nugroho', 'Staf Pajak', 'Keuangan', 'pusat', 'KARYAWAN', 'reg', 2022, 'biasa'],
      ['Kevin Wijaya', 'Manager Pemasaran', 'Pemasaran', 'pusat', 'MANAGER', 'reg', 2017, 'biasa', '', 'mgr'],
      ['Putri Anggraini', 'Staf Pemasaran Digital', 'Pemasaran', 'pusat', 'KARYAWAN', 'reg', 2023, 'biasa'],
      ['Yoga Saputra', 'Sales Executive', 'Pemasaran', 'pusat', 'KARYAWAN', 'reg', 2021, 'telat'],
      ['Arif Setiadi', 'Kepala Teknologi Informasi', 'Teknologi Informasi', 'pusat', 'MANAGER', 'reg', 2016, 'tepat', '', 'mgr'],
      ['Nur Aisyah', 'Staf Dukungan TI', 'Teknologi Informasi', 'pusat', 'KARYAWAN', 'reg', 2022, 'tepat'],
      ['Dimas Kurniawan', 'Programmer', 'Teknologi Informasi', 'pusat', 'KARYAWAN', 'reg', 2023, 'biasa'],
      ['Wayan Sudarsana', 'Staf Umum', 'Umum', 'pusat', 'KARYAWAN', 'reg', 2017, 'tepat'],
      ['Lina Marlina', 'Resepsionis', 'Umum', 'pusat', 'KARYAWAN', 'reg', 2024, 'biasa'],
      ['Hendra Saputra', 'Kepala Gudang', 'Gudang & Logistik', 'bdg', 'MANAGER', 'pagi', 2015, 'tepat', '', 'mgr'],
      ['Asep Kurnia', 'Staf Gudang', 'Gudang & Logistik', 'bdg', 'KARYAWAN', 'pagi', 2019, 'biasa'],
      ['Rina Wulandari', 'Admin Gudang', 'Gudang & Logistik', 'bdg', 'KARYAWAN', 'pagi', 2020, 'tepat'],
      ['Dadang Sumarna', 'Petugas Keamanan', 'Umum', 'bdg', 'KARYAWAN', 'malam', 2018, 'biasa'],
      ['Ujang Permana', 'Staf Gudang', 'Gudang & Logistik', 'bdg', 'KARYAWAN', 'pagi', 0, 'biasa', '', 'baru'],
      ['Intan Permata', 'Staf Logistik', 'Gudang & Logistik', 'bdg', 'KARYAWAN', 'pagi', 2022, 'telat'],
      ['Bayu Firmansyah', 'Supervisor Cabang', 'Operasional', 'sby', 'KARYAWAN', 'reg', 2018, 'tepat'],
      ['Maya Sari', 'Staf Operasional', 'Operasional', 'sby', 'KARYAWAN', 'reg', 2021, 'biasa'],
      ['Eko Prasetyo', 'Staf Gudang', 'Gudang & Logistik', 'sby', 'KARYAWAN', 'pagi', 2019, 'biasa'],
      ['Sri Wahyuni', 'Admin Cabang', 'Umum', 'sby', 'KARYAWAN', 'reg', 2020, 'tepat'],
      ['Agus Setiawan', 'Sales Executive', 'Pemasaran', 'sby', 'KARYAWAN', 'reg', 2022, 'biasa'],
      ['Slamet Haryanto', 'Petugas Keamanan', 'Umum', 'sby', 'KARYAWAN', 'malam', 2016, 'tepat'],
      ['Ayu Kartika', 'Staf Keuangan', 'Keuangan', 'sby', 'KARYAWAN', 'reg', 2023, 'biasa'],
      ['Rizky Maulana', 'Staf Gudang', 'Gudang & Logistik', 'sby', 'KARYAWAN', 'pagi', 2021, 'biasa', '', 'keluar']
    ];
    var salt = uuid_(), hash = hashPass_(sandiBersama, salt), nikAda = {}, prefiks = ['0812', '0813', '0821', '0822', '0852', '0857', '0877', '0878', '0896', '0819', '0838', '0881'];
    DB.all('Karyawan', true).forEach(function (k) { nikAda[String(k.nik).toLowerCase()] = 1; });
    // status kepegawaian: selain yang tercantum = karyawan tetap. [status, hari menuju akhir kontrak, perpanjangan ke-]
    var PEREMPUAN = ['Hana', 'Mira', 'Siti', 'Theresia', 'Dewi', 'Putri', 'Nur', 'Lina', 'Rina', 'Intan', 'Maya', 'Sri', 'Ayu'];
    var KONTRAK = { 'Lina Marlina': ['Kontrak (PKWT)', 21, 1], 'Ayu Kartika': ['Kontrak (PKWT)', 38, 2], 'Dimas Kurniawan': ['Kontrak (PKWT)', 190, 2], 'Ujang Permana': ['Kontrak (PKWT)', 352, 0], 'Rizky Maulana': ['Kontrak (PKWT)', -18, 2] };
    var semua = [], tglMasukBaru = tambahHari_(hariIni, -12), tglKeluar = tambahHari_(hariIni, -18);
    ORANG.forEach(function (o, i) {
      var tahun = o[6] || +th, nik = demo && o[8] ? o[8] : String(tahun) + ('000' + (i + 1)).slice(-4);
      while (nikAda[nik.toLowerCase()]) nik = String(+nik + 1000);
      nikAda[nik.toLowerCase()] = 1;
      var tanda = (o[9] || '').split(','), bagian = o[0].toLowerCase().split(' ');
      var row = { nik: nik, nama: o[0], email: bagian[0] + '.' + bagian[bagian.length - 1] + '@example.com', no_hp: pilih(prefiks) + String(antara(1000000, 9999999)) + String(antara(0, 9)),
        id_departemen: dep[o[2]].id, id_cabang: cab[o[3]].id, jabatan: o[1], id_jadwal: jad[o[5]].id, role: o[4], status: tanda.indexOf('keluar') > -1 ? 'nonaktif' : 'aktif',
        password_hash: hash, salt: salt, wajib_ganti_sandi: 0, sesi_ver: 0,
        tanggal_masuk: tanda.indexOf('baru') > -1 ? tglMasukBaru : tahun + '-' + ('0' + antara(1, 12)).slice(-2) + '-' + ('0' + antara(1, 28)).slice(-2),
        id_atasan: '', penanda: ['CONTOH'].concat(tanda.indexOf('scan') > -1 ? ['PETUGAS_SCAN'] : []).join(','), token_qr: tokenQrBaru_(), cakupan_cabang: '', optout_pengumuman: 0, status_wa: '',
        jenis_kelamin: PEREMPUAN.indexOf(o[0].split(' ')[0]) > -1 ? 'P' : 'L', status_kerja: KONTRAK[o[0]] ? KONTRAK[o[0]][0] : 'Tetap', akhir_kontrak: KONTRAK[o[0]] ? tambahHari_(hariIni, KONTRAK[o[0]][1]) : '', perpanjangan_ke: KONTRAK[o[0]] ? KONTRAK[o[0]][2] : 0 };
      DB.insert('Karyawan', [row]);
      semua.push({ k: row, o: o, tanda: tanda, keluar: tanda.indexOf('keluar') > -1 ? tglKeluar : '', coba: !!o[8] });
      if (tanda.indexOf('mgr') > -1 && !dep[o[2]].id_manager) DB.update('Departemen', dep[o[2]].id, { id_manager: row.id });
    });
    var byNama = {}; semua.forEach(function (s) { byNama[s.k.nama] = s; });
    var hrd = byNama['Hana Rahmadani'].k, petugas = byNama['Rudi Hartanto'].k, owner = byNama['Oki Hermawan'].k;

    // shift bergilir tiap minggu (petugas keamanan Bandung) dan satu rencana pindah jadwal
    var awalRotasi = seninDari_(tambahHari_(hariIni, -HARI - 7)), senDepan = tambahHari_(seninDari_(hariIni), 14);
    tetapkanJadwal_(byNama['Dadang Sumarna'].k, { rotasi: [jad.malam.id, jad.pagi.id] }, awalRotasi, hrd.id, 'Bergilir malam dan pagi tiap minggu');
    tetapkanJadwal_(byNama['Intan Permata'].k, { id_jadwal: jad.reg.id }, senDepan, hrd.id, 'Pindah ke jam kantor setelah pelatihan');

    // 3) Perangkat & wajah. Akun coba (owner, hrd, manager, karyawan) sengaja belum punya keduanya:
    //    saat Anda masuk dengan akun itu, HP Anda terdaftar otomatis dan Anda bisa mendaftarkan wajah sendiri.
    var MODEL = ['Android · SM-A155F', 'Android · SM-A356E', 'Android · SM-A057F', 'Android · 2312DRA50G', 'Android · 23106RN0DA', 'Android · CPH2579', 'Android · V2310', 'Android · RMX3890', 'Android · Infinix X6853', 'iPhone · iOS 17', 'iPhone · iOS 18'];
    var dev = {};
    semua.forEach(function (s, i) {
      if (s.coba) return;
      var daftar = tambahHari_(hariIni, -antara(90, 420)), d = { id_karyawan: s.k.id, device_hash: sha256Hex_('contoh|' + s.k.id + '|' + i), model: pilih(MODEL), status: 'aktif', tanggal_daftar: daftar + ' 0' + antara(7, 9) + ':' + antara(10, 59) + ':00', terakhir_dipakai: '', catatan: '' };
      if (i % 9 === 4) { DB.insert('Perangkat', [{ id_karyawan: s.k.id, device_hash: sha256Hex_('contoh-lama|' + s.k.id), model: pilih(MODEL), status: 'diganti', tanggal_daftar: tambahHari_(daftar, -300) + ' 08:12:00', terakhir_dipakai: daftar + ' 07:55:00', catatan: 'Ganti HP' }]); }
      dev[s.k.id] = DB.insert('Perangkat', [d])[0];
      var desk = [], dasar = []; for (var q = 0; q < 128; q++) dasar.push((acak() - 0.5) * 0.3);
      for (var v = 0; v < 3; v++) desk.push(dasar.map(function (x) { return x + (acak() - 0.5) * 0.03; }));
      DB.insert('Biometrik', [{ id: s.k.id, id_karyawan: s.k.id, emb: bungkusEmb_(desk), versi_model: 'face-api-1.7', status: i === 13 ? 'minta_ulang' : 'aktif', tanggal_enroll: tambahHari_(daftar, 0) + ' 08:20:00', status_consent: 'setuju', tanggal_consent: daftar + ' 08:19:00', foto_ref: '' }]);
    });
    // dua karyawan baru ganti HP dan menunggu persetujuan, satu perangkat diblokir
    [['Intan Permata', 'menunggu', ''], ['Agus Setiawan', 'menunggu', ''], ['Yoga Saputra', 'diblokir', 'Perangkat juga dipakai untuk akun karyawan lain']].forEach(function (x, i) {
      var s = byNama[x[0]]; DB.insert('Perangkat', [{ id_karyawan: s.k.id, device_hash: sha256Hex_('contoh-baru|' + s.k.id), model: pilih(MODEL), status: x[1], tanggal_daftar: fmt_(new Date(now - (i * 1440 + antara(30, 300)) * 60000), ZONA_DEFAULT, 'yyyy-MM-dd HH:mm:ss'), terakhir_dipakai: '', catatan: x[2] }]);
    });

    // 4) Pengajuan (riwayat persetujuan lengkap), saldo cuti, rekap lembur
    var libur = setLibur_(), cutiHari = {}, lemburHari = {}, koreksiHari = {}, saldoPakai = {}, audit = [], riwayat = [];
    var managerDari = function (k) { var d = DB.get('Departemen', k.id_departemen); var m = d && d.id_manager && d.id_manager !== k.id ? DB.get('Karyawan', d.id_manager) : null; return m || hrd; };
    var hariKerjaKe = function (k, dari, n, arah) { var t = dari, c = 0, out = []; for (var g = 0; g < 40 && c < n; g++) { if (jadwalPada_(k, t, libur).kerja) { out.push(t); c++; } t = tambahHari_(t, arah || 1); } return out; };
    var ajukan = function (nama, jenis, kategori, mulaiOff, panjang, status, alasan, opsi) {
      opsi = opsi || {}; var s = byNama[nama], k = s.k, tglList = jenis === 'lembur' || jenis === 'koreksi' ? hariKerjaKe(k, tambahHari_(hariIni, mulaiOff), 1, -1) : hariKerjaKe(k, tambahHari_(hariIni, mulaiOff), panjang);
      var mulai = tglList[0], selesai = tglList[tglList.length - 1], durasi = jenis === 'lembur' ? opsi.jam : jenis === 'koreksi' ? 0 : tglList.length;
      var mundur = jenis !== 'cuti' ? 0 : kategori === 'Menikah' ? -antara(20, 30) : /^Duka/.test(kategori) ? -antara(0, 1) : -antara(5, 12);
      var dibuat = tambahHari_(mulai, mundur) + (jenis === 'izin' && kategori === 'Sakit' ? ' 06:4' + antara(0, 9) + ':00' : jenis === 'lembur' ? ' 1' + antara(5, 6) + ':' + antara(10, 59) + ':00' : jenis === 'koreksi' ? ' 1' + antara(8, 9) + ':' + antara(10, 59) + ':00' : ' 0' + antara(8, 9) + ':' + antara(10, 59) + ':00');
      var batasDibuat = fmt_(new Date(now - antara(15, 180) * 60000), ZONA_DEFAULT, 'yyyy-MM-dd HH:mm:ss');
      if (dibuat > batasDibuat) dibuat = batasDibuat;
      var mgr = managerDari(k), perluOwner = perluOwner_({ jenis: jenis, kategori: kategori, durasi: durasi });
      var p = { id_karyawan: k.id, jenis: jenis, kategori: kategori, tanggal_mulai: mulai, tanggal_selesai: selesai, jam_mulai: opsi.jm || '', jam_selesai: opsi.js || '', durasi: durasi, alasan: alasan,
        lampiran: '', status: status === 'tahap2' ? 'menunggu' : status, tahap: status === 'tahap2' ? 2 : 1, id_penyetuju: mgr.id, tanggal_keputusan: '', catatan_penyetuju: opsi.catatan || '', created_at: dibuat, updated_at: dibuat };
      DB.insert('Pengajuan', [p]);
      riwayat.push({ id_pengajuan: p.id, tahap: 0, id_penyetuju: k.id, keputusan: 'diajukan', waktu: dibuat, catatan: jenis === 'lembur' ? 'Karyawan menyatakan bersedia lembur.' : '' });
      var putus = tambahWaktuContoh_(dibuat, antara(40, 300)), batasPutus = fmt_(new Date(now - 5 * 60000), ZONA_DEFAULT, 'yyyy-MM-dd HH:mm:ss');
      if (putus > batasPutus) putus = batasPutus < dibuat ? dibuat : batasPutus;
      if (status === 'disetujui' || status === 'ditolak' || status === 'tahap2') {
        var tahap1 = status === 'ditolak' ? 'ditolak' : 'disetujui';
        riwayat.push({ id_pengajuan: p.id, tahap: 1, id_penyetuju: mgr.id, keputusan: tahap1, waktu: putus, catatan: opsi.catatan || '' });
        audit.push({ waktu: putus, id_pengguna: mgr.id, nama_pengguna: mgr.nama, aksi: 'persetujuan.putus', tabel: 'Pengajuan', id_data: p.id, nilai_lama: JSON.stringify({ status: 'menunggu', tahap: 1 }), nilai_baru: JSON.stringify({ keputusan: tahap1 === 'disetujui' ? 'setujui' : 'tolak', catatan: status === 'ditolak' ? opsi.catatan : '' }) });
        var akhir = putus, penyetujuAkhir = mgr;
        if (status === 'disetujui' && perluOwner) {
          akhir = tambahWaktuContoh_(putus, antara(60, 600)); if (akhir > batasPutus) akhir = putus; penyetujuAkhir = owner;
          riwayat.push({ id_pengajuan: p.id, tahap: 2, id_penyetuju: owner.id, keputusan: 'disetujui', waktu: akhir, catatan: '' });
          audit.push({ waktu: akhir, id_pengguna: owner.id, nama_pengguna: owner.nama, aksi: 'persetujuan.putus', tabel: 'Pengajuan', id_data: p.id, nilai_lama: JSON.stringify({ status: 'menunggu', tahap: 2 }), nilai_baru: JSON.stringify({ keputusan: 'setujui' }) });
        }
        if (status !== 'tahap2') DB.update('Pengajuan', p.id, { id_penyetuju: penyetujuAkhir.id, tanggal_keputusan: akhir, updated_at: akhir });
      }
      if (status === 'disetujui') {
        if (jenis === 'izin' || jenis === 'cuti') tglList.forEach(function (t) { cutiHari[k.id + '|' + t] = 1; });
        if (jenis === 'cuti' && kategori === 'Tahunan') saldoPakai[k.id + '|' + mulai.slice(0, 4)] = (saldoPakai[k.id + '|' + mulai.slice(0, 4)] || 0) + durasi;
        if (jenis === 'lembur') { lemburHari[k.id + '|' + mulai] = opsi.js; DB.insert('Rekap_Lembur', [{ id_karyawan: k.id, tanggal: mulai, jam_mulai: opsi.jm, jam_selesai: opsi.js, total_jam: durasi, id_pengajuan: p.id, jenis_hari: jenisHariLembur_(k, mulai), jam_upah: jamUpah_(durasi, jenisHariLembur_(k, mulai), polaMinggu_(k, mulai)) }]); }
      }
      if (jenis === 'koreksi') koreksiHari[k.id + '|' + mulai] = { sah: status === 'disetujui', jam: opsi.js, alasan: kategori + ' (' + alasan + ')', oleh: mgr.id };
      return p;
    };
    var jauh = -Math.min(HARI - 5, 50);
    // sudah diputuskan
    ajukan('Budi Santoso', 'cuti', 'Tahunan', jauh + 8, 2, 'disetujui', 'Menghadiri pernikahan saudara di Yogyakarta');
    ajukan('Budi Santoso', 'izin', 'Sakit', -9, 1, 'disetujui', 'Demam dan batuk, sudah periksa ke klinik');
    ajukan('Siti Rahmawati', 'cuti', 'Tahunan', -16, 3, 'disetujui', 'Mudik menjenguk orang tua');
    ajukan('Dewi Puspitasari', 'izin', 'Keperluan pribadi', -6, 1, 'disetujui', 'Mengurus perpanjangan SIM dan paspor');
    ajukan('Putri Anggraini', 'cuti', 'Menikah', jauh + 3, 3, 'disetujui', 'Cuti menikah');
    ajukan('Nur Aisyah', 'izin', 'Sakit', -21, 2, 'disetujui', 'Rawat jalan karena tipes, ada surat dokter', { catatan: 'Surat dokter asli sudah diterima HRD.' });
    ajukan('Siti Rahmawati', 'cuti', 'Haid', -5, 1, 'disetujui', 'Hari pertama haid, nyeri dan pusing');
    ajukan('Eko Prasetyo', 'cuti', 'Mendampingi istri melahirkan', -19, 2, 'disetujui', 'Kelahiran anak pertama di RSUD Dr. Soetomo');
    ajukan('Asep Kurnia', 'koreksi', 'Lupa absen', -7, 0, 'disetujui', 'Lupa absen pulang karena mengantar barang', { js: '15:20' });
    ajukan('Asep Kurnia', 'izin', 'Sakit', -12, 1, 'disetujui', 'Demam, istirahat di rumah');      // pekerja harian: upahnya tetap dibayar
    ajukan('Asep Kurnia', 'izin', 'Dinas luar', -4, 1, 'disetujui', 'Mengantar barang ke gudang mitra di Cimahi');
    ajukan('Sri Wahyuni', 'cuti', 'Tahunan', -27, 2, 'disetujui', 'Liburan keluarga');
    ajukan('Kevin Wijaya', 'cuti', 'Tahunan', -12, 4, 'disetujui', 'Liburan akhir tahun bersama keluarga');
    ajukan('Fajar Nugroho', 'cuti', 'Tahunan', -10, 2, 'ditolak', 'Liburan', { catatan: 'Bertepatan dengan tenggat laporan pajak bulanan. Mohon ajukan di minggu berikutnya.' });
    ajukan('Yoga Saputra', 'izin', 'Keperluan pribadi', -15, 1, 'ditolak', 'Ada urusan keluarga', { catatan: 'Mohon lengkapi alasan dan ajukan minimal sehari sebelumnya.' });
    ajukan('Dimas Kurniawan', 'lembur', 'Lembur', -8, 0, 'disetujui', 'Migrasi server dan pengujian aplikasi', { jm: '17:00', js: '20:30', jam: 3.5 });
    ajukan('Rina Wulandari', 'lembur', 'Lembur', -14, 0, 'disetujui', 'Stok opname bulanan gudang', { jm: '15:00', js: '18:00', jam: 3 });
    ajukan('Andi Pratama', 'lembur', 'Lembur', -3, 0, 'disetujui', 'Persiapan pengiriman akhir tahun', { jm: '17:00', js: '21:00', jam: 4 });
    ajukan('Eko Prasetyo', 'lembur', 'Lembur', -6, 0, 'disetujui', 'Bongkar muat kiriman dari pabrik', { jm: '15:00', js: '18:30', jam: 3.5 });
    ajukan('Theresia Manurung', 'lembur', 'Lembur', -2, 0, 'ditolak', 'Penyusunan laporan keuangan', { jm: '17:00', js: '21:00', jam: 4, catatan: 'Dikerjakan dalam jam kerja minggu ini.' });
    // menunggu keputusan
    ajukan('Maya Sari', 'cuti', 'Tahunan', 5, 3, 'menunggu', 'Acara keluarga di Malang');
    ajukan('Lina Marlina', 'izin', 'Sakit', 0, 1, 'menunggu', 'Sakit gigi, jadwal ke dokter gigi pagi ini');
    ajukan('Budi Santoso', 'lembur', 'Lembur', -1, 0, 'menunggu', 'Rekap dokumen pengiriman akhir bulan', { jm: '17:00', js: '19:30', jam: 2.5 });
    ajukan('Bayu Firmansyah', 'cuti', 'Tahunan', 9, 5, 'tahap2', 'Pulang kampung ke Medan, sudah diatur pengganti sementara');
    ajukan('Ujang Permana', 'izin', 'Keperluan pribadi', 2, 1, 'menunggu', 'Mengurus administrasi kependudukan pindah domisili');
    ajukan('Wayan Sudarsana', 'cuti', 'Duka keluarga inti', 1, 2, 'menunggu', 'Ayah mertua meninggal, mengikuti upacara di Bali');
    ajukan('Fajar Nugroho', 'koreksi', 'HP atau aplikasi bermasalah', -1, 0, 'menunggu', 'Baterai HP habis saat pulang, ada saksi rekan satu tim', { js: '17:15' });
    ajukan('Agus Setiawan', 'koreksi', 'Lupa absen', -2, 0, 'menunggu', 'Lupa absen pulang setelah kunjungan ke pelanggan', { js: '17:40' });
    ajukan('Dewi Puspitasari', 'izin', 'Sakit', 1, 2, 'menunggu', 'Operasi gigi bungsu, surat dokter menyusul');
    ajukan('Intan Permata', 'lembur', 'Lembur', -1, 0, 'menunggu', 'Penyusunan rute pengiriman minggu depan', { jm: '15:00', js: '17:30', jam: 2.5 });
    DB.insert('Riwayat_Persetujuan', riwayat);
    semua.forEach(function (s) {
      if (s.tanda.indexOf('baru') > -1) return;                // belum 12 bulan: belum punya hak cuti tahunan
      var tahun = hariIni.slice(0, 4), pakai = (saldoPakai[s.k.id + '|' + tahun] || 0) + antara(0, 6), jatah = settingAngka_('JATAH_CUTI_TAHUNAN');
      DB.insert('Saldo_Cuti', [{ id: s.k.id + '_' + tahun, id_karyawan: s.k.id, tahun: tahun, jatah: jatah, bawaan: 0, terpakai: Math.min(jatah, pakai), sisa: jatah - Math.min(jatah, pakai) }]);
    });

    // 5) Absensi HARI hari terakhir sampai jam sekarang
    var SINYAL = [
      function (ts) { var m = antara(6, 14); return { k: 'selisih_jam', b: 30, l: 'Jam HP berbeda ' + m + ' menit dari server', wk: ts + m * 60000 }; },
      function (ts, c) { var rad = num_(c.radius_meter, 100), j = rad + antara(5, 25), ak = j - rad + antara(6, 15); return { k: 'batas_radius', b: 20, l: 'Di tepi radius (' + j + ' m, akurasi ' + ak + ' m)', jarak: j, akurasi: ak }; },
      function () { return { k: 'akurasi_janggal', b: 25, l: 'Akurasi GPS tidak wajar (0 m)', akurasi: 0 }; },
      function () { return { k: 'wajah_batas', b: 25, l: 'Kecocokan wajah mendekati batas', skor: antara(52, 58) }; },
      function () { var m = antara(4, 9); return { k: 'gps_basi', b: 15, l: 'Data lokasi sudah lama (' + m + ' menit)' }; },
      function () { return { k: 'koordinat_identik', b: 35, l: 'Koordinat persis sama dengan absensi sebelumnya' }; },
      function () { var km = antara(38, 120), mn = antara(6, 15); return { k: 'lompatan_lokasi', b: 40, l: 'Perpindahan ' + km + ' km dalam ' + mn + ' menit' }; }
    ];
    var perTab = {}, kecurigaan = [], kasus = [], scan = [], terakhirPakai = {}, tambahRow = function (tgl, r) { var t = tabAbsensi_(tgl); (perTab[t] = perTab[t] || []).push(r); };
    var CATATAN_TERIMA = ['Sudah dikonfirmasi ke atasan langsung, karyawan memang di kantor.', 'Dicek dengan CCTV pintu masuk, sesuai.', 'Karyawan menjelaskan sinyal GPS lemah di area parkir.', 'Jam HP sudah diminta diatur otomatis.'];
    var CATATAN_TOLAK = ['Tidak terlihat di kantor pada jam tersebut. Sudah dibicarakan dengan karyawan.', 'Lokasi tidak sesuai dan tidak ada keterangan dinas luar.'];
    for (var h = HARI; h >= 0; h--) {
      var tgl = tambahHari_(hariIni, -h);
      semua.forEach(function (s, ix) {
        var k = s.k;
        if (tgl < String(k.tanggal_masuk).slice(0, 10) || (s.keluar && tgl > s.keluar)) return;
        if (s.o[8] === 'karyawan' && h === 0) return;   // akun coba karyawan: absen hari ini dibiarkan kosong agar Anda bisa mencobanya sendiri
        var j = jadwalPada_(k, tgl, libur); if (!j.kerja || cutiHari[k.id + '|' + tgl]) return;
        var sifat = s.o[7], peluangAlpa = sifat === 'telat' ? 0.025 : 0.006;
        var kor = koreksiHari[k.id + '|' + tgl];
        if (acak() < peluangAlpa && !kor) return;
        var c = cab[s.o[3]], peluangTelat = sifat === 'telat' ? 0.22 : sifat === 'biasa' ? 0.06 : 0.015;
        var telat = acak() < peluangTelat, mnt = telat ? j.toleransi + antara(1, sifat === 'telat' ? 42 : 20) : -antara(2, 28) + (acak() < 0.25 ? antara(0, j.toleransi) : 0);
        var tsM = j.tMasuk + mnt * 60000 + antara(0, 59) * 1000;
        if (tsM > now) return;
        var metode = 'WAJAH', idPetugas = '';
        if (s.o[3] === 'pusat' && acak() < 0.025) { metode = acak() < 0.8 ? 'QR' : 'MANUAL'; idPetugas = petugas.id; }
        var titik = function () { var r = acak() * 0.55 * num_(c.radius_meter, 100), a = acak() * 2 * Math.PI; return { lat: +c.lat + (r * Math.cos(a)) / 111320, lng: +c.lng + (r * Math.sin(a)) / (111320 * Math.cos(+c.lat * Math.PI / 180)) }; };
        var buatAbsen = function (jenis, ts, st) {
          var p0 = titik(), akurasi = antara(5, 24), sk = metode === 'WAJAH' ? antara(86, 97) : '', sinyal = [], wk = ts + antara(-4, 4) * 1000, status = st;
          if (metode === 'WAJAH' && jenis === 'masuk' && acak() < 0.045) {
            var a = pilih(SINYAL)(ts, c), b = acak() < 0.7 ? pilih(SINYAL)(ts, c) : null;
            var bentrok = b && (b.k === a.k || (a.akurasi !== undefined && b.akurasi !== undefined));   // dua sinyal yang sama-sama mengubah akurasi tidak digabung
            sinyal = [a].concat(b && !bentrok ? [b] : []);
            sinyal.forEach(function (x) { if (x.wk) wk = x.wk; if (x.akurasi !== undefined) akurasi = x.akurasi; if (x.skor) sk = x.skor; if (x.jarak) { var sudut = acak() * 2 * Math.PI; p0 = { lat: +c.lat + (x.jarak * Math.cos(sudut)) / 111320, lng: +c.lng + (x.jarak * Math.sin(sudut)) / (111320 * Math.cos(+c.lat * Math.PI / 180)) }; } });
          }
          var skor = Math.min(100, sinyal.reduce(function (t, x) { return t + x.b; }, 0)), ditandai = sinyal.length && skor >= settingAngka_('SKOR_TANDAI');
          var r = { id: uuid_(), id_karyawan: k.id, tanggal: tgl, jenis: jenis, waktu_server: fmt_(new Date(ts), ZONA_DEFAULT, 'yyyy-MM-dd HH:mm:ss'), ts: ts, waktu_klien: metode === 'WAJAH' ? fmt_(new Date(wk), ZONA_DEFAULT, 'yyyy-MM-dd HH:mm:ss') : '',
            lat: Math.round(p0.lat * 1e7) / 1e7, lng: Math.round(p0.lng * 1e7) / 1e7, akurasi_gps: akurasi, jarak_ke_kantor: Math.round(haversine_(+c.lat, +c.lng, p0.lat, p0.lng)), id_cabang: c.id,
            skor_wajah: sk, status_liveness: metode === 'WAJAH' ? 'lolos' : '', id_perangkat: metode === 'WAJAH' && dev[k.id] ? dev[k.id].id : '', link_foto: '',
            status: ditandai ? 'ditandai' : status, status_dasar: status, telat_menit: status === 'terlambat' ? Math.ceil((ts - j.tMasuk) / 60000) : 0, skor_risiko: skor,
            sinyal: sinyal.length ? JSON.stringify(sinyal.map(function (x) { return { k: x.k, b: x.b, l: x.l }; })) : '', metode: metode, id_petugas: idPetugas,
            client_id: 'contoh-' + k.id.slice(0, 8) + '-' + tgl + '-' + jenis, catatan: metode === 'QR' ? 'Scan QR petugas' : metode === 'MANUAL' ? 'Centang manual petugas' : '', ditinjau_oleh: '' };
          if (ditandai) kasus.push({ r: r, k: k, sinyal: sinyal, skor: skor, status: status });
          if (idPetugas) scan.push({ token: k.token_qr, jenis: jenis.toUpperCase(), id_karyawan: k.id, nama: k.nama, tanggal: tgl, waktu: r.waktu_server, id_petugas: petugas.id, nama_petugas: petugas.nama,
            perangkat: (metode === 'MANUAL' ? 'MANUAL · ' : '') + 'HP Pos Resepsionis', metode: metode, status: 'SAH', client_id: r.client_id, id_absensi: r.id, lat: r.lat, lng: r.lng, created_at: r.waktu_server });
          if (r.id_perangkat) terakhirPakai[r.id_perangkat] = r.waktu_server;
          tambahRow(tgl, r); return r;
        };
        buatAbsen('masuk', tsM, telat ? 'terlambat' : 'valid');
        var lembur = lemburHari[k.id + '|' + tgl], tsP;
        if (lembur) tsP = epochDari_(tgl, lembur, ZONA_DEFAULT) + antara(2, 15) * 60000;
        else if (acak() < (sifat === 'telat' ? 0.04 : 0.015)) tsP = j.tPulang - antara(20, 75) * 60000;
        else tsP = j.tPulang + antara(0, acak() < 0.2 ? 70 : 25) * 60000;
        tsP += antara(0, 59) * 1000;
        if (kor) {                                             // lupa absen pulang: menunggu persetujuan, atau sudah dikoreksi
          if (kor.sah) { var tk = epochDari_(tgl, kor.jam, ZONA_DEFAULT); tambahRow(tgl, { id: uuid_(), id_karyawan: k.id, tanggal: tgl, jenis: 'pulang', waktu_server: tgl + ' ' + kor.jam + ':00', ts: tk, waktu_klien: '', lat: '', lng: '', akurasi_gps: '', jarak_ke_kantor: '', id_cabang: c.id, skor_wajah: '', status_liveness: '',
            id_perangkat: '', link_foto: '', status: tk < j.tPulang ? 'pulang_cepat' : 'valid', status_dasar: tk < j.tPulang ? 'pulang_cepat' : 'valid', telat_menit: 0, skor_risiko: 0, sinyal: '', metode: 'KOREKSI', id_petugas: kor.oleh, client_id: '', catatan: 'Koreksi: ' + kor.alasan, ditinjau_oleh: kor.oleh }); }
        } else if (tsP <= now) buatAbsen('pulang', tsP, tsP < j.tPulang ? 'pulang_cepat' : 'valid');
      });
    }
    // satu absen tanpa sinyal milik akun coba karyawan pada hari kerja terakhirnya: contoh yang harus ditinjau HRD
    var cobaK = (semua.filter(function (s) { return s.o[8] === 'karyawan'; })[0] || {}).k, luring = null;
    if (cobaK) Object.keys(perTab).forEach(function (t) { perTab[t].forEach(function (r) { if (r.id_karyawan === cobaK.id && r.jenis === 'masuk' && r.metode === 'WAJAH' && !r.sinyal && r.ts < now - 4 * 3600e3 && (!luring || r.ts > luring.ts)) luring = r; }); });
    if (luring) {
      var jamT = function (t) { return fmt_(new Date(t), ZONA_DEFAULT, 'HH:mm'); }, terima = luring.ts + 157 * 60000;
      var sg = { k: 'offline', b: 20, l: 'Absen tanpa sinyal: jam HP ' + jamT(luring.ts) + ', diterima server ' + jamT(terima) + ', terakhir terhubung ' + jamT(luring.ts - 48 * 60000) };
      kasus.push({ r: luring, k: cobaK, sinyal: [sg], skor: 20, status: luring.status });
      luring.status = 'ditandai'; luring.skor_risiko = 20; luring.sinyal = JSON.stringify([sg]); luring.catatan = 'Tanpa sinyal, diterima server ' + jamT(terima);
    }
    // 5 kasus terbaru menunggu tinjauan HRD; yang lebih lama sudah diputuskan (sebagian besar diterima)
    kasus.sort(function (a, b) { return b.r.ts - a.r.ts; }).forEach(function (x, urut) {
      var r = x.r, nasib = urut < 5 ? 'baru' : acak() < 0.8 ? 'diterima' : 'ditolak';
      var tinjau = tambahWaktuContoh_(r.waktu_server, antara(90, 1400)), batasT = fmt_(new Date(now - antara(5, 60) * 60000), ZONA_DEFAULT, 'yyyy-MM-dd HH:mm:ss');
      if (tinjau > batasT) tinjau = batasT < r.waktu_server ? r.waktu_server : batasT;
      if (nasib !== 'baru') { r.status = nasib === 'diterima' ? x.status : 'ditolak'; r.ditinjau_oleh = hrd.id; r.catatan = nasib === 'diterima' ? pilih(CATATAN_TERIMA) : pilih(CATATAN_TOLAK); }
      kecurigaan.push({ id_absensi: r.id, bulan: bulanKey_(r.tanggal), id_karyawan: x.k.id, tanggal: r.tanggal, jenis_sinyal: x.sinyal.map(function (q) { return q.k; }).join(','), detail: x.sinyal.map(function (q) { return q.l; }).join('; '),
        skor: x.skor, tingkat: x.skor >= 70 ? 'tinggi' : x.skor >= 40 ? 'sedang' : 'rendah', status_tindak_lanjut: nasib, ditinjau_oleh: nasib === 'baru' ? '' : hrd.id, catatan_tinjau: nasib === 'baru' ? '' : r.catatan, waktu_tinjau: nasib === 'baru' ? '' : tinjau, created_at: r.waktu_server, updated_at: nasib === 'baru' ? r.waktu_server : tinjau });
      if (nasib !== 'baru') audit.push({ waktu: tinjau, id_pengguna: hrd.id, nama_pengguna: hrd.nama, aksi: 'curiga.tindak', tabel: 'Log_Kecurigaan', id_data: '', nilai_lama: JSON.stringify({ status: 'baru', absensi: 'ditandai' }), nilai_baru: JSON.stringify({ aksi: nasib === 'diterima' ? 'terima' : 'tolak' }) });
    });
    Object.keys(perTab).forEach(function (t) { DB.insert(t, perTab[t]); });
    if (kecurigaan.length) DB.insert('Log_Kecurigaan', kecurigaan);
    Object.keys(terakhirPakai).forEach(function (id) { DB.update('Perangkat', id, { terakhir_dipakai: terakhirPakai[id] }); });
    if (scan.length) { var akhirScan = scan[scan.length - 1], ganda = Object.assign({}, akhirScan, { status: 'DUPLIKAT', client_id: akhirScan.client_id + '-ulang', waktu: tambahWaktuContoh_(akhirScan.waktu, 1) }); DB.append('Scan_Log', scan.concat([ganda])); }
    audit.forEach(function (a) { a.perangkat = 'Data contoh'; });
    if (audit.length) DB.append('Audit_Log', audit.sort(function (a, b) { return a.waktu < b.waktu ? -1 : 1; }));
    setProp_('CONTOH_REF', JSON.stringify(ref));
    var ops = contohOperasional_(now), dokumen = contohDokumen_(now), surat = contohPeringatan_(now), istirahat = contohIstirahat_(now), lapor = contohLapor_(now);

    var jml = Object.keys(perTab).reduce(function (t, x) { return t + perTab[x].length; }, 0);
    hasil.push('Dibuat: ' + semua.length + ' karyawan di 3 kantor, ' + jml + ' rekaman absensi (' + HARI + ' hari terakhir), ' + DB.all('Pengajuan').filter(function (p) { return semua.some(function (s) { return s.k.id === p.id_karyawan; }); }).length + ' pengajuan, ' + kecurigaan.length + ' kasus kecurigaan, ' + scan.length + ' scan QR petugas.');
    hasil.push('Juga: ' + ops); hasil.push('Juga: ' + dokumen); hasil.push('Juga: ' + surat); hasil.push('Juga: ' + istirahat + '.'); hasil.push('Juga: ' + lapor + '.');
    hasil.push('Sandi semua akun contoh: ' + sandiBersama + '  (catat sekarang, hanya tampil sekali di log ini)');
    hasil.push('Akun untuk mencoba tiap peran (masuk dengan NIK atau email):');
    semua.filter(function (s) { return s.coba; }).forEach(function (s) { hasil.push('   ' + LABEL_PERAN[s.k.role] + ': ' + s.k.nik + ' / ' + s.k.email + ' (' + s.k.nama + ')'); });
    hasil.push('Akun coba di atas belum punya HP & wajah terdaftar dan belum absen hari ini: silakan coba daftar wajah dan absen sendiri.');
    hasil.push('Notifikasi WA/email tidak pernah dikirim ke karyawan contoh. Hapus semuanya dengan hapusDataContoh() sebelum dipakai sungguhan.');
  });
  Logger.log('✅ Data contoh:\n' + hasil.join('\n'));
  return hasil;
}

/** Hapus semua data contoh. Data asli (karyawan tanpa penanda CONTOH dan semua catatannya) tidak tersentuh. */
function hapusDataContoh() {
  var l = LockService.getScriptLock(); if (!l.tryLock(30000)) throw new Error('Server sedang sibuk. Coba lagi sebentar lagi.');
  var ringkas = [];
  try {
    var ss = ss_(), baca = function (sh) { var last = sh.getLastRow(), lc = sh.getLastColumn(); if (last < 2 || lc < 1) return null; return { head: sh.getRange(1, 1, 1, lc).getValues()[0].map(String), vals: sh.getRange(2, 1, last - 1, lc).getValues() }; };
    var tulisUlang = function (sh, t, simpan, paksa) {
      var kept = t.vals.filter(simpan), buang = t.vals.length - kept.length; if (!buang && !paksa) return 0;
      sh.getRange(2, 1, t.vals.length, t.head.length).clearContent();
      if (kept.length) sh.getRange(2, 1, kept.length, t.head.length).setValues(kept);
      return buang;
    };
    var shK = ss.getSheetByName('Karyawan'), tk = shK && baca(shK); if (!tk) { Logger.log('Tidak ada data contoh.'); return { dihapus: 0 }; }
    var iId = tk.head.indexOf('id'), iPen = tk.head.indexOf('penanda'), ids = {};
    tk.vals.forEach(function (r) { if (String(r[iPen] || '').indexOf('CONTOH') > -1) ids[String(r[iId])] = 1; });
    var ref = parseJson_(prop_('CONTOH_REF'), {}), refSet = {};
    ['Departemen', 'Cabang', 'Jadwal', 'Hari_Libur'].forEach(function (t) { (ref[t] || []).forEach(function (id) { refSet[t + '|' + id] = 1; }); });
    if (!Object.keys(ids).length && !Object.keys(refSet).length) { Logger.log('Tidak ada data contoh.'); return { dihapus: 0 }; }
    // pengajuan milik karyawan contoh (untuk riwayat persetujuan)
    var idAju = {}; ['Pengajuan', 'Klaim', 'Pinjaman'].forEach(function (t) {
      var shP = ss.getSheetByName(t), tp = shP && baca(shP);
      if (tp) tp.vals.forEach(function (r) { if (ids[String(r[tp.head.indexOf('id_karyawan')])]) idAju[String(r[tp.head.indexOf('id')])] = 1; });
    });
    // referensi yang masih dipakai karyawan asli tidak dihapus
    var dipakai = {}; tk.vals.forEach(function (r) { if (ids[String(r[iId])]) return; ['id_departemen', 'id_cabang', 'id_jadwal'].forEach(function (c) { dipakai[String(r[tk.head.indexOf(c)])] = 1; }); });
    var shR = ss.getSheetByName('Riwayat_Jadwal'), tr = shR && baca(shR);      // jadwal di riwayat karyawan asli juga dianggap dipakai
    if (tr) tr.vals.forEach(function (r) { if (!ids[String(r[tr.head.indexOf('id_karyawan')])]) (String(r[tr.head.indexOf('id_jadwal')]) + ',' + String(r[tr.head.indexOf('rotasi')])).split(',').forEach(function (id) { if (id) dipakai[id] = 1; }); });
    var berkasDok = {};                                            // dokumen yang diunggah memakai akun contoh: berkasnya ikut dibuang
    ss.getSheets().forEach(function (sh) {
      var nama = sh.getName(), t = baca(sh); if (!t) return;
      var col = function (c) { return t.head.indexOf(c); }, n = 0, cK = col('id_karyawan');
      if (nama === 'Dokumen_Karyawan') t.vals.forEach(function (r) { var b = String(r[col('berkas')] || ''); if (b && ids[String(r[cK])]) berkasDok[b] = 1; });
      if (nama === 'Karyawan') n = tulisUlang(sh, t, function (r) { return !ids[String(r[iId])]; });
      else if (nama === 'BlastWA') n = tulisUlang(sh, t, function (r) { return !ids[String(r[col('dibuat_oleh')])]; });     // pengumuman percobaan dari akun contoh jangan sampai dibaca karyawan sungguhan
      else if (nama === 'Lapor_Bulanan') n = tulisUlang(sh, t, function (r) { return String(r[col('penanda')]) !== 'CONTOH'; });
      else if (nama === 'Riwayat_Persetujuan') n = tulisUlang(sh, t, function (r) { return !idAju[String(r[col('id_pengajuan')])]; });
      else if (nama === 'Audit_Log') n = tulisUlang(sh, t, function (r) { return !ids[String(r[col('id_pengguna')])] && String(r[col('perangkat')]) !== 'Data contoh'; });
      else if (['Departemen', 'Cabang', 'Jadwal', 'Hari_Libur'].indexOf(nama) > -1) {
        var ubah = false, cm = col('id_manager');
        if (cm > -1) t.vals.forEach(function (r) { if (ids[String(r[cm])]) { r[cm] = ''; ubah = true; } });   // manager contoh dilepas dari departemen
        n = tulisUlang(sh, t, function (r) { var id = String(r[col('id')]); return !(refSet[nama + '|' + id] && !dipakai[id]); }, ubah);
      }
      else if (cK > -1) n = tulisUlang(sh, t, function (r) { return !ids[String(r[cK])]; });
      if (n) ringkas.push(nama + ': ' + n + ' baris');
    });
    Object.keys(berkasDok).forEach(function (id) { try { DriveApp.getFileById(id).setTrashed(true); } catch (e) { } });
    delProp_('CONTOH_REF'); flushProp_();
  } finally { l.releaseLock(); }
  bersihkanCache();
  Logger.log('🧹 Data contoh dihapus:\n   ' + (ringkas.join('\n   ') || '(tidak ada)') + '\nMuat ulang aplikasi di peramban (Ctrl+Shift+R).');
  return { ringkas: ringkas };
}

function prngContoh_(seed) {
  var s = seed >>> 0;
  return function () { s = (s + 0x6D2B79F5) >>> 0; var t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
/** 'yyyy-MM-dd HH:mm:ss' + menit → teks waktu yang sama formatnya */
function tambahWaktuContoh_(w, menit) { var ts = epochDari_(String(w).slice(0, 10), String(w).slice(11, 16), ZONA_DEFAULT) + menit * 60000; return fmt_(new Date(ts), ZONA_DEFAULT, 'yyyy-MM-dd HH:mm:ss'); }
/* ===== backend/15_Foto_Contoh.gs (bagian gambarnya ada di js/orang-contoh.js) ===== */
/**
 * 15_Foto_Contoh.gs: melengkapi DATA CONTOH dengan foto orang tanpa wajah (faceless). Untuk server 1.1.0 ke atas.
 *
 * Yang dijalankan dari editor Apps Script (pilih nama fungsinya, lalu klik Jalankan):
 *   isiContohLengkap()   : karyawan, absensi 60 hari, pengajuan, dan semua fotonya. Aman diulang.
 *   isiFotoContoh()      : fotonya saja, bila data contoh sudah ada.
 *   hapusContohLengkap() : menghapus semua data contoh dan fotonya. Jalankan sebelum aplikasi dipakai sungguhan.
 *
 * Hanya karyawan berpenanda CONTOH yang diisi. Foto dan data karyawan asli tidak pernah disentuh.
 * Foto berupa gambar SVG kecil (±3 KB) di folder Drive "Foto Contoh", di dalam folder Smart Attendance.
 * Berkas ini berdiri sendiri: tidak ada berkas lain yang perlu diubah, dan tidak perlu deploy ulang.
 */
var RAGAM_CONTOH = ['profil', 'masuk1', 'masuk2', 'pulang1', 'pulang2'];

function isiContohLengkap() {
  var mulai = Date.now();
  siapContoh_();
  var sudah = !!DB.find('Karyawan', penandaContoh_), log = sudah ? ['Data contoh sudah ada, jadi hanya fotonya yang dilengkapi.'] : isiDataContoh();
  var f = isiFotoContoh(mulai);
  Logger.log((f.selesai ? '✅ SELESAI.' : '⏳ BELUM SELESAI: jalankan isiFotoContoh sekali lagi.') + (sudah ? '' : ' Salin sandi di bawah ini sekarang.') + '\n' + log.concat(f.pesan).join('\n') + '\nSetelah selesai, muat ulang aplikasi di peramban (Ctrl+Shift+R).');
  return f;
}

/** Membuat foto yang belum ada, lalu memasangnya ke data contoh. Bila waktu Apps Script hampir habis, cukup jalankan lagi: yang sudah jadi tidak diulang. */
function isiFotoContoh(sejak) {
  siapContoh_();
  var mulai = typeof sejak === 'number' ? sejak : Date.now(), BATAS = 270000, orang = DB.all('Karyawan').filter(penandaContoh_), hasil = { foto: 0, absensi: 0, wajah: 0, lampiran: 0, selesai: false, pesan: [] };
  if (!orang.length) { hasil.pesan.push('Belum ada data contoh. Jalankan isiContohLengkap.'); Logger.log(hasil.pesan[0]); return hasil; }
  var folder = folderContoh_() || DriveApp.getFolderById(prop_('FOLDER_ROOT')).createFolder('Foto Contoh'), ada = {}, it = folder.getFiles();
  while (it.hasNext()) { var f = it.next(); if (!f.isTrashed()) ada[f.getName()] = f.getId(); }
  var simpan = function (nama, svg) { if (!ada[nama]) { ada[nama] = folder.createFile(Utilities.newBlob(svg, 'image/svg+xml', nama)).getId(); hasil.foto++; } return ada[nama]; };
  var sakit = DB.all('Pengajuan').filter(function (p) { return p.kategori === 'Sakit' && p.status === 'disetujui' && !p.lampiran && orang.some(function (k) { return k.id === p.id_karyawan; }); });
  var lanjut = function () { hasil.pesan.push('Belum selesai karena batas waktu Apps Script. Jalankan isiFotoContoh sekali lagi untuk melanjutkan.'); Logger.log('⏳ ' + hasil.pesan[0]); return hasil; };
  for (var i = 0; i < orang.length; i++) for (var r = 0; r < RAGAM_CONTOH.length; r++) {
    if (Date.now() - mulai > BATAS) return lanjut();
    simpan(orang[i].nik + '_' + RAGAM_CONTOH[r] + '.svg', gambarContoh_(orang[i].nama, orang[i].jenis_kelamin, RAGAM_CONTOH[r]));
  }
  var idSurat = {}; sakit.forEach(function (p) { var k = orang.filter(function (x) { return x.id === p.id_karyawan; })[0]; idSurat[p.id] = simpan(k.nik + '_surat_' + String(p.tanggal_mulai).slice(0, 10) + '.svg', suratContoh_(k, p)); });

  var nik = {}; orang.forEach(function (k) { nik[k.id] = k.nik; });
  kunci_(function () {
    DB.all('Biometrik').forEach(function (b) { if (nik[b.id_karyawan] && b.status !== 'dihapus' && !b.foto_ref) { DB.update('Biometrik', b.id, { foto_ref: ada[nik[b.id_karyawan] + '_profil.svg'] }); hasil.wajah++; } });
    sakit.forEach(function (p) { DB.update('Pengajuan', p.id, { lampiran: idSurat[p.id] }); hasil.lampiran++; });
  });
  // absensi: hanya rekaman "wajah" yang memang berfoto (bukan scan QR, centang manual, atau koreksi)
  var tabs = ss_().getSheets().map(function (sh) { return sh.getName(); }).filter(function (n) { return /^Absensi_\d{6}$/.test(n); });
  for (var t = 0; t < tabs.length; t++) {
    if (Date.now() - mulai > BATAS) return lanjut();
    pasangAbsensi_(tabs[t]);
  }
  function pasangAbsensi_(tab) {
    kunci_(function () {
      DB.all(tab).forEach(function (a) {
        if (!nik[a.id_karyawan] || a.metode !== 'WAJAH' || a.link_foto) return;
        DB.update(tab, a.id, { link_foto: ada[nik[a.id_karyawan] + '_' + a.jenis + (1 + (+String(a.tanggal).slice(8, 10)) % 2) + '.svg'] }); hasil.absensi++;
      });
    });
  }
  hasil.selesai = true;
  hasil.pesan.push('Foto contoh: ' + hasil.foto + ' gambar baru, dipasang di ' + hasil.absensi + ' rekaman absensi, ' + hasil.wajah + ' data wajah, dan ' + hasil.lampiran + ' surat sakit.');
  Logger.log('✅ ' + hasil.pesan[0]);
  return hasil;
}

function hapusContohLengkap() {
  siapContoh_();
  hapusDataContoh();
  var f = folderContoh_(); if (f) f.setTrashed(true);
  Logger.log('🧹 Selesai. ' + (f ? 'Folder Foto Contoh dipindahkan ke Sampah Drive (terhapus sendiri setelah 30 hari).' : 'Tidak ada folder Foto Contoh.'));
}

/** Folder "Foto Contoh" yang masih dipakai. Folder yang sudah di Sampah dilewati: fotonya akan ikut terhapus. */
function folderContoh_() {
  var it = DriveApp.getFolderById(prop_('FOLDER_ROOT')).getFoldersByName('Foto Contoh');
  while (it.hasNext()) { var f = it.next(); if (!f.isTrashed()) return f; }
  return null;
}

function siapContoh_() {
  if (typeof penandaContoh_ !== 'function' || typeof hapusDataContoh !== 'function') throw new Error('Server Anda masih versi ' + (typeof APP_VERSION === 'string' ? APP_VERSION : 'lama') + '. Perbarui dulu ke 1.1.0, baru jalankan lagi fungsi ini.');
  if (!prop_('FOLDER_ROOT')) throw new Error('Folder Drive belum ada. Jalankan setupAppEnvironment di 14_Setup.gs lebih dulu.');
}

/** Lampiran izin sakit: jelas bertanda CONTOH, tanpa nama dokter atau klinik sungguhan. */
function suratContoh_(k, p) {
  var aman = function (t) { return String(t || '').replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }, s = '', y;
  var teks = function (x, y0, uk, t, x2) { return '<text x="' + x + '" y="' + y0 + '" font-size="' + uk + '"' + (x2 || '') + '>' + aman(t) + '</text>'; };
  for (y = 300; y < 420; y += 24) s += '<rect x="56" y="' + y + '" width="' + (y === 396 ? 190 : 368) + '" height="7" rx="3.5" fill="#DDE3EB"/>';
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 640" width="720" height="960" font-family="Arial, sans-serif" fill="#1F2D42"><rect width="480" height="640" fill="#FFFFFF"/><rect x="56" y="48" width="44" height="44" rx="10" fill="#DDEEE5"/><path d="M74 58h8v8h8v8h-8v8h-8v-8h-8v-8h8z" fill="#1A875B"/>' +
    teks(114, 68, 18, 'Klinik Contoh', ' font-weight="700"') + teks(114, 88, 12, 'Dokumen ini hanya untuk uji coba aplikasi', ' fill="#5B6676"') + '<rect x="56" y="112" width="368" height="2" fill="#C9D2DE"/>' + teks(240, 156, 19, 'Surat keterangan sakit', ' font-weight="700" text-anchor="middle"') +
    teks(56, 200, 14, 'Nama') + teks(150, 200, 14, ': ' + k.nama) + teks(56, 226, 14, 'NIK') + teks(150, 226, 14, ': ' + k.nik) + teks(56, 252, 14, 'Istirahat') + teks(150, 252, 14, ': ' + String(p.tanggal_mulai).slice(0, 10) + ' s.d. ' + String(p.tanggal_selesai).slice(0, 10)) + s +
    '<path d="M306 512c14 -26 22 -26 18 0s14 8 24 -6s12 18 34 2" fill="none" stroke="#3F6FA8" stroke-width="3" stroke-linecap="round"/><rect x="290" y="534" width="134" height="1.5" fill="#8A95A5"/>' + teks(357, 554, 12, 'Dokter (contoh)', ' text-anchor="middle" fill="#5B6676"') +
    '<text x="240" y="380" font-size="92" font-weight="700" text-anchor="middle" fill="#C94141" fill-opacity=".16" transform="rotate(-28 240 360)">CONTOH</text></svg>';
}

/* ===== backend/16_Operasional.gs ===== */
/**
 * ============================================================
 *  OPERASIONAL — izin per jam, kunjungan klien, klaim biaya,
 *  penggajian & slip gaji (server 1.3.0).
 *  Tiap modul bisa dimatikan di Pengaturan (MODUL_...).
 * ============================================================
 */
function modulAktif_(m) { return settingYa_('MODUL_' + m); }
function wajibModul_(m) { if (!modulAktif_(m)) throw galat_('FORBIDDEN', 'Fitur ini sedang dimatikan oleh perusahaan.'); }
function rp_(n) { n = Math.round(num_(n)); return (n < 0 ? '-' : '') + 'Rp' + String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }

/* ---------- Izin per jam ----------
 * Pengajuan berjenis 'jam': satu tanggal, jam_mulai–jam_selesai di dalam jam kerja. Yang disetujui menggeser batas
 * masuk/pulang hari itu, sehingga jam yang sudah diizinkan tidak dihitung terlambat atau pulang cepat. */
function rentangIzinJam_(k, tgl, jm, js, j) {
  var a = jamMenit_(jm), b = jamMenit_(js); if (a === null || b === null) return null;
  var esok = j && j.ada && j.lintas && a < jamMenit_(j.jam_masuk);                        // bagian shift malam setelah tengah malam
  var t1 = epochDari_(esok ? tambahHari_(tgl, 1) : tgl, menitKeJam_(a), zonaKaryawan_(k));
  return { t1: t1, t2: t1 + ((b - a + 1440) % 1440) * 60000 };
}
function izinJamHari_(k, tgl) { return DB.all('Pengajuan').filter(function (p) { return p.jenis === 'jam' && p.status === 'disetujui' && p.id_karyawan === k.id && p.tanggal_mulai === tgl; }); }
/** batas masuk & pulang (epoch) setelah memperhitungkan izin per jam yang disetujui */
function batasKerja_(k, tgl, j) {
  var o = { masuk: j.tMasuk, pulang: j.tPulang }; if (!j.ada || !j.kerja) return o;
  var r = izinJamHari_(k, tgl).map(function (p) { return rentangIzinJam_(k, tgl, p.jam_mulai, p.jam_selesai, j); }).filter(Boolean).sort(function (a, b) { return a.t1 - b.t1; });
  r.forEach(function (x) { if (x.t1 <= o.masuk + j.toleransi * 60000 && x.t2 > o.masuk) o.masuk = x.t2; });
  r.slice().reverse().forEach(function (x) { if (x.t2 >= o.pulang && x.t1 < o.pulang) o.pulang = x.t1; });
  return o;
}
/** periksa izin per jam; mengembalikan durasi dalam jam */
function periksaIzinJam_(k, tgl, jm, js, hariIni) {
  wajib_(jamMenit_(jm) !== null, 'Isi jam mulai.', { jam_mulai: 'Wajib diisi.' }); wajib_(jamMenit_(js) !== null, 'Isi jam selesai.', { jam_selesai: 'Wajib diisi.' });
  wajib_(tgl >= tambahHari_(hariIni, -7), 'Izin per jam paling lama 7 hari ke belakang. Untuk tanggal ini, hubungi HRD.', { tanggal_mulai: 'Terlalu lama.' });
  var j = jadwalPada_(k, tgl, setLibur_()), maks = settingAngka_('IZIN_JAM_MAKS');
  wajib_(j.kerja, tglIndo_(tgl) + ' bukan hari kerja Anda.', { tanggal_mulai: 'Bukan hari kerja.' });
  var r = rentangIzinJam_(k, tgl, jm, js, j), jam = Math.round((r.t2 - r.t1) / 36000) / 100;
  wajib_(jam > 0, 'Jam selesai harus setelah jam mulai.', { jam_selesai: 'Harus setelah jam mulai.' });
  if (j.ada) {
    wajib_(r.t1 >= j.tMasuk && r.t2 <= j.tPulang, 'Jam izin harus di dalam jam kerja Anda (' + j.jam_masuk + '–' + j.jam_pulang + ').', { jam_mulai: 'Di luar jam kerja.' });
    wajib_(r.t2 - r.t1 < j.tPulang - j.tMasuk, 'Izin ini sepanjang hari kerja. Pakai izin seharian.', { jam_selesai: 'Sepanjang hari kerja.' });
  }
  wajib_(jam <= maks + 0.001, 'Izin per jam paling lama ' + String(maks).replace('.', ',') + ' jam. Lebih dari itu, pakai izin seharian.', { jam_selesai: 'Maksimal ' + String(maks).replace('.', ',') + ' jam.' });
  var bentrok = DB.all('Pengajuan').filter(function (x) {
    if (x.id_karyawan !== k.id || (x.status !== 'menunggu' && x.status !== 'disetujui')) return false;
    if (x.jenis === 'izin' || x.jenis === 'cuti') return x.tanggal_mulai <= tgl && x.tanggal_selesai >= tgl;
    if (x.jenis !== 'jam' || x.tanggal_mulai !== tgl) return false;
    var y = rentangIzinJam_(k, tgl, x.jam_mulai, x.jam_selesai, j); return y && y.t1 < r.t2 && y.t2 > r.t1;
  })[0];
  wajib_(!bentrok, 'Bertumpuk dengan pengajuan ' + (bentrok ? labelJenis_(bentrok.jenis).toLowerCase() + ' ' + periodeTeks_(bentrok) : '') + '.');
  return jam;
}
/** nilai ulang absen yang sudah terekam pada tanggal itu (izin per jam yang disetujui belakangan) */
function nilaiUlangHari_(k, tgl) {
  var tab = tabAbsensi_(tgl), rek = rekamanSatuHari_(k, tgl), n = 0;
  ['masuk', 'pulang'].forEach(function (jenis) {
    var x = rek[jenis]; if (!x) return;
    var v = nilaiAbsen_(k, tgl, jenis, num_(x.ts)); if (v.status === x.status_dasar && v.telat === num_(x.telat_menit)) return;
    var ubah = { status_dasar: v.status, telat_menit: v.telat }; if (x.status !== 'ditandai') ubah.status = v.status;
    DB.update(tab, x.id, ubah); n++;
  });
  return n;
}
/** izin per jam yang disetujui: 'idk|tgl' → 'Izin 13:00–15:00' */
function petaIzinJam_(dari, sampai) {
  var m = {};
  DB.all('Pengajuan').forEach(function (p) {
    if (p.jenis !== 'jam' || p.status !== 'disetujui' || p.tanggal_mulai < dari || p.tanggal_mulai > sampai) return;
    var key = p.id_karyawan + '|' + p.tanggal_mulai; m[key] = (m[key] ? m[key] + ', ' : 'Izin ') + p.jam_mulai + '–' + p.jam_selesai;
  });
  return m;
}
/** jam kerja per tanggal untuk formulir (7 hari lalu sampai 31 hari ke depan): 'yyyy-MM-dd' → [masuk, pulang] */
function jamKerjaForm_(k, hariIni) {
  var libur = setLibur_(), o = {};
  rentangTanggal_(tambahHari_(hariIni, -7), tambahHari_(hariIni, 31)).forEach(function (t) { var j = jadwalPada_(k, t, libur); if (j.ada && j.kerja) o[t] = [j.jam_masuk, j.jam_pulang]; });
  return o;
}

/* ---------- Kunjungan klien ----------
 * Kunjungan hari sebelumnya yang lupa ditutup tidak menghalangi kunjungan baru: statusnya menjadi 'tidak_ditutup'
 * dan karyawan masih bisa menulis hasilnya. */
var KUNJUNGAN_BASI_JAM = 12;
function lewatKunjungan_(v, hariIni) { return v.status === 'berjalan' && v.tanggal < hariIni && Date.now() - num_(v.ts_mulai) > KUNJUNGAN_BASI_JAM * 3600e3; }
function gpsKunjungan_(g) {
  g = g || {}; var lat = num_(g.lat, NaN), lng = num_(g.lng, NaN);
  return isFinite(lat) && isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? { lat: Math.round(lat * 1e7) / 1e7, lng: Math.round(lng * 1e7) / 1e7, akurasi: Math.round(num_(g.akurasi, 9999)) } : null;
}
function ringkasKunjungan_(v, hariIni, k) {
  var o = { id: v.id, tanggal: v.tanggal, klien: v.klien, tujuan: v.tujuan, mulai: String(v.waktu_mulai).slice(11, 16), selesai: String(v.waktu_selesai || '').slice(11, 16), status: lewatKunjungan_(v, hariIni) ? 'tidak_ditutup' : v.status,
    lat: v.lat_mulai === '' ? null : num_(v.lat_mulai), lng: v.lng_mulai === '' ? null : num_(v.lng_mulai), akurasi: num_(v.akurasi_mulai), lat2: v.lat_selesai === '' ? null : num_(v.lat_selesai), lng2: v.lng_selesai === '' ? null : num_(v.lng_selesai),
    menit: v.ts_selesai ? Math.max(0, Math.round((num_(v.ts_selesai) - num_(v.ts_mulai)) / 60000)) : null, hasil: v.hasil || '', catatan: v.catatan || '', foto: v.foto ? 1 : 0, ts: num_(v.ts_mulai) };
  if (o.lat !== null && o.lat2 !== null) o.geser = Math.round(haversine_(o.lat, o.lng, o.lat2, o.lng2));
  if (k) { o.id_karyawan = k.id; o.nama = k.nama; o.nik = k.nik; o.departemen = namaRef_('Departemen', k.id_departemen); }
  return o;
}

/* ---------- Klaim biaya ---------- */
function perluOwnerKlaim_(x) { var a = settingAngka_('OWNER_AMBANG_KLAIM'); return a > 0 && num_(x.nominal) > a; }
function klaimTeks_(x) { return rp_(x.nominal) + ' (' + x.kategori + ', ' + tglIndo_(x.tanggal) + ')'; }
/* kiriman yang sama persis dalam 15 menit = tombol ditekan lagi karena jawaban pertama tidak sampai (sinyal putus), bukan data baru */
function klaimSama_(o) {
  var batas = fmt_(new Date(Date.now() - 9e5), undefined, 'yyyy-MM-dd HH:mm:ss');
  return DB.all('Klaim').filter(function (x) { return x.id_karyawan === o.id_karyawan && x.tanggal === o.tanggal && x.kategori === o.kategori && num_(x.nominal) === o.nominal && x.keterangan === o.keterangan && x.status === 'menunggu' && String(x.created_at) >= batas; })[0];
}
/* klaim lain milik orang yang sama dengan tanggal & nominal yang sama: ditunjukkan ke penyetuju */
function kunciKembar_(x) { return x.id_karyawan + '|' + x.tanggal + '|' + num_(x.nominal); }
function ringkasKlaim_(x, me, lingkup, bantu) {
  var k = DB.get('Karyawan', x.id_karyawan) || {}, kj = x.id_kunjungan ? DB.get('Kunjungan', x.id_kunjungan) : null;
  var riw = (bantu ? bantu.riwayat[x.id] || [] : DB.all('Riwayat_Persetujuan').filter(function (r) { return r.id_pengajuan === x.id; })).slice().sort(function (a, b) { return a.waktu < b.waktu ? -1 : 1; })
    .map(function (r) { return { tahap: num_(r.tahap), oleh: namaRef_('Karyawan', r.id_penyetuju) || '-', keputusan: r.keputusan, waktu: r.waktu, catatan: r.catatan }; });
  return { id: x.id, id_karyawan: x.id_karyawan, nama: k.nama || '-', nik: k.nik || '', departemen: namaRef_('Departemen', k.id_departemen), tanggal: x.tanggal, kategori: x.kategori, nominal: num_(x.nominal), keterangan: x.keterangan,
    bukti: x.bukti ? 1 : 0, kunjungan: kj ? kj.klien : '', status: x.status, tahap: num_(x.tahap, 1), perluOwner: perluOwnerKlaim_(x), catatan: x.catatan_penyetuju || '', dibuat: x.created_at, dibayar: x.dibayar_pada || '', cara: x.cara_bayar || '',
    riwayat: riw, kembar: bantu ? (bantu.kembar[kunciKembar_(x)] || 0) > 1 : false, bisa: me ? bolehPutus_(me, x, lingkup) : false };
}
function bayarKlaim_(id, cara, idSlip, me) {
  DB.update('Klaim', id, { status: 'dibayar', dibayar_pada: waktu_(), cara_bayar: cara, id_slip: idSlip || '' });
  DB.insert('Riwayat_Persetujuan', [{ id_pengajuan: id, tahap: 9, id_penyetuju: me ? me.id : '', keputusan: 'dibayar', waktu: waktu_(), catatan: { gaji: 'Bersama slip gaji', transfer: 'Transfer', tunai: 'Tunai' }[cara] || cara }]);
}

/* ---------- Penggajian ----------
 * Upah lembur    = jam upah × dasar lembur / 173. Dasar lembur = gaji pokok + tunjangan tetap, atau 75% dari seluruh upah
 *                  sebulan bila itu lebih besar (PP 35/2021 Pasal 32, setelan LEMBUR_DASAR_75).
 * Potongan alpa  = hari alpa × (gaji pokok + tunjangan tetap) / hari pembagi (bawaan: hari kerja di jadwal pada periode itu).
 * Upah minimum   = per cabang dan per tahun (kolom upah_minimum). Gaji pokok + tunjangan tetap di bawahnya ditandai 'umk', dan iuran BPJS
 *                  Kesehatan dihitung paling rendah dari angka itu. Gaji pokok di bawah 75% dari gaji pokok + tunjangan tetap ditandai 'pokok75'.
 * Pekerja harian = upah sehari × hari hadir, ditambah hari sakit dan cuti yang disetujui (setelan HARIAN_BAYAR_SAKIT_CUTI). Dasar sebulan untuk lembur, iuran, THR = upah sehari × 21 (5 hari kerja) atau × 25 (6 hari kerja).
 * PPh 21         = tarif efektif bulanan (PP 58/2023, PMK 168/2023); Desember atau bulan terakhir bekerja dihitung setahun.
 * Data gaji berversi: tiap perubahan berlaku mulai periode tertentu, sehingga slip bulan lama tidak ikut berubah.
 * Lembur atau absen yang berubah setelah slip terbit dibayar sebagai "Koreksi <bulan>" pada slip berikutnya (susulan_). */
var BULAN_PANJANG = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
var POLA_PERIODE = /^20\d{2}-(0[1-9]|1[0-2])$/;
function namaPeriode_(p) { return BULAN_PANJANG[+String(p).slice(5, 7) - 1] + ' ' + String(p).slice(0, 4); }
function geserPeriode_(p, n) { return tambahBulan_(p + '-01', n).slice(0, 7); }
function selisihBulan_(a, b) { return (+b.slice(0, 4) - +a.slice(0, 4)) * 12 + (+b.slice(5, 7) - +a.slice(5, 7)); }
function periodeGaji_(p) {
  p = String(p || ''); wajib_(POLA_PERIODE.test(p), 'Periode penggajian tidak valid.');
  var t = Math.round(settingAngka_('GAJI_TUTUP_BUKU')), awal = p + '-01';
  if (t < 1 || t > 27) return { id: p, dari: awal, sampai: tambahHari_(tambahBulan_(awal, 1), -1) };
  var akhir = p + '-' + ('0' + t).slice(-2); return { id: p, dari: tambahHari_(tambahBulan_(akhir, -1), 1), sampai: akhir };
}
/** periode gaji yang memuat sebuah tanggal */
function periodeMemuat_(tgl) { var p = tgl.slice(0, 7), t = Math.round(settingAngka_('GAJI_TUTUP_BUKU')); return t >= 1 && t <= 27 && +tgl.slice(8, 10) > t ? geserPeriode_(p, 1) : p; }
/** [{n:'Tunjangan jabatan', j:500000}] yang bersih. Cicilan membawa x (berapa kali) dan m (periode mulai). */
function daftarNominal_(v, maks) {
  if (typeof v === 'string') v = parseJson_(v, []);
  return (Array.isArray(v) ? v : []).map(function (x) {
    var o = { n: teks_(x && x.n, 60), j: Math.round(num_(x && x.j)) }, kali = Math.round(num_(x && x.x));
    if (kali > 0 && kali <= 240 && POLA_PERIODE.test(String(x.m || ''))) { o.x = kali; o.m = String(x.m); } return o;
  }).filter(function (x) { return x.n && x.j > 0 && x.j <= 1e10; }).slice(0, maks || 12);
}
/** cicilan ke berapa pada periode ini; 0 = tidak dipotong (belum mulai atau sudah lunas), -1 = potongan biasa tanpa batas */
function cicilanKe_(x, periode) { if (!x.x) return -1; var ke = selisihBulan_(x.m, periode) + 1; return ke >= 1 && ke <= x.x ? ke : 0; }
var K_MANUAL = ['thr', 'thr_bayar', 'kompensasi', 'kompensasi_bayar'];      // tambahan yang dibuat aplikasi; kompensasi membawa m dan s (masa kontrak yang dibayar)
function daftarManual_(v) {
  return (Array.isArray(v) ? v : []).map(function (x) { var o = { n: teks_(x && x.n, 60), j: Math.round(num_(x && x.j)), t: x && x.t === '-' ? '-' : '+' }; if (x && K_MANUAL.indexOf(x.k) > -1) o.k = x.k; if (/^kompensasi/.test(o.k || '') && tglValid_(x.m) && tglValid_(x.s)) { o.m = x.m; o.s = x.s; } return o; })
    .filter(function (x) { return x.n && x.j > 0 && x.j <= 1e10; }).slice(0, 30);
}
function jumlahDaftar_(a) { return a.reduce(function (n, x) { return n + num_(x.j); }, 0); }

/* ---- Data gaji berversi: baris pertama berlaku sejak awal (berlaku kosong), berikutnya berlaku mulai periode YYYY-MM ---- */
function versiGaji_(id) { return DB.all('Komponen_Gaji').filter(function (r) { return r.id_karyawan === id; }).sort(function (a, b) { return String(a.berlaku || '') < String(b.berlaku || '') ? -1 : 1; }); }
function komponenGaji_(k, periode) {
  var v = versiGaji_(k.id); if (!v.length) return null;
  var r = v[0], akhir = v[v.length - 1], berikut = null; v.forEach(function (x) { var b = String(x.berlaku || ''); if (!periode || b <= periode) r = x; else if (!berikut) berikut = b; });
  return { jenis: r.jenis === 'harian' ? 'harian' : 'bulanan', gaji_pokok: Math.round(num_(r.gaji_pokok)), tetap: daftarNominal_(r.tunjangan_tetap), harian: daftarNominal_(r.tunjangan_harian), potongan: daftarNominal_(r.potongan_tetap), bpjs: r.bpjs !== 'tidak', ptkp: PTKP_STATUS.indexOf(r.ptkp) > -1 ? r.ptkp : '',
    bank: akhir.bank || '', no_rekening: akhir.no_rekening || '', nama_rekening: akhir.nama_rekening || '', pajak_awal: parseJson_(akhir.pajak_awal, null), berlaku: String(r.berlaku || ''), berikut: berikut || '', diubah: r.updated_at || '' };
}
var KOL_UPAH = ['jenis', 'gaji_pokok', 'tunjangan_tetap', 'tunjangan_harian', 'potongan_tetap'];
/** simpan data gaji. Upah yang berubah menjadi versi baru mulai periode `berlaku` (koreksi = perbaiki versi yang ada); selain upah berlaku untuk versi itu dan sesudahnya. */
function simpanKomponen_(k, isi, berlaku, koreksi) {
  var v = versiGaji_(k.id), kini;
  if (!v.length) { DB.insert('Komponen_Gaji', [Object.assign({ id: k.id, id_karyawan: k.id, berlaku: '', jenis: 'bulanan', tunjangan_tetap: '[]', tunjangan_harian: '[]', potongan_tetap: '[]', bpjs: 'ya', ptkp: '', bank: '', no_rekening: '', nama_rekening: '', pajak_awal: '' }, isi)]); return; }
  v.forEach(function (x) { if (!kini || String(x.berlaku || '') <= berlaku) kini = x; });
  var beda = KOL_UPAH.some(function (c) { return isi[c] !== undefined && String(isi[c]) !== String(kini[c] || (c === 'jenis' ? 'bulanan' : '')); }), upah = {}, lain = {}, orang = {};
  Object.keys(isi).forEach(function (c) { (KOL_UPAH.indexOf(c) > -1 ? upah : c === 'bpjs' || c === 'ptkp' ? lain : orang)[c] = isi[c]; });
  if (beda && !koreksi && String(kini.berlaku || '') < berlaku) {
    var baru = { id: k.id + '_' + berlaku, id_karyawan: k.id, berlaku: berlaku }; KOL_UPAH.concat(['bpjs', 'ptkp', 'bank', 'no_rekening', 'nama_rekening', 'pajak_awal']).forEach(function (c) { baru[c] = kini[c]; });
    DB.insert('Komponen_Gaji', [Object.assign(baru, isi)]);
  } else if (beda) DB.update('Komponen_Gaji', kini.id, upah);
  versiGaji_(k.id).forEach(function (x) { DB.update('Komponen_Gaji', x.id, Object.assign({}, orang, String(x.berlaku || '') >= String(kini.berlaku || '') ? lain : {})); });
}

/* ---- Upah minimum & susunan upah ---- */
function upahMinimum_(c) { var o = {}, v = parseJson_((c || {}).upah_minimum, null); if (v && typeof v === 'object') Object.keys(v).forEach(function (th) { if (/^20\d{2}$/.test(th) && num_(v[th]) > 0) o[th] = Math.round(num_(v[th])); }); return o; }
/** upah minimum yang berlaku pada tahun itu: tahun yang sama, atau tahun terdekat sebelumnya (th memberi tahu tahun berapa) */
function umkKaryawan_(k, tahun) { var v = upahMinimum_(cabangKaryawan_(k)), th = Object.keys(v).filter(function (x) { return +x <= +tahun; }).sort().pop(); return th ? { j: v[th], th: +th } : null; }
/** upah pokok setara sebulan: bulanan apa adanya; harian × 21 (5 hari kerja) atau × 25 (6 hari kerja), PP 36/2021 Pasal 17 */
function pokokSebulan_(k, kg, tgl) { return kg.jenis === 'harian' ? kg.gaji_pokok * (polaMinggu_(k, tgl) === 6 ? 25 : 21) : kg.gaji_pokok; }
/** tanda pada data gajinya sendiri, bukan pada slip: di bawah upah minimum, atau gaji pokok kurang dari 75% */
function tandaUpah_(k, kg, per) {
  var a = [], pokok = pokokSebulan_(k, kg, per.sampai), dasar = pokok + jumlahDaftar_(kg.tetap), um = umkKaryawan_(k, per.id.slice(0, 4)); if (!kg.gaji_pokok || k.status_kerja === 'Magang') return a;
  if (um && dasar < um.j) a.push('umk'); if (pokok < dasar * 0.75) a.push('pokok75'); return a;
}

/* ---- PPh 21 pegawai ----
 * Tarif efektif rata-rata (TER) bulanan, Lampiran PP 58/2023: 'batas atas bruto (ribu):tarif (per sepuluh ribu)'. */
var PTKP_STATUS = ['TK/0', 'TK/1', 'TK/2', 'TK/3', 'K/0', 'K/1', 'K/2', 'K/3'];
var TER_BULANAN = {
  A: '5400:0,5650:25,5950:50,6300:75,6750:100,7500:125,8550:150,9650:175,10050:200,10350:225,10700:250,11050:300,11600:350,12500:400,13750:500,15100:600,16950:700,19750:800,24150:900,26450:1000,28000:1100,30050:1200,32400:1300,35400:1400,39100:1500,43850:1600,47800:1700,51400:1800,56300:1900,62200:2000,68600:2100,77500:2200,89000:2300,103000:2400,125000:2500,157000:2600,206000:2700,337000:2800,454000:2900,550000:3000,695000:3100,910000:3200,1400000:3300,:3400',
  B: '6200:0,6500:25,6850:50,7300:75,9200:100,10750:150,11250:200,11600:250,12600:300,13600:400,14950:500,16400:600,18450:700,21850:800,26000:900,27700:1000,29350:1100,31450:1200,33950:1300,37100:1400,41100:1500,45800:1600,49500:1700,53800:1800,58500:1900,64000:2000,71000:2100,80000:2200,93000:2300,109000:2400,129000:2500,163000:2600,211000:2700,374000:2800,459000:2900,555000:3000,704000:3100,957000:3200,1405000:3300,:3400',
  C: '6600:0,6950:25,7350:50,7800:75,8850:100,9800:125,10950:150,11200:175,12050:200,12950:300,14150:400,15550:500,17050:600,19500:700,22700:800,26600:900,28100:1000,30100:1100,32600:1200,35400:1300,38900:1400,43000:1500,47400:1600,51200:1700,55800:1800,60400:1900,66700:2000,74500:2100,83200:2200,95600:2300,110000:2400,134000:2500,169000:2600,221000:2700,390000:2800,463000:2900,561000:3000,709000:3100,965000:3200,1419000:3300,:3400'
};
function ptkpSetahun_(st) { return 54e6 + (st.charAt(0) === 'K' ? 45e5 : 0) + +st.slice(-1) * 45e5; }
function kategoriTer_(st) { return st === 'K/3' ? 'C' : ['TK/0', 'TK/1', 'K/0'].indexOf(st) > -1 ? 'A' : 'B'; }
function tarifTer_(kat, bruto) { var r = 0; TER_BULANAN[kat].split(',').some(function (x) { x = x.split(':'); r = +x[1]; return !x[0] || bruto <= +x[0] * 1000; }); return r; }      // per sepuluh ribu
/** Pasal 17 UU PPh (UU 7/2021) atas penghasilan kena pajak setahun */
function pajakSetahun_(pkp) { var n = 0, bawah = 0; [[6e7, 5], [25e7, 15], [5e8, 25], [5e9, 30], [Infinity, 35]].forEach(function (x) { if (pkp > bawah) n += (Math.min(pkp, x[0]) - bawah) * x[1] / 100; bawah = x[0]; }); return Math.floor(n); }
/** pajak pada satu slip. Hasilnya disimpan di slip supaya hitungan setahun bisa disusun dari slip-slip yang sudah terbit. */
function pajakSlip_(k, kg, per, kx, bruto, iuran, keluar) {
  var st = kg.ptkp || 'TK/0', kat = kategoriTer_(st), o = { st: st, kat: kat, bruto: Math.round(bruto), iuran: Math.round(iuran), cara: 'bulanan' }, th = per.id.slice(0, 4), bl = +per.id.slice(5, 7), masuk = String(k.tanggal_masuk || '').slice(0, 10);
  if (!kg.ptkp) o.kosong = 1;
  o.tarif = tarifTer_(kat, o.bruto); o.pph = Math.floor(o.bruto * o.tarif / 10000);
  if (kg.jenis === 'harian' || (bl !== 12 && !keluar)) return o;                                 // pekerja harian yang dibayar bulanan selalu memakai tarif bulanan
  var mulai = 1; if (tglValid_(masuk)) { var pm = periodeMemuat_(masuk); if (pm.slice(0, 4) === th) mulai = +pm.slice(5, 7); else if (pm > per.id) mulai = bl; }
  var ada = {}, t = { bruto: o.bruto, iuran: o.iuran, dipotong: 0 }, a = kg.pajak_awal, kurang = [];
  if (a && String(a.th) === th) { for (var i = 1; i <= num_(a.s); i++) ada[i] = 1; t.bruto += num_(a.b); t.iuran += num_(a.i); t.dipotong += num_(a.p); }
  (kx.slip[k.id] || []).forEach(function (s) { var b = +s.periode.slice(5, 7), pj = s.periode.slice(0, 4) === th && s.periode < per.id && !ada[b] && s.r.pajak; if (!pj) return; ada[b] = 1; t.bruto += num_(pj.bruto); t.iuran += num_(pj.iuran); t.dipotong += num_(pj.pph); });
  for (var m = mulai; m < bl; m++) if (!ada[m]) kurang.push(m);
  if (kurang.length) { o.kurang = kurang; return o; }                                           // tanpa data lengkap, hitungan setahun pasti salah: tetap tarif bulanan dan beri tanda
  t.bulan = bl - mulai + 1; t.jabatan = Math.min(Math.floor(t.bruto * 0.05), 5e5 * t.bulan); t.neto = t.bruto - t.jabatan - t.iuran; t.ptkp = ptkpSetahun_(st); t.pkp = Math.max(0, Math.floor((t.neto - t.ptkp) / 1000) * 1000); t.terutang = pajakSetahun_(t.pkp);
  o.cara = 'setahun'; o.tahun = t; o.pph = t.terutang - t.dipotong; delete o.tarif; return o;
}

/* ---- Bahan hitung yang dipakai bersama satu putaran, disusun sekali ---- */
function konteksGaji_(per, punya) { var kx = konteksHari_(per.dari, per.sampai, function (r) { return punya[r.id_karyawan]; }); kx.punya = punya; kx.per = per; return kx; }
function bahanGaji_(kx) {
  if (kx.slip) return kx; var sejak = kx.per ? [geserPeriode_(kx.per.id, -6), kx.per.id.slice(0, 4) + '-01'].sort()[0] : '', masukkan = function (m, id, x) { (m[id] = m[id] || []).push(x); }; kx.slip = {}; kx.lembur = {}; kx.klaim = {}; kx.lama = {}; kx.pinjaman = bahanPinjaman_(kx.punya);
  DB.all('Rekap_Lembur').forEach(function (r) { if (num_(r.total_jam) > 0) masukkan(kx.lembur, r.id_karyawan, r); });
  DB.all('Slip_Gaji').forEach(function (s) { if (s.status === 'terbit' && s.periode >= sejak && (!kx.punya || kx.punya[s.id_karyawan])) masukkan(kx.slip, s.id_karyawan, { id: s.id, periode: s.periode, dari: s.dari, sampai: s.sampai, r: parseJson_(s.rincian, {}) }); });
  if (settingYa_('KLAIM_LEWAT_GAJI') && modulAktif_('KLAIM')) DB.all('Klaim').forEach(function (x) { if (x.status === 'disetujui') masukkan(kx.klaim, x.id_karyawan, x); });
  return kx;
}
function lemburRentang_(k, kx, dari, sampai) {
  var o = { jam: 0, upah: 0 };
  (kx.lembur[k.id] || []).forEach(function (r) { if (r.tanggal < dari || r.tanggal > sampai) return; o.jam += num_(r.total_jam); o.upah += String(r.jam_upah || '') !== '' ? num_(r.jam_upah) : jamUpah_(num_(r.total_jam), r.jenis_hari || jenisHariLembur_(k, r.tanggal), polaMinggu_(k, r.tanggal)); });
  o.jam = Math.round(o.jam * 10) / 10; o.upah = Math.round(o.upah * 100) / 100; return o;
}
/** lembur & absen yang berubah setelah slipnya terbit (paling jauh 3 periode ke belakang) → [{p, j, ket, jam, tgl}] */
function susulan_(k, per, kx) {
  var slip = kx.slip[k.id] || [], hasil = [], angka = function (n) { return String(Math.round(n * 100) / 100).replace('.', ','); };
  slip.forEach(function (s) {
    var c = s.r.cek, jarak = selisihBulan_(s.periode, per.id); if (!c || jarak < 1 || jarak > 3) return;
    var jam = 0, sudah = {}; slip.forEach(function (x) { if (x.periode === per.id) return; (x.r.susulan || []).forEach(function (y) { if (y.p === s.periode) { jam += num_(y.jam); (y.tgl || []).forEach(function (t) { sudah[t] = 1; }); } }); });
    var belum = c.belum || [], o = { p: s.periode, j: 0, jam: Math.round((lemburRentang_(k, kx, s.dari, s.sampai).upah - num_(c.lembur) - jam) * 100) / 100, tgl: [] }, ket = [], hadir = 0, sah = 0, telat = 0, sisa = 0;
    if (o.jam) { o.j += o.jam * num_(c.dasarLembur) / 173; ket.push('lembur ' + (o.jam < 0 ? 'berkurang ' : '') + angka(Math.abs(o.jam)) + ' jam upah'); }
    if ((c.alpa.length || c.izin.length || c.telat.length || belum.length) && (c.perAlpa || c.perIzin || c.perHadir || c.perSakit || c.denda)) {
      var kl = kx.lama[s.periode] = kx.lama[s.periode] || konteksHari_(s.dari, s.sampai, function (r) { return !kx.punya || kx.punya[r.id_karyawan]; });
      c.alpa.concat(c.izin).forEach(function (t) {
        if (sudah[t]) return; var h = statusHari_(k, t, kl), asal = c.alpa.indexOf(t) > -1 ? 'alpa' : 'izin', dinas = h.kode === 'izin' && h.kategori === 'Dinas luar', dibayar = !!h.masuk || dinas || h.kode === 'cuti' || h.kode === 'libur' || (h.kode === 'izin' && (h.kategori === 'Sakit' || !c.perIzin)); if (!dibayar || h.kode === 'nonaktif') return;
        var n = (asal === 'alpa' ? num_(c.perAlpa) : num_(c.perIzin)) + (h.masuk || dinas ? num_(c.perHadir) : h.kode === 'cuti' || h.kategori === 'Sakit' ? num_(c.perSakit) : 0); if (!n) return; o.j += n; o.tgl.push(t); if (h.masuk || dinas) hadir++; else sah++;
      });
      belum.forEach(function (t) {                                                                 // hari yang belum berjalan ketika slip terbit
        if (sudah[t]) return; var h = statusHari_(k, t, kl); if (h.kode === 'belum' || h.kode === 'akan' || h.kode === 'nonaktif') return;
        var n = h.masuk || (h.kode === 'izin' && h.kategori === 'Dinas luar') ? num_(c.perHadir) : h.kode === 'alpa' ? -num_(c.perAlpa) : h.kode === 'izin' && h.kategori !== 'Sakit' ? -num_(c.perIzin) : h.kode === 'izin' || h.kode === 'cuti' ? num_(c.perSakit) : 0;
        if (h.masuk && num_(h.masuk.telat_menit) > 0) n -= num_(c.denda); if (n) { o.j += n; o.tgl.push(t); sisa++; }
      });
      if (c.denda) c.telat.forEach(function (t) { if (sudah[t]) return; var h = statusHari_(k, t, kl); if (h.masuk && num_(h.masuk.telat_menit) > 0) return; o.j += num_(c.denda); o.tgl.push(t); telat++; });
    }
    if (hadir) ket.push(hadir + ' hari menjadi hadir'); if (sah) ket.push(sah + ' hari menjadi izin atau cuti'); if (telat) ket.push(telat + ' kali tidak jadi terlambat'); if (sisa) ket.push(sisa + ' hari setelah slip terbit');
    o.j = Math.round(o.j); if (o.j) { o.ket = ket.join(', '); hasil.push(o); }
  });
  return hasil;
}

/** hitung slip satu karyawan. manual = [{n, j, t:'+'|'-'}] (bonus, THR, kasbon, ...). Potongan bernama PPh menggantikan pajak otomatis. */
function hitungSlip_(k, per, kx, manual) {
  bahanGaji_(kx); var kg = komponenGaji_(k, per.id), now = Date.now(), masukKerja = String(k.tanggal_masuk || '').slice(0, 10), akhirKerja = String(k.tanggal_keluar || '').slice(0, 10), keluar = tglValid_(akhirKerja) && akhirKerja <= per.sampai, borongan = kg.jenis === 'harian', potIzin = settingYa_('GAJI_POTONG_IZIN') && !borongan, potAlpa = settingYa_('GAJI_POTONG_ALPA') && !borongan, bayarSakit = borongan && settingYa_('HARIAN_BAYAR_SAKIT_CUTI');
  var h = { jadwal: 0, aktif: 0, hadir: 0, dinas: 0, alpa: 0, izin: 0, sakit: 0, cuti: 0, terlambat: 0, telat_menit: 0, tanpaUpah: 0, dibayar: 0, belum: 0, jam_lembur: 0, jam_upah: 0 }, cek = { alpa: [], izin: [], telat: [], belum: [], lembur: 0, dasarLembur: 0, perAlpa: 0, perIzin: 0, perHadir: 0, perSakit: 0, denda: 0 }, tanda = tandaUpah_(k, kg, per);
  rentangTanggal_(per.dari, per.sampai).forEach(function (t) {
    var s = statusHari_(k, t, kx, now), kerja = s.jadwal.ada ? s.jadwal.kerja : hariIso_(t) <= 5 && !kx.libur[t];
    if (kerja) { h.jadwal++; if ((!tglValid_(masukKerja) || t >= masukKerja) && (!keluar || t <= akhirKerja)) h.aktif++; }
    if (s.masuk && s.kode !== 'nonaktif') { h.hadir++; if (num_(s.masuk.telat_menit) > 0) { h.terlambat++; h.telat_menit += num_(s.masuk.telat_menit); cek.telat.push(t); } }
    if (bayarSakit && kerja && (s.kode === 'cuti' || (s.kode === 'izin' && s.kategori === 'Sakit'))) h.dibayar++;
    if (s.kode === 'alpa') { h.alpa++; cek.alpa.push(t); } else if (s.kode === 'cuti') h.cuti++; else if (s.kode === 'akan' || s.kode === 'belum') { h.belum++; cek.belum.push(t); }
    else if (s.kode === 'izin') { if (s.kategori === 'Dinas luar') h.dinas++; else { h.izin++; if (s.kategori === 'Sakit') h.sakit++; else if (potIzin) { h.tanpaUpah++; cek.izin.push(t); } else if (bayarSakit) cek.izin.push(t); } }
  });
  var l = lemburRentang_(k, kx, per.dari, per.sampai); h.jam_lembur = l.jam; h.jam_upah = cek.lembur = l.upah;
  var bayarHari = h.hadir + h.dinas, tetap = jumlahDaftar_(kg.tetap), dasar = pokokSebulan_(k, kg, per.sampai) + tetap, rasio = h.jadwal && h.aktif < h.jadwal ? h.aktif / h.jadwal : 1, ketPro = rasio < 1 ? h.aktif + ' dari ' + h.jadwal + ' hari kerja' : '';
  var seluruh = dasar + jumlahDaftar_(kg.harian) * h.jadwal, pakai75 = settingYa_('LEMBUR_DASAR_75') && dasar < seluruh * 0.75, dasarLembur = pakai75 ? Math.round(seluruh * 0.75) : dasar;
  var masuk = [], potong = [], tambah = function (a, kode, n, j, ket) { j = Math.round(j); if (j > 0) a.push({ k: kode, n: n, j: j, t: ket || '' }); };
  if (borongan) tambah(masuk, 'pokok', 'Upah harian', kg.gaji_pokok * bayarHari, bayarHari + ' hari × ' + rp_(kg.gaji_pokok)); else tambah(masuk, 'pokok', 'Gaji pokok', kg.gaji_pokok * rasio, ketPro);
  tambah(masuk, 'sakit', 'Upah saat sakit dan cuti', kg.gaji_pokok * h.dibayar, h.dibayar + ' hari × ' + rp_(kg.gaji_pokok));
  kg.tetap.forEach(function (x) { tambah(masuk, 'tetap', x.n, x.j * rasio, ketPro); });
  kg.harian.forEach(function (x) { tambah(masuk, 'harian', x.n, x.j * bayarHari, bayarHari + ' hari × ' + rp_(x.j)); });
  tambah(masuk, 'lembur', 'Upah lembur', h.jam_upah * dasarLembur / 173, String(h.jam_lembur).replace('.', ',') + ' jam, setara ' + String(h.jam_upah).replace('.', ',') + ' jam upah' + (pakai75 ? '. Dasar ' + rp_(dasarLembur) + ' (75% seluruh upah)' : ''));
  // potongan karena tidak bekerja
  var pembagi = settingAngka_('GAJI_HARI_PEMBAGI') || h.jadwal || 1, harian = dasar / pembagi, batasPot = dasar * rasio, denda = settingAngka_('DENDA_TERLAMBAT');
  cek.dasarLembur = dasarLembur; cek.perHadir = jumlahDaftar_(kg.harian) + (borongan ? kg.gaji_pokok : 0); cek.perAlpa = potAlpa ? harian : 0; cek.perIzin = potIzin ? harian : 0; cek.perSakit = bayarSakit ? kg.gaji_pokok : 0; cek.denda = denda;
  if (potAlpa) tambah(potong, 'alpa', 'Tidak masuk tanpa keterangan', Math.min(batasPot, harian * h.alpa), h.alpa + ' hari × ' + rp_(harian));
  if (potIzin) tambah(potong, 'izin', 'Izin tanpa upah', Math.min(batasPot, harian * h.tanpaUpah), h.tanpaUpah + ' hari × ' + rp_(harian));
  // yang berubah setelah slip bulan-bulan sebelumnya terbit
  var susulan = susulan_(k, per, kx); susulan.forEach(function (x) { tambah(x.j > 0 ? masuk : potong, 'susulan', 'Koreksi ' + namaPeriode_(x.p), Math.abs(x.j), x.ket); });
  // penggantian biaya: klaim yang sudah disetujui dan belum dibayar
  var klaim = kx.klaim[k.id] || []; tambah(masuk, 'klaim', 'Penggantian biaya', klaim.reduce(function (n, x) { return n + num_(x.nominal); }, 0), klaim.length + ' klaim disetujui');
  manual = daftarManual_(manual); manual.forEach(function (x) { if (x.t === '+') tambah(masuk, x.k || 'manual', x.n, x.j, x.m ? 'Kontrak ' + tglIndo_(x.m) + ' sampai ' + tglIndo_(x.s) : ''); });
  tambah(potong, 'telat', 'Denda terlambat', denda * h.terlambat, h.terlambat + ' kali × ' + rp_(denda));
  // iuran karyawan, dan bagian perusahaan (tidak memotong gaji, dicatat untuk rekap & pajak)
  var perusahaan = [], iuranPensiun = 0, persenTeks = function (p) { return String(p).replace('.', ','); };
  var umk = umkKaryawan_(k, per.id.slice(0, 4));                                                // iuran BPJS Kesehatan dihitung paling rendah dari upah minimum
  if (kg.bpjs) [['bpjs_kes', 'BPJS Kesehatan', 'BPJS_KES_PERSEN', 'BPJS_KES_PERUSAHAAN', 'BPJS_KES_BATAS'], ['bpjs_jht', 'Jaminan Hari Tua', 'BPJS_JHT_PERSEN', 'BPJS_JHT_PERUSAHAAN', ''], ['bpjs_jp', 'Jaminan Pensiun', 'BPJS_JP_PERSEN', 'BPJS_JP_PERUSAHAAN', 'BPJS_JP_BATAS'], ['bpjs_jkk', 'Jaminan Kecelakaan Kerja', '', 'BPJS_JKK_PERSEN', ''], ['bpjs_jkm', 'Jaminan Kematian', '', 'BPJS_JKM_PERSEN', '']].forEach(function (b) {
    var sendiri = b[2] ? settingAngka_(b[2]) : 0, kantor = settingAngka_(b[3]), batas = b[4] ? settingAngka_(b[4]) : 0, rendah = b[0] === 'bpjs_kes' && umk && dasar < umk.j, awal = rendah ? umk.j : dasar, upah = batas > 0 ? Math.min(awal, batas) : awal, ketUpah = rendah && upah === umk.j ? ' (upah minimum)' : '';
    tambah(potong, b[0], b[1], upah * sendiri / 100, persenTeks(sendiri) + '% × ' + rp_(upah) + ketUpah); tambah(perusahaan, b[0], b[1], upah * kantor / 100, persenTeks(kantor) + '% × ' + rp_(upah) + ketUpah); if (b[0] === 'bpjs_jht' || b[0] === 'bpjs_jp') iuranPensiun += Math.round(upah * sendiri / 100);
  });
  // pajak: penghasilan bruto = semua pendapatan selain penggantian biaya, dikurangi upah yang tidak dibayar, ditambah premi yang ditanggung perusahaan
  var pajak = null, isiPph = manual.filter(function (x) { return x.t === '-' && /\bpph\b/i.test(x.n); });
  if (settingYa_('PPH21_AKTIF')) {
    var ambil = function (a, kode) { return a.reduce(function (n, x) { return n + (kode.indexOf(x.k) > -1 ? x.j : 0); }, 0); };
    pajak = pajakSlip_(k, kg, per, kx, Math.max(0, jumlahDaftar_(masuk) - ambil(masuk, ['klaim']) - ambil(potong, ['alpa', 'izin', 'susulan']) + ambil(perusahaan, ['bpjs_kes', 'bpjs_jkk', 'bpjs_jkm'])), iuranPensiun, keluar);
    if (isiPph.length) { pajak.pph = jumlahDaftar_(isiPph); pajak.cara = 'manual'; delete pajak.kurang; }
    else if (pajak.pph > 0) tambah(potong, 'pph', 'PPh 21', pajak.pph, pajak.cara === 'setahun' ? 'Hitungan setahun, status ' + pajak.st : persenTeks(pajak.tarif / 100) + '% × ' + rp_(pajak.bruto) + ', status ' + pajak.st);
    else if (pajak.pph < 0) tambah(masuk, 'pph_kembali', 'Pengembalian PPh 21', -pajak.pph, 'Kelebihan potong tahun ' + per.id.slice(0, 4));
    if (pajak.kurang) tanda.push('pajak_kurang'); if (pajak.kosong) tanda.push('ptkp_kosong');
  }
  kg.potongan.forEach(function (x) { var ke = cicilanKe_(x, per.id); if (ke) tambah(potong, 'tetap', x.n, x.j, ke > 0 ? 'Cicilan ke-' + ke + ' dari ' + x.x : ''); });
  manual.forEach(function (x) { if (x.t === '-') tambah(potong, x.k || (isiPph.indexOf(x) > -1 ? 'pph' : 'manual'), x.n, x.j); });
  // batas potongan: denda, cicilan, dan potongan lain paling banyak separuh upah (PP 36/2021 Pasal 65). Iuran, pajak, dan hari tidak bekerja tidak ikut dihitung.
  var a = jumlahDaftar_(masuk), jumlahKode = function (arr, kode) { return arr.reduce(function (n, x) { return n + (kode.indexOf(x.k) > -1 ? x.j : 0); }, 0); }, upahJadi = a - jumlahKode(masuk, ['klaim', 'pph_kembali', 'thr', 'kompensasi']) - jumlahKode(potong, ['alpa', 'izin']), potLain = jumlahKode(potong, ['telat', 'tetap', 'manual']);
  // cicilan pinjaman mengisi sisa ruangnya. Yang tidak muat ditagih bulan berikutnya, jadi cicilan tidak pernah melewati batas atau membuat slip minus.
  var cicil = cicilanSlip_(kx.pinjaman[k.id], per.id, Math.min(Math.floor(upahJadi / 2) - potLain, a - jumlahDaftar_(potong)));
  cicil.baris.forEach(function (x) { tambah(potong, 'pinjaman', 'Cicilan pinjaman', x.j, (x.j < x.m ? 'Dikurangi dari ' + rp_(x.m) + ' supaya potongan tidak lebih dari separuh upah. ' : '') + (x.s ? 'Sisa pinjaman ' + rp_(x.s) : 'Cicilan terakhir, pinjaman lunas')); });
  if (cicil.baris.some(function (x) { return x.j < x.m; })) tanda.push('cicil_kurang'); if (keluar && cicil.sisa) tanda.push('pinjaman_sisa'); if (cicil.baris.length && kg.potongan.some(function (x) { return cicilanKe_(x, per.id) && /pinjam|kasbon|utang/i.test(x.n); })) tanda.push('cicil_ganda');
  var b = jumlahDaftar_(potong); potLain += jumlahKode(potong, ['pinjaman']);
  if (a - b < 0) tanda.push('minus'); if (potLain > 0 && potLain > upahJadi / 2) tanda.push('lewat50'); if (susulan.length) tanda.push('susulan');
  if (kontrakBerakhir_(k, per.dari, per.sampai).some(function (x) { return x.pkwt && x.cukup && !kompensasiDibayar_(x, manual, kx.slip[k.id], per.id); })) tanda.push('kompensasi');
  return { id: k.id + '_' + per.id, pendapatan: a, potongan: b, bersih: a - b, rincian: { dari: per.dari, sampai: per.sampai, jenis: kg.jenis, hari: h, masuk: masuk, potong: potong, perusahaan: perusahaan, manual: manual, klaim: klaim.map(function (x) { return x.id; }), pinjaman: cicil.baris, pinjamanSisa: cicil.sisa, dasar: dasar, pajak: pajak, susulan: susulan, cek: cek, tanda: tanda, keluar: keluar ? akhirKerja : '' } };
}
function slipKe_(s) {
  return { id: s.id, periode: s.periode, nama: namaPeriode_(s.periode), status: s.status, pendapatan: num_(s.pendapatan), potongan: num_(s.potongan), bersih: num_(s.bersih), catatan: s.catatan || '', dihitung: s.dihitung_pada || '', terbit: s.terbit_pada || '', dilihat: s.dilihat_pada || '', rincian: parseJson_(s.rincian, {}) };
}
/** untuk = 'karyawan': tanpa catatan kerja HRD */
function slipLengkap_(s, k, untuk) {
  var o = slipKe_(s), kg = komponenGaji_(k, s.periode) || {}; delete o.rincian.cek; if (untuk === 'karyawan') delete o.rincian.tanda; else { o.catatan_owner = s.catatan_owner || ''; o.diajukan = s.diajukan_pada || ''; }
  o.perusahaan = setting_('NAMA_PERUSAHAAN'); o.karyawan = { nama: k.nama, nik: k.nik, jabatan: k.jabatan || '', departemen: namaRef_('Departemen', k.id_departemen), status_kerja: k.status_kerja || '' };
  o.bank = kg.bank || ''; o.no_rekening = kg.no_rekening || ''; o.nama_rekening = kg.nama_rekening || ''; return o;
}
/** simpan hasil hitungan. Slip yang sudah diajukan dan angkanya tetap sama tidak perlu diajukan ulang. */
function simpanSlip_(ctx, k, per, hs, catatan) {
  var ada = DB.get('Slip_Gaji', hs.id), tetap = ada && ada.status === 'diajukan' && num_(ada.pendapatan) === hs.pendapatan && num_(ada.potongan) === hs.potongan && catatan === undefined;
  var isi = { pendapatan: hs.pendapatan, potongan: hs.potongan, bersih: hs.bersih, rincian: JSON.stringify(hs.rincian), dari: per.dari, sampai: per.sampai, status: tetap ? 'diajukan' : 'draf', dihitung_oleh: ctx.me.id, dihitung_pada: waktu_() };
  if (catatan !== undefined) isi.catatan = catatan;
  if (ada) return DB.update('Slip_Gaji', hs.id, isi);
  return DB.insert('Slip_Gaji', [Object.assign({ id: hs.id, id_karyawan: k.id, periode: per.id, catatan: '', terbit_pada: '', dilihat_pada: '', diajukan_oleh: '', diajukan_pada: '', disetujui_oleh: '', catatan_owner: '' }, isi)])[0];
}
/** gaji sendiri hanya boleh diatur Owner / Super Admin */
function gajiSendiri_(me, id) { return id === me.id && me.role !== 'OWNER' && me.role !== 'SUPERADMIN'; }
function wajibBukanSendiri_(me, k) { wajib_(!gajiSendiri_(me, k.id), 'Gaji Anda sendiri diatur oleh Owner atau Super Admin.'); }
/** slip hanya terbit setelah disetujui Owner, kecuali aturan itu dimatikan */
function pemutusGaji_(me) { return me.role === 'OWNER' || me.role === 'SUPERADMIN'; }
function bolehTerbit_(me) { return pemutusGaji_(me) || !settingYa_('GAJI_SETUJU_OWNER'); }
/** yang digaji pada periode itu: karyawan aktif yang sudah mulai bekerja, yang keluar di tengah atau setelah periode, dan yang sudah punya slip */
function orangGaji_(me, per) {
  var lingkup = cakupan_(me);
  return DB.all('Karyawan').filter(function (k) {
    if (!lingkup(k) || k.role === 'SUPERADMIN') return false; if (DB.get('Slip_Gaji', k.id + '_' + per.id)) return true;
    var masuk = String(k.tanggal_masuk || '').slice(0, 10), keluar = String(k.tanggal_keluar || '').slice(0, 10); if (tglValid_(masuk) && masuk > per.sampai) return false;
    return tglValid_(keluar) ? keluar >= per.dari : k.status === 'aktif';
  });
}
function karyawanGaji_(me, id) {
  var k = DB.get('Karyawan', id); wajib_(k && !k.deleted_at && cakupan_(me)(k), 'Karyawan tidak ditemukan.'); return k;
}
/** ajukan ke Owner, atau terbitkan. Slip dihitung ulang dulu: yang angkanya berubah sejak dilihat tetap draf dan dilaporkan. */
function majukanSlip_(ctx, p, terbit) {
  wajibModul_('GAJI'); var me = ctx.me, per = periodeGaji_(p.periode), ids = Array.isArray(p.ids) ? p.ids.slice(0, 1000) : [], h = { terbit: 0, diajukan: 0, berubah: [], minus: [], dilewati: 0, sendiri: false, bersih: 0 }, lingkup = cakupan_(me), set = {}; ids.forEach(function (x) { set[x] = 1; });
  var kx = konteksGaji_(per, set);
  ids.forEach(function (id) {
    var k = DB.get('Karyawan', id), s = DB.get('Slip_Gaji', id + '_' + per.id);
    if (terbit && gajiSendiri_(me, id)) { h.sendiri = true; return; }
    if (!k || !lingkup(k) || !s || !(s.status === 'draf' || (terbit && s.status === 'diajukan')) || !komponenGaji_(k, per.id)) { h.dilewati++; return; }
    var hs = hitungSlip_(k, per, kx, parseJson_(s.rincian, {}).manual);
    if (hs.pendapatan !== num_(s.pendapatan) || hs.potongan !== num_(s.potongan)) { simpanSlip_(ctx, k, per, hs); h.berubah.push(k.nama); return; }
    if (hs.bersih < 0) { h.minus.push(k.nama); return; }
    h.bersih += hs.bersih;
    if (!terbit) { DB.update('Slip_Gaji', s.id, { status: 'diajukan', diajukan_oleh: me.id, diajukan_pada: waktu_(), catatan_owner: '', rincian: JSON.stringify(hs.rincian) }); h.diajukan++; return; }
    DB.update('Slip_Gaji', s.id, { status: 'terbit', terbit_pada: waktu_(), dilihat_pada: '', disetujui_oleh: me.id, catatan_owner: '', rincian: JSON.stringify(hs.rincian) });
    hs.rincian.klaim.forEach(function (idk) { bayarKlaim_(idk, 'gaji', s.id, me); }); catatCicilan_(hs.rincian.pinjaman, k, per.id, s.id, me.id);
    kirimNotif_('SLIP_TERBIT', [{ penerima: penerimaDari_(k), vars: { periode: namaPeriode_(per.id) }, refId: s.id }]); h.terbit++;
  });
  if (h.diajukan) DB.all('Karyawan').filter(function (o) { return o.role === 'OWNER' && o.status === 'aktif'; }).forEach(function (o) { kirimNotif_('GAJI_DIAJUKAN', [{ penerima: penerimaDari_(o), vars: { periode: namaPeriode_(per.id), jumlah: h.diajukan, total: rp_(h.bersih), nama_pengaju: me.nama }, refId: per.id }]); });
  audit_(ctx, terbit ? 'gaji.terbit' : 'gaji.ajukan', 'Slip_Gaji', per.id, null, { terbit: h.terbit, diajukan: h.diajukan, berubah: h.berubah.length, minus: h.minus.length, total: h.bersih });
  wajib_(h.terbit || h.diajukan || h.berubah.length || h.minus.length, h.sendiri ? 'Slip gaji Anda sendiri diterbitkan oleh Owner atau Super Admin.' : 'Tidak ada slip draf yang bisa ' + (terbit ? 'diterbitkan.' : 'diajukan.')); return h;
}
/** satu bulan upah untuk THR dan uang kompensasi: gaji pokok + tunjangan tetap. Pekerja harian = rata-rata upah dari slip yang sudah terbit, paling banyak 12 bulan */
function upahSebulan_(k, kg, per, tgl) {
  if (kg.jenis !== 'harian') return { j: kg.gaji_pokok + jumlahDaftar_(kg.tetap), ket: '' };
  var n = 0, slip = DB.all('Slip_Gaji').filter(function (s) { return s.id_karyawan === k.id && s.status === 'terbit' && s.periode < per.id; }).sort(function (a, b) { return a.periode < b.periode ? 1 : -1; }).slice(0, 12);
  slip.forEach(function (s) { (parseJson_(s.rincian, {}).masuk || []).forEach(function (x) { if (x.k === 'pokok' || x.k === 'tetap' || x.k === 'sakit') n += num_(x.j); }); });
  return slip.length ? { j: Math.round(n / slip.length), ket: 'Rata-rata upah ' + slip.length + ' bulan' } : { j: pokokSebulan_(k, kg, tgl) + jumlahDaftar_(kg.tetap), ket: 'Perkiraan, belum ada slip' };
}

/* ---- Uang kompensasi kontrak (UU 27/2026 Pasal 88, PP 35/2021 Pasal 15–17) ----
 * Dibayar tiap kali satu kontrak berakhir, termasuk kontrak yang diperpanjang: masa kontrak / 12 × satu bulan upah, asalkan masa kerjanya sudah satu bulan.
 * Berhenti sebelum kontrak habis: dihitung sampai hari terakhir bekerja. */
/** lama kontrak dalam bulan: bulan penuh + sisa hari / 30 */
function lamaBulan_(m, s) { var akhir = tambahHari_(s, 1), n = selisihBulan_(m.slice(0, 7), akhir.slice(0, 7)); if (tambahBulan_(m, n) > akhir) n--; return Math.max(0, n + Math.min(1, selisihHari_(tambahBulan_(m, n), akhir) / 30)); }
/** kontrak karyawan yang berakhir di antara dua tanggal */
function kontrakBerakhir_(k, dari, sampai) {
  var keluar = String(k.tanggal_keluar || '').slice(0, 10), masuk = String(k.tanggal_masuk || '').slice(0, 10), pkwt = k.status_kerja === 'Kontrak (PKWT)', hasil = [];
  daftarKontrak_(k).forEach(function (x) {
    if (x.kini && !pkwt && k.status_kerja !== 'Harian lepas') return;
    var o = { ke: x.ke, m: x.m, s: x.s, pkwt: !x.kini || pkwt, awal: '' }; if (tglValid_(keluar) && keluar < o.s) { o.awal = o.s; o.s = keluar; } if (o.s < dari || o.s > sampai || (o.m && o.s < o.m)) return;
    o.bulan = o.m ? Math.round(lamaBulan_(o.m, o.s) * 100) / 100 : 0; o.cukup = !o.m || lamaBulan_(tglValid_(masuk) && masuk < o.m ? masuk : o.m, o.s) >= 1; hasil.push(o);
  }); return hasil;
}
/** sudah tercatat di slip? dicocokkan dari masa kontraknya (paling sedikit separuh masa itu), jadi perbaikan tanggal beberapa hari tidak membuatnya tampak belum dibayar */
function kompensasiDibayar_(x, manualIni, slip, idPeriode) {
  if (!x.m) return ''; var kena = function (y) { if (y.k !== 'kompensasi' || !y.m) return false; var a = y.m > x.m ? y.m : x.m, b = y.s < x.s ? y.s : x.s; return a <= b && selisihHari_(a, b) + 1 >= (selisihHari_(x.m, x.s) + 1) / 2; };
  if ((manualIni || []).some(kena)) return idPeriode; var s = (slip || []).filter(function (z) { return z.periode !== idPeriode && ((z.r || {}).manual || []).some(kena); })[0]; return s ? s.periode : '';
}
/** daftar uang kompensasi untuk satu periode: kontrak yang berakhir pada periode itu, dan yang berakhir sampai enam bulan sebelumnya tetapi belum tercatat dibayar */
function daftarKompensasi_(me, per) {
  var sejak = tambahBulan_(per.dari, -6), slip = {}, hasil = []; DB.all('Slip_Gaji').forEach(function (s) { (slip[s.id_karyawan] = slip[s.id_karyawan] || []).push(s); });
  orangGaji_(me, per).forEach(function (k) {
    var ada = kontrakBerakhir_(k, sejak, per.sampai); if (!ada.length) return; var ini = DB.get('Slip_Gaji', k.id + '_' + per.id), manual = ini ? parseJson_(ini.rincian, {}).manual || [] : [], lain = (slip[k.id] || []).filter(function (s) { return s.periode !== per.id; }).map(function (s) { return { periode: s.periode, r: parseJson_(s.rincian, {}) }; });
    ada.forEach(function (x) {
      var kg = komponenGaji_(k, periodeMemuat_(x.s)), lewat = x.s < per.dari, bayar = kompensasiDibayar_(x, manual, lain, per.id), o = { id: k.id, kunci: k.id + '|' + x.ke, nik: k.nik, nama: k.nama, jenis: x.pkwt ? 'pkwt' : 'harian', ke: x.ke, mulai: x.m, selesai: x.s, awal: x.awal, bulan: x.bulan, dasar: 0, jumlah: 0, lewat: lewat, terbit: !!ini && ini.status === 'terbit', slip: bayar, ket: '', bank: kg ? kg.bank : '', no_rekening: kg ? kg.no_rekening : '', nama_rekening: kg ? kg.nama_rekening : '' };
      if (lewat && bayar && bayar !== per.id) return;                                              // sudah beres di bulan lain
      if (!kg || !kg.gaji_pokok) o.ket = 'Data gaji kosong'; else if (!x.m) o.ket = 'Tanggal mulai kontrak belum diisi'; else if (!x.cukup) o.ket = 'Masa kerja belum 1 bulan';
      else { var u = upahSebulan_(k, kg, per, x.s); o.dasar = u.j; o.jumlah = Math.round(u.j * lamaBulan_(x.m, x.s) / 12); o.ket = u.ket; } hasil.push(o);
    });
  }); return hasil.sort(function (a, b) { return a.lewat === b.lewat ? a.nama < b.nama ? -1 : 1 : a.lewat ? 1 : -1; });
}
/** THR (Permenaker 6/2016): masa kerja 12 bulan ke atas = 1 bulan upah; 1–12 bulan = masa kerja / 12 × 1 bulan upah */
function hitungThr_(k, per, tgl) {
  var masuk = String(k.tanggal_masuk || '').slice(0, 10), kg = komponenGaji_(k, per.id), o = { id: k.id, nik: k.nik, nama: k.nama, masuk: masuk, bulan: 0, dasar: 0, thr: 0, ket: '', bank: '', no_rekening: '', nama_rekening: '' };
  if (!kg || !kg.gaji_pokok) { o.ket = 'Data gaji kosong'; return o; } o.bank = kg.bank; o.no_rekening = kg.no_rekening; o.nama_rekening = kg.nama_rekening;
  if (!tglValid_(masuk)) { o.ket = 'Tanggal masuk belum diisi'; return o; }
  o.bulan = masuk > tgl ? 0 : Math.max(0, selisihBulan_(masuk.slice(0, 7), tgl.slice(0, 7)) - (tambahBulan_(masuk, selisihBulan_(masuk.slice(0, 7), tgl.slice(0, 7))) > tgl ? 1 : 0));
  var upah = upahSebulan_(k, kg, per, tgl); o.dasar = upah.j; o.ket = upah.ket;
  var keluar = String(k.tanggal_keluar || '').slice(0, 10); if (keluar && keluar < tgl) { o.keluar = keluar; o.ket = 'Keluar ' + tglIndo_(keluar) + '. Berhak bila karyawan tetap yang di-PHK'; }
  if (o.bulan < 1) { o.ket = 'Masa kerja belum 1 bulan'; return o; }
  o.thr = Math.round(o.bulan >= 12 ? o.dasar : o.dasar * o.bulan / 12); if (o.bulan < 12) o.ket = [o.bulan + '/12 bulan', o.ket].filter(String).join(', '); return o;
}
/** batas upah Jaminan Pensiun berubah tiap Maret: true bila iurannya dipakai dan batasnya terakhir disimpan sebelum Maret tahun periode ini */
function jpPerluDicek_(per) {
  var r = DB.get('Pengaturan', 'BPJS_JP_BATAS'), maret = per.id.slice(0, 4) + '-03'; if (per.id < maret || settingAngka_('BPJS_JP_PERSEN') + settingAngka_('BPJS_JP_PERUSAHAAN') <= 0) return false;
  return per.id.slice(0, 4) > '2026' && !!r && String(r.updated_at || '').slice(0, 7) < maret;
}
var ROLE_GAJI = ['SUPERADMIN', 'OWNER', 'HRD'];

function aksiOperasional_() {
  return {
    /* ===== Kunjungan ===== */
    'kunjungan.saya': { fn: function (ctx) {
      wajibModul_('KUNJUNGAN');
      var k = DB.get('Karyawan', ctx.me.id), hariIni = tanggal_(zonaKaryawan_(k)), dari = tambahHari_(hariIni, -60);
      var semua = DB.all('Kunjungan').filter(function (v) { return v.id_karyawan === k.id && v.tanggal >= dari; }).sort(function (a, b) { return num_(b.ts_mulai) - num_(a.ts_mulai); }).map(function (v) { return ringkasKunjungan_(v, hariIni); });
      var bln = semua.filter(function (v) { return v.tanggal.slice(0, 7) === hariIni.slice(0, 7) && v.status !== 'dibatalkan'; });
      return { hariIni: hariIni, fotoWajib: settingYa_('KUNJUNGAN_FOTO'), berjalan: semua.filter(function (v) { return v.status === 'berjalan'; })[0] || null,
        bulanIni: { jumlah: bln.length, menit: bln.reduce(function (n, v) { return n + (v.menit || 0); }, 0), belumDitutup: bln.filter(function (v) { return v.status === 'tidak_ditutup' && !v.hasil; }).length }, daftar: semua.slice(0, 100) };
    } },
    'kunjungan.mulai': { tulis: true, lockSendiri: true, fn: function (ctx, p) {
      wajibModul_('KUNJUNGAN');
      var k = DB.get('Karyawan', ctx.me.id), tz = zonaKaryawan_(k), hariIni = tanggal_(tz), now = Date.now(), klien = teks_(p.klien, 120), tujuan = teks_(p.tujuan, 300), g = gpsKunjungan_(p.gps);
      wajib_(klien.length >= 2, 'Tuliskan nama klien atau tempat yang dikunjungi.', { klien: 'Wajib diisi.' });
      wajib_(tujuan.length >= 3, 'Tuliskan tujuan kunjungan.', { tujuan: 'Wajib diisi.' });
      wajib_(g, 'Lokasi belum terbaca. Aktifkan GPS dan izinkan akses lokasi, lalu coba lagi.');
      wajib_(p.foto || !settingYa_('KUNJUNGAN_FOTO'), 'Foto di lokasi wajib dilampirkan.', { foto: 'Wajib diisi.' });
      var jalan = function () { return DB.all('Kunjungan').filter(function (v) { return v.id_karyawan === k.id && v.status === 'berjalan'; }); };
      var tolak = function () { var a = jalan().filter(function (v) { return !lewatKunjungan_(v, hariIni); })[0]; wajib_(!a, 'Kunjungan ke ' + (a ? a.klien : '') + ' masih berjalan. Selesaikan dulu sebelum mulai yang baru.'); };
      var sudah = function () { var a = jalan().filter(function (v) { return v.klien === klien && v.tujuan === tujuan && now - num_(v.ts_mulai) < 9e5; })[0]; return a ? balas(a) : null; };
      var balas = function (v) { return { id: v.id, pesan: 'Kunjungan ke ' + klien + ' dimulai pukul ' + String(v.waktu_mulai).slice(11, 16) + '.' }; };
      var dulu = sudah(); if (dulu) return dulu;
      tolak();
      var foto = p.foto ? simpanGambar_(p.foto, k.nik + '_kunjungan_' + fmt_(new Date(now), tz, 'yyyyMMdd_HHmmss') + '.jpg', folderTanggal_(hariIni), 900000) : '';
      wajib_(foto || !p.foto, 'Berkas foto tidak dikenali.', { foto: 'Format tidak didukung.' });
      return kunci_(function () {
        var ada = sudah(); if (ada) return ada;
        tolak(); jalan().forEach(function (v) { DB.update('Kunjungan', v.id, { status: 'tidak_ditutup' }); });
        var v = DB.insert('Kunjungan', [{ id_karyawan: k.id, tanggal: hariIni, klien: klien, tujuan: tujuan, waktu_mulai: fmt_(new Date(now), tz, 'yyyy-MM-dd HH:mm:ss'), ts_mulai: now, lat_mulai: g.lat, lng_mulai: g.lng, akurasi_mulai: g.akurasi, foto: foto,
          waktu_selesai: '', ts_selesai: '', lat_selesai: '', lng_selesai: '', akurasi_selesai: '', hasil: '', status: 'berjalan', catatan: '' }])[0];
        return balas(v);
      });
    } },
    'kunjungan.selesai': { tulis: true, fn: function (ctx, p) {
      wajibModul_('KUNJUNGAN');
      var v = DB.get('Kunjungan', p.id); wajib_(v && v.id_karyawan === ctx.me.id, 'Kunjungan tidak ditemukan.');
      var k = DB.get('Karyawan', ctx.me.id), tz = zonaKaryawan_(k), hariIni = tanggal_(tz), now = Date.now(), hasil = teks_(p.hasil, 600), lewat = lewatKunjungan_(v, hariIni) || v.status === 'tidak_ditutup';
      if (v.status === 'selesai' && v.hasil === hasil && now - num_(v.ts_selesai) < 9e5) return { pesan: 'Kunjungan ke ' + v.klien + ' selesai.' };
      wajib_(v.status === 'berjalan' || (v.status === 'tidak_ditutup' && !v.hasil), 'Kunjungan ini sudah ditutup.');
      wajib_(hasil.length >= 3, 'Tuliskan hasil kunjungan.', { hasil: 'Wajib diisi.' });
      if (lewat) { DB.update('Kunjungan', v.id, { status: 'tidak_ditutup', hasil: hasil, catatan: 'Hasil ditulis ' + waktu_(tz).slice(0, 16) + '. Jam selesai tidak terekam.' }); return { pesan: 'Hasil kunjungan tersimpan. Jam selesainya tidak terekam karena sudah lewat hari.' }; }
      var g = gpsKunjungan_(p.gps);
      DB.update('Kunjungan', v.id, { status: 'selesai', hasil: hasil, waktu_selesai: fmt_(new Date(now), tz, 'yyyy-MM-dd HH:mm:ss'), ts_selesai: now, lat_selesai: g ? g.lat : '', lng_selesai: g ? g.lng : '', akurasi_selesai: g ? g.akurasi : '', catatan: g ? '' : 'Lokasi saat selesai tidak terbaca.' });
      return { pesan: 'Kunjungan ke ' + v.klien + ' selesai.' };
    } },
    'kunjungan.batal': { tulis: true, fn: function (ctx, p) {
      var v = DB.get('Kunjungan', p.id); wajib_(v && v.id_karyawan === ctx.me.id, 'Kunjungan tidak ditemukan.');
      wajib_(v.status === 'berjalan', 'Hanya kunjungan yang sedang berjalan yang bisa dibatalkan.');
      DB.update('Kunjungan', v.id, { status: 'dibatalkan', catatan: teks_(p.catatan, 200) }); return { pesan: 'Kunjungan dibatalkan.' };
    } },
    'kunjungan.foto': { fn: function (ctx, p) {
      var v = DB.get('Kunjungan', p.id), me = ctx.me; wajib_(v && v.foto, 'Foto tidak ditemukan.');
      wajib_(v.id_karyawan === me.id || (levelFitur_(me, 'kunjungan') !== 'tidak' && cakupan_(me)(DB.get('Karyawan', v.id_karyawan))), 'Tidak berhak melihat foto ini.');
      return { url: ambilFoto_(v.foto) };
    } },
    'kunjungan.list': { roles: ['SUPERADMIN', 'OWNER', 'HRD', 'MANAGER'], fn: function (ctx, p) {
      wajibModul_('KUNJUNGAN');
      var hariIni = tanggal_(), sampai = tglValid_(p.sampai) ? p.sampai : hariIni, dari = tglValid_(p.dari) ? p.dari : tambahHari_(sampai, -6);
      wajib_(sampai >= dari, 'Tanggal akhir harus setelah tanggal awal.'); wajib_(selisihHari_(dari, sampai) <= 92, 'Rentang paling lama 3 bulan.');
      var peta = petaId_(karyawanCakupan_(ctx.me, p));
      var semua = DB.all('Kunjungan').filter(function (v) { return peta[v.id_karyawan] && v.tanggal >= dari && v.tanggal <= sampai; }).sort(function (a, b) { return num_(b.ts_mulai) - num_(a.ts_mulai); })
        .map(function (v) { return ringkasKunjungan_(v, hariIni, peta[v.id_karyawan]); });
      var sah = semua.filter(function (v) { return v.status !== 'dibatalkan'; }), tutup = sah.filter(function (v) { return v.menit !== null; }), orang = {}, klien = {};
      sah.forEach(function (v) { orang[v.id_karyawan] = 1; klien[v.klien.toLowerCase()] = 1; });
      return { dari: dari, sampai: sampai, ringkas: { kunjungan: sah.length, karyawan: Object.keys(orang).length, klien: Object.keys(klien).length, berjalan: sah.filter(function (v) { return v.status === 'berjalan'; }).length, tidakDitutup: sah.filter(function (v) { return v.status === 'tidak_ditutup'; }).length,
        rataMenit: tutup.length ? Math.round(tutup.reduce(function (n, v) { return n + v.menit; }, 0) / tutup.length) : 0 }, daftar: semua.slice(0, 1000) };
    } },

    /* ===== Klaim biaya ===== */
    'klaim.saya': { fn: function (ctx) {
      wajibModul_('KLAIM');
      var k = DB.get('Karyawan', ctx.me.id), hariIni = tanggal_(zonaKaryawan_(k)), punya = DB.all('Klaim').filter(function (x) { return x.id_karyawan === k.id; });
      var jml = function (st, tahun) { return punya.filter(function (x) { return x.status === st && (!tahun || String(x.dibayar_pada).slice(0, 4) === tahun); }).reduce(function (n, x) { return n + num_(x.nominal); }, 0); };
      return { hariIni: hariIni, dari: tambahHari_(hariIni, -settingAngka_('KLAIM_MAKS_HARI')), kategori: KATEGORI_KLAIM, buktiMulai: settingAngka_('KLAIM_BUKTI_MULAI'), lewatGaji: settingYa_('KLAIM_LEWAT_GAJI') && modulAktif_('GAJI'), ambangOwner: settingAngka_('OWNER_AMBANG_KLAIM'),
        jumlah: { menunggu: jml('menunggu'), disetujui: jml('disetujui'), dibayar: jml('dibayar', hariIni.slice(0, 4)) }, tahun: hariIni.slice(0, 4),
        kunjungan: modulAktif_('KUNJUNGAN') ? DB.all('Kunjungan').filter(function (v) { return v.id_karyawan === k.id && v.status !== 'dibatalkan' && v.tanggal >= tambahHari_(hariIni, -30); }).sort(function (a, b) { return num_(b.ts_mulai) - num_(a.ts_mulai); }).slice(0, 30).map(function (v) { return { id: v.id, nama: v.klien + ' · ' + tglIndo_(v.tanggal) }; }) : [],
        daftar: punya.sort(function (a, b) { return a.created_at < b.created_at ? 1 : -1; }).slice(0, 150).map(function (x) { return ringkasKlaim_(x, null); }) };
    } },
    'klaim.ajukan': { tulis: true, lockSendiri: true, fn: function (ctx, p) {
      wajibModul_('KLAIM');
      var k = DB.get('Karyawan', ctx.me.id), tz = zonaKaryawan_(k), hariIni = tanggal_(tz), tgl = String(p.tanggal || ''), nominal = Math.round(num_(String(p.nominal || '').replace(/[^\d]/g, ''))), ket = teks_(p.keterangan, 300), maksH = settingAngka_('KLAIM_MAKS_HARI');
      wajib_(KATEGORI_KLAIM.indexOf(p.kategori) > -1, 'Pilih kategori klaim.', { kategori: 'Wajib dipilih.' });
      wajib_(tglValid_(tgl) && tgl <= hariIni, 'Tanggal pengeluaran tidak valid.', { tanggal: 'Tidak boleh setelah hari ini.' });
      wajib_(tgl >= tambahHari_(hariIni, -maksH), 'Klaim paling lama ' + maksH + ' hari setelah pengeluaran. Untuk tanggal ini, hubungi HRD.', { tanggal: 'Terlalu lama.' });
      wajib_(nominal >= 500 && nominal <= 1e9, 'Isi nominal klaim.', { nominal: 'Wajib diisi.' });
      wajib_(ket.length >= 3, 'Tuliskan keterangan pengeluaran.', { keterangan: 'Wajib diisi.' });
      wajib_(p.bukti || nominal < settingAngka_('KLAIM_BUKTI_MULAI'), 'Foto nota atau kuitansi wajib dilampirkan.', { bukti: 'Wajib diisi.' });
      var kj = p.id_kunjungan ? DB.get('Kunjungan', p.id_kunjungan) : null; wajib_(!p.id_kunjungan || (kj && kj.id_karyawan === k.id), 'Kunjungan tidak ditemukan.');
      var mgr = managerDari_(k), sudah = function () { var a = klaimSama_({ id_karyawan: k.id, tanggal: tgl, kategori: p.kategori, nominal: nominal, keterangan: ket }); return a ? { id: a.id, pesan: pesan } : null; };
      var pesan = 'Klaim ' + rp_(nominal) + ' terkirim' + (mgr ? ' ke ' + mgr.nama : ' ke HRD') + '.', dulu = sudah(); if (dulu) return dulu;
      var bukti = p.bukti ? simpanGambar_(p.bukti, k.nik + '_klaim_' + tgl + '_' + Date.now() + (/application\/pdf/.test(String(p.bukti).slice(0, 40)) ? '.pdf' : '.jpg'), DriveApp.getFolderById(prop_('FOLDER_LAMPIRAN')), 1500000) : '';
      wajib_(bukti || !p.bukti, 'Bukti harus berupa foto atau PDF.', { bukti: 'Format tidak didukung.' });
      return kunci_(function () {
        var ada = sudah(); if (ada) return ada;
        var x = DB.insert('Klaim', [{ id_karyawan: k.id, tanggal: tgl, kategori: p.kategori, nominal: nominal, keterangan: ket, bukti: bukti, id_kunjungan: kj ? kj.id : '', status: 'menunggu', tahap: 1, id_penyetuju: mgr ? mgr.id : '', tanggal_keputusan: '', catatan_penyetuju: '', dibayar_pada: '', cara_bayar: '', id_slip: '' }])[0];
        DB.insert('Riwayat_Persetujuan', [{ id_pengajuan: x.id, tahap: 0, id_penyetuju: k.id, keputusan: 'diajukan', waktu: waktu_(tz), catatan: '' }]);
        var vars = { jenis: 'Klaim biaya', nama_pengaju: k.nama, periode: klaimTeks_(x), alasan: ket };
        if (mgr) kirimNotif_('PENGAJUAN_BARU', [{ penerima: penerimaDari_(mgr), vars: vars, refId: x.id }]); else kirimKeAdmin_('PENGAJUAN_BARU', k, vars, x.id);
        audit_(ctx, 'klaim.ajukan', 'Klaim', x.id, null, { kategori: p.kategori, nominal: nominal, tanggal: tgl });
        return { id: x.id, pesan: pesan };
      });
    } },
    'klaim.batal': { tulis: true, fn: function (ctx, p) {
      var x = DB.get('Klaim', p.id); wajib_(x && x.id_karyawan === ctx.me.id, 'Klaim tidak ditemukan.');
      wajib_(x.status === 'menunggu', 'Klaim yang sudah ' + x.status + ' tidak bisa dibatalkan.');
      DB.update('Klaim', x.id, { status: 'dibatalkan' }); DB.insert('Riwayat_Persetujuan', [{ id_pengajuan: x.id, tahap: num_(x.tahap), id_penyetuju: ctx.me.id, keputusan: 'dibatalkan', waktu: waktu_(), catatan: '' }]);
      audit_(ctx, 'klaim.batal', 'Klaim', x.id, { status: x.status }, { status: 'dibatalkan' }); return { ok: true };
    } },
    'klaim.bukti': { fn: function (ctx, p) {
      var x = DB.get('Klaim', p.id), me = ctx.me; wajib_(x && x.bukti, 'Bukti tidak ditemukan.'); var k = DB.get('Karyawan', x.id_karyawan);
      wajib_(x.id_karyawan === me.id || ((levelFitur_(me, 'klaim') !== 'tidak' || levelFitur_(me, 'penggajian') !== 'tidak') && (cakupan_(me)(k) || kelolaKaryawan_(me, k))), 'Tidak berhak melihat bukti ini.');
      return { url: ambilFoto_(x.bukti) };
    } },
    'klaim.list': { roles: ['SUPERADMIN', 'OWNER', 'HRD', 'MANAGER'], fn: function (ctx, p) {
      wajibModul_('KLAIM');
      var me = ctx.me, lingkup = cakupan_(me), mode = p.mode === 'bayar' || p.mode === 'riwayat' ? p.mode : 'menunggu', hit = { menunggu: 0, bayar: 0, bayarNominal: 0 };
      var semua = DB.all('Klaim').filter(function (x) { var k = DB.get('Karyawan', x.id_karyawan); return k && (lingkup(k) || kelolaKaryawan_(me, k)); });
      semua.forEach(function (x) { if (bolehPutus_(me, x, lingkup)) hit.menunggu++; if (x.status === 'disetujui') { hit.bayar++; hit.bayarNominal += num_(x.nominal); } });
      var daftar = semua.filter(function (x) { return mode === 'menunggu' ? x.status === 'menunggu' : mode === 'bayar' ? x.status === 'disetujui' : x.status !== 'menunggu'; }).sort(function (a, b) { return (a.created_at < b.created_at ? -1 : 1) * (mode === 'riwayat' ? -1 : 1); }).slice(0, 400);
      var bantu = { riwayat: {}, kembar: {} };
      DB.all('Riwayat_Persetujuan').forEach(function (r) { (bantu.riwayat[r.id_pengajuan] = bantu.riwayat[r.id_pengajuan] || []).push(r); });
      semua.forEach(function (x) { if (x.status !== 'ditolak' && x.status !== 'dibatalkan') bantu.kembar[kunciKembar_(x)] = (bantu.kembar[kunciKembar_(x)] || 0) + 1; });
      var bt = mode === 'menunggu' ? bahanTunggu_() : null;
      return { mode: mode, hitung: hit, lewatGaji: settingYa_('KLAIM_LEWAT_GAJI') && modulAktif_('GAJI'), daftar: daftar.map(function (x) { var o = ringkasKlaim_(x, me, lingkup, bantu); if (bt) o.tunggu = ringkasTunggu_(x, bt); return o; }) };
    } },
    'klaim.putus': { tulis: true, roles: ['SUPERADMIN', 'OWNER', 'HRD', 'MANAGER'], fn: function (ctx, p) {
      var me = ctx.me, lingkup = cakupan_(me), ids = Array.isArray(p.ids) ? p.ids.slice(0, 100) : [p.id], setuju = p.keputusan === 'setujui', catatan = teks_(p.catatan, 300), h = { diproses: 0, keOwner: 0, dilewati: 0 };
      wajib_(setuju || catatan.length >= 3, 'Tuliskan alasan penolakan.', { catatan: 'Wajib diisi saat menolak.' });
      ids.forEach(function (id) {
        var x = DB.get('Klaim', id); if (!x || !bolehPutus_(me, x, lingkup)) { h.dilewati++; return; }
        var k = DB.get('Karyawan', x.id_karyawan), tahap = num_(x.tahap, 1), w = waktu_(), vars = { jenis: 'Klaim biaya', periode: klaimTeks_(x), catatan: catatan ? 'Catatan: ' + catatan : '', nama_pengaju: k.nama, alasan: x.keterangan };
        DB.insert('Riwayat_Persetujuan', [{ id_pengajuan: x.id, tahap: tahap, id_penyetuju: me.id, keputusan: setuju ? 'disetujui' : 'ditolak', waktu: w, catatan: catatan }]);
        if (setuju && tahap === 1 && perluOwnerKlaim_(x) && me.role !== 'OWNER' && me.role !== 'SUPERADMIN') {
          DB.update('Klaim', x.id, { tahap: 2, id_penyetuju: me.id }); h.keOwner++;
          DB.all('Karyawan').filter(function (o) { return o.role === 'OWNER' && o.status === 'aktif'; }).forEach(function (o) { kirimNotif_('PENGAJUAN_BARU', [{ penerima: penerimaDari_(o), vars: vars, refId: x.id }]); });
        } else {
          DB.update('Klaim', x.id, { status: setuju ? 'disetujui' : 'ditolak', id_penyetuju: me.id, tanggal_keputusan: w, catatan_penyetuju: catatan });
          vars.keputusan = setuju ? 'DISETUJUI' : 'DITOLAK'; kirimNotif_('PENGAJUAN_DIPUTUS', [{ penerima: penerimaDari_(k), vars: vars, refId: x.id }]);
        }
        audit_(ctx, 'klaim.putus', 'Klaim', x.id, { status: 'menunggu', tahap: tahap }, { keputusan: p.keputusan, nominal: num_(x.nominal), catatan: catatan }); h.diproses++;
      });
      wajib_(h.diproses > 0, 'Tidak ada klaim yang dapat Anda putuskan.'); return h;
    } },
    'klaim.bayar': { tulis: true, roles: ROLE_GAJI, fn: function (ctx, p) {
      var me = ctx.me, lingkup = cakupan_(me), cara = p.cara === 'tunai' ? 'tunai' : 'transfer', n = 0, total = 0;
      (Array.isArray(p.ids) ? p.ids.slice(0, 200) : [p.id]).forEach(function (id) {
        var x = DB.get('Klaim', id); if (!x || x.status !== 'disetujui' || !lingkup(DB.get('Karyawan', x.id_karyawan))) return;
        bayarKlaim_(id, cara, '', me); audit_(ctx, 'klaim.bayar', 'Klaim', id, { status: 'disetujui' }, { status: 'dibayar', cara: cara, nominal: num_(x.nominal) }); n++; total += num_(x.nominal);
      });
      wajib_(n > 0, 'Tidak ada klaim disetujui yang bisa ditandai dibayar.'); return { jumlah: n, total: total };
    } },

    /* ===== Penggajian ===== */
    'gaji.list': { roles: ROLE_GAJI, fn: function (ctx, p) {
      wajibModul_('GAJI');
      var per = periodeGaji_(p.periode || tanggal_().slice(0, 7)), o = { karyawan: 0, siap: 0, draf: 0, diajukan: 0, terbit: 0, pendapatan: 0, potongan: 0, bersih: 0, dibuka: 0, minus: 0, lewat50: 0, pajak_kurang: 0, ptkp_kosong: 0, umk: 0, pokok75: 0, kompensasi: 0, cicil_kurang: 0, cicil_ganda: 0, pinjaman_sisa: 0 }, pajak = settingYa_('PPH21_AKTIF'), th = per.id.slice(0, 4), um = { kosong: {}, lama: {} };
      var daftar = orangGaji_(ctx.me, per).map(function (k) {
        var kg = komponenGaji_(k, per.id), s = DB.get('Slip_Gaji', k.id + '_' + per.id), keluar = String(k.tanggal_keluar || '').slice(0, 10), r = { id: k.id, nik: k.nik, nama: k.nama, jabatan: k.jabatan || '', departemen: namaRef_('Departemen', k.id_departemen), pokok: kg ? kg.gaji_pokok : 0, jenis: kg ? kg.jenis : 'bulanan', tetap: kg ? jumlahDaftar_(kg.tetap) : 0, ptkp: kg ? kg.ptkp : '',
          bank: kg ? kg.bank : '', no_rekening: kg ? kg.no_rekening : '', nama_rekening: kg ? kg.nama_rekening : '', status: s ? s.status : kg && kg.gaji_pokok ? 'belum' : 'kosong', pendapatan: s ? num_(s.pendapatan) : 0, potongan: s ? num_(s.potongan) : 0, bersih: s ? num_(s.bersih) : 0, dilihat: s ? s.dilihat_pada || '' : '', keluar: keluar && keluar <= per.sampai ? keluar : '', tanda: s ? s.status !== 'terbit' ? parseJson_(s.rincian, {}).tanda || [] : [] : kg && kg.gaji_pokok ? tandaUpah_(k, kg, per) : [], catatan_owner: s && s.status === 'draf' ? s.catatan_owner || '' : '' };
        var u = umkKaryawan_(k, th), cb = namaRef_('Cabang', k.id_cabang); if (cb && !u) um.kosong[cb] = 1; else if (cb && u.th < +th) um.lama[cb] = 1;
        o.karyawan++; if (r.pokok) o.siap++; if (s) { o[s.status]++; o.pendapatan += r.pendapatan; o.potongan += r.potongan; o.bersih += r.bersih; if (r.dilihat) o.dibuka++; } r.tanda.forEach(function (t) { if (o[t] !== undefined) o[t]++; }); return r;
      }).sort(function (a, b) { return a.nama < b.nama ? -1 : 1; });
      return { periode: per.id, nama: namaPeriode_(per.id), dari: per.dari, sampai: per.sampai, selesai: tanggal_() > per.sampai, ringkas: o, daftar: daftar, iuran: settingAngka_('BPJS_KES_PERSEN') + settingAngka_('BPJS_JHT_PERSEN') + settingAngka_('BPJS_JP_PERSEN') > 0,
        umk: { tahun: +th, kosong: Object.keys(um.kosong).sort(), lama: Object.keys(um.lama).sort() }, jpLama: jpPerluDicek_(per), pajak: pajak, setujuOwner: settingYa_('GAJI_SETUJU_OWNER'), bolehTerbit: bolehTerbit_(ctx.me), pemutus: pemutusGaji_(ctx.me) };
    } },
    'gaji.detail': { roles: ROLE_GAJI, fn: function (ctx, p) {
      wajibModul_('GAJI'); var per = periodeGaji_(p.periode), k = karyawanGaji_(ctx.me, p.id_karyawan), s = DB.get('Slip_Gaji', k.id + '_' + per.id);
      return { karyawan: { id: k.id, nama: k.nama, nik: k.nik, jabatan: k.jabatan || '', departemen: namaRef_('Departemen', k.id_departemen), masuk: String(k.tanggal_masuk || '').slice(0, 10), keluar: String(k.tanggal_keluar || '').slice(0, 10) }, komponen: komponenGaji_(k, per.id), slip: s ? slipLengkap_(s, k) : null, periode: per.id, nama: namaPeriode_(per.id), pajak: settingYa_('PPH21_AKTIF'), umk: k.status_kerja === 'Magang' ? null : umkKaryawan_(k, per.id.slice(0, 4)), cabang: namaRef_('Cabang', k.id_cabang), hariSebulan: polaMinggu_(k, per.sampai) === 6 ? 25 : 21, magang: k.status_kerja === 'Magang',
        riwayat: versiGaji_(k.id).map(function (r) { return { berlaku: String(r.berlaku || ''), jenis: r.jenis === 'harian' ? 'harian' : 'bulanan', pokok: Math.round(num_(r.gaji_pokok)), tetap: jumlahDaftar_(daftarNominal_(r.tunjangan_tetap)) }; }).reverse() };
    } },
    'gaji.komponenSimpan': { tulis: true, roles: ROLE_GAJI, fn: function (ctx, p) {
      wajibModul_('GAJI'); var k = karyawanGaji_(ctx.me, p.id_karyawan); wajibBukanSendiri_(ctx.me, k); var kini = tanggal_().slice(0, 7), berlaku = String(p.berlaku || kini);
      wajib_(POLA_PERIODE.test(berlaku) && Math.abs(selisihBulan_(kini, berlaku)) <= 24, 'Periode mulai berlaku tidak valid.', { berlaku: 'Pilih bulan.' });
      var lama = komponenGaji_(k, berlaku), pokok = Math.round(num_(p.gaji_pokok)), ptkp = String(p.ptkp || ''); wajib_(pokok >= 0 && pokok <= 1e10, 'Nominal upah tidak valid.', { gaji_pokok: 'Isi angka.' }); wajib_(!ptkp || PTKP_STATUS.indexOf(ptkp) > -1, 'Status PTKP tidak dikenal.', { ptkp: 'Pilih dari daftar.' });
      var isi = { jenis: p.jenis === 'harian' ? 'harian' : 'bulanan', gaji_pokok: pokok, tunjangan_tetap: JSON.stringify(daftarNominal_(p.tetap)), tunjangan_harian: JSON.stringify(daftarNominal_(p.harian)), potongan_tetap: JSON.stringify(daftarNominal_(p.potongan)), bpjs: p.bpjs === false || p.bpjs === 'tidak' ? 'tidak' : 'ya', ptkp: ptkp,
        bank: teks_(p.bank, 40), no_rekening: teks_(p.no_rekening, 40).replace(/[^\d\-\s]/g, ''), nama_rekening: teks_(p.nama_rekening, 80) };
      if (p.pajak_awal !== undefined) isi.pajak_awal = pajakAwal_(p.pajak_awal);
      simpanKomponen_(k, isi, berlaku, !!p.koreksi);
      var kg = komponenGaji_(k, berlaku); audit_(ctx, 'gaji.komponenSimpan', 'Komponen_Gaji', k.id, lama ? { karyawan: k.nama, gaji_pokok: lama.gaji_pokok, tetap: jumlahDaftar_(lama.tetap) } : null, { karyawan: k.nama, berlaku: berlaku, jenis: kg.jenis, gaji_pokok: kg.gaji_pokok, tetap: jumlahDaftar_(kg.tetap) });
      return { pesan: 'Data gaji ' + k.nama + ' tersimpan' + (lama && !p.koreksi && lama.gaji_pokok !== kg.gaji_pokok ? ', berlaku mulai gaji ' + namaPeriode_(berlaku) : '') + '.' };
    } },
    /* isi banyak sekaligus dari CSV: nik, jenis_upah, gaji_pokok, tunjangan_tetap, uang_harian, ptkp, bank, no_rekening, nama_rekening, bruto_/iuran_/pph_sebelumnya */
    'gaji.impor': { tulis: true, roles: ROLE_GAJI, fn: function (ctx, p) {
      wajibModul_('GAJI'); var peta = {}, h = { tersimpan: 0, galat: [] }, me = ctx.me, lingkup = cakupan_(me), berlaku = POLA_PERIODE.test(String(p.berlaku || '')) ? String(p.berlaku) : tanggal_().slice(0, 7); DB.all('Karyawan').forEach(function (k) { peta[String(k.nik).toLowerCase()] = k; });
      (Array.isArray(p.rows) ? p.rows.slice(0, 1000) : []).forEach(function (r, i) {
        var k = peta[String(r.nik || '').trim().toLowerCase()], angka = function (v) { return Math.round(num_(String(v === undefined ? '' : v).replace(/[^\d]/g, ''))); }, pokok = angka(r.gaji_pokok), ptkp = String(r.ptkp || '').toUpperCase().replace(/\s/g, ''), tolak = function (t) { h.galat.push('Baris ' + (i + 2) + ': ' + t); };
        if (!k || !lingkup(k)) return tolak('NIK "' + teks_(r.nik, 30) + '" tidak ditemukan.');
        if (gajiSendiri_(me, k.id)) return tolak('gaji Anda sendiri diatur Owner atau Super Admin.');
        if (!pokok) return tolak('gaji pokok kosong.');
        if (ptkp && !/\//.test(ptkp)) ptkp = ptkp.replace(/^(TK|K)-?(\d)$/, '$1/$2'); if (ptkp && PTKP_STATUS.indexOf(ptkp) < 0) return tolak('status PTKP "' + teks_(r.ptkp, 12) + '" tidak dikenal. Contoh: TK/0 atau K/1.');
        var isi = { gaji_pokok: pokok }; if (/^(harian|bulanan)$/i.test(String(r.jenis_upah || '').trim())) isi.jenis = String(r.jenis_upah).trim().toLowerCase(); if (ptkp) isi.ptkp = ptkp;
        if (r.tunjangan_tetap !== undefined) isi.tunjangan_tetap = JSON.stringify(daftarNominal_([{ n: 'Tunjangan tetap', j: angka(r.tunjangan_tetap) }]));
        if (r.uang_harian !== undefined) isi.tunjangan_harian = JSON.stringify(daftarNominal_([{ n: 'Uang makan dan transport', j: angka(r.uang_harian) }]));
        ['bank', 'no_rekening', 'nama_rekening'].forEach(function (c) { if (r[c] !== undefined && String(r[c]).trim()) isi[c] = teks_(r[c], 80); });
        if (angka(r.bruto_sebelumnya) && berlaku.slice(5) !== '01') isi.pajak_awal = pajakAwal_({ th: +berlaku.slice(0, 4), s: +berlaku.slice(5) - 1, b: angka(r.bruto_sebelumnya), i: angka(r.iuran_sebelumnya), p: angka(r.pph_sebelumnya) });
        simpanKomponen_(k, isi, berlaku); h.tersimpan++;
      });
      if (h.tersimpan) audit_(ctx, 'gaji.impor', 'Komponen_Gaji', '', null, { jumlah: h.tersimpan, berlaku: berlaku }); h.galat = h.galat.slice(0, 30); return h;
    } },
    'gaji.hitung': { tulis: true, roles: ROLE_GAJI, fn: function (ctx, p) {
      wajibModul_('GAJI'); var per = periodeGaji_(p.periode), ids = Array.isArray(p.ids) && p.ids.length ? p.ids : null, h = { dihitung: 0, kosong: 0, terbit: 0 };
      wajib_(per.dari <= tanggal_(), 'Periode ' + namaPeriode_(per.id) + ' belum dimulai.');
      var orang = orangGaji_(ctx.me, per).filter(function (k) { return !ids || ids.indexOf(k.id) > -1; }), kx = konteksGaji_(per, petaId_(orang));
      orang.forEach(function (k) {
        var kg = komponenGaji_(k, per.id), ada = DB.get('Slip_Gaji', k.id + '_' + per.id);
        if (!kg || !kg.gaji_pokok) { h.kosong++; return; } if (ada && ada.status === 'terbit') { h.terbit++; return; }
        simpanSlip_(ctx, k, per, hitungSlip_(k, per, kx, ada ? parseJson_(ada.rincian, {}).manual : [])); h.dihitung++;
      });
      wajib_(h.dihitung > 0 || h.terbit > 0, 'Belum ada karyawan yang data gajinya terisi.');
      audit_(ctx, 'gaji.hitung', 'Slip_Gaji', per.id, null, h); return h;
    } },
    'gaji.simpanSlip': { tulis: true, roles: ROLE_GAJI, fn: function (ctx, p) {
      wajibModul_('GAJI'); var per = periodeGaji_(p.periode), k = karyawanGaji_(ctx.me, p.id_karyawan), kg = komponenGaji_(k, per.id), ada = DB.get('Slip_Gaji', k.id + '_' + per.id), set = {}; wajibBukanSendiri_(ctx.me, k); set[k.id] = 1;
      wajib_(kg && kg.gaji_pokok, 'Isi data gaji karyawan ini lebih dulu.'); wajib_(!ada || ada.status !== 'terbit', 'Slip ini sudah terbit. Tarik dulu sebelum mengubahnya.');
      var hs = hitungSlip_(k, per, konteksGaji_(per, set), p.manual); simpanSlip_(ctx, k, per, hs, teks_(p.catatan, 300));
      audit_(ctx, 'gaji.simpanSlip', 'Slip_Gaji', hs.id, ada ? { bersih: num_(ada.bersih) } : null, { karyawan: k.nama, bersih: hs.bersih, tambahan: hs.rincian.manual.length }); return { pesan: 'Slip ' + k.nama + ' diperbarui.', bersih: hs.bersih };
    } },
    /* bonus, kasbon, komisi, ... untuk banyak orang: [{nik, jenis: tambah|potong, keterangan, nominal}]. Nama yang sama pada orang yang sama diganti, bukan ditumpuk. */
    'gaji.imporTambahan': { tulis: true, roles: ROLE_GAJI, fn: function (ctx, p) {
      wajibModul_('GAJI'); var me = ctx.me, per = periodeGaji_(p.periode), h = { tersimpan: 0, orang: 0, galat: [] }, peta = {}, isi = {}, lingkup = cakupan_(me); wajib_(per.dari <= tanggal_(), 'Periode ' + namaPeriode_(per.id) + ' belum dimulai.');
      orangGaji_(me, per).forEach(function (k) { peta[String(k.nik).toLowerCase()] = k; });
      (Array.isArray(p.rows) ? p.rows.slice(0, 2000) : []).forEach(function (r, i) {
        var k = peta[String(r.nik || '').trim().toLowerCase()], j = Math.round(num_(String(r.nominal === undefined ? '' : r.nominal).replace(/[^\d]/g, ''))), n = teks_(r.keterangan, 60), jenis = String(r.jenis || '').trim().toLowerCase(), t = /^(-|potong|potongan|kurang)/.test(jenis) ? '-' : /^(\+|tambah|tambahan|bonus|)$/.test(jenis) ? '+' : '', tolak = function (x) { h.galat.push('Baris ' + (i + 2) + ': ' + x); };
        if (!k || !lingkup(k)) return tolak('NIK "' + teks_(r.nik, 30) + '" tidak ada di daftar gaji ' + namaPeriode_(per.id) + '.'); if (gajiSendiri_(me, k.id)) return tolak('gaji Anda sendiri diatur Owner atau Super Admin.');
        if (!t) return tolak('jenis harus tambah atau potong.'); if (!n || !j) return tolak('keterangan atau nominal kosong.');
        var kg = komponenGaji_(k, per.id), s = DB.get('Slip_Gaji', k.id + '_' + per.id); if (!kg || !kg.gaji_pokok) return tolak('data gaji ' + k.nama + ' belum diisi.'); if (s && s.status === 'terbit') return tolak('slip ' + k.nama + ' sudah terbit.');
        (isi[k.id] = isi[k.id] || []).push({ n: n, j: j, t: t }); h.tersimpan++;
      });
      var ids = Object.keys(isi), kx = ids.length ? konteksGaji_(per, isi) : null;
      ids.forEach(function (id) {
        var k = DB.get('Karyawan', id), s = DB.get('Slip_Gaji', id + '_' + per.id), kunci = function (x) { return x.t + String(x.n).toLowerCase(); }, baru = {}; isi[id].forEach(function (x) { baru[kunci(x)] = 1; });
        simpanSlip_(ctx, k, per, hitungSlip_(k, per, kx, (s ? parseJson_(s.rincian, {}).manual || [] : []).filter(function (x) { return !baru[kunci(x)]; }).concat(isi[id]))); h.orang++;
      });
      if (h.orang) audit_(ctx, 'gaji.imporTambahan', 'Slip_Gaji', per.id, null, { orang: h.orang, baris: h.tersimpan }); h.galat = h.galat.slice(0, 30); return h;
    } },
    /* daftar THR; dengan ids = masukkan ke slip periode ini. terpisah = uangnya sudah ditransfer sebelum hari raya: tetap tercatat (dan kena pajak) di slip, tetapi tidak dibayar dua kali. */
    'gaji.thr': { roles: ROLE_GAJI, fn: function (ctx, p) {
      wajibModul_('GAJI'); var per = periodeGaji_(p.periode), tgl = String(p.tanggal || ''); wajib_(tglValid_(tgl), 'Isi tanggal hari raya.', { tanggal: 'Wajib diisi.' });
      return { tanggal: tgl, daftar: orangGaji_(ctx.me, per).filter(function (k) { if (k.role === 'OWNER') return false; var keluar = String(k.tanggal_keluar || '').slice(0, 10); return !keluar || keluar >= tgl || (k.status_kerja === 'Tetap' && keluar >= tambahHari_(tgl, -30)); }).map(function (k) { var o = hitungThr_(k, per, tgl), s = DB.get('Slip_Gaji', k.id + '_' + per.id); o.terbit = !!s && s.status === 'terbit'; return o; }).sort(function (a, b) { return a.nama < b.nama ? -1 : 1; }) };
    } },
    'gaji.thrSimpan': { tulis: true, roles: ROLE_GAJI, fn: function (ctx, p) {
      wajibModul_('GAJI'); var per = periodeGaji_(p.periode), tgl = String(p.tanggal || ''), set = {}, h = { orang: 0, total: 0, dilewati: 0 }; wajib_(tglValid_(tgl), 'Isi tanggal hari raya.', { tanggal: 'Wajib diisi.' }); wajib_(per.dari <= tanggal_(), 'Periode ' + namaPeriode_(per.id) + ' belum dimulai.');
      (Array.isArray(p.ids) ? p.ids.slice(0, 1000) : []).forEach(function (x) { set[x] = 1; }); var kx = konteksGaji_(per, set);
      orangGaji_(ctx.me, per).forEach(function (k) {
        if (!set[k.id]) return; var s = DB.get('Slip_Gaji', k.id + '_' + per.id), o = hitungThr_(k, per, tgl); if (gajiSendiri_(ctx.me, k.id) || !o.thr || (s && s.status === 'terbit')) { h.dilewati++; return; }
        var m = (s ? parseJson_(s.rincian, {}).manual || [] : []).filter(function (x) { return x.k !== 'thr' && x.k !== 'thr_bayar'; }); m.push({ n: 'Tunjangan Hari Raya', j: o.thr, t: '+', k: 'thr' }); if (p.terpisah) m.push({ n: 'THR sudah ditransfer', j: o.thr, t: '-', k: 'thr_bayar' });
        simpanSlip_(ctx, k, per, hitungSlip_(k, per, kx, m)); h.orang++; h.total += o.thr;
      });
      wajib_(h.orang > 0, 'Tidak ada THR yang bisa dimasukkan ke slip.'); audit_(ctx, 'gaji.thr', 'Slip_Gaji', per.id, null, { tanggal: tgl, orang: h.orang, total: h.total, terpisah: !!p.terpisah }); return h;
    } },
    /* uang kompensasi kontrak yang berakhir; pilih = ['id|ke'] dari daftar gaji.kompensasi. terpisah = uangnya sudah ditransfer saat kontrak berakhir */
    'gaji.kompensasi': { roles: ROLE_GAJI, fn: function (ctx, p) { wajibModul_('GAJI'); var per = periodeGaji_(p.periode); return { periode: per.id, dari: per.dari, sampai: per.sampai, daftar: daftarKompensasi_(ctx.me, per) }; } },
    'gaji.kompensasiSimpan': { tulis: true, roles: ROLE_GAJI, fn: function (ctx, p) {
      wajibModul_('GAJI'); var per = periodeGaji_(p.periode), pilih = {}, orang = {}, h = { orang: 0, total: 0, dilewati: 0 }; wajib_(per.dari <= tanggal_(), 'Periode ' + namaPeriode_(per.id) + ' belum dimulai.');
      (Array.isArray(p.pilih) ? p.pilih.slice(0, 1000) : []).forEach(function (x) { pilih[x] = 1; });
      daftarKompensasi_(ctx.me, per).forEach(function (o) { if (!pilih[o.kunci]) return; if (!o.jumlah || o.terbit || gajiSendiri_(ctx.me, o.id) || (o.slip && o.slip !== per.id)) { h.dilewati++; return; } (orang[o.id] = orang[o.id] || []).push(o); });
      var kx = konteksGaji_(per, orang);
      Object.keys(orang).forEach(function (id) {
        var k = DB.get('Karyawan', id), s = DB.get('Slip_Gaji', id + '_' + per.id), m = s ? parseJson_(s.rincian, {}).manual || [] : [], kg = komponenGaji_(k, per.id); if (!kg || !kg.gaji_pokok) { h.dilewati++; return; }
        orang[id].forEach(function (o) {
          m = m.filter(function (x) { return !(/^kompensasi/.test(x.k || '') && x.m && x.m <= o.selesai && x.s >= o.mulai); }); m.push({ n: 'Uang kompensasi kontrak', j: o.jumlah, t: '+', k: 'kompensasi', m: o.mulai, s: o.selesai });
          if (p.terpisah) m.push({ n: 'Kompensasi sudah ditransfer', j: o.jumlah, t: '-', k: 'kompensasi_bayar', m: o.mulai, s: o.selesai }); h.total += o.jumlah;
        });
        simpanSlip_(ctx, k, per, hitungSlip_(k, per, kx, m)); h.orang++;
      });
      wajib_(h.orang > 0, 'Tidak ada uang kompensasi yang bisa dimasukkan ke slip.'); audit_(ctx, 'gaji.kompensasi', 'Slip_Gaji', per.id, null, { orang: h.orang, total: h.total, terpisah: !!p.terpisah }); return h;
    } },
    'gaji.ajukan': { tulis: true, roles: ROLE_GAJI, fn: function (ctx, p) { return majukanSlip_(ctx, p, false); } },
    'gaji.terbit': { tulis: true, roles: ROLE_GAJI, fn: function (ctx, p) { wajib_(bolehTerbit_(ctx.me), 'Slip gaji terbit setelah disetujui Owner. Ajukan dulu ke Owner.'); return majukanSlip_(ctx, p, true); } },
    'gaji.kembalikan': { tulis: true, roles: ['SUPERADMIN', 'OWNER'], fn: function (ctx, p) {
      wajibModul_('GAJI'); var per = periodeGaji_(p.periode), catatan = teks_(p.catatan, 300), n = 0, lingkup = cakupan_(ctx.me), pengaju = {}; wajib_(catatan.length >= 3, 'Tuliskan yang perlu diperbaiki.', { catatan: 'Wajib diisi.' });
      (Array.isArray(p.ids) ? p.ids.slice(0, 1000) : []).forEach(function (id) { var s = DB.get('Slip_Gaji', id + '_' + per.id); if (!s || s.status !== 'diajukan' || !lingkup(DB.get('Karyawan', id))) return; DB.update('Slip_Gaji', s.id, { status: 'draf', catatan_owner: catatan }); if (s.diajukan_oleh) pengaju[s.diajukan_oleh] = (pengaju[s.diajukan_oleh] || 0) + 1; n++; });
      wajib_(n > 0, 'Tidak ada slip yang sedang diajukan.'); Object.keys(pengaju).forEach(function (id) { var o = DB.get('Karyawan', id); if (o && o.id !== ctx.me.id) kirimNotif_('GAJI_DIKEMBALIKAN', [{ penerima: penerimaDari_(o), vars: { periode: namaPeriode_(per.id), jumlah: pengaju[id], catatan: catatan }, refId: per.id }]); });
      audit_(ctx, 'gaji.kembalikan', 'Slip_Gaji', per.id, null, { jumlah: n, catatan: catatan }); return { jumlah: n };
    } },
    'gaji.tarik': { tulis: true, roles: ROLE_GAJI, fn: function (ctx, p) {
      wajibModul_('GAJI'); var per = periodeGaji_(p.periode), k = karyawanGaji_(ctx.me, p.id_karyawan), s = DB.get('Slip_Gaji', k.id + '_' + per.id), alasan = teks_(p.alasan, 200); wajibBukanSendiri_(ctx.me, k);
      wajib_(s && s.status === 'terbit', 'Slip ini belum terbit.'); wajib_(alasan.length >= 3, 'Tuliskan alasan penarikan.', { catatan: 'Wajib diisi.' });
      var pakai = DB.all('Slip_Gaji').filter(function (x) { return x.id_karyawan === k.id && x.status === 'terbit' && x.periode > per.id && (parseJson_(x.rincian, {}).susulan || []).some(function (y) { return y.p === per.id; }); })[0];
      wajib_(!pakai, 'Koreksi untuk ' + namaPeriode_(per.id) + ' sudah dibayar di slip ' + (pakai ? namaPeriode_(pakai.periode) : '') + '. Tarik slip itu lebih dulu.');
      DB.update('Slip_Gaji', s.id, { status: 'draf', terbit_pada: '', dilihat_pada: '', disetujui_oleh: '' });
      DB.all('Klaim').filter(function (x) { return x.id_slip === s.id && x.status === 'dibayar'; }).forEach(function (x) { DB.update('Klaim', x.id, { status: 'disetujui', dibayar_pada: '', cara_bayar: '', id_slip: '' }); DB.insert('Riwayat_Persetujuan', [{ id_pengajuan: x.id, tahap: 9, id_penyetuju: ctx.me.id, keputusan: 'slip ditarik', waktu: waktu_(), catatan: alasan }]); });
      batalCicilan_(s.id, ctx.me.id);
      audit_(ctx, 'gaji.tarik', 'Slip_Gaji', s.id, { status: 'terbit' }, { status: 'draf', alasan: alasan }); return { pesan: 'Slip ' + k.nama + ' ditarik. Karyawan tidak bisa melihatnya sampai diterbitkan lagi.' };
    } },
    /* rekap per komponen: kolom = tiap pendapatan, potongan, dan iuran bagian perusahaan */
    'gaji.rekap': { roles: ROLE_GAJI, fn: function (ctx, p) {
      wajibModul_('GAJI'); var per = periodeGaji_(p.periode), kol = {}, URUT = ['pokok', 'sakit', 'tetap', 'harian', 'lembur', 'susulan', 'klaim', 'thr', 'kompensasi', 'manual', 'pph_kembali', 'alpa', 'izin', 'telat', 'pinjaman', 'bpjs_kes', 'bpjs_jht', 'bpjs_jp', 'bpjs_jkk', 'bpjs_jkm', 'pph', 'thr_bayar', 'kompensasi_bayar'];
      var baris = orangGaji_(ctx.me, per).map(function (k) {
        var s = DB.get('Slip_Gaji', k.id + '_' + per.id); if (!s) return null; var r = parseJson_(s.rincian, {}), o = { nik: k.nik, nama: k.nama, departemen: namaRef_('Departemen', k.id_departemen), ptkp: r.pajak ? r.pajak.st : '', bruto: r.pajak ? r.pajak.bruto : 0, status: s.status, pendapatan: num_(s.pendapatan), potongan: num_(s.potongan), bersih: num_(s.bersih), n: {} };
        [['masuk', '+'], ['potong', '-'], ['perusahaan', 'p']].forEach(function (g) { (r[g[0]] || []).forEach(function (x) { var nama = x.k === 'pokok' ? 'Gaji pokok / upah harian' : x.k === 'susulan' ? 'Koreksi bulan lalu' : x.n, id = g[1] + x.k + '|' + nama.toLowerCase(); if (!kol[id]) kol[id] = { id: id, n: nama, g: g[1], u: URUT.indexOf(x.k), j: 0, orang: 0 }; kol[id].j += x.j; kol[id].orang++; o.n[id] = (o.n[id] || 0) + x.j; }); }); return o;
      }).filter(Boolean).sort(function (a, b) { return a.nama < b.nama ? -1 : 1; });
      return { periode: per.id, nama: namaPeriode_(per.id), dari: per.dari, sampai: per.sampai, baris: baris, kolom: Object.keys(kol).map(function (x) { return kol[x]; }).sort(function (a, b) { return '+-p'.indexOf(a.g) - '+-p'.indexOf(b.g) || a.u - b.u || (a.n < b.n ? -1 : 1); }) };
    } },
    'slip.saya': { fn: function (ctx) {
      wajibModul_('GAJI');
      return { daftar: DB.all('Slip_Gaji').filter(function (s) { return s.id_karyawan === ctx.me.id && s.status === 'terbit'; }).sort(function (a, b) { return a.periode < b.periode ? 1 : -1; }).slice(0, 36).map(function (s) { return { id: s.id, periode: s.periode, nama: namaPeriode_(s.periode), bersih: num_(s.bersih), terbit: s.terbit_pada, dilihat: s.dilihat_pada || '' }; }) };
    } },
    'slip.detail': { fn: function (ctx, p) {
      wajibModul_('GAJI'); var s = DB.get('Slip_Gaji', p.id); wajib_(s && s.id_karyawan === ctx.me.id && s.status === 'terbit', 'Slip gaji tidak ditemukan.');
      if (!s.dilihat_pada) { kunci_(function () { DB.update('Slip_Gaji', p.id, { dilihat_pada: waktu_() }); }); s = DB.get('Slip_Gaji', p.id); }
      return slipLengkap_(s, DB.get('Karyawan', ctx.me.id), 'karyawan');
    } }
  };
}
/** penghasilan & pajak tahun berjalan sebelum memakai aplikasi: {th: tahun, s: sampai bulan, b: bruto, i: iuran JHT+JP, p: PPh dipotong} → JSON atau '' */
function pajakAwal_(a) {
  a = a || {}; var o = { th: Math.round(num_(a.th)), s: Math.round(num_(a.s)), b: Math.round(num_(a.b)), i: Math.round(num_(a.i)), p: Math.round(num_(a.p)) };
  return o.th >= 2020 && o.th <= 2100 && o.s >= 1 && o.s <= 11 && o.b > 0 && o.b <= 1e11 && o.i >= 0 && o.p >= 0 ? JSON.stringify(o) : '';
}

/* ---------- Data contoh ----------
 * isiContohOperasional(): menambah contoh izin per jam, kunjungan, klaim biaya, dan gaji untuk karyawan contoh yang SUDAH ada.
 * Jalankan dari editor bila data contoh Anda dibuat sebelum versi 1.3.0. Aman diulang. Ikut terhapus oleh hapusDataContoh(). */
function isiContohOperasional() {
  pastikanSkema_(); var h = '';
  kunci_(function () { h = contohOperasional_(Date.now()); });
  Logger.log('✅ Contoh: ' + h); return h;
}
function contohOperasional_(now) {
  var orang = DB.all('Karyawan').filter(penandaContoh_), byNama = {}, idc = {}; orang.forEach(function (k) { byNama[k.nama] = k; idc[k.id] = 1; });
  if (!orang.length) return 'belum ada karyawan contoh. Jalankan isiDataContoh() dulu.';
  if (DB.all('Komponen_Gaji').some(function (r) { return idc[r.id]; })) return 'kunjungan, klaim, dan gaji contoh sudah ada.';
  var acak = prngContoh_(20261229), antara = function (a, b) { return a + Math.floor(acak() * (b - a + 1)); }, pilih = function (x) { return x[Math.floor(acak() * x.length)]; };
  var hariIni = tanggal_(ZONA_DEFAULT, new Date(now)), libur = setLibur_(), hit = { jam: 0, kunjungan: 0, klaim: 0, gaji: 0, slip: 0 };
  var wkt = function (ts) { return fmt_(new Date(ts), ZONA_DEFAULT, 'yyyy-MM-dd HH:mm:ss'); }, owner = orang.filter(function (k) { return k.role === 'OWNER'; })[0], hrd = orang.filter(function (k) { return k.role === 'HRD'; })[0];
  var folder = (function () { var root = DriveApp.getFolderById(prop_('FOLDER_ROOT')), it = root.getFoldersByName('Foto Contoh'); while (it.hasNext()) { var f = it.next(); if (!f.isTrashed()) return f; } return root.createFolder('Foto Contoh'); })();
  var gambar = function (svg, nama) { return folder.createFile(Utilities.newBlob(svg, 'image/svg+xml', nama)).getId(); };
  var riwayat = [], catat = function (id, tahap, oleh, kep, w, cat) { riwayat.push({ id_pengajuan: id, tahap: tahap, id_penyetuju: oleh.id, keputusan: kep, waktu: w, catatan: cat || '' }); };
  var atasan = function (k) { return managerDari_(k) || hrd || owner; };

  // 1) izin per jam: dua yang disetujui menutup jam terlambat yang memang terekam, dua masih menunggu
  var telat = {}; [tabAbsensi_(hariIni), tabAbsensi_(tambahBulan_(hariIni, -1))].forEach(function (t) { DB.all(t).forEach(function (r) { if (idc[r.id_karyawan] && r.jenis === 'masuk' && r.status === 'terlambat' && r.tanggal < hariIni) (telat[r.id_karyawan] = telat[r.id_karyawan] || []).push(r); }); });
  var ajukanJam = function (k, tgl, jm, js, kat, alasan, status) {
    var j = jadwalPada_(k, tgl, libur), r = rentangIzinJam_(k, tgl, jm, js, j), a = atasan(k), buat = Math.min(epochDari_(tambahHari_(tgl, -1), '15:' + antara(10, 50), ZONA_DEFAULT), now - antara(20, 200) * 60000), putus = wkt(buat + antara(15, 90) * 60000 > now ? now : buat + antara(15, 90) * 60000);
    var p = DB.insert('Pengajuan', [{ id_karyawan: k.id, jenis: 'jam', kategori: kat, tanggal_mulai: tgl, tanggal_selesai: tgl, jam_mulai: jm, jam_selesai: js, durasi: Math.round((r.t2 - r.t1) / 36000) / 100, alasan: alasan, lampiran: '', status: status, tahap: 1, id_penyetuju: a.id,
      tanggal_keputusan: status === 'menunggu' ? '' : putus, catatan_penyetuju: '', created_at: wkt(buat), updated_at: wkt(buat) }])[0];
    catat(p.id, 0, k, 'diajukan', wkt(buat)); if (status === 'disetujui') { catat(p.id, 1, a, 'disetujui', putus); nilaiUlangHari_(k, tgl); } hit.jam++;
  };
  ['Andi Pratama', 'Yoga Saputra', 'Intan Permata', 'Budi Santoso'].forEach(function (n) {
    var k = byNama[n], r = k && (telat[k.id] || []).sort(function (a, b) { return num_(b.ts) - num_(a.ts); })[0]; if (!r || hit.jam >= 2) return;
    var j = jadwalPada_(k, r.tanggal, libur); if (!j.ada || j.lintas) return;
    ajukanJam(k, r.tanggal, j.jam_masuk, menitKeJam_(Math.ceil((jamMenit_(String(r.waktu_server).slice(11, 16)) + 1) / 30) * 30), pilih(['Berobat', 'Keperluan keluarga']), pilih(['Kontrol ke dokter gigi sebelum masuk kantor', 'Mengantar anak ke sekolah baru']), 'disetujui');
  });
  var kerjaBerikut = function (k, n) { var t = hariIni; for (var i = 0; i < 20; i++) { t = tambahHari_(t, 1); if (jadwalPada_(k, t, libur).kerja && !DB.all('Pengajuan').some(function (x) { return x.id_karyawan === k.id && x.tanggal_mulai <= t && x.tanggal_selesai >= t; }) && --n < 1) return t; } return t; };
  [['Putri Anggraini', 1, '08:00', '12:30', 'Keperluan pribadi', 'Mengurus paspor, masuk setelah istirahat siang'], ['Nur Aisyah', 2, '15:00', '17:00', 'Keperluan keluarga', 'Menjemput orang tua di stasiun']].forEach(function (x) { var k = byNama[x[0]]; if (k) ajukanJam(k, kerjaBerikut(k, x[1]), x[2], x[3], x[4], x[5], 'menunggu'); });

  // 2) kunjungan klien: dua sales memakai penanda karyawan lapangan
  var KLIEN = [['Toko Sumber Rezeki', 'Penawaran produk baru', 'Tertarik, minta contoh barang minggu depan.'], ['Minimarket Berkah', 'Cek stok dan rak pajangan', 'Stok menipis, pesan ulang 20 dus.'], ['Apotek Sehat Selalu', 'Tagihan bulan lalu', 'Pembayaran dijanjikan tanggal 5.'], ['Koperasi Karya Mandiri', 'Presentasi kerja sama', 'Pengurus akan rapat dulu, dihubungi lagi hari Kamis.'], ['Warung Bu Tini', 'Antar brosur dan daftar harga', 'Brosur diterima, belum ada pesanan.'], ['Bengkel Jaya Motor', 'Keluhan barang rusak', 'Dua barang ditukar, pelanggan puas.']];
  ['Yoga Saputra', 'Agus Setiawan'].forEach(function (n) { var k = byNama[n]; if (k && String(k.penanda).indexOf('LAPANGAN') < 0) DB.update('Karyawan', k.id, { penanda: k.penanda + ',LAPANGAN' }); });
  var fotoLokasi = gambar(lokasiContoh_(), 'lokasi-contoh.svg'), terakhir = {};
  var kunjung = function (k, tgl, jam, lama, ke, status) {
    var c = cabangKaryawan_(k), x = KLIEN[ke % KLIEN.length], ts = epochDari_(tgl, jam, ZONA_DEFAULT), sudut = acak() * 6.283, jr = antara(900, 6500), la = Math.round((+c.lat + jr * Math.cos(sudut) / 111320) * 1e6) / 1e6, lo = Math.round((+c.lng + jr * Math.sin(sudut) / (111320 * Math.cos(+c.lat * Math.PI / 180))) * 1e6) / 1e6, sl = ts + lama * 60000, tutup = status === 'selesai';
    terakhir[k.id] = DB.insert('Kunjungan', [{ id_karyawan: k.id, tanggal: tgl, klien: x[0], tujuan: x[1], waktu_mulai: wkt(ts), ts_mulai: ts, lat_mulai: la, lng_mulai: lo, akurasi_mulai: antara(6, 28), foto: fotoLokasi, waktu_selesai: tutup ? wkt(sl) : '', ts_selesai: tutup ? sl : '',
      lat_selesai: tutup ? la + antara(-3, 3) / 1e5 : '', lng_selesai: tutup ? lo + antara(-3, 3) / 1e5 : '', akurasi_selesai: tutup ? antara(6, 28) : '', hasil: tutup ? x[2] : '', status: status, catatan: '', created_at: wkt(ts), updated_at: wkt(tutup ? sl : ts) }])[0]; hit.kunjungan++; return terakhir[k.id];
  };
  [['Yoga Saputra', 12, 2], ['Agus Setiawan', 12, 2], ['Budi Santoso', 10, 1]].forEach(function (s, u) {
    var k = byNama[s[0]], ke = u * 2, lupa = u === 0, hadir = 0; if (!k) return;
    for (var h = s[1]; h >= 1; h--) { var t = tambahHari_(hariIni, -h); if (!jadwalPada_(k, t, libur).kerja) continue;
      if (!DB.all(tabAbsensi_(t)).some(function (r) { return r.id_karyawan === k.id && r.tanggal === t && r.jenis === 'masuk'; }) || (s[2] === 1 && hadir++ % 3)) continue;   // bukan sales: tiap tiga hari hadir
      kunjung(k, t, '10:' + antara(10, 45), antara(25, 70), ke++, 'selesai'); if (s[2] > 1) { var st = lupa && h <= 4 ? 'berjalan' : 'selesai'; if (st === 'berjalan') lupa = false; kunjung(k, t, '14:' + antara(10, 45), antara(25, 70), ke++, st); } }
  });
  var agus = byNama['Agus Setiawan'], menitNow = jamMenit_(fmt_(new Date(now), ZONA_DEFAULT, 'HH:mm'));
  if (agus && jadwalPada_(agus, hariIni, libur).kerja && menitNow >= 570 && menitNow <= 1020) kunjung(agus, hariIni, menitKeJam_(menitNow - 35), 0, 3, 'berjalan');

  // 3) data gaji semua karyawan contoh (rekening jelas bertanda contoh), kecuali satu karyawan baru yang sengaja belum diisi
  if (prop_('DEMO_MODE') === '1') [['BPJS_KES_PERSEN', '1'], ['BPJS_JHT_PERSEN', '2'], ['BPJS_JP_PERSEN', '1'], ['BPJS_JP_BATAS', '11086300'], ['BPJS_KES_PERUSAHAAN', '4'], ['BPJS_JHT_PERUSAHAAN', '3.7'], ['BPJS_JP_PERUSAHAAN', '2'], ['BPJS_JKK_PERSEN', '0.24'], ['BPJS_JKM_PERSEN', '0.3'], ['PPH21_AKTIF', 'ya']].forEach(function (x) { if (DB.get('Pengaturan', x[0])) DB.update('Pengaturan', x[0], { nilai: x[1] }); });
  if (prop_('DEMO_MODE') === '1') DB.all('Cabang').forEach(function (c) { var um = {}; um[hariIni.slice(0, 4)] = /Bandung/.test(c.nama) ? 4500000 : /Surabaya/.test(c.nama) ? 4900000 : 5100000; if (!c.upah_minimum) DB.update('Cabang', c.id, { upah_minimum: JSON.stringify(um) }); });   // angka contoh, bukan UMK sebenarnya
  // satu kontrak yang baru saja diperpanjang: kontrak lamanya berakhir bulan ini, jadi uang kompensasinya jatuh tempo
  var dk = byNama['Dimas Kurniawan'], putus = [tambahHari_(hariIni, -3), hariIni.slice(0, 7) + '-01'].sort().pop();
  if (dk && dk.status_kerja === 'Kontrak (PKWT)' && !dk.riwayat_kontrak && dk.akhir_kontrak > putus) DB.update('Karyawan', dk.id, { perpanjangan_ke: 2, mulai_kontrak: tambahHari_(putus, 1), riwayat_kontrak: JSON.stringify([{ ke: 1, m: tambahHari_(tambahBulan_(putus, -12), 1), s: putus }]) });
  var kini = hariIni.slice(0, 7), slipAwal = geserPeriode_(kini, -2), persen = settingAngka_;
  orang.forEach(function (k, i) {
    if (k.role === 'OWNER' || k.nama === 'Ujang Permana') return;
    var atas = k.role === 'MANAGER' || k.role === 'HRD', tengah = /Koordinator|Supervisor|Programmer|Sales/.test(k.jabatan), borongan = k.nama === 'Asep Kurnia', pokok = atas ? antara(110, 140) * 1e5 : tengah ? antara(68, 85) * 1e5 : antara(52, 62) * 1e5, ptkp = PTKP_STATUS[i * 5 % 8];
    var tetap = atas ? [{ n: 'Tunjangan jabatan', j: antara(15, 25) * 1e5 }] : tengah ? [{ n: 'Tunjangan keahlian', j: antara(5, 9) * 1e5 }] : [], makan = atas ? 60000 : 45000; if (borongan) pokok = 215000;
    if (k.nama === 'Maya Sari') pokok = 4600000; if (k.nama === 'Sri Wahyuni') { pokok = 4200000; tetap = [{ n: 'Tunjangan jabatan', j: 2000000 }]; }       // dua contoh yang ditandai: di bawah upah minimum, dan gaji pokok kurang dari 75%
    // penghasilan sebelum bulan slip pertama, supaya hitungan pajak bulan Desember lengkap
    var dasar = (borongan ? pokok * 25 : pokok) + jumlahDaftar_(tetap), sampaiBln = +slipAwal.slice(5) - 1, masukBln = String(k.tanggal_masuk).slice(0, 4) === slipAwal.slice(0, 4) ? +String(k.tanggal_masuk).slice(5, 7) : 1, n = sampaiBln - masukBln + 1, bruto = Math.round(dasar + makan * 20 + Math.min(dasar, 12e6) * persen('BPJS_KES_PERUSAHAAN') / 100 + dasar * (persen('BPJS_JKK_PERSEN') + persen('BPJS_JKM_PERSEN')) / 100);
    var awal = n > 0 ? pajakAwal_({ th: +slipAwal.slice(0, 4), s: sampaiBln, b: bruto * n, i: Math.round(dasar * persen('BPJS_JHT_PERSEN') / 100 + Math.min(dasar, settingAngka_('BPJS_JP_BATAS') || dasar) * persen('BPJS_JP_PERSEN') / 100) * n, p: Math.floor(bruto * tarifTer_(kategoriTer_(ptkp), bruto) / 10000) * n }) : '';
    var baris = { id: k.id, id_karyawan: k.id, berlaku: '', jenis: borongan ? 'harian' : 'bulanan', gaji_pokok: pokok, tunjangan_tetap: JSON.stringify(tetap), tunjangan_harian: JSON.stringify([{ n: 'Uang makan dan transport', j: makan }]), potongan_tetap: JSON.stringify(i % 7 === 3 ? [{ n: 'Cicilan koperasi', j: 250000, x: 10, m: slipAwal }] : []), bpjs: 'ya', ptkp: ptkp, pajak_awal: awal, bank: 'Bank Contoh', no_rekening: '000-' + ('000' + (i + 1)).slice(-3) + '-0000', nama_rekening: k.nama };
    DB.insert('Komponen_Gaji', k.nama === 'Dimas Kurniawan' ? [baris, Object.assign({}, baris, { id: k.id + '_' + kini, berlaku: kini, gaji_pokok: pokok + 6e5 })] : [baris]); hit.gaji++;       // satu contoh kenaikan gaji mulai bulan ini
  });

  var pinjaman = contohPinjaman_(now, slipAwal);                  // sebelum slip contoh dibuat, supaya cicilannya ikut dipotong

  // 4) klaim biaya
  var klaim = function (nama, lalu, kat, nominal, ket, status, opsi) {
    var k = byNama[nama]; if (!k) return null; opsi = opsi || {}; var a = atasan(k), tgl = tambahHari_(hariIni, -lalu), ts = Math.min(epochDari_(tgl, '18:' + antara(10, 50), ZONA_DEFAULT), now - antara(15, 120) * 60000), pw = wkt(Math.min(now, ts + antara(60, 900) * 60000));
    var x = DB.insert('Klaim', [{ id_karyawan: k.id, tanggal: tgl, kategori: kat, nominal: nominal, keterangan: ket, bukti: gambar(notaContoh_(kat, nominal, tgl), 'nota-contoh-' + (++hit.klaim) + '.svg'), id_kunjungan: opsi.kunjungan && terakhir[k.id] ? terakhir[k.id].id : '', status: status, tahap: 1, id_penyetuju: a.id,
      tanggal_keputusan: status === 'menunggu' ? '' : pw, catatan_penyetuju: opsi.catatan || '', dibayar_pada: '', cara_bayar: '', id_slip: '', created_at: wkt(ts), updated_at: wkt(ts) }])[0];
    catat(x.id, 0, k, 'diajukan', wkt(ts)); if (status !== 'menunggu') catat(x.id, 1, a, status, pw, opsi.catatan); return x;
  };

  // 5) slip dua bulan terakhir sudah terbit; bulan ini sengaja belum dihitung supaya bisa dicoba
  [2, 1].forEach(function (mundur) {
    if (mundur === 1) klaim('Budi Santoso', selisihHari_(hariIni.slice(0, 7) + '-01', hariIni) + 9, 'Transport', 96000, 'Taksi ke gudang mitra, pulang pergi', 'disetujui');   // ikut dibayar bersama slip bulan lalu
    var per = periodeGaji_(tambahBulan_(hariIni.slice(0, 7) + '-01', -mundur).slice(0, 7)), kx = { libur: libur, cuti: {}, jam: {}, rek: {}, rows: [], per: per }, hari = rentangTanggal_(per.dari, per.sampai);
    orang.forEach(function (k) {
      if (!komponenGaji_(k) || String(k.tanggal_masuk).slice(0, 10) > per.sampai) return;
      hari.forEach(function (t) { if (jadwalPada_(k, t, libur).kerja && acak() > 0.04) kx.rek[k.id + '|' + t] = { masuk: { status: 'valid', telat_menit: 0 }, pulang: null, lain: [] }; else if (jadwalPada_(k, t, libur).kerja) (kx.cuti[k.id] = kx.cuti[k.id] || []).push({ mulai: t, selesai: t, jenis: 'cuti', kategori: 'Tahunan' }); });
      var hs = hitungSlip_(k, per, kx, mundur === 1 && k.nama === 'Budi Santoso' ? [{ n: 'Bonus target', j: 350000, t: '+' }] : []), terbit = tambahHari_(per.sampai, mundur === 1 && per.sampai >= hariIni ? 0 : 1) + ' 09:' + antara(10, 40) + ':00';
      DB.insert('Slip_Gaji', [{ id: hs.id, id_karyawan: k.id, periode: per.id, dari: per.dari, sampai: per.sampai, status: 'terbit', pendapatan: hs.pendapatan, potongan: hs.potongan, bersih: hs.bersih, rincian: JSON.stringify(hs.rincian), catatan: '', dihitung_oleh: hrd ? hrd.id : '', dihitung_pada: terbit, diajukan_oleh: hrd ? hrd.id : '', diajukan_pada: terbit, disetujui_oleh: owner ? owner.id : '', catatan_owner: '', terbit_pada: terbit, dilihat_pada: acak() < 0.8 && k.nama !== 'Budi Santoso' ? terbit.slice(0, 10) + ' 12:' + antara(10, 59) + ':00' : '', created_at: terbit, updated_at: terbit }]); hit.slip++;
      hs.rincian.klaim.forEach(function (id) { DB.update('Klaim', id, { status: 'dibayar', dibayar_pada: terbit, cara_bayar: 'gaji', id_slip: hs.id }); catat(id, 9, hrd || owner, 'dibayar', terbit, 'Bersama slip gaji'); }); catatCicilan_(hs.rincian.pinjaman, k, per.id, hs.id, (hrd || owner).id, terbit, true);
    });
  });
  klaim('Budi Santoso', 5, 'Parkir dan tol', 42000, 'Parkir dan tol ke gudang Cakung', 'disetujui', { kunjungan: true }); klaim('Budi Santoso', 1, 'Makan', 128000, 'Makan siang bersama klien', 'menunggu');
  klaim('Yoga Saputra', 3, 'Bahan bakar', 185000, 'Bensin kunjungan pelanggan tiga hari', 'menunggu', { kunjungan: true }); klaim('Yoga Saputra', 9, 'Makan', 240000, 'Makan malam tim', 'ditolak', { catatan: 'Makan tim tidak termasuk biaya kunjungan.' });
  klaim('Agus Setiawan', 4, 'Transport', 76000, 'Ojek daring ke pelanggan', 'disetujui', { kunjungan: true }); klaim('Dimas Kurniawan', 6, 'Perlengkapan kerja', 415000, 'Kabel jaringan dan adaptor untuk ruang rapat', 'disetujui'); klaim('Rina Wulandari', 2, 'Perlengkapan kerja', 67500, 'Alat tulis dan label gudang', 'menunggu');
  DB.insert('Riwayat_Persetujuan', riwayat);
  return hit.kunjungan + ' kunjungan klien, ' + hit.klaim + ' klaim biaya, ' + hit.jam + ' izin per jam, data gaji ' + hit.gaji + ' karyawan, ' + hit.slip + ' slip gaji, dan ' + pinjaman;
}
/** gambar nota & lokasi: jelas bertanda CONTOH, tanpa nama toko sungguhan */
function notaContoh_(kategori, nominal, tgl) {
  var t = function (x, y, uk, isi, lain) { return '<text x="' + x + '" y="' + y + '" font-size="' + uk + '"' + (lain || '') + '>' + isi + '</text>'; };
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 480" width="720" height="960" font-family="Arial, sans-serif" fill="#1F2D42"><rect width="360" height="480" fill="#E8ECF1"/><path d="M40 30h280v400l-14 12-14-12-14 12-14-12-14 12-14-12-14 12-14-12-14 12-14-12-14 12-14-12-14 12-14-12-14 12-14-12-14 12-14-12-14 12-14-12-14 12z" fill="#FFFFFF"/>' +
    t(180, 74, 20, 'NOTA CONTOH', ' font-weight="700" text-anchor="middle"') + t(180, 96, 12, 'Hanya untuk uji coba aplikasi', ' fill="#5B6676" text-anchor="middle"') + '<path d="M60 116h240M60 300h240" stroke="#8A95A5" stroke-dasharray="4 4"/>' +
    t(60, 148, 14, 'Tanggal') + t(300, 148, 14, tglIndo_(tgl), ' text-anchor="end"') + t(60, 180, 14, 'Keperluan') + t(300, 180, 14, kategori, ' text-anchor="end"') + t(60, 212, 14, 'Jumlah') + t(300, 212, 14, '1', ' text-anchor="end"') +
    t(60, 334, 17, 'TOTAL', ' font-weight="700"') + t(300, 334, 17, rp_(nominal), ' font-weight="700" text-anchor="end"') + '<text x="180" y="268" font-size="58" font-weight="700" text-anchor="middle" fill="#C94141" fill-opacity=".16" transform="rotate(-18 180 250)">CONTOH</text></svg>';
}
function lokasiContoh_() {
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 360" width="960" height="720" font-family="Arial, sans-serif"><rect width="480" height="360" fill="#CFE0EE"/><rect y="270" width="480" height="90" fill="#9AA6B2"/><rect y="262" width="480" height="12" fill="#C9D2DE"/><rect x="90" y="96" width="300" height="172" fill="#F3EBDD"/><rect x="78" y="84" width="324" height="18" fill="#8A5A3C"/><path d="M90 140h300v14l-25 14-25-14-25 14-25-14-25 14-25-14-25 14-25-14-25 14-25-14-25 14-25-14z" fill="#D9794E"/>' +
    '<rect x="116" y="182" width="92" height="62" fill="#A9C7DC"/><rect x="230" y="176" width="58" height="92" fill="#5F7F98"/><rect x="306" y="182" width="62" height="62" fill="#A9C7DC"/><circle cx="279" cy="224" r="3" fill="#F3EBDD"/><text x="240" y="126" font-size="20" font-weight="700" text-anchor="middle" fill="#5A3A25">TOKO CONTOH</text><text x="240" y="330" font-size="15" text-anchor="middle" fill="#FFFFFF">Foto contoh untuk uji coba aplikasi</text></svg>';
}

/* ===== backend/17_NotifikasiHP.gs ===== */
/**
 * ============================================================
 *  NOTIFIKASI LANGSUNG KE HP (Web Push standar, tanpa Firebase)
 *  - Karyawan menyalakannya sendiri di HP masing-masing. Peramban lalu memberi alamat kirim (endpoint) milik
 *    Google, Apple, atau Mozilla. Alamat itu disimpan di tab LanggananHP, satu baris per HP.
 *  - Isi pesan dienkripsi untuk HP penerima (RFC 8291, aes128gcm) dan pengirimnya ditandatangani (RFC 8292, VAPID).
 *    Google, Apple, dan Mozilla hanya meneruskan, tidak bisa membaca isinya.
 *  - Kuncinya dibuat sekali oleh server ini. Kunci privat hanya di Script Properties (VAPID_PRIVAT).
 *  - Antreannya sama dengan WA dan email (kanal HP di tab AntrianNotif), lihat 12_Notifikasi.gs.
 *  - Periksa dari editor: jalankan cekNotifikasiHP.
 * ============================================================
 */
var HP_MAKS = 5;                                                   // HP per karyawan; yang paling lama tidak dipakai dilepas
/* hanya layanan pesan peramban yang dikenal: server tidak boleh bisa disuruh membuka alamat lain */
var HP_LAYANAN = /^https:\/\/(fcm\.googleapis\.com|[a-z0-9.-]+\.push\.apple\.com|updates\.push\.services\.mozilla\.com|[a-z0-9.-]+\.notify\.windows\.com)\/[\w\-.~:\/?=&%+]{10,900}$/;
var HP_TUJUAN = { PENGAJUAN_BARU: 'persetujuan', PENGAJUAN_DIPUTUS: 'pengajuan', TUKAR_AJAKAN: 'pengajuan', TUKAR_KABAR: 'pengajuan', PENGAJUAN_TERTAHAN: 'persetujuan', ABSEN_DITANDAI: 'kecurigaan', PERANGKAT_BARU: 'perangkat', WAJAH_ULANG: 'perangkat', PENGINGAT_ABSEN: 'absen', PENGINGAT_PULANG: 'absen', ISTIRAHAT_HABIS: 'beranda',
  VERIFIKASI_ULANG: 'absen', KONTRAK_BERAKHIR: 'karyawan', SLIP_TERBIT: 'slip', GAJI_DIAJUKAN: 'penggajian', GAJI_DIKEMBALIKAN: 'penggajian', TENGGAT_LAPOR: 'lapor', DATA_LAPOR_KURANG: 'slip', DOKUMEN_ULANG: 'dokumen', DOKUMEN_KURANG: 'dokumen', DOKUMEN_BERAKHIR: 'dokumen', DOKUMEN_BERAKHIR_HRD: 'dokumen-tim?tab=habis',
  SP_TERBIT: 'surat', SP_INGAT: 'surat', SP_CABUT: 'surat', SP_BERAKHIR: 'surat', SP_USULAN: 'peringatan?tab=usulan', SP_USULAN_HASIL: 'peringatan', SP_TANGGAPAN: 'peringatan?tab=berlaku', SP_INGAT_HRD: 'peringatan?tab=berlaku',
  PINJAMAN_BARU: 'pinjaman-tim?tab=menunggu', PINJAMAN_KABAR: 'pinjaman', PINJAMAN_HRD: 'pinjaman-tim?tab=berjalan' };

function hpAktif_() { return settingYa_('NOTIF_HP_AKTIF') && !!prop_('VAPID_PUBLIK'); }
/** dipakai pemicu pengingat: selama belum ada HP yang terdaftar, kanal ini dianggap belum ada (pengingat hari itu tidak ditandai selesai sebelum ada yang bisa menerimanya) */
function hpDipakai_() { return hpAktif_() && DB.all('LanggananHP').some(function (r) { return r.status === 'aktif'; }); }
/** satu langganan masih berlaku bila akunnya aktif dan sesinya belum dicabut (ganti sandi, keluar dari semua perangkat, dinonaktifkan) */
function langgananSah_(r, k) { return r.status === 'aktif' && !!r.endpoint && !!k && k.status === 'aktif' && !k.deleted_at && num_(r.sesi_ver, 0) === num_(k.sesi_ver, 0); }
/** idKaryawan → [langganan yang masih berlaku] */
function petaHp_() {
  var kar = petaId_(DB.all('Karyawan')), m = {};
  DB.all('LanggananHP').forEach(function (r) { if (langgananSah_(r, kar[r.id_karyawan])) (m[r.id_karyawan] = m[r.id_karyawan] || []).push(r); });
  return m;
}
/** untuk auth.boot: kunci publik dan ekor alamat HP milik akun ini, supaya aplikasi tahu apakah HP yang sedang dipakai masih terdaftar */
function bootHp_(k) {
  if (!hpAktif_()) return null;
  return { kunci: prop_('VAPID_PUBLIK'), daftar: DB.all('LanggananHP').filter(function (r) { return r.id_karyawan === k.id && langgananSah_(r, k); }).map(function (r) { return String(r.endpoint).slice(-24); }) };
}
/** kunci dibuat sekali. Bila diganti, semua HP harus menyalakan notifikasi lagi, jadi tidak pernah ditimpa. */
function siapkanKunciHp_() {
  if (prop_('VAPID_PUBLIK') && prop_('VAPID_PRIVAT')) return false;
  var k = pasanganKunci_();
  setProp_('VAPID_PRIVAT', b64url_(k.d)); setProp_('VAPID_PUBLIK', b64url_(k.publik));
  return true;
}

/* ---------- Isi pesan ---------- */
/** halaman yang dibuka saat notifikasi diketuk */
function tujuanHp_(event, ref) {
  if (event === 'PENGAJUAN_TERTAHAN' && ref === 'klaim') return 'klaim-tim';                     // isinya klaim semua
  if (event === 'PENGAJUAN_TERTAHAN' && ref === 'pinjaman') return 'pinjaman-tim?tab=menunggu';
  if (/^PENGAJUAN_/.test(event) && ref && DB.get('Klaim', ref)) return event === 'PENGAJUAN_BARU' ? 'klaim-tim' : 'klaim';     // klaim biaya memakai kejadian yang sama dengan pengajuan
  if (event === 'PENGUMUMAN' && ref) return 'kabar?id=' + ref;
  if (/^TUKAR_/.test(event) && ref) return 'pengajuan?buka=' + ref;
  return (HP_TUJUAN[event] || 'beranda') + (/^GAJI_/.test(event) && /^\d{4}-\d{2}$/.test(ref) ? '?periode=' + ref : '');
}
function rapikanHp_(s, maks) { s = String(s || '').replace(/\*/g, '').replace(/\s+/g, ' ').trim(); return s.length > maks ? s.slice(0, maks - 1).replace(/\s\S*$/, '') + '…' : s; }
function isiHp_(o) {                                               // o: {event, judul, pesan, ref}
  return { j: rapikanHp_(o.judul, 90) || APP_NAMA, i: rapikanHp_(o.pesan, 260), u: '#/' + tujuanHp_(o.event, o.ref), t: (o.event + '-' + (/^PENGINGAT/.test(o.event) ? '' : o.ref || '')).slice(0, 60) };
}
/** pengingat yang datang terlambat berjam-jam menyesatkan, jadi umurnya pendek; ringkasan harian diganti yang berikutnya; yang lain ditunggu sampai 3 hari bila HP mati */
function umurHp_(event) { return /^PENGINGAT/.test(event) ? 7200 : event === 'PENGAJUAN_TERTAHAN' ? 72000 : 259200; }

/* ---------- Pengiriman ---------- */
/** daftar: [{endpoint, p256dh, auth, isi, umur, topik}] → [{ok, mati, kode, respon}] dengan urutan yang sama */
function kirimHp_(daftar) {
  if (!daftar.length) return [];
  var minta = daftar.map(function (x) {
    try { return { url: x.endpoint, method: 'post', muteHttpExceptions: true, followRedirects: false, contentType: 'application/octet-stream',
      headers: kepalaHp_(x, true), payload: enkripsiHp_(x.p256dh, x.auth, JSON.stringify(x.isi)) }; } catch (e) { return { galat: e.message }; }
  });
  var siap = minta.filter(function (m) { return !m.galat; }), balas = null, ke = 0;
  try { balas = siap.length ? UrlFetchApp.fetchAll(siap) : []; } catch (e) { balas = null; }                      // satu alamat bermasalah menggagalkan semuanya: ulangi satu per satu
  return minta.map(function (m, i) {
    if (m.galat) return { ok: false, mati: true, kode: 0, respon: 'Kunci HP rusak' };                            // langganan ini tidak akan pernah bisa dikirimi
    if (balas) return artiBalasan_(balas[ke++]);
    var url = m.url, o = Object.assign({}, m); delete o.url;
    try { return artiBalasan_(UrlFetchApp.fetch(url, o)); } catch (e) {
      if (!/header|attribute|encoding/i.test(e.message)) return { ok: false, kode: 0, respon: teks_(e.message, 150) };
      // Google menolak kepala Content-Encoding: kirim tanpa isi, HP menampilkan pesan umum
      try { return artiBalasan_(UrlFetchApp.fetch(url, { method: 'post', muteHttpExceptions: true, followRedirects: false, headers: kepalaHp_(daftar[i], false), payload: '' })); } catch (e2) { return { ok: false, kode: 0, respon: teks_(e2.message, 150) }; }
    }
  });
}
function kepalaHp_(x, berisi) {
  var h = { TTL: String(x.umur || 86400), Urgency: 'high', Authorization: 'vapid t=' + jwtHp_(x.endpoint) + ', k=' + prop_('VAPID_PUBLIK') };
  if (berisi) h['Content-Encoding'] = 'aes128gcm';
  if (x.topik) h.Topic = String(x.topik).replace(/[^\w-]/g, '').slice(0, 32);                                     // pesan bertopik sama yang belum sampai diganti yang terbaru
  return h;
}
function artiBalasan_(r) {
  var kode = r.getResponseCode();
  if (kode >= 200 && kode < 300) return { ok: true, kode: kode, respon: 'terkirim' };
  if (kode === 404 || kode === 410) return { ok: false, mati: true, kode: kode, respon: 'Notifikasi di HP itu sudah dimatikan' };   // izin dicabut atau aplikasi dihapus
  return { ok: false, kode: kode, respon: kode + ': ' + teks_(String(r.getContentText() || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' '), 140) };
}
/** proses baris antrean kanal HP. baris: [{id_karyawan, judul, pesan, event, ref}] → [{ok, akhir, respon}] */
function kirimAntrianHp_(baris) {
  var peta = petaHp_(), kirim = [], hasil = baris.map(function (b, i) {
    var hp = peta[b.id_karyawan] || []; if (!hp.length) return { ok: false, batal: true, respon: 'Belum ada HP yang menyalakan notifikasi' };
    hp.forEach(function (r) { kirim.push({ i: i, id: r.id, endpoint: r.endpoint, p256dh: r.p256dh, auth: r.auth, isi: isiHp_(b), umur: umurHp_(b.event), topik: /^PENGINGAT|_TERTAHAN$/.test(b.event) ? b.event : '' }); });
    return { ok: false, n: 0, mati: 0, hp: hp.length, respon: '' };
  });
  if (!kirim.length) return hasil;
  var balas = kirimHp_(kirim), lepas = {};
  balas.forEach(function (r, n) {
    var h = hasil[kirim[n].i]; if (r.ok) { h.ok = true; h.n++; return; }
    if (r.mati) { h.mati++; lepas[kirim[n].id] = kirim[n].endpoint; } h.respon = h.respon || r.respon;
  });
  hasil.forEach(function (h) { if (h.ok) h.respon = h.n > 1 ? 'terkirim ke ' + h.n + ' HP' : 'terkirim'; else if (h.hp && h.mati === h.hp) h.akhir = true; });
  if (Object.keys(lepas).length) kunci_(function () { Object.keys(lepas).forEach(function (id) { var r = DB.get('LanggananHP', id); if (r && r.endpoint === lepas[id]) lepasHp_(r); }); });
  return hasil;
}
function lepasHp_(r) { DB.update('LanggananHP', r.id, { status: 'mati', endpoint: '', p256dh: '', auth: '' }); }

/* ---------- Tanda pengirim (VAPID) ---------- */
function jwtHp_(endpoint) {
  var asal = String(endpoint).match(/^https:\/\/[^\/]+/)[0], pub = prop_('VAPID_PUBLIK'), kunci = 'vapid_' + sha256Hex_(asal + pub).slice(0, 24), c = CacheService.getScriptCache();
  _JWT_HP = _JWT_HP || {}; if (_JWT_HP[kunci]) return _JWT_HP[kunci];
  var t = c.get(kunci);
  if (!t) {
    var web = setting_('APP_URL'), sub = /^https:\/\/[\w.-]+\.[a-z]{2,}/i.test(web) ? web.match(/^https:\/\/[\w.-]+/)[0] : 'https://script.google.com';   // alamat aplikasi, bukan email pemilik
    var isi = teksB64_(JSON.stringify({ typ: 'JWT', alg: 'ES256' })) + '.' + teksB64_(JSON.stringify({ aud: asal, exp: Math.floor(Date.now() / 1000) + 43200, sub: sub }));
    t = isi + '.' + b64url_(tandaTangan_(dariB64_(prop_('VAPID_PRIVAT')), Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, isi)));
    c.put(kunci, t, 21600);                                         // Apple meminta tanda ini tidak dibuat ulang lebih sering dari sejam sekali
  }
  return (_JWT_HP[kunci] = t);
}
var _JWT_HP = null;

/* ---------- Bita ---------- */
function takBertanda_(b) { return b.map(function (x) { return x & 0xff; }); }
function b64url_(b) { return Utilities.base64EncodeWebSafe(b.map(keSigned_)).replace(/=+$/, ''); }
function dariB64_(s) { s = String(s || '').replace(/=+$/, ''); while (s.length % 4) s += '='; return takBertanda_(Utilities.base64DecodeWebSafe(s)); }
function teksB64_(s) { return b64url_(bitaTeks_(s)); }
function bitaTeks_(s) { return takBertanda_(Utilities.newBlob(String(s)).getBytes()); }
function hmacBita_(kunci, isi) { return takBertanda_(Utilities.computeHmacSha256Signature(isi.map(keSigned_), kunci.map(keSigned_))); }
function acak32_() { return takBertanda_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, Utilities.getUuid() + Utilities.getUuid() + Utilities.getUuid() + Math.random())); }

/* ---------- Kurva P-256 (Apps Script tidak menyediakannya) ----------
 * BigInt dipanggil sebagai fungsi, tanpa penulisan 1n, dan tetapannya baru dibuat saat dipakai. */
var _EC = null;
function ec_() {
  if (_EC) return _EC;
  var h = function (s) { return BigInt('0x' + s); };
  return (_EC = { p: h('ffffffff00000001000000000000000000000000ffffffffffffffffffffffff'), n: h('ffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551'), b: h('5ac635d8aa3a93e7b3ebbd55769886bc651d06b0cc53b0f63bce3c3e27d2604b'),
    g: [h('6b17d1f2e12c4247f8bce6e563a440f277037d812deb33a0f4a13945d898c296'), h('4fe342e2fe1a7f9b8ee7eb4a7c0f9e162bce33576b315ececbb6406837bf51f5')], n0: BigInt(0), n1: BigInt(1), n2: BigInt(2), n3: BigInt(3), n4: BigInt(4), n8: BigInt(8) });
}
function besar_(bita) { return BigInt('0x' + (bita.map(function (b) { return ('0' + (b & 0xff).toString(16)).slice(-2); }).join('') || '0')); }
function bita32_(x) { var h = x.toString(16), out = []; while (h.length < 64) h = '0' + h; for (var i = 0; i < 64; i += 2) out.push(parseInt(h.substr(i, 2), 16)); return out; }
function sisa_(a, m) { var r = a % m; return r < 0 ? r + m : r; }
function balik_(a, m) {                                            // kebalikan perkalian (Euclid)
  var E = ec_(), r0 = m, r1 = sisa_(a, m), t0 = E.n0, t1 = E.n1;
  while (r1 > 0) { var q = r0 / r1, r = r0 - q * r1, t = t0 - q * t1; r0 = r1; r1 = r; t0 = t1; t1 = t; }
  return sisa_(t0, m);
}
/* titik dalam koordinat Jacobi [x, y, z]; null = titik tak hingga */
function ganda_(P) {
  if (!P) return null; var E = ec_(), p = E.p, d = sisa_(P[2] * P[2], p), g = sisa_(P[1] * P[1], p), b = sisa_(P[0] * g, p), a = sisa_(E.n3 * (P[0] - d) * (P[0] + d), p);
  var x = sisa_(a * a - E.n8 * b, p), z = sisa_((P[1] + P[2]) * (P[1] + P[2]) - g - d, p);
  return [x, sisa_(a * (E.n4 * b - x) - E.n8 * g * g, p), z];
}
function tambahTitik_(P, Q) {
  if (!P) return Q; if (!Q) return P;
  var E = ec_(), p = E.p, z1 = sisa_(P[2] * P[2], p), z2 = sisa_(Q[2] * Q[2], p), u1 = sisa_(P[0] * z2, p), u2 = sisa_(Q[0] * z1, p), s1 = sisa_(P[1] * Q[2] * z2, p), s2 = sisa_(Q[1] * P[2] * z1, p), h = sisa_(u2 - u1, p), r = sisa_(s2 - s1, p);
  if (h === E.n0) return r === E.n0 ? ganda_(P) : null;
  var h2 = sisa_(h * h, p), h3 = sisa_(h * h2, p), v = sisa_(u1 * h2, p), x = sisa_(r * r - h3 - E.n2 * v, p);
  return [x, sisa_(r * (v - x) - s1 * h3, p), sisa_(h * P[2] * Q[2], p)];
}
/** k × titik [x, y] → [x, y] */
function kali_(k, T) {
  var E = ec_(), P = [T[0], T[1], E.n1], tab = [null, P], R = null, h = k.toString(16);
  for (var i = 2; i < 16; i++) tab.push(tambahTitik_(tab[i - 1], P));
  for (i = 0; i < h.length; i++) { R = ganda_(ganda_(ganda_(ganda_(R)))); R = tambahTitik_(R, tab[parseInt(h.charAt(i), 16)]); }
  if (!R) return null; var z = balik_(R[2], E.p), z2 = sisa_(z * z, E.p);
  return [sisa_(R[0] * z2, E.p), sisa_(R[1] * z2 * z, E.p)];
}
function bitaTitik_(T) { return [4].concat(bita32_(T[0]), bita32_(T[1])); }
/** 65 bita → titik, dan harus benar-benar ada di kurva */
function titikDari_(b) {
  var E = ec_(); if (b.length !== 65 || b[0] !== 4) return null;
  var x = besar_(b.slice(1, 33)), y = besar_(b.slice(33)); if (x >= E.p || y >= E.p) return null;
  return sisa_(y * y - x * x * x + E.n3 * x - E.b, E.p) === E.n0 ? [x, y] : null;
}
function pasanganKunci_() {
  var E = ec_(), d; do { d = besar_(acak32_()); } while (d === E.n0 || d >= E.n);
  return { d: bita32_(d), publik: bitaTitik_(kali_(d, E.g)) };
}
/** ECDSA P-256 dengan nonce tetap (RFC 6979): tidak bergantung pada mutu bilangan acak */
function tandaTangan_(privat, sidik) {
  var E = ec_(), d = besar_(privat), e = sisa_(besar_(sidik), E.n), x = bita32_(d), h1 = bita32_(e), V = [], K = [];
  for (var i = 0; i < 32; i++) { V.push(1); K.push(0); }
  K = hmacBita_(K, V.concat([0], x, h1)); V = hmacBita_(K, V); K = hmacBita_(K, V.concat([1], x, h1)); V = hmacBita_(K, V);
  for (;;) {
    V = hmacBita_(K, V); var k = besar_(V);
    if (k > 0 && k < E.n) {
      var r = sisa_(kali_(k, E.g)[0], E.n), s = sisa_(balik_(k, E.n) * (e + r * d), E.n);
      if (r !== E.n0 && s !== E.n0) return bita32_(r).concat(bita32_(s));
    }
    K = hmacBita_(K, V.concat([0])); V = hmacBita_(K, V);
  }
}

/* ---------- AES-128-GCM ---------- */
var _SBOX = null;
function sbox_() {
  if (_SBOX) return _SBOX; var s = [], p = 1, q = 1; s[0] = 0x63;
  do {
    p = p ^ ((p << 1) & 0xff) ^ (p & 0x80 ? 0x1b : 0);
    q ^= q << 1; q ^= q << 2; q ^= q << 4; q &= 0xff; if (q & 0x80) q ^= 0x09;
    s[p] = (q ^ (q << 1 | q >> 7) ^ (q << 2 | q >> 6) ^ (q << 3 | q >> 5) ^ (q << 4 | q >> 4) ^ 0x63) & 0xff;
  } while (p !== 1);
  return (_SBOX = s);
}
function kunciAes_(k) {
  var S = sbox_(), w = k.slice(), r = 1;
  for (var i = 16; i < 176; i += 4) {
    var t = w.slice(i - 4, i); if (i % 16 === 0) { t = [S[t[1]] ^ r, S[t[2]], S[t[3]], S[t[0]]]; r = (r << 1) ^ (r & 0x80 ? 0x11b : 0); }
    for (var j = 0; j < 4; j++) w.push(w[i - 16 + j] ^ t[j]);
  }
  return w;
}
function blokAes_(w, b) {
  var S = sbox_(), s = b.map(function (x, i) { return x ^ w[i]; });
  for (var r = 1; r < 11; r++) {
    var t = []; for (var i = 0; i < 16; i++) t.push(S[s[(i + 4 * (i % 4)) % 16]]);
    if (r < 10) for (i = 0; i < 16; i += 4) {
      var a = t.slice(i, i + 4), semua = a[0] ^ a[1] ^ a[2] ^ a[3];
      for (var j = 0; j < 4; j++) { var d = a[j] ^ a[(j + 1) % 4]; t[i + j] = a[j] ^ semua ^ (((d << 1) ^ (d & 0x80 ? 0x1b : 0)) & 0xff); }
    }
    s = t.map(function (x, i) { return x ^ w[r * 16 + i]; });
  }
  return s;
}
function kata_(b, i) { return ((b[i] << 24) | (b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]) >>> 0; }
function kaliGcm_(X, H) {
  var z0 = 0, z1 = 0, z2 = 0, z3 = 0, a = H[0], b = H[1], c = H[2], d = H[3];
  for (var i = 0; i < 128; i++) {
    if (X[i >> 5] >>> (31 - (i & 31)) & 1) { z0 ^= a; z1 ^= b; z2 ^= c; z3 ^= d; }
    var sisa = d & 1; d = (d >>> 1) | (c << 31); c = (c >>> 1) | (b << 31); b = (b >>> 1) | (a << 31); a = a >>> 1; if (sisa) a ^= 0xe1000000;
  }
  return [z0 >>> 0, z1 >>> 0, z2 >>> 0, z3 >>> 0];
}
/** AES-128-GCM tanpa data tambahan → sandi + tanda 16 bita */
function aesGcm_(kunci, iv, isi) {
  var w = kunciAes_(kunci), nol = []; while (nol.length < 16) nol.push(0);
  var h = blokAes_(w, nol), H = [kata_(h, 0), kata_(h, 4), kata_(h, 8), kata_(h, 12)], out = [], X = [0, 0, 0, 0];
  var blok = function (n) { return blokAes_(w, iv.concat([(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255])); };
  var campur = function (b) { X = kaliGcm_([X[0] ^ kata_(b, 0), X[1] ^ kata_(b, 4), X[2] ^ kata_(b, 8), X[3] ^ kata_(b, 12)], H); };
  for (var i = 0; i < isi.length; i += 16) { var ks = blok(2 + i / 16), c = isi.slice(i, i + 16).map(function (x, j) { return x ^ ks[j]; }); out = out.concat(c); campur(c.concat(nol).slice(0, 16)); }
  var n = out.length * 8; campur(nol.slice(0, 12).concat([(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255]));
  var t = blok(1); X.forEach(function (x, i) { t[i * 4] ^= x >>> 24; t[i * 4 + 1] ^= (x >>> 16) & 255; t[i * 4 + 2] ^= (x >>> 8) & 255; t[i * 4 + 3] ^= x & 255; });
  return out.concat(t);
}

/* ---------- Isi terenkripsi untuk satu HP (RFC 8291) ---------- */
function enkripsiHp_(p256dh, auth, teks, tetap) {                  // tetap: kunci & garam tertentu, hanya untuk pemeriksaan
  var ua = dariB64_(p256dh), rahasia = dariB64_(auth), T = titikDari_(ua); if (!T || rahasia.length !== 16) throw new Error('Kunci HP tidak sah');
  var as = tetap ? tetap.kunci : pasanganKunci_(), garam = tetap ? tetap.garam : acak32_().slice(0, 16);
  var bersama = bita32_(kali_(besar_(as.d), T)[0]);
  var ikm = hmacBita_(hmacBita_(rahasia, bersama), bitaTeks_('WebPush: info').concat([0], ua, as.publik, [1])), prk = hmacBita_(garam, ikm);
  var kunci = hmacBita_(prk, bitaTeks_('Content-Encoding: aes128gcm').concat([0, 1])).slice(0, 16), iv = hmacBita_(prk, bitaTeks_('Content-Encoding: nonce').concat([0, 1])).slice(0, 12);
  return garam.concat([0, 0, 16, 0, 65], as.publik, aesGcm_(kunci, iv, bitaTeks_(teks).concat([2]))).map(keSigned_);
}

/* ---------- Pemeriksaan dari editor ---------- */
/** Jalankan dari editor Apps Script. Menghitung contoh resmi RFC 8291, lalu mengetuk layanan Google dengan alamat palsu: tidak ada pesan yang sampai ke siapa pun. */
function cekNotifikasiHP() {
  var as = { d: dariB64_('yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw'), publik: dariB64_('BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8') };
  var harap = 'DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN';
  var jadi = b64url_(enkripsiHp_('BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4', 'BTBZMqHH6r4Tts7J_aSIgg', 'When I grow up, I want to be a watermelon', { kunci: as, garam: dariB64_('DGv6ra1nlYgDCS1FRnbzlw') }));
  if (jadi !== harap) { Logger.log('❌ Hitungan enkripsi tidak cocok. Tempel ulang isi berkas 17_NotifikasiHP, lalu jalankan lagi.'); return false; }
  if (siapkanKunciHp_()) flushProp_();
  var r = null; try { r = UrlFetchApp.fetch('https://fcm.googleapis.com/fcm/send/uji-alamat-palsu', { method: 'post', muteHttpExceptions: true, contentType: 'application/octet-stream', headers: kepalaHp_({ endpoint: 'https://fcm.googleapis.com/fcm/send/uji', umur: 60 }, true), payload: dariB64_(harap).map(keSigned_) }); } catch (e) { Logger.log('❌ Google menolak permintaannya sebelum dikirim: ' + e.message + '. Salin pesan ini ke pembuat aplikasi.'); return false; }
  var kode = r.getResponseCode(), ok = kode === 404 || kode === 410;                // alamatnya memang palsu: 404/410 = tanda pengirimnya diterima. 401/403 = ditolak
  Logger.log(ok ? '✅ SERVER SIAP MENGIRIM NOTIFIKASI KE HP. Langkah berikut: buka aplikasi di HP, menu Profil, lalu nyalakan notifikasi.' : '⚠️ Layanan Google menjawab ' + kode + ': ' + teks_(r.getContentText(), 200));
  return ok;
}

/* ---------- Aksi ---------- */
function aksiNotifHp_() {
  return {
    /** HP yang sedang dipakai minta dikirimi. Dipanggil juga diam-diam bila peramban mengganti alamatnya. */
    'hp.daftar': { tulis: true, fn: function (ctx, p) {
      wajib_(hpAktif_(), 'Notifikasi ke HP sedang dimatikan oleh admin.');
      var alamat = String(p.endpoint || ''), kunciHp = String(p.p256dh || ''), auth = String(p.auth || ''), alat = teks_(p.perangkat, 80), k = DB.get('Karyawan', ctx.me.id);
      wajib_(HP_LAYANAN.test(alamat), 'Peramban ini memakai layanan notifikasi yang belum didukung. Coba lewat Chrome.');
      wajib_(alat && dariB64_(auth).length === 16 && titikDari_(dariB64_(kunciHp)), 'Data notifikasi dari HP tidak lengkap. Tutup aplikasi, buka lagi, lalu ulangi.');
      var semua = DB.all('LanggananHP'), isi = { id_karyawan: k.id, id_perangkat: alat, nama_hp: teks_(p.nama, 60), endpoint: alamat, p256dh: kunciHp, auth: auth, sesi_ver: num_(k.sesi_ver, 0), status: 'aktif' };
      var baris = semua.filter(function (r) { return r.endpoint === alamat; })[0] || semua.filter(function (r) { return r.id_perangkat === alat; })[0];   // satu baris per HP: HP yang berganti pemakai ikut pindah
      if (baris) DB.update('LanggananHP', baris.id, isi); else { baris = Object.assign({}, isi); DB.insert('LanggananHP', [baris]); }
      semua.filter(function (r) { return r.id !== baris.id && (r.endpoint === alamat || r.id_perangkat === alat) && r.status === 'aktif'; }).forEach(lepasHp_);
      semua.filter(function (r) { return r.id !== baris.id && r.id_karyawan === k.id && r.status === 'aktif'; }).sort(function (a, b) { return a.updated_at < b.updated_at ? 1 : -1; }).slice(HP_MAKS - 1).forEach(lepasHp_);
      if (!p.diam) audit_(ctx, 'hp.daftar', 'LanggananHP', baris.id, null, { hp: isi.nama_hp });
      return { ok: true, ekor: alamat.slice(-24) };
    } },
    /** siapa pun yang masuk di HP itu boleh melepasnya: hanya HP itu sendiri yang tahu alamat kirimnya */
    'hp.cabut': { tulis: true, saatGantiSandi: true, fn: function (ctx, p) {
      var n = 0, alamat = String(p.endpoint || ''), alat = String(p.perangkat || '');
      DB.all('LanggananHP').forEach(function (r) { if (r.status === 'aktif' && ((alamat && r.endpoint === alamat) || (alat && r.id_perangkat === alat && r.id_karyawan === ctx.me.id))) { lepasHp_(r); n++; } });
      return { ok: true, dilepas: n };
    } },
    'hp.uji': { tulis: true, lockSendiri: true, fn: function (ctx, p) {
      wajib_(hpAktif_(), 'Notifikasi ke HP sedang dimatikan oleh admin.');
      var alamat = String(p.endpoint || ''), r = DB.find('LanggananHP', function (x) { return x.endpoint === alamat && x.id_karyawan === ctx.me.id && x.status === 'aktif'; });
      if (!r) throw galat_('HP_LEPAS', 'HP ini belum terdaftar. Matikan lalu nyalakan lagi notifikasinya.');
      var c = CacheService.getScriptCache(); if (c.get('hu_' + ctx.me.id)) throw galat_('JEDA', 'Tunggu sebentar sebelum mengirim uji lagi.'); c.put('hu_' + ctx.me.id, '1', 10);
      var h = kirimHp_([{ endpoint: r.endpoint, p256dh: r.p256dh, auth: r.auth, umur: 300, isi: { j: 'Notifikasi sudah menyala', i: 'Pengingat absen dan kabar pengajuan akan muncul di sini, ' + String(ctx.me.nama).split(' ')[0] + '.', u: '#/beranda', t: 'uji' } }])[0];
      if (h.mati) { kunci_(function () { lepasHp_(r); }); c.remove('hu_' + ctx.me.id); throw galat_('HP_LEPAS', 'HP ini perlu didaftarkan lagi. Matikan lalu nyalakan lagi notifikasinya.'); }
      if (!h.ok) throw galat_('NOTIF_GAGAL', 'Notifikasi belum bisa dikirim. Jawaban layanan: ' + h.respon);
      return { ok: true, pesan: 'Dikirim. Notifikasi biasanya muncul dalam beberapa detik.' };
    } }
  };
}
/* ===== backend/18_Dokumen.gs ===== */
/**
 * ============================================================
 *  DOKUMEN KARYAWAN & KONTAK DARURAT (server 1.12.0)
 *  - Karyawan mengunggah → 'menunggu' → HRD memeriksa: 'sah' atau 'ulang' (diminta unggah ulang). Unggahan HRD langsung 'sah'.
 *  - Isi dokumen hanya bisa dibuka pemiliknya dan peran dengan hak "Dokumen karyawan". Manager hanya melihat kontak darurat timnya.
 *  - Setiap kali dokumen orang lain dibuka, dicatat di Audit log (UU 27/2022 tentang Pelindungan Data Pribadi).
 *  - Berkasnya di folder Drive "Dokumen_Karyawan". Isinya tidak pernah disimpan di cache, dan nomor KTP atau NPWP tidak ditulis di spreadsheet.
 *  Bisa dimatikan di Pengaturan (MODUL_DOKUMEN).
 * ============================================================
 */
var DOKUMEN_MAKS = 3000000, DOKUMEN_PER_ORANG = 40, KONTAK_MAKS = 3, DOKUMEN_JENDELA = 60;          // jendela: dokumen yang berakhir dalam sekian hari tampil di daftar HRD
var HUBUNGAN_DARURAT = ['Suami/istri', 'Orang tua', 'Anak', 'Saudara kandung', 'Kerabat', 'Teman', 'Lainnya'];

function jenisDokumen_(id) { return Object.prototype.hasOwnProperty.call(JENIS_DOKUMEN, id) ? JENIS_DOKUMEN[id] : null; }
/** yang wajib dilengkapi: id jenis dokumen, dan 'kontak' untuk kontak darurat */
function wajibDokumen_() { return String(setting_('DOKUMEN_WAJIB')).split(',').map(function (x) { return x.trim(); }).filter(function (x, i, a) { return (x === 'kontak' || jenisDokumen_(x)) && a.indexOf(x) === i; }); }
function lihatDokumen_(me, k) { return !!k && levelFitur_(me, 'dokumen') !== 'tidak' && cakupan_(me)(k); }
function urusDokumen_(me, k) { return !!k && levelFitur_(me, 'dokumen') === 'crud' && cakupan_(me)(k); }
/** hanya baris yang masih ada: DB.get juga mengembalikan yang sudah dihapus */
function dok_(id) { var d = DB.get('Dokumen_Karyawan', String(id || '')); return d && !d.deleted_at ? d : null; }
/** nama dokumen untuk ditampilkan, mis. "SIM · SIM C" atau "KTP" */
function namaDok_(d) { var J = jenisDokumen_(d.jenis), n = J ? J.n : d.jenis; return !d.judul ? n : d.jenis === 'lainnya' || d.judul.toLowerCase().indexOf(n.toLowerCase()) === 0 ? d.judul : n + ' (' + d.judul + ')'; }
function habisDok_(d, hariIni) { return !!d.berlaku_sampai && d.berlaku_sampai < hariIni; }

/** keadaan satu jenis dokumen milik satu orang: 'sah' | 'menunggu' | 'ulang' | 'habis' | '' (belum ada) */
function keadaanDok_(daftar, jenis, hariIni) {
  var ada = {}; daftar.forEach(function (d) { if (d.jenis === jenis) ada[d.status === 'sah' && habisDok_(d, hariIni) ? 'habis' : d.status] = 1; });
  return ada.sah ? 'sah' : ada.menunggu ? 'menunggu' : ada.ulang ? 'ulang' : ada.habis ? 'habis' : '';
}
/** Owner dan Super Admin tidak ditagih melengkapi dokumen */
function ditagihDokumen_(k) { return k.status === 'aktif' && k.role !== 'OWNER' && k.role !== 'SUPERADMIN'; }
function kurangDokumen_(k, daftar, adaKontak, hariIni) {
  if (!ditagihDokumen_(k)) return [];
  return wajibDokumen_().map(function (id) {
    if (id === 'kontak') return adaKontak ? null : { id: id, n: 'Kontak darurat', keadaan: '' };
    var s = keadaanDok_(daftar, id, hariIni), J = jenisDokumen_(id); return s === 'sah' || s === 'menunggu' ? null : { id: id, n: J.n, keadaan: s, hrd: J.hrd ? 1 : 0 };
  }).filter(Boolean);
}
function petaOrang_(tab) { var m = {}; DB.all(tab).forEach(function (d) { (m[d.id_karyawan] = m[d.id_karyawan] || []).push(d); }); return m; }
function susunKontak_(baris) { return baris.slice().sort(function (a, b) { return num_(a.urutan) - num_(b.urutan); }).map(function (x) { return { nama: x.nama, hubungan: x.hubungan, no_hp: x.no_hp, catatan: x.catatan || '' }; }); }
function kontakDari_(id) { return susunKontak_(DB.all('Kontak_Darurat').filter(function (x) { return x.id_karyawan === id; })); }

function ringkasDok_(d, hariIni) {
  var o = { id: d.id, jenis: d.jenis, nama: namaDok_(d), judul: d.judul || '', berlaku: d.berlaku_sampai || '', sisa: d.berlaku_sampai ? selisihHari_(hariIni, d.berlaku_sampai) : null, status: d.status, catatan: d.catatan || '',
    tipe: d.tipe === 'application/pdf' ? 'pdf' : 'gambar', ukuran: num_(d.ukuran), diunggah: d.created_at, mengganti: d.menggantikan && dok_(d.menggantikan) ? 1 : 0 };
  if (d.diunggah_oleh && d.diunggah_oleh !== d.id_karyawan) o.oleh = namaRef_('Karyawan', d.diunggah_oleh);
  if (d.diperiksa_oleh) { o.pemeriksa = namaRef_('Karyawan', d.diperiksa_oleh); o.diperiksa = d.diperiksa_pada; }
  return o;
}
function dataDokumen_(k) {
  var hariIni = tanggal_(zonaKaryawan_(k)), dok = DB.all('Dokumen_Karyawan').filter(function (d) { return d.id_karyawan === k.id; }), kontak = kontakDari_(k.id), URUT = Object.keys(JENIS_DOKUMEN);
  return { daftar: dok.sort(function (a, b) { return URUT.indexOf(a.jenis) - URUT.indexOf(b.jenis) || (a.created_at < b.created_at ? 1 : -1); }).map(function (d) { return ringkasDok_(d, hariIni); }),
    kontak: kontak, kurang: kurangDokumen_(k, dok, kontak.length, hariIni), wajib: wajibDokumen_(), jenis: daftarJenis_(), hubungan: HUBUNGAN_DARURAT, maks: DOKUMEN_MAKS, maksKontak: KONTAK_MAKS };
}
function daftarJenis_() { return Object.keys(JENIS_DOKUMEN).map(function (id) { return Object.assign({ id: id }, JENIS_DOKUMEN[id]); }); }
/** untuk Beranda dan lonceng: yang perlu dikerjakan pemiliknya sendiri */
function tugasDokumen_(k) {
  if (!modulAktif_('DOKUMEN')) return null;
  var hariIni = tanggal_(zonaKaryawan_(k)), dok = DB.all('Dokumen_Karyawan').filter(function (d) { return d.id_karyawan === k.id; });
  var kurang = kurangDokumen_(k, dok, DB.all('Kontak_Darurat').some(function (x) { return x.id_karyawan === k.id; }), hariIni).filter(function (x) { return !x.hrd; });
  return { kurang: kurang.filter(function (x) { return x.keadaan !== 'ulang'; }).map(function (x) { return x.n; }), ulang: dok.filter(function (d) { return d.status === 'ulang'; }).map(function (d) { return { id: d.id, nama: namaDok_(d), catatan: d.catatan || '' }; }) };
}

/* ---------- Berkas di Drive ---------- */
/** dataURL → {bytes, tipe}. Isi berkas harus benar-benar cocok dengan jenisnya, bukan hanya namanya. */
function bacaBerkasDok_(dataUrl) {
  var s = String(dataUrl || ''), m = s.slice(0, 60).match(/^data:(image\/(?:jpeg|png|webp)|application\/pdf);base64,/); wajib_(s, 'Pilih foto atau PDF dokumennya.', { berkas: 'Wajib diisi.' });
  wajib_(m, 'Dokumen harus berupa foto (JPG, PNG) atau PDF.', { berkas: 'Format tidak didukung.' });
  wajib_((s.length - m[0].length) * 0.75 <= DOKUMEN_MAKS + 3, 'Ukuran berkas paling besar ' + Math.floor(DOKUMEN_MAKS / 1e6) + ' MB.', { berkas: 'Terlalu besar.' });
  var b; try { b = Utilities.base64Decode(s.slice(m[0].length)); } catch (e) { b = []; }
  var cocok = function (mulai, teks) { for (var i = 0; i < teks.length; i++) if ((b[mulai + i] & 255) !== teks.charCodeAt(i)) return false; return b.length > mulai + teks.length; }, t = m[1];
  wajib_(t === 'image/jpeg' ? cocok(0, '\u00ff\u00d8\u00ff') : t === 'image/png' ? cocok(0, '\u0089PNG') : t === 'image/webp' ? cocok(0, 'RIFF') && cocok(8, 'WEBP') : cocok(0, '%PDF-'), 'Berkas ini rusak atau bukan foto maupun PDF. Coba pilih berkas lain.', { berkas: 'Tidak bisa dibaca.' });
  return { bytes: b, tipe: t };
}
/** dibuat saat dokumen pertama diunggah. Folder yang sudah di Sampah Drive tidak dipakai lagi: isinya akan terhapus. */
function folderDokumen_() {
  var buka = function () { var id = prop_('FOLDER_DOKUMEN'), f = null; if (id) { try { f = DriveApp.getFolderById(id); if (f.isTrashed()) f = null; } catch (e) { f = null; } } return f; };
  return buka() || kunci_(function () {
    _PROP = null; var f = buka(); if (f) return f;
    f = DriveApp.getFolderById(prop_('FOLDER_ROOT')).createFolder('Dokumen_Karyawan'); setProp_('FOLDER_DOKUMEN', f.getId()); return f;
  });
}
/** berkas dibuang ke Sampah Drive, kecuali masih dipakai baris lain (gambar contoh dipakai bersama) */
function buangBerkasDok_(ids) {
  ids.forEach(function (id) { if (!id || DB.find('Dokumen_Karyawan', function (d) { return d.berkas === id; })) return; try { DriveApp.getFileById(id).setTrashed(true); } catch (e) { console.warn('Berkas dokumen tidak bisa dibuang: ' + e.message); } });
}
/** baris ditandai terhapus dan tautan berkasnya dilepas → id berkas yang boleh dibuang */
function lepasDok_(d) { var id = d.berkas; DB.update('Dokumen_Karyawan', d.id, { deleted_at: waktu_(), berkas: '', catatan: '' }); return id; }

/* ---------- Kontak darurat ---------- */
function rapikanNomor_(v) { var s = String(v || '').replace(/[\s().-]/g, ''); return /^\+(?!62)/.test(s) ? s : hp08_(s); }                  // nomor luar negeri tetap memakai +
function bersihKontak_(k, daftar) {
  var f = {}, hasil = [], ada = {}, sendiri = hp08_(k.no_hp); wajib_(Array.isArray(daftar) && daftar.length <= KONTAK_MAKS, 'Kontak darurat paling banyak ' + KONTAK_MAKS + ' orang.');
  daftar.forEach(function (x, i) {
    x = x || {}; var o = { nama: teks_(x.nama, 80), hubungan: String(x.hubungan || ''), no_hp: rapikanNomor_(x.no_hp), catatan: teks_(x.catatan, 120) };
    if (o.nama.length < 2) f['nama_' + i] = 'Wajib diisi.'; if (HUBUNGAN_DARURAT.indexOf(o.hubungan) === -1) f['hubungan_' + i] = 'Pilih salah satu.';
    if (!/^\+?\d{6,15}$/.test(o.no_hp)) f['no_hp_' + i] = 'Nomor tidak valid.'; else if (sendiri && o.no_hp === sendiri) f['no_hp_' + i] = 'Ini nomor karyawan sendiri. Isi nomor orang lain.'; else if (ada[o.no_hp]) f['no_hp_' + i] = 'Nomor ini sudah dipakai di atas.';
    ada[o.no_hp] = 1; hasil.push(o);
  });
  if (Object.keys(f).length) throw galat_('VALIDATION', 'Periksa lagi kontak darurat.', f); return hasil;
}
function bolehKontak_(me, k, ubah) {
  if (!k) return false; if (k.id === me.id) return true; var l = levelFitur_(me, 'karyawan'), d = levelFitur_(me, 'dokumen');
  if (ubah) return (l === 'crud' || d === 'crud') && cakupan_(me)(k);
  return (l !== 'tidak' || d !== 'tidak') && (cakupan_(me)(k) || kelolaKaryawan_(me, k));
}

/* ---------- Pengingat masa berlaku (pemicu harian) ---------- */
function ingatkanDokumen_() {
  if (!modulAktif_('DOKUMEN')) return 0;
  var hari = String(setting_('DOKUMEN_INGAT_HARI')).split(',').map(function (x) { return parseInt(x, 10); }).filter(function (x) { return x >= 0; }), keKaryawan = [], keHrd = {}, diganti = {}, n = 0; if (!hari.length) return 0;
  var semua = DB.all('Dokumen_Karyawan'); semua.forEach(function (d) { if (d.menggantikan && d.status === 'menunggu') diganti[d.menggantikan] = 1; });
  semua.forEach(function (d) {
    if (d.status !== 'sah' || !d.berlaku_sampai || diganti[d.id]) return; var k = DB.get('Karyawan', d.id_karyawan); if (!k || k.status !== 'aktif' || k.deleted_at) return;
    var sisa = selisihHari_(tanggal_(zonaKaryawan_(k)), d.berlaku_sampai), J = jenisDokumen_(d.jenis), lama = sisa === 0 ? 'hari ini' : sisa + ' hari lagi'; if (hari.indexOf(sisa) === -1) return;
    if (!J || !J.hrd) keKaryawan.push({ penerima: penerimaDari_(k), vars: { dokumen: namaDok_(d), tanggal: tglIndo_(d.berlaku_sampai), sisa: lama, link: tautan_('dokumen') }, refId: d.id });
    if (!lewatiNotif_(k)) hrdUntuk_(k).forEach(function (o) { (keHrd[o.id] = keHrd[o.id] || []).push('- ' + namaDok_(d) + ', ' + k.nama + ': ' + tglIndo_(d.berlaku_sampai) + ' (' + lama + ')'); });
  });
  if (keKaryawan.length) n += kirimNotif_('DOKUMEN_BERAKHIR', keKaryawan) || 0;
  Object.keys(keHrd).forEach(function (id) { var b = keHrd[id]; n += kirimNotif_('DOKUMEN_BERAKHIR_HRD', [{ penerima: penerimaDari_(DB.get('Karyawan', id)), vars: { jumlah: b.length, daftar: b.slice(0, 15).join('\n') + (b.length > 15 ? '\n- dan ' + (b.length - 15) + ' lainnya' : ''), ringkas: b[0].slice(2) + (b.length > 1 ? ', dan ' + (b.length - 1) + ' lainnya.' : '.'), link: tautan_('dokumen-tim?tab=habis') }, refId: tanggal_() }]) || 0; });
  return n;
}

function aksiDokumen_() {
  var PENGURUS = ['SUPERADMIN', 'HRD'], PELIHAT = ['SUPERADMIN', 'OWNER', 'HRD'], ADM = ['SUPERADMIN', 'OWNER', 'HRD', 'MANAGER'];
  /** karyawan yang dituju dan boleh dilihat. Jawaban untuk "tidak ada" dan "tidak berhak" sengaja sama. */
  var tuju = function (me, id, boleh) { var k = DB.get('Karyawan', id || me.id); wajib_(k && !k.deleted_at && (k.id === me.id || boleh(me, k)), 'Karyawan tidak ditemukan dalam cakupan Anda.'); return k; };
  var milik = function (me, id) { var d = dok_(id), k = d && DB.get('Karyawan', d.id_karyawan); wajib_(k && (k.id === me.id || lihatDokumen_(me, k)), 'Dokumen tidak ditemukan. Mungkin sudah diganti atau dihapus.'); return { d: d, k: k }; };
  var tanggalBerlaku = function (v) { v = String(v || ''); wajib_(!v || (tglValid_(v) && v >= '2000-01-01' && v <= '2120-12-31'), 'Tanggal berlaku tidak valid.', { berlaku: 'Tanggal tidak valid.' }); return v; };
  return {
    'dokumen.saya': { fn: function (ctx) { wajibModul_('DOKUMEN'); return dataDokumen_(DB.get('Karyawan', ctx.me.id)); } },

    /* Karyawan: dokumennya sendiri. HRD: milik siapa pun di cakupannya, langsung sah. */
    'dokumen.unggah': { tulis: true, lockSendiri: true, fn: function (ctx, p) {
      wajibModul_('DOKUMEN');
      var me = ctx.me, k = tuju(me, p.id_karyawan, urusDokumen_), urus = urusDokumen_(me, k), jenis = String(p.jenis || ''), J = jenisDokumen_(jenis), judul = teks_(p.judul, 80), hariIni = tanggal_(zonaKaryawan_(k));
      wajib_(J, 'Pilih jenis dokumen.', { jenis: 'Wajib dipilih.' });
      wajib_(!J.hrd || urus, J.n + ' diunggah oleh HRD.', { jenis: 'Hanya HRD.' });
      wajib_(!J.judul || judul.length >= 3, 'Tuliskan nama dokumennya.', { judul: 'Wajib diisi.' });
      var berlaku = tanggalBerlaku(p.berlaku); wajib_(!berlaku || urus || berlaku >= hariIni, 'Tanggal ini sudah lewat. Unggah dokumen yang masih berlaku.', { berlaku: 'Sudah lewat.' });
      var isi = bacaBerkasDok_(p.berkas), ukuran = isi.bytes.length, pesan = urus ? J.n + ' ' + (k.id === me.id ? '' : k.nama + ' ') + 'tersimpan.' : J.n + ' terkirim. HRD akan memeriksanya.';
      // kiriman yang sama dalam 10 menit (jaringan putus lalu ditekan lagi) tidak disimpan dua kali
      var sudah = function () { var batas = fmt_(new Date(Date.now() - 600000), ZONA_DEFAULT, 'yyyy-MM-dd HH:mm:ss'), a = DB.find('Dokumen_Karyawan', function (d) { return d.id_karyawan === k.id && d.jenis === jenis && num_(d.ukuran) === ukuran && (d.judul || '') === judul && (d.berlaku_sampai || '') === berlaku && d.diunggah_oleh === me.id && d.created_at >= batas && d.status !== 'ulang'; }); return a ? { id: a.id, pesan: pesan, ulang: true } : null; };
      var dulu = sudah(); if (dulu) return dulu;
      var ganti = function () { var g = p.ganti ? dok_(p.ganti) : null; wajib_(!p.ganti || (g && g.id_karyawan === k.id && g.jenis === jenis), 'Dokumen yang akan diganti tidak ditemukan. Muat ulang halaman ini.'); return g; }; ganti();
      wajib_(DB.all('Dokumen_Karyawan').filter(function (d) { return d.id_karyawan === k.id; }).length < DOKUMEN_PER_ORANG, 'Sudah ada ' + DOKUMEN_PER_ORANG + ' dokumen. Hapus yang tidak dipakai lebih dulu.');
      var berkas = folderDokumen_().createFile(Utilities.newBlob(isi.bytes, isi.tipe, String(k.nik).replace(/[^\w.-]/g, '_') + '_' + jenis + '_' + hariIni + (isi.tipe === 'application/pdf' ? '.pdf' : isi.tipe === 'image/png' ? '.png' : isi.tipe === 'image/webp' ? '.webp' : '.jpg'))).getId(), buang = [], hasil;
      try {
        hasil = kunci_(function () {
          var ada = sudah(); if (ada) { buang.push(berkas); return ada; }
          var g = ganti(), menggantikan = '', lama = DB.all('Dokumen_Karyawan').filter(function (d) { return d.id_karyawan === k.id && d.jenis === jenis && (!J.banyak || (g && (d.id === g.id || d.menggantikan === g.id))); });
          lama.forEach(function (d) {
            if (!urus && d.status === 'sah') { menggantikan = d.id; return; }                          // yang sah tetap dipakai sampai penggantinya diperiksa
            if (d.menggantikan && !menggantikan && dok_(d.menggantikan)) menggantikan = d.menggantikan; buang.push(lepasDok_(d));
          });
          if (urus && menggantikan && dok_(menggantikan)) { buang.push(lepasDok_(dok_(menggantikan))); menggantikan = ''; }
          var w = waktu_(), x = DB.insert('Dokumen_Karyawan', [{ id_karyawan: k.id, jenis: jenis, judul: judul, berlaku_sampai: berlaku, berkas: berkas, tipe: isi.tipe, ukuran: ukuran, status: urus ? 'sah' : 'menunggu', catatan: '', menggantikan: urus ? '' : menggantikan, diunggah_oleh: me.id, diperiksa_oleh: urus ? me.id : '', diperiksa_pada: urus ? w : '' }])[0];
          audit_(ctx, 'dokumen.unggah', 'Dokumen_Karyawan', x.id, null, { karyawan: k.nama, dokumen: namaDok_(x), berlaku_sampai: berlaku, diganti: lama.length });
          if (p.sp && urus) kaitkanSalinanSp_(p.sp, k, x.id);
          return { id: x.id, pesan: pesan };
        });
      } catch (e) { buangBerkasDok_([berkas]); throw e; }
      buangBerkasDok_(buang); return hasil;
    } },

    /* isi berkas: selalu dibaca langsung dari Drive */
    'dokumen.berkas': { fn: function (ctx, p) {
      wajibModul_('DOKUMEN'); var m = milik(ctx.me, p.id), b = null; try { var f = DriveApp.getFileById(m.d.berkas); if (!f.isTrashed()) b = f.getBlob(); } catch (e) { }
      wajib_(b, 'Berkasnya sudah tidak ada di Google Drive. Unggah ulang dokumen ini.');
      if (m.k.id !== ctx.me.id) audit_(ctx, 'dokumen.buka', 'Dokumen_Karyawan', m.d.id, null, { karyawan: m.k.nama, dokumen: namaDok_(m.d) });
      return { url: 'data:' + b.getContentType() + ';base64,' + Utilities.base64Encode(b.getBytes()), nama: namaDok_(m.d) };
    } },

    'dokumen.hapus': { tulis: true, lockSendiri: true, fn: function (ctx, p) {
      wajibModul_('DOKUMEN'); var id = kunci_(function () {
        var m = milik(ctx.me, p.id), urus = urusDokumen_(ctx.me, m.k); wajib_(urus || m.k.id === ctx.me.id, 'Anda hanya bisa melihat dokumen ini.'); wajib_(urus || m.d.status !== 'sah', 'Dokumen yang sudah diterima hanya bisa dihapus HRD.');
        audit_(ctx, 'dokumen.hapus', 'Dokumen_Karyawan', m.d.id, { karyawan: m.k.nama, dokumen: namaDok_(m.d), status: m.d.status }, null); return lepasDok_(m.d);
      }); buangBerkasDok_([id]); return { ok: true };
    } },

    /* HRD: sah, atau minta unggah ulang. 'lihat' = status yang tampil di layar, supaya keputusan dua orang tidak saling menimpa. */
    'dokumen.putus': { tulis: true, lockSendiri: true, roles: PENGURUS, fn: function (ctx, p) {
      wajibModul_('DOKUMEN'); var sah = p.keputusan === 'sah', catatan = teks_(p.catatan, 200), buang = []; wajib_(sah || p.keputusan === 'ulang', 'Keputusan tidak dikenal.'); wajib_(sah || catatan.length >= 3, 'Tuliskan yang perlu diperbaiki.', { catatan: 'Wajib diisi.' });
      var hasil = kunci_(function () {
        var m = milik(ctx.me, p.id), d = m.d, isi = { status: sah ? 'sah' : 'ulang', catatan: sah ? '' : catatan, diperiksa_oleh: ctx.me.id, diperiksa_pada: waktu_() }; wajib_(urusDokumen_(ctx.me, m.k), 'Anda hanya bisa melihat dokumen ini.');
        wajib_(d.status !== isi.status && (!p.lihat || p.lihat === d.status), 'Dokumen ini baru saja diperiksa orang lain. Muat ulang halaman ini.');
        if (sah && p.berlaku !== undefined) isi.berlaku_sampai = tanggalBerlaku(p.berlaku);
        if (sah) { var g = d.menggantikan && dok_(d.menggantikan); if (g && g.id_karyawan === d.id_karyawan) buang.push(lepasDok_(g)); isi.menggantikan = ''; }
        var dulu = { status: d.status, berlaku_sampai: d.berlaku_sampai }; DB.update('Dokumen_Karyawan', d.id, isi);
        audit_(ctx, 'dokumen.putus', 'Dokumen_Karyawan', d.id, dulu, { karyawan: m.k.nama, dokumen: namaDok_(d), status: isi.status, catatan: isi.catatan, berlaku_sampai: d.berlaku_sampai });
        if (!sah && m.k.id !== ctx.me.id) kirimNotif_('DOKUMEN_ULANG', [{ penerima: penerimaDari_(m.k), vars: { dokumen: namaDok_(d), catatan: catatan, link: tautan_('dokumen') }, refId: d.id }]);
        return { pesan: sah ? namaDok_(d) + ' ' + m.k.nama + ' diterima.' : m.k.nama + ' diminta mengunggah ulang ' + namaDok_(d) + '.' };
      }); buangBerkasDok_(buang); return hasil;
    } },
    'dokumen.ubah': { tulis: true, roles: PENGURUS, fn: function (ctx, p) {
      wajibModul_('DOKUMEN'); var m = milik(ctx.me, p.id), J = jenisDokumen_(m.d.jenis), isi = { judul: teks_(p.judul, 80), berlaku_sampai: tanggalBerlaku(p.berlaku) }; wajib_(urusDokumen_(ctx.me, m.k), 'Anda hanya bisa melihat dokumen ini.');
      wajib_(!J || !J.judul || isi.judul.length >= 3, 'Tuliskan nama dokumennya.', { judul: 'Wajib diisi.' });
      var lama = { judul: m.d.judul, berlaku_sampai: m.d.berlaku_sampai }; DB.update('Dokumen_Karyawan', m.d.id, isi); audit_(ctx, 'dokumen.ubah', 'Dokumen_Karyawan', m.d.id, lama, Object.assign({ karyawan: m.k.nama }, isi)); return { pesan: 'Perubahan disimpan.' };
    } },

    /* HRD: kelengkapan semua orang, yang menunggu diperiksa, dan yang segera berakhir */
    'dokumen.list': { roles: PELIHAT, fn: function (ctx, p) {
      wajibModul_('DOKUMEN');
      var me = ctx.me, lingkup = cakupan_(me), hariIni = tanggal_(), dok = petaOrang_('Dokumen_Karyawan'), kon = petaOrang_('Kontak_Darurat'), wajib = wajibDokumen_(), batas = tambahHari_(hariIni, DOKUMEN_JENDELA), periksa = [], habis = [], keluar = [], orang = [];
      var kepala = function (k) { return { idk: k.id, nik: k.nik, orang: k.nama, jabatan: k.jabatan, departemen: namaRef_('Departemen', k.id_departemen), id_departemen: k.id_departemen, cabang: namaRef_('Cabang', k.id_cabang), id_cabang: k.id_cabang }; };
      DB.all('Karyawan').filter(lingkup).forEach(function (k) {
        var d = dok[k.id] || [], ks = kon[k.id] || [], aktif = k.status === 'aktif', o = kepala(k);
        if (!aktif) { if (d.length || ks.length) keluar.push(Object.assign(o, { jumlah: d.length, kontak: ks.length, keluar: String(k.tanggal_keluar || '').slice(0, 10) })); return; }
        var adaPengganti = {}; d.forEach(function (x) { if (x.menggantikan && x.status === 'menunggu') adaPengganti[x.menggantikan] = 1; });
        d.forEach(function (x) {
          if (x.status === 'menunggu') periksa.push(Object.assign({}, o, ringkasDok_(x, hariIni)));
          if (x.status === 'sah' && x.berlaku_sampai && x.berlaku_sampai <= batas) habis.push(Object.assign({ pengganti: adaPengganti[x.id] ? 1 : 0 }, o, ringkasDok_(x, hariIni)));
        });
        if (!ditagihDokumen_(k) && !d.length) return;
        var s = {}; wajib.forEach(function (id) { s[id] = id === 'kontak' ? (ks.length ? 'sah' : '') : keadaanDok_(d, id, hariIni); });
        orang.push(Object.assign(o, { s: s, jumlah: d.length, tagih: ditagihDokumen_(k) ? 1 : 0, kurang: ditagihDokumen_(k) ? wajib.filter(function (id) { return s[id] !== 'sah' && s[id] !== 'menunggu'; }).length : 0 }));
      });
      var nama = function (a, b) { return a.orang < b.orang ? -1 : 1; };
      return { urus: levelFitur_(me, 'dokumen') === 'crud', wajib: wajib.map(function (id) { return { id: id, n: id === 'kontak' ? 'Kontak darurat' : jenisDokumen_(id).n, hrd: id !== 'kontak' && jenisDokumen_(id).hrd ? 1 : 0 }; }), jendela: DOKUMEN_JENDELA, bisaIngat: kanalAda_('DOKUMEN_KURANG'),
        orang: orang.sort(nama), periksa: periksa.sort(function (a, b) { return a.diunggah < b.diunggah ? -1 : 1; }), habis: habis.sort(function (a, b) { return a.berlaku < b.berlaku ? -1 : a.berlaku > b.berlaku ? 1 : nama(a, b); }), keluar: keluar.sort(nama) };
    } },
    'dokumen.orang': { roles: PELIHAT, fn: function (ctx, p) {
      wajibModul_('DOKUMEN'); var k = DB.get('Karyawan', p.id_karyawan); wajib_(k && !k.deleted_at && lihatDokumen_(ctx.me, k), 'Karyawan tidak ditemukan dalam cakupan Anda.');
      return Object.assign(dataDokumen_(k), { orang: { id: k.id, nik: k.nik, nama: k.nama, jabatan: k.jabatan, departemen: namaRef_('Departemen', k.id_departemen), no_hp: k.no_hp, status: k.status }, urus: urusDokumen_(ctx.me, k) });
    } },
    'dokumen.ingatkan': { tulis: true, roles: PENGURUS, fn: function (ctx, p) {
      wajibModul_('DOKUMEN'); wajib_(kanalAda_('DOKUMEN_KURANG'), 'Belum ada saluran yang aktif. Nyalakan notifikasi HP, WhatsApp, atau email di Pengaturan.');
      var dok = petaOrang_('Dokumen_Karyawan'), kon = petaOrang_('Kontak_Darurat'), c = CacheService.getScriptCache(), h = { terkirim: 0, sudah: 0, tanpaSaluran: 0 };
      (Array.isArray(p.ids) ? p.ids.slice(0, 500) : []).forEach(function (id) {
        var k = DB.get('Karyawan', id); if (!k || !urusDokumen_(ctx.me, k)) return; var kurang = kurangDokumen_(k, dok[id] || [], (kon[id] || []).length, tanggal_(zonaKaryawan_(k))).filter(function (x) { return !x.hrd; }); if (!kurang.length) return;
        if (c.get('dki_' + id)) { h.sudah++; return; }                                           // paling sering sekali dalam 6 jam
        if (kirimNotif_('DOKUMEN_KURANG', [{ penerima: penerimaDari_(k), vars: { daftar: kurang.map(function (x) { return x.n; }).join(', '), link: tautan_('dokumen') }, refId: k.id }])) { h.terkirim++; c.put('dki_' + id, '1', 21600); } else h.tanpaSaluran++;
      });
      audit_(ctx, 'dokumen.ingatkan', 'Dokumen_Karyawan', '', null, h); return h;
    } },
    /* karyawan yang sudah keluar: semua dokumen dan kontak daruratnya dihapus sekaligus */
    'dokumen.hapusSemua': { tulis: true, lockSendiri: true, roles: PENGURUS, fn: function (ctx, p) {
      wajibModul_('DOKUMEN'); var buang = [], n = kunci_(function () {
        var k = DB.get('Karyawan', p.id_karyawan); wajib_(k && urusDokumen_(ctx.me, k), 'Karyawan tidak ditemukan dalam cakupan Anda.'); wajib_(k.status !== 'aktif', 'Hanya untuk karyawan yang sudah keluar.');
        var d = DB.all('Dokumen_Karyawan').filter(function (x) { return x.id_karyawan === k.id; }), ks = DB.all('Kontak_Darurat').filter(function (x) { return x.id_karyawan === k.id; }); wajib_(d.length + ks.length > 0, 'Tidak ada dokumen yang tersimpan.');
        d.forEach(function (x) { buang.push(lepasDok_(x)); }); ks.forEach(lepasKontak_); audit_(ctx, 'dokumen.hapusSemua', 'Dokumen_Karyawan', k.id, { karyawan: k.nama, dokumen: d.map(namaDok_).join(', '), kontak: ks.length }, null); return d.length;
      }); buangBerkasDok_(buang); return { jumlah: n };
    } },

    /* ---------- Kontak darurat ---------- */
    'kontak.simpan': { tulis: true, fn: function (ctx, p) {
      wajibModul_('DOKUMEN'); var k = tuju(ctx.me, p.id_karyawan, function (me, o) { return bolehKontak_(me, o, true); }), baru = bersihKontak_(k, p.daftar), lama = DB.all('Kontak_Darurat').filter(function (x) { return x.id_karyawan === k.id; }).sort(function (a, b) { return num_(a.urutan) - num_(b.urutan); });
      baru.forEach(function (x, i) { var isi = Object.assign({ urutan: i + 1 }, x); if (lama[i]) DB.update('Kontak_Darurat', lama[i].id, isi); else DB.insert('Kontak_Darurat', [Object.assign({ id_karyawan: k.id }, isi)]); }); lama.slice(baru.length).forEach(lepasKontak_);
      audit_(ctx, 'kontak.simpan', 'Kontak_Darurat', k.id, { jumlah: lama.length }, { karyawan: k.nama, jumlah: baru.length, hubungan: baru.map(function (x) { return x.hubungan; }).join(', ') });   // nama dan nomor orang lain tidak disalin ke audit
      return { kontak: baru, pesan: baru.length ? 'Kontak darurat disimpan.' : 'Kontak darurat dihapus.' };
    } },
    'kontak.orang': { roles: ADM, fn: function (ctx, p) {
      wajibModul_('DOKUMEN'); var k = DB.get('Karyawan', p.id_karyawan); wajib_(k && !k.deleted_at && bolehKontak_(ctx.me, k, false), 'Karyawan tidak ditemukan dalam cakupan Anda.'); return { kontak: kontakDari_(k.id), ubah: bolehKontak_(ctx.me, k, true), hubungan: HUBUNGAN_DARURAT, maksKontak: KONTAK_MAKS };
    } },
    'kontak.list': { roles: ADM, fn: function (ctx) {
      wajibModul_('DOKUMEN'); var kon = petaOrang_('Kontak_Darurat'), lingkup = cakupan_(ctx.me);
      return { daftar: DB.all('Karyawan').filter(function (k) { return k.status === 'aktif' && lingkup(k); }).map(function (k) { return { id: k.id, nik: k.nik, nama: k.nama, jabatan: k.jabatan, departemen: namaRef_('Departemen', k.id_departemen), id_departemen: k.id_departemen, cabang: namaRef_('Cabang', k.id_cabang), id_cabang: k.id_cabang, no_hp: k.no_hp, tagih: ditagihDokumen_(k) ? 1 : 0, kontak: susunKontak_(kon[k.id] || []) }; }).sort(function (a, b) { return a.nama < b.nama ? -1 : 1; }) };
    } }
  };
}
function lepasKontak_(x) { DB.update('Kontak_Darurat', x.id, { deleted_at: waktu_(), nama: '', no_hp: '', catatan: '' }); }

/* ---------- Data contoh ----------
 * isiContohDokumen(): menambah dokumen dan kontak darurat contoh untuk karyawan contoh yang SUDAH ada. Jalankan dari editor bila perlu. Aman diulang. */
function isiContohDokumen() { pastikanSkema_(); var h = ''; kunci_(function () { h = contohDokumen_(Date.now()); }); Logger.log('✅ Contoh: ' + h); return h; }
function contohDokumen_(now) {
  var orang = DB.all('Karyawan').filter(penandaContoh_), idc = {}, hari = tanggal_(ZONA_DEFAULT, new Date(now)), acak = prngContoh_(20270101), berkas = {}, dok = [], kontak = [], hrd = orang.filter(function (k) { return k.role === 'HRD'; })[0]; orang.forEach(function (k) { idc[k.id] = 1; });
  if (!orang.length) return 'belum ada karyawan contoh. Jalankan isiDataContoh() dulu.'; if (DB.all('Dokumen_Karyawan').some(function (d) { return idc[d.id_karyawan]; })) return 'dokumen contoh sudah ada.';
  var folder = (function () { var root = DriveApp.getFolderById(prop_('FOLDER_ROOT')), it = root.getFoldersByName('Foto Contoh'); while (it.hasNext()) { var f = it.next(); if (!f.isTrashed()) return f; } return root.createFolder('Foto Contoh'); })();
  var gambar = function (j) { if (!berkas[j]) { var s = gambarDokContoh_(JENIS_DOKUMEN[j].n); berkas[j] = { id: folder.createFile(Utilities.newBlob(s, 'image/svg+xml', 'dokumen-contoh-' + j + '.svg')).getId(), n: s.length }; } return berkas[j]; };   // satu gambar per jenis, dipakai bersama
  var pukul = function (lalu) { return tambahHari_(hari, -lalu) + ' ' + ('0' + (8 + Math.floor(acak() * 9))).slice(-2) + ':' + ('0' + Math.floor(acak() * 60)).slice(-2) + ':00'; };
  var buat = function (k, j, status, lalu, lain) { lain = lain || {}; var g = gambar(j), oleh = JENIS_DOKUMEN[j].hrd && hrd ? hrd.id : k.id, w = pukul(lalu), cek = status === 'menunggu' ? '' : pukul(Math.max(0, lalu - 1)); if (cek && cek < w) cek = w; if (cek && cek.slice(0, 10) === hari) cek = w;
    dok.push({ id_karyawan: k.id, jenis: j, judul: lain.judul || '', berlaku_sampai: lain.berlaku || '', berkas: g.id, tipe: 'image/svg+xml', ukuran: g.n, status: status, catatan: lain.catatan || '', menggantikan: '', diunggah_oleh: oleh, diperiksa_oleh: cek && hrd ? hrd.id : '', diperiksa_pada: cek, created_at: w, updated_at: cek || w }); };
  var NAMA = ['Sri Hartati', 'Ahmad Yani', 'Siti Maryam', 'Hendra Gunawan', 'Ratna Dewi', 'Bambang Irawan', 'Lina Kusuma', 'Dedi Setiadi'], coba = cariAkun_('karyawan'), no = 0, menunggu = 0;
  orang.forEach(function (k, i) {
    if (k.role === 'OWNER' || k.status !== 'aktif') return; var aku = coba && coba.id === k.id, r = i * 7 % 10;
    if (aku) {
      buat(k, 'ktp', 'sah', 40); buat(k, 'kk', 'ulang', 2, { catatan: 'Bagian bawah kartu terpotong. Foto ulang sampai keempat sudutnya terlihat.' }); buat(k, 'sim', 'sah', 40, { judul: 'SIM A', berlaku: tambahHari_(hari, 18) }); buat(k, 'kontrak', 'sah', 38);
    } else {
      if (r !== 3) buat(k, 'ktp', r === 6 && menunggu++ < 3 ? 'menunggu' : 'sah', r === 6 ? 1 : 20 + i);
      if (r !== 3 && r !== 8) buat(k, 'kk', r === 5 ? 'menunggu' : 'sah', r === 5 ? 2 : 20 + i);
      if (r < 5) buat(k, 'npwp', 'sah', 19 + i); if (r > 5) buat(k, 'ijazah', 'sah', 21 + i, { judul: r > 7 ? 'S1' : 'SMA' });
      if (/Gudang|Sales|Kurir|Sopir|Logistik/i.test(k.jabatan)) buat(k, 'sim', 'sah', 25 + i, { judul: 'SIM C', berlaku: tambahHari_(hari, [5, 26, -9, 400, 700][i % 5]) });
      if (r === 1) buat(k, 'sertifikat', 'sah', 30 + i, { judul: 'K3 Umum', berlaku: tambahHari_(hari, 44) });
      if (String(k.status_kerja).indexOf('PKWT') > -1) buat(k, 'kontrak', 'sah', 30 + i);
    }
    if (aku || r !== 2) { kontak.push({ id_karyawan: k.id, urutan: 1, nama: NAMA[i % 8] + ' (contoh)', hubungan: HUBUNGAN_DARURAT[i % 4], no_hp: '0800000' + ('00' + (++no)).slice(-3), catatan: i % 3 ? '' : 'Lebih mudah dihubungi sore hari' }); if (i % 4 === 0) kontak.push({ id_karyawan: k.id, urutan: 2, nama: NAMA[(i + 3) % 8] + ' (contoh)', hubungan: 'Kerabat', no_hp: '0800000' + ('00' + (++no)).slice(-3), catatan: '' }); }
  });
  DB.insert('Dokumen_Karyawan', dok); DB.insert('Kontak_Darurat', kontak); return dok.length + ' dokumen dan ' + kontak.length + ' kontak darurat.';
}
/** gambar dokumen contoh: lembar kosong bertulisan CONTOH, sama sekali tidak meniru dokumen resmi */
function gambarDokContoh_(nama) {
  var s = '', y; for (y = 190; y < 400; y += 34) s += '<rect x="60" y="' + y + '" width="' + (y % 3 ? 340 : 250) + '" height="12" rx="6" fill="#DDE3EB"/>';
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 720 460" width="1080" height="690" font-family="Arial, sans-serif" fill="#1F2D42"><rect width="720" height="460" rx="24" fill="#F7F9FC"/><rect x="12" y="12" width="696" height="436" rx="18" fill="none" stroke="#C9D2DE" stroke-width="3"/>' +
    '<text x="60" y="88" font-size="32" font-weight="700">' + nama + '</text><text x="60" y="124" font-size="19" fill="#5B6676">Lembar contoh untuk uji coba aplikasi</text>' + s + '<rect x="470" y="180" width="190" height="210" rx="14" fill="#E6EBF2"/><circle cx="565" cy="260" r="38" fill="#C9D2DE"/><path d="M500 390c4-62 126-62 130 0z" fill="#C9D2DE"/>' +
    '<text x="360" y="290" font-size="104" font-weight="700" text-anchor="middle" fill="#B3261E" fill-opacity=".16" transform="rotate(-18 360 250)">CONTOH</text></svg>';
}

/* ===== backend/19_Peringatan.gs ===== */
/**
 * ============================================================
 *  SURAT PERINGATAN (server 1.13.0)
 *  - Atasan mengusulkan ('usulan') → HRD menerbitkan ('terbit') atau menolak ('ditolak'). HRD juga bisa langsung menerbitkan.
 *  - Surat yang sudah terbit tidak bisa diubah. Bila keliru: dicabut dengan alasan ('dicabut'), lalu dibuat yang baru.
 *  - SP 1, 2, dan 3 berurutan. Tingkat yang disarankan dihitung dari surat yang masih berlaku; melompati urutan wajib disertai dasarnya.
 *    Setiap surat berlaku paling lama 6 bulan, kecuali peraturan perusahaan menentukan lain (SP_BERLAKU_BULAN).
 *  - Karyawan menandai "sudah membaca" (bukan persetujuan atas isinya) dan boleh menulis satu tanggapan.
 *  - Yang melihat: karyawannya sendiri, atasannya, dan peran dengan hak "Surat peringatan". Pengurus tidak bisa membuka surat miliknya sendiri dari halaman HRD.
 *  - Isi notifikasi sengaja tidak menyebut kata "peringatan": layar HP bisa terbaca orang lain.
 *  Bisa dimatikan di Pengaturan (MODUL_PERINGATAN).
 * ============================================================
 */
var SP_MUNDUR = 366, SP_ABSEN_HARI = 60, SP_LIHAT_HARI = [2, 5], SP_LAPOR_HARI = 3;      // mundur: surat lama di kertas masih bisa dicatat. Sisanya: hari pengingat bila surat belum dibaca
var ROMAWI = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];

function tingkatSp_(id) { return Object.prototype.hasOwnProperty.call(TINGKAT_SP, id) ? TINGKAT_SP[id] : null; }
function sp_(id) { var x = DB.get('Surat_Peringatan', String(id || '')); return x && !x.deleted_at ? x : null; }
/** atasan hanya orang yang benar-benar dipimpinnya, bukan semua rekan sedepartemen. Surat milik sendiri dibuka lewat halaman karyawan, bukan dari sini. */
function cakupanSp_(me) { var f = cakupan_(me); return function (k) { return !!k && k.id !== me.id && (me.role === 'MANAGER' ? kelolaKaryawan_(me, k) : f(k)); }; }
function lihatSp_(me, k) { return levelFitur_(me, 'peringatan') !== 'tidak' && cakupanSp_(me)(k); }
function urusSp_(me, k) { return levelFitur_(me, 'peringatan') === 'crud' && cakupanSp_(me)(k); }
function usulSp_(me, k) { return me.role === 'MANAGER' && lihatSp_(me, k); }
/** Owner dan Super Admin tidak diberi surat lewat aplikasi */
function bolehDiberiSp_(k) { return !!k && !k.deleted_at && k.status === 'aktif' && k.role !== 'OWNER' && k.role !== 'SUPERADMIN'; }
function bulanSp_() { return Math.max(1, Math.round(settingAngka_('SP_BERLAKU_BULAN'))); }
function suratDari_(id) { return DB.all('Surat_Peringatan').filter(function (x) { return x.id_karyawan === id; }); }
/** surat yang boleh dilihat karyawannya. Usulan dan usulan yang ditolak tidak pernah diperlihatkan. */
function suratSaya_(id) { return suratDari_(id).filter(function (x) { return x.status === 'terbit' || x.status === 'dicabut'; }); }

/** SP (bukan teguran) yang berlaku pada tanggal itu */
function spBerlaku_(x, tgl) { var T = tingkatSp_(x.tingkat); return x.status === 'terbit' && !!T && T.urut > 0 && x.tanggal_surat <= tgl && x.berlaku_sampai >= tgl; }
/** tingkat berikutnya menurut urutan → {tingkat, urut, dari: surat yang masih berlaku, mentok: SP terakhir masih berlaku} */
function saranSp_(surat, tgl) {
  var atas = null; surat.forEach(function (x) { if (spBerlaku_(x, tgl) && (!atas || tingkatSp_(x.tingkat).urut > tingkatSp_(atas.tingkat).urut || (tingkatSp_(x.tingkat).urut === tingkatSp_(atas.tingkat).urut && x.berlaku_sampai > atas.berlaku_sampai))) atas = x; });
  var n = atas ? tingkatSp_(atas.tingkat).urut : 0; return { tingkat: 'sp' + Math.min(3, n + 1), urut: Math.min(3, n + 1), dari: atas, mentok: n >= 3 };
}
/** nomor otomatis, urut per tahun. Nomor yang sudah dipakai (mis. diketik sendiri) dilewati. */
function nomorSp_(tingkat, tgl) {
  var th = tgl.slice(0, 4), ada = {}, n = 0, pola = setting_('SP_NOMOR'), s; if (pola.indexOf('{urut}') < 0) pola = PENGATURAN_DEFAULT.SP_NOMOR[0];
  DB.all('Surat_Peringatan').forEach(function (x) { if (!x.nomor) return; ada[String(x.nomor).toLowerCase()] = 1; if (String(x.tanggal_surat).slice(0, 4) === th) n = Math.max(n, num_(x.urut)); });
  do { n++; s = pola.replace(/\{(\w+)\}/g, function (m, k) { return k === 'urut' ? ('00' + n).slice(-Math.max(3, String(n).length)) : k === 'tingkat' ? tingkatSp_(tingkat).kode : k === 'bulan' ? ROMAWI[+tgl.slice(5, 7) - 1] : k === 'tahun' ? th : m; }); } while (ada[s.toLowerCase()]);
  return { nomor: s, urut: n };
}
/** keadaan untuk ditampilkan: 'usulan' | 'ditolak' | 'dicabut' | 'berlaku' | 'berakhir' | 'teguran' */
function keadaanSp_(x, hariIni) { return x.status !== 'terbit' ? x.status : tingkatSp_(x.tingkat).urut < 1 ? 'teguran' : x.berlaku_sampai >= hariIni ? 'berlaku' : 'berakhir'; }
function ringkasSp_(x, hariIni) {
  var T = tingkatSp_(x.tingkat);
  return { id: x.id, tingkat: x.tingkat, nama: T ? T.n : '', nomor: x.nomor || '', keadaan: keadaanSp_(x, hariIni), pelanggaran: x.pelanggaran, kejadian: x.tanggal_kejadian, surat: x.tanggal_surat || '', berlaku: x.berlaku_sampai || '', sisa: x.berlaku_sampai ? selisihHari_(hariIni, x.berlaku_sampai) : null,
    terbit: x.terbit_pada || '', dibuka: x.dibuka_pada || '', diterima: x.diterima_pada || '', ditanggapi: x.tanggapan ? 1 : 0, dibuat: x.created_at };
}
function rincianSp_(x, hariIni, pengurus) {
  var o = Object.assign(ringkasSp_(x, hariIni), { uraian: x.uraian, dasar: x.dasar || '', perbaikan: x.perbaikan || '', alasan: x.alasan_tingkat || '', tanggapan: x.tanggapan || '', ditanggapi_pada: x.tanggapan_pada || '', dicabut: x.dicabut_pada || '', alasan_cabut: x.alasan_cabut || '', kepala: parseJson_(x.kepala, {}) });
  var s = x.salinan && dok_(x.salinan); if (s && s.id_karyawan === x.id_karyawan) o.salinan = { id: s.id, nama: namaDok_(s), tipe: s.tipe === 'application/pdf' ? 'pdf' : 'gambar' };
  if (!pengurus) return o;
  if (x.diusulkan_oleh) { o.pengusul = namaRef_('Karyawan', x.diusulkan_oleh); o.diusulkan = x.created_at; } if (x.diterbitkan_oleh) o.penerbit = namaRef_('Karyawan', x.diterbitkan_oleh); if (x.dicabut_oleh) o.pencabut = namaRef_('Karyawan', x.dicabut_oleh); o.catatan = x.catatan || ''; return o;
}
function kepalaSp_(k) { return { idk: k.id, nik: k.nik, orang: k.nama, jabatan: k.jabatan, departemen: namaRef_('Departemen', k.id_departemen), id_departemen: k.id_departemen, cabang: namaRef_('Cabang', k.id_cabang), id_cabang: k.id_cabang, aktif: k.status === 'aktif' ? 1 : 0 }; }
function alamatSp_(k) { var c = DB.get('Cabang', k.id_cabang); return c ? c.alamat || '' : ''; }
/** untuk Beranda dan lonceng: surat milik sendiri yang belum ditandai sudah dibaca */
function suratBelum_(id) { return DB.all('Surat_Peringatan').filter(function (x) { return x.id_karyawan === id && x.status === 'terbit' && !x.diterima_pada; }); }

/** bahan uraian: hari alpa dan terlambat dalam 60 hari terakhir, supaya HRD tidak menyalin dari laporan.
 * Alpa dihitung sejak absen pertamanya dalam rentang itu: hari sebelum orangnya memakai aplikasi tidak boleh masuk surat peringatan. */
function absenSp_(k) {
  var sampai = tanggal_(zonaKaryawan_(k)), dari = tambahHari_(sampai, 1 - SP_ABSEN_HARI), kx = konteksHari_(dari, sampai, function (r) { return r.id_karyawan === k.id; }), o = { dari: dari, sampai: sampai, alpa: [], telat: [] }, pernah = false;
  rentangTanggal_(dari, sampai).forEach(function (t) { var s = statusHari_(k, t, kx); if (s.masuk) pernah = true; if (s.kode === 'alpa' && pernah) o.alpa.push(t); if (s.masuk && s.masuk.status !== 'ditandai' && num_(s.masuk.telat_menit) > 0) o.telat.push([t, num_(s.masuk.telat_menit)]); });
  return o;
}

/* ---------- Pengingat (pemicu harian) ---------- */
function ingatkanPeringatan_() {
  if (!modulAktif_('PERINGATAN')) return 0;
  var ingat = [], habis = [], keHrd = {}, n = 0;
  DB.all('Surat_Peringatan').forEach(function (x) {
    if (x.status !== 'terbit') return; var k = DB.get('Karyawan', x.id_karyawan); if (!k || k.status !== 'aktif' || k.deleted_at) return;
    var hariIni = tanggal_(zonaKaryawan_(k)), umur = selisihHari_(String(x.terbit_pada).slice(0, 10), hariIni), v = { nomor: x.nomor, link: tautan_('surat') };
    if (!x.diterima_pada && SP_LIHAT_HARI.indexOf(umur) > -1) ingat.push({ penerima: penerimaDari_(k), vars: v, refId: x.id });
    if (!x.diterima_pada && umur === SP_LAPOR_HARI && !lewatiNotif_(k)) hrdUntuk_(k).forEach(function (o) { (keHrd[o.id] = keHrd[o.id] || []).push('- ' + k.nama + ', nomor ' + x.nomor + (x.dibuka_pada ? ' (sudah dibuka)' : ' (belum dibuka)')); });
    if (tingkatSp_(x.tingkat).urut > 0 && x.berlaku_sampai === tambahHari_(hariIni, -1)) habis.push({ penerima: penerimaDari_(k), vars: v, refId: x.id });
  });
  if (ingat.length) n += kirimNotif_('SP_INGAT', ingat) || 0; if (habis.length) n += kirimNotif_('SP_BERAKHIR', habis) || 0;
  Object.keys(keHrd).forEach(function (id) { var b = keHrd[id]; n += kirimNotif_('SP_INGAT_HRD', [{ penerima: penerimaDari_(DB.get('Karyawan', id)), vars: { jumlah: b.length, daftar: b.slice(0, 15).join('\n') + (b.length > 15 ? '\n- dan ' + (b.length - 15) + ' lainnya' : ''), link: tautan_('peringatan?tab=berlaku') }, refId: tanggal_() }]) || 0; });
  return n;
}

function aksiPeringatan_() {
  var PENGURUS = ['SUPERADMIN', 'HRD'], PELIHAT = ['SUPERADMIN', 'OWNER', 'HRD', 'MANAGER'];
  var hariOrang = function (k) { return tanggal_(zonaKaryawan_(k)); };
  /** surat milik orang yang sedang masuk */
  var milikku = function (ctx, id) { var x = sp_(id); wajib_(x && x.id_karyawan === ctx.me.id && (x.status === 'terbit' || x.status === 'dicabut'), 'Surat tidak ditemukan.'); return x; };
  /** surat orang lain. Jawaban untuk "tidak ada" dan "tidak berhak" sengaja sama. */
  var surat = function (ctx, id, boleh) { var x = sp_(id), k = x && DB.get('Karyawan', x.id_karyawan); wajib_(k && (boleh || lihatSp_)(ctx.me, k), 'Surat tidak ditemukan dalam cakupan Anda. Muat ulang halaman ini.'); return { x: x, k: k }; };
  var tuju = function (ctx, id, boleh) { var k = DB.get('Karyawan', id); wajib_(k && !k.deleted_at && boleh(ctx.me, k), 'Karyawan tidak ditemukan dalam cakupan Anda.', { id_karyawan: 'Pilih karyawan.' }); wajib_(bolehDiberiSp_(k), k.status === 'aktif' ? 'Owner dan Super Admin tidak diberi surat lewat aplikasi.' : 'Karyawan ini sudah tidak aktif.', { id_karyawan: 'Tidak bisa dipilih.' }); return k; };
  /** isian yang sama untuk usulan dan surat: apa, kapan, dan ceritanya */
  var bacaIsi = function (p, batas, f) {
    var o = { pelanggaran: String(p.pelanggaran || ''), tanggal_kejadian: String(p.kejadian || ''), uraian: teks_(p.uraian, 1500) };
    if (JENIS_PELANGGARAN.indexOf(o.pelanggaran) < 0) f.pelanggaran = 'Pilih salah satu.';
    if (!tglValid_(o.tanggal_kejadian)) f.kejadian = 'Wajib diisi.'; else if (o.tanggal_kejadian > batas) f.kejadian = 'Tidak boleh sesudah ' + (p.surat ? 'tanggal surat.' : 'hari ini.'); else if (o.tanggal_kejadian < tambahHari_(batas, -SP_MUNDUR)) f.kejadian = 'Terlalu lama, lebih dari setahun.';
    if (o.uraian.length < 15) f.uraian = 'Ceritakan kejadiannya, paling sedikit 15 huruf.'; return o;
  };
  var periksa = function (f) { if (Object.keys(f).length) throw galat_('VALIDATION', 'Lengkapi isian yang ditandai.', f); };
  var baru10 = function () { return fmt_(new Date(Date.now() - 600000), ZONA_DEFAULT, 'yyyy-MM-dd HH:mm:ss'); };

  return {
    /* ---------- Karyawan: surat miliknya sendiri ---------- */
    'sp.saya': { fn: function (ctx) {
      wajibModul_('PERINGATAN'); var k = DB.get('Karyawan', ctx.me.id), h = hariOrang(k);
      return { daftar: suratSaya_(k.id).sort(function (a, b) { return a.terbit_pada < b.terbit_pada ? 1 : -1; }).map(function (x) { return rincianSp_(x, h, false); }) };
    } },
    'sp.buka': { tulis: true, fn: function (ctx, p) { wajibModul_('PERINGATAN'); var x = milikku(ctx, p.id); if (!x.dibuka_pada) DB.update('Surat_Peringatan', x.id, { dibuka_pada: waktu_() }); return { dibuka: x.dibuka_pada }; } },
    'sp.terima': { tulis: true, fn: function (ctx, p) {
      wajibModul_('PERINGATAN'); var x = milikku(ctx, p.id), w = waktu_(); wajib_(x.status === 'terbit', 'Surat ini sudah dicabut, jadi tidak perlu ditandai.');
      if (!x.diterima_pada) { DB.update('Surat_Peringatan', x.id, { diterima_pada: w, dibuka_pada: x.dibuka_pada || w }); audit_(ctx, 'sp.terima', 'Surat_Peringatan', x.id, null, { nomor: x.nomor }); } return { diterima: x.diterima_pada };
    } },
    'sp.tanggapi': { tulis: true, fn: function (ctx, p) {
      wajibModul_('PERINGATAN'); var x = milikku(ctx, p.id), isi = teks_(p.isi, 1500), k = DB.get('Karyawan', ctx.me.id), w = waktu_(); wajib_(x.status === 'terbit', 'Surat ini sudah dicabut, jadi tidak perlu ditanggapi.'); wajib_(!x.tanggapan, 'Tanggapan Anda sudah terkirim dan tidak bisa diubah.'); wajib_(isi.length >= 5, 'Tuliskan tanggapan Anda.', { isi: 'Wajib diisi.' });
      DB.update('Surat_Peringatan', x.id, { tanggapan: isi, tanggapan_pada: w, diterima_pada: x.diterima_pada || w, dibuka_pada: x.dibuka_pada || w }); audit_(ctx, 'sp.tanggapi', 'Surat_Peringatan', x.id, null, { nomor: x.nomor });
      kirimKeAdmin_('SP_TANGGAPAN', k, { nama_karyawan: k.nama, nomor: x.nomor, link: tautan_('peringatan?surat=' + x.id) }, x.id); return { pesan: 'Tanggapan Anda terkirim ke HRD.' };
    } },

    /* ---------- HRD dan atasan ---------- */
    'sp.list': { roles: PELIHAT, fn: function (ctx) {
      wajibModul_('PERINGATAN'); var me = ctx.me, lingkup = cakupanSp_(me), peta = petaOrang_('Surat_Peringatan'), daftar = [];
      DB.all('Karyawan').forEach(function (k) {
        if (!peta[k.id] || !lingkup(k)) return; var h = hariOrang(k), o = kepalaSp_(k);
        peta[k.id].forEach(function (x) { var r = Object.assign({}, o, ringkasSp_(x, h)); if (x.diusulkan_oleh) { r.pengusul = namaRef_('Karyawan', x.diusulkan_oleh); r.usulanku = x.diusulkan_oleh === me.id ? 1 : 0; } if (x.status === 'usulan') r.saran = tingkatSp_(saranSp_(peta[k.id], h).tingkat).n; if (x.status === 'ditolak') r.catatan = x.catatan || ''; daftar.push(r); });
      });
      var urus = levelFitur_(me, 'peringatan') === 'crud', usul = me.role === 'MANAGER';
      // yang bisa dipilih saat membuat surat, beserta surat tertinggi yang masih berlaku
      var pilihan = urus || usul ? DB.all('Karyawan').filter(function (k) { return bolehDiberiSp_(k) && lingkup(k); }).map(function (k) { var s = peta[k.id] ? saranSp_(peta[k.id], hariOrang(k)).dari : null; return { id: k.id, nama: k.nama, nik: k.nik, departemen: namaRef_('Departemen', k.id_departemen), berlaku: s ? tingkatSp_(s.tingkat).n : '' }; }).sort(function (a, b) { return a.nama < b.nama ? -1 : 1; }) : [];
      return { urus: urus, usul: usul, pilihan: pilihan, daftar: daftar.sort(function (a, b) { return a.dibuat < b.dibuat ? 1 : -1; }) };
    } },
    'sp.detail': { roles: PELIHAT, fn: function (ctx, p) {
      wajibModul_('PERINGATAN'); var s = surat(ctx, p.id), dok = modulAktif_('DOKUMEN') ? levelFitur_(ctx.me, 'dokumen') : 'tidak';
      return Object.assign(kepalaSp_(s.k), rincianSp_(s.x, hariOrang(s.k), true), { usulanku: s.x.diusulkan_oleh === ctx.me.id ? 1 : 0, bisaUrus: urusSp_(ctx.me, s.k), bisaSalinan: dok === 'crud' && urusDokumen_(ctx.me, s.k), lihatSalinan: dok !== 'tidak' && lihatDokumen_(ctx.me, s.k) });
    } },
    /* surat satu orang, untuk data karyawan dan formulir. absen = sertakan hari alpa dan terlambat, form = pilihan yang dipakai formulir */
    'sp.orang': { roles: PELIHAT, fn: function (ctx, p) {
      wajibModul_('PERINGATAN'); var k = DB.get('Karyawan', p.id_karyawan); wajib_(k && !k.deleted_at && lihatSp_(ctx.me, k), 'Karyawan tidak ditemukan dalam cakupan Anda.');
      var h = hariOrang(k), semua = suratDari_(k.id), o = { orang: Object.assign(kepalaSp_(k), { bisa: bolehDiberiSp_(k) ? 1 : 0 }), daftar: semua.filter(function (x) { return x.status !== 'ditolak'; }).sort(function (a, b) { return a.created_at < b.created_at ? 1 : -1; }).map(function (x) { return ringkasSp_(x, h); }), urus: urusSp_(ctx.me, k), usul: usulSp_(ctx.me, k), hariIni: h };
      if (p.form) { var me = DB.get('Karyawan', ctx.me.id); o.absen = absenSp_(k); o.pelanggaran = JENIS_PELANGGARAN; o.tingkat = Object.keys(TINGKAT_SP).map(function (id) { return Object.assign({ id: id }, TINGKAT_SP[id]); }); o.bulan = bulanSp_(); o.ttd = { nama: me.nama, jabatan: me.jabatan || '' }; o.alamat = alamatSp_(k); }
      return o;
    } },

    /* Atasan: melaporkan kejadian. Tingkat suratnya ditentukan HRD. */
    'sp.usul': { tulis: true, roles: PELIHAT, fn: function (ctx, p) {
      wajibModul_('PERINGATAN'); var k = tuju(ctx, p.id_karyawan, usulSp_), h = hariOrang(k), f = {}, isi = bacaIsi(p, h, f); periksa(f);
      var dulu = suratDari_(k.id).filter(function (x) { return x.status === 'usulan' && x.diusulkan_oleh === ctx.me.id; })[0]; wajib_(!dulu || (dulu.uraian === isi.uraian && dulu.created_at >= baru10()), 'Usulan Anda untuk ' + k.nama + ' masih menunggu HRD. Tarik dulu bila ingin menggantinya.'); if (dulu) return { id: dulu.id, pesan: 'Usulan terkirim ke HRD.' };
      var x = DB.insert('Surat_Peringatan', [Object.assign({ id_karyawan: k.id, status: 'usulan', diusulkan_oleh: ctx.me.id }, isi)])[0]; audit_(ctx, 'sp.usul', 'Surat_Peringatan', x.id, null, { karyawan: k.nama, pelanggaran: isi.pelanggaran });
      kirimKeAdmin_('SP_USULAN', k, { nama_karyawan: k.nama, pengusul: ctx.me.nama, pelanggaran: isi.pelanggaran, link: tautan_('peringatan?tab=usulan') }, x.id); return { id: x.id, pesan: 'Usulan terkirim ke HRD.' };
    } },
    'sp.tarik': { tulis: true, roles: PELIHAT, fn: function (ctx, p) {
      wajibModul_('PERINGATAN'); var s = surat(ctx, p.id); wajib_(s.x.diusulkan_oleh === ctx.me.id, 'Hanya yang mengusulkan yang bisa menariknya.'); wajib_(s.x.status === 'usulan', 'Usulan ini sudah diputuskan HRD.');
      DB.update('Surat_Peringatan', s.x.id, { deleted_at: waktu_(), uraian: '' }); audit_(ctx, 'sp.tarik', 'Surat_Peringatan', s.x.id, { karyawan: s.k.nama, pelanggaran: s.x.pelanggaran }, null); return { pesan: 'Usulan ditarik.' };
    } },
    'sp.tolak': { tulis: true, roles: PENGURUS, fn: function (ctx, p) {
      wajibModul_('PERINGATAN'); var s = surat(ctx, p.id, urusSp_), catatan = teks_(p.catatan, 300); wajib_(s.x.status === 'usulan', 'Usulan ini baru saja diputuskan atau ditarik. Muat ulang halaman ini.'); wajib_(catatan.length >= 5, 'Tuliskan alasannya untuk yang mengusulkan.', { catatan: 'Wajib diisi.' });
      DB.update('Surat_Peringatan', s.x.id, { status: 'ditolak', catatan: catatan, diterbitkan_oleh: ctx.me.id }); audit_(ctx, 'sp.tolak', 'Surat_Peringatan', s.x.id, null, { karyawan: s.k.nama, catatan: catatan });
      var o = DB.get('Karyawan', s.x.diusulkan_oleh); if (o && o.status === 'aktif') kirimNotif_('SP_USULAN_HASIL', [{ penerima: penerimaDari_(o), vars: { nama_karyawan: s.k.nama, keputusan: 'tidak dilanjutkan', catatan: catatan, link: tautan_('peringatan?tab=riwayat') }, refId: s.x.id }]);
      return { pesan: 'Usulan tidak dilanjutkan. ' + (o ? o.nama : 'Pengusul') + ' diberi tahu.' };
    } },

    /* HRD: menerbitkan surat, dari usulan (id) atau langsung (id_karyawan) */
    'sp.terbit': { tulis: true, roles: PENGURUS, fn: function (ctx, p) {
      wajibModul_('PERINGATAN');
      var s = p.id ? surat(ctx, p.id, urusSp_) : null, k = tuju(ctx, s ? s.k.id : p.id_karyawan, urusSp_), T = tingkatSp_(p.tingkat), h = hariOrang(k), f = {}, tgl = String(p.surat || h), bulan = T && T.urut ? num_(p.bulan, bulanSp_()) : 0, maks = Math.max(6, bulanSp_()), semua = suratDari_(k.id);
      if (!T) f.tingkat = 'Pilih salah satu.'; if (!tglValid_(tgl) || tgl > h) f.surat = 'Paling akhir hari ini.'; else if (tgl < tambahHari_(h, -SP_MUNDUR)) f.surat = 'Paling lama setahun yang lalu.'; if (f.surat) tgl = h;
      var isi = bacaIsi(p, tgl, f), dasar = teks_(p.dasar, 300), perbaikan = teks_(p.perbaikan, 600), alasan = teks_(p.alasan, 300), nomor = teks_(p.nomor, 60), ttd = teks_(p.ttd, 80), jab = teks_(p.jabatan_ttd, 80), saran = saranSp_(semua, tgl), lompat = !!T && (T.urut > saran.urut || p.tingkat === 'akhir');
      if (T && T.urut && !(bulan >= 1 && bulan <= maks && bulan === Math.floor(bulan))) f.bulan = 'Antara 1 dan ' + maks + ' bulan.'; if (perbaikan.length < 5) f.perbaikan = 'Tuliskan yang harus diperbaiki.'; if (ttd.length < 2) f.ttd = 'Wajib diisi.';
      if (lompat && alasan.length < 10) f.alasan = 'Tuliskan dasarnya di peraturan perusahaan atau perjanjian kerja.'; if (nomor && DB.find('Surat_Peringatan', function (x) { return String(x.nomor || '').toLowerCase() === nomor.toLowerCase(); })) f.nomor = 'Nomor ini sudah dipakai.';
      // surat yang sama dalam 10 menit (jaringan putus lalu ditekan lagi) tidak terbit dua kali
      var sama = T && semua.filter(function (x) { return x.status === 'terbit' && x.tingkat === p.tingkat && x.tanggal_surat === tgl && x.tanggal_kejadian === isi.tanggal_kejadian && x.uraian === isi.uraian && x.terbit_pada >= baru10(); })[0]; if (sama) return { id: sama.id, nomor: sama.nomor, pesan: T.n + ' untuk ' + k.nama + ' sudah terbit.' };
      if (s) wajib_(s.x.status === 'usulan', 'Usulan ini baru saja diputuskan atau ditarik. Muat ulang halaman ini.'); periksa(f);
      var no = nomor ? { nomor: nomor, urut: '' } : nomorSp_(p.tingkat, tgl), w = waktu_();
      var baris = Object.assign(isi, { tingkat: p.tingkat, nomor: no.nomor, urut: no.urut, status: 'terbit', dasar: dasar, perbaikan: perbaikan, alasan_tingkat: lompat ? alasan : '', tanggal_surat: tgl, berlaku_sampai: T.urut ? tambahHari_(tambahBulan_(tgl, bulan), -1) : '', diterbitkan_oleh: ctx.me.id, terbit_pada: w,
        kepala: JSON.stringify({ pt: setting_('NAMA_PERUSAHAAN'), alamat: alamatSp_(k), nama: k.nama, nik: k.nik, jabatan: k.jabatan || '', departemen: namaRef_('Departemen', k.id_departemen), ttd: ttd, jabatan_ttd: jab, bulan: bulan, sebelum: saran.dari && T.urut ? tingkatSp_(saran.dari.tingkat).n + ' nomor ' + saran.dari.nomor : '' }) });      // nama dan jabatan dibekukan: surat lama tidak ikut berubah bila orangnya pindah jabatan
      var x = s ? DB.update('Surat_Peringatan', s.x.id, baris) : DB.insert('Surat_Peringatan', [Object.assign({ id_karyawan: k.id }, baris)])[0], id = s ? s.x.id : x.id;
      audit_(ctx, 'sp.terbit', 'Surat_Peringatan', id, null, { karyawan: k.nama, tingkat: T.n, nomor: no.nomor, pelanggaran: isi.pelanggaran, berlaku_sampai: baris.berlaku_sampai, di_luar_urutan: lompat ? alasan : '' });
      kirimNotif_('SP_TERBIT', [{ penerima: penerimaDari_(k), vars: { nomor: no.nomor, link: tautan_('surat') }, refId: id }]);
      var o = s && DB.get('Karyawan', s.x.diusulkan_oleh); if (o && o.status === 'aktif' && o.id !== ctx.me.id) kirimNotif_('SP_USULAN_HASIL', [{ penerima: penerimaDari_(o), vars: { nama_karyawan: k.nama, keputusan: 'sudah ditindaklanjuti', catatan: T.n + ' terbit dengan nomor ' + no.nomor + '.', link: tautan_('peringatan?surat=' + id) }, refId: id }]);
      return { id: id, nomor: no.nomor, pesan: T.n + ' untuk ' + k.nama + ' terbit.' };
    } },
    'sp.cabut': { tulis: true, roles: PENGURUS, fn: function (ctx, p) {
      wajibModul_('PERINGATAN'); var s = surat(ctx, p.id, urusSp_), alasan = teks_(p.alasan, 300); wajib_(s.x.status === 'terbit', 'Surat ini sudah dicabut. Muat ulang halaman ini.'); wajib_(alasan.length >= 5, 'Tuliskan alasan pencabutannya.', { alasan: 'Wajib diisi.' });
      DB.update('Surat_Peringatan', s.x.id, { status: 'dicabut', alasan_cabut: alasan, dicabut_oleh: ctx.me.id, dicabut_pada: waktu_() }); audit_(ctx, 'sp.cabut', 'Surat_Peringatan', s.x.id, { status: 'terbit' }, { karyawan: s.k.nama, nomor: s.x.nomor, alasan: alasan });
      if (s.k.status === 'aktif') kirimNotif_('SP_CABUT', [{ penerima: penerimaDari_(s.k), vars: { nomor: s.x.nomor, alasan: alasan, link: tautan_('surat') }, refId: s.x.id }]); return { pesan: 'Surat nomor ' + s.x.nomor + ' dicabut. ' + s.k.nama + ' diberi tahu.' };
    } }
  };
}
/** salinan bertanda tangan yang diunggah ke dokumen karyawan dikaitkan ke suratnya (dipanggil dari dokumen.unggah) */
function kaitkanSalinanSp_(idSurat, k, idDok) { var x = sp_(idSurat); if (x && x.id_karyawan === k.id && x.status !== 'usulan') DB.update('Surat_Peringatan', x.id, { salinan: idDok }); }

/* ---------- Data contoh ----------
 * isiContohPeringatan(): menambah surat contoh untuk karyawan contoh yang SUDAH ada. Jalankan dari editor bila perlu. Aman diulang. */
function isiContohPeringatan() { pastikanSkema_(); var h = ''; kunci_(function () { h = contohPeringatan_(Date.now()); }); Logger.log('✅ Contoh: ' + h); return h; }
function contohPeringatan_(now) {
  var orang = DB.all('Karyawan').filter(penandaContoh_), idc = {}, hari = tanggal_(ZONA_DEFAULT, new Date(now)), hrd = orang.filter(function (k) { return k.role === 'HRD'; })[0], coba = cariAkun_('karyawan'), bos = cariAkun_('manager') || orang.filter(function (k) { return k.role === 'MANAGER' && k.status === 'aktif'; })[0], jumlah = 0; orang.forEach(function (k) { idc[k.id] = 1; });
  if (!orang.length || !hrd) return 'belum ada karyawan contoh. Jalankan isiDataContoh() dulu.'; if (DB.all('Surat_Peringatan').some(function (x) { return idc[x.id_karyawan]; })) return 'surat contoh sudah ada.';
  var pukul = function (lalu, jam) { return tambahHari_(hari, -lalu) + ' ' + jam + ':00'; }, biasa = orang.filter(function (k) { return k.role === 'KARYAWAN' && k.status === 'aktif' && !(coba && k.id === coba.id); }), tim = biasa.filter(function (k) { return bos && kelolaKaryawan_(bos, k); }), luar = biasa.filter(function (k) { return tim.indexOf(k) < 0; }), terpakai = {};
  var ambil = function (dari) { var k = dari.concat(biasa).filter(function (o) { return !terpakai[o.id]; })[0]; if (k) terpakai[k.id] = 1; return k; };
  var isi = function (k, lalu, a) { return { id_karyawan: k.id, pelanggaran: a[0], tanggal_kejadian: tambahHari_(hari, -lalu - a[1]), uraian: a[2], created_at: pukul(lalu, '09:20'), updated_at: pukul(lalu, '09:20') }; };
  var terbit = function (k, tingkat, lalu, a, lain) {
    if (!k) return; var tgl = tambahHari_(hari, -lalu), T = TINGKAT_SP[tingkat], no = nomorSp_(tingkat, tgl), cab = DB.get('Cabang', k.id_cabang); jumlah++;
    DB.insert('Surat_Peringatan', [Object.assign(isi(k, lalu, a), { tingkat: tingkat, nomor: no.nomor, urut: no.urut, status: 'terbit', dasar: a[4] || '', perbaikan: a[3], tanggal_surat: tgl, berlaku_sampai: T.urut ? tambahHari_(tambahBulan_(tgl, 6), -1) : '', diterbitkan_oleh: hrd.id, terbit_pada: pukul(lalu, '09:20'), dibuka_pada: pukul(lalu, '10:05'), diterima_pada: pukul(lalu, '10:07'),
      kepala: JSON.stringify({ pt: setting_('NAMA_PERUSAHAAN'), alamat: cab ? cab.alamat || '' : '', nama: k.nama, nik: k.nik, jabatan: k.jabatan || '', departemen: namaRef_('Departemen', k.id_departemen), ttd: hrd.nama, jabatan_ttd: hrd.jabatan || 'HRD', bulan: T.urut ? 6 : 0, sebelum: (lain || {}).sebelum || '' }) }, (lain || {}).kolom)]); return no.nomor;
  };
  var TELAT = function (n) { return ['Sering terlambat', 1, 'Terlambat masuk ' + n + ' kali dalam sebulan terakhir tanpa memberi kabar kepada atasan.', 'Datang sebelum jam masuk. Bila ada halangan, kabari atasan sebelum jam kerja dimulai.', 'Peraturan perusahaan tentang jam kerja']; },
    ALPA = ['Tidak masuk tanpa keterangan', 2, 'Tidak masuk kerja selama dua hari tanpa kabar. Atasan sudah mencoba menghubungi, tetapi tidak dijawab.', 'Masuk kerja sesuai jadwal. Ajukan izin lewat aplikasi bila berhalangan.', 'Peraturan perusahaan tentang kehadiran'],
    APD = ['Melanggar aturan keselamatan kerja', 1, 'Bekerja di area bongkar muat tanpa sepatu dan helm pelindung, padahal sudah diingatkan secara lisan.', 'Selalu memakai alat pelindung lengkap selama di area kerja.', 'Peraturan perusahaan tentang keselamatan kerja'];
  if (coba) terbit(coba, 'teguran', 75, TELAT(4), { kolom: { tanggapan: 'Terima kasih sudah diingatkan. Saya sudah mengubah jam berangkat dan berjanji lebih tepat waktu.', tanggapan_pada: pukul(75, '13:30') } });
  var a = ambil(tim), n1 = terbit(a, 'sp1', 140, TELAT(6)); terbit(a, 'sp2', 18, TELAT(5), { sebelum: 'SP 1 nomor ' + n1, kolom: { tanggapan: 'Dua dari lima hari itu saya mengantar anak ke rumah sakit dan sudah memberi tahu rekan satu tim. Mohon dipertimbangkan.', tanggapan_pada: pukul(18, '16:40') } });
  terbit(ambil(luar), 'sp1', 4, ALPA, { kolom: { dibuka_pada: '', diterima_pada: '' } }); terbit(ambil(luar), 'sp1', 52, APD); terbit(ambil(luar), 'sp1', 205, ALPA);
  terbit(ambil(tim), 'sp1', 33, ALPA, { kolom: { status: 'dicabut', alasan_cabut: 'Surat keterangan dokter menyusul. Ketidakhadirannya karena sakit.', dicabut_oleh: hrd.id, dicabut_pada: pukul(30, '14:10') } });
  var usul = function (k, lalu, u, lain) { var o = k && DB.get('Karyawan', k.id_atasan); if (!o) o = bos || hrd; if (k) { jumlah++; DB.insert('Surat_Peringatan', [Object.assign(isi(k, lalu, u), { status: 'usulan', diusulkan_oleh: o.id }, lain)]); } };
  usul(ambil(tim), 1, ['Meninggalkan pekerjaan tanpa izin', 1, 'Meninggalkan pos kerja sekitar dua jam pada jam sibuk tanpa memberi tahu siapa pun. Pekerjaan di bagiannya tertunda.']); usul(ambil(luar), 2, ALPA);
  usul(ambil(tim), 21, TELAT(2), { status: 'ditolak', catatan: 'Baru dua kali terlambat. Cukup diingatkan langsung dulu.', diterbitkan_oleh: hrd.id });
  return jumlah + ' surat peringatan.';
}

/* ===== backend/20_Pinjaman.gs ===== */
/**
 * ============================================================
 *  PINJAMAN KARYAWAN (mulai server 1.14.0)
 *  Alur: karyawan mengajukan dan menyetujui potongan gaji → HRD memutuskan (di atas OWNER_AMBANG_PINJAMAN diteruskan ke Owner) →
 *        uang dicairkan → cicilan masuk sendiri ke slip gaji (hitungSlip_) sampai lunas. Tanpa bunga.
 *  - status: menunggu, konfirmasi (jumlah atau cicilannya diubah, menunggu karyawan setuju), disetujui (belum dicairkan), berjalan, lunas, ditolak, dibatalkan.
 *  - Sisa utang tidak disimpan, selalu dihitung: nominal − dibayar_awal − semua baris Bayar_Pinjaman. Slip yang ditarik menghapus barisnya, jadi sisanya kembali sendiri.
 *  - Denda, cicilan, dan potongan lain digabung paling banyak separuh upah (PP 36/2021 Pasal 65). Cicilan yang tidak muat dikurangi dan kekurangannya ditagih bulan berikutnya.
 *  - Potongan utang perlu persetujuan tertulis karyawan: bunyinya dan waktunya disimpan di setuju_isi dan setuju_pada.
 *  - Hanya HRD, Owner, dan Super Admin yang melihat pinjaman orang lain. Atasan tidak.
 * ============================================================
 */
var PINJAMAN_MIN = 100000, PINJAMAN_KALI = 60, PINJAMAN_PROSES = ['menunggu', 'konfirmasi', 'disetujui'];
var KEPERLUAN_PINJAMAN = ['Kesehatan', 'Pendidikan', 'Rumah atau tempat tinggal', 'Kendaraan', 'Pernikahan atau keluarga', 'Kebutuhan mendesak', 'Lainnya'];

/* ---------- Hitungan ---------- */
function bolehPinjam_(k) { return !!k && k.status === 'aktif' && !k.deleted_at && k.role !== 'OWNER' && k.role !== 'SUPERADMIN'; }
function pinjamanDari_(id) { return DB.all('Pinjaman').filter(function (x) { return x.id_karyawan === id; }); }
function petaBayar_() { var m = {}; DB.all('Bayar_Pinjaman').forEach(function (b) { (m[b.id_pinjaman] = m[b.id_pinjaman] || []).push(b); }); return m; }
function terbayar_(x, bayar) { return num_(x.dibayar_awal) + (bayar || []).reduce(function (n, b) { return n + num_(b.nominal); }, 0); }
function sisaPinjaman_(x, bayar) { return Math.max(0, num_(x.nominal) - terbayar_(x, bayar)); }
/** cicilan dibulatkan ke atas ke ribuan, yang terakhir menyesuaikan. Pembulatan hanya dipakai bila jumlah cicilannya tidak jadi berkurang. */
function cicilanPer_(nominal, kali) { var n = nominal / kali; return n >= 1000 * kali ? Math.ceil(n / 1000) * 1000 : Math.ceil(n); }
function slipTerbit_(id, periode) { var s = DB.get('Slip_Gaji', id + '_' + periode); return !!s && s.status === 'terbit'; }
/** nama bulan bila slip periode itu sudah dihitung tetapi belum terbit: perlu dihitung ulang supaya perubahannya masuk */
function slipDraf_(id, periode) { var s = DB.get('Slip_Gaji', id + '_' + periode); return s && !s.deleted_at && s.status !== 'terbit' ? namaPeriode_(periode) : ''; }
function ubahBulan_(x) { return parseJson_(x.ubah, {}) || {}; }
/** yang ditagih pada satu periode, sebelum dibatasi separuh upah. Potongan bulan tertentu bisa diubah HRD (0 = dilewati). */
function tagihanPinjaman_(x, periode, sisa) { if (x.mulai > periode || sisa <= 0) return 0; var u = ubahBulan_(x)[periode]; return Math.min(sisa, u ? num_(u.j) : num_(x.cicilan)); }
/** perkiraan potongan berikutnya: [{p, n, j, u: alasan bila diubah HRD}] */
function rencanaPinjaman_(x, sisa) {
  var kini = periodeMemuat_(tanggal_(zonaKaryawan_(DB.get('Karyawan', x.id_karyawan)))), p = modulAktif_('GAJI') ? geserPeriode_(kini, -1) : kini, ubah = ubahBulan_(x), hasil = [], i; if (x.mulai > p) p = x.mulai;
  for (i = 0; i < 200 && sisa > 0; i++, p = geserPeriode_(p, 1)) { if (slipTerbit_(x.id_karyawan, p)) continue; var j = tagihanPinjaman_(x, p, sisa); hasil.push({ p: p, n: namaPeriode_(p), j: j, u: ubah[p] ? ubah[p].a : '' }); sisa -= j; }
  return hasil;
}
/** periode yang masih bisa dipilih sebagai awal potongan: slipnya belum terbit */
function pilihanMulai_(k) {
  var p = periodeMemuat_(tanggal_(zonaKaryawan_(k))), kini = p, hasil = [], i; for (i = 0; i < 8 && hasil.length < 5; i++, p = geserPeriode_(p, 1)) if (!slipTerbit_(k.id, p)) hasil.push({ p: p, n: namaPeriode_(p), kini: p === kini ? 1 : 0 });
  return hasil;
}
function upahPinjaman_(k) { var hari = tanggal_(zonaKaryawan_(k)), kg = komponenGaji_(k, periodeMemuat_(hari)); return kg && kg.gaji_pokok ? pokokSebulan_(k, kg, hari) + jumlahDaftar_(kg.tetap) : 0; }
function masaKerja_(k, hari) { var m = String(k.tanggal_masuk || '').slice(0, 10); if (!tglValid_(m)) return null; if (m > hari) return 0; var n = selisihBulan_(m.slice(0, 7), hari.slice(0, 7)); return tambahBulan_(m, n) > hari ? n - 1 : n; }
/** potongan tetap di data gaji yang masih berjalan pada periode itu */
function potonganTetap_(k, periode) { var kg = komponenGaji_(k, periode); return kg ? kg.potongan.filter(function (x) { return cicilanKe_(x, periode); }) : []; }
/** ruang untuk cicilan baru: separuh upah dikurangi potongan tetap dan cicilan lain yang berjalan. -1 = data gaji belum diisi, jadi tidak bisa dihitung */
function ruangCicilan_(k, kecuali) {
  var upah = upahPinjaman_(k); if (!upah) return -1; var bayar = petaBayar_(), depan = geserPeriode_(periodeMemuat_(tanggal_(zonaKaryawan_(k))), 1);
  return Math.max(0, Math.floor(upah / 2) - jumlahDaftar_(potonganTetap_(k, depan)) - pinjamanDari_(k.id).reduce(function (n, x) { return n + (x.status === 'berjalan' && x.id !== kecuali ? Math.min(num_(x.cicilan), sisaPinjaman_(x, bayar[x.id])) : 0); }, 0));
}
/** boleh mengajukan? bila tidak, alasannya dalam kalimat untuk karyawan */
function syaratPinjam_(k) {
  var hari = tanggal_(zonaKaryawan_(k)), punya = pinjamanDari_(k.id), bayar = petaBayar_(), upah = upahPinjaman_(k), ruang = ruangCicilan_(k), kaliGaji = settingAngka_('PINJAMAN_MAKS_GAJI'), masa = settingAngka_('PINJAMAN_MASA_KERJA'), lama = masaKerja_(k, hari), keluar = String(k.tanggal_keluar || '').slice(0, 10);
  var o = { bisa: true, alasan: '', min: PINJAMAN_MIN, maks: 0, ruang: ruang, kaliMaks: Math.max(1, Math.round(settingAngka_('PINJAMAN_MAKS_KALI')) || 12), mulai: pilihanMulai_(k).slice(0, 4), keperluan: KEPERLUAN_PINJAMAN }, tolak = function (t) { if (o.bisa) { o.bisa = false; o.alasan = t; } };
  var jalan = punya.filter(function (x) { return x.status === 'berjalan'; });
  if (!settingYa_('PINJAMAN_AJUKAN')) tolak('Pengajuan lewat aplikasi sedang ditutup. Tanyakan ke HRD.'); if (!bolehPinjam_(k)) tolak('Akun ini tidak memakai fitur pinjaman.');
  if (punya.some(function (x) { return PINJAMAN_PROSES.indexOf(x.status) > -1; })) tolak('Pengajuan Anda yang sebelumnya masih diproses.'); if (settingYa_('PINJAMAN_SATU') && jalan.length) tolak('Pinjaman berikutnya bisa diajukan setelah yang sekarang lunas.');
  if (tglValid_(keluar)) tolak('Anda tercatat berhenti bekerja pada ' + tglIndo_(keluar) + '.'); if (masa > 0 && lama !== null && lama < masa) tolak('Pinjaman bisa diajukan setelah bekerja ' + masa + ' bulan. Masa kerja Anda ' + (lama > 0 ? 'baru ' + lama + ' bulan.' : 'belum satu bulan.'));
  if (upah) {
    if (kaliGaji > 0) { o.maks = Math.floor((upah * kaliGaji - jalan.reduce(function (n, x) { return n + sisaPinjaman_(x, bayar[x.id]); }, 0)) / 50000) * 50000; if (o.maks < PINJAMAN_MIN) tolak('Batas pinjaman Anda sudah terpakai. Anda bisa mengajukan lagi setelah sisanya berkurang.'); }
    if (ruang < 10000) tolak('Potongan gaji Anda sudah mencapai separuh upah, batas menurut aturan ketenagakerjaan.');
  }
  if (!o.bisa) o.maks = 0; return o;
}
function persetujuanPotong_(x) { return 'Saya setuju ' + rp_(x.cicilan) + ' dipotong dari gaji saya setiap bulan, mulai gaji ' + namaPeriode_(x.mulai) + ', sampai pinjaman ' + rp_(x.nominal) + ' lunas. Bila saya berhenti bekerja sebelum lunas, sisanya saya selesaikan dengan perusahaan.'; }
function pinjamanTeks_(x) { return rp_(x.nominal) + ', dicicil ' + num_(x.kali) + ' kali'; }
function perluOwnerPinjaman_(nominal) { var a = settingAngka_('OWNER_AMBANG_PINJAMAN'); return a > 0 && nominal > a; }
function bolehPutusPinjaman_(me, x, lingkup) {
  if (x.status !== 'menunggu' || x.id_karyawan === me.id || levelFitur_(me, 'pinjaman') !== 'crud') return false; if (pemutusGaji_(me)) return true;
  return num_(x.tahap, 1) < 2 && (lingkup || cakupan_(me))(DB.get('Karyawan', x.id_karyawan));
}
/** pinjaman sendiri yang diubah saat diputuskan dan menunggu jawaban orangnya */
function pinjamanJawab_(id) { return modulAktif_('PINJAMAN') ? pinjamanDari_(id).filter(function (x) { return x.status === 'konfirmasi'; }).length : 0; }
/** untuk menu dan lonceng */
function lencanaPinjaman_(me, b, lingkup) {
  if (!modulAktif_('PINJAMAN')) return;
  if (!lingkup) { var k = DB.get('Karyawan', me.id), punya = pinjamanDari_(me.id); b.pinjaman_ada = punya.length || (settingYa_('PINJAMAN_AJUKAN') && bolehPinjam_(k)) ? 1 : 0; b.pinjaman_jawab = pinjamanJawab_(me.id); return; }
  if (levelFitur_(me, 'pinjaman') !== 'crud') return; b.pinjaman = 0; b.pinjaman_cair = 0;
  DB.all('Pinjaman').forEach(function (x) { if (bolehPutusPinjaman_(me, x, lingkup)) b.pinjaman++; if (x.status === 'disetujui' && !gajiSendiri_(me, x.id_karyawan) && lingkup(DB.get('Karyawan', x.id_karyawan))) b.pinjaman_cair++; });
}

/* ---------- Sambungan ke slip gaji ---------- */
/** bahan untuk satu putaran hitung gaji: pinjaman yang berjalan beserta sisanya */
function bahanPinjaman_(punya) { var m = {}; if (!modulAktif_('PINJAMAN')) return m; var bayar = petaBayar_(); DB.all('Pinjaman').forEach(function (x) { if (x.status === 'berjalan' && (!punya || punya[x.id_karyawan])) (m[x.id_karyawan] = m[x.id_karyawan] || []).push({ x: x, sisa: sisaPinjaman_(x, bayar[x.id]) }); }); return m; }
/** cicilan pada satu slip. ruang = paling banyak yang boleh dipotong. j = dipotong, m = seharusnya, s = sisa sesudahnya */
function cicilanSlip_(daftar, periode, ruang) {
  var hasil = [], sisa = 0;
  (daftar || []).forEach(function (y) { var m = tagihanPinjaman_(y.x, periode, y.sisa), j = m <= ruang ? m : Math.floor(Math.max(0, ruang) / 1000) * 1000; ruang -= j; sisa += y.sisa - j; if (m) hasil.push({ id: y.x.id, j: j, m: m, s: y.sisa - j }); });
  return { baris: hasil, sisa: sisa };
}
function kabariPinjaman_(k, x, judul, isi, singkat) { kirimNotif_('PINJAMAN_KABAR', [{ penerima: penerimaDari_(k), vars: { judul: judul, isi: isi, singkat: singkat || 'Ketuk untuk melihat rinciannya.', link: tautan_('pinjaman') }, refId: x.id }]); }
function jejakPinjaman_(id, tahap, oleh, keputusan, catatan, waktu) { DB.insert('Riwayat_Persetujuan', [{ id_pengajuan: id, tahap: tahap, id_penyetuju: oleh || '', keputusan: keputusan, waktu: waktu || waktu_(), catatan: catatan || '' }]); }
/** lunas atau belum, setelah pembayaran bertambah atau dibatalkan */
function periksaLunas_(id, oleh, waktu, diam) {
  var x = DB.get('Pinjaman', id), sisa = sisaPinjaman_(x, DB.all('Bayar_Pinjaman').filter(function (b) { return b.id_pinjaman === id; }));
  if (x.status === 'berjalan' && !sisa) { DB.update('Pinjaman', id, { status: 'lunas', lunas_pada: waktu || waktu_() }); jejakPinjaman_(id, 9, oleh, 'lunas', '', waktu); if (!diam) kabariPinjaman_(DB.get('Karyawan', x.id_karyawan), x, 'Pinjaman Anda lunas', 'Pinjaman ' + rp_(x.nominal) + ' sudah lunas. Gaji Anda tidak dipotong cicilan ini lagi.', 'Gaji Anda tidak dipotong cicilan ini lagi.'); }
  else if (x.status === 'lunas' && sisa) { DB.update('Pinjaman', id, { status: 'berjalan', lunas_pada: '' }); jejakPinjaman_(id, 9, oleh, 'berjalan lagi', 'Ada pembayaran yang dibatalkan', waktu); }
  return sisa;
}
/** slip terbit: cicilannya dicatat sebagai pembayaran */
function catatCicilan_(baris, k, periode, idSlip, oleh, waktu, diam) {
  (baris || []).forEach(function (c) { if (!(c.j > 0)) return; var w = waktu || waktu_(); DB.insert('Bayar_Pinjaman', [{ id_pinjaman: c.id, id_karyawan: k.id, periode: periode, tanggal: w.slice(0, 10), nominal: c.j, cara: 'gaji', id_slip: idSlip, dicatat_oleh: oleh || '', catatan: '', created_at: w, updated_at: w }]); periksaLunas_(c.id, oleh, waktu, diam); });
}
/** slip ditarik: cicilan dari slip itu dianggap belum dibayar */
function batalCicilan_(idSlip, oleh) { DB.all('Bayar_Pinjaman').filter(function (b) { return b.id_slip === idSlip; }).forEach(function (b) { DB.hapus('Bayar_Pinjaman', b.id); periksaLunas_(b.id_pinjaman, oleh); }); }

/* ---------- Untuk layar ---------- */
function ringkasPinjaman_(x, bayar) {
  var utang = x.status === 'berjalan', lunas = x.status === 'lunas', proses = PINJAMAN_PROSES.indexOf(x.status) > -1, dibayar = utang || lunas ? terbayar_(x, bayar) : 0, sisa = utang ? sisaPinjaman_(x, bayar) : 0, r = utang || proses ? rencanaPinjaman_(x, utang ? sisa : num_(x.nominal)) : [];
  return { id: x.id, nominal: num_(x.nominal), kali: num_(x.kali), cicilan: num_(x.cicilan), mulai: x.mulai, mulaiNama: namaPeriode_(x.mulai), keperluan: x.keperluan || '', status: x.status, tahap: num_(x.tahap, 1), dibuat: x.created_at, dibayar: dibayar, sisa: sisa, cair: x.cair_tanggal || '', cara: x.cara_cair || '', lunas: x.lunas_pada || '',
    asal: parseJson_(x.asal, null), catatan: x.catatan_penyetuju || '', berikut: r.filter(function (y) { return y.j > 0; })[0] || null, selesai: r.length ? r[r.length - 1].n : '', catatanLuar: x.setuju_isi === SETUJU_LUAR ? 1 : 0 };
}
var SETUJU_LUAR = 'Persetujuan tertulis di luar aplikasi.';
function rincianPinjaman_(x, bayar) {
  var o = ringkasPinjaman_(x, bayar), sisa = num_(x.nominal) - num_(x.dibayar_awal), utang = x.status === 'berjalan';
  o.awal = num_(x.dibayar_awal); o.setuju = x.setuju_pada || ''; o.setujuIsi = x.setuju_isi || ''; o.rencana = utang || PINJAMAN_PROSES.indexOf(x.status) > -1 ? rencanaPinjaman_(x, utang ? o.sisa : num_(x.nominal)).slice(0, 60) : [];
  o.bayar = (bayar || []).slice().sort(function (a, b) { return a.tanggal === b.tanggal ? (a.created_at < b.created_at ? -1 : 1) : a.tanggal < b.tanggal ? -1 : 1; }).map(function (b) { sisa -= num_(b.nominal); return { id: b.id, tanggal: b.tanggal, periode: b.periode ? namaPeriode_(b.periode) : '', nominal: num_(b.nominal), cara: b.cara, catatan: b.catatan || '', oleh: namaRef_('Karyawan', b.dicatat_oleh), sisa: Math.max(0, sisa) }; }).reverse();
  o.riwayat = DB.all('Riwayat_Persetujuan').filter(function (r) { return r.id_pengajuan === x.id; }).sort(function (a, b) { return a.waktu < b.waktu ? -1 : a.waktu > b.waktu ? 1 : num_(a.tahap) - num_(b.tahap); }).map(function (r) { return { tahap: num_(r.tahap), oleh: namaRef_('Karyawan', r.id_penyetuju) || 'Sistem', keputusan: r.keputusan, waktu: r.waktu, catatan: r.catatan }; });
  o.pt = setting_('NAMA_PERUSAHAAN'); return o;
}
/** yang perlu diketahui sebelum memutuskan */
function bahanPutus_(k, x) {
  var hari = tanggal_(zonaKaryawan_(k)), upah = upahPinjaman_(k), ruang = ruangCicilan_(k, x ? x.id : ''), bayar = petaBayar_(), lain = pinjamanDari_(k.id).filter(function (y) { return !x || y.id !== x.id; }), depan = geserPeriode_(periodeMemuat_(hari), 1), kontrak = k.status_kerja === 'Kontrak (PKWT)' ? String(k.akhir_kontrak || '').slice(0, 10) : '';
  return { upah: upah, ruang: ruang, masaKerja: masaKerja_(k, hari), kontrak: tglValid_(kontrak) ? kontrak : '', keluar: String(k.tanggal_keluar || '').slice(0, 10), tetap: potonganTetap_(k, depan).map(function (y) { return { n: y.n, j: y.j }; }), lunas: lain.filter(function (y) { return y.status === 'lunas'; }).length,
    berjalan: lain.filter(function (y) { return y.status === 'berjalan'; }).map(function (y) { return { sisa: sisaPinjaman_(y, bayar[y.id]), cicilan: num_(y.cicilan) }; }), mulai: pilihanMulai_(k), kaliMaks: PINJAMAN_KALI, ambangOwner: settingAngka_('OWNER_AMBANG_PINJAMAN') };
}

/* ---------- Pekerjaan harian: karyawan yang berhenti dan masih punya sisa pinjaman ---------- */
function ingatkanPinjaman_() {
  if (!modulAktif_('PINJAMAN')) return 0; var bayar = petaBayar_(), orang = {}, n = 0;
  DB.all('Pinjaman').forEach(function (x) { if (x.status === 'berjalan') orang[x.id_karyawan] = (orang[x.id_karyawan] || 0) + sisaPinjaman_(x, bayar[x.id]); });
  Object.keys(orang).forEach(function (id) {
    var k = DB.get('Karyawan', id), keluar = k ? String(k.tanggal_keluar || '').slice(0, 10) : ''; if (!k || lewatiNotif_(k) || !tglValid_(keluar) || !orang[id]) return; var sisa = selisihHari_(tanggal_(zonaKaryawan_(k)), keluar); if (sisa !== 7 && sisa !== 0) return;
    n += kirimKeAdmin_('PINJAMAN_HRD', k, { judul: 'Sisa pinjaman ' + k.nama + ' belum lunas', isi: k.nama + ' berhenti bekerja pada ' + tglIndo_(keluar) + ' dan masih punya sisa pinjaman ' + rp_(orang[id]) + '. Sepakati cara melunasinya sebelum hari itu.', singkat: 'Berhenti bekerja ' + tglIndo_(keluar) + '. Ketuk untuk melihat sisanya.', link: tautan_('pinjaman-tim?tab=berjalan') }, k.id) || 0;
  }); return n;
}

function aksiPinjaman_() {
  var hariOrang = function (k) { return tanggal_(zonaKaryawan_(k)); }, baru10 = function () { return fmt_(new Date(Date.now() - 600000), ZONA_DEFAULT, 'yyyy-MM-dd HH:mm:ss'); };
  var bayarDari = function (id) { return DB.all('Bayar_Pinjaman').filter(function (b) { return b.id_pinjaman === id; }); };
  var milikku = function (ctx, id) { var x = DB.get('Pinjaman', id); wajib_(x && !x.deleted_at && x.id_karyawan === ctx.me.id, 'Pinjaman tidak ditemukan.'); return x; };
  /** pinjaman orang lain dalam cakupan. ubah = tidak boleh milik sendiri */
  var punya = function (ctx, id, ubah) { var x = DB.get('Pinjaman', id), k = x && DB.get('Karyawan', x.id_karyawan); wajib_(x && !x.deleted_at && k && cakupan_(ctx.me)(k), 'Pinjaman tidak ditemukan dalam cakupan Anda. Muat ulang halaman ini.'); wajib_(!ubah || !gajiSendiri_(ctx.me, k.id), 'Pinjaman Anda sendiri diurus Owner atau Super Admin.'); return { x: x, k: k }; };
  var periksa = function (f) { if (Object.keys(f).length) throw galat_('VALIDATION', f[Object.keys(f)[0]], f); };
  var keOwner = function (k, x) { DB.all('Karyawan').filter(function (o) { return o.role === 'OWNER' && o.status === 'aktif'; }).forEach(function (o) { kirimNotif_('PINJAMAN_BARU', [{ penerima: penerimaDari_(o), vars: { nama_pengaju: k.nama, rincian: pinjamanTeks_(x), link: tautan_('pinjaman-tim?tab=menunggu') }, refId: x.id }]); }); };
  var keHrd = function (k, x, judul, isi, tab) { kirimKeAdmin_('PINJAMAN_HRD', k, { judul: judul, isi: isi, singkat: 'Ketuk untuk membukanya.', link: tautan_('pinjaman-tim?tab=' + tab) }, x.id); };
  /** jumlah, lama cicilan, dan bulan mulai. Bulan yang slipnya sudah terbit digeser ke bulan berikutnya yang masih bisa dipotong. */
  var bacaAngka = function (k, p, f, kaliMaks) {
    var o = { nominal: Math.round(num_(p.nominal)), kali: Math.round(num_(p.kali)), mulai: String(p.mulai || '') }, pilih = pilihanMulai_(k); if (!(o.nominal >= PINJAMAN_MIN && o.nominal <= 1e9)) f.nominal = 'Paling sedikit ' + rp_(PINJAMAN_MIN) + '.'; if (!(o.kali >= 1 && o.kali <= kaliMaks)) f.kali = 'Antara 1 dan ' + kaliMaks + ' kali.';
    if (!pilih.some(function (y) { return y.p === o.mulai; })) { if (POLA_PERIODE.test(o.mulai) && o.mulai < pilih[pilih.length - 1].p) o.mulai = pilih.filter(function (y) { return y.p > o.mulai; })[0].p; else f.mulai = 'Pilih bulan.'; }
    o.cicilan = f.nominal || f.kali ? 0 : cicilanPer_(o.nominal, o.kali); return o;
  };
  var cekRuang = function (k, o, f, sendiri, kecuali) { var r = ruangCicilan_(k, kecuali); if (r > -1 && o.cicilan > r && !f.kali && !f.nominal) f.kali = 'Cicilan ' + rp_(o.cicilan) + ' terlalu besar. ' + (sendiri ? 'Gaji Anda' : 'Gajinya') + ' bisa dipotong paling banyak ' + rp_(r) + ' sebulan. Perbanyak jumlah cicilan atau kurangi pinjamannya.'; };

  return {
    /* ---------- Karyawan ---------- */
    'pinjaman.saya': { fn: function (ctx) {
      wajibModul_('PINJAMAN'); var k = DB.get('Karyawan', ctx.me.id), bayar = petaBayar_();
      return { syarat: syaratPinjam_(k), lewatGaji: modulAktif_('GAJI'), nama: k.nama, daftar: pinjamanDari_(k.id).sort(function (a, b) { return a.created_at < b.created_at ? 1 : -1; }).map(function (x) { return Object.assign(rincianPinjaman_(x, bayar[x.id]), { orang: { nama: k.nama, nik: k.nik, jabatan: k.jabatan || '', departemen: namaRef_('Departemen', k.id_departemen) } }); }) };
    } },
    'pinjaman.ajukan': { tulis: true, fn: function (ctx, p) {
      wajibModul_('PINJAMAN'); var k = DB.get('Karyawan', ctx.me.id), f = {}, jenis = String(p.jenis || ''), ket = teks_(p.keterangan, 200), perlu = jenis + (ket ? ': ' + ket : '');
      var sama = pinjamanDari_(k.id).filter(function (x) { return x.status === 'menunggu' && num_(x.nominal) === Math.round(num_(p.nominal)) && num_(x.kali) === Math.round(num_(p.kali)) && x.keperluan === perlu && x.created_at >= baru10(); })[0]; if (sama) return { id: sama.id, pesan: 'Pengajuan pinjaman terkirim.' };      // tombol ditekan lagi karena jawaban pertama tidak sampai
      var s = syaratPinjam_(k); wajib_(s.bisa, s.alasan); var o = bacaAngka(k, p, f, s.kaliMaks);
      if (KEPERLUAN_PINJAMAN.indexOf(jenis) < 0) f.jenis = 'Pilih salah satu.'; else if (jenis === 'Lainnya' && ket.length < 5) f.keterangan = 'Jelaskan singkat keperluannya.'; if (s.maks && o.nominal > s.maks) f.nominal = 'Paling banyak ' + rp_(s.maks) + '.'; cekRuang(k, o, f, true); if (p.setuju !== true) f.setuju = 'Centang dulu persetujuan potongan gajinya.'; periksa(f);
      var tahap = k.role === 'HRD' ? 2 : 1, w = waktu_(), x = DB.insert('Pinjaman', [{ id_karyawan: k.id, nominal: o.nominal, kali: o.kali, cicilan: o.cicilan, mulai: o.mulai, keperluan: perlu, status: 'menunggu', tahap: tahap, setuju_pada: w, setuju_isi: persetujuanPotong_(o), dibuat_oleh: k.id }])[0];
      jejakPinjaman_(x.id, 0, k.id, 'diajukan', '', w); audit_(ctx, 'pinjaman.ajukan', 'Pinjaman', x.id, null, { nominal: o.nominal, kali: o.kali, mulai: o.mulai });
      if (tahap === 2) keOwner(k, x); else kirimKeAdmin_('PINJAMAN_BARU', k, { nama_pengaju: k.nama, rincian: pinjamanTeks_(x), link: tautan_('pinjaman-tim?tab=menunggu') }, x.id); return { id: x.id, pesan: 'Pengajuan terkirim. ' + (tahap === 2 ? 'Owner' : 'HRD') + ' akan memeriksanya.' };
    } },
    /* jumlah atau cicilannya diubah saat diputuskan: karyawan menyetujui yang baru, atau membatalkan */
    'pinjaman.jawab': { tulis: true, fn: function (ctx, p) {
      wajibModul_('PINJAMAN'); var x = milikku(ctx, p.id), k = DB.get('Karyawan', ctx.me.id), w = waktu_(); if (p.setuju === true && x.status === 'disetujui') return { pesan: 'Anda sudah menyetujuinya.' }; wajib_(x.status === 'konfirmasi', 'Pinjaman ini tidak sedang menunggu jawaban Anda. Muat ulang halaman ini.');
      if (p.setuju !== true) { DB.update('Pinjaman', x.id, { status: 'dibatalkan' }); jejakPinjaman_(x.id, 3, k.id, 'dibatalkan', 'Karyawan tidak setuju dengan perubahannya', w); audit_(ctx, 'pinjaman.jawab', 'Pinjaman', x.id, null, { setuju: false }); keHrd(k, x, k.nama + ' tidak melanjutkan pinjaman', 'Perubahannya tidak disetujui, jadi pengajuannya dibatalkan.', 'riwayat'); return { pesan: 'Pengajuan dibatalkan. HRD diberi tahu.' }; }
      DB.update('Pinjaman', x.id, { status: 'disetujui', setuju_pada: w, setuju_isi: persetujuanPotong_(x) }); jejakPinjaman_(x.id, 3, k.id, 'menyetujui perubahan', '', w); audit_(ctx, 'pinjaman.jawab', 'Pinjaman', x.id, null, { setuju: true, nominal: num_(x.nominal), kali: num_(x.kali) });
      keHrd(k, x, k.nama + ' menyetujui pinjamannya', 'Perubahannya sudah disetujui. Pinjaman siap dicairkan.', 'berjalan'); return { pesan: 'Tersimpan. HRD akan mencairkan pinjaman Anda.' };
    } },
    'pinjaman.batal': { tulis: true, fn: function (ctx, p) {
      wajibModul_('PINJAMAN'); var x = milikku(ctx, p.id), k = DB.get('Karyawan', ctx.me.id); if (x.status === 'dibatalkan') return { pesan: 'Pengajuan dibatalkan.' }; wajib_(PINJAMAN_PROSES.indexOf(x.status) > -1, x.status === 'berjalan' ? 'Pinjaman ini sudah dicairkan, jadi tidak bisa dibatalkan.' : 'Pengajuan ini sudah selesai diputuskan.');
      DB.update('Pinjaman', x.id, { status: 'dibatalkan' }); jejakPinjaman_(x.id, 3, k.id, 'dibatalkan', ''); audit_(ctx, 'pinjaman.batal', 'Pinjaman', x.id, { status: x.status }, { status: 'dibatalkan' }); return { pesan: 'Pengajuan dibatalkan.' };
    } },

    /* ---------- HRD dan Owner ---------- */
    'pinjaman.list': { roles: ROLE_GAJI, fn: function (ctx) {
      wajibModul_('PINJAMAN'); var me = ctx.me, lingkup = cakupan_(me), bayar = petaBayar_(), urus = levelFitur_(me, 'pinjaman') === 'crud', kini = periodeMemuat_(tanggal_()), total = { piutang: 0, orang: {}, bulanIni: 0, masuk: 0 }, bt = bahanTunggu_(), utang = {};
      var daftar = DB.all('Pinjaman').filter(function (x) { return lingkup(DB.get('Karyawan', x.id_karyawan)); }).map(function (x) {
        var k = DB.get('Karyawan', x.id_karyawan), o = Object.assign(kepalaSp_(k), ringkasPinjaman_(x, bayar[x.id]), { keluar: String(k.tanggal_keluar || '').slice(0, 10), sendiri: gajiSendiri_(me, k.id) ? 1 : 0 });
        if (x.status === 'menunggu') { o.bisa = bolehPutusPinjaman_(me, x, lingkup); o.tunggu = ringkasTunggu_(x, bt); } if (x.status === 'berjalan') { total.piutang += o.sisa; total.orang[k.id] = 1; utang[k.id] = (utang[k.id] || 0) + o.sisa; if (!slipTerbit_(k.id, kini)) total.bulanIni += tagihanPinjaman_(x, kini, o.sisa); } (bayar[x.id] || []).forEach(function (b) { if (b.cara === 'gaji' && b.periode === kini) { total.bulanIni += num_(b.nominal); total.masuk += num_(b.nominal); } }); return o;
      }).sort(function (a, b) { return a.dibuat < b.dibuat ? 1 : -1; });
      return { urus: urus, lewatGaji: modulAktif_('GAJI'), periode: namaPeriode_(kini), total: { piutang: total.piutang, orang: Object.keys(total.orang).length, bulanIni: total.bulanIni, masuk: total.masuk }, daftar: daftar,
        pilihan: urus ? DB.all('Karyawan').filter(function (k) { return bolehPinjam_(k) && lingkup(k) && !gajiSendiri_(me, k.id); }).map(function (k) { return { id: k.id, nama: k.nama, nik: k.nik, departemen: namaRef_('Departemen', k.id_departemen), sisa: utang[k.id] || 0 }; }).sort(function (a, b) { return a.nama < b.nama ? -1 : 1; }) : [] };
    } },
    'pinjaman.detail': { roles: ROLE_GAJI, fn: function (ctx, p) {
      wajibModul_('PINJAMAN'); var s = p.id ? punya(ctx, p.id) : null, k = s ? s.k : DB.get('Karyawan', p.id_karyawan); wajib_(k && cakupan_(ctx.me)(k), 'Karyawan tidak ditemukan dalam cakupan Anda.'); var kepala = Object.assign(kepalaSp_(k), { status_kerja: k.status_kerja || '', bahan: bahanPutus_(k, s && s.x), lewatGaji: modulAktif_('GAJI') }); if (!s) return kepala;
      var x = s.x, kg = komponenGaji_(k), crud = levelFitur_(ctx.me, 'pinjaman') === 'crud' && !gajiSendiri_(ctx.me, k.id);
      return Object.assign(kepala, rincianPinjaman_(x, bayarDari(x.id)), { bisa: bolehPutusPinjaman_(ctx.me, x), urus: crud, orang: { nama: k.nama, nik: k.nik, jabatan: k.jabatan || '', departemen: namaRef_('Departemen', k.id_departemen) }, bank: kg ? kg.bank : '', no_rekening: kg ? kg.no_rekening : '', nama_rekening: kg ? kg.nama_rekening : '' });
    } },
    'pinjaman.putus': { tulis: true, roles: ROLE_GAJI, fn: function (ctx, p) {
      wajibModul_('PINJAMAN'); var me = ctx.me, s = punya(ctx, p.id, true), x = s.x, k = s.k, setuju = p.keputusan === 'setujui', catatan = teks_(p.catatan, 300), tahap = num_(x.tahap, 1), w = waktu_(), f = {};
      wajib_(x.status === 'menunggu', 'Pengajuan ini baru saja diputuskan atau dibatalkan. Muat ulang halaman ini.'); wajib_(bolehPutusPinjaman_(me, x), tahap > 1 ? 'Pengajuan ini menunggu keputusan Owner.' : 'Anda tidak bisa memutuskan pengajuan ini.');
      if (!setuju) {
        wajib_(catatan.length >= 3, 'Tuliskan alasannya untuk karyawan.', { catatan: 'Wajib diisi.' }); DB.update('Pinjaman', x.id, { status: 'ditolak', id_penyetuju: me.id, tanggal_keputusan: w, catatan_penyetuju: catatan }); jejakPinjaman_(x.id, tahap, me.id, 'ditolak', catatan, w); audit_(ctx, 'pinjaman.putus', 'Pinjaman', x.id, null, { karyawan: k.nama, keputusan: 'tolak', catatan: catatan });
        kabariPinjaman_(k, x, 'Pengajuan pinjaman tidak disetujui', 'Pinjaman ' + pinjamanTeks_(x) + ' tidak disetujui. Catatan: ' + catatan); return { status: 'ditolak', pesan: 'Pengajuan ditolak. ' + k.nama + ' diberi tahu.' };
      }
      var lama = { nominal: num_(x.nominal), kali: num_(x.kali), mulai: x.mulai }, asal = parseJson_(x.asal, null) || lama, o = bacaAngka(k, Object.assign({}, lama, { nominal: p.nominal === undefined ? lama.nominal : p.nominal, kali: p.kali === undefined ? lama.kali : p.kali, mulai: p.mulai || lama.mulai }), f, PINJAMAN_KALI); cekRuang(k, o, f, false, x.id); periksa(f);
      var beda = o.nominal !== num_(asal.nominal) || o.kali !== num_(asal.kali) || o.mulai < asal.mulai, diubah = o.nominal !== lama.nominal || o.kali !== lama.kali || o.mulai !== lama.mulai, isi = Object.assign({}, o, { id_penyetuju: me.id, catatan_penyetuju: catatan, asal: beda ? JSON.stringify(asal) : '' }), ket = [diubah ? 'Diubah menjadi ' + pinjamanTeks_(o) + ', mulai gaji ' + namaPeriode_(o.mulai) : '', catatan].filter(String).join('. ');
      var naik = tahap === 1 && !pemutusGaji_(me) && perluOwnerPinjaman_(o.nominal); if (naik) isi.tahap = 2; else { isi.status = beda ? 'konfirmasi' : 'disetujui'; isi.tanggal_keputusan = w; }
      DB.update('Pinjaman', x.id, isi); jejakPinjaman_(x.id, tahap, me.id, 'disetujui', ket, w); audit_(ctx, 'pinjaman.putus', 'Pinjaman', x.id, lama, { karyawan: k.nama, keputusan: 'setujui', nominal: o.nominal, kali: o.kali, mulai: o.mulai, ke_owner: naik });
      if (naik) { keOwner(k, x); return { status: 'menunggu', pesan: 'Diteruskan ke Owner karena lebih dari ' + rp_(settingAngka_('OWNER_AMBANG_PINJAMAN')) + '.' }; }
      if (beda) { kabariPinjaman_(k, x, 'Pinjaman Anda perlu persetujuan Anda', 'Pengajuan Anda disetujui dengan perubahan: ' + pinjamanTeks_(x) + '. Buka aplikasi untuk menyetujui atau membatalkan.', 'Ada perubahan jumlah atau cicilan. Ketuk untuk menjawab.'); return { status: 'konfirmasi', pesan: 'Disetujui dengan perubahan. Menunggu persetujuan ' + k.nama + '.' }; }
      kabariPinjaman_(k, x, 'Pengajuan pinjaman disetujui', 'Pinjaman ' + pinjamanTeks_(x) + ' disetujui. Anda diberi tahu lagi saat uangnya dicairkan.'); if (me.role === 'OWNER') keHrd(k, x, 'Pinjaman ' + k.nama + ' disetujui Owner', 'Pinjaman siap dicairkan.', 'berjalan');
      return { status: 'disetujui', pesan: 'Pinjaman ' + k.nama + ' disetujui. Tandai setelah uangnya dicairkan.' };
    } },
    'pinjaman.cair': { tulis: true, roles: ROLE_GAJI, fn: function (ctx, p) {
      wajibModul_('PINJAMAN'); var s = punya(ctx, p.id, true), x = s.x, k = s.k, hari = hariOrang(k), tgl = String(p.tanggal || hari), cara = p.cara === 'tunai' ? 'tunai' : 'transfer', w = waktu_(), pilih = pilihanMulai_(k).filter(function (y) { return y.p >= x.mulai; }); if (x.status === 'berjalan' && x.cair_pada >= baru10()) return { pesan: 'Pinjaman sudah ditandai cair.' };
      wajib_(x.status === 'disetujui', x.status === 'konfirmasi' ? k.nama + ' belum menyetujui perubahannya.' : 'Pinjaman ini tidak sedang menunggu pencairan. Muat ulang halaman ini.'); wajib_(tglValid_(tgl) && tgl <= hari && tgl >= tambahHari_(hari, -60), 'Tanggal cair paling akhir hari ini, paling lama 60 hari yang lalu.', { tanggal: 'Periksa tanggalnya.' });
      var mulai = pilih.length && x.mulai < pilih[0].p ? pilih[0].p : x.mulai;                       // slip bulan itu keburu terbit: mulai dari bulan berikutnya
      DB.update('Pinjaman', x.id, { status: 'berjalan', cair_pada: w, cair_tanggal: tgl, cara_cair: cara, mulai: mulai }); jejakPinjaman_(x.id, 4, ctx.me.id, 'dicairkan', (cara === 'tunai' ? 'Tunai' : 'Transfer') + ', ' + tglIndo_(tgl), w); audit_(ctx, 'pinjaman.cair', 'Pinjaman', x.id, { status: 'disetujui' }, { karyawan: k.nama, nominal: num_(x.nominal), cara: cara, tanggal: tgl, mulai: mulai });
      kabariPinjaman_(k, x, 'Pinjaman Anda sudah dicairkan', rp_(x.nominal) + ' sudah diberikan (' + cara + ', ' + tglIndo_(tgl) + '). Cicilan ' + rp_(x.cicilan) + ' dipotong mulai gaji ' + namaPeriode_(mulai) + '.'); return { slip: slipDraf_(k.id, mulai), pesan: 'Ditandai sudah cair. Cicilan mulai dipotong di gaji ' + namaPeriode_(mulai) + '.' };
    } },
    /* pembayaran di luar slip: dilunasi lebih cepat, atau sisa yang dibayar saat berhenti */
    'pinjaman.bayar': { tulis: true, roles: ROLE_GAJI, fn: function (ctx, p) {
      wajibModul_('PINJAMAN'); var s = punya(ctx, p.id, true), x = s.x, k = s.k, hari = hariOrang(k), tgl = String(p.tanggal || hari), cara = p.cara === 'tunai' ? 'tunai' : 'transfer', j = Math.round(num_(p.nominal)), b = bayarDari(x.id), sisa = sisaPinjaman_(x, b), f = {};
      if (b.some(function (y) { return y.cara === cara && num_(y.nominal) === j && y.tanggal === tgl && y.created_at >= baru10(); })) return { sisa: sisa, pesan: 'Pembayaran ini sudah tercatat.' }; wajib_(x.status === 'berjalan', 'Pinjaman ini tidak sedang berjalan. Muat ulang halaman ini.');
      if (!(j > 0)) f.nominal = 'Isi jumlahnya.'; else if (j > sisa) f.nominal = 'Sisa pinjamannya ' + rp_(sisa) + '.'; if (!tglValid_(tgl) || tgl > hari || (x.cair_tanggal && tgl < x.cair_tanggal)) f.tanggal = 'Antara tanggal cair dan hari ini.'; periksa(f);
      DB.insert('Bayar_Pinjaman', [{ id_pinjaman: x.id, id_karyawan: k.id, periode: '', tanggal: tgl, nominal: j, cara: cara, id_slip: '', dicatat_oleh: ctx.me.id, catatan: teks_(p.catatan, 200) }]); audit_(ctx, 'pinjaman.bayar', 'Pinjaman', x.id, { sisa: sisa }, { karyawan: k.nama, nominal: j, cara: cara, tanggal: tgl, sisa: sisa - j });
      var kini = periksaLunas_(x.id, ctx.me.id); if (kini) kabariPinjaman_(k, x, 'Pembayaran pinjaman dicatat', rp_(j) + ' (' + cara + ', ' + tglIndo_(tgl) + ') sudah dicatat. Sisa pinjaman Anda ' + rp_(kini) + '.'); return { sisa: kini, pesan: kini ? 'Pembayaran dicatat. Sisanya ' + rp_(kini) + '.' : 'Pinjaman ' + k.nama + ' lunas.' };
    } },
    'pinjaman.hapusBayar': { tulis: true, roles: ROLE_GAJI, fn: function (ctx, p) {
      wajibModul_('PINJAMAN'); var b = DB.get('Bayar_Pinjaman', p.id_bayar); wajib_(b && !b.deleted_at, 'Pembayaran tidak ditemukan. Muat ulang halaman ini.'); var s = punya(ctx, b.id_pinjaman, true), alasan = teks_(p.alasan, 200); wajib_(b.cara !== 'gaji', 'Cicilan dari slip gaji dibatalkan dengan menarik slipnya.'); wajib_(alasan.length >= 3, 'Tuliskan alasannya.', { alasan: 'Wajib diisi.' });
      DB.hapus('Bayar_Pinjaman', b.id); jejakPinjaman_(s.x.id, 9, ctx.me.id, 'pembayaran dibatalkan', rp_(b.nominal) + ', ' + tglIndo_(b.tanggal) + '. ' + alasan); var sisa = periksaLunas_(s.x.id, ctx.me.id); audit_(ctx, 'pinjaman.hapusBayar', 'Pinjaman', s.x.id, { nominal: num_(b.nominal), tanggal: b.tanggal }, { karyawan: s.k.nama, alasan: alasan });
      kabariPinjaman_(s.k, s.x, 'Catatan pembayaran dibatalkan', 'Catatan pembayaran ' + rp_(b.nominal) + ' tanggal ' + tglIndo_(b.tanggal) + ' dibatalkan HRD. Alasan: ' + alasan + '. Sisa pinjaman Anda ' + rp_(sisa) + '.'); return { sisa: sisa, pesan: 'Catatan pembayaran dibatalkan. Sisanya ' + rp_(sisa) + '.' };
    } },
    /* potongan satu bulan diubah: 0 = bulan itu dilewati, '' = kembali ke cicilan biasa */
    'pinjaman.atur': { tulis: true, roles: ROLE_GAJI, fn: function (ctx, p) {
      wajibModul_('PINJAMAN'); var s = punya(ctx, p.id, true), x = s.x, k = s.k, per = String(p.periode || ''), sisa = sisaPinjaman_(x, bayarDari(x.id)), kembali = p.nominal === '' || p.nominal === null || p.nominal === undefined, j = Math.round(num_(p.nominal)), alasan = teks_(p.alasan, 200), ubah = ubahBulan_(x), f = {}; wajib_(x.status === 'berjalan', 'Pinjaman ini tidak sedang berjalan. Muat ulang halaman ini.');
      if (!rencanaPinjaman_(x, sisa).concat(pilihanMulai_(k)).some(function (r) { return r.p === per && r.p >= x.mulai; })) f.periode = 'Slip bulan itu sudah terbit atau di luar jadwal cicilan.'; if (!kembali && (j < 0 || j > sisa)) f.nominal = 'Antara 0 dan ' + rp_(sisa) + '.'; if (!kembali && alasan.length < 3) f.alasan = 'Wajib diisi.'; periksa(f);
      if (kembali) delete ubah[per]; else ubah[per] = { j: j, a: alasan }; DB.update('Pinjaman', x.id, { ubah: JSON.stringify(ubah) }); var n = namaPeriode_(per), isi = kembali ? 'kembali ' + rp_(x.cicilan) : j ? 'menjadi ' + rp_(j) : 'dilewati, tidak dipotong';
      jejakPinjaman_(x.id, 9, ctx.me.id, 'potongan diubah', n + ' ' + isi + (alasan ? '. ' + alasan : '')); audit_(ctx, 'pinjaman.atur', 'Pinjaman', x.id, null, { karyawan: k.nama, periode: per, nominal: kembali ? 'biasa' : j, alasan: alasan }); kabariPinjaman_(k, x, 'Cicilan ' + n + ' diubah', 'Cicilan pinjaman Anda di gaji ' + n + ' ' + isi + '.' + (alasan ? ' Alasan: ' + alasan + '.' : ''), 'Ketuk untuk melihat jadwalnya.');
      return { slip: slipDraf_(k.id, per), pesan: 'Cicilan ' + n + ' ' + isi + '.' };
    } },
    /* dibatalkan HRD selama belum ada yang dibayar */
    'pinjaman.tutup': { tulis: true, roles: ROLE_GAJI, fn: function (ctx, p) {
      wajibModul_('PINJAMAN'); var s = punya(ctx, p.id, true), x = s.x, alasan = teks_(p.alasan, 200); wajib_(x.status === 'konfirmasi' || x.status === 'disetujui' || x.status === 'berjalan', 'Pinjaman ini tidak bisa dibatalkan. Muat ulang halaman ini.'); wajib_(!bayarDari(x.id).length, 'Sudah ada cicilan yang tercatat, jadi pinjaman ini tidak bisa dibatalkan.'); wajib_(alasan.length >= 3, 'Tuliskan alasannya.', { alasan: 'Wajib diisi.' });
      DB.update('Pinjaman', x.id, { status: 'dibatalkan', catatan_penyetuju: alasan }); jejakPinjaman_(x.id, 9, ctx.me.id, 'dibatalkan', alasan); audit_(ctx, 'pinjaman.tutup', 'Pinjaman', x.id, { status: x.status }, { karyawan: s.k.nama, alasan: alasan }); kabariPinjaman_(s.k, x, 'Pinjaman dibatalkan', 'Pinjaman ' + pinjamanTeks_(x) + ' dibatalkan HRD. Alasan: ' + alasan + '.'); return { pesan: 'Pinjaman ' + s.k.nama + ' dibatalkan.' };
    } },
    /* pinjaman yang sudah berjalan sebelum memakai aplikasi, atau yang disepakati di luar aplikasi */
    'pinjaman.catat': { tulis: true, roles: ROLE_GAJI, fn: function (ctx, p) {
      wajibModul_('PINJAMAN'); var k = DB.get('Karyawan', p.id_karyawan), f = {}, w = waktu_(); wajib_(bolehPinjam_(k) && cakupan_(ctx.me)(k), 'Karyawan tidak ditemukan dalam cakupan Anda.', { id_karyawan: 'Pilih karyawan.' }); wajibBukanSendiri_(ctx.me, k);
      var hari = hariOrang(k), nominal = Math.round(num_(p.nominal)), sudah = Math.round(num_(p.sudah)), cicilan = Math.round(num_(p.cicilan)), mulai = String(p.mulai || ''), tgl = String(p.tanggal || hari), perlu = teks_(p.keperluan, 200), r = ruangCicilan_(k);
      var sama = pinjamanDari_(k.id).filter(function (x) { return x.status === 'berjalan' && num_(x.nominal) === nominal && num_(x.cicilan) === cicilan && x.created_at >= baru10(); })[0]; if (sama) return { id: sama.id, pesan: 'Pinjaman ini sudah tercatat.' };
      if (!(nominal >= PINJAMAN_MIN && nominal <= 1e9)) f.nominal = 'Paling sedikit ' + rp_(PINJAMAN_MIN) + '.'; if (!(sudah >= 0 && sudah < nominal)) f.sudah = 'Harus kurang dari jumlah pinjamannya.'; if (!(cicilan >= 1000 && cicilan <= nominal)) f.cicilan = 'Isi cicilan sebulan.'; else if (r > -1 && cicilan > r) f.cicilan = 'Gajinya bisa dipotong paling banyak ' + rp_(r) + ' sebulan.';
      else if (!f.nominal && nominal / cicilan > 240) f.cicilan = 'Terlalu kecil, lunasnya lebih dari 20 tahun.'; if (!pilihanMulai_(k).some(function (y) { return y.p === mulai; })) f.mulai = 'Pilih bulan.'; if (!tglValid_(tgl) || tgl > hari) f.tanggal = 'Paling akhir hari ini.'; if (p.perjanjian !== true) f.perjanjian = 'Potongan gaji perlu persetujuan tertulis karyawan.'; periksa(f);
      var x = DB.insert('Pinjaman', [{ id_karyawan: k.id, nominal: nominal, kali: Math.ceil(nominal / cicilan), cicilan: cicilan, mulai: mulai, keperluan: perlu, status: 'berjalan', tahap: 1, id_penyetuju: ctx.me.id, tanggal_keputusan: w, setuju_pada: '', setuju_isi: SETUJU_LUAR, cair_pada: w, cair_tanggal: tgl, cara_cair: p.cara === 'tunai' ? 'tunai' : 'transfer', dibayar_awal: sudah, dibuat_oleh: ctx.me.id }])[0];
      jejakPinjaman_(x.id, 0, ctx.me.id, 'dicatat', sudah ? 'Sudah dibayar sebelumnya ' + rp_(sudah) : '', w); audit_(ctx, 'pinjaman.catat', 'Pinjaman', x.id, null, { karyawan: k.nama, nominal: nominal, sudah: sudah, cicilan: cicilan, mulai: mulai });
      kabariPinjaman_(k, x, 'Pinjaman Anda dicatat di aplikasi', 'Sisa ' + rp_(nominal - sudah) + ', cicilan ' + rp_(cicilan) + ' sebulan mulai gaji ' + namaPeriode_(mulai) + '. Bila angkanya tidak cocok, hubungi HRD.', 'Periksa angkanya. Ketuk untuk melihat.'); return { id: x.id, slip: slipDraf_(k.id, mulai), pesan: 'Pinjaman ' + k.nama + ' dicatat. Cicilan mulai dipotong di gaji ' + namaPeriode_(mulai) + '.' };
    } }
  };
}

/* ---------- Data contoh ----------
 * isiContohPinjaman(): menambah pinjaman contoh untuk karyawan contoh yang SUDAH ada. Jalankan dari editor bila perlu. Aman diulang. */
function isiContohPinjaman() { pastikanSkema_(); var h = ''; kunci_(function () { h = contohPinjaman_(Date.now()); }); Logger.log('✅ Contoh: ' + h); return h; }
/** slipAwal = periode slip contoh pertama yang akan dibuat (cicilannya ikut dipotong di slip itu). Kosong = slipnya sudah terbit, jadi cicilan lama dicatat sebagai sudah dibayar. */
function contohPinjaman_(now, slipAwal) {
  var orang = DB.all('Karyawan').filter(penandaContoh_), nama = {}, hari = tanggal_(ZONA_DEFAULT, new Date(now)), kini = periodeMemuat_(hari), hrd = orang.filter(function (k) { return k.role === 'HRD'; })[0], owner = orang.filter(function (k) { return k.role === 'OWNER'; })[0], n = 0; orang.forEach(function (k) { nama[k.nama] = k; });
  if (!orang.length || !hrd) return 'belum ada karyawan contoh. Jalankan isiDataContoh() dulu.'; if (DB.all('Pinjaman').some(function (x) { return penandaContoh_(DB.get('Karyawan', x.id_karyawan)); })) return 'pinjaman contoh sudah ada.';
  if (prop_('DEMO_MODE') === '1') { if (DB.get('Pengaturan', 'PINJAMAN_SATU')) DB.update('Pengaturan', 'PINJAMAN_SATU', { nilai: 'tidak' }); else DB.insert('Pengaturan', [{ id: 'PINJAMAN_SATU', nilai: 'tidak', keterangan: PENGATURAN_DEFAULT.PINJAMAN_SATU[1] }]); }       // supaya karyawan demo yang masih mencicil tetap bisa mencoba mengajukan
  var pukul = function (lalu, jam) { return tambahHari_(hari, -lalu) + ' ' + jam + ':00'; };
  var pinjam = function (siapa, nominal, kali, perlu, lalu, status, o) {
    var k = nama[siapa]; if (!k || k.status !== 'aktif') return null; o = o || {}; var w = pukul(lalu, '10:15'), mulai = o.mulai || geserPeriode_(kini, 1), isi = { nominal: nominal, kali: kali, cicilan: cicilanPer_(nominal, kali), mulai: mulai }, putus = lalu ? pukul(lalu - 1, '14:20') : '', jalan = status === 'berjalan'; n++;
    var x = DB.insert('Pinjaman', [Object.assign({ id_karyawan: k.id, keperluan: perlu, status: status, tahap: o.tahap || 1, setuju_pada: w, setuju_isi: persetujuanPotong_(isi), dibuat_oleh: k.id, created_at: w, updated_at: w }, isi, status !== 'menunggu' || o.tahap ? { id_penyetuju: hrd.id, catatan_penyetuju: o.catatan || '' } : {}, status !== 'menunggu' ? { tanggal_keputusan: putus } : {}, jalan ? { cair_pada: pukul(lalu - 2, '09:30'), cair_tanggal: tambahHari_(hari, 2 - lalu), cara_cair: 'transfer' } : {}, o.kolom)])[0];
    jejakPinjaman_(x.id, 0, k.id, 'diajukan', '', w); if (status !== 'menunggu' || o.tahap) jejakPinjaman_(x.id, 1, hrd.id, status === 'ditolak' ? 'ditolak' : 'disetujui', o.ket || o.catatan || '', putus); if (jalan) jejakPinjaman_(x.id, 4, hrd.id, 'dicairkan', 'Transfer, ' + tglIndo_(tambahHari_(hari, 2 - lalu)), pukul(lalu - 2, '09:30')); return x;
  };
  var awal = slipAwal || kini, lama = slipAwal ? selisihHari_(slipAwal + '-01', hari) + 12 : 75, kolom = function (k) { return slipAwal ? {} : { dibayar_awal: k }; };
  pinjam('Budi Santoso', 3e6, 6, 'Pendidikan: biaya masuk sekolah anak', lama, 'berjalan', { mulai: awal, kolom: kolom(1e6) });
  if (slipAwal) pinjam('Siti Rahmawati', 15e5, 2, 'Kesehatan: kacamata dan periksa gigi', lama + 3, 'berjalan', { mulai: awal });      // lunas dengan sendirinya setelah dua slip contoh terbit
  pinjam('Andi Pratama', 6e6, 10, 'Rumah atau tempat tinggal: perbaikan atap', slipAwal ? lama - 26 : 45, 'berjalan', { mulai: slipAwal ? geserPeriode_(slipAwal, 1) : kini, kolom: Object.assign(kolom(6e5), { ubah: JSON.stringify((function () { var u = {}; u[geserPeriode_(kini, 1)] = { j: 0, a: 'Permintaan karyawan, ada keperluan keluarga' }; return u; })()) }) });
  pinjam('Dewi Puspitasari', 25e5, 5, 'Pernikahan atau keluarga', 2, 'menunggu'); pinjam('Yoga Saputra', 7e6, 12, 'Kendaraan: uang muka motor untuk kunjungan pelanggan', 4, 'menunggu', { tahap: 2, ket: 'Masa kerja dan catatan kehadirannya baik.' });
  pinjam('Fajar Nugroho', 3e6, 6, 'Kebutuhan mendesak: servis motor', 5, 'konfirmasi', { ket: 'Diubah menjadi Rp3.000.000, dicicil 6 kali, mulai gaji ' + namaPeriode_(geserPeriode_(kini, 1)), catatan: 'Jumlahnya disesuaikan supaya cicilannya lebih ringan.', kolom: { asal: JSON.stringify({ nominal: 5e6, kali: 5, mulai: geserPeriode_(kini, 1) }) } });
  pinjam('Rina Wulandari', 2e6, 4, 'Pendidikan: kursus komputer', 3, 'disetujui'); pinjam('Agus Setiawan', 4e6, 8, 'Lainnya: modal usaha keluarga', 20, 'ditolak', { catatan: 'Anggaran pinjaman bulan ini sudah habis. Silakan ajukan lagi bulan depan.' });
  return n + ' pinjaman karyawan.';
}

/* ===== backend/21_Istirahat.gs ===== */
/**
 * ============================================================
 *  ABSEN ISTIRAHAT
 *  Karyawan mencatat mulai dan selesai istirahat. HRD dan atasan melihat siapa yang sedang istirahat, siapa yang lewat dari
 *  jatahnya, dan siapa yang tidak tercatat istirahat. UU 27/2026 Pasal 118 ayat (2): istirahat paling sedikit setengah jam
 *  setelah bekerja empat jam terus-menerus, dan tidak termasuk jam kerja.
 *  Tab 'Istirahat' dipartisi per bulan seperti Absensi. Gaji tidak dipotong otomatis: yang lewat batas hanya ditampilkan.
 * ============================================================
 */
var ISTIRAHAT_MAKS = 6;                                            // istirahat boleh dibagi, paling banyak sekian kali sehari
var ISTIRAHAT_LUPA_JAM = 4;                                        // belum diakhiri selama ini dan shift sudah selesai = lupa menekan tombol
var ISTIRAHAT_TUNDA_JAM = 48;                                      // catatan tanpa sinyal masih diterima sampai sekian jam kemudian
/** lama istirahat menurut jam dan menit yang terlihat: 12:00 sampai 12:55 selalu 55 menit, detiknya diabaikan */
function menitIstirahat_(a, b) { return Math.max(0, Math.floor(b / 60000) - Math.floor(a / 60000)); }
function tabIstirahat_(tgl) { return 'Istirahat_' + bulanKey_(tgl); }

/** jatah istirahat (menit) untuk hasil jadwalPada_, 0 = tidak dicatat */
function jatahIstirahat_(j) {
  if (!modulAktif_('ISTIRAHAT')) return 0;
  var shift = String(j.istirahat === undefined || j.istirahat === null ? '' : j.istirahat), m = shift === '' ? settingAngka_('ISTIRAHAT_MENIT') : num_(shift); if (!(m > 0)) return 0;
  var jumat = settingAngka_('ISTIRAHAT_JUMAT_MENIT'), a = jamMenit_(j.jam_masuk), b = a === null ? null : jamMenit_(j.jam_pulang) + (j.lintas ? 1440 : 0);
  return jumat > 0 && hariIso_(j.tgl) === 5 && (!j.ada || (a < 720 && b > 720)) ? jumat : m;         // jatah Jumat hanya untuk shift yang melewati pukul 12.00
}
/** 'id karyawan|tanggal' → catatan istirahat, urut waktu */
function istirahatRentang_(dari, sampai, saring) {
  var m = {}; if (!modulAktif_('ISTIRAHAT')) return m;
  daftarBulan_(dari, sampai).forEach(function (bk) { DB.all('Istirahat_' + bk).forEach(function (r) {
    if (r.tanggal < dari || r.tanggal > sampai || (saring && !saring(r))) return; var key = r.id_karyawan + '|' + r.tanggal; (m[key] = m[key] || []).push(r);
  }); });
  Object.keys(m).forEach(function (key) { m[key].sort(function (a, b) { return num_(a.ts_mulai) - num_(b.ts_mulai); }); });
  return m;
}
function istirahatHari_(k, tgl) { return istirahatRentang_(tgl, tgl, function (r) { return r.id_karyawan === k.id; })[k.id + '|' + tgl] || []; }
/** Keadaan istirahat satu orang pada satu hari. s = { masuk, pulang, jadwal } dari statusHari_.
 *  Catatan yang belum diakhiri dinilai saat dibaca, tidak ditulis: selesai bersama absen pulang bila masih dalam jatahnya, atau "lupa" bila shift sudah berakhir.
 *  Yang lupa tidak dihitung menitnya, karena jam selesainya memang tidak diketahui. */
function ringkasIstirahat_(rows, s, now) {
  var j = s.jadwal, a0 = rows[0] || {}, jatah = String(a0.jatah || '') !== '' ? num_(a0.jatah) : jatahIstirahat_(j), tol = String(a0.toleransi === undefined ? '' : a0.toleransi) !== '' ? num_(a0.toleransi) : settingAngka_('ISTIRAHAT_TOLERANSI');
  var o = { jatah: jatah, toleransi: tol, menit: 0, tutup: 0, lewat: 0, lupa: 0, jalan: null, daftar: [] }, pulang = s.pulang ? num_(s.pulang.ts) : 0;
  rows.forEach(function (r) {
    var a = num_(r.ts_mulai), b = num_(r.ts_selesai), x = { id: r.id, mulai: String(r.waktu_mulai).slice(11, 16), selesai: String(r.waktu_selesai || '').slice(11, 16), menit: 0, kode: '', luring: r.luring ? 1 : 0, koreksi: r.koreksi_oleh ? 1 : 0, alasan: r.alasan || '' };
    if (!b) {
      if (pulang >= a && pulang - a <= (jatah + tol) * 60000) { b = pulang; x.kode = 'pulang'; x.selesai = String(s.pulang.waktu_server).slice(11, 16); }
      else if (pulang || now > Math.max(j.tPulang || 0, a + ISTIRAHAT_LUPA_JAM * 3600e3)) { x.kode = 'lupa'; o.lupa++; }
      else { x.kode = 'jalan'; o.jalan = { id: r.id, mulai: x.mulai, tMulai: a }; x.menit = menitIstirahat_(a, now); }
    }
    if (b) { x.menit = menitIstirahat_(a, b); o.tutup += x.menit; }
    o.menit += x.menit; o.daftar.push(x);
  });
  if (jatah > 0 && o.menit > jatah + tol) o.lewat = o.menit - jatah;
  return o;
}
/** sudah bekerja lebih dari lima jam tanpa satu pun catatan istirahat (empat jam menurut aturan, ditambah kelonggaran satu jam) */
function tanpaIstirahat_(o, s, now) { return !o.daftar.length && o.jatah > 0 && !!s.masuk && (s.pulang ? num_(s.pulang.ts) : now) - num_(s.masuk.ts) > 5 * 3600e3; }
function kodeIstirahat_(o, s, now) { return o.jalan ? 'jalan' : o.lewat ? 'lewat' : o.lupa ? 'lupa' : o.daftar.length ? 'selesai' : tanpaIstirahat_(o, s, now) ? 'tanpa' : ''; }
function teksIstirahat_(o) { return o.daftar.map(function (x) { return x.mulai + '–' + (x.selesai || (x.kode === 'jalan' ? 'sekarang' : '?')); }).join(', '); }

/** bentuk untuk Beranda, null = tombolnya tidak ditampilkan */
function istirahatBeranda_(k, tgl, s, now) {
  if (!modulAktif_('ISTIRAHAT')) return null;
  var rows = istirahatHari_(k, tgl); if (!rows.length && !jatahIstirahat_(s.jadwal)) return null;
  var o = ringkasIstirahat_(rows, s, now); o.maks = ISTIRAHAT_MAKS; o.lokasi = settingYa_('ISTIRAHAT_LOKASI') && !punyaPenanda_(k, 'LAPANGAN') ? 1 : 0; return o;
}
/** kapan pengingat dikirim untuk istirahat yang berjalan, 0 = tidak perlu */
function tempoIstirahat_(rows, r) {
  var ingat = settingAngka_('ISTIRAHAT_INGAT_MENIT'); if (!(ingat > 0)) return 0;
  var pakai = rows.reduce(function (n, x) { return n + (num_(x.ts_selesai) ? menitIstirahat_(num_(x.ts_mulai), num_(x.ts_selesai)) : 0); }, 0), t = num_(r.ts_mulai) + (num_(r.jatah) - pakai - ingat) * 60000;
  return t > num_(r.ts_mulai) + 60000 ? t : 0;
}
/** Pengingat sebelum jatah istirahat habis. Dipanggil tiap menit, tetapi data baru dibaca saat ada yang jatuh tempo (properti ISTIRAHAT_CEK). */
function ingatkanIstirahat_() {
  var now = Date.now(), cek = num_(prop_('ISTIRAHAT_CEK')); if (!cek || now < cek) return 0;
  return kunci_(function () {
    var nanti = 0, kirim = [], hari = tanggal_();
    if (modulAktif_('ISTIRAHAT') && kanalAda_('ISTIRAHAT_HABIS')) {
      var m = istirahatRentang_(tambahHari_(hari, -1), tambahHari_(hari, 1));
      Object.keys(m).forEach(function (key) {
        var rows = m[key], r = rows[rows.length - 1]; if (num_(r.ts_selesai) || r.diingatkan) return;
        var t = tempoIstirahat_(rows, r), k = DB.get('Karyawan', r.id_karyawan); if (!t || !k || k.status !== 'aktif') return;
        if (t > now) { if (!nanti || t < nanti) nanti = t; return; }
        if (now - t > 900e3 || rekamanSatuHari_(k, r.tanggal).pulang) return;                       // pemicu sempat mati lebih dari 15 menit: tidak dikejar
        kirim.push({ penerima: penerimaDari_(k), vars: { jam: fmt_(new Date(t + settingAngka_('ISTIRAHAT_INGAT_MENIT') * 60000), zonaKaryawan_(k), 'HH:mm'), jatah: num_(r.jatah) }, refId: k.id });
        DB.update(tabIstirahat_(r.tanggal), r.id, { diingatkan: waktu_() });
      });
    }
    setProp_('ISTIRAHAT_CEK', nanti ? String(nanti) : '0');
    return kirim.length ? kirimNotif_('ISTIRAHAT_HABIS', kirim) : 0;
  });
}
/** jam istirahat yang diketik HRD → epoch. Shift malam: jam yang lebih kecil dari jam masuk jatuh di tanggal berikutnya */
function tsIstirahat_(k, tgl, jam, tsMasuk) { var t = epochDari_(tgl, menitKeJam_(jamMenit_(jam)), zonaKaryawan_(k)); return t < tsMasuk - 59999 ? t + 864e5 : t; }

function aksiIstirahat_() {
  return {
    /* Tombol mulai dan selesai di Beranda. nomor = tanda unik dari HP, jadi kiriman yang diulang tidak tercatat dua kali.
       waktu_klien & kirim_klien = jam HP saat tombol ditekan dan saat dikirim: selisihnya dipakai untuk catatan yang tertunda karena tidak ada sinyal. */
    'istirahat.catat': { tulis: true, fn: function (ctx, p) {
      wajibModul_('ISTIRAHAT'); wajib_(p.aksi === 'mulai' || p.aksi === 'selesai', 'Tindakan tidak dikenal.');
      var k = DB.get('Karyawan', ctx.me.id), now = Date.now(), tz = zonaKaryawan_(k), nomor = teks_(p.nomor, 60), tunda = Math.max(0, num_(p.kirim_klien) - num_(p.waktu_klien)); if (!num_(p.waktu_klien) || !num_(p.kirim_klien)) tunda = 0;
      wajib_(nomor.length >= 8, 'Nomor catatan tidak terbaca. Muat ulang aplikasi.'); wajib_(tunda <= ISTIRAHAT_TUNDA_JAM * 3600e3, 'Catatan istirahat ini sudah lebih dari ' + ISTIRAHAT_TUNDA_JAM / 24 + ' hari. Minta HRD mencatatnya.');
      var luring = tunda > 120000, ts = now - tunda, jamT = function (t) { return fmt_(new Date(t), tz, 'HH:mm'); }, penuh = function (t) { return fmt_(new Date(t), tz, 'yyyy-MM-dd HH:mm:ss'); };
      var tgl = tanggalShift_(k, ts), buka = function (t) { return istirahatHari_(k, t).filter(function (r) { return !num_(r.ts_selesai) && num_(r.ts_mulai) <= ts; }).pop(); };
      if (p.aksi === 'selesai' && !buka(tgl) && buka(tambahHari_(tgl, -1)) && ts - num_(buka(tambahHari_(tgl, -1)).ts_mulai) < 12 * 3600e3) tgl = tambahHari_(tgl, -1);      // istirahat yang melewati tengah malam
      var tab = tabIstirahat_(tgl), rek = rekamanSatuHari_(k, tgl), s = { masuk: rek.masuk, pulang: rek.pulang, jadwal: jadwalPada_(k, tgl, setLibur_()) };
      var hasil = function (pesan, lain) { return Object.assign({ pesan: pesan, tgl: tgl, server: now, istirahat: istirahatBeranda_(k, tgl, s, now) }, lain || {}); };
      if (DB.all(tab, true).some(function (r) { return r.id_karyawan === k.id && (r.client_id === nomor || r.client_selesai === nomor); })) return hasil('Istirahat sudah tercatat.', { ulang: true });
      if (!s.masuk) throw galat_('BELUM_MASUK', 'Absen masuk dulu sebelum mencatat istirahat.');
      var rows = istirahatHari_(k, tgl), o = ringkasIstirahat_(rows, s, ts);
      if (p.aksi === 'mulai') {
        if (o.jalan) return hasil('Istirahat Anda masih berjalan sejak pukul ' + o.jalan.mulai + '.', { ulang: true });
        var jatah = rows.length ? o.jatah : jatahIstirahat_(s.jadwal); wajib_(jatah > 0, 'Shift Anda hari ini tidak memakai catatan istirahat.');
        wajib_(!s.pulang || ts < num_(s.pulang.ts), 'Anda sudah absen pulang.'); wajib_(rows.length < ISTIRAHAT_MAKS, 'Istirahat paling banyak ' + ISTIRAHAT_MAKS + ' kali sehari.');
        ts = Math.max(ts, num_(s.masuk.ts), rows.reduce(function (n, r) { return Math.max(n, num_(r.ts_selesai)); }, 0));
        var r = DB.insert(tab, [{ id_karyawan: k.id, tanggal: tgl, waktu_mulai: penuh(ts), ts_mulai: ts, waktu_selesai: '', ts_selesai: '', jatah: jatah, toleransi: o.toleransi, jarak_selesai: '', luring: luring ? 'mulai' : '', diterima: luring ? penuh(now) : '', client_id: nomor, client_selesai: '', alasan: '', diingatkan: '', koreksi_oleh: '', catatan: '' }])[0];
        rows.push(r); var t = tempoIstirahat_(rows, r), cek = num_(prop_('ISTIRAHAT_CEK')); if (t > now && (!cek || t < cek)) setProp_('ISTIRAHAT_CEK', String(t));
        return hasil('Istirahat dimulai pukul ' + jamT(ts) + '.', { id: r.id });
      }
      var b = buka(tgl); if (!b) throw galat_('TIDAK_ADA', 'Tidak ada istirahat yang sedang berjalan.');
      if (s.pulang && ts > num_(s.pulang.ts)) ts = Math.max(num_(b.ts_mulai), num_(s.pulang.ts));
      var ubah = { client_selesai: nomor }, gps = p.gps || {}, dekat = gps.lat !== undefined && gps.lat !== null ? cabangTerdekat_(k, +gps.lat, +gps.lng) : null;
      if (settingYa_('ISTIRAHAT_LOKASI') && !punyaPenanda_(k, 'LAPANGAN')) {
        if (!dekat && !luring) throw galat_('LOKASI', 'Nyalakan lokasi HP dulu. Istirahat diakhiri setelah Anda kembali ke kantor.');
        var radius = dekat ? num_(dekat.cab.radius_meter, 100) : 0, jauh = dekat && dekat.jarak > radius + Math.min(num_(gps.akurasi), radius);
        if (jauh && !luring) throw galat_('LUAR_RADIUS', 'Anda masih ' + Math.round(dekat.jarak) + ' m dari ' + dekat.cab.nama + '. Tekan lagi setelah kembali ke kantor.');
        if (luring && (jauh || !dekat)) ubah.catatan = dekat ? 'Diakhiri ' + Math.round(dekat.jarak) + ' m dari kantor' : 'Diakhiri tanpa lokasi';
        if (dekat) ubah.jarak_selesai = Math.round(dekat.jarak);
      }
      if (luring) { ubah.luring = [b.luring, 'selesai'].filter(String).join(','); ubah.diterima = penuh(now); }
      if (ts - num_(b.ts_mulai) < 60000) { ubah.deleted_at = waktu_(); DB.update(tab, b.id, ubah); return hasil('Istirahat dibatalkan karena belum sampai satu menit.', { batal: true }); }
      ubah.waktu_selesai = penuh(ts); ubah.ts_selesai = ts; DB.update(tab, b.id, ubah);
      var h = hasil('', { id: b.id }), i = h.istirahat; h.pesan = 'Istirahat selesai pukul ' + jamT(ts) + ', ' + menitIstirahat_(num_(b.ts_mulai), ts) + ' menit.' + (i.lewat ? ' Lewat ' + i.lewat + ' menit dari jatah.' : ''); return h;
    } },

    /* Alasan istirahat lewat dari jatah: boleh tidak diisi, hanya pemiliknya, sampai keesokan hari */
    'istirahat.alasan': { tulis: true, fn: function (ctx, p) {
      var k = DB.get('Karyawan', ctx.me.id), tgl = String(p.tgl || ''), teks = teks_(p.alasan, 200); wajib_(tglValid_(tgl) && tgl >= tambahHari_(tanggal_(zonaKaryawan_(k)), -2), 'Catatan istirahat ini sudah ditutup. Hubungi HRD.');
      var r = DB.get(tabIstirahat_(tgl), p.id); wajib_(r && !r.deleted_at && r.id_karyawan === k.id, 'Catatan istirahat tidak ditemukan.'); wajib_(teks.length >= 3, 'Tuliskan alasannya.', { alasan: 'Minimal 3 huruf.' });
      DB.update(tabIstirahat_(tgl), r.id, { alasan: teks }); return { ok: true };
    } },

    /* HRD membetulkan, menambah, atau menghapus catatan istirahat. Nilai lama dan baru masuk Audit Log */
    'istirahat.koreksi': { tulis: true, roles: ['SUPERADMIN', 'HRD'], fn: function (ctx, p) {
      wajibModul_('ISTIRAHAT'); var k = DB.get('Karyawan', p.id_karyawan), tgl = String(p.tanggal || ''), now = Date.now(); wajib_(k && cakupan_(ctx.me)(k), 'Karyawan tidak ditemukan dalam cakupan Anda.');
      wajib_(k.id !== ctx.me.id, 'Catatan istirahat Anda sendiri harus dibetulkan oleh orang lain.'); wajib_(tglValid_(tgl) && tgl <= tanggal_(zonaKaryawan_(k)), 'Tanggal tidak valid.');
      wajib_(tgl >= tambahHari_(tanggal_(), -KOREKSI_HRD_HARI), 'Koreksi paling lama ' + KOREKSI_HRD_HARI + ' hari ke belakang.'); var alasan = teks_(p.alasan, 300); wajib_(alasan.length >= 5, 'Tuliskan alasan koreksi (minimal 5 karakter).', { alasan: 'Minimal 5 karakter.' });
      var tab = tabIstirahat_(tgl), lama = p.id ? DB.get(tab, p.id) : null, tz = zonaKaryawan_(k), isi = function (r) { return { mulai: String(r.waktu_mulai).slice(0, 16), selesai: String(r.waktu_selesai || '').slice(0, 16) || 'belum diakhiri' }; };
      wajib_(!p.id || (lama && !lama.deleted_at && lama.id_karyawan === k.id && lama.tanggal === tgl), 'Catatan istirahat tidak ditemukan.');
      if (p.hapus) { wajib_(lama, 'Pilih catatan yang dihapus.'); DB.update(tab, lama.id, { deleted_at: waktu_(), koreksi_oleh: ctx.me.id, catatan: 'Dihapus: ' + alasan }); audit_(ctx, 'istirahat.hapus', tab, lama.id, Object.assign({ nama: k.nama, tanggal: tgl }, isi(lama)), { alasan: alasan }); return { pesan: 'Catatan istirahat ' + k.nama + ' dihapus.' }; }
      var f = {}; if (jamMenit_(p.jam_mulai) === null) f.jam_mulai = 'Format HH:MM.'; if (jamMenit_(p.jam_selesai) === null) f.jam_selesai = 'Format HH:MM.'; if (Object.keys(f).length) throw galat_('VALIDATION', 'Isi jam mulai dan jam selesai.', f);
      var rek = rekamanSatuHari_(k, tgl); wajib_(rek.masuk, 'Belum ada absen masuk pada ' + tglIndo_(tgl) + '. Koreksi absennya dulu.');
      var tm = num_(rek.masuk.ts), a = tsIstirahat_(k, tgl, p.jam_mulai, tm), b = tsIstirahat_(k, tgl, p.jam_selesai, tm), akhir = rek.pulang ? num_(rek.pulang.ts) : now; if (b < a) b += 864e5;
      wajib_(a < akhir, 'Jam mulai harus sesudah absen masuk dan sebelum ' + (rek.pulang ? 'absen pulang.' : 'sekarang.'), { jam_mulai: 'Di luar jam hadirnya.' }); wajib_(b > a, 'Jam selesai harus setelah jam mulai.', { jam_selesai: 'Harus setelah jam mulai.' });
      wajib_(b <= akhir + 59999, rek.pulang ? 'Jam selesai tidak boleh melewati absen pulang (' + String(rek.pulang.waktu_server).slice(11, 16) + ').' : 'Jam selesai belum terjadi.', { jam_selesai: 'Terlalu akhir.' });
      var rows = istirahatHari_(k, tgl), lain = rows.filter(function (r) { return !lama || r.id !== lama.id; }); wajib_(lama || rows.length < ISTIRAHAT_MAKS, 'Istirahat paling banyak ' + ISTIRAHAT_MAKS + ' kali sehari.');
      wajib_(!lain.some(function (r) { return a < (num_(r.ts_selesai) || num_(r.ts_mulai) + 60000) && b > num_(r.ts_mulai); }), 'Jamnya bertumpuk dengan catatan istirahat lain pada hari itu.', { jam_mulai: 'Bertumpuk.' });
      var penuh = function (t) { return fmt_(new Date(t), tz, 'yyyy-MM-dd HH:mm:ss'); }, data = { waktu_mulai: penuh(a), ts_mulai: a, waktu_selesai: penuh(b), ts_selesai: b, koreksi_oleh: ctx.me.id, catatan: 'Koreksi: ' + alasan }, r;
      if (lama) { var dulu = isi(lama); DB.update(tab, lama.id, data); audit_(ctx, 'istirahat.koreksi', tab, lama.id, Object.assign({ nama: k.nama, tanggal: tgl }, dulu), Object.assign(isi(data), { alasan: alasan })); }
      else {
        var j = jadwalPada_(k, tgl, setLibur_()); r = DB.insert(tab, [Object.assign({ id_karyawan: k.id, tanggal: tgl, jatah: rows.length ? rows[0].jatah : jatahIstirahat_(j) || settingAngka_('ISTIRAHAT_MENIT'), toleransi: rows.length ? rows[0].toleransi : settingAngka_('ISTIRAHAT_TOLERANSI'), jarak_selesai: '', luring: '', diterima: '', client_id: '', client_selesai: '', alasan: '', diingatkan: '' }, data)])[0];
        audit_(ctx, 'istirahat.koreksi', tab, r.id, null, Object.assign({ nama: k.nama, tanggal: tgl }, isi(data), { alasan: alasan }));
      }
      return { pesan: 'Catatan istirahat ' + k.nama + ' tanggal ' + tglIndo_(tgl) + ' disimpan.' };
    } }
  };
}

/* ---------- Laporan ---------- */
var KET_ISTIRAHAT = { jalan: 'Sedang istirahat', lewat: 'Lewat batas', lupa: 'Tidak diakhiri', selesai: '', tanpa: 'Tidak tercatat istirahat' };
function laporanIstirahat_(out, p, r, daftar, hari, kx, ids, now) {
  wajibModul_('ISTIRAHAT'); var peta = istirahatRentang_(r.dari, r.sampai, function (x) { return ids[x.id_karyawan]; }), hit = { orangHari: 0, lewat: 0, menit: 0, lupa: 0, tanpa: 0, ada: 0, total: 0 };
  out.kolom = [['tanggal', 'Tanggal', 'tgl'], ['nik', 'NIK'], ['nama', 'Nama'], ['departemen', 'Departemen'], ['jadwal', 'Jadwal'], ['jam', 'Jam Istirahat'], ['menit', 'Istirahat (mnt)', 'angka'], ['jatah', 'Jatah (mnt)', 'angka'], ['lewat', 'Lewat (mnt)', 'angka'], ['ket', 'Keterangan'], ['alasan', 'Alasan']]; out.baris = [];
  hari.forEach(function (t) { daftar.forEach(function (k) {
    var s = statusHari_(k, t, kx, now), rows = peta[k.id + '|' + t] || []; if (!s.masuk) return; var o = ringkasIstirahat_(rows, s, now); if (!o.jatah) return;
    var kode = kodeIstirahat_(o, s, now); hit.orangHari++; if (o.lewat) { hit.lewat++; hit.menit += o.lewat; } if (o.lupa) hit.lupa++; if (kode === 'tanpa') hit.tanpa++; if (o.daftar.length) { hit.ada++; hit.total += o.menit; }
    if (!kode || (p.status === 'lewat' && !o.lewat) || (p.status === 'lupa' && !o.lupa) || (p.status === 'tanpa' && kode !== 'tanpa')) return;
    out.baris.push({ tanggal: t, nik: k.nik, nama: k.nama, departemen: namaRef_('Departemen', k.id_departemen), jadwal: s.jadwal.ada ? s.jadwal.jam_masuk + '–' + s.jadwal.jam_pulang : 'Fleksibel', jam: teksIstirahat_(o), menit: o.daftar.length ? o.menit : '', jatah: o.jatah, lewat: o.lewat || '',
      ket: [KET_ISTIRAHAT[kode], o.lewat && kode !== 'lewat' ? 'Lewat batas' : '', o.daftar.some(function (x) { return x.koreksi; }) ? 'Hasil koreksi' : '', o.daftar.some(function (x) { return x.luring; }) ? 'Tanpa sinyal' : ''].filter(String).join(', '), alasan: o.daftar.map(function (x) { return x.alasan; }).filter(String).join('; ') });
  }); });
  out.catatan = 'Lewat batas = total istirahat sehari melebihi jatah ditambah toleransi. Tidak diakhiri = tombol selesai tidak ditekan, jadi lamanya tidak dihitung. Tidak tercatat istirahat = bekerja lebih dari 5 jam tanpa catatan istirahat. Dasar: UU 27/2026 Pasal 118 ayat (2), istirahat paling sedikit 30 menit setelah bekerja 4 jam terus-menerus.';
  out.ringkas = { 'Lewat batas': hit.lewat, 'Total menit lewat': hit.menit, 'Tidak diakhiri': hit.lupa, 'Tidak tercatat': hit.tanpa, 'Rata-rata (menit)': hit.ada ? Math.round(hit.total / hit.ada) : 0 };
  return out;
}

/* ---------- Data contoh ---------- */
/** Istirahat untuk absen contoh yang sudah ada. Acaknya sendiri, jadi data contoh lain tidak berubah. Beberapa orang yang masih bekerja dibuat sedang istirahat supaya ada yang bisa dilihat kapan pun dibuka. */
function contohIstirahat_(now) {
  var idc = {}, acak = prngContoh_(20270102), antara = function (a, b) { return a + Math.floor(acak() * (b - a + 1)); }, hari = tanggal_(), libur = setLibur_(), baru = {}, n = 0, lewat = 0, ALASAN = ['Antre di kantin.', 'Salat Jumat di masjid seberang.', 'Ada paket yang harus diambil di lobi.', 'Hujan deras, menunggu reda.'];
  DB.all('Karyawan').forEach(function (k) { if (penandaContoh_(k)) idc[k.id] = k; });
  var dari = tambahHari_(hari, -62), rek = rekamanHari_(absensiRentang_(dari, hari, function (r) { return idc[r.id_karyawan]; })), jam = function (t) { return fmt_(new Date(t), ZONA_DEFAULT, 'yyyy-MM-dd HH:mm:ss'); }, sudah = istirahatRentang_(dari, hari), jalan = 0;
  Object.keys(rek).sort().forEach(function (key) {
    var x = key.split('|'), k = idc[x[0]], tgl = x[1], r = rek[key]; if (!r.masuk || sudah[key]) return;
    var j = jadwalPada_(k, tgl, libur), jatah = jatahIstirahat_(j), d = acak(), e = acak(), g = antara(0, 18), h = antara(Math.round(jatah * 0.68), jatah), q = antara(8, 35), siang = epochDari_(tgl, hariIso_(tgl) === 5 ? '11:45' : '12:00', ZONA_DEFAULT); if (!jatah || !j.ada) return;
    var a = j.tMasuk < siang - 2 * 3600e3 && j.tPulang > siang + 3600e3 ? siang + g * 60000 : j.tMasuk + 4 * 3600e3 + g * 60000, lama = d < 0.05 ? jatah + q : h, b = a + lama * 60000 + antara(0, 59) * 1000, lupa = d > 0.985;
    a += antara(0, 59) * 1000; if (d > 0.955 && !lupa) return;                                        // sebagian kecil tidak tercatat
    var kerja = tgl >= tambahHari_(hari, -1) && !r.pulang && now < j.tPulang && now - num_(r.masuk.ts) > 2 * 3600e3;
    if (kerja && jalan < 3 && (b < now - 1800e3 || a > now)) { jalan++; a = now - (jalan === 2 ? jatah + 12 : antara(6, Math.max(7, jatah - 15))) * 60000; b = now + 1; }        // satu dari tiga sudah lewat batas
    if (a >= now || a <= num_(r.masuk.ts) || (r.pulang && b >= num_(r.pulang.ts))) return;
    var tutup = b <= now && !lupa, t = tabIstirahat_(tgl); if (tutup && lama > jatah + 5) lewat++; n++;
    (baru[t] = baru[t] || []).push({ id: uuid_(), id_karyawan: k.id, tanggal: tgl, waktu_mulai: jam(a), ts_mulai: a, waktu_selesai: tutup ? jam(b) : '', ts_selesai: tutup ? b : '', jatah: jatah, toleransi: settingAngka_('ISTIRAHAT_TOLERANSI'), jarak_selesai: '', luring: '', diterima: '', client_id: 'contoh-' + k.id.slice(0, 8) + '-' + tgl + '-ist', client_selesai: '', alasan: tutup && lama > jatah + 5 && e < 0.5 ? ALASAN[hariIso_(tgl) === 5 ? 1 : e < 0.2 ? 0 : e < 0.35 ? 2 : 3] : '', diingatkan: '1', koreksi_oleh: '', catatan: '' });
  });
  Object.keys(baru).forEach(function (t) { DB.insert(t, baru[t]); });
  return n + ' catatan istirahat (' + lewat + ' lewat batas)';
}
/** Jalankan manual dari editor bila data contoh dibuat sebelum server 1.15.0. Aman dijalankan berulang: hari yang sudah punya catatan dilewati. */
function isiContohIstirahat() { var h = kunci_(function () { return contohIstirahat_(Date.now()); }); Logger.log('✅ Ditambahkan: ' + h); return h; }

/* ===== backend/22_Lapor.gs ===== */
/**
 * ============================================================
 *  LAPOR PAJAK & BPJS (mulai server 1.16.0)
 *  Menyiapkan bahan lapor bulanan dari slip gaji yang sudah terbit: bukti potong PPh 21, upah dan iuran BPJS Ketenagakerjaan, iuran BPJS Kesehatan.
 *  - Aplikasi ini TIDAK melapor sendiri. Bukti potong yang sah tetap dibuat di Coretax DJP, upah dilaporkan di SIPP, dan iuran kesehatan di e-Dabu.
 *  - Semua angka diambil dari slip berstatus terbit. Slip yang masih draf tidak pernah ikut, jumlahnya disebut supaya tidak terlewat.
 *  - Bukti potong: bulan biasa BPMP; Desember atau bulan terakhir bekerja BPA1 (hitungan setahun); pekerja harian BP21, karena bukan pegawai tetap.
 *  - Data_Lapor menyimpan NIK KTP, tanggal lahir, dan nomor BPJS. Hanya HRD, Owner, dan Super Admin yang melihatnya; karyawan hanya melihat miliknya,
 *    dan hanya bisa mengisi yang masih kosong. Nomor lengkap tidak pernah masuk ke cache dan audit log.
 *  - Lapor_Bulanan mencatat yang sudah dilaporkan beserta angkanya saat itu. Bila slipnya berubah sesudahnya, halaman menandainya "perlu pembetulan".
 * ============================================================
 */
var LAPOR_JENIS = { pph21: 'PPh 21', bpjs_tk: 'BPJS Ketenagakerjaan', bpjs_kes: 'BPJS Kesehatan' };
var DATA_LAPOR = { no_ktp: 'NIK KTP', tanggal_lahir: 'tanggal lahir', no_bpjs_tk: 'nomor BPJS Ketenagakerjaan', no_bpjs_kes: 'nomor BPJS Kesehatan' };
var NOMOR_LAPOR = { NPWP_PERUSAHAAN: 'NPWP', NITKU_PERUSAHAAN: 'NITKU', NPP_BPJS_TK: 'NPP', KODE_BU_BPJS_KES: 'kode badan usaha' };

/* ---------- Nomor ---------- */
function nomorBersih_(v) { return String(v === undefined || v === null ? '' : v).replace(/[\s.\-\/]/g, '').toUpperCase().slice(0, 40); }
function samarNomor_(v) { v = String(v || ''); return v ? '…' + v.slice(-4) : ''; }
/** tanggal lahir dan jenis kelamin yang tersimpan di NIK KTP (angka ke-7 sampai 12; tanggal lahir perempuan ditambah 40). null bila polanya tidak dikenal */
function isiNik_(nik, hari) {
  var m = /^\d{6}(\d{2})(\d{2})(\d{2})\d{4}$/.exec(String(nik || '')); if (!m) return null; var t = +m[1], p = t > 40, th = 2000 + +m[3]; if (th > +hari.slice(0, 4) - 14) th -= 100;
  var lahir = th + '-' + m[2] + '-' + ('0' + (p ? t - 40 : t)).slice(-2); return tglValid_(lahir) ? { lahir: lahir, jk: p ? 'P' : 'L' } : null;
}
/** nomor perusahaan di Pengaturan. Mengembalikan nilai yang sudah dirapikan, atau null dan pesannya di f */
function bersihNomorLapor_(kunci, v, f, lain) {
  v = nomorBersih_(v); if (!v) return ''; var salah = function (t) { f[kunci] = t; return null; };
  if (kunci === 'NPWP_PERUSAHAAN') { if (/^\d{15}$/.test(v)) v = '0' + v; return /^\d{16}$/.test(v) ? v : salah('NPWP perusahaan 16 angka. NPWP lama 15 angka juga boleh.'); }      // NPWP badan 15 angka ditambah 0 di depan
  if (kunci === 'NITKU_PERUSAHAAN') { if (!/^\d{22}$/.test(v)) return salah('NITKU 22 angka: NPWP 16 angka ditambah 6 angka nomor tempat usaha.'); return !lain || v.indexOf(lain) === 0 ? v : salah('16 angka pertama NITKU harus sama dengan NPWP perusahaan.'); }
  return /^[0-9A-Z]{4,20}$/.test(v) ? v : salah('Isi huruf dan angka saja, 4 sampai 20 karakter.');
}
function dataLapor_(id) { return DB.get('Data_Lapor', id) || {}; }
/** ikut BPJS menurut data gaji. Tanpa data gaji dianggap ikut */
function ikutBpjs_(k) { var kg = komponenGaji_(k); return !kg || kg.bpjs; }
function kurangLapor_(k, d) { return Object.keys(DATA_LAPOR).filter(function (c) { return !d[c] && (c.indexOf('no_bpjs') < 0 || ikutBpjs_(k)); }); }
/** periksa isian satu orang. untuk = 'karyawan' menyembunyikan nama pemilik nomor yang sama. → {isi, kabar} */
function bersihDataLapor_(k, p, lama, f, untuk) {
  var isi = {}, kabar = [], hari = tanggal_(zonaKaryawan_(k)), POLA = { no_ktp: [/^\d{16}$/, 'NIK KTP 16 angka.'], no_bpjs_tk: [/^[0-9A-Z]{11}$/, 'Nomor peserta (KPJ) 11 karakter.'], no_bpjs_kes: [/^\d{13}$/, 'Nomor kartu 13 angka.'] };
  Object.keys(POLA).forEach(function (c) {
    if (p[c] === undefined) return; var v = nomorBersih_(p[c]); if (/^\d(,\d+)?E\+\d+$/i.test(String(p[c]).trim().replace('.', ','))) { f[c] = 'Angkanya diubah Excel menjadi ' + teks_(p[c], 20) + '. Pakai templat dari aplikasi, kolomnya sudah berupa teks.'; return; }
    if (v && (!POLA[c][0].test(v) || /^(.)\1+$/.test(v))) { f[c] = POLA[c][1]; return; }
    var sama = v && DB.find('Data_Lapor', function (x) { return x.id !== k.id && x[c] === v; }), milik = sama && DB.get('Karyawan', sama.id_karyawan);
    if (milik && !milik.deleted_at) { f[c] = untuk === 'karyawan' ? 'Nomor ini sudah dipakai karyawan lain. Periksa lagi, atau hubungi HRD.' : 'Sudah dipakai ' + milik.nama + '.'; return; } isi[c] = v;
  });
  if (p.tanggal_lahir !== undefined) { var t = String(p.tanggal_lahir || '').trim(), m = /^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})$/.exec(t); if (m) t = m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2); t = t.slice(0, 10); if (t && (!tglValid_(t) || t > tambahBulan_(hari, -14 * 12) || t < tambahBulan_(hari, -90 * 12))) f.tanggal_lahir = 'Tanggal lahir tidak valid. Umur 14 sampai 90 tahun.'; else isi.tanggal_lahir = t; }
  var nik = isi.no_ktp === undefined ? lama.no_ktp : isi.no_ktp, lahir = isi.tanggal_lahir === undefined ? lama.tanggal_lahir : isi.tanggal_lahir, baca = nik ? isiNik_(nik, hari) : null;
  if (baca && !lahir && isi.no_ktp && !f.tanggal_lahir) { isi.tanggal_lahir = baca.lahir; kabar.push('Tanggal lahir diisi dari NIK: ' + tglIndo_(baca.lahir) + '.'); } else if (baca && lahir && !f.tanggal_lahir && baca.lahir !== lahir) kabar.push('Tanggal lahir tidak cocok dengan NIK KTP (menurut NIK: ' + tglIndo_(baca.lahir) + '). Periksa lagi.');
  if (nik && !baca && isi.no_ktp) kabar.push('Angka ke-7 sampai 12 di NIK bukan tanggal lahir yang wajar. Periksa lagi.'); if (baca && k.jenis_kelamin && baca.jk !== k.jenis_kelamin) kabar.push('Jenis kelamin menurut NIK berbeda dengan data karyawan. Periksa lagi.');
  return { isi: isi, kabar: kabar };
}
function simpanDataLapor_(ctx, k, isi, oleh) {
  var lama = dataLapor_(k.id), dulu = {}, kini = {}; Object.keys(isi).forEach(function (c) { if (String(lama[c] || '') === String(isi[c] || '')) { delete isi[c]; return; } var s = c === 'tanggal_lahir' ? function (v) { return v || ''; } : samarNomor_; dulu[c] = s(lama[c]); kini[c] = s(isi[c]); });
  if (!Object.keys(isi).length) return false; isi.diisi = oleh;
  if (lama.id) DB.update('Data_Lapor', k.id, isi); else DB.insert('Data_Lapor', [Object.assign({ id: k.id, id_karyawan: k.id }, isi)]);
  audit_(ctx, 'lapor.data', 'Data_Lapor', k.id, Object.assign({ karyawan: k.nama }, dulu), kini); return true;
}

/* ---------- Bahan satu bulan ---------- */
function tenggatLapor_(p) { var b = geserPeriode_(p, 1); return { bpjs_kes: b + '-10', bpjs_tk: b + '-15', setor: b + '-15', pph21: b + '-20' }; }
/** upah yang dipakai menghitung iuran, diambil dari keterangan di slip ("4% × Rp5.000.000"): tetap benar walau persen atau batas upahnya diubah kemudian */
function dasarIuran_(x, bawaan) { var m = /Rp([\d.]+)/.exec((x || {}).t || ''); return m ? +m[1].replace(/\./g, '') : bawaan; }
function dokPajak_(r) { return r.jenis === 'harian' ? 'bp21' : r.pajak.cara === 'setahun' || r.pajak.kurang || (r.pajak.cara === 'manual' && r.terakhir) ? 'bpa1' : 'bpmp'; }
function rekapLapor_(me, per) {
  var o = { pajak: [], tk: [], kes: [], masuk: [], keluar: [], orang: 0, terbit: 0, draf: 0, diajukan: 0, belum: 0, tanpaGaji: [], tanpaPajak: 0 };
  orangGaji_(me, per).forEach(function (k) {
    var s = DB.get('Slip_Gaji', k.id + '_' + per.id); if (!s && !komponenGaji_(k, per.id)) { if (k.role !== 'OWNER') o.tanpaGaji.push(k.nama); return; } o.orang++;            // Owner biasanya memang tidak digaji lewat aplikasi
    var d = dataLapor_(k.id), masuk = String(k.tanggal_masuk || '').slice(0, 10), keluar = String(k.tanggal_keluar || '').slice(0, 10), dasar = { id: k.id, nik: k.nik, nama: k.nama, departemen: namaRef_('Departemen', k.id_departemen) };
    if (ikutBpjs_(k)) { if (masuk >= per.dari && masuk <= per.sampai) o.masuk.push(Object.assign({ tanggal: masuk, kurang: kurangLapor_(k, d) }, dasar)); if (tglValid_(keluar) && keluar >= per.dari && keluar <= per.sampai) o.keluar.push(Object.assign({ tanggal: keluar, kurang: kurangLapor_(k, d) }, dasar)); }
    if (!s || s.status !== 'terbit') { o[s && s.status === 'diajukan' ? 'diajukan' : s ? 'draf' : 'belum']++; return; } o.terbit++;
    var r = parseJson_(s.rincian, {}), cari = function (a, kode) { return (a || []).filter(function (x) { return x.k === kode; })[0]; }, j = function (a, kode) { var x = cari(a, kode); return x ? num_(x.j) : 0; }, tk = ['bpjs_jht', 'bpjs_jp', 'bpjs_jkk', 'bpjs_jkm'];
    r.terakhir = !!r.keluar || per.id.slice(5) === '12';
    if (!r.pajak) o.tanpaPajak++; else { var t = [], p = r.pajak; if (p.cara === 'manual') t.push('manual'); if (p.kurang) t.push('kurang'); if (p.kosong) t.push('ptkp'); if (!d.no_ktp) t.push('no_ktp'); o.pajak.push(Object.assign({ dok: dokPajak_(r), st: p.st, bruto: num_(p.bruto), iuran: num_(p.iuran), tarif: p.tarif === undefined ? null : num_(p.tarif), pph: num_(p.pph), tanda: t }, dasar)); }
    if (tk.some(function (c) { return cari(r.perusahaan, c) || cari(r.potong, c); })) { var b = Object.assign({ upah: Math.round(num_(r.dasar)), upah_jp: cari(r.perusahaan, 'bpjs_jp') ? dasarIuran_(cari(r.perusahaan, 'bpjs_jp'), num_(r.dasar)) : 0, jkk: j(r.perusahaan, 'bpjs_jkk'), jkm: j(r.perusahaan, 'bpjs_jkm'), jht_p: j(r.perusahaan, 'bpjs_jht'), jht_k: j(r.potong, 'bpjs_jht'), jp_p: j(r.perusahaan, 'bpjs_jp'), jp_k: j(r.potong, 'bpjs_jp'), tanda: ['no_ktp', 'tanggal_lahir', 'no_bpjs_tk'].filter(function (c) { return !d[c]; }) }, dasar); b.total = b.jkk + b.jkm + b.jht_p + b.jht_k + b.jp_p + b.jp_k; o.tk.push(b); }
    var kp = cari(r.perusahaan, 'bpjs_kes'), kk = cari(r.potong, 'bpjs_kes'); if (kp || kk) o.kes.push(Object.assign({ upah: dasarIuran_(kp || kk, num_(r.dasar)), perusahaan: kp ? num_(kp.j) : 0, karyawan: kk ? num_(kk.j) : 0, total: (kp ? num_(kp.j) : 0) + (kk ? num_(kk.j) : 0), tanda: ['no_ktp', 'no_bpjs_kes'].filter(function (c) { return !d[c]; }) }, dasar));
  });
  ['pajak', 'tk', 'kes', 'masuk', 'keluar'].forEach(function (x) { o[x].sort(function (a, b) { return a.nama < b.nama ? -1 : 1; }); }); return o;
}
/** angka yang dikunci saat ditandai sudah lapor: o = orang, n = yang disetor, b = dasarnya */
function angkaLapor_(o) {
  var j = function (a, c) { return a.reduce(function (n, x) { return n + num_(x[c]); }, 0); };
  return { pph21: { o: o.pajak.length, n: j(o.pajak, 'pph'), b: j(o.pajak, 'bruto') }, bpjs_tk: { o: o.tk.length, n: j(o.tk, 'total'), b: j(o.tk, 'upah') }, bpjs_kes: { o: o.kes.length, n: j(o.kes, 'total'), b: j(o.kes, 'upah') } };
}
/** laporan dibuat untuk seluruh perusahaan: HRD yang hanya memegang beberapa cabang tidak menandainya */
function penuhLapor_(me) { return me.role !== 'HRD' || !(me.cakupan_cabang || []).length; }
function statusLapor_(per, kini) {
  var o = {}; Object.keys(LAPOR_JENIS).forEach(function (j) { var r = DB.get('Lapor_Bulanan', j + '_' + per); if (!r || r.deleted_at) return; var a = parseJson_(r.angka, {}), ubah = kini && ['o', 'n', 'b'].some(function (c) { return num_(a[c]) !== num_(kini[j][c]); });
    o[j] = { tanggal: r.tanggal, nomor: r.nomor || '', catatan: r.catatan || '', oleh: namaRef_('Karyawan', r.dicatat_oleh), pada: r.updated_at, dulu: ubah ? { o: num_(a.o), n: num_(a.n) } : null }; }); return o;
}

/* ---------- Setahun (isi bukti potong BPA1) ---------- */
/** susunan penghasilan dan pajak satu orang dalam satu tahun dari slip yang terbit. null bila tidak ada */
function tahunPajak_(k, th, slip) {
  var kg = komponenGaji_(k), a = kg && kg.pajak_awal && String(kg.pajak_awal.th) === String(th) ? kg.pajak_awal : null, ada = {}, s = (slip || []).filter(function (x) { return x.periode.slice(0, 4) === String(th) && x.r.pajak && !(a && +x.periode.slice(5) <= num_(a.s)); }).sort(function (x, y) { return x.periode < y.periode ? -1 : 1; });
  if (!s.length) return null; var akhir = s[s.length - 1], p = akhir.r.pajak, t = p.cara === 'setahun' ? p.tahun : null, o = { id: k.id, nik: k.nik, nama: k.nama, jabatan: k.jabatan || '', st: p.st, th: +th, sampai: akhir.periode, lain: 0, premi: 0, bonus: 0, bruto: a ? num_(a.b) : 0, iuran: a ? num_(a.i) : 0, dipotong: a ? num_(a.p) : 0, awal: a ? { s: num_(a.s), b: num_(a.b), i: num_(a.i), p: num_(a.p) } : null, tanda: [] };
  s.forEach(function (x) {
    var j = function (b, kode) { return (x.r[b] || []).reduce(function (n, y) { return n + (kode.indexOf(y.k) > -1 ? num_(y.j) : 0); }, 0); }; ada[+x.periode.slice(5)] = 1;
    o.lain += j('masuk', ['tetap', 'harian', 'lembur']); o.bonus += j('masuk', ['thr', 'kompensasi', 'manual']); o.premi += j('perusahaan', ['bpjs_kes', 'bpjs_jkk', 'bpjs_jkm']); o.bruto += num_(x.r.pajak.bruto); o.iuran += num_(x.r.pajak.iuran); o.dipotong += num_(x.r.pajak.pph);
  });
  o.gaji = o.bruto - o.lain - o.bonus - o.premi; if (o.gaji < 0) { o.lain += o.gaji; o.gaji = 0; }                // potongan tidak masuk kerja mengurangi gaji; selisihnya tidak pernah hilang, jadi jumlahnya selalu sama dengan bruto
  var masuk = String(k.tanggal_masuk || '').slice(0, 10), pm = tglValid_(masuk) ? periodeMemuat_(masuk) : ''; o.hingga = +akhir.periode.slice(5); o.mulai = t ? o.hingga - num_(t.bulan) + 1 : a ? pm.slice(0, 4) === String(th) ? +pm.slice(5) : 1 : Math.min.apply(null, Object.keys(ada).map(Number));
  o.status = akhir.r.jenis === 'harian' ? 'bp21' : t ? 'siap' : p.cara === 'manual' && (akhir.r.keluar || o.hingga === 12) ? 'manual' : p.kurang ? 'kurang' : 'jalan'; if (p.kosong) o.tanda.push('ptkp'); if (p.kurang) o.kurang = p.kurang;
  if (t) { ['bulan', 'jabatan', 'neto', 'ptkp', 'pkp', 'terutang'].forEach(function (c) { o[c === 'jabatan' ? 'biaya' : c] = num_(t[c]); }); o.akhir = num_(p.pph); if (num_(t.bruto) !== o.bruto || num_(t.iuran) !== o.iuran || o.dipotong !== o.terutang) o.tanda.push('beda'); }      // slip lama ditarik dan diterbitkan lagi setelah slip terakhir: hitungan setahunnya sudah tidak cocok
  return o;
}
function slipTahun_(th, saring) { var m = {}; DB.all('Slip_Gaji').forEach(function (s) { if (s.status === 'terbit' && (!th || String(s.periode).slice(0, 4) === String(th)) && (!saring || saring(s.id_karyawan))) (m[s.id_karyawan] = m[s.id_karyawan] || []).push({ periode: s.periode, r: parseJson_(s.rincian, {}) }); }); return m; }

/* ---------- Pengingat ---------- */
/** dijalankan pemicu harian: tiga hari sebelum tenggat, ke HRD yang memegang semua cabang */
function ingatkanLapor_() {
  if (!modulAktif_('GAJI')) return 0; var hari = tanggal_(), p = geserPeriode_(hari.slice(0, 7), -1), t = tenggatLapor_(p), nanti = tambahHari_(hari, 3), kena = [['bpjs_kes', t.bpjs_kes, 'Iuran BPJS Kesehatan', 'disetor'], ['bpjs_tk', t.bpjs_tk, 'Iuran BPJS Ketenagakerjaan', 'disetor'], ['pph21', t.setor, 'PPh 21', 'disetor'], ['pph21', t.pph21, 'SPT Masa PPh 21', 'dilaporkan']].filter(function (x) { return x[1] === nanti; }); if (!kena.length) return 0;
  var per = periodeGaji_(p), o = rekapLapor_({ role: 'SUPERADMIN' }, per), angka = angkaLapor_(o), sudah = statusLapor_(p); kena = kena.filter(function (x) { return !sudah[x[0]] && angka[x[0]].o; }); if (!kena.length) return 0;
  var hrd = DB.all('Karyawan').filter(function (k) { return k.status === 'aktif' && k.role === 'HRD' && !String(k.cakupan_cabang || '').split(',').filter(String).length; }); if (!hrd.length) hrd = DB.all('Karyawan').filter(function (k) { return k.status === 'aktif' && k.role === 'SUPERADMIN'; }); hrd = hrd.filter(function (k) { return !lewatiNotif_(k); });
  var isi = kena.map(function (x) { return x[2] + ' dari gaji ' + namaPeriode_(p) + ' ' + x[3] + ' paling lambat ' + tglIndo_(x[1]) + ' (' + rp_(angka[x[0]].n) + ', ' + angka[x[0]].o + ' orang).'; }).join('\n'), sisa = o.orang - o.terbit; if (sisa) isi += '\n' + sisa + ' slip gaji bulan itu belum terbit, jadi belum ikut dihitung.';
  return kirimNotif_('TENGGAT_LAPOR', hrd.map(function (k) { return { penerima: penerimaDari_(k), vars: { judul: kena.length > 1 ? 'Setoran pajak dan BPJS paling lambat ' + tglIndo_(nanti) : kena[0][2] + ' paling lambat ' + tglIndo_(nanti), isi: isi, singkat: kena.map(function (x) { return x[2] + ' ' + rp_(angka[x[0]].n); }).join(', ') + '. Ketuk untuk menyiapkan datanya.', link: tautan_('lapor?periode=' + p) }, refId: p }; }));
}

function aksiLapor_() {
  var siap = function (p) { wajibModul_('GAJI'); return periodeGaji_(p.periode); }, baruDiisi = function (h) { return h.kabar.length ? ' ' + h.kabar.join(' ') : ''; };
  var nomor = function () { var o = {}; Object.keys(NOMOR_LAPOR).forEach(function (c) { o[c] = setting_(c); }); return o; };
  return {
    'lapor.data': { roles: ROLE_GAJI, fn: function (ctx, p) {
      var per = siap(p), o = rekapLapor_(ctx.me, per), penuh = penuhLapor_(ctx.me), angka = angkaLapor_(o), kosong = nomor(), lingkup = cakupan_(ctx.me), ada = {}; o.pajak.concat(o.tk, o.kes).forEach(function (x) { ada[x.id] = 1; });
      var orang = DB.all('Karyawan').filter(function (k) { return lingkup(k) && k.role !== 'SUPERADMIN' && (k.status === 'aktif' || ada[k.id]); }).map(function (k) { var d = dataLapor_(k.id); return { id: k.id, nik: k.nik, nama: k.nama, departemen: namaRef_('Departemen', k.id_departemen), bpjs: ikutBpjs_(k), aktif: k.status === 'aktif', kurang: kurangLapor_(k, d), diisi: d.diisi || '', pada: d.updated_at || '' }; }).sort(function (a, b) { return a.nama < b.nama ? -1 : 1; });
      return Object.assign(o, { periode: per.id, nama: namaPeriode_(per.id), dari: per.dari, sampai: per.sampai, selesai: per.sampai < tanggal_(), angka: angka, tenggat: tenggatLapor_(per.id), penuh: penuh, lapor: penuh ? statusLapor_(per.id, angka) : null, pajakAktif: settingYa_('PPH21_AKTIF'), data: orang, nomorKurang: Object.keys(kosong).filter(function (c) { return !kosong[c] && c !== 'NITKU_PERUSAHAAN'; }), bisaIngat: kanalAda_('DATA_LAPOR_KURANG') });
    } },
    'lapor.tahun': { roles: ROLE_GAJI, fn: function (ctx, p) {
      wajibModul_('GAJI'); var th = String(p.tahun || ''), lingkup = cakupan_(ctx.me); wajib_(/^20\d{2}$/.test(th), 'Tahun tidak valid.'); var slip = slipTahun_(th, function (id) { return lingkup(DB.get('Karyawan', id)); });
      return { tahun: +th, kini: +tanggal_().slice(0, 4), daftar: Object.keys(slip).map(function (id) { var k = DB.get('Karyawan', id), o = tahunPajak_(k, th, slip[id]); if (o) { o.departemen = namaRef_('Departemen', k.id_departemen); o.keluar = String(k.tanggal_keluar || '').slice(0, 10); if (!dataLapor_(id).no_ktp) o.tanda.push('no_ktp'); } return o; }).filter(Boolean).sort(function (a, b) { return a.nama < b.nama ? -1 : 1; }) };
    } },
    /* nomor lengkap hanya keluar lewat sini, dan pengunduhannya tercatat */
    'lapor.unduh': { roles: ROLE_GAJI, fn: function (ctx, p) {
      wajibModul_('GAJI'); var jenis = String(p.jenis || ''), baris, lingkup = cakupan_(ctx.me), nama; wajib_(['pph21', 'bpjs_tk', 'bpjs_kes', 'tahun', 'data'].indexOf(jenis) > -1, 'Jenis unduhan tidak dikenal.');
      if (jenis === 'tahun') { var th = String(p.tahun || ''); wajib_(/^20\d{2}$/.test(th), 'Tahun tidak valid.'); var slip = slipTahun_(th, function (id) { return lingkup(DB.get('Karyawan', id)); }); baris = Object.keys(slip).map(function (id) { return tahunPajak_(DB.get('Karyawan', id), th, slip[id]); }).filter(Boolean); nama = th; }
      else if (jenis === 'data') { baris = DB.all('Karyawan').filter(function (k) { return lingkup(k) && k.status === 'aktif' && k.role !== 'SUPERADMIN'; }).map(function (k) { return { id: k.id, nik: k.nik, nama: k.nama }; }); nama = tanggal_(); }
      else { var per = siap(p), o = rekapLapor_(ctx.me, per); baris = o[{ pph21: 'pajak', bpjs_tk: 'tk', bpjs_kes: 'kes' }[jenis]]; nama = per.id; }
      baris.forEach(function (x) { var d = dataLapor_(x.id), k = DB.get('Karyawan', x.id); Object.keys(DATA_LAPOR).forEach(function (c) { x[c] = d[c] || ''; }); x.jk = k.jenis_kelamin || ''; x.jabatan = k.jabatan || ''; x.masuk = String(k.tanggal_masuk || '').slice(0, 10); x.keluar = String(k.tanggal_keluar || '').slice(0, 10); }); baris.sort(function (a, b) { return a.nama < b.nama ? -1 : 1; });
      audit_(ctx, 'lapor.unduh', 'Data_Lapor', '', null, { jenis: LAPOR_JENIS[jenis] || (jenis === 'tahun' ? 'PPh 21 setahun' : 'Data karyawan'), periode: nama, karyawan: baris.length }); return { jenis: jenis, periode: nama, perusahaan: setting_('NAMA_PERUSAHAAN'), nomor: nomor(), baris: baris };
    } },
    'lapor.orang': { roles: ROLE_GAJI, fn: function (ctx, p) { wajibModul_('GAJI'); var k = karyawanGaji_(ctx.me, p.id), d = dataLapor_(k.id), o = { id: k.id, nama: k.nama, nik: k.nik, jabatan: k.jabatan || '', departemen: namaRef_('Departemen', k.id_departemen), bpjs: ikutBpjs_(k), diisi: d.diisi || '', pada: d.updated_at || '' }; Object.keys(DATA_LAPOR).forEach(function (c) { o[c] = d[c] || ''; }); return o; } },
    'lapor.simpan': { tulis: true, roles: ROLE_GAJI, fn: function (ctx, p) {
      wajibModul_('GAJI'); var k = karyawanGaji_(ctx.me, p.id), f = {}, h = bersihDataLapor_(k, p, dataLapor_(k.id), f); if (Object.keys(f).length) throw galat_('VALIDATION', 'Periksa isian yang ditandai.', f);
      var ubah = simpanDataLapor_(ctx, k, h.isi, 'hrd'); return { pesan: (ubah ? 'Data ' + k.nama + ' tersimpan.' : 'Tidak ada yang berubah.') + baruDiisi(h), periksa: h.kabar.some(function (x) { return /Periksa/.test(x); }) };
    } },
    'lapor.impor': { tulis: true, roles: ROLE_GAJI, fn: function (ctx, p) {
      wajibModul_('GAJI'); var peta = {}, lingkup = cakupan_(ctx.me), h = { tersimpan: 0, sama: 0, galat: [], periksa: [] }; DB.all('Karyawan').forEach(function (k) { peta[String(k.nik).toLowerCase()] = k; });
      (Array.isArray(p.rows) ? p.rows.slice(0, 1000) : []).forEach(function (r, i) {
        var k = peta[String(r.nik || '').trim().toLowerCase()], f = {}, isi = {}, no = num_(r.baris) || i + 2; if (!k || !lingkup(k)) return h.galat.push('Baris ' + no + ': NIK karyawan "' + teks_(r.nik, 30) + '" tidak ditemukan.');
        Object.keys(DATA_LAPOR).forEach(function (c) { if (r[c] !== undefined && String(r[c]).trim()) isi[c] = r[c]; }); if (!Object.keys(isi).length) return; var b = bersihDataLapor_(k, isi, dataLapor_(k.id), f); if (Object.keys(f).length) return h.galat.push('Baris ' + no + ' (' + k.nama + '): ' + Object.keys(f).map(function (c) { return f[c]; }).join(' '));
        if (simpanDataLapor_(ctx, k, b.isi, 'hrd')) h.tersimpan++; else h.sama++; b.kabar.forEach(function (x) { if (/Periksa/.test(x)) h.periksa.push(k.nama + ': ' + x); });
      }); h.galat = h.galat.slice(0, 30); h.periksa = h.periksa.slice(0, 30); return h;
    } },
    'lapor.tandai': { tulis: true, roles: ROLE_GAJI, fn: function (ctx, p) {
      var per = siap(p), j = String(p.jenis || ''), t = String(p.tanggal || '').slice(0, 10), id = j + '_' + per.id; wajib_(LAPOR_JENIS.hasOwnProperty(j), 'Jenis laporan tidak dikenal.'); wajib_(penuhLapor_(ctx.me), 'Laporan dibuat untuk seluruh perusahaan, jadi ditandai oleh HRD yang memegang semua cabang.');
      wajib_(tglValid_(t) && t >= per.dari && t <= tanggal_(), 'Tanggal lapor tidak valid.', { tanggal: 'Paling akhir hari ini.' }); var a = angkaLapor_(rekapLapor_(ctx.me, per))[j]; wajib_(a.o > 0, 'Belum ada slip yang terbit untuk ' + LAPOR_JENIS[j] + ' ' + namaPeriode_(per.id) + '.');
      var isi = { jenis: j, periode: per.id, tanggal: t, nomor: teks_(p.nomor, 60), catatan: teks_(p.catatan, 200), angka: JSON.stringify(a), dicatat_oleh: ctx.me.id, deleted_at: '' }, lama = DB.get('Lapor_Bulanan', id);
      if (lama) DB.update('Lapor_Bulanan', id, isi); else DB.insert('Lapor_Bulanan', [Object.assign({ id: id, penanda: '' }, isi)]); audit_(ctx, 'lapor.tandai', 'Lapor_Bulanan', id, null, { laporan: LAPOR_JENIS[j] + ' ' + namaPeriode_(per.id), tanggal: t, nomor: isi.nomor, orang: a.o, jumlah: a.n }); return { pesan: LAPOR_JENIS[j] + ' ' + namaPeriode_(per.id) + ' ditandai sudah dilaporkan.' };
    } },
    'lapor.batal': { tulis: true, roles: ROLE_GAJI, fn: function (ctx, p) {
      var per = siap(p), j = String(p.jenis || ''), id = j + '_' + per.id, r = DB.get('Lapor_Bulanan', id); wajib_(penuhLapor_(ctx.me), 'Hanya HRD yang memegang semua cabang yang bisa mengubahnya.'); wajib_(r && !r.deleted_at, 'Laporan ini belum ditandai.');
      DB.hapus('Lapor_Bulanan', id); audit_(ctx, 'lapor.batal', 'Lapor_Bulanan', id, { laporan: LAPOR_JENIS[j] + ' ' + namaPeriode_(per.id), tanggal: r.tanggal, nomor: r.nomor }, null); return { pesan: 'Tandanya dihapus.' };
    } },
    'lapor.ingatkan': { tulis: true, roles: ROLE_GAJI, fn: function (ctx, p) {
      wajibModul_('GAJI'); wajib_(kanalAda_('DATA_LAPOR_KURANG'), 'Belum ada saluran yang aktif. Nyalakan notifikasi HP, WhatsApp, atau email di Pengaturan.'); var c = CacheService.getScriptCache(), lingkup = cakupan_(ctx.me), h = { terkirim: 0, sudah: 0, tanpaSaluran: 0 };
      (Array.isArray(p.ids) ? p.ids.slice(0, 500) : []).forEach(function (id) {
        var k = DB.get('Karyawan', id); if (!k || !lingkup(k) || k.status !== 'aktif') return; var kurang = kurangLapor_(k, dataLapor_(k.id)); if (!kurang.length) return; if (c.get('dli_' + id)) { h.sudah++; return; }                              // paling sering sekali dalam 6 jam
        if (kirimNotif_('DATA_LAPOR_KURANG', [{ penerima: penerimaDari_(k), vars: { daftar: kurang.map(function (x) { return DATA_LAPOR[x]; }).join(', '), link: tautan_('slip') }, refId: k.id }])) { h.terkirim++; c.put('dli_' + id, '1', 21600); } else h.tanpaSaluran++;
      }); audit_(ctx, 'lapor.ingatkan', 'Data_Lapor', '', null, h); return h;
    } },

    /* ---------- Karyawan: datanya sendiri dan pajaknya setahun ---------- */
    'lapor.saya': { fn: function (ctx) {
      wajibModul_('GAJI'); var k = DB.get('Karyawan', ctx.me.id), d = dataLapor_(k.id), slip = slipTahun_('', function (id) { return id === k.id; })[k.id] || [], th = {}, data = {}; slip.forEach(function (x) { th[x.periode.slice(0, 4)] = 1; });
      Object.keys(DATA_LAPOR).forEach(function (c) { data[c] = c === 'tanggal_lahir' ? d[c] || '' : samarNomor_(d[c]); });
      return { data: data, kurang: komponenGaji_(k) ? kurangLapor_(k, d) : [], bpjs: ikutBpjs_(k), perusahaan: setting_('NAMA_PERUSAHAAN'), karyawan: { nama: k.nama, nik: k.nik, jabatan: k.jabatan || '' }, tahun: Object.keys(th).sort().reverse().slice(0, 5).map(function (t) { return tahunPajak_(k, t, slip); }).filter(Boolean) };
    } },
    'lapor.isiSaya': { tulis: true, fn: function (ctx, p) {
      wajibModul_('GAJI'); var k = DB.get('Karyawan', ctx.me.id), lama = dataLapor_(k.id), isi = {}, f = {}; Object.keys(DATA_LAPOR).forEach(function (c) { if (p[c] !== undefined && String(p[c]).trim()) { if (lama[c]) f[c] = 'Sudah terisi. Minta HRD mengubahnya.'; else isi[c] = p[c]; } });
      if (!Object.keys(isi).length && !Object.keys(f).length) throw galat_('VALIDATION', 'Isi paling sedikit satu.'); var h = bersihDataLapor_(k, isi, lama, f, 'karyawan'); if (Object.keys(f).length) throw galat_('VALIDATION', 'Periksa isian yang ditandai.', f);
      simpanDataLapor_(ctx, k, h.isi, 'sendiri'); return { pesan: 'Data Anda tersimpan.' + baruDiisi(h), periksa: h.kabar.some(function (x) { return /Periksa/.test(x); }) };
    } }
  };
}

/* ---------- Data contoh ----------
 * isiContohLapor(): menambah NIK dan nomor BPJS contoh untuk karyawan contoh yang SUDAH ada. Jalankan dari editor bila perlu. Aman diulang.
 * Nomornya sengaja tidak mungkin milik orang sungguhan: kode wilayah 99 tidak ada, dan nomor BPJS-nya nol semua di depan. */
function isiContohLapor() { pastikanSkema_(); var h = ''; kunci_(function () { h = contohLapor_(Date.now()); }); Logger.log('✅ Contoh: ' + h); return h; }
function contohLapor_(now) {
  var orang = DB.all('Karyawan').filter(penandaContoh_), hari = tanggal_(ZONA_DEFAULT, new Date(now)), kini = periodeMemuat_(hari), n = 0, acak = prngContoh_(20270102), antara = function (a, b) { return a + Math.floor(acak() * (b - a + 1)); }, dua = function (x) { return ('0' + x).slice(-2); };
  if (!orang.length) return 'belum ada karyawan contoh. Jalankan isiDataContoh() dulu.'; if (DB.all('Data_Lapor').some(function (x) { return penandaContoh_(DB.get('Karyawan', x.id_karyawan)); })) return 'data lapor contoh sudah ada.';
  var kosong = { 'Ujang Permana': 1, 'Budi Santoso': 1, 'Yoga Saputra': 1 }, hrd = orang.filter(function (k) { return k.role === 'HRD'; })[0];
  orang.forEach(function (k, i) {
    var th = +hari.slice(0, 4) - antara(23, 46), b = antara(1, 12), t = antara(1, 28), p = k.jenis_kelamin === 'P'; if (kosong[k.nama]) return; n++;      // tiga orang sengaja belum lengkap
    DB.insert('Data_Lapor', [{ id: k.id, id_karyawan: k.id, no_ktp: '990101' + dua(p ? t + 40 : t) + dua(b) + String(th).slice(-2) + ('000' + (i + 1)).slice(-4), tanggal_lahir: th + '-' + dua(b) + '-' + dua(t), no_bpjs_tk: ('0000000000' + (i + 1)).slice(-11), no_bpjs_kes: i % 11 === 5 ? '' : ('000000000000' + (i + 1)).slice(-13), diisi: i % 3 ? 'hrd' : 'sendiri' }]);
  });
  var p2 = geserPeriode_(kini, -2), t2 = tenggatLapor_(p2), angka = angkaLapor_(rekapLapor_({ role: 'SUPERADMIN' }, periodeGaji_(p2)));          // dua bulan lalu sudah dilaporkan semua, bulan lalu belum: supaya bisa dicoba
  [['bpjs_kes', t2.bpjs_kes], ['bpjs_tk', t2.bpjs_tk], ['pph21', t2.pph21]].forEach(function (x, i) { if (!angka[x[0]].o || DB.get('Lapor_Bulanan', x[0] + '_' + p2)) return; var tgl = [tambahHari_(x[1], -2), hari].sort()[0]; DB.insert('Lapor_Bulanan', [{ id: x[0] + '_' + p2, jenis: x[0], periode: p2, tanggal: tgl, nomor: 'CONTOH-' + (i + 1), catatan: '', angka: JSON.stringify(angka[x[0]]), dicatat_oleh: hrd ? hrd.id : '', penanda: 'CONTOH' }]); });
  if (prop_('DEMO_MODE') === '1') [['NPWP_PERUSAHAAN', '0999999999999000'], ['NITKU_PERUSAHAAN', '0999999999999000000000'], ['NPP_BPJS_TK', 'CONTOH01'], ['KODE_BU_BPJS_KES', '00000001']].forEach(function (x) { if (DB.get('Pengaturan', x[0])) DB.update('Pengaturan', x[0], { nilai: x[1] }); else DB.insert('Pengaturan', [{ id: x[0], nilai: x[1], keterangan: PENGATURAN_DEFAULT[x[0]][1] }]); });
  return 'data lapor pajak dan BPJS ' + n + ' karyawan';
}

  function __reset() { _JWT_HP = null; _DB = {}; _PEND = {}; _APP = {}; _NQ = 0; _PROP = null; _PROP_UBAH = {}; _PROP_HAPUS = {}; _VERS = null; _SS = null; _SH = {}; }
  function siap() {
    if (!G._state.props.SPREADSHEET_ID) { G._state.props.DEMO_MODE = '1'; __reset(); setupAppEnvironment(); __reset(); isiDataContoh(); __reset(); simpan(G._state); }
    if (G._state.props.OPS_CONTOH !== '1') { __reset(); pastikanSkema_(); __reset(); isiContohOperasional(); G._state.props.OPS_CONTOH = '1'; __reset(); simpan(G._state); }   // demo lama: tambah kunjungan, klaim, dan gaji
    if (G._state.props.FOTO_CONTOH !== '1') { __reset(); isiFotoContoh(); G._state.props.FOTO_CONTOH = '1'; __reset(); simpan(G._state); }   // demo lama ikut dilengkapi
    if (G._state.props.HP_CONTOH !== '1') {   // dua dari tiga karyawan dianggap sudah menyalakan notifikasi HP. Hanya di sini, tidak pernah di server sungguhan
      __reset(); pastikanSkema_(); __reset();
      kunci_(function () { var kunciHp = b64url_(pasanganKunci_().publik), auth = b64url_(acak32_().slice(0, 16)); DB.insert('LanggananHP', DB.all('Karyawan').filter(function (k, i) { return k.status === 'aktif' && i % 3; }).map(function (k) { return { id_karyawan: k.id, id_perangkat: 'contoh-' + k.nik, nama_hp: 'HP contoh', endpoint: 'https://fcm.googleapis.com/fcm/send/contoh-' + k.id, p256dh: kunciHp, auth: auth, sesi_ver: num_(k.sesi_ver, 0), status: 'aktif' }; })); });
      G._state.props.HP_CONTOH = '1'; __reset(); simpan(G._state);
    }
    if (G._state.props.KABAR_CONTOH !== '1') {   // tiga pengumuman dari HRD contoh, sebagian sudah dibaca
      __reset(); pastikanSkema_(); __reset();
      kunci_(function () {
        var kar = DB.all('Karyawan').filter(function (k) { return k.status === 'aktif'; }), hrd = kar.filter(function (k) { return k.role === 'HRD'; })[0] || kar[0], aku = cariAkun_('karyawan'), kini = Date.now(), lama = tambahHari_(tanggal_(), -60) + ' 08:00:00';
        kar.forEach(function (k) { if (penandaContoh_(k) && String(k.created_at) > lama) DB.update('Karyawan', k.id, { created_at: lama }); });
        var isi = [
          { judul: 'Makan siang bersama hari Jumat', hari: 6, jam: '10:05', pesan: 'Halo {nama},\n\nHari Jumat ini kita makan siang bersama di ruang serbaguna lantai 1, pukul 11.45 sampai 13.00.\n\nBila ada pantangan makan, kabari HRD paling lambat hari Kamis.\n\nTim HRD {institusi}', baca: 0.9, aku: 1 },
          { judul: 'Aturan baru pengajuan lembur', hari: 1, jam: '09:15', penting: 1, pesan: 'Halo {nama},\n\nMulai bulan depan, lembur harus diajukan lewat aplikasi *sebelum* dikerjakan, paling lambat pukul 16.00 di hari yang sama.\n\nYang berubah:\n1. Lembur tanpa pengajuan tidak masuk hitungan gaji.\n2. Atasan menyetujui di hari yang sama.\n3. Batas lembur tetap 4 jam sehari dan 18 jam seminggu.\n\nBila ada pekerjaan mendadak di malam hari, hubungi atasan dulu, lalu ajukan besok paginya.\n\nMohon tekan tombol *Saya sudah membaca* di bawah.', baca: 0.6 },
          { judul: 'Pemeliharaan listrik hari Sabtu', hari: 1, jam: '15:40', pesan: 'Halo {nama},\n\nHari Sabtu pukul 08.00 sampai 14.00 listrik gedung dipadamkan untuk pemeliharaan. Simpan pekerjaan Anda dan matikan komputer sebelum pulang hari Jumat.\n\nTerima kasih,\nTim HRD {institusi}', baca: 0.3 }];
        var tanda = {}; isi.forEach(function (x, i) {
          var tgl = tambahHari_(tanggal_(), -x.hari), pada = tgl + ' ' + x.jam + ':00', mulai = epochDari_(tgl, x.jam, ZONA_DEFAULT), b = { judul: x.judul, pesan: x.pesan, sasaran: '{}', kanal: 'HP', total: 0, terkirim: 0, gagal: 0, ukuran_batch: 20, jeda_detik: 5, status: 'Selesai', dibuat_oleh: hrd.id, tanggal: pada, selesai: pada, di_aplikasi: 1, penting: x.penting || 0, mendesak: 0 }; b.total = b.terkirim = kar.filter(function (k, n) { return n % 3; }).length; DB.insert('BlastWA', [b]);
          kar.forEach(function (k, n) { if (k.id === hrd.id || (aku && k.id === aku.id ? !x.aku : (n * 37 + i * 11) % 100 >= x.baca * 100)) return; (tanda[k.id] = tanda[k.id] || {})[kunciKabar_(b.id)] = fmt_(new Date(mulai + (kini - mulai) * (0.02 + (n * 17 % 50) / 100)), ZONA_DEFAULT, 'yyyyMMddHHmm').slice(2); });
        });
        DB.insert('Baca_Pengumuman', Object.keys(tanda).map(function (k) { return { id: k, id_karyawan: k, dibaca: JSON.stringify(tanda[k]) }; }));
      });
      G._state.props.KABAR_CONTOH = '1'; __reset(); simpan(G._state);
    }
    if (G._state.props.TUKAR_CONTOH !== '1') {   // dua rekan karyawan contoh pindah jam kerja mulai besok, lalu tiga tukar shift: sudah disetujui, menunggu atasan, dan menunggu jawaban
      __reset(); pastikanSkema_(); __reset();
      kunci_(function () {
        var aku = cariAkun_('karyawan'), besok = tambahHari_(tanggal_(), 1), rekan = aku ? DB.all('Karyawan').filter(function (k) { return k.status === 'aktif' && k.role === 'KARYAWAN' && k.id !== aku.id && k.id_cabang === aku.id_cabang && k.id_departemen === aku.id_departemen; }) : []; if (rekan.length < 2) return;
        var shift = function (nama, masuk, pulang, hari) { return DB.find('Jadwal', function (j) { return j.nama_shift === nama; }) || DB.insert('Jadwal', [{ nama_shift: nama, jam_masuk: masuk, jam_pulang: pulang, toleransi_menit: 10, hari_kerja: hari }])[0]; };
        tetapkanJadwal_(rekan[0], { id_jadwal: shift('Shift Siang', '12:00', '20:00', '1,2,3,4,5').id }, besok, '', 'Contoh'); tetapkanJadwal_(rekan[1], { id_jadwal: shift('Selasa sampai Sabtu', '08:00', '17:00', '2,3,4,5,6').id }, besok, '', 'Contoh');
        var bos = penyetujuTukar_({ id_karyawan: aku.id, id_rekan: rekan[0].id }).orang[0], pukul = function (hari, jam) { return tambahHari_(tanggal_(), -hari) + ' ' + jam + ':00'; };
        // tanggal terdekat yang memang boleh ditukar menurut aturan di server. jauh = paling cepat sekian hari lagi
        var buat = function (a, b, jauh, bentuk, alasan, hari, status) {
          a = DB.get('Karyawan', a.id); b = DB.get('Karyawan', b.id); var bh = bahanTukar_(), i, j, t, s, r;
          for (i = jauh; i < 35 && !r; i++) { t = tambahHari_(tanggal_(), i); s = susunTukar_(a, b, t, '', bh);
            for (j = -6; j < 7 && s.kolom === 'tanggal_ganti'; j++) s = susunTukar_(a, b, t, tambahHari_(t, j), bh);
            if (s.kategori === bentuk && !langgarTukar_(a, b, s.hari, bh, null)) r = s; }
          if (!r) return; var akhir = status === 'disetujui' ? 1 : 0, setuju = status !== 'menunggu_rekan';
          var x = DB.insert('Pengajuan', [{ id_karyawan: a.id, jenis: 'tukar', kategori: r.kategori, tanggal_mulai: r.hari[0][0], tanggal_selesai: r.hari[r.hari.length - 1][0], jam_mulai: '', jam_selesai: '', durasi: r.hari.length, alasan: alasan, lampiran: '', status: status, tahap: setuju ? 1 : 0,
            id_penyetuju: akhir && bos ? bos.id : '', tanggal_keputusan: akhir ? pukul(hari - 1, '16:20') : '', catatan_penyetuju: '', id_rekan: b.id, tukar: JSON.stringify(r.hari), created_at: pukul(hari, '09:40') }])[0];
          var langkah = [[0, a, 'diajukan', pukul(hari, '09:40'), '']]; if (setuju) langkah.push([0, b, 'disetujui', pukul(hari, '13:05'), 'Bersedia bertukar.']); if (akhir && bos) langkah.push([1, bos, 'disetujui', pukul(hari - 1, '16:20'), '']);
          DB.insert('Riwayat_Persetujuan', langkah.map(function (l) { return { id_pengajuan: x.id, tahap: l[0], id_penyetuju: l[1].id, keputusan: l[2], waktu: l[3], catatan: l[4] }; })); _TK = null;
        };
        buat(aku, rekan[0], 9, 'Tukar shift', 'Pagi itu mengantar orang tua kontrol ke rumah sakit.', 3, 'disetujui');
        buat(rekan[1], rekan[0], 11, 'Tukar hari', 'Hari Sabtu ada acara keluarga di luar kota.', 1, 'menunggu');
        buat(rekan[0], aku, 6, 'Tukar shift', 'Malamnya ada acara sekolah anak.', 1, 'menunggu_rekan');
      });
      G._state.props.TUKAR_CONTOH = '1'; __reset(); simpan(G._state);
    }
    if (G._state.props.CUTI_CONTOH !== '1') {   // beberapa cuti yang sudah disetujui untuk minggu-minggu mendatang, dua di antaranya bertumpuk dengan pengajuan yang sedang menunggu
      __reset(); pastikanSkema_(); __reset();
      kunci_(function () {
        var kini = tanggal_(), libur = setLibur_(), aku = cariAkun_('karyawan'), bos = cariAkun_('hrd'), semua = DB.all('Karyawan').filter(function (k) { return k.status === 'aktif' && k.role === 'KARYAWAN' && (!aku || k.id !== aku.id); }), dipakai = {};
        var bentrok = function (k, a, b) { return DB.all('Pengajuan').some(function (p) { return (p.id_karyawan === k.id || p.id_rekan === k.id) && /disetujui|menunggu/.test(p.status) && p.tanggal_mulai <= b && p.tanggal_selesai >= a; }); };
        var buat = function (k, a, lama, jenis, kategori, alasan) {   // lama = jumlah hari kerja. Mulai di hari ia memang masuk
          var b, n = 1, c; for (c = 0; c < 20 && !wajibMasuk_(k, a, libur); c++) a = tambahHari_(a, 1); if (c > 19) return false; b = a; for (c = 1; c < 12 && n < lama; c++) if (wajibMasuk_(k, tambahHari_(a, c), libur)) { b = tambahHari_(a, c); n++; }
          if (bentrok(k, a, b)) return false; var x = DB.insert('Pengajuan', [{ id_karyawan: k.id, jenis: jenis, kategori: kategori, tanggal_mulai: a, tanggal_selesai: b, jam_mulai: '', jam_selesai: '', durasi: n, alasan: alasan, lampiran: '', status: 'disetujui', tahap: 1, id_penyetuju: bos ? bos.id : '', tanggal_keputusan: tambahHari_(kini, -2) + ' 10:15:00', catatan_penyetuju: '', created_at: tambahHari_(kini, -4) + ' 09:05:00' }])[0];
          DB.insert('Riwayat_Persetujuan', [{ id_pengajuan: x.id, tahap: 0, id_penyetuju: k.id, keputusan: 'diajukan', waktu: x.created_at, catatan: '' }].concat(bos ? [{ id_pengajuan: x.id, tahap: 1, id_penyetuju: bos.id, keputusan: 'disetujui', waktu: x.tanggal_keputusan, catatan: '' }] : [])); dipakai[k.id] = 1; return true;
        };
        var tunggu = DB.all('Pengajuan').filter(function (p) { return p.status === 'menunggu' && (p.jenis === 'cuti' || p.jenis === 'izin') && p.tanggal_mulai > kini; }).sort(function (a, b) { return num_(b.durasi, 0) - num_(a.durasi, 0); });
        [tunggu[0], tunggu[tunggu.length - 1]].forEach(function (p, i) {   // yang terlama bertumpuk di akhir pekannya, yang tersingkat tepat di harinya
          var o = p && DB.get('Karyawan', p.id_karyawan); if (!o || (i && p === tunggu[0])) return;
          semua.some(function (k) { return k.id !== o.id && !dipakai[k.id] && k.id_cabang === o.id_cabang && k.id_departemen === o.id_departemen && buat(k, i ? p.tanggal_mulai : tambahHari_(p.tanggal_selesai, -1), 2, 'cuti', 'Tahunan', 'Liburan keluarga.'); });
        });
        var timku = semua.filter(function (k) { return aku && k.id_departemen === aku.id_departemen && k.id_cabang === aku.id_cabang; });
        [[5, 2, 'izin', 'Dinas luar', 'Pelatihan di kantor pusat.'], [8, 3, 'cuti', 'Tahunan', 'Pulang kampung.'], [12, 1, 'cuti', 'Tahunan', 'Mengurus surat keluarga.'], [14, 2, 'cuti', 'Tahunan', 'Acara keluarga.'], [19, 4, 'cuti', 'Tahunan', 'Liburan keluarga.'], [21, 2, 'cuti', 'Tahunan', 'Mengantar anak pindah sekolah.'], [27, 3, 'cuti', 'Tahunan', 'Pulang kampung.'], [34, 5, 'cuti', 'Tahunan', 'Liburan keluarga.']].forEach(function (c, i) {
          var j, k, dari = i === 1 || i === 3 ? timku : semua; for (j = 0; j < dari.length; j++) { k = dari[(i * 5 + 3 + j) % dari.length]; if (!dipakai[k.id] && buat(k, tambahHari_(kini, c[0]), c[1], c[2], c[3], c[4])) break; }
        });
      });
      G._state.props.CUTI_CONTOH = '1'; __reset(); simpan(G._state);
    }
    if (G._state.props.LAPOR_CONTOH !== '1') { __reset(); pastikanSkema_(); __reset(); isiContohLapor(); G._state.props.LAPOR_CONTOH = '1'; __reset(); simpan(G._state); }   // demo lama: tambah data lapor pajak dan BPJS
    if (G._state.props.ISTIRAHAT_CONTOH !== '1') { __reset(); pastikanSkema_(); __reset(); isiContohIstirahat(); G._state.props.ISTIRAHAT_CONTOH = '1'; __reset(); simpan(G._state); }   // demo lama: tambah catatan istirahat
    if (G._state.props.PINJAM_CONTOH !== '1') { __reset(); pastikanSkema_(); __reset(); isiContohPinjaman(); G._state.props.PINJAM_CONTOH = '1'; __reset(); simpan(G._state); }   // demo lama: tambah pinjaman karyawan
    if (G._state.props.SP_CONTOH !== '1') { __reset(); pastikanSkema_(); __reset(); isiContohPeringatan(); G._state.props.SP_CONTOH = '1'; __reset(); simpan(G._state); }   // demo lama: tambah surat peringatan
    if (G._state.props.DOK_CONTOH !== '1') { __reset(); pastikanSkema_(); __reset(); isiContohDokumen(); G._state.props.DOK_CONTOH = '1'; __reset(); simpan(G._state); }   // demo lama: tambah dokumen dan kontak darurat
    return Promise.resolve();
  }
  function post(body) {
    return new Promise(function (ok) {
      setTimeout(function () { __reset(); var r = doPost({ postData: { contents: body } }); ok(JSON.parse(r.getContent())); }, 84 + Math.random() * 56);
    });
  }
  /** tombol akun demo: kembalikan sandi dan status akunnya dulu, supaya selalu bisa masuk walau tadi diubah saat mencoba */
  function pulihkan(id) {
    __reset();
    kunci_(function () {
      var k = cariAkun_(id); if (!k) return; var h = hashPass_('Demo12345', k.salt);
      if (k.password_hash !== h || k.status !== 'aktif' || num_(k.wajib_ganti_sandi, 0) === 1) DB.update('Karyawan', k.id, { password_hash: h, status: 'aktif', wajib_ganti_sandi: 0 });
      resetGagalLogin_(hashPendek_(id));
    });
    __reset();
  }
  return { siap: siap, post: post, pulihkan: pulihkan, G: G, reset: function () { GD.removeItem(KUNCI); location.reload(); } };
})();
