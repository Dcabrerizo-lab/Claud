// SoLo Start im Browser, Auftrag 26.12.2026 (Liste Ü6 und Kleinigkeiten):
//  [einlese-zeile] Bescheid prüfen (Jobcenter, Sozialamt, Wohngeld, Kinderzuschlag): Ist das Formular offen, stehen die Einlese-Knöpfe in einer Zeile zum Aufklappen;
//                  nichts gelesen: Knöpfe bleiben offen; Beschriftungen bei den Personen so groß wie die übrigen; nichts ragt hinaus (320/390/1280 px, 100/200 %, Arabisch).
//  [antrag-stelle] Mitten im Antrag in die Einstellungen und „Zurück“: dieselbe Seite, derselbe Weg zurück; nie in einem anderen Vorgang.
//  [konto-weg]     Kontoauszug: Beträge gefunden, nicht übernommen, Blatt soll zu → einmal nachfragen; nichts gefunden → keine Frage.
/* global document, window, getComputedStyle, innerWidth, localStorage */
'use strict';
const path = require('path'), { chromium } = require('playwright');
const URL_ = 'file://' + path.join(__dirname, '..', 'dist', 'solo-start.html');
let n = 0, fehler = 0, marke = 'einlese-zeile'; const ck = (name, ok, info) => { n++; if (!ok) { fehler++; console.log('FAIL [' + marke + '] ' + name + (info === undefined ? '' : ' -> ' + JSON.stringify(info))); } };
const BRIEF = {
  jc: 'Jobcenter Musterstadt\nBG-Nummer: 73514//0012345\nDatum: 20.12.2026\nBewilligungsbescheid über Leistungen zur Sicherung des Lebensunterhalts nach dem SGB II\nRegelbedarf 1.250,00\nZahlbetrag 1.292,00\n',
  sa: 'Stadt Musterstadt, Sozialamt\nDatum: 20.12.2026\nBescheid über Grundsicherung im Alter und bei Erwerbsminderung nach dem SGB XII\nRegelbedarf 563,00\nZahlbetrag 503,00\n',
  wg: 'Stadt Musterstadt, Wohngeldstelle\nDatum: 20.12.2026\nWohngeldbescheid\nIhnen wird Wohngeld in Höhe von 210,00 EUR monatlich bewilligt\n',
  fk: 'Familienkasse Musterstadt\nDatum: 20.12.2026\nBescheid über Kinderzuschlag\nKinderzuschlag in Höhe von 297,00 EUR monatlich\n' };
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME_PFAD || undefined });
  const neu = async (w, h) => {
    const c = await b.newContext({ viewport: { width: w, height: h }, locale: 'de-DE', bypassCSP: true });
    await c.addInitScript(() => { window.__SOLO_TEST__ = true; try { localStorage.setItem('lotse.ack', '1'); localStorage.setItem('lotse.checkWeg', 'alles'); } catch (e) { /* ohne Speicher */ } });
    const p = await c.newPage(); p.fehler = []; p.on('pageerror', (e) => p.fehler.push(e.message)); await p.goto(URL_); await p.waitForFunction(() => window.__solo && !document.getElementById('mnKopf').hidden); return p;
  };
  const sicht = (p, s) => p.locator(s).first().isVisible(), ruhe = (p) => p.waitForTimeout(250); // testguete: ok kurze Pause nach echter Eingabe im Browser
  const klick = (p, id) => p.evaluate((x) => document.getElementById(x).click(), id), ans = (p) => p.evaluate(() => document.getElementById('app').getAttribute('data-ansicht'));
  const menue = async (p, s) => { if (!(await sicht(p, '#appnav'))) await p.click('#mnKnopf'); await p.click(s); await ruhe(p); };

  // ---------- Einlese-Knöpfe in einer Zeile ----------
  const kachel = async (p, art) => { await klick(p, 'goBriefe'); await ruhe(p); await klick(p, 'brief-' + art); await ruhe(p); };
  const lies = async (p, text) => { await p.evaluate((x) => { const d = document; if (d.getElementById('elPasteBox').hidden) d.getElementById('elPaste').click(); d.getElementById('elText').value = x; d.getElementById('elLesen').click(); const j = d.getElementById('elJa') || d.getElementById('elWeiter'); if (j) j.click(); }, text); await ruhe(p); };
  for (const art of Object.keys(BRIEF)) {
    const p = await neu(390, 844); await kachel(p, art);
    ck(art + ': vor dem Einlesen stehen die Knöpfe da, keine Zeile', await sicht(p, '#elScan') && await sicht(p, '#elPdf') && await sicht(p, '#elPaste') && !(await sicht(p, '#elAnders')));
    await lies(p, BRIEF[art]);
    ck(art + ': nach dem Einlesen nur die eine Zeile, Meldung bleibt', await sicht(p, '#elAnders') && !(await sicht(p, '#elScan')) && !(await sicht(p, '#elPdf')) && !(await sicht(p, '#elPaste')) && !(await sicht(p, '#elBeta')) && await sicht(p, '#elMsg'));
    ck(art + ': Zeile zu, mindestens 44 px hoch', await p.evaluate(() => { const e = document.getElementById('elAnders'); return e.getAttribute('aria-expanded') === 'false' && e.getBoundingClientRect().height >= 44; }));
    const werte = () => p.evaluate(() => [...document.querySelectorAll('.pp-teil:not([hidden]) form input, .pp-teil:not([hidden]) form select')].map((e) => (e.type === 'checkbox' ? e.checked : e.value)).join('|')), vor = await werte();
    await p.click('#elAnders'); ck(art + ': aufgeklappt sind alle Wege da', await sicht(p, '#elScan') && await sicht(p, '#elPdf') && await sicht(p, '#elPaste') && await p.evaluate(() => document.getElementById('elAnders').getAttribute('aria-expanded') === 'true'));
    await p.click('#elAnders'); ck(art + ': wieder zu, Werte unverändert', !(await sicht(p, '#elScan')) && (await werte()) === vor);
    await p.click('#elAnders'); await lies(p, BRIEF[art]); ck(art + ': noch einmal eingelesen: wieder eine Zeile', await sicht(p, '#elAnders') && !(await sicht(p, '#elScan')));
    ck(art + ': keine Skriptfehler', !p.fehler.length, p.fehler); await p.context().close();
  }
  {
    const p = await neu(390, 844); await kachel(p, 'jc'); await lies(p, 'Bewilligungsbescheid über Leistungen nach dem SGB II\n');
    const leer = await p.evaluate(() => [document.querySelectorAll('.pp-teil:not([hidden]) .pp-erkannt').length, document.getElementById('elMsg').textContent]); ck('nichts gelesen: Knöpfe bleiben offen', !leer[0] && await sicht(p, '#bs-form') && await sicht(p, '#elScan') && await sicht(p, '#elPdf'), leer); await p.context().close();
    const q = await neu(390, 844); await kachel(q, 'sa'); await q.click('#elSelbst'); await ruhe(q); ck('selbst eintragen: Formular offen, eine Zeile, Fokus im Formular', await sicht(q, '#ga-form') && await sicht(q, '#elAnders') && !(await sicht(q, '#elScan')) && await q.evaluate(() => !!document.activeElement.closest('#p-gsa')));
    await q.evaluate(() => window.SoloNav && window.SoloNav.zurueck ? window.SoloNav.zurueck() : document.querySelector('#briefKachelKopf button').click()); await ruhe(q); ck('Brief-Startseite: Knöpfe wie immer', await sicht(q, '#elScan') && !(await sicht(q, '#elAnders'))); await q.context().close();
  }
  for (const [w, h] of [[320, 640], [390, 844], [1280, 800]]) for (const [l, gross] of [['de', false], ['de', true], ['ar', false]]) {
    const p = await neu(w, h), wo = w + ' px ' + l + (gross ? ' 200 %' : ''); await p.evaluate(() => window.__solo.set({ adults: 1, kids: 2, gebJahr: 1985, miete: 735, heizkosten: 85, ek1Art: 'lohn', ek1Brutto: 900, ek1Netto: 720 }));
    await p.evaluate(([x, g]) => { const s = document.getElementById('lang'); if (s.value !== x) { s.value = x; s.dispatchEvent(new Event('change', { bubbles: true })); } if (g) document.documentElement.style.fontSize = '32px'; }, [l, gross]); await ruhe(p);
    for (const art of ['jc', 'wg', 'fk']) {
      await kachel(p, art); await lies(p, BRIEF[art]);
      const m = await p.evaluate(() => {
        const t = document.querySelector('.pp-teil:not([hidden]) table.personen'), r = t && t.getBoundingClientRect(), fs = (e, s) => parseFloat(getComputedStyle(e, s).fontSize), feld = fs(document.querySelector('.pp-teil:not([hidden]) form .grid2 label'));
        const td = [...t.querySelectorAll('td[data-l]')].filter((e) => e.getClientRects().length && getComputedStyle(e, '::before').content !== 'none').map((e) => fs(e, '::before')), th = [...t.querySelectorAll('th')].map((e) => fs(e));
        const feste = [...t.querySelectorAll('input, select, button')].filter((e) => e.getClientRects().length).map((e) => e.getBoundingClientRect()), decken = feste.some((x, i) => feste.some((y, j) => j > i && x.left < y.right - 1 && y.left < x.right - 1 && x.top < y.bottom - 1 && y.top < x.bottom - 1));
        return { feld, klein: td.concat(th).filter((x) => x < feld - 0.5), zahl: td.length, zeile: document.getElementById('elAnders').getBoundingClientRect().right, quer: document.documentElement.scrollWidth, breit: r.width, innen: t.parentElement.clientWidth, decken };
      });
      ck(wo + ' ' + art + ': Beschriftungen bei den Personen so groß wie die übrigen', !m.klein.length && (w > 560 || m.zahl > 0), m);
      ck(wo + ' ' + art + ': nichts ragt hinaus, nichts überdeckt sich', m.quer <= w + 1 && m.zeile <= w + 1 && !m.decken && (w > 560 || m.breit <= m.innen + 1), m);
      await klick(p, 'mnLogo'); await ruhe(p);
    }
    ck(wo + ': keine Skriptfehler', !p.fehler.length, p.fehler); await p.context().close();
  }

  // ---------- Antrag: dieselbe Seite nach den Einstellungen ----------
  marke = 'antrag-stelle';
  const stelle = (p) => p.evaluate(() => { const h = document.querySelector('#aw .aw h2'); return [window.AntragswegApp.offen() ? window.AntragswegApp.offenId() : '', h ? h.textContent : '', (document.querySelector('#aw .aw') || {}).textContent || ''].join(' | '); });
  const anders = (a, b1) => { let i = 0; while (i < a.length && a[i] === b1[i]) i++; return [i, a.slice(Math.max(0, i - 40), i + 80), b1.slice(Math.max(0, i - 40), i + 80)]; };
  const antrag = async (p, id) => { await klick(p, 'dwAntrag'); await p.waitForSelector('#aw:not([hidden])'); await p.evaluate((x) => { const m = document.querySelector('#aw .aw-mehr'); if (m) m.open = true; document.querySelector('[data-aw-wahl="' + x + '"]').click(); }, id); await p.waitForFunction((x) => window.AntragswegApp.offenId() === x, id); await ruhe(p); };
  // Ein Schritt weiter: „Später“ überspringt, sonst der Hauptknopf
  const weiter = async (p) => { await p.evaluate(() => { const k = [...document.querySelectorAll('#aw .aw button')].filter((e) => e.getClientRects().length && !e.disabled), s = k.find((e) => /^(Später|Weiß ich gerade nicht)$/.test(e.textContent.trim())) || k.find((e) => e.classList.contains('aw-weiter')); s.click(); }); await ruhe(p); };
  for (const [w, h] of [[390, 844], [1280, 800]]) for (const id of ['wohngeld', 'kindergeld', 'ggeld']) {
    const p = await neu(w, h), wo = id + ' ' + w + ' px: '; await antrag(p, id); const spur = [await stelle(p)];
    for (let i = 0; i < 8 && new Set(spur).size < 4; i++) { await weiter(p); const s = await stelle(p); if (s !== spur[spur.length - 1]) spur.push(s); }
    const hier = spur[spur.length - 1]; ck(wo + 'einige Seiten weiter', new Set(spur).size >= 2 && hier !== spur[0], spur.map((x) => x.slice(0, 60)));
    await menue(p, '#navEinst'); ck(wo + 'Einstellungen offen', (await ans(p)) === 'einst'); await p.click('#dwEinstZurueck'); await p.waitForFunction(() => window.AntragswegApp.offen(), null, { timeout: 5000 }).catch(() => {}); await ruhe(p);
    ck(wo + '„Zurück“: dieselbe Seite', (await stelle(p)) === hier, anders(hier, await stelle(p)));
    await menue(p, '#navEinst'); await p.goBack().catch(() => {}); await p.waitForFunction(() => window.AntragswegApp.offen(), null, { timeout: 5000 }).catch(() => {}); await ruhe(p); ck(wo + 'Browser-Zurück: dieselbe Seite', (await stelle(p)) === hier, anders(hier, await stelle(p)));
    if (id !== 'ggeld') { await p.click('#awClose button, button#awClose'); await ruhe(p); ck(wo + 'danach eine Seite zurück im Antrag', (await stelle(p)).startsWith(id + ' |') && (await stelle(p)) !== hier, (await stelle(p)).slice(0, 80)); }
    for (let i = 0; i < 12 && (await stelle(p)).startsWith(id + ' |'); i++) { await p.click('#awClose button, button#awClose'); await ruhe(p); } ck(wo + 'von der ersten Seite zurück zur Auswahl der Anträge', (await stelle(p)).startsWith('wahl |'), (await stelle(p)).slice(0, 80));
    ck(wo + 'keine Skriptfehler', !p.fehler.length, p.fehler); await p.context().close();
  }
  { // Gemerkte Stelle: nur einmal, nach dem Verwerfen (Vorgangswechsel, Löschen, Sperre) nie
    const p = await neu(390, 844); await antrag(p, 'wohngeld'); await weiter(p); await p.evaluate(() => { const A = window.AntragswegApp; A.merken(); A.zuruecksetzen(); A.wieder(); }); ck('nach dem Verwerfen öffnet sich nichts', (await stelle(p)).startsWith(' |'), await stelle(p));
    await p.evaluate(() => { const A = window.AntragswegApp; A.oeffnen('wohngeld'); A.merken(); A.zuruecksetzen(true); A.wieder(); }); ck('nur die Ansicht gewechselt: öffnet sich wieder', (await stelle(p)).startsWith('wohngeld |')); await p.evaluate(() => { const A = window.AntragswegApp; A.zuruecksetzen(true); A.wieder(); }); ck('ein zweites Mal nicht', (await stelle(p)).startsWith(' |')); await p.context().close();
  }

  // ---------- Kontoauszug: nachfragen, bevor gefundene Beträge verloren gehen ----------
  marke = 'konto-weg';
  const AUSZUG = '05.12.2026 Gutschrift Deutsche Rentenversicherung Rente 12/2026 900,00';
  for (const [w, h] of [[390, 844], [1280, 800]]) {
    const p = await neu(w, h), wo = w + ' px: '; let fragen = 0, ja = false; p.on('dialog', async (d) => { fragen++; p.frage = d.message(); if (ja) await d.accept(); else await d.dismiss(); });
    await klick(p, 'goLeistungen'); await ruhe(p); const auf = async (text) => { await p.evaluate(() => document.querySelector('[data-ka-einstieg]').click()); await p.waitForSelector('#ka:not([hidden])'); if (text) { await p.evaluate((x) => { document.getElementById('kaTextBtn').click(); const t = document.querySelector('#ka textarea'); t.value = x; [...document.querySelectorAll('#ka .btn.primary')].pop().click(); }, text); await ruhe(p); } };
    const offen = () => p.evaluate(() => window.Kontoauszug.offen()), da = () => p.evaluate(() => !!document.querySelector('#ka .ka-liste li')), zu = '#kaClose button, button#kaClose';
    await auf(''); await p.click(zu); ck(wo + 'nichts eingelesen: keine Frage, Blatt zu', !fragen && !(await offen()));
    await auf('Hallo, das ist kein Kontoauszug.'); await p.click(zu); ck(wo + 'nichts erkannt: keine Frage, Blatt zu', !fragen && !(await offen()));
    await auf(AUSZUG); ck(wo + 'Beträge gefunden', await da());
    for (const [name, tun] of [['Zurück', () => p.click(zu)], ['Abbrechen', () => p.click('#kaAbbrechen')], ['Browser-Zurück', () => p.goBack().catch(() => {})], ['Menü', () => menue(p, '#appnav [data-ansicht="ordner"]')], ['Browser-Zurück noch einmal', () => p.goBack().catch(() => {})]]) {
      const vor = fragen; await tun(); await ruhe(p); ck(wo + name + ', „Nein“: einmal gefragt, Beträge noch da', fragen === vor + 1 && (await offen()) && (await da()) && (await ans(p)) === 'leistungen', [fragen - vor, await offen(), await ans(p)]);
    }
    ck(wo + 'verständliche Frage', /noch nicht übernommen/.test(p.frage), p.frage); ja = true; let vor = fragen; await p.click(zu); await ruhe(p); ck(wo + '„Ja“: Blatt zu, einmal gefragt', fragen === vor + 1 && !(await offen()));
    await auf(AUSZUG); vor = fragen; await menue(p, '#appnav [data-ansicht="ordner"]'); ck(wo + 'Menü, „Ja“: einmal gefragt, Seite gewechselt', fragen === vor + 1 && !(await offen()) && (await ans(p)) === 'ordner', [fragen - vor, await ans(p)]);
    await klick(p, 'mnLogo'); await ruhe(p); await klick(p, 'goLeistungen'); await ruhe(p); await auf(AUSZUG); vor = fragen; await p.evaluate(() => { const c = [...document.querySelectorAll('#ka input[data-ka-an]')].find((e) => !e.disabled); c.click(); document.getElementById('kaOk').click(); }); await ruhe(p); ck(wo + 'übernommen: keine Frage', fragen === vor && !(await offen()), [fragen - vor, await offen()]);
    ck(wo + 'keine Skriptfehler', !p.fehler.length, p.fehler); await p.context().close();
  }
  await b.close(); console.log(fehler ? fehler + ' von ' + n + ' FEHLER [einlese-zeile] [antrag-stelle] [konto-weg]' : 'OK [einlese-zeile] [antrag-stelle] [konto-weg]: ' + n + ' Prüfungen'); process.exit(fehler ? 1 : 0);
})().catch((e) => { console.log('FAIL', e); process.exit(1); });
