// [vps-*] Bescheid-Prüfung (erweiterungen/vorschau.js): gespeicherte Eingaben laden und Wechsel der Person. Vollerhebung vorschau.js (Lauf 51169536328,
// Issue #409), Entscheidung David 22.12.2026: vor dem Pilot die Lücken beim Personenwechsel schließen. Gebaute Start-Fassung (JSDOM), feste Uhr.
// Fehlerarten: gespeicherte Angabe geht beim Laden verloren oder wird verändert; unbrauchbarer Wert wird übernommen; Angaben der bisherigen und der anderen Person vermischt.
// Vorgehen: eigener Speicher statt des Vorgangs. Stand hineingeben → laden → ein Klick löst das Speichern aus → der neue Stand muss dasselbe sagen.
// Aufruf: UMFANG=start node scripts/build.js && node test/test-kette-vorschau-personen.js
'use strict';
const K = require('./kette-hilfe.js');
const { ck, ende } = K.pruefer('vorschau-personen');
const J = JSON.stringify, UHR = new Date('2026-12-10T10:00:00').getTime();
const ZEIT = '<script>(function(){var D=window.Date;class N extends D{constructor(){if(arguments.length)super(...arguments);else super(' + UHR + ');}static now(){return ' + UHR + ';}}window.Date=N;})()</script>';
const SEC = { bs: 'p-bescheid', ga: 'p-gsa', wg: 'p-wohngeld', kz: 'p-kiz', pf: 'p-pflege', nk: 'p-nk' };

(async () => {
  const s = K.seite({ 'lotse.ack': '1' }, { html: ZEIT + K.roh('start') }); await K.warte(120);
  const $ = s.$, w = s.w; let ein = null, aus, defekt = [];
  w.PruefpaketSpeicher = { laden: (cb) => cb(ein), schreiben: (t) => { aus = t; }, defekt: (t) => defekt.push(t) };
  for (const p of Object.keys(SEC)) if (!$(SEC[p])) SEC[p] = ($(p + '-form') || s.d.querySelector('[id^="' + p + '-"]')).closest('section').id;
  // Stand laden und neu gespeicherten Stand zurückgeben
  const rund = async (stand) => { ein = typeof stand === 'string' || stand === null ? stand : J(stand); aus = undefined; defekt = []; w.PruefpaketNeuLaden(); K.fire(s, $(SEC.bs), 'click'); await K.warte(0); return aus ? JSON.parse(aus) : aus; };
  // Je Prüfung ein ausgefülltes Feld, damit der Teil als „nicht leer“ gilt
  const FELD = { bs: 'bs-b-zahl', ga: 'ga-b-zahl', wg: 'wg-b-kalt', kz: 'kz-b-kiz' };
  const teil = (p, st, mehr) => ({ v: 1, [p]: Object.assign({ f: { [FELD[p]]: ['123.45'] }, st: st || {} }, mehr || {}) });

  // ---------- 1. Merker und Antworten: Gültiges bleibt genau so, Unbrauchbares fällt weg [vps-merker] ----------
  const bz = (o) => Object.assign({ direkt: null, weitere: null, aufrHoch: null, aufr: null, anspruch: null, zeit: null, leistung: null }, o), zeit = { von: '2026-10-01', bis: '2027-03-31', monate: 6 };
  const GUT = [
    ['ua', 'ablehnung'], ['rbb', true], ['erst', 210.5], ['mehr', 62.3], ['mehr', [10, 20.5]],
    ['bz', bz({ direkt: 580 })], ['bz', bz({ weitere: [12.5, 3] })], ['bz', bz({ aufrHoch: 99999 })], ['bz', bz({ aufr: 1999 })], ['bz', bz({ anspruch: 0 })], ['bz', bz({ anspruch: -5 })],
    ['bz', bz({ zeit })], ['bz', bz({ zeit: { von: '2026-10-01', bis: '2026-10-31', monate: 1 } })], ['bz', bz({ zeit: { von: '2026-10-01', bis: '2028-09-30', monate: 24 } })], ['bz', bz({ leistung: 'hlu' })], ['bz', bz({ leistung: 'gsa' })],
    ['bz', bz({ direkt: 1, weitere: [1], aufrHoch: 2, aufr: 3, anspruch: 4, zeit, leistung: 'hlu' })],
    ['miet', { datum: '2026-11-20', aus: 'nein', jahr: 'nein', brief: 'ja', grenze: '475', klein: true }], ['miet', { jahr: 'weiss' }], ['wsb', true], ['wsb', 'ja'], ['wsb', 'nein']
  ];
  for (const p of ['bs', 'ga', 'wg', 'kz']) for (const [k, v] of GUT) { const r = await rund(teil(p, { [k]: v })); ck('[vps-merker] ' + p + '.' + k + ' ' + J(v) + ' bleibt', !!r && J(r[p] && r[p].st[k]) === J(v) && !defekt.length, r && r[p] && r[p].st); }
  const SCHLECHT = [
    ['ua', 5], ['ua', 'x'.repeat(21)], ['rbb', 'ja'], ['rbb', 1], ['erst', '210'], ['mehr', '62'], ['mehr', [1, 'x']], ['mehr', { a: 1 }], ['miet', 'nein'], ['miet', [1]], ['wsb', 'vielleicht'], ['wsb', false], ['wsb', 1],
    ['bz', bz({ direkt: 0 })], ['bz', bz({ direkt: -1 })], ['bz', bz({ direkt: '580' })], ['bz', bz({ weitere: 'x' })], ['bz', bz({ weitere: [1, 'x'] })], ['bz', bz({ weitere: new Array(21).fill(1) })], ['bz', bz({ aufrHoch: 0 })], ['bz', bz({ aufrHoch: 100000 })], ['bz', bz({ aufrHoch: '5' })],
    ['bz', bz({ aufr: 0 })], ['bz', bz({ aufr: 2000 })], ['bz', bz({ aufr: '5' })], ['bz', bz({ anspruch: '5' })], ['bz', bz({ leistung: 'wg' })], ['bz', 'x'], ['bz', bz({ zeit: 'x' })],
    ['bz', bz({ zeit: Object.assign({}, zeit, { von: 'x' }) })], ['bz', bz({ zeit: Object.assign({}, zeit, { bis: '2027-02-31' }) })], ['bz', bz({ zeit: Object.assign({}, zeit, { monate: 0 }) })], ['bz', bz({ zeit: Object.assign({}, zeit, { monate: 25 }) })], ['bz', bz({ zeit: Object.assign({}, zeit, { monate: 1.5 }) })]
  ];
  for (const [k, v] of SCHLECHT) { const r = await rund(teil('bs', { [k]: v })), x = r && r.bs && r.bs.st[k]; ck('[vps-merker] unbrauchbar: ' + k + ' ' + J(v).slice(0, 90) + ' fällt weg', !!r && x === undefined && r.bs.f['bs-b-zahl'][0] === '123.45', x); }
  { const r = await rund(teil('bs', { miet: { datum: 5, aus: 'nein', jahr: 'x'.repeat(21), klein: 'ja', fremd: 'x' } })); ck('[vps-merker] Miet-Antworten: nur brauchbare bleiben', J(r.bs.st.miet) === J({ aus: 'nein' }), r.bs.st.miet); }

  // ---------- 2. Fremder Brief: Merker, Name, Felder der bisherigen Person ----------
  const HALT = { f: { 'bs-miete': ['650', null], 'bs-ww': [true, { eigen: '1' }] }, z: [{ d: { rolle: 'erw' }, f: [['41'], ['1500'], ['1200'], ['']] }], tab: 'T1', stufen: null };
  { const st = { fremd: true, wer: { name: 'Okan Muster', an: 'Muster', nr: '99999//1' }, halt: HALT, lf: { art: 'jc', wer: { name: 'Okan Muster', an: 'Muster', nr: '999991', sicher: true, namen: [] }, hh: { erwachsene: [{ art: 'lohn', netto: 1200 }], kinder: [] }, r: { datum: '2026-12-01', felder: {} } } };
    const r = await rund({ v: 1, bs: { f: { 'bs-b-zahl': ['700'], 'bs-miete': ['300'] }, z: [{ d: { rolle: 'erw' }, f: [['25'], [''], [''], ['']] }], st }, n: { eigen: ['Mira Beispiel'], nr: { bs: ['735140012345'] }, kopf: ['Frau Amt'] } });
    ck('[vps-fremd] geladen: „andere Person“ steht da, Name und Anschrift verborgen', !!$('bs-fremd') && $('bs-name').closest('div').hidden);
    ck('[vps-fremd] Felder zeigen den fremden Brief, nicht die eigene Miete', $('bs-miete').value === '300' && $('bs-personen').querySelector('input').value === '25', [$('bs-miete').value]);
    ck('[vps-fremd] Speichern behält Merker, Namen und den Brief', r.bs.st.fremd === true && J(r.bs.st.wer) === J(st.wer) && r.bs.st.lf.wer.name === 'Okan Muster' && r.bs.st.lf.hh.erwachsene.length === 1 && r.bs.st.lf.r.datum === '2026-12-01', r.bs.st);
    ck('[vps-fremd] Speichern behält die eigenen Angaben beiseite: Miete, Haken, Zeile', !!r.bs.st.halt && r.bs.st.halt.f['bs-miete'][0] === '650' && r.bs.st.halt.f['bs-ww'][0] === true && J(r.bs.st.halt.z.map((z) => z.f.map((x) => x[0]))) .includes('"1500"') && r.bs.st.halt.tab === 'T1', r.bs.st.halt);
    ck('[vps-fremd] gelernte Namen und Nummern bleiben', J(r.n) === J({ eigen: ['Mira Beispiel'], nr: { bs: ['735140012345'] }, kopf: ['Frau Amt'] }), r.n);
    const r2 = await rund(r); ck('[vps-fremd] zweimal geladen: derselbe Stand', J(r2) === J(r), [J(r2).slice(0, 400), J(r).slice(0, 400)]);
    $('bs-fremd-aus').click(); await K.warte(10); K.fire(s, $(SEC.bs), 'click'); await K.warte(0); const nach = JSON.parse(aus);
    ck('[vps-fremd] „gehört zum selben Haushalt“: Hinweis weg, Felder wieder da, selbst Eingetragenes bleibt', !$('bs-fremd') && !$('bs-name').closest('div').hidden && !nach.bs.st.fremd && !nach.bs.st.halt && $('bs-miete').value === '300' && $('bs-ww').checked, [$('bs-miete').value, $('bs-ww').checked]); }
  for (const [name, wer, soll] of [['Zahl als Name', { name: 5, an: 'Muster', nr: '1' }, { name: '', an: 'Muster', nr: '1' }], ['zu lang', { name: 'x'.repeat(201), an: 'y'.repeat(201), nr: '1'.repeat(61) }, { name: '', an: '', nr: '' }], ['Grenze', { name: 'x'.repeat(200), an: 'y'.repeat(200), nr: '1'.repeat(60) }, null]]) {
    const r = await rund(teil('bs', { fremd: true, wer })); ck('[vps-fremd] Angaben zur anderen Person geprüft: ' + name, J(r.bs.st.wer) === J(soll || wer), r.bs.st.wer); }
  { const r = await rund(teil('bs', { fremd: true, lf: { art: 'sa', wer: null, hh: null, r: null } })); ck('[vps-fremd] Brief einer anderen Stelle gehört nicht hierher', !r.bs.st.lf, r.bs.st.lf); }
  { const r = await rund(teil('bs', { lf: { art: 'jc', wer: { name: 'Okan' }, hh: { erwachsene: [] }, r: null } })); ck('[vps-fremd] ohne „andere Person“: Name und Haushalt aus dem Brief werden nicht weiter gespeichert', !!r.bs.st.lf && r.bs.st.lf.wer === null && r.bs.st.lf.hh === null, r.bs.st.lf); }

  // ---------- 3. Zeilen und Wohngeld-Stufe ----------
  { const z = [{ d: { rolle: 'erw' }, f: [['41'], ['1500'], ['1200'], ['10']] }, { d: { rolle: 'kind', gruppe: '6bis13' }, f: [['8'], ['30'], ['25'], ['']] }], r = await rund({ v: 1, bs: { f: {}, z, st: { tab: 'X' } } }), g = r.bs.z.map((x) => [x.d.rolle, x.d.gruppe || '', x.f.map((y) => y[0])]);
    ck('[vps-zeilen] Personen: Reihenfolge, Rolle, Altersgruppe und alle Beträge bleiben', g.length === 2 && g[0][0] === 'erw' && g[0][2].slice(0, 4).join() === '41,1500,1200,10' && g[1][0] === 'kind' && g[1][1] === '6bis13' && g[1][2][0] === '8', g); ck('[vps-zeilen] Merker der Tabelle bleibt', r.bs.st.tab === 'X', r.bs.st.tab); }
  { const r = await rund({ v: 1, bs: { f: {}, z: ['x', null, { d: { rolle: 'kind', gruppe: 'toString' }, f: [['8']] }, { d: 'x', f: 'x' }] , st: { tab: 'y'.repeat(20001) } } }); ck('[vps-zeilen] Unbrauchbares: übergangen, unbekannte Altersgruppe weg, zu langer Merker weg', r.bs.z.length === 2 && !r.bs.z[0].d.gruppe && r.bs.st.tab !== 'y'.repeat(20001) && !defekt.length, [r.bs.z.map((x) => x.d), defekt.length]); }
  { const z = new Array(60).fill({ d: { rolle: 'erw' }, f: [['41']] }), r = await rund({ v: 1, bs: { f: {}, z } }); ck('[vps-zeilen] höchstens 50 Zeilen', r.bs.z.length === 50, r.bs.z.length); }
  { const n = await rund({ v: 1, nk: { z: new Array(120).fill({ d: {}, f: [['Müll'], ['12']] }) } }); ck('[vps-zeilen] Nebenkosten: auch mehr als 50 Posten', n.nk.z.length === 120, n.nk && n.nk.z.length); }
  for (const [x, soll] of [[{ neu: '4', alt: '3' }, { neu: '4', alt: '3' }], [{ neu: '4', alt: '3', hand: true }, { neu: '4', alt: '3', hand: true }], [{ neu: '4', alt: 7 }, { neu: '4', alt: '' }], [{ neu: '', alt: '3' }, undefined], [{ neu: 4 }, undefined], ['4', undefined]]) { const r = await rund(teil('wg', { stufen: x })); ck('[vps-stufe] Mietenstufe ' + J(x), J(r.wg.st.stufen) === J(soll), r.wg.st.stufen); }
  { const r = await rund({ v: 1, wg: { f: { 'wg-kalt': ['400'] }, st: { fremd: true, halt: { f: { 'wg-kalt': ['700'] }, z: [], tab: null, stufen: { neu: '5', alt: '4' } }, stufen: { neu: '2', alt: '1' } } } }); ck('[vps-stufe] andere Person: eigene Stufe beiseite, Stufe des Briefs offen', J(r.wg.st.halt.stufen) === J({ neu: '5', alt: '4' }) && J(r.wg.st.stufen) === J({ neu: '2', alt: '1' }) && r.wg.st.halt.f['wg-kalt'][0] === '700' && $('wg-kalt').value === '400', [r.wg.st.halt, r.wg.st.stufen]); }

  // ---------- 4. Unbestätigtes bleibt unbestätigt, Art des Briefs, Nummern je Prüfung ----------
  { const r = await rund({ v: 1, bs: { f: { 'bs-b-zahl': ['843', { ausBrief: '1' }, 1], 'bs-b-regel': ['563', { ausBrief: '1' }, 1] }, u: ['bs-b-zahl', 7, 'x'.repeat(61)], st: {} } });
    ck('[vps-offen] gelesene Werte: weiter „bitte prüfen“, unsicherer Wert weiter markiert', $('bs-b-zahl').classList.contains('pp-erkannt') && !$('bs-erk-unten').hidden && $('bs-b-zahl').classList.contains('pp-unsicher') && !$('bs-b-regel').classList.contains('pp-unsicher') && J(r.bs.u) === J(['bs-b-zahl']) && r.bs.f['bs-b-zahl'][2] === 1, [r.bs.u, r.bs.f]); }
  for (const [art, soll] of [['anhoerung', 1], ['x'.repeat(21), 0], ['gibtsnicht', 0], [5, 0]]) { const werte = [...s.d.querySelectorAll('input[name="bs-briefart"]')].map((x) => x.value), a = art === 'anhoerung' ? werte.find((x) => x !== 'bescheid') : art, r = await rund(teil('bs', {}, { art: a })); ck('[vps-art] Art des Briefs ' + String(a).slice(0, 15), soll ? r.bs.art === a : r.bs.art === undefined, r.bs.art); }
  { const r = await rund({ v: 1, ga: { f: { 'ga-b-zahl': ['5'] } }, n: { eigen: ['A B', 5, 'x'.repeat(201)], nr: { ga: ['12', 7], fremd: ['1'], wg: 'x' }, kopf: 'x' } }); ck('[vps-namen] nur brauchbare Namen und Nummern', J(r.n) === J({ eigen: ['A B'], nr: { ga: ['12'] }, kopf: [] }), r.n); }

  // ---------- 4b. Angaben aus dem Check: Merker, offene Einkommen, Zeilen zum Check ----------
  const HH = { erwachsene: [{ art: 'lohn', brutto: 1500, netto: 1200, alter: 41 }], kinder: [], weitere: {}, miete: 650, heiz: 80 };
  { const st = { gem: true, check: { unterhalt: 210 }, ug: Object.assign({}, HH, { weitere: { schwanger: true } }), ugOk: true, tab: 'T', tabhh: { hh: J(HH), alles: J(HH), pers: ['p'], zeilen: [{ o: [1, 0], rolle: 'erw', gruppe: '', ganz: 'G', teile: [{ l: [0], bild: 'B' }] }, { o: null, rolle: 'kind', gruppe: 'u6', ganz: 'H', teile: [] }] },
      offen: [{ o: { z: 1, h: 0, i: 2 }, wert: '1200', text: 'Lohn netto von Person 1', person: 1 }, { o: { id: 'bs-miete' }, wert: '', text: 'Miete', person: 2 }, { o: { id: 'gibt-es-nicht' }, wert: '', text: 'weg', person: 1 }, { o: { z: 9, h: 0, i: 0 }, wert: '', text: 'weg', person: 1 }] };
    const z = [{ d: { rolle: 'erw' }, f: [['25'], [''], [''], ['']] }, { d: { rolle: 'erw' }, f: [['41'], ['1500'], ['1200'], ['']] }], r = await rund({ v: 1, bs: { f: { 'bs-b-zahl': ['5'], 'bs-miete': ['650'] }, z, st } }), t = r.bs.st;
    ck('[vps-check] Paar mit Jobcenter und Sozialamt, Angaben aus dem Check bleiben', t.gem === true && J(t.check) === J(st.check), [t.gem, t.check]);
    ck('[vps-check] „nicht geprüft“: Angaben und Haken bleiben', !!t.ug && t.ug.weitere.schwanger === true && (!$('bs-ungepr-ok') || t.ugOk === true), [t.ug, t.ugOk, !!$('bs-ungepr-ok')]);
    ck('[vps-check] Zeilen zum Check hängen wieder an der richtigen Zeile', !!t.tabhh && t.tabhh.hh === J(HH) && J(t.tabhh.zeilen.map((x) => x.o)) === J([[1, 0], null]) && J(t.tabhh.pers) === J(['p']) && t.tabhh.zeilen[0].ganz === 'G' && t.tabhh.zeilen[1].gruppe === 'u6', t.tabhh);
    ck('[vps-check] offene Einkommen: Zeile und Feld wiedergefunden, Unbekanntes weg', J(t.offen) === J(st.offen.slice(0, 2)), t.offen);
    const r2 = await rund(teil('bs', { ug: st.ug })); ck('[vps-check] Haken „nicht geprüft“ nicht von selbst', !r2.bs.st.ugOk && !r2.bs.st.gem && !r2.bs.st.check, r2.bs.st); }
  { // andere Person offen: Zeile der bisherigen Person (h: 1)
    const st = { fremd: true, halt: { f: {}, z: [{ d: { rolle: 'erw' }, f: [['50'], [''], [''], ['']] }, { d: { rolle: 'erw' }, f: [['41'], ['1500'], [''], ['']] }], tab: null, stufen: null }, tabhh: { hh: J(HH), alles: J(HH), pers: [], zeilen: [{ o: [1, 1], rolle: 'erw', gruppe: '', ganz: 'G', teile: [] }, { o: [0, 1], rolle: 'erw', gruppe: '', ganz: 'K', teile: [] }] }, offen: [{ o: { z: 1, h: 1, i: 1 }, wert: '1500', text: 'Lohn', person: 1 }] };
    const r = await rund({ v: 1, bs: { f: { 'bs-b-zahl': ['5'] }, z: [{ d: { rolle: 'erw' }, f: [['25'], [''], [''], ['']] }], st } }); ck('[vps-check] Zeilen der bisherigen Person bleiben ihre Zeilen', J(r.bs.st.tabhh.zeilen.map((x) => x.o)) === J([[1, 1], [0, 1]]) && J(r.bs.st.offen) === J(st.offen), [r.bs.st.tabhh, r.bs.st.offen]); }
  for (const [x, name] of [[{ hh: 5, alles: 'x' }, 'Haushalt keine Zeichenkette'], [{ hh: 'x' }, 'ohne Stand'], [{ hh: 'x'.repeat(20001), alles: 'x' }, 'zu lang']]) { const r = await rund(teil('bs', { tabhh: x })); ck('[vps-check] unbrauchbarer Check-Stand: ' + name, !r.bs.st.tabhh, r.bs.st.tabhh); }
  for (const x of [{ erwachsene: 'x' }, { kinder: 5 }, 'x']) { const r = await rund(teil('bs', { ug: x })); ck('[vps-check] unbrauchbare Angaben „nicht geprüft“: ' + J(x), !r.bs.st.ug, r.bs.st.ug); }

  // ---------- 4c. Was allein zählt: leer wird nichts gespeichert, eine einzige Angabe schon ----------
  { w.PruefpaketLeeren(); const r = await rund({ v: 1 }); ck('[vps-zaehlt] nichts eingetragen: kein Stand', r === null || r === undefined, r); }
  for (const f of ['bs-name', 'bs-anschrift', 'bs-ort']) { const r = await rund({ v: 1, bs: { f: { [f]: ['Mira'] }, st: {} } }); ck('[vps-zaehlt] nur der Absender (' + f + '): noch keine Eingabe der Prüfung', !r || !r.bs, r); }
  { const r = await rund({ v: 1, bs: { f: {}, z: [{ d: { rolle: 'erw' }, f: [[''], ['1500'], [''], ['']] }], st: {} } }); ck('[vps-zaehlt] nur ein Betrag in einer Zeile zählt', !!r && !!r.bs, r); }
  { const r = await rund({ v: 1, bs: { f: {}, z: [{ d: { rolle: 'erw' }, f: [[''], [''], [''], ['']] }], st: {} } }); ck('[vps-zaehlt] leere Zeile zählt nicht', !r || !r.bs, r); }
  { const r = await rund({ v: 1, bs: { f: { 'bs-b-zahl': ['5'] } }, n: { eigen: [], nr: {}, kopf: [] } }); ck('[vps-zaehlt] ohne gelernte Namen kein leerer Eintrag', !!r && r.n === undefined, r && r.n); }
  for (const [ds, zaehlt] of [['80', false], ['79', true]]) { const r = await rund({ v: 1, pf: { f: { 'pf-alter': ['80', { ausCheck: ds }] }, st: {} } }); ck('[vps-zaehlt] Pflege, nur das Alter ' + (zaehlt ? 'selbst geändert: zählt' : 'aus dem Check: noch keine Eingabe'), !!(r && r.pf) === zaehlt, r); }
  for (const [name, n] of [['nur eigener Name', { eigen: ['A B'], nr: {}, kopf: [] }], ['nur Briefkopf', { eigen: [], nr: {}, kopf: ['C D'] }], ['nur Nummer', { eigen: [], nr: { bs: ['1'] }, kopf: [] }]]) { const r = await rund({ v: 1, bs: { f: { 'bs-b-zahl': ['5'] } }, n }); ck('[vps-zaehlt] gelernt: ' + name, J(r.n) === J(n), r.n); }

  // ---------- 4d. Wohngeld: Elterngeld-Zeile zeigt die eigene Auswahl, andere Zeilen den Abzug ----------
  { await rund({ v: 1, wg: { f: { 'wg-b-kalt': ['5'] }, z: [], st: {} } }); $('wg-plus').click(); const o = [...$('wg-mitglieder').lastElementChild.querySelectorAll('select')[0].options].map((x) => x.value), breit = $('wg-mitglieder').lastElementChild.querySelectorAll('input, select').length, zeile = (a) => ({ d: {}, f: [[a]].concat(new Array(breit - 1).fill([''])) });
    ck('[vps-eg] Testaufbau: Auswahl kennt Elterngeld', o.includes('eg'), o);
    await rund({ v: 1, wg: { f: { 'wg-b-kalt': ['5'] }, z: [zeile('eg'), zeile(o.find((x) => x !== 'eg'))], st: {} } }); const [a, b] = [...$('wg-mitglieder').children].map((tr) => [tr.querySelectorAll('select')[0].value, tr.querySelectorAll('select')[1].hidden, (tr.querySelector('.wm-eg') || {}).hidden]);
    ck('[vps-eg] Elterngeld: Abzug verborgen, Elterngeld-Frage da; andere Art umgekehrt', a[0] === 'eg' && a[1] === true && a[2] !== true && b[0] !== 'eg' && b[1] === false && b[2] !== false, [a, b]); }

  // ---------- 4e. Bis der Fall geladen ist, nimmt keine Prüfung Eingaben an (K4) ----------
  { w.PruefpaketLeeren(); let cb = null; const alt = w.PruefpaketSpeicher.laden; w.PruefpaketSpeicher.laden = (f) => { cb = f; }; w.PruefpaketNeuLaden(); ck('[vps-warten] während des Ladens gesperrt', Object.values(SEC).every((x) => $(x).inert === true), Object.values(SEC).map((x) => $(x).inert)); aus = 'x'; K.fire(s, $(SEC.bs), 'click'); await K.warte(0); ck('[vps-warten] währenddessen wird nichts gespeichert', aus === 'x' || aus === undefined, aus); cb(null); ck('[vps-warten] danach frei', Object.values(SEC).every((x) => !$(x).inert)); w.PruefpaketSpeicher.laden = alt; }
  { const S = w.PruefpaketSpeicher; w.PruefpaketSpeicher = undefined; let ok = true; try { w.PruefpaketNeuLaden(); } catch (e) { ok = false; } w.PruefpaketSpeicher = {}; try { w.PruefpaketNeuLaden(); } catch (e) { ok = false; } w.PruefpaketSpeicher = S; ck('[vps-warten] ohne Speicher: kein Fehler, bedienbar', ok && !$(SEC.bs).inert); }
  { // nichts gespeichert, aber schon etwas eingelesen: ohne weiteren Klick sichern; leer: nichts schreiben
    w.PruefpaketLeeren(); $('bs-b-zahl').value = '77'; ein = null; aus = undefined; w.PruefpaketNeuLaden(); await K.warte(0); ck('[vps-warten] schon Eingetragenes wird nach dem Laden gesichert', !!aus && JSON.parse(aus).bs.f['bs-b-zahl'][0] === '77', aus);
    w.PruefpaketLeeren(); aus = undefined; w.PruefpaketNeuLaden(); await K.warte(0); ck('[vps-warten] leer: nichts geschrieben', aus === undefined, aus);
    aus = undefined; ein = J(teil('bs')); w.PruefpaketNeuLaden(); await K.warte(0); ck('[vps-warten] nur geladen: nicht sofort neu geschrieben', aus === undefined, aus); }

  // ---------- 5. Nicht lesbar: nur der betroffene Teil wird beiseitegelegt; leer bleibt leer ----------
  { const r = await rund({ v: 1, bs: { f: { 'bs-b-zahl': ['843'] } }, ga: 'kaputt' }); ck('[vps-defekt] ein Teil kaputt: gesichert, der andere bleibt', defekt.length === 1 && J(JSON.parse(defekt[0])) === J({ v: 1, ga: 'kaputt' }) && $('bs-b-zahl').value === '843' && !!$('ga-defekt') && !$('bs-defekt') && !!r.bs && !r.ga, [defekt, r]); }
  for (const x of ['{kaputt', J({ v: 2, bs: {} }), '[]', '5']) { w.PruefpaketLeeren(); /* wie die App beim Wechsel des Vorgangs */ await rund(x); ck('[vps-defekt] ganz unlesbar: ' + x.slice(0, 12), defekt.length === 1 && defekt[0] === x && !!$('bs-defekt') && $('bs-b-zahl').value === '', [defekt, $('bs-b-zahl').value]); }
  { await rund(teil('bs')); const r = await rund({ v: 1, ga: { f: { 'ga-b-zahl': ['7'] } } }); ck('[vps-leer] anderer Fall: Werte des vorigen sind weg', $('bs-b-zahl').value === '' && !r.bs && r.ga.f['ga-b-zahl'][0] === '7' && !$('bs-defekt'), r); }
  // ---------- 6. Zu wem gehört der Brief? Tabelle mit Namen, Anrede und Nummer ----------
  // eigen: gelernte Namen, nr: eigene Nummer, kopf: bestätigte Namen aus dem Briefkopf, war: bisherige andere Person; soll: Merker „andere Person“ nach dem Brief (null = eigener Brief)
  const stand = async () => { K.fire(s, $(SEC.bs), 'click'); await K.warte(0); return JSON.parse(aus); };
  const feld = (name, vor) => (vor ? vor + '\n' : '') + name + '\nLangweg 5\n91054 Erlangen\n', KOPF = 'Ihr Zeichen 12\n', OKAN = { name: 'Okan Muster', an: 'Muster', nr: '999991' }, MIRA = ['Mira Beispiel'];
  const lies = async (o) => { await rund({ v: 1, bs: { f: { 'bs-b-zahl': ['5'], 'bs-miete': ['300'] }, st: o.war ? { fremd: true, wer: o.war, halt: { f: { 'bs-miete': ['650'] }, z: [], tab: null, stufen: null } } : {} }, n: { eigen: o.eigen || [], nr: o.nr ? { bs: [o.nr] } : {}, kopf: o.kopf || [] } });
    w.PruefpaketLesen.fuelle('jc', { datum: '2026-12-01', felder: Object.assign({ 'bs-b-zahl': '700' }, o.neuNr ? { 'bs-bg': o.neuNr } : {}) }, null, { text: o.text }); return stand(); };
  for (const [name, o, soll, eigen] of [
    ['eigenes Anschriftenfeld, Anrede an jemand Unbekannten', { eigen: MIRA, text: KOPF + feld('Mira Beispiel') + 'Sehr geehrte Frau Schmidt,' }, null],
    ['eigenes Feld und eine zweite Person mit gleichem Nachnamen: eigener Brief', { eigen: MIRA, text: KOPF + feld('Mira Beispiel') + feld('Okan Beispiel') + 'Sehr geehrte Frau Beispiel,' }, null],
    ['Anrede nur mit eigenem Nachnamen: zurück zur eigenen Person', { eigen: MIRA, war: OKAN, text: 'Sehr geehrte Frau Beispiel,' }, null],
    ['weder Name noch Nummer: weiter die andere Person, Angaben bleiben', { eigen: MIRA, war: OKAN, text: 'Seite 2 des Bescheids' }, OKAN],
    ['bisherige andere Person ohne Namen, eigener Nachname: unklar, bleibt', { eigen: MIRA, war: { name: '', an: '', nr: '9' }, text: 'Sehr geehrte Frau Beispiel,' }, { name: 'Beispiel', an: 'Beispiel', nr: '9' }],
    ['gleicher Nachname bei beiden: unklar, bleibt', { eigen: ['Mira Muster'], war: OKAN, text: 'Sehr geehrte Frau Muster,' }, { name: 'Muster', an: 'Muster', nr: '999991' }],
    ['eigener Name unbekannt, andere Anrede: bleibt „andere Person“, aber eine dritte', { war: OKAN, text: 'Sehr geehrte Frau Beispiel,' }, { name: 'Beispiel', an: 'Beispiel', nr: '' }],
    ['Name aus dem Briefkopf steht auch in der Anrede: andere Person', { eigen: ['Mira Muster'], kopf: ['Okan Muster'], text: KOPF + feld('Okan Muster') + 'Sehr geehrter Herr Muster,' }, { name: 'Okan Muster', an: 'Muster', nr: '' }],
    ['Feld mit „Herrn“ geht vor Feld ohne', { eigen: MIRA, text: KOPF + feld('Uta Kopfmann') + feld('Okan Muster', 'Herrn') }, { name: 'Okan Muster', an: '', nr: '' }],
    ['nur ein Feld ohne „Herrn“: dessen Name', { eigen: MIRA, text: KOPF + feld('Okan Muster') }, { name: 'Okan Muster', an: '', nr: '' }],
    ['zwei Felder mit „Herrn“: das erste', { eigen: MIRA, text: KOPF + feld('Okan Muster', 'Herrn') + feld('Tarik Fremd', 'Herrn') }, { name: 'Okan Muster', an: '', nr: '' }],
    ['zwei Felder ohne „Herrn“: das erste', { eigen: MIRA, text: KOPF + feld('Okan Muster') + feld('Tarik Fremd') }, { name: 'Okan Muster', an: '', nr: '' }],
    ['dritte Person, ohne Nummer: nichts von der zweiten übernommen', { eigen: MIRA, war: OKAN, text: KOPF + feld('Tarik Fremd') }, { name: 'Tarik Fremd', an: '', nr: '' }],
    ['dritte Person mit eigener Nummer', { eigen: MIRA, war: OKAN, neuNr: '888', text: KOPF + feld('Tarik Fremd') }, { name: 'Tarik Fremd', an: '', nr: '888' }],
    ['Name erst jetzt gelesen: dieselbe andere Person, Anrede bleibt', { eigen: MIRA, war: { name: '', an: 'Fremd', nr: '' }, text: KOPF + feld('Tarik Fremd') }, { name: 'Tarik Fremd', an: 'Fremd', nr: '' }],
    ['Nachname mit „Frau“ genügt', { eigen: MIRA, text: KOPF + feld('Frau Muster') }, { name: 'Muster', an: '', nr: '' }],
    ['ein Wort ohne „Frau“ ist kein Name', { eigen: MIRA, text: KOPF + feld('Muster') }, null],
    ['Name in der ersten Zeile', { eigen: MIRA, text: feld('Okan Muster') }, { name: 'Okan Muster', an: '', nr: '' }],
    ['Ehepaar, beide Namen mit „Herrn“/„Frau“ darüber: eigener Brief', { eigen: ['Okan Muster'], text: 'Herrn\nOkan Muster\n' + feld('Mira Beispiel', 'Frau') }, null],
    ['Name noch unbekannt, „Frau“ in Zeile 1: Name wird gelernt', { text: feld('Mira Neu', 'Frau') }, null, ['Mira Neu']],
    ['Name noch unbekannt, Feld ohne „Frau“: nicht gelernt', { text: KOPF + feld('Mira Neu') }, null, []],
    ['Name noch unbekannt, Anrede passt nicht zum Feld: nicht gelernt', { text: KOPF + feld('Mira Neu') + 'Sehr geehrte Frau Schmidt,' }, null, []]
  ]) { const r = await lies(o), st = r.bs.st; ck('[vps-brief] ' + name, J(st.fremd ? st.wer : null) === J(soll) && !!$('bs-fremd') === !!soll && (!eigen || J((r.n || {}).eigen || []) === J(eigen)), [st.fremd, st.wer, r.n]);
    const andere = soll && o.war && o.war.name && !o.war.name.includes(soll.name); // Name passt nicht zur bisherigen anderen Person: dritte Person, Felder leer
    if (o.war) ck('[vps-brief] ' + name + ': Miete ' + (soll ? andere ? 'geleert (neue Person)' : 'der anderen Person' : 'der eigenen Person'), $('bs-miete').value === (soll ? (andere ? '' : '300') : '650'), $('bs-miete').value); }

  // ---------- 7. Zurück zur eigenen Person: Auswahl, Zeilen, Wohngeld-Stufe ----------
  const zl = (alter, br) => ({ d: { rolle: 'erw' }, f: [[alter], [br], [''], ['']] }), alterDa = () => [...$('bs-personen').children].map((tr) => tr.querySelector('input').value).join();
  for (const [name, z, soll] of [['Zeile mit Eingabe bleibt', [zl('25', '')], '25'], ['leere Zeile: eigene Zeilen kommen zurück', [zl('', '')], '41,43']]) {
    await rund({ v: 1, bs: { f: { 'bs-b-zahl': ['5'] }, z, st: { fremd: true, wer: OKAN, halt: { f: {}, z: [zl('41', '1500'), zl('43', '')], tab: null, stufen: null } } } }); $('bs-fremd-aus').click(); await K.warte(10); ck('[vps-zurueck] „selber Haushalt“: ' + name, alterDa() === soll, alterDa()); }
  { await rund({ v: 1, bs: { f: { 'bs-b-zahl': ['5'] }, z: [zl('25', '900')], st: { fremd: true, wer: OKAN, halt: { f: {}, z: [zl('41', '1500')], tab: null, stufen: null } } }, n: { eigen: MIRA, nr: {}, kopf: [] } });
    w.PruefpaketLesen.fuelle('jc', { datum: '2026-12-01', felder: {} }, null, { text: KOPF + feld('Mira Beispiel') }); ck('[vps-zurueck] eigener Brief: nur die eigenen Zeilen, keine der anderen Person', alterDa() === '41', alterDa()); }
  { const HK = (netto) => ({ erwachsene: [{ art: 'lohn', brutto: 1500, netto, alter: 41 }], kinder: [], weitere: {}, miete: 650, heiz: 80 }), lese = (n, hh) => w.PruefpaketLesen.fuelle('jc', { datum: '2026-12-01', felder: { 'bs-b-zahl': '700' } }, hh, { text: KOPF + feld(n) });
    await rund({ v: 1, bs: { f: { 'bs-b-zahl': ['5'] } }, n: { eigen: MIRA, nr: {}, kopf: [] } }); lese('Mira Beispiel', HK(1200)); const vor = $('bs-personen').children.length; lese('Okan Muster', HK(1200)); lese('Mira Beispiel', HK(1300));
    const werte = [...$('bs-personen').querySelectorAll('input')].map((x) => x.value); ck('[vps-zurueck] Zeilen aus dem Check folgen dem Check auch nach dem Brief einer anderen Person', vor === 1 && $('bs-personen').children.length === 1 && werte.includes('1300') && !werte.includes('1200'), [vor, werte]); }
  { const o = [...$('kz-zahl').options].map((x) => x.value), kz = (f) => ({ v: 1, kz: { f: Object.assign({ 'kz-b-kiz': ['5'] }, f), st: { fremd: true, wer: OKAN, halt: { f: { 'kz-zahl': [o[2]] }, z: [], tab: null, stufen: null } } } });
    ck('[vps-zurueck] Testaufbau: Auswahl mit mindestens drei Einträgen', o.length > 2, o);
    for (const [name, i] of [['nicht berührt: eigene Auswahl zurück', 0], ['ausgewählt: bleibt', 1]]) { await rund(kz({ 'kz-zahl': [o[i]] })); $('kz-fremd-aus').click(); await K.warte(10); ck('[vps-zurueck] Auswahl ' + name, $('kz-zahl').value === o[i ? 1 : 2], [$('kz-zahl').value, o]); } }
  const wgStand = (st, stufen, f) => ({ v: 1, wg: { f: Object.assign({ 'wg-b-kalt': ['5'], 'wg-datum': ['2026-12-01'] }, f), st: Object.assign({ stufen }, st) } }), halt = { f: {}, z: [], tab: null, stufen: { neu: '5', alt: '4' } };
  for (const [name, wert, hand] of [['andere Stufe gewählt', '2', true], ['dieselbe Stufe', '4', undefined], ['keine Stufe', '', undefined]]) {
    await rund(wgStand({ fremd: true, wer: OKAN, halt }, null, { 'wg-stufe': [wert] })); $('wg-fremd-aus').click(); await K.warte(10); const t = (await stand()).wg.st.stufen; ck('[vps-zurueck] Wohngeld-Stufe, ' + name + ': ' + (hand ? 'gilt als selbst gewählt' : 'folgt weiter dem Datum'), !!t && t.neu === '5' && t.alt === '4' && t.hand === hand, [t, $('wg-stufe').value]); }
  { await rund(Object.assign(wgStand({}, { neu: '5', alt: '4' }), { bs: { f: { 'bs-b-zahl': ['5'] }, st: { fremd: true, wer: OKAN, halt: { f: {}, z: [], tab: null, stufen: null } } } })); $('bs-fremd-aus').click(); await K.warte(10); const t = (await stand()).wg.st.stufen; ck('[vps-zurueck] Jobcenter-Brief zurück: Wohngeld-Stufe unberührt', J(t) === J({ neu: '5', alt: '4' }), t); }
  { await rund(Object.assign(wgStand({ fremd: true, wer: OKAN, halt }, null, { 'wg-stufe': ['2'] }), { n: { eigen: MIRA, nr: {}, kopf: [] } })); w.PruefpaketLesen.fuelle('wg', { datum: '2026-12-01', felder: {} }, { erwachsene: [{ art: 'lohn', brutto: 1500, netto: 1200, alter: 41 }], kinder: [], weitere: {}, miete: 650, heiz: 80, stufe: '5', stufeAlt: '4' }, { text: KOPF + feld('Mira Beispiel') }); const t = (await stand()).wg.st.stufen; ck('[vps-zurueck] eigener Wohngeld-Brief: Stufe der anderen Person zählt nicht als selbst gewählt', !!t && t.neu === '5' && !t.hand && $('wg-stufe').value === '4', [t, $('wg-stufe').value]); }
  // ---------- 8. Check geändert, Tabelle von Hand ergänzt: dieselbe Person bleibt eine Zeile, Nachgetragenes bleibt an der richtigen Person ----------
  const L = (brutto, netto, x) => Object.assign({ art: 'lohn', brutto, netto, alter: 41 }, x), haus = (erw, kinder, weitere) => ({ erwachsene: erw, kinder: kinder || [], weitere: weitere || {}, miete: 650, heiz: 80, stufe: '4', stufeAlt: '4' });
  const inp = (tr) => [...tr.querySelectorAll('input')], zeilenVon = (id) => [...$(id).children], neuerFall = async () => { w.PruefpaketLeeren(); ein = null; w.PruefpaketNeuLaden(); await K.warte(0); }, lesen = (art, hh) => w.PruefpaketLesen.fuelle(art, { datum: '2026-12-01', felder: {} }, hh, { text: '' });
  const wgFall = async (hand, zweite) => { await neuerFall(); lesen('wg', haus([L(1000, 800)]));
    for (const [brutto, unterhalt] of hand) { $('wg-plus').click(); const tr = $('wg-mitglieder').lastElementChild, wahl = tr.querySelector('select'); wahl.value = 'lohn'; K.fire(s, wahl, 'change'); inp(tr)[0].value = brutto; inp(tr)[1].value = unterhalt || ''; K.fire(s, inp(tr)[0], 'input'); }
    w.PruefpaketLesen.auffrischen('wg', haus([L(1000, 800), zweite])); return zeilenVon('wg-mitglieder').map((tr) => inp(tr)[0].value).join(); };
  ck('[vps-mischen] Testaufbau: Unterhalt ist das zweite Feld der Zeile', await (async () => { await neuerFall(); lesen('wg', haus([L(1000, 800)])); return /unterhalt/i.test(inp($('wg-mitglieder').lastElementChild)[1].getAttribute('aria-label') || ''); })());
  for (const [name, hand, zweite, soll] of [
    ['gleiches Brutto: eine Zeile', [['1500']], L(1500, 1200), '1000,1500'], ['1 Euro Unterschied: eine Zeile, Betrag aus dem Check', [['1500']], L(1501, 1200), '1000,1501'], ['2 Euro Unterschied: zwei Einkommen', [['1500']], L(1502, 1200), '1000,1502,1500'],
    ['Unterhalt nur in der eigenen Zeile: zwei Einkommen', [['1500', '100']], L(1500, 1200), '1000,1500,1500'], ['Check kennt nur Netto, Brutto höher: eine Zeile, Brutto bleibt', [['1500']], L('', 1200), '1000,1500'],
    ['Check ohne Beträge, eigene Zeile mit 0: eine Zeile', [['0']], L('', ''), '1000,0'],
    ['Check kennt nur Netto, eigener Betrag kleiner: zwei Einkommen', [['1100']], L('', 1200), '1000,,1100'], ['zwei gleiche eigene Zeilen: nur eine geht im Check auf', [['1500'], ['1500']], L(1500, 1200), '1000,1500,1500']
  ]) { const ist = await wgFall(hand, zweite); ck('[vps-mischen] Wohngeld, ' + name, ist === soll, ist); }
  const bsWerte = () => zeilenVon('bs-personen').map((tr) => [tr.dataset.rolle, tr.dataset.gruppe || '', inp(tr)[0].value, inp(tr)[3].value].join(':')).join(' ');
  { await neuerFall(); lesen('jc', haus([L(1500, 1200, { alter: null }), L(900, 700, { alter: null })])); inp(zeilenVon('bs-personen')[1])[0].value = '44'; w.PruefpaketLesen.auffrischen('jc', haus([L(1500, 1200, { alter: null }), L(950, 720, { alter: null })]));
    const r = zeilenVon('bs-personen'); ck('[vps-mischen] Lohn von Person 2 im Check geändert: neuer Lohn da, nachgetragenes Alter bleibt', r.length === 2 && inp(r[1])[0].value === '44' && inp(r[1])[1].value === '950' && inp(r[0])[0].value === '', bsWerte()); }
  { await neuerFall(); const alt = haus([L(1500, 1200)], [{ gruppe: 'u6' }, { gruppe: '6bis13' }]); lesen('jc', alt); inp(zeilenVon('bs-personen')[1])[3].value = '50'; const start = bsWerte();
    w.PruefpaketLesen.auffrischen('jc', haus([L(1500, 1200)], [{ alter: 9, gruppe: '6bis13' }, { alter: 4, gruppe: 'u6' }])); const r = zeilenVon('bs-personen').slice(1).map((tr) => [inp(tr)[0].value, inp(tr)[3].value].join(':')).sort().join();
    ck('[vps-mischen] Kinder in anderer Reihenfolge, Alter neu: der Betrag bleibt beim Kind unter 6', r === '4:50,9:', [start, bsWerte()]); }
  { await neuerFall(); lesen('jc', haus([L(1500, 1200)], [{ gruppe: 'u6' }])); inp(zeilenVon('bs-personen')[1])[3].value = '50'; w.PruefpaketLesen.auffrischen('jc', haus([L(1500, 1200)], [{ gruppe: '6bis13' }]));
    const r = zeilenVon('bs-personen'); ck('[vps-mischen] Altersgruppe im Check geändert: neue Gruppe, Betrag bleibt', r.length === 2 && r[1].dataset.gruppe === '6bis13' && inp(r[1])[3].value === '50', bsWerte()); }
  { await neuerFall(); const P = L(1500, 1200, { zweit: { art: 'lohn', betrag: 300 } }); lesen('jc', haus([P], [{ alter: 8 }])); const v = (await stand()).bs.st.offen || []; inp(zeilenVon('bs-personen')[1])[3].value = '50'; w.PruefpaketLesen.auffrischen('jc', haus([P], [{ alter: 8 }, { alter: 3 }])); const n = (await stand()).bs.st.offen || [];
    ck('[vps-mischen] offene Frage zum Einkommen bleibt an ihrer Zeile, wenn sich nur ein Kind ändert', v.length > 0 && J(n) === J(v), [v, n]); }
  { // Stand ohne Herkunft je Zeile (frühere Fassung): unveränderte Zeilen aus dem Check werden nach dem Brief einer anderen Person weiter ersetzt
    const HK = (netto) => haus([L(1500, netto)]); await neuerFall(); await rund({ v: 1, bs: { f: { 'bs-b-zahl': ['5'] } }, n: { eigen: MIRA, nr: {}, kopf: [] } }); const lese = (n, hh) => w.PruefpaketLesen.fuelle('jc', { datum: '2026-12-01', felder: { 'bs-b-zahl': '700' } }, hh, { text: KOPF + feld(n) });
    lese('Mira Beispiel', HK(1200)); lese('Okan Muster', HK(1200)); const g = await stand(); delete g.bs.st.tabhh; await rund(g); lese('Mira Beispiel', HK(1300)); const r = zeilenVon('bs-personen');
    ck('[vps-mischen] ältere Speicherung: Zeilen aus dem Check folgen weiter dem Check', r.length === 1 && inp(r[0])[2].value === '1300', bsWerte()); }
  // ---------- 9. Rente mit 33 Jahren und Betriebsrente: zur Person mit der Rente (Sozialamt) ----------
  { const R = (x) => Object.assign({ art: 'rente', brutto: 700, netto: 620, alter: 70 }, x), LO = (x) => L(400, 400, x), gaFall = async (erw) => { await neuerFall(); lesen('sa', haus(erw)); $('ga-b-zahl').value = '500'; K.fire(s, $('ga-b-zahl'), 'input'); await K.warte(0); return [1, 2].map((k) => [$('ga-gr' + k).checked, $('ga-zus' + k).value, $('ga-brutto' + k).value].join(':')).join(' ') + (/Mindestens 33 Jahre Grundrentenzeiten \(laut Check\)/.test($('p-gsa').textContent) ? ' offen' : ''); };
    for (const [name, erw, soll] of [
      ['Person 1 hat die Rente, Betriebsrente 1 € (Brutto nur der gesetzlichen Rente ist unbekannt, Feld leer)', [R({ grundrente33: true, zusatzRente: 1 }), LO()], 'true:1: false::'],
      ['Haken und Betriebsrente bei Person 1, Rente hat Person 2', [LO({ grundrente33: true, zusatzRente: 100 }), R()], 'false:: true:100:'],
      ['Rente nur als zweites Einkommen von Person 2, 1 €', [LO({ grundrente33: true }), LO({ zweit: { art: 'rente', betrag: 1 } })], 'false:: true::'],
      ['zweites Einkommen ist keine Rente: zählt nicht', [R({ grundrente33: true }), LO({ zweit: { art: 'mini', betrag: 100 } })], 'true::700 false::'],
      ['beide haben eine Rente: keine Person angekreuzt, Brutto bleibt offen', [R({ grundrente33: true, zusatzRente: 1 }), R()], 'false:: false:: offen'],
      ['beide haben eine Rente, keine Betriebsrente: Brutto übernommen', [R({ grundrente33: true }), R()], 'false::700 false::700 offen'],
      ['niemand hat eine Rente: nichts offen', [LO({ grundrente33: true })], 'false:: false::']
    ]) { const ist = await gaFall(erw); ck('[vps-rente] ' + name, ist === soll, ist); } }

  // ---------- 10. Zurück aus dem Check (auffrischen) ----------
  { const auf = (art, hh) => w.PruefpaketLesen.auffrischen(art, hh), lohn = () => inp(zeilenVon('bs-personen')[0])[2].value, eins = haus([L(1500, 1200)]), zwei = haus([L(1500, 1300)]), mitBrief = (n, hh) => w.PruefpaketLesen.fuelle('jc', { datum: '2026-12-01', felder: { 'bs-b-zahl': '700' } }, hh, { text: KOPF + feld(n) });
    await rund({ v: 1, bs: { f: { 'bs-b-zahl': ['5'] } }, n: { eigen: MIRA, nr: {}, kopf: [] } }); mitBrief('Mira Beispiel', eins);
    ck('[vps-auffrischen] nichts geändert: nichts zu tun', auf('jc', eins) === false && lohn() === '1200');
    ck('[vps-auffrischen] Check ohne Personen: Angaben bleiben', auf('jc', haus([])) === false && lohn() === '1200', lohn());
    ck('[vps-auffrischen] Teil noch nie gefüllt: nichts zu tun', auf('fk', zwei) === false);
    ck('[vps-auffrischen] Check geändert: neuer Betrag', auf('jc', zwei) === true && lohn() === '1300', lohn());
    mitBrief('Okan Muster', zwei); const vor = zeilenVon('bs-personen').map((tr) => inp(tr).map((x) => x.value).join()).join('|'), drei = haus([L(1500, 1350)]);
    ck('[vps-auffrischen] Brief einer anderen Person offen: eigene Angaben kommen nicht hinein', auf('jc', drei) === false && zeilenVon('bs-personen').map((tr) => inp(tr).map((x) => x.value).join()).join('|') === vor, vor);
    $('bs-fremd-aus').click(); await K.warte(10); ck('[vps-auffrischen] danach „selber Haushalt“: der neueste Stand aus dem Check', lohn() === '1350', lohn());
    // [vps-stufebrief] Absicherung: eine Stufe aus dem Brief bleibt nach einer Änderung im Check (SoLo liest sie heute nicht aus)
    for (const [name, datum, x] of [['2026', '2026-12-01', {}], ['2027', '2027-01-20', {}], ['alte Stufe unbekannt', '2026-12-01', { stufeAlt: '' }], ['Check ohne Stufe', '2026-12-01', { stufe: '', stufeAlt: '' }]]) {
      const hw = (netto) => Object.assign(haus([L(1500, netto)]), x), wgBrief = (n, st, netto) => w.PruefpaketLesen.fuelle('wg', { datum, felder: { 'wg-stufe': st } }, hw(netto), { text: KOPF + feld(n) });
      await rund({ v: 1, wg: { f: { 'wg-b-zahl': ['5'] } }, n: { eigen: MIRA, nr: {}, kopf: [] } }); wgBrief('Mira Beispiel', '6', 1200); const v = $('wg-stufe').value; auf('wg', hw(1300)); const n = $('wg-stufe').value; auf('wg', hw(1400)); ck('[vps-stufebrief] ' + name + ': Mietenstufe aus dem Bescheid bleibt nach Änderungen im Check', J([v, n, $('wg-stufe').value]) === J(['6', '6', '6']), [v, n, $('wg-stufe').value]);
      $('wg-stufe').value = '2'; K.fire(s, $('wg-stufe'), 'change'); auf('wg', hw(1500)); ck('[vps-stufebrief] ' + name + ': von Hand berichtigte Stufe bleibt', $('wg-stufe').value === '2', $('wg-stufe').value);
      await rund({ v: 1, wg: { f: { 'wg-b-zahl': ['5'] } }, n: { eigen: MIRA, nr: {}, kopf: [] } }); wgBrief('Okan Muster', '6', 1200); const a = $('wg-stufe').value; $('wg-fremd-aus').click(); await K.warte(10); ck('[vps-stufebrief] ' + name + ': nach „selber Haushalt“ gilt weiter die Stufe aus dem Bescheid', a === '6' && $('wg-stufe').value === '6', [a, $('wg-stufe').value]); }
    await neuerFall(); lesen('wg', haus([L(1500, 1200)])); const v4 = $('wg-stufe').value; auf('wg', Object.assign(haus([L(1500, 1200)]), { stufe: '3', stufeAlt: '3' })); ck('[vps-auffrischen] Mietenstufe aus dem Check folgt dem Check', v4 === '4' && $('wg-stufe').value === '3', [v4, $('wg-stufe').value]); }

  // ---------- 11. Pflege-Gutachten: gespeicherter Stand ----------
  const pf = async (x, f) => { for (const d of s.d.querySelectorAll('#pf-module details')) d.open = false; const r = await rund({ v: 1, pf: { f: Object.assign({ 'pf-pgb': ['2'] }, f), st: { pf: x } } }); return r && r.pf && r.pf.st ? r.pf.st.pf : null; }, offen = () => [...s.d.querySelectorAll('#pf-module details.pf-bereich')].filter((d) => d.open).map((d) => d.id).join();
  const IM = { gefunden: ['4.1'], fehlend: ['4.2'], m5: ['5.1'], m5Unklar: ['5.2'], a5: { summe: 3, gewichtet: 5 }, gesamt: 40 }, KEIN = {}, hundert = [...Array(100)].map((_, i) => 'k' + i);
  const karte = (o) => Object.assign({ id: '1.1', w: '1', t: 'Mein Text', mit: true }, o), KT = (r) => ((r || {}).karten || []).map((k) => [k.id, k.typ || '', k.w == null ? '' : k.w, k.t, k.mit].join(':')).join(' ');
  for (const [name, x, soll] of [
    ['Höherstufung', { hoch: true }, { hoch: true }], ['Höherstufung, unbrauchbarer Merker', { hoch: 1 }, KEIN], ['privat versichert', { pv: true }, { pv: true, pvBrief: true }], ['privat, unbrauchbar', { pv: 1 }, KEIN],
    ['privat aus dem Brief erkannt', { pvScan: true }, { pvScan: true }], ['erkannt, unbrauchbar', { pvScan: 1 }, KEIN], ['Brief der privaten Versicherung', { pvBrief: true }, { pvBrief: true }], ['Brief privat, unbrauchbar', { pvBrief: 1 }, KEIN],
    ['Schreiben als Vertretung', { vertr: true }, { vertr: true }], ['Gutachten vollständig', { im: IM }, { im: IM }], ['Gutachten ohne Werte', { im: {} }, { im: { gefunden: [], fehlend: [], m5: [], m5Unklar: [], a5: null, gesamt: null } }],
    ['Gutachten, viele Einträge: begrenzt', { im: Object.assign({}, IM, { gefunden: hundert }) }, { im: Object.assign({}, IM, { gefunden: hundert.slice(0, 80) }) }],
    ['Bereich 5 noch zu prüfen', { im: IM, m5Offen: true }, { im: IM, m5Offen: true }], ['Bereich 5, unbrauchbarer Merker', { im: IM, m5Offen: 1 }, { im: IM }], ['Frage 5.16 offen', { im: IM, o16: true }, { im: IM, o16: true }], ['Frage 5.16, unbrauchbar', { im: IM, o16: 1 }, { im: IM }],
    ['erkannte Häkchen; Felder ohne Häkchen und Unbekanntes nicht', { im: IM, lab: ['pf-harn', 'pf-1.1', 'gibt-es-nicht', 'bs-ww'] }, { im: IM, lab: ['pf-harn'] }],
    ['Personen: nur vollständige Einträge', { im: IM, wer: { akt: 'n:2', eig: 'n:1', pers: [['n:2', ['Okan', '', 'x']], ['n:1', ['A', 'B', 'C']], ['z', ['a', 'b']], ['s', 'abc'], ['q', ['a', 5, 'c']], 'x', [5, ['a', 'b', 'c']], ['__proto__', ['a', 'b', 'c']]], gleich: [] } }, { im: IM, wer: { akt: 'n:2', eig: 'n:1', pers: [['n:2', ['Okan', '', 'x']], ['n:1', ['A', 'B', 'C']]], gleich: [] } }],
    ['Personen gleichgesetzt: nie im Kreis', { im: IM, wer: { akt: 'n:2', eig: null, pers: [], gleich: [['a', 'b'], ['b', 'a'], ['c', 'a'], ['d', 5]] } }, { im: IM, wer: { akt: 'n:2', eig: null, pers: [], gleich: [['a', 'b'], ['c', 'a']] } }]
  ]) { const r = await pf(x); ck('[vps-pflege] ' + name, J(r) === J(soll), r); }
  for (const [name, k, soll] of [
    ['mit Haken', karte(), '1.1::1:Mein Text:true'], ['ohne Haken', karte({ mit: false }), '1.1::1:Mein Text:false'], ['Haken unbrauchbar', karte({ mit: 1 }), '1.1::1:Mein Text:false'], ['ohne Bewertung', karte({ w: '' }), ''], ['Bewertung gibt es nicht', karte({ w: '9' }), ''],
    ['Frage gibt es nicht', karte({ id: '9.9' }), ''], ['Sonde kennt nur drei Stufen', karte({ id: '4.13', w: '3' }), ''], ['Sonde, höchste Stufe', karte({ id: '4.13', w: '2' }), '4.13::2:Mein Text:true'], ['unbekannte Kartenart', karte({ typ: 'boese' }), ''], ['Textkarte', { typ: 'm5', id: '5.1', titel: 'Titel', soll: 'Soll', t: 'Text 5', mit: true }, '5.1:m5::Text 5:true'], ['Textkarte ohne Kennung', { typ: 'ink', id: '', t: 'x', mit: true }, ''], ['Textkarte, ein Zeichen als Kennung', { typ: 'ink', id: 'h', t: 'x', mit: true }, 'h:ink::x:true'], ['Textkarte, Kennung zu lang', { typ: 'ink', id: 'x'.repeat(21), t: 'x', mit: true }, '']
  ]) { const r = await pf({ im: IM, karten: [k] }); ck('[vps-pflege] Karte ' + name, !!r && KT(r) === soll, KT(r)); }
  { const r = await pf({ im: IM, karten: [karte({ fest: true, gilt: '2', ohne: 'x', wer: 'n:1' }), karte({ id: '1.2' })] }), [a1, a2] = r.karten || []; ck('[vps-pflege] Karte: feste Bewertung, Ziffern und Person bleiben; Unbrauchbares nicht', !!a1 && a1.fest === true && a1.gilt === '2' && a1.ohne === undefined && a1.wer === 'n:1' && !!a2 && a2.fest === undefined && a2.titel === undefined, r.karten); }
  { await pf({ im: IM }); const zu = offen(); await pf({ im: IM, m5Offen: true }); const fuenf = offen(); await pf({ m5Offen: true }); const ohne = offen();
    ck('[vps-pflege] Bereich 5 geht nur auf, wenn dort noch etwas zu prüfen ist', zu === '' && fuenf === 'pf-bereich-5' && ohne === '', [zu, fuenf, ohne]);
    await pf({ im: IM }, { 'pf-1.1': ['2'] }); $('pf-1.1').classList.add('pp-erkannt'); const g = await stand(); for (const d of s.d.querySelectorAll('#pf-module details')) d.open = false; await rund(g); ck('[vps-pflege] Bereich mit erkanntem, noch nicht bestätigtem Wert geht auf', offen() === $('pf-1.1').closest('details').id, [offen(), g.pf.f['pf-1.1']]); }

  // ---------- 12. Alles leeren: nichts vom vorigen Fall ----------
  { await pf({ im: IM, m5Offen: true, o16: true, karten: [karte()] }); const f2 = await stand(); ck('[vps-leeren] Testaufbau: Merker stehen im Stand', f2.pf.st.pf.m5Offen && f2.pf.st.pf.o16);
    const ein2 = $('pf-harn'), zahl = $('pf-5.12-taeglich'), einl = s.d.querySelector('input[name="bs-briefart"]:not([value="bescheid"])'); einl.checked = true; K.fire(s, einl, 'change'); const teilZu = () => [...$('p-bescheid').querySelectorAll('[id]')].length + ':' + $('p-bescheid').querySelectorAll('[hidden]').length; const vorTeil = teilZu();
    ein2.checked = true; if (zahl) zahl.checked = true; $('pf-1.1').value = '2'; $('pf-msg').textContent = 'Rest'; $('nk-info') && ($('nk-info').textContent = 'Rest'); for (const p of ['bs', 'ga', 'wg', 'kz']) if ($(p + '-eg-hinweis')) $(p + '-eg-hinweis').hidden = false; for (const p of ['bs', 'ga', 'wg', 'kz', 'pf']) if ($(p + '-ber')) $(p + '-ber').hidden = false;
    const hin = s.d.createElement('p'); hin.className = 'pp-fehlt-hinweis'; $('p-bescheid').append(hin); w.PruefpaketLeeren(); await K.warte(0);
    ck('[vps-leeren] Häkchen und Bewertungen des Gutachtens leer', !ein2.checked && (!zahl || !zahl.checked) && $('pf-1.1').value === '', [ein2.checked, $('pf-1.1').value]);
    ck('[vps-leeren] Häkchen behalten ihren Wert', !zahl || zahl.value === 'on', zahl && zahl.value);
    ck('[vps-leeren] Hinweise, Berichte und Meldungen weg', hin.hidden && $('pf-msg').textContent === '' && (!$('nk-info') || $('nk-info').textContent !== 'Rest') && ['bs', 'ga', 'wg', 'kz'].every((p) => !$(p + '-eg-hinweis') || $(p + '-eg-hinweis').hidden) && ['bs', 'ga', 'wg', 'kz', 'pf'].every((p) => !$(p + '-ber') || $(p + '-ber').hidden)); hin.remove();
    ck('[vps-leeren] Jobcenter-Brief wieder „Bescheid“, Teile dazu sichtbar', s.d.querySelector('input[name="bs-briefart"][value="bescheid"]').checked && teilZu() !== vorTeil, vorTeil);
    await rund(null); $('pf-pgb').value = '2'; const n = await stand(); ck('[vps-leeren] neuer Fall: keine Merker aus dem vorigen Gutachten', J((n.pf.st || {}).pf || {}) === '{}', n.pf); }

  // ---------- [vps-rueckforderung] Fallwechsel: Rückforderung des vorigen Falls ganz weg, in allen vier Prüfungen (Fund 26.12.2026, ernst: Daten eines anderen Falls sichtbar) ----------
  for (const [p, art] of [['bs', 'jc'], ['ga', 'sa'], ['wg', 'wg'], ['kz', 'fk']]) { const sec = $(SEC[p]), kopf = () => sec.querySelector('.card h2').textContent, platz = () => { const b = $(p + '-fristbox'); return b && b.previousElementSibling ? b.previousElementSibling.tagName + '|' + b.previousElementSibling.textContent.slice(0, 40) : ''; };
    w.PruefpaketLeeren(); await K.warte(0); const h0 = kopf(), p0 = platz(); w.PruefpaketLesen.fuelle(art, { felder: {}, unterart: 'aufhebung', erstattung: 312.5, datum: null }, null); await K.warte(0);
    ck('[vps-rueckforderung] ' + p + ' Vorbedingung: Rückforderung mit Betrag zu sehen', sec.classList.contains('pp-rf') && /312,50/.test(($(p + '-rf') || {}).textContent || ''), [sec.className, kopf()]);
    w.PruefpaketLeeren(); await K.warte(0); ck('[vps-rueckforderung] ' + p + ': nach dem Fallwechsel kein Kasten, kein Betrag, alte Überschrift und alter Platz', !sec.classList.contains('pp-rf') && !$(p + '-rf') && !$(p + '-rf-rechner') && !/312,50/.test(sec.textContent) && kopf() === h0 && platz() === p0, [kopf(), h0, platz(), p0]); }

  // ---------- 13. Zweiter Pflege-Bescheid: anderer Fall oder derselbe? ----------
  { const pkBrief = (kasse, datum, nr) => kasse + '\nMusterweg 1\n91054 Erlangen\n\n' + (nr ? 'Versichertennummer: ' + nr + '\n' : '') + 'Datum: ' + datum + '\n\nBescheid über Leistungen der Pflegeversicherung\n\nSehr geehrte Damen und Herren,\nSie erhalten Leistungen nach Pflegegrad 2.\n\nRechtsbehelfsbelehrung: Gegen diesen Bescheid können Sie innerhalb eines Monats nach Bekanntgabe Widerspruch erheben.\n';
    for (const [name, kopf, text, karten, haken, hinweis] of [
      ['andere Kasse und anderes Datum: anderer Fall, Text ohne Haken, Hinweis', ['AOK Testland Pflegekasse', '2026-11-02'], ['BARMER Pflegekasse', '01.12.2026'], [karte()], false, true],
      ['gleiche Kasse, anderes Datum: derselbe Fall, Haken bleibt', ['AOK Testland Pflegekasse', '2026-11-02'], ['AOK Testland Pflegekasse', '01.12.2026'], [karte()], true, false],
      ['andere Kasse, kein eigener Text: kein Hinweis', ['AOK Testland Pflegekasse', '2026-11-02'], ['BARMER Pflegekasse', '01.12.2026'], [], null, false]
    ]) { await pf({ karten }, { 'pf-kasse': [kopf[0]], 'pf-datum': [kopf[1]], 'pf-zugang': ['2026-11-05'] }); $('pf-text').value = pkBrief(...text); $('pf-lesen').click(); await K.warte(10); const z = $('pf-wid-liste').querySelector('.pw-mit');
      ck('[vps-pfbrief] ' + name, (z ? z.checked : null) === haken && /eigenen Texte unten stehen noch da/.test($('p-pflege').textContent) === hinweis, [z && z.checked, $('pf-gegen') && $('pf-gegen').textContent.slice(0, 200)]);
      ck('[vps-pfbrief] ' + name + ': alter Zugangstag weg', !$('pf-zugang') || $('pf-zugang').value === '', $('pf-zugang') && $('pf-zugang').value); } }
  for (const p of Object.keys(SEC)) ck('[vps-frei] ' + p + ' nach dem Laden bedienbar', !$(SEC[p]).inert);
  ck('kein Skriptfehler', !s.errors.length, s.errors);
  ende();
})();
