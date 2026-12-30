// Testbescheide für test/test-kette-bescheid.js (erfundene Daten, Aufbau wie echte Bescheide; Prozesstest 13.12.2026, /home/claude/prozess/briefe).
// Datum relativ (vor 9 Tagen), damit die Widerspruchsfrist im Test nicht abläuft. Beträge je Posten frei wählbar: so entstehen Bescheide
// mit eingebauten Abweichungen (Miete gekürzt, Heizung gekürzt, Einkommen zu hoch, Regelbedarf falsch, Mehrbedarf vergessen, Kind fehlt).
'use strict';
const eu = (x) => x.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const c2 = (x) => Math.round(x * 100) / 100;
// KETTE_HEUTE (JJJJ-MM-TT): Tests mit fester Uhr in der App legen damit das Briefdatum (9 Tage vorher) fest, sonst liegt der Brief ab einem bestimmten Tag in der Zukunft (30.12.2026, test-p1-bescheid.js)
const HEUTE = process.env.KETTE_HEUTE ? new Date(process.env.KETTE_HEUTE + 'T10:00:00').getTime() : Date.now();
const vorTagen = (n) => { const d = new Date(HEUTE - n * 864e5); return { iso: d.toISOString().slice(0, 10), de: d.toISOString().slice(0, 10).split('-').reverse().join('.') }; };
const DATUM = vorTagen(9);
const RBB = 'Rechtsbehelfsbelehrung\nGegen diesen Bescheid kann innerhalb eines Monats nach Bekanntgabe Widerspruch erhoben werden.';

// Grundsicherungsgeld (Jobcenter). v = { regel, ae, gm (Miete ohne Heizung anerkannt), heiz, eink, kg }
function jc(v) {
  const kdu = c2(v.gm + v.heiz), ges = c2(v.regel + (v.ae || 0) + kdu), eg = c2(v.eink + v.kg), zahl = c2(ges - eg);
  return `Jobcenter Nürnberg-Stadt, Richard-Wagner-Platz 5, 90443 Nürnberg
Frau
Maria Beispiel
Clarsbacher Straße 67
90419 Nürnberg
BG-Nummer: 73514//0012345
Datum: ${DATUM.de}

Bewilligung von Leistungen zur Sicherung des Lebensunterhalts (Grundsicherungsgeld)

Sehr geehrte Frau Beispiel,
auf Ihren Antrag bewillige ich Ihnen Leistungen für die Zeit vom 01.11.2026 bis 31.10.2027.
Monatlicher Gesamtbetrag ${eu(zahl)} Euro

Berechnungsbogen
Bedarfe und Einkommen (Beträge in EUR) Gesamt
Regelbedarf ${eu(v.regel)}
${v.ae ? `Mehrbedarf für Alleinerziehende ${eu(v.ae)}\n` : ''}Grundmiete ${eu(v.gm)}
Heizkosten ${eu(v.heiz)}
Kosten der Unterkunft und Heizung ${eu(kdu)}
Gesamtbedarf ${eu(ges)}
Einkommen aus Erwerbstätigkeit (bereinigt) ${eu(v.eink)}
Kindergeld ${eu(v.kg)}
zu berücksichtigendes Gesamteinkommen ${eu(eg)}
Zahlbetrag monatlich ${eu(zahl)}

${RBB} Der Widerspruch ist schriftlich bei der im Briefkopf genannten Stelle einzulegen: Jobcenter Nürnberg-Stadt, Richard-Wagner-Platz 5, 90443 Nürnberg.
`;
}
// Wohngeld. v = { kalt (Bruttokaltmiete im Bescheid), miete (zu berücksichtigende Miete), eink, wg, n }
function wg(v) {
  return `Stadt Nürnberg - Amt für Existenzsicherung - Wohngeldstelle, Dietzstraße 4, 90443 Nürnberg
Herrn
Ali Beispiel
Fürther Straße 12
90429 Nürnberg
Aktenzeichen: WG-2026/0815
Datum: ${DATUM.de}

Wohngeldbescheid

Sehr geehrter Herr Beispiel,
auf Ihren Antrag wird Ihnen für die Zeit vom 01.11.2026 bis 31.10.2027 Wohngeld (Mietzuschuss) bewilligt.
Wohngeld monatlich: ${eu(v.wg)} EUR

Berechnung:
Zahl der zu berücksichtigenden Haushaltsmitglieder: ${v.n || 3}
Bruttokaltmiete ${eu(v.kalt)} EUR
zu berücksichtigende Miete ${eu(v.miete)} EUR
monatliches Gesamteinkommen ${eu(v.eink)} EUR

${RBB}
`;
}
// Kinderzuschlag. v = { wohn, bedarf, eink, kiz }
function kz(v) {
  return `Familienkasse Bayern Nord, 90327 Nürnberg
Kindergeldnummer: 123FK456789
Datum: ${DATUM.de}
Bescheid über Kinderzuschlag
Sehr geehrte Frau Beispiel,
auf Ihren Antrag wird Ihnen Kinderzuschlag für die Zeit vom 01.12.2026 bis 31.05.2027 bewilligt.
Kinderzuschlag monatlich insgesamt ${eu(v.kiz)} Euro
Berechnung:
Wohnkosten insgesamt ${eu(v.wohn)} Euro
Gesamtbedarf der Eltern ${eu(v.bedarf)} Euro
zu berücksichtigendes Einkommen der Eltern ${eu(v.eink)} Euro
${RBB}
`;
}
// Grundsicherung im Alter (Sozialamt). v = { regel, gm, heiz, eink }
function sa(v) {
  const kdu = c2(v.gm + v.heiz), zahl = c2(v.regel + kdu - v.eink);
  return `Stadt Nürnberg - Sozialamt, Dietzstraße 4, 90443 Nürnberg
Frau
Erna Beispiel
Fürther Straße 12
90429 Nürnberg
Aktenzeichen: 50-GSiA-4711
Datum: ${DATUM.de}

Bescheid über Leistungen der Grundsicherung im Alter und bei Erwerbsminderung nach dem SGB XII

Sehr geehrte Frau Beispiel,
Sie erhalten ab 01.12.2026 monatlich ${eu(zahl)} €.

Berechnung
Regelbedarf ${eu(v.regel)}
Grundmiete ${eu(v.gm)}
Heizkosten ${eu(v.heiz)}
Kosten der Unterkunft und Heizung ${eu(kdu)}
anzurechnendes Einkommen ${eu(v.eink)}
Zahlbetrag ${eu(zahl)}

${RBB}
`;
}
module.exports = { jc, wg, kz, sa, DATUM };
