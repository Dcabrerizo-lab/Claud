// „Antrag ausfüllen lassen“ erst bei Bedarf laden (Startgröße; gleicher Weg wie src/ausfuellhilfe-lader.js, dort ausführlich erklärt).
// Beim Start steht nur dieser Lader. scripts/build.js (antragswegCode) legt src/pdf-ausfuellen.js, src/akte.js, src/antragsweg.js und
// src/antragsweg-app.js ab: Web als gepackter Datenblock id="solo-daten-antragsweg" (CSP über Prüfsumme), App als module/antragsweg.js.
// Das geladene Modul ersetzt die globale Variable AntragswegApp. Nur in SoLo Start (UMFAENGE.start.antragsweg).
/* global SprachLaden */
/* exported AntragswegApp, FormulareEinstieg */
// „Formulare jetzt ansehen“ (src/formulare-seite.js): ein großer Knopf über den Hilfen im Ergebnis, ein kleiner in jeder Hilfe mit einem Antrag, den SoLo füllt. Gezeichnet, wenn das Ergebnis neu gezeichnet ist (karte())
var FormulareEinstieg = (function () {
  'use strict';
  function knopf(cls, id, t, ids) { var b = document.createElement('button'); b.type = 'button'; b.className = cls; b.setAttribute('data-fs-auf', id); b.setAttribute('data-t', 'ant.formulare'); b.textContent = t; b.addEventListener('click', function () { window.AntragswegApp.formulare(ids); }); return b; }
  function zeichnen(ctx, kann) {
    var r = document.getElementById('ergebnis'), t = ctx.t('ant.formulare'), l = (ctx.passend() || []).filter(function (x) { return kann(x.id); }), alt; if (!r) return;
    alt = r.querySelector('.fs-ergebnis'); if (alt && alt.id === 'ergZwei') { alt.hidden = true; alt.classList.remove('fs-ergebnis'); } else if (alt) alt.remove(); [].slice.call(r.querySelectorAll('[data-fs-auf]')).forEach(function (b) { b.remove(); }); var karten = r.querySelectorAll('article[id^="c-"]'); if (!l.length || !karten.length) return;
    // Ein gefüllter Hauptknopf je Seite: Steht „Antrag vorbereiten“ schon da, bekommt dieser Knopf nur einen Rand. Mit Platz im Kasten oben (ergZwei) ein Link dort, sonst über der Überschrift der ersten Liste, nie in der Liste
    var platz = document.getElementById('ergZwei'), haupt = document.getElementById('mappeMake'), w;
    if (platz) { platz.appendChild(knopf('linkbtn', 'alle', t, null)); platz.classList.add('fs-ergebnis', 'no-print'); platz.hidden = false; } else {
      w = document.createElement('div'); w.className = 'fs-ergebnis no-print'; w.appendChild(knopf(haupt && r.contains(haupt) && !haupt.closest('#cards [hidden]') ? 'btn ghost' : 'btn', 'alle', t, null));
      var li = karten[0].closest('.erg-liste'), vor = li ? li.previousElementSibling && li.previousElementSibling.classList.contains('erg-h') ? li.previousElementSibling : li : karten[0]; vor.parentNode.insertBefore(w, vor);
    }
    l.forEach(function (x) { var c = document.getElementById('c-' + x.id), b = c && c.querySelector('.btn'); if (b) b.parentNode.insertBefore(knopf('linkbtn no-print', x.id, t, [x.id]), b.nextSibling); });
  }
  return { zeichnen: zeichnen };
})();
var AntragswegApp = (function () {
  'use strict';
  var KANN = ['ggeld', 'kindergeld', 'kiz', 'elterngeld', 'wohngeld', 'wbs', 'rundfunk', 'gsa', 'uvg', 'but', 'bafoeg', 'ausweis', 'pflege', 'alg1', 'asylblg', 'lpg']; // Anträge aus ANTRAEGE in src/antragsweg-app.js (test/test-pdf-ausfuellen.js vergleicht)
  var AUCH = ['hlu', 'bab']; // zweite Leistung mit demselben Antrag (AUCH dort)
  var ctx = null, echt = null, laeuft = false, warten = [], nr = 0, karteUhr = null, lader;
  var geladenOhne = false; // Modul ließ sich nicht laden: dann nicht darauf warten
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
    alle: function () { var c = ctx && ctx.check ? ctx.check() : null, l = ((c && c.state) || {}).bundesland; return KANN.filter(function (id) { return id !== 'lpg' || !l || l === 'BY'; }); }, // Landespflegegeld nicht zeigen, wenn die Person sicher in einem anderen Land wohnt // „Meine Anträge“: jeden Antrag auch ohne Check öffnen
    oeffnen: function (id) { var n = ++nr, v = ctx ? ctx.vorgang() : ''; laden(function (a) { if (a && ctx && n === nr && v === ctx.vorgang()) a.oeffnen(id); }); },
    formulare: function (ids) { var n = ++nr, v = ctx ? ctx.vorgang() : ''; laden(function (a) { if (a && ctx && n === nr && v === ctx.vorgang()) a.formulare(ids); }); }, // „Formulare jetzt ansehen“ (src/formulare-seite.js)
    text: function () { return ctx ? ctx.t('ant.ausfuellen') : ''; }, // Beschriftung des Einstiegsknopfs
    // Passen erzeugte Formulare nicht mehr zu den Angaben? Geprüft wird im Modul, hier nur das gespeicherte Ergebnis gelesen
    veraltet: function (id) { var v = null, a = null; if (ctx && ctx.vorgang()) ctx.laden('lotse.akte', function (x) { v = x; }); try { a = v ? JSON.parse(v) : null; } catch (e) { a = null; } return !!(((a || {}).erzeugt || {})[{ hlu: 'gsa', bab: 'bafoeg' }[id] || id] || {}).alt; },
    laden: laden,
    // „Das ändert sich für dich“ wartet, solange erst zu klären ist, ob Check oder Antrag stimmt. Ohne Antrag im Vorgang nie; sonst Modul laden und danach neu fragen (dann())
    checkFaellig: function (dann) { var v = null; if (!ctx || !ctx.vorgang()) return false; ctx.laden('lotse.akte', function (x) { v = x; }); if (!v || geladenOhne) return false; var id = ctx.vorgang(), gleich = true;
      laden(function (a) { if (!a) geladenOhne = true; if (!gleich && dann && ctx.vorgang() === id) dann(); }); gleich = false; // sofort geladen (Web) oder nicht ladbar: gleich die richtige Antwort, kein zweites Zeichnen mittendrin
      return geladenOhne ? false : echt ? echt.checkFaellig() : true; },
    // Über dem Ergebnis: Angaben aus dem Antrag auch für den Check nutzen (src/akte-check-app.js). Nur laden, wenn es im Vorgang einen Antrag gibt; nach einem Vorgangswechsel zeigt das neue Ergebnis selbst
    karte: function (ziel, mal) {
      var v = null; if (!mal && ctx) FormulareEinstieg.zeichnen(ctx, lader.kann); clearTimeout(karteUhr); if (document.readyState === 'loading' || !ctx || !ctx.vorgang()) { if ((mal || 0) < 40) karteUhr = setTimeout(function () { lader.karte(ziel, (mal || 0) + 1); }, 250); return; } // beim Start ist das Ergebnis schon gezeichnet, bevor der Vorgang bereit ist und der Datenblock am Ende der Seite da ist
      ctx.laden('lotse.akte', function (x) { v = x; }); if (!v || !ziel) return; var id = ctx.vorgang(); laden(function (a) { if (a && ctx.vorgang() === id && ziel.isConnected && ziel.firstChild) a.karte(ziel); });
    },
    offen: function () { return false; }, liest: function () { return false; }, schliessen: function () {}, sprache: function () {},
    zuruecksetzen: function () { nr++; },
    lader: true
  };
  return lader;
})();
