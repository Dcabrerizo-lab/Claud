// Fester Bedienablauf für den Netzmitschnitt (tools/netz-mitschnitt.sh): die echte Debug-APK im Emulator, Playwright über die WebView.
// Ziel ist nicht, jede Funktion zu prüfen (das machen die anderen Tests), sondern alle Bereiche einmal zu benutzen, in denen eine
// Bibliothek etwas senden könnte: Start, Leistungs-Check mit Postleitzahl, Brief prüfen (Text und Foto-Attrappe als eingescanntes PDF),
// Texterkennung Google ML Kit (eigenes Plugin TextRecognition), Pflege-Einschätzung, Fristen, Einstellungen.
// Pflicht (sonst Exit 1, der Beleg wäre unvollständig): App startet, WebView erreichbar, ML Kit hat Text erkannt.
// Alle anderen Schritte: „warn“ bei Problemen (Oberfläche ändert sich öfter; das Netz-Ergebnis hängt nicht davon ab).
// Variante „SoLo Pflege & Rente“ (VARIANTE=pflege, APP_PKG=com.Sozialleistungslotse.pflege.test; schwer.yml Eingabe „variante“): statt
// SoLo-Leistungs-Check und Jobcenter-Brief die Wege der Variante: „Ich brauche selbst Hilfe“ → Check bis zum Ergebnis, „Ich pflege einen
// Angehörigen“, VORLESEN (Sprachausgabe des Geräts über das Plugin TextToSpeech). Texterkennung, Pflege, Fristen, Einstellungen wie SoLo.
'use strict';
const { _android: android } = require('playwright');
const { execSync } = require('child_process');
const PKG = process.env.APP_PKG || 'com.Sozialleistungslotse.test'; // Debug-APK = Test-App (applicationIdSuffix ".test")
const PFLEGE = process.env.VARIANTE === 'pflege';
const warte = (ms) => new Promise((r) => setTimeout(r, ms));
const adb = (c) => { try { return execSync('adb ' + c, { encoding: 'utf8' }); } catch (e) { return ''; } };
let pflichtFehler = 0, warn = 0;
const pflicht = (name, c, x) => { console.log((c ? 'ok    ' : 'FAIL  ') + name + (c ? '' : ' ' + String(x === undefined ? '' : x).slice(0, 300))); if (!c) pflichtFehler++; };
const schritt = (name, c, x) => { console.log((c ? 'ok    ' : 'warn  ') + name + (c ? '' : ' ' + String(x === undefined ? '' : x).slice(0, 300))); if (!c) warn++; };
const bild = (name) => adb('exec-out screencap -p > netz/' + name + '.png');

(async () => {
  const [device] = await android.devices();
  if (!device) { console.log('FAIL  kein Emulator gefunden'); process.exit(1); }
  await device.shell('monkey -p ' + PKG + ' -c android.intent.category.LAUNCHER 1');
  const webview = await device.webView({ pkg: PKG }, { timeout: 90000 });
  const p = await webview.page();
  const js = (f, a) => p.evaluate(f, a).catch((e) => 'FEHLER ' + e.message);
  const klick = (sel) => js((s) => { const e = document.querySelector(s); if (!e) return false; e.click(); return true; }, sel);
  const tippe = (sel, wert) => js(([s, w]) => { const e = document.querySelector(s); if (!e) return false; e.focus(); e.value = w; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); e.blur(); return true; }, [sel, wert]);
  const ansicht = async (a) => { await js((x) => { location.hash = '#' + x; }, a); await warte(1500); return js(() => document.getElementById('app').getAttribute('data-ansicht')); };
  const bisDa = async (f, a, ms) => { for (let t = 0; t < ms; t += 500) { if (await js(f, a) === true) return true; await warte(500); } return false; };

  // 1. Start
  pflicht('App gestartet, Oberfläche geladen', await bisDa(() => !!document.getElementById('cards'), null, 60000));
  pflicht('Native App (Capacitor)', await js(() => !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform())) === true);
  await klick('#firstOk'); bild('1-start');
  if (PFLEGE) {
    pflicht('Variante Pflege: Startseite mit „Ich brauche selbst Hilfe“', await js(() => !!document.getElementById('goSelbst') && document.documentElement.classList.contains('var-pflege')) === true);
    // 2P. „Ich brauche selbst Hilfe“ → Check Frage für Frage bis zum Ergebnis (erste Antwort bzw. „Nichts davon“/„Weiter“, Zahlen fest)
    await klick('#goSelbst'); await warte(1200); await klick('#sen-selbst-check'); await warte(1000); await klick('.sen-inhalt [data-sen-ziel="check"]'); await warte(1500);
    let fertig = false;
    for (let i = 0; i < 60 && !fertig; i++) {
      fertig = await js(() => document.querySelectorAll('#cards .card:not(.startcard)').length > 0 && !document.getElementById('sfFrage')) === true;
      if (fertig) break;
      await js(() => {
        const q = (document.getElementById('sfFrage') || {}).textContent || '', inp = document.getElementById('sfIn');
        if (inp && !inp.value) { inp.value = /Geburtsjahr|geboren/i.test(q) ? '1952' : /Postleitzahl/i.test(q) ? '91054' : '900'; inp.dispatchEvent(new Event('input', { bubbles: true })); }
        const b = document.querySelector('#schritte [data-i="0"]') || document.getElementById('sfNichts') || document.getElementById('sfWeiter');
        if (inp && document.getElementById('sfWeiter')) document.getElementById('sfWeiter').click(); else if (b) b.click();
      });
      await warte(700);
    }
    const karten = await js(() => document.querySelectorAll('#cards .card:not(.startcard)').length);
    schritt('Variante: Check bis zum Ergebnis (' + karten + ' Karten)', karten > 0, karten);
    bild('2-pflege-check');
    // 3P. Vorlesen: erster sichtbarer Vorlesen-Knopf; das Plugin TextToSpeech spricht über die Sprach-Engine des Geräts
    const vl = await js(() => { const k = [...document.querySelectorAll('.vl-knopf')].find((x) => x.offsetParent !== null); if (!k) return 'kein Knopf'; k.click(); return 'ok'; });
    await warte(6000);
    const tts = await js(() => !!(window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.TextToSpeech));
    schritt('Vorlesen ausgelöst (Plugin TextToSpeech vorhanden)', vl === 'ok' && tts === true, vl + ' / ' + tts);
    bild('3-vorlesen');
    await js(() => { const k = [...document.querySelectorAll('.vl-knopf[aria-pressed="true"]')][0]; if (k) k.click(); });
    // 3P2. „Ich pflege einen Angehörigen“
    await ansicht('start'); await klick('#goAngeh'); await warte(1500);
    schritt('Variante: Seite „Ich pflege einen Angehörigen“', await js(() => document.getElementById('app').getAttribute('data-ansicht')) === 'sen');
    bild('3-angehoerige');
  }

  if (!PFLEGE) {
  // 2. Leistungs-Check: Beispiel-Haushalt, Einkommen, Postleitzahl (Zuständigkeit wird lokal aus mitgelieferten Daten bestimmt)
  await klick('#goLeistungen'); await warte(1000);
  await klick('#p2'); await warte(800); await klick('#goLeistungen'); await warte(500);
  await tippe('#ek1Brutto', '2100'); await tippe('#plz', '91054'); await warte(2000);
  const karten = await js(() => document.querySelectorAll('#cards .card:not(.startcard)').length);
  schritt('Leistungs-Check: Karten berechnet (' + karten + ')', karten > 0, karten);
  schritt('Leistungs-Check: Postleitzahl ausgewertet', await js(() => (document.getElementById('plzOut') || {}).textContent || '') !== '');
  bild('2-check');

  // 3. Brief prüfen mit Text (Jobcenter, Aufforderung mit Frist), Frist übernehmen
  await ansicht('briefe'); await klick('#brief-jc'); await warte(800);
  await js(() => { const b = document.getElementById('elPasteBox'); if (b && b.hidden) document.getElementById('elPaste').click(); });
  await tippe('#elText', 'Jobcenter Musterstadt\nDatum: 01.12.2026\nAufforderung zur Mitwirkung\nBitte reichen Sie diese Unterlagen bis spätestens 15.12.2026 ein.\n§§ 60, 66 SGB I');
  await klick('#elLesen'); await warte(1500);
  schritt('Brief prüfen (Text): Ergebnis erscheint', await js(() => (document.getElementById('elErg') || {}).textContent.trim().length > 0) === true);
  await klick('#elJa'); await warte(800); await klick('#bs-fristbox .pp-datum-ok'); await warte(800);
  bild('3-brief-text');
  } else await ansicht('briefe');

  // 4. Foto-Attrappe: Brief als Bild (Canvas, JPEG) in ein PDF ohne Textebene verpackt = eingescannter Brief.
  //    „Brief prüfen“ → PDF: pdf.js (mitgeliefert) findet keinen Text und gibt die Seite an die Texterkennung des Geräts (ML Kit).
  const pdfOk = await js(() => new Promise((res) => {
    const c = document.createElement('canvas'); c.width = 1240; c.height = 1754;
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#000'; g.font = '44px sans-serif';
    ['Jobcenter Musterstadt', 'Datum: 01.12.2026', 'Bescheid über Grundsicherungsgeld', 'Bitte reichen Sie die Unterlagen', 'bis zum 15.12.2026 ein.'].forEach((z, i) => g.fillText(z, 120, 220 + i * 90));
    const jpg = atob(c.toDataURL('image/jpeg', 0.9).split(',')[1]);
    const W = 595, H = 842, teile = [], off = [];
    let s = '%PDF-1.4\n';
    const obj = (n, body) => { off[n] = s.length; s += n + ' 0 obj\n' + body + '\nendobj\n'; };
    obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
    obj(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
    obj(3, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + W + ' ' + H + '] /Resources << /XObject << /Im0 5 0 R >> >> /Contents 4 0 R >>');
    const inhalt = 'q ' + W + ' 0 0 ' + H + ' 0 0 cm /Im0 Do Q';
    obj(4, '<< /Length ' + inhalt.length + ' >>\nstream\n' + inhalt + '\nendstream');
    obj(5, '<< /Type /XObject /Subtype /Image /Width ' + c.width + ' /Height ' + c.height + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + jpg.length + ' >>\nstream\n' + jpg + '\nendstream');
    const xref = s.length;
    s += 'xref\n0 6\n0000000000 65535 f \n' + [1, 2, 3, 4, 5].map((n) => String(off[n]).padStart(10, '0') + ' 00000 n \n').join('');
    s += 'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF\n';
    teile.push(Uint8Array.from(s, (ch) => ch.charCodeAt(0) & 255));
    const f = new File(teile, 'brief-scan.pdf', { type: 'application/pdf' });
    const inp = document.getElementById('elPdfFile'); if (!inp) return res(false);
    const dt = new DataTransfer(); dt.items.add(f); inp.files = dt.files;
    const vorher = document.getElementById('elErg').textContent;
    inp.dispatchEvent(new Event('change', { bubbles: true }));
    let n = 0; const iv = setInterval(() => {
      n++; const fertig = !document.getElementById('elPdf').disabled;
      if ((fertig && n > 2) || n > 180) { clearInterval(iv); res({ fertig, meldung: document.getElementById('elMsg').textContent, neu: document.getElementById('elErg').textContent !== vorher }); }
    }, 500);
  }));
  schritt('Brief prüfen (Foto-Attrappe als Scan-PDF): gelesen', pdfOk && pdfOk.fertig, JSON.stringify(pdfOk));
  bild('4-brief-scan');

  // 5. Texterkennung ML Kit direkt (Pflicht): Bild in den Cache schreiben, Plugin TextRecognition aufrufen (wie bildText in src/app.js)
  const mlkit = await js(() => {
    const c = document.createElement('canvas'); c.width = 1200; c.height = 400;
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 1200, 400); g.fillStyle = '#000'; g.font = 'bold 72px sans-serif';
    g.fillText('Bescheid Jobcenter', 60, 150); g.fillText('Betrag 123,45 EUR', 60, 280);
    const P = window.Capacitor.Plugins, name = 'netz-test-' + Date.now() + '.jpg';
    return P.Filesystem.writeFile({ path: name, data: c.toDataURL('image/jpeg', 0.92).split(',')[1], directory: 'CACHE' })
      .then((r) => P.TextRecognition.recognize({ path: r.uri }))
      .then((x) => { P.Filesystem.deleteFile({ path: name, directory: 'CACHE' }).catch(() => {}); return ((x && x.lines) || []).join(' | '); });
  });
  pflicht('Texterkennung ML Kit ausgelöst und Text erkannt', /Bescheid|Jobcenter|Betrag/i.test(String(mlkit)), mlkit);
  console.log('      ML Kit erkannte: ' + String(mlkit).slice(0, 200));

  // 6. Pflege-Einschätzung: Fragen mit den vorgeschlagenen Antworten bzw. „Weiß ich nicht“ bis zum Ergebnis
  await ansicht('pflegestart'); await js(() => { if (window.SoLoPflegeStart) window.SoLoPflegeStart(); }); await warte(1500);
  let pflegeFertig = false;
  for (let i = 0; i < 90 && !pflegeFertig; i++) {
    pflegeFertig = await js(() => /Wahrscheinlich/.test((document.getElementById('pa-q') || {}).textContent || '') || !!document.querySelector('#pflegeAssist .pa-kacheln')) === true;
    if (pflegeFertig) break;
    await js(() => {
      const box = document.getElementById('pflegeAssist'); if (!box) return;
      const j = box.querySelector('#pa-jahre'); if (j && !j.value) { j.value = '84'; j.dispatchEvent(new Event('input', { bubbles: true })); }
      const btns = [...box.querySelectorAll('button')].filter((b) => !b.disabled && b.offsetParent !== null);
      const b = box.querySelector('.es-btn.an') || btns.find((x) => /Weiß ich nicht/.test(x.textContent)) || btns.find((x) => /Weiter/.test(x.textContent)) || btns.find((x) => x.classList.contains('es-btn'));
      if (b) b.click();
    });
    await warte(400);
  }
  schritt('Pflege-Einschätzung bis zum Ergebnis', pflegeFertig);
  bild('6-pflege');
  await ansicht('pflegeinfo');

  // 7. Fristen (Ordner mit der eben übernommenen Frist)
  const ord = await ansicht('ordner');
  schritt('Fristen: Ordner geöffnet', ord === 'ordner', ord);
  bild('7-fristen');

  // 8. Einstellungen: Sprache wechseln (lädt Sprachdatei aus der App), Einfache Sprache, große Schrift, Thema, Fristen-Erinnerung
  const ein = await ansicht('einst');
  schritt('Einstellungen geöffnet', ein === 'einst', ein);
  await js(() => { const s = document.getElementById('lang'); if (s) { s.value = 'en'; s.dispatchEvent(new Event('change', { bubbles: true })); } }); await warte(2500);
  await js(() => { const s = document.getElementById('lang'); if (s) { s.value = 'de'; s.dispatchEvent(new Event('change', { bubbles: true })); } }); await warte(2500);
  for (const id of ['#einfacheSpracheBtn', '#einfacheSpracheBtn', '#bigBtn', '#bigBtn', '#thema-dunkel', '#thema-auto', '#friHinweisBtn']) { await klick(id); await warte(700); }
  await js(() => document.querySelectorAll('#v-einst details').forEach((d) => { d.open = true; }));
  bild('8-einstellungen');
  await ansicht('start');

  const fehler = await js(() => 'ok');
  pflicht('WebView am Ende noch erreichbar', fehler === 'ok', fehler);
  await device.close();
  console.log(`\nNetz-Bedienablauf: ${pflichtFehler} Pflichtfehler, ${warn} Warnungen`);
  process.exit(pflichtFehler ? 1 : 0);
})().catch((e) => { console.log('FAIL  Absturz des Bedienablaufs: ' + e.message); process.exit(1); });
