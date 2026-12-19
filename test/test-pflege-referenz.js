// Pflege-Gegenrechnung: Die App (erweiterungen/pflege.js über die Antworten der geführten Selbsteinschätzung
// erweiterungen/pflege-assistent.js, und src/rules.js pflegeFuer/RULES) muss bei jeder Eingabe dasselbe Ergebnis liefern wie die
// unabhängige Referenz test/referenz-pflege.js (eigene Tabellen aus § 15 SGB XI mit Anlagen 1 und 2, Beträge aus §§ 36 ff. SGB XI).
// Verglichen: Pflegegrad, gewichtete Punkte je Modul, gemeinsamer Wert Module 2/3, Gesamtpunkte, Einzelpunktsummen; Beträge je Grad.
// Aufruf: node test/test-pflege-referenz.js [Anzahl Zufallsfälle je Weg, Standard 20000]
//   Weg 1: Zufallsantworten der Selbsteinschätzung (alle Bereiche, alle Altersgruppen, Vorfragen ja/nein, Bereich 5 mit den Antwortlisten)
//   Weg 2: Zufallsgutachten direkt (alle Kategorien, freie Häufigkeiten in Bereich 5, Inkontinenz, Sonde, 4.K, 5.K)
'use strict';
const { lcg } = require('./zufall.js');
global.Pflege = require('../erweiterungen/pflege.js');
global.PflegeFragen = require('../erweiterungen/pflege-fragen.js');
const P = global.Pflege, F = global.PflegeFragen;
const PA = require('../erweiterungen/pflege-assistent.js');
const Rules = require('../src/rules.js');
const Ref = require('./referenz-pflege.js');

const N = Number(process.argv[2]) || 20000;
let seed = 20261203;
const rnd = () => { seed = lcg(seed); return seed / 2147483648; };
const pick = (a) => a[Math.floor(rnd() * a.length)];
const ganz = (max) => Math.floor(rnd() * (max + 1));

let fails = 0, faelle = 0, saeuglingBk = 0;
const gezeigt = {};
const check = (name, ok, info) => {
  if (ok) return;
  fails++;
  gezeigt[name] = (gezeigt[name] || 0) + 1;
  if (gezeigt[name] <= 5) console.log('FAIL', name, info === undefined ? '' : JSON.stringify(info));
};
const pgVerteilung = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };

// Alter: leer, Säugling (Monate), Kleinkind, Kind, Jugendliche/r, Erwachsene/r, hochbetagt; Grenzen 18 Monate und 18 Jahre extra oft
function alterZufall() {
  const art = pick(['leer', 'saeug', 'saeug', 'grenze18m', 'klein', 'kind', 'grenze18j', 'erw', 'erw', 'alt']);
  if (art === 'leer') return { alterJahre: '', alterMonate: '' };
  if (art === 'saeug') return { alterJahre: String(ganz(1)), alterMonate: pick(['', String(ganz(23))]) };
  if (art === 'grenze18m') return { alterJahre: '1', alterMonate: String(pick([16, 17, 18, 19])) };
  if (art === 'klein') return { alterJahre: String(2 + ganz(4)), alterMonate: '' };
  if (art === 'kind') return { alterJahre: String(6 + ganz(11)), alterMonate: '' };
  if (art === 'grenze18j') return { alterJahre: String(pick([17, 18])), alterMonate: '' };
  if (art === 'erw') return { alterJahre: String(18 + ganz(62)), alterMonate: '' };
  return { alterJahre: String(80 + ganz(25)), alterMonate: '' };
}
// Stufe eines Kriteriums: meistens gesetzt, manchmal leer; Verteilung je Fall verschoben, damit alle Pflegegrade vorkommen
function stufe(z, schwere) {
  if (rnd() < 0.05) return null;
  const max = z === '4.13' ? 2 : 3;
  return Math.min(max, Math.max(0, Math.round(rnd() * max * 0.6 + schwere * max * 0.7 - 0.4)));
}
const M5_IDS = P.M5A.concat(P.M5B, P.M5C).map((x) => x[0]);

// ---------- Weg 1: Antworten der Selbsteinschätzung ----------
function antwortenZufall() {
  const a = PA.neu();
  Object.assign(a, alterZufall());
  const schwere = rnd();
  for (const m of [1, 2, 3, 4, 5, 6]) a.vor[m] = rnd() < 0.15 ? undefined : rnd() < 0.3 + schwere * 0.6;
  for (const z of Object.keys(Ref.ANLAGE1)) { const s = stufe(z, schwere); if (s != null) a.stufen[z] = s; }
  a.inkontinenz = { harn: rnd() < 0.4, stuhl: rnd() < 0.3 };
  a.k4K = rnd() < 0.4;
  a.bk = pick([null, false, false, false, true]);
  for (const z of M5_IDS) {
    const liste = F.m5Antworten(z);
    if (rnd() < 0.35) a.m5Hilfe[z] = true;
    if (a.m5Hilfe[z] || rnd() < 0.1) a.m5[z] = Object.assign({}, liste[ganz(liste.length - 1)].wert); // auch nicht angekreuzte Reste
  }
  return a;
}

// ---------- Weg 2: Gutachten direkt ----------
function gutachtenZufall() {
  const g = Object.assign({ stufen: {}, m5: {}, inkontinenz: { harn: rnd() < 0.5, stuhl: rnd() < 0.4 }, k4K: rnd() < 0.4, bedarfskonstellation: rnd() < 0.05 }, alterZufall());
  if (rnd() < 0.05) { g.alterJahre = ''; g.alterMonate = String(ganz(30)); } // nur Monate angegeben
  const schwere = rnd();
  for (const z of Object.keys(Ref.ANLAGE1)) { if (z === '5.16') continue; const s = stufe(z, schwere); if (s != null) g.stufen[z] = s; }
  const haeufig = () => pick([0, 0, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 15, 20, 30]);
  for (const z of M5_IDS) {
    if (rnd() < 0.5) continue;
    const h = {};
    if (z === '5.12') { if (rnd() < 0.2) h.taeglich = true; } else if (/^5\.([1-9]|1[01])$/.test(z) && rnd() < 0.5) h.tag = pick([0, 1, 2, 3, 4, 8, 9]);
    if (rnd() < 0.6) h.woche = haeufig();
    if (rnd() < 0.6) h.monat = haeufig();
    g.m5[z] = h;
  }
  if (rnd() < 0.8) g.m5['5.16'] = ganz(3);
  return g;
}

function vergleiche(weg, i, app, ref, eingabe) {
  faelle++;
  const name = (x) => weg + ' ' + x;
  const info = () => ({ fall: i, eingabe, app: { pg: app.pg, gesamt: app.gesamt, mod: [1, 2, 3, 4, 5, 6].map((m) => [app.module[m].summe, app.module[m].gewichtet]) },
    ref: { pg: ref.pg, gesamt: ref.gesamt, mod: [1, 2, 3, 4, 5, 6].map((m) => [ref.summe[m], ref.gewichtet[m]]) } });
  for (const m of [1, 2, 3, 4, 5, 6]) {
    check(name('Einzelpunkte Modul ' + m), app.module[m].summe === ref.summe[m], info());
    check(name('gewichtete Punkte Modul ' + m), app.module[m].gewichtet === ref.gewichtet[m], info());
  }
  check(name('Module 2/3 (höherer Wert)'), app.m23 === ref.m23, info());
  check(name('Gesamtpunkte'), app.gesamt === ref.gesamt, info());
  check(name('Säugling bis 18 Monate'), app.saeugling === ref.bis18Monate, info());
  // Eine Lesart (Prüfung 03.12.2026): besondere Bedarfskonstellation -> Pflegegrad 5, auch bei Kindern bis 18 Monate (BRi 6.6.1)
  check(name('Pflegegrad'), app.pg === ref.pg, info());
  if (ref.bis18Monate && ref.besondersPg5) saeuglingBk++;
  pgVerteilung[app.pg]++;
}

for (let i = 0; i < N; i++) {
  const a = antwortenZufall();
  const eingabe = PA.eingabe(a, null);
  vergleiche('[Antworten]', i, P.rechne(eingabe), Ref.einstufen(Ref.ausAntworten(a)), a);
}
for (let i = 0; i < N; i++) {
  const g = gutachtenZufall();
  vergleiche('[Gutachten]', i, P.rechne(g), Ref.einstufen(Ref.ausGutachten(g)), g);
  const g27 = Object.assign({}, g, { recht27: true }); // dasselbe Gutachten nach den Punktgrenzen ab 2027
  vergleiche('[Gutachten 2027]', i, P.rechne(g27), Ref.einstufen(Ref.ausGutachten(g27)), g27);
}

// ---------- Feste Grenzfälle (Schwellen genau getroffen) ----------
const fest = (name, g, pg, gesamt) => {
  const r = P.rechne(g), x = Ref.einstufen(Ref.ausGutachten(g));
  check('[fest] ' + name + ' App', r.pg === pg && r.gesamt === gesamt, { pg: r.pg, gesamt: r.gesamt });
  check('[fest] ' + name + ' Referenz', x.pg === pg && x.gesamt === gesamt, { pg: x.pg, gesamt: x.gesamt });
};
const erw = { alterJahre: '70', alterMonate: '' };
// Modul 4: 3 Punkte = Bereich 1 (10) + Modul 1: 4 Punkte (5) -> 15 Punkte = Pflegegrad 1; 12,5 genau: Modul 4 (10) + Modul 1 2 Punkte (2,5)
fest('12,5 Punkte genau -> PG 1', Object.assign({ stufen: { '4.1': 3, '1.1': 2 } }, erw), 1, 12.5);
fest('10 Punkte -> kein PG', Object.assign({ stufen: { '4.1': 3 } }, erw), 0, 10);
// 3 × wöchentlich Arzt (3 × 4,3 = 12,9) -> 3 Einzelpunkte in 5.12–5.15 (mit Gleitkomma 12,8999… nur 2), dazu 5.16 mit 1 Punkt:
// Summe 4 -> Modul 5 Bereich 3 = 15 gewichtete Punkte (falsch gerundet: Summe 3 -> 10 Punkte, kein Pflegegrad)
fest('3 × 4,3 = 12,9 genau -> 3 Einzelpunkte', Object.assign({ stufen: {}, m5: { '5.13': { woche: 3 }, '5.16': 1 } }, erw), 1, 15);
// 5.12 täglich (60) -> 6 Einzelpunkte -> Modul 5 Bereich 4 = 20
fest('5.12 täglich -> 20 gewichtete Punkte', Object.assign({ stufen: {}, m5: { '5.12': { taeglich: true } } }, erw), 1, 20);
// Säugling 12 Monate mit 4.K: 20 Einzelpunkte -> Bereich 3 (30) -> Abs. 7: Pflegegrad 3
fest('Säugling mit 4.K -> PG 3 (Abs. 7)', { alterJahre: '1', alterMonate: '12', stufen: {}, k4K: true }, 3, 30);
// Besondere Bedarfskonstellation bei Kindern bis 18 Monate: Pflegegrad 5 auch unter 70 Punkten (BRi 26.08.2026, 6.6.1; Prüfung 03.12.2026)
fest('Säugling, besondere Bedarfskonstellation, 0 Punkte -> PG 5', { alterJahre: '0', alterMonate: '6', stufen: {}, bedarfskonstellation: true }, 5, 0);
fest('Säugling 17 Monate, besondere Bedarfskonstellation + 4.K -> PG 5', { alterJahre: '1', alterMonate: '17', stufen: {}, k4K: true, bedarfskonstellation: true }, 5, 30);
fest('Kind 18 Monate, besondere Bedarfskonstellation -> PG 5 (Abs. 4)', { alterJahre: '1', alterMonate: '18', stufen: {}, bedarfskonstellation: true }, 5, 0);
// Kind 5.K nur bei Kindern: 2 × wöchentlich Frühförderung = 8,6 -> 2 Einzelpunkte -> Modul 5 Bereich 2 = 10
fest('5.K bei Kind zählt', { alterJahre: '4', alterMonate: '', stufen: {}, m5: { '5.K': { woche: 2 } } }, 0, 10);
fest('5.K bei Erwachsenen zählt nicht', Object.assign({ stufen: {}, m5: { '5.K': { woche: 2 } } }, erw), 0, 0);
// Punktgrenzen ab 2027 (BR-Drs. 727/26): genau auf, knapp darunter; dieselbe Eingabe nach altem Recht
const f27 = (name, g, alt, neu, gesamtNeu) => { const a = P.rechne(g), b = P.rechne(Object.assign({}, g, { recht27: true })); check('[fest 2027] ' + name, a.pg === alt && b.pg === neu && b.gesamt === gesamtNeu, [a.pg, b.pg, b.gesamt]); };
f27('12,5 Punkte: bisher Pflegegrad 1, ab 2027 keiner', Object.assign({ stufen: { '4.1': 3, '4.2': 1, '1.1': 2 } }, erw), 1, 0, 12.5);
f27('15 Punkte genau: Pflegegrad 1', Object.assign({ stufen: { '4.1': 3, '4.2': 1, '1.1': 3, '1.2': 1 } }, erw), 1, 1, 15);
f27('3 Punkte in Modul 4: bisher 10 gewichtete Punkte, ab 2027 keine', Object.assign({ stufen: { '4.1': 3 } }, erw), 0, 0, 0);
f27('27,5 Punkte: bisher Pflegegrad 2, ab 2027 Pflegegrad 1', Object.assign({ stufen: { '4.1': 3, '4.2': 3, '4.3': 3, '4.4': 3, '1.1': 3, '1.2': 3, '1.3': 1 } }, erw), 2, 1, 27.5);
f27('30 Punkte genau: Pflegegrad 2', Object.assign({ stufen: { '4.1': 3, '4.2': 3, '4.3': 3, '4.4': 3, '1.1': 3, '1.2': 3, '1.3': 3, '1.4': 1 } }, erw), 2, 2, 30);
f27('Kind bis 18 Monate, 30 Punkte: Pflegegrad 3', { alterJahre: '1', alterMonate: '12', stufen: {}, k4K: true, m5: { '5.13': { woche: 3 }, '5.16': 1 } }, 3, 3, 35);
// Höchstwert 100 Punkte -> Pflegegrad 5
const alles = {}; Object.keys(Ref.ANLAGE1).forEach((z) => { if (z !== '5.16') alles[z] = z === '4.13' ? 1 : 3; });
fest('alles höchste Stufe -> 100 Punkte, PG 5', Object.assign({ stufen: alles, inkontinenz: { harn: true, stuhl: true }, m5: { '5.12': { taeglich: true }, '5.1': { tag: 9 }, '5.8': { tag: 3 }, '5.16': 3 } }, erw), 5, 100);

// ---------- Beträge je Pflegegrad (src/rules.js gegen Gesetzestext) ----------
const H26 = 2026.95, R26 = Object.assign({}, Rules, { pflegeWerte: () => Rules.pflegeWerte(H26) }); // fester Rechentag: Werte 2026
for (const [heute, B, einhEntl] of [[2026.999, Ref.BETRAEGE, 'monat'], [2027, Ref.BETRAEGE_27, 'quartal'], [2027.99, Ref.BETRAEGE_27, 'quartal'], [2028, Ref.BETRAEGE_28, 'quartal']]) {
  for (let pg = 1; pg <= 5; pg++) {
    const liste = Rules.pflegeFuer(pg, heute);
    for (const [id, je] of Object.entries(B)) { const l = liste.find((x) => x.id === id); check('[Betrag ' + heute + '] ' + id + ' Pflegegrad ' + pg, je[pg] == null ? !l : !!l && l.wert === je[pg], { app: l && l.wert, gesetz: je[pg] }); }
    check('[Betrag ' + heute + '] Entlastungsbetrag Einheit', liste.find((x) => x.id === 'entl').einheit === einhEntl);
    const v = liste.find((x) => x.id === 'verh');
    if (pg >= 2) check('[Betrag ' + heute + '] Verhinderungspflege höchstens PG ' + pg, heute < 2027 ? !v.verh : v.verh[pg] === Ref.VERH_27[pg], v);
  }
}
for (let pg = 1; pg <= 5; pg++) {
  const liste = Rules.pflegeFuer(pg, H26);
  for (const [id, je] of Object.entries(Ref.BETRAEGE)) {
    const l = liste.find((x) => x.id === id);
    if (je[pg] == null) { check('[Betrag] ' + id + ' nicht bei Pflegegrad ' + pg + ' (§ 28a SGB XI)', !l, l); continue; }
    check('[Betrag] ' + id + ' Pflegegrad ' + pg, l && l.wert === je[pg], { app: l && l.wert, gesetz: je[pg] });
    check('[Betrag] ' + id + ' Einheit', l && l.einheit === Ref.EINHEIT[id], l && l.einheit);
  }
  // Texte der Karten und der Pflegegutachten-Check nutzen RULES direkt
  check('[Betrag] RULES.pflege.geld PG ' + pg, (Rules.RULES.pflege.geld[pg] || null) === Ref.BETRAEGE.geld[pg]);
  check('[Betrag] RULES.pflegeSach PG ' + pg, (Rules.RULES.pflegeSach[pg] || null) === Ref.BETRAEGE.dienst[pg]);
  check('[Betrag] RULES.pflegeTages PG ' + pg, (Rules.RULES.pflegeTages[pg] || null) === Ref.BETRAEGE.tages[pg]);
  check('[Betrag] RULES.pflegeHeim PG ' + pg, Rules.RULES.pflegeHeim[pg] === Ref.BETRAEGE.heim[pg]);
  const gm = P.geld(pg, R26), g0 = P.geld(pg);
  check('[Betrag] Pflegegutachten-Check Pflegegeld PG ' + pg, gm.pflegegeld === (Ref.BETRAEGE.geld[pg] || 0) && g0.pflegegeld === gm.pflegegeld, [gm, g0]);
  check('[Betrag] Pflegegutachten-Check Entlastungsbetrag PG ' + pg, gm.entlastung === Ref.BETRAEGE.entl[pg] && g0.entlastung === gm.entlastung, [gm, g0]);
}
check('[Betrag] RULES.pflege.entlastung', Rules.RULES.pflege.entlastung === 131);
check('[Betrag] RULES.entlastungsbudget (§ 42a)', Rules.RULES.entlastungsbudget === 3539);
check('[Betrag] RULES.beh.verbrauch und pflegeHm (§ 40 Abs. 2)', Rules.RULES.beh.verbrauch === 42 && Rules.RULES.pflegeHm === 42);
check('[Betrag] RULES.beh.wohnumfeld (§ 40 Abs. 4)', Rules.RULES.beh.wohnumfeld === 4180);
check('[Betrag] Kein Pflegegrad: keine Geldbeträge', Rules.pflegeFuer(0, H26).every((l) => l.wert == null));
// Kombinationsleistung (§ 38 Satz 2): Pflegegeld um den Anteil der genutzten Sachleistung gemindert
for (let pg = 2; pg <= 5; pg++) {
  const halb = Ref.BETRAEGE.dienst[pg] / 2;
  check('[Betrag] Kombinationsleistung halbe Sachleistung PG ' + pg, Rules.pflegeKombi(pg, halb, H26) === Math.round(Ref.BETRAEGE.geld[pg] * 50) / 100, Rules.pflegeKombi(pg, halb, H26));
}

// Abdeckung: jeder Pflegegrad muss in den Zufallsfällen vorkommen
for (let pg = 0; pg <= 5; pg++) check('[Abdeckung] Pflegegrad ' + pg + ' kommt vor', pgVerteilung[pg] > N / 200, pgVerteilung);
check('[Abdeckung] Kinder bis 18 Monate mit besonderer Bedarfskonstellation kommen vor', saeuglingBk > 0, saeuglingBk);

// Gegenrechnung beim Gutachten-Import (erweiterungen/pflege-import.js): genannte Summe → gewichtete Punkte muss der Referenz folgen,
// für jede gültige Summe jedes Moduls und jeden möglichen gewichteten Wert im Gutachten
{
  const PI = require('../erweiterungen/pflege-import.js');
  let gr = 0;
  for (const m of [1, 2, 3, 4, 5, 6]) {
    const sp = Ref.ANLAGE2[m].spannen, werte = Ref.ANLAGE2[m].viertel.map((v) => v / 4);
    for (let summe = 0; summe <= sp[sp.length - 1][1]; summe++) {
      const soll = werte[Ref.punktbereich(m, summe)];
      for (const w of werte) {
        gr++;
        const r = PI.gegenrechnung({ [m]: { summe, gewichtet: w } }, P);
        // Module 2 und 3 allein (das andere Modul fehlt): gemeldet wird nur, was nie stimmen kann (über 0, unter dem Tabellenwert);
        // 0 kann „entfällt“ heißen, ein höherer Wert der gemeinsame Wert aus dem anderen Modul (§ 15 Abs. 3 Satz 2 SGB XI)
        if (w === soll || ((m === 2 || m === 3) && (w === 0 || w > soll))) check('[pflege-import] Gegenrechnung ohne Meldung M' + m + ' S' + summe + ' W' + w, r.length === 0, r);
        else check('[pflege-import] Gegenrechnung meldet M' + m + ' S' + summe + ' W' + w, r.length === 1 && r[0].anlage2 === soll && r[0].gutachten === w, r);
      }
    }
    check('[pflege-import] Summe über dem Höchstwert von Modul ' + m + ' ohne Meldung', PI.gegenrechnung({ [m]: { summe: sp[sp.length - 1][1] + 1, gewichtet: 0 } }, P).length === 0);
  }
  // Module 2 und 3 zusammen: kein Hinweis beim eigenen Tabellenwert, beim gemeinsamen (höheren) Wert und bei 0 im nicht höheren Modul
  {
    const w23 = Ref.ANLAGE2[2].viertel.map((v) => v / 4), sp2 = Ref.ANLAGE2[2].spannen, sp3 = Ref.ANLAGE2[3].spannen;
    let falsch = 0;
    for (let s2 = 0; s2 <= sp2[sp2.length - 1][1]; s2++) for (let s3 = 0; s3 <= sp3[sp3.length - 1][1]; s3++) {
      const soll2 = w23[Ref.punktbereich(2, s2)], soll3 = w23[Ref.punktbereich(3, s3)], hoch = Math.max(soll2, soll3);
      for (const g2 of w23) for (const g3 of w23) {
        gr++;
        const r = PI.gegenrechnung({ 2: { summe: s2, gewichtet: g2 }, 3: { summe: s3, gewichtet: g3 } }, P).map((x) => x.modul).join();
        const m2 = g2 !== soll2 && g2 !== hoch && !(g2 === 0 && soll3 >= soll2), m3 = g3 !== soll3 && g3 !== hoch && !(g3 === 0 && soll2 >= soll3);
        if (r !== [m2 ? 2 : null, m3 ? 3 : null].filter(Boolean).join()) falsch++;
      }
    }
    check('[pflege-import] Gegenrechnung Module 2 und 3 zusammen (höherer Wert zählt)', falsch === 0, falsch);
  }
  // Anlage 2 ab 2027 und „Antragsdatum unbekannt“ (null): gemeldet wird nur, was nach beiden Fassungen nicht stimmt
  for (const m of [1, 4, 5, 6]) {
    const max = Ref.SPANNEN_27[m][4][1], werte = Ref.ANLAGE2[m].viertel.map((v) => v / 4);
    for (let summe = 0; summe <= max; summe++) for (const w of werte) {
      const a = werte[Ref.punktbereich(m, summe)], n = werte[Ref.punktbereich(m, summe, true)], A = { [m]: { summe, gewichtet: w } };
      gr++;
      check('[pflege-import] 2027 Gegenrechnung M' + m + ' S' + summe + ' W' + w, (PI.gegenrechnung(A, P, true).length === 0) === (w === n) && (PI.gegenrechnung(A, P, null).length === 0) === (w === a || w === n));
    }
  }
  // Kein Tabellenwert des Moduls (Lesefehler wie „2“ statt „2,50“) → keine Meldung
  check('[pflege-import] Gegenrechnung: gewichteter Wert außerhalb der Tabelle ohne Meldung', PI.gegenrechnung({ 1: { summe: 5, gewichtet: 2 }, 4: { summe: 12, gewichtet: 7.5 }, 6: { summe: 7, gewichtet: 11 } }, P).length === 0);
  console.log('Gegenrechnung Gutachten-Import: ' + gr + ' Fälle gegen die Referenz geprüft');
}

console.log('Pflege-Gegenrechnung: ' + faelle + ' Fälle (je ' + N + ' Antworten und Gutachten), Pflegegrade ' + JSON.stringify(pgVerteilung) +
  ', Kinder bis 18 Monate mit Pflegegrad 5 nur wegen besonderer Bedarfskonstellation: ' + saeuglingBk);
if (fails) { console.log(fails + ' Abweichungen'); process.exit(1); }
console.log('OK');
