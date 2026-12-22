// Fahrplan Paket 5, Schritt 3 (22.12.2026): Funde der Fable-Rechtsprüfung (claude/fable-paket5-2026-12-22.md), je Fehlerart mit Gegenprobe.
// [p5-egbonus] Geschwisterbonus auch mit Kindern 6–13 (§ 2a BEEG) · [p5-wfbm] Arbeitsförderungsgeld nur bis 351 € (§ 59 SGB IX) ·
// [p5-krank25] Lohn über der Minijob-Grenze 2025 · [p5-texte] Texte (Sozialamt, Aufrechnung, Eigentum beim Wohngeld, Schwerbehinderung 2027, Stand Datenschutz)
// Aufruf: node test/test-p5-fable.js
'use strict';
const fs = require('fs'), path = require('path');
const R = require('../src/rules.js');
const wurzel = path.join(__dirname, '..'), lies = (f) => fs.readFileSync(path.join(wurzel, f), 'utf8');
let fehler = 0, ok = 0;
const ck = (name, bed, info) => { if (bed) ok++; else { fehler++; console.log('FAIL ' + name + (info !== undefined ? ' – ' + JSON.stringify(info).slice(0, 400) : '')); } };

// ---------- [p5-egbonus] ----------
{
  const basis = { adults: 1, miete: 600, mietstufe: '3', baby: 'da', bundesland: 'BY', vermoegen: 0, gebJahr: 1990, art1: 'eg', brutto: 360, egArt1: 'basis', heute: 2026.9 };
  const frei = (x) => R.evaluate(Object.assign({}, basis, x)).h.egFreiJe[0].sgbLo;
  // 360 € Basiselterngeld = 300 € Mindestbetrag + Geschwisterbonus möglich: kann ohne Einkommen vor der Geburt entstanden sein → kein Freibetrag
  ck('[p5-egbonus] Baby + Kind 6–13 (Alter angegeben): Bonus möglich, kein Freibetrag', frei({ kids: 2, kidsU6: 1, kidsAlter: true }) === 0, frei({ kids: 2, kidsU6: 1, kidsAlter: true }));
  ck('[p5-egbonus] Baby + Kind ohne Altersangabe: Bonus möglich, kein Freibetrag', frei({ kids: 2, kidsU6: 1 }) === 0);
  ck('[p5-egbonus] Baby + zweites Kind unter 6: wie bisher kein Freibetrag', frei({ kids: 2, kidsU6: 2, kidsAlter: true }) === 0);
  ck('[p5-egbonus] Gegenprobe: Baby + Kind ab 14: kein Bonus, Freibetrag 300 €', frei({ kids: 2, kidsU6: 1, kids14: 1, kidsAlter: true }) === 300, frei({ kids: 2, kidsU6: 1, kids14: 1, kidsAlter: true }));
  ck('[p5-egbonus] Gegenprobe: nur das Baby: Freibetrag 300 €', frei({ kids: 1, kidsU6: 1, kidsAlter: true }) === 300);
}
// ---------- [p5-wfbm] ----------
{
  const gsa = (b) => { const g = R.evaluate({ adults: 1, kids: 0, miete: 400, mietstufe: '3', bundesland: 'BY', vermoegen: 0, gebJahr: 1990, art1: 'wfbm', brutto: b, wfbm: true, bhSelbst: true, gdb: 100, heute: 2026.9 }).results.find((x) => x.id === 'gsa'); const t = g.tx.find((x) => x[0] === 'schaetz.eins'); return t && t[1].a.eur; };
  const rs1 = R.R ? R.R.regelbedarf.alleinstehend : 563, bedarf = 963, erw = (e) => Math.round((bedarf - (e - Math.min(e, rs1 / 8 + 0.5 * Math.max(0, e - rs1 / 8)))) / 10) * 10;
  ck('[p5-wfbm] 300 € ausgezahlt: 52 € Arbeitsförderungsgeld zählen nicht', gsa(300) === erw(248), [gsa(300), erw(248)]);
  ck('[p5-wfbm] 400 € ausgezahlt: kein Arbeitsförderungsgeld abgezogen (§ 59 Abs. 1 SGB IX)', gsa(400) === erw(400) && gsa(400) !== erw(348), [gsa(400), erw(400), erw(348)]);
  ck('[p5-wfbm] Regelwerte', R.R ? R.R.wfbm.afoeg === 52 && R.R.wfbm.afoegBis === 351 : /afoeg: 52, afoegBis: 351/.test(lies('src/rules.js')));
  ck('[p5-wfbm] Bescheid-Prüfung nutzt dieselbe Grenze', /lohn < R\.wfbm\.afoegBis/.test(lies('erweiterungen/bescheid-gsa.js')));
}
// ---------- [p5-krank25] ----------
{
  const kg = (lohn, heute) => R.evaluate({ adults: 1, kids: 0, miete: 500, mietstufe: '3', bundesland: 'BY', vermoegen: 0, gebJahr: 1980, art1: 'ohne', brutto: 0, arbeitSit: 'krank', krankWochen: 'laeuft', lohnVorher: lohn, heute }).results.find((x) => x.id === 'krankengeld');
  const a = kg(580, 2026.9);
  ck('[p5-krank25] Lohn 580 € (2025 versichert): möglich mit Hinweis', a.level === 'vielleicht' && a.tx.some((t) => t[0] === 'krank.minijob25'), a);
  ck('[p5-krank25] Gegenprobe Lohn 500 €: auch 2025 Minijob, nein', kg(500, 2026.9).level === 'nein');
  ck('[p5-krank25] Gegenprobe ab Juli 2027: 78 Wochen vorbei, nein', kg(580, 2027.6).level === 'nein');
  ck('[p5-krank25] Gegenprobe Lohn 1.500 €: wie bisher ja', kg(1500, 2026.9).level === 'ja');
}
// ---------- [p5-texte] ----------
const L = ['de', 'en', 'tr', 'ar', 'ru', 'uk', 'pl', 'ro', 'fr', 'fa', 'fa-AF', 'ps', 'so'];
for (const l of L) {
  const z = JSON.parse(lies(`src/lang/zusatz/${l}.json`)), h = JSON.parse(lies(`src/lang/${l}.json`));
  ck(`[p5-texte] ${l}: Sozialamt-Text zum Zeitraum da`, !!z['pb.zeitraumSa'] && z['pb.zeitraumSa'].includes('{von}') && z['pb.zeitraumSa'].includes('{bis}'));
  ck(`[p5-texte] ${l}: Aufrechnung Sozialamt nennt 30 %`, /30\s?%|%30|۳۰|30\s?Prozent/.test(z['pb.aufr.hochSa']) && z['pb.aufr.hochSa'].includes('{wert}'), z['pb.aufr.hochSa']);
  ck(`[p5-texte] ${l}: Eigentum beim Wohngeld: Lastenzuschuss`, /Lastenzuschuss/.test(z['pb.frage.eigentumWg'] || ''));
  ck(`[p5-texte] ${l}: Schwerbehinderung nennt 2027 und Pflegegrad 3 bis 5`, /2027|۲۰۲۷/.test(h['bhWeitere.hint']) && /3/.test(h['bhWeitere.hint']) && /5/.test(h['bhWeitere.hint']), h['bhWeitere.hint']);
  ck(`[p5-texte] ${l}: Krankengeld-Text 2025`, (h['t.krank.minijob25'] || '').includes('{alt}'));
}
ck('[p5-texte] Vorschau: Sozialamt bekommt eigenen Zeitraum-Text', /p === 'ga' \? h\('p', \{ class: 'note pp-zeitraum', 'data-t': 'pb\.zeitraumSa'/.test(lies('erweiterungen/vorschau.js')));
ck('[p5-texte] Vorschau: Eigentum beim Wohngeld mit eigener Frage', /teil === 'wg' \? 'eigentumWg' : 'eigentum'/.test(lies('erweiterungen/vorschau.js')));
for (const f of ['datenschutz.html', 'datenschutz-ios.html', 'datenschutz-pflege.html', 'datenschutz-pflege-ios.html']) for (const o of ['', 'site/', 'docs/'])
  ck(`[p5-texte] ${o}${f}: Stand nach der letzten Änderung`, /Stand: 21\. Dezember 2026/.test(lies(o + f)));

console.log(`${fehler ? 'FAIL' : 'OK'} [p5-fable] ${ok} ok, ${fehler} Fehler`);
process.exit(fehler ? 1 : 0);
