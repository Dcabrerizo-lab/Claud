// „Antrag ausfüllen lassen“ in der App (src/antragsweg-app.js, Auftrag David 25.12.2026), Marke [antragsweg-app]. Echter Browser (Chromium), SoLo Start.
//  - Kette Check → Antragsmappe → Antrag ausfüllen → Formulare vom Amt wählen → Druckdatei; zurück in die Mappe; Einstieg auch in „Meine Anträge“
//  - Vorgang wechseln und zurück: eigene Angaben noch da, nichts vom anderen Vorgang (Akte, Konto, Vordrucke); auch nach Neuladen
//  - Konto und Nummern stehen nie in lotse.akte, nie in der Weitergabe (Datei, Vorschau der Teile, Klient); Löschen entfernt alles
//  - Vordrucke: unbekannte, benutzte und falsche Dateien werden abgelehnt, der Rest bleibt; ohne Netz klare Meldung
//  - Darstellung: kein seitliches Scrollen, Knöpfe groß genug (360/390/1280 px, Schrift 200 %, Arabisch, hell und dunkel); mit BILDER=<Ordner> Bildschirmfotos
// Vordrucke: Test-PDFs mit den echten Feldnamen (test/daten/pdf-feldnamen-ba.json) oder AMT_PDF=<Ordner> mit den Originalen. pdf-lib/fontkit kommen aus
// app/node_modules statt von jsDelivr (dieselben Dateien; der Browser prüft dabei die Prüfsummen aus src/app.js).
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), MOD = path.join(ROOT, 'app', 'node_modules');
let n = 0, fehler = 0;
const check = (name, ok, info) => { n++; if (!ok) { fehler++; console.log('FAIL [antragsweg-app] ' + name + (info === undefined ? '' : ' -> ' + JSON.stringify(info).slice(0, 500))); } };
if (!fs.existsSync(path.join(MOD, 'pdf-lib'))) {
  if (process.env.CI) { console.log('FAIL [antragsweg-app] pdf-lib fehlt (cd app && npm ci)'); process.exit(1); }
  console.log('Antragsweg in der App: ÜBERSPRUNGEN (pdf-lib fehlt: cd app && npm ci)'); process.exit(0);
}
const L = require(path.join(MOD, 'pdf-lib')), { chromium } = require('playwright');
const DATEI = path.join(ROOT, 'dist', 'solo-start.html'), W = require('../src/weitergabe.js'), V = require('../src/vorgaenge.js');
const APP = process.env.APP_WWW ? path.resolve(process.env.APP_WWW) : ''; // App-Paket (UMFANG=start node scripts/build-app.js) statt der Browser-Fassung prüfen
const IBAN = 'DE89370400440532013000', STEUER = '86095742719';
const CHECK = { adults: 1, kids: 1, kidsU6: 0, kids14: 0, young: 0, ek1Art: 'lohn', ek1Brutto: 900, ek1Netto: 750, miete: 620, bezug: {}, plz: '91054', bundesland: 'BY', mietstufe: '3' };

async function testPdf(felder, vorher) {
  const doc = await L.PDFDocument.create(), page = doc.addPage([595, 842]), form = doc.getForm(); let y = 800;
  for (const [name, art] of felder) {
    y = y < 40 ? 800 : y - 4;
    if (art === 'T') { const f = form.createTextField(name); if (vorher && name === 'txtfPersonVorname') f.setText('Fremd'); f.addToPage(page, { x: 20, y, width: 200, height: 3 }); }
    else if (art === 'C') form.createCheckBox(name).addToPage(page, { x: 230, y, width: 3, height: 3 });
    else { const r = form.createRadioGroup(name); r.addOptionToPage('ja', page, { x: 240, y, width: 3, height: 3 }); r.addOptionToPage('nein', page, { x: 250, y, width: 3, height: 3 }); }
  }
  return Buffer.from(await doc.save());
}
const PDF = (name, buffer) => ({ name, mimeType: 'application/pdf', buffer });

(async () => {
  if (!fs.existsSync(DATEI)) { console.log('FAIL [antragsweg-app] dist/solo-start.html fehlt (UMFANG=start node scripts/build.js)'); process.exit(1); }
  const FIX = JSON.parse(fs.readFileSync(path.join(__dirname, 'daten', 'pdf-feldnamen-ba.json'), 'utf8')).vordrucke, amt = {};
  if (process.env.AMT_PDF) { const N = { HA: 'antrag-sgb2_ba042689', KDU: 'anlagekdu_ba032980', EK: 'anlageek_ba032960', VM: 'anlagevm_ba033055', KI: 'anlageki_ba033000', WEP: 'anlagewep_ba033100' }; for (const k in N) amt[k] = fs.readFileSync(path.join(process.env.AMT_PDF, N[k] + '.pdf')); }
  else for (const k of ['HA', 'KDU', 'EK', 'VM', 'KI', 'WEP']) amt[k] = await testPdf(FIX[k].felder);
  const benutzt = await testPdf(FIX.KDU.felder, true), fremd = await testPdf([['irgendwas', 'T']]);

  // Über http: der Geräteschlüssel (IndexedDB) übersteht das Neuladen nur mit einer richtigen Adresse
  const TYP = { '.js': 'text/javascript', '.html': 'text/html; charset=utf-8', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.json': 'application/json' };
  const srv = require('http').createServer((q, r) => {
    const u = q.url.split(/[?#]/)[0], f = APP ? path.join(APP, u === '/' ? 'index.html' : path.normalize(u)) : DATEI;
    if (!fs.existsSync(f)) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { 'content-type': TYP[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f));
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const URL0 = 'http://127.0.0.1:' + srv.address().port + '/';
  const b = await chromium.launch(process.env.CHROME_PFAD ? { executablePath: process.env.CHROME_PFAD } : {});
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'de-DE', acceptDownloads: true });
  await ctx.addInitScript(() => { window.__SOLO_TEST__ = true; try { localStorage.setItem('lotse.ack', '1'); localStorage.setItem('lotse.checkWeg', 'alles'); } catch (e) { /* ohne Speicher */ } });
  if (APP) await ctx.addInitScript(() => { // App: Android-Ausgabe nach „Downloads“ nachgebildet
    window.Capacitor = { getPlatform: () => 'android', Plugins: { PdfAusgabe: { speichern: (o) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([Uint8Array.from(atob(o.data), (c) => c.charCodeAt(0))])); a.download = o.name; document.body.appendChild(a); a.click(); a.remove(); return Promise.resolve({ ort: 'Download', name: o.name }); } } } };
  });
  const draussen = []; // seit 30.12.2026 holt auch die Browser-Fassung hier nichts mehr aus dem Netz: jeder Abruf wird abgewiesen und gemeldet
  await ctx.route((u) => u.hostname !== '127.0.0.1' && /^https?:$/.test(u.protocol), (r) => {
    draussen.push(r.request().url()); return r.abort();
  });
  const p = await ctx.newPage(), err = [], csp = []; p.on('pageerror', (e) => err.push(e.message)); p.on('console', (m) => { if (/Content Security|integrity/i.test(m.text())) csp.push(m.text()); });
  const start = async () => { await p.goto('about:blank'); await p.goto(URL0); await p.waitForFunction(() => window.__solo && window.__solo.set && window.__solo.vgListe().length); };
  const ruhe = () => p.evaluate(() => window.__solo.fertig()); // alles geschrieben
  const da = (name) => p.waitForFunction((x) => window.__solo.aktiv() === x, name).then(ruhe);
  const anlegen = (name) => p.evaluate((x) => window.__solo.vgAnlegen(x), name).then(() => da(name));
  const oeffne = (name) => p.evaluate((x) => window.__solo.vgOeffnen(window.__solo.vgListe().find((v) => v.name === x).id), name).then(() => da(name));
  const check1 = (s) => p.evaluate((x) => { window.__solo.set(x); window.__solo.speichern(); }, s).then(ruhe);
  const mappe = async () => { await p.evaluate(() => { location.hash = '#leistungen'; }); await p.waitForFunction(() => document.getElementById('app').getAttribute('data-ansicht') === 'leistungen'); await p.evaluate(() => window.SoloMappe.oeffnenMit('ggeld')); };
  const weg = async () => { await mappe(); await p.locator('#mappe [data-aw-start="ggeld"]').evaluate((e) => { for (let d = e.closest('details'); d; d = d.parentElement.closest('details')) d.open = true; }); await p.click('#mappe [data-aw-start="ggeld"]'); await p.waitForSelector('#aw .aw h2'); };
  const h = () => p.textContent('#aw .aw h2'), w = () => p.click('#aw .aw-weiter');
  const chip = (f, t) => p.click(`#aw [data-aw-frage="${f}"] >> text="${t}"`), wa = (f, t) => p.click(`#aw [data-aw-wahl="${f}"] >> text="${t}"`), fi = (f, v, i = 0) => p.locator(`#aw [data-aw="${f}"]`).nth(i).fill(v);
  // Darstellung: nichts ragt heraus, Knöpfe mindestens 44 px, Fokus sichtbar
  let bildNr = 0;
  const masse = async (wo, foto) => {
    const m = await p.evaluate(() => { const s = document.getElementById('aw'), r = [...s.querySelectorAll('button, a, input:not(.vh):not(.ac input), .ac label, summary')].filter((e) => e.getClientRects().length).map((e) => { const x = e.getBoundingClientRect(); return { t: (e.textContent || e.id).trim().slice(0, 30), h: x.height, l: x.left, r: x.right }; });
      return { breit: document.documentElement.scrollWidth - innerWidth, klein: r.filter((x) => x.h < 43.5).map((x) => x.t), raus: r.filter((x) => x.l < -1 || x.r > innerWidth + 1).map((x) => x.t) }; });
    check('Darstellung ' + wo, m.breit <= 0 && !m.klein.length && !m.raus.length, m);
    if (process.env.BILDER && foto !== false) { fs.mkdirSync(process.env.BILDER, { recursive: true }); await p.screenshot({ path: path.join(process.env.BILDER, String(++bildNr).padStart(2, '0') + '-' + wo.replace(/[^\wäöüß]+/g, '-') + '.png') }); }
  };
  async function ausfuellen(name, fotos) {
    const gesehen = [];
    for (let k = 0; k < 25; k++) {
      const t = await h(); gesehen.push(t);
      if (/Dein Antrag|Fast fertig/.test(t)) break;
      if (/Haushalt/.test(t)) { await fi('vor', name); await fi('nach', 'Beispiel'); await fi('geb', '04.05.1990'); await fi('vor', 'Leo', 1); await fi('nach', 'Beispiel', 1); await fi('geb', '14.03.2018', 1); }
      else if (/Wo wohnst/.test(t)) { await fi('str', 'Musterweg'); await fi('nr', '4'); await fi('plz', '91054'); await fi('ort', 'Musterstadt'); }
      else if (/Geburtsort/.test(t)) { await p.click('#aw >> text="Alle in Deutschland geboren und deutsch"'); await fi('geburtsort', 'Fürth'); await fi('geburtsort', 'Erlangen', 1); }
      else if (/Familienstand/.test(t)) { await wa('familienstand', 'ledig'); await wa('beziehung', 'Mein leibliches oder adoptiertes Kind'); }
      else if (/Krankenkasse/.test(t)) { await fi('kasse', 'Musterkasse'); await p.click(`#aw >> text="Alle wie ${name}"`); await chip('gesetzlich', name); await chip('gesetzlich', 'Leo'); }
      else if (/^Arbeit/.test(t)) { await fi('ag', 'Bäckerei Beispiel'); await fi('agStr', 'Marktplatz'); await fi('agNr', '1'); await fi('agPlz', '91054'); await fi('agOrt', 'Musterstadt'); await wa('lohnMonat', 'Im selben Monat'); }
      else if (/bekommt dieses Geld/.test(t)) { if (await p.locator('#aw [data-aw-wahl="kindergeld"]').count()) await wa('kindergeld', 'Nein'); }
      else if (/Wohnung/.test(t)) { await fi('personenWohnung', '2'); await wa('pauschal', 'Miete, Nebenkosten und Heizung einzeln'); await fi('grundmiete', '430'); await fi('nebenkosten', '100'); await fi('heizkosten', '90'); await wa('sonstigeKosten', 'Nein'); await wa('warmwasser', 'Über die Heizung im Haus'); }
      else if (/Ab wann/.test(t)) await wa('beginn', 'Ab sofort');
      await masse('Seite ' + t, fotos && /Haushalt|Auf wen|Wohnung|dieses Geld/.test(t));
      await w(); if (await h() === t) { check('Seite „' + t + '“ geht weiter', false, await p.textContent('#aw .aw-meldung')); break; }
    }
    return gesehen;
  }

  await start();
  // ===== Vorgang A: Check → Mappe → Antrag =====
  await anlegen('Fall A'); await check1(CHECK); await anlegen('Fall B'); await check1(Object.assign({}, CHECK, { kids: 0, miete: 333 })); await oeffne('Fall A');
  await weg();
  check('Übernahme aus dem Check: Kind schon angelegt', (await p.locator('#aw [data-aw="vor"]').count()) === 2 && /Haushalt/.test(await h()));
  check('Mappe dahinter ausgeblendet, kein zweiter Zurück-Knopf', !(await p.isVisible('#mappe')) && !(await p.locator('#aw .aw-zurueck:visible').count()));
  await fi('vor', 'Mira'); await fi('nach', 'Beispiel'); await fi('geb', '04.05.1990'); await fi('vor', 'Leo', 1); await fi('nach', 'Beispiel', 1); await fi('geb', '14.03.2018', 1);
  await w(); check('Weiter führt zur Adresse', /Wo wohnst/.test(await h()), await h());
  await p.click('#awClose'); check('Zurück geht erst eine Seite zurück, Fokus auf der Überschrift', /Haushalt/.test(await h()) && await p.evaluate(() => document.activeElement === document.querySelector('#aw .aw h2')));
  await p.click('#awClose'); check('Zurück auf der ersten Seite: Angaben auch für den Check nutzen?', /für den Check nutzen/.test(await h())); await masse('Check nutzen'); await p.click('#aw .ac-spaeter'); check('danach zu, Mappe wieder da', !(await p.isVisible('#aw')) && await p.isVisible('#mappe') && await p.evaluate(() => document.activeElement.hasAttribute('data-aw-start')));
  await weg(); check('Nach dem Schließen: Angaben noch da, weiter bei der offenen Seite', /Wo wohnst/.test(await h()), await h());
  const seiten = await ausfuellen('Mira', true);
  check('Alle Seiten bis zum fertigen Antrag', /Dein Antrag ist vorbereitet/.test(await h()), seiten);
  // Konto und Nummern (eigener Speicherplatz)
  await p.click('#aw .aw-privat summary'); await p.fill('#aw [data-aw-privat="iban"]', IBAN); await p.locator('#aw [data-aw-privat="steuer"]').first().fill(STEUER); await p.locator('#aw [data-aw-geschlecht="0"] >> text="weiblich"').click();
  await masse('Paket mit Konto');
  const daten = (name) => p.evaluate((x) => window.__solo.vgDaten(window.__solo.vgListe().find((v) => v.name === x).id), name);
  let d = await daten('Fall A');
  check('Akte gespeichert, Konto und Nummern nur im eigenen Schlüssel', /Mira/.test(d['lotse.akte'] || '') && !d['lotse.akte'].includes(IBAN) && !d['lotse.akte'].includes(STEUER) && (d['lotse.akte-privat'] || '').includes(IBAN) && d['lotse.akte-privat'].includes(STEUER), Object.keys(d));
  const roh = await p.evaluate(() => JSON.stringify(Object.assign({}, localStorage)));
  if (!APP) check('Im Gerätespeicher nichts im Klartext', !roh.includes(IBAN) && !roh.includes('Musterweg'), roh.slice(0, 200));

  // ===== Vordrucke =====
  await p.click('#aw >> text="Übernehmen"');
  check('IBAN eingetragen, aber „kein Konto“ beantwortet: Seite wieder offen', /Fast fertig/.test(await h())); await p.click('#aw >> text="Jetzt ansehen"'); await chip('konto', 'Ja'); await w(); check('danach fertig', /Dein Antrag/.test(await h()), await h());
  await p.click('#aw .aw-unten .aw-weiter');
  check('Ohne Vordrucke: Seite „Formulare vom Amt holen“', /Formulare vom Amt/.test(await h()));
  const links = await p.$$eval('#aw .aw-holen a', (l) => l.map((a) => a.href));
  check('Je Formular ein Link zur Amtsseite', links.length === 5 && links.every((u) => /^https:\/\/www\.arbeitsagentur\.de\/datei\/[a-z0-9_-]+\.pdf$/.test(u)), links);
  await masse('Formulare holen'); 
  const waehle = async (l) => { await p.setInputFiles('#awDateien', l); await p.waitForFunction(() => !/geprüft …/.test(document.querySelector('#aw .aw-meldung').textContent) && document.querySelector('#aw .aw-meldung').textContent, null, { timeout: 60000 }); return p.textContent('#aw .aw-meldung'); };
  const stoeren = (id) => p.evaluate((x) => { const e = document.getElementById(x); window.__heil = e.textContent; e.textContent = '['; }, id), heilen = (id) => p.evaluate((x) => { document.getElementById(x).textContent = window.__heil; }, id);
  if (!APP) { await stoeren('solo-daten-pdflib'); check('Programm lädt nicht: klare Meldung', /nicht starten.*neu.*gespeichert/.test(await waehle([PDF('a.pdf', amt.HA)]))); await heilen('solo-daten-pdflib'); }
  const m1 = await waehle([PDF('antrag.pdf', amt.HA), PDF('benutzt.pdf', benutzt), PDF('fremd.pdf', fremd), PDF('kaputt.pdf', Buffer.from('kein pdf')), PDF('wep.pdf', amt.WEP)]);
  check('Erkannt wird nur der leere Vordruck, der Rest mit Grund abgelehnt', /4 Formulare fehlen/.test(m1) && /benutzt\.pdf“ ist schon ausgefüllt/.test(m1) && /fremd\.pdf“ kennt SoLo nicht/.test(m1) && /kaputt\.pdf“/.test(m1) && /nicht nötig: Anlage WEP/.test(m1) && (await p.locator('#aw .aw-holen li.da').count()) === 1, m1);
  await p.click('#awClose'); check('Zurück von der Formular-Seite: Paket', /Dein Antrag/.test(await h())); await p.click('#aw .aw-unten .aw-weiter');
  check('Schon gewählter Vordruck bleibt', (await p.locator('#aw .aw-holen li.da').count()) === 1);
  await masse('Formulare ein Teil da');
  // Hineinziehen wie am PC: SoLo erkennt jedes Formular und füllt ohne weiteren Knopf aus
  const ziehen = async (l) => { const h1 = await p.evaluateHandle((x) => { const d = new DataTransfer(); x.forEach((f) => d.items.add(new File([Uint8Array.from(atob(f[1]), (c) => c.charCodeAt(0))], f[0], { type: 'application/pdf' }))); return d; }, l.map((f) => [f.name, f.buffer.toString('base64')])); await p.dispatchEvent('#aw .aw-ablage', 'drop', { dataTransfer: h1 }); };
  const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 90000 }), ziehen(['KDU', 'EK', 'VM', 'KI'].map((k) => PDF(k + '.pdf', amt[k])))]);
  await p.waitForFunction(() => /gespeichert|geklappt/.test(document.querySelector('#aw .aw-meldung').textContent), null, { timeout: 60000 });
  check('Eine Druckdatei mit allen Formularen', dl.suggestedFilename() === 'Antrag-komplett.pdf' && /5 Formulare in einer Datei/.test(await p.textContent('#aw .aw-meldung')), [dl.suggestedFilename(), await p.textContent('#aw .aw-meldung')]);
  const seitenZahl = (await L.PDFDocument.load(fs.readFileSync(await dl.path()))).getPageCount(); check('Druckdatei hat Seiten aller Formulare', seitenZahl >= 5, seitenZahl);
  const [d2] = await Promise.all([p.waitForEvent('download', { timeout: 60000 }), (async () => { await p.click('#aw [data-aw-form="HA"] summary'); await p.click('#aw [data-aw-form="HA"] .aw-link'); })()]);
  const f2 = (await L.PDFDocument.load(fs.readFileSync(await d2.path()))).getForm();
  check('Hauptantrag: Name und IBAN stehen im richtigen Feld', f2.getTextField('txtfPersonVorname').getText() === 'Mira' && (f2.getTextField('txtfKontoIBAN').getText() || '').replace(/\s/g, '').includes(IBAN.slice(2)), [f2.getTextField('txtfPersonVorname').getText(), f2.getTextField('txtfKontoIBAN').getText()]);

  // ===== Vorgang wechseln =====
  await oeffne('Fall B');
  check('Wechsel bei offenem Blatt: zu und leer', !(await p.isVisible('#aw')) && !/Mira|Leo|DE89/.test(await p.evaluate(() => document.getElementById('aw').innerHTML)));
  check('Vorgang B hat keine Akte und kein Konto', !(await daten('Fall B'))['lotse.akte'] && !(await daten('Fall B'))['lotse.akte-privat']);
  await weg();
  check('Vorgang B beginnt leer, eigener Check (kein Kind)', (await p.locator('#aw [data-aw="vor"]').count()) === 1 && (await p.locator('#aw [data-aw="vor"]').first().inputValue()) === '' && !/Mira|Leo/.test(await p.innerHTML('#aw')));
  await fi('vor', 'Bodo'); await fi('nach', 'Anders'); await fi('geb', '01.01.1980'); await w();
  await oeffne('Fall A'); await weg();
  check('Zurück in A: alles noch da', /Dein Antrag/.test(await h()), await h());
  await p.click('#aw .aw-privat summary'); check('Zurück in A: Konto noch da', (await p.inputValue('#aw [data-aw-privat="iban"]')) === IBAN);
  check('Nichts aus B in A', !/Bodo|Anders/.test(JSON.stringify(await daten('Fall A'))) && !/Mira|DE89/.test(JSON.stringify(await daten('Fall B'))));
  await p.click('#aw >> text="Übernehmen"'); await p.click('#aw .aw-unten .aw-weiter'); check('Vordrucke sind nach dem Wechsel vergessen', (await p.locator('#aw .aw-holen li.da').count()) === 0);
  await p.evaluate(() => window.AntragswegApp.zuruecksetzen());

  // ===== Weitergabe =====
  d = await daten('Fall A');
  check('Schlüssel stehen in Vorgaenge.DATEN', ['lotse.akte', 'lotse.akte-privat'].every((k) => V.DATEN.includes(k)));
  const teile = W.vorgangTeile(d), alles = Object.fromEntries(teile.map((x) => [x.id, true])), wgMeta = { name: 'Fall A', datum: '2026-12-25' };
  check('Weitergabe: „Angaben für Anträge“ hat einen Haken, ohne ihn geht nichts aus der Akte mit', teile.some((x) => x.id === 'akte') && !/lotse\.akte/.test(JSON.stringify(W.vorgangBauen(d, {}, wgMeta))), teile.map((x) => x.id));
  check('Weitergabe ohne Haken für Nummern (und auf dem Rückweg): Akte dabei, Konto und Nummern nie', (() => { const x = JSON.stringify(W.vorgangBauen(d, alles, wgMeta)); return /"lotse\.akte"/.test(x) && !/DE89|86095742719|lotse\.akte-privat/.test(x); })());
  check('Ratsuchende: Konto und Nummern stehen für den eigenen Haken bereit (Beratungsmodus: nie, test-weitergabe-akte.js)', await p.evaluate(() => { const o = window.__solo.weitergabeDaten(); return !!o['lotse.akte'] && !!o['lotse.akte-privat'] && !!o['lotse.state']; }));
  check('Vorgang mit Akte gilt nicht als leer', W.vorgangLeer({ 'lotse.akte': d['lotse.akte'] }) === false && W.vorgangLeer({ 'lotse.akte-privat': d['lotse.akte-privat'] }) === false);

  // Kasten „An meine Beratungsstelle geben“ sagt es; Löschfrage nennt Antrag und Nummern
  await p.evaluate(() => window.__solo.unterseite('ordner', '')); await p.evaluate(() => { document.querySelector('#appnav [data-ansicht="ordner"]').click(); const k = document.getElementById('kwAus'); k.open = true; });
  await p.waitForSelector('#kwAusT-akte', { state: 'attached', timeout: 8000 }).catch(() => {});
  check('Weitergabe-Kasten: Haken „Angaben für Anträge“, nicht vorgewählt', await p.evaluate(() => { const c = document.getElementById('kwAusT-akte'); return !!c && !c.checked; }));
  check('Weitergabe-Kasten: alter Satz „geht nicht mit“ und Rohschlüssel sind weg', await p.evaluate(() => { const t = document.getElementById('kwAus').textContent; return !/ant\.|aus dem Antrag geht nicht mit/.test(t); }));
  check('Löschfrage nennt Antrag, Konto und Nummern', /Antrag ausfüllen lassen“ mit Konto, Steuer-ID/.test(await p.evaluate(() => window.__solo.loeschWas())));

  // ===== Meine Anträge, Neuladen =====
  await start();
  if ((await p.evaluate(() => window.__solo.aktiv())) !== 'Fall A') await oeffne('Fall A');
  await p.evaluate(() => window.__solo.unterseite('ordner', 'antraege'));
  await p.click('#ant-ggeld .ant-ausfuellen'); await p.waitForSelector('#aw .aw h2');
  check('Nach dem Neuladen über „Meine Anträge“: alles noch da', /Dein Antrag/.test(await h()), await h());
  await p.click('#awClose'); if (await p.isVisible('#aw .ac-spaeter')) await p.click('#aw .ac-spaeter'); check('Zurück führt zu „Meine Anträge“', await p.isVisible('#ant-ggeld') && !(await p.isVisible('#aw')));
  check('Fokus wieder auf dem Knopf in „Meine Anträge“', await p.evaluate(() => document.activeElement.classList.contains('ant-ausfuellen')));
  // Check geändert: Hinweis, nichts ersetzt
  await check1(Object.assign({}, CHECK, { kids: 2 })); await weg(); await p.waitForSelector('#aw .aw-check');
  check('Check geändert: Haushalt wieder offen, Hinweis, nichts ersetzt', /Haushalt/.test(await h()) && /Im Check sind es 2 Kinder, hier steht nur eins/.test(await p.textContent('#aw .aw-check')) && (await p.locator('#aw [data-aw="vor"]').count()) === 2); await masse('Check geändert');
  await w(); check('„Weiter“ wartet auf die Antwort zum Check', /Haushalt/.test(await h()) && /Beantworte zuerst die Frage zum Check/.test(await p.textContent('#aw .aw-meldung'))); await p.click('#aw [data-aw-weniger] button:has-text("Ja, stimmt so")');
  await w(); check('Hinweis nach „Weiter“ erledigt', /Dein Antrag/.test(await h()), await h());
  // Speicher voll: nie „Alles ist gespeichert“
  await p.waitForFunction(() => /Alles ist gespeichert/.test(document.querySelector('#aw .aw-stand').textContent));
  await p.evaluate(() => { window.__setz = Storage.prototype.setItem; Storage.prototype.setItem = function () { throw new Error('QuotaExceededError'); }; });
  await p.click('#aw >> text="← Angaben ändern"'); await p.click('#aw [data-aw-thema="haushalt"]'); await fi('vor', 'Miranda');
  check('Speicher voll: ehrliche Meldung', await p.waitForFunction(() => /ließen sich nicht speichern/.test(document.querySelector('#aw .aw-stand').textContent), null, { timeout: 8000 }).then(() => true, () => false));
  await p.evaluate(() => { Storage.prototype.setItem = window.__setz; }); await fi('vor', 'Mira');
  check('Wieder Platz: „Alles ist gespeichert“', await p.waitForFunction(() => /Alles ist gespeichert/.test(document.querySelector('#aw .aw-stand').textContent), null, { timeout: 8000 }).then(() => true, () => false));
  await p.evaluate(() => window.AntragswegApp.zuruecksetzen());
  // Speicher im echten Browser: verschlüsselt mit dem Geräteschlüssel, ohne Zutun
  await start().catch(() => {});
  check('Gespeichertes verschlüsselt: nichts lesbar', await p.evaluate(() => { const x = JSON.stringify(Object.assign({}, localStorage)); return x.includes('SOLOG1:') && !x.includes('Musterweg'); }));

  // ===== Schrift, Sprache, Farben =====
  await p.evaluate(() => { localStorage.clear(); }); await start(); await anlegen('Fall C'); await check1(CHECK); await weg();
  for (const [breite, hoch] of [[360, 780], [390, 844], [1280, 860]]) for (const farbe of ['light', 'dark']) { await p.setViewportSize({ width: breite, height: hoch }); await p.emulateMedia({ colorScheme: farbe }); await masse('Haushalt ' + breite + ' ' + (farbe === 'dark' ? 'dunkel' : 'hell')); }
  await p.setViewportSize({ width: 390, height: 844 }); await p.emulateMedia({ colorScheme: 'light' });
  await p.evaluate(() => { document.documentElement.style.fontSize = '200%'; window.dispatchEvent(new Event('resize')); }); await masse('Schrift 200'); await p.evaluate(() => { document.documentElement.style.fontSize = ''; window.dispatchEvent(new Event('resize')); });
  await fi('vor', 'Łukasz'); await p.evaluate(() => window.__solo.lang('ar')); await p.waitForFunction(() => /[؀-ۿ]/.test((document.querySelector('#aw .aw-nurde') || {}).textContent || ''), null, { timeout: 8000 }).catch(() => {});
  check('Arabisch: Hinweis übersetzt, Kopf und Fragen auf Arabisch von rechts nach links, Eingabe bleibt', await p.evaluate(() => { const a = document.querySelector('#aw .aw'), x = document.querySelector('#aw .aw-nurde'); return !!x && /[؀-ۿ]/.test(x.textContent) && getComputedStyle(x).direction === 'rtl' && getComputedStyle(a).direction === 'rtl' && a.lang === 'ar' && /[؀-ۿ]/.test(a.querySelector('h2').textContent) && a.querySelector('[data-aw="vor"]').value === 'Łukasz'; }));
  await masse('Arabisch'); await p.evaluate(() => window.__solo.lang('de')); await p.waitForFunction(() => !document.querySelector('#aw .aw-nurde'));

  // ===== Zeichen außerhalb der eingebauten Schrift: Noto Sans wird geladen =====
  await ausfuellen('Łukasz', false);
  await p.click('#aw [data-aw-form="HA"] summary'); await p.click('#aw [data-aw-form="HA"] .aw-link'); await p.waitForSelector('#awDateien', { state: 'attached' }); let d3; const waehlt = () => p.setInputFiles('#awDateien', [PDF('HA.pdf', amt.HA)]);
  if (APP) [d3] = await Promise.all([p.waitForEvent('download', { timeout: 60000 }), waehlt()]);
  else {
    await waehle([PDF('fremd.pdf', fremd)]); await stoeren('solo-daten-pdfschrift'); await waehlt(); await p.waitForFunction(() => /geklappt/.test(document.querySelector('#aw .aw-meldung').textContent), null, { timeout: 60000 }); check('Schrift lädt nicht: Grund genannt', /besondere Buchstaben.*nicht eintragen/.test(await p.textContent('#aw .aw-meldung')), await p.textContent('#aw .aw-meldung')); await heilen('solo-daten-pdfschrift');
    await p.click('#aw [data-aw-form="HA"] summary'); [d3] = await Promise.all([p.waitForEvent('download', { timeout: 60000 }), p.click('#aw [data-aw-form="HA"] .aw-link')]);
  }
  check('„Łukasz“ steht im Formular', (await L.PDFDocument.load(fs.readFileSync(await d3.path()))).getForm().getTextField('txtfPersonVorname').getText() === 'Łukasz');
  check('[pdf-dabei] nichts aus dem Netz geladen (App und Browser)', !draussen.length, draussen);

  // ===== Löschen =====
  await p.evaluate(() => window.__solo.loeschen(false)); await ruhe();
  d = await daten('Fall C'); check('Angaben löschen: Akte und Konto weg', !d['lotse.akte'] && !d['lotse.akte-privat'] && !(await p.isVisible('#aw')), Object.keys(d));
  await p.evaluate(() => window.__solo.loeschen(true)); await ruhe();
  check('Alles löschen: kein Rest im Gerätespeicher', await p.evaluate(() => !Object.keys(localStorage).some((k) => /akte/.test(k)) && !/Łukasz/.test(JSON.stringify(Object.assign({}, localStorage)))));
  check('Keine Skriptfehler, keine CSP-Verstöße', !err.length && !csp.length, [err, csp]);
  await b.close();
  console.log(fehler ? fehler + ' von ' + n + ' Prüfungen FEHLGESCHLAGEN (antragsweg-app)' : 'Antragsweg in der App: alle ' + n + ' Prüfungen bestanden');
  process.exit(fehler ? 1 : 0);
})().catch((e) => { console.log('FAIL [antragsweg-app] Abbruch: ' + (e && e.stack)); process.exit(1); });
