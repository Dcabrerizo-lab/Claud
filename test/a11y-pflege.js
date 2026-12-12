// Barrierefreiheit „SoLo Pflege & Rente“ (VARIANTE=pflege, dist/solo-pflege.html; Bau: npm run build:web:pflege), hell und dunkel:
// Hauptseiten wie test/pflege-seiten.js (Startseite, Ich brauche selbst Hilfe, Ich pflege einen Angehörigen, Pflegegrad einschätzen,
// Was steht mir zu?, Brief bekommen, Mein Ordner, Einstellungen mit Unterseiten) und Arabisch. Prüfung: test/a11y-pruefen.js.
'use strict';
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const { axePfad, pruefeSeite, bericht } = require('./a11y-pruefen.js');
const file = path.resolve(process.argv[2] || path.join(__dirname, '..', 'dist', 'solo-pflege.html'));
if (!fs.existsSync(file)) { console.log('ABSTURZ ' + file + ' fehlt (vorher: npm run build:web:pflege)'); process.exit(1); }

(async () => {
  const b = await chromium.launch();
  const out = [];
  for (const schema of ['light', 'dark']) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'de-DE', colorScheme: schema, bypassCSP: true });
    const p = await ctx.newPage();
    await p.goto('file://' + file);
    const pruefe = async (name) => { await p.waitForTimeout(150); out.push({ name: schema + ': ' + name, r: await pruefeSeite(p) }); };
    const klick = async (sel) => { await p.click(sel); await p.waitForTimeout(150); };
    const start = async () => { await klick('#appnav [data-ansicht=start]'); };
    await pruefe('Startseite (mit Erstinfo)');
    if (await p.isVisible('#firstOk')) await klick('#firstOk');
    await pruefe('Startseite');
    await klick('#goSelbst'); await pruefe('Ich brauche selbst Hilfe');
    await klick('#sen-selbst-pflege'); await pruefe('Pflegegrad');
    await start(); await klick('#goAngeh'); await pruefe('Ich pflege einen Angehörigen');
    await klick('#sen-angeh-hilfen'); await pruefe('Hilfen für pflegende Angehörige');
    await start(); await klick('#goAngeh'); await klick('#sen-angeh-pflege'); await klick('#sen-pflegegrad-schaetzen'); await pruefe('Pflegegrad einschätzen: Alter');
    await start(); await klick('#goSelbst'); await klick('#sen-selbst-check');
    if (await p.isVisible('.sen-start')) await klick('.sen-start');
    await pruefe('Was steht mir zu? (erste Frage)');
    await start(); await klick('#goSelbst'); await klick('#sen-selbst-brief'); await pruefe('Brief bekommen');
    await klick('#appnav [data-ansicht=ordner]'); await pruefe('Mein Ordner');
    await klick('#appnav [data-ansicht=einst]'); await pruefe('Einstellungen');
    for (const z of ['anzeige', 'erinnern', 'sicher', 'about']) {
      const zeile = '#einstListe .zeile[data-seite=' + z + ']';
      if (!(await p.isVisible(zeile))) continue; // Unterseite fehlt in dieser Fassung bewusst
      await klick(zeile); await pruefe('Einstellungen: ' + z); await klick('#es-' + z + ' .us-zurueck');
    }
    await p.evaluate((x) => { const s = document.getElementById('lang'); s.value = x; s.dispatchEvent(new Event('change', { bubbles: true })); }, 'ar');
    await start(); await pruefe('Arabisch: Startseite');
    await p.evaluate((x) => { const s = document.getElementById('lang'); s.value = x; s.dispatchEvent(new Event('change', { bubbles: true })); }, 'de');
    // Selbsttest: ein Feld ohne Beschriftung muss gemeldet werden (sonst prüft der Test nichts)
    if (schema === 'light') {
      await p.evaluate(() => { const i = document.createElement('input'); i.id = 'a11y-selbsttest'; document.querySelector('main, body').appendChild(i); });
      await p.addScriptTag({ path: axePfad });
      const gefunden = await p.evaluate(async () => (await window.axe.run(document.getElementById('a11y-selbsttest').parentNode, { runOnly: ['label'] })).violations.length > 0);
      out.push({ name: 'Selbsttest: fehlende Beschriftung wird erkannt', r: gefunden ? [] : [{ id: 'selbsttest', impact: 'kritisch', n: 1, beispiel: ['axe hat das unbeschriftete Feld nicht gemeldet'] }] });
    }
    await ctx.close();
  }
  await b.close();
  bericht(out, 'SoLo Pflege & Rente');
})().catch((e) => { console.log('ABSTURZ', e.message); process.exit(1); });
