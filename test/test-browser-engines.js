#!/usr/bin/env node
// Browser-Technik WebKit und Firefox (Qualitätstor Punkt 7, Auftrag David 13.12.2026; Marke [engines]).
// Die iPhone-App läuft in WebKit (WKWebView), die Android-App und fast alle Browsertests in Chromium. Dieser Test lässt eine feste
// Auswahl zusätzlich in WebKit und Firefox laufen:
//   1. seiten   – JEDE Seite der Seitenkarte aller drei Fassungen (test/pruefbibliothek/seiten.js, BROWSER=…): Seite erreichbar,
//                 keine Skript-/Konsolenfehler, keine rohen Schlüssel/kaputten Werte, kein seitliches Scrollen, keine Netzanfrage.
//   2. ablaeufe – Haupt-Abläufe am Stück je Fassung: Leistungs-Check mit Beispiel → Ergebnis → Antragsmappe → Brief „Text einfügen“
//                 → Frist eintragen → Mein Ordner → „An meine Beratungsstelle geben“ (SoLo-Datei) → Beratungsmodus (Start/Voll; bei Pflege
//                 nimmt die Vollversion entgegen) → Datei mit Code empfangen → neuer Vorgang. Echte Technik der Engine: Web Crypto,
//                 CompressionStream, Datei-Auswahl, Teilen-Menü (abgefangen).
//   3. e2e      – vorhandene Browsertests mit BROWSER=…: e2e-rundgang (voll), e2e-briefe, e2e-pflege, e2e-variante-kinder (Pflege).
//                 e2e-beh, e2e-einfach, e2e-klein und der Zufallstest laufen schon sonntags in schwer.yml (Job „Browsertests“).
// Aufruf: node test/test-browser-engines.js [webkit|firefox|chromium[,…]] [--teil seiten,ablaeufe,e2e]  (ohne Engine: $BROWSER, sonst webkit,firefox)
// Liste test/listen/browser-engines.txt (zwei Teile, laufen mit -j 2 parallel)
// Vorher: alle drei Fassungen bauen (npm run test:pb-oberflaeche baut sie; oder node scripts/build.js, UMFANG=start …, VARIANTE=pflege …).
// Browser: npx playwright install --with-deps webkit firefox. CI: .github/workflows/browser-engines.yml (Matrix webkit, firefox).
// Rückgabe 0 = alles grün, 1 = Fund, 2 = Werkzeugfehler.
/* global window, document, localStorage, navigator, Event */
'use strict';
const menueKlick = require('./menue-klick.js');
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const PW = require('playwright');

const argv = process.argv.slice(2);
// Engine: Argument, sonst Umgebung BROWSER (CI-Matrix), sonst WebKit und Firefox
const ENGINES = (argv.find((a) => /^(webkit|firefox|chromium)(,(webkit|firefox|chromium))*$/.test(a)) || process.env.BROWSER || 'webkit,firefox').split(',');
const ti = argv.indexOf('--teil');
const TEILE = ti >= 0 ? argv[ti + 1].split(',') : ['seiten', 'ablaeufe', 'e2e'];
const WURZEL = path.join(__dirname, '..');
const DATEI = { start: 'solo-start.html', voll: 'sozialleistungslotse.html', pflege: 'solo-pflege.html' };
let fails = 0;
const funde = [];
const check = (name, c, x) => { if (!c) { fails++; funde.push(name); console.log('FAIL [engines] ' + name + (x === undefined ? '' : ' -> ' + String(typeof x === 'string' ? x : JSON.stringify(x)).slice(0, 300))); } else console.log('ok   [engines] ' + name); };

for (const f of Object.keys(DATEI)) if (!fs.existsSync(path.join(WURZEL, 'dist', DATEI[f]))) { console.log('FEHLER: dist/' + DATEI[f] + ' fehlt (zuerst alle drei Fassungen bauen)'); process.exit(2); }

// Datum in n Tagen als TT.MM.JJJJ (Brief) bzw. JJJJ-MM-TT (Datumsfeld)
const tag = (n) => new Date(Date.now() + n * 864e5);
const dmy = (d) => String(d.getDate()).padStart(2, '0') + '.' + String(d.getMonth() + 1).padStart(2, '0') + '.' + d.getFullYear();
const iso = (d) => d.toISOString().slice(0, 10);

// Beratungsmodus gibt es nur mit gültiger Profi-Lizenz (Entscheidung David 13.12.2026, [ansicht-rs]): Kopie der App mit öffentlichem
// Test-Schlüssel (test/profi-testlizenz.js, nie ein Schlüssel im Repo) im Temp-Ordner, mit den Sprachdateien. bypassCSP nur für diese
// Kopie: Der ersetzte Schlüssel ändert ein Inline-Skript, dessen Prüfsumme in der CSP steht (die CSP selbst prüft test/app-test.js).
let LIZ = null;
const LIZ_URL = {};
async function lizenzUrl(f) {
  if (LIZ_URL[f]) return LIZ_URL[f];
  LIZ = LIZ || await require('./profi-testlizenz.js').testLizenzen();
  const dir = fs.mkdtempSync(path.join(require('os').tmpdir(), 'eng-liz-'));
  fs.readdirSync(path.join(WURZEL, 'dist')).filter((x) => /^i18n.*\.js$/.test(x)).forEach((x) => fs.copyFileSync(path.join(WURZEL, 'dist', x), path.join(dir, x)));
  fs.writeFileSync(path.join(dir, DATEI[f]), LIZ.html(fs.readFileSync(path.join(WURZEL, 'dist', DATEI[f]), 'utf8')));
  return (LIZ_URL[f] = 'file://' + path.join(dir, DATEI[f]));
}

async function fenster(browser, f, opt) {
  const lizenz = !!(opt && opt.lizenz);
  const ctx = await browser.newContext({ viewport: { width: 390, height: 800 }, locale: 'de-DE', timezoneId: 'Europe/Berlin', reducedMotion: 'reduce', bypassCSP: lizenz });
  await ctx.addInitScript(() => {
    try { if (!localStorage.getItem('lotse.ack')) { localStorage.setItem('lotse.ack', '1'); localStorage.setItem('lotse-lang', 'de'); localStorage.setItem('lotse.checkWeg', 'alles'); localStorage.setItem('CapacitorStorage.lotse.checkWeg', 'alles'); } } catch (e) { /* about:blank */ }
    // Teilen-Menü abfangen: Inhalt der geteilten Datei merken (wie das Teilen-Menü des Handys)
    window.__geteilt = null;
    try {
      navigator.canShare = () => true;
      navigator.share = (o) => { const fl = o && o.files && o.files[0]; return (fl ? fl.text() : Promise.resolve(o && o.text)).then((t) => { window.__geteilt = { name: fl && fl.name, text: t }; }); };
    } catch (e) { /* schreibgeschützt */ }
    window.print = () => {};
  });
  const page = await ctx.newPage();
  const fehler = [];
  page.on('pageerror', (e) => fehler.push('Skriptfehler: ' + String(e.message).slice(0, 200)));
  page.on('console', (m) => { if (m.type() === 'error' && !/favicon|ERR_FILE_NOT_FOUND|net::ERR_FAILED|Failed to load resource/.test(m.text())) fehler.push('Konsole: ' + m.text().slice(0, 200)); });
  page.on('dialog', (d) => d.accept().catch(() => {}));
  await page.goto(lizenz ? await lizenzUrl(f) : 'file://' + path.join(WURZEL, 'dist', DATEI[f]));
  await page.waitForTimeout(1500); // Geräteschlüssel anlegen (src/geraet.js)
  await page.evaluate(() => { const b = document.getElementById('firstOk'); if (b && b.getClientRects().length) b.click(); });
  return { ctx, page, fehler };
}
const sichtbar = (p, sel) => p.locator(sel).first().isVisible().catch(() => false);
// Stil 4 (Standard seit 14.12.2026, SoLo): Einstellungen nur über das Zahnrad oben rechts (Leistenknopf ausgeblendet); SoLo Pflege & Rente wie bisher
const nav = async (p, ansicht) => {
  const sel = '#appnav [data-ansicht="' + ansicht + '"]';
  if (ansicht === 'einst' && !(await p.locator(sel).first().isVisible().catch(() => false))) await menueKlick(p, '#navEinst'); else await p.click(sel);
  await p.waitForTimeout(250);
};
// Hidden-Knöpfe (z. B. in geschlossenen Einstellungen) wie im JSDOM-Test per Skript drücken; sichtbare echt anklicken
const tippe = async (p, sel) => { const l = p.locator(sel).first(); if (await l.isVisible().catch(() => false)) await l.click(); else await l.evaluate((e) => e.click()); await p.waitForTimeout(200); };

async function ablaeufe(engine) {
  const browser = await PW[engine].launch();
  const dateien = {};
  for (const f of ['start', 'voll', 'pflege']) {
    const T = '[' + engine + '][' + f + '] ';
    const { ctx, page: p, fehler } = await fenster(browser, f);
    try {
      // 1. Leistungs-Check mit Beispiel → Ergebnis
      await nav(p, 'start'); await tippe(p, '#goLeistungen');
      await p.waitForSelector('#p3, #p1', { state: 'attached', timeout: 5000 }).catch(() => {});
      const bsp = (await p.locator('#p3').count()) ? '#p3' : '#p1';
      await tippe(p, bsp); await p.waitForTimeout(500);
      const karten = await p.locator('#cards article.card:not(.startcard)').count();
      const euro = /€/.test(await p.locator('#cards').innerText().catch(() => ''));
      check(T + 'Leistungs-Check mit Beispiel → Ergebnis mit Karten und Beträgen', karten > 0 && euro, { karten, euro });
      // 2. Antragsmappe
      if (await p.locator('#mappeMake').count()) {
        await tippe(p, '#mappeMake'); await p.waitForTimeout(400);
        await p.waitForSelector('#mappe', { state: 'visible', timeout: 4000 }).catch(() => {});
        const mt = await p.locator('#mappe').innerText().catch(() => '');
        check(T + 'Antragsmappe geöffnet (Seite sichtbar, mit Inhalt)', await sichtbar(p, '#mappe') && mt.replace(/\s+/g, ' ').length > 200, mt.slice(0, 80));
        await p.keyboard.press('Escape').catch(() => {});
        const zu = p.locator('#mappeZu, #mappe [data-nav-zurueck], #mappe .us-zurueck').first();
        if (await zu.isVisible().catch(() => false)) await zu.click();
      } else check(T + 'Knopf „Antragsmappe“ vorhanden', false);
      // 3. Brief: Text einfügen → Bestätigung → Frist aus dem Brief
      const bis = tag(20);
      await nav(p, 'start'); await tippe(p, '#goBriefe');
      if (await sichtbar(p, '#briefZurueck') && !(await sichtbar(p, '#elPaste'))) await tippe(p, '#briefZurueck');
      await tippe(p, '#elPaste');
      await p.fill('#elText', 'Jobcenter Bamberg Stadt\nDatum: ' + dmy(tag(-3)) + '\nAufforderung zur Mitwirkung\nBitte reichen Sie diese Unterlagen bis spätestens ' + dmy(bis) + ' ein.\n§§ 60, 66 SGB I');
      await tippe(p, '#elLesen');
      await p.waitForSelector('#elJa', { state: 'visible', timeout: 4000 }).catch(() => {});
      check(T + 'Brief „Text einfügen“: Bestätigungsschritt „Stimmt das?“', await sichtbar(p, '#elJa') && /Jobcenter/.test(await p.locator('#elVsWas').innerText().catch(() => '')));
      if (await sichtbar(p, '#elJa')) await tippe(p, '#elJa');
      const erg = await p.locator('#elErg').innerText().catch(() => '');
      check(T + 'Brief: Frist aus dem Brief erkannt (' + dmy(bis) + ')', erg.includes(dmy(bis)), erg.slice(0, 160));
      // 4. Fristen: eigene Frist in „Mein Ordner“ eintragen
      await nav(p, 'ordner');
      check(T + 'Mein Ordner geöffnet', await sichtbar(p, '#ordnerHaupt'));
      if (await p.locator('#orFristNeu').count()) await tippe(p, '#orFristNeu'); else await tippe(p, '#or-fristen');
      await p.waitForSelector('#friEigenTitel', { state: 'attached', timeout: 3000 }).catch(() => {});
      await p.evaluate(() => { const d = document.querySelector('#friListe .fri-eigen'); if (d) d.open = true; });
      await p.fill('#friEigenTitel', 'Kita-Anmeldung Test');
      await p.fill('#friEigenBis', iso(tag(40)));
      await p.locator('#friEigenTitel').press('Enter');
      await p.waitForTimeout(400);
      check(T + 'Frist eingetragen und in der Liste', /Kita-Anmeldung Test/.test(await p.locator('#friListe').innerText().catch(() => '')));
      await nav(p, 'ordner');
      if (await sichtbar(p, '.us-zurueck')) await tippe(p, '.us-zurueck');
      // 5. „An meine Beratungsstelle geben“: Code und SoLo-Datei (Web Crypto, CompressionStream der Engine)
      await p.evaluate(() => { const d = document.getElementById('kwAus'); if (d) { d.open = true; d.dispatchEvent(new Event('toggle')); } });
      await p.waitForSelector('#kwAusCode', { state: 'attached', timeout: 5000 }).catch(() => {});
      const code = (await p.locator('#kwAusCode').textContent().catch(() => '') || '').trim();
      check(T + 'Weitergabe: Code in drei Blöcken', /^.{4}-.{4}-.{4}$/.test(code), code);
      await tippe(p, '#kwAusDateiBtn');
      await p.waitForFunction(() => window.__geteilt, null, { timeout: 8000 }).catch(() => {});
      const g = await p.evaluate(() => window.__geteilt);
      check(T + 'Weitergabe: SoLo-Datei geteilt (.solo, verschlüsselt, kein Klartext)', g && /\.solo$/.test(g.name || '') && g.text && g.text.length > 50 && !/Kita-Anmeldung/.test(g.text), g && { name: g.name, msg: await p.locator('#kwAusMsg').textContent().catch(() => '') });
      if (g && code) dateien[f] = { text: g.text, code };
      check(T + 'keine Skriptfehler (Privat-Ablauf)', !fehler.length, fehler);
    } catch (e) { check(T + 'Ablauf ohne Werkzeugfehler', false, e.message.split('\n')[0]); }
    await ctx.close();
  }
  // 6. Beratungsmodus und Empfang: Start/Voll nehmen ihre eigene Datei an, die Pflege-Datei nimmt die Vollversion an (Beratungsstellen nutzen SoLo)
  for (const [von, bei] of [['start', 'start'], ['voll', 'voll'], ['pflege', 'voll']]) {
    const T = '[' + engine + '][' + von + ' → Beratung ' + bei + '] ';
    if (!dateien[von]) { check(T + 'Datei zum Empfangen vorhanden', false); continue; }
    const { ctx, page: p, fehler } = await fenster(browser, bei, { lizenz: true });
    try {
      await nav(p, 'start'); await tippe(p, '#goLeistungen');
      await p.waitForSelector('#p1', { state: 'attached', timeout: 5000 }).catch(() => {});
      await tippe(p, '#p1'); await nav(p, 'ordner');
      // Ohne Lizenz kein Regler (reine Ansicht für Ratsuchende); Lizenz wie eine Fachkraft einlesen: Einstellungen → Über die App → „Für Fachkräfte: Lizenz einlesen“
      check(T + 'ohne Lizenz kein Bereich „Für Fachkräfte“ (Regler verborgen)', await p.evaluate(() => document.getElementById('setFach').hidden && !(window.SoloProfi && window.SoloProfi.frei())));
      await nav(p, 'einst'); await tippe(p, '#einstListe [data-seite="about"]'); await tippe(p, '#fachLizenzBtn');
      await p.waitForSelector('#plCode', { state: 'visible', timeout: 5000 }).catch(() => {});
      await p.fill('#plCode', LIZ.gueltig); await tippe(p, '#plEinlesen');
      await p.waitForFunction(() => window.SoloProfi && window.SoloProfi.frei(), null, { timeout: 8000 }).catch(() => {});
      check(T + 'Testlizenz über die Oberfläche eingelesen', await p.evaluate(() => !!(window.SoloProfi && window.SoloProfi.frei())));
      await nav(p, 'einst'); await tippe(p, '#einstListe [data-seite="fach"]');
      check(T + 'mit Lizenz: Regler „Beratungsmodus“ sichtbar', await sichtbar(p, '#beratungBtn'));
      await tippe(p, '#beratungBtn');
      check(T + 'Beratungsmodus eingeschaltet', (await p.getAttribute('#beratungBtn', 'aria-checked')) === 'true');
      await nav(p, 'ordner');
      await p.evaluate(() => { const d = document.getElementById('kwImport'); if (d) { d.open = true; d.dispatchEvent(new Event('toggle')); } });
      await p.setInputFiles('#kwDateiEin', { name: 'vorgang.solo', mimeType: 'text/plain', buffer: Buffer.from(dateien[von].text) });
      await p.waitForSelector('#kwImpPin', { state: 'attached', timeout: 5000 }).catch(() => {});
      await p.fill('#kwImpPin', dateien[von].code);
      await p.locator('#kwImpPin').press('Enter');
      await p.waitForSelector('#kwImpSpeichern', { state: 'attached', timeout: 8000 }).catch(() => {});
      check(T + 'Datei mit Code geöffnet: Vorschau', await p.locator('#kwImpSpeichern').count() > 0, await p.locator('#kwImpMsg').textContent().catch(() => ''));
      if (await p.locator('#kwImpSpeichern').count()) {
        await tippe(p, '#kwImpSpeichern');
        await p.waitForSelector('#kwImpOk', { state: 'attached', timeout: 5000 }).catch(() => {});
        check(T + 'als neuer Vorgang gespeichert', await p.locator('#kwImpOk').count() > 0);
        if (await p.locator('#kwImpOeffnen').count()) {
          await tippe(p, '#kwImpOeffnen'); await nav(p, 'start'); await tippe(p, '#goLeistungen'); await p.waitForTimeout(400);
          check(T + 'empfangener Vorgang zeigt Ergebnis-Karten', await p.locator('#cards article.card:not(.startcard)').count() > 0);
        }
      }
      check(T + 'keine Skriptfehler (Beratung)', !fehler.length, fehler);
    } catch (e) { check(T + 'Ablauf ohne Werkzeugfehler', false, e.message.split('\n')[0]); }
    await ctx.close();
  }
  await browser.close();
}

// Jede Seite der Seitenkarte: erreichbar, keine Fehler, nichts Kaputtes, kein seitliches Scrollen
async function seiten(engine) {
  process.env.BROWSER = engine;
  delete require.cache[require.resolve('./pruefbibliothek/seiten.js')];
  const P = require('./pruefbibliothek/seiten.js');
  const browser = await P.starte();
  for (const f of ['start', 'voll', 'pflege']) {
    const s = await P.sitzung(browser, f, { breite: 390, sprache: 'de' });
    const liste = P.seiten(f);
    let n = 0;
    const nicht = [], kaputt = [], breit = [];
    for (const seite of liste) {
      const r = await P.geheZu(s, seite).catch((e) => ({ ok: false, grund: String(e.message || e).split('\n')[0] }));
      if (!r.ok) { nicht.push(seite.seite + ': ' + r.grund); continue; }
      n++;
      const z = await s.page.evaluate(() => {
        const t = document.body.innerText || '';
        const m = t.match(/\bNaN\b|\bundefined\b|\bInfinity\b|\[object Object\]|\{[a-zA-Z]\w*\}/);
        return { kaputt: m ? m[0] : '', breit: document.documentElement.scrollWidth - window.innerWidth };
      });
      if (z.kaputt) kaputt.push(seite.seite + ': „' + z.kaputt + '“');
      if (z.breit > 1) breit.push(seite.seite + ' (' + z.breit + ' px)');
    }
    const T = '[' + engine + '][' + f + '] ';
    check(T + 'alle ' + liste.length + ' Seiten der Seitenkarte erreichbar', !nicht.length, nicht.slice(0, 5));
    check(T + 'keine kaputten Anzeigen (NaN, undefined, {platzhalter})', !kaputt.length, kaputt.slice(0, 5));
    check(T + 'keine Seite scrollt seitlich (390 px)', !breit.length, breit.slice(0, 5));
    check(T + 'keine Skript-/Konsolenfehler auf ' + n + ' Seiten', !s.fehler.length, [...new Set(s.fehler)].slice(0, 5));
    check(T + 'keine Anfrage ins Netz', !s.netz.length, [...new Set(s.netz)].slice(0, 3));
    await s.ctx.close();
  }
  await browser.close();
}

function e2e(engine) {
  for (const t of ['e2e-rundgang.js', 'e2e-briefe.js', 'e2e-pflege.js', 'e2e-variante-kinder.js']) {
    const r = spawnSync('node', [path.join(__dirname, t)], { env: Object.assign({}, process.env, { BROWSER: engine }), encoding: 'utf8', timeout: 15 * 60 * 1000 });
    const aus = (r.stdout || '') + (r.stderr || '');
    check('[' + engine + '] ' + t + ' grün', r.status === 0, aus.split('\n').filter((z) => /FAIL|FEHLER|Error/.test(z)).slice(0, 6).join(' | ') || aus.slice(-300));
  }
}

(async () => {
  const t0 = Date.now();
  for (const engine of ENGINES) {
    if (TEILE.includes('seiten')) await seiten(engine);
    if (TEILE.includes('ablaeufe')) await ablaeufe(engine);
    if (TEILE.includes('e2e')) e2e(engine);
  }
  const md = '## Browser-Technik ' + ENGINES.join(', ') + ' (' + TEILE.join(', ') + ')\n\n' + (fails ? '**ROT: ' + fails + ' Fund(e)**\n\n' + funde.map((x) => '- ' + x).join('\n') : '**GRÜN**') + '\n\nDauer ' + Math.round((Date.now() - t0) / 1000) + ' s\n';
  if (process.env.GITHUB_STEP_SUMMARY) try { fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, md); } catch (e) { /* ohne Zusammenfassung */ }
  console.log(fails ? 'Browser-Technik: ' + fails + ' Fund(e)' : 'Browser-Technik ' + ENGINES.join(', ') + ': alle Prüfungen grün (' + TEILE.join(', ') + ')');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
