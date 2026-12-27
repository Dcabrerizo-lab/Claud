// Tests: Brief einlesen (erweiterungen/brief-lesen.js). Beispieltexte im üblichen Aufbau der Briefe, wie sie aus einer PDF
// oder der Texterkennung kommen (mit Zeilenumbrüchen, Tausenderpunkten, Spalten). Echte geschwärzte Briefe ergänzen die Tests später.
'use strict';
const L = require('../../erweiterungen/brief-lesen.js');
let n = 0, f = 0;
const ok = (name, c, info) => { n++; if (!c) { f++; console.log('FEHLER', name, info !== undefined ? JSON.stringify(info) : ''); } };

const JC = `Jobcenter Musterstadt
Datum: 12.03.2026
Bescheid über Leistungen zur Sicherung des Lebensunterhalts nach dem Zweiten Buch Sozialgesetzbuch (SGB II) – Grundsicherungsgeld
Bewilligungszeitraum 01.04.2026 bis 31.03.2027
Berechnungsbogen für die Bedarfsgemeinschaft
                                   Person 1     Person 2     Gesamt
Regelbedarf                         563,00       357,00      920,00
Mehrbedarf für Alleinerziehende      67,56                    67,56
Mehrbedarf dezentrale Warmwasserversorgung 12,95   4,82      17,77
Grundmiete 520,00
Nebenkosten 140,00
Heizkosten 95,00
Kosten der Unterkunft und Heizung                            755,00
Kindergeld                                       259,00      259,00
Anzurechnendes Einkommen                         0,00        0,00
Zahlbetrag monatlich                                       1.501,33`;
const r = L.lies(JC);
ok('Jobcenter erkannt', r.art === 'jc', r.art);
ok('Datum des Bescheids', r.datum === '2026-03-12', r.datum);
ok('Regelbedarf: Spalte Gesamt', r.felder['bs-b-regel'] === 920, r.felder);
ok('Mehrbedarf Alleinerziehende', r.felder['bs-b-ae'] === 67.56);
ok('Mehrbedarf Warmwasser', r.felder['bs-b-ww'] === 17.77);
ok('Unterkunft und Heizung', r.felder['bs-b-kdu'] === 755);
ok('Kindergeld', r.felder['bs-b-kg'] === 259);
ok('Einkommen ohne Kindergeld-Zeile', r.felder['bs-b-eink'] === 0);
ok('Zahlbetrag mit Tausenderpunkt', r.felder['bs-b-zahl'] === 1501.33, r.felder['bs-b-zahl']);
ok('Miete = Grundmiete + Nebenkosten', r.felder['bs-miete'] === 660, r.felder['bs-miete']);
ok('Heizkosten', r.felder['bs-heiz'] === 95);

const WG = `Stadt Musterstadt – Wohngeldbehörde
Musterstadt, den 02.02.2026
Wohngeldbescheid
Ihnen wird Wohngeld in Höhe von 214,00 EUR monatlich bewilligt.
Anzahl der zu berücksichtigenden Haushaltsmitglieder: 3 Haushaltsmitglieder
Bruttokaltmiete 780,00 €
zu berücksichtigende Miete 702,00 €
monatliches Gesamteinkommen 1.845,20 €`;
const w = L.lies(WG);
ok('Wohngeld erkannt', w.art === 'wg', w.art);
ok('Wohngeld-Betrag', w.felder['wg-b-wg'] === 214, w.felder);
ok('Gesamteinkommen', w.felder['wg-b-eink'] === 1845.2);
ok('Zu berücksichtigende Miete', w.felder['wg-b-miete'] === 702);
ok('Haushaltsmitglieder', w.felder['wg-n'] === 3);
ok('Datum aus „den 02.02.2026“', w.datum === '2026-02-02', w.datum);

const KIZ = `Familienkasse Bayern Süd
Bescheid vom 05.01.2026
Kinderzuschlag nach § 6a Bundeskindergeldgesetz (BKGG)
Bedarf der Eltern 1.651,00 €
Einkommen der Eltern 1.522,00 €
Kinderzuschlag insgesamt monatlich 594,00 €`;
const k = L.lies(KIZ);
ok('Kinderzuschlag erkannt', k.art === 'fk', k.art);
// [r9-kizbrief] Aufbau von Seite 1 eines Bescheids der Familienkasse (2025, kiz-30), Text nachgestellt, Personen erfunden
const kizBrief = (satz) => `Familienkasse Bayern Süd, 93013 Regensburg\nFrau\nErika Beispiel\nMusterweg 2\n83000 Musterstadt\nMein Zeichen: F00.XX - KG-Nr. 000FK000000\nKindergeldnummer: 000FK000000\nServicetelefon: 0800 4 5555 30 *\nDatum: 08. September 2026\nKinderzuschlag nach § 6a Bundeskindergeldgesetz (BKGG)\nSehr geehrte Frau Beispiel,\n${satz}\nDer Kinderzuschlag wird für einen Bewilligungszeitraum von sechs Monaten bewilligt\n(§ 6a Absatz 7 Satz 1 BKGG).`;
const kbJa = 'auf Ihren Antrag vom 03.09.2026 bewilligen wir Ihnen Kinderzuschlag für die Kinder Max\nBeispiel und Mia Beispiel für den Zeitraum von Oktober 2026 bis einschließlich März 2027.\n';
const kb = (satz) => L.lies(kizBrief(satz));
for (const [was, satz, soll] of [
  ['zwei Zeiträume, Betrag in der nächsten Zeile', kbJa + 'Der Kinderzuschlag beträgt\n1.) für den Zeitraum von Oktober 2026 bis einschließlich Dezember 2026 monatlich\n389,00 Euro,\n2.) für den Zeitraum von Januar 2027 bis einschließlich März 2027 monatlich 389,00 Euro.', 389],
  ['verschiedene Beträge → erster Zeitraum', kbJa + 'Der Kinderzuschlag beträgt\n1.) für den Zeitraum von Oktober 2026 bis einschließlich Dezember 2026 monatlich 389,00 Euro,\n2.) für den Zeitraum von Januar 2027 bis einschließlich März 2027 monatlich 402,00 Euro.', 389],
  ['ein Betrag ohne Zeitraum', kbJa + 'Der Kinderzuschlag beträgt monatlich 1.188,00 Euro.', 1188],
  ['Höchstbetrag auf Seite 2 verdrängt den bewilligten Betrag nicht', 'Der Kinderzuschlag beträgt höchstens monatlich 297,00 Euro je Kind.\n' + kbJa + 'Der Kinderzuschlag beträgt\n1.) für den Zeitraum von Oktober 2026 bis einschließlich Dezember 2026 monatlich\n389,00 Euro.', 389],
  ['Höchstbetrag je Kind ist kein Betrag des Bescheids', kbJa + 'Der Kinderzuschlag beträgt höchstens monatlich 297,00 Euro je Kind.', undefined]
]) { const x = kb(satz); ok('[r9-kizbrief] ' + was, x.art === 'fk' && x.bescheid === true && x.felder['kz-b-kiz'] === soll && x.datum === '2026-09-08' && x.felder['kz-kgnr'] === '000FK000000', [x.bescheid, x.felder]); }
// Berechnungsbogen als Tabelle (erfundenes Beispiel, 20.12.2026): Elterneinkommen, nicht das „übersteigende“ und nicht der Minderungsbetrag aus der Begründung
const kbTab = kb(kbJa + 'Für den Zeitraum erhalten Sie monatlich einen Kinderzuschlag in Höhe von insgesamt 459,00 EUR.\nDer Höchstbetrag des Kinderzuschlags beträgt derzeit 297,00 EUR je Kind (insgesamt 594,00 EUR). Da Ihr anrechenbares Elterneinkommen Ihren eigenen Bedarf übersteigt, werden 45 Prozent angerechnet (Minderungsbetrag: 135,00 EUR).\nGesamtbedarf der Eltern\t1.687,00 EUR\nBruttoeinkommen aus Erwerbstätigkeit\t2.800,00 EUR\nAnrechenbares Elterneinkommen\t1.987,00 EUR\nÜbersteigendes Elterneinkommen (B minus A)\t300,00 EUR\t1.987,00 EUR − 1.687,00 EUR\nAbzgl. übersteigendes Elterneinkommen (aus C)\t− 135,00 EUR\nAuszuzahlender Kinderzuschlag\t459,00 EUR\t229,50 EUR je Kind').felder;
ok('[r9-kizbrief] Berechnungsbogen: Bedarf, Elterneinkommen und Betrag', kbTab['kz-b-bedarf'] === 1687 && kbTab['kz-b-eink'] === 1987 && kbTab['kz-b-kiz'] === 459, kbTab);
const kbSp = 'Bundesagentur für Arbeit      Kindergeld-Nr.:\n      000FK000000\nFamilienkasse Bayern Süd      (Bitte bei jeder Vorsprache oder Schriftwechsel\n      angeben)\nDatum: 15.03.2026\nBescheid über Kinderzuschlag nach dem Bundeskindergeldgesetz (BKGG)\nFür den Zeitraum von März 2026 bis August 2026 erhalten Sie monatlich einen Kinderzuschlag in Höhe von\ninsgesamt 459,00 EUR.\nDer laufende monatliche Betrag in Höhe von 459,00 EUR wird überwiesen.';
ok('[r9-kizbrief] Betrag erst in der nächsten Zeile; Nachbarspalte steht nicht beim Empfänger', L.lies(kbSp).felder['kz-b-kiz'] === 459 && L.kennungen(kbSp).stelle === 'Familienkasse Bayern Süd', [L.lies(kbSp).felder, L.kennungen(kbSp).stelle]);
ok('[r9-kizbrief] Herkunft nennt den Zeitraum', /Oktober 2026 bis einschließlich Dezember 2026/.test(JSON.stringify(kb(kbJa + 'Der Kinderzuschlag beträgt\n1.) für den Zeitraum von Oktober 2026 bis einschließlich Dezember 2026 monatlich 389,00 Euro,\n2.) für den Zeitraum von Januar 2027 bis einschließlich März 2027 monatlich 402,00 Euro.').herkunft)));
const kbF = (satz) => kb(kbJa + satz).felder;
for (const [was, satz, kiz, eink] of [
  ['Brutto des Elterneinkommens ist nicht das angerechnete', 'Der Kinderzuschlag beträgt monatlich 495,00 Euro.\nElterneinkommen aus Erwerbstätigkeit 3.000,00 EUR\nAnrechenbares Elterneinkommen 1.872,00 EUR', 495, 1872],
  ['kurze Zeile hinter dem Elterneinkommen stört nicht', 'Der Kinderzuschlag beträgt monatlich 495,00 Euro.\nAnrechenbares Elterneinkommen 1.872,00 EUR\nRechtsbehelfsbelehrung', 495, 1872],
  ['Elterneinkommen über dem Bedarf wird nicht gelesen', 'Der Kinderzuschlag beträgt monatlich 405,00 Euro.\nElterneinkommen über dem Bedarf 421,00 EUR\nAnzurechnendes Elterneinkommen (45 Prozent) 189,45 EUR', 405, undefined],
  ['Nachzahlung ist nicht der Monatsbetrag', 'Gesamtauszahlungsbetrag 1.185,00 Euro\nDer laufende Kinderzuschlag beträgt ab Januar 2027 monatlich 395,00 Euro.', 395, undefined],
  ['nur Nachzahlung → leer', 'Gesamtauszahlungsbetrag 1.185,00 Euro', undefined, undefined],
  ['insgesamt und je Kind in einer Zeile → insgesamt', 'Kinderzuschlag monatlich insgesamt 594,00 Euro (297,00 Euro je Kind)', 594, undefined]
]) { const f = kbF(satz); ok('[r9-kizbrief] ' + was, f['kz-b-kiz'] === kiz && f['kz-b-eink'] === eink, f); }
ok('[r9-kizbrief] Hinweis „kann zur Aufhebung führen“ löscht den Betrag nicht; Nachzahlung ist nicht der Monatsbetrag', kbF('Der Kinderzuschlag beträgt monatlich 495,00 Euro.\nFalsche Angaben können zur Aufhebung der Bewilligung von Kinderzuschlag führen. Die Bewilligung wird aufgehoben, wenn Sie umziehen.')['kz-b-kiz'] === 495 && kbF('Nachzahlung Kinderzuschlag insgesamt 1.485,00 Euro\nAb Januar 2027 beträgt der Kinderzuschlag monatlich 495,00 Euro.')['kz-b-kiz'] === 495, kbF('Nachzahlung Kinderzuschlag insgesamt 1.485,00 Euro\nAb Januar 2027 beträgt der Kinderzuschlag monatlich 495,00 Euro.'));
ok('[r9-kizbrief] Neuer Bescheid erwähnt die Aufhebung des alten: Betrag bleibt', kbF('Die frühere Bewilligung vom 03.03.2026 wurde aufgehoben.\nDer Kinderzuschlag beträgt monatlich 395,00 Euro.')['kz-b-kiz'] === 395);
ok('[r9-kizbrief] Aufhebung: Betrag bleibt leer', L.lies(kizBrief('Aufhebung der Bewilligung von Kinderzuschlag\ndie Bewilligung vom 03.03.2026 wird ab Oktober 2026 aufgehoben.\nDer Kinderzuschlag beträgt für den Zeitraum von April 2026 bis September 2026 monatlich 389,00 Euro.')).felder['kz-b-kiz'] === undefined);
const kbZ = (b) => kb(kbJa + `Der Kinderzuschlag beträgt\n1.) für den Zeitraum von Oktober 2026 bis einschließlich Dezember 2026 monatlich 389,00 Euro,\n2.) für den Zeitraum von Januar 2027 bis einschließlich März 2027 monatlich ${b} Euro.`).zeitBetraege;
ok('[r9-kizzeit] verschiedene Beträge je Zeitraum werden gemeldet, gleiche nicht', JSON.stringify(kbZ('402,00')) === '[389,402]' && kbZ('389,00') === undefined, [kbZ('402,00'), kbZ('389,00')]);
// [r9-prosa] Aufbau eines Schulungsmusters (20.12.2026), Text gekürzt und nachgestellt
const prJ = (satz) => L.lies('Jobcenter Musterstadt      BG-Nummer:\n      74102BG0000000\nDatum: 17.03.2026\nBewilligungsbescheid über Leistungen zur Sicherung des Lebensunterhalts nach dem SGB II\nRegelbedarf 563,00 EUR\n' + satz);
const pj1 = prJ('Ihre tatsächlichen Aufwendungen für die Unterkunft betragen monatlich 635,00 EUR (550,00 EUR\nBruttokaltmiete zuzüglich 85,00 EUR Heizkostenvorauszahlung). Es werden daher nur die\nangemessenen Kosten der Unterkunft in Höhe von 425,00 EUR zuzüglich 70,00 EUR Heizkosten\n(insgesamt 495,00 EUR) berücksichtigt.').felder;
ok('[r9-prosa] Jobcenter, Begründung in Sätzen: 495 = 425 + 70, nicht die tatsächlichen Kosten', pj1['bs-b-kdu'] === 495 && pj1['bs-miete'] === 425 && pj1['bs-heiz'] === 70, pj1);
const pj2 = prJ('Anerkannte Bruttokaltmiete (tatsächlich: 550,00 EUR) 425,00 EUR\nAnerkannte Heizkosten (tatsächlich: 85,00 EUR) 70,00 EUR\nAnerkannte Gesamt-KdU 495,00 EUR').felder;
ok('[r9-prosa] Tabelle mit „(tatsächlich: …)“: der anerkannte Betrag zählt', pj2['bs-b-kdu'] === 495 && pj2['bs-heiz'] === 70, pj2);
const pj3 = prJ('angemessene Kosten der Unterkunft in Höhe von 425,00 EUR zuzüglich 70,00 EUR Heizkosten (insgesamt 595,00 EUR)').felder;
ok('[r9-prosa] Gegenprobe: Summe geht nicht auf → nichts erfinden', pj3['bs-b-kdu'] === undefined && pj3['bs-heiz'] === undefined, pj3);
// Übersicht, Personentabelle, Begründung in Sätzen und Berechnungsbogen in einem Bescheid (Aufbau eines Trainingspakets, 20.12.2026; nachgestellt)
const pj4 = L.lies(`Jobcenter Musterstadt
BG-Nummer: 74102BG0000000
Datum: 17.03.2026
Weiterbewilligungsbescheid über Leistungen zur Sicherung des Lebensunterhalts nach dem SGB II
 Zeitraum                    Regelbedarfe    Mehrbedarfe    Bedarfe KdU    Einkommen    Gesamtbetrag
 01.04.2026 – 30.09.2026       920,00 EUR       0,00 EUR     545,00 EUR   620,00 EUR     845,00 EUR
Zu den Regelbedarfen (§ 20 SGB II): Für Sie wird der Regelbedarf für Alleinstehende (Regelbedarfsstufe 1)
in Höhe von 563,00 EUR anerkannt. Für Ihr Kind wird der Regelbedarf für Kinder bis zur
Vollendung des 6. Lebensjahres (Regelbedarfsstufe 6) in Höhe von 357,00 EUR berücksichtigt.
Es werden nur die angemessenen Kosten der Unterkunft in Höhe von 475,00 EUR zuzüglich pauschal
70,00 EUR Heizkosten (insgesamt 545,00 EUR) je zur Hälfte auf die Mitglieder der Bedarfsgemeinschaft aufgeteilt.
Berechnungsposition                                  Person A      Person B      Gesamt BG
Regelbedarf (§ 20 SGB II)                          563,00 EUR    357,00 EUR    920,00 EUR
Mehrbedarf Alleinerziehende (§ 21 Abs. 3 SGB II)     0,00 EUR      0,00 EUR      0,00 EUR
Anerkannte Bruttokaltmiete (tatsächlich: 650,00 €) 237,50 EUR    237,50 EUR    475,00 EUR
Anerkannte Heizkosten (tatsächlich: 85,00 €)        35,00 EUR     35,00 EUR     70,00 EUR
Gesamtbedarf                                       835,50 EUR    629,50 EUR  1.465,00 EUR
Kindergeld (§ 11 Abs. 1 Satz 5 SGB II)               0,00 EUR    259,00 EUR    259,00 EUR
Anzurechnendes Gesamteinkommen                     361,00 EUR    259,00 EUR    620,00 EUR
Auszahlungsbetrag monatlich                        474,50 EUR    370,50 EUR    845,00 EUR`).felder;
ok('[r9-prosa] Jobcenter, ganzer Bescheid: alle Beträge aus der Tabelle, Einkommen ohne Kindergeld', pj4['bs-b-regel'] === 920 && pj4['bs-b-ae'] === 0 && pj4['bs-b-kdu'] === 545 && pj4['bs-miete'] === 475 && pj4['bs-heiz'] === 70 && pj4['bs-b-eink'] === 361 && pj4['bs-b-kg'] === 259 && pj4['bs-b-zahl'] === 845, pj4);
// [r9-gesamteink] Kindergeld im Gesamteinkommen: entscheidet die Rechnung des Bescheids (Bedarf 2.102, Einkommen 752, Kindergeld 259, Zahlbetrag 1.091)
const ge = (zeilen) => { const f = prJ('Gesamtbedarf 2.102,00 EUR\n' + zeilen).felder; return [f['bs-b-eink'], f['bs-b-kg']]; };
for (const [was, zeilen, eink, kg] of [
  ['enthalten → abziehen', 'Kindergeld 259,00 EUR\nAnzurechnendes Gesamteinkommen 1.011,00 EUR\nZahlbetrag 1.091,00 EUR', 752, 259],
  ['enthalten, mit Sofortzuschlag', 'Kindergeld 259,00 EUR\nAnzurechnendes Gesamteinkommen 1.011,00 EUR\nSofortzuschlag 25,00 EUR\nZahlbetrag 1.116,00 EUR', 752, 259],
  ['daneben → nicht abziehen', 'Anzurechnendes Gesamteinkommen 752,00 EUR\nKindergeld 259,00 EUR\nZahlbetrag 1.091,00 EUR', 752, 259],
  ['nur „Einkommen des Kindes“ → leer', 'Einkommen des Kindes Lena 259,00 EUR\nAnzurechnendes Gesamteinkommen 1.011,00 EUR\nZahlbetrag 1.091,00 EUR', undefined, undefined],
  ['Rechnung geht nicht auf → leer', 'Kindergeld 259,00 EUR\nAnzurechnendes Gesamteinkommen 900,00 EUR\nZahlbetrag 1.091,00 EUR', undefined, 259],
  ['ohne Kinder → bleibt', 'Anzurechnendes Gesamteinkommen 1.011,00 EUR\nZahlbetrag 1.091,00 EUR', 1011, undefined]
]) { const x = ge(zeilen); ok('[r9-gesamteink] ' + was, x[0] === eink && x[1] === kg, x); }
for (const [was, art, a] of [['Jobcenter', 'bs', prJ], ['Sozialamt', 'ga', (t) => L.lies('Stadt Musterstadt, Sozialamt\nDatum: 19.03.2026\nBescheid über Grundsicherung im Alter nach dem SGB XII\n' + t)]]) for (const g of ['KdU-Obergrenze für eine Person 550,00 EUR', 'KdU-Richtwert 550,00 EUR', 'Angemessenheitsgrenze der Kosten der Unterkunft 550,00 EUR'])
  for (const vorn of [true, false]) { const k = 'Kosten der Unterkunft und Heizung 630,00 EUR', f = a(vorn ? g + '\n' + k : k + '\n' + g).felder; ok(`[r9-prosa] ${was}: „${g}“ ${vorn ? 'vor' : 'nach'} der Zeile ist nicht der anerkannte Betrag`, f[art + '-b-kdu'] === 630, f); }
for (const [was, art, a] of [['Jobcenter', 'bs', prJ], ['Sozialamt', 'ga', (t) => L.lies('Stadt Musterstadt, Sozialamt\nDatum: 19.03.2026\nBescheid über Grundsicherung im Alter nach dem SGB XII\n' + t)]]) {
  const W = 'Kosten der Unterkunft und Heizung', kd = (t) => a(t).felder[art + '-b-kdu'], hz = (t) => a(t).felder[art + '-heiz'];
  ok(`[r9-prosa] ${was}: „Anerkannte …“ geht vor „Angemessene …“ und „Tatsächliche …“, egal in welcher Reihenfolge`, [`Angemessene ${W} 550,00\nAnerkannte ${W} 630,00`, `Tatsächliche ${W} 700,00\nAnerkannte ${W} 630,00`, `Anerkannte ${W} 630,00\nTatsächliche ${W} 700,00`, `${W} 630,00\nAngemessene ${W} 550,00`].every((t) => kd(t) === 630));
  // Paket 1, Punkt 5 (21.12.2026): „Tatsächliche …“ allein ist der Betrag der Person, nur mit passendem Gesamtbedarf übernommen (Test [p1-tats])
  ok(`[r9-prosa] ${was}: nur eine Zeile bleibt lesbar, zwei verschiedene ohne „Anerkannte“ bleiben leer`, kd(`Tatsächliche ${W} 700,00`) === undefined && kd(`Regelbedarf 563,00\nTatsächliche ${W} 700,00\nGesamtbedarf 1.263,00`) === 700 && kd('Unterkunft und Heizung (tatsächliche Aufwendungen) 700,00') === 700 && kd('Unterkunft und Heizung (bis zur Angemessenheitsgrenze) 630,00') === 630 && kd(`Tatsächliche ${W} 700,00\nAngemessene ${W} 550,00`) === undefined);
  ok(`[r9-prosa] ${was}: Heizkosten genauso`, hz('Tatsächliche Heizkosten 95,00\nAnerkannte Heizkosten 80,00') === 80 && hz('Heizkosten 95,00\nAnerkannte Heizkosten 80,00') === 80 && hz('Tatsächliche Heizkosten 95,00') === 95);
}
ok('[r9-gesamteink] „Summe der Bedarfe“ oder nur Regelbedarf und Unterkunft statt Gesamtbedarf', ['Summe der Bedarfe 1.263,00 EUR\n', ''].every((g) => { const f = prJ('Kosten der Unterkunft und Heizung 700,00 EUR\n' + g + 'Kindergeld 259,00 EUR\nEinkommen insgesamt 659,00 EUR\nZahlbetrag 604,00 EUR').felder; return f['bs-b-eink'] === 400 && f['bs-b-kg'] === 259; }));
ok('[r9-prosa] „Summe Regelbedarfe“ vor oder nach den Zeilen je Person', ['Summe Regelbedarfe 1.402,00 EUR\nRegelbedarf Person A 506,00 EUR\nRegelbedarf Person B 506,00 EUR\nRegelbedarf Kind 390,00 EUR', 'Regelbedarf Person A 506,00 EUR\nRegelbedarf Person B 506,00 EUR\nRegelbedarf Kind 390,00 EUR\nSumme Regelbedarfe 1.402,00 EUR'].every((t) => L.lies('Jobcenter Musterstadt\nDatum: 17.03.2026\nBewilligungsbescheid Leistungen nach dem SGB II\n' + t).felder['bs-b-regel'] === 1402));
const ps1 = L.lies('Stadt Musterstadt, Sozialamt\nDatum: 19.03.2026\nBewilligungsbescheid über Grundsicherung im Alter (4. Kapitel SGB XII)\nFür Ihren Lebensunterhalt wird der maßgebende Regelbedarf der Regelbedarfsstufe 1 (§ 28 SGB XII) in Höhe\nvon 563,00 EUR anerkannt. Von Ihren monatlichen\nHeizkostenvorauszahlungen in Höhe von 70,00 EUR wird ein angemessener Richtwert in Höhe von 50,00\nEUR anerkannt.\nRegelbedarf Alleinstehender (Regelbedarfsstufe 1)   § 28 SGB XII   563,00 EUR\nHeizkosten (tatsächlich: 70,00 EUR)   pauschaler Richtwert   50,00 EUR\nAnzurechnendes Einkommen monatlich   840,00 EUR\nMonatlicher Auszahlungsbetrag   323,00 EUR').felder;
ok('[r9-prosa] Sozialamt: Regelbedarf und anerkannte Heizkosten aus der Tabelle', ps1['ga-b-regel'] === 563 && ps1['ga-heiz'] === 50 && ps1['ga-b-eink'] === 840 && ps1['ga-b-zahl'] === 323, ps1);
const prW = (satz) => L.lies('Landratsamt Musterkreis\nWohngeldbehörde\nDatum: 16.03.2026\nWohngeldbescheid nach dem Wohngeldgesetz (WoGG)\n' + satz).felder['wg-b-miete'];
ok('[r9-prosa] Wohngeld: „insgesamt 718,60 EUR zu berücksichtigende Miete“, nicht der Höchstbetrag', prW('wird der Höchstbetrag\nvon 576,00 EUR angesetzt und um die Heizkostenkomponente von\n142,60 EUR auf insgesamt 718,60 EUR zu berücksichtigende Miete erhöht.') === 718.6 && prW('Miethöchstbetrag 576,00 EUR\nHeizkostenkomponente 142,60 EUR\nZu berücksichtigende Gesamtmiete (M) 718,60 EUR') === 718.6);
ok('[r9-prosa] Wohngeld: nur Höchstbetrag und Heizkostenkomponente → leer, nie der Höchstbetrag', prW('Höchstbetrag 576,00 EUR\nHeizkostenkomponente 142,60 EUR') === undefined && prW('Höchstbetrag 576,00 EUR\nzu berücksichtigende Miete 570,00 EUR') === 570 && prW('Miete 620,00 EUR\nHöchstbetrag 475,20 EUR') === undefined && prW('Höchstbetrag einschließlich Heizkostenkomponente 585,60 EUR') === undefined); // Paket 1, Punkt 7 (21.12.2026): auch mit Heizkosten nur die Grenze, Test [p1-wg-hoechst]
ok('[r9-prosa] Empfänger ohne die Bezeichnung der Nachbarspalte', L.kennungen('Jobcenter Musterstadt      BG-Nummer:\n      74102BG0000000\n').stelle === 'Jobcenter Musterstadt' && /Agentur/.test(L.kennungen('Familienkasse (bei der Agentur für Arbeit) Nürnberg\n').stelle || ''), [L.kennungen('Jobcenter Musterstadt      BG-Nummer:\n').stelle, L.kennungen('Familienkasse (bei der Agentur für Arbeit) Nürnberg\n').stelle]);
ok('[r9-kizbrief] Gegenprobe: ohne Bewilligungssatz kein Bescheid nur wegen „Kinderzuschlag“', kb('bitte reichen Sie Unterlagen zu Ihrem Antrag auf Kinderzuschlag ein.').bescheid === false);
ok('Bedarf, Einkommen, Kinderzuschlag', k.felder['kz-b-bedarf'] === 1651 && k.felder['kz-b-eink'] === 1522 && k.felder['kz-b-kiz'] === 594, k.felder);

const GSA = `Landratsamt – Sozialamt
Grundsicherung im Alter und bei Erwerbsminderung nach dem Zwölften Buch Sozialgesetzbuch (SGB XII)
Regelsatz 563,00
Mehrbedarf Merkzeichen G 95,71
Kosten der Unterkunft 480,00
Anzurechnendes Einkommen 812,40
Zahlbetrag 326,31`;
const g = L.lies(GSA);
ok('Grundsicherung im Alter erkannt', g.art === 'sa', g.art);
ok('Regelsatz, Mehrbedarf G, Unterkunft, Einkommen, Zahlbetrag', g.felder['ga-b-regel'] === 563 && g.felder['ga-b-g'] === 95.71 && g.felder['ga-b-kdu'] === 480 && g.felder['ga-b-eink'] === 812.4 && g.felder['ga-b-zahl'] === 326.31, g.felder);

const NK = `Hausverwaltung Muster GmbH
Betriebskostenabrechnung 2025
Abrechnungszeitraum: 01.01.2025 bis 31.12.2025
Ihre Wohnfläche: 60 m²   Gesamtfläche: 600 m²
Kostenart                 Gesamtkosten   Schlüssel     Ihr Anteil
Grundsteuer                 2.400,00     Wohnfläche      240,00
Müllabfuhr                  1.800,00     Wohnfläche      180,00
Hausmeister                 3.000,00     Wohnfläche      300,00
Allgemeinstrom                420,00     Wohnfläche       42,00
Ihre Vorauszahlungen gesamt                            1.800,00`;
const v = L.lies(NK);
ok('Nebenkostenabrechnung erkannt', v.art === 'vm', v.art);
ok('Zeitraum', v.felder['nk-von'] === '2025-01-01' && v.felder['nk-bis'] === '2025-12-31', v.felder);
ok('Flächen', v.felder['nk-wfl'] === 60 && v.felder['nk-gfl'] === 600, v.felder);
ok('Vorauszahlungen', v.felder['nk-voraus'] === 1800, v.felder['nk-voraus']);
ok('Vier Posten mit Haus und Anteil', v.posten.length === 4 && v.posten[0].gesamt === 2400 && v.posten[0].anteil === 240 && v.posten[2].bez === 'Hausmeister', v.posten);

const PK = `Gutachten zur Feststellung der Pflegebedürftigkeit gemäß SGB XI
Medizinischer Dienst Bayern
Modul 1: Mobilität
1.1 Positionswechsel im Bett überwiegend selbständig`;
ok('Pflegegutachten erkannt', L.erkenne(PK).art === 'pk');
ok('Anhörung vom Jobcenter gilt als Anhörung', L.erkenne('Jobcenter Musterstadt\nAnhörung nach § 24 SGB X\nSie haben Gelegenheit, sich bis zum 30.04.2026 zu äußern.').art === 'anh');
ok('Reine Anhörung erkannt', L.erkenne('Anhörung nach § 24 SGB X\nSie haben Gelegenheit, sich zu äußern.').art === 'anh');
ok('Mitwirkung erkannt', L.erkenne('Mitwirkungspflichten nach § 60 SGB I\nBitte reichen Sie folgende Unterlagen bis zum 15.05.2026 ein:').art === 'mit');
ok('Frist aus „bis zum“', L.frist('Bitte reichen Sie die Unterlagen bis zum 15.05.2026 ein.') === '15.05.2026');
ok('Formular erkannt', L.erkenne('Antrag auf Wohngeld\nAngaben zur Person\n☐ ledig ☐ verheiratet\nZutreffendes ankreuzen').art === 'af');
ok('Unbekannter Text: nicht erkannt', L.erkenne('Liebe Oma, vielen Dank für das Geschenk.').art === null);
ok('Feste Art aus der Kachel geht vor', L.lies(WG, 'jc').art === 'jc');
ok('Beträge mit Leerzeichen aus der Texterkennung', L.betraege('Zahlbetrag 1 501,33 EUR')[0] === 1501.33);

// Datum des Bescheids nur aus eindeutigen Mustern, sonst leer (ein falsches Datum verschöbe die Widerspruchsfrist)
const D = (t) => L.lies(t, 'jc').datum;
ok('Datum: „Bescheid vom“', D('Jobcenter Musterstadt\nBescheid vom 03.02.2026\nRegelbedarf 563,00') === '2026-02-03');
ok('Datum: Briefkopf „Ort, den“', D('Jobcenter Musterstadt\nMusterstadt, den 04.02.2026\nRegelbedarf 563,00') === '2026-02-04');
ok('Datum: nur das Datum in eigener Zeile', D('Jobcenter Musterstadt\n05.02.2026\nRegelbedarf 563,00') === '2026-02-05');
ok('Kein Datum aus „Ihr Antrag vom“', D('Jobcenter Musterstadt\nIhr Antrag vom 10.01.2026\nRegelbedarf 563,00') === null);
ok('Kein Datum aus dem Bewilligungszeitraum', D('Jobcenter Musterstadt\nBewilligungszeitraum 01.04.2026 bis 31.03.2027\nRegelbedarf 563,00') === null);
ok('Kein Datum aus dem Geburtsdatum', D('Jobcenter Musterstadt\nMax Muster, geboren 01.01.2020\nGeburtsdatum: 01.01.2020') === null);
ok('Kein Datum aus „für die Zeit vom“', D('Leistungen für die Zeit vom 01.04.2026 bis 30.09.2026') === null);

// Anderer Brief: Frist nur mit Beleg, Mahnbescheid und Inkasso
const MB = `Amtsgericht Coburg – Zentrales Mahngericht
Mahnbescheid
Das Gericht hat nicht geprüft, ob dem Antragsteller der Anspruch zusteht.
Sie können innerhalb von zwei Wochen seit der Zustellung Widerspruch erheben.`;
const a1 = L.andere(MB);
ok('Mahnbescheid erkannt', a1.mahnbescheid && !a1.vollstreckungsbescheid, a1);
ok('Frist mit Beleg', a1.fristen[0] && a1.fristen[0].frist === 'zwei Wochen' && /Widerspruch/.test(a1.fristen[0].zeile), a1.fristen);
const a2 = L.andere('Muster Inkasso GmbH\nBitte zahlen Sie den Betrag bis zum 15.12.2026.');
ok('Inkasso erkannt', a2.inkasso && !a2.mahnbescheid);
ok('Frist mit Datum', a2.fristen[0] && a2.fristen[0].frist === '15.12.2026', a2.fristen);
const a3 = L.andere('Sehr geehrte Damen und Herren,\nanbei die Unterlagen.');
ok('Ohne Frist keine Frist', a3.fristen.length === 0 && !a3.inkasso && !a3.mahnbescheid);
ok('Mahnbescheid nur mit Gericht', !L.andere('Wir drohen mit einem Mahnbescheid.').mahnbescheid);
// Korrekturen 15–17
const ink = L.andere('Muster Inkasso GmbH\nZahlen Sie bis zum 15.12.2026. Andernfalls werden wir beim zuständigen Amtsgericht einen Mahnbescheid beantragen.');
ok('Inkasso-Drohsatz „… Mahnbescheid beantragen“ ist kein Mahnbescheid', !ink.mahnbescheid && ink.inkasso, ink);
const VB1 = L.andere('Amtsgericht Coburg – Vollstreckungsbescheid\nAuf der Grundlage des Mahnbescheids vom 01.10.2026 wird der Vollstreckungsbescheid erlassen.\nGegen diesen Bescheid ist Einspruch möglich, innerhalb von zwei Wochen.');
ok('Vollstreckungsbescheid mit Kopfzeile „Amtsgericht … – Vollstreckungsbescheid“', VB1.vollstreckungsbescheid && !VB1.mahnbescheid, VB1);
const VB2 = L.andere('Amtsgericht Coburg\nMahnbescheid zugestellt am 01.10.2026\nVollstreckungsbescheid\nSie können innerhalb von zwei Wochen Einspruch einlegen.');
ok('Vollstreckungsbescheid trotz Zeile „Mahnbescheid zugestellt am …“', VB2.vollstreckungsbescheid && !VB2.mahnbescheid, VB2);
ok('Mahnbescheid mit Hinweis auf möglichen Vollstreckungsbescheid bleibt Mahnbescheid', (() => { const x = L.andere(MB + '\nOhne Widerspruch kann der Antragsteller einen Vollstreckungsbescheid beantragen; dagegen ist Einspruch möglich.'); return x.mahnbescheid && !x.vollstreckungsbescheid; })());
const fr = L.andere('Bitte zahlen Sie bis zum 10.12.2026.\nGegen diesen Bescheid können Sie innerhalb eines Monats Widerspruch einlegen.');
ok('Fristen mit Widerspruch, Einspruch oder Klage zuerst', fr.fristen.length === 2 && /Widerspruch/.test(fr.fristen[0].zeile), fr.fristen);
// Anzeigefehler „Frist im Brief: Monats“ (Brief › Anderer Brief, Bescheid mit „innerhalb eines Monats“): lesbar „1 Monat“
ok('„innerhalb eines Monats“: Rohwert bleibt für die Fristrechnung, Anzeige „1 Monat“', fr.fristen[0].frist === 'Monats' && L.fristLesbar(fr.fristen[0].frist) === '1 Monat', fr.fristen[0]);
ok('Frist lesbar: „einer Woche“ → „1 Woche“, „Woche“ → „1 Woche“, „zwei Wochen“ und Datum unverändert', L.fristLesbar('einer Woche') === '1 Woche' && L.fristLesbar('Woche') === '1 Woche' && L.fristLesbar('zwei Wochen') === 'zwei Wochen' && L.fristLesbar('15.12.2026') === '15.12.2026' && L.fristLesbar('einem Monat') === '1 Monat');
ok('Anhörung mit „innerhalb eines Monats“: frist() liefert den Rohwert, lesbar „1 Monat“', L.fristLesbar(L.frist('Anhörung\nSie haben Gelegenheit, sich innerhalb eines Monats zu äußern.')) === '1 Monat');

// [gelesen-zeile] „Im Brief gelesen: …“ nennt die Zeile, wie sie im Brief steht, ohne die Überschrift darunter (Fund 27.12.2026); Gegenprobe: echter Umbruch bleibt zusammen
{ const x = L.lies('Jobcenter Musterstadt\nDatum: 21.12.2026\nBescheid über Grundsicherungsgeld\nRegelbedarf 563,00\nKosten der Unterkunft und Heizung 540,00\nZahlbetrag     1.103,00\n\nRechtsbehelfsbelehrung\nGegen diesen Bescheid kann Widerspruch erhoben werden.', 'jc');
  ok('[gelesen-zeile] Zahlbetrag ohne die nächste Überschrift, Wert gleich', x.felder['bs-b-zahl'] === 1103 && /^Zahlbetrag\s+1\.103,00$/.test(x.herkunft['bs-b-zahl']), x.herkunft);
const y = L.lies('Jobcenter Musterstadt\nDatum: 21.12.2026\nBescheid über Grundsicherungsgeld\nRegelbedarf 563,00\nKosten der Unterkunft 540,00\nund Heizung\nZahlbetrag 1.103,00', 'jc'); ok('[gelesen-zeile] Gegenprobe: umgebrochene Bezeichnung wird weiter erkannt, gezeigt wird die Zeile mit dem Betrag', y.felder['bs-b-kdu'] === 540 && y.herkunft['bs-b-kdu'] === 'Kosten der Unterkunft 540,00', y.herkunft);
  const w = L.lies('Jobcenter Musterstadt\nDatum: 21.12.2026\nBescheid über Grundsicherungsgeld\nKosten im Vorjahr 540,00\nKosten der Unterkunft 40,00\nund Heizung', 'jc'); ok('[gelesen-zeile] Betrag nur an der Zahlengrenze: 40,00 nie als Zeile mit 540,00', w.felder['bs-b-kdu'] === 40 && w.herkunft['bs-b-kdu'] === 'Kosten der Unterkunft 40,00', [w.felder, w.herkunft]); }

console.log(f ? `\n${f} von ${n} Prüfungen fehlgeschlagen` : `Brief einlesen: alle ${n} Prüfungen bestanden`);
process.exit(f ? 1 : 0);
