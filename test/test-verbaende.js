// Tests: Funde der Wohlfahrts- und Sozialverbände (Caritas, Diakonie, VdK, SoVD, Lebenshilfe, bvkm; Fable 03.12.2026).
// Jede Aussage mit Wortlaut auf gesetze-im-internet.de bzw. DRV geprüft (Abruf 03.12.2026, Quellen in docs/PRUEFLISTE.md und im Code).
// Beträge kommen aus src/rules.js (Regelbedarf, Bezugsgröße, Witwenrenten-Freibetrag), nie als feste Zahl im Text.
// Eigenständig: node test/test-verbaende.js
'use strict';
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');
const R = require('./rules-de.js');
const RU = R.RULES;
const ROOT = path.join(__dirname, '..');
const lies = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
let n = 0, f = 0;
const ok = (name, c, info) => { n++; if (!c) { f++; console.log('FEHLER', name, info !== undefined ? JSON.stringify(info).slice(0, 400) : ''); } };
const karte = (h, id) => R.evaluate(Object.assign({ adults: 1, kids: 0, young: 0, miete: 400, bezug: {} }, h)).results.find((x) => x.id === id);
const hat = (r, k) => !!(r && r.tx.some((t) => t[0] === k));
const par = (r, k) => (r && r.tx.find((t) => t[0] === k) || [])[1];
const eur = (s) => Number(String(s).replace(/[^\d,]/g, '').replace(',', '.'));
const rs1 = RU.regelbedarf.alleinstehend;

// 1. Zuzahlungen mit Grundsicherungsgeld/Sozialhilfe: nur Regelbedarf Stufe 1 (§ 62 Abs. 2 SGB V)
{
  const r = karte({ bezug: { grundsicherungsgeld: true } }, 'zuzahl');
  const p = par(r, 'zuzahl.bezug');
  ok('[vb-zuzahl-bezug] Grundsicherungsgeld: Hinweis Regelbedarf als Bruttoeinnahme', !!p, r && r.tx);
  ok('[vb-zuzahl-bezug] Grenze 2 % / 1 % aus dem Regelbedarf berechnet', p && eur(p.rb) === rs1 && eur(p.grenze2) === Math.round(rs1 * 12 * 2) / 100 && eur(p.grenze1) === Math.round(rs1 * 12) / 100, p);
  ok('[vb-zuzahl-bezug] Sozialhilfe ebenso', hat(karte({ bezug: { sozialamt: true }, gebJahr: 1950 }, 'zuzahl'), 'zuzahl.bezug'));
  ok('[vb-zuzahl-bezug] ohne Bezug kein Hinweis', !hat(karte({ gdb: '60', netto: 1500, brutto: 2000, art1: 'lohn' }, 'zuzahl'), 'zuzahl.bezug'));
}
// 2. Zahnersatz-Härtefall (§ 55 Abs. 2 SGB V) – immer als Hinweis bei den Zuzahlungen
ok('[vb-zahnersatz] Hinweis Zahnersatz bei Zuzahlungen (möglich)', hat(karte({ bezug: { grundsicherungsgeld: true } }, 'zuzahl'), 'zuzahl.zahn'));
ok('[vb-zahnersatz] Hinweis Zahnersatz auch bei „eher nicht“', hat(karte({ netto: 1500, brutto: 2000, art1: 'lohn' }, 'zuzahl'), 'zuzahl.zahn'));
// 3. Pflegegeld und Rentenbeiträge laufen 8 Wochen weiter (§ 34 SGB XI)
{
  const r = karte({ pflegegrad: '3' }, 'pflege');
  ok('[vb-pflege-ruhen] Pflegegeld: Hinweis 8 Wochen Krankenhaus/Reha/Ausland', hat(r, 'pflege.weiter'), r && r.tx);
  ok('[vb-pflege-ruhen] Rentenbeiträge der Pflegeperson laufen weiter', hat(r, 'pflege.renteWeiter'));
}
// 4. Pflegeleistungen ab Antragsmonat (§ 33 Abs. 1 SGB XI)
{
  const de = lies('src/lang/de.json'), sie = lies('src/lang/sie/de.json');
  ok('[vb-pflege-antragsmonat] s.pflege.wo: sofort anrufen, Geld erst ab dem Monat des Antrags', /Monat des Antrags/.test(de['s.pflege.wo']) && /Monat des Antrags/.test(sie['s.pflege.wo']));
}
// 8. Wohneigentum SGB II (§ 12 Abs. 1 Satz 2 Nr. 5, Satz 3 SGB II)
{
  const r = karte({ wohnart: 'eigentum', netto: 300, brutto: 300, art1: 'lohn', vermoegen: 0 }, 'ggeld');
  const p = par(r, 'kdu.eigentumGross');
  ok('[vb-eigentum-flaeche] Grundsicherungsgeld mit Eigentum: Wohnfläche 140/130 m², +20 m² ab der 5. Person', p && p.haus === 140 && p.wohnung === 130 && p.personen === 4 && p.je === 20, r && r.tx);
  ok('[vb-eigentum-flaeche] nur „möglich“', r && r.level !== 'ja');
}
// 9. Behinderten-Pauschbetrag: elektronische Übermittlung seit 2026 (§ 65 Abs. 3a, § 84 Abs. 3h EStDV)
ok('[vb-pausch-elektronisch] Pauschbetrag mit GdB: Hinweis Übermittlung', hat(karte({ gdb: '50' }, 'pausch'), 'pausch.elektronisch'));
ok('[vb-pausch-elektronisch] GdB beantragt: Hinweis Übermittlung', hat(karte({ gdb: 'antrag' }, 'pausch'), 'pausch.elektronisch'));
ok('[vb-pausch-elektronisch] s.pausch.wo nennt die Übermittlung (kein „Antrag nicht nötig“ mehr)', !/nicht nötig/.test(lies('src/lang/de.json')['s.pausch.wo']));
// 10. Elternunterhalt: Gesamteinkommen im Sinne des § 16 SGB IV (§ 94 Abs. 1a SGB XII)
{
  const de = lies('src/lang/de.json'), pf = lies('src/lang/pflege/de.json');
  ['t.hzp.heim', 's.gsa.tip'].forEach((k) => ok('[vb-elternunterhalt] ' + k + ': alle Einkünfte statt „brutto verdient“', !/brutto/.test(de[k]) && /alle Einkünfte/.test(de[k]), de[k]));
  ok('[vb-elternunterhalt] pfl.pi.heim.2: alle Einkünfte', !/brutto/.test(pf['pfl.pi.heim.2']) && /alle Einkünfte/.test(pf['pfl.pi.heim.2']));
}
// 11. Barbetrag im Heim (§ 27b Abs. 3 SGB XII): 27 % des Regelbedarfs Stufe 1
{
  const p = par(karte({ pflegegrad: '3', netto: 900, brutto: 900, art1: 'rente', gebJahr: 1950 }, 'hzp'), 'hzp.barbetrag');
  ok('[vb-barbetrag] Hilfe zur Pflege: Barbetrag 27 % Regelbedarf Stufe 1', p && eur(p.betrag) === Math.round(RU.barbetragQuote * rs1 * 100) / 100 && RU.barbetragQuote === 0.27, p);
}
// 12. Erwerbsminderungsrente: Hinzuverdienstgrenzen (§ 96a Abs. 1c SGB VI; DRV 22.01.2026: 20.763,75 € / 41.527,50 €)
{
  const p = par(karte({ emStd: 'unter3', em5: true, gebJahr: 1975, heute: 2026.9 }, 'emrente'), 'emrente.hinzu');
  ok('[vb-em-hinzu] 2026: 20.763,75 € (volle) und mindestens 41.527,50 € (teilweise)', p && eur(p.voll) === 20763.75 && eur(p.teil) === 41527.5, p);
  ok('[vb-em-hinzu] Rente läuft schon: Hinweis Hinzuverdienst', hat(karte({ bezug: { emrente: true }, gebJahr: 1975 }, 'emrente'), 'emrente.hinzu'));
}
// 13. Pflegehilfsmittel: Fristen und Zuzahlung (§ 40 Abs. 3, 7 SGB XI)
{
  const p = par(karte({ pflegegrad: '2' }, 'pflegeplus'), 'pflegeplus.frist');
  ok('[vb-pflegehm-frist] Hinweis Frist 3/5 Wochen, Zuzahlung 10 %, höchstens 25 €', p && p.quote === 10 && eur(p.max) === 25, p);
}
// 6., 7., 14.: Texte der Haushalts-, Prüfpaket- und Pflege-Bereiche
{
  const hh = lies('src/lang/haushalt/de.json')['hb.hw.kaputt.d'];
  ok('[vb-darlehen-jc] Darlehen: Aufrechnung 5 % (§ 42a), Erlass möglich (§ 44)', /5 % des Regelbedarfs/.test(hh) && /§ 44 SGB II/.test(hh) && /möglich/.test(hh), hh);
  const mi = lies('src/lang/zusatz/de.json')['bp.ua.jc.minderung.pruef'];
  ok('[vb-minderung-pruef] Prüfpunkte Minderung: 30 %, 3 Monate, Miete, Härte, 6 Monate, Aufhebung', mi && ['30 %', '3 Monate', 'Miete und Heizung', 'außergewöhnlichen Härte', '6 Monaten', 'aufgehoben'].every((x) => mi.includes(x)), mi);
  // Nachtrag 05.12.2026 (gesetze-im-internet.de): § 32 Abs. 1 (erst bei wiederholtem Versäumnis, 1 Monat), § 31b Abs. 3 (Arbeitsverweigerung 1 bis 2 Monate), § 7b Abs. 4 (3 Termine in Folge)
  ok('[vb-minderung-pruef] versäumte Termine: erst bei Wiederholung, dann 1 Monat (§ 32)', /Wegen versäumter Termine wird erst gemindert, wenn das wiederholt vorkommt, und dann für 1 Monat \(§ 32 SGB II\)/.test(mi), mi);
  ok('[vb-minderung-pruef] Arbeitsverweigerung: mindestens 1 Monat, höchstens 2 Monate, nicht „3 Monate“ (§ 31b Abs. 3)', /verweigert, kann den Regelbedarf ganz verlieren \(§ 31a Abs\. 7 SGB II\)\. Das dauert mindestens 1 Monat und höchstens 2 Monate \(§ 31b Abs\. 3 SGB II\)/.test(mi), mi);
  ok('[vb-minderung-pruef] 3 Termine in Folge: Anspruch kann ganz entfallen, ab dem zweiten Monat auch Miete und Heizung (§ 7b Abs. 4)', /3 Termine in Folge ohne wichtigen Grund versäumt, kann den Anspruch ganz verlieren \(§ 7b Abs\. 4 SGB II\)\. Ab dem zweiten Monat gilt das auch für Miete und Heizung\./.test(mi) && /persönlich beim Jobcenter meldet, kann wieder/.test(mi), mi);
  ok('[vb-minderung-pruef] kein uneingeschränktes „Miete und Heizung werden nicht gekürzt“', !/Miete und Heizung werden nicht gekürzt/.test(mi) && /Miete und Heizung werden dabei nicht gekürzt/.test(mi), mi);
  ok('[vb-minderung-pruef] Rückfalltext in vorschau.js gleich dem deutschen Text', fs.readFileSync(path.join(ROOT, 'erweiterungen/vorschau.js'), 'utf8').includes("'" + mi + "'"));
  {
    const ei = lies('src/lang/einfach/verbaende.json')['bp.ua.jc.minderung.pruef'];
    ok('[vb-minderung-pruef] Einfache Sprache nennt dieselben Punkte', ei && ['mehrmals', '1 Monat (§ 32 SGB II)', '1 bis 2 Monate', '3 Termine nacheinander', '§ 7b Abs. 4 SGB II', 'zweiten Monat'].every((x) => ei.includes(x)), ei);
    ok('[vb-minderung-pruef] Einfache Sprache im Prüfpaket (brief.json) gleich', fs.readFileSync(path.join(ROOT, 'src/lang/einfach/brief/brief.json'), 'utf8').includes(JSON.stringify(mi) + ': ' + JSON.stringify(ei)));
    // Paragrafen als Anker: stehen sie in jeder Sprache, fehlt keiner der neuen Sätze; „frühestens“ nicht als Zusage (ar, fa, fa-AF, ps, so)
    const spr = ['ar', 'en', 'fa', 'fa-AF', 'fr', 'pl', 'ps', 'ro', 'ru', 'so', 'tr', 'uk'];
    const fehlt = spr.filter((l) => { const x = lies('src/lang/zusatz/' + l + '.json')['bp.ua.jc.minderung.pruef'] || ''; return !['(§ 31b SGB II)', '(§ 32 SGB II)', '(§ 31a Abs. 7 SGB II, § 31b Abs. 3 SGB II)', '(§ 7b Abs. 4 SGB II)'].every((p) => x.includes(p)); });
    ok('[vb-minderung-pruef] 12 Sprachen: alle vier Fundstellen genannt', fehlt.length === 0, fehlt);
    // Aufhebungssatz (§ 31a Abs. 1 Satz 2, § 31b Abs. 2 Satz 2 SGB II, Wortlaut gesetze-im-internet.de, Abruf 06.12.2026): „nachträglich ernsthaft und
    // nachhaltig … künftig“, frühestens nach einem Monat; gilt nicht für Meldeversäumnisse (§ 32 Abs. 2 verweist nicht auf diese Vorschriften)
    ok('[vb-minderung-aufhebung] Aufhebung: Pflicht erfüllt oder ernsthaft und auf Dauer zugesagt, nicht vor einem Monat, nicht bei Terminen', /Wer die Pflicht erfüllt, bekommt die Minderung aufgehoben\. Das gilt auch, wenn man später ernsthaft und auf Dauer erklärt, sie künftig zu erfüllen\. Aufgehoben wird aber nicht vor Ablauf eines Monats \(§ 31a Abs\. 1 Satz 2, § 31b Abs\. 2 Satz 2 SGB II\)\. Bei versäumten Terminen gilt das nicht\./.test(mi), mi);
    const ohneAuf = spr.filter((l) => !(lies('src/lang/zusatz/' + l + '.json')['bp.ua.jc.minderung.pruef'] || '').includes('(§ 31a Abs. 1 Satz 2, § 31b Abs. 2 Satz 2 SGB II)'));
    ok('[vb-minderung-aufhebung] 12 Sprachen: Fundstelle des Aufhebungssatzes genannt', ohneAuf.length === 0, ohneAuf);
    ok('[vb-minderung-aufhebung] Einfache Sprache: Zusage reicht nur „ernsthaft und auf Dauer“, nicht bei verpassten Terminen', /wenn man ernsthaft und auf Dauer zusagt/.test(ei) && /Bei verpassten Terminen gilt das nicht\./.test(ei), ei);
    const zusage = { ar: 'في أقرب وقت', fa: 'زودترین زمان', 'fa-AF': 'زودترین وقت', ps: 'تر ټولو ژر', so: 'ugu horrayn' };
    const alt = Object.keys(zusage).filter((l) => lies('src/lang/zusatz/' + l + '.json')['bp.ua.jc.minderung.pruef'].includes(zusage[l]));
    ok('[vb-minderung-pruef] „frühestens nach einem Monat“ liest sich nicht als Zusage (ar, fa, fa-AF, ps, so)', alt.length === 0, alt);
  }
  const vs = fs.readFileSync(path.join(ROOT, 'erweiterungen/vorschau.js'), 'utf8');
  ok('[vb-minderung-pruef] vorschau.js zeigt die Prüfpunkte beim Minderungsbescheid', /pruefHinweis\(p, unterartStand\[p\]\)/.test(vs) && vs.includes("tA('bp.ua.jc.minderung.pruef'"));
  const pf = lies('src/lang/pflege/de.json')['pfl.ui.bed.kein3'];
  ok('[vb-kurzzeitpflege-kk] ohne Pflegegrad: Kurzzeitpflege der Krankenkasse (§ 39c SGB V)', /Krankenkasse/.test(pf) && /ohne Pflegegrad/.test(pf) && /kann/.test(pf), pf);
  ok('[vb-kurzzeitpflege-kk] Pflege-Einschätzung zeigt den Satz', fs.readFileSync(path.join(ROOT, 'erweiterungen/pflege-assistent.js'), 'utf8').includes("T('bed.kein3'"));
}
// 15. Witwen-/Witwerrente in SoLo Pflege & Rente (§§ 97, 115 SGB VI; DRV 13.07.2026)
{
  const de = lies('src/lang/senioren/de.json');
  const dom = new JSDOM('<!doctype html><body><div id="b"></div></body>', { runScripts: 'outside-only' });
  const w = dom.window;
  w.I18N = { de };
  w.eval(fs.readFileSync(path.join(ROOT, 'src/rules.js'), 'utf8') + '\nwindow.Rules = Rules;');
  w.eval(fs.readFileSync(path.join(ROOT, 'src/senioren.js'), 'utf8'));
  const k1 = w.SENIOREN.witwe('2026-12-03'), k2 = w.SENIOREN.witwe('2027-07-01');
  ok('[vb-witwenrente] Karte mit Antrag und 40 %', k1.textContent.includes('nur auf Antrag') && k1.textContent.includes('40 %'), k1.textContent);
  ok('[vb-witwenrente] Freibetrag 1.122,53 € und 238,11 € je Kind bis 30.06.2027', k1.textContent.includes('1.122,53 €') && k1.textContent.includes('238,11 €') && k1.textContent.includes('30.06.2027'), k1.textContent);
  ok('[vb-witwenrente] nach dem 30.06.2027 ohne alten Betrag', !k2.textContent.includes('1.122,53') && k2.textContent.includes('nur auf Antrag'));
  const b = w.document.getElementById('b');
  w.SENIOREN.render('sen-grp-1', b, {});
  ok('[vb-witwenrente] erscheint im Thema „Geld“', !!b.querySelector('[data-sen="sen.witwe"]'));
  b.textContent = ''; w.SENIOREN.render('sen-ang-schutz', b, {});
  ok('[vb-pflege-ruhen] Pflege & Rente: Rentenbeiträge laufen 8 Wochen weiter', b.textContent.includes(de['sen.ang.rente.weiter'].slice(0, 40)));
}

console.log((f ? 'FEHLER' : 'OK') + ' test-verbaende: ' + (n - f) + '/' + n);
process.exit(f ? 1 : 0);
