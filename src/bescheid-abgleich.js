// Hinweis vor der Bescheid-Prüfung: Im Antrag steht etwas anderes als im Check (Fund der Prozesskette [kette-antraege], 25.12.2026, ernst).
// Die Bescheid-Prüfung (erweiterungen/vorschau.js) übernimmt Personen, Miete und Einkommen aus dem Check. Steht im Antrag etwas anderes, wäre
// „stimmt überein“ eine falsche Entwarnung. Verglichen wird nur mit AkteCheck.unterschiede() (src/akte-check.js, mit dem Antragsweg nachgeladen).
// Der Hinweis steht über der Prüfung und noch einmal direkt über dem Ergebnis. Geklärt wird auf der gemeinsamen Seite aus src/akte-check-app.js; ihr Merker
// (lotse.akte-check) gilt auch hier. „Gesehen“ ohne Wahl zählt nicht als geklärt: Die Prüfung rechnet dann weiter mit dem anderen Betrag. Texte deutsch wie die ganze Bescheid-Prüfung. Test: test/test-kette-bescheid-abgleich.js
/* global AkteCheck, AkteCheckApp */
/* exported BescheidAbgleich */
var BescheidAbgleich = (function () {
  'use strict';
  // Art des Bescheids → Kasten für das Ergebnis und Antrag dazu
  var ART = { jc: ['bs-erg', 'ggeld'], sa: ['ga-erg', 'gsa'], wg: ['wg-erg', 'wohngeld'], fk: ['kz-erg', 'kiz'] };
  // Angaben, die in die Bescheid-Prüfung einfließen; dazu die Fragen im Check (src/schritte.js)
  var FELDER = { erwachsene: ['adults'], kinder: ['kids', 'kidsU6', 'kids14', 'young'], andere: ['hhAndere'], wohnart: ['wohnart', 'miete', 'heizkosten'], miete: ['miete'], heizkosten: ['heizkosten'], warmwasser: ['warmwasser'],
    einkommen1: ['ek1Art', 'ek1Brutto', 'ek1Netto'], einkommen2: ['ek2Art', 'ek2Brutto', 'ek2Netto'], einkommen: ['ek1Art', 'ek1Brutto', 'ek1Netto', 'ek2Art', 'ek2Brutto', 'ek2Netto'], unterhalt: ['unterhalt'], kindEink: ['kindEink'], waisen: ['waisen'] };
  var ctx = null, nr = 0, art = null, stand = null;
  function $(id) { return document.getElementById(id); }
  function leer(v) { return v === null || v === undefined || v === ''; }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }
  function knopf(cls, text, id, fn) { var b = el('button', cls, text); b.type = 'button'; b.id = id; b.addEventListener('click', fn); return b; }

  // ---------- Rechnen (rein) ----------
  // Nur, was der Check schon beantwortet hat: Leeres steht auch in der Prüfung leer da und wird dort gefragt
  function zaehlt(x, s) {
    if (!FELDER[x.feld] || x.nurMit) return false;
    if (x.art === 'widerspruch') return true;
    if (x.art === 'unklar') return x.imCheck !== null && ['wohnart', 'warmwasser'].indexOf(x.feld) < 0;
    if (x.art !== 'hinweis') return false;
    if (x.feld === 'einkommen') return s.ek1Art === 'ohne' || s.ek2Art === 'ohne';
    return x.feld === 'heizkosten' ? !leer(s.heizkosten) : true;
  }
  function satz(x, s, wort) {
    if (x.art === 'widerspruch') return x.titel + ': im Antrag ' + wort(x.feld, x.inAkte) + ', im Check ' + wort(x.feld, x.imCheck) + '.';
    if (x.feld === 'heizkosten') return x.titel + ': im Antrag ein anderer Betrag, im Check ' + wort('miete', Number(s.heizkosten)) + '.';
    return x.titel + ': ' + x.frage;
  }
  // → { zeilen: [Text], klar: mindestens ein echter Widerspruch, ids: Fragen im Check, liste } oder null
  function vergleich(modul, s, akte, tag, entschieden) {
    if (!s || !akte) return null;
    var offen = modul.unterschiede(s, akte, tag, { entschieden: entschieden }).map(function (x) { return x.feld; }), ids = [];
    var l = modul.unterschiede(s, akte, tag, {}).filter(function (x) { return zaehlt(x, s) && (!x.setzt || offen.indexOf(x.feld) >= 0); });
    if (!l.length) return null;
    l.forEach(function (x) { FELDER[x.feld].forEach(function (id) { if (ids.indexOf(id) < 0) ids.push(id); }); });
    return { zeilen: l.map(function (x) { return satz(x, s, modul.wort); }), klar: l.some(function (x) { return x.art === 'widerspruch' || x.feld === 'heizkosten'; }), ids: ids, wahl: l.some(function (x) { return !!x.setzt; }) };
  }

  // ---------- Zeigen ----------
  function weg() { ['baHinweis', 'baErgebnis'].forEach(function (id) { var e = $(id); if (e) e.remove(); }); }
  function kasten(id) { var e = el('div', 'notice ba'); e.id = id; e.setAttribute('role', 'note'); e.lang = 'de'; e.dir = 'ltr'; return e; }
  function zeichnen() {
    var fokus = document.activeElement && document.activeElement.id; weg();
    var erg = art && $(ART[art][0]), box = $('checkBox'); if (!stand || !erg || !box) return;
    var h = kasten('baHinweis'), ti = el('h3', 'ba-h', stand.fehlt ? 'Bitte vergleiche Antrag und Check' : stand.klar ? 'Im Antrag steht etwas anderes als im Check' : 'Antrag und Check: Bitte vergleiche diese Angaben'); ti.tabIndex = -1; h.appendChild(ti);
    if (stand.fehlt) h.appendChild(el('p', '', 'SoLo konnte die Angaben gerade nicht selbst vergleichen. Sieh nach, ob Personen, Miete, Heizkosten und Einkommen im Antrag und im Check gleich sind.'));
    else {
      var ul = el('ul'); stand.zeilen.forEach(function (z) { ul.appendChild(el('li', '', z)); }); h.appendChild(ul);
      h.appendChild(el('p', '', stand.klar ? 'Kläre das zuerst, sonst stimmt die Prüfung nicht. Sie rechnet mit den Angaben aus dem Check.' : 'Die Prüfung rechnet mit den Angaben aus dem Check. Sind sie falsch, stimmt auch das Ergebnis nicht.'));
    }
    var b = el('div', 'btns'), a = ART[art][1];
    var check = function () { ctx.imCheck(stand.ids || FELDER.miete); };
    b.appendChild(stand.wahl ? knopf('btn primary', 'Jetzt klären', 'baKlaeren', function () { if (!klaeren(h)) check(); }) : knopf('btn primary', 'Im Check ändern', 'baCheck', check));
    b.appendChild(knopf('btn', 'Antrag öffnen', 'baAntrag', function () { ctx.antrag(a); }));
    h.appendChild(b); box.insertBefore(h, box.firstChild);
    var k = kasten('baErgebnis'); k.appendChild(el('p', '', stand.klar ? 'Vorsicht: Dieses Ergebnis kann falsch sein. Im Antrag steht etwas anderes als im Check.' : 'Vorsicht: Vergleiche zuerst die Angaben im Antrag und im Check.'));
    k.appendChild(knopf('linkbtn', 'Ansehen', 'baAnsehen', function () { var z = $('baHinweis'); if (!z) return; try { z.scrollIntoView({ block: 'center' }); } catch (e) { /* ältere Browser */ } z.querySelector('h3').focus({ preventScroll: true }); }));
    erg.parentNode.insertBefore(k, erg);
    if (/^ba[A-Z]/.test(fokus || '') && $(fokus)) $(fokus).focus({ preventScroll: true });
  }
  // Gemeinsame Seite „auch für den Check nutzen?“ im Hinweis: je Angabe Check oder Antrag wählen, danach rechnet die Prüfung neu
  function klaeren(h) {
    var k = el('div'), v = ctx.vorgang(), a = art;
    if (typeof AkteCheckApp === 'undefined' || !AkteCheckApp.seite(k, function () { if (v === ctx.vorgang() && a === art) { ctx.geklaert(); var z = $('baHinweis') || $('checkBox'), f = z.querySelector('h3, h2'); if (f) { f.tabIndex = -1; f.focus({ preventScroll: true }); } } })) return false;
    h.textContent = ''; h.classList.add('offen'); h.appendChild(k); k.querySelector('h2').focus({ preventScroll: true }); return true;
  }
  // a: Art des geöffneten Bescheids oder null. Aufruf beim Öffnen, bei der Rückkehr in die Ansicht und nach dem Schließen des Antrags
  function zeigen(a) {
    var n = ++nr; art = ART[a] ? a : null; stand = null; weg(); if (!art || !ctx) return;
    var s = ctx.check(), v = ctx.vorgang(); if (!s || !ctx.akte()) return;
    ctx.laden(function () {
      if (n !== nr || v !== ctx.vorgang()) return; // inzwischen anderer Bescheid oder Vorgang
      var akte = ctx.akte(); s = ctx.check(); if (!akte || !s) return;
      if (typeof AkteCheck === 'undefined') stand = { fehlt: true }; else { try { stand = vergleich(AkteCheck, s, akte, ctx.heute(), ctx.entschieden()); } catch (e) { stand = { fehlt: true }; } }
      zeichnen();
    });
  }
  return { init: function (c) { ctx = c; }, zeigen: zeigen, vergleich: vergleich, FELDER: FELDER, ART: ART };
})();
if (typeof module !== 'undefined') module.exports = BescheidAbgleich;
