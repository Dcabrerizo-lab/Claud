// Design „Stil 4 – weich und übersichtlich“ (Standard seit 14.12.2026, Entscheidung David; vorher Testdesign zum Zuschalten).
// Setzt in SoLo immer die Klasse html.design-weich (Farben, Rundungen, Aufbau in template.html, Abschnitt „Stil 4“). Der frühere Schalter
// „Neues Design testen“ und ?design= entfallen (das Testdesign war nie veröffentlicht, es gibt nichts aufzuräumen).
// Die Stil-4-Bausteine stehen in der Vorlage mit „hidden“ (so bleiben sie in SoLo Pflege & Rente ohne dieses Modul aus); zeigen() gibt sie frei,
// die Stilregeln entscheiden dann, wo sie erscheinen.
// SoLo Pflege & Rente (nicht ausgeliefert) bekommt dieses Modul nicht (scripts/build.js) und bleibt im bisherigen Aussehen.
// Startseite: Kacheln = bestehende Startknöpfe (#goLeistungen, #goBriefe, #goPflege) plus
// „Nächste Frist“ (#dwFrist, nur mit offener Frist) und „Antrag ausfüllen“ (#dwAntrag). Keine Regeln, keine Daten, nichts wird gespeichert.
// Ohne Profi-Lizenz zeigt dieser Teil nichts für Berater.
// „Alle Fristen“ im Menü (#navFristen, David 28.12.2026): in der Beratung die Fallliste nur mit Frist (src/faelle.js), sonst Mein Ordner → Fristen; „Zurück“ führt dorthin, woher man kam.
// Beratungsmodus am PC: Menü mit „Fälle“ (Start),
// „Suche“, „Statistik“ (#navStat, nur wenn eingeschaltet: html.bw-stat-an) und Einstellungen unten. Nur sichtbar mit html.ber-an.
// Einstellungen stehen im Menü (src/menue.js, David 26.12.2026).
// „← Zurück“ oben in den Einstellungen (#dwEinstZurueck) führt genau zur vorigen Stelle: Ansicht über die Adresse (die Seiten behalten ihren
// Zustand und die Eingaben), offene Unterseite, Antragsmappe, Ausfüllhilfe (gleicher Antrag) und Bildlauf. Nichts wird dafür gespeichert.
// Texte: src/lang/bausteine/<Sprache>.json (Schlüssel „dw.*“), Einfache Sprache src/lang/einfach/bausteine.json. Test: test/test-design-weich.js.
var Design = (function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };

  // Nächste offene Frist des geöffneten Vorgangs (src/fristen.js FristenOrdner.stand(); Texte schon in der aktuellen Sprache). Nur mit Frist sichtbar.
  function frist() {
    var k = $('dwFrist'); if (!k) return;
    $('dwFristT').textContent = ''; $('dwFristD').textContent = ''; // erst leeren: nie alter Inhalt
    var s = null;
    if (typeof FristenOrdner !== 'undefined' && FristenOrdner.stand) {
      try { s = FristenOrdner.stand(); } catch (e) { s = null; }
    }
    k.hidden = !s;
    if (!s) return;
    $('dwFristT').textContent = s.titel;
    $('dwFristD').textContent = s.datum;
  }

  // „Antrag ausfüllen“: Kachel nur, wenn es Ausfüllhilfe oder Antragsmappe in dieser Fassung gibt
  var ZIEL = { dwAntrag: 'mappe' };
  function afh() { return typeof Ausfuellhilfe !== 'undefined' && Ausfuellhilfe && Ausfuellhilfe.oeffnen ? Ausfuellhilfe : null; }
  function gibt(id) {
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
    // „Antrag ausfüllen“ (Wunsch David 13.12.2026): Mit Check-Ergebnis (Knopf „Antrag vorbereiten“ #mappeMake ist dann gebaut) wie bisher die
    // Antragsmappe (über das Suche-Ziel zum Check, dann der Knopf). Ohne Ergebnis direkt die Auswahl der Ausfüllhilfe (5 Anträge; Werte aus dem
    // Check fehlen dann, die Ausfüllhilfe erklärt das Formular trotzdem – wie der Einstieg „Brief → Antragsformular“). Zurück führt zur Startseite.
    // SoLo Start (Entscheidung David 25.12.2026): direkt zur Auswahl der Anträge, passende aus dem Check zuerst (src/antragsweg-app.js wahlSeite); Mappe dort als Link
    if (id === 'dwAntrag') {
      if (typeof AntragswegApp !== 'undefined' && AntragswegApp) { AntragswegApp.oeffnen('wahl'); return; }
      if (!$('mappeMake') && afh()) { afh().oeffnen(null); return; }
      if (typeof Suche !== 'undefined' && Suche.gehe) { Suche.gehe(ZIEL[id]); nachAnsicht('leistungen', mappeOeffnen); }
    }
  }
  function kacheln() { Object.keys(ZIEL).forEach(function (id) { var k = $(id); if (k) k.hidden = !gibt(id); }); }
  // ---------- Seitenleiste im Beratungsmodus (Skizze A) ----------
  function statAn() { try { return typeof Statistik !== 'undefined' && !!Statistik.aktiv && Statistik.aktiv(); } catch (e) { return false; } }
  function leiste() {
    var h = document.documentElement, ber = h.classList.contains('ber-an');
    h.classList.toggle('bw-stat-an', ber && statAn());
    var ok = document.querySelector('.or-klient'); if (ok) ok.hidden = !ber; // „Für Klient zusammenstellen“ in Mein Ordner: ohne Beratungsmodus gar nicht da
    var nur = ber && typeof Faelle !== 'undefined' && Faelle.nurFristen && Faelle.nurFristen() && ansicht() === 'start';
    h.classList.toggle('bw-nur-fristen', !!nur);
    var nf = $('navFristen'); if (nf) { if (nur) nf.setAttribute('aria-current', 'page'); else nf.removeAttribute('aria-current'); }
    var sb = document.querySelector('#appnav [data-ansicht="start"]'); if (sb && nur && sb.getAttribute('aria-current') === 'page') sb.removeAttribute('aria-current'); // nur ein Punkt aktuell
    var ns = $('navStat'); if (ns) { var es = $('es-fach'); if (ber && ansicht() === 'einst' && sichtbar(es) && $('stBereich') && $('stBereich').open) ns.setAttribute('aria-current', 'page'); else ns.removeAttribute('aria-current'); }
  }
  function startNav() { var b = document.querySelector('#appnav [data-ansicht="start"]'); if (b) b.click(); }
  // ---------- Rückweg aus den Einstellungen ----------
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
  var gerade = false; // im selben Klick schon gemerkt: „Sprache“ im Menü klickt „Einstellungen“ mit, da ist der offene Antrag schon geschlossen (Prüfer 26.12.2026)
  function merken() {
    if (ansicht() === 'einst' || (gerade && herkunft)) return; // schon in den Einstellungen: Rückweg bleibt
    herkunft = hier('einst');
  }
  // Wo bin ich gerade? ziel: Ansicht, aus der „Zurück“ hierher führen soll; vg: nur im selben Vorgang
  function hier(ziel) {
    var a = ansicht();
    var v = $('v-' + a), u = v && v.querySelector('.unterseite[data-seite]:not([hidden])'), af = $('afh');
    var afhOffen = sichtbar(af), mappeOffen = sichtbar($('mappe'));
    return { ziel: ziel, vg: window.Navigation && window.Navigation.vorgang ? window.Navigation.vorgang() : '', a: a, us: u ? u.getAttribute('data-seite') : null, mappe: mappeOffen || (afhOffen && !!$('mappeMake') && mappeUnterAfh), antrag: typeof AntragswegApp !== 'undefined' && AntragswegApp && AntragswegApp.offen() ? AntragswegApp.merken() : '', afh: afhOffen ? { id: afhAktiv() } : null, y: window.scrollY || 0 };
  }
  var mappeUnterAfh = false;
  function zurueckZeigen() {
    var z = $('dwEinstZurueckZeile'); if (!z) return;
    z.hidden = !(herkunft && herkunft.ziel === 'einst' && ansicht() === 'einst' && document.documentElement.classList.contains('design-weich'));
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
    // Browser-Zurück: Die Adresse steht schon auf der Zielseite, es kommt kein hashchange mehr. Dann selbst melden, sonst bliebe die Seite auf „Einstellungen“
    try { if (location.hash === '#' + h.a) window.dispatchEvent(new Event('hashchange')); else location.hash = '#' + h.a; } catch (e) { /* ohne Adresse */ }
    nachAnsicht(h.a, function () {
      if (h.us) unterseiteOeffnen(h.a, h.us);
      if (h.mappe) mappeOeffnen();
      if (h.antrag) AntragswegApp.wieder(); // mitten im Antrag in die Einstellungen (z. B. Sprache): wieder auf dieselbe Seite
      if (h.afh && afh()) afh().oeffnen(h.afh.id);
      setTimeout(function () { if (window.Navigation) window.Navigation.stelle({ y: h.y }); }, 60); // dieselbe Lösung wie jedes „Zurück“
    });
  }

  // Zurück-Taste und Browser-Zurück in den Einstellungen: derselbe Rückweg wie „← Zurück“ (nicht auf „Start“ statt in den angefangenen Antrag). Offene Unterseite: erst eine Ebene hoch
  function hoch() {
    var f = herkunft && herkunft.ziel === 'ordner' ? herkunft : null; if (f) { // „Alle Fristen“ aus dem Menü
      if (ansicht() !== 'ordner' || !sichtbar($('ordnerFristen')) || f.vg !== window.Navigation.vorgang()) { herkunft = null; return false; } // weitergegangen oder anderer Vorgang geöffnet: normaler Weg
      if (f.a !== 'ordner') { zurueck(); return true; }
      herkunft = null; if (f.us && f.us !== 'fristen') setTimeout(function () { unterseiteOeffnen('ordner', f.us); }, 0); return false; // aus „Mein Ordner“: eine Ebene hoch, dann die Unterseite von vorher
    }
    var v = $('v-einst'); if (!herkunft || ansicht() !== 'einst' || !v || [].some.call(v.querySelectorAll('.unterseite[data-seite]'), sichtbar)) return false; zurueck(); return true;
  }
  // Fristen des geöffneten Vorgangs und der übrigen eigenen; in der Ansicht für Ratsuchende nur der gezeigte Fall (src/fristen.js andereOffene, rsSicht)
  var vorFristen = null; // im selben Klick gemerkt, bevor ein offener Antrag geschlossen ist (src/pc-ansicht.js)
  function alleFristen() {
    var app = $('app'); if (ansicht() === 'ordner' && !app.classList.contains('pm') && sichtbar($('ordnerFristen'))) return; // schon da
    var h = vorFristen || hier('ordner'), k = document.querySelector('#appnav [data-ansicht="ordner"]'); if (!k) return; k.click(); // schließt ein offenes Blatt und fragt bei ungespeicherten Zahlen nach
    nachAnsicht('ordner', function () { if (app.classList.contains('pm')) return; unterseiteOeffnen('ordner', 'fristen'); herkunft = h; });
  }
  function zeigen() { ['navSuche', 'navFristen', 'navStat'].forEach(function (id) { var e = $(id); if (e) e.hidden = false; }); }
  function init() {
    zeigen();
    frist();
    // Frist-Kachel bei jeder Änderung der Fristen und sofort beim Vorgangswechsel neu (nie eine Frist des vorigen Vorgangs zeigen)
    if (typeof FristenOrdner !== 'undefined' && FristenOrdner.beobachten) FristenOrdner.beobachten(frist);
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
    var ok = $('orKlient'); if (ok) ok.addEventListener('click', function () { var k = $('kbOpen'); if (k) k.click(); }); // Mein Ordner in der Beratung: „Für Klient zusammenstellen“
    var f = $('dwFrist'); if (f) f.addEventListener('click', function () { if (typeof Suche !== 'undefined' && Suche.gehe) Suche.gehe('o-fristen'); });
    Object.keys(ZIEL).forEach(function (id) { var k = $(id); if (k) k.addEventListener('click', function () { gehe(id); }); });
    // Seitenleiste (Beratungsmodus am PC): „Fälle“ zeigt alle Fälle, „Fristen“ nur Fälle mit offener Frist, „Statistik“ wie der Kurzzugriff
    var st = document.querySelector('#appnav [data-ansicht="start"]');
    if (st) st.addEventListener('click', function () { if (typeof Faelle !== 'undefined' && Faelle.nurFristen && Faelle.nurFristen()) Faelle.nurFristen(false); setTimeout(leiste, 0); });
    var nfr = $('navFristen');
    if (nfr) nfr.addEventListener('click', function () { if (!(window.SoloBeratung && window.SoloBeratung.an())) { alleFristen(); return; } /* nicht html.ber-an: Die Klasse fehlt am Handy außerhalb der Fallliste */ startNav(); if (typeof Faelle !== 'undefined' && Faelle.nurFristen) Faelle.nurFristen(true); setTimeout(leiste, 0); }); // erst „Fälle“ (setzt den Filter zurück), dann den Filter
    var nst = $('navStat');
    if (nst) nst.addEventListener('click', function () { startNav(); setTimeout(function () { var k = $('bwSt-stat'); if (k) k.click(); setTimeout(leiste, 50); }, 0); });
    // Startseite gezeigt, Sprache gewechselt: Frist neu (die Texte mit data-t setzt die App selbst)
    var app = $('app');
    if (app && typeof MutationObserver === 'function') {
      new MutationObserver(function () {
        kacheln(); frist(); leiste();
        if (herkunft && ansicht() !== herkunft.ziel) herkunft = null; // Einstellungen anders verlassen (Leiste, Suche): Rückweg verfällt
        zurueckZeigen();
      })
        .observe(app, { attributes: true, attributeFilter: ['data-ansicht', 'lang'] });
      new MutationObserver(leiste).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    }
    // Fristen werden nach dem Entsperren des Speichers geladen: kurz danach noch einmal nachsehen
    [400, 1500, 4000].forEach(function (ms) { setTimeout(function () { kacheln(); frist(); leiste(); }, ms); });
  }
  // Klasse sofort setzen (kein Aufblitzen); Knöpfe nach dem Aufbau der Seite
  document.documentElement.classList.add('design-weich');
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else setTimeout(init, 0);

  return { merkenFristen: function () { vorFristen = hier('ordner'); setTimeout(function () { vorFristen = null; }, 0); }, frist: frist, leiste: leiste, hoch: hoch, merken: function () { merken(); gerade = true; setTimeout(function () { gerade = false; zurueckZeigen(); }, 0); } };
})();
if (typeof module !== 'undefined') module.exports = Design;
