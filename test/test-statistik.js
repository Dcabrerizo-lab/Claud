// [statistik] Statistik ohne Namen (Monatssummen) für Beratungsstellen (src/statistik.js, Entscheidung David 13.12.2026, Konzept 2a) – Logik und Speicher:
// - Zählung je Ereignis als Prozesskette: Vorgang → Check → Antrag → Widerspruch → Weitergabe (beide Richtungen) → Monatswechsel
// - nur feste Codes; Namen, Beträge, PLZ, Freitext werden nie angenommen; nichts Personenbezogenes im Speicher und im Export
//   (Suche nach Namen/Beträgen/PLZ der Testdaten im CSV, in der Datei für die Leitung und in der Jahresübersicht → leer)
// - aus = zählt nicht; ohne Erlaubnis (keine Lizenz, kein Beratungsmodus, Ansicht für Ratsuchende) = zählt nicht
// - Check: Zwischenstände beim Tippen zählen nicht, „möglich, weil Angaben fehlen“ zählt nicht, je Vorgang und Sitzung einmal
// - CSV: UTF-8 mit BOM, Semikolon, Spalten Monat;Kategorie;Merkmal;Wert, „unter 3“, Formel-Injektion entschärft
// - Zusammenzählen mehrerer Dateien; böse Dateien (kaputt, fremd, zu groß, Prototyp-Schlüssel, unbekannte Codes, Kommazahlen …) abgelehnt
// - Tresor (src/vorgaenge.js): Löschen eines Vorgangs, Rückgängig ändern die Zähler nicht; „Alles löschen“ löscht sie; mit PIN verschlüsselt
'use strict';
const S = require('../src/statistik.js');
const V = require('../src/vorgaenge.js');
const W = require('../src/weitergabe.js');
const { webcrypto } = require('crypto');
if (!globalThis.crypto) globalThis.crypto = webcrypto;

let n = 0, f = 0;
const ck = (name, c, x) => { n++; if (!c) { f++; console.log('FAIL [statistik] ' + name + (x === undefined ? '' : ' -> ' + JSON.stringify(x).slice(0, 400))); } };
const wirft = (fn, art) => { try { fn(); return false; } catch (e) { return !art || e.art === art; } };

// ---------- Stabile Codes (Prüfrunde 8, 19.12.2026) [stat-codes] ----------
{
  // Alle je gezählten Leistungen. Fällt eine aus src/rules.js weg, gehört sie nach FRUEHER in src/statistik.js; hier nie eine Zeile löschen.
  const JE = ['wohngeld', 'ggeld', 'rundfunk', 'wbs', 'kindergeld', 'kiz', 'but', 'uvg', 'gsa', 'hlu', 'bafoeg', 'pflege', 'alg1', 'krankengeld', 'elterngeld', 'mutter', 'kkg', 'hzp', 'lpg', 'asylblg', 'kgBeh', 'emrente', 'srente', 'eingl', 'pausch', 'ausweis', 'blindengeld', 'blh', 'pflegeplus', 'arbeit', 'zuzahl', 'bab'];
  const mit = (c) => JSON.stringify({ format: S.FORMAT, v: 1, g: 'abcdef01', stand: '2026-12', m: { '2026-12': { ['leistung|' + c]: 3 } } });
  ck('[stat-codes] jeder je benutzte Code bleibt in der Datei für die Leitung lesbar', JE.every((c) => !wirft(() => S.ausDatei(mit(c)))), JE.filter((c) => wirft(() => S.ausDatei(mit(c)))));
  const neu = Object.keys(S.namen('leistung')).filter((c) => !JE.includes(c)); ck('[stat-codes] neue Leistung auch in die Liste JE eintragen', neu.length === 0, neu);
  // eigener Speicher mit unbekanntem Code: nichts geht verloren, es wird weitergezählt
  const alt = { v: 1, an: true, g: '12345678', m: { '2026-11': { 'beratung|neu': 40, 'leistung|altleistung': 4 } } };
  const x = S.zaehlen(alt, 'beratung', 'neu', '2026-12');
  ck('[stat-codes] eigener Speicher: 40 Beratungen und der alte Eintrag bleiben', x.an && x.m['2026-11']['beratung|neu'] === 40 && x.m['2026-11']['leistung|altleistung'] === 4 && x.m['2026-12']['beratung|neu'] === 1, x);
  ck('[stat-codes] Übersicht zeigt ihn als früheren Eintrag', S.tabelle(x.m, '2026').some((r) => r.name === 'Früherer Eintrag (altleistung)' && r.jahr === 4));
  ck('[stat-codes] Datei für die Leitung bleibt lesbar', !wirft(() => S.ausDatei(S.datei(alt, '2026-12'))) && S.ausDatei(S.datei(alt, '2026-12')).m['2026-11']['beratung|neu'] === 40);
  ck('[stat-codes] fremde Datei mit unbekanntem Code weiter abgelehnt', wirft(() => S.ausDatei(mit('Erika')), 'kaputt'));
  ck('[stat-codes] eigener Speicher: kein Freitext, keine fremde Kategorie', ['leistung|<b>', 'leistung|Max Muster', 'name|Erika', 'leistung|__proto__'].every((k) => S.gueltig({ v: 1, an: true, m: { '2026-11': { [k]: 1 } } }) === null));
}

// ---------- Codes und Zählen ----------
ck('Kategorien fest', JSON.stringify(S.KAT) === JSON.stringify(['beratung', 'leistung', 'sprache', 'brief', 'antrag', 'widerspruch', 'weitergabe']));
ck('Leistungen aus den Regeln (z. B. Wohngeld, Kindergeld)', S.erlaubt('leistung', 'wohngeld') && S.erlaubt('leistung', 'kindergeld') && S.namen('leistung').wohngeld === 'Wohngeld');
ck('13 Sprachen', Object.keys(S.FEST.sprache).length === 13);
['Mustermann', '91054', '1234', '<b>x</b>', '__proto__', 'constructor', '', 'wohngeld|x'].forEach((c) => ck('fremder Code abgewiesen: ' + c, !S.erlaubt('leistung', c) && !S.erlaubt('brief', c)));
ck('unbekannte Kategorie abgewiesen', !S.erlaubt('name', 'neu') && !S.erlaubt('__proto__', 'neu'));
let d = S.leer(true);
ck('leer: aus/an, Gerätekennung 8 Hex', d.an === true && /^[0-9a-f]{8}$/.test(d.g) && JSON.stringify(d.m) === '{}');
d = S.zaehlen(d, 'beratung', 'neu', '2026-12'); d = S.zaehlen(d, 'beratung', 'neu', '2026-12');
ck('Zähler wird direkt erhöht (kein Ereignisprotokoll)', d.m['2026-12']['beratung|neu'] === 2 && Object.keys(d).sort().join() === 'an,g,m,v');
const vor = JSON.stringify(d);
d = S.zaehlen(d, 'beratung', 'Erika Mustermann', '2026-12'); d = S.zaehlen(d, 'leistung', 'wohngeld', '2026-12-13'); d = S.zaehlen(d, 'leistung', 'wohngeld', '12:30');
ck('fremder Code, Datum mit Tag oder Uhrzeit: nichts gezählt', JSON.stringify(d) === vor);
ck('gueltig lehnt Kommazahl, 0, negative Zahl, fremdes Feld ab', [{ v: 1, m: { '2026-12': { 'beratung|neu': 1.5 } } }, { v: 1, m: { '2026-12': { 'beratung|neu': 0 } } },
  { v: 1, m: { '2026-12': { 'beratung|neu': -1 } } }, { v: 1, m: {}, name: 'x' }, { v: 2, m: {} }, { v: 1, m: { '2026-13': {} } }].every((x) => S.gueltig(x) === null));

// ---------- Prozesskette mit Sitzung (Ereignisse wie in der App) ----------
let speicher = null, darf = true, vgId = 'A', jetzt = new Date(2026, 11, 13, 9, 41);
S.verbinden({ darf: () => darf, lesen: () => speicher, schreiben: (x) => { speicher = JSON.parse(JSON.stringify(x)); return true; }, vorgang: () => vgId, jetzt: () => jetzt });
const N = (k) => ((speicher && speicher.m[S.monat(jetzt)]) || {})[k] || 0;
// aus = zählt nicht
speicher = S.leer(false); speicher.g = 'abcdef01'; // feste Kennung: der Suchtest nach Testdaten bleibt stabil
ck('aus: zaehle liefert false, nichts gespeichert', S.zaehle('beratung', 'neu') === false && N('beratung|neu') === 0);
speicher.an = true;
// ohne Erlaubnis (keine Lizenz / kein Beratungsmodus / Ansicht für Ratsuchende) = zählt nicht
darf = false;
ck('ohne Erlaubnis: nichts gezählt', S.zaehle('beratung', 'neu') === false && N('beratung|neu') === 0);
S.ergebnis([{ id: 'wohngeld', level: 'ja' }]); S.abschluss();
ck('ohne Erlaubnis: Check zählt nicht', N('leistung|wohngeld') === 0);
darf = true;
// 1. Vorgang anlegen (neu + Sprache)
vgId = 'B'; S.zaehle('beratung', 'neu'); S.zaehle('sprache', 'tr');
ck('Kette 1: Beratung neu und Sprache gezählt', N('beratung|neu') === 1 && N('sprache|tr') === 1);
// 2. Check: leerer Vorgang, Zwischenstand, Endstand, Abschluss
S.ergebnis([]);
S.ergebnis([{ id: 'ggeld', level: 'ja' }, { id: 'kiz', level: 'vielleicht', hl: 'angabeFehlt' }]); // Zwischenstand beim Tippen
S.ergebnis([{ id: 'wohngeld', level: 'ja' }, { id: 'kiz', level: 'vielleicht' }, { id: 'uvg', level: 'vielleicht', hl: 'angabeFehlt' }, { id: 'bafoeg', level: 'nein' }]);
ck('Kette 2: vor dem Abschluss noch nichts gezählt', N('leistung|wohngeld') === 0);
S.abschluss();
ck('Kette 2: beim Abschluss nur Endstand mit wahrscheinlich/möglich', N('leistung|wohngeld') === 1 && N('leistung|kiz') === 1 && N('leistung|ggeld') === 0 && N('leistung|uvg') === 0 && N('leistung|bafoeg') === 0, speicher.m);
S.ergebnis([{ id: 'wohngeld', level: 'ja' }, { id: 'kiz', level: 'vielleicht' }]); S.abschluss(); S.abschluss();
ck('Kette 2: je Vorgang und Sitzung nur einmal', N('leistung|wohngeld') === 1 && N('leistung|kiz') === 1);
// 3. Antrag (Mappe zweimal gedruckt: einmal), Briefart
S.zaehle('antrag', 'wohngeld', { einmal: true }); S.zaehle('antrag', 'wohngeld', { einmal: true }); S.zaehle('brief', 'jc', { einmal: true }); S.zaehle('brief', 'jc', { einmal: true });
ck('Kette 3: Antrag und Briefart einmal je Vorgang', N('antrag|wohngeld') === 1 && N('brief|jc') === 1);
// 4. Widerspruch
S.zaehle('widerspruch', 'bs');
ck('Kette 4: Widerspruch gezählt', N('widerspruch|bs') === 1);
// 5. Weitergabe beide Richtungen
S.zaehle('weitergabe', 'qr-aus', { einmal: true }); S.zaehle('weitergabe', 'datei-ein'); S.zaehle('beratung', 'empfangen');
ck('Kette 5: Weitergabe aus und ein, Beratung empfangen', N('weitergabe|qr-aus') === 1 && N('weitergabe|datei-ein') === 1 && N('beratung|empfangen') === 1);
// Wechsel zu anderem Vorgang mit vorhandenem Ergebnis: gilt als schon gezählt (z. B. nach Neustart)
vgId = 'C'; S.ergebnis([{ id: 'wohngeld', level: 'ja' }]); S.abschluss();
ck('anderer Vorgang mit vorhandenem Ergebnis: nicht doppelt gezählt', N('leistung|wohngeld') === 1);
S.ergebnis([{ id: 'wohngeld', level: 'ja' }, { id: 'kindergeld', level: 'ja' }]); S.abschluss();
ck('neu dazugekommene Leistung im anderen Vorgang zählt', N('leistung|kindergeld') === 1);
// Abschluss beim Vorgangswechsel
S.ergebnis([{ id: 'wohngeld', level: 'ja' }, { id: 'kindergeld', level: 'ja' }, { id: 'but', level: 'vielleicht' }]);
vgId = 'D'; S.ergebnis([]);
ck('Wechsel des Vorgangs schließt den Check ab', N('leistung|but') === 1);
// 6. Monatswechsel
jetzt = new Date(2027, 0, 2, 10, 0); vgId = 'E'; S.zaehle('beratung', 'neu');
ck('Kette 6: neuer Monat bekommt eigene Summe, Dezember bleibt', speicher.m['2027-01']['beratung|neu'] === 1 && speicher.m['2026-12']['beratung|neu'] === 1);
ck('nichts außer Monat → Zähler gespeichert (keine Vorgangs-IDs, keine Uhrzeit)', !/"[A-E]"|09:41|10:00/.test(JSON.stringify(speicher)) && Object.keys(speicher.m).every((m) => /^\d{4}-\d\d$/.test(m)));
// Prüfer-Fund 7 (13.12.2026): ja → nein → ja im selben Vorgang zählt je Vorgang und Monat nur einmal, auch über Vorgangswechsel und Neustart
{
  jetzt = new Date(2027, 1, 3, 11, 0); const NF = (k) => ((speicher.m['2027-02']) || {})[k] || 0;
  vgId = 'X1'; S.ergebnis([]); S.ergebnis([{ id: 'wohngeld', level: 'ja' }]); S.abschluss();
  ck('[stat-merker] erstes Mal gezählt', NF('leistung|wohngeld') === 1);
  S.ergebnis([{ id: 'wohngeld', level: 'nein' }]); vgId = 'X2'; S.ergebnis([]); vgId = 'X1'; S.ergebnis([]); S.ergebnis([{ id: 'wohngeld', level: 'ja' }]); S.abschluss();
  ck('[stat-merker] ja → nein → ja über Vorgangswechsel: nicht doppelt', NF('leistung|wohngeld') === 1, speicher.m['2027-02']);
  S.vergessen(); vgId = 'X1'; S.ergebnis([]); S.ergebnis([{ id: 'wohngeld', level: 'ja' }]); S.abschluss();
  ck('[stat-merker] nach Neustart (neue Sitzung): nicht doppelt', NF('leistung|wohngeld') === 1);
  vgId = 'X2'; S.ergebnis([]); S.ergebnis([{ id: 'wohngeld', level: 'ja' }]); S.abschluss();
  ck('[stat-merker] anderer Vorgang darf dieselbe Leistung zählen', NF('leistung|wohngeld') === 2);
  ck('[stat-merker] Merker ohne Klartext: nur Prüfsummen, keine Vorgangs-IDs, nur laufender Monat', Object.keys(speicher.z).join() === '2027-02' && speicher.z['2027-02'].every((h) => /^[0-9a-f]{8}$/.test(h)) && !/X1|X2|wohngeld"/.test(JSON.stringify(speicher.z)));
  ck('[stat-merker] Merker nicht in der Datei für die Leitung und nicht im CSV', !('z' in JSON.parse(S.datei(speicher))) && !S.csv(speicher.m, '2027').includes(speicher.z['2027-02'][0]));
  jetzt = new Date(2027, 2, 1, 9, 0); vgId = 'X1'; S.vergessen(); S.ergebnis([]); S.ergebnis([{ id: 'wohngeld', level: 'ja' }]); S.abschluss();
  ck('[stat-merker] neuer Monat: zählt wieder einmal, Merker des Vormonats verfällt', speicher.m['2027-03']['leistung|wohngeld'] === 1 && Object.keys(speicher.z).join() === '2027-03');
  ck('[stat-merker] fremder Merker wird abgelehnt', S.gueltig({ v: 1, m: {}, z: { '2027-03': ['Mustermann'] } }) === null && S.gueltig({ v: 1, m: {}, z: { '2027-03': [], '2027-02': [] } }) === null);
}
// ausschalten: zählt nicht mehr
speicher.an = false;
ck('ausgeschaltet: zählt nicht mehr', S.zaehle('beratung', 'neu') === false && speicher.m['2027-01']['beratung|neu'] === 1);
speicher.an = true;

// ---------- Export ----------
const TEST_PERS = ['Erika', 'Mustermann', '91054', '1.234,56', '1234', '1980-05-17', 'Hauptstraße'];
let m = { '2026-12': { 'beratung|neu': 5, 'leistung|wohngeld': 2, 'leistung|kiz': 3, 'brief|jc': 1 }, '2026-11': { 'beratung|neu': 4 } };
const c = S.csv(m, '2026');
ck('CSV: BOM, Kopfzeile, Semikolon, CRLF', c.charCodeAt(0) === 0xfeff && c.slice(1).startsWith('Monat;Kategorie;Merkmal;Wert\r\n') && c.endsWith('\r\n'));
ck('CSV: Monatswerte und Jahressumme', c.includes('2026-12;Angelegte Vorgänge;Neuer Vorgang angelegt;5') && c.includes('2026 gesamt;Angelegte Vorgänge;Neuer Vorgang angelegt;9'));
ck('CSV: unter 3 statt 1 und 2, 3 bleibt 3', c.includes(';Wohngeld;unter 3') && c.includes(';Jobcenter;unter 3') && c.includes(';Kinderzuschlag;3') && !/;[12]\r\n/.test(c), c);
ck('anzeige: 1, 2 → unter 3; 3 → 3', S.anzeige(1) === 'unter 3' && S.anzeige(2) === 'unter 3' && S.anzeige(3) === '3' && S.anzeige(17) === '17');
ck('Zelle: Formel-Injektion entschärft', ['=1+1', '+1', '-1', '@SUM(A1)', '\tx', '\rx'].every((x) => S.zelle(x)[0] === "'" || S.zelle(x)[1] === "'") && S.zelle('a;b') === '"a;b"' && S.zelle('a"b') === '"a""b"');
ck('Jahr ohne Daten: nur Kopfzeile', S.csv(m, '2025') === '﻿Monat;Kategorie;Merkmal;Wert\r\n');
const pdf = JSON.stringify(S.pdfSeiten(m, '2026', 3));
ck('Jahresübersicht (PDF): Titel, unter 3, Geräte', pdf.includes('Jahresübersicht 2026') && pdf.includes('unter 3') && pdf.includes('aus 3 Geräten') && !/: [12] im Jahr/.test(pdf));
// Fable-Hinweis 13.12.2026 [stat-rueckrechnung]: kein „unter 3“-Monat aus Jahressumme und übrigen Monaten zurückrechenbar
{
  const mr = { '2026-03': { 'leistung|kiz': 10, 'brief|pk': 1 }, '2026-04': { 'leistung|kiz': 1, 'brief|pk': 2 }, '2026-05': { 'leistung|uvg': 4 } };
  const cr = S.csv(mr, '2026');
  ck('[stat-rueckrechnung] Jahressumme mit „unter 3“-Monat nur als Untergrenze', cr.includes('2026 gesamt;' + S.KAT_DE.leistung + ';Kinderzuschlag;mindestens 11') && !/;11\r\n/.test(cr), cr);
  ck('[stat-rueckrechnung] nur kleine Monate: Summe 3 nicht genau', cr.includes(';Pflegekasse;mindestens 2') || cr.includes(';Pflegekasse;mindestens'), cr);
  ck('[stat-rueckrechnung] ohne kleinen Monat bleibt die Summe genau', cr.includes('2026 gesamt;' + S.KAT_DE.leistung + ';Unterhaltsvorschuss;4'));
  const pr = JSON.stringify(S.pdfSeiten(mr, '2026', 1));
  ck('[stat-rueckrechnung] Jahresübersicht genauso', pr.includes('Kinderzuschlag: mindestens 11 im Jahr') && !pr.includes(': 11 im Jahr'));
  // Gegenprobe: für jeden unterdrückten Monat sind 1 und 2 mit allen angezeigten Werten vereinbar
  let lecks = 0;
  const zrnd = require('./zufall.js').zufall(Number(process.env.ZUFALL_SEED) || 20261218); // fester Zufall: wiederholbar
  for (let i = 0; i < 2000; i++) {
    const mon = Array.from({ length: 12 }, () => { const r = zrnd(); return r < 0.5 ? 0 : r < 0.7 ? 1 + Math.floor(zrnd() * 2) : 3 + Math.floor(zrnd() * 20); });
    const row = { monate: mon, jahr: mon.reduce((a, b) => a + b, 0) }, zeig = S.jahrAnzeige(row);
    mon.forEach((x, j) => { if (x > 0 && x < 3) { const anders = mon.slice(); anders[j] = 3 - x; const r2 = { monate: anders, jahr: anders.reduce((a, b) => a + b, 0) }; if (S.jahrAnzeige(r2) !== zeig) lecks++; } });
  }
  ck('[stat-rueckrechnung] 2000 Zufallszeilen: kein unterdrückter Monat erkennbar (1 und 2 ergeben dieselbe Anzeige)', lecks === 0, { lecks, wiederholen: 'ZUFALL_SEED=' + (Number(process.env.ZUFALL_SEED) || 20261218) });
  ck('[stat-rueckrechnung] keine Kategorie- oder Gesamtsummen im CSV', !/gesamt;[^;]*;(Summe|Alle)/.test(cr) && cr.split('\r\n').filter((z) => z.includes('gesamt')).length === 3);
}
// Nichts Personenbezogenes: volle Kette mit Testdaten-Namen versucht, Export durchsucht
const alles = [S.csv(speicher.m, '2026'), S.csv(speicher.m, '2027'), S.datei(speicher), JSON.stringify(S.pdfSeiten(speicher.m, '2026', 1)), JSON.stringify(speicher)].join('\n');
TEST_PERS.forEach((x) => ck('kein „' + x + '“ in Speicher und Export', !alles.includes(x)));

// ---------- Datei für die Leitung, Zusammenzählen, böse Dateien ----------
const a = S.leer(true), b = S.leer(true);
a.m = { '2026-12': { 'beratung|neu': 2, 'sprache|ar': 1 } }; b.m = { '2026-12': { 'beratung|neu': 1 }, '2026-10': { 'brief|pk': 4 } };
const da = S.ausDatei(S.datei(a, '2026-12')), db = S.ausDatei('﻿' + S.datei(b, '2026-12'));
ck('Datei hin und zurück (auch mit BOM)', da.g === a.g && db.m['2026-10']['brief|pk'] === 4 && da.stand === '2026-12');
ck('Datei: nur format, v, g, stand, m', Object.keys(JSON.parse(S.datei(a))).sort().join() === 'format,g,m,stand,v');
const sum = S.summe([a.m, da.m === a.m ? {} : {}, db.m]);
ck('Zusammenzählen mehrerer Geräte', sum['2026-12']['beratung|neu'] === 3 && sum['2026-12']['sprache|ar'] === 1 && sum['2026-10']['brief|pk'] === 4);
ck('zusammengezählt: aus 2+1 wird 3 (nicht mehr „unter 3“)', S.csv(sum, '2026').includes('2026-12;Angelegte Vorgänge;Neuer Vorgang angelegt;3'));
const gut = JSON.parse(S.datei(a));
const boese = {
  'kein JSON': 'hallo', 'leer': '', 'Zahl': '42', 'Liste': '[]', 'null': 'null',
  'fremdes Format': JSON.stringify(Object.assign({}, gut, { format: 'solo' })),
  'SoLo-Weitergabedatei': W.datei('SOLO:abc'),
  'Version 2': JSON.stringify(Object.assign({}, gut, { v: 2 })),
  'zusätzliches Feld (Name)': JSON.stringify(Object.assign({}, gut, { name: 'Erika Mustermann' })),
  'Kennung falsch': JSON.stringify(Object.assign({}, gut, { g: 'Mustermann' })),
  'Stand mit Tag': JSON.stringify(Object.assign({}, gut, { stand: '2026-12-13' })),
  'Monat 13': JSON.stringify(Object.assign({}, gut, { m: { '2026-13': { 'beratung|neu': 1 } } })),
  'unbekannter Code': JSON.stringify(Object.assign({}, gut, { m: { '2026-12': { 'beratung|Erika': 1 } } })),
  'Betrag als Code': JSON.stringify(Object.assign({}, gut, { m: { '2026-12': { 'leistung|1234,56': 1 } } })),
  'PLZ als Kategorie': JSON.stringify(Object.assign({}, gut, { m: { '2026-12': { 'plz|91054': 1 } } })),
  'Prototyp-Schlüssel': '{"format":"solo-statistik","v":1,"g":"0123abcd","stand":"2026-12","m":{"__proto__":{"beratung|neu":1}}}',
  'Prototyp im Monat': '{"format":"solo-statistik","v":1,"g":"0123abcd","stand":"2026-12","m":{"2026-12":{"__proto__":1}}}',
  'Kommazahl': JSON.stringify(Object.assign({}, gut, { m: { '2026-12': { 'beratung|neu': 1.5 } } })),
  'negativ': JSON.stringify(Object.assign({}, gut, { m: { '2026-12': { 'beratung|neu': -3 } } })),
  'Zahl als Text': JSON.stringify(Object.assign({}, gut, { m: { '2026-12': { 'beratung|neu': '3' } } })),
  'riesige Zahl': JSON.stringify(Object.assign({}, gut, { m: { '2026-12': { 'beratung|neu': 1e12 } } })),
  'Formel als Code': JSON.stringify(Object.assign({}, gut, { m: { '2026-12': { 'beratung|=HYPERLINK("x")': 1 } } })),
  'zu groß': JSON.stringify(Object.assign({}, gut, { x: 'a'.repeat(600 * 1024) })),
  'zu viele Monate': JSON.stringify(Object.assign({}, gut, { m: Object.fromEntries(Array.from({ length: 300 }, (_, i) => [(1800 + i) + '-01', { 'beratung|neu': 1 }])) }))
};
Object.entries(boese).forEach(([k, txt]) => ck('böse Datei abgelehnt: ' + k, wirft(() => S.ausDatei(txt))));
ck('kein Text → format', wirft(() => S.ausDatei(null), 'format') && wirft(() => S.ausDatei(boese['zu groß']), 'zuGross'));
ck('Prototyp unverändert', ({}).beratung === undefined && Object.prototype['beratung|neu'] === undefined);

// ---------- Tresor: unabhängig von Vorgängen, verschlüsselt, Alles löschen ----------
function roh() { const mem = {}; return { mem, get: (k, cb) => cb(k in mem ? mem[k] : null), set: (k, v, fe, ok) => { mem[k] = String(v); if (ok) ok(); }, remove: (k) => { delete mem[k]; } }; }
(async () => {
  const R = roh(), T = V.tresor(R, { iter: 1000 });
  await T.fertig();
  ck('Tresor: ohne Statistik null', T.stat() === null);
  const st = S.zaehlen(S.leer(true), 'beratung', 'neu', '2026-12');
  T.neu('Erika Mustermann'); const idB = T.neu('Zweiter');
  ck('statSetzen speichert', T.statSetzen(st) === true && T.stat().m['2026-12']['beratung|neu'] === 1);
  await T.fertig();
  const sich = T.sicherung();
  T.loeschen(idB); await T.fertig();
  ck('Vorgang löschen ändert die Zähler nicht', T.stat().m['2026-12']['beratung|neu'] === 1);
  T.statSetzen(S.zaehlen(T.stat(), 'beratung', 'neu', '2026-12'));
  T.zurueck(sich); await T.fertig();
  ck('Rückgängig holt keine alten Zähler zurück (bleibt 2)', T.stat().m['2026-12']['beratung|neu'] === 2 && T.liste().some((v) => v.id === idB));
  ck('Speicher: Statistik getrennt von den Vorgangsdaten (eigener Teil „stat“)', JSON.parse(R.mem['lotse.vorgaenge']).klar.stat.m['2026-12']['beratung|neu'] === 2);
  // neu laden: bleibt
  const T2 = V.tresor(R, { iter: 1000 }); await T2.fertig();
  ck('nach Neustart noch da', T2.stat() && T2.stat().m['2026-12']['beratung|neu'] === 2);
  // PIN: verschlüsselt
  ck('PIN setzen', await T2.pinSetzen('204816') === true);
  await T2.fertig();
  ck('mit PIN: Zähler nicht im Klartext gespeichert', !JSON.stringify(R.mem).includes('beratung|neu') && !JSON.stringify(R.mem).includes('"stat"'));
  const T3 = V.tresor(R, { iter: 1000 });
  ck('gesperrt: keine Statistik lesbar, kein Schreiben', T3.stat() === null && T3.statSetzen(S.leer(true)) === false);
  await T3.entsperren('204816');
  ck('entsperrt: Zähler wieder da', T3.stat() && T3.stat().m['2026-12']['beratung|neu'] === 2);
  // automatisches Löschen der Vorgänge lässt die Statistik
  // Alles löschen
  await T3.allesLoeschen(); await T3.fertig();
  ck('„Alles löschen“ löscht die Statistik', T3.stat() === null && !JSON.stringify(R.mem).includes('beratung'));

  // [stat-text-1412] Fable-Rechtsprüfung 14.12.2026 (F6): keine absolute Zusage „niemand erkennbar“ / „nichts zurückrechnen“ (Unterdrückung kleiner
  // Werte senkt das Risiko, schließt Rückschlüsse über Summen anderer Merkmale aber nicht aus); alle Sprachen, Einfache Sprache, Datenschutzseiten.
  {
    const fs = require('fs'), path = require('path'), W = path.join(__dirname, '..');
    const de = JSON.parse(fs.readFileSync(path.join(W, 'src/lang/statistik/de.json'), 'utf8'));
    ck('[stat-text-1412] Deutsch: „damit einzelne Personen möglichst nicht erkennbar sind“', de['st.unter3'] === 'Werte unter 3 stehen als „unter 3“, damit einzelne Personen möglichst nicht erkennbar sind.', de['st.unter3']);
    const ALT = /niemand erkennbar|no one can be identified|kimse tanınmasın|لا يمكن التعرف على أحد|никого нельзя|нікого не можна|nikogo nie|nimeni să nu|personne ne soit|کسی قابل شناسایی|کسی شناخته نشود|هېڅوک|aan qofna|erkennt man niemanden/;
    const dateien = fs.readdirSync(path.join(W, 'src/lang/statistik')).map((d) => 'src/lang/statistik/' + d).concat(['src/lang/einfach/statistik.json']);
    ck('[stat-text-1412] 13 Sprachen + Einfache Sprache vorhanden', dateien.length >= 14, dateien.length);
    for (const d of dateien) { const t = JSON.parse(fs.readFileSync(path.join(W, d), 'utf8'))['st.unter3'] || ''; ck('[stat-text-1412] ' + d + ': keine absolute Zusage', t && !ALT.test(t) && /3/.test(t), t); }
    for (const d of ['datenschutz.html', 'datenschutz-ios.html', 'site/datenschutz.html', 'site/datenschutz-ios.html']) {
      const t = fs.readFileSync(path.join(W, d), 'utf8');
      ck('[stat-text-1412] ' + d + ': keine Zusage, dass sich nichts zurückrechnen lässt; Hinweis auf wenige Beratungen (Entscheidung David 25.12.2026)', /Bei wenigen Beratungen können Zahlen auf eine einzelne Beratung hinweisen\./.test(t) && !/zurückrechnen lässt|nie einzelne Zeilen/.test(t) && /nicht automatisch gelöscht/.test(t) && /Themenliste/.test(t));
    }
  }

  console.log((f ? 'FEHLER' : 'OK') + ' [statistik] ' + (n - f) + '/' + n);
  process.exit(f ? 1 : 0);
})().catch((e) => { console.log('FAIL [statistik] Ausnahme', e); process.exit(1); });
