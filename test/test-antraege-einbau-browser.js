// Alle Anträge mit dem Fragen-Bildschirm in der App (src/antragsweg-app.js, src/antragsfragen.js), Marke [antraege-einbau]. Echter Browser (Chromium), SoLo Start.
//  - je Antrag: Check → Antragsmappe → „Antrag ausfüllen lassen“ → alle Fragen → „Stimmt alles?“ → Vordruck vom Amt füllen oder Blatt zum Abschreiben / Brief
//  - einmal eingeben: was Kindergeld schon weiß, fragt Kinderzuschlag nicht noch einmal; Vorgangswechsel, Konto, Löschen, Neuladen; Einstieg über „Meine Anträge“
//  - nach jeder Seite: kein kaputter Text, höchstens fünf Fragen, kein seitliches Scrollen (390 und 1280 px); am Ende keine Skriptfehler, keine CSP-Verstöße
// Die amtlichen PDFs liegen nicht im Repo. Mit AMT_PDF=<Ordner mit KG1.pdf, WG-BY.pdf … (Kürzel aus DATEIEN)> wird wirklich gefüllt; ohne endet der Test auf der Seite „Formulare vom Amt holen“.
// NUR=kindergeld,kiz,ketten  START=<Zufallszahl>  BREIT=1 (jeder Antrag auch 1280 px)  BILDER=<Ordner>  AUS=<Ordner für gefüllte Dateien>
'use strict';
const fs = require('fs'), path = require('path'), { fahre } = require('./antraege-fahrer.js');
const ROOT = path.join(__dirname, '..'), MOD = path.join(ROOT, 'app', 'node_modules'), DATEI = path.join(ROOT, 'dist', 'solo-start.html'), AMT = process.env.AMT_PDF || '', START = +(process.env.START || 1);
let n = 0, rot = 0;
const ck = (t, ok, info) => { n++; if (!ok) { rot++; console.log('FAIL [antraege-einbau] ' + t + (info === undefined ? '' : ' -> ' + JSON.stringify(info).slice(0, 700))); } };
if (!fs.existsSync(path.join(MOD, 'pdf-lib'))) {
  if (process.env.CI) { console.log('FAIL [antraege-einbau] pdf-lib fehlt (cd app && npm ci)'); process.exit(1); }
  console.log('Alle Anträge in der App: ÜBERSPRUNGEN (cd app && npm ci)'); process.exit(0);
}
const { chromium } = require('playwright');
const FAM = { adults: 1, kids: 1, ek1Art: 'lohn', ek1Brutto: 1900, ek1Netto: 1450, miete: 620, plz: '91054', bundesland: 'BY', mietstufe: '3', gebJahr: '1990', bezug: {} };
const BABY = Object.assign({}, FAM, { kidsU6: 1, baby: 'da', unterhaltFehlt: true, plz: '30159', bundesland: 'NI', mietstufe: '5' });
const ALT = { adults: 1, kids: 0, ek1Art: 'rente', ek1Brutto: 700, ek1Netto: 650, miete: 450, plz: '30159', bundesland: 'NI', mietstufe: '5', gebJahr: '1950', bezug: {} };
const AZUBI = { adults: 1, kids: 0, ausbildung: 'ich', miete: 400, plz: '10115', bundesland: 'BE', mietstufe: '4', gebJahr: '2004', bezug: {} };
const MUTTER = [{ vor: 'Mira', nach: 'Beispiel', geb: '04.05.1990' }, { vor: 'Leo', nach: 'Beispiel', geb: '14.03.2018' }], ELTERN = [MUTTER[0], { vor: 'Mia', nach: 'Beispiel', geb: '02.11.2026' }];
const RENTE = [{ vor: 'Gerda', nach: 'Beispiel', geb: '04.05.1950' }], JUNG = [{ vor: 'Ali', nach: 'Beispiel', geb: '04.05.2004' }], ER = ['91054', 'Erlangen'], HN = ['30159', 'Hannover'];
// Feste, zusammenpassende Antworten; ZUFALL=1 lässt Familienstand und Kindschaft offen (dann entstehen auch Widersprüche)
const ADR = (plz, ort) => Object.assign({ str: 'Musterweg', nr: '4', plz, ort, staat: 'deutsch', geburtsort: 'Fürth' }, process.env.ZUFALL ? null : { familienstand: 'ledig', zuMir: 'leiblich' });
// weg: 'vordruck' (mindestens eine amtliche Datei), 'blatt', 'brief' oder 'offen' (hängt von den Antworten ab)
const FAELLE = [
  { id: 'kindergeld', check: FAM, personen: MUTTER, plz: ER, weg: 'vordruck', antworten: { beantragen: 'ja' } },
  { id: 'kiz', check: FAM, personen: MUTTER, plz: ER, weg: 'vordruck' },
  { id: 'elterngeld', check: BABY, personen: ELTERN, plz: HN, weg: 'offen' },
  { id: 'wohngeld', check: FAM, personen: MUTTER, plz: ER, weg: 'vordruck' },
  { id: 'wohngeld', fall: 'wohngeld-hamburg', seite: true, check: Object.assign({}, FAM, { plz: '20095', bundesland: 'HH', mietstufe: '6' }), personen: MUTTER, plz: ['20095', 'Hamburg'], weg: 'vordruck' }, // Datei-Adresse nicht geprüft: Seite des Amts
  { id: 'wbs', check: FAM, personen: MUTTER, plz: ER, weg: 'vordruck' },
  { id: 'rundfunk', check: FAM, personen: MUTTER, plz: ER, weg: 'offen' },
  { id: 'gsa', check: ALT, personen: RENTE, plz: HN, weg: 'vordruck' },
  { id: 'uvg', check: BABY, personen: ELTERN, plz: HN, weg: 'offen', antworten: { beantragen: 'ja' } },
  { id: 'but', check: FAM, personen: MUTTER, plz: ER, weg: 'blatt', antworten: { beantragen: 'ja' } },
  { id: 'wba', check: Object.assign({}, FAM, { bezug: { grundsicherungsgeld: true } }), personen: MUTTER, plz: ER, weg: 'vordruck' }, // Weiterbewilligung: kein Eintrag in der Mappe, Einstieg über die Auswahl
  { id: 'vaem', check: Object.assign({}, FAM, { bezug: { grundsicherungsgeld: true } }), personen: MUTTER, plz: ER, weg: 'vordruck', antworten: { jc: 'koeln' } }, // Änderung mitteilen: Köln mit Vordruck, sonst Brief
  { id: 'vaem', fall: 'vaem-brief', check: Object.assign({}, FAM, { bezug: { grundsicherungsgeld: true } }), personen: MUTTER, plz: ER, weg: 'brief', antworten: { jc: 'anderes' } },
  { id: 'beratungshilfe', check: FAM, personen: MUTTER, plz: ER, weg: 'vordruck', antworten: { rsv: 'nein', andere: 'nein', bisher: 'nein', verfahren: 'nein' } },
  { id: 'pkh', check: FAM, personen: MUTTER, plz: ER, weg: 'vordruck' },
  { id: 'bafoeg', check: AZUBI, personen: JUNG, plz: ['10115', 'Berlin'], weg: 'offen', antworten: { will: 'bafoeg' } },
  { id: 'ausweis', check: Object.assign({}, ALT, { pflegegrad: 2 }), personen: RENTE, plz: HN, weg: 'vordruck', antworten: { antrag: 'ja' } },
  { id: 'pflege', check: Object.assign({}, ALT, { pflegegrad: 'antrag' }), personen: RENTE, plz: HN, weg: 'offen', antworten: { antrag: 'ja' } },
  { id: 'alg1', check: Object.assign({}, AZUBI, { ausbildung: '', arbeitSit: 'arbeitslos' }), personen: JUNG, plz: ['10115', 'Berlin'], weg: 'blatt' },
  { id: 'lpg', check: Object.assign({}, ALT, { pflegegrad: 3, bundesland: 'BY', plz: '91054' }), personen: RENTE, plz: ER, weg: 'vordruck', antworten: { bayern: 'ja', schon: 'nein', pflegegrad: '3' } },
  { id: 'asylblg', check: Object.assign({}, AZUBI, { ausbildung: '', aufenthalt: 'asyl' }), personen: JUNG, plz: ['10115', 'Berlin'], weg: 'blatt', antworten: { staat: 'syrisch' } }
];
// Schalter GERICHT aus (Anwaltsprüfung steht aus): die zwei Gerichts-Vordrucke gibt es in der App nicht; geht er an, laufen sie hier von selbst wieder mit
if (/var GERICHT = false;/.test(fs.readFileSync(path.join(ROOT, 'src', 'antragsweg-app.js'), 'utf8'))) { for (let i = FAELLE.length - 1; i >= 0; i--) if (/^(beratungshilfe|pkh)$/.test(FAELLE[i].id)) FAELLE.splice(i, 1); console.log('Beratungshilfe und Prozesskostenhilfe: ausgeschaltet (GERICHT), nicht im Browser geprüft'); }

(async () => {
  if (!fs.existsSync(DATEI)) { console.log('FAIL [antraege-einbau] dist/solo-start.html fehlt (UMFANG=start node scripts/build.js)'); process.exit(1); }
  const srv = require('http').createServer((q, r) => { if (q.url.split(/[?#]/)[0] !== '/') { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); r.end(fs.readFileSync(DATEI)); });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const b = await chromium.launch(process.env.CHROME_PFAD ? { executablePath: process.env.CHROME_PFAD } : {}), ctx = await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'de-DE', acceptDownloads: true });
  await ctx.addInitScript(() => { window.__SOLO_TEST__ = true; try { localStorage.setItem('lotse.ack', '1'); localStorage.setItem('lotse.checkWeg', 'alles'); } catch (e) { /* ohne Speicher */ } });
  const netz = [];
  await ctx.route((u) => u.hostname !== '127.0.0.1' && /^https?:$/.test(u.protocol), (r) => {
    const u = r.request().url(), m = /cdn\.jsdelivr\.net\/npm\/((?:@[^/]+\/)?[^/@]+)@[^/]+\/(.+)$/.exec(u); netz.push(u);
    return m ? r.fulfill({ path: path.join(MOD, m[1], m[2]), headers: { 'access-control-allow-origin': '*' }, contentType: /\.js$/.test(u) ? 'text/javascript' : 'font/ttf' }) : r.abort();
  });
  const p = await ctx.newPage(), err = [], csp = [];
  p.on('pageerror', (e) => err.push(e.message)); p.on('console', (m) => { if (/Content Security|integrity/i.test(m.text())) csp.push(m.text()); });
  const start = async () => { await p.goto('about:blank'); await p.goto('http://127.0.0.1:' + srv.address().port + '/'); await p.waitForFunction(() => window.__solo && window.__solo.set && window.__solo.vgListe().length); };
  const ruhe = () => p.evaluate(() => window.__solo.fertig()), da = (name) => p.waitForFunction((x) => window.__solo.aktiv() === x, name).then(ruhe);
  const anlegen = (name) => p.evaluate((x) => window.__solo.vgAnlegen(x), name).then(() => da(name));
  const oeffne = (name) => p.evaluate((x) => window.__solo.vgOeffnen(window.__solo.vgListe().find((v) => v.name === x).id), name).then(() => da(name));
  const check1 = (s) => p.evaluate((x) => { window.__solo.set(x); window.__solo.speichern(); }, s).then(ruhe), h = () => p.textContent('#aw .aw h2');
  const daten = (name) => p.evaluate((x) => window.__solo.vgDaten(window.__solo.vgListe().find((v) => v.name === x).id), name), zu = () => p.evaluate(() => window.AntragswegApp.zuruecksetzen());
  // Der Fahrer braucht dieselben Daten wie der Bildschirm: ctx beim Öffnen mitlesen
  const modul = () => p.evaluate(() => new Promise((r) => (window.AntragswegApp.laden ? window.AntragswegApp.laden(() => r()) : r()))).then(() => p.evaluate(() => {
    if (window.__awCtx !== undefined) return; window.__awCtx = null; const F = window.Antragsfragen, o = F.oeffnen; F.oeffnen = function (x, c, s) { window.__awCtx = c; return o.call(F, x, c, s); };
  }));
  const weg = async (id) => {
    await p.evaluate(() => { location.hash = '#leistungen'; }); await p.waitForFunction(() => document.getElementById('app').getAttribute('data-ansicht') === 'leistungen'); await p.evaluate((x) => window.SoloMappe.oeffnenMit(x), id);
    if (/^(wba|vaem|beratungshilfe|pkh)$/.test(id)) { await p.evaluate((x) => window.AntragswegApp.oeffnen(x), id); await p.waitForSelector('#aw .aw h2'); return true; } const k = p.locator('#mappe [data-aw-start="' + id + '"]'); if (!(await k.count())) return false;
    await k.first().evaluate((e) => { for (let d = e.closest('details'); d; d = d.parentElement.closest('details')) d.open = true; }); await k.first().click(); await p.waitForSelector('#aw .aw h2'); return true;
  };
  const fahren = (f, start1) => p.evaluate('(' + fahre.toString() + ')(' + JSON.stringify({ start: start1, personen: f.personen, antworten: Object.assign(ADR(f.plz[0], f.plz[1]), f.antworten) }) + ')');
  let bildNr = 0;
  const bild = async (t) => { if (!process.env.BILDER) return; fs.mkdirSync(process.env.BILDER, { recursive: true }); await p.screenshot({ path: path.join(process.env.BILDER, String(++bildNr).padStart(2, '0') + '-' + t.replace(/[^\wäöüß]+/g, '-') + '.png'), fullPage: true }); };
  const masse = async (t) => {
    const m = await p.evaluate(() => ({ breit: document.documentElement.scrollWidth - innerWidth, klein: [...document.querySelectorAll('#aw button, #aw a, #aw summary')].filter((e) => e.getClientRects().length && e.getBoundingClientRect().height < 43.5).map((e) => e.textContent.trim().slice(0, 30)) }));
    ck('Darstellung: ' + t, m.breit <= 0 && !m.klein.length, m);
  };
  const holSeite = async () => { await p.locator('#aw .aw-weiter').last().click(); await p.waitForSelector('#aw .aw-holen, #aw .ac-spaeter'); if (await p.isVisible('#aw .ac-spaeter')) await p.click('#aw .ac-spaeter'); /* „Was stimmt?“: Zufallsantworten widersprechen dem Check, hier „So lassen“ */ await p.waitForSelector('#aw .aw-holen'); return p.$$eval('#aw .aw-holen li', (l) => l.map((x) => [x.getAttribute('data-aw-vordruck'), (x.querySelector('a') || {}).href || ''])); };
  // Vordrucke wählen und füllen
  async function fuellen(f, name) {
    const noetig = await holSeite(); ck(name + ': je Vordruck ein Link zum Amt', noetig.length > 0 && noetig.every((x) => /^https:\/\//.test(x[1])), noetig); ck(name + ': Link heißt, wie er wirkt', (await p.textContent('#aw .aw-holen a')) === (f.seite ? 'Zur Seite des Amts' : 'Herunterladen')); await masse(name + ' Formulare holen'); await bild(name + ' Formulare holen');
    if (!AMT) { await p.click('#awClose'); ck(name + ': Zurück führt zum Antrag', /Dein Antrag|Fast fertig/.test(await h()), await h()); return; }
    const dl = [], merke = (d) => dl.push(d); p.on('download', merke); const fehlt = noetig.filter((x) => !fs.existsSync(path.join(AMT, x[0] + '.pdf'))); ck(name + ': Testdateien da', !fehlt.length, fehlt);
    await p.setInputFiles('#awDateien', noetig.map((x) => path.join(AMT, x[0] + '.pdf'))); // alle erkannt → füllt ohne weiteren Knopf
    await p.waitForSelector('#aw [data-af-teil="ergebnis"]', { timeout: 180000 }).catch(() => {}); await p.waitForTimeout(400); p.off('download', merke); await bild(name + ' gefüllt'); // testguete: ok (Browser: warten, dass NICHTS mehr passiert bzw. Downloads und Sprachwechsel ankommen)
    const t = await p.evaluate(() => (document.querySelector('#aw [data-af-teil="ergebnis"]') || document.querySelector('#aw .aw-meldung') || {}).textContent || ''), l = [];
    for (const d of dl) { const q = await d.path(); l.push([d.suggestedFilename(), fs.statSync(q).size]); if (process.env.AUS) { fs.mkdirSync(process.env.AUS, { recursive: true }); fs.copyFileSync(q, path.join(process.env.AUS, name.replace(' ', '-') + '-' + d.suggestedFilename())); } }
    ck(name + ': Formulare gefüllt und gespeichert', dl.length > 0 && /Gespeichert/.test(t) && !/nicht geklappt|Fassung|öffnen/.test(t), [t, l]);
  }

  await start(); await modul();
  const nur = (process.env.NUR || '').split(',').filter(Boolean), faelle = FAELLE.filter((f) => !nur.length || nur.includes(f.id));
  for (const f of faelle) for (const breite of f.id === 'kindergeld' || process.env.BREIT ? [390, 1280] : [390]) {
    const name = (f.fall || f.id) + ' ' + breite; await p.setViewportSize({ width: breite, height: 844 }); await anlegen(name); await check1(f.check);
    if (!(await weg(f.id))) { ck(name + ': Knopf in der Mappe', false); await p.evaluate(() => { document.getElementById('mappe').hidden = true; }); continue; }
    ck(name + ': beginnt beim Haushalt', /Wer lebt bei dir/.test(await h()), await h()); await bild(name + ' Haushalt');
    const r = await fahren(f, START); ck(name + ': bis zum Schluss ohne Fehler', !r.fehler.length && !!r.ende, r); if (r.spaeter.length) console.log('  Hinweis ' + name + ': übersprungen ' + r.spaeter.join(' | ').slice(0, 600));
    await masse(name + ' Schluss'); await bild(name + ' Schluss'); await ruhe(); ck(name + ': Angaben gespeichert', new RegExp(f.personen[0].vor).test((await daten(name))['lotse.akte'] || ''));
    if (!r.ende) { await zu(); continue; }
    for (const q of await p.locator('#aw [data-af^="stelle."] button:has-text("Ja")').all()) await q.click(); // „Ist diese Stelle für dich zuständig?“
    const knopf = await p.locator('#aw .aw-weiter').last().textContent(), art = /Formular/.test(knopf) ? 'vordruck' : /Brief/.test(knopf) ? 'brief' : 'blatt'; ck(name + ': richtiger Weg am Ende', f.weg === 'offen' || f.weg === art, [f.weg, art]);
    if (/Noch nicht fertig/.test(r.ende)) { ck(name + ': fertig zum Füllen', false, [r.ende, await p.evaluate(() => (document.querySelector('#aw .aw-offen') || {}).textContent)]); await zu(); continue; }
    if (art === 'vordruck') await fuellen(f, name);
    // Blatt oder Brief: lesbar, druckbar, zurück
    const bl = p.locator('#aw .aw-unten button', { hasText: art === 'brief' ? 'Brief' : /^Antrag ansehen|^Blatt zum Abschreiben/ }).first();
    if (await bl.count()) {
      await bl.click(); const text = await p.textContent('#aw .aw-blatt'); ck(name + ': Blatt mit Inhalt, nichts Kaputtes', text.length > 80 && !/undefined|null|\[object|NaN/.test(text), text); await masse(name + ' Blatt'); await bild(name + ' Blatt');
      const druck = await p.evaluate(() => { let x = 0, inhalt = ''; window.print = () => { x++; inhalt = document.getElementById('druckBrief').textContent; }; [...document.querySelectorAll('#aw .aw-unten button')].find((k) => k.textContent === 'Drucken').click(); window.dispatchEvent(new Event('afterprint')); return [x, inhalt.length, document.getElementById('druckBrief').textContent]; });
      ck(name + ': Drucken zeigt nur dieses Blatt und leert danach', druck[0] === 1 && druck[1] > 80 && druck[2] === '', druck);
      const los = p.locator('#aw .aw-weiter', { hasText: /^Antr[aä]ge? speichern$/ }); // Antrag ohne Formular: echte PDF
      if (await los.count()) { const [d] = await Promise.all([p.waitForEvent('download', { timeout: 60000 }).catch(() => null), los.click()]); const w = d ? await d.path() : null, b = w ? fs.readFileSync(w) : null; ck(name + ': Antrag als PDF gespeichert', !!b && b.length > 1500 && b.subarray(0, 5).toString() === '%PDF-' && /^Antrag-auf-/.test(d.suggestedFilename()), [d && d.suggestedFilename(), b && b.length]); await p.waitForFunction(() => /gespeichert\. Jetzt ausdrucken/.test(document.querySelector('#aw .aw-meldung').textContent), null, { timeout: 20000 }).catch(() => {}); ck(name + ': sagt, wie es weitergeht', /gespeichert\. Jetzt ausdrucken, unterschreiben und abgeben/.test(await p.textContent('#aw'))); }
      await p.click('#awClose');
    }
    console.log('  ' + name + ': ' + r.seiten + ' Seiten, ' + r.ende + ', ' + art); await zu();
  }

  if (!nur.length || nur.includes('ketten')) {
    await p.setViewportSize({ width: 390, height: 844 }); const KG = FAELLE[0], KI = FAELLE[1];
    // ---------- Einmal eingeben ----------
    await anlegen('Einmal'); await check1(FAM); await weg('kindergeld'); const r1 = await fahren(KG, START + 5); ck('Kindergeld für „einmal eingeben“', !r1.fehler.length, r1); await zu();
    await weg('kiz'); ck('Kinderzuschlag nach Kindergeld: Haushalt wird nicht noch einmal gefragt', !/Wer lebt bei dir/.test(await h()), await h());
    const vorher = await p.evaluate(() => window.Antragsfragen.offen(window.__awCtx.antraege[0]).map((e) => e.key)); ck('keine Frage nach Name, Geburtsdatum, Anschrift', !vorher.some((k) => /#(vor|nach|geb|str|nr|plz|ort|anschrift)$/.test(k)), vorher);
    const r2 = await fahren(KI, START + 6), doppelt = r2.gefragt.filter((k) => /^(person|familie|kasse|wohnen)\//.test(k) && r1.gefragt.includes(k)); ck('Kinderzuschlag danach vollständig', !r2.fehler.length, r2); ck('keine gemeinsame Frage doppelt', !doppelt.length, doppelt);
    // ---------- Konto ----------
    const kn = p.locator('#aw button', { hasText: 'Konto und Nummern' }); ck('Knopf „Konto“ im Kinderzuschlag', !!(await kn.count()));
    if (await kn.count()) {
      await kn.click(); ck('Seite „Konto und Nummern“', /Konto und Nummern/.test(await h())); await p.fill('#aw [data-ak="iban"]', 'DE89370400440532013001'); await p.locator('#aw [data-ak="iban"]').blur(); ck('falsche IBAN wird erklärt', /IBAN stimmt nicht/.test(await p.textContent('#aw .aw')));
      await p.fill('#aw [data-ak="iban"]', 'DE89370400440532013000'); await masse('Konto'); await bild('Konto'); await p.click('#awClose'); ck('Zurück von der Konto-Seite: wieder der Antrag', /Dein Antrag|Fast fertig|Noch nicht/.test(await h()), await h());
      await ruhe(); const d = await daten('Einmal'); ck('Konto nur im eigenen Speicher', /DE8937/.test(d['lotse.akte-privat'] || '') && !/DE8937/.test(d['lotse.akte']));
    }
    // ---------- Wechsel, während „Formulare vom Amt holen“ offen ist oder gefüllt wird: nichts wird mehr ausgegeben ----------
    await zu(); await anlegen('Anderer Fall'); await check1(ALT); await oeffne('Einmal'); await weg('kindergeld'); await fahren(KG, START + 5);
    if (/Dein Antrag|Fast fertig/.test(await h())) {
      const dl = [], merke = (d) => dl.push(d.suggestedFilename()); p.on('download', merke); const noetig = await holSeite();
      await p.evaluate(() => { window.__alt = [...document.querySelectorAll('#aw .aw-weiter')].pop(); });
      if (AMT) {
        await p.setInputFiles('#awDateien', noetig.map((x) => path.join(AMT, x[0] + '.pdf'))); await p.waitForFunction(() => /füllt aus|geprüft/.test((document.querySelector('#aw .aw-meldung') || {}).textContent || '')); await oeffne('Anderer Fall'); await p.waitForTimeout(4000); ck('Wechsel während des Füllens: keine Datei mehr aus dem vorigen Vorgang', dl.length === 0, dl); // testguete: ok (Browser: warten, dass NICHTS mehr passiert bzw. Downloads und Sprachwechsel ankommen)
      } else await oeffne('Anderer Fall');
      await weg('gsa'); await p.evaluate(() => { window.__alt.click(); }); await p.waitForTimeout(1500); p.off('download', merke); // testguete: ok (Browser: warten, dass NICHTS mehr passiert bzw. Downloads und Sprachwechsel ankommen)
      ck('alter Knopf nach dem Wechsel: keine Datei, neuer Antrag bleibt stehen', !dl.length && /Wer lebt bei dir/.test(await h()) && !/Mira|Leo/.test(await p.innerHTML('#aw')), [dl, await h()]); await zu();
    } else ck('Kindergeld bereit für den Wechsel-Test', false, await h());
    // Ein alter Bildschirm (ctx des vorigen Vorgangs) darf nichts in den neuen Vorgang schreiben
    await oeffne('Einmal'); await weg('kindergeld'); await p.evaluate(() => { window.__altCtx = window.__awCtx; }); await oeffne('Anderer Fall'); await weg('gsa');
    const altAus = await p.evaluate(() => { const c = window.__altCtx; c.speichern(c.akte); c.speichernPrivat({ iban: 'DE1', personen: {} }); return c.pdf.ausgeben(new Uint8Array(3), 'x.pdf').then(() => 'ausgegeben', () => 'abgelehnt'); }); await ruhe();
    ck('alter Rückruf schreibt und gibt nichts aus', altAus === 'abgelehnt' && !/Mira|DE1/.test(JSON.stringify(await daten('Anderer Fall'))), altAus); await zu();
    // Angetippt, aber nicht „Weiter“: nach Schließen und Öffnen gilt nur, was im Speicher steht (frisch gelesen, nie dasselbe Objekt)
    await weg('gsa'); const frisch = await p.evaluate(() => { const alt = window.__awCtx.akte; alt.__spur = 1; window.AntragswegApp.schliessen(); return true; }); await weg('gsa'); ck('nach dem Schließen: Akte frisch aus dem Speicher', frisch && await p.evaluate(() => !window.__awCtx.akte.__spur)); await zu();
    // ---------- Entwurf (noch nicht „Weiter“) und Vorgangswechsel ----------
    ck('neuer Vorgang ohne Angaben des vorigen', !/Mira|Leo/.test(JSON.stringify(await daten('Anderer Fall')))); await weg('gsa'); ck('Sozialhilfe im neuen Vorgang: leer', await p.evaluate(() => ![...document.querySelectorAll('#aw input')].some((i) => i.value) && !/Mira|Leo/.test(document.getElementById('aw').textContent)));
    await p.fill('#aw [data-af-id="haushalt.0.vor"]', 'Bodo'); await p.fill('#aw [data-af-id="haushalt.0.nach"]', 'Anders'); await p.fill('#aw [data-af-id="haushalt.0.geb"]', '01.01.1950'); await p.click('#aw .aw-weiter');
    await p.evaluate(() => { const e = document.querySelector('#aw .aw-frage input'); if (e) { e.value = 'Halbfertig'; e.dispatchEvent(new Event('input', { bubbles: true })); } }); await ruhe(); ck('Entwurf ist gespeichert', /fragenEntwurf/.test((await daten('Anderer Fall'))['lotse.akte'] || ''));
    await oeffne('Einmal'); ck('Wechsel bei offenem Blatt: zu und leer', !(await p.isVisible('#aw')) && !(await p.textContent('#aw'))); await weg('kindergeld');
    ck('zurück im ersten Vorgang: nichts vom anderen', !/Bodo|Halbfertig/.test(await p.innerHTML('#aw')) && !/Bodo|Halbfertig/.test(JSON.stringify(await daten('Einmal')))); ck('und umgekehrt', !/Mira|DE8937/.test(JSON.stringify(await daten('Anderer Fall')))); await zu();
    // ---------- Neuladen, „Meine Anträge“ ----------
    await start(); await modul(); if ((await p.evaluate(() => window.__solo.aktiv())) !== 'Anderer Fall') await oeffne('Anderer Fall'); await weg('gsa'); ck('nach dem Neuladen: Entwurf wieder da', /Halbfertig/.test(await p.evaluate(() => [...document.querySelectorAll('#aw input')].map((i) => i.value).join())), await h()); await zu();
    await p.evaluate(() => { document.getElementById('mappe').hidden = true; document.getElementById('app').classList.remove('pm'); window.__solo.unterseite('ordner', 'antraege'); }); await p.click('#antAlle summary');
    const alle = await p.$$eval('#antAlle [data-aw-alle]', (l) => l.map((x) => x.getAttribute('data-aw-alle'))); ck('„Meine Anträge“: alle 16 Anträge auch ohne Check', alle.length === 16, alle); await masse('Meine Anträge'); await bild('Meine Anträge');
    await p.click('#antAlle [data-aw-alle="rundfunk"]'); await p.waitForSelector('#aw .aw h2'); for (let i = 0; i < 5 && await p.isVisible('#aw'); i++) await p.click('#awClose'); ck('Zurück führt zu „Meine Anträge“', await p.isVisible('#antAlle'));
    // ---------- Andere Sprache: übersetzter Hinweis, kein Skriptfehler ----------
    await p.evaluate(() => window.__solo.lang('ar')); await p.waitForTimeout(600); await p.evaluate(() => { window.__solo.unterseite('ordner', 'antraege'); document.getElementById('antAlle').open = true; }); await p.click('#antAlle [data-aw-alle="gsa"]'); await p.waitForSelector('#aw .aw-nurde'); // testguete: ok (Browser: warten, dass NICHTS mehr passiert bzw. Downloads und Sprachwechsel ankommen)
    ck('Arabisch: übersetzter Hinweis, Fragen auf Arabisch von rechts nach links', await p.evaluate(() => /[؀-ۿ]/.test(document.querySelector('#aw .aw-nurde').textContent) && document.querySelector('#aw .aw').lang === 'ar' && document.querySelector('#aw .aw').dir === 'rtl' && /[؀-ۿ]/.test(document.querySelector('#aw .aw h2').textContent))); await masse('Arabisch'); await p.evaluate(() => { window.AntragswegApp.zuruecksetzen(); window.__solo.lang('de'); }); await p.waitForTimeout(300); // testguete: ok (Browser: warten, dass NICHTS mehr passiert bzw. Downloads und Sprachwechsel ankommen)
    // ---------- Löschen ----------
    await p.evaluate(() => window.__solo.loeschen(false)); await ruhe(); const d2 = await daten('Anderer Fall'); ck('Angaben löschen: Akte, Entwurf und Konto weg', !d2['lotse.akte'] && !d2['lotse.akte-privat'], Object.keys(d2));
    await p.evaluate(() => window.__solo.loeschen(true)); await ruhe(); ck('Alles löschen: kein Rest', await p.evaluate(() => !Object.keys(localStorage).some((k) => /akte/.test(k)) && !/Halbfertig|Bodo|Mira/.test(JSON.stringify(Object.assign({}, localStorage)))));
  }
  ck('pdf.js kommt aus der Datei, nicht aus dem Netz', !netz.some((u) => /pdfjs-dist/.test(u)), netz); ck('keine Skriptfehler, keine CSP-Verstöße', !err.length && !csp.length, [err, csp]);
  await b.close(); console.log(rot ? rot + ' von ' + n + ' Prüfungen FEHLGESCHLAGEN (antraege-einbau)' : 'Alle Anträge in der App: alle ' + n + ' Prüfungen bestanden' + (AMT ? ' (mit amtlichen Vordrucken)' : ' (ohne amtliche Vordrucke)')); process.exit(rot ? 1 : 0);
})().catch((e) => { console.log('FAIL [antraege-einbau] Abbruch: ' + (e && e.stack)); process.exit(1); });
