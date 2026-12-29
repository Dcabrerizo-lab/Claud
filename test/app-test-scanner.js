// Dokument-Scanner vor der Texterkennung (docs/DOKUMENT-SCANNER.md): Anschluss in src/app.js mit nachgeahmten Plugins, ohne Gerät.
// Prüft in der Store-App (app/www, von npm run test:app gebaut) unter „Brief prüfen“ → „Brief fotografieren“:
//  - Scanner liefert 2 Seiten → beide Seiten der Reihe nach gelesen, Texte zusammengefügt, beide Bilder gelöscht, keine Kamera
//  - Scanner NICHT_VERFUEGBAR (kein Play-Dienst, Modul fehlt, Simulator) → bisherige Kamera wie vor dem Scanner
//  - Abbruch im Scanner → keine Fehlermeldung, keine Kamera, Knopf wieder frei
//  - Texterkennung scheitert bei Seite 2 → trotzdem alle Bilder gelöscht, Fehlermeldung
//  - ohne Plugin DokumentScanner (alte App-Hülle) → Kamera
//  - Hinweis „mehrere Seiten“ nur in der App. Läuft auf dem vollen und dem Start-Paket (npm run test:app); Schalter: test/test-scanner-schalter.js
// Aufruf: node test/app-test-scanner.js (Teil von npm run test:app)
'use strict';
require('./pruefung-frei.js').an(); // prüft auch die Bescheid-Prüfung; Ansicht ohne Prüfung: test/test-ohne-bescheid.js
const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');

const WWW = path.join(__dirname, '..', 'app', 'www');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.json': 'application/json' };
let n = 0, f = 0;
const ok = (name, c, info) => { n++; if (!c) { f++; console.log('FAIL', name, info !== undefined ? JSON.stringify(info).slice(0, 300) : ''); } else console.log('ok  ', name); };

const MOCK = () => {
  const calls = (window.__calls = []);
  const log = (name) => (o) => { calls.push([name, o]); return Promise.resolve({}); };
  const store = { 'lotse.checkWeg': 'alles' };
  const TEXT = { 'file:///cache/scan-1.jpg': ['Jobcenter Musterstadt', 'Seite 1'], 'file:///cache/scan-2.jpg': ['Seite 2', 'Rechtsbehelfsbelehrung'], 'file:///cache/foto.jpg': ['Kamera-Foto'] };
  const P = {
    Preferences: {
      get: (o) => Promise.resolve({ value: o.key in store ? store[o.key] : null }),
      set: (o) => { store[o.key] = o.value; return Promise.resolve(); },
      remove: (o) => { delete store[o.key]; return Promise.resolve(); }
    },
    Filesystem: { writeFile: (o) => Promise.resolve({ uri: 'file:///cache/' + o.path }), deleteFile: log('Filesystem.deleteFile') },
    Camera: { getPhoto: (o) => { calls.push(['Camera.getPhoto', o]); return Promise.resolve({ path: 'file:///cache/foto.jpg' }); } },
    TextRecognition: {
      recognize: (o) => {
        calls.push(['TextRecognition.recognize', o]);
        if (window.__recFehlerBei === o.path) return Promise.reject(new Error('Texterkennung fehlgeschlagen'));
        // Plugin ab 13.12.2026: Zeilen mit Eckpunkten („stuecke“); „lines“ hier absichtlich in falscher Reihenfolge (ML-Kit-Blöcke)
        if (window.__mitStuecke) {
          const st = (t, x1, x2, y) => ({ t, p: [x1, y - 12, x2, y - 12, x2, y + 12, x1, y + 12] });
          return Promise.resolve({ lines: ['Regelbedarf', 'Heizkosten', '563,00', '70,00'], stuecke: [st('Bescheid über Grundsicherungsgeld vom Jobcenter Musterstadt, bitte genau lesen', 100, 1000, 60),
            st('Regelbedarf', 100, 260, 120), st('Heizkosten', 100, 250, 160), st('563,00', 880, 960, 121), st('70,00', 890, 960, 159)] });
        }
        return Promise.resolve({ lines: TEXT[o.path] || [] });
      }
    },
    DokumentScanner: {
      scannen: (o) => {
        calls.push(['DokumentScanner.scannen', o]);
        const m = window.__scanModus || 'ok';
        if (m === 'ok') return Promise.resolve({ seiten: ['file:///cache/scan-1.jpg', 'file:///cache/scan-2.jpg'] });
        const e = new Error(m === 'abbruch' ? 'canceled' : 'Scanner nicht verfügbar'); e.code = m === 'abbruch' ? 'ABGEBROCHEN' : 'NICHT_VERFUEGBAR';
        return Promise.reject(e);
      },
      aufraeumen: () => { calls.push(['DokumentScanner.aufraeumen', {}]); return Promise.resolve(); }
    }
  };
  window.Capacitor = { getPlatform: () => 'android', Plugins: P };
};

(async () => {
  if (!fs.existsSync(path.join(WWW, 'index.html'))) { console.log('app/www fehlt: erst node scripts/build-app.js'); process.exit(1); }
  const server = http.createServer((req, res) => {
    const fl = path.join(WWW, decodeURIComponent(req.url.split('?')[0]).replace(/^\/$/, '/index.html'));
    if (!fl.startsWith(WWW) || !fs.existsSync(fl)) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(fl)] || 'application/octet-stream' });
    fs.createReadStream(fl).pipe(res);
  }).listen(0, '127.0.0.1');
  await new Promise((r) => server.once('listening', r));
  const b = await chromium.launch(process.env.SOLO_CHROMIUM ? { executablePath: process.env.SOLO_CHROMIUM } : {}); // SOLO_CHROMIUM: nur lokal, wenn die Playwright-Version nicht zum Browser passt
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'de-DE', serviceWorkers: 'block' });
  await ctx.addInitScript(MOCK);
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto('http://127.0.0.1:' + server.address().port + '/index.html');
  await p.waitForFunction(() => !!document.getElementById('goBriefe'), null, { timeout: 15000 });
  await p.evaluate(() => { const x = document.getElementById('firstOk'); if (x && x.offsetParent !== null) x.click(); document.getElementById('goBriefe').click(); });
  await p.waitForSelector('#elScan', { state: 'visible', timeout: 5000 });
  // Auf der Brief-Startseite blendet das Design alle kleinen Hinweise aus (.el-start > .small.muted); sichtbar in den Ansichten je Brief
  ok('Hinweis „mehrere Seiten“ in der App eingeschaltet', await p.evaluate(() => !document.getElementById('elSeiten').hidden) && /Mehrere Seiten/.test(await p.textContent('#elSeiten')));
  ok('Knopf heißt „Brief fotografieren“', /Brief fotografieren/.test(await p.textContent('#elScanT')));

  const calls = (name) => p.evaluate((nm) => window.__calls.filter((c) => c[0] === nm).map((c) => c[1]), name);
  const lauf = async (modus, recFehler) => {
    await p.evaluate(([m, r]) => { window.__calls.length = 0; window.__scanModus = m; window.__recFehlerBei = r; document.getElementById('elText').value = ''; document.getElementById('elLesen').click(); document.getElementById('elMsg').textContent = ''; }, [modus, recFehler || null]);
    await p.evaluate(() => document.getElementById('elScan').click()); // nach einem erkannten Brief liegt der Knopf in einer anderen Ansicht
    await p.waitForFunction(() => !document.getElementById('elScan').disabled, null, { timeout: 10000 }).catch(() => {});
    await p.waitForTimeout(200);
  };

  // 1. Zwei Seiten in einem Durchgang
  await lauf('ok');
  const rec1 = (await calls('TextRecognition.recognize')).map((o) => o.path);
  ok('Scanner geöffnet (bis 20 Seiten)', (await calls('DokumentScanner.scannen')).some((o) => o.seiten === 20));
  ok('Beide Seiten in Scan-Reihenfolge gelesen', JSON.stringify(rec1) === JSON.stringify(['file:///cache/scan-1.jpg', 'file:///cache/scan-2.jpg']), rec1);
  ok('Keine Kamera, wenn der Scanner Seiten liefert', (await calls('Camera.getPhoto')).length === 0);
  const weg1 = (await calls('Filesystem.deleteFile')).map((o) => o.path);
  ok('[scanner-aufraeumen] Scan-Ordner nach dem Lesen geleert (aufraeumen)', (await calls('DokumentScanner.aufraeumen')).length === 1);
  ok('Beide Scan-Bilder danach gelöscht', ['file:///cache/scan-1.jpg', 'file:///cache/scan-2.jpg'].every((x) => weg1.includes(x)), weg1);
  ok('Keine Fehlermeldung nach dem Scan', !/nicht gelesen werden/.test(await p.textContent('#elMsg')), await p.textContent('#elMsg'));

  // 2. Scanner nicht verfügbar → Kamera
  await lauf('fehlt');
  ok('NICHT_VERFUEGBAR: bisherige Kamera geöffnet', (await calls('Camera.getPhoto')).some((o) => o.source === 'CAMERA' && o.saveToGallery === false));
  ok('NICHT_VERFUEGBAR: Kamerafoto gelesen und gelöscht', (await calls('TextRecognition.recognize')).some((o) => o.path === 'file:///cache/foto.jpg') && (await calls('Filesystem.deleteFile')).some((o) => o.path === 'file:///cache/foto.jpg'));

  // 3. Abbruch
  await lauf('abbruch');
  ok('Abbruch: keine Kamera, keine Texterkennung', (await calls('Camera.getPhoto')).length === 0 && (await calls('TextRecognition.recognize')).length === 0);
  ok('Abbruch: keine Fehlermeldung, Knopf frei', (await p.textContent('#elMsg')).trim() === '' && !(await p.isDisabled('#elScan')), await p.textContent('#elMsg'));

  // 4. Texterkennung scheitert bei Seite 2
  await lauf('ok', 'file:///cache/scan-2.jpg');
  const weg4 = (await calls('Filesystem.deleteFile')).map((o) => o.path);
  ok('Fehler bei Seite 2: alle Scan-Bilder trotzdem gelöscht', ['file:///cache/scan-1.jpg', 'file:///cache/scan-2.jpg'].every((x) => weg4.includes(x)), weg4);
  ok('[scanner-aufraeumen] Fehler bei Seite 2: Scan-Ordner trotzdem geleert', (await calls('DokumentScanner.aufraeumen')).length === 1);
  ok('Fehler bei Seite 2: Fehlermeldung', /nicht gelesen werden/.test(await p.textContent('#elMsg')), await p.textContent('#elMsg'));

  // 4b. Plugin liefert Eckpunkte: Text wie src/app.js ocrText → BriefLesen.zeilenNachLage (Bezeichnung und Betrag in einer Zeile)
  await p.evaluate(() => { window.__gelesen = []; for (const fn of ['erkenne', 'vorschlag']) { const o = BriefLesen[fn]; BriefLesen[fn] = function (t) { window.__gelesen.push(String(t)); return o.apply(this, arguments); }; } window.__mitStuecke = true; });
  await lauf('ok');
  const gel = await p.evaluate(() => window.__gelesen.join('\n---\n'));
  ok('[foto-lage] Scanner + Eckpunkte: Zeilen nach Lage („Regelbedarf 563,00“, „Heizkosten 70,00“)', /Regelbedarf 563,00/.test(gel) && /Heizkosten 70,00/.test(gel), gel.slice(0, 300));
  await p.evaluate(() => { window.__mitStuecke = false; });

  // 5. Alte App-Hülle ohne Plugin → Kamera
  await p.evaluate(() => { delete window.Capacitor.Plugins.DokumentScanner; });
  await lauf('ok');
  ok('Ohne Plugin DokumentScanner: Kamera wie bisher', (await calls('Camera.getPhoto')).length === 1 && (await calls('DokumentScanner.scannen')).length === 0);
  ok('Keine Skriptfehler', errs.length === 0, errs);
  await b.close(); server.close();

  // 6. Schalter, Paketinhalt und Datenschutz-Absätze: test/test-scanner-schalter.js (ohne Browser, läuft mit npm test)

  console.log(f ? `\n[dokument-scanner] ${f} von ${n} Prüfungen FEHLGESCHLAGEN` : `\n[dokument-scanner] alle ${n} Prüfungen bestanden`);
  process.exit(f ? 1 : 0);
})().catch((e) => { console.log('FAIL Absturz', e.message); process.exit(1); });
