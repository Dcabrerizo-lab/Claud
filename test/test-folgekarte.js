// Folgekarte [folgekarte] (Fund 18.12.2026): „Bildung und Teilhabe“ folgt aus Wohngeld, Kinderzuschlag, Grundsicherungsgeld oder Hilfe zum
// Lebensunterhalt (§ 6b BKGG, § 28 SGB II, § 34 SGB XII). Fehlte eine Angabe (z. B. Vermögen), standen diese Karten auf „möglich“,
// das Bildungspaket aber auf „bekommst du“. Regel: Keine Folgekarte sagt mehr zu als ihre Grundlage.
'use strict';
const Rules = require('../src/rules.js');
const { zufall } = require('./zufall.js');
const SEED = Number(process.env.ZUFALL_SEED) || 20261218;
let n = 0, fails = 0;
const ck = (name, c, x) => { n++; if (!c) { fails++; console.log('FAIL [folgekarte]', name, x === undefined ? '' : JSON.stringify(x)); } };
const karten = (s) => { const r = Rules.evaluate(s).results; return (id) => r.find((x) => x.id === id) || { level: 'nein', tx: [] }; };
const familie = { adults: 1, kids: 2, kidsU6: 1, kids14: 0, young: 0, gebJahr: 1985, miete: 700, mietstufe: '4', art1: 'lohn', brutto: 1500, netto: 1200, vermoegen: 3000, bezug: {}, heute: 2026.96 };
const voll = karten(familie), ohneV = karten(Object.assign({}, familie, { vermoegen: '' })), ohneM = karten(Object.assign({}, familie, { miete: '' }));
ck('Gegenprobe: alles angegeben, Wohngeld „ja“ → Bildungspaket „ja“', voll('wohngeld').level === 'ja' && voll('but').level === 'ja', [voll('wohngeld').level, voll('but').level]);
ck('Vermögen fehlt: Bildungspaket nur „möglich“', ohneV('wohngeld').level === 'vielleicht' && ohneV('but').level === 'vielleicht', [ohneV('wohngeld').level, ohneV('but').level]);
ck('Miete fehlt: Bildungspaket nur „möglich“', ohneM('wohngeld').level === 'vielleicht' && ohneM('but').level === 'vielleicht', [ohneM('wohngeld').level, ohneM('but').level]);
ck('Bezug angekreuzt: „ja“ auch ohne Vermögen', karten(Object.assign({}, familie, { vermoegen: '', bezug: { wohngeld: true } }))('but').level === 'ja');
for (const [name, x] of [['Haushalt mit Verwandten', { hhAndere: 'verwandte' }], ['Lebensversicherung', { vermLV: 120000 }]]) { // spätere Herabstufung (Prüfer-Fund #387)
  const k = karten(Object.assign({}, familie, x));
  ck(name + ': Grundlage nur „möglich“ → Bildungspaket nur „möglich“', k('wohngeld').level === 'vielleicht' && k('but').level === 'vielleicht', [k('wohngeld').level, k('but').level]);
}
const hoch = karten(Object.assign({}, familie, { brutto: 3800, netto: 2500, miete: '' }));
ck('Miete fehlt, höheres Einkommen: Bildungspaket nicht „nein“, solange Wohngeld „möglich“ ist', hoch('wohngeld').level === 'vielleicht' && hoch('but').level === 'vielleicht', [hoch('wohngeld').level, hoch('but').level]);
ck('Miete fehlt, höheres Einkommen: Rundfunkbeitrag nicht „nein“, solange Grundsicherungsgeld „möglich“ ist', hoch('ggeld').level === 'vielleicht' && hoch('rundfunk').level !== 'nein', [hoch('ggeld').level, hoch('rundfunk').level]);
// Ganze Fehlerart: zufällige Haushalte mit Lücken
const rnd = zufall(SEED), pick = (a) => a[Math.floor(rnd() * a.length)];
const GRUND = ['wohngeld', 'kiz', 'ggeld', 'hlu'];
let folgt = 0, offen = 0;
const falsch = [];
for (let i = 0; i < 6000; i++) {
  const kids = pick([1, 2, 3]);
  const s = { adults: pick([1, 2]), kids, kidsU6: pick([0, 1]), kids14: 0, young: pick([0, 0, 1]), gebJahr: pick(['', 1955, 1985]), miete: pick(['', 400, 900]), mietstufe: pick(['', '2', '4']),
    art1: pick(['lohn', 'rente', 'alg', 'ohne']), brutto: pick(['', 0, 900, 1800, 2800]), netto: pick(['', 0, 700, 1300, 2000]), vermoegen: pick(['', 0, 5000]), hhAndere: pick(['', '', 'verwandte']), vermLV: pick(['', '', 120000]), bezug: {}, heute: 2026.96 };
  const k = karten(s), b = k('but');
  if (b.level === 'ja') folgt++; else if (b.level === 'vielleicht') offen++;
  // „ja“ nur, wenn eine Grundlage „ja“ ist oder allein der Weg offen ist (Bildungspaket gibt es auf beiden Wegen) – nie wegen einer fehlenden Angabe
  if (b.level === 'ja' && !GRUND.some((id) => k(id).level === 'ja' || (k(id).level === 'vielleicht' && k(id).tx.some((z) => /^(weg\.unklar$|wohngeld\.verzicht)/.test(z[0])) && !k(id).tx.some((z) => /^fehlt\.|lvUnsicher|verwandte/.test(z[0]))))) falsch.push(s);
}
ck('Zufallshaushalte: beide Einstufungen kommen vor', folgt > 100 && offen > 200, { folgt, offen });
ck('Bildungspaket nie „bekommst du“, wenn jede Grundlage nur wegen fehlender Angaben „möglich“ ist', !falsch.length, { anzahl: falsch.length, beispiel: falsch[0], wiederholen: 'ZUFALL_SEED=' + SEED });
console.log(fails ? fails + ' von ' + n + ' Prüfungen rot' : 'Folgekarte: alle ' + n + ' Prüfungen grün');
process.exit(fails ? 1 : 0);
