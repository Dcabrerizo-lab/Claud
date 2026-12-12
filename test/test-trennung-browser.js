// Weiche Trennstellen im Browser (Playwright/Chromium), Marke [trennung-browser]:
//  1. tools/bildvergleich.js erkennt Umbrüche an weichen Trennzeichen (&shy;) und an automatischen Trennstellen (hyphens: auto) als
//     erlaubt, meldet aber Notumbrüche ohne Trennstrich (overflow-wrap, hyphens: auto ohne passende Stelle) – auch bei hyphens: auto.
//  2. In allen drei Fassungen setzt src/trennung.js weiche Trennzeichen in deutsche Überschriften (auch nachträglich gezeichnete), nicht
//     in Eingaben, nicht in Text anderer Sprache; bei 320 px bricht „Grundsicherungsgeld“ im Kartentitel nur mit Trennstrich um.
'use strict';
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const { pruefen } = require('../tools/bildvergleich.js');
let fehler = 0;
const check = (name, ok, info) => { console.log((ok ? 'ok   ' : 'FAIL ') + '[trennung-browser] ' + name + (ok ? '' : ' -> ' + JSON.stringify(info))); if (!ok) fehler++; };

(async () => {
  const browser = await chromium.launch(process.env.CHROME_PFAD ? { executablePath: process.env.CHROME_PFAD } : {});
  // 1. Bildvergleich: erlaubte und verbotene Umbrüche
  const page = await browser.newPage({ viewport: { width: 320, height: 600 } });
  const fall = async (stil, text) => {
    await page.setContent('<html lang="de"><body style="margin:0;font:22px sans-serif"><h3 style="width:170px;margin:0;' + stil + '">' + text + '</h3></body></html>');
    const zeilen = await page.evaluate(() => { const h = document.querySelector('h3'); return Math.round(h.getBoundingClientRect().height / (parseFloat(getComputedStyle(h).fontSize) * 1.1)); });
    const funde = (await page.evaluate(pruefen, { rtl: false, unten: false })).filter((f) => f.art === 'wortumbruch');
    return { funde, zeilen };
  };
  let r = await fall('hyphens:manual;overflow-wrap:anywhere', 'Grund&shy;sicherungs&shy;geld');
  check('&shy;: Umbruch an der Trennstelle erlaubt', r.funde.length === 0 && r.zeilen > 1, r);
  r = await fall('hyphens:none;overflow-wrap:anywhere', 'Grundsicherungsgeld');
  check('Notumbruch ohne Trennstrich (hyphens: none) wird gemeldet', r.funde.length === 1, r);
  r = await fall('hyphens:none;overflow-wrap:anywhere', 'Grund&shy;sicherungs&shy;geld');
  check('&shy; bei hyphens: none (ignoriert) → Notumbruch wird gemeldet', r.funde.length === 1, r);
  r = await fall('hyphens:auto;overflow-wrap:anywhere', '1234567890123456789012345');
  check('hyphens: auto ohne Trennstelle (Notumbruch) wird gemeldet, nicht mehr pauschal erlaubt', r.funde.length === 1, r);
  r = await fall('hyphens:auto;overflow-wrap:anywhere', 'Grund&shy;sicherungs&shy;geld');
  check('&shy; bei hyphens: auto erlaubt', r.funde.length === 0 && r.zeilen > 1, r);
  const autoTrennt = await page.evaluate(() => { const d = document.createElement('div'); d.lang = 'de'; d.style.cssText = 'width:60px;hyphens:auto;font:16px sans-serif'; d.textContent = 'Sicherungsgeld'; document.body.appendChild(d); const h = d.getBoundingClientRect().height; d.style.hyphens = 'manual'; const h2 = d.getBoundingClientRect().height; return h !== h2 || h > 30; });
  if (autoTrennt) {
    r = await fall('hyphens:auto;overflow-wrap:break-word', 'Grundsicherungsgeld');
    check('hyphens: auto mit Wörterbuch (Trennstrich gezeichnet) erlaubt', r.funde.length === 0 && r.zeilen > 1, r);
  } else console.log('-    [trennung-browser] dieser Browser trennt nicht automatisch (kein Wörterbuch): Fall „auto mit Wörterbuch“ übersprungen');
  r = await fall('hyphens:manual;overflow-wrap:anywhere', 'Pflegekasse-Wohngeld');
  check('Umbruch nach Bindestrich erlaubt', r.funde.length === 0 && r.zeilen > 1, r);
  await page.close();

  // 2. Gebaute Apps
  const DIST = path.join(__dirname, '..', 'dist');
  for (const datei of ['sozialleistungslotse.html', 'solo-start.html', 'solo-pflege.html']) {
    const p = path.join(DIST, datei);
    if (!fs.existsSync(p)) { check(datei + ' gebaut', false, 'npm run build:web …'); continue; }
    const ctx = await browser.newContext({ viewport: { width: 320, height: 700 }, locale: 'de-DE' });
    await ctx.addInitScript(() => { window.SOLO_TRENNUNG = true; });
    const pg = await ctx.newPage();
    const konsole = []; pg.on('pageerror', (e) => konsole.push(String(e.message || e)));
    await pg.goto('file://' + p);
    await pg.waitForFunction(() => window.Trennung && document.getElementById('app'));
    const e = await pg.evaluate(async () => {
      const app = document.getElementById('app');
      const box = document.createElement('div'); box.className = 'card';
      box.innerHTML = '<header><h3 id="tt1">Grundsicherungsgeld</h3></header><h3 id="tt2" lang="ar">Grundsicherungsgeld</h3>' +
        '<summary id="tt3">Nach Vollstreckungsbescheid: Einspruch</summary><h3 id="tt4"><input id="tt5" value="Grundsicherungsgeld"><span data-eingabe id="tt6">Grundsicherungsgeld</span></h3><p id="tt7">Grundsicherungsgeld</p>';
      app.appendChild(box);
      await new Promise((r) => setTimeout(r, 30));
      const t = (id) => document.getElementById(id).textContent;
      const h = document.getElementById('tt1');
      h.style.cssText = 'width:120px;font-size:22px;overflow-wrap:anywhere';
      const ergebnis = { h3: t('tt1'), ar: t('tt2'), summary: t('tt3'), eingabe: document.getElementById('tt5').value, dataEingabe: t('tt6'), absatz: t('tt7'), stil: getComputedStyle(h).hyphens, ohne: window.Trennung.ohne(t('tt1')) };
      // nachträglich geänderter Text
      h.textContent = 'Wohnberechtigungsschein'; await new Promise((r) => setTimeout(r, 30));
      ergebnis.neu = h.textContent;
      box.remove();
      return ergebnis;
    });
    check(datei + ': Kartentitel h3 mit weichen Trennstellen', e.h3 === 'Grund­sicherungs­geld', e);
    check(datei + ': summary mit weichen Trennstellen', e.summary.includes('Voll­streckungs­bescheid'), e.summary);
    check(datei + ': nachträglich gezeichneter Titel bekommt Trennstellen', e.neu === 'Wohn­berechtigungs­schein', e.neu);
    check(datei + ': Text anderer Sprache (lang="ar") unverändert', e.ar === 'Grundsicherungsgeld', e.ar);
    check(datei + ': Eingaben unverändert (input, [data-eingabe])', e.eingabe === 'Grundsicherungsgeld' && e.dataEingabe === 'Grundsicherungsgeld', e);
    check(datei + ': Fließtext (p) unverändert', e.absatz === 'Grundsicherungsgeld', e.absatz);
    check(datei + ': Titel mit hyphens manual/auto (nicht none)', e.stil === 'manual' || e.stil === 'auto', e.stil);
    check(datei + ': Trennung.ohne entfernt die Zeichen', e.ohne === 'Grundsicherungsgeld', e.ohne);
    check(datei + ': keine Skriptfehler', !konsole.length, konsole);
    // Automatisierter Browser ohne Schalter (Funktionstests vergleichen Texte): keine Trennstellen
    const pg2 = await ctx.newPage();
    await pg2.addInitScript(() => { window.SOLO_TRENNUNG = false; });
    await pg2.goto('file://' + p); await pg2.waitForFunction(() => window.Trennung && document.getElementById('app'));
    const aus = await pg2.evaluate(async () => { const h = document.createElement('h3'); h.textContent = 'Grundsicherungsgeld'; document.getElementById('app').appendChild(h); await new Promise((r) => setTimeout(r, 30)); const t = h.textContent; h.remove(); return t; });
    check(datei + ': ohne Schalter im automatisierten Browser keine Trennstellen', aus === 'Grundsicherungsgeld', aus);
    await ctx.close();
  }
  await browser.close();
  console.log(fehler ? '\n' + fehler + ' Fehler' : '\nAlle Prüfungen bestanden');
  process.exit(fehler ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
