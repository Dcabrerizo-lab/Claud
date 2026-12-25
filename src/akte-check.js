// Haushaltsakte → Check: Der Haushalt wird nur einmal erfasst (Auftrag 25.12.2026). Gegenrichtung zu Akte.ausCheck (Check → Akte).
// Reiner Rechenteil: kein DOM, kein Speicher, ändert weder Akte noch Check. Anzeige und Bestätigung bindet der Arbeitsplatz am PC an.
//
//   ableiten(akte, tag)                       → { feld: Ableitung }
//   unterschiede(check, akte, tag, o)         → [{ feld, titel, imCheck, inAkte, sicher, art, grund, frage, quelle, zeit: { check, akte }, neuer, setzt }]
//     art: 'leer' (im Check steht nichts) | 'widerspruch' | 'unklar' (die Akte meint vielleicht etwas anderes, grund sagt was; nie übernehmen ohne Eingabe im Check)
//     o (freiwillig): { stand (Merker aus merke), beantwortet: [Felder, die im Check ausdrücklich beantwortet sind], begonnen: false = im Check steht noch gar nichts }
//   anwenden(check, liste, antworten)         → { check (neue Kopie), gefuellt: [feld], geaendert: [feld], offen: [Eintrag], plzNeu }
//     gefüllt wird nur art 'leer' und sicher. Bei Widerspruch nur mit antworten[feld] === 'akte'; 'check' lässt den Check stehen. Ohne Antwort bleibt der Eintrag offen.
//     plzNeu: Postleitzahl geändert → Ort und Mietenstufe neu bestimmen (macht die App), dann neu rechnen
//   merke(stand, check, akte, tag, jetzt)     → neuer Merker { check: { feld: { w, zeit } }, akte: {…}, entschieden }: nach jeder Antwort aufrufen; Zeit = wann sich der Wert zuletzt geändert hat
//   entscheide(stand, eintrag, wahl)          → Merker mit der Antwort. „Im Check stimmt es“ gilt genau für diese zwei Werte; ändert sich einer, fragt SoLo neu
//
// Regeln: (1) Nur dieselbe Tatsache. (2) Aus der Akte zählt nur, was die Person dort bestätigt oder selbst eingegeben hat, nie eine Vorbelegung. (3) Offen bleibt offen, nie geraten, nie still ein „nein“.
//  - Miete: Der Check meint die ganze Miete mit Nebenkosten und Heizung. Aus Einzelbeträgen nur, wenn alle drei da sind; Kaltmiete oder Miete ohne Heizung nie. Alte Wohnung oder Mitbewohner: nie sicher.
//  - Einkommen: Die Akte fragt den Betrag vor Abzügen (p.brutto) → nur in das Brutto-Feld. Ein altes Netto im Check passt dann nicht mehr und wird geleert. Nur monatliche Beträge; Einmaliges und Jahresbeträge nie.
//  - Kinder: nur wer hier lebt; ab 18 nur mit Schule, Ausbildung oder Studium (so fragt der Check); alle Zahlen zusammen oder gar nicht. Andere Personen in der Wohnung sind keine Erwachsenen im Sinn des Checks (hhAndere).
//  - Nicht übertragen: Heizkosten, Vermögen, Auto-Wert (im Check anders gemeint, Prüfvermerk 03.12.2026), Konto und Nummern.
/* global Akte, WohngeldAntrag, Rules */
/* exported AkteCheck */
var AkteCheck = (function () {
  'use strict';
  var node = typeof module !== 'undefined' && typeof require === 'function';
  var A = function () { return typeof Akte !== 'undefined' ? Akte : node ? require('./akte.js') : null; };
  var WG = function () { return typeof WohngeldAntrag !== 'undefined' ? WohngeldAntrag : node ? require('./wohngeld-antrag.js') : null; };
  var R = function () { return typeof Rules !== 'undefined' ? Rules : node ? require('./rules.js') : null; };
  var txt = function (v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); }, leer = function (v) { return v == null || v === ''; };
  var r2 = function (x) { return Math.round(x * 100) / 100; };
  function geld(v) { var t = A().betrag(v); return t ? r2(Number(t.replace(/\./g, '').replace(',', '.'))) : null; }
  function zahl(v) { if (leer(v)) return null; var x = Number(String(v).replace(',', '.')); return isFinite(x) ? x : null; }

  var TITEL = { erwachsene: 'Erwachsene', kinder: 'Kinder im Haushalt', andere: 'Andere Personen in der Wohnung', gebJahr: 'Geburtsjahr', plz: 'Postleitzahl', wohnart: 'Wohnung', miete: 'Miete mit Nebenkosten und Heizung', warmwasser: 'Warmes Wasser',
    einkommen1: 'Dein Einkommen', einkommen2: 'Einkommen der zweiten Person', unterhalt: 'Unterhalt für die Kinder', schwanger: 'Schwangerschaft' };
  var GRUND = { heizung: 'Im Antrag steht die Miete, aber nicht sicher mit Heizung.', dabei: 'In dieser Miete steckt noch etwas anderes, zum Beispiel Strom oder eine Garage.', alt: 'Die Miete im Antrag gilt vielleicht für eine andere Wohnung.', wg: 'In der Wohnung leben noch andere Personen. Im Check zählt nur euer Anteil an der Miete.', sonst: 'Zur Miete kommen noch andere Kosten für die Wohnung.',
    zwei: 'In den Anträgen stehen verschiedene Mieten.', mehrere: 'Im Antrag stehen mehrere Einnahmen.', zeitraum: 'Der Betrag im Antrag gilt nicht für einen Monat.', art: 'Diese Einnahme gibt es im Check so nicht.', netto: 'Im Antrag steht der Betrag vor Abzügen, im Check zählt der ausgezahlte Betrag.',
    alter: 'Bei einem Kind fehlt das Geburtsdatum.', ab18: 'Ein Kind ab 18 zählt im Check nur in Schule, Ausbildung oder Studium.', ab25: 'Ein Kind ist 25 oder älter.', wechsel: 'Ein Kind lebt abwechselnd bei beiden Eltern.', verwandt: 'Es fehlt noch, ob ihr verwandt seid.', teil: 'Bei einem Kind fehlen die Einnahmen noch.', keineMiete: 'Im Antrag stehen keine Kosten für das Wohnen.' };

  // ---------- Hat die Person das in der Akte selbst beantwortet? ----------
  // gefragt[Antrag] = [{ id, seite, person (Kennung) … }] aus dem Fragen-Bildschirm; gesehen[seite] = mit „Weiter“ bestätigt (src/akte.js)
  function bewusst(a, ids, seite, person, tag) {
    var g = a.gefragt || {}; if (Object.keys(g).some(function (k) { return (g[k] || []).some(function (x) { return x && ids.indexOf(x.id) >= 0 && (leer(x.person) || !person || x.person === person); }); })) return true;
    return !!seite && A().bestaetigt(a, seite, tag);
  }
  function woanders(p) { return p.rolle === 'kindAussen' || (p.rolle === 'kind' && (p.lebtWoanders === true || (p.kg || {}).beiMir === 'nein' || p.kindergeld === 'aussen')); }
  function gut(wert, setzt, quelle) { return { wert: wert, setzt: setzt, sicher: true, quelle: quelle }; }
  function unklar(grund, wert, quelle) { return { wert: wert === undefined ? null : wert, setzt: null, sicher: false, grund: grund, quelle: quelle }; }

  // ---------- Haushalt ----------
  function haushalt(a, tag, aus) {
    var pp = a.personen || []; if (!pp.length || !A().bestaetigt(a, 'haushalt', tag)) return;
    var hier = pp.filter(function (p) { return !woanders(p); }), n = hier.some(function (p) { return p.rolle === 'partner'; }) ? 2 : 1, q = { seite: 'haushalt' };
    aus.erwachsene = gut(n, { adults: n }, q);
    var kinder = hier.filter(function (p) { return p.rolle === 'kind'; }), al = kinder.map(function (p) { return A().alter(p.geb, tag); }), ab18 = kinder.filter(function (p, i) { return al[i] !== null && al[i] >= 18; });
    var lernt = function (p) { return (p.jn || {}).schueler === 'ja' && (p._auto || {}).schueler !== 'ja' ? true : p.erwerb === 'az'; };
    var z = function (von, bis) { return al.filter(function (x) { return x !== null && x >= von && x < bis; }).length; };
    if (al.indexOf(null) >= 0) aus.kinder = unklar('alter', null, q);
    else if (z(25, 200)) aus.kinder = unklar('ab25', null, q);
    else if (!ab18.every(lernt)) aus.kinder = unklar('ab18', null, q);
    else if (kinder.some(function (p) { return (p.jn || {}).wechselmodell === 'ja'; })) aus.kinder = unklar('wechsel', null, q);
    else { var w = { kids: z(0, 18), kidsU6: z(0, 6), kids14: z(14, 18), young: z(18, 25), kinder12: z(12, 18) > 0 }; aus.kinder = gut(w, Object.assign({ kidsAlter: true }, w), q); }
    var andere = hier.filter(function (p) { return p.rolle === 'andere'; }), fremd = andere.map(function (p) { return p.wgVerwandt || ''; });
    if (andere.length) aus.andere = fremd.some(function (x) { return /^(eltern|partnereltern|grosseltern|enkel|geschwister|nah)$/.test(x); }) ? gut('verwandte', { hhAndere: 'verwandte' }, q) : fremd.every(function (x) { return x === 'nein'; }) ? gut('wg', { hhAndere: 'wg' }, q) : unklar('verwandt', null, q);
    var ich = pp[0], g = A().datum(ich.geb); if (g) aus.gebJahr = gut(Number(g.slice(6)), { gebJahr: Number(g.slice(6)) }, { seite: 'haushalt', person: 0 });
    // Schwangerschaft: jemand „ja“ reicht; „nein“ nur, wenn alle Erwachsenen „nein“ gesagt haben
    var er = hier.filter(function (p) { return p.rolle === 'ich' || p.rolle === 'partner'; }), sw = er.map(function (p) { return bewusst(a, ['schwanger'], 'lage', p.id, tag) ? (p.jn || {}).schwanger : ''; });
    if (sw.indexOf('ja') >= 0) aus.schwanger = gut(true, { schwanger: true }, { seite: 'lage' }); else if (sw.every(function (x) { return x === 'nein'; })) aus.schwanger = gut(false, { schwanger: false }, { seite: 'lage' });
  }

  // ---------- Wohnung ----------
  function mieten(a, tag) {
    var l = [], q = { seite: 'miete' }, pp = a.personen || [], g = function (k) { return geld(a[k]); }, w = a.wg || {}, e = w.enthalten || {}, voll = null;
    if (a.wohnen === 'miete' && a.pauschal === 'ja') voll = g('pauschalmiete');
    else if (a.wohnen === 'miete' && a.pauschal === 'nein' && g('grundmiete') !== null && g('nebenkosten') !== null && g('heizkosten') !== null) voll = r2(g('grundmiete') + g('nebenkosten') + g('heizkosten'));
    if (voll !== null) l.push(!A().wohnungGilt(a) ? unklar('alt', null, q) : a.pauschal === 'nein' && a.sonstigeKosten === 'ja' ? unklar('sonst', voll, q) : gut(voll, { miete: voll }, q));
    var ge = geld(w.gesamtmiete); q = { seite: 'wgMiete' };
    if (ge !== null) {
      var da = function (k) { return (e[k] || {}).da; };
      l.push(WG().wohnungAb(a) || WG().einzugOffen(a) || w.schonDa === 'nein' ? unklar('alt', null, q) : da('heizung') !== 'ja' ? unklar('heizung', ge, q) : ['strom', 'garage', 'service'].some(function (k) { return da(k) !== 'nein'; }) ? unklar('dabei', ge, q) : gut(ge, { miete: ge }, q));
    }
    var mit = Math.max(Number(a.personenWohnung) || 0, pp.filter(function (p) { return !woanders(p); }).length) > pp.filter(function (p) { return !woanders(p) && p.rolle !== 'andere'; }).length;
    return l.map(function (x) { return x.sicher && mit ? unklar('wg', x.wert, x.quelle) : x; });
  }
  function wohnung(a, tag, aus) {
    var ich = (a.personen || [])[0] || {}, z = A().plz(ich.plz);
    if (z && (ich.jn || {}).keinWohnsitz !== 'ja' && ich.imAusland !== 'ja' && bewusst(a, ['plz', 'anschrift', 'str', 'ort'], 'person', '', tag)) aus.plz = gut(z, { plz: z }, { seite: 'person' });
    var selbst = bewusst(a, ['wohnen'], 'wohnen', '', tag) && A().wohnungGilt(a);
    if (selbst && /^(miete|eigentum)$/.test(a.wohnen)) aus.wohnart = gut(a.wohnen, { wohnart: a.wohnen === 'eigentum' ? 'eigentum' : '' }, { seite: 'wohnen' });
    var l = a.wohnen === 'eigentum' ? [] : mieten(a, tag), s = l.filter(function (x) { return x.sicher; });
    if (s.length === 2 && Math.abs(s[0].wert - s[1].wert) >= 0.01) aus.miete = unklar('zwei', null, s[0].quelle); else if (l.length) aus.miete = s[0] || l[0];
    else if (selbst && a.wohnen === 'keine') aus.miete = unklar('keineMiete', 0, { seite: 'wohnen' });
    if (/^(zentral|dezentral)$/.test(a.warmwasser) && bewusst(a, ['warmwasser'], 'heizung', '', tag) && A().wohnungGilt(a)) aus.warmwasser = gut(a.warmwasser === 'dezentral', { warmwasser: a.warmwasser === 'dezentral' }, { seite: 'heizung' });
  }

  // ---------- Einkommen ----------
  // Art in der Akte → [Art im Check, Feld]. Lohn, Rente, Gewinn: Betrag vor Abzügen; Arbeitslosengeld, Elterngeld, Unterhalt: laut Bescheid, davon geht nichts ab
  var ART = { Lohn: ['lohn', 'Brutto'], Rente: ['rente', 'Brutto'], 'Selbständige Arbeit': ['selbst', 'Brutto'], Arbeitslosengeld: ['alg', 'Netto'], Elterngeld: ['eg', 'Netto'], Unterhalt: ['unt', 'Netto'], Krankengeld: ['kg', ''] };
  // Zählt im Check nicht als eigenes Einkommen der Person oder steht dort an anderer Stelle
  var ANDERSWO = /^(Unterhaltsvorschuss|Kindergeld|Wohngeld|Kinderzuschlag|Grundsicherungsgeld|Sozialhilfe|Weihnachts- oder Urlaubsgeld|Zinsen und Dividenden|Sachleistungen)$/;
  function zeilen(p) { return (Array.isArray(p.brutto) ? p.brutto : []).filter(function (x) { return x && (txt(x.art) || txt(x.betrag)); }); }
  function einkommen(a, i, nr, aus) {
    var p = (a.personen || [])[i]; if (!p) return; var l = zeilen(p), q = { seite: 'brutto', person: i }, f = 'einkommen' + nr, e = 'ek' + nr, s = {};
    if (!l.length) { if (p.bruttoKeine === true) { s[e + 'Art'] = 'ohne'; s[e + 'Brutto'] = ''; s[e + 'Netto'] = ''; aus[f] = gut({ art: 'ohne', betrag: 0 }, s, q); } return; }
    if (p.bruttoKeine === true) return; // widerspricht sich in der Akte: dort klären
    l = l.filter(function (x) { return !ANDERSWO.test(txt(x.art)) && x.turnus !== 'einmal'; }); if (!l.length) return;
    var x = l[0], art = ART[txt(x.art)], b = geld(WG().betragVon(x, true)), t = WG().turnusVon(x, true); if (l.some(function (y) { return !txt(y.art) || geld(WG().betragVon(y, true)) === null; })) return; // noch nicht fertig
    if (l.length > 1) { aus[f] = unklar('mehrere', null, q); return; } if (!art) { aus[f] = unklar('art', null, q); return; }
    if (t !== 'monat') { aus[f] = unklar('zeitraum', null, q); return; } if (!art[1]) { aus[f] = unklar('netto', { art: art[0], betrag: b }, q); return; }
    s[e + 'Art'] = art[0]; s[e + 'Brutto'] = ''; s[e + 'Netto'] = ''; s[e + art[1]] = b; aus[f] = gut({ art: art[0], betrag: b }, s, q);
  }
  // Unterhalt für die Kinder zusammen: nur, wenn für jedes Kind im Haushalt die Einnahmen da sind
  function unterhalt(a, aus) {
    var k = (a.personen || []).filter(function (p) { return p.rolle === 'kind' && !woanders(p); }), da = false, summe = 0, offen = false, zeit = false; if (!k.length) return;
    k.forEach(function (p) {
      var l = zeilen(p); if (!l.length && p.bruttoKeine !== true) offen = true; if (l.length || p.bruttoKeine === true) da = true;
      l.forEach(function (x) { if (txt(x.art) !== 'Unterhalt') return; var b = geld(x.betrag); if (b === null) offen = true; else if (x.turnus !== 'monat') zeit = true; else summe = r2(summe + b); });
    });
    if (da) aus.unterhalt = offen ? unklar('teil', null, { seite: 'brutto' }) : zeit ? unklar('zeitraum', null, { seite: 'brutto' }) : gut(summe, { unterhalt: summe }, { seite: 'brutto' });
  }

  function ableiten(a, tag) {
    var aus = {}; if (!a || !Array.isArray(a.personen) || !a.personen.length) return aus;
    haushalt(a, tag, aus); wohnung(a, tag, aus);
    if (aus.erwachsene) { einkommen(a, 0, 1, aus); var pa = -1; a.personen.forEach(function (p, i) { if (p.rolle === 'partner' && !woanders(p) && pa < 0) pa = i; }); if (pa > 0) einkommen(a, pa, 2, aus); unterhalt(a, aus); }
    return aus;
  }

  // ---------- Was steht im Check? Gleiche Form wie in ableiten; null = leer ----------
  function imCheck(s, feld, o) {
    var fertig = o.begonnen !== false, sagt = (o.beantwortet || []).indexOf(feld) >= 0, h, art, b, n;
    if (feld === 'erwachsene') return fertig ? (s.adults === 2 ? 2 : 1) : null;
    if (feld === 'kinder') { if (!fertig) return null; h = R().haushaltZahlen(s); return { kids: h.kids, kidsU6: h.kidsU6, kids14: h.kids14, young: h.young, kinder12: !!s.kinder12 || h.kids14 > 0 }; } // mit „Baby ist da“, wie der Check rechnet
    if (feld === 'andere') return s.hhAndere ? s.hhAndere : sagt ? '' : null;
    if (feld === 'gebJahr') return zahl(s.gebJahr); if (feld === 'plz') return txt(s.plz) || null; if (feld === 'miete') return zahl(s.miete); if (feld === 'unterhalt') return zahl(s.unterhalt);
    if (feld === 'wohnart') return s.wohnart === 'eigentum' ? 'eigentum' : fertig ? 'miete' : null;
    if (feld === 'warmwasser' || feld === 'schwanger') return s[feld] ? true : sagt ? false : null; // kein Haken heißt nur mit ausdrücklicher Antwort „nein“
    var e = 'ek' + feld.slice(-1); art = s[e + 'Art']; if (!art) return null; b = zahl(s[e + 'Brutto']); n = zahl(s[e + 'Netto']); if (art === 'ohne') return { art: art, betrag: 0 };
    return { art: art, betrag: /^(lohn|rente|selbst)$/.test(art) ? b : n, nur: /^(lohn|rente|selbst)$/.test(art) && b === null && n !== null ? 'netto' : '', zweit: !!s[e + 'bArt'] };
  }
  function gleich(feld, c, w) {
    if (feld === 'kinder') return ['kids', 'kidsU6', 'kids14', 'young', 'kinder12'].every(function (k) { return c[k] === w[k]; });
    if (/^einkommen/.test(feld)) return c.art === w.art && !c.zweit && (c.betrag === null ? false : Math.abs(c.betrag - w.betrag) < 1);
    if (feld === 'miete' || feld === 'unterhalt') return Math.abs(c - w) < 1; // der Check nimmt meist ganze Euro
    return c === w;
  }

  // ---------- Worte ----------
  var ARTNAME = { lohn: 'Lohn', rente: 'Rente', selbst: 'Selbständige Arbeit', alg: 'Arbeitslosengeld', eg: 'Elterngeld', unt: 'Unterhalt', kg: 'Krankengeld', ohne: 'kein Einkommen', wfbm: 'Werkstattlohn', asylblg: 'Asylbewerberleistungen' };
  function euro(x) { return x.toLocaleString('de-DE', { minimumFractionDigits: x % 1 ? 2 : 0, maximumFractionDigits: 2 }) + '\u00a0€'; }
  function wort(feld, w) {
    if (w == null) return 'nichts'; if (feld === 'miete' || feld === 'unterhalt') return euro(w);
    if (feld === 'erwachsene') return w === 2 ? '2 Erwachsene' : '1 Erwachsener'; if (feld === 'wohnart') return w === 'eigentum' ? 'eigene Wohnung oder eigenes Haus' : 'zur Miete';
    if (feld === 'andere') return { wg: 'Mitbewohner', verwandte: 'Verwandte' }[w] || 'niemand sonst'; if (feld === 'warmwasser') return w ? 'Boiler oder Durchlauferhitzer' : 'über die Heizung'; if (feld === 'schwanger') return w ? 'ja' : 'nein';
    if (feld === 'kinder') {
      var u = w.kids - w.kidsU6 - w.kids14, t = [[w.kidsU6, 'unter 6'], [u, '6 bis 13'], [w.kids14, '14 bis 17'], [w.young, 'ab 18']].filter(function (x) { return x[0] > 0; }).map(function (x) { return x[0] + ' ' + x[1]; }), g = w.kids + w.young; return !g ? 'keine Kinder' : g + (g === 1 ? ' Kind' : ' Kinder') + ' (' + t.join(', ') + ')';
    }
    if (/^einkommen/.test(feld)) return (ARTNAME[w.art] || w.art) + (w.art === 'ohne' ? '' : w.betrag !== null ? ' ' + euro(w.betrag) + (/^(lohn|rente)$/.test(w.art) ? ' brutto' : '') : w.nur ? ' ohne Bruttobetrag' : ' ohne Betrag') + (w.zweit ? ' und ein zweites Einkommen' : '');
    return String(w);
  }

  // ---------- Unterschiede ----------
  function kennung(c, w, g) { return JSON.stringify([c, w, g || '']); }
  function unterschiede(s, a, tag, o) {
    s = s || {}; o = o || {}; var ab = ableiten(a, tag), st = o.stand || {}, aus = [];
    Object.keys(TITEL).forEach(function (f) {
      var x = ab[f]; if (!x) return; if (f === 'einkommen2' && s.adults !== 2 && !(ab.erwachsene && ab.erwachsene.wert === 2)) return;
      var c = imCheck(s, f, o), da = c !== null, art = x.sicher ? (da ? 'widerspruch' : 'leer') : 'unklar', ek = /^einkommen/.test(f);
      if (da && x.wert !== null && gleich(f, c, x.wert)) return;
      if (f === 'unterhalt' && !da && x.sicher && x.wert === 0) return; // leer = kein Unterhalt, im Check derselbe Sinn
      if (f === 'kinder' && da && !x.sicher && !(a.personen || []).some(function (p) { return p.rolle === 'kind'; })) return;
      // Im Check steht nur das Netto (oder nur die Art), im Antrag das Brutto derselben Einnahme: ergänzen, das Netto bleibt
      var setzt = x.setzt; if (ek && x.sicher && da && c.art === x.wert.art && c.betrag === null && !c.zweit) { art = 'leer'; setzt = {}; Object.keys(x.setzt).forEach(function (k) { if (!leer(x.setzt[k])) setzt[k] = x.setzt[k]; }); }
      if (ek && x.sicher && da && c.zweit) { art = 'unklar'; setzt = null; }
      var g = x.sicher ? (art === 'unklar' ? 'mehrere' : '') : x.grund, zc = ((st.check || {})[f] || {}).zeit || null, za = ((st.akte || {})[f] || {}).zeit || null; if ((st.entschieden || {})[f] === kennung(c, x.wert, g)) return;
      aus.push({ feld: f, titel: TITEL[f], imCheck: c, inAkte: x.wert, sicher: art !== 'unklar', art: art, grund: g ? GRUND[g] : '', quelle: x.quelle, setzt: art === 'unklar' ? null : setzt, zeit: { check: zc, akte: za }, neuer: zc && za && zc !== za ? (zc > za ? 'check' : 'akte') : '',
        frage: art === 'widerspruch' ? TITEL[f] + ': Im Antrag steht ' + wort(f, x.wert) + ', im Check ' + wort(f, c) + '. Was stimmt?' : art === 'unklar' ? GRUND[g] + (da ? ' Im Check steht ' + wort(f, c) + '. Stimmt das?' : ' Bitte trag es im Check ein.') : '' });
    });
    return aus;
  }

  function anwenden(s, liste, antworten) {
    var n = JSON.parse(JSON.stringify(s || {})), w = antworten || {}, r = { check: n, gefuellt: [], geaendert: [], offen: [], plzNeu: false };
    (liste || []).forEach(function (x) {
      var ja = x.sicher && x.setzt && (x.art === 'leer' ? w[x.feld] !== 'check' : w[x.feld] === 'akte'); if (!ja) { if (w[x.feld] !== 'check') r.offen.push(x); return; }
      Object.keys(x.setzt).forEach(function (k) { n[k] = x.setzt[k]; }); (x.art === 'leer' ? r.gefuellt : r.geaendert).push(x.feld);
      if (x.feld === 'miete' && zahl(n.heizkosten) !== null) n.heizkosten = ''; // „davon Heizkosten“ gehörte zur alten Miete
      if (x.feld === 'kinder' && n.baby === 'da' && !n.kidsU6) n.baby = ''; // sonst zählte der Check das Baby wieder dazu
      if (x.feld === 'plz') r.plzNeu = true;
    });
    return r;
  }

  // ---------- Zeit und Entscheidungen ----------
  function merke(stand, s, a, tag, jetzt) {
    var alt = stand || {}, ab = ableiten(a, tag), neu = { check: {}, akte: {}, entschieden: Object.assign({}, alt.entschieden) };
    var setze = function (wo, f, w) { if (w == null) return; var v = (alt[wo] || {})[f], t = JSON.stringify(w); neu[wo][f] = v && v.w === t ? v : { w: t, zeit: jetzt }; };
    Object.keys(TITEL).forEach(function (f) { setze('check', f, s ? imCheck(s, f, {}) : null); if (ab[f]) setze('akte', f, ab[f].wert); }); return neu;
  }
  function entscheide(stand, x, wahl) {
    var n = JSON.parse(JSON.stringify(stand || {})); n.entschieden = n.entschieden || {}; if (wahl === 'check') n.entschieden[x.feld] = JSON.stringify([x.imCheck, x.inAkte, Object.keys(GRUND).filter(function (k) { return GRUND[k] === x.grund; })[0] || '']); else delete n.entschieden[x.feld]; return n;
  }
  return { ableiten: ableiten, unterschiede: unterschiede, anwenden: anwenden, merke: merke, entscheide: entscheide, TITEL: TITEL, GRUND: GRUND };
})();
if (typeof module !== 'undefined') module.exports = AkteCheck;
