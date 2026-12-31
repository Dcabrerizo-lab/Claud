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
  // „Als Erstes: Wohngeld beantragen.“ direkt unter „Am meisten bringt dir: Wohngeld …“ sagt nichts Neues: weg, solange der Hauptknopf dazwischensteht (weniger Text, Test [dichte]).
  // Nennt der Satz irgendeine andere Leistung als die Überschrift (z. B. zuerst Unterhaltsvorschuss), bleibt er. Vergleich ohne Wortlaut, gilt darum in jeder Sprache
  function wiederholt(titel, kasten, karten) {
    var p = [].slice.call(kasten.children).filter(function (e) { return e.tagName === 'P' && !e.className; }), mappe = kasten.querySelector('[data-antrag]'); if (p.length !== 1 || !mappe) return;
    var h = titel.textContent, t = p[0].textContent, namen = [].slice.call(karten).map(function (k) { var x = k.querySelector('h3, h4'); return x ? x.textContent.trim() : ''; }).filter(Boolean), da = namen.filter(function (n) { return t.indexOf(n) >= 0; });
    var eigen = document.getElementById('c-' + mappe.getAttribute('data-antrag')), n0 = eigen && eigen.querySelector('h3, h4'); if (!n0 || da.indexOf(n0.textContent.trim()) < 0 || !da.every(function (n) { return h.indexOf(n) >= 0; }) || t.length > h.length || /[.!?。۔؟]\s+\S/.test(t)) return; // folgt nach „beantragen.“ noch etwas, bleibt alles stehen
    p[0].hidden = true; p[0].setAttribute('data-fs-doppelt', '');
  }
  function zeichnen(ctx, kann) {
    var r = document.getElementById('ergebnis'), t = ctx.t('ant.formulare'), l = (ctx.passend() || []).filter(function (x) { return kann(x.id); }); if (!r) return;
    [].slice.call(r.querySelectorAll('.fs-ergebnis, [data-fs-auf]')).forEach(function (b) { b.remove(); }); [].slice.call(r.querySelectorAll('[data-fs-war]')).forEach(function (b) { b.className = b.getAttribute('data-fs-war'); b.removeAttribute('data-fs-war'); }); [].slice.call(r.querySelectorAll('[data-fs-doppelt]')).forEach(function (b) { b.hidden = false; b.removeAttribute('data-fs-doppelt'); }); var karten = r.querySelectorAll('article[id^="c-"]'); if (!l.length || !karten.length) return;
    // Hauptknopf im Ergebnis (Ablauf von David, 28.12.2026): im Kasten oben gleich unter der Überschrift, ohne Kasten über der Überschrift der ersten Liste, nie in der Liste.
    // Nur ein gefüllter Knopf: „Antrag vorbereiten“ (Mappe mit Briefen, Unterlagen, Abschicken) und „Jetzt angeben“ bleiben, aber kleiner
    var kasten = document.getElementById('naechst'), titel = kasten && r.contains(kasten) ? kasten.querySelector('h3') : null, mappe = document.getElementById('mappeMake'), w = document.createElement('div'), klein = function (b, cls) { b.setAttribute('data-fs-war', b.className); b.className = cls; };
    w.className = 'fs-ergebnis no-print'; w.appendChild(knopf('btn', 'alle', t, null)); if (titel) titel.parentNode.insertBefore(w, titel.nextSibling); else { var li = karten[0].closest('.erg-liste'), vor = li ? li.previousElementSibling && li.previousElementSibling.classList.contains('erg-h') ? li.previousElementSibling : li : karten[0]; vor.parentNode.insertBefore(w, vor); }
    if (titel) [].slice.call(kasten.querySelectorAll('.btn')).forEach(function (b) { if (!w.contains(b)) klein(b, 'linkbtn'); }); if (mappe && r.contains(mappe) && !mappe.hasAttribute('data-fs-war')) klein(mappe, 'btn ghost');
    if (titel) wiederholt(titel, kasten, karten);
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
    // Jeden Antrag auch ohne Check öffnen. Landespflegegeld (Bayern) steht überall: Es zählt die Meldung am 31. Dezember des Jahres, nicht die heutige Anschrift (Art. 2 Abs. 1 Satz 2 BayLPflGG). Der Antrag fragt danach, sobald die Person und von Januar bis März das Jahr feststehen (src/lpg-antrag.js FRAGEN); bei „Nein“ gibt es kein Formular (28.12.2026)
    alle: function () { return KANN.slice(); },
    oeffnen: function (id) { var n = ++nr, v = ctx ? ctx.vorgang() : ''; laden(function (a) { if (a && ctx && n === nr && v === ctx.vorgang()) a.oeffnen(id); }); },
    formulare: function (ids, fragen) { var n = ++nr, v = ctx ? ctx.vorgang() : ''; laden(function (a) { if (a && ctx && n === nr && v === ctx.vorgang()) a.formulare(ids, fragen); }); }, // „Formulare jetzt ansehen“ (src/formulare-seite.js)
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
