// Vorgeschaltet bei jedem Test (node -r ./test/haenger.js …; tools/tests.js, tools/mutation-ablaeufe.js, tools/mutation-schnell.js).
// Fehlerart „hängender Test gilt als grün“ (Fund 19.12.2026): Wartet ein Test auf ein Versprechen, das nie kommt, hat Node nichts mehr zu tun
// und beendet sich still mit Rückgabe 0. Deshalb: Endet ein Test von selbst (ohne process.exit) und hat bis dahin kein Ergebnis gemeldet
// („bestanden“, „OK“ …), ist er rot. Ein Ende mit process.exit(…) oder gesetztem process.exitCode bleibt unverändert.
'use strict';
// Tests der Bescheid-Prüfung in der einfachen Oberfläche: Prüfung nur im Test freischalten (test/pruefung-frei.js)
{ const F = require('./pruefung-frei.js'); if (F.LISTE.test(require('path').basename(process.argv[1] || ''))) F.an(); }
const ERGEBNIS = /bestanden|(\d+)\/\1 .*\bok\b|alles ok|\bOK\b|grün|in Ordnung|keine Fehler|0 Fehler|\bstimmen\b|passen zu|rechnen gleich|: alle /;
let letzte = ''; // letzte nicht leere Zeile der Ausgabe: nur dort steht das Ergebnis (Zwischenzeilen „… ok“ zählen nicht)
for (const strom of [process.stdout, process.stderr]) {
  const echt = strom.write;
  strom.write = function (text) { const z = String(text).trim().split('\n').pop().trim(); if (z) letzte = z; return echt.apply(this, arguments); };
}
process.on('beforeExit', () => {
  if (process.exitCode || (ERGEBNIS.test(letzte) && !/FAIL|FEHLER|ROT|nicht (in Ordnung|bestanden)/.test(letzte))) return;
  console.log('FEHLER [haenger] Test endet ohne Ergebnis: wartet auf etwas, das nie kommt (oder meldet sein Ergebnis nicht): ' + process.argv[1]);
  process.exit(1);
});
