// Pflegegutachten prüfen: eine Sache nach der anderen [pf-stufen] (erweiterungen/vorschau.js pfAnsicht, Ü1, David 26.12.2026), SoLo Start im Browser, 390 und 1280 px:
//  - Auf jeder Seite genau ein gefüllter Hauptknopf, nichts ragt hinaus; das Schreiben steht nicht da, solange es kein Ergebnis gibt.
//  - Ganzer Weg: Gutachten lesen → sechs Bereiche → Werte bestätigen → Ergebnis → was passt → wo anders → Angaben → Schreiben. Keine Angabe geht verloren.
//  - Jedes Feld und jeder Knopf der Prüfung ist auf mindestens einer Seite zu sehen. „Zurück“ (Knopf und Browser) geht genau eine Seite zurück.
//  - Ohne Ergebnis bleibt das fristwahrende Schreiben über einen Link erreichbar; private Versicherung: kein Widerspruch, sondern die Liste für die Beratung.
//  - 13 Sprachen: neue Texte übersetzt, nichts ragt hinaus.
'use strict';
const path = require('path'), { chromium } = require('playwright'), P = require('../erweiterungen/pflege.js'), DE = require('../src/lang/zusatz/de.json');
const URL_ = 'file://' + path.join(__dirname, '..', 'dist', 'solo-start.html'), SPR = ['de', 'en', 'tr', 'ar', 'ru', 'uk', 'pl', 'ro', 'fr', 'fa-AF', 'fa', 'ps', 'so'];
const tag = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return String(d.getDate()).padStart(2, '0') + '.' + String(d.getMonth() + 1).padStart(2, '0') + '.' + d.getFullYear(); }; // testguete: ok die App rechnet hier mit dem echten Datum, der Tag ist relativ dazu
const KOPF = 'AOK Testland Pflegekasse\nVersichertennummer: A123456789\nDatum: ' + tag(10) + '\nBescheid über Leistungen der Pflegeversicherung\nRechtsbehelfsbelehrung: Gegen diesen Bescheid kann innerhalb eines Monats Widerspruch erhoben werden.\n';
const GUTACHTEN = KOPF + P.KRITERIEN.filter((k) => k.s !== 'sonde' && !k.ink).map((k, i) => k.id + ' ' + k.name + ' ' + P.SKALA[k.s].stufen[i % 3 === 0 ? 1 : 0]).join('\n');
let n = 0, fehler = 0; const ck = (name, ok, info) => { n++; if (!ok) { fehler++; console.log('FAIL [pf-stufen] ' + name + (info === undefined ? '' : ' -> ' + JSON.stringify(info).slice(0, 500))); } };
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME_PFAD || undefined });
  const neu = async (w, h) => {
    const c = await b.newContext({ viewport: { width: w, height: h }, locale: 'de-DE', bypassCSP: true });
    await c.addInitScript(() => { window.__SOLO_TEST__ = true; window.__SOLO_AUFTAKT__ = false; try { localStorage.setItem('lotse.ack', '1'); } catch (e) { /* ohne Speicher */ } });
    const p = await c.newPage(); p.fehler = []; p.on('pageerror', (e) => p.fehler.push(e.message)); await p.goto(URL_ + '#briefe'); await p.waitForFunction(() => window.__solo && document.querySelector('#brief-pk'));
    await p.evaluate(() => document.getElementById('brief-pk').click()); return p;
  };
  const klick = (p, s) => p.evaluate((q) => document.querySelector(q).click(), s), sicht = (p, s) => p.locator(s).first().isVisible();
  const seite = (p) => p.evaluate(() => { const da = (e) => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden', sec = document.getElementById('p-pflege');
    const bereich = [...document.querySelectorAll('#pf-module details.pf-bereich')].filter(da), offen = bereich.length === 1 ? bereich[0].dataset.m : '';
    return { s: sec.dataset.pfs + offen, haupt: [...document.querySelectorAll('#v-briefe .btn.primary, #v-briefe .pc-haupt')].filter(da).map((e) => e.id || e.className), h: document.documentElement.scrollHeight / innerHeight, quer: document.documentElement.scrollWidth - innerWidth,
      schreiben: da(document.getElementById('pf-wid')), ids: [...sec.querySelectorAll('input, select, textarea, button, summary')].filter(da).map((e) => e.id || e.textContent.trim()) }; });
  const werte = (p) => p.evaluate(() => JSON.stringify([...document.querySelectorAll('#p-pflege [id^="pf-"]')].filter((e) => /^(INPUT|SELECT|TEXTAREA)$/.test(e.tagName) && e.id !== 'pf-wid-text').map((e) => [e.id, e.type === 'checkbox' || e.type === 'radio' ? e.checked : e.value])));
  const lesen = async (p, t) => { await p.evaluate((x) => { document.getElementById('elPaste').click(); document.getElementById('elText').value = x; document.getElementById('elLesen').click(); const j = document.getElementById('elJa'); if (j) j.click(); }, t); await p.waitForFunction(() => document.getElementById('p-pflege').dataset.pfs === 'person'); await p.waitForTimeout(150); }; // testguete: ok kurze Pause nach echter Eingabe im Browser
  for (const [w, h] of [[390, 844], [1280, 800]]) {
    const wo = w + ' px: ', alle = new Set(), p = await neu(w, h);
    const gut = async (soll, haupt) => { await p.waitForTimeout(80); const m = await seite(p); m.ids.forEach((x) => alle.add(x)); // testguete: ok kurze Pause nach echter Eingabe im Browser
      ck(wo + 'Seite „' + soll + '“: genau ein Hauptknopf (' + haupt + '), nichts ragt hinaus', m.s === soll && m.haupt.length === 1 && m.haupt[0].includes(haupt) && m.quer <= 1, [m.s, m.haupt, m.quer]); return m; };
    await klick(p, '#elSelbst'); let m = await gut('person', 'pf-werte-eingeben');
    ck(wo + 'leer: kein Schreiben zu sehen, höchstens zweieinhalb Bildschirme (vorher 5,5)', !m.schreiben && m.h <= 2.5, m.h);
    await p.click('#pf-werte-eingeben'); await gut('b1', 'pfWeiter'); await p.click('#briefZurueck'); await gut('person', 'pf-werte-eingeben');
    // Ohne Ergebnis: fristwahrendes Schreiben über den Link
    await p.click('#pfNeben'); await gut('art', 'pfWeiter'); await p.click('#pfWeiter'); await gut('abw', 'pfWeiter'); await p.click('#pfWeiter'); await gut('abs', 'pf-wid-mach'); await p.fill('#pf-name', 'Erika Muster'); await p.click('#pf-wid-mach');
    m = await gut('fertig', 'btn'); ck(wo + 'ohne Ergebnis: fristwahrendes Schreiben entsteht, mit Drucken', /Widerspruch/.test(await p.inputValue('#pf-wid-text')) && /Die Begründung reiche ich nach/.test(await p.inputValue('#pf-wid-text')) && await sicht(p, '#pf-wid > .schreiben-aus .btn.primary'));
    await p.goBack(); await gut('abs', 'pf-wid-mach'); await p.goBack(); await gut('abw', 'pfWeiter'); await p.goBack(); await gut('art', 'pfWeiter'); await p.goBack(); await gut('person', 'pf-werte-eingeben');
    ck(wo + 'Browser-Zurück Seite für Seite, Angaben bleiben', (await p.inputValue('#pf-name')) === 'Erika Muster' && !!(await p.inputValue('#pf-wid-text')) && p.url().endsWith('#briefe'), p.url());
    // Brief lesen, Bereich für Bereich vergleichen, bestätigen
    await lesen(p, GUTACHTEN); m = await gut('person', 'pp-datum-ok'); ck(wo + 'nach dem Lesen: nur der Brief und das Datum, kein altes Schreiben', !m.schreiben && !(await p.inputValue('#pf-wid-text')) && !(await sicht(p, '#pf-form')));
    await p.click('.pp-datum-ok'); await gut('person', 'pfWeiter'); await p.click('#elZuWerten'); await gut('wer', 'pfWeiter'); await p.click('#briefZurueck'); await gut('person', 'pfWeiter'); await p.click('#pfWeiter'); await gut('wer', 'pfWeiter'); ck(wo + 'die sechs Bereiche als Übersicht', (await p.locator('#pf-module details.pf-bereich:visible').count()) === 6); await p.click('#pf-bereich-4 > summary'); await gut('b4', 'pfWeiter'); await p.click('#briefZurueck'); await gut('wer', 'pfWeiter');
    const vor = await werte(p);
    await p.click('#pfWeiter'); for (let i = 1; i < 6; i++) { await gut('b' + i, 'pfWeiter'); await p.click('#pfWeiter'); } await gut('b6', 'pf-erk-ok'); ck(wo + 'Durchgehen ändert keinen Wert', (await werte(p)) === vor);
    await p.click('#pf-erk-ok'); await gut('erg', 'pfWeiter'); ck(wo + 'Lücken: kein Ergebnis, der Knopf führt in den Bereich mit der Lücke', !(await sicht(p, '#pf-erg .big')) && await sicht(p, '#pf-erg .pf-luecke'));
    await p.click('#pfWeiter'); await gut('b4', 'pfWeiter'); for (const id of ['4\\.11', '4\\.12', '4\\.13']) await p.selectOption('#pf-' + id, { index: 1 });
    await p.click('#pfWeiter'); await p.click('#pfWeiter'); await gut('b6', 'pfWeiter'); await p.click('#pfWeiter'); await gut('erg', 'pf-m5-ok'); await p.click('#pf-m5-ok');
    m = await gut('erg', 'pfWeiter'); ck(wo + 'Ergebnis da, Schreiben noch nicht, Frist steht darüber', await sicht(p, '#pf-erg .big') && !m.schreiben && await sicht(p, '#elErg .frist')); await p.evaluate(() => document.querySelectorAll('#pf-erg details').forEach((d) => { d.open = true; })); await gut('erg', 'pfWeiter');
    const hebel = p.locator('#pf-erg .opt button'); if (await hebel.count()) { await hebel.first().click(); await gut('abw', 'pfWeiter'); await p.click('#briefZurueck'); await gut('erg', 'pfWeiter'); }
    await p.click('#pfWeiter'); await gut('art', 'pfWeiter'); await p.click('#pfWeiter'); await gut('abw', 'pfWeiter'); await p.click('#pf-wid-plus'); await gut('abw', 'pfWeiter'); await p.click('#pfWeiter'); await p.check('#pf-wer-v'); await gut('abs', 'pf-wid-mach');
    ck(wo + 'Angaben aus dem Brief stehen da', (await p.inputValue('#pf-vnr')) === 'A123456789' && (await p.inputValue('#pf-name')) === 'Erika Muster');
    await p.click('#pf-wid-mach'); ck(wo + 'schon ein Schreiben gespeichert: Frage vor dem Ersetzen steht auf derselben Seite', await sicht(p, '#pf-ersetzen-ja')); await gut('abs', 'pf-wid-mach'); await p.click('#pf-ersetzen-ja'); await gut('fertig', 'btn'); await p.click('#pf-ber-mach'); await gut('fertig', 'btn'); await p.click('#pfNeben'); await gut('abs', 'pf-wid-mach');
    // Schrittliste: zurück zum Gutachten; Kachel verlassen und wiederkommen: das fertige Schreiben steht da
    await p.click('#pfS-gutachten'); await gut('wer', 'pfWeiter'); for (let i = 0; i < 12 && await sicht(p, '#p-pflege'); i++) { await p.click('#briefZurueck'); await p.waitForTimeout(150); } ck(wo + 'von der ersten Seite zurück zur Auswahl', await sicht(p, '#briefeKopf') || !(await sicht(p, '#p-pflege'))); // testguete: ok kurze Pause nach echter Eingabe im Browser
    await klick(p, '#brief-pk'); await gut('fertig', 'btn'); await p.evaluate(() => { document.getElementById('pf-datum').value = '2025-01-10'; document.getElementById('pf-datum').dispatchEvent(new Event('input', { bubbles: true })); }); await gut('abs', 'pf-ue-mach'); ck(wo + 'Datum geändert: altes Schreiben weg, Hinweis steht da [pf-alt]', !(await sicht(p, '#pf-wid-text')) && /passt nicht mehr/.test(await p.textContent('#pf-frist')) && !(await sicht(p, '#pf-merken')));
    // Private Versicherung: kein Widerspruch
    await p.click('#briefZurueck'); while ((await seite(p)).s !== 'art') { const s = (await seite(p)).s; if (s === 'person' || s === 'wer') { await p.click('#pfS-ergebnis'); await p.click('#pfWeiter'); } else await p.click('#briefZurueck'); }
    await p.check('#pf-vers-p'); await gut('art', 'pfWeiter'); ck(wo + 'privat: Hinweis gleich bei der Wahl', await sicht(p, '#pf-vorbei .pp-pv')); await p.click('#pfWeiter'); await p.click('#pfWeiter'); await gut('abs', 'pf-ber-mach'); ck(wo + 'privat: kein Knopf für das Schreiben', !(await sicht(p, '#pf-wid-mach')));
    // Alles erreichbar: jedes Feld und jeder Knopf stand auf einer Seite (ohne die in SoLo immer versteckten und die nur in Sonderfällen gezeigten)
    const fehlt = await p.evaluate((l) => [...document.querySelectorAll('#p-pflege input, #p-pflege select, #p-pflege textarea, #p-pflege button')].filter((e) => e.id && !l.includes(e.id) && !e.closest('[hidden]')).map((e) => e.id), [...alle]);
    ck(wo + 'jedes Feld und jeder Knopf ist auf einer Seite zu sehen', fehlt.filter((x) => !/^(pf-text|pf-lesen|pf-beispiel|elFile|elPdfFile)$/.test(x)).length === 0, fehlt);
    await p.evaluate(() => document.getElementById('pf-leeren').click()); await gut('person', 'pf-werte-eingeben'); ck(wo + '„Alles leeren“: wieder am Anfang, ohne Schreiben', !(await p.inputValue('#pf-wid-text')) && !(await p.inputValue('#pf-vnr')));
    ck(wo + 'keine Skriptfehler', !p.fehler.length, p.fehler); await p.context().close();
  }
  { const p = await neu(390, 844); await klick(p, '#elSelbst');
    for (const l of SPR) {
      await p.evaluate((x) => { const s = document.getElementById('lang'); if (s.value !== x) { s.value = x; s.dispatchEvent(new Event('change', { bubbles: true })); } }, l); await p.waitForFunction((x) => document.getElementById('app').getAttribute('lang') === x || document.documentElement.lang === x, l); await p.waitForTimeout(150); // testguete: ok kurze Pause nach echter Eingabe im Browser
      await p.evaluate(() => window.PruefpaketPflege.eigene(null)); const soll = require('../src/lang/zusatz/' + l + '.json'), m = await seite(p), t = await p.textContent('#pfNeben'), s = await p.textContent('#pfSchritte');
      ck(l + ': Link und Schritte in der Sprache, ein Hauptknopf, nichts ragt hinaus', t === soll['pf.st.wid'] && s.includes(soll['pf.st.schreiben']) && (l === 'de' || soll['pf.st.wid'] !== DE['pf.st.wid']) && m.haupt.length === 1 && m.quer <= 1, [t, s, m.haupt, m.quer]);
    }
    ck('Sprachen: keine Skriptfehler', !p.fehler.length, p.fehler); await p.context().close(); }
  await b.close(); console.log(fehler ? fehler + ' von ' + n + ' FEHLER [pf-stufen]' : 'OK [pf-stufen]: ' + n + ' Prüfungen'); process.exit(fehler ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
