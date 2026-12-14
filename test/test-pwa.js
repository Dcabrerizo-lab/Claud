// Installierbare Web-App (PWA, scripts/build-pwa.js, docs/PWA.md):
//  - Manifest gültig (Pflichtfelder, Symbole vorhanden und in der angegebenen Größe); nur SoLo Start (Eine App, 13.12.2026)
//  - index.html: CSP ohne 'unsafe-inline' für Skripte, auch das Anmeldeskript nur über seine Prüfsumme
//  - Service Worker: speichert zur Laufzeit nichts (kein cache.put), greift nur bei eigenen App-Dateien ein
//  - Anmeldung nur im Browser: nicht in Capacitor, nicht aus Dateien, nicht ohne sichere Verbindung
//  - normale Web-Datei und Store-App unverändert: kein Service Worker, kein Manifest
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const vm = require('vm');
const crypto = require('crypto');
const { bauen, ZIELE } = require('../scripts/build-pwa.js');
const { render } = require('../scripts/build.js');

let n = 0, fails = 0;
const ck = (name, c, x) => { n++; if (!c) { fails++; console.log('FAIL', name, x === undefined ? '' : x); } };
const ROOT = path.join(__dirname, '..');
const aus = fs.mkdtempSync(path.join(os.tmpdir(), 'solo-pwa-'));
const pngGroesse = (b) => (b.slice(1, 4).toString() === 'PNG' ? [b.readUInt32BE(16), b.readUInt32BE(20)] : null);

const gebaut = {};
ck('Nur ein Ziel: SoLo Start (keine Pflege-, keine Voll-Fassung)', Object.keys(ZIELE).join() === 'start' && ZIELE.start.umfang === 'start', Object.keys(ZIELE));
for (const name of ['start']) {
  const e = bauen(name, aus);
  gebaut[name] = e;
  const lies = (f) => fs.readFileSync(path.join(e.ordner, f));
  const m = JSON.parse(lies('manifest.webmanifest'));
  ['id', 'name', 'short_name', 'start_url', 'scope', 'display', 'icons', 'background_color', 'theme_color', 'lang'].forEach((k) => ck(name + ': Manifest hat ' + k, m[k] !== undefined && m[k] !== ''));
  ck(name + ': display standalone', m.display === 'standalone');
  ck(name + ': start_url und scope relativ (./), läuft in jedem Pages-Ordner', m.start_url === './' && m.scope === './');
  ck(name + ': short_name höchstens 12 Zeichen (unter dem Symbol)', m.short_name.length <= 12, m.short_name);
  for (const g of ['192x192', '512x512']) ck(name + ': Symbol ' + g + ' (any)', m.icons.some((i) => i.sizes === g && (i.purpose || 'any').includes('any')));
  ck(name + ': maskierbares Symbol', m.icons.some((i) => i.purpose === 'maskable'));
  m.icons.forEach((i) => {
    const f = path.join(e.ordner, i.src);
    ck(name + ': Symbol vorhanden ' + i.src, fs.existsSync(f));
    if (!fs.existsSync(f)) return;
    const gr = pngGroesse(fs.readFileSync(f));
    ck(name + ': Symbol ist PNG in angegebener Größe ' + i.src, gr && gr.join('x') === i.sizes, gr);
  });
  // index.html
  const html = lies('index.html').toString();
  ck(name + ': Manifest verlinkt', html.includes('<link rel="manifest" href="manifest.webmanifest">'));
  ck(name + ': Titel = Name der Fassung', html.includes('<title>' + m.name.replace(/&/g, '&amp;') + '</title>'), m.name);
  const csp = (html.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/) || [])[1] || '';
  const scriptSrc = (csp.match(/script-src ([^;]+)/) || [])[1] || '';
  ck(name + ': CSP ohne unsafe-inline/unsafe-eval für Skripte', scriptSrc && !/unsafe-inline|'unsafe-eval'/.test(scriptSrc), scriptSrc.slice(0, 80));
  ck(name + ': CSP erlaubt Worker nur von self/blob', /worker-src 'self' blob:/.test(csp));
  const reg = fs.readFileSync(path.join(ROOT, 'src', 'pwa', 'registrierung.js'), 'utf8').replace("'/*WERTE*/'", () => JSON.stringify(e.werte));
  const regHash = "'sha256-" + crypto.createHash('sha256').update('\n' + reg, 'utf8').digest('base64') + "'";
  ck(name + ': Anmeldeskript eingebaut und per Prüfsumme erlaubt', html.includes('<script>\n' + reg + '</script>') && scriptSrc.includes(regHash));
  const inline = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((x) => "'sha256-" + crypto.createHash('sha256').update(x[1], 'utf8').digest('base64') + "'");
  ck(name + ': jedes Inline-Skript hat seine Prüfsumme in der CSP', inline.every((h) => scriptSrc.includes(h)));
  // Service Worker
  const sw = lies('sw.js').toString();
  ck(name + ': sw.js ohne cache.put/fetch an fremde Adressen', !/\.put\(|https?:\/\//.test(sw.replace(/^\s*\/\/.*$/gm, '')));
  const liste = JSON.parse((sw.match(/const DATEIEN = (\[[^\]]*\]);/) || [])[1] || 'null');
  ck(name + ': Dateiliste eingesetzt', Array.isArray(liste) && liste.includes('index.html') && liste.includes('manifest.webmanifest'), liste);
  (liste || []).forEach((f) => ck(name + ': Datei der Liste vorhanden ' + f, fs.existsSync(path.join(e.ordner, f))));
  ck(name + ': Cache-Name mit eigener Kennung', sw.includes('"pwa:' + ZIELE[name].id + '@'));
  ck(name + ': kein sw.js in der eigenen Liste (Browser prüft es selbst)', !(liste || []).includes('sw.js'));
}
const mS = JSON.parse(fs.readFileSync(path.join(gebaut.start.ordner, 'manifest.webmanifest'), 'utf8'));
ck('SoLo heißt SoLo', mS.name === 'SoLo' && mS.short_name === 'SoLo', mS.name);
// Inhalt wie die ausgelieferte Fassung SoLo Start: ohne „Geld und Schulden“ und „Ich ziehe aus“, mit Ausfüllhilfe und Kontoauszug
const htmlS = fs.readFileSync(path.join(gebaut.start.ordner, 'index.html'), 'utf8');
ck('Inhalt SoLo Start: UMFANG start eingesetzt', /var UMFANG = "start"/.test(htmlS));
ck('Inhalt SoLo Start: Ausfüllhilfe und Kontoauszug als Datenblock dabei', htmlS.includes('id="solo-daten-ausfuellhilfe"') && htmlS.includes('id="solo-daten-kontoauszug"'));

// Service Worker im Sandkasten: wann greift er ein (respondWith), und schreibt er etwas in den Cache?
(async () => {
  const sw = fs.readFileSync(path.join(gebaut.start.ordner, 'sw.js'), 'utf8');
  const hoerer = {}, schreib = [];
  const cache = { addAll: async (l) => { schreib.push(...l.map((r) => r.url)); }, put: async () => { schreib.push('PUT'); }, match: async (u) => ({ aus: 'cache', u }) };
  const self = { location: { origin: 'https://beispiel.de' }, registration: { scope: 'https://beispiel.de/Claud/app/' }, addEventListener: (t, f) => { hoerer[t] = f; }, clients: { claim: async () => {} }, skipWaiting: () => { self.uebersprungen = true; } };
  const ctx = { self, URL, Request: function (u, o) { this.url = u; this.cache = o && o.cache; }, caches: { open: async () => cache, keys: async () => ['pwa:solo@alt', 'pwa:solo-pflege@1', 'pwa:solo@' + 'x', 'fremd'], delete: async (k) => { ctx.geloescht.push(k); return true; } }, fetch: async () => ({ aus: 'netz' }), geloescht: [], console };
  vm.runInNewContext(sw, ctx);
  const anfrage = (url, mode, method) => { let antwort = null; hoerer.fetch({ request: { url, mode: mode || 'no-cors', method: method || 'GET' }, respondWith: (p) => { antwort = p; } }); return antwort; };
  let w; hoerer.install({ waitUntil: (p) => { w = p; } }); await w;
  ck('Installieren: nur App-Dateien derselben Herkunft, am HTTP-Cache vorbei', schreib.length === 6 && schreib.every((u) => u.startsWith('https://beispiel.de/Claud/app/')), schreib);
  ck('Start der App wird aus dem Cache bedient', !!anfrage('https://beispiel.de/Claud/app/', 'navigate'));
  ck('Start mit index.html und Suchteil aus dem Cache', !!anfrage('https://beispiel.de/Claud/app/index.html?x=1', 'navigate'));
  ck('Andere Seite derselben Herkunft: kein Eingriff', !anfrage('https://beispiel.de/Claud/datenschutz.html', 'navigate'));
  ck('Fremde Herkunft (cdnjs): kein Eingriff', !anfrage('https://cdnjs.cloudflare.com/ajax/libs/tesseract.js/x.js'));
  ck('Unbekannte eigene Datei: kein Eingriff', !anfrage('https://beispiel.de/Claud/app/daten.json'));
  ck('POST: kein Eingriff', !anfrage('https://beispiel.de/Claud/app/', 'navigate', 'POST'));
  ck('Symbol aus dem Cache', !!anfrage('https://beispiel.de/Claud/app/symbole/solo-192.png'));
  const r = await anfrage('https://beispiel.de/Claud/app/', 'navigate');
  ck('Antwort kommt aus dem Cache (offline)', r && r.aus === 'cache' && r.u === 'https://beispiel.de/Claud/app/index.html', r);
  ck('Zur Laufzeit nichts in den Cache geschrieben', !schreib.includes('PUT'));
  hoerer.activate({ waitUntil: (p) => { w = p; } }); await w;
  ck('Aufräumen: nur alte eigene Caches gelöscht', ctx.geloescht.join() === 'pwa:solo@alt,pwa:solo@x', ctx.geloescht);
  hoerer.message({ data: 'etwas' }); ck('Fremde Nachricht: kein Wechsel', !self.uebersprungen);
  hoerer.message({ data: 'neu-laden' }); ck('„neu-laden“: neue Fassung übernimmt', self.uebersprungen === true);

  // Anmeldung nur im Browser
  const reg = fs.readFileSync(path.join(ROOT, 'src', 'pwa', 'registrierung.js'), 'utf8');
  const anmelden = (o) => {
    const aufrufe = [];
    const window = Object.assign({ location: { protocol: 'https:', reload() {} }, isSecureContext: true, addEventListener() {}, setInterval() {},
      navigator: { serviceWorker: { register: (u, opt) => { aufrufe.push([u, opt]); return Promise.resolve({ addEventListener() {}, update: () => Promise.resolve() }); }, addEventListener() {} } } }, o);
    vm.runInNewContext(reg, { window, document: { readyState: 'complete' } });
    return aufrufe;
  };
  const im = anmelden({});
  ck('Browser (https): Service Worker angemeldet, Bereich ./, ohne HTTP-Cache', im.length === 1 && im[0][0] === 'sw.js' && im[0][1].scope === './' && im[0][1].updateViaCache === 'none', im);
  ck('Capacitor (Android/iOS-App): nicht angemeldet', anmelden({ Capacitor: { getPlatform: () => 'android' } }).length === 0);
  ck('capacitor://-Adresse: nicht angemeldet', anmelden({ location: { protocol: 'capacitor:' } }).length === 0);
  ck('Datei (file:): nicht angemeldet', anmelden({ location: { protocol: 'file:' } }).length === 0);
  ck('http ohne sichere Verbindung: nicht angemeldet', anmelden({ location: { protocol: 'http:' }, isSecureContext: false }).length === 0);
  ck('Browser ohne Service Worker: kein Fehler', anmelden({ navigator: {} }).length === 0);

  // Werte-Stand (Prüfer-Fund 13.12.2026, Fehlerart „alte Rechenwerte bleiben durch ‚Später‘“) [pwa-werte]
  {
    const { JSDOM } = require('jsdom');
    const regRoh = fs.readFileSync(path.join(ROOT, 'src', 'pwa', 'registrierung.js'), 'utf8');
    const start = async (werteWartend) => {
      const dj = new JSDOM('<!doctype html><html lang="de"><body></body></html>'), doc = dj.window.document, msgs = [];
      Object.defineProperty(doc, 'readyState', { value: 'complete', configurable: true });
      class MC { constructor() { const p1 = { onmessage: null }; this.port1 = p1; this.port2 = { postMessage: (d) => setTimeout(() => p1.onmessage && p1.onmessage({ data: d }), 0) }; } }
      const wartend = { postMessage: (m, ports) => { msgs.push(m); if (m === 'werte?' && ports) ports[0].postMessage(werteWartend); } };
      const reg = { waiting: wartend, addEventListener() {}, update: () => Promise.resolve() };
      const window = { location: { protocol: 'https:', reload() {} }, isSecureContext: true, addEventListener() {}, setInterval() {}, setTimeout,
        navigator: { serviceWorker: { controller: {}, register: () => Promise.resolve(reg), addEventListener() {} } } };
      vm.runInNewContext(regRoh.replace("'/*WERTE*/'", '"stand-a"'), { window, document: doc, MessageChannel: MC, Promise, setTimeout });
      await new Promise((r) => setTimeout(r, 50));
      return { msgs, box: doc.getElementById('solo-pwa-neu') };
    };
    const gleich = await start('stand-a');
    ck('[pwa-werte] gleiche Rechenwerte: dezenter Hinweis mit „Später“, kein erzwungenes Neuladen', !!gleich.box && gleich.box.querySelectorAll('button').length === 2 && !gleich.msgs.includes('neu-laden'), gleich.msgs);
    const anders = await start('stand-b');
    ck('[pwa-werte] andere Rechenwerte beim Start: neue Fassung sofort übernommen (neu-laden), kein „Später“', anders.msgs.includes('neu-laden') && !anders.box, anders.msgs);
    const still = await start(null);
    ck('[pwa-werte] wartende Fassung antwortet nicht: kein erzwungenes Neuladen, Hinweis bleibt', !still.msgs.includes('neu-laden') && !!still.box);
    ck('[pwa-werte] Hinweis-Text „Neue Rechenwerte“ in 13 Sprachen', (regRoh.match(/\['[^\]]*', '[^\]]*', '[^\]]*'\]/g) || []).length === 13);
    const { werteStand } = require('../scripts/build-pwa.js');
    ck('[pwa-werte] Werte-Stand ist eine Prüfsumme der Rechenregeln (16 Zeichen, stabil)', /^[0-9a-f]{16}$/.test(werteStand()) && werteStand() === werteStand());
    const sw = fs.readFileSync(path.join(gebaut.start.ordner, 'sw.js'), 'utf8'), ix = fs.readFileSync(path.join(gebaut.start.ordner, 'index.html'), 'utf8');
    ck('[pwa-werte] Seite und Service Worker tragen denselben Werte-Stand', sw.includes('const WERTE = "' + gebaut.start.werte + '"') && ix.includes('var WERTE_SEITE = "' + gebaut.start.werte + '"'));
  }

  // Normale Web-Datei und Store-App: kein Service Worker, kein Manifest (Start-Version und Apps unverändert)
  for (const [wo, opts] of [['Web (SoLo)', {}], ['Web (Start-Version)', { umfang: 'start' }], ['App (Capacitor)', { native: true }], ['App SoLo Pflege & Rente', { native: true, variante: 'pflege' }]]) {
    const h = render(opts).html;
    ck(wo + ': kein Service Worker', !/serviceWorker|solo-pwa-neu/.test(h));
    ck(wo + ': kein Manifest', !/rel="manifest"/.test(h));
  }
  fs.rmSync(aus, { recursive: true, force: true });
  console.log(fails ? 'PWA: ' + fails + ' von ' + n + ' Prüfungen FEHLGESCHLAGEN' : 'PWA: alle ' + n + ' Prüfungen bestanden');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.log('FAIL', e); process.exit(1); });
