// Regressionstest „Ich habe einen Brief bekommen“ (Prüfung Brief 02.12.2026, roter Fund R1 und gelbe Punkte G1, G3, G4, G6, G7, G8, G10).
// Korpus: test/erweiterungen/muster/briefe-pruefung.js (30 erfundene Briefe, teils mit Lesefehlern) und die Varianten aus der Prüfung (Teil A–C).
// Kern: Jobcenter-Briefe ohne Bescheid (Mitwirkung §§ 60, 66 SGB I, Anhörung § 24 SGB X, Einladung § 59 SGB II i. V. m. § 309 SGB III)
// werden nie als Bescheid behandelt (keine Widerspruchsfrist); die echte Frist bzw. der Termin wird gefunden.
'use strict';
const L = require('../../erweiterungen/brief-lesen.js');
const F = require('../../erweiterungen/fristen.js');
const briefe = require('./muster/briefe-pruefung.js');
let n = 0, f = 0;
const ok = (name, c, info) => { n++; if (!c) { f++; console.log('FEHLER', name, info !== undefined ? JSON.stringify(info) : ''); } };
const isoAus = (s) => { const m = /^(\d{1,2})\.(\d{1,2})\.(20\d{2})$/.exec(s || ''); return m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : null; };
const DAUER = { '2W': /^(zwei|2) Wochen$/i, '7T': /^7 Tagen$/i, '1M': /^Monats$/i };

// ---------- 1. Korpus: Vorschlag (Absender, Art), Frist, Datum ----------
const SOLL = { jc: ['jc', 'bescheid'], 'jc-aufhebung': ['jc', 'bescheid'], 'jc-minderung': ['jc', 'bescheid'], 'jc-ablehnung': ['jc', 'bescheid'], wg: ['wg', 'bescheid'],
  fk: ['fk', 'bescheid'], kg: ['fk', 'kg'], mb: ['an', 'mb'], vb: ['an', 'vb'], inkasso: ['an', 'inkasso'], pk: ['pk', 'pflege'], sa: ['sa', 'bescheid'], vm: ['vm', 'abrechnung'],
  anh: [null, 'anh'], mit: [null, 'mit'], termin: [null, 'termin'] };
for (const b of briefe) {
  const kachel = b.kachel === 'ab' ? null : b.kachel, s = b.soll;
  const v = L.vorschlag(b.text, kachel);
  const soll = s.art === null ? ['an', 'bescheid'] : SOLL[s.art];
  ok(`${b.id}: Art ${soll[1]}`, v.art === soll[1] && v.sicher, v);
  if (soll[0]) ok(`${b.id}: Absender ${soll[0]}`, v.absender === soll[0], v);
  if (['anh', 'mit', 'termin'].includes(s.art)) {
    // nie als Bescheid (R1): erkenne liefert die Briefart ohne Bescheid, auch in der Kachel „Jobcenter“
    ok(`${b.id}: kein Bescheid`, L.OHNE_BESCHEID.includes(L.erkenne(b.text).art) && !L.erkenne(b.text).bescheid, L.erkenne(b.text));
    const fr = L.fristFuer(b.text, v.art);
    if (s.fest) ok(`${b.id}: Frist/Termin ${s.fest}`, fr && isoAus(fr.frist) === s.fest, fr);
    if (s.dauer) ok(`${b.id}: Dauer ${s.dauer}`, fr && DAUER[s.dauer].test(fr.frist), fr);
  }
  if (/^jc-/.test(s.art)) ok(`${b.id}: Unterart ${s.art.slice(3)}`, L.unterart(b.text) === s.art.slice(3), L.unterart(b.text));
  if (s.datum && !/falsch gelesen/.test(b.id) && !['mb', 'vb'].includes(s.art) && !/^13 /.test(b.id)) ok(`${b.id}: Briefdatum`, L.lies(b.text, null).datum === s.datum, L.lies(b.text, null).datum);
  // Bescheide mit Monatsfrist, die SoLo nicht nachrechnet (Rente, Krankenkasse): Datum für das Fristende (G10)
  if (s.bg) ok(`${b.id}: BG-Nummer ${s.bg}`, L.lies(b.text, kachel).felder['bs-bg'] === s.bg, L.lies(b.text, kachel).felder);
  if (s.art === null && s.dauer === '1M') { const a = L.andere(b.text); ok(`${b.id}: Monatsfrist mit Bescheiddatum`, a.bescheid && a.datum === s.datum && a.fristen.length && /^Monats$/.test(a.fristen[0].frist), a); }
}
// Fototest 03.12.2026 (Texterkennung tesseract bzw. ML Kit): Satzzeichen vor Datum/Nummer, Punkt statt Doppelpunkt, Unterstrich,
// Leerzeichen in der Nummer, „/“ statt „//“. Erfundene Nummern. „Mein Zeichen“ ist nie die BG-Nummer.
{
  const jc = (zeilen) => 'Jobcenter Musterstadt\n' + zeilen + '\nBewilligung von Leistungen zur Sicherung des Lebensunterhalts nach dem SGB II\nBedarfsgemeinschaft\nZahlbetrag monatlich 1.000,00';
  const BG = [
    ['BG-Nummer. _48213//0005719', '48213//0005719'], ['BG-Nummer: 48213//0005719', '48213//0005719'], ['BG-Nummer; „48213 // 0005719', '48213//0005719'],
    ['BG-Nummer: 482 13//000 5719', '48213//0005719'], ['BG-Nummer: 48213/0005719', '48213//0005719'], ['BG Nummer ,48213/ /0005719', '48213//0005719'],
    ['BG-Nr. 321A7654321', '321A7654321'], ['BG-Nummer: 321 A 7654321', '321 A 7654321'], ['Nummer der Bedarfsgemeinschaft: 48213//0005719', '48213//0005719']
  ];
  for (const [zl, soll] of BG) ok(`[Foto] BG-Nummer aus „${zl}“`, L.lies(jc('Mein Zeichen: 67890\n' + zl), 'jc').felder['bs-bg'] === soll, L.lies(jc('Mein Zeichen: 67890\n' + zl), 'jc').felder);
  ok('[Foto] „Mein Zeichen“ ohne BG-Nummer wird nicht zur BG-Nummer', L.lies(jc('Mein Zeichen: 67890'), 'jc').felder['bs-bg'] == null, L.lies(jc('Mein Zeichen: 67890'), 'jc').felder);
  ok('[Foto] „Mein Zeichen“ mit unlesbarer BG-Nummer wird nicht zur BG-Nummer', L.lies(jc('Mein Zeichen: 67890\nBG-Nummer: ____'), 'jc').felder['bs-bg'] == null);
  ok('[Foto] Aktenzeichen bleibt Ersatz, wenn keine BG-Nummer da ist', L.lies(jc('Aktenzeichen: 55-AB/123'), 'jc').felder['bs-bg'] === '55-AB/123', L.lies(jc('Aktenzeichen: 55-AB/123'), 'jc').felder);
  const DAT = ['Datum ‚14.10.2026', 'Datum. 14.10.2026', 'Datum: _14.10.2026', 'Datum „14.10.2026', 'Datum:14.10.2026', 'Datum , 14.1O.2026', '‚14.10.2026'];
  for (const zl of DAT) ok(`[Foto] Briefdatum aus „${zl}“`, L.lies(jc('Mein Zeichen: 67890\n' + zl), 'jc').datum === '2026-10-14', L.lies(jc(zl), 'jc').datum);
  ok('[Foto] Geburtsdatum bleibt kein Briefdatum', L.lies(jc('Geburtsdatum ‚14.10.1990\nGeburtsdatum. 03.05.2001'), 'jc').datum === null);
  ok('[Foto] „Ihr Antrag vom“ bleibt kein Briefdatum', L.lies(jc('auf Ihren Antrag vom ‚20.09.2026'), 'jc').datum === null);
}
ok('Wohngeld, Pflege, Sozialamt: keine falsche Unterart (Erwerbsminderung ist keine Minderung)', L.unterart(briefe.find((b) => /^24 /.test(b.id)).text) === null);
ok('Mahnbescheid mit Lesefehler „Mahn bescheid“ erkannt (G8)', L.andere(briefe.find((b) => /^10 /.test(b.id)).text).mahnbescheid);

// ---------- 2. Jobcenter-Briefe ohne Bescheid, Kachel „Jobcenter“ (Prüfung Teil A) ----------
const kopf = 'Jobcenter Erlangen-Höchstadt\nDatum: 01.12.2026\nBG-Nummer: 73514//0001234\n';
const A = [
  ['Mitwirkung BA-Wortlaut', 'mit', '15.12.2026', kopf + 'Aufforderung zur Mitwirkung\nSie beziehen Grundsicherungsgeld nach dem Zweiten Buch Sozialgesetzbuch (SGB II).\nBitte reichen Sie bis zum 15.12.2026 folgende Unterlagen ein:\n- Kontoauszüge\nIhre Mitwirkungspflicht ergibt sich aus § 60 Erstes Buch Sozialgesetzbuch (SGB I). Kommen Sie dem nicht nach, können die Leistungen versagt werden (§ 66 SGB I).'],
  ['Mitwirkung kurz', 'mit', '15.12.2026', kopf + 'Aufforderung zur Mitwirkung\nBitte reichen Sie bis zum 15.12.2026 die Kontoauszüge ein.\n§ 60 SGB I, § 66 SGB I'],
  ['Mitwirkung „§§ 60, 66 SGB I“', 'mit', '15.12.2026', kopf + 'Aufforderung zur Mitwirkung\nBitte reichen Sie diese Unterlagen bis spätestens 15. Dezember 2026 ein.\n§§ 60, 66 SGB I'],
  ['Mitwirkung ohne das Wort Mitwirkung', 'mit', '15.12.2026', kopf + 'Ihr Antrag auf Grundsicherungsgeld\nZur Bearbeitung fehlen noch Unterlagen. Bitte legen Sie die Lohnabrechnung bis zum 15.12.2026 vor.'],
  ['Mitwirkung nur „§§ 60, 66 SGB I“ als Hinweis', 'mit', '15.12.2026', kopf + 'Ihr Weiterbewilligungsantrag\nBitte senden Sie uns die Mietbescheinigung bis zum 15.12.2026.\nRechtsgrundlage: §§ 60, 66 SGB I'],
  ['Anhörung mit SGB II und Bedarfsgemeinschaft', 'anh', '18.12.2026', kopf + 'Anhörung\nSie und die Mitglieder Ihrer Bedarfsgemeinschaft haben Grundsicherungsgeld nach dem SGB II zu Unrecht erhalten. Es ist beabsichtigt, 1.240,00 Euro zurückzufordern.\nSie können sich bis zum 18.12.2026 hierzu äußern.'],
  ['Anhörung § 24 SGB X + SGB II', 'anh', '18.12.2026', kopf + 'Anhörung nach § 24 SGB X\nSie haben Grundsicherungsgeld nach dem SGB II zu Unrecht erhalten.\nSie können sich bis zum 18.12.2026 hierzu äußern.'],
  ['Anhörung zur Minderung', 'anh', '15.12.2026', kopf + 'Anhörung zum möglichen Eintritt einer Leistungsminderung\nSie sind zum Meldetermin am 24.11.2026 nicht erschienen. Ihr Grundsicherungsgeld (SGB II) kann gemindert werden. Bitte äußern Sie sich bis zum 15.12.2026.'],
  ['Anhörung „Gegen dieses Schreiben ist kein Widerspruch möglich“', 'anh', '18.12.2026', kopf + 'Anhörung\nEs ist beabsichtigt, Grundsicherungsgeld zurückzufordern. Sie können sich bis zum 18.12.2026 äußern.\nGegen dieses Schreiben können Sie keinen Widerspruch einlegen.'],
  ['Einladung Meldetermin', 'termin', '10.12.2026', kopf + 'Einladung\nBitte kommen Sie am 10.12.2026 um 09:30 Uhr in das Jobcenter. § 59 SGB II, § 309 SGB III. Bei Nichterscheinen wird Ihr Grundsicherungsgeld gemindert.'],
  ['Einladung mit Wochentag', 'termin', '10.12.2026', kopf + 'Einladung zum Gespräch\nIch lade Sie ein für Donnerstag, den 10.12.2026, um 9:30 Uhr.\nDies ist eine Einladung nach § 59 SGB II in Verbindung mit § 309 SGB III.']
];
for (const [name, art, frist, text] of A) {
  const v = L.vorschlag(text, 'jc');
  ok(`[A] ${name}: kein Bescheid, Art ${art}`, v.art === art && v.absender === 'jc', v);
  const fr = L.fristFuer(text, art);
  ok(`[A] ${name}: Frist ${frist}`, fr && isoAus(L.datumNorm(fr.frist)) === isoAus(frist), fr);
}
// Gegenprobe: echte Bescheide mit Anhörung/Mitwirkung im Text bleiben Bescheide (Rechtsbehelfsbelehrung)
const versagung = kopf + 'Versagungsbescheid\nSie haben die angeforderten Unterlagen nicht vorgelegt (Mitwirkung, §§ 60, 66 SGB I). Das Grundsicherungsgeld wird ab 01.01.2027 versagt.\nRechtsbehelfsbelehrung\nGegen diesen Bescheid kann innerhalb eines Monats nach Bekanntgabe Widerspruch erhoben werden.';
ok('[A] Versagungsbescheid (§ 66 SGB I) mit Rechtsbehelfsbelehrung bleibt Bescheid', L.vorschlag(versagung, 'jc').art === 'bescheid' && L.erkenne(versagung).art === 'jc', L.erkenne(versagung));
const aufhebung = kopf + 'Aufhebungs- und Erstattungsbescheid\nNach Ihrer Anhörung vom 03.11.2026 wird die Bewilligung aufgehoben.\nRechtsbehelfsbelehrung: Widerspruch innerhalb eines Monats.';
ok('[A] Aufhebungsbescheid nach Anhörung bleibt Bescheid', L.vorschlag(aufhebung, 'jc').art === 'bescheid' && L.unterart(aufhebung) === 'aufhebung');
// Unabhängige Prüfung 02.12.2026: Die Einladung (Meldeaufforderung) ist ein Verwaltungsakt und trägt meist selbst eine Rechtsbehelfsbelehrung
// (BA, Fachliche Weisungen § 59 SGB II Rz. 59.1). Sie bleibt eine Einladung: Termin statt Widerspruchsfrist, kein Hinweis „Minderung“.
const einlRbb = kopf + 'Einladung\nBitte kommen Sie am 10.12.2026 um 09:30 Uhr in das Jobcenter, Zimmer 214.\nDies ist eine Einladung nach § 59 Zweites Buch Sozialgesetzbuch (SGB II) in Verbindung mit § 309 Abs. 1 Drittes Buch Sozialgesetzbuch (SGB III).\nRechtsfolgenbelehrung: Wenn Sie ohne wichtigen Grund dieser Einladung wiederholt nicht Folge leisten, wird Ihr Grundsicherungsgeld um 30 Prozent gemindert.\nRechtsbehelfsbelehrung\nGegen diesen Bescheid kann jeder Betroffene innerhalb eines Monats nach Bekanntgabe Widerspruch erheben. Der Widerspruch hat keine aufschiebende Wirkung.';
ok('[A] Einladung mit Rechtsbehelfsbelehrung bleibt Einladung', L.vorschlag(einlRbb, 'jc').art === 'termin' && L.erkenne(einlRbb).art === 'termin' && !L.erkenne(einlRbb).bescheid, L.erkenne(einlRbb));
ok('[A] Einladung mit Rechtsbehelfsbelehrung: Termin 10.12.2026', (L.fristFuer(einlRbb, 'termin') || {}).frist === '10.12.2026' && L.fristFuer(einlRbb, 'termin').termin === true);
const mindMelde = kopf + 'Bescheid über die Minderung Ihres Grundsicherungsgeldes\nSie sind der Einladung vom 02.11.2026 (§ 59 SGB II, § 309 SGB III) zum Meldetermin am 10.11.2026 um 09:30 Uhr wiederholt nicht gefolgt.\nIhr Grundsicherungsgeld wird für einen Monat um 30 Prozent gemindert.\nRechtsbehelfsbelehrung\nGegen diesen Bescheid kann innerhalb eines Monats nach Bekanntgabe Widerspruch erhoben werden.';
ok('[A] Minderungsbescheid wegen Meldeversäumnis bleibt Bescheid', L.vorschlag(mindMelde, 'jc').art === 'bescheid' && L.unterart(mindMelde) === 'minderung', [L.erkenne(mindMelde), L.unterart(mindMelde)]);
ok('[A] „Minderung des Einkommens“ im Bewilligungsbescheid ist keine Leistungsminderung', L.unterart(kopf + 'Bewilligungsbescheid\nGrundsicherungsgeld wird bewilligt. Die Minderung des Einkommens ab Januar ist berücksichtigt.\nRechtsbehelfsbelehrung: Widerspruch innerhalb eines Monats.') === null);
const wsb = kopf + 'Widerspruchsbescheid\nDer Widerspruch vom 03.11.2026 gegen den Bescheid vom 20.10.2026 wird als unbegründet zurückgewiesen.\nRechtsbehelfsbelehrung\nGegen diese Entscheidung kann innerhalb eines Monats nach Bekanntgabe Klage beim Sozialgericht Nürnberg erhoben werden.';
ok('[A] Widerspruchsbescheid: Unterart wsb (Klage statt Widerspruch, § 87 SGG)', L.unterart(wsb) === 'wsb' && L.vorschlag(wsb, 'jc').art === 'bescheid', L.unterart(wsb));
ok('[A] Bescheid, der einen Widerspruchsbescheid nur erwähnt, ist kein Widerspruchsbescheid', L.unterart(aufhebung + '\nDer Widerspruchsbescheid vom 01.10.2026 bleibt unberührt.') === 'aufhebung');
// Punkt e (unabhängige Prüfung 02.12.2026): Mitwirkung überwiegt, auch wenn der Brief „Widerspruch einlegen“ nur erwähnt
const mitWid = kopf + 'Aufforderung zur Mitwirkung\nSie beziehen Grundsicherungsgeld nach dem SGB II.\nBitte reichen Sie die folgenden Unterlagen bis zum 15.12.2026 ein:\n- Kontoauszüge\nKommen Sie dem nicht nach, können die Leistungen versagt werden (§§ 60, 66 SGB I).\nGegen einen späteren Bescheid können Sie Widerspruch einlegen.';
ok('[A] Mitwirkung mit „Widerspruch einlegen“ im Text bleibt Mitwirkung', L.vorschlag(mitWid, 'jc').art === 'mit' && L.erkenne(mitWid).art === 'mit' && !L.erkenne(mitWid).bescheid, L.erkenne(mitWid));
ok('[A] Mitwirkung mit „Widerspruch einlegen“: Frist 15.12.2026', (L.fristFuer(mitWid, 'mit') || {}).frist === '15.12.2026');
const mitWid2 = kopf + 'Ihr Antrag auf Grundsicherungsgeld\nIhre Mitwirkung ist erforderlich (§ 60 SGB I). Bitte legen Sie die Lohnabrechnung bis zum 15.12.2026 vor. Sonst kann die Leistung versagt werden (§ 66 SGB I). Gegen die Versagung könnten Sie dann Widerspruch einlegen.';
ok('[A] Mitwirkung + §§ 60, 66 SGB I ohne Betreff, „Widerspruch einlegen“ erwähnt: Mitwirkung', L.vorschlag(mitWid2, 'jc').art === 'mit', L.erkenne(mitWid2));
ok('[A] Versagungsbescheid ohne das Wort Rechtsbehelfsbelehrung, aber „Bescheid“ im Betreff bleibt Bescheid', L.vorschlag(kopf + 'Versagungsbescheid\nSie haben die Unterlagen nicht vorgelegt (Mitwirkung, §§ 60, 66 SGB I). Das Grundsicherungsgeld wird versagt.\nGegen diesen Bescheid können Sie Widerspruch einlegen.', 'jc').art === 'bescheid');
ok('[A] Antragsformular bleibt Formular (nicht Mitwirkung)', L.vorschlag('Antrag auf Wohngeld\nBitte ankreuzen\nFamilienname, Vorname\nGeburtsdatum\nIBAN\nOrt, Datum\nUnterschrift des Antragstellers\nBitte legen Sie die Nachweise vor.', null).art === 'af');

// ---------- 3. Briefdatum in anderen Schreibweisen (G4) ----------
const B = [
  ['Ort, 1. Dezember 2026', 'Jobcenter X\nErlangen, 1. Dezember 2026\nBescheid', '2026-12-01'],
  ['Datum: 01. Dezember 2026', 'Jobcenter X\nDatum: 01. Dezember 2026\nBescheid', '2026-12-01'],
  ['01.12.26', 'Jobcenter X\nDatum: 01.12.26\nBescheid', '2026-12-01'],
  ['OCR O1.12.2O26', 'Jobcenter X\nDatum: O1.12.2O26\nBescheid', '2026-12-01'],
  ['OCR 01.l2.2026', 'Jobcenter X\nDatum: 01.l2.2026\nBescheid', '2026-12-01'],
  ['01. 12. 2026', 'Jobcenter X\nDatum: 01. 12. 2026\nBescheid', '2026-12-01'],
  ['01,12.2026', 'Jobcenter X\nDatum: 01,12.2026\nBescheid', '2026-12-01'],
  ['ISO 2026-12-01', 'Jobcenter X\nDatum: 2026-12-01\nBescheid', '2026-12-01'],
  ['nur Antrag vom (kein Briefdatum)', 'Jobcenter X\nBescheid\nIhr Antrag vom 15.11.2026 wird bewilligt für 01.01.2027 bis 30.06.2027', null],
  ['ungültig 98.02.2023 bleibt leer', 'Jobcenter X\nDatum: 98.02.2023\nBescheid', null]
];
for (const [name, text, soll] of B) ok(`[B] ${name}`, L.lies(text, 'jc').datum === soll, L.lies(text, 'jc').datum);
ok('[B] Beträge werden nicht zu Daten', L.lies('Jobcenter X\nRegelbedarf 1.012,00\nZahlbetrag l.767,OO', 'jc').datum === null);

// ---------- 4. Frist im Text (G6, G7) ----------
const C = [
  ['bis zum 15.12.26', 'Bitte reichen Sie die Unterlagen bis zum 15.12.26 ein.', '2026-12-15'],
  ['bis einschließlich', 'Sie können sich bis einschließlich 15.12.2026 äußern.', '2026-12-15'],
  ['Termin: 15.12.2026', 'Bitte legen Sie die Unterlagen vor. Termin: 15.12.2026', '2026-12-15'],
  ['OCR 15.l2.2026', 'Bitte reichen Sie die Unterlagen bis zum 15.l2.2026 ein.', '2026-12-15'],
  ['OCR 15.12.2O26', 'Bitte reichen Sie die Unterlagen bis zum 15.12.2O26 ein.', '2026-12-15'],
  ['OCR 15. 12.2026', 'Bitte reichen Sie die Unterlagen bis zum 15. 12.2026 ein.', '2026-12-15'],
  ['Zeitraum ist keine Frist', 'Bitte reichen Sie Kontoauszüge für die Zeit vom 01.09.2026 bis zum 30.11.2026 ein. Frist: 15.12.2026', '2026-12-15'],
  ['Unterlagen-Zeitraum vor der Frist', 'Bitte reichen Sie die Lohnabrechnungen bis zum 30.11.2026 (Zeitraum September bis November) spätestens am 15.12.2026 ein.', '2026-12-15'],
  ['„die bis zum … ausgestellt wurden“', 'Bitte reichen Sie alle Unterlagen ein, die bis zum 01.11.2026 ausgestellt wurden. Dafür haben Sie bis zum 15.12.2026 Zeit.', '2026-12-15'],
  ['zwei Fristen, frühere zählt', 'Bitte reichen Sie den Mietvertrag bis zum 20.12.2026 ein.\nDie Kontoauszüge reichen Sie bitte bis zum 10.12.2026 ein.', '2026-12-10'],
  ['bewilligt bis ist keine Frist', 'Ihre Leistungen sind bis zum 31.03.2027 bewilligt.\nBitte äußern Sie sich bis zum 18.12.2026.', '2026-12-18']
];
for (const [name, text, soll] of C) { const r = L.fristMitZeile(text); ok(`[C] ${name}`, r && isoAus(L.datumNorm(r.frist)) === soll, r); }

// ---------- 5. Fristrechnung für Bescheide mit Monatsfrist (4-Tage-Fiktion § 37 Abs. 2 SGB X, Wochenende/Feiertag) ----------
ok('[D] Bescheid 01.12.2026 → Widerspruch bis 05.01.2027', F.widerspruch({ datum: '2026-12-01' }).fristende === '2027-01-05');
ok('[D] Bescheid 27.11.2026 → 01.12. → 01.01.2027 Feiertag → 04.01.2027', F.widerspruch({ datum: '2026-11-27' }).fristende === '2027-01-04');

console.log(f ? `\n${f} von ${n} Prüfungen fehlgeschlagen` : `Brief-Korpus (Prüfung 02.12.2026): alle ${n} Prüfungen bestanden`);
process.exit(f ? 1 : 0);
