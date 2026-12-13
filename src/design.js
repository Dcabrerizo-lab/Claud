// Testdesign „Stil 4 – weich und übersichtlich“ (Vorschau, Auftrag David 13.12.2026; Entscheidung über die Übernahme offen).
// NUR zuschaltbar: Standard bleibt das bisherige Aussehen. An/aus über Einstellungen → „Über die App“ → „Neues Design testen (Vorschau)“
// (gespeichert in localStorage „lotse-design“: 'weich' | 'aus'; kein persönlicher Wert, daher nicht verschlüsselt wie lotse.*) oder über den
// URL-Parameter ?design=weich bzw. ?design=aus (wird gespeichert, damit Schalter und nächster Start dazu passen).
// Umsetzung: Klasse html.design-weich (Farben, Rundungen in template.html, Abschnitt „Stil 4“) und eigene Startseiten-Bausteine (#dwStart).
// Die Kacheln öffnen nur bestehende Ziele (dieselben Knöpfe bzw. Suche-Ziele wie bisher); keine Regeln, keine Daten, nichts Neues gespeichert
// außer dem Schalter. Ohne Profi-Lizenz zeigt dieser Teil nichts für Berater (im Beratungsmodus blendet html.ber-an #dwStart aus).
// Texte: src/lang/bausteine/<Sprache>.json (Schlüssel „dw.*“), Einfache Sprache src/lang/einfach/bausteine.json. Test: test/test-design-weich.js.
var Design = (function () {
  'use strict';
  var KEY = 'lotse-design';
  var STANDARD = /*DESIGN-STANDARD*/ false; // eigenständige Vorschau-Datei (tools/design-vorschau.js) setzt hier true
  var $ = function (id) { return document.getElementById(id); };
  var t = function (k) { return (typeof Bausteine !== 'undefined' && Bausteine.t) ? Bausteine.t(k) : k; };

  function lies() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function schreib(v) { try { localStorage.setItem(KEY, v); } catch (e) { /* ohne Speicher: gilt nur bis zum Neuladen */ } }
  function ausUrl() {
    var m = null;
    try { m = /[?&]design=(weich|aus|alt)(?:&|$)/.exec(location.search || ''); } catch (e) { m = null; }
    return m ? (m[1] === 'weich' ? 'weich' : 'aus') : null;
  }
  function an() { var v = lies(); return v === 'weich' ? true : v === 'aus' ? false : STANDARD; }

  function setzen(x) {
    document.documentElement.classList.toggle('design-weich', !!x);
    var b = $('designBtn');
    if (b) { b.setAttribute('aria-checked', String(!!x)); var z = b.querySelector('.schalter-zst'); if (z) z.textContent = t(x ? 'set.an' : 'set.aus'); }
    frist();
  }
  function umschalten(x) { schreib(x ? 'weich' : 'aus'); setzen(x); }

  // Nächste offene Frist des geöffneten Vorgangs (src/fristen.js FristenOrdner.stand(); Texte schon in der aktuellen Sprache). Nur mit Frist sichtbar.
  function frist() {
    var k = $('dwFrist'); if (!k) return;
    var s = null;
    if (document.documentElement.classList.contains('design-weich') && typeof FristenOrdner !== 'undefined' && FristenOrdner.stand) {
      try { s = FristenOrdner.stand(); } catch (e) { s = null; }
    }
    k.hidden = !s;
    if (!s) return;
    $('dwFristT').textContent = s.titel;
    $('dwFristD').textContent = s.datum;
  }

  // Ziele: bestehende Knöpfe der Startseite, sonst Suche-Ziel (src/suche.js). Kachel nur, wenn es das Ziel in dieser Fassung gibt.
  var KNOPF = { dwBrief: 'goBriefe', dwPflege: 'goPflege' };
  var ZIEL = { dwAntrag: 'mappe' };
  function gibt(id) {
    if (KNOPF[id]) return !!$(KNOPF[id]);
    if (ZIEL[id]) return typeof Suche !== 'undefined' && !!Suche.erlaubt && Suche.erlaubt(ZIEL[id]);
    return true;
  }
  function gehe(id) {
    if (KNOPF[id]) { var b = $(KNOPF[id]); if (b) b.click(); return; }
    if (ZIEL[id] && typeof Suche !== 'undefined' && Suche.gehe) {
      Suche.gehe(ZIEL[id]);
      // „Antrag ausfüllen“: das Suche-Ziel führt zum Check (die Antragsmappe entsteht aus dem Ergebnis). Gibt es schon ein Ergebnis, öffnet der
      // bestehende Knopf „Antrag vorbereiten“ gleich die Antragsmappe; sonst bleibt der Check offen. Erst wenn der Check offen ist (Ansicht wechselt etwas später).
      if (id === 'dwAntrag') {
        var bis = Date.now() + 2000;
        (function warte() {
          var app = $('app'), m = $('mappeMake');
          if (app && app.getAttribute('data-ansicht') === 'leistungen' && m && !m.closest('[hidden]')) { m.click(); return; }
          if (Date.now() < bis) setTimeout(warte, 30);
        })();
      }
    }
  }
  function kacheln() { Object.keys(KNOPF).concat(Object.keys(ZIEL)).forEach(function (id) { var k = $(id); if (k) k.hidden = !gibt(id); }); }
  function einst() { var b = document.querySelector('#appnav [data-ansicht="einst"]'); if (b) b.click(); }

  function init() {
    var u = ausUrl(); if (u) schreib(u);
    setzen(an());
    var b = $('designBtn'); if (b) b.addEventListener('click', function () { umschalten(b.getAttribute('aria-checked') !== 'true'); });
    var c = $('dwCheck'); if (c) c.addEventListener('click', function () { var g = $('goLeistungen'); if (g) g.click(); });
    var z = $('dwZahnrad'); if (z) z.addEventListener('click', einst);
    var s = $('navSuche'); if (s) s.addEventListener('click', function () { if (typeof Suche !== 'undefined' && Suche.oeffnen) Suche.oeffnen(); });
    var f = $('dwFrist'); if (f) f.addEventListener('click', function () { if (typeof Suche !== 'undefined' && Suche.gehe) Suche.gehe('o-fristen'); });
    Object.keys(KNOPF).concat(Object.keys(ZIEL)).forEach(function (id) { var k = $(id); if (k) k.addEventListener('click', function () { gehe(id); }); });
    // Startseite gezeigt, Sprache gewechselt: Frist und Schalter-Text neu (die Texte mit data-t setzt die App selbst)
    var app = $('app');
    if (app && typeof MutationObserver === 'function') {
      new MutationObserver(function () { kacheln(); setzen(document.documentElement.classList.contains('design-weich')); })
        .observe(app, { attributes: true, attributeFilter: ['data-ansicht', 'lang'] });
    }
    // Fristen werden nach dem Entsperren des Speichers geladen: kurz danach noch einmal nachsehen
    [400, 1500, 4000].forEach(function (ms) { setTimeout(function () { kacheln(); frist(); }, ms); });
  }
  // Klasse sofort setzen (kein Aufblitzen des alten Aussehens); Knöpfe nach dem Aufbau der Seite
  (function () { var u = ausUrl(); document.documentElement.classList.toggle('design-weich', u ? u === 'weich' : an()); })();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else setTimeout(init, 0);

  return { an: function () { return document.documentElement.classList.contains('design-weich'); }, umschalten: umschalten, frist: frist, KEY: KEY };
})();
if (typeof module !== 'undefined') module.exports = Design;
