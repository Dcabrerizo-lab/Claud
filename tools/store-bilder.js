// Store-Bilder der Start-Version (UMFANG=start, docs/STORE-START.md): zuerst npm run build:app:start (oder UMFANG=start node scripts/build-app.js),
// dann node tools/store-bilder.js (Ergebnis in store-bilder/ bzw. AUSGABE=<Ordner>, nicht im Repo). Ohne „Geld und Schulden“ und „Ich ziehe aus“.
// Rohe Aufnahmen der Store-App (app/www, mit nachgeahmten Capacitor-Plugins, Android), Musterdaten („Maria Muster“, Musterbescheid, Muster-Fristen,
// Muster-PLZ 04109 Leipzig: zeigt, dass die Stelle per PLZ auch außerhalb Bayerns kommt).
// Danach mit Überschrift in die Store-Formate gesetzt: play (1080 x 1920, 8 Bilder), ios-6.9 (1320 x 2868) und ios-6.5 (1242 x 2688, je 10 Bilder).
// Die Aufnahme steht ganz im Rahmen (samt Leiste unten), nichts wird abgeschnitten. DEBUG=1 legt bei einem Fehler store-bilder/fehler.png ab.
// Logo: tools/logo/sprechblase.svg. Farbe der Bilder passend zum Design „Warm und menschlich“ (Petrol, Creme, Koralle).
// Sprachen (03.12.2026): je Sprache ein Ordner <AUSGABE>/<sprache>/ mit play/, ios-6.9/, ios-6.5/ und play-werbegrafik-1024x500.png; Symbole im Hauptordner.
// SPRACHEN=de,en (Standard: alle 13). Die Sprache wird in der App über Einstellungen → Anzeige und Sprache gewählt; Bildtexte: tools/store-bilder-texte.js.
// Motiv 9 („In 13 Sprachen“) zeigt eine andere Sprache als die des Bildes (Deutsch → Arabisch, sonst Arabisch bzw. für Arabisch Ukrainisch).
// Quelle: app/www (npm run build:app:start); fehlt app/node_modules, geht auch die Web-Fassung dist/solo-start.html (npm run build:web:start, QUELLE=web erzwingt sie).
// Schriften: in der Web-Fassung fehlen Nunito und Atkinson Hyperlegible; SCHRIFTEN=<Ordner mit @fontsource/nunito, atkinson-hyperlegible, noto-sans-arabic>
// (Standard app/node_modules) bindet sie wie im App-Paket ein. Arabische Schrift der App-Oberfläche kommt vom System (wie auf dem Handy). CHROME_PFAD=<chrome>.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const D = (process.env.AUSGABE ? path.resolve(process.env.AUSGABE) : path.join(__dirname, '..', 'store-bilder')) + '/'; fs.mkdirSync(D, { recursive: true });
const http = require('http');
const ROOT = path.join(__dirname, '..');
const WEB = process.env.QUELLE === 'web' || (!fs.existsSync(path.join(ROOT, 'app', 'www', 'index.html')) && fs.existsSync(path.join(ROOT, 'dist', 'solo-start.html')));
const WWW = path.join(ROOT, WEB ? 'dist' : path.join('app', 'www'));
const INDEX = WEB ? 'solo-start.html' : 'index.html';
const SCHRIFTEN = process.env.SCHRIFTEN ? path.resolve(process.env.SCHRIFTEN) : path.join(ROOT, 'app', 'node_modules');
const TEXTE = require('./store-bilder-texte.js');
const SPRACHEN = (process.env.SPRACHEN || Object.keys(TEXTE).filter((k) => k !== 'RTL').join(',')).split(',').map((x) => x.trim()).filter(Boolean);
SPRACHEN.forEach((l) => { if (!TEXTE[l]) throw new Error('Keine Bildtexte für Sprache ' + l); });
// Nachgeahmte Plugins wie in test/app-test.js; die Plattform bestimmt, welche Knöpfe die App zeigt
const MOCK = (pl) => { const st = {}; const ok = () => Promise.resolve({});
  // Geräteschlüssel wie Keystore/Schlüsselbund (Einstellungen zeigen dann „Verschlüsselt gespeichert“ wie in der echten App)
  const sk = btoa(String.fromCharCode.apply(null, crypto.getRandomValues(new Uint8Array(32))));
  window.Capacitor = { getPlatform: () => pl, isNativePlatform: () => true, Plugins: {
    Preferences: { get: (o) => Promise.resolve({ value: o.key in st ? st[o.key] : null }), set: (o) => { st[o.key] = o.value; return Promise.resolve(); }, remove: (o) => { delete st[o.key]; return Promise.resolve(); }, keys: () => Promise.resolve({ keys: Object.keys(st) }) },
    Share: { share: ok }, SoloSchluessel: { holen: () => Promise.resolve({ schluessel: sk, neu: false }) }, Filesystem: { writeFile: () => Promise.resolve({ uri: 'file:///x' }), deleteFile: ok }, PdfAusgabe: { drucken: ok, speichern: ok } } }; };
const LOGO = fs.readFileSync(path.join(__dirname, 'logo', 'sprechblase.svg'), 'utf8');
const VERLAUF = 'linear-gradient(160deg,#13806e,#0a4f44)';
(async () => {
  if (!fs.existsSync(path.join(WWW, INDEX))) throw new Error('app/www fehlt: zuerst npm run build:app:start (oder npm run build:web:start)');
  if (!/umfang-start/.test(fs.readFileSync(path.join(WWW, INDEX), 'utf8'))) throw new Error(path.relative(ROOT, WWW) + ' ist nicht die Start-Version: zuerst npm run build:app:start (oder build:web:start)');
  const FS = path.join(SCHRIFTEN, '@fontsource');
  const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split(/[?#]/)[0]);
    const f = u.startsWith('/__s/') ? path.join(FS, u.split('/')[2], 'files', path.basename(u)) : path.join(WWW, u === '/' ? INDEX : u);
    if (!f.startsWith(WWW) && !f.startsWith(FS)) { r.writeHead(403); r.end(); return; }
    fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html; charset=utf-8' : f.endsWith('.js') || f.endsWith('.mjs') ? 'text/javascript' : f.endsWith('.woff2') ? 'font/woff2' : 'application/octet-stream' }); r.end(d); }); }).listen(0);
  const HOST = 'http://localhost:' + srv.address().port;
  const APP = HOST + '/' + INDEX;
  const b = await chromium.launch(process.env.CHROME_PFAD ? { executablePath: process.env.CHROME_PFAD } : {});
  // Schriften wie im App-Paket (scripts/build-app.js): Nunito und Atkinson Hyperlegible, nur Latein; für die Bildtexte auch Kyrillisch und Arabisch
  const face = (pkg, w, sub) => { const f = path.join(FS, pkg, w + '.css'); if (!fs.existsSync(f)) return '';
    const m = fs.readFileSync(f, 'utf8').match(new RegExp('/\\* ' + pkg + '-' + sub + '-' + w + '-normal \\*/\\s*(@font-face \\{[^}]*\\})'));
    return m ? m[1].replace(/url\(\.\/files\/([^)]+)\)/g, (x, n) => 'url(' + HOST + '/__s/' + pkg + '/' + n + ')') + '\n' : ''; };
  const APP_SCHRIFT = WEB ? [400, 700].map((w) => face('atkinson-hyperlegible', w, 'latin') + face('atkinson-hyperlegible', w, 'latin-ext')).join('') +
    [600, 700, 800, 900].map((w) => face('nunito', w, 'latin') + face('nunito', w, 'latin-ext')).join('') : '';
  if (WEB && !APP_SCHRIFT) console.log('Hinweis: Nunito/Atkinson fehlen (SCHRIFTEN), Oberfläche mit Ersatzschrift');
  const BILD_SCHRIFT = [600, 800].map((w) => ['latin', 'latin-ext', 'cyrillic', 'cyrillic-ext'].map((sub) => face('nunito', w, sub)).join('') + face('noto-sans-arabic', w, 'arabic')).join('');
  const TEXTE_RTL = TEXTE.RTL;
  const aufnehmen = async (L) => {
    // Eigener Browser je Sprache mit --lang: Datumsfelder (input type=date) zeigen sonst das US-Format statt z. B. TT.MM.JJJJ
    // Chrome kennt Paschtu und Somali nicht (sonst US-Format MM/TT/JJJJ): dort das deutsche Datumsformat, Dari wie Persisch
    const CL = { de: 'de-DE', ps: 'de-DE', so: 'de-DE', 'fa-AF': 'fa' }[L] || L;
    const bL = await chromium.launch({ ...(process.env.CHROME_PFAD ? { executablePath: process.env.CHROME_PFAD } : {}), args: ['--lang=' + CL],
      env: { ...process.env, LANG: CL.replace('-', '_') + '.UTF-8', LANGUAGE: CL.replace('-', '_') } });
    const neu = async (pl, L) => { const c = await bL.newContext({ viewport: { width: 390, height: 760 }, deviceScaleFactor: 3, locale: L === 'de' ? 'de-DE' : L }); await c.addInitScript(MOCK, pl); return c.newPage(); };
    // Seit 1.9: Name und Anschrift erst in der Antragsmappe (#helper), beim Leistungs-Check zuerst die Wahl „Schritt für Schritt / Alles auf einer Seite“
    // (#sfWegSchritt, #sfWegAlles; gemerkt in lotse.checkWeg). Fristen kommen nur per Knopf „Frist merken“ aus „Brief prüfen“ in „Fristen & Anträge“.
    const p = await neu('android', L); p.setDefaultTimeout(8000);
    const fehler = []; p.on('pageerror', (e) => fehler.push(e.message));
    const RD = D + L + '/roh/'; fs.mkdirSync(RD, { recursive: true });
    const roh = async (name, fn) => { await fn(); await p.waitForTimeout(400); await p.screenshot({ path: RD + name + '.png' }); };
    const zu = async (sel, off = 0) => p.evaluate(([s, o]) => { const e = document.querySelector(s); window.scrollTo(0, e.getBoundingClientRect().top + window.scrollY - o); }, [sel, off]);
    const oben = () => p.evaluate(() => window.scrollTo(0, 0));
    const start = async () => { await p.click('#appnav [data-ansicht=start]'); await oben(); };
    const sprache = (x) => p.evaluate((l) => { const s = document.getElementById('lang'); s.value = l; s.dispatchEvent(new Event('change', { bubbles: true })); }, x);
    const datum = (n) => new Date(Date.now() + n * 864e5); // Fristen relativ zu heute, damit sie offen sind
    const tt = (d) => d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });

    globalThis.__p = p;
    await p.goto(APP); if (APP_SCHRIFT) await p.addStyleTag({ content: APP_SCHRIFT });
    await p.click('#firstOk').catch(() => {});
    // Sprache wie ein Nutzer: Einstellungen → Anzeige und Sprache → Sprache, dann zurück zur Liste
    await p.click('#appnav [data-ansicht=einst]'); await p.click('#einstListe [data-seite=anzeige]'); await p.selectOption('#lang', L); await p.waitForTimeout(300);
    await p.click('#es-anzeige .us-zurueck').catch(() => {});
    const dirOk = await p.evaluate(() => document.documentElement.dir || getComputedStyle(document.body).direction);
    if ((TEXTE_RTL.includes(L) ? 'rtl' : 'ltr') !== dirOk) throw new Error('Schreibrichtung ' + L + ': ' + dirOk);
    const ordner = (await p.innerText('#appnav [data-ansicht=ordner]')).replace(/\s+/g, ' ').trim();
    await roh('1-start', async () => { await start(); // Sprachwahl, Begrüßung und alle drei Kacheln; der Kopf mit Logo darf oben fehlen
      await p.evaluate(() => { const k = document.getElementById('goPflege').getBoundingClientRect(); const w = [...document.querySelectorAll('select')].find((e) => e.offsetParent);
        const zeile = w ? w.getBoundingClientRect().top + window.scrollY - 14 : 0; // oben die Zeile mit der Sprachwahl, ohne angeschnittenen Text darüber
        window.scrollTo(0, Math.max(0, zeile, k.bottom + window.scrollY - window.innerHeight + 130)); }); }); // Begrüßung, großer Knopf und die Kacheln mit Text
    // Leistungs-Check: „Los geht's“ startet gleich Frage 1; für die übrigen Bilder „Alles auf einer Seite“ (Schalter in Einstellungen)
    await p.click('#goLeistungen'); await roh('10-weg', oben); await p.evaluate(() => document.getElementById('sfAllesBtn').click());
    // Brief prüfen (seit 1.11: Scan/Text zuerst, Bestätigung „Ja“; Nachrechnen nur mit Profi-Lizenz, daher nicht im Bild):
    // fiktiver Musterbrief per „Text einfügen“ → erkannte Frist (Widerspruch) als Bild, dann zwei Fristen merken (Widerspruch, Unterlagen nachreichen)
    await start(); await p.click('#goBriefe'); await p.click('#elPaste');
    await p.fill('#elText', 'Jobcenter Musterstadt\nDatum: ' + tt(datum(-3)) + '\nBescheid über Leistungen zur Sicherung des Lebensunterhalts\nRechtsbehelfsbelehrung: Gegen diesen Bescheid kann innerhalb eines Monats nach Bekanntgabe Widerspruch erhoben werden.');
    await p.click('#elLesen'); await p.click('#elJa'); await p.click('.pp-datum-ok:visible').catch(() => {});
    await roh('4-bescheid', async () => {
      await p.evaluate(() => { const k = [...document.querySelectorAll('.fri-merken-btn')].find((e) => e.offsetParent); if (!k) throw new Error('keine Frist im Musterbrief erkannt');
        // Ab dem Datumsfeld: Datum, Fristkarte (in anderen Sprachen zweisprachig, höher) und Knopf „Frist merken“ ganz im Bild
        const d = document.getElementById('bs-datum').getBoundingClientRect(); window.scrollTo(0, d.top + window.scrollY - 50); });
    });
    await p.locator('.fri-merken-btn:not(.fri-ist-gemerkt):visible').first().click();
    await p.check('input[value=mit]');
    await p.fill('#bs-art-tag', datum(12).toISOString().slice(0, 10)); await p.press('#bs-art-tag', 'Tab');
    await p.locator('.fri-merken-btn:not(.fri-ist-gemerkt):visible').first().click();
    await p.click('#briefZurueck').catch(() => {});
    // Leistungs-Check (Weg „Alles auf einer Seite“) mit Musterhaushalt (verstecktes Beispiel p1) und PLZ
    await start(); await p.click('#goLeistungen');
    await p.evaluate(() => document.getElementById('p1').click());
    await p.fill('#plz', '04109'); await p.press('#plz', 'Tab');
    if (await p.isVisible('#plzPick')) await p.selectOption('#plzPick', { index: 2 });
    await roh('2-ergebnis', async () => { await zu('#ergebnis', 10); });
    // Stelle per PLZ: erste Karte mit Anschrift aus dem Portalverbund (Leipzig), aufgeklappt
    await roh('3-stelle', async () => {
      await p.evaluate(() => { const alle = [...document.querySelectorAll('#ergebnis details .behoerde')].filter((x) => x.querySelector('address') && !/Familienkasse/.test(x.textContent));
        const karte = (x) => x.closest('#ergebnis details:not(details details)') || x.closest('details');
        const b = alle.find((x) => /^\s*Wohngeld/.test(karte(x).querySelector('summary').textContent)) || alle[0]; if (!b) throw new Error('keine Anschrift im Ergebnis');
        document.querySelectorAll('#ergebnis details[open]').forEach((d) => { d.open = false; });
        for (let e = b; e; e = e.parentElement) if (e.tagName === 'DETAILS') e.open = true;
        const k = karte(b).getBoundingClientRect(), r = b.getBoundingClientRect();
        window.scrollTo(0, Math.max(k.top, r.bottom - window.innerHeight + 170) + window.scrollY - 10); });
    });
    // Antragsmappe: Musterdaten eintragen (Geburtsdatum und Telefon stehen seit 1.10 eingeklappt unter „mehr“ und bleiben leer), Bild zeigt die Schritte (Anschreiben, Formulare, Unterlagen, Abschicken)
    await roh('6-mappe', async () => {
      await p.click('#mappeMake'); await p.fill('#p-name', 'Maria Muster'); await p.fill('#p-strasse', 'Hauptstr. 1'); await p.fill('#p-ort', '04109 Leipzig');
      await p.press('#p-ort', 'Tab'); await p.waitForTimeout(300); await zu('#mappeBody', 10);
    });
    await p.click('#mappeClose');
    // Pflege: Leistungen bei Pflegegrad 3
    await roh('5-pflege', async () => { await start(); await p.click('#goPflege'); await p.click('#pu-hilfe'); await p.locator('button:visible', { hasText: /^[3٣۳]$/ }).first().click(); await oben(); });
    // Fristen & Anträge (Start-Version; volle Fassung: „Mein Ordner“) → Fristen
    await roh('7-fristen', async () => { await p.click('#appnav [data-ansicht=ordner]'); await p.click('#or-fristen'); await oben(); });
    // Daten bleiben bei dir: Einstellungen → Sicherheit und Daten
    await roh('8-daten', async () => { await p.click('#appnav [data-ansicht=einst]'); await p.click('#einstListe [data-seite=sicher]'); await oben(); });
    // Andere Sprache: Ergebnis (Deutsch → Arabisch; Arabisch → Ukrainisch; sonst Arabisch)
    await start(); await p.click('#goLeistungen'); await sprache(L === 'ar' ? 'uk' : 'ar');
    await roh('9-sprachen', async () => { await zu('#ergebnis', 10); });
    await sprache(L);
    if (fehler.length) throw new Error('Skriptfehler in der App (' + L + '): ' + fehler.join(' | '));
    await p.context().close(); await bL.close();
    return { ordner };
  };

  // In Store-Formate setzen (je Sprache); Bildtexte aus tools/store-bilder-texte.js
  const MOTIVE = ['1-start', '2-ergebnis', '3-stelle', '4-bescheid', '5-pflege', ['6-mappe', 'nurIos'], '7-fristen', '8-daten', '9-sprachen', ['10-weg', 'nurIos']]; // Play: höchstens 8 Bilder, Apple höchstens 10
  const FORMATE = [['play', 1080, 1920], ['ios-6.9', 1320, 2868], ['ios-6.5', 1242, 2688]];
  const ANZ = require('../test/karten.js').length;
  const esc = (x) => String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const SCHRIFT = "'Nunito','Noto Sans Arabic',system-ui,sans-serif";
  const p2 = await b.newPage();
  const logoImg = 'data:image/svg+xml;base64,' + Buffer.from(LOGO).toString('base64');
  // Verkleinert die Schrift, bis nichts überläuft (lange Wörter, lange Sprachen); meldet, ob es am Ende passt
  const einpassen = (maxH) => p2.evaluate(async (mh) => { await document.fonts.ready; const kopf = document.getElementById('kopf');
    const zuGross = () => kopf.offsetHeight > mh || [...kopf.querySelectorAll('[data-fit]')].some((e) => e.scrollWidth > e.clientWidth + 1) || document.documentElement.scrollWidth > innerWidth;
    let n = 0; while (zuGross() && n < 30) { kopf.querySelectorAll('[data-fit]').forEach((e) => { e.style.fontSize = (parseFloat(getComputedStyle(e).fontSize) * 0.95) + 'px'; }); n++; }
    return { n, ok: !zuGross() }; }, maxH);
  const setzen = async (L, ordner) => {
    const T = TEXTE[L], rtl = TEXTE.RTL.includes(L), dir = rtl ? 'rtl' : 'ltr';
    const ers = (x) => esc(x.replace('{n}', ANZ).replace('{ordner}', ordner));
    for (const [fmt, w, h] of FORMATE) {
      const Z = D + L + '/' + fmt + '/'; fs.rmSync(Z, { recursive: true, force: true }); fs.mkdirSync(Z, { recursive: true });
      for (const mo of MOTIVE) {
        const [n, nur] = Array.isArray(mo) ? mo : [mo];
        if (nur === 'nurIos' && !fmt.startsWith('ios')) continue;
        const [titel, unter] = T.m[n];
        const img = 'data:image/png;base64,' + fs.readFileSync(D + L + '/roh/' + n + '.png').toString('base64');
        await p2.setViewportSize({ width: w, height: h });
        await p2.setContent(`<html lang="${L}" dir="${dir}"><head><style>${BILD_SCHRIFT}</style></head><body style="margin:0;width:${w}px;height:${h}px;background:${VERLAUF};font-family:${SCHRIFT};color:#fff;overflow:hidden;display:flex;flex-direction:column;align-items:center">
          <div id="kopf" style="padding:${h * 0.045}px ${w * 0.07}px ${h * 0.025}px;text-align:center;box-sizing:border-box;width:100%"><div data-fit style="font-size:${w * 0.072}px;font-weight:800;line-height:${rtl ? 1.4 : 1.15}">${ers(titel)}</div>
          <div data-fit style="font-size:${w * 0.038}px;font-weight:600;opacity:.92;margin-top:${h * 0.012}px;line-height:${rtl ? 1.55 : 1.3}">${ers(unter)}</div></div>
          <div style="flex:1;min-height:0;width:100%;display:flex;justify-content:center;align-items:center;padding-bottom:${h * 0.035}px;box-sizing:border-box" id="rahmen">
          <img src="${img}" id="bild" style="width:1px;height:1px;border-radius:${w * 0.045}px;box-shadow:0 20px 60px rgba(0,0,0,.35);background:#fff;display:block"></div></body></html>`); // ganzer Bildschirm samt Leiste, nichts abgeschnitten
        const fit = await einpassen(h * 0.26); // Kopf höchstens gut ein Viertel des Bildes, damit die Aufnahme groß bleibt
        if (!fit.ok) console.log('WARNUNG Bildtext passt nicht:', L, fmt, n);
        // Bild so groß wie möglich, ohne Rand und ohne Abschneiden (Seitenverhältnis der Aufnahme bleibt)
        await p2.evaluate((mw) => new Promise((ok) => { const i = document.getElementById('bild'); const f = () => { const r = document.getElementById('rahmen'); const cs = getComputedStyle(r);
          const hh = r.clientHeight - parseFloat(cs.paddingBottom); const k = Math.min(mw / i.naturalWidth, hh / i.naturalHeight); i.style.width = Math.floor(i.naturalWidth * k) + 'px'; i.style.height = Math.floor(i.naturalHeight * k) + 'px'; ok(); };
          if (i.complete) f(); else i.onload = f; }), w * 0.82);
        await p2.waitForTimeout(100);
        await p2.screenshot({ path: Z + n + '.png' });
      }
    }
    // Werbegrafik für Google Play (1024 x 500) in der Sprache
    const [z1, z2, z3, fuss] = T.werbung;
    await p2.setViewportSize({ width: 1024, height: 500 });
    await p2.setContent(`<html lang="${L}" dir="${dir}"><head><style>${BILD_SCHRIFT}</style></head><body style="margin:0;width:1024px;height:500px;overflow:hidden;background:linear-gradient(135deg,#13806e,#0a4f44);font-family:${SCHRIFT};color:#fffaf3;display:flex;align-items:center;gap:52px;padding:0 64px;box-sizing:border-box">
      <img src="${logoImg}" style="width:210px;height:210px;flex:none;border-radius:46px;box-shadow:0 14px 40px rgba(0,0,0,.35)">
      <div id="kopf" style="min-width:0;flex:1"><div style="font-size:66px;font-weight:800;letter-spacing:-1px;line-height:1" dir="ltr">SoLo</div><div data-fit style="font-size:26px;font-weight:600;opacity:.85;margin-top:4px;white-space:nowrap">${esc(T.name)}</div>
      <div data-fit style="font-size:34px;font-weight:800;margin-top:16px;line-height:${rtl ? 1.45 : 1.25}">${esc(z1)}<br>${esc(z2)}<br><span style="color:#ffc2ad">${esc(z3)}</span></div>
      <div data-fit style="font-size:24px;font-weight:600;margin-top:16px;opacity:.9">${esc(fuss)}</div></div></body></html>`);
    const fitW = await einpassen(470);
    if (!fitW.ok) console.log('WARNUNG Werbegrafik passt nicht:', L);
    await p2.waitForTimeout(100);
    await p2.screenshot({ path: D + L + '/play-werbegrafik-1024x500.png' });
  };

  for (const L of SPRACHEN) { const { ordner } = await aufnehmen(L); await setzen(L, ordner); console.log('Sprache fertig:', L); }

  // Symbol (512 x 512 für Play, 1024 x 1024 Vorlage für Apple), für alle Sprachen gleich
  for (const s of [512, 1024]) {
    await p2.setViewportSize({ width: s, height: s });
    await p2.setContent(`<html><body style="margin:0"><img src="${logoImg}" style="width:${s}px;height:${s}px;display:block"></body></html>`);
    await p2.waitForTimeout(100);
    await p2.screenshot({ path: D + (s === 512 ? 'play-symbol-512.png' : 'logo-1024.png') });
  }
  await b.close(); srv.close();
  console.log('fertig');
})().catch(async (e) => { console.log('FEHLER', e.message.split('\n')[0]); if (process.env.DEBUG && globalThis.__p) await globalThis.__p.screenshot({ path: D + 'fehler.png' }); process.exit(1); });

