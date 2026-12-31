// Antragsweg in der Sprache der Person und Lese-Blatt im echten Browser (SoLo Start), Marke [antrag-sprache].
//  - je Antrag: alle Fragen durchlaufen, jeden sichtbaren deutschen Text mitnehmen; für jede vollständige Sprachdatei muss er eine Übersetzung finden
//  - Arabisch (von rechts nach links), Englisch: Schluss-Bildschirm und Lese-Blatt zweisprachig, „nicht abgeben“, Unterschrift, Stelle; Konto und Nummern nie; Sprache wechseln, Drucken, Zurück
//  - Namen und Eingaben bleiben, Eintrag im Antrag (Akte) bleibt deutsch; kein seitliches Scrollen (390 und 1280 px), keine Skriptfehler
// NUR=kindergeld,wohngeld  START=<Zufallszahl>  BILDER=<Ordner>
'use strict';
const fs = require('fs'), path = require('path'), { fahre } = require('./antraege-fahrer.js'), AS = require('../src/antrag-sprache.js'), { alle } = require('../tools/antrag-texte.js');
const ROOT = path.join(__dirname, '..'), DATEI = path.join(ROOT, 'dist', 'solo-start.html'), START = +(process.env.START || 1);
let n = 0, rot = 0;
let ohneVordruck = 0; const seiteAntrag = new Set();
const ck = (t, ok, info) => { n++; if (!ok) { rot++; console.log('FAIL [antrag-sprache] ' + t + (info === undefined ? '' : ' -> ' + JSON.stringify(info).slice(0, +process.env.LANG_AUS || 900))); } };
const { chromium } = require('playwright');
const KIND = [{ vor: 'Mira', nach: 'Beispiel', geb: '04.05.1990' }, { vor: 'Leo', nach: 'Beispiel', geb: '14.03.2018' }], BABY = [KIND[0], { vor: 'Mia', nach: 'Beispiel', geb: '02.11.2026' }];
const ALT = [{ vor: 'Gerda', nach: 'Beispiel', geb: '04.05.1950' }], JUNG = [{ vor: 'Ali', nach: 'Beispiel', geb: '04.05.2004' }];
const FAELLE = [['kindergeld', KIND, { beantragen: 'ja' }], ['kiz', KIND], ['wohngeld', KIND], ['wohngeld', KIND, { wohnArt: 'haus' }], ['elterngeld', BABY], ['wbs', KIND], ['rundfunk', KIND], ['gsa', ALT], ['uvg', BABY, { beantragen: 'ja' }], ['but', KIND, { beantragen: 'ja' }], ['wba', KIND],
  ['bafoeg', JUNG, { will: 'bafoeg' }], ['ausweis', ALT, { antrag: 'ja' }], ['pflege', ALT, { antrag: 'ja' }], ['alg1', JUNG], ['asylblg', JUNG, { staat: 'syrisch' }]];
// Check wie in test-antraege-einbau-browser.js: Kind laut Check, damit der Haushalt weitergeht
const CHECK = { adults: 1, kids: 1, ek1Art: 'lohn', ek1Brutto: 1900, ek1Netto: 1450, miete: 620, plz: '91054', bundesland: 'BY', mietstufe: '3', gebJahr: '1990', bezug: {} };
// Kein Fall für die Übersetzung: selbst Eingetragenes (auch zusammengesetzt, z. B. Straße mit Nummer) und amtliche Namen der Vordrucke
const AMTLICH = /^((Bayern: |Formblatt \d+ – )[^:]*|Anlage .*\(KiZ [^)]+\)( für .+)?)$/;
const eigenerText = (akte) => { const e = AS.eigene(akte), w = new Set((JSON.stringify(akte).match(/[\p{L}\d.-]+/gu) || [])); return { e, ist: (t) => !!e[t] || AMTLICH.test(t) || t.split(/[\s,]+/).every((x) => !x || w.has(x)) }; };
const VOLL = ['en', 'tr', 'ar', 'ru', 'uk', 'pl', 'ro', 'fr', 'fa', 'fa-AF', 'ps', 'so'].filter((l) => { const o = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/lang/antragsweg', l + '.json'), 'utf8')); AS.dazu(l, o); return [...alle().keys()].filter((d) => !o[d]).length <= 5; }); // einzelne Sätze dürfen bis zur Prüfung durch Muttersprachler deutsch bleiben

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
    const vg = (antworten || {}).wohnArt ? id + ' ' + antworten.wohnArt : id; await p.evaluate((x) => window.__solo.vgAnlegen(x), vg); await p.waitForFunction((x) => window.__solo.aktiv() === x, vg); await p.evaluate((x) => { window.__solo.set(x); window.__solo.speichern(); }, (antworten || {}).wohnArt ? Object.assign({}, CHECK, { wohnart: 'eigentum', miete: '', heizkosten: '' }) : personen === KIND ? CHECK : personen === BABY ? Object.assign({}, CHECK, { kidsU6: 1, baby: 'da', unterhaltFehlt: true }) : Object.assign({}, CHECK, { kids: 0 })); await ruhe(); await oeffne(id);
    const fest = Object.assign({ str: 'Musterweg', nr: '4', plz: '91054', ort: 'Erlangen', staat: 'deutsch', geburtsort: 'Fürth', familienstand: 'ledig', zuMir: 'leiblich' }, antworten);
    const r = await p.evaluate('(' + fahre.toString() + ')(' + JSON.stringify({ start: START, personen, antworten: fest, texte: true }) + ')'); ck(id + ': bis zum Schluss', !r.fehler.length && !!r.ende, r.fehler);
    const { e: eigen, ist } = eigenerText(await p.evaluate(() => window.__awCtx.akte)), fehlt = {};
    VOLL.forEach((l) => { const x = (r.texte || []).filter((t) => /[a-zäöüß]{3}/.test(t) && !ist(t) && AS.uebersetze(l, t, eigen) === null && !(l === 'so' && /zweieinhalb Jahre nicht versicherungspflichtig/.test(t))); if (x.length) fehlt[l] = x; });
    // Halb Übersetztes: In einem arabischen Satz stehen keine drei deutschen Wörter mit kleinem Anfang nebeneinander (außer in Klammern und Anführungszeichen)
    const halb = (r.texte || []).map((t) => [t, String(AS.uebersetze('ar', t, eigen) || '').replace(/\([^)]*\)|«[^»]*»|: Bitte beraten Sie mich\s?\.?/g, '')]).filter((x) => /[؀-ۿ]/.test(x[1]) && /(^|\s)[a-zäöüß]{2,} [A-Za-zÄÖÜäöüß]{2,} [a-zäöüß]{2,}/.test(x[1])); ck(id + ': nichts halb übersetzt', !halb.length, halb.slice(0, 5));
    ck(id + ': jeder sichtbare Text übersetzt', (r.texte || []).length > 30 && !Object.keys(fehlt).length, Object.keys(fehlt).slice(0, 2).map((l) => [l, fehlt[l].length, fehlt[l].slice(0, 12)]));
    if ((antworten || {}).wohnArt) ck(vg + ': Fragen zum Eigentum kamen vor', (r.texte || []).some((x) => /Zahlst du zurzeit einen Kredit|laufende Kosten für das Haus/.test(x)), (r.texte || []).slice(0, 40));
    console.log('  ' + vg + ': ' + (r.texte || []).length + ' Texte, ' + r.ende);
    await ruhe(); if (!r.ende) { await zu(); continue; }
    const vorher = await p.evaluate(() => JSON.stringify(window.__awCtx.akte)); await zu(); await sprache('ar'); await oeffne(id);
    // Der Antrag öffnet auf der Zusammenfassung oder der ersten offenen Seite; weiter bis zum Schluss, nichts mehr beantworten
    for (let i = 0; i < 12 && !/^schluss/.test(await p.evaluate(() => window.Antragsfragen.seite())); i++) await p.evaluate(() => { const w = document.querySelector('#aw .aw-weiter'); if (w) w.click(); });
    await p.waitForFunction(() => /[؀-ۿ]/.test((document.querySelector('#aw .aw h2') || {}).textContent || '')).catch(() => {});
    ck(id + ' Arabisch: letzte Seite übersetzt, von rechts nach links', await p.evaluate(() => { const x = document.querySelector('#aw .aw'); return x.dir === 'rtl' && x.lang === 'ar' && /[؀-ۿ]/.test(x.querySelector('h2').textContent); }), await p.evaluate(() => window.Antragsfragen.seite()));
    const los = p.locator('#aw .aw-lese-los'); if (!(await los.isVisible()) && !/vorbereitet/.test(r.ende)) { console.log('  Hinweis ' + id + ': unvollständig (' + r.ende + '), Lese-Blatt nicht geprüft'); await zu(); await sprache('de'); continue; } if (!(await los.isVisible())) { ck(id + ': Knopf „Lese-Blatt“ am Schluss', false, await p.evaluate(() => window.Antragsfragen.seite())); await zu(); await sprache('de'); continue; }
    await los.click(); await p.waitForSelector('#aw .aw-lese'); await bild(id + '-ar'); const t = await p.evaluate(() => { const x = document.querySelector('#aw .aw-lese'), q = (s) => [...x.querySelectorAll(s)].map((e) => e.textContent); return { de: q('.aw-lese-de'), uz: q('.aw-lese-uz'), rtl: [...x.querySelectorAll('.aw-lese-uz')].every((e) => e.dir === 'rtl' && e.lang === 'ar'), ohne: [...x.querySelectorAll('.aw-lese-paar')].filter((e) => e.children.length === 1).map((e) => e.textContent) }; });
    ck(id + ': Lese-Blatt mit Hinweis, Unterschrift, beide Sprachen', t.de[0] === 'Nur zum Lesen, nicht abgeben' && /[؀-ۿ]/.test(t.uz[0] || '') && t.de.includes('Unterschrift') && t.de.includes('Was noch zu tun ist') && t.uz.length > 8 && t.rtl, [t.de.slice(0, 4), t.uz.slice(0, 3)]);
    const ohne = t.ohne.filter((x) => /[a-zäöüß]{3}/.test(x) && !ist(x) && AS.uebersetze('ar', x, eigen) === null); ck(id + ': auf dem Lese-Blatt fehlt keine Übersetzung', !ohne.length, ohne);
    ck(id + ': Konto und Nummern nicht auf dem Blatt', !t.de.some((x) => /DE ?\d{2}[\d ]{10,}|(^|[^\d])\d{2} ?\d{3} ?\d{3} ?\d{3}($|[^\d])/.test(x)) && t.de.some((x) => /zu deinem Schutz nicht auf diesem Blatt/.test(x)), t.de.filter((x) => /IBAN|Steuer|\d{8}/.test(x))); // die Wörter dürfen dastehen (Hinweis, „machst du von Hand“), die Nummern nie
    ck(id + ': nicht seitlich scrollen', (await breit()) <= 0, await breit());
    if (id === 'kindergeld') {
      await p.setViewportSize({ width: 1280, height: 900 }); ck('Lese-Blatt am PC: nicht seitlich scrollen', (await breit()) <= 0); await bild(id + '-ar-pc');
      const druck = await p.evaluate(() => { let x = 0, i = ''; window.print = () => { x++; i = document.getElementById('druckBrief').textContent; }; document.querySelector('#aw .aw-unten .aw-weiter').click(); window.dispatchEvent(new Event('afterprint')); return [x, /Nur zum Lesen/.test(i), document.getElementById('druckBrief').textContent]; }); ck('Lese-Blatt drucken: nur dieses Blatt, danach leer', druck[0] === 1 && druck[1] && druck[2] === '', druck);
      await p.selectOption('#awLeseSprache', 'en'); await p.waitForFunction(() => { const x = document.querySelector('#aw .aw-lese-uz'); return x && x.lang === 'en'; }); ck('Sprache des Blatts wechseln', /not/i.test(await p.textContent('#aw .aw-lese-uz'))); await p.setViewportSize({ width: 390, height: 844 });
    }
    await p.click('#awClose'); ck(id + ': Zurück führt zum Antrag', await p.evaluate(() => /^schluss/.test(window.Antragsfragen.seite()) && !document.querySelector('#aw .aw-lese')));
    // [ohne-vordruck-sprache] Antrag ohne Formular: alles um das Blatt herum übersetzt (auch die Frage nach dem kurzen Brief), das Blatt fürs Amt ganz deutsch
    const auf = await p.evaluate(() => { window.__awCtx.abgeschickt = () => true; window.__awCtx.abgleich = null; /* Klärung „Was stimmt?“ davor: eigener Test */ const b = [...document.querySelectorAll('#aw button')].find((e) => /^(Antrag ohne Formular|Antrag ansehen)$/.test(window.AntragSprache.deutsch(e).trim())); if (b) b.click(); return !!b; });
    if (auf) { await p.waitForSelector('#aw .aw-blatt .aw-brief'); await ruhe(); ohneVordruck++;
      const v = await p.evaluate(() => { const x = document.querySelector('#aw .aw'), l = [], w = document.createTreeWalker(x, 4); let k; while ((k = w.nextNode())) { const y = k.nodeValue.replace(/\s+/g, ' ').trim(), e = k.parentElement; if (y && !e.closest('.aw-blatt, script, style') && e.getClientRects().length) l.push(y); } return { l, blatt: document.querySelector('#aw .aw-blatt').textContent, lang: document.querySelector('#aw .aw-blatt').lang }; });
      const de = v.l.filter((x) => !/[؀-ۿ]/.test(x) && /[a-zäöüß]{3}/.test(x) && !ist(x)); ck(id + ': Seite „Dein Antrag“ um das Blatt herum übersetzt', !de.length && v.l.length > 4, de); ck(id + ': Antrag ans Amt bleibt deutsch', !/[؀-ۿ]/.test(v.blatt) && v.lang === 'de' && /Sehr geehrte Damen und Herren/.test(v.blatt), [v.lang, v.blatt.slice(0, 200)]); v.l.forEach((x) => seiteAntrag.add(x)); await bild(id + '-antrag-ar'); ck(id + ': „Dein Antrag“ nicht seitlich scrollen', (await breit()) <= 0, await breit()); }
    const nachher = await p.evaluate(() => JSON.stringify(window.__awCtx.akte)); ck(id + ': Angaben im Antrag bleiben deutsch', !/[؀-ۿ]/.test(nachher) && nachher.length >= vorher.length * 0.95, [vorher.length, nachher.length]); await zu(); await sprache('de');
  }
  { const AR = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'lang', 'antragsweg', 'ar.json'), 'utf8')); ck('[ohne-vordruck-sprache] Antrag ohne Formular kam vor, mit der Frage nach dem kurzen Brief', ohneVordruck > 0 && seiteAntrag.has(AR['Hast du den kurzen Brief schon abgegeben oder abgeschickt?']) && seiteAntrag.has(AR['Dann schreibt SoLo dazu, dass dieser Antrag weiter gilt und du die Angaben nachreichst. Der Antrag steht trotzdem noch einmal drin.']), [ohneVordruck, [...seiteAntrag].slice(0, 20)]); }
  // Zeilenlänge und Knöpfe je Sprache: Seiten des Kindergeldantrags (Auswahl, Schluss, „Meine Angaben“, jede Frageseite) am Handy, am Handy mit Schrift 200 % und am PC
  if (!nur.length || nur.includes('kindergeld')) {
    const pruefen = () => p.evaluate(() => {
      const r = [], sicht = (e) => e.getClientRects().length > 0, t = (e) => e.textContent.trim().slice(0, 50); if (document.documentElement.scrollWidth > innerWidth) r.push('seitlich ' + document.documentElement.scrollWidth);
      [...document.querySelectorAll('#aw button, #aw a, #aw h2, #aw h3, #aw legend, #aw label, #aw p, #aw li, #aw dt, #aw dd')].filter(sicht).forEach((e) => { const b = e.getBoundingClientRect(), g = document.createRange(); g.selectNodeContents(e); const x = g.getBoundingClientRect(); if (/^(BUTTON|A)$/.test(e.tagName) && b.height < 43.5 && !e.closest('p, li')) r.push('klein ' + t(e)); if (x.width && (x.left < b.left - 2 || x.right > b.right + 2 || b.right > innerWidth + 1 || b.left < -1)) r.push('ragt heraus ' + e.tagName + ' ' + t(e)); if (e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).overflowX !== 'visible') r.push('abgeschnitten ' + t(e)); });
      return r.slice(0, 6);
    });
    const da = () => p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))));
    await p.evaluate((x) => window.__solo.vgOeffnen(window.__solo.vgListe().find((v) => v.name === x).id), 'kindergeld'); await p.waitForFunction(() => window.__solo.aktiv() === 'kindergeld'); await ruhe();
    for (const l of ['de'].concat(VOLL)) {
      await p.setViewportSize({ width: 390, height: 844 }); await sprache(l); const schlecht = [], merke = async (name) => { await da(); const r = await pruefen(); if (r.length) schlecht.push([name].concat(r)); };
      await oeffne('wahl'); await da(); for (const art of ['390', '390 Schrift 200 %', '1280']) {
        await p.setViewportSize({ width: parseInt(art, 10), height: 844 }); await p.evaluate((x) => { document.documentElement.style.fontSize = x ? '200%' : ''; }, /200/.test(art)); await merke(art + ' Auswahl');
        await zu(); await oeffne('kindergeld'); await p.evaluate(() => { window.Antragsfragen.gehe('schluss:kindergeld'); for (let i = 0; i < 5 && !/^schluss/.test(window.Antragsfragen.seite()); i++) document.querySelector('#aw .aw-weiter').click(); }); if (!/^schluss/.test(await p.evaluate(() => window.Antragsfragen.seite()))) schlecht.push(['Schluss nicht erreicht']); await merke(art + ' Schluss'); if (/200/.test(art) && process.env.BILDER) await bild('laenge-' + l);
        await p.evaluate(() => window.Antragsfragen.gehe('angaben:kindergeld')); await merke(art + ' Meine Angaben'); const n2 = await p.locator('#aw [data-af-gruppe] button').count();
        for (let i = 0; i < n2; i++) { await p.evaluate((j) => { window.Antragsfragen.gehe('angaben:kindergeld'); document.querySelectorAll('#aw [data-af-gruppe] button')[j].click(); }, i); await merke(art + ' ' + await p.evaluate(() => window.Antragsfragen.seite())); }
        await zu(); await oeffne('wahl');
      }
      await p.evaluate(() => { document.documentElement.style.fontSize = ''; }); await zu(); ck(l + ': Zeilenlänge und Knöpfe auf allen Seiten', !schlecht.length, [schlecht.length].concat(schlecht.slice(0, 4))); console.log('  Darstellung ' + l + ': ' + (schlecht.length || 'ok'));
    }
    await sprache('de');
  }
  ck('keine Skriptfehler', !err.length, err); await b.close(); srv.close();
  console.log(rot ? rot + ' von ' + n + ' Prüfungen FEHLGESCHLAGEN (antrag-sprache, Browser)' : 'Antragsweg in ' + VOLL.length + ' Sprachen und Lese-Blatt im Browser: alle ' + n + ' Prüfungen bestanden'); process.exit(rot ? 1 : 0);
})().catch((e) => { console.log('FAIL [antrag-sprache] Abbruch: ' + (e && e.stack)); process.exit(1); });
