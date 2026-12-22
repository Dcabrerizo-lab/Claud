// Bescheid-Check Grundsicherung im Alter und bei Erwerbsminderung (SGB XII, 4. Kapitel) – Erweiterung, nicht Teil der App 1.2.0
// Vergleicht den Bescheid des Sozialamts (Monat, ganze Einsatzgemeinschaft) mit der Rechnung nach dem SGB XII.
// Werte aus der App (src/rules.js): Regelbedarfsstufen, Mehrbedarf Merkzeichen G 17 %, Warmwasser, Grundrentenfreibetrag, Freibetrag Arbeit.
// Zusätzlich zur App: Freibetrag für zusätzliche Altersvorsorge (Betriebsrente, Riester, private Rente), § 82 Abs. 4 SGB XII.
// Rechtsgrundlagen: §§ 27a, 30 (Mehrbedarfe), 35/42a (Unterkunft), 42, 43, 82 (Einkommen, Abs. 2 Abzüge, Abs. 3 Arbeit, Abs. 4 Altersvorsorge), 82a (Grundrente) SGB XII.
const BescheidGSA = (function () {
  'use strict';
  const TOL = 1;
  const z = (x) => (Number.isFinite(+x) ? +x : 0);
  const c2 = (x) => Math.round(x * 100) / 100;

  // Freibeträge je Person
  function freiGrundrente(n, R) { return n > 0 ? Math.min(R.grundrente.sockel + R.grundrente.quote * Math.max(0, n - R.grundrente.sockel), R.grundrente.max * R.regelbedarf.alleinstehend, n) : 0; }
  // § 82 Abs. 4 SGB XII: 100 € + 30 % des übersteigenden Betrags, höchstens 50 % der Regelbedarfsstufe 1 (gleiche Zahlen wie § 82a)
  function freiVorsorge(n, R) { return freiGrundrente(n, R); }
  // § 82 Abs. 3 Satz 1: 30 % des Einkommens aus Arbeit, höchstens 50 % der Regelbedarfsstufe 1
  // Bezugsgröße: viele Sozialämter rechnen die 30 % vom Brutto (Fachanweisung Hamburg §§ 82–84 SGB XII, Stand 1.1.2022, Ziff. 5.6; Verwaltungs-
  // anweisung Bremen zu § 82, 20.2.2019; Kreis Viersen 82.5.3; Abruf 26.11.2026), der Wortlaut sagt nur „Einkommen“. b = Bruttolohn (freiwillig):
  // dann 30 % vom Brutto, nie mehr als das Netto. Ohne b wie bisher vom Netto.
  function freiArbeit(n, R, b) { return n > 0 ? Math.min(R.gsaArbeit.quote * (b > n ? b : n), R.gsaArbeit.max * R.regelbedarf.alleinstehend, n) : 0; }

  // e = { personen: [{ mzG, renteNetto, renteBrutto (gesetzliche Rente vor Kranken- und Pflegeversicherung, für § 82a), grundrente33, zusatzRente, lohnNetto, lohnBrutto (freiwillig, § 82 Abs. 3), sonstiges, versicherungen }], warmwasserDezentral,
  //       miete: { tatsaechlich, heizung }, bescheid: { regel, mehrG, mehrWW, kdu, einkommen, zahlbetrag } }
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
    const R = Rules.RULES, ps = (e.personen || []).filter(Boolean).slice(0, 2);
    const n = Math.max(1, ps.length);
    // e.heim: Variante „besondere Wohnform“ (Regelbedarfsstufe 2, Anlage zu § 28 SGB XII), siehe pruefeGSA in vorschau.js
    const regelP = n === 2 || e.heim ? R.regelbedarf.partner : R.regelbedarf.alleinstehend;
    const regel = regelP * n;
    const mehrG = c2(ps.filter((p) => p.mzG).length * c2(R.mehr.g * regelP));
    const mehrWW = e.warmwasserDezentral ? c2(n * c2(R.mehr.ww.erw * regelP)) : 0;
    // Werkstatt für behinderte Menschen (p.wfbm, laut Check): § 82 Abs. 3 Satz 2 SGB XII, ein Achtel der Regelbedarfsstufe 1 und 50 % des übersteigenden
    // Entgelts (https://www.gesetze-im-internet.de/sgb_12/__82.html), gleicher Weg wie src/rules.js. Ob im Lohn das Arbeitsförderungsgeld (52 €) steckt,
    // das nicht zählt, ist offen: afoeg = so viel kleiner darf das Einkommen sein und passt noch. Test [r9-wfbm]
    const werkstatt = (x) => Math.min(x, R.wfbm.achtel * R.regelbedarf.alleinstehend + R.wfbm.rest * Math.max(0, x - R.wfbm.achtel * R.regelbedarf.alleinstehend));
    let afoeg = 0;
    let einkommen = 0, einkommenN = 0; const teile = [];
    for (const p of ps) {
      const rente = z(p.renteNetto), zus = z(p.zusatzRente), lohn = z(p.lohnNetto), lohnB = z(p.lohnBrutto), sonst = z(p.sonstiges), vers = z(p.versicherungen);
      // § 82a Abs. 1 SGB XII (https://www.gesetze-im-internet.de/sgb_12/__82a.html, Abruf 21.11.2026): Freibetrag aus der gesetzlichen Rente
      // brutto (Broschüre Rentenversicherung „Die Grundsicherung“ 5/2026, S. 18). Ohne Brutto aus dem Netto (kann zu klein sein, Hinweis in grenzen).
      const brutto = Math.max(rente, z(p.renteBrutto));
      const fG = p.grundrente33 ? Math.min(rente, freiGrundrente(brutto, R)) : 0, fV = freiVorsorge(zus, R), fA = p.wfbm ? werkstatt(lohn) : freiArbeit(lohn, R, lohnB), fAN = p.wfbm ? fA : freiArbeit(lohn, R);
      if (p.wfbm) { const ohne = Math.max(0, lohn - (lohn <= R.wfbm.afoegBis ? R.wfbm.afoeg : 0)); /* § 59 SGB IX: genau 351 € kann bis 52 € enthalten (Toleranz), Test [p5-wfbm] */ afoeg += lohn - fA - (ohne - werkstatt(ohne)); }
      const anr = Math.max(0, rente - fG + zus - fV + lohn - fA + sonst - vers);
      einkommen += anr; einkommenN += Math.max(0, rente - fG + zus - fV + lohn - fAN + sonst - vers);
      teile.push({ freiGrundrente: c2(fG), freiVorsorge: c2(fV), freiArbeit: c2(fA), freiArbeitNetto: c2(fAN), versicherungen: c2(vers), anrechenbar: c2(anr) });
    }
    // einkommen: mit 30 % vom Brutto (wenn angegeben); einkommenN: mit 30 % vom Netto (wie vor dem 26.11.2026)
    einkommen = c2(einkommen); einkommenN = c2(einkommenN);
    const m = e.miete || {}, kduIst = c2(z(m.tatsaechlich) + z(m.heizung));
    const b = e.bescheid || {};
    const leer = (v) => v == null || v === '';
    const posten = [];
    const add = (key, name, erwartet, imBescheid, richtung, recht, grund) => {
      if (leer(imBescheid)) return;
      const ib = z(imBescheid), diff = c2(richtung === 'bedarf' ? erwartet - ib : ib - erwartet);
      const w = Math.abs(diff) <= TOL ? 'passt' : diff > 0 ? 'zuWenig' : 'zuViel';
      posten.push({ key, name, erwartet: c2(erwartet), bescheid: ib, diff, wirkung: w, recht, grund: w === 'zuWenig' ? grund : null });
    };
    add('regel', 'Regelbedarf', regel, b.regel, 'bedarf', '§ 27a SGB XII, Regelbedarfsstufen', `Für ${n === 2 ? 'ein Paar 2 × ' + eur(regelP) : 'eine alleinstehende Person'} beträgt der Regelbedarf ${eur(regel)}. Im Bescheid sind nur ${eur(z(b.regel))} angesetzt.`);
    // Fehlerart „leeres Feld als 0“ (dritte Prüfrunde 13.12.2026, Fund B): Ein leeres Feld ist keine Angabe des Bescheids. Ein fehlender Mehrbedarf
    // zählt nur dann als 0, wenn der Regelbedarf aus dem Bescheid eingetragen ist (Bescheid mit Bedarfen ohne diesen Mehrbedarf); das
    // angerechnete Einkommen nur, wenn es eingetragen ist.
    const bedarfDa = !leer(b.regel);
    if ((mehrG || z(b.mehrG)) && (bedarfDa || !leer(b.mehrG))) add('mehrG', 'Mehrbedarf Merkzeichen G', mehrG, leer(b.mehrG) ? 0 : b.mehrG, 'bedarf', '§ 30 Abs. 1 SGB XII', `Mit Merkzeichen G im Schwerbehindertenausweis und Erreichen der Altersgrenze oder voller Erwerbsminderung steht ein Mehrbedarf von 17 % des Regelbedarfs zu (${eur(mehrG)}). Im Bescheid sind ${eur(z(b.mehrG))} angesetzt.`);
    if ((mehrWW || z(b.mehrWW)) && (bedarfDa || !leer(b.mehrWW))) add('mehrWW', 'Mehrbedarf für dezentrale Warmwasserbereitung', mehrWW, leer(b.mehrWW) ? 0 : b.mehrWW, 'bedarf', '§ 30 Abs. 7 SGB XII', `Das Warmwasser wird in der Wohnung erzeugt (z. B. Durchlauferhitzer oder Boiler). Dafür stehen ${eur(mehrWW)} zu. Im Bescheid sind ${eur(z(b.mehrWW))} angesetzt.`);
    const welche = [];
    if (teile.some((t) => t.freiGrundrente)) welche.push('Grundrentenfreibetrag (§ 82a)');
    if (teile.some((t) => t.freiVorsorge)) welche.push('Freibetrag für Betriebs-, Riester- oder private Rente (§ 82 Abs. 4)');
    if (teile.some((t) => t.freiArbeit)) welche.push('Freibetrag für Arbeit (§ 82 Abs. 3)');
    if (teile.some((t) => t.versicherungen)) welche.push('Versicherungsbeiträge (§ 82 Abs. 2)');
    const hatEink = !leer(b.einkommen);
    const ibE = leer(b.einkommen) ? 0 : z(b.einkommen);
    // Bruttolohn angegeben und der Bescheid passt nur zur Rechnung mit 30 % vom Netto: kein Fehler, sondern „prüfen“ mit vorsichtigem Hinweis
    // (die Bezugsgröße ist nicht höchstrichterlich geklärt). Liegt der Bescheid noch über der Netto-Rechnung, bleibt es „zu wenig“, gemessen an der Netto-Rechnung.
    // Fable-Nachprüfung Nr. 6 (26.11.2026): „offenbar vom Netto“ nur, wenn der Bescheid zur Netto-Rechnung passt (± 1 €). Liegt er dazwischen,
    // hat das Amt anders gerechnet: neutraler Hinweis (bp.sa.zwischen), ebenfalls „prüfen“.
    const zwischen = hatEink && einkommenN - einkommen > TOL && ibE - einkommen > TOL && einkommenN - ibE > TOL;
    if (zwischen) {
      const diff = c2(ibE - einkommen);
      posten.push({ key: 'einkommen', name: 'Angerechnetes Einkommen', erwartet: einkommen, bescheid: ibE, diff, wirkung: 'pruefen', recht: '§ 82 Abs. 3 Satz 1 SGB XII',
        tKey: 'bp.sa.zwischen', tP: { diff: eur(diff) },
        grund: `Das angerechnete Einkommen liegt um ${eur(diff)} im Monat über der Rechnung mit einem Freibetrag von 30 % des Bruttoeinkommens (§ 82 Abs. 3 Satz 1 SGB XII; z. B. Fachanweisung Hamburg zu §§ 82–84 SGB XII, Ziff. 5.6; Verwaltungsanweisung Bremen zu § 82 SGB XII). Es entspricht auch nicht der Rechnung mit 30 % des Nettoeinkommens (${eur(einkommenN)}). Die Berechnung des Freibetrags ist nicht nachvollziehbar.` });
    } else if (hatEink && einkommenN - einkommen > TOL && ibE - einkommen > TOL && Math.abs(ibE - einkommenN) <= TOL) {
      const diff = c2(ibE - einkommen), fAN = teile.reduce((s, t) => s + t.freiArbeitNetto, 0), fAB = teile.reduce((s, t) => s + t.freiArbeit, 0);
      posten.push({ key: 'einkommen', name: 'Angerechnetes Einkommen', erwartet: einkommen, bescheid: ibE, diff, wirkung: 'pruefen', recht: '§ 82 Abs. 3 Satz 1 SGB XII',
        tKey: 'bp.sa.nettoFrei', tP: { diff: eur(diff) },
        grund: `Der Freibetrag für Erwerbseinkommen (§ 82 Abs. 3 Satz 1 SGB XII) wurde offenbar aus dem Nettolohn berechnet (${eur(fAN)} statt ${eur(fAB)}). Nach verbreiteter Verwaltungspraxis sind 30 % des Bruttoeinkommens abzusetzen (z. B. Fachanweisung Hamburg zu §§ 82–84 SGB XII, Ziff. 5.6; Verwaltungsanweisung Bremen zu § 82 SGB XII). Das anzurechnende Einkommen wäre damit um ${eur(diff)} im Monat niedriger.` });
    } else if (hatEink) add('einkommen', 'Angerechnetes Einkommen', ibE - einkommenN > TOL ? einkommenN : einkommen, ibE, 'einkommen', '§§ 82, 82a SGB XII',
      `Anzurechnen sind höchstens ${eur(einkommenN)}${welche.length ? `, weil abzuziehen sind: ${welche.join(', ')}, zusammen ${eur(teile.reduce((s, t) => s + t.freiGrundrente + t.freiVorsorge + t.freiArbeitNetto + t.versicherungen, 0))}` : ''}. Im Bescheid sind ${eur(z(b.einkommen))} angerechnet.` +
      (einkommenN - einkommen > TOL ? ` Werden die 30 % vom Bruttolohn berechnet, wie viele Sozialämter es tun, sind es nur ${eur(einkommen)}.` : ''));
    if (afoeg > 0) posten.forEach((p) => { if (p.key === 'einkommen' && p.wirkung === 'zuViel' && -p.diff <= afoeg + TOL) Object.assign(p, { wirkung: 'passt', erwartetAlt: c2(p.erwartet - afoeg) }); });
    // Eigene Miete/Heizung kommen nie aus dem Bescheid; b.unterkunft / b.heizung = im Bescheid einzeln anerkannte Teilbeträge (Prozesstest 13.12.2026).
    // Prüffragen an die Beratung in „fragen“, nicht im Grund (der Grund geht in den Widerspruch).
    const kTeile = [];
    const zahlDa = (v) => !leer(v) && Number.isFinite(+v), miete = m;
    if (zahlDa(miete.tatsaechlich) && zahlDa(b.unterkunft)) kTeile.push({ key: 'unterkunft', name: 'Miete mit Nebenkosten (ohne Heizung)', eigen: c2(+miete.tatsaechlich), bescheid: c2(+b.unterkunft) });
    if (zahlDa(miete.heizung) && zahlDa(b.heizung)) kTeile.push({ key: 'heizung', name: 'Heizkosten', eigen: c2(+miete.heizung), bescheid: c2(+b.heizung) });
    // Kostensenkungsaufforderung: § 35 Abs. 2 und 3 SGB XII (Zitat nach der Fable-Rechtsprüfung 13.12.2026),
    // https://www.gesetze-im-internet.de/sgb_12/__35.html (abgerufen 13.12.2026)
    const FRAGEN = ['Hat das Amt vorher mitgeteilt, dass die Kosten zu hoch sind, und zur Senkung aufgefordert (§ 35 Abs. 2 und 3 SGB XII)?', 'Ist die Angemessenheitsgrenze nachvollziehbar begründet?', 'Sind die Heizkosten angemessen (z. B. nach dem Heizspiegel)?'];
    let kdu = null;
    if (kduIst > 0 && !leer(b.kdu)) {
      const diff = c2(kduIst - z(b.kdu));
      kdu = { tatsaechlich: kduIst, anerkannt: z(b.kdu), gekuerzt: diff > TOL ? diff : 0 };
      const tt = kTeile.filter((t) => t.eigen - t.bescheid > TOL).map((t) => ` Davon ${t.key === 'heizung' ? 'Heizkosten' : 'Miete mit Nebenkosten ohne Heizung'}: anerkannt ${eur(t.bescheid)}, tatsächlich ${eur(t.eigen)}.`).join('');
      posten.push({ key: 'kdu', name: 'Unterkunft und Heizung', erwartet: kduIst, bescheid: z(b.kdu), diff, wirkung: diff > TOL ? 'pruefen' : 'passt', recht: '§§ 35, 42a SGB XII', eigen: true,
        grund: diff > TOL ? `Anerkannt sind ${eur(z(b.kdu))}, die tatsächlichen Kosten betragen ${eur(kduIst)}.${tt} Bedarfe für Unterkunft und Heizung werden in Höhe der tatsächlichen Aufwendungen anerkannt, soweit sie angemessen sind (§ 35 SGB XII).` : null,
        fragen: diff > TOL ? FRAGEN : null });
    }
    // Teilbeträge immer vergleichen, auch neben dem Gesamtbetrag (Fable PR #366, Fehlerart „Ergebnisteil nicht in die Gesamtbewertung übernommen“);
    // steht der Grund schon beim Gesamtbetrag, ohne eigenen Grund (keine doppelte Begründung im Widerspruch)
    // (mit Gesamtbetrag nur, wenn dieser passt: sonst nennt ihn schon der Posten „Unterkunft und Heizung“, keine doppelte Meldung)
    const kduGrund = false;
    for (const t of (kdu && posten.some((p) => p.key === 'kdu' && p.wirkung !== 'passt') ? [] : kTeile)) {
      const diff = c2(t.eigen - t.bescheid), w = teilWirkung(kTeile, t, !!kdu);
      posten.push({ key: t.key, name: t.name, erwartet: t.eigen, bescheid: t.bescheid, diff, wirkung: w, recht: '§§ 35, 42a SGB XII', eigen: true,
        grund: w === 'pruefen' && !kduGrund ? `Anerkannt sind ${eur(t.bescheid)}, die tatsächlichen ${t.key === 'heizung' ? 'Heizkosten' : 'Kosten der Unterkunft ohne Heizung'} betragen ${eur(t.eigen)}.` : null, fragen: w === 'pruefen' ? FRAGEN : null });
    }
    const bedarf = c2(regel + mehrG + mehrWW + (kdu ? kdu.anerkannt : kduIst));
    // Zahlbetrag: sicher mit der Netto-Rechnung; mit Bruttolohn zusätzlich die Rechnung mit 30 % vom Brutto (zahlbetragBrutto)
    const zahl = c2(Math.max(0, bedarf - einkommenN)), zahlB = c2(Math.max(0, bedarf - einkommen));
    const ohneBrutto = ps.some((p) => p.grundrente33 && z(p.renteNetto) > 0 && !(z(p.renteBrutto) > 0));
    // Zahlbetrag als Posten (Fable-Prüfung PR #366, Fehlerart „Ergebnisteil nicht in die Gesamtbewertung übernommen“): passt zwischen der Netto- und
    // der Brutto-Rechnung (zahl bis zahlB); darunter zu wenig (Grund nur, wenn kein anderer Posten einen Grund hat), darüber zu viel
    // Wie bescheid-sgb2.js: Mehrbedarf-Feld leer, im Bescheid aber wohl enthalten (Test [r9-mehrbedarf])
    const mehrLeer = { mehrG: leer(b.mehrG), mehrWW: leer(b.mehrWW) }, mehrKlar = ![b.zahlbetrag, b.kdu, b.einkommen].some(leer), mehrRest = mehrKlar ? c2(z(b.zahlbetrag) - Math.max(0, z(b.regel) + z(b.mehrG) + z(b.mehrWW) + z(b.kdu) - z(b.einkommen))) : 0;
    mehrOffen(posten, mehrLeer, b.mehrSonst, mehrRest > TOL);
    if (bedarfDa && ![0, c2((mehrLeer.mehrG ? mehrG : 0) + (mehrLeer.mehrWW ? mehrWW : 0)), z(b.mehrSonst)].some((x) => Math.abs(mehrRest - x) <= TOL)) zeileFehlt(posten, mehrRest);
    if (!leer(b.zahlbetrag)) {
      const ib = z(b.zahlbetrag), lo = Math.min(zahl, zahlB), hi = c2(Math.max(zahl, zahlB) + (zahl > 0 ? afoeg : 0)), anderer = posten.some((p) => p.grund);
      const w = ib < lo - TOL ? 'zuWenig' : ib > hi + TOL ? 'zuViel' : 'passt';
      posten.push({ key: 'zahlbetrag', name: 'Zahlbetrag im Monat', erwartet: w === 'zuViel' ? hi : lo, erwartetAlt: w !== 'passt' && hi - lo > TOL ? (w === 'zuViel' ? lo : hi) : null, bescheid: ib,
        diff: c2((w === 'zuViel' ? hi : lo) - ib), wirkung: w, recht: '§§ 27a, 42 SGB XII',
        grund: w === 'zuWenig' && !anderer ? `Nach der Rechnung (Bedarf ${eur(bedarf)} abzüglich anzurechnendes Einkommen) stehen mindestens ${eur(lo)} im Monat zu. Bewilligt sind ${eur(ib)}.` : null });
    }
    // Aufrechnung und Zahlbetrag 0 € wie bescheid-sgb2.js (Paket 1, Punkte 3 und 4, Tests [p1-aufr], [p1-null])
    aufrechnung(posten, z(b.aufrechnung));
    if (kdu && kdu.gekuerzt && !leer(b.zahlbetrag) && z(b.zahlbetrag) <= TOL && c2(Math.max(0, bedarf - kdu.anerkannt + kdu.tatsaechlich - Math.min(einkommen, einkommenN)) + afoeg) <= TOL) ohneGeld(posten);
    const zp = posten.find((p) => p.key === 'zahlbetrag');
    mehrOffen(posten, mehrLeer, 0, !mehrKlar && !!zp && (zp.wirkung === 'passt' || zp.wirkung === 'zuViel'));
    const res = { posten, kdu, teile, erwartet: { regel, mehrG, mehrWW, einkommen: einkommenN, einkommenBrutto: einkommen, bedarf, zahlbetrag: zahl, zahlbetragBrutto: zahlB }, gruende: posten.filter((p) => (p.wirkung === 'zuWenig' || p.wirkung === 'pruefen') && p.grund),
      zuWenigImMonat: zp && zp.wirkung === 'zuWenig' ? zp.diff : c2(posten.filter((p) => p.wirkung === 'zuWenig' && p.key !== 'zahlbetrag').reduce((s, p) => s + p.diff, 0)),
      grenzen: 'Nicht geprüft: kostenaufwändige Ernährung, Mehrbedarf 35 % bei Eingliederungshilfe, einmalige Bedarfe, Vermögen, Einkommen aus Vermietung oder Selbständigkeit, Angemessenheit der Miete, Lohn aus einer Werkstatt für behinderte Menschen ohne Angabe im Check. Wohngeld und Grundsicherung schließen sich aus.' + (ohneBrutto ? ' Grundrenten-Freibetrag aus der Netto-Rente gerechnet, weil die Bruttorente fehlt; mit der Bruttorente kann er etwas höher sein (§ 82a SGB XII).' : '') };
    if (!leer(b.zahlbetrag)) res.zahlbetrag = { bescheid: z(b.zahlbetrag), erwartet: zahl, diff: c2(zahl - z(b.zahlbetrag)) };
    return zeitVorbehalt(gemischtVorbehalt(res, e, n, regel, regelP), e.datum);
  }
  // Eigene Aufteilung Miete/Heizung ist oft geschätzt: Stimmt die Summe, fehlt kein Geld → die Teile passen; ist sie im Bescheid höher, ist kein Teil
  // zu niedrig (fünfte Runde, Fund 1, Test [r9-aufteilung])
  const teilWirkung = (teile, t, kduPasst) => {
    const diff = c2(t.eigen - t.bescheid), mehr = teile.length === 2 ? c2(teile.reduce((s, x) => s + x.bescheid - x.eigen, 0)) : kduPasst ? 0 : null;
    return Math.abs(diff) <= TOL || (mehr != null && (Math.abs(mehr) <= TOL || (mehr > 0 && diff > 0))) ? 'passt' : diff > 0 ? 'pruefen' : 'zuViel';
  };
  // Aufrechnung (Paket 1, Punkt 4): gleiche Regel wie bescheid-sgb2.js aufrechnung()
  function aufrechnung(posten, a) {
    const p = posten.find((x) => x.key === 'zahlbetrag'); if (!(a > 0) || !p || p.wirkung !== 'zuWenig') return;
    if (Math.abs(p.diff - a) <= TOL) Object.assign(p, { wirkung: 'passt', grund: null, aufrechnung: a });
    else if (p.diff < a + TOL) Object.assign(p, { wirkung: 'pruefen', grund: null, frageRs: 'aufr', fragen: ['Im Bescheid steht eine Aufrechnung. Ist der eingetragene Zahlbetrag der Betrag nach der Aufrechnung? Dann ist er niedriger als der Anspruch. Ob die Aufrechnung richtig ist, kann eine Beratungsstelle prüfen.'] });
  }
  // Kürzung der Wohnkosten ohne Folge für das Geld (Zahlbetrag 0 € bleibt 0 €): kein Grund im Schreiben (Paket 1, Punkt 3)
  function ohneGeld(posten) {
    posten.forEach((p) => { if (['kdu', 'unterkunft', 'heizung'].indexOf(p.key) >= 0 && (p.wirkung === 'pruefen' || p.wirkung === 'zuWenig')) Object.assign(p, { wirkung: 'pruefen', grund: null, tKey: null, fragen: ['Auch mit den ganzen Wohnkosten bliebe nach dieser Rechnung kein Anspruch auf Geld. Die Kürzung ändert den Zahlbetrag deshalb wohl nicht. Bitte im Einzelfall prüfen.'].concat(p.fragen || []) }); });
  }
  // Netz gegen übersehene Zeilen: Ergeben die eingetragenen Posten weniger als den Zahlbetrag, fehlt oben wohl eine Zeile des Bescheids oder sie ist falsch
  // gelesen. Was sich damit erklären lässt (Abweichung höchstens so groß wie die Lücke), ist kein sicherer Grund (sechste Runde, Fund 1, Test [r9-zeilen])
  function zeileFehlt(posten, luecke) {
    if (!(luecke > TOL)) return;
    posten.forEach((p) => { if ((p.wirkung === 'zuWenig' || (p.wirkung === 'pruefen' && p.grund)) && Math.abs(p.diff) <= luecke + TOL) Object.assign(p, { wirkung: 'pruefen', grund: null, frageRs: 'zeile', fragen: ['Die Beträge aus dem Bescheid ergeben zusammen nicht den Zahlbetrag. Steht im Bescheid noch eine Zeile, die oben fehlt, oder ein anderer Betrag?'] }); });
  }
  // Posten „Mehrbedarf“ mit leerem Feld: sonst = Betrag einer Zeile „Mehrbedarf“ ohne Art aus dem Brief. Genau die erwartete Summe → passt, sonst offen
  function mehrOffen(posten, leer, sonst, offen) {
    const l = posten.filter((p) => leer[p.key] && p.wirkung === 'zuWenig'), gelesen = Number(sonst) || 0; if (!l.length || !(offen || gelesen > 0)) return;
    const genau = gelesen > 0 && Math.abs(gelesen - l.reduce((s, p) => s + p.erwartet, 0)) <= 1;
    l.forEach((p) => Object.assign(p, genau ? { bescheid: p.erwartet, diff: 0, wirkung: 'passt', grund: null } : { bescheid: null, wirkung: 'pruefen', grund: null, frageRs: 'mehrbedarf', fragen: ['Steht im Bescheid ein Betrag bei „Mehrbedarf“, auch ohne genaue Bezeichnung? Dann oben beim passenden Mehrbedarf eintragen. Fehlt er ganz, ist der Bescheid an dieser Stelle zu niedrig.'] }));
  }
  var EUR = null; // Formatierer einmal anlegen (toLocaleString legt bei jedem Aufruf einen neuen an; Leistungs-Benchmark 01.12.2026)
  function eur(x) { return (EUR || (EUR = new Intl.NumberFormat('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }))).format(Math.round(x * 100) / 100) + ' €'; }
  return { pruefe, freiGrundrente, freiVorsorge, freiArbeit };
})();
if (typeof module !== 'undefined') module.exports = BescheidGSA;
