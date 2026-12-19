// [haenger] Ein hängender Test darf nicht als grün gelten (test/haenger.js, vorgeschaltet in tools/tests.js und den Mutationswerkzeugen).
'use strict';
const { spawnSync } = require('child_process');
const fs = require('fs'), path = require('path');
const vor = path.join(__dirname, 'haenger.js');
const lauf = (code) => spawnSync(process.execPath, ['-r', vor, '-e', code], { encoding: 'utf8' }).status;
const F = [
  ['wartet auf ein Versprechen, das nie kommt', '(async () => { await new Promise(() => {}); console.log("Test bestanden"); process.exit(0); })()', 1],
  ['meldet einen Fehler und hängt dann', '(async () => { console.log("FAIL x"); await new Promise(() => {}); process.exit(1); })()', 1],
  ['meldet Zwischenschritte und hängt dann', '(async () => { console.log("Teil 1 bestanden"); console.log("2. Schritt läuft ok"); await new Promise(() => {}); })()', 1],
  ['endet mit „nicht in Ordnung“', 'console.log("FEHLER: nicht in Ordnung")', 1],
  ['endet von selbst mit Ergebnis', 'setTimeout(() => console.log("Test bestanden: 3 Prüfungen"), 5)', 0],
  ['endet mit process.exit(0)', 'process.exit(0)', 0], ['endet mit process.exit(3)', 'console.log("OK"); process.exit(3)', 3], ['setzt exitCode', 'process.exitCode = 4', 4]
];
let fehler = 0;
for (const [was, code, soll] of F) { const ist = lauf(code); if (ist !== soll) { fehler++; console.log('FEHLER [haenger] ' + was + ': Rückgabe ' + ist + ', erwartet ' + soll); } }
for (const w of ['tests.js', 'mutation-ablaeufe.js', 'mutation-schnell.js']) if (!/haenger\.js/.test(fs.readFileSync(path.join(__dirname, '..', 'tools', w), 'utf8'))) { fehler++; console.log('FEHLER [haenger] tools/' + w + ' schaltet test/haenger.js nicht vor'); }
console.log(fehler ? fehler + ' fehlgeschlagen' : 'OK: [haenger] ' + (F.length + 3) + ' Prüfungen bestanden');
process.exit(fehler ? 1 : 0);
