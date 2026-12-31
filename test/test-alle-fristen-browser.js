// „Alle Fristen“ im Menü (David 28.12.2026), echter Browser, Marke [alle-fristen]:
//  - Ratsuchende, Handy und PC: Mein Ordner → Fristen mit allen eigenen Vorgängen; ohne Frist ein verständlicher Satz; „Zurück“ führt dorthin, woher man kam (Knopf und Browser).
//  - Ansicht für Ratsuchende auf dem Gerät der Beratung: nie Name, Titel oder Datum eines anderen Falls.
//  - Beratung, Handy und PC: Fallliste nur mit Frist; ohne Frist ein verständlicher Satz.
// Aufruf (nach node scripts/build.js): node test/test-alle-fristen-browser.js
/* global document, window, scrollY */
'use strict';
const S = require('./pruefbibliothek/seiten.js'), LAGEN = require('./klick-lagen.js'); let n = 0, fehler = 0;
const ck = (t, ok, info) => { n++; if (!ok) { fehler++; console.log('FAIL [alle-fristen] ' + t + (info === undefined ? '' : ' -> ' + JSON.stringify(info))); } };
(async () => {
  const b = await S.starte();
  const lage = async (l, breite) => { const s = await S.sitzung(b, 'start', { breite, hoehe: 768 }); await LAGEN[l].bauen(s, S); if (LAGEN[l].danach) await LAGEN[l].danach(s); return s; };
  const menue = async (p) => { if (!(await p.locator('#navFristen').isVisible())) await p.click('#mnKnopf'); await p.click('#navFristen'); };
  const pfad = (p, x) => p.waitForFunction((y) => window.Navigation.pfad() === y && !window.Navigation.stand().warte, x, { timeout: 5000 }).then(() => true, () => false), ist = (p) => p.evaluate(() => window.Navigation.pfad());
  const text = (p, id) => p.evaluate((x) => { const e = document.getElementById(x); return e && e.getClientRects().length ? e.innerText : ''; }, id);
  const zurueck = (p, wie) => (wie === 'Browser' ? p.goBack() : p.locator('#ordnerFristen [data-nav-zurueck]').click());
  for (const breite of [390, 1366]) {
    { const s = await lage('leer', breite), p = s.page; await menue(p); ck(breite + ': ohne Frist: Seite Fristen', await pfad(p, 'ordner/fristen'), await ist(p)); ck(breite + ': ohne Frist ein klarer Satz', /Kein offener Termin/.test(await text(p, 'ordnerFristen')));
      ck(breite + ': Menüpunkt heißt für Ratsuchende „Alle Termine“ (29.12.2026)', (await p.evaluate(() => document.getElementById('navFristen').textContent.trim())) === 'Alle Termine'); await zurueck(p, 'Knopf'); ck(breite + ': Zurück zur Startseite', await pfad(p, 'start'), await ist(p)); await s.ctx.close(); }
    for (const wie of ['Knopf', 'Browser']) {
      const s = await lage('vorgaenge', breite), p = s.page, wo = breite + ' ' + wie + ': '; await menue(p); await pfad(p, 'ordner/fristen'); const t = await text(p, 'ordnerFristen');
      ck(wo + 'Fristen aller eigenen Vorgänge, mit Namen', /Widerspruch Pflegekasse/.test(t) && /Mama/.test(t) && /Unterlagen Wohngeld/.test(t), t.slice(0, 300)); await zurueck(p, wie); ck(wo + 'zurück zur Startseite', await pfad(p, 'start'), await ist(p));
      // aus einer gerollten Seite: gleiche Stelle
      await p.evaluate(() => document.getElementById('goLeistungen').click()); await p.waitForFunction(() => document.getElementById('app').getAttribute('data-ansicht') === 'leistungen'); await p.waitForTimeout(400); const von = await ist(p); /* testguete: ok kurze Pause nach echter Eingabe im Browser */
      await p.click('#mnKnopf'); await p.evaluate(() => window.scrollTo(0, 300)); const y = await p.evaluate(() => scrollY); await p.evaluate(() => document.getElementById('navFristen').click()); await pfad(p, 'ordner/fristen'); await zurueck(p, wie);
      ck(wo + 'zurück in den Check, gleiche Stelle', await pfad(p, von) && await p.waitForFunction((z) => Math.abs(scrollY - z) < 40, y, { timeout: 3000 }).then(() => true, () => false), [von, await ist(p), y, await p.evaluate(() => scrollY)]);
      // aus einer Unterseite von „Mein Ordner“
      await p.evaluate(() => document.querySelector('#appnav [data-ansicht="ordner"]').click()); await p.evaluate(() => document.getElementById('or-antraege').click()); await pfad(p, 'ordner/antraege'); await menue(p); await pfad(p, 'ordner/fristen'); await zurueck(p, wie); ck(wo + 'zurück zu „Meine Anträge“', await pfad(p, 'ordner/antraege'), await ist(p));
      // anderen Vorgang geöffnet: nie zurück in eine Seite des vorigen
      await menue(p); await pfad(p, 'ordner/fristen'); await p.locator('.fri-andere button').first().click(); await p.waitForFunction(() => window.__solo.aktiv() === 'Mama'); await zurueck(p, wie); ck(wo + 'anderer Vorgang geöffnet: Zurück nur nach „Mein Ordner“', await pfad(p, 'ordner') && await p.evaluate(() => window.__solo.aktiv()) === 'Mama', await ist(p));
      ck(wo + 'keine Skriptfehler', !s.fehler.length, s.fehler); await s.ctx.close();
    }
    { // mitten im Antrag: zurück auf dieselbe Seite des Antrags
      const s = await lage('antrag', breite), p = s.page; await p.evaluate(() => window.AntragswegApp.oeffnen('wohngeld')); await p.waitForFunction(() => window.AntragswegApp.offenId() === 'wohngeld' && document.querySelector('#aw .aw h2')); await p.waitForTimeout(400); const h = await p.evaluate(() => document.querySelector('#aw .aw h2').textContent); /* testguete: ok kurze Pause nach echter Eingabe im Browser */
      await menue(p); ck(breite + ': aus dem Antrag zu den Fristen', await pfad(p, 'ordner/fristen'), await ist(p)); await zurueck(p, 'Knopf'); ck(breite + ': zurück auf dieselbe Seite im Antrag', await p.waitForFunction((x) => window.AntragswegApp.offenId() === 'wohngeld' && (document.querySelector('#aw .aw h2') || {}).textContent === x, h, { timeout: 5000 }).then(() => true, () => false), h); await s.ctx.close(); }
    { // Beratung: drei Fälle, zwei mit Frist
      const s = await lage('berater3', breite), p = s.page; await menue(p); await p.waitForSelector('#bwFilter'); const t = await text(p, 'bwStart'); ck(breite + ' Beratung: nur Fälle mit offener Frist', /Fall Mira/.test(t) && /Fall Okan/.test(t) && !/Fall Lena/.test(t), t.slice(0, 400));
      await p.evaluate(() => document.querySelector('#bwTab tbody button').click()); await p.waitForTimeout(300); await p.evaluate(() => { window.location.hash = '#leistungen'; }); await p.waitForFunction(() => document.getElementById('app').getAttribute('data-ansicht') === 'leistungen'); /* testguete: ok kurze Pause nach echter Eingabe im Browser */ await menue(p); ck(breite + ' Beratung, aus dem Check eines Falls: ebenso die Fallliste', await p.waitForSelector('#bwFilter', { timeout: 4000 }).then(() => true, () => false) && (await ist(p)) === 'start', await ist(p)); await s.ctx.close(); }
    { const s = await S.sitzung(b, 'start', { breite, hoehe: 768 }), p = s.page; await S.geheZu(s, { hash: 'start', lizenz: true }); await p.evaluate(() => window.__solo.vgAnlegen('Fall ohne Frist')); await p.waitForTimeout(300); /* testguete: ok kurze Pause nach echter Eingabe im Browser */ await menue(p); await p.waitForSelector('#bwFilter'); const t = await text(p, 'bwStart'); ck(breite + ' Beratung ohne Frist: klarer Satz', /Kein Fall hat eine offene Frist\./.test(t) && !/„“/.test(t), t.slice(0, 300)); await s.ctx.close(); }
  }
  { // Ansicht für Ratsuchende: drei Fälle auf dem Gerät, gezeigt wird Fall Mira
    const s = await S.sitzung(b, 'start', { breite: 1366, hoehe: 768 }), p = s.page; await LAGEN.berater3.bauen(s, S); await p.evaluate(() => window.__solo.fertig());
    ck('Vorbedingung: drei Fälle auf dem Gerät', /Fall Okan/.test(await text(p, 'bwStart')) && /Fall Lena/.test(await text(p, 'bwStart')));
    const alles = await p.evaluate(() => Object.assign({}, window.localStorage)); await S.geheZu(s, { hash: 'start', speicher: Object.assign(alles, { 'lotse.rsAnsicht': '1' }) });
    const ja = await p.waitForFunction(() => document.documentElement.classList.contains('rs-ansicht'), null, { timeout: 4000 }).then(() => true, () => false); ck('Ansicht für Ratsuchende an, Fall Mira', ja && (await p.evaluate(() => window.__solo.aktiv())) === 'Fall Mira');
    if (ja) for (const [breite, hoehe] of [[1366, 768], [390, 844]]) { await p.setViewportSize({ width: breite, height: hoehe }); await menue(p); await pfad(p, 'ordner/fristen'); const t = await p.evaluate(() => document.body.innerText); ck('Klient ' + breite + ': eigene Frist ja, andere Fälle nie', /Unterlagen Wohngeld/.test(t) && !/Okan|Lena|Widerspruch Jobcenter/.test(t), t.slice(0, 500)); await zurueck(p, 'Knopf'); ck('Klient ' + breite + ': danach nichts von anderen Fällen', !/Okan|Lena|Widerspruch Jobcenter/.test(await p.evaluate(() => document.body.innerText))); }
    await s.ctx.close(); }
  await b.close(); console.log(fehler ? fehler + ' von ' + n + ' FEHLER [alle-fristen]' : 'OK [alle-fristen]: ' + n + ' Prüfungen'); process.exit(fehler ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
