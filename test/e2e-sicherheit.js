// Browser (Chromium): Datenschutz und Sicherheit der Web-Datei (Benchmark Sicherheit, Dezember 2026)
//  - CSP ohne 'unsafe-inline': die Seite startet ohne einen einzigen CSP-Verstoß (alle eigenen Skripte laufen über ihre Prüfsumme)
//  - Daten im Gerät immer verschlüsselt (src/geraet.js): nicht exportierbarer Schlüssel in IndexedDB, Werte in localStorage nur als „SOLOG1:…“
//  - Umstellung: alte Klartext-Werte werden beim ersten Start gelesen, weiter benutzt und verschlüsselt überschrieben; nach dem Neuladen gleich
//  - Ein Inline-Skript ohne passende Prüfsumme wird blockiert (die CSP wirkt wirklich)
'use strict';
const { chromium } = require('playwright');
const path = require('path');
const { warteGespeichert, leereSeite } = require('./warten.js');
const APP = 'file://' + path.join(__dirname, '..', 'dist', 'sozialleistungslotse.html');
let n = 0, fails = 0;
const ok = (name, c, x) => { n++; if (!c) { fails++; console.log('FAIL', name, x === undefined ? '' : String(JSON.stringify(x)).slice(0, 600)); } else console.log('ok  ', name); };
const warte = (p, fn, arg, ms) => p.waitForFunction(fn, arg, { timeout: ms || 15000 });

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 800 } });
  const p = await ctx.newPage();
  const verstoss = [];
  p.on('console', (m) => { if (/Content Security Policy|Refused to/i.test(m.text())) verstoss.push(m.text()); });
  p.on('pageerror', (e) => verstoss.push('Fehler: ' + e.message));
  // Alter Stand wie vor dem Update: Angaben im Klartext
  const alt = { s: { adults: 2, kids: 1, miete: '640', plz: '90542', bezug: {} }, p: { name: 'Erika Klartext' }, e: true };
  // Vorbelegen auf einer leeren file://-Seite (gleicher Speicher), bevor die App läuft. Nicht per addInitScript: greift ein Init-Skript bei
  // file:// auf localStorage zu, verliert Chromium beim reload() manchmal den ganzen Speicher (lokal etwa 1 von 6 Läufen; test/warten.js),
  // dann war die neue Eingabe nach dem Neuladen weg (Wackler „Nach dem Neuladen: Eingabe wieder da“).
  await p.goto(leereSeite());
  await p.evaluate((a) => { localStorage.setItem('lotse.state', JSON.stringify(a)); localStorage.setItem('lotse.ack', '1'); localStorage.setItem('lotse.checkWeg', 'alles'); localStorage.setItem('lotse-lang', 'de'); }, alt);
  await p.goto(APP);
  await warte(p, () => Object.keys(localStorage).filter((k) => k.indexOf('lotse.') === 0).every((k) => localStorage.getItem(k).indexOf('SOLOG1:') === 0));
  const roh = await p.evaluate(() => Object.fromEntries(Object.keys(localStorage).map((k) => [k, localStorage.getItem(k)])));
  ok('[geraet-web] Umstellung: alle lotse.*-Werte in localStorage verschlüsselt (SOLOG1:)', Object.keys(roh).filter((k) => k.startsWith('lotse.')).length >= 3 && Object.entries(roh).filter(([k]) => k.startsWith('lotse.')).every(([, v]) => v.startsWith('SOLOG1:')), roh);
  ok('Umstellung: kein Klartext mehr im Speicher', !JSON.stringify(roh).includes('Erika') && !JSON.stringify(roh).includes('90542'));
  ok('Sprache bleibt lesbar vor dem Start (lotse-lang im Klartext, nichts Persönliches)', roh['lotse-lang'] === 'de');
  // Nach dem Update öffnet SoLo leer (frischer Start, 27.12.2026); „Mit den letzten Angaben weitermachen“ holt die alten Angaben zurück
  await warte(p, () => document.getElementById('startWeiter') && !document.getElementById('startWeiter').hidden);
  await p.evaluate(() => document.getElementById('startWeiter').click());
  await warte(p, () => document.getElementById('miete') && document.getElementById('miete').value === '640');
  ok('Umstellung: alte Angaben sind nach dem Update da (Miete 640)', true);
  // Schlüssel: in IndexedDB, nicht exportierbar
  const k = await p.evaluate(() => new Promise((res) => { const r = indexedDB.open('solo-geraet'); r.onsuccess = () => { const g = r.result.transaction('schluessel').objectStore('schluessel').get('aes-v1'); g.onsuccess = () => { const key = g.result && g.result.key; if (!key) { res(null); return; } crypto.subtle.exportKey('raw', key).then(() => res({ ex: true, alg: key.algorithm.name, extractable: key.extractable }), () => res({ ex: false, alg: key.algorithm.name, extractable: key.extractable })); }; }; }));
  ok('Schlüssel in IndexedDB: AES-GCM, nicht exportierbar (exportKey scheitert)', k && k.alg === 'AES-GCM' && k.extractable === false && k.ex === false, k);
  // Neue Eingabe wird verschlüsselt gespeichert und ist nach dem Neuladen wieder da
  await p.evaluate(() => { const m = document.getElementById('miete'); m.value = '777'; m.dispatchEvent(new Event('input', { bubbles: true })); m.dispatchEvent(new Event('change', { bubbles: true })); });
  // Auf den gespeicherten Wert warten (Speichern läuft verzögert und verschlüsselt) statt fester 800 ms: sonst lädt reload() ggf. den alten Stand
  await warteGespeichert(p, 'lotse.state', (t) => { try { return String(JSON.parse(t).s.miete) === '777'; } catch (e) { return false; } });
  const roh2 = await p.evaluate(() => localStorage.getItem('lotse.state'));
  // Kein Klartext: weder Feldname noch Wert im Rohtext. Früher nur „777“: Das kommt im Base64 der Chiffre zufällig vor (etwa 1 von 100 Läufen).
  ok('Neue Eingabe: verschlüsselt gespeichert', roh2.startsWith('SOLOG1:') && !roh2.includes('miete') && !roh2.includes('"s":{'), roh2.slice(0, 80));
  await p.reload();
  await warte(p, () => document.getElementById('miete') && document.getElementById('miete').value === '777');
  ok('Nach dem Neuladen: Eingabe wieder da (entschlüsselt)', true);
  // Sicherheit und Daten zeigt „verschlüsselt“
  const anzeige = await p.evaluate(() => { const e = document.getElementById('vgGeraet'); return e ? e.textContent : ''; });
  ok('Einstellungen: Verschlüsselung wird als an angezeigt', /verschlüsselt/i.test(anzeige) && !/nicht/.test(anzeige), anzeige);
  // CSP: kein Verstoß beim Start und bei der Bedienung; ein fremdes Inline-Skript wird blockiert
  ok('CSP ohne unsafe-inline: kein Verstoß, kein Skriptfehler', verstoss.length === 0, verstoss);
  const csp = await p.evaluate(() => document.querySelector('meta[http-equiv="Content-Security-Policy"]').content);
  ok('CSP: script-src ohne unsafe-inline, mit Prüfsummen', !/unsafe-inline/.test(csp.split(';').find((x) => x.trim().startsWith('script-src'))) && /'sha256-/.test(csp), csp);
  await p.evaluate(() => { window.__fremd = false; const s = document.createElement('script'); s.textContent = 'window.__fremd = true;'; document.body.appendChild(s); });
  ok('CSP wirkt: eingeschleustes Inline-Skript läuft nicht', (await p.evaluate(() => window.__fremd)) === false);
  await browser.close();
  console.log(fails ? '\n' + fails + ' von ' + n + ' FEHLGESCHLAGEN' : '\ne2e-sicherheit: ' + n + ' Prüfungen bestanden');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.log('FAIL Absturz', e); process.exit(1); });
