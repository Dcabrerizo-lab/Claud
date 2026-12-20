// Startgrenze 4 MB, bis 20.12.2026 3 MB (beim Start geparster Teil der Web-Datei bzw. index.html + js/ im App-Paket; Entscheidungen David 19.–21.11.2026 und 20.12.2026 „Können auch 4 MB sein“).
// Frühwarnung (Block B, Punkt 9, Übergabe 05.12.2026): Ab 98 % der Grenze gibt es eine deutlich sichtbare Warnung, aber keinen roten Test.
// In GitHub Actions als ::warning:: (gelb in der Zusammenfassung des Laufs), lokal als auffällige Zeile. Rot bleibt nur das Überschreiten.
// Aufruf in Tests: const SG = require('../tools/startgroesse.js'); SG.warnung(bytes, 'SoLo Web'); check('… unter 4 MB', SG.unterGrenze(bytes), SG.kb(bytes));
'use strict';
const GRENZE = 4 * 1024 * 1024;
const WARN_AB = 0.98;
const kb = (bytes) => (bytes / 1024).toFixed(0) + ' KB';
const anteil = (bytes) => bytes / GRENZE;
const unterGrenze = (bytes) => bytes < GRENZE;
// Gibt den Warntext zurück (oder null) und schreibt ihn auf die Konsole
function warnung(bytes, wo, aus) {
  if (!(anteil(bytes) >= WARN_AB) || !unterGrenze(bytes)) return null;
  const text = `Startgröße ${wo}: ${kb(bytes)} = ${(anteil(bytes) * 100).toFixed(1).replace('.', ',')} % der Grenze von 4 MB (Warnung ab 98 %). Bald wird der Test rot: Inhalte verkleinern oder nachladen.`;
  const schreib = aus || console.log;
  if (process.env.GITHUB_ACTIONS) schreib(`::warning title=Startgröße fast an der Grenze::${text}`);
  else schreib(`\n!!!!!!!! WARNUNG !!!!!!!! ${text}\n`);
  return text;
}
module.exports = { GRENZE, WARN_AB, kb, anteil, unterGrenze, warnung };
