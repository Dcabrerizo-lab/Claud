// Installierbare Web-App (PWA) im echten Browser (Chromium), Fassung SoLo Start (Eine App, 13.12.2026): baut die Web-App, liefert es über einen kleinen
// lokalen Server aus (localhost gilt als sichere Herkunft) und prüft:
//  - Service Worker wird angemeldet und übernimmt die Seite; keine Anfrage an andere Adressen beim Start
//  - offline: Neu laden zeigt die App aus dem Cache; Leistungs-Check, „Werte vom Kontoauszug“ und Ausfüllhilfe laufen ohne Netz
//    (die beiden Module kommen erst bei Bedarf aus dem gepackten Datenblock, erlaubt über ihre Prüfsumme in der CSP)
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
  const r = render({ variante: 'solo', umfang: 'start' });
  const e = bauen('start', AUS, { render: r });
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
    // offline: Leistungs-Check mit Kontoauszug (Modul bei Bedarf) bis zur Übernahme
    await page.evaluate(() => { location.hash = '#leistungen'; });
    await page.waitForSelector('[data-ka-einstieg]', { state: 'attached', timeout: 30000 });
    const kaOffline = await page.evaluate(async () => {
      const b = document.querySelector('[data-ka-einstieg]'); b.click();
      for (let i = 0; i < 50 && !(document.getElementById('ka') && !document.getElementById('ka').hidden); i++) await new Promise((r) => setTimeout(r, 100));
      const ka = document.getElementById('ka'); if (!ka || ka.hidden) return 'Blatt nicht offen';
      document.getElementById('kaTextBtn').click();
      document.getElementById('kaText').value = '03.01.2026 Dauerauftrag Hausverwaltung Miete -650,00';
      document.getElementById('kaSuchen').click();
      const z = document.querySelector('#ka .ka-zeile[data-art="miete"]'); if (!z) return 'keine Miete';
      const c = z.querySelector('input[data-ka-an]'); c.checked = true; c.dispatchEvent(new Event('change', { bubbles: true }));
      document.getElementById('kaOk').click();
      return document.getElementById('miete').value;
    });
    ck('offline: Kontoauszug lädt (bei Bedarf) und übernimmt die Miete in den Check', /^650/.test(String(kaOffline)), kaOffline);
    const afhOffline = await page.evaluate(async () => {
      const ein = document.querySelector('#afStart [data-afh-einstieg]'); if (!ein) return 'kein Einstieg';
      ein.click();
      for (let i = 0; i < 50 && !(document.getElementById('afh') && !document.getElementById('afh').hidden); i++) await new Promise((r) => setTimeout(r, 100));
      return document.querySelectorAll('#afh [data-afh-wahl]').length;
    });
    ck('offline: Ausfüllhilfe lädt (bei Bedarf), Auswahl der 5 Anträge', afhOffline === 5, afhOffline);
    ck('offline: keine Skriptfehler (CSP)', fehler.length === 0, fehler);
    ck('offline: keine Anfrage an andere Adressen', fremd.length === 0, fremd);
    await ctx.setOffline(false);
    // neue Fassung (andere Prüfsumme → anderes sw.js)
    const r2 = Object.assign({}, r, { html: r.html + '\n<!-- neue Fassung -->' });
    const e2 = bauen('start', AUS, { render: r2 });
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
    // [pwa-werte] neue Fassung mit anderen Rechenwerten (z. B. Umstellung zum 1.1.): beim nächsten Start ohne „Später“ übernommen
    const r3 = Object.assign({}, r, { html: r.html + '\n<!-- dritte Fassung -->' });
    const e3 = bauen('start', AUS, { render: r3, werte: 'andere-werte-01' });
    ck('[pwa-werte] dritte Fassung mit anderem Werte-Stand', e3.werte !== e2.werte);
    await page.evaluate(async () => { const reg = await navigator.serviceWorker.getRegistration(); await reg.update(); });
    await page.waitForFunction(async () => { const reg = await navigator.serviceWorker.getRegistration(); return !!reg.waiting; }, null, { timeout: 30000 });
    const hw = await page.waitForSelector('#solo-pwa-neu[data-wichtig]', { timeout: 10000 }).catch(() => null);
    ck('[pwa-werte] offene App: deutlicher Hinweis „Neue Rechenwerte“ ohne „Später“', !!hw && (await hw.$$('button')).length === 1 && /Rechenwerte/.test(await hw.textContent()));
    await page.reload(); // nächster Start
    await page.waitForFunction(() => document.documentElement.innerHTML.includes('dritte Fassung'), null, { timeout: 30000 });
    ck('[pwa-werte] nächster Start: neue Fassung läuft ohne Klick, kein Hinweis', !(await page.$('#solo-pwa-neu')));
  } catch (x) { ck('Ablauf ohne Ausnahme', false, String(x)); }
  await browser.close();
  server.close();
  fs.rmSync(AUS, { recursive: true, force: true });
  console.log(fails ? 'e2e-pwa: ' + fails + ' von ' + n + ' FEHLGESCHLAGEN' : 'e2e-pwa: alle ' + n + ' bestanden');
  process.exit(fails ? 1 : 0);
})();
