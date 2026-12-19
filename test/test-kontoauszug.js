// Kontoauszug-Erkennung (src/kontoauszug.js): ausgedachte Kontoauszugstexte verschiedener Banken (Sparkasse, Volksbank, DKB, ING, N26,
// Postbank, Commerzbank, Online-Banking-Kopie, Foto mit Texterkennung). Alle Namen, IBANs und Beträge sind erfunden.
// Prüft: Art, Betrag im Monat (netto), Durchschnitt mit Hinweis, „unklar“ statt Raten, Maskierung von IBAN/Kontonummern, Übernahme-Logik.
// Aufruf: node test/test-kontoauszug.js
'use strict';
const K = require('../src/kontoauszug.js');
let n = 0, fails = 0;
const check = (name, c, x) => { n++; if (!c) { fails++; console.log('FAIL [kontoauszug] ' + name + (x === undefined ? '' : ' -> ' + JSON.stringify(x).slice(0, 600))); } };
const kurz = (r) => r.vorschlaege.map((v) => v.art + ':' + v.betrag + (v.vermutung ? '(' + v.vermutung + ')' : '') + (v.hinweise.length ? '[' + v.hinweise.join(',') + ']' : ''));
const finde = (r, art) => r.vorschlaege.filter((v) => v.art === art);
const eins = (r, art) => { const f = finde(r, art); return f.length === 1 ? f[0] : null; };
const IBAN_TEST = /DE\d{2}\s?\d{4}\s?\d{4}|\b\d{6,}\b|COBADEFF|BYLADEM1|GENODEF1|INGDDEFF|NTSBDEB1|PBNKDEFF|DEUTDEDB/;

// ---------- 1) Sparkasse (PDF-Text, ein Monat, Haben ohne Vorzeichen, Soll mit Minus) ----------
const sparkasse = `Sparkasse Musterstadt Kontoauszug 1/2026
Konto DE12 7605 0101 0001 2345 67 Max Mustermann
Datum Erläuterung Betrag Soll EUR Betrag Haben EUR
Kontostand vom 31.12.2025 an 412,33
02.01.2026 Lohn, Gehalt, Rente 1.850,00
Muster Logistik GmbH
LOHN/GEHALT 12/2025
IBAN DE44 5001 0517 5407 3249 31 BIC INGDDEFFXXX
03.01.2026 Dauerauftrag -650,00
Hausverwaltung Beispiel GmbH
Miete Januar Whg 3 links
05.01.2026 Lastschrift -62,00
Stadtwerke Musterstadt
Abschlag Strom Vertrag 4711123456
08.01.2026 Gutschr. Überweisung 255,00
Bundesagentur für Arbeit Familienkasse
KINDERGELD KG-NR 123FK456789 01/2026
15.01.2026 Kartenzahlung -54,12
REWE Markt GmbH
Kontostand vom 31.01.2026 an 1.751,21`;
{
  const r = K.lesen(sparkasse);
  check('Sparkasse: Lohn 1.850 netto', eins(r, 'lohn') && eins(r, 'lohn').betrag === 1850, kurz(r));
  check('Sparkasse: Miete 650', eins(r, 'miete') && eins(r, 'miete').betrag === 650, kurz(r));
  check('Sparkasse: Strom 62', eins(r, 'strom') && eins(r, 'strom').betrag === 62, kurz(r));
  check('Sparkasse: Kindergeld 255', eins(r, 'kindergeld') && eins(r, 'kindergeld').betrag === 255, kurz(r));
  check('Sparkasse: Einkauf und Kontostand nicht erkannt', r.vorschlaege.length === 4, kurz(r));
  check('Sparkasse: ein Monat, kein Durchschnitt', r.vorschlaege.every((v) => v.hinweise.indexOf('durchschnitt') < 0), kurz(r));
  check('Sparkasse: keine IBAN/BIC/Vertragsnummer im angezeigten Text', r.vorschlaege.every((v) => !IBAN_TEST.test(v.text)), r.vorschlaege.map((v) => v.text));
}

// ---------- 2) Volksbank (Soll/Haben als S/H, Datum ohne Jahr, zwei Monate) ----------
const volksbank = `VR Bank Musterland eG Kontoauszug Nr. 2 Zeitraum 01.02.2026 - 31.03.2026
IBAN DE89 7016 9466 0000 1234 56 BIC GENODEF1M01
Bu-Tag Wert Vorgang Soll Haben
alter Kontostand 1.034,10 H
02.02. 02.02. Gutschrift 1.120,40 H
DEUTSCHE RENTENVERSICHERUNG RENTEN SERVICE
RV-NR 12 120456 M 012 RENTE 02.26
03.02. 03.02. Dauerauftrag 480,00 S
Wohnungsgenossenschaft Eintracht eG
Nutzungsentgelt Februar
02.03. 02.03. Gutschrift 1.120,40 H
DEUTSCHE RENTENVERSICHERUNG RENTEN SERVICE
RV-NR 12 120456 M 012 RENTE 03.26
03.03. 03.03. Dauerauftrag 480,00 S
Wohnungsgenossenschaft Eintracht eG
Nutzungsentgelt März
10.03. 10.03. Gutschrift 140,00 H
Landratsamt Musterkreis
Wohngeld 03/2026 Az 51-123456
neuer Kontostand 2.454,90 H`;
{
  const r = K.lesen(volksbank);
  const re = eins(r, 'rente');
  check('Volksbank: Rente 1.120,40, Durchschnitt aus 2 Monaten mit Hinweis', re && re.betrag === 1120.4 && re.monate === 2 && re.hinweise.indexOf('durchschnitt') >= 0, kurz(r));
  check('Volksbank: Miete (Nutzungsentgelt) 480, Ausgang über S', eins(r, 'miete') && eins(r, 'miete').betrag === 480, kurz(r));
  const wg = eins(r, 'wohngeld');
  check('Volksbank: Wohngeld erkannt, nur in einem von zwei Monaten → Hinweis', wg && wg.betrag === 140 && wg.hinweise.indexOf('nichtJeden') >= 0, kurz(r));
  check('Volksbank: Kontostand nicht als Buchung', !r.vorschlaege.some((v) => v.betrag === 1034.1 || v.betrag === 2454.9), kurz(r));
  check('Volksbank: Aktenzeichen maskiert', !/123456/.test(eins(r, 'wohngeld').text) && !/120456/.test(re.text), [wg.text, re.text]);
}

// ---------- 3) DKB (CSV-Export, eine Zeile je Buchung, drei Monate, schwankender Lohn) ----------
const dkb = `"Konto";"Girokonto DE02120300000000202051"
"Buchungsdatum";"Wertstellung";"Status";"Zahlungspflichtige*r";"Zahlungsempfänger*in";"Verwendungszweck";"Umsatztyp";"IBAN";"Betrag (€)"
"30.01.26";"30.01.26";"Gebucht";"Beispiel Pflegedienst gGmbH";"Erika Muster";"Gehalt Januar 2026";"Eingang";"DE75512108001245126199";"2.010,55"
"01.02.26";"01.02.26";"Gebucht";"Erika Muster";"Immobilien Muster KG";"Miete Feb 2026";"Ausgang";"DE21300209000106531065";"-890,00"
"27.02.26";"27.02.26";"Gebucht";"Beispiel Pflegedienst gGmbH";"Erika Muster";"Gehalt Februar 2026";"Eingang";"DE75512108001245126199";"1.990,45"
"01.03.26";"01.03.26";"Gebucht";"Erika Muster";"Immobilien Muster KG";"Miete Mrz 2026";"Ausgang";"DE21300209000106531065";"-890,00"
"30.03.26";"30.03.26";"Gebucht";"Beispiel Pflegedienst gGmbH";"Erika Muster";"Gehalt März 2026";"Eingang";"DE75512108001245126199";"2.000,00"
"02.03.26";"02.03.26";"Gebucht";"Erika Muster";"Gasversorgung Nord GmbH";"Abschlag Erdgas 03/2026";"Ausgang";"DE11520513735120710131";"-95,00"
"02.02.26";"02.02.26";"Gebucht";"Erika Muster";"Gasversorgung Nord GmbH";"Abschlag Erdgas 02/2026";"Ausgang";"DE11520513735120710131";"-95,00"
"02.01.26";"02.01.26";"Gebucht";"Erika Muster";"Gasversorgung Nord GmbH";"Abschlag Erdgas 01/2026";"Ausgang";"DE11520513735120710131";"-95,00"`;
{
  const r = K.lesen(dkb);
  const l = eins(r, 'lohn');
  check('DKB: Lohn Durchschnitt (2.010,55+1.990,45+2.000)/3 = 2.000,33', l && l.betrag === 2000.33 && l.monate === 3 && l.hinweise.indexOf('durchschnitt') >= 0, kurz(r));
  check('DKB: Schwankung unter 15 % → kein Hinweis „schwankt“', l && l.hinweise.indexOf('schwankt') < 0, kurz(r));
  check('DKB: Miete 890 (2 Monate)', eins(r, 'miete') && eins(r, 'miete').betrag === 890, kurz(r));
  check('DKB: Heizung (Erdgas) 95', eins(r, 'heizung') && eins(r, 'heizung').betrag === 95, kurz(r));
  check('DKB: IBAN ohne Leerzeichen maskiert', r.vorschlaege.every((v) => !/DE\d{20}/.test(v.text) && !/\d{8,}/.test(v.text)), r.vorschlaege.map((v) => v.text));
}

// ---------- 4) ING (PDF, „Gehalt/Rente“ als Buchungsart, Valuta-Zeile darunter) ----------
const ing = `ING Girokonto Nummer 5401234567 Kontoauszug Februar 2026
Buchung Buchung / Verwendungszweck Betrag (EUR)
Valuta
02.02.2026 Gehalt/Rente Stadtverwaltung Musterhausen 2.315,80
02.02.2026 Bezuege 02/2026 Personalnr 00123456
04.02.2026 Lastschrift Fernwärme Musterhausen GmbH -110,00
04.02.2026 Abschlag Fernwaerme Kd-Nr 77889911
05.02.2026 Gutschrift Stadt Musterhausen Jugendamt 227,00
05.02.2026 Unterhaltsvorschuss Lisa 02/2026
06.02.2026 Gehalt/Rente Allianz Versorgungskasse 312,00
06.02.2026 Monatszahlung 02/2026
Neuer Saldo 3.112,40`;
{
  const r = K.lesen(ing);
  check('ING: Gehalt/Rente mit „Bezüge“ → Lohn 2.315,80', eins(r, 'lohn') && eins(r, 'lohn').betrag === 2315.8, kurz(r));
  check('ING: Fernwärme → Heizung 110', eins(r, 'heizung') && eins(r, 'heizung').betrag === 110, kurz(r));
  check('ING: Unterhaltsvorschuss 227', eins(r, 'uvg') && eins(r, 'uvg').betrag === 227, kurz(r));
  const u = r.vorschlaege.find((v) => v.betrag === 312);
  check('ING: „Gehalt/Rente“ ohne weiteren Hinweis → unklar (Lohn oder Rente), nicht geraten', u && u.art === 'unklar' && u.vermutung === 'vLohnRente', kurz(r));
  check('ING: Saldo nicht als Buchung', !r.vorschlaege.some((v) => v.betrag === 3112.4), kurz(r));
  check('ING: Personal- und Kundennummer maskiert', r.vorschlaege.every((v) => !/00123456|77889911|5401234567/.test(v.text)), r.vorschlaege.map((v) => v.text));
}

// ---------- 5) N26 (Name vor Datum, Betrag mit €, IBAN-Zeile darunter) ----------
const n26 = `N26 Kontoauszug 01.04.2026 bis 30.04.2026
Beschreibung Verbuchungsdatum Betrag
Jobcenter Musterstadt 30.03.2026 +1.032,00€
Gutschrift • Grundsicherungsgeld 04/2026 BG-Nr 12345//0001234
IBAN: DE89 3704 0044 0532 0130 00 • BIC: COBADEFFXXX
Familienkasse Bayern Nord 08.04.2026 +255,00€
Gutschrift • Kinderzuschlag 04/2026 KiZ-Nr 123FK456789
Max Beispiel 10.04.2026 +300,00€
Gutschrift • Kindesunterhalt April Lena
Vattenfall Europe Sales 15.04.2026 -48,00€
Lastschrift • Ökostrom Abschlag
Spotify 16.04.2026 -10,99€
Lastschrift`;
{
  const r = K.lesen(n26);
  check('N26: Grundsicherungsgeld (Jobcenter) 1.032', eins(r, 'ggeld') && eins(r, 'ggeld').betrag === 1032, kurz(r));
  check('N26: Kinderzuschlag 255 (nicht Kindergeld trotz Familienkasse)', eins(r, 'kiz') && eins(r, 'kiz').betrag === 255 && !finde(r, 'kindergeld').length, kurz(r));
  check('N26: Kindesunterhalt 300 → Unterhalt für die Kinder', eins(r, 'unterhaltKind') && eins(r, 'unterhaltKind').betrag === 300, kurz(r));
  check('N26: Ökostrom → Strom 48', eins(r, 'strom') && eins(r, 'strom').betrag === 48, kurz(r));
  check('N26: Streaming nicht erkannt', r.vorschlaege.length === 4, kurz(r));
  check('N26: IBAN und BIC maskiert', r.vorschlaege.every((v) => !IBAN_TEST.test(v.text)), r.vorschlaege.map((v) => v.text));
}

// ---------- 6) Postbank (Vorzeichen mit Leerzeichen, Datum „TT.MM./TT.MM.“) ----------
const postbank = `Postbank Giro plus Kontoauszug Nr. 3/2026
Buchung/Wert Vorgang/Buchungsinformation Soll Haben
02.03./02.03. Gutschrift + 980,00
Agentur für Arbeit Musterstadt
Arbeitslosengeld 03/2026 Kd-Nr 123D456789
02.03./02.03. Lastschrift - 545,50
Hausverwaltung Sonne GbR Miete 03/2026 inkl. NK
04.03./04.03. Gutschrift + 250,00
Thomas Beispiel Unterhalt
06.03./06.03. Überweisung - 200,00
Unterhalt Jonas an Petra Beispiel
Kontostand am 31.03.2026 1.204,50 +`;
{
  const r = K.lesen(postbank);
  check('Postbank: Arbeitslosengeld (Wort) → ALG I 980', eins(r, 'alg') && eins(r, 'alg').betrag === 980, kurz(r));
  check('Postbank: Miete 545,50', eins(r, 'miete') && eins(r, 'miete').betrag === 545.5, kurz(r));
  const u = r.vorschlaege.find((v) => v.betrag === 250);
  check('Postbank: Eingang „Unterhalt“ ohne Angabe für wen → unklar mit Vermutung', u && u.art === 'unklar' && u.vermutung === 'vUnterhalt', kurz(r));
  check('Postbank: Ausgang Unterhalt → Unterhalt, den du zahlst (200)', eins(r, 'uz') && eins(r, 'uz').betrag === 200, kurz(r));
}

// ---------- 7) Commerzbank (Betrag mit Minus dahinter) ----------
const commerzbank = `Commerzbank Kontoauszug Konto-Nr. 123 4567 00 BLZ 200 400 00
Buchungstag Valuta Vorgang Betrag
29.05.2026 29.05.2026 Elterngeldstelle Musterland Elterngeld 05/2026 Az 23-778899 1.200,00
01.06.2026 01.06.2026 Miete Juni Vermieter Klaus Beispiel 720,00-
01.06.2026 01.06.2026 Techniker Krankenkasse Krankengeld 06/2026 412,50`;
{
  const r = K.lesen(commerzbank);
  check('Commerzbank: Elterngeld 1.200', eins(r, 'eg') && eins(r, 'eg').betrag === 1200, kurz(r));
  check('Commerzbank: Miete 720 mit Minus dahinter', eins(r, 'miete') && eins(r, 'miete').betrag === 720, kurz(r));
  check('Commerzbank: Krankengeld 412,50', eins(r, 'kg') && eins(r, 'kg').betrag === 412.5, kurz(r));
  check('Commerzbank: Kontonummer und BLZ in Blöcken maskiert', K.maskieren('Konto-Nr. 123 4567 00 BLZ 200 400 00').indexOf('4567') < 0, K.maskieren('Konto-Nr. 123 4567 00 BLZ 200 400 00'));
}

// ---------- 8) Online-Banking kopiert (ohne Vorzeichen, Richtung aus Text; zwei Löhne im Haushalt) ----------
const kopie = `Umsätze Girokonto
15.04.2026 Zahlungseingang Bäckerei Krume GmbH LOHN 04/2026 1.430,00
28.04.2026 Zahlungseingang Autohaus Beispiel AG Gehalt April 2.250,00
01.04.2026 Dauerauftrag an Wohnbau Musterstadt Miete 1.050,00
01.04.2026 Dauerauftrag Garage Hinterhof 60,00`;
{
  const r = K.lesen(kopie);
  const l = finde(r, 'lohn');
  check('Kopie: zwei Löhne verschiedener Arbeitgeber als zwei Zeilen', l.length === 2 && l.some((x) => x.betrag === 1430) && l.some((x) => x.betrag === 2250), kurz(r));
  check('Kopie: Miete aus Dauerauftrag ohne Vorzeichen', eins(r, 'miete') && eins(r, 'miete').betrag === 1050, kurz(r));
  const g = r.vorschlaege.find((v) => v.betrag === 60);
  check('Kopie: Garage → unklar, nicht Miete', g && g.art === 'unklar' && g.vermutung === 'vMiete', kurz(r));
}

// ---------- 9) Foto mit Texterkennung (Fehler im Text, Datum fehlt teils, Sparkasse) ----------
const foto = `Sparkasse  Musterstadt
Datum  Erlauterung   Betrag
O2.05.2026 Lohn, Gehalt, Rente  1.612,77
Gartenbau Grün e.K.  Lohn Mai
Uberweisung -540,00
Miete Mai Hausverwaltung Beispiel
08.05.2026 Gutschr. Uberweisung 255,00
Familienkasse  KINDERGELD 05/26`;
{
  const r = K.lesen(foto);
  check('Foto: Lohn trotz „O2“ statt „02“', eins(r, 'lohn') && eins(r, 'lohn').betrag === 1612.77, kurz(r));
  check('Foto: Miete ohne Datum erkannt', eins(r, 'miete') && eins(r, 'miete').betrag === 540, kurz(r));
  check('Foto: Kindergeld 255', eins(r, 'kindergeld') && eins(r, 'kindergeld').betrag === 255, kurz(r));
}

// ---------- 10) Zwei Kinder: Kindergeld zweimal im Monat, drei Monate; Waisenrente; Familienkasse ohne Angabe ----------
const kinder = `Kontoauszug Sparda-Bank
05.01.2026 Gutschrift Familienkasse Kindergeld Kind 1 01/2026 259,00
05.01.2026 Gutschrift Familienkasse Kindergeld Kind 2 01/2026 259,00
05.02.2026 Gutschrift Familienkasse Kindergeld Kind 1 02/2026 259,00
05.02.2026 Gutschrift Familienkasse Kindergeld Kind 2 02/2026 259,00
05.03.2026 Gutschrift Familienkasse Kindergeld Kind 1 03/2026 259,00
05.03.2026 Gutschrift Familienkasse Kindergeld Kind 2 03/2026 259,00
27.03.2026 Gutschrift Deutsche Rentenversicherung Halbwaisenrente Mia 03/26 210,00
20.03.2026 Gutschrift Familienkasse Nachzahlung 01/2026 118,00`;
{
  const r = K.lesen(kinder);
  const kg = eins(r, 'kindergeld');
  check('Kinder: Kindergeld je Monat zusammengezählt (518), Durchschnitt 3 Monate', kg && kg.betrag === 518 && kg.monate === 3, kurz(r));
  check('Kinder: Halbwaisenrente → Waisenrente der Kinder, nicht Rente', eins(r, 'waisen') && eins(r, 'waisen').betrag === 210 && !finde(r, 'rente').length, kurz(r));
  const fk = r.vorschlaege.find((v) => v.betrag === 118);
  check('Kinder: Familienkasse ohne Angabe → unklar', fk && fk.art === 'unklar' && fk.vermutung === 'vFamilienkasse', kurz(r));
}

// ---------- 11) Schwankender Lohn mit Weihnachtsgeld, Erstattung und Rückzahlung ----------
const schwank = `11.2025 bis 12.2025 Kontoauszug Volksbank
28.11.2025 Lohn/Gehalt Metallbau Muster GmbH Lohn 11/2025 1.700,00 H
22.12.2025 Lohn/Gehalt Metallbau Muster GmbH Lohn 12/2025 inkl. Weihnachtsgeld 2.900,00 H
10.12.2025 Gutschrift Stadtwerke Guthaben Strom Jahresabrechnung 84,20 H
15.12.2025 Überweisung Rückzahlung Wohngeld Az 9 876543 120,00 S
16.12.2025 Gutschrift Finanzamt Musterstadt Lohnsteuer Erstattung 2024 310,00 H`;
{
  const r = K.lesen(schwank);
  const l = eins(r, 'lohn');
  check('Schwankung: Lohn Durchschnitt 2.300 mit Hinweis „schwankt“', l && l.betrag === 2300 && l.hinweise.indexOf('schwankt') >= 0 && l.hinweise.indexOf('durchschnitt') >= 0, kurz(r));
  check('Schwankung: Rückzahlung Wohngeld (Ausgang) ist kein Wohngeld', !finde(r, 'wohngeld').length, kurz(r));
  check('Schwankung: Stromguthaben (Eingang) ist kein Strom', !finde(r, 'strom').length, kurz(r));
  check('Schwankung: Lohnsteuer-Erstattung ist kein Lohn', !r.vorschlaege.some((v) => v.art === 'lohn' && v.betrag === 310), kurz(r));
}

// ---------- 12) Sozialamt und Bürgergeld-Altname, Strom und Gas zusammen ----------
const sozial = `03.06.2026 Gutschrift Landkreis Musterkreis Sozialamt Grundsicherung im Alter 06/2026 512,00
04.06.2026 Lastschrift E.ON Energie Abschlag Strom und Gas -160,00
02.06.2026 Gutschrift Jobcenter Musterstadt Buergergeld Nachzahlung 05/2026 45,00`;
{
  const r = K.lesen(sozial);
  check('Sozialamt: Grundsicherung im Alter → Sozialamt', eins(r, 'sozialamt') && eins(r, 'sozialamt').betrag === 512, kurz(r));
  const sg = r.vorschlaege.find((v) => v.betrag === 160);
  check('Strom und Gas zusammen → unklar (Heizungsanteil unbekannt)', sg && sg.art === 'unklar' && sg.vermutung === 'vStromGas', kurz(r));
  check('Bürgergeld (alter Name) → Grundsicherungsgeld', eins(r, 'ggeld') && eins(r, 'ggeld').betrag === 45, kurz(r));
}

// ---------- 13) Anderer Eingang ohne Begriff → unklar (zeigen, nicht raten); andere Ausgaben werden nicht gezeigt ----------
{
  const r = K.lesen('02.07.2026 Gutschrift Anna Beispiel Danke 50,00\n03.07.2026 Lastschrift Fitnessstudio Muster -29,90');
  check('Anderer Eingang → unklar ohne Vermutung', r.vorschlaege.length === 1 && r.vorschlaege[0].art === 'unklar' && !r.vorschlaege[0].vermutung && r.vorschlaege[0].unsicher, kurz(r));
  check('Monatsangabe 12/2025 bleibt lesbar', /12\/2025/.test(K.maskieren('LOHN/GEHALT 12/2025')), K.maskieren('LOHN/GEHALT 12/2025'));
}

// ---------- Maskierung allgemein ----------
{
  const m = K.maskieren('IBAN DE89 3704 0044 0532 0130 00 BIC COBADEFFXXX Konto 1234567890 Mandat MREF-2026-0099887766 Gläubiger-ID DE98ZZZ09999999999 Datum 02.01.2026 Betrag 1.850,00');
  check('Maskieren: IBAN mit Leerzeichen', !/3704|0532|0130/.test(m), m);
  check('Maskieren: BIC', !/COBADEFF/.test(m), m);
  check('Maskieren: Kontonummer, Mandat, Gläubiger-ID', !/1234567890|0099887766|9999999999/.test(m), m);
  check('Maskieren: Datum und Betrag bleiben', /02\.01\.2026/.test(m) && /1\.850,00/.test(m), m);
  check('Maskieren: kein IBAN-Rest (Land und Prüfziffer) bei klein geschriebener oder umbrochener IBAN', !/de89/i.test(K.maskieren('miete de89 3704 0044 0532 0130 00')) && !/DE89/.test(K.maskieren('Lohn Firma GmbH DE89 \n3704 0044 0532 0130 00')) && /Lohn Firma GmbH/.test(K.maskieren('Lohn Firma GmbH DE89 3704 0044 0532 0130 00')), K.maskieren('miete de89 3704 0044 0532 0130 00'));
  check('Maskieren: österreichische IBAN', !/1904/.test(K.maskieren('AT61 1904 3002 3457 3201')), K.maskieren('AT61 1904 3002 3457 3201'));
}

// ---------- Beträge und Datum ----------
{
  check('Betrag: „1.850,00 H“ Eingang', JSON.stringify((({ wert, richtung }) => ({ wert, richtung }))(K.betragIn('02.02. Gutschrift 1.850,00 H'))) === '{"wert":1850,"richtung":"ein"}');
  check('Betrag: „480,00 S“ Ausgang', K.betragIn('Dauerauftrag 480,00 S').richtung === 'aus');
  check('Betrag: „720,00-“ Ausgang', K.betragIn('Miete 720,00-').richtung === 'aus');
  check('Betrag: „- 545,50“ Ausgang', K.betragIn('Lastschrift - 545,50').richtung === 'aus' && K.betragIn('Lastschrift - 545,50').wert === 545.5);
  check('Betrag: „+1.032,00€“ Eingang', K.betragIn('Jobcenter 30.03.2026 +1.032,00€').wert === 1032 && K.betragIn('Jobcenter 30.03.2026 +1.032,00€').richtung === 'ein');
  check('Betrag: Datum ist kein Betrag', K.betragIn('02.01.2026 Lohn 12/2025') === null);
  check('Datum: TT.MM.JJ', JSON.stringify(K.datumIn('"30.01.26";')) === '{"t":30,"m":1,"j":2026}');
  check('Datum: ISO', JSON.stringify(K.datumIn('2026-03-02 Miete')) === '{"t":2,"m":3,"j":2026}');
  check('Datum: ungültig', K.datumIn('45.13.2026') === null);
  check('Leerer Text: keine Vorschläge', K.lesen('').vorschlaege.length === 0 && K.lesen('Hallo').vorschlaege.length === 0);
}

// ---------- Übernahme (reine Logik) ----------
{
  const leer = { adults: 1, kids: 2, ek1Art: '', bezug: {} };
  let a = K.aenderungen([{ art: 'lohn', betrag: 1850 }, { art: 'miete', betrag: 650 }, { art: 'heizung', betrag: 80 }, { art: 'kindergeld', betrag: 518 }, { art: 'unterhaltKind', betrag: 300 }, { art: 'uvg', betrag: 227 }], leer);
  check('Übernahme: Lohn als netto (kein Brutto-Feld)', a.setze.ek1Art === 'lohn' && a.setze.ek1Netto === 1850 && !('ek1Brutto' in a.setze) && !('brutto' in a.setze), a);
  check('Übernahme: Miete + Heizung zusammen, Heizkosten als „davon“', a.setze.miete === 730 && a.setze.heizkosten === 80, a.setze);
  check('Übernahme: Kindergeld nur als Haken', a.bezug.kindergeld === true && !('kindergeld' in a.setze), a);
  check('Übernahme: Unterhalt Kinder ins Feld unterhalt, UVG als Haken unterhaltFehlt', a.setze.unterhalt === 300 && a.setze.unterhaltFehlt === true, a.setze);
  check('Übernahme: Anzahl', a.anzahl === 6 && a.nicht.length === 0, a);
  a = K.aenderungen([{ art: 'rente', betrag: 300 }, { art: 'lohn', betrag: 1200 }], { adults: 1, kids: 0, ek1Art: '' });
  check('Übernahme: größeres Einkommen ins Hauptfeld, kleineres als zweites Einkommen', a.setze.ek1Art === 'lohn' && a.setze.ek1Netto === 1200 && a.setze.ek1bArt === 'rente' && a.setze.ek1bBetrag === 300, a.setze);
  a = K.aenderungen([{ art: 'alg', betrag: 900 }], { adults: 1, kids: 0, ek1Art: 'lohn', ek1Netto: 500, ek1bArt: 'unt', ek1bBetrag: 200 });
  check('Übernahme: Hauptfeld und zweites Einkommen belegt → nicht übernommen, Grund', a.anzahl === 0 && a.nicht[0].grund === 'nVoll', a);
  a = K.aenderungen([{ art: 'lohn', betrag: 2250, person: 2 }, { art: 'lohn', betrag: 1430, person: 1 }], { adults: 2, kids: 0 });
  check('Übernahme: zwei Personen getrennt', a.setze.ek1Netto === 1430 && a.setze.ek2Netto === 2250 && a.setze.ek2Art === 'lohn', a.setze);
  a = K.aenderungen([{ art: 'lohn', betrag: 2250, person: 2 }], { adults: 1, kids: 0 });
  check('Übernahme: Person 2 bei einer erwachsenen Person → Person 1', a.setze.ek1Netto === 2250 && !('ek2Netto' in a.setze), a.setze);
  a = K.aenderungen([{ art: 'unterhaltKind', betrag: 300 }, { art: 'uvg', betrag: 227 }], { adults: 1, kids: 0 });
  check('Übernahme: Kinder-Werte ohne Kinder → nicht übernommen', a.anzahl === 0 && a.nicht.length === 2 && a.nicht.every((x) => x.grund === 'nKinder'), a);
  a = K.aenderungen([{ art: 'unklar', betrag: 100 }, { art: 'strom', betrag: 60 }], { adults: 1 });
  check('Übernahme: unklar und Strom nie', a.anzahl === 0 && Object.keys(a.setze).length === 0, a);
  a = K.aenderungen([{ art: 'lohn', betrag: 1000 }], { adults: 1, ek1Art: 'ohne' });
  check('Übernahme: „Kein Einkommen“ wird durch Lohn ersetzt', a.setze.ek1Art === 'lohn', a.setze);
  a = K.aenderungen([{ art: 'wohngeld', betrag: 140 }, { art: 'ggeld', betrag: 1032 }, { art: 'kiz', betrag: 255 }, { art: 'sozialamt', betrag: 512 }, { art: 'uz', betrag: 200 }], { adults: 1 });
  check('Übernahme: Leistungen als Haken, gezahlter Unterhalt ins Feld uzBetrag', a.bezug.wohngeld && a.bezug.grundsicherungsgeld && a.bezug.kiz && a.bezug.sozialamt && a.setze.uzBetrag === 200, a);
  a = K.aenderungen([{ art: 'lohn', betrag: '' }], { adults: 1 });
  check('Übernahme: leerer Betrag → nicht übernommen', a.anzahl === 0 && a.nicht[0].grund === 'nBetrag', a);
}

// ---------- Prüfung 03.12.2026: Einmalzahlungen, Sonderzahlung, mehrere Zahlungen im Monat, Fehlzuordnungen ----------
{
  let r = K.lesen(`05.11.2026 Gutschrift Deutsche Rentenversicherung Rente Nachzahlung 01-10/2026 3.400,00 H
28.11.2026 Gutschrift Deutsche Rentenversicherung Rente 11/2026 980,00 H`);
  const nz = r.vorschlaege.find((v) => v.betrag === 3400);
  check('Prüfung: Renten-Nachzahlung → unklar (einmalig), nicht Rente im Monat', nz && nz.art === 'unklar' && nz.vermutung === 'vEinmal', kurz(r));
  check('Prüfung: laufende Rente bleibt 980 (Nachzahlung nicht eingerechnet)', eins(r, 'rente') && eins(r, 'rente').betrag === 980, kurz(r));
  r = K.lesen(`03.11.2026 Gutschrift Max Beispiel Kindesunterhalt Nachzahlung 900,00 H`);
  check('Prüfung: Nachzahlung Kindesunterhalt → unklar', r.vorschlaege.length === 1 && r.vorschlaege[0].art === 'unklar' && r.vorschlaege[0].vermutung === 'vEinmal', kurz(r));
  r = K.lesen(`03.11.2026 Lastschrift Stadtwerke Muster Gas Nachzahlung Jahresabrechnung -412,00`);
  check('Prüfung: Gas-Nachzahlung (Ausgang) → unklar, nicht Heizung im Monat', r.vorschlaege.length === 1 && r.vorschlaege[0].art === 'unklar' && r.vorschlaege[0].vermutung === 'vEinmal', kurz(r));
  r = K.lesen(`02.11.2026 Gutschrift Jobcenter Musterstadt Nachzahlung 45,00 H`);
  check('Prüfung: Nachzahlung Jobcenter bleibt Haken Grundsicherungsgeld (kein Betrag nötig)', eins(r, 'ggeld'), kurz(r));
  r = K.lesen(`27.11.2026 Gutschrift Muster GmbH Gehalt 11/2026 mit Weihnachtsgeld 3.900,00 H`);
  check('Prüfung: Lohn mit Weihnachtsgeld, ein Monat → Lohn mit Hinweis „sonder“', eins(r, 'lohn') && eins(r, 'lohn').hinweise.indexOf('sonder') >= 0 && eins(r, 'lohn').unsicher, kurz(r));
  r = K.lesen(`01.11.2026 Gutschrift Muster GmbH Gehalt 10/2026 2.000,00 H
30.11.2026 Gutschrift Muster GmbH Gehalt 11/2026 2.000,00 H`);
  check('Prüfung: zwei Löhne in einem Kalendermonat → Summe mit Hinweis „mehrfach“', eins(r, 'lohn') && eins(r, 'lohn').betrag === 4000 && eins(r, 'lohn').hinweise.indexOf('mehrfach') >= 0, kurz(r));
  r = K.lesen(`01.11.2026 Gutschrift Familienkasse Kindergeld Kind 1 259,00 H
01.11.2026 Gutschrift Familienkasse Kindergeld Kind 2 259,00 H`);
  check('Prüfung: Kindergeld für zwei Kinder → kein Hinweis „mehrfach“ (nur Haken)', eins(r, 'kindergeld') && eins(r, 'kindergeld').hinweise.indexOf('mehrfach') < 0, kurz(r));
  check('Prüfung: „Unterhaltungselektronik“ (Ausgang) ist kein Unterhalt', K.zuordnen('Kartenzahlung Markt Unterhaltungselektronik', 'aus') === null);
  check('Prüfung: „Unterhaltsreinigung“ (Eingang) ist kein Unterhalt', K.zuordnen('Gutschrift Unterhaltsreinigung Rechnung 12', 'ein') === null);
  check('Prüfung: Kindesunterhalt als Ausgang → Unterhalt, den du zahlst', K.zuordnen('Dauerauftrag Kindesunterhalt', 'aus').art === 'uz');
  check('Prüfung: Wohngeld WEG / Hausgeld ohne Richtung → unklar, kein Haken Wohngeld', K.zuordnen('Wohngeld WEG Musterstr. 3 Hausverwaltung', '').art === 'unklar');
  check('Prüfung: Wohngeld der Wohngeldstelle → Wohngeld', K.zuordnen('Stadt Musterstadt Wohngeldstelle Wohngeld 11/2026', 'ein').art === 'wohngeld');
  check('Prüfung: „Entgeltabschluss“ ohne Richtung ist kein Lohn', K.zuordnen('Entgeltabschluss Kontofuehrung', '') === null);
  check('Prüfung: Kindergeld ist nie Einkommen der Person (nur Haken)', (() => { const x = K.aenderungen([{ art: 'kindergeld', betrag: 518 }], { adults: 1, kids: 2 }); return x.bezug.kindergeld === true && Object.keys(x.setze).length === 0; })());
  check('Prüfung: Ehegattenunterhalt → Einkommen der Person, Kindesunterhalt → Feld der Kinder', K.zuordnen('Trennungsunterhalt', 'ein').art === 'unt' && K.zuordnen('Kindesunterhalt Lea', 'ein').art === 'unterhaltKind' && K.zuordnen('Unterhalt November', 'ein').art === 'unklar');
  const x = K.aenderungen([{ art: 'lohn', betrag: 1800 }, { art: 'rente', betrag: 300 }, { art: 'alg', betrag: 900, person: 2 }], { adults: 2, ek1Brutto: '', ek2Brutto: '' });
  check('Prüfung: kein Brutto-Feld wird je gesetzt', Object.keys(x.setze).every((k) => !/Brutto|^brutto/.test(k)), x.setze);
  check('Prüfung: Unterhaltsvorschuss setzt nur den Haken, keinen Unterhaltsbetrag', (() => { const y = K.aenderungen([{ art: 'uvg', betrag: 394 }], { adults: 1, kids: 1 }); return y.setze.unterhaltFehlt === true && !('unterhalt' in y.setze) && Object.keys(y.bezug).length === 0; })());
  check('Prüfung: Text zum Unterhaltsvorschuss nennt alle drei Fälle (§ 1 Abs. 1 Nr. 3 UVG)', K.UI.uvg.every((t) => /zu wenig/.test(t) && /gestorben/.test(t) && /(keinen|nichts)/.test(t)));
  check('Prüfung: Einleitung verspricht nicht „nichts gespeichert“ (Übernommenes steht im Check)', K.UI.intro.every((t) => !/nichts gespeichert|speichert nichts/.test(t)));
  check('Prüfung: Maskierung auch bei klein geschriebener IBAN aus der Texterkennung', !/\d{4}/.test(K.maskieren('iban de89 3704 0044 0532 0130 00 Miete')), K.maskieren('iban de89 3704 0044 0532 0130 00 Miete'));
}

// ---------- Art. 9 DSGVO, Rückbuchungen, zwei Mieten, Herkunft (Auftrag David 13.12.2026) ----------
{
  // Filter: jede Kategorie erkannt; Straßennamen und ähnliche Wörter nicht
  ['Apotheke am Markt', 'Zahnarzt Dr. Weiß', 'Klinikum Nord', 'Psychotherapie Praxis', 'Physiotherapie Müller', 'Sanitätshaus Kraus', 'Pflegedienst Sonne',
    'Kirchgeld 2026', 'Kath. Kirchengemeinde', 'Erzbistum Bamberg', 'DITIB Moschee', 'ver.di Beitrag', 'IG Metall', 'GEW Bayern', 'DGB', 'SPD Ortsverein',
    'Parteispende CSU', 'Die Linke Kreisverband', 'Bündnis 90/Die Grünen', 'AfD', 'LSVD Spende', 'CSD Verein', 'AOK Krankengeld'
  ].forEach((t) => check('[kto-art9] erkannt: ' + t, K.art9(t)));
  ['Hausverwaltung Kirchenstraße 5 Miete', 'Klinikweg 3 Hausgeld', 'Stadtwerke Strom', 'Muster GmbH Gehalt', 'Mietpartei Huber', 'besucht', 'Familienkasse Kindergeld'
  ].forEach((t) => check('[kto-art9] nicht erkannt: ' + t, !K.art9(t)));
  // Ausgaben und unklare Eingänge mit Art.-9-Bezug fallen weg; eindeutiger Eingang bleibt ohne Text
  const r = K.lesen('02.01.2026 Gutschrift Klinikum Musterstadt Gehalt 2.100,00\n05.01.2026 Lastschrift Apotheke -23,50\n06.01.2026 Gutschrift Kirchengemeinde 50,00\n10.01.2026 Gutschrift AOK Krankengeld 900,00');
  check('[kto-art9] Gehalt vom Klinikum bleibt Lohn ohne Text, Krankengeld ohne Text, Eingang der Kirchengemeinde nur als „unklar“ ohne Text, Ausgabe (Apotheke) weg, Hinweis', kurz(r).join() === 'lohn:2100[einMonat],kg:900[einMonat],unklar:50' && finde(r, 'unklar')[0].geschuetzt && finde(r, 'unklar')[0].text === '' && !finde(r, 'unklar')[0].vermutung && finde(r, 'lohn')[0].geschuetzt && finde(r, 'lohn')[0].text === '' && finde(r, 'kg')[0].text === '' && r.ausgeblendet === true, [kurz(r), r.ausgeblendet]);
  check('[kto-art9] kein Art.-9-Wort in irgendeinem Vorschlag', !/Apotheke|Kirchengemeinde|Klinikum|AOK/.test(JSON.stringify(r)));
  const r0 = K.lesen('02.01.2026 Gutschrift Muster GmbH Gehalt 2.100,00');
  check('[kto-art9] Gegenprobe: ohne Art.-9-Buchung kein Hinweis, Text sichtbar', r0.ausgeblendet === false && !r0.vorschlaege[0].geschuetzt && /Muster GmbH/.test(r0.vorschlaege[0].text));
  // Rückbuchung: Paar wird nicht gezählt, Hinweis an der Miete
  const rb = K.lesen('03.01.2026 Lastschrift Wohnbau eG Miete Januar -650,00\n06.01.2026 Rücklastschrift Wohnbau eG Miete Januar 650,00\n03.02.2026 Lastschrift Wohnbau eG Miete Februar -650,00');
  check('[kto-rueck] Rücklastschrift: Miete 650 (nur Februar), Hinweis rueck, keine Zeile für die Rückbuchung', kurz(rb).length === 1 && eins(rb, 'miete') && eins(rb, 'miete').betrag === 650 && eins(rb, 'miete').hinweise.includes('rueck') && eins(rb, 'miete').daten.join() === '03.02.2026', kurz(rb));
  const rs = K.lesen('03.01.2026 Lastschrift Wohnbau eG Miete -650,00\n05.01.2026 Storno Lastschrift Wohnbau eG Miete +650,00');
  check('[kto-rueck] nur zurückgebuchte Miete: unklar (vRueck), gesperrt bis zur Wahl', kurz(rs).join() === 'unklar:650(vRueck)', kurz(rs));
  const rx = K.lesen('03.01.2026 Lastschrift Wohnbau eG Miete -650,00\n06.01.2026 Rücklastschrift Telefon 39,99');
  check('[kto-rueck] Rückbuchung ohne passenden Betrag: Miete bleibt, Rückbuchung unklar', eins(rx, 'miete') && eins(rx, 'miete').betrag === 650 && !eins(rx, 'miete').hinweise.includes('rueck') && kurz(rx).includes('unklar:39.99(vRueck)'), kurz(rx));
  // zwei Mieten: Hinweis an beiden, Übernahme zählt nur Angehaktes zusammen
  const zm = K.lesen('03.01.2026 Dauerauftrag Vermieter Huber Miete -600,00\n05.01.2026 Dauerauftrag Hausverwaltung Kraus Nebenkosten -120,00');
  check('[kto-zwei] zwei Mieten: beide mit Hinweis zweiMieten und unsicher', finde(zm, 'miete').length === 2 && finde(zm, 'miete').every((v) => v.hinweise.includes('zweiMieten') && v.unsicher), kurz(zm));
  check('[kto-zwei] eine Miete: kein Hinweis zweiMieten', !K.lesen('03.01.2026 Dauerauftrag Vermieter Huber Miete -600,00').vorschlaege[0].hinweise.includes('zweiMieten'));
  // Herkunft: Buchungsdaten je Vorschlag
  const hk = K.lesen('02.01.2026 Gutschrift Muster GmbH Gehalt 1.500,00\n02.02.2026 Gutschrift Muster GmbH Gehalt 1.500,00');
  check('[kto-herkunft] Daten der Buchungen am Vorschlag', eins(hk, 'lohn') && eins(hk, 'lohn').daten.join() === '02.01.2026,02.02.2026', eins(hk, 'lohn'));
  check('[kto-herkunft] Texte vorhanden (Deutsch, Einfach)', ['herkunft', 'herkunftN', 'herkunftOhne', 'geschuetzt', 'zweiMieten', 'rueck', 'vRueck', 'art9'].every((k) => K.UI[k] && K.UI[k].length === 2 && K.UI[k].every(Boolean)));
  // Nebenkosten-Abschlag als Wohnkosten, Nebenkosten-Nachzahlung nicht als Monatsbetrag
  check('[kto-nk] Nebenkosten-Abschlag = Miete', K.zuordnen('Hausverwaltung Nebenkosten Abschlag', 'aus').art === 'miete');
  check('[kto-nk] Nebenkosten-Nachzahlung = unklar (einmalig)', K.zuordnen('Hausverwaltung Nebenkostennachzahlung 2025', 'aus').art === 'unklar');
}

// ---------- Art.-9-Lücken (Opus-Prüfer 13.12.2026): Pflege, Kassen, Versorgungsamt, Beihilfe, kirchliche Träger, Abkürzungen ----------
{
  ['Pflegegeld Juni', 'Pflegekasse Barmer', 'Pflegegrad 2', 'Pflegeversicherung', 'Techniker Krankenkasse', 'TK Erstattung', 'AOK Bayern', 'Barmer Erstattung', 'DAK-Gesundheit',
    'IKK classic', 'BKK Mobil', 'KKH', 'hkk', 'Versorgungsamt', 'Blindengeld', 'Blindenhilfe', 'Bezirk Eingliederungshilfe', 'Landesamt Beihilfe', 'Gesundheitsamt',
    'Caritasverband', 'Diakonie Sozialstation', 'Diakonisches Werk', 'Evang. Kindergarten', 'ev. Kirchengemeinde', 'ev.-luth. Pfarramt', 'kath. Pfarrei', 'Moschee Verein', 'Synagoge',
    // Nachprüfung: Arzt-Komposita, Praxen, weitere Gesundheitsberufe, ev-luth ohne Punkt
    'Hausarzt Müller', 'Facharzt Dr Lang', 'Kinderarzt Huber', 'Gemeinschaftspraxis Huber', 'Praxis Huber', 'MVZ Erlangen', 'Kieferorthopäde Schmidt', 'HNO Zentrum',
    'Orthopädie Zentrum', 'Hebamme Meier', 'Ev-Luth Kita Sonnenschein', 'Dekanat Erlangen', 'Arztrechnung', 'Ärztehaus Mitte', 'Krankenhaus Martha-Maria', 'Gewerkschaft NGG', 'Verdi Beitrag', 'FDP Spende'
  ].forEach((t) => check('[kto-art9b] erkannt: ' + t, K.art9(t)));
  check('[kto-art9b] Gegenprobe: Schwarztee (kein Arzt)', !K.art9('Teeladen Schwarztee 4,50'));
  check('[kto-art9b] Gegenprobe: Praxisweg ist eine Straße', !K.art9('Hausverwaltung Praxisweg 3 Miete'));
  // Gegenprobe: Straßennamen, normale Firmen, politische Gemeinde, Rentenversicherung (Knappschaft zahlt Renten), Ausbildungsbeihilfe
  ['Gemeinde Eckental Gebühr', 'Stadt Erlangen Wohngeld', 'Diakoniestraße 4 Miete', 'Caritasweg 2 Hausverwaltung', 'Muster Logistik GmbH Gehalt', 'Deutsche Rentenversicherung Knappschaft-Bahn-See Rente',
    'Berufsausbildungsbeihilfe Agentur', 'Stadtwerke Erlangen Strom', 'Tkani Bäckerei', 'Evangelos Pizzeria'
  ].forEach((t) => check('[kto-art9b] nicht erkannt (Gegenprobe): ' + t, !K.art9(t)));
  // Einnahmen ohne eindeutige Art: Betrag ja, Text nein; Ausgaben weg
  const r = K.lesen('03.11.2026 Gutschrift AOK Bayern Pflegegeld 347,00 H\n03.11.2026 Gutschrift Techniker Krankenkasse Erstattung 55,00 H\n04.11.2026 Lastschrift Caritas Sozialstation -80,00');
  check('[kto-art9b] Pflegegeld und Kassen-Erstattung: unklar mit Betrag, ohne Text und Vermutung; Ausgabe weg; Hinweis', kurz(r).join() === 'unklar:347,unklar:55' && r.vorschlaege.every((v) => v.geschuetzt && v.text === '' && !v.vermutung && v.daten.length === 1) && r.ausgeblendet, kurz(r));
  check('[kto-art9b] kein Art.-9-Wort in den Vorschlägen', !/AOK|Pflege|Techniker|Krankenkasse|Caritas/.test(JSON.stringify(r)));
  const rl = K.lesen('01.11.2026 Gutschrift Gehalt Evang. Kindergarten 1.500,00 H');
  check('[kto-art9b] Gehalt eines kirchlichen Trägers: Lohn mit Betrag, Text ausgeblendet', kurz(rl).join() === 'lohn:1500[einMonat]' && rl.vorschlaege[0].geschuetzt && rl.vorschlaege[0].text === '');
  const rr = K.lesen('01.11.2026 Gutschrift Deutsche Rentenversicherung Knappschaft-Bahn-See Rente 900,00');
  check('[kto-art9b] Gegenprobe: Rente der Knappschaft bleibt Rente mit Text', kurz(rr).join() === 'rente:900[einMonat]' && !rr.vorschlaege[0].geschuetzt);
}

// ---------- Prüfrunde 4 (14.12.2026): F2 Art.-9-Wortliste lückenhaft, ae/oe/ue generell; F3 mehrere Zahlungen desselben Zahlers ----------
{
  // [kto-art9c] Fehlerart „Art.-9-Wortliste“: jede Schreibweise (Umlaut, ae/oe/ue, ohne e wie bei OCR) wird erkannt
  ['Werkstatt fuer behinderte Menschen Lohn', 'Werkstatt für behinderte Menschen', 'Werkstätten für behinderte Menschen', 'WfbM Entgelt', 'Erwerbsminderungsrente', 'Hilfe zur Pflege Bezirk',
    'BG Verletztengeld', 'Verletztenrente BG Bau', 'Signal Iduna Krankentagegeld', 'Krankenhaustagegeld', 'Integrationsamt Zuschuss', 'Inklusionsamt', 'Versorgungsaemter Grundrente BVG',
    'Versorgungsämter', 'Versorgungsamter', 'Arzte Zentrum', 'Logopadie Praxis', 'Horgerate Akustik', 'Sanitatshaus', 'Gynakologie', 'Jüdische Gemeinde', 'Judische Gemeinde', 'Bundnis 90'
  ].forEach((t) => check('[kto-art9c] erkannt: ' + t, K.art9(t)));
  // Jede Wortlistenregel mit ae/oe/ue: auch ohne e erkannt (aus der Liste selbst, damit neue Einträge mitgeprüft werden)
  const quelle = require('fs').readFileSync(require('path').join(__dirname, '..', 'src', 'kontoauszug.js'), 'utf8');
  const liste = (quelle.match(/var ART9_LISTE = \[([\s\S]*?)\];/) || ['', ''])[1].match(/'([^']+)'/g) || [];
  const mitUml = liste.map((x) => x.slice(1, -1)).filter((x) => /^[a-z ]+$/.test(x) && /ae|oe|ue/.test(x) && x !== 'aerzt' && x !== 'queer'); // queer: ue ist kein Umlaut
  check('[kto-art9c] Liste gelesen (Einträge mit ae/oe/ue)', mitUml.length >= 15, mitUml.length);
  mitUml.forEach((x) => {
    const echt = x.replace(/ae/g, 'ä').replace(/oe/g, 'ö').replace(/ue/g, 'ü'), ohne = x.replace(/ae/g, 'a').replace(/oe/g, 'o').replace(/ue/g, 'u');
    check('[kto-art9c] alle Schreibweisen: ' + x, K.art9('Zahlung ' + x + ' 10,00') && K.art9('Zahlung ' + echt + ' 10,00') && K.art9('Zahlung ' + ohne + ' 10,00'), [x, echt, ohne]);
  });
  ['Teeladen Schwarztee 4,50', 'Rewe Markt', 'Kaufland Neustadt', 'Stadtwerke Muenchen Strom', 'Buecherei Stadt', 'Autohaus Kuehn', 'Gruenwald Immobilien Miete', 'Bundesagentur fuer Arbeit Arbeitslosengeld', 'Familienkasse Kindergeld'
  ].forEach((t) => check('[kto-art9c] Gegenprobe nicht erkannt: ' + t, !K.art9(t)));
  const r = K.lesen('03.11.2026 Gutschrift Werkstatt fuer behinderte Menschen Lohn 210,00 H\n05.11.2026 Gutschrift Versorgungsaemter Grundrente BVG 180,00 H\n06.11.2026 Gutschrift Integrationsamt Zuschuss 90,00 H');
  check('[kto-art9c] Werkstattlohn bleibt Lohn ohne Text, Versorgungsamt und Integrationsamt nur „unklar“ ohne Text', !/Werkstatt|behindert|Versorgung|Integration|BVG/.test(JSON.stringify(r)) && r.ausgeblendet && r.vorschlaege.every((v) => v.text === ''), kurz(r));
  // [kto-mehrfach-unklar] F3: zwei verschiedene Zahlungen desselben Zahlers im selben Monat → Hinweis „mehrfach“, nie still zusammengezählt
  const m = K.lesen('03.11.2026 Gutschrift Signal Iduna Krankentagegeld 900,00 H\n10.11.2026 Gutschrift Signal Iduna Mutterschaftsgeld 400,00 H');
  check('[kto-mehrfach-unklar] zwei Zahlungen desselben Zahlers im Monat: Hinweis „mehrere Zahlungen, bitte prüfen“, unsicher', m.vorschlaege.length === 1 ? m.vorschlaege[0].hinweise.includes('mehrfach') && m.vorschlaege[0].unsicher : m.vorschlaege.length === 2, kurz(m));
  const m2 = K.lesen('03.11.2026 Gutschrift Muster Versicherung AG Leistung 120,00 H\n15.11.2026 Gutschrift Muster Versicherung AG Leistung 80,00 H');
  check('[kto-mehrfach-unklar] unklarer Zahler zweimal im Monat (ohne Art.-9-Wort): Hinweis „mehrfach“', m2.vorschlaege.length === 1 && m2.vorschlaege[0].art === 'unklar' && m2.vorschlaege[0].hinweise.includes('mehrfach'), kurz(m2));
  const m3 = K.lesen('03.11.2026 Gutschrift Muster Versicherung AG Leistung 120,00 H\n03.12.2026 Gutschrift Muster Versicherung AG Leistung 120,00 H');
  check('[kto-mehrfach-unklar] Gegenprobe: je Monat eine Zahlung → kein „mehrfach“', m3.vorschlaege.length === 1 && !m3.vorschlaege[0].hinweise.includes('mehrfach'), kurz(m3));
  check('[kto-mehrfach-unklar] Text „mehrfach“ vorhanden (Deutsch, Einfach)', K.UI.mehrfach && K.UI.mehrfach.length === 2 && K.UI.mehrfach.every(Boolean));
}

// ---------- Fable-Prüfung PR #366 (klein 9): weitere Art.-9-Wörter, private Krankenversicherer nur im KV-Zusammenhang ----------
{
  ['EM-Rente DRV', 'Erwerbsunfähigkeitsrente', 'Unfallkasse Bayern', 'Berufsgenossenschaft Bau', 'ZBFS Bayreuth', 'VdK Mitgliedsbeitrag', 'SoVD Beitrag', 'Blindenverein Nürnberg',
    'Blindenbund', 'Gehörlosenverband', 'Hausnotruf Johanniter', 'Pflegehilfsmittel Box', 'Rehabilitation Klinik', 'Reha-Zentrum Bad Kissingen', 'Debeka Krankenversicherung',
    'Allianz Private Krankenversicherung', 'Signal Iduna Krankentagegeld', 'DKV Deutsche Krankenversicherung', 'Barmenia Krankenversicherung AG', 'HUK-Coburg Krankenversicherung',
    'Debeka Beihilfe', 'Hallesche Pflegepflichtversicherung', 'ERGO Zahnzusatzversicherung', 'Continentale Krankheitskosten'
  ].forEach((t) => check('[kto-art9d] erkannt: ' + t, K.art9(t)));
  // Gegenproben: gleiche Versicherer, aber Kfz, Haftpflicht, Hausrat, Leben; Firmen mit ähnlichem Namen
  ['Allianz Kfz-Versicherung', 'HUK-Coburg Haftpflicht', 'Debeka Kfz Beitrag', 'REHAU AG Gehalt', 'DKV Mobility Tankkarte', 'Signal Iduna Hausrat', 'Allianz Lebensversicherung',
    'ERGO Rechtsschutz', 'Union Investment Sparplan', 'Intersport Laden', 'Central Park Cafe', 'Barmenia Haftpflicht', 'Gothaer Wohngebäude'
  ].forEach((t) => check('[kto-art9d] Gegenprobe nicht erkannt: ' + t, !K.art9(t)));
}

// ---------- Prüfrunde 8 (19.12.2026), Fehlerart „falscher Wert ohne Hinweis“ [kto-r8] ----------
{
  const L = (t) => K.lesen(t).vorschlaege, kurz = (t) => L(t).map((v) => v.art + ' ' + v.betrag);
  // „sicher“: erkannt, kein Hinweis zum Betrag. Ein falscher Betrag darf nie sicher sein.
  const sicherFalsch = (t, soll) => L(t).some((v) => v.art !== 'unklar' && !v.hinweise.includes('betragPruefen') && !soll.includes(v.art + ' ' + v.betrag));
  const ist = (name, t, soll) => check('[kto-r8] ' + name, JSON.stringify(kurz(t)) === JSON.stringify(soll), JSON.stringify(L(t)));
  const hinweis = (name, t) => check('[kto-r8] ' + name + ': Hinweis „Betrag prüfen“', L(t).length > 0 && L(t).every((v) => v.hinweise.includes('betragPruefen') || v.vermutung === 'betragPruefen'), JSON.stringify(L(t)));

  // Eingabefeld: alle üblichen Schreibweisen; Mehrdeutiges ist ungültig
  [['1850', 1850], ['1.850', 1850], ['1 850', 1850], ['1.850,00', 1850], ['1.850,5', 1850.5], ['12.500', 12500], ['1.850.000', 1850000], ['1,850.00', 1850], ['1850.50', 1850.5], ['1850,5', 1850.5],
    ['0', 0], ['0,50', 0.5], ['650 €', 650], ['999', 999], ['100.000,99', 100000.99]
  ].forEach(([t, w]) => check('[kto-r8] Feld „' + t + '“ = ' + w, K.zahl(t) === w, K.zahl(t)));
  ['1,850', '1.85.0', '1.8500', '0.850', '-5', 'abc', '', '1.850,000', '1,2,3', '1850,', '.5'].forEach((t) => check('[kto-r8] Feld „' + t + '“ ungültig', Number.isNaN(K.zahl(t)), K.zahl(t)));

  // Tabelle mit Kopfzeile: Spaltenreihenfolge egal, Saldo zählt nie
  const csv = (spalten, t) => [spalten, ...[['30.01.2026', 'Muster GmbH', 'Lohn Januar', '2.262,33', '1.850,00'], ['02.01.2026', 'Vermieter Huber', 'Miete Januar', '412,33', '-650,00']]
    .map((z) => spalten.map((s) => z[['Buchung', 'Name', 'Verwendungszweck', 'Saldo', 'Betrag'].indexOf(s)]))].map((z) => z.join(t)).join('\n');
  [';', '\t'].forEach((t) => [['Buchung', 'Name', 'Verwendungszweck', 'Saldo', 'Betrag'], ['Buchung', 'Name', 'Verwendungszweck', 'Betrag', 'Saldo'], ['Buchung', 'Saldo', 'Betrag', 'Name', 'Verwendungszweck']].forEach((sp) => {
    ist('CSV ' + (t === ';' ? 'Semikolon ' : 'Tab ') + sp.join('|'), csv(sp, t), ['lohn 1850', 'miete 650']);
    check('[kto-r8] CSV ohne überflüssigen Hinweis ' + sp.join('|'), L(csv(sp, t)).every((v) => !v.unsicher), JSON.stringify(L(csv(sp, t))));
  }));
  // Ohne Kopfzeile: Betrag mit Vorzeichen zählt, immer mit Hinweis; ohne Vorzeichen unklar
  ist('Saldo davor, ein Vorzeichen', '02.01.2026;Huber;Miete Januar;412,33;EUR;-650,00;EUR', ['miete 650']); hinweis('Saldo davor', '02.01.2026;Huber;Miete Januar;412,33;EUR;-650,00;EUR');
  ['02.01.2026 Muster GmbH Lohn Januar 1.850,00 2.262,33', '30.01.2026 Muster GmbH Gehalt Brutto 3.000,00 Netto 2.010,00', '30.01.2026 Muster GmbH Gehalt Brutto 3.000,00 Netto 2.010,00 2.010,00 H'].forEach((t) => {
    hinweis(t, t); check('[kto-r8] nie 3.000 als sicherer Lohn: ' + t, !sicherFalsch(t, []), JSON.stringify(L(t)));
  });
  ist('Brutto/Netto im Text: Betrag mit H zählt', '30.01.2026 Muster GmbH Gehalt Brutto 3.000,00 Netto 2.010,00 2.010,00 H', ['lohn 2010']);
  check('[kto-r8] zweimal derselbe Betrag: kein Hinweis', !L('30.01.2026 Muster GmbH Gehalt Januar 2.010,00 2.010,00 H')[0].unsicher);

  // Lesefehler im Tausender: nur „unklar“, nicht gefunden oder richtig – nie 850 als sicherer Lohn
  ['1 850,00', '1. 850,00', 'I 850,00', 'l 850,00', '1 . 850,00', '+1 850,00', 'l.850,00', '1,850,00', '1.850, 00', '1.850.00', '12 500,00', 'O 850,00', '| 850,00'].forEach((b) => ['', ' H'].forEach((h) => {
    const t = '30.01.2026 Gutschrift Muster GmbH Gehalt ' + b + h; check('[kto-r8] Lesefehler „' + b + h + '“ nie sicher falsch', L(t).every((v) => v.art === 'unklar' || v.betrag === 1850 || v.betrag === 12500), JSON.stringify(L(t)));
  }));
  // Gegenprobe: Zahlen, die kein Tausender sind
  ['03.01.2026 Huber Miete -650,00', '03.01. 05.01. Huber Miete 650,00 S', '03.01.2026 Huber Miete Januar 2026 650,00 S', '03.01.2026 Huber Miete 01 650,00 S', '03.01.2026 Huber Miete 01/2026 650,00 S'].forEach((t) => {
    ist('kein Tausender-Verdacht: ' + t, t, ['miete 650']); check('[kto-r8] ohne Hinweis zum Betrag: ' + t, !L(t)[0].hinweise.includes('betragPruefen'), JSON.stringify(L(t)));
  });

  // Dieselben Buchungen: Betrag im Text, darüber, darunter → gleiche Werte; Betrag allein in der Zeile immer mit Hinweis
  const bu = [['Muster GmbH', 'Lohn Januar', '+1.850,00 €'], ['Deutsche Rentenversicherung', 'Witwenrente', '+480,00 €'], ['Vermieter Huber', 'Miete', '-650,00 €'], ['Stadtwerke', 'Fernwärme', '-90,00 €']];
  const soll = ['lohn 1850', 'rente 480', 'miete 650', 'heizung 90'], tag = (i) => '0' + (i + 1) + '.01.2026';
  const formen = {
    'in der Zeile': bu.map((b, i) => tag(i) + ' ' + b.join(' ')).join('\n'), 'unter dem Text': bu.map((b) => b.join('\n')).join('\n'), 'über dem Text': bu.map((b) => [b[2], b[0], b[1]].join('\n')).join('\n'),
    'unter dem Text, Datum oben': bu.map((b, i) => [tag(i)].concat(b).join('\n')).join('\n'), 'unter dem Text, Datum vor dem Betrag': bu.map((b, i) => [b[0], b[1], tag(i), b[2]].join('\n')).join('\n')
  };
  Object.keys(formen).forEach((f) => { ist('Betrag ' + f, formen[f], soll); if (f !== 'in der Zeile') hinweis('Betrag ' + f, formen[f]); });
  ['Umsätze Girokonto\n' + formen['über dem Text'], formen['unter dem Text'] + '\nSeite 1 von 2'].forEach((t) => check('[kto-r8] Aufbau nicht eindeutig: kein Betrag zugeordnet', L(t).every((v) => v.art === 'unklar'), JSON.stringify(L(t))));

  // Teilbeträge im Verwendungszweck sind keine eigene Buchung; zwei echte Buchungen bleiben zwei
  ist('Folgezeile mit Teilbeträgen', '03.01.2026 Dauerauftrag Huber -650,00\nKaltmiete 500,00 NK 150,00', ['miete 650']);
  ist('Folgezeile Brutto', '30.01.2026 Gutschrift Muster GmbH +1.850,00\nLohn 01/2026 Brutto 2.600,00', ['lohn 1850']);
  hinweis('Folgezeile', '30.01.2026 Gutschrift Muster GmbH +1.850,00\nLohn 01/2026 Brutto 2.600,00');
  ist('zwei Buchungen bleiben zwei', '03.01.2026 Huber Miete -650,00\n04.01.2026 Muster GmbH Lohn +1.850,00', ['lohn 1850', 'miete 650']);

  // Nachprüfung 19.12.2026 (N1–N8)
  const tage = [['Gutschrift Muster GmbH Lohn', '1.850,00', 'lohn 1850'], ['Gutschrift Stadt Erlangen Wohngeld', '140,00', 'wohngeld 140'], ['Dauerauftrag Huber Miete', '650,00', 'miete 650'], ['Lastschrift Stadtwerke Erdgas', '90,00', 'heizung 90']];
  [['02.01.2026'], []].forEach((kopf) => ist('Tagesüberschrift' + (kopf.length ? '' : ' fehlt') + ', vier Buchungen ohne Vorzeichen', kopf.concat(tage.map((z) => z[0] + ' ' + z[1])).join('\n'), tage.map((z) => z[2])));
  check('[kto-r8] Kartenzahlung verschluckt die Miete nicht', kurz('02.01.2026\nDauerauftrag Huber Miete 650,00\nKartenzahlung Apotheke 12,50').join() === 'miete 650');
  ist('nur erste Zeile mit Datum', '02.01.2026 Huber Miete 650,00\nStadtwerke Erdgas 90,00\nStadtwerke Strom 60,00', ['miete 650', 'heizung 90', 'strom 60']);
  const paar = (a, b, c) => [[a, b], [b, a]].map(([x, y]) => L('02.01.2026 Lastschrift ' + x + ' -50,00\n03.01.2026 Lastschrift ' + y + ' -50,00\n05.01.2026 Rücklastschrift ' + c + ' 50,00 H'));
  [['Telefon Muster GmbH', 'Stadtwerke Erdgas GmbH', 'Telefon Muster GmbH'], ['Sportverein Erlangen', 'Stadtwerke Erlangen Erdgas', 'Sportverein Erlangen'], ['Telefon Muster', 'Stadtwerke Erdgas', '']].forEach((x) => paar(...x).forEach((v) =>
    check('[kto-r8] Rückbuchung trifft nie den falschen Zahler: ' + x.join(' | '), v.some((z) => z.art === 'heizung' && z.betrag === 50 && !z.hinweise.includes('rueck')), JSON.stringify(v))));
  check('[kto-r8] nur ein gemeinsamer Ort: nicht gepaart', L('03.01.2026 Lastschrift Stadtwerke Erlangen Erdgas -50,00\n05.01.2026 Rücklastschrift Sportverein Erlangen 50,00 H').some((z) => z.art === 'heizung' && !z.hinweise.includes('rueck')));
  check('[kto-r8] Storno Alpha lässt Gehalt Beta stehen', L('02.01.2026 Gutschrift Beta GmbH Gehalt 500,00 H\n03.01.2026 Storno Alpha GmbH 500,00 S').some((z) => z.art === 'lohn' && !z.hinweise.includes('rueck')));
  // Datum und Betrag in einer Zeile ohne Text: Text darüber → richtig mit Hinweis; Text darunter → richtig, seit der Zusatzrunde ebenfalls mit Hinweis (abgeschnittenes Foto sieht genauso aus)
  const db = bu.map((b, i) => [b[0] + ' ' + b[1], tag(i) + ' ' + b[2]]);
  ist('Datum+Betrag unter dem Text', db.map((x) => x.join('\n')).join('\n'), soll); hinweis('Datum+Betrag unter dem Text', db.map((x) => x.join('\n')).join('\n'));
  ist('Datum+Betrag über dem Text', db.map((x) => x[1] + '\n' + x[0]).join('\n'), soll); hinweis('Datum+Betrag über dem Text', db.map((x) => x[1] + '\n' + x[0]).join('\n'));
  // Lesefehler: Trennzeichen × Stelle der Lücke
  ['1', 'l', 'i', 'I', '|', '12'].forEach((z) => ['', '.', ',', ':', '·', "'", ' .'].forEach((t) => ['850,00', '50,00', '0,00'].forEach((b) => check('[kto-r8] Rest „' + z + t + ' ' + b + '“ nie sicher', L('30.01.2026 Muster GmbH Gehalt ' + z + t + ' ' + b + ' H').every((v) => v.art === 'unklar')))));
  ['1.8 50,00', '18 50,00', '1.85 0,00'].forEach((b) => check('[kto-r8] Lücke „' + b + '“ nie sicher', L('30.01.2026 Muster GmbH Gehalt ' + b + ' H').every((v) => v.art === 'unklar')));
  // Brutto und Teilbeträge mit Datum in der Folgezeile
  ['30.01.2026 Gutschrift Muster GmbH 1.850,00\n30.01.2026 Lohn 01/2026 Brutto 2.600,00', 'Gutschrift Muster GmbH 1.850,00\nLohn 01/2026 Brutto 2.600,00', '30.01.2026 Muster GmbH Lohn Brutto 2.600,00'].forEach((t) => check('[kto-r8] Brutto nie als sicherer Lohn', !sicherFalsch(t, ['lohn 1850']), JSON.stringify(L(t))));
  ist('Teilbetrag mit gleichem Datum', '03.01.2026 Dauerauftrag Huber -650,00\n03.01.2026 Kaltmiete 500,00', ['miete 650']);
  // CSV: andere Zahlform, Trennzeichen im Text, unlesbare Spalte
  const K1 = 'Buchung;Name;Verwendungszweck;Saldo;Betrag\n';
  ['-650', '-650.00', '"-650,00"', '-650,00 €'].forEach((b) => ist('CSV Betrag ' + b, K1 + '02.01.2026;Huber;Miete Januar;412,33;' + b, ['miete 650']));
  ist('CSV Trennzeichen im Text', K1 + '02.01.2026;Huber;"Miete; Januar";412,33;-650,00', ['miete 650']);
  check('[kto-r8] CSV Spalte unlesbar: nie der Saldo', !sicherFalsch(K1 + '02.01.2026;Huber;Miete Januar;412,33;-6S0,00', []));
  // Saldo im Minus verschwindet nicht, Kontostand-Zeilen sind keine Buchung
  check('[kto-r8] Lohn neben negativem Saldo bleibt sichtbar', L('30.01.2026 Muster GmbH Lohn 1.850,00 -262,33').length === 1);
  ['Girokonto 1.234,56 €', 'Verfügbar 1.234,56 €'].forEach((z) => check('[kto-r8] Kontostand zählt nie: ' + z, !L(z + '\nMuster GmbH Lohn\n30.01.2026 1.850,00 €').some((v) => v.betrag === 1234.56)));
  check('[kto-r8] Kindergeld „Kind 1“ ohne Betragshinweis', !L('08.01.2026 Gutschrift Familienkasse Kindergeld Kind 01 259,00')[0].unsicher);

  // Wohnkosten-Wörter: Einmaliges, Anteile und Raten sind keine Miete
  ['Genossenschaftsanteil', 'Mietrückstand 2025', 'Miete Rate 3', 'Reparatur Wohnung', 'Mietkaution'].forEach((w) => check('[kto-r8] keine Miete: ' + w, L('03.01.2026 Lastschrift Wohnbau eG ' + w + ' -500,00').every((v) => v.art === 'unklar')));
  ['Kaltmiete', 'Grundmiete', 'Warmmiete', 'Nutzungsentgelt'].forEach((w) => ist('Miete: ' + w, '03.01.2026 Lastschrift Wohnbau eG ' + w + ' -500,00', ['miete 500']));

  // Rückbuchung: richtige Zahlung, richtiger Monat
  const rl = (a, b) => ['02.01.2026 Lastschrift ' + a + ' -50,00', '03.01.2026 Lastschrift ' + b + ' -50,00', '05.01.2026 Rücklastschrift Telefon Muster 50,00 H'].join('\n');
  [rl('Stadtwerke Erdgas Abschlag', 'Telefon Muster'), rl('Telefon Muster', 'Stadtwerke Erdgas Abschlag')].forEach((t) => { ist('Telefon zurück, Gas bleibt', t, ['heizung 50']); check('[kto-r8] Gas ohne „zurückgebucht“', !L(t)[0].hinweise.includes('rueck')); });
  check('[kto-r8] Rückbuchung mit anderem Namen paart nie', L('02.01.2026 Lastschrift Stadtwerke Erdgas -50,00\n05.01.2026 Rücklastschrift Telefon Muster 50,00 H').some((v) => v.art === 'heizung' && v.betrag === 50 && !v.hinweise.includes('rueck')));
  const monate = ['03.01.2026 Lastschrift Wohnbau eG Miete -650,00', '03.02.2026 Lastschrift Wohnbau eG Miete -650,00', '05.02.2026 Rücklastschrift Wohnbau eG Miete 650,00 H', '10.02.2026 Überweisung Wohnbau eG Miete -650,00', '03.03.2026 Lastschrift Wohnbau eG Miete -650,00'];
  [monate, monate.slice().reverse(), monate.slice(0, 4)].forEach((z, i) => { const v = L(z.join('\n'))[0]; check('[kto-r8] erneut gezahlt: 650 im Monat (' + i + ')', v.art === 'miete' && v.betrag === 650 && v.hinweise.includes('rueck') && v.werte.every((x) => x === 650), JSON.stringify(v)); });

  // Arbeitgeber, deren Name nach Leistung oder Wohnkosten klingt; Buchung ohne Datum zählt nicht in den Monat
  ['Jobcenter Musterstadt Gehalt', 'Familienkasse Bayern Gehalt'].forEach((x) => check('[kto-r8] Gehalt nie als Leistung: ' + x, L('30.01.2026 Gutschrift ' + x + ' 2.300,00 H').every((v) => v.art === 'unklar')));
  check('[kto-r8] Gehalt der Wohnungsbau GmbH nie Miete', L('30.01.2026 Muster Wohnungsbau GmbH Gehalt 2.300,00').every((v) => v.art !== 'miete'));
  const od = L('30.01.2026 Gutschrift X GmbH Gehalt 2.000,00 H\n27.02.2026 Gutschrift X GmbH Gehalt 2.000,00 H\nGutschrift X GmbH Gehalt 2.000,00 H')[0];
  check('[kto-r8] eine Buchung ohne Datum: 2.000 im Monat mit Hinweis', od.betrag === 2000 && od.hinweise.includes('betragPruefen'), JSON.stringify(od));
}

// ---------- Prüfrunde 8, Zusatzrunde (19.12.2026) [kto-r8b]: nie ein falscher Monatsbetrag ohne Hinweis ----------
{
  const L = (t) => K.lesen(t).vorschlaege, aus = (w, b) => '15.01.2026 Überweisung ' + w + ' -' + b, ein = (w, b) => '15.01.2026 Gutschrift ' + w + ' ' + b + ' H';
  const unklar = (t) => check('[kto-r8b] einmalig oder keine laufende Zahlung → unklar: ' + t, L(t).every((v) => v.art === 'unklar'), JSON.stringify(L(t)));
  const hinweis = (t, h) => check('[kto-r8b] nur mit Hinweis: ' + t, L(t).length > 0 && L(t).every((v) => v.unsicher && (!h || v.hinweise.includes(h))), JSON.stringify(L(t)));
  // 1. Abrechnung, Rechnung, Nachforderung, Rückstand
  ['Huber Nebenkostenabrechnung', 'Huber Betriebskostenabrechnung 2025', 'Huber Nebenkosten Nachforderung 2025', 'Huber Nebenkostenabr. 2025', 'Huber Heizkostenabrechnung', 'Stadtwerke Gas Jahresrechnung 2025', 'Stadtwerke Gas Verbrauchsabrechnung', 'Heizöl Müller Rechnung 4711', 'Pellets Nord Rechnung', 'Petra Unterhalt Rückstand 2025', 'Huber Differenz Miete Oktober'].forEach((w) => unklar(aus(w, '356,20')));
  ['Kindesunterhalt Rückstand', 'X GmbH Gehalt Nachberechnung', 'Deutsche Rentenversicherung Rente Nachberechnung', 'Pensionskasse Kapitalauszahlung', 'Pension Seeblick Anzahlung'].forEach((w) => unklar(ein(w, '900,00')));
  // 2. mehrere Monate, Teilmonat, Jahr
  ['Huber Miete Dezember und Januar', 'Huber Miete 1-2/2026', 'Huber Miete 01-03/2026', 'Huber Miete 01 bis 03/2026', 'Stadtwerke Erdgas Abschlag 1. Quartal 2026', 'Stadtwerke Erdgas Abschlag jährlich', 'Petra Unterhalt Okt-Dez'].forEach((w) => hinweis(aus(w, '1.300,00'), 'einMonat'));
  ['Kindesunterhalt Okt-Dez', 'X GmbH Gehalt 01/2026 und 02/2026', 'Versicherung Rente jährlich', 'Arbeitslosengeld 15.01.-31.01.2026', 'AOK Krankengeld 05.01.26-18.01.26', 'Kinderkrankengeld', 'Elterngeld 1.-2. Lebensmonat', 'Elterngeld 1. und 2. Lebensmonat'].forEach((w) => hinweis(ein(w, '620,00'), 'einMonat'));
  hinweis(ein('X GmbH Gehalt', '1.850,00'), 'einMonat'); hinweis(aus('Huber Miete', '650,00'), 'einMonat');
  check('[kto-r8b] Zeitraum im Buchungstext bleibt sichtbar', ['01-03/2026', '15.01.-31.01.2026', '05.01.26-18.01.26'].every((x) => K.maskieren('Miete ' + x) === 'Miete ' + x) && !/4711/.test(K.maskieren('DE89370400440532013000 471112345')));
  // Nachprüfung #402, Fund 4: weitere Schreibweisen, Vorschuss, Rest, Namen und Nummern sind kein Monat
  ['Huber Miete 11 u. 12/2026', 'Huber Miete 11. und 12.2026', 'Huber Miete 11.+12.2026', 'Huber Miete 10.-12.2026', 'Huber Miete 11 12/2026', 'Huber Miete Oktober-12/2026', 'Huber Miete 11/26 und 12/26', 'Huber Miete 11/26-12/26', 'Huber Miete 11.26 und 12.26', 'Huber Miete 11/26 bis 01/27', 'Huber doppelte Miete Dezember', 'Huber Miete zwei Monate bis Dezember', 'Stadtwerke Erdgas Abschlag Q4 2026', 'Stadtwerke Erdgas Abschlag zweimonatlich', 'Stadtwerke Erdgas Abschlag 2-monatlich', 'Stadtwerke Erdgas Abschlag Vierteljahr', 'Huber Miete Rest Dezember', 'Huber Miete Dezember Teil 1', 'Huber Miete Dezember halb', 'Huber Miete Dezember und Nebenkosten 2025',
    'Jan Meyer Miete', 'August Maier Miete', 'Miete August Maier', 'Anna Mai Miete Wohnung', 'Juni Huber Miete', 'Huber Miete Whg 12/24', 'Huber Miete Vertrag 4-25', 'Huber Miete Musterstr. 5.24', 'Huber Miete Nr 3/30'].forEach((w) => hinweis(aus(w, '1.300,00')));
  ['Muster GmbH Lohn Abschlag', 'Muster GmbH Abschlagszahlung Lohn Dezember', 'Muster GmbH Gehalt Rest Dezember', 'Elterngeld 1.,2. Lebensmonat', 'Muster GmbH Gehalt Dezember inkl. Weihn.geld', 'Muster GmbH Gehalt Dezember u. Nachzlg'].forEach((w) => hinweis(ein(w, '1.300,00')));
  ['Makler Immobilien Miete Januar', 'Notar Dr. Huber Miete Januar', 'Hotel Garni Miete Januar', 'Auto-Müller Miete Januar'].forEach((w) => check('[kto-r8b] Vermieter mit Berufsnamen bleibt Miete: ' + w, L(aus(w, '650,00')).some((v) => v.art === 'miete' && !v.unsicher), JSON.stringify(L(aus(w, '650,00')))));
  check('[kto-r8b] Gehalt mit Fahrtkosten bleibt Lohn', L(ein('X GmbH Gehalt Januar mit Fahrtkosten', '1.850,00'))[0].art === 'lohn');
  // 3. Sonderzahlungen im Lohn
  ['Weihnachtszuwendung', 'Weihnachtsgeld', '13. Monatslohn', '13. Monatsgehalt', '14. Gehalt', 'Sonderzuwendung', 'Jahresleistung', 'Urlaubsabgeltung', 'Bonuszahlung', 'Provision', 'Inflationsausgleich'].forEach((w) => { const t = ein('X GmbH Gehalt Januar inkl. ' + w, '2.900,00'); check('[kto-r8b] Sonderzahlung erkannt: ' + w, L(t).every((v) => v.art === 'unklar' || v.hinweise.includes('sonder')), JSON.stringify(L(t))); });
  // 4. abgeschnittenes Foto: Beträge rutschen um eine Buchung → nie sicher
  hinweis('30.01.2026 -45,00 €\nHuber Miete Januar\n02.01.2026 -650,00 €\nStadtwerke Erdgas Abschlag\n05.01.2026 -90,00 €\nTelekom Internet', 'betragPruefen');
  // 5. Absender oder Einzelwort genügt nicht
  ['Deutsche Rentenversicherung Übergangsgeld', 'Deutsche Rentenversicherung Reisekosten', 'Deutsche Rentenversicherung Fahrtkosten'].forEach((w) => unklar(ein(w, '70,00')));
  hinweis(ein('Deutsche Rentenversicherung Zuschuss KV Januar', '70,00'));
  ['Gas Wasser Müller Installateur', 'Installateur Heizung Wartung', 'Schornsteinfeger Heizung'].forEach((w) => unklar(aus(w, '320,00')));
  ['Miete Parkplatz', 'Miete Rauchmelder', 'Miete Router', 'Miete Ferienwohnung', 'Nebenkosten Notar', 'Hausverwaltung WEG Musterstr Hausgeld'].forEach((w) => unklar(aus(w, '320,00')));
  // Gegenprobe: klarer Monat oder gleiche Zahlung in zwei Monaten → richtiger Betrag, ohne unnötigen Hinweis
  [[aus('Huber Miete Januar', '650,00'), 'miete', 650], [aus('Huber Miete 01/2026', '650,00'), 'miete', 650], [aus('Dauerauftrag Huber Miete', '650,00'), 'miete', 650], [aus('Stadtwerke Erdgas Abschlag', '90,00'), 'heizung', 90], [aus('Stadtwerke Erdgas Abschlag Rechnung 123', '90,00'), 'heizung', 90],
    [ein('X GmbH Gehalt Januar', '1.850,00'), 'lohn', 1850], [ein('X GmbH Gehaltsabrechnung 01/2026', '1.850,00'), 'lohn', 1850], [ein('Arbeitslosengeld 01.01.-31.01.2026', '980,00'), 'alg', 980], [ein('Elterngeld 3. Lebensmonat', '900,00'), 'eg', 900], [ein('Renten Service Rente 01.2026', '1.100,00'), 'rente', 1100], [ein('Petra Kindesunterhalt Mai', '400,00'), 'unterhaltKind', 400]
  ].forEach(([t, art, b]) => check('[kto-r8b] Gegenprobe ohne Hinweis: ' + t, L(t).length === 1 && L(t)[0].art === art && L(t)[0].betrag === b && !L(t)[0].unsicher, JSON.stringify(L(t))));
  check('[kto-r8b] ein Monat mit kurzem Jahr bleibt sicher', !L(aus('Huber Miete 12/26', '650,00'))[0].unsicher);
  const zwei = L('02.01.2026 Huber Miete -650,00\n02.02.2026 Huber Miete -650,00')[0]; check('[kto-r8b] gleiche Zahlung in zwei Monaten: keine Frage nach dem Monat', zwei.betrag === 650 && !zwei.hinweise.includes('einMonat'), JSON.stringify(zwei));
  // comdirect: „Übertrag / Überweisung“ ist eine Buchung, „Übertrag“ allein eine Summenzeile
  check('[kto-r8b] „Übertrag / Überweisung“ fällt nicht still weg', L('02.01.2026 Übertrag / Überweisung Huber Miete Januar -650,00').some((v) => v.art === 'miete') && !L('Übertrag auf Blatt 2 Huber Miete Januar -650,00').length);
}

// ---------- Kein Speichern: Modul greift nicht auf Speicher oder Netz zu ----------
{
  const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'src', 'kontoauszug.js'), 'utf8');
  check('Modul: kein localStorage, kein Store, kein fetch, kein XMLHttpRequest', !/localStorage|sessionStorage|Store\.|fetch\(|XMLHttpRequest|sendBeacon|indexedDB|WebSocket|innerHTML|insertAdjacentHTML|document\.cookie/.test(src));
}

console.log(fails ? fails + ' von ' + n + ' Prüfungen fehlgeschlagen' : 'kontoauszug: ' + n + ' Prüfungen ok');
process.exit(fails ? 1 : 0);
