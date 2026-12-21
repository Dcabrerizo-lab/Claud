// Bescheid-Check Wohngeld – Erweiterung, nicht Teil der App 1.2.0
// Vergleicht den Wohngeldbescheid (zu berücksichtigende Miete, Gesamteinkommen, Wohngeld im Monat) mit der Rechnung nach dem WoGG.
// Nutzt die Formel und Tabellen der App (src/rules.js: wgBetrag, wgCap, wgHeiz). Gegen den amtlichen Wohngeldrechner geprüft:
// in allen Vergleichsfällen höchstens 1 € Unterschied (Rundung des amtlichen Rechners), deshalb gilt bis 1 € als „passt“. Ausnahme 10-€-Grenze
// (ungerundet 9,50 bis 9,99 €): dort 0 € oder 10 €, siehe betrag().
// Rechtsgrundlagen: §§ 11, 12 (Höchstbeträge, Heizkosten- und Klimakomponente), 14–17 (Einkommen, Pauschalabzug, Freibeträge),
// 19 (Formel), 21 Nr. 1 WoGG (unter 10 € kein Wohngeld; Bescheide ab 2027: § 21 Abs. 1 Nr. 1 n. F., unter 15 €).
// § 17a WoGG (https://www.gesetze-im-internet.de/wogg/__17a.html, Abruf 21.11.2026): Freibetrag bei mindestens 33 Jahren Grundrentenzeiten,
// 1.200 € im Jahr aus der gesetzlichen Rente plus 30 % des Rests, höchstens 12 × 50 % der Regelbedarfsstufe 1 (2026: 281,50 € im Monat).
// Art 'rente33' (oder grundrente33: true) = gesetzliche Rente mit 33 Jahren Grundrentenzeiten. Abgleich: Musterbescheid Wohngeld der Stadt
// Frankfurt a. M. vom 03.06.2025 („Freibetrag nach § 17a WoGG 3.378 €“, Wohngeld 355 €).
// § 19 Abs. 3 WoGG (https://www.gesetze-im-internet.de/wogg/__19.html, Abruf 21.11.2026): ab dem 13. Haushaltsmitglied je Person 65 € mehr,
// höchstens bis zur zu berücksichtigenden Miete (Rules.wgUeber12).
const BescheidWG = (function () {
  'use strict';
  const TOL = 1;
  // Wohngeldreform 2027 (BR-Drs. 738/26, R.wogg2027): Für das Recht zählt der Tag der Entscheidung (§ 41 Abs. 2 WoGG), also das Datum des Bescheids
  // (Jahr als Zahl); ohne Datum das heutige. Datum JJJJ-MM-TT oder TT.MM.JJJJ.
  function jahrAus(datum) {
    const t = String(datum || '').trim(), d = /^(\d{4})-\d{1,2}/.exec(t) || /^\d{1,2}\.\d{1,2}\.(\d{4})$/.exec(t);
    return d ? +d[1] : new Date().getFullYear();
  }
  const z = (x) => (Number.isFinite(+x) ? +x : 0);
  const c2 = (x) => Math.round(x * 100) / 100;
  // Pauschalabzug § 16 WoGG (https://www.gesetze-im-internet.de/wogg/__16.html, abgerufen 14.12.2026): je 10 %, soweit im Bewilligungszeitraum
  // voraussichtlich zu leisten (Prüfrunde 4, F5: im Grund nie „10 % für Steuern“ als sicher), für Steuern vom Einkommen, Pflichtbeiträge zur Kranken- und Pflegeversicherung, zur Rentenversicherung
  // m.abzugOffen (Minijob, Fable-Nachprüfung 13.12.2026): 0 % ohne, 10 % mit eigenen Rentenbeiträgen; die Befreiung kennt der Check nicht;
  // hoch = obere Variante (+10 %). Bescheid zu einer der beiden Varianten passt.
  function abzugAus(m, hoch) {
    // m.abzugBis (Fable PR #366, Abzug je Person): mehrere Einkommen einer Person teilen sich den Pauschalabzug; obere Variante bis abzugBis statt +10 %
    if (m.abzug != null && m.abzug !== '') return Math.max(0, Math.min(30, hoch && m.abzugOffen ? (m.abzugBis != null && m.abzugBis !== '' ? +m.abzugBis : +m.abzug + 10) : +m.abzug)) / 100;
    return ((m.steuer ? 1 : 0) + (m.kv ? 1 : 0) + (m.rv ? 1 : 0)) * 0.1;
  }
  // Werbungskosten: tatsächliche, sonst Pauschbetrag (Lohn 1.230 €, Rente 102 € im Jahr), höchstens das Einkommen
  // m.minijob (pauschal besteuerter Lohn bis zur Minijob-Grenze): keine Werbungskosten-Pauschale, nur glaubhaft gemachte Aufwendungen
  // (§ 14 Abs. 1 Satz 3 WoGG, https://www.gesetze-im-internet.de/wogg/__14.html; WoGVwV Nr. 14.108 Abs. 3; abgerufen 13.12.2026; Fable-Fund
  // 13.12.2026: vorher 102,50 € abgezogen → richtiger Bescheid „zu wenig“). Obere Variante (hoch): individuell versteuerter Minijob mit Pauschale.
  // neu (ab 2027, § 14 Abs. 1 Satz 5 und Satz 3 Nr. 2 WoGG n. F.): höhere als die Pauschbeträge zählen nicht, beim pauschal besteuerten Minijob nichts.
  function werbung(m, R, hoch, neu) {
    if (neu && ['lohn', 'rente', 'rente33', 'waisen'].indexOf(m.art) >= 0) m = Object.assign({}, m, { werbung: null });
    if (m.werbung != null && m.werbung !== '') return Math.min(z(m.werbung), z(m.brutto));
    if (m.minijob && !hoch) return 0;
    // Waisenrente: Rente nach § 22 Nr. 1 EStG, Werbungskosten-Pauschbetrag wie Rente (§ 9a Satz 1 Nr. 3 EStG; Fable PR #366). Pauschalabzug
    // vorbelegt 0 %, weil bis zur Altersgrenze des § 10 Abs. 2 SGB V beitragsfrei (§ 237 SGB V; Fable-Nachprüfung)
    const p = m.art === 'lohn' ? R.wgWerbung.lohn / 12 : m.art === 'rente' || m.art === 'rente33' || m.art === 'waisen' ? R.wgWerbung.rente / 12 : 0;
    return Math.min(p, z(m.brutto));
  }

  // f = { personen, stufe (1–7), bruttokalt (Miete ohne Heizung), mitglieder: [{art, brutto, werbung?, abzug?|steuer,kv,rv, unterhalt, egPlus?, egKinder?}],
  //       alleinerziehend, schwerbehindert (Zahl der Personen mit GdB 100 oder GdB ab 50 und Pflegegrad; Bescheid ab 2027: GdB 100 oder Pflegegrad 3 bis 5),
  //       datum (Datum des Bescheids: danach richtet sich, welches Recht gilt) }
  // Elterngeld-Freibetrag beim Wohngeld (§ 14 Abs. 2 Nr. 6 WoGG: „§ 10 BEEG bleibt unberührt“, https://www.buzer.de/14_WoGG.htm; § 10 Abs. 1, 3, 4
  // BEEG, https://www.buzer.de/10_BEEG.htm, beide abgerufen 24.11.2026): 300 €, bei ElterngeldPlus 150 €, je Kind der Geburt vervielfacht. Die
  // Bedingung „Einkommen vor der Geburt“ (§ 10 Abs. 5) gilt nur für SGB II/XII, Kinderzuschlag und AsylbLG, nicht beim Wohngeld.
  // m.egPlus: true = ElterngeldPlus, false = Basiselterngeld, fehlt = unbekannt; m.egKinder: Kinder dieser Geburt (Standard 1).
  // Unbekannt: unter dem Mindestbetrag des Basiselterngelds (300 € je Kind) sicher Plus, über dem höchsten ElterngeldPlus sicher Basis,
  // dazwischen offen (lo 150 €, hi 300 € je Kind). Gleiche Logik wie derive egFrei in src/rules.js. Bis 24.11.2026: immer 300 €.
  function egFrei(m, b, R) {
    const k = Math.min(3, Math.max(1, Math.round(z(m.egKinder)) || 1)), F = R.elterngeldFrei;
    if (m.egPlus === true) return { lo: F / 2 * k, hi: F / 2 * k };
    if (m.egPlus === false) return { lo: F * k, hi: F * k };
    const plusSicher = b < R.eg.min + R.eg.mehrling * (k - 1), basisSicher = b > (R.eg.max / 2) * (1 + R.eg.bonus) + (R.eg.mehrling / 2) * (k - 1);
    const f = plusSicher ? [F / 2] : basisSicher ? [F] : [F / 2, F];
    return { lo: Math.min(...f) * k, hi: Math.max(...f) * k };
  }

  // opt.egHoch: obere Variante (höherer Elterngeld-Freibetrag), wenn offen ist, ob Basiselterngeld oder ElterngeldPlus
  // (ebenso höherer Pauschalabzug bei abzugOffen: beides ergibt ein kleineres Einkommen; egOffen steht dann für „obere Variante möglich“)
  function rechne(f, Rules, opt) {
    let egOffen = false, abzugOffen = false;
    const jahr = opt && opt.jahr ? opt.jahr : jahrAus(f.datum), neu = Rules.wg27(jahr);
    const R = Rules.RULES, n = Math.max(1, Math.round(z(f.personen) || 1)), st = Math.max(1, Math.min(7, Math.round(z((!neu && f.stufeAlt) || f.stufe) || 1)));
    const hoechst = Rules.wgCap(st, n), heiz = Rules.wgHeiz(n);
    const kalt = z(f.bruttokalt);
    const miete = Math.min(kalt, hoechst) + heiz;
    let eink = 0, grFrei = 0; const teile = [];
    // Pauschbetrag je Person und Einkunftsart nur einmal (§ 9a Satz 1 EStG: Nr. 1 a) für allen Arbeitslohn, Nr. 3 „insgesamt“ für Renten; Prüfrunde 9,
    // Bescheid, Fund 4). m.person: '1', '2' aus dem Check; '' = von Hand eingetragen, Person offen: vorsichtig nur, wenn die Art noch niemand hat (die
    // andere Möglichkeit passt ebenfalls). Ohne m.person (ältere Aufrufe) wie angegeben.
    const topf = {};
    const wk = (m) => {
      const w = werbung(m, R, opt && opt.egHoch, neu), typ = m.art === 'lohn' ? 'l' : m.art === 'rente' || m.art === 'rente33' ? 'r' : '';
      if (m.person == null || !typ || !(w > 0) || (!neu && m.werbung != null && m.werbung !== '')) return w;
      const max = (typ === 'l' ? R.wgWerbung.lohn : R.wgWerbung.rente) / 12, alle = Object.keys(topf).filter((k) => k[0] === typ);
      let frei = Math.max(0, max - (topf[typ + m.person] || 0));
      if (m.person === '' && alle.length) { abzugOffen = true; frei = opt && opt.egHoch ? max : 0; }
      const t = Math.min(w, frei); topf[typ + m.person] = (topf[typ + m.person] || 0) + t; return t;
    };
    for (const m of f.mitglieder || []) {
      const b = z(m.brutto);
      if (b > 0 && (m.art === 'rente33' || (m.art === 'rente' && m.grundrente33))) {
        // Freibetrag „vom Einkommen aus der gesetzlichen Rente“ (§ 17a Abs. 1 Satz 2 WoGG): nie höher als die Rente selbst
        grFrei += Math.min(b, R.grundrente.sockel + R.grundrente.quote * Math.max(0, b - R.grundrente.sockel), R.grundrente.max * R.regelbedarf.alleinstehend);
      }
      let anr = 0;
      if (b > 0) {
        if (m.art === 'eg') { const ef = egFrei(m, b, R); anr = Math.max(0, b - (opt && opt.egHoch ? ef.hi : ef.lo)); if (ef.hi !== ef.lo) egOffen = true; }
        else { anr = (b - wk(m)) * (1 - abzugAus(m, opt && opt.egHoch)); if (m.abzugOffen || m.minijob) abzugOffen = true; }
      }
      anr += z(m.unterhalt); // Unterhalt ohne Pauschalabzug
      eink += anr; teile.push(c2(anr));
    }
    let frei = 0;
    if (f.alleinerziehend) frei += R.wohngeld.freibetragAlleinerzMonat; // § 17 Nr. 3 WoGG
    frei += Math.max(0, Math.round(z(f.schwerbehindert))) * R.wohngeld.freibetragBehinderungMonat; // § 17 Nr. 1 WoGG
    frei += grFrei; // § 17a WoGG
    eink = Math.max(0, eink - frei);
    const b = betrag(n, miete, eink, Rules, jahr);
    return { personen: n, stufe: st, hoechstbetrag: c2(hoechst), heizkomponente: c2(heiz), miete: c2(miete), mieteGekappt: kalt > hoechst, einkommen: c2(eink), freibetraege: c2(frei), teile, wohngeld: b.wohngeld, grenz10: b.grenz10, jahr, neu, mindest: Rules.wgMin(jahr).sicher,
      wohngeldGrenz: b.grenz10 ? Rules.wgEnde(n, Rules.wgMin(jahr).sicher, miete, jahr) : null, egOffen: egOffen || abzugOffen }; // an der 10-€-Grenze: zweiter möglicher Betrag (10 €, über 12 Personen plus Mehrbetrag)
  }
  // 10-€-Grenze. Gesetz: Anlage 3 Nr. 3 WoGG rundet das Wohngeld kaufmännisch auf volle Euro (https://www.gesetze-im-internet.de/wogg/anlage_3.html),
  // § 21 Nr. 1 WoGG: kein Wohngeld, „wenn das Wohngeld weniger als 10 Euro monatlich betragen würde“ (https://www.gesetze-im-internet.de/wogg/__21.html;
  // beides Abruf 12.12.2026). Nach dem Wortlaut zahlt also schon ein ungerundeter Betrag ab 9,50 € 10 €.
  // Befund amtlicher Wohngeldrechner (BMWSB, Großer Abgleich, test/amtlich-gross-wggrenz.json, Commit 2c7dbf6 vom 12.12.2026, 1.000 Fälle
  // an der Grenze): Liegt die SoLo-Rechnung ungerundet bei 9,50 bis 9,99 €, zeigt der amtliche Rechner mal 0 € (15 Fälle, 9,50–9,89 €),
  // mal 10 € (9 Fälle, 9,76–9,997 €); unter 9,50 € immer 0 €, ab 10,00 € immer 10 €. Grund: Der amtliche Rechner liegt in allen 6.900 Fällen
  // um 0 bis etwa 0,4 € unter der SoLo-Rechnung (Ursache unbekannt, deshalb TOL = 1 €). Die Formel des amtlichen Rechners für die
  // Grenze lässt sich daraus nicht sicher ablesen. Deshalb: ungerundet unter 10 € rechnet der Check vorsichtig mit 0 € (wie der amtliche
  // Rechner in den meisten Fällen, nie eine falsche Zusage „zu wenig“), von 9,50 bis 9,99 € gilt ein Bescheid über 10 € aber ebenso als
  // passend (grenz10). Vorher (bis 12.12.2026): erst gerundet, dann geprüft (9,50 € ergab 10 €).
  const WG_GRENZ_UNTEN = 9.5;
  // Ab 2027 dieselbe Vorsicht an der 15-€-Grenze (§ 21 Abs. 1 Nr. 1 WoGG n. F.: „weniger als 15 Euro monatlich“): 14,50 bis 14,99 € ungerundet
  function betrag(n, M, Y, Rules, jahr) {
    const roh = Rules.wgBetrag(n, M, Y), g = Rules.wgMin(jahr);
    const wg = roh < g.sicher ? 0 : Math.round(roh);
    return { wohngeld: Rules.wgEnde(n, wg, M, jahr), grenz10: roh >= g.roh && roh < g.sicher }; // § 19 Abs. 3 WoGG (wgUeber12), ab 2027 Abs. 4
  }
  // Passt ein Bescheidbetrag zur Rechnung? An der 10-€-Grenze (grenz10) sind 0 € und 10 € (über 12 Personen: 10 € plus Mehrbetrag) möglich.
  function passtBetrag(soll, grenz10, n, M, ist, Rules, jahr) {
    return Math.abs(soll - ist) <= TOL || (grenz10 && Math.abs(Rules.wgEnde(n, Rules.wgMin(jahr).sicher, M, jahr) - ist) <= TOL);
  }
  function ausBescheid(n, M, Y, Rules, datum) {
    return betrag(n, z(M), z(Y), Rules, jahrAus(datum)).wohngeld;
  }

  // e = { ...f, bescheid: { miete, einkommen, wohngeld, bruttokalt } } (Beträge im Monat; bruttokalt = im Bescheid angesetzte Miete ohne Heizung)
  // Fehlerart „Wert nach heute statt nach Bescheidzeitraum“ (Fable-Nachprüfung PR #366): SoLo kennt die Jahreswerte (Minijob-Grenze, Kindergeld,
  // Regelbedarfe, Wohngeld-Tabellen …) sicher nur für Bescheide von Februar 2026 bis Dezember 2027 (Bescheide können Monate davor oder danach
  // rückwirkend festsetzen). Liegt das Datum des Bescheids außerhalb, gibt es keine sichere Abweichung: zu wenig/zu viel wird „bitte prüfen“.
  function zeitUnsicher(datum) {
    const d = /^(\d{4})-(\d{2})/.exec(String(datum || '')); if (!d) return false;
    const t = +d[1] + (+d[2] - 1) / 12; return t < 2026 + 1 / 12 - 1e-6 || t >= 2028;
  }
  // Wohngeldreform 2027 (Gesetzes-Wächter, Prüfrunde 5 O1, Stand 15.12.2026): Bundestag hat den Entwurf BT-Drs. 21/8284 am 11.12.2026
  // beschlossen, Bundesrat 18.12.2026, Inkrafttreten 01.01.2027 (neue Mietenstufen, Werbungskosten nur pauschal, Einkommenskatalog).
  // Solange der Schalter R.wogg2027 aus ist (docs/GESETZES-WAECHTER.md), kennt SoLo die neuen Werte nicht: Bescheide ab
  // 01/2027 (Datum des Bescheids; den Bewilligungszeitraum fragt die Prüfung nicht ab) nie als sicher bewerten → „bitte prüfen“. Test [wg-reform27].
  // Stichtag nach dem Datum des Bescheids (Nachprüfung Fable PR #373): § 41 Abs. 2 WoGG – über einen Antrag, der vor dem Inkrafttreten einer
  // Änderung entschieden ist, gilt für die Leistung weiter das bis zur Entscheidung geltende Recht; § 41 Abs. 1 WoGG – ist bei Inkrafttreten noch
  // nicht entschieden, gilt ab dann das neue Recht (https://www.gesetze-im-internet.de/wogg/__41.html, abgerufen 15.12.2026). Beschlussempfehlung
  // BT-Drs. 21/9694 vom 09.12.2026 (Inkrafttreten Art. 3, Synopse etwa S. 82 – Seitenzahl laut Abruf, bitte am PDF gegenlesen). Ohne Datum: heutiges Datum (ab Januar 2027 also Vorbehalt). Datum auch TT.MM.JJJJ.
  // Seit 19.12.2026 eingepflegt (R.wogg2027): Bescheide ab 2027 werden mit den neuen Regeln geprüft; der Vorbehalt greift nur noch, wenn der
  // Schalter wieder aus ist.
  function reform27(datum, Rules) { const j = jahrAus(datum); return j >= 2027 && !Rules.wg27(j); }
  // Passt der Bescheid zur Rechnung nach altem Recht (bis 2026) mit der alten Mietenstufe e.stufeAlt?
  function uebergangPasst(e, b, Rules) {
    const alt = rechne(e, Rules, { jahr: 2026 }), altHoch = alt.egOffen ? rechne(e, Rules, { jahr: 2026, egHoch: true }) : alt;
    const nahe = (a, c, x) => x >= Math.min(a, c) - TOL && x <= Math.max(a, c) + TOL;
    return { miete: () => Math.abs(alt.miete - z(b.miete)) <= TOL, einkommen: () => nahe(alt.einkommen, altHoch.einkommen, z(b.einkommen)),
      wohngeld: () => nahe(alt.wohngeld, altHoch.wohngeld, z(b.wohngeld)) || (alt.grenz10 && Math.abs(alt.wohngeldGrenz - z(b.wohngeld)) <= TOL),
      formel: () => { const n = Math.round(z(b.personen)) || alt.personen, x = betrag(n, z(b.miete), z(b.einkommen), Rules, 2026); return passtBetrag(x.wohngeld, x.grenz10, n, z(b.miete), z(b.wohngeld), Rules, 2026); } };
  }
  // Übergang (§ 41 Abs. 1 WoGG): Ein Bescheid ab 2027 kann Monate vor Januar 2027 nach altem Recht und danach nach neuem Recht bewilligen. Passt der
  // Wert zur Rechnung nach altem Recht, ist er nie sicher „zu wenig“: „bitte prüfen“ mit Frage nach dem Zeitraum (der Grund bleibt stehen).
  function uebergang27(res, e, Rules) {
    if (!res.rechnung.neu) return res;
    const b = e.bescheid || {}, s0 = Math.round(z(e.stufe) || 1);
    // Alte Mietenstufe: bekannt, sonst wie eingetragen; nicht bekannt (stufeAltOffen): auch eine Stufe darunter und darüber gilt als passend
    const stufen = e.stufeAlt ? [e.stufeAlt] : e.stufeAltOffen ? [s0, s0 - 1, s0 + 1].filter((x) => x >= 1 && x <= 7) : [s0];
    const passtAlt = {};
    // Freibetrag für Menschen mit Behinderung: altes und neues Recht zählen verschiedene Personen (bis 2026 GdB 100 oder GdB mit Pflegegrad, ab 2027
    // GdB 100 oder Pflegegrad 3 bis 5; § 17 Nr. 1 WoGG alt/neu). Die eingetragene Zahl gilt für das neue Recht; für die alten Monate ist sie nicht
    // bekannt. Darum gilt jede Zahl von 0 bis zur Personenzahl als möglich (Prüfrunde 9, A1: bei Pflegegrad 3 ohne GdB erfundener Grund). Test [r9-wg27]
    const sbZahlen = Array.from({ length: Math.max(1, Math.min(12, Math.round(z(e.personen)) || 1)) + 1 }, (_, i) => i);
    for (const st of stufen) for (const sb of sbZahlen) { const p = uebergangPasst(Object.assign({}, e, { stufeAlt: st, schwerbehindert: sb }), b, Rules); for (const k of Object.keys(p)) { const v = passtAlt[k]; passtAlt[k] = () => (v && v()) || p[k](); } }
    let da = false;
    res.posten.forEach((p) => {
      if ((p.wirkung === 'zuWenig' || p.wirkung === 'zuViel') && passtAlt[p.key] && passtAlt[p.key]()) {
        Object.assign(p, { wirkung: 'pruefen', frageRs: 'wguebergang', grund: null, fragen: ['Betrifft der Bescheid Monate vor Januar 2027? Für sie gelten noch die alten Wohngeld-Regeln (§ 41 WoGG).'] }); da = true;
      }
    });
    if (da) {
      const g = res.posten.find((p) => p.key === 'wohngeld');
      res.zuWenigImMonat = g && g.wirkung === 'zuWenig' ? g.diff : 0; res.wgUebergang = true;
      res.gruende = res.posten.filter((p) => (p.wirkung === 'zuWenig' || p.wirkung === 'pruefen') && (p.grund || p.tKey));
    }
    return res;
  }
  function zeitVorbehalt(res, datum, Rules) {
    if (reform27(datum, Rules)) {
      res.posten.forEach((p) => { if (p.wirkung === 'zuWenig' || p.wirkung === 'zuViel') Object.assign(p, { wirkung: 'pruefen', grund: null, frageRs: 'wgreform', fragen: ['Der Bundestag hat für 2027 eine Wohngeldreform beschlossen; SoLo kennt die neuen Werte noch nicht. Welche Werte gelten für diesen Bescheid?'] }); });
      res.zuWenigImMonat = 0; res.gruende = res.posten.filter((p) => (p.wirkung === 'zuWenig' || p.wirkung === 'pruefen') && (p.grund || p.tKey)); res.wgReform = true;
    }
    if (!zeitUnsicher(datum)) return res;
    res.posten.forEach((p) => { if (p.wirkung === 'zuWenig' || p.wirkung === 'zuViel') Object.assign(p, { wirkung: 'pruefen', grund: null, frageRs: 'jahr', fragen: ['Welche Beträge galten im Zeitraum des Bescheids? SoLo kennt sie sicher nur für Bescheide von Februar 2026 bis Dezember 2027.'] }); });
    res.zuWenigImMonat = 0; res.gruende = res.posten.filter((p) => (p.wirkung === 'zuWenig' || p.wirkung === 'pruefen') && (p.grund || p.tKey)); res.jahrUnsicher = true;
    return res;
  }
  function pruefe(e, Rules) {
    const r = rechne(e, Rules), b = e.bescheid || {};
    // Offener Elterngeld-Freibetrag: vorsichtig mit dem kleineren gerechnet (nie zu viel versprechen); passt der Bescheid zur Variante mit dem
    // größeren Freibetrag (ElterngeldPlus oder Basiselterngeld nicht bekannt), gilt er auch als passend
    const rHoch = r.egOffen ? rechne(e, Rules, { egHoch: true }) : r;
    // Offene Varianten (Elterngeld-Art, Minijob: Rentenbeiträge 0/10 %, Werbungskosten ohne/mit Pauschale): passt alles zwischen der Rechnung
    // mit dem höchsten und dem niedrigsten möglichen Einkommen (Kombinationen liegen dazwischen) – nie ein sicheres „zu wenig“ aus einer Annahme
    const zwischen = (a, b, x) => x >= Math.min(a, b) - TOL && x <= Math.max(a, b) + TOL;
    const passtHoch = (key, ib) => r.egOffen && (key === 'einkommen' ? zwischen(r.einkommen, rHoch.einkommen, ib) : zwischen(r.wohngeld, rHoch.wohngeld, ib));
    const posten = [];
    const leer = (v) => v == null || v === '';
    // Personenzahl im Bescheid gegen die eigene Angabe (Prüfrunde 9, B7: „Kind fehlt“ blieb unbemerkt, weil die Zahl des Bescheids die eigene
    // überschrieb). Wer schon Grundsicherungsgeld, Sozialhilfe o. Ä. bekommt, zählt nicht mit (§ 7 Abs. 1 WoGG,
    // https://www.gesetze-im-internet.de/wogg/__7.html) – das weiß SoLo nicht, darum „bitte prüfen“ statt sicher. Test [r9-wgpers]
    const pb = leer(b.personen) ? 0 : Math.round(z(b.personen)), persAnders = pb >= 1 && pb !== r.personen;
    if (persAnders) posten.push({ key: 'personen', name: 'Personen im Haushalt', erwartet: r.personen, bescheid: pb, diff: r.personen - pb, anzahl: true, eigen: true, wirkung: pb < r.personen ? 'pruefen' : 'zuViel', recht: '§§ 5 bis 7 WoGG', frageRs: pb < r.personen ? 'wgpers' : null,
      grund: pb < r.personen ? `Im Bescheid ${pb === 1 ? 'ist 1 Person' : `sind ${pb} Personen`} berücksichtigt. Im Haushalt leben ${r.personen} Personen (§§ 5, 6 WoGG).` : null,
      fragen: pb < r.personen ? ['Bekommt jemand im Haushalt schon Grundsicherungsgeld, Sozialhilfe oder eine ähnliche Leistung? Diese Person zählt beim Wohngeld nicht mit (§ 7 WoGG).'] : null });
    if (!leer(b.miete)) {
      const diff = c2(r.miete - z(b.miete));
      const w = Math.abs(diff) <= TOL ? 'passt' : diff > 0 ? 'zuWenig' : 'zuViel';
      posten.push({ key: 'miete', name: 'Zu berücksichtigende Miete', erwartet: r.miete, bescheid: z(b.miete), diff, wirkung: w, recht: '§§ 11, 12 WoGG',
        grund: w === 'zuWenig' ? `Die Miete ohne Heizung (${eur(z(e.bruttokalt))}) ist bis zum Höchstbetrag für ${r.personen} ${r.personen === 1 ? 'Person' : 'Personen'} in Mietenstufe ${['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII'][r.stufe]} (${eur(r.hoechstbetrag)}, mit Klimakomponente) zu berücksichtigen, dazu die Heizkostenkomponente von ${eur(r.heizkomponente)}. Zusammen ${eur(r.miete)}, im Bescheid nur ${eur(z(b.miete))}.` : null });
    }
    // Miete nach § 9 Abs. 1 WoGG: Entgelt einschließlich Umlagen (kalte Nebenkosten), ohne Kosten für Heizung und Warmwasser (§ 9 Abs. 2 Nr. 1 und 2),
    // https://www.gesetze-im-internet.de/wogg/__9.html (abgerufen 13.12.2026; Wortlaut im Grund: Fable-Rechtsprüfung 13.12.2026).
    // Eigene Miete ohne Heizung (Bruttokaltmiete) gegen die im Bescheid angesetzte (b.bruttokalt). Die eigene Angabe kommt nie aus dem
    // Bescheid (Prozesstest 13.12.2026). Prüffragen an die Beratung in „fragen“, nicht im Grund (der Grund geht in den Widerspruch).
    if (!leer(b.bruttokalt) && z(e.bruttokalt) > 0) {
      const diff = c2(z(e.bruttokalt) - z(b.bruttokalt));
      const w = Math.abs(diff) <= TOL ? 'passt' : diff > 0 ? 'pruefen' : 'zuViel';
      posten.push({ key: 'kalt', name: 'Miete ohne Heizung (Bruttokaltmiete)', erwartet: c2(z(e.bruttokalt)), bescheid: z(b.bruttokalt), diff, wirkung: w, recht: '§ 9 WoGG', eigen: true,
        grund: w === 'pruefen' ? `Im Bescheid ist eine Miete ohne Heizkosten von ${eur(z(b.bruttokalt))} angesetzt. Die tatsächlich vereinbarte Miete einschließlich der kalten Nebenkosten, ohne Kosten für Heizung und Warmwasser, beträgt ${eur(z(e.bruttokalt))} (§ 9 WoGG).` : null,
        fragen: w === 'pruefen' ? ['Liegen der Wohngeldstelle der aktuelle Mietvertrag, die letzte Mieterhöhung und die Nebenkostenabrechnung vor?', 'Hat die Wohngeldstelle Teile der Miete bewusst herausgerechnet (z. B. Garage, Möblierung, Untermiete)?'] : null });
    }
    if (!leer(b.einkommen)) {
      const diff = c2(z(b.einkommen) - r.einkommen);
      const w = Math.abs(diff) <= TOL || passtHoch('einkommen', z(b.einkommen)) ? 'passt' : diff > 0 ? 'zuWenig' : 'zuViel';
      posten.push({ key: 'einkommen', name: 'Gesamteinkommen im Monat', erwartet: r.einkommen, bescheid: z(b.einkommen), diff, wirkung: w, recht: '§§ 14–17 WoGG',
        grund: w === 'zuWenig' ? `Nach Abzug der Werbungskosten, des Pauschalabzugs nach § 16 WoGG (je 10 % für Steuern, Kranken- und Pflegeversicherung, Rentenversicherung, soweit sie zu zahlen sind) und der Freibeträge (${eur(r.freibetraege)}) ergeben sich höchstens ${eur(r.einkommen)} im Monat. Im Bescheid sind ${eur(z(b.einkommen))} angesetzt.` : null });
    }
    if (!leer(b.wohngeld) && !leer(b.miete) && !leer(b.einkommen)) {
      const nF = pb >= 1 ? pb : r.personen; // mit den Zahlen des Bescheids: auch dessen Personenzahl
      const nb = betrag(nF, z(b.miete), z(b.einkommen), Rules, r.jahr), nach = nb.wohngeld;
      const diff = c2(nach - z(b.wohngeld));
      const w = passtBetrag(nach, nb.grenz10, nF, z(b.miete), z(b.wohngeld), Rules, r.jahr) ? 'passt' : diff > 0 ? 'zuWenig' : 'zuViel';
      posten.push({ key: 'formel', name: 'Rechnung mit den Zahlen des Bescheids', erwartet: nach, erwartetAlt: nb.grenz10 ? Rules.wgEnde(nF, r.mindest, z(b.miete), r.jahr) : null, bescheid: z(b.wohngeld), diff, wirkung: w, recht: '§ 19 WoGG',
        grund: w === 'zuWenig' ? `Schon mit der Miete und dem Einkommen aus dem Bescheid ergibt die Formel ${eur(nach)} Wohngeld, bewilligt sind ${eur(z(b.wohngeld))}. Das deutet auf einen Rechenfehler.` : null });
    }
    if (!leer(b.wohngeld)) {
      const diff = c2(r.wohngeld - z(b.wohngeld));
      posten.push({ key: 'wohngeld', name: 'Wohngeld im Monat', erwartet: r.wohngeld, erwartetAlt: r.wohngeldGrenz, bescheid: z(b.wohngeld), diff, wirkung: passtBetrag(r.wohngeld, r.grenz10, r.personen, r.miete, z(b.wohngeld), Rules, r.jahr) || passtHoch('wohngeld', z(b.wohngeld)) ? 'passt' : diff > 0 ? 'zuWenig' : 'zuViel', recht: '§ 19 WoGG', grund: null });
    }
    // Freibetrag für Alleinerziehende fehlt, fällt aber in der Spanne eines offenen Abzugs nicht auf (Paket 1, Punkt 7, Test [p1-wg-ae]): Passt der Bescheid
    // genau zu einer Rechnung OHNE den Freibetrag und zu keiner Rechnung mit ihm, ist das „bitte prüfen“ mit Frage, nie ein sicherer Grund
    if (e.alleinerziehend && r.egOffen && r.freibetraege > 0) {
      const ohne = Object.assign({}, e, { alleinerziehend: false }), o = [rechne(ohne, Rules), rechne(ohne, Rules, { egHoch: true })], nah = (x, y) => Math.abs(x - y) <= TOL;
      for (const [key, feld] of [['einkommen', 'einkommen'], ['wohngeld', 'wohngeld']]) {
        const p = posten.find((x) => x.key === key);
        if (p && p.wirkung === 'passt' && !nah(r[feld], p.bescheid) && !nah(rHoch[feld], p.bescheid) && o.some((x) => nah(x[feld], p.bescheid)))
          Object.assign(p, { wirkung: 'pruefen', grund: null, frageRs: 'wgae', fragen: ['Ist beim Einkommen der Freibetrag für Alleinerziehende abgezogen? Der Bescheid passt genau zu einer Rechnung ohne ihn. Das hängt auch davon ab, wie viel für Steuern und Versicherungen abgezogen wird.'] });
      }
    }
    // Offene Variante (Abzug 20/30 % bzw. 10/20 %, Elterngeld-Art): beide möglichen Werte zeigen („… oder …“), nie nur einen als sicher (Prüfrunde 4, F5)
    if (r.egOffen) posten.forEach((p) => {
      const alt = p.key === 'einkommen' ? rHoch.einkommen : p.key === 'wohngeld' ? rHoch.wohngeld : null;
      if (alt != null && p.erwartetAlt == null && Math.abs(alt - p.erwartet) > TOL) p.erwartetAlt = alt;
    });
    // Andere Personenzahl: Miete, Einkommen und Wohngeld hängen davon ab → nie sicher, nur „bitte prüfen“; der Grund ist die Personenzahl
    if (persAnders && pb < r.personen) posten.forEach((p) => { if (['miete', 'kalt', 'einkommen', 'wohngeld'].indexOf(p.key) >= 0 && p.wirkung !== 'passt') Object.assign(p, { wirkung: 'pruefen', grund: null }); });
    const gesamt = posten.find((p) => p.key === 'wohngeld');
    return zeitVorbehalt(uebergang27({ rechnung: r, posten, gruende: posten.filter((p) => p.grund), zuWenigImMonat: gesamt && gesamt.wirkung === 'zuWenig' ? gesamt.diff : 0,
      grenzen: 'Nicht geprüft: Mietenstufe der Gemeinde (bitte aus dem Bescheid übernehmen), Einkommen aus Selbständigkeit, Vermögen, Untermiete, Wohneigentum (Lastenzuschuss), Freibeträge für Kinder mit eigenem Einkommen und für Pflegepersonen, Grundrentenfreibetrag bei Betriebs- oder Privatrenten (gilt nur für die gesetzliche Rente), Einkommen über ein ganzes Jahr mit wechselnden Beträgen. Elterngeld: Ohne Angabe, ob Basiselterngeld oder ElterngeldPlus, rechnet SoLo vorsichtig mit dem kleineren Freibetrag (150 statt 300 € je Kind).' }, e, Rules), e.datum, Rules);
  }
  var EUR = null; // Formatierer einmal anlegen (toLocaleString legt bei jedem Aufruf einen neuen an; Leistungs-Benchmark 01.12.2026)
  function eur(x) { return (EUR || (EUR = new Intl.NumberFormat('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }))).format(Math.round(x * 100) / 100) + ' €'; }
  return { rechne, pruefe, ausBescheid, abzugAus, GRENZ_UNTEN: WG_GRENZ_UNTEN };
})();
if (typeof module !== 'undefined') module.exports = BescheidWG;
