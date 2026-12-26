// Einstieg für „So haben wir gerechnet“ und „Was wäre, wenn?“ in den Ergebnis-Karten (Auftrag 25.12.2026). Nur für Beratungsstellen: Beratungsmodus mit gültiger Lizenz
// und nie in der Ansicht für Ratsuchende (ctx.an = faelleAn der App). Sonst steht nichts davon im DOM (Test [rechenweg-app], test/test-rechenweg-dom.js).
// Beim Start nur diese kleine Datei. Rechnung und Ansicht (src/rechenweg.js, src/rechenweg-app.js) kommen mit dem Modul „Antrag ausfüllen“ erst beim Aufklappen (src/antragsweg-lader.js).
/* exported RechenwegKarten */
var RechenwegKarten = (function () {
  'use strict';
  var KARTEN = ['wohngeld', 'kiz', 'ggeld', 'gsa', 'hlu', 'uvg'], ctx = null, offen = {}, fall = '';
  function mitModul(fn) {
    var a = window.AntragswegApp, los = function () { if (window.RechenwegApp && ctx && ctx.an()) { window.RechenwegApp.init(ctx); fn(window.RechenwegApp); } };
    if (!a) return; if (a.lader) a.laden(los); else los();
  }
  function weg() { [].forEach.call(document.querySelectorAll('.rw-auf'), function (d) { d.remove(); }); }
  // Aufklappbarer Bereich: Inhalt erst beim Öffnen; klappt nach dem Neuzeichnen der Karten wieder auf
  function kasten(id, titel, fuellen) {
    var d = document.createElement('details'), s = document.createElement('summary'), i = document.createElement('div');
    d.className = 'mehr rw-auf'; d.id = 'rw-' + id; d.lang = 'de'; d.dir = 'ltr'; s.textContent = titel; i.className = 'rw'; d.appendChild(s); d.appendChild(i);
    var los = function () {
      if (!d.isConnected) return; offen[id] = d.open; if (!d.open || i.firstChild) return; if (!ctx.an()) { weg(); return; }
      mitModul(function (A) { if (d.isConnected && d.open && !i.firstChild) fuellen(A, i); });
    };
    d.addEventListener('toggle', los); if (offen[id]) { d.open = true; setTimeout(los, 0); }
    return d;
  }
  // Nach jedem Zeichnen des Ergebnisses: je Karte „So haben wir gerechnet“, unter den Karten „Was wäre, wenn?“
  function setzen(cards) {
    weg(); if (!ctx || !cards || !ctx.an() || !window.AntragswegApp) return;
    var e = ctx.ergebnis(), v = ctx.vorgang(); if (!e || !e.out) return; if (v !== fall) { fall = v; offen = {}; }
    e.out.results.forEach(function (r) {
      if (KARTEN.indexOf(r.id) < 0 || !(r.level === 'ja' || r.level === 'vielleicht' || r.hl === 'einkoHoch')) return;
      var k = [].filter.call(cards.querySelectorAll('article.card[data-id="' + r.id + '"]'), function (x) { return !x.closest('.zs-rechts'); })[0], b = k && k.querySelector('.body'); if (!b) return;
      b.insertBefore(kasten(r.id, 'So haben wir gerechnet', function (A, i) { A.rechenweg(i, e, r.id); }), b.querySelector('.karte-details'));
    });
    var t = cards.querySelector('.erg-tipps'); if (t) t.insertBefore(kasten('wenn', 'Was wäre, wenn?', function (A, i) { A.wasWenn(i, e); }), t.firstChild);
  }
  return { init: function (c) { ctx = c; }, setzen: setzen, pruefe: function () { if (!ctx || !ctx.an()) weg(); } };
})();
