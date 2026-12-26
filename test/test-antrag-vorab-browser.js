// „Heute schon Bescheid geben“ (kurzer Antrag vorab, src/antragsweg-app.js) und Rundfunk-Zeile in der Karte, Marke [antrag-vorab]. Echter Browser, SoLo Start.
// Vorher bauen: UMFANG=start node scripts/build.js. Aufruf: node test/test-antrag-vorab-browser.js
'use strict';
const fs = require('fs'), path = require('path'), { chromium } = require('playwright'), DATEI = path.join(__dirname, '..', 'dist', 'solo-start.html');
let n = 0, rot = 0; const ck = (t, ok, x) => { n++; if (!ok) { rot++; console.log('FAIL [antrag-vorab] ' + t + (x === undefined ? '' : ' -> ' + JSON.stringify(x).slice(0, 700))); } };
const FAM = { adults: 1, kids: 1, ek1Art: 'lohn', ek1Brutto: 1900, ek1Netto: 1450, miete: 620, plz: '30159', bundesland: 'NI', mietstufe: '5', gebJahr: '1990', bezug: {} };
const ALT = { adults: 1, kids: 0, ek1Art: 'rente', ek1Brutto: 700, ek1Netto: 650, miete: 450, vermoegen: 1000, plz: '30159', bundesland: 'NI', mietstufe: '5', gebJahr: '1950', alter: true, bezug: {} };
(async () => {
  if (!fs.existsSync(DATEI)) { console.log('FAIL [antrag-vorab] dist/solo-start.html fehlt (UMFANG=start node scripts/build.js)'); process.exit(1); }
  const srv = require('http').createServer((q, r) => { const da = q.url.split(/[?#]/)[0] === '/'; r.writeHead(da ? 200 : 404, { 'content-type': 'text/html; charset=utf-8' }); r.end(da ? fs.readFileSync(DATEI) : ''); }); await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const b = await chromium.launch(process.env.CHROME_PFAD ? { executablePath: process.env.CHROME_PFAD } : {}), c = await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'de-DE' });
  await c.addInitScript(() => { window.__SOLO_TEST__ = true; window.print = () => { window.__druck = document.getElementById('druckBrief').innerText; }; try { localStorage.setItem('lotse.ack', '1'); localStorage.setItem('lotse.checkWeg', 'alles'); } catch (e) { /* ohne Speicher */ } });
  const p = await c.newPage(), err = []; p.on('pageerror', (e) => err.push(e.message));
  // Neuer Vorgang mit diesem Check und dieser Anschrift im Antrag, dann Antrag öffnen
  let nr = 0;
  const auf = async (s, id, ich, mehr) => {
    await p.evaluate(() => window.AntragswegApp.zuruecksetzen()); const name = 'V' + ++nr; await p.evaluate((x) => window.__solo.vgAnlegen(x), name); await p.waitForFunction((x) => window.__solo.aktiv() === x, name);
    await p.evaluate((x) => { window.__solo.set(x); location.hash = '#leistungen'; }, s); await p.waitForFunction(() => document.getElementById('app').getAttribute('data-ansicht') === 'leistungen');
    await p.evaluate((x) => { window.SoloMappe.oeffnenMit(x); window.AntragswegApp.oeffnen(x); }, id); await p.waitForSelector('#aw .aw h2'); if (!ich) return;
    await p.evaluate((x) => { window.AntragswegApp.schliessen(); const M = x.id === 'ggeld' ? window.Antragsweg : window.Antragsfragen, o = M.oeffnen; M.oeffnen = function (z, k, q) { Object.assign(k.akte.personen[0], x.ich); if (x.mehr && x.mehr.kinder) k.akte.personen = k.akte.personen.slice(0, 1).concat(x.mehr.kinder); if (x.mehr && x.mehr.kiz) k.akte.kiz = x.mehr.kiz; if (x.mehr && x.mehr.wba) k.akte.wba = x.mehr.wba; if (x.mehr && x.mehr.einnahmen) k.akte.personen[0].einnahmen = x.mehr.einnahmen; k.speichern(k.akte); M.oeffnen = o; return o.call(M, z, k, q); }; window.AntragswegApp.oeffnen(x.id); }, { id, ich, mehr }); await p.waitForSelector('#aw .aw h2');
  };
  const knopf = () => p.evaluate(() => new Promise((r) => { setTimeout(() => { const k = document.querySelector('#aw .aw-vorab'); r(!!k && !k.hidden); }, 0); }));
  const ICH = { vor: 'Mira', nach: 'Beispiel', str: 'Musterweg', nr: '4', plz: '30159', ort: 'Hannover' };
  try {
    await p.goto('http://127.0.0.1:' + srv.address().port + '/'); await p.waitForFunction(() => window.__solo && window.__solo.vgListe().length);
    const SATZ = { wohngeld: 'hiermit beantrage ich Wohngeld', kiz: 'hiermit beantrage ich den Kinderzuschlag', ggeld: 'Leistungen zur Sicherung des Lebensunterhalts', gsa: 'hiermit beantrage ich Grundsicherung im Alter', uvg: 'hiermit beantrage ich Unterhaltsvorschuss für Leo Beispiel und Mia Beispiel.' };
    const KIND = (st) => ({ id: 'p2', rolle: 'kind', jn: {}, vor: 'Leo', nach: 'Beispiel', geb: '14.03.2020', uvg: { status: st, geheim: 'nein' } }); // Ort geheim: test/test-ort-geheim.js
    for (const id of Object.keys(SATZ)) {
      const s = id === 'gsa' ? ALT : id === 'uvg' ? Object.assign({}, FAM, { unterhaltFehlt: true, kidsU6: 1 }) : id === 'ggeld' ? Object.assign({}, FAM, { ek1Brutto: 400, ek1Netto: 400 }) : FAM; await auf(s, id, ICH, id === 'uvg' ? { kinder: [KIND('beantragen'), Object.assign(KIND('beantragen'), { id: 'p3', vor: 'Mia' }), Object.assign(KIND('beziehe'), { id: 'p4', vor: 'Tom' })] } : null);
      ck(id + ': Knopf da', await knopf()); if (!(await knopf())) continue; const vorher = await p.textContent('#aw .aw h2'); await p.click('#aw .aw-vorab'); const t = await p.innerText('#aw .aw-brief');
      ck(id + ': Satz, Absender, Datum leer, Unterschrift', t.includes(SATZ[id]) && /Mira Beispiel\s+Musterweg 4\s+30159 Hannover/.test(t) && /Ort, Datum: _{10}/.test(t) && /Unterschrift/.test(t) && !/\d{1,2}\.\d{1,2}\.\d{4}/.test(t), t);
      ck(id + ': Nachweis der Abgabe, kein seitliches Scrollen, Knopf weg', /Eingang mit Datum stempeln/.test(await p.innerText('#aw')) && await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth) && !(await knopf()));
      await p.click('#aw .aw-weiter'); ck(id + ': gedruckt wird nur der Brief', await p.evaluate(() => /Mira Beispiel/.test(window.__druck) && !/So geht es weiter/.test(window.__druck)));
      await p.click('#awClose'); ck(id + ': Zurück führt auf dieselbe Seite', (await p.textContent('#aw .aw h2')) === vorher && await knopf());
    }
    await auf(Object.assign({}, FAM, { unterhaltFehlt: true, kidsU6: 1 }), 'uvg', ICH, { kinder: [KIND('beantragen')] }); await p.click('#aw .aw-vorab'); ck('Unterhaltsvorschuss: möglicherweise auch für den Monat davor', /möglicherweise auch für den Monat davor/.test(await p.innerText('#aw .aw')));
    // Geheimer Ort: Der Brief nennt die Anschrift nicht
    await auf(Object.assign({}, FAM, { unterhaltFehlt: true, kidsU6: 1 }), 'uvg', ICH, { kinder: [Object.assign(KIND('beantragen'), { uvg: { status: 'beantragen', geheim: 'ja' } })] }); await p.click('#aw .aw-vorab'); { const t = await p.innerText('#aw .aw-brief'); ck('Unterhaltsvorschuss, Ort geheim: keine Anschrift im Brief', !/Musterweg|30159/.test(t) && /soll der andere Elternteil nicht erfahren/.test(t), t); await p.click('#aw .aw-weiter'); ck('kurzer Brief gedruckt: gemerkt mit Person und Kind', await p.evaluate(() => /"vorab":\{"unterhaltsvorschuss":\{"p1":\{"gedruckt":"[^"]+","gefragt":"[^"]+","kinder":\["p2"\],"drucke":\[\{"am":"[^"]+","kinder":\["p2"\]\}\]/.test(JSON.stringify(window.__solo.vgDaten(window.__solo.vgListe().find((v) => v.name === window.__solo.aktiv()).id)['lotse.akte']).replace(/\\/g, '')))); }
    // Kind, bei dem jemand anderes Mutter oder Vater ist: steht nicht im Brief; nur solche Kinder: kein Brief
    { const FREMD = Object.assign(KIND('beantragen'), { id: 'p3', vor: 'Mia', uvg: { status: 'beantragen', eigen: 'nein', geheim: 'nein' } }), S = Object.assign({}, FAM, { unterhaltFehlt: true, kidsU6: 1 }); await auf(S, 'uvg', ICH, { kinder: [KIND('beantragen'), FREMD] }); await p.click('#aw .aw-vorab'); const t = await p.innerText('#aw .aw-brief'); ck('Unterhaltsvorschuss: nur eigene Kinder im Brief', /für Leo Beispiel\./.test(t) && !/Mia/.test(t), t); await auf(S, 'uvg', ICH, { kinder: [FREMD] }); ck('Unterhaltsvorschuss: nur fremdes Kind, kein Brief', !(await knopf())); }
    // Ein Kind ohne Vornamen: kein Brief, der es verschweigt oder nur „Beispiel“ nennt. Der Knopf kommt, sobald der Name da ist
    await auf(Object.assign({}, FAM, { unterhaltFehlt: true, kidsU6: 1 }), 'uvg', ICH, { kinder: [KIND('beantragen'), Object.assign(KIND('beantragen'), { id: 'p3', vor: '' })] }); ck('Unterhaltsvorschuss, Kind nur mit Nachname: kein Brief', !(await knopf()));
    // Unterhaltsvorschuss, den es schon gibt: kein Brief
    await auf(Object.assign({}, FAM, { unterhaltFehlt: true, kidsU6: 1 }), 'uvg', ICH, { kinder: [KIND('beziehe')] }); ck('Unterhaltsvorschuss läuft: kein Knopf', !(await knopf()));
    // Jede Leistung mit Brief × jede laufende Leistung aus dem Check: nie ein Brief, der eine laufende Leistung beenden kann oder sie doppelt beantragt; Hinweis oben im ganzen Antrag
    const BASIS = { ggeld: Object.assign({}, FAM, { ek1Brutto: 400, ek1Netto: 400 }), wohngeld: FAM, kiz: FAM, gsa: ALT, hlu: { adults: 1, kids: 0, ek1Art: 'rente', ek1Brutto: 500, ek1Netto: 480, miete: 400, vermoegen: 500, plz: '30159', bundesland: 'NI', mietstufe: '5', gebJahr: '1962', bezug: {} }, uvg: Object.assign({}, FAM, { unterhaltFehlt: true, kidsU6: 1 }) };
    const NIE = { ggeld: ['grundsicherungsgeld', 'sozialamt', 'wohngeld', 'kiz'], gsa: ['sozialamt', 'wohngeld', 'kiz'], hlu: ['sozialamt', 'grundsicherungsgeld', 'wohngeld', 'kiz'], wohngeld: ['wohngeld', 'grundsicherungsgeld', 'sozialamt'], kiz: ['kiz', 'grundsicherungsgeld', 'sozialamt'], uvg: [] }, WORT = { wohngeld: /^Du bekommst Wohngeld\. Schon ein Antrag beim Jobcenter oder Sozialamt kann das Wohngeld beenden, auch wenn er später abgelehnt wird\. Dann musst du Wohngeld neu beantragen, spätestens bis zum Ende des nächsten Monats\. Lass dich vorher beraten\.$/, kiz: /^Du bekommst Kinderzuschlag\. Er läuft bis zum Ende der Bewilligung meist weiter\. Ein Antrag beim (Jobcenter|Sozialamt) kann aber den nächsten Kinderzuschlag verhindern\. Reicht dein Geld nicht, kannst du trotzdem dort einen Antrag stellen\. Lass dich vorher beraten\.$/ };
    const hinweis = () => p.evaluate(() => { const w = document.querySelector('#aw .aw-lauf'); return w && !w.hidden ? w.textContent : ''; });
    for (const id of Object.keys(BASIS)) for (const lauft of ['grundsicherungsgeld', 'sozialamt', 'wohngeld', 'kiz', 'kindergeld']) {
      await auf(Object.assign({}, BASIS[id], { bezug: { [lauft]: true } }), id, ICH, id === 'uvg' ? { kinder: [KIND('beantragen')] } : null); const k = await knopf(), w = await hinweis(), soll = /^(ggeld|gsa|hlu)$/.test(id) && WORT[lauft];
      if (NIE[id].includes(lauft)) ck(id + ' bei laufend ' + lauft + ': kein Brief vorab', !k); ck(id + ' bei laufend ' + lauft + ': Hinweis ' + (soll ? 'da' : 'nicht'), soll ? soll.test(w) && w.includes(id === 'ggeld' ? 'Jobcenter' : 'Sozialamt') : !w, w);
    }
    await auf(Object.assign({}, BASIS.ggeld, { bezug: { wohngeld: true, kiz: true } }), 'ggeld', ICH); ck('Wohngeld und Kinderzuschlag laufen: beide Hinweise, ein Rat', /^Du bekommst Wohngeld\. .* Du bekommst auch Kinderzuschlag\. .* verhindern\. Reicht dein Geld nicht, kannst du trotzdem dort einen Antrag stellen\. Lass dich vorher beraten\.$/.test(await hinweis()), await hinweis());
    // Nur im Antrag angegeben, nicht im Check
    await auf(BASIS.ggeld, 'ggeld', ICH, { einnahmen: ['Wohngeld'] }); ck('Wohngeld nur im Antrag angegeben: kein Brief, Hinweis', !(await knopf()) && WORT.wohngeld.test(await hinweis())); await auf(FAM, 'kiz', ICH, { kiz: { laeuft: 'ja' } }); ck('Kinderzuschlag läuft laut Antrag: kein Brief', !(await knopf()));
    // Weiterbewilligung nur angesehen oder Bescheid abgelaufen: Das Schreiben, das den Monat sichert, bleibt da. Nur ein Bescheid, der noch gilt, zählt als laufend (Prüferfund 25.12.2026)
    for (const [ende, da] of [[undefined, true], ['01.2020', true], ['12.2099', false]]) { await auf(BASIS.ggeld, 'ggeld', ICH, { wba: Object.assign({ stand: '2026-12-01', kinderSozial: 'nein' }, ende ? { ende } : {}) }); ck('Weiterbewilligung, Bescheid bis ' + (ende || 'offen') + ': Brief vorab ' + (da ? 'da' : 'nicht'), (await knopf()) === da); }
    await auf(BASIS.ggeld, 'ggeld', ICH); await p.click('#aw .aw-vorab'); ck('Brief ans Jobcenter fragt nach Wohngeld und Kinderzuschlag', /Bekommst du schon Wohngeld oder Kinderzuschlag\?/.test(await p.innerText('#aw .aw')));
    // Hilfe zum Lebensunterhalt über die Auswahl der Anträge: der richtige Brief
    await auf(BASIS.hlu, 'hlu'); await p.evaluate(() => { window.AntragswegApp.zuruecksetzen(); window.AntragswegApp.oeffnen('wahl'); document.querySelector('#aw [data-aw-wahl="gsa"]').click(); }); ck('Auswahl „Hilfe zum Lebensunterhalt“: Knopf da', await knopf()); if (await knopf()) { await p.click('#aw .aw-vorab'); ck('Brief für Hilfe zum Lebensunterhalt', /Hilfe zum Lebensunterhalt/.test(await p.innerText('#aw .aw-brief')) && !/Grundsicherung im Alter/.test(await p.innerText('#aw .aw-brief')), await p.innerText('#aw .aw-brief')); }
    // Andere Postleitzahl im Antrag als im Check: keine Anschrift, nur die Art der Stelle
    await auf(FAM, 'wohngeld', Object.assign({}, ICH, { plz: '80331', ort: 'München' })); await p.click('#aw .aw-vorab'); { const t = await p.innerText('#aw .aw-brief'); ck('Umgezogen: nur Art der Stelle, keine alte Anschrift', /80331 München\s+Wohngeldstelle\s+_{10}/.test(t) && !/Hannover/.test(t) && await p.locator('#aw .aw a.aw-chip').count() === 1, t); }
    // Nicht anbieten, wo es nichts bringt
    await auf(FAM, 'kindergeld'); ck('Kindergeld: kein Knopf', !(await knopf())); await auf(FAM, 'wbs'); ck('Wohnberechtigungsschein: kein Knopf', !(await knopf()));
    await auf(Object.assign({}, FAM, { bezug: { wohngeld: true } }), 'wohngeld'); ck('Wohngeld läuft schon: kein Knopf', !(await knopf()));
    // Rundfunk: Zeile statt Karte
    await auf(ALT, 'gsa'); await p.evaluate(() => { window.AntragswegApp.zuruecksetzen(); document.getElementById('mappe').hidden = true; document.getElementById('app').classList.remove('pm'); document.querySelector('#c-gsa details.karte').open = true; });
    ck('Rundfunk: keine eigene Karte, Zeile bei der Grundsicherung, nicht beim Wohngeld', await p.evaluate(() => !document.getElementById('c-rundfunk') && !!document.querySelector('#c-gsa .karte-rf') && !document.querySelector('#c-wohngeld .karte-rf')));
    ck('Zahl der Hilfen passt zu den Karten', await p.evaluate(() => (document.getElementById('count').textContent.match(/\d+/g) || []).reduce((s, x) => s + +x, 0) === [...document.querySelectorAll('#cards article.card')].filter((a) => !a.closest('.neinbox') && a.querySelector('.pill.ja, .pill.vielleicht')).length));
    ck('Mappe: Rundfunk noch nicht zur Auswahl', await p.evaluate(() => !document.querySelector('#pick [data-pick="rundfunk"]')));
    await p.click('#c-gsa .karte-rf button'); ck('Knopf führt zum Antrag auf Befreiung', await p.evaluate(() => !document.getElementById('mappe').hidden && !!document.querySelector('#mappe [data-aw-start="rundfunk"]')));
  } catch (e) { ck('Ablauf ohne Abbruch', false, e.stack.split('\n').slice(0, 4).join(' ')); }
  ck('keine Skriptfehler', !err.length, err); await b.close(); srv.close();
  console.log(rot ? rot + ' von ' + n + ' Prüfungen FEHLGESCHLAGEN (antrag-vorab)' : 'Antrag vorab und Rundfunk-Zeile: alle ' + n + ' Prüfungen bestanden'); process.exit(rot ? 1 : 0);
})();
