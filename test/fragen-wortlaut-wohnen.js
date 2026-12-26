// Fälle mit eigenem Text für die Wortlaut-Prüfung der Tabellen Wohngeld, Wohnberechtigungsschein, Rundfunkbeitrag (test/fragen-lauf.js, wortlaut). Liste: test/fragen-wortlaut-wohnen.json
'use strict';
const LISTE = require('./fragen-wortlaut-wohnen.json'), TAG = '2026-12-25';
const akte = (m) => Object.assign({ v: 1, wg: {}, wbs: { entbindung: '20.12.2026' }, rf: {}, personen: [{ id: 'p1', rolle: 'ich', vor: 'Mira', geb: '04.05.1980', jn: {} }, { id: 'p2', rolle: 'partner', vor: 'Jan', geb: '01.02.1981', jn: {} }, { id: 'p3', rolle: 'kind', vor: 'Leo', geb: '01.02.2015', jn: {} }, { id: 'p4', rolle: 'andere', vor: 'Olga', geb: '01.02.1950', jn: {} }] }, m);
const k = (id, i, land, grund, m) => { const a = akte(m); return { a, tag: TAG, land, i, p: i == null ? null : a.personen[i], x: { id, grund }, name: i == null ? '' : a.personen[i].vor, namen: (j) => a.personen[j].vor, eintrag: {} }; };
const alle = (laender) => (id) => laender.flatMap((land) => [0, 1, 2, 3].flatMap((i) => ['', 'widerspruch', 'veraltet'].map((g) => k(id, i, land, g))));
const kontexte = {
  wohngeld: (id) => alle(['NW', 'BY', 'ST'])(id).concat(alle(['NW'])(id).map((x) => { x.a.wg = { art: 'eigentum', eLage: 'wohnung', eNutzung: ['mit'], nichtHaushalt: 'nein' }; return x; }), alle(['NW'])(id).map((x) => { x.a.wg = { art: 'miete', ichBin: 'eigenesMfh', schonDa: 'nein' }; return x; })), wbs: alle(['BE', 'BY', 'BB', 'BW', 'RP', 'NW']),
  rundfunk: (id) => ['p1', 'p2'].flatMap((wer) => ['', 'sperre'].map((g) => k(id, null, '', g, { rf: { wer, grund: 'verzicht' } })))
};
module.exports = { liste: (antrag) => LISTE[antrag], kontexte };
