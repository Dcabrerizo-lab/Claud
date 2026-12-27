// [spaeter] „Aufhören und später weitermachen“ steht auf jeder Seite mit Fragen und führt nach dem Schließen genau dorthin zurück (David 27.12.2026).
// Echter Browser, Handy und PC: Leistungs-Check (Schritt für Schritt), alle sechs gespeicherten Brief-Prüfungen, Pflegegrad; Gegenproben (keine Fragen, nichts eingegeben, anderer Vorgang).
/* global document, window, localStorage, location */
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
const { chromium } = require('playwright');
let n = 0, fehler = 0;
const ck = (name, ok, x) => { n++; if (!ok) { fehler++; console.log('FAIL [spaeter] ' + name, x === undefined ? '' : JSON.stringify(x)); } };
(async () => {
  let html = ''; const srv = http.createServer((q, r) => { r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); r.end(q.url === '/' ? html : ''); }); await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const url = 'http://127.0.0.1:' + srv.address().port + '/', b = await chromium.launch({ executablePath: process.env.CHROME_PFAD || undefined });
  const SATZ = 'Aufhören und später weitermachen';
  for (const [f, w, h] of [['solo-start', 390, 844], ['solo-start', 1280, 850], ['sozialleistungslotse', 390, 844]]) {
    const wo = f + ' ' + w + ' px: '; html = fs.readFileSync(path.join(__dirname, '..', 'dist', f + '.html'), 'utf8');
    const err = []; let c, p;
    const neu = async () => {
      if (c) await c.close(); c = await b.newContext({ viewport: { width: w, height: h }, locale: 'de-DE' });
      await c.addInitScript(() => { window.__SOLO_TEST__ = true; window.__SOLO_FRISCH__ = true; if (!localStorage.getItem('lotse.ack')) { localStorage.setItem('lotse.ack', '1'); localStorage.setItem('lotse.checkWeg', 'schritt'); } });
    };
    const auf = async () => { p = await c.newPage(); p.on('pageerror', (e) => err.push(e.message)); await p.goto(url); await p.waitForFunction(() => window.__solo && window.__solo.vgListe && document.getElementById('miete')); };
    const wieder = async () => { await p.evaluate(() => window.__solo.fertig()); await p.close(); await auf(); };
    const an = (a) => p.waitForFunction((x) => document.getElementById('app').getAttribute('data-ansicht') === x, a);
    const geh = async (a) => { await p.evaluate((x) => { location.hash = '#' + x; }, a); await an(a); };
    const satz = () => p.isVisible('#spaeterBtn');
    const los = async () => { const k = (await p.isVisible('#startWeiter')) ? '#startWeiter' : '#pc-startWeiter'; await p.click(k); };

    // Seiten ohne Fragen: kein Satz
    await neu(); await auf();
    for (const a of ['start', 'ordner', 'einst', 'briefe']) { await geh(a); ck(wo + a + ': ohne Fragen kein Satz', !(await satz())); }
    // Check: erste Frage, noch nichts beantwortet → zur Startseite, keine falsche Meldung „Gespeichert“
    await geh('leistungen'); await p.waitForSelector('#sfFrage'); await p.waitForTimeout(300); // testguete: ok PC-Spalten zeichnen sich verzögert
    const lage = await p.evaluate(() => { const s = document.getElementById('spaeterBtn').getBoundingClientRect(), f = document.getElementById('sfFrage').getBoundingClientRect(); return [s.bottom + window.scrollY, s.left, f.left]; });
    ck(wo + 'Check: Satz steht da, ohne Scrollen, gleicher linker Rand wie die Frage', await satz() && (await p.innerText('#spaeterBtn')) === SATZ && lage[0] <= h && Math.abs(lage[1] - lage[2]) < 4, lage);
    await p.click('#spaeterBtn'); await an('start'); ck(wo + 'nichts beantwortet: keine Meldung, kein Knopf', !(await p.innerText('#spaeterOk')) && !(await p.isVisible('#startWeiter')));
    // Zwei Antworten, aufhören: gleiche Sitzung und nach dem Schließen zurück zur selben Frage
    await geh('leistungen');
    for (let i = 0; i < 2; i++) { const vor = await p.innerText('#sfFrage'); await p.locator(i ? '#sfPlus' : '#schritte .es-wahl .es-btn').first().click(); if (i) await p.click('#sfWeiter'); await p.waitForFunction((x) => { const e = document.getElementById('sfFrage'); return e && e.innerText !== x; }, vor); }
    const frage = await p.innerText('#sfFrage'); await p.click('#spaeterBtn'); await an('start');
    await p.waitForFunction(() => document.getElementById('spaeterOk').textContent === 'Gespeichert.'); ck(wo + 'Meldung „Gespeichert.“', true);
    await los(); await an('leistungen'); ck(wo + 'gleiche Sitzung: dieselbe Frage', (await p.innerText('#sfFrage')) === frage);
    await wieder(); ck(wo + 'neu geöffnet: Startseite', (await p.getAttribute('#app', 'data-ansicht')) === 'start');
    await los(); await an('leistungen'); await p.waitForSelector('#sfFrage'); ck(wo + 'nach dem Schließen: dieselbe Frage', (await p.innerText('#sfFrage')) === frage, [frage, await p.innerText('#sfFrage')]);
    // Ohne den Satz einfach geschlossen: ebenso
    await wieder(); await los(); await an('leistungen'); ck(wo + 'einfach geschlossen: dieselbe Frage', (await p.innerText('#sfFrage')) === frage);

    // Brief prüfen: jede gespeicherte Prüfung
    for (const [art, sek] of [['jc', 'p-bescheid'], ['sa', 'p-gsa'], ['wg', 'p-wg'], ['fk', 'p-kiz'], ['pk', 'p-pflege'], ['vm', 'p-nk']]) {
      await neu(); await auf(); await geh('briefe'); await p.evaluate((x) => document.getElementById('brief-' + x).click(), art); await p.waitForSelector('#' + sek, { state: 'visible' }); await p.waitForFunction(() => document.getElementById('spaeterBtn').offsetHeight > 0).catch(() => {});
      ck(wo + 'Brief ' + art + ': Satz steht da', await satz());
      const feld = await p.evaluate((x) => { const e = [...document.querySelectorAll('#' + x + ' input')].find((y) => /^(text|number|tel|)$/.test(y.type) && !y.readOnly && !y.disabled && y.id && !y.closest('tbody') && y.inputMode && !/datum|dat$/i.test(y.id)); return e && e.id; }, sek);
      if (!feld) { ck(wo + 'Brief ' + art + ': Eingabefeld gefunden', false); continue; }
      await p.evaluate((x) => { const e = document.getElementById(x); e.value = '123'; ['input', 'change'].forEach((z) => e.dispatchEvent(new Event(z, { bubbles: true }))); }, feld); // Feld steht oft in einem zugeklappten Schritt
      const wert = await p.inputValue('#' + feld);
      await p.click('#spaeterBtn'); await an('start'); await wieder(); await los(); await an('briefe'); await p.waitForSelector('#' + sek, { state: 'visible', timeout: 5000 }).catch(() => {});
      ck(wo + 'Brief ' + art + ': gleiche Prüfung, Eingabe wieder da', await p.isVisible('#' + sek) && (await p.inputValue('#' + feld)) === wert, [feld, wert, await p.inputValue('#' + feld)]);
    }
    // Pflegegrad: gleicher Satz in der eigenen Fußzeile, danach dieselbe Frage
    await neu(); await auf(); await geh('leistungen'); await p.evaluate(() => document.getElementById('paStart').click()); await an('pflege'); await p.waitForSelector('#pa-jahre'); await p.fill('#pa-jahre', '84'); await p.click('#pflegeAssist .es-weiter');
    await p.waitForSelector('#pa-jahre', { state: 'detached' }); const pf = await p.innerText('#pa-q'), pl = p.locator('#pflegeAssist .pa-unten .linkbtn').last(); ck(wo + 'Pflegegrad: gleicher Satz, nur einmal', (await pl.innerText()) === SATZ && !(await satz()));
    await p.locator('#pflegeAssist .es-wahl .es-btn').first().click(); await p.waitForFunction((x) => document.getElementById('pa-q').innerText !== x, pf); const pf2 = await p.innerText('#pa-q');
    await p.locator('#pflegeAssist .pa-unten .linkbtn').last().click(); await wieder(); await los(); await an('pflege'); await p.waitForSelector('#pa-q'); ck(wo + 'Pflegegrad: dieselbe Frage nach dem Schließen', (await p.innerText('#pa-q')) === pf2, [pf2, await p.innerText('#pa-q')]);
    ck(wo + 'keine Skriptfehler', !err.length, err);
    await c.close(); c = null;
  }
  // Der Merker enthält nur den Ort und geht nie mit
  const V = require('../src/vorgaenge.js'), W = require('../src/weitergabe.js');
  ck('Merker gehört zum Vorgang, geht nicht mit und zählt nicht als Angabe', V.DATEN.includes('lotse.ort') && !W.FELDER.includes('lotse.ort') && W.vorgangLeer({ 'lotse.ort': 'leistungen' }) === true);
  // Alle Sprachen: gleicher Satz im Check und im Pflegegrad
  for (const l of ['de', 'ar', 'en', 'fa-AF', 'fa', 'fr', 'pl', 'ps', 'ro', 'ru', 'so', 'tr', 'uk']) { const a = require('../src/lang/' + l + '.json')['spaeter.btn'], q = require('../src/lang/pflege/' + l + '.json')['pfl.ui.spaeter']; ck(l + ': gleicher Satz überall', !!a && a === q, [a, q]); }
  await b.close(); srv.close();
  console.log(fehler ? '[spaeter] ' + fehler + ' von ' + n + ' Prüfungen fehlgeschlagen' : '[spaeter] alle ' + n + ' Prüfungen bestanden'); process.exit(fehler ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
