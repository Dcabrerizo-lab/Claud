// Rundfunkbeitrag an die Leistung koppeln (src/rules.js rundfunkKoppeln), Marke [rf-koppeln]. Auftrag David 25.12.2026.
// Quelle: § 4 RBeitrStV (docs/gesetze-stand.json, Abruf 03.12.2026). Aufruf: node test/test-rundfunk-koppeln.js
'use strict';
const fs = require('fs'), path = require('path'), R = require('../src/rules.js'), { zufall } = require('./fragen-lauf.js');
let n = 0, rot = 0; const ck = (t, ok, x) => { n++; if (!ok) { rot++; console.log('FAIL [rf-koppeln] ' + t + (x === undefined ? '' : ' -> ' + JSON.stringify(x).slice(0, 400))); } };
const B = { adults: 1, kids: 0, vermoegen: 1000, miete: 450, bezug: {} }, ALT = Object.assign({}, B, { alter: true, ek1Art: 'rente', art1: 'rente', brutto: 700, netto: 650 });
const lauf = (s) => { const m = {}; R.evaluate(s).results.forEach((r) => { m[r.id] = r; }); return m; }, ok = (r) => r.level === 'ja' || r.level === 'vielleicht';
{ const m = lauf(ALT); ck('Grundsicherung im Alter wahrscheinlich: Zeile dort, Rundfunk gekoppelt', m.gsa.level === 'ja' && m.gsa.rundfunk === 'rfk.mit' && m.rundfunk.an.includes('gsa'), [m.gsa.level, m.rundfunk]); ck('Wohngeld trägt keine Zeile', ok(m.wohngeld) && !m.wohngeld.rundfunk); }
{ const m = lauf(Object.assign({}, ALT, { mz: { RF: true }, gdb: '80', bhPerson: 'erwNach25' })); ck('Merkzeichen RF: eigene Karte mit Ermäßigung, keine Zeile', !m.rundfunk.an && m.rundfunk.level === 'vielleicht' && m.rundfunk.tx.some((x) => x[0] === 'rundfunk.rf') && !m.gsa.rundfunk, m.rundfunk); }
{ const m = lauf(Object.assign({}, B, { art1: 'ohne', brutto: 0, netto: 0, bezug: { grundsicherungsgeld: true } })); ck('Leistung läuft: eigene Karte „ja“', m.rundfunk.level === 'ja' && !m.rundfunk.an); }
{ const s = { ausbildung: 'ich', gebJahr: 2004, art1: 'lohn', brutto: 300, netto: 300, miete: 400, adults: 1, kids: 0, bezug: {} }, m = lauf(s), e = lauf(Object.assign({}, s, { miete: 0, wohnform: 'eltern' }));
  ck('BAföG in eigener Wohnung: Zeile', ok(m.bafoeg) && m.bafoeg.rundfunk === 'rfk.mit', m.bafoeg); ck('BAföG bei den Eltern: keine Zeile', !e.bafoeg.rundfunk && !e.bab.rundfunk); }
// Zufall: nur befreiende Leistungen, immer sichtbar; gekoppelt genau dann, wenn eine Zeile da ist
const BEFREIT = ['ggeld', 'gsa', 'hlu', 'asylblg', 'hzp', 'blh', 'bafoeg', 'bab'], z = zufall(4711), falsch = []; let mit = 0, eigen = 0;
for (let i = 0; i < 1500; i++) {
  const a = z.aus(['lohn', 'rente', 'alg', 'ohne']), bt = z.aus([0, 300, 800, 1400, 2500]), s = { adults: z.aus([1, 1, 2]), kids: z.aus([0, 0, 1, 3]), ek1Art: a, art1: a, brutto: bt * 1.2, netto: bt, miete: z.aus([0, 400, 800]), vermoegen: z.aus([0, 5000, 90000]), alter: z() < 0.3, ausbildung: z.aus(['', '', 'ich', 'kind']), wohnform: z.aus(['', '', 'eltern', 'heim']), blind: z.aus(['', '', 'blind']), bhPerson: z.aus(['', 'minder', 'erwVor25', 'erwNach25']), pflegegrad: z.aus(['', '', '3']), aufenthalt: z.aus(['', '', '', 'asyl']), mz: z() < 0.15 ? { RF: true } : {}, bezug: z.aus([{}, {}, { wohngeld: true }, { grundsicherungsgeld: true }, { sozialamt: true }]) };
  const m = lauf(s), zeilen = Object.values(m).filter((r) => r.rundfunk), rf = m.rundfunk; if (rf.an) mit++; else if (ok(rf)) eigen++;
  if (zeilen.some((r) => !BEFREIT.includes(r.id) || !ok(r)) || zeilen.map((r) => r.id).sort().join() !== (rf.an || []).slice().sort().join() || (rf.an && (rf.level !== 'vielleicht' || (s.mz || {}).RF)) || (rf.level === 'nein' && zeilen.length) || (s.bezug.grundsicherungsgeld && rf.an) || ((s.mz || {}).RF && rf.level === 'vielleicht' && !rf.tx.some((x) => x[0] === 'rundfunk.rf')) || (s.bhPerson === 'minder' && (m.hzp.rundfunk || m.blh.rundfunk))) falsch.push(s);
}
ck('Zufall: Zeile nur an befreienden, sichtbaren Leistungen', !falsch.length, falsch[0]); ck('Zufall trifft beide Fälle', mit > 100 && eigen > 100, [mit, eigen]);
{ const d = path.join(__dirname, '..', 'src', 'lang', 'ergebnis'), l = fs.readdirSync(d), leer = l.filter((f) => { const t = JSON.parse(fs.readFileSync(path.join(d, f), 'utf8')); return !['rfk.mit', 'rfk.knapp', 'rfk.knopf'].every((k) => t[k]) || !/Rundfunkbeitrag/.test(t['rfk.mit']) || t['rfk.knapp'].indexOf(t['rfk.mit']) !== 0; }); ck('Texte in allen 13 Sprachen', l.length === 13 && !leer.length, leer); }
console.log(rot ? rot + ' von ' + n + ' Prüfungen FEHLGESCHLAGEN (rf-koppeln)' : 'Rundfunk koppeln: alle ' + n + ' Prüfungen bestanden'); process.exit(rot ? 1 : 0);
