// Store-Bilder der Start-Version (UMFANG=start, docs/STORE-START.md): zuerst npm run build:app:start (oder UMFANG=start node scripts/build-app.js),
// dann node tools/store-bilder.js (Ergebnis in store-bilder/ bzw. AUSGABE=<Ordner>, nicht im Repo). Ohne „Geld und Schulden“ und „Ich ziehe aus“.
// Rohe Aufnahmen der Store-App (app/www, mit nachgeahmten Capacitor-Plugins, Android), Musterdaten („Maria Muster“, Musterbescheid, Muster-Fristen,
// Muster-PLZ 04109 Leipzig: zeigt, dass die Stelle per PLZ auch außerhalb Bayerns kommt).
// Danach mit Überschrift in die Store-Formate gesetzt: play (1080 x 1920, 8 Bilder), ios-6.9 (1320 x 2868) und ios-6.5 (1242 x 2688, je 10 Bilder).
// Die Aufnahme steht ganz im Rahmen (samt Leiste unten), nichts wird abgeschnitten. DEBUG=1 legt bei einem Fehler store-bilder/fehler.png ab.
// Logo: tools/logo/sprechblase.svg. Farbe der Bilder passend zum Design „Warm und menschlich“ (Petrol, Creme, Koralle).
//
// Variante „SoLo Pflege & Rente“ (docs/STORE-PFLEGE.md): zuerst VARIANTE=pflege npm run build:app (oder VARIANTE=pflege node scripts/build-app.js),
// dann VARIANTE=pflege node tools/store-bilder.js. Eigene Motive (zwei Einstiege, Ergebnis, Pflegegrad einschätzen, Pflegekasse, Angehörige, Brief,
// Daten, nur iOS: Arabisch), Bildtexte in Sie-Form, Pflege-Blau, Symbol mit Herz (wie tools/mkicon-pflege.js). Musterdaten: allein lebend, Jahrgang 1948,
// Pflegegrad 2, Rente 850 €, Miete 480 €, Muster-PLZ 04109 Leipzig; kein Name, keine echte Person. Formate wie SoLo: play 8 Bilder, ios je 9.
// CHROME_PFAD=<Datei> nimmt einen eigenen Chromium statt den von Playwright.
const menueKlick = require('../test/menue-klick.js');
const { kachel } = require('../test/brief-wahl.js');
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const D = (process.env.AUSGABE ? path.resolve(process.env.AUSGABE) : path.join(__dirname, '..', 'store-bilder')) + '/'; fs.mkdirSync(D, { recursive: true });
const http = require('http');
const WWW = path.join(__dirname, '..', 'app', 'www');
// Nachgeahmte Plugins wie in test/app-test.js; die Plattform bestimmt, welche Knöpfe die App zeigt
// Aufnahmen der Variante „SoLo Pflege & Rente“. Gibt die Motive zurück: [Datei, Überschrift, Unterzeile, 'nurIos'?] (Sie-Form, kein Preis,
// kein medizinisches Versprechen: docs/ZWECKBESTIMMUNG-PFLEGE.md; kein Bild mit Widerspruch).
async function pflegeAufnahmen({ p, roh, zu, oben, start, sprache }) {
  const sichtbar = (sel) => p.isVisible(sel).catch(() => false);
  await roh('1-start', async () => { await oben(); }); // Gruß, zwei Einstiege, darunter der Hinweis „Erste Orientierung, keine Rechtsberatung“
  await p.click('#firstOk').catch(() => {});
  await roh('2-selbst', async () => { await p.click('#goSelbst'); await oben(); });
  // Leistungs-Check mit Musterdaten: Frage für Frage (Antworten über den Fragetext; unbekannte Frage: „Nichts davon“, überspringen oder weiter)
  await p.click('#sen-selbst-check'); await p.click('.sen-inhalt [data-sen-ziel="check"]');
  const ANTWORT = [
    [/allein oder mit Partner/, { wahl: 'Allein' }], [/Kinder unter 25/, { wahl: 'Nein' }], [/geboren/, { zahl: '1948' }], [/einen Pflegegrad/, { wahl: 'Pflegegrad 2' }],
    [/eine Behinderung/, { wahl: 'Nein' }], [/Miete im Monat/, { zahl: '480' }], [/Heizkosten/, { zahl: '70' }], [/Postleitzahl/, { zahl: '04109' }], [/Stimmt Ihr Wohnort/, { wahl: 'Ja, stimmt' }],
    [/Was ist das Einkommen/, { wahl: 'Rente oder Pension' }], [/vor Abzügen|brutto/i, { zahl: '850' }], [/auf dem Konto an/, { zahl: '760' }], [/Erspartes/, { zahl: '2000' }]];
  let pruefFrage = '';
  for (let i = 0; i < 45; i++) {
    const f = await p.evaluate(() => { const e = document.getElementById('sfFrage'); return e && e.offsetParent !== null ? e.textContent : ''; });
    if (!f || /^Ihre Angaben/.test(f)) break;
    const a = (ANTWORT.find((x) => x[0].test(f)) || [])[1];
    if (/einen Pflegegrad/.test(f)) pruefFrage = f;
    if (a && a.wahl) { await p.click(`#schritte [data-i] >> text="${a.wahl}"`); if (await sichtbar('#sfWeiter')) await p.click('#sfWeiter').catch(() => {}); }
    else if (a && a.zahl) { await p.fill('#sfIn', a.zahl); await p.click('#sfWeiter'); }
    else if (await sichtbar('#sfNichts')) await p.click('#sfNichts');
    else if (await sichtbar('#sfSkip')) await p.click('#sfSkip');
    else await p.click('#sfWeiter');
    await p.waitForFunction((alt) => { const e = document.getElementById('sfFrage'); return !e || e.offsetParent === null || e.textContent !== alt; }, f, { timeout: 4000 }).catch(() => {});
  }
  if (!pruefFrage) throw new Error('Pflege: Fragepfad hat sich geändert (Frage zum Pflegegrad nicht gefunden)');
  // „Ihre Angaben“ → Ergebnis
  await p.evaluate(() => { const k = [...document.querySelectorAll('#schritte button, #sfWeiter')].filter((e) => e.offsetParent !== null && !/Zurück|ändern/.test(e.textContent)); (k.find((e) => /Ergebnis|Weiter|zeigen/.test(e.textContent)) || k[k.length - 1]).click(); });
  await p.waitForFunction(() => { const c = document.querySelector('#cards .card'); return c && c.offsetParent !== null; }, null, { timeout: 8000 });
  await roh('3-ergebnis', async () => { await zu('#ergebnis', 10); });
  // Pflegegrad einschätzen: erste Frage zum Alltag (Ich pflege einen Angehörigen → Pflegegrad → einschätzen)
  await start(); await p.click('#goAngeh');
  await roh('6-angeh', oben);
  await p.click('#sen-angeh-hilfen'); await p.waitForTimeout(300); await oben(); await p.screenshot({ path: D + 'roh-6b-hilfen.png' });
  await start(); await p.click('#goSelbst'); await p.click('#sen-selbst-pflege');
  await roh('5-pflegekasse', async () => { await p.click('#sen-pflegegrad-pflege'); await p.waitForTimeout(300); const pg = p.locator('button:visible', { hasText: /^(Pflegegrad )?2$/ }).first(); if (await pg.count()) await pg.click(); await oben(); });
  await start(); await p.click('#goSelbst'); await p.click('#sen-selbst-pflege');
  await roh('4-pflegegrad', async () => {
    await p.click('#sen-pflegegrad-schaetzen'); await p.waitForTimeout(400);
    // Alter der gepflegten Person (Muster: 78 Jahre), dann weiter bis zur ersten Frage mit Antworten zum Ankreuzen
    for (let i = 0; i < 6; i++) {
      const lage = await p.evaluate(() => { const v = (e) => e.offsetParent !== null, w = document.getElementById('v-pflege');
        return { zahl: [...w.querySelectorAll('input[type=number], input[inputmode=numeric]')].filter(v).length, wahl: [...w.querySelectorAll('input[type=radio], [role=radio]')].filter(v).length }; });
      if (lage.wahl >= 3) break;
      if (lage.zahl) await p.locator('#v-pflege input[type=number]:visible, #v-pflege input[inputmode=numeric]:visible').first().fill('78');
      const k = p.locator('#v-pflege button:visible', { hasText: /^Weiter|Los geht|Starten|Beginnen/ }).first();
      if (!(await k.count())) break; await k.click(); await p.waitForTimeout(300);
    }
    await oben();
  });
  // Brief bekommen: Auswahl der Absender
  await start(); await p.click('#goSelbst');
  await roh('7-brief', async () => { await p.click('#sen-selbst-brief'); await p.waitForTimeout(300); await oben(); });
  // Daten bleiben bei Ihnen
  await roh('8-daten', async () => { await menueKlick(p, '#appnav [data-ansicht=einst]'); await p.click('#einstListe [data-seite=sicher]'); await oben(); });
  // Arabisch: Startseite (rechts nach links)
  await start(); await sprache('ar'); await p.waitForTimeout(600);
  await roh('9-sprachen', oben);
  await sprache('de'); await p.waitForTimeout(300);
  return [
    ['1-start', 'Hilfe bei Pflege und im Alter', 'Für Sie und für pflegende Angehörige. Offline, ohne Konto'],
    ['2-selbst', 'Zwei klare Wege', 'Große Schrift, große Knöpfe, Anrede „Sie“'],
    ['3-ergebnis', 'Welche Hilfen stehen Ihnen zu?', 'Wenige Fragen, eine Einschätzung mit ungefährem Betrag'],
    ['4-pflegegrad', 'Pflegegrad einschätzen', 'Nach den gesetzlichen Punkten. Es entscheidet die Pflegekasse'],
    ['5-pflegekasse', 'Was zahlt die Pflegekasse?', 'Leistungen je Pflegegrad, verständlich erklärt'],
    ['6-angeh', 'Sie pflegen einen Angehörigen?', 'Entlastung, Auszeit, Rente für Pflegende'],
    ['7-brief', 'Brief von Kasse oder Amt?', 'Die App erklärt den Brief und merkt die Frist'],
    ['8-daten', 'Ihre Daten bleiben bei Ihnen', 'Offline. Ohne Konto. Verschlüsselt auf Ihrem Gerät'],
    ['9-sprachen', 'In 11 Sprachen', 'Amtsbegriffe bleiben deutsch', 'nurIos']]; // Play: höchstens 8 Bilder
}
const MOCK = (pl) => { const st = {}; const ok = () => Promise.resolve({});
  // Geräteschlüssel wie Keystore/Schlüsselbund (Einstellungen zeigen dann „Verschlüsselt gespeichert“ wie in der echten App)
  const sk = btoa(String.fromCharCode.apply(null, crypto.getRandomValues(new Uint8Array(32))));
  window.Capacitor = { getPlatform: () => pl, isNativePlatform: () => true, Plugins: {
    Preferences: { get: (o) => Promise.resolve({ value: o.key in st ? st[o.key] : null }), set: (o) => { st[o.key] = o.value; return Promise.resolve(); }, remove: (o) => { delete st[o.key]; return Promise.resolve(); }, keys: () => Promise.resolve({ keys: Object.keys(st) }) },
    Share: { share: ok }, SoloSchluessel: { holen: () => Promise.resolve({ schluessel: sk, neu: false }) }, Filesystem: { writeFile: () => Promise.resolve({ uri: 'file:///x' }), deleteFile: ok }, PdfAusgabe: { drucken: ok, speichern: ok } } }; };
const PFLEGE = process.env.VARIANTE === 'pflege';
// Symbol der Variante: Sprechblase mit Haken auf Pflege-Blau, Herz unten rechts (gleiche Zeichnung wie tools/mkicon-pflege.js)
const LOGO_PFLEGE = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="#3d67a3"/><path d="M30 26h40a12 12 0 0 1 12 12v20a12 12 0 0 1-12 12H50L36 82V70h-6a12 12 0 0 1-12-12V38a12 12 0 0 1 12-12z" fill="#fffaf3"/>' +
  '<path d="M37 48l9 9 18-18" fill="none" stroke="#ff7a59" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="74" cy="74" r="15" fill="#fffaf3" stroke="#3d67a3" stroke-width="3"/>' +
  '<path d="M74 84l-8.2-8.1a5.3 5.3 0 0 1 7.5-7.5l.7.7.7-.7a5.3 5.3 0 0 1 7.5 7.5z" fill="#ff7a59"/></svg>';
const LOGO = PFLEGE ? LOGO_PFLEGE : fs.readFileSync(path.join(__dirname, 'logo', 'sprechblase.svg'), 'utf8');
const VERLAUF = PFLEGE ? 'linear-gradient(160deg,#3d67a3,#23507f)' : 'linear-gradient(160deg,#13806e,#0a4f44)';
(async () => {
  if (!fs.existsSync(path.join(WWW, 'index.html'))) throw new Error('app/www fehlt: zuerst ' + (PFLEGE ? 'VARIANTE=pflege npm run build:app' : 'npm run build:app:start'));
  const istPflege = fs.existsSync(path.join(WWW, 'variante.json')) && JSON.parse(fs.readFileSync(path.join(WWW, 'variante.json'), 'utf8')).id === 'pflege';
  if (PFLEGE && !istPflege) throw new Error('app/www ist nicht SoLo Pflege & Rente: zuerst VARIANTE=pflege npm run build:app');
  if (!PFLEGE && istPflege) throw new Error('app/www ist SoLo Pflege & Rente: mit VARIANTE=pflege aufrufen oder zuerst npm run build:app:start');
  if (!PFLEGE && !/umfang-start/.test(fs.readFileSync(path.join(WWW, 'index.html'), 'utf8'))) throw new Error('app/www ist nicht die Start-Version: zuerst npm run build:app:start');
  const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split(/[?#]/)[0]); const f = path.join(WWW, u === '/' ? 'index.html' : u);
    if (!f.startsWith(WWW)) { r.writeHead(403); r.end(); return; }
    fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html; charset=utf-8' : f.endsWith('.js') || f.endsWith('.mjs') ? 'text/javascript' : f.endsWith('.woff2') ? 'font/woff2' : 'application/octet-stream' }); r.end(d); }); }).listen(0);
  const APP = 'http://localhost:' + srv.address().port + '/index.html';
  const b = await chromium.launch(process.env.CHROME_PFAD ? { executablePath: process.env.CHROME_PFAD } : {});
  const neu = async (pl) => { const c = await b.newContext({ viewport: { width: 390, height: 760 }, deviceScaleFactor: 3, locale: 'de-DE' }); await c.addInitScript(MOCK, pl); return c.newPage(); };
  // Seit 1.9: Name und Anschrift erst in der Antragsmappe (#helper), beim Leistungs-Check zuerst die Wahl „Schritt für Schritt / Alles auf einer Seite“
  // (#sfWegSchritt, #sfWegAlles; gemerkt in lotse.checkWeg). Fristen kommen nur per Knopf „Frist merken“ aus „Brief prüfen“ in „Mein Ordner“.
  const p = await neu('android'); p.setDefaultTimeout(8000);
  const fehler = []; p.on('pageerror', (e) => fehler.push(e.message));
  const roh = async (name, fn) => { await fn(); await p.waitForTimeout(400); await p.screenshot({ path: D + 'roh-' + name + '.png' }); };
  const zu = async (sel, off = 0) => p.evaluate(([s, o]) => { const e = document.querySelector(s); window.scrollTo(0, e.getBoundingClientRect().top + window.scrollY - o); }, [sel, off]);
  const oben = () => p.evaluate(() => window.scrollTo(0, 0));
  const start = async () => { await menueKlick(p, '#appnav [data-ansicht=start]'); await oben(); };
  const sprache = (x) => p.evaluate((l) => { const s = document.getElementById('lang'); s.value = l; s.dispatchEvent(new Event('change', { bubbles: true })); }, x);
  const datum = (n) => new Date(Date.now() + n * 864e5); // Fristen relativ zu heute, damit sie offen sind
  const tt = (d) => d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });

  globalThis.__p = p;
  await p.goto(APP);
  let MOTIVE;
  if (PFLEGE) MOTIVE = await pflegeAufnahmen({ p, roh, zu, oben, start, sprache });
  else {
  await p.click('#firstOk').catch(() => {});
  await roh('1-start', async () => { await start(); await zu('#goLeistungen', 120); }); // Begrüßung, großer Knopf und die Kacheln mit Text
  // Leistungs-Check: „Los geht's“ startet gleich Frage 1; für die übrigen Bilder „Alles auf einer Seite“ (Schalter in Einstellungen)
  await p.click('#goLeistungen'); await roh('10-weg', oben); await p.evaluate(() => document.getElementById('sfAllesBtn').click());
  // Brief prüfen: Musterbescheid nachrechnen (Beispiel), dann zwei Fristen merken (Unterlagen nachreichen, Widerspruch gegen Bescheid)
  await start(); await p.click('#goBriefe');
  await roh('4-bescheid', async () => {
    await kachel(p, '#brief-jc'); if (await p.isVisible('#elSelbst')) await p.click('#elSelbst');
    await p.evaluate(() => document.querySelector('#p-bescheid [id$="-beispiel"]').click());
    await zu('#bs-erg', 10);
  });
  await p.click('#briefZurueck'); await kachel(p, '#brief-jc'); await p.check('input[value=mit]');
  await p.fill('#bs-art-tag', datum(12).toISOString().slice(0, 10)); await p.press('#bs-art-tag', 'Tab');
  await p.click('.fri-merken button:has-text("Frist merken")');
  await p.click('#briefZurueck'); await kachel(p, '#brief-jc'); await p.check('input[value=bescheid]'); if (await p.isVisible('#elAnders')) await p.click('#elAnders'); await p.click('#elPaste');
  await p.fill('#elText', 'Jobcenter Musterstadt\nDatum: ' + tt(datum(-3)) + '\nBescheid über Leistungen zur Sicherung des Lebensunterhalts\nRechtsbehelfsbelehrung: Gegen diesen Bescheid kann innerhalb eines Monats nach Bekanntgabe Widerspruch erhoben werden.');
  await p.click('#elLesen'); await p.waitForTimeout(300);
  await p.click('.fri-merken button:has-text("Frist merken")');
  await p.click('#briefZurueck');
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
  await roh('5-pflege', async () => { await start(); await p.click('#goPflege'); await p.click('#pu-hilfe'); await p.locator('button:visible', { hasText: /^3$/ }).first().click(); await oben(); });
  // Mein Ordner (seit 13.12.2026 in allen Fassungen) → Fristen
  await roh('7-fristen', async () => { await menueKlick(p, '#appnav [data-ansicht=ordner]'); await p.click('#or-fristen'); await oben(); });
  // Daten bleiben bei dir: Einstellungen → Sicherheit und Daten (Stil 4: über das Zahnrad oben rechts)
  await roh('8-daten', async () => { await menueKlick(p, '#navEinst'); await p.click('#einstListe [data-seite=sicher]'); await oben(); });
  // Arabisch: Ergebnis
  await start(); await p.click('#goLeistungen'); await sprache('ar');
  await roh('9-sprachen', async () => { await zu('#ergebnis', 10); });
  await sprache('de');
  MOTIVE = [
    ['1-start', 'Welche Hilfen stehen dir zu?', 'Und wo musst du hin? Offline, ohne Konto'],
    ['2-ergebnis', require('../test/karten.js').length + ' Leistungen geprüft', 'Mit ungefährem Betrag und klarer Einschätzung'],
    ['3-stelle', 'Wo muss ich hin?', 'Die zuständige Stelle per Postleitzahl – bundesweit, ohne Internet'],
    ['4-bescheid', 'Brief vom Amt?', 'Zeigt, was eine Beratung prüfen sollte, und merkt die Frist'],
    ['5-pflege', 'Was steht dir bei Pflege zu?', 'Leistungen je Pflegegrad, Pflegegrad einschätzen'],
    ['6-mappe', 'Anträge fertig zum Abschicken', 'Schritt für Schritt: Anschreiben, Formulare, Unterlagen', 'nurIos'],
    ['7-fristen', 'Fristen im Blick', 'In „Mein Ordner“: was bis wann zu tun ist'],
    ['8-daten', 'Deine Daten bleiben bei dir', 'Offline. Ohne Konto. Verschlüsselt auf deinem Handy'],
    ['9-sprachen', 'In 13 Sprachen', 'Amtsbegriffe bleiben deutsch, damit du sie wiedererkennst'],
    ['10-weg', 'Eine Frage pro Seite', 'Oder alles auf einer Seite, wie es dir lieber ist', 'nurIos']]; // Play: höchstens 8 Bilder, Apple höchstens 10
  }
  if (fehler.length) throw new Error('Skriptfehler in der App: ' + fehler.join(' | '));

  // In Store-Formate setzen
  const FORMATE = [['play', 1080, 1920], ['ios-6.9', 1320, 2868], ['ios-6.5', 1242, 2688]];
  const p2 = await b.newPage();
  for (const [fmt, w, h] of FORMATE) {
    fs.rmSync(D + fmt, { recursive: true, force: true }); fs.mkdirSync(D + fmt, { recursive: true });
    for (const [n, titel, unter, nur] of MOTIVE) {
      if (nur === 'nurIos' && !fmt.startsWith('ios')) continue;
      const img = 'data:image/png;base64,' + fs.readFileSync(D + 'roh-' + n + '.png').toString('base64');
      await p2.setViewportSize({ width: w, height: h });
      await p2.setContent(`<html><body style="margin:0;width:${w}px;height:${h}px;background:${VERLAUF};font-family:system-ui,sans-serif;color:#fff;overflow:hidden;display:flex;flex-direction:column;align-items:center">
        <div style="padding:${h * 0.045}px ${w * 0.07}px ${h * 0.025}px;text-align:center"><div style="font-size:${w * 0.072}px;font-weight:800;line-height:1.15">${titel}</div>
        <div style="font-size:${w * 0.038}px;opacity:.92;margin-top:${h * 0.012}px;line-height:1.3">${unter}</div></div>
        <div style="flex:1;min-height:0;width:100%;display:flex;justify-content:center;align-items:center;padding-bottom:${h * 0.035}px;box-sizing:border-box" id="rahmen">
        <img src="${img}" id="bild" style="border-radius:${w * 0.045}px;box-shadow:0 20px 60px rgba(0,0,0,.35);background:#fff;display:block"></div></body></html>`); // ganzer Bildschirm samt Leiste, nichts abgeschnitten
      // Bild so groß wie möglich, ohne Rand und ohne Abschneiden (Seitenverhältnis der Aufnahme bleibt)
      await p2.evaluate((mw) => new Promise((ok) => { const i = document.getElementById('bild'); const f = () => { const r = document.getElementById('rahmen'); const cs = getComputedStyle(r);
        const hh = r.clientHeight - parseFloat(cs.paddingBottom); const k = Math.min(mw / i.naturalWidth, hh / i.naturalHeight); i.style.width = Math.floor(i.naturalWidth * k) + 'px'; i.style.height = Math.floor(i.naturalHeight * k) + 'px'; ok(); };
        if (i.complete) f(); else i.onload = f; }), w * 0.82);
      await p2.waitForTimeout(100);
      await p2.screenshot({ path: D + fmt + '/' + n + '.png' });
    }
  }
  // Symbol (512 x 512 für Play, 1024 x 1024 Vorlage für Apple) und Werbegrafik für Google Play (1024 x 500)
  const logoImg = 'data:image/svg+xml;base64,' + Buffer.from(LOGO).toString('base64');
  for (const s of [512, 1024]) {
    await p2.setViewportSize({ width: s, height: s });
    await p2.setContent(`<html><body style="margin:0"><img src="${logoImg}" style="width:${s}px;height:${s}px;display:block"></body></html>`);
    await p2.waitForTimeout(100);
    await p2.screenshot({ path: D + (s === 512 ? 'play-symbol-512.png' : 'logo-1024.png') });
  }
  await p2.setViewportSize({ width: 1024, height: 500 });
  await p2.setContent(`<html><body style="margin:0;width:1024px;height:500px;background:${PFLEGE ? 'linear-gradient(135deg,#3d67a3,#23507f)' : 'linear-gradient(135deg,#13806e,#0a4f44)'};font-family:system-ui,sans-serif;color:#fffaf3;display:flex;align-items:center;gap:52px;padding:0 76px;box-sizing:border-box">
    <img src="${logoImg}" style="width:210px;height:210px;border-radius:46px;box-shadow:0 14px 40px rgba(0,0,0,.35)">
    ${PFLEGE ? `<div><div style="font-size:66px;font-weight:800;letter-spacing:-1px;line-height:1">SoLo</div><div style="font-size:30px;font-weight:600;opacity:.9;margin-top:4px">Pflege &amp; Rente</div>
    <div style="font-size:34px;font-weight:700;margin-top:16px;line-height:1.25">Hilfen bei Pflege.<br>Geld im Alter.<br><span style="color:#ffc2ad">Briefe verstehen.</span></div>
    <div style="font-size:24px;margin-top:16px;opacity:.9">Offline · ohne Konto · große Schrift</div></div>` : `<div><div style="font-size:66px;font-weight:800;letter-spacing:-1px;line-height:1">SoLo</div><div style="font-size:26px;font-weight:600;opacity:.85;margin-top:4px">Sozialleistungslotse</div>
    <div style="font-size:34px;font-weight:700;margin-top:16px;line-height:1.25">Hilfen finden.<br>Stelle per PLZ.<br><span style="color:#ffc2ad">Briefe verstehen.</span></div>
    <div style="font-size:24px;margin-top:16px;opacity:.9">Bundesweit · offline · ohne Konto · 13 Sprachen</div></div>`}</body></html>`);
  await p2.waitForTimeout(100);
  await p2.screenshot({ path: D + 'play-werbegrafik-1024x500.png' });
  await b.close(); srv.close();
  console.log('fertig');
})().catch(async (e) => { console.log('FEHLER', e.message.split('\n')[0]); if (process.env.DEBUG && globalThis.__p) await globalThis.__p.screenshot({ path: D + 'fehler.png' }); process.exit(1); });

