// Bescheid-Check Kinderzuschlag – Erweiterung, nicht Teil der App 1.2.0
// Vergleicht den Bescheid der Familienkasse mit der Rechnung nach § 6a BKGG, mit denselben Werten und demselben Rechenweg wie die App
// (src/rules.js: Regelbedarfe, Wohnkostenanteil der Eltern nach DA-KiZ, Freibetrag § 11b SGB II, 45 % Anrechnung, Höchstbetrag Rules.kizMax).
// Rechtsgrundlagen: § 6a BKGG (Abs. 2 Höchstbetrag, Abs. 3 Einkommen des Kindes, Abs. 5 Bedarf der Eltern, Abs. 6 Anrechnung, Abs. 8 Bemessungszeitraum).
const BescheidKiZ = (function () {
  'use strict';
  const TOL = 1;
  const z = (x) => (Number.isFinite(+x) ? +x : 0);
  const c2 = (x) => Math.round(x * 100) / 100;
  // Minijob-Grenze für den Lohn der Kinder (§ 6a Abs. 3 BKGG mit § 11b Abs. 2b SGB II, § 8 Abs. 1a SGB IV; DA-KiZ Stand 20.02.2026 C.2.2.1
  // Abs. 3 Satz 9: 603 € seit 1.1.2026; ab 1.1.2027 633 €, Fünfte Mindestlohnanpassungsverordnung vom 5.11.2025, BGBl. 2025 I Nr. 268).
  // Maßgeblich ist nicht der Tag der Prüfung: Die Familienkasse rechnet mit dem Durchschnitt des Einkommens aus den sechs Monaten VOR dem
  // Bewilligungszeitraum (§ 6a Abs. 8 Satz 1 BKGG, https://www.gesetze-im-internet.de/bkgg_1996/__6a.html, Abruf 3.12.2026). Den Beginn fragt
  // SoLo nicht ab, deshalb vorsichtig nach dem Datum des Bescheids (f.datum JJJJ-MM-TT; sonst f.heute als Jahr mit Monatsbruchteil; sonst jetzt):
  //  - Bescheid bis Januar 2027: alle sechs Monate liegen in 2026 -> 603 €
  //  - Bescheid Februar bis Dezember 2027: Monate aus 2026 und 2027 möglich -> Spanne 603 bis 633 € (gerechnet wird mit 603 €; ein Bescheid
  //    bis zum Ergebnis mit 633 € gilt als „passt“, nie als Fehler)
  //  - Bescheid ab 2028: 633 €
  const tag = (f) => {
    const d = /^(\d{4})-(\d{2})/.exec(String((f && f.datum) || '')), jetzt = new Date();
    return d ? +d[1] + (+d[2] - 1) / 12 : f && f.heute != null ? +f.heute : jetzt.getFullYear() + jetzt.getMonth() / 12;
  };
  const minijobSpanne = (f, R) => {
    const t = tag(f);
    if (!(t >= 2027 + 1 / 12 - 1e-6)) return { von: R.minijob, bis: R.minijob };
    return t < 2028 ? { von: R.minijob, bis: R.minijob2027 } : { von: R.minijob2027, bis: R.minijob2027 };
  };

  // Höchstbetrag je Kind: 297 € bis Dezember 2026, 304 € ab Januar 2027 (Rules.kizMax). Eine Änderung gilt auch im laufenden Zeitraum (§ 6a Abs. 7 Satz 3 BKGG): Antrag im Dezember → Dezember
  // 297 €, ab Januar 304 €. Entschieden wird nach den Monaten im Bescheid (f.zeit = { von, bis }, aus dem Brief gelesen), nie nach seinem Datum: nur Monate ab Januar 2027 → 304 €, 297 € ist zu
  // wenig; auch Monate aus 2026 → beide Beträge sind richtig, auch wenn der Bescheid erst später kommt. Steht der Zeitraum nicht fest (offen), sind beide nur möglich: „bitte prüfen“, nie „passt“.
  // Vor Dezember 2026 kann kein Zeitraum erst im Januar beginnen (Antrag frühestens im letzten Monat davor, § 6a Abs. 7 Satz 2)
  // Auswahl „Für welche Monate gilt der Bescheid?“ (aus dem Brief vorgeschlagen oder selbst gewählt) → Zeitraum für maxSpanne; leer = nicht bekannt
  const zeitAus = (w) => ({ 2026: { von: '2026-07-01', bis: '2026-12-31' }, beide: { von: '2026-12-01', bis: '2027-05-31' }, 2027: { von: '2027-01-01', bis: '2027-06-30' } }[w] || null);
  const maxSpanne = (f, Rules) => {
    const alt = Rules.kizMax(2026.5), neu = Rules.kizMax(2027), t = tag(f), m = (d) => { const x = /^(\d{4})-(\d{2})/.exec(String(d || '')); return x ? +x[1] + (+x[2] - 1) / 12 : null; }, z0 = f && f.zeit, von = m(z0 && z0.von), bis = z0 && m(z0.bis) != null ? m(z0.bis) : von == null ? null : von + 5 / 12;
    if (von != null) return von >= 2027 - 1e-6 ? { von: Rules.kizMax(von), bis: Rules.kizMax(von) } : { von: alt, bis: bis >= 2027 - 1e-6 ? neu : alt };
    return t < 2026.5 - 1e-6 ? { von: alt, bis: alt } : t >= 2028 ? { von: Rules.kizMax(t), bis: Rules.kizMax(t) } : { von: alt, bis: neu, offen: t >= 2026 + 11 / 12 - 1e-6 };
  };

  // f = { eltern: [{brutto, netto, sonstiges}], kinder: [{alter, unterhalt, eigenes}], wohnkosten (Miete + Heizung im Monat) }
  function rechne(f, Rules) {
    const R = Rules.RULES;
    const eltern = (f.eltern || []).filter(Boolean).slice(0, 2), kinder = (f.kinder || []).filter((k) => k && +k.alter < 25);
    const ad = Math.max(1, eltern.length), nk = kinder.length;
    const regel = ad === 2 ? 2 * R.regelbedarf.partner : R.regelbedarf.alleinstehend;
    // Mehrbedarf Alleinerziehende (§ 21 Abs. 3 SGB II) gehört zum Bedarf des Elternteils
    let mehrAE = 0;
    const minderj = kinder.filter((k) => +k.alter < 18);
    if (ad === 1 && minderj.length) {
      let p = R.mehr.aeJeKind * minderj.length;
      const u7 = minderj.filter((k) => +k.alter < 7).length, u16 = minderj.filter((k) => +k.alter < 16).length;
      if (u7 >= 1 || (u16 >= 2 && u16 <= 3)) p = Math.max(p, R.mehr.ae36);
      mehrAE = c2(Math.min(p, R.mehr.aeMax) * R.regelbedarf.alleinstehend / (f.wechselHalb ? 2 : 1)); // Kind zum Teil beim anderen Elternteil, wie bescheid-sgb2.js
    }
    const anteil = Rules.kizWohnanteil(ad, nk);
    const wohnEltern = c2(z(f.wohnkosten) * anteil);
    const bedarf = c2(regel + mehrAE + wohnEltern);
    // Einkommen der Eltern wie beim Grundsicherungsgeld (§ 11b Abs. 3 SGB II: Freibetrag bis 1.500 € nur mit minderjährigem Kind; Test [r9-kiz18])
    // Arbeitseinkommen und anderes Einkommen (Rente, ALG I, Krankengeld, Elterngeld) getrennt: § 6a Abs. 6 BKGG
    let arbeit = 0, anderes = 0, brutto = 0;
    for (const e of eltern) {
      const b = z(e.brutto), n = z(e.netto), s = z(e.sonstiges);
      brutto += b + s;
      if (b > 0 || n > 0) arbeit += Math.max(0, n - Rules.sgb2Freibetrag(b, minderj.length > 0));
      if (s > 0) anderes += Math.max(0, s - (b > 0 ? 0 : 30));
    }
    const einkEltern = c2(arbeit + anderes);
    const ueber = c2(Math.max(0, einkEltern - bedarf));
    // Vorrang: Überschreitung gilt als durch Arbeit verursacht (45 %), außer das andere Einkommen übersteigt den Bedarf schon allein (dann voll)
    const minderung = c2(anderes > bedarf ? anderes - bedarf + R.kiz.anrechnung * arbeit : R.kiz.anrechnung * ueber);
    // Minijob-Grenze nach dem Bemessungszeitraum (siehe minijobSpanne): gerechnet wird mit der kleineren Grenze (kleinerer Kinderzuschlag),
    // kizBis ist das Ergebnis mit der größeren Grenze
    const mjS = minijobSpanne(f, R), minijob = mjS.von, mxS = maxSpanne(f, Rules);
    const jeKindMit = (mj, mx) => kinder.map((k) => { const anr = z(k.unterhalt) + Math.max(0, z(k.eigenes) - mj); return c2(Math.max(0, mx - R.kiz.anrechnung * anr) / (f.wechselHalb === true ? 2 : 1)); }); // ggf. nur anteilig (DA-KiZ C.4.1 Abs. 3)
    const jeKind = jeKindMit(minijob, mxS.von);
    const summeKinder = c2(jeKind.reduce((s, x) => s + x, 0));
    const kiz = c2(Math.max(0, summeKinder - minderung));
    const bis = (mj, mx) => c2(Math.max(0, jeKindMit(mj, mx).reduce((s, x) => s + x, 0) - minderung)), kizBisLohn = bis(mjS.bis, mxS.von), kizBis = bis(mjS.bis, mxS.bis);
    const minEink = ad === 2 ? R.kiz.minPaar : R.kiz.minAlleinerziehend;
    return { eltern: ad, kinder: nk, regel, mehrAE, wohnanteil: anteil, wohnEltern, bedarf, einkEltern, arbeit: c2(arbeit), anderes: c2(anderes), minderung, ueber, jeKind, summeKinder, kiz, kizBis, kizBisLohn, minijob, minijobBis: mjS.bis, mindestOk: brutto >= minEink, minEink, max: mxS.von, maxBis: mxS.bis, maxOffen: !!mxS.offen };
  }

  // e = { ...f, bescheid: { bedarf, einkommen, kiz, wohnkosten } } (Monat; kiz = Kinderzuschlag aller Kinder zusammen)
  // Fehlerart „Wert nach heute statt nach Bescheidzeitraum“ (Fable-Nachprüfung PR #366): SoLo kennt die Jahreswerte (Minijob-Grenze, Kindergeld,
  // Regelbedarfe, Wohngeld-Tabellen …) sicher nur für Bescheide von Februar 2026 bis Dezember 2027 (Bescheide können Monate davor oder danach
  // rückwirkend festsetzen). Liegt das Datum des Bescheids außerhalb, gibt es keine sichere Abweichung: zu wenig/zu viel wird „bitte prüfen“.
  function zeitUnsicher(datum) {
    const d = /^(\d{4})-(\d{2})/.exec(String(datum || '')); if (!d) return false;
    const t = +d[1] + (+d[2] - 1) / 12; return t < 2026 + 1 / 12 - 1e-6 || t >= 2028;
  }
  function zeitVorbehalt(res, datum) {
    if (!zeitUnsicher(datum)) return res;
    res.posten.forEach((p) => { if (p.wirkung === 'zuWenig' || p.wirkung === 'zuViel') Object.assign(p, { wirkung: 'pruefen', grund: null, frageRs: 'jahr', fragen: ['Welche Beträge galten im Zeitraum des Bescheids? SoLo kennt sie sicher nur für Bescheide von Februar 2026 bis Dezember 2027.'] }); });
    res.zuWenigImMonat = 0; res.gruende = res.posten.filter((p) => (p.wirkung === 'zuWenig' || p.wirkung === 'pruefen') && (p.grund || p.tKey)); res.jahrUnsicher = true;
    return res;
  }
  const euro = (x) => Math.round(c2(x));
  function pruefe(e, Rules) {
    const r = rechne(e, Rules), b = e.bescheid || {};
    const leer = (v) => v == null || v === '';
    const posten = [];
    if (!leer(b.bedarf)) {
      const diff = c2(r.bedarf - z(b.bedarf)), w = Math.abs(diff) <= TOL ? 'passt' : diff > 0 ? 'zuWenig' : 'zuViel';
      posten.push({ key: 'bedarf', name: 'Bedarf der Eltern', erwartet: r.bedarf, bescheid: z(b.bedarf), diff, wirkung: w, recht: '§ 6a Abs. 5 BKGG',
        grund: w === 'zuWenig' ? `Der Bedarf der Eltern besteht aus den Regelbedarfen (${eur(r.regel)})${r.mehrAE ? `, dem Mehrbedarf für Alleinerziehende (${eur(r.mehrAE)})` : ''} und dem Wohnkostenanteil der Eltern (${Math.round(r.wohnanteil * 100)} % von ${eur(z(e.wohnkosten))} = ${eur(r.wohnEltern)}). Zusammen ${eur(r.bedarf)}, im Bescheid nur ${eur(z(b.bedarf))}.` : null });
    }
    // Eigene Wohnkosten (Miete mit Heizung) gegen die im Bescheid angesetzten (b.wohnkosten); die eigene Angabe kommt nie aus dem Bescheid
    // (Prozesstest 13.12.2026). Prüffragen an die Beratung in „fragen“, nicht im Grund.
    if (!leer(b.wohnkosten) && z(e.wohnkosten) > 0) {
      const diff = c2(z(e.wohnkosten) - z(b.wohnkosten)), w = Math.abs(diff) <= TOL ? 'passt' : diff > 0 ? 'pruefen' : 'zuViel';
      posten.push({ key: 'wohn', name: 'Wohnkosten (Miete mit Heizung)', erwartet: c2(z(e.wohnkosten)), bescheid: z(b.wohnkosten), diff, wirkung: w, recht: '§ 6a Abs. 5 BKGG', eigen: true,
        grund: w === 'pruefen' ? `Im Bescheid sind Wohnkosten von ${eur(z(b.wohnkosten))} berücksichtigt. Die tatsächlichen Wohnkosten (Miete mit Heizung) betragen ${eur(z(e.wohnkosten))}. Davon hängt der Wohnkostenanteil im Bedarf der Eltern ab (§ 6a Abs. 5 BKGG).` : null,
        fragen: w === 'pruefen' ? ['Liegen der Familienkasse Mietvertrag und Nachweis der Heizkosten vor?', 'Hat die Familienkasse die Wohnkosten auf einen angemessenen Betrag begrenzt, und ist das nachvollziehbar begründet?'] : null });
    }
    if (!leer(b.einkommen)) {
      const diff = c2(z(b.einkommen) - r.einkEltern), w = Math.abs(diff) <= TOL ? 'passt' : diff > 0 ? 'zuWenig' : 'zuViel';
      posten.push({ key: 'einkommen', name: 'Einkommen der Eltern', erwartet: r.einkEltern, bescheid: z(b.einkommen), diff, wirkung: w, recht: '§ 6a Abs. 6 BKGG, § 11b SGB II',
        grund: w === 'zuWenig' ? `${(e.eltern || []).some((x) => x && z(x.netto) > 0) ? 'Vom Nettolohn ist der Freibetrag für Erwerbstätige abzuziehen (bis zu 348 € bzw. 378 € mit minderjährigem Kind, je Elternteil). ' : ''}Anzurechnen sind ${eur(r.einkEltern)}, im Bescheid ${eur(z(b.einkommen))}.` : null });
    }
    if (!leer(b.kiz)) {
      // Liegt der Bescheid zwischen dem Ergebnis mit 603 € und dem mit 633 € Minijob-Grenze (Übergang 2027), ist das kein Fehler
      // Ausgezahlt wird auf volle Euro gerundet, unter 50 Cent nach unten, sonst nach oben (§ 11 Abs. 2 BKGG, https://www.gesetze-im-internet.de/bkgg_1996/__11.html,
      // abgerufen 21.12.2026; Paket 1, Punkt 6, Test [p1-kiz-rund]): Vergleich und Anzeige mit dem gerundeten Betrag für alle Kinder (rechne() bleibt genau)
      const kizE = euro(r.kiz), diff = c2(kizE - z(b.kiz)), w = Math.abs(diff) <= TOL || (diff < 0 && z(b.kiz) <= euro(r.kizBis) + TOL) ? 'passt' : diff > 0 ? 'zuWenig' : 'zuViel';
      posten.push({ key: 'kiz', name: 'Kinderzuschlag im Monat (alle Kinder)', erwartet: kizE, bescheid: z(b.kiz), diff, wirkung: w, recht: '§ 6a Abs. 2, 3, 6 BKGG',
        grund: w === 'zuWenig' && !posten.some((p) => p.grund) ? `Nach der Rechnung stehen ${eur(kizE)} im Monat zu (höchstens ${eur(r.max)} je Kind, gemindert um 45 % des Einkommens der Kinder und um ${eur(r.minderung)} wegen des Elterneinkommens über dem Bedarf von ${eur(r.bedarf)}: Arbeitseinkommen zählt dabei zu 45 %, anderes Einkommen voll). Bewilligt sind ${eur(z(b.kiz))}.` : null });
    }
    // Zeitraum nicht bekannt: Beträge zwischen altem und neuem Höchstbetrag sind möglich, aber nicht sicher richtig
    const kzM = posten.find((p) => p.key === 'kiz');
    if (kzM && kzM.wirkung === 'passt' && r.maxOffen && euro(r.kizBis) > euro(r.kiz)) Object.assign(kzM, { wirkung: 'pruefen', erwartetAlt: euro(r.kizBis), grund: null, frageRs: 'kizmax', fragen: [`Für welche Monate gilt der Bescheid? Bis Dezember 2026 sind es höchstens ${eur(r.max)} je Kind, ab Januar 2027 ${eur(r.maxBis)}.`] });
    // Ohne das angerechnete Einkommen aus dem Bescheid (Seite 1 nennt nur den Betrag) ist zu wenig nicht sicher: Die Familienkasse rechnet mit dem
    // Durchschnitt der sechs Monate vor der Bewilligung (§ 6a Abs. 8 BKGG), SoLo mit dem Einkommen von heute. Test [r9-kizseite1]
    const kz = posten.find((p) => p.key === 'kiz');
    if (kz && leer(b.einkommen) && kz.wirkung === 'zuWenig') Object.assign(kz, { wirkung: 'pruefen', grund: null, frageRs: 'kizeink', fragen: ['Welches Einkommen hat die Familienkasse angerechnet (Durchschnitt der sechs Monate vor der Bewilligung, § 6a Abs. 8 BKGG)? Der Betrag steht in der Berechnung im Bescheid.'] });
    const hinweise = [];
    if (!r.mindestOk) hinweise.push(`Die Eltern brauchen mindestens ${eur(r.minEink)} Bruttoeinkommen im Monat (Mindesteinkommensgrenze). Darunter gibt es keinen Kinderzuschlag.`);
    const k = posten.find((p) => p.key === 'kiz');
    // Unterhalt und Unterhaltsvorschuss der Kinder ohne Abzüge, außer 30 € Versicherungspauschale, wenn das Kind versichert ist (DA-KiZ Stand
    // 20.02.2026 C.2.2.1 Abs. 3 Satz 3, https://www.arbeitsagentur.de/datei/fw-bkgg_ba023130.pdf; § 6 Abs. 1 Nr. 2 Grundsicherungsgeld-Verordnung,
    // früher Bürgergeld-V, https://www.gesetze-im-internet.de/algiiv_2008/__6.html; Abruf 21.11.2026). SoLo zieht sie nicht ab; bewilligt die
    // Familienkasse etwas mehr, kann das der Grund sein (45 % von 30 € = 13,50 € je Kind mit Unterhalt).
    const R = Rules.RULES;
    const mitUh = (e.kinder || []).filter((x) => x && z(x.unterhalt) > 0).length;
    if (k && k.wirkung === 'zuViel' && mitUh) hinweise.push(`Hat ein Kind eine eigene Versicherung (zum Beispiel Haftpflicht), zieht die Familienkasse von seinem Unterhalt vorher 30 € im Monat ab. Dann kann ein um bis zu ${eur(R.kiz.anrechnung * R.versPauschale * mitUh)} höherer Kinderzuschlag herauskommen.`);
    // Lohn der Kinder: Die Familienkasse zieht außer der Minijob-Grenze (2026: 603 €, ab 2027: 633 €) noch einen Freibetrag ab (§ 11b Abs. 3 SGB II ohne die erste
    // Stufe, höchstens 164 €; DA-KiZ C.2.2.1 Abs. 3 Satz 9-11). SoLo zieht nur die Minijob-Grenze ab (45 % von 164 € = 73,80 € je Kind mit Lohn).
    const mj = r.minijob;
    const mitLohn = (e.kinder || []).filter((x) => x && z(x.eigenes) > mj).length;
    if (r.minijobBis > r.minijob && mitLohn) hinweise.push(`Lohn der Kinder: Bis Dezember 2026 bleiben ${eur(r.minijob)} im Monat frei, seit Januar 2027 sind es ${eur(r.minijobBis)}. Die Familienkasse rechnet mit den sechs Monaten vor dem Beginn der Bewilligung. Diese Rechnung nimmt vorsichtig ${eur(r.minijob)}. Deshalb kann der Kinderzuschlag bis zu ${eur(euro(r.kizBisLohn))} betragen.`);
    // Höchstbetrag wechselt zum 1. Januar 2027, auch mitten im Bewilligungszeitraum (§ 6a Abs. 7 Satz 3 BKGG)
    if (r.maxBis > r.max && k && r.kiz > 0) hinweise.push(`Der Höchstbetrag je Kind ist bis Dezember 2026 ${eur(r.max)}. Für Monate ab Januar 2027 müssen es ${eur(r.maxBis)} sein; nach dieser Rechnung sind das bis zu ${eur(euro(r.kizBis))} im Monat. Bei älteren Bescheiden kommt dafür ein Änderungsbescheid. Kommt keiner, frag nach.`);
    const lohnFrei = Rules.sgb2Freibetrag(1200, false) - Rules.sgb2Freibetrag(520, false);
    if (k && k.wirkung === 'zuViel' && mitLohn) hinweise.push(`Verdient ein Kind eigenes Geld (zum Beispiel in der Ausbildung), zieht die Familienkasse außer ${eur(mj)} noch einen Freibetrag ab (bis zu ${eur(lohnFrei)}). Dann kann ein um bis zu ${eur(R.kiz.anrechnung * lohnFrei * mitLohn)} höherer Kinderzuschlag herauskommen.`);
    return zeitVorbehalt({ rechnung: r, posten, hinweise, gruende: posten.filter((p) => p.grund), zuWenigImMonat: k && k.wirkung === 'zuWenig' ? k.diff : 0,
      grenzen: 'Die Familienkasse rechnet mit dem Durchschnitt der sechs Monate vor Beginn des Bewilligungszeitraums (§ 6a Abs. 8 BKGG). Er steht im Bescheid und beginnt meist mit dem Monat, in dem du den Antrag gestellt hast (§ 6a Abs. 7 BKGG). Bitte diese Beträge eintragen. Nicht geprüft: Vermögen, Mehrbedarfe außer Alleinerziehenden, Selbständige, Wohngeld als Einkommen, Bildung und Teilhabe.' }, e.datum);
  }
  var EUR = null; // Formatierer einmal anlegen (toLocaleString legt bei jedem Aufruf einen neuen an; Leistungs-Benchmark 01.12.2026)
  function eur(x) { return (EUR || (EUR = new Intl.NumberFormat('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }))).format(Math.round(x * 100) / 100) + ' €'; }
  return { rechne, euro, pruefe, zeitAus };
})();
if (typeof module !== 'undefined') module.exports = BescheidKiZ;
