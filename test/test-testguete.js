// Testgüte-Wächter [testguete] (Auftrag David 18.12.2026): keine Tests mit unkontrolliertem Zufall,
// keine neuen Stellen mit echtem Datum oder fester Wartezeit (Sperrklinke, tools/testguete.js).
'use strict';
const T = require('../tools/testguete.js');
const fs = require('fs'), path = require('path');
let n = 0, fails = 0;
const ck = (name, c, x) => { n++; if (!c) { fails++; console.log('FAIL [testguete]', name, x === undefined ? '' : JSON.stringify(x)); } };
// Der Wächter erkennt jede Art (Gegenprobe: eingebauter Fehler wird gefunden)
ck('Zufall erkannt', T.zaehlen('const x = Math.random();').zufall === 1); // testguete: ok Selbsttest des Wächters
ck('Generator mit kurzer Folge erkannt', T.zaehlen('s = (s * 1103515245 + 12345) % 2147483648;').kurzfolge === 1); // testguete: ok Selbsttest des Wächters
ck('gemeinsamer Generator ist erlaubt', T.zaehlen('s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff;').kurzfolge === 0); // testguete: ok Selbsttest des Wächters
ck('Generator mit kurzer Folge ist immer rot', T.pruefen({ 'a.js': { zufall: 0, kurzfolge: 1, datum: 0, warten: 0 } }, {}).fehler.length === 1);
ck('echtes Datum erkannt', T.zaehlen('const h = new Date();\nconst t = Date.now();').datum === 2); // testguete: ok Selbsttest des Wächters
ck('feste Wartezeit erkannt', T.zaehlen('await page.waitForTimeout(500);\nawait new Promise((r) => setTimeout(r, 1500));').warten === 2); // testguete: ok Selbsttest des Wächters
ck('festes Datum ist erlaubt', T.zaehlen("const h = new Date('2026-12-18');").datum === 0); // testguete: ok Selbsttest des Wächters
ck('kurzes Warten auf den nächsten Takt ist erlaubt', T.zaehlen('await new Promise((r) => setTimeout(r, 30));').warten === 0); // testguete: ok Selbsttest des Wächters
ck('Ausnahme mit Begründung zählt nicht', T.zaehlen('const t = Date.now(); // testguete: ok Laufzeitmessung').datum === 0); // testguete: ok Selbsttest des Wächters
ck('Kommentarzeile zählt nicht', T.zaehlen('// Math.random() wäre hier falsch').zufall === 0); // testguete: ok Selbsttest des Wächters
const basis = { 'a.js': { datum: 1, warten: 0 } };
ck('neue Stelle über der Basis ist rot', T.pruefen({ 'a.js': { zufall: 0, datum: 2, warten: 0 } }, basis).fehler.length === 1);
ck('neue Datei mit fester Wartezeit ist rot', T.pruefen({ 'b.js': { zufall: 0, datum: 0, warten: 1 } }, basis).fehler.length === 1);
ck('Zufall ist immer rot', T.pruefen({ 'a.js': { zufall: 1, datum: 1, warten: 0 } }, basis).fehler.length === 1);
ck('Stand gleich Basis ist grün', T.pruefen({ 'a.js': { zufall: 0, datum: 1, warten: 0 } }, basis).fehler.length === 0);
ck('weniger als Basis: grün mit Hinweis', (() => { const r = T.pruefen({}, basis); return r.fehler.length === 0 && r.hinweise.length === 1; })());
// Echter Stand der Testdateien
const b = JSON.parse(fs.readFileSync(path.join(__dirname, 'pruefbibliothek', 'testguete-basis.json'), 'utf8')).dateien;
const r = T.pruefen(T.stand(), b);
ck('alle Tests: kein unkontrollierter Zufall, keine neuen echten Daten/Wartezeiten', r.fehler.length === 0, r.fehler);
console.log(fails ? fails + ' von ' + n + ' Testgüte-Prüfungen rot' : 'Testgüte: alle ' + n + ' Prüfungen grün');
process.exit(fails ? 1 : 0);
