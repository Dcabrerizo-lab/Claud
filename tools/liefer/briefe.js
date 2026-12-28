// Erfundene Bescheide für die Reisen „bescheid“ und „gutachten“. Die richtigen Beträge sind hier von Hand gerechnet, nicht aus SoLo übernommen.
// Haushalt PAAR (tools/liefer/personen.js), Grundsicherungsgeld im Dezember 2026, § 20 SGB II, Regelbedarfe 2026:
//   Regelbedarf 506 + 506 (Partner) + 390 (Emil, 6 bis 13) + 357 (Ida, bis 5) = 1.759
//   Unterkunft und Heizung 690 + 90 = 780
//   Lohn 1.100 brutto, 880 netto; Freibetrag § 11b Abs. 2 und 3 SGB II: 100 + 20 % von 420 (520 minus 100) = 84 + 30 % von 480 (1.000 minus 520) = 144 + 10 % von 100 (mit Kind bis 1.500) = 10 → 338; angerechnet 880 − 338 = 542
//   Kindergeld 2 × 259 = 518. Zahlbetrag 1.759 + 780 − 542 − 518 = 1.479
// Frist § 84 SGG, § 37 Abs. 2 SGB X: Bescheid vom 18.12.2026, Zugang am 4. Tag = 22.12.2026, ein Monat → 22.01.2027 (Freitag)
'use strict';
const fs = require('fs'), path = require('path'), eu = (n) => n.toLocaleString('de-DE', { minimumFractionDigits: 2 });
const RICHTIG = { regel: 1759, kalt: 690, heizung: 90, einkommen: 542, kindergeld: 518 }, zahl = (b) => b.regel + b.kalt + b.heizung - b.einkommen - b.kindergeld;
function jobcenter(b) {
  return ['Jobcenter Erfurt', 'Datum: 18.12.2026', 'BG-Nummer: 09999//0001234', 'Bescheid über Grundsicherungsgeld nach dem SGB II', 'Regelbedarfe zusammen ' + eu(b.regel), 'Kosten der Unterkunft und Heizung ' + eu(b.kalt + b.heizung), 'davon Miete mit Nebenkosten ' + eu(b.kalt), 'davon Heizkosten ' + eu(b.heizung), 'Anzurechnendes Kindergeld ' + eu(b.kindergeld), 'Zahlbetrag ' + eu(zahl(b)), 'Rechtsbehelfsbelehrung', 'Gegen diesen Bescheid kann innerhalb eines Monats nach Bekanntgabe Widerspruch erhoben werden.'].join('\n');
}
// abweichung: Zeilen, die SoLo nennen muss; alle anderen darf es nicht nennen (kein erfundener Grund)
const FAELLE = [
  { id: 'richtig', b: RICHTIG, abweichung: [] },
  { id: 'Miete gekürzt', b: Object.assign({}, RICHTIG, { kalt: 590 }), abweichung: ['Unterkunft und Heizung'] },
  { id: 'Heizung gekürzt', b: Object.assign({}, RICHTIG, { heizung: 50 }), abweichung: ['Unterkunft und Heizung'] },
  { id: 'Einkommen zu hoch', b: Object.assign({}, RICHTIG, { einkommen: 642 }), abweichung: ['Angerechnetes Einkommen'] }
];
// Pflegegutachten: § 15 SGB XI, Anlage 1 und 2, von Hand gerechnet im Kopf der Datei: 45 Punkte = Pflegegrad 2 (27 bis unter 47,5)
const GUT = () => fs.readFileSync(path.join(__dirname, '../../test/daten/liefer-briefe/pflegegutachten.txt'), 'utf8');
// Selbstversorgung mit 0 statt 20 gewichteten Punkten → 25 Punkte, Pflegegrad 1
const ZU_NIEDRIG = () => GUT().replace('Modul 4: 20,00', 'Modul 4: 0,00').replace('45,00 Punkte  ', '25,00 Punkte  ').replace(/ {2}45,00 Punkte/, '  25,00 Punkte').replace('☐ PG 1\n☒ Pflegegrad 2', '☒ PG 1\n☐ Pflegegrad 2');
// Brief an Helga Winter für die Reise „zweifaelle“: Nichts davon darf im anderen Fall auftauchen
const SOZIALAMT = 'Sozialamt der Stadt Nürnberg\nFrau Helga Winter\nRosengasse 12\n90402 Nürnberg\nAktenzeichen: 50-HW-7788\nDatum: 15.12.2026\nBescheid über Grundsicherung im Alter\nSehr geehrte Frau Winter,\nIhr Antrag wird abgelehnt.\nRechtsbehelfsbelehrung: Gegen diesen Bescheid kann innerhalb eines Monats nach Bekanntgabe Widerspruch erhoben werden.';
module.exports = { SOZIALAMT, FAELLE, RICHTIG, zahl, jobcenter, eu, GUT, ZU_NIEDRIG };
