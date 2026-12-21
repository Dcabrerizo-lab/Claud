// Bescheid-Check Grundsicherungsgeld (SGB II) – Erweiterung, nicht Teil der App 1.2.0
// Vergleicht die Beträge aus dem Bescheid (Summen der Bedarfsgemeinschaft für einen Monat) mit der Rechnung nach den SoLo-Regeln.
// Nutzt dieselben Werte wie die App (src/rules.js): Regelbedarfe, Mehrbedarf-Sätze, Erwerbstätigenfreibetrag, Kindergeld.
// Rechtsgrundlagen: §§ 20, 21, 22, 11, 11b, 72 SGB II; Regelbedarfsstufen nach RBSFV. Keine Oberfläche, kein Netz.
const BescheidSGB2 = (function () {
  'use strict';
  const TOL = 1; // Rundungsdifferenzen bis 1 € gelten als passend

  function regelbedarfPerson(p, erwZahl, R) {
    const rb = R.regelbedarf;
    if (p.rolle === 'erw') return { betrag: erwZahl >= 2 ? rb.partner : rb.alleinstehend, stufe: erwZahl >= 2 ? 2 : 1 };
    const a = +p.alter;
    if (a < 6) return { betrag: rb.kind0, stufe: 6 };
    if (a < 14) return { betrag: rb.kind, stufe: 5 };
    if (a < 18) return { betrag: rb.kind14, stufe: 4 };
    return { betrag: rb.jungErwachsener, stufe: 3 }; // volljähriges Kind unter 25 im Haushalt der Eltern
  }
  function wwSatz(p, R) {
    const w = R.mehr.ww;
    if (p.rolle === 'erw' || +p.alter >= 18) return w.erw;
    if (+p.alter >= 14) return w.kind14;
    if (+p.alter >= 6) return w.kind;
    return w.kind0;
  }
  // Eigene Miete/Heizung gegen die im Bescheid einzeln ausgewiesenen Teilbeträge (nur wenn beide da sind)
  function teilVergleich(miete, b) {
    const t = [];
    const da = (v) => v != null && v !== '' && Number.isFinite(+v);
    if (da(miete.tatsaechlich) && da(b.unterkunft)) t.push({ key: 'unterkunft', name: 'Miete mit Nebenkosten (ohne Heizung)', eigen: c2(+miete.tatsaechlich), bescheid: c2(+b.unterkunft) });
    if (da(miete.heizung) && da(b.heizung)) t.push({ key: 'heizung', name: 'Heizkosten', eigen: c2(+miete.heizung), bescheid: c2(+b.heizung) });
    return t;
  }
  function teileText(teile) {
    return teile.filter((t) => t.eigen - t.bescheid > TOL).map((t) => ` Davon ${t.key === 'heizung' ? 'Heizkosten' : 'Miete mit Nebenkosten ohne Heizung'}: anerkannt ${eur(t.bescheid)}, tatsächlich ${eur(t.eigen)}.`).join('');
  }
  // Eigene Aufteilung Miete/Heizung ist oft geschätzt: Stimmt die Summe, fehlt kein Geld → die Teile passen; ist sie im Bescheid höher, ist kein Teil
  // zu niedrig (fünfte Runde, Fund 1, Test [r9-aufteilung])
  const teilWirkung = (teile, t, kduPasst) => {
    const diff = c2(t.eigen - t.bescheid), mehr = teile.length === 2 ? c2(teile.reduce((s, x) => s + x.bescheid - x.eigen, 0)) : kduPasst ? 0 : null;
    return Math.abs(diff) <= TOL || (mehr != null && (Math.abs(mehr) <= TOL || (mehr > 0 && diff > 0))) ? 'passt' : diff > 0 ? 'pruefen' : 'zuViel';
  };
  // Ohne Gesamtbetrag „Unterkunft und Heizung“ im Bescheid: Teilbeträge einzeln vergleichen (eigene Angabe ↔ Bescheid)
  function teilPosten(posten, teile, recht, fragen, kduPasst) {
    for (const t of teile) {
      const diff = c2(t.eigen - t.bescheid);
      const wirkung = teilWirkung(teile, t, kduPasst);
      posten.push({ key: t.key, name: t.name, erwartet: t.eigen, bescheid: t.bescheid, diff, wirkung, recht, eigen: true,
        grund: wirkung === 'pruefen' ? `Anerkannt sind ${eur(t.bescheid)}, die tatsächlichen ${t.key === 'heizung' ? 'Heizkosten' : 'Kosten der Unterkunft ohne Heizung'} betragen ${eur(t.eigen)}.` : null,
        fragen: wirkung === 'pruefen' ? fragen : null });
    }
  }
  // Prüffragen für die Beratung bei gekürzten Kosten der Unterkunft (nicht für das Schreiben an das Amt)
  const KDU_FRAGEN = (norm) => ['Ging der Kürzung eine schriftliche Aufforderung zur Senkung der Kosten voraus (' + norm + ')?', 'Ist die Angemessenheitsgrenze nachvollziehbar begründet?', 'Sind die Heizkosten angemessen (z. B. nach dem Heizspiegel)? Sie werden in tatsächlicher Höhe übernommen, soweit sie angemessen sind.'];
  const z = (x) => (Number.isFinite(+x) ? +x : 0);
  const c2 = (x) => Math.round(x * 100) / 100;

  // e = { personen: [{rolle:'erw'|'kind', alter, schwanger, brutto, netto, sonstiges}], warmwasserDezentral,
  //       miete: {tatsaechlich, heizung}, bescheid: {regel, mehrAE, mehrSchwanger, mehrWW, kdu, einkommen, kindergeld, sofortzuschlag, zahlbetrag} }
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
  // Paar, eine Person bekommt Grundsicherungsgeld (Jobcenter), die andere Grundsicherung (Sozialamt): Jeder Bescheid enthält nur den Anteil einer
  // Person (§ 7 Abs. 1 und 3, § 19 Abs. 1 SGB II; § 41 SGB XII; siehe src/rules.js ggeld.gemischt). Erkennbar am Regelbedarf des Bescheids (genau ein
  // Partner-Satz weniger) oder, ohne Regelbedarf, am Check. Dann nie ein sicheres „zu wenig“, kein Grund (Prüfrunde 9, B6). Test [r9-gemischt]
  function gemischtVorbehalt(res, e, erwZahl, regel, partner) {
    const b = e.bescheid || {}, ohne = b.regel == null || b.regel === '';
    if (erwZahl !== 2 || !(ohne ? e.gemischt : Math.abs(regel - partner - +b.regel) <= TOL)) return res;
    res.posten.forEach((p) => { if (p.wirkung !== 'passt') Object.assign(p, { wirkung: 'pruefen', grund: null, tKey: null, frageRs: 'gemischt', fragen: ['Bekommt eine Person Grundsicherungsgeld vom Jobcenter und die andere Grundsicherung vom Sozialamt? Dann enthält der Bescheid nur den Anteil einer Person; SoLo rechnet das nicht nach.'] }); });
    res.zuWenigImMonat = 0; res.gruende = []; res.gemischt = true;
    return res;
  }
  function pruefe(e, Rules) {
    const R = Rules.RULES;
    const ps = (e.personen || []).filter(Boolean);
    const erw = ps.filter((p) => p.rolle === 'erw');
    const kinder = ps.filter((p) => p.rolle !== 'erw');
    const minderj = kinder.filter((p) => +p.alter < 18);
    // e.ausserhalb: Kinder im Haushalt, die ihren Bedarf selbst decken (nicht in der Bedarfsgemeinschaft). Mehrbedarf für Alleinerziehende (§ 21 Abs. 3:
    // „zusammenleben“) und der höhere Freibetrag (§ 11b Abs. 3: „ein minderjähriges Kind haben“) bleiben
    const minderjHaus = minderj.concat((e.ausserhalb || []).filter((p) => +p.alter < 18));
    const hinweise = [];
    if (!erw.length) hinweise.push('Mindestens eine erwachsene Person angeben.');
    if (erw.length > 2) hinweise.push('Eine Bedarfsgemeinschaft hat höchstens zwei erwachsene Partner. Weitere Erwachsene bitte als eigene Bedarfsgemeinschaft prüfen.');
    if (kinder.some((p) => +p.alter >= 25)) hinweise.push('Kinder ab 25 Jahren bilden eine eigene Bedarfsgemeinschaft und gehören nicht in diese Rechnung.');

    // e.wechselHalb: Ein Kind lebt zum Teil beim anderen Elternteil (Angabe im Check). Kleinste mögliche Beträge: halber Mehrbedarf (BSG, Urteil vom
    // 3.3.2009, B 4 AS 50/07 R), Kinder nur anteilig in der Bedarfsgemeinschaft (Abschlussrunde 9, Fund 2). Test [r9-wechsel]
    // Regelbedarfe (§ 20 SGB II)
    let regel = 0; const regelTeile = [];
    for (const p of ps) { if (p.rolle !== 'erw' && +p.alter >= 25) continue; const r = regelbedarfPerson(p, erw.length, R); regel += e.wechselHalb === true && minderj.includes(p) ? r.betrag / 2 : r.betrag; regelTeile.push(r); }

    // Mehrbedarf Alleinerziehende (§ 21 Abs. 3): 36 % bei einem Kind unter 7 oder 2–3 Kindern unter 16, sonst 12 % je Kind, höchstens 60 %
    let mehrAE = 0;
    if (erw.length === 1 && minderjHaus.length) {
      let p = R.mehr.aeJeKind * minderjHaus.length;
      const u7 = minderjHaus.filter((k) => +k.alter < 7).length, u16 = minderjHaus.filter((k) => +k.alter < 16).length;
      if (u7 >= 1 || (u16 >= 2 && u16 <= 3)) p = Math.max(p, R.mehr.ae36);
      mehrAE = c2(Math.min(p, R.mehr.aeMax) * R.regelbedarf.alleinstehend / (e.wechselHalb ? 2 : 1));
    }
    // Schwangerschaft ab der 13. Woche (§ 21 Abs. 2): 17 % des maßgebenden Regelbedarfs
    let mehrSchw = 0;
    for (const p of ps) if (p.schwanger) mehrSchw += c2(R.mehr.schwanger * regelbedarfPerson(p, erw.length, R).betrag);
    // Dezentrale Warmwasserbereitung (§ 21 Abs. 7)
    let mehrWW = 0;
    if (e.warmwasserDezentral) for (const p of ps) { if (p.rolle !== 'erw' && +p.alter >= 25) continue; mehrWW += c2(wwSatz(p, R) * regelbedarfPerson(p, erw.length, R).betrag); }

    // Einkommen (§§ 11, 11b): Erwerbseinkommen netto minus Erwerbstätigenfreibetrag; sonstiges Einkommen voll, bei Erwachsenen ohne Erwerbseinkommen minus 30 € Versicherungspauschale
    // § 11b Abs. 2b und Abs. 3 Satz 4 SGB II (https://www.gesetze-im-internet.de/sgb_2/__11b.html, abgerufen 14.12.2026; Prüfrunde 4, F1):
    // unter 25 in Schule, Studium, Ausbildung (u. a. nach § 57 SGB III förderungsfähig) oder Freiwilligendienst statt 100 € die Minijob-Grenze
    // (§ 8 Abs. 1a SGB IV) frei, die Stufe 20 % entfällt (Rules.sgb2Freibetrag2b). p.ausb: 'ja' (laut Check), 'nein', '' (unbekannt).
    // Unbekannt und unter 25 mit Erwerbseinkommen: beide Rechnungen; ein Bescheid dazwischen ist „bitte prüfen“, nie „stimmt überein“.
    const mitKindern = minderjHaus.length > 0;
    // Fehlerart „Wert nach heute statt nach Bescheidzeitraum“ (Fable-Prüfung PR #366, ernst): Minijob-Grenze und Kindergeld nie nach dem Tag der
    // Prüfung. Ein Bescheid kann Monate aus 2026 und 2027 umfassen (Bewilligung meist 12 Monate, § 41 Abs. 3 SGB II; Änderungs- und
    // Festsetzungsbescheide auch rückwirkend, Fable-Nachprüfung): Im bekannten Zeitraum (Bescheid 02/2026 bis 12/2027) gilt immer die Spanne
    // beider Werte – gerechnet wird mit dem kleineren Freibetrag (nie ein falsches „zu wenig“), der andere Wert „passt“. Außerhalb (e.datum vor
    // 02/2026 oder ab 2028) gibt es kein sicheres Urteil (zeitVorbehalt).
    const SPANNE = (wert26, wert27) => [wert26, wert27];
    const [mjVon, mjBis] = SPANNE(R.minijob, R.minijob2027 || R.minijob);
    // § 11b Abs. 2b SGB II: p.ausb 'ja' (laut Check), 'nein' (Check: „Nein“ oder Ausbildung nur eines Kindes), '' (unbekannt, z. B. selbst eingetragen)
    const u25 = (p) => p.alter !== '' && p.alter != null && +p.alter < 25;
    // p.alterOffen: Alter nur aus dem Geburtsjahr (bzw. 25. Geburtstag im Bewilligungszeitraum möglich) – unter oder über 25 ist offen
    // (Prüfrunde 5 F6, 15.12.2026): dann nie sicher mit/ohne Abs. 2b, sondern „bitte prüfen“ mit beiden Werten. Ein selbst geändertes Alter gilt als genau.
    // Mit genauem Geburtsdatum (p.geb, aus den Angaben zur Person, unverändertes Alter): am Bescheidmonat gemessen, Monatsprinzip (BA-Weisung § 11b
    // SGB II Rz. 11.153a laut Fable-Nachprüfung PR #373: der Monat zählt, solange die Person darin noch einen Tag unter 25 ist). Ohne Datum
    // des Bescheids: heutiger Monat.
    const gebGenau = (p) => {
      const g = /^(\d{4})-(\d{2})-(\d{2})$/.exec(p.geb || ''); if (!g) return p;
      const dm = /^(\d{4})-(\d{2})/.exec(String(e.datum || '')), jetzt = new Date();
      const m0 = dm ? (+dm[1]) * 12 + (+dm[2] - 1) : jetzt.getFullYear() * 12 + jetzt.getMonth();
      const mB = (+g[1] + 25) * 12 + (+g[2] - 1), amErsten = +g[3] === 1; // Monat des 25. Geburtstags; am 1. geboren: der ganze Monat schon 25
      const letzterU25 = amErsten ? mB - 1 : mB; // letzter Monat mit einem Tag unter 25
      // Nachprüfung Fable PR #375 (ernst, erfundener Grund): Der Bewilligungszeitraum beginnt nicht immer im Bescheidmonat – Weiterbewilligung im
      // Vormonat (Bescheid 11/2026 für 01–12/2027), Erstantrag rückwirkend (§ 37 Abs. 2 Satz 2 SGB II), Änderungsbescheid für einen laufenden
      // Zeitraum, endgültige Festsetzung nach § 41a SGB II. Darum sicher nur mit Abstand: über 25 nur, wenn der letzte Monat unter 25 mehr als
      // 24 Monate vor dem Bescheidmonat liegt; unter 25 nur, wenn er mindestens 14 Monate danach liegt; sonst offen (beide Werte). Test [2b-alter].
      if (letzterU25 < m0 - 24) return Object.assign({}, p, { alter: Math.max(25, +p.alter || 25), alterOffen: false });
      if (letzterU25 >= m0 + 14) return Object.assign({}, p, { alter: Math.min(24, p.alter === '' || p.alter == null ? 24 : +p.alter), alterOffen: false });
      return Object.assign({}, p, { alterOffen: true });
    };
    for (let i = 0; i < ps.length; i++) ps[i] = gebGenau(ps[i]);
    const in2b = (p) => u25(p) && p.ausb === 'ja' && !p.alterOffen;
    const offen2b = (p) => (u25(p) && p.ausb !== 'ja' && p.ausb !== 'nein') || (!!p.alterOffen && p.ausb !== 'nein');
    // Einkommen in einer Variante: Minijob-Grenze m, offene Personen mit (offenAls2b) oder ohne Abs. 2b
    const einkVar = (m, offenAls2b) => {
      let sum = 0; const teile = [];
      for (const p of ps) {
        const b = z(p.brutto), n = z(p.netto), s = z(p.sonstiges);
        let anr = 0, frei = 0;
        if (b > 0 || n > 0) {
          const mit = in2b(p) || (offenAls2b && offen2b(p));
          frei = mit ? Rules.sgb2Freibetrag2b(b > 0 ? b : n, mitKindern, m) : Rules.sgb2Freibetrag(b, mitKindern);
          anr += Math.max(0, n - frei);
        }
        if (s > 0) anr += Math.max(0, s - (p.rolle === 'erw' && !(b > 0) ? 30 : 0));
        sum += anr; if (b || n || s) teile.push({ rolle: p.rolle, alter: p.alter, freibetrag: c2(frei), anrechenbar: c2(anr) });
      }
      return { e: c2(sum), teile };
    };
    const eHi = einkVar(mjVon, false), eLo603 = einkVar(mjVon, true), eLo = einkVar(mjBis, true);
    const einkommen = eHi.e, einkTeile = eHi.teile;
    const mit2b = ps.some((p) => in2b(p) && (z(p.brutto) > 0 || z(p.netto) > 0));
    const offenAusb = eLo603.e < eHi.e - TOL;
    const mjText = mjVon === mjBis ? eur(mjVon) : `${eur(mjVon)} (ab 2027: ${eur(mjBis)})`;
    const kgVolljaehrig = kinder.filter((k) => +k.alter >= 18 && +k.alter < 25 && !(z(k.brutto) > 0) && !(z(k.netto) > 0)).length;
    // Kindergeld: Werte 2026 und 2027 aus Rules.kindergeldFuer (2027 nur nach Verkündung, Schalter „Recht geltend“; kein fester Wert hier)
    // Spanne über den Jahreswechsel (s. o.; außerhalb 02/2026 bis 12/2027: zeitVorbehalt)
    // Wert des Bescheidjahres aus den übergebenen Regeln (Musterbescheide mit eigenen Jahreswerten, z. B. 2023: 250 €), 2027er Wert nur,
    // wenn kindergeldFuer ihn nach dem Schalter wirklich ändert (CI PR #366)
    const kg26 = R.kindergeld, kgAnders = Rules.kindergeldFuer && Rules.kindergeldFuer(2027.5) !== Rules.kindergeldFuer(2026.5);
    const [kgVon, kgBis] = SPANNE(kg26, kgAnders ? Rules.kindergeldFuer(2027.5) : kg26), kgJe = kgVon;
    const kgSumme = (je) => c2(kinder.filter((k) => +k.alter < 25).length * je - kgVolljaehrig * Math.min(R.versPauschale, je));
    const kindergeld = kgSumme(kgVon), kindergeldAlt = kgSumme(kgBis);

    const miete = e.miete || {};
    const kduIst = z(miete.tatsaechlich) + z(miete.heizung);
    const b = e.bescheid || {};
    const posten = [];
    // richtung „bedarf“: zu wenig im Bescheid = zu wenig Geld; richtung „einkommen“: zu viel im Bescheid = zu wenig Geld
    const add = (key, name, erwartet, imBescheid, richtung, recht, grund) => {
      if (imBescheid == null || imBescheid === '') { posten.push({ key, name, erwartet: c2(erwartet), bescheid: null, wirkung: 'fehlt', recht }); return; }
      const ib = z(imBescheid);
      const diff = c2(richtung === 'bedarf' ? erwartet - ib : ib - erwartet); // > 0: zu deinen Lasten
      const wirkung = Math.abs(diff) <= TOL ? 'passt' : diff > 0 ? 'zuWenig' : 'zuViel';
      posten.push({ key, name, erwartet: c2(erwartet), bescheid: ib, diff, wirkung, recht, grund: wirkung === 'zuWenig' ? grund : null });
    };
    // Fehlerart „leeres Feld als 0“ (dritte Prüfrunde 13.12.2026, Fund B): leeres Feld = keine Angabe. Mehrbedarfe zählen leer nur dann als 0,
    // wenn der Regelbedarf aus dem Bescheid eingetragen ist (Bescheid mit Bedarfen, aber ohne diesen Mehrbedarf); Einkommen und Kindergeld
    // nur, wenn eingetragen.
    const leerB = (v) => v == null || v === '', bedarfDa = !leerB(b.regel);
    // 'ae': nur der Mehrbedarf zur Hälfte (Bescheid mit genau halbem Mehrbedarf, keine Angabe im Check)
    const mind = e.wechselHalb ? 'mindestens ' : '';
    const mb = (v) => (leerB(v) ? (bedarfDa ? 0 : null) : v);
    add('regel', 'Regelbedarfe', regel, b.regel, 'bedarf', '§ 20 SGB II, Regelbedarfsstufen', `Für die Bedarfsgemeinschaft ergeben sich Regelbedarfe von ${mind}${eur(regel)} (Stufen ${regelTeile.map((r) => r.stufe).join(', ')}). Im Bescheid sind nur ${eur(z(b.regel))} angesetzt.`);
    if ((mehrAE || z(b.mehrAE)) && mb(b.mehrAE) != null) add('mehrAE', 'Mehrbedarf für Alleinerziehende', mehrAE, mb(b.mehrAE), 'bedarf', '§ 21 Abs. 3 SGB II', `Als alleinerziehende Person mit ${minderjHaus.length} minderjährigen ${minderjHaus.length === 1 ? 'Kind' : 'Kindern'} steht ein Mehrbedarf von ${mind}${eur(mehrAE)} zu. Im Bescheid sind ${eur(z(b.mehrAE))} angesetzt.`);
    if ((mehrSchw || z(b.mehrSchwanger)) && mb(b.mehrSchwanger) != null) add('mehrSchw', 'Mehrbedarf bei Schwangerschaft', mehrSchw, mb(b.mehrSchwanger), 'bedarf', '§ 21 Abs. 2 SGB II', `Ab der 13. Schwangerschaftswoche steht ein Mehrbedarf von 17 % des Regelbedarfs zu (${eur(mehrSchw)}). Im Bescheid sind ${eur(z(b.mehrSchwanger))} angesetzt.`);
    if ((mehrWW || z(b.mehrWW)) && mb(b.mehrWW) != null) add('mehrWW', 'Mehrbedarf für dezentrale Warmwasserbereitung', mehrWW, mb(b.mehrWW), 'bedarf', '§ 21 Abs. 7 SGB II', `Das Warmwasser wird in der Wohnung erzeugt (z. B. Durchlauferhitzer oder Boiler). Dafür steht ein Mehrbedarf von ${eur(mehrWW)} zu. Im Bescheid sind ${eur(z(b.mehrWW))} angesetzt.`);
    // Einkommen: sicher passend zwischen eLo (Abs. 2b für offene Personen, höhere Minijob-Grenze) und eHi (ohne, kleinere Grenze).
    // Liegt der Bescheid über der Rechnung mit Abs. 2b für offene Personen (eLo603), ist das nur „bitte prüfen“ mit beiden Werten und Frage.
    if (!leerB(b.einkommen)) {
      const ib = z(b.einkommen), satz2b = ' Für Personen unter 25 in Schule, Studium oder Ausbildung bleibt vom Lohn mehr frei (§ 11b Abs. 2b SGB II), sofern die Ausbildung förderungsfähig ist.';
      if (ib > eHi.e + TOL) posten.push({ key: 'einkommen', name: 'Angerechnetes Einkommen', erwartet: eHi.e, erwartetAlt: eLo.e < eHi.e - TOL ? eLo.e : null, bescheid: ib, diff: c2(ib - eHi.e), wirkung: 'zuWenig', recht: '§§ 11, 11b SGB II',
        grund: `${einkTeile.some((t) => t.freibetrag > 0) ? `Nach Abzug des Erwerbstätigenfreibetrags (${einkTeile.map((t) => eur(t.freibetrag)).join(', ')}) sind` : 'Es sind'} höchstens ${eur(eHi.e)} anzurechnen.${mit2b ? satz2b : ''} Im Bescheid sind ${eur(ib)} angerechnet.` });
      else if (ib < eLo.e - TOL) posten.push({ key: 'einkommen', name: 'Angerechnetes Einkommen', erwartet: eLo.e, bescheid: ib, diff: c2(ib - eLo.e), wirkung: 'zuViel', recht: '§§ 11, 11b SGB II', grund: null });
      else if (offenAusb && ib > eLo603.e + TOL) posten.push({ key: 'einkommen', name: 'Angerechnetes Einkommen', erwartet: eLo603.e, erwartetAlt: eHi.e, bescheid: ib, diff: c2(ib - eLo603.e), wirkung: 'pruefen', recht: '§ 11b Abs. 2b SGB II',
        grund: `Möglicherweise ist zu viel Einkommen angerechnet: Ist die Person unter 25 Jahren in Schule, Studium oder Ausbildung, bleiben vom Lohn bis ${mjText} frei (§ 11b Abs. 2b SGB II), sofern die Ausbildung förderungsfähig ist. Dann wären höchstens ${eur(eLo603.e)} anzurechnen. Im Bescheid sind ${eur(ib)} angerechnet.`,
        fragen: ['Ist die Person unter 25 in Schule, Studium, Ausbildung oder Freiwilligendienst? Dann gilt der höhere Freibetrag nach § 11b Abs. 2b SGB II, sofern die Ausbildung förderungsfähig ist.'], frageRs: 'ausb2b' });
      else posten.push({ key: 'einkommen', name: 'Angerechnetes Einkommen', erwartet: eHi.e, erwartetAlt: eLo.e < eHi.e - TOL ? eLo.e : null, bescheid: ib, diff: c2(ib - eHi.e), wirkung: 'passt', recht: '§§ 11, 11b SGB II', grund: null });
    }
    if (!leerB(b.kindergeld)) {
      const ib = z(b.kindergeld);
      const kgLo = Math.min(kindergeld, kindergeldAlt), kgHi = Math.max(kindergeld, kindergeldAlt), kgSoll = ib > kgHi ? kgHi : kgLo;
      if (kgHi - kgLo > TOL && ib >= kgLo - TOL && ib <= kgHi + TOL) posten.push({ key: 'kindergeld', name: 'Angerechnetes Kindergeld', erwartet: kindergeld, erwartetAlt: kindergeldAlt, bescheid: ib, diff: c2(ib - kindergeld), wirkung: 'passt', recht: '§ 11 Abs. 1 SGB II', grund: null });
      else add('kindergeld', 'Angerechnetes Kindergeld', kgSoll, b.kindergeld, 'einkommen', '§ 11 Abs. 1 SGB II', `Kindergeld wird je Kind mit ${eur(kgJe)} angerechnet${kgVolljaehrig ? `, bei volljährigen Kindern abzüglich ${eur(R.versPauschale)} Versicherungspauschale (§ 6 Abs. 1 Nr. 1 Grundsicherungsgeld-V)` : ''}, zusammen ${eur(kgSoll)}. Im Bescheid sind ${eur(ib)} angerechnet.`);
    }
    // Unterkunft und Heizung: Kürzung ist nicht automatisch falsch, aber zu prüfen. Eigene Angaben (miete) kommen nie aus dem Bescheid;
    // b.unterkunft / b.heizung = im Bescheid anerkannte Teilbeträge (ohne bzw. nur Heizung), falls dort einzeln ausgewiesen (Prozesstest 13.12.2026).
    // Prüffragen an die Beratung stehen in „fragen“, nie im Grund (der Grund geht in den Widerspruch, Widerspruch.punkteSGB2).
    const teile = teilVergleich(miete, b);
    let kdu = null;
    if (kduIst > 0 && b.kdu != null && b.kdu !== '') {
      const diff = c2(kduIst - z(b.kdu));
      kdu = { tatsaechlich: c2(kduIst), anerkannt: z(b.kdu), gekuerzt: diff > TOL ? diff : 0 };
      posten.push({ key: 'kdu', name: 'Unterkunft und Heizung', erwartet: c2(kduIst), bescheid: z(b.kdu), diff, wirkung: diff > TOL ? 'pruefen' : 'passt', recht: '§ 22 SGB II', eigen: true,
        grund: diff > TOL ? `Anerkannt sind ${eur(z(b.kdu))}, die tatsächlichen Kosten betragen ${eur(kduIst)}.${teileText(teile)} Bedarfe für Unterkunft und Heizung werden in Höhe der tatsächlichen Aufwendungen anerkannt, soweit diese angemessen sind (§ 22 Abs. 1 Satz 1 SGB II).` : null,
        fragen: diff > TOL ? KDU_FRAGEN('§ 22 Abs. 1 SGB II') : null });
    }
    // Teilbeträge immer vergleichen, auch neben dem Gesamtbetrag (Fable PR #366); Grund dann nur beim Gesamtbetrag
    // (mit Gesamtbetrag nur, wenn dieser passt: sonst nennt ihn schon der Posten „Unterkunft und Heizung“, keine doppelte Meldung)
    if (!kdu || !kdu.gekuerzt && Math.abs(kdu.tatsaechlich - kdu.anerkannt) <= TOL) teilPosten(posten, teile, '§ 22 SGB II', KDU_FRAGEN('§ 22 Abs. 1 SGB II'), !!kdu);
    const bedarf = c2(regel + mehrAE + mehrSchw + mehrWW + (kdu ? kdu.anerkannt : kduIst));
    const kgMax = Math.max(kindergeld, kindergeldAlt), kgMin = Math.min(kindergeld, kindergeldAlt);
    const erwartetZahl = c2(Math.max(0, bedarf - einkommen - kgMax));
    // Sofortzuschlag (§ 72 Abs. 1 SGB II, Fassung ab 1.7.2026, https://www.buzer.de/72_SGB_II.htm, abgerufen 24.11.2026): 25 € im Monat
    // je Kind, Jugendlichem und jungem Erwachsenen mit Regelbedarfsstufe 3 bis 6, zusätzlich zum Grundsicherungsgeld; auch wenn nur
    // das Kindergeld den Anspruch entfallen lässt (Satz 2 Nr. 2). Kein Einkommen, keine Kürzung der übrigen Posten. Viele Bescheide
    // weisen ihn gesondert aus und rechnen ihn in den Zahlbetrag ein – Zahlbetrag mit und ohne ihn gilt als richtig. Eigener Posten nur,
    // wenn er im Bescheid eingetragen ist (kein Pflichtfeld).
    const szKinder = regelTeile.filter((r) => r.stufe >= 3).length;
    const szAnspruch = szKinder > 0 && c2(bedarf - einkommen) > 0;
    const sofortzuschlag = szAnspruch ? c2(szKinder * R.sofortzuschlag) : 0;
    if (b.sofortzuschlag != null && b.sofortzuschlag !== '') add('sofort', 'Sofortzuschlag für Kinder', sofortzuschlag, b.sofortzuschlag, 'bedarf', '§ 72 SGB II', `Für jedes Kind (auch volljährige Kinder unter 25) steht zusätzlich ein Sofortzuschlag von ${eur(R.sofortzuschlag)} im Monat zu, zusammen ${eur(sofortzuschlag)}. Im Bescheid sind ${eur(z(b.sofortzuschlag))} angesetzt.`);
    // Zahlbetrag als eigener Posten (Fable-Prüfung PR #366, ernst, Fehlerart „Ergebnisteil nicht in die Gesamtbewertung übernommen“: vorher nur
    // eine Zeile in der Profi-Ansicht, Ratsuchende sahen bei 100 € zu wenig „stimmt überein“). Spanne: kleinster Zahlbetrag (höchstes Einkommen,
    // höheres Kindergeld, ohne Sofortzuschlag) bis größter (Abs. 2b für offene Personen, höhere Minijob-Grenze, mit Sofortzuschlag).
    // Leeres Feld „Mehrbedarf“, aber der Bescheid enthält ihn wohl (Zeile nur „Mehrbedarf“, oder der Zahlbetrag ist höher, als die eingetragenen Posten
    // ergeben): kein sicheres „0,00 € angesetzt“ (Prüfrunde 9, dritte Runde, Fund 1, Test [r9-mehrbedarf])
    // Nur wenn sich das nicht nachrechnen lässt (Posten fehlen), entscheidet später, ob der Zahlbetrag zur ganzen Rechnung passt
    const mehrKlar = ![b.zahlbetrag, b.kdu, b.einkommen].some(leerB) && (!leerB(b.kindergeld) || !kindergeld), mehrRest = mehrKlar ? c2(z(b.zahlbetrag) - Math.max(0, z(b.regel) + z(b.mehrAE) + z(b.mehrSchwanger) + z(b.mehrWW) + z(b.kdu) - z(b.einkommen) - z(b.kindergeld))) : 0;
    const mehrLeer = { mehrAE: leerB(b.mehrAE), mehrSchw: leerB(b.mehrSchwanger), mehrWW: leerB(b.mehrWW) };
    const mehrSoll = c2((mehrLeer.mehrAE ? mehrAE : 0) + (mehrLeer.mehrSchw ? mehrSchw : 0) + (mehrLeer.mehrWW ? mehrWW : 0)), erklaert = (x) => Math.abs(mehrRest - x) <= TOL || Math.abs(mehrRest - x - sofortzuschlag) <= TOL || Math.abs(mehrRest - x - z(b.sofortzuschlag)) <= TOL;
    mehrOffen(posten, mehrLeer, b.mehrSonst, mehrRest > TOL && !erklaert(0));
    if (bedarfDa && !erklaert(0) && !erklaert(mehrSoll) && !erklaert(z(b.mehrSonst))) zeileFehlt(posten, mehrRest);
    if (!leerB(b.zahlbetrag)) {
      const ib = z(b.zahlbetrag), mitBedarf = (eink, kg) => c2(Math.max(0, bedarf - eink - kg));
      const zMin = mitBedarf(eHi.e, kgMax), zMax = c2(mitBedarf(eLo.e, kgMin) + sofortzuschlag), zOffen = mitBedarf(eLo603.e, kgMax);
      const andererGrund = posten.some((p) => p.grund);
      if (ib < zMin - TOL) posten.push({ key: 'zahlbetrag', name: 'Zahlbetrag im Monat', erwartet: zMin, bescheid: ib, diff: c2(zMin - ib), wirkung: 'zuWenig', recht: '§§ 19, 20, 22 SGB II',
        grund: andererGrund ? null : `Nach der Rechnung (Bedarf ${eur(bedarf)} abzüglich anzurechnendes Einkommen und Kindergeld) stehen mindestens ${eur(zMin)} im Monat zu. Bewilligt sind ${eur(ib)}.` });
      else if (ib > zMax + TOL) posten.push({ key: 'zahlbetrag', name: 'Zahlbetrag im Monat', erwartet: zMax, bescheid: ib, diff: c2(zMax - ib), wirkung: 'zuViel', recht: '§§ 19, 20, 22 SGB II', grund: null });
      else if (offenAusb && ib < zOffen - TOL) posten.push({ key: 'zahlbetrag', name: 'Zahlbetrag im Monat', erwartet: zOffen, erwartetAlt: zMin, bescheid: ib, diff: c2(zOffen - ib), wirkung: 'pruefen', recht: '§ 11b Abs. 2b SGB II',
        grund: andererGrund ? null : `Möglicherweise ist der Zahlbetrag zu niedrig: Ist die Person unter 25 Jahren in Schule, Studium oder Ausbildung, bleiben vom Lohn bis ${mjText} frei (§ 11b Abs. 2b SGB II), sofern die Ausbildung förderungsfähig ist. Dann stünden ${eur(zOffen)} im Monat zu. Bewilligt sind ${eur(ib)}.`,
        fragen: ['Ist die Person unter 25 in Schule, Studium, Ausbildung oder Freiwilligendienst? Dann gilt der höhere Freibetrag nach § 11b Abs. 2b SGB II, sofern die Ausbildung förderungsfähig ist.'], frageRs: 'ausb2b' });
      else posten.push({ key: 'zahlbetrag', name: 'Zahlbetrag im Monat', erwartet: zMin, bescheid: ib, diff: c2(zMin - ib), wirkung: 'passt', recht: '§§ 19, 20, 22 SGB II', grund: null });
    }
    // Aufrechnung im Bescheid (Paket 1, Punkt 4, Test [p1-aufr]): Sie mindert die Auszahlung, nicht den Anspruch. Erklärt sie den Unterschied beim
    // Zahlbetrag genau, ist das kein „zu wenig“; erklärt sie ihn zum Teil, nur „bitte prüfen“ ohne Grund. Ob die Aufrechnung selbst stimmt, prüft SoLo nicht.
    aufrechnung(posten, z(b.aufrechnung));
    // Zahlbetrag 0 € und auch mit den ganzen eigenen Wohnkosten bliebe nach der Rechnung nichts (Paket 1, Punkt 3, Test [p1-null]): Die Kürzung kostet
    // kein Geld; im Schreiben kein Grund zu Unterkunft und Heizung, nur die Frage an die Beratung
    if (kdu && kdu.gekuerzt && !leerB(b.zahlbetrag) && z(b.zahlbetrag) <= TOL && c2(Math.max(0, bedarf - kdu.anerkannt + kdu.tatsaechlich - eLo.e - kgMin) + sofortzuschlag) <= TOL) ohneGeld(posten);
    // Einkommen genau um das Kindergeld höher, Feld Kindergeld leer: Das Kindergeld steckt im Betrag, kein Fehler des Amts (Test [r9-gesamteink])
    const ekP = posten.find((p) => p.key === 'einkommen');
    if (ekP && ekP.wirkung === 'zuWenig' && leerB(b.kindergeld) && kindergeld > 0 && [kgMin, kgMax].some((k) => Math.abs(ekP.diff - k) <= TOL)) Object.assign(ekP, { wirkung: 'pruefen', grund: null, fragen: ['Ist im angerechneten Einkommen das Kindergeld schon enthalten? Dann oben beim Einkommen ohne Kindergeld eintragen und das Kindergeld in sein eigenes Feld.'] });
    // Kindergeld fehlt, und beim Einkommen ist der Unterschied größer als beim Zahlbetrag: Ein Teil ist wohl das Kindergeld. Sicher ist nur der Zahlbetrag
    const zbP = posten.find((p) => p.key === 'zahlbetrag');
    if (ekP && ekP.wirkung === 'zuWenig' && leerB(b.kindergeld) && kindergeld > 0 && zbP && zbP.wirkung === 'zuWenig' && ekP.diff > zbP.diff + TOL) {
      Object.assign(ekP, { wirkung: 'pruefen', grund: null, fragen: ['Ist im angerechneten Einkommen das Kindergeld schon enthalten? Dann oben beim Einkommen ohne Kindergeld eintragen und das Kindergeld in sein eigenes Feld.'] });
      if (!posten.some((p) => p.grund)) zbP.grund = `Nach der Rechnung (Bedarf ${eur(bedarf)} abzüglich anzurechnendes Einkommen und Kindergeld) stehen mindestens ${eur(zbP.erwartet)} im Monat zu. Bewilligt sind ${eur(zbP.bescheid)}.`;
    }
    // Zu wenig im Monat: mit Zahlbetrag dessen Unterschied (das Geld, das fehlt), sonst die Summe der Posten
    const zp = posten.find((p) => p.key === 'zahlbetrag');
    mehrOffen(posten, mehrLeer, 0, !mehrKlar && !!zp && (zp.wirkung === 'passt' || zp.wirkung === 'zuViel'));
    const zuWenig = zp && zp.wirkung === 'zuWenig' ? zp.diff : c2(posten.filter((p) => p.wirkung === 'zuWenig' && p.key !== 'zahlbetrag').reduce((s, p) => s + p.diff, 0));
    const res = { posten, kdu, hinweise, erwartet: { regel, mehrAE, mehrSchw: c2(mehrSchw), mehrWW: c2(mehrWW), einkommen: c2(einkommen), kindergeld, bedarf, zahlbetrag: erwartetZahl, sofortzuschlag, zahlbetragMitSofortzuschlag: c2(erwartetZahl + sofortzuschlag) },
      zuWenigImMonat: zuWenig, gruende: posten.filter((p) => (p.wirkung === 'zuWenig' || p.wirkung === 'pruefen') && p.grund),
      mit2b, minijob: mjVon, minijobBis: mjBis };
    // Zahlbetrag mit oder ohne Sofortzuschlag: Passt der Bescheid zu einer der beiden Varianten, gilt er als richtig. Sonst wird vorsichtig
    // ohne Sofortzuschlag verglichen (er kann gesondert ausgezahlt sein) und sofortzuschlagMoeglich nennt den Betrag, der dazukommen kann.
    if (b.zahlbetrag != null && b.zahlbetrag !== '') {
      const ib = z(b.zahlbetrag), mit = c2(erwartetZahl + sofortzuschlag);
      const mitSZ = sofortzuschlag > 0 && Math.abs(erwartetZahl - ib) > TOL && Math.abs(mit - ib) <= TOL;
      const erw = mitSZ ? mit : erwartetZahl;
      res.zahlbetrag = { bescheid: ib, erwartet: erw, mitSofortzuschlag: mitSZ, diff: c2(erw - ib),
        sofortzuschlagMoeglich: !mitSZ && Math.abs(erwartetZahl - ib) > TOL ? sofortzuschlag : 0 };
    }
    res.grenzen = 'Nicht geprüft: Freibetrag nach § 11b Abs. 2b SGB II bei Freiwilligendienst, Schule unter Klasse 10 und Berufsvorbereitung (SoLo nimmt nur die Angabe „in Ausbildung“ aus dem Check), kostenaufwändige Ernährung, Mehrbedarf bei Behinderung, einmalige Bedarfe, Sanktionen, Aufrechnungen, Einkommen aus Selbständigkeit, Überschuss beim Kindergeld, Versicherungspauschale bei minderjährigen Kindern mit eigener Versicherung, Kindergeld für volljährige Kinder nur, wenn es tatsächlich gezahlt wird (Schule, Ausbildung, Studium), Angemessenheit der Miete, Sofortzuschlag für ein Kind, dessen eigenes Einkommen (ohne Kindergeld) seinen Bedarf deckt (dann möglicherweise kein Sofortzuschlag).';
    return zeitVorbehalt(gemischtVorbehalt(res, e, erw.length, regel, R.regelbedarf.partner), e.datum);
  }
  // Netz gegen übersehene Zeilen: Ergeben die eingetragenen Posten weniger als den Zahlbetrag, fehlt oben wohl eine Zeile des Bescheids oder sie ist falsch
  // gelesen. Was sich damit erklären lässt (Abweichung höchstens so groß wie die Lücke), ist kein sicherer Grund (sechste Runde, Fund 1, Test [r9-zeilen])
  function zeileFehlt(posten, luecke) {
    if (!(luecke > TOL)) return;
    posten.forEach((p) => { if ((p.wirkung === 'zuWenig' || (p.wirkung === 'pruefen' && p.grund)) && Math.abs(p.diff) <= luecke + TOL) Object.assign(p, { wirkung: 'pruefen', grund: null, frageRs: 'zeile', fragen: ['Die Beträge aus dem Bescheid ergeben zusammen nicht den Zahlbetrag. Steht im Bescheid noch eine Zeile, die oben fehlt, oder ein anderer Betrag?'] }); });
  }
  // Aufrechnung (Paket 1, Punkt 4): a = Betrag der Aufrechnung im Monat aus dem Brief. Auch für die Grundsicherung im Alter (bescheid-gsa.js)
  const AUFR_FRAGE = 'Im Bescheid steht eine Aufrechnung. Ist der eingetragene Zahlbetrag der Betrag nach der Aufrechnung? Dann ist er niedriger als der Anspruch. Ob die Aufrechnung richtig ist, kann eine Beratungsstelle prüfen.';
  function aufrechnung(posten, a) {
    const p = posten.find((x) => x.key === 'zahlbetrag'); if (!(a > 0) || !p || p.wirkung !== 'zuWenig') return;
    if (Math.abs(p.diff - a) <= TOL) Object.assign(p, { wirkung: 'passt', grund: null, aufrechnung: a });
    else if (p.diff < a + TOL) Object.assign(p, { wirkung: 'pruefen', grund: null, frageRs: 'aufr', fragen: [AUFR_FRAGE] });
  }
  // Kürzung der Wohnkosten ohne Folge für das Geld (Zahlbetrag 0 € bleibt 0 €): kein Grund im Schreiben, nur eine Frage an die Beratung (Paket 1, Punkt 3)
  const NULL_FRAGE = 'Auch mit den ganzen Wohnkosten bliebe nach dieser Rechnung kein Anspruch auf Geld. Die Kürzung ändert den Zahlbetrag deshalb wohl nicht. Bitte im Einzelfall prüfen.';
  function ohneGeld(posten) {
    posten.forEach((p) => { if (['kdu', 'unterkunft', 'heizung', 'mietfrage'].indexOf(p.key) >= 0 && (p.wirkung === 'pruefen' || p.wirkung === 'zuWenig')) Object.assign(p, { wirkung: 'pruefen', grund: null, tKey: null, fragen: [NULL_FRAGE].concat(p.fragen || []) }); });
  }
  // Posten „Mehrbedarf“ mit leerem Feld: sonst = Betrag einer Zeile „Mehrbedarf“ ohne Art aus dem Brief. Genau die erwartete Summe → passt, sonst offen
  function mehrOffen(posten, leer, sonst, offen) {
    const l = posten.filter((p) => leer[p.key] && p.wirkung === 'zuWenig'), gelesen = Number(sonst) || 0; if (!l.length || !(offen || gelesen > 0)) return;
    const genau = gelesen > 0 && Math.abs(gelesen - l.reduce((s, p) => s + p.erwartet, 0)) <= 1;
    l.forEach((p) => Object.assign(p, genau ? { bescheid: p.erwartet, diff: 0, wirkung: 'passt', grund: null } : { bescheid: null, wirkung: 'pruefen', grund: null, frageRs: 'mehrbedarf', fragen: ['Steht im Bescheid ein Betrag bei „Mehrbedarf“, auch ohne genaue Bezeichnung? Dann oben beim passenden Mehrbedarf eintragen. Fehlt er ganz, ist der Bescheid an dieser Stelle zu niedrig.'] }));
  }
  var EUR = null; // Formatierer einmal anlegen (toLocaleString legt bei jedem Aufruf einen neuen an; Leistungs-Benchmark 01.12.2026)
  function eur(x) { return (EUR || (EUR = new Intl.NumberFormat('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }))).format(Math.round(x * 100) / 100) + ' €'; }

  // Miet-Frage (Entscheidung David 20.12.2026; Rechtsprüfung 20.12.2026, Entwurf claude/entwurf-miet-frage-2026-12-20.md; Test [miet-frage]): Ist die Miete ohne
  // Heizung gekürzt, klären wenige Fragen, ob das sicher zu wenig ist. § 22 Abs. 1 SGB II, § 35 SGB XII (über § 42a SGB XII), Fassung seit 01.07.2026,
  // https://www.gesetze-im-internet.de/sgb_2/__22.html, https://www.gesetze-im-internet.de/sgb_12/__35.html, abgerufen 20.12.2026.
  // e: { sa, ist, anerkannt, gesamtDiff (Kürzung von Miete und Heizung zusammen, null = unbekannt), datum }, a: { aus, jahr, grenze, brief }
  // Ergebnis: null (nichts gekürzt) | { stand: 'frage'|'sicher'|'pruefen', naechste, grund, betrag, soll, bisZu }
  const MF_AB = '2026-07-01';
  function mietFrage(e, a) {
    a = a || {}; const ist = z(e.ist), an = z(e.anerkannt), fehlt = Math.min(c2(ist - an), e.gesamtDiff == null ? Infinity : c2(e.gesamtDiff));
    if (!(ist > 0) || !(an > 0) || !(fehlt > TOL)) return null;
    const frage = (n) => ({ stand: 'frage', naechste: n }), pruefen = (g) => ({ stand: 'pruefen', grund: g });
    if (!(String(e.datum || '') >= MF_AB)) return pruefen('alt'); // vorher galt das 1,5-Fache nicht; ohne Datum ebenso
    if (!a.aus) return frage('aus');
    if (a.aus !== 'nein') return pruefen(a.aus === 'weiss' ? 'weiss' : 'aus');
    if (!a.jahr) return frage('jahr');
    const g = +a.grenze > 0 ? +a.grenze : 0;
    if (a.jahr !== 'ja') {
      if (!a.brief) return frage('brief');
      if (a.brief === 'weiss') return pruefen('brief');
      if (a.brief === 'lang') return pruefen('lang');
    }
    // Die Grenze wird nie aus der anerkannten Miete geschlossen, solange das Amt schon das 1,5-Fache anerkannt haben kann (erstes Jahr oder unklar)
    if (!g && a.grenze !== 'weiss') return frage('grenze');
    if (!g && a.jahr !== 'nein') return pruefen('grenze');
    const soll = c2(Math.min(ist, 1.5 * (g || an))), betrag = c2(Math.min(soll - an, fehlt));
    if (!(betrag > TOL)) return pruefen('deckel');
    return { stand: 'sicher', grund: a.jahr === 'ja' ? 'jahr' : a.brief === 'kurz' ? 'frueh' : 'ohne', betrag, soll, bisZu: !g };
  }
  // Wie viel mehr Geld bringt die höhere Miete wirklich? r: Prüfung des Bescheids, weit: dieselbe Prüfung mit der höheren Miete, kap: offenes Einkommen im
  // Monat. Ist das Einkommen hoch oder zahlt das Amt schon mehr, als seine Posten ergeben, fehlt weniger oder nichts (Prüfung PR #415, E2/E3)
  function mietDeckel(m, r, weit, kap) {
    if (!m || m.stand !== 'sicher') return m;
    const zp = r.posten.find((p) => p.key === 'zahlbetrag'), wz = weit.posten.find((p) => p.key === 'zahlbetrag'), rechnung = c2(weit.erwartet.zahlbetrag - r.erwartet.zahlbetrag);
    let mehr;
    if (!zp) mehr = kap > 0 ? Math.min(rechnung, c2(weit.erwartet.zahlbetrag - kap)) : rechnung;
    else {
      mehr = c2((weit.zuWenigImMonat || 0) - (r.zuWenigImMonat || 0));
      // Zahlbetrag passt genau zur Rechnung (auch mit Sofortzuschlag): Es fehlt der Unterschied beider Rechnungen
      if (zp.wirkung === 'passt' && r.zahlbetrag && Math.abs(r.zahlbetrag.diff) <= TOL && wz && !wz.frageRs) mehr = Math.max(mehr, rechnung);
    }
    if (mehr >= m.betrag - 0.005) return m;
    return mehr > TOL ? Object.assign({}, m, { betrag: mehr, anspruch: true }) : { stand: 'pruefen', grund: 'anspruch' };
  }
  // Satz für das Schreiben an das Amt
  function mietSatz(m, an, sa) {
    const P = sa ? { jahr: '§ 35 Abs. 1 Satz 2, 3 und 7 SGB XII', mit: '§ 35 Abs. 2 Satz 2 SGB XII', sechs: '§ 35 Abs. 3 Satz 2 SGB XII', frueh: '§ 35 Abs. 3 Satz 2 SGB XII' }
      : { jahr: '§ 22 Abs. 1 Satz 2, 3 und 6 SGB II', mit: '§ 22 Abs. 1a Satz 2 SGB II', sechs: '§ 22 Abs. 1 Satz 9 SGB II', frueh: '§ 22 Abs. 1 Satz 9 und 10 SGB II' };
    const ende = ` Anerkannt sind ${eur(an)} Miete ohne Heizung. ${m.anspruch ? 'Beim Zahlbetrag fehlen dadurch' : 'Es fehlen'} ${m.bisZu ? 'bis zu ' : ''}${eur(m.betrag)} im Monat${m.grund === 'jahr' ? ' bis zum Ende der Karenzzeit' : ''}.`;
    if (m.grund === 'jahr') return `Die Karenzzeit von einem Jahr läuft noch. Die Aufwendungen für die Unterkunft sind in tatsächlicher Höhe anzuerkennen, höchstens bis zum Eineinhalbfachen der abstrakt angemessenen Aufwendungen (${P.jahr}).` + ende;
    if (m.grund === 'ohne') return `Vor der Absenkung wurde mir nicht mitgeteilt, dass und in welcher Höhe meine Aufwendungen für die Unterkunft als unangemessen gelten (${P.mit}). Eine Senkung war mir deshalb nicht möglich. Die Aufwendungen sind in der Regel weiter anzuerkennen (${P.sechs}).` + ende;
    return `Seit der Mitteilung, dass meine Aufwendungen für die Unterkunft zu hoch sind, waren bei der Absenkung weniger als sechs Monate vergangen. Die Aufwendungen sind in der Regel bis zu sechs Monate weiter anzuerkennen (${P.frueh}).${sa ? '' : ' Die Karenzzeit zählt dabei nicht mit.'}` + ende;
  }
  const MF_FRAGE = {
    alt: 'Für Bescheide vor Juli 2026 galten andere Regeln zur Miete. Bitte mit der Beratung klären.',
    aus: 'In diesem Fall darf das Amt manchmal sofort weniger Miete anerkennen. Bitte im Einzelfall prüfen (Umzug ohne Zusicherung, Anteil anderer Personen, Quadratmeter-Grenze, besondere Wohnformen).',
    weiss: 'Bitte zuerst die erste Frage klären: Umzug, weitere Personen in der Wohnung und Quadratmeter-Grenze ändern die Antwort.',
    anspruch: 'Es ist nicht sicher, dass durch die Kürzung Geld fehlt: Das Einkommen ist hoch, eine Angabe ist noch offen oder das Amt zahlt schon mehr, als seine Posten ergeben. Bitte im Einzelfall prüfen.',
    brief: 'Gab es vor der Kürzung eine Mitteilung, dass die Miete zu hoch ist? Suche nach „Kosten der Unterkunft“ und „angemessen“ in Briefen und früheren Bescheiden oder frage das Amt.',
    lang: 'Die Kürzung kann erlaubt sein. Ausnahmen prüfen: Krankheit, Pflege, Kinder, Todesfall im Haushalt, Umzug lohnt sich nicht, gesucht und nichts gefunden, Haushalt kleiner geworden, Grenze falsch berechnet.',
    grenze: 'Im ersten Jahr zahlt das Amt die ganze Miete, aber höchstens das 1,5-Fache der Grenze. Frage das Amt nach der Grenze, die es für angemessen hält.',
    deckel: 'Das Amt hat mindestens das 1,5-Fache der Grenze anerkannt. Mehr ist in der Regel nicht möglich. Im ersten Jahr kann es mit Kindern oder aus zwingendem Grund mehr anerkennen.'
  };
  // Ergebnis der Prüfung mit den Antworten verbinden (nur Beratungsansicht): sicher → eigener Posten mit Grund, sonst genauere Frage
  function mitMietFrage(res, m, e) {
    if (!m || m.stand === 'frage') return res;
    const norm = e.sa ? '§§ 35, 42a SGB XII' : '§ 22 SGB II', i = res.posten.findIndex((p) => p.key === 'kdu' && p.wirkung === 'pruefen'); if (i < 0) return res;
    const alt = res.posten[i], posten = res.posten.slice();
    // „anspruch“: Es fehlt sicher kein Geld durch die Kürzung → kein Grund im Schreiben (Paket 1, Punkt 3, Test [p1-null])
    if (m.stand === 'pruefen') posten[i] = Object.assign({}, alt, { fragen: [MF_FRAGE[m.grund]] }, m.grund === 'anspruch' ? { grund: null, tKey: null } : null);
    else {
      const neu = [{ key: 'mietfrage', name: 'Miete ohne Heizung', erwartet: m.soll, bescheid: c2(z(e.anerkannt)), diff: m.betrag, wirkung: 'zuWenig', recht: norm, grund: mietSatz(m, z(e.anerkannt), e.sa), fragen: null }];
      // Heizkosten bleiben eine Frage (keine Karenzzeit, Einzelfall)
      if (e.heizIst != null && e.heizAn != null && c2(e.heizIst - e.heizAn) > TOL) teilPosten(neu, [{ key: 'heizung', name: 'Heizkosten', eigen: c2(+e.heizIst), bescheid: c2(+e.heizAn) }], norm, KDU_FRAGEN(norm).slice(2), false);
      posten.splice(i, 1, ...neu);
    }
    return Object.assign({}, res, { posten, gruende: posten.filter((p) => (p.wirkung === 'zuWenig' || p.wirkung === 'pruefen') && (p.grund || p.tKey)), zuWenigImMonat: c2((res.zuWenigImMonat || 0) + (m.betrag || 0)) });
  }

  return { pruefe, aufrechnung, ohneGeld, mietFrage, mitMietFrage, mietDeckel, mietSatz, MF_FRAGE, regelbedarfPerson, eur, teilVergleich, teileText, teilPosten, KDU_FRAGEN };
})();
if (typeof module !== 'undefined') module.exports = BescheidSGB2;
