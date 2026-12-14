// Apple App Review: Notizen und Profi-Lizenz (gelber Fund Opus-Verkaufsreife 07.12.2026, behoben 10.12.2026)
//  - docs/APPLE-REVIEW-ANTWORT.md: Notizen-Block (zwischen den Linien) höchstens 4.000 Zeichen (Feldgrenze App Store Connect),
//    Version = package.json, Abschnitt zur Profi-Lizenz nach 3.1.3(c)
//  - erweiterungen/profi.js: kein Anfrage-Link zur Profi-Lizenz auf irgendeiner Plattform (seit 13.12.2026; vorher nur auf dem iPhone ohne)
//  - Datenschutzerklärungen nennen die Profi-Lizenz
// Aufruf: node test/test-apple-notizen.js
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const ROOT = path.join(__dirname, '..');
const R = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
let fehler = 0, ok = 0;
const check = (name, bed, info) => { if (bed) ok++; else { fehler++; console.log('FEHLER: ' + name + (info !== undefined ? ' ' + JSON.stringify(info).slice(0, 300) : '')); } };

const doc = R('docs/APPLE-REVIEW-ANTWORT.md');
const teile = doc.split('\n---\n');
const notiz = (teile[1] || '').trim();
const version = require(path.join(ROOT, 'package.json')).version;
check('Notizen-Block zwischen zwei Linien gefunden', teile.length >= 3 && notiz.length > 1000, teile.length);
check('Notizen höchstens 4.000 Zeichen (App Store Connect)', notiz.length <= 4000, notiz.length);
check('Notizen nennen die App-Version ' + version, new RegExp('Version ' + version.replace(/\./g, '\\.') + ' \\(build \\d+\\)').test(notiz), notiz.slice(0, 120));
check('Notizen: Abschnitt Profi-Lizenz nach 3.1.3(c), Verkauf nur an Organisationen, keine Kauflinks in der App', /3\.1\.3\(c\)/.test(notiz) && /organisations?/.test(notiz) && /no prices, purchase links or calls to action/.test(notiz));

// profi.js: kein Anfrage-Link mehr auf keiner Plattform (Entscheidung David 13.12.2026: Ratsuchende sehen keine Werbung für Berater;
// löst auch die Frage nach Google Payments). Einlesen einer Lizenz bleibt möglich.
const code = R('erweiterungen/profi.js');
const api = (() => {
  const window = {};
  const ctx = { window, module: { exports: {} }, console, setTimeout, TextEncoder, TextDecoder, crypto: globalThis.crypto, atob, btoa };
  vm.createContext(ctx);
  vm.runInContext(code, ctx);
  return ctx.module.exports;
})();
check('profi.js: keine Funktion für einen Anfrage-Link', typeof api.kontaktLink === 'undefined' && !/mailto:/.test(code));
check('profi.js: Einlesen bleibt (einlesen, frei)', typeof api.einlesen === 'function' && typeof api.frei === 'function');

for (const f of ['datenschutz.html', 'datenschutz-ios.html']) {
  check(f + ': Abschnitt Profi-Lizenz (gespeichert auf dem Gerät, offline geprüft, keine Daten von Ratsuchenden)', /<strong>Profi-Lizenz<\/strong>/.test(R(f)) && /ohne Internet/.test(R(f)) && /keine Daten von Ratsuchenden/.test(R(f)));
}
console.log((fehler ? 'FEHLER' : 'OK') + ': [apple-notizen] ' + ok + ' Prüfungen bestanden, ' + fehler + ' Fehler (Notizen ' + notiz.length + ' Zeichen)');
process.exit(fehler ? 1 : 0);
