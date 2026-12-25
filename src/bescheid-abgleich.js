// Hinweis vor der Bescheid-Prüfung: Im Antrag steht etwas anderes als im Check (Fund der Prozesskette [kette-antraege], 25.12.2026, ernst).
// Die Bescheid-Prüfung (erweiterungen/vorschau.js) übernimmt ihre eigenen Angaben aus dem Check. Steht im Antrag etwas anderes, wäre „stimmt überein“ eine
// falsche Entwarnung. Verglichen wird nur mit AkteCheck.unterschiede() (src/akte-check.js, mit dem Antragsweg nachgeladen).
//  - Welche Angaben zählen: alles, was haushalt() in src/app.js aus dem Check liest (FELDER; bewusst nicht: OHNE). Ein neues Feld dort macht den Test rot.
//  - Ein leeres Feld im Check heißt für die Prüfung oft „nein“ (kein Haken bei Boiler, Schwangerschaft …). Sagt der Antrag „ja“, zählt das als Unterschied.
//  - Widerspruch: klären auf der gemeinsamen Seite aus src/akte-check-app.js. Alles andere kann die Person auch mit „Verglichen, der Check stimmt“ abhaken; das gilt
//    je Angabe, bis sich im Antrag oder im Check daran etwas ändert (Merker lotse.akte-check, Teil bescheid). „Übernehmen“ ohne Wahl zählt nicht als geklärt.
// Gezeichnet wird deutsch, angezeigt in der App-Sprache (src/antrag-sprache.js). Test: test/test-kette-bescheid-abgleich.js
/* global AkteCheck, AkteCheckApp, AntragSprache */
/* exported BescheidAbgleich */
var BescheidAbgleich = (function () {
  'use strict';
  // Art des Bescheids → Kasten für das Ergebnis und Antrag dazu
  var ART = { jc: ['bs-erg', 'ggeld'], sa: ['ga-erg', 'gsa'], wg: ['wg-erg', 'wohngeld'], fk: ['kz-erg', 'kiz'] };
  // Angabe (TITEL und THEMEN in src/akte-check.js) → Felder im Check
  var FELDER = { erwachsene: ['adults'], kinder: ['kids', 'kidsU6', 'kids14', 'young', 'kidsAlter'], andere: ['hhAndere'], gebJahr: ['gebJahr'], plz: ['plz'], wohnart: ['wohnart', 'miete', 'heizkosten'], miete: ['miete'], heizkosten: ['heizkosten'], warmwasser: ['warmwasser'],
    einkommen1: ['ek1Art', 'ek1Brutto', 'ek1Netto', 'ek1bArt', 'ek1bBetrag', 'egArt1'], einkommen2: ['ek2Art', 'ek2Brutto', 'ek2Netto', 'ek2bArt', 'ek2bBetrag', 'egArt2'], arbeit1: ['ek1Art', 'ek1bArt'], arbeit2: ['ek2Art', 'ek2bArt'],
    einkommen: ['ek1Art', 'ek1Brutto', 'ek1Netto', 'ek2Art', 'ek2Brutto', 'ek2Netto', 'zusatzRente'], unterhalt: ['unterhalt'], kindEink: ['kindEink'], waisen: ['waisen'], uzBetrag: ['uzBetrag'], ausbildung: ['ausbildung', 'babBetrieb'], baby: ['baby', 'egVor', 'egKinder'], schwanger: ['schwanger'],
    pflegegrad: ['pflegegrad'], bhPerson: ['bhPerson', 'gdb', 'behinderung', 'bhWeitere', 'wfbmEssen'], mzG: ['mzG'], teilhabe: ['teilhabe'], ernaehrung: ['ernaehrung'], emStd: ['emStd'], unterhaltFehlt: ['unterhaltFehlt'], uvgPartner: ['uvgPartner'], uvgWechsel: ['uvgWechsel'] };
  // Liest die Bescheid-Prüfung aus dem Check, vergleicht der Hinweis aber nicht: warum
  var OHNE = { grundrente33: 'fragt kein Antrag', kapErtrag: 'fragt der Check nicht', mietstufe: 'bestimmt die App aus der Postleitzahl', plzPick: 'bestimmt die App aus der Postleitzahl' };
  // Zählt bei dieser Bescheidart nicht: Wohngeld kennt keine Mehrbedarfe; die Postleitzahl (Mietenstufe) zählt nur beim Wohngeld
  var NICHT = { wg: ['warmwasser', 'schwanger', 'mzG', 'teilhabe', 'ernaehrung', 'emStd', 'gebJahr'], jc: ['plz'], sa: ['plz'], fk: ['plz'] };
  // Leer im Check heißt für die Bescheid-Prüfung „nein“. Andere leere Felder (Miete, Einkommen, Alter) fragt sie selbst
  var LEER_NEIN = ['warmwasser', 'schwanger', 'andere', 'unterhalt', 'ausbildung', 'wohnart'];
  var ctx = null, nr = 0, art = null, stand = null, anzeige = [];
  function $(id) { return document.getElementById(id); }
  function leer(v) { return v === null || v === undefined || v === ''; }
  function zahl(v) { var x = leer(v) ? NaN : Number(String(v).replace(',', '.')); return isFinite(x) ? x : null; }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }
  function knopf(cls, text, id, fn) { var b = el('button', cls, text); b.type = 'button'; b.id = id; b.addEventListener('click', fn); return b; }

  // ---------- Rechnen (rein) ----------
  function zaehlt(x, s, modul) {
    if (!FELDER[x.feld] || x.nurMit) return false;
    if (x.art === 'widerspruch') return true;
    if (x.art === 'hinweis') return x.feld === 'einkommen' ? s.ek1Art === 'ohne' || s.ek2Art === 'ohne' : x.feld === 'heizkosten' ? !leer(s.heizkosten) : true;
    if (x.imCheck === null) { // im Check leer
      if (LEER_NEIN.indexOf(x.feld) < 0) return false;
      return x.art === 'unklar' ? x.grund !== modul.GRUND.teil : !(leer(x.inAkte) || x.inAkte === false || x.inAkte === 0 || x.inAkte === 'miete');
    }
    return x.art === 'unklar' && x.feld !== 'gebJahr'; // „vielleicht älter“: Die Prüfung nimmt nur dein Alter
  }
  // Gleiche Summe, aber im Antrag ohne Heizung oder mit Garage, Strom …: unterschiede() sieht hier keinen Unterschied
  function gleicheSumme(modul, s, akte, tag) {
    var x = modul.ableiten ? modul.ableiten(akte, tag).miete : null, c = zahl(s.miete);
    if (!x || x.sicher || !/^(heizung|dabei)$/.test(x.grund) || x.wert === null || c === null || Math.abs(c - x.wert) >= 1) return [];
    return [{ feld: 'miete', titel: modul.TITEL.miete, art: 'unklar', imCheck: c, inAkte: x.wert, grund: modul.GRUND[x.grund], frage: modul.GRUND[x.grund] + ' Im Check steht: ' + modul.wort('miete', c) + '.', kennung: JSON.stringify([c, x.wert, x.grund, x.abdruck]), setzt: null }];
  }
  function satz(x, s, wort) {
    if (x.art === 'widerspruch') return x.titel + ': im Antrag ' + wort(x.feld, x.inAkte) + ', im Check ' + wort(x.feld, x.imCheck) + '.';
    if (x.art === 'leer') return x.titel + ': im Antrag ' + wort(x.feld, x.inAkte) + ', im Check steht dazu nichts.';
    if (x.feld === 'heizkosten') return x.titel + ': im Antrag ein anderer Betrag, im Check ' + wort('miete', zahl(s.heizkosten)) + '.';
    return x.titel + ': ' + x.frage;
  }
  // Kennung einer Angabe: was im Antrag steht und was im Check steht
  function kennung(x, s) { return JSON.stringify([x.kennung, FELDER[x.feld].map(function (f) { return leer(s[f]) ? '' : s[f]; })]); }
  // gemerkt: { feld: kennung } aus „Verglichen, der Check stimmt“; a: Bescheidart
  // → { zeilen: [{ feld, titel, text, kennung, haken: darf abgehakt werden }], klar: mindestens ein echter Unterschied, ids: Fragen im Check, wahl: die gemeinsame Seite kann etwas klären } oder null
  function vergleich(modul, s, akte, tag, gemerkt, a) {
    if (!s || !akte) return null;
    var l = modul.unterschiede(s, akte, tag, { alle: true }), wg = !!s.hhAndere || l.some(function (x) { return x.feld === 'andere' || x.grund === modul.GRUND.wg; }), ids = [], m = gemerkt || {};
    if (!l.some(function (x) { return x.feld === 'miete'; })) l = l.concat(gleicheSumme(modul, s, akte, tag));
    l = l.filter(function (x) { return zaehlt(x, s, modul) && (NICHT[a] || []).indexOf(x.feld) < 0 && (x.art === 'widerspruch' || m[x.feld] !== kennung(x, s)); });
    l = l.filter(function (x) { return !/^arbeit/.test(x.feld) || !l.some(function (y) { return y.feld === 'einkommen' + x.feld.slice(-1); }); }); // steht schon beim Einkommen
    if (!l.length) return null;
    l.forEach(function (x) { [x.imFeld].concat(FELDER[x.feld]).forEach(function (id) { if (id && ids.indexOf(id) < 0) ids.push(id); }); });
    return { zeilen: l.map(function (x) { return { feld: x.feld, titel: x.titel, text: satz(x, s, modul.wort), kennung: kennung(x, s), haken: x.art !== 'widerspruch' }; }), ids: ids, wahl: l.some(function (x) { return !!x.setzt; }),
      klar: l.some(function (x) { return x.art === 'widerspruch' || x.art === 'leer' || (x.feld === 'heizkosten' && !wg); }) }; // in einer Wohnung mit anderen zählt im Check nur der eigene Anteil
  }

  // ---------- Zeigen ----------
  function weg() { anzeige.forEach(function (f) { f(); }); anzeige = []; ['baHinweis', 'baErgebnis'].forEach(function (id) { var e = $(id); if (e) e.remove(); }); }
  function kasten(id) { var e = el('div', 'notice ba'); e.id = id; e.setAttribute('role', 'note'); e.lang = 'de'; e.dir = 'ltr'; return e; }
  function zeichnen() {
    var fokus = document.activeElement && document.activeElement.id; weg();
    var erg = art && $(ART[art][0]), box = $('checkBox'); if (!stand || !erg || !box) return;
    var vom = ctx.antragVom(ART[art][1]);
    var h = kasten('baHinweis'), ti = el('h3', 'ba-h', stand.fehlt ? 'Bitte vergleiche Antrag und Check' : stand.klar ? vom ? 'Im Antrag vom ' + vom + ' steht etwas anderes als im Check' : 'Im Antrag steht etwas anderes als im Check' : 'Antrag und Check: Bitte vergleiche diese Angaben'); ti.tabIndex = -1; h.appendChild(ti);
    if (stand.fehlt) h.appendChild(el('p', '', 'SoLo konnte die Angaben gerade nicht selbst vergleichen. Sieh nach, ob Personen, Miete, Heizkosten und Einkommen im Antrag und im Check gleich sind.'));
    else {
      var ul = el('ul'); stand.zeilen.forEach(function (z) {
        var li = el('li'), k = null; li.appendChild(el('span', '', z.text)); ul.appendChild(li); if (!z.haken) return;
        k = knopf('linkbtn ba-ok', 'Verglichen, der Check stimmt', 'baOk-' + z.feld, function () { abhaken(z); }); k.setAttribute('aria-label', 'Verglichen, der Check stimmt: ' + z.titel); li.appendChild(k);
      }); h.appendChild(ul);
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
    if (/^ba[A-Z]/.test(fokus || '')) ($(fokus) || ti).focus({ preventScroll: true });
    uebersetzen([h, k]);
  }
  // Wie das Antragsblatt: Fehlt eine Übersetzung, bleibt der Satz deutsch
  function uebersetzen(kaesten) {
    var l = ctx.lang(), n = nr; if (l === 'de' || typeof AntragSprache === 'undefined') return;
    AntragSprache.laden(l, function (ok) { if (ok && n === nr && l === ctx.lang()) kaesten.forEach(function (k) { if (k.isConnected) anzeige.push(AntragSprache.anzeigen(k, l, function () { return AntragSprache.eigene([ctx.akte()]); })); }); });
  }
  // „Verglichen, der Check stimmt“: gilt für diese Angabe, bis sich im Antrag oder im Check etwas daran ändert
  function abhaken(z) {
    var m = Object.assign({}, ctx.verglichen()); m[z.feld] = z.kennung; if (!ctx.merken(m)) return;
    zeigen(art, true);
  }
  // Gemeinsame Seite „auch für den Check nutzen?“ im Hinweis: je Angabe Check oder Antrag wählen, danach rechnet die Prüfung neu
  function klaeren(h) {
    var k = el('div'), v = ctx.vorgang(), a = art;
    if (typeof AkteCheckApp === 'undefined' || !AkteCheckApp.seite(k, function () { if (v === ctx.vorgang() && a === art) { ctx.geklaert(); var z = $('baHinweis') || $('checkBox'), f = z.querySelector('h3, h2'); if (f) { f.tabIndex = -1; f.focus({ preventScroll: true }); } } })) return false;
    h.textContent = ''; h.classList.add('offen'); h.appendChild(k); k.querySelector('h2').focus({ preventScroll: true }); return true;
  }
  // a: Art des geöffneten Bescheids oder null; fokus: nach dem Abhaken. Aufruf beim Öffnen, bei der Rückkehr in die Ansicht und nach dem Schließen des Antrags
  function zeigen(a, fokus) {
    var n = ++nr; art = ART[a] ? a : null; stand = null; weg(); if (!art || !ctx) return;
    var s = ctx.check(), v = ctx.vorgang(); if (!s || !ctx.akte()) return;
    ctx.laden(function () {
      if (n !== nr || v !== ctx.vorgang()) return; // inzwischen anderer Bescheid oder Vorgang
      var akte = ctx.akte(); s = ctx.check(); if (!akte || !s) return;
      if (typeof AkteCheck === 'undefined') stand = { fehlt: true }; else { try { stand = vergleich(AkteCheck, s, akte, ctx.heute(), ctx.verglichen(), art); } catch (e) { stand = { fehlt: true }; } }
      zeichnen(); if (!fokus) return; var z = $('checkBox').querySelector('#baHinweis h3, .pp-teil:not([hidden]) h2'); if (z) { z.tabIndex = -1; z.focus({ preventScroll: true }); }
    });
  }
  return { init: function (c) { ctx = c; }, zeigen: zeigen, vergleich: vergleich, kennung: kennung, FELDER: FELDER, OHNE: OHNE, NICHT: NICHT, ART: ART };
})();
if (typeof module !== 'undefined') module.exports = BescheidAbgleich;
