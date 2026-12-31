// Ausfüllhilfe in der Oberfläche (JSDOM; src/ausfuellhilfe.js), geprüft an der ausgelieferten Fassung SoLo Start (Eine App, 13.12.2026):
//  - SoLo Start: Knopf je Antrag in der Antragsmappe, Blatt über der Mappe, „Das zählt jetzt“, Abschnitte zum Aufklappen,
//    Werte aus dem Check mit Kopier-Knopf (Zwischenablage), Quelle an jeder Frage, Zurück führt in die Mappe
//  - Brief-Karte „Antragsformular“ (#afStart): Knopf „Selbst ausfüllen, SoLo erklärt das Formular“ → Auswahl der 5 Anträge
//  - Einfache Sprache und andere App-Sprache (deutscher Text mit Hinweis „nur auf Deutsch“)
//  - Prozesskette Check → Antragsmappe → Ausfüllhilfe → zurück, mit eingebauten Fehlern: fehlender Wert wird nicht erfunden, geänderter Wert
//    erscheint neu (nichts Veraltetes); ohne Lizenz sichtbar, ohne Berater-Inhalte ([ansicht-rs]); SoLo Pflege & Rente: aus
// Marke [kette-ausfuellhilfe]: Ablauf Check → Antragsmappe → Ausfüllhilfe → zurück zur Mappe (docs/ABLAEUFE.md A30)
// Aufruf: node test/test-ausfuellhilfe-dom.js
'use strict';
const { JSDOM } = require('jsdom');
const path = require('path');
const { render, ohneInline } = require(path.join(__dirname, '..', 'scripts', 'build.js'));
let fails = 0, n = 0;
const check = (name, c, x) => { n++; if (!c) { fails++; console.log('FAIL [ausfuellhilfe-dom] ' + name + (x === undefined ? '' : ' -> ' + JSON.stringify(x).slice(0, 400))); } };
const warte = (ms) => new Promise((r) => setTimeout(r, ms || 5));
const sichtbar = (el) => !!el && !el.hidden && !el.closest('[hidden], .umfang-aus');

function app(html) {
  const errors = [], ablage = [], store = {};
  const dom = new JSDOM('<!doctype html><html><head><meta charset="utf-8"></head><body>' + html + '</body></html>', {
    runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://solo.test/#start',
    beforeParse(w) {
      w.__SOLO_TEST__ = true;
      w.addEventListener('error', (e) => errors.push(String(e.error || e.message)));
      w.HTMLElement.prototype.scrollIntoView = function () {}; w.scrollTo = function () {}; w.print = function () {};
      w.confirm = () => true;
      Object.defineProperty(w.navigator, 'languages', { value: ['de-DE', 'de'], configurable: true });
      Object.defineProperty(w.navigator, 'clipboard', { value: { writeText: (s) => { ablage.push(s); return Promise.resolve(); } }, configurable: true });
      Object.defineProperty(w, 'localStorage', { value: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } }, configurable: true });
    }
  });
  const w = dom.window, d = w.document;
  return { w, d, $: (id) => d.getElementById(id), errors, ablage, zu: () => w.close() };
}
const FALL = { adults: 1, kids: 1, ek1Art: 'lohn', ek1Brutto: 1100, ek1Netto: 900, brutto: 1100, netto: 900, miete: 900, heizkosten: 110, mietstufe: '3', vermoegen: 500, plz: '91054', bundesland: 'BY' };
function person(a) {
  [['p-name', 'Maria Muster'], ['p-strasse', 'Hauptstr. 1a'], ['p-ort', '91054 Erlangen']].forEach(([id, v]) => { const e = a.$(id); e.value = v; e.dispatchEvent(new a.w.Event('input', { bubbles: true })); });
}

(async () => {
  const voll = render({ umfang: 'voll' }), start = render({ umfang: 'start' }), pfl = render({ variante: 'pflege' });
  const I18N = new Function(start.i18n.replace('if (typeof module !== "undefined") module.exports = I18N;', '') + '; return I18N;')();
  check('Bau: Modul erst bei Bedarf (Lader beim Start, Code als gepackter Datenblock, in der CSP über Prüfsumme)', /id="solo-daten-ausfuellhilfe"/.test(start.html) && /var AusfuellhilfeDaten = /.test(start.ausfuellhilfeCode) && !/var AusfuellhilfeDaten = /.test(start.html) &&
    ohneInline(start.html).hashes.includes("'sha256-" + require('crypto').createHash('sha256').update(start.ausfuellhilfeCode, 'utf8').digest('base64') + "'") && !pfl.ausfuellhilfeCode && !/solo-daten-ausfuellhilfe/.test(pfl.html));
  check('Bau: „PDF direkt ausfüllen“ nicht übernommen', !/PdfAusfuellen = /.test(start.ausfuellhilfeCode + voll.ausfuellhilfeCode));
  check('Bau: Modul und Schalter in SoLo Start (und voll), nicht in SoLo Pflege & Rente', /var Ausfuellhilfe = /.test(start.html) && /var Ausfuellhilfe = /.test(voll.html) && !/var Ausfuellhilfe = /.test(pfl.html) && /var AUSFUELLHILFE = +true;/.test(start.html) && /var AUSFUELLHILFE = false;/.test(pfl.html));

  // ===== SoLo Start (ausgelieferte Fassung), ohne Lizenz =====
  const a = app(start.html), { d, $, w } = a;
  await warte(30); w.__solo.lang('de'); await warte(5);
  check('Start: keine Skriptfehler beim Laden', a.errors.length === 0, a.errors);
  w.__solo.set(FALL); await warte(10);
  person(a); await warte(5);
  w.SoloMappe.oeffnenMit('ggeld'); await warte(10);
  check('Mappe offen', sichtbar($('mappe')));
  const knoepfe = [...d.querySelectorAll('#mappe [data-afh]')].map((b) => b.getAttribute('data-afh'));
  check('Mappe: Knopf „Antragsformular ausfüllen“ beim Grundsicherungsgeld', knoepfe.includes('ggeld') && d.querySelector('#mappe [data-afh="ggeld"]').textContent === I18N.de['briefe.formular'], knoepfe);
  check('Mappe: je Antrag höchstens ein Knopf', new Set(knoepfe).size === knoepfe.length, knoepfe);
  d.querySelector('#mappe [data-afh="ggeld"]').click(); await warte(10);
  const afh = $('afh');
  check('Ausfüllhilfe offen, Mappe verdeckt', sichtbar(afh) && $('mappe').hidden);
  check('Überschrift Grundsicherungsgeld', /Grundsicherungsgeld/.test(afh.querySelector('h2').textContent));
  const jetzt = afh.querySelector('[data-afh-jetzt="ggeld"]');
  check('Erst was jetzt zählt: Karte oben, mit amtlichem Formular-Link und Fassung', !!jetzt && afh.querySelector('.afh-inhalt').children[2] === jetzt && /arbeitsagentur\.de/.test(jetzt.querySelector('a.btn').href) && /10\/2026/.test(jetzt.textContent));
  check('Anlagen nach den Angaben (aus der Antragsmappe)', /Anlage KDU/.test((afh.querySelector('.afh-anlagen') || {}).textContent || ''));
  const abschnitte = [...afh.querySelectorAll('details.afh-abschnitt')];
  check('Abschnitte als aufklappbare Karten, zu Beginn zu', abschnitte.length >= 8 && abschnitte.every((x) => !x.open), abschnitte.length);
  check('Jede Frage mit Quelle (Link und Stand)', [...afh.querySelectorAll('.afh-frage')].every((f) => f.querySelector('.afh-quelle a[href^="https://"]') && /Stand/.test(f.querySelector('.afh-quelle').textContent)));
  const name = afh.querySelector('[data-afh-abschnitt="a"] [data-afh-wert="vorname"]');
  check('Wert aus dem Check: Vorname', !!name && /Maria/.test(name.textContent));
  // [ansicht-rs] Ohne Lizenz: keine Berater-Inhalte in der Ausfüllhilfe (kein „Für Fachkräfte“, kein Beratungsmodus, keine Profi-Teile)
  check('[ansicht-rs] Ausfüllhilfe ohne Lizenz sichtbar und ohne Berater-Inhalte', sichtbar(afh) && !/Für Fachkräfte|Beratungsmodus|Profi-Lizenz/.test(afh.textContent) && !afh.querySelector('.nur-profi, [data-profi], .fach-nur'));
  const miete = afh.querySelector('[data-afh-abschnitt="kdu"] [data-afh-wert="miete"]');
  check('Wert aus dem Check: Miete 900,00 €', !!miete && /900,00 €/.test(miete.textContent), miete && miete.textContent);
  miete.querySelector('[data-afh-kopie]').click(); await warte(10);
  check('Kopier-Knopf: Wert in der Zwischenablage, Meldung', a.ablage[a.ablage.length - 1] === '900,00' && miete.querySelector('.sc-kopiert').textContent === I18N.de['sc.kopiert'], a.ablage);
  const heiz = afh.querySelector('[data-afh-abschnitt="kdu"] [data-afh-wert="heizkosten"]');
  check('Wert aus dem Check: Heizkosten 110,00', !!heiz && /110,00/.test(heiz.textContent));
  check('Details aufklappbar: Unterlagen und typische Fehler', !!afh.querySelector('[data-afh-frage="miete"] details.mehr') && /Grundmiete/.test(afh.querySelector('[data-afh-frage="miete"] details.mehr').textContent));
  // Einfache Sprache
  $('einfacheSpracheBtn').click(); await warte(10);
  check('Einfache Sprache: Ausfüllhilfe neu gezeichnet', /Das ist jetzt wichtig/.test(afh.textContent) && /Kalt-Miete/.test(afh.textContent));
  $('einfacheSpracheBtn').click(); await warte(10);
  // Zurück: in die Mappe
  $('afhClose').click(); await warte(10);
  check('Zurück: Ausfüllhilfe zu, Mappe wieder da', afh.hidden && sichtbar($('mappe')));
  // Andere App-Sprache: deutscher Text mit Hinweis
  d.querySelector('#mappe [data-afh="ggeld"]').click(); await warte(5);
  w.__solo.lang('en'); await warte(20);
  // Seit 03.12.2026 übersetzt (src/lang/ausfuellhilfe/): kein Hinweis „nur auf Deutsch“; Quellen und Werte bleiben deutsch ausgezeichnet
  check('Englisch: Inhalt übersetzt, kein Hinweis „nur auf Deutsch“, Quellen und Werte lang="de"', !afh.querySelector('.afh-nurde') && afh.querySelector('.afh-inhalt').getAttribute('lang') !== 'de' &&
    afh.querySelector('h2').textContent === I18N.en['afh.ggeld.titel'] && afh.querySelector('[data-afh-jetzt] h3').textContent === I18N.en['afh.ui.jetzt'] &&
    afh.querySelector('[data-afh-kopie]').textContent === I18N.en['sc.copy'] && afh.querySelector('.afh-quelle a').getAttribute('lang') === 'de' && afh.querySelector('.afh-wert-v').getAttribute('lang') === 'de', afh.querySelector('h2').textContent);
  w.__solo.lang('ar'); await warte(20);
  check('Arabisch: Inhalt übersetzt, Schreibrichtung der App (rtl), Vordruck-Kürzel bleiben', !afh.querySelector('.afh-nurde') && afh.querySelector('h2').textContent === I18N.ar['afh.ggeld.titel'] && /Anlage KDU/.test(afh.textContent));
  w.__solo.lang('de'); await warte(20);
  $('afhClose').click(); await warte(5);
  // Prozesskette mit eingebauten Fehlern: Miete im Check geändert → neuer Wert; Miete gelöscht → kein Wert erfunden
  w.__solo.set(Object.assign({}, FALL, { miete: 750 })); await warte(10);
  w.SoloMappe.oeffnenMit('ggeld'); await warte(10);
  d.querySelector('#mappe [data-afh="ggeld"]').click(); await warte(10);
  const m2 = afh.querySelector('[data-afh-abschnitt="kdu"] [data-afh-wert="miete"]');
  check('[kette-ausfuellhilfe] geänderte Miete (750,00 €) erscheint, alter Wert 900,00 € nicht mehr', !!m2 && /750,00 €/.test(m2.textContent) && !/900,00/.test(afh.querySelector('[data-afh-abschnitt="kdu"]').textContent), m2 && m2.textContent);
  $('afhClose').click(); await warte(5);
  w.__solo.set(Object.assign({}, FALL, { miete: '' })); await warte(10);
  w.SoloMappe.oeffnenMit('ggeld'); await warte(10);
  const kb = d.querySelector('#mappe [data-afh="ggeld"]');
  if (kb) { kb.click(); await warte(10); }
  check('[kette-ausfuellhilfe] Gegenprobe: ohne Miete im Check wird kein Mietwert angezeigt (nichts erfunden)', !afh.querySelector('[data-afh-wert="miete"]'));
  if (kb) { $('afhClose').click(); await warte(5); }
  check('Zurück aus der Ausfüllhilfe: Mappe wieder da, Angaben unverändert (kein Datenverlust)', sichtbar($('mappe')) && w.__solo.state().kids === 1 && w.__solo.state().ek1Netto === 900);
  w.__solo.set(FALL); await warte(10);
  // Brief-Karte „Antragsformular“ → Auswahl
  const ein = $('afStart').querySelector('[data-afh-einstieg]');
  check('Brief „Antragsformular“ (#afStart): Knopf „Selbst ausfüllen, SoLo erklärt das Formular“', !!ein && ein.textContent === I18N.de['af.start.selbst']);
  ein.click(); await warte(10);
  const wahl = [...afh.querySelectorAll('[data-afh-wahl]')].map((b) => b.getAttribute('data-afh-wahl'));
  check('Auswahl: alle 5 Anträge', wahl.length === 5 && ['ggeld', 'wohngeld', 'kiz', 'pflege', 'gsa'].every((x) => wahl.includes(x)), wahl);
  check('Auswahl: passende Anträge laut Check vorn und markiert', afh.querySelector('[data-afh-wahl] .afh-passt') && afh.querySelector('[data-afh-wahl]').querySelector('.afh-passt'));
  afh.querySelector('[data-afh-wahl="wohngeld"]').click(); await warte(10);
  check('Wohngeld (Bayern): Warmmiete zum Abschreiben, Formularseite Bayern', /900,00/.test((afh.querySelector('[data-afh-frage="miete"] [data-afh-wert="miete"]') || {}).textContent || '') && /stmb\.bayern\.de/.test(afh.querySelector('[data-afh-jetzt] a.btn').href));
  afh.querySelector('.afh-inhalt .btns .btn').click(); await warte(5);
  check('„Anderer Antrag“ führt zur Auswahl', afh.querySelectorAll('[data-afh-wahl]').length === 5);
  afh.querySelector('[data-afh-wahl="pflege"]').click(); await warte(5);
  check('Pflegegrad: Hinweis „kein einheitlicher Vordruck“, Link gesund.bund.de', /keinen einheitlichen amtlichen Vordruck/.test(afh.textContent) && /gesund\.bund\.de/.test(afh.querySelector('[data-afh-jetzt] a.btn').href));
  $('afhClose').click(); await warte(5);
  check('Zurück aus der Auswahl ohne Mappe: Blatt zu', afh.hidden);
  check('Start: keine Skriptfehler', a.errors.length === 0, a.errors);
  a.zu();

  // ===== Volle Fassung (nicht ausgeliefert, gemeinsamer Code): Einstieg in der Brief-Karte #scan =====
  const v = app(voll.html);
  await warte(30); v.w.__solo.lang('de'); await warte(5);
  check('Voll: Einstieg in #scan, keine Skriptfehler', !!v.$('scan').querySelector('[data-afh-einstieg]') && v.errors.length === 0, v.errors);
  v.zu();

  console.log(fails ? fails + ' von ' + n + ' Prüfungen FEHLGESCHLAGEN (ausfuellhilfe-dom)' : 'Ausfüllhilfe (Oberfläche): alle ' + n + ' Prüfungen bestanden');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.log('FAIL [ausfuellhilfe-dom] Abbruch: ' + (e && e.stack)); process.exit(1); });
