// Korrekturen veralteter Anschriften aus dem Portalverbund (tools/anschrift-korrekturen.json), angewendet beim Erzeugen der App-Daten
// (tools/build-behoerden-pvog.js), damit eine geprüfte Korrektur einen Neuabruf überlebt.
// korrigiere(name, anschrift): belegte neue Anschrift oder die unveränderte Anschrift.
'use strict';
const fs = require('fs');
const path = require('path');
const DATEI = path.join(__dirname, 'anschrift-korrekturen.json');
const liste = JSON.parse(fs.readFileSync(DATEI, 'utf8')).korrekturen;
const benutzt = new Set();
const gleich = (a, b) => Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((z, i) => String(z).trim() === b[i]);
function korrigiere(name, anschrift) {
  if (!Array.isArray(anschrift)) return anschrift;
  const k = liste.find((x) => String(name || '').indexOf(x.stelle) >= 0 && gleich(anschrift, x.alt));
  if (!k) return anschrift;
  benutzt.add(k.stelle + '|' + k.alt.join('|'));
  return k.neu.slice();
}
module.exports = { korrigiere, liste, benutzt, DATEI };
