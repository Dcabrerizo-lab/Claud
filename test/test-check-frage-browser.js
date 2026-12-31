// [check-frage-da] Antrag verlassen, egal wie: Die Frage „Diese Angaben auch für den Check nutzen?“ steht danach sichtbar und genau einmal über dem Ergebnis (Prüferfund 28.12.2026: Nach „Später weitermachen“ blieb das Ergebnis still auf dem alten Stand).
// Echter Browser, 390 und 1280 px. Wege: „Später weitermachen“, „← Zurück“ (auch von der Seite für den Check), Menü, Adresse, Zurück des Browsers. Gegenprobe: nichts anderes im Antrag → keine Frage.
/* global document, window, localStorage, location, history */
'use strict';
const fs = require('fs'), path = require('path'), http = require('http'), { chromium } = require('playwright');
let n = 0, rot = 0; const ck = (t, ok, x) => { n++; if (!ok) { rot++; console.log('FAIL [check-frage-da] ' + t, x === undefined ? '' : JSON.stringify(x)); } };
(async () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'dist', 'solo-start.html'), 'utf8'), srv = http.createServer((q, r) => { r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); r.end(q.url === '/' ? html : ''); }); await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const url = 'http://127.0.0.1:' + srv.address().port + '/', b = await chromium.launch({ executablePath: process.env.CHROME_PFAD || undefined });
  for (const [w, h] of [[390, 844], [1280, 850]]) for (const [weg, jahr] of [['Später', '1980'], ['Zurück', '1980'], ['Menü', '1980'], ['Adresse', '1980'], ['Browser zurück', '1980'], ['Später', '1990']]) {
    const t = w + ' px, ' + weg + (jahr === '1990' ? ', gleiche Angaben' : '') + ': ', err = [], c = await b.newContext({ viewport: { width: w, height: h }, locale: 'de-DE' }), p = await c.newPage(); p.on('pageerror', (e) => err.push(e.message));
    await c.addInitScript(() => { window.__SOLO_TEST__ = true; window.__SOLO_FRISCH__ = true; localStorage.setItem('lotse.ack', '1'); localStorage.setItem('lotse.checkWeg', 'alles'); }); await p.goto(url); await p.waitForFunction(() => window.__solo && window.__solo.vgListe && document.getElementById('miete'));
    await p.evaluate(() => { window.__solo.set({ adults: 1, kids: 0, gebJahr: 1990, miete: 480, ek1Art: 'lohn', ek1Brutto: 1800, bezug: {}, plz: '91054' }); window.__solo.speichern(); location.hash = '#leistungen'; return window.__solo.fertig(); }); await p.waitForFunction(() => document.getElementById('app').getAttribute('data-ansicht') === 'leistungen');
    await p.evaluate(() => { window.AntragswegApp.oeffnen('wohngeld'); }); const f = p.locator('#aw .aw input:visible'); await f.nth(2).waitFor(); for (const [i, x] of [[0, 'Mira'], [1, 'Beispiel'], [2, '04.05.' + jahr]]) await f.nth(i).fill(x); await p.click('#aw .aw-weiter'); await p.waitForFunction(() => { const x = document.querySelector('#aw .aw h2'); return x && /Fragen zu dir/.test(x.textContent.replace(/\u00ad/g, '')); });
    const zu = () => p.evaluate(() => { const a = document.getElementById('aw'); return !a || a.hidden; });
    if (weg === 'Später') await p.click('#aw .spaeter-k');
    if (weg === 'Zurück') for (let i = 0; i < 10 && !(await zu()); i++) { await p.click('#awClose'); await p.waitForTimeout(80); /* testguete: ok Seite zeichnet nach */ }
    if (weg === 'Menü') await p.evaluate(() => document.querySelector('#appnav [data-ansicht="ordner"]').click()); // im offenen Antrag verdeckt, der Wechsel muss trotzdem stimmen (Tastatur, Suche)
    if (weg === 'Adresse') await p.evaluate(() => { location.hash = '#ordner'; });
    if (weg === 'Browser zurück') for (let i = 0; i < 10 && !(await zu()); i++) { await p.evaluate(() => history.back()); await p.waitForTimeout(150); /* testguete: ok Verlauf meldet sich verzögert */ }
    await p.waitForFunction(() => { const a = document.getElementById('aw'); return !a || a.hidden; }, null, { timeout: 5000 }).catch(() => {}); ck(t + 'Antrag ist zu', await zu());
    // „Was steht mir zu?“
    await p.evaluate(() => { location.hash = '#start'; }); await p.waitForFunction(() => document.getElementById('app').getAttribute('data-ansicht') === 'start'); await p.evaluate(() => { location.hash = '#leistungen'; }); await p.waitForFunction(() => document.getElementById('app').getAttribute('data-ansicht') === 'leistungen'); await p.waitForTimeout(300); // testguete: ok PC-Spalten zeichnen sich verzögert
    const s = await p.evaluate(() => { const l = document.querySelectorAll('[id="acKarte"]'), k = l[0], r = k && k.getBoundingClientRect(); return { zahl: l.length, sichtbar: !!r && r.width > 100 && r.height > 20 && k.checkVisibility(), seite: !!k && !!k.querySelector('.ac-los'), text: k ? k.innerText.replace(/\s+/g, ' ').slice(0, 160) : '', faellig: window.AkteCheckApp.stand().faellig, ergebnis: (document.getElementById('ergebnis') || document.body).getClientRects().length }; });
    if (jahr === '1990') ck(t + 'keine Frage', !s.zahl && !s.faellig, s); else ck(t + 'die Frage steht sichtbar und genau einmal da', s.zahl === 1 && s.sichtbar && s.seite && /Check nutzen|Stimmt das noch/.test(s.text), s);
    ck(t + 'keine Skriptfehler', !err.length, err); await c.close();
  }
  // Nur geöffnet und gleich zurück, nichts geändert, nur Ergänzungen offen: keine Zwischenseite (Fund 28.12.2026: 75 Zurück-Wege blieben im Antrag hängen). Danach steht die Frage weiter über dem Ergebnis. Lage „antrag“ wie in test/klick-lagen.js
  { const S = require('./pruefbibliothek/seiten.js'), s = await S.sitzung(b, 'start', { breite: 390, hoehe: 844 }), p = s.page; await require('./klick-lagen.js').antrag.bauen(s, S); const lage = await p.evaluate(() => window.AkteCheckApp.stand()); ck('Gegenprobe: Frage ist fällig, nur Ergänzungen', lage.faellig && lage.liste.every((e) => e.art === 'leer'), lage.liste.map((e) => e.art));
    for (const id of ['kindergeld', 'ggeld']) { await p.evaluate((x) => window.AntragswegApp.oeffnen(x), id); await p.locator('#aw .aw h2').first().waitFor(); await p.click('#awClose'); ck(id + ' geöffnet und gleich zurück: Antrag ist zu', await p.waitForFunction(() => { const a = document.getElementById('aw'); return !a || a.hidden; }, null, { timeout: 3000 }).then(() => true, () => false)); }
    ck('die Frage bleibt fällig', await p.evaluate(() => window.AkteCheckApp.stand().faellig)); await s.ctx.close(); }
  await b.close(); srv.close(); console.log(rot ? rot + ' von ' + n + ' FEHLGESCHLAGEN (check-frage-da)' : 'Frage zum Check nach dem Antrag: alle ' + n + ' Prüfungen bestanden'); process.exit(rot ? 1 : 0);
})().catch((e) => { console.log('FAIL [check-frage-da] ' + e.stack); process.exit(1); });
