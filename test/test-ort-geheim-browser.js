// „Wohnort geheim?“ in der App-Sprache [og-sprache] (26.12.2026): Mappe (Frage, Antwort, Hinweis am leeren Absender), Sachstandsanfrage, vor dem Senden, beim Empfänger und nach dem Rückweg.
// Arabisch und Türkisch im echten Browser: nichts bleibt deutsch, „Ja“ und „Nein“ wirken richtig (Ja = Anschrift weg, Nein = Anschrift da), Schreiben und Satz ans Amt bleiben deutsch.
// Aufruf: node test/test-ort-geheim-browser.js (vorher UMFANG=start node scripts/build.js); BILDER=<Ordner> für Bildschirmfotos, SPRACHEN=ar,tr
'use strict';
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const SRC = path.join(__dirname, '..', 'src'), DATEI = path.join(__dirname, '..', 'dist', 'solo-start.html'), W = require(SRC + '/weitergabe.js'), OG = require(SRC + '/ort-geheim.js');
let n = 0, fehler = 0;
const ck = (name, ok, info) => { n++; if (!ok) { fehler++; console.log('FAIL [og-sprache] ' + name + (info === undefined ? '' : ' -> ' + JSON.stringify(info).slice(0, 700))); } };
const STATE = { adults: 1, kids: 1, kidsU6: 0, kidsAlter: true, ek1Art: 'lohn', ek1Brutto: 1900, ek1Netto: 1450, miete: 850, heizkosten: 100, mietstufe: '3', gebJahr: 1990, plz: '90419', bundesland: 'BY', unterhaltFehlt: true, bezug: {} };
const LECK = /Clarsbacher|90419|7654321/, DEUTSCH = /(^|[^\p{L}])(der|die|das|nicht|dein|deine|deiner|euer|ist|geht|steht|bleibt|bis|zur|den|und|ja|nein|mehr|antwort|frage|anschrift|wohnort|elternteil|schreiben|beratungsstelle)(?![\p{L}])/iu;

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
    const ruhe = () => p.evaluate(() => window.__solo.fertig()), nav = (a) => p.click('#appnav [data-ansicht="' + a + '"]');
    const akte = () => p.evaluate(() => { const v = window.__solo.vgListe().find((x) => x.name === window.__solo.aktiv()); return JSON.parse(window.__solo.vgDaten(v.id)['lotse.akte'] || 'null'); });
    const bild = async (sel, name) => { if (process.env.BILDER) { fs.mkdirSync(process.env.BILDER, { recursive: true }); await p.locator(sel).first().screenshot({ path: path.join(process.env.BILDER, l + '-' + name + '.png') }); } };
    // Ganz in der App-Sprache: übersetzt gezeichnet, richtige Schreibrichtung, kein deutsches Wort (außer amtlichen Begriffen in Klammern und Namen der Leistungen)
    const ganz = async (sel, name, saetze) => {
      await p.waitForFunction(([s, x]) => { const e = document.querySelector(s); return !!e && e.lang === x; }, [sel, l]).catch(() => {}); await ruhe();
      const r = await p.locator(sel).first().evaluate((e) => ({ lang: e.lang, dir: e.dir, de: [...e.querySelectorAll('[lang="de"]')].map((x) => x.textContent), t: [...(function* geh(x) { for (const c of x.childNodes) { if (c.nodeType === 3) yield c.nodeValue; else yield* geh(c); } })(e)].concat(e.getAttribute('aria-label') || []).map((x) => x.trim()).filter(Boolean) }));
      const rest = r.t.filter((x) => DEUTSCH.test(x.replace(/\([^)]*\)/g, '').replace(/Bildung und Teilhabe|Unterhaltsvorschuss/g, '')));
      ck(wo + name + ': Sprache und Richtung', r.lang === l && r.dir === (rtl ? 'rtl' : 'ltr'), r); ck(wo + name + ': nichts deutsch', !rest.length && !r.de.length, [rest, r.de]);
      const fehlt = saetze.filter((s) => !T[s] || !r.t.includes(T[s])); ck(wo + name + ': richtige Sätze', !fehlt.length, [fehlt, r.t]); await bild(sel, name); return r.t.join(' ');
    };
    await p.evaluate((x) => { window.__solo.set(x); window.__solo.speichern(); }, STATE); await p.evaluate(() => { for (const [i, v] of [['p-name', 'Maria Beispiel'], ['p-strasse', 'Clarsbacher Straße 67'], ['p-ort', '90419 Nürnberg'], ['p-tel', '0911 7654321']]) { const e = document.getElementById(i); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); } window.__solo.speichern(); }); await ruhe();
    await p.evaluate((x) => window.__solo.lang(x), l); await p.waitForFunction((x) => document.documentElement.lang === x, l); await ruhe();
    const mappe = async () => { await nav('start'); await p.click('#goLeistungen'); await p.locator('#cards [data-antrag="uvg"]').first().evaluate((e) => e.click()); await ruhe(); }, brief = () => p.evaluate(() => document.getElementById('brief-uvg').textContent), K = '#mappeOg .og-kasten';
    // Mappe
    await mappe(); await ganz(K, 'mappe-frage', [OG.TEXT.frage, OG.TEXT.was, OG.TEXT.knopfJa, OG.TEXT.knopfNein]); ck(wo + 'vor der Antwort keine Anschrift', !LECK.test(await brief()));
    await p.evaluate(() => { const d = document.querySelector('.og-leer').closest('details'); if (d) d.open = true; }); await ganz('.og-leer', 'leerer-absender', [OG.TEXT.leerWegen, OG.TEXT.zurFrage]); await p.click('.og-leer [data-og-frage]'); ck(wo + '„Zur Frage“ führt zur Frage', await p.evaluate(() => document.activeElement.classList.contains('og-frage')));
    await p.click(K + ' .og-ja'); await ruhe(); await p.evaluate((x) => { document.querySelector(x + ' details').open = true; }, K); await ganz(K, 'mappe-ja', [OG.TEXT.kurzJa, OG.TEXT.mehr, OG.TEXT.weg, OG.TEXT.aufbewahren, OG.TEXT.aendern]);
    ck(wo + '„Ja“: gespeichert, keine Anschrift, Satz ans Amt deutsch', OG.ja(await akte()) && !LECK.test(await brief()) && (await brief()).replace(/\s+/g, ' ').includes('Meine Anschrift soll der andere Elternteil nicht erfahren.'), await brief());
    await p.click(K + ' .og-aendern'); await ganz(K, 'mappe-aendern', [OG.TEXT.frage, OG.TEXT.knopfJa, OG.TEXT.knopfNein]); await p.click(K + ' .og-nein'); await ruhe(); await ganz(K, 'mappe-nein', [OG.TEXT.kurzNein, OG.TEXT.aendern]);
    ck(wo + '„Nein“: gespeichert, Anschrift da', !OG.ja(await akte()) && /Clarsbacher/.test(await brief())); await p.click(K + ' .og-aendern'); await p.click(K + ' .og-ja'); await ruhe();
    // Sprache wechseln, während der Kasten offen ist
    await p.evaluate(() => window.__solo.lang('de')); await p.waitForFunction(() => document.documentElement.lang === 'de'); await ruhe(); ck(wo + 'zurück auf Deutsch: Kasten deutsch', (await p.locator(K).textContent()).includes(OG.TEXT.kurzJa) && (await p.getAttribute(K, 'lang')) === 'de'); await p.evaluate((x) => window.__solo.lang(x), l); await p.waitForFunction((x) => document.documentElement.lang === x, l); await ruhe(); await ganz(K, 'mappe-nach-wechsel', [OG.TEXT.kurzJa]); await p.click('#mappeClose');
    // Sachstandsanfrage
    await p.evaluate(() => window.__solo.unterseite('ordner', 'antraege')); await p.evaluate(() => [...document.querySelectorAll('#antListe details')].forEach((e) => { e.open = true; })); await p.click('#ant-uvg .ant-aendern-btn'); await p.check('#antS-uvg-ab'); await p.fill('#antDatum-uvg', new Date(Date.now() - 200 * 864e5).toISOString().slice(0, 10)); /* testguete: ok Antrag vor 200 Tagen, die App rechnet hier mit dem echten Datum */ await p.click('#ant-uvg form.ant-form button[type=submit]'); await ruhe();
    await p.evaluate(() => { const e = document.getElementById('antBrief-uvg').closest('details'); for (let d = e; d; d = d.parentElement && d.parentElement.closest('details')) d.open = true; }); await p.waitForFunction(() => document.getElementById('antBrief-uvg').value); await ganz('#ant-uvg .ant-og .og-kasten', 'sachstand', [OG.TEXT.kurzJa, OG.TEXT.jaBrief, OG.TEXT.aendern]); { const t = await p.inputValue('#antBrief-uvg'); ck(wo + 'Sachstandsanfrage deutsch, ohne Anschrift', !LECK.test(t) && t.includes(OG.TEXT.satz), t); }
    // Weitergabe: vor dem Senden
    const vorher = async (name, satz) => { await nav('start'); await nav('ordner'); await ruhe(); await p.evaluate(() => { const d = document.getElementById('kwAus'); d.open = false; for (let e = d; e; e = e.parentElement && e.parentElement.closest('details')) e.open = true; }); await p.waitForSelector('#kwAusT-OG', { state: 'attached' }); await ganz('#kwAusT-OG', name, [satz]); };
    await vorher('senden-ja', 'Deine Anschrift geht mit. Sie soll vor dem anderen Elternteil geheim bleiben. Dieser Hinweis geht immer mit.');
    // Weitergabe: beim Empfänger, vor und nach dem Übernehmen
    const empfang = async (wert, zuerst, danach) => {
      const a = wert === 'offen' ? null : { v: 1, zaehler: 3, personen: [{ id: 'p1', rolle: 'ich', jn: {}, vor: 'Maria', nach: 'Beispiel', str: 'Clarsbacher Straße', nr: '67', plz: '90419', ort: 'Nürnberg' }, { id: 'p2', rolle: 'kind', jn: {}, vor: 'Leo', nach: 'Beispiel', geb: '14.03.2020', uvg: { status: 'beantragen', eigen: 'ja', geheim: wert } }], autos: [], vermoegen: {} };
      const d = { 'lotse.state': JSON.stringify({ s: STATE, p: { name: 'Maria Beispiel', strasse: 'Clarsbacher Straße 67', ort: '90419 Nürnberg' } }) }; if (a) d['lotse.akte'] = JSON.stringify(a);
      const code = W.codeVorschlag(), datei = W.datei(await W.packen(W.vorgangBauen(d, { state: true, p: true, akte: !!a }, { name: 'Empfang ' + wert }), code)); await nav('start'); await nav('ordner'); await ruhe();
      await p.evaluate(() => { for (let e = document.getElementById('kwImport'); e; e = e.parentElement && e.parentElement.closest('details')) e.open = true; }); await p.setInputFiles('#kwDateiEin', { name: 'x.solo', mimeType: 'text/plain', buffer: Buffer.from(datei) }); await p.fill('#kwImpPin', code); await p.locator('#kwImpPin').press('Enter'); await p.waitForSelector('#kwImpSpeichern');
      if (zuerst) await ganz('#kwImpOrt', 'empfang-' + wert, [zuerst]); else ck(wo + 'Empfang ' + wert + ': kein Hinweis vorher', !(await p.locator('#kwImpOrt').count())); await p.click('#kwImpSpeichern'); await p.waitForSelector('#kwImpOk'); if (danach) await ganz('#kwImpOkOrt', 'danach-' + wert, [danach]);
    };
    const JA = 'Die Anschrift darf der andere Elternteil nicht erfahren. Nicht in Schreiben zu Unterhaltsvorschuss und Bildung und Teilhabe nennen.', OFFEN = 'Noch nicht geklärt: Muss der Wohnort vor dem anderen Elternteil geheim bleiben? Bis dahin nicht in Schreiben zu Unterhaltsvorschuss und Bildung und Teilhabe nennen.';
    await empfang('ja', JA, JA); await empfang('offen', OFFEN, OFFEN); ck(wo + 'eigener Vorgang steht noch auf „Ja“', OG.ja(await akte())); await empfang('nein', '', 'Die Beratungsstelle hat eingetragen: Wohnort muss nicht geheim bleiben. Stimmt das?');
    ck(wo + 'keine Skriptfehler', !err.length, err); await ctx.close();
  }
  await b.close(); srv.close(); console.log((fehler ? 'FEHLER' : 'OK') + ' [og-sprache]: ' + (n - fehler) + '/' + n + ' Prüfungen'); process.exit(fehler ? 1 : 0);
})().catch((e) => { console.log('FAIL [og-sprache] Abbruch: ' + (e && e.stack)); process.exit(1); });
