// [lizenz-neustart] Profi-Lizenz und Beratungsmodus bleiben nach Neuladen und Neustart (echter Browser; JSDOM führt Skripte ohne Pause
// hintereinander aus und zeigte den Fehler nicht). Fund 25.12.2026: Der Start las die Lizenz, bevor der verschlüsselte Speicher bereit war.
// Baut eine Testfassung mit eigenem Test-Schlüssel in einem Temp-Ordner (nie im Repo, nie in dist/), damit die CSP-Prüfsummen stimmen.
// Aufruf: node test/test-lizenz-neustart-browser.js
'use strict';
const fs = require('fs'), os = require('os'), path = require('path');
const { chromium } = require('playwright');
const T = require('./profi-testlizenz.js');
const WURZEL = path.join(__dirname, '..');
let n = 0, fails = 0;
const ck = (name, c, x) => { n++; if (!c) { fails++; console.log('FEHLER [lizenz-neustart] ' + name, x === undefined ? '' : JSON.stringify(x)); } };

(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'liz-neu-'));
  const L = await T.testLizenzen();
  // Kopie des Projekts ohne große Ordner, darin der Test-Schlüssel, dann der normale Bau
  const ohne = /^(\.git|node_modules|dist|app[\\/](node_modules|android|ios|www))([\\/]|$)/;
  fs.cpSync(WURZEL, dir, { recursive: true, filter: (q) => !ohne.test(path.relative(WURZEL, q)) });
  fs.symlinkSync(path.join(WURZEL, 'node_modules'), path.join(dir, 'node_modules'), 'junction');
  const sp = path.join(dir, 'erweiterungen', 'lizenz-schluessel.json');
  fs.writeFileSync(sp, L.html(fs.readFileSync(sp, 'utf8')));
  require('child_process').execFileSync(process.execPath, ['scripts/build.js'], { cwd: dir, env: Object.assign({}, process.env, { UMFANG: 'start', VARIANTE: '' }), stdio: 'pipe' });
  const url = 'file://' + path.join(dir, 'dist', 'solo-start.html');
  const b = await chromium.launch(), c = await b.newContext({ locale: 'de-DE' }), p = await c.newPage(), fehler = [];
  p.on('pageerror', (e) => fehler.push(e.message));
  const stand = () => p.evaluate(() => ({ frei: window.SoloProfi.frei(), grund: window.SoloProfi.status().grund, an: document.getElementById('beratungBtn').getAttribute('aria-checked') }));
  const bereit = async (soll) => {
    await p.waitForFunction(() => window.SoloProfi && window.SoloProfi.geladen(), null, { timeout: 10000 });
    // Beratungsmodus schaltet die App nach dem Prüfen der Lizenz: auf den Soll-Zustand warten, bleibt er aus, meldet die Prüfung danach den Fehler
    if (soll) await p.waitForFunction((x) => document.getElementById('beratungBtn').getAttribute('aria-checked') === x, soll, { timeout: 3000 }).catch(() => {});
  };
  let s;
  await p.goto(url); await bereit();
  s = await stand(); ck('Gegenprobe: ohne Lizenz kein Beratungsmodus', !s.frei && s.an !== 'true', s);
  await p.evaluate((l) => { document.getElementById('plCode').value = l; document.getElementById('plEinlesen').click(); }, L.gueltig);
  await p.waitForFunction(() => window.SoloProfi.frei(), null, { timeout: 5000 }).catch(() => {});
  await p.evaluate(() => document.getElementById('beratungBtn').click());
  await p.waitForFunction(() => document.getElementById('beratungBtn').getAttribute('aria-checked') === 'true' && /^SOLOG1:/.test(localStorage.getItem('lotse.beratung') || '') && /^SOLOG1:/.test(localStorage.getItem('lotse.profi') || ''), null, { timeout: 5000 }).catch(() => {});
  s = await stand(); ck('Lizenz eingelesen, Beratungsmodus an', s.frei && s.an === 'true', s);
  ck('Lizenz liegt verschlüsselt im Speicher', /^SOLOG1:/.test(await p.evaluate(() => localStorage.getItem('lotse.profi') || '')));
  for (let i = 1; i <= 3; i++) { await p.reload(); await bereit('true'); s = await stand(); ck('nach Neuladen ' + i + ': Lizenz gilt, Beratungsmodus an', s.frei && s.an === 'true', s); }
  await p.goto('about:blank'); await p.goto(url); await bereit('true');
  s = await stand(); ck('nach Schließen und Öffnen: Lizenz gilt, Beratungsmodus an', s.frei && s.an === 'true', s);
  ck('keine Skriptfehler', !fehler.length, fehler);
  await b.close(); fs.rmSync(dir, { recursive: true, force: true });
  console.log(fails ? fails + ' von ' + n + ' Prüfungen FEHLGESCHLAGEN' : 'Lizenz nach Neustart: alle ' + n + ' Prüfungen bestanden');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.log('ABSTURZ', e.message); process.exit(1); });
