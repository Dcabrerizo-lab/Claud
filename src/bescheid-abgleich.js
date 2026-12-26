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
  function hierVon(a) { return (a.personen || []).filter(function (p) { return p.rolle !== 'andere' && !weg0(p); }); }
  function weg0(p) { return p.rolle === 'kindAussen' || p.lebtWoanders === true || (p.rolle === 'kind' && ((p.kg || {}).beiMir === 'nein' || p.kindergeld === 'aussen' || (p.kiz || {}).status === 'nein')); }
  function gross(p) { return p.rolle !== 'kind'; }
  function unter18(p, tag) { var m = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(p.geb || ''); return !!m && String(Number(m[3]) + 18) + '-' + m[2] + '-' + m[1] > tag; } // Geburtsdatum fehlt: vielleicht erwachsen
  function betrag(v) { return zahl(typeof v === 'string' ? v.replace(/\./g, '').replace(',', '.') : v); }
  // ---------- Umgekehrt: Im Check steht etwas, im Antrag ausdrücklich „nein“ ----------
  // Selbst beantwortet, keine Vorbelegung. Offen bleibt still: Jede Person, um die es gehen kann, muss „nein“ gesagt haben
  function sagt(p, orte, wert) { return orte.some(function (o) { var t = o.split('.'); return (p[t[0]] || {})[t[1]] === wert && !(t[0] === 'jn' && (p._auto || {})[t[1]] === wert); }); }
  function keinGeld(p) { var l = (Array.isArray(p.brutto) ? p.brutto : []).filter(function (x) { return x && (x.art || x.betrag); }); return l.length ? l.every(function (x) { return x.art; }) : p.bruttoKeine === true || (p.einnahmen || []).indexOf('Keine') >= 0; }
  var BEH = ['jn.behinderung', 'gs.behindert'];
  // feld: [steht im Check?, Personen, sagt diese Person „nein“?]
  var GEGEN = {
    kindEink: [function (s) { return zahl(s.kindEink) > 0; }, 'kinder', keinGeld], waisen: [function (s) { return zahl(s.waisen) > 0; }, 'kinder', keinGeld],
    uzBetrag: [function (s) { return zahl(s.uzBetrag) > 0; }, 'grosse', function (p, a) { return sagt(p, ['jn.zahltUnterhalt'], 'nein') || (a.wg || {}).unterhaltZahlen === 'nein'; }],
    pflegegrad: [function (s) { return Number(s.pflegegrad) > 0; }, 'alle', function (p) { return sagt(p, ['gs.pflegebeduerftig'], 'nein'); }],
    bhPerson: [function (s) { return !!s.bhPerson; }, 'behinderte', function (p) { return sagt(p, BEH, 'nein'); }],
    mzG: [function (s) { return !!s.mzG; }, 'behinderte', function (p) { return sagt(p, ['jn.merkzeichenG', 'gs.merkG', 'gs.ausweis'].concat(BEH), 'nein'); }], // ohne Behinderung oder Ausweis fragt der Antrag nicht danach
    teilhabe: [function (s) { return !!s.teilhabe; }, 'behinderte', function (p) { return sagt(p, ['jn.teilhabe'].concat(BEH), 'nein'); }],
    ernaehrung: [function (s) { return !!s.ernaehrung; }, 'alle', function (p) { return sagt(p, ['jn.ernaehrung', 'gs.ernaehrung'], 'nein'); }],
    emStd: [function (s) { return !!s.emStd; }, 'erwachsene', function (p, a, s) { return sagt(p, ['gs.erwerbsgemindert'], 'nein') || (s.emStd === 'unter3' && sagt(p, ['jn.erwerbsfaehig'], 'ja')); }], // der Jobcenter-Antrag fragt nur nach weniger als 3 Stunden
    uvgWechsel: [function (s) { return !!s.uvgWechsel; }, 'kinder', function (p) { return sagt(p, ['jn.wechselmodell'], 'nein') || (p.kiz || {}).staendig === 'ja'; }]
  };
  function gegen(modul, s, akte, tag) {
    var hier = hierVon(akte), ab = modul.ableiten ? modul.ableiten(akte, tag) : {}; if (!hier.length || !modul.THEMEN) return [];
    return Object.keys(GEGEN).filter(function (f) {
      var g = GEGEN[f], um = g[1] === 'behinderte' ? s.bhPerson === 'erwNach25' ? 'erwachsene' : 'alle' : g[1], // „ein Kind unter 18“, „ein Kind ab 18“: das Kind muss im Antrag „nein“ haben
        l = hier.filter(function (p) { return um === 'alle' || (um === 'erwachsene' ? gross(p) || !unter18(p, tag) : gross(p) === (um === 'grosse')); });
      return g[0](s) && l.length && l.every(function (p) { return g[2](p, akte, s); }) && !(modul.THEMEN[f][3](akte, tag, ab) || []).length; // irgendwo „ja“: vergleicht unterschiede()
    }).map(function (f) { return { feld: f, titel: modul.THEMEN[f][0], art: 'gegen', imFeld: modul.THEMEN[f][4], setzt: null, kennung: '' }; });
  }
  // Werte aus dem Antrag für Angaben, die unterschiede() nur als Hinweis nennt; [] = kein Betrag
  function werte(x, akte) {
    if (x.feld === 'pflegegrad') return hierVon(akte).map(function (p) { return [(p.gs || {}).pflegegrad, (p.wbs || {}).pflegegrad]; }).reduce(function (l, y) { return l.concat(y); }, []).filter(function (y, i, l) { return /^[1-5]$/.test(y) && l.indexOf(y) === i; });
    if (x.feld !== 'heizkosten') return []; var h = akte.pauschal === 'nein' ? betrag(akte.heizkosten) : null; if (!(h > 0)) h = betrag((((akte.wg || {}).enthalten || {}).heizung || {}).betrag); return h > 0 ? [h] : [];
  }
  // Gleiche Summe, aber im Antrag ohne Heizung oder mit Garage, Strom …: unterschiede() sieht hier keinen Unterschied
  function gleicheSumme(modul, s, akte, tag) {
    var x = modul.ableiten ? modul.ableiten(akte, tag).miete : null, c = zahl(s.miete);
    if (!x || x.sicher || !/^(heizung|dabei)$/.test(x.grund) || x.wert === null || c === null || Math.abs(c - x.wert) >= 1) return [];
    return [{ feld: 'miete', titel: modul.TITEL.miete, art: 'unklar', imCheck: c, inAkte: x.wert, grund: modul.GRUND[x.grund], frage: modul.GRUND[x.grund] + ' Im Check steht: ' + modul.wort('miete', c) + '.', kennung: JSON.stringify([c, x.wert, x.grund, x.abdruck]), setzt: null }];
  }
  function satz(x, s, wort, w) {
    if (x.art === 'widerspruch') return x.titel + ': im Antrag ' + wort(x.feld, x.inAkte) + ', im Check ' + wort(x.feld, x.imCheck) + '.';
    if (x.art === 'gegen' && x.feld === 'waisen') return x.titel + ': im Antrag steht keine Waisenrente, im Check ' + wort('miete', zahl(s.waisen)) + '.';
    if (x.art === 'gegen' && x.feld === 'kindEink') return x.titel + ': im Antrag steht kein eigenes Geld, im Check ' + wort('miete', zahl(s.kindEink)) + '.';
    if (x.art === 'gegen') return x.feld === 'emStd' ? x.titel + ': Im Check steht eine Einschränkung, im Antrag nicht.' : x.titel + ': im Antrag nein, im Check ' + (x.feld === 'uzBetrag' ? wort('miete', zahl(s.uzBetrag)) : x.feld === 'pflegegrad' ? s.pflegegrad : 'ja') + '.';
    if (x.art === 'leer') return x.titel + ': im Antrag ' + wort(x.feld, x.inAkte) + ', im Check steht dazu nichts.' + (offen(x) ? ' ' + x.hinweis : '');
    if (x.feld === 'heizkosten') return x.titel + ': im Antrag ' + (w.length ? wort('miete', w[0]) : 'ein anderer Betrag') + ', im Check ' + wort('miete', zahl(s.heizkosten)) + '.';
    if (zweiWerte(x, s, w)) return x.titel + ': im Antrag ' + w.join(' und ') + ', im Check ' + s.pflegegrad + '.';
    return x.titel + ': ' + x.frage;
  }
  // Der Check meint es enger (Schule ab Klasse 10, Schwangerschaft ab der 13. Woche): Er kann mit „nein“ recht haben
  function offen(x) { return x.art === 'leer' && x.vorgewaehlt === false && !!x.hinweis; }
  // Auf beiden Seiten steht ein Wert, und sie sind verschieden
  function zweiWerte(x, s, w) { return w.length > 0 && (x.feld === 'heizkosten' ? !leer(s.heizkosten) : Number(s.pflegegrad) > 0); }

  // ---------- Kennung zum Abhaken ----------
  // Alles, was der Vergleich zu dieser Angabe auf beiden Seiten liest (mit Beträgen und Zeitraum), dazu immer: wer in der Wohnung lebt. Ändert sich davon etwas, kommt der Hinweis wieder.
  // „jn.x“ = Feld x in p.jn; „*“ am Anfang = Angabe zum ganzen Haushalt
  var GELD = ['brutto', 'bruttoKeine', 'einnahmen', 'arbeit', 'erwerb', 'jn.selbstJetzt', 'gs.geld', 'wbs.einnahmen'], WOHNEN = ['*wohnen', '*pauschal', '*pauschalmiete', '*grundmiete', '*nebenkosten', '*heizkosten', '*sonstigeKosten', '*sonstigerBetrag', '*wohnungFuer', '*wg.gesamtmiete', '*wg.enthalten', '*wg.schonDa', '*wg.wohnung', 'str', 'nr', 'plz', 'ort'], KIND = ['elternteilTot', 'kiz.elternteil', 'kiz.wenigUnterhalt', 'uvg.verstorben', 'uvg.status'];
  var LIEST = { kindEink: GELD, waisen: GELD, einkommen: GELD, einkommen1: GELD, einkommen2: GELD, unterhalt: GELD, arbeit1: GELD, arbeit2: GELD, ausbildung: GELD.concat('jn.schueler'), uzBetrag: ['jn.zahltUnterhalt', '*wg.unterhaltZahlen'], miete: WOHNEN, heizkosten: WOHNEN, wohnart: WOHNEN, kinder: ['jn.schueler', 'erwerb'], warmwasser: ['*warmwasser'].concat(WOHNEN), schwanger: ['jn.schwanger'],
    pflegegrad: ['gs.pflegegrad', 'wbs.pflegegrad', 'gs.pflegebeduerftig'], bhPerson: BEH.concat('gs.ausweis', 'wbs.schwerbehindert'), mzG: ['jn.merkzeichenG', 'gs.merkG'], teilhabe: ['jn.teilhabe'], ernaehrung: ['jn.ernaehrung', 'gs.ernaehrung'], emStd: ['jn.erwerbsfaehig', 'gs.erwerbsgemindert'], unterhaltFehlt: KIND.concat(GELD), uvgPartner: KIND.concat(GELD) };
  var WER = ['id', 'rolle', 'geb', 'lebtWoanders', 'kindergeld', 'wgVerwandt', 'kg.beiMir', 'kiz.status', 'kiz.staendig', 'jn.wechselmodell', 'familienstand', '*personenWohnung', '*andereDa', '*wg.nichtHaushalt'], HAUSHALT = ['adults', 'kids', 'kidsU6', 'kids14', 'young', 'hhAndere', 'wohnart'];
  function hole(o, weg) { var t = weg.split('.'), x = (o || {})[t[0]]; return t[1] ? (x || {})[t[1]] : x; }
  // Dieselbe Zahl, anders geschrieben („80“, „80,00“, „1.500“, 1500), ist keine Änderung. Datum, Text und Haken bleiben, wie sie sind
  function gleich(v) {
    if (leer(v)) return ''; if (Array.isArray(v)) return v.map(gleich); if (typeof v === 'object') { var o = {}; Object.keys(v).sort().forEach(function (k) { o[k] = gleich(v[k]); }); return o; }
    return typeof v === 'string' && /^(\d+|\d{1,3}(\.\d{3})+)(,\d+)?$/.test(v.trim()) ? betrag(v.trim()) : v;
  }
  function kennung(x, s, akte) {
    var orte = WER.concat(LIEST[x.feld] || []), a = akte || {}; 
    return kurz(JSON.stringify([[x.art, x.grund || ''], HAUSHALT.concat(FELDER[x.feld]).map(function (f) { return gleich(s[f]); }), orte.filter(function (o) { return o.charAt(0) === '*'; }).map(function (o) { return gleich(hole(a, o.slice(1))); }), (a.personen || []).map(function (p) { return orte.filter(function (o) { return o.charAt(0) !== '*'; }).map(function (o) { return gleich(hole(p, o)); }); })]));
  }
  function kurz(t) { var a = 5381, b = 52711; for (var i = 0; i < t.length; i++) { a = (a * 33 ^ t.charCodeAt(i)) >>> 0; b = (b * 31 + t.charCodeAt(i)) >>> 0; } return a.toString(36) + '.' + b.toString(36); } // Prüfzahl: im Merker stehen keine Beträge
  // gemerkt: { feld: kennung } aus „Verglichen, der Check stimmt“; a: Bescheidart
  // → { zeilen: [{ feld, titel, text, kennung, haken: darf abgehakt werden }], klar: mindestens ein echter Unterschied, ids: Fragen im Check, wahl: die gemeinsame Seite kann etwas klären } oder null
  function vergleich(modul, s, akte, tag, gemerkt, a) {
    if (!s || !akte) return null;
    var l = modul.unterschiede(s, akte, tag, { alle: true }), wg = !!s.hhAndere || l.some(function (x) { return x.feld === 'andere' || x.grund === modul.GRUND.wg; }), ids = [], m = gemerkt || {};
    if (!l.some(function (x) { return x.feld === 'miete'; })) l = l.concat(gleicheSumme(modul, s, akte, tag)); l = l.concat(gegen(modul, s, akte, tag));
    // fest: auf beiden Seiten steht etwas Eindeutiges und Verschiedenes; das lässt sich nur ändern, nicht abhaken. In einer Wohnung mit anderen zählt im Check nur der eigene Anteil der Heizkosten
    var fest = function (x) { return x.art === 'widerspruch' || x.art === 'gegen' || (!(wg && x.feld === 'heizkosten') && zweiWerte(x, s, werte(x, akte))); };
    l = l.filter(function (x) { return (x.art === 'gegen' || zaehlt(x, s, modul)) && (NICHT[a] || []).indexOf(x.feld) < 0 && (fest(x) || m[x.feld] !== kennung(x, s, akte)); });
    l = l.filter(function (x) { return !/^arbeit/.test(x.feld) || !l.some(function (y) { return y.feld === 'einkommen' + x.feld.slice(-1); }); }); // steht schon beim Einkommen
    if (!l.length) return null;
    l.forEach(function (x) { [x.imFeld].concat(FELDER[x.feld]).forEach(function (id) { if (id && ids.indexOf(id) < 0) ids.push(id); }); });
    return { zeilen: l.map(function (x) { return { feld: x.feld, titel: x.titel, text: satz(x, s, modul.wort, werte(x, akte)), kennung: kennung(x, s, akte), haken: !fest(x) }; }), ids: ids, wahl: l.some(function (x) { return !!x.setzt; }),
      klar: l.some(function (x) { return fest(x) || (x.art === 'leer' && !offen(x)); }) };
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
  return { init: function (c) { ctx = c; }, zeigen: zeigen, vergleich: vergleich, kennung: kennung, FELDER: FELDER, GEGEN: GEGEN, OHNE: OHNE, NICHT: NICHT, ART: ART };
})();
if (typeof module !== 'undefined') module.exports = BescheidAbgleich;
