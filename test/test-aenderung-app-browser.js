// „Das ändert sich für dich“ (src/aenderung-app.js, Auftrag David 25.12.2026), Marke [aend-app]. Echter Browser (Chromium), SoLo Start.
//  - Merken beim Stand „abgeschickt“/„Bescheid da“, Betrag nur aus dem geprüften Bescheid mit demselben Datum und derselben Person; „Bekommst du schon etwas davon?“ einmal
//  - Karte nur bei einem Ergebnis (Startseite, „Meine Anträge“), Seite mit Grund, je Leistung genau ein Knopf, Rückfragen, Wegklicken gilt genau für diese Änderung
//  - nicht berechenbar: nie „Unverändert“, nur „Melde die Änderung sofort“; zwei offene Anträge: Frage, zu welchem der Bescheid gehört
//  - Vorgang wechseln, löschen, sperren (PIN), Weitergabe: nichts vom anderen Vorgang, Merker gehen nie mit; Zurück führt zu „Meine Anträge“
//  - Darstellung 360/390/1280 px, Schrift 200 %, Arabisch; mit BILDER=<Ordner> Bildschirmfotos
'use strict';
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const DATEI = path.join(__dirname, '..', 'dist', 'solo-start.html'), W = require('../src/weitergabe.js');
let n = 0, fehler = 0;
const ck = (name, ok, info) => { n++; if (!ok) { fehler++; console.log('FAIL [aend-app] ' + name + (info === undefined ? '' : ' -> ' + JSON.stringify(info).slice(0, 700))); } };
const CHECK = { adults: 1, kids: 1, kidsU6: 0, kids14: 0, kidsAlter: true, young: 0, ek1Art: 'lohn', art1: 'lohn', brutto: 2000, netto: 1500, ek1Brutto: 2000, ek1Netto: 1500, miete: 480, vermoegen: 1000, unterhalt: 300, gebJahr: 1990, bezug: {}, plz: '80331', bundesland: 'BY', mietstufe: 6 };
const mit = (o) => Object.assign({}, CHECK, o);

(async () => {
  if (!fs.existsSync(DATEI)) { console.log('FAIL [aend-app] dist/solo-start.html fehlt (npm run build:web:start)'); process.exit(1); }
  const srv = require('http').createServer((q, r) => { r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); r.end(fs.readFileSync(DATEI)); });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const URL0 = 'http://127.0.0.1:' + srv.address().port + '/';
  const b = await chromium.launch(process.env.CHROME_PFAD ? { executablePath: process.env.CHROME_PFAD } : {});
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'de-DE' });
  await ctx.addInitScript(() => { window.__SOLO_TEST__ = true; try { localStorage.setItem('lotse.ack', '1'); localStorage.setItem('lotse.checkWeg', 'alles'); } catch (e) { /* ohne Speicher */ } });
  await ctx.route((u) => u.hostname !== '127.0.0.1' && /^https?:$/.test(u.protocol), (r) => r.abort());
  const p = await ctx.newPage(), err = []; p.on('pageerror', (e) => err.push(e.message)); p.setDefaultTimeout(15000); await p.clock.setFixedTime(new Date('2026-12-25T12:00:00')); // fester Tag, sonst kippen Werte und Fristen
  const start = async () => { await p.goto('about:blank'); await p.goto(URL0); await p.waitForFunction(() => window.__solo && window.__solo.set && window.__solo.vgListe().length); };
  const ruhe = () => p.evaluate(() => window.__solo.fertig());
  const da = (x) => p.waitForFunction((y) => window.__solo.aktiv() === y, x).then(ruhe);
  const anlegen = (x) => p.evaluate((y) => window.__solo.vgAnlegen(y), x).then(() => da(x));
  const oeffne = (x) => p.evaluate((y) => window.__solo.vgOeffnen(window.__solo.vgListe().find((v) => v.name === y).id), x).then(() => da(x));
  const check = (s) => p.evaluate((x) => { window.__solo.set(x); window.__solo.speichern(); }, s).then(ruhe);
  const nav = async (a) => { await p.click('#appnav [data-ansicht="' + a + '"]'); };
  const antraege = () => p.evaluate(() => window.__solo.unterseite('ordner', 'antraege'));
  const seite = async () => { await antraege(); await p.click('#aendAntraege'); };
  const daten = () => p.evaluate(() => JSON.parse(JSON.stringify(window.Antraege.daten())));
  const T = (sel) => p.locator(sel).evaluateAll((l) => l.filter((e) => e.getClientRects().length).map((e) => e.textContent).join('\n'));
  const vis = (sel) => p.locator(sel).evaluateAll((l) => l.filter((e) => e.getClientRects().length).length);
  // Stand in „Meine Anträge“ setzen, wie es jemand tut
  const stand = async (id, s, tag) => {
    await antraege(); if (!(await vis('#ant-' + id))) { await p.evaluate((x) => { const d = [...document.querySelectorAll('#antListe details')]; d.forEach((e) => { e.open = true; }); return x; }, id); }
    await p.click('#ant-' + id + ' .ant-aendern-btn'); await p.check('#antS-' + id + '-' + s); if (tag) await p.fill('#antDatum-' + id, tag); await p.click('#ant-' + id + ' form button[type=submit]'); await ruhe();
  };
  const masse = async (wo, foto) => {
    const m = await p.evaluate(() => { const r = [...document.querySelectorAll('#ordnerAenderung button, #antListe .aend-karte, #antListe .aend-schon button, #antListe .aend-zusatz button, #aendStart')].filter((e) => e.getClientRects().length).map((e) => { const x = e.getBoundingClientRect(); return { t: e.textContent.trim().slice(0, 30), h: x.height, l: x.left, r: x.right, link: e.classList.contains('linkbtn') }; });
      return { breit: document.documentElement.scrollWidth - innerWidth, klein: r.filter((x) => x.h < (x.link ? 24 : 43.5)).map((x) => [x.t, x.h]), raus: r.filter((x) => x.l < -1 || x.r > innerWidth + 1).map((x) => x.t) }; });
    ck('Darstellung ' + wo, m.breit <= 0 && !m.klein.length && !m.raus.length, m);
    if (process.env.BILDER && foto) { fs.mkdirSync(process.env.BILDER, { recursive: true }); const g = p.viewportSize(), hoch = await p.evaluate(() => document.documentElement.scrollHeight); await p.setViewportSize({ width: g.width, height: Math.max(g.height, hoch) }); await p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))); await p.screenshot({ path: path.join(process.env.BILDER, 'aenderung-' + foto + '.png') }); await p.setViewportSize(g); }
  };

  await start(); await anlegen('Fall A'); await check(CHECK);
  // ----- Freiwillige Frage, einmal -----
  await antraege(); ck('Frage „Bekommst du schon etwas davon?“ da', (await vis('.aend-schon-d summary')) === 1 && !(await p.evaluate(() => document.querySelector('.aend-schon-d').open))); await p.click('.aend-schon-d summary'); ck('ohne Ergebnis keine Karte', !(await vis('.aend-karte'))); await masse('Frage', 'frage-handy');
  await p.check('#aendSchon input[value=kindergeld]'); await p.click('#aendSchon button[type=submit]'); await ruhe();
  { const d = await daten(); ck('Kindergeld gemerkt als bewilligt', d.a.kindergeld && d.a.kindergeld.s === 'bescheid' && d.a.kindergeld.merk.stand === 'bewilligt', d.a.kindergeld); ck('nur das Angekreuzte', Object.keys(d.a).length === 1, Object.keys(d.a)); ck('Frage kommt nicht wieder', !(await vis('.aend-schon-d'))); }
  // ----- Merken beim Abschicken -----
  await stand('wohngeld', 'ab', '2026-12-24'); await stand('kiz', 'ab');
  { const d = await daten(); ck('abgeschickt: Stand gemerkt', d.a.wohngeld.merk && d.a.wohngeld.merk.stand === 'abgeschickt' && d.a.kiz.merk, d.a.wohngeld); ck('weiter keine Karte', !(await vis('.aend-karte'))); await nav('start'); ck('Startseite ohne Karte', !(await vis('#aendStart'))); }
  const T1 = await p.evaluate(() => JSON.stringify(window.Antraege.daten().a.wohngeld.merk));
  await check(mit({ miete: 710 }));
  await nav('ordner'); await nav('start'); ck('Karte auf der Startseite', (await vis('#aendStart')) === 1, await T('#v-start')); await masse('Startseite', 'start-handy');
  await stand('wohngeld', 'ab', '2026-12-01'); ck('Datum berichtigt: gemerkter Stand bleibt', T1 === await p.evaluate(() => JSON.stringify(window.Antraege.daten().a.wohngeld.merk)));
  ck('Karte auch in „Meine Anträge“', (await vis('#aendAntraege')) === 1); await masse('Meine Anträge', 'antraege-handy');
  await nav('start'); await p.click('#aendStart'); const txt = await T('#aendInhalt'); 
  ck('Seite offen, Fokus gesetzt', await p.isVisible('#ordnerAenderung') && !(await p.isVisible('#ordnerAntraege')));
  ck('Grund alt → neu', /480 €/.test(txt) && /710 €/.test(txt), txt); ck('je Leistung genau ein Knopf', await p.locator('.aend-e').evaluateAll((l) => l.length > 0 && l.every((e) => e.querySelectorAll('.aend-knopf').length === 1)));
  ck('Unverändertes in einer Zeile', /Bei Kindergeld ändert sich nichts\./.test(txt) && !(await vis('#aend-kindergeld')), txt); ck('nie feste Zusage', !/bekommst du mehr|steht dir zu|lohnt sich/i.test(txt), txt); ck('Entscheiden muss das Amt', /Entscheiden muss das Amt/.test(txt));
  await masse('Seite', 'seite-handy');
  // ----- Zurück -----
  await p.locator('#ordnerAenderung .us-zurueck').first().click(); ck('Zurück führt zu „Meine Anträge“', await p.isVisible('#ordnerAntraege')); await p.locator('#ordnerAntraege .us-zurueck').first().click(); ck('noch einmal Zurück: Übersicht', !(await p.isVisible('#ordnerAntraege')) && !(await p.isVisible('#ordnerAenderung')));
  // ----- Brief -----
  await seite(); const mk = p.locator('.aend-e:has(.aend-knopf[aria-expanded])').first();
  ck('mindestens ein „Änderung melden“', await mk.count() > 0, txt);
  if (await mk.count()) { await mk.locator('.aend-knopf').click(); const br = await p.inputValue('#aendBrief'); ck('Brief: Änderung, Lücken, keine Zusage', /Warmmiete: bisher 480 €, jetzt 710 €/.test(br) && /Mit freundlichen Grüßen/.test(br) && !/undefined|null|NaN|____/.test(br), br); await masse('Brief', 'brief-handy');
    await p.fill('#aendBrief', br + '\nEigener Satz'); await p.locator('.aend-frage .aend-nein').first().click(); await ruhe(); ck('eigener Text im Brief übersteht das Neuzeichnen', /Eigener Satz/.test(await p.inputValue('#aendBrief'))); }
  // ----- PC -----
  await p.setViewportSize({ width: 1280, height: 900 }); await masse('PC Seite', 'seite-pc'); await nav('start'); await masse('PC Startseite', 'start-pc'); await antraege(); await masse('PC Anträge', 'antraege-pc'); await p.setViewportSize({ width: 360, height: 740 }); await seite(); await masse('360 px'); 
  await p.evaluate(() => { document.documentElement.style.fontSize = '200%'; }); await masse('360 px, Schrift 200 %'); await p.evaluate(() => { document.documentElement.style.fontSize = ''; }); await p.setViewportSize({ width: 390, height: 844 });
  // ----- Andere Sprache -----
  await p.evaluate(() => window.__solo.lang('ar')); await p.waitForFunction(() => document.documentElement.dir === 'rtl'); await seite(); ck('Arabisch: übersetzter Hinweis, Text als Deutsch ausgezeichnet', (await vis('.aend-nurde')) === 1 && !/The forms|Formulare/.test(await T('.aend-nurde')) && await p.locator('#aendInhalt .aend').getAttribute('lang') === 'de' && await p.locator('#aendInhalt .aend').getAttribute('dir') === 'ltr', await T('.aend-nurde')); await masse('Arabisch', 'seite-arabisch'); await p.evaluate(() => window.__solo.lang('de')); await p.waitForFunction(() => document.documentElement.dir !== 'rtl');
  // ----- Antrag vorbereiten -----
  await p.evaluate(() => { window.Antraege.aendern((d) => { d.a.wohngeld.merk.stand = 'bewilligt'; }); }); await ruhe(); await seite(); await masse('Seite mit Antrag', 'antrag-handy'); await p.setViewportSize({ width: 1280, height: 900 }); await masse('PC mit Antrag', 'antrag-pc'); await p.setViewportSize({ width: 390, height: 844 });
  { const x = await T('#aend-wohngeld'); ck('Wohngeld bewilligt, Miete höher: neuer Antrag, melden nur als Satz', /Könnte höher sein/.test(x) && /Antrag vorbereiten/.test(x) && /Deine Daten sind schon drin/.test(x), x); }
  if (await vis('.aend-e .aend-knopf.primary')) { await p.locator('.aend-e .aend-knopf.primary').first().click(); await p.waitForSelector('#aw .aw h2, #mappe', { state: 'visible' }).catch(() => {}); ck('„Antrag vorbereiten“ öffnet den Antragsweg', await vis('#aw .aw h2') === 1 || await vis('#mappe') === 1); } else ck('Knopf „Antrag vorbereiten“ kommt vor', false, txt);
  // ----- Wegklicken -----
  await start(); await seite(); await p.click('.aend-weg'); await ruhe(); ck('weggeklickt: „Meine Anträge“ ohne Karte', await p.isVisible('#ordnerAntraege') && !(await vis('.aend-karte'))); await nav('start'); ck('weggeklickt: Startseite ohne Karte', !(await vis('#aendStart')));
  await start(); await nav('start'); ck('bleibt nach Neustart weg', !(await vis('#aendStart'))); { const d = await daten(); ck('Merker ohne Beträge', d.x.w.length > 0 && d.x.w.every((x) => /^[0-9a-f]{8}$/.test(x)), d.x); }
  await check(mit({ miete: 760 })); await nav('ordner'); await nav('start'); ck('neue Änderung: Karte wieder da', (await vis('#aendStart')) === 1);
  await seite(); await p.click('.aend-weg'); await ruhe(); await p.locator('#antMsg button').click(); await ruhe(); ck('Rückgängig holt die Karte zurück', (await vis('#aendAntraege')) === 1);
  // ----- Rückfrage Umzug -----
  await check(mit({ plz: '91054', mietstufe: 4, miete: 480 })); await seite(); const vorU = await T('#aendInhalt'); ck('anderer Ort: Umzug steht fest, keine Frage', /Umzug/.test(vorU) && /Du bist umgezogen/.test(vorU) && !/Bist du umgezogen/.test(vorU), vorU);
  await check(mit({ miete: 640 })); await seite(); { const vorU = await T('#aendInhalt'); ck('andere Miete: fragt „Bist du umgezogen?“', /Bist du umgezogen\?/.test(vorU), vorU); await masse('Rückfrage', 'rueckfrage-handy');
    await p.locator('.aend-frage:has-text("umgezogen") .aend-nein').click(); await ruhe(); const nN = await T('#aendInhalt'); ck('Antwort Nein: Frage weg, kein Umzug', !/umgezogen/i.test(nN), nN); await check(mit({ miete: 650 })); await seite(); ck('andere Miete als bei der Antwort: fragt wieder', /Bist du umgezogen\?/.test(await T('#aendInhalt')));
    await p.locator('.aend-frage:has-text("umgezogen") .aend-ja').click(); await ruhe(); const nU = await T('#aendInhalt'); ck('Antwort Ja: Frage weg, Umzug berücksichtigt', !/umgezogen\?/.test(nU) && nU !== vorU, nU); await start(); await seite(); ck('Antwort bleibt gespeichert', !/umgezogen\?/.test(await T('#aendInhalt'))); }
  // ----- Dieselben Kinder -----
  await check(mit({ kids: 1, kidsU6: 1 })); await seite(); { const x = await T('#aendInhalt'); if (/dieselben Kinder/.test(x)) { await p.locator('.aend-frage:has-text("Kinder") .aend-nein').click(); await ruhe(); ck('Kinder-Frage beantwortet', !/noch dieselben Kinder/.test(await T('#aendInhalt'))); } else ck('fragt nach denselben Kindern', false, x); }
  // ----- Nicht berechenbar -----
  await check(CHECK); await p.evaluate((x) => window.Antraege.aendern((d) => { d.a.ggeld = { s: 'ab', ab: '2026-12-10', merk: Aenderung.merken({ angaben: x }, 'ggeld', '2026-12-10', 'abgeschickt') }; }), CHECK); await ruhe(); await check(mit({ brutto: 1900, netto: 1450, ek1Brutto: 1900, ek1Netto: 1450 })); await seite();
  { const x = await T('#aend-ggeld'); ck('nicht berechenbar: nur „Melde die Änderung sofort“', /nicht berechnen/.test(x) && /Melde die Änderung sofort\./.test(x) && !/Unverändert|Vielleicht|ändert sich nichts/.test(x) && (await vis('#aend-ggeld .aend-knopf')) === 1, x); ck('nicht in der Zeile „ändert sich nichts“', !/Bei [^.]*Grundsicherung[^.]*ändert sich nichts/.test(await T('#aendInhalt'))); await masse('nicht berechenbar', 'nicht-berechenbar-handy'); }
  await p.evaluate(() => window.Antraege.aendern((d) => { delete d.a.ggeld; })); await ruhe();
  // ----- Bescheid da -----
  await check(CHECK); await stand('kiz', 'bescheid', '2026-12-25'); ck('fragt, ob bewilligt', /Hat das Amt .* bewilligt\?/.test(await T('#ant-kiz .aend-zusatz')), await T('#ant-kiz')); await masse('Bescheid-Frage', 'bescheid-handy');
  await p.evaluate(() => { document.getElementById('kz-b-kiz').value = '210'; document.getElementById('kz-datum').value = window.Antraege.daten().a.kiz.bescheid; }); await p.click('#ant-kiz .aend-ja'); await ruhe();
  { const d = await daten(); ck('Betrag aus dem geprüften Bescheid', d.a.kiz.merk.stand === 'bewilligt' && d.a.kiz.merk.betrag === 210, d.a.kiz.merk); ck('Frage danach weg', !(await vis('#ant-kiz .aend-zusatz'))); }
  await p.evaluate(() => window.Antraege.aendern((d) => { d.a.wohngeld.merk.stand = 'abgeschickt'; })); await ruhe();
  await stand('wohngeld', 'bescheid'); await p.evaluate(() => { document.getElementById('wg-b-wg').value = '333'; document.getElementById('wg-datum').value = '2020-01-01'; }); await p.click('#ant-wohngeld .aend-ja'); await ruhe(); { const d = await daten(); ck('anderer Bescheid (Datum passt nicht): kein Betrag', d.a.wohngeld.merk.stand === 'bewilligt' && !d.a.wohngeld.merk.betrag, d.a.wohngeld.merk); }
  // Bescheid einer anderen Person: Betrag nie übernehmen
  await p.evaluate(() => window.Antraege.aendern((d) => { d.a.wohngeld.merk.stand = 'abgeschickt'; })); await ruhe(); await stand('wohngeld', 'bescheid', '2026-12-25'); await p.evaluate(() => { document.getElementById('wg-b-wg').value = '333'; document.getElementById('wg-datum').value = '2026-12-25'; window.__fremdAlt = window.PruefpaketLesen.fremd; window.PruefpaketLesen.fremd = (a) => a === 'wg'; }); await p.click('#ant-wohngeld .aend-ja'); await ruhe(); await p.evaluate(() => { window.PruefpaketLesen.fremd = window.__fremdAlt; }); { const d = await daten(); ck('Bescheid einer anderen Person: kein Betrag', d.a.wohngeld.merk.stand === 'bewilligt' && !d.a.wohngeld.merk.betrag, d.a.wohngeld.merk); }
  // Zweiter Antrag bei laufender Leistung, dann noch ein Bescheid
  await check(mit({ miete: 710 })); await stand('wohngeld', 'ab'); { const d = await daten(); ck('zweiter Antrag steht neben der Bewilligung', d.a.wohngeld.merk.stand === 'bewilligt' && d.a.wohngeld.merkNeu && d.a.wohngeld.merkNeu.stand === 'abgeschickt', d.a.wohngeld); }
  await stand('wohngeld', 'bescheid'); await p.click('#ant-wohngeld .aend-nein'); await ruhe(); { const d = await daten(); ck('neuer Antrag abgelehnt, alte Bewilligung bleibt, keine Frage mehr', d.a.wohngeld.merk.stand === 'bewilligt' && !(await vis('#ant-wohngeld .aend-zusatz')), d.a.wohngeld); }
  // Zwei offene Anträge: nie raten, zu welchem der Bescheid gehört
  for (const [knopf, bleibt] of [['.aend-ja', 'alt'], ['.aend-nein', 'neu']]) {
    await p.evaluate((SST) => window.Antraege.aendern((d) => { d.a.wohngeld = { s: 'ab', ab: '2026-12-01', merk: Aenderung.merken({ angaben: Object.assign({}, SST, { miete: 480 }) }, 'wohngeld', '2026-12-01', 'abgeschickt'), merkNeu: Aenderung.merken({ angaben: SST }, 'wohngeld', '2026-12-20', 'abgeschickt') }; }), mit({ miete: 710 })); await ruhe();
    await stand('wohngeld', 'bescheid'); await p.click('#ant-wohngeld .aend-ja'); ck('unklar: fragt, zu welchem Antrag der Bescheid gehört', /Gehört der Bescheid zu deinem Antrag vom 20\.12\.2026\?/.test(await T('#ant-wohngeld .aend-zusatz')), await T('#ant-wohngeld')); { const d = await daten(); ck('unklar: vor der Antwort nichts geändert', d.a.wohngeld.merk.stand === 'abgeschickt' && d.a.wohngeld.merkNeu.stand === 'abgeschickt', d.a.wohngeld); } await masse('Frage welcher Antrag', 'welcher-antrag-handy');
    await p.click('#ant-wohngeld ' + knopf); await ruhe(); const w = (await daten()).a.wohngeld, je = [w.merk, w.merkNeu].filter(Boolean), bew = je.find((m) => m.stand === 'bewilligt'), offen = je.find((m) => m.stand === 'abgeschickt'); ck('Bescheid beim richtigen Antrag, der andere bleibt offen (' + bleibt + ')', !!bew && !!offen && bew.tag === (bleibt === 'alt' ? '2026-12-20' : '2026-12-01'), w);
  }
  // ----- Vorgangswechsel -----
  await seite(); await anlegen('Fall B'); await antraege(); ck('neuer Vorgang: keine Karte, kein Brief', !(await vis('.aend-karte')) && !/710|480/.test(await T('#ordnerAntraege'))); await p.evaluate(() => window.__solo.unterseite('ordner', 'aenderung')); ck('Seite im neuen Vorgang leer', !/710|480|Wohngeld/.test(await T('#aendInhalt')), await T('#aendInhalt'));
  ck('Fall B ohne Merker', await p.evaluate(() => { const d = window.Antraege.daten(); return !d || !Object.keys(d.a).length; })); await oeffne('Fall A'); await antraege(); ck('zurück in Fall A: Karte da', (await vis('#aendAntraege')) === 1);
  // ----- Weitergabe -----
  { const roh = await p.evaluate(() => JSON.stringify(window.Antraege.daten())), dt = { 'lotse.antraege': roh }, v = W.vorgangBauen(dt, {}, { name: 'X', datum: '2026-12-25', von: 'r', l: 'de' }), t = JSON.stringify(v); ck('Weitergabe ohne gemerkten Stand und ohne Merker', !!v && /wohngeld/.test(t) && !/merk|\\"x\\"|\\"w\\"/.test(t), t); ck('Weitergabe bietet „Meine Anträge“ trotz Merkern an', W.vorgangTeile(dt).some((x) => x.id === 'antraege' && x.ok), W.vorgangTeile(dt)); }
  // ----- Löschen -----
  await anlegen('Fall C'); await check(CHECK); await stand('wohngeld', 'ab'); await check(mit({ miete: 700 })); await p.evaluate(() => window.__solo.loeschen && window.__solo.loeschen()); await p.waitForFunction(() => window.__solo.aktiv() !== 'Fall C').catch(() => {}); await ruhe().catch(() => 0);
  ck('nach dem Löschen nichts mehr da', !(await vis('.aend-karte')) && await p.evaluate(() => { const d = window.Antraege.daten(); return !d || !d.a.wohngeld; }), await p.evaluate(() => window.Antraege.daten()));
  // ----- Sperre mit PIN -----
  await oeffne('Fall A'); await check(mit({ miete: 725 })); await seite(); await p.evaluate(() => window.__solo.pinSetzen('482913')); await ruhe(); await p.evaluate(() => window.__solo.sperren());
  await p.waitForFunction(() => !document.querySelector('.aend-e')).catch(() => {}); ck('gesperrt: nichts von der Änderung auf der Seite', !(await vis('.aend-karte, .aend-e, .aend-grund')) && !/725 €/.test(await p.evaluate(() => { const c = document.body.cloneNode(true); c.querySelectorAll('script,style').forEach((e) => e.remove()); return c.textContent; })), await T('#aendInhalt'));
  ck('gesperrt: gemerkter Stand nicht lesbar abgelegt', await p.evaluate(() => !/"merk"|umgezogen/.test(JSON.stringify(Object.assign({}, localStorage)))));
  ck('keine Skriptfehler', !err.length, err);
  await b.close(); srv.close(); console.log(fehler ? fehler + ' von ' + n + ' Prüfungen FEHLGESCHLAGEN (aend-app)' : 'Das ändert sich für dich (App): alle ' + n + ' Prüfungen bestanden'); process.exit(fehler ? 1 : 0);
})().catch((e) => { console.log('FAIL [aend-app] Abbruch: ' + e.stack); process.exit(1); });
