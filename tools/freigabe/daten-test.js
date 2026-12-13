#!/usr/bin/env node
// Freigabe-Prüfung 15 „Daten-Test“ (Auftrag David 05.12.2026, docs/FREIGABE-CHECKLISTE.md) im echten Browser, über die Oberfläche:
//   1. Verschlüsselung: nach Eingaben, Frist und Import stehen Angaben, Vorgänge und Fristen nur verschlüsselt im Speicher („SOLOG1:“,
//      src/geraet.js); kein eingegebener Name im Klartext im localStorage
//   2. Export/Import (.solo): Beratungsmodus → „Als SoLo-Datei teilen“ (ganzer Vorgang, mit Weitergabe-Code) erzeugt eine .solo-Datei ohne
//      Klartext; ein zweites, leeres Gerät importiert sie in „Mein Ordner → Von der Beratung bekommen“ (Code eingeben) als neuen Vorgang
//   3. Löschen: Einstellungen → Sicherheit und Daten → „Alles löschen“ → Rückfrage „Ja“: Vorgänge, Angaben und Fristen sind weg, auch nach
//      dem Neustart
//   4. Nichts verlässt das Gerät: jede Anfrage außer file:/data:/blob: wird abgefangen und ist ein Befund
// Ergänzt die dauerhaften Tests test/test-krypto.js, test/test-sicherheit*.js, test/test-weitergabe*.js, test/e2e-sicherheit.js (JSDOM/Browser),
// die der Workflow freigabe.yml im selben Schritt ausführt.
// Aufruf: node tools/freigabe/daten-test.js [--datei sozialleistungslotse.html|solo-pflege.html] [--aus <Ordner>]
// Rückgabe: 0 grün, 1 rot, 2 Fehler.
/* global document, localStorage, window, navigator, File */
'use strict';
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i > 0 ? process.argv[i + 1] : d; };
const WURZEL = path.join(__dirname, '..', '..');
const DATEI = arg('datei', 'sozialleistungslotse.html');
const APP = 'file://' + path.join(WURZEL, 'dist', DATEI);
const KURZ = DATEI.includes('pflege') ? 'pflege' : 'solo';
const NAME = KURZ === 'pflege' ? 'SoLo Pflege & Rente' : 'SoLo';
const AUS = path.resolve(arg('aus', path.join(WURZEL, 'freigabe-aus')));
if (!fs.existsSync(APP.slice(7))) { console.error('Fehlt: dist/' + DATEI); process.exit(2); }

const ergebnisse = [];
const ok = (name, c, info) => { ergebnisse.push({ name, ok: !!c, info: c ? '' : String(info === undefined ? '' : (typeof info === 'string' ? info : JSON.stringify(info))).slice(0, 300) }); console.log((c ? 'ok   ' : 'FAIL ') + name + (c ? '' : ' -> ' + JSON.stringify(info))); };
const hinweise = [];

(async () => {
  const browser = await chromium.launch(process.env.CHROME_PFAD ? { executablePath: process.env.CHROME_PFAD } : {});
  const netz = [];
  const geraet = async () => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 800 }, locale: 'de-DE', acceptDownloads: true });
    await ctx.route((u) => !/^(file|data|blob|about):/.test(u.protocol || String(u)), (r) => { netz.push(r.request().url().slice(0, 120)); r.abort().catch(() => {}); });
    await ctx.addInitScript(() => {
      try { localStorage.setItem('lotse.ack', '1'); if (!localStorage.getItem('lotse.checkWeg')) { localStorage.setItem('lotse.checkWeg', 'alles'); localStorage.setItem('CapacitorStorage.lotse.checkWeg', 'alles'); } } catch (e) { /* ohne Speicher */ }
      // Teilen-Menü nachgebildet: die geteilte Datei wird für den Test aufgehoben
      window.__geteilt = null;
      try { navigator.canShare = () => true; navigator.share = async (d) => { window.__geteilt = { name: d.files && d.files[0] && d.files[0].name, text: d.files && d.files[0] ? await d.files[0].text() : '' }; }; } catch (e) { /* schreibgeschützt */ }
    });
    const page = await ctx.newPage();
    const fehler = [];
    page.on('pageerror', (e) => fehler.push('Skriptfehler: ' + e.message.slice(0, 200)));
    page.on('console', (m) => { if (m.type() === 'error' && !/favicon|net::ERR_FILE_NOT_FOUND|ERR_FAILED/.test(m.text())) fehler.push('Konsole: ' + m.text().slice(0, 200)); });
    page.on('dialog', (d) => d.accept().catch(() => {}));
    await page.goto(APP); await page.waitForTimeout(900);
    return { ctx, page, fehler };
  };
  const helfer = (page) => ({
    warte: (ms) => page.waitForTimeout(ms || 250),
    klick: (sel) => page.evaluate((sel) => { const e = document.querySelector(sel); if (!e) return false; e.click(); return true; }, sel),
    setze: (sel, w) => page.evaluate(([sel, w]) => { const e = document.querySelector(sel); if (!e) return false; e.value = w; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); return true; }, [sel, w]),
    bis: (fn, arg, ms) => page.waitForFunction(fn, arg, { timeout: ms || 8000 }).then(() => true, () => false),
    speicher: () => page.evaluate(() => { const o = {}; Object.keys(localStorage).forEach((k) => { o[k] = String(localStorage.getItem(k)); }); return o; })
  });
  const klartext = (sp, wort) => Object.entries(sp).filter(([, v]) => v.includes(wort)).map(([k]) => k);

  // ---------- Gerät A: Angaben, Frist, Export ----------
  const A = await geraet(), a = helfer(A.page);
  await a.klick('#firstOk');
  await A.page.goto(APP + '#leistungen'); await a.warte(800);
  await a.klick('#es-raus'); await a.warte();
  const beispiel = await a.klick('#p1'); await a.warte(400);
  await a.setze('#p-name', 'Erika Geheim');
  await a.klick('#appnav [data-ansicht="ordner"]'); await a.warte(300);
  await a.klick('#orFristNeu'); await a.warte(300);
  await a.setze('#friEigenTitel', 'Frist Geheimtest'); await a.setze('#friEigenBis', '2027-04-20');
  await A.page.evaluate(() => { const i = document.getElementById('friEigenTitel'); const f = i && i.closest('form'); if (f) { if (f.requestSubmit) f.requestSubmit(); else f.submit(); } });
  await a.warte(1200);
  ok('Angaben eingegeben (Beispiel geladen, Name, Frist)', beispiel, 'Knopf „Beispiel“ (#p1) fehlt');
  const spA = await a.speicher();
  const wichtig = ['lotse.state', 'lotse.vorgaenge', 'lotse.fristliste'].filter((k) => k in spA);
  ok('Verschlüsselung: Angaben, Vorgänge und Fristen nur als „SOLOG1:…“ gespeichert', wichtig.length >= 2 && wichtig.every((k) => spA[k].startsWith('SOLOG1:')), Object.fromEntries(wichtig.map((k) => [k, spA[k].slice(0, 12)])));
  ok('Verschlüsselung: Name und Frist-Titel stehen nirgends im Klartext im Speicher', !klartext(spA, 'Erika Geheim').length && !klartext(spA, 'Frist Geheimtest').length, klartext(spA, 'Erika Geheim').concat(klartext(spA, 'Frist Geheimtest')));
  // Export: Beratungsmodus → Weitergabe → ganzer Vorgang → als SoLo-Datei teilen
  let datei = null, code = '';
  await A.page.goto(APP + '#leistungen'); await a.warte(800);
  await a.klick('#es-raus'); await a.warte();
  // Beratungsmodus nur mit gültiger Profi-Lizenz (13.12.2026): ohne Lizenz ist der Regler ausgeblendet → Import mit einer im Test erzeugten Datei
  const mitBeratung = await A.page.evaluate(() => { const b = document.getElementById('beratungBtn'); return !!b && !b.closest('[hidden]'); });
  if (mitBeratung) {
    await a.klick('#beratungBtn'); await a.warte(300);
    await a.klick('#kbOpen'); await a.warte(500);
    await A.page.evaluate(() => { const r = document.getElementById('kwModus-vorgang'); if (r) { r.checked = true; r.dispatchEvent(new Event('change', { bubbles: true })); } });
    await a.warte(300);
    code = await A.page.evaluate(() => (document.getElementById('kwPin') || {}).textContent || '');
    const dl = A.page.waitForEvent('download', { timeout: 6000 }).catch(() => null);
    await a.klick('#kwDateiBtn');
    const geteilt = await a.bis(() => !!window.__geteilt, null, 6000);
    if (geteilt) { const g = await A.page.evaluate(() => window.__geteilt); datei = { name: g.name, text: g.text }; } else { const d = await dl; if (d) { const p = await d.path(); datei = { name: d.suggestedFilename(), text: fs.readFileSync(p, 'utf8') }; } }
    ok('Export: „Als SoLo-Datei teilen“ erzeugt eine .solo-Datei', !!datei && /\.solo$/.test(datei.name || ''), datei && datei.name);
    ok('Export: Datei verschlüsselt (Format solo, Weitergabe-Code), ohne Name oder Frist im Klartext', !!datei && /"format"\s*:\s*"solo"/.test(datei.text) && !/Erika Geheim|Frist Geheimtest|Wohngeld/.test(datei.text) && /^[2-9A-HJ-NP-Z]{4}-[2-9A-HJ-NP-Z]{4}-[2-9A-HJ-NP-Z]{4}$/.test(code), { code, anfang: datei && datei.text.slice(0, 60) });
  } else hinweise.push('Beratungsmodus (Export) gibt es in dieser App nicht: Import mit einer im Test erzeugten Datei');
  ok('Gerät A: keine Skript- oder Konsolenfehler', !A.fehler.length, A.fehler);
  // Ohne Export (Variante ohne Beratungsmodus): Datei mit dem Modul der App erzeugen (gleiches Format wie die Weitergabe)
  if (!datei) {
    const erzeugt = await A.page.evaluate(async () => {
      if (!window.Weitergabe || !window.Weitergabe.packen) return null;
      const c = window.Weitergabe.codeVorschlag();
      const inhalt = { s: 1, typ: 'vorgang', name: 'Familie Test', datum: new Date().toISOString().slice(0, 10), daten: { 'lotse.state': localStorage.getItem('lotse.state') && '{"s":{"adults":1},"p":{"name":"Erika Geheim"},"e":true}' } };
      return { code: c, text: window.Weitergabe.datei(await window.Weitergabe.packen(inhalt, c)) };
    }).catch(() => null);
    if (erzeugt) { datei = { name: 'test.solo', text: erzeugt.text }; code = erzeugt.code; }
  }
  await A.ctx.close();

  // ---------- Gerät B: Import, Verschlüsselung, Löschen ----------
  const B = await geraet(), b = helfer(B.page);
  await b.klick('#firstOk');
  await b.klick('#appnav [data-ansicht="ordner"]'); await b.warte(400);
  if (datei) {
    await B.page.evaluate(() => { const d = document.getElementById('kwImport'); if (d) d.open = true; });
    await B.page.setInputFiles('#kwDateiEin', { name: datei.name || 'x.solo', mimeType: 'text/plain', buffer: Buffer.from(datei.text, 'utf8') });
    const frage = await b.bis(() => !!document.getElementById('kwImpPin'));
    ok('Import: Datei wird erkannt, App fragt nach dem Weitergabe-Code', frage);
    await b.setze('#kwImpPin', code); await b.klick('#kwImpPinOk');
    const vorschau = await b.bis(() => !!document.getElementById('kwImpTeile') || !!document.getElementById('kwImpSpeichern'));
    ok('Import: mit dem Code öffnet sich die Vorschau „Das bekommst du“', vorschau);
    await b.setze('#kwImpName', 'Familie Import'); await b.klick('#kwImpSpeichern');
    const gespeichert = await b.bis(() => !!document.getElementById('kwImpOk'));
    await b.warte(800);
    await b.klick('#appnav [data-ansicht="start"]'); await b.warte(200); await b.klick('#appnav [data-ansicht="ordner"]'); await b.warte(400);
    const txt = await B.page.evaluate(() => document.getElementById('v-ordner').innerText);
    ok('Import: als neuer Vorgang „Familie Import“ in Mein Ordner gespeichert', gespeichert && txt.includes('Familie Import'), txt.slice(0, 300));
    const spB = await b.speicher();
    ok('Import: Vorgänge nur verschlüsselt gespeichert, Name nicht im Klartext', (spB['lotse.vorgaenge'] || '').startsWith('SOLOG1:') && !klartext(spB, 'Familie Import').length && !klartext(spB, 'Erika Geheim').length, { vorgaenge: (spB['lotse.vorgaenge'] || '').slice(0, 12), klar: klartext(spB, 'Familie Import') });
  } else ok('Import: Testdatei vorhanden', false, 'weder Export noch Weitergabe-Modul verfügbar');
  // Löschen: Einstellungen → Sicherheit und Daten → Alles löschen → Ja
  await b.klick('#appnav [data-ansicht="einst"]'); await b.warte(300);
  await b.klick('#einstListe .zeile[data-seite="sicher"]'); await b.warte(400);
  const alleDa = await b.klick('#vgAlle'); await b.warte(300);
  const ja = await b.klick('#loeschJa'); await b.warte(1200);
  ok('Löschen: „Alles löschen“ mit Rückfrage vorhanden und bestätigt', alleDa && ja, { alleDa, ja });
  const nachLoeschen = await b.speicher();
  const rest = Object.keys(nachLoeschen).filter((k) => /^lotse\.(state|vorgaenge|fristliste|haken|einfach|antraege|pflegecheck|schulden|haushalt|ausziehen|pfaendung)$/.test(k) && nachLoeschen[k] && !/^(SOLOG1:)?$/.test(nachLoeschen[k]));
  await B.page.reload(); await b.warte(1200);
  await b.klick('#appnav [data-ansicht="ordner"]'); await b.warte(400);
  const nachStart = await B.page.evaluate(() => document.getElementById('v-ordner').innerText);
  ok('Löschen: nach dem Neustart kein Vorgang „Familie Import“ mehr', !nachStart.includes('Familie Import'), nachStart.slice(0, 300));
  ok('Löschen: Speicher ohne Angaben-Reste (Vorgänge, Angaben, Fristen, Haken …)', rest.length === 0, rest.map((k) => k + '=' + nachLoeschen[k].slice(0, 12)));
  ok('Gerät B: keine Skript- oder Konsolenfehler', !B.fehler.length, B.fehler);
  await B.ctx.close();
  await browser.close();
  ok('Nichts verlässt das Gerät: keine Anfrage ins Netz', !netz.length, [...new Set(netz)]);

  const rot = ergebnisse.filter((e) => !e.ok);
  let md = `## 15 Daten-Test – ${NAME}\n\n${ergebnisse.length} Prüfungen im Browser, ${rot.length} rot.\n\n| Prüfung | Ergebnis |\n|---|---|\n` + ergebnisse.map((e) => `| ${e.name} | ${e.ok ? 'ok' : '**rot**: ' + e.info.replace(/\|/g, '\\|')} |`).join('\n') + '\n';
  if (hinweise.length) md += '\n' + hinweise.map((h) => '- ' + h).join('\n') + '\n';
  fs.mkdirSync(AUS, { recursive: true });
  fs.writeFileSync(path.join(AUS, 'daten-' + KURZ + '.md'), md);
  fs.writeFileSync(path.join(AUS, 'daten-' + KURZ + '.json'), JSON.stringify({ ampel: rot.length ? 'rot' : 'gruen', ergebnisse, hinweise }, null, 1));
  process.exit(rot.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
