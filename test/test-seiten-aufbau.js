// Alle Seiten nach derselben Logik [seiten-aufbau] (Vorgabe David 25.12.2026, Regeln und Bausteine: docs/SEITEN-AUFBAU.md). Jede Seite der Seitenkarte von SoLo Start
// am PC (1280 px) und am Handy (390 px), im Browser (Playwright):
//  - [leiste] Die Leiste (Start, Mein Ordner, Suchen …) ist auf jeder Seite da und bedienbar.  - [rand] Gleicher linker Rand für die erste Überschrift.
//  - [hauptknopf] Höchstens ein gefüllter Hauptknopf.  - [zurueck] Ein Weg zurück, außer auf Start und Mein Ordner.  - [grund] Am PC weißer Hintergrund.
// Ausnahmen nur in test/seiten-aufbau-ausnahmen.json, jede mit Grund. Eine Ausnahme, die nicht mehr nötig ist, meldet der Test ebenfalls.
// Aufruf: node test/test-seiten-aufbau.js   Umgebung: SA_NUR=pc|handy, SA_BILDER=<Ordner> (Bild je Seite), SA_AUS=<Datei> (Messwerte)
/* global document, getComputedStyle, innerWidth, innerHeight, scrollY */
'use strict';
const fs = require('fs'), path = require('path'), P = require('./pruefbibliothek/seiten.js');
const AUSN = JSON.parse(fs.readFileSync(path.join(__dirname, 'seiten-aufbau-ausnahmen.json'), 'utf8')), WO = [['pc', { breite: 1280, hoehe: 800, sprache: 'de' }], ['handy', { breite: 390, hoehe: 800, sprache: 'de' }]].filter((x) => !process.env.SA_NUR || process.env.SA_NUR === x[0]);
const RECHTS = 426, HAUS = JSON.stringify({ v: 1, zaehler: 2, personen: [{ id: 'p1', rolle: 'ich', jn: {}, vor: 'Mira', nach: 'Beispiel', geb: '04.05.1990' }, { id: 'p2', rolle: 'kind', jn: {}, vor: 'Leo', nach: 'Beispiel', geb: '14.03.2018' }], autos: [], vermoegen: {}, ausCheck: true, gesehen: { haushalt: '-' } });
// Seiten, die nicht in der Seitenkarte stehen: Speicher, dann Schritte im Browser ([Auswahl zum Tippen] der Reihe nach)
const EIGEN = [['Antrag: Auswahl', {}, ['#dwAntrag']], ['Antrag: Haushalt', {}, ['#dwAntrag', '.aw-mehr > summary, .aw-antraege', '[data-aw-wahl="wohngeld"]']], ['Antrag: Frage', { 'lotse.akte': HAUS }, ['#dwAntrag', '[data-aw-wahl="wohngeld"]']], ['Check: Frage', { 'lotse.checkWeg': 'schritt' }, ['#goLeistungen']], ['Rechtliches', {}, ['#appnav [data-ansicht="einst"]', '#einstListe [data-seite="about"]', '#legalBtn2']]];
// Läuft im Browser
function messen(pc) {
  const root = document.documentElement, da = (e) => { if (!e || e.closest('[hidden],[inert]')) return false; const r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2 && (!e.checkVisibility || e.checkVisibility({ visibilityProperty: true, contentVisibilityAuto: true })) && !(e.closest('details:not([open])') && !e.closest('summary')) && getComputedStyle(e).clipPath === 'none'; };
  const farbe = (v) => { const x = document.createElement('i'); x.style.color = v; document.body.appendChild(x); const c = getComputedStyle(x).color; x.remove(); return c; }, akz = farbe('var(--accent)'), weiss = farbe('var(--surface)');
  const nav = document.getElementById('appnav'), leiste = [...nav.querySelectorAll('button')].filter(da).length >= 3, innen = [...document.querySelectorAll('.app button, .app a, .app .btn')].filter((e) => da(e) && !nav.contains(e));
  const haupt = innen.filter((e) => getComputedStyle(e).backgroundColor === akz && !/^(checkbox|switch|radio|tab)$/.test(e.getAttribute('role') || '') && !e.hasAttribute('aria-pressed') && e.getBoundingClientRect().width > 60);
  const zurueck = innen.filter((e) => e.matches('[data-nav-zurueck], .pa-zur, .aw-zurueck, #sfZurueck, .pc-zurueck') || /^[←→]?\s*(Zurück|Schließen|Alle Fälle)/.test(e.textContent.trim()));
  const offen = ['suFenster', 'hilfeFenster'].map((x) => document.getElementById(x)).filter((e) => e && !e.hidden)[0], raum = offen || document.querySelector('.app'), kopf = [...raum.querySelectorAll('h1, h2')].filter((e) => da(e) && !e.closest('#apKopf, .pc-seite, .pc-links, .aw-themen'))[0], links = [...raum.querySelectorAll('#pcSeiten h3, #pcSchritte h3, .pc-links, .aw-themen > p, .rahmen-links > *')].filter(da)[0], lx = links ? links.getBoundingClientRect().left + parseFloat(getComputedStyle(links).paddingLeft) - (links.matches('.pc-links') ? 0 : 0) : null, grund = [];
  for (let e = document.elementFromPoint(innerWidth / 2, innerHeight - (pc ? 12 : 120)); e; e = e.parentElement) { if (e.closest('button, .btn')) { e = e.closest('button, .btn'); continue; } const c = getComputedStyle(e).backgroundColor; if (c !== 'rgba(0, 0, 0, 0)') { grund.push(c); break; } }
  return { leiste, haupt: haupt.map((e) => (e.textContent.trim() || e.getAttribute('aria-label') || '').slice(0, 30)), zurueck: zurueck.length, zx: zurueck[0] ? Math.round(zurueck[0].getBoundingClientRect().left) : null, zy: zurueck[0] ? Math.round(zurueck[0].getBoundingClientRect().top + scrollY) : null, rand: links ? Math.round(lx) : kopf ? Math.round(kopf.getBoundingClientRect().left) : null, rechts: links && kopf ? Math.round(kopf.getBoundingClientRect().left) : null, ber: root.classList.contains('ber-an'), zurRand: zurueck[0] ? Math.round(zurueck[0].getBoundingClientRect().left) : null, kopf: kopf ? kopf.textContent.trim().slice(0, 40) : '', gr: kopf ? parseFloat(getComputedStyle(kopf).fontSize) : 0, grund: grund[0] || '', weiss, pm: document.getElementById('app').classList.contains('pm'), rs: root.classList.contains('pc-rs') };
}
(async () => {
  P.pruefeDist(['start']); const browser = await P.starte(), zeilen = [], fehler = [], benutzt = new Set();
  const regel = (wo, seite, art, gut, text) => { if (gut) return; const k = [wo + '|' + seite + '|' + art, '*|' + seite + '|' + art].find((x) => AUSN[x]); if (k) benutzt.add(k); else fehler.push('[' + art + '] ' + wo + ' › ' + seite + ': ' + text); };
  for (const [wo, opt] of WO) {
    let s = await P.sitzung(browser, 'start', opt), n = 0; const liste = P.seiten('start');
    for (const seite of liste.concat(EIGEN.map((x) => ({ seite: x[0], speicher: x[1], hash: 'start', tippen: x[2] })))) {
      const r = await P.geheZuUmweg(s, seite).then(async (x) => { for (const k of (x.ok && seite.tippen) || []) { await s.page.waitForSelector(k, { state: 'attached', timeout: 8000 }); await s.page.evaluate((q) => document.querySelector(q).click(), k); await s.page.waitForTimeout(400); } return x; }).catch((e) => ({ ok: false, grund: String(e.message || e).split('\n')[0] })); if (!r.ok) { fehler.push('[karte] ' + wo + ' › ' + seite.seite + ' nicht erreichbar: ' + r.grund); continue; } n++;
      await s.page.waitForTimeout(150); const m = await s.page.evaluate(messen, wo === 'pc'); m.wo = wo; m.seite = seite.seite; zeilen.push(m); if (process.env.SA_BILDER) await s.page.screenshot({ path: path.join(process.env.SA_BILDER, wo + '-' + seite.seite.replace(/[^\wäöüß+-]+/gi, '_') + '.png') });
      regel(wo, m.seite, 'leiste', m.leiste, 'Leiste fehlt'); regel(wo, m.seite, 'hauptknopf', m.haupt.length <= 1, m.haupt.length + ' Hauptknöpfe: ' + m.haupt.join(' / ')); if (!/^(start|ordner|\+ Einfache Version|\+ Berater: Fälle.*)$/.test(m.seite)) regel(wo, m.seite, 'zurueck', m.zurueck > 0, 'kein Weg zurück');
      const soll = wo === 'pc' ? (m.ber ? 232 : 58) : 16; if (wo === 'pc' && m.rechts !== null && !m.ber) regel(wo, m.seite, 'rand', Math.abs(m.rechts - RECHTS) <= 2, 'rechte Spalte bei ' + m.rechts + ' px statt ' + RECHTS); regel(wo, m.seite, 'rand', m.rand === null || Math.abs(m.rand - soll) <= 2, 'linker Rand („' + m.kopf + '“) bei ' + m.rand + ' px statt ' + soll); if (wo === 'pc') regel(wo, m.seite, 'grund', m.grund === m.weiss, 'Hintergrund ' + m.grund);
    }
    console.log(wo + ': ' + n + ' von ' + (liste.length + EIGEN.length) + ' Seiten'); await s.ctx.close();
  }
  await browser.close(); if (process.env.SA_AUS) fs.writeFileSync(process.env.SA_AUS, JSON.stringify(zeilen, null, 1));
  if (!process.env.SA_NUR && !process.env.PB_SEITEN) Object.keys(AUSN).filter((k) => !benutzt.has(k)).forEach((k) => fehler.push('[ausnahme] nicht mehr nötig, bitte löschen: ' + k));
  fehler.forEach((f) => console.log('FAIL [seiten-aufbau] ' + f)); console.log(fehler.length ? fehler.length + ' Abweichungen [seiten-aufbau]' : 'OK [seiten-aufbau]: ' + zeilen.length + ' Seiten'); process.exit(fehler.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
