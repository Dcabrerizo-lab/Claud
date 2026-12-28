// Beratung am PC und am Handy, echter Browser (Liste vom 28.12.2026). Marken:
//  [ap-zurueck]  „← Zurück“ in Fristen, Pflege, Briefe eines Falls führt in den Fall: zum Reiter, aus dem man kam; nie auf die Fallliste.
//  [ap-geben]    „Mein Ordner“ in der Beratung hat „Für Klient zusammenstellen“; ohne Lizenz und in der Ansicht für Ratsuchende nicht.
//  [bw-status]   Fallliste: „Neu“ nur, solange nichts eingetragen ist; danach „In Arbeit“; mit Antrag dessen Stand.
//  [lpg-ueberall] Landespflegegeld (Bayern) steht unter „Meine Anträge“ auch bei einer Anschrift in einem anderen Land: Es zählt die Meldung am 31. Dezember.
// Aufruf (nach node scripts/build.js): node test/test-fall-wege-browser.js
/* global document, window */
'use strict';
const S = require('./pruefbibliothek/seiten.js'), LAGEN = require('./klick-lagen.js'); let n = 0, fehler = 0;
const ck = (t, ok, info) => { n++; if (!ok) { fehler++; console.log('FAIL ' + t + (info === undefined ? '' : ' -> ' + JSON.stringify(info))); } };
(async () => {
  const b = await S.starte();
  const lage = async (l, breite) => { const s = await S.sitzung(b, 'start', { breite, hoehe: 768 }); await LAGEN[l].bauen(s, S); if (LAGEN[l].danach) await LAGEN[l].danach(s); return s; };
  const reiter = (p, r) => p.waitForFunction((x) => { const e = document.querySelector('#apKopf [aria-current="page"]'); return !!e && e.id === 'apR-' + x && !window.Navigation.stand().warte; }, r, { timeout: 4000 }).then(() => true, () => false), wo = (p) => p.evaluate(() => [window.Navigation.pfad(), (document.querySelector('#apKopf [aria-current="page"]') || {}).id, window.__solo.aktiv()]);
  { const s = await lage('fall', 1366), p = s.page;
    for (const r of ['fristen', 'pflege', 'briefe']) for (const von of ['angaben', 'ergebnis', 'antraege', 'ordner']) for (const wie of ['Knopf', 'Browser']) {
      await p.click('#apR-' + von); await reiter(p, von); await p.click('#apR-' + r); await reiter(p, r); if (wie === 'Browser') await p.goBack(); else await p.locator('[data-nav-zurueck]').locator('visible=true').first().click();
      ck('[ap-zurueck] ' + von + ' → ' + r + ' → Zurück (' + wie + '): wieder ' + von + ', derselbe Fall', await reiter(p, von) && (await wo(p))[2] === 'Fall Mira', await wo(p)); }
    // kein Kreis: Fristen → Pflege → Zurück → Fristen → Zurück → Angaben
    await p.click('#apR-fristen'); await reiter(p, 'fristen'); await p.click('#apR-pflege'); await reiter(p, 'pflege'); await p.locator('[data-nav-zurueck]').locator('visible=true').first().click(); await reiter(p, 'fristen'); await p.locator('[data-nav-zurueck]').locator('visible=true').first().click(); ck('[ap-zurueck] zweimal Zurück: Angaben, kein Kreis', await reiter(p, 'angaben'), await wo(p));
    // Unterseite: erst eine Ebene hoch
    await p.click('#apR-briefe'); await reiter(p, 'briefe'); await p.evaluate(() => document.getElementById('brief-jc').click()); await p.waitForTimeout(300); /* testguete: ok kurze Pause nach echter Eingabe im Browser */ await p.goBack(); ck('[ap-zurueck] Unterseite eines Briefs: erst zur Übersicht der Briefe', await reiter(p, 'briefe') && (await wo(p))[0] === 'briefe', await wo(p));
    await p.click('#apR-ordner'); await reiter(p, 'ordner'); ck('[ap-geben] Reiter „Ordner und Weitergabe“: „Für Klient zusammenstellen“', await p.locator('#orKlient').isVisible()); await p.click('#orKlient'); ck('[ap-geben] öffnet das Blatt für den Klienten', await p.locator('#klientBlatt').waitFor({ state: 'visible', timeout: 4000 }).then(() => true, () => false)); await p.goBack(); ck('[ap-geben] Zurück: wieder im Ordner', await reiter(p, 'ordner'), await wo(p));
    ck('keine Skriptfehler', !s.fehler.length, s.fehler); await s.ctx.close(); }
  { const s = await S.sitzung(b, 'start', { breite: 1366, hoehe: 768 }), p = s.page; await S.geheZu(s, { hash: 'start', lizenz: true }); await p.evaluate(() => window.__solo.vgAnlegen('Fall Leer')); await p.waitForTimeout(300); /* testguete: ok kurze Pause nach echter Eingabe im Browser */
    const stand = () => p.evaluate(() => { document.querySelector('#appnav [data-ansicht="start"]').click(); return new Promise((ok) => setTimeout(() => ok((document.querySelector('#bwTab .bw-st') || {}).textContent), 400)); });
    ck('[bw-status] nichts eingetragen: „Neu“', (await stand()) === 'Neu', await stand());
    await p.evaluate(() => document.querySelector('#bwTab tbody button').click()); await p.waitForTimeout(400); /* testguete: ok kurze Pause nach echter Eingabe im Browser */
    await p.click('#apR-ordner'); await reiter(p, 'ordner'); await p.click('#orKlient'); ck('[ap-geben] auch ohne Check: ganzer Vorgang lässt sich mitgeben', await p.locator('#klientBlatt').waitFor({ state: 'visible', timeout: 4000 }).then(() => true, () => false)); await p.goBack();
    await p.click('#apR-ergebnis'); await p.fill('#miete', '500'); await p.locator('#miete').blur(); await p.waitForTimeout(500); /* testguete: ok kurze Pause nach echter Eingabe im Browser */ ck('[bw-status] erste Angabe im Check: „In Arbeit“', (await stand()) === 'In Arbeit', await stand()); await s.ctx.close(); }
  { const s = await lage('berater3', 1366), t = await s.page.evaluate(() => [...document.querySelectorAll('#bwTab tbody tr')].map((e) => e.innerText.replace(/\s+/g, ' '))); const z = (x) => t.find((y) => y.includes(x)) || ''; ck('[bw-status] mit Antrag: Stand des Antrags; ohne Angaben: „Neu“', /Abgeschickt/.test(z('Mira')) && / Neu/.test(z('Lena')), t); await s.ctx.close(); }
  for (const l of ['vorgaenge', 'klient']) { const s = await lage(l, 1366), p = s.page; await p.evaluate(() => document.querySelector('#appnav [data-ansicht="ordner"]').click()); await p.waitForFunction(() => document.getElementById('app').getAttribute('data-ansicht') === 'ordner'); ck('[ap-geben] ' + l + ': Knopf der Beratung nicht zu sehen', !(await p.locator('#orKlient').isVisible())); await s.ctx.close(); }
  for (const [land, plz] of [['BE', '10115'], ['BY', '90402']]) { const s = await S.sitzung(b, 'start', { breite: 390, hoehe: 768 }), p = s.page; await S.geheZu(s, { hash: 'start', speicher: { 'lotse.state': JSON.stringify({ s: { adults: 1, kids: 0, gebJahr: '1950', plz, bundesland: land, pflegegrad: '3', miete: '500', bezug: {} }, p: {}, e: true }) } });
    await p.evaluate(() => document.querySelector('#appnav [data-ansicht="ordner"]').click()); await p.evaluate(() => document.getElementById('or-antraege').click()); await p.waitForFunction(() => window.Navigation.pfad() === 'ordner/antraege'); const t = await p.evaluate(() => document.getElementById('ordnerAntraege') ? document.getElementById('ordnerAntraege').textContent : document.getElementById('v-ordner').textContent).then((x) => x.replace(/\u00ad/g, ''));
    ck('[lpg-ueberall] Meine Anträge, Anschrift in ' + land + ': Landespflegegeld steht da, mit „Bayern“', /Landespflegegeld \(Bayern\)/.test(t), t.slice(0, 200)); await s.ctx.close(); }
  await b.close(); console.log(fehler ? fehler + ' von ' + n + ' FEHLER [fall-wege]' : 'OK [fall-wege]: ' + n + ' Prüfungen'); process.exit(fehler ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
