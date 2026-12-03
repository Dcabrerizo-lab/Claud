// Bescheid-Check Kinderzuschlag – Erweiterung, nicht Teil der App 1.2.0
// Vergleicht den Bescheid der Familienkasse mit der Rechnung nach § 6a BKGG, mit denselben Werten und demselben Rechenweg wie die App
// (src/rules.js: Regelbedarfe, Wohnkostenanteil der Eltern nach DA-KiZ, Freibetrag § 11b SGB II, 45 % Anrechnung, 297 € je Kind).
// Rechtsgrundlagen: § 6a BKGG (Abs. 2 Höchstbetrag, Abs. 3 Einkommen des Kindes, Abs. 5 Bedarf der Eltern, Abs. 6 Anrechnung, Abs. 8 Bemessungszeitraum).
const BescheidKiZ = (function () {
  'use strict';
  const TOL = 1;
  // Begründungen der Profiansicht (Schlüssel ppm.kiz.*) für „Brief prüfen“ in der App-Sprache (erweiterungen/sprache.js; Übersetzungen in
  // src/lang/erw-module/<Sprache>.json, Vergleichsfassung de.json). Der deutsche Text steht nur hier; {1}, {2} … = Beträge aus der Rechnung.
  // Der Widerspruch an das Amt bleibt deutsch und förmlich.
  const TEXTE = {
    'ppm.kiz.bedarf': 'Der Bedarf der Eltern besteht aus den Regelbedarfen ({1}) und dem Wohnkostenanteil der Eltern ({2} % von {3} = {4}). Zusammen {5}, im Bescheid nur {6}.',
    'ppm.kiz.bedarf.ae': 'Der Bedarf der Eltern besteht aus den Regelbedarfen ({1}), dem Mehrbedarf für Alleinerziehende ({2}) und dem Wohnkostenanteil der Eltern ({3} % von {4} = {5}). Zusammen {6}, im Bescheid nur {7}.',
    // Feste Zahlen in den Texten: 348 € = 100 € (§ 11b Abs. 2 SGB II) + 20 % von 420 € + 30 % von 480 € + 10 % von 200 € (§ 11b Abs. 3 Satz 2);
    // 378 € mit Kind (Grenze 1.500 € statt 1.200 €, § 11b Abs. 3 Satz 3). 45 %: § 6a Abs. 3 Satz 3 und Abs. 6 Satz 3 BKGG.
    // https://www.gesetze-im-internet.de/sgb_2/__11b.html, https://www.gesetze-im-internet.de/bkgg_1996/__6a.html, Abruf 3.12.2026.
    'ppm.kiz.einkommen': 'Vom Nettolohn ist der Freibetrag für Erwerbstätige abzuziehen (bis zu 348 € bzw. 378 € mit Kind, je Elternteil). Anzurechnen sind {1}, im Bescheid {2}.',
    'ppm.kiz.kiz': 'Nach der Rechnung stehen {1} im Monat zu. Das sind höchstens {2} je Kind, gemindert um 45 % des Einkommens der Kinder und um {3} wegen des Elterneinkommens über dem Bedarf von {4}. Arbeitseinkommen zählt dabei zu 45 %, anderes Einkommen voll. Bewilligt sind {5}.'
  };
  const T = (k, ...w) => TEXTE[k].replace(/\{(\d+)\}/g, (x, i) => w[i - 1]);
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
  const minijobSpanne = (f, R) => {
    const d = /^(\d{4})-(\d{2})/.exec(String((f && f.datum) || '')), jetzt = new Date();
    const t = d ? +d[1] + (+d[2] - 1) / 12 : f && f.heute != null ? +f.heute : jetzt.getFullYear() + jetzt.getMonth() / 12;
    if (!(t >= 2027 + 1 / 12 - 1e-6)) return { von: R.minijob, bis: R.minijob };
    return t < 2028 ? { von: R.minijob, bis: R.minijob2027 } : { von: R.minijob2027, bis: R.minijob2027 };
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
      mehrAE = c2(Math.min(p, R.mehr.aeMax) * R.regelbedarf.alleinstehend);
    }
    const anteil = Rules.kizWohnanteil(ad, nk);
    const wohnEltern = c2(z(f.wohnkosten) * anteil);
    const bedarf = c2(regel + mehrAE + wohnEltern);
    // Einkommen der Eltern wie beim Grundsicherungsgeld (§ 11b SGB II, Freibetrag mit Kind bis 1.500 €)
    // Arbeitseinkommen und anderes Einkommen (Rente, ALG I, Krankengeld, Elterngeld) getrennt: § 6a Abs. 6 BKGG
    let arbeit = 0, anderes = 0, brutto = 0;
    for (const e of eltern) {
      const b = z(e.brutto), n = z(e.netto), s = z(e.sonstiges);
      brutto += b + s;
      if (b > 0 || n > 0) arbeit += Math.max(0, n - Rules.sgb2Freibetrag(b, nk > 0));
      if (s > 0) anderes += Math.max(0, s - (b > 0 ? 0 : 30));
    }
    const einkEltern = c2(arbeit + anderes);
    const ueber = c2(Math.max(0, einkEltern - bedarf));
    // Vorrang: Überschreitung gilt als durch Arbeit verursacht (45 %), außer das andere Einkommen übersteigt den Bedarf schon allein (dann voll)
    const minderung = c2(anderes > bedarf ? anderes - bedarf + R.kiz.anrechnung * arbeit : R.kiz.anrechnung * ueber);
    // Minijob-Grenze nach dem Bemessungszeitraum (siehe minijobSpanne): gerechnet wird mit der kleineren Grenze (kleinerer Kinderzuschlag),
    // kizBis ist das Ergebnis mit der größeren Grenze
    const mjS = minijobSpanne(f, R), minijob = mjS.von;
    const jeKindMit = (mj) => kinder.map((k) => { const anr = z(k.unterhalt) + Math.max(0, z(k.eigenes) - mj); return c2(Math.max(0, R.kiz.max - R.kiz.anrechnung * anr)); });
    const jeKind = jeKindMit(minijob);
    const summeKinder = c2(jeKind.reduce((s, x) => s + x, 0));
    const kiz = c2(Math.max(0, summeKinder - minderung));
    const kizBis = mjS.bis === mjS.von ? kiz : c2(Math.max(0, jeKindMit(mjS.bis).reduce((s, x) => s + x, 0) - minderung));
    const minEink = ad === 2 ? R.kiz.minPaar : R.kiz.minAlleinerziehend;
    return { eltern: ad, kinder: nk, regel, mehrAE, wohnanteil: anteil, wohnEltern, bedarf, einkEltern, arbeit: c2(arbeit), anderes: c2(anderes), minderung, ueber, jeKind, summeKinder, kiz, kizBis, minijob, minijobBis: mjS.bis, mindestOk: brutto >= minEink, minEink, max: R.kiz.max };
  }

  // e = { ...f, bescheid: { bedarf, einkommen, kiz } } (Monat; kiz = Kinderzuschlag aller Kinder zusammen)
  function pruefe(e, Rules) {
    const r = rechne(e, Rules), b = e.bescheid || {};
    const leer = (v) => v == null || v === '';
    const posten = [];
    if (!leer(b.bedarf)) {
      const diff = c2(r.bedarf - z(b.bedarf)), w = Math.abs(diff) <= TOL ? 'passt' : diff > 0 ? 'zuWenig' : 'zuViel';
      posten.push({ key: 'bedarf', name: 'Bedarf der Eltern', erwartet: r.bedarf, bescheid: z(b.bedarf), diff, wirkung: w, recht: '§ 6a Abs. 5 BKGG',
        grund: w === 'zuWenig' ? (r.mehrAE ? T('ppm.kiz.bedarf.ae', eur(r.regel), eur(r.mehrAE), Math.round(r.wohnanteil * 100), eur(z(e.wohnkosten)), eur(r.wohnEltern), eur(r.bedarf), eur(z(b.bedarf))) : T('ppm.kiz.bedarf', eur(r.regel), Math.round(r.wohnanteil * 100), eur(z(e.wohnkosten)), eur(r.wohnEltern), eur(r.bedarf), eur(z(b.bedarf)))) : null });
    }
    if (!leer(b.einkommen)) {
      const diff = c2(z(b.einkommen) - r.einkEltern), w = Math.abs(diff) <= TOL ? 'passt' : diff > 0 ? 'zuWenig' : 'zuViel';
      posten.push({ key: 'einkommen', name: 'Einkommen der Eltern', erwartet: r.einkEltern, bescheid: z(b.einkommen), diff, wirkung: w, recht: '§ 6a Abs. 6 BKGG, § 11b SGB II',
        grund: w === 'zuWenig' ? T('ppm.kiz.einkommen', eur(r.einkEltern), eur(z(b.einkommen))) : null });
    }
    if (!leer(b.kiz)) {
      // Liegt der Bescheid zwischen dem Ergebnis mit 603 € und dem mit 633 € Minijob-Grenze (Übergang 2027), ist das kein Fehler
      const diff = c2(r.kiz - z(b.kiz)), w = Math.abs(diff) <= TOL || (diff < 0 && z(b.kiz) <= r.kizBis + TOL) ? 'passt' : diff > 0 ? 'zuWenig' : 'zuViel';
      posten.push({ key: 'kiz', name: 'Kinderzuschlag im Monat (alle Kinder)', erwartet: r.kiz, bescheid: z(b.kiz), diff, wirkung: w, recht: '§ 6a Abs. 2, 3, 6 BKGG',
        grund: w === 'zuWenig' && !posten.some((p) => p.grund) ? T('ppm.kiz.kiz', eur(r.kiz), eur(r.max), eur(r.minderung), eur(r.bedarf), eur(z(b.kiz))) : null });
    }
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
    if (r.minijobBis > r.minijob && mitLohn) hinweise.push(`Lohn der Kinder: Bis Dezember 2026 bleiben ${eur(r.minijob)} im Monat frei, seit Januar 2027 sind es ${eur(r.minijobBis)}. Die Familienkasse rechnet mit den sechs Monaten vor dem Beginn der Bewilligung. Diese Rechnung nimmt vorsichtig ${eur(r.minijob)}. Deshalb kann der Kinderzuschlag bis zu ${eur(r.kizBis)} betragen.`);
    const lohnFrei = Rules.sgb2Freibetrag(1200, false) - Rules.sgb2Freibetrag(520, false);
    if (k && k.wirkung === 'zuViel' && mitLohn) hinweise.push(`Verdient ein Kind eigenes Geld (zum Beispiel in der Ausbildung), zieht die Familienkasse außer ${eur(mj)} noch einen Freibetrag ab (bis zu ${eur(lohnFrei)}). Dann kann ein um bis zu ${eur(R.kiz.anrechnung * lohnFrei * mitLohn)} höherer Kinderzuschlag herauskommen.`);
    return { rechnung: r, posten, hinweise, gruende: posten.filter((p) => p.grund), zuWenigImMonat: k && k.wirkung === 'zuWenig' ? k.diff : 0,
      grenzen: 'Die Familienkasse rechnet mit dem Durchschnitt der sechs Monate vor Beginn des Bewilligungszeitraums (§ 6a Abs. 8 BKGG). Er steht im Bescheid und beginnt meist mit dem Monat, in dem du den Antrag gestellt hast (§ 6a Abs. 7 BKGG). Bitte diese Beträge eintragen. Nicht geprüft: Vermögen, Mehrbedarfe außer Alleinerziehenden, Selbständige, Wohngeld als Einkommen, Bildung und Teilhabe.' };
  }
  var EUR = null; // Formatierer einmal anlegen (toLocaleString legt bei jedem Aufruf einen neuen an; Leistungs-Benchmark 01.12.2026)
  function eur(x) { return (EUR || (EUR = new Intl.NumberFormat('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }))).format(Math.round(x * 100) / 100) + ' €'; }
  return { rechne, pruefe, TEXTE };
})();
if (typeof module !== 'undefined') module.exports = BescheidKiZ;
