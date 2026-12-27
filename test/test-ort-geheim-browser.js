// „Wohnort geheim?“ in der App-Sprache [og-sprache]: nur noch im kurzen Brief zum Unterhaltsvorschuss (Entscheidung David 26.12.2026; die Seiten des Antrags prüft test-antrag-sprache-browser.js).
// Arabisch und Türkisch im echten Browser: Frage und Antwort-Karte ganz übersetzt, „Ja“ nimmt die Anschrift weg, „Nein“ zeigt sie, Brief und Satz ans Amt bleiben deutsch; die Mappe fragt nicht und hält sich an „Ja“.
// Aufruf: node test/test-ort-geheim-browser.js (vorher UMFANG=start node scripts/build.js); BILDER=<Ordner> für Bildschirmfotos, SPRACHEN=ar,tr
'use strict';
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const SRC = path.join(__dirname, '..', 'src'), DATEI = path.join(__dirname, '..', 'dist', 'solo-start.html'), OG = require(SRC + '/ort-geheim.js');
let n = 0, fehler = 0;
const ck = (name, ok, info) => { n++; if (!ok) { fehler++; console.log('FAIL [og-sprache] ' + name + (info === undefined ? '' : ' -> ' + JSON.stringify(info).slice(0, 700))); } };
const STATE = { adults: 1, kids: 1, kidsU6: 0, kidsAlter: true, ek1Art: 'lohn', ek1Brutto: 1900, ek1Netto: 1450, miete: 850, heizkosten: 100, mietstufe: '3', gebJahr: 1990, plz: '90419', bundesland: 'BY', unterhaltFehlt: true, bezug: {} };
const LECK = /Clarsbacher|90419|7654321/;

(async () => {
  if (!fs.existsSync(DATEI)) { console.log('FAIL [og-sprache] dist/solo-start.html fehlt (npm run build:web:start)'); process.exit(1); }
  const srv = require('http').createServer((q, r) => { r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); r.end(fs.readFileSync(DATEI)); });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const URL0 = 'http://127.0.0.1:' + srv.address().port + '/';
  const b = await chromium.launch(process.env.CHROME_PFAD ? { executablePath: process.env.CHROME_PFAD } : {});
  for (const l of (process.env.SPRACHEN || 'ar,tr').split(',')) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'de-DE' }), T = JSON.parse(fs.readFileSync(SRC + '/lang/antragsweg/' + l + '.json', 'utf8')), rtl = /^(ar|fa|fa-AF|ps)$/.test(l), wo = l + ': ';
    await ctx.addInitScript(() => { window.__SOLO_TEST__ = true; try { localStorage.setItem('lotse.ack', '1'); localStorage.setItem('lotse.checkWeg', 'alles'); } catch (e) { /* ohne Speicher */ } });
    await ctx.route((u) => u.hostname !== '127.0.0.1' && /^https?:$/.test(u.protocol), (r) => r.abort());
    const p = await ctx.newPage(), err = []; p.on('pageerror', (e) => err.push(e.message)); p.setDefaultTimeout(15000); await p.goto(URL0); await p.waitForFunction(() => window.__solo && window.__solo.set && window.__solo.vgListe().length);
    const ruhe = () => p.evaluate(() => window.__solo.fertig()), brief = () => p.innerText('#aw .aw-brief');
    const bild = async (name) => { if (process.env.BILDER) { fs.mkdirSync(process.env.BILDER, { recursive: true }); await p.screenshot({ path: path.join(process.env.BILDER, l + '-' + name + '.png') }); } };
    // Alle Sätze stehen übersetzt da, keiner davon deutsch
    const steht = async (name, sel, saetze) => {
      await p.waitForFunction(([s, x]) => { const e = document.querySelector(s); return !!e && e.textContent.includes(x); }, [sel, T[saetze[0]] || '?']).catch(() => {}); const r = await p.locator(sel).first().evaluate((e) => ({ t: e.textContent, dir: getComputedStyle(e).direction }));
      const fehlt = saetze.filter((s) => !T[s] || !r.t.includes(T[s]) || r.t.includes(s)); ck(wo + name + ': richtige Sätze, Schreibrichtung', !fehlt.length && r.dir === (rtl ? 'rtl' : 'ltr'), [fehlt, r]); await bild(name);
    };
    await p.evaluate((x) => { window.__solo.set(x); window.__solo.speichern(); }, STATE); await p.evaluate(() => { for (const [i, v] of [['p-name', 'Maria Beispiel'], ['p-strasse', 'Clarsbacher Straße 67'], ['p-ort', '90419 Nürnberg'], ['p-tel', '0911 7654321']]) { const e = document.getElementById(i); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); } window.__solo.speichern(); }); await ruhe();
    await p.evaluate((x) => window.__solo.lang(x), l); await p.waitForFunction((x) => document.documentElement.lang === x, l); await ruhe();
    const auf = async (geheim) => {
      await p.evaluate(() => { window.AntragswegApp.schliessen(); window.SoloMappe.oeffnenMit('uvg'); window.AntragswegApp.oeffnen('uvg'); }); await p.waitForSelector('#aw .aw h2');
      await p.evaluate((g) => { window.AntragswegApp.schliessen(); const M = window.Antragsfragen, o = M.oeffnen; M.oeffnen = function (z, k, q) { Object.assign(k.akte.personen[0], { vor: 'Maria', nach: 'Beispiel', str: 'Clarsbacher Straße', nr: '67', plz: '90419', ort: 'Nürnberg' }); k.akte.personen = k.akte.personen.slice(0, 1).concat({ id: 'p2', rolle: 'kind', jn: {}, vor: 'Leo', nach: 'Beispiel', geb: '14.03.2020', uvg: Object.assign({ status: 'beantragen', eigen: 'ja' }, g ? { geheim: g } : {}) }); k.speichern(k.akte); M.oeffnen = o; return o.call(M, z, k, q); }; window.AntragswegApp.oeffnen('uvg'); }, geheim); await p.waitForSelector('#aw .aw h2'); await p.click('#aw .aw-vorab'); await p.waitForSelector('#aw .aw-brief');
    };
    const mappe = async () => { await p.evaluate(() => window.AntragswegApp.schliessen()); await ruhe(); await p.evaluate(() => window.SoloMappe.oeffnenMit('uvg')); await ruhe(); return p.evaluate(() => ({ brief: document.getElementById('brief-uvg').textContent, seite: document.getElementById('mappe').textContent })); };
    const JA = 'Ja, geheim halten', FRAGE = ['Muss euer Wohnort vor dem anderen Elternteil geheim bleiben?', 'Zum Beispiel, weil er oder sie Gewalt oder eine Entführung angedroht hat, dir nachstellt oder schon gewalttätig war. Hast du Angst davor, wähle „Ja“ und sprich mit dem Jugendamt darüber.', 'Bis du antwortest, bleibt deine Anschrift im Brief leer.', JA, 'Nein'];
    await auf(''); await steht('frage', '#aw .aw-og', FRAGE); ck(wo + 'vor der Antwort keine Anschrift, Brief deutsch', !LECK.test(await brief()) && /hiermit beantrage ich Unterhaltsvorschuss/.test(await brief()), await brief());
    await p.click('#aw .aw-og button:nth-of-type(1)'); await p.waitForFunction(() => !document.querySelector('#aw .aw-og')); await steht('ja', '#aw', ['In einigen Schreiben bleibt deine Anschrift leer.', 'Mehr dazu', 'Bewahre den Brief so auf, dass der andere Elternteil ihn nicht findet.']); { const t = (await brief()).replace(/\s+/g, ' '); ck(wo + '„Ja“: keine Anschrift, Satz ans Amt deutsch', !LECK.test(t) && t.includes(OG.TEXT.satz), t); }
    { const m = await mappe(); ck(wo + 'Mappe nach „Ja“: Schreiben ohne Anschrift, deutsch, keine Frage', !LECK.test(m.brief) && m.brief.includes(OG.TEXT.satz) && !m.seite.includes(T[FRAGE[0]]) && !m.seite.includes(FRAGE[0]), m.brief); await bild('mappe'); }
    await auf(''); await steht('frage-wieder', '#aw .aw-og', FRAGE); { const m = await mappe(); ck(wo + 'Mappe ohne Antwort: Anschrift da, keine Frage', LECK.test(m.brief) && !m.seite.includes(T[FRAGE[0]]) && !m.seite.includes(FRAGE[0]), m.brief); }
    await auf(''); await p.click('#aw .aw-og button:nth-of-type(2)'); await p.waitForFunction(() => !document.querySelector('#aw .aw-og')); ck(wo + '„Nein“: Anschrift da', LECK.test(await brief()) && !/nicht erfahren/.test(await brief()), await brief());
    ck(wo + 'keine Skriptfehler', !err.length, err); await ctx.close();
  }
  await b.close(); srv.close(); console.log((fehler ? 'FEHLER' : 'OK') + ' [og-sprache]: ' + (n - fehler) + '/' + n + ' Prüfungen'); process.exit(fehler ? 1 : 0);
})().catch((e) => { console.log('FAIL [og-sprache] Abbruch: ' + (e && e.stack)); process.exit(1); });
