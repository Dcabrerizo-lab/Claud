// Sprachwechsel auf jeder wichtigen Seite in allen 13 Sprachen, Marke [sprachwechsel-ruhe] (Fund 26.12.2026: Zwei Übersetzer überschrieben sich endlos, die App fror ein). Echter Browser, SoLo Start.
//  - Jede Seite wird auf Türkisch und auf Deutsch geöffnet. Die Seite ist offen, während die Sprache wechselt: Danach hören die Änderungen auf der Seite auf, kein Text wird hin und her geschrieben, die Seite antwortet
//  - Seiten: Start mit Karte, „Meine Anträge“, „Das ändert sich für dich“ mit Klärung und mit Vergleich, Antrag (Jobcenter und Wohngeld), Belege, Antragsmappe
// Aufruf: node test/test-sprachwechsel-ruhe-browser.js (vorher npm run build:web:start); SOLO_HTML=<Datei> prüft eine andere Fassung
'use strict';
const fs = require('fs'), path = require('path'), { chromium } = require('playwright'), DATEI = process.env.SOLO_HTML || path.join(__dirname, '..', 'dist', 'solo-start.html');
let n = 0, rot = 0; const ck = (t, ok, x) => { n++; if (!ok) { rot++; console.log('FAIL [sprachwechsel-ruhe] ' + t + (x === undefined ? '' : ' -> ' + JSON.stringify(x).slice(0, 900))); } };
const CHECK = { adults: 1, kids: 1, kidsU6: 0, kids14: 0, kidsAlter: true, young: 0, ek1Art: 'lohn', art1: 'lohn', brutto: 2000, netto: 1500, ek1Brutto: 2000, ek1Netto: 1500, miete: 480, vermoegen: 1000, unterhalt: 300, gebJahr: 1990, bezug: {}, plz: '80331', bundesland: 'BY', mietstufe: 6 };
const AKTE = { v: 1, zaehler: 1, personen: [{ id: 'p1', rolle: 'ich', vor: 'Mira', nach: 'Muster', geb: '01.03.1990', str: 'Musterweg', nr: '4', plz: '80331', ort: 'München', jn: {} }], autos: [], vermoegen: {}, wohnen: 'miete', pauschal: 'nein', grundmiete: '700', nebenkosten: '100', heizkosten: '90', sonstigeKosten: 'nein', gefragt: { wg: [{ id: 'anschrift' }, { id: 'wohnen' }] }, geprueft: { haushalt: '2026-03-01' } };
(async () => {
  if (!fs.existsSync(DATEI)) { console.log('FAIL [sprachwechsel-ruhe] ' + DATEI + ' fehlt (npm run build:web:start)'); process.exit(1); }
  const srv = require('http').createServer((q, r) => { if (q.url.split(/[?#]/)[0] !== '/') { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); r.end(fs.readFileSync(DATEI)); }); await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const b = await chromium.launch(process.env.CHROME_PFAD ? { executablePath: process.env.CHROME_PFAD } : {}), ctx = await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'de-DE' });
  await ctx.addInitScript(() => {
    window.__SOLO_TEST__ = true; try { localStorage.setItem('lotse.ack', '1'); localStorage.setItem('lotse.checkWeg', 'alles'); } catch (e) { /* ohne Speicher */ }
    // Sicherung und Messung: Ab 60 Änderungen desselben Textes je Sprachwechsel gilt es als Schleife; ab dann wird nicht mehr geschrieben, sonst bliebe die Seite für immer stehen
    const d = Object.getOwnPropertyDescriptor(Node.prototype, 'nodeValue'); let N = new WeakMap(); window.__schleife = []; window.__neu = () => { N = new WeakMap(); window.__schleife = []; };
    Object.defineProperty(Node.prototype, 'nodeValue', { configurable: true, get: d.get, set(v) { const k = N.get(this) || { n: 0, w: [] }; k.n++; if (k.w.length < 3 && !k.w.includes(v)) k.w.push(v); N.set(this, k); if (k.n === 60) window.__schleife.push([k.w, (this.parentElement || {}).className]); if (k.n <= 60) d.set.call(this, v); } });
    window.__aend = 0; document.addEventListener('DOMContentLoaded', () => new MutationObserver((l) => { window.__aend += l.length; }).observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true }));
  });
  const netz = []; await ctx.route((u) => u.hostname !== '127.0.0.1' && /^https?:$/.test(u.protocol), (r) => { netz.push(r.request().url()); r.abort(); });
  const p = await ctx.newPage(), err = []; p.on('pageerror', (e) => err.push(e.message)); p.setDefaultTimeout(20000); await p.clock.setFixedTime(new Date('2026-03-01T12:00:00'));
  const URL0 = 'http://127.0.0.1:' + srv.address().port + '/', start = async () => { await p.goto('about:blank'); await p.goto(URL0); await p.waitForFunction(() => window.__solo && window.__solo.set && window.__solo.vgListe().length); }, ruhe = () => p.evaluate(() => window.__solo.fertig());
  await p.goto(URL0); await p.evaluate((a) => localStorage.setItem('lotse.akte', JSON.stringify(a)), AKTE); await start();
  await p.evaluate((c) => { window.__solo.set(c); window.__solo.speichern(); }, CHECK); await ruhe(); await p.evaluate((c) => window.Antraege.aendern((d) => { for (const i of ['wohngeld', 'kiz']) d.a[i] = window.AntragsStand.laeuftSchon(window.Aenderung.merken({ angaben: c }, i, '2026-03-01', 'abgeschickt')); }), Object.assign({}, CHECK, { miete: 300 })); await ruhe();
  const lange = (q, ms) => { let u; return Promise.race([q.then((x) => ({ x }), (e) => ({ fehler: e.message.slice(0, 80) })), new Promise((r) => { u = setTimeout(() => r({ haengt: true }), ms); })]).then((r) => { clearTimeout(u); return r; }); };
  // Zur Ruhe gekommen: 300 ms lang keine einzige Änderung, spätestens nach 6 Sekunden
  const still = () => p.evaluate(() => new Promise((r) => { const t0 = performance.now(); let alt = window.__aend, seit = t0; const t = setInterval(() => { const j = performance.now(); if (window.__aend !== alt) { alt = window.__aend; seit = j; } if (j - seit > 300 || j - t0 > 6000) { clearInterval(t); r({ ruhig: j - seit > 300, schleife: window.__schleife, l: document.documentElement.lang }); } }, 30); }));
  const sprachen = await p.evaluate(() => [...document.querySelectorAll('#lang option')].map((o) => o.value)); ck('13 Sprachen', sprachen.length === 13, sprachen);
  const zu = () => p.evaluate(() => { if (window.AntragswegApp.offen()) window.AntragswegApp.schliessen(); if (window.AntragswegApp.offen()) window.AntragswegApp.schliessen(); });
  const antrag = async (id) => { await p.evaluate((x) => window.AntragswegApp.oeffnen(x), id); await p.waitForSelector('#aw .aw h2'); };
  const SEITEN = [
    ['Startseite mit Karte', async () => { await p.click('#appnav [data-ansicht="start"]'); await p.waitForSelector('#aendStart'); }, '#aendStart'],
    ['Meine Anträge', () => p.evaluate(() => window.__solo.unterseite('ordner', 'antraege')), '#antListe'],
    ['Das ändert sich für dich, erste Ansicht', () => p.evaluate(() => window.__solo.unterseite('ordner', 'aenderung')), '#aendInhalt'],
    ['Ergebnis mit Klärung', async () => { await p.evaluate(() => { location.hash = '#leistungen'; }); await p.waitForSelector('#acKarte'); }, '#acKarte'],
    ['Antragsmappe', async () => { await p.evaluate(() => { location.hash = '#leistungen'; }); await p.evaluate(() => window.SoloMappe.oeffnenMit('ggeld')); await p.waitForSelector('#mappe', { state: 'visible' }); }, '#mappe'],
    ['Antrag Wohngeld', () => antrag('wohngeld'), '#aw'], ['Antrag Jobcenter', async () => { await antrag('ggeld'); await p.evaluate(() => window.Antragsweg.gehe('wohnen')); }, '#aw'],
    ['Belege', async () => { await antrag('ggeld'); await p.evaluate(() => window.Antragsweg.gehe('wohnen')); await p.click('[data-aw-beleg^="miete"]'); }, '#aw'],
    ['Das ändert sich für dich, nach der Klärung', async () => { await p.evaluate(() => { const k = document.createElement('div'); document.body.appendChild(k); if (!window.AkteCheckApp.stand().faellig) { k.remove(); return; } window.AkteCheckApp.seite(k, () => k.remove(), false); k.querySelector('.ac-spaeter').click(); }); await ruhe(); await p.evaluate(() => window.__solo.unterseite('ordner', 'aenderung')); }, '#aendInhalt']];
  // Jede Seite zweimal geöffnet: schon auf Türkisch (dann hat jeder Kasten seinen eigenen Übersetzer; so entstand der Fund) und auf Deutsch
  let halt = false; for (const [seite, hin, da] of SEITEN) for (const zuerst of ['tr', 'de']) { if (halt) break; const name = seite + ' (geöffnet auf ' + zuerst + ')'; await p.evaluate((x) => window.__solo.lang(x), zuerst); await ruhe();
    const auf = await lange(hin(), 25000); ck(name + ': geöffnet', !auf.fehler && !auf.haengt && await p.locator(da).first().isVisible(), auf); if (auf.haengt) { halt = true; break; } if (auf.fehler) { await zu(); continue; }
    const schlecht = []; await lange(still(), 15000); for (const l of zuerst === 'tr' ? [...sprachen.filter((x) => x !== 'tr').reverse(), 'tr', 'ar'] : ['ar', 'tr', 'en', 'de']) { const w = await lange(p.evaluate((x) => { window.__neu(); return window.__solo.lang(x); }, l), 15000), r = w.haengt || w.fehler ? w : await lange(still(), 15000); if (w.fehler || r.fehler || r.haengt || !r.x.ruhig || r.x.schleife.length) schlecht.push([l, r.haengt ? 'hängt' : r.fehler || r.x]); if (r.haengt) break; }
    ck(name + ': kommt in jeder Sprache zur Ruhe, kein Text springt', !schlecht.length, schlecht); if (process.env.ZAHL) console.log(name, schlecht.length); if (schlecht.some((x) => x[1] === 'hängt')) halt = true; else await zu();
  }
  ck('keine Skriptfehler', !err.length, err); ck('nichts aus dem Netz geholt', !netz.length, netz); console.log(rot ? rot + ' von ' + n + ' Prüfungen FEHLGESCHLAGEN (sprachwechsel-ruhe)' : 'Sprachwechsel kommt zur Ruhe: alle ' + n + ' Prüfungen bestanden'); process.exit(rot ? 1 : 0);
})().catch((e) => { console.log('FAIL [sprachwechsel-ruhe] Abbruch: ' + e.stack); process.exit(1); });
