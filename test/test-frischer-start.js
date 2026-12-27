// Frischer Start [frischer-start] (Vorgabe David 27.12.2026): Wer SoLo neu öffnet, sieht nie alte Angaben oder ein altes Ergebnis. „Zurück“ und Neuladen
// derselben Sitzung behalten alles. Es geht nichts verloren: Der vorige Vorgang bleibt gespeichert (src/vorgaenge.js sitzungBeginnen).
// Teil 1: Tresor mit nachgebildetem Speicher (auch Abbruch mitten im Speichern, Speicher voll, PIN, zwei Fenster). Teil 2: alle drei Fassungen im echten Browser,
// Handy und PC, privat und Beratung. Aufruf: node test/test-frischer-start.js
/* global document, window, localStorage, location */
'use strict';
const fs = require('fs'), path = require('path'), V = require('../src/vorgaenge.js');
globalThis.Weitergabe = globalThis.Weitergabe || require('../src/weitergabe.js');
let n = 0, fehler = 0; const ck = (name, ok, info) => { n++; if (!ok) { fehler++; console.log('FAIL [frischer-start] ' + name + (info === undefined ? '' : ' -> ' + JSON.stringify(info).slice(0, 600))); } };
const ST = (miete, mehr) => JSON.stringify(Object.assign({ s: { adults: 1, miete, bezug: {} }, p: {}, e: true }, mehr));

async function tresorTeil() {
  let sitz; const neueSitzung = () => { const m = {}; sitz = { getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); } }; };
  const altD = Object.getOwnPropertyDescriptor(globalThis, 'document'), altS = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage');
  Object.defineProperty(globalThis, 'document', { configurable: true, value: {} }); Object.defineProperty(globalThis, 'sessionStorage', { configurable: true, get: () => sitz });
  const roh = (mem, opt = {}) => ({ get: (k, cb) => cb(k in mem ? mem[k] : null), set: (k, v, f, ok) => { if (opt.voll && opt.voll(k)) { if (f) f(); return; } if (opt.tot) return; mem[k] = v; if (ok) ok(); }, remove: (k) => { if (!opt.tot) delete mem[k]; } });
  const auf = (mem, opt, ro) => V.tresor(roh(mem, ro), Object.assign({ iter: 10 }, opt)), lies = (t) => { let w; t.get('lotse.state', (v) => { w = v; }); return w; };
  const alle = (t) => t.ueberall('lotse.state').map((x) => x.wert).filter(Boolean);
  let mem = {}; neueSitzung(); let t = auf(mem);
  t.set('lotse.state', ST(620)); await t.fertig(); const id = t.aktiv().id;
  t = auf(mem); ck('Neuladen derselben Sitzung: Angaben noch da', lies(t) === ST(620) && t.aktiv().id === id);
  neueSitzung(); const vor = JSON.stringify(mem); t = auf(mem);
  ck('neu geöffnet: leer, voriger Vorgang bleibt', lies(t) == null && alle(t).includes(ST(620)) && t.vorher() === id, [lies(t), t.liste()]);
  ck('nur ansehen schreibt nichts um', JSON.stringify(mem) === vor);
  neueSitzung(); t = auf(mem); neueSitzung(); t = auf(mem); ck('mehrmals öffnen legt keine leeren Vorgänge auf Halde', t.liste().length === 2, t.liste());
  t.set('lotse.state', ST(333)); await t.fertig(); neueSitzung(); t = auf(mem);
  ck('neue Angaben: beide Vorgänge gespeichert, keiner überschrieben', lies(t) == null && [620, 333].every((x) => alle(t).includes(ST(x))), alle(t));
  ck('Weitermachen nimmt den zuletzt geänderten', t.ueberall('lotse.state').find((x) => x.id === t.vorher()).wert === ST(333));
  const z = t.vorher(); t.oeffnen(z); await t.fertig(); ck('nach dem Weitermachen: Angaben da, kein leerer Rest in der Liste', lies(t) === ST(333) && t.liste().length === 2 && t.vorher() === '', t.liste());
  t = auf(mem); ck('und nach dem Neuladen noch derselbe Vorgang', lies(t) === ST(333));
  // Abbruch (App beendet) direkt nach der ersten Eingabe, bevor irgendetwas geschrieben ist
  neueSitzung(); const o = {}; t = auf(mem, {}, o); o.tot = true; t.set('lotse.state', ST(1)); neueSitzung(); t = auf(mem);
  ck('App stirbt vor dem Speichern: alte Angaben unversehrt', [620, 333].every((x) => alle(t).includes(ST(x))), alle(t));
  // Speicher voll beim Sichern der Vorgänge: die alten Angaben unter den bisherigen Schlüsseln werden nicht überschrieben
  const klar = mem['lotse.state']; neueSitzung(); let gemeldet = 0; t = auf(mem, { fehler: () => { gemeldet++; } }, { voll: (k) => k === 'lotse.vorgaenge' }); t.set('lotse.state', ST(2)); await t.fertig();
  ck('Speicher voll: Meldung, alte Angaben bleiben stehen', gemeldet > 0 && mem['lotse.state'] === klar, [gemeldet, mem['lotse.state']]);
  // zwei Fenster: das erste behält beim Neuladen seinen Vorgang
  mem = {}; neueSitzung(); const f1 = sitz; t = auf(mem); t.set('lotse.state', ST(620)); await t.fertig(); neueSitzung(); let t2 = auf(mem); t2.set('lotse.state', ST(333)); await t2.fertig();
  sitz = f1; t = auf(mem); ck('zweites Fenster ändert nichts am Vorgang des ersten', lies(t) === ST(620), lies(t)); t.set('lotse.state', ST(621)); await t.fertig(); neueSitzung(); t = auf(mem); ck('danach beide richtig gespeichert', alle(t).sort().join() === [ST(333), ST(621)].sort().join(), alle(t));
  // Große Schrift bleibt, Name zählt als Vorgang
  mem = {}; neueSitzung(); t = auf(mem); t.set('lotse.state', ST(620, { big: true })); await t.fertig(); neueSitzung(); t = auf(mem); ck('große Schrift bleibt, sonst leer', JSON.parse(lies(t)).big === true && !Object.keys(JSON.parse(lies(t)).s).length && !!t.vorher(), lies(t));
  mem = {}; neueSitzung(); t = auf(mem); t.neu('Familie M.'); await t.fertig(); neueSitzung(); t = auf(mem); ck('benannter Vorgang ist nach dem Öffnen nicht geöffnet', t.aktiv().name === '', t.aktiv());
  // Prüfer-Funde 27.12.2026: jeder Schreibweg direkt nach dem Öffnen (falsche PIN eines alten gesperrten Vorgangs, Sperren) zieht richtig nach
  mem = {}; neueSitzung(); t = auf(mem); t.neu('B'); t.set('lotse.state', ST(9)); await t.fertig(); const gb = t.aktiv().id; await t.gSperren(gb, '739154', ''); await t.fertig(); t.set('lotse.state', ST(620)); await t.fertig(); neueSitzung(); t = auf(mem);
  ck('gesperrter Vorgang daneben: leer geöffnet', lies(t) == null, lies(t)); await t.gOeffnen(gb, '111119').catch(() => {}); t = auf(mem); ck('falsche PIN nach dem Öffnen, dann neu laden: weiter leer, nichts doppelt', lies(t) == null && alle(t).join() === ST(620), [lies(t), alle(t)]);
  // Speicher voll: Löschen oder Anlegen direkt nach dem Öffnen nimmt dem vorigen Vorgang nichts
  for (const tu of ['neu', 'loeschen', 'oeffnen', 'kopie']) {
    mem = {}; neueSitzung(); t = auf(mem); t.neu('X'); t.set('lotse.state', ST(7)); await t.fertig(); const x7 = t.aktiv().id; t.neu('Y'); t.set('lotse.state', ST(620)); await t.fertig(); neueSitzung();
    t = auf(mem, {}, { voll: (k) => k === 'lotse.vorgaenge' }); t[tu](tu === 'neu' ? 'Neu' : tu === 'loeschen' ? t.aktiv().id : x7, 'K'); await t.fertig(); neueSitzung(); t = auf(mem);
    ck('Speicher voll bei „' + tu + '“: voriger Vorgang noch da', alle(t).includes(ST(620)) && alle(t).includes(ST(7)), alle(t));
  }
  // Geöffneten Vorgang löschen: danach ist ein leerer offen, nie von selbst ein anderer alter; Rückgängig holt ihn ohne leere Zeile zurück
  mem = {}; neueSitzung(); t = auf(mem); t.neu('X'); t.set('lotse.state', ST(7)); await t.fertig(); t.neu('Y'); t.set('lotse.state', ST(620)); await t.fertig(); const bild = t.sicherung(), yId = t.aktiv().id; t.loeschen(yId); await t.fertig();
  ck('gelöscht: leer geöffnet, der andere bleibt', lies(t) == null && !t.aktiv().name && alle(t).join() === ST(7), [lies(t), alle(t)]); t.zurueck(bild); await t.fertig(); ck('Rückgängig: wieder da und offen, keine leere Zeile dazu', t.aktiv().id === yId && lies(t) === ST(620) && t.liste().filter((v) => v.name).length === 2 && t.liste().filter((v) => !v.name).length <= 1, t.liste());
  // Nicht lesbarer Stand ist keine Leere; Browser holt sessionStorage beim Neustart zurück (Navigation nicht „reload“)
  mem = {}; neueSitzung(); t = auf(mem); t.set('lotse.pflegecheck', '{kaputt'); await t.fertig(); neueSitzung(); t = auf(mem); ck('nicht lesbarer Stand bleibt als Vorgang erhalten', t.liste().length === 2 && !!t.vorher(), t.liste());
  mem = {}; neueSitzung(); t = auf(mem); t.set('lotse.state', ST(620)); await t.fertig(); const perf = globalThis.performance.getEntriesByType; globalThis.performance.getEntriesByType = () => [{ type: 'back_forward' }]; t = auf(mem); ck('Browser stellt die Sitzung wieder her: trotzdem leer', lies(t) == null && !!t.vorher(), lies(t)); globalThis.performance.getEntriesByType = perf;
  // PIN
  mem = {}; neueSitzung(); t = auf(mem); t.set('lotse.state', ST(620)); await t.fertig(); await t.pinSetzen('739154'); t = auf(mem); await t.entsperren('739154'); ck('PIN, automatisch gesperrt und entsperrt: Angaben noch da', lies(t) === ST(620));
  neueSitzung(); t = auf(mem); await t.entsperren('739154'); ck('PIN, neu geöffnet: leer', lies(t) == null && !!t.vorher()); t.set('lotse.state', ST(5)); await t.fertig(); neueSitzung(); t = auf(mem); await t.entsperren('739154'); ck('PIN: beide gespeichert', [620, 5].every((x) => alle(t).includes(ST(x))), alle(t));
  ck('PIN: nichts im Klartext', !JSON.stringify(mem).includes('miete'));
  await t.allesLoeschen(); neueSitzung(); t = auf(mem); ck('Alles löschen: nichts mehr da, kein Weitermachen', !alle(t).length && t.vorher() === '' && t.liste().length === 1);
  if (altD) Object.defineProperty(globalThis, 'document', altD); else delete globalThis.document; if (altS) Object.defineProperty(globalThis, 'sessionStorage', altS); else delete globalThis.sessionStorage;
}

async function browserTeil() {
  const { chromium } = require('playwright'), http = require('http'), TL = await require('./profi-testlizenz.js').testLizenzen();
  let html = ''; const srv = http.createServer((q, r) => { r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); r.end(q.url === '/' ? html : ''); }); await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const url = 'http://127.0.0.1:' + srv.address().port + '/', b = await chromium.launch({ executablePath: process.env.CHROME_PFAD || undefined });
  for (const [f, w, h, rolle] of [['solo-start', 390, 844, 'privat'], ['solo-start', 1280, 850, 'privat'], ['solo-start', 1280, 850, 'Beratung'], ['solo-start', 390, 844, 'PIN'], ['sozialleistungslotse', 390, 844, 'privat'], ['solo-pflege', 390, 844, 'privat']]) {
    const wo = f + ' ' + w + ' px ' + rolle + ': '; html = TL.html(fs.readFileSync(path.join(__dirname, '..', 'dist', f + '.html'), 'utf8'));
    const c = await b.newContext({ viewport: { width: w, height: h }, locale: 'de-DE', bypassCSP: true }), err = []; let p;
    await c.addInitScript(() => { window.__SOLO_TEST__ = true; window.__SOLO_FRISCH__ = true; if (!localStorage.getItem('lotse.ack')) { localStorage.setItem('lotse.ack', '1'); localStorage.setItem('lotse.checkWeg', 'alles'); } });
    const bereit = () => p.waitForFunction(() => window.__solo && window.__solo.vgListe && document.getElementById('miete'));
    const auf = async () => { p = await c.newPage(); p.on('pageerror', (e) => err.push(e.message)); await p.goto(url); await bereit(); }, zu = async () => { await p.evaluate(() => window.__solo.fertig()); await p.close(); };
    const miete = () => p.evaluate(() => document.getElementById('miete').value), knopf = () => p.evaluate(() => { const e = document.getElementById('startWeiter'); return !e.hidden; });
    const setze = (m) => p.evaluate((x) => { window.__solo.set({ adults: 1, miete: x, plz: '91054', bezug: {} }); window.__solo.speichern(); return window.__solo.fertig(); }, m);
    const pin = async () => { if (rolle !== 'PIN') return; await p.waitForSelector('#vgSperre input'); await p.fill('#vgSperre input', '739154'); await p.press('#vgSperre input', 'Enter'); await p.waitForFunction(() => document.getElementById('vgSperre').hidden, null, { timeout: 60000 }); };
    await auf(); ck(wo + 'erster Start: kein Knopf „Weitermachen“', !(await knopf()));
    if (rolle === 'Beratung') { await p.evaluate((x) => { document.getElementById('plCode').value = x; document.getElementById('plEinlesen').click(); }, Buffer.from(TL.gueltig).toString('base64url')); await p.waitForFunction(() => window.SoloProfi && window.SoloProfi.frei()); await p.evaluate(() => { const k = document.getElementById('beratungBtn'); if (k.getAttribute('aria-checked') !== 'true') k.click(); }); }
    await setze(620); if (rolle === 'PIN') await p.evaluate(() => window.__solo.pinSetzen('739154'));
    await p.evaluate(() => { location.hash = '#leistungen'; }); await p.waitForFunction(() => document.getElementById('app').getAttribute('data-ansicht') === 'leistungen'); await p.goBack(); await p.waitForFunction(() => document.getElementById('app').getAttribute('data-ansicht') !== 'leistungen'); ck(wo + 'Zurück: Eingaben bleiben', await miete() === '620');
    await p.reload(); await bereit(); await pin(); ck(wo + 'Neuladen: Eingaben bleiben', await miete() === '620', await miete());
    // testguete: ok Frist „in 3 Tagen“ muss zur echten Uhr des Browsers passen
    if (rolle === 'privat') await p.evaluate(() => { /* testguete: ok wie oben */ const d = new Date(Date.now() + 3 * 864e5).toISOString().slice(0, 10); window.SoloMehr.speicher.set('lotse.fristliste', JSON.stringify({ v: 1, e: [{ id: 'f1', art: 'eigen', titel: 'Unterlagen Jobcenter', basis: { fest: d }, neu: 1, quelle: 'hand' }] })); return window.__solo.fertig(); });
    await zu(); await auf(); await pin();
    const st = await p.evaluate(() => ({ karten: document.querySelectorAll('#cards .card').length, leistung: document.getElementById('naechst') && document.getElementById('naechst').textContent.trim(), ansicht: document.getElementById('app').getAttribute('data-ansicht'), n: window.__solo.vgListe().length }));
    ck(wo + 'neu geöffnet: Startseite, keine Angaben, kein Ergebnis', await miete() === '' && st.karten === 0 && !st.leistung && /^(start|sen)$/.test(st.ansicht), [await miete(), st]);
    if (rolle === 'Beratung') { ck(wo + 'Fallliste statt Knopf', !(await knopf()) && await p.isVisible('#bwStart')); } else {
      ck(wo + 'Knopf „Weitermachen“ sichtbar', await knopf() && (await p.isVisible('#startWeiter') || await p.isVisible('#pc-startWeiter')));
      if (rolle === 'privat') {
        for (const mal of [1, 2]) { // auch beim zweiten Öffnen am selben Tag
          await p.evaluate(() => { location.hash = '#ordner'; }); await p.waitForFunction(() => document.getElementById('app').getAttribute('data-ansicht') === 'ordner'); const o = await p.innerText('#v-ordner');
          ck(wo + 'Frist des vorigen Vorgangs steht in „Mein Ordner“ (' + mal + '. Öffnen)', /Unterlagen Jobcenter/.test(o) && !/Keine offene Frist/.test(o), o.slice(0, 400)); ck(wo + 'keine Zeile für den leeren Vorgang', (await p.locator('#setHaushalte .vg-zeile:not(.vg-plus)').count()) === 1);
          if (mal === 1) { await zu(); await auf(); }
        }
        await p.click('#or-fristen'); await p.waitForSelector('.fri-andere'); ck(wo + 'Fristen-Seite nennt sie mit „Ansehen“', /Unterlagen Jobcenter[\s\S]*Ansehen/.test(await p.innerText('#friListe'))); await zu(); await auf();
        await p.evaluate(() => document.getElementById('startWeiter').click()); ck(wo + 'Weitermachen: alles wieder da, ein Vorgang', await miete() === '620' && await p.evaluate(() => window.__solo.vgListe().length) === 1, await miete()); await zu(); await auf();
        // zwei leere Fenster: Eingabe im einen überlebt das Neuladen des anderen
        const q = await c.newPage(); await q.goto(url); await q.waitForFunction(() => window.__solo && document.getElementById('miete')); await p.waitForTimeout(2500); /* testguete: ok das erste Fenster zieht den neuen Stand nach */ await bereit(); await setze(777); await p.waitForTimeout(2500); // testguete: ok das zweite Fenster lädt sich selbst neu
        await bereit(); ck(wo + 'zwei Fenster: Eingabe geht nicht verloren', await p.evaluate(() => window.__solo.vgListe().some((v) => /777/.test(JSON.stringify(window.__solo.vgDaten(v.id))))));
        await p.evaluate(() => { location.hash = '#leistungen'; }); await p.evaluate(() => { location.hash = '#start'; }); await p.waitForFunction(() => document.getElementById('app').getAttribute('data-ansicht') === 'start'); ck(wo + 'nach neuen Eingaben kein toter Knopf', !(await knopf()));
        // Karte nennt den Vorgang der Frist, nicht den geöffneten; „Nur den geöffneten Vorgang löschen“ gibt es nicht, solange nichts eingegeben ist
        await q.close(); await p.waitForTimeout(2500); /* testguete: ok lädt sich nach dem Schließen des anderen Fensters neu */ await bereit(); await zu(); await auf();
        const kl = async () => { await p.evaluate(() => { location.hash = '#einst'; }); await p.waitForFunction(() => document.getElementById('app').getAttribute('data-ansicht') === 'einst'); return p.evaluate(() => [!!document.getElementById('clear2'), !!document.getElementById('vgAlle')]); };
        ck(wo + 'leer geöffnet: keine Zeile „Nur den geöffneten Vorgang löschen“, „Alles löschen“ bleibt', String(await kl()) === 'false,true', await kl());
        await setze(888); await p.evaluate(() => { location.hash = '#start'; }); await p.waitForFunction(() => document.getElementById('app').getAttribute('data-ansicht') === 'start'); ck(wo + 'mit Angaben: Löschzeile wieder da', String(await kl()) === 'true,true', await kl());
        await p.evaluate(() => { location.hash = '#ordner'; }); await p.waitForSelector('#vgBearb'); await p.click('#vgBearb'); const zeile = p.locator('#setHaushalte li.vg-offen'); await zeile.locator('.chip').first().click(); await zeile.locator('input').fill('Mama'); await zeile.locator('form button').click();
        await p.waitForFunction(() => /Mama/.test(document.getElementById('setHaushalte').innerText)); const kt = await p.innerText('#or-fristen'); ck(wo + 'Karte „Als Nächstes“ ordnet die Frist nicht dem geöffneten Vorgang zu', /Unterlagen Jobcenter/.test(kt) && !/Mama/.test(kt), kt);
        await c.close(); ck(wo + 'keine Skriptfehler', !err.length, err); continue;
      }
      await p.evaluate(() => document.getElementById('startWeiter').click()); ck(wo + 'Weitermachen: alles wieder da, ein Vorgang', await miete() === '620' && await p.evaluate(() => window.__solo.vgListe().length) === 1, await miete()); }
    ck(wo + 'keine Skriptfehler', !err.length, err); await c.close();
  }
  await b.close(); srv.close();
}
(async () => { await tresorTeil(); await browserTeil(); console.log(fehler ? '[frischer-start] ' + fehler + ' von ' + n + ' Prüfungen fehlgeschlagen' : '[frischer-start] alle ' + n + ' Prüfungen bestanden'); process.exit(fehler ? 1 : 0); })().catch((e) => { console.error(e); process.exit(1); });
