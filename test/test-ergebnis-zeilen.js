// Ergebnisseite mit Zeilen je Stufe im echten Browser (David 28.12.2026: „es muss alles berücksichtigen“). Inhalt je Haushalt und Sprache: test/test-anzeige.js [erg-inhalt].
//  - [erg-rueckweg] Zurück aus Antrag, Pflege-Erklärung, Höherstufung und Ergebnisblatt: dieselbe Zeile offen, derselbe Knopf an derselben Stelle (Handy und PC).
//  - [erg-zeile] Zeile ist ein Knopf mit Zustand (Tastatur), zugeklappt nur Name und Betrag, offen ganze Karte; Stufe für Vorleser; Drucken klappt alles auf und danach wieder zu.
//  - [genau-oben] Kann eine offene Frage die Einstufung ändern, steht der Satz mit „Genauer rechnen“ auch oben; sonst nur unter den Listen.
//  - [betrag-ueberall] In allen 13 Sprachen und bei 320, 390 und 1280 px steht jeder Betrag sichtbar in der Zeile, in der Liste am PC und auf der Karte, überall derselbe; keiner fällt wegen seiner Länge weg
//    (bis 28.12.2026 ließ src/pc-ansicht.js Beträge ab 32 Zeichen still weg: Arabisch, Paschtu, Somali).
// Aufruf (nach node scripts/build.js): node test/test-ergebnis-zeilen.js
/* global document, window, innerHeight, innerWidth, scrollY */
'use strict';
const S = require('./pruefbibliothek/seiten.js'), LAGEN = require('./klick-lagen.js'); let fehler = 0, n = 0;
const ck = (t, ok, info) => { n++; if (!ok) { fehler++; console.log('FAIL ' + t, info === undefined ? '' : JSON.stringify(info)); } };
const RENTE = { adults: 1, kids: 0, kidsU6: 0, kids14: 0, young: 0, ek1Art: 'rente', ek1Brutto: '900', ek1Netto: '800', miete: '480', plz: '90402', vermoegen: '2000', gebJahr: '1950', bezug: {} };
const PFLEGE5 = { adults: 1, kids: 0, kidsU6: 0, kids14: 0, young: 0, ek1Art: 'rente', ek1Brutto: '1000', ek1Netto: '890', miete: '600', plz: '90402', vermoegen: '2000', gebJahr: '1945', pflegegrad: '5', bezug: {} };
const ZU = { adults: 2, kids: 2, kidsU6: 0, kids14: 0, young: 0, ek1Art: 'lohn', ek1Brutto: '4200', ek1Netto: '3024', ek2Art: 'ohne', miete: '900', plz: '90402', vermoegen: '2000', gebJahr: '1988', pflegegrad: '2', bezug: {} };
const VORBEHALT = { adults: 1, kids: 4, kidsU6: 1, kids14: 0, young: 0, ek1Art: 'lohn', ek1Brutto: '750', ek1Netto: '560', miete: '1500', plz: '90402', vermoegen: '0', gebJahr: '1988', unterhalt: '300', bezug: {} };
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
      const z = await p.evaluate(() => { const d = document.querySelector('#c-wohngeld details.karte'), s0 = d.querySelector('summary'), da = (e) => !!e && e.checkVisibility(); return { auf: d.open, body: da(d.querySelector('.karte-antrag')), betrag: da(d.querySelector('.h2-b')), stelle: [...d.querySelectorAll('.h2-r')].some(da), pill: d.querySelector('.pill').textContent, hoch: s0.getBoundingClientRect().height, moegl: document.getElementById('gr-vielleicht').open, vorn: document.querySelectorAll('#gr-genannt > article').length }; });
      ck('[erg-zeile] zugeklappt nur Name und Betrag, Stufe zum Vorlesen, mindestens 44 px; von „Möglich“ nur die oben genannten Hilfen offen, der Rest zu', !z.auf && !z.body && z.betrag && !z.stelle && /Wahrscheinlich/.test(z.pill) && z.hoch >= 44 && !z.moegl && z.vorn > 0 && z.vorn < 7, z);
      await p.focus('#c-wohngeld summary'); await p.keyboard.press('Enter');
      const o = await p.evaluate(() => { const d = document.querySelector('#c-wohngeld details.karte'), da = (e) => !!e && e.checkVisibility(); return { auf: d.open, knopf: da(d.querySelector('.karte-antrag .btn')), stelle: [...d.querySelectorAll('.h2-r')].some(da), fuss: da(d.querySelector('.karte-stelle')) }; });
      ck('[erg-zeile] Eingabetaste klappt auf: Knopf, Stelle, ganze Zeile', o.auf && o.knopf && o.stelle && o.fuss, o);
      await p.keyboard.press('Enter'); ck('[erg-zeile] Eingabetaste klappt wieder zu', !(await p.evaluate(() => document.querySelector('#c-wohngeld details.karte').open)));
      const druck = await p.evaluate(() => { const zu = () => document.querySelectorAll('#cards .erg-gruppe:not([open]), #cards .erg-liste details:not([open]), #wege details:not([open])').length, v = zu(); window.dispatchEvent(new window.Event('beforeprint')); const w = zu(); window.dispatchEvent(new window.Event('afterprint')); return [v, w, zu()]; });
      ck('[erg-zeile] Drucken: alles auf, danach wieder wie vorher', druck[0] > 5 && druck[1] === 0 && druck[2] === druck[0], druck);
    }
    if (breite > 1000) { // PC: Liste links in Gruppen, „Möglich“ zum Aufklappen, Pfeiltasten nur durch sichtbare Zeilen
      const auf = () => p.evaluate(() => document.getElementById('pcG-vielleicht').open); ck('[erg-zeile] PC: „Möglich (7)“ links mit den genannten Hilfen, der Rest zugeklappt mit Zahl', !(await auf()) && await p.evaluate(() => { const h = [...document.querySelectorAll('#pcErg h3.pc-gr')].find((e) => /^Möglich \(7\)/.test(e.textContent)), v = h ? h.nextElementSibling.children.length : 0, m = /\((\d+)\)/.exec(document.querySelector('#pcG-vielleicht > summary').textContent); return v > 0 && v + Number(m[1]) === 7; })); await p.click('#pcG-vielleicht > summary');
      await p.click('#pcE-hlu'); await p.waitForFunction(() => document.getElementById('pcE-hlu').getAttribute('aria-current') === 'true'); ck('[erg-zeile] PC: mögliche Hilfe gewählt, Gruppe bleibt offen, rechts nur diese Karte', (await auf()) && await p.evaluate(() => [...document.querySelectorAll('#cards .erg-h + .erg-liste article, #gr-vielleicht article')].filter((e) => e.getClientRects().length).map((e) => e.id).join() === 'c-hlu'));
    }
    for (const [name, id, sel] of [['Antrag', 'hlu', '#c-hlu .karte-antrag .btn'], ['Pflege-Erklärung', 'pflege', '#c-pflege .pi-link'], ['Höherstufung', 'pflege', '#c-pflege .pa-karte-knopf .btn'], ['Ergebnisblatt', 'wbs', '#ebOpen']]) {
      await p.evaluate((i) => { const a = document.getElementById('c-' + i), g = a.closest('details'); if (innerWidth < 1000) { if (g) g.open = true; a.querySelector('details.karte').open = true; return; } const k = document.getElementById('pcE-' + i), d = k.closest('details'); if (d) d.open = true; k.click(); }, id);
      await p.waitForTimeout(400); // testguete: ok der vorige Rückweg stellt die Seite bis zu 300 ms lang her (src/navigation.js stelle)
      await p.locator(sel).first().scrollIntoViewIfNeeded(); await p.locator(sel).first().waitFor({ state: 'visible' }); const vor = await lage(p, sel), eintrag = await p.evaluate(() => JSON.stringify(window.history.state)); await p.locator(sel).first().click();
      await p.waitForFunction(() => { const a = document.getElementById('app'); return a.getAttribute('data-ansicht') !== 'leistungen' || a.classList.contains('pm'); }); await p.waitForFunction((x) => JSON.stringify(window.history.state) !== x, eintrag); /* „Zurück“ erst, wenn SoLo den Schritt vermerkt hat (gleich nach dem Öffnen) */ await p.goBack(); await hier(p);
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
  { const s = await ergebnis(b, 1280, 900), p = s.page, LANGS = await p.evaluate(() => [...document.getElementById('lang').options].map((o) => o.value)); ck('[betrag-ueberall] 13 Sprachen', LANGS.length === 13, LANGS);
    const zahlen = (x) => (x.replace(/[\u0660-\u0669]/g, (z) => z.charCodeAt(0) - 0x660).replace(/[\u06f0-\u06f9]/g, (z) => z.charCodeAt(0) - 0x6f0).match(/\d[\d.,\s\u00a0\u202f]*/g) || []).map((y) => y.replace(/\D/g, '')).join('-'); let soll = null, laengster = 0;
    for (const l of ['de'].concat(LANGS.filter((x) => x !== 'de'))) {
      await p.setViewportSize({ width: 1280, height: 900 }); await p.evaluate((x) => { const e = document.getElementById('lang'); e.value = x; e.dispatchEvent(new window.Event('change', { bubbles: true })); }, l); await p.waitForFunction((x) => document.documentElement.lang === x, l);
      for (const w of [1280, 390, 320]) {
        await p.setViewportSize({ width: w, height: 900 }); await p.waitForFunction((pc) => document.getElementById('app').classList.contains('pc-liste-an') === pc && (!pc || document.querySelector('#pcErg .pc-hilfe')), w > 1000); await p.evaluate(() => document.querySelectorAll('#gr-vielleicht, #pcG-vielleicht').forEach((d) => { d.open = true; }));
        const z = await p.evaluate((pc) => { const T = (e) => (e ? e.textContent.replace(/[\u00ad\u200b]/g, '').replace(/\s+/g, ' ').trim() : ''), da = (e) => { if (!e || !e.checkVisibility()) return false; const r = e.getBoundingClientRect(), k = (e.closest('.pc-hilfe') || e.closest('summary') || e).getBoundingClientRect(); return r.width > 5 && r.left >= Math.max(-1, k.left - 1) && r.right <= Math.min(window.innerWidth, k.right) + 1; };
          return [...document.querySelectorAll('.erg-h + .erg-liste > article, #gr-vielleicht article')].map((a) => { const h = a.querySelector('.h2-b'), k = document.getElementById('pcE-' + a.id.slice(2)), li = k && k.querySelector('.pc-hilfe-b'); return { id: a.id, karte: T(h), liste: pc ? T(li) : null, da: !h || (pc ? da(li) : da(h)) }; }); }, w > 1000);
        const falsch = z.filter((x) => !x.da || (w > 1000 && x.karte !== x.liste)); ck('[betrag-ueberall] ' + l + ' ' + w + ' px: jeder Betrag sichtbar und gleich', !falsch.length, falsch); laengster = Math.max(laengster, ...z.map((x) => x.karte.length));
        const jetzt = z.map((x) => x.id + ':' + zahlen(x.karte)).join(' '); if (!soll) soll = jetzt; ck('[betrag-ueberall] ' + l + ' ' + w + ' px: dieselben Zahlen wie auf Deutsch', jetzt === soll && /\d/.test(jetzt), [jetzt, soll]);
      }
    }
    ck('[betrag-ueberall] Vorbedingung: ein Betrag länger als 32 Zeichen kam vor', laengster > 32, laengster); ck('[betrag-ueberall] keine Skriptfehler', !s.fehlerListe.length, s.fehlerListe); await s.ctx.close(); }
  const genau = (p) => p.evaluate(() => ({ oben: !document.getElementById('genauOben').hidden, unten: !document.getElementById('ergGenau').hidden, vorKarten: !!(document.getElementById('genauOben').compareDocumentPosition(document.getElementById('cards')) & 4) }));
  { const s = await ergebnis(b, 390, 844, speicher(RENTE)), g = await genau(s.page); ck('[genau-oben] Frage kann die Einstufung ändern: Satz oben und Kasten unten', g.oben && g.unten && g.vorKarten, g);
    await s.page.click('#sfGenauOben'); ck('[genau-oben] „Genauer rechnen“ oben führt zur Frage', await s.page.evaluate(() => document.getElementById('app').classList.contains('sf-frage') && !!document.getElementById('sfFrage')));
    await s.ctx.close(); }
  { const s = await ergebnis(b, 390, 844), g = await genau(s.page); ck('[genau-oben] Gegenprobe: Frage ändert nur Beträge, dann nur der Kasten unten', !g.oben && g.unten, g); await s.ctx.close(); }
  { const s = await ergebnis(b, 390, 844, speicher(PFLEGE5)), x = await s.page.evaluate(() => ({ h: document.querySelector('#h-naechst').textContent, z: document.querySelector('#c-pflege .h2-b').textContent })); ck('[erg-zeile] Höheres Pflegegeld in der Zeile: oben kein „Am meisten bringt dir“ mit kleinerem Betrag', /990/.test(x.z) && !/Am meisten/.test(x.h), x); await s.ctx.close(); }
  // Gegenprobe: oben ist keine mögliche Hilfe genannt, dann ist „Möglich“ zugeklappt (Handy und PC)
  for (const breite of [390, 1366]) { const s = await ergebnis(b, breite, 844, speicher(ZU)), p = s.page, pc = breite > 1000, g = pc ? '#pcG-vielleicht' : '#gr-vielleicht', auf = () => p.evaluate((x) => document.querySelector(x).open, g);
    ck('[erg-zeile] ' + breite + ': „Möglich“ zugeklappt mit Zahl', !(await auf()) && /\(\d+\)/.test(await p.textContent(g + ' > summary')));
    if (pc) { const l = '.pc-hilfen:not(details *) > li:last-child > .pc-hilfe'; await p.focus(l); await p.keyboard.press('ArrowDown'); ck('[erg-zeile] PC: Pfeiltaste springt nicht in die zugeklappte Gruppe', await p.evaluate((x) => document.activeElement === document.querySelector(x), l)); }
    await p.click(g + ' > summary'); ck('[erg-zeile] ' + breite + ': „Möglich“ geht auf', await auf()); await s.ctx.close(); }
  // Vorbehalt schon in der zugeklappten Zeile, und im Kasten oben kein kleinerer Betrag als darunter; offener Unterhalt oben mit Knopf (Prüfer 28.12.2026)
  { const s = await ergebnis(b, 390, 844, speicher(VORBEHALT)), x = await s.page.evaluate(() => { const da = (e) => !!e && e.checkVisibility() && e.getBoundingClientRect().height > 5, k = document.querySelector('#c-kiz'); return { zu: !k.querySelector('details.karte').open, liste: !!k.closest('#gr-genannt, details[open]'), da: da(k.querySelector('.h2-g')), t: (k.querySelector('.h2-g') || {}).textContent, breit: document.documentElement.scrollWidth <= innerWidth }; }); ck('[erg-zeile] „Einkommen eher zu niedrig“ steht schon in der zugeklappten Zeile', x.zu && x.liste && x.da && x.breit && /zu niedrig/.test(x.t), x); await s.ctx.close(); }
  { const s = await ergebnis(b, 390, 844, speicher(Object.assign({}, VORBEHALT, { kids: 1, ek1Brutto: '2000', ek1Netto: '1500', miete: '700', unterhalt: '' }))), p = s.page, x = await p.evaluate(() => { const z = document.querySelector('#naechstUnterhalt'), k = z && z.querySelector('button'); return { t: z && z.textContent, hoch: k && k.getBoundingClientRect().height, haupt: !!document.querySelector('#naechst .btn') }; }); ck('[erg-zeile] Offener Unterhalt steht auch oben, der Hauptknopf bleibt', /Unterhalt/.test(x.t || '') && x.hoch >= 40 && x.haupt, x);
    if (x.hoch) { await p.click('#naechstUnterhalt button'); ck('[erg-zeile] „Jetzt angeben“ oben führt zur Frage Unterhalt', await p.evaluate(() => document.getElementById('app').classList.contains('sf-frage') && /Unterhalt/.test(document.getElementById('sfFrage').textContent))); } await s.ctx.close(); }
  // Quer in einen anderen Bereich (Meine Anträge → Antragsmappe) und zurück: gleiche Stelle; über das Menü beginnt die Seite oben (Fund 28.12.2026)
  for (const wie of ['Browser', 'Knopf']) {
    const s = await S.sitzung(b, 'start', { breite: 390 }), p = s.page; await LAGEN.berater3.bauen(s, S);
    const auf = async () => { await p.evaluate(() => document.querySelector('#appnav [data-ansicht=ordner]').click()); await p.locator('#or-antraege').click(); await p.waitForFunction(() => window.Navigation.pfad() === 'ordner/antraege'); };
    await auf(); const k = p.locator('button:has-text("Zur Antragsmappe")').locator('visible=true').nth(1); await k.evaluate((e) => e.scrollIntoView({ block: 'center' }));
    const vor = await p.evaluate(() => scrollY); await k.click(); await p.waitForFunction(() => document.getElementById('app').classList.contains('pm'));
    if (wie === 'Browser') await p.goBack(); else await p.evaluate(() => window.__fvZurueck());
    const da = await p.waitForFunction((y) => window.Navigation.pfad() === 'ordner/antraege' && Math.abs(scrollY - y) < 5, vor, { timeout: 4000 }).then(() => true, () => false);
    ck('[erg-rueckweg] Meine Anträge → Antragsmappe → Zurück (' + wie + '): gleiche Stelle', vor > 100 && da, { vor, nach: await p.evaluate(() => scrollY) });
    // sofort weitergetippt: Das Nachstellen der Stelle (0,3 s) darf danach nicht mehr eingreifen
    await k.click(); await p.waitForFunction(() => document.getElementById('app').classList.contains('pm'));
    const oben = await p.evaluate((w) => new Promise((ok) => { const kl = (x) => document.querySelector(x).click(); if (w === 'Browser') window.history.back(); else window.__fvZurueck();
      const los = () => { if (window.Navigation.pfad() !== 'ordner/antraege') { setTimeout(los, 5); return; } kl('#appnav [data-ansicht="start"]'); kl('#appnav [data-ansicht="ordner"]'); kl('#or-antraege'); setTimeout(() => ok([window.Navigation.pfad(), scrollY]), 700); }; los(); }), wie);
    ck('[erg-rueckweg] Gegenprobe (' + wie + '): über das Menü beginnt Meine Anträge oben', oben[0] === 'ordner/antraege' && oben[1] < 100, oben); await s.ctx.close();
  }
  { // Im Fall am PC: „Alle Fragen des Checks öffnen“ → „Pflegegrad selbst einschätzen“ → Zurück: Fragebogen wieder offen, derselbe Knopf (Fund 28.12.2026). Gegenprobe: über den Reiter kommt das Ergebnis
    const s = await S.sitzung(b, 'start', { breite: 1366, hoehe: 768 }), p = s.page; await LAGEN.fall.bauen(s, S); await LAGEN.fall.danach(s);
    const offen = (x) => p.waitForFunction((y) => document.getElementById('app').getAttribute('data-ansicht') === 'leistungen' && document.getElementById('app').classList.contains('pc-fragen') === y, x, { timeout: 4000 }).then(() => true, () => false);
    await p.click('#apR-ergebnis'); await p.click('#pcAngaben'); await offen(true); await p.locator('#paStart').scrollIntoViewIfNeeded(); const vor = await lage(p, '#paStart'); await p.click('#paStart');
    await p.waitForFunction(() => document.getElementById('app').getAttribute('data-ansicht') === 'pflege'); await p.goBack(); const da = await offen(true) && await p.waitForFunction((t) => Math.abs(document.getElementById('paStart').getBoundingClientRect().top - t) < 40, vor.top, { timeout: 4000 }).then(() => true, () => false);
    ck('[erg-rueckweg] Fall am PC: Zurück aus dem Pflege-Check in den offenen Fragebogen, gleiche Stelle', da, { vor, nach: await lage(p, '#paStart') });
    await p.click('#apR-antraege'); await p.click('#apR-ergebnis'); ck('[erg-rueckweg] Gegenprobe: über den Reiter kommt das Ergebnis, nicht der Fragebogen', await offen(false) && await p.locator('#pcErg').isVisible()); await s.ctx.close();
  }
  for (const wie of ['Browser', 'Knopf']) { // Schlussseite eines Antrags → Blatt → Zurück: gleiche Stelle; nach „Weiter“ beginnt die Seite davor oben (Fund 28.12.2026)
    const s = await S.sitzung(b, 'start', { breite: 390, hoehe: 700 }), p = s.page; await LAGEN['ende-uvg'].bauen(s, S); await LAGEN['ende-uvg'].danach(s); const k = p.locator('#aw button:has-text("Lese-Blatt in deiner Sprache")').first(), h2 = () => p.evaluate(() => document.querySelector('#aw h2').textContent);
    await k.scrollIntoViewIfNeeded(); await k.evaluate((e) => e.scrollIntoView({ block: 'center' })); const vor = await p.evaluate(() => scrollY), h = await h2(); await k.click(); await p.waitForFunction((x) => document.querySelector('#aw h2').textContent !== x, h); if (wie === 'Browser') await p.goBack(); else await p.evaluate(() => window.__fvZurueck());
    ck('[erg-rueckweg] im Antrag, Blatt → Zurück (' + wie + '): gleiche Stelle', vor > 100 && await p.waitForFunction(([x, y]) => document.querySelector('#aw h2').textContent === x && Math.abs(scrollY - y) < 40, [h, vor], { timeout: 4000 }).then(() => true, () => false), { vor, nach: await p.evaluate(() => scrollY), h: await h2() }); await s.ctx.close();
  }
  await b.close(); console.log(fehler ? fehler + ' FEHLER' : 'OK: ' + n + ' Prüfungen der Ergebniszeilen'); process.exit(fehler ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
