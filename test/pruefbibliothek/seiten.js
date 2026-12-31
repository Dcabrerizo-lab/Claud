// Prüfbibliothek Oberfläche (Auftrag David 12.12.2026, Prüfpyramide Stufe 1): gemeinsames Hilfsmodul der Seiten-Prüfungen
// test/pruefbibliothek/oberflaeche-*.js. Enthält
//  - FASSUNGEN: Start-Version (UMFANG=start, Du), Vollversion (Du), SoLo Pflege & Rente (VARIANTE=pflege, Sie, Tippziele 48 px)
//  - die Seitenkarte (oberflaeche-karte.json): Klickweg zu jeder erreichbaren Seite je Fassung. Sie stammt aus der Klick-Vollabdeckung
//    (tools/freigabe/klick-abdeckung.js, Freigabe-Prüfung 10, Feld „karte“) und wird mit
//      node test/pruefbibliothek/oberflaeche-seiten.js --karte-neu [start,voll,pflege]   (läuft je Fassung 10–15 min)
//    erneuert. Zusätzlich Zusatzseiten mit gespeicherten Angaben (Ergebnis mit Haushalt, Antragsmappe, Einfache Version), die die
//    Klickrunde aus leerem Speicher nicht erreicht. Seite nicht mehr erreichbar → Befund „Karte veraltet“ (Karte neu erzeugen).
//  - Sitzung: Browser-Fenster mit festem Zustand (Sprache, Einfache Sprache, Schriftgröße, Breite), Seite über den Klickweg öffnen
//  - Prüfungen in der Seite (im Browser ausgeführt): siehe pruefeSeite()
//  - Sammler mit Ampel und bekannten Funden (oberflaeche-bekannte-funde.json): bekannter Fund = GELB, neuer Fund = ROT, bekannter Fund,
//    der nicht mehr auftritt = ROT („behoben – Eintrag löschen“). Warnlisten (Wortzahl in Start/Voll, Design) sind nur Hinweise.
// Echte App-Fehler werden hier NICHT behoben (Prüfzweig); behoben wird in src/ von einer Sitzung mit Auftrag.
/* global window, document, getComputedStyle, localStorage, sessionStorage, history, navigator, location, CSS, NodeFilter */
'use strict';
const fs = require('fs');
const path = require('path');
const PW = require('playwright');
// BROWSER=webkit|firefox (Qualitätstor Punkt 7, test/test-browser-engines.js): dieselben Seiten in der Technik der iPhone-App bzw. in Firefox
const ENGINE = process.env.BROWSER || 'chromium';
const KLICK = require('../../tools/freigabe/klick-abdeckung.js');
const BILD = require('../../tools/bildvergleich.js');

const WURZEL = path.join(__dirname, '..', '..');
const KARTE_DATEI = path.join(__dirname, 'oberflaeche-karte.json');
const FUNDE_DATEI = path.join(__dirname, 'oberflaeche-bekannte-funde.json');

const FASSUNGEN = {
  start: { id: 'start', name: 'SoLo Start-Version', datei: 'solo-start.html', bau: 'UMFANG=start node scripts/build.js', anrede: 'du', tipp: 44, woerter: 400, wortStreng: false }
};
const RTL = ['ar', 'fa', 'fa-AF', 'ps'];
// Haushalt für Zusatzseiten (wie tools/bildvergleich.js, tools/freigabe/design.js)
const HH = { adults: 2, kids: 2, kidsU6: 1, kids14: 0, young: 0, ek1Art: 'lohn', ek1Brutto: '2400', ek1Netto: '1750', ek2Art: 'rente', ek2Brutto: '700', ek2Netto: '640', miete: '850', plz: '90402', vermoegen: '2000', gebJahr: '1962', pflegegrad: '2', bezug: {} };
const MIT_HH = { 'lotse.state': JSON.stringify({ s: HH, p: {}, e: true }) };
// Zusatzseiten (nicht aus leerem Speicher erreichbar): hash = Ansicht, speicher = gespeicherte Angaben, klick = CSS-Selektoren nacheinander
const ZUSATZ = [
  { seite: '+ Ergebnis mit Haushalt', hash: 'leistungen', speicher: MIT_HH },
  { seite: '+ Antragsmappe', hash: 'leistungen', klick: ['#p1', '#mappeMake'] },
  { seite: '+ Meine Anträge mit Haushalt', hash: 'ordner', speicher: Object.assign({ 'lotse.antraege': '{"v":1,"a":{"wohngeld":{"s":"vor"}}}' }, MIT_HH), klick: ['#or-antraege'], nur: ['start', 'voll'] },
  { seite: '+ Einfache Version', hash: 'start', klick: ['#einfachBtn'], nur: ['start', 'voll'] },
  // Berater-Arbeitsplatz (Profi-Lizenz, Beratungsmodus; src/faelle.js, 13.12.2026): App mit Test-Schlüssel (lizenz: true, lizenzUrl), dann Lizenz
  // einlesen und Beratungsmodus an. 50 Fälle mit Fristen und Anträgen; Menü links ab 1024 px, Karten auf dem Handy.
  { seite: '+ Berater: Fälle (0)', hash: 'start', lizenz: true, nur: ['start'] },
  { seite: '+ Berater: Fälle (50)', hash: 'start', lizenz: true, speicher: faelleSpeicher(50), nur: ['start'] },
  { seite: '+ Berater: Mein Ordner (50)', hash: 'start', lizenz: true, speicher: faelleSpeicher(50), klick: ['#appnav [data-ansicht="ordner"]'], nur: ['start'] }
];
// 50 Fälle (Namen, Fristen in -2 … 70 Tagen, Anträge mit Status), Speicherform wie src/vorgaenge.js (geöffneter Fall zusätzlich klar)
function faelleSpeicher(n) {
  const NAMEN = ['Familie Yilmaz', 'Herr Petrov', 'Frau Haddad', 'M. Nowak', 'Familie Okafor', 'Frau Schulz', 'Herr Demir', 'A. Rahimi', 'Familie Kovač', 'Frau Ionescu'];
  const FR = [3, 9, null, 21, null, 6, 40, null, 14, -2], ST = ['wid', 'bescheid', null, 'ab', null, 'vor'];
  const tag = (d) => { const x = new Date(); x.setHours(12, 0, 0, 0); x.setDate(x.getDate() + d); return x.toISOString().slice(0, 10); };
  const jetzt = Date.now(), liste = [];
  for (let i = 0; i < n; i++) {
    const d = {}, f = FR[i % 10] == null ? null : FR[i % 10] + Math.floor(i / 10) * 7;
    if (f != null) d['lotse.fristliste'] = JSON.stringify({ v: 1, e: [{ id: 'f' + i, art: 'eigen', titel: ['Widerspruch Wohngeld', 'Unterlagen Jobcenter', 'Weiterbewilligung Bürgergeld'][i % 3], basis: { fest: tag(f) }, neu: 1 }] });
    if (ST[i % 6]) d['lotse.antraege'] = JSON.stringify({ v: 1, a: { wohngeld: { s: ST[i % 6] } } });
    liste.push({ id: ('00000000000' + i.toString(16)).slice(-12), name: NAMEN[i % 10] + (i >= 10 ? ' ' + (Math.floor(i / 10) + 1) : ''), erstellt: jetzt - i * 86400000, geaendert: jetzt - i * 3600000, daten: d });
  }
  const o = { 'lotse.vorgaenge': JSON.stringify({ v: 1, tage: 0, zuletzt: 0, klar: { aktiv: liste[0].id, liste } }) };
  Object.assign(o, liste[0].daten);
  return o;
}
// App mit eingesetztem Test-Schlüssel (test/profi-testlizenz.js; nie ein Schlüssel im Repo) als Kopie im Temp-Ordner, mit den Sprachdateien
let LIZ = null;
const LIZ_URL = {};
async function lizenzUrl(f) {
  if (LIZ_URL[f]) return LIZ_URL[f];
  LIZ = LIZ || await require('../profi-testlizenz.js').testLizenzen();
  const dir = fs.mkdtempSync(path.join(require('os').tmpdir(), 'pb-liz-'));
  fs.readdirSync(path.join(WURZEL, 'dist')).filter((x) => /^i18n.*\.js$/.test(x)).forEach((x) => fs.copyFileSync(path.join(WURZEL, 'dist', x), path.join(dir, x)));
  const ziel = path.join(dir, FASSUNGEN[f].datei);
  fs.writeFileSync(ziel, LIZ.html(fs.readFileSync(appDatei(f), 'utf8')));
  return (LIZ_URL[f] = 'file://' + ziel);
}

let FREI = '';
function freiUrl(f) {
  if (FREI) return FREI; const ziel = path.join(WURZEL, 'dist', 'solo-start.frei-pb-' + process.pid + '.html'); fs.writeFileSync(ziel, require('../pruefung-frei.js').ersetzt(fs.readFileSync(appDatei(f), 'utf8')));
  process.on('exit', () => { try { fs.unlinkSync(ziel); } catch (e) { /* schon weg */ } }); return (FREI = 'file://' + ziel);
}

const lies = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const karte = () => (fs.existsSync(KARTE_DATEI) ? lies(KARTE_DATEI) : { fassungen: {} });
// Seitenliste einer Fassung: Karte + Zusatzseiten. Filter über PB_SEITEN (Teil des Seitennamens, Komma-Liste) für lokale Läufe.
function seiten(f) {
  const k = karte().fassungen[f] || [];
  let s = k.map((x) => Object.assign({ quelle: 'karte' }, x)).concat(ZUSATZ.filter((z) => !z.nur || z.nur.includes(f)).map((z) => Object.assign({ quelle: 'zusatz', weg: [] }, z)));
  if (process.env.PB_SEITEN) { const w = process.env.PB_SEITEN.split(','); s = s.filter((x) => w.some((y) => x.seite.includes(y))); }
  if (process.env.PB_MAX) s = s.slice(0, Number(process.env.PB_MAX));
  return s;
}
const fassungenAusArgs = (argv) => {
  const a = argv.find((x) => /^(start|voll|pflege)(,(start|voll|pflege))*$/.test(x));
  return a ? a.split(',') : ['start'];
};
const appDatei = (f) => path.join(WURZEL, 'dist', FASSUNGEN[f].datei);
function pruefeDist(fs_) {
  const fehlt = fs_.filter((f) => !fs.existsSync(appDatei(f)));
  if (fehlt.length) { console.log('FEHLER: gebaute App fehlt: ' + fehlt.map((f) => 'dist/' + FASSUNGEN[f].datei + ' (' + FASSUNGEN[f].bau + ')').join(', ')); process.exit(2); }
}

// ---------- Browser ----------
const starte = () => PW[ENGINE].launch(ENGINE === 'chromium' && process.env.CHROME_PFAD ? { executablePath: process.env.CHROME_PFAD } : {});

// Sitzung: ein Browser-Fenster je Fassung und Einstellung. opt: { breite, hoehe, sprache, einfach, schrift200, gross }
async function sitzung(browser, f, opt) {
  opt = Object.assign({ breite: 390, hoehe: 800, sprache: 'de' }, opt || {});
  const ctx = await browser.newContext({ viewport: { width: opt.breite, height: opt.hoehe }, locale: 'de-DE', timezoneId: 'Europe/Berlin', reducedMotion: 'reduce', bypassCSP: true, hasTouch: true });
  const netz = [], fehler = [];
  await ctx.route((u) => !/^(file|data|blob|about):/.test(u.protocol || String(u)), (r) => { netz.push(r.request().url().slice(0, 120)); r.abort().catch(() => {}); });
  const basis = { 'lotse-lang': opt.sprache, 'lotse.lang': opt.sprache, 'lotse.ack': '1', 'lotse.checkWeg': 'alles', 'CapacitorStorage.lotse.checkWeg': 'alles' };
  if (opt.einfach) basis['lotse.einfachSprache'] = '1';
  await ctx.addInitScript(() => { window.SOLO_TRENNUNG = true; }); // weiche Trennstellen wie beim Nutzer (src/trennung.js)
  await ctx.addInitScript(([lage, basis]) => {
    // Jede Seite wird mit vorgegebenem Speicher neu geöffnet; der frische Start (leerer Vorgang nach dem Schließen) hat seinen eigenen Test (test-frischer-start.js)
    window.__SOLO_TEST__ = true;
    window.__fvLage = new Function('return (' + lage + ')()');
    // Speicher für die nächste Seite (geheZu): im selben Dokument vor dem App-Code setzen, übergeben über window.name. Setzt man ihn auf
    // einer anderen Seite (eigener Renderer), sieht die App unter Last manchmal noch den alten Stand (localStorage wird zwischen Prozessen
    // verzögert abgeglichen; CI 12.12.2026: „Vorgänge: keiner der 50 Einträge sichtbar“, lokal nachgestellt: beim App-Start stand noch der
    // verschlüsselte leere Stand der vorigen Seite da). Werkzeug-Effekt, kein App-Fehler.
    try {
      if (String(window.name).startsWith('PBSET:')) {
        const o = JSON.parse(window.name.slice(6)); window.name = '';
        localStorage.clear(); sessionStorage.clear(); Object.keys(o).forEach((k) => localStorage.setItem(k, o[k]));
      }
    } catch (e) { /* about:blank */ }
    // Grundzustand nur, wenn der Speicher leer ist (vor jeder Seite leert geheZu den Speicher und setzt ihn neu)
    try { if (!localStorage.getItem('pb.gesetzt')) { Object.keys(basis).forEach((k) => localStorage.setItem(k, basis[k])); localStorage.setItem('pb.gesetzt', '1'); } } catch (e) { /* about:blank */ }
    try { sessionStorage.setItem('lotse.auftakt', '1'); } catch (e) { /* about:blank */ } // Auftakt mit Logo (src/menue.js) hat seinen eigenen Test
    window.__fvZurueck = null;
    window.Capacitor = { Plugins: { App: { addListener: (n, fn) => { if (n === 'backButton') window.__fvZurueck = fn; return { remove() {} }; }, exitApp: () => {} } } };
    window.print = () => {}; window.open = () => null;
    try { navigator.share = () => Promise.resolve(); navigator.canShare = () => true; } catch (e) { /* schreibgeschützt */ }
  }, [KLICK.lage.toString(), basis]);
  const page = await ctx.newPage();
  // PB_CPU=n: Rechenleistung wie auf einem langsamen CI-Rechner drosseln (Chrome-Faktor n), um Zeitfehler lokal nachzustellen
  if (Number(process.env.PB_CPU) > 1 && ENGINE === 'chromium') await (await ctx.newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate: Number(process.env.PB_CPU) });
  page.on('pageerror', (e) => fehler.push('Skriptfehler: ' + e.message.slice(0, 200)));
  page.on('console', (m) => { if (m.type() === 'error' && !/favicon|net::ERR_FILE_NOT_FOUND|ERR_FAILED|ERR_BLOCKED_BY_CLIENT/.test(m.text())) fehler.push('Konsole: ' + m.text().slice(0, 200)); });
  page.on('dialog', (d) => d.dismiss().catch(() => {}));
  const url = 'file://' + appDatei(f);
  const leer = path.join(require('os').tmpdir(), 'pb-leer.html');
  if (!fs.existsSync(leer)) fs.writeFileSync(leer, '<!DOCTYPE html><title>leer</title>');
  await page.goto(url);
  // Erster Start legt den Geräteschlüssel an (IndexedDB, src/geraet.js) und verschlüsselt den Speicher: abwarten, sonst verliert der
  // nächste Ladevorgang gesetzte Angaben (Werkzeug-Effekt beim Anlegen des Schlüssels, in frischen Fenstern geprüft: kein App-Fehler)
  await page.waitForTimeout(1500);
  return { ctx, page, f, opt, basis, url, leer: 'file://' + leer, netz, fehler, schrift: opt.schrift200 ? 'html { font-size: 200% !important; } html.big { font-size: 200% !important; }' : '' };
}

// Element eines Klickwegs finden: id, sonst Textschlüssel (data-t, sprachunabhängig), sonst Text; nr = wievieltes gleiches Element
function findeSchritt(d) {
  const sichtbar = (e) => { if (!e || e.closest('[hidden], [inert]') || e.disabled) return false; const r = e.getClientRects(); if (!r.length || r[0].width < 1 || r[0].height < 1) return false; for (let x = e; x && x !== document.body; x = x.parentElement) { const c = getComputedStyle(x); if (c.visibility === 'hidden' || c.display === 'none' || +c.opacity === 0) return false; } return true; };
  document.querySelectorAll('[data-pb]').forEach((e) => e.removeAttribute('data-pb'));
  let el = null;
  if (d.sel) el = document.querySelector(d.sel);
  if (!el && d.id) { el = document.getElementById(d.id); if (!sichtbar(el)) el = null; }
  if (!el) {
    const L = window.__fvLage();
    let wurzel = document;
    if (L.blatt) { const b = L.blatt[0] === '.' ? document.querySelector(L.blatt) : document.getElementById(L.blatt); if (b) wurzel = b; }
    const SEL = 'button, a[href], summary, [role=button], [role=tab], [role=switch], [role=link], input[type=checkbox], input[type=radio]';
    const alle = [...wurzel.querySelectorAll(SEL)].filter(sichtbar).filter((e) => !(e.matches('input') && e.closest('label') && e.closest('label').matches(SEL)) && e.tagName.toLowerCase() === d.tag);
    const txt = (e) => ((e.getAttribute('aria-label') || e.innerText || e.value || e.title || '').replace(/\u00ad/g, '').trim().replace(/\s+/g, ' ').slice(0, 50)) || (e.tagName === 'INPUT' ? (e.closest('label') ? e.closest('label').innerText.replace(/\u00ad/g, '').trim().replace(/\s+/g, ' ').slice(0, 50) : e.name + '=' + e.value) : '');
    const tk = (e) => e.getAttribute('data-t') || (e.querySelector('[data-t]') ? e.querySelector('[data-t]').getAttribute('data-t') : '');
    let treffer = alle.filter((e) => txt(e) === d.text);
    if (!treffer.length && d.tk) treffer = alle.filter((e) => tk(e) === d.tk);
    el = treffer[Math.min(d.nr || 0, treffer.length - 1)] || null;
  }
  if (!el) return false;
  el.setAttribute('data-pb', '1');
  return true;
}

const AM_PC = { goLeistungen: 'pcLos', goBriefe: 'pc-goBriefe', goPflege: 'pc-goPflege', goStelle: 'pc-goStelle', dwAntrag: 'pc-dwAntrag', startSicher: 'pc-startSicher', hilfeStart: 'navHilfe' };
async function klick(s, d) {
  // Absender-Liste auf der Brief-Startseite ist zugeklappt [brief-wahl-zu]: wie ein Nutzer erst aufklappen
  if (/^brief-/.test(d.id || '')) await s.page.evaluate(() => { const b = document.getElementById('briefWahlBtn'); if (b && b.getClientRects().length && b.getAttribute('aria-expanded') !== 'true') b.click(); });
  // PC-Ansicht ab 1024 px (src/pc-ansicht.js): Die Knöpfe der Startseite heißen dort anders und lösen dieselben Knöpfe aus; die alten sind versteckt
  if (AM_PC[d.id] && await s.page.evaluate(() => document.documentElement.classList.contains('pc-rs'))) d = Object.assign({}, d, { id: AM_PC[d.id] });
  // Menü mit drei Strichen (src/menue.js): Punkte des Menüs wie eine Person erst über „☰ Menü“ erreichen; Lupe und Hilfe stehen dort statt oben rechts
  const imMenue = await s.page.evaluate(() => !!window.Menue && !document.querySelector('.su-fenster:not([hidden]), .hilfe-fenster:not([hidden])'));
  if (imMenue) {
    d = Object.assign({}, d, { id: { suLupeStart: 'navSuche', suLupe: 'navSuche', hilfeStart: 'navHilfe', hilfeKnopf: 'navHilfe' }[d.id] || d.id });
    if (/^nav\.(start|ordner|einst)$/.test(d.tk || '') && !d.id) d.sel = '#appnav [data-ansicht="' + d.tk.slice(4) + '"]';
    if (/^nav[A-Z]/.test(d.id || '') || /#(appnav|nav[A-Z])/.test(d.sel || '')) await s.page.evaluate(() => window.Menue.auf());
  }
  if (!(await s.page.evaluate(findeSchritt, d))) return false;
  const loc = s.page.locator('[data-pb="1"]').first();
  await loc.scrollIntoViewIfNeeded({ timeout: 800 }).catch(() => {});
  try { await loc.click({ timeout: 1500 }); } catch (e) { try { await loc.evaluate((e) => e.click()); } catch (e2) { return false; } }
  await s.page.waitForTimeout(160);
  return true;
}

// Seite öffnen: Speicher leeren, Grundzustand + Angaben der Seite setzen, App neu laden, Klickweg nachklicken.
// Rückgabe: { ok, lage } bzw. { ok: false, grund }
// Fremdsprache: Klickwege der Karte sind deutsch beschriftet. Findet geheZu ein Element nicht (kein id, kein data-t), geht
// geheZuUmweg den Weg auf Deutsch und stellt danach die Sprache in der Seite um (wie die Sprachwahl in den Einstellungen).
async function geheZuUmweg(s, seite) {
  const r = await geheZu(s, seite);
  if (r.ok || s.opt.sprache === 'de' || !/Klickweg bricht ab/.test(r.grund || '')) return r;
  const alt = s.basis;
  s.basis = Object.assign({}, alt, { 'lotse-lang': 'de', 'lotse.lang': 'de' });
  const r2 = await geheZu(s, seite).finally(() => { s.basis = alt; });
  if (!r2.ok) return r;
  await s.page.evaluate((l) => { const x = document.getElementById('lang'); x.value = l; x.dispatchEvent(new Event('change', { bubbles: true })); }, s.opt.sprache);
  await s.page.waitForTimeout(400);
  const lage = await s.page.evaluate(() => window.__fvLage()).catch(() => null);
  const istSprache = await s.page.evaluate(() => document.documentElement.lang).catch(() => '');
  if (!lage || (seite.quelle === 'karte' && lage.key !== seite.seite) || !String(istSprache).startsWith(s.opt.sprache.slice(0, 2))) return { ok: false, grund: r.grund + '; Umweg über Deutsch landet auf „' + (lage && lage.key) + '“ (' + istSprache + ')' };
  return { ok: true, lage, umweg: true };
}

async function geheZu(s, seite, versuch) {
  const { page } = s;
  // Erst auf eine leere Seite desselben Ursprungs (file://) wechseln: die App speichert beim Verlassen noch ihren Stand; danach erst den
  // Speicher leeren und setzen (sonst überschreibt die alte App-Seite die frischen Angaben, z. B. lotse.vorgaenge)
  await page.goto(s.leer);
  await page.evaluate(([basis, extra]) => {
    try { localStorage.clear(); sessionStorage.clear(); } catch (e) { /* ohne Speicher */ }
    Object.keys(basis).forEach((k) => localStorage.setItem(k, basis[k]));
    Object.keys(extra || {}).forEach((k) => localStorage.setItem(k, extra[k]));
    localStorage.setItem('pb.gesetzt', '1');
    // dasselbe noch einmal im Dokument der App vor ihrem Code (Init-Skript in sitzung, über window.name)
    window.name = 'PBSET:' + JSON.stringify(Object.assign({}, basis, extra || {}, { 'pb.gesetzt': '1' }));
  }, [s.basis, seite.speicher || {}]);
  // Seiten der Bescheid-Prüfung gibt es nur im Beratungsmodus; ihr Aussehen wird hier in der einfachen Oberfläche geprüft (test/pruefung-frei.js)
  const nurFrei = seite.frei || seite.quelle === 'karte' && /^briefe/.test(seite.seite);
  await page.goto((seite.lizenz ? await lizenzUrl(s.f) : nurFrei ? freiUrl(s.f) : s.url) + (seite.hash ? '#' + seite.hash : ''));
  if (seite.lizenz) {
    // Lizenz einlesen (Testlizenz) und Beratungsmodus an, dann zur Seite der Adresse
    const ok = await page.evaluate(async ([liz, hash]) => {
      const warte = (ms) => new Promise((r) => setTimeout(r, ms));
      for (let i = 0; i < 300 && !(document.getElementById('plCode') && window.SoloProfi && window.SoloProfi.geladen && window.SoloProfi.geladen()); i++) await warte(20);
      if (!document.getElementById('plCode')) return false;
      document.getElementById('plCode').value = liz; document.getElementById('plEinlesen').click();
      for (let i = 0; i < 300 && !window.SoloProfi.frei(); i++) await warte(20);
      const b = document.getElementById('beratungBtn'); if (b && b.getAttribute('aria-checked') !== 'true') b.click();
      await warte(50);
      const n = document.querySelector('#appnav [data-ansicht="' + (hash || 'start') + '"]'); if (n) n.click();
      await warte(100); window.scrollTo(0, 0);
      return !!(window.SoloBeratung && window.SoloBeratung.an());
    }, [LIZ.gueltig, seite.hash]).catch(() => false);
    if (!ok) return { ok: false, grund: 'Testlizenz/Beratungsmodus nicht angenommen' };
  }
  if (s.schrift) await page.addStyleTag({ content: s.schrift });
  await page.waitForFunction(() => document.getElementById('appnav') && document.fonts.status === 'loaded', null, { timeout: 5000 }).catch(() => {});
  await page.waitForTimeout(120);
  await page.evaluate(() => { const b = document.getElementById('firstOk'); if (b && b.getClientRects().length) b.click(); }).catch(() => {});
  // Gesetzte Angaben noch da? Beim Umschlüsseln von Klartext (so setzt das Werkzeug den Speicher) gehen bei vorhandenem Geräteschlüssel
  // gelegentlich Einträge verloren (nur in diesem Prüfaufbau: Klartext neben fertigem Schlüssel; echte Updates prüft Freigabe-Prüfung 14).
  // Dann bis zu 4-mal neu ansetzen.
  const keys = Object.keys(seite.speicher || {});
  if (keys.length) {
    await page.waitForTimeout(500);
    const weg = await page.evaluate((ks) => ks.filter((k) => !localStorage.getItem(k)), keys).catch(() => []);
    if (weg.length) { if ((versuch || 0) < 4) { await page.waitForTimeout(300); return geheZu(s, seite, (versuch || 0) + 1); } return { ok: false, grund: 'gesetzte Angaben nach dem Laden verschwunden: ' + weg.join(', ') }; }
  }
  for (const d of seite.weg || []) if (!(await klick(s, d))) return { ok: false, grund: 'Klickweg bricht ab bei ' + (d.id ? '#' + d.id + ' ' : '') + d.tag + ' „' + d.text + '“' };
  // klick: CSS-Selektoren nacheinander („a, b“ = erstes vorhandene; „?sel“ = nur wenn vorhanden)
  for (const k of seite.klick || []) { const opt = k[0] === '?', sel = opt ? k.slice(1) : k; await page.waitForSelector(sel, { state: 'visible', timeout: opt ? 1500 : 2500 }).catch(() => {}); if (!(await klick(s, { sel })) && !opt) return { ok: false, grund: 'Element fehlt: ' + sel }; }
  await page.waitForTimeout(150);
  const lage = await page.evaluate(() => window.__fvLage()).catch(() => null);
  if (seite.quelle === 'karte' && lage && lage.key !== seite.seite) return { ok: false, grund: 'landet auf „' + lage.key + '“ statt „' + seite.seite + '“' };
  return { ok: true, lage };
}

// ---------- Prüfungen in der Seite ----------
// opt: { tipp (Mindestgröße Tippziel px), anrede ('du'|'sie'), sprache, fach (Fachwortliste), startseite (bool), DU (Quelltext RegExp), wortSel }
// Rückgabe: { funde: [{art, text}], hinweise: [{art, text}], woerter, design: {radius: [], schrift: []} }
function pruefeSeite(opt) {
  const funde = [], hinweise = [];
  const L = window.__fvLage();
  let wurzel = document.body;
  if (L.blatt) { const b = L.blatt[0] === '.' ? document.querySelector(L.blatt) : document.getElementById(L.blatt); if (b) wurzel = b; }
  const versteckt = (e) => {
    for (let x = e; x && x !== document.documentElement; x = x.parentElement) {
      const c = getComputedStyle(x);
      if (c.display === 'none' || c.visibility === 'hidden' || +c.opacity === 0) return true;
      if ((c.clip && c.clip !== 'auto' && c.position === 'absolute') || c.clipPath === 'inset(50%)') return true;
    }
    return !!e.closest('[hidden], [inert], dialog:not([open]), .vh, .sr-only, .visually-hidden');
  };
  const sichtbar = (e) => { const r = e.getBoundingClientRect(); return r.width > 0.5 && r.height > 0.5 && (!e.checkVisibility || e.checkVisibility({ contentVisibilityAuto: true, opacityProperty: true, visibilityProperty: true })) && !versteckt(e); };
  const name = (e) => { const t = (e.getAttribute && (e.getAttribute('aria-label') || '') || e.innerText || e.textContent || '').replace(/\u00ad/g, '').trim().replace(/\s+/g, ' ').slice(0, 40); return e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (typeof e.className === 'string' && e.className.trim() ? '.' + e.className.trim().split(/\s+/)[0] : '') + (t ? ' „' + t + '“' : ''); };
  const BED = 'button, a[href], input:not([type=hidden]), select, textarea, summary, [role=button], [role=tab], [role=switch], [role=link], [role=checkbox], [role=radio]';
  const bed = [...wurzel.querySelectorAll(BED)].filter(sichtbar);
  if (wurzel !== document.body) document.querySelectorAll('#appnav ' + BED.split(', ').join(', #appnav ')).forEach((e) => { if (sichtbar(e) && !bed.includes(e)) bed.push(e); });

  // 1. Sichtbare Texte (Textknoten, Beschriftungen) auf rohe Schlüssel und kaputte Werte
  const texte = [];
  const walker = document.createTreeWalker(wurzel, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const s = n.data.replace(/\s+/g, ' ').trim();
    if (!s || !n.parentElement || n.parentElement.closest('script, style, textarea, pre, code, .mappe-text') || !sichtbar(n.parentElement)) continue;
    texte.push({ s, el: n.parentElement });
  }
  bed.forEach((e) => ['aria-label', 'placeholder', 'title'].forEach((a) => { const v = e.getAttribute(a); if (v && v.trim()) texte.push({ s: v.trim(), el: e, attr: a }); }));
  const SCHL = /^[a-z][a-zA-Z0-9]*(?:\.[\w-]+){1,5}$/;
  const KAPUTT = /\bundefined\b|\bNaN\b|\bInfinity\b|\[object Object\]|\{[a-zA-Z]\w*\}|(?:^|[^\wäöü-])null(?:\s*(?:€|Euro|%)|$)|€\s*null\b/;
  texte.forEach((x) => {
    if (SCHL.test(x.s) && !/^(www\.|[\w-]+\.(de|com|org|html|pdf|solo|json|txt)$)/.test(x.s)) funde.push({ art: 'schluessel', text: 'roher Textschlüssel „' + x.s + '“' + (x.attr ? ' (' + x.attr + ')' : '') });
    const m = x.s.match(KAPUTT);
    if (m) funde.push({ art: 'kaputt', text: 'kaputte Anzeige „' + m[0].trim() + '“: …' + x.s.slice(Math.max(0, m.index - 30), m.index + 30) + '…' });
  });

  // 2. Tippziele: Höhe und Breite mindestens opt.tipp px (Apple 44 pt, Material 48 dp; Pflege 60+: 48). Häkchen zählen mit ihrer Beschriftung,
  //    Links im Fließtext (inline) und Druckseiten ausgenommen (wie test/a11y.js)
  bed.forEach((el) => {
    const cs = getComputedStyle(el), rc = el.getBoundingClientRect();
    if (el.type === 'checkbox' || el.type === 'radio') { const l = el.closest('label') || (el.id && document.querySelector('label[for="' + CSS.escape(el.id) + '"]')); if (l && l.getBoundingClientRect().height >= opt.tipp - 0.5) return; if (el.closest('.seg')) return; }
    if (el.tagName === 'A' && cs.display === 'inline') return;
    if (el.closest('#mappeBody')) return;
    const h = Math.round(rc.height), w = Math.round(rc.width);
    if (rc.height < opt.tipp - 0.5 || rc.width < opt.tipp - 0.5) funde.push({ art: 'tippziel', text: 'Tippziel kleiner als ' + opt.tipp + ' px: ' + name(el) + ' (' + w + '×' + h + ' px)' });
  });

  // 3. Tastatur: Klickbares muss mit der Tabulatortaste erreichbar sein (fokussierbar, kein tabindex > 0)
  const fokussierbar = (e) => e.tabIndex >= 0 && !e.disabled;
  bed.forEach((e) => { if (e.getAttribute('tabindex') && +e.getAttribute('tabindex') > 0) funde.push({ art: 'tastatur', text: 'tabindex > 0 (verändert die Reihenfolge): ' + name(e) }); if (!fokussierbar(e) && !e.matches('input[type=hidden]') && !e.closest('label') && e.getAttribute('aria-disabled') !== 'true') funde.push({ art: 'tastatur', text: 'nicht mit der Tastatur erreichbar (tabindex -1): ' + name(e) }); });
  [...wurzel.querySelectorAll('div, span, li, p, img, svg, td, h2, h3, h4, section, article')].forEach((e) => {
    if (getComputedStyle(e).cursor !== 'pointer' || !sichtbar(e)) return;
    if (e.closest(BED + ', label') || e.querySelector(BED) || fokussierbar(e)) return;
    if (e.parentElement && getComputedStyle(e.parentElement).cursor === 'pointer' && !e.parentElement.closest(BED)) return; // nur das äußerste melden
    funde.push({ art: 'tastatur', text: 'sieht klickbar aus (Zeiger), ist aber kein Knopf und nicht mit der Tastatur erreichbar: ' + name(e) });
  });

  // 4. Weg hinaus: jede Unterseite hat „Zurück“/Schließen oder die Leiste unten (wie Freigabe-Prüfung 10, hier für jede Seite jeder Fassung)
  if (!opt.startseite) {
    const aus = bed.some((e) => e.matches('[data-nav-zurueck], .pa-zur, .us-zurueck') || !!e.closest('#appnav') || e.id === 'mnKnopf' /* Menü mit drei Strichen: führt von jeder Seite weg */ || /^(←|‹|zurück|schließen|fertig|abbrechen|ok|verstanden|✕|×)/i.test((e.getAttribute('aria-label') || e.innerText || '').trim()) || /close|zu$|Zu$|schliessen|zurueck|Zurueck/i.test(e.id || ''));
    if (!aus) funde.push({ art: 'sackgasse', text: 'kein Weg hinaus (kein „← Zurück“, kein Schließen, kein Menü)' });
  }

  // 5. Anrede: Pflege siezt (kein Du), Start/Voll duzen (kein Sie mitten im Satz). Nur Deutsch und Einfache Sprache (Fremdsprachen: schwere Prüfung).
  const DU = opt.DU ? new RegExp(opt.DU[0], opt.DU[1]) : null;
  const ZITAT = '.brief-text, .bp-zitat, blockquote, q, .zitat, textarea, pre, .muster, .ms-text, .mappe-text, #mappeBody, [lang]:not(html)';
  if (opt.sprache === 'de') texte.forEach((x) => {
    if (x.el.closest(ZITAT)) return;
    if (opt.anrede === 'sie' && DU && DU.test(x.s)) funde.push({ art: 'anrede', text: 'Du-Anrede in der Sie-App: „' + x.s.slice(0, 90) + '“' });
    if (opt.anrede === 'du') {
      const m = x.s.match(/(?:[a-zäöüß,;]\s+)(Sie|Ihnen|Ihre[mnrs]?|Ihr)\b(?!\s*\()/);
      if (m) funde.push({ art: 'anrede', text: 'Sie-Anrede in der Du-App: „' + x.s.slice(Math.max(0, m.index - 40), m.index + 50) + '“' });
    }
  });

  // 6. Wortzahl der Seite (sichtbarer Text ohne Leiste unten und Kopfzeile)
  const woerter = texte.filter((x) => !x.attr && !x.el.closest('#appnav, header, .kopf')).reduce((n, x) => n + x.s.split(/\s+/).filter((w) => /[\p{L}\d]/u.test(w)).length, 0);

  // 7. Fachwörter ohne erreichbare Erklärung: Erklärung im selben Satz (Klammer, Doppelpunkt, „heißt/bedeutet/ist …“), in einem Aufklapper,
  //    über einen Info-/Erklär-Knopf im selben Block oder als Begriffserklärung irgendwo auf der Seite
  const fach = [];
  (opt.fach || []).forEach((w) => {
    const re = new RegExp(w.muster, 'u');
    const stellen = texte.filter((x) => !x.attr && re.test(x.s));
    if (!stellen.length) return;
    const ganz = (wurzel.innerText || '').replace(/\u00ad/g, ''); // ohne weiche Trennstellen (src/trennung.js)
    const def = new RegExp('(' + w.muster + ')[^.!?\\n]{0,12}(\\(|:|–|—| ist | sind | heißt | heißen | bedeutet | bedeuten | nennt man | richtet sich | ist die | ist der | ist das )', 'u');
    const defVor = new RegExp('(heißt|nennt man|bezeichnet man|spricht man von)[^.!?\\n]{0,40}(' + w.muster + ')', 'u');
    if (def.test(ganz) || defVor.test(ganz)) return;
    const erklaert = stellen.some((x) => {
      if (x.el.closest('details, summary, dfn, abbr[title], dt, dd')) return true;
      const block = x.el.closest('label, fieldset, li, .card, .karte, .feld, .row, .frage, p, section') || x.el.parentElement;
      return !!(block && [...block.querySelectorAll('details, summary, button, a, [aria-describedby]')].some((b) => b !== x.el && /\?|erkl|was (ist|heißt|bedeutet)|mehr dazu|nachschlagen|info|ⓘ|ℹ/i.test((b.getAttribute('aria-label') || '') + ' ' + (b.innerText || '').replace(/\u00ad/g, '') + ' ' + (b.className || ''))));
    });
    if (!erklaert) fach.push(w.wort);
  });
  fach.forEach((w) => funde.push({ art: 'fachwort', text: 'Fachwort ohne erreichbare Erklärung: ' + w }));

  // 8. Design-Einheitlichkeit aus den CSS-Variablen in :root (--r-* Rundungen, --fs-* Schriftstufen): Werte außerhalb sind Hinweise
  const probe = document.createElement('div'); document.body.appendChild(probe);
  const wert = (v, eig) => { probe.style[eig] = 'var(' + v + ')'; const x = parseFloat(getComputedStyle(probe)[eig]); probe.style[eig] = ''; return x; };
  const vars = new Set();
  for (const sh of document.styleSheets) { let r; try { r = sh.cssRules; } catch (e) { continue; } for (const ru of r) if (ru.selectorText && /:root/.test(ru.selectorText)) for (const p of ru.style) if (/^--(r|fs)-/.test(p)) vars.add(p); }
  const radien = [...vars].filter((v) => v.startsWith('--r-')).map((v) => wert(v, 'borderTopLeftRadius')).filter((x) => !isNaN(x));
  const stufen = [...vars].filter((v) => v.startsWith('--fs-')).map((v) => wert(v, 'fontSize')).filter((x) => !isNaN(x));
  probe.remove();
  const basisFs = parseFloat(getComputedStyle(document.body).fontSize);
  const design = { radius: [], schrift: [] };
  bed.filter((e) => e.matches('button, a.btn, summary, [role=button]') && !e.closest('#mappeBody')).forEach((e) => {
    const c = getComputedStyle(e), r = parseFloat(c.borderTopLeftRadius), h = e.getBoundingClientRect().height;
    if (r > 0.5 && radien.length && !radien.some((x) => Math.abs(x - r) <= 0.6) && r < h / 2 - 1) design.radius.push(e.tagName.toLowerCase() + (typeof e.className === 'string' && e.className.trim() ? '.' + e.className.trim().split(/\s+/).join('.') : '') + ' ' + Math.round(r * 10) / 10 + ' px');
  });
  [...wurzel.querySelectorAll('h1, h2, h3, h4, button, .btn')].filter(sichtbar).forEach((e) => {
    const fs_ = parseFloat(getComputedStyle(e).fontSize);
    if (stufen.length && ![...stufen, basisFs].some((x) => Math.abs(x - fs_) <= 0.6)) design.schrift.push(e.tagName.toLowerCase() + (typeof e.className === 'string' && e.className.trim() ? '.' + e.className.trim().split(/\s+/)[0] : '') + ' ' + Math.round(fs_ * 10) / 10 + ' px');
  });

  // 9. Feste Elemente überdecken keinen Inhalt: Leisten oben (ganz oben gescrollt), Leisten unten (ganz unten gescrollt), schwebende Kästen
  //    (Hinweise, Meldungen) in beiden Lagen. Das offene Blatt selbst zählt nicht (es deckt die Seite gewollt ab).
  const fest = [...document.querySelectorAll('body *')].filter((e) => { const p = getComputedStyle(e).position; return (p === 'fixed' || p === 'sticky') && sichtbar(e); })
    .filter((e) => { const r = e.getBoundingClientRect(); return !(r.width >= window.innerWidth * 0.8 && r.height >= window.innerHeight * 0.6) && !e.contains(wurzel); });
  const aussen = fest.filter((e) => !fest.some((x) => x !== e && x.contains(e)));
  const inhalt = [...wurzel.querySelectorAll('*')].filter((e) => !aussen.some((f) => f.contains(e)) && (e.matches(BED) || [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim())) && sichtbar(e));
  const scroller = (() => { if (wurzel !== document.body) { const k = [wurzel, ...wurzel.querySelectorAll('*')].find((e) => e.scrollHeight > e.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(e).overflowY)); if (k) return k; } return document.scrollingElement || document.documentElement; })();
  const lagePruefen = (wo) => {
    aussen.forEach((f) => {
      const fr = f.getBoundingClientRect(), pos = getComputedStyle(f).position;
      // Leiste = fast volle Breite: obere Hälfte → Leiste oben, untere Hälfte → Leiste unten (auch über der Navigation gestapelt)
      const leiste = fr.width >= window.innerWidth * 0.9;
      const oben = fr.top <= 2 || (leiste && fr.bottom < window.innerHeight / 2), unten = fr.bottom >= window.innerHeight - 2 || (leiste && fr.top > window.innerHeight / 2);
      if (pos === 'sticky' && !(wo === 'oben' && oben) && !(wo === 'unten' && unten)) return;
      if (oben && wo !== 'oben') return; if (unten && wo !== 'unten') return;
      inhalt.forEach((e) => {
        if (f.contains(e) || e.contains(f)) return;
        const r = e.getBoundingClientRect();
        const y = Math.min(r.bottom, fr.bottom) - Math.max(r.top, fr.top), x = Math.min(r.right, fr.right) - Math.max(r.left, fr.left);
        if (y > 2 && x > 2) funde.push({ art: 'verdeckt', text: 'festes Element ' + name(f).split(' ')[0] + ' verdeckt ' + name(e) + ' (' + wo + ' gescrollt, ' + Math.round(y) + ' px)' });
      });
    });
  };
  document.documentElement.style.scrollBehavior = 'auto';
  scroller.scrollTop = 0; lagePruefen('oben');
  scroller.scrollTop = scroller.scrollHeight; lagePruefen('unten');
  scroller.scrollTop = 0;

  const seen = new Set();
  const ein = (a) => a.filter((b) => (seen.has(b.art + b.text) ? false : seen.add(b.art + b.text)));
  return { funde: ein(funde), hinweise: ein(hinweise), woerter, design };
}

// Fokus sichtbar: Tabulatortaste n-mal drücken; jedes fokussierte Element muss sich vom nicht fokussierten Zustand unterscheiden
// (Umriss, Schatten, Rand, Hintergrund oder Unterstreichung).
async function fokusPruefen(s, n) {
  const out = [];
  await s.page.evaluate(() => { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); window.scrollTo(0, 0); });
  for (let i = 0; i < n; i++) {
    await s.page.keyboard.press('Tab');
    const r = await s.page.evaluate(() => {
      const e = document.activeElement;
      if (!e || e === document.body || e === document.documentElement) return null;
      const rc = e.getBoundingClientRect(); if (rc.width < 1 || rc.height < 1) return { name: e.tagName + (e.id ? '#' + e.id : ''), unsichtbar: true };
      const bild = () => { const c = getComputedStyle(e); return [c.outlineStyle, c.outlineWidth, c.outlineColor, c.boxShadow, c.borderColor, c.backgroundColor, c.textDecorationLine, c.color].join('|'); };
      const mit = bild(); e.blur(); const ohne = bild(); e.focus({ focusVisible: true });
      return { name: e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + ' „' + (e.getAttribute('aria-label') || e.innerText || '').replace(/\u00ad/g, '').trim().replace(/\s+/g, ' ').slice(0, 30) + '“', gleich: mit === ohne };
    });
    if (!r) continue;
    if (r.gleich) out.push({ art: 'fokus', text: 'Fokus nicht sichtbar: ' + r.name });
  }
  return out;
}

// axe-core (WCAG 2.2 AA + Best Practice, wie test/a11y.js)
const AXE = require.resolve('axe-core/axe.min.js');
async function axe(s) {
  await s.page.addScriptTag({ path: AXE });
  return s.page.evaluate(async () => {
    // Immer ganz oben messen: Vorherige Schritte (Tabulatortaste) können die Seite versetzt haben, dann verdeckt die feste Kopfzeile halb den Zurück-Knopf (nur hier, nicht beim Öffnen einer Seite)
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    for (let i = 0; i < 20; i++) { window.scrollTo({ top: 0, behavior: 'instant' }); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); if (scrollY === 0) break; }
    const res = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] } });
    return res.violations.map((v) => ({ art: 'axe', text: 'axe ' + v.id + ' (' + v.impact + '): ' + v.nodes.slice(0, 2).map((x) => x.target.join(' ')).join(' ; ') }));
  });
}

// Prüfungen aus tools/bildvergleich.js (Überlauf, abgeschnitten, Wortumbruch, Überlappung, Schreibrichtung), oben und unten gescrollt
async function bild(s) {
  const opt = { rtl: RTL.includes(s.opt.sprache), unten: false };
  // Offenes Blatt: Bedienelemente darunter, die das Blatt ganz verdeckt (Mitte liegt unter dem Blatt), für die Prüfung ausblenden.
  // Liegt ein Element dagegen ÜBER dem Blatt (z. B. Leiste unten über dem Inhalt des Blatts), bleibt es und wird gemeldet.
  await s.page.evaluate(() => {
    const L = window.__fvLage(); if (!L.blatt) return;
    const b = L.blatt[0] === '.' ? document.querySelector(L.blatt) : document.getElementById(L.blatt); if (!b) return;
    document.querySelectorAll('button, a[href], input, select, textarea, summary, [role=button], [role=tab], [role=switch]').forEach((e) => {
      if (b.contains(e)) return;
      const r = e.getBoundingClientRect(); if (!r.width || !r.height) return;
      const x = document.elementFromPoint(Math.min(window.innerWidth - 1, Math.max(0, r.left + r.width / 2)), Math.min(window.innerHeight - 1, Math.max(0, r.top + r.height / 2)));
      if (x && b.contains(x)) e.setAttribute('data-pb-unter', e.style.visibility || '-'), e.style.visibility = 'hidden';
    });
  });
  const oben = await s.page.evaluate(BILD.pruefen, opt);
  await s.page.evaluate(() => { const x = document.scrollingElement || document.documentElement; x.scrollTop = x.scrollHeight; });
  const unten = (await s.page.evaluate(BILD.pruefen, Object.assign({}, opt, { unten: true }))).filter((b) => b.text.startsWith('unter der festen'));
  await s.page.evaluate(() => { window.scrollTo(0, 0); document.querySelectorAll('[data-pb-unter]').forEach((e) => { const v = e.getAttribute('data-pb-unter'); e.style.visibility = v === '-' ? '' : v; e.removeAttribute('data-pb-unter'); }); });
  return oben.concat(unten).map((b) => ({ art: b.art === 'hinweis' ? 'hinweis' : b.art, text: b.text }));
}

// ---------- Sammler mit Ampel ----------
// Funde werden je (Fassung, Art, Text) über alle Seiten zusammengefasst. Bekannte Funde: oberflaeche-bekannte-funde.json
//   { id, test, fassungen: [..] | "*", art, muster (RegExp auf den Fundtext), seiten (optional: nur diese Seiten), fundstelle, seit }
function sammler(marke, titel) {
  const alle = fs.existsSync(FUNDE_DATEI) ? lies(FUNDE_DATEI).funde : [];
  const BEKANNT = alle.filter((b) => b.test === marke);
  const gruppen = new Map(), hinweise = new Map(), gelaufen = new Set(), laeufe = [];
  // Feld seiten (optional): Fund ist nur bekannt, solange er ausschließlich auf diesen Seiten auftritt (neue Seite mit demselben Fund = ROT)
  const passt = (b, f, art, text, seiten) => b.art === art && (b.fassungen === '*' || b.fassungen.includes(f)) && new RegExp(b.muster, 'u').test(text) &&
    (!Array.isArray(b.seiten) || (seiten || []).every((x) => b.seiten.includes(x.replace(/^[\w-]+ › /, ''))));
  return {
    gelaufen: (f) => { if (!process.env.PB_SEITEN && !process.env.PB_MAX) gelaufen.add(f); }, // Teilläufe prüfen „behoben“ nicht
    lauf: (x) => laeufe.push(x),
    fund(f, seite, b) {
      const k = f + '|' + b.art + '|' + b.text;
      const g = gruppen.get(k) || { f, art: b.art, text: b.text, seiten: [] };
      if (!g.seiten.includes(seite)) g.seiten.push(seite);
      gruppen.set(k, g);
    },
    hinweis(f, seite, art, text) {
      const k = f + '|' + art + '|' + text;
      const g = hinweise.get(k) || { f, art, text, seiten: [] };
      if (!g.seiten.includes(seite)) g.seiten.push(seite);
      hinweise.set(k, g);
    },
    ende() {
      const liste = [...gruppen.values()];
      const rot = [], gelb = [], benutzt = new Set();
      liste.forEach((g) => { const b = BEKANNT.find((x) => passt(x, g.f, g.art, g.text, g.seiten)); if (b) { benutzt.add(b.id); gelb.push(Object.assign({ bekannt: b }, g)); } else rot.push(g); });
      const behoben = BEKANNT.filter((b) => !benutzt.has(b.id) && (b.fassungen === '*' ? gelaufen.size === 3 : b.fassungen.every((f) => gelaufen.has(f))));
      const zeile = (g) => '[' + g.f + '] ' + g.art + ': ' + g.text + '  (' + g.seiten.length + ' Seite(n): ' + g.seiten.slice(0, 4).join(' · ') + (g.seiten.length > 4 ? ' …' : '') + ')';
      let md = '## ' + titel + '\n\n' + laeufe.map((l) => '- ' + l).join('\n') + '\n\n';
      md += `**Ampel: ${rot.length || behoben.length ? 'ROT' : gelb.length ? 'GELB' : 'GRÜN'}** · rot ${rot.length} · behoben (Eintrag löschen) ${behoben.length} · gelb (bekannt) ${gelb.length} · Hinweise ${hinweise.size}\n\n`;
      if (rot.length) md += '### ROT – neue Funde\n\n' + rot.map((g) => '- ' + zeile(g)).join('\n') + '\n\n';
      if (behoben.length) md += '### ROT – bekannter Fund tritt nicht mehr auf (in oberflaeche-bekannte-funde.json löschen)\n\n' + behoben.map((b) => '- ' + b.id + ': ' + b.fundstelle).join('\n') + '\n\n';
      if (gelb.length) {
        const je = new Map(); gelb.forEach((g) => { const a = je.get(g.bekannt.id) || { b: g.bekannt, n: 0, bsp: [] }; a.n++; if (a.bsp.length < 2) a.bsp.push(zeile(g)); je.set(g.bekannt.id, a); });
        md += '### GELB – bekannte Funde\n\n' + [...je.values()].map((a) => '- ' + a.b.id + ' (' + a.n + 'x): ' + a.b.fundstelle + '\n  - ' + a.bsp.join('\n  - ')).join('\n') + '\n\n';
      }
      if (hinweise.size) md += '### Hinweise (Warnliste, kein Befund)\n\n' + [...hinweise.values()].slice(0, 80).map((g) => '- ' + zeile(g)).join('\n') + (hinweise.size > 80 ? '\n- … und ' + (hinweise.size - 80) + ' weitere' : '') + '\n\n';
      console.log(md);
      if (process.env.GITHUB_STEP_SUMMARY) try { fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, md + '\n'); } catch (e) { /* ohne Zusammenfassung */ }
      const aus = process.env.PB_AUS; if (aus) { fs.mkdirSync(aus, { recursive: true }); fs.writeFileSync(path.join(aus, marke + '.json'), JSON.stringify({ rot, behoben, gelb, hinweise: [...hinweise.values()] }, null, 1)); }
      return rot.length || behoben.length ? 1 : 0;
    }
  };
}

const zeit = (t0) => Math.round((Date.now() - t0) / 1000) + ' s';
module.exports = { freiUrl, ENGINE, FASSUNGEN, RTL, HH, MIT_HH, ZUSATZ, KARTE_DATEI, FUNDE_DATEI, karte, seiten, fassungenAusArgs, appDatei, pruefeDist, starte, sitzung, geheZu, geheZuUmweg, klick, findeSchritt, pruefeSeite, fokusPruefen, axe, bild, sammler, zeit, lies, WURZEL };
