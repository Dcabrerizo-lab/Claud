// Testdesign „Stil 4 – weich und übersichtlich“ (Vorschau, Auftrag David 13.12.2026; Entscheidung über die Übernahme offen).
// NUR zuschaltbar: Standard bleibt das bisherige Aussehen. An/aus über Einstellungen → „Über die App“ → „Neues Design testen (Vorschau)“
// (gespeichert in localStorage „lotse-design“: 'weich' | 'aus'; kein persönlicher Wert, daher nicht verschlüsselt wie lotse.*) oder über den
// URL-Parameter ?design=weich bzw. ?design=aus (wird gespeichert, damit Schalter und nächster Start dazu passen).
// Umsetzung: Klasse html.design-weich (Farben, Rundungen in template.html, Abschnitt „Stil 4“) und eigene Startseiten-Bausteine (#dwStart).
// Die Kacheln öffnen nur bestehende Ziele (dieselben Knöpfe bzw. Suche-Ziele wie bisher); keine Regeln, keine Daten, nichts Neues gespeichert
// außer dem Schalter. Ohne Profi-Lizenz zeigt dieser Teil nichts für Berater (im Beratungsmodus blendet html.ber-an #dwStart aus).
// Zahnrad (Wunsch David 13.12.2026): auf jeder Seite oben rechts neben „Hilfe“ (#dwZahnrad auf der Startseite, sonst #dwZahnradW in #werkzeuge,
// auch über Antragsmappe und Ausfüllhilfe). Es öffnet dieselben Einstellungen wie bisher der Knopf in der Leiste – in der Ansicht für Ratsuchende
// also nur das, was dort heute schon erlaubt ist; bei PIN-Sperre ist die App dahinter inert (kein Klick möglich, zusätzlich hier abgefragt).
// „← Zurück“ oben in den Einstellungen (#dwEinstZurueck) führt genau zur vorigen Stelle: Ansicht über die Adresse (die Seiten behalten ihren
// Zustand und die Eingaben), offene Unterseite, Antragsmappe, Ausfüllhilfe (gleicher Antrag) und Bildlauf. Nichts wird dafür gespeichert.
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
  function afh() { return typeof Ausfuellhilfe !== 'undefined' && Ausfuellhilfe && Ausfuellhilfe.oeffnen ? Ausfuellhilfe : null; }
  function gibt(id) {
    if (KNOPF[id]) return !!$(KNOPF[id]);
    if (id === 'dwAntrag') return !!afh() || (typeof Suche !== 'undefined' && !!Suche.erlaubt && Suche.erlaubt(ZIEL[id]));
    return true;
  }
  // Wartet, bis die App die Ansicht gewechselt hat (geschieht etwas später), dann fn()
  function nachAnsicht(a, fn) {
    var bis = Date.now() + 2000;
    (function warte() {
      var app = $('app');
      if (app && app.getAttribute('data-ansicht') === a) { fn(); return; }
      if (Date.now() < bis) setTimeout(warte, 30);
    })();
  }
  function mappeOeffnen() { var m = $('mappeMake'); if (m) m.click(); }
  function gehe(id) {
    if (KNOPF[id]) { var b = $(KNOPF[id]); if (b) b.click(); return; }
    // „Antrag ausfüllen“ (Wunsch David 13.12.2026): Mit Check-Ergebnis (Knopf „Antrag vorbereiten“ #mappeMake ist dann gebaut) wie bisher die
    // Antragsmappe (über das Suche-Ziel zum Check, dann der Knopf). Ohne Ergebnis direkt die Auswahl der Ausfüllhilfe (5 Anträge; Werte aus dem
    // Check fehlen dann, die Ausfüllhilfe erklärt das Formular trotzdem – wie der Einstieg „Brief → Antragsformular“). Zurück führt zur Startseite.
    if (id === 'dwAntrag') {
      if (!$('mappeMake') && afh()) { afh().oeffnen(null); return; }
      if (typeof Suche !== 'undefined' && Suche.gehe) { Suche.gehe(ZIEL[id]); nachAnsicht('leistungen', mappeOeffnen); }
    }
  }
  function kacheln() { Object.keys(KNOPF).concat(Object.keys(ZIEL)).forEach(function (id) { var k = $(id); if (k) k.hidden = !gibt(id); }); }
  // ---------- Zahnrad und Rückweg ----------
  var herkunft = null;
  function sichtbar(el) { return !!el && !el.hidden && !el.closest('[hidden]'); }
  function ansicht() { var app = $('app'); return app ? app.getAttribute('data-ansicht') : ''; }
  // Welcher Antrag ist in der Ausfüllhilfe offen? (Überschrift = Titel des Antrags in der aktuellen Sprache; Auswahlseite → null)
  function afhAktiv() {
    var h = $('h-afh'), A = afh(), D = A && A.DATEN && A.DATEN.ANTRAEGE; if (!h || !D) return null;
    var txt = h.textContent.trim(), lang = ($('app') && $('app').getAttribute('lang')) || 'de', I = typeof I18N !== 'undefined' ? I18N : {};
    var id = Object.keys(D).filter(function (k) {
      var ti = D[k].titel, alle = [].concat(ti), tr = I[lang] && I[lang]['afh.' + k + '.titel'];
      if (tr) alle.push(tr);
      return alle.some(function (x) { return String(x).trim() === txt; });
    })[0];
    return id || null;
  }
  function merken() {
    var a = ansicht(); if (a === 'einst') return; // schon in den Einstellungen: Rückweg bleibt
    var v = $('v-' + a), u = v && v.querySelector('.unterseite[data-seite]:not([hidden])'), af = $('afh');
    var afhOffen = sichtbar(af), mappeOffen = sichtbar($('mappe'));
    herkunft = { a: a, us: u ? u.getAttribute('data-seite') : null, mappe: mappeOffen || (afhOffen && !!$('mappeMake') && mappeUnterAfh), afh: afhOffen ? { id: afhAktiv() } : null, y: window.scrollY || 0 };
  }
  var mappeUnterAfh = false;
  function einst() {
    var app = $('app'); if (app && app.inert) return; // PIN-Sperre: nichts öffnen
    merken();
    var b = document.querySelector('#appnav [data-ansicht="einst"]'); if (b) b.click();
    zurueckZeigen();
  }
  function zurueckZeigen() {
    var z = $('dwEinstZurueckZeile'); if (!z) return;
    z.hidden = !(herkunft && ansicht() === 'einst' && document.documentElement.classList.contains('design-weich'));
  }
  function unterseiteOeffnen(a, us) {
    var v = $('v-' + a); if (!v) return;
    var u = v.querySelector('.unterseite[data-seite="' + us + '"]'); if (sichtbar(u)) return;
    var k = v.querySelector('button[data-seite="' + us + '"]') || $({ fristen: 'or-fristliste', antraege: 'or-antraege' }[us] || '');
    if (k) k.click();
  }
  function zurueck() {
    var h = herkunft; herkunft = null; zurueckZeigen();
    if (!h) return;
    try { location.hash = '#' + h.a; } catch (e) { /* ohne Adresse */ }
    nachAnsicht(h.a, function () {
      if (h.us) unterseiteOeffnen(h.a, h.us);
      if (h.mappe) mappeOeffnen();
      if (h.afh && afh()) afh().oeffnen(h.afh.id);
      setTimeout(function () { try { window.scrollTo(0, h.y); } catch (e) { /* ohne Bildlauf */ } }, 60);
    });
  }

  function init() {
    var u = ausUrl(); if (u) schreib(u);
    setzen(an());
    var b = $('designBtn'); if (b) b.addEventListener('click', function () { umschalten(b.getAttribute('aria-checked') !== 'true'); });
    var c = $('dwCheck'); if (c) c.addEventListener('click', function () { var g = $('goLeistungen'); if (g) g.click(); });
    ['dwZahnrad', 'dwZahnradW'].forEach(function (id) { var z = $(id); if (z) z.addEventListener('click', einst); });
    var zb = $('dwEinstZurueck'); if (zb) zb.addEventListener('click', zurueck);
    // Ausfüllhilfe über der Antragsmappe geöffnet? (für den Rückweg): Beim Öffnen blendet sie die Mappe im selben Schritt aus.
    var appEl = $('app');
    if (appEl && typeof MutationObserver === 'function') {
      new MutationObserver(function (ms) {
        var af = $('afh'), auf = false, mappeZu = false;
        ms.forEach(function (m) {
          if (m.target === af && m.oldValue !== null && !af.hidden) auf = true;
          if (m.target.id === 'mappe' && m.oldValue === null && m.target.hidden) mappeZu = true;
          if (m.type === 'childList') [].forEach.call(m.addedNodes, function (n) { if (n === af && !af.hidden) auf = true; });
        });
        if (auf) mappeUnterAfh = mappeZu;
      }).observe(appEl, { attributes: true, attributeFilter: ['hidden'], attributeOldValue: true, subtree: true, childList: true });
    }
    var s = $('navSuche'); if (s) s.addEventListener('click', function () { if (typeof Suche !== 'undefined' && Suche.oeffnen) Suche.oeffnen(); });
    var f = $('dwFrist'); if (f) f.addEventListener('click', function () { if (typeof Suche !== 'undefined' && Suche.gehe) Suche.gehe('o-fristen'); });
    Object.keys(KNOPF).concat(Object.keys(ZIEL)).forEach(function (id) { var k = $(id); if (k) k.addEventListener('click', function () { gehe(id); }); });
    // Startseite gezeigt, Sprache gewechselt: Frist und Schalter-Text neu (die Texte mit data-t setzt die App selbst)
    var app = $('app');
    if (app && typeof MutationObserver === 'function') {
      new MutationObserver(function () {
        kacheln(); setzen(document.documentElement.classList.contains('design-weich'));
        if (herkunft && ansicht() !== 'einst') herkunft = null; // Einstellungen anders verlassen (Leiste, Suche): Rückweg verfällt
        zurueckZeigen();
      })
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
