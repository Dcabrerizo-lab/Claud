// Ausfüllhilfe der Antragsmappe (src/formulare.js) in 12 Sprachen [mappe-texte] (Auftrag 26.12.2026: Hinweise mit Fristen standen nur auf Deutsch da).
// Alle Sätze, die Formulare.plan für viele Haushalte und jedes Bundesland liefert, haben in jeder Sprache eine ganze Übersetzung mit denselben Zahlen, Paragrafen und Formularnamen.
// Ein neuer Satz in src/formulare.js ohne Übersetzung macht den Test rot. Aufruf: node test/test-mappe-sprache.js
'use strict';
const fs = require('fs'), path = require('path'), SRC = path.join(__dirname, '..', 'src'), F = require(SRC + '/formulare.js'), S = require(SRC + '/antrag-sprache.js'), { SPRACHEN } = require('../tools/antrag-texte.js');
let n = 0, rot = 0; const ck = (t, ok, info) => { n++; if (!ok) { rot++; console.log('FAIL [mappe-texte] ' + t + (info === undefined ? '' : ' -> ' + JSON.stringify(info).slice(0, 900))); } };
const DE = JSON.parse(fs.readFileSync(SRC + '/lang/de.json', 'utf8')), LAENDER = ['', 'BW', 'BY', 'BE', 'BB', 'HB', 'HH', 'HE', 'MV', 'NI', 'NW', 'RP', 'SL', 'SN', 'ST', 'SH', 'TH'];
const ALLE = ['ggeld', 'kiz', 'wohngeld', 'kindergeld', 'kgBeh', 'gsa', 'hlu', 'wbs'].map((id) => ({ id, level: 'ja' }));
// Haushalte: jede Verzweigung in plan() mindestens einmal
const WAHL = { adults: [1, 2], kids: [0, 1, 2], young: [0, 1], miete: ['', 800], wohnart: ['', 'eigentum'], aufenthalt: ['', 'eu', 'human'] };
const DAZU = [{}, { schwanger: true, ernaehrung: true, hhAndere: 'verwandte', pflegegrad: '2', gdb: '50', uzBetrag: 200, ek1Art: 'lohn', ek1Brutto: 2000, ek2Art: 'selbst', ek2Brutto: 1500, kids14: 1 }, { ek1Art: 'selbst', ek1Brutto: 900 }, { ek1Art: 'rente', ek1Brutto: 1100 }];
const texte = new Set(); let titel = 0;
// [mappe-unterlagen] genaue Liste des Jobcenters: jede Verzweigung in unterlagen()
for (const kids of [0, 1]) for (const wohnart of ['', 'eigentum']) for (const miete of ['', 800]) for (const kiz of [0, 1]) for (const ek1Art of ['lohn', 'selbst', 'rente', 'alg', 'kg', 'eg']) for (const v of [0, 1]) F.unterlagen(Object.assign({ adults: 1, kids, miete, wohnart, ek1Art, bezug: { kiz, wohngeld: v, kindergeld: 1 } }, v ? { unterhalt: 100, uzBetrag: 5, autoWert: 9, vermoegen: 9, gdb: '50', ausbildung: 'ich', schwanger: 1 } : {})).forEach((x) => texte.add(x));
(function geh(s, k) { if (k.length) { WAHL[k[0]].forEach((v) => geh(Object.assign({}, s, { [k[0]]: v }), k.slice(1))); return; }
  LAENDER.forEach((bundesland) => DAZU.forEach((z) => F.plan(Object.assign({ bundesland }, s, z), {}, ALLE).forEach((f) => {
    (f.hilfe || []).forEach((x) => texte.add(x)); if (f.id === 'kg18') { texte.add(f.titel); titel++; } // die übrigen Titel sind amtliche Namen, dahinter steht die Leistung in der App-Sprache
    if (f.id === 'wbs' && !Object.values(DE).includes(f.warum)) texte.add(f.warum); // Sätze ohne eigenen Schlüssel fw.*
  }))); })({}, Object.keys(WAHL));
ck('viele verschiedene Sätze gefunden, auch die mit Fristen', texte.size > 100 && titel > 0 && ['nur für 6 Monate', 'ab dem Ersten des Monats', 'erst ab dem Monat des Antrags', 'ab dem Monat des Antrags'].every((x) => [...texte].some((s) => s.includes(x))), texte.size);
const zahlen = (s) => [...new Set(s.match(/\d+/g) || [])].sort().join(), NAMEN = /\bK(?:G|iZ) ?\d+\w*(?:-\w+)?|\bAnlage [A-Z]{2,}\d?\b|§ \d+[^)]*|Merkzeichen [A-Z]\b/g;
const STELLEN = /„[^“”]*[“”]|«[^»]*»|“[^”]*”|Bundeszentralamt für Steuern|Ministerium für [\p{L}, ]+|Senatorin für [\p{L}, ]+/gu, DEUTSCH = /(^|[\s(])(und|oder|für|mit|der|die|das|nicht|wenn|bei|ab|jede|jedes|Kind|Kinder|Person|Personen|Einkommen|Antrag|Monat|Monate)(?=[\s,;:.)]|$)/;
SPRACHEN.forEach((l) => {
  S.dazu(l, JSON.parse(fs.readFileSync(SRC + '/lang/antragsweg/' + l + '.json', 'utf8'))); const fehlt = [], halb = [], anders = [];
  texte.forEach((s) => { const u = S.uebersetze(l, s, {}); if (u === null || u === s) { fehlt.push(s); return; } if (DEUTSCH.test(u.replace(STELLEN, ''))) halb.push(u); if (zahlen(s) !== zahlen(u) || (s.match(NAMEN) || []).some((x) => !u.includes(x))) anders.push([s, u]); });
  ck(l + ': jeder Satz übersetzt', !fehlt.length, fehlt); ck(l + ': nichts halb deutsch', !halb.length, halb); ck(l + ': gleiche Zahlen, Paragrafen und Formularnamen', !anders.length, anders);
});
console.log(rot ? rot + ' von ' + n + ' Prüfungen FEHLGESCHLAGEN (mappe-texte)' : 'OK [mappe-texte]: ' + n + ' Prüfungen, ' + texte.size + ' Sätze in ' + SPRACHEN.length + ' Sprachen'); process.exit(rot ? 1 : 0);
