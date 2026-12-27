// „Aufhören und später weitermachen“ (David 27.12.2026: „das sollte es immer möglich sein“). Ein Satz, eine Stelle: unten auf jeder Seite mit Fragen (Leistungs-Check, Prüfung
// eines Briefs). Antrag (src/antragsweg-app.js) und Pflegegrad (erweiterungen/pflege-assistent.js) haben denselben Satz in ihrer eigenen Fußzeile.
// Eingaben speichert die App ohnehin sofort. Dieses Modul merkt sich nur den Ort (lotse.ort im Vorgang: Pfad der Navigation, keine Angabe zur Person) und führt mit
// „Mit den letzten Angaben weitermachen“ (#startWeiter, src/app.js) wieder genau dorthin. Gemerkt wird erst, wenn auf der Seite etwas getippt oder gewählt wurde:
// bloßes Ansehen ändert keinen Vorgang. „Andere Briefe“ fehlt mit Absicht: Diese Felder werden nicht gespeichert. Test [spaeter]
/* exported Spaeter */
var Spaeter = (function () {
  'use strict';
  var KEY = 'lotse.ort', ORT = /^(leistungen|pflege|briefe\/(jc|sa|wg|fk|pk|vm))$/, gemerkt = null;
  function $(id) { return document.getElementById(id); }
  function speicher() { return window.SoloMehr && window.SoloMehr.speicher; }
  function ansicht() { var a = $('app'); return a ? a.getAttribute('data-ansicht') : ''; }
  function blatt() { var a = $('app'); return !!a && a.classList.contains('pm'); }
  function hier() { var a = ansicht(), pfad = window.Navigation ? window.Navigation.pfad() : ''; return blatt() ? '' : a === 'pflege' || a === 'leistungen' ? a : ORT.test(pfad) && pfad.split('/')[0] === a ? pfad : ''; }
  function zeigen() {
    var z = $('spaeter'); if (!z) return;
    var h = hier(), zu = !h || h === 'pflege'; if (z.hidden !== zu) z.hidden = zu;
    // Im Check in dessen Spalte (am PC steht links die Liste der Abschnitte), sonst unter der Ansicht
    var ziel = h === 'leistungen' ? $('v-leistungen') : $('inhalt'), vor = h === 'leistungen' ? null : $('v-ordner'); if (h && ziel && z.parentNode !== ziel) ziel.insertBefore(z, vor);
    if (ansicht() !== 'start' && $('spaeterOk') && $('spaeterOk').textContent) $('spaeterOk').textContent = '';
  }
  function merken() { var h = hier(), s = speicher(); if (!h || !s || h === gemerkt) return; gemerkt = h; s.set(KEY, h); }
  function eingabe(e) {
    if (!e.target || !e.target.closest) return;
    if (e.target.closest(e.type === 'click' ? '#schritte .es-btn, #einfach .es-btn, #pflegeAssist .es-btn, #v-briefe .es-btn' : '#inhalt')) merken();
  }
  function aufhoeren() {
    if (ansicht() === 'leistungen' && window.Schritte && !window.Schritte.darfWeg()) return; // getippte Zahl: übernehmen oder Hinweis am Feld
    var da = gemerkt; location.hash = '#start';
    setTimeout(function () {
      var m = $('spaeterOk'), w = $('startWeiter');
      if (m && da && ansicht() === 'start') m.textContent = window.SoloMehr.t('f.gespeichertWahl', 'Gespeichert.');
      try { window.scrollTo(0, 0); } catch (x) { /* ohne Fenster */ }
      if (w && w.offsetHeight) w.focus({ preventScroll: true });
    }, 60);
  }
  // Zum gemerkten Ort des geöffneten Vorgangs; sonst() ohne Merker
  function hin(sonst) {
    var s = speicher(); if (!s) { sonst(); return; }
    s.get(KEY, function (v) {
      if (!v || !ORT.test(v)) { sonst(); return; }
      var x = v.split('/'); gemerkt = v;
      if (v === 'pflege' && $('paStart')) { $('paStart').click(); return; } // öffnet die Einschätzung bei der offenen Frage
      location.hash = '#' + x[0];
      if (x[1]) setTimeout(function () { var k = $('brief-' + x[1]); if (k) k.click(); }, 60);
    });
  }
  function start() {
    if (!$('spaeterBtn')) return;
    $('spaeterBtn').addEventListener('click', aufhoeren);
    ['input', 'change', 'click'].forEach(function (n) { document.addEventListener(n, eingabe); });
    if (window.MutationObserver) new MutationObserver(zeigen).observe($('app'), { attributes: true, attributeFilter: ['data-ansicht', 'class'] });
    zeigen();
  }
  if (typeof document !== 'undefined') { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start(); }
  return {
    melde: zeigen, // von src/navigation.js nach jedem Wechsel der Ebene (auch Prüfung innerhalb der Briefe geöffnet)
    neu: function () { gemerkt = null; }, // anderer Vorgang geöffnet
    da: function () { return !!gemerkt; }, // in diesem Vorgang wurde seit dem Öffnen etwas eingegeben oder an einen Ort zurückgekehrt
    hin: hin
  };
})();
if (typeof window !== 'undefined') window.Spaeter = Spaeter;
