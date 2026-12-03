// Fototest mit der echten Texterkennung (Google ML Kit) in der Debug-APK im Android-Emulator.
// Jedes Foto aus test/fotos (fiktive Musterbriefe, siehe test/fotos/LIESMICH.md) geht über „Brief prüfen → Foto“ in die App:
//  1. Foto per adb push auf das Gerät und in den Cache der App kopiert (run-as; Debug-APK). Klappt das nicht: über das Filesystem-Plugin.
//  2. Statt der Kamera liefert ein Test-Ersatz für Camera.getPhoto genau diesen Dateipfad (die Kamera im Emulator zeigt nur eine Testszene).
//     Alles danach ist die echte App: Knopf #elScan → fotoText → TextRecognition (ML Kit) → Einlesen → Vorschlag „Das ist wahrscheinlich …“.
//  3. Erkannter Text (Zeilen von ML Kit) und angezeigter Vorschlag werden abgegriffen und mit test/fotos/soll.json verglichen
//     (tools/fotos-vergleich.js: Art, Vorschlag, Datum, Frist, Felder).
// Ergebnis: fotos-ergebnis.json (Artefakt) und Tabelle in der Job-Zusammenfassung ($GITHUB_STEP_SUMMARY).
// Rot (Exit 1) nur bei Absturz der App, wenn kein einziges Foto Text liefert oder ein gerades Foto keinen Text liefert.
// Abweichungen bei Werten sind Befunde für die Erkennung (Tabelle), kein Fehler des Laufs.
'use strict';
const { _android: android } = require('playwright');
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const V = require('./fotos-vergleich.js');
const PKG = 'com.Sozialleistungslotse.test'; // Debug-APK = Test-App (applicationIdSuffix ".test")
const ORDNER = path.join(__dirname, '..', 'test', 'fotos');
const adb = (c) => execSync('adb ' + c, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
const warte = (ms) => new Promise((r) => setTimeout(r, ms));
const MIN_ZEICHEN = 20; // darunter gilt ein Foto als „kein Text“

(async () => {
  const [device] = await android.devices();
  if (!device) { console.log('::error::kein Emulator gefunden'); process.exit(1); }
  const api = adb('shell getprop ro.build.version.sdk').trim();
  adb('logcat -c');
  await device.shell('am force-stop ' + PKG);
  await device.shell('monkey -p ' + PKG + ' -c android.intent.category.LAUNCHER 1');
  const webview = await device.webView({ pkg: PKG }, { timeout: 90000 });
  const p = await webview.page();
  const skriptFehler = []; p.on('pageerror', (e) => skriptFehler.push(e.message));
  const da = async (sel, ms) => { for (let t = 0; t < ms; t += 500) { if (await p.evaluate((s) => !!document.querySelector(s), sel).catch(() => false)) return; await warte(500); } throw new Error('nicht gefunden: ' + sel); };
  await da('#elScan', 60000);
  await warte(1500);
  if (!(await p.evaluate(() => !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform())))) { console.log('::error::App läuft nicht als native App (Capacitor)'); process.exit(1); }
  await p.evaluate(() => { const f = document.getElementById('firstOk'); if (f && f.offsetParent !== null) f.click(); const b = document.getElementById('goBriefe'); if (b) b.click(); });
  await warte(1000);

  // Test-Ersatz für die Kamera und Mitschnitt der ML-Kit-Zeilen (die echte Texterkennung bleibt dahinter)
  const weg = await p.evaluate(() => {
    const P = window.Capacitor.Plugins;
    window.__echtRec = window.__echtRec || P.TextRecognition;
    if (!window.__echtRec) return 'kein TextRecognition-Plugin';
    const cam = { getPhoto: () => Promise.resolve({ path: window.__fotoPfad, format: 'jpeg' }), __test: true };
    const rec = { recognize: (o) => window.__echtRec.recognize(o).then((r) => { window.__fotoZeilen = (r && r.lines) || []; return r; }, (e) => { window.__fotoFehler = String((e && e.message) || e); throw e; }), __test: true };
    const setze = (name, wert) => { try { P[name] = wert; } catch (e) { /* schreibgeschützt */ } if (P[name] !== wert) { try { Object.defineProperty(P, name, { value: wert, configurable: true, writable: true }); } catch (e) { /* nicht möglich */ } } return P[name] === wert; };
    return setze('Camera', cam) && setze('TextRecognition', rec) ? 'ui' : 'direkt';
  });
  if (weg === 'kein TextRecognition-Plugin') { console.log('::error::TextRecognition-Plugin fehlt in der App'); process.exit(1); }
  console.log('Weg: ' + (weg === 'ui' ? 'Knopf „Foto“ in Brief prüfen (Kamera durch Testdatei ersetzt)' : 'Texterkennung direkt, Text über „Text einfügen“'));

  const cacheDir = '/data/data/' + PKG + '/cache';
  let pushGeht = true;
  const ergebnisse = [];
  let absturz = '';
  for (const f of V.SOLL.fotos) {
    const datei = path.join(ORDNER, f.datei), name = 'solo-fototest.jpg';
    const e = { datei: f.datei, zeilen: [], text: '', appZeigt: '', fehler: '' };
    const t0 = Date.now();
    try {
      // 1. Foto aufs Gerät
      let pfad = null;
      if (pushGeht) {
        try {
          adb(`push "${datei}" /data/local/tmp/${name}`);
          adb(`shell run-as ${PKG} cp /data/local/tmp/${name} ${cacheDir}/${name}`);
          if (/solo-fototest/.test(adb(`shell run-as ${PKG} ls ${cacheDir}`))) pfad = 'file://' + cacheDir + '/' + name; else pushGeht = false;
        } catch (x) { pushGeht = false; console.log('adb push/run-as nicht möglich, weiter über das Filesystem-Plugin: ' + String(x.message).slice(0, 200)); }
      }
      if (!pfad) {
        const b64 = fs.readFileSync(datei).toString('base64');
        pfad = await p.evaluate(([d, n]) => window.Capacitor.Plugins.Filesystem.writeFile({ path: n, data: d, directory: 'CACHE' }).then((r) => r.uri), [b64, name]);
      }
      // 2. Einlesen zurücksetzen (gesammelte Seiten leeren) und Foto lesen
      await p.evaluate((pf) => { window.__fotoPfad = pf; window.__fotoZeilen = undefined; window.__fotoFehler = undefined; const t = document.getElementById('elText'); if (t) t.value = ''; document.getElementById('elLesen').click(); const m = document.getElementById('elMsg'); if (m) m.textContent = ''; }, pfad);
      if (weg === 'ui') {
        await p.evaluate(() => document.getElementById('elScan').click());
        for (let i = 0; i < 120; i++) { await warte(500); const s = await p.evaluate(() => ({ fertig: window.__fotoZeilen !== undefined || window.__fotoFehler !== undefined, frei: !document.getElementById('elScan').disabled })); if (s.fertig && s.frei) break; }
        await warte(500);
      } else {
        await p.evaluate((pf) => window.__echtRec.recognize({ path: pf }).then((r) => { window.__fotoZeilen = (r && r.lines) || []; }, (x) => { window.__fotoFehler = String((x && x.message) || x); }), pfad);
        await p.evaluate(() => { const t = document.getElementById('elText'); t.value = (window.__fotoZeilen || []).join('\n'); document.getElementById('elLesen').click(); });
        await warte(500);
      }
      const r = await p.evaluate(() => ({ zeilen: window.__fotoZeilen, fehler: window.__fotoFehler, was: (document.getElementById('elVsWas') || {}).textContent || '', msg: (document.getElementById('elMsg') || {}).textContent || '' }));
      e.zeilen = r.zeilen || []; e.text = e.zeilen.join('\n'); e.fehler = r.fehler || (r.zeilen === undefined ? 'keine Antwort der Texterkennung' : '');
      e.appZeigt = (r.was || r.msg).trim();
    } catch (x) { e.fehler = String(x.message || x).slice(0, 300); }
    e.ms = Date.now() - t0;
    try { adb('shell pidof ' + PKG); } catch (x) { absturz = 'App läuft nach ' + f.datei + ' nicht mehr'; }
    ergebnisse.push(e);
    console.log(`${f.datei.padEnd(11)} ${f.aufnahme.padEnd(8)} ${String(e.text.replace(/\s/g, '').length).padStart(5)} Zeichen  ${e.ms} ms  ${e.appZeigt || e.fehler}`);
    if (absturz) break;
  }
  try { adb('exec-out screencap -p > emulator-fotos.png'); } catch (x) { /* nur Bild */ }
  const log = (() => { try { return adb('logcat -d'); } catch (x) { return ''; } })();
  if (/FATAL EXCEPTION/.test(log) && new RegExp('Process: ' + PKG.replace(/\./g, '\\.')).test(log)) absturz = absturz || 'Absturz im Log (FATAL EXCEPTION)';

  const texte = Object.fromEntries(ergebnisse.map((e) => [e.datei, e.text]));
  const erg = { stand: new Date().toISOString(), geraet: 'Android-Emulator API ' + api, weg: weg === 'ui' ? 'Brief prüfen → Foto (Kamera durch Testdatei ersetzt)' : 'ML Kit direkt, Text eingefügt', fotos: ergebnisse, skriptFehler, absturz, auswertung: V.auswerten(texte) };
  fs.writeFileSync('fotos-ergebnis.json', JSON.stringify(erg, null, 1));
  const md = V.bericht(erg);
  console.log('\n' + md);
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, md + '\n');

  const ohneText = ergebnisse.filter((e) => e.text.replace(/\s/g, '').length < MIN_ZEICHEN);
  const geradeOhne = ohneText.filter((e) => (V.SOLL.fotos.find((f) => f.datei === e.datei) || {}).aufnahme === 'gerade');
  ohneText.filter((e) => !geradeOhne.includes(e)).forEach((e) => console.log(`::warning::Kein Text erkannt: ${e.datei} (${(V.SOLL.fotos.find((f) => f.datei === e.datei) || {}).aufnahme})`));
  if (skriptFehler.length) console.log('::warning::Skriptfehler in der App: ' + skriptFehler.slice(0, 5).join(' | '));
  await device.close().catch(() => {});
  if (absturz) { console.log('::error::' + absturz); process.exit(1); }
  if (ergebnisse.length < V.SOLL.fotos.length) { console.log('::error::Nicht alle Fotos gelesen'); process.exit(1); }
  if (ohneText.length === ergebnisse.length) { console.log('::error::Kein einziges Foto lieferte Text'); process.exit(1); }
  if (geradeOhne.length) { console.log('::error::Kein Text bei geraden Fotos: ' + geradeOhne.map((e) => e.datei + (e.fehler ? ' (' + e.fehler + ')' : '')).join(', ')); process.exit(1); }
  console.log(`Fototest fertig: ${ergebnisse.length} Fotos gelesen, ${ohneText.length} ohne Text`);
  process.exit(0);
})().catch((e) => { console.log('::error::' + e.message); process.exit(1); });
