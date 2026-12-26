// „Antrag ausfüllen lassen“ erst bei Bedarf laden (Startgröße; gleicher Weg wie src/ausfuellhilfe-lader.js, dort ausführlich erklärt).
// Beim Start steht nur dieser Lader. scripts/build.js (antragswegCode) legt src/pdf-ausfuellen.js, src/akte.js, src/antragsweg.js und
// src/antragsweg-app.js ab: Web als gepackter Datenblock id="solo-daten-antragsweg" (CSP über Prüfsumme), App als module/antragsweg.js.
// Das geladene Modul ersetzt die globale Variable AntragswegApp. Nur in SoLo Start (UMFAENGE.start.antragsweg).
/* global SprachLaden */
/* exported AntragswegApp */
var AntragswegApp = (function () {
  'use strict';
  var KANN = ['ggeld', 'kindergeld', 'kiz', 'elterngeld', 'wohngeld', 'wbs', 'rundfunk', 'gsa', 'uvg', 'but', 'bafoeg', 'ausweis', 'pflege', 'alg1', 'asylblg']; // Anträge aus ANTRAEGE in src/antragsweg-app.js (test/test-pdf-ausfuellen.js vergleicht)
  var AUCH = ['hlu', 'bab']; // zweite Leistung mit demselben Antrag (AUCH dort)
  var ctx = null, echt = null, laeuft = false, warten = [], nr = 0, lader;
  function fertig() {
    laeuft = false;
    if (!echt && window.AntragswegApp && window.AntragswegApp !== lader) { echt = window.AntragswegApp; if (ctx) echt.init(ctx); }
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
  function laden(fn) {
    if (echt) { fn(echt); return; }
    warten.push(fn);
    if (laeuft) return;
    laeuft = true;
    var el = document.getElementById('solo-daten-antragsweg');
    if (el) { ausBlock(el); return; }
    var m = document.querySelector('meta[name="solo-antragsweg"]'), src = m && m.getAttribute('content');
    if (!src || !/^module\/[a-z-]+\.js$/.test(src)) { fertig(); return; }
    var s = document.createElement('script');
    s.src = src; s.onload = fertig; s.onerror = fertig;
    (document.head || document.body).appendChild(s);
  }
  lader = {
    LOESCHTEIL: 'ant.teil', // Rückfrage „Angaben löschen“ (src/app.js LOESCH_TEILE)
    init: function (c) { ctx = c; },
    // Wechselt der Vorgang, während noch geladen wird, öffnet sich danach nichts mehr
    kann: function (id) { return KANN.indexOf(id) >= 0 || AUCH.indexOf(id) >= 0; },
    alle: function () { return KANN.slice(); }, // „Meine Anträge“: jeden Antrag auch ohne Check öffnen
    oeffnen: function (id) { var n = ++nr, v = ctx ? ctx.vorgang() : ''; laden(function (a) { if (a && ctx && n === nr && v === ctx.vorgang()) a.oeffnen(id); }); },
    text: function () { return ctx ? ctx.t('ant.ausfuellen') : ''; }, // Beschriftung des Einstiegsknopfs
    // Passen erzeugte Formulare nicht mehr zu den Angaben? Geprüft wird im Modul, hier nur das gespeicherte Ergebnis gelesen
    veraltet: function (id) { var v = null, a = null; if (ctx && ctx.vorgang()) ctx.laden('lotse.akte', function (x) { v = x; }); try { a = v ? JSON.parse(v) : null; } catch (e) { a = null; } return !!(((a || {}).erzeugt || {})[{ hlu: 'gsa', bab: 'bafoeg' }[id] || id] || {}).alt; },
    // Ort geheim (Unterhaltsvorschuss)? Gleiche Regel wie Akte.ortGeheim, hier ohne das Modul zu laden
    ortGeheim: function () { var v = null, a = null; if (ctx && ctx.vorgang()) ctx.laden('lotse.akte', function (x) { v = x; }); try { a = v ? JSON.parse(v) : null; } catch (e) { a = null; } var l = (Array.isArray((a || {}).personen) ? a.personen : []).filter(function (p) { return p && p.rolle === 'kind' && p.uvg; }).map(function (p) { return p.uvg; }); return l.some(function (u) { return u.geheim === 'ja'; }) ? 'ja' : l.some(function (u) { return u.status === 'beantragen' && u.eigen !== 'nein' && u.geheim !== 'nein'; }) ? 'offen' : ''; },
    laden: laden,
    offen: function () { return false; }, liest: function () { return false; }, schliessen: function () {}, sprache: function () {},
    zuruecksetzen: function () { nr++; },
    lader: true
  };
  return lader;
})();
