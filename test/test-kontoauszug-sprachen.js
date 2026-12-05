// Übersetzungen „Werte vom Kontoauszug übernehmen“ (src/lang/kontoauszug/<Sprache>.json, Schlüssel kto.ui.* und kto.art.*).
// Deutsch und Einfache Sprache stehen im Modul selbst (src/kontoauszug.js UI/ARTEN); Liste: Kontoauszug.texte().
//  - jede der 12 Sprachen hat jeden Schlüssel, keinen überzähligen, keinen leeren, keinen unveränderten deutschen Satz
//  - Zahlen und Platzhalter genau wie im Deutschen (test/hilf-zahlen.js)
//  - Leistungs- und Stellennamen stehen zusätzlich deutsch da (so stehen sie auf dem Kontoauszug), z. B. „child benefit (Kindergeld)“
//  - Feldnamen des Checks in Anführungszeichen wie in der App-Sprache (ek.netto, lg.bezug, cb.unterhalt, miete.label)
//  - Persisch, Dari, Paschtu: höfliche Anrede (kein تو / ستا)
//  - Stand des Deutschen (_de-stand.json): Ändert jemand den deutschen Text, schlägt der Test fehl, bis die Übersetzungen nachgezogen sind
//    und der Stand neu geschrieben ist (node test/test-kontoauszug-sprachen.js --stand)
// Aufruf: node test/test-kontoauszug-sprachen.js
'use strict';
const fs = require('fs'), path = require('path');
const { zahlen, platzhalter } = require('./hilf-zahlen.js');
const K = require(path.join(__dirname, '..', 'src', 'kontoauszug.js'));
const DIR = path.join(__dirname, '..', 'src', 'lang', 'kontoauszug');
const SPRACHEN = ['en', 'tr', 'ar', 'ru', 'uk', 'pl', 'ro', 'fr', 'fa-AF', 'fa', 'ps', 'so'];
let n = 0, fails = 0;
const ck = (name, c, x) => { n++; if (!c) { fails++; console.log('FAIL [kto-sprachen] ' + name, x === undefined ? '' : String(typeof x === 'string' ? x : JSON.stringify(x)).slice(0, 500)); } };

const DE = K.texte();
const keys = Object.keys(DE);
ck('Deutsche Liste vollständig (UI und Arten)', keys.length === Object.keys(K.UI).length + Object.keys(K.ARTEN).length && ['kto.ui.h', 'kto.ui.uvg', 'kto.ui.heizung', 'kto.art.kindergeld'].every((k) => k in DE), keys.length);
const STAND = path.join(DIR, '_de-stand.json');
if (process.argv.includes('--stand')) { fs.writeFileSync(STAND, JSON.stringify(Object.fromEntries(keys.map((k) => [k, DE[k][0]])), null, 1) + '\n'); console.log('Stand geschrieben: ' + STAND); }
const stand = fs.existsSync(STAND) ? JSON.parse(fs.readFileSync(STAND, 'utf8')) : {};
const neu = keys.filter((k) => stand[k] !== DE[k][0]).concat(Object.keys(stand).filter((k) => !(k in DE)));
ck('Deutsch unverändert seit der Übersetzung (sonst Übersetzungen nachziehen, dann --stand)', neu.length === 0, neu.slice(0, 10));
// Prüfung der Prüfung: ein geänderter deutscher Satz fällt auf
ck('Stand-Prüfung greift (geänderter Text wird erkannt)', stand['kto.ui.h'] === DE['kto.ui.h'][0] && stand['kto.ui.h'] !== DE['kto.ui.h'][0] + ' x');

// Deutsche Namen, die auf dem Kontoauszug stehen: kommen sie im Deutschen vor, müssen sie auch in der Übersetzung stehen
const NAMEN = ['Kindergeld', 'Kinderzuschlag', 'Wohngeld', 'Hausgeld', 'Unterhaltsvorschuss', 'Elterngeld', 'Krankengeld', 'Arbeitslosengeld', 'Grundsicherungsgeld',
  'Grundsicherung', 'Sozialhilfe', 'Waisenrente', 'Familienkasse', 'Jobcenter', 'Sozialamt', 'Agentur für Arbeit', 'SoLo', 'IBAN', 'PDF'];
const namen = (s) => NAMEN.filter((x) => String(s).includes(x));
// Feldnamen des Checks (Text in der App-Sprache aus src/lang/<Sprache>.json)
const FELD = { 'kto.ui.netto': ['ek.netto'], 'kto.ui.haken': ['lg.bezug'], 'kto.ui.uvg': ['cb.unterhalt'], 'kto.ui.heizung': ['miete.label'] };

for (const l of SPRACHEN) {
  const f = path.join(DIR, l + '.json');
  if (!fs.existsSync(f)) { ck(l + ': Datei vorhanden', false, f); continue; }
  const L = JSON.parse(fs.readFileSync(f, 'utf8')), APP = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'src', 'lang', l + '.json'), 'utf8'));
  const fehlt = keys.filter((k) => typeof L[k] !== 'string' || !L[k].trim());
  const extra = Object.keys(L).filter((k) => !(k in DE));
  ck(l + ': alle ' + keys.length + ' Schlüssel vorhanden und nicht leer', fehlt.length === 0, fehlt.slice(0, 10));
  ck(l + ': keine überzähligen Schlüssel', extra.length === 0, extra);
  for (const k of keys) {
    if (typeof L[k] !== 'string') continue;
    const de = DE[k][0];
    if (/[a-zäöüß]{4} [a-zäöüß]{4}/.test(de)) ck(l + ' ' + k + ': übersetzt (nicht deutsch)', L[k] !== de, L[k]);
    ck(l + ' ' + k + ': Zahlen wie im Deutschen', zahlen(de) === zahlen(L[k]), 'de [' + zahlen(de) + '] ' + l + ' [' + zahlen(L[k]) + '] ' + L[k]);
    ck(l + ' ' + k + ': Platzhalter wie im Deutschen', platzhalter(de) === platzhalter(L[k]), L[k]);
    const fehlen = namen(de).filter((x) => !L[k].includes(x));
    ck(l + ' ' + k + ': deutsche Namen bleiben (' + namen(de).join(', ') + ')', fehlen.length === 0, fehlen.join(', ') + ' | ' + L[k]);
    (FELD[k] || []).forEach((a) => { const feld = String(APP[a] || '').split(' (')[0]; ck(l + ' ' + k + ': Feldname wie in der App „' + feld + '“', !!feld && L[k].includes(feld), L[k]); });
  }
  if (['fa', 'fa-AF'].includes(l)) {
    const du = keys.filter((k) => /(^|[\s«(])(تو|تُو)([\s.،!?»)]|$)/.test(L[k] || ''));
    ck(l + ': höfliche Anrede (شما), kein تو', du.length === 0, du.slice(0, 5));
  }
  if (l === 'ps') {
    const du = keys.filter((k) => /(^|[\s«(])ستا([\s.،!?»)]|$)/.test(L[k] || ''));
    ck('ps: höfliche Anrede (تاسو/ستاسو), kein ستا', du.length === 0, du.slice(0, 5));
  }
}
console.log(fails ? fails + ' von ' + n + ' Prüfungen fehlgeschlagen' : 'Kontoauszug-Sprachen: alle ' + n + ' Prüfungen bestanden');
process.exit(fails ? 1 : 0);
