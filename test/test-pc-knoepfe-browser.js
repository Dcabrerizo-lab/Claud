// PC für Beratungsstellen (1280 px): Jeder Knopf der Fälle-Startseite, des Menüs und des Fallkopfs öffnet wirklich sichtbar den richtigen Inhalt [pc-knoepfe].
// Fund 26.12.2026: „Von Ratsuchenden bekommen“ zeigte „Fall ohne Namen → Angaben“, der Kasten zum Einlesen lag verdeckt darunter. Fehlerart: Inhalt steht im Dokument, ist aber nicht zu sehen.
// Geprüft wird mit elementFromPoint: Das Ziel muss an seiner Stelle wirklich oben liegen. Dazu die Kette Einlesen (kein zusätzlicher leerer Fall) → Rückweg. Echter Browser, SoLo Start, Test-Lizenz.
// Aufruf: node test/test-pc-knoepfe-browser.js (vorher UMFANG=start node scripts/build.js)
'use strict';
const fs = require('fs'), path = require('path'), http = require('http'), { chromium } = require('playwright'), TL = require('./profi-testlizenz.js'), DATEI = path.join(__dirname, '..', 'dist', 'solo-start.html');
globalThis.FristenOrdner = require('../src/fristen.js'); const W = require('../src/weitergabe.js');
let n = 0, rot = 0; const ck = (t, ok, x) => { n++; if (!ok) { rot++; console.log('FAIL [pc-knoepfe] ' + t + (x === undefined ? '' : ' -> ' + JSON.stringify(x).slice(0, 600))); } };
const CHECK = { adults: 1, kids: 1, kidsU6: 0, kids14: 0, young: 0, ek1Art: 'lohn', ek1Brutto: 900, ek1Netto: 750, miete: 620, bezug: {}, plz: '91054', bundesland: 'BY', mietstufe: '3' };
const FLAECHE = '#apFlaeche', OHNE_FLAECHE = 'nicht die Fläche „Angaben“';
// Knopf → Ziel, das oben liegen muss. false: die Fläche „Angaben/Anträge“ darf nicht zu sehen sein, true: genau sie
const START = { bwRs: ['#kwImport > summary', false], bwNeu: ['#bwNeuName', false], 'bwSt-lizenz': ['#plCode, #setFach h2, #es-fach h2', false], navFristen: ['#bwStart', false], navSuche: ['#suFeld', false], navHilfe: ['#hilfeH', false], einst: ['#h-einst', false] };
const GEOEFFNET = { 'bwWz-check': ['#cards', false], 'bwWz-brief': ['#h-briefe', false], 'bwWz-pflege': ['#h-pflegestart', false], 'bwWz-afh': ['#h-briefe, #sc-text, #v-briefe h2', false] };
const KOPF = { apZurueck: ['#bwH', false], 'apR-angaben': [FLAECHE, true], 'apR-antraege': ['#apH', true], 'apR-ergebnis': ['#cards', false], 'apR-pflege': ['#h-pflegestart', false], 'apR-briefe': ['#h-briefe', false], 'apR-fristen': ['#ordnerFristen h2, #ordnerFristen h3', false], 'apR-ordner': ['#kwImport > summary', false], navSuche: ['#suFeld', null], navHilfe: ['#hilfeH', null], einst: ['#h-einst', false] };

(async () => {
  if (!fs.existsSync(DATEI)) { console.log('FAIL [pc-knoepfe] dist/solo-start.html fehlt (UMFANG=start node scripts/build.js)'); process.exit(1); }
  const L = await TL.testLizenzen(), html = L.html(fs.readFileSync(DATEI, 'utf8')), srv = http.createServer((q, r) => { if (q.url.split(/[?#]/)[0] !== '/') { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); r.end(html); });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const b = await chromium.launch(process.env.CHROME_PFAD ? { executablePath: process.env.CHROME_PFAD } : {});
  const seite = async (faelle, saat, breite, berater) => {
    const c = await b.newContext({ viewport: { width: breite || 1280, height: 900 }, locale: 'de-DE', bypassCSP: true }); // nur der Test-Schlüssel ändert die Prüfsumme des Skripts
    await c.addInitScript((x) => { window.__SOLO_TEST__ = true; try { if (!localStorage.getItem('test-saat')) Object.keys(x).forEach((k) => localStorage.setItem(k, x[k])); } catch (e) { /* ohne Speicher */ } }, Object.assign({ 'test-saat': '1', 'lotse.ack': '1', 'lotse.checkWeg': 'alles' }, saat));
    await c.route((u) => u.hostname !== '127.0.0.1' && /^https?:$/.test(u.protocol), (r) => r.abort());
    const p = await c.newPage(); p.err = []; p.on('pageerror', (e) => p.err.push(e.message)); p.setDefaultTimeout(15000); await p.goto('http://127.0.0.1:' + srv.address().port + '/'); await p.waitForFunction(() => window.__solo && window.__solo.set && window.__solo.vgListe().length);
    if (berater !== false) { await p.evaluate((x) => { document.getElementById('plCode').value = x; document.getElementById('plEinlesen').click(); }, L.gueltig); await p.waitForFunction(() => window.SoloProfi.frei()); await p.evaluate(() => { const k = document.getElementById('beratungBtn'); if (k.getAttribute('aria-checked') !== 'true') k.click(); }); await p.waitForFunction(() => document.getElementById('beratungBtn').getAttribute('aria-checked') === 'true'); }
    for (const x of faelle) { await p.evaluate((y) => window.__solo.vgAnlegen(y), x); await p.waitForFunction((y) => window.__solo.aktiv() === y, x); await p.evaluate((s) => { window.__solo.set(s); window.__solo.speichern(); }, CHECK); await ruhe(p); }
    await start(p); return p;
  };
  const ruhe = (p) => p.evaluate(() => window.__solo.fertig()), zahl = (p) => p.evaluate(() => window.__solo.vgListe().length), start = async (p) => { await p.evaluate(() => document.querySelector('#appnav [data-ansicht="start"]').click()); await p.waitForSelector('#app[data-ansicht="start"]'); };
  // Liegt eines der Ziele wirklich oben? In den Blick rollen, dann nachsehen, was an der Stelle steht
  const oben = (p, sel) => p.evaluate((q) => [...document.querySelectorAll(q)].some((e) => { if (!e.getClientRects().length) return false; e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(), x0 = Math.max(r.left, 0), x1 = Math.min(r.right, innerWidth), y0 = Math.max(r.top, 0), y1 = Math.min(r.bottom, innerHeight); if (x1 - x0 < 2 || y1 - y0 < 2) return false; /* sichtbarer Teil */ return [0.5, 0.25, 0.75].some((t) => { const o = document.elementFromPoint((x0 + x1) / 2, y0 + (y1 - y0) * t); return !!o && (e === o || e.contains(o)); }); }), sel);
  const warteOben = async (p, sel) => { for (let i = 0; i < 60; i++) { if (await oben(p, sel)) return true; await p.waitForTimeout(50); /* testguete: ok (fragt wiederholt ab, bis das Ziel oben liegt) */ } return false; };
  const wo = (p) => p.evaluate(() => [document.getElementById('app').getAttribute('data-ansicht'), document.getElementById('app').className, [...document.querySelectorAll('h1,h2,h3')].filter((e) => e.getClientRects().length).map((e) => e.textContent.trim().slice(0, 40)).slice(0, 6)]);
  const knopf = (p, id) => p.locator(id === 'einst' ? '#appnav [data-ansicht="einst"]' : '#' + id).first();
  const druecke = async (p, wie, id, [ziel, flaeche]) => {
    if (!(await knopf(p, id).isVisible().catch(() => false))) { ck(wie + id + ': Knopf ist da', false, await wo(p)); return; } const vor = await zahl(p); await knopf(p, id).click();
    ck(wie + id + ': richtiger Inhalt liegt oben (' + ziel + ')', await warteOben(p, ziel), await wo(p)); if (flaeche !== null) { let i = 0; while ((await oben(p, FLAECHE)) !== flaeche && ++i < 60) await p.waitForTimeout(50); /* testguete: ok (fragt wiederholt ab) */ } /* der Arbeitsplatz zeichnet kurz nach dem Wechsel */ if (flaeche !== null) ck(wie + id + ': ' + (flaeche ? 'Fläche des Falls zu sehen' : OHNE_FLAECHE), (await oben(p, FLAECHE)) === flaeche, await wo(p)); ck(wie + id + ': kein zusätzlicher Fall', (await zahl(p)) === vor, [vor, await zahl(p)]);
  };
  const mira = async (p) => { await start(p); await p.locator('#bwStart button', { hasText: 'Mira' }).first().click(); await p.waitForSelector('#apR-angaben'); await warteOben(p, FLAECHE); };
  for (const [wie, faelle, karte] of [['ohne Fall, ', [], START], ['mit Fällen, ', ['Fall Mira', 'Fall Okan'], Object.assign({}, START, GEOEFFNET)]]) for (const id of Object.keys(karte)) { const p = await seite(faelle); await druecke(p, wie, id, karte[id]); ck(wie + id + ': kein Skriptfehler', !p.err.length, p.err); await p.context().close(); }
  for (const id of Object.keys(KOPF)) { const p = await seite(['Fall Mira', 'Fall Okan']); await mira(p); await druecke(p, 'im Fall, ', id, KOPF[id]); await p.context().close(); }
  { // Nach einem offenen Fall zurück zur Übersicht: Einlesen liegt trotzdem oben, der nächste Fall beginnt wieder bei „Angaben“
    const p = await seite(['Fall Mira', 'Fall Okan']); await mira(p); await knopf(p, 'apZurueck').click(); await druecke(p, 'nach offenem Fall, ', 'bwRs', START.bwRs); await mira(p); ck('danach Fall geöffnet: wieder „Angaben“', await oben(p, FLAECHE), await wo(p));
    // „Mit Klient ansehen“: Mit mehreren Fällen zuerst die PIN, nie die Angaben des Falls
    await knopf(p, 'apKlient').click(); ck('Mit Klient ansehen, mehrere Fälle ohne PIN: zuerst PIN-Eingabe', await warteOben(p, '#vgPin1'), await wo(p)); await p.context().close(); }
  // ---------- Kette: einlesen → Rückweg ----------
  const AKTE = { v: 1, zaehler: 3, autos: [], vermoegen: {}, personen: [{ id: 'p1', rolle: 'ich', jn: {}, vor: 'Maria', nach: 'Beispiel', geb: '04.05.1990', str: 'Musterweg', nr: '4', plz: '91054', ort: 'Musterstadt' }, { id: 'p2', rolle: 'kind', jn: {}, vor: 'Leo', nach: 'Beispiel', geb: '14.03.2022', uvg: { status: 'beantragen', eigen: 'ja', geheim: 'ja' } }] };
  const IBAN = 'DE89370400440532013000', daten = { 'lotse.state': JSON.stringify({ s: CHECK, p: { name: 'Maria Beispiel', strasse: 'Musterweg 4', ort: '91054 Musterstadt' } }), 'lotse.akte': JSON.stringify(AKTE), 'lotse.akte-privat': JSON.stringify({ iban: IBAN, personen: {} }) };
  const hin = W.vorgangBauen(daten, { state: true, p: true, akte: true, nummern: true }, { name: 'Maria', datum: '2026-12-26', von: 'rs', l: 'de', nummern: true });
  for (const [wie, faelle] of [['ohne Fall, ', []], ['mit Fällen, ', ['Fall Mira', 'Fall Okan']]]) {
    const p = await seite(faelle), code = W.codeVorschlag(), datei = W.datei(await W.packen(hin, code)), vor = await p.evaluate(() => window.__solo.vgListe().map((v) => v.name)); await knopf(p, 'bwRs').click(); ck('Kette ' + wie + 'Kasten oben', await warteOben(p, '#kwImport > summary'));
    await p.setInputFiles('#kwDateiEin', { name: 'x.solo', mimeType: 'text/plain', buffer: Buffer.from(datei) }); ck('Kette ' + wie + 'Code-Feld oben', await warteOben(p, '#kwImpPin'), await wo(p)); await p.fill('#kwImpPin', code); await p.locator('#kwImpPin').press('Enter'); ck('Kette ' + wie + 'Vorschau: Speichern oben', await warteOben(p, '#kwImpSpeichern'), await wo(p)); ck('Kette ' + wie + 'kein Hinweis zum geheimen Wohnort (David 26.12.2026)', await p.locator('#kwImpOrt').count() === 0);
    await p.fill('#kwImpName', 'Maria B'); await p.click('#kwImpSpeichern'); ck('Kette ' + wie + 'Meldung oben', await warteOben(p, '#kwImpOk'), await wo(p)); await p.click('#kwImpOeffnen'); await p.waitForFunction(() => window.__solo.aktiv() === 'Maria B'); await ruhe(p); ck('Kette ' + wie + 'eingelesener Fall ist offen', await warteOben(p, '#apKopf h2') && /Maria B/.test(await p.textContent('#apKopf h2')) && await warteOben(p, FLAECHE), await wo(p));
    const nach = await p.evaluate(() => window.__solo.vgListe().map((v) => v.name)); ck('Kette ' + wie + 'genau der eingelesene Fall kommt dazu, kein leerer', nach.filter(Boolean).length === vor.filter(Boolean).length + 1 && nach.filter((x) => !x).length <= vor.filter((x) => !x).length, [vor, nach]); await start(p); ck('Kette ' + wie + 'Übersicht ohne namenlosen Fall', !/ohne Namen/.test(await p.textContent('#bwStart')), await p.textContent('#bwStart')); ck('Kette ' + wie + 'kein Skriptfehler', !p.err.length, p.err);
    await p.context().close();
  }
  await b.close(); srv.close(); console.log(rot ? rot + ' von ' + n + ' Prüfungen FEHLGESCHLAGEN (pc-knoepfe)' : 'Knöpfe am PC öffnen sichtbar das Richtige: alle ' + n + ' Prüfungen bestanden'); process.exit(rot ? 1 : 0);
})().catch((e) => { console.log('FAIL [pc-knoepfe] Abbruch: ' + (e && e.stack)); process.exit(1); });
