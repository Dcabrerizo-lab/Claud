// Test der Store-App „SoLo Pflege & Rente“ (VARIANTE=pflege, docs/VARIANTE-PFLEGE.md) im Browser, mit nachgeahmten Capacitor-Plugins.
// Baut den App-Inhalt der Variante selbst in einen eigenen Ordner (APP_WWW, app/www bleibt unberührt) und prüft:
//  - Start offline: keine Anfragen nach außen, keine CSP-Verstöße, keine Skriptfehler, Name und Version der Variante (1.0.0)
//  - Impressum: über Einstellungen erreichbar, Anbieter je Plattform (Android/Web David Cabrerizo, iPhone Natascha Cabrerizo y Polo),
//    Anschrift und E-Mail; der Link öffnet im Systembrowser (Plugin Browser)
//  - Datenschutz: Link in Einstellungen und Impressum zeigt auf eine vorhandene Seite (iPhone: eigene Erklärung „…-ios.html“)
//  - Sie-Form: sichtbare Texte von Startseite, „Ich brauche selbst Hilfe“, Einstellungen und Hilfe (Häufige Fragen, „Fehler melden“)
//    ohne Du-Anrede (Erkennung wie tools/sie-schluessel.js). Impressum/Datenschutz-Kurzfassung: streng, sobald es eine eigene Fassung
//    der Variante gibt (Name „SoLo Pflege & Rente“ im Impressum), bis dahin als Hinweis (Fund 5 der Prüfung vom 05.12.2026).
//  - „Häufige Fragen“ und „Fehler melden“ sind sichtbar; der E-Mail-Entwurf nennt Variante und Version.
// Aufruf: node test/app-test-pflege.js (Teil von npm run test:app)
'use strict';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { hatDu } = require('../tools/sie-schluessel.js');
const { VARIANTEN } = require('../scripts/build.js');

const ROOT = path.join(__dirname, '..');
const WWW = fs.mkdtempSync(path.join(os.tmpdir(), 'solo-pflege-app-'));
execFileSync(process.execPath, [path.join(ROOT, 'scripts', 'build-app.js')], { env: Object.assign({}, process.env, { VARIANTE: 'pflege', APP_WWW: WWW }), stdio: 'pipe' });
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.json': 'application/json' };

const out = []; // auch bei einem Absturz ausgeben (zeigt, bis wohin der Test kam)
let zustand = null; // Zustand der Seite für die Meldung bei einem Absturz (Ansicht, Adresse, offene Hinweise)
const MOCK = () => {
  const calls = (window.__calls = []);
  const log = (name) => (o) => { calls.push([name, o]); return Promise.resolve({}); };
  const store = {};
  window.Capacitor = {
    getPlatform: () => window.__platform || 'android',
    isNativePlatform: () => true,
    Plugins: {
      Preferences: {
        get: (o) => Promise.resolve({ value: o.key in store ? store[o.key] : null }),
        set: (o) => { store[o.key] = o.value; return Promise.resolve(); },
        remove: (o) => { delete store[o.key]; return Promise.resolve(); }
      },
      Share: { share: log('Share.share') }, Clipboard: { write: log('Clipboard.write') }, Browser: { open: log('Browser.open') },
      Filesystem: { writeFile: (o) => Promise.resolve({ uri: 'file:///cache/' + o.path }), deleteFile: log('Filesystem.deleteFile') },
      TextToSpeech: { speak: log('TextToSpeech.speak'), stop: log('TextToSpeech.stop'), getSupportedVoices: () => Promise.resolve({ voices: [] }), getSupportedLanguages: () => Promise.resolve({ languages: ['de-DE'] }), isLanguageSupported: () => Promise.resolve({ supported: true }) }
    }
  };
};

(async () => {
  const server = http.createServer((req, res) => {
    const f = path.join(WWW, decodeURIComponent(req.url.split('?')[0]).replace(/^\/$/, '/index.html'));
    if (!f.startsWith(WWW) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' });
    fs.createReadStream(f).pipe(res);
  }).listen(0, '127.0.0.1');
  await new Promise((r) => server.once('listening', r));
  const origin = 'http://127.0.0.1:' + server.address().port;

  const ok = (n, c, x) => out.push((c ? 'ok   ' : 'FAIL ') + n + (c ? '' : ' ' + String(x === undefined ? '' : x).slice(0, 400)));
  const hinweis = (n, x) => out.push('HINW ' + n + ' ' + String(x).slice(0, 300));
  const b = await chromium.launch();

  for (const plattform of ['android', 'ios']) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'de-DE', serviceWorkers: 'block' });
    await ctx.addInitScript(MOCK);
    await ctx.addInitScript((pf) => { window.__platform = pf; }, plattform);
    const p = await ctx.newPage();
    const reqs = [], errs = [], csp = [];
    p.on('request', (r) => reqs.push(r.url()));
    p.on('pageerror', (e) => errs.push(e.message));
    p.on('console', (m) => { if (m.type() === 'error') (/Content Security/i.test(m.text()) ? csp : errs).push(m.text()); });
    const warte = (fn, arg, ms) => p.waitForFunction(fn, arg, { timeout: ms || 8000 }).catch(() => {});
    const P = '[' + plattform + '] ';
    // Sichtbarer Text eines Bereichs (ohne verborgene Teile); Deutsch
    const text = (sel) => p.evaluate((s) => [...document.querySelectorAll(s)].filter((e) => e.offsetParent !== null || e.getClientRects().length).map((e) => e.innerText).join('\n'), sel);
    zustand = () => p.evaluate(() => { const g = (id) => document.getElementById(id); const sicht = (e) => !!e && (e.offsetParent !== null || e.getClientRects().length > 0); return JSON.stringify({ ansicht: g('app').getAttribute('data-ansicht'), hash: location.hash, appKlasse: g('app').className, htmlKlasse: document.documentElement.className, einstVerborgen: g('v-einst').hidden, offen: [...document.querySelectorAll('[role=dialog],dialog,.blatt,.overlay,#firstNotice,#legal,#mappe,#ergBlatt')].filter(sicht).map((e) => e.id || e.className), about: (() => { const b = document.querySelector('#v-einst button.zeile[data-seite="about"]'); if (!b) return null; const r = b.getBoundingClientRect(); const v = b.closest('[hidden]'); return { r: [r.x, r.y, r.width, r.height].map(Math.round), inVerborgen: v ? (v.id || v.className) : '' }; })(), scrollY: window.scrollY, breite: document.documentElement.scrollWidth }); }).catch((e) => 'Zustand nicht lesbar: ' + e.message);
    const ohneDu = (name, t) => { const z = t.split(/\n+/).filter((x) => hatDu(x)); ok(P + 'Sie-Form: ' + name, z.length === 0, z.slice(0, 3).join(' | ')); };

    await p.goto(origin + '/index.html');
    await warte(() => document.documentElement.classList.contains('var-pflege') && !!document.getElementById('goSelbst') && document.getElementById('goSelbst').offsetParent !== null);
    await p.evaluate(() => { const f = document.getElementById('firstOk'); if (f && f.offsetParent !== null) f.click(); });
    ok(P + 'Variante gestartet (Klasse var-pflege, zwei Einstiege)', await p.evaluate(() => document.documentElement.classList.contains('var-pflege') && !!document.getElementById('goAngeh')));
    ok(P + 'Titel „SoLo Pflege & Rente“', /SoLo Pflege & Rente/.test(await p.title()), await p.title());
    ohneDu('Startseite', await text('#v-start'));

    // „Ich brauche selbst Hilfe“
    await p.click('#goSelbst');
    await warte(() => document.getElementById('app').getAttribute('data-ansicht') === 'sen');
    ok(P + '„Ich brauche selbst Hilfe“ öffnet die Seite der Variante', await p.evaluate(() => document.getElementById('app').getAttribute('data-ansicht')) === 'sen');
    ohneDu('Seite „Ich brauche selbst Hilfe“', await text('#v-sen'));

    // Einstellungen: Version, Datenschutz-Link, Impressum-Link
    // Klick und gleich danach der Link #einst in einem Schritt: so steht der vom Klick geplante Abgleich (src/navigation.js) sicher vor
    // dem hashchange. Früher überschrieb er die Adresse mit der alten Ansicht und der Link ging verloren (in der CI nur manchmal, 05.12.2026)
    await p.evaluate(() => { document.body.click(); location.hash = '#einst'; });
    await warte(() => document.getElementById('app').getAttribute('data-ansicht') === 'einst');
    ohneDu('Einstellungen (Liste)', await text('#v-einst'));
    await p.click('#v-einst button.zeile[data-seite="about"]');
    await warte(() => !document.getElementById('es-about').hidden);
    ok(P + 'Einstellungen → „' + (await p.textContent('#es-about .ans-h')) + '“ geöffnet', await p.isVisible('#es-about'));
    ok(P + 'Version der Variante in den Einstellungen (' + VARIANTEN.pflege.version + ')', (await p.textContent('#appVersion')).includes(VARIANTEN.pflege.version), await p.textContent('#appVersion'));
    ohneDu('Einstellungen (Über die App)', await text('#es-about'));
    const ds = await p.getAttribute('#infoDatenschutz', 'href');
    const dsName = (ds.match(/^https:\/\/dcabrerizo-lab\.github\.io\/Claud\/([\w-]+\.html)$/) || [])[1];
    ok(P + 'Datenschutz-Link zeigt auf die Projektseite', !!dsName, ds);
    ok(P + 'Datenschutz-Link: Seite liegt im Repo (docs/' + dsName + ')', !!dsName && fs.existsSync(path.join(ROOT, 'docs', dsName)), dsName);
    ok(P + 'Datenschutz-Link: iPhone mit eigener Erklärung (-ios), sonst ohne', !!dsName && (plattform === 'ios') === /-ios\.html$/.test(dsName), dsName);
    await p.evaluate(() => { window.__calls.length = 0; document.getElementById('infoDatenschutz').click(); });
    ok(P + 'Datenschutz-Link öffnet im Systembrowser', await p.evaluate((u) => window.__calls.some((c) => c[0] === 'Browser.open' && c[1].url === u), ds));

    ok(P + 'Impressum-Link in den Einstellungen sichtbar', await p.isVisible('#legalBtn2'));
    await p.click('#legalBtn2');
    await warte(() => !document.getElementById('legal').hidden);
    ok(P + 'Impressum geöffnet', await p.evaluate(() => !document.getElementById('legal').hidden));
    const legal = await p.textContent('#legal');
    const anbieter = plattform === 'ios' ? 'Natascha Cabrerizo y Polo' : 'David Cabrerizo';
    ok(P + 'Impressum: Anbieter ' + anbieter, (await p.textContent('#anbieterName')).trim() === anbieter, await p.textContent('#anbieterName'));
    ok(P + 'Impressum: Anschrift und E-Mail', /Haagstraße 33/.test(legal) && /90542 Eckental/.test(legal) && /E-Mail:/.test(legal));
    const legalDs = await p.getAttribute('#legalDsLink', 'href');
    ok(P + 'Impressum: Datenschutz-Link wie in den Einstellungen', legalDs === ds, legalDs);
    const legalDu = (await text('#legal')).split(/\n+/).filter((x) => hatDu(x));
    if (/SoLo Pflege & Rente/.test(legal)) ok(P + 'Sie-Form: Impressum und Datenschutz-Kurzfassung', legalDu.length === 0, legalDu.slice(0, 3).join(' | '));
    else hinweis(P + 'Impressum/Datenschutz-Kurzfassung noch SoLo-Fassung (Du-Form, ' + legalDu.length + ' Zeilen); streng, sobald die Variante eine eigene Fassung hat.', legalDu[0] || '');
    await p.click('#legalClose');

    // Hilfe: Häufige Fragen und „Fehler melden“ sichtbar, in Sie-Form
    await p.evaluate(() => { location.hash = '#start'; });
    await warte(() => document.getElementById('app').getAttribute('data-ansicht') === 'start');
    await p.click('#hilfeStart');
    await warte(() => document.querySelectorAll('#hilfeFaq details').length > 0 && document.getElementById('hilfeFaqTeil').offsetParent !== null);
    ok(P + '„Häufige Fragen“ sichtbar', await p.isVisible('#hilfeFaqTeil') && (await p.locator('#hilfeFaq details').count()) >= 8, await p.locator('#hilfeFaq details').count());
    ok(P + '„Fehler melden“ sichtbar', await p.isVisible('#hilfeFehler') && await p.isVisible('#hilfeFehlerMail'));
    await p.evaluate(() => document.querySelectorAll('#hilfeFaq details').forEach((d) => { d.open = true; }));
    ohneDu('Häufige Fragen', await text('#hilfeFaqTeil'));
    ohneDu('Fehler melden', await text('#hilfeFehler'));
    ok(P + 'Häufige Fragen: keine Antragsmappe (gibt es in der Variante nicht)', !/Antragsmappe/.test(await text('#hilfeFaqTeil')));
    if (plattform === 'android') ok(P + 'Häufige Fragen: Android-Frage zur Datennutzung', (await p.locator('#hilfeFaq details[data-f="datennutzung"]').count()) === 1);
    const mail = decodeURIComponent(await p.getAttribute('#hilfeFehlerMail', 'href'));
    ok(P + 'Fehler-E-Mail nennt Variante und Version', /SoLo Pflege: Fehler melden \(1\.0\.0\)/.test(mail) && /\(Pflege\)/.test(mail), mail.slice(0, 200));

    ok(P + 'Keine Anfragen nach außen (offline)', reqs.every((u) => u.startsWith(origin) || u.startsWith('data:') || u.startsWith('blob:')), reqs.filter((u) => !u.startsWith(origin)).join(' | '));
    ok(P + 'Keine CSP-Verstöße', csp.length === 0, csp.join(' | '));
    ok(P + 'Keine Skriptfehler', errs.length === 0, errs.join(' | '));
    await ctx.close();
  }
  await b.close(); server.close();
  fs.rmSync(WWW, { recursive: true, force: true });
  out.forEach((z) => console.log(z));
  const f = out.filter((z) => z.startsWith('FAIL')).length;
  console.log(f ? `\n${f} von ${out.length} FEHLGESCHLAGEN` : `App-Test SoLo Pflege & Rente: ${out.filter((z) => z.startsWith('ok')).length} Prüfungen bestanden`);
  process.exit(f ? 1 : 0);
})().catch(async (e) => {
  out.forEach((z) => console.log(z));
  console.log('FAIL Absturz: ' + e.stack);
  if (zustand) console.log('Zustand der Seite: ' + await zustand());
  process.exit(1);
});
