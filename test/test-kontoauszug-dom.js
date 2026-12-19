// Werte vom Kontoauszug übernehmen in der Oberfläche (JSDOM; src/kontoauszug.js):
//  - SoLo Start (ausgelieferte Fassung, Eine App 13.12.2026; ohne Lizenz sichtbar): dezenter Knopf im Einkommens-Teil, Blatt „Werte vom Kontoauszug übernehmen“, Text einfügen, Seite „Das haben wir gefunden“
//    (Betrag, Art, Haken, Feld zum Ändern), nichts vorab angehakt, „unklar“ ohne Haken, IBAN nie sichtbar, Text danach verworfen
//  - Übernahme ins Formular (Netto-Feld, Miete + Heizung, Haken „Das bekomme ich schon“), Abbrechen ändert nichts, nichts Fremdes gespeichert
//  - Einfache Sprache und andere App-Sprachen (Englisch, Arabisch: übersetzt, ohne Hinweis „nur auf Deutsch“)
//  - SoLo Pflege & Rente: kein Knopf, Modul nicht im Paket
//  - erst bei Bedarf (src/kontoauszug-lader.js, Entscheidung David 05.12.2026): nicht im Startteil, nach dem Öffnen voll da, Fehler beim Laden mit Meldung
// Aufruf: node test/test-kontoauszug-dom.js
'use strict';
const { JSDOM } = require('jsdom');
const path = require('path');
const { render, ohneInline } = require(path.join(__dirname, '..', 'scripts', 'build.js'));
let fails = 0, n = 0;
const check = (name, c, x) => { n++; if (!c) { fails++; console.log('FAIL [kontoauszug-dom] ' + name + (x === undefined ? '' : ' -> ' + JSON.stringify(x).slice(0, 500))); } };
const warte = (ms) => new Promise((r) => setTimeout(r, ms || 5));
const sichtbar = (el) => !!el && !el.hidden && !el.closest('[hidden]');

function app(html, extra) {
  const errors = [], store = Object.assign({ 'lotse.ack': '1', 'lotse-lang': 'de', 'lotse.checkWeg': 'alles' }, extra || {});
  const dom = new JSDOM('<!doctype html><html><head><meta charset="utf-8"></head><body>' + html + '</body></html>', {
    runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://solo.test/#leistungen',
    beforeParse(w) {
      w.__SOLO_TEST__ = true;
      w.addEventListener('error', (e) => errors.push(String(e.error || e.message)));
      w.HTMLElement.prototype.scrollIntoView = function () {}; w.scrollTo = function () {}; w.print = function () {};
      w.confirm = () => true;
      Object.defineProperty(w.navigator, 'languages', { value: ['de-DE', 'de'], configurable: true });
      Object.defineProperty(w, 'localStorage', { value: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } }, configurable: true });
    }
  });
  const w = dom.window, d = w.document;
  return { w, d, $: (id) => d.getElementById(id), errors, store, zu: () => w.close() };
}
const TEXT = `Sparkasse Musterstadt Kontoauszug
IBAN DE12 7605 0101 0001 2345 67
02.01.2026 Lohn, Gehalt, Rente 1.850,00
Muster Logistik GmbH
LOHN/GEHALT 12/2025 IBAN DE44 5001 0517 5407 3249 31
03.01.2026 Dauerauftrag -650,00
Hausverwaltung Beispiel GmbH Miete Januar
04.01.2026 Lastschrift -80,00
Gasversorgung Nord Abschlag Erdgas
05.01.2026 Lastschrift -62,00
Stadtwerke Musterstadt Abschlag Strom
08.01.2026 Gutschr. Überweisung 255,00
Familienkasse KINDERGELD 01/2026
10.01.2026 Gutschrift 40,00
Anna Beispiel Geschenk`;
const FALL = { adults: 1, kids: 1, kidsU6: 0, kids14: 0, young: 0, ek1Art: '', miete: '', bezug: {} };
const zeile = (d, art) => d.querySelector('#ka .ka-zeile[data-art="' + art + '"]');
const klick = (el) => el.dispatchEvent(new el.ownerDocument.defaultView.MouseEvent('click', { bubbles: true }));
function fuelle(a, text) {
  klick(a.$('kaTextBtn'));
  a.$('kaText').value = text;
  klick(a.$('kaSuchen'));
}

(async () => {
  const voll = render({ umfang: 'voll' }), start = render({ umfang: 'start' }), pfl = render({ variante: 'pflege' });
  check('Bau: Modul in SoLo Start (und voll), nicht in SoLo Pflege & Rente', /var Kontoauszug = /.test(start.html) && /var Kontoauszug = /.test(voll.html) && !/var Kontoauszug = /.test(pfl.html) && /var KONTOAUSZUG = +true;/.test(start.html) && /var KONTOAUSZUG = false;/.test(pfl.html));

  // Erst bei Bedarf (wie die Ausfüllhilfe): beim Start nur der Lader, Code als gepackter Datenblock (Web) bzw. module/kontoauszug.js (App)
  const sha = (x) => "'sha256-" + require('crypto').createHash('sha256').update(x, 'utf8').digest('base64') + "'";
  const startTeil = (h) => h.replace(/<script type="application\/json" id="solo-(sprache|daten)-[^"]+">[^<]*<\/script>\n/g, '');
  check('Bei Bedarf: Modulcode nicht im Startteil, nur der Lader', /var Kontoauszug = /.test(start.kontoauszugCode) && /function zuordnen/.test(start.kontoauszugCode) && !/function zuordnen|function buchungen/.test(startTeil(start.html)) && /solo-daten-kontoauszug/.test(start.html) && /lader: true/.test(startTeil(start.html)));
  check('Bei Bedarf: CSP erlaubt den Code nur über seine Prüfsumme (keine Fremdquelle dazu)', ohneInline(start.html).hashes.includes(sha(start.kontoauszugCode)) && !/kontoauszug/i.test((start.html.match(/https?:\/\/[^"' )]+/g) || []).filter((u) => /module|kontoauszug/.test(u)).join()));
  check('Bei Bedarf: SoLo Pflege & Rente ohne Code und ohne Datenblock', !pfl.kontoauszugCode && !/solo-daten-kontoauszug|solo-kontoauszug/.test(pfl.html));
  const nat = render({ umfang: 'start', native: true });
  check('Bei Bedarf (App): eigene Datei module/kontoauszug.js, Verweis per meta, kein Datenblock', nat.codeDateien['kontoauszug.js'] === nat.kontoauszugCode && /<meta name="solo-kontoauszug" content="module\/kontoauszug.js">/.test(nat.html) && !/id="solo-daten-kontoauszug"/.test(nat.html) && !/function zuordnen/.test(nat.html));
  // ===== SoLo Start (ausgelieferte Fassung), ohne Lizenz =====
  const a = app(start.html), { d, $, w } = a;
  await warte(30);
  const laderTexte = w.Kontoauszug && w.Kontoauszug.TEXT;
  check('Bei Bedarf: beim Start nur der Lader geladen', w.Kontoauszug && w.Kontoauszug.lader === true && typeof w.Kontoauszug.lesen === 'undefined' && !!$('solo-daten-kontoauszug'));
  check('Start: keine Skriptfehler beim Laden', a.errors.length === 0, a.errors);
  w.__solo.set(FALL); await warte(10);
  const knopf = d.querySelector('[data-ka-einstieg]');
  check('Start: Knopf im Einkommens-Teil, dezent (ghost), Text', knopf && knopf.closest('fieldset') && knopf.closest('fieldset').querySelector('[data-t="ek.intro"]') && /ghost/.test(knopf.className) && knopf.textContent === 'Werte vom Kontoauszug übernehmen', knopf && knopf.outerHTML);
  klick(knopf); await warte(5);
  check('Bei Bedarf: nach dem Öffnen ist das Modul geladen, Datenblock entfernt', typeof w.Kontoauszug.lesen === 'function' && !w.Kontoauszug.lader && !$('solo-daten-kontoauszug'));
  check('Bei Bedarf: Knopftext und Fehlermeldung im Lader wie im Modul (Deutsch, Einfache Sprache)', !!laderTexte && ['knopf', 'ladeFehler'].every((k) => JSON.stringify(laderTexte[k]) === JSON.stringify(w.Kontoauszug.UI[k])), laderTexte);
  check('Blatt offen, Seite im Vordergrund (pm)', sichtbar($('ka')) && $('app').classList.contains('pm') && /Werte vom Kontoauszug übernehmen/.test($('h-ka').textContent));
  check('Blatt: Hinweis „Kontoauszug nicht gesendet, nicht gespeichert“', /Der Kontoauszug wird nicht gesendet und nicht gespeichert/.test($('ka').textContent));
  check('Blatt (Browser): Foto wählen, PDF wählen, Text einfügen', /Foto wählen/.test($('ka').textContent) && /PDF wählen/.test($('ka').textContent) && !!$('kaTextBtn') && $('kaBild').accept === 'image/*' && /pdf/.test($('kaPdf').accept));
  // leerer Text
  klick($('kaTextBtn')); klick($('kaSuchen')); await warte(2);
  check('Leerer Text: Meldung', /Bitte zuerst Text einfügen/.test($('kaMsg').textContent));
  $('kaText').value = TEXT; klick($('kaSuchen')); await warte(5);
  check('Seite „Das haben wir gefunden“', $('h-ka') && $('h-ka').textContent === 'Das haben wir gefunden', $('h-ka') && $('h-ka').textContent);
  check('Text verworfen: kein Eingabefeld mehr mit Text', !$('kaText'));
  const txt = $('ka').textContent;
  check('IBAN und Kontonummern nie sichtbar', !/DE12|DE44|7605|5407|3249|0001 2345/.test(txt) && !/\d{6,}/.test(txt.replace(/\s/g, ' ')), txt.slice(0, 800));
  check('Zeilen: Lohn, Miete, Heizung, Strom, Kindergeld; Geschenk unter „Weitere Eingänge“', zeile(d, 'lohn') && zeile(d, 'miete') && zeile(d, 'heizung') && zeile(d, 'strom') && zeile(d, 'kindergeld') && d.querySelector('#ka .ka-weitere .ka-zeile[data-art="unklar"]'));
  check('Lohn: Betrag 1.850,00 €, Art, Hinweis netto', /Lohn oder Gehalt: 1\.850,00 €/.test(zeile(d, 'lohn').textContent) && /\(netto\)/.test(zeile(d, 'lohn').textContent) && zeile(d, 'lohn').querySelector('select[data-ka-art]').value === 'lohn' && zeile(d, 'lohn').querySelector('input[data-ka-betrag]').value === '1850,00');
  check('Nichts vorab angehakt', [...d.querySelectorAll('#ka input[data-ka-an]')].every((c) => !c.checked));
  check('Unklar und Strom: kein Haken möglich', d.querySelector('#ka .ka-zeile[data-art="unklar"] input[data-ka-an]').disabled && zeile(d, 'strom').querySelector('input[data-ka-an]').disabled && /nicht übernehmen/.test(zeile(d, 'strom').textContent));
  check('Kindergeld: Hinweis auf Haken, kein Betragsfeld', /Das bekomme ich schon/.test(zeile(d, 'kindergeld').textContent) && !zeile(d, 'kindergeld').querySelector('input[data-ka-betrag]'));
  // ohne Haken übernehmen
  klick($('kaOk')); await warte(2);
  check('Ohne Haken: Meldung, nichts übernommen', /mindestens einen Haken/.test($('kaMsg').textContent) && w.__solo.state().ek1Art === '' && sichtbar($('ka')));
  // unklar → Art wählen schaltet den Haken frei
  const sel = d.querySelector('#ka .ka-zeile[data-art="unklar"] select[data-ka-art]');
  sel.value = 'unt'; sel.dispatchEvent(new w.Event('change', { bubbles: true })); await warte(2);
  const unt = zeile(d, 'unt');
  check('Unklar → Art gewählt: Haken frei und gesetzt', unt && !unt.querySelector('input[data-ka-an]').disabled && unt.querySelector('input[data-ka-an]').checked);
  // wieder abwählen (Geschenk soll nicht übernommen werden)
  unt.querySelector('input[data-ka-an]').checked = false; unt.querySelector('input[data-ka-an]').dispatchEvent(new w.Event('change', { bubbles: true }));
  // Haken setzen und Betrag ändern
  const hak = (art) => { const c = zeile(d, art).querySelector('input[data-ka-an]'); c.checked = true; c.dispatchEvent(new w.Event('change', { bubbles: true })); };
  ['lohn', 'miete', 'heizung', 'kindergeld'].forEach(hak);
  check('[kto-r8] Miete: Frage nach Nebenkosten und Heizung', /Ist beides in diesem Betrag enthalten/.test(zeile(d, 'miete').textContent));
  const tipp = (v) => { const i = zeile(d, 'lohn').querySelector('input[data-ka-betrag]'); i.value = v; i.dispatchEvent(new w.Event('input', { bubbles: true })); return [zeile(d, 'lohn').querySelector('.ka-name').textContent.replace(/^.*: /, ''), i.getAttribute('aria-invalid')]; };
  check('[kto-r8] Feld: 1.850 ist 1.850 €, 1,850 ist ungültig', tipp('1.850').join() === '1.850,00 €,false' && tipp('12.500').join() === '12.500,00 €,false' && tipp('1,850').join() === '–,true', [tipp('1.850'), tipp('1,850')]);
  const bt = zeile(d, 'lohn').querySelector('input[data-ka-betrag]'); bt.value = '1.860,50'; bt.dispatchEvent(new w.Event('input', { bubbles: true }));
  check('Betrag geändert: Kopf zeigt neuen Betrag', /1\.860,50 €/.test(zeile(d, 'lohn').querySelector('.ka-name').textContent));
  klick($('kaOk')); await warte(10);
  const s = w.__solo.state();
  check('Übernahme: Lohn als netto (Art lohn, ek1Netto 1860,50, kein Brutto)', s.ek1Art === 'lohn' && s.ek1Netto === 1860.5 && (s.ek1Brutto === '' || s.ek1Brutto == null), { a: s.ek1Art, n: s.ek1Netto, b: s.ek1Brutto });
  check('Übernahme: Miete 650 + Heizung 80 = 730, davon Heizkosten 80', s.miete === 730 && s.heizkosten === 80, { m: s.miete, h: s.heizkosten });
  check('Übernahme: Kindergeld als Haken', s.bezug.kindergeld === true && $('b-kindergeld').checked);
  check('Übernahme: Geschenk (abgewählt) und Strom nicht übernommen', !s.ek1bArt && !(s.ek1bBetrag > 0));
  check('Formular zeigt die Werte', $('ek1Art').value === 'lohn' && /1860,5/.test($('ek1Netto').value) && /730/.test($('miete').value) && $('heizkosten').value.indexOf('80') === 0, [$('ek1Art').value, $('ek1Netto').value, $('miete').value, $('heizkosten').value]);
  check('Blatt geschlossen und geleert, Status am Knopf', $('ka').hidden && !$('ka').textContent && !$('app').classList.contains('pm') && /4 Werte übernommen/.test(d.querySelector('.ka-status').textContent), d.querySelector('.ka-status') && d.querySelector('.ka-status').textContent);
  w.__solo.speichern(); await warte(5);
  const gespeichert = Object.values(a.store).join('\n');
  check('Gespeichert: keine Namen, IBAN oder Buchungstexte aus dem Kontoauszug', !/Muster Logistik|Hausverwaltung Beispiel|DE12|DE44|Anna Beispiel|Kontoauszug/.test(gespeichert));
  check('Keine Skriptfehler im Ablauf', a.errors.length === 0, a.errors);

  // Abbrechen ändert nichts
  klick(d.querySelector('[data-ka-einstieg]')); await warte(5);
  fuelle(a, '05.02.2026 Gutschrift Deutsche Rentenversicherung Rente 02/2026 900,00'); await warte(5);
  const c = zeile(d, 'rente').querySelector('input[data-ka-an]'); c.checked = true; c.dispatchEvent(new w.Event('change', { bubbles: true }));
  klick($('kaAbbrechen')); await warte(5);
  check('Abbrechen: nichts übernommen, Blatt zu', w.__solo.state().ek1bArt !== 'rente' && w.__solo.state().ek1Art === 'lohn' && $('ka').hidden);
  // Zweites Einkommen: Rente zusätzlich zum Lohn
  klick(d.querySelector('[data-ka-einstieg]')); await warte(5);
  fuelle(a, '05.02.2026 Gutschrift Deutsche Rentenversicherung Rente 02/2026 300,00'); await warte(5);
  const c2 = zeile(d, 'rente').querySelector('input[data-ka-an]'); c2.checked = true; c2.dispatchEvent(new w.Event('change', { bubbles: true }));
  check('Bisheriger Wert wird nicht angezeigt, wenn die Art im Check noch fehlt', !/Jetzt im Check eingetragen/.test(zeile(d, 'rente').textContent));
  klick($('kaOk')); await warte(10);
  check('Rente als zweites Einkommen (Hauptfeld Lohn bleibt)', w.__solo.state().ek1Art === 'lohn' && w.__solo.state().ek1bArt === 'rente' && w.__solo.state().ek1bBetrag === 300, [w.__solo.state().ek1bArt, w.__solo.state().ek1bBetrag]);
  // Nichts gefunden
  klick(d.querySelector('[data-ka-einstieg]')); await warte(5);
  fuelle(a, 'Hallo, das ist kein Kontoauszug.'); await warte(5);
  check('Nichts gefunden: Meldung, Eingabeseite bleibt', /keine passenden Beträge/.test($('kaMsg').textContent) && !!$('kaTextBtn'));
  // Zurück-Taste schließt das Blatt
  if (w.SoloNav && w.SoloNav.zurueck) w.SoloNav.zurueck(); else klick($('kaClose') || d.querySelector('#ka button'));
  await warte(5);
  check('Zurück schließt das Blatt', $('ka').hidden);
  // Einfache Sprache
  $('einfacheSpracheBtn').click(); await warte(10);
  check('Einfache Sprache: Knopftext', d.querySelector('[data-ka-einstieg]').textContent === 'Werte vom Konto-Auszug nehmen', d.querySelector('[data-ka-einstieg]').textContent);
  klick(d.querySelector('[data-ka-einstieg]')); await warte(5);
  check('Einfache Sprache: Blatt', /SoLo schickt den Konto-Auszug nicht weg/.test($('ka').textContent));
  klick(d.querySelector('#ka button')); await warte(5);
  // andere Sprachen (Übersetzungen src/lang/kontoauszug/<Sprache>.json): Text in der App-Sprache, kein Hinweis „nur auf Deutsch“
  const EN = require(path.join(__dirname, '..', 'src', 'lang', 'kontoauszug', 'en.json')), AR = require(path.join(__dirname, '..', 'src', 'lang', 'kontoauszug', 'ar.json'));
  w.__solo.lang('en'); await warte(10);
  check('Englisch: Knopf übersetzt, ohne lang="de"', d.querySelector('[data-ka-einstieg]').textContent === EN['kto.ui.knopf'] && !d.querySelector('[data-ka-einstieg]').hasAttribute('lang'), d.querySelector('[data-ka-einstieg]').outerHTML);
  klick(d.querySelector('[data-ka-einstieg]')); await warte(5);
  check('Englisch: Blatt übersetzt, kein Hinweis „nur Deutsch“, kein lang="de"', $('h-ka').textContent === EN['kto.ui.h'] && $('ka').textContent.includes(EN['kto.ui.intro']) && !d.querySelector('#ka .ka-nurde') && !d.querySelector('#ka .ka-inhalt').hasAttribute('lang'), $('ka').textContent.slice(0, 300));
  fuelle(a, TEXT); await warte(5);
  const enTxt = $('ka').textContent, enArt = zeile(d, 'kindergeld') && zeile(d, 'kindergeld').querySelector('select');
  check('Englisch: Seite „Das haben wir gefunden“ übersetzt (Überschrift, Hinweise, Arten)', $('h-ka').textContent === EN['kto.ui.gefunden'] && enTxt.includes(EN['kto.ui.strom']) && enTxt.includes(EN['kto.art.lohn']) && !/Das haben wir gefunden|Strom fragt/.test(enTxt), enTxt.slice(0, 500));
  check('Englisch: Auswahl der Art übersetzt', !enArt || [...enArt.options].some((o) => o.textContent === EN['kto.art.kindergeld']), enArt && [...enArt.options].map((o) => o.textContent));
  check('Englisch: IBAN auch hier nie sichtbar', !/DE12|DE44|7605|5407|3249/.test(enTxt));
  klick($('kaAbbr') || d.querySelector('#ka button')); await warte(5);
  if (!$('ka').hidden) { klick(d.querySelector('#ka button')); await warte(5); }
  w.__solo.lang('ar'); await warte(10);
  check('Arabisch: Knopf übersetzt', d.querySelector('[data-ka-einstieg]').textContent === AR['kto.ui.knopf'] && !d.querySelector('[data-ka-einstieg]').hasAttribute('lang'));
  klick(d.querySelector('[data-ka-einstieg]')); await warte(5);
  const kaIn = d.querySelector('#ka .ka-inhalt');
  check('Arabisch: Blatt übersetzt, ohne Hinweis, Schreibrichtung der App (kein dir="ltr")', $('h-ka').textContent === AR['kto.ui.h'] && $('ka').textContent.includes(AR['kto.ui.tipp']) && !d.querySelector('#ka .ka-nurde') && !kaIn.hasAttribute('dir') && d.documentElement.getAttribute('dir') === 'rtl', [d.documentElement.getAttribute('dir'), kaIn.outerHTML.slice(0, 120)]);
  fuelle(a, TEXT); await warte(5);
  check('Arabisch: Seite „Das haben wir gefunden“ übersetzt', $('h-ka').textContent === AR['kto.ui.gefunden'] && $('ka').textContent.includes(AR['kto.art.heizung']), $('ka').textContent.slice(0, 300));
  check('Keine Skriptfehler (Sprachen)', a.errors.length === 0, a.errors);
  a.zu();

  // Zwei Erwachsene: Auswahl „Für wen?“
  const b = app(start.html); await warte(30);
  b.w.__solo.set(Object.assign({}, FALL, { adults: 2 })); await warte(10);
  klick(b.d.querySelector('[data-ka-einstieg]')); await warte(5);
  fuelle(b, '28.04.2026 Zahlungseingang Autohaus Beispiel AG Gehalt April 2.250,00'); await warte(5);
  const ps = b.d.querySelector('#ka select[data-ka-person]');
  check('Zwei Erwachsene: Auswahl „Für wen?“', !!ps);
  if (ps) { ps.value = '2'; ps.dispatchEvent(new b.w.Event('change', { bubbles: true })); await warte(2); }
  const c3 = b.d.querySelector('#ka .ka-zeile[data-art="lohn"] input[data-ka-an]'); c3.checked = true; c3.dispatchEvent(new b.w.Event('change', { bubbles: true }));
  klick(b.$('kaOk')); await warte(10);
  check('Zwei Erwachsene: Lohn bei Person 2', b.w.__solo.state().ek2Art === 'lohn' && b.w.__solo.state().ek2Netto === 2250 && !b.w.__solo.state().ek1Art, [b.w.__solo.state().ek1Art, b.w.__solo.state().ek2Art]);
  check('Zwei Erwachsene: keine Skriptfehler', b.errors.length === 0, b.errors);
  b.zu();

  // Frage für Frage: Knopf auf der Einkommensfrage, Übernahme setzt die Antwort
  const f = app(start.html, { 'lotse.checkWeg': 'schritt' }); await warte(30);
  f.w.__solo.set(FALL); await warte(10);
  const gesprungen = f.w.Schritte.angeben(['ek1Art']); await warte(10);
  const fk = f.d.querySelector('#schritte [data-ka-einstieg]');
  check('Frage für Frage: Knopf auf der Einkommensfrage', gesprungen && f.w.Schritte.pos() === 'ek1Art' && sichtbar(fk), [gesprungen, f.w.Schritte.pos()]);
  if (fk) {
    klick(fk); await warte(5);
    fuelle(f, '02.01.2026 Gutschrift Deutsche Rentenversicherung Rente 01/2026 1.010,00'); await warte(5);
    const c4 = f.d.querySelector('#ka .ka-zeile[data-art="rente"] input[data-ka-an]'); c4.checked = true; c4.dispatchEvent(new f.w.Event('change', { bubbles: true }));
    klick(f.$('kaOk')); await warte(10);
    check('Frage für Frage: Rente übernommen, Knopf und Status wieder da', f.w.__solo.state().ek1Art === 'rente' && f.w.__solo.state().ek1Netto === 1010 && sichtbar(f.d.querySelector('#schritte [data-ka-einstieg]')) && /1 Wert übernommen/.test(f.d.querySelector('#schritte .ka-status').textContent), [f.w.__solo.state().ek1Art, f.w.Schritte.pos()]);
  }
  check('Frage für Frage: keine Skriptfehler', f.errors.length === 0, f.errors);
  f.zu();

  // Fehler beim Laden (Datenblock beschädigt): verständliche Meldung am Knopf, keine leere Seite, App bleibt bedienbar
  {
    const kaputt = start.html.replace(/(<script type="application\/json" id="solo-daten-kontoauszug">)[^<]*/, '$1["deflate-raw",10,"AAAA"]');
    const x = app(kaputt); await warte(30);
    x.w.__solo.set(FALL); await warte(10);
    klick(x.d.querySelector('[data-ka-einstieg]')); await warte(5);
    const st = x.d.querySelector('.ka-status');
    check('Ladefehler: Meldung am Knopf sichtbar und verständlich', st && !st.hidden && /Das hat nicht geklappt\. Bitte öffne SoLo neu/.test(st.textContent), st && st.outerHTML);
    check('Ladefehler: keine leere Seite (Blatt zu, Formular sichtbar, kein pm)', (!x.$('ka') || x.$('ka').hidden) && !x.$('app').classList.contains('pm') && sichtbar(x.d.querySelector('[data-t="ek.intro"]')));
    check('Ladefehler: Zurück-Taste und Sprache ohne Fehler', (x.w.__solo.lang('en'), true) && x.d.querySelector('[data-ka-einstieg]').textContent === require(path.join(__dirname, '..', 'src', 'lang', 'kontoauszug', 'en.json'))['kto.ui.knopf']);
    check('Ladefehler: keine Skriptfehler', x.errors.length === 0, x.errors);
    x.zu();
  }

  // ===== SoLo Pflege & Rente: kein Knopf =====
  for (const [name, html] of [['Pflege', pfl.html]]) {
    const x = app(html); await warte(30);
    x.w.__solo.set(FALL); await warte(10);
    check(name + ': kein Knopf, kein Blatt', !x.d.querySelector('[data-ka-einstieg]') && !x.$('ka') && typeof x.w.Kontoauszug === 'undefined');
    check(name + ': keine Skriptfehler', x.errors.length === 0, x.errors);
    x.zu();
  }

  console.log(fails ? fails + ' von ' + n + ' Prüfungen fehlgeschlagen' : 'kontoauszug-dom: ' + n + ' Prüfungen ok');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.log('FAIL [kontoauszug-dom] Absturz', e && e.stack); process.exit(1); });
