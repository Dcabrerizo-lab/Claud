// Ergebnisseite mit Zeilen je Stufe im echten Browser (David 28.12.2026: „es muss alles berücksichtigen“). Inhalt je Haushalt und Sprache: test/test-anzeige.js [erg-inhalt].
//  - [erg-rueckweg] Zurück aus Antrag, Pflege-Erklärung, Höherstufung und Ergebnisblatt: dieselbe Zeile offen, derselbe Knopf an derselben Stelle (Handy und PC).
//  - [erg-zeile] Zeile ist ein Knopf mit Zustand (Tastatur), zugeklappt nur Name und Betrag, offen ganze Karte; Stufe für Vorleser; Drucken klappt alles auf und danach wieder zu.
//  - [genau-oben] Kann eine offene Frage die Einstufung ändern, steht der Satz mit „Genauer rechnen“ auch oben; sonst nur unter den Listen.
// Aufruf (nach node scripts/build.js): node test/test-ergebnis-zeilen.js
/* global document, window, innerHeight, innerWidth, scrollY */
'use strict';
const S = require('./pruefbibliothek/seiten.js'), LAGEN = require('./klick-lagen.js'); let fehler = 0, n = 0;
const ck = (t, ok, info) => { n++; if (!ok) { fehler++; console.log('FAIL ' + t, info === undefined ? '' : JSON.stringify(info)); } };
const RENTE = { adults: 1, kids: 0, kidsU6: 0, kids14: 0, young: 0, ek1Art: 'rente', ek1Brutto: '900', ek1Netto: '800', miete: '480', plz: '90402', vermoegen: '2000', gebJahr: '1950', bezug: {} };
const PFLEGE5 = { adults: 1, kids: 0, kidsU6: 0, kids14: 0, young: 0, ek1Art: 'rente', ek1Brutto: '1000', ek1Netto: '890', miete: '600', plz: '90402', vermoegen: '2000', gebJahr: '1945', pflegegrad: '5', bezug: {} };
const speicher = (s) => ({ 'lotse.state': JSON.stringify({ s, p: {}, e: true }) });
async function ergebnis(b, breite, hoehe, sp) {
  const s = await S.sitzung(b, 'start', { breite, hoehe }), p = s.page; s.fehlerListe = []; p.on('pageerror', (e) => s.fehlerListe.push(e.message));
  s.basis['lotse.checkWeg'] = 'schritt'; s.basis['CapacitorStorage.lotse.checkWeg'] = 'schritt'; await S.geheZu(s, { seite: 'x', hash: 'leistungen', speicher: sp || S.MIT_HH });
  await p.waitForFunction(() => document.querySelector('#cards article') || document.querySelector('#sfErgebnis')); const k = p.locator('#sfErgebnis').filter({ visible: true }); if (await k.count()) await k.first().click();
  await p.locator('#ergebnis').waitFor({ state: 'visible' }); return s;
}
const lage = (p, sel) => p.evaluate((x) => { const k = document.querySelector(x), a = k.closest('article'); return { top: Math.round(k.getBoundingClientRect().top), sicht: k.getClientRects().length > 0, auf: !a || a.querySelector('details.karte').open }; }, sel);
const hier = (p) => p.waitForFunction(() => { const a = document.getElementById('app'); return a.getAttribute('data-ansicht') === 'leistungen' && !a.classList.contains('pm'); });
(async () => {
  const b = await S.starte();
  for (const [breite, hoehe] of [[390, 844], [1366, 768]]) {
    const s = await ergebnis(b, breite, hoehe), p = s.page, T = breite + ': ';
    if (breite < 1000) { // Zeilen, Tastatur, Vorlesen, Drucken
      const z = await p.evaluate(() => { const d = document.querySelector('#c-wohngeld details.karte'), s0 = d.querySelector('summary'), da = (e) => !!e && e.checkVisibility(); return { auf: d.open, body: da(d.querySelector('.karte-antrag')), betrag: da(d.querySelector('.h2-b')), stelle: [...d.querySelectorAll('.h2-r')].some(da), pill: d.querySelector('.pill').textContent, hoch: s0.getBoundingClientRect().height, moegl: document.getElementById('gr-vielleicht').open }; });
      ck('[erg-zeile] zugeklappt nur Name und Betrag, Stufe zum Vorlesen, mindestens 44 px, „Möglich“ zu', !z.auf && !z.body && z.betrag && !z.stelle && /Wahrscheinlich/.test(z.pill) && z.hoch >= 44 && !z.moegl, z);
      await p.focus('#c-wohngeld summary'); await p.keyboard.press('Enter');
      const o = await p.evaluate(() => { const d = document.querySelector('#c-wohngeld details.karte'), da = (e) => !!e && e.checkVisibility(); return { auf: d.open, knopf: da(d.querySelector('.karte-antrag .btn')), stelle: [...d.querySelectorAll('.h2-r')].some(da), fuss: da(d.querySelector('.karte-stelle')) }; });
      ck('[erg-zeile] Eingabetaste klappt auf: Knopf, Stelle, ganze Zeile', o.auf && o.knopf && o.stelle && o.fuss, o);
      await p.keyboard.press('Enter'); ck('[erg-zeile] Eingabetaste klappt wieder zu', !(await p.evaluate(() => document.querySelector('#c-wohngeld details.karte').open)));
      const druck = await p.evaluate(() => { const zu = () => document.querySelectorAll('#cards .erg-gruppe:not([open]), #cards .erg-liste details:not([open]), #wege details:not([open])').length, v = zu(); window.dispatchEvent(new window.Event('beforeprint')); const w = zu(); window.dispatchEvent(new window.Event('afterprint')); return [v, w, zu()]; });
      ck('[erg-zeile] Drucken: alles auf, danach wieder wie vorher', druck[0] > 5 && druck[1] === 0 && druck[2] === druck[0], druck);
    }
    if (breite > 1000) { // PC: Liste links in Gruppen, „Möglich“ zum Aufklappen, Pfeiltasten nur durch sichtbare Zeilen
      const auf = () => p.evaluate(() => document.getElementById('pcG-vielleicht').open); ck('[erg-zeile] PC: „Möglich (7)“ links zugeklappt mit Zahl', !(await auf()) && /\(7\)/.test(await p.textContent('#pcG-vielleicht > summary')));
      await p.focus('#pcE-wbs'); await p.keyboard.press('ArrowDown'); ck('[erg-zeile] PC: Pfeiltaste springt nicht in die zugeklappte Gruppe', await p.evaluate(() => document.activeElement.id === 'pcE-wbs'));
      await p.click('#pcG-vielleicht > summary'); await p.click('#pcE-hlu'); await p.waitForFunction(() => document.getElementById('pcE-hlu').getAttribute('aria-current') === 'true'); ck('[erg-zeile] PC: mögliche Hilfe gewählt, Gruppe bleibt offen, rechts nur diese Karte', (await auf()) && await p.evaluate(() => [...document.querySelectorAll('#cards .erg-h + .erg-liste article, #gr-vielleicht article')].filter((e) => e.getClientRects().length).map((e) => e.id).join() === 'c-hlu'));
    }
    for (const [name, id, sel] of [['Antrag', 'hlu', '#c-hlu .karte-antrag .btn'], ['Pflege-Erklärung', 'pflege', '#c-pflege .pi-link'], ['Höherstufung', 'pflege', '#c-pflege .pa-karte-knopf .btn'], ['Ergebnisblatt', 'wbs', '#ebOpen']]) {
      await p.evaluate((i) => { const a = document.getElementById('c-' + i), g = a.closest('details'); if (innerWidth < 1000) { if (g) g.open = true; a.querySelector('details.karte').open = true; return; } const k = document.getElementById('pcE-' + i), d = k.closest('details'); if (d) d.open = true; k.click(); }, id);
      await p.locator(sel).first().scrollIntoViewIfNeeded(); await p.locator(sel).first().waitFor({ state: 'visible' }); const vor = await lage(p, sel); await p.locator(sel).first().click();
      await p.waitForFunction(() => { const a = document.getElementById('app'); return a.getAttribute('data-ansicht') !== 'leistungen' || a.classList.contains('pm'); }); await p.goBack(); await hier(p);
      const gut = await p.waitForFunction(([x, t]) => { const k = document.querySelector(x); return k && k.getClientRects().length && Math.abs(k.getBoundingClientRect().top - t) < 40; }, [sel, vor.top], { timeout: 4000 }).then(() => true, () => false), nach = await lage(p, sel);
      ck('[erg-rueckweg] ' + T + name + ': dieselbe Zeile offen, Knopf an derselben Stelle', gut && nach.sicht && nach.auf, { vor, nach });
    }
    // Rollt jemand gleich nach dem Zurück selbst (Rollbalken, Finger), zieht SoLo die Seite nicht wieder weg (Fund 28.12.2026: zwei Lösungen für „gleiche Stelle“ arbeiteten gegeneinander)
    await p.locator('#ebOpen').scrollIntoViewIfNeeded(); await p.click('#ebOpen'); await p.waitForFunction(() => document.getElementById('app').classList.contains('pm')); await p.goBack(); await hier(p);
    const eigen = await p.evaluate(() => new Promise((ok) => setTimeout(() => { window.scrollTo(0, 40); setTimeout(() => ok(scrollY), 600); }, 90))); ck('[erg-rueckweg] ' + T + 'eigenes Rollen direkt danach bleibt', eigen === 40, eigen);
    // Gegenprobe: über die Startseite zurück beginnt das Ergebnis oben
    await p.evaluate(() => document.querySelector('#appnav [data-ansicht="start"]').click()); await p.waitForFunction(() => document.getElementById('app').getAttribute('data-ansicht') === 'start'); await p.evaluate(() => document.getElementById('goLeistungen').click()); await hier(p);
    ck('[erg-rueckweg] ' + T + 'Gegenprobe: vom Start kommend beginnt die Seite oben', await p.evaluate(() => scrollY < innerHeight / 2));
    ck(T + 'keine Skriptfehler', !s.fehlerListe.length, s.fehlerListe); await s.ctx.close();
  }
  const genau = (p) => p.evaluate(() => ({ oben: !document.getElementById('genauOben').hidden, unten: !document.getElementById('ergGenau').hidden, vorKarten: !!(document.getElementById('genauOben').compareDocumentPosition(document.getElementById('cards')) & 4) }));
  { const s = await ergebnis(b, 390, 844, speicher(RENTE)), g = await genau(s.page); ck('[genau-oben] Frage kann die Einstufung ändern: Satz oben und Kasten unten', g.oben && g.unten && g.vorKarten, g);
    await s.page.click('#sfGenauOben'); ck('[genau-oben] „Genauer rechnen“ oben führt zur Frage', await s.page.evaluate(() => document.getElementById('app').classList.contains('sf-frage') && !!document.getElementById('sfFrage')));
    await s.ctx.close(); }
  { const s = await ergebnis(b, 390, 844), g = await genau(s.page); ck('[genau-oben] Gegenprobe: Frage ändert nur Beträge, dann nur der Kasten unten', !g.oben && g.unten, g); await s.ctx.close(); }
  { const s = await ergebnis(b, 390, 844, speicher(PFLEGE5)), x = await s.page.evaluate(() => ({ h: document.querySelector('#h-naechst').textContent, z: document.querySelector('#c-pflege .h2-b').textContent })); ck('[erg-zeile] Höheres Pflegegeld in der Zeile: oben kein „Am meisten bringt dir“ mit kleinerem Betrag', /990/.test(x.z) && !/Am meisten/.test(x.h), x); await s.ctx.close(); }
  // Quer in einen anderen Bereich (Meine Anträge → Antragsmappe) und zurück: gleiche Stelle; über das Menü beginnt die Seite oben (Fund 28.12.2026)
  for (const wie of ['Browser', 'Knopf']) {
    const s = await S.sitzung(b, 'start', { breite: 390 }), p = s.page; await LAGEN.berater3.bauen(s, S);
    const auf = async () => { await p.evaluate(() => document.querySelector('#appnav [data-ansicht=ordner]').click()); await p.locator('#or-antraege').click(); await p.waitForFunction(() => window.Navigation.pfad() === 'ordner/antraege'); };
    await auf(); const k = p.locator('button:has-text("Zur Antragsmappe")').locator('visible=true').nth(1); await k.evaluate((e) => e.scrollIntoView({ block: 'center' }));
    const vor = await p.evaluate(() => scrollY); await k.click(); await p.waitForFunction(() => document.getElementById('app').classList.contains('pm'));
    if (wie === 'Browser') await p.goBack(); else await p.evaluate(() => window.__fvZurueck());
    const da = await p.waitForFunction((y) => window.Navigation.pfad() === 'ordner/antraege' && Math.abs(scrollY - y) < 5, vor, { timeout: 4000 }).then(() => true, () => false);
    ck('[erg-rueckweg] Meine Anträge → Antragsmappe → Zurück (' + wie + '): gleiche Stelle', vor > 100 && da, { vor, nach: await p.evaluate(() => scrollY) });
    await p.evaluate(() => document.querySelector('#appnav [data-ansicht="start"]').click()); await auf(); await p.evaluate(() => new Promise((ok) => setTimeout(ok, 500)));
    ck('[erg-rueckweg] Gegenprobe (' + wie + '): über das Menü beginnt Meine Anträge oben', await p.evaluate(() => scrollY) < 100); await s.ctx.close();
  }
  await b.close(); console.log(fehler ? fehler + ' FEHLER' : 'OK: ' + n + ' Prüfungen der Ergebniszeilen'); process.exit(fehler ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
