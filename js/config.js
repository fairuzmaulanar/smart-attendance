/* ============================================================
   KONFIGURASI FRONTEND: satu-satunya berkas yang perlu diubah.
   Tempel URL Web App Google Apps Script (berakhiran /exec).
   Biarkan kosong ('') untuk MODE DEMO (data tersimpan di peramban).
   Jangan menaruh token/rahasia apa pun di berkas ini.
   ============================================================ */
window.CONFIG = {
  GAS_API_URL: 'https://script.google.com/macros/s/AKfycbzOWFmk-0sgxcrqLpU-wg0oV8VtWVCmhMj4ynKQ4Vm30adcdCnVJ2nWMZ377uH62Ctx/exec',
  NAMA_PERUSAHAAN: '',  // opsional: nama di halaman login untuk perangkat yang belum pernah masuk
  TOMBOL_DEMO: true     // tombol akun demo di halaman login. Ubah ke false saat aplikasi sudah dipakai karyawan
};
