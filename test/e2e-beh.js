const chromium = require('playwright')[process.env.BROWSER || 'chromium']; // BROWSER=firefox oder webkit für andere Browser
// Leistungs-Check: Weg „Alles auf einer Seite“ vorwählen (sonst erscheint zuerst die Auswahl Schritt für Schritt / Alles auf einer Seite)
const SF_ALLES = () => { try { if (!localStorage.getItem('lotse.checkWeg')) { localStorage.setItem('lotse.checkWeg', 'alles'); localStorage.setItem('CapacitorStorage.lotse.checkWeg', 'alles'); } } catch (e) {} };
const KARTEN = require('./karten.js');
const { warteAppBereit } = require('./warten.js');
const SHARD = require('./shard.js'); // SHARD=k/n: nur jede n-te Sprache (Fälle davor laufen in jedem Teil)
const out = []; const ok = (n, c, x) => out.push((c ? 'ok   ' : 'FAIL ') + n + (c ? '' : ' ' + (x || '')));
const file = process.argv[2] || (__dirname + '/../dist/sozialleistungslotse.html');
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 900 }, locale: 'de-DE', deviceScaleFactor: 1 });
  const p = await ctx.newPage(); await p.addInitScript(SF_ALLES); const errs = [];
  const netz = []; p.on('request', (r) => { if (!/^(file|data|blob):/.test(r.url())) netz.push(r.url()); });
  p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/ERR_TUNNEL|ERR_NAME|ERR_INTERNET|fonts.g/.test(m.text())) errs.push(m.text()); });
  await p.goto('file://' + file + '#leistungen');
  // Erst bedienen, wenn die App ihren (verschlüsselten) Speicher geladen hat: sonst setzt das Laden das Beispiel unten wieder zurück
  // (Firefox in den Schweren Tests: „GdB-Frage erst sichtbar …“ fehlgeschlagen, beim Neustart grün)
  await warteAppBereit(p);
  const card = (name) => p.evaluate((nm) => { const c = [...document.querySelectorAll('#cards .card')].find((x) => x.querySelector('h3').textContent.replace(/\u00ad/g, '') === nm); return c ? { pill: c.querySelector('.pill').className.replace('pill ', ''), text: [...c.querySelectorAll('.body .head2, .body .kern, .body .punkte > li')].map((x) => x.textContent).join(' ').replace(/\u00a0/g, ' '), zust: c.querySelector('.zust').textContent } : null; }, name);
  const sel = (id, v) => p.selectOption('#' + id, v);
  const geb = async (v) => { await p.fill('#gebJahr', v); await p.press('#gebJahr', 'Tab'); }; // Tab: „change“ rechnet sofort neu (statt 250 ms auf die verzögerte Neuberechnung zu warten)
  const fillNum = async (id, v) => { await p.fill('#' + id, v); await p.press('#' + id, 'Tab'); };
  await p.evaluate(() => document.getElementById('p2').click());
  await p.evaluate(() => document.getElementById('p2').click());
  // Übersicht und Bedienung
  ok('GdB-Frage erst sichtbar, wenn eine Behinderung angegeben ist', !(await p.isVisible('#gdb')) && await p.isVisible('#bhPerson'));
  ok('Wartezeit-Frage erst bei eingeschränkter Arbeitsfähigkeit sichtbar', !(await p.isVisible('#em5')));
  ok('BAB-Fragen erst bei eigener Ausbildung sichtbar', !(await p.isVisible('#babBetrieb')));
  await sel('bhPerson', 'erwNach25');
  ok('Nach Auswahl: GdB sichtbar, Kindergeld-Frage (vor 25) nicht', await p.isVisible('#gdb') && !(await p.isVisible('#bhSelbst')));
  await sel('bhPerson', 'erwVor25');
  ok('Erwachsenes Kind: Frage zur eigenen Lebensführung sichtbar', await p.isVisible('#bhSelbst'));
  await sel('gdb', '50'); await sel('bhPerson', '');
  ok('Ausgeblendete Angaben werden zurückgesetzt', (await p.inputValue('#gdb')) === '');
  const ov = await p.evaluate(() => { const o = document.getElementById('overview'); const links = [...o.querySelectorAll('a')]; return { hidden: o.hidden, n: links.length, ziele: links.every((a) => document.querySelector(a.getAttribute('href'))) }; });
  ok('Keine Häkchen-Leiste über dem Ergebnis, nur die Karten', ov.hidden && ov.n === 0, JSON.stringify(ov));
  const ordnung = await p.evaluate(() => { const t = document.getElementById('together'); const c = document.querySelector('#cards article.card'); return !t || (t.compareDocumentPosition(c) & Node.DOCUMENT_POSITION_FOLLOWING) > 0; });
  ok('Hinweise ("Beachten") stehen vor den Karten', ordnung);
  // neue Felder vorhanden und befüllt
  const opts = (id) => p.evaluate((i) => [...document.getElementById(i).options].map((o) => o.value + '|' + o.textContent), id);
  ok('GdB-Auswahl hat 12 Einträge (mit „beantragt“)', (await opts('gdb')).length === 12);
  ok('Person-Auswahl hat 4 Einträge', (await opts('bhPerson')).length === 4);
  ok('Alle Karten (' + KARTEN.length + ') da', await p.evaluate((soll) => { const n = document.querySelectorAll('#cards .card').length, eigen = !!document.getElementById('c-rundfunk'), zeile = !!document.querySelector('#cards .karte-rf'); return eigen !== zeile && n + (zeile ? 1 : 0) === soll; }, KARTEN.length)); // Rundfunkbeitrag: eigene Karte oder Zeile bei der Hauptleistung ([rf-koppeln])

  // Fall 1: volljähriges Kind, Behinderung vor 25, GdB 100
  await sel('bhPerson', 'erwVor25'); await p.check('#bhSelbst'); await sel('gdb', '100');
  let c = await card('Kindergeld für erwachsene Kinder mit Behinderung');
  ok('Kindergeld-Beh: wahrscheinlich, 259 €', c && c.pill === 'ja' && /259 €/.test(c.text), JSON.stringify(c));
  c = await card('Behinderten-Pauschbetrag'); ok('Pauschbetrag 2.840 €', c && c.pill === 'ja' && /2\.840 €/.test(c.text), JSON.stringify(c));
  c = await card('Schwerbehindertenausweis und Nachteilsausgleiche'); ok('Ausweis wahrscheinlich; im Rentenalter ohne Hinweis auf Zusatzurlaub', c && c.pill === 'ja' && !/Tage/.test(c.text), JSON.stringify(c));
  c = await card('Eingliederungshilfe'); ok('Eingliederungshilfe möglich', c && c.pill === 'vielleicht');
  ok('Kein Wert "undefined" auf der Seite', !(await p.evaluate(() => /undefined|NaN|\{\w+\}/.test(document.getElementById('cards').textContent))));

  // Fall 2: blind (Bundesland Bayern: ohne Bundesland nennt die App seit der Vollprüfung 24.11.2026 nur eine Spanne)
  await sel('bundesland', 'BY'); await sel('blind', 'blind');
  c = await card('Landesblindengeld'); ok('Blindengeld 809 €', c && c.pill === 'ja' && /809 €/.test(c.text), JSON.stringify(c));
  await sel('pflegegrad', '2'); c = await card('Landesblindengeld'); ok('Anrechnung 159,62 € bei Pflegegrad 2 (ZBFS)', /159,62 €/.test(c.text) && /649,38 €/.test(c.text), c.text);
  await sel('pflegegrad', '3'); c = await card('Landesblindengeld'); ok('Pflegegrad 3: 33 % von 599 € = 197,67 € (Art. 4 BayBlindG)', /197,67 €/.test(c.text), c.text);
  await sel('pflegegrad', '2');
  c = await card('Verhinderungspflege und Pflegehilfsmittel'); ok('Pflegehilfsmittel 42 € / 4.180 €', c.pill === 'ja' && /42 €/.test(c.text) && /4\.180 €/.test(c.text), c.text);
  await sel('blind', 'hoch'); c = await card('Landesblindengeld'); ok('Sehbehindertengeld 242,70 €, bei Pflegegrad 2 bleiben 83,08 €', /242,70 €/.test(c.text) && /83,08 €/.test(c.text), c.text); await sel('pflegegrad', '3');

  // Anderes Bundesland: Landesblindengeld mit Spanne und Landschaftsverband als zuständige Stelle (NRW), danach zurück zu Bayern
  await sel('blind', 'blind'); await sel('bundesland', 'NW');
  c = await card('Landesblindengeld'); ok('NRW: Landesblindengeld wahrscheinlich, Spanne 350 bis 952 €, Stelle Landschaftsverband', c && c.pill === 'ja' && /350 €/.test(c.text) && /952 €/.test(c.text) && /Landschaftsverband/.test(c.zust), JSON.stringify(c));
  c = await card('Schwerbehindertenausweis und Nachteilsausgleiche'); ok('NRW: Ausweis beim Kreis bzw. der kreisfreien Stadt', c && /Kreis bzw\. kreisfreie Stadt/.test(c.zust), c && c.zust);
  await sel('bundesland', 'BY'); await sel('blind', '');

  // PLZ außerhalb Bayerns: Bundesland und Mietenstufe werden gesetzt (Köln: NRW, Stufe VI laut Anlage zur WoGV)
  await fillNum('plz', '50667');
  const pz = await p.evaluate(() => ({ bl: document.getElementById('bundesland').value, st: document.getElementById('mietstufe').value }));
  ok('PLZ 50667 (Köln): Bundesland NW und Mietenstufe 6 automatisch', pz.bl === 'NW' && pz.st === '6', JSON.stringify(pz));
  c = await card('Grundsicherung im Alter und bei voller Erwerbsminderung');
  ok('PLZ 50667: zuständige Stelle Stadt Köln mit Website-Link', c && /Stadt Köln/.test(c.zust) && await p.evaluate(() => [...document.querySelectorAll('#cards .zust a')].some((a) => /stadt-koeln\.de/.test(a.href))), c && c.zust);
  await fillNum('plz', '04109');
  const pl = await p.evaluate(() => ({ bl: document.getElementById('bundesland').value, st: document.getElementById('mietstufe').value }));
  ok('PLZ 04109 (Stadt Leipzig): Sachsen, Mietenstufe 2', pl.bl === 'SN' && pl.st === '2', JSON.stringify(pl));
  await fillNum('plz', ''); await sel('bundesland', 'BY');

  // Fall 3: Erwerbsminderungsrente
  await geb('1970'); await sel('emStd', 'unter3');
  // Beispiel p2 hat eine Rente als Einkommen: bei Erwerbsminderung meist schon die EM-Rente (seit 02.12.2026 höchstens „möglich“ mit Hinweis, Verkaufsreife-Prüfung)
  c = await card('Erwerbsminderungsrente'); ok('EM-Rente bei Rente als Einkommen: höchstens möglich, kein sicherer neuer Anspruch', c.pill === 'vielleicht', c.pill);
  await sel('ek1Art', 'ohne');
  c = await card('Erwerbsminderungsrente'); ok('EM-Rente zunächst nur möglich (Wartezeit offen)', c.pill === 'vielleicht');
  await p.check('#em5'); c = await card('Erwerbsminderungsrente'); ok('EM-Rente mit Wartezeit wahrscheinlich', c.pill === 'ja');
  await geb('1950'); c = await card('Erwerbsminderungsrente'); ok('Regelaltersgrenze: keine EM-Rente', c.pill === 'nein'); await geb('1970');
  await sel('ek1Art', 'rente');

  // Fall 4: BAB
  await sel('ausbildung', 'ich'); await p.check('#babBetrieb'); c = await card('Berufsausbildungsbeihilfe'); ok('BAB ohne Wohn-Haken: unwahrscheinlich', c.pill === 'nein');
  await p.check('#babWohnt'); c = await card('Berufsausbildungsbeihilfe'); ok('BAB mit Wohn-Haken: möglich', c.pill === 'vielleicht');

  // Fall 5: WBS
  await fillNum('ek1Brutto', '1400'); c = await card('Wohnberechtigungsschein'); ok('WBS 1.400 € brutto allein (16.800 € im Jahr): wahrscheinlich, Grenze 17.500 €', c.pill === 'ja' && /17\.500 €/.test(c.text), c.text);
  await fillNum('ek1Brutto', '2000'); c = await card('Wohnberechtigungsschein'); ok('WBS 2.000 € brutto allein: möglich (nach Abzügen unter 17.500 €)', c.pill === 'vielleicht', c.text);
  await fillNum('ek1Brutto', '3000'); c = await card('Wohnberechtigungsschein'); ok('WBS 3.000 € brutto allein: möglich (nur mit Gebietsverordnung, bis 28.300 €)', c.pill === 'vielleicht' && /28\.300 €/.test(c.text), c.text);
  await fillNum('ek1Brutto', '5000'); c = await card('Wohnberechtigungsschein'); ok('WBS 5.000 € brutto allein: unwahrscheinlich', c.pill === 'nein');
  await fillNum('ek1Brutto', '2000');

  await p.evaluate(() => document.getElementById('p1').click());
  ok('Beispiel 1: keine Gesundheits-Unterfragen offen', !(await p.isVisible('#gdb')) && !(await p.isVisible('#em5')));
  await p.evaluate(() => document.getElementById('p2').click()); await sel('bhPerson', 'erwVor25'); await p.check('#bhSelbst'); await sel('gdb', '100'); await sel('blind', 'hoch'); await sel('emStd', 'unter3'); await p.check('#em5'); await sel('pflegegrad', '3');
  await sel('ausbildung', 'ich'); await p.check('#babBetrieb'); await p.check('#babWohnt'); await sel('ek1Art', 'lohn'); await fillNum('ek1Brutto', '2000'); await geb('1970'); // Lohn statt Rente: EM-Rente als neuer Antrag
    // Rundfunk
  await p.check('#b-sozialamt'); c = await card('Befreiung vom Rundfunkbeitrag'); ok('Rundfunk: Sozialamt bezogen => wahrscheinlich', c.pill === 'ja'); await p.uncheck('#b-sozialamt');

  // Mappe
  await p.click('#mappeMake'); // grüner Knopf unter den Karten; Name, Anschrift und Auswahl stehen oben in der Mappe
  await p.fill('#p-name', 'Maria Muster'); await p.fill('#p-strasse', 'Hauptstr. 1'); await p.fill('#p-ort', '91054 Erlangen');
  const picks = await p.evaluate(() => [...document.querySelectorAll('[data-pick]')].map((x) => x.getAttribute('data-pick')));
  ok('Pauschbetrag erscheint nicht in der Mappenauswahl, Blindengeld schon', !picks.includes('pausch') && picks.includes('blindengeld') && picks.includes('kgBeh'), picks.join());
  await p.evaluate(() => document.querySelectorAll('[data-pick]').forEach((x) => { if (!x.checked) x.click(); }));
  const txt = await p.inputValue('#mappeText');
  ok('Kindergeld für Kind mit Behinderung: Formular-Link statt formlosem Brief', !txt.includes('Antrag auf Kindergeld für ein volljähriges Kind mit Behinderung') && (await p.$$eval('#aufAntraege .ant-form a[href]', (e) => e.some((x) => /formulare-erwachsene-mit-behinderungen/.test(x.href)))));
  ['Rente wegen Erwerbsminderung', 'Blindengeld nach dem Bayerischen Blindengeldgesetz', 'Wohnberechtigungsschein', 'Berufsausbildungsbeihilfe', 'Eingliederungshilfe'].forEach((s) => ok('Mappe enthält "' + s + '"', txt.includes(s)));
  ok('Kein Antrag auf Feststellung der Behinderung, wenn der GdB schon feststeht', !txt.includes('Feststellung der Behinderung'));
  ok('Mappe ohne "undefined"', !/undefined|NaN/.test(txt));
  ok('Angabenblatt nennt GdB und Sehbehinderung', /Grad der Behinderung 100/.test(txt) && /hochgradig sehbehindert/.test(txt) && /weniger als 3 Stunden/.test(txt), txt.slice(-700));
  await p.screenshot({ path: require('os').tmpdir() + '/shot-beh-mappe.png' });
  await p.click('#mappeClose');

  // Sprachen: Felder und Karten ohne Rohschlüssel; RTL
  for (const l of ['en', 'tr', 'ar', 'ru', 'uk', 'pl', 'ro', 'fr', 'fa-AF', 'fa', 'ps', 'so', 'de'].filter((l, i) => SHARD.nimm(i) || l === 'de')) { // Deutsch zuletzt in jedem Teil: danach gleicher Zustand wie ohne Aufteilung
    await p.evaluate((x) => { const s = document.getElementById('lang'); s.value = x; s.dispatchEvent(new Event('change', { bubbles: true })); }, l);
    const bad = await p.evaluate(() => {
      const t = document.body.innerText; const m = t.match(/\b(bh|cb|lg|t|s|u|zu|n|h)\.[a-zA-Z0-9]+(\.[a-zA-Z0-9]+)?\b/g) || [];
      return [...new Set(m.filter((x) => !/^(bzfs|www)/.test(x)))].slice(0, 8);
    });
    ok('Sprache ' + l + ': keine Rohschlüssel sichtbar', bad.length === 0, bad.join(','));
    const labs = await p.evaluate(() => ['bhPerson', 'gdb', 'blind', 'emStd'].every((i) => [...document.getElementById(i).options].every((o) => o.textContent.trim().length > 0)));
    ok('Sprache ' + l + ': alle Auswahlfelder beschriftet', labs);
    const cut = await p.evaluate(() => { const versteckt = [...document.querySelectorAll('.subbox[hidden], .cond-kinder[hidden], .cond-kids[hidden], .cond-adults2[hidden], [id$="BruttoF"][hidden], [id$="NettoF"][hidden]')]; versteckt.forEach((e) => { e.hidden = false; }); const out = []; const sp = document.createElement('span'); sp.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap'; document.body.appendChild(sp);
      document.querySelectorAll('select').forEach((s) => { if (s.id === 'lang' || !s.clientWidth) return; const cs = getComputedStyle(s); sp.style.font = cs.font; const avail = s.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - (s.id === 'langTop' ? 0 : 12); // Reserve: Schriften in der CI sind etwas breiter (langTop wächst mit dem Text mit, width:auto; dort schneidet nur die Obergrenze ab)
        [...s.options].forEach((o) => { sp.textContent = o.textContent; if (sp.offsetWidth > avail) out.push(s.id + ': ' + o.textContent); }); }); sp.remove(); versteckt.forEach((e) => { e.hidden = true; }); return out; });
    ok('Sprache ' + l + ': keine abgeschnittenen Auswahl-Einträge (390 px)', cut.length === 0, cut.join(' | '));
    const ov = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    ok('Sprache ' + l + ': kein seitliches Scrollen bei 390 px', ov <= 1, ov);
    if (l === 'ar') {
      const dir = await p.evaluate(() => document.getElementById('app').getAttribute('dir'));
      ok('Arabisch: Richtung rtl', dir === 'rtl');
      const euro = await p.evaluate(() => { const t = document.getElementById('cards').textContent; return /⁦[\d.,]+[\s\u00a0]€⁩/.test(t); });
      ok('Arabisch: Beträge sind als Einheit isoliert', euro);
      await p.screenshot({ path: require('os').tmpdir() + '/shot-beh-ar.png', fullPage: false });
    }
  }
  ok('Keine Konsolen- oder Skriptfehler', errs.length === 0, errs.join(' | '));
  ok('Datenschutz: Die Web-Version ruft während der ganzen Nutzung keinen Server auf', netz.length === 0, netz.slice(0, 5).join(' '));
  await b.close(); console.log(out.join('\n')); if (SHARD.aktiv) console.log('Ausführliche Version' + SHARD.name + ': ' + out.length + ' Prüfungen'); process.exit(out.some((l) => l.startsWith('FAIL')) ? 1 : 0);
})().catch((e) => { console.log(out.join('\n')); console.log('ABSTURZ', e.message, '\n' + String(e.stack || '').split('\n').filter((z) => z.includes('test/')).slice(0, 3).join('\n')); process.exit(1); }); // Stelle im Test mit ausgeben (wackliger Klick, 21.11.2026)
