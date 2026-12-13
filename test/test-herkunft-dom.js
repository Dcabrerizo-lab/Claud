// „Brief prüfen“: Herkunft der eingelesenen Werte und „Bitte prüfen“ (Auftrag Fotoerkennung 07.12.2026, erweiterungen/vorschau.js herkunftZeigen).
// Nach dem Einlesen steht unter jedem Feld die Zeile aus dem Brief, aus der SoLo den Wert gelesen hat. Unsichere oder nicht gelesene Felder
// tragen einen gelben Knopf „Bitte prüfen“ (Zeichen und Text, nicht nur Farbe, 48 px); antippen zeigt die Zeile aus dem Brief, „Wert ändern“
// setzt den Cursor ins Feld. Eigene Eingabe oder „Werte stimmen“ nimmt die Hinweise weg. Einfache Sprache, Sie-Form, nichts vom vorigen Brief.
'use strict';
const { JSDOM } = require('jsdom');
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
// Sammelstand (13.12.2026): „Brief prüfen“ ist nur deutsch (Übersetzungen src/lang/erweiterungen kommen erst mit dem nächsten Update);
// die festen Texte stehen in erweiterungen/vorschau.js, ihre Einfache Sprache in src/lang/einfach/brief/brief.json.
const DE = { 'ppx.559': 'Im Brief gelesen:', 'ppx.560': 'Nicht sicher gelesen. Diese Zeile steht im Brief:', 'ppx.561': 'Nicht sicher gelesen. Bitte im Brief nachsehen und den Wert selbst eintragen.', 'ppx.562': 'Wert ändern', 'ppx.331': 'Bitte prüfen' };
const VS = fs.readFileSync(path.join(ROOT, 'erweiterungen', 'vorschau.js'), 'utf8');
// Seit 13.12.2026 (9b3065eac, Prüfer-Funde „pp.hk-Übersetzungen“) sind die vier Hinweiszeilen Sprachschlüssel pp.hk.* (tA in vorschau.js):
// Deutsch in src/lang/zusatz/de.json, Einfache Sprache in src/lang/einfach/abgleich.json, Sie-Fassung in src/lang/sie/de.json. Die alten
// Einträge in einfach/brief/brief.json sind entfernt (test-brief-einfach: keine Einträge für Texte, die es nicht mehr gibt).
const lj = (...t) => JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'lang', ...t), 'utf8'));
const HK = { 'ppx.559': 'pp.hk.gelesen', 'ppx.560': 'pp.hk.unsicher', 'ppx.561': 'pp.hk.unsicherOhne', 'ppx.562': 'pp.hk.aendern' };
const ZUS_DE = lj('zusatz', 'de.json'), EINF_HK = lj('einfach', 'abgleich.json'), SIE_DE = lj('sie', 'de.json');
const sieOder = (k) => SIE_DE[HK[k]] || DE[k]; // Pflege & Rente: Sie-Ebene, sonst der deutsche Text
let n = 0, f = 0;
const ok = (name, c, info) => { n++; if (!c) { f++; console.log('FEHLER', name, info !== undefined ? JSON.stringify(info).slice(0, 400) : ''); } };
const warte = (ms) => new Promise((r) => setTimeout(r, ms));

function starte(html) {
  const errors = [], mem = { 'lotse.ack': '1' };
  const dom = new JSDOM('<!doctype html><html><head><meta charset="utf-8"></head><body>' + html + '</body></html>', {
    runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://solo.test/#start',
    beforeParse(w) {
      w.__SOLO_TEST__ = true; w.HTMLElement.prototype.scrollIntoView = function () {}; w.scrollTo = function () {};
      Object.defineProperty(w, 'localStorage', { value: { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; } }, configurable: true });
      Object.defineProperty(w.navigator, 'languages', { value: ['de-DE'], configurable: true });
      w.addEventListener('error', (e) => errors.push(String(e.error || e.message)));
    }
  });
  return { w: dom.window, d: dom.window.document, errors };
}
const klick = (w, el) => el && el.dispatchEvent(new w.MouseEvent('click', { bubbles: true }));

// Grundsicherung im Alter, wie ML Kit sie nach Lage liefert (Fototest M05): Einkommen und Zahlbetrag eine Zeile höher, Summe bestätigt sie;
// Regelsatz verlesen und nicht sicher („Regelsatz (Regelbedarfsstufe 1) 5G3,00“)
const BRIEF = ['Stadt Musterstadt', 'Amt für Soziales', 'Stadt Musterstadt - Amt für Soziales Rathausplatz 2 99999 Musterstadt', 'Aktenzeichen 50.3-GS-0778',
  'Datum 01.12.2026', 'Bescheid über Grundsicherung im Alter und bei Erwerbsminderung nach dem Zwölften Buch', 'Sozialgesetzbuch (SGB XII)',
  'Regelsatz (Regelbedarfsstufe 1) 5G3,00', 'Grundmiete 380,00', 'Nebenkosten 75,00', 'Heizkosten 65,00', 'Kosten der Unterkunft und Heizung 520,00',
  'Gesamtbedarf 1.083,00', '742,18', 'Altersrente (Zahlbetrag)', '742,18', 'Einzusetzendes Einkommen', '340,82', 'Zahlbetrag',
  'Der Betrag wird monatlich im Voraus überwiesen.', 'Rechtsbehelfsbelehrung', 'Stadt Musterstadt, Rathausplatz 2'].join('\n');

async function lauf(html, variante) {
  const { w, d, errors } = starte(html), $ = (id) => d.getElementById(id);
  await warte(300);
  klick(w, $('goBriefe')); if ($('checkBox') && !$('checkBox').hidden) klick(w, $('briefZurueck'));
  klick(w, $('brief-sa')); if ($('elSelbst')) klick(w, $('elSelbst'));
  await warte(50);
  const L = w.eval('BriefLesen'), r = L.lies(BRIEF, 'sa', { foto: true });
  ok(variante + ': Brieflesen liefert Herkunft', r.herkunft && r.herkunft['ga-b-eink'] === 'Einzusetzendes Einkommen · 742,18' && r.herkunft['ga-b-kdu'] === 'Kosten der Unterkunft und Heizung 520,00', r.herkunft);
  ok(variante + ': Regelsatz nicht sicher, leer', r.felder['ga-b-regel'] == null && r.unsicher.includes('ga-b-regel'), r);
  w.PruefpaketLesen.fuelle('sa', r, null, { foto: true, unsicher: [] });
  await warte(30);
  // 1. gelesene Felder: Zeile aus dem Brief darunter, mit dem Feld verbunden
  const hk = $('ga-b-kdu-hk');
  ok('[foto-herkunft] ' + variante + ': gelesenes Feld zeigt die Zeile aus dem Brief', !!hk && hk.textContent.includes('Kosten der Unterkunft und Heizung 520,00') && hk.textContent.includes(DE['ppx.559']), hk && hk.textContent);
  ok(variante + ': Zeile aus dem Brief ist deutsch ausgezeichnet', !!hk && hk.querySelector('q').getAttribute('lang') === 'de');
  ok(variante + ': Feld verweist auf die Herkunft (aria-describedby)', ($('ga-b-kdu').getAttribute('aria-describedby') || '').split(' ').includes('ga-b-kdu-hk'));
  ok(variante + ': Datum mit Herkunft', !!$('ga-datum-hk') && $('ga-datum-hk').textContent.includes('Datum 01.12.2026'));
  // 2. nicht gelesenes, unsicheres Feld: gelber Knopf „Bitte prüfen“, Zeile erst nach dem Antippen
  const el = $('ga-b-regel'), kn = $('ga-b-regel-hk'), box = $('ga-b-regel-hkz');
  ok('[foto-pruefen] ' + variante + ': unsicheres leeres Feld markiert (Klasse und Knopf)', el.classList.contains('pp-pruefen') && !!kn && kn.tagName === 'BUTTON' && kn.textContent.includes(DE['ppx.331']), kn && kn.outerHTML);
  ok(variante + ': Knopf mit Zeichen und Text, aufklappbar (aria-expanded, aria-controls)', !!kn && kn.getAttribute('aria-expanded') === 'false' && kn.getAttribute('aria-controls') === 'ga-b-regel-hkz' && !!kn.querySelector('.pp-hk-zeichen') && box.hidden);
  klick(w, kn);
  ok(variante + ': antippen zeigt die Zeile aus dem Brief', !box.hidden && kn.getAttribute('aria-expanded') === 'true' && box.textContent.includes('Regelsatz (Regelbedarfsstufe 1) 5G3,00') && box.textContent.includes(DE['ppx.560']), box.textContent);
  const aend = [...box.querySelectorAll('button')].find((b) => b.textContent === DE['ppx.562']);
  klick(w, aend);
  ok(variante + ': „Wert ändern“ setzt den Cursor ins Feld', d.activeElement === el);
  el.value = '563'; el.dispatchEvent(new w.Event('input', { bubbles: true }));
  ok(variante + ': eigene Eingabe nimmt „Bitte prüfen“ weg', !$('ga-b-regel-hk') && !$('ga-b-regel-hkz') && !el.classList.contains('pp-pruefen'));
  // 3. Feld ohne passende Zeile: Text „selbst eintragen“
  $('ga-b-zahl').value = '';
  const r2 = L.lies('Stadt Musterstadt\nBescheid über Grundsicherung im Alter\nStadt Musterstadt', 'sa', { foto: true }); r2.unsicher.push('ga-b-zahl');
  w.PruefpaketLesen.fuelle('sa', r2, null, { foto: true, unsicher: [] }); await warte(20);
  ok(variante + ': ohne Zeile: Hinweis, selbst im Brief nachzusehen', !!$('ga-b-zahl-hkz') && $('ga-b-zahl-hkz').textContent.includes(/Pflege/.test(variante) ? sieOder('ppx.561') : DE['ppx.561']), $('ga-b-zahl-hkz') && $('ga-b-zahl-hkz').textContent);
  // 4. „Werte stimmen“ nimmt alles weg
  w.PruefpaketLesen.fuelle('sa', r, null, { foto: true, unsicher: [] }); await warte(20);
  klick(w, $('ga-erk-ok')); await warte(20);
  ok(variante + ': nach „Werte stimmen“ keine Herkunft und kein „Bitte prüfen“ mehr', !d.querySelector('#p-gsa .pp-hk, #p-gsa .pp-hk-knopf, #p-gsa .pp-hk-box, #p-gsa .pp-pruefen'));
  // 5. Nichts vom vorigen Brief: neuer Brief derselben Art ohne diese Werte → keine alte Herkunft, kein altes „Bitte prüfen“
  klick(w, $('ga-erk-ok')); await warte(20);
  w.PruefpaketLesen.fuelle('sa', r, null, { foto: true, unsicher: [] }); await warte(20);
  const r3 = L.lies('Stadt Musterstadt\nDatum 02.12.2026\nBescheid über Grundsicherung im Alter\nGrundmiete 400,00', 'sa', { foto: true });
  w.PruefpaketLesen.fuelle('sa', r3, null, { foto: true, unsicher: [] }); await warte(20);
  const alt = [...d.querySelectorAll('#p-gsa .pp-hk, #p-gsa .pp-hk-box')].map((x) => x.textContent).join(' | ');
  ok('[foto-herkunft] ' + variante + ': nach dem nächsten Brief keine Zeilen des vorigen Briefs', !/520,00|742,18|5G3,00/.test(alt), alt);
  // 6. Abgeleiteter Wert (Fehlerart „abgeleiteter Wert ohne Markierung“): Miete ohne Heizung = Grundmiete + Nebenkosten, aus eingefügtem Text
  // (kein Foto) → trotzdem gelb mit „Bitte prüfen“, die Box zeigt die Rechnung
  klick(w, $('ga-erk-ok')); await warte(20);
  const r4 = L.lies(BRIEF.replace('Regelsatz (Regelbedarfsstufe 1) 5G3,00', 'Regelsatz (Regelbedarfsstufe 1) 563,00'), 'sa', {});
  w.PruefpaketLesen.fuelle('sa', r4, null, { foto: false, unsicher: [] }); await warte(20);
  const mi = $('ga-b-miete'), mk = $('ga-b-miete-hk'), mb = $('ga-b-miete-hkz'); // Bescheid-Feld (AUS_BESCHEID), eigenes Feld bleibt leer
  ok('[abgeleitet] ' + variante + ': abgeleitete Miete auch ohne Foto mit „Bitte prüfen“', !!mi && mi.value === '455' && mi.classList.contains('pp-pruefen') && !!mk && mk.tagName === 'BUTTON', mi && [mi.value, mi.className, mk && mk.outerHTML]);
  ok('[abgeleitet] ' + variante + ': Box zeigt die Rechnung', !!mb && /Grundmiete 380,00 \+ Nebenkosten 75,00 = 455,00/.test(mb.textContent), mb && mb.textContent);
  ok('[abgeleitet] ' + variante + ': eigenes Feld Miete bleibt leer, ohne Herkunft', $('ga-miete').value === '' && !$('ga-miete-hk'));
  ok(variante + ': direkt gelesener Wert aus Text bleibt ohne „Bitte prüfen“', !$('ga-b-regel').classList.contains('pp-pruefen') && !!$('ga-b-regel-hk') && $('ga-b-regel-hk').tagName === 'P');
  ok(variante + ': keine Skriptfehler', errors.length === 0, errors);
  return { w, d };
}

(async () => {
  const solo = fs.readFileSync(path.join(ROOT, 'dist', 'solo-start.html'), 'utf8'); // ausgelieferte Fassung (Start)
  for (const v of Object.values(DE)) ok('Text „' + v + '“ steht in vorschau.js', VS.includes("'" + v + "'"));
  for (const k of Object.keys(HK)) {
    ok('Sprachschlüssel ' + HK[k] + ' = „' + DE[k] + '“ und Fallback in vorschau.js', ZUS_DE[HK[k]] === DE[k] && VS.includes("tA('" + HK[k] + "', '" + DE[k] + "')"));
    ok('Einfache Sprache für „' + DE[k] + '“ (' + HK[k] + ' in einfach/abgleich.json)', typeof EINF_HK[HK[k]] === 'string' && EINF_HK[HK[k]].trim() !== '');
  }
  ok('Stile: Knopf mindestens 48 px hoch, gelb und mit Rand', /\.pp-hk-knopf\s*\{[^}]*min-height:\s*48px[^}]*border:\s*2px solid var\(--warn\)/.test(solo));
  await lauf(solo, 'SoLo Start');
  await lauf(fs.readFileSync(path.join(ROOT, 'dist', 'sozialleistungslotse.html'), 'utf8'), 'SoLo voll');
  const { render } = require('../scripts/build.js');
  const { d } = await lauf(render({ variante: 'pflege' }).html, 'Pflege & Rente');
  const t = [...d.querySelectorAll('#p-gsa .pp-hk, #p-gsa .pp-hk-knopf, #p-gsa .pp-hk-box')].map((x) => x.textContent).join(' ');
  ok('Pflege & Rente: neue Texte ohne Du-Anrede', t.length > 0 && !/\b(du|dein\w*|dich|dir)\b/i.test(t), t.slice(0, 300));
  console.log(f ? `\n${f} von ${n} Prüfungen fehlgeschlagen` : `[herkunft-dom] Herkunft und „Bitte prüfen“: alle ${n} Prüfungen bestanden`);
  process.exit(f ? 1 : 0);
})();
