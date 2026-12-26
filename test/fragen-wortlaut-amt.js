// Fälle mit eigenem Text für die Wortlaut-Prüfung der Tabellen Sozialhilfe, Unterhaltsvorschuss, Bildung (test/fragen-lauf.js, wortlaut). Liste: test/fragen-wortlaut-amt.json
'use strict';
const S = require('../src/sozialhilfe-antrag.js'), LISTE = require('./fragen-wortlaut-amt.json'), TAG = '2026-12-25';
const akte = () => ({ v: 1, uvg: { eltern: { e1: { vor: 'Tim' } } }, personen: [{ rolle: 'ich', vor: 'Mira', jn: {}, gs: {} }, { rolle: 'partner', vor: 'Jan', jn: {}, gs: {} }, { rolle: 'kind', vor: 'Leo', geb: '01.02.2015', jn: {}, gs: {}, uvg: { status: 'beantragen', elternteil: 'e1' }, but: { sgb2: 'bewilligt', sgb12: 'bewilligt', asylblg: 'bewilligt', wohngeld: 'bewilligt', kiz: 'nein' } }, { rolle: 'andere', vor: 'Olga', jn: {}, gs: {} }] });
const k = (x, form) => { const a = akte(); return { a, tag: TAG, land: '', privat: null, x, form, i: x.person == null ? null : x.person, p: x.person == null ? null : a.personen[x.person], name: '', eintrag: { da: 'ja' } }; };
const ALLE = [].concat(...[S.FRAGEN, S.GELD, S.ABZUG, S.VERM, S.ENTHALTEN].map((l) => l.map((q) => q[0])));
const kontexte = {
  sozialhilfe: (id) => [].concat(...['H', 'SR', ''].map((form) => [0, 1, 2, 3].map((person) => k({ id, person, ids: ALLE }, form)))),
  unterhaltsvorschuss: (id) => [k({ id, person: 2 }), k({ id, bereich: 'ich' }), k({ id, bereich: 'elternteil', elternteil: 'e1' })],
  bildung: (id) => [k({ id, person: 2 }), k({ id })]
};
module.exports = { liste: (antrag) => LISTE[antrag], kontexte };
