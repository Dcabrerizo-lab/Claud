// Antragsmappe in der App-Sprache [mappe-sprache] (Auftrag 26.12.2026): In keiner Mappe bleibt auf dem Bildschirm ein deutscher Hinweissatz übrig.
// Echter Browser, Arabisch und Türkisch, verschiedene Haushalte und jedes Bundesland mit eigenem Satz: alles aufgeklappt, jeder sichtbare Text geprüft. Deutsch bleiben nur: Schreiben ans Amt (.page),
// Eingabefelder und amtliche Namen (dahinter in Klammern die App-Sprache). Dazu: Sprachwechsel bei offener Mappe (hin, zurück, ohne Hänger), Schreiben bleiben deutsch.
// Aufruf: node test/test-mappe-sprache-browser.js (vorher UMFANG=start node scripts/build.js); SPRACHEN=ar,tr; BILDER=<Ordner>
'use strict';
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const SRC = path.join(__dirname, '..', 'src'), DATEI = path.join(__dirname, '..', 'dist', 'solo-start.html');
const NAMEN = Object.values(require(SRC + '/rules.js').NAMES).concat('Grundsicherung bei Erwerbsminderung').sort((x, y) => y.length - x.length); // amtliche Namen der Leistungen
let n = 0, fehler = 0; const ck = (t, ok, info) => { n++; if (!ok) { fehler++; console.log('FAIL [mappe-sprache] ' + t + (info === undefined ? '' : ' -> ' + JSON.stringify(info).slice(0, 1200))); } };
const B = { bezug: {}, plz: '90419', bundesland: 'BY', mietstufe: '3', gebJahr: 1990, vermoegen: 1000 };
const FAELLE = [
  ['Familie', { adults: 2, kids: 2, kidsU6: 1, kidsAlter: true, ek1Art: 'lohn', ek1Brutto: 2300, ek1Netto: 1700, ek2Art: 'lohn', ek2Brutto: 500, ek2Netto: 500, miete: 1000, heizkosten: 120 }],
  ['Allein mit Kind, kein Einkommen', { adults: 1, kids: 1, kids14: 1, kidsAlter: true, ek1Art: 'ohne', miete: 700, heizkosten: 90, unterhaltFehlt: true, schwanger: true, ernaehrung: true, aufenthalt: 'eu' }],
  ['Eigentum, erwachsenes Kind', { adults: 2, kids: 0, young: 1, ausbildung: 'kind', ek1Art: 'selbst', ek1Brutto: 1500, ek1Netto: 1300, ek2Art: 'ohne', wohnart: 'eigentum', miete: 600, heizkosten: 100, bundesland: 'HE', plz: '60311' }],
  ['Rente', { adults: 1, kids: 0, ek1Art: 'rente', ek1Brutto: 600, ek1Netto: 550, miete: 500, heizkosten: 80, gebJahr: 1950, gdb: '50', mzG: true }],
  ['Lange krank', { adults: 1, kids: 0, ek1Art: 'rente', ek1Brutto: 500, ek1Netto: 450, miete: 450, heizkosten: 60, gebJahr: 1970, emStd: 'unter3', pflegegrad: '2' }],
  ['Kind mit Behinderung', { adults: 2, kids: 0, bhPerson: 'erwVor25', gdb: '80', ek1Art: 'lohn', ek1Brutto: 1800, ek1Netto: 1400, ek2Art: 'ohne', miete: 700, heizkosten: 80, pflegegrad: '3' }]
].concat([['HH', '20095'], ['BW', '70173'], ['BE', '10115'], ['BB', '14467'], ['HB', '28195'], ['RP', '55116'], ['SL', '66111'], ['NW', '50667']].map(([l, plz]) => ['Wohnung in ' + l, { adults: 1, kids: 1, kidsU6: 1, kidsAlter: true, ek1Art: 'lohn', ek1Brutto: 1500, ek1Netto: 1200, miete: 600, heizkosten: 80, bundesland: l, plz }]));

(async () => {
  if (!fs.existsSync(DATEI)) { console.log('FAIL [mappe-sprache] dist/solo-start.html fehlt (npm run build:web:start)'); process.exit(1); }
  const srv = require('http').createServer((q, r) => { r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); r.end(fs.readFileSync(DATEI)); }); await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const b = await chromium.launch(process.env.CHROME_PFAD ? { executablePath: process.env.CHROME_PFAD } : {}), SPR = (process.env.SPRACHEN || 'ar,tr').split(',');
  for (const l of SPR) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'de-DE' }), T = JSON.parse(fs.readFileSync(SRC + '/lang/antragsweg/' + l + '.json', 'utf8')), gesehen = new Set();
    await ctx.addInitScript(() => { window.__SOLO_TEST__ = true; try { localStorage.setItem('lotse.ack', '1'); localStorage.setItem('lotse.checkWeg', 'alles'); } catch (e) { /* ohne Speicher */ } });
    await ctx.route((u) => u.hostname !== '127.0.0.1' && /^https?:$/.test(u.protocol), (r) => r.abort());
    const p = await ctx.newPage(), err = []; p.on('pageerror', (e) => err.push(e.message)); p.setDefaultTimeout(15000); await p.goto('http://127.0.0.1:' + srv.address().port + '/'); await p.waitForFunction(() => window.__solo && window.__solo.set && window.__solo.vgListe().length);
    const ruhe = () => p.evaluate(() => window.__solo.fertig()), sprache = async (x) => { await p.evaluate((y) => window.__solo.lang(y), x); await p.waitForFunction((y) => document.documentElement.lang === y, x); await ruhe(); };
    // Was steht deutsch auf dem Bildschirm? Alles aufgeklappt; .fertig = alle .mappe-spr in der richtigen Sprache
    const lies = async (x) => { await p.waitForFunction((y) => [...document.querySelectorAll('#mappe .mappe-spr')].every((e) => e.lang === y), x, { timeout: 8000 }).catch(() => {});
      return p.evaluate((NAMEN) => { const m = document.getElementById('mappe'); m.querySelectorAll('details').forEach((d) => { d.open = true; }); const l = [], w = document.createTreeWalker(m, 4); let k;
        while ((k = w.nextNode())) { const t = k.nodeValue.replace(/\s+/g, ' ').trim(), e = k.parentElement; if (!t || !e.getClientRects().length || e.closest('.page, textarea, script, style, .ant-an:not(.fehlt)')) continue; /* .ant-an: Name der Stelle */ const de = e.closest('[lang]'); l.push({ t, o: NAMEN.reduce((x, y) => x.split(y).join(''), t), de: de.lang, name: !!e.closest('h4, .check'), spr: !!e.closest('.mappe-spr') }); }
        return { l, falsch: [...m.querySelectorAll('.mappe-spr')].filter((e) => e.lang !== document.documentElement.lang || e.dir !== document.documentElement.dir).map((e) => e.textContent.slice(0, 80)), n: m.querySelectorAll('.mappe-spr').length }; }, NAMEN); };
    const DE = /(^|[\s(„«])(und|oder|für|mit|der|die|das|den|dem|nicht|wenn|bei|beim|ab|ist|gibt|jede|jedes|deiner|alle|aller)(?=[\s,;:.)]|$)/;
    const STELLEN = /\([^()]*\)|„[^“”]*[“”]|«[^»]*»|Bundeszentralamt für Steuern|Ministerium für [\p{L}, ]+|Senatorin für [\p{L}, ]+/gu, deutsch = (r) => r.l.filter((x) => !(x.name && x.de === 'de' && !x.spr) && (x.de === 'de' || DE.test(x.o.replace(STELLEN, '')))).map((x) => x.t);
    await sprache(l);
    for (const [name, st] of FAELLE) {
      await p.evaluate((x) => { const m = document.getElementById('mappe'); if (!m.hidden) document.getElementById('mappeClose').click(); window.__solo.set(x); window.__solo.speichern(); }, Object.assign({}, B, st)); await ruhe(); await p.click('#appnav [data-ansicht="start"]'); await p.click('#goLeistungen');
      const da = await p.evaluate(() => { const k = document.querySelector('#cards [data-antrag]'); if (!k) return false; k.click(); document.querySelectorAll('#pick [data-pick]').forEach((x) => { if (!x.checked) { x.checked = true; x.dispatchEvent(new Event('change', { bubbles: true })); } }); return true; }); ck(l + ' ' + name + ': Mappe da', da); if (!da) continue;
      const r = await lies(l); ck(l + ' ' + name + ': Hinweise in der App-Sprache', r.n > 0 && !r.falsch.length, [r.n, r.falsch]); const de = deutsch(r); ck(l + ' ' + name + ': kein deutscher Satz übrig', !de.length, de); r.l.forEach((x) => gesehen.add(x.t));
      const leer = await p.evaluate(() => [...document.querySelectorAll('#mappe a.btn')].filter((e) => { const c = getComputedStyle(e); return e.getClientRects().length && (/, 0\)$/.test(c.backgroundColor) || c.backgroundColor === 'transparent') && c.color === 'rgb(255, 255, 255)'; }).map((e) => e.textContent)); ck(l + ' ' + name + ': kein Knopf mit unsichtbarer Schrift', !leer.length, leer);
      if (process.env.BILDER && name === 'Familie') { fs.mkdirSync(process.env.BILDER, { recursive: true }); await p.locator('#aufAntraege').screenshot({ path: path.join(process.env.BILDER, l + '-mappe.png') }); }
    }
    const FRIST = ['Kindergeld gibt es rückwirkend nur für 6 Monate: Antrag bald stellen', 'Kinderzuschlag gibt es erst ab dem Monat des Antrags und jeweils für 6 Monate: früh stellen', 'Wohngeld gibt es ab dem Monat des Antrags: früh stellen, Unterlagen können nachgereicht werden', 'Der Antrag ist an keine Form gebunden: online (am einfachsten), persönlich, telefonisch oder schriftlich. Das Geld gibt es ab dem Ersten des Monats, in dem der Antrag eingeht'];
    ck(l + ': alle Sätze mit Fristen standen übersetzt da', FRIST.every((x) => gesehen.has(T[x])), FRIST.filter((x) => !gesehen.has(T[x])));
    // Sprachwechsel bei offener Mappe: andere Fremdsprache, Deutsch, zurück. Die App bleibt bedienbar
    for (const x of [l === 'tr' ? 'ar' : 'tr', 'de', l]) { await sprache(x); const r = await lies(x), eins = r.l.filter((y) => y.spr).map((y) => y.t); ck(l + ' → ' + x + ': Hinweise wechseln mit', r.n > 0 && !r.falsch.length && (x === 'de' ? eins.some((t) => /^Wohngeld gibt es ab dem Monat/.test(t)) : !deutsch(r).length), [r.falsch, x === 'de' ? eins.slice(0, 3) : deutsch(r)]); }
    ck(l + ': Schreiben ans Amt deutsch', await p.evaluate(() => { const b = [...document.querySelectorAll('#mappeBody pre')]; return b.length > 0 && b.some((e) => /Sehr geehrte Damen und Herren|Angabenblatt zu meinem Antrag/.test(e.textContent)); })); ck(l + ': keine Skriptfehler', !err.length, err); await ctx.close();
  }
  await b.close(); srv.close(); console.log((fehler ? 'FEHLER' : 'OK') + ' [mappe-sprache]: ' + (n - fehler) + '/' + n + ' Prüfungen'); process.exit(fehler ? 1 : 0);
})().catch((e) => { console.log('FAIL [mappe-sprache] Abbruch: ' + (e && e.stack)); process.exit(1); });
