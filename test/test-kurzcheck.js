// Kurzer Leistungs-Check (Benchmark 1.12.2026, Paket kurzcheck): Fragen bis zum Ergebnis, gleiche Ergebnisse, vorsichtiges erstes Ergebnis.
//  1. Fünf typische Haushalte (tools/fragen-zaehlen.js): höchstens 17 Fragen bis zum ersten Ergebnis, im Schnitt höchstens 14,
//     keine Zusatzbildschirme (keine Wegwahl, keine Übersicht vor dem Ergebnis), geschätzte Dauer passt zur Startseite („Etwa 3 Minuten“).
//  2. Kurzer Kern + „Genauer rechnen“ ergibt genau dieselben Karten (Stufe, Überschrift, Texte, Beträge) wie der alte lange Weg
//     (Endzustände in test/daten/kurzcheck-alt.json, aufgenommen mit main 66e43029).
//  3. Das erste Ergebnis (ohne die Fragen von „Genauer rechnen“) stuft keine Karte besser ein als das vollständige.
//  4. Regeln: Für die Fragen von „Genauer rechnen“ ist die leere Antwort die vorsichtige Seite (Zufallshaushalte): keine Karte wird
//     mit der Angabe schlechter eingestuft, kein Betrag kleiner.
// Aufruf: node test/test-kurzcheck.js (braucht dist, also vorher npm run build:web)
'use strict';
const fs = require('fs');
const path = require('path');
const fz = require('../tools/fragen-zaehlen.js');
const Rules = require('../src/rules.js');
const I18N = require('../dist/i18n.js');
const html = fs.readFileSync(path.join(__dirname, '..', 'dist', 'sozialleistungslotse.html'), 'utf8');
const ALT = require('./daten/kurzcheck-alt.json');

let fails = 0;
const check = (n, c, x) => { if (!c) { fails++; console.log('FAIL', n, x === undefined ? '' : JSON.stringify(x)); } else console.log('ok  ', n); };
const HEUTE = 2026.9;
const O = { ja: 0, vielleicht: 1, nein: 2, na: 3 };
const ev = (s) => Rules.evaluate(Object.assign({}, s, { heute: HEUTE }));
const sig = (s) => JSON.stringify(ev(s).results.map((r) => [r.id, r.level, r.hl, r.tx]));

(async () => {
  // ---------- 1. bis 3.: fünf Haushalte ----------
  const zeilen = [];
  for (const h of fz.HAUSHALTE) {
    const r = await fz.laufen(html, I18N, h, { genau: true });
    zeilen.push(r);
    const alt = ALT.faelle[h.name];
    check(h.name + ': ' + r.fragen + ' Fragen bis zum Ergebnis (vorher ' + alt.fragen + ' + ' + alt.zusatzbildschirme + ' Bildschirme), keine Zusatzbildschirme', r.fragen <= 17 && r.extra === 0 && r.fragen < alt.fragen / 2 + 1, { fragen: r.fragen, extra: r.extra, ids: r.ids.join(' ') });
    check(h.name + ': keine Skriptfehler', !r.errors.length, r.errors);
    check(h.name + ': mit „Genauer rechnen“ dasselbe Ergebnis wie der alte lange Weg', sig(r.stateGenau) === sig(alt.state));
    const a = ev(r.state).results, b = ev(r.stateGenau).results;
    check(h.name + ': erstes Ergebnis stuft keine Karte besser ein als das vollständige', a.every((x) => O[x.level] >= O[b.find((y) => y.id === x.id).level]),
      a.filter((x) => O[x.level] < O[b.find((y) => y.id === x.id).level]).map((x) => x.id));
  }
  const schnitt = zeilen.reduce((s, r) => s + r.fragen, 0) / zeilen.length;
  check('Im Schnitt höchstens 14 Fragen bis zum Ergebnis (' + schnitt.toFixed(1) + ')', schnitt <= 14);
  // Startseite: „Etwa 3 Minuten“ (geschätzt aus denselben Sekunden je Fragetyp wie die Restzeit; längster Fall unter 3:30)
  const maxSek = Math.max.apply(null, zeilen.map((r) => r.sek));
  check('Startseite „Etwa 3 Minuten“ passt zur Schätzung (längster Fall ' + Math.round(maxSek) + ' s)', /3 Minuten/.test(I18N.de['home.hero.meta']) && /3 Minuten/.test(I18N.de['home.leistungen.t']) && maxSek <= 210 && maxSek > 90);
  check('Zeitangabe in allen Sprachen gleich (3)', Object.keys(I18N).filter((l) => I18N[l]['home.hero.meta']).every((l) => /[3٣۳]/.test(I18N[l]['home.hero.meta']) && !/[5٥۵]/.test(I18N[l]['home.hero.meta'])));

  // ---------- 4. Regeln: leere Antwort bei „Genauer rechnen“ = vorsichtige Seite ----------
  let seed = 4711;
  const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const F = { heizkosten: [30, 80, 150, 300], grundrente33: [true], wfbmEssen: [true], egArt1: ['basis', 'plus'], egArt2: ['basis', 'plus'], uzTitel: [true], autoBraucht: [true] };
  const hi = (r) => { const t = r.tx.find((x) => /^schaetz\.(eins|spanne|bis|mind)$/.test(x[0])); if (!t) return null; return t[0] === 'schaetz.spanne' || t[0] === 'schaetz.bis' ? t[1].b.eur : t[1].a.eur; };
  const lo = (r) => { const t = r.tx.find((x) => /^schaetz\.(eins|spanne|mind)$/.test(x[0])); return t ? t[1].a.eur : null; };
  const schlechter = {}, kleiner = {};
  for (let i = 0; i < 1500; i++) {
    const adults = pick([1, 2]), kids = pick([0, 1, 2, 3]);
    const s = { adults, kids, kidsU6: Math.floor(rnd() * (kids + 1)), kids14: 0, young: pick([0, 0, 1]), gebJahr: pick(['', 1950, 1958, 1965, 1985, 2004]),
      miete: pick(['', 400, 700, 1100]), mietstufe: pick(['', '2', '4', '6']), ek1Art: pick(['lohn', 'rente', 'alg', 'ohne', 'eg', 'wfbm', 'unt']), ek1Brutto: pick(['', 800, 1500, 2500]), ek1Netto: pick(['', 600, 1200, 1900]),
      ek2Art: adults === 2 ? pick(['lohn', 'rente', 'ohne', 'eg']) : '', ek2Netto: pick(['', 400, 1200]), ek2Brutto: '', vermoegen: pick(['', 0, 5000, 30000]), autoWert: pick(['', 0, 6000, 15000]),
      uzBetrag: pick(['', '', 300, 800]), uzAn: pick(['', 'k1', 'ex']), bhPerson: pick(['', '', 'erwNach25']), wfbm: rnd() < 0.1, baby: pick(['', '', 'da', 'bald']), egVor: pick(['', 1500, 3000]),
      egNach: pick(['', 0, 800]), ek1bArt: pick(['', '', 'eg']), ek1bBetrag: 300, bezug: {}, heute: HEUTE };
    const a = Rules.evaluate(s).results;
    for (const f in F) for (const v of F[f]) {
      const b = Rules.evaluate(Object.assign({}, s, { [f]: v })).results;
      a.forEach((x) => {
        const y = b.find((z) => z.id === x.id);
        if (O[x.level] < O[y.level]) schlechter[f + ' ' + x.id] = (schlechter[f + ' ' + x.id] || 0) + 1;
        const h1 = hi(x), h2 = hi(y), l1 = lo(x), l2 = lo(y);
        if ((h1 != null && h2 != null && h1 > h2 + 0.5) || (l1 != null && l2 != null && x.level === y.level && l1 > l2 + 0.5)) kleiner[f + ' ' + x.id] = (kleiner[f + ' ' + x.id] || 0) + 1;
      });
    }
  }
  check('Fragen bei „Genauer rechnen“: mit Angabe keine Karte schlechter eingestuft als ohne', !Object.keys(schlechter).length, schlechter);
  check('Fragen bei „Genauer rechnen“: mit Angabe kein Betrag kleiner als ohne (erstes Ergebnis eher zu niedrig)', !Object.keys(kleiner).length, kleiner);

  console.log(fails ? fails + ' FEHLER' : 'test-kurzcheck: alles ok');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.log('FAIL Ausnahme', e && e.stack); process.exit(1); });
