// Menü mit drei Strichen und Auftakt (Entscheidung David 26.12.2026): dieselbe Kopfzeile auf jeder Seite, am Handy und am PC, für Ratsuchende und Beratungsstellen.
//  - #mnKopf: „☰ Menü“ (#mnKnopf) und das Logo (#mnLogo, führt zu Start bzw. zur Fallliste).
//  - Das Menü ist die bisherige Leiste #appnav (gleiche Knöpfe, gleiche Wege); html.mn-auf klappt sie auf. Sprache, Hilfe und Einstellungen stehen unten darin.
//  - Zu geht es mit ✕, Esc, Klick daneben, Zurück-Taste (src/navigation.js fragt Menue.zu()) und nach jeder Auswahl.
//  - Auftakt (#auftakt): das Logo füllt beim Öffnen kurz den Bildschirm; reine Stilregel, fängt nichts ab, einmal je Sitzung.
// Nur SoLo (scripts/build.js); Stile in src/template.html, Abschnitt „Menü mit drei Strichen“. Test: test/test-menue-browser.js.
/* exported Menue */
var Menue = (function () {
  'use strict';
  var html = document.documentElement;
  function $(id) { return document.getElementById(id); }
  function offen() { return html.classList.contains('mn-auf'); }
  function setze(an) { html.classList.toggle('mn-auf', an); var k = $('mnKnopf'); if (k) k.setAttribute('aria-expanded', String(an)); }
  function auf() {
    if (offen()) return; wert(); setze(true);
    var n = $('appnav'), z = n.querySelector('[aria-current="page"]'); if (!z || !z.offsetParent && z.getClientRects().length === 0) z = [].filter.call(n.querySelectorAll('button'), function (b) { return b.getClientRects().length > 0; })[0];
    if (z) z.focus({ preventScroll: true }); n.scrollTop = 0;
  }
  // true: war offen (die Zurück-Taste hat damit ihre Arbeit getan). fokus: zurück auf den Knopf
  function zu(fokus) { if (!offen()) return false; setze(false); if (fokus !== false) $('mnKnopf').focus({ preventScroll: true }); return true; }
  // Gewählte Sprache in ihrem eigenen Namen, wie in den Einstellungen
  function wert() { var s = $('lang'), o = s && s.options && s.options[s.selectedIndex], w = $('navSpracheWert'); if (w) { w.textContent = o ? o.textContent.trim() : ''; if (s) w.setAttribute('lang', s.value); } }
  // Kopfzeile in derselben Sprache und Richtung wie das Menü (Beratungsmodus am PC: immer deutsch und von links)
  function gleich() {
    var n = $('appnav'), k = $('mnKopf'), d = n.getAttribute('dir'), l = n.getAttribute('lang');
    if (d) k.setAttribute('dir', d); else k.removeAttribute('dir'); if (l) k.setAttribute('lang', l); else k.removeAttribute('lang');
    [['mnWortQ', 'mnWort'], ['mnStartQ', 'mnLogoStart']].forEach(function (x) { var q = $(x[0]), z = $(x[1]); if (q && z && z.textContent !== q.textContent) z.textContent = q.textContent; });
  }
  function init() {
    var n = $('appnav'), k = $('mnKopf'); if (!n || !k) return;
    var a = $('app'), s = a && a.querySelector(':scope > .shell'); if (s && n.parentNode === a) a.insertBefore(n, s); // Tab-Taste und Vorleseprogramme: Menü gleich nach der Kopfzeile
    k.hidden = false; gleich(); wert();
    $('mnKnopf').addEventListener('click', function () { if (offen()) zu(); else auf(); });
    $('mnGrund').addEventListener('click', function () { zu(); });
    $('mnLogo').addEventListener('click', function () { zu(false); var b = n.querySelector('[data-ansicht="start"]'); if (b) b.click(); });
    // Vor allen anderen Klick-Helfern: Menü zu, dann wechselt die Seite (Fokus erst auf den Knopf, die neue Seite nimmt ihn sich)
    document.addEventListener('click', function (e) { if (offen() && e.target.closest && e.target.closest('#appnav button')) zu(); }, true);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && offen()) { e.preventDefault(); e.stopPropagation(); zu(); } }, true);
    document.addEventListener('focusin', function (e) { if (offen() && !n.contains(e.target) && !k.contains(e.target)) zu(false); });
    // Sprache: Einstellungen → „Anzeige und Sprache“ (nicht über die Suche, sonst führt „Zurück“ ins Such-Fenster)
    $('navSprache').addEventListener('click', function () {
      $('navEinst').click(); var bis = Date.now() + 2000;
      (function warte() {
        var app = $('app'), z = document.querySelector('#einstListe [data-seite="anzeige"]');
        if (app.getAttribute('data-ansicht') === 'einst' && z) { if (!z.closest('[hidden]')) z.click(); return; }
        if (Date.now() < bis) setTimeout(warte, 30);
      })();
    });
    if (typeof MutationObserver === 'function') new MutationObserver(gleich).observe(n, { attributes: true, attributeFilter: ['dir', 'lang'], childList: true, characterData: true, subtree: true });
  }
  // Auftakt nur beim ersten Öffnen in dieser Sitzung (Neuladen im Beratungsalltag zeigt ihn nicht noch einmal); im Druck und in den Tests aus
  try {
    if (window.__SOLO_TEST__ && !window.__SOLO_AUFTAKT__ || sessionStorage.getItem('lotse.auftakt')) html.classList.add('auftakt-aus'); else sessionStorage.setItem('lotse.auftakt', '1');
  } catch (e) { /* ohne Sitzungsspeicher: jedes Mal */ }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else setTimeout(init, 0);
  return { auf: auf, zu: zu, offen: offen };
})();
if (typeof module !== 'undefined') module.exports = Menue;
