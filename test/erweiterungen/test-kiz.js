// Tests: Bescheid-Check Kinderzuschlag (Erweiterung, nicht Teil von npm test der App 1.2.0)
'use strict';
const { lcg } = require('../zufall.js'); // exakter 32-Bit-Zufall (01.12.2026), vorher Gleitkomma mit Periode 10.466
const Rules = require('../../src/rules.js');
const K = require('../../erweiterungen/bescheid-kiz.js');
let n = 0, f = 0;
const ok = (name, c, info) => { n++; if (!c) { f++; console.log('FEHLER', name, info !== undefined ? JSON.stringify(info) : ''); } };
const R = Rules.RULES;

// 1. Von Hand: Paar, Kinder 5 und 9, Wohnkosten 900 €, ein Lohn 2.500 € brutto / 1.900 € netto
//    Bedarf Eltern: 2 × 506 + 900 × 0,71 = 1.012 + 639 = 1.651; Freibetrag 100+84+144+50 = 378 → Einkommen 1.522 < Bedarf → 2 × 297 = 594
const a = { eltern: [{ brutto: 2500, netto: 1900 }, {}], kinder: [{ alter: 5 }, { alter: 9 }], wohnkosten: 900 };
const ra = K.rechne(a, Rules);
ok('Bedarf Eltern 1.651', ra.bedarf === 1651, ra);
ok('Einkommen Eltern 1.522', ra.einkEltern === 1522, ra.einkEltern);
ok('Kinderzuschlag voll 594', ra.kiz === 594, ra.kiz);
// 2. Einkommen über dem Bedarf: netto 2.300 / brutto 3.100 → 1.922, 271 über Bedarf → 594 − 121,95 = 472,05
const rb = K.rechne({ eltern: [{ brutto: 3100, netto: 2300 }, {}], kinder: [{ alter: 5 }, { alter: 9 }], wohnkosten: 900 }, Rules);
ok('Über Bedarf: 45 % angerechnet → 472,05', rb.ueber === 271 && rb.kiz === 472.05, rb);
// 3. Unterhalt beim Kind: 200 € → 297 − 90 = 207 für dieses Kind
const rc = K.rechne({ eltern: [{ brutto: 1800, netto: 1400 }], kinder: [{ alter: 8, unterhalt: 200 }], wohnkosten: 700 }, Rules);
ok('Unterhalt mindert um 45 %', rc.jeKind[0] === 207, rc.jeKind);
ok('Alleinerziehend: Mehrbedarf 12 % bei Kind 8', rc.mehrAE === 67.56, rc.mehrAE);
ok('Alleinerziehend: Wohnanteil 77 % bei einem Kind', rc.wohnanteil === 0.77);
ok('Eigenes Einkommen des Kindes bis Minijob-Grenze frei', K.rechne({ eltern: [{ brutto: 1800, netto: 1400 }], kinder: [{ alter: 16, eigenes: R.minijob }], wohnkosten: 700 }, Rules).jeKind[0] === 297);
// Minijob-Grenze nach dem Bemessungszeitraum (§ 6a Abs. 8 Satz 1 BKGG: sechs Monate vor dem Bewilligungszeitraum), nicht nach dem Prüftag:
// Bescheid bis Januar 2027 -> 603 €; Februar bis Dezember 2027 -> Spanne 603 bis 633 € (gerechnet mit 603 €); ab 2028 -> 633 €
// (§ 8 Abs. 1a SGB IV; Fünfte Mindestlohnanpassungsverordnung, BGBl. 2025 I Nr. 268)
// [r9-kizseite1] Nur der Betrag von Seite 1, kein angerechnetes Einkommen: zu wenig ist eine Frage (Durchschnitt der sechs Monate), mit Einkommen sicher
{
  const f = { eltern: [{ brutto: 2500, netto: 1900 }], kinder: [{ alter: 8 }, { alter: 5 }], wohnkosten: 1000, datum: '2026-09-08' }, r = K.rechne(f, Rules), w = (b) => { const x = K.pruefe(Object.assign({ bescheid: b }, f), Rules); return [x.posten.find((p) => p.key === 'kiz'), x.zuWenigImMonat, x.gruende.length]; };
  const s1 = w({ kiz: r.kiz - 100 }), ganz = w({ kiz: r.kiz - 100, einkommen: r.einkEltern }), gut = w({ kiz: r.kiz });
  ok('[r9-kizseite1] ohne Einkommen aus dem Bescheid: bitte prüfen, kein Grund', s1[0].wirkung === 'pruefen' && s1[0].frageRs === 'kizeink' && s1[1] === 0 && s1[2] === 0, s1);
  ok('[r9-kizseite1] Gegenprobe: mit Einkommen zu wenig mit Grund; richtiger Betrag passt', ganz[0].wirkung === 'zuWenig' && ganz[2] === 1 && gut[0].wirkung === 'passt', [ganz, gut]);
}
const mjF = (zeit, eigenes, kizB) => Object.assign({ eltern: [{ brutto: 1800, netto: 1400 }], kinder: [{ alter: 16, eigenes }], wohnkosten: 700, bescheid: kizB == null ? {} : { kiz: kizB } }, zeit);
const mjK = (zeit, eigenes) => K.rechne(mjF(zeit, eigenes), Rules);
const mjW = (zeit, eigenes, kizB) => K.pruefe(Object.assign(mjF(zeit, eigenes, kizB), { bescheid: { kiz: kizB, einkommen: mjK(zeit, eigenes).einkEltern } }), Rules).posten.find((p) => p.key === 'kiz').wirkung;
ok('Kind mit 633 € Lohn, Bescheid 2026 oder Januar 2027: 603 € frei, 30 € angerechnet (283,50 €), keine Spanne beim Lohn; Obergrenze nur wegen 304 € ab Januar (290,50 €)',
  [{ heute: 2026.9 }, { heute: 2027.05 }, { datum: '2026-11-20' }, { datum: '2027-01-28' }, { datum: '2026-12-15', heute: 2027.5 }].every((zt) => { const r = mjK(zt, 633); return r.jeKind[0] === 283.5 && r.kizBisLohn === r.kiz && r.kizBis === 290.5 && r.minijobBis === 603; }));
ok('Bescheid Februar bis Juni 2027: gerechnet mit 297 € und 603 € (283,50 €), Obergrenze mit 304 € und 633 € (304 €); ab Juli 2027 sicher 304 €',
  [{ heute: 2027.45, k: 283.5 }, { datum: '2027-02-01', k: 283.5 }, { datum: '2027-06-30', k: 283.5 }, { datum: '2027-07-01', k: 290.5 }, { datum: '2027-12-31', k: 290.5 }].every((zt) => { const r = mjK(zt, 633); return r.jeKind[0] === zt.k && r.kiz === zt.k && r.kizBis === 304 && r.minijob === 603 && r.minijobBis === 633; }));
ok('Bescheid ab 2028: 633 € frei (304 €), 634 € -> 303,55 €', mjK({ datum: '2028-01-02' }, 633).jeKind[0] === 304 && mjK({ heute: 2028.2 }, 634).jeKind[0] === 303.55 && mjK({ datum: '2028-01-02' }, 633).kizBis === 304);
ok('Übergang 2027: Bescheid zwischen beiden Ergebnissen ist kein Fehler; darunter „zu wenig“, darüber „zu viel“; Juni 2026 bleibt 297 € „zu viel“',
  mjW({ datum: '2027-03-10' }, 633, 297) === 'passt' && mjW({ datum: '2027-03-10' }, 633, 290) === 'passt' && mjW({ datum: '2027-03-10' }, 633, 283.5) === 'passt' &&
  mjW({ datum: '2027-03-10' }, 633, 270) === 'zuWenig' && mjW({ datum: '2027-03-10' }, 633, 306) === 'zuViel' && mjW({ datum: '2026-06-20' }, 633, 297) === 'zuViel');
// Höchstbetrag 297 € bis Dezember 2026, 304 € ab Januar 2027 (§ 6a Abs. 2 BKGG, BT-Drs. 21/9545; Familienportal, 28.12.2026). Antrag im Dezember: Dezember 297 €, ab Januar 304 € (§ 6a Abs. 7 BKGG)
ok('[kiz-2027] Bescheid Dezember 2026 über den Jahreswechsel: 297 € und 304 € passen, 290 € zu wenig, 306 € zu viel; Juni 2026 sind 304 € zu viel; August 2027 sind 297 € zu wenig',
  mjW({ datum: '2026-12-15' }, 0, 297) === 'passt' && mjW({ datum: '2026-12-15' }, 0, 304) === 'passt' && mjW({ datum: '2026-12-15' }, 0, 290) === 'zuWenig' && mjW({ datum: '2026-12-15' }, 0, 306) === 'zuViel' && mjW({ datum: '2026-06-15' }, 0, 304) === 'zuViel' && mjW({ datum: '2027-08-02' }, 0, 297) === 'zuWenig' && mjW({ datum: '2027-08-02' }, 0, 304) === 'passt');
const HOECHST = /bis Dezember 2026 297,00 €, ab Januar 2027 304,00 €/, hin = (d) => K.pruefe(mjF({ datum: d }, 0, 297), Rules).hinweise.some((x) => HOECHST.test(x)); ok('[kiz-2027] Hinweis auf den neuen Höchstbetrag nur, wenn der Zeitraum beide Jahre treffen kann', hin('2026-12-15') && hin('2027-02-01') && !hin('2026-06-15') && !hin('2027-08-02'));
{ const E = Rules.RULES.estr2027, k = [2026.99, 2027, 2027.5].map(Rules.kizMax); Object.assign(E, { verkuendet: true, fundstelle: 'BGBl. 2027 I Nr. 1' }); const mit = Rules.kizMax(2027.5), alt = Rules.kizMax(2026.99); E.verkuendet = false; delete E.fundstelle;
  ok('[kiz-2027] Höchstbetrag 297, 304, 304 €; steigt das Kindergeld auf 267 €, bleiben mindestens 297 € (Vorjahr), nichts doppelt', k.join() === '297,304,304' && mit === 297 && alt === 297 && Rules.kizMax(2027.5) === 304, [k, mit, alt]); }
ok('Übergang 2027: Hinweis auf 603 € und 633 € nur mit Lohn eines Kindes über 603 €',
  K.pruefe(mjF({ datum: '2027-03-10' }, 633, 290), Rules).hinweise.some((x) => /603,00 €/.test(x) && /633,00 €/.test(x)) && !K.pruefe(mjF({ datum: '2027-03-10' }, 500, 297), Rules).hinweise.some((x) => /633,00 €/.test(x)) && !K.pruefe(mjF({ datum: '2026-11-20' }, 633, 283.5), Rules).hinweise.some((x) => /633,00 €/.test(x)));
ok('Mindesteinkommen Paar 900 €', K.rechne({ eltern: [{ brutto: 800, netto: 700 }, {}], kinder: [{ alter: 3 }], wohnkosten: 600 }, Rules).mindestOk === false);
ok('Mindesteinkommen Alleinerziehend 600 €', K.rechne({ eltern: [{ brutto: 650, netto: 600 }], kinder: [{ alter: 3 }], wohnkosten: 600 }, Rules).mindestOk === true);
// § 6a Abs. 6 BKGG: anderes Einkommen über dem Bedarf voll angerechnet (hier: Arbeitslosengeld I 1.900 €, Bedarf 1.651 €)
const alg = K.rechne({ eltern: [{ sonstiges: 1900 }, {}], kinder: [{ alter: 5 }, { alter: 9 }], wohnkosten: 900 }, Rules);
ok('ALG I: 1.870 € (nach 30 € Pauschale) − 1.651 € = 219 € voll → 375 €', alg.anderes === 1870 && alg.minderung === 219 && alg.kiz === 375, alg);
// Gemischt: Lohn 2.400/1.800 € (anrechenbar 1.800 − 378 = 1.422 €) und ALG I 1.000 € (970 €, unter dem Bedarf): 2.392 − 1.651 = 741 € zu 45 % = 333,45 €
const misch = K.rechne({ eltern: [{ brutto: 2400, netto: 1800 }, { sonstiges: 1000 }], kinder: [{ alter: 5 }, { alter: 9 }], wohnkosten: 900 }, Rules);
ok('Gemischt, anderes Einkommen unter dem Bedarf: Überschreitung zu 45 % = 333,45 €', misch.arbeit === 1422 && misch.anderes === 970 && misch.minderung === 333.45 && misch.kiz === 260.55, misch);
ok('Nie negativ', K.rechne({ eltern: [{ brutto: 9000, netto: 6000 }, {}], kinder: [{ alter: 3 }], wohnkosten: 600 }, Rules).kiz === 0);

// 4. Bescheid prüfen
const richtig = K.pruefe(Object.assign({ bescheid: { bedarf: 1651, einkommen: 1522, kiz: 594 } }, a), Rules);
ok('Richtiger Bescheid passt', richtig.posten.every((p) => p.wirkung === 'passt') && !richtig.gruende.length, richtig.posten);
const ohneFrei = K.pruefe(Object.assign({ bescheid: { bedarf: 1651, einkommen: 1900, kiz: 594 - 0.45 * (1900 - 1651) } }, a), Rules);
ok('Freibetrag vergessen → Einkommen zu hoch, Grund genannt', ohneFrei.posten.find((p) => p.key === 'einkommen').wirkung === 'zuWenig' && /Freibetrag/.test(ohneFrei.gruende[0].grund));
ok('… Kinderzuschlag zu niedrig um 112,05', ohneFrei.zuWenigImMonat === 112.05, ohneFrei.zuWenigImMonat);
const wenigWohn = K.pruefe(Object.assign({ bescheid: { bedarf: 1012 + 900 * 0.5, kiz: 500 } }, a), Rules);
ok('Wohnanteil zu klein → Bedarf zu niedrig', wenigWohn.posten.find((p) => p.key === 'bedarf').wirkung === 'zuWenig' && /Wohnkostenanteil/.test(wenigWohn.gruende[0].grund));
ok('Grenzen nennen den 6-Monats-Zeitraum', /sechs Monate/.test(richtig.grenzen));

// 5. Gleicher Betrag wie die App: zufällige Familien mit einem Lohn; die App zeigt den Betrag auf 10 € gerundet (mindestens 10 €)
let rnd = 4242; const zuf = () => (rnd = lcg(rnd)) / 2147483648;
let verglichen = 0;
for (let i = 0; i < 2000; i++) {
  const adults = zuf() < 0.5 ? 1 : 2, nk = 1 + Math.floor(zuf() * 4);
  // 14- bis 17-Jährige als 16 Jahre: Die App kennt nur die Gruppe „14 bis 17“ und rechnet vorsichtig, als wären sie mindestens 16 (Mehrbedarf)
  const alter = Array.from({ length: nk }, () => [3, 9, 16][Math.floor(zuf() * 3)]);
  const brutto = Math.round((700 + zuf() * 3800) / 10) * 10, netto = Math.round(brutto * (brutto < 1300 ? 0.8 : 0.7));
  const uh = zuf() < 0.3 ? Math.round(zuf() * 300) : 0, miete = Math.round((400 + zuf() * 1200) / 10) * 10;
  const inp = { adults, kids: nk, kidsU6: alter.filter((x) => x < 6).length, kids14: alter.filter((x) => x >= 14).length, art1: 'lohn', art2: adults === 2 ? 'ohne' : undefined, brutto, brutto2: 0, netto,
    // Unterhalt 0 als leer: „0“ heißt seit 02.12.2026 bei Alleinerziehenden „Unterhalt fehlt“ (Verkaufsreife R2), der Bescheid-Check rechnet ohne Unterhaltsvorschuss
    unterhalt: uh > 0 ? uh * nk : '', miete, mietstufe: '3', vermoegen: 0, gebJahr: 1988, bezug: { kindergeld: true }, heute: '2026-11-17' };
  const app = Rules.evaluate(inp).results.find((x) => x.id === 'kiz');
  const sch = app && app.tx.find((t) => t[0] === 'schaetz.eins');
  if (!sch || app.tx.some((t) => t[0] === 'kiz.ae7')) continue;
  const r = K.rechne({ eltern: adults === 2 ? [{ brutto, netto }, {}] : [{ brutto, netto }], kinder: alter.map((x) => ({ alter: x, unterhalt: uh })), wohnkosten: miete }, Rules);
  const r10 = Math.max(10, Math.round(r.kiz / 10) * 10);
  verglichen++;
  if (r10 !== sch[1].a.eur) ok(`Fall ${i}: gleicher Betrag wie die App`, false, { inp, app: sch[1].a.eur, check: r.kiz });
}
ok('Mit der App verglichen (mindestens 300 Fälle mit Betrag)', verglichen >= 300, verglichen);

console.log(f ? `\n${f} von ${n} Prüfungen fehlgeschlagen` : `Bescheid-Check Kinderzuschlag: alle ${n} Prüfungen bestanden (${verglichen} Familien mit der App verglichen)`);
process.exit(f ? 1 : 0);
