// Übersetzungen der Ausfüllhilfe und von „PDF direkt ausfüllen“ (src/lang/ausfuellhilfe/<Sprache>.json, Schlüssel afh.*).
// Deutsch steht in den Modulen selbst (src/ausfuellhilfe-daten.js, src/ausfuellhilfe.js UI/WERTE, src/pdf-ausfuellen.js UI); Liste: Ausfuellhilfe.texte().
//  - jede der 12 Sprachen hat jeden Schlüssel, keinen überzähligen, keinen leeren, keinen unveränderten deutschen Satz
//  - Zahlen (auch Nr., Punkt, Fristen), §-Angaben und Platzhalter genau wie im Deutschen (test/hilf-zahlen.js)
//  - Vordruck-Kürzel (Anlage KDU, UH1, KiZ 1 …) und Adressen (jobcenter.digital, kiz-digital.de) bleiben stehen
//  - Persisch, Dari, Paschtu: höfliche Anrede (kein تو/ته als Anrede)
// Aufruf: node test/test-ausfuellhilfe-sprachen.js
'use strict';
const fs = require('fs'), path = require('path');
const { zahlen, platzhalter } = require('./hilf-zahlen.js');
const A = require(path.join(__dirname, '..', 'src', 'ausfuellhilfe.js'));
const P = require(path.join(__dirname, '..', 'src', 'pdf-ausfuellen.js'));
const DIR = path.join(__dirname, '..', 'src', 'lang', 'ausfuellhilfe');
const SPRACHEN = ['en', 'tr', 'ar', 'ru', 'uk', 'pl', 'ro', 'fr', 'fa-AF', 'fa', 'ps', 'so'];
let n = 0, fails = 0;
const ck = (name, c, x) => { n++; if (!c) { fails++; console.log('FAIL [afh-sprachen] ' + name, x === undefined ? '' : String(typeof x === 'string' ? x : JSON.stringify(x)).slice(0, 500)); } };

const DE = A.texte();
Object.keys(P.UI).forEach((k) => { DE['afh.pdf.' + k] = P.UI[k]; });
Object.keys(P.HINWEIS || {}).forEach((k) => { DE['afh.pdf.hw.' + k] = P.HINWEIS[k]; });
const keys = Object.keys(DE);
ck('Deutsche Liste vollständig (Oberfläche, Werte, PDF, 5 Anträge)', keys.length > 250 && ['afh.ui.h', 'afh.w.miete', 'afh.pdf.h', 'afh.ggeld.titel', 'afh.gsa.danach.fristen.was'].every((k) => k in DE), keys.length);
// Stand des Deutschen, nach dem übersetzt wurde (src/lang/ausfuellhilfe/_de-stand.json): Ändert jemand den deutschen Text, schlägt der Test fehl,
// bis die 12 Übersetzungen nachgezogen sind und der Stand neu geschrieben ist (node test/test-ausfuellhilfe-sprachen.js --stand).
const STAND = path.join(DIR, '_de-stand.json');
if (process.argv.includes('--stand')) { fs.writeFileSync(STAND, JSON.stringify(Object.fromEntries(keys.map((k) => [k, DE[k][0]])), null, 1) + '\n'); console.log('Stand geschrieben: ' + STAND); }
const stand = fs.existsSync(STAND) ? JSON.parse(fs.readFileSync(STAND, 'utf8')) : {};
const neu = keys.filter((k) => stand[k] !== DE[k][0]);
ck('Deutsch unverändert seit der Übersetzung (sonst Übersetzungen nachziehen, dann --stand)', neu.length === 0, neu.slice(0, 10));
const para = (s) => (String(s).match(/§+\s*\d+[a-z]?/g) || []).sort().join(' ');
const KUERZEL = /\b(?:Anlage [A-Z]{2,4}|UH[123]|KiZ \d(?:-[A-Za-z]+)?|jobcenter\.digital|kiz-digital\.de|BundID|IBAN|BAföG)\b/g;
const kuerzel = (s) => [...new Set(String(s).match(KUERZEL) || [])].sort().join(' ');

for (const l of SPRACHEN) {
  const f = path.join(DIR, l + '.json');
  if (!fs.existsSync(f)) { ck(l + ': Datei vorhanden', false, f); continue; }
  const L = JSON.parse(fs.readFileSync(f, 'utf8'));
  const fehlt = keys.filter((k) => typeof L[k] !== 'string' || !L[k].trim());
  const extra = Object.keys(L).filter((k) => !(k in DE));
  ck(l + ': alle ' + keys.length + ' Schlüssel vorhanden und nicht leer', fehlt.length === 0, fehlt.slice(0, 10));
  ck(l + ': keine überzähligen Schlüssel', extra.length === 0, extra);
  for (const k of keys) {
    if (typeof L[k] !== 'string') continue;
    const de = DE[k][0];
    if (/[a-zäöüß]{4} [a-zäöüß]{4}/.test(de)) ck(l + ' ' + k + ': übersetzt (nicht deutsch)', L[k] !== de, L[k]);
    ck(l + ' ' + k + ': Zahlen wie im Deutschen', zahlen(de) === zahlen(L[k]), 'de [' + zahlen(de) + '] ' + l + ' [' + zahlen(L[k]) + '] ' + L[k]);
    ck(l + ' ' + k + ': Paragrafen wie im Deutschen', para(de) === para(L[k]), L[k]);
    ck(l + ' ' + k + ': Platzhalter wie im Deutschen', platzhalter(de) === platzhalter(L[k]), L[k]);
    const kd = kuerzel(de), kl = kuerzel(L[k]);
    ck(l + ' ' + k + ': Vordruck-Kürzel und Adressen bleiben', kd.split(' ').filter(Boolean).every((x) => kl.split(' ').includes(x)), 'de [' + kd + '] ' + l + ' [' + kl + ']');
  }
  if (['fa', 'fa-AF'].includes(l)) {
    const du = keys.filter((k) => /(^|[\s«(])(تو|تُو)([\s.،!?»)]|$)/.test(L[k] || ''));
    ck(l + ': höfliche Anrede (شما), kein تو', du.length === 0, du.slice(0, 5));
  }
  if (l === 'ps') {
    // „ته“ ist im Paschtu auch die Nachstellung „zu/nach“ (nicht prüfbar); geprüft wird das vertrauliche Possessiv „ستا“
    const du = keys.filter((k) => /(^|[\s«(])ستا([\s.،!?»)]|$)/.test(L[k] || ''));
    ck('ps: höfliche Anrede (تاسو/ستاسو), kein ستا', du.length === 0, du.slice(0, 5));
  }
}
console.log(fails ? fails + ' von ' + n + ' Prüfungen fehlgeschlagen' : 'Ausfüllhilfe-Sprachen: alle ' + n + ' Prüfungen bestanden');
process.exit(fails ? 1 : 0);
