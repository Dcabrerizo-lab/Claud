// Menü mit drei Strichen und Auftakt [menue] (src/menue.js, David 26.12.2026), SoLo Start im Browser:
//  - 13 Sprachen × Handy 320/390 px und PC 1280 px, Schrift 100/200 %: „☰ Menü“ und Logo passen in die Kopfzeile, mindestens 44 px, nichts ragt hinaus; Menü auf der richtigen Seite (Arabisch rechts).
//  - Auf- und Zuklappen: Knopf, Esc, Klick daneben, Zurück-Taste (bleibt auf der Seite), nach jeder Auswahl; zu = kein Halt für die Tab-Taste.
//  - Alle Ziele: Mein Ordner, Suchen, Sprache, Hilfe, Einstellungen (mit Rückweg), Logo führt zu Start. Auch über einem Blatt (Antrag) am Handy.
//  - Auftakt: erscheint beim Öffnen, verschwindet von selbst, fängt keine Klicks ab, kommt beim Neuladen nicht noch einmal.
/* global document, innerWidth, getComputedStyle, window */
'use strict';
const path = require('path'), { chromium } = require('playwright');
const URL_ = 'file://' + path.join(__dirname, '..', 'dist', 'solo-start.html');
const SPR = ['de', 'en', 'tr', 'ar', 'ru', 'uk', 'pl', 'ro', 'fr', 'fa-AF', 'fa', 'ps', 'so'], RTL = ['ar', 'fa', 'fa-AF', 'ps'];
let n = 0, fehler = 0; const ck = (name, ok, info) => { n++; if (!ok) { fehler++; console.log('FAIL [menue] ' + name + (info === undefined ? '' : ' -> ' + JSON.stringify(info))); } };
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME_PFAD || undefined });
  const neu = async (w, h, auftakt) => {
    const c = await b.newContext({ viewport: { width: w, height: h }, locale: 'de-DE', bypassCSP: true });
    await c.addInitScript((a) => { window.__SOLO_TEST__ = true; window.__SOLO_AUFTAKT__ = a; try { if (!localStorage.getItem('lotse.ack')) { localStorage.setItem('lotse.ack', '1'); localStorage.setItem('lotse.checkWeg', 'alles'); } } catch (e) { /* ohne Speicher */ } }, !!auftakt);
    const p = await c.newPage(); p.fehler = []; p.on('pageerror', (e) => p.fehler.push(e.message)); await p.goto(URL_); await p.waitForFunction(() => window.__solo && document.getElementById('mnKopf') && !document.getElementById('mnKopf').hidden); return p;
  };
  const sicht = (p, s) => p.locator(s).first().isVisible(), ans = (p) => p.evaluate(() => document.getElementById('app').getAttribute('data-ansicht'));
  const auf = async (p) => { if (!(await sicht(p, '#appnav'))) await p.click('#mnKnopf'); };
  for (const [w, h] of [[320, 640], [390, 844], [1280, 800]]) {
    const p = await neu(w, h);
    for (const l of SPR) for (const gross of [false, true]) {
      await p.evaluate(([x, g]) => { const s = document.getElementById('lang'); if (s.value !== x) { s.value = x; s.dispatchEvent(new Event('change', { bubbles: true })); } document.documentElement.style.fontSize = g ? '32px' : ''; }, [l, gross]);
      await p.waitForFunction((x) => document.getElementById('app').getAttribute('lang') === x || document.documentElement.lang === x, l); await p.waitForTimeout(80); await auf(p); // testguete: ok kurze Pause nach echter Eingabe im Browser
      const m = await p.evaluate(() => { const r = (id) => { const x = document.getElementById(id).getBoundingClientRect(); return [x.left, x.right, x.width, x.height, x.top, x.bottom]; }, N = document.getElementById('appnav');
        const zeilen = [...N.querySelectorAll('button')].filter((e) => e.getClientRects().length).map((e) => ({ t: e.innerText.trim(), breit: e.scrollWidth <= e.clientWidth + 1, h: e.getBoundingClientRect().height }));
        return { k: r('mnKnopf'), o: r('mnLogo'), n: r('appnav'), kopf: r('mnKopf'), wort: document.getElementById('mnWort').textContent, zeilen, b: innerWidth, quer: document.documentElement.scrollWidth }; });
      const wo = l + ' ' + w + ' px' + (gross ? ' 200 %' : '');
      ck(wo + ': Kopfzeile passt, Knopf und Logo mindestens 44 px, überdecken sich nicht', [m.k, m.o].every((x) => x[0] >= -0.5 && x[1] <= m.b + 0.5 && x[2] >= 44 && x[3] >= 44) && (m.k[1] <= m.o[0] + 0.5 || m.o[1] <= m.k[0] + 0.5) && !!m.wort && m.quer <= m.b + 1, m);
      ck(wo + ': Menü ' + (RTL.includes(l) ? 'rechts' : 'links') + ', unter der Kopfzeile, sieben Punkte, nichts abgeschnitten', (RTL.includes(l) ? Math.abs(m.n[1] - m.b) < 1.5 : Math.abs(m.n[0]) < 1.5) && Math.abs(m.n[4] - m.kopf[5]) <= 1.5 && m.zeilen.length === 7 && m.zeilen.every((z) => z.t && z.breit && z.h >= 44), m);
      await p.keyboard.press('Escape');
    }
    ck(w + ' px: keine Skriptfehler (Sprachen)', !p.fehler.length, p.fehler); await p.context().close();
  }
  for (const [w, h] of [[390, 844], [1280, 800]]) {
    const p = await neu(w, h), wo = w + ' px: ';
    ck(wo + 'zu Beginn zu; Hilfe, Zahnrad und Lupe stehen nicht mehr einzeln oben', !(await sicht(p, '#appnav')) && !(await sicht(p, '#werkzeuge')) && !(await sicht(p, '#hilfeStart')));
    await p.click('#mnKnopf'); ck(wo + 'Knopf öffnet, aria-expanded, Fokus im Menü', await p.evaluate(() => document.getElementById('mnKnopf').getAttribute('aria-expanded') === 'true' && document.getElementById('appnav').contains(document.activeElement)));
    await p.keyboard.press('Escape'); ck(wo + 'Esc schließt, Fokus wieder auf dem Knopf', !(await sicht(p, '#appnav')) && await p.evaluate(() => document.activeElement.id === 'mnKnopf'));
    await p.click('#mnKnopf'); await p.mouse.click(w - 15, h - 40); ck(wo + 'Klick daneben schließt, sonst nichts', !(await sicht(p, '#appnav')) && (await ans(p)) === 'start');
    await auf(p); await p.click('#appnav [data-ansicht="ordner"]'); await p.waitForTimeout(150); ck(wo + '„Mein Ordner“ öffnet die Seite, Menü zu', (await ans(p)) === 'ordner' && !(await sicht(p, '#appnav'))); // testguete: ok kurze Pause nach echter Eingabe im Browser
    await auf(p); await p.goBack(); await p.waitForTimeout(400); ck(wo + 'Zurück-Taste schließt nur das Menü', !(await sicht(p, '#appnav')) && (await ans(p)) === 'ordner', await ans(p)); // testguete: ok kurze Pause nach echter Eingabe im Browser
    await auf(p); await p.click('#navSuche'); ck(wo + 'Suchen', await sicht(p, '#suFenster')); await p.click('#suZu');
    await auf(p); await p.click('#navHilfe'); await p.waitForTimeout(100); ck(wo + 'Hilfe', await sicht(p, '#hilfeFenster')); await p.keyboard.press('Escape'); ck(wo + 'Hilfe zu: Fokus auf dem Menü-Knopf', await p.evaluate(() => document.activeElement.id === 'mnKnopf'), await p.evaluate(() => document.activeElement.id || document.activeElement.tagName)); // testguete: ok kurze Pause nach echter Eingabe im Browser
    await auf(p); await p.click('#navSprache'); await p.waitForTimeout(300); ck(wo + 'Sprache öffnet die Sprachwahl', (await ans(p)) === 'einst' && await sicht(p, '#lang'), await ans(p)); // testguete: ok kurze Pause nach echter Eingabe im Browser
    await p.locator('#es-anzeige [data-nav-zurueck]').first().click(); await p.waitForTimeout(250); ck(wo + 'Zurück aus der Sprachwahl: Einstellungen, nie das Such-Fenster', (await ans(p)) === 'einst' && !(await sicht(p, '#suFenster'))); // testguete: ok kurze Pause nach echter Eingabe im Browser
    await p.click('#mnLogo'); await p.waitForTimeout(200); ck(wo + 'Logo führt zu Start', (await ans(p)) === 'start'); // testguete: ok kurze Pause nach echter Eingabe im Browser
    await p.evaluate(() => document.getElementById('dwAntrag').click()); await p.waitForSelector('#aw:not([hidden])'); await p.evaluate(() => { const m = document.querySelector('#aw .aw-mehr'); if (m) m.open = true; }); await p.locator('[data-aw-wahl="wohngeld"]').first().click(); await p.waitForFunction(() => !document.querySelector('#aw [data-aw-wahl]')); await p.waitForTimeout(150); // testguete: ok kurze Pause nach echter Eingabe im Browser
    ck(wo + 'Kopfzeile auch über einem Antrag', await sicht(p, '#mnKnopf')); await auf(p); await p.click('#navEinst'); await p.waitForTimeout(250); ck(wo + 'Einstellungen aus einem Antrag heraus, mit Rückweg', (await ans(p)) === 'einst' && await sicht(p, '#dwEinstZurueck') && !(await p.evaluate(() => document.getElementById('app').classList.contains('pm'))), await ans(p)); // testguete: ok kurze Pause nach echter Eingabe im Browser
    await p.click('#dwEinstZurueck'); await p.waitForFunction(() => { const e = document.getElementById('aw'); return e && !e.hidden && !e.querySelector('[data-aw-wahl]') && /Wohngeld/.test(e.textContent); }, null, { timeout: 5000 }).catch(() => {}); ck(wo + '„Zurück“ führt aus den Einstellungen wieder in denselben Antrag', await sicht(p, '#aw') && await p.evaluate(() => !document.querySelector('#aw [data-aw-wahl]') && /Wohngeld/.test(document.getElementById('aw').textContent)), await ans(p));
    ck(wo + 'keine Skriptfehler', !p.fehler.length, p.fehler); await p.context().close();
  }
  // [zurueck-blatt] Browser-Zurück mit offenem Antrag: eine Seite zurück im Antrag, nie ganz aus SoLo hinaus; aus den Einstellungen zurück in denselben Antrag (Fund 26.12.2026)
  for (const [w, h] of [[390, 844], [1280, 800]]) {
    const p = await neu(w, h), wo = 'Browser-Zurück ' + w + ' px: ', offen = () => p.evaluate(() => (window.AntragswegApp && window.AntragswegApp.offen() ? window.AntragswegApp.offenId() : '')), zurueck = async () => { await p.goBack().catch(() => {}); await p.waitForTimeout(350); }; // testguete: ok kurze Pause nach echter Eingabe im Browser
    const antrag = async () => { await p.evaluate(() => document.getElementById('dwAntrag').click()); await p.waitForSelector('#aw:not([hidden])'); await p.evaluate(() => { const m = document.querySelector('#aw .aw-mehr'); if (m) m.open = true; }); await p.locator('[data-aw-wahl="wohngeld"]').first().click(); await p.waitForFunction(() => window.AntragswegApp.offenId() === 'wohngeld', null, { timeout: 5000 }).catch(() => {}); };
    await auf(p); await p.waitForTimeout(60); await zurueck(); ck(wo + 'Menü auf der Startseite: Zurück schließt nur das Menü', p.url().startsWith(URL_) && !(await sicht(p, '#appnav')) && (await ans(p)) === 'start', p.url()); // testguete: ok kurze Pause nach echter Eingabe im Browser
    for (let i = 0; i < 3; i++) { await auf(p); await p.click('#mnKnopf'); } await p.waitForTimeout(400); ck(wo + 'Menü mehrmals auf und zu: Start, Verlauf ruhig', (await ans(p)) === 'start' && await p.evaluate(() => !window.Navigation.stand().warte && window.Navigation.tiefe() === 0)); // testguete: ok kurze Pause nach echter Eingabe im Browser
    await antrag(); ck(wo + 'Antrag offen', (await offen()) === 'wohngeld', await offen());
    await zurueck(); ck(wo + 'aus dem Antrag zur Auswahl, SoLo bleibt offen', p.url() === URL_ + '#start' && (await offen()) === 'wahl', [p.url(), await offen().catch((e) => e.message)]);
    await zurueck(); ck(wo + 'aus der Auswahl zur Startseite, SoLo bleibt offen', p.url() === URL_ + '#start' && (await offen()) === '' && (await ans(p)) === 'start', p.url());
    await antrag(); await auf(p); await p.click('#navEinst'); await p.waitForTimeout(300); ck(wo + 'Einstellungen offen', (await ans(p)) === 'einst'); // testguete: ok kurze Pause nach echter Eingabe im Browser
    await zurueck(); await p.waitForFunction(() => window.AntragswegApp.offen(), null, { timeout: 5000 }).catch(() => {}); ck(wo + 'aus den Einstellungen zurück in denselben Antrag', (await offen()) === 'wohngeld', [await ans(p), await offen()]);
    await auf(p); await p.click('#navSprache'); await p.waitForFunction(() => document.getElementById('lang').getClientRects().length, null, { timeout: 5000 }).catch(() => {}); ck(wo + 'Sprache aus dem Antrag offen', await sicht(p, '#lang')); await zurueck(); await zurueck(); await p.waitForFunction(() => window.AntragswegApp.offen(), null, { timeout: 5000 }).catch(() => {}); ck(wo + 'aus der Sprachwahl über die Einstellungen zurück in denselben Antrag', (await offen()) === 'wohngeld', [await ans(p), await offen()]);
    // [zurueck-gleichzeitig] „Zurück“, während die neue Seite gerade ihren Eintrag im Verlauf bekommt: der Browser springt zwei weit, SoLo geht trotzdem nur eine Ebene hoch. Gegenprobe: später sind zwei Schritte zwei Ebenen
    for (const spaeter of [false, true]) {
      await auf(p); await p.evaluate((s) => new Promise((r) => { document.getElementById('navSprache').click(); const los = () => { window.history.go(-2); r(); }, w = () => (window.Navigation.tiefe() === 2 ? (s ? setTimeout(los, 700) : los()) : setTimeout(w, 1)); w(); }), spaeter);
      await p.waitForFunction((s) => (s ? window.AntragswegApp.offen() : window.Navigation.pfad() === 'einst'), spaeter, { timeout: 5000 }).catch(() => {}); ck(wo + 'Zurück im selben Augenblick wie die neue Seite: ' + (spaeter ? 'Gegenprobe, zwei Ebenen' : 'nur eine Ebene'), spaeter ? (await offen()) === 'wohngeld' : (await ans(p)) === 'einst' && !(await offen()), [await ans(p), await offen()]);
      if (!spaeter) { await zurueck(); await p.waitForFunction(() => window.AntragswegApp.offen(), null, { timeout: 5000 }).catch(() => {}); ck(wo + 'danach zurück in denselben Antrag', (await offen()) === 'wohngeld', await offen()); }
    }
    ck(wo + 'keine Skriptfehler', !p.fehler.length, p.fehler); await p.context().close();
  }
  { // [ohne-einzelpin] Einzelne Vorgänge lassen sich nicht mehr mit eigener PIN sperren, die PIN der ganzen App bleibt (David 26.12.2026)
    const p = await neu(390, 844); await p.evaluate(() => { window.__solo.vgAnlegen('Eins'); }); await p.waitForTimeout(200); await p.evaluate(() => { window.__solo.vgAnlegen('Zwei'); }); await p.waitForTimeout(200); await auf(p); await p.click('#appnav [data-ansicht="ordner"]'); await p.click('#vgBearb'); // testguete: ok kurze Pause nach echter Eingabe im Browser
    const tx = await p.evaluate(() => document.getElementById('setHaushalte').innerText); ck('Bearbeiten: Umbenennen und Löschen ja, „Mit PIN sperren“ nein', /Umbenennen/.test(tx) && /Löschen/.test(tx) && !/PIN/.test(tx), tx.slice(0, 200));
    ck('PIN der ganzen App bleibt in den Einstellungen', await p.evaluate(() => !!document.getElementById('vgPinSchalter'))); await p.context().close(); }
  {
    const p = await neu(390, 844, true), da = () => p.evaluate(() => { const e = document.getElementById('auftakt'), c = getComputedStyle(e); return c.display !== 'none' && c.visibility !== 'hidden' && Number(c.opacity) > 0; });
    ck('Auftakt: fängt keine Klicks ab, nicht für Vorleseprogramme', await p.evaluate(() => getComputedStyle(document.getElementById('auftakt')).pointerEvents === 'none' && document.getElementById('auftakt').getAttribute('aria-hidden') === 'true' && getComputedStyle(document.getElementById('auftakt')).display !== 'none'));
    // Zeit der Animation selbst stellen: Auf einem langsamen Rechner sind beim ersten Blick schon mehr als zwei Sekunden um (Fund 28.12.2026)
    ck('Auftakt steht 2 Sekunden (David 27.12.2026): kurz davor noch ganz da', await p.evaluate(() => { const e = document.getElementById('auftakt'), a = e.getAnimations()[0]; if (!a) return false; a.pause(); a.currentTime = 1950; const ok = Number(getComputedStyle(e).opacity) === 1 && a.effect.getTiming().delay === 2000; a.play(); return ok; }));
    await p.waitForTimeout(2500); ck('Auftakt verschwindet von selbst', !(await da())); // testguete: ok kurze Pause nach echter Eingabe im Browser
    await p.reload(); await p.waitForFunction(() => window.__solo); ck('Neuladen: kein zweiter Auftakt', await p.evaluate(() => getComputedStyle(document.getElementById('auftakt')).display === 'none')); await p.context().close();
    const q = await neu(390, 844); ck('Auftakt im Druck und in den Tests aus', await q.evaluate(() => getComputedStyle(document.getElementById('auftakt')).display === 'none')); await q.context().close();
  }
  await b.close(); console.log(fehler ? fehler + ' von ' + n + ' FEHLER [menue]' : 'OK [menue]: ' + n + ' Prüfungen'); process.exit(fehler ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
