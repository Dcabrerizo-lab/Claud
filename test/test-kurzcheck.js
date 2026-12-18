// Kurzer Leistungs-Check (Benchmark 1.12.2026, Paket kurzcheck): Fragen bis zum Ergebnis, gleiche Ergebnisse, vorsichtiges erstes Ergebnis.
//  1. Fünf typische Haushalte (tools/fragen-zaehlen.js): höchstens 18 Fragen bis zum ersten Ergebnis, im Schnitt höchstens 15,
//     keine Zusatzbildschirme (keine Wegwahl, keine Übersicht vor dem Ergebnis), geschätzte Dauer passt zur Startseite („Etwa 5 Minuten“).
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
    check(h.name + ': ' + r.fragen + ' Fragen bis zum Ergebnis (vorher ' + alt.fragen + ' + ' + alt.zusatzbildschirme + ' Bildschirme), keine Zusatzbildschirme', r.fragen <= 18 && r.extra === 0 && r.fragen < alt.fragen / 2 + 1, { fragen: r.fragen, extra: r.extra, ids: r.ids.join(' ') });
    check(h.name + ': keine Skriptfehler', !r.errors.length, r.errors);
    // Seit 02.12.2026 (Verkaufsreife R2) speichert „Nichts“ beim Unterhalt 0 statt leer (wirkt wie „Unterhalt fehlt“); der alte lange Weg
    // ließ das Feld leer. Verglichen wird mit derselben Unterhalts-Angabe, alles andere unverändert.
    const altGleich = r.stateGenau.unterhalt === 0 && alt.state.unterhalt === '' ? Object.assign({}, alt.state, { unterhalt: 0 }) : alt.state;
    check(h.name + ': mit „Genauer rechnen“ dasselbe Ergebnis wie der alte lange Weg', sig(r.stateGenau) === sig(altGleich));
    const a = ev(r.state).results, b = ev(r.stateGenau).results;
    check(h.name + ': erstes Ergebnis stuft keine Karte besser ein als das vollständige', a.every((x) => O[x.level] >= O[b.find((y) => y.id === x.id).level]),
      a.filter((x) => O[x.level] < O[b.find((y) => y.id === x.id).level]).map((x) => x.id));
  }
  const schnitt = zeilen.reduce((s, r) => s + r.fragen, 0) / zeilen.length;
  // 15 statt 14 (und 18 statt 17 je Haushalt): Heizkosten sind seit der Prüfung vom 01.12.2026 wieder Kernfrage (leere Antwort war nicht die vorsichtige Seite)
  check('Im Schnitt höchstens 15 Fragen bis zum Ergebnis (' + schnitt.toFixed(1) + ')', schnitt <= 15);
  // Startseite: „Etwa 5 Minuten“ wie im Store-Text (Prüfung 2.12.2026: Laien brauchen 3 bis 5 Minuten; die Schätzung aus denselben Sekunden
  // je Fragetyp wie die Restzeit ist reine Bedienzeit, längster Fall unter 3:30, dazu Lesen und Nachsehen von Beträgen)
  const maxSek = Math.max.apply(null, zeilen.map((r) => r.sek));
  check('Startseite „Etwa 5 Minuten“ passt zur Schätzung (längster Fall ' + Math.round(maxSek) + ' s)', /5 Minuten/.test(I18N.de['home.hero.meta']) && /5 Minuten/.test(I18N.de['home.leistungen.t']) && maxSek <= 210 && maxSek > 90);
  check('Zeitangabe in allen Sprachen gleich (5)', Object.keys(I18N).filter((l) => I18N[l]['home.hero.meta']).every((l) => /[5٥۵]/.test(I18N[l]['home.hero.meta']) && !/[3٣۳]/.test(I18N[l]['home.hero.meta']) && /[5٥۵]/.test(I18N[l]['home.leistungen.t']) && !/[3٣۳]/.test(I18N[l]['home.leistungen.t'])));

  // ---------- 4. Regeln: leere Antwort bei „Genauer rechnen“ = vorsichtige Seite ----------
  let seed = 4711;
  const rnd = () => { seed = require('./zufall.js').lcg(seed); return seed / 2147483648; };
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  // Nur die Fragen, die der kurze Kern wirklich zurückstellt (tief in src/schritte.js), und nur dort, wo die App sie stellt (wenn).
  // Unabhängige Prüfung 01.12.2026: Bis dahin bekamen die Regeln hier nur die Formularfelder ek1Art/ek1Brutto/ek1Netto, die Rules.evaluate nicht
  // liest (Einkommen immer 0): Der Test konnte nichts finden. Mit Einkommen fielen Heizkosten, Elterngeld-Art und Unterhaltstitel durch
  // (jetzt wieder Kernfragen). sync bildet syncEinkommen aus src/app.js vereinfacht nach (art1/art2, brutto, brutto2, netto).
  const F = { grundrente33: [true], wfbmEssen: [true], autoBraucht: [true] };
  const WENN = { grundrente33: (s) => s.art1 === 'rente' || s.art2 === 'rente', wfbmEssen: (s) => s.art1 === 'wfbm', autoBraucht: (s) => Number(s.autoWert) > 0 };
  const NICHT_TIEF = { heizkosten: [30, 80, 150, 300], egArt1: ['plus'] }; // Gegenprobe: Hier ist die leere Antwort NICHT die vorsichtige Seite
  const sync = (s) => {
    const z = (v) => (v === '' || v == null ? 0 : Number(v));
    const P = (i) => {
      const art = s['ek' + i + 'Art'], b = s['ek' + i + 'Brutto'], n = s['ek' + i + 'Netto'];
      if (!art) return null;
      if (art === 'ohne') return { art, b: 0, n: 0 };
      const mb = art === 'lohn' || art === 'rente';
      return { art, b: mb ? (b === '' ? (n === '' ? '' : Math.round(n / 0.8)) : b) : n, n };
    };
    const p1 = P(1), p2 = s.adults === 2 ? P(2) : null;
    const o = Object.assign({}, s, { art1: p1 ? p1.art : '', art2: p2 ? p2.art : '', brutto: z(p1 && p1.b) + z(p2 && p2.b), brutto2: p2 ? z(p2.b) : '' });
    const n1 = p1 ? p1.n : '', n2 = p2 ? p2.n : '';
    o.netto = n1 !== '' && (!p2 || n2 !== '') ? z(n1) + z(n2) : '';
    return o;
  };
  const hi = (r) => { const t = r.tx.find((x) => /^schaetz\.(eins|spanne|bis|mind)$/.test(x[0])); if (!t) return null; return t[0] === 'schaetz.spanne' || t[0] === 'schaetz.bis' ? t[1].b.eur : t[1].a.eur; };
  const lo = (r) => { const t = r.tx.find((x) => /^schaetz\.(eins|spanne|mind)$/.test(x[0])); return t ? t[1].a.eur : null; };
  const schlechter = {}, kleiner = {}, gegen = {};
  const WEG = (r) => r.tx.some((z) => /^(weg\.unklar$|wohngeld\.verzicht)/.test(z[0]));
  const tausch = (a, b, ids) => ids.some((id) => WEG(b.find((z) => z.id === id)) && !WEG(a.find((z) => z.id === id))) &&
    ['wohngeld', 'gsa'].some((id) => { const r = a.find((z) => z.id === id), q = b.find((z) => z.id === id); return O[q.level] < O[r.level] || (hi(q) || 0) > (hi(r) || 0) || (lo(q) || 0) > (lo(r) || 0) || WEG(q); });
  let getauscht = 0;
  let mitEinkommen = 0;
  for (let i = 0; i < 1500; i++) {
    const adults = pick([1, 2]), kids = pick([0, 1, 2, 3]);
    const s = sync({ adults, kids, kidsU6: Math.floor(rnd() * (kids + 1)), kids14: 0, young: pick([0, 0, 1]), gebJahr: pick(['', 1950, 1958, 1965, 1985, 2004]),
      miete: pick(['', 400, 700, 1100]), mietstufe: pick(['', '2', '4', '6']), ek1Art: pick(['lohn', 'rente', 'alg', 'ohne', 'eg', 'wfbm', 'unt']), ek1Brutto: pick(['', 800, 1500, 2500]), ek1Netto: pick(['', 600, 1200, 1900]),
      ek2Art: adults === 2 ? pick(['lohn', 'rente', 'ohne', 'eg']) : '', ek2Netto: pick(['', 400, 1200]), ek2Brutto: '', vermoegen: pick(['', 0, 5000, 30000]), autoWert: pick(['', 0, 6000, 15000]),
      uzBetrag: pick(['', '', 300, 800]), uzAn: pick(['', 'k1', 'ex']), bhPerson: pick(['', '', 'erwNach25']), wfbm: rnd() < 0.1, baby: pick(['', '', 'da', 'bald']), egVor: pick(['', 1500, 3000]),
      egNach: pick(['', 0, 800]), ek1bArt: pick(['', '', 'eg']), ek1bBetrag: 300, bezug: {}, heute: HEUTE });
    if (Number(s.brutto) > 0) mitEinkommen++;
    const a = Rules.evaluate(s).results;
    for (const f in NICHT_TIEF) for (const v of NICHT_TIEF[f]) {
      if (f === 'egArt1' && s.art1 !== 'eg') continue;
      const b = Rules.evaluate(Object.assign({}, s, { [f]: v })).results;
      a.forEach((x) => { const y = b.find((z) => z.id === x.id), h1 = hi(x), h2 = hi(y); if (O[x.level] < O[y.level] || (h1 != null && h2 != null && h1 > h2 + 0.5)) gegen[f] = (gegen[f] || 0) + 1; });
    }
    for (const f in F) for (const v of F[f]) {
      if (!WENN[f](s)) continue;
      const b = Rules.evaluate(Object.assign({}, s, { [f]: v })).results;
      a.forEach((x) => {
        const y = b.find((z) => z.id === x.id);
        // Erlaubt ist nur ein Tausch: Mit der Angabe steigt eine andere Leistung (Grundrentenfreibetrag bei Wohngeld oder Grundsicherung im Alter),
        // der Weg ist dann offen und die Karte nennt das (weg.unklar, wohngeld.verzicht…). Bildung und Teilhabe folgt diesen Karten.
        if (O[x.level] < O[y.level]) { if (tausch(a, b, x.id === 'but' ? ['ggeld', 'wohngeld', 'kiz'] : [x.id])) getauscht++; else schlechter[f + ' ' + x.id] = (schlechter[f + ' ' + x.id] || 0) + 1; }
        const h1 = hi(x), h2 = hi(y), l1 = lo(x), l2 = lo(y);
        if ((h1 != null && h2 != null && h1 > h2 + 0.5) || (l1 != null && l2 != null && x.level === y.level && l1 > l2 + 0.5)) kleiner[f + ' ' + x.id] = (kleiner[f + ' ' + x.id] || 0) + 1;
      });
    }
  }
  check('Zufallshaushalte haben Einkommen (Test nicht leer: ' + mitEinkommen + ' von 1500)', mitEinkommen > 900);
  check('Gegenprobe: Heizkosten und Elterngeld-Art können das Ergebnis verschlechtern (deshalb Kernfragen, nicht „Genauer rechnen“)', gegen.heizkosten > 0 && gegen.egArt1 > 0, gegen);
  check('Tausch zwischen Leistungen kommt vor, bleibt aber selten (' + getauscht + ' von 1500)', getauscht > 0 && getauscht < 15, getauscht);
  check('Fragen bei „Genauer rechnen“: mit Angabe keine Karte schlechter eingestuft als ohne', !Object.keys(schlechter).length, schlechter);
  check('Fragen bei „Genauer rechnen“: mit Angabe kein Betrag kleiner als ohne (erstes Ergebnis eher zu niedrig)', !Object.keys(kleiner).length, kleiner);

  console.log(fails ? fails + ' FEHLER' : 'test-kurzcheck: alles ok');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.log('FAIL Ausnahme', e && e.stack); process.exit(1); });
