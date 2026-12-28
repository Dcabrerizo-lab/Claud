// Kinderzuschlag: Für welche Monate gilt der Bescheid? Marke [kiz-zeitraum]. Fund 28.12.2026 (Prüfung zu kiz-2027, A1), Fehlerart „fremder Zeitraum entscheidet über einen Betrag“:
// „Bemessungszeitraum“, „Einkommen im Zeitraum“, „Nachzahlung für die Zeit“ … galten als Bewilligungszeitraum. Ein Bescheid „ab Januar 2027 594 €“ hieß dann „passt“, der richtige über 608 € „zu viel“.
// Gelesen wird nur, was sicher ist; sonst nichts, dann „bitte prüfen“. Nie der falsche Zeitraum, egal was sonst im Brief steht.
'use strict';
const L = require('../erweiterungen/brief-lesen.js'), K = require('../erweiterungen/bescheid-kiz.js'), Rules = require('../src/rules.js');
let n = 0, rot = 0; const ck = (t, ok, info) => { n++; if (!ok) { rot++; if (rot < 25) console.log('FAIL [kiz-zeitraum] ' + t + (info === undefined ? '' : ' -> ' + JSON.stringify(info).slice(0, 700))); } };
const brief = (s, datum) => 'Familienkasse Bayern Süd, 93013 Regensburg\nFrau\nErika Beispiel\nMusterweg 2\n83000 Musterstadt\nMein Zeichen: F00.XX - KG-Nr. 000FK000000\nServicetelefon: 0800 4 5555 30\nDatum: ' + (datum || '08. Januar 2027') + '\nKinderzuschlag nach § 6a Bundeskindergeldgesetz (BKGG)\nSehr geehrte Frau Beispiel,\n' + s + '\nDer Kinderzuschlag wird für einen Bewilligungszeitraum von sechs Monaten bewilligt\n(§ 6a Absatz 7 Satz 1 BKGG).\nMit freundlichen Grüßen';
const lies = (s, d) => L.lies(brief(s, d), 'fk');
// Paar, 2 Kinder, kein Einkommen über dem Bedarf: 2 × 297 = 594 €, ab Januar 2027 2 × 304 = 608 €
const urteil = (monate, kiz, datum) => { const r = K.pruefe({ eltern: [{ brutto: 1200, netto: 1000 }], kinder: [{ alter: 5 }, { alter: 9 }], wohnkosten: 900, datum: datum || '2027-01-08', zeit: K.zeitAus(monate), bescheid: { bedarf: '', einkommen: 1000, kiz } }, Rules); return r.posten.find((p) => p.key === 'kiz').wirkung; };
const kette = (satz, d) => [594, 608].map((b) => { const r = lies(satz.replace(/#/g, b + ',00 Euro'), d); return [r.kizMonate || '', r.felder['kz-b-kiz'], r.felder['kz-b-kiz'] === b ? urteil(r.kizMonate, b) : '-']; });
const OFFEN = [['', 594, 'pruefen'], ['', 608, 'pruefen']], NEU = [['2027', 594, 'zuWenig'], ['2027', 608, 'passt']], ALT = [['2026', 594, 'passt'], ['2026', 608, 'zuViel']], BEIDE = [['beide', 594, 'passt'], ['beide', 608, 'passt']], BETRAG = 'Der Kinderzuschlag beträgt monatlich #.';
const gl = (t, satz, soll) => { const x = kette(satz); ck(t, JSON.stringify(x) === JSON.stringify(soll), [x, satz]); };
{ const g = ['2026', 'beide', '2027', ''].map((m) => [594, 608].map((b) => urteil(m, b)).join()).join('|'); ck('Grundlage: 594 und 608 € je nach Monaten', g === 'passt,zuViel|passt,passt|zuWenig,passt|pruefen,pruefen', g); }

// ---------- Die Briefe aus der Prüfung ----------
gl('Bemessungszeitraum 2026, laufend ab Januar 2027', 'Bemessungszeitraum: 01.07.2026 bis 31.12.2026\nDer laufende Kinderzuschlag beträgt ab Januar 2027 monatlich #.', NEU);
gl('Einkommen im Zeitraum', BETRAG + ' Ihr Einkommen im Zeitraum vom 01.07.2026 bis 31.12.2026 betrug durchschnittlich 1.900,00 Euro.', OFFEN);
gl('Nachzahlung für die Zeit, laufend ab Januar 2027', 'Sie erhalten eine Nachzahlung für die Zeit vom 01.12.2026 bis 31.12.2026. Der laufende Kinderzuschlag beträgt ab Januar 2027 monatlich #.', NEU);
gl('Bisher haben Sie … erhalten', 'Bisher haben Sie Kinderzuschlag für die Zeit vom 01.07.2026 bis 31.12.2026 erhalten. ' + BETRAG, OFFEN);
gl('Sie erhalten Wohngeld für die Zeit', 'Sie erhalten Wohngeld für die Zeit vom 01.07.2026 bis 31.12.2026. ' + BETRAG, OFFEN);
{ const x = lies('Der Kinderzuschlag beträgt 1.) für den Zeitraum von Juli 2026 bis einschließlich Dezember 2026 monatlich 594,00 Euro, 2.) für den Zeitraum von Januar 2027 bis einschließlich Juni 2027 monatlich 608,00 Euro.'); ck('zwei Zeiträume: unbekannt', !x.kizMonate, x.kizMonate); }
gl('„ab Januar 2027“ widerspricht dem Zeitraum', 'Wir bewilligen Ihnen Kinderzuschlag für die Zeit vom 01.12.2026 bis 31.05.2027. Der Kinderzuschlag beträgt ab Januar 2027 monatlich #.', OFFEN);
gl('zwei Zeiträume in zwei Sätzen', 'Wir bewilligen Ihnen Kinderzuschlag für die Zeit vom 01.07.2026 bis 31.12.2026. Wir bewilligen Ihnen Kinderzuschlag für die Zeit vom 01.01.2027 bis 30.06.2027. ' + BETRAG, OFFEN);
{ const x = lies('Der Kinderzuschlag beträgt monatlich 594,00 Euro bis 31.12.2026. Ab Januar 2027 erhalten Sie monatlich Kinderzuschlag in Höhe von 608,00 Euro.'); ck('zwei Beträge nacheinander: unbekannt', !x.kizMonate, [x.kizMonate, x.felder['kz-b-kiz']]); }
// Weitere Wortlaute (Gegenversuch beim Bauen): [Text, erlaubt]. Leer = nichts gelesen
{ const B1 = 'Der Kinderzuschlag beträgt monatlich 594,00 Euro.'; [
  ['Wir haben die Monate Juli bis Dezember 2026 berücksichtigt. ' + B1,['']],
  ['Maßgeblich waren die sechs Monate vor Beginn des Bewilligungszeitraums (01.07.2026 bis 31.12.2026). ' + B1,['']],
  ['Grundlage der Berechnung ist der Zeitraum 01.07.2026 bis 31.12.2026. ' + B1,['']],
  ['Sie erhalten Kinderzuschlag. Maßgebender\nZeitraum für die Berechnung ist der 01.07.2026 bis\n31.12.2026. ' + B1,['']],
  ['Der Kinderzuschlag beträgt monatlich 594,00 Euro und wurde nach den Verhältnissen vom 01.07.2026 bis 31.12.2026 berechnet.', ['']],
  ['Der Kinderzuschlag beträgt unter Berücksichtigung der Monate Juli 2026 bis Dezember 2026 monatlich 594,00 Euro.', ['']],
  ['Kinderzuschlag wird Ihnen bewilligt. Prüfzeitraum: 01.07.2026 bis 31.12.2026\n' + B1,['']],
  ['Wir bewilligen Ihnen Kinderzuschlag. Betrachtungszeitraum 01.07.2026 bis 31.12.2026. ' + B1,['']],
  ['Der Kinderzuschlag für Dezember 2026 beträgt 297,00 Euro. Ab dem 01.01.2027 beträgt der Kinderzuschlag monatlich 594,00 Euro.', ['','2027']],
  ['Wir bewilligen Ihnen Kinderzuschlag für die Zeit vom 01.12.2026 bis 31.05.2027. Zum 01.01.2027 steigt der Höchstbetrag. ' + B1,['beide','']],
  ['Wir bewilligen Ihnen Kinderzuschlag für die Zeit vom 01.12.2026 bis 31.05.2027, und zwar im Dezember 2026 594,00 Euro und von Januar 2027 bis Mai 2027 monatlich 608,00 Euro.', ['']],
  ['Wir bewilligen Ihnen Kinderzuschlag vom 01.07.2026 bis 31.12.2026.\nDer laufende Kinderzuschlag beträgt seit Januar 2027 monatlich 594,00 Euro.', ['']],
  ['Wir bewilligen Ihnen Kinderzuschlag für die Zeit vom 01.07.2026 bis 31.12.2026. Seit dem 01.01.2027 erhalten Sie monatlich Kinderzuschlag in Höhe von 594,00 Euro.', ['']],
  ['Wir bewilligen Ihnen Kinderzuschlag für die Zeit vom 1.7.26 bis 31.12.26. Der Kinderzuschlag beträgt ab 1/2027 monatlich 594,00 Euro.', ['','2027']],
  ['Bewilligungszeitraum 07/2026 - 12/2026\n' + B1,['2026']],
  ['Bewilligungszeitraum vom 1. Januar 2027 bis 30. Juni 2027\n' + B1,['2027']],
  ['Die Bewilligung für die Zeit vom 01.07.2026 bis 31.12.2026 bleibt unberührt. ' + B1,['']],
  ['Die Bewilligung vom 01.07.2026 bis 31.12.2026 endet. Es schließt sich eine Bewilligung an. ' + B1,['']],
  ['Ihr Bewilligungszeitraum 01.07.2026 bis 31.12.2026 ist beendet. Kinderzuschlag wird weitergezahlt. ' + B1,['']],
  ['Kinderzuschlag für Ihre Tochter Lena, für die Sie vom 01.07.2026 bis 31.12.2026 Ausbildungsvergütung angegeben. ' + B1,['']],
  ['Wir bewilligen Ihnen Kinderzuschlag. Die Bewilligung gilt für die Zeit vom 01.01.2027 bis 30.06.2027. ' + B1,['2027','']],
  ['Für Lena bewilligen wir Kinderzuschlag vom 01.07.2026 bis 31.12.2026, für Tim vom 01.01.2027 bis 30.06.2027. ' + B1,['']],
  ['Wir bewilligen Ihnen Kinderzuschlag für die Zeit vom 01.01.2027 bis 30.06.2027. Der Kinderzuschlag für Dezember 2026 beträgt 594,00 Euro.', ['']],
  ['Kinderzuschlag wird vom 01.07.2026 bis 31.12.2026 bewilligt. Dieser Bescheid ersetzt den Bescheid. Neuer Betrag ab 01.01.2027: 594,00 Euro monatlich. ' + B1,['']]
].forEach(([t, erlaubt]) => { const r = lies(t).kizMonate || ''; ck('Wortlaut: ' + t, erlaubt.includes(r), r); }); }
// ---------- Gegenproben: eindeutig, wird gelesen (A2 auch mit Monatsnamen) ----------
const GUT = [['Wir bewilligen Ihnen Kinderzuschlag für die Zeit vom {a} bis {b}.', 0], ['Bewilligungszeitraum: {a} bis {b}', 0], ['Bewilligungszeitraum: {a} - {b}', 0], ['Auf Ihren Antrag wird Ihnen Kinderzuschlag für die Zeit von {A} bis einschließlich {B} bewilligt.', 1], ['Hiermit bewilligen wir Ihnen Kinderzuschlag für den Zeitraum {A} bis {B}.', 1]];
const ZEITEN = { 2027: ['01.01.2027', '30.06.2027', 'Januar 2027', 'Juni 2027', NEU], 2026: ['01.07.2026', '31.12.2026', 'Juli 2026', 'Dezember 2026', ALT], beide: ['01.12.2026', '31.05.2027', 'Dezember 2026', 'Mai 2027', BEIDE] };
const setz = (g, z) => g.replace('{a}', z[0]).replace('{b}', z[1]).replace('{A}', z[2]).replace('{B}', z[3]);
GUT.forEach(([g]) => Object.keys(ZEITEN).forEach((k) => gl('eindeutig ' + k + ': ' + g, setz(g, ZEITEN[k]) + '\n' + BETRAG, ZEITEN[k][4])));
gl('ab Januar 2027 (Monatsname)', 'Wir bewilligen Ihnen ab Januar 2027 Kinderzuschlag. ' + BETRAG, NEU); gl('Januar bis Juni 2027', 'Wir bewilligen Ihnen Kinderzuschlag für Januar bis Juni 2027. ' + BETRAG, NEU); gl('ab Dezember 2026 ohne Ende: offen', 'Wir bewilligen Ihnen ab Dezember 2026 Kinderzuschlag. ' + BETRAG, OFFEN); gl('gar kein Zeitraum', BETRAG, OFFEN);
{ const x = lies(setz(GUT[4][0], ZEITEN[2027]) + ' ' + BETRAG.replace('#', '608,00 Euro')); ck('Zeitraum auch als Datum', JSON.stringify(x.zeitraum) === JSON.stringify({ von: '2027-01-01', bis: '2027-06-30', monate: 6 }), x.zeitraum); }

// ---------- Gemischt: Zu jeder Bewilligung (oder keiner) kommen fremde Sätze davor und dahinter. Gelesen wird das Richtige oder nichts ----------
const FREMD = ['Bemessungszeitraum: {s} bis {e}', 'Der Bemessungszeitraum umfasst die Monate {S} bis {E}.', 'Berechnungszeitraum {s} - {e}', 'Ihr durchschnittliches Einkommen im Zeitraum von {S} bis {E} beträgt 1.900,00 Euro.', 'Im Zeitraum vom {s} bis {e} haben Sie Lohn in Höhe von 1.900,00 Euro erhalten.', 'Nachzahlung für die Zeit vom {s} bis {e}: 297,00 Euro', 'Für die Zeit vom {s} bis {e} zahlen wir 297,00 Euro nach.', 'Bisher haben Sie für die Zeit vom {s} bis {e} Kinderzuschlag erhalten.', 'Ihr bisheriger Bewilligungszeitraum lief vom {s} bis {e}.', 'Mit Bescheid vom 03.07.2026 wurde Ihnen Kinderzuschlag für die Zeit vom {s} bis {e} bewilligt.', 'Sie erhalten Wohngeld für die Zeit vom {s} bis {e}.', 'Für die Zeit vom {s} bis {e} erhalten Sie Kindergeld.', 'Unterhaltsvorschuss wird für den Zeitraum {s} bis {e} gezahlt.', 'Bitte reichen Sie die Lohnabrechnungen für {S} bis {E} ein.', 'Die Mietbescheinigung gilt für die Zeit vom {s} bis {e}.', 'Grundlage sind die Monate {S} bis {E}.', 'Zeitraum: {s} bis {e}', 'Für den Zeitraum vom {s} bis {e} besteht kein Anspruch auf Kinderzuschlag.', 'Den Kinderzuschlag für {S} bis {E} fordern wir zurück.', 'Wenn sich nichts ändert, können Sie ab {S} erneut Kinderzuschlag beantragen.', 'Der Kindergeldanspruch besteht ab {S}.'];
const ZF = [['01.07.2026', '31.12.2026', 'Juli 2026', 'Dezember 2026'], ['01.01.2027', '30.06.2027', 'Januar 2027', 'Juni 2027'], ['01.12.2026', '31.05.2027', 'Dezember 2026', 'Mai 2027'], ['01.07.2025', '31.12.2025', 'Juli 2025', 'Dezember 2025']], fz = (f, z) => f.replace('{s}', z[0]).replace('{e}', z[1]).replace('{S}', z[2]).replace('{E}', z[3]);
let gelesen = 0, still = 0; const BEW = Object.keys(ZEITEN).flatMap((k) => GUT.map(([g]) => [k, setz(g, ZEITEN[k])])).concat([['2027', 'Wir bewilligen Ihnen ab Januar 2027 Kinderzuschlag.'], ['', '']]);
BEW.forEach(([k, g], i) => FREMD.forEach((f, j) => ZF.forEach((z, l) => { const s = fz(f, z), s2 = fz(FREMD[(i + j * 5 + l) % FREMD.length], ZF[(l + 1) % 4]), b = (i + j + l) % 2 ? '594,00 Euro' : '608,00 Euro', B1 = BETRAG.replace('#', b); [[s, g, B1], [g, s, B1], [g, B1, s], [s, g, B1, s2], [B1, s2, g, s]].forEach((x) => { const t = x.filter(Boolean).join('\n'), r = lies(t); if (r.kizMonate) gelesen++; else still++; ck('gemischt: richtig oder nichts', !r.kizMonate || r.kizMonate === k, [r.kizMonate, k, t]); }); })));
ck('eindeutige Angaben gehen nicht reihenweise verloren', gelesen > (gelesen + still) * 0.3, [gelesen, still]);

// ---------- Dieselben fremden Sätze bei Jobcenter, Sozialamt, Wohngeld: Dort steuert der Zeitraum nur den Hinweis „Bewilligt nur für die Zeit …“ ----------
[['jc', 'Jobcenter Musterstadt\nBewilligungsbescheid über Leistungen zur Sicherung des Lebensunterhalts nach dem SGB II\nauf Ihren Antrag bewillige ich Ihnen Leistungen für die Zeit vom 01.11.2026 bis 30.04.2027.\n'], ['wg', 'Stadt Musterstadt, Wohngeldbehörde\nWohngeldbescheid\nSehr geehrte Frau Beispiel,\nIhnen wird Wohngeld für die Zeit vom 01.11.2026 bis 30.04.2027 bewilligt.\n'], ['sa', 'Sozialamt Musterstadt\nBescheid über Grundsicherung im Alter\nSehr geehrte Frau Beispiel,\nwir bewilligen Ihnen Grundsicherung für die Zeit vom 01.11.2026 bis 30.04.2027.\n']].forEach(([a, kopf]) => {
  const g = L.lies(kopf + 'Regelbedarf 563,00 Euro', a); ck(a + ': Zeitraum gelesen, keine Angabe zum Kinderzuschlag', (g.zeitraum || {}).monate === 6 && g.kizMonate === undefined, g.zeitraum);
  FREMD.slice(0, 7).concat('Zeitraum: {s} bis {e}').forEach((f) => { const ohne = kopf.replace(/ für die Zeit vom [\d.]+ bis [\d.]*\d/, ''), r = L.lies(ohne + fz(f, ZF[0]) + '\nRegelbedarf 563,00 Euro', a); ck(a + ': fremd gilt nicht: ' + f, !r.zeitraum, r.zeitraum); }); });
console.log(rot ? rot + ' von ' + n + ' Prüfungen FEHLGESCHLAGEN (kiz-zeitraum)' : 'Zeitraum im Bescheid zum Kinderzuschlag: alle ' + n + ' Prüfungen bestanden (gemischt: ' + gelesen + ' gelesen, ' + still + ' offen)'); process.exit(rot ? 1 : 0);
