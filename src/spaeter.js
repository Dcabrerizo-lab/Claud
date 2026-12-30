// „Später weitermachen“ (David 27.12.2026: Aufhören und später weitermachen „sollte immer möglich sein“, nicht als Leiste ganz unten, sondern im Gesamtbild). Ein kleiner Knopf
// oben rechts gegenüber „← Zurück“, auf jeder Seite mit Fragen: Leistungs-Check, Prüfung eines Briefs, Pflegegrad. Der Antrag hat ihn an derselben Stelle (src/antragsweg-app.js); den Ort merkt sich auch dort dieses Modul.
// Eingaben speichert die App ohnehin sofort. Dieses Modul merkt sich nur den Ort (lotse.ort im Vorgang: Pfad der Navigation, keine Angabe zur Person) und führt mit
// „Mit den letzten Angaben weitermachen“ (#startWeiter, src/app.js) wieder genau dorthin. Gemerkt wird erst, wenn auf der Seite etwas getippt oder gewählt wurde:
// bloßes Ansehen ändert keinen Vorgang. „Andere Briefe“ fehlt mit Absicht: Diese Felder werden nicht gespeichert. Test [spaeter]
/* global AntragswegApp */
/* exported Spaeter */
var Spaeter = (function () {
  'use strict';
  var KEY = 'lotse.ort', ORT = /^(leistungen|pflege|briefe\/(jc|sa|wg|fk|pk|vm)|einfach|antrag\/[a-zA-Z0-9]{2,30}|antrag\/formulare:[fu](:[a-z0-9,]{2,200})?|briefe)$/, btn = null, app = null, letzte = null, warBlatt = false, meldung = [];
  function $(id) { return document.getElementById(id); }
  function speicher() { return window.SoloMehr && window.SoloMehr.speicher; }
  function ansicht() { var a = $('app'); return a ? a.getAttribute('data-ansicht') : ''; }
  function blatt() { var a = $('app'); return !!a && a.classList.contains('pm'); }
  function hier() { var a = ansicht(), pfad = window.Navigation ? window.Navigation.pfad() : ''; return blatt() ? '' : a === 'leistungen' && $('einfach') && !$('einfach').hidden && $('einfach').children.length ? 'einfach' : a === 'pflege' || a === 'leistungen' ? a : ORT.test(pfad) && pfad.split('/')[0] === a ? pfad : ''; }
  // Kopfzeile der offenen Seite: die mit dem sichtbaren „← Zurück“
  var KOPF = { einfach: '#einfach .pa-zeile, #leistungenKopf', leistungen: '#schritte .nav-kopf, #leistungenKopf', pflege: '#pflegeAssist .pa-zeile', briefe: '#briefKachelKopf' };
  function kopf(h) {
    var l = [].slice.call(document.querySelectorAll(KOPF[h.split('/')[0]])).filter(function (k) { return k.getClientRects().length || !k.closest('[hidden]'); });
    return l.filter(function (k) { return k.querySelector('.pa-zur'); })[0] || l[0] || null;
  }
  // Texte in der Sprache der App. Der Sprachwechsel beschriftet nur, was gerade im Dokument steht; wird die Kopfzeile dabei neu gezeichnet, hängt der Knopf nirgends und blieb deutsch
  // (Zufallsreise 31702, Test [spaeter-sprache]). Nur bei echter Änderung setzen (Beobachter)
  function setze(e, x) { if (e && e.textContent.replace(/\u00ad/g, '') !== x) e.textContent = x; }
  function beschriften() {
    if (!btn || !window.SoloMehr) return; var t = window.SoloMehr.t; setze(btn, t('spaeter.btn', 'Später weitermachen'));
    ['spaeterOk', 'spaeterFall'].forEach(function (id) { if ($(id) && $(id).textContent) setze($(id), meldung.map(function (k) { return t(k, ''); }).join(' ')); });
  }
  function zeigen() {
    if (!btn) return; beschriften();
    var h = hier(), k = h && kopf(h); if (btn.hidden !== !k) btn.hidden = !k;
    if (k && btn.parentNode !== k) k.appendChild(btn); // auch, wenn die Seite ihre Kopfzeile neu gezeichnet hat
    // Antrag verlassen und auf der Startseite: „Mit den letzten Angaben weitermachen“ steht gleich da, nicht erst nach dem nächsten Öffnen
    var b = blatt(); if (warBlatt && !b && ansicht() === 'start' && app && /^antrag/.test(ort() || '')) app.sichern().then(function () { if (ansicht() === 'start' && !blatt()) app.zeigen(); }); warBlatt = b;
    if (ansicht() !== 'start') ['spaeterOk', 'spaeterFall'].forEach(function (id) { if ($(id) && $(id).textContent) $(id).textContent = ''; });
  }
  function ort() { var o = null, s = speicher(); if (s) s.get(KEY, function (v) { o = v && ORT.test(v) ? v : null; }); return o; }
  // Angefangener Antrag („Antrag ausfüllen lassen“, eigenes Blatt mit eigenem Knopf): Weitermachen führt wieder in diesen Antrag. Vorher landete man in „Mein Ordner“, und dort stand
  // „Noch keine Anträge“ (Fund 27.12.2026, Test [spaeter-antrag])
  // Gemeldet vom Antrag selbst, sobald er eine Antwort speichert (src/antragsweg-app.js benutzt()), nicht aus Klicks abgeleitet: Nach dem Antippen ist die Seite oft schon neu gezeichnet,
  // bevor ein Klick hier ankommt, und es galt der alte Ort oder keiner (Prüfer-Fund 27.12.2026, Test [spaeter-tippen])
  // „Deine Formulare“ (mehrere Anträge zusammen): 'formulare:f' = mitten in „Fehlendes ergänzen“, 'formulare:u' = Übersicht, danach die Hilfen, zu denen die Seite geöffnet wurde. Vorher führte Weitermachen
  // ins Ergebnis oder in einen früheren Antrag (Laientest 30.12.2026, Test [spaeter-formulare])
  function antrag(id) { setzeOrt(ORT.test('antrag/' + id) ? 'antrag/' + id : ''); }
  function setzeOrt(h) { var s = speicher(); if (h && s && h !== ort()) s.set(KEY, h); }
  function merken() { setzeOrt(hier()); }
  // Eingefügter Brieftext und Dateien werden nie gespeichert: kein Ort, und beim Aufhören steht das dabei
  var TEXT = ['elText', 'pf-text'];
  function eingabe(e) {
    var z = e.target; if (!z || !z.closest || z.type === 'file' || TEXT.indexOf(z.id) >= 0) return;
    if (e.type === 'input' && z.tagName === 'INPUT') letzte = { el: z, roh: String(z.value).trim() };
    if (blatt()) return; // Antrag: meldet sich selbst
    // Brief eingelesen und bestätigt: SoLo hat die Werte selbst eingetragen und gespeichert, auch ohne getippte Eingabe geht es dort weiter (Fund 27.12.2026, Test [spaeter-gelesen])
    // Anderer Brief (z. B. Anhörung): Der Text wird nicht gespeichert, aber der ältere Ort gilt nicht mehr: Weitermachen führt zum Einlesen
    if (e.type === 'click' && z.closest('#elJa, #elWeiter')) { setzeOrt(hier() || (ansicht() === 'briefe' && !document.getElementById('elVs') ? 'briefe' : '')); return; }
    if (z.closest(e.type === 'click' ? '#schritte .es-btn, #einfach .es-btn, #pflegeAssist .es-btn, #v-briefe .es-btn' : '#inhalt')) merken();
  }
  // Zahl nicht lesbar („abc“): Die App leert das Feld. Dann nicht einfach gehen, sondern am Feld sagen, was fehlt; der zweite Tipp geht trotzdem
  function unlesbar() {
    var l = letzte; letzte = null; if (!l || !l.roh || l.el.value !== '' || /^\d/.test(l.roh) || !document.body.contains(l.el) || !/decimal|numeric/.test(l.el.inputMode)) return false;
    if (l.el.getAttribute('aria-invalid') === 'true') l.el.focus(); else if (window.Bausteine) window.Bausteine.feldFehler(l.el, window.SoloMehr.t('sf.warn.zahl', 'Bitte eine Zahl eintragen, zum Beispiel 450.')); else l.el.focus();
    return true;
  }
  function aufhoeren() {
    if (ansicht() === 'leistungen' && window.Schritte && !window.Schritte.darfWeg()) return; // getippte Zahl: übernehmen oder Hinweis am Feld
    if (unlesbar()) return;
    var text = ansicht() === 'briefe' && TEXT.some(function (id) { return $(id) && String($(id).value).trim(); });
    fertig(text);
  }
  // Bestätigung: auf der Startseite über „weitermachen“; in der Fallliste der Beratung (dort ist diese Zeile ausgeblendet) oben im Inhalt
  function ziel() {
    if (!document.documentElement.classList.contains('ber-an')) return $('spaeterOk'); var f = $('spaeterFall');
    if (!f && $('inhalt')) { f = document.createElement('p'); f.id = 'spaeterFall'; f.className = 'msg'; f.setAttribute('role', 'status'); $('inhalt').insertBefore(f, $('inhalt').firstChild); } return f;
  }
  // Zur Startseite mit kurzer Bestätigung. Auch der Antrag hört so auf (src/antragsweg-app.js spaeter()): sofort, ohne eine Seite dazwischen (David 28.12.2026). Test [spaeter-sofort]
  function fertig(text) {
    location.hash = '#start'; try { window.scrollTo(0, 0); } catch (x) { /* ohne Fenster */ }
    // „Gespeichert.“ erst, wenn es wirklich gespeichert ist (Speicher voll: die Warnung der App steht oben)
    setTimeout(function () { (app ? app.sichern() : Promise.resolve(false)).then(function (gut) {
      var m = ziel(), w = $('startWeiter'), t = window.SoloMehr.t; if (ansicht() !== 'start') return;
      if (app) app.zeigen();
      if (m) { meldung = [gut ? 'f.gespeichertWahl' : '', text ? 'spaeter.text' : ''].filter(Boolean); m.textContent = meldung.map(function (k) { return t(k, ''); }).join(' '); }
      if (w && w.offsetHeight) w.focus({ preventScroll: true });
    }); }, 60);
  }
  // Zum gemerkten Ort des geöffneten Vorgangs; sonst() ohne Merker
  function hin(sonst) {
    var v = ort(); if (!v) { sonst(); return; }
    if (v === 'pflege' && $('paStart')) { $('paStart').click(); return; } // öffnet die Einschätzung bei der offenen Frage
    if (v === 'einfach' && app) { location.hash = '#leistungen'; setTimeout(app.einfach, 60); return; }
    var x = v.split('/'); if (x[0] === 'antrag') { var y = x[1].split(':'); if (y[0] === 'formulare' && window.AntragswegApp) { AntragswegApp.formulare(y[2] ? y[2].split(',') : null, y[1] === 'f'); return; } if (window.AntragswegApp && AntragswegApp.kann(x[1])) AntragswegApp.oeffnen(x[1]); else sonst(); return; }
    location.hash = '#' + x[0];
    if (x[1]) setTimeout(function () { var k = $('brief-' + x[1]); if (k) k.click(); }, 60);
  }
  function start() {
    btn = $('spaeterBtn'); if (!btn) return;
    btn.addEventListener('click', aufhoeren);
    ['input', 'change', 'click'].forEach(function (n) { document.addEventListener(n, eingabe); });
    if (window.MutationObserver) new MutationObserver(zeigen).observe($('app'), { attributes: true, attributeFilter: ['data-ansicht', 'class'] });
    if (window.MutationObserver) ['schritte', 'einfach', 'pflegeAssist'].forEach(function (id) { if ($(id)) new MutationObserver(zeigen).observe($(id), { childList: true, subtree: true }); });
    if (window.MutationObserver) new MutationObserver(beschriften).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    zeigen();
  }
  if (typeof document !== 'undefined') { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start(); }
  return {
    melde: zeigen, // von src/navigation.js nach jedem Wechsel der Ebene (auch Prüfung innerhalb der Briefe geöffnet)
    init: function (a) { app = a; }, // src/app.js: sichern() → Promise(gespeichert und nicht leer), zeigen() → Knopf auf der Startseite
    da: function () { return !!ort(); }, // im geöffneten Vorgang gibt es einen Ort zum Weitermachen
    hin: hin,
    fertig: fertig, formulare: function () { return /^antrag\/formulare/.test(ort() || ''); }, antrag: antrag // src/antragsweg-app.js: In diesem Antrag wurde gerade etwas gespeichert
  };
})();
if (typeof window !== 'undefined') window.Spaeter = Spaeter;
