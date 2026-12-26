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
  for (const p of Object.keys(SEC)) ck('[vps-frei] ' + p + ' nach dem Laden bedienbar', !$(SEC[p]).inert);
  ck('kein Skriptfehler', !s.errors.length, s.errors);
  ende();
})();
