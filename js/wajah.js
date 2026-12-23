/* ============================================================
   WAJAH & GPS: face-api.js (dihosting sendiri, tanpa CDN)
   Deteksi wajah, landmark 68 titik (kedip/tengok), ekspresi (senyum),
   deskriptor 128-d untuk dicocokkan DI SERVER.
   Catatan jujur: pemeriksaan di peramban bisa dimanipulasi penyerang
   canggih; server tetap membandingkan deskriptor, menghitung skor
   risiko, dan HRD meninjau kasus yang ditandai.
   ============================================================ */
'use strict';
var Wajah = {
  _siap: null, stream: null, VERSI: 'face-api-1.7.15/tiny+lm68+rec',
  siapkan: function (prog) {
    if (this._siap) return this._siap;
    var self = this, URL_M = 'vendor/face-api/model';
    prog = prog || function () { };
    this._siap = muatSkrip('vendor/face-api/face-api.js').then(function () {
      prog('Menyiapkan mesin pengenal wajah…', 10);
      var tf = faceapi.tf;
      return tf.setBackend('webgl').catch(function () { return false; }).then(function (ok) { if (ok === false || tf.getBackend() !== 'webgl') return tf.setBackend('cpu'); }).then(function () { return tf.ready(); });
    }).then(function () { prog('Memuat model deteksi wajah (1/4)…', 25); return faceapi.nets.tinyFaceDetector.loadFromUri(URL_M); })
      .then(function () { prog('Memuat model titik wajah (2/4)…', 45); return faceapi.nets.faceLandmark68Net.loadFromUri(URL_M); })
      .then(function () { prog('Memuat model ekspresi (3/4)…', 60); return faceapi.nets.faceExpressionNet.loadFromUri(URL_M); })
      .then(function () { prog('Memuat model pengenal wajah (4/4)…', 75); return faceapi.nets.faceRecognitionNet.loadFromUri(URL_M); })
      .then(function () { prog('Siap', 100); return true; })
      .catch(function (e) { self._siap = null; throw new Error('Model pengenal wajah gagal dimuat. Periksa koneksi lalu coba lagi. (' + (e && e.message || e) + ')'); });
    return this._siap;
  },
  opsi: function (ukuran) { return new faceapi.TinyFaceDetectorOptions({ inputSize: ukuran || 320, scoreThreshold: 0.5 }); },
  kameraMulai: function (video) {
    var self = this;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return Promise.reject(Object.assign(new Error('Peramban ini tidak mendukung kamera. Gunakan Chrome atau Safari terbaru.'), { kode: 'TIDAK_DIDUKUNG' }));
    return navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } } }).then(function (s) {
      self.stream = s; video.srcObject = s; video.setAttribute('playsinline', ''); video.muted = true;
      return new Promise(function (ok) { video.onloadedmetadata = function () { video.play().then(ok, ok); }; });
    }, function (e) {
      var izin = e && (e.name === 'NotAllowedError' || e.name === 'SecurityError');
      throw Object.assign(new Error(izin ? 'Izin kamera ditolak.' : 'Kamera tidak dapat dibuka (' + (e && e.name || 'galat') + ').'), { kode: izin ? 'IZIN_KAMERA' : 'KAMERA' });
    });
  },
  kameraHenti: function () { if (this.stream) { this.stream.getTracks().forEach(function (t) { t.stop(); }); this.stream = null; } },
  _jarak: function (a, b) { return Math.hypot(a.x - b.x, a.y - b.y); },
  _ear: function (p, i) { var J = this._jarak; return (J(p[i + 1], p[i + 5]) + J(p[i + 2], p[i + 4])) / (2 * J(p[i], p[i + 3]) || 1); },
  _kanvas: null,
  kecerahan: function (video) {
    var c = this._kanvas || (this._kanvas = document.createElement('canvas')); c.width = 32; c.height = 24;
    var x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(video, 0, 0, 32, 24);
    var d = x.getImageData(0, 0, 32, 24).data, s = 0; for (var i = 0; i < d.length; i += 4) s += d[i] * .299 + d[i + 1] * .587 + d[i + 2] * .114;
    return s / (d.length / 4);
  },
  /** satu kali analisis frame: jumlah wajah, yaw, EAR, senyum, posisi */
  analisis: function (video) {
    var self = this;
    return faceapi.detectAllFaces(video, this.opsi(320)).withFaceLandmarks().withFaceExpressions().then(function (hasil) {
      var o = { n: hasil.length, cerah: self.kecerahan(video) };
      if (hasil.length !== 1) return o;
      var h = hasil[0], p = h.landmarks.positions, box = h.detection.box, vw = video.videoWidth || 640, vh = video.videoHeight || 480;
      var mata = { x: (p[36].x + p[45].x) / 2, y: (p[36].y + p[45].y) / 2 }, iod = self._jarak(p[36], p[45]) || 1;
      o.yaw = (p[30].x - mata.x) / iod;                            // + = menoleh ke kiri pengguna (gambar kamera tidak dicerminkan)
      o.ear = (self._ear(p, 36) + self._ear(p, 42)) / 2;
      o.senyum = h.expressions.happy || 0;
      o.ukuran = box.width / vw;
      o.tengah = Math.abs((box.x + box.width / 2) / vw - .5) < .2 && Math.abs((box.y + box.height / 2) / vh - .48) < .22;
      o.skor = h.detection.score;
      return o;
    });
  },
  deskriptor: function (video) {
    return faceapi.detectSingleFace(video, this.opsi(416)).withFaceLandmarks().withFaceDescriptor().then(function (h) { return h ? Array.prototype.slice.call(h.descriptor).map(function (v) { return Math.round(v * 1e5) / 1e5; }) : null; });
  },
  foto: function (video, lebar, kualitas) {
    var w = lebar || 480, vw = video.videoWidth || 640, vh = video.videoHeight || 480, h = Math.round(w * vh / vw), c = document.createElement('canvas');
    c.width = w; c.height = h; c.getContext('2d').drawImage(video, 0, 0, w, h);
    return c.toDataURL('image/jpeg', kualitas || .72);
  }
};

/* ---------- GPS: pantau, simpan bacaan terbaik ---------- */
var GPS = {
  id: null, bacaan: [], galat: null,
  mulai: function (cb) {
    var self = this; this.bacaan = []; this.galat = null;
    if (!navigator.geolocation) { this.galat = { kode: 'TIDAK_DIDUKUNG', pesan: 'Perangkat tidak mendukung GPS.' }; cb && cb(null, this.galat); return; }
    this.id = navigator.geolocation.watchPosition(function (p) {
      var b = { lat: p.coords.latitude, lng: p.coords.longitude, akurasi: p.coords.accuracy, ts: p.timestamp || Date.now(), alt: p.coords.altitude, speed: p.coords.speed, diterima: Date.now() };
      self.bacaan.push(b); if (self.bacaan.length > 20) self.bacaan.shift(); self.galat = null; cb && cb(self.terbaik());
    }, function (e) {
      self.galat = { kode: e.code === 1 ? 'IZIN_GPS' : e.code === 3 ? 'GPS_LAMA' : 'GPS', pesan: e.code === 1 ? 'Izin lokasi ditolak.' : e.code === 3 ? 'Sinyal GPS belum didapat.' : 'Lokasi tidak dapat dibaca.' };
      cb && cb(self.terbaik(), self.galat);
    }, { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 });
  },
  henti: function () { if (this.id !== null && navigator.geolocation) navigator.geolocation.clearWatch(this.id); this.id = null; },
  terbaik: function () {
    var kini = Date.now(), segar = this.bacaan.filter(function (b) { return kini - b.diterima < 30000; });
    return segar.sort(function (a, b) { return a.akurasi - b.akurasi; })[0] || null;
  }
};

/* ---------- Mesin liveness: tantangan acak dari server ---------- */
var INSTRUKSI = {
  kedip: { judul: 'Kedipkan mata', sub: 'Kedipkan kedua mata perlahan', ikon: 'eye' },
  kiri: { judul: 'Tengok ke kiri', sub: 'Putar kepala perlahan ke arah kiri Anda', ikon: 'arrow-left' },
  kanan: { judul: 'Tengok ke kanan', sub: 'Putar kepala perlahan ke arah kanan Anda', ikon: 'arrow-right' },
  senyum: { judul: 'Tersenyum', sub: 'Tersenyumlah lebar sejenak', ikon: 'smile' },
  depan: { judul: 'Hadap ke depan', sub: 'Posisikan wajah di dalam oval dan diam sejenak', ikon: 'scan-face' }
};
function Liveness(tantangan) { this.t = tantangan.slice(); this.i = 0; this.mulai = Date.now(); this.lolos = []; this.dasarEar = []; this.pejam = false; this.mulaiLangkah = Date.now(); this.netral = true; }
/** kembalikan {selesai, berubah, gagalWaktu} */
Liveness.prototype.proses = function (o) {
  if (this.i >= this.t.length) return { selesai: true };
  var kini = this.t[this.i], ok = false;
  if (Date.now() - this.mulaiLangkah > 12000) return { gagalWaktu: true, kini: kini };
  if (o.n !== 1 || o.yaw === undefined) return {};
  if (kini === 'kedip') {
    if (!this.pejam && o.ear > .2) { this.dasarEar.push(o.ear); if (this.dasarEar.length > 12) this.dasarEar.shift(); }
    var dasar = this.dasarEar.length ? this.dasarEar.slice().sort()[Math.floor(this.dasarEar.length / 2)] : .28;
    if (!this.pejam && this.dasarEar.length >= 3 && o.ear < Math.min(.2, dasar * .72)) this.pejam = true;
    else if (this.pejam && o.ear > dasar * .85) ok = true;
  } else if (kini === 'kiri') ok = o.yaw > .17;
  else if (kini === 'kanan') ok = o.yaw < -.17;
  else if (kini === 'senyum') ok = o.senyum > .75;
  if (ok) { this.lolos.push(kini); this.i++; this.mulaiLangkah = Date.now(); this.pejam = false; return { berubah: true, selesai: this.i >= this.t.length }; }
  return {};
};
Liveness.prototype.hasil = function () { return { lolos: this.i >= this.t.length, langkah: this.lolos, durasi: Date.now() - this.mulai }; };
window.Wajah = Wajah; window.GPS = GPS; window.Liveness = Liveness; window.INSTRUKSI = INSTRUKSI;
