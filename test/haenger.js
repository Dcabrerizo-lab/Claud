// Vorgeschaltet bei jedem Test (node -r ./test/haenger.js …; tools/tests.js, tools/mutation-ablaeufe.js, tools/mutation-schnell.js).
// Fehlerart „hängender Test gilt als grün“ (Fund 19.12.2026): Wartet ein Test auf ein Versprechen, das nie kommt, hat Node nichts mehr zu tun
// und beendet sich still mit Rückgabe 0. Deshalb: Endet ein Test von selbst (ohne process.exit) und hat bis dahin kein Ergebnis gemeldet
// („bestanden“, „OK“ …), ist er rot. Ein Ende mit process.exit(…) oder gesetztem process.exitCode bleibt unverändert.
'use strict';
const ERGEBNIS = /bestanden|\bOK\b|\bok\b|grün|in Ordnung|keine Fehler|0 Fehler|\bstimmen\b|passen zu|rechnen gleich|: alle /;
let gemeldet = false;
for (const strom of [process.stdout, process.stderr]) {
  const echt = strom.write;
  strom.write = function (text) { if (!gemeldet && ERGEBNIS.test(String(text))) gemeldet = true; return echt.apply(this, arguments); };
}
process.on('beforeExit', () => {
  if (gemeldet || process.exitCode) return;
  console.log('FEHLER [haenger] Test endet ohne Ergebnis: wartet auf etwas, das nie kommt (oder meldet sein Ergebnis nicht): ' + process.argv[1]);
  process.exit(1);
});
