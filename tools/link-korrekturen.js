// Korrekturen veralteter Links aus amtlichen Rohdaten (tools/link-korrekturen.json), angewendet beim Erzeugen der App-Daten
// (tools/build-behoerden-pvog.js, tools/build-beratung.js), damit eine geprüfte Korrektur einen Neuabruf überlebt.
// korrigiere(url): neue Adresse, '' (Link entfernen, neu = null) oder die unveränderte Adresse.
'use strict';
const fs = require('fs');
const path = require('path');
const DATEI = path.join(__dirname, 'link-korrekturen.json');
const liste = JSON.parse(fs.readFileSync(DATEI, 'utf8')).korrekturen;
const karte = new Map(liste.map((k) => [k.alt, k.neu]));
const benutzt = new Set();
function korrigiere(url) {
  if (!url || !karte.has(url)) return url;
  benutzt.add(url);
  return karte.get(url) || '';
}
module.exports = { korrigiere, liste, benutzt, DATEI };
