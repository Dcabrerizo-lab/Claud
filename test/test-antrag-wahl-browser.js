// Startkachel „Antrag ausfüllen“ → Auswahl der Anträge (src/antragsweg-app.js wahlSeite, src/design.js), Marke [antrag-wahl]. Echter Browser, SoLo Start.
'use strict';
const fs = require('fs'), path = require('path'), { chromium } = require('playwright'), DATEI = path.join(__dirname, '..', 'dist', 'solo-start.html');
let n = 0, rot = 0; const ck = (t, ok, info) => { n++; if (!ok) { rot++; console.log('FAIL [antrag-wahl] ' + t + (info === undefined ? '' : ' -> ' + JSON.stringify(info).slice(0, 500))); } };
const ZAHL = 18; // Auswahl ohne „Weitere Anlagen“ und Kurzantrag (nur bei Bedarf) und ohne die Vordrucke fürs Gericht (Schalter GERICHT); mit Landespflegegeld, das es nur in Bayern gibt
const FAM = { adults: 1, kids: 1, ek1Art: 'lohn', ek1Brutto: 1900, ek1Netto: 1450, miete: 620, plz: '91054', bundesland: 'BY', mietstufe: '3', gebJahr: '1990', bezug: {} };
(async () => {
  const b = await chromium.launch(process.env.CHROME_PFAD ? { executablePath: process.env.CHROME_PFAD } : {}), err = [];
  const seite = async (breite, check) => {
    const ctx = await b.newContext({ viewport: { width: breite, height: 844 } });
    await ctx.addInitScript((c) => { window.__SOLO_TEST__ = true; try { if (localStorage.getItem('lotse.ack')) return; localStorage.setItem('lotse.ack', '1'); localStorage.setItem('lotse-lang', 'de'); localStorage.setItem('lotse.checkWeg', 'alles'); if (c) localStorage.setItem('lotse.state', JSON.stringify({ s: c, p: {}, e: true })); } catch (e) { /* ohne Speicher */ } }, check);
    const p = await ctx.newPage(); p.on('pageerror', (e) => err.push(e.message)); await p.goto('file://' + DATEI); await p.waitForFunction(() => window.__solo && window.__solo.aktiv && document.getElementById('dwAntrag') && !document.getElementById('dwAntrag').hidden);
    return p;
  };
  // Am PC steht derselbe Weg in der PC-Ansicht (src/pc-ansicht.js), die Kachel ist dort ausgeblendet
  const kachel = (p) => (p.viewportSize().width >= 1024 ? 'pc-dwAntrag' : 'dwAntrag'), auf = async (p) => { await p.click('#' + kachel(p)); await p.waitForSelector('#aw [data-aw-wahl]'); }, breit = (p) => p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
  const oben = (p) => p.$$eval('#aw .aw > .aw-antraege [data-aw-wahl]', (l) => l.map((x) => [x.dataset.awWahl, (x.querySelector('.aw-klein') || {}).textContent || '']));
  for (const breite of [390, 1280]) {
    const p = await seite(breite, FAM); await auf(p); const l = await oben(p), alle = await p.$$eval('#aw [data-aw-wahl]', (x) => x.map((y) => y.dataset.awWahl));
    ck(breite + ': passende zuerst, jeder Antrag genau einmal', l.length > 1 && l.length < ZAHL && l.every((x) => x[1]) && alle.length === ZAHL && new Set(alle).size === ZAHL, [l, alle]);
    ck(breite + ': „Passt wahrscheinlich“ steht vor „Möglich“', !/Möglich.*Passt/.test(l.map((x) => x[1]).join()), l); ck(breite + ': Kindergeld passt zur Familie, Pflegegrad nicht', l.some((x) => x[0] === 'kindergeld') && !l.some((x) => x[0] === 'pflege'), l);
    ck(breite + ': übrige zugeklappt, kein seitliches Scrollen', !(await p.isVisible('#aw [data-aw-wahl="pflege"]')) && await breit(p));
    if (process.env.BILDER) await p.screenshot({ path: path.join(process.env.BILDER, 'wahl-' + breite + '.png'), fullPage: true });
    await p.click('#aw [data-aw-wahl="kindergeld"]'); await p.waitForFunction(() => !document.querySelector('#aw [data-aw-wahl]')); ck(breite + ': Antrag offen', /Wer lebt bei dir/.test(await p.textContent('#aw h2')), await p.textContent('#aw h2'));
    await p.click('#awClose'); await p.waitForSelector('#aw [data-aw-wahl]'); ck(breite + ': Zurück führt zur Auswahl, Fokus auf dem Antrag', await p.evaluate(() => document.activeElement.dataset.awWahl === 'kindergeld'));
    await p.click('#awClose'); ck(breite + ': noch einmal Zurück: Startseite, Fokus auf der Kachel', !(await p.isVisible('#aw')) && await p.evaluate((k) => document.activeElement.id === k && document.getElementById('app').getAttribute('data-ansicht') === 'start', kachel(p)));
    await auf(p); await p.click('#aw .aw-zur-mappe'); await p.waitForSelector('#mappe:not([hidden])'); ck(breite + ': Link zur Antragsmappe', !(await p.isVisible('#aw')));
    if (breite === 390) { // anderer Vorgang: Auswahl zu, nichts Passendes vom vorigen
      await p.evaluate(() => window.__solo.ansicht && window.__solo.ansicht('start')); if (!(await p.isVisible('#dwAntrag'))) await p.evaluate(() => document.querySelector('#appnav [data-ansicht="start"]').click()); await auf(p);
      const vor = await p.evaluate(() => window.__solo.aktiv()); await p.evaluate(() => window.__solo.vgAnlegen('Anderer')); await p.waitForFunction((v) => window.__solo.aktiv() !== v, vor); ck('Vorgangswechsel schließt die Auswahl', !(await p.isVisible('#aw')));
      await p.evaluate(() => document.querySelector('#appnav [data-ansicht="start"]').click()); await auf(p); ck('neuer Vorgang: nichts Passendes vom vorigen', (await p.$$eval('#aw .aw-antrag .aw-klein', (l) => l.map((x) => [x.closest('.aw-antrag').dataset.awWahl, x.textContent]))).every((x) => /^(wba|vaem)$/.test(x[0]) && !/Passt|Möglich|Damit du/.test(x[1])) && !(await p.$('#aw .aw-antraege + details')) && !(await p.$('#aw .aw-zur-mappe'))); await p.evaluate(() => window.__solo.lang('ar')); ck('Sprachwechsel: Auswahl bleibt', (await p.$$('#aw [data-aw-wahl]')).length === ZAHL);
    }
  }
  // Landespflegegeld gibt es nur in Bayern: Sagt der Check ein anderes Land, steht es nicht in der Auswahl
  { const p = await seite(390, Object.assign({}, FAM, { plz: '30159', bundesland: 'NI' })); await auf(p); const alle = await p.$$eval('#aw [data-aw-wahl]', (x) => x.map((y) => y.dataset.awWahl)); ck('Niedersachsen: kein Landespflegegeld, sonst alles', alle.length === ZAHL - 1 && !alle.includes('lpg'), alle); await p.close(); }
  // Jobcenter: Weiterbewilligung zuerst, wenn das Geld schon läuft; weitere Anlagen nur, wenn der Haushalt sie braucht, auch aus dem Hauptantrag heraus
  { const p = await seite(390, Object.assign({}, FAM, { bezug: { grundsicherungsgeld: true } })); await auf(p); ck('Grundsicherungsgeld läuft: Weiterbewilligung steht oben, keine Anlagen ohne Bedarf', (await oben(p))[0][0] === 'wba' && !(await p.$('#aw [data-aw-wahl="anlagen"]')), await oben(p));
    await p.evaluate(() => { const F = window.Antragsfragen, o = F.oeffnen; F.oeffnen = function (x, k, s) { F.oeffnen = o; Object.assign(k.akte.personen[0], { vor: 'Mira', nach: 'Beispiel', geb: '04.05.1990', familienstand: 'geschieden', getrenntSeit: '01.02.2024' }); k.akte.gefragtTest = 1; k.speichern(k.akte); return o.call(F, x, k, s); }; }); await p.click('#aw [data-aw-wahl="wba"]'); await p.waitForFunction(() => !document.querySelector('#aw [data-aw-wahl]')); await p.click('#awClose'); await p.waitForSelector('#aw [data-aw-wahl="anlagen"]');
    ck('geschieden: „Weitere Anlagen“ erscheint', (await oben(p)).some((x) => x[0] === 'anlagen')); await p.click('#aw [data-aw-wahl="anlagen"]'); await p.waitForFunction(() => !document.querySelector('#aw [data-aw-wahl]')); ck('Anlagen öffnen', !/undefined|null/.test(await p.innerText('#aw')) && !!(await p.$('#aw .aw-weiter'))); await p.click('#awClose'); await p.waitForSelector('#aw [data-aw-wahl]');
    await p.evaluate(() => { document.querySelectorAll('#aw details').forEach((d) => { d.open = true; }); }); await p.click('#aw [data-aw-wahl="ggeld"]'); await p.waitForFunction(() => !document.querySelector('#aw [data-aw-wahl]')); await p.evaluate(() => window.Antragsweg.gehe('paket')); ck('Ende des Hauptantrags: Knopf zu den Anlagen', await p.isVisible('#aw .aw-anlagen')); await p.click('#aw .aw-anlagen'); await p.waitForFunction(() => !document.querySelector('#aw .aw-anlagen')); await p.click('#awClose'); await p.waitForSelector('#aw .aw-anlagen'); ck('Zurück führt zum Hauptantrag', await p.isVisible('#aw .aw-anlagen')); }
  const q = await seite(390, null); await auf(q); ck('ohne Check: alle sichtbar, Weg zum Check, kein Mappen-Link', (await oben(q)).length === ZAHL && await q.isVisible('#aw .aw-zum-check') && !(await q.$('#aw .aw-zur-mappe')));
  if (process.env.BILDER) await q.screenshot({ path: path.join(process.env.BILDER, 'wahl-leer.png'), fullPage: true });
  await q.click('#aw .aw-zum-check'); ck('„Erst den Check machen“ öffnet den Check', !(await q.isVisible('#aw')) && await q.evaluate(() => document.getElementById('app').getAttribute('data-ansicht') === 'leistungen'));
  ck('keine Skriptfehler', !err.length, err); await b.close(); if (!fs.existsSync(DATEI)) rot++;
  console.log(rot ? rot + ' von ' + n + ' Prüfungen FEHLGESCHLAGEN (antrag-wahl)' : 'Auswahl der Anträge: alle ' + n + ' Prüfungen bestanden'); process.exit(rot ? 1 : 0);
})().catch((e) => { console.log('FAIL [antrag-wahl] Abbruch: ' + (e && e.stack)); process.exit(1); });
