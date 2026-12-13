// Fehlerart „falsches Briefdatum (Zeitraum-/Beginn-Datum)“ (Prüfrunde 3, 13.12.2026): Steht ein Datum allein in einer Zeile nach
// „Leistungen ab“, „Bewilligung für die Zeit“, „Beginn:“, „Zeitraum vom … bis“, „gültig ab“, darf es nie als Datum des Bescheids gelten –
// sonst rechnet SoLo die Widerspruchsfrist ab dem Leistungsbeginn (z. B. 11 Tage zu spät). Daten in der Zukunft sind nie das Briefdatum.
// Für mehrere Briefarten, als Text und so, wie die Foto-Erkennung Zeilen bricht (Datum allein in der Zeile, Infoblock in Spalten).
// Gegenprobe: das echte Briefdatum wird weiterhin gefunden. Aufruf: node test/test-briefdatum-zeitraum.js
'use strict';
global.BriefLesen = require('../erweiterungen/brief-lesen.js');
const BL = global.BriefLesen;
let n = 0, f = 0;
const ok = (name, c, info) => { n++; if (!c) { f++; console.log('FAIL', name, info !== undefined ? JSON.stringify(info) : ''); } };

const tag = (d) => { const x = new Date(Date.now() + d * 864e5); return [x.getDate(), x.getMonth() + 1, x.getFullYear()].map((v, i) => (i < 2 ? String(v).padStart(2, '0') : v)).join('.'); };
const iso = (s) => s.split('.').reverse().join('-');
const BRIEF = tag(-12), FRUEH = tag(-40), ZUKUNFT = tag(19), ENDE = tag(200);

const STELLEN = [
  ['jc', 'Jobcenter Musterstadt', 'Bescheid über Grundsicherungsgeld'],
  ['wg', 'Stadt Erlangen Wohngeldstelle', 'Wohngeldbescheid'],
  ['fk', 'Familienkasse Bayern Nord', 'Bescheid über Kinderzuschlag'],
  ['sa', 'Landratsamt Erlangen-Höchstadt Sozialamt', 'Bescheid über Grundsicherung im Alter'],
  ['pk', 'AOK Bayern Pflegekasse', 'Bescheid über Leistungen der Pflegeversicherung'],
  ['rv', 'Deutsche Rentenversicherung Nordbayern', 'Rentenbescheid'],
];
// Stichwort vor dem Datum (Zeile davor) – Beginn oder Zeitraum der Leistung
const STICH = ['Leistungen ab', 'Leistungen ab:', 'Bewilligung für die Zeit', 'Bewilligung für die Zeit vom', 'Beginn:', 'Leistungsbeginn:', 'Zeitraum', 'Zeitraum vom',
  'Änderung ab', 'Wohngeld ab', 'Kinderzuschlag ab', 'gültig ab', 'Rentenbeginn', 'für die Zeit vom'];

for (const [art, stelle, titel] of STELLEN) {
  for (const s of STICH) {
    for (const datum of [ZUKUNFT, FRUEH]) {
      // 1. ohne echtes Briefdatum: kein Datum (Feld bleibt leer, bitte eintragen)
      const ohne = `${stelle}\n${titel}\n${s}\n${datum}\nbis ${ENDE}\nRechtsbehelfsbelehrung`;
      ok(`${art} „${s}“ ${datum === ZUKUNFT ? 'Zukunft' : 'Vergangenheit'}: kein Briefdatum`, BL.lies(ohne, null).datum == null, BL.lies(ohne, null).datum);
      // 2. mit echtem Briefdatum im Kopf danach: das Briefdatum
      const mit = `${stelle}\n${s}\n${datum}\nMusterstadt, ${BRIEF}\n${titel}`;
      ok(`${art} „${s}“ vor dem Briefkopf: Briefdatum`, BL.lies(mit, null).datum === iso(BRIEF), BL.lies(mit, null).datum);
    }
  }
  // 3. Infoblock in Spalten (Foto/ML Kit): „Datum“, darunter erst der Beginn, dann nichts → leer
  const spalte = `${stelle}\nMein Zeichen\nDatum\nLeistungen ab\n${ZUKUNFT}\n${titel}`;
  ok(`${art} Spalte „Datum“ + „Leistungen ab“: kein Briefdatum`, BL.lies(spalte, null).datum == null, BL.lies(spalte, null).datum);
  // 4. Datum in der Zukunft allein im Kopf (ohne Stichwort, z. B. abgeschnittene Zeile): nie Briefdatum
  const zuk = `${stelle}\n${ZUKUNFT}\n${titel}`;
  ok(`${art} Zukunftsdatum allein im Kopf: kein Briefdatum`, BL.lies(zuk, null).datum == null, BL.lies(zuk, null).datum);
  // Gegenproben: echtes Briefdatum bleibt erkannt
  for (const [name, txt] of [
    ['Ort, Datum', `${stelle}\nMusterstadt, ${BRIEF}\n${titel}\nLeistungen ab ${ZUKUNFT}`],
    ['Ort, den Datum', `${stelle}\nErlangen, den ${BRIEF}\n${titel}`],
    ['Datum allein', `${stelle}\n${BRIEF}\n${titel}`],
    ['Datum:', `${stelle}\nDatum: ${BRIEF}\n${titel}\nBeginn:\n${ZUKUNFT}`],
    ['Spalten Zeichen/Datum', `${stelle}\nUnser Zeichen   Datum\n4125   ${BRIEF}\n${titel}`],
  ]) ok(`${art} Gegenprobe ${name}: Briefdatum`, BL.lies(txt, null).datum === iso(BRIEF), BL.lies(txt, null).datum);
}

console.log(f ? `[briefdatum-zeitraum] ${f} von ${n} Prüfungen FEHLGESCHLAGEN` : `[briefdatum-zeitraum] alle ${n} Prüfungen bestanden`);
process.exit(f ? 1 : 0);
