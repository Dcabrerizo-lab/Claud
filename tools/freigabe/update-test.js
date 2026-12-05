#!/usr/bin/env node
// Freigabe-Prüfung 14 „Update-Test alte → neue Version“ (Auftrag David 05.12.2026, docs/FREIGABE-CHECKLISTE.md).
// Wie ein echtes Update: In EINEM Browser-Speicher (gleiche Herkunft file://, wie die WebView der App nach dem Update) legt die zuletzt
// veröffentlichte Version Daten über ihre eigene Oberfläche an – also genau in ihrem Speicherformat:
//   Vorgang „Familie Update“ (Mein Ordner → Weiteren Vorgang anlegen), Angaben im Leistungs-Check (Beispiel + Netto 1.777 €),
//   Name für die Antragsmappe, eigene Frist, Einstellungen (große Schrift, dunkles Design).
// Danach startet die neue Version mit demselben Speicher und muss alles zeigen; nach einem weiteren Neustart ebenso. Zusätzlich:
// keine Skript-/Konsolenfehler, gespeicherte Werte nach dem Update verschlüsselt („SOLOG1:“, src/geraet.js).
// Die alte Version baut der Workflow aus dem Commit in tools/freigabe/versionen.json (git worktree, node scripts/build.js); test/test-altstaende.js
// prüft zusätzlich Speicherstände älterer Ausbaustufen in JSDOM. Für eine App ohne veröffentlichte Version (SoLo Pflege & Rente vor 1.0.0)
// läuft derselbe Ablauf mit der neuen Version als „alt“ (Neustart-Test).
// Aufruf: node tools/freigabe/update-test.js --alt <alte.html> --neu <neue.html> [--name SoLo] [--altname 1.10.0] [--aus <Ordner>] [--kurz solo]
// Rückgabe: 0 grün, 1 rot, 2 Fehler.
/* global document, localStorage, window */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { chromium } = require('playwright');
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i > 0 ? process.argv[i + 1] : d; };
const WURZEL = path.join(__dirname, '..', '..');
const ALT = path.resolve(arg('alt', '')), NEU = path.resolve(arg('neu', path.join(WURZEL, 'dist', 'sozialleistungslotse.html')));
const NAME = arg('name', 'SoLo'), ALTNAME = arg('altname', 'alt'), KURZ = arg('kurz', 'solo');
const AUS = path.resolve(arg('aus', path.join(WURZEL, 'freigabe-aus')));
if (!fs.existsSync(ALT) || !fs.existsSync(NEU)) { console.error('Fehlt: --alt ' + ALT + ' oder --neu ' + NEU); process.exit(2); }

const DATEN = { vorgang: 'Familie Update', netto: '1777', name: 'Erika Update', frist: 'Update-Test Frist', bis: '2027-03-15' };
let n = 0;
const ergebnisse = [];
const ok = (name, c, info) => { n++; ergebnisse.push({ name, ok: !!c, info: c ? '' : String(info === undefined ? '' : (typeof info === 'string' ? info : JSON.stringify(info))).slice(0, 300) }); console.log((c ? 'ok   ' : 'FAIL ') + name + (c ? '' : ' -> ' + JSON.stringify(info))); };

(async () => {
  const profil = fs.mkdtempSync(path.join(os.tmpdir(), 'solo-update-'));
  const ctx = await chromium.launchPersistentContext(profil, Object.assign({ viewport: { width: 390, height: 800 }, locale: 'de-DE', headless: true }, process.env.CHROME_PFAD ? { executablePath: process.env.CHROME_PFAD } : {}));
  const fehler = [];
  const page = ctx.pages()[0] || await ctx.newPage();
  page.on('pageerror', (e) => fehler.push('Skriptfehler: ' + e.message.slice(0, 200)));
  page.on('console', (m) => { if (m.type() === 'error' && !/favicon|net::ERR_FILE_NOT_FOUND/.test(m.text())) fehler.push('Konsole: ' + m.text().slice(0, 200)); });
  page.on('dialog', (d) => d.accept().catch(() => {}));
  const warte = (ms) => page.waitForTimeout(ms || 250);
  const setze = (sel, wert) => page.evaluate(([sel, wert]) => { const e = document.querySelector(sel); if (!e) return false; e.value = wert; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); return true; }, [sel, wert]);
  const klick = (sel) => page.evaluate((sel) => { const e = document.querySelector(sel); if (!e) return false; e.click(); return true; }, sel);
  const zuAnsicht = async (a) => { await klick('#appnav [data-ansicht="' + a + '"]'); await warte(300); };

  // ---------- 1. Alte Version legt Daten an ----------
  await page.goto('file://' + ALT);
  await page.evaluate(() => { try { localStorage.setItem('lotse.checkWeg', 'alles'); localStorage.setItem('CapacitorStorage.lotse.checkWeg', 'alles'); } catch (e) { /* ohne Speicher */ } });
  await page.reload(); await warte(800);
  await klick('#firstOk'); await warte();
  const schritte = {};
  await zuAnsicht('ordner');
  schritte.vorgang = await klick('#vgPlus') && (await warte(), await setze('#vgNameNeu', DATEN.vorgang)) && await page.evaluate(() => { const i = document.getElementById('vgNameNeu'); const f = i && i.closest('form'); if (!f) return false; if (f.requestSubmit) f.requestSubmit(); else f.submit(); return true; });
  await warte(600);
  await page.goto('file://' + ALT + '#leistungen'); await warte(800);
  await klick('#es-raus'); await warte();
  schritte.beispiel = await klick('#p1'); await warte(400);
  schritte.netto = await setze('#ek1Netto', DATEN.netto);
  schritte.name = await setze('#p-name', DATEN.name);
  await warte(400);
  await zuAnsicht('ordner');
  schritte.frist = await klick('#orFristNeu') && (await warte(), await setze('#friEigenTitel', DATEN.frist)) && await setze('#friEigenBis', DATEN.bis) && await page.evaluate(() => { const i = document.getElementById('friEigenTitel'); const f = i && i.closest('form'); if (!f) return false; if (f.requestSubmit) f.requestSubmit(); else f.submit(); return true; });
  await warte(500);
  await zuAnsicht('einst');
  await klick('#einstListe .zeile[data-seite="anzeige"]'); await warte();
  schritte.gross = await klick('#bigBtn');
  schritte.dunkel = await klick('#thema-dunkel');
  await warte(400);
  const vorher = await page.evaluate(() => ({ html: document.documentElement.className, theme: document.documentElement.getAttribute('data-theme'), gross: (document.getElementById('bigBtn') || {}).innerText }));
  const speicherAlt = await page.evaluate(() => Object.keys(localStorage).sort().map((k) => k + ' = ' + String(localStorage.getItem(k)).slice(0, 14) + (String(localStorage.getItem(k)).length > 14 ? '…' : '')));
  Object.entries(schritte).forEach(([k, v]) => ok('alte Version ' + ALTNAME + ': Schritt „' + k + '“ ausgeführt', !!v, 'Element in der alten Version nicht gefunden'));
  ok('alte Version ' + ALTNAME + ': keine Skript- oder Konsolenfehler', !fehler.length, fehler.splice(0));
  // Speichern abschließen (die App schreibt beim Verlassen, pagehide)
  await page.goto('about:blank'); await warte(400);

  // ---------- 2. Neue Version mit demselben Speicher ----------
  const pruefen = async (wann) => {
    await page.goto('file://' + NEU); await warte(1500);
    await klick('#firstOk');
    await zuAnsicht('ordner');
    const ordner = await page.evaluate(() => (document.getElementById('v-ordner') || document.body).innerText);
    ok(wann + ': Vorgang „' + DATEN.vorgang + '“ in Mein Ordner', ordner.includes(DATEN.vorgang), ordner.slice(0, 300));
    await klick('#orFristNeu'); await warte(300);
    const fristen = await page.evaluate(() => (document.getElementById('v-ordner') || document.body).innerText);
    ok(wann + ': eigene Frist „' + DATEN.frist + '“ (15.03.2027) noch da', fristen.includes(DATEN.frist) && /15\.0?3\.2027|15\. März 2027/.test(fristen), fristen.slice(0, 400));
    await page.goto('file://' + NEU + '#leistungen'); await warte(900);
    await klick('#es-raus'); await warte();
    const werte = await page.evaluate(() => ({ netto: (document.getElementById('ek1Netto') || {}).value, name: (document.getElementById('p-name') || {}).value }));
    ok(wann + ': Angabe Netto ' + DATEN.netto + ' € im Leistungs-Check', String(werte.netto).replace(/\D/g, '') === DATEN.netto, werte);
    ok(wann + ': Name für die Antragsmappe „' + DATEN.name + '“', werte.name === DATEN.name, werte);
    const jetzt = await page.evaluate(() => ({ html: document.documentElement.className, theme: document.documentElement.getAttribute('data-theme') }));
    ok(wann + ': dunkles Design bleibt eingestellt', jetzt.theme === vorher.theme && vorher.theme === 'dark', { vorher: vorher.theme, jetzt: jetzt.theme });
    await zuAnsicht('einst'); await klick('#einstListe .zeile[data-seite="anzeige"]'); await warte();
    const gross = await page.evaluate(() => (document.getElementById('bigBtn') || {}).innerText);
    ok(wann + ': große Schrift bleibt eingeschaltet', !!gross && gross === vorher.gross && !/\bAus\b/.test(gross), { vorher: vorher.gross, jetzt: gross });
    const roh = await page.evaluate(() => { const v = localStorage.getItem('lotse.state') || localStorage.getItem('lotse.vorgaenge') || ''; return { state: String(localStorage.getItem('lotse.state') || '').slice(0, 7), irgendeins: v.slice(0, 7), klar: Object.keys(localStorage).filter((k) => /^lotse\.(state|fristliste|vorgaenge)$/.test(k) && /^[{[]/.test(String(localStorage.getItem(k)))) }; });
    ok(wann + ': gespeicherte Angaben verschlüsselt (SOLOG1, kein Klartext)', roh.klar.length === 0, roh);
    ok(wann + ': keine Skript- oder Konsolenfehler', !fehler.length, fehler.splice(0));
  };
  await pruefen('neue Version nach dem Update');
  await page.goto('about:blank'); await warte(400);
  await pruefen('neue Version nach erneutem Start');
  await ctx.close();
  fs.rmSync(profil, { recursive: true, force: true });

  const rot = ergebnisse.filter((e) => !e.ok);
  let md = `## 14 Update-Test – ${NAME} (${ALTNAME} → neu)\n\n`;
  md += `${n} Prüfungen, ${rot.length} rot. Speicher der alten Version (Schlüssel = Anfang des Werts):\n\n\`\`\`\n${speicherAlt.join('\n')}\n\`\`\`\n\n`;
  md += '| Prüfung | Ergebnis |\n|---|---|\n' + ergebnisse.map((e) => `| ${e.name} | ${e.ok ? 'ok' : '**rot**: ' + e.info.replace(/\|/g, '\\|').replace(/\n/g, ' ')} |`).join('\n') + '\n';
  fs.mkdirSync(AUS, { recursive: true });
  fs.writeFileSync(path.join(AUS, 'update-' + KURZ + '.md'), md);
  fs.writeFileSync(path.join(AUS, 'update-' + KURZ + '.json'), JSON.stringify({ ampel: rot.length ? 'rot' : 'gruen', ergebnisse }, null, 1));
  process.exit(rot.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
