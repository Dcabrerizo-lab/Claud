// Haushaltsakte → Check: Der Haushalt wird nur einmal erfasst (Auftrag 25.12.2026). Gegenrichtung zu Akte.ausCheck (Check → Akte).
// Reiner Rechenteil: kein DOM, kein Speicher, ändert weder Akte noch Check. Anzeige und Bestätigung bindet der Arbeitsplatz am PC an.
//
//   ableiten(akte, tag)                       → { feld: Ableitung }
//   unterschiede(check, akte, tag, o)         → [{ feld, titel, imCheck, inAkte, sicher, still, nurMit, art, grund, hinweis, frage, quelle, zeit: { check, akte }, neuer, setzt, kennung }]
//     still: Die Akte beantwortet wörtlich dieselbe Frage wie der Check (src/lang/de.json, src/lang/schritte/de.json; Test [akte-check-wortlaut]) → darf ohne Frage in ein leeres Feld
//     nurMit: gehört nur dazu, wenn auch dieses Feld übernommen wird (zweites Einkommen zur zweiten Person)
//     art: 'hinweis' (der Check fragt danach anders, die Akte enthält aber etwas dazu und im Check steht nichts; nie eintragen, nur sagen; text = frage) | 'leer' (im Check steht nichts) | 'widerspruch' | 'unklar' (die Akte meint vielleicht etwas anderes, grund sagt was; nie übernehmen ohne Eingabe im Check)
//     o (freiwillig): { stand (Merker aus merke), beantwortet: [Felder, die im Check ausdrücklich beantwortet sind], begonnen: false = im Check steht noch gar nichts }
//   anwenden(check, liste, antworten)         → { check (neue Kopie), gefuellt: [feld], geaendert: [feld], offen: [Eintrag], plzNeu }
//     still gefüllt wird nur art 'leer' mit still. Anderes Leeres und Widersprüche nur mit antworten[feld] === 'akte'; 'check' lässt den Check stehen. Ohne Antwort bleibt der Eintrag offen.
//     nachfragen: ['miete'] = Wohnart hat gewechselt oder ist Eigentum ohne Kosten: im Check eintragen; ['babMehr'] = du bist in Ausbildung oder Studium: Ausbildung im Betrieb? bei den Eltern?
//     plzNeu: Postleitzahl geändert → Ort und Mietenstufe neu bestimmen (macht die App), dann neu rechnen
//   merke(stand, check, akte, tag, jetzt)     → neuer Merker { check: { feld: { w, zeit } }, akte: {…}, entschieden }: nach jeder Antwort aufrufen; Zeit = wann sich der Wert zuletzt geändert hat
//   entscheide(stand, eintrag, wahl)          → Merker mit der Antwort. „Im Check stimmt es“ gilt genau für diese zwei Werte; ändert sich einer, fragt SoLo neu
//
// Regeln: (1) Nur dieselbe Tatsache. (2) Aus der Akte zählt nur, was die Person dort bestätigt oder selbst eingegeben hat, nie eine Vorbelegung. (3) Offen bleibt offen, nie geraten, nie still ein „nein“.
//  - Geburtsjahr: Der Check fragt nach der ältesten erwachsenen Person. Fehlt ein Geburtsdatum, wird nichts übernommen.
//  - Miete: Der Check meint die ganze Miete mit Nebenkosten und Heizung. Aus Einzelbeträgen nur, wenn alle drei da sind; Kaltmiete oder Miete ohne Heizung nie. Alte Wohnung oder Mitbewohner: nie sicher.
//  - Einkommen: Die Akte fragt den Betrag vor Abzügen (p.brutto) → nur in das Brutto-Feld. Ein altes Netto im Check passt dann nicht mehr und wird geleert. Nur monatliche Beträge; Einmaliges und Jahresbeträge nie.
//  - Kinder: nur wer hier lebt; ab 18 nur mit Schule, Ausbildung oder Studium (so fragt der Check); alle Zahlen zusammen oder gar nicht. Andere Personen in der Wohnung sind keine Erwachsenen im Sinn des Checks (hhAndere).
//  - Still nur Frisches (Regel der Anträge „Stimmt noch“, WohngeldAntrag.frisch: gleicher Kalendermonat): in diesem Monat bestätigt (a.wg.stand, a.wbs.stand) oder laut Merker in diesem Monat eingegeben. Älteres und Undatiertes wird gefragt.
//    Merker: Steht ein Wert dort noch nicht, wurde er seit dem letzten merke() eingegeben → frisch. Was beim ersten Merken schon da war, bekommt mit jetzt = '' kein Datum.
//  - Nicht vergleichbar (Heizkosten, Vermögen, Auto-Wert, Einkommen der Kinder …): art 'hinweis' (THEMEN). Welche Frage des Checks wie behandelt wird, steht vollständig in FELDER; ein neues Feld ohne Entscheidung macht test/test-akte-check.js rot.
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

  var TITEL = { erwachsene: 'Du und Partnerin oder Partner', kinder: 'Kinder im Haushalt', andere: 'Weitere Erwachsene in der Wohnung', gebJahr: 'Geburtsjahr der ältesten erwachsenen Person', plz: 'Postleitzahl', wohnart: 'Wohnung', miete: 'Miete mit Nebenkosten und Heizung', warmwasser: 'Warmes Wasser',
    einkommen1: 'Dein Einkommen', einkommen2: 'Einkommen der zweiten Person', unterhalt: 'Unterhalt für die Kinder', schwanger: 'Schwangerschaft', ausbildung: 'Schule, Ausbildung oder Studium' };
  var GRUND = { heizung: 'Im Antrag steht die Miete, aber nicht sicher mit Heizung.', dabei: 'In dieser Miete steckt noch etwas anderes, zum Beispiel Strom oder eine Garage.', alt: 'Die Miete im Antrag gilt vielleicht für eine andere Wohnung.', wg: 'In der Wohnung leben noch andere Personen. Im Check zählt nur euer Anteil an der Miete.', sonst: 'Zur Miete kommen noch andere Kosten für die Wohnung.',
    zwei: 'In den Anträgen stehen verschiedene Mieten.', mehrere: 'Im Antrag stehen mehrere Einnahmen.', zeitraum: 'Der Betrag im Antrag gilt nicht für einen Monat.', art: 'Diese Einnahme gibt es im Check so nicht.', netto: 'Im Antrag steht der Betrag vor Abzügen, im Check zählt der ausgezahlte Betrag.',
    dritte: 'Ein Teil der Wohnkosten geht direkt an andere, zum Beispiel für Müll oder Wasser.', fuerWen: 'Es ist nicht klar, ob dieser Unterhalt für dich selbst oder für die Kinder ist.', keins: 'Im Antrag steht dieses Einkommen nicht.', niemand: 'Im Antrag steht niemand sonst in der Wohnung.', minder: 'In der Wohnung lebt vielleicht noch ein Kind, das nicht als dein Kind eingetragen ist.', aelter: 'Eine andere erwachsene Person in der Wohnung ist vielleicht älter.',
    alter: 'Bei einem Kind fehlt das Geburtsdatum.', ab18: 'Ein Kind ab 18 zählt im Check nur in Schule, Ausbildung oder Studium.', ab25: 'Ein Kind ist 25 oder älter.', wechsel: 'Ein Kind lebt nur einen Teil der Zeit hier.', verwandt: 'Es fehlt noch, ob ihr verwandt seid.', teil: 'Bei einem Kind fehlen die Einnahmen noch.', keineMiete: 'Im Antrag stehen keine Kosten für das Wohnen.',
    mitbewohner: 'Im Antrag steht, dass in der Wohnung noch jemand lebt. Wer das ist, steht dort nicht.', gemischt: 'In der Wohnung leben Verwandte und andere Personen. Der Check kennt nur eine Antwort.', betragNull: 'Im Antrag steht bei dieser Einnahme 0 Euro.',
    kindLernt: 'Ein Kind geht zur Schule, studiert oder macht eine Ausbildung. Im Check ist wichtig, ob es eine Ausbildung im Betrieb ist.', partnerLernt: 'Im Antrag ist deine Partnerin oder dein Partner in Schule, Ausbildung oder Studium. Der Check fragt nur nach dir und den Kindern.', mehrereLernen: 'Im Antrag sind mehrere Personen in Schule, Ausbildung oder Studium. Der Check kennt nur eine Antwort.', niemandLernt: 'Im Antrag ist niemand in Schule, Ausbildung oder Studium.' };

  // ---------- Hat die Person das in der Akte selbst beantwortet? ----------
  // gefragt[Antrag] = [{ id, seite, person (Kennung) … }] aus dem Fragen-Bildschirm; gesehen[seite] = mit „Weiter“ bestätigt (src/akte.js)
  function bewusst(a, ids, seite, person, tag) {
    var g = a.gefragt || {}; if (Object.keys(g).some(function (k) { return (g[k] || []).some(function (x) { return x && ids.indexOf(x.id) >= 0 && (leer(x.person) || !person || x.person === person); }); })) return true;
    return !!seite && A().bestaetigt(a, seite, tag);
  }
  // Lebt nicht hier: egal in welchem Antrag das steht (Kindergeld, Kinderzuschlag, Jobcenter)
  function woanders(p) { return p.rolle === 'kindAussen' || p.lebtWoanders === true || (p.rolle === 'kind' && ((p.kg || {}).beiMir === 'nein' || p.kindergeld === 'aussen' || (p.kiz || {}).status === 'nein')); }
  function teilzeit(p) { var k = p.kiz || {}; return (p.jn || {}).wechselmodell === 'ja' || k.status === 'zeitweise' || k.status === 'anders' || k.staendig === 'nein'; }
  // In der Wohnung lebt jemand, der in der Akte nicht als Person steht (Wohngeld „nicht im Haushalt“, Vorfrage der Anträge, Zahl der Bewohner)
  function nochJemand(a) { var da = (a.personen || []).filter(function (p) { return !woanders(p); }); return (Number(a.personenWohnung) || 0) > da.filter(function (p) { return p.rolle !== 'kind' || !teilzeit(p); }).length || ((a.andereDa === true || (a.wg || {}).nichtHaushalt === 'ja') && !da.some(function (p) { return p.rolle === 'andere'; })); }
  // Fingerabdruck der Rohangaben: Jede Änderung (Betrag, Zeitraum, Geburtsdatum, Anschrift) macht eine frühere Entscheidung ungültig, auch wenn der abgeleitete Wert gleich oder leer bleibt
  function abdruck(o) { var t = JSON.stringify(o), a = 5381, b = 52711; for (var i = 0; i < t.length; i++) { a = (a * 33 ^ t.charCodeAt(i)) >>> 0; b = (b * 31 + t.charCodeAt(i)) >>> 0; } return a.toString(36) + b.toString(36); }
  function roh(a, f) {
    var pp = a.personen || [], leute = pp.map(function (p) { return [p.id, p.rolle, p.geb, p.lebtWoanders, p.kg && p.kg.beiMir, p.kindergeld, p.kiz && [p.kiz.status, p.kiz.staendig], p.wgVerwandt, (p.jn || {}).wechselmodell, (p.jn || {}).schueler, p.erwerb]; }), ich = pp[0] || {}, ort = [ich.str, ich.nr, ich.plz, ich.ort, (ich.jn || {}).keinWohnsitz, ich.imAusland];
    if (/^einkommen/.test(f)) return pp.filter(function (p) { return f === 'einkommen1' ? p === ich : p.rolle === 'partner'; }).map(function (p) { return [p.brutto, p.bruttoKeine]; }).concat([leute.length]); if (f === 'unterhalt') return pp.map(function (p) { return p.rolle === 'kind' ? [p.id, p.brutto, p.bruttoKeine] : 0; });
    if (f === 'schwanger') return pp.map(function (p) { return [p.id, (p.jn || {}).schwanger]; }); if (f === 'plz') return ort; if (f === 'wohnart' || f === 'warmwasser') return [a[f === 'wohnart' ? 'wohnen' : f], ort];
    if (f === 'miete') return [ort, leute.length, a.wohnen, a.pauschal, a.pauschalmiete, a.grundmiete, a.nebenkosten, a.heizkosten, a.sonstigeKosten, a.sonstigerBetrag, a.personenWohnung, a.wg && [a.wg.gesamtmiete, a.wg.enthalten, a.wg.schonDa, a.wg.wohnung]];
    if (f === 'ausbildung') return pp.map(function (p) { return [p.id, p.rolle, p.geb, woanders(p), (p.jn || {}).schueler, p.erwerb === 'az', zeilen(p).map(function (x) { return x.art; }), p.bruttoKeine]; });
    // Wer hier lebt: nur Rolle, Geburtsdatum, lebt hier. Arbeit oder Schule ändern daran nichts, sonst fragte SoLo dasselbe noch einmal
    var kern = pp.map(function (p) { return [p.id, p.rolle, p.geb, woanders(p)]; }); if (f === 'erwachsene') return kern.map(function (x) { return [x[0], x[1], x[3]]; }); if (f === 'gebJahr') return kern;
    if (f === 'andere') return [kern, pp.map(function (p) { return p.wgVerwandt; }), nochJemand(a)];
    return pp.map(function (p) { return p.rolle === 'kind' || p.rolle === 'kindAussen' ? [p.id, p.rolle, p.geb, woanders(p), teilzeit(p), (p.jn || {}).schueler, p.erwerb === 'az'] : [p.id, p.rolle, p.rolle === 'andere' ? p.geb : 0]; });
  }
  function gut(wert, setzt, quelle, still) { return { wert: wert, setzt: setzt, sicher: true, still: still !== false, quelle: quelle }; }
  function unklar(grund, wert, quelle) { return { wert: wert === undefined ? null : wert, setzt: null, sicher: false, grund: grund, quelle: quelle }; }

  // ---------- Haushalt ----------
  function haushalt(a, tag, aus) {
    var pp = a.personen || []; if (!pp.length || !A().bestaetigt(a, 'haushalt', tag)) return;
    var hier = pp.filter(function (p) { return !woanders(p); }), n = hier.some(function (p) { return p.rolle === 'partner'; }) ? 2 : 1, q = { seite: 'haushalt' };
    aus.erwachsene = gut(n, { adults: n }, q);
    var andere = hier.filter(function (p) { return p.rolle === 'andere'; }), alt2 = andere.map(function (p) { return A().alter(p.geb, tag); }), kinder = hier.filter(function (p) { return p.rolle === 'kind'; }), al = kinder.map(function (p) { return A().alter(p.geb, tag); }), ab18 = kinder.filter(function (p, i) { return al[i] !== null && al[i] >= 18; });
    var lernt = function (p) { return (p.jn || {}).schueler === 'ja' && (p._auto || {}).schueler !== 'ja' ? true : p.erwerb === 'az'; };
    var z = function (von, bis) { return al.filter(function (x) { return x !== null && x >= von && x < bis; }).length; };
    if (al.indexOf(null) >= 0) aus.kinder = unklar('alter', null, q);
    else if (z(25, 200)) aus.kinder = unklar('ab25', null, q);
    else if (!ab18.every(lernt)) aus.kinder = unklar('ab18', null, q);
    else if (kinder.some(teilzeit)) aus.kinder = unklar('wechsel', null, q);
    else if (alt2.some(function (x) { return x === null || x < 18; })) aus.kinder = unklar('minder', null, q); // „Wie viele Kinder unter 18 leben bei dir?“ könnte das Enkelkind meinen
    else { var w = { kids: z(0, 18), kidsU6: z(0, 6), kids14: z(14, 18), young: z(18, 25), kinder12: z(12, 18) > 0 }; aus.kinder = gut(w, Object.assign({ kidsAlter: true }, w), q); }
    // Der Check fragt nur nach weiteren Erwachsenen; Minderjährige zählen dort nicht
    var gross = andere.filter(function (p, i) { return alt2[i] === null || alt2[i] >= 18; }), fremd = gross.map(function (p) { return p.wgVerwandt || ''; });
    if (gross.length) aus.andere = alt2.indexOf(null) >= 0 || (aus.kinder.grund && /^(ab18|ab25|alter)$/.test(aus.kinder.grund)) ? unklar('verwandt', null, q) : // auch ein erwachsenes Kind ist hier „Verwandte“
      fremd.length > 1 && fremd.indexOf('') >= 0 ? unklar('verwandt', null, q) : fremd.indexOf('nein') >= 0 && fremd.some(function (x) { return x && x !== 'nein'; }) || (nochJemand(a) || (a.wg || {}).nichtHaushalt === 'ja') && fremd.some(function (x) { return x !== 'nein'; }) ? unklar('gemischt', null, q) :
      fremd.some(function (x) { return /^(eltern|partnereltern|grosseltern|enkel|geschwister|nah)$/.test(x); }) ? gut('verwandte', { hhAndere: 'verwandte' }, q) : fremd.every(function (x) { return x === 'nein'; }) ? nochJemand(a) && (a.wg || {}).nichtHaushalt !== 'ja' ? unklar('mitbewohner', null, q) : gut('wg', { hhAndere: 'wg' }, q) : unklar('verwandt', null, q);
    if (!gross.length && nochJemand(a)) aus.andere = unklar('mitbewohner', null, q); else if (!gross.length) aus.andere = { niemand: true, wert: '', setzt: null, sicher: false, grund: 'niemand', quelle: q };
    // Älteste erwachsene Person: nur, wenn von dir und Partnerin oder Partner das Geburtsdatum da ist
    var er = hier.filter(function (p) { return p.rolle === 'ich' || p.rolle === 'partner'; }), jahre = er.map(function (p) { var g = A().datum(p.geb); return g ? Number(g.slice(6)) : null; }), j = jahre.indexOf(null) >= 0 ? null : Math.min.apply(null, jahre);
    if (j !== null) aus.gebJahr = (nochJemand(a) && ((a.wg || {}).nichtHaushalt !== 'ja' || a.andereDa === true)) || gross.some(function (p) { var g = A().datum(p.geb); return !g || Number(g.slice(6)) < j; }) ? unklar('aelter', null, q) : gut(j, { gebJahr: j }, q);
    // „Ist jemand im Haushalt schwanger (ab der 13. Woche)?“ Die Akte fragt ohne die Woche, darum nie still. „Nein“ nur, wenn alle ab 12 Jahren „nein“ gesagt haben
    var sw = hier.filter(function (p) { var x = A().alter(p.geb, tag); return x === null || x >= 12; }).map(function (p) { return bewusst(a, ['schwanger'], 'lage', p.id, tag) ? (p.jn || {}).schwanger : ''; });
    if (sw.indexOf('ja') >= 0) aus.schwanger = gut(true, { schwanger: true }, { seite: 'lage' }, false); else if (sw.every(function (x) { return x === 'nein'; })) aus.schwanger = gut(false, { schwanger: false }, { seite: 'lage' });
  }

  // „Ist jemand im Haushalt in Ausbildung oder Studium?“ (Schule ab Klasse 10). Die Akte fragt Schule, Studium und Ausbildung in einem: nie still. Lehre im Betrieb wird bezahlt: ohne Lohn also Schule oder Studium
  function ausbildung(a, tag, aus) {
    var hier = (a.personen || []).filter(function (p) { return !woanders(p) && p.rolle !== 'andere'; }), q = { seite: 'lage' }, jung = false;
    var lernt = hier.filter(function (p) { var x = A().alter(p.geb, tag); if (p.rolle === 'kind' && x !== null && x < 15) return false; var j = ((p.jn || {}).schueler === 'ja' && (p._auto || {}).schueler !== 'ja') || p.erwerb === 'az'; if (j && p.rolle === 'kind' && (x === null || x < 18)) jung = true; return j; });
    var k = lernt.filter(function (p) { return p.rolle === 'kind'; }), art = k.map(function (p) { var l = zeilen(p).map(function (x) { return txt(x.art); }); return l.indexOf('Ausbildungsvergütung') >= 0 ? 'kindBetrieb' : p.bruttoKeine === true || (l.length && l.indexOf('Lohn') < 0 && l.indexOf('') < 0) ? 'kind' : ''; });
    if (!lernt.length) { if (hier.every(function (p) { var x = A().alter(p.geb, tag); return (x !== null && x < 15 && p.rolle === 'kind') || (p.jn || {}).schueler === 'nein' || /^(an|be|se|re|al)$/.test(p.erwerb || ''); })) aus.ausbildung = { niemand: true, wert: '', setzt: null, sicher: false, grund: 'niemandLernt', quelle: q }; return; }
    if (lernt.length > k.length + (lernt[0] === a.personen[0] ? 1 : 0)) aus.ausbildung = unklar(lernt.length > 1 ? 'mehrereLernen' : 'partnerLernt', null, q);
    else if (lernt[0] === a.personen[0]) aus.ausbildung = k.length ? unklar('mehrereLernen', null, q) : gut('ich', { ausbildung: 'ich' }, q, false);
    else aus.ausbildung = art.indexOf('') >= 0 || art.some(function (x) { return x !== art[0]; }) ? unklar(k.length > 1 && art.indexOf('') < 0 ? 'mehrereLernen' : 'kindLernt', null, q) : gut(art[0], { ausbildung: art[0] }, q, false);
    if (jung) aus.ausbildung.hinweis = 'Schule zählt im Check erst ab Klasse 10.';
  }

  // ---------- Wohnung ----------
  function mieten(a, tag, kinder) {
    var l = [], q = { seite: 'miete' }, pp = a.personen || [], g = function (k) { return geld(a[k]); }, w = a.wg || {}, e = w.enthalten || {}, voll = null;
    if (a.wohnen === 'miete' && a.pauschal === 'ja') voll = g('pauschalmiete');
    else if (a.wohnen === 'miete' && a.pauschal === 'nein' && g('grundmiete') !== null && g('nebenkosten') !== null && g('heizkosten') !== null) voll = r2(g('grundmiete') + g('nebenkosten') + g('heizkosten'));
    if (voll !== null) l.push(!A().wohnungGilt(a) ? unklar('alt', null, q) : a.sonstigeKosten === 'ja' ? unklar('sonst', voll, q) : gut(voll, { miete: voll }, q, a.pauschal === 'nein')); // ein Betrag „mit allen Kosten“ kann auch Strom meinen: fragen
    var ge = geld(w.gesamtmiete); q = { seite: 'wgMiete' };
    if (ge !== null) {
      var da = function (k) { return (e[k] || {}).da; };
      l.push(WG().wohnungAb(a) || WG().einzugOffen(a) || w.schonDa === 'nein' ? unklar('alt', null, q) : da('heizung') !== 'ja' ? unklar('heizung', ge, q) : ['strom', 'garage', 'service'].some(function (k) { return da(k) !== 'nein'; }) ? unklar('dabei', ge, q) : da('anDritte') !== 'nein' ? unklar('dritte', ge, q) : gut(ge, { miete: ge }, q));
    }
    var mit = nochJemand(a) || Math.max(Number(a.personenWohnung) || 0, pp.filter(function (p) { return !woanders(p); }).length) > pp.filter(function (p) { return !woanders(p) && p.rolle !== 'andere'; }).length || (!!kinder && /^(ab18|ab25|alter)$/.test(kinder.grund || '')); // auch ein erwachsenes Kind zahlt vielleicht einen Teil
    return l.map(function (x) { return x.sicher && mit ? unklar('wg', x.wert, x.quelle) : x; });
  }
  function wohnung(a, tag, aus) {
    var ich = (a.personen || [])[0] || {}, z = A().plz(ich.plz);
    if (z && (ich.jn || {}).keinWohnsitz !== 'ja' && ich.imAusland !== 'ja' && bewusst(a, ['plz', 'anschrift', 'str', 'ort'], 'person', '', tag)) aus.plz = gut(z, { plz: z }, { seite: 'person' });
    var selbst = bewusst(a, ['wohnen'], 'wohnen', '', tag) && A().wohnungGilt(a);
    if (selbst && /^(miete|eigentum)$/.test(a.wohnen)) aus.wohnart = gut(a.wohnen, { wohnart: a.wohnen === 'eigentum' ? 'eigentum' : '' }, { seite: 'wohnen' });
    var l = a.wohnen === 'eigentum' ? [] : mieten(a, tag, aus.kinder), s = l.filter(function (x) { return x.sicher; });
    if (s.length === 2 && Math.abs(s[0].wert - s[1].wert) >= 0.01) aus.miete = unklar('zwei', null, s[0].quelle); else if (l.length) aus.miete = s[0] || l[0];
    else if (selbst && a.wohnen === 'keine') aus.miete = unklar('keineMiete', 0, { seite: 'wohnen' });
    if (/^(zentral|dezentral)$/.test(a.warmwasser) && bewusst(a, ['warmwasser'], 'heizung', '', tag) && A().wohnungGilt(a)) aus.warmwasser = gut(a.warmwasser === 'dezentral', { warmwasser: a.warmwasser === 'dezentral' }, { seite: 'heizung' });
  }

  // ---------- Einkommen ----------
  // Art in der Akte → [Art im Check, Feld]. Lohn, Rente, Gewinn: Betrag vor Abzügen; Arbeitslosengeld, Elterngeld, Unterhalt: laut Bescheid, davon geht nichts ab
  var ART = { Lohn: ['lohn', 'Brutto'], Rente: ['rente', 'Brutto'], 'Selbständige Arbeit': ['selbst', 'Brutto'], Arbeitslosengeld: ['alg', 'Netto'], Elterngeld: ['eg', 'Netto'], Unterhalt: ['unt', 'Netto'], Krankengeld: ['kg', ''] };
  // Zählt im Check nicht als eigenes Einkommen der Person oder steht dort an anderer Stelle
  var NEBENBEI = /^(Zinsen und Dividenden|Sachleistungen)$/, ANDERSWO = /^(Unterhaltsvorschuss|Kindergeld|Wohngeld|Kinderzuschlag|Grundsicherungsgeld|Sozialhilfe|Weihnachts- oder Urlaubsgeld|Zinsen und Dividenden|Sachleistungen)$/;
  function zeilen(p) { return (Array.isArray(p.brutto) ? p.brutto : []).filter(function (x) { return x && (txt(x.art) || txt(x.betrag)); }); }
  function einkommen(a, i, nr, aus) {
    var p = (a.personen || [])[i]; if (!p) return; var l = zeilen(p), q = { seite: 'brutto', person: i }, f = 'einkommen' + nr, e = 'ek' + nr, s = {};
    if (!l.length) { if (p.bruttoKeine === true) { s[e + 'Art'] = 'ohne'; s[e + 'Brutto'] = ''; s[e + 'Netto'] = ''; aus[f] = gut({ art: 'ohne', betrag: 0 }, s, q); } return; }
    if (p.bruttoKeine === true) return; // widerspricht sich in der Akte: dort klären
    var extra = l.some(function (x) { return /^Weihnachts/.test(txt(x.art)); }), neben = l.filter(function (x) { return NEBENBEI.test(txt(x.art)); }).map(function (x) { return txt(x.art); }), voll = l; l = l.filter(function (x) { return !ANDERSWO.test(txt(x.art)) && x.turnus !== 'einmal'; });
    if (!l.length) { if (voll.every(function (x) { return txt(x.art) && geld(x.betrag) !== null; })) aus[f] = { niemand: true, wert: null, setzt: null, sicher: false, grund: 'keins', quelle: q }; return; } // nur Geld, das im Check woanders steht: meldet sich, wenn dort Lohn steht
    var x = l[0], art = ART[txt(x.art)], b = geld(WG().betragVon(x, true)), t = WG().turnusVon(x, true); if (l.some(function (y) { return !txt(y.art) || geld(WG().betragVon(y, true)) === null; })) return; // noch nicht fertig
    if (l.length > 1) { aus[f] = unklar('mehrere', null, q); return; } if (!art) { aus[f] = unklar('art', null, q); return; }
    if (t !== 'monat') { aus[f] = unklar('zeitraum', null, q); return; } if (!art[1]) { aus[f] = unklar('netto', { art: art[0], betrag: b }, q); return; }
    s[e + 'Art'] = art[0]; s[e + 'Brutto'] = ''; s[e + 'Netto'] = ''; s[e + art[1]] = b; 
    if (b <= 0) { aus[f] = unklar('betragNull', { art: art[0], betrag: 0 }, q); return; } if (art[0] === 'unt' && a.personen.some(function (y) { return y.rolle === 'kind'; })) { aus[f] = unklar('fuerWen', { art: 'unt', betrag: b }, q); return; }
    // Lohn, Rente, Gewinn: dieselbe Frage (Betrag vor Abzügen). Sonst fragt der Check, was auf dem Konto ankommt: nur nach Bestätigung
    aus[f] = gut({ art: art[0], betrag: b }, s, q, art[1] === 'Brutto' && !neben.length); if (neben.length) aus[f].hinweis = 'Im Antrag stehen auch: ' + neben.filter(function (n, k) { return neben.indexOf(n) === k; }).join(', ') + '. Danach fragt der Check nicht. Beim Amt kann das zählen.'; if (extra) aus[f].hinweis = (aus[f].hinweis ? aus[f].hinweis + ' ' : '') + 'Weihnachts- und Urlaubsgeld steht im Antrag extra. Es zählt hier nicht als Lohn im Monat.';
  }
  // Unterhalt für die Kinder zusammen: nur, wenn für jedes Kind im Haushalt die Einnahmen da sind
  function unterhalt(a, aus) {
    var k = (a.personen || []).filter(function (p) { return p.rolle === 'kind' && !woanders(p); }), da = false, summe = 0, offen = false, zeit = false; if (!k.length) return;
    k.forEach(function (p) {
      var l = zeilen(p); if (!l.length && p.bruttoKeine !== true) offen = true; if (l.length || p.bruttoKeine === true) da = true;
      l.forEach(function (x) { if (txt(x.art) !== 'Unterhalt') return; var b = geld(x.betrag); if (b === null) offen = true; else if (x.turnus !== 'monat') zeit = true; else summe = r2(summe + b); });
    });
    if (da) aus.unterhalt = offen ? unklar('teil', null, { seite: 'brutto' }) : zeit ? unklar('zeitraum', null, { seite: 'brutto' }) : gut(summe, { unterhalt: summe }, { seite: 'brutto' }, false); // der Check fragt, was der andere Elternteil regelmäßig zahlt
  }

  function ableiten(a, tag) {
    var aus = {}; if (!a || !Array.isArray(a.personen) || !a.personen.length) return aus;
    haushalt(a, tag, aus); if (aus.erwachsene) ausbildung(a, tag, aus); wohnung(a, tag, aus);
    if (aus.erwachsene) { einkommen(a, 0, 1, aus); var pa = -1; a.personen.forEach(function (p, i) { if (p.rolle === 'partner' && !woanders(p) && pa < 0) pa = i; }); if (pa > 0) einkommen(a, pa, 2, aus); unterhalt(a, aus); }
    Object.keys(aus).forEach(function (f) { aus[f].abdruck = abdruck(roh(a, f)); }); return aus;
  }

  // ---------- Was steht im Check? Gleiche Form wie in ableiten; null = leer ----------
  function imCheck(s, feld, o) {
    var fertig = o.begonnen !== false, sagt = (o.beantwortet || []).indexOf(feld) >= 0, h, art, b, n;
    if (feld === 'erwachsene') return fertig ? (s.adults === 2 ? 2 : 1) : null;
    if (feld === 'kinder') { if (!fertig) return null; h = R().haushaltZahlen(s); return { kids: h.kids, kidsU6: h.kidsU6, kids14: h.kids14, young: h.young, kinder12: !!s.kinder12 || h.kids14 > 0, alterOffen: h.kids > 0 && !s.kidsAlter && !h.kidsU6 && !h.kids14 }; } // mit „Baby ist da“, wie der Check rechnet
    if (feld === 'andere') return s.hhAndere ? s.hhAndere : sagt ? '' : null;
    if (feld === 'gebJahr') return zahl(s.gebJahr); if (feld === 'plz') return txt(s.plz) || null; if (feld === 'miete') return zahl(s.miete); if (feld === 'unterhalt') return zahl(s.unterhalt);
    if (feld === 'wohnart') return s.wohnart === 'eigentum' ? 'eigentum' : fertig && (sagt || zahl(s.miete) !== null) ? 'miete' : null; // „Zur Miete“ ist voreingestellt
    if (feld === 'warmwasser' || feld === 'schwanger') return s[feld] ? true : sagt ? false : null; // kein Haken heißt nur mit ausdrücklicher Antwort „nein“
    if (feld === 'ausbildung') return s.ausbildung ? s.ausbildung : sagt ? '' : null;
    var e = 'ek' + feld.slice(-1); art = s[e + 'Art']; if (!art) return null; b = zahl(s[e + 'Brutto']); n = zahl(s[e + 'Netto']); if (art === 'ohne') return { art: art, betrag: 0 };
    return { art: art, betrag: /^(lohn|rente|selbst)$/.test(art) ? b : n, netto: n, nur: /^(lohn|rente|selbst)$/.test(art) && b === null && n !== null ? 'netto' : '', zweit: !!s[e + 'bArt'] };
  }
  function gleich(feld, c, w) {
    if (feld === 'kinder') return ['kids', 'kidsU6', 'kids14', 'young', 'kinder12'].every(function (k) { return c[k] === w[k]; });
    if (/^einkommen/.test(feld)) return c.art === w.art && !c.zweit && (c.betrag === null ? false : Math.abs(c.betrag - w.betrag) < 1);
    if (feld === 'miete' || feld === 'unterhalt') return Math.abs(c - w) < 1; // der Check nimmt meist ganze Euro
    return c === w;
  }

  // Passt das Netto im Check zu diesem Brutto? Lohn: alle Steuerklassen, mit und ohne Kirchensteuer, 10 % Spielraum; Rente: nach Beiträgen, auch mit Steuer; Gewinn: grob
  function nettoPasst(s, art, b, n) {
    var h = R().haushaltZahlen(s), jahr = R().derive(s).heute, l = [];
    if (art === 'lohn') [1, 2, 3, 4, 5, 6].forEach(function (k) { [0, 0.09].forEach(function (ki) { l.push(R().nettoLohn(b, { stkl: k, kinder: h.kids + h.young, kirche: ki, heute: jahr }).netto); }); });
    else if (art === 'rente') { var r = R().nettoRente(b, { kinder: h.kids + h.young, heute: jahr }); l = [r * 0.8, r]; } else l = [b * 0.5, b];
    return n >= Math.min.apply(null, l) * 0.9 && n <= Math.min(b, Math.max.apply(null, l) * 1.1) + 1;
  }

  // ---------- Worte ----------
  var ARTNAME = { lohn: 'Lohn', rente: 'Rente', selbst: 'Selbständige Arbeit', alg: 'Arbeitslosengeld', eg: 'Elterngeld', unt: 'Unterhalt', kg: 'Krankengeld', ohne: 'kein Einkommen', wfbm: 'Werkstattlohn', asylblg: 'Asylbewerberleistungen' };
  function euro(x) { return x.toLocaleString('de-DE', { minimumFractionDigits: x % 1 ? 2 : 0, maximumFractionDigits: 2 }) + '\u00a0€'; }
  function wort(feld, w) {
    if (w == null) return 'nichts'; if (feld === 'miete' || feld === 'unterhalt') return euro(w);
    if (feld === 'erwachsene') return w === 2 ? 'zwei Personen' : 'eine Person'; if (feld === 'wohnart') return w === 'eigentum' ? 'eigene Wohnung oder eigenes Haus' : 'zur Miete';
    if (feld === 'andere') return { wg: 'Mitbewohner', verwandte: 'Verwandte' }[w] || 'niemand sonst'; if (feld === 'warmwasser') return w ? 'Boiler oder Durchlauferhitzer' : 'über die Heizung'; if (feld === 'schwanger') return w ? 'ja' : 'nein';
    if (feld === 'ausbildung') return { ich: 'du selbst', kind: 'ein Kind in Schule oder Studium', kindBetrieb: 'ein Kind in Ausbildung im Betrieb' }[w] || 'niemand';
    if (feld === 'kinder') {
      var u = w.kids - w.kidsU6 - w.kids14, t = [[w.kidsU6, 'unter 6'], [u, '6 bis 13'], [w.kids14, '14 bis 17'], [w.young, 'ab 18']].filter(function (x) { return x[0] > 0; }).map(function (x) { return x[0] + ' ' + x[1]; }), g = w.kids + w.young; return !g ? 'keine Kinder' : g + (g === 1 ? ' Kind' : ' Kinder') + ' (' + (w.alterOffen ? 'Alter nicht angegeben' : t.join(', ')) + ')';
    }
    if (/^einkommen/.test(feld)) return (ARTNAME[w.art] || w.art) + (w.art === 'ohne' ? '' : w.betrag !== null ? ' ' + euro(w.betrag) + (/^(lohn|rente)$/.test(w.art) ? ' brutto' : '') : w.nur ? ' mit ' + euro(w.netto) + ' netto' : ' ohne Betrag') + (w.zweit ? ' und ein zweites Einkommen' : '');
    return String(w);
  }

  // ---------- Unterschiede ----------
  function kennung(c, x) { return JSON.stringify([c, x.wert, x.grund || '', x.abdruck]); }
  function unterschiede(s, a, tag, o) {
    s = s || {}; o = o || {}; var ab = ableiten(a, tag), st = o.stand || {}, aus = [], zahlP = ab.erwachsene ? ab.erwachsene.wert : 0, offenP = !!zahlP && imCheck(s, 'erwachsene', o) !== null && imCheck(s, 'erwachsene', o) !== zahlP, nurCheck = offenP && (st.entschieden || {}).erwachsene === kennung(imCheck(s, 'erwachsene', o), ab.erwachsene);
    Object.keys(TITEL).forEach(function (f) {
      var x = ab[f]; if (!x) return; if (f === 'einkommen2' && s.adults !== 2 && (!(ab.erwachsene && ab.erwachsene.wert === 2) || (st.entschieden || {}).erwachsene === kennung(imCheck(s, 'erwachsene', o), ab.erwachsene))) return; // bleibt es im Check bei einer Person, gibt es kein zweites Einkommen
      if (f === 'gebJahr' && nurCheck) return; // älteste Person: nur vergleichbar, wenn dieselben Erwachsenen gemeint sind
      var c = imCheck(s, f, o), da = c !== null, art = x.sicher ? (da ? 'widerspruch' : 'leer') : 'unklar', ek = /^einkommen/.test(f);
      // In der Akte steht niemand sonst bzw. kein eigenes Einkommen: nur melden, wenn der Check etwas anderes sagt. Mehr Bewohner als erfasste Personen: dann ist schon klar, dass noch jemand da wohnt
      if (x.niemand && (!da || (f === 'andere' || f === 'ausbildung' ? !c : c.art === 'ohne'))) return;
      if (f === 'andere' && x.grund === 'mitbewohner' && c) return; // der Check weiß schon, dass noch jemand da wohnt
      if (da && x.wert !== null && gleich(f, c, x.wert) && !(f === 'kinder' && c.alterOffen)) return;
      if (f === 'unterhalt' && !da && x.sicher && x.wert === 0) return; // leer = kein Unterhalt, im Check derselbe Sinn
      // Im Check steht nur das Netto (oder nur die Art), im Antrag das Brutto derselben Einnahme: ergänzen, das Netto bleibt
      var setzt = x.setzt; if (ek && x.sicher && da && c.art === x.wert.art && c.betrag === null && !c.zweit && (c.netto === null || nettoPasst(s, c.art, x.wert.betrag, c.netto))) { art = 'leer'; setzt = {}; Object.keys(x.setzt).forEach(function (k) { if (!leer(x.setzt[k])) setzt[k] = x.setzt[k]; }); }
      if (ek && x.sicher && da && c.zweit) { art = 'unklar'; setzt = null; }
      if (f === 'kinder' && x.sicher && da && c.alterOffen && c.kids === x.wert.kids && c.young === x.wert.young) art = 'leer'; // gleiche Zahl, nur das Alter fehlte
      if (f === 'wohnart' && art === 'widerspruch') setzt = Object.assign({ miete: '', heizkosten: '' }, setzt); // Miete und Kosten im Eigentum sind verschiedene Beträge: neu fragen
      var frischGenug = f === 'gebJahr' || frisch(a, f, x, st, o, tag), g = x.sicher ? (art === 'unklar' ? 'mehrere' : '') : x.grund, zc = ((st.check || {})[f] || {}).zeit || null, za = ((st.akte || {})[f] || {}).zeit || null, kn = kennung(c, x); if ((st.entschieden || {})[f] === kn) return;
      aus.push({ feld: f, titel: TITEL[f], imCheck: c, inAkte: x.wert, sicher: art !== 'unklar', still: art === 'leer' && x.still === true && frischGenug, alt: art === 'leer' && x.still === true && !frischGenug, art: art, hinweis: x.hinweis || '', kennung: kn, nurMit: (f === 'einkommen2' && s.adults !== 2) || (f === 'gebJahr' && offenP) ? 'erwachsene' : '', erwachsene: zahlP, abdruck: x.abdruck, grund: g ? GRUND[g] : '', quelle: x.quelle, setzt: art === 'unklar' ? null : setzt, zeit: { check: zc, akte: za }, neuer: zc && za && zc !== za ? (zc > za ? 'check' : 'akte') : '',
        frage: art === 'widerspruch' ? TITEL[f] + ': Im Antrag steht ' + wort(f, x.wert) + ', im Check ' + wort(f, c) + '. Was stimmt?' : art === 'unklar' ? GRUND[g] + (da ? ' Im Check steht ' + wort(f, c) + '. Stimmt das?' : ' Bitte trag es im Check ein.') : x.still && frischGenug ? '' : TITEL[f] + ': Im Antrag steht ' + wort(f, x.wert) + '. ' + (x.still ? 'Stimmt das noch?' : 'Soll das auch im Check stehen?') });
    });
    themen(s, a, tag, ab).forEach(function (t) { var kn = JSON.stringify([t.feld, t.abdruck]); if ((st.entschieden || {})[t.feld] !== kn) aus.push(Object.assign({ imCheck: null, inAkte: null, sicher: false, still: false, art: 'hinweis', hinweis: '', kennung: kn, nurMit: '', grund: t.frage, setzt: null, zeit: { check: null, akte: null }, neuer: '' }, t)); });
    return aus;
  }
  // In diesem Kalendermonat bestätigt oder seit dem letzten Merken eingegeben
  function frisch(a, f, x, st, o, tag) {
    var W = WG(); if (W.standGut(a.wg, a, tag, true) || W.standGut(a.wbs, a, tag)) return true;
    if (!st.akte) return false; var v = st.akte[f]; if (!v || v.w !== JSON.stringify([x.wert, x.abdruck])) return true; return W.standGut({ stand: String(v.zeit || '').slice(0, 10) }, a, tag);
  }

  // ---------- Der Check fragt anders, die Akte weiß aber etwas ----------
  function jaVon(p, k) { return (p.jn || {})[k] === 'ja' && (p._auto || {})[k] !== 'ja'; }
  function gsVon(p, bereich, l) { var g = ((p.gs || {})[bereich]) || {}; return Object.keys(g).filter(function (k) { return (!l || l.indexOf(k) >= 0) && (g[k] || {}).da === 'ja'; }); }
  function hierVon(a) { return (a.personen || []).filter(function (p) { return !woanders(p) && p.rolle !== 'andere'; }); }
  function sammle(a, fn) { var l = []; hierVon(a).forEach(function (p, i) { var x = fn(p, i); if (x && (!Array.isArray(x) || x.length)) l.push([p.id, x]); }); return l; }
  function artenVon(p) { return zeilen(p).map(function (x) { return txt(x.art); }).concat(Array.isArray(p.einnahmen) ? p.einnahmen : [], ((p.wbs || {}).einnahmen || []).map(function (x) { return 'wbs' + (x || {}).b; })); }
  function null0(s, k) { return !(zahl(s[k]) > 0); }
  // Leistungen: [Art in den Anträgen, Posten der Sozialhilfe, Haken im Check, Name]
  var BEZUG = [['Kindergeld', 'kindergeld', 'kindergeld', 'Kindergeld'], ['Wohngeld', 'wohngeld', 'wohngeld', 'Wohngeld'], ['Kinderzuschlag', 'kinderzuschlag', 'kiz', 'Kinderzuschlag'], ['Grundsicherungsgeld', 'ggeld', 'grundsicherungsgeld', 'Grundsicherungsgeld'], ['Sozialhilfe', 'sozialhilfe', 'sozialamt', 'Sozialhilfe']];
  var KEINLOHN = /^(Keine|Unterhalt|Unterhaltsvorschuss|Kindergeld|Kinderzuschlag|Wohngeld|Rente|Renten|Grundsicherungsgeld|Sozialhilfe|Weihnachts- oder Urlaubsgeld|)$/, RENTEN = ['altersrente', 'emrente', 'grundrente', 'witwenrente', 'unfallrente', 'betriebsrente', 'auslandsrente', 'landwirt', 'sonstrente', 'privatrente'], GSLEIST = ['kindergeld', 'kinderzuschlag', 'wohngeld', 'ggeld', 'sozialhilfe', 'uvg'];
  // [Titel, Satz, leer(s): im Check steht dazu nichts oder „nein“, da(a, tag, ab): Rohangabe oder nichts, Frage im Check (src/schritte.js)]
  var THEMEN = {
    kindEink: ['Eigenes Geld der Kinder', 'Im Antrag hat ein Kind eigene Einnahmen. Trag sie im Check ein.', function (s) { return null0(s, 'kindEink'); }, function (a) { return sammle(a, function (p) { return p.rolle === 'kind' ? artenVon(p).filter(function (x) { return !KEINLOHN.test(x); }).concat(jaVon(p, 'selbstJetzt') || p.arbeit === 'ja' ? ['Arbeit'] : [], gsVon(p, 'geld').filter(function (k) { return RENTEN.concat(GSLEIST, ['unterhalt']).indexOf(k) < 0; })) : null; }); }, 'kindEink'],
    waisen: ['Waisenrente', 'Im Antrag bekommt ein Kind eine Rente. Ist es eine Waisenrente, trag sie im Check ein.', function (s) { return null0(s, 'waisen'); }, function (a) { return sammle(a, function (p) { return p.rolle === 'kind' ? artenVon(p).filter(function (x) { return /^Renten?$/.test(x); }).concat(gsVon(p, 'geld', RENTEN)) : null; }); }, 'waisen'],
    einkommen: ['Einkommen', 'Im Antrag stehen Einnahmen, die SoLo nicht in den Check übernehmen kann. Sieh dir im Check das Einkommen an.', function (s, a, ab) { return ['1', '2'].some(function (n) { return (!s['ek' + n + 'Art'] || s['ek' + n + 'Art'] === 'ohne') && geldOhne(a, n, ab).length; }); }, function (a, tag, ab) { return [geldOhne(a, '1', ab), geldOhne(a, '2', ab)]; }, 'ekArt'],
    bezug: ['Leistungen, die ihr schon bekommt', '', function (s, a) { return leistungen(a).some(function (x) { return !(s.bezug || {})[x[2]]; }); }, function (a) { return leistungen(a).map(function (x) { return x[2]; }); }, 'bezug'],
    heizkosten: ['Heizkosten', 'Im Antrag stehen Kosten für die Heizung. Trag sie im Check ein, dann rechnet er das Wohngeld genauer.', function (s) { return leer(s.heizkosten) && s.wohnart !== 'eigentum'; }, function (a) { return A().wohnungGilt(a) && a.wohnen !== 'eigentum' && a.pauschal === 'nein' && geld(a.heizkosten) > 0 ? [a.heizkosten] : geld((((a.wg || {}).enthalten || {}).heizung || {}).betrag) > 0 ? [a.wg.enthalten.heizung.betrag] : []; }, 'heiz'],
    vermoegen: ['Erspartes', 'Im Antrag steht Erspartes. Trag im Check ein, wie viel es zusammen ist.', function (s) { return null0(s, 'vermoegen'); }, function (a) { var v = a.vermoegen || {}; return ['sparen', 'wertpapiere', 'bausparen', 'altersvorsorge', 'versicherung', 'sonstigesVermoegen', 'weitereImmobilie', 'grundstueck'].filter(function (k) { return v[k] === 'ja' && (v._auto || {})[k] !== 'ja'; }).concat((a.wg || {}).vermoegenHoch === 'ja' ? ['hoch'] : [], (a.wg || {}).vermoegenBY === 'ja' ? ['by'] : [], sammle(a, function (p) { return gsVon(p, 'vermoegen').filter(function (k) { return !/^(bargeld|giro|kfz)$/.test(k) && !(k === 'haus' && a.wohnen === 'eigentum'); }); })); }, 'vermoegen'],
    autoWert: ['Auto', 'Im Antrag steht ein Auto. Trag im Check ein, was es ungefähr wert ist.', function (s) { return leer(s.autoWert); }, function (a) { return (a.autos || []).length ? [a.autos.length] : (a.vermoegen || {}).auto === 'ja' ? ['auto'] : sammle(a, function (p) { return gsVon(p, 'vermoegen', ['kfz']); }); }, 'autoWert'],
    uzBetrag: ['Unterhalt, den du zahlst', 'Im Antrag steht, dass ihr Unterhalt zahlt. Trag den Betrag im Check ein.', function (s) { return null0(s, 'uzBetrag'); }, function (a) { return sammle(a, function (p) { return jaVon(p, 'zahltUnterhalt'); }); }, 'uzBetrag'],
    pflegegrad: ['Pflegegrad', 'Im Antrag steht ein Pflegegrad. Trag ihn im Check ein.', function (s) { return !(Number(s.pflegegrad) > 0); }, function (a) { return sammle(a, function (p) { return [(p.gs || {}).pflegegrad, (p.wbs || {}).pflegegrad].filter(function (x) { return /^[1-5]$/.test(x); }); }); }, 'pflege'],
    bhPerson: ['Behinderung', 'Im Antrag steht eine Behinderung. Trag im Check ein, wer sie hat und wie hoch der Grad ist.', function (s) { return !s.bhPerson; }, function (a) { return sammle(a, function (p) { return jaVon(p, 'behinderung') || (p.wbs || {}).schwerbehindert === 'ja' || (p.gs || {}).behindert === 'ja' || (p.gs || {}).ausweis === 'ja'; }); }, 'bhPerson'],
    mzG: ['Merkzeichen G', 'Im Antrag steht das Merkzeichen G oder aG. Kreuz es im Check an.', function (s) { return !s.mzG; }, function (a) { return sammle(a, function (p) { return jaVon(p, 'merkzeichenG') || (p.gs || {}).merkG === 'ja'; }); }, 'bhMehr'],
    teilhabe: ['Leistungen zur Teilhabe', 'Im Antrag stehen Leistungen zur Teilhabe. Kreuz sie im Check an.', function (s) { return !s.teilhabe; }, function (a) { return sammle(a, function (p) { return jaVon(p, 'teilhabe'); }); }, 'bhMehr'],
    ernaehrung: ['Teure Ernährung wegen Krankheit', 'Im Antrag steht, dass jemand wegen einer Krankheit teureres Essen braucht. Trag es im Check ein.', function (s) { return !s.ernaehrung; }, function (a) { return sammle(a, function (p) { return jaVon(p, 'ernaehrung') || (p.gs || {}).ernaehrung === 'ja'; }); }, 'ernaehrung'],
    emStd: ['Arbeiten mit Krankheit', 'Im Antrag steht, dass jemand wegen der Gesundheit nicht oder nur wenig arbeiten kann. Trag es im Check ein.', function (s) { return !s.emStd; }, function (a) { return sammle(a, function (p) { return p.rolle !== 'kind' && ((p.jn || {}).erwerbsfaehig === 'nein' || (p.gs || {}).erwerbsgemindert === 'ja'); }); }, 'emStd'],
    arbeitSit: ['Arbeitslos oder krankgeschrieben', 'Im Antrag steht, dass jemand arbeitslos ist oder Krankengeld bekommt. Trag es im Check ein.', function (s) { return !s.arbeitSit && !/alg|kg/.test([s.ek1Art, s.ek2Art, s.ek1bArt, s.ek2bArt].join(' ')); }, function (a) { return sammle(a, function (p) { return p.rolle !== 'kind' && (p.erwerb === 'al' || artenVon(p).some(function (x) { return /^(Arbeitslosengeld|Krankengeld)$/.test(x); })); }); }, 'arbeitSit'],
    baby: ['Baby', 'Im Antrag steht ein Kind unter 14 Monaten. Trag im Check ein, dass ein Baby da ist. Dann prüft er auch das Elterngeld.', function (s) { return s.baby !== 'da'; }, function (a, tag) { return sammle(a, function (p) { var g = p.rolle === 'kind' && A().datum(p.geb); if (!g) return null; var m = (Number(tag.slice(0, 4)) - Number(g.slice(6))) * 12 + Number(tag.slice(5, 7)) - Number(g.slice(3, 5)) - (Number(tag.slice(8, 10)) < Number(g.slice(0, 2)) ? 1 : 0); return m >= 0 && m < 14 ? g : null; }); }, 'baby'],
    aufenthalt: ['Aufenthalt', 'Im Antrag steht eine andere Staatsangehörigkeit als deutsch. Trag im Check ein, welchen Aufenthalt du hast.', function (s) { return !s.aufenthalt; }, function (a) { var p = (a.personen || [])[0], t = txt(p.staat); return t && !/^(deutsch|brd\b|bundesrepublik)/i.test(t) ? [t] : []; }, 'aufenthalt'],
    uvgWechsel: ['Kind beim anderen Elternteil', 'Im Antrag lebt ein Kind abwechselnd auch beim anderen Elternteil. Sieh dir das im Check an.', function (s) { return !s.uvgWechsel; }, function (a) { return sammle(a, function (p) { return p.rolle === 'kind' && teilzeit(p); }); }, 'uvgWechsel']
  };
  function leistungen(a) { var l = hierVon(a); return BEZUG.filter(function (x) { return l.some(function (p) { return artenVon(p).indexOf(x[0]) >= 0 || gsVon(p, 'geld', [x[1]]).length; }) || (x[2] === 'kindergeld' && (a.wg || {}).kindergeld === 'ja'); }); }
  // Einnahmen von dir oder Partnerin/Partner, aus denen ableiten() keinen Vergleich macht (andere Anträge, nur Zinsen …)
  function geldOhne(a, n, ab) {
    if (ab['einkommen' + n] && !ab['einkommen' + n].niemand) return []; var p = n === '1' ? a.personen[0] : hierVon(a).filter(function (x) { return x.rolle === 'partner'; })[0]; if (!p) return [];
    return artenVon(p).filter(function (x) { return x === 'Unterhalt' || /^Renten?$/.test(x) || !KEINLOHN.test(x); }).concat(p.arbeit === 'ja' ? ['Arbeit'] : [], jaVon(p, 'selbstJetzt') ? ['selbst'] : [], gsVon(p, 'geld').filter(function (k) { return GSLEIST.indexOf(k) < 0; }));
  }
  function themen(s, a, tag, ab) {
    if (!a || !Array.isArray(a.personen) || !a.personen.length) return [];
    return Object.keys(THEMEN).map(function (k) { var t = THEMEN[k], w = t[3](a, tag, ab); if (!w || !w.length || w.every(function (x) { return Array.isArray(x) && !x.length; }) || !t[2](s, a, ab)) return null;
      var satz = k === 'bezug' ? 'Im Antrag steht, dass ihr schon ' + leistungen(a).filter(function (x) { return !(s.bezug || {})[x[2]]; }).map(function (x) { return x[3]; }).join(', ') + ' bekommt. Kreuz das im Check an.' : t[1];
      return { feld: k, titel: t[0], frage: satz, imFeld: t[4], quelle: {}, abdruck: abdruck(w) }; }).filter(Boolean);
  }

  // ---------- Alle Angaben des Checks und wie sie behandelt werden ----------
  // still: ohne Frage in ein leeres Feld (frisch, wörtlich dieselbe Frage) | fragen: nur nach Antwort | hinweis: nicht vergleichbar, THEMEN sagt Bescheid | nicht: keine Antwort in den Anträgen oder abgeleitet. [Entscheidung, Feld aus TITEL bzw. THEMEN, Begründung]
  var RECHNET = 'rechnet die App aus anderen Angaben', FEHLT = 'fragt kein Antrag so', BH = 'Einzelheit zur Behinderung, der Check fragt sie danach', EG = 'Einzelheit zum Elterngeld, der Check fragt sie nach dem Baby', GELDART = 'Einzelheit zum Einkommen, die Anträge meinen den Betrag anders';
  var FELDER = {
    adults: ['still', 'erwachsene', 'dieselbe Frage'], kids: ['still', 'kinder', 'dieselbe Frage'], kidsU6: ['still', 'kinder', 'aus dem Geburtsdatum'], kids14: ['still', 'kinder', 'aus dem Geburtsdatum'], kidsAlter: ['still', 'kinder', 'Alter ist bekannt'], young: ['still', 'kinder', 'ab 18 nur mit Schule, Ausbildung oder Studium'], kinder12: ['still', 'kinder', 'aus dem Geburtsdatum'],
    gebJahr: ['still', 'gebJahr', 'nur bei gleicher Zahl der Erwachsenen'], hhAndere: ['still', 'andere', 'nur, wenn alle verwandt sind oder alle nicht'], plz: ['still', 'plz', 'dieselbe Frage'], wohnart: ['still', 'wohnart', 'dieselbe Frage'], miete: ['still', 'miete', 'nur die ganze Miete mit allen drei Teilen'], warmwasser: ['still', 'warmwasser', 'dieselbe Frage'],
    ek1Art: ['still', 'einkommen1', 'dieselbe Frage'], ek1Brutto: ['still', 'einkommen1', 'Betrag vor Abzügen'], ek1Netto: ['fragen', 'einkommen1', 'der Check fragt, was ankommt'], ek2Art: ['still', 'einkommen2', 'dieselbe Frage'], ek2Brutto: ['still', 'einkommen2', 'Betrag vor Abzügen'], ek2Netto: ['fragen', 'einkommen2', 'der Check fragt, was ankommt'],
    ek1bArt: ['fragen', 'einkommen1', 'mehrere Einnahmen: im Check eintragen'], ek1bBetrag: ['fragen', 'einkommen1', 'mehrere Einnahmen: im Check eintragen'], ek2bArt: ['fragen', 'einkommen2', 'mehrere Einnahmen: im Check eintragen'], ek2bBetrag: ['fragen', 'einkommen2', 'mehrere Einnahmen: im Check eintragen'],
    unterhalt: ['fragen', 'unterhalt', 'der Check meint, was regelmäßig kommt'], schwanger: ['still', 'schwanger', 'still nur „nein“ von allen; „ja“ wird gefragt, weil der Check ab der 13. Woche meint'], ausbildung: ['fragen', 'ausbildung', 'die Anträge trennen Schule und Ausbildung im Betrieb nicht'], babBetrieb: ['fragen', 'ausbildung', 'fragt der Check nach „ich selbst“'], babWohnt: ['fragen', 'ausbildung', 'fragt der Check nach „ich selbst“'],
    kindEink: ['hinweis', 'kindEink', 'der Check meint den ausgezahlten Betrag aller Kinder zusammen'], waisen: ['hinweis', 'waisen', 'die Anträge sagen nicht, welche Rente es ist'], bezug: ['hinweis', 'bezug', 'die Anträge meinen zum Teil beantragte Leistungen'], heizkosten: ['hinweis', 'heizkosten', 'im Check anders gemeint (Prüfvermerk 03.12.2026)'], vermoegen: ['hinweis', 'vermoegen', 'der Check zählt alles zusammen, ohne Auto und eigene Wohnung'],
    autoWert: ['hinweis', 'autoWert', 'der Wert wird im Check anders gemeint'], autoBraucht: ['hinweis', 'autoWert', 'fragt der Check nach dem Auto'], uzBetrag: ['hinweis', 'uzBetrag', 'die Anträge fragen den Betrag nicht gleich'], uzAn: ['hinweis', 'uzBetrag', 'fragt der Check nach dem Betrag'], uzTitel: ['hinweis', 'uzBetrag', 'fragt der Check nach dem Betrag'],
    pflegegrad: ['hinweis', 'pflegegrad', 'im Check für den ganzen Haushalt'], bhPerson: ['hinweis', 'bhPerson', 'der Check fragt, wer und seit wann'], gdb: ['hinweis', 'bhPerson', BH], blind: ['hinweis', 'bhPerson', BH], bhSelbst: ['hinweis', 'bhPerson', BH], bhWeitere: ['hinweis', 'bhPerson', BH], bhEinkHoch: ['hinweis', 'bhPerson', BH], behinderung: ['hinweis', 'bhPerson', BH], pflegeOrt: ['hinweis', 'pflegegrad', 'Einzelheit zum Pflegegrad'],
    mzG: ['hinweis', 'mzG', 'im Check für die Person mit Behinderung'], mzGl: ['hinweis', 'bhPerson', BH], mz: ['hinweis', 'bhPerson', BH], teilhabe: ['hinweis', 'teilhabe', BH], ernaehrung: ['hinweis', 'ernaehrung', 'im Check für den ganzen Haushalt'], emStd: ['hinweis', 'emStd', 'der Check fragt die Stunden genauer'], em5: ['hinweis', 'emStd', 'Einzelheit dazu'], emDauer: ['hinweis', 'emStd', 'Einzelheit dazu'], erwerbsgemindert: ['hinweis', 'emStd', 'Einzelheit dazu'],
    arbeitSit: ['hinweis', 'arbeitSit', 'der Check fragt genauer'], algZeit: ['hinweis', 'arbeitSit', 'Einzelheit dazu'], algMonate: ['hinweis', 'arbeitSit', 'Einzelheit dazu'], krankWochen: ['hinweis', 'arbeitSit', 'Einzelheit dazu'], lohnVorher: ['hinweis', 'arbeitSit', 'Einzelheit dazu'], baby: ['hinweis', 'baby', 'schaltet im Check die Fragen zum Elterngeld frei'],
    egVor: ['hinweis', 'baby', EG], egKinder: ['hinweis', 'baby', EG], egNach: ['hinweis', 'baby', EG], egArt1: ['fragen', 'einkommen1', 'fragt der Check zum Elterngeld'], egArt2: ['fragen', 'einkommen2', 'fragt der Check zum Elterngeld'], aufenthalt: ['hinweis', 'aufenthalt', 'die Anträge fragen nur die Staatsangehörigkeit und ob es einen Titel gibt'], euArbeit: ['hinweis', 'aufenthalt', 'Einzelheit dazu'], euJahre: ['hinweis', 'aufenthalt', 'Einzelheit dazu'], uvgWechsel: ['hinweis', 'uvgWechsel', 'der Check meint 40 % der Zeit oder mehr'],
    zusatzRente: ['hinweis', 'einkommen', GELDART], grundrente33: ['nicht', '', FEHLT], unterhaltFehlt: ['nicht', '', FEHLT], uvgPartner: ['nicht', '', FEHLT], kindKrank: ['nicht', '', FEHLT], wfbm: ['hinweis', 'bhPerson', BH], wfbmEssen: ['hinweis', 'bhPerson', BH], wfbmSelbst: ['hinweis', 'bhPerson', BH], wfbmJahre: ['hinweis', 'bhPerson', BH],
    plzPick: ['nicht', '', 'bestimmt die App aus der Postleitzahl'], plzOrt: ['nicht', '', 'bestimmt die App aus der Postleitzahl'], bundesland: ['nicht', '', 'bestimmt die App aus der Postleitzahl'], mietstufe: ['nicht', '', 'bestimmt die App aus der Postleitzahl'], brutto: ['nicht', '', RECHNET], brutto2: ['nicht', '', RECHNET], netto: ['nicht', '', RECHNET], art1: ['nicht', '', RECHNET], art2: ['nicht', '', RECHNET], einkommen: ['nicht', '', RECHNET], heute: ['nicht', '', 'heutiges Datum'],
    alter: ['nicht', '', RECHNET], alterGruppe: ['nicht', '', RECHNET], paarAlter: ['nicht', '', RECHNET], aus1: ['nicht', '', RECHNET], nichtArbeit: ['nicht', '', RECHNET], nichtArbeit2: ['nicht', '', RECHNET], ohneWege: ['nicht', '', RECHNET], wohnform: ['nicht', '', RECHNET], vermAV: ['nicht', '', RECHNET], vermLV: ['nicht', '', RECHNET], kapErtrag: ['nicht', '', 'fragt der Check nicht; Zinsen im Antrag sagt der Hinweis beim Einkommen']
  };

  function anwenden(s, liste, antworten) {
    var n = JSON.parse(JSON.stringify(s || {})), w = antworten || {}, r = { check: n, gefuellt: [], geaendert: [], offen: [], nachfragen: [], plzNeu: false };
    (liste || []).forEach(function (x) {
      if (x.feld === 'einkommen2' && n.adults !== 2) return; // gehört zur zweiten Person
      if (x.feld === 'gebJahr' && x.erwachsene && (n.adults === 2 ? 2 : 1) !== x.erwachsene) return; // älteste von anderen Personen als im Check
      var ja = x.sicher && x.setzt && (w[x.feld] === 'akte' || (w[x.feld] !== 'check' && x.still)); if (!ja) { if (w[x.feld] !== 'check') r.offen.push(x); return; }
      Object.keys(x.setzt).forEach(function (k) { n[k] = x.setzt[k]; }); (x.art === 'leer' ? r.gefuellt : r.geaendert).push(x.feld); if (x.feld === 'wohnart' && (x.art === 'widerspruch' || (x.setzt.wohnart === 'eigentum' && zahl(n.miete) === null))) r.nachfragen.push('miete'); if (x.feld === 'ausbildung' && x.setzt.ausbildung === 'ich') r.nachfragen.push('babMehr');
      if (x.feld === 'miete') r.nachfragen = r.nachfragen.filter(function (y) { return y !== 'miete'; }); if (x.feld === 'miete' && zahl(n.heizkosten) !== null) n.heizkosten = ''; // „davon Heizkosten“ gehörte zur alten Miete
      if (x.feld === 'kinder' && n.baby === 'da' && !n.kidsU6) n.baby = ''; // sonst zählte der Check das Baby wieder dazu
      if (x.feld === 'plz') r.plzNeu = true;
    });
    return r;
  }

  // ---------- Zeit und Entscheidungen ----------
  function merke(stand, s, a, tag, jetzt) {
    var alt = stand || {}, ab = ableiten(a, tag), neu = { check: {}, akte: {}, entschieden: Object.assign({}, alt.entschieden) };
    var setze = function (wo, f, w) { if (w == null) return; var v = (alt[wo] || {})[f], t = JSON.stringify(w); neu[wo][f] = v && v.w === t ? v : { w: t, zeit: jetzt }; };
    Object.keys(TITEL).forEach(function (f) { setze('check', f, s ? imCheck(s, f, {}) : null); if (ab[f] && !ab[f].niemand) setze('akte', f, [ab[f].wert, ab[f].abdruck]); }); return neu;
  }
  function entscheide(stand, x, wahl) {
    var n = JSON.parse(JSON.stringify(stand || {})); n.entschieden = n.entschieden || {}; if (wahl === 'check') n.entschieden[x.feld] = x.kennung; else delete n.entschieden[x.feld]; return n;
  }
  return { ableiten: ableiten, unterschiede: unterschiede, anwenden: anwenden, merke: merke, entscheide: entscheide, TITEL: TITEL, GRUND: GRUND, THEMEN: THEMEN, FELDER: FELDER, wort: wort };
})();
if (typeof module !== 'undefined') module.exports = AkteCheck;
