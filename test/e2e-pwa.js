// Installierbare Web-App (PWA) im echten Browser (Chromium): baut dist/pwa-test/solo, liefert es über einen kleinen
// lokalen Server aus (localhost gilt als sichere Herkunft) und prüft:
//  - Service Worker wird angemeldet und übernimmt die Seite; keine Anfrage an andere Adressen beim Start
//  - offline: Neu laden zeigt die App aus dem Cache
//  - neue Fassung: Hinweis „Neue Version – neu laden“ erscheint, nach Klick läuft die neue Fassung
//  - im Cache liegen nur die App-Dateien
'use strict';
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { chromium } = require('playwright');
const { bauen } = require('../scripts/build-pwa.js');
const { render } = require('../scripts/build.js');

let n = 0, fails = 0;
const ck = (name, c, x) => { n++; console.log((c ? 'ok   ' : 'FAIL ') + name + (c || x === undefined ? '' : ' ' + JSON.stringify(x))); if (!c) fails++; };
const AUS = fs.mkdtempSync(path.join(os.tmpdir(), 'solo-pwa-e2e-'));
const TYP = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.webmanifest': 'application/manifest+json', '.png': 'image/png' };

(async () => {
  const r = render({ variante: 'solo', umfang: 'voll' });
  const e = bauen('solo', AUS, { render: r });
  const server = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (!p.startsWith('/app/')) { res.writeHead(404); res.end(); return; }
    p = p.slice(5) || 'index.html';
    const f = path.join(e.ordner, p);
    if (!f.startsWith(e.ordner) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': TYP[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'max-age=600' }); // wie GitHub Pages
    fs.createReadStream(f).pipe(res);
  });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  const URL0 = 'http://localhost:' + server.address().port + '/app/';
  const browser = await chromium.launch(process.env.CHROME_PFAD ? { executablePath: process.env.CHROME_PFAD } : {});
  const ctx = await browser.newContext({ locale: 'de-DE', viewport: { width: 1280, height: 800 } });
  const fremd = [], fehler = [];
  ctx.on('request', (q) => { if (!q.url().startsWith(URL0)) fremd.push(q.url()); });
  const page = await ctx.newPage();
  page.on('pageerror', (x) => fehler.push(String(x)));
  page.on('console', (m) => { if (m.type() === 'error') fehler.push(m.text()); });
  try {
    await page.goto(URL0);
    await page.waitForFunction(() => navigator.serviceWorker && navigator.serviceWorker.controller, null, { timeout: 30000 });
    ck('Service Worker übernimmt die Seite', true);
    const caches1 = await page.evaluate(async () => { const o = {}; for (const k of await caches.keys()) o[k] = (await (await caches.open(k)).keys()).map((q) => new URL(q.url).pathname); return o; });
    const namen = Object.keys(caches1);
    ck('genau ein Cache, mit eigener Kennung', namen.length === 1 && namen[0] === e.cache, namen);
    ck('im Cache nur die App-Dateien', namen.length === 1 && caches1[namen[0]].slice().sort().join() === e.dateien.filter((f) => f !== 'sw.js').map((f) => '/app/' + f).sort().join(), caches1);
    ck('keine Anfrage an andere Adressen', fremd.length === 0, fremd);
    // offline
    await ctx.setOffline(true);
    await page.reload();
    await page.waitForSelector('#app', { state: 'attached', timeout: 30000 });
    ck('offline: App startet aus dem Cache', await page.evaluate(() => !!document.getElementById('app') && document.title.startsWith('SoLo')));
    ck('offline: keine Skriptfehler (CSP)', fehler.length === 0, fehler);
    await ctx.setOffline(false);
    // neue Fassung (andere Prüfsumme → anderes sw.js)
    const r2 = Object.assign({}, r, { html: r.html + '\n<!-- neue Fassung -->' });
    const e2 = bauen('solo', AUS, { render: r2 });
    ck('neue Fassung hat neuen Cache-Namen', e2.cache !== e.cache);
    await page.evaluate(async () => { const reg = await navigator.serviceWorker.getRegistration(); await reg.update(); });
    await page.waitForSelector('#solo-pwa-neu', { timeout: 30000 });
    const text = await page.textContent('#solo-pwa-neu button');
    ck('Hinweis „Neue Version – neu laden“', text === 'Neue Version – neu laden', text);
    await Promise.all([page.waitForNavigation({ timeout: 30000 }), page.click('#solo-pwa-neu button')]);
    await page.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 30000 });
    const html = await page.content();
    ck('nach Klick läuft die neue Fassung', html.includes('neue Fassung'));
    const namen2 = await page.evaluate(async () => caches.keys());
    ck('alter Cache aufgeräumt', namen2.length === 1 && namen2[0] === e2.cache, namen2);
    ck('kein Hinweis nach dem Neuladen', !(await page.$('#solo-pwa-neu')));
  } catch (x) { ck('Ablauf ohne Ausnahme', false, String(x)); }
  await browser.close();
  server.close();
  fs.rmSync(AUS, { recursive: true, force: true });
  console.log(fails ? 'e2e-pwa: ' + fails + ' von ' + n + ' FEHLGESCHLAGEN' : 'e2e-pwa: alle ' + n + ' bestanden');
  process.exit(fails ? 1 : 0);
})();
