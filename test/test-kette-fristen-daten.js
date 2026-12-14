// [kette-fristen-daten] Datenteil und Regeln von src/fristen.js modulweit (Mein Ordner → Fristen): Frist aus dem Brief (ausBrief, dauerAusText),
// Bekanntgabe/Zugang (rechne), Prüfen gespeicherter Einträge (eintragSauber: nur feste Listen, Längen, Tage, Textschlüssel), Laden (normiere:
// erledigte nach 30 Tagen weg, höchstens 50, offene vor erledigten), Dublettenschutz (schluessel), Auswahl für den Hinweis (zeigen).
// Qualitätstor Punkt 3, Issue #357: Der Mutationstest der Abläufe zeigte in diesen Funktionen viele Fehler, die kein Test bemerkte.
// Erwartete Tage sind von Hand nach den Regeln gerechnet (§ 37 Abs. 2 SGB X: 4. Tag; § 64 SGG, §§ 187, 188 BGB; Wochenende/Feiertag → nächster Werktag).
// Aufruf: node test/test-kette-fristen-daten.js
'use strict';
global.BriefLesen = require('../erweiterungen/brief-lesen.js');
const F = require('../src/fristen.js');
let fehler = 0, n = 0;
const check = (name, ok, info) => { n++; if (!ok) { fehler++; console.log('FEHLER [kette-fristen-daten] ' + name + (info !== undefined ? ' -> ' + JSON.stringify(info).slice(0, 800) : '')); } };
const gleich = (name, ist, soll) => check(name, JSON.stringify(ist) === JSON.stringify(soll), { ist, soll });

// ---------- dauerAusText ----------
for (const [s, soll] of [['2 Wochen', '2W'], ['zwei Wochen', '2W'], ['14 Tagen', '14T'], ['14 Tage', '14T'], ['1 Tag', '1T'], ['einem Monat', '1M'], ['1 Monat', '1M'], ['3 Monaten', '3M'],
  ['drei Monate', '3M'], ['Monats', '1M'], ['monats', '1M'], ['Woche', '1W'], [' 4 Wochen ', '4W'], ['zwölf Tage', '12T'], ['zwoelf Tagen', '12T'], ['fünf Tage', '5T'], ['eines Monats', '1M'],
  ['99 Tage', '99T'], ['0 Tage', null], ['100 Tage', null], ['elf Tage', null], ['2 Jahre', null], ['', null], [null, null], ['zwei', null], ['Wochen', null], ['2 Wochen und 3 Tage', null]]) {
  gleich(`dauerAusText(${JSON.stringify(s)}) = ${soll}`, F.dauerAusText(s), soll);
}

// Zahlwörter: jedes Wort der Liste (ein/eine/einem/einer/eines = 1 … zwölf = 12)
for (const [w, n] of Object.entries({ ein: 1, eine: 1, einem: 1, einer: 1, eines: 1, zwei: 2, drei: 3, vier: 4, 'fünf': 5, fuenf: 5, sechs: 6, sieben: 7, acht: 8, zehn: 10, 'zwölf': 12, zwoelf: 12 })) {
  gleich(`dauerAusText(„${w} Woche“) = ${n}W`, F.dauerAusText(w + ' Woche'), n + 'W');
}
gleich('dauerAusText: Groß geschrieben', [F.dauerAusText('Zwei Wochen'), F.dauerAusText('EINEN Monat')], ['2W', null]);

// ---------- rechne / bekanntgabe / zugangEinfach ----------
gleich('rechne: Frist ohne Zahl („M“, „W“) gilt nicht → offen', [F.rechne({ art: 'wid', basis: { datum: '2026-12-03', frist: 'M' } }), F.rechne({ art: 'mit', basis: { datum: '2026-12-03', frist: 'W' } })], [{ bis: null, wort: 'offen', bekannt: null }, { bis: null, wort: 'offen', bekannt: null }]);
gleich('Widerspruch: Briefdatum + 4 Tage, 1 Monat, Werktag (Do 03.12.2026 → Mo 07.12. → Do 07.01.2027)', F.rechne({ art: 'wid', basis: { datum: '2026-12-03' } }), { bis: '2027-01-07', wort: 'gerechnet', bekannt: '2026-12-07' });
gleich('Widerspruch Landesbehörde (post 3): 3 Tage', F.rechne({ art: 'wid', basis: { datum: '2026-12-03', post: 3 } }), { bis: '2027-01-06', wort: 'gerechnet', bekannt: '2026-12-06' });
gleich('Klage wie Widerspruch', F.rechne({ art: 'klage', basis: { datum: '2026-12-03' } }), { bis: '2027-01-07', wort: 'gerechnet', bekannt: '2026-12-07' });
gleich('Zugang geht dem Briefdatum vor', F.rechne({ art: 'wid', basis: { datum: '2026-12-03', zugang: '2026-12-10' } }), { bis: '2027-01-11', wort: 'gerechnet', bekannt: '2026-12-10' });
gleich('Nur Erhalt: ungefähr', F.rechne({ art: 'wid', basis: { erhalten: '2026-12-10' } }), { bis: '2027-01-11', wort: 'ungefaehr', bekannt: '2026-12-10' });
gleich('Widerspruch mit eigener Frist 2W', F.rechne({ art: 'wid', basis: { datum: '2026-12-03', frist: '2W' } }), { bis: '2026-12-21', wort: 'gerechnet', bekannt: '2026-12-07' });
gleich('Widerspruch ohne Datum: offen', F.rechne({ art: 'wid', basis: {} }), { bis: null, wort: 'offen', bekannt: null });
gleich('Fester Tag', F.rechne({ art: 'zahl', basis: { fest: '2027-02-01' } }), { bis: '2027-02-01', wort: 'fest', bekannt: null });
gleich('Mahnbescheid: 2 Wochen ab Zustellung', F.rechne({ art: 'mb', basis: { zugang: '2026-12-11' } }), { bis: '2026-12-28', wort: 'gerechnet', bekannt: '2026-12-11' });
gleich('Vollstreckungsbescheid ohne Zustellung: offen', F.rechne({ art: 'vb', basis: { datum: '2026-12-11' } }), { bis: null, wort: 'offen', bekannt: null });
gleich('Mitwirkung: Erhalt zählt, gerechnet', F.rechne({ art: 'mit', basis: { datum: '2026-12-01', erhalten: '2026-12-04', frist: '2W' } }), { bis: '2026-12-18', wort: 'gerechnet', bekannt: '2026-12-04' });
gleich('Mitwirkung nur Briefdatum: ungefähr', F.rechne({ art: 'mit', basis: { datum: '2026-12-01', frist: '2W' } }), { bis: '2026-12-15', wort: 'ungefaehr', bekannt: '2026-12-01' });
gleich('Anhörung „ab Datum dieses Schreibens“: Briefdatum, gerechnet', F.rechne({ art: 'anh', basis: { datum: '2026-12-01', erhalten: '2026-12-04', frist: '14T', abBrief: true } }), { bis: '2026-12-15', wort: 'gerechnet', bekannt: '2026-12-01' });
gleich('Anhörung abBrief ohne Datum: offen', F.rechne({ art: 'anh', basis: { erhalten: '2026-12-04', frist: '14T', abBrief: true } }), { bis: null, wort: 'offen', bekannt: null });
gleich('Mitwirkung ohne Frist: offen', F.rechne({ art: 'mit', basis: { datum: '2026-12-01' } }), { bis: null, wort: 'offen', bekannt: null });
gleich('Eigene Frist ohne festen Tag: offen', F.rechne({ art: 'eigen', basis: { datum: '2026-12-01', frist: '1M' } }), { bis: null, wort: 'offen', bekannt: null });
gleich('widerspruch(datum, zugang, erhalten, post)', [F.widerspruch('2026-12-03'), F.widerspruch(null, '2026-12-10'), F.widerspruch(null, null, '2026-12-10'), F.widerspruch('2026-12-03', null, null, 3).bis, F.widerspruch('2026-12-03', null, null, 4).bis],
  [{ bis: '2027-01-07', wort: 'gerechnet', bekannt: '2026-12-07' }, { bis: '2027-01-11', wort: 'gerechnet', bekannt: '2026-12-10' }, { bis: '2027-01-11', wort: 'ungefaehr', bekannt: '2026-12-10' }, '2027-01-06', '2027-01-07']);
gleich('Monatsende: 31.01. + 1 Monat = 28.02. (§ 188 Abs. 3 BGB), Werktag', [F.plusMonate('2027-01-31', 1), F.endeMonat('2027-01-31', 1), F.plusMonate('2028-01-31', 1), F.plusMonate('2026-11-30', 3), F.plusMonate('2026-12-15', -12)], ['2027-02-28', '2027-03-01', '2028-02-29', '2027-02-28', '2025-12-15']);
gleich('faellig = 7 Tage vor Ende', F.faellig({ bis: '2027-01-07' }), '2026-12-31');
gleich('spaeterTag = morgen', F.spaeterTag({}, '2026-12-31'), '2027-01-01');

// ---------- ausBrief ----------
const brief = (s, datum) => 'Jobcenter Nürnberg\n' + (datum === null ? '' : 'Datum: ' + (datum || '01.12.2026') + '\n') + 'Anhörung\n' + s + '\nMit freundlichen Grüßen';
const ab = (s, art, erhalten, opt, datum) => { const e = F.ausBrief(brief(s, datum), art, erhalten, opt); return e && { art: e.art, basis: e.basis, bis: e.bis, wort: e.wort }; };
const BAS = (x) => Object.assign({ datum: '2026-12-01', erhalten: null, zugang: null, frist: null, fest: null }, x);
gleich('ausBrief: fester Tag „bis zum 15.01.2027“ (Anhörung)', ab('Bitte äußern Sie sich bis zum 15.01.2027.', 'anh', '2026-12-05'), { art: 'anh', basis: BAS({ erhalten: '2026-12-05', fest: '2027-01-15' }), bis: '2027-01-15', wort: 'fest' });
gleich('ausBrief: fester Tag bei Mitwirkung, ungültiger Erhalt wird null', ab('Bitte reichen Sie die Unterlagen bis zum 15.01.2027 ein.', 'mit', '2026-02-30'), { art: 'mit', basis: BAS({ fest: '2027-01-15' }), bis: '2027-01-15', wort: 'fest' });
gleich('ausBrief: vom Nutzer geprüfter Tag ersetzt den Tag aus dem Brief', ab('Bitte äußern Sie sich bis zum 15.01.2027.', 'mit', null, { fest: '2027-01-20' }), { art: 'mit', basis: BAS({ fest: '2027-01-20' }), bis: '2027-01-20', wort: 'fest' });
gleich('ausBrief: Feld geleert → nichts raten (null)', ab('Bitte äußern Sie sich bis zum 15.01.2027.', 'mit', null, { fest: '' }), null);
gleich('ausBrief: „innerhalb von zwei Wochen“ ab Erhalt (Sa 05.12. → Mo 21.12.)', ab('Bitte äußern Sie sich innerhalb von zwei Wochen.', 'anh', '2026-12-05'), { art: 'anh', basis: BAS({ erhalten: '2026-12-05', frist: '2W' }), bis: '2026-12-21', wort: 'gerechnet' });
gleich('ausBrief: ohne Erhalt ab Briefdatum, ungefähr', ab('Bitte äußern Sie sich innerhalb von zwei Wochen.', 'anh', null), { art: 'anh', basis: BAS({ frist: '2W' }), bis: '2026-12-15', wort: 'ungefaehr' });
gleich('ausBrief: „ab Datum dieses Schreibens“: Erhalt wird verworfen', ab('Bitte reichen Sie die Unterlagen innerhalb von 14 Tagen ab Datum dieses Schreibens ein.', 'mit', '2026-12-05'), { art: 'mit', basis: BAS({ frist: '14T', abBrief: true }), bis: '2026-12-15', wort: 'gerechnet' });
gleich('ausBrief: ungültiger Tag (31.02.) → null', ab('Bitte äußern Sie sich bis zum 31.02.2027.', 'anh', null), null);
gleich('ausBrief: Termin nur als fester Tag', [ab('Sie haben einen Termin am 20.01.2027 um 10:00 Uhr.', 'termin', null), ab('Bitte äußern Sie sich innerhalb von zwei Wochen.', 'termin', null)], [{ art: 'termin', basis: BAS({ fest: '2027-01-20' }), bis: '2027-01-20', wort: 'fest' }, null]);
gleich('ausBrief: Termin-Art bei Frist-Satz mit festem Tag wird Mitwirkung', ab('Bitte äußern Sie sich bis zum 15.01.2027.', 'termin', null).art, 'mit');
gleich('ausBrief: Briefdatum fehlt → opt.datum', ab('Bitte äußern Sie sich innerhalb von zwei Wochen.', 'anh', null, { datum: '2026-12-02' }, null), { art: 'anh', basis: BAS({ datum: '2026-12-02', frist: '2W' }), bis: '2026-12-16', wort: 'ungefaehr' });
gleich('ausBrief: opt.datum ungültig → kein Datum, offen', ab('Bitte äußern Sie sich innerhalb von zwei Wochen.', 'anh', null, { datum: '2026-13-02' }, null), { art: 'anh', basis: BAS({ datum: null, frist: '2W' }), bis: null, wort: 'offen' });
gleich('ausBrief: datumFest ersetzt das erkannte Briefdatum (auch durch null)', [ab('Bitte äußern Sie sich innerhalb von zwei Wochen.', 'anh', null, { datumFest: '2026-12-03' }).basis.datum, ab('Bitte äußern Sie sich innerhalb von zwei Wochen.', 'anh', null, { datumFest: '' }).basis.datum], ['2026-12-03', null]);
gleich('ausBrief: ohne Frist-Satz, ohne Text, ohne BriefLesen → null', [F.ausBrief(brief('Wir bitten um Rückmeldung.'), 'anh'), F.ausBrief('', 'anh'), F.ausBrief(null, 'anh')], [null, null, null]);

// ---------- eintragSauber ----------
const S = F.eintragSauber;
gleich('eintragSauber: kein Objekt, unbekannte Art → null', [S(null), S('wid'), S({}), S({ art: 'xyz' }), S({ art: 'eigen', titel: '' }), S({ art: 'eigen', titel: '   ' })], [null, null, null, null, null, null]);
{
  const e = S({ art: 'wid', id: 'abc123', stelle: 'jc', titel: 'weg', basis: { datum: '2026-12-03', erhalten: '2026-02-30', zugang: 'x', frist: '2W', fest: null, post: 3 }, quelle: 'bescheid', erledigt: '2026-12-10', spaeter: '2026-13-01', neu: 5, schluessel: 'ks-2027-05-31' });
  gleich('eintragSauber: Widerspruch vollständig geprüft', e, { id: 'abc123', art: 'wid', stelle: 'jc', titel: '', basis: { datum: '2026-12-03', erhalten: null, zugang: null, frist: '2W', fest: null, post: 3 }, quelle: 'bescheid', erledigt: '2026-12-10', spaeter: null, neu: 5, schluessel: 'ks-2027-05-31', bis: '2026-12-21', wort: 'gerechnet' });
}
{
  const e = S({ art: 'mit', id: 'ABC!', stelle: 'nirgends', basis: { datum: '2026-12-01', frist: '123M', abBrief: true, post: 3 }, quelle: 'Brief!', neu: 'x', schluessel: 'A B' });
  check('eintragSauber: falsche ID → neue (8 Zeichen a–f, 0–9)', /^[0-9a-f]{8}$/.test(e.id), e.id);
  gleich('eintragSauber: unbekannte Stelle, falsche Frist, falsche Quelle, Schlüssel', [e.stelle, e.basis.frist, e.basis.abBrief, e.basis.post, e.quelle, typeof e.neu, e.neu > 0, 'schluessel' in e, e.wort], [null, null, true, undefined, 'hand', 'number', true, false, 'offen']);
  const w = S({ art: 'wid', basis: { datum: '2026-12-03', abBrief: true } });
  check('eintragSauber: abBrief nur bei Mitwirkung/Anhörung, post 3 nur bei Widerspruch/Klage', !('abBrief' in w.basis) && !('post' in S({ art: 'mit', basis: { post: 3 } }).basis) && S({ art: 'klage', basis: { post: 3 } }).basis.post === 3 && S({ art: 'anh', basis: { abBrief: true } }).basis.abBrief === true && !('abBrief' in S({ art: 'mit', basis: { abBrief: 'ja' } }).basis));
}
{
  const lang = 'x'.repeat(70), e = S({ art: 'eigen', titel: ' A\u0000b\n\n c ' + lang, notiz: 'n'.repeat(250) });
  gleich('eintragSauber: Titel ohne Steuerzeichen, Leerraum zusammengefasst, höchstens 60; Notiz höchstens 200', [e.titel.length, e.titel.slice(0, 7), e.notiz.length], [60, 'A b c x', 200]);
  gleich('eintragSauber: Titel nur bei eigen/frist', [S({ art: 'frist', titel: 'Abgabe' }).titel, S({ art: 'mit', titel: 'X' }).titel], ['Abgabe', '']);
  check('eintragSauber: leere Notiz fällt weg', !('notiz' in S({ art: 'mit', notiz: '  ' })) && !('notiz' in S({ art: 'mit' })));
}
{
  const a = S({ art: 'frist', titel: 'egal', tk: 'el.ks.titel', nk: 'el.ks.tun.belege.t', notiz: 'egal' });
  gleich('eintragSauber: erlaubte Textschlüssel tk/nk ersetzen Titel/Notiz', [a.tk, a.titel, a.nk, 'notiz' in a], ['el.ks.titel', '', 'el.ks.tun.belege.t', false]);
  const b = S({ art: 'frist', titel: 'Request to lower your heating costs', notiz: 'Document your efforts:' });
  gleich('eintragSauber: alter übersetzter Text wird zum Schlüssel', [b.tk, b.titel, b.nk, 'notiz' in b], ['el.ks.titelHeiz', '', 'el.ks.tun.belege.t', false]);
  const c = S({ art: 'frist', titel: 'Eigener Titel', tk: 'boese.schluessel', nk: 'x', notiz: 'Eigene Notiz' });
  gleich('eintragSauber: fremder Schlüssel verworfen, eigener Text bleibt', [c.tk, c.titel, c.nk, c.notiz], [undefined, 'Eigener Titel', undefined, 'Eigene Notiz']);
  const d = S({ art: 'eigen', titel: 'Aufforderung, die Wohnkosten zu senken' });
  check('eintragSauber: Textschlüssel tk nur bei art „frist“', d.titel === 'Aufforderung, die Wohnkosten zu senken' && !('tk' in d), d);
}

{
  const e = S({ art: 'wid', basis: null, id: '', quelle: '', neu: '5', schluessel: '' });
  check('eintragSauber: Grundlage null → leere Grundlage (kein Absturz), leere ID → neue, leere Quelle → „hand“, Zahl als Text → Zeitstempel, leerer Schlüssel fällt weg',
    e && e.basis.datum === null && e.wort === 'offen' && /^[0-9a-f]{8}$/.test(e.id) && e.quelle === 'hand' && typeof e.neu === 'number' && !('schluessel' in e), e);
  gleich('eintragSauber: neu NaN/unendlich → Zeitstempel (Zahl)', [typeof S({ art: 'mit', neu: NaN }).neu, Number.isFinite(S({ art: 'mit', neu: NaN }).neu), Number.isFinite(S({ art: 'mit', neu: Infinity }).neu)], ['number', true, true]);
  gleich('eintragSauber: Frist ohne Zahl („M“) wird null; 3-stellig wird null', [S({ art: 'mit', basis: { frist: 'M' } }).basis.frist, S({ art: 'mit', basis: { frist: '100T' } }).basis.frist, S({ art: 'mit', basis: { frist: '12W' } }).basis.frist], [null, null, '12W']);
  gleich('eintragSauber: ID höchstens 16 Zeichen a–z/0–9, Quelle höchstens 16 a–z, Schlüssel höchstens 40', [S({ art: 'mit', id: 'a'.repeat(16) }).id, S({ art: 'mit', id: 'a'.repeat(17) }).id.length, S({ art: 'mit', quelle: 'q'.repeat(17) }).quelle, S({ art: 'mit', schluessel: 'k'.repeat(41) }).schluessel, S({ art: 'mit', schluessel: 'k'.repeat(40) }).schluessel.length], ['a'.repeat(16), 8, 'hand', undefined, 40]);
}

// ---------- normiere / kuerzen ----------
gleich('normiere: kaputt/leer → leere Liste', [F.normiere('{kaputt'), F.normiere(null), F.normiere('5'), F.normiere({ e: 'x' })], [{ v: 1, e: [] }, { v: 1, e: [] }, { v: 1, e: [] }, { v: 1, e: [] }]);
{
  const heute = '2026-12-14';
  const roh = { e: [
    { art: 'eigen', id: 'a', titel: 'A', neu: 1, basis: { fest: '2027-01-01' }, erledigt: '2026-11-14' }, // genau 30 Tage: bleibt
    { art: 'eigen', id: 'b', titel: 'B', neu: 2, basis: { fest: '2027-01-01' }, erledigt: '2026-11-13' }, // 31 Tage: weg
    { art: 'eigen', id: 'c', titel: 'C', neu: 3, basis: { fest: '2027-01-01' } },
    { art: 'quatsch', id: 'd', neu: 4 }] };
  gleich('normiere: erledigte nach 30 Tagen weg (Grenze genau 30 bleibt), Unbekanntes weg, neueste zuerst', F.normiere(JSON.stringify(roh), heute).e.map((x) => x.id), ['c', 'a']);
  gleich('normiere: ohne heute bleibt auch Altes', F.normiere(roh).e.map((x) => x.id), ['c', 'b', 'a']);
  const viele = []; for (let i = 0; i < 60; i++) viele.push({ art: 'eigen', id: 'e' + i, titel: 'T' + i, neu: i, basis: { fest: '2027-01-01' }, erledigt: i % 3 === 0 ? '2026-12-10' : null });
  const k = F.normiere({ e: viele }, heute).e;
  const offen = viele.filter((x) => !x.erledigt).map((x) => x.id).reverse(), erl = viele.filter((x) => x.erledigt).map((x) => x.id).reverse();
  gleich('normiere: höchstens 50; alle 40 offenen bleiben, dazu die 10 neuesten erledigten; Reihenfolge neueste zuerst', [k.length, k.filter((x) => !x.erledigt).length, k.filter((x) => x.erledigt).map((x) => x.id).join(), k.map((x) => x.neu).every((v, i, a) => i === 0 || a[i - 1] > v)], [50, 40, erl.slice(0, 10).join(), true]);
  const nurOffen = []; for (let i = 0; i < 55; i++) nurOffen.push({ art: 'eigen', id: 'o' + i, titel: 'T', neu: i, basis: {} });
  gleich('normiere: 55 offene → die 50 neuesten', F.normiere({ e: nurOffen }).e.map((x) => x.id).join(), nurOffen.map((x) => x.id).reverse().slice(0, 50).join());
  check('normiere: offen kommt vor gekürztem Erledigten', offen.length === 40);
}

// ---------- schluessel ----------
gleich('schluessel: eigener Schlüssel', F.schluessel({ schluessel: 'ks-1', art: 'wid', bis: '2027-01-01' }), 'k|ks-1');
gleich('schluessel: Art, Stelle, Ende', F.schluessel({ art: 'wid', stelle: 'jc', bis: '2027-01-07' }), 'wid|jc|2027-01-07');
gleich('schluessel: ohne Ende Grundlage', F.schluessel({ art: 'wid', basis: { datum: '2026-12-01', zugang: '2026-12-05', erhalten: '2026-12-04', frist: '1M' } }), 'wid||o2026-12-01/2026-12-05/2026-12-04/1M');
gleich('schluessel: ohne Ende und ohne Grundlage', F.schluessel({ art: 'mit' }), 'mit||o///');
gleich('schluessel: Titel klein, tk vor Titel', [F.schluessel({ art: 'eigen', titel: 'Miete ZAHLEN', bis: '2027-01-01' }), F.schluessel({ art: 'frist', tk: 'el.ks.titel', titel: 'X', bis: '2027-01-01' })], ['eigen||miete zahlen|2027-01-01', 'frist||tk:el.ks.titel|2027-01-01']);

// ---------- zeigen ----------
{
  const heute = '2026-12-14';
  const L = [
    { id: 'heute', bis: '2026-12-14', wort: 'gerechnet' }, { id: 'in7', bis: '2026-12-21', wort: 'gerechnet' }, { id: 'in8', bis: '2026-12-22', wort: 'gerechnet' },
    { id: 'vor14', bis: '2026-11-30', wort: 'gerechnet' }, { id: 'vor15', bis: '2026-11-29', wort: 'gerechnet' }, { id: 'erl', bis: '2026-12-15', erledigt: '2026-12-13' },
    { id: 'offen', bis: null, wort: 'offen' }, { id: 'spaeter', bis: '2026-12-15', spaeter: '2026-12-15' }, { id: 'spaeterHeute', bis: '2026-12-16', spaeter: '2026-12-14', wort: 'ungefaehr' },
    { id: 'fest16', bis: '2026-12-16', wort: 'fest' }, { id: 'unge16', bis: '2026-12-16', wort: 'ungefaehr' }];
  gleich('zeigen: 0–7 Tage vorher bis 14 Tage danach, nicht erledigt, nicht später; früheres Ende zuerst, bei gleichem Tag „fest“ zuerst', F.zeigen(L, heute).map((x) => x.id), ['vor14', 'heute', 'fest16', 'spaeterHeute', 'unge16', 'in7']);
}
console.log((fehler ? 'FEHLER: ' : 'OK: ') + '[kette-fristen-daten] ' + (n - fehler) + ' von ' + n + ' Prüfungen bestanden');
process.exit(fehler ? 1 : 0);
