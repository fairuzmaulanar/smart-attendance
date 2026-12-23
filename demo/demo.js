/* Smart Attendance: MODE DEMO (dibangun otomatis oleh tools/bangun-demo.js).
   Menjalankan kode backend Google Apps Script yang SAMA di peramban dengan simulator
   SpreadsheetApp/CacheService/PropertiesService. Data tersimpan di localStorage peramban ini.
   Tidak dipakai saat GAS_API_URL di js/config.js diisi. */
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
    Folder.prototype.getFiles = function () { var me = this.id; return iter(Object.keys(state.files).filter(function (k) { return state.files[k].induk === me && !state.files[k].trash; }).map(function (k) { return new File(k); })); };
    Folder.prototype.createFile = function (blob) { var id = 'FL' + uuid().replace(/-/g, '').slice(0, 20); state.files[id] = { nama: blob.n, mime: blob.m, b64: b64enc(blob.b), induk: this.id, dibuat: Date.now() }; tandai(); return new File(id); };
    Folder.prototype.setTrashed = function (t) { state.folders[this.id].trash = !!t; tandai(); return this; };
    function File(id) { this.id = id; }
    File.prototype.getId = function () { return this.id; };
    File.prototype.getName = function () { return state.files[this.id].nama; };
    File.prototype.getUrl = function () { return 'https://drive.google.com/file/d/' + this.id + '/view'; };
    File.prototype.getDateCreated = function () { return new Date(state.files[this.id].dibuat); };
    File.prototype.getBlob = function () { var f = state.files[this.id]; return new Blob(b64dec(f.b64 || ''), f.mime, f.nama); };
    File.prototype.setTrashed = function (t) { state.files[this.id].trash = !!t; tandai(); return this; };
    File.prototype.moveTo = function (f) { state.files[this.id].induk = f.id; tandai(); return this; };
    File.prototype.makeCopy = function (n, folder) { var id = 'FL' + uuid().replace(/-/g, '').slice(0, 20); state.files[id] = { nama: n, jenis: 'salinan', induk: folder.id, dibuat: Date.now() }; tandai(); return new File(id); };
    var DriveApp = {
      createFolder: function (n) { var id = 'FD' + uuid().slice(0, 13); state.folders[id] = { nama: n, induk: '', dibuat: Date.now() }; tandai(); return new Folder(id); },
      getFolderById: function (id) { if (!state.folders[id] || state.folders[id].trash) throw new Error('Folder tidak ditemukan'); return new Folder(id); },
      getFileById: function (id) { if (!state.files[id]) throw new Error('Berkas tidak ditemukan'); return new File(id); }
    };
    var terkirim = [];
    var MailApp = { sendEmail: function (o) { terkirim.push({ kanal: 'EMAIL', o: o }); }, getRemainingDailyQuota: function () { return 100; } };
    var UrlFetchApp = { fetch: function (url, o) { terkirim.push({ kanal: 'URL', url: url, o: o });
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
  var KUNCI = 'sa_demo_v1', state = null, simpanT = null;
  try { state = JSON.parse(localStorage.getItem(KUNCI) || 'null'); } catch (e) { state = null; }
  function simpan(st) {
    clearTimeout(simpanT);
    simpanT = setTimeout(function () {
      var salin = { ss: st.ss, props: st.props, folders: st.folders, files: {} }, ids = Object.keys(st.files).sort(function (a, b) { return st.files[b].dibuat - st.files[a].dibuat; });
      ids.forEach(function (id, i) { var f = st.files[id]; salin.files[id] = i < 40 ? f : Object.assign({}, f, { b64: '' }); });
      try { localStorage.setItem(KUNCI, JSON.stringify(salin)); }
      catch (e) { ids.forEach(function (id, i) { if (i >= 8) salin.files[id] = Object.assign({}, st.files[id], { b64: '' }); }); try { localStorage.setItem(KUNCI, JSON.stringify(salin)); } catch (e2) { console.warn('Penyimpanan demo penuh'); } }
    }, 500);
  }
  var G = buatGas({ state: state || undefined, simpan: simpan });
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
var APP_VERSION = '1.0.1';
var APP_NAMA = 'Smart Attendance';
var ZONA_DEFAULT = 'Asia/Jakarta';

/* ---------- Peran ---------- */
var SEMUA_PERAN = ['SUPERADMIN', 'OWNER', 'HRD', 'MANAGER', 'KARYAWAN'];
var PERAN_ADMIN = ['SUPERADMIN', 'OWNER', 'HRD', 'MANAGER'];
var LABEL_PERAN = { SUPERADMIN: 'Super Admin', OWNER: 'Owner', HRD: 'HRD', MANAGER: 'Manager', KARYAWAN: 'Karyawan' };
var PENANDA = { PETUGAS_SCAN: 'Petugas Pos Scan QR' };

/* ---------- Skema database (Google Sheets) ----------
 * Setiap tab: kolom berurutan. Semua tab memakai 'id' sebagai kunci.
 * 'Absensi' dipartisi per bulan → tab 'Absensi_YYYYMM'.
 * 'log' = tab hanya-tambah (dibaca dari ekor, tidak di-cache utuh).
 */
var SKEMA = {
  Karyawan: ['id', 'nik', 'nama', 'email', 'no_hp', 'id_departemen', 'id_cabang', 'jabatan', 'id_jadwal', 'role', 'status',
    'password_hash', 'salt', 'wajib_ganti_sandi', 'sesi_ver', 'tanggal_masuk', 'id_atasan', 'penanda', 'token_qr',
    'cakupan_cabang', 'optout_pengumuman', 'status_wa', 'created_at', 'updated_at', 'deleted_at'],
  Departemen: ['id', 'nama', 'id_manager', 'created_at', 'updated_at', 'deleted_at'],
  Cabang: ['id', 'nama', 'alamat', 'lat', 'lng', 'radius_meter', 'zona_waktu', 'created_at', 'updated_at', 'deleted_at'],
  Jadwal: ['id', 'nama_shift', 'jam_masuk', 'jam_pulang', 'toleransi_menit', 'hari_kerja', 'warna', 'created_at', 'updated_at', 'deleted_at'],
  Hari_Libur: ['id', 'tanggal', 'keterangan', 'created_at', 'updated_at', 'deleted_at'],
  Perangkat: ['id', 'id_karyawan', 'device_hash', 'model', 'status', 'tanggal_daftar', 'terakhir_dipakai', 'catatan', 'created_at', 'updated_at', 'deleted_at'],
  Biometrik: ['id', 'id_karyawan', 'emb', 'versi_model', 'status', 'tanggal_enroll', 'status_consent', 'tanggal_consent', 'foto_ref', 'created_at', 'updated_at', 'deleted_at'],
  Absensi: ['id', 'id_karyawan', 'tanggal', 'jenis', 'waktu_server', 'ts', 'waktu_klien', 'lat', 'lng', 'akurasi_gps', 'jarak_ke_kantor',
    'id_cabang', 'skor_wajah', 'status_liveness', 'id_perangkat', 'link_foto', 'status', 'status_dasar', 'telat_menit', 'skor_risiko',
    'sinyal', 'metode', 'id_petugas', 'client_id', 'catatan', 'ditinjau_oleh', 'created_at', 'updated_at', 'deleted_at'],
  Log_Kecurigaan: ['id', 'id_absensi', 'bulan', 'id_karyawan', 'tanggal', 'jenis_sinyal', 'detail', 'skor', 'tingkat',
    'status_tindak_lanjut', 'ditinjau_oleh', 'catatan_tinjau', 'waktu_tinjau', 'created_at', 'updated_at', 'deleted_at'],
  Pengajuan: ['id', 'id_karyawan', 'jenis', 'kategori', 'tanggal_mulai', 'tanggal_selesai', 'jam_mulai', 'jam_selesai', 'durasi', 'alasan',
    'lampiran', 'status', 'tahap', 'id_penyetuju', 'tanggal_keputusan', 'catatan_penyetuju', 'created_at', 'updated_at', 'deleted_at'],
  Riwayat_Persetujuan: ['id', 'id_pengajuan', 'tahap', 'id_penyetuju', 'keputusan', 'waktu', 'catatan', 'created_at'],
  Saldo_Cuti: ['id', 'id_karyawan', 'tahun', 'jatah', 'terpakai', 'sisa', 'created_at', 'updated_at'],
  Rekap_Lembur: ['id', 'id_karyawan', 'tanggal', 'jam_mulai', 'jam_selesai', 'total_jam', 'id_pengajuan', 'created_at'],
  Pengaturan: ['id', 'nilai', 'keterangan', 'updated_at'],
  Scan_Log: ['id', 'token', 'jenis', 'id_karyawan', 'nama', 'tanggal', 'waktu', 'id_petugas', 'nama_petugas', 'perangkat', 'metode',
    'status', 'client_id', 'id_absensi', 'lat', 'lng', 'created_at'],
  Audit_Log: ['id', 'waktu', 'id_pengguna', 'nama_pengguna', 'aksi', 'tabel', 'id_data', 'nilai_lama', 'nilai_baru', 'perangkat'],
  AntrianNotif: ['id', 'kanal', 'tujuan', 'nama_penerima', 'subjek', 'pesan', 'event', 'ref_id', 'blast_id', 'status', 'percobaan',
    'respon', 'dibuat', 'dikirim'],
  BlastWA: ['id', 'judul', 'pesan', 'sasaran', 'kanal', 'total', 'terkirim', 'gagal', 'ukuran_batch', 'jeda_detik', 'status',
    'dibuat_oleh', 'tanggal', 'selesai']
};
var TAB_LOG = { Audit_Log: 1, Scan_Log: 1, AntrianNotif: 1 };   // hanya-tambah
var TAB_PARTISI = { Absensi: 1 };                                 // dipartisi per bulan

/* ---------- Pengaturan bawaan (sheet Pengaturan, Kelas C) ---------- */
var PENGATURAN_DEFAULT = {
  NAMA_PERUSAHAAN: ['PT Contoh Sejahtera', 'Nama perusahaan yang tampil di aplikasi dan laporan'],
  WAJAH_AMBANG: ['0.50', 'Jarak maksimum kecocokan wajah (0.40 = ketat, 0.60 = longgar)'],
  WAJAH_AMBANG_TANDAI: ['0.43', 'Jarak di atas nilai ini (tetapi masih di bawah ambang) ditandai untuk ditinjau'],
  GPS_AKURASI_MAKS: ['100', 'Akurasi GPS terburuk yang masih diterima (meter)'],
  JAM_SELISIH_MAKS: ['120', 'Selisih jam HP dan jam server (detik) sebelum dianggap mencurigakan'],
  BUKA_SEBELUM_MENIT: ['120', 'Absen masuk dibuka sekian menit sebelum jam masuk'],
  PERANGKAT_WAJIB_SETUJU: ['tidak', 'ya = perangkat pertama karyawan juga harus disetujui HRD'],
  ABSEN_SEMUA_CABANG: ['tidak', 'ya = karyawan boleh absen di cabang mana pun'],
  SKOR_TANDAI: ['40', 'Skor risiko minimal agar absensi ditandai untuk ditinjau HRD'],
  OWNER_AMBANG_CUTI_HARI: ['3', 'Cuti lebih dari sekian hari kerja juga harus disetujui Owner'],
  OWNER_AMBANG_LEMBUR_JAM: ['4', 'Lembur lebih dari sekian jam juga harus disetujui Owner'],
  JATAH_CUTI_TAHUNAN: ['12', 'Jatah cuti tahunan per karyawan (hari)'],
  RETENSI_FOTO_BULAN: ['12', 'Foto bukti absensi dihapus otomatis setelah sekian bulan'],
  BACKUP_SIMPAN: ['14', 'Jumlah salinan backup spreadsheet yang disimpan'],
  JAM_PENGINGAT: ['', 'Jam pengingat otomatis bagi yang belum absen masuk, mis. 08:15 (kosong = mati)'],
  APP_URL: ['', 'Alamat aplikasi (GitHub Pages) untuk tautan di notifikasi'],
  NOTIF_WA_AKTIF: ['tidak', 'Saklar utama notifikasi WhatsApp (Fonnte)'],
  NOTIF_EMAIL_AKTIF: ['tidak', 'Saklar utama notifikasi email (Gmail)'],
  NOTIF_MATRIKS: ['', 'JSON kanal per kejadian (diatur dari halaman Pengaturan)'],
  NOTIF_TEMPLATE: ['', 'JSON template pesan khusus per kejadian'],
  KEEP_WARM: ['on', 'on = pemicu tiap menit memanaskan cache agar respons cepat']
};
var SETTING_PUBLIK = ['NAMA_PERUSAHAAN', 'GPS_AKURASI_MAKS', 'BUKA_SEBELUM_MENIT', 'OWNER_AMBANG_CUTI_HARI'];
var SETTING_ANGKA = { WAJAH_AMBANG: [0.3, 0.7], WAJAH_AMBANG_TANDAI: [0.2, 0.7], GPS_AKURASI_MAKS: [5, 1000], JAM_SELISIH_MAKS: [15, 3600],
  BUKA_SEBELUM_MENIT: [0, 600], SKOR_TANDAI: [10, 100], OWNER_AMBANG_CUTI_HARI: [0, 60], OWNER_AMBANG_LEMBUR_JAM: [0, 24],
  JATAH_CUTI_TAHUNAN: [0, 60], RETENSI_FOTO_BULAN: [1, 120], BACKUP_SIMPAN: [1, 60] };

/* ---------- Kejadian notifikasi (gas-notifikasi-wa-crm) ---------- */
var NOTIF_EVENTS = {
  PENGAJUAN_BARU: { label: 'Pengajuan baru masuk (ke penyetuju)', wa: true, email: true, subjek: 'Pengajuan {jenis} dari {nama_pengaju}',
    pesan: 'Halo {nama},\nAda pengajuan *{jenis}* dari *{nama_pengaju}* untuk {periode}.\nAlasan: {alasan}\nTinjau di: {link}\n\n{institusi}' },
  PENGAJUAN_DIPUTUS: { label: 'Pengajuan disetujui / ditolak (ke karyawan)', wa: true, email: true, subjek: 'Pengajuan {jenis} {keputusan}',
    pesan: 'Halo {nama},\nPengajuan *{jenis}* Anda untuk {periode} *{keputusan}*.\n{catatan}\n\n{institusi}' },
  ABSEN_DITANDAI: { label: 'Absensi ditandai mencurigakan (ke HRD)', wa: true, email: false, subjek: 'Absensi ditandai: {nama_karyawan}',
    pesan: 'Halo {nama},\nAbsensi *{jenis}* {nama_karyawan} pukul {waktu} ditandai: {sinyal}.\nTinjau di Pusat Kecurigaan: {link}\n\n{institusi}' },
  PERANGKAT_BARU: { label: 'Permintaan perangkat baru (ke HRD)', wa: true, email: false, subjek: 'Perangkat baru: {nama_karyawan}',
    pesan: 'Halo {nama},\n{nama_karyawan} meminta persetujuan perangkat baru ({model}).\nTinjau di menu Perangkat: {link}\n\n{institusi}' },
  WAJAH_ULANG: { label: 'Permintaan daftar ulang wajah (ke HRD)', wa: true, email: false, subjek: 'Permintaan daftar ulang wajah: {nama_karyawan}',
    pesan: 'Halo {nama},\n{nama_karyawan} meminta pendaftaran ulang wajah.\nAlasan: {alasan}\nIzinkan di menu Perangkat: {link}\n\n{institusi}' },
  PENGINGAT_ABSEN: { label: 'Pengingat belum absen (ke karyawan)', wa: true, email: false, subjek: 'Pengingat absensi',
    pesan: 'Halo {nama},\nAnda belum absen masuk hari ini (jadwal {jam_masuk}). Silakan absen melalui {link}\n\n{institusi}' },
  VERIFIKASI_ULANG: { label: 'HRD meminta absen ulang (ke karyawan)', wa: true, email: true, subjek: 'Mohon absen ulang',
    pesan: 'Halo {nama},\nAbsensi {jenis} Anda tanggal {tanggal} perlu diulang. Catatan HRD: {catatan}\nBuka: {link}\n\n{institusi}' },
  AKUN_BARU: { label: 'Akun baru dibuat (ke karyawan)', wa: false, email: false, subjek: 'Akun Smart Attendance Anda',
    pesan: 'Halo {nama},\nAkun Smart Attendance Anda sudah aktif.\nMasuk dengan NIK *{nik}* dan sandi awal *{sandi}* di {link}\nSegera ganti sandi setelah masuk.\n\n{institusi}' },
  PENGUMUMAN: { label: 'Pengumuman (blast)', wa: true, email: true, subjek: '{judul}', pesan: '{pesan}' }
};

/* ---------- Katalog fitur untuk Hak Akses (gas-hak-akses-role) ----------
 * Aksi milik pengguna sendiri (absen, pengajuan saya, profil) tidak
 * terdaftar di sini sehingga selalu memakai 'roles' rute.
 */
var FITUR = [
  { id: 'dashboard', label: 'Dashboard & ringkasan', icon: 'layout-dashboard', menu: ['dashboard'], baca: ['dash.data'], tulis: ['dash.ingatkan'] },
  { id: 'absensi', label: 'Monitoring absensi, foto & peta', icon: 'monitor', menu: ['monitoring'], baca: ['monitor.list', 'monitor.detail'], tulis: [] },
  { id: 'kecurigaan', label: 'Pusat kecurigaan', icon: 'shield-alert', menu: ['kecurigaan'], baca: ['curiga.list'], tulis: ['curiga.tindak'] },
  { id: 'persetujuan', label: 'Persetujuan izin, cuti & lembur', icon: 'check-check', menu: ['persetujuan'], baca: ['persetujuan.list'], tulis: ['persetujuan.putus'] },
  { id: 'karyawan', label: 'Data karyawan', icon: 'users', menu: ['karyawan'], baca: ['karyawan.list'],
    tulis: ['karyawan.simpan', 'karyawan.status', 'karyawan.resetSandi', 'karyawan.impor', 'karyawan.tokenQr', 'karyawan.hapusBiometrik', 'wajah.izinkanUlang'] },
  { id: 'organisasi', label: 'Departemen, cabang & hari libur', icon: 'building-2', menu: ['organisasi'], baca: ['org.list'],
    tulis: ['dept.simpan', 'dept.hapus', 'cabang.simpan', 'cabang.hapus', 'libur.simpan', 'libur.hapus'] },
  { id: 'jadwal', label: 'Jadwal kerja', icon: 'calendar-clock', menu: ['jadwal-kerja'], baca: ['jadwal.list'], tulis: ['jadwal.simpan', 'jadwal.hapus', 'jadwal.tetapkan'] },
  { id: 'perangkat', label: 'Perangkat terdaftar', icon: 'smartphone', menu: ['perangkat'], baca: ['perangkat.list'], tulis: ['perangkat.putus'] },
  { id: 'laporan', label: 'Laporan & ekspor', icon: 'file-bar-chart', menu: ['laporan'], baca: ['laporan.data'], tulis: [] },
  { id: 'scan', label: 'Pos Scan QR (petugas)', icon: 'scan-line', menu: ['scan'], baca: ['scan.index'], tulis: ['scan.do', 'scan.sync'] },
  { id: 'rekapscan', label: 'Rekap scan QR', icon: 'clipboard-list', menu: ['rekap-scan'], baca: ['scan.report'], tulis: ['scan.batal'] },
  { id: 'pengumuman', label: 'Pengumuman WA / Email', icon: 'megaphone', menu: ['pengumuman'], baca: ['blast.list'], tulis: ['blast.buat', 'blast.hentikan'] },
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
  { id: 'pengajuan', grup: 'saya' }, { id: 'profil', grup: 'saya' },
  // Admin
  { id: 'dashboard', grup: 'pantau', fitur: 'dashboard', roles: ['SUPERADMIN', 'OWNER', 'HRD', 'MANAGER'] },
  { id: 'monitoring', grup: 'pantau', fitur: 'absensi', roles: ['SUPERADMIN', 'OWNER', 'HRD', 'MANAGER'] },
  { id: 'kecurigaan', grup: 'pantau', fitur: 'kecurigaan', roles: ['SUPERADMIN', 'OWNER', 'HRD', 'MANAGER'] },
  { id: 'persetujuan', grup: 'pantau', fitur: 'persetujuan', roles: ['SUPERADMIN', 'OWNER', 'HRD', 'MANAGER'] },
  { id: 'karyawan', grup: 'data', fitur: 'karyawan', roles: ['SUPERADMIN', 'OWNER', 'HRD', 'MANAGER'] },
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
  cuti: ['Tahunan', 'Melahirkan', 'Menikah', 'Duka', 'Lainnya'],
  lembur: ['Lembur']
};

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
    naikkanVersi_(ubahTab.map(function (t) { return 'tab_' + t; }).concat(['data']));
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
  var r = DB.get('Pengaturan', 'AKSES_PERAN_' + me.role);
  return r && r.nilai ? parseJson_(r.nilai, null) : null;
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
      subjek.forEach(function (s) { var r = DB.get('Pengaturan', 'AKSES_PERAN_' + s.id); atur[s.id] = r && r.nilai ? parseJson_(r.nilai, null) : null; });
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
    aksiScan_(), aksiNotifikasi_(), aksiMigrasi_()].forEach(function (m) { Object.keys(m).forEach(function (k) { _REG[k] = m[k]; }); });
  return _REG;
}
function aksi_(nama) { return registry_()[nama]; }

/* Aksi baca berat yang hasilnya di-cache per pengguna 5 menit (L2) */
var CACHE_AKSI = {
  'auth.boot': 1, 'beranda.data': 1, 'absen.riwayat': 1, 'jadwal.saya': 1, 'pengajuan.saya': 1, 'profil.data': 1, 'badge.data': 1,
  'dash.data': 1, 'monitor.list': 1, 'monitor.detail': 1, 'curiga.list': 1, 'persetujuan.list': 1, 'karyawan.list': 1, 'org.list': 1,
  'jadwal.list': 1, 'perangkat.list': 1, 'laporan.data': 1, 'scan.report': 1, 'scan.index': 1, 'ref.data': 1, 'blast.list': 1, 'akses.get': 1,
  'set.get': 1, 'notif.get': 1
};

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
    console.error('doPost: ' + (err && err.stack || err));
    res = { ok: false, error: { code: 'SERVER', message: 'Terjadi kesalahan server. Coba lagi.' } };
  }
  res.ms = Date.now() - t0; res.v = APP_VERSION; res.st = Date.now();
  if (_NQ > 0) res.nq = _NQ;
  if (res.ms > 5000) console.warn('LAMBAT ' + req.action + ' ' + res.ms + ' ms');
  return json_(res);
}

function jalankan_(req) {
  var a = aksi_(req.action), p = req.payload || {}, kunci = null, sesi = {};
  if (a && !a.tulis && CACHE_AKSI[req.action] && !p._fresh) {
    var uid = 'publik';
    if (!a.publik) { var me = sesiDari_(req.token, sesi); if (!me) return handle_(req); uid = me.id + '_' + hashPendek_(JSON.stringify(aksesSaya_(me))); }
    kunci = 'r_' + versi_('data') + '_' + uid + '_' + req.action + '_' + hashPendek_(JSON.stringify(p));
    var hit = CacheX.get(kunci);
    if (hit) { hit.cached = true; if (sesi.tokenBaru) hit.tokenBaru = sesi.tokenBaru; return hit; }
  }
  delete p._fresh;
  // Idempotensi tulis: reqId yang sama → hasil lama (aman diulang saat jaringan HP putus)
  var idemKey = a && a.tulis && p._reqId ? 'idem_' + hashPendek_(String(p._reqId) + '|' + req.action) : null;
  if (idemKey) { var lama = CacheX.get(idemKey); if (lama) { lama.ulang = true; return lama; } }
  delete p._reqId;
  var res = handle_(req);
  if (kunci && res.ok) { var s = {}; Object.keys(res).forEach(function (k) { if (k !== 'tokenBaru') s[k] = res[k]; }); CacheX.put(kunci, s, 300); }
  if (idemKey && res.ok) CacheX.put(idemKey, res, 21600);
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
    var data = A.tulis && !A.lockSendiri ? kunci_(function () { return A.fn(ctx, ctx.p); }) : A.fn(ctx, ctx.p);
    var res = { ok: true, data: data };
    if (ctx.sesi.tokenBaru) res.tokenBaru = ctx.sesi.tokenBaru;
    return res;
  } catch (e) {
    if (e && e.code) return { ok: false, error: { code: e.code, message: e.message, fields: e.fields || null } };
    console.error(req.action + ': ' + (e && e.stack || e));
    return { ok: false, error: { code: 'SERVER', message: 'Kesalahan server: ' + (e && e.message || e) } };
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
  if (c.get(flag)) return 'lewati'; c.put(flag, '1', lingkup === 'tick' ? 50 : 60);
  if (!prop_('SPREADSHEET_ID')) return 'belum-setup';
  ['Karyawan', 'Pengaturan', 'Cabang', 'Departemen', 'Jadwal', 'Hari_Libur', 'Perangkat', 'Pengajuan', tabAbsensi_(tanggal_())].forEach(function (t) { muatTabel_(t); });
  return 'ok';
}

/* ===== backend/05_Auth.gs ===== */
/**
 * ============================================================
 *  AUTENTIKASI & BOOT
 *  - auth.login (publik) → token + (opsional) _sesudah boot & halaman awal
 *  - auth.boot  → semua kebutuhan kerangka aplikasi dalam 1 panggilan
 * ============================================================
 */
function cariAkun_(id) {
  id = String(id || '').trim().toLowerCase(); if (!id) return null;
  return DB.find('Karyawan', function (k) { return String(k.nik).toLowerCase() === id || (k.email && String(k.email).toLowerCase() === id); });
}
function pengaturanPublik_() { var o = {}; SETTING_PUBLIK.forEach(function (k) { o[k] = setting_(k); }); return o; }

function badge_(me) {
  var b = { persetujuan: 0, kecurigaan: 0, perangkat: 0 };
  if (PERAN_ADMIN.indexOf(me.role) === -1) return b;
  var lingkup = cakupan_(me);
  if (levelFitur_(me, 'persetujuan') !== 'tidak') b.persetujuan = DB.all('Pengajuan').filter(function (p) { return p.status === 'menunggu' && bolehPutus_(me, p, lingkup); }).length;
  if (levelFitur_(me, 'kecurigaan') !== 'tidak') b.kecurigaan = DB.all('Log_Kecurigaan').filter(function (l) { return l.status_tindak_lanjut === 'baru' && lingkup(DB.get('Karyawan', l.id_karyawan)); }).length;
  if (levelFitur_(me, 'perangkat') !== 'tidak') b.perangkat = DB.all('Perangkat').filter(function (d) { return d.status === 'menunggu' && lingkup(DB.get('Karyawan', d.id_karyawan)); }).length;
  return b;
}

function aksiAuth_() {
  return {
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
        badge: badge_(me),
        server: { waktu: Date.now(), zona: cab && cab.zona_waktu || ZONA_DEFAULT, versi: APP_VERSION }
      };
    } },

    'badge.data': { fn: function (ctx) { return badge_(ctx.me); } },

    'auth.gantiSandi': { tulis: true, saatGantiSandi: true, fn: function (ctx, p) {
      var k = DB.get('Karyawan', ctx.me.id), baru = String(p.baru || '');
      wajib_(samaAman_(hashPass_(String(p.lama || ''), k.salt), k.password_hash), 'Kata sandi lama salah.', { lama: 'Kata sandi lama salah.' });
      wajib_(baru.length >= 8 && /\d/.test(baru) && /[A-Za-z]/.test(baru), 'Sandi baru minimal 8 karakter dan memuat huruf serta angka.', { baru: 'Minimal 8 karakter, huruf dan angka.' });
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
function jadwalKaryawan_(k) { return DB.get('Jadwal', k.id_jadwal); }
function setLibur_() { var s = {}; DB.all('Hari_Libur').forEach(function (l) { s[String(l.tanggal).slice(0, 10)] = l.keterangan || 'Libur'; }); return s; }
function hariKerja_(j) { return String(j && j.hari_kerja || '1,2,3,4,5').split(',').map(function (x) { return +x; }); }

/** info jadwal pada tanggal: kerja?, jam, epoch masuk/pulang */
function jadwalPada_(k, tgl, libur) {
  var j = jadwalKaryawan_(k), tz = zonaKaryawan_(k);
  if (!j) return { ada: false, kerja: true, nama: 'Fleksibel', tgl: tgl };
  var mM = jamMenit_(j.jam_masuk), mP = jamMenit_(j.jam_pulang), lintas = mP !== null && mM !== null && mP <= mM;
  var kerja = hariKerja_(j).indexOf(hariIso_(tgl)) > -1 && !(libur && libur[tgl]);
  var tMasuk = epochDari_(tgl, menitKeJam_(mM), tz), tPulang = epochDari_(lintas ? tambahHari_(tgl, 1) : tgl, menitKeJam_(mP), tz);
  return { ada: true, kerja: kerja, libur: libur && libur[tgl] || '', nama: j.nama_shift, jam_masuk: menitKeJam_(mM), jam_pulang: menitKeJam_(mP),
    toleransi: num_(j.toleransi_menit, 0), lintas: lintas, tMasuk: tMasuk, tPulang: tPulang, tgl: tgl };
}
/** tanggal shift yang berlaku sekarang (shift lintas tengah malam ikut tanggal mulai) */
function tanggalShift_(k, now) {
  var tz = zonaKaryawan_(k), hari = tanggal_(tz, new Date(now)), j = jadwalKaryawan_(k);
  if (j) {
    var mM = jamMenit_(j.jam_masuk), mP = jamMenit_(j.jam_pulang), nowM = jamMenit_(fmt_(new Date(now), tz, 'HH:mm'));
    if (mP <= mM && nowM < mM - settingAngka_('BUKA_SEBELUM_MENIT') && nowM <= mP + 240) return tambahHari_(hari, -1);
  }
  return hari;
}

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
  return { libur: setLibur_(), cuti: petaCuti_(dari, sampai), rek: rekamanHari_(rows), rows: rows };
}
/** status satu karyawan pada satu tanggal */
function statusHari_(k, tgl, kx, now) {
  now = now || Date.now();
  var r = kx.rek[k.id + '|' + tgl] || { masuk: null, pulang: null, lain: [] };
  var j = jadwalPada_(k, tgl, kx.libur);
  var o = { tgl: tgl, masuk: r.masuk, pulang: r.pulang, ditolak: r.lain.length, jadwal: j };
  if (k.tanggal_masuk && tgl < String(k.tanggal_masuk).slice(0, 10)) { o.kode = 'nonaktif'; return o; }
  if (r.masuk) { o.kode = r.masuk.status === 'ditandai' ? 'ditandai' : r.masuk.status === 'terlambat' ? 'terlambat' : 'hadir'; return o; }
  var c = (kx.cuti[k.id] || []).filter(function (x) { return x.mulai <= tgl && x.selesai >= tgl; })[0];
  if (c && j.kerja) { o.kode = c.jenis; o.kategori = c.kategori; return o; }
  if (!j.kerja) { o.kode = 'libur'; o.keterangan = j.libur || 'Hari libur'; return o; }
  var hariIni = tanggal_(zonaKaryawan_(k), new Date(now));
  if (tgl > hariIni) { o.kode = 'akan'; return o; }
  if (tgl === hariIni && (!j.ada || now <= j.tPulang)) { o.kode = 'belum'; return o; }
  o.kode = 'alpa'; return o;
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
function hitungRisiko_(k, p, now, cab, jarak, distWajah, infoDev) {
  var s = [], tambah = function (kode, bobot, label) { s.push({ k: kode, b: bobot, l: label }); };
  var gps = p.gps || {}, akurasi = num_(gps.akurasi, 999);
  var selisih = Math.abs(now - num_(p.waktu_klien, now));
  if (selisih > settingAngka_('JAM_SELISIH_MAKS') * 1000) tambah('selisih_jam', 30, 'Jam HP berbeda ' + Math.round(selisih / 60000) + ' menit dari server');
  if (akurasi < 1) tambah('akurasi_janggal', 25, 'Akurasi GPS tidak wajar (' + akurasi + ' m)');
  if (gps.ts && now - num_(gps.ts) > 180000) tambah('gps_basi', 15, 'Data lokasi sudah lama (' + Math.round((now - num_(gps.ts)) / 60000) + ' menit)');
  if (cab && jarak > num_(cab.radius_meter, 100)) tambah('batas_radius', 20, 'Di tepi radius (' + Math.round(jarak) + ' m, akurasi ' + Math.round(akurasi) + ' m)');
  if (distWajah > settingAngka_('WAJAH_AMBANG_TANDAI')) tambah('wajah_batas', 25, 'Kecocokan wajah mendekati batas');
  if (p.liveness && num_(p.liveness.durasi, 9999) < 1200) tambah('liveness_cepat', 20, 'Tantangan liveness selesai terlalu cepat');
  if (p.device && p.device.webdriver) tambah('otomasi', 50, 'Peramban otomatis terdeteksi');
  if (infoDev && infoDev.status === 'baru_otomatis') tambah('perangkat_baru', 15, 'Perangkat baru pertama kali dipakai');
  if (p.integritas && p.integritas.lolos === false) tambah('integritas', 60, 'Pemeriksaan integritas perangkat gagal: ' + teks_(p.integritas.alasan, 80));
  // lompatan lokasi & koordinat identik dibanding rekaman terakhir
  var tz = zonaKaryawan_(k), hari = tanggal_(tz, new Date(now));
  var lalu = absensiRentang_(tambahHari_(hari, -40), hari, function (r) { return r.id_karyawan === k.id && r.lat !== '' && r.metode === 'WAJAH'; })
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
    skor: r.skor_wajah === '' ? null : num_(r.skor_wajah), metode: r.metode, foto: r.link_foto ? 1 : 0, tgl: r.tanggal };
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
        tgl: tgl, zona: tz, server: now, jadwal: { ada: j.ada, kerja: j.kerja, nama: j.nama, jam_masuk: j.jam_masuk, jam_pulang: j.jam_pulang, toleransi: j.toleransi,
          libur: j.libur, buka: j.ada ? j.tMasuk - settingAngka_('BUKA_SEBELUM_MENIT') * 60000 : null, tMasuk: j.tMasuk || null, tPulang: j.tPulang || null },
        status: st.kode, label: LABEL_STATUS_HARI[st.kode], kategori: st.kategori || '', masuk: ringkasRekaman_(r.masuk), pulang: ringkasRekaman_(r.pulang), berikut: berikut,
        cabang: cab ? { nama: cab.nama, lat: num_(cab.lat), lng: num_(cab.lng), radius: num_(cab.radius_meter, 100) } : null,
        bulan: rb.hit, saldo: saldo, wajah: bio && bio.emb ? bio.status : 'belum',
        perangkat: dev.filter(function (d) { return d.status === 'aktif'; }).length ? 'aktif' : dev.some(function (d) { return d.status === 'menunggu'; }) ? 'menunggu' : 'belum',
        menunggu: DB.all('Pengajuan').filter(function (p) { return p.id_karyawan === k.id && p.status === 'menunggu'; }).length
      };
    } },

    /* Mulai sesi absen: nonce sekali pakai + tantangan liveness acak dari server */
    'absen.mulai': { fn: function (ctx, p) {
      var k = DB.get('Karyawan', ctx.me.id), bio = DB.get('Biometrik', k.id);
      if (!bio || !bio.emb || bio.status !== 'aktif') throw galat_('BELUM_DAFTAR_WAJAH', 'Daftarkan wajah Anda terlebih dahulu.');
      var semua = ['kedip', 'kiri', 'kanan', 'senyum'], pilih = [];
      var acakB = bytesAcak_(8);
      pilih.push('kedip');
      var sisa = semua.slice(1); pilih.push(sisa[(acakB[0] & 0xff) % 3]);
      if ((acakB[1] & 0xff) % 2) { var s2 = sisa.filter(function (x) { return pilih.indexOf(x) === -1; }); pilih.push(s2[(acakB[2] & 0xff) % s2.length]); }
      for (var i = pilih.length - 1; i > 0; i--) { var jx = (acakB[3 + i] & 0xff) % (i + 1), tmp = pilih[i]; pilih[i] = pilih[jx]; pilih[jx] = tmp; }
      var nonce = acak_(24);
      CacheService.getScriptCache().put('nonce_' + nonce, JSON.stringify({ u: k.id, t: Date.now(), c: pilih }), 300);
      var now = Date.now(), tgl = tanggalShift_(k, now), libur = setLibur_(), j = jadwalPada_(k, tgl, libur);
      var cab = settingYa_('ABSEN_SEMUA_CABANG') ? DB.all('Cabang') : [cabangKaryawan_(k)].filter(Boolean);
      return { nonce: nonce, tantangan: pilih, server: now, tgl: tgl,
        cabang: cab.map(function (c) { return { nama: c.nama, lat: num_(c.lat), lng: num_(c.lng), radius: num_(c.radius_meter, 100) }; }),
        akurasiMaks: settingAngka_('GPS_AKURASI_MAKS'), jadwal: { jam_masuk: j.jam_masuk, jam_pulang: j.jam_pulang, kerja: j.kerja } };
    } },

    /* Kirim absensi — validasi final di server */
    'absen.kirim': { tulis: true, lockSendiri: true, fn: function (ctx, p) {
      var c = CacheService.getScriptCache(), now = Date.now();
      var n = c.get('nonce_' + teks_(p.nonce, 40));
      wajib_(n, 'Sesi absensi kedaluwarsa. Silakan ulangi dari awal.');
      var nn = JSON.parse(n); c.remove('nonce_' + p.nonce);        // sekali pakai
      var k = DB.get('Karyawan', ctx.me.id);
      wajib_(nn.u === k.id && now - nn.t < 300000, 'Sesi absensi tidak sah. Silakan ulangi.');
      var jenis = p.jenis === 'pulang' ? 'pulang' : 'masuk', tz = zonaKaryawan_(k), libur = setLibur_();
      var tgl = tanggalShift_(k, now), j = jadwalPada_(k, tgl, libur);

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
        if (j.ada && j.kerja && now > j.tPulang) throw galat_('LEWAT_JADWAL', 'Jadwal kerja hari ini sudah berakhir. Ajukan verifikasi manual atau izin bila perlu.');
      } else {
        if (!rekHariIni.masuk) throw galat_('BELUM_MASUK', 'Anda belum absen masuk hari ini.');
        if (rekHariIni.pulang) throw galat_('DUPLIKAT', 'Anda sudah absen pulang pukul ' + String(rekHariIni.pulang.waktu_server).slice(11, 16) + '.');
      }

      // 3) GPS
      var gps = p.gps || {}, lat = num_(gps.lat, NaN), lng = num_(gps.lng, NaN), akurasi = num_(gps.akurasi, 9999);
      wajib_(isFinite(lat) && isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180, 'Lokasi GPS wajib aktif untuk absensi.');
      if (akurasi > settingAngka_('GPS_AKURASI_MAKS')) throw galat_('GPS_LEMAH', 'Sinyal GPS lemah (akurasi ' + Math.round(akurasi) + ' m). Pindah ke area terbuka lalu coba lagi.');
      var dekat = cabangTerdekat_(k, lat, lng);
      if (!dekat) throw galat_('CABANG_BELUM', 'Lokasi kantor Anda belum diatur. Hubungi HRD.');
      var radius = num_(dekat.cab.radius_meter, 100), jarak = dekat.jarak;

      // 4) wajah & liveness
      var bio = DB.get('Biometrik', k.id);
      if (!bio || !bio.emb || bio.status !== 'aktif') throw galat_('BELUM_DAFTAR_WAJAH', 'Daftarkan wajah Anda terlebih dahulu.');
      wajib_(validDeskriptor_(p.descriptor), 'Data wajah tidak lengkap. Ulangi pemindaian wajah.');
      var embs = bukaEmb_(bio.emb); wajib_(embs, 'Data wajah tersimpan tidak dapat dibaca. Hubungi HRD untuk pendaftaran ulang.');
      var dist = jarakTerdekat_(embs, p.descriptor), skorWajah = Math.max(0, Math.min(100, Math.round((1 - dist / 1.2) * 100)));
      var tantanganOk = p.liveness && p.liveness.lolos === true && Array.isArray(p.liveness.langkah) &&
        nn.c.every(function (x) { return p.liveness.langkah.indexOf(x) > -1; });

      // 5) keputusan
      var alasanTolak = '';
      if (!tantanganOk) alasanTolak = 'Verifikasi liveness tidak lolos. Ikuti instruksi di layar lalu coba lagi.';
      else if (dist > settingAngka_('WAJAH_AMBANG')) alasanTolak = 'Wajah tidak cocok dengan data terdaftar. Pastikan wajah terlihat jelas tanpa masker, lalu coba lagi.';
      else if (jarak > radius + Math.min(akurasi, radius)) alasanTolak = 'Anda berada ' + Math.round(jarak) + ' m dari ' + dekat.cab.nama + ' (batas radius ' + radius + ' m). Dekati lokasi lalu coba lagi.';
      var risiko = hitungRisiko_(k, p, now, dekat.cab, jarak, dist, infoDev);
      var statusDasar = 'valid', telat = 0;
      if (jenis === 'masuk' && j.ada && j.kerja && now > j.tMasuk + j.toleransi * 60000) { statusDasar = 'terlambat'; telat = Math.ceil((now - j.tMasuk) / 60000); }
      if (jenis === 'pulang' && j.ada && j.kerja && now < j.tPulang) statusDasar = 'pulang_cepat';
      var status = alasanTolak ? 'ditolak' : risiko.skor >= settingAngka_('SKOR_TANDAI') ? 'ditandai' : statusDasar;
      var gagalKey = 'gagalw_' + k.id + '_' + tgl, gagalN = 0;
      if (alasanTolak && dist > settingAngka_('WAJAH_AMBANG')) { gagalN = Number(c.get(gagalKey) || 0) + 1; c.put(gagalKey, String(gagalN), 21600); }

      // 6) foto bukti (di luar kunci)
      var catatan = (!j.kerja && j.ada ? 'Di luar jadwal kerja' + (j.libur ? ' (' + j.libur + ')' : '') : '') + (alasanTolak ? (j.kerja ? '' : '; ') + alasanTolak : '');
      var fotoId = '';
      try { fotoId = simpanGambar_(p.foto, k.nik + '_' + jenis + '_' + fmt_(new Date(now), tz, 'yyyyMMdd_HHmmss') + '.jpg', folderTanggal_(tgl)); }
      catch (e) { if (e.code) throw e; console.warn('Gagal simpan foto: ' + e.message); }

      // 7) tulis di dalam kunci pendek
      var row = kunci_(function () {
        if (status !== 'ditolak') {
          var cek = rekamanHari_(DB.all(tabAbsensi_(tgl)).filter(function (r) { return r.id_karyawan === k.id && r.tanggal === tgl; }))[k.id + '|' + tgl] || {};
          if (cek[jenis]) throw galat_('DUPLIKAT', 'Absensi ' + jenis + ' Anda sudah tercatat pukul ' + String(cek[jenis].waktu_server).slice(11, 16) + '.');
        }
        var devRow = infoDev.row;
        if (infoDev.status === 'baru_otomatis') devRow = daftarPerangkat_(k, p.device, infoDev, 'aktif');
        var r = { id: uuid_(), id_karyawan: k.id, tanggal: tgl, jenis: jenis, waktu_server: waktu_(tz), ts: now, waktu_klien: num_(p.waktu_klien) ? fmt_(new Date(num_(p.waktu_klien)), tz, 'yyyy-MM-dd HH:mm:ss') : '',
          lat: lat, lng: lng, akurasi_gps: Math.round(akurasi * 10) / 10, jarak_ke_kantor: Math.round(jarak), id_cabang: dekat.cab.id, skor_wajah: skorWajah,
          status_liveness: tantanganOk ? 'lolos' : 'gagal', id_perangkat: devRow ? devRow.id : '', link_foto: fotoId, status: status, status_dasar: statusDasar,
          telat_menit: telat, skor_risiko: risiko.skor, sinyal: risiko.sinyal.length ? JSON.stringify(risiko.sinyal) : '', metode: 'WAJAH', id_petugas: '',
          client_id: teks_(p.clientId, 60), catatan: catatan, ditinjau_oleh: '' };
        DB.insert(tabAbsensi_(tgl), [r]);
        if (status === 'ditandai') {
          DB.insert('Log_Kecurigaan', [{ id_absensi: r.id, bulan: bulanKey_(tgl), id_karyawan: k.id, tanggal: tgl, jenis_sinyal: risiko.sinyal.map(function (x) { return x.k; }).join(','),
            detail: risiko.sinyal.map(function (x) { return x.l; }).join('; '), skor: risiko.skor, tingkat: risiko.tingkat, status_tindak_lanjut: 'baru' }]);
          kirimKeAdmin_('ABSEN_DITANDAI', k, { nama_karyawan: k.nama, jenis: jenis, waktu: String(r.waktu_server).slice(11, 16), sinyal: risiko.sinyal.map(function (x) { return x.l; }).join(', ') }, r.id);
        }
        return r;
      });
      var pesan = status === 'ditolak' ? alasanTolak
        : status === 'ditandai' ? 'Absensi tercatat dan akan ditinjau HRD.'
        : status === 'terlambat' ? 'Absen masuk tercatat. Anda terlambat ' + telat + ' menit.'
        : status === 'pulang_cepat' ? 'Absen pulang tercatat sebelum jam pulang (' + j.jam_pulang + ').'
        : 'Absen ' + jenis + ' berhasil.';
      return { status: status, pesan: pesan, jenis: jenis, waktu: String(row.waktu_server).slice(11, 19), tgl: tgl, jarak: Math.round(jarak), radius: radius, cabang: dekat.cab.nama,
        skor_wajah: skorWajah, telat: telat, id: row.id, bolehManual: gagalN >= 2, risiko: status === 'ditandai' ? risiko.sinyal.map(function (x) { return x.l; }) : [] };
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
      var j = jadwalPada_(k, tgl, setLibur_()), telat = 0, dasar = 'valid';
      if (jenis === 'masuk' && j.ada && j.kerja && now > j.tMasuk + j.toleransi * 60000) { dasar = 'terlambat'; telat = Math.ceil((now - j.tMasuk) / 60000); }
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
      return { bulan: bulan, hit: rb.hit, hari: rb.hari.filter(function (s) { return s.kode !== 'akan' && s.kode !== 'nonaktif' && s.tgl <= hariIniK; }).reverse().map(function (s) {
        return { tgl: s.tgl, kode: s.kode, label: LABEL_STATUS_HARI[s.kode], kategori: s.kategori || '', ket: s.keterangan || '', masuk: ringkasRekaman_(s.masuk), pulang: ringkasRekaman_(s.pulang),
          ditolak: s.ditolak, jadwal: s.jadwal.ada ? s.jadwal.jam_masuk + '–' + s.jadwal.jam_pulang : '' };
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
      var j = jadwalKaryawan_(k);
      return { shift: j ? { nama: j.nama_shift, jam_masuk: j.jam_masuk, jam_pulang: j.jam_pulang, toleransi: num_(j.toleransi_menit), hari_kerja: hariKerja_(j) } : null,
        cabang: (cabangKaryawan_(k) || {}).nama || '',
        hari: rentangTanggal_(dari, sampai).map(function (t) {
          var x = jadwalPada_(k, t, libur), c = cuti.filter(function (q) { return q.mulai <= t && q.selesai >= t; })[0];
          return { tgl: t, kerja: x.kerja, libur: x.libur, jam: x.ada ? x.jam_masuk + '–' + x.jam_pulang : 'Fleksibel', cuti: c ? (c.jenis === 'cuti' ? 'Cuti ' : 'Izin ') + (c.kategori || '') : '' };
        }) };
    } },

    /* Profil: data diri, perangkat, status wajah, kartu QR */
    'profil.data': { fn: function (ctx) {
      var k = DB.get('Karyawan', ctx.me.id), bio = DB.get('Biometrik', k.id), dept = DB.get('Departemen', k.id_departemen), cab = cabangKaryawan_(k), j = jadwalKaryawan_(k);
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
 *  IZIN, CUTI & LEMBUR + PERSETUJUAN BERTAHAP
 *  Alur: Karyawan → (tahap 1) Manager departemen / HRD
 *        → (tahap 2) Owner bila melewati ambang kewenangan
 * ============================================================
 */
function saldoCuti_(k, tahun) {
  var row = DB.get('Saldo_Cuti', k.id + '_' + tahun), jatah = row ? num_(row.jatah) : settingAngka_('JATAH_CUTI_TAHUNAN'), terpakai = row ? num_(row.terpakai) : 0;
  var menunggu = DB.all('Pengajuan').filter(function (p) { return p.id_karyawan === k.id && p.jenis === 'cuti' && p.kategori === 'Tahunan' && p.status === 'menunggu' && String(p.tanggal_mulai).slice(0, 4) === String(tahun); })
    .reduce(function (a, p) { return a + num_(p.durasi); }, 0);
  return { tahun: String(tahun), jatah: jatah, terpakai: terpakai, sisa: jatah - terpakai, menunggu: menunggu };
}
function ubahSaldo_(k, tahun, delta) {
  var id = k.id + '_' + tahun, row = DB.get('Saldo_Cuti', id), jatah = row ? num_(row.jatah) : settingAngka_('JATAH_CUTI_TAHUNAN');
  var terpakai = Math.max(0, (row ? num_(row.terpakai) : 0) + delta);
  if (row) DB.update('Saldo_Cuti', id, { terpakai: terpakai, sisa: jatah - terpakai });
  else DB.insert('Saldo_Cuti', [{ id: id, id_karyawan: k.id, tahun: String(tahun), jatah: jatah, terpakai: terpakai, sisa: jatah - terpakai }]);
}
function hariKerjaAntara_(k, dari, sampai) {
  var libur = setLibur_(); return rentangTanggal_(dari, sampai).filter(function (t) { return jadwalPada_(k, t, libur).kerja; }).length;
}
function durasiJam_(mulai, selesai) { var a = jamMenit_(mulai), b = jamMenit_(selesai); if (a === null || b === null) return 0; if (b <= a) b += 1440; return Math.round((b - a) / 6) / 10; }
function perluOwner_(p) {
  if (p.jenis === 'cuti') return num_(p.durasi) > settingAngka_('OWNER_AMBANG_CUTI_HARI');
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
  if (num_(p.tahap, 1) >= 2) return me.role === 'OWNER' || me.role === 'SUPERADMIN';
  if (me.role === 'SUPERADMIN' || me.role === 'OWNER') return true;
  if (me.role === 'HRD') return (lingkup || cakupan_(me))(k);
  if (me.role === 'MANAGER') return kelolaKaryawan_(me, k);
  return levelFitur_(me, 'persetujuan') === 'crud' && (lingkup || cakupan_(me))(k);
}
function periodeTeks_(p) {
  if (p.jenis === 'lembur') return tglIndo_(p.tanggal_mulai) + ' ' + p.jam_mulai + '–' + p.jam_selesai;
  return p.tanggal_mulai === p.tanggal_selesai ? tglIndo_(p.tanggal_mulai) : tglIndo_(p.tanggal_mulai) + ' – ' + tglIndo_(p.tanggal_selesai);
}
var BULAN_ID = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
function tglIndo_(t) { t = String(t || ''); return t.length >= 10 ? (+t.slice(8, 10)) + ' ' + BULAN_ID[+t.slice(5, 7) - 1] + ' ' + t.slice(0, 4) : t; }
function labelJenis_(j) { return { izin: 'Izin', cuti: 'Cuti', lembur: 'Lembur' }[j] || j; }
function ringkasPengajuan_(p, me, lingkup) {
  var k = DB.get('Karyawan', p.id_karyawan) || {}, d = DB.get('Departemen', k.id_departemen), pj = DB.get('Karyawan', p.id_penyetuju);
  var riw = DB.all('Riwayat_Persetujuan').filter(function (r) { return r.id_pengajuan === p.id; }).sort(function (a, b) { return a.waktu < b.waktu ? -1 : 1; })
    .map(function (r) { var o = DB.get('Karyawan', r.id_penyetuju); return { tahap: num_(r.tahap), oleh: o ? o.nama : '-', keputusan: r.keputusan, waktu: r.waktu, catatan: r.catatan }; });
  return { id: p.id, id_karyawan: p.id_karyawan, nama: k.nama || '-', nik: k.nik || '', departemen: d ? d.nama : '', jenis: p.jenis, kategori: p.kategori,
    mulai: p.tanggal_mulai, selesai: p.tanggal_selesai, jam_mulai: p.jam_mulai, jam_selesai: p.jam_selesai, durasi: num_(p.durasi), alasan: p.alasan, lampiran: p.lampiran ? 1 : 0,
    status: p.status, tahap: num_(p.tahap, 1), perluOwner: perluOwner_(p), penyetuju: pj ? pj.nama : '', keputusan_pada: p.tanggal_keputusan, catatan: p.catatan_penyetuju,
    dibuat: p.created_at, periode: periodeTeks_(p), riwayat: riw, bisa: me ? bolehPutus_(me, p, lingkup) : false };
}

function aksiPengajuan_() {
  return {
    'pengajuan.saya': { fn: function (ctx) {
      var k = DB.get('Karyawan', ctx.me.id), th = tanggal_(zonaKaryawan_(k)).slice(0, 4);
      var daftar = DB.all('Pengajuan').filter(function (p) { return p.id_karyawan === k.id; }).sort(function (a, b) { return a.created_at < b.created_at ? 1 : -1; }).slice(0, 150);
      var lembur = DB.all('Rekap_Lembur').filter(function (r) { return r.id_karyawan === k.id && String(r.tanggal).slice(0, 4) === th; }).reduce(function (a, r) { return a + num_(r.total_jam); }, 0);
      return { saldo: saldoCuti_(k, th), lemburTahunIni: Math.round(lembur * 10) / 10, kategori: KATEGORI_PENGAJUAN,
        daftar: daftar.map(function (p) { return ringkasPengajuan_(p, null); }) };
    } },

    'pengajuan.ajukan': { tulis: true, lockSendiri: true, fn: function (ctx, p) {
      var k = DB.get('Karyawan', ctx.me.id), tz = zonaKaryawan_(k), hariIni = tanggal_(tz);
      var jenis = String(p.jenis || ''); wajib_(KATEGORI_PENGAJUAN[jenis], 'Jenis pengajuan tidak valid.');
      var kategori = jenis === 'lembur' ? 'Lembur' : String(p.kategori || ''); wajib_(KATEGORI_PENGAJUAN[jenis].indexOf(kategori) > -1, 'Pilih kategori pengajuan.', { kategori: 'Wajib dipilih.' });
      var mulai = String(p.tanggal_mulai || ''), selesai = jenis === 'lembur' ? mulai : String(p.tanggal_selesai || mulai);
      wajib_(/^\d{4}-\d{2}-\d{2}$/.test(mulai) && /^\d{4}-\d{2}-\d{2}$/.test(selesai), 'Tanggal tidak valid.', { tanggal_mulai: 'Wajib diisi.' });
      wajib_(selesai >= mulai, 'Tanggal selesai harus sama atau setelah tanggal mulai.', { tanggal_selesai: 'Tidak boleh sebelum tanggal mulai.' });
      wajib_(selesaiHari_(mulai, selesai) <= 90, 'Rentang pengajuan maksimal 90 hari.');
      wajib_(mulai >= tambahHari_(hariIni, -30), 'Pengajuan untuk tanggal lebih dari 30 hari lalu tidak dapat dibuat.');
      var alasan = teks_(p.alasan, 500); wajib_(alasan.length >= 5, 'Tuliskan alasan (minimal 5 karakter).', { alasan: 'Minimal 5 karakter.' });
      var durasi, jm = '', js = '';
      if (jenis === 'lembur') {
        jm = String(p.jam_mulai || ''); js = String(p.jam_selesai || '');
        wajib_(jamMenit_(jm) !== null && jamMenit_(js) !== null, 'Jam mulai dan selesai lembur wajib diisi.', { jam_mulai: 'Wajib diisi.' });
        durasi = durasiJam_(jm, js); wajib_(durasi > 0 && durasi <= 12, 'Durasi lembur harus antara 0–12 jam.');
      } else {
        durasi = hariKerjaAntara_(k, mulai, selesai);
        wajib_(durasi >= 1, 'Tanggal yang dipilih bukan hari kerja Anda.');
        var bentrok = DB.all('Pengajuan').filter(function (x) { return x.id_karyawan === k.id && (x.jenis === 'izin' || x.jenis === 'cuti') && (x.status === 'menunggu' || x.status === 'disetujui') && !(x.tanggal_selesai < mulai || x.tanggal_mulai > selesai); })[0];
        wajib_(!bentrok, 'Tanggal bentrok dengan pengajuan ' + (bentrok ? labelJenis_(bentrok.jenis).toLowerCase() + ' ' + periodeTeks_(bentrok) : '') + '.');
        if (jenis === 'cuti' && kategori === 'Tahunan') {
          wajib_(mulai.slice(0, 4) === selesai.slice(0, 4), 'Cuti tahunan lintas tahun harus diajukan terpisah per tahun.');
          var s = saldoCuti_(k, mulai.slice(0, 4));
          wajib_(s.sisa - s.menunggu >= durasi, 'Saldo cuti tidak cukup (sisa ' + s.sisa + ' hari, ' + s.menunggu + ' hari sedang diajukan).');
        }
      }
      var lampiranId = '';
      if (p.lampiran) lampiranId = simpanGambar_(p.lampiran, k.nik + '_' + jenis + '_' + mulai + '_' + Date.now() + (/application\/pdf/.test(p.lampiran.slice(0, 40)) ? '.pdf' : '.jpg'),
        DriveApp.getFolderById(prop_('FOLDER_LAMPIRAN')), 1500000);
      var mgr = managerDari_(k);
      var hasil = kunci_(function () {
        var row = { id_karyawan: k.id, jenis: jenis, kategori: kategori, tanggal_mulai: mulai, tanggal_selesai: selesai, jam_mulai: jm, jam_selesai: js, durasi: durasi,
          alasan: alasan, lampiran: lampiranId, status: 'menunggu', tahap: 1, id_penyetuju: mgr ? mgr.id : '', tanggal_keputusan: '', catatan_penyetuju: '' };
        DB.insert('Pengajuan', [row]);
        DB.insert('Riwayat_Persetujuan', [{ id_pengajuan: row.id, tahap: 0, id_penyetuju: k.id, keputusan: 'diajukan', waktu: waktu_(tz), catatan: '' }]);
        var vars = { jenis: labelJenis_(jenis), nama_pengaju: k.nama, periode: periodeTeks_(row), alasan: alasan };
        if (mgr) kirimNotif_('PENGAJUAN_BARU', [{ penerima: penerimaDari_(mgr), vars: vars, refId: row.id }]);
        else kirimKeAdmin_('PENGAJUAN_BARU', k, vars, row.id);
        audit_(ctx, 'pengajuan.ajukan', 'Pengajuan', row.id, null, { jenis: jenis, kategori: kategori, mulai: mulai, selesai: selesai, durasi: durasi });
        return row;
      });
      return { id: hasil.id, durasi: durasi, pesan: 'Pengajuan ' + labelJenis_(jenis).toLowerCase() + ' terkirim' + (mgr ? ' ke ' + mgr.nama : ' ke HRD') + '.' };
    } },

    'pengajuan.batal': { tulis: true, fn: function (ctx, p) {
      var x = DB.get('Pengajuan', p.id); wajib_(x && x.id_karyawan === ctx.me.id, 'Pengajuan tidak ditemukan.');
      var k = DB.get('Karyawan', ctx.me.id), hariIni = tanggal_(zonaKaryawan_(k));
      if (x.status === 'disetujui') {
        wajib_(x.tanggal_mulai > hariIni, 'Pengajuan yang sudah berjalan tidak dapat dibatalkan. Hubungi HRD.');
        if (x.jenis === 'cuti' && x.kategori === 'Tahunan') ubahSaldo_(k, x.tanggal_mulai.slice(0, 4), -num_(x.durasi));
        if (x.jenis === 'lembur') DB.all('Rekap_Lembur').filter(function (r) { return r.id_pengajuan === x.id; }).forEach(function (r) { DB.update('Rekap_Lembur', r.id, { total_jam: 0 }); });
      } else wajib_(x.status === 'menunggu', 'Pengajuan ini sudah ' + x.status + '.');
      DB.update('Pengajuan', x.id, { status: 'dibatalkan' });
      DB.insert('Riwayat_Persetujuan', [{ id_pengajuan: x.id, tahap: num_(x.tahap), id_penyetuju: k.id, keputusan: 'dibatalkan', waktu: waktu_(), catatan: '' }]);
      audit_(ctx, 'pengajuan.batal', 'Pengajuan', x.id, { status: x.status }, { status: 'dibatalkan' });
      return { ok: true };
    } },

    'pengajuan.lampiran': { fn: function (ctx, p) {
      var x = DB.get('Pengajuan', p.id); wajib_(x && x.lampiran, 'Lampiran tidak ditemukan.');
      var k = DB.get('Karyawan', x.id_karyawan), me = ctx.me;
      wajib_(x.id_karyawan === me.id || (levelFitur_(me, 'persetujuan') !== 'tidak' && (cakupan_(me)(k) || kelolaKaryawan_(me, k))), 'Tidak berhak melihat lampiran ini.');
      return { url: ambilFoto_(x.lampiran) };
    } },

    'persetujuan.list': { roles: ['SUPERADMIN', 'OWNER', 'HRD', 'MANAGER'], fn: function (ctx, p) {
      var me = ctx.me, lingkup = cakupan_(me), mode = p.mode === 'riwayat' ? 'riwayat' : 'menunggu';
      var daftar = DB.all('Pengajuan').filter(function (x) {
        var k = DB.get('Karyawan', x.id_karyawan); if (!k) return false;
        if (!(lingkup(k) || kelolaKaryawan_(me, k))) return false;
        if (p.jenis && p.jenis !== 'semua' && x.jenis !== p.jenis) return false;
        return mode === 'menunggu' ? x.status === 'menunggu' : x.status !== 'menunggu';
      }).sort(function (a, b) { return a.created_at < b.created_at ? (mode === 'menunggu' ? -1 : 1) : (mode === 'menunggu' ? 1 : -1); }).slice(0, mode === 'riwayat' ? 300 : 500);
      var hitung = { izin: 0, cuti: 0, lembur: 0 };
      DB.all('Pengajuan').forEach(function (x) { if (x.status === 'menunggu' && bolehPutus_(me, x, lingkup)) hitung[x.jenis]++; });
      return { mode: mode, hitung: hitung, daftar: daftar.map(function (x) {
        var o = ringkasPengajuan_(x, me, lingkup), k = DB.get('Karyawan', x.id_karyawan);
        if (x.jenis === 'cuti') o.saldo = saldoCuti_(k, String(x.tanggal_mulai).slice(0, 4));
        return o;
      }) };
    } },

    'persetujuan.putus': { tulis: true, roles: ['SUPERADMIN', 'OWNER', 'HRD', 'MANAGER'], fn: function (ctx, p) {
      var me = ctx.me, lingkup = cakupan_(me), ids = Array.isArray(p.ids) ? p.ids.slice(0, 100) : [p.id];
      var setuju = p.keputusan === 'setujui', catatan = teks_(p.catatan, 300), hasil = { diproses: 0, keOwner: 0, dilewati: 0 };
      wajib_(setuju || catatan.length >= 3, 'Tuliskan alasan penolakan.', { catatan: 'Wajib diisi saat menolak.' });
      ids.forEach(function (id) {
        var x = DB.get('Pengajuan', id);
        if (!x || !bolehPutus_(me, x, lingkup)) { hasil.dilewati++; return; }
        var k = DB.get('Karyawan', x.id_karyawan), tahap = num_(x.tahap, 1), w = waktu_();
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
          if (setuju && x.jenis === 'lembur') DB.insert('Rekap_Lembur', [{ id_karyawan: k.id, tanggal: x.tanggal_mulai, jam_mulai: x.jam_mulai, jam_selesai: x.jam_selesai, total_jam: num_(x.durasi), id_pengajuan: x.id }]);
          vars.keputusan = setuju ? 'DISETUJUI' : 'DITOLAK';
          kirimNotif_('PENGAJUAN_DIPUTUS', [{ penerima: penerimaDari_(k), vars: vars, refId: x.id }]);
        }
        audit_(ctx, 'persetujuan.putus', 'Pengajuan', x.id, { status: x.status, tahap: tahap }, { keputusan: p.keputusan, catatan: catatan });
        hasil.diproses++;
      });
      wajib_(hasil.diproses > 0, 'Tidak ada pengajuan yang dapat Anda putuskan.');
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
    status: k.status, tanggal_masuk: k.tanggal_masuk, id_atasan: k.id_atasan, penanda: String(k.penanda || '').split(',').filter(String), cakupan_cabang: String(k.cakupan_cabang || '').split(',').filter(String),
    status_wa: k.status_wa, token_qr: k.token_qr };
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
  if (Object.keys(f).length) throw galat_('VALIDATION', 'Periksa kembali isian yang ditandai.', f);
  var hp = String(p.no_hp || '').replace(/[^\d+]/g, '');
  return { nik: nik, nama: nama, email: email, no_hp: hp ? hp08_(hp) : '', jabatan: teks_(p.jabatan, 80), id_departemen: teks_(p.id_departemen, 60), id_cabang: teks_(p.id_cabang, 60),
    id_jadwal: teks_(p.id_jadwal, 60), role: role, tanggal_masuk: /^\d{4}-\d{2}-\d{2}$/.test(p.tanggal_masuk || '') ? p.tanggal_masuk : '', id_atasan: teks_(p.id_atasan, 60),
    penanda: (p.penanda || []).filter(function (x) { return PENANDA[x]; }).join(','), cakupan_cabang: (p.cakupan_cabang || []).join(',') };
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
        peran: SEMUA_PERAN.map(function (r) { return { id: r, nama: LABEL_PERAN[r] }; }), penanda: Object.keys(PENANDA).map(function (k) { return { id: k, nama: PENANDA[k] }; }) };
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
        if (r.tanggal < bulanMulai || r.jenis !== 'masuk' || r.status === 'ditolak') return;
        if (r.status === 'terlambat') tepat.terlambat++; else if (r.status === 'ditandai') tepat.ditandai++; else tepat.tepat++;
        if (r.status === 'terlambat' || num_(r.telat_menit) > 0) { var k = DB.get('Karyawan', r.id_karyawan), dn = namaRef_('Departemen', k && k.id_departemen) || 'Tanpa departemen'; perDept[dn] = (perDept[dn] || 0) + 1; }
      });
      // izin/cuti/lembur 6 bulan
      var bulan6 = []; for (var i = 5; i >= 0; i--) { var d = new Date(tgl + 'T12:00:00Z'); d.setUTCMonth(d.getUTCMonth() - i, 1); bulan6.push(d.toISOString().slice(0, 7)); }
      var pengajuan = bulan6.map(function (b) { return { bulan: b, izin: 0, cuti: 0, lembur: 0 }; });
      DB.all('Pengajuan').forEach(function (x) { if (x.status !== 'disetujui' || !ids[x.id_karyawan]) return; var ix = bulan6.indexOf(String(x.tanggal_mulai).slice(0, 7)); if (ix > -1) pengajuan[ix][x.jenis] += x.jenis === 'lembur' ? 1 : num_(x.durasi, 1); });
      // kecurigaan per minggu (8 minggu)
      var minggu = []; for (var w = 7; w >= 0; w--) minggu.push({ mulai: tambahHari_(tgl, -w * 7 - 6), sampai: tambahHari_(tgl, -w * 7), jumlah: 0 });
      var logs = DB.all('Log_Kecurigaan').filter(function (l) { return ids[l.id_karyawan]; });
      logs.forEach(function (l) { minggu.forEach(function (m) { if (l.tanggal >= m.mulai && l.tanggal <= m.sampai) m.jumlah++; }); });
      var terbaru = logs.filter(function (l) { return l.status_tindak_lanjut === 'baru'; }).sort(function (a, b) { return a.created_at < b.created_at ? 1 : -1; }).slice(0, 8).map(function (l) {
        var k = DB.get('Karyawan', l.id_karyawan) || {}; return { id: l.id, nama: k.nama, tanggal: l.tanggal, detail: l.detail, tingkat: l.tingkat, skor: num_(l.skor), id_absensi: l.id_absensi, id_karyawan: l.id_karyawan };
      });
      var aktivitas = kx.rows.filter(function (r) { return r.tanggal === tgl && r.status !== 'ditolak'; }).sort(function (a, b) { return num_(b.ts) - num_(a.ts); }).slice(0, 8).map(function (r) {
        var k = DB.get('Karyawan', r.id_karyawan) || {}; return { nama: k.nama, jenis: r.jenis, jam: String(r.waktu_server).slice(11, 16), status: r.status, metode: r.metode, id_karyawan: r.id_karyawan };
      });
      return { tgl: tgl, hariIni: hariIni, total: daftar.length, kpi: kpi, kemarin: kemarin, belum: belum.slice(0, 100), tren: tren, tepat: tepat,
        perDept: Object.keys(perDept).map(function (n) { return { nama: n, jumlah: perDept[n] }; }).sort(function (a, b) { return b.jumlah - a.jumlah; }).slice(0, 8),
        pengajuan: pengajuan, kecurigaan: minggu.map(function (m) { return { label: tglIndo_(m.sampai).slice(0, 6), jumlah: m.jumlah }; }), terbaru: terbaru, aktivitas: aktivitas,
        menunggu: DB.all('Pengajuan').filter(function (x) { return x.status === 'menunggu' && bolehPutus_(me, x); }).length };
    } },

    'dash.ingatkan': { tulis: true, roles: ['SUPERADMIN', 'HRD', 'MANAGER'], fn: function (ctx, p) {
      var lingkup = cakupan_(ctx.me), n = 0, ids = (p.ids || []).slice(0, 300);
      ids.forEach(function (id) {
        var k = DB.get('Karyawan', id); if (!k || !lingkup(k)) return;
        var j = jadwalKaryawan_(k);
        n += kirimNotif_('PENGINGAT_ABSEN', [{ penerima: penerimaDari_(k), vars: { jam_masuk: j ? j.jam_masuk : '-' }, refId: k.id }], { paksa: true });
      });
      audit_(ctx, 'dash.ingatkan', 'Karyawan', '', null, { jumlah: ids.length });
      return { antre: n, pesan: n ? n + ' pengingat masuk antrean.' : 'Tidak ada pengingat terkirim. Pastikan notifikasi WA/Email aktif dan nomor/email karyawan terisi.' };
    } },

    /* ---------- Monitoring absensi harian ---------- */
    'monitor.list': { roles: ADM, fn: function (ctx, p) {
      var me = ctx.me, now = Date.now(), tgl = /^\d{4}-\d{2}-\d{2}$/.test(p.tanggal || '') ? p.tanggal : tanggal_();
      var daftar = karyawanCakupan_(me, p), ids = {}; daftar.forEach(function (k) { ids[k.id] = 1; });
      var kx = konteksHari_(tgl, tgl, function (r) { return ids[r.id_karyawan]; }), q = String(p.q || '').toLowerCase();
      var baris = daftar.map(function (k) {
        var s = statusHari_(k, tgl, kx, now), m = s.masuk, pl = s.pulang;
        return { id: k.id, nik: k.nik, nama: k.nama, departemen: namaRef_('Departemen', k.id_departemen), id_departemen: k.id_departemen, cabang: namaRef_('Cabang', k.id_cabang),
          kode: s.kode, label: LABEL_STATUS_HARI[s.kode], kategori: s.kategori || '', jadwal: s.jadwal.ada ? s.jadwal.jam_masuk + '–' + s.jadwal.jam_pulang : 'Fleksibel', ditolak: s.ditolak,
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
        return b.kode === st;
      });
      var ring = { hadir: 0, terlambat: 0, ditandai: 0, belum: 0, izin: 0, libur: 0 };
      baris.forEach(function (b) { if (b.kode === 'hadir' || b.kode === 'terlambat' || b.kode === 'ditandai') ring.hadir++; if (b.kode === 'terlambat') ring.terlambat++; if (b.kode === 'ditandai') ring.ditandai++;
        if (b.kode === 'belum' || b.kode === 'alpa') ring.belum++; if (b.kode === 'izin' || b.kode === 'cuti') ring.izin++; if (b.kode === 'libur') ring.libur++; });
      return { tgl: tgl, baris: baris.sort(function (a, b) { return a.nama < b.nama ? -1 : 1; }), ringkas: ring,
        cabang: DB.all('Cabang').map(function (c) { return { id: c.id, nama: c.nama, lat: num_(c.lat), lng: num_(c.lng), radius: num_(c.radius_meter, 100) }; }) };
    } },

    'monitor.detail': { roles: ADM, fn: function (ctx, p) {
      var k = DB.get('Karyawan', p.id_karyawan); wajib_(k && cakupan_(ctx.me)(k), 'Karyawan tidak ditemukan dalam cakupan Anda.');
      var tgl = /^\d{4}-\d{2}-\d{2}$/.test(p.tanggal || '') ? p.tanggal : tanggal_();
      var rows = DB.all(tabAbsensi_(tgl)).filter(function (r) { return r.id_karyawan === k.id && r.tanggal === tgl; }).sort(function (a, b) { return num_(a.ts) - num_(b.ts); });
      var bio = DB.get('Biometrik', k.id), j = jadwalPada_(k, tgl, setLibur_());
      var logs = DB.all('Log_Kecurigaan').filter(function (l) { return l.id_karyawan === k.id && l.tanggal === tgl; });
      return { karyawan: karyawanPublik_(k), tgl: tgl, jadwal: j.ada ? j.nama + ' ' + j.jam_masuk + '–' + j.jam_pulang : 'Fleksibel', foto_ref: bio && bio.foto_ref ? 1 : 0,
        wajah: bio ? (bio.emb ? bio.status : bio.status || 'belum') : 'belum', cabang: (function (c) { return c ? { nama: c.nama, lat: num_(c.lat), lng: num_(c.lng), radius: num_(c.radius_meter, 100) } : null; })(cabangKaryawan_(k)),
        rekaman: rows.map(function (r) {
          var dev = DB.get('Perangkat', r.id_perangkat), pt = DB.get('Karyawan', r.id_petugas), rv = DB.get('Karyawan', r.ditinjau_oleh);
          return { id: r.id, jenis: r.jenis, waktu: r.waktu_server, waktu_klien: r.waktu_klien, status: r.status, status_dasar: r.status_dasar, telat: num_(r.telat_menit),
            lat: num_(r.lat, null), lng: num_(r.lng, null), akurasi: num_(r.akurasi_gps, null), jarak: r.jarak_ke_kantor === '' ? null : num_(r.jarak_ke_kantor), skor_wajah: r.skor_wajah === '' ? null : num_(r.skor_wajah),
            liveness: r.status_liveness, risiko: num_(r.skor_risiko), sinyal: sinyalDari_(r), metode: r.metode, petugas: pt ? pt.nama : '', foto: r.link_foto ? 1 : 0,
            perangkat: dev ? dev.model + ' (' + dev.status + ')' : '', catatan: r.catatan, ditinjau: rv ? rv.nama : '' };
        }),
        kecurigaan: logs.map(function (l) { return { id: l.id, id_absensi: l.id_absensi, detail: l.detail, tingkat: l.tingkat, skor: num_(l.skor), status: l.status_tindak_lanjut, catatan: l.catatan_tinjau }; }) };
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
        if (a) {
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
        var patch = v; if (lama.role !== v.role || (lama.status !== 'aktif')) patch.sesi_ver = num_(lama.sesi_ver, 0) + 1;
        DB.update('Karyawan', lama.id, patch);
        audit_(ctx, 'karyawan.ubah', 'Karyawan', lama.id, karyawanPublik_(lama), v);
        return { id: lama.id };
      }
      var sandi = sandiAcak_(10), salt = uuid_();
      var row = Object.assign({ status: 'aktif', password_hash: hashPass_(sandi, salt), salt: salt, wajib_ganti_sandi: 1, sesi_ver: 0, token_qr: tokenQrBaru_(), optout_pengumuman: 0, status_wa: '' }, v);
      DB.insert('Karyawan', [row]);
      audit_(ctx, 'karyawan.tambah', 'Karyawan', row.id, null, v);
      if (p.kirimAkun) kirimNotif_('AKUN_BARU', [{ penerima: penerimaDari_(row), vars: { nik: row.nik, sandi: sandi }, refId: row.id }], { paksa: true });
      return { id: row.id, sandi_awal: sandi };
    } },

    'karyawan.status': { tulis: true, roles: ['SUPERADMIN', 'HRD'], fn: function (ctx, p) {
      var k = DB.get('Karyawan', p.id); wajib_(k && cakupan_(ctx.me)(k), 'Karyawan tidak ditemukan.');
      wajib_(k.id !== ctx.me.id, 'Anda tidak dapat menonaktifkan akun sendiri.');
      wajib_(k.role !== 'SUPERADMIN' || ctx.me.role === 'SUPERADMIN', 'Hanya Super Admin yang dapat mengubah akun Super Admin.');
      var st = p.status === 'aktif' ? 'aktif' : 'nonaktif';
      DB.update('Karyawan', k.id, { status: st, sesi_ver: num_(k.sesi_ver, 0) + 1 });
      audit_(ctx, 'karyawan.status', 'Karyawan', k.id, { status: k.status }, { status: st });
      return { status: st };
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
        try { validasiKaryawan_(ctx.me, data, lama); } catch (e) { hasil.galat.push('Baris ' + (i + 2) + ': ' + Object.keys(e.fields || {}).map(function (k) { return e.fields[k]; }).join(' ')); hasil.lewati++; return; }
        if (lama) {
          var beda = ['nama', 'email', 'no_hp', 'jabatan', 'id_departemen', 'id_cabang', 'id_jadwal', 'tanggal_masuk'].filter(function (f) { return data[f] && String(lama[f]) !== String(data[f]); });
          if (!beda.length) { hasil.lewati++; return; }
          var patch = {}; beda.forEach(function (f) { patch[f] = data[f]; });                // peran/status/sandi tidak ditimpa
          if (!dry) DB.update('Karyawan', lama.id, patch);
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
      if (!dry) audit_(ctx, 'karyawan.impor', 'Karyawan', '', null, { tambah: hasil.tambah, ubah: hasil.ubah, lewati: hasil.lewati });
      hasil.dryRun = dry; hasil.galat = hasil.galat.slice(0, 50);
      return hasil;
    } },

    /* ---------- Organisasi ---------- */
    'org.list': { roles: ['SUPERADMIN', 'OWNER', 'HRD'], fn: function () {
      var hitung = function (kol) { var m = {}; DB.all('Karyawan').forEach(function (k) { if (k.status === 'aktif') m[k[kol]] = (m[k[kol]] || 0) + 1; }); return m; };
      var hD = hitung('id_departemen'), hC = hitung('id_cabang');
      return { departemen: DB.all('Departemen').map(function (d) { return { id: d.id, nama: d.nama, id_manager: d.id_manager, manager: namaRef_('Karyawan', d.id_manager), jumlah: hD[d.id] || 0 }; }),
        cabang: DB.all('Cabang').map(function (c) { return { id: c.id, nama: c.nama, alamat: c.alamat, lat: num_(c.lat), lng: num_(c.lng), radius: num_(c.radius_meter, 100), zona: c.zona_waktu || ZONA_DEFAULT, jumlah: hC[c.id] || 0 }; }),
        libur: DB.all('Hari_Libur').sort(function (a, b) { return a.tanggal < b.tanggal ? -1 : 1; }).map(function (l) { return { id: l.id, tanggal: l.tanggal, keterangan: l.keterangan }; }),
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
      if (Object.keys(f).length) throw galat_('VALIDATION', 'Periksa isian cabang.', f);
      var zona = ['Asia/Jakarta', 'Asia/Makassar', 'Asia/Jayapura'].indexOf(p.zona) > -1 ? p.zona : ZONA_DEFAULT;
      var data = { nama: nama, alamat: teks_(p.alamat, 200), lat: lat, lng: lng, radius_meter: Math.round(rad), zona_waktu: zona };
      if (p.id) { var lama = DB.get('Cabang', p.id); DB.update('Cabang', p.id, data); audit_(ctx, 'cabang.ubah', 'Cabang', p.id, lama, data); return { id: p.id }; }
      var r = DB.insert('Cabang', [data])[0]; audit_(ctx, 'cabang.tambah', 'Cabang', r.id, null, data); return { id: r.id };
    } },
    'cabang.hapus': { tulis: true, roles: ['SUPERADMIN'], fn: function (ctx, p) {
      wajib_(!DB.find('Karyawan', function (k) { return k.id_cabang === p.id && k.status === 'aktif'; }), 'Cabang masih memiliki karyawan aktif.');
      DB.hapus('Cabang', p.id); audit_(ctx, 'cabang.hapus', 'Cabang', p.id); return { ok: true };
    } },
    'libur.simpan': { tulis: true, roles: ['SUPERADMIN'], fn: function (ctx, p) {
      wajib_(/^\d{4}-\d{2}-\d{2}$/.test(p.tanggal || ''), 'Tanggal wajib diisi.', { tanggal: 'Wajib diisi.' });
      var data = { tanggal: p.tanggal, keterangan: teks_(p.keterangan, 100) || 'Libur' };
      var ada = DB.find('Hari_Libur', function (l) { return l.tanggal === p.tanggal && l.id !== p.id; }); wajib_(!ada, 'Tanggal ini sudah terdaftar sebagai libur.');
      if (p.id) DB.update('Hari_Libur', p.id, data); else DB.insert('Hari_Libur', [data]);
      audit_(ctx, 'libur.simpan', 'Hari_Libur', p.id || '', null, data); return { ok: true };
    } },
    'libur.hapus': { tulis: true, roles: ['SUPERADMIN'], fn: function (ctx, p) { DB.hapus('Hari_Libur', p.id); audit_(ctx, 'libur.hapus', 'Hari_Libur', p.id); return { ok: true }; } },

    /* ---------- Jadwal kerja ---------- */
    'jadwal.list': { roles: ADM, fn: function (ctx) {
      var lingkup = cakupan_(ctx.me), m = {};
      DB.all('Karyawan').forEach(function (k) { if (k.status === 'aktif' && lingkup(k)) m[k.id_jadwal || '-'] = (m[k.id_jadwal || '-'] || 0) + 1; });
      return { jadwal: DB.all('Jadwal').map(function (j) { return { id: j.id, nama: j.nama_shift, jam_masuk: j.jam_masuk, jam_pulang: j.jam_pulang, toleransi: num_(j.toleransi_menit), hari_kerja: hariKerja_(j), warna: j.warna || '#1F4E8C', jumlah: m[j.id] || 0 }; }),
        tanpa: m['-'] || 0, karyawan: karyawanCakupan_(ctx.me).map(function (k) { return { id: k.id, nama: k.nama, nik: k.nik, id_jadwal: k.id_jadwal, departemen: namaRef_('Departemen', k.id_departemen) }; }) };
    } },
    'jadwal.simpan': { tulis: true, roles: ['SUPERADMIN', 'HRD'], fn: function (ctx, p) {
      var f = {}, nama = teks_(p.nama, 60);
      if (!nama) f.nama = 'Wajib diisi.'; if (jamMenit_(p.jam_masuk) === null) f.jam_masuk = 'Format HH:MM.'; if (jamMenit_(p.jam_pulang) === null) f.jam_pulang = 'Format HH:MM.';
      var hk = (p.hari_kerja || []).map(Number).filter(function (x) { return x >= 1 && x <= 7; }); if (!hk.length) f.hari_kerja = 'Pilih minimal satu hari.';
      if (Object.keys(f).length) throw galat_('VALIDATION', 'Periksa isian jadwal.', f);
      var data = { nama_shift: nama, jam_masuk: menitKeJam_(jamMenit_(p.jam_masuk)), jam_pulang: menitKeJam_(jamMenit_(p.jam_pulang)), toleransi_menit: Math.max(0, Math.min(180, num_(p.toleransi, 0))),
        hari_kerja: hk.sort().join(','), warna: /^#[0-9A-Fa-f]{6}$/.test(p.warna || '') ? p.warna : '#1F4E8C' };
      if (p.id) { DB.update('Jadwal', p.id, data); audit_(ctx, 'jadwal.ubah', 'Jadwal', p.id, null, data); return { id: p.id }; }
      var r = DB.insert('Jadwal', [data])[0]; audit_(ctx, 'jadwal.tambah', 'Jadwal', r.id, null, data); return { id: r.id };
    } },
    'jadwal.hapus': { tulis: true, roles: ['SUPERADMIN', 'HRD'], fn: function (ctx, p) {
      wajib_(!DB.find('Karyawan', function (k) { return k.id_jadwal === p.id && k.status === 'aktif'; }), 'Jadwal masih dipakai karyawan aktif. Pindahkan dulu karyawannya.');
      DB.hapus('Jadwal', p.id); audit_(ctx, 'jadwal.hapus', 'Jadwal', p.id); return { ok: true };
    } },
    'jadwal.tetapkan': { tulis: true, roles: ['SUPERADMIN', 'HRD'], fn: function (ctx, p) {
      var lingkup = cakupan_(ctx.me), n = 0; wajib_(!p.id_jadwal || DB.get('Jadwal', p.id_jadwal), 'Jadwal tidak ditemukan.');
      (p.ids || []).slice(0, 1000).forEach(function (id) { var k = DB.get('Karyawan', id); if (k && lingkup(k) && k.id_jadwal !== p.id_jadwal) { DB.update('Karyawan', id, { id_jadwal: p.id_jadwal || '' }); n++; } });
      audit_(ctx, 'jadwal.tetapkan', 'Karyawan', '', null, { id_jadwal: p.id_jadwal, jumlah: n });
      return { diubah: n };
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
      return { nilai: nilai, info: { versi: APP_VERSION, spreadsheet: ss.getUrl(), zona: Session.getScriptTimeZone(), backup: daftarBackup_(), pemicu: statusPemicu_() } };
    } },
    'set.simpan': { tulis: true, roles: ['SUPERADMIN'], fn: function (ctx, p) {
      var nilai = p.nilai || {}, f = {}, lama = {}, baru = {};
      Object.keys(nilai).forEach(function (k) {
        if (!PENGATURAN_DEFAULT[k] || k.indexOf('NOTIF_') === 0) return;
        var v = teks_(nilai[k], 300);
        if (SETTING_ANGKA[k]) { var n = Number(v), r = SETTING_ANGKA[k]; if (!isFinite(n) || n < r[0] || n > r[1]) { f[k] = 'Nilai ' + r[0] + '–' + r[1] + '.'; return; } }
        if (k === 'JAM_PENGINGAT' && v && jamMenit_(v) === null) { f[k] = 'Format HH:MM.'; return; }
        if (k === 'APP_URL' && v && !/^https:\/\//.test(v)) { f[k] = 'Harus diawali https://'; return; }
        var row = DB.get('Pengaturan', k); lama[k] = row ? row.nilai : ''; baru[k] = v;
        if (row) DB.update('Pengaturan', k, { nilai: v }); else DB.insert('Pengaturan', [{ id: k, nilai: v, keterangan: PENGATURAN_DEFAULT[k][1] }]);
      });
      if (num_(baru.WAJAH_AMBANG_TANDAI || setting_('WAJAH_AMBANG_TANDAI')) > num_(baru.WAJAH_AMBANG || setting_('WAJAH_AMBANG'))) f.WAJAH_AMBANG_TANDAI = 'Harus ≤ ambang wajah.';
      if (Object.keys(f).length) throw galat_('VALIDATION', 'Periksa nilai pengaturan.', f);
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

/* ===== backend/10_Laporan.gs ===== */
/**
 * ============================================================
 *  LAPORAN — server menyiapkan baris terstruktur; ekspor XLSX/PDF/CSV
 *  dirakit di browser (hemat kuota GAS).
 * ============================================================
 */
var JENIS_LAPORAN = {
  harian: 'Absensi Harian', mingguan: 'Absensi Mingguan', bulanan: 'Absensi Bulanan', periode: 'Absensi Periode', karyawan: 'Laporan per Karyawan',
  departemen: 'Laporan per Departemen', keterlambatan: 'Laporan Keterlambatan', lembur: 'Laporan Lembur', izincuti: 'Laporan Izin & Cuti', kecurigaan: 'Aktivitas Mencurigakan'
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
        out.kolom = [['tanggal', 'Tanggal', 'tgl'], ['nik', 'NIK'], ['nama', 'Nama'], ['departemen', 'Departemen'], ['jam', 'Jam'], ['total_jam', 'Total Jam', 'angka']];
        out.baris = DB.all('Rekap_Lembur').filter(function (x) { return ids[x.id_karyawan] && x.tanggal >= r.dari && x.tanggal <= r.sampai && num_(x.total_jam) > 0; })
          .sort(function (a, b) { return a.tanggal < b.tanggal ? -1 : 1; }).map(function (x) { var k = DB.get('Karyawan', x.id_karyawan); return { tanggal: x.tanggal, nik: k.nik, nama: k.nama, departemen: namaRef_('Departemen', k.id_departemen), jam: x.jam_mulai + '–' + x.jam_selesai, total_jam: num_(x.total_jam) }; });
        out.ringkas = { 'Total jam lembur': Math.round(out.baris.reduce(function (a, b) { return a + b.total_jam; }, 0) * 10) / 10, 'Jumlah catatan': out.baris.length };
        return out;
      }
      if (jenis === 'izincuti') {
        out.kolom = [['nik', 'NIK'], ['nama', 'Nama'], ['departemen', 'Departemen'], ['jenis', 'Jenis'], ['kategori', 'Kategori'], ['mulai', 'Mulai', 'tgl'], ['selesai', 'Selesai', 'tgl'], ['durasi', 'Hari', 'angka'], ['status', 'Status'], ['alasan', 'Alasan']];
        out.baris = DB.all('Pengajuan').filter(function (x) { return ids[x.id_karyawan] && (x.jenis === 'izin' || x.jenis === 'cuti') && !(x.tanggal_selesai < r.dari || x.tanggal_mulai > r.sampai) && (!p.status || p.status === 'semua' || x.status === p.status); })
          .sort(function (a, b) { return a.tanggal_mulai < b.tanggal_mulai ? -1 : 1; }).map(function (x) { var k = DB.get('Karyawan', x.id_karyawan); return { nik: k.nik, nama: k.nama, departemen: namaRef_('Departemen', k.id_departemen), jenis: labelJenis_(x.jenis), kategori: x.kategori, mulai: x.tanggal_mulai, selesai: x.tanggal_selesai, durasi: num_(x.durasi), status: x.status, alasan: x.alasan }; });
        var ok = out.baris.filter(function (b) { return b.status === 'disetujui'; });
        out.ringkas = { 'Izin disetujui (hari)': ok.filter(function (b) { return b.jenis === 'Izin'; }).reduce(function (a, b) { return a + b.durasi; }, 0), 'Cuti disetujui (hari)': ok.filter(function (b) { return b.jenis === 'Cuti'; }).reduce(function (a, b) { return a + b.durasi; }, 0), 'Total pengajuan': out.baris.length };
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
      if (jenis === 'keterlambatan') {
        var ambang = num_(p.ambang, 1);
        out.kolom = [['tanggal', 'Tanggal', 'tgl'], ['nik', 'NIK'], ['nama', 'Nama'], ['departemen', 'Departemen'], ['jadwal', 'Jadwal'], ['jam_masuk', 'Jam Masuk'], ['telat', 'Terlambat (menit)', 'angka'], ['metode', 'Metode']];
        out.baris = kx.rows.filter(function (x) { return x.jenis === 'masuk' && x.status !== 'ditolak' && num_(x.telat_menit) >= ambang; }).sort(function (a, b) { return a.tanggal < b.tanggal ? -1 : a.tanggal > b.tanggal ? 1 : num_(b.telat_menit) - num_(a.telat_menit); })
          .map(function (x) { var k = DB.get('Karyawan', x.id_karyawan), j = jadwalPada_(k, x.tanggal, kx.libur); return { tanggal: x.tanggal, nik: k.nik, nama: k.nama, departemen: namaRef_('Departemen', k.id_departemen), jadwal: j.ada ? j.jam_masuk : '-', jam_masuk: String(x.waktu_server).slice(11, 16), telat: num_(x.telat_menit), metode: x.metode }; });
        out.ringkas = { 'Kejadian terlambat': out.baris.length, 'Total menit': out.baris.reduce(function (a, b) { return a + b.telat; }, 0), 'Rata-rata (menit)': out.baris.length ? Math.round(out.baris.reduce(function (a, b) { return a + b.telat; }, 0) / out.baris.length) : 0 };
        return out;
      }
      if (jenis === 'harian' || jenis === 'karyawan') {
        out.kolom = [['tanggal', 'Tanggal', 'tgl'], ['nik', 'NIK'], ['nama', 'Nama'], ['departemen', 'Departemen'], ['jadwal', 'Jadwal'], ['masuk', 'Masuk'], ['pulang', 'Pulang'], ['status', 'Status'],
          ['telat', 'Telat (mnt)', 'angka'], ['jam_kerja', 'Jam Kerja', 'angka'], ['jarak', 'Jarak Masuk (m)', 'angka'], ['skor', 'Skor Wajah', 'angka'], ['metode', 'Metode'], ['ket', 'Keterangan']];
        out.baris = [];
        hari.forEach(function (t) {
          daftar.forEach(function (k) {
            var s = statusHari_(k, t, kx, now); if (s.kode === 'akan' || s.kode === 'nonaktif') return;
            out.baris.push({ tanggal: t, nik: k.nik, nama: k.nama, departemen: namaRef_('Departemen', k.id_departemen), jadwal: s.jadwal.ada ? s.jadwal.jam_masuk + '–' + s.jadwal.jam_pulang : 'Fleksibel',
              masuk: s.masuk ? String(s.masuk.waktu_server).slice(11, 16) : '', pulang: s.pulang ? String(s.pulang.waktu_server).slice(11, 16) : '', status: LABEL_STATUS_HARI[s.kode] + (s.kategori ? ' (' + s.kategori + ')' : ''),
              telat: s.masuk ? num_(s.masuk.telat_menit) : 0, jam_kerja: jamKerja_(s), jarak: s.masuk && s.masuk.jarak_ke_kantor !== '' ? num_(s.masuk.jarak_ke_kantor) : '', skor: s.masuk && s.masuk.skor_wajah !== '' ? num_(s.masuk.skor_wajah) : '',
              metode: s.masuk ? s.masuk.metode : '', ket: s.keterangan || (s.pulang && s.pulang.status === 'pulang_cepat' ? 'Pulang cepat' : '') });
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
  var j = jadwalPada_(k, tgl, setLibur_()), st = 'valid', telat = 0;
  if (jenis === 'masuk' && j.ada && j.kerja && ts > j.tMasuk + j.toleransi * 60000) { st = 'terlambat'; telat = Math.ceil((ts - j.tMasuk) / 60000); }
  if (jenis === 'pulang' && j.ada && j.kerja && ts < j.tPulang) st = 'pulang_cepat';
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
      var rows = absensiRentang_(tambahHari_(hari, -1), hari, function (r) { return r.status !== 'ditolak'; });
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
 *  NOTIFIKASI WA (Fonnte) + EMAIL + PENGUMUMAN (gas-notifikasi-wa-crm)
 *  - Antrean non-blocking: transaksi hanya menambah baris AntrianNotif
 *  - Pemicu tiap menit / notif.kuras memproses antrean (di luar kunci tulis)
 *  - Dua lapis saklar: saklar kanal + matriks per kejadian
 *  - Token Fonnte hanya di Script Properties (tampil tersamar)
 *  - Nomor: simpan 08…, kirim 62…
 *  - Blast ber-batch dengan jeda (anti-blokir), hormati opt-out
 *  - CRM kontak = data Karyawan (penerima pesan seluruhnya karyawan)
 * ============================================================
 */
function hp08_(hp) { var s = String(hp || '').replace(/[^\d]/g, ''); if (s.indexOf('62') === 0) s = '0' + s.slice(2); else if (s.indexOf('8') === 0) s = '0' + s; return s; }
function hp62_(hp) { var s = hp08_(hp); return s.indexOf('0') === 0 ? '62' + s.slice(1) : s; }
function hpValid_(hp) { return /^08\d{7,12}$/.test(hp08_(hp)); }
function emailValid_(e) { return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(e || '').trim()); }
function isiTemplate_(t, v) { return String(t || '').replace(/\{(\w+)\}/g, function (m, k) { return v[k] !== undefined && v[k] !== null ? String(v[k]) : ''; }); }
function waAktif_() { return settingYa_('NOTIF_WA_AKTIF') && !!prop_('FONNTE_TOKEN'); }
function emailAktif_() { return settingYa_('NOTIF_EMAIL_AKTIF'); }
function matriksNotif_() {
  var simpan = parseJson_(setting_('NOTIF_MATRIKS'), {}), tpl = parseJson_(setting_('NOTIF_TEMPLATE'), {}), out = {};
  Object.keys(NOTIF_EVENTS).forEach(function (e) {
    var d = NOTIF_EVENTS[e], s = simpan[e] || {}, t = tpl[e] || {};
    out[e] = { label: d.label, wa: s.wa !== undefined ? !!s.wa : d.wa, email: s.email !== undefined ? !!s.email : d.email, subjek: t.subjek || d.subjek, pesan: t.pesan || d.pesan, bawaan: { subjek: d.subjek, pesan: d.pesan } };
  });
  return out;
}
function penerimaDari_(k) { return { id: k.id, nama: k.nama, hp: k.no_hp, email: k.email }; }
function barisAntrian_(kanal, tujuan, nama, subjek, pesan, event, refId, blastId) {
  return { kanal: kanal, tujuan: tujuan, nama_penerima: nama || '', subjek: subjek || '', pesan: pesan, event: event, ref_id: refId || '', blast_id: blastId || '', status: 'Antri', percobaan: 0, respon: '', dibuat: waktu_(), dikirim: '' };
}
/** masukkan notifikasi ke antrean (tidak mengirim langsung). opsi.paksa = abaikan matriks kejadian. */
function kirimNotif_(event, daftar, opsi) {
  try {
    opsi = opsi || {};
    var waOn = waAktif_(), emOn = emailAktif_(); if (!waOn && !emOn) return 0;
    var m = matriksNotif_()[event]; if (!m) return 0;
    var pakaiWa = waOn && (m.wa || (opsi.paksa && NOTIF_EVENTS[event].wa)), pakaiEmail = emOn && (m.email || (opsi.paksa && NOTIF_EVENTS[event].email));
    if (opsi.paksa && !pakaiWa && !pakaiEmail) { pakaiWa = waOn; pakaiEmail = !waOn && emOn; }
    if (!pakaiWa && !pakaiEmail) return 0;
    var dasar = { institusi: setting_('NAMA_PERUSAHAAN'), link: setting_('APP_URL') || '(aplikasi Smart Attendance)' }, rows = [];
    daftar.forEach(function (d) {
      var p = d.penerima || {}, v = Object.assign({}, dasar, { nama: p.nama || 'Bapak/Ibu' }, d.vars || {});
      if (pakaiWa && hpValid_(p.hp)) rows.push(barisAntrian_('WA', hp62_(p.hp), p.nama, '', isiTemplate_(m.pesan, v), event, d.refId, ''));
      if (pakaiEmail && emailValid_(p.email)) rows.push(barisAntrian_('EMAIL', String(p.email).trim(), p.nama, isiTemplate_(m.subjek, v), isiTemplate_(m.pesan, v), event, d.refId, ''));
    });
    if (!rows.length) return 0;
    DB.append('AntrianNotif', rows);
    setProp_('ANTRIAN_ADA', '1');
    _NQ += rows.length;
    return rows.length;
  } catch (e) { console.error('kirimNotif_: ' + e.message); return 0; }
}
/** kirim ke HRD yang mencakup karyawan k (cadangan: Super Admin) */
function kirimKeAdmin_(event, k, vars, refId) {
  var hrd = DB.all('Karyawan').filter(function (o) {
    if (o.status !== 'aktif' || o.id === k.id || o.role !== 'HRD') return false;
    var cab = String(o.cakupan_cabang || '').split(',').filter(String); return !cab.length || cab.indexOf(k.id_cabang) > -1;
  });
  if (!hrd.length) hrd = DB.all('Karyawan').filter(function (o) { return o.status === 'aktif' && o.role === 'SUPERADMIN' && o.id !== k.id; });
  return kirimNotif_(event, hrd.map(function (o) { return { penerima: penerimaDari_(o), vars: vars, refId: refId }; }));
}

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
  if (!opsi.paksa && prop_('ANTRIAN_ADA') !== '1') return { diproses: 0 };
  var lock = LockService.getUserLock(); if (!lock.tryLock(opsi.tunggu || 3000)) return { diproses: 0, sibuk: true };
  var hasil = { diproses: 0, terkirim: 0, gagal: 0 };
  try {
    var sh = sheet_('AntrianNotif', false); if (!sh) return hasil;
    var last = sh.getLastRow(), mulai = Math.max(2, num_(prop_('ANTRIAN_MULAI'), 2));
    if (last < mulai) { setProp_('ANTRIAN_ADA', '0'); flushProp_(); return hasil; }
    var head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String), ix = {}; head.forEach(function (h, i) { ix[h] = i; });
    var n = Math.min(last - mulai + 1, 400), blok = sh.getRange(mulai, 1, n, head.length).getValues();
    var blast = petaId_(DB.all('BlastWA')), batas = opsi.maks || 30, waBiasa = [], emailBiasa = [], perBlast = {};
    blok.forEach(function (r, i) {
      if (r[ix.status] !== 'Antri') return;
      var bid = r[ix.blast_id];
      if (bid) {
        var b = blast[bid]; if (!b || b.status === 'Dihentikan') { r[ix.status] = 'Batal'; return; }
        var arr = perBlast[bid] = perBlast[bid] || []; if (arr.length < num_(b.ukuran_batch, 20)) arr.push(i);
        return;
      }
      if (r[ix.kanal] === 'WA' && waBiasa.length < batas) waBiasa.push(i);
      if (r[ix.kanal] === 'EMAIL' && emailBiasa.length < batas) emailBiasa.push(i);
    });
    var tandai = function (idxs, res) {
      idxs.forEach(function (i) {
        var r = blok[i]; r[ix.percobaan] = num_(r[ix.percobaan]) + 1; r[ix.respon] = res.respon || '';
        if (res.ok) { r[ix.status] = 'Terkirim'; r[ix.dikirim] = waktu_(); hasil.terkirim++; }
        else if (r[ix.percobaan] >= 3) { r[ix.status] = 'Gagal'; hasil.gagal++; }
        hasil.diproses++;
      });
    };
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
      ringBlast[bid] = { t: hasil.terkirim - t0, g: hasil.gagal - g0 };
    });
    sh.getRange(mulai, 1, n, head.length).setValues(blok);
    var maju = 0; while (maju < blok.length && blok[maju][ix.status] !== 'Antri') maju++;   // penunjuk antrean
    setProp_('ANTRIAN_MULAI', String(mulai + maju));
    if (mulai + maju > last) setProp_('ANTRIAN_ADA', '0');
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
/** pengingat otomatis bagi yang belum absen masuk (JAM_PENGINGAT) */
function pengingatOtomatis_() {
  var jam = setting_('JAM_PENGINGAT'); if (!jam || jamMenit_(jam) === null) return;
  var hari = tanggal_(), now = Date.now();
  if (prop_('PENGINGAT_TGL') === hari || jamMenit_(fmt_(new Date(), ZONA_DEFAULT, 'HH:mm')) < jamMenit_(jam)) return;
  if (!waAktif_() && !emailAktif_()) return;
  kunci_(function () {
    var kx = konteksHari_(hari, hari), n = 0;
    DB.all('Karyawan').forEach(function (k) {
      if (k.status !== 'aktif') return;
      var s = statusHari_(k, hari, kx, now); if (s.kode !== 'belum' || !s.jadwal.ada) return;
      n += kirimNotif_('PENGINGAT_ABSEN', [{ penerima: penerimaDari_(k), vars: { jam_masuk: s.jadwal.jam_masuk }, refId: k.id }]);
    });
    setProp_('PENGINGAT_TGL', hari);
    audit_(null, 'notif.pengingatOtomatis', '', '', null, { jumlah: n });
  });
}

function aksiNotifikasi_() {
  return {
    'notif.kuras': { tulis: true, lockSendiri: true, fn: function () { return prosesAntrianNotif({ maks: 15, tunggu: 500 }); } },

    'notif.get': { roles: ['SUPERADMIN', 'OWNER'], fn: function () {
      var token = prop_('FONNTE_TOKEN'), m = matriksNotif_(), ant = { antri: 0, terkirim: 0, gagal: 0 };
      DB.tail('AntrianNotif', 600).forEach(function (r) { if (r.status === 'Antri') ant.antri++; else if (r.status === 'Terkirim') ant.terkirim++; else if (r.status === 'Gagal') ant.gagal++; });
      var kuota = 0; try { kuota = MailApp.getRemainingDailyQuota(); } catch (e) { }
      return { wa_aktif: settingYa_('NOTIF_WA_AKTIF'), email_aktif: settingYa_('NOTIF_EMAIL_AKTIF'), token: { ada: !!token, samar: samarkan_(token) },
        kejadian: Object.keys(m).map(function (e) { return { id: e, label: m[e].label, wa: m[e].wa, email: m[e].email, subjek: m[e].subjek, pesan: m[e].pesan, bawaan: m[e].bawaan }; }),
        kuotaEmail: kuota, antrean: ant, terakhir: DB.tail('AntrianNotif', 15).map(function (r) { return { waktu: r.dibuat, kanal: r.kanal, tujuan: r.kanal === 'WA' ? String(r.tujuan).slice(0, 5) + '•••' + String(r.tujuan).slice(-3) : r.tujuan, event: r.event, status: r.status, respon: r.respon }; }) };
    } },

    'notif.simpan': { tulis: true, roles: ['SUPERADMIN'], fn: function (ctx, p) {
      var simpanSet = function (k, v) { var r = DB.get('Pengaturan', k); if (r) DB.update('Pengaturan', k, { nilai: v }); else DB.insert('Pengaturan', [{ id: k, nilai: v, keterangan: PENGATURAN_DEFAULT[k][1] }]); };
      if (p.wa_aktif !== undefined) simpanSet('NOTIF_WA_AKTIF', p.wa_aktif ? 'ya' : 'tidak');
      if (p.email_aktif !== undefined) simpanSet('NOTIF_EMAIL_AKTIF', p.email_aktif ? 'ya' : 'tidak');
      if (p.kejadian) {
        var mat = {}, tpl = {};
        (p.kejadian || []).forEach(function (e) {
          if (!NOTIF_EVENTS[e.id]) return; mat[e.id] = { wa: !!e.wa, email: !!e.email };
          var d = NOTIF_EVENTS[e.id], ps = teks_(e.pesan, 1500), sj = teks_(e.subjek, 150);
          if ((ps && ps !== d.pesan) || (sj && sj !== d.subjek)) tpl[e.id] = { pesan: ps && ps !== d.pesan ? ps : '', subjek: sj && sj !== d.subjek ? sj : '' };
        });
        simpanSet('NOTIF_MATRIKS', JSON.stringify(mat)); simpanSet('NOTIF_TEMPLATE', JSON.stringify(tpl));
      }
      // Rahasia Kelas A: hanya kunci di allowlist, kosong = tidak berubah, __HAPUS__ = hapus
      var tok = String(p.token || '').trim();
      if (tok === '__HAPUS__') delProp_('FONNTE_TOKEN');
      else if (tok) { wajib_(/^[A-Za-z0-9!@#$%^&*()_+\-=.]{10,100}$/.test(tok), 'Format token Fonnte tidak valid.', { token: 'Periksa token.' }); setProp_('FONNTE_TOKEN', tok); }
      audit_(ctx, 'notif.simpan', 'Pengaturan', '', null, { wa_aktif: p.wa_aktif, email_aktif: p.email_aktif, token: tok ? '[DIUBAH]' : '' });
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
      var calon = DB.all('Karyawan').filter(function (k) { return k.status === 'aktif' && hpValid_(k.no_hp) && !k.status_wa; }).slice(0, 50);
      if (!calon.length) calon = DB.all('Karyawan').filter(function (k) { return k.status === 'aktif' && hpValid_(k.no_hp); }).slice(0, 50);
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

    /* ---------- Pengumuman (blast) ---------- */
    'blast.list': { roles: ['SUPERADMIN', 'HRD'], fn: function (ctx) {
      var lingkup = cakupan_(ctx.me);
      return { daftar: DB.all('BlastWA').sort(function (a, b) { return a.tanggal < b.tanggal ? 1 : -1; }).slice(0, 50).map(function (b) {
          return { id: b.id, judul: b.judul, pesan: b.pesan, sasaran: parseJson_(b.sasaran, {}), kanal: b.kanal, total: num_(b.total), terkirim: num_(b.terkirim), gagal: num_(b.gagal), ukuran_batch: num_(b.ukuran_batch), jeda: num_(b.jeda_detik), status: b.status, oleh: namaRef_('Karyawan', b.dibuat_oleh), tanggal: b.tanggal, selesai: b.selesai };
        }),
        kanal: { wa: waAktif_(), email: emailAktif_() },
        penerima: DB.all('Karyawan').filter(function (k) { return k.status === 'aktif' && lingkup(k); }).map(function (k) { return { id_departemen: k.id_departemen, id_cabang: k.id_cabang, role: k.role, hp: hpValid_(k.no_hp) ? 1 : 0, email: emailValid_(k.email) ? 1 : 0, optout: num_(k.optout_pengumuman) === 1 ? 1 : 0, wa: k.status_wa }; }) };
    } },
    'blast.buat': { tulis: true, roles: ['SUPERADMIN', 'HRD'], fn: function (ctx, p) {
      var judul = teks_(p.judul, 120), pesan = teks_(p.pesan, 2000), kanal = p.kanal === 'EMAIL' ? 'EMAIL' : 'WA', f = {};
      if (!judul) f.judul = 'Wajib diisi.'; if (pesan.length < 5) f.pesan = 'Minimal 5 karakter.';
      if (Object.keys(f).length) throw galat_('VALIDATION', 'Periksa isian pengumuman.', f);
      wajib_(kanal === 'WA' ? waAktif_() : emailAktif_(), 'Kanal ' + (kanal === 'WA' ? 'WhatsApp' : 'email') + ' belum aktif. Aktifkan di Pengaturan → Notifikasi.');
      var s = p.sasaran || {}, lingkup = cakupan_(ctx.me), ukuran = [10, 20, 50].indexOf(num_(p.ukuran_batch)) > -1 ? num_(p.ukuran_batch) : 20, jeda = Math.max(3, Math.min(8, num_(p.jeda_detik, 5)));
      var penerima = DB.all('Karyawan').filter(function (k) {
        return k.status === 'aktif' && lingkup(k) && num_(k.optout_pengumuman) !== 1 && (!s.id_departemen || k.id_departemen === s.id_departemen) && (!s.id_cabang || k.id_cabang === s.id_cabang) &&
          (!s.role || k.role === s.role) && (kanal === 'WA' ? hpValid_(k.no_hp) && k.status_wa !== 'Tidak Terdaftar' : emailValid_(k.email));
      });
      wajib_(penerima.length, 'Tidak ada penerima yang cocok dengan sasaran ini.');
      var b = { judul: judul, pesan: pesan, sasaran: JSON.stringify(s), kanal: kanal, total: penerima.length, terkirim: 0, gagal: 0, ukuran_batch: ukuran, jeda_detik: jeda, status: 'Berjalan', dibuat_oleh: ctx.me.id, tanggal: waktu_(), selesai: '' };
      DB.insert('BlastWA', [b]);
      var dasar = { institusi: setting_('NAMA_PERUSAHAAN'), link: setting_('APP_URL'), judul: judul };
      DB.append('AntrianNotif', penerima.map(function (k) {
        var v = Object.assign({}, dasar, { nama: k.nama }), isi = isiTemplate_(pesan, v);
        return barisAntrian_(kanal, kanal === 'WA' ? hp62_(k.no_hp) : k.email, k.nama, judul, isi, 'PENGUMUMAN', k.id, b.id);
      }));
      setProp_('ANTRIAN_ADA', '1');
      audit_(ctx, 'blast.buat', 'BlastWA', b.id, null, { judul: judul, total: penerima.length, kanal: kanal });
      return { id: b.id, total: penerima.length, estimasiMenit: Math.ceil(penerima.length / ukuran) };
    } },
    'blast.hentikan': { tulis: true, roles: ['SUPERADMIN', 'HRD'], fn: function (ctx, p) {
      var b = DB.get('BlastWA', p.id); wajib_(b && b.status === 'Berjalan', 'Pengumuman tidak sedang berjalan.');
      DB.update('BlastWA', b.id, { status: 'Dihentikan', selesai: waktu_() });
      audit_(ctx, 'blast.hentikan', 'BlastWA', b.id);
      return { ok: true };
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
    tanggal_masuk: ['tanggal masuk', 'tgl masuk', 'tanggal bergabung', 'join date', 'mulai kerja'] },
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
      if (target === 'Hari_Libur') data = { tanggal: kunci, keterangan: teks_(ambil(r, 'keterangan'), 100) || 'Libur' };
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
      var lama = DB.find('Karyawan', function (k) { return String(k.nik).toLowerCase() === nik.toLowerCase(); });
      if (lama) {                                      // kebijakan terarah: peran/status/sandi aplikasi baru tidak ditimpa
        var beda = ['nama', 'email', 'no_hp', 'jabatan', 'id_departemen', 'id_cabang', 'id_jadwal', 'tanggal_masuk'].filter(function (f) { return data[f] && String(lama[f]) !== String(data[f]); });
        if (!beda.length) { res.lewati++; return; }
        var patch = {}; beda.forEach(function (f) { patch[f] = data[f]; }); if (!dry) DB.update('Karyawan', lama.id, patch); res.ubah++;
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
    var kol = SKEMA[t].map(function (c) { var tipe = /^(lat|lng|akurasi_gps|skor_wajah|skor_risiko|jarak_ke_kantor|durasi|total_jam|jatah|terpakai|sisa|radius_meter|toleransi_menit|telat_menit|skor|ts|percobaan|total|terkirim|gagal|ukuran_batch|jeda_detik)$/.test(c) ? 'numeric' : /(^|_)(at|tanggal|waktu)$|^tanggal_/.test(c) ? 'text' : 'text';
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
function setupAppEnvironment() {
  var log = [];
  // 1) Folder Drive & spreadsheet (pakai ulang bila sudah ada)
  var ss = null, root = null;
  if (prop_('SPREADSHEET_ID')) { try { ss = SpreadsheetApp.openById(prop_('SPREADSHEET_ID')); } catch (e) { ss = null; } }
  if (prop_('FOLDER_ROOT')) { try { root = DriveApp.getFolderById(prop_('FOLDER_ROOT')); } catch (e) { root = null; } }
  if (!root) { root = DriveApp.createFolder('📁 Smart Attendance'); setProp_('FOLDER_ROOT', root.getId()); log.push('Folder Drive dibuat.'); }
  var pastikanFolder = function (key, nama) { var f = null; if (prop_(key)) { try { f = DriveApp.getFolderById(prop_(key)); } catch (e) { f = null; } } if (!f) { f = subFolder_(root, nama); setProp_(key, f.getId()); } return f; };
  pastikanFolder('FOLDER_BUKTI', 'Bukti_Absensi'); pastikanFolder('FOLDER_REFERENSI', 'Referensi_Wajah'); pastikanFolder('FOLDER_LAMPIRAN', 'Lampiran_Pengajuan'); pastikanFolder('FOLDER_BACKUP', 'Backup');
  if (!ss) {
    ss = SpreadsheetApp.create('🗃️ Database · Smart Attendance');
    DriveApp.getFileById(ss.getId()).moveTo(root);
    setProp_('SPREADSHEET_ID', ss.getId()); log.push('Spreadsheet dibuat: ' + ss.getUrl());
  }
  ss.setSpreadsheetTimeZone(ZONA_DEFAULT);
  _SS = ss; _SH = {};
  // 2) Tab sesuai skema + upgrade kolom
  Object.keys(SKEMA).forEach(function (t) { if (TAB_PARTISI[t]) return; if (!ss.getSheetByName(t)) { buatTab_(ss, t); log.push('Tab ' + t + ' dibuat.'); } });
  var bulanIni = tabAbsensi_(tanggal_()); if (!ss.getSheetByName(bulanIni)) { buatTab_(ss, bulanIni); log.push('Tab ' + bulanIni + ' dibuat.'); }
  var awal = ss.getSheetByName('Sheet1') || ss.getSheetByName('Lembar1'); if (awal && ss.getSheets().length > 1) ss.deleteSheet(awal);
  skemaUpgrade_(ss).forEach(function (x) { log.push('Kolom baru → ' + x); });
  // 3) Rahasia Kelas A (dibangkitkan sekali, tidak ditimpa)
  if (!prop_('SESSION_SECRET')) { setProp_('SESSION_SECRET', acak_(64)); log.push('SESSION_SECRET dibuat.'); }
  if (!prop_('ENC_KEY')) { setProp_('ENC_KEY', acak_(64)); log.push('ENC_KEY (enkripsi biometrik) dibuat.'); }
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
  try { pengingatOtomatis_(); } catch (e) { console.error('pengingat: ' + e.message); }
  if (prop_('KEEP_WARM', 'on') !== 'off' && setting_('KEEP_WARM') !== 'off') { try { hangatkan_('tick'); } catch (e) { } }
}
/** pemicu harian 01:00: backup + retensi foto */
function pemicuHarian() {
  try { buatBackup_(); } catch (e) { console.error('backup: ' + e.message); }
  try { retensiFoto_(); } catch (e) { console.error('retensi: ' + e.message); }
  try { kunci_(function () { audit_(null, 'sistem.harian', '', '', null, { tanggal: tanggal_() }); }); } catch (e) { }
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

/* ---------- Data contoh (opsional, untuk uji coba) ---------- */
function isiDataContoh() {
  var NAMA = ['Budi Santoso', 'Siti Rahmawati', 'Andi Pratama', 'Dewi Lestari', 'Rizky Maulana', 'Putri Anggraini', 'Agus Setiawan', 'Rina Wulandari', 'Fajar Nugroho', 'Maya Sari',
    'Hendra Wijaya', 'Lina Marlina', 'Yoga Saputra', 'Nur Aisyah', 'Dimas Kurniawan', 'Ayu Kartika', 'Bayu Firmansyah', 'Intan Permata', 'Eko Prasetyo', 'Sri Wahyuni'];
  var hasil = [];
  kunci_(function () {
    if (DB.all('Karyawan').length > 3) { hasil.push('Data contoh sudah ada.'); return; }
    var dep = DB.all('Departemen'), cab = DB.all('Cabang')[0], jad = DB.all('Jadwal')[0], demo = prop_('DEMO_MODE') === '1';
    if (DB.all('Cabang').length < 2) DB.insert('Cabang', [{ nama: 'Cabang Bandung', alamat: 'Jl. Asia Afrika, Bandung', lat: -6.921831, lng: 107.607048, radius_meter: 120, zona_waktu: ZONA_DEFAULT }]);
    var akunDemo = [['hrd', 'Hana Rahmadani', 'HRD', 'HRD Manager'], ['owner', 'Oki Hermawan', 'OWNER', 'Direktur Utama'], ['manager', 'Mira Susanti', 'MANAGER', 'Manager Operasional'], ['karyawan', 'Budi Santoso', 'KARYAWAN', 'Staf Operasional']];
    var buat = function (nik, nama, role, jabatan, di, penanda) {
      var sandi = demo ? 'Demo12345' : sandiAcak_(10), salt = uuid_();
      var r = { nik: nik, nama: nama, email: nik.toLowerCase().replace(/[^a-z0-9]/g, '') + '@contoh.co.id', no_hp: '0812' + (10000000 + di * 7919).toString().slice(0, 8), id_departemen: dep[di % dep.length].id, id_cabang: cab.id,
        jabatan: jabatan, id_jadwal: jad.id, role: role, status: 'aktif', password_hash: hashPass_(sandi, salt), salt: salt, wajib_ganti_sandi: 0, sesi_ver: 0,
        tanggal_masuk: tambahHari_(tanggal_(), -400), token_qr: tokenQrBaru_(), penanda: penanda || '', optout_pengumuman: 0 };
      DB.insert('Karyawan', [r]); hasil.push(nik + ' / ' + sandi + ' (' + LABEL_PERAN[role] + ')'); return r;
    };
    var ak = akunDemo.map(function (a, i) { return buat(a[0], a[1], a[2], a[3], i + 1, a[2] === 'HRD' ? 'PETUGAS_SCAN' : ''); });
    DB.update('Departemen', dep[1].id, { id_manager: ak[2].id });
    var semua = ak.slice();
    NAMA.slice(1).forEach(function (n, i) { semua.push(buat('2024' + ('0' + (i + 10)).slice(-4), n, 'KARYAWAN', ['Staf Operasional', 'Staf Keuangan', 'Staf Umum', 'Teknisi', 'Admin'][i % 5], i + 5)); });
    // absensi 20 hari terakhir (contoh, metode IMPOR agar tidak tampak seperti verifikasi wajah asli)
    var hariIni = tanggal_(), libur = setLibur_();
    for (var h = 20; h >= 1; h--) {
      var tgl = tambahHari_(hariIni, -h);
      semua.forEach(function (k, ix) {
        var j = jadwalPada_(k, tgl, libur); if (!j.kerja) return;
        var acak = (ix * 37 + h * 13) % 100; if (acak < 4) return;                  // ±4% alpa
        var telat = acak > 85 ? 5 + (acak % 25) : 0, menitMasuk = -15 + (acak % 14) + (telat ? j.toleransi + telat : 0);
        var tsM = j.tMasuk + menitMasuk * 60000, tsP = j.tPulang + ((acak % 40) - 5) * 60000, st = telat ? 'terlambat' : 'valid';
        var lat = +cab.lat + ((acak % 7) - 3) * 0.00012, lng = +cab.lng + ((acak % 5) - 2) * 0.00012;
        DB.insert(tabAbsensi_(tgl), [
          { id_karyawan: k.id, tanggal: tgl, jenis: 'masuk', waktu_server: fmt_(new Date(tsM), ZONA_DEFAULT, 'yyyy-MM-dd HH:mm:ss'), ts: tsM, lat: lat, lng: lng, akurasi_gps: 8 + acak % 20, jarak_ke_kantor: 10 + acak % 60, id_cabang: cab.id,
            skor_wajah: 88 + acak % 10, status_liveness: 'lolos', status: acak === 50 ? 'ditandai' : st, status_dasar: st, telat_menit: telat ? Math.ceil((tsM - j.tMasuk) / 60000) : 0, skor_risiko: acak === 50 ? 45 : 0,
            sinyal: acak === 50 ? JSON.stringify([{ k: 'selisih_jam', b: 30, l: 'Jam HP berbeda 9 menit dari server' }, { k: 'batas_radius', b: 20, l: 'Di tepi radius' }]) : '', metode: 'IMPOR', catatan: 'Data contoh' },
          { id_karyawan: k.id, tanggal: tgl, jenis: 'pulang', waktu_server: fmt_(new Date(tsP), ZONA_DEFAULT, 'yyyy-MM-dd HH:mm:ss'), ts: tsP, lat: lat, lng: lng, akurasi_gps: 10, jarak_ke_kantor: 20 + acak % 50, id_cabang: cab.id,
            skor_wajah: 90, status_liveness: 'lolos', status: tsP < j.tPulang ? 'pulang_cepat' : 'valid', status_dasar: tsP < j.tPulang ? 'pulang_cepat' : 'valid', telat_menit: 0, skor_risiko: 0, metode: 'IMPOR', catatan: 'Data contoh' }]);
        if (acak === 50) DB.insert('Log_Kecurigaan', [{ id_absensi: '', bulan: bulanKey_(tgl), id_karyawan: k.id, tanggal: tgl, jenis_sinyal: 'selisih_jam,batas_radius', detail: 'Jam HP berbeda 9 menit dari server; Di tepi radius', skor: 50, tingkat: 'sedang', status_tindak_lanjut: 'baru' }]);
      });
    }
    // pengajuan contoh
    DB.insert('Pengajuan', [
      { id_karyawan: semua[5].id, jenis: 'cuti', kategori: 'Tahunan', tanggal_mulai: tambahHari_(hariIni, 7), tanggal_selesai: tambahHari_(hariIni, 9), jam_mulai: '', jam_selesai: '', durasi: 3, alasan: 'Acara keluarga di luar kota', lampiran: '', status: 'menunggu', tahap: 1, id_penyetuju: '' },
      { id_karyawan: semua[6].id, jenis: 'izin', kategori: 'Sakit', tanggal_mulai: hariIni, tanggal_selesai: hariIni, jam_mulai: '', jam_selesai: '', durasi: 1, alasan: 'Demam, sudah ke dokter', lampiran: '', status: 'menunggu', tahap: 1, id_penyetuju: '' },
      { id_karyawan: semua[7].id, jenis: 'lembur', kategori: 'Lembur', tanggal_mulai: tambahHari_(hariIni, -2), tanggal_selesai: tambahHari_(hariIni, -2), jam_mulai: '17:00', jam_selesai: '20:00', durasi: 3, alasan: 'Penyelesaian laporan bulanan', lampiran: '', status: 'menunggu', tahap: 1, id_penyetuju: '' },
      { id_karyawan: semua[8].id, jenis: 'cuti', kategori: 'Tahunan', tanggal_mulai: tambahHari_(hariIni, -12), tanggal_selesai: tambahHari_(hariIni, -11), jam_mulai: '', jam_selesai: '', durasi: 2, alasan: 'Liburan keluarga', lampiran: '', status: 'disetujui', tahap: 1, id_penyetuju: ak[0].id, tanggal_keputusan: waktu_() }]);
    DB.insert('Hari_Libur', [{ tanggal: tanggal_().slice(0, 4) + '-12-25', keterangan: 'Hari Raya Natal' }, { tanggal: (+tanggal_().slice(0, 4) + 1) + '-01-01', keterangan: 'Tahun Baru Masehi' }]);
  });
  Logger.log('✅ Data contoh:\n' + hasil.join('\n'));
  return hasil;
}

  function __reset() { _DB = {}; _PEND = {}; _APP = {}; _NQ = 0; _PROP = null; _PROP_UBAH = {}; _PROP_HAPUS = {}; _VERS = null; _SS = null; _SH = {}; }
  function siap() {
    if (!G._state.props.SPREADSHEET_ID) { G._state.props.DEMO_MODE = '1'; __reset(); setupAppEnvironment(); __reset(); isiDataContoh(); __reset(); simpan(G._state); }
    return Promise.resolve();
  }
  function post(body) {
    return new Promise(function (ok) {
      setTimeout(function () { __reset(); var r = doPost({ postData: { contents: body } }); ok(JSON.parse(r.getContent())); }, 84 + Math.random() * 56);
    });
  }
  return { siap: siap, post: post, G: G, reset: function () { localStorage.removeItem(KUNCI); location.reload(); } };
})();
