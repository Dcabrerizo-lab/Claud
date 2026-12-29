// Barrierefreiheit (axe-core, WCAG 2.2 AA + Best Practice; Tippflächen mind. 44 px nach Apple/Google): Startseite, Brief prüfen, ausführliche Version (leer, mit Beispiel, Arabisch), Antragsmappe, einfache Version
require('./pruefung-frei.js').an(); // prüft auch die Bescheid-Prüfung; Ansicht ohne Prüfung: test/test-ohne-bescheid.js
const menueKlick = require('./menue-klick.js');
const { kachel } = require('./brief-wahl.js');
const { chromium } = require('playwright');
// Leistungs-Check: Weg „Alles auf einer Seite“ vorwählen (sonst erscheint zuerst die Auswahl Schritt für Schritt / Alles auf einer Seite)
const SF_ALLES = () => { try { if (!localStorage.getItem('lotse.checkWeg')) { localStorage.setItem('lotse.checkWeg', 'alles'); localStorage.setItem('CapacitorStorage.lotse.checkWeg', 'alles'); } } catch (e) {} };
const path = require('path');
const { axePfad, pruefeSeite, bericht } = require('./a11y-pruefen.js');
// Aufruf: node test/a11y.js [Datei]; ohne Angabe die Vollversion, in CI zusätzlich dist/solo-start.html (Start-Version, UMFANG=start)
const file = path.resolve(process.argv[2] || path.join(__dirname, '..', 'dist', 'solo-start.html'));
(async () => {
  const b = await chromium.launch();
  const out = [];
  for (const schema of ['light', 'dark']) {
    // bypassCSP: axe-core wird als Skript eingefügt; die Inhaltssicherheitsrichtlinie der Seite (CSP) prüft test/app-test.js
    const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'de-DE', colorScheme: schema, bypassCSP: true })).newPage(); await p.addInitScript(SF_ALLES);
    await p.goto('file://' + file);
    const pruefe = async (name) => { out.push({ name: schema + ': ' + name, r: await pruefeSeite(p) }); };
    await pruefe('Startseite');
    await p.click('#goBriefe'); await pruefe('Brief prüfen');
    await kachel(p, '#brief-pk'); await pruefe('Brief prüfen: Wahl scannen, einfügen, selbst eingeben'); await p.click('#elSelbst'); await p.evaluate(() => document.getElementById('pf-beispiel').click()); await pruefe('Brief prüfen: Pflegegutachten');
    await p.click('#briefZurueck'); await kachel(p, '#brief-vm'); await pruefe('Brief prüfen: Nebenkosten'); await p.click('#briefZurueck');
    await menueKlick(p, '#appnav [data-ansicht=start]'); await p.click('#goLeistungen');
    await pruefe('Leistungen (leer)');
    await p.click('#paStart'); await pruefe('Pflegegrad: Alter');
    await p.fill('#pa-jahre', '80'); await p.click('text=Weiter ➜'); await p.click('#pflegeAssist .es-btn >> nth=0');
    await pruefe('Pflegegrad: Frage mit Erklärung');
    for (let i = 0; i < 6; i++) { const q = await p.textContent('#pa-q'); if (/Wahrscheinlich/.test(q)) break; await p.click(/Probleme|Hilfe|Verhalten|Arme und beide Beine/.test(q) ? '#pflegeAssist .es-btn >> nth=1' : '#pflegeAssist .es-btn >> nth=2'); }
    for (let i = 0; i < 40 && !/Wahrscheinlich/.test(await p.textContent('#pa-q')); i++) await p.click('#pflegeAssist .es-btn >> nth=1');
    await pruefe('Pflegegrad: Ergebnis');
    // Ergebnisseite (#63): Textlink zurück in den Leistungs-Check, dort öffnet sich die Pflege-Karte; Erklärseite über deren Link
    await p.click('#pflegeAssist .pa-links button:has-text("Zurück zum Leistungs-Check")'); await p.evaluate(() => { localStorage.removeItem('lotse.pflegecheck'); });
    await p.evaluate(() => document.querySelector('#c-pflege .pi-link').click()); await pruefe('Erklärseite Pflege'); await p.click('#piZurueck');
    // Der Rückweg stellt die alte Stelle der Seite nach 60 ms her (src/app.js ergebnisStelle). Gemessen wird von oben, sonst liegt je nach Zeitpunkt ein Feld halb unter der festen Leiste
    await p.waitForTimeout(150); // testguete: ok wartet auf den festen Zeitgeber des Rückwegs
    await p.evaluate(() => { document.getElementById('p1').click(); window.scrollTo(0, 0); });
    await pruefe('Beispiel 1 mit Ergebnis');
    await p.evaluate((x) => { const s = document.getElementById('lang'); s.value = x; s.dispatchEvent(new Event('change', { bubbles: true })); }, 'ar'); await pruefe('Arabisch'); await p.evaluate((x) => { const s = document.getElementById('lang'); s.value = x; s.dispatchEvent(new Event('change', { bubbles: true })); }, 'de');
    await p.click('#mappeMake'); await pruefe('Antragsmappe'); await p.click('#mappeClose');
    await menueKlick(p, '#appnav [data-ansicht=ordner]'); await pruefe('Mein Ordner');
    if (await p.isVisible('#vgPlus')) { await p.click('#vgPlus'); await pruefe('Mein Ordner: + Neuen Vorgang anlegen'); } // Start-Version: Vorgänge-Liste erst bei mehreren Vorgängen/Beratungsmodus
    else { await p.click('#or-fristliste'); await pruefe('Mein Ordner: Fristen'); await p.click('#ordnerFristen .us-zurueck'); await p.click('#or-antraege'); await pruefe('Fristen & Anträge: Meine Anträge'); await p.click('#ordnerAntraege .us-zurueck'); }
    await menueKlick(p, '#navEinst'); await pruefe('Einstellungen'); // Stil 4: Einstellungen über das Zahnrad oben rechts (Leistenknopf ausgeblendet)
    // „Für Fachkräfte“ (fach) gibt es seit der Entscheidung „Reine Ansicht für Ratsuchende“ (13.12.2026) nur mit Profi-Lizenz;
    // ohne Lizenz muss die Zeile verborgen sein. Die Berater-Seiten mit Lizenz prüft die Prüfbibliothek (axe, alle Seiten).
    if (await p.isVisible('#einstListe .zeile[data-seite=fach]')) { console.log('FEHLER Ohne Lizenz ist „Für Fachkräfte“ in den Einstellungen sichtbar'); process.exitCode = 1; }
    for (const z of ['anzeige', 'sicher', 'about']) { await p.click('#einstListe .zeile[data-seite=' + z + ']'); await pruefe('Einstellungen: ' + z); await p.click('#es-' + z + ' .us-zurueck'); }
    await menueKlick(p, '#appnav [data-ansicht=start]'); await p.click('#goLeistungen');
    // Selbsttest: ein Feld ohne Beschriftung muss gemeldet werden (sonst prüft der Test nichts)
    if (schema === 'light') {
      await p.evaluate(() => { const i = document.createElement('input'); i.id = 'a11y-selbsttest'; document.getElementById('form').appendChild(i); });
      await p.addScriptTag({ path: axePfad });
      const gefunden = await p.evaluate(async () => (await window.axe.run(document.getElementById('a11y-selbsttest').parentNode, { runOnly: ['label'] })).violations.length > 0);
      out.push({ name: 'Selbsttest: fehlende Beschriftung wird erkannt', r: gefunden ? [] : [{ id: 'selbsttest', impact: 'kritisch', n: 1, beispiel: ['axe hat das unbeschriftete Feld nicht gemeldet'] }] });
      await p.evaluate(() => document.getElementById('a11y-selbsttest').remove());
    }
    await p.evaluate(() => document.getElementById('einfachBtn').click()); await pruefe('Einfache Version: Frage');
    await p.fill('#es-in', '1990'); await p.click('#es-weiter'); await pruefe('Einfache Version: Auswahl');
    for (const a of ['eltern', 'nein', 'werkstatt']) { await p.click('[data-es="' + a + '"]'); await p.waitForTimeout(450); }
    await p.fill('#es-in', '250'); await p.click('#es-weiter');
    for (let i = 0; i < 15 && await p.isVisible('#es-q') && !(/bekommen|Passendes/.test(await p.textContent('#es-q'))); i++) {
      if (await p.isVisible('#es-skip')) await p.click('#es-skip');
      else if (await p.isVisible('#es-keine')) await p.click('#es-keine');
      else if (await p.isVisible('#es-nichts')) await p.click('#es-nichts');
      else if (await p.isVisible('[data-es="nein"]')) await p.click('[data-es="nein"]');
      else if (await p.isVisible('[data-es]')) await p.click('[data-es] >> nth=0');
      else if (await p.isVisible('#es-weiter')) await p.click('#es-weiter');
      await p.waitForTimeout(450);
    }
    await pruefe('Einfache Version: Ergebnis');
  }
  await b.close();
  bericht(out, path.basename(file));
})().catch((e) => { console.log('ABSTURZ', e.message); process.exit(1); });
