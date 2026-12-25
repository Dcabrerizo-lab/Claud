// Antragsweg in der Sprache der Person und Lese-Blatt im echten Browser (SoLo Start), Marke [antrag-sprache].
//  - je Antrag: alle Fragen durchlaufen, jeden sichtbaren deutschen Text mitnehmen; für jede vollständige Sprachdatei muss er eine Übersetzung finden
//  - Arabisch (von rechts nach links), Englisch: Schluss-Bildschirm und Lese-Blatt zweisprachig, „nicht abgeben“, Unterschrift, Stelle; Konto und Nummern nie; Sprache wechseln, Drucken, Zurück
//  - Namen und Eingaben bleiben, Eintrag im Antrag (Akte) bleibt deutsch; kein seitliches Scrollen (390 und 1280 px), keine Skriptfehler
// NUR=kindergeld,wohngeld  START=<Zufallszahl>  BILDER=<Ordner>
'use strict';
const fs = require('fs'), path = require('path'), { fahre } = require('./antraege-fahrer.js'), AS = require('../src/antrag-sprache.js'), { alle } = require('../tools/antrag-texte.js');
const ROOT = path.join(__dirname, '..'), DATEI = path.join(ROOT, 'dist', 'solo-start.html'), START = +(process.env.START || 1);
let n = 0, rot = 0;
const ck = (t, ok, info) => { n++; if (!ok) { rot++; console.log('FAIL [antrag-sprache] ' + t + (info === undefined ? '' : ' -> ' + JSON.stringify(info).slice(0, +process.env.LANG_AUS || 900))); } };
const { chromium } = require('playwright');
const KIND = [{ vor: 'Mira', nach: 'Beispiel', geb: '04.05.1990' }, { vor: 'Leo', nach: 'Beispiel', geb: '14.03.2018' }], BABY = [KIND[0], { vor: 'Mia', nach: 'Beispiel', geb: '02.11.2026' }];
const ALT = [{ vor: 'Gerda', nach: 'Beispiel', geb: '04.05.1950' }], JUNG = [{ vor: 'Ali', nach: 'Beispiel', geb: '04.05.2004' }];
const FAELLE = [['kindergeld', KIND, { beantragen: 'ja' }], ['kiz', KIND], ['wohngeld', KIND], ['elterngeld', BABY], ['wbs', KIND], ['rundfunk', KIND], ['gsa', ALT], ['uvg', BABY, { beantragen: 'ja' }], ['but', KIND, { beantragen: 'ja' }], ['wba', KIND],
  ['bafoeg', JUNG, { will: 'bafoeg' }], ['ausweis', ALT, { antrag: 'ja' }], ['pflege', ALT, { antrag: 'ja' }], ['alg1', JUNG], ['asylblg', JUNG, { staat: 'syrisch' }]];
const VOLL = ['en', 'tr', 'ar', 'ru', 'uk', 'pl', 'ro', 'fr', 'fa', 'fa-AF', 'ps', 'so'].filter((l) => { const o = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/lang/antragsweg', l + '.json'), 'utf8')); AS.dazu(l, o); return [...alle().keys()].every((d) => o[d]); });

(async () => {
  if (!fs.existsSync(DATEI)) { console.log('FAIL [antrag-sprache] dist/solo-start.html fehlt (UMFANG=start node scripts/build.js)'); process.exit(1); }
  ck('Englisch und Arabisch vollständig', VOLL.includes('en') && VOLL.includes('ar'), VOLL);
  const srv = require('http').createServer((q, r) => { if (q.url.split(/[?#]/)[0] !== '/') { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); r.end(fs.readFileSync(DATEI)); });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const b = await chromium.launch(process.env.CHROME_PFAD ? { executablePath: process.env.CHROME_PFAD } : {}), ctx = await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'de-DE' });
  await ctx.addInitScript(() => { window.__SOLO_TEST__ = true; try { localStorage.setItem('lotse.ack', '1'); localStorage.setItem('lotse.checkWeg', 'alles'); } catch (e) { /* ohne Speicher */ } });
  await ctx.route((u) => u.hostname !== '127.0.0.1' && /^https?:$/.test(u.protocol), (r) => r.abort());
  const p = await ctx.newPage(), err = []; p.on('pageerror', (e) => err.push(e.message));
  await p.goto('http://127.0.0.1:' + srv.address().port + '/'); await p.waitForFunction(() => window.__solo && window.__solo.set && window.__solo.vgListe().length);
  await p.evaluate(() => new Promise((r) => (window.AntragswegApp.laden ? window.AntragswegApp.laden(() => r()) : r())));
  await p.evaluate(() => { window.__awCtx = null; const F = window.Antragsfragen, o = F.oeffnen; F.oeffnen = function (x, c, s) { window.__awCtx = c; return o.call(F, x, c, s); }; });
  const ruhe = () => p.evaluate(() => window.__solo.fertig()), sprache = async (l) => { await p.evaluate((x) => window.__solo.lang(x), l); await p.waitForFunction((x) => document.documentElement.lang === x, l); };
  const oeffne = async (id) => { await p.evaluate((x) => window.AntragswegApp.oeffnen(x), id); await p.waitForSelector('#aw .aw h2'); }, zu = () => p.evaluate(() => window.AntragswegApp.zuruecksetzen());
  const bild = async (t) => { if (process.env.BILDER) { fs.mkdirSync(process.env.BILDER, { recursive: true }); await p.screenshot({ path: path.join(process.env.BILDER, t + '.png'), fullPage: true }); } };
  const breit = () => p.evaluate(() => document.documentElement.scrollWidth - innerWidth), nur = (process.env.NUR || '').split(',').filter(Boolean);
  for (const [id, personen, antworten] of FAELLE.filter((f) => !nur.length || nur.includes(f[0]))) {
    await p.evaluate((x) => window.__solo.vgAnlegen(x), id); await p.waitForFunction((x) => window.__solo.aktiv() === x, id); await ruhe(); await oeffne(id);
    const fest = Object.assign({ str: 'Musterweg', nr: '4', plz: '91054', ort: 'Erlangen', staat: 'deutsch', geburtsort: 'Fürth', familienstand: 'ledig', zuMir: 'leiblich' }, antworten);
    const r = await p.evaluate('(' + fahre.toString() + ')(' + JSON.stringify({ start: START, personen, antworten: fest, texte: true }) + ')'); ck(id + ': bis zum Schluss', !r.fehler.length && !!r.ende, r.fehler);
    const eigen = AS.eigene(await p.evaluate(() => window.__awCtx.akte)), fehlt = {};
    VOLL.forEach((l) => { const x = (r.texte || []).filter((t) => /[a-zäöüß]{3}/.test(t) && !eigen[t] && AS.uebersetze(l, t, eigen) === null); if (x.length) fehlt[l] = x; });
    ck(id + ': jeder sichtbare Text übersetzt', (r.texte || []).length > 30 && !Object.keys(fehlt).length, Object.keys(fehlt).slice(0, 2).map((l) => [l, fehlt[l].length, fehlt[l].slice(0, 12)]));
    console.log('  ' + id + ': ' + (r.texte || []).length + ' Texte, ' + r.ende);
    await ruhe(); if (!r.ende) { await zu(); continue; }
    const vorher = await p.evaluate(() => JSON.stringify(window.__awCtx.akte)); await zu(); await sprache('ar'); await oeffne(id);
    // Der Antrag öffnet auf der Zusammenfassung oder der ersten offenen Seite; weiter bis zum Schluss, nichts mehr beantworten
    for (let i = 0; i < 12 && !/^schluss/.test(await p.evaluate(() => window.Antragsfragen.seite())); i++) await p.evaluate(() => { const w = document.querySelector('#aw .aw-weiter'); if (w) w.click(); });
    await p.waitForFunction(() => /[؀-ۿ]/.test((document.querySelector('#aw .aw h2') || {}).textContent || '')).catch(() => {});
    ck(id + ' Arabisch: Schluss übersetzt, von rechts nach links', await p.evaluate(() => { const x = document.querySelector('#aw .aw'); return x.dir === 'rtl' && x.lang === 'ar' && /[؀-ۿ]/.test(x.querySelector('h2').textContent); }), await p.evaluate(() => window.Antragsfragen.seite()));
    const los = p.locator('#aw .aw-lese-los'); if (!(await los.isVisible())) { ck(id + ': Knopf „Lese-Blatt“ am Schluss', false, await p.evaluate(() => window.Antragsfragen.seite())); await zu(); await sprache('de'); continue; }
    await los.click(); await p.waitForSelector('#aw .aw-lese'); await bild(id + '-ar'); const t = await p.evaluate(() => { const x = document.querySelector('#aw .aw-lese'), q = (s) => [...x.querySelectorAll(s)].map((e) => e.textContent); return { de: q('.aw-lese-de'), uz: q('.aw-lese-uz'), rtl: [...x.querySelectorAll('.aw-lese-uz')].every((e) => e.dir === 'rtl' && e.lang === 'ar'), ohne: [...x.querySelectorAll('.aw-lese-paar')].filter((e) => e.children.length === 1).map((e) => e.textContent) }; });
    ck(id + ': Lese-Blatt mit Hinweis, Unterschrift, beide Sprachen', t.de[0] === 'Nur zum Lesen, nicht abgeben' && /[؀-ۿ]/.test(t.uz[0] || '') && t.de.includes('Unterschrift') && t.de.includes('Was noch zu tun ist') && t.uz.length > 8 && t.rtl, [t.de.slice(0, 4), t.uz.slice(0, 3)]);
    const ohne = t.ohne.filter((x) => /[a-zäöüß]{3}/.test(x) && !eigen[x] && AS.uebersetze('ar', x, eigen) === null); ck(id + ': auf dem Lese-Blatt fehlt keine Übersetzung', !ohne.length, ohne);
    ck(id + ': Konto und Nummern nicht auf dem Blatt', !/IBAN|Steuer-ID|DE\d{10}/.test(t.de.filter((x) => !/trag|eintragen|Konto/i.test(x)).join('|')));
    ck(id + ': nicht seitlich scrollen', (await breit()) <= 0, await breit());
    if (id === 'kindergeld') {
      await p.setViewportSize({ width: 1280, height: 900 }); ck('Lese-Blatt am PC: nicht seitlich scrollen', (await breit()) <= 0); await bild(id + '-ar-pc');
      const druck = await p.evaluate(() => { let x = 0, i = ''; window.print = () => { x++; i = document.getElementById('druckBrief').textContent; }; document.querySelector('#aw .aw-unten .aw-weiter').click(); window.dispatchEvent(new Event('afterprint')); return [x, /Nur zum Lesen/.test(i), document.getElementById('druckBrief').textContent]; }); ck('Lese-Blatt drucken: nur dieses Blatt, danach leer', druck[0] === 1 && druck[1] && druck[2] === '', druck);
      await p.selectOption('#awLeseSprache', 'en'); await p.waitForFunction(() => { const x = document.querySelector('#aw .aw-lese-uz'); return x && x.lang === 'en'; }); ck('Sprache des Blatts wechseln', /not/i.test(await p.textContent('#aw .aw-lese-uz'))); await p.setViewportSize({ width: 390, height: 844 });
    }
    await p.click('#awClose'); ck(id + ': Zurück führt zum Antrag', await p.evaluate(() => /^schluss/.test(window.Antragsfragen.seite()) && !document.querySelector('#aw .aw-lese')));
    ck(id + ': Angaben im Antrag unverändert deutsch', (await p.evaluate(() => JSON.stringify(window.__awCtx.akte))) === vorher); await zu(); await sprache('de');
  }
  ck('keine Skriptfehler', !err.length, err); await b.close(); srv.close();
  console.log(rot ? rot + ' von ' + n + ' Prüfungen FEHLGESCHLAGEN (antrag-sprache, Browser)' : 'Antragsweg in ' + VOLL.length + ' Sprachen und Lese-Blatt im Browser: alle ' + n + ' Prüfungen bestanden'); process.exit(rot ? 1 : 0);
})().catch((e) => { console.log('FAIL [antrag-sprache] Abbruch: ' + (e && e.stack)); process.exit(1); });
