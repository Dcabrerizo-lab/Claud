// Unabhängige Referenzrechnung für die Pflege (Pflegegrad und Leistungsbeträge).
// Bewusst NICHT aus erweiterungen/pflege*.js oder src/rules.js abgeleitet: eigene Tabellen, direkt aus dem Gesetzestext abgeschrieben,
// eigene Rechenweise (gewichtete Punkte in Viertelpunkten als ganze Zahlen, Punktbereiche als Von-bis-Spannen wie in Anlage 2).
// test/test-pflege-referenz.js vergleicht die App über sehr viele Zufallsantworten damit.
//
// Quellen (Volltext gelesen am 03.12.2026 auf gesetze-im-internet.de, Stand der Seiten: SGB XI in der dort veröffentlichten Fassung):
//   § 15 SGB XI  https://www.gesetze-im-internet.de/sgb_11/__15.html      (Gewichtung Abs. 2, Schwellen Abs. 3, Abs. 4, 6, 7)
//   Anlage 1     https://www.gesetze-im-internet.de/sgb_11/anlage_1.html  (Einzelpunkte je Kriterium, Modul 5 Häufigkeiten, 4.K, 5.K)
//   Anlage 2     https://www.gesetze-im-internet.de/sgb_11/anlage_2.html  (Punktbereiche und gewichtete Punkte)
//   § 28a (Pflegegrad 1), § 30 (Dynamisierung: +4,5 % zum 1.1.2025, nächste Anpassung erst 1.1.2028), § 36, § 37, § 40, § 41, § 42a,
//   § 43, § 45b, § 45f SGB XI, jeweils https://www.gesetze-im-internet.de/sgb_11/__<Nr>.html. Die dort genannten Beträge sind die ab
//   1.1.2025 geltenden (Fußnote: Bek. v. 14.11.2024 BAnz AT 12.12.2024 B7) und gelten 2026 unverändert.
// Was nicht im Gesetz steht, aber die Begutachtung verbindlich regelt, ist eigens gekennzeichnet („BRi“ = Begutachtungs-Richtlinien
// des Medizinischen Dienstes Bund nach § 17 SGB XI). Gelesen am 03.12.2026 in der Fassung vom 26.08.2026 (vom BMG genehmigt am
// 28.09.2026, in Kraft seit 01.10.2026): https://md-bund.de/richtlinien-publikationen/pflegeversicherung/pflegebegutachtung-rechtliche-grundlagen.html
'use strict';

// ---------------------------------------------------------------
// Anlage 1: Einzelpunkte je Kriterium, Spalten = Kategorien in der Reihenfolge des Gesetzes
// ---------------------------------------------------------------
const S4 = [0, 1, 2, 3]; // selbständig / überwiegend selbständig / überwiegend unselbständig / unselbständig (bzw. Fähigkeit … in Modul 2)
const H4 = [0, 1, 3, 5]; // Modul 3: nie oder sehr selten / selten / häufig / täglich
const ANLAGE1 = {
  // Modul 1 Mobilität
  '1.1': S4, '1.2': S4, '1.3': S4, '1.4': S4, '1.5': S4,
  // Modul 2 kognitive und kommunikative Fähigkeiten
  '2.1': S4, '2.2': S4, '2.3': S4, '2.4': S4, '2.5': S4, '2.6': S4, '2.7': S4, '2.8': S4, '2.9': S4, '2.10': S4, '2.11': S4,
  // Modul 3 Verhaltensweisen und psychische Problemlagen
  '3.1': H4, '3.2': H4, '3.3': H4, '3.4': H4, '3.5': H4, '3.6': H4, '3.7': H4, '3.8': H4, '3.9': H4, '3.10': H4, '3.11': H4, '3.12': H4, '3.13': H4,
  // Modul 4 Selbstversorgung: 4.8 Essen 0/3/6/9, 4.9 Trinken und 4.10 Toilette 0/2/4/6 (stärker gewichtet), 4.13 entfällt/teilweise/vollständig 0/6/3
  '4.1': S4, '4.2': S4, '4.3': S4, '4.4': S4, '4.5': S4, '4.6': S4, '4.7': S4,
  '4.8': [0, 3, 6, 9], '4.9': [0, 2, 4, 6], '4.10': [0, 2, 4, 6], '4.11': S4, '4.12': S4, '4.13': [0, 6, 3],
  // Modul 5, Kriterium 5.16 Einhaltung einer Diät
  '5.16': S4,
  // Modul 6 Gestaltung des Alltagslebens und sozialer Kontakte
  '6.1': S4, '6.2': S4, '6.3': S4, '6.4': S4, '6.5': S4, '6.6': S4
};
const IM_MODUL = (m) => Object.keys(ANLAGE1).filter((z) => z.split('.')[0] === String(m));
const PUNKTE_4K = 20; // Anlage 1, 4.K: Kinder bis 18 Monate, ersetzt 4.1 bis 4.13
// Modul 5, Gruppen nach Anlage 1
const M5_GRUPPE_A = ['5.1', '5.2', '5.3', '5.4', '5.5', '5.6', '5.7'];
const M5_GRUPPE_B = ['5.8', '5.9', '5.10', '5.11'];
// 5.12 bis 5.K: Punkte in ZEHNTELN (8,6 -> 86), damit 3 × 4,3 genau 12,9 ergibt (Gleitkomma gäbe 12,899999 und eine Stufe zu wenig)
const M5_GRUPPE_C = { '5.12': { taeglich: 600, woche: 86, monat: 20 }, '5.13': { woche: 43, monat: 10 }, '5.14': { woche: 43, monat: 10 },
  '5.15': { woche: 86, monat: 20 }, '5.K': { woche: 43, monat: 10, nurKind: true } };

// ---------------------------------------------------------------
// Anlage 2: Punktbereiche [von, bis] je Modul und gewichtete Punkte, hier in Viertelpunkten (2,5 -> 10; 3,75 -> 15)
// ---------------------------------------------------------------
const ANLAGE2 = {
  1: { spannen: [[0, 1], [2, 3], [4, 5], [6, 9], [10, 15]], viertel: [0, 10, 20, 30, 40] }, // 10 %
  2: { spannen: [[0, 1], [2, 5], [6, 10], [11, 16], [17, 33]], viertel: [0, 15, 30, 45, 60] }, // 15 % (mit Modul 3)
  3: { spannen: [[0, 0], [1, 2], [3, 4], [5, 6], [7, 65]], viertel: [0, 15, 30, 45, 60] },
  4: { spannen: [[0, 2], [3, 7], [8, 18], [19, 36], [37, 54]], viertel: [0, 40, 80, 120, 160] }, // 40 %
  5: { spannen: [[0, 0], [1, 1], [2, 3], [4, 5], [6, 15]], viertel: [0, 20, 40, 60, 80] }, // 20 %
  6: { spannen: [[0, 0], [1, 3], [4, 6], [7, 11], [12, 18]], viertel: [0, 15, 30, 45, 60] } // 15 %
};
// § 15 Abs. 3: [ab, unter] in Viertelpunkten -> Pflegegrad (12,5 = 50, 27 = 108, 47,5 = 190, 70 = 280, 90 = 360; Höchstwert 100 = 400)
const ABS3 = [[50, 108, 1], [108, 190, 2], [190, 280, 3], [280, 360, 4], [360, 401, 5]];
// § 15 Abs. 7: Kinder bis 18 Monate
const ABS7 = [[50, 108, 2], [108, 190, 3], [190, 280, 4], [280, 401, 5]];

// Anträge ab 01.01.2027: Pflegeneuordnungsgesetz, BR-Drs. 727/26 (https://dserver.bundestag.de/brd/2026/0727-26.pdf, abgerufen 19.12.2026), eigene
// Abschrift: S. 20 (§ 15 Abs. 3 und 7) und S. 46 (Anlage 2). Viertelpunkte: 15 = 60, 30 = 120, 50 = 200, 70 = 280, 90 = 360
const SPANNEN_27 = {
  1: [[0, 1], [2, 3], [4, 6], [7, 9], [10, 15]], 2: [[0, 1], [2, 5], [6, 10], [11, 16], [17, 33]], 3: [[0, 0], [1, 2], [3, 4], [5, 6], [7, 65]],
  4: [[0, 3], [4, 9], [10, 24], [25, 39], [40, 54]], 5: [[0, 0], [1, 1], [2, 3], [4, 5], [6, 15]], 6: [[0, 1], [2, 3], [4, 6], [7, 11], [12, 18]]
};
const ABS3_27 = [[60, 120, 1], [120, 200, 2], [200, 280, 3], [280, 360, 4], [360, 401, 5]], ABS7_27 = [[60, 120, 2], [120, 200, 3], [200, 280, 4], [280, 401, 5]];

function punktbereich(m, summe, ab27) {
  const sp = ab27 ? SPANNEN_27[m] : ANLAGE2[m].spannen;
  for (let b = 0; b < sp.length; b++) if (summe >= sp[b][0] && summe <= sp[b][1]) return b;
  throw new Error('Summe ' + summe + ' liegt in Modul ' + m + ' außerhalb von Anlage 2');
}
function gradAus(tabelle, viertel) {
  for (const [ab, unter, pg] of tabelle) if (viertel >= ab && viertel < unter) return pg;
  return 0;
}

// ---------------------------------------------------------------
// Modul 5 (Anlage 1)
// ---------------------------------------------------------------
const n = (x) => (Number.isFinite(+x) && +x > 0 ? +x : 0);
// Maßnahmen pro Tag als Bruch mit Nenner 210 (Woche durch 7, Monat durch 30 teilen; 210 = 7 · 30)
const proTag210 = (h) => (h ? n(h.tag) * 210 + n(h.woche) * 30 + n(h.monat) * 7 : 0);
function m5PunkteA(z) { // 5.1–5.7: keine oder seltener als einmal täglich / mind. 1 bis max. 3 / mehr als 3 bis max. 8 / mehr als 8
  if (z < 210) return 0;
  if (z <= 3 * 210) return 1;
  if (z <= 8 * 210) return 2;
  return 3;
}
function m5PunkteB(z) { // 5.8–5.11: seltener als einmal wöchentlich / ein- bis mehrmals wöchentlich / ein- bis unter dreimal täglich / mind. dreimal täglich
  if (z * 7 < 210) return 0; // weniger als 1/7 am Tag
  if (z < 210) return 1;
  if (z < 3 * 210) return 2;
  return 3;
}
function m5PunkteC(zehntel) { // Summe 5.12–5.15 (bei Kindern bis 5.K): unter 4,3 / unter 8,6 / unter 12,9 / unter 60 / 60 und mehr
  if (zehntel >= 600) return 6;
  if (zehntel >= 129) return 3;
  if (zehntel >= 86) return 2;
  if (zehntel >= 43) return 1;
  return 0;
}
// m5: { '5.1': {tag, woche, monat}, …, '5.12': {taeglich, woche, monat}, '5.13': {woche, monat}, … }, d = Kategorie 5.16 (0..3)
function modul5(m5, d, kind) {
  m5 = m5 || {};
  const a = m5PunkteA(M5_GRUPPE_A.reduce((s, z) => s + proTag210(m5[z]), 0));
  const b = m5PunkteB(M5_GRUPPE_B.reduce((s, z) => s + proTag210(m5[z]), 0));
  let c10 = 0;
  for (const [z, f] of Object.entries(M5_GRUPPE_C)) {
    if (f.nurKind && !kind) continue;
    const h = m5[z] || {};
    if (f.taeglich && h.taeglich) c10 += f.taeglich; // „Kommen Maßnahmen regelmäßig täglich vor, werden 60 Punkte vergeben.“
    c10 += n(h.woche) * f.woche + n(h.monat) * f.monat;
  }
  const c = m5PunkteC(Math.round(c10));
  const dd = ANLAGE1['5.16'][kat(d, 4)];
  return { a, b, c, d: dd, summe: a + b + c + dd };
}
// Kategorie als ganze Zahl 0..max-1; leer/ungültig = niedrigste Kategorie
function kat(v, anzahl) {
  if (v === '' || v == null) return 0;
  const k = Math.round(Number(v));
  if (!Number.isFinite(k)) return 0;
  return Math.min(anzahl - 1, Math.max(0, k));
}

// ---------------------------------------------------------------
// Einstufung aus einem „Gutachten“
// eg = { alterMonate (Zahl oder null), kategorie: {'1.1': 0..3, …, '4.13': 0..2}, harnInkontinent, stuhlInkontinent, k4K,
//        m5: {…}, kat516, bedarfskonstellation }
// ---------------------------------------------------------------
function einstufen(eg) {
  const monate = eg.alterMonate == null ? null : eg.alterMonate;
  const bis18Monate = monate != null && monate < 18; // § 15 Abs. 7 „im Alter bis zu 18 Monaten“; BRi Kapitel 6: bis zum Tag, an dem das Kind den 18. Lebensmonat vollendet (§§ 187, 188 BGB)
  const kind = monate != null && monate < 18 * 12; // § 15 Abs. 6; Anlage 1 5.K „bei Kindern“; BRi Kapitel 6: Kinder und Jugendliche bis zum vollendeten 18. Lebensjahr
  const summe = {};
  for (const m of [1, 2, 3, 4, 6]) {
    summe[m] = 0;
    for (const z of IM_MODUL(m)) {
      if (z === '5.16') continue;
      if (z === '4.11' && !eg.harnInkontinent) continue; // Anlage 1: nur bei „überwiegend/vollständig inkontinent“ oder künstlicher Ableitung
      if (z === '4.12' && !eg.stuhlInkontinent) continue;
      summe[m] += ANLAGE1[z][kat((eg.kategorie || {})[z], ANLAGE1[z].length)];
    }
  }
  if (bis18Monate) {
    // Anlage 1: 4.K ersetzt 4.1 bis 4.13. BRi vom 26.08.2026, Kapitel 6 (Sonderregelungen Kinder bis 18 Monate) und 6.6.1: es zählen nur
    // Modul 3, Modul 5, statt Modul 4 die Frage KF 4.4.0 (= 4.K) und aus Modul 1 nur KF 4.1.B; Module 1, 2 und 6 „entfallen“
    // (6.5.1, 6.5.2, 6.5.6), weil auch altersentsprechend entwickelte Säuglinge dort unselbständig sind (§ 15 Abs. 6 SGB XI).
    summe[1] = 0; summe[2] = 0; summe[6] = 0;
    summe[4] = eg.k4K ? PUNKTE_4K : 0;
  }
  const m5 = modul5(eg.m5, eg.kat516, kind);
  summe[5] = m5.summe;
  const bereich = {}, viertel = {};
  for (const m of [1, 2, 3, 4, 5, 6]) { bereich[m] = punktbereich(m, summe[m], eg.ab27); viertel[m] = ANLAGE2[m].viertel[bereich[m]]; }
  const v23 = Math.max(viertel[2], viertel[3]); // § 15 Abs. 3 Satz 2: höchster gewichteter Punkt aus Modul 2 oder 3
  const gesamtViertel = viertel[1] + v23 + viertel[4] + viertel[5] + viertel[6];
  let pg = gradAus(eg.ab27 ? (bis18Monate ? ABS7_27 : ABS3_27) : bis18Monate ? ABS7 : ABS3, gesamtViertel);
  // § 15 Abs. 4: besondere Bedarfskonstellation -> Pflegegrad 5 auch unter 90 Punkten (BRi 5.10.1, F 4.1.B).
  // Kinder bis 18 Monate: ebenfalls Pflegegrad 5, auch unter 70 Punkten. § 15 Abs. 7 stuft zwar „abweichend von den Absätzen 3, 4 und
  // 6 Satz 2“ ein; das ersetzt aber nur die Punktgrenzen (70 statt 90). Ob und für welches Alter die besondere Bedarfskonstellation
  // bei Kindern gilt, überlässt der Gesetzgeber den Richtlinien nach § 17 Abs. 1 (BT-Drs. 18/5926 S. 114, zu § 15 Abs. 4). Die vom BMG
  // genehmigten BRi vom 26.08.2026 (in Kraft 01.10.2026) regeln es ausdrücklich: 6.6.1 „Pflegebedürftige Kinder im Alter bis zu
  // 18 Monaten mit einer besonderen Bedarfskonstellation (Ziffer KF 4.1.B) … werden ebenfalls, auch wenn ihre Gesamtpunkte unter
  // 70 Punkten liegen, dem Pflegegrad 5 zugeordnet“; KF 4.1.B „bei Kindern altersunabhängig immer“. Geprüft 03.12.2026 -> eine Lesart.
  const besondersPg5 = !!eg.bedarfskonstellation && pg < 5;
  if (eg.bedarfskonstellation) pg = 5;
  return {
    pg, besondersPg5, bis18Monate, kind, summe, bereich,
    gewichtet: Object.fromEntries(Object.entries(viertel).map(([m, v]) => [m, v / 4])),
    m23: v23 / 4, gesamt: gesamtViertel / 4, m5
  };
}

// ---------------------------------------------------------------
// Antworten der geführten Selbsteinschätzung (Leistungsseite) -> Gutachten. Eigene Lesart der Fragen:
// - Alter: Jahre; unter 2 Jahren zählen die Monate, wenn angegeben.
// - Vorfrage je Bereich mit „Nein“ (oder unbeantwortet): alle Kriterien des Bereichs in der niedrigsten Kategorie.
// - Kinder bis 18 Monate: Bereiche 1, 2, 6 ohne Fragen; im Bereich 4 nur 4.K; die Frage nach der besonderen Bedarfskonstellation
//   kommt trotzdem. Sonst gehört die Frage zum Bereich 1 und zählt nur nach „Ja“ bei dessen Vorfrage.
// - Bereich 5: nur angekreuzte Punkte („Wobei hilft jemand?“) mit ihrer Häufigkeit; 5.16 als Kategorie.
// ---------------------------------------------------------------
// Alter in eigener Lesart (Fehlerart „Alter widersprüchlich/mehrdeutig“, 13.12.2026): Monate = Alter in Monaten insgesamt; passen sie nicht zu
// den Jahren oder fehlen sie bei 1 Jahr, ist das Alter offen – das Hauptergebnis ist dann das eines älteren Kindes (23 Monate), die Variante
// „bis 18 Monate“ steht in der App nur als „möglich“. 0 Jahre ohne Monate: sicher unter 18 Monaten.
function alterRef(jRoh, moRoh) {
  const leer = (x) => x === '' || x == null;
  const j = leer(jRoh) ? null : Math.floor(Number(jRoh)), mo = leer(moRoh) ? null : Math.max(0, Math.round(Number(moRoh)));
  if (j == null && mo == null) return null;
  if (j != null && j >= 2) return j * 12;
  if (j == null) return mo;
  if (mo == null) return j === 0 ? 0 : 23;
  return Math.floor(mo / 12) === j ? mo : 23;
}
function ausAntworten(a) {
  const monate = a.alterJahre === '' || a.alterJahre == null ? null : alterRef(a.alterJahre, a.alterMonate);
  const saeugling = monate != null && monate < 18;
  const ja = (m) => !!a.vor && a.vor[m] === true;
  const kategorie = {};
  for (const z of Object.keys(ANLAGE1)) {
    const m = Number(z.split('.')[0]);
    if (z === '5.16' || !ja(m)) continue;
    if (saeugling && m !== 3) continue;
    if (a.stufen && a.stufen[z] != null) kategorie[z] = a.stufen[z];
  }
  const m5 = {};
  if (ja(5)) for (const z of M5_GRUPPE_A.concat(M5_GRUPPE_B, Object.keys(M5_GRUPPE_C))) if (a.m5Hilfe && a.m5Hilfe[z] && a.m5 && a.m5[z]) m5[z] = a.m5[z];
  return {
    alterMonate: monate, kategorie,
    harnInkontinent: ja(4) && !!(a.inkontinenz && a.inkontinenz.harn), stuhlInkontinent: ja(4) && !!(a.inkontinenz && a.inkontinenz.stuhl),
    k4K: saeugling && ja(4) && a.k4K === true, m5, kat516: ja(5) && a.stufen ? a.stufen['5.16'] : null,
    bedarfskonstellation: a.bk === true && (saeugling || ja(1))
  };
}

// Gutachten in der Eingabeform von Pflege.rechne (stufen, m5 mit '5.16', inkontinenz, k4K, alterJahre/alterMonate, bedarfskonstellation)
// in eigener Lesart: Alter siehe alterRef
function ausGutachten(g) {
  const monate = alterRef(g.alterJahre, g.alterMonate);
  const m5 = Object.assign({}, g.m5 || {});
  const d = m5['5.16']; delete m5['5.16'];
  return { ab27: !!g.recht27, alterMonate: monate, kategorie: g.stufen || {}, harnInkontinent: !!(g.inkontinenz && g.inkontinenz.harn), stuhlInkontinent: !!(g.inkontinenz && g.inkontinenz.stuhl),
    k4K: !!g.k4K, m5, kat516: d, bedarfskonstellation: !!g.bedarfskonstellation };
}

// ---------------------------------------------------------------
// Leistungsbeträge 2026 in Euro (Gesetzestext, Beträge ab 1.1.2025, § 30 SGB XI: keine Anpassung 2026)
// null = bei diesem Pflegegrad keine Leistung (Pflegegrad 1: nur, was § 28a SGB XI nennt)
// ---------------------------------------------------------------
const BETRAEGE = {
  geld: { 1: null, 2: 347, 3: 599, 4: 800, 5: 990 }, //            § 37 Abs. 1 Satz 3 (je Kalendermonat)
  dienst: { 1: null, 2: 796, 3: 1497, 4: 1859, 5: 2299 }, //       § 36 Abs. 3 (bis zu, je Kalendermonat)
  tages: { 1: null, 2: 721, 3: 1357, 4: 1685, 5: 2085 }, //        § 41 Abs. 2 (bis zu, je Kalendermonat)
  verh: { 1: null, 2: 3539, 3: 3539, 4: 3539, 5: 3539 }, //        § 42a Abs. 1 (Gemeinsamer Jahresbetrag, mindestens Pflegegrad 2)
  entl: { 1: 131, 2: 131, 3: 131, 4: 131, 5: 131 }, //             § 45b Abs. 1 Satz 1 (bis zu, monatlich); § 28a Nr. 11
  hilfs: { 1: 42, 2: 42, 3: 42, 4: 42, 5: 42 }, //                 § 40 Abs. 2 Satz 1 (Verbrauchshilfsmittel, monatlich); § 28a Nr. 3
  umbau: { 1: 4180, 2: 4180, 3: 4180, 4: 4180, 5: 4180 }, //       § 40 Abs. 4 Satz 2 (je Maßnahme); § 28a Nr. 4
  wg: { 1: 224, 2: 224, 3: 224, 4: 224, 5: 224 }, //               § 45f Abs. 1 (Wohngruppenzuschlag, monatlich); § 28a Nr. 12
  heim: { 1: 131, 2: 805, 3: 1319, 4: 1855, 5: 2096 } //           § 43 Abs. 2 Satz 2 und Abs. 3 (Pflegegrad 1: Zuschuss); § 28a Nr. 7
};
// Ab 01.01.2027 (BR-Drs. 727/26): Entlastungsbetrag § 45b Abs. 1 je Kalendervierteljahr (Pflegegrad 1 nur Bestand, § 144 Abs. 8), kein Zuschuss im
// Heim bei Pflegegrad 1 (§ 43 Abs. 3 gestrichen); ab 01.01.2028 Pflegegeld § 37 Abs. 1 (Art. 2 Nr. 6a)
const BETRAEGE_27 = Object.assign({}, BETRAEGE, { entl: { 1: 393, 2: 393, 3: 393, 4: 393, 5: 393 }, heim: Object.assign({}, BETRAEGE.heim, { 1: null }) });
const BETRAEGE_28 = Object.assign({}, BETRAEGE_27, { geld: { 1: null, 2: 356, 3: 608, 4: 809, 5: 999 } });
const VERH_27 = { 2: 1100, 3: 1650, 4: 2375, 5: 3000 }; // Verhinderungspflege höchstens, § 39 Abs. 1 Satz 5
const EINHEIT = { geld: 'monat', dienst: 'monat', tages: 'monat', verh: 'jahr', entl: 'monat', hilfs: 'monat', umbau: 'mass', wg: 'monat', heim: 'monat' };

module.exports = { SPANNEN_27, BETRAEGE_27, BETRAEGE_28, VERH_27, ANLAGE1, ANLAGE2, ABS3, ABS7, M5_GRUPPE_A, M5_GRUPPE_B, M5_GRUPPE_C, BETRAEGE, EINHEIT, einstufen, ausAntworten, ausGutachten, modul5, punktbereich };
