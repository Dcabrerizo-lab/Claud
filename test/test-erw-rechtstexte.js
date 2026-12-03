// Rechtstexte der Prüfungen (Fable-Prüfung 03.12.2026), Quellen gesetze-im-internet.de, abgerufen 03.12.2026:
// § 2 Nr. 15 BetrKV / § 230 Abs. 4 TKG (Kabel-TV), § 6a Abs. 7 und 8 BKGG (Bemessungszeitraum Kinderzuschlag).
'use strict';
const fs = require('fs');
const path = require('path');
const NK = require('../erweiterungen/nebenkosten.js');
let n = 0, fails = 0;
const ck = (name, c, x) => { n++; if (!c) { fails++; console.log('FAIL', name, x === undefined ? '' : x); } };
const lies = (p) => fs.readFileSync(path.join(__dirname, '..', p), 'utf8');

const kab = NK.einordnen('Kabelfernsehen');
ck('[erw-rechtstexte] Kabel-TV: nicht umlagefähig, Betriebsstrom bleibt, Anlagen vor 1.12.2021', kab.status === 'nicht' && /1\.7\.2024/.test(kab.grund) && /Betriebsstrom/.test(kab.grund) && /1\.12\.2021/.test(kab.grund) && /§ 230 Abs\. 4 TKG/.test(kab.grund), kab);
const quellen = [lies('erweiterungen/bescheid-kiz.js'), lies('erweiterungen/vorschau.html'), lies('src/lang/einfach/brief/brief.json'), lies('src/lang/sie/brief/brief.json')].join('\n');
ck('[erw-rechtstexte] Kinderzuschlag: kein „sechs Monate vor dem Antrag“ mehr', !/(sechs|6) Monaten? vor dem Antrag/.test(quellen));
ck('[erw-rechtstexte] Kinderzuschlag: Bewilligungszeitraum genannt', /vor Beginn des Bewilligungszeitraums \(§ 6a Abs\. 8 BKGG\)/.test(lies('erweiterungen/bescheid-kiz.js')));
console.log(fails ? '\n' + fails + ' von ' + n + ' FEHLGESCHLAGEN' : 'Rechtstexte der Prüfungen: alle ' + n + ' Prüfungen bestanden');
process.exit(fails ? 1 : 0);
