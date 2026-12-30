// Mutationstest: baut absichtlich Fehler in die Regeln ein (src/rules.js, auch Ausfüllhilfe src/formulare.js und app/pdf) und prüft, dass die Tests jeden davon finden.
// Ein Fehler, den kein Test bemerkt, zeigt eine Lücke in den Tests. Aufruf: npm run test:mutation
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
// [Beschreibung, Original, Fehler]
const M = [
  ['Miete: Angemessenheitsgrenze 20 % statt 10 %', 'wgCap(h.stufe, h.persons) * 1.1 + wgHeiz(h.persons)', 'wgCap(h.stufe, h.persons) * 1.2 + wgHeiz(h.persons)'],
  ['EU: Ausschluss auch nach 5 Jahren', 'h.eu && !h.euJahre5 && !h.euArbeit', 'h.eu && !h.euArbeit'],
  ['Auto: teures Auto im SGB XII ohne Rückstufung auf möglich', "{ kappe(r); zu(r, 'auto.hochSgb12'", "{ zu(r, 'auto.hochSgb12'"],
  ['Eigentum: Grundsicherungsgeld ohne Einschränkung', "if (h.eigentum && (id === 'ggeld' || id === 'gsa' || id === 'hlu')) { kappe(r); zu(r, 'kdu.eigentum'); }", "if (h.eigentum && (id === 'ggeld' || id === 'gsa' || id === 'hlu')) { zu(r, 'kdu.eigentum'); }"],
  ['Hilfe zum Lebensunterhalt: Kinder „wahrscheinlich“ ohne Prüfung des Kindeseinkommens', 'kindEigen < R.regelbedarf.kind0 + h.miete / h.persons - R.grundsicherung.sicherAb;', 'true;'],
  ['Hilfe zum Lebensunterhalt: Altersrente vor der Regelaltersgrenze nicht erkannt', 'const vorgezogen = !h.alter && altersrenteMoeglich(h);', 'const vorgezogen = false;'],
  ['Grenze: Schonvermögen schon genau auf der Grenze verbraucht', "if (h.vermoegen > schon) return mk(id, 'nein', 'vermHoch', [['ggeld.verm'", "if (h.vermoegen >= schon) return mk(id, 'nein', 'vermHoch', [['ggeld.verm'"],
  ['Grenze: Mindesteinkommen Kinderzuschlag genau auf der Grenze nicht erreicht', 'if (minBrutto < minEink) return mk(', 'if (minBrutto <= minEink) return mk('],
  ['Wohngeld: ausgezahlte Beträge der ausführlichen Version wie Brutto behandelt', 'const AUSZ = { alg: 1, kg: 1, eg: 1, wfbm: 1, unt: 1 };', 'const AUSZ = {};'],
  ['2027: antragsloses Kindergeld schon vor dem Inkrafttreten', "r.id === 'kindergeld' && h.heute >= 2027 &&", "r.id === 'kindergeld' &&"],
  ['2027: SV-Rechengrößen ohne Verkündung', "heute >= 2027 && gilt(R.svrg2027)", "heute >= 2027"],
  ['2027: SV-Rechengrößen schon 2026', "heute >= 2027 && gilt(R.svrg2027)", "gilt(R.svrg2027)"],
  ['2027: Kindergeld und Grundfreibetrag des Entwurfs ohne Verkündung', "Number(heute) >= 2027 && gilt(R.estr2027)", "Number(heute) >= 2027"],
  ['2027: „beschlossen“ ohne Drucksache wirkt', "/^BR-Drs\\. \\d+\\/\\d\\d$/.test(s.drs || '') && ", ""],
  ['2027: „beschlossen“ ohne Datum der Billigung wirkt', " && /^\\d\\d\\.\\d\\d\\.\\d{4}$/.test(s.bundesrat || '')", ""],
  ['2027: „verkündet“ ohne BGBl.-Fundstelle wirkt', "/^BGBl\\. \\d{4} I Nr\\. \\d+$/.test(s.fundstelle || '')", "true"],
  ['2027: Familienversicherungs-Grenze ohne Schalter', "return Math.round((sv27(hj) ? R.famvers.bezug2027", "return Math.round((hj >= 2027 ? R.famvers.bezug2027"],
  ['2027: „Ich ziehe aus“ Familienversicherung nach Kalenderjahr', "famversGrenze: function () { return Fmt.euro(Rules.famversGrenze(), lang,", "famversGrenze: function () { return Fmt.euro(Math.round((new Date().getFullYear() >= 2027 ? Rules.RULES.famvers.bezug2027 : Rules.RULES.famvers.bezug2026) / 7), lang,", 'src/app.js'],
  ['Künftige Leistung: keine zweite Rechnung', '    if (zk) { wg = mitZukunft(', '    if (false) { wg = mitZukunft('],
  ['Künftige Leistung: Elterngeld auch bei Paaren', "h.baby === 'bald' && h.adults === 1 && h.egVor != null", "h.baby === 'bald' && h.egVor != null"],
  ['Künftige Leistung: Lohn bleibt zusätzlich', 'netto: Math.max(0, h.netto - netto1) + betrag, aus1: true', 'netto: h.netto + betrag, aus1: true'],
  ['Unterhalt: Abzug SGB II auch ohne Titel', 'uzSGB: uzTitel ? uzBetrag : 0,', 'uzSGB: uzBetrag,'],
  ['Unterhalt: kein Abzug SGB II', "- (h.vPausch || 0) - (h.uzSGB || 0));", "- (h.vPausch || 0));"],
  ['Unterhalt: Wohngeld-Höchstbetrag je Kind 300 €', 'uzWG: { kind: 250, ex: 500 },', 'uzWG: { kind: 300, ex: 500 },'],
  ['Unterhalt: Wohngeld ohne Titel schon vorsichtig abgezogen', 'const uzWGpess = uzTitel ? Math.min(uzBetrag, uzCap) : 0,', 'const uzWGpess = Math.min(uzBetrag, uzCap),'],
  ['Elterngeld: Untergrenze 65 % fehlt', 'q = Math.max(E.satzHoch, E.satz - Math.floor', 'q = Math.max(0, E.satz - Math.floor'],
  ['Elterngeld: 0,1 Punkte je 4 statt 2 €', 'Math.floor((E.grenzeUnten - n) / 2)', 'Math.floor((E.grenzeUnten - n) / 4)'],
  ['Elterngeld: Mindestbetrag 300 € fehlt', '    kern = Math.max(E.min * f, kern);', '    kern = Math.max(0, kern);'],
  ['Elterngeld: Teilzeit-Deckel 2.770 € fehlt', 'Math.min(n, E.deckel)', 'n'],
  ['Elterngeld: Mehrlingszuschlag fehlt', 'return kern + bonus + E.mehrling * f * Math.max(0, (o.kinder || 1) - 1);', 'return kern + bonus;'],
  ['Elterngeld: ElterngeldPlus ohne Obergrenze (§ 4a Abs. 2 Satz 2)', 'if (o.plus) kern = Math.min(kern, Math.max(E.min, ohne) / 2);', 'if (o.plus) kern = kern / 2;'],
  ['Elterngeld: Mindestbeträge beim ElterngeldPlus nicht halbiert', 'const f = o.plus ? 0.5 : 1;', 'const f = 1;'],
  ['Elterngeld: 12 statt 14 Monate', 'const monate = R.eg.monate + R.eg.partner;', 'const monate = R.eg.monate;'],
  // Abgleich 2 (21.11.2026): Befunde 10, 12, 14
  ['BAföG: Vermögensfreibetrag je Partner und Kind fehlt (§ 29 Abs. 1 Nr. 2, 3)', '+ R.bafoeg.vermJePerson * ((h.adults === 2 ? 1 : 0) + h.children);', '+ 0;'],
  ['BAföG: Kinderbetreuungszuschlag fehlt (§ 14b)', 'R.bafoeg.bedarfMax + R.bafoeg.kindZuschlag * h.children;', 'R.bafoeg.bedarfMax;'],
  ['BAföG: Mindestbetrag 10 € nicht beachtet (§ 51 Abs. 4)', 'bedarf - R.bafoeg.minZahlung + 0.5;', 'bedarf;'],
  ['BAföG: Mindestbetrag ohne Rundung (§ 51 Abs. 3)', 'bedarf - R.bafoeg.minZahlung + 0.5;', 'bedarf - R.bafoeg.minZahlung;'],
  ['BAföG: Elterneinkommen über dem Freibetrag voll statt zu 50 % angerechnet (Befund 10)', 'const q = Math.max(0, BAF.anrechFrei - BAF.anrechFreiKind * mitFb);', 'const q = Math.max(0, 1 - BAF.anrechFreiKind * mitFb);'],
  ['Blindengeld Bayern: Pflegegrad 4 und 5 mit dem eigenen Pflegegeld (Befund 12)', ': 0.33 * pflegeWerte(h.heute).geld[3];', ': 0.33 * pflegeWerte(h.heute).geld[h.pflegegrad];'],
  ['Grundsicherung im Alter: Grundrenten-Freibetrag aus der Netto-Rente (Befund 14)', 'gesB = Math.max(gesetzlich, b - zusB[i])', 'gesB = gesetzlich'],
  ['Hilfe zur Pflege: Grenze 1,5 statt 2 Regelsätze', 'hzp: { grund: 2, familie: 0.7 }', 'hzp: { grund: 1.5, familie: 0.7 }'],
  ['Hilfe zur Pflege: Familienzuschlag 80 %', 'hzp: { grund: 2, familie: 0.7 }', 'hzp: { grund: 2, familie: 0.8 }'],
  ['Blindenhilfe auch bei Sehbehinderung', "if (h.blind !== 'blind') return mk(id, 'nein'", "if (!h.blind) return mk(id, 'nein'"],
  ['Blindenhilfe: 60 % statt 40 %', 'blh: { einsatzUeber: 0.4 }', 'blh: { einsatzUeber: 0.6 }'],
  ['Blindenhilfe: Asyl ohne Hinweis', "if (h.asyl) return mk(id, 'vielleicht', 'vielleicht', [['blh.asyl']]);", ''],
  ['Asyl: Grundsicherungsgeld nicht ausgeschlossen', "    if (h.asyl) return mk(id, 'nein', 'ausschluss', [['ggeld.asyl']]);\n    if (euAusschluss(h)) return mk(id, 'nein', 'ausschluss', [['ggeld.eu']]);", "    if (euAusschluss(h)) return mk(id, 'nein', 'ausschluss', [['ggeld.eu']]);"],
  ['EU-Bürger: Grundsicherungsgeld nicht ausgeschlossen', "    if (euAusschluss(h)) return mk(id, 'nein', 'ausschluss', [['ggeld.eu']]);\n    if (h.alter || h.emEltern) {", '    if (h.alter || h.emEltern) {'],
  ['KiZ: Wohnanteil Paar 2 Kinder 71,4 statt 71 %', 'wohnPaar: [1, 0.83, 0.71,', 'wohnPaar: [1, 0.83, 0.714,'],
  ['Bürgergeld: Freibetragsstufe 20 % fehlt', 'if (b > 100) f += 0.2 * (Math.min(b, 520) - 100);', ''],
  ['KiZ: Rentner allein mit Kindern unter 15 nicht ausgeschlossen (DA-KiZ D.2)', "if (h.kids14 === 0 && h.kidsAlter) return mk(id, 'nein', 'ausschluss',", "if (false) return mk(id, 'nein', 'ausschluss',"],
  ['KiZ: Kind evtl. 6 Jahre nicht beachtet', "      if (estMit(bemHoch, kindAnr) > 0) return mk(id, 'vielleicht', 'vielleicht', [['kiz.ae7']]);", ''],
  ['WBS: Berlin WBS 180 falsch (1,6 statt 1,8)', "['WBS 180', 1.8 / 1.4]", "['WBS 180', 1.6 / 1.4]"],
  ['WBS: erreichte Stufe nach Abzügen statt nach Brutto', 'const du = ST.find((x) => jahr <= gS(x[1]))', 'const du = ST.find((x) => nachAbzug <= gS(x[1]))'],
  ['Wohngeld: Mindestwerte Anlage 3 fehlen', '    M = Math.max(M, WG_MMIN[wgIdx(n)]); Y = Math.max(Y, WG_YMIN[wgIdx(n)]);', ''],
  ['Wohngeld: Werbungskostenpauschale fehlt', '    wgWerbung: { lohn: 1230, rente: 102 },', '    wgWerbung: { lohn: 0, rente: 0 },'],
  ['Elterngeld: Pauschbetrag § 2c BEEG fehlt', '    const n = Math.max(0, netto - E.pausch);', '    const n = Math.max(0, netto);'],
  ['Elterngeld: Pauschbetrag 1.000 € (Schnellrechner) statt 1.230 € (§ 2c Abs. 1 Satz 4 BEEG)', 'eg: { pausch: 1230 / 12, bonus', 'eg: { pausch: 1000 / 12, bonus'],
  ['Elterngeld: Pauschbetrag beim Netto nach der Geburt fehlt (§ 2 Abs. 1 Satz 3 BEEG)', 'Math.max(0, o.nach - E.pausch)', 'o.nach'],
  // Abgleich Musterbescheide 21.11.2026: Befund 1 (Plausibilitätsprüfung Nr. 15.01 WoGVwV mit Wohngeld) und Befund 2 (Vermögen Paar je Person, § 12 Abs. 2 SGB II)
  // 10-€-Grenze (12.12.2026): „wahrscheinlich“ schon ab 9,50 € ungerundet (amtlicher Rechner zeigt dort teils 0 €)
  ['Wohngeld: „wahrscheinlich“ ab 9,50 € statt 10 € ungerundet', "    let level = yPess <= yMaxJa ? 'ja' : 'vielleicht';", "    let level = yPess <= yMaxHi ? 'ja' : 'vielleicht';"],
  ['Wohngeld: Schätzung „etwa 10 €“ schon ab 9,50 € ungerundet', 'return w >= wgMin(h.heute).sicher ? wgEnde(h.persons, w, M, h.heute) : 0; };', 'return w >= wgMin(h.heute).roh ? wgEnde(h.persons, w, M, h.heute) : 0; };'],
  ['UVG 2027: alte Beträge auch 2027', 'if (!(Number(heute) >= 2027)) return R.uvg;', 'return R.uvg;'],
  ['UVG 2027: neue Beträge schon 2026', 'if (!(Number(heute) >= 2027)) return R.uvg;', 'if (!(Number(heute) >= 2026)) return R.uvg;'],
  ['Pflege 2027: neue Werte schon 2026', '>= 2027 && gilt(R.pnog2027);', '>= 2026 && gilt(R.pnog2027);'],
  ['Pflege 2027: Pflegegeld 2028 schon 2027', 'geld: neu && h >= 2028 ?', 'geld: neu ?'],
  ['Pflege 2027: Entlastungsbetrag 131 € je Vierteljahr', 'entl: 393, verh:', 'entl: 131, verh:'],
  ['Pflege 2027: Verhinderungspflege Pflegegrad 4 zu hoch', '4: 2375, 5: 3000 }, hmBisAlter', '4: 2500, 5: 3000 }, hmBisAlter'],
  ['Wohngeld 2027: Grenze weiter 10 € statt 15 €', 'minWohngeld: 15,', 'minWohngeld: 10,'],
  ['Wohngeld 2027: neue Regeln schon 2026', 'const wg27 = (heute) => Number(heute) >= 2027 && gilt(R.wogg2027);', 'const wg27 = () => gilt(R.wogg2027);'],
  ['Wohngeld 2027: Vermögen ohne Höchstgrenze 120.000 €', 'return wg27(heute) ? Math.min(g, R.wogg2027.vermMax) : g;', 'return g;'],
  ['Wohngeld 2027: Freibetrag erst ab Pflegegrad 4', 'freiPG: 3,', 'freiPG: 4,'],
  ['Wohngeld 2027: Freibetrag weiter nur mit GdB 50 und Pflegegrad', 'neu ? h.pflegegrad >= R.wogg2027.freiPG : gdbNum(h) >= 50', 'gdbNum(h) >= 50'],
  ['Wohngeld 2027: Minijob vorsichtig mit Pauschbetrag', 'x[1] - (mini ? 0 : wkHier);', 'x[1] - wkHier;'],
  ['Wohngeld 2027: Zinsen über 100 € zählen weiter', 'sparerPausch: 1000', 'sparerPausch: 100'],
  ['Wohngeld 2027: Wohngeld höher als die Miete', 'return wg27(heute) ? Math.min(w, M) : w; }', 'return w; }'],
  ['Wohngeld 2027: weitere Person mit Behinderung sicher angerechnet', 'if (neu) freibOpt +=', 'if (neu) freib +='],
  ['Wohngeld: Mindesteinkommen ohne das Wohngeld selbst (Befund 1)', "- (h.uzBetrag || 0) + wgVorsichtig(h, yPess);", "- (h.uzBetrag || 0);"],
  ['Grundsicherungsgeld: Paar-Vermögen mit Freibetrag der ältesten Person für beide (Befund 2)', "const r2 = vMin && h.vermoegen > vMin ? hoechstensMoeglich(r, h.adults === 2 ? 'ggeld.vermAlter' : 'ggeld.vermAlterEins') : r;", 'const r2 = r;'],
  ['Kinderzuschlag: Hilfebedürftigkeit mit vollem Netto statt bereinigtem Einkommen', '    const mitKiz = elternEinkSGB2(h) + h.children * kindergeldFuer(h.heute)', '    const mitKiz = h.netto + 0 * h.children * kindergeldFuer(h.heute)'],
  // Ausfüllhilfe: falsche Anlage, Name falsch geteilt
  ['Formulare: Anlage KDU fehlt bei Miete', "if (miete > 0 || eigen) anl.push('Anlage KDU", "if (eigen) anl.push('Anlage KDU", 'src/formulare.js'],
  ['Formulare: Vorname und Nachname vertauscht', "w.length === 1 ? { vor: '', nach: w[0] } : { vor: w.slice(0, -1).join(' '), nach: w[w.length - 1] }", "w.length === 1 ? { vor: '', nach: w[0] } : { nach: w.slice(0, -1).join(' '), vor: w[w.length - 1] }", 'src/formulare.js'],
  ['Asyl: Grundsicherung im Alter nicht ausgeschlossen', "    if (h.asyl) return mk(id, 'nein', 'ausschluss', [['ggeld.asyl']]);\n    // Voll erwerbsgemindert zählt hier erst ab 18 Jahren", '    // Voll erwerbsgemindert zählt hier erst ab 18 Jahren'],
  ['Asyl: Wohngeld trotz Asylbewerberleistungen', "    if (h.asylBezug) return mk('wohngeld', 'nein', 'ausschluss', [['wohngeld.asylBezug']]);\n", ''],
  ['Asyl: Wohnberechtigungsschein nicht „unwahrscheinlich“', "if (h.asyl) return mk(id, 'nein', 'vorausFehlt', [['wbs.asyl']]);", ''],
  ['Asyl: Bildung und Teilhabe pauschal nein', "if (h.asyl) return mk(id, 'vielleicht', 'butMoeglich', [['but.asyl'], inhalt]", "if (h.asyl) return mk(id, 'nein', 'butMoeglich', [['but.asyl'], inhalt]"],
  ['Asyl: BAföG ohne Deckel', "const r = asylHoechstens(h, bafoeg0(h), 'bafoeg.asyl');", 'const r = bafoeg0(h);'],
  ['Asyl: Kinderzuschlag nicht ausgeschlossen', "if (h.asyl) return mk(id, 'nein', 'ausschluss', [['kiz.asyl']]);", ''],
  ['Asyl: Rundfunk-Befreiung fehlt', "if (h.asyl) return mk(id, 'vielleicht', 'rfMoeglich', [['rundfunk.asyl']]);", ''],
  ['Asyl: Kindergeld sicher statt möglich', "if (h.asyl) return mk(id, 'vielleicht', 'vielleicht', [['kindergeld.asyl']]);", ''],
  ['Landespflegegeld: noch 1.000 € statt 500 €', "lpg: { betrag: 500, stand: '2026' }", "lpg: { betrag: 1000, stand: '2026' }"],
  ['Landespflegegeld auch außerhalb Bayerns', "if (h.land && h.land !== 'BY') return mk(id, 'nein', 'land', [['lpg.land']]);", ''],
  ['Familiengeld-Hinweis auch außerhalb Bayerns', "const bay = (!h.land || h.land === 'BY') && h.kidsU6 > (h.babyDa || 0) && h.heute < 2028;", 'const bay = h.kidsU6 > (h.babyDa || 0);'],
  ['Landesblindengeld außerhalb Bayerns wieder „schon vorhanden“', "if (h.blind !== 'blind') return mk(id, 'vielleicht', 'vielleicht', [['blindengeld.hochLand']]);", "return mk(id, 'na', 'land', [['land.blindengeld']]);"],
  ['Minijob-Grenze 2027 nicht umgestellt', 'minijob: heute >= 2027 ? R.minijob2027 : R.minijob,', 'minijob: R.minijob,'],
  ['Kinderkrankentage 2027 nicht umgestellt', 'const T = h.heute >= 2027 ? R.kkg[2027] : R.kkg[2026];', 'const T = R.kkg[2026];'],
  ['Mutterschaftsgeld 14 statt 13 € je Tag', 'mutter: { tag: 13,', 'mutter: { tag: 14,'],
  ['Mutterschaftsgeld auch ohne Arbeit', "      return mk(id, 'nein', 'vorausFehlt', [['mu.ohne']].concat(h.baby === 'bald' ? [['mehr.stiftung']] : []));", ''],
  ['Landesblindengeld Hessen 800 statt 818,65 €', 'HE: 818.65,', 'HE: 800,'],
  ['Blindenhilfe 900 statt 951,92 €', 'blhBetrag: { erw: 951.92,', 'blhBetrag: { erw: 900,'],
  ['WBS NRW Grenze 25.000 statt 23.540 €', 'NW: { ein: 23540,', 'NW: { ein: 25000,'],
  ['WBS: falsches „nein“ ohne Reserve', 'grenze * L.hoch * 1.05)', 'grenze * L.hoch)'],
  ['Kita-Hinweis auch ohne kleine Kinder', "(h.kidsU6 > 0 ? [['but.kita']]", "(true ? [['but.kita']]"],
  ['Hort-Hinweis auch ohne Schulkind', "h.kids > h.kidsU6 ? [['but.hort']]", "true ? [['but.hort']]"],
  ['ALG I: Sperrzeit 8 statt 12 Wochen', 'sperrWochen: 12', 'sperrWochen: 8'],
  ['ALG I: Nebeneinkommen 100 statt 165 €', 'nebenFrei: 165', 'nebenFrei: 100'],
  ['Kindergeld: Hinweis 21/25 fehlt', "[['kindergeld.ja', { kg: eur(kindergeldFuer(h.heute)) }], ['kindergeld.mehr']]", "[['kindergeld.ja', { kg: eur(kindergeldFuer(h.heute)) }]]"],
  ['Wohngeld: Elterngeld 300 € zählt doch', "const zaehlt = x[0] === 'eg' ? Math.max(0, x[1] - egF.wgLo) : x[1] - (mini ? 0 : wkHier);", 'const zaehlt = x[1] - wkHier;'],
  ['Wohngeld: Elterngeld-Freibetrag bei Mehrlingen nicht vervielfacht (§ 10 Abs. 4 BEEG)', "wgLo: Math.min(...wa) * egMehr, wgHi: Math.max(...wa) * egMehr", 'wgLo: Math.min(...wa), wgHi: Math.max(...wa)'],
  ['Grundsicherungsgeld: Mehrlingszuschlag gilt als Einkommen vor der Geburt (§ 10 Abs. 5 BEEG)', 'const egOhneArbeit = R.elterngeldFrei + R.eg.mehrling * (egMehr - 1);', 'const egOhneArbeit = R.elterngeldFrei;'],
  ['Wohngeld: Freibetrag Alleinerziehende fehlt', 'if (h.alleinerz) freib += R.wohngeld.freibetragAlleinerzMonat;', ''],
  ['Wohngeld: Freibetrag Kindereinkommen fehlt', 'wgKindFrei: 100', 'wgKindFrei: 0'],
  ['Wohngeld: Lohn der Kinder ohne Arbeitnehmer-Pauschbetrag (§ 14 Abs. 1 WoGG, § 9a EStG)', 'const kindAbzug = R.wgWerbung.lohn / 12 + R.wgKindFrei;', 'const kindAbzug = R.wgKindFrei;'],
  ['Wohngeld: vorsichtige Schätzung mit Pauschbetrag auch über der Minijob-Grenze (Auszahlung statt Brutto)', 'const kindAbzugPess = neu || (h.kindEink || 0) > h.minijob ? R.wgKindFrei : kindAbzug;', 'const kindAbzugPess = kindAbzug;'],
  ['Wohngeld: Freibetrag § 17 Nr. 4 WoGG nur einmal statt je Kind', 'const kindNOpt = Math.max(1, (h.kids || 0) - (h.kidsU6 || 0) + (h.young || 0)), kindX', 'const kindNOpt = 1, kindX'],
  ['Wohngeld: Freibetrag der Kinder mindert den Unterhalt desselben Kindes nicht (amtlicher Rechner, Lauf 2612 Nr. 96)', 'const kindOpt = Math.max(-(h.kindZahl || 0), kindNOpt', 'const kindOpt = Math.max(0, kindNOpt'],
  ['Wohngeld: Freibetrag der Kinder mindert auch das Einkommen der Eltern (ohne Deckel beim Kinder-Einkommen)', 'const kindOpt = Math.max(-(h.kindZahl || 0), kindNOpt', 'const kindOpt = Math.max(-1e9, kindNOpt'],
  ['Wohngeld: Freibetrag § 17 Nr. 4 WoGG höher als die eigenen Einnahmen des Kindes', '- Math.min(kindX, R.wgKindFrei)));', '- R.wgKindFrei));'],
  ['Grundsicherung: Grundrentenfreibetrag ohne Deckel', 'freiStaffel(gesB, R.grundrente, rs1)', 'freiStaffel(gesB, { sockel: 100, quote: 0.3, max: 1 }, rs1)'],
  ['Grundsicherung: Freibetrag für Betriebs-, Riester- oder private Rente fehlt', 'fv = freiStaffel(z, R.vorsorge, rs1);', 'fv = 0;'],
  ['Grundsicherung: Grundrentenfreibetrag auch auf die Betriebsrente', 'freiStaffel(gesB, R.grundrente, rs1)', 'freiStaffel(Math.max(n, b), R.grundrente, rs1)'],
  ['Kinderzuschlag: anderes Elterneinkommen nur zu 45 %', 'minderung: voll ? andere - bedarf + R.kiz.anrechnung * arbeit : R.kiz.anrechnung * Math.max(0, gesamt - bedarf) };', 'minderung: R.kiz.anrechnung * Math.max(0, gesamt - bedarf) };'],
  ['Rundfunk: Befreiung bei Blindenhilfe, Hilfe zur Pflege, BAföG fehlt', "if (okW(w.hzp) || okW(w.blh) || ((okW(w.baf) || okW(w.bab)) && h.ausbildung === 'ich' && h.wohnform !== 'eltern'))", 'if (false)'],
  ['Grundsicherungsgeld: Versicherungspauschale neben Lohn', 'return a + Math.min(anders, lohn > 0 ? Math.max(0, R.versPauschale - lohn) : R.versPauschale);', 'return a + R.versPauschale;'],
  ['Grundsicherungsgeld: Versicherungspauschale über dem anderen Einkommen', 'return a + Math.min(anders, lohn > 0 ? Math.max(0, R.versPauschale - lohn) : R.versPauschale);', 'return a + (lohn > 0 ? Math.min(anders, Math.max(0, R.versPauschale - lohn)) : R.versPauschale);'],
  ['Grundsicherungsgeld: kein Rest der Versicherungspauschale bei Lohn unter 30 €', 'lohn > 0 ? Math.max(0, R.versPauschale - lohn) :', 'lohn > 0 ? 0 :'],
  // Raster 01.12.2026 (Rechtsmatrix familie vp-01, grusi ZUK-01)
  ['Kinderzuschlag: Versicherungspauschale des Werkstatt-Beschäftigten mindert das Arbeitslosengeld des Partners', 'andereRoh - (h.egFreiSGB || 0) - vPauschAndere(h)', 'andereRoh - (h.egFreiSGB || 0) - (h.vPausch || 0)'],
  ['Künftige Leistung: Krankengeld ohne Betrag verhindert die Rechnung mit Elterngeld', "if (!(betrag > 0) && eg.level === 'ja' && h.baby === 'bald'", "if (!quelle && eg.level === 'ja' && h.baby === 'bald'"],
  ['Grundsicherungsgeld: Freibetrag für Arbeit aus den Löhnen beider Personen zusammen', "h.pers.filter((x) => x[0] === 'lohn' && x[5] === p)", "h.pers.filter((x) => x[0] === 'lohn')"],
  ['Wohngeld: Werbungskosten-Pauschbetrag je Einkommen statt je Person', 'const t = Math.min(topf[p], x[1]); topf[p] -= t; return t;', 'const t = Math.min(topf[p], x[1]); return t;'],
  ['Wohngeld: § 16-Abzug für „möglich“ je Einkommen statt je Person', 'const ab = [t[0], Math.max(t[1], abHi[p] || 0)];', 'const ab = t;'],
  ['Grundsicherung im Alter: Freibetrag für Arbeit je Einkommen statt je Person', 'const p = h.liste ? x[5] : i + 1; lohnP[p]', 'const p = i; lohnP[p]'],
  ['Arbeitslosengeld: als zweites Einkommen nicht als „beziehst du schon“ erkannt', "|| (h.pers || []).some((x) => x[0] === 'alg' && x[1] > 0)) return", ') return'],
  ['Grundsicherung: Freibetrag größer als die Rente', 'const freiStaffel = (x, p, rs1) => (x > 0 ? Math.min(p.sockel + p.quote * Math.max(0, x - p.sockel), p.max * rs1, x) : 0);', 'const freiStaffel = (x, p, rs1) => (x > 0 ? Math.min(p.sockel + p.quote * Math.max(0, x - p.sockel), p.max * rs1) : 0);'],
  ['Grundsicherungsgeld: Elterngeld 300 € nicht frei', "egFreiSGB: egFreiJe.reduce((a, f) => a + (f ? f.sgbLo : 0), 0)", "egFreiSGB: 0"],
  ['Grundsicherungsgeld: Unterhalt ohne Deckel', 'const anr = Math.min(eink, kinderBedarf);', 'const anr = eink;'],
  ['Blindengeld: Pflegegrad 2 mit 33 %', 'h.pflegegrad === 2 ? 0.46 * pflegeWerte(h.heute).geld[2]', 'h.pflegegrad === 2 ? 0.33 * pflegeWerte(h.heute).geld[2]'],
  ['Zuzahlung: chronisch schon ab GdB 50', 'if (gdbNum(h) >= 60 || h.pflegegrad >= 3)', 'if (gdbNum(h) >= 50 || h.pflegegrad >= 3)'],
  ['Ausweis: Gleichstellung erst ab 40', "if (gdbEff(h) && g >= 30) return", "if (gdbEff(h) && g >= 40) return"],
  ['Grundsicherungsgeld: Freibetrag 30 % statt 20 %', 'if (b > 100) f += 0.2 * (Math.min(b, 520) - 100);', 'if (b > 100) f += 0.3 * (Math.min(b, 520) - 100);'],
  ['Grundsicherungsgeld: Grenze 1.500 € auch ohne Kind', 'const cap = mitKindern ? 1500 : 1200;\n    let f = Math.min(b, 100);', 'const cap = 1500;\n    let f = Math.min(b, 100);'],
  ['UVG: Grenze ab 12 Jahren fehlt', 'const ab12 = h.kinder12 && h.bruttoEigen < R.uvg.min12 && !ohneGG ?', 'const ab12 = false ?'],
  ['UVG: Waisenrente nicht angerechnet', 'const anr = h.unterhalt + (h.waisen || 0);', 'const anr = h.unterhalt;'],
  ['UVG: Heirat mit neuem Partner schließt nicht aus', "if (h.uvgPartner === 'ehe') return mk(id, 'nein'", "if (false) return mk(id, 'nein'"],
  ['UVG: Einkommen des Kindes ohne Halbierung', '? Math.max(0, kindEink - R.uvg.wk - R.uvg.azubi) * R.uvg.haelfte : 0;', '? Math.max(0, kindEink - R.uvg.wk - R.uvg.azubi) : 0;'],
  ['Lohn: KV-Arbeitnehmeranteil ermäßigt 7,0 % statt 7,3 %', 'kvBasis: 0.07, kvAn: 0.073,', 'kvBasis: 0.07, kvAn: 0.07,'],
  ['Rente: Pflege 1,8 % (Arbeitnehmeranteil) statt 3,6 % allein', 'rente: { kvHalb: 0.073, pv: 0.036 }', 'rente: { kvHalb: 0.073, pv: 0.018 }'],
  // Offene Einzelpunkte der Verkaufsreife-Prüfung Pflege 05.12.2026: laufendes Wohngeld / laufender Kinderzuschlag, Werkstatt 20 Jahre
  ['Wohngeld läuft: Grundsicherung, Grundsicherungsgeld, Hilfe zum Lebensunterhalt bleiben „wahrscheinlich“ (wgBezugAnwenden)', "      if (r.level === 'ja') { r.level = 'vielleicht'; if (r.hl === 'ja') r.hl = 'vielleicht'; }\n      r.tx = [['weg.wgBezug']]", "      r.tx = [['weg.wgBezug']]"],
  ['Wohngeld läuft: kein Hinweis „nur statt Wohngeld“ (wgBezugAnwenden fehlt)', '    wgBezugAnwenden(h, [gg, gsa, hlu]);\n', ''],
  ['Kinderzuschlag läuft: Grundsicherungsgeld bleibt „wahrscheinlich“ (kizBezugAnwenden)', "if (gg.level === 'ja' && (!(rest > R.kiz.restSicher) || vorrang))", "if (false)"],
  ['Kinderzuschlag läuft: Höchstbetrag des Kinderzuschlags nicht abgezogen', 'rest = betrag - kizMax(h.heute) * Math.max(1, h.children || 0) - wgLo;', 'rest = betrag - wgLo;'],
  ['Kinderzuschlag läuft: Wohngeld-Schätzung nicht abgezogen', 'rest = betrag - kizMax(h.heute) * Math.max(1, h.children || 0) - wgLo;', 'rest = betrag - kizMax(h.heute) * Math.max(1, h.children || 0);'],
  ['Werkstatt: Erwerbsminderungsrente erst nach 21 statt 20 Jahren (ohne Angabe zur Arbeitszeit)', 'if (!h.emStd && h.wfbm) return h.wfbmJahre >= 20 ?', 'if (!h.emStd && h.wfbm) return h.wfbmJahre >= 21 ?'],
  ['Werkstatt: Erwerbsminderungsrente schon nach 19 Jahren (mit „weniger als 3 Stunden“)', '    if (h.wfbm) return h.wfbmJahre >= 20 ?', '    if (h.wfbm) return h.wfbmJahre >= 19 ?']
];

// Für tools/fallbibliothek-abdeckung.js: nur die Liste M bereitstellen (require), ohne den Lauf zu starten. Direkter Aufruf unverändert.
if (require.main !== module) { module.exports = { M }; return; }

// SHARD=k/n (CI-Matrix): nur jede n-te Mutation (Nummer modulo n); ohne SHARD alle
const SHARD = /^(\d+)\/(\d+)$/.exec(process.env.SHARD || '1/1');
if (!SHARD || +SHARD[1] < 1 || +SHARD[1] > +SHARD[2]) { console.log('SHARD ungültig: ' + process.env.SHARD); process.exit(1); }
const TEIL = +SHARD[1], ANZAHL = +SHARD[2];
const MEINE = M.filter((_, i) => i % ANZAHL === TEIL - 1);
if (ANZAHL > 1) console.log('Teil ' + TEIL + '/' + ANZAHL + ': ' + MEINE.length + ' von ' + M.length + ' Mutationen');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mut-'));
for (const d of ['src', 'scripts', 'test', 'docs', 'dist', 'erweiterungen', 'tools/amtliche-rechner']) fs.cpSync(path.join(ROOT, d), path.join(tmp, d), { recursive: true });
// Einzelne Dateien, die die Tests zusätzlich lesen (Name der App, Webseite)
for (const f of ['package.json', 'tools/amtlich-vergleich-wohngeld-kern.js', 'site', 'datenschutz.html', 'README.md', 'app/capacitor.config.json', 'app/android/app/src/main/res/values/strings.xml', 'app/android/app/build.gradle', 'app/android/app/src/debug/res/values/strings.xml', 'app/android/app/src/main/AndroidManifest.xml', 'app/ios/App/App/Info.plist', 'app/ios/App/App.xcodeproj/project.pbxproj']) {
  fs.mkdirSync(path.dirname(path.join(tmp, f)), { recursive: true });
  fs.cpSync(path.join(ROOT, f), path.join(tmp, f), { recursive: true });
}
// Emulator-Abläufe (Testmarken wie [android-alt], liest test/test-pruefliste.js): alle tools/emulator-*.js, damit neue nicht wieder fehlen
for (const f of fs.readdirSync(path.join(ROOT, 'tools')).filter((x) => /^emulator-.*\.js$/.test(x))) fs.cpSync(path.join(ROOT, 'tools', f), path.join(tmp, 'tools', f));
// Ausfüllhilfe: Formulare, PDF-Modul und die PDF-Bibliotheken (verlinkt, nicht kopiert)
fs.cpSync(path.join(ROOT, 'app', 'pdf'), path.join(tmp, 'app', 'pdf'), { recursive: true });
fs.symlinkSync(path.join(ROOT, 'app', 'node_modules'), path.join(tmp, 'app', 'node_modules'));
// Mutation: [Name, alt, neu, Datei (Standard src/rules.js)]
const DATEI = (m) => m[3] || 'src/rules.js';
const ORIG = {};
M.forEach((m) => { ORIG[DATEI(m)] = ORIG[DATEI(m)] || fs.readFileSync(path.join(ROOT, DATEI(m)), 'utf8'); });
// Reihenfolge: billige Tests zuerst, teure (strict, einfach-gleich, raster, eigenschaften) zuletzt. Die Reihenfolge ändert
// das Ergebnis nicht (entdeckt = irgendein Test rot), nur die Laufzeit.
const TESTS = ['test.js', 'test-netto.js', 'test-beh.js', 'test-faelle.js', 'test-pruefliste.js', 'test-wg-27.js --regeln', 'test-pflege-27.js --regeln', 'test-grenzen.js', 'test-formulare.js', 'test-amtlich.js', 'test-amtlich-wohngeld.js', 'test-ba-beispiele.js', 'test-musterbescheide.js', 'test-musterbescheide-2.js', 'test-paar-einkommen.js', 'test-rechtsmatrix-familie.js', 'test-rechtsmatrix-grusi.js', 'test-rechtsmatrix-pflege.js', 'test-strict.js', 'test-einfach-gleich.js 3000', 'test-raster.js ' + (process.env.MUT_RASTER || 8000), 'test-eigenschaften.js ' + (process.env.MUT_EIGEN || 3000)];
// Killer-Test zuerst: tools/mutation-killer.json merkt je Fehler den Test, der ihn zuletzt fand. Der läuft zuerst; findet er
// den Fehler nicht mehr, laufen alle übrigen Tests wie bisher. Ergebnis je Fehler (entdeckt/nicht entdeckt) bleibt gleich.
// Neu schreiben: MUT_KILLER_SCHREIBEN=1 (ergänzt tools/mutation-killer.json), MUT_KILLER_AUS=<datei> (nur die eigenen, z. B. Artefakt in CI).
const KILLER_DATEI = path.join(ROOT, 'tools', 'mutation-killer.json');
const KILLER = fs.existsSync(KILLER_DATEI) ? JSON.parse(fs.readFileSync(KILLER_DATEI, 'utf8')) : {};
const finder = (liste) => { for (const t of liste) { try { execSync('node test/' + t, { cwd: tmp, stdio: 'ignore' }); } catch (e) { return t; } } return null; };
const ohneZahl = (t) => t.split(' ')[0];
// Erst ohne Mutation: ist der saubere Lauf schon rot (z. B. Datei nicht in die Kopie aufgenommen), wäre jedes „entdeckt“
// wertlos (Lauf 44912420018: alle Fehler „entdeckt“, erst am Ende fiel der rote Grundlauf auf). Deshalb vorher prüfen und abbrechen.
// MUT_GRUND=<test,…>: nur den Grundlauf dieser Tests in der Kopie prüfen und enden (schnell, in der normalen CI: fehlt eine Datei in der
// Kopierliste, fällt es sofort auf und nicht erst in den schweren Tests; Lauf 50397355166)
const NUR_GRUND = (process.env.MUT_GRUND || '').split(',').map((x) => x.trim()).filter(Boolean);
const grundRot = finder(NUR_GRUND.length ? NUR_GRUND : TESTS);
if (grundRot) {
  console.log('Ohne Fehler laufen die Tests nicht durch (rot: ' + grundRot + ') – erst npm test reparieren oder fehlende Datei in die Kopierliste oben aufnehmen. Ausgabe:');
  try { execSync('node test/' + grundRot, { cwd: tmp, stdio: 'inherit' }); } catch (e) { /* Ausgabe steht oben */ }
  fs.rmSync(tmp, { recursive: true, force: true });
  process.exit(1);
}

if (NUR_GRUND.length) { fs.rmSync(tmp, { recursive: true, force: true }); console.log('Mutationstest: Grundlauf in der Kopie grün (' + NUR_GRUND.join(', ') + ')'); process.exit(0); }

let unentdeckt = 0, geprueft = 0, killerTreffer = 0;
const neueKiller = {};
for (const m of MEINE) {
  const [name, alt, neu] = m, datei = DATEI(m), orig = ORIG[datei];
  if (orig.split(alt).length !== 2) { console.log('UNGÜLTIG (Stelle nicht genau einmal gefunden): ' + name); unentdeckt++; continue; }
  fs.writeFileSync(path.join(tmp, datei), orig.replace(alt, neu));
  geprueft++;
  const k = TESTS.find((t) => ohneZahl(t) === KILLER[name]);
  const reihe = k ? [k, ...TESTS.filter((t) => t !== k)] : TESTS;
  const gefunden = finder(reihe);
  if (gefunden === null) { unentdeckt++; console.log('NICHT ENTDECKT: ' + name); } else {
    if (gefunden === k) killerTreffer++;
    neueKiller[name] = ohneZahl(gefunden);
    console.log('entdeckt: ' + name + ' (von ' + ohneZahl(gefunden) + ')');
  }
  fs.writeFileSync(path.join(tmp, datei), orig);
}
const sauberRot = finder(TESTS);
fs.rmSync(tmp, { recursive: true, force: true });
if (sauberRot) { console.log('Ohne Fehler laufen die Tests nicht durch (rot: ' + sauberRot + ') – erst npm test reparieren.'); process.exit(1); }
const sortiert = (o) => Object.fromEntries(Object.keys(o).sort().map((x) => [x, o[x]]));
if (process.env.MUT_KILLER_AUS) fs.writeFileSync(process.env.MUT_KILLER_AUS, JSON.stringify(sortiert(neueKiller), null, 1) + '\n');
if (process.env.MUT_KILLER_SCHREIBEN === '1') {
  const alle = { ...KILLER, ...neueKiller };
  for (const x of Object.keys(alle)) if (!M.some((m) => m[0] === x)) delete alle[x]; // Einträge entfernter Fehler löschen
  fs.writeFileSync(KILLER_DATEI, JSON.stringify(sortiert(alle), null, 1) + '\n');
}
console.log('Killer-Test zuerst: ' + killerTreffer + ' von ' + Object.keys(neueKiller).length + ' entdeckten Fehlern sofort gefunden');
console.log(unentdeckt ? '\n' + unentdeckt + ' von ' + geprueft + ' eingebauten Fehlern NICHT entdeckt' : '\nMutationstest bestanden: alle ' + geprueft + ' eingebauten Fehler wurden von den Tests entdeckt');
process.exit(unentdeckt ? 1 : 0);
