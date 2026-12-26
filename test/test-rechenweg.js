// „So hat SoLo gerechnet“ (src/rechenweg.js): Die Zeilen ergeben auf den Cent genau den Betrag der Karte, über die ganze Fallbibliothek und zufällige Haushalte.
//  [rw-cent]    jeder Block geht auf, das Ergebnis ist das der Karte; jede Karte mit Betrag hat einen Rechenweg, eine ohne Betrag behauptet keinen
//  [rw-kern]    die Zwischensummen sind die Werte, mit denen der Regelkern gerechnet hat (keine zweite Rechnung)
//  [rw-text]    Schätzungen gekennzeichnet, Paragrafen und Quellen bekannt, Texte vollständig; [rw-still] der Kern bleibt unverändert
'use strict';
const fs = require('fs'), path = require('path');
const Rules = require('../src/rules.js'), W = require('../src/rechenweg.js'), zufall = require('./zufall-angaben.js');
let n = 0, fails = 0;
const ck = (name, c, x) => { n++; if (!c) { fails++; console.log('FAIL', name, x === undefined ? '' : JSON.stringify(x).slice(0, 900)); } };
const cent = (x) => Math.round((x + (x < 0 ? -1e-9 : 1e-9)) * 100) / 100, r10 = (x) => Math.round(Math.round(x * 100) / 1000) * 10;
const IDS = ['wohngeld', 'kiz', 'ggeld', 'gsa', 'hlu', 'uvg'];
const karte = (o, id) => o.results.find((r) => r.id === id);
const schaetz = (r) => r.tx.find((t) => /^schaetz\./.test(t[0]));

// Prüft einen Rechenweg; gibt Fehler zurück
function pruefe(o, id, zahl) {
  const r = karte(o, id), w = W.fuer(o, id), s = schaetz(r), fehler = [], f = (x, y) => fehler.push([id, x, y]);
  if (id === 'uvg') { const ja = r.tx.find((t) => t[0] === 'uvg.ja'); if (!!ja !== !!w) f('Karte nennt Sätze, Rechenweg fehlt oder umgekehrt'); } else if (s && !w) f('Betrag ohne Rechenweg', s);
  if (!w) return fehler;
  zahl[id] = (zahl[id] || 0) + 1;
  if (s) { const soll = [s[1].a, s[1].b].filter(Boolean).map((x) => x.eur); if (JSON.stringify(w.seiten.map((x) => x.angezeigt)) !== JSON.stringify(soll)) f('andere Beträge als die Karte', [w.seiten.map((x) => x.angezeigt), soll]); }
  if (!s && id !== 'uvg' && w.seiten.some((x) => x.angezeigt != null)) f('Betrag behauptet, den die Karte nicht zeigt');
  w.seiten.forEach((t) => {
    let block = '', sum = 0, summe = {}; const z = t.zeilen;
    z.forEach((l) => {
      if (l.block !== block) { block = l.block; sum = 0; }
      if (l.betrag !== cent(l.betrag)) f('kein Centbetrag', l);
      if ((l.art === 'plus' || l.art === 'abzug') && !(l.betrag > 0) && l.betrag !== 0) f('Vorzeichen', l);
      if (l.art === 'plus' || l.art === 'rundung') sum = cent(sum + l.betrag); else if (l.art === 'abzug') sum = cent(sum - l.betrag);
      else { if (l.betrag !== sum) f('geht nicht auf', [l, sum]); summe[block] = l.betrag; }
      if (l.key === 'cent' && Math.abs(l.betrag) > 0.05) f('zu großer Rundungsrest', l);
    });
    if (t.angezeigt != null && id !== 'uvg') {
      const e = z[z.length - 1]; if (e.art !== 'ergebnis' || e.betrag !== t.angezeigt) f('Ende ist nicht der Betrag der Karte', e);
      if (t.angezeigt !== (id === 'kiz' ? Math.max(10, r10(t.genau)) : r10(t.genau))) f('gerundet stimmt nicht', [t.genau, t.angezeigt]);
    }
    if (id !== 'uvg' && t.genau < -1e-9) f('Ergebnis unter 0', t.genau);
    if (id === 'uvg' && t.genau !== t.angezeigt) f('Satz weicht von der Karte ab', t);
    if (id === 'uvg' && t.rest != null && o.h.unterhaltFehlt && w.seiten.length === 1 && o.h.uvgPartner === '' && cent(t.rest) !== cent(o.h.uvgEst + o.h.uvgOffen)) f('Rest weicht vom Kern ab', [t.rest, o.h.uvgEst, o.h.uvgOffen]);
    // Zwischensummen gegen die Werte des Kerns
    const quelle = s ? (t.seite === 'bis' ? s[1].b : s[1].a) : null, k = quelle && Rules.rechenwerte(quelle);
    if (k) {
      if (k.art === 'wohngeld' && (summe.miete !== cent(k.M) || summe.einkommen !== cent(k.y))) f('Miete oder Einkommen nicht wie im Kern', [summe, k.M, k.y]);
      if ((k.art === 'ggeld' || k.art === 'gsa') && (summe.bedarf !== cent(k.bedarf) || Math.abs(summe.einkommen - (k.bedarf - k.luecke)) > 0.011 || Math.abs(t.genau - Math.max(0, k.luecke) - (k.sofort || 0)) > 1e-6)) f('Bedarf oder Einkommen nicht wie im Kern', [summe, k.bedarf, k.luecke]);
      if (k.art === 'kiz' && (summe.bedarf !== cent(k.bedarf) || summe.einkEltern !== cent(k.eink.summe) || Math.abs(t.genau - k.est) > 1e-6 || Math.abs(k.eink.summe - k.minderung.gesamt) > 1e-9 || summe.minderung !== cent(k.minderung.minderung))) f('Kinderzuschlag nicht wie im Kern', [summe, k.bedarf, k.est, t.genau]);
    }
  });
  return fehler;
}
{
  const D = path.join(__dirname, 'fallbibliothek'), schlecht = [], zahl = {}, texte = new Set(), paragrafen = {}; let faelle = 0;
  const eine = (name, inp) => { const o = Rules.evaluate(inp); faelle++; IDS.forEach((id) => { const e = pruefe(o, id, zahl); if (e.length) schlecht.push([name, e[0]]); const w = W.fuer(o, id); if (w) w.seiten.forEach((s) => s.zeilen.forEach((l) => { texte.add(l.text); paragrafen[l.paragraf] = l.quelle; })); }); };
  fs.readdirSync(D).filter((f) => /^faelle.*\.json$/.test(f)).forEach((f) => JSON.parse(fs.readFileSync(path.join(D, f), 'utf8')).faelle.forEach((x) => { if (x.eingaben) [x.rechentag || 2026.95, 2027.1].forEach((heute) => eine(x.id, Object.assign({}, x.eingaben, { heute }))); }));
  ck('[rw-cent] [rw-kern] Fallbibliothek: Zeilen ergeben genau den Betrag der Karte', faelle > 900 && !schlecht.length, [faelle, schlecht.length, schlecht.slice(0, 4)]);
  ck('[rw-cent] alle sechs Leistungen kommen vor', IDS.every((id) => zahl[id] > 3), zahl);
  const z = zufall(11), vorher = schlecht.length; for (let i = 0; i < 6000; i++) { const inp = z(); eine('Zufall ' + i, inp); }
  ck('[rw-cent] 6.000 zufällige Haushalte', schlecht.length === vorher, [schlecht.length - vorher, schlecht.slice(vorher, vorher + 4)]);
  ck('[rw-text] kein Schlüssel statt Text, keine Lücke {…}', ![...texte].some((t) => W.TEXTE[t] !== undefined || /[{}]/.test(t) || !/[a-zäöü] ?/.test(t)), [...texte].filter((t) => /[{}]/.test(t)));
  const bekannt = fs.readFileSync(path.join(__dirname, '..', 'src', 'rules.js'), 'utf8') + ['PRUEFLISTE.md', 'gesetze-liste.json'].map((f) => fs.readFileSync(path.join(__dirname, '..', 'docs', f), 'utf8')).join('') + fs.readFileSync(path.join(__dirname, '..', 'src', 'ausfuellhilfe-daten.js'), 'utf8');
  const fremd = Object.keys(W.QUELLEN).filter((k) => W.QUELLEN[k][1] && !bekannt.includes(W.QUELLEN[k][1]));
  ck('[rw-text] nur Quellen, die im Projekt schon belegt sind', !fremd.length, fremd.map((k) => W.QUELLEN[k]));
}
{ // von Hand nachgerechnet
  const o = Rules.evaluate({ adults: 1, kids: 1, kidsU6: 0, kids14: 0, kidsAlter: true, art1: 'lohn', brutto: 2000, netto: 1500, miete: 680, vermoegen: 0, mietstufe: 4, heute: 2026.95, unterhalt: 299, bezug: {} });
  const k = W.fuer(o, 'kiz').seiten[0], z = (key) => k.zeilen.find((l) => l.key === key);
  // Bedarf 563 + 67,56 (12 %) + 77 % von 680 = 1.154,16; Einkommen 1.500 − 378 = 1.122; Kind 299 × 45 % = 134,55; 297 − 134,55 = 162,45
  ck('[rw-cent] Kinderzuschlag von Hand: 162,45 € → 160 €', cent(k.genau) === 162.45 && k.angezeigt === 160 && z('bedarfEltern').betrag === 1154.16 && z('frei').betrag === 378 && z('abKinder').betrag === 134.55, k.zeilen);
  const g = W.fuer(o, 'ggeld');
  ck('[rw-cent] Karte ohne Betrag (Wohngeld und Kinderzuschlag gehen vor): als „kein Betrag“ gekennzeichnet', g.seiten[0].seite === 'offen' && g.seiten[0].angezeigt === null && /kein Betrag/.test(g.seiten[0].zeilen.at(-1).text));
  ck('[rw-text] geschätztes Netto und geschätzte Heizkosten gekennzeichnet', W.fuer(Rules.evaluate({ adults: 1, kids: 0, art1: 'lohn', brutto: 900, netto: '', miete: 500, vermoegen: 0, mietstufe: 4, gebJahr: 1990, heute: 2026.95, bezug: {} }), 'ggeld').seiten[0].zeilen.find((l) => l.key === 'netto').schaetzung && !z('netto').schaetzung && W.fuer(o, 'wohngeld').seiten[0].zeilen.find((l) => l.key === 'heiz').schaetzung);
  ck('[rw-cent] kein Rechenweg ohne Rechnung (Asyl, keine Kinder, unbekannte Leistung)', !W.fuer(Rules.evaluate({ adults: 1, kids: 0, aufenthalt: 'asyl', brutto: 0, miete: 500, bezug: {} }), 'ggeld') && !W.fuer(o, 'gsa') && !W.fuer(o, 'gibtsnicht') && !W.fuer(null, 'kiz'));
  const u = (x) => W.fuer(Rules.evaluate(Object.assign({ adults: 1, kids: 1, kidsAlter: true, unterhaltFehlt: true, brutto: 2000, netto: 1500, miete: 600, heute: 2026.95, bezug: {} }, x)), 'uvg').seiten.map((s) => s.gruppe + s.angezeigt).join();
  ck('[rw-cent] Unterhaltsvorschuss: nur Altersgruppen, die es im Haushalt gibt', u({}) === 'bis11299' && u({ kinder12: true }) === 'bis17394' && u({ kids: 3, kidsU6: 1, kids14: 1 }) === 'bis5227,bis11299,bis17394', [u({}), u({ kinder12: true })]);
  const nein = W.fuer(Rules.evaluate({ adults: 1, kids: 0, art1: 'lohn', brutto: 4000, netto: 2600, miete: 500, vermoegen: 0, mietstufe: 4, gebJahr: 1990, heute: 2026.95, bezug: {} }), 'ggeld');
  ck('[rw-cent] Einkommen zu hoch: endet bei 0 € mit Begründung', nein.seiten[0].seite === 'nein' && nein.seiten[0].genau === 0 && nein.seiten[0].zeilen.some((l) => l.key === 'deckt'));
}
{ // Der Kern gibt nichts Neues im Ergebnis aus
  const o = Rules.evaluate({ adults: 1, kids: 1, art1: 'lohn', brutto: 2000, netto: 1500, miete: 680, vermoegen: 0, mietstufe: 4, heute: 2026.95, bezug: {} }), t = schaetz(karte(o, 'wohngeld'));
  ck('[rw-still] Ergebnis enthält nur Euro-Beträge, keine Rechenwerte', JSON.stringify(Object.getOwnPropertyNames(t[1].a)) === '["eur"]' && !!Rules.rechenwerte(t[1].a) && Rules.rechenwerte({ eur: t[1].a.eur }) === null && Rules.rechenwerte(null) === null && Rules.rechenwerte('x') === null);
  const vor = JSON.stringify(o); W.fuer(o, 'wohngeld'); W.fuer(o, 'kiz'); W.fuer(o, 'ggeld');
  ck('[rw-still] Anzeigen des Rechenwegs ändert das Ergebnis nicht', JSON.stringify(o) === vor);
}
{ // Wohngeld ab 2027: Reform laut src/rules.js beschlossen, noch nicht verkündet; die Links zeigen das Gesetz von heute
  const inp = { adults: 1, kids: 0, art1: 'lohn', brutto: 1500, netto: 1130, miete: 500, mietstufe: 3, vermoegen: 0, gebJahr: 1990, bezug: {} }, H = (heute, id) => { const x = W.fuer(Rules.evaluate(Object.assign({ heute }, inp)), id || 'wohngeld'); return x && x.hinweise; }, r = Rules.RULES.wogg2027, war = [r.verkuendet, r.fundstelle];
  ck('[rw-text] Wohngeld 2027: Hinweis mit dem Stand aus dem Regelkern', !r.verkuendet && H(2027.1).length === 1 && H(2027.1)[0].text.includes(r.stand) && !/[{}]/.test(H(2027.1)[0].text), H(2027.1));
  ck('[rw-text] 2026 und andere Leistungen: kein Hinweis', H(2026.95).length === 0 && (H(2027.1, 'ggeld') || []).length === 0);
  r.verkuendet = true; r.fundstelle = 'BGBl. 2026 I Nr. 999'; const danach = H(2027.1); r.verkuendet = war[0]; if (war[1] === undefined) delete r.fundstelle; else r.fundstelle = war[1]; ck('[rw-text] nach der Verkündung entfällt der Hinweis', danach.length === 0, danach);
}
console.log(fails ? fails + ' von ' + n + ' Prüfungen fehlgeschlagen' : '[rechenweg] bestanden: ' + n + ' Prüfungen');
process.exit(fails ? 1 : 0);
