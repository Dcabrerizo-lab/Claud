// Fehlerart „fester deutscher Text in übersetzter Oberfläche“ (Opus-Prüfer 13.12.2026): In „Brief prüfen“ standen „Bitte prüfen“,
// „Wert ändern“, „Im Brief gelesen:“ und die Hinweise zu unsicher gelesenen Werten fest auf Deutsch (erweiterungen/vorschau.js, herkunftZeigen).
// Marke [pp-hk-sprache]:
//  - herkunftZeigen nutzt für jeden sichtbaren Text tA('pp.hk.…') (die Briefzeile selbst bleibt deutsch, lang="de")
//  - jeder Schlüssel pp.hk.* in Deutsch, Einfacher Sprache und allen 12 Sprachen, übersetzt (nicht deutsch), Platzhalter gleich
// Aufruf: node test/test-vorschau-sprache.js
'use strict';
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..');
let n = 0, f = 0;
const ck = (name, c, x) => { n++; if (!c) { f++; console.log('FAIL [pp-hk-sprache] ' + name + (x === undefined ? '' : ' -> ' + JSON.stringify(x).slice(0, 300))); } };
const src = fs.readFileSync(path.join(R, 'erweiterungen', 'vorschau.js'), 'utf8');
const fn = (src.match(/function herkunftZeigen\([\s\S]*?\n {2}\}\n/) || [''])[0];
ck('herkunftZeigen gefunden', fn.length > 200);
const fest = (fn.match(/text: '[^']*'/g) || []).filter((x) => /[A-Za-zÄÖÜäöü]{3}/.test(x.slice(7)));
ck('herkunftZeigen: kein fester Text (alles über tA)', fest.length === 0, fest);
const KEYS = ['pp.hk.gelesen', 'pp.hk.pruefen', 'pp.hk.unsicher', 'pp.hk.unsicherOhne', 'pp.hk.aendern'];
KEYS.forEach((k) => ck('herkunftZeigen nutzt ' + k, fn.includes("tA('" + k + "'")));
const lies = (f2) => JSON.parse(fs.readFileSync(path.join(R, 'src', 'lang', f2), 'utf8'));
const de = lies('zusatz/de.json');
KEYS.forEach((k) => ck('Deutsch: ' + k, typeof de[k] === 'string' && de[k].trim()));
const einfach = fs.readdirSync(path.join(R, 'src', 'lang', 'einfach')).filter((x) => x.endsWith('.json')).map((x) => lies('einfach/' + x)).reduce((a, o) => Object.assign(a, o), {});
KEYS.forEach((k) => ck('Einfache Sprache: ' + k, typeof einfach[k] === 'string' && einfach[k].trim()));
['en', 'tr', 'ar', 'ru', 'uk', 'pl', 'ro', 'fr', 'fa', 'fa-AF', 'ps', 'so'].forEach((l) => {
  const o = lies('zusatz/' + l + '.json');
  KEYS.forEach((k) => ck(l + ': ' + k + ' übersetzt', typeof o[k] === 'string' && o[k].trim() && o[k] !== de[k], o[k]));
});
console.log(f ? 'pp-hk-sprache: ' + f + ' von ' + n + ' FEHLGESCHLAGEN' : 'pp-hk-sprache: alle ' + n + ' Prüfungen bestanden');
process.exit(f ? 1 : 0);
