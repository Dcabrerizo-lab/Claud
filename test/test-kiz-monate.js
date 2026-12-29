// Kinderzuschlag: Auswahl „Für welche Monate gilt der Bescheid?“ in der App, Hinweis auf 2027 im Check, Zettel beim Wohngeld. Marke [kiz-monate].
// Fund 28.12.2026 (Prüfung zu kiz-2027, A3 bis A5). Entscheidung 29.12.2026: Die Monate kommen nie aus dem Brief (zweimal galt ein fremder Zeitraum als Bewilligung), nur aus der eigenen Auswahl. Ohne Auswahl „bitte prüfen“.
'use strict';
process.env.TZ = process.env.TZ || 'Europe/Berlin';
const K = require('./kette-hilfe.js'), R = require('../src/rules.js'), L = require('../erweiterungen/brief-lesen.js');
let n = 0, rot = 0; const ck = (t, ok, info) => { n++; if (!ok) { rot++; console.log('FAIL [kiz-monate] ' + t + (info === undefined ? '' : ' -> ' + JSON.stringify(info).slice(0, 900))); } };
const UHR = new Date('2027-01-12T10:00:00').getTime();
const zeit = '<script>(function(){var D=window.Date;class N extends D{constructor(){if(arguments.length)super(...arguments);else super(' + UHR + ');}static now(){return ' + UHR + ';}}window.Date=N;})()</script>';
const brief = (satz) => 'Familienkasse Bayern Süd, 93013 Regensburg\nKG-Nr. 000FK000000\nDatum: 08.01.2027\nKinderzuschlag nach § 6a Bundeskindergeldgesetz (BKGG)\nSehr geehrte Frau Beispiel,\nauf Ihren Antrag bewilligen wir Ihnen Kinderzuschlag für die Kinder Max und Mia Beispiel.\n' + satz;
const C = { adults: 2, ek2Art: 'ohne', kids: 2, kidsAlter: true, mietstufe: '3', gebJahr: 1985, vermoegen: 100, miete: 900, heizkosten: 100, ek1Art: 'lohn', ek1Brutto: 1900, ek1Netto: 1500 };
const start = async (mem) => {
  const s = K.seite(mem || { 'lotse.ack': '1' }, { html: zeit + K.roh('start') }); await K.warte(120);
  const k = (id) => s.$(id).dispatchEvent(new s.w.MouseEvent('click', { bubbles: true, cancelable: true }));
  const lies = (t) => { k('goBriefe'); if (s.$('elPasteBox').hidden) k('elPaste'); s.$('elText').value = brief(t); k('elLesen'); k('elJa'); const u = s.$('kz-erk-unten'); if (u && !u.hidden) k('kz-erk-ok'); };
  const wahl = (v) => { s.$('kz-b-jahre').value = v; K.fire(s, s.$('kz-b-jahre'), 'input'); K.fire(s, s.$('kz-b-jahre'), 'change'); };
  return { s, k, lies, wahl, mon: () => s.$('kz-b-jahre').value, kiz: () => +s.$('kz-b-kiz').value, erg: () => K.sichtbar(s.$('kz-erg')).replace(/\s+/g, ' ').trim() };
};
(async () => {
  const a = await start(); a.s.w.__solo.set(C); a.s.w.__solo.speichern();
  // Ohne angerechnetes Einkommen im Brief bleibt es beim Vergleich mit Rückfrage, kein fertiger Grund
  const GERING = /weicht dein Bescheid von der allgemeinen Rechnung ab.*Im Bescheid: 594,00 € · Allgemeine Rechnung: 608,00 €/;
  const OFFEN = /noch nicht sicher prüfen/, FRAGE = /Für welche Monate gilt der Bescheid\?/, URTEIL = /zu wenig|zu viel|weicht .*ab|weichen .*ab|Keine Abweichung/i;
  // Fremde Zeiträume: die zehn Wortlaute aus der Prüfung vom 29.12.2026 und ihre Verwandten, dazu erfundene Verbindungswörter; auch ganz eindeutige Bewilligungen werden nicht gelesen
  const Z = 'vom 01.07.2026 bis 31.12.2026', M = 'Juli 2026 bis Dezember 2026', B = 'Der Kinderzuschlag beträgt monatlich #. ';
  const SAETZE = [B + 'Wir haben ihn auf Basis der Zeit ' + Z + ' berechnet.', 'Wir bewilligen Ihnen Kinderzuschlag in Höhe von # auf Basis der Zeit ' + Z + '.', 'Sie erhalten Kinderzuschlag von monatlich # unter Zugrundelegung der Monate ' + M + '.', 'Der Kinderzuschlag beträgt monatlich #, maßgebend sind die Monate ' + M + '.', B + 'Maßgebend ist die Zeit ' + Z + '.',
    'Der Kinderzuschlag beträgt monatlich # (Referenzmonate ' + M + ').', B + 'Referenzmonate: ' + M, B + 'Der ' + Z + ' gewährte Kinderzuschlag wird angepasst.', 'Anstelle des gewährten Kinderzuschlags ' + Z + ' zahlen wir monatlich #.', 'Wir bewilligen Kinderzuschlag von # ausgehend von den Verhältnissen ' + Z + '.',
    'Bemessungszeitraum: 01.07.2026 bis 31.12.2026\nDer laufende Kinderzuschlag beträgt ab Januar 2027 monatlich #.', 'Bewilligungszeitraum: 01.01.2027 bis 30.06.2027\n' + B, 'Wir bewilligen Ihnen Kinderzuschlag für die Zeit vom 01.12.2026 bis 31.05.2027 in Höhe von monatlich #.', B]
    .concat(['brumselnd', 'im Lichte', 'qua Ansatz', 'fußend auf', 'angelehnt an', 'nebst', 'gespiegelt an', 'per Rückgriff auf', 'eingedenk'].map((w, i) => (i % 2 ? 'Sie erhalten Kinderzuschlag von monatlich # ' + w + ' ' + Z + '.' : 'Wir bewilligen Kinderzuschlag ' + w + ' ' + (i % 4 ? M : Z) + ' in Höhe von #.')));
  for (const satz of SAETZE) for (const b of [594, 608]) {
    a.wahl('2026'); a.lies(satz.replace('#', b + ',00 Euro')); const gelesen = a.kiz(); if (!gelesen) K.tippe(a.s, 'kz-b-kiz', String(b)); /* nicht gelesen: die Person trägt ihn ein */ const e = a.erg(), wo = b + ' €, „' + satz.slice(0, 90) + '“: ', r = L.lies(brief(satz.replace('#', b + ',00 Euro')), 'fk');
    ck(wo + 'nichts vorbelegt, alte Auswahl weg, kein Zeitraum gelesen', a.mon() === '' && !r.zeitraum && !('kizMonate' in r), [a.mon(), r.zeitraum]); ck(wo + 'Betrag richtig oder leer', gelesen === b || gelesen === 0, gelesen);
    ck(wo + 'ohne Auswahl „bitte prüfen“ mit Frage, kein Urteil', OFFEN.test(e) && FRAGE.test(e) && !URTEIL.test(e), e.slice(0, 700));
    for (const [w, ab] of [['2026', b === 608], ['beide', false], ['2027', b === 594]]) { a.wahl(w); const x = a.erg(); ck(wo + 'Auswahl ' + w + (ab ? ': weicht ab' : ': kein Alarm'), /weicht dein Bescheid/.test(x) === ab && !OFFEN.test(x), x.slice(0, 500)); }
  }
  a.lies(B.replace('#', '594,00 Euro')); a.wahl('2027'); ck('594 € bei „nur ab Januar 2027“: beide Beträge genannt', GERING.test(a.erg()), a.erg()); await K.warte(60); const mem = Object.assign({}, a.s.mem); a.s.w.close();
  const b = await start(mem); b.k('goBriefe'); ck('nach dem Neustart steht die Auswahl noch da wie die übrigen Angaben', b.mon() === '2027' && b.kiz() === 594, [b.mon(), b.kiz(), Object.keys(mem)]);
  // Bis 29.12.2026 stand unter kz-b-monate ein Wert, der aus dem Brief kommen konnte: zählt nicht als eigene Auswahl
  { ck('gespeichert unter dem neuen Namen', /kz-b-jahre/.test(mem['lotse.pruefung'] || '')); const alt = Object.assign({}, mem, { 'lotse.pruefung': (mem['lotse.pruefung'] || '').replace(/kz-b-jahre/g, 'kz-b-monate') }), c = await start(alt); c.k('goBriefe'); ck('alter gespeicherter Wert aus dem Brief gilt nicht', c.mon() === '' && c.kiz() === 594 && !URTEIL.test(c.erg()), [c.mon(), c.kiz(), c.erg().slice(0, 300)]); c.s.w.close(); }
  // Jobcenter und Wohngeld: Zeitraum weiter nur für den Hinweis „Bewilligt nur für die Zeit …“
  for (const [art, k] of [['jc', 'Jobcenter Musterstadt\nBewilligungsbescheid über Leistungen zur Sicherung des Lebensunterhalts nach dem SGB II\n'], ['wg', 'Stadt Musterstadt, Wohngeldbehörde\nWohngeldbescheid\n']]) {
    const x = (t) => (L.lies(k + t, art).zeitraum || {}).monate; ck(art + ': Bewilligungszeitraum gelesen, fremder nicht', x('Bewilligungszeitraum: 01.11.2026 bis 30.04.2027') === 6 && !x('Bemessungszeitraum: 01.07.2026 bis 31.12.2026') && !x('Sie erhalten eine Nachzahlung für die Zeit vom 01.12.2026 bis 31.12.2026.')); }
  const sel = b.s.$('kz-b-jahre'); ck('Auswahl hat eine Beschriftung und vier Möglichkeiten', !!b.s.w.document.querySelector('label[for="kz-b-jahre"]') && sel.options.length === 4); b.s.w.close();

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
