#!/usr/bin/env node
// Prüfbibliothek Oberfläche – schwerer Teil (Auftrag David 12.12.2026): dieselbe Seitenkarte wie oberflaeche-seiten.js, aber in den teuren
// Einstellungen, je Fassung (Marke [pb-schwer]):
//   - de-320   Deutsch, 320 px (kleinstes übliches Handy)         Überlauf, abgeschnitten, Wortumbruch, Überlappung, verdeckt, kaputt
//   - de-200   Deutsch, 390 px, Systemschrift 200 %              Überlauf, abgeschnitten, Überlappung, verdeckt, kaputt (Wortumbruch nur Hinweis)
//   - ar       Arabisch (RTL), 390 px                             + Schreibrichtung, axe, rohe Schlüssel
//   - einfach  Einfache Sprache, 390 px                           + axe, Anrede (Pflege: Sie)
//   - fa       nur Pflege: Persisch, 390 px                       Sie-Form (tools/sie-schluessel.js DU_FA), rohe Schlüssel
// Bisher: test/e2e-klein.js (320 px/200 % nur Leistungs-Check und einfache Version der Vollversion), tools/bildvergleich.js (Hauptseiten
// voll/pflege, 360/390/412 px), test/test-sie-dom.js (Hauptseiten Pflege, JSDOM). Neu: jede Seite jeder Fassung.
// Laufzeit etwa 20–30 min (alle Fassungen und Einstellungen): läuft in .github/workflows/schwer.yml (sonntags, von Hand), Liste
// test/listen/oberflaeche-schwer.txt. Auswahl: PB_EINSTELLUNGEN=de-320,ar (Komma-Liste), PB_SEITEN, PB_MAX wie oberflaeche-seiten.js.
// Aufruf: node test/pruefbibliothek/oberflaeche-schwer.js [start,voll,pflege]
'use strict';
const P = require('./seiten.js');
const S = require('../../tools/sie-schluessel.js');
const FS = P.fassungenAusArgs(process.argv.slice(2));

const EINSTELLUNGEN = [
  { id: 'de-320', opt: { breite: 320, sprache: 'de' }, arten: ['schluessel', 'kaputt', 'verdeckt'], wortumbruch: true },
  { id: 'de-200', opt: { breite: 390, sprache: 'de', schrift200: true }, arten: ['schluessel', 'kaputt', 'verdeckt'], wortumbruch: false },
  { id: 'ar', opt: { breite: 390, sprache: 'ar' }, arten: ['schluessel', 'kaputt', 'verdeckt'], wortumbruch: true, axe: true },
  { id: 'einfach', opt: { breite: 390, sprache: 'de', einfach: true }, arten: ['schluessel', 'kaputt', 'verdeckt', 'anrede'], wortumbruch: true, axe: true },
  { id: 'fa', nur: ['pflege'], opt: { breite: 390, sprache: 'fa' }, arten: ['schluessel', 'kaputt'], wortumbruch: false, sieFa: true }
].filter((e) => !process.env.PB_EINSTELLUNGEN || process.env.PB_EINSTELLUNGEN.split(',').includes(e.id));

(async () => {
  const t0 = Date.now();
  P.pruefeDist(FS);
  const sm = P.sammler('pb-schwer', 'Prüfbibliothek Oberfläche – schwer (320 px, 200 % Schrift, Arabisch, Einfache Sprache, Persisch Sie)');
  const browser = await P.starte();
  for (const f of FS) {
    const F = P.FASSUNGEN[f];
    for (const E of EINSTELLUNGEN) {
      if (E.nur && !E.nur.includes(f)) continue;
      const t1 = Date.now();
      const s = await P.sitzung(browser, f, E.opt);
      const liste = P.seiten(f).filter((x) => !(E.opt.einfach && x.seite === '+ Einfache Version'));
      let n = 0;
      const axeGesehen = new Set();
      for (const seite of liste) {
        const wo = E.id + ' › ' + seite.seite;
        const r = await P.geheZuUmweg(s, seite).catch((e) => ({ ok: false, grund: 'Werkzeugfehler: ' + String(e.message || e).split('\n')[0] }));
        if (!r.ok) { sm.hinweis(f, wo, 'karte', 'Seite in dieser Einstellung nicht erreichbar (' + r.grund + ')'); continue; }
        n++;
        await s.page.evaluate((src) => { window.__pbPruefe = new Function('return (' + src + ')')(); }, P.pruefeSeite.toString());
        const e = await s.page.evaluate((o) => window.__pbPruefe(o), { tipp: F.tipp, anrede: F.anrede, sprache: E.opt.einfach ? 'de' : E.opt.sprache, fach: [], startseite: true });
        e.funde.filter((b) => E.arten.includes(b.art)).forEach((b) => sm.fund(f, wo, Object.assign({}, b, { text: '[' + E.id + '] ' + b.text })));
        const texte = (F.anrede === 'sie' && (E.opt.einfach || E.sieFa)) ? await s.page.evaluate(() => { const L = window.__fvLage(); let w = document.body; if (L.blatt) { const b = L.blatt[0] === '.' ? document.querySelector(L.blatt) : document.getElementById(L.blatt); if (b) w = b; } return (w.innerText || '').split('\n').map((x) => x.trim()).filter(Boolean); }) : [];
        if (E.opt.einfach && F.anrede === 'sie') texte.filter((x) => S.hatDu(x)).forEach((x) => sm.fund(f, wo, { art: 'anrede', text: '[' + E.id + '] Du-Anrede in der Sie-App: „' + x.slice(0, 90) + '“' }));
        if (E.sieFa) texte.filter((x) => S.DU_FA.test(x) || S.hatDu(x)).forEach((x) => sm.fund(f, wo, { art: 'anrede', text: '[fa] Du-Form in der Sie-App: „' + x.slice(0, 90) + '“' }));
        (await P.bild(s)).forEach((b) => {
          if (b.art === 'hinweis') return;
          // Umweg über Deutsch (Sprache erst auf der Seite umgestellt): Schreibrichtung nicht bewerten, nur Hinweis
          if (r.umweg && b.art === 'richtung') { sm.hinweis(f, wo, 'richtung', '[' + E.id + '] nach Sprachwechsel auf der Seite: ' + b.text); return; }
          if (b.art === 'wortumbruch' && !E.wortumbruch) { sm.hinweis(f, wo, 'wortumbruch', '[' + E.id + '] ' + b.text); return; }
          sm.fund(f, wo, { art: b.art, text: '[' + E.id + '] ' + b.text });
        });
        if (E.axe) (await P.axe(s).catch(() => [])).forEach((b) => { if (!axeGesehen.has(b.text)) { axeGesehen.add(b.text); sm.fund(f, wo, { art: 'axe', text: '[' + E.id + '] ' + b.text }); } });
        if (s.fehler.length) { [...new Set(s.fehler)].forEach((x) => sm.fund(f, wo, { art: 'fehler', text: '[' + E.id + '] ' + x })); s.fehler.length = 0; }
      }
      [...new Set(s.netz)].forEach((u) => sm.fund(f, E.id, { art: 'netz', text: 'Anfrage ins Netz: ' + u }));
      await s.ctx.close();
      sm.lauf(F.name + ' · ' + E.id + ': ' + n + ' von ' + liste.length + ' Seiten in ' + P.zeit(t1));
    }
    if (EINSTELLUNGEN.length === 5) sm.gelaufen(f);
  }
  await browser.close();
  sm.lauf('Gesamtdauer ' + P.zeit(t0));
  process.exit(sm.ende());
})().catch((e) => { console.error(e); process.exit(2); });
