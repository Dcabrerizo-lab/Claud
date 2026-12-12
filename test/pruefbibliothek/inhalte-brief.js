// Prüfbibliothek Inhalte – Brief lesen: Lücken neben test/erweiterungen/test-brief-briefe.js (Datumsformate B, Musterbriefe) schließen
// (Auftrag David 12.12.2026; Verkaufsreife Start 02.12.2026: „Briefe ohne Bescheid fälschlich als Bescheid“, „Briefdatum-Formate“).
//  1. [pb-brief-datum] weitere Schreibweisen des Briefdatums: ohne führende Null, Monat abgekürzt, Wochentag davor, „den …“, zweistellige Jahreszahl
//  2. [pb-brief-art] Briefe ohne Entscheidung (Anhörung, Mitwirkung, Einladung, Erinnerung an den Weiterbewilligungsantrag) – auch wenn sie
//     „Bescheid vom …“ erwähnen – sind kein Bescheid: keine Widerspruchsfrist
// Aufruf: node test/pruefbibliothek/inhalte-brief.js
'use strict';
const path = require('path');
const G = require('./inhalte-gemeinsam.js');
const L = require(path.join(G.WURZEL, 'erweiterungen', 'brief-lesen.js'));
const { pruefe, ende } = G.sammler('pb-brief');

const kopf = (z) => 'Jobcenter Erlangen-Höchstadt\nMusterstraße 1\n91052 Erlangen\n' + z + '\n';
const D = [
  ['1.12.2026', 'Datum: 1.12.2026'],
  ['1.12.26', 'Datum: 1.12.26'],
  ['Wochentag', 'Erlangen, Dienstag, 1. Dezember 2026'],
  ['„den …“', 'Erlangen, den 01.12.2026'],
  ['Monat abgekürzt „1. Dez. 2026“', 'Datum: 1. Dez. 2026'],
  ['Monat abgekürzt ohne Punkt „01. Dez 2026“', 'Datum: 01. Dez 2026'],
  ['Großbuchstaben „1. DEZEMBER 2026“', 'Erlangen, 1. DEZEMBER 2026'],
  ['Wochentag und Monat abgekürzt', 'Dienstag, 1. Dez. 2026'],
  ['Wochentag abgekürzt nach „Datum:“', 'Datum: Di., 01.12.2026'],
  ['Ort, Wochentag, zweistelliges Jahr', 'Erlangen, Di, 01.12.26'],
  ['„Sept.“-Form (anderer Monat)', 'Datum: 1. Sept. 2026', '2026-09-01'],
  ['„Mrz“-Form (anderer Monat)', 'Datum: 1. Mrz 2026', '2026-03-01']
];
const fD = [];
for (const [name, zeile, soll = '2026-12-01'] of D) { const r = L.lies(kopf(zeile) + 'Bescheid\nSehr geehrte Frau Muster,', 'jc').datum; if (r !== soll) fD.push(`${name}: „${zeile}“ → ${r}`); }
// Abgekürzter Monat auch in Fristen („bis zum 15. Dez. 2026“), und kein Wochentag macht aus einem Zeitraum ein Briefdatum
{
  const f = L.frist(kopf('Datum: 01.12.2026') + 'Bitte reichen Sie die Unterlagen bis zum 15. Dez. 2026 ein.');
  if (!f || (f.frist || f) !== '15.12.2026') fD.push('Frist „bis zum 15. Dez. 2026“ → ' + JSON.stringify(f));
  const z = L.lies(kopf('Bewilligungszeitraum: Montag, 01.12.2026 bis 31.05.2027') + 'Bescheid\nSehr geehrte Frau Muster,', 'jc').datum;
  if (z) fD.push('Zeitraum mit Wochentag als Briefdatum gelesen → ' + z);
}
pruefe('datum', `[pb-brief-datum] Briefdatum in ${D.length} weiteren Schreibweisen erkannt (1. Dezember 2026)`, fD);

const A = [
  ['Anhörung § 24 SGB X mit Verweis auf Bescheid', 'Anhörung nach § 24 SGB X\nSehr geehrte Frau Muster,\nmit Bescheid vom 01.10.2026 haben wir Ihnen Leistungen bewilligt. Wir beabsichtigen, die Entscheidung aufzuheben. Sie haben Gelegenheit, sich bis zum 15.12.2026 zu äußern.'],
  ['Mitwirkung §§ 60, 66 SGB I', 'Aufforderung zur Mitwirkung\nSehr geehrte Frau Muster,\nbitte reichen Sie die Kontoauszüge bis zum 15.12.2026 ein (§§ 60, 66 SGB I). Sonst können wir die Leistung versagen.'],
  ['Einladung Meldetermin § 59 SGB II', 'Einladung\nSehr geehrte Frau Muster,\nbitte kommen Sie am 15.12.2026 um 9:00 Uhr in das Jobcenter (§ 59 SGB II i. V. m. § 309 SGB III).'],
  ['Erinnerung Weiterbewilligungsantrag', 'Erinnerung: Ihr Bewilligungszeitraum endet\nSehr geehrte Frau Muster,\nIhr Bewilligungsbescheid läuft am 31.12.2026 aus. Bitte stellen Sie den Weiterbewilligungsantrag bis zum 15.12.2026.']
];
const fA = [];
for (const [name, text] of A) {
  const e = L.erkenne(kopf('Datum: 01.12.2026') + text);
  if (e.bescheid || !L.OHNE_BESCHEID.includes(e.art)) fA.push(`${name}: art=${e.art}, bescheid=${!!e.bescheid}`);
}
pruefe('art', `[pb-brief-art] ${A.length} Briefe ohne Entscheidung sind kein Bescheid (keine Widerspruchsfrist)`, fA);
ende('Brief lesen');
