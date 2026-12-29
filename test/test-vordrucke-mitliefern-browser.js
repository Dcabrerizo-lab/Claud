// Mitgelieferte Vordrucke am PC, Marke [vordrucke-mit]. Echter Browser (Chromium), installierbare Web-App, 1280 px. Auftrag David 25.12.2026.
//  Schalter an: jeder Vordruck entsteht mit erfundenen Haushalten ohne eigene Datei; jedes Feld gleich wie beim Ausfüll-Nachweis (tools/ausfuell-nachweis.js prüft dort jeden Eintrag am Original);
//   bei den Dateien der Familienkasse auch die eingebetteten Daten (XFA), die Acrobat zeigt. Nichts geht an fremde Rechner außer den Programmteilen.
//  Schalter aus: Seite „Formulare vom Amt holen“ wie bisher, kein Zugriff auf vordrucke/, dieselbe Datei nach dem Auswählen.
//  Datei fehlt oder ist verändert: der Weg ohne mitgelieferte Dateien, nie ein falsches Formular.
// Die PDFs liegen nie im Repo: VORDRUCKE_ORDNER=<Ordner aus tools/vordrucke-mitliefern.js>. NUR=WG-BY,KG1  TEIL=1/4  HAUSHALTE=2  CHROME_PFAD=…
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), ROOT = path.join(__dirname, '..'), MOD = path.join(ROOT, 'app', 'node_modules'), ORDNER = process.env.VORDRUCKE_ORDNER || '';
let n = 0, rot = 0; const ck = (t, ok, info) => { n++; if (!ok) { rot++; console.log('FAIL [vordrucke-mit] ' + t + (info === undefined ? '' : ' -> ' + JSON.stringify(info).slice(0, 900))); } return ok; };
if (!ORDNER || !fs.existsSync(path.join(ORDNER, 'liste.json'))) { if (process.env.VORDRUCKE_PFLICHT) { console.log('FAIL [vordrucke-mit] VORDRUCKE_ORDNER fehlt'); process.exit(1); } console.log('Mitgelieferte Vordrucke im Browser: ÜBERSPRUNGEN (VORDRUCKE_ORDNER, siehe tools/vordrucke-mitliefern.js)'); process.exit(0); }
const { chromium } = require('playwright'), B = require('../scripts/build.js'), PWA = require('../scripts/build-pwa.js'), H = require('../tools/ausfuell-haushalte.js'), N = require('../tools/ausfuell-nachweis.js'), XFA = require('./pdfjs-xfa-laden.js');
// Wohnort je Vordruck: Dort muss SoLo genau diese Datei nehmen
const LANDORT = { BW: ['70173', 'Stuttgart'], BB: ['14467', 'Potsdam'], HB: ['28195', 'Bremen'], SL: ['66111', 'Saarbrücken'], BE: ['10115', 'Berlin'], SN: ['01067', 'Dresden'], RP: ['55116', 'Mainz'], MV: ['19053', 'Schwerin'], HE: ['60311', 'Frankfurt'], NI: ['31134', 'Hildesheim'], TH: ['99084', 'Erfurt'], BY: ['80331', 'München'], ST: ['39104', 'Magdeburg'], NW: ['40213', 'Düsseldorf'] };
const ORT = { 'WBS-RP#1': ['55743', 'Idar-Oberstein'], 'UVG#1': LANDORT.NI, 'UVG#2': ['73033', 'Göppingen'], 'UVG#3': ['73728', 'Esslingen'], 'UVG#4': ['83022', 'Rosenheim'], 'BUT#1': ['74172', 'Neckarsulm'], 'SGB12-H#1': ['30159', 'Hannover'], 'SGB12-SR#1': ['94327', 'Bogen'], 'EG-BUND#2': LANDORT.SN, 'LPG#1': LANDORT.BY };
const ANTRAG = [[/^KG/, 'kindergeld'], [/^KIZ1K/, 'kizkurz'], [/^KIZ/, 'kiz'], [/^EG/, 'elterngeld'], [/^BAF/, 'bafoeg'], [/^WG/, 'wohngeld'], [/^WBS/, 'wbs'], [/^UVG/, 'uvg'], [/^BUT/, 'but'], [/^SGB12/, 'gsa'], [/^SB/, 'ausweis'], [/^LPG/, 'lpg'], [/^BH-/, 'beratungshilfe'], [/^PKH/, 'pkh'], [/^VAEM-/, 'vaem'], [/^JC-(HA|WEP|KI|KDU|EK|VM)$/, 'ggeld'], [/^(WBA|VM)#/, 'wba'], [/^(UH3|UH2|UH1|VE|HG|SV|BB)#/, 'anlagen']];
// Fehlt der Ort eines Landes, laut abbrechen: Sonst wohnt die Person still in Niedersachsen, und das Formular fehlt zu Recht (Fund 29.12.2026, NRW)
const ort = (id) => { if (ORT[id]) return ORT[id]; const l = (/^(?:WGL?|WBS|SB|BH)-([A-Z]{2})/.exec(id) || [])[1]; if (l && !LANDORT[l]) throw new Error('LANDORT: Ort fehlt für ' + l + ' (' + id + ')'); return LANDORT[l || 'NI']; };

// Hauptantrag beim Jobcenter: Die Haushalte des Ausfüll-Nachweises enthalten absichtlich Widersprüche, bei denen die App (richtig) nichts ausfüllt. Hier ohne Widerspruch
function jobcenter(v) {
  const A = global.Akte, P = require('../src/pdf-ausfuellen.js'), W = require('../src/antragsweg.js'), LB = require('../src/leistungen-bekannt.js'), aus = [];
  for (const [name, a, tag] of require('./haushalt-jobcenter.js').faelle()) {
    if (!/^(einfach|voll)$/.test(name)) continue; const [plz, o] = LANDORT.NI; a.personen.forEach((q) => { if (q.plz && q.rolle === 'ich') Object.assign(q, { plz, ort: o }); if (q.arbeit === 'ja' && q.jn) q.jn.angestellt5Jahre = 'ja'; });
    A.kennungen(a); A.wohnungOhneMerker(a); const privat = H.privat(a); if (name === 'einfach') delete privat.iban;
    for (let i = 0; i < 2; i++) W.SEITEN.forEach((s) => { if (s[0] === 'wohnen') A.wohnungBestaetigt(a); A.bestaetige(a, s[0], tag); }); A.folgern(a, tag, privat);
    for (let i = 0; i < 4; i++) A.fehlende(a, tag, privat).filter((x) => /^abgleich:/.test(x.fakt || '') && x.bekannt).forEach((x) => LB.bestaetigt(a, x.bekannt)); // Rückfrage „In einem anderen Antrag steht …“ (src/leistungen-bekannt.js): „Meine Antwort hier stimmt“
    ck('JC-' + v + ' (' + name + '): Haushalt ohne Widerspruch', !A.fehlende(a, tag, privat).some((x) => x.grund), A.fehlende(a, tag, privat));
    A.formulare(a, tag).filter((x) => x.vordruck === v).slice(0, 1).forEach((x) => { const i = x.person || 0, l = A.eintraege(a, v, i, tag).concat(A.privatEintraege(a, privat, v, i, tag)); aus.push({ name, a, privat, tag, liste: l, fuellen: (w, b) => P.fuellen(w.L, b, P.FASSUNGEN.find((f) => f.vordruck === v).id, l, w.schrift || {}).then((bytes) => ({ bytes })) }); });
  }
  return aus;
}

(async () => {
  const liste = JSON.parse(fs.readFileSync(path.join(ORDNER, 'liste.json'), 'utf8')), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vm-')), bau = (name, vordrucke) => PWA.bauen('start', path.join(tmp, name), { render: B.render({ umfang: 'start', vordrucke: vordrucke && Object.assign({ heute: H.TAG }, vordrucke) }) }).ordner;
  // Die Haushalte leben am festen Tag H.TAG: Abrufdatum darauf stellen, sonst hält die App die Uhr für falsch oder die Dateien später für abgelaufen
  const MIT = path.join(tmp, 'mit'); fs.mkdirSync(MIT); Object.values(liste).forEach((e) => { if (!fs.existsSync(path.join(MIT, e.datei))) fs.symlinkSync(path.resolve(ORDNER, e.datei), path.join(MIT, e.datei)); e.abruf = H.TAG; }); fs.writeFileSync(path.join(MIT, 'liste.json'), JSON.stringify(liste));
  const ordner = { an: bau('an', { art: 'daneben', ordner: MIT }), aus: bau('aus', null) }; ck('Schalter aus: keine Vordrucke im Paket', !fs.existsSync(path.join(ordner.aus, 'vordrucke')) && /var DABEI = \/\*VORDRUCKE-DABEI\*\/ null;/.test(B.render({ umfang: 'start', vordrucke: null }).antragswegCode));
  ck('Schalter an: jede Datei der Liste liegt daneben', Object.values(liste).every((e) => fs.existsSync(path.join(ordner.an, 'vordrucke', e.datei))));
  let art = 'an', stoerung = '', start = ''; const zugriffe = [], TYP = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.pdf': 'application/pdf', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
  const srv = require('http').createServer((q, r) => {
    const u = q.url.split(/[?#]/)[0], f = path.join(ordner[art], u === '/' ? 'index.html' : path.normalize(u)), pdf = /\/vordrucke\//.test(u); if (pdf) zugriffe.push(u);
    if (!fs.existsSync(f) || (pdf && stoerung === 'weg')) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': TYP[path.extname(f)] || 'application/octet-stream' }); const b = fs.readFileSync(f); if (pdf && stoerung === 'anders') b[b.length - 2] ^= 1; r.end(b);
  }); await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const b = await chromium.launch(process.env.CHROME_PFAD ? { executablePath: process.env.CHROME_PFAD } : {}), w = await N.werkzeug(), fremd = [], err = [];
  async function seite() {
    const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, locale: 'de-DE', acceptDownloads: true, serviceWorkers: 'block' });
    await ctx.addInitScript(() => { window.__SOLO_TEST__ = true; try { localStorage.setItem('lotse.ack', '1'); localStorage.setItem('lotse.checkWeg', 'alles'); } catch (e) { /* ohne Speicher */ } });
    await ctx.route((u) => u.hostname !== '127.0.0.1' && /^https?:$/.test(u.protocol), (r) => { const u = r.request().url(), m = /cdn\.jsdelivr\.net\/npm\/((?:@[^/]+\/)?[^/@]+)@[^/]+\/(.+)$/.exec(u); if (!m) fremd.push(u); return m ? r.fulfill({ path: path.join(MOD, m[1], m[2]), headers: { 'access-control-allow-origin': '*' }, contentType: /\.js$/.test(u) ? 'text/javascript' : 'font/ttf' }) : r.abort(); });
    const p = await ctx.newPage(); p.on('pageerror', (e) => err.push(e.message)); p.on('console', (m) => { if (/Content Security/i.test(m.text())) err.push(m.text()); }); return p;
  }
  // Schluss-Seite an einem Ort ohne Vordruck: Angeboten wird nur der Antrag ohne Formular. Kein Formular in der Liste „Das macht SoLo“, kein Knopf zum Ausfüllen, keine Herkunft und kein Name eines anderen Landes
  async function ohneFremden(p) {
    const s = await p.evaluate(() => { const k = [...document.querySelectorAll('#aw .aw-karte')].find((x) => /^Das macht SoLo$/.test((x.querySelector('h3') || {}).textContent || '')); return { macht: k ? [...k.querySelectorAll('li')].map((x) => x.textContent.trim()) : null, knoepfe: [...document.querySelectorAll('#aw button, #aw a')].filter((x) => x.getClientRects().length).map((x) => x.textContent.trim()), text: document.querySelector('#aw .aw').textContent, seite: window.Antragsfragen.seite() }; });
    ck('Schleswig-Holstein: SoLo bietet nur den Antrag ohne Formular an', /^schluss/.test(s.seite) && JSON.stringify(s.macht) === JSON.stringify(['Fertiger Antrag ohne Formular zum Unterschreiben']), [s.seite, s.macht]);
    ck('Schleswig-Holstein: Hauptknopf „Antrag ansehen“, keiner zum Ausfüllen eines Formulars', s.knoepfe.includes('Antrag ansehen') && !s.knoepfe.some((x) => /Formulare? ausfüllen|Formular(e)? (holen|wählen|speichern)/.test(x)), s.knoepfe);
    ck('Schleswig-Holstein: kein fremder Vordruck genannt', !/Bundesweites Muster|Datei (von|vom|der)|Bayern|Baden-Württemberg|Hessen|Niedersachsen|Sachsen/.test(s.text), s.text.slice(0, 700));
    await p.locator('#aw button', { hasText: /^Antrag ansehen$/ }).click(); await p.waitForSelector('#aw .aw-blatt .aw-brief'); ck('Schleswig-Holstein: der Antrag öffnet, mit dem Wohnort Kiel', /24103 Kiel/.test(await p.textContent('#aw .aw-blatt')));
  }
  // Haushalt in den geöffneten Antrag legen und bis zum Knopf „ausfüllen“ gehen
  async function bis(p, f, antrag) {
    await p.goto('about:blank'); await p.clock.setFixedTime(new Date((f.tag || H.TAG) + 'T12:00:00')); await p.goto(start || 'http://127.0.0.1:' + srv.address().port + '/'); await p.waitForFunction(() => window.__solo && window.__solo.set && window.__solo.vgListe().length);
    await p.evaluate(() => window.__solo.vgAnlegen('Test')); await p.waitForFunction(() => window.__solo.aktiv() === 'Test'); await p.evaluate(() => window.__solo.fertig());
    await p.evaluate(() => new Promise((r) => (window.AntragswegApp.laden ? window.AntragswegApp.laden(() => r()) : r())));
    await p.evaluate(([a, privat, id]) => {
      ['Antragsfragen', 'Antragsweg'].forEach((m) => { const M = window[m], o = M.oeffnen; M.oeffnen = function (x, c, s) { Object.keys(c.akte).forEach((k) => delete c.akte[k]); Object.assign(c.akte, a); c.privat = privat; c.check = null; window.__c = c; return o.call(M, x, c, s); }; });
      window.AntragswegApp.oeffnen(id);
    }, [H.kopie(f.a), H.kopie(f.privat), antrag]);
    // Der Haushalt ist vollständig beantwortet; nur noch bestätigen, was die App vor dem Ausfüllen ansehen lässt
    if (antrag === 'ggeld') await p.evaluate((tag) => { const W = window.Antragsweg, A = window.Akte, a = window.__c.akte; for (let i = 0; i < 2; i++) W.SEITEN.forEach((s) => { if (s[0] === 'wohnen') A.wohnungBestaetigt(a); A.bestaetige(a, s[0], tag); }); W.gehe('paket'); }, f.tag || H.TAG);
    else for (let i = 0; i < 12; i++) {
      await p.evaluate((id) => window.Antragsfragen.gehe('schluss:' + window.AntragswegApp.ANTRAEGE[id].tabelle().antrag), antrag); if (await p.locator('#aw h3:has-text("Das macht SoLo")').count()) break; await p.locator('#aw .aw-weiter').last().evaluate((k) => k.click()); // nur Zwischenseiten; der Knopf zum Ausfüllen wird unten wirklich angeklickt
    }
    for (const q of await p.locator('#aw [data-af^="stelle."] button:has-text("Ja")').all()) await q.click(); // „Ist diese Stelle für dich zuständig?“
  }
  async function fuellen(p, f, id, von) {
    const dl = [], merke = (d) => dl.push(d), n0 = id.split('#')[0].replace(/^JC-/, ''); p.on('download', merke); const einzeln = p.locator('#aw .aw-link:has-text("einzelne Dateien")'), kn = (await einzeln.count()) ? einzeln : p.locator('#aw .aw-weiter').last();
    if (!/Formular|Dateien/.test(await kn.textContent())) { p.off('download', merke); return { grund: 'kein Vordruck: ' + (await p.textContent('#aw')).slice(0, 300) }; } await kn.click();
    if (von) { // Schalter aus: die Person lädt und wählt selbst
      await p.waitForSelector('#aw .aw-holen', { timeout: 20000 }); const l = await p.$$eval('#aw .aw-holen li', (x) => x.map((y) => [y.getAttribute('data-aw-vordruck'), (y.querySelector('a') || {}).href || '']));
      ck(id + ' Schalter aus: Seite „Formulare vom Amt holen“ mit Link zum Amt', l.some((x) => x[0] === n0 && x[1] === new URL(liste[id].url).href), l);
      await p.setInputFiles('#awDateien', [...new Set(l.map((x) => Object.keys(liste).find((k) => new URL(liste[k].url).href === x[1])).filter(Boolean).map((k) => path.join(ORDNER, liste[k].datei)))]);
    }
    const fertig = () => p.evaluate((selbst) => { const t = (document.querySelector('#aw') || {}).textContent || ''; return /Formulare vom Amt holen/.test(t) ? (selbst ? '' : 'holen') : document.querySelector('#aw [data-af-teil="ergebnis"]') || /gespeichert\.|Gespeichert/.test((document.querySelector('#aw .aw-meldung') || {}).textContent || '') ? 'da' : ''; }, !!von);
    let s = ''; for (let i = 0; i < 360 && !(s = await fertig()) ; i++) await p.waitForTimeout(250); await p.waitForTimeout(300); p.off('download', merke); // testguete: ok (Browser: Füllen dauert je nach Rechner)
    if (s !== 'da') return { grund: s || 'Zeit', text: (await p.textContent('#aw')).slice(0, 500) }; return { dateien: await Promise.all(dl.map((d) => d.path())), namen: dl.map((d) => d.suggestedFilename()) };
  }
  const bild = async (bytes) => JSON.stringify((await N.felder(w.lesen, new Uint8Array(bytes))).felder.map((x) => [x.name, x.aus, x.seite, x.wert]));
  async function vergleiche(f, id, r, t) {
    if (!ck(t + ': Formular entsteht ohne weitere Seite', r.dateien && r.dateien.length, r)) return; const leer = fs.readFileSync(path.join(ORDNER, liste[id].datei)), soll = Buffer.from((await f.fuellen(w, leer)).bytes), ziel = await bild(soll); let treffer = '', nah = 1e9;
    for (const d of r.dateien) { const ist = await bild(fs.readFileSync(d)); if (ist === ziel) { treffer = d; break; } const x = JSON.parse(ist), y = JSON.parse(ziel); if (x.length === y.length) nah = Math.min(nah, x.filter((z, i) => JSON.stringify(z) !== JSON.stringify(y[i])).length); }
    if (!ck(t + ': jedes Feld wie im Ausfüll-Nachweis', treffer, [r.namen, nah + ' Felder anders'])) return; ck(t + ': nicht leer', ziel !== (await bild(leer)));
    if (/^K(G|IZ)/.test(id)) { const p1 = path.join(tmp, 'soll.pdf'), l = path.join(tmp, 'leer.pdf'); fs.writeFileSync(p1, soll); fs.writeFileSync(l, leer); const ist = XFA.daten(treffer), nw = XFA.daten(p1), vor = XFA.daten(l), minus = (q, r) => q.filter((y) => !r.some((v) => JSON.stringify(v) === JSON.stringify(y))); ck(t + ': eingebettete Daten (XFA) wie im Nachweis', JSON.stringify(ist) === JSON.stringify(nw), { zahl: [ist.length, nw.length, vor.length], nurBrowser: minus(ist, nw).slice(0, 8), nurNachweis: minus(nw, ist).slice(0, 8) }); ck(t + ': eingebettete Daten (XFA) gefüllt', minus(ist, vor).length > 3, [ist.length, vor.length]); }
  }
  const nur = (process.env.NUR || '').split(',').filter(Boolean), teil = /^(\d+)\/(\d+)$/.exec(process.env.TEIL || ''), wieviele = +(process.env.HAUSHALTE || 2);
  // JC-HA … und WBA#1/VM#1: gleiche Datei, zwei Anträge. Anlagen kommen über „Weitere Anlagen“ (Kürzel ohne JC-); die JC-Kürzel dafür nutzt der Hauptantrag nicht
  const ohneGericht = /var GERICHT = false;/.test(fs.readFileSync(path.join(__dirname, '..', 'src', 'antragsweg-app.js'), 'utf8')); // Schalter aus: Beratungshilfe und Prozesskostenhilfe gibt es in der App nicht
  if (ohneGericht) console.log('Beratungshilfe und Prozesskostenhilfe: ausgeschaltet (GERICHT), nicht im Browser geprüft');
  const ids = Object.keys(liste).filter((id) => !(ohneGericht && /^(BH-|PKH)/.test(id)) && ANTRAG.some(([re]) => re.test(id))).filter((id, i) => (!nur.length || nur.includes(id.split('#')[0]) || nur.includes(id)) && (!teil || i % +teil[2] === +teil[1] - 1)); let ok = 0;
  for (const id of ids) {
    const vorher = rot, antrag = ANTRAG.find(([re]) => re.test(id))[1], n0 = id.split('#')[0].replace(/^JC-/, ''), wid = /^(ggeld|wba|anlagen)$/.test(antrag) ? 'ggeld-' + n0 : n0; H.wohnt(...ort(id)); let l = antrag === 'ggeld' ? jobcenter(n0) : H.faelle(wid);
    if (antrag === 'wba') l = l.filter((f) => !f.tag); l = l.slice(0, wieviele); ck(id + ': Haushalt vorhanden', l.length > 0);
    for (let i = 0; i < l.length; i++) {
      const f = l[i], t = id + ' (' + f.name + ')'; try {
        art = 'an'; zugriffe.length = 0; let p = await seite(); await bis(p, f, antrag); await vergleiche(f, id, await fuellen(p, f, id), t); ck(t + ': richtige Datei geladen', zugriffe.includes('/vordrucke/' + liste[id].datei), zugriffe); await p.context().close();
        if (i) continue; art = 'aus'; zugriffe.length = 0; p = await seite(); await bis(p, f, antrag); await vergleiche(f, id, await fuellen(p, f, id, true), t + ' Schalter aus'); ck(t + ' Schalter aus: kein Zugriff auf vordrucke/', !zugriffe.length, zugriffe); await p.context().close();
      } catch (e) { ck(t + ': läuft durch', false, e.message.replace(/\u001b\[\d+m/g, '').slice(-600)); }
    }
    if (rot === vorher) ok++; console.log((rot === vorher ? '✓ ' : '✗ ') + id + ' ' + liste[id].fassung + ' (' + l.length + ' Haushalte)');
  }
  if (!nur.length && (!teil || teil[1] === '1') || nur.includes('stoerung')) {
    const id = 'WG-BY#1'; H.wohnt(...ort(id)); const f = H.faelle('WG-BY')[0]; art = 'an';
    for (const s of ['weg', 'anders']) { stoerung = s; const p = await seite(); await bis(p, f, 'wohngeld'); const r = await fuellen(p, f, id); ck('Datei ' + (s === 'weg' ? 'fehlt' : 'verändert') + ': Formular selbst holen, nichts wird ausgefüllt', r.grund === 'holen' && zugriffe.length > 0, r); await p.context().close(); } stoerung = '';
    // Herkunft vor dem Ausfüllen (Karlsbad) und abgelaufene Datei
    { H.wohnt('70173', 'Stuttgart'); const p = await seite(); await bis(p, H.faelle('WBS-BW')[0], 'wbs'); ck('Herkunft steht vor dem Ausfüllen da', /Datei der Gemeinde Karlsbad, gilt möglicherweise nicht überall/.test(await p.textContent('#aw'))); await p.context().close(); H.wohnt(...ort(id)); }
    { zugriffe.length = 0; const p = await seite(); await bis(p, f, 'wohngeld'); await p.clock.setFixedTime(new Date('2027-03-01T12:00:00')); const r = await fuellen(p, f, id); ck('Bayern nach dem 28.02.2027: Formular selbst holen, alte Datei wird nicht geladen', r.grund === 'holen' && !zugriffe.length, [r, zugriffe]); await p.context().close(); }
    // Uhr des Geräts steht auf dem Tag des Haushalts (H.TAG); Abruf zwei Tage später: Uhr falsch, selbst holen; ein Tag später ist erlaubt (Zeitzone)
    for (const [vor, soll] of [[2, 'holen'], [1, 'da']]) {
      const o = path.join(tmp, 'uhr' + vor), alt = ordner.an, abruf = new Date(Date.parse(H.TAG + 'T12:00:00Z') + vor * 864e5).toISOString().slice(0, 10); fs.mkdirSync(o); fs.copyFileSync(path.join(ORDNER, liste[id].datei), path.join(o, liste[id].datei)); fs.writeFileSync(path.join(o, 'liste.json'), JSON.stringify({ [id]: Object.assign({}, liste[id], { abruf }) }));
      ordner.an = bau('uhr-' + vor, { art: 'daneben', ordner: o }); zugriffe.length = 0; const p = await seite(); await bis(p, f, 'wohngeld'); const r = await fuellen(p, f, id); ck('Gerätedatum ' + vor + ' Tag(e) vor dem Abruf: ' + soll, soll === 'da' ? !!r.dateien && zugriffe.length > 0 : r.grund === 'holen' && !zugriffe.length, [r, zugriffe]); await p.context().close(); ordner.an = alt;
    }
    // Schalter „innen“: eine einzelne Datei vom Rechner geöffnet (file:), nur Bayern
    { start = 'file://' + path.join(bau('innen', { art: 'innen', ordner: MIT, land: 'BY' }), 'index.html'); zugriffe.length = 0; const p = await seite(); await bis(p, f, 'wohngeld'); await vergleiche(f, id, await fuellen(p, f, id), 'Einzeldatei mit Vordrucken für Bayern'); ck('Einzeldatei: nichts vom Server', !zugriffe.length); await p.context().close(); start = ''; }
    // Kein Vordruck am Wohnort: der Antrag ohne Formular (Hauptknopf „Antrag ansehen“), nie die Datei eines anderen Landes
    zugriffe.length = 0; H.wohnt('24103', 'Kiel'); const p = await seite(); const k = H.kopie(f.a); k.personen[0].plz = '24103'; k.personen[0].ort = 'Kiel'; await bis(p, { a: k, privat: f.privat }, 'wohngeld'); await ohneFremden(p); ck('Schleswig-Holstein: kein Zugriff auf eine mitgelieferte Datei', !zugriffe.length, zugriffe); await p.context().close();
  }
  ck('kein Abruf bei fremden Rechnern', !fremd.length, [...new Set(fremd)]); ck('keine Skriptfehler, keine CSP-Verstöße', !err.length, err.slice(0, 5)); await b.close(); srv.close(); fs.rmSync(tmp, { recursive: true, force: true });
  console.log(rot ? rot + ' von ' + n + ' Prüfungen FEHLGESCHLAGEN (vordrucke-mit), ' + ok + ' von ' + ids.length + ' Vordrucken gut' : 'Mitgelieferte Vordrucke im Browser: ' + ok + ' von ' + ids.length + ' Vordrucken, alle ' + n + ' Prüfungen bestanden'); process.exit(rot ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
