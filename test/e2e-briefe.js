// Klicktest der Bereiche: Startseite, Leistungen und Brief prüfen (Prüfpaket in der App)
// Prüft: drei Bereiche (keine Fristen mehr), jede Kachel öffnet den richtigen Teil, Zurück führt zur Auswahl, Widerspruchsfrist steht im Schreiben,
// alte gespeicherte Fristen werden gelöscht, kein seitliches Scrollen, keine Skriptfehler, Hinweis bei fremder Sprache.
'use strict';
const menueKlick = require('./menue-klick.js');
const { kachel, wahlAuf } = require('./brief-wahl.js');
const chromium = require('playwright')[process.env.BROWSER || 'chromium']; // BROWSER=firefox oder webkit (test/test-browser-engines.js)
// Leistungs-Check: Weg „Alles auf einer Seite“ vorwählen (sonst erscheint zuerst die Auswahl Schritt für Schritt / Alles auf einer Seite)
const SF_ALLES = () => { try { if (!localStorage.getItem('lotse.checkWeg')) { localStorage.setItem('lotse.checkWeg', 'alles'); localStorage.setItem('CapacitorStorage.lotse.checkWeg', 'alles'); } } catch (e) {} };
const path = require('path');
const APP = 'file://' + path.join(__dirname, '..', 'dist', 'sozialleistungslotse.html');
let n = 0, f = 0;
const FR = require('../erweiterungen/fristen.js'); // Bescheid immer vor 10 Tagen (feste Daten kippen mit der Zeit)
const BESCHEID = new Date(Date.now() - 10 * 864e5).toISOString().slice(0, 10), BIS = FR.widerspruch({ datum: BESCHEID }).fristende.split('-').reverse().join('.');
const ok = (name, c, info) => { n++; if (!c) { f++; console.log('FEHLER', name, info !== undefined ? JSON.stringify(info) : ''); } };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 360, height: 760 }, locale: 'de-DE' });
  const p = await ctx.newPage(); await p.addInitScript(SF_ALLES);
  const fehler = []; p.on('pageerror', (e) => fehler.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') fehler.push(m.text()); });
  const breit = () => p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
  // Gespeicherte Fristen aus Build 141 liegen noch im Speicher: Die App löscht sie beim Start
  await p.addInitScript(() => { try { if (!sessionStorage.getItem('erster')) { localStorage.setItem('lotse.fristen', '[{"titel":"Alt","datum":"2026-12-01"}]'); sessionStorage.setItem('erster', '1'); } } catch (e) {} });
  await p.goto(APP); await p.waitForTimeout(300);
  ok('Ohne Adresszusatz öffnet die Startseite', await p.isVisible('#v-start') && !(await p.isVisible('#v-leistungen')));
  // Sichtbare Knöpfe zählen: „Hilfe“ (#navHilfe) steht seit der Berater-Startseite (13.12.2026) im Menü, ist aber nur im Beratungsmodus
  // am PC sichtbar (html.ber-an); Ratsuchende sehen genau drei Bereiche.
  await p.click('#mnKnopf'); ok('Menü: Start, Mein Ordner, Suchen, Sprache, Hilfe, Einstellungen; keine Fristen', (await p.locator('#appnav button:visible').count()) === 6 && await p.isVisible('#navHilfe') && !(await p.isVisible('#navFristen')) && (await p.locator('#v-fristen, [data-ansicht=fristen], #startFristen').count()) === 0); await p.keyboard.press('Escape');
  ok('Alte gespeicherte Fristen werden gelöscht', (await p.evaluate(() => localStorage.getItem('lotse.fristen'))) === null);
  await p.goto(APP + '#fristen'); await p.waitForTimeout(200);
  ok('Alter Link #fristen führt zur Startseite', await p.isVisible('#v-start'));
  await p.click('#goLeistungen');
  ok('Weg „Welche Hilfen“ öffnet den Leistungscheck', await p.isVisible('#form') && (await p.evaluate(() => location.hash)) === '#leistungen');
  await menueKlick(p, '#appnav [data-ansicht=start]'); await p.click('#goBriefe');
  // [brief-wahl-zu] Foto zuerst, Absender-Liste zugeklappt (Entscheidung David 25.12.2026)
  ok('[brief-wahl-zu] Brief-Startseite: Absender-Liste zugeklappt, Knopf „Ohne Foto weiter“ sichtbar', !(await p.isVisible('#briefKacheln')) && /Ohne Foto weiter/.test(await p.textContent('#briefWahlBtn')) && (await p.getAttribute('#briefWahlBtn', 'aria-expanded')) === 'false');
  await wahlAuf(p);
  ok('[brief-wahl-zu] Knopf klappt die Liste auf (aria-expanded)', await p.isVisible('#briefKacheln') && (await p.getAttribute('#briefWahlBtn', 'aria-expanded')) === 'true');
  ok('Weg „Brief bekommen“ öffnet die Absender-Liste', await p.isVisible('#briefKacheln') && (await p.locator('#briefKacheln .zeile').count()) === 7); // 7 Zeilen: „Anderer Brief oder Formular“ ist eine Zeile mit zwei Unterkarten
  // „Scan zuerst“ (Entscheidung David 02.12.2026): großer Knopf oben, darunter klein „oder Text einfügen“, Beta-Hinweis, darunter die Absender
  ok('Brief-Startseite: Foto-Knopf oben, „oder Text einfügen“, Beta-Hinweis', await p.isVisible('#elScan') && /oder Text einfügen/.test(await p.textContent('#elPaste')) && await p.isVisible('#elBeta') && /Beta/.test(await p.textContent('#elBeta')));
  ok('Brief-Startseite: Foto-Knopf steht vor der Absender-Liste', await p.evaluate(() => document.getElementById('elScan').getBoundingClientRect().bottom <= document.getElementById('briefKacheln').getBoundingClientRect().top));
  if (await p.isVisible('#firstOk')) await p.click('#firstOk'); // einmaliger Hinweis beim ersten Start
  // Zugeklappt passt die Seite auf einen Bildschirm; aufgeklappt darf man scrollen (seit 25.12.2026 ist die Liste der zweite Weg)
  await p.click('#briefWahlBtn'); await p.setViewportSize({ width: 390, height: 844 }); await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(100);
  ok('[brief-wahl-zu] zugeklappt passt die Brief-Startseite auf einen Handy-Bildschirm (390×844)', await p.evaluate(() => { const l = document.getElementById('briefWahlBtn').getBoundingClientRect(), n = window.innerHeight; return l.bottom <= n + 1 && window.scrollY === 0; }));
  await p.setViewportSize({ width: 360, height: 760 });
  const ERWARTET = { jc: 'p-bescheid', sa: 'p-gsa', wg: 'p-wg', fk: 'p-kiz', pk: 'p-pflege', vm: 'p-nk' };
  for (const [k, teil] of Object.entries(ERWARTET)) {
    await kachel(p, '#brief-' + k);
    const offen = await p.evaluate(() => [...document.querySelectorAll('#checkBox .pp-teil')].filter((s) => !s.hidden).map((s) => s.id));
    ok(`Kachel ${k} öffnet genau ${teil}`, offen.length === 1 && offen[0] === teil, offen);
    ok(`Kachel ${k}: Fokus auf der Überschrift`, await p.evaluate((t) => document.activeElement === document.querySelector('#' + t + ' h2'), teil));
    ok(`Kachel ${k}: kein seitliches Scrollen`, await breit());
    ok(`Kachel ${k}: oben steht die gewählte Stelle, nicht „Von wem ist der Brief?“`, /^Brief von: /.test(await p.textContent('#h-briefe')), await p.textContent('#h-briefe'));
    // Jobcenter: „Werte selbst eingeben“ nur unter „Mehr“ als „Für Beratungsstellen“ (Prüfung Bedienung 02.12.2026)
    if (k === 'jc') { ok('Kachel jc: „Werte selbst eingeben“ steckt unter „Mehr“', await p.isVisible('#elMehr') && !(await p.isVisible('#elSelbst'))); await p.click('#elMehr summary'); ok('Kachel jc: Knopf heißt „Für Beratungsstellen: …“', /Für Beratungsstellen/.test(await p.textContent('#elSelbst'))); }
    ok(`Kachel ${k}: erst die Wahl (scannen, einfügen, selbst eingeben), Formular noch zu`, await p.isVisible('#elScan') && await p.isVisible('#elPaste') && await p.isVisible('#elSelbst') && !(await p.isVisible('#' + teil + ' form, #' + teil + ' > .card:nth-child(2)')));
    ok(`Kachel ${k}: Wahl steht unter der Erklärung des Abschnitts`, await p.evaluate((t) => document.querySelector('#' + t + ' > .card:first-child #einlesen') !== null, teil));
    ok(`Kachel ${k}: kein „Beispiel laden“ in der App`, !(await p.isVisible('#' + teil + ' [id$="-beispiel"]')));
    await p.click('#elSelbst');
    ok(`Kachel ${k}: „Werte selbst eingeben“ öffnet das Formular`, await p.isVisible('#' + teil + ' > :nth-child(2)') && !(await p.isVisible('#elSelbst')));
    await p.click('#briefZurueck');
    ok(`Kachel ${k}: Zurück zeigt wieder die Auswahl, Fokus auf der Kachel`, await p.isVisible('#briefKacheln') && !(await p.isVisible('#checkBox')) && await p.evaluate((id) => document.activeElement.id === id, 'brief-' + k));
  }
  // Rechnen im eingebetteten Prüfpaket: Beispiel Grundsicherungsgeld zeigt ein Ergebnis
  await kachel(p, '#brief-jc');
  ok('Einmal geöffnet: beim nächsten Mal ist das Formular gleich offen (Eingaben bleiben)', await p.isVisible('#p-bescheid > :nth-child(2)') && !(await p.isVisible('#elSelbst')));
  if (await p.isVisible('#elSelbst')) await p.click('#elSelbst'); await p.evaluate(() => document.querySelector('#p-bescheid [id$="-beispiel"]').click()); await p.waitForTimeout(100);
  ok('Bescheid-Check rechnet in der App', ((await p.textContent('#p-bescheid')) || '').includes('€'));
  // Über Start wieder zu „Brief bekommen“: „Zurück“ führt zur Auswahl
  await menueKlick(p, '#appnav [data-ansicht=start]'); await p.click('#goBriefe'); if (await p.isVisible('#briefZurueck')) await p.click('#briefZurueck');
  ok('Start → Brief bekommen → Zurück: Auswahl, wieder zugeklappt', await p.isVisible('#briefWahlBtn') && !(await p.isVisible('#briefKacheln')));
  const vorPdf = fehler.length;
  await p.setInputFiles('#elPdfFile', { name: 'kaputt.pdf', mimeType: 'application/pdf', buffer: Buffer.from('kein PDF') });
  await p.waitForSelector('#briefKacheln', { state: 'visible', timeout: 15000 }).catch(() => {});
  // WebKit sperrt bei file:// (Ursprung null) den blob-Worker des PDF-Lesers; nur diese zwei Meldungen und nur aus diesem Schritt zählen nicht
  fehler.push(...fehler.splice(vorPdf).filter((x) => !/^Cannot load blob:null\/|^Cross-origin script load denied/.test(String(x))));
  ok('[brief-wahl-zu] PDF nicht lesbar: Absender-Liste geht von selbst auf, niemand steckt fest', await p.isVisible('#briefKacheln'));
  // Widerspruch mit Bescheiddatum: die Frist steht beim Schreiben, eine Liste gibt es nicht
  await kachel(p, '#brief-pk');
  ok('Pflegekasse: kein zweites Textfeld „Text aus dem Gutachten“', !(await p.isVisible('#pf-text')) && !(await p.isVisible('#pf-lesen')));
  if (await p.isVisible('#elSelbst')) await p.click('#elSelbst'); await p.evaluate(() => window.Stufen.geh('abs')); await p.fill('#pf-datum', BESCHEID); await p.click('#pf-wid-mach');
  ok('Widerspruchsfrist steht beim Schreiben', (await p.textContent('#pf-frist')).includes(BIS), await p.textContent('#pf-frist'));
  ok('Nichts als Frist gespeichert', (await p.evaluate(() => localStorage.getItem('lotse.fristen'))) === null);
  await p.click('#briefZurueck');
  // Brief einlesen gibt es nur in den Kacheln: Text einfügen → Werte gelb markiert, Personen aus „Leistungen“
  await menueKlick(p, '#appnav [data-ansicht=start]'); await p.click('#goLeistungen'); await p.evaluate(() => document.getElementById('p1').click()); await menueKlick(p, '#appnav [data-ansicht=start]'); await p.click('#goBriefe');
  ok('Übersicht: Scannen und Einfügen oben, darunter die Absender', await p.isVisible('#briefWahlBtn') && await p.isVisible('#einlesen') && await p.isVisible('#elScan') && await p.isVisible('#elPaste'));
  // Text auf der Startseite: Bestätigungsschritt, dann „Nein, ändern“ → Auswahl von Absender und Art
  await p.click('#elPaste'); await p.fill('#elText', 'Jobcenter Bamberg Stadt\nDatum: 01.12.2026\nAufforderung zur Mitwirkung\nBitte reichen Sie diese Unterlagen bis spätestens 15. Dezember 2026 ein.\n§§ 60, 66 SGB I'); await p.click('#elLesen');
  ok('[brief-scan] Bestätigungsschritt: „Das ist wahrscheinlich: Brief von: Jobcenter – Aufforderung, Unterlagen nachzureichen. Stimmt das?“', /Das ist wahrscheinlich/.test(await p.textContent('#elVs')) && /Brief von: Jobcenter – Aufforderung, Unterlagen nachzureichen/.test(await p.textContent('#elVsWas')) && /Stimmt das\?/.test(await p.textContent('#elVs')) && await p.isVisible('#elJa') && await p.isVisible('#elAendern'));
  ok('Bestätigungsschritt: noch keine Frist und keine Erklärung, Absender-Liste ausgeblendet', !/15\.12\.2026/.test(await p.textContent('#elErg')) && !(await p.isVisible('#briefKacheln')));
  await p.click('#elAendern');
  ok('„Nein, ändern“: Absender und Art zur Wahl, vorbelegt', await p.isChecked('input[name="elVsAbs"][value="jc"]') && await p.isChecked('input[name="elVsArt"][value="mit"]'));
  await p.check('input[name="elVsArt"][value="anh"]'); await p.click('#elWeiter');
  ok('[brief-r1] Eigene Wahl gilt: Anhörung mit Frist aus dem Brief, keine Widerspruchsfrist', /Anhörung/.test(await p.textContent('#h-briefe')) && /15\.12\.2026/.test(await p.textContent('#elErg')), await p.textContent('#h-briefe'));
  await p.click('#briefZurueck'); if (await p.isVisible('#briefZurueck')) await p.click('#briefZurueck');
  await kachel(p, '#brief-jc'); if (await p.isVisible('#elAnders')) await p.click('#elAnders'); await p.click('#elPaste');
  await p.fill('#elText', 'Jobcenter Musterstadt\nDatum: 12.03.2026\nGrundsicherungsgeld nach dem SGB II\nRegelbedarf 563,00 357,00 920,00\nKosten der Unterkunft und Heizung 755,00\nZahlbetrag 1.501,33');
  await p.click('#elLesen');
  ok('Auch in der Kachel: erst „Stimmt das?“', /Brief von: Jobcenter – Bescheid/.test(await p.textContent('#elVsWas')));
  await p.click('#elJa');
  ok('[brief-scan] Frist erst nach Bestätigung des Datums: Frage statt „Widerspruch bis“', await p.isVisible('#bs-fristbox .pp-datum-ok') && !(await p.isVisible('#bs-fristbox .frist-wann')));
  await p.click('#bs-fristbox .pp-datum-ok');
  ok('Nach „Ja, Datum stimmt“: Frist gerechnet (hier schon vorbei)', !(await p.isVisible('#bs-fristbox .pp-datum-ok')) && /Widerspruch/.test(await p.textContent('#bs-fristbox .pp-frist-aus')), await p.textContent('#bs-fristbox .pp-frist-aus'));
  ok('Eingefügter Jobcenter-Bescheid: Formular offen', await p.isVisible('#p-bescheid > :nth-child(2)'));
  ok('Werte übernommen und markiert', (await p.inputValue('#bs-b-regel')) === '920' && (await p.inputValue('#bs-b-zahl')) === '1501.33' && await p.evaluate(() => document.getElementById('bs-b-kdu').classList.contains('pp-erkannt')));
  ok('Markierung ist sichtbar gelb', (await p.evaluate(() => getComputedStyle(document.getElementById('bs-b-kdu')).backgroundColor)) === 'rgb(255, 246, 214)');
  ok('Datum des Bescheids übernommen', (await p.inputValue('#bs-datum')) === '2026-03-12');
  ok('Haushalt aus „Leistungen“: 1 Erwachsener, 2 Kinder', (await p.locator('#bs-personen tr').count()) === 3);
  ok('Meldung nennt Absender und Zahl der Werte', /Jobcenter.*\d Werte aus deinem Brief/.test(await p.textContent('#elMsg')), await p.textContent('#elMsg'));
  ok('Einlesen sitzt in der geöffneten Prüfung', await p.evaluate(() => document.getElementById('checkBox').contains(document.getElementById('einlesen'))) && /Foto vom Brief wählen/.test(await p.textContent('#elScan')));
  await p.click('#briefZurueck');
  // Wohngeld
  await kachel(p, '#brief-wg'); if (await p.isVisible('#elAnders')) await p.click('#elAnders'); if (!(await p.isVisible('#elText'))) await p.click('#elPaste');
  await p.fill('#elText', 'Wohngeldbehörde\nWohngeld in Höhe von 214,00 EUR monatlich\nzu berücksichtigende Miete 702,00 €\nmonatliches Gesamteinkommen 1.845,20 €'); await p.click('#elLesen'); await p.click('#elJa');
  ok('Wohngeld in der Kachel gelesen', (await p.inputValue('#wg-b-wg')) === '214' && (await p.inputValue('#wg-b-eink')) === '1845.2');
  await p.click('#briefZurueck');
  // Nebenkosten: Posten als Zeilen
  await kachel(p, '#brief-vm'); if (await p.isVisible('#elAnders')) await p.click('#elAnders'); if (!(await p.isVisible('#elText'))) await p.click('#elPaste');
  await p.fill('#elText', 'Betriebskostenabrechnung 2025\nAbrechnungszeitraum: 01.01.2025 bis 31.12.2025\nGrundsteuer 2.400,00 Wohnfläche 240,00\nHausmeister 3.000,00 Wohnfläche 300,00\nIhre Vorauszahlungen gesamt 1.800,00'); await p.click('#elLesen'); await p.click('#elJa');
  ok('Nebenkosten: zwei Posten, Zeitraum', (await p.locator('#nk-posten tr').count()) === 2 && (await p.inputValue('#nk-von')) === '2025-01-01');
  await p.click('#briefZurueck');
  // Aufforderung zur Mitwirkung in der Kachel Jobcenter: Erklärung mit Frist statt Rechnung
  await kachel(p, '#brief-jc'); if (await p.isVisible('#elAnders')) await p.click('#elAnders'); if (!(await p.isVisible('#elText'))) await p.click('#elPaste');
  await p.fill('#elText', 'Mitwirkungspflichten nach § 60 SGB I\nBitte reichen Sie folgende Unterlagen bis zum 15.05.2026 ein.'); await p.click('#elLesen'); await p.click('#elJa');
  ok('Mitwirkung in der Kachel: Erklärung mit Frist', /Unterlagen/.test(await p.textContent('#elErg')) && /15\.05\.2026/.test(await p.textContent('#elErg')));
  await p.click('#briefZurueck');
  // Antragsformular: Kachel zeigt die Formular-Erklärung, Einlesen ist dort nicht doppelt
  await kachel(p, '#brief-ab'); await kachel(p, '#brief-af');
  ok('Kachel Antragsformular zeigt das Formular-Scannen', await p.isVisible('#scan') && !(await p.isVisible('#einlesen')));
  ok('Antragsformular: großer Foto-Knopf statt Dateifeld', await p.isVisible('#scan .sc-foto') && (await p.getAttribute('#sc-file', 'class')).includes('vh'));
  const FORMULAR = 'Antrag auf Wohngeld\n1. Angaben zur antragstellenden Person\nFamilienname, Vorname\nGeburtsdatum\nIBAN\n2. Haushaltsmitglieder\nFamilienstand\n3. Wohnkosten\nGesamtmiete monatlich\nHeizkosten\nWohnfläche in m²\n4. Einkommen\nRenten\nKrankenkasse\nStaatsangehörigkeit\nOrt, Datum, Unterschrift';
  if (!(await p.isVisible('#sc-text'))) await p.click('#sc-pasteBtn'); await p.fill('#sc-text', FORMULAR); await p.click('#sc-local');
  const out = await p.textContent('#sc-out');
  ok('Antragsformular: Name des Formulars erkannt', /Erkannt: Antrag auf Wohngeld/.test(out), out.slice(0, 200));
  ok('Antragsformular: kein Feld geht verloren (Heizkosten, Wohnfläche, Familienstand, Renten)', ['Heizkosten', 'Wohnfläche in m²', 'Familienstand', 'Renten', 'Krankenkasse', 'Staatsangehörigkeit'].every((x) => out.includes(x)));
  ok('Antragsformular: Nummerierung wird weggelassen', !/\b2\. Haushaltsmitglieder/.test(out) && out.includes('Haushaltsmitglieder'));
  ok('Antragsformular: zusammengehörige Felder in einer Karte', (await p.locator('#sc-out .sc-row:has-text("Heizkosten") .sc-labs li').count()) === 3);
  ok('Mit Leistungscheck: Werte zum Abschreiben (Miete 950 €), kein leeres „0 €“', /Warmmiete im Monat: 950 €/.test(out) && !/(^|[^\d.,])0 €/.test(out), out.slice(0, 900));
  ok('Antragsformular: zwei Teile, Abschreiben mit Kopieren und Liste zum Abhaken', (await p.locator('#sc-out .sc-mit [data-scopy]').count()) >= 1 && (await p.locator('#sc-out .sc-hak input[type=checkbox]').count()) >= 3 && /davon \d+ mit Wert aus deinem Check/.test(out));
  ok('Eingefügter Text: keine Vorschau', (await p.locator('#sc-out .sc-vorschau').count()) === 0);
  await p.evaluate(() => { window.__kopie = null; Object.defineProperty(navigator, 'clipboard', { value: { writeText: (v) => { window.__kopie = v; return Promise.resolve(); } }, configurable: true }); });
  await p.click('#sc-out [data-scopy] >> nth=0'); await p.waitForTimeout(100);
  ok('Kopieren: Wert in der Zwischenablage und klare Rückmeldung', !!(await p.evaluate(() => window.__kopie)) && /Kopiert\. Du kannst es jetzt in ein Online-Formular/.test(await p.textContent('#sc-out .sc-kopiert >> nth=0')));
  ok('Antragsformular: Erklärung je Feld zum Aufklappen', (await p.locator('#sc-out details.sc-erkl').count()) >= 5);
  ok('Antragsformular: kein seitliches Scrollen', await breit());
  await p.click('#briefZurueck');
  ok('Zurück aus dem Antragsformular: eine Ebene hoch zur Kachel „Anderer Brief oder Formular“', await p.isVisible('#brief-af') && !(await p.isVisible('#briefKacheln')));
  await p.click('#briefZurueck'); // noch eine Ebene hoch: Übersicht „Von wem ist der Brief?“ (sonst bleibt die Unterebene beim nächsten Öffnen stehen)
  await menueKlick(p, '#appnav [data-ansicht=start]'); await p.click('#goLeistungen');
  ok('Leistungsseite: kein Formular-Scannen und kein Verweis darauf', !(await p.isVisible('#scan')) && (await p.locator('#v-leistungen #scanVerweis, #v-leistungen #scan, #v-leistungen [data-t^="sc."]').count()) === 0);
  // Fremde Sprache: Hinweis „nur auf Deutsch“, Bereiche übersetzt
  await p.evaluate((x) => { const s = document.getElementById('lang'); s.value = x; s.dispatchEvent(new Event('change', { bubbles: true })); }, 'tr'); await menueKlick(p, '#appnav [data-ansicht=start]'); await p.click('#goBriefe'); await kachel(p, '#brief-wg');
  ok('Türkisch: Hinweis, dass Schreiben an Ämter auf Deutsch sind', await p.isVisible('#ppNurDe'));
  ok('Türkisch: Leiste übersetzt', (await p.textContent('#appnav')).includes('Klasörüm'));
  await p.click('#briefZurueck'); await p.evaluate((x) => { const s = document.getElementById('lang'); s.value = x; s.dispatchEvent(new Event('change', { bubbles: true })); }, 'de');
  // Auf dem Computer: Reiter oben, ohne seitliches Scrollen
  await p.setViewportSize({ width: 1280, height: 900 });
  ok('Computer: Kopfzeile mit Menü oben', await p.isVisible('#mnKnopf') && (await p.evaluate(() => document.getElementById('mnKopf').getBoundingClientRect().top)) === 0);
  ok('Computer: kein seitliches Scrollen', await breit());
  // Ganz ohne Leistungscheck (neues Gerät): keine erfundenen Werte, sondern ein Tipp
  const ctx2 = await b.newContext({ viewport: { width: 360, height: 760 }, locale: 'de-DE' }); const q = await ctx2.newPage(); await q.addInitScript(SF_ALLES);
  await q.goto(APP + '#briefe'); await q.waitForTimeout(300); await kachel(q, '#brief-ab'); await kachel(q, '#brief-af');
  if (!(await q.isVisible('#sc-text'))) await q.click('#sc-pasteBtn'); await q.fill('#sc-text', 'Antrag auf Wohngeld\nGesamtmiete monatlich\nEinkommen\nVermögen\nHaushaltsmitglieder'); await q.click('#sc-local');
  const leer = await q.textContent('#sc-out');
  ok('Ohne Leistungscheck: kein „0 €“, keine Haushaltszeile, aber Tipp', !/€/.test(leer) && !/Erwachsene/.test(leer) && /Leistungscheck/.test(leer), leer.slice(0, 400));
  await ctx2.close();
  ok('Keine Skriptfehler', fehler.length === 0, fehler);
  // Widerspruchsbescheid (unabhängige Prüfung 02.12.2026): „Klage bis …“, kein Knopf „Widerspruch schreiben“, Hinweis Rechtsantragstelle
  {
    const ctx3 = await b.newContext({ viewport: { width: 360, height: 760 }, locale: 'de-DE' }); const w = await ctx3.newPage(); await w.addInitScript(SF_ALLES);
    await w.goto(APP); await w.waitForTimeout(300); await w.click('#goBriefe'); await kachel(w, '#brief-jc'); await w.click('#elPaste');
    await w.fill('#elText', 'Jobcenter Musterstadt\nDatum: ' + BESCHEID.split('-').reverse().join('.') + '\nWiderspruchsbescheid\nIhr Widerspruch gegen den Bescheid über Grundsicherungsgeld nach dem SGB II wird zurückgewiesen.\nRechtsbehelfsbelehrung\nGegen diese Entscheidung kann innerhalb eines Monats nach Bekanntgabe Klage beim Sozialgericht erhoben werden.');
    await w.click('#elLesen'); await w.click('#elJa'); await w.click('#bs-fristbox .pp-datum-ok');
    const txt = await w.textContent('#bs-fristbox .pp-frist-aus');
    ok('[brief-r1] Widerspruchsbescheid: „Klage bis“ statt „Widerspruch bis“, Hinweis Rechtsantragstelle', new RegExp('Klage bis ' + BIS.replace(/\./g, '\\.')).test(txt) && !/Widerspruch bis/.test(txt) && /Rechtsantragstelle/.test(txt), txt);
    ok('[brief-r1] Widerspruchsbescheid: Knopf „Widerspruch schreiben“ ausgeblendet', await w.evaluate(() => document.getElementById('bs-wid-mach').hidden));
    await ctx3.close();
  }
  await b.close();
  console.log(f ? `\n${f} von ${n} Prüfungen fehlgeschlagen` : `Bereiche-Test bestanden: ${n} Prüfungen (Startseite, vier Bereiche, Brief prüfen mit 6 Prüfungen, alte Fristen gelöscht, Sprache, Computer)`);
  process.exit(f ? 1 : 0);
})().catch((e) => { console.log('ABSTURZ', e.message); process.exit(1); });
