// Klicktest: PDF wählen bei „Brief prüfen“ (Web-Version). Digitales PDF: Text wird direkt gelesen, Absender erkannt, Werte übernommen.
// pdf.js 4.10.38 (legacy) kommt im Browser von jsDelivr (mit Prüfsumme); im Test liefert eine Weiterleitung dieselbe Version aus app/node_modules (gleiche Datei, kein Netz nötig).
// Eingescannte PDFs (Seite als Bild → Texterkennung) prüft test/app-test.js mit der Texterkennung der App.
'use strict';
require('./pruefung-frei.js').an(); // prüft auch die Bescheid-Prüfung; Ansicht ohne Prüfung: test/test-ohne-bescheid.js
const { kachel } = require('./brief-wahl.js');
const { chromium } = require('playwright');
// Leistungs-Check: Weg „Alles auf einer Seite“ vorwählen (sonst erscheint zuerst die Auswahl Schritt für Schritt / Alles auf einer Seite)
const SF_ALLES = () => { try { if (!localStorage.getItem('lotse.checkWeg')) { localStorage.setItem('lotse.checkWeg', 'alles'); localStorage.setItem('CapacitorStorage.lotse.checkWeg', 'alles'); } } catch (e) {} };
const path = require('path'), fs = require('fs'), os = require('os');
const { digital } = require('./hilfe-pdf');
const APP = 'file://' + path.join(__dirname, '..', 'dist', 'solo-start.html');
const PDFJS = path.join(__dirname, '..', 'app', 'node_modules', 'pdfjs-dist', 'legacy', 'build');
let n = 0, f = 0;
const ok = (name, c, info) => { n++; if (!c) { f++; console.log('FEHLER', name, info !== undefined ? JSON.stringify(info) : ''); } };
(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'solo-pdf-'));
  const jc = path.join(tmp, 'bescheid.pdf'), kaputt = path.join(tmp, 'kaputt.pdf');
  fs.writeFileSync(jc, await digital(['Jobcenter Musterstadt', 'Datum: 12.03.2026', 'Grundsicherungsgeld nach dem SGB II', 'Regelbedarf 563,00 357,00 920,00', 'Kosten der Unterkunft und Heizung 755,00', 'Zahlbetrag 1.501,33'], 3));
  fs.writeFileSync(kaputt, 'Das ist kein PDF.');
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 360, height: 760 }, locale: 'de-DE' })).newPage(); await p.addInitScript(SF_ALLES);
  const fehler = []; p.on('pageerror', (e) => fehler.push(e.message));
  let geladen = 0;
  await p.route('https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/legacy/build/**', (r) => { geladen++; const name = r.request().url().split('/').pop(); r.fulfill({ path: path.join(PDFJS, name), contentType: 'application/javascript', headers: { 'Access-Control-Allow-Origin': '*' } }); });
  await p.goto(APP + '#briefe'); await p.waitForTimeout(300);
  ok('Übersicht: „PDF wählen“ klein unter dem Foto-Knopf (Scan zuerst)', await p.isVisible('#elPdf') && await p.evaluate(() => document.getElementById('einlesen').classList.contains('el-start')));
  await kachel(p, '#brief-jc');
  ok('In der Kachel: Knopf „PDF wählen“', await p.isVisible('#elPdf'));
  ok('pdf.js wird erst bei Bedarf geladen', geladen === 0);
  await p.setInputFiles('#elPdfFile', jc);
  await p.waitForSelector('#elJa', { timeout: 30000 }).catch(() => {}); if (await p.isVisible('#elJa')) await p.click('#elJa'); // Bestätigungsschritt „Stimmt das?“
  await p.waitForFunction(() => /Werte|keine/.test(document.getElementById('elMsg').textContent), null, { timeout: 30000 }).catch(() => {});
  ok('Digitales PDF: Jobcenter-Bescheid gelesen', /Jobcenter/.test(await p.textContent('#elMsg')), await p.textContent('#elMsg'));
  ok('Digitales PDF: Beträge übernommen', (await p.inputValue('#bs-b-regel')) === '920' && (await p.inputValue('#bs-b-zahl')) === '1501.33' && (await p.inputValue('#bs-datum')) === '2026-03-12');
  ok('Digitales PDF: Formular nach dem Einlesen offen', await p.isVisible('#p-bescheid > :nth-child(2)'));
  ok('PDF gelesen ohne fremden Server (pdf.js steckt in der Auslieferfassung)', geladen === 0, geladen);
  await p.click('#briefZurueck'); await kachel(p, '#brief-wg');
  await p.setInputFiles('#elPdfFile', kaputt);
  await p.waitForFunction(() => /nicht lesen/.test(document.getElementById('elMsg').textContent), null, { timeout: 30000 }).catch(() => {});
  ok('Keine PDF-Datei: verständliche Meldung', /Passwort/.test(await p.textContent('#elMsg')), await p.textContent('#elMsg'));
  await p.click('#briefZurueck');
  ok('Kein seitliches Scrollen', await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
  ok('Keine Skriptfehler', fehler.length === 0, fehler);
  await b.close(); fs.rmSync(tmp, { recursive: true, force: true });
  console.log(f ? `\n${f} von ${n} Prüfungen fehlgeschlagen` : `PDF-Test bestanden: ${n} Prüfungen (digitales PDF beim Einlesen, kaputte Datei)`);
  process.exit(f ? 1 : 0);
})().catch((e) => { console.log('ABSTURZ', e.message); process.exit(1); });
