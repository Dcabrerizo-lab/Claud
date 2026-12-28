// [wg-27] Wohngeldreform 2027 eingepflegt (Gesetzesbeschluss BR-Drs. 738/26, https://dserver.bundestag.de/brd/2026/0738-26.pdf; Zustimmung Bundesrat
// 18.12.2026, TOP 61; abgerufen 19.12.2026). Sollwerte zu Fuß aus dem Gesetzestext, nicht aus der App. Auftrag David 19.12.2026.
//  - bis 31.12.2026 unverändert, ab 01.01.2027 neu; Grenzen genau auf, knapp darunter, knapp darüber
//  - Mietenstufen-Anlage ab 1.1.2027, alter Speicherstand wird umgestellt
//  - Prozesskette Check → Bescheid → Widerspruch in der gebauten App, mit eingebautem Fehler und Gegenprobe
// Aufruf: UMFANG=start node scripts/build.js && node test/test-wg-27.js
'use strict';
const K = require('./kette-hilfe.js');
const R = require('../src/rules.js');
const W = require('../erweiterungen/bescheid-wg.js');
const Plz = require('../src/plz.js');
const fs = require('fs'), path = require('path');
const { ck, ende } = K.pruefer('wg-27');
const ALT = 2026.95, NEU = 2027;
const wg = (s, heute) => R.evaluate(Object.assign({}, s, { heute })).results.find((x) => x.id === 'wohngeld');
const keys = (r) => r.tx.map((x) => x[0]);
const sch = (r) => { const x = r.tx.find((y) => /^schaetz\./.test(y[0])); return x ? x[1] : null; };
const aus = (fn) => { const an = R.RULES.wogg2027; R.RULES.wogg2027 = { ...an, beschlossen: false }; try { return fn(); } finally { R.RULES.wogg2027 = an; } };

function schalter() {
  const g = R.RULES.wogg2027;
  ck('[wg-27] Schalter ehrlich: nicht verkündet, beschlossen mit BR-Drs. 738/26 und 18.12.2026', g.verkuendet === true ? /^BGBl\./.test(g.fundstelle) : g.beschlossen === true && g.drs === 'BR-Drs. 738/26' && g.bundesrat === '18.12.2026');
  ck('[wg-27] gilt ab genau 2027,0, nicht davor', R.wg27(2027) && !R.wg27(2026.999) && !R.wg27(2026 + 11 / 12));
  ck('[wg-27] Schalter aus: alte Grenzen auch 2027', aus(() => R.wg27(2027.5) === false && R.wgMin(2027.5).sicher === 10 && R.wgVermGrenze(5, 2027.5) === 180000));
}
function tabellen() {
  // Anlage 1 (zu § 12 Abs. 1 WoGG n. F.): Gesamtbetrag aus Höchstbetrag und Klimakomponente, abgeschrieben aus BR-Drs. 738/26 S. 8 und 9
  const SOLL = { 1: [380.2, 427.2, 475.2, 530.2, 581.2, 634.2, 696.2], 2: [461.8, 517.8, 575.8, 643.8, 704.8, 769.8, 844.8], 3: [550.6, 616.6, 686.6, 766.6, 838.6, 916.6, 1004.6],
    4: [642.4, 720.4, 800.4, 892.4, 980.4, 1069.4, 1173.4], 5: [733.2, 821.2, 914.2, 1021.2, 1119.2, 1222.2, 1341.2] }, MEHR = [86.8, 98.8, 110.8, 123.8, 133.8, 153.8, 167.8];
  const falsch = [];
  for (let n = 1; n <= 8; n++) for (let st = 1; st <= 7; st++) { const soll = n <= 5 ? SOLL[n][st - 1] : SOLL[5][st - 1] + (n - 5) * MEHR[st - 1]; if (Math.abs(R.wgCap(st, n) - soll) > 0.005) falsch.push([n, st, R.wgCap(st, n), soll]); }
  ck('[wg-27] Höchstbetrag mit Klimakomponente je Haushaltsgröße 1–8 und Mietenstufe I–VII wie Anlage 1 neu', falsch.length === 0, falsch.slice(0, 5));
}
function grenzen() {
  // § 21 Abs. 1 Nr. 1: unter 15 € kein Wohngeld (bis 2026: unter 10 €)
  const alt = R.wgMin(ALT), neu = R.wgMin(NEU);
  ck('[wg-27] kleinster Betrag: 2026 10 €, 2027 15 €', alt.sicher === 10 && alt.roh === 9.5 && neu.sicher === 15 && neu.roh === 14.5);
  // Einkommen so wählen, dass ungerundet 14,99 / 15,00 / 12,00 / 14,40 € herauskommen (1 Person, Stufe III, volle Höchstmiete)
  const M = R.wgMiete(3, 1, 0), y = (roh) => R.wgYmax(1, M, roh);
  const b = (roh, datum, ist) => W.pruefe({ datum, personen: 1, stufe: 3, bruttokalt: 900, mitglieder: [{ art: 'ohne', brutto: 0, unterhalt: y(roh) }], bescheid: ist == null ? {} : { wohngeld: ist } }, R);
  const wert = (roh, datum) => b(roh, datum).rechnung.wohngeld;
  ck('[wg-27] Bescheid-Prüfung: 12 € gibt es 2026, 2027 nicht mehr', wert(12, '2026-12-31') === 12 && wert(12, '2027-01-01') === 0, [wert(12, '2026-12-31'), wert(12, '2027-01-01')]);
  ck('[wg-27] knapp unter 15 € (14,40): 0 €; genau 15,01: 15 €; knapp darüber 16 €', wert(14.4, '2027-02-01') === 0 && wert(15.01, '2027-02-01') === 15 && wert(16, '2027-02-01') === 16);
  const r = b(14.8, '2027-02-01', 15), r0 = b(14.8, '2027-02-01', 0);
  ck('[wg-27] 14,50 bis 14,99 €: 0 € und 15 € passen beide (Rundung offen)', r.rechnung.grenz10 && r.posten[0].wirkung === 'passt' && r0.posten[0].wirkung === 'passt' && r.rechnung.wohngeldGrenz === 15, r.posten[0]);
  // § 21 Abs. 2: 60.000 + 30.000 € je weiteres Mitglied, zusammen höchstens 120.000 €
  ck('[wg-27] Vermögen 2026: 60/90/120/150/180 Tausend', [1, 2, 3, 4, 5].map((n) => R.wgVermGrenze(n, ALT)).join() === '60000,90000,120000,150000,180000');
  ck('[wg-27] Vermögen 2027: höchstens 120.000 €', [1, 2, 3, 4, 5, 12].map((n) => R.wgVermGrenze(n, NEU)).join() === '60000,90000,120000,120000,120000,120000');
  const F4 = { adults: 2, kids: 2, miete: 900, heizkosten: 100, mietstufe: '4', gebJahr: 1988, einkommen: [{ art: 'lohn', b: 2900, n: 2100, p: 1 }] };
  const lv = (v, h) => wg({ ...F4, vermoegen: v }, h).hl;
  ck('[wg-27] 4 Personen: 120.000 € geht, 120.001 € nicht; 2026 gehen 150.000 €', lv(120000, NEU) !== 'vermHoch' && lv(120001, NEU) === 'vermHoch' && lv(150000, ALT) !== 'vermHoch' && lv(150001, ALT) === 'vermHoch');
  ck('[wg-27] Haushaltsbuch/Vermögensanzeige nutzt dieselbe Grenze', R.evaluate({ ...F4, vermoegen: 0, heute: NEU }).grenzen.wohngeld === 120000 && R.evaluate({ ...F4, vermoegen: 0, heute: ALT }).grenzen.wohngeld === 150000);
}
function freibetrag() {
  // § 17 Nr. 1: 1.800 € im Jahr (150 € im Monat) bei GdB 100 oder mindestens Pflegegrad 3
  const S = { adults: 1, kids: 0, miete: 560, heizkosten: 80, mietstufe: '4', gebJahr: 1950, vermoegen: 1000, einkommen: [{ art: 'rente', b: 1250, n: 1100, p: 1 }] };
  const o = (extra, h) => sch(wg({ ...S, ...extra }, h)), ohne = (h) => JSON.stringify(o({}, h));
  const hat = (extra, h) => JSON.stringify(o(extra, h)) !== ohne(h);
  ck('[wg-27] Pflegegrad 3 ohne GdB: 2026 kein Freibetrag, 2027 ja', !hat({ pflegegrad: '3' }, ALT) && hat({ pflegegrad: '3' }, NEU), [o({ pflegegrad: '3' }, NEU), ohne(NEU)]);
  ck('[wg-27] Pflegegrad 2 ohne GdB: 2027 kein Freibetrag (knapp unter der Grenze); Pflegegrad 4 und 5: ja', !hat({ pflegegrad: '2' }, NEU) && hat({ pflegegrad: '4' }, NEU) && hat({ pflegegrad: '5' }, NEU));
  ck('[wg-27] GdB 50 mit Pflegegrad 2: 2026 Freibetrag, 2027 nicht mehr', hat({ gdb: '50', pflegegrad: '2' }, ALT) && !hat({ gdb: '50', pflegegrad: '2' }, NEU));
  ck('[wg-27] GdB 100: 2026 und 2027 Freibetrag; GdB 90 nicht', hat({ gdb: '100' }, ALT) && hat({ gdb: '100' }, NEU) && !hat({ gdb: '90' }, NEU));
  ck('[wg-27] GdB 100 und Pflegegrad 5: nur ein Freibetrag', JSON.stringify(o({ gdb: '100', pflegegrad: '5' }, NEU)) === JSON.stringify(o({ gdb: '100' }, NEU)));
  // weitere Personen: Pflegegrad nicht gefragt -> 2027 nur obere Grenze
  const a = o({}, NEU), b = o({ bhWeitere: '1' }, NEU);
  ck('[wg-27] weitere Person mit Behinderung: 2027 nur „möglich“ mehr (untere Zahl gleich, obere höher)', a.a.eur === b.a.eur && b.b.eur > a.b.eur, [a, b]);
}
function einkommen() {
  // § 14 Abs. 2 Nr. 15 a. F. gestrichen: Sparer-Pauschbetrag 1.000 € (§ 20 Abs. 9 EStG) bleibt frei, bisher nur 100 €
  const S = { adults: 1, kids: 0, miete: 560, heizkosten: 80, mietstufe: '4', gebJahr: 1950, vermoegen: 40000, einkommen: [{ art: 'rente', b: 1250, n: 1100, p: 1 }] };
  const kap = (k, h) => R.derive({ ...S, kapErtrag: k, heute: h }).kapWG;
  ck('[wg-27] Zinsen: 2026 über 100 €, 2027 über 1.000 € im Jahr zählen', kap(100, ALT) === 0 && kap(1300, ALT) === 100 && kap(1000, NEU) === 0 && Math.abs(kap(1012, NEU) - 1) < 1e-9 && kap(1012, ALT) === 76, [kap(1000, NEU), kap(1012, NEU)]);
  ck('[wg-27] Zinsen: Grundsicherungsgeld unverändert (100 € frei)', R.derive({ ...S, kapErtrag: 1300, heute: NEU }).kapSGB === R.derive({ ...S, kapErtrag: 1300, heute: ALT }).kapSGB);
  // § 14 Abs. 1 Satz 5: höhere Werbungskosten zählen nicht mehr (Lohn 2.000 €, tatsächlich 300 €, Abzug 30 %)
  const e = (datum, m, b) => W.pruefe({ datum, personen: 2, stufe: 4, bruttokalt: 620, mitglieder: [m], bescheid: b || {} }, R);
  const L = { art: 'lohn', brutto: 2000, abzug: 30, werbung: 300 };
  ck('[wg-27] Werbungskosten 300 €: 2026 1.190,00 €, 2027 nur Pauschbetrag 102,50 € = 1.328,25 €', e('2026-12-31', L).rechnung.einkommen === 1190 && e('2027-01-01', L).rechnung.einkommen === 1328.25, [e('2026-12-31', L).rechnung.einkommen, e('2027-01-01', L).rechnung.einkommen]);
  // § 14 Abs. 1 Satz 3 Nr. 2: pauschal besteuerter Minijob ohne Werbungskosten
  const mj = { art: 'lohn', brutto: 600, abzug: 0, abzugOffen: true, minijob: true, werbung: 50 };
  ck('[wg-27] Minijob: 2026 eigene Werbungskosten 50 €, 2027 keine', e('2026-12-31', mj).rechnung.einkommen === 550 && e('2027-01-01', mj).rechnung.einkommen === 600, [e('2026-12-31', mj).rechnung.einkommen, e('2027-01-01', mj).rechnung.einkommen]);
  const sb = { personen: 2, stufe: 4, bruttokalt: 620, schwerbehindert: 1, mitglieder: [{ art: 'rente', brutto: 1400, abzug: 20 }] };
  ck('[wg-27] Freibetrag je Person 150 € im Monat in der Bescheid-Prüfung', W.rechne({ ...sb, datum: '2027-03-01' }, R).freibetraege === 150);
  // § 19 Abs. 4: nie höher als die zu berücksichtigende Miete (kleine Miete, 12 Personen, Mindesteinkommen)
  const viel = (datum) => W.rechne({ datum, personen: 12, stufe: 1, bruttokalt: 100, mitglieder: [{ art: 'ohne', brutto: 0 }] }, R);
  const v26 = viel('2026-12-31'), v27 = viel('2027-01-01');
  ck('[wg-27] § 19 Abs. 4: Wohngeld höchstens so hoch wie die Miete', v27.wohngeld <= v27.miete && v26.wohngeld > v26.miete, [v26.wohngeld, v26.miete, v27.wohngeld]);
  ck('[wg-27] 14 Personen: je 65 € mehr ab der 13. Person, unverändert', Math.round(R.wgEnde(14, 1205, 5000, NEU)) === 1335 && R.wgEnde(12, 1205, 5000, NEU) === 1205);
  // § 14 Abs. 1 Satz 3 Nr. 2 n. F.: Rentnerpaar, 1.000 € Rente, Minijob 600 € ohne Pauschbetrag: (991,50 + 600) × 0,9 = 1.432,35 € → 215,93 € (mit Pauschbetrag wären es 250,78 €)
  const mjR = sch(wg({ adults: 2, kids: 0, miete: 600, mietstufe: '3', vermoegen: 0, gebJahr: 1950, bezug: {}, einkommen: [{ art: 'rente', b: 1000, n: 880, p: 1 }, { art: 'lohn', b: 600, n: 600, p: 2 }] }, 2027.05));
  ck('[wg-27] Minijob vorsichtig ohne Werbungskosten-Pauschbetrag: ab 220 €', mjR && mjR.a.eur === 220, mjR);
}
function check() {
  const S = { adults: 1, kids: 1, kidsU6: 1, miete: 700, heizkosten: 80, mietstufe: '3', plz: '90419', vermoegen: 500, gebJahr: 1990, einkommen: [{ art: 'lohn', b: 1700, n: 1240, p: 1 }] }; // 1.800 € liegt 2027 im Übergang der zwei Wege (Kinderzuschlag 304 € statt 297 €): dort „möglich“
  const a = wg(S, ALT), b = wg(S, NEU);
  ck('[wg-27] Januar 2027: „wahrscheinlich“ mit Betrag und Hinweis auf die neuen Regeln, nicht mehr „kennt die Werte nicht“', b.level === 'ja' && !!sch(b) && keys(b).includes('wohngeld.neu27') && !keys(b).some((k) => /reform27|stand2026/.test(k)), keys(b));
  ck('[wg-27] Dezember 2026: alter Betrag, Vorab-Hinweis, kein neuer Hinweis', a.level === 'ja' && JSON.stringify(sch(a)) === JSON.stringify(sch(wg(S, 2026.5))) && keys(a).includes('wohngeld.reform27bald') && !keys(a).includes('wohngeld.neu27'));
  const hoch = { ...S, einkommen: [{ art: 'lohn', b: 6000, n: 3800, p: 1 }] };
  ck('[wg-27] Einkommen zu hoch: weiter „eher nicht“, mit Hinweis auf die neuen Regeln', wg(hoch, NEU).level === 'nein' && keys(wg(hoch, NEU)).includes('wohngeld.neu27'));
  ck('[wg-27] Ausschluss (Grundsicherungsgeld) unverändert', wg({ ...S, bezug: { grundsicherungsgeld: true } }, NEU).level === 'nein');
  // Vorrang: Wohngeld/Kinderzuschlag vor Grundsicherungsgeld gilt 2027 wieder (die Werte sind bekannt)
  const P = { adults: 2, kids: 2, kidsU6: 1, kids14: 0, young: 0, ek1Art: 'lohn', ek1Brutto: 2600, ek1Netto: 2000, brutto: 2600, netto: 2000, miete: 900, heizkosten: 80, plz: '90419', mietstufe: '4', gebJahr: 1990, vermoegen: 0, bezug: {} };
  const gg = (h) => R.evaluate({ ...P, heute: h }).results.find((x) => x.id === 'ggeld').hl;
  ck('[wg-27] Vorrang Wohngeld/Kinderzuschlag vor Grundsicherungsgeld 2026 und 2027 gleich', gg(2026.5) === 'vorrang' && gg(2027.05) === 'vorrang', [gg(2026.5), gg(2027.05)]);
}
function uebergang() {
  // § 41 WoGG: Bescheid 2027 kann Monate vor Januar 2027 enthalten. Passt er zum alten Recht: „bitte prüfen“, nie sicher „zu wenig“
  const f = { personen: 1, stufe: 3, bruttokalt: 480, mitglieder: [{ art: 'rente', brutto: 1300, abzug: 20 }] };
  const alt = W.rechne({ ...f, datum: '2026-12-01' }, R), neu = W.rechne({ ...f, schwerbehindert: 1, datum: '2027-02-01' }, R);
  const r = W.pruefe({ ...f, schwerbehindert: 1, datum: '2027-02-01', bescheid: { einkommen: alt.einkommen, wohngeld: alt.wohngeld } }, R);
  // Prüfrunde 9 (A1): Der Freibetrag zählt nach altem Recht nicht bei Pflegegrad 3 ohne GdB; der Bescheid kann Monate aus 2026 richtig rechnen → „bitte prüfen“
  ck('[wg-27] Freibetrag fehlt im Bescheid 2027: „bitte prüfen“ mit Frage nach 2026, nie sicher', neu.wohngeld > alt.wohngeld + 1 && r.zuWenigImMonat === 0 && r.wgUebergang && r.posten.some((p) => p.key === 'einkommen' && p.wirkung === 'pruefen' && p.frageRs === 'wguebergang'), [alt.wohngeld, neu.wohngeld, r.posten.map((p) => [p.key, p.wirkung])]);
  const L = { personen: 2, stufe: 4, bruttokalt: 620, mitglieder: [{ art: 'lohn', brutto: 2000, abzug: 30, werbung: 300 }] };
  const a2 = W.rechne({ ...L, datum: '2026-12-01' }, R);
  const u = W.pruefe({ ...L, datum: '2027-02-01', bescheid: { einkommen: a2.einkommen, wohngeld: a2.wohngeld } }, R);
  ck('[wg-27] Bescheid 2027 mit Zahlen nach altem Recht: „bitte prüfen“ mit Frage nach dem Zeitraum', u.wgUebergang === true && u.posten.every((p) => p.wirkung === 'pruefen' && p.frageRs === 'wguebergang') && u.zuWenigImMonat === 0, u.posten.map((p) => [p.key, p.wirkung]));
  const g = W.pruefe({ ...L, datum: '2027-02-01', bescheid: { einkommen: 1328.25, wohngeld: W.rechne({ ...L, datum: '2027-02-01' }, R).wohngeld } }, R);
  ck('[wg-27] Gegenprobe: richtiger Bescheid 2027 passt, kein Grund', g.posten.every((p) => p.wirkung === 'passt') && g.gruende.length === 0);
  ck('[wg-27] Bescheid vom 31.12.2026, geprüft 2027: altes Recht (§ 41 Abs. 2 WoGG)', W.rechne({ ...L, datum: '31.12.2026' }, R).neu === false && W.rechne({ ...L, datum: '01.01.2027' }, R).neu === true);
}
function mietenstufen() {
  const D = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'content', 'plz-data.json'), 'utf8')); Plz.init(D);
  // Stichprobe, abgeschrieben aus der Anlage BR-Drs. 738/26 (S. 9 ff.): [PLZ, Ort, 2026, 2027]
  const S = [['71032', 'Böblingen', 6, 7], ['86899', 'Landsberg am Lech', 6, 6], ['79098', 'Freiburg im Breisgau', null, 6], ['69117', 'Heidelberg', null, 5], ['80331', 'München', 7, 7], ['90419', 'Nürnberg', null, 5], ['03046', 'Cottbus', 2, 2], ['78462', 'Konstanz', null, 5], ['70734', 'Fellbach', null, 6], ['75175', 'Pforzheim', null, 4]];
  for (const [p, ort, alt, neu] of S) { const a = Plz.lookup(p, false), n = Plz.lookup(p, true); const c = n && n.candidates.find((x) => x.label.startsWith(ort.split(' ')[0])); ck(`[wg-27] Mietenstufe ${ort} (${p}) 2027: ${neu}`, !!c && c.stufe === neu && (alt == null || a.stufe === alt), c); }
  // Kreis Landsberg am Lech: Stufe IV (Beschlussempfehlung), Stadt VI
  ck('[wg-27] Landkreis Landsberg am Lech IV (Kaufering), Stadt VI', Plz.lookup('86916', true).stufe === 4 && Plz.lookup('86899', true).stufe === 6);
  // Jede Zeile der Anlage: Orte mit eigener Stufe 2027 haben genau die Stufe der Anlage
  const roh = fs.readFileSync(path.join(__dirname, '..', 'content', 'quellen', 'roh', 'wogv-2027.txt'), 'utf8').split('\n'), ROM = { I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6, VII: 7 };
  const zeilen = roh.filter((l) => /\t/.test(l)); ck('[wg-27] Anlage vollständig eingelesen (1.880 Zeilen, 16 Länder)', zeilen.length === 1880 && roh.filter((l) => /^Land:/.test(l)).length === 16, zeilen.length);
  const zahl = {}; zeilen.forEach((l) => { const [n, s] = l.split('\t'); (zahl[n] = zahl[n] || new Set()).add(ROM[s]); });
  let n = 0; const falsch = []; Object.values(D.stufen27.kreise).forEach((g) => g.forEach(([name, st]) => { n++; if (zahl[name] && !zahl[name].has(st)) falsch.push([name, st]); }));
  ck('[wg-27] Gemeinden der geänderten Kreise: Stufe wie in der Anlage', n > 500 && falsch.length === 0, falsch.slice(0, 5));
  ck('[wg-27] bis 2026 unverändert: ohne Schalter bzw. vor 2027 die alten Stufen', Plz.lookup('71032').stufe === 6 && /2023/.test(Plz.info(false).wogv) && /1\.1\.2027/.test(Plz.info(true).wogv));
  // alter Speicherstand
  const u = (p, pick, s, ab) => Plz.umstellen27(p, pick, s, ab);
  ck('[wg-27] alter Vorgang Böblingen Stufe 6 → 7; vor 2027 nicht; selbst gewählte 5 bleibt; schon 7 bleibt', (u('71032', '', '6', true) || {}).stufe === '7' && u('71032', '', '6', false) === null && u('71032', '', '5', true) === null && u('71032', '', '7', true) === null);
  const viele = Object.keys(D.stufen27.plz).find((p) => { const a = Plz.lookup(p, false); return !a.sure && a.candidates.some((c, i) => c.stufe && Plz.lookup(p, true).candidates[i] && Plz.lookup(p, true).candidates[i].label === c.label && Plz.lookup(p, true).candidates[i].stufe && Plz.lookup(p, true).candidates[i].stufe !== c.stufe) && !Plz.lookup(p, true).sure; });
  const a = Plz.lookup(viele, false), c = a.candidates.find((x) => { const y = Plz.lookup(viele, true).candidates.find((z) => z.label === x.label && z.kreis === x.kreis); return x.stufe && y && y.stufe && y.stufe !== x.stufe; });
  const uu = u(viele, c.label + '|' + c.kreis + '|' + c.stufe, String(c.stufe), true);
  ck('[wg-27] alter Vorgang mit gewähltem Ort: Stufe und Auswahl umgestellt', !!uu && uu.stufe !== String(c.stufe) && uu.pick === c.label + '|' + c.kreis + '|' + uu.stufe, [viele, uu]);
}
function texte() {
  const L = (f) => JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'src', 'lang', f), 'utf8'));
  for (const l of ['de', 'en', 'fr', 'tr', 'ar', 'fa', 'fa-AF', 'pl', 'ro', 'ru', 'uk', 'so', 'ps']) {
    const a = L(l + '.json')['t.wohngeld.neu27'] || '', z = L('zusatz/' + l + '.json');
    ck(`[wg-27] Texte ${l}: neue Regeln (15 €, 1.800 €, GdB 100, Pflegegrad 3), Grenze 15 €, Übergangsfrage § 41`, /15 €/.test(a) && /1[.,]800 €/.test(a) && /GdB 100/.test(a) && /Pflegegrad 3/.test(a) && /15 €/.test(z['pb.wg.grenz27'] || '') && /§ 41 WoGG/.test(z['pb.frage.wguebergang'] || ''));
    ck(`[wg-27] Texte ${l}: nicht als verkündet bezeichnet`, !/verkündet|Bundesgesetzblatt|BGBl/.test(a) && /Bundesrat/.test(a));
  }
}
// Prozesskette in der gebauten App: Check → Antrag → Bescheid (mit Fehler) → Widerspruch, Gegenprobe ohne Fehler
async function kette() {
  const s = K.seite({ 'lotse.ack': '1' }, { fassung: 'start' }); await K.warte(80);
  const D = s.w.Date, t0 = new D('2027-02-10T12:00:00Z').getTime();
  class F extends D { constructor(...a) { if (a.length) super(...a); else super(t0); } static now() { return t0; } }
  s.w.Date = F;
  s.w.__solo.set({ adults: 1, kids: 0, miete: '560', heizkosten: '80', plz: '71032', mietstufe: '6', ek1Art: 'rente', ek1Brutto: '1300', ek1Netto: '1150', vermoegen: '500', gebJahr: 1950, pflegegrad: '3', bezug: {} }); await K.warte(60);
  const k = s.d.querySelector('[data-id="wohngeld"]'), kt = k ? k.textContent.replace(/\s+/g, ' ') : '';
  ck('[wg-27] Kette 1 (Check, Februar 2027): alter Stand Mietenstufe VI wird VII, Karte mit Betrag und Hinweis', s.w.__solo.state().mietstufe === '7' && /wahrscheinlich/i.test(kt) && /€/.test(kt) && /Bundesrat/.test(kt), [s.w.__solo.state().mietstufe, kt.slice(0, 200)]);
  ck('[wg-27] Kette 1: Antrag vorbereiten möglich, Höchstbetrag-Zeile ohne alten Vorbehalt', !!(k && /Antrag/.test(kt)) && !/kennt die neuen Werte/.test(s.$('mieteGrenze').textContent), s.$('mieteGrenze').textContent.slice(0, 160));
  const A = s.w.eval('BescheidWG'), RU = s.w.eval('Rules');
  const f = { datum: '2027-02-01', personen: 1, stufe: 7, bruttokalt: 480, schwerbehindert: 1, mitglieder: [{ art: 'rente', brutto: 1300, abzug: 10 }] };
  const soll = A.rechne(f, RU), fehler = A.rechne({ ...f, schwerbehindert: 0, mitglieder: [{ art: 'rente', brutto: 1450, abzug: 10 }] }, RU);
  const schlecht = A.pruefe({ ...f, bescheid: { miete: soll.miete, einkommen: fehler.einkommen, wohngeld: fehler.wohngeld } }, RU);
  ck('[wg-27] Kette 2 (Bescheid ohne Freibetrag und mit zu hoher Rente: passt zu keinem Recht): zu wenig, mit Grund zu §§ 14–17 WoGG', schlecht.zuWenigImMonat === soll.wohngeld - fehler.wohngeld && schlecht.zuWenigImMonat > 1 && schlecht.gruende.some((p) => p.key === 'einkommen' && /Freibeträge/.test(p.grund)), schlecht.posten.map((p) => [p.key, p.wirkung]));
  const WT = s.w.eval('Widerspruch');
  const text = WT.text({ art: 'wohngeld', absender: { name: 'Erika Muster', strasse: 'Weg 1', ort: '71032 Böblingen' }, stelle: { name: 'Stadt Böblingen' }, bescheidDatum: '2027-02-01', heute: '2027-02-10', punkte: WT.punkteSGB2(schlecht) });
  const txt = String(text);
  ck('[wg-27] Kette 3 (Widerspruch): nennt Wohngeld, Datum des Bescheids und den Grund', /Wohngeld/.test(txt) && /2027/.test(txt) && /Freibeträge/.test(txt), txt.slice(0, 300));
  const gut = A.pruefe({ ...f, bescheid: { miete: soll.miete, einkommen: soll.einkommen, wohngeld: soll.wohngeld } }, RU);
  ck('[wg-27] Gegenprobe (Bescheid richtig): kein Grund, kein „zu wenig“', gut.gruende.length === 0 && gut.zuWenigImMonat === 0 && gut.posten.every((p) => p.wirkung === 'passt'));
  ck('[wg-27] keine Skriptfehler', s.errors.length === 0, s.errors.slice(0, 2));
  s.w.close();
}
// --regeln: nur die Rechenteile, ohne gebaute App (Mutationstest, tools/mutationstest.js)
(async () => { schalter(); tabellen(); grenzen(); freibetrag(); einkommen(); check(); uebergang(); if (process.argv.includes('--regeln')) return ende(); mietenstufen(); texte(); await kette(); ende(); })().catch((e) => { console.log('FAIL [wg-27] Abbruch: ' + (e && e.stack)); process.exit(1); });
