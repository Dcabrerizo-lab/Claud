// Prüfung über sehr viele Haushalte: Die App (src/rules.js) muss bei jeder Konstellation dasselbe Ergebnis liefern
// wie die unabhängige Referenzrechnung (test/referenz.js). Verglichen werden die Einstufung (wahrscheinlich, möglich,
// unwahrscheinlich, schon vorhanden) und die Zahlen (Bedarf, geschätzte Beträge).
// Aufruf: node test/test-raster.js [Anzahl Zufallshaushalte, Standard 60000]
'use strict';
const { lcg } = require('./zufall.js'); // exakter 32-Bit-Zufall (01.12.2026), vorher Gleitkomma mit Periode 10.466
// ohneWege: Eigenschaften je Leistung; die zwei Wege (Grundsicherungsgeld oder Wohngeld und Kinderzuschlag) koppeln Leistungen absichtlich
// und haben eigene Tests in test/test.js
const Rules0 = require('../src/rules.js');
const Rules = Object.assign({}, Rules0, { evaluate: (e) => Rules0.evaluate(Object.assign({ ohneWege: true }, e)) });
const Ref = require('./referenz.js');
// Rundung auf 10 € wie die App (src/rules.js r10, seit 02.12.2026): erst auf Cent, dann kaufmännisch (804,999 € -> 805,00 € -> 810 €)
const r10c = (x) => Math.round(Math.round(x * 100) / 1000) * 10;

const N = Number(process.argv[2]) || 60000;
let seed = 20261107;
const rnd = () => { seed = lcg(seed); return seed / 2147483648; };
// Eigener Zufall für die Betriebs-, Riester- oder private Rente, damit die übrigen Fälle unverändert bleiben
let seedZ = 777001;
const rndZ = () => { seedZ = lcg(seedZ); return seedZ / 2147483648; };
// Eigener Zufall für die Fragen zum Unterhaltsvorschuss (zweite Person, Wechselmodell, Waisenrente)
let seedU = 424242;
const rndU = () => { seedU = lcg(seedU); return seedU / 2147483648; };
const pick = (a) => a[Math.floor(rnd() * a.length)];
const geld = (max, schritt) => Math.round(rnd() * max / schritt) * schritt;

const ARTEN = ['lohn', 'rente', 'alg', 'kg', 'eg', 'wfbm', 'ohne', 'selbst'];
// Wie die App (syncEinkommen): Einkommen je Person -> brutto (Summe), brutto2, netto (Summe), art1, art2
function haushaltZufall(i) {
  const adults = rnd() < 0.5 ? 1 : 2;
  const kids = pick([0, 0, 1, 1, 2, 2, 3, 4, 5]);
  const kidsU6 = Math.floor(rnd() * (kids + 1));
  const kids14 = Math.floor(rnd() * (kids - kidsU6 + 1));
  const young = pick([0, 0, 0, 1, 2]);
  const person = () => {
    const art = pick(ARTEN);
    if (art === 'ohne') return { art, b: 0, n: 0 };
    const b = art === 'wfbm' ? pick([52, 150, 250, 400]) : art === 'lohn' ? pick([geld(600, 1), geld(2500, 10), geld(6000, 50), 603, 1000, 1200, 1500]) : geld(art === 'eg' ? 1800 : 2600, 10);
    const n = art === 'lohn' || art === 'rente' || art === 'selbst' ? Math.round(b * (0.6 + rnd() * 0.3)) : b;
    return { art, b, n };
  };
  const p1 = person(), p2 = adults === 2 ? person() : null;
  const e = {
    adults, kids, kidsU6, kids14, young,
    art1: p1.art, art2: p2 ? p2.art : '',
    brutto: p1.b + (p2 ? p2.b : 0), brutto2: p2 ? p2.b : '', netto: p1.n + (p2 ? p2.n : 0),
    miete: pick([0, geld(400, 10) + 200, geld(1200, 10) + 300, geld(2000, 10) + 500]),
    heizkosten: pick(['', '', '', geld(250, 10), geld(150, 10) + 30, 5000]),
    mietstufe: pick(['', '1', '2', '3', '4', '5', '6', '7']),
    vermoegen: pick([0, geld(9000, 100), geld(30000, 500), geld(120000, 1000), 5000, 10000, 15000, 20000, 55000, 70000]),
    unterhalt: kids + young > 0 && rnd() < 0.3 ? geld(900, 10) : '',
    unterhaltFehlt: kids > 0 && rnd() < 0.5,
    uzBetrag: rnd() < 0.2 ? geld(1200, 10) : '', uzAn: ['', 'k1', 'k2', 'k3', 'ex', 'exk'][Math.floor(rnd() * 6)], uzTitel: rnd() < 0.5,
    kinder12: kids > 0 && rnd() < 0.3,
    kindEink: kids + young > 0 && rnd() < 0.25 ? geld(1200, 10) : '',
    gebJahr: pick([1940, 1955, 1958, 1959, 1960, 1961, 1965, 1972, 1980, 1990, 1996, 2003]),
    heute: Number(process.env.HEUTE) || 2026 + 10 / 12, // HEUTE=2027.05: Rechentag im neuen Jahr (Werte 2027)
    ausbildung: pick(['', '', '', 'kind', 'kindBetrieb', 'ich']),
    babBetrieb: rnd() < 0.3, babWohnt: rnd() < 0.3,
    emStd: pick(['', '', '', 'unter3', '3bis6']),
    wfbm: rnd() < 0.05,
    gdb: pick(['', '', '', '50', '80', '100', 'H']),
    bhPerson: pick(['', '', 'minder', 'erwVor25', 'erwNach25']), teilhabe: rnd() < 0.25, mzG: rnd() < 0.2, bhWeitere: pick([0, 0, 0, 1, 2]),
    schwanger: rnd() < 0.1, warmwasser: rnd() < 0.2, ernaehrung: rnd() < 0.1, grundrente33: rnd() < 0.15, zusatzRente: rndZ() < 0.2 ? Math.round(rndZ() * 400) : '',
    pflegegrad: pick(['', '', '', '2', '3']),
    arbeitSit: pick(['', '', 'arbeitslos', 'krank']), algZeit: rnd() < 0.6, algMonate: pick(['', 12, 16, 20, 24, 30, 36, 48]),
    baby: pick(['', '', '', 'bald', 'da']), egVor: pick(['', 0, 900, 1600, 2500]),
    krankWochen: pick(['', 'unter6', 'laeuft', 'ende']), lohnVorher: pick(['', geld(4000, 10), 9000, 6000]),
    wohnart: rnd() < 0.1 ? 'eigentum' : '', hhAndere: pick(['', '', '', '', 'wg', 'verwandte']),
    autoWert: pick(['', '', 0, 6000, 14000, 16000, 40000]), autoBraucht: rnd() < 0.3,
    aufenthalt: rnd() < 0.1 ? 'eu' : '', euArbeit: pick(['', 'ja', 'nein']), euJahre: pick(['', 'unter5', 'ab5']),
        bezug: { grundsicherungsgeld: rnd() < 0.05, sozialamt: rnd() < 0.03, wohngeld: rnd() < 0.05, kiz: rnd() < 0.05, kindergeld: rnd() < 0.4 }
  };
  e.uvgPartner = adults === 2 ? ['', 'neu', 'neu', 'ehe', 'eltern'][Math.floor(rndU() * 5)] : '';
  e.uvgWechsel = kids > 0 && rndU() < 0.1;
  e.waisen = kids + young > 0 && rndU() < 0.15 ? Math.round(rndU() * 60) * 10 : '';
  return e;
}

const fehler = {};
let n = 0;
let kduZahl = 0; // Haushalte mit Miete über der Angemessenheitsgrenze
const zukZahl = {}; // Haushalte mit künftiger vorrangiger Leistung (Arbeitslosengeld, Krankengeld, Elterngeld)
// RASTER_BEISPIELE=datei.json: bis zu 200 Beispiele je Abweichungsart in die Datei schreiben (zur fachlichen Klärung)
const alle = {};
const melde = (art, e, info) => { fehler[art] = fehler[art] || { anzahl: 0, beispiel: null }; fehler[art].anzahl++; if (!fehler[art].beispiel) fehler[art].beispiel = { e, info }; if (process.env.RASTER_BEISPIELE) { alle[art] = alle[art] || []; if (alle[art].length < 200) alle[art].push({ e: JSON.parse(JSON.stringify(e)), info }); } };
// Grundsicherungsgeld: ein Betrag oder (Lohn eines Kindes, Brutto unbekannt; seit 12.12.2026) eine Spanne, als Text „a“ oder „a–b“
const betragGg = (r, eins, spanne) => { const x = r.tx.find((t) => t[0] === eins || t[0] === spanne); return x ? (x[0] === eins ? String(x[1].a.eur) : x[1].a.eur + '–' + x[1].b.eur) : null; };
const sollGg = (g) => { const lo = r10c(g.luecke), hi = r10c(g.lueckeHi == null ? g.luecke : g.lueckeHi); return hi > lo ? lo + '–' + hi : String(lo); };
const zahlAus = (r, key, feld) => { const x = r.tx.find((t) => t[0] === key); return x && x[1] && x[1][feld] ? x[1][feld].eur : null; };

function pruefe(e) {
  n++;
  const out = Rules.evaluate(e);
  const r = {}; out.results.forEach((x) => { r[x.id] = x; });
  const h = Ref.haushalt(e);
  // Künftige vorrangige Leistung (Arbeitslosengeld, Krankengeld, Elterngeld): zweiter Haushalt, Einstufung aus beiden
  const e2 = Ref.kuenftig(e), h2 = e2 && Ref.haushalt(e2);
  if (e2) zukZahl[e2._art] = (zukZahl[e2._art] || 0) + 1;
  const lev = (jetzt, f) => (e2 ? Ref.zusammen(jetzt.level, f(h2).level) : jetzt.level);
  // Grundsicherungsgeld
  // Seit 1.7.2026 höchstens das Eineinhalbfache der angemessenen Unterkunftskosten (§ 22 Abs. 1 Satz 6 SGB II, § 35 Abs. 1 Satz 7 SGB XII)
  const k15 = Ref.kdu15(e), eK = k15 && (Number(e.miete) || 0) > k15 ? { ...e, miete: k15 } : e;
  const gg0 = Ref.grundsicherungsgeld(eK === e ? h : Ref.haushalt(eK));
  const gg = { ...gg0, level: lev(gg0, Ref.grundsicherungsgeld) };
  // Miete über der Angemessenheitsgrenze: zusätzlich mit der Grenze gerechnet, Einstufung aus beiden
  const kduG = Ref.kduGrenze(e);
  if (kduG && (Number(e.miete) || 0) > kduG) { gg.level = Ref.zusammen(gg.level, Ref.grundsicherungsgeld(Ref.haushalt({ ...e, miete: kduG })).level); kduZahl++; }
  const wB = Ref.wohngeld(h), wgLo = (wB.level === 'ja' || wB.level === 'vielleicht') && wB.betrag && wB.betrag[0] >= 10 ? wB.betrag[0] : 0;
  gg.level = Ref.kappe(e, 'ggeld', gg.level, gg0.luecke, wgLo);
  if (e2) {
    const g2 = Ref.grundsicherungsgeld(h2), s2 = betragGg(r.ggeld, 'zuk.betragEins', 'zuk.betragSpanne');
    if (gg0.level !== 'na' && !(gg0.level === 'nein' && g2.level === 'nein') && g2.level === 'ja' && s2 !== sollGg(g2)) melde('Grundsicherungsgeld: Betrag nach der neuen Leistung', e, { app: s2, ref: sollGg(g2) });
  }
  if (r.ggeld.level !== gg.level) melde('Grundsicherungsgeld: Einstufung', e, { app: r.ggeld.level, ref: gg.level, ref2: gg });
  else if (gg.bedarf != null) {
    // Bedarfszeile auch hinter Hinweisen, die „höchstens möglich“ vorn einfügt (seit 24.11.2026)
    const tB = r.ggeld.tx.find((t) => /^bedarf/.test(t[0]) && t[1] && t[1].bedarf);
    const bApp = tB ? tB[1].bedarf.eur : null;
    if (bApp !== Math.round(gg.bedarf)) melde('Grundsicherungsgeld: Bedarf', e, { app: bApp, ref: Math.round(gg.bedarf) });
    const s = betragGg(r.ggeld, 'schaetz.eins', 'schaetz.spanne');
    if (gg0.level === 'ja' && s !== sollGg(gg)) melde('Grundsicherungsgeld: geschätzter Betrag', e, { app: s, ref: sollGg(gg) });
  }
  // Wohngeld
  const w0 = Ref.wohngeld(h);
  const w = { ...w0, level: Ref.kappe(e, 'wohngeld', lev(w0, Ref.wohngeld)) };
  if (r.wohngeld.level !== w.level) melde('Wohngeld: Einstufung', e, { app: r.wohngeld.level, ref: w.level, yPess: w.yPess, yOpt: w.yOpt });
  else if (w.betrag && r.wohngeld.hl !== 'einkoNiedrig' && w0.level !== 'nein' && w0.level !== 'na') {
    const a = zahlAus(r.wohngeld, 'schaetz.spanne', 'a') ?? zahlAus(r.wohngeld, 'schaetz.eins', 'a');
    const b = zahlAus(r.wohngeld, 'schaetz.spanne', 'b') ?? zahlAus(r.wohngeld, 'schaetz.bis', 'b') ?? a;
    const [ra, rb] = w.betrag;
    const erwartetB = rb >= 10 ? rb : null;
    if ((b ?? null) !== erwartetB && !(erwartetB === null && b === null)) melde('Wohngeld: geschätzter Höchstbetrag', e, { app: [a, b], ref: w.betrag });
    else if (erwartetB && ra >= 10 && a !== ra) melde('Wohngeld: geschätzter Mindestbetrag', e, { app: [a, b], ref: w.betrag });
  }
  // Kinderzuschlag
  const k0 = Ref.kinderzuschlag(h);
  const k = { ...k0, level: Ref.kappe(e, 'kiz', lev(k0, Ref.kinderzuschlag)) };
  if (r.kiz.level !== k.level) melde('Kinderzuschlag: Einstufung', e, { app: r.kiz.level, ref: k.level, kiz: k.kiz });
  else if (k0.kiz != null && (k0.level === 'ja' || (k0.level === 'vielleicht' && r.kiz.hl !== 'einkoNiedrig'))) {
    // Alter nur grob bekannt: Spanne, ihr unterer Wert ist die Rechnung mit dem sicheren Mehrbedarf
    const s = zahlAus(r.kiz, 'schaetz.eins', 'a') ?? zahlAus(r.kiz, 'schaetz.spanne', 'a');
    if (s !== Math.max(10, r10c(k.kiz))) melde('Kinderzuschlag: geschätzter Betrag', e, { app: s, ref: k.kiz });
  }
  // Grundsicherung im Alter und bei Erwerbsminderung
  vergleicheGSA(e, r);
  vergleicheHLU(e, r);
  // Unterhaltsvorschuss, BAföG, Arbeitslosengeld I, Krankengeld
  const u = Ref.unterhaltsvorschuss(e, gg.level);
  if (r.uvg.level !== u.level) melde('Unterhaltsvorschuss: Einstufung', e, { app: r.uvg.level, ref: u.level });
  const bf = Ref.bafoeg(e);
  if (r.bafoeg.level !== bf.level) melde('BAföG: Einstufung', e, { app: r.bafoeg.level, ref: bf.level });
  const al = Ref.arbeitslosengeld(e);
  if (r.alg1.level !== al.level) melde('Arbeitslosengeld I: Einstufung', e, { app: r.alg1.level, ref: al.level });
  else if (al.level === 'ja') {
    const p = r.alg1.tx.find((x) => x[0] === 'alg1.ja'), d = r.alg1.tx.find((x) => x[0] === 'alg1.dauer');
    if (!p || p[1].p !== al.satz) melde('Arbeitslosengeld I: Satz', e, { app: p && p[1], ref: al.satz });
    if ((d ? d[1].m : null) !== al.dauer) melde('Arbeitslosengeld I: Dauer', e, { app: d && d[1], ref: al.dauer });
    const sp = r.alg1.tx.find((x) => x[0] === 'schaetz.spanne');
    if (JSON.stringify(sp ? [sp[1].a.eur, sp[1].b.eur] : null) !== JSON.stringify(al.spanne)) melde('Arbeitslosengeld I: Betrag', e, { app: sp && sp[1], ref: al.spanne });
  }
  const kk = Ref.krankengeld(e);
  if (r.krankengeld.level !== kk.level) melde('Krankengeld: Einstufung', e, { app: r.krankengeld.level, ref: kk.level });
  else if (kk.level === 'ja' || kk.level === 'vielleicht') {
    const sp = r.krankengeld.tx.find((x) => x[0] === 'schaetz.spanne');
    if (JSON.stringify(sp ? [sp[1].a.eur, sp[1].b.eur] : null) !== JSON.stringify(kk.spanne)) melde('Krankengeld: Betrag', e, { app: sp && sp[1], ref: kk.spanne });
  }
  // Allgemein: keine Fehlwerte
  if (/NaN|Infinity|undefined/.test(JSON.stringify(out))) melde('Fehlwerte (NaN/undefined)', e, {});
}

// Hilfe zum Lebensunterhalt (neue Karte 25.11.2026): Einstufung wie die Referenz, mit denselben Miet-Grenzen und Kappen
function vergleicheHLU(e, r) {
  const k15 = Ref.kdu15(e), eK = k15 && (Number(e.miete) || 0) > k15 ? { ...e, miete: k15 } : e;
  const gStufe = (x) => Ref.grundsicherungAlter(x).level;
  let lv = Ref.hilfeLebensunterhalt(eK, gStufe(eK)).level;
  const kduG = Ref.kduGrenze(e);
  if (kduG && (Number(e.miete) || 0) > kduG) { const eG = { ...e, miete: kduG }; lv = Ref.zusammen(lv, Ref.hilfeLebensunterhalt(eG, gStufe(eG)).level); }
  lv = Ref.kappe(e, 'hlu', lv);
  if (r.hlu.level !== lv) melde('Hilfe zum Lebensunterhalt: Einstufung', e, { app: r.hlu.level, ref: lv });
}
function vergleicheGSA(e, r) {
  const k15 = Ref.kdu15(e);
  const g = { ...Ref.grundsicherungAlter(k15 && (Number(e.miete) || 0) > k15 ? { ...e, miete: k15 } : e) };
  const kduG = Ref.kduGrenze(e);
  if (kduG && (Number(e.miete) || 0) > kduG) g.level = Ref.zusammen(g.level, Ref.grundsicherungAlter({ ...e, miete: kduG }).level);
  g.level = Ref.kappe(e, 'gsa', g.level);
  if (r.gsa.level !== g.level) melde('Grundsicherung im Alter: Einstufung', e, { app: r.gsa.level, ref: g.level, ref2: g });
  else if (g.bedarf != null && r.gsa.tx[0][1] && r.gsa.tx[0][1].bedarf) {
    if (r.gsa.tx[0][1].bedarf.eur !== Math.round(g.bedarf)) melde('Grundsicherung im Alter: Bedarf', e, { app: r.gsa.tx[0][1].bedarf.eur, ref: g.bedarf });
    // § 82 Abs. 3 SGB XII: obere Grenze mit 30 % vom Brutto (luecke), untere mit 30 % vom Netto (lueckeN); „mindestens“ nimmt die untere
    // Rundung auf 10 € (seit 02.12.2026 wieder streng): App und Referenz runden erst auf Cent, dann auf 10 €. Vorher kam eine Lücke von genau
    // 365 € in Gleitkomma als 364,9999999999998 an (Rastertest 3 Mio., main 877c63f); d630f52 duldete das im Test, jetzt ist die Ursache
    // in src/rules.js (r10) und test/referenz.js (runde10) behoben. Feste Fälle RASTER-GSA-01/02 in test/rechtsmatrix/grusi.json.
    const ok10 = (app, x) => app === Math.round(Math.round(Math.max(0, x) * 100) / 1000) * 10;
    const s = zahlAus(r.gsa, 'schaetz.eins', 'a') ?? zahlAus(r.gsa, 'schaetz.spanne', 'b') ?? zahlAus(r.gsa, 'schaetz.bis', 'b');
    const sLo = zahlAus(r.gsa, 'schaetz.spanne', 'a') ?? zahlAus(r.gsa, 'schaetz.mind', 'a');
    if (g.luecke >= 50 && s != null && !ok10(s, g.luecke)) melde('Grundsicherung im Alter: geschätzter Betrag', e, { app: s, ref: g.luecke });
    if (g.luecke >= 50 && sLo != null && !ok10(sLo, g.lueckeN)) melde('Grundsicherung im Alter: geschätzter Betrag (untere Grenze)', e, { app: sLo, ref: g.lueckeN });
    if (g.luecke >= 50 && s == null && sLo == null) melde('Grundsicherung im Alter: geschätzter Betrag fehlt', e, { ref: g.luecke });
  }
}
// Werkstatt-Beschäftigte und einfache Version: eine Person, Liste von Einkommen, Wohnform
function personZufall() {
  const ein = [];
  if (rnd() < 0.6) ein.push({ art: 'wfbm', b: pick([52, 120, 180, 250, 300, 400, geld(600, 1)]) });
  if (rnd() < 0.2) ein.push({ art: 'lohn', b: geld(1500, 5) });
  if (rnd() < 0.5) { const b = geld(1600, 5); ein.push(rnd() < 0.5 ? { art: 'rente', b } : { art: 'rente', b: Rules.bruttoAusNettoRente(b), n: b }); }
  const wf = pick(['', 'eltern', 'heim']);
  return {
    adults: 1, kids: 0, young: 0, einkommen: ein, wohnform: wf,
    miete: wf === 'heim' ? '' : pick(['', 0, geld(300, 10), geld(900, 10) + 200]),
    wfbm: rnd() < 0.7, wfbmEssen: rnd() < 0.5, emStd: pick(['', 'unter3', 'unklar']),
    gebJahr: pick([1950, 1958, 1960, 1962, 1970, 1985, 2000]), heute: 2026 + 10 / 12,
    mzG: rnd() < 0.3, gdb: pick(['', '50', '80', '100', 'H']), bhPerson: pick(['erwNach25', 'erwVor25']), teilhabe: rnd() < 0.3, pflegegrad: pick(['', '2', '3']), grundrente33: rnd() < 0.3, zusatzRente: rndZ() < 0.3 ? Math.round(rndZ() * 400) : '',
    vermoegen: pick([0, 5000, 9999, 10001, 20000]), mietstufe: pick(['', '3', '5']), bezug: { sozialamt: rnd() < 0.05 }
  };
}

// RASTER_NUR=datei.json (aus RASTER_BEISPIELE): nur die gespeicherten Haushalte erneut prüfen, dann Ende
if (process.env.RASTER_NUR) {
  const alt = JSON.parse(require('fs').readFileSync(process.env.RASTER_NUR, 'utf8'));
  Object.keys(alt).forEach((art) => alt[art].forEach(({ e }) => {
    if (!Array.isArray(e.einkommen)) { pruefe(e); return; }
    n++; const r = {}; Rules.evaluate(e).results.forEach((x) => { r[x.id] = x; }); vergleicheGSA(e, r); vergleicheHLU(e, r);
  }));
  Object.keys(fehler).forEach((a) => console.log('- ' + a + ': ' + fehler[a].anzahl + 'x'));
  console.log('Erneut geprüft: ' + n + ' Haushalte');
  if (process.env.RASTER_BEISPIELE) require('fs').writeFileSync(process.env.RASTER_BEISPIELE, JSON.stringify(alle, null, 1));
  process.exit(Object.keys(fehler).length ? 1 : 0);
}
for (let i = 0; i < N; i++) pruefe(haushaltZufall(i));
const N2 = Math.round(N / 2);
for (let i = 0; i < N2; i++) {
  const e = personZufall(); n++;
  const out = Rules.evaluate(e); const r = {}; out.results.forEach((x) => { r[x.id] = x; });
  vergleicheGSA(e, r);
  vergleicheHLU(e, r);
  if (e.wohnform && r.wohngeld.level !== 'nein') melde('Wohngeld bei Eltern/Wohnheim', e, { app: r.wohngeld.level });
  if (r.ggeld.level === 'ja' && (e.wfbm || e.emStd === 'unter3')) melde('Grundsicherungsgeld trotz Erwerbsminderung', e, {});
  if (/NaN|Infinity|undefined/.test(JSON.stringify(out))) melde('Fehlwerte (NaN/undefined)', e, {});
}

// Vollständiges Raster für Werkstatt-Beschäftigte (jede Kombination) und Eigenschaften, die immer gelten müssen
const RANG = { ja: 2, vielleicht: 1, nein: 0, na: -1 };
const W = { wohn: ['', 'eltern', 'heim'], wfbm: [0, 52, 100, 180, 250, 350, 500, 700], rente: [0, 300, 600, 800, 1000, 1300], lohn: [0, 300, 900], g: [false, true], essen: [false, true], miete: ['', 0, 350, 700], geb: [1955, 1960, 1990], verm: [0, 9000, 15000] };
let raster = 0;
for (const wohn of W.wohn) for (const wf of W.wfbm) for (const re of W.rente) for (const lo of W.lohn) for (const g of W.g) for (const essen of W.essen) for (const miete of W.miete) for (const geb of W.geb) for (const verm of W.verm) {
  if (wohn === 'heim' && miete !== '') continue;
  const ein = [];
  if (wf) ein.push({ art: 'wfbm', b: wf });
  if (re) ein.push({ art: 'rente', b: re });
  if (lo) ein.push({ art: 'lohn', b: lo });
  const e = { adults: 1, kids: 0, young: 0, einkommen: ein, wohnform: wohn, miete, wfbm: wf > 0, wfbmEssen: essen && wf > 0, mzG: g, gebJahr: geb, heute: 2026 + 10 / 12, vermoegen: verm, bhPerson: 'erwNach25', bezug: {} };
  raster++; n++;
  const r = {}; Rules.evaluate(e).results.forEach((x) => { r[x.id] = x; });
  vergleicheGSA(e, r);
  vergleicheHLU(e, r);
  // Eigenschaft: 100 € mehr Rente macht die Grundsicherung nie wahrscheinlicher
  const r2 = {}; Rules.evaluate({ ...e, einkommen: ein.concat([{ art: 'rente', b: 100 }]) }).results.forEach((x) => { r2[x.id] = x; });
  if (RANG[r2.gsa.level] > RANG[r.gsa.level]) melde('Eigenschaft: mehr Einkommen verbessert die Grundsicherung', e, { vorher: r.gsa.level, nachher: r2.gsa.level });
  // Eigenschaft: Merkzeichen G (Mehrbedarf) macht die Grundsicherung nie unwahrscheinlicher
  if (!g) { const r3 = {}; Rules.evaluate({ ...e, mzG: true }).results.forEach((x) => { r3[x.id] = x; }); if (RANG[r3.gsa.level] < RANG[r.gsa.level]) melde('Eigenschaft: Mehrbedarf G verschlechtert die Grundsicherung', e, {}); }
  // Eigenschaft: Werkstatt-Beschäftigte sind nie beim Jobcenter (Grundsicherungsgeld) richtig
  if (wf > 0 && (r.ggeld.level === 'ja' || r.ggeld.level === 'vielleicht')) melde('Eigenschaft: Werkstatt beim Jobcenter', e, { app: r.ggeld.level });
  // Eigenschaft: im Rentenalter (geboren 1955) nie Grundsicherungsgeld, nie Arbeitslosengeld
  if (geb === 1955 && (r.ggeld.level !== 'nein' || r.alg1.level === 'ja')) melde('Eigenschaft: Rentenalter beim Jobcenter', e, {});
}

// Schwellen-Raster: BAföG (Kind) und Unterhaltsvorschuss in 10-€-Schritten über alle Grenzen
let schwelle = 0;
for (const adults of [1, 2]) for (const kids of [1, 2, 3]) for (let netto = 0; netto <= 6000; netto += 10) {
  const e = { adults, kids, young: 0, art1: 'lohn', brutto: Math.round(netto / 0.75), netto, miete: 700, vermoegen: 0, ausbildung: 'kind', unterhaltFehlt: true, kinder12: true, bezug: {} };
  schwelle++; n++;
  const r = {}; Rules.evaluate(e).results.forEach((x) => { r[x.id] = x; });
  const bf = Ref.bafoeg(e); if (r.bafoeg.level !== bf.level) melde('BAföG (Schwellen-Raster): Einstufung', e, { app: r.bafoeg.level, ref: bf.level });
  const u = Ref.unterhaltsvorschuss(e); if (r.uvg.level !== u.level) melde('Unterhaltsvorschuss (Schwellen-Raster): Einstufung', e, { app: r.uvg.level, ref: u.level });
}
// Arbeitslosengeld und Krankengeld: jedes Brutto in 10-€-Schritten bis über die Beitragsbemessungsgrenzen
for (let lohn = 10; lohn <= 10000; lohn += 10) for (const kids of [0, 1]) {
  for (const e of [{ adults: 1, kids, young: 0, arbeitSit: 'arbeitslos', algZeit: true, algMonate: 24, gebJahr: 1980, heute: 2026.8, lohnVorher: lohn, bezug: {} },
    { adults: 1, kids, young: 0, arbeitSit: 'krank', krankWochen: 'laeuft', lohnVorher: lohn, bezug: {} }]) {
    schwelle++; n++;
    const r = {}; Rules.evaluate(e).results.forEach((x) => { r[x.id] = x; });
    const ref = e.arbeitSit === 'krank' ? Ref.krankengeld(e) : Ref.arbeitslosengeld(e);
    const id = e.arbeitSit === 'krank' ? 'krankengeld' : 'alg1';
    const sp = r[id].tx.find((x) => x[0] === 'schaetz.spanne');
    if (JSON.stringify(sp ? [sp[1].a.eur, sp[1].b.eur] : null) !== JSON.stringify(ref.spanne)) melde(id + ' (Schwellen-Raster): Betrag', e, { app: sp && sp[1], ref: ref.spanne });
  }
}

// Elterngeld: jedes Netto vor der Geburt in 1-€-Schritten bis 3.000 € (Basis und ElterngeldPlus, auf den Euro wie angezeigt)
for (let vor = 0; vor <= 3000; vor += 1) {
  schwelle++; n++;
  const e = { adults: 1, kids: 0, young: 0, baby: 'da', egVor: vor, bezug: {} };
  const t = Rules.evaluate(e).results.find((x) => x.id === 'elterngeld').tx.find((x) => x[0] === 'eg.ja');
  const ref = Ref.elterngeld(vor, 0, { haushalt: Ref.egHaushalt(e) });
  if (!t || t[1].basis.eur !== Math.round(ref.basis) || t[1].plus.eur !== Math.round(ref.plus) || t[1].monate !== ref.monate) melde('Elterngeld: Betrag', e, { app: t && t[1], ref });
}
// Elterngeld mit Teilzeit und Mehrlingen (§ 2 Abs. 3, § 2a, § 4a BEEG): Netto vorher und nachher im Raster, Zwillinge/Drillinge, mit und ohne Geschwisterbonus
for (let vor = 0; vor <= 6000; vor += 37) {
  for (const nach of [0, 50, 300, 700, 1200, 2000, 2860, 3500]) {
    for (const kinder of [1, 2, 3]) {
      for (const gs of [0, 2]) {
        schwelle++; n++;
        const e = { adults: 1, kids: gs, kidsU6: gs, young: 0, baby: 'bald', egVor: vor, egNach: nach || '', egKinder: String(kinder), bezug: {} };
        const t = Rules.evaluate(e).results.find((x) => x.id === 'elterngeld').tx.find((x) => x[0] === 'eg.ja');
        const ref = Ref.elterngeld(vor, gs, { nachher: nach, mehrlinge: kinder, haushalt: Ref.egHaushalt(e) });
        const nah = (a, b) => Math.abs(a - b) <= 0.5 + 1e-9; // auf den Euro wie angezeigt; genau x,50 € darf je nach Gleitkomma auf- oder abrunden
        if (!t || !nah(t[1].basis.eur, ref.basis) || !nah(t[1].plus.eur, ref.plus)) melde('Elterngeld Teilzeit/Mehrlinge: Betrag', e, { app: t && t[1], ref });
      }
    }
  }
}
// Hilfe zur Pflege und Blindenhilfe: Einkommensgrenze § 85 SGB XII, Schonvermögen; Asylbewerber: Ausschlüsse
for (let i = 0; i < 20000; i++) {
  const e = haushaltZufall(i);
  e.pflegegrad = pick(['2', '3', '4', '5']); e.blind = 'blind'; e.bhPerson = 'erwNach25';
  schwelle++; n++;
  const r = {}; Rules.evaluate(e).results.forEach((x) => { r[x.id] = x; });
  for (const id of ['hzp', 'blh']) {
    const verm = (Number(e.vermoegen) || 0) > Ref.schon90(e); // Auto geschützt (§ 90 Abs. 2 Nr. 10 SGB XII)
    const app = r[id];
    // [sh-eu] EU-Bürger ohne Arbeit, unter 5 Jahren: wie Grundsicherung im Alter ausgeschlossen (§ 23 Abs. 3 SGB XII)
    if (Ref.euAus(Ref.haushalt(e))) { if (app.level !== 'nein' || app.tx[0][0] !== 'sh.eu') melde(id + ': EU-Ausschluss', e, { app: app.level }); continue; }
    if (verm) { if (app.level !== 'nein') melde(id + ': Vermögen', e, { app: app.level }); continue; }
    const g = Ref.grenze85(e);
    const k = app.tx[0];
    if (!k || !/\.(unter|ueber)$/.test(k[0]) || k[1].grenze.eur !== Math.round(g)) melde(id + ': Einkommensgrenze', e, { app: k, ref: g });
  }
  const a = Rules.evaluate({ ...e, aufenthalt: 'asyl' }).results;
  Ref.ASYL_NEIN.forEach((id) => { const x = a.find((y) => y.id === id); if (x.level !== 'nein' && x.level !== 'na') melde('Asyl: ' + id + ' muss ausgeschlossen sein', e, { app: x.level }); });
  // § 7 AsylbLG: Einkommen und Vermögen zuerst (Vollprüfung 24.11.2026, Befunde B-15 / Fable 3)
  { const al = a.find((y) => y.id === 'asylblg').level, ar = Ref.asylbewerber({ ...e, aufenthalt: 'asyl' }).level; if (al !== ar) melde('Asyl: Asylbewerberleistungen', e, { app: al, ref: ar }); }
  // Höchstens „möglich“, sonst dieselbe Einstufung wie ohne Asyl (Gesetz trennt Gestattung und Duldung oder ist unklar)
  // (Wohngeld: ohne den Ausblick auf künftige Leistungen, den die App bei Asyl nicht rechnet, daher nur „nie wahrscheinlich“ und Hinweis vorn)
  Ref.ASYL_MOEGLICH.forEach((id) => {
    const x = a.find((y) => y.id === id), ohne = r[id].level === 'ja' ? 'vielleicht' : r[id].level;
    const ok = id === 'wohngeld' ? x.level !== 'ja' && (x.level !== 'vielleicht' || x.tx[0][0] === 'wohngeld.asyl') : x.level === ohne;
    if (!ok) melde('Asyl: ' + id + ' höchstens möglich, sonst wie ohne Asyl', e, { app: x.level, ohneAsyl: r[id].level });
  });
  // [asyl-bezug] Wohngeld bei Asyl ohne Bezug: Hinweis vorn, wenn nicht ausgeschlossen. Mit Einkommensart „Asylbewerberleistungen“:
  // Wohngeld nein (§ 7 Abs. 1 Satz 1 Nr. 8 WoGG), Rundfunk ja (§ 4 Abs. 1 Nr. 4 RBeitrStV), Karte Asylbewerberleistungen „bekommst du schon“,
  // Bildung und Teilhabe mit Kindern ja (§ 3 Abs. 4 AsylbLG)
  { const w = a.find((y) => y.id === 'wohngeld'); if ((w.level === 'ja' || w.level === 'vielleicht') && w.tx[0][0] !== 'wohngeld.asyl') melde('Asyl: Wohngeld-Hinweis', e, { app: w.tx[0] }); }
  if (!Array.isArray(e.einkommen)) {
    const b = {}; Rules.evaluate({ ...e, aufenthalt: 'asyl', art1: 'asylblg' }).results.forEach((y) => { b[y.id] = y.level; });
    if (b.wohngeld !== 'nein' || b.rundfunk !== 'ja' || b.asylblg !== 'na' || (e.kids > 0 && b.but !== 'ja')) melde('Asyl mit Bezug: Wohngeld/Rundfunk/BuT', e, b);
  }
  // Unterhaltsvorschuss bei Asyl/Duldung: höchstens „möglich“ (deutsches Kind oder Beschäftigungsduldung, § 1 Abs. 2a UVG)
  { const ua = a.find((y) => y.id === 'uvg').level, ur = Ref.unterhaltsvorschuss({ ...e, aufenthalt: 'asyl' }).level; if (ua !== ur || ua === 'ja') melde('Asyl: Unterhaltsvorschuss', e, { app: ua, ref: ur }); }
}

// Neue unabhängige Referenz für WBS, Pfändung und P-Konto (docs/rechenplan/): REFERENZ_FAELLE Zufallsfälle (Standard 300), Seed REFERENZ_SEED
// (Standard 20261121, steht bei jeder Abweichung dabei). Die früheren Befunde WBS1, WBS2, WBS4 sind behoben (keine erwarteten Abweichungen mehr).
{
  const v = Ref.vergleich(Rules);
  v.fehler.forEach((f) => melde('Referenz ' + f.art + ' (Seed ' + f.seed + ', Fall ' + f.fall + ')', f.e || { netto: f.netto, pers: f.pers }, { app: f.app, ref: f.ref }));
  // Befunde WBS1/WBS2/WBS4 behoben: App und Referenz an festen Fällen (Bayern, allein): 3.400 € Lohn -> „möglich“ (Werbungskosten);
  // 3.500 € Lohn „eher nicht“, mit 200 € tituliertem Unterhalt oder GdB 50 „möglich“ (Art. 5 Abs. 2 und 3 BayWoFG)
  const b1 = { adults: 1, kids: 0, young: 0, art1: 'lohn', brutto: 3400, netto: 2400, bundesland: 'BY', bezug: {}, gebJahr: 1985, miete: 700, vermoegen: 0 };
  [[b1, 'vielleicht'], [{ ...b1, brutto: 3500 }, 'nein'], [{ ...b1, brutto: 3500, uzBetrag: 200, uzTitel: true, uzAn: 'k1' }, 'vielleicht'], [{ ...b1, brutto: 3500, gdb: '50' }, 'vielleicht']].forEach(([f, soll]) => {
    const app = Rules.evaluate(f).results.find((x) => x.id === 'wbs').level;
    if (Ref.wbs(f).level !== soll || app !== soll) melde('Referenz WBS: fester Fall (WBS1/WBS2/WBS4)', f, { app, ref: Ref.wbs(f).level, soll });
  });
  console.log('Referenz WBS/Pfändung/P-Konto: ' + v.anzahl + ' Fälle, Seed ' + v.seed + ', erwartete Abweichungen ' + JSON.stringify(v.erwartet));
}

if (process.env.RASTER_BEISPIELE) require('fs').writeFileSync(process.env.RASTER_BEISPIELE, JSON.stringify(alle, null, 1));
const arten = Object.keys(fehler);
if (arten.length) {
  console.log('ABWEICHUNGEN zwischen App und Referenz (' + n + ' Haushalte):');
  arten.forEach((a) => { console.log('\n- ' + a + ': ' + fehler[a].anzahl + 'x\n  Beispiel: ' + JSON.stringify(fehler[a].beispiel)); });
  process.exit(1);
}
const zukMin = Math.max(10, Math.round(N / 300)); // je Leistung mindestens rund 0,3 % der Zufallshaushalte (bei 60.000: 200)
if (!((zukZahl.alg || 0) >= zukMin && (zukZahl.kg || 0) >= zukMin && (zukZahl.eg || 0) >= zukMin)) { console.log('Zu wenige Haushalte mit künftiger Leistung im Raster:', JSON.stringify(zukZahl)); process.exit(1); }
console.log('[zuk-einkommen] Künftige vorrangige Leistung als Einkommen geprüft: ' + JSON.stringify(zukZahl));
if (kduZahl < Math.max(10, N / 300)) { console.log('Zu wenige Haushalte mit Miete über der Angemessenheitsgrenze: ' + kduZahl); process.exit(1); }
console.log('[kdu-grenze] Miete über der Angemessenheitsgrenze geprüft: ' + kduZahl + ' Haushalte');
console.log('[wg-formel] [wg-ae] [kiz-formel] [eg-satz] [hzp-grenze] [blh-grenze] [sh-eu] [asyl-ausschluss] [asyl-bezug] Raster-Test bestanden: ' + n + ' Haushalte (davon ' + raster + ' als vollständiges Raster für Werkstatt-Beschäftigte, ' + schwelle + ' im Schwellen-Raster), App und unabhängige Referenz stimmen überein (Grundsicherungsgeld, Grundsicherung im Alter und bei Erwerbsminderung mit Werkstattlohn und Wohnform, Wohngeld, Kinderzuschlag, Unterhaltsvorschuss, BAföG, Arbeitslosengeld I, Krankengeld, Elterngeld, Hilfe zur Pflege, Blindenhilfe, Ausschlüsse bei Asyl: Einstufung und Beträge).');
