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

// ---------- 6. Prüfung Musterbriefe 03.12.2026 (eigene, erfundene Texte) ----------
// Infoblock ohne Layout: Bezeichnungen und Werte untereinander (pdftotext ohne -layout, Texterkennung)
const info = (stelle, extra) => `${stelle}\n${stelle} · Bahnhofstraße 9 · 54321 Beispielort\nHerrn\nTom Probe\nLindenallee 3\n54321 Beispielort\n${extra || ''}Ansprechpartner\nHerr Test\nTelefon\n0111 222333-4\nTelefax\n0111 222333-9\nDatum\n03.11.2026\nSeite 1 von 2\n`;
const fuss = '\nBankverbindung\nBeispielbank\nIBAN DE11 2222 3333 4444 5555 66\nBIC BEISDEXXX\nDieses Schreiben wurde maschinell erstellt und ist ohne Unterschrift gültig.';
// 1. Formular nur bei echten Formularmerkmalen
const kgS1 = info('Familienkasse Beispielort', 'Kindergeldnummer\n321FK112233\n') + 'Bescheid über die Aufhebung der Kindergeldfestsetzung\nSehr geehrter Herr Probe,\ndie Festsetzung des Kindergeldes für Ihr Kind wird ab März 2027 nach § 70 Abs. 2 EStG aufgehoben.\nKind\nGeburtsdatum\nMia Probe\n11.02.2006\nBitte teilen Sie uns mit, wenn Mia eine neue Ausbildung beginnt, und legen Sie Nachweise vor.' + fuss;
ok('[M] Kindergeld-Aufhebung Seite 1 (Einspruch erst S. 2) mit Telefon/IBAN/Geburtsdatum: Kindergeld, kein Formular', L.vorschlag(kgS1, null).art === 'kg' && L.vorschlag(kgS1, null).absender === 'fk' && L.erkenne(kgS1).art === 'kg', [L.vorschlag(kgS1, null), L.erkenne(kgS1)]);
const mbV = 'Amtsgericht Beispielort\n– Mahngericht –\nGESCHÄFTSNUMMER\n26-7777777-1-2\nDATUM\nHerrn Tom Probe 20.11.2026\nMahnbescheid\nANTRAGSTELLER\nStadtwerke Beispiel GmbH\nHauptforderung 310,55 EUR\nDas Gericht hat nicht geprüft, ob der Anspruch besteht.\n' +
  'Anlage – Vordruck für den Widerspruch. Bitte vollständig ausfüllen und unterschreiben.\nWiderspruch gegen den Mahnbescheid\nName, Vorname\nTelefon\nIch widerspreche dem Anspruch insgesamt.\nOrt, Datum\nUnterschrift';
ok('[M] Mahnbescheid mit Widerspruchsvordruck: Mahnbescheid, kein Formular', L.vorschlag(mbV, null).art === 'mb' && L.erkenne(mbV).art !== 'af', [L.vorschlag(mbV, null), L.erkenne(mbV)]);
ok('[M] Mahnbescheid: Datum aus dem Kästchen „DATUM“', L.lies(mbV, null).datum === '2026-11-20', L.lies(mbV, null).datum);
const ink = 'Beispiel Forderungsmanagement GmbH\nHerrn\nTom Probe\nAktenzeichen\n2026-55443\nTelefon\n0111 999888-0\nDatum\n03.11.2026\nZahlungsaufforderung\nSehr geehrter Herr Probe,\nunsere Mandantin hat uns mit dem Einzug ihrer offenen Forderung beauftragt (Inkasso).\nHauptforderung 97,30 EUR\nGesamtforderung 131,80 EUR\nBitte zahlen Sie bis zum 17.11.2026.\nIBAN DE11 2222 3333 4444 5555 66\nName, Vorname des Schuldners: Tom Probe';
ok('[M] Inkasso-Brief mit Telefon/IBAN/Name: Inkasso, kein Formular', L.vorschlag(ink, null).art === 'inkasso' && L.erkenne(ink).art !== 'af', [L.vorschlag(ink, null), L.erkenne(ink)]);
const rente = info('Beispiel-Rentenkasse', 'Versicherungsnummer 12 345678 X 001\n') + 'Rentenbescheid\nRente wegen voller Erwerbsminderung\nSehr geehrter Herr Probe,\nauf Ihren Antrag erhalten Sie Rente.\nGeburtsdatum: 01.01.1965\nZahlbetrag 980,12 EUR\nDie Rente wird auf Ihr Konto IBAN DE11 2222 3333 4444 5555 66 überwiesen.' + fuss;
ok('[M] Rentenbescheid mit IBAN/Telefon/„ohne Unterschrift gültig“: andere Stelle, Bescheid', L.erkenne(rente).art === null && L.vorschlag(rente, null).art === 'bescheid' && L.vorschlag(rente, null).absender === 'an', [L.erkenne(rente), L.vorschlag(rente, null)]);
const erkl = 'Erklärung zum Einkommen\nBitte ausfüllen und zurücksenden.\nFamilienname: ______________\nVorname: ______________\nGeburtsdatum: ______________\nArbeitgeber: ______________\nOrt, Datum: ______________\nUnterschrift der Antragstellerin';
ok('[M] Gegenprobe: Einkommenserklärung zum Ausfüllen bleibt Formular', L.vorschlag(erkl, null).art === 'af', L.erkenne(erkl));
const vm = 'Veränderungsmitteilung\nName, Vorname ____________\nGeburtsdatum ____________\nIBAN ____________\nneue Anschrift ____________\nOrt, Datum ____________ Unterschrift ____________';
ok('[M] Gegenprobe: Vordruck nur mit leeren Feldern bleibt Formular', L.vorschlag(vm, null).art === 'af', L.erkenne(vm));
// 2. Unterart
const bewHinweis = info('Jobcenter Beispielkreis', 'BG-Nummer\n54321//0099887\n') + 'Bescheid über die Bewilligung von Grundsicherungsgeld (SGB II)\nSehr geehrter Herr Probe,\nIhnen werden Leistungen bewilligt.\nZahlbetrag 1.210,00 EUR\nTeilen Sie Änderungen sofort mit. Ändert sich Ihr Einkommen, kann die Bewilligung aufgehoben werden. Zu viel gezahlte Beträge sind dann zu erstatten.\nRechtsbehelfsbelehrung\nGegen diesen Bescheid kann innerhalb eines Monats Widerspruch erhoben werden.';
ok('[M] Bewilligung mit Hinweis „sind dann zu erstatten“: keine Aufhebung', L.unterart(bewHinweis) === null, L.unterart(bewHinweis));
const aufhMind = info('Jobcenter Beispielkreis') + 'Aufhebungs- und Erstattungsbescheid\nSehr geehrter Herr Probe,\ndie Bewilligung wird für Mai 2026 teilweise aufgehoben. Sie hatten Einnahmen, die zur Minderung\nIhres Bedarfs geführt hätten.\nErstattungsbetrag 260,00 EUR\nRechtsbehelfsbelehrung\nGegen diesen Bescheid kann innerhalb eines Monats Widerspruch erhoben werden.';
ok('[M] Aufhebungsbescheid mit Zeilenumbruch nach „Minderung“: Aufhebung', L.unterart(aufhMind) === 'aufhebung', L.unterart(aufhMind));
ok('[M] Gegenprobe: „Sie haben 412,00 Euro zu erstatten.“ ist Aufhebung', L.unterart(info('Jobcenter Beispielkreis') + 'Bescheid\nSehr geehrter Herr Probe,\nSie haben 412,00 Euro zu erstatten.\nRechtsbehelfsbelehrung: Widerspruch innerhalb eines Monats.') === 'aufhebung');
ok('[M] Gegenprobe: Minderungsbescheid bleibt Minderung', L.unterart(info('Jobcenter Beispielkreis') + 'Bescheid über eine Minderung des Grundsicherungsgeldes\nSehr geehrter Herr Probe,\nIhr Grundsicherungsgeld wird für einen Monat um 10 Prozent gemindert.\nRechtsbehelfsbelehrung: Widerspruch innerhalb eines Monats.') === 'minderung');
// 3. Datum zweispaltig (Texterkennung) und Stelle aus der Rücksendezeile
const zwei = 'Jobcenter Beispielkreis - Hauptstraße 5 - 12345 Beispielort\nHerrn\nTom Probe\nMein Zeichen\nBG-Nummer\nAnsprechpartner\nTelefon\nTelefax\nDatum\n408 - BG 5\n54321//0099887\nHerr Test\n0111 222333-4\n0111 222333-9\n03.11.2026\nSeite 1 von 2\nBescheid über die Bewilligung von Grundsicherungsgeld\nSehr geehrter Herr Probe,';
ok('[M] Texterkennung zweispaltig: Datum 6 Zeilen unter „Datum“', L.lies(zwei, 'jc').datum === '2026-11-03', L.lies(zwei, 'jc').datum);
ok('[M] Stelle aus Rücksendezeile: nur der Name', L.lies(zwei, 'jc').felder['bs-jc'] === 'Jobcenter Beispielkreis', L.lies(zwei, 'jc').felder);
ok('[M] Stelle mit Bindestrich im Namen bleibt ganz', L.lies('Muster-Pflegekasse\nPflegegrad 2\nBescheid', 'pk').felder['pf-kasse'] === 'Muster-Pflegekasse', L.lies('Muster-Pflegekasse\nPflegegrad 2\nBescheid', 'pk').felder);
const ant = 'Jobcenter Beispielkreis\nDatum\nKundennummer\nHerr Test\nZimmer 4\n0111 222333-4\nIhr Antrag vom\n03.10.2026\nBescheid';
ok('[M] „Ihr Antrag vom“ im Fenster unter „Datum“ wird kein Briefdatum', L.lies(ant, 'jc').datum === null, L.lies(ant, 'jc').datum);
const geb = 'Jobcenter Beispielkreis\nDatum\na\nb\nc\nd\ne\ngeboren\n03.10.1999\nBescheid';
ok('[M] Geburtsdatum unter „Datum“ wird kein Briefdatum', L.lies(geb, 'jc').datum === null, L.lies(geb, 'jc').datum);
const weit = 'Jobcenter Beispielkreis\nHerrn\nTom Probe\nLindenallee 3\n54321 Beispielort\nKundennummer\n4711\nDatum\na\nb\nc\nd\ne\nf\ng\nh\n03.11.2026\nBescheid';
ok('[M] Datum 9 Zeilen tiefer wird nicht mehr genommen', L.lies(weit, 'jc').datum === null, L.lies(weit, 'jc').datum);
const satz = 'Jobcenter Beispielkreis\nDatum\na\nb\nc\nd\ne\nLeistungen ab 01.01.2027\nBescheid';
ok('[M] ab der 6. Zeile nur ein Datum allein in der Zeile', L.lies(satz, 'jc').datum === null, L.lies(satz, 'jc').datum);
// 4. Felder
const wgB = (n) => 'Stadt Beispielort\nWohngeldstelle\nWohngeldbescheid\n' + n + '\nWohngeld monatlich 188,00 EUR\nRechtsbehelfsbelehrung: Widerspruch innerhalb eines Monats.';
ok('[M] Wohngeld „Haushaltsmitglieder: 4“', L.lies(wgB('Haushaltsmitglieder: 4'), null).felder['wg-n'] === 4, L.lies(wgB('Haushaltsmitglieder: 4'), null).felder);
ok('[M] Wohngeld Zahl unter „Anzahl der Haushaltsmitglieder“', L.lies(wgB('Anzahl der Haushaltsmitglieder\n\n2'), null).felder['wg-n'] === 2, L.lies(wgB('Anzahl der Haushaltsmitglieder\n\n2'), null).felder);
ok('[M] Wohngeld „5 Haushaltsmitglieder“ wie bisher', L.lies(wgB('Es werden 5 Haushaltsmitglieder berücksichtigt.'), null).felder['wg-n'] === 5);
ok('[M] Wohngeld: Jahreszahl wird keine Zahl der Haushaltsmitglieder', L.lies(wgB('Haushaltsmitglieder ab 2026 neu berechnet'), null).felder['wg-n'] == null, L.lies(wgB('Haushaltsmitglieder ab 2026 neu berechnet'), null).felder);
const kz = 'Familienkasse Beispielort\nBescheid über Kinderzuschlag\nRegelbedarfe der Eltern 1.012,00 EUR\nAnteil der Eltern an den Wohnkosten 410,00 EUR\nGesamtbedarf der Eltern 1.422,00 EUR\nWohnkosten insgesamt 650,00 EUR\nGesamtbetrag Kinderzuschlag 297,00 EUR';
ok('[M] Kinderzuschlag: Wohnkosten insgesamt statt Anteil der Eltern', L.lies(kz, null).felder['kz-wohn'] === 650, L.lies(kz, null).felder);
const gs = 'Amt für Soziales Beispielort\nBescheid über Grundsicherung im Alter (SGB XII)\nRegelsatz 563,00\nGesamtbedarf 1.020,00\nWitwenrente (Zahlbetrag) 612,40\nEinzusetzendes Einkommen 612,40\nZahlbetrag 407,60';
ok('[M] Grundsicherung: Zahlbetrag der Leistung statt Rente (Zahlbetrag)', L.lies(gs, null).felder['ga-b-zahl'] === 407.6, L.lies(gs, null).felder);
// 5. Einladung ohne Layout: Betreff hinter Zeile 15, Rechtsbehelfsbelehrung im Brief
const einl = info('Jobcenter Beispielkreis', 'Mein Zeichen\n408 - AV 2\nBG-Nummer\n54321//0099887\n') + 'Einladung zum Gespräch über Ihre Bewerbungen\nSehr geehrter Herr Probe,\nbitte kommen Sie am 12.11.2026 um 10:15 Uhr in das Jobcenter, Raum 12.\nDies ist eine Einladung nach § 59 SGB II in Verbindung mit § 309 SGB III.\nRechtsbehelfsbelehrung\nGegen diese Einladung kann innerhalb eines Monats Widerspruch erhoben werden.';
ok('[M] Einladung mit langem Infoblock (Betreff nach Zeile 15): Termin', L.vorschlag(einl, null).art === 'termin' && L.erkenne(einl).art === 'termin', L.erkenne(einl));
ok('[M] Einladung mit langem Infoblock: Termin 12.11.2026', (L.fristFuer(einl, 'termin') || {}).frist === '12.11.2026');
ok('[M] Gegenprobe: „Einladung“ erst nach der Anrede bleibt Bescheid', L.erkenne(info('Jobcenter Beispielkreis') + 'Bescheid über eine Minderung\nSehr geehrter Herr Probe,\nEinladung zum Termin\nSie sind dem Meldetermin am 01.10.2026 um 9:00 Uhr nicht gefolgt (§ 59 SGB II, § 309 SGB III).\nRechtsbehelfsbelehrung\nGegen diesen Bescheid kann Widerspruch erhoben werden.').art === 'jc');

// ---------- Verkaufsprüfung Pflege 05.12.2026 (rote Funde 1 und 3): Widerspruchsbescheid und Termin zur Begutachtung ----------
// Erfundene Briefe in muster/pflege-rot/. Widerspruchsbescheid: nur Klage (§ 78, § 87 SGG; gesetze-im-internet.de, Abruf 05.12.2026).
{
  const R = require('./muster/daten-relativ.js'); // Daten der Briefe relativ zu heute
  const rot = (name) => R.lies('pflege-rot', name);
  for (const [datei, abs] of [['P6-pk-wsb.txt', 'pk'], ['R5-drv-wsb.txt', 'an']]) {
    ok(`[rot] ${datei}: Widerspruchsbescheid erkannt (Unterart wsb), Absender ${abs}`, L.unterart(rot(datei)) === 'wsb' && L.vorschlag(rot(datei), null).absender === abs, L.vorschlag(rot(datei), null));
    ok(`[rot] ${datei}: kein Termin zur Begutachtung`, L.begutachtung(rot(datei)) === null);
  }
  const an = L.andere(rot('R5-drv-wsb.txt'));
  ok(`[rot] R5: Monatsfrist mit Bescheiddatum ${R.D.BRIEFDATUM}`, an.bescheid && an.datum === R.iso(R.D.BRIEFDATUM) && /^Monats$/.test(an.fristen[0].frist), an);
  ok('[rot] Fristende wie beim Widerspruch (ein Monat nach Bekanntgabe): 24.11.2026 → 28.12.2026', F.widerspruch({ datum: '2026-11-24' }).fristende === '2026-12-28');
  for (const [datei, tag] of [['P2-md-termin.txt', R.D.TERMIN], ['P3-pk-einladung-begutachtung.txt', R.D.TERMIN]]) {
    const v = L.vorschlag(rot(datei), null), b = L.begutachtung(rot(datei));
    ok(`[rot] ${datei}: Termin zur Begutachtung am ${tag}, nicht Gutachten und nicht „Unterlagen nachreichen“`, v.absender === 'pk' && v.art === 'termin' && v.sicher && b && b.frist === tag, [v, b]);
    ok(`[rot] ${datei}: auch in der Kachel Pflegekasse ein Termin`, L.vorschlag(rot(datei), 'pk').art === 'termin');
  }
  ok('[rot] P1 Ablehnung ohne Punkte: Bescheid der Pflegekasse, kein Termin, keine Unterart wsb', L.vorschlag(rot('P1-pk-ablehnung.txt'), null).art === 'pflege' && L.begutachtung(rot('P1-pk-ablehnung.txt')) === null && L.unterart(rot('P1-pk-ablehnung.txt')) === 'ablehnung');
  ok('[rot] Das Gutachten selbst ist kein Termin', L.begutachtung(rot('G1-gutachten-modul5.txt') + '\nDie Begutachtung im Hausbesuch war am 10.11.2026 um 10:00 Uhr.') === null);
  ok('[rot] Bericht über eine Begutachtung, die schon war, ist kein Termin', L.begutachtung('Muster-Pflegekasse\nIhre Begutachtung\nDer Medizinische Dienst hat Sie am 10.11.2026 um 10:00 Uhr besucht.') === null);
  ok('[rot] Einladung des Jobcenters bleibt eine Einladung ohne Pflege', L.begutachtung(briefe.find((b) => /^23 /.test(b.id)).text) === null);
  // Zweitprüfung 05.12.2026 (erfundene Grenzfälle): Anhörung, Absage, andere Stellen und das Deckblatt eines Gutachtens sind kein Termin zur Pflegebegutachtung
  const pkK = 'Muster-Pflegekasse\nKassenweg 5, 99999 Musterstadt\nFrau Gisela Beispiel\nMusterstadt, 17.11.2026\n\n';
  const anh = pkK + 'Anhörung\n\nwir beabsichtigen, den Pflegegrad herabzusetzen. Grundlage ist die Begutachtung des Medizinischen Dienstes. Bitte äußern Sie sich bis 10.12.2026. Ein Gespräch ist möglich am 08.12.2026 um 10:00 Uhr in unserer Geschäftsstelle.\n';
  ok('[rot] Anhörung der Pflegekasse mit Gesprächstermin bleibt Anhörung', L.begutachtung(anh) === null && L.vorschlag(anh, null).art === 'anh', L.vorschlag(anh, null));
  ok('[rot] Absage eines Hausbesuchs ist kein Termin zur Begutachtung', L.begutachtung('Medizinischer Dienst Musterland\n17.11.2026\n\nAbsage des Hausbesuchs\n\nder Termin zur Pflegebegutachtung am 01.12.2026 um 10:00 Uhr muss leider entfallen.\n') === null);
  const jcA = 'Jobcenter Musterstadt\n17.11.2026\n\nEinladung\n\nbitte kommen Sie am 02.12.2026 um 10:00 Uhr zur Begutachtung durch den Ärztlichen Dienst. Ihre Mutter hat Pflegegrad 2 bei der Pflegekasse.\n';
  ok('[rot] Jobcenter lädt zum Ärztlichen Dienst und erwähnt die Pflegekasse: Einladung des Jobcenters', L.begutachtung(jcA) === null && L.vorschlag(jcA, null).absender === 'jc' && L.vorschlag(jcA, null).art === 'termin', L.vorschlag(jcA, null));
  ok('[rot] Versorgungsamt, Rentenversicherung, Gericht: keine Pflegebegutachtung', ['Versorgungsamt Musterstadt', 'Deutsche Rentenversicherung Musterland', 'Sozialgericht Musterstadt'].every((st) => L.begutachtung(st + '\n17.11.2026\n\nEinladung zur Begutachtung\n\nbitte kommen Sie am 02.12.2026 um 10:00 Uhr. Bitte den Bescheid der Pflegekasse über die Pflegebedürftigkeit mitbringen.\n') === null));
  ok('[rot] Deckblatt eines Gutachtens (ohne Module) ist kein Termin', L.begutachtung('Gutachten zur Feststellung der Pflegebedürftigkeit\nMedizinischer Dienst\nHausbesuch am 01.12.2026 um 10:00 Uhr\nPflegebegründende Diagnosen\n') === null && L.begutachtung('Gutachten zur Feststellung der Pflegebedürftigkeit\nMedizinischer Dienst\nHausbesuch am 01.12.2026 um 10:00 Uhr\n') === null);
  ok('[rot] Begutachtung im Widerspruchsverfahren (ohne Bescheid) bleibt ein Termin', (L.begutachtung(pkK + 'Ihr Widerspruch vom 01.11.2026\n\nwir haben den Medizinischen Dienst mit einer erneuten Begutachtung beauftragt. Der Hausbesuch ist am 05.12.2026 um 11:00 Uhr.\n') || {}).frist === '05.12.2026');
  // Widerspruchsbescheid in anderen Schreibweisen (sonst zeigte die App wieder „Widerspruch bis …“)
  const wsbEnde = '\nDer Widerspruch gegen den Bescheid vom 01.09.2026 wird zurückgewiesen.\n\nRechtsbehelfsbelehrung\nGegen diesen Bescheid können Sie innerhalb eines Monats nach Bekanntgabe Klage beim Sozialgericht Musterstadt erheben.\n';
  for (const [was, kopfz] of [['gesperrt', 'W i d e r s p r u c h s b e s c h e i d'], ['hinter dem Betreff', 'Ihr Widerspruch vom 15.09.2026 - Widerspruchsbescheid'], ['Teilabhilfe- und Widerspruchsbescheid', 'Teilabhilfe- und Widerspruchsbescheid'],
    ['unter langem Briefkopf', 'Unser Zeichen: X\nTelefon: 0000\nFax: 0000\nE-Mail\nSprechzeiten\nMo-Fr\nBank\nIBAN\nBIC\nSeite 1\nIhr Zeichen\nIhre Nachricht\n\nWiderspruchsbescheid'], ['ohne Überschrift', 'Ihr Widerspruch vom 15.09.2026\n\nder Widerspruchsausschuss hat entschieden:']])
    ok(`[rot] Widerspruchsbescheid erkannt: ${was}`, L.unterart(pkK + kopfz + '\n' + wsbEnde) === 'wsb');
  ok('[rot] Kein Widerspruchsbescheid: Eingangsbestätigung, Abhilfebescheid, Bescheid mit Rückblick, Schreiben des Gerichts', [
    pkK + 'Ihr Widerspruch\n\nIhren Widerspruch haben wir erhalten. Sie erhalten einen Widerspruchsbescheid, sobald der Ausschuss entschieden hat.\n',
    pkK + 'Abhilfebescheid\n\nIhrem Widerspruch vom 15.09.2026 helfen wir ab. Sie erhalten Pflegegrad 3.\nRechtsbehelfsbelehrung\nGegen diesen Bescheid können Sie Widerspruch erheben.\n',
    pkK + 'Bescheid\n\nIhr Widerspruch vom 01.02.2026 wurde mit Bescheid vom 01.03.2026 zurückgewiesen. Auf Ihren neuen Antrag bewilligen wir Pflegegrad 2.\nRechtsbehelfsbelehrung\nGegen diesen Bescheid können Sie innerhalb eines Monats Widerspruch erheben.\n',
    'Sozialgericht Musterstadt\nAz. S 1 P 1/26\n\nIhre Klage ist eingegangen. Der Widerspruch wurde von der Beklagten zurückgewiesen. Gegen den Bescheid konnten Sie Klage erheben.\n'].every((x) => L.unterart(x) !== 'wsb'));
}

// [T-reife-rueckforderung-betrag] Betrag der Rückforderung (Zweitprüfung 13.12.2026): Gesamtbetrag vor Monatsbetrag, „nicht zu erstatten“ ist keine Forderung
{
  const k = 'Jobcenter Erlangen\nDatum: 01.12.2026\nAufhebungs- und Erstattungsbescheid\nDie Entscheidung über die Bewilligung wird für die Zeit vom 01.08.2026 bis 31.10.2026 teilweise aufgehoben (§ 48 SGB X).\n';
  const e = 'Rechtsbehelfsbelehrung\nGegen diesen Bescheid kann innerhalb eines Monats Widerspruch erhoben werden.';
  const er = (x) => L.lies(k + x + e, 'jc').erstattung;
  ok('[T-reife-rueckforderung-betrag] Monatsbetrag im Satz davor, Gesamtbetrag danach: Gesamtbetrag', er('Für August sind Leistungen in Höhe von 415,00 Euro zu erstatten.\nErstattungsbetrag insgesamt: 1.240,00 Euro\n') === 1240, er('Für August sind Leistungen in Höhe von 415,00 Euro zu erstatten.\nErstattungsbetrag insgesamt: 1.240,00 Euro\n'));
  ok('[T-reife-rueckforderung-betrag] „nicht zu erstatten“: kein Betrag', er('Leistungen in Höhe von 300,00 Euro sind nicht zu erstatten.\n') == null);
  ok('[T-reife-rueckforderung-betrag] Satzform „in Höhe von … zurückzuzahlen“', er('Sie haben den Betrag in Höhe von 980,50 € zurückzuzahlen.\n') === 980.5);
  ok('[T-reife-rueckforderung-betrag] Aufhebung ohne Forderung: kein Betrag', er('Eine Erstattung wird nicht gefordert.\n') == null);
}

console.log(f ? `\n${f} von ${n} Prüfungen fehlgeschlagen` : `Brief-Korpus (Prüfung 02.12.2026): alle ${n} Prüfungen bestanden`);
process.exit(f ? 1 : 0);
