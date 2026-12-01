#!/usr/bin/env node
// Leistungs-Check: Fragen bis zum Ergebnis für 5 typische Haushalte zählen (Benchmark 1.12.2026, Punkt 1 und 5).
// Spielt den Weg „Frage für Frage“ in der fertigen Web-Version (JSDOM) durch und zählt Fragen, Zusatzbildschirme und die
// geschätzte Dauer (gleiche Sekunden je Fragetyp wie die Restzeit in src/schritte.js). Funktioniert auch mit älteren Ständen
// (dann mit Wegwahl und Übersicht vor dem Ergebnis), damit sich vorher und nachher vergleichen lassen.
// Aufruf: node tools/fragen-zaehlen.js [dist/sozialleistungslotse.html] [dist/i18n.js] [--json]
// Als Modul: require('./tools/fragen-zaehlen.js').laufen(html, I18N, haushalt, { genau }) → { fragen, extra, sek, state, ids, genauFragen }
'use strict';
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

const DAUER = { wahl: 7, zaehler: 6, mehr: 15, zahl: 12 };
// Antworten je Frage-ID: Schlüssel eines Antworttexts (wahl), Zahl (zaehler/zahl), 'skip', Liste von Schlüsseln (mehr).
// Nicht genannte Fragen: Antwort „nein/keine“ (leerer Wert) bzw. „Weiß ich nicht“/„Nichts davon“.
const PLZ = { plz: '91054', plzOrt: 'sf.a.ortJa' };
const HAUSHALTE = [
  { name: 'Alleinstehend, Grundsicherung', a: Object.assign({ adults: 'sf.a.allein', kids: 0, young: 0, gebJahr: '1980', miete: '450', heizkosten: '60', ek1Art: 'ek.art.ohne', vermoegen: '500' }, PLZ) },
  { name: 'Alleinerziehend, 1 Kind, Lohn', a: Object.assign({ adults: 'sf.a.allein', kids: 1, kidsU6: 1, young: 0, gebJahr: '1992', miete: '650', heizkosten: '80', ek1Art: 'ek.art.lohn', ek1Brutto: '2000', ek1Netto: '1500', vermoegen: '1000', bezug: ['bz.kg'] }, PLZ) },
  { name: 'Paar, 2 Kinder', a: Object.assign({ adults: 'sf.a.paar', kids: 2, kidsU6: 1, kids14: 0, young: 0, gebJahr: '1988', miete: '900', heizkosten: '120', ek1Art: 'ek.art.lohn', ek1Brutto: '3000', ek1Netto: '2200', ek2Art: 'ek.art.lohn', ek2Brutto: '600', ek2Netto: '600', vermoegen: '3000', bezug: ['bz.kg'] }, PLZ) },
  { name: 'Rentnerin', a: Object.assign({ adults: 'sf.a.allein', kids: 0, young: 0, gebJahr: '1955', miete: '550', heizkosten: '70', ek1Art: 'ek.art.rente', ek1Brutto: '1100', ek1Netto: '980', vermoegen: '4000' }, PLZ) },
  { name: 'Azubi', a: Object.assign({ adults: 'sf.a.allein', kids: 0, young: 0, gebJahr: '2006', kurzLage: ['sf.k.ausb'], ausbildung: 'ausb.ich', babMehr: ['cb.babWohnt'], miete: '420', heizkosten: '50', ek1Art: 'ek.art.lohn', ek1Brutto: '1000', ek1Netto: '780', vermoegen: '500' }, PLZ) }
];

function app(html, store) {
  const errors = [];
  const dom = new JSDOM('<!doctype html><html><head><meta charset="utf-8"></head><body>' + html + '</body></html>', {
    runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://example.org/#leistungen',
    beforeParse(w) {
      w.__SOLO_TEST__ = true;
      w.addEventListener('error', (e) => errors.push(String(e.error || e.message)));
      w.HTMLElement.prototype.scrollIntoView = function () {};
      w.scrollTo = function () {};
      Object.defineProperty(w.navigator, 'languages', { value: ['de-DE', 'de'], configurable: true });
      Object.defineProperty(w, 'localStorage', { value: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } }, configurable: true });
    }
  });
  return { w: dom.window, d: dom.window.document, errors };
}
const warte = () => new Promise((r) => setTimeout(r, 2));

// Eine Frage beantworten (DOM wie ein Mensch); gibt die Art der Frage zurück
async function antworte(A, L, id, a) {
  const box = A.d.getElementById('schritte'), q = (s) => box.querySelector(s), qa = (s) => [...box.querySelectorAll(s)];
  const txt = (k) => (typeof k === 'string' && L[k]) || String(k);
  if (q('#sfZahl')) {
    let n = Number(q('#sfZahl').textContent); const z = typeof a === 'number' ? a : n;
    while (n < z) { q('#sfPlus').click(); n++; }
    while (n > z) { q('#sfMinus').click(); n--; }
    q('#sfWeiter').click(); return 'zaehler';
  }
  if (q('#sfIn')) {
    if (a === undefined || a === 'skip') { if (q('#sfSkip')) q('#sfSkip').click(); else throw new Error('Keine Antwort für ' + id); }
    else { q('#sfIn').value = String(a); q('#sfWeiter').click(); }
    return 'zahl';
  }
  if (q('#sfNichts')) {
    const l = Array.isArray(a) ? a : [];
    l.forEach((k) => { const b = qa('[data-k]').find((x) => x.textContent.trim() === txt(k)); if (!b) throw new Error('Haken fehlt: ' + k + ' bei ' + id); b.click(); });
    (l.length ? q('#sfWeiter') : q('#sfNichts')).click(); return 'mehr';
  }
  const bs = qa('[data-i]');
  if (!bs.length) throw new Error('Unbekannte Frage ' + id);
  let b = a !== undefined ? bs.find((x) => x.textContent.trim() === txt(a)) : null;
  if (a !== undefined && !b) throw new Error('Antwort fehlt: ' + a + ' bei ' + id + ': ' + bs.map((x) => x.textContent.trim()).join(' | '));
  if (!b) { // „nein/keine“: Antwort mit leerem Wert, sonst „Nein“, sonst die erste
    const leer = ['sf.a.nein', 'baby.0', 'aufenthalt.0', 'pflege.0', 'bh.person.0', 'bh.em.0', 'arbeit.0', 'ausb.0', 'wohnart.miete', 'hh.0', 'ek.weiteres.0', 'egArt.0', 'egKinder.1', 'bhWeitere.0', 'bh.gdb.0', 'bh.blind.0', 'algMon.0', 'stufe.unbekannt', 'bl.unbekannt'].map((k) => L[k]);
    b = bs.find((x) => leer.indexOf(x.textContent.trim()) >= 0) || bs[0];
  }
  b.click(); return 'wahl';
}

async function laufen(html, I18N, h, opt) {
  opt = opt || {};
  const L = I18N.de, store = { 'lotse.checkWeg': opt.wahl ? undefined : 'schritt' };
  if (!store['lotse.checkWeg']) delete store['lotse.checkWeg'];
  const A = app(html, store), $ = (id) => A.d.getElementById(id), S = A.w.Schritte;
  await warte();
  let extra = 0, fragen = 0, sek = 0;
  const ids = [];
  if ($('sfWahlSchritt')) { extra++; $('sfWahlSchritt').click(); await warte(); } // alter Stand: Wegwahl als eigener Bildschirm
  const schritt = async (grenze) => {
    for (let i = 0; i < grenze; i++) {
      const p = S.pos();
      if (p === 'ergebnis') return;
      if (p === 'uebersicht') { extra++; $('sfErgebnis').click(); await warte(); continue; }
      const art = await antworte(A, L, p, h.a[p]);
      ids.push(p); fragen++; sek += DAUER[art];
      await warte();
    }
    throw new Error('Kein Ergebnis nach ' + grenze + ' Schritten: ' + h.name);
  };
  await schritt(120);
  const erst = { fragen, extra, sek, ids: ids.slice(), state: JSON.parse(JSON.stringify(A.w.__solo.state())) };
  let genauFragen = 0;
  if (opt.genau && $('sfGenau')) {
    $('sfGenau').click(); await warte();
    const vorher = fragen; await schritt(60); genauFragen = fragen - vorher;
  }
  return Object.assign(erst, { genauFragen, genauIds: ids.slice(erst.ids.length), stateGenau: JSON.parse(JSON.stringify(A.w.__solo.state())), errors: A.errors, genauKnopf: !!$('sfGenau') || genauFragen > 0 });
}

module.exports = { HAUSHALTE, DAUER, laufen };

if (require.main === module) {
  const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
  const htmlPfad = args[0] || path.join(__dirname, '..', 'dist', 'sozialleistungslotse.html');
  const i18nPfad = path.resolve(args[1] || path.join(path.dirname(htmlPfad), 'i18n.js'));
  const html = fs.readFileSync(htmlPfad, 'utf8'), I18N = require(i18nPfad);
  (async () => {
    const zeilen = [];
    for (const h of HAUSHALTE) {
      const r = await laufen(html, I18N, h, { genau: true });
      zeilen.push({ haushalt: h.name, fragen: r.fragen, zusatzbildschirme: r.extra, sekunden: r.sek, genauerRechnen: r.genauFragen, ids: r.ids.join(' ') });
    }
    if (process.argv.includes('--json')) { console.log(JSON.stringify(zeilen, null, 1)); return; }
    console.log('| Haushalt | Fragen bis zum Ergebnis | Zusatzbildschirme | geschätzt | „Genauer rechnen“ |');
    console.log('|---|---|---|---|---|');
    zeilen.forEach((z) => console.log('| ' + z.haushalt + ' | ' + z.fragen + ' | ' + z.zusatzbildschirme + ' | ' + Math.floor(z.sekunden / 60) + ':' + String(z.sekunden % 60).padStart(2, '0') + ' min | ' + z.genauerRechnen + ' |'));
    zeilen.forEach((z) => console.log('  ' + z.haushalt + ': ' + z.ids));
  })().catch((e) => { console.log('FEHLER', e && e.stack); process.exit(1); });
}
