// [spaeter] „Später weitermachen“ steht auf jeder Seite mit Fragen oben rechts gegenüber „← Zurück“ (keine eigene Leiste unten) und führt nach dem Schließen genau dorthin zurück (David 27.12.2026).
// Echter Browser, Handy und PC: Leistungs-Check (Schritt für Schritt), alle sechs gespeicherten Brief-Prüfungen, Pflegegrad; Gegenproben (keine Fragen, nichts eingegeben, anderer Vorgang).
/* global document, window, localStorage, location */
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
const { chromium } = require('playwright');
let n = 0, fehler = 0;
const ck = (name, ok, x) => { n++; if (!ok) { fehler++; console.log('FAIL [spaeter] ' + name, x === undefined ? '' : JSON.stringify(x)); } };
(async () => {
  let html = ''; const srv = http.createServer((q, r) => { r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); r.end(q.url === '/' ? html : ''); }); await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const url = 'http://127.0.0.1:' + srv.address().port + '/', b = await chromium.launch({ executablePath: process.env.CHROME_PFAD || undefined });
  const SATZ = 'Später weitermachen';
  for (const [f, w, h] of [['solo-start', 390, 844], ['solo-start', 1280, 850]]) {
    const wo = f + ' ' + w + ' px: '; html = fs.readFileSync(path.join(__dirname, '..', 'dist', f + '.html'), 'utf8');
    const err = []; let c, p;
    const neu = async () => {
      if (c) await c.close(); c = await b.newContext({ viewport: { width: w, height: h }, locale: 'de-DE' });
      await c.addInitScript(() => { window.__SOLO_TEST__ = true; window.__SOLO_FRISCH__ = true; if (!localStorage.getItem('lotse.ack')) { localStorage.setItem('lotse.ack', '1'); localStorage.setItem('lotse.checkWeg', 'schritt'); } });
    };
    const auf = async () => { p = await c.newPage(); p.on('pageerror', (e) => err.push(e.message)); await p.goto(url); await p.waitForFunction(() => window.__solo && window.__solo.vgListe && document.getElementById('miete')); };
    const wieder = async () => { await p.evaluate(() => window.__solo.fertig()); await p.close(); await auf(); };
    const an = (a) => p.waitForFunction((x) => document.getElementById('app').getAttribute('data-ansicht') === x, a);
    const geh = async (a) => { await p.evaluate((x) => { location.hash = '#' + x; }, a); await an(a); };
    const satz = () => p.isVisible('#spaeterBtn');
    // Lage: in einer Zeile mit dem sichtbaren „← Zurück“, ganz im Bild, ohne Scrollen, nicht über anderem Text
    const oben = async (was, sel = '#spaeterBtn') => { const l = await p.evaluate((q) => { const b = document.querySelector(q), k = b.closest('.pa-zeile'), z = k && k.querySelector('.pa-zur'), r = (e) => e.getBoundingClientRect(); if (!z) return null; const x = r(b), y = r(z); return { hoehe: Math.abs((x.top + x.bottom) / 2 - (y.top + y.bottom) / 2), frei: x.left - y.right, unten: x.bottom + window.scrollY, rechts: window.innerWidth - x.right }; }, sel); ck(wo + was + ': oben neben „Zurück“', !!l && l.hoehe < 4 && l.frei > 8 && l.unten < 260 && l.rechts >= 8, l); };
    const los = async () => { const k = (await p.isVisible('#startWeiter')) ? '#startWeiter' : '#pc-startWeiter'; await p.click(k); };

    // Seiten ohne Fragen: kein Satz
    await neu(); await auf();
    for (const a of ['start', 'ordner', 'einst', 'briefe']) { await geh(a); ck(wo + a + ': ohne Fragen kein Satz', !(await satz())); }
    // Check: erste Frage, noch nichts beantwortet → zur Startseite, keine falsche Meldung „Gespeichert“
    await geh('leistungen'); await p.waitForSelector('#sfFrage'); await p.waitForTimeout(300); // testguete: ok PC-Spalten zeichnen sich verzögert
    ck(wo + 'Check: Satz steht da', (await p.innerText('#spaeterBtn')) === SATZ); await oben('Check');
    await p.click('#spaeterBtn'); await an('start'); ck(wo + 'nichts beantwortet: keine Meldung, kein Knopf', !(await p.innerText('#spaeterOk')) && !(await p.isVisible('#startWeiter')));
    // Zwei Antworten, aufhören: gleiche Sitzung und nach dem Schließen zurück zur selben Frage
    await geh('leistungen');
    for (let i = 0; i < 2; i++) { const vor = await p.innerText('#sfFrage'); await p.locator(i ? '#sfPlus' : '#schritte .es-wahl .es-btn').first().click(); if (i) await p.click('#sfWeiter'); await p.waitForFunction((x) => { const e = document.getElementById('sfFrage'); return e && e.innerText !== x; }, vor); }
    const frage = await p.innerText('#sfFrage'); await p.click('#spaeterBtn'); await an('start');
    await p.waitForFunction(() => document.getElementById('spaeterOk').textContent === 'Gespeichert.'); ck(wo + 'Meldung „Gespeichert.“', true);
    await los(); await an('leistungen'); ck(wo + 'gleiche Sitzung: dieselbe Frage', (await p.innerText('#sfFrage')) === frage);
    await wieder(); ck(wo + 'neu geöffnet: Startseite', (await p.getAttribute('#app', 'data-ansicht')) === 'start');
    await los(); await an('leistungen'); await p.waitForSelector('#sfFrage'); ck(wo + 'nach dem Schließen: dieselbe Frage', (await p.innerText('#sfFrage')) === frage, [frage, await p.innerText('#sfFrage')]);
    // Ohne den Satz einfach geschlossen: ebenso
    await wieder(); await los(); await an('leistungen'); ck(wo + 'einfach geschlossen: dieselbe Frage', (await p.innerText('#sfFrage')) === frage);

    // Prüfer-Funde 27.12.2026: alter Vorgang daneben, nur Antworten wie die Voreinstellung („Allein“): Weitermachen öffnet nie den alten und löscht nichts
    await neu(); await auf(); await p.evaluate(() => { window.__solo.set({ adults: 1, miete: 620, plz: '91054', bezug: {} }); window.__solo.speichern(); return window.__solo.fertig(); }); await wieder();
    await geh('leistungen'); await p.waitForSelector('#sfFrage'); const f0 = await p.innerText('#sfFrage'); await p.locator('#schritte .es-wahl .es-btn').first().click(); await p.waitForFunction((x) => document.getElementById('sfFrage').innerText !== x, f0); const f1 = await p.innerText('#sfFrage');
    const stand = () => p.evaluate(() => [document.getElementById('miete').value, window.__solo.vgListe().length]);
    await p.click('#spaeterBtn'); await an('start'); await p.waitForFunction(() => document.getElementById('spaeterOk').textContent); await los(); await an('leistungen'); ck(wo + 'alter Vorgang daneben: eigene Frage, beide Vorgänge da', (await p.innerText('#sfFrage')) === f1 && String(await stand()) === ',2', await stand());
    await wieder(); await los(); await an('leistungen'); await p.waitForSelector('#sfFrage'); ck(wo + 'alter Vorgang daneben, nach dem Schließen: der zuletzt benutzte, nichts gelöscht', (await p.innerText('#sfFrage')) === f1 && (await p.evaluate(() => window.__solo.vgListe().some((v) => /620/.test(JSON.stringify(window.__solo.vgDaten(v.id)))))), await stand());
    // Neu laden und ohne neue Eingabe aufhören: Antworten wie die Voreinstellung bleiben, nie der alte Vorgang
    await p.reload(); await p.waitForFunction(() => window.__solo && window.__solo.vgListe && document.getElementById('miete')); await geh('leistungen'); await p.waitForSelector('#sfFrage'); await p.click('#spaeterBtn'); await an('start'); await p.waitForFunction(() => document.getElementById('spaeterOk').textContent === 'Gespeichert.'); await los(); await an('leistungen'); await p.waitForSelector('#sfFrage');
    ck(wo + 'neu geladen, aufgehört, weiter: gleiche Frage, alter Vorgang nicht geöffnet', (await p.innerText('#sfFrage')) === f1 && String(await stand()) === ',2', [await p.innerText('#sfFrage'), await stand()]);
    // Neu laden: Weg zurück bleibt
    await p.reload(); await p.waitForFunction(() => window.__solo && window.__solo.vgListe && document.getElementById('miete')); await geh('start'); ck(wo + 'nach dem Neuladen: Knopf „Weitermachen“ da', (await p.isVisible('#startWeiter')) || (await p.isVisible('#pc-startWeiter')));
    // Neuer Vorgang nimmt eine angetippte Antwort nicht mit
    await neu(); await auf(); await geh('leistungen'); await p.waitForSelector('#sfFrage'); await p.locator('#schritte .es-wahl .es-btn').first().click(); await p.waitForFunction((x) => document.getElementById('sfFrage').innerText !== x, f0); await p.evaluate(() => window.__solo.vgAnlegen('Mama')); await p.waitForTimeout(100); /* testguete: ok Wechsel abwarten */ ck(wo + 'neuer Vorgang „Mama“ beginnt bei der ersten Frage', (await p.innerText('#sfFrage')) === f0, await p.innerText('#sfFrage'));
    // [spaeter-antrag] Angefangener Antrag: Weitermachen führt in denselben Antrag mit den Eingaben, in derselben Sitzung und nach dem Schließen, nie zu „Noch keine Anträge“ (Fund 27.12.2026)
    { await neu(); await auf(); await p.click('#dwAntrag, #pc-dwAntrag'.split(', ')[w < 1024 ? 0 : 1]); await p.click('[data-aw-wahl="wohngeld"]'); const f = p.locator('#aw .aw input:visible'); await f.nth(2).waitFor(); for (const [i, x] of [[0, 'Mira'], [1, 'Beispiel'], [2, '04.05.1990']]) await f.nth(i).fill(x); await p.click('#aw .aw-weiter');
      await p.waitForFunction(() => { const h = document.querySelector('#aw .aw h2'); return h && /Fragen zu dir/.test(h.textContent.replace(/\u00ad/g, '')); }); await p.locator('#aw .aw input:visible').first().fill('Musterstadt');
      const da = async (was) => { const ok = await p.waitForFunction(() => { const i = document.querySelector('#aw .aw input'); return i && i.offsetParent && i.value === 'Musterstadt'; }, null, { timeout: 8000 }).then(() => true, () => false); ck(wo + '[spaeter-antrag] ' + was + ': derselbe Antrag mit der Eingabe', ok && (await p.evaluate(() => window.AntragswegApp.offenId())) === 'wohngeld', await p.evaluate(() => [document.getElementById('app').getAttribute('data-ansicht'), document.getElementById('app').className])); };
      const raus = async () => { await p.click('#aw .spaeter-k'); const k = p.locator('#aw .ac-spaeter'); await k.waitFor({ timeout: 1500 }).then(() => k.click(), () => {}); await p.waitForFunction(() => !document.getElementById('app').classList.contains('pm')); };
      await raus(); ck(wo + '[spaeter-antrag] Startseite zeigt gleich den Weg zurück', await p.waitForSelector(w < 1024 ? '#startWeiter' : '#pc-startWeiter', { timeout: 4000 }).then(() => true, () => false)); if (await p.isVisible('#startWeiter') || await p.isVisible('#pc-startWeiter')) { await los(); await da('gleiche Sitzung'); await raus(); }
      await wieder(); await los(); await da('nach dem Schließen'); await wieder(); await los(); await da('einfach geschlossen'); }
    // [spaeter-gelesen] Brief eingelesen, nichts getippt: SoLo hat die Werte gespeichert, Weitermachen führt zu ihnen statt in einen leeren Ordner (Fund 27.12.2026)
    { await neu(); await auf(); await geh('briefe'); await p.click('#elPaste'); await p.fill('#elText', 'Jobcenter Musterstadt\nDatum: 21.12.2026\nBescheid über Grundsicherungsgeld nach dem SGB II\nRegelbedarf 563,00\nKosten der Unterkunft und Heizung 540,00\nZahlbetrag 1.103,00\nGegen diesen Bescheid kann innerhalb eines Monats Widerspruch erhoben werden.'); await p.click('#elLesen'); await p.click('#elJa'); await p.waitForFunction(() => document.getElementById('bs-b-regel').value === '563');
      const da = async (was) => ck(wo + '[spaeter-gelesen] ' + was, await p.waitForFunction(() => { const i = document.getElementById('bs-b-regel'); return i.offsetParent && i.value === '563'; }, null, { timeout: 6000 }).then(() => true, () => false)); await p.click('#spaeterBtn'); await an('start'); await p.waitForFunction(() => document.getElementById('spaeterOk').textContent);
      if (await p.isVisible('#startWeiter') || await p.isVisible('#pc-startWeiter')) { await los(); await da('gleiche Sitzung: Werte aus dem Brief da'); } else ck(wo + '[spaeter-gelesen] gleiche Sitzung: Weg zurück da', false); await wieder(); await los(); await da('nach dem Schließen: Werte aus dem Brief da'); }
    // [spaeter-tippen] Der Ort kommt aus dem Antrag selbst: auch wer nur antippt, landet wieder im zuletzt beantworteten Antrag (Prüfer-Fund 27.12.2026: Der Klick kam nach dem Neuzeichnen an)
    { const weg = (id) => p.evaluate((x) => { document.getElementById('dwAntrag').click(); document.querySelector('[data-aw-wahl="' + x + '"]').click(); }, id).then(() => p.waitForSelector('#aw .aw button', { state: 'attached' })), dort = () => p.evaluate(() => [window.AntragswegApp.offenId ? window.AntragswegApp.offenId() : '', document.getElementById('app').getAttribute('data-ansicht')]);
      const raus = async () => { await p.click('#aw .spaeter-k'); const k = p.locator('#aw .ac-spaeter'); await k.waitFor({ timeout: 800 }).then(() => k.click(), () => {}); await p.waitForFunction(() => !document.getElementById('app').classList.contains('pm')); await p.evaluate(() => window.__solo.fertig()); };
      const soll = async (id, was) => { await p.waitForFunction((x) => window.AntragswegApp.offenId && window.AntragswegApp.offenId() === x, id, { timeout: 5000 }).catch(() => {}); const d = await dort(); ck(wo + '[spaeter-tippen] ' + was, d[0] === id, d); }, weiter = async () => { await p.waitForSelector('#startWeiter, #pc-startWeiter', { state: 'attached' }); await p.waitForFunction(() => ['startWeiter', 'pc-startWeiter'].some((x) => { const e = document.getElementById(x); return e && e.getClientRects().length; }), null, { timeout: 5000 }).catch(() => {}); if (await p.isVisible('#startWeiter') || await p.isVisible('#pc-startWeiter')) await los(); };
      // Antwort antippen; „Vom Papier übernehmen“ ist keine. Hat die Seite nur Textfelder, eines ausfüllen
      const tipp = () => p.evaluate(() => { const b = document.querySelector('#aw .aw .aw-chip:not(.aw-foto)'), i = document.querySelector('#aw .aw input'); if (b) { b.click(); return 'tipp'; } if (!i) return ''; i.value = /decimal|numeric/.test(i.inputMode) ? '12' : 'Muster'; i.dispatchEvent(new Event('input', { bubbles: true })); return 'text'; });
      // (a) nur „Weiter, ich wohne allein“, schließen, neu öffnen
      await neu(); await auf(); await weg('wohngeld'); await p.waitForSelector('#aw .aw-weiter'); await p.click('#aw .aw-weiter'); await raus(); await wieder(); await weiter(); await soll('wohngeld', '(a) nur angetippt, neu geöffnet: im Antrag');
      // (b) älterer Vorgang daneben, ohne Schließen
      await neu(); await auf(); await p.evaluate(() => { window.__solo.set({ adults: 1, miete: 620, plz: '91054', bezug: {} }); window.__solo.speichern(); return window.__solo.fertig(); }); await wieder(); await weg('wohngeld'); await p.waitForSelector('#aw .aw-weiter'); await p.click('#aw .aw-weiter'); await raus(); await weiter(); await soll('wohngeld', '(b) alter Vorgang daneben, gleiche Sitzung: im neuen Antrag');
      // nur angesehen: Ort bleibt, der ältere Vorgang bleibt erreichbar
      await raus(); await weg('kindergeld'); await raus(); await weiter(); await soll('wohngeld', 'anderer Antrag nur angesehen: der beantwortete zählt'); await raus();
      // (c) zweiter Antrag nur angetippt
      await weg('ggeld'); await p.waitForFunction(() => document.querySelector('#aw .aw .aw-chip')); await tipp(); await raus(); await weiter(); await soll('ggeld', '(c) zweiter Antrag nur angetippt: der zweite'); await raus(); await wieder(); await weiter(); await soll('ggeld', '(c) nach dem Schließen: der zweite'); await raus();
      // ganze Art: jeder Antrag, erste Antwort nur angetippt
      const alle = await p.evaluate(() => window.AntragswegApp.alle()), falsch = []; let getippt = 0; for (const id of alle) { await weg(id); await p.waitForTimeout(60); /* testguete: ok Seite zeichnet nach */ const t = await tipp(); if (!t) { falsch.push([id, 'keine Frage']); await raus(); continue; } if (t === 'tipp') getippt++; await raus(); const o = await p.evaluate(() => { let v = null; window.SoloMehr.speicher.get('lotse.ort', (x) => { v = x; }); return v; }); if (o !== 'antrag/' + id) falsch.push([id, o]); }
      ck(wo + '[spaeter-tippen] jeder Antrag meldet sich nach dem ersten Antippen', getippt >= 4 && !falsch.length, [getippt, falsch]);
      // Sprachwechsel mitten im Antrag
      await weg('wohngeld'); await p.waitForSelector('#aw .aw-weiter'); await tipp(); await p.evaluate(() => window.__solo.lang('tr')); await p.waitForFunction(() => document.documentElement.lang === 'tr'); await raus(); await weiter(); await soll('wohngeld', 'Sprachwechsel mitten im Antrag: gleiche Sitzung'); await raus(); await wieder(); await weiter(); await soll('wohngeld', 'Sprachwechsel mitten im Antrag: neu geöffnet'); await p.evaluate(() => window.__solo.lang('de')); await raus();
      // PIN: gesperrt schließen, entsperren, weitermachen
      await p.evaluate(() => window.__solo.pinSetzen('739154')); const pin = async () => { await p.waitForSelector('#vgSperre input'); await p.fill('#vgSperre input', '739154'); await p.press('#vgSperre input', 'Enter'); await p.waitForFunction(() => document.getElementById('vgSperre').hidden, null, { timeout: 60000 }); };
      await wieder(); await pin(); await weiter(); await soll('wohngeld', 'PIN, neu geöffnet und entsperrt: im Antrag');
      // PIN: mitten im Antrag neu geladen
      await p.reload(); await p.waitForFunction(() => window.__solo && window.__solo.vgListe); await pin(); await geh('start'); await weiter(); await soll('wohngeld', 'PIN, mitten im Antrag neu geladen: im Antrag');
      // Automatisch gelöscht (30 Tage, Uhr 31 Tage weiter): kein „Weitermachen“ ins Leere
      await neu(); await c.addInitScript(() => { const v = +(localStorage.getItem('test-uhr') || 0); if (v) { const D = Date.now.bind(Date), E = Date; window.Date = class extends E { constructor(...a) { if (a.length) super(...a); else super(D() + v); } static now() { return D() + v; } }; } }); await auf(); await weg('wohngeld'); await p.waitForSelector('#aw .aw-weiter'); await p.click('#aw .aw-weiter'); await raus();
await geh('einst'); await p.click('#einstListe [data-seite="sicher"]'); await p.selectOption('#vgTage', '30'); await p.evaluate(() => window.__solo.fertig()); await p.evaluate(() => { localStorage.setItem('test-uhr', String(31 * 86400000)); }); await wieder(); const nach = await p.evaluate(() => window.__solo.vgListe().map((v) => Object.keys(window.__solo.vgDaten(v.id) || {}))); ck(wo + '[spaeter-tippen] automatisch gelöscht: Vorgang weg, kein „Weitermachen“', !(await p.isVisible('#startWeiter')) && !(await p.isVisible('#pc-startWeiter')) && !nach.some((x) => x.includes('lotse.akte')), nach);
      await neu(); await auf(); await weg('wohngeld'); await p.waitForSelector('#aw .aw-weiter'); await p.click('#aw .aw-weiter'); await raus();
      // Alter Vorgang mit Antrag, einzeln gesperrt (geht nur noch bei alten Beständen): „Weitermachen“ öffnet ihn nie ohne PIN; mit PIN führt der Ort wieder in den Antrag
      await neu(); await c.addInitScript(() => { window.__SOLO_EINZELPIN__ = true; }); await auf(); await p.evaluate(() => { window.__solo.vgAnlegen('Alt'); return window.__solo.fertig(); }); await weg('wohngeld'); await p.waitForSelector('#aw .aw-weiter'); await p.click('#aw .aw-weiter'); await raus();
      await p.evaluate(() => { window.__solo.vgAnlegen('Neu'); return window.__solo.fertig(); }); await geh('ordner'); await p.click('#vgBearb'); await p.locator('#setHaushalte li', { hasText: 'Alt' }).locator('button', { hasText: 'Mit PIN sperren' }).click(); await p.fill('#vgGPin', '482913'); await p.fill('#vgGPin2', '482913'); await p.press('#vgGPin2', 'Enter'); await p.waitForSelector('#vgGForm', { state: 'detached', timeout: 60000 }); await wieder();
      const zu = await p.evaluate(() => [window.__solo.vgListe().map((v) => [v.gesperrt, !!v.offen]), JSON.stringify(window.__solo.vgListe().map((v) => window.__solo.vgDaten(v.id)) || '').includes('wohngeld')]); if (await p.isVisible('#startWeiter') || await p.isVisible('#pc-startWeiter')) await los(); await p.waitForTimeout(300); /* testguete: ok nichts darf aufgehen */
      ck(wo + '[spaeter-tippen] gesperrter alter Vorgang: „Weitermachen“ öffnet ihn nicht ohne PIN', !(await dort())[0] && !zu[1], [zu, await dort()]);
      await geh('ordner'); await p.locator('#setHaushalte .vg-gesperrt button.vg-zeile').first().click(); await p.fill('#vgGPin', '482913'); await p.press('#vgGPin', 'Enter'); await p.waitForSelector('#vgGForm', { state: 'detached', timeout: 60000 }); await geh('start'); await weiter(); await soll('wohngeld', 'gesperrter alter Vorgang, mit PIN geöffnet: im Antrag');
      await neu(); await auf(); await weg('wohngeld'); await p.waitForSelector('#aw .aw-weiter'); await p.click('#aw .aw-weiter'); await raus();
      // Brief ohne gespeicherte Werte (Anhörung): der ältere Ort gilt nicht mehr
      await geh('briefe'); await p.click('#elPaste'); await p.fill('#elText', 'Jobcenter Musterstadt\nDatum: 21.12.2026\nAnhörung nach § 24 SGB X\nSie haben Gelegenheit, sich bis zum 15.01.2027 zu äußern.'); await p.click('#elLesen'); await p.click('#elJa, #elWeiter'); await p.waitForFunction(() => !document.getElementById('elVs')); await geh('start'); await weiter(); await p.waitForTimeout(300); /* testguete: ok Wechsel abwarten */ ck(wo + '[spaeter-tippen] nach „Anderer Brief“: zum Einlesen, nicht in den alten Antrag', (await dort())[1] === 'briefe' && !(await dort())[0], await dort()); }
    // Kurzer Check: gleiche Sitzung und nach dem Schließen wieder dort
    await neu(); await auf(); await geh('leistungen'); await p.evaluate(() => { const k = document.createElement('button'); k.className = 'einfach-start'; document.getElementById('schritte').appendChild(k); k.click(); k.remove(); }); await p.waitForSelector('#einfach input'); await p.fill('#einfach input', '1955'); await p.locator('#einfach .es-weiter').first().click(); await p.waitForSelector('#einfach input', { state: 'detached' }); const ef = await p.innerText('#einfach .es-q');
    for (const schliessen of [false, true]) { ck(wo + 'Kurzer Check: Knopf da', await satz()); await p.click('#spaeterBtn'); await an('start'); if (schliessen) await wieder(); await los(); await an('leistungen'); await p.waitForSelector('#einfach .es-q', { state: 'visible', timeout: 5000 }).catch(() => {}); ck(wo + 'Kurzer Check: dieselbe Frage' + (schliessen ? ' nach dem Schließen' : ''), (await p.isVisible('#einfach .es-q')) && (await p.innerText('#einfach .es-q')) === ef, ef); }
    // Eingefügter Brieftext wird nicht gespeichert: keine falsche Meldung
    await neu(); await auf(); await geh('briefe'); await p.evaluate(() => document.getElementById('brief-jc').click()); await p.evaluate(() => { const e = document.getElementById('elText'); e.value = 'Bescheid vom 01.12.2026'; e.dispatchEvent(new Event('input', { bubbles: true })); });
    await p.click('#spaeterBtn'); await an('start'); await p.waitForFunction(() => document.getElementById('spaeterOk').textContent); const tm = await p.innerText('#spaeterOk'); ck(wo + 'nur Brieftext: sagt, dass er nicht gespeichert wird, kein „Gespeichert.“', /wird nicht gespeichert/.test(tm) && !/Gespeichert\./.test(tm), tm);
    // Speicher voll: kein „Gespeichert.“
    await neu(); await auf(); await geh('leistungen'); await p.waitForSelector('#sfFrage'); await p.evaluate(() => { Storage.prototype.setItem = function () { throw new DOMException('voll', 'QuotaExceededError'); }; }); await p.locator('#schritte .es-wahl .es-btn').first().click(); await p.waitForTimeout(500); // testguete: ok Speicherfehler abwarten
    await p.click('#spaeterBtn'); await an('start'); await p.waitForTimeout(700); /* testguete: ok wie oben */ ck(wo + 'Speicher voll: kein „Gespeichert.“', !(await p.innerText('#spaeterOk')), await p.innerText('#spaeterOk'));
    // Alles auf einer Seite: nicht lesbare Zahl wird gemeldet, beim zweiten Tipp geht es weiter
    await neu(); await c.addInitScript(() => localStorage.setItem('lotse.checkWeg', 'alles')); await auf(); await geh('leistungen'); await p.evaluate(() => { const e = document.getElementById('miete'); e.value = 'abc'; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); e.dispatchEvent(new Event('blur')); });
    await p.evaluate(() => document.getElementById('spaeterBtn').click()); ck(wo + 'Zahl „abc“: bleibt auf der Seite', (await p.getAttribute('#app', 'data-ansicht')) === 'leistungen'); await p.evaluate(() => document.getElementById('spaeterBtn').click()); await an('start');

    // Brief prüfen: jede gespeicherte Prüfung
    for (const [art, sek] of [['jc', 'p-bescheid'], ['sa', 'p-gsa'], ['wg', 'p-wg'], ['fk', 'p-kiz'], ['pk', 'p-pflege'], ['vm', 'p-nk']]) {
      await neu(); await auf(); await geh('briefe'); await p.evaluate((x) => document.getElementById('brief-' + x).click(), art); await p.waitForSelector('#' + sek, { state: 'visible' }); await p.waitForFunction(() => document.getElementById('spaeterBtn').offsetHeight > 0).catch(() => {});
      ck(wo + 'Brief ' + art + ': Satz steht da', await satz()); await oben('Brief ' + art);
      const feld = await p.evaluate((x) => { const e = [...document.querySelectorAll('#' + x + ' input')].find((y) => /^(text|number|tel|)$/.test(y.type) && !y.readOnly && !y.disabled && y.id && !y.closest('tbody') && y.inputMode && !/datum|dat$/i.test(y.id)); return e && e.id; }, sek);
      if (!feld) { ck(wo + 'Brief ' + art + ': Eingabefeld gefunden', false); continue; }
      await p.evaluate((x) => { const e = document.getElementById(x); e.value = '123'; ['input', 'change'].forEach((z) => e.dispatchEvent(new Event(z, { bubbles: true }))); }, feld); // Feld steht oft in einem zugeklappten Schritt
      const wert = await p.inputValue('#' + feld);
      await p.click('#spaeterBtn'); await an('start'); await wieder(); await los(); await an('briefe'); await p.waitForSelector('#' + sek, { state: 'visible', timeout: 5000 }).catch(() => {});
      ck(wo + 'Brief ' + art + ': gleiche Prüfung, Eingabe wieder da', await p.isVisible('#' + sek) && (await p.inputValue('#' + feld)) === wert, [feld, wert, await p.inputValue('#' + feld)]);
    }
    // Pflegegrad: gleicher Satz in der eigenen Fußzeile, danach dieselbe Frage
    await neu(); await auf(); await geh('leistungen'); await p.evaluate(() => document.getElementById('paStart').click()); await an('pflege'); await p.waitForSelector('#pa-jahre'); await p.fill('#pa-jahre', '84'); await p.click('#pflegeAssist .es-weiter');
    await p.waitForSelector('#pa-jahre', { state: 'detached' }); const pf = await p.innerText('#pa-q'); ck(wo + 'Pflegegrad: gleicher Satz, nur einmal', (await p.locator('text=' + SATZ).locator('visible=true').count()) === 1); await oben('Pflegegrad');
    await p.locator('#pflegeAssist .es-wahl .es-btn').first().click(); await p.waitForFunction((x) => document.getElementById('pa-q').innerText !== x, pf); const pf2 = await p.innerText('#pa-q');
    await p.click('#spaeterBtn'); await an('start'); await wieder(); await los(); await an('pflege'); await p.waitForSelector('#pa-q'); ck(wo + 'Pflegegrad: dieselbe Frage nach dem Schließen', (await p.innerText('#pa-q')) === pf2, [pf2, await p.innerText('#pa-q')]);
    // Antrag: derselbe Knopf an derselben Stelle, nicht mehr in der Fußzeile
    if (f === 'solo-start') { await neu(); await auf(); await p.locator('#v-start :text("Antrag ausfüllen")').locator('visible=true').first().click(); await p.locator('button:visible', { hasText: /^Wohngeld/ }).first().click(); await p.waitForSelector('#aw .aw-weiter'); ck(wo + 'Antrag: gleicher Satz, nur einmal', (await p.locator('text=' + SATZ).locator('visible=true').count()) === 1); await oben('Antrag', '#aw .spaeter-k'); await p.click('#aw .spaeter-k'); await p.waitForFunction(() => !document.getElementById('app').classList.contains('pm')); }
    ck(wo + 'keine Skriptfehler', !err.length, err);
    await c.close(); c = null;
  }
  // Der Merker enthält nur den Ort und geht nie mit
  const V = require('../src/vorgaenge.js'), W = require('../src/weitergabe.js');
  ck('Merker gehört zum Vorgang, geht nicht mit und zählt nicht als Angabe', V.DATEN.includes('lotse.ort') && !W.FELDER.includes('lotse.ort') && W.vorgangLeer({ 'lotse.ort': 'leistungen' }) === true);
  // Alle Sprachen haben den Satz und den Hinweis zum Brieftext
  for (const l of ['de', 'ar', 'en', 'fa-AF', 'fa', 'fr', 'pl', 'ps', 'ro', 'ru', 'so', 'tr', 'uk']) { const L = require('../src/lang/' + l + '.json'); ck(l + ': Satz und Hinweis übersetzt', !!L['spaeter.btn'] && !!L['spaeter.text'] && (l === 'de' || L['spaeter.text'] !== require('../src/lang/de.json')['spaeter.text'])); }
  await b.close(); srv.close();
  console.log(fehler ? '[spaeter] ' + fehler + ' von ' + n + ' Prüfungen fehlgeschlagen' : '[spaeter] alle ' + n + ' Prüfungen bestanden'); process.exit(fehler ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
