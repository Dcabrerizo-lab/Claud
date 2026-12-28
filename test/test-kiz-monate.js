// Kinderzuschlag: Auswahl „Für welche Monate gilt der Bescheid?“ in der App, Hinweis auf 2027 im Check, Zettel beim Wohngeld. Marke [kiz-monate].
// Fund 28.12.2026 (Prüfung zu kiz-2027, A3 bis A5). Der Vorschlag aus dem Brief ist sichtbar und änderbar; ohne sichere Monate steht nichts da und SoLo sagt nichts zu.
'use strict';
process.env.TZ = process.env.TZ || 'Europe/Berlin';
const K = require('./kette-hilfe.js'), R = require('../src/rules.js');
let n = 0, rot = 0; const ck = (t, ok, info) => { n++; if (!ok) { rot++; console.log('FAIL [kiz-monate] ' + t + (info === undefined ? '' : ' -> ' + JSON.stringify(info).slice(0, 900))); } };
const UHR = new Date('2027-01-12T10:00:00').getTime();
const zeit = '<script>(function(){var D=window.Date;class N extends D{constructor(){if(arguments.length)super(...arguments);else super(' + UHR + ');}static now(){return ' + UHR + ';}}window.Date=N;})()</script>';
const brief = (satz) => 'Familienkasse Bayern Süd, 93013 Regensburg\nKG-Nr. 000FK000000\nDatum: 08.01.2027\nKinderzuschlag nach § 6a Bundeskindergeldgesetz (BKGG)\nSehr geehrte Frau Beispiel,\nauf Ihren Antrag bewilligen wir Ihnen Kinderzuschlag für die Kinder Max und Mia Beispiel.\n' + satz;
const C = { adults: 2, ek2Art: 'ohne', kids: 2, kidsAlter: true, mietstufe: '3', gebJahr: 1985, vermoegen: 100, miete: 900, heizkosten: 100, ek1Art: 'lohn', ek1Brutto: 1900, ek1Netto: 1500 };
const start = async (mem) => {
  const s = K.seite(mem || { 'lotse.ack': '1' }, { html: zeit + K.roh('start') }); await K.warte(120);
  const k = (id) => s.$(id).dispatchEvent(new s.w.MouseEvent('click', { bubbles: true, cancelable: true }));
  const lies = (t) => { k('goBriefe'); if (s.$('elPasteBox').hidden) k('elPaste'); s.$('elText').value = brief(t); k('elLesen'); k('elJa'); const u = s.$('kz-erk-unten'); if (u && !u.hidden) k('kz-erk-ok'); };
  const wahl = (v) => { s.$('kz-b-monate').value = v; K.fire(s, s.$('kz-b-monate'), 'input'); K.fire(s, s.$('kz-b-monate'), 'change'); };
  return { s, k, lies, wahl, mon: () => s.$('kz-b-monate').value, kiz: () => +s.$('kz-b-kiz').value, erg: () => K.sichtbar(s.$('kz-erg')).replace(/\s+/g, ' ').trim() };
};
(async () => {
  const a = await start(); a.s.w.__solo.set(C); a.s.w.__solo.speichern();
  // Ohne angerechnetes Einkommen im Brief bleibt es beim Vergleich mit Rückfrage, kein fertiger Grund
  const GERING = /weicht dein Bescheid von der allgemeinen Rechnung ab.*Im Bescheid: 594,00 € · Allgemeine Rechnung: 608,00 €/;
  const LAUF = 'Der laufende Kinderzuschlag beträgt ab Januar 2027 monatlich #.', OHNE = 'Der Kinderzuschlag beträgt monatlich #.', b594 = '594,00 Euro', b608 = '608,00 Euro';
  a.lies(LAUF.replace('#', b594)); const e1 = a.erg();
  ck('„ab Januar 2027“ → Auswahl vorbelegt, 594 € ist zu wenig', a.mon() === '2027' && a.kiz() === 594 && GERING.test(e1), [a.mon(), a.kiz(), e1]);
  await K.warte(60); const mem = Object.assign({}, a.s.mem);
  a.lies(OHNE.replace('#', b594)); const e2 = a.erg();
  ck('neuer Brief ohne Monate → alte Auswahl ist weg, „Nicht bekannt“', a.mon() === '' && a.kiz() === 594, [a.mon(), a.kiz()]);
  ck('ohne Monate: keine Aussage „zu wenig“, „zu viel“, „weicht ab“, „stimmt“', !/zu wenig|zu viel|weicht .*ab|weichen .*ab|Keine Abweichung/i.test(e2) && /noch nicht sicher prüfen/.test(e2), e2);
  a.lies(LAUF.replace('#', b608)); const e3 = a.erg();
  ck('608 € ab Januar 2027 → kein „zu viel“, kein „zu wenig“, nicht offen', a.mon() === '2027' && a.kiz() === 608 && !/zu viel|zu wenig|noch nicht sicher prüfen/.test(e3), e3);
  a.wahl('2026'); const e4 = a.erg(); ck('von Hand geändert (bis Dezember 2026) → Ergebnis rechnet neu', e4 !== e3 && a.mon() === '2026', e4);
  a.lies(OHNE.replace('#', b594)); a.wahl('2027'); ck('von Hand „nur ab Januar 2027“ → 594 € zu wenig', GERING.test(a.erg()), a.erg());
  a.wahl('beide'); ck('von Hand „beide Jahre“ → 594 € nicht zu wenig', !GERING.test(a.erg()) && !/weicht dein Bescheid/.test(a.erg()), a.erg()); a.s.w.close();
  const b = await start(mem); b.k('goBriefe'); ck('nach dem Neustart steht die Auswahl noch da wie die übrigen Angaben', b.mon() === '2027' && b.kiz() === 594, [b.mon(), b.kiz(), Object.keys(mem)]);
  const sel = b.s.$('kz-b-monate'); ck('Auswahl hat eine Beschriftung und vier Möglichkeiten', !!b.s.w.document.querySelector('label[for="kz-b-monate"]') && sel.options.length === 4); b.s.w.close();

  // ---------- A4: Check im Dezember 2026 nennt den Betrag ab Januar 2027 ----------
  const kiz = (o, heute) => R.evaluate(Object.assign({ adults: 2, kids: 2, kidsU6: 1, kids14: 0, art1: 'lohn', art2: 'ohne', brutto: 1900, netto: 1500, miete: 900, mietstufe: '3', vermoegen: 0, gebJahr: 1988, bezug: { kindergeld: true }, heute }, o)).results.find((r) => r.id === 'kiz');
  const satz = (r) => r.tx.filter((t) => t[0] === 'kiz.bald27').map((t) => t[1].max);
  const dez = kiz({}, 2026 + 11 / 12), ende = kiz({}, 2026.99), nov = kiz({}, 2026.9), jan = kiz({}, 2027), nein = kiz({ brutto: 9000, netto: 6000 }, 2026.95);
  ck('Dezember 2026 mit Anspruch → genau ein Satz mit 304 €', dez.level !== 'nein' && satz(dez).length === 1 && satz(dez)[0].eur === 304 && satz(ende).length === 1, [dez.level, satz(dez), satz(ende)]);
  ck('November 2026, Januar 2027 und ohne Anspruch → kein Satz', !satz(nov).length && !satz(jan).length && nein.level === 'nein' && !satz(nein).length, [satz(nov), satz(jan), nein.level, satz(nein)]);

  // ---------- A5: Der Zettel zum Unterhalt steht in der Schlussliste „von Hand ergänzen“, in jeder Sprache ----------
  const quelle = require('fs').readFileSync(require('path').join(__dirname, '../src/fragen/wohngeld.js'), 'utf8'), de = (quelle.match(/'zu:unterhaltOffen': '([^']+)'/) || [])[1];
  ck('Wohngeld: Liste „von Hand ergänzen“ nennt den Zettel mit dem Grund', /Zettel mit dem Grund/.test(de || ''), de);
  for (const l of ['en', 'tr', 'ar', 'uk', 'ru', 'fa', 'fa-AF', 'ps', 'fr', 'pl', 'ro', 'so']) ck('Übersetzung dazu: ' + l, JSON.stringify(require('../src/lang/antragsweg/' + l + '.json')).includes(JSON.stringify(de).slice(1, -1)), l);
  console.log(rot ? rot + ' von ' + n + ' FEHLGESCHLAGEN (kiz-monate)' : 'Kinderzuschlag, Monate des Bescheids: alle ' + n + ' Prüfungen bestanden'); process.exit(rot ? 1 : 0);
})().catch((e) => { console.log('FAIL [kiz-monate] Abbruch: ' + (e && e.stack)); process.exit(1); });
