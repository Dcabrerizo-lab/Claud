require('./stichtag-2026.js'); // Sollwerte 2026
// Abgleich Runde 2 (21.11.2026): Fälle aus amtlichen Rechenbeispielen, Merkblättern, Urteilen und Gesetzestexten
// (Bericht /ausgabe/abgleich2, Abschnitt 6) und Regressionstests zu den Befunden 10 bis 15 sowie Hinweis H3.
// Alle Fälle ohne Internet prüfbar. Quellen je Fall im Namen; Abrufdatum 21.11.2026, wenn nichts anderes steht.
'use strict';
const R = require('../src/rules.js');
const BGSA = require('../erweiterungen/bescheid-gsa.js');
const I18N = require('../dist/i18n-start.js');
const U = R.RULES, HEUTE = 2026.9;
let n = 0, f = 0;
const ok = (name, c, info) => { n++; if (!c) { f++; console.log('FAIL', name, info !== undefined ? JSON.stringify(info) : ''); } };
const ev = (inp) => R.evaluate(Object.assign({ heute: HEUTE, vermoegen: 0, bezug: {} }, inp));
const karte = (inp, id) => ev(inp).results.find((r) => r.id === id);
const betrag = (k) => { const t = k.tx.find((x) => /^schaetz\./.test(x[0])); return t ? t[1] : null; };
const par = (k, key) => { const t = k.tx.find((x) => x[0] === key); return t ? (t[1] || {}) : null; };
const nah = (a, b, tol) => Math.abs(a - b) <= (tol == null ? 0.011 : tol);

// ---------------------------------------------------------------- Grundsicherungsgeld (BA, FW § 12 SGB II, 01.07.2026, Rz. 12.36/12.37)
{
  const fam = (v) => karte({ adults: 2, kids: 1, kidsU6: 1, kidsAlter: true, einkommen: [], miete: 700, mietstufe: '3', gebJahr: 1989, vermoegen: v }, 'ggeld');
  ok('[mb2-ggeld] FW-12 Rz. 12.37: Familie, 45.000 € Vermögen -> zu hoch', fam(45000).hl === 'vermHoch');
  ok('[mb2-ggeld] Familie, 25.000 € (Freibeträge 10.000 + 10.000 + 5.000) -> frei', fam(25000).hl !== 'vermHoch');
  const allein = (jahr) => karte({ adults: 1, kids: 0, einkommen: [], miete: 450, mietstufe: '3', gebJahr: jahr, vermoegen: 9000 }, 'ggeld');
  ok('[mb2-ggeld] FW-12 Rz. 12.36: 9.000 € mit 29 zu hoch, mit 30 frei', allein(1997).hl === 'vermHoch' && allein(1996).hl !== 'vermHoch');
}

// ---------------------------------------------------------------- Wohngeld: VG Bayreuth 25.06.2025 (B 8 K 25.211), Miete 408,83 € davon Heizung 81,23 €
ok('[mb2-wohngeld] VG Bayreuth: zu berücksichtigende Miete 438,00 €', nah(R.wgMiete(2, 1, 408.83, 1, 81.23), 438));

// ---------------------------------------------------------------- Unterhaltsvorschuss (UVG-RL 12.12.2025)
{
  const inp = { adults: 1, kids: 1, kids14: 1, kidsAlter: true, kinder12: true, ausbildung: 'kindBetrieb', kindEink: 700, unterhaltFehlt: true, einkommen: [{ art: 'lohn', b: 1800, n: 1400, p: 1 }], miete: 600, mietstufe: '3', bezug: { kindergeld: true } };
  const h = R.derive(Object.assign({ heute: HEUTE }, inp));
  ok('[mb2-uvg] UVG-RL 2.5.4.4: Ausbildungsvergütung 700 € -> Anrechnung 248,75 €, Rest 145,25 €', nah(h.uvgKindAnr, 248.75) && nah(h.uvgEst, 145.25), [h.uvgKindAnr, h.uvgEst]);
  const w = (wechsel) => karte({ adults: 1, kids: 1, kidsAlter: true, unterhaltFehlt: true, uvgWechsel: wechsel, einkommen: [{ art: 'lohn', b: 1800, n: 1400, p: 1 }], miete: 700, mietstufe: '3', bezug: { kindergeld: true } }, 'uvg');
  ok('[mb2-uvg] UVG-RL 1.3.1: unter 40 % beim anderen Elternteil ja, ab 40 % nein', w(false).level === 'ja' && w(true).level === 'nein');
}

// ---------------------------------------------------------------- Grundsicherung im Alter (DRV „Die Grundsicherung: Hilfe für Rentner“, 5/2026)
{
  const k1 = karte({ adults: 1, kids: 0, einkommen: [{ art: 'rente', b: 325, n: 325, p: 1 }], miete: 535, heizkosten: 35, mietstufe: '4', gebJahr: 1958, mzG: true, gdb: '50' }, 'gsa');
  const b1 = BGSA.pruefe({ personen: [{ mzG: true, renteNetto: 325 }], miete: { tatsaechlich: 500, heizung: 35 }, bescheid: {} }, R);
  ok('[mb2-gsa] DRV S. 16 Gerda M.: App 870 €, Bescheid-Check 868,71 €', betrag(k1).a.eur === 870 && nah(b1.erwartet.zahlbetrag, 868.71), [betrag(k1), b1.erwartet]);
  const k2 = karte({ adults: 2, kids: 0, einkommen: [{ art: 'rente', b: 480, n: 480, p: 1 }, { art: 'rente', b: 765, n: 765, p: 2 }], miete: 516, heizkosten: 66, mietstufe: '2', gebJahr: 1958, erwerbsgemindert: true }, 'gsa');
  const b2 = BGSA.pruefe({ personen: [{ renteNetto: 480 }, { renteNetto: 765 }], miete: { tatsaechlich: 450, heizung: 66 }, bescheid: {} }, R);
  ok('[mb2-gsa] DRV S. 17 Paar: App 280 €, Bescheid-Check 283,00 €', betrag(k2).a.eur === 280 && nah(b2.erwartet.zahlbetrag, 283), [betrag(k2), b2.erwartet]);
  const k3 = karte({ adults: 1, kids: 0, einkommen: [{ art: 'rente', b: 870, n: 776, p: 1 }], miete: 595, heizkosten: 40, mietstufe: '4', gebJahr: 1955, grundrente33: true }, 'gsa');
  const b3 = BGSA.pruefe({ personen: [{ renteNetto: 776, renteBrutto: 870, grundrente33: true }], miete: { tatsaechlich: 555, heizung: 40 }, bescheid: {} }, R);
  ok('[mb2-gsa] DRV S. 18 Harald F.: App 660 €, Bescheid-Check 663,50 €', betrag(k3).a.eur === 660 && nah(b3.erwartet.zahlbetrag, 663.5), [betrag(k3), b3.erwartet]);
  // Befund 14: § 82a Abs. 1 SGB XII aus der Bruttorente. Bruttorente 600 €, netto 535 €: Freibetrag 100 + 30 % von 500 = 250 €;
  // Bedarf 563 + 595 = 1.158 €, Einkommen 535 − 250 = 285 € -> 873,00 €
  const k4 = karte({ adults: 1, kids: 0, einkommen: [{ art: 'rente', b: 600, n: 535, p: 1 }], miete: 595, heizkosten: 40, mietstufe: '4', gebJahr: 1955, grundrente33: true }, 'gsa');
  const b4 = BGSA.pruefe({ personen: [{ renteNetto: 535, renteBrutto: 600, grundrente33: true }], miete: { tatsaechlich: 555, heizung: 40 }, bescheid: {} }, R);
  ok('[mb2-gsa] Befund 14: Grundrente brutto 600 € -> 873,00 € (App 870 €)', betrag(k4).a.eur === 870 && nah(b4.erwartet.zahlbetrag, 873), [betrag(k4), b4.erwartet]);
  // Grenze: Freibetrag nie höher als die Netto-Rente selbst
  const k5 = karte({ adults: 1, kids: 0, einkommen: [{ art: 'rente', b: 120, n: 105, p: 1 }], miete: 500, heizkosten: 40, mietstufe: '4', gebJahr: 1955, grundrente33: true }, 'gsa');
  ok('[mb2-gsa] Befund 14: kleine Rente 120/105 € -> Rente zählt gar nicht (Bedarf 1.063 €)', betrag(k5).a.eur === 1060, betrag(k5));
}

// ---------------------------------------------------------------- Elterngeld (BMBFSFJ „Elterngeld und Elternzeit“, 10/2025)
{
  // Seit 21.11.2026 rechnet SoLo aus dem eingegebenen Netto das Elterngeld-Netto mit den Pauschalen nach § 2f BEEG (Befund E2). Die Broschüre
  // nennt das Elterngeld-Netto: Eingabe deshalb das Netto, aus dem SoLo genau dieses Elterngeld-Netto (+ 102,50 €) macht (Umkehrung per Halbierung).
  const nettoFuer = (egNetto, inp) => { let lo = 0, hi = egNetto * 1.2 + 100; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (R.egNettoAmtlich(R.derive(Object.assign({}, inp, { egVor: m })), m, false) < egNetto) lo = m; else hi = m; } return hi; };
  const egInp = (extra) => Object.assign({ adults: 1, baby: 'bald', art1: 'lohn', brutto: 2000, netto: 1500, kids: 0 }, extra || {});
  const eg = (v, extra) => karte(Object.assign(egInp(extra), { egVor: nettoFuer(v, egInp(extra)) }), 'elterngeld');
  const b = (k) => par(k, 'eg.ja').basis.eur;
  // Die Broschüre nennt das Elterngeld-Netto (700 / 2.500 / 2.000 €). Eingabe in SoLo plus 102,50 € (§ 2c Abs. 1 BEEG: 1.230 € / 12)
  ok('[mb2-eg] EG-Br 1.4.2: 802,50 € -> 574 €', nah(b(eg(802.5)), 574, 0.5));
  ok('[mb2-eg] EG-Br 2.2: 2.602,50 € -> 1.625 €', nah(b(eg(2602.5)), 1625, 0.5));
  ok('[mb2-eg] EG-Br 1.4.4: zwei Geschwister unter 6 -> 1.430 €', nah(b(eg(2102.5, { kids: 2, kidsU6: 2 })), 1430, 0.5));
}

// ---------------------------------------------------------------- Mutterschaftsgeld (Familienportal)
{
  const k = karte({ adults: 1, kids: 0, baby: 'bald', einkommen: [{ art: 'lohn', b: 2500, n: 1800, p: 1 }], miete: 600 }, 'mutter');
  const p = k.tx[0][1];
  ok('[mb2-mutter] 13 € am Tag, 210 € BAS, Fristen 6/8/12', k.level === 'ja' && p.tag.eur === 13 && p.bas.eur === 210 && p.vor === 6 && p.nach === 8 && p.nachLang === 12);
}

// ---------------------------------------------------------------- BAföG (bafög.de Beispiele; §§ 25, 29, 30 BAföG)
{
  // Die Beispiele nennen das Einkommen nach § 21 BAföG. Seit 21.11.2026 rechnet SoLo dieses Einkommen aus Brutto und Netto (Befund B1):
  // (Brutto − 102,50 €) − 22,3 % davon (höchstens 1.433,33 €) − Steuer (Brutto − Netto − Beiträge). Eingabe deshalb Brutto = 1,4 × Einkommen
  // und das Netto, bei dem genau dieses Einkommen herauskommt: Netto = Einkommen − Basis + Brutto − Beiträge.
  const el = (e21, extra) => {
    const inp = Object.assign({ adults: 2, kids: 0, young: 1, ausbildung: 'kind', miete: 900 }, extra || {});
    const b = e21 * 1.4, ein = b - 1230 / 12, basis = ein - Math.min(0.223 * ein, 17200 / 12);
    const sv = R.nettoLohn(b, R.lohnAnnahmen(R.derive(Object.assign({}, inp, { einkommen: [{ art: 'lohn', b, n: e21, p: 1 }] })), 1)).sv;
    return karte(Object.assign(inp, { einkommen: [{ art: 'lohn', b, n: e21 - basis + b - sv, p: 1 }] }), 'bafoeg');
  };
  // Betragsschätzung (unten): wie bisher mit Netto und Brutto = 1,4 × Netto (die Schätzung rechnet mit der Spanne Netto bis § 21)
  const elN = (netto, extra) => karte(Object.assign({ adults: 2, kids: 0, young: 1, ausbildung: 'kind', einkommen: [{ art: 'lohn', b: netto * 1.4, n: netto, p: 1 }], miete: 900 }, extra || {}), 'bafoeg');
  ok('[mb2-bafoeg] Alexa: 3.106,28 €, zwei Geschwister -> wahrscheinlich', el(3106.28, { kids: 2, kidsU6: 1 }).level === 'ja');
  ok('[mb2-bafoeg] Olga: 2.689,39 € -> möglich', el(2689.39).level === 'vielleicht');
  // Befund 10: § 25 Abs. 4 BAföG. 1.500 € über dem Freibetrag -> Anrechnung 750 €, 105 € bleiben -> nicht „eher nicht“
  ok('[mb2-bafoeg] Befund 10: 1.500 € über dem Freibetrag -> möglich', el(2540 + 1500).level === 'vielleicht', el(2540 + 1500).tx);
  // Grenze: 50 % von (Netto − 2.540) > 1.078,50 € (1.088 € minus Mindestbetrag 10 € mit Rundung, § 51 Abs. 3, 4) -> „eher nicht“ erst über 4.697 €
  ok('[mb2-bafoeg] Befund 10: Grenze 4.697 € (Paar, 1 Kind; 1.088 € − 9,50 €, § 51 Abs. 3, 4)', el(4697).level === 'vielleicht' && el(4698).level === 'nein', [el(4697).level, el(4698).level]);
  // Mit einem weiteren Kind: Freibetrag 3.310 €, frei 55 %: 1.078,50 / 0,45 = 2.396,67 € -> Grenze 5.706,67 €
  // Update BAföG-Betrag (21.11.2026): Das Geschwisterkind kann selbst in förderfähiger Ausbildung sein (App fragt das nicht). Dann kein
  // Freibetrag 770 € für es, kein 5 %-Zuschlag, Einkommen auf 2 geteilt (§ 11 Abs. 4, § 25 Abs. 3, 4 BAföG): (E − 2.540) × 50 % / 2 > 1.078,50
  // -> E > 2.540 + 4.314 = 6.854 €. „Eher nicht“ also erst über 6.854 € (über 5.706,67 € nur im Fall ohne Geschwister in Ausbildung).
  ok('[mb2-bafoeg] Befund 10: 5 % mehr frei je Kind mit Freibetrag; mit Geschwisterkind in Ausbildung Grenze 6.854 €', el(5707, { kids: 1 }).level === 'vielleicht' && el(6854, { kids: 1 }).level === 'vielleicht' && el(6855, { kids: 1 }).level === 'nein', [el(5707, { kids: 1 }).level, el(6854, { kids: 1 }).level, el(6855, { kids: 1 }).level]);
  // Befund 11: § 30 BAföG. Stefan: 14.500 € + Pkw 2.500 € -> 2.000 € über dem Freibetrag, 166,67 € im Monat weniger
  const st = karte({ adults: 1, kids: 0, ausbildung: 'ich', einkommen: [], wohnform: 'eltern', gebJahr: 2007, vermoegen: 14500, autoWert: 2500 }, 'bafoeg');
  const vt = par(st, 'bafoeg.vermTeil');
  ok('[mb2-bafoeg] Befund 11: Stefan 17.000 € -> möglich, etwa 167 € im Monat weniger', st.level === 'vielleicht' && vt && vt.verm.eur === 15000 && vt.monat.eur === 167, st.tx);
  const v = (verm, geb) => karte({ adults: 1, kids: 0, ausbildung: 'ich', einkommen: [], wohnform: 'eltern', gebJahr: geb || 2007, vermoegen: verm }, 'bafoeg');
  ok('[mb2-bafoeg] Befund 11: unter dem Freibetrag kein Hinweis', !par(v(15000), 'bafoeg.vermTeil') && v(15000).level === 'vielleicht');
  ok('[mb2-bafoeg] Befund 11: über 15.000 + 12 × (1.088 − 9,50) € -> eher nicht (§ 51 Abs. 4)', v(27943).level === 'nein' && v(27943).hl === 'vermHoch' && v(27942).level === 'vielleicht');
  ok('[mb2-bafoeg] Befund 11: ab 30 Freibetrag 45.000 € (§ 29 Abs. 1 Nr. 1)', par(v(50000, 1990), 'bafoeg.vermTeil').verm.eur === 45000 && v(58057, 1990).level === 'nein');
  ok('[mb2-bafoeg] Text vermTeil in allen Sprachen', Object.keys(I18N).every((l) => typeof I18N[l]['t.bafoeg.vermTeil'] === 'string' && I18N[l]['t.bafoeg.vermTeil'].includes('12')));
  // ---- Betragsschätzung (Update BAföG-Betrag, 21.11.2026). Erwartungen von Hand aus dem Gesetz (gesetze-im-internet.de/baf_g, Abruf 21.11.2026):
  // Bedarf Studium § 13: 475 € + 59 € (bei den Eltern) bzw. 380 € (nicht bei den Eltern); § 13a: + 0 € (familienversichert), 102 + 35 €,
  // ab 30 bis 185 + 48 €. Bedarfe 534 / 671 / 855 / 992 € = die Bedarfe des amtlichen Rechners (BAföG Digital, Abgleich 21.11.2026).
  const wohn = (k) => par(k, 'bafoeg.betragWohnen');
  const wv = (k) => { const w = wohn(k); return w ? [w.a.eur, w.b.eur, w.c.eur, w.d.eur] : null; };
  {
    // 1) Paar, nur das studierende Kind, Netto 2.400 € unter dem Freibetrag 2.540 € (§ 25 Abs. 1 Nr. 1): keine Anrechnung -> nur der Bedarf
    const k = elN(2400);
    ok('[bafoeg-betrag] Paar unter Freibetrag: 534–671 € bei den Eltern, 855–992 € sonst; Spanne 530 bis 1.000 €', k.level === 'ja' && JSON.stringify(wv(k)) === '[534,671,855,992]' && betrag(k).a.eur === 530 && betrag(k).b.eur === 1000, k.tx);
    // 2) Paar, Netto 3.540 €, Lohn ohne Brutto (Liste nur mit Netto): hi = Netto -> (3.540 − 2.540) × 50 % = 500 € Anrechnung;
    //    lo = 80 % × 3.540 − 80 = 2.752 € -> 106 € Anrechnung. Bei den Eltern 534 − 500 = 34 € bis 671 − 106 = 565 €; sonst 355 bis 886 €
    const k2 = karte({ adults: 2, kids: 0, young: 1, ausbildung: 'kind', einkommen: [{ art: 'lohn', n: 3540, b: '', p: 1 }], miete: 900 }, 'bafoeg');
    ok('[bafoeg-betrag] Paar, Netto 3.540 € ohne Brutto: 34–565 € / 355–886 €, Spanne 30 bis 890 €', JSON.stringify(wv(k2)) === '[34,565,355,886]' && betrag(k2).a.eur === 30 && betrag(k2).b.eur === 890, k2.tx);
    // 3) Alleinstehender Elternteil: Einkommen des anderen Elternteils unbekannt -> nur „bis etwa“ (untere Grenze 0)
    const k3 = karte({ adults: 1, kids: 0, young: 1, ausbildung: 'kind', einkommen: [{ art: 'lohn', b: 2000, n: 1500, p: 1 }], miete: 700 }, 'bafoeg');
    ok('[bafoeg-betrag] Elternteil allein: nur Höchstbetrag 1.000 € mit Hinweis', k3.tx.some((t) => t[0] === 'schaetz.bis' && t[1].b.eur === 1000) && !!par(k3, 'bafoeg.andererElternteil'), k3.tx);
    // 4) Geschwisterkind (kann in förderfähiger Ausbildung sein): Paar, Netto 2.900 € <= Freibetrag 2.540 + 770 = 3.310 €, aber ohne den
    //    Freibetrag des Geschwisterkinds (§ 25 Abs. 3) und geteilt auf 2 (§ 11 Abs. 4): (2.900 − 2.540) × 50 % / 2 = 90 € -> untere Grenze 534 − 90 = 444 €
    const k4 = elN(2900, { kids: 1 });
    ok('[bafoeg-betrag] Geschwisterkind evtl. in Ausbildung: untere Grenze 444 € (bei den Eltern)', k4.level === 'ja' && wv(k4)[0] === 444 && wv(k4)[3] === 992, k4.tx);
  }
  {
    // 5) Studierende selbst, 38 Jahre, allein, eigene Wohnung offen, Vermögen 46.000 €, kein Einkommen (amtlicher Fall Nr. 150: Anspruch 922 €,
    //    Bedarf 1.005 €). § 29: 45.000 € frei, § 30: 1.000 € / 12 = 83,33 €. KV ab 30: 137 bis 233 € (§ 13a), nicht familienversichert (ab 25).
    //    Bei den Eltern: 671 − 83,33 = 588 € bis 767 − 83,33 = 684 €; sonst 992 − 83,33 = 909 € bis 1.088 − 83,33 = 1.005 €. Amtlich 922 € liegt darin.
    const s = karte({ adults: 1, kids: 0, ausbildung: 'ich', einkommen: [], gebJahr: 1988, vermoegen: 46000 }, 'bafoeg');
    ok('[bafoeg-betrag] Ab 30, Vermögen 46.000 €: 588–684 € / 909–1.005 € (amtlich 922 €), Hinweis ab 30', JSON.stringify(wv(s)) === '[588,684,909,1005]' && betrag(s).a.eur === 580 && betrag(s).b.eur === 1010 && !!par(s, 'bafoeg.ab30') && par(s, 'bafoeg.vermTeil').monat.eur === 83, s.tx);
    // 6) Unter 30: Einkommen der Eltern zählt (§ 11 Abs. 3 Nr. 2 umgekehrt) -> nur Höchstbetrag 992 € -> „bis etwa 1.000 €“
    const u = karte({ adults: 1, kids: 0, ausbildung: 'ich', einkommen: [], gebJahr: 2004, vermoegen: 0 }, 'bafoeg');
    ok('[bafoeg-betrag] Unter 30: nur „bis etwa 1.000 €“', u.tx.some((t) => t[0] === 'schaetz.bis' && t[1].b.eur === 1000) && !!par(u, 'bafoeg.ich'), u.tx);
    // 7) § 29 Abs. 1 Nr. 2: 2.300 € nur für Ehe-/Lebenspartner. Ab 30, mit Partner ohne Einkommen, Vermögen 46.000 €: unter 47.300 € (kein
    //    vermTeil), aber über 45.000 € -> Hinweis vermEvtl, bis zu 83 € im Monat weniger; Bedarf mit Partner: familienversichert möglich (0 €)
    const p = karte({ adults: 2, kids: 0, ausbildung: 'ich', einkommen: [{ art: 'ohne', b: 0, p: 2 }], gebJahr: 1988, vermoegen: 46000 }, 'bafoeg');
    const pe = par(p, 'bafoeg.vermEvtl');
    ok('[bafoeg-betrag] § 29: 2.300 € nur mit Trauschein -> Hinweis bis 83 €, Spanne 534 − 83 bis 1.088', !par(p, 'bafoeg.vermTeil') && pe && pe.verm.eur === 45000 && pe.monat.eur === 83 && wv(p)[0] === 451 && wv(p)[3] === 1088, p.tx);
    // 8) Eigenes Einkommen § 23: Lohn 1.000 € brutto / 1.000 € netto (Werkstudent ohne Steuer): (1.000 − 102,50) × (1 − 0,223) = 697,36 €
    //    − 389 € Freibetrag = 308,36 € Anrechnung. Ab 30, kein Vermögen: sonst 992 − 308 = 684 € bis 1.088 − 308 = 780 €
    const w = karte({ adults: 1, kids: 0, ausbildung: 'ich', einkommen: [{ art: 'lohn', b: 1000, n: 1000, p: 1 }], gebJahr: 1988, vermoegen: 0 }, 'bafoeg');
    ok('[bafoeg-betrag] Eigenes Einkommen 1.000 €: Anrechnung 308 € -> 684 bis 780 € (eigene Wohnung)', wv(w)[2] === 684 && wv(w)[3] === 780, w.tx);
    // 8a) Prüfung 21.11.2026: § 11 Abs. 3 Nr. 2 stellt auf das Alter BEI BEGINN des Ausbildungsabschnitts ab. Wer heute 31 oder 36 ist, kann mit
    //    unter 30 begonnen haben -> Einkommen der Eltern zählt -> keine untere Grenze („bis etwa“). Erst ab 37 (und 40 bis 49) eine Spanne.
    const j31 = karte({ adults: 1, kids: 0, ausbildung: 'ich', einkommen: [], gebJahr: 1995, vermoegen: 0 }, 'bafoeg');
    const j36 = karte({ adults: 1, kids: 0, ausbildung: 'ich', einkommen: [], gebJahr: 1990, vermoegen: 0 }, 'bafoeg');
    const j37 = karte({ adults: 1, kids: 0, ausbildung: 'ich', einkommen: [], gebJahr: 1989, vermoegen: 0 }, 'bafoeg');
    const bis = (k) => k.tx.some((t) => t[0] === 'schaetz.bis' && t[1].b.eur === 1090);
    ok('[bafoeg-betrag] 31 und 36 Jahre: nur „bis etwa 1.090 €“ (Beginn vor 30 möglich), ab 37: 670 bis 1.090 €', bis(j31) && bis(j36) && wv(j31)[0] === 0 && !!par(j31, 'bafoeg.ab30') && betrag(j37).a.eur === 670 && betrag(j37).b.eur === 1090, [j31.tx, j36.tx, j37.tx]);
    ok('[bafoeg-alter] Text: unter 45 (§ 10 Abs. 3: 45. Lebensjahr noch nicht vollendet), nicht „höchstens 45“', /noch nicht 45 Jahre alt/.test(I18N.de['t.bafoeg.alter']) && !/höchstens 45/.test(I18N.de['t.bafoeg.alter']));
    // 9) Neue Texte in allen Sprachen, Platzhalter erhalten
    const neu = { 'bafoeg.betragWohnen': ['{a}', '{b}', '{c}', '{d}'], 'bafoeg.vermEvtl': ['{verm}', '{monat}'], 'bafoeg.schule': [], 'bafoeg.andererElternteil': [], 'bafoeg.kindHinweis': [], 'bafoeg.ab30': [] };
    ok('[bafoeg-betrag] neue Texte in allen Sprachen mit Platzhaltern', Object.keys(I18N).every((l) => Object.keys(neu).every((k) => typeof I18N[l]['t.' + k] === 'string' && neu[k].every((ph) => I18N[l]['t.' + k].includes(ph)))));
    ok('[bafoeg-betrag] vermTeil nennt 2.300 € nur für Ehe-/Lebenspartner und eigene Kinder (de)', /(2\.300 €|\{eur:2300\}) gibt es nur für Ehe- oder eingetragene Lebenspartner und für jedes eigene Kind/.test(I18N.de['t.bafoeg.vermTeil']));
  }
}

// ---------------------------------------------------------------- Pflege
ok('[mb2-pflege] Kombinationsleistung PG 3, Pflegedienst 1.092,81 € -> 161,73 €', nah(R.pflegeKombi(3, 1092.81), 161.73));

// ---------------------------------------------------------------- Hilfe zur Pflege, Blindenhilfe (§ 85 Abs. 1 SGB XII; BSG 30.04.2020, B 8 SO 1/19 R)
// Prüfung 21.11.2026: Heizkosten gehören zu den Aufwendungen für die Unterkunft (BSG-Leitsatz). Der erste Stand von Befund 15 („ohne Heizung“,
// nach dem Infoblatt Nr. 37 der Pflegestützpunkte Berlin) ist zurückgenommen; geblieben ist der aufgerundete Familienzuschlag (395 €).
{
  const hz = (o) => karte(Object.assign({ adults: 1, kids: 0, einkommen: [{ art: 'rente', b: 1700, n: 1500, p: 1 }], pflegegrad: '3', gebJahr: 1945 }, o), 'hzp');
  const g = (k) => k.tx[0][1].grenze.eur;
  ok('[mb2-hzp] allein, Unterkunft 500 € -> 2 × 563 + 500 = 1.626 €', g(hz({ miete: 500 })) === 1626, g(hz({ miete: 500 })));
  ok('[mb2-hzp] Befund 15: Ehepaar 2.021 € (Familienzuschlag 395 € aufgerundet, § 85 Abs. 1 Nr. 3)', g(hz({ adults: 2, miete: 500 })) === 2021, g(hz({ adults: 2, miete: 500 })));
  const k3 = hz({ miete: 600, heizkosten: 100, einkommen: [{ art: 'rente', b: 1900, n: 1680, p: 1 }] });
  ok('[mb2-hzp] BSG B 8 SO 1/19 R: Warmmiete 600 € davon Heizung 100 €, Netto 1.680 € -> Grenze 1.726 €, darunter', g(k3) === 1726 && k3.tx[0][0] === 'hzp.unter', k3.tx);
  ok('[mb2-hzp] Heizkosten-Angabe ändert die Grenze nicht', g(hz({ miete: 600 })) === 1726 && g(hz({ miete: 600, heizkosten: 250 })) === 1726);
  const k4 = hz({ miete: 600, heizkosten: 100, einkommen: [{ art: 'rente', b: 1960, n: 1727, p: 1 }] });
  ok('[mb2-hzp] 1 € über der Grenze -> Text „darüber“, weiter möglich', k4.tx[0][0] === 'hzp.ueber' && k4.level === 'vielleicht', k4.tx);
  const bl = karte({ adults: 1, kids: 0, einkommen: [{ art: 'rente', b: 1900, n: 1680, p: 1 }], miete: 600, heizkosten: 100, blind: 'blind', gdb: '100', gebJahr: 1960, bundesland: 'BY' }, 'blh');
  ok('[mb2-blh] Blindenhilfe: gleiche Grenze mit Heizung (1.726 €)', bl.tx[0][0] === 'blh.unter' && bl.tx[0][1].grenze.eur === 1726, bl.tx[0]);
  const v = (verm) => hz({ adults: 2, miete: 500, vermoegen: verm });
  ok('[mb2-hzp] Schonvermögen Ehepaar 20.000 €', v(20000).level === 'vielleicht' && v(20500).hl === 'vermHoch');
}

// ---------------------------------------------------------------- Blindengeld Bayern (ZBFS 7/2026; Art. 4 Abs. 1 BayBlindG)
{
  const bg = (pg, blind) => karte({ adults: 1, kids: 0, einkommen: [{ art: 'rente', b: 1100, n: 970, p: 1 }], miete: 500, blind: blind || 'blind', gdb: '100', gebJahr: 1960, bundesland: 'BY', pflegegrad: pg || '' }, 'blindengeld');
  ok('[mb2-blind] ohne Pflegegrad 809 €', bg('').tx[0][1].betrag.eur === 809);
  ok('[mb2-blind] PG 2: Rest 649,38 € / sehbehindert 83,08 €', par(bg('2'), 'blindengeld.pflege').rest.eur === 649.38 && par(bg('2', 'hoch'), 'blindengeld.pflege').rest.eur === 83.08);
  ['3', '4', '5'].forEach((pg) => {
    const p = par(bg(pg), 'blindengeld.pflege');
    ok('[mb2-blind] Befund 12: PG ' + pg + ' Kürzung 197,67 €, Rest 611,33 €', p.kuerz.eur === 197.67 && p.rest.eur === 611.33, p);
  });
  ok('[mb2-blind] Befund 12: sehbehindert PG 5 -> 242,70 − 197,67 = 45,03 €', par(bg('5', 'hoch'), 'blindengeld.pflege').rest.eur === 45.03);
}

// ---------------------------------------------------------------- Landespflegegeld (Art. 2 BayLPflGG) und Hinweis H3
{
  const l = (land, pg) => karte({ adults: 1, kids: 0, einkommen: [{ art: 'rente', b: 1200, n: 1060, p: 1 }], miete: 500, pflegegrad: pg || '2', gebJahr: 1945, bundesland: land }, 'lpg');
  ok('[mb2-lpg] PG 2 in Bayern 500 €, Hessen nein', l('BY').level === 'ja' && l('BY').tx[0][1].betrag.eur === 500 && l('HE').level === 'nein');
  ok('[mb2-lpg] H3: Auszahlung bis 31. Januar (Art. 2 Abs. 4 Satz 2) in allen Sprachen', Object.keys(I18N).every((x) => /31/.test(I18N[x]['t.lpg.antrag'])));
  // Prüfung 21.11.2026: keine feste Zusage („spätestens“), weil der Antrag noch bis 3 Monate nach Jahresende möglich ist (Art. 3 Abs. 1 Satz 1)
  ok('[mb2-lpg] H3: „in der Regel“ statt „spätestens“', /in der Regel bis zum 31\. Januar/.test(I18N.de['t.lpg.antrag']) && !/spätestens/.test(I18N.de['t.lpg.antrag']) && /usually/.test(I18N.en['t.lpg.antrag']) && !/at the latest/.test(I18N.en['t.lpg.antrag']));
}

// ---------------------------------------------------------------- Arbeitslosengeld, Krankengeld (Merkblatt 1 BA; § 153 SGB III; § 47 SGB V)
{
  const al = (extra) => karte(Object.assign({ adults: 1, kids: 0, art1: 'ohne', brutto: 0, netto: 0, miete: 600, arbeitSit: 'arbeitslos', algZeit: true, gebJahr: 1985 }, extra), 'alg1');
  ok('[mb2-alg] 16 Monate -> 8 Monate; 48 ab 58 -> 24', par(al({ algMonate: 16 }), 'alg1.dauer').m === 8 && par(al({ algMonate: 48, gebJahr: 1966 }), 'alg1.dauer').m === 24);
  // Befund 13: amtliches Beispiel Bemessungsentgelt 80 € am Tag, Steuerklasse III, Kind: 1.286,40 € im Monat muss in der Spanne liegen.
  // Prüfung 02.12.2026 (Fable): mit Tagesentgelt (Monatslohn x 12 / 365, § 151 SGB III) x 30 Tage (§ 154 SGB III): 80 € am Tag sind 2.433,33 € Monatslohn (80 x 365 / 12), nicht 2.400 €.
  const sp = betrag(al({ algMonate: 12, lohnVorher: 2433.33, adults: 2, kids: 1, kidsAlter: true }));
  ok('[mb2-alg] Befund 13: Merkblatt 1 Abschnitt 4: 1.286,40 € in der Spanne', sp && sp.a.eur <= 1286.4 && sp.b.eur >= 1286.4, sp);
  // Fester Anker (Prüfung 21.11.2026): bei 2.400 € fällt in Steuerklasse III keine Lohnsteuer an -> oben genau 2.400 × 80 % × 67 % = 1.286,40 -> 1.290 €;
  // ohne Kind 2.400 × 80 % × 60 % = 1.152 -> aufgerundet 1.160 € (obere Grenze seit 02.12.2026 aufgerundet). Unten seit 02.12.2026 Steuerklasse V (§ 153 Abs. 2 SGB III; Verkaufsreife-Prüfung):
  // Leistungsentgelt 1.481,84 € × 67 % = 992,83 -> abgerundet 990 € (vorher 60 % vom Brutto: 960 €).
  ok('[mb2-alg] Befund 13: 80 € am Tag (2.433,33 €) -> genau 990 bis 1.290 € (mit Kind), oben 1.160 € (ohne Kind)', sp.a.eur === 990 && sp.b.eur === 1290 && betrag(al({ algMonate: 12, lohnVorher: 2433.33 })).b.eur === 1160, sp);
  ok('[mb2-alg] Sozialversicherungspauschale 20 % (§ 153 Abs. 1 Satz 2 Nr. 1 SGB III)', U.alg.svPausch === 0.2);
  // Obere Grenze nie über 80 % (ohne Lohnsteuer) und bei hohem Lohn unter 80 % (Lohnsteuer Klasse III)
  const hoch = betrag(al({ algMonate: 12, lohnVorher: 8000, kids: 1 }));
  // Seit 02.12.2026 oben genau Steuerklasse III (vorher mindestens 72 % vom Brutto): 8.000 × 80 % − Lohnsteuer III = 5.233,84 € × 67 % = 3.506,67 -> 3.510 €; mit Tagesentgelt x 30 (Prüfung 02.12.2026, Fable): 3.468,90 € -> 3.470 €
  ok('[mb2-alg] Befund 13: 8.000 € brutto, Kind: oben unter 67 % × 80 % (Lohnsteuer III abgezogen)', hoch.b.eur < 0.67 * 0.8 * 8000 - 100 && hoch.b.eur === 3470, hoch);
  const kg = betrag(karte({ adults: 1, kids: 1, kidsAlter: true, art1: 'lohn', brutto: 3000, netto: 2100, miete: 700, arbeitSit: 'krank', krankWochen: 'laeuft', lohnVorher: 3000, gebJahr: 1966 }, 'krankengeld'));
  ok('[mb2-krank] § 47 Abs. 1 SGB V zu Fuß: brutto 3.000 €, netto 2.100 € -> 90 % netto 1.890 € minus Beiträge = rund 1.655 € in der Spanne', kg.a.eur <= 1655.7 && kg.b.eur >= 1655.7, kg);
  const kg2 = betrag(karte({ adults: 2, kids: 1, kidsAlter: true, art1: 'lohn', brutto: 2400, netto: 1900, miete: 700, arbeitSit: 'krank', krankWochen: 'laeuft', lohnVorher: 2400, gebJahr: 1980 }, 'krankengeld'));
  // Steuerklasse III, 2.400 €: Netto rund 1.890 €; 90 % = 1.700 € > 70 % brutto 1.680 € -> 1.680 × 0,875 = 1.470 €
  ok('[mb2-krank] Befund 13: 2.400 € Steuerklasse III -> 1.470 € in der Spanne', kg2.a.eur <= 1470 && kg2.b.eur >= 1470, kg2);
  ok('[mb2-krank] Höchstbetrag 135,63 € am Tag', (U.krank.bbg / 30 * 0.7).toFixed(2) === '135.63');
}

// ---------------------------------------------------------------- Rente für schwerbehinderte Menschen (DRV-KBS 20.04.2026)
{
  const sr = (j) => par(karte({ adults: 1, kids: 0, einkommen: [{ art: 'lohn', b: 2500, n: 1800, p: 1 }], miete: 600, gdb: '50', gebJahr: j }, 'srente'), 'srente.alter2');
  const a = sr(1964), b = sr(1960), c = sr(1963);
  ok('[mb2-srente] 1964: 65+0 / 62+0; 1960: 64+4 / 61+4; 1963: 64+10 / 61+10', a.fj === 65 && a.fm === 0 && a.gj === 62 && b.fj === 64 && b.fm === 4 && b.gj === 61 && b.gm === 4 && c.fm === 10 && c.gm === 10);
}

// ---------------------------------------------------------------- Pauschbetrag (§ 33b EStG)
{
  const P = U.beh.pausch;
  ok('[mb2-pausch] 384 / 620 / 860 / 1.140 / 2.840 / 7.400 €', P[20] === 384 && P[30] === 620 && P[40] === 860 && P[50] === 1140 && P[100] === 2840 && P.H === 7400);
}

console.log(f ? `\n${f} von ${n} Prüfungen fehlgeschlagen (Abgleich 2)` : `Abgleich 2 (Musterbescheide und amtliche Beispiele): alle ${n} Prüfungen bestanden`);
process.exit(f ? 1 : 0);
