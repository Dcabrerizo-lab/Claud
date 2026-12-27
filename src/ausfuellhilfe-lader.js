// Ausfüllhilfe erst bei Bedarf laden (Startgröße der vollen Fassung, test/dom-test.js „sprachladen“; Auftrag 03.12.2026).
// Beim Start steht nur dieser kleine Lader im Skript. Daten und Oberfläche (src/ausfuellhilfe-daten.js, src/ausfuellhilfe.js;
// „PDF direkt ausfüllen“ ist nicht übernommen, Entscheidung David 13.12.2026) legt scripts/build.js (ausfuellhilfeCode) so ab:
//  - Web: gepackter Datenblock <script type="application/json" id="solo-daten-ausfuellhilfe"> ["deflate-raw", Länge, Base64] am Dateiende
//    (wird nicht ausgeführt). Beim ersten Öffnen: entpacken (SprachLaden.entpacke, ohne Netz) und als Skript-Element einfügen (läuft sofort).
//    Die CSP erlaubt genau diesen Code über seine SHA-256-Prüfsumme (scripts/build.js ohneInline); kein eval, kein new Function.
//  - App: eigene Datei im Paket, <meta name="solo-ausfuellhilfe" content="module/ausfuellhilfe.js"> (script-src 'self', ohne Netz).
// Das geladene Modul ersetzt die globale Variable Ausfuellhilfe; der Lader gibt den Kontext (init) und den ersten Aufruf weiter.
// Übersetzungen (afh.*) kommen mit der Sprache (src/lang/ausfuellhilfe/, src/sprachladen.js).
/* global SprachLaden */
/* exported Ausfuellhilfe */
var Ausfuellhilfe = (function () {
  'use strict';
  var ZU = { ggeld: 'ggeld', wohngeld: 'wohngeld', wg: 'wohngeld', kiz: 'kiz', pflege: 'pflege', gsa: 'gsa' }; // wie fuer() in src/ausfuellhilfe.js
  var ctx = null, echt = null, laeuft = false, warten = [], lader;
  function fertig() {
    laeuft = false;
    if (!echt && window.Ausfuellhilfe && window.Ausfuellhilfe !== lader) { echt = window.Ausfuellhilfe; if (ctx) echt.init(ctx); }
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
    var el = document.getElementById('solo-daten-ausfuellhilfe');
    if (el) return ausBlock(el);
    var m = document.querySelector('meta[name="solo-ausfuellhilfe"]'), src = m && m.getAttribute('content');
    if (!src || !/^module\/[a-z-]+\.js$/.test(src)) return fertig();
    var s = document.createElement('script');
    s.src = src; s.onload = fertig; s.onerror = fertig;
    (document.head || document.body).appendChild(s);
  }
  function oeffnen(id) { laden(function (a) { if (a) a.oeffnen(id); }); }
  // Knopf „Antragsformular ausfüllen“ in einer Karte (wie einstieg() in src/ausfuellhilfe.js)
  function einstieg(ziel) {
    if (echt) return echt.einstieg(ziel);
    if (!ziel || ziel.querySelector('[data-afh-einstieg]')) return;
    var b = document.createElement('button'), k = ziel.id === 'afStart' ? 'af.start.selbst' : 'briefe.formular';
    b.type = 'button'; b.className = 'btn ghost afh-einstieg'; b.textContent = ctx && ctx.t ? ctx.t(k) : '';
    b.setAttribute('data-afh-einstieg', ''); b.setAttribute('data-t', k);
    b.addEventListener('click', function () { oeffnen(null); });
    var box = document.createElement('div'); box.className = 'btns afh-einstieg-box'; box.appendChild(b);
    var h = ziel.querySelector('h2'), c = ziel.querySelector('.card');
    if (h && h.parentNode === ziel) ziel.insertBefore(box, h.nextSibling); else (c || ziel).appendChild(box);
  }
  lader = {
    init: function (c) { ctx = c; if (echt) echt.init(c); },
    fuer: function (x) { return echt ? echt.fuer(x) : ZU[x] || null; },
    oeffnen: oeffnen, einstieg: einstieg, laden: laden,
    offen: function () { return !!(echt && echt.offen()); },
    schliessen: function () { if (echt) echt.schliessen(); },
    zuruecksetzen: function () { if (echt && echt.zuruecksetzen) echt.zuruecksetzen(); },
    sprache: function () { if (echt) echt.sprache(); },
    lader: true
  };
  return lader;
})();
