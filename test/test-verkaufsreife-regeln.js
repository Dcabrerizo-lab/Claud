// Korrekturen aus der Verkaufsreife-Prüfung vom 02.12.2026 (Inhalt, Bedienung R2, schwere Tests R6) in src/rules.js.
// Quellen (Abruf 02.12.2026): gesetze-im-internet.de/uhvorschg/__1.html, __2.html (UVG); sgb_2/__7.html (§ 7 Abs. 4 SGB II);
// sgb_3/__153.html (Leistungsentgelt); sgb_6/__37.html (Altersrente für schwerbehinderte Menschen); sgb_2/__22.html, sgb_12/__42a.html (Miete im Bedarf).
// Aufruf: node test/test-verkaufsreife-regeln.js
'use strict';
const R = require('../src/rules.js');
let n = 0, fails = 0;
const ck = (name, ok, info) => { n++; if (!ok) { fails++; console.log('FAIL ' + name + (info !== undefined ? ' ' + JSON.stringify(info) : '')); } };
const ev = (o) => R.evaluate(Object.assign({ heute: 2026.92, bezug: {}, mietstufe: '4', vermoegen: 1000 }, o));
const karte = (o, id) => ev(o).results.find((r) => r.id === id);
const keys = (r) => r.tx.map((t) => t[0]);
const spanne = (r) => { const t = r.tx.find((x) => x[0] === 'schaetz.spanne' || x[0] === 'schaetz.eins'); return t ? [t[1].a.eur, (t[1].b || t[1].a).eur] : null; };

// ---------- 1. R2: „Wie viel Unterhalt zahlt der andere Elternteil?“ – „Nichts“ wirkt wie der Haken „Unterhalt fehlt“ ----------
const ae = { adults: 1, kids: 2, art1: 'lohn', brutto: 1700, netto: 1300, miete: 900, gebJahr: 1990 };
const uvg = (o) => karte(Object.assign({}, ae, o), 'uvg');
ck('[r2] „Nichts“ (0) bei Alleinerziehenden: Unterhaltsvorschuss wahrscheinlich wie mit Haken', uvg({ unterhalt: 0 }).level === 'ja' && uvg({ unterhaltFehlt: true }).level === 'ja', uvg({ unterhalt: 0 }));
ck('[uvg-offen] Alleinerziehend, Unterhalt leer und ohne Haken: möglich, Angabe fehlt (nie „unwahrscheinlich“)', uvg({ unterhalt: '' }).level === 'vielleicht' && uvg({ unterhalt: '' }).hl === 'angabeFehlt' && keys(uvg({ unterhalt: '' })).join() === 'fehlt.unterhalt', uvg({ unterhalt: '' }));
const zus = (o) => R.evaluate(Object.assign({}, ae, { vermoegen: 0 }, o)).zusammen.map((z) => z[0]);
ck('[uvg-offen] „Zuerst Unterhaltsvorschuss beantragen“ nur mit Antwort zum Unterhalt', !zus({ unterhalt: '' }).includes('z.uvgZuerst') && zus({ unterhalt: 0 }).includes('z.uvgZuerst'), [zus({ unterhalt: '' }), zus({ unterhalt: 0 })]);
ck('[uvg-offen] Asylverfahren oder Duldung: die offene Frage bleibt sichtbar', uvg({ aufenthalt: 'asyl', unterhalt: '' }).level === 'vielleicht' && uvg({ aufenthalt: 'asyl', unterhalt: '' }).hl === 'angabeFehlt' && uvg({ aufenthalt: 'asyl', unterhalt: 0 }).hl === 'vielleicht', uvg({ aufenthalt: 'asyl', unterhalt: '' }));
ck('[uvg-offen] Gegenproben: Paar leer, Wechselmodell mit einem Kind, kein Kind: weiter nein', uvg({ adults: 2, unterhalt: '' }).level === 'nein' && uvg({ kids: 1, uvgWechsel: true, unterhalt: '' }).level === 'nein' && uvg({ kids: 0, unterhalt: '' }).level === 'nein');
// [unterhalt-bis] Anzeige: ohne Antwort zum Unterhalt höchstens-Beträge („bis etwa“); die Regeln selbst bleiben unverändert (Rechenweg, Mehrarbeit, amtliche Beispiele)
{
  const BETR = ['ggeld', 'kiz', 'wohngeld'], sch = (r) => r && r.tx.filter((t) => /^schaetz\.(eins|spanne|bis|mind)$/.test(t[0]))[0], ob = (r) => { const s = sch(r); return s ? (s[1].b || s[1].a).eur : null; };
  let faelle = 0, wegF = 0, fest = [], hoeher = [], regel = [], wege = [], gegen = [], mehrWeg = [], ohne = 0;
  for (const kids of [1, 2, 3]) for (const u6 of [0, 1]) for (const netto of [0, 600, 900, 1300, 1700, 2200, 2800]) for (const miete of [450, 700, 1000]) {
    const f = { heute: 2026.92, bezug: {}, mietstufe: '4', vermoegen: 1000, gebJahr: 1990, adults: 1, kids, kidsU6: u6, art1: netto ? 'lohn' : 'keins', brutto: Math.round(netto * 1.3), netto, miete, unterhalt: '' };
    const roh = R.evaluate(f), vor = JSON.stringify(roh), a = R.hoechstens(roh), id = JSON.stringify([kids, u6, netto, miete]);
    if (JSON.stringify(roh) !== vor) regel.push(id);
    for (const b of BETR) {
      const r = a.results.find((x) => x.id === b), alt = roh.results.find((x) => x.id === b), s = sch(r); if (!s) continue;
      faelle++; if (s[0] !== 'schaetz.bis' || ob(r) !== ob(alt)) fest.push(id + b);
      for (const u of [0, 150, 300, 500, 900]) { const x = ob(R.evaluate(Object.assign({}, f, { unterhalt: u })).results.find((y) => y.id === b)); if (x != null && x > ob(r)) hoeher.push([id, b, u, ob(r), x]); }
    }
    if (a.wege) for (const k of ['aBetrag', 'bBetrag']) if (a.wege[k]) { wegF++; if (!(a.wege[k].mind && a.wege[k].lo.eur === 0 && a.wege[k].hi.eur === roh.wege[k].hi.eur)) wege.push([id, k, a.wege[k], roh.wege[k]]);
      for (const u of [0, 150, 300, 500, 900]) { const y = R.evaluate(Object.assign({}, f, { unterhalt: u })).wege; if (y && y[k] && y[k].hi.eur > a.wege[k].hi.eur) mehrWeg.push([id, k, u, a.wege[k].hi.eur, y[k].hi.eur]); } }
    if (a.wege && ((roh.wege.aBetrag && !a.wege.aBetrag) || (roh.wege.bBetrag && !a.wege.bBetrag))) ohne++;
    for (const o of [{ unterhalt: 0 }, { unterhalt: 300 }, { adults: 2 }]) { const x = R.evaluate(Object.assign({}, f, o)); if (R.hoechstens(x) !== x) gegen.push([id, o]); }
  }
  ck('[unterhalt-bis] jeder Betrag bei offenem Unterhalt ist „bis etwa“ mit derselben Obergrenze (' + faelle + ' Beträge)', faelle > 100 && !fest.length, fest.slice(0, 5));
  ck('[unterhalt-bis] mit Antwort (0 bis 900 €) nie mehr als „bis etwa“', !hoeher.length, hoeher.slice(0, 8));
  ck('[unterhalt-bis] Summen der zwei Wege ebenso (' + wegF + ')', wegF > 20 && !wege.length, wege.slice(0, 4));
  ck('[unterhalt-bis] Summe eines Wegs mit Antwort nie höher; ohne Betrag einer Karte keine Summe (' + ohne + ' Fälle)', !mehrWeg.length && ohne > 5, mehrWeg.slice(0, 6));
  const WW = require('../src/mehrarbeit.js'), ww = (u) => (WW.wasWaereWenn({ heute: 2026.92, bezug: {}, mietstufe: '4', vermoegen: 1000, gebJahr: 1990, adults: 1, kids: 2, art1: 'lohn', brutto: 1700, netto: 1300, miete: 900, unterhalt: u }, { lohn: 100 }, R) || {}).hinweise || [];
  ck('[unterhalt-bis] „Was wäre, wenn?“: Hinweis nur bei offener Angabe', ww('').includes('ww.unterhaltOffen') && !ww(0).includes('ww.unterhaltOffen') && !!WW.WW_TEXTE['ww.unterhaltOffen'], [ww(''), ww(0)]);
  ck('[unterhalt-bis] Ergebnis der Regeln wird nicht verändert', !regel.length, regel.slice(0, 5));
  ck('[unterhalt-bis] Gegenprobe: beantwortet oder Paar = unverändert', !gegen.length, gegen.slice(0, 5));
}
ck('[r2] 300 € für 2 Kinder (unter 2 × 299 €): möglich mit Anrechnung', uvg({ unterhalt: 300 }).level === 'vielleicht' && keys(uvg({ unterhalt: 300 })).includes('uvg.teil'));
ck('[r2] 700 € für 2 Kinder (mehr als jeder mögliche Unterhaltsvorschuss): nein', uvg({ unterhalt: 700 }).level === 'nein');
ck('[r2] Paar mit 0 €: nur mit Haken (zweite Person kann der andere Elternteil sein, § 1 Abs. 3 UVG)', uvg({ adults: 2, unterhalt: 0 }).level === 'nein');
ck('[r2] Wechselmodell bei einem Kind gilt auch nach „Nichts“', karte(Object.assign({}, ae, { kids: 1, unterhalt: 0, uvgWechsel: true }), 'uvg').level === 'nein');
ck('[r2] derive: unterhaltFehlt und unterhaltDirekt bei 0 €', R.derive(Object.assign({}, ae, { unterhalt: 0 })).unterhaltFehlt === true && R.derive(Object.assign({}, ae, { unterhalt: 0 })).unterhaltDirekt === true);
ck('[r2] „Nichts“: geschätzter Unterhaltsvorschuss zählt wie mit Haken als Einkommen der Kinder', R.derive(Object.assign({}, ae, { unterhalt: 0 })).uvgEst === R.derive(Object.assign({}, ae, { unterhaltFehlt: true, unterhalt: 0 })).uvgEst && R.derive(Object.assign({}, ae, { unterhalt: 0 })).uvgEst === 598);
ck('[r2] Teilbetrag ohne Haken: Unterhaltsvorschuss nur offen (vorsichtige Seite), nicht sicher', R.derive(Object.assign({}, ae, { unterhalt: 300 })).uvgEst === 0 && R.derive(Object.assign({}, ae, { unterhalt: 300 })).uvgOffen === 298);
ck('[r2] Ein Kind von 12 bis 17 (Haken „ab 12“): Grenze 394 €, 350 € Unterhalt -> möglich', karte(Object.assign({}, ae, { kids: 1, kinder12: true, unterhalt: 350 }), 'uvg').level === 'vielleicht');

// ---------- 2. Leere Miete: Grundsicherungsgeld und Grundsicherung im Alter „Angaben fehlen“ statt „unwahrscheinlich“ ----------
const lohn = { adults: 1, kids: 0, art1: 'lohn', brutto: 1300, mietstufe: '3', gebJahr: 1985 };
const rente = { adults: 1, kids: 0, art1: 'rente', brutto: 900, mietstufe: '3', gebJahr: 1950 };
ck('[miete-leer] Grundsicherungsgeld: Miete leer -> „Angaben fehlen“ (Miete)', karte({ ...lohn, miete: '' }, 'ggeld').hl === 'angabeFehlt' && keys(karte({ ...lohn, miete: '' }, 'ggeld')).includes('fehlt.miete'), karte({ ...lohn, miete: '' }, 'ggeld'));
ck('[miete-leer] Grundsicherung im Alter: Miete leer -> „Angaben fehlen“ (Miete)', karte({ ...rente, miete: '' }, 'gsa').hl === 'angabeFehlt', karte({ ...rente, miete: '' }, 'gsa'));
ck('[miete-leer] mit 500 € Miete wahrscheinlich (Gegenprobe)', karte({ ...lohn, miete: 500 }, 'ggeld').level === 'ja' && karte({ ...rente, miete: 500 }, 'gsa').level === 'ja');
ck('[miete-leer] Vermögen zu hoch bleibt „nein“ (nicht nur wegen der Miete)', karte({ ...lohn, miete: '', vermoegen: 90000 }, 'ggeld').level === 'nein');

// ---------- 3. Arbeitslosengeld: untere Grenze Steuerklasse V, obere Steuerklasse III (§ 153 SGB III) ----------
const alg = (b, o) => spanne(karte(Object.assign({ adults: 1, kids: 0, art1: 'ohne', arbeitSit: 'arbeitslos', algZeit: true, lohnVorher: b, gebJahr: 1985, miete: 500 }, o), 'alg1'));
// Prüfung 02.12.2026 (Fable): gerechnet wird mit dem Tagesentgelt (Monatslohn x 12 / 365, § 151 SGB III) x 30 Tage (§ 154 SGB III).
// Handrechnung Steuerklasse V, 60 %: 3.000 € -> 1.048,20 €; 4.500 € -> 1.468,50 €; 8.450 € -> 2.424,30 €. Steuerklasse III: 1.400,70 €; 1.953,90 €; 3.243,00 €.
ck('[alg-stkl] 4.500 € brutto: untere Grenze Steuerklasse V 1.460 € (genau 1.468,50 €; vorher 1.620 €), obere Steuerklasse III 1.960 €', JSON.stringify(alg(4500)) === '[1460,1960]', alg(4500));
ck('[alg-stkl] 3.000 € brutto: 1.040 bis 1.410 € (Steuerklasse V 1.048,20 €)', JSON.stringify(alg(3000)) === '[1040,1410]', alg(3000));
ck('[alg-stkl] über der Beitragsbemessungsgrenze: wie 8.450 €, 2.420 bis 3.250 €', JSON.stringify(alg(9000)) === JSON.stringify(alg(8450)) && JSON.stringify(alg(9000)) === '[2420,3250]', alg(9000));
ck('[alg-stkl] untere Grenze nie über dem Wert für Steuerklasse V mit Tagesentgelt', alg(4500)[0] <= 1468.5 && alg(3000)[0] <= 1048.2 && alg(9000)[0] <= 2424.3 && alg(3000, { adults: 2, kids: 1 })[0] <= 1170.6, [alg(4500), alg(3000), alg(9000)]);
ck('[alg-stkl] Merkblatt 1 der BA: 80 € am Tag (2.433,33 € im Monat), Steuerklasse III, Kind = 1.286,40 € liegt in der Spanne, obere Grenze 1.290 €', (() => { const s = alg(2433.33, { adults: 2, kids: 1 }); return s[0] <= 1286.4 && s[1] >= 1286.4 && s[1] === 1290; })(), alg(2433.33, { adults: 2, kids: 1 }));

// ---------- 4. Unpassende Karten ----------
const rp = { adults: 2, art1: 'rente', art2: 'rente', brutto: 1850, brutto2: 600, miete: 380, wohnart: 'eigentum', mietstufe: '2', gebJahr: 1950, vermoegen: 8000 };
ck('[rentnerpaar] Altersrentner-Paar: Grundsicherungsgeld „nein“ mit Verweis (§ 7 Abs. 4 SGB II)', karte(rp, 'ggeld').level === 'nein' && keys(karte(rp, 'ggeld'))[0] === 'ggeld.rentnerPaar', karte(rp, 'ggeld'));
ck('[rentnerpaar] Paar, eine Person mit Lohn: weiter gemischte Bedarfsgemeinschaft „möglich“', karte({ ...rp, art2: 'lohn' }, 'ggeld').level === 'vielleicht' && keys(karte({ ...rp, art2: 'lohn' }, 'ggeld'))[0] === 'ggeld.gemischt');
const kb = { adults: 2, kids: 2, art1: 'lohn', art2: 'ohne', brutto: 3300, miete: 1050, bhPerson: 'minder', gdb: '80', pflegegrad: '3', gebJahr: 1984, vermoegen: 5000 };
ck('[srente-kind] Behinderung nur beim Kind: keine Schwerbehinderten-Altersrente', karte(kb, 'srente').level === 'nein' && keys(karte(kb, 'srente'))[0] === 'srente.kind');
ck('[srente-kind] Erwachsene Person mit GdB 80: weiter „möglich“', karte({ ...kb, bhPerson: 'erwNach25' }, 'srente').level === 'vielleicht');
const em = { adults: 1, art1: 'rente', brutto: 780, miete: 450, mietstufe: '2', gebJahr: 1978, erwerbsgemindert: true, emStd: 'unter3', em5: true, gdb: '60', vermoegen: 2000 };
ck('[em-laeuft] Volle EM-Rente als Einkommen: Karte höchstens „möglich“ mit Hinweis vorn (die Art der Rente ist unbekannt), nicht „wahrscheinlich“ und nicht „schon vorhanden“', karte(em, 'emrente').level === 'vielleicht' && keys(karte(em, 'emrente'))[0] === 'emrente.laeuft');
ck('[em-laeuft] Ohne Rente als Einkommen: weiter „wahrscheinlich“', karte({ ...em, art1: 'ohne', brutto: 0 }, 'emrente').level === 'ja');
const verm = (v) => karte({ adults: 1, art1: 'ohne', brutto: 0, miete: 520, mietstufe: '6', gebJahr: 1981, vermoegen: v }, 'ggeld');
ck('[verm-bald] 13.000 € bei 12.500 € Grenze: Hinweis „neu prüfen“, Stufe bleibt „nein“', verm(13000).level === 'nein' && verm(13000).tx.some((t) => t[0] === 'verm.bald' && t[1].g.eur === 12500));
ck('[verm-bald] 14.000 € (mehr als 10 % darüber): kein Hinweis', verm(14000).level === 'nein' && !keys(verm(14000)).includes('verm.bald'));
ck('[verm-bald] Grundsicherung im Alter: 10.500 € bei 10.000 €: Hinweis', keys(karte({ ...rente, miete: 500, vermoegen: 10500 }, 'gsa')).includes('verm.bald'));

// ---------- 4b. Unpassende Karten, gefunden mit dem Zufallsabgleich am 03.12.2026 ----------
// Arbeitslosengeld (Nahtlosigkeit) über der Regelaltersgrenze: § 136 Abs. 2 SGB III (Abruf 24.11.2026)
const nt = { adults: 1, kids: 0, art1: 'ohne', brutto: 0, miete: 500, arbeitSit: 'krank', krankWochen: 'ende', algZeit: true, lohnVorher: 2000 };
ck('[alg-alt] Krankengeld endet, allein über der Regelaltersgrenze: kein Arbeitslosengeld', karte({ ...nt, gebJahr: 1945 }, 'alg1').level === 'nein' && keys(karte({ ...nt, gebJahr: 1945 }, 'alg1'))[0] === 'alg1.alter', karte({ ...nt, gebJahr: 1945 }, 'alg1'));
ck('[alg-alt] Paar (ältere Person über der Grenze): „möglich“ mit Hinweis Regelaltersgrenze', karte({ ...nt, adults: 2, art2: 'ohne', gebJahr: 1945 }, 'alg1').level === 'vielleicht' && keys(karte({ ...nt, adults: 2, art2: 'ohne', gebJahr: 1945 }, 'alg1')).includes('alg1.alter'));
ck('[alg-alt] Unter der Grenze weiter Nahtlosigkeit „möglich“', karte({ ...nt, gebJahr: 1975 }, 'alg1').level === 'vielleicht' && keys(karte({ ...nt, gebJahr: 1975 }, 'alg1'))[0] === 'alg1.nahtlos');
// Arbeitslosengeld neben laufender Rente: ruht bei Altersrente oder voller EM-Rente (§ 156 Abs. 1 Satz 1 Nr. 3, 4 SGB III, Abruf 03.12.2026)
const al = { adults: 1, kids: 0, art1: 'rente', brutto: 1100, miete: 500, gebJahr: 1962, arbeitSit: 'arbeitslos', algZeit: true, lohnVorher: 3000 };
ck('[alg-rente] Allein mit Rente als Einkommen: höchstens „möglich“, Hinweis vorn', karte(al, 'alg1').level === 'vielleicht' && keys(karte(al, 'alg1'))[0] === 'alg1.rente', karte(al, 'alg1'));
ck('[alg-rente] Ohne Rente weiter „wahrscheinlich“', karte({ ...al, art1: 'ohne', brutto: 0 }, 'alg1').level === 'ja');
ck('[alg-rente] Paar, nur eine Person mit Rente: weiter „wahrscheinlich“ (die arbeitslose Person kann die andere sein)', karte({ ...al, adults: 2, art2: 'ohne', brutto2: 0 }, 'alg1').level === 'ja');
ck('[alg-rente] Paar, beide mit Rente: „möglich“ mit Hinweis', karte({ ...al, adults: 2, art2: 'rente', brutto: 1700, brutto2: 600 }, 'alg1').level === 'vielleicht');
ck('[alg-rente] Einkommensliste: Rente bei Person 1, allein: „möglich“', karte({ ...al, einkommen: [{ art: 'rente', b: 1100, p: 1 }] }, 'alg1').level === 'vielleicht', karte({ ...al, einkommen: [{ art: 'rente', b: 1100, p: 1 }] }, 'alg1'));
ck('[alg-rente] Nahtlosigkeit mit Rente: Hinweis vorn', keys(karte({ ...nt, art1: 'rente', brutto: 900, gebJahr: 1975 }, 'alg1'))[0] === 'alg1.rente');
// Unabhängige Prüfung 03.12.2026 (§ 156 Abs. 1 Satz 2, 3 SGB III, Abruf 03.12.2026): bei teilweiser Erwerbsminderung kann das Arbeitslosengeld
// doch ruhen (Aufforderung zum Antrag auf volle EM-Rente) -> Text sagt „kann es Arbeitslosengeld geben“, nicht „ruht es nicht“.
// Mietenstufe: Die App trägt sie nur bei eindeutiger Postleitzahl selbst ein (plzUpdate in src/app.js) -> „meist“.
const deT = JSON.parse(require('fs').readFileSync(require('path').join(__dirname, '..', 'src', 'lang', 'de.json'), 'utf8'));
ck('[alg-rente] Text: keine feste Zusage bei Witwenrente oder teilweiser EM-Rente', /kann es Arbeitslosengeld geben/.test(deT['t.alg1.rente']) && !/ruht es nicht/.test(deT['t.alg1.rente']) && /§ 156 SGB III/.test(deT['t.alg1.rente']), deT['t.alg1.rente']);
ck('[mietstufe-erkl] Text: Mietenstufe aus der Postleitzahl nur „meist“', /meist/.test(deT['stufe.plz']), deT['stufe.plz']);

// ---------- 6c. Rundung auf 10 €: erst auf Cent (Gleitkomma-Rest), Rastertest-Fälle RASTER-GSA-01/02 ----------
const G = require('./rechtsmatrix/grusi.json');
const f1 = G.find((f) => f.id === 'RASTER-GSA-01'), f2 = G.find((f) => f.id === 'RASTER-GSA-02');
const gsaSp = (h) => spanne(R.evaluate(h).results.find((r) => r.id === 'gsa'));
ck('[r10] Lücke genau 365 € -> 370 € (nicht 360 €)', gsaSp(f1.h) && gsaSp(f1.h)[1] === 370, gsaSp(f1.h));
ck('[r10] untere Grenze genau 895 € -> 900 €', gsaSp(f2.h) && gsaSp(f2.h)[0] === 900, gsaSp(f2.h));

console.log(fails ? fails + ' von ' + n + ' FEHLGESCHLAGEN' : '[verkaufsreife-regeln] ' + n + ' Prüfungen bestanden (R2 Unterhalt, leere Miete, ALG Steuerklasse, unpassende Karten, Vermögen knapp, Rundung)');
process.exit(fails ? 1 : 0);
