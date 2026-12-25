/* ============================================================
   TEMA terang / gelap / ikuti sistem
   Dimuat sinkron di <head> agar tidak ada kedipan tema saat halaman dibuka.
   Pilihan disimpan di peramban ini saja (localStorage 'sa_tema').
   ============================================================ */
(function () {
  'use strict';
  var KUNCI = 'sa_tema', media = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  function baca() { try { var v = localStorage.getItem(KUNCI); return v === 'terang' || v === 'gelap' ? v : 'sistem'; } catch (e) { return 'sistem'; } }
  function efektif(mode) { return mode === 'sistem' ? (media && media.matches ? 'gelap' : 'terang') : mode; }
  function terapkan(beritahu) {
    var t = efektif(baca()), root = document.documentElement;
    if (root.getAttribute('data-tema') === t && !beritahu) return;
    root.setAttribute('data-tema', t);
    var m = document.querySelector('meta[name=theme-color]'); if (m) m.setAttribute('content', t === 'gelap' ? '#0B1628' : '#F1F4F9');
    if (beritahu) { try { window.dispatchEvent(new CustomEvent('temaberubah', { detail: t })); } catch (e) { } }
  }
  window.Tema = {
    mode: baca,
    efektif: function () { return efektif(baca()); },
    atur: function (mode) { try { if (mode === 'sistem') localStorage.removeItem(KUNCI); else localStorage.setItem(KUNCI, mode); } catch (e) { } terapkan(true); }
  };
  if (media) { var ubah = function () { if (baca() === 'sistem') terapkan(true); }; if (media.addEventListener) media.addEventListener('change', ubah); else if (media.addListener) media.addListener(ubah); }
  terapkan(false);
})();
