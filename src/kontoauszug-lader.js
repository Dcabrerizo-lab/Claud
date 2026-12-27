// Kontoauszug erst bei Bedarf laden (Startgröße der vollen Fassung unter 3072 KB, test/dom-test.js „sprachladen“ und test/app-test.js;
// Entscheidung David 05.12.2026). Aufbau wie src/ausfuellhilfe-lader.js:
// Beim Start steht nur dieser kleine Lader im Skript. Das Modul src/kontoauszug.js legt scripts/build.js (kontoauszugCode) so ab:
//  - Web: gepackter Datenblock <script type="application/json" id="solo-daten-kontoauszug"> ["deflate-raw", Länge, Base64] am Dateiende
//    (wird nicht ausgeführt). Beim ersten Öffnen: entpacken (SprachLaden.entpacke, ohne Netz) und als Skript-Element einfügen (läuft sofort).
//    Die CSP erlaubt genau diesen Code über seine SHA-256-Prüfsumme (scripts/build.js ohneInline); kein eval, kein new Function.
//  - App: eigene Datei im Paket, <meta name="solo-kontoauszug" content="module/kontoauszug.js"> (script-src 'self', ohne Netz).
// Das geladene Modul ersetzt die globale Variable Kontoauszug; der Lader gibt den Kontext (init, auch Texterkennung über einText) weiter.
// Lädt das Modul nicht: verständliche Meldung am Knopf (kto.ui.ladeFehler), keine leere Seite.
// Übersetzungen (kto.*) kommen mit der Sprache (src/lang/kontoauszug/, src/sprachladen.js).
/* global SprachLaden, I18N */
/* exported Kontoauszug */
var Kontoauszug = (function () {
  'use strict';
  // Deutsch und Einfache Sprache wie UI.knopf und UI.ladeFehler in src/kontoauszug.js (Gleichheit prüft test/test-kontoauszug-dom.js)
  var TEXT = {
    knopf: ['Werte vom Kontoauszug übernehmen', 'Werte vom Konto-Auszug nehmen'],
    ladeFehler: ['Das hat nicht geklappt. Bitte öffne SoLo neu und versuche es noch einmal. Du kannst die Werte auch selbst eintragen.', 'Das hat nicht geklappt. Bitte öffne SoLo neu. Du kannst die Werte auch selbst eintragen.']
  };
  var ctx = null, echt = null, laeuft = false, warten = [], lader;
  function sprache() { return ctx && ctx.lang ? ctx.lang() : 'de'; }
  function uebersetzt() { var l = sprache(); return l === 'de' || (typeof I18N !== 'undefined' && !!I18N[l] && typeof I18N[l]['kto.ui.h'] === 'string'); }
  function text(k) {
    var l = sprache(), d = l !== 'de' && typeof I18N !== 'undefined' && I18N[l];
    return d && typeof d['kto.ui.' + k] === 'string' ? d['kto.ui.' + k] : TEXT[k][ctx && ctx.einfach && ctx.einfach() ? 1 : 0];
  }
  function fertig() {
    laeuft = false;
    if (!echt && window.Kontoauszug && window.Kontoauszug !== lader) { echt = window.Kontoauszug; if (ctx) echt.init(ctx); }
    var w = warten; warten = [];
    w.forEach(function (f) { f(echt); });
  }
  function ausBlock(el) {
    try {
      var j = JSON.parse(el.textContent), bin = atob(j[2]), z = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) z[i] = bin.charCodeAt(i);
      var s = document.createElement('script');
      s.textContent = SprachLaden.utf8(SprachLaden.entpacke(z, j[1]));
      (document.head || document.body).appendChild(s);
      if (el.parentNode) el.parentNode.removeChild(el);
    } catch (e) { /* bleibt ungeladen */ }
    fertig();
  }
  // Modul laden; fn(modul) – modul ist null, wenn es nicht geladen werden konnte
  function laden(fn) {
    if (echt) return fn(echt);
    warten.push(fn);
    if (laeuft) return;
    laeuft = true;
    var el = document.getElementById('solo-daten-kontoauszug');
    if (el) return ausBlock(el);
    var m = document.querySelector('meta[name="solo-kontoauszug"]'), src = m && m.getAttribute('content');
    if (!src || !/^module\/[a-z-]+\.js$/.test(src)) return fertig();
    var s = document.createElement('script');
    s.src = src; s.onload = fertig;
    s.onerror = function () { if (s.parentNode) s.parentNode.removeChild(s); fertig(); }; // später neuer Versuch möglich
    (document.head || document.body).appendChild(s);
  }
  // Fehler beim Laden: Meldung am Knopf (Feld .ka-status wie nach der Übernahme), Fokus dorthin
  function fehler() {
    var ps = document.querySelectorAll('.ka-status');
    ps.forEach(function (p) { p.textContent = text('ladeFehler'); p.hidden = false; if (!uebersetzt()) p.setAttribute('lang', 'de'); else p.removeAttribute('lang'); });
    var p = document.querySelector('.ka-einstieg-box:not([hidden]) .ka-status') || ps[0];
    if (p) { p.setAttribute('tabindex', '-1'); try { p.focus(); } catch (e) {} }
  }
  function oeffnen() { laden(function (k) { if (k) k.oeffnen(); else fehler(); }); }
  // Knopf „Werte vom Kontoauszug übernehmen“ mit Statuszeile (gleicher Aufbau wie einstieg() in src/kontoauszug.js)
  function einstieg(nach) {
    if (echt) return echt.einstieg(nach);
    if (!nach || !nach.parentNode) return null;
    var vorh = nach.parentNode.querySelector('.ka-einstieg-box');
    if (vorh) return vorh;
    var box = document.createElement('div'); box.className = 'ka-einstieg-box';
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'btn ghost ka-einstieg'; b.textContent = text('knopf');
    b.setAttribute('data-ka-einstieg', ''); if (!uebersetzt()) b.setAttribute('lang', 'de');
    b.addEventListener('click', oeffnen);
    box.appendChild(b);
    var st = document.createElement('p'); st.className = 'small ka-status'; st.setAttribute('role', 'status'); st.hidden = true; box.appendChild(st);
    nach.parentNode.insertBefore(box, nach.nextSibling);
    return box;
  }
  function neuZeichnen() {
    if (echt) return echt.sprache();
    document.querySelectorAll('[data-ka-einstieg]').forEach(function (b) { b.textContent = text('knopf'); if (!uebersetzt()) b.setAttribute('lang', 'de'); else b.removeAttribute('lang'); });
  }
  lader = {
    init: function (c) { ctx = c; if (echt) echt.init(c); },
    oeffnen: oeffnen, einstieg: einstieg, laden: laden, sprache: neuZeichnen,
    offen: function () { return !!(echt && echt.offen()); },
    bleibt: function () { return !!(echt && echt.bleibt()); },
    schliessen: function () { if (echt) echt.schliessen(); },
    // Vorgangswechsel u. Ä.: Blatt zu und Meldungen am Knopf leeren (auch die Ladefehler-Meldung des Laders)
    zuruecksetzen: function () { if (echt && echt.zuruecksetzen) echt.zuruecksetzen(); document.querySelectorAll('.ka-status').forEach(function (p) { p.textContent = ''; p.hidden = true; }); },
    TEXT: TEXT, lader: true
  };
  return lader;
})();
