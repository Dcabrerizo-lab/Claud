// Browsertest der einfachen Version (Leichte Sprache): Durchlauf, Ergebnisse, Sprachen, Speichern, Zurück, Antragsmappe
const menueKlick = require('./menue-klick.js');
const chromium = require('playwright')[process.env.BROWSER || 'chromium']; // BROWSER=firefox oder webkit für andere Browser
// Leistungs-Check: Weg „Alles auf einer Seite“ vorwählen (sonst erscheint zuerst die Auswahl Schritt für Schritt / Alles auf einer Seite)
const SF_ALLES = () => { try { if (!localStorage.getItem('lotse.checkWeg')) { localStorage.setItem('lotse.checkWeg', 'alles'); localStorage.setItem('CapacitorStorage.lotse.checkWeg', 'alles'); } } catch (e) {} };
const { vorbelegen, warteGespeichert } = require('./warten.js');
const SHARD = require('./shard.js'); // SHARD=k/n: nur jede n-te Sprache (Fälle davor laufen in jedem Teil)
const out = []; const ok = (n, c, x) => out.push((c ? 'ok   ' : 'FAIL ') + n + (c ? '' : ' ' + (x || '')));
const file = process.argv[2] || (__dirname + '/../dist/sozialleistungslotse.html');

// Antworten nacheinander geben: Zahl (string mit #) oder Knopf (data-es) oder Buchstaben-Liste (mz:...)
async function durchlauf(p, antworten) {
  for (const a of antworten) {
    if (a.startsWith('#')) { await p.fill('#es-in', a.slice(1)); await p.click('#es-weiter'); }
    else if (a === 'skip') await p.click('#es-skip');
    else if (a.startsWith('mz:')) { const l = a.slice(3).split(',').filter(Boolean); for (const m of l) await p.click('[data-mz="' + m + '"]'); await p.click(l.length ? '#es-weiter' : '#es-keine'); }
    else if (a.startsWith('schon:')) { const l = a.slice(6).split(',').filter(Boolean); for (const m of l) await p.click('[data-schon="' + m + '"]'); await p.click(l.length ? '#es-weiter' : '#es-nichts'); }
    else { // Auswahl wird kurz gezeigt (350 ms), dann zeichnet die App die nächste Frage neu: warten, bis der Knopf weg ist (statt fester Wartezeit)
      const k = await p.waitForSelector('[data-es="' + a + '"]'); await k.click();
      await p.waitForFunction((e) => !e.isConnected, k, { timeout: 10000 });
    }
  }
}
const ergebnis = (p) => p.evaluate(() => {
  const k = [...document.querySelectorAll('#einfach .es-karte')].map((c) => ({ name: c.querySelector('h3').textContent.trim(), lvl: c.className.replace('es-karte ', ''), geld: (c.querySelector('.es-geld') || {}).textContent || '' }));
  return { k, text: document.getElementById('einfach').innerText };
});

(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'de-DE', deviceScaleFactor: 1 });
  // Weg „Alles auf einer Seite“ nicht per addInitScript vorwählen: ein Init-Skript mit localStorage-Zugriff lässt Chromium bei file:// beim
  // reload() manchmal den ganzen Speicher verlieren (test/warten.js), dann fehlte unten „Nach Neuladen“ das Ergebnis (CI-Wackler).
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await vorbelegen(p, 'file://' + file + '#leistungen', SF_ALLES);

  await menueKlick(p, '#appnav [data-ansicht=start]'); await p.click('#goLeistungen'); ok('Link „Kurzer Check“ am Anfang des Leistungs-Checks sichtbar, nicht in den Einstellungen', await p.isVisible('#einfachBtn') && (await p.locator('#v-einst #einfachBtn').count()) === 0);
  await p.evaluate(() => document.getElementById('einfachBtn').click());
  ok('Einfache Version zeigt eine Frage, ausführliches Formular ausgeblendet', await p.isVisible('#es-q') && !(await p.isVisible('#form')));
  ok('Erste Frage: Geburtsjahr', /geboren/.test(await p.textContent('#es-q')));
  // Ungültige Eingabe
  await p.fill('#es-in', '19'); await p.click('#es-weiter');
  ok('Ungültiges Geburtsjahr: Hinweis, bleibt auf der Frage', await p.isVisible('#es-warn') && /geboren/.test(await p.textContent('#es-q')));

  // Fall A: 36 Jahre, bei den Eltern ohne Miete, Werkstatt 250 €, Mittagessen, keine Rente, Ausweis 80 + G, seit Kindheit, Pflegegrad 2, wenig Erspartes, PLZ Regensburg
  await durchlauf(p, ['#1990', 'eltern', 'nein', 'werkstatt', '#250', 'ja', 'unter20', 'nein', 'ja', '80', 'mz:G', 'ja', '2', 'schon:', 'wenig', '#93047']);
  let e = await ergebnis(p);
  const karte = (n) => e.k.find((x) => x.name.includes(n));
  ok('A: Grundsicherung „Gute Chance“, mindestens 590 €', karte('Grundsicherung') && karte('Grundsicherung').lvl === 'ja' && /mindestens 590/.test(karte('Grundsicherung').geld), JSON.stringify(e.k));
  ok('A: Pflegegeld 347 €', karte('Pflegegeld') && /347/.test(karte('Pflegegeld').geld));
  ok('A: Kindergeld für die Eltern 259 €', karte('Kindergeld') && /259/.test(karte('Kindergeld').geld));
  ok('A: Ausweis steht unter „Das hast du schon“', /Das hast du schon[\s\S]*Ausweis/.test(e.text) && !karte('Ausweis'));
  ok('A: kein Steuer-Freibetrag (keine Steuern)', !karte('Steuer'));
  ok('A: kein Wohngeld und kein Jobcenter', !karte('Wohngeld') && !karte('Jobcenter'));
  ok('A: Sozialamt Regensburg mit Anschrift', /Stadt Regensburg[\s\S]*Rathausplatz/.test(e.text));
  ok('A: Hinweis auf Hilfe durch Betreuer', /Betreuer/.test(e.text));
  ok('A: Tipp Wohnkosten bei den Eltern und Mittagessen', /Teil der Wohnkosten/.test(e.text) && /Mittag/.test(e.text));
  ok('A: Tipp Wertmarke (G, mit Grundsicherung kostenlos) und Kindergeld-Antrag durch die Eltern', /Wertmarke/.test(e.text) && /Antrag auf Kindergeld stellen deine Eltern/.test(e.text));
  // Antragsmappe: nur passende Briefe vorausgewählt, ausführliche Angaben bleiben unverändert
  await p.click('#es-mappe');
  // Haken und gewählter Weg (Grundsicherung im Alter kann als Optionsfeld „Wohngeld / Grundsicherung im Alter“ erscheinen)
  const picks = await p.evaluate(() => [...document.querySelectorAll('[data-pick]')].filter((x) => x.checked).map((x) => x.getAttribute('data-pick')).concat([...document.querySelectorAll('#pick input[data-weg="gsa"][value="b"]:checked')].map(() => 'gsa')));
  ok('A: Mappe wählt Grundsicherung und Kindergeld vor, keinen Wohnberechtigungsschein', picks.includes('gsa') && picks.includes('kgBeh') && !picks.includes('wbs'), picks.join());
  const txt = await p.inputValue('#mappeText');
  ok('A: Brief an das Sozialamt mit Werkstatt und Eltern im Angabenblatt', /Grundsicherung im Alter und bei Erwerbsminderung/.test(txt) && /Werkstatt/.test(txt) && /Wohnt bei den Eltern/.test(txt));
  await p.click('#mappeClose');
  ok('A: Zurück in der einfachen Version', await p.isVisible('#einfach'));
  // Mappe ist sichtbar (nicht unter dem Ergebnis versteckt)
  await p.click('#es-mappe');
  ok('A: Mappe sichtbar, Ergebnis der einfachen Version ausgeblendet', await p.isVisible('#h-mappe') && !(await p.isVisible('#einfach')));
  await p.click('#mappeClose');

  // Speichern: nach Neuladen weiter in der einfachen Version beim Ergebnis. Erst neu laden, wenn die Navigation fertig ist: „Schließen“
  // der Mappe geht eine Ebene hoch, src/navigation.js geht dafür asynchron im Verlauf zurück (history.go). Ein reload() mitten darin
  // landete je nach Zeitpunkt auf einem anderen Eintrag (CI: Klick-Timeout an #es-neu, beim Neustart grün). Danach auf den Knopf warten statt 300 ms.
  await p.waitForSelector('#einfach', { state: 'visible', timeout: 15000 });
  await p.waitForFunction(() => { const w = window, u = location.href + '|' + (history.state && history.state.i); if (w.__u !== u) { w.__u = u; w.__t = Date.now(); return false; } return Date.now() - w.__t > 2000; }, null, { timeout: 15000, polling: 100 });
  // Erst neu laden, wenn das Ergebnis wirklich gespeichert ist (verzögert und verschlüsselt, src/geraet.js): einfache Version an, Postleitzahl drin
  await warteGespeichert(p, 'lotse.einfach', (t) => { try { const d = JSON.parse(t); return d.an === true && JSON.stringify(d.es).includes('93047'); } catch (e) { return false; } });
  await p.reload(); await p.waitForSelector('#es-neu', { state: 'visible', timeout: 15000 }).catch(() => {});
  ok('Nach Neuladen: einfache Version und Ergebnis noch da', await p.isVisible('#einfach') && /Das kannst du bekommen/.test(await p.textContent('#einfach')));

  // Plausibilität: Werkstattlohn 810 € wird einmal nachgefragt
  await p.click('#es-neu');
  await durchlauf(p, ['#1990', 'eltern', 'nein', 'werkstatt']);
  await p.fill('#es-in', '810'); await p.click('#es-weiter');
  ok('810 € Werkstattlohn: Rückfrage, bleibt auf der Frage', /Stimmt das/.test(await p.textContent('#es-warn')) && /Geld/.test(await p.textContent('#es-q')));
  await p.click('#es-weiter');
  ok('Zweites Weiter übernimmt die Zahl', !/Wie viel Geld/.test(await p.textContent('#es-q')));
  await p.click('#es-zurueck'); await p.fill('#es-in', '250'); await p.click('#es-weiter');
  await durchlauf(p, ['ja', 'unter20', 'nein', 'ja', '80']);
  await p.click('#es-weiter');
  ok('Buchstaben: Weiter ohne Auswahl fragt nach „Keine Buchstaben“', await p.isVisible('.es-frag'));
  await p.click('#es-keine');
  await durchlauf(p, ['ja', '2', 'schon:', 'wenig', '#93047']);
  // Zurück-Knopf
  await p.click('#es-zurueck');
  ok('Zurück vom Ergebnis: letzte Frage (Postleitzahl)', /Postleitzahl/.test(await p.textContent('#es-q')));

  // Fall B: 30 Jahre, eigene Wohnung 500 €, Lohn 2.500 € auf dem allgemeinen Arbeitsmarkt, kann viel arbeiten, kein Ausweis
  await p.click('#es-neu').catch(() => {});
  await p.click('#es-weiter').catch(() => {});
  await p.evaluate(() => { localStorage.clear(); });
  await p.click('#es-raus'); await p.evaluate(() => document.getElementById('einfachBtn').click());
  // „Neu anfangen“ gibt es auf dem Ergebnis; hier frisch über Zurück bis zur ersten Frage
  for (let i = 0; i < 20 && !(await p.isVisible('#es-in') && /geboren/.test(await p.textContent('#es-q'))); i++) { if (await p.isVisible('#es-zurueck')) await p.click('#es-zurueck'); else break; }
  await durchlauf(p, ['#1996', 'allein', '#500', 'job', '#2500', 'nein', 'nein', 'nein', 'nein', 'schon:', 'wenig', 'skip']);
  e = await ergebnis(p);
  ok('B: Gutes Einkommen ohne Behinderung: keine Grundsicherung als „Gute Chance“', !e.k.some((x) => /Grundsicherung/.test(x.name) && x.lvl === 'ja'), JSON.stringify(e.k));
  await p.click('#es-neu');
  ok('Neu anfangen: erste Frage', /geboren/.test(await p.textContent('#es-q')));

  // Fall C: Rentenalter (1950), Wohnheim, Rente 600 €, Ausweis 100 + H
  await durchlauf(p, ['#1950', 'heim', 'nein', 'ja', '#600', 'ja', '100', 'mz:H', 'nein', '3', 'schon:', 'wenig', 'skip']);
  e = await ergebnis(p);
  // 600 € liegen über dem Regelsatz im Wohnheim (Stufe 2: 506 €); die Wohnkosten des Heims kennt die App nicht -> „Vielleicht“
  ok('C: Wohnheim, Rente 600 €: Grundsicherung „Vielleicht“ (Wohnkosten des Heims offen)', karte('Grundsicherung') && karte('Grundsicherung').lvl === 'vielleicht', JSON.stringify(e.k));
  // Wohnheim (besondere Wohnform der Eingliederungshilfe): kein volles Pflegegeld, die Pflegekasse zahlt pauschal 15 % der Vergütung,
  // höchstens 278 € an das Wohnheim (§ 43a SGB XI; BMG Übersicht Leistungsbeträge 2026). Wer dort gepflegt wird, weiß die App nicht -> „Vielleicht“.
  // Bis 24.11.2026 zeigte die Karte 599 € Pflegegeld (Vollprüfung B07).
  ok('C: Wohnheim, Pflegegrad 3: Pflegegeld „Vielleicht“, keine 599 € (§ 43a SGB XI)', karte('Pflegegeld') && karte('Pflegegeld').lvl === 'vielleicht' && !/599/.test(karte('Pflegegeld').geld || ''), JSON.stringify(karte('Pflegegeld')));
  await p.click('#es-neu');
  await durchlauf(p, ['#1950', 'heim', 'nein', 'ja', '#400', 'ja', '100', 'mz:', 'nein', '3', 'schon:', 'wenig', 'skip']);
  e = await ergebnis(p);
  ok('C2: Wohnheim, Rente 400 €: Grundsicherung „Gute Chance“, mindestens 110 €', karte('Grundsicherung') && karte('Grundsicherung').lvl === 'ja' && /mindestens 110/.test(karte('Grundsicherung').geld), JSON.stringify(e.k));
  ok('C: keine Frage nach eingeschränkter Arbeit im Rentenalter, keine Erwerbsminderungsrente', !karte('Erwerbsminderung'));

  // Sprachen: kein Rohschlüssel, alle Knöpfe beschriftet, Arabisch rechts nach links
  await p.click('#es-neu');
  for (const l of ['en', 'tr', 'ar', 'ru', 'uk', 'pl', 'ro', 'fr', 'fa-AF', 'fa', 'ps', 'so', 'de'].filter((l, i) => SHARD.nimm(i) || l === 'de')) { // Deutsch zuletzt in jedem Teil: danach gleicher Zustand wie ohne Aufteilung
    await p.click('#es-raus'); await p.evaluate((x) => { const s = document.getElementById('lang'); s.value = x; s.dispatchEvent(new Event('change', { bubbles: true })); }, l);
    // Sprachblöcke werden erst beim Wechsel entpackt (src/sprachladen.js, asynchron): warten, bis die Sprache gilt (CI war manchmal schneller als das Entpacken)
    await p.waitForFunction((x) => document.getElementById('app').getAttribute('lang') === x, l, { timeout: 10000 }).catch(() => {});
    await p.evaluate(() => document.getElementById('einfachBtn').click());
    const t = await p.textContent('#einfach');
    ok('Sprache ' + l + ': keine Rohschlüssel in der einfachen Version', !/\b(es|einfach)\.[a-zA-Z]+/.test(t), t.slice(0, 120));
    if (l === 'ar') ok('Arabisch: rtl', (await p.evaluate(() => document.getElementById('app').getAttribute('dir'))) === 'rtl');
    const ov = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    ok('Sprache ' + l + ': kein seitliches Scrollen', ov <= 1, ov);
  }
  // Große Knöpfe (mindestens 56 px hoch) bei einer Auswahlfrage
  await durchlauf(p, ['#1980']);
  const hoehe = await p.evaluate(() => Math.min(...[...document.querySelectorAll('.es-btn')].map((x) => x.getBoundingClientRect().height)));
  ok('Antwort-Knöpfe sind groß (mindestens 56 px)', hoehe >= 56, hoehe);
  await p.screenshot({ path: require('os').tmpdir() + '/shot-einfach.png' });
  // Veraltete Regeln: ab dem nächsten Stichtag (1.1.2027) ein deutlicher Hinweis
  const c2 = await b.newContext({ locale: 'de-DE' });
  await c2.addInitScript(() => { const D = Date; const fest = new D('2027-02-01T10:00:00').getTime(); window.Date = class extends D { constructor(...a) { super(...(a.length ? a : [fest])); } static now() { return fest; } }; });
  const p2 = await c2.newPage(); await p2.addInitScript(SF_ALLES); await p2.goto('file://' + file + '#leistungen');
  ok('Ab 2027: Hinweis „Regeln veraltet“ sichtbar', await p2.isVisible('#altNotice') && /aktualisieren/.test(await p2.textContent('#altNotice')));
  await c2.close();
  // Leistungs-Check: Auswahl beim ersten Öffnen, Schritt für Schritt, Umschalten (ausführlich in test/test-schritte.js)
  const c3 = await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'de-DE' });
  const p3 = await c3.newPage(); p3.on('pageerror', (e) => errs.push(e.message)); await p3.goto('file://' + file + '#leistungen');
  // Langsame Rechner (WebKit in der CI): erst warten, bis die erste Frage gezeichnet ist, dann prüfen.
  // Nicht nur auf #sfFrage warten: Die Wegwahl (renderWahl, src/schritte.js) trägt dieselbe Überschrift-Kennung und steht kurz da,
  // bis der gespeicherte Weg (Store.get, asynchron) geladen ist. In Firefox (CI) prüfte der Test sonst genau in diesem Moment
  // (Schwere Tests 05.12.2026, Firefox Teil 3/4 und 4/4). Bleibt die Wegwahl stehen, schlägt die Prüfung unten weiter fehl.
  await p3.waitForFunction(() => { const v = (id) => { const e = document.getElementById(id); return !!e && e.offsetParent !== null && !e.closest('[hidden]'); }; return v('sfFrage') && !v('sfWahlSchritt'); }, null, { timeout: 15000 }).catch(() => {});
  ok('Erstes Öffnen: gleich Frage 1 (keine Wegwahl), Formular verborgen', !(await p3.isVisible('#sfWahlSchritt')) && await p3.isVisible('#sfFrage') && !(await p3.isVisible('#form')));
  ok('Schritt für Schritt: eine Frage, großer Antwort-Knopf', await p3.isVisible('#sfFrage') && !(await p3.isVisible('#form')) && (await p3.locator('#schritte .es-btn').first().boundingBox()).height >= 56);
  await p3.click('#schritte [data-i="0"]'); await p3.waitForSelector('#sfZurueck', { state: 'visible', timeout: 15000 }).catch(() => {}); // statt 400 ms: auf die nächste Frage warten
  ok('Nach der Antwort: nächste Frage mit „← Zurück“ oben', await p3.isVisible('#sfZurueck'));
  ok('Frageseite: oben keine Wegwahl (nur Zurück und Fortschritt)', !(await p3.isVisible('#sfWegAlles')));
  await p3.evaluate(() => document.getElementById('sfAllesBtn').click()); // Umschalten (Einstellungen → Für Fachkräfte: „Alle Fragen auf einer Seite“)
  ok('Umschalten: Formular sichtbar, Antwort übernommen', await p3.isVisible('#form') && await p3.isChecked('#adults1'));
  await c3.close();
  ok('Keine Skriptfehler', errs.length === 0, errs.join(' | '));
  await b.close();
  console.log(out.join('\n'));
  const f = out.filter((x) => x.startsWith('FAIL')).length;
  console.log(f ? '\n' + f + ' FEHLER' : '\nEinfache Version' + SHARD.name + ': alle ' + out.length + ' Prüfungen bestanden');
  process.exit(f ? 1 : 0);
})().catch((e) => { console.log(out.join('\n')); console.log('ABSTURZ', e.message, '\n' + String(e.stack || '').split('\n').filter((z) => z.includes('test/')).slice(0, 3).join('\n')); process.exit(1); }); // Stelle im Test mit ausgeben
