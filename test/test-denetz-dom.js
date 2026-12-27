// Sicherheitsnetz für Übersetzungen (src/denetz.js, Liste src/lang/denetz/wichtig.json): Bei einer Fremdsprache steht unter
// wichtigen Sätzen (Frist, Warnung, Rechtshinweis, Schritte in „Es ist dringend“) klein der deutsche Originalsatz.
// Deutsch und Einfache Sprache: keine Zeile. Schalter in Einstellungen → Anzeige, Standard an. Aufruf: node test/test-denetz-dom.js
'use strict';
const { JSDOM } = require('jsdom');
const fs = require('fs');
const path = require('path');
const I18N = require('../dist/i18n-start.js');
const html = fs.readFileSync(path.join(__dirname, '..', 'dist', 'solo-start.html'), 'utf8');
const errors = [];
const store = {};
const dom = new JSDOM('<!doctype html><html><head><meta charset="utf-8"></head><body>' + html + '</body></html>', {
  runScripts: 'dangerously', pretendToBeVisual: true,
  beforeParse(w) {
    w.addEventListener('error', (e) => errors.push(String(e.error || e.message)));
    w.HTMLElement.prototype.scrollIntoView = function () {};
    w.scrollTo = function () {};
    Object.defineProperty(w.navigator, 'languages', { value: ['de-DE', 'de'], configurable: true });
    Object.defineProperty(w, 'localStorage', { value: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } }, configurable: true });
  }
});
const w = dom.window, d = w.document, $ = (id) => d.getElementById(id);
let fails = 0;
const check = (n, c, x) => { if (!c) { fails++; console.log('FAIL', n, x || ''); } else console.log('ok  ', n); };
const fire = (el, type) => el.dispatchEvent(new w.Event(type, { bubbles: true }));
const setLang = (c) => { const s = $('lang'); s.value = c; fire(s, 'change'); };
const tick = () => new Promise((r) => setTimeout(r, 0));
const LANGS = ['de', 'en', 'tr', 'ar', 'ru', 'uk', 'pl', 'ro', 'fr', 'fa-AF', 'fa', 'ps', 'so'];
const DN = ['dn.vorsilbe', 'dn.set.label', 'dn.set.t', 'dn.set.nurFremd'];

// Seite mit wichtigen Sätzen in der Auslieferfassung: Ergebnis des Leistungs-Checks (früher „Mahnbescheid“ in Geld und Schulden)
const box = () => $('v-leistungen');
function ergebnisseite() {
  d.querySelector('#appnav button[data-ansicht="start"]').click();
  $('goLeistungen').click();
}
const zeilen = (root) => [...(root || d).querySelectorAll('.de-netz')];

(async () => {
  await tick();
  // Texte und zentrale Liste
  check('Texte (Vorsilbe, Schalter) in allen 13 Sprachen', LANGS.every((l) => DN.every((k) => typeof I18N[l][k] === 'string' && I18N[l][k].length > 1)), LANGS.map((l) => DN.filter((k) => !I18N[l][k]).map((k) => l + ':' + k)).flat().join());
  check('Vorsilbe ist übersetzt (ar „بالألمانية:“, uk „Німецькою:“)', I18N.ar['dn.vorsilbe'] === 'بالألمانية:' && I18N.uk['dn.vorsilbe'] === 'Німецькою:' && I18N.de['dn.vorsilbe'] === 'Deutsch:');
  const ein = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'src', 'lang', 'einfach', 'denetz.json'), 'utf8'));
  check('Einfache Sprache: Schaltertexte vorhanden', DN.every((k) => typeof ein[k] === 'string' && ein[k]));
  const N = w.DeNetz;
  check('Zentrale Liste: Rechtshinweis, Frist und Schritt „Es ist dringend“ wichtig; Knopf/Beschriftung nicht', N && N.istWichtig('rb.satz') && N.istWichtig('gs.d.mahn.frist') && N.istWichtig('gs.d.mahn.schritt.kurz') && N.istWichtig('t.wohngeld.ausschluss') && !N.istWichtig('set.es.label') && !N.istWichtig('el.ks.frist.btn') && !N.istWichtig('gs.frist'));

  // Deutsch: keine Zeile
  $('p1').click(); await tick();
  ergebnisseite(); await tick();
  check('Deutsch: keine deutsche Zeile', zeilen().length === 0, zeilen().length);

  // Arabisch (RTL): Zeile unter Frist und Schritt
  setLang('ar'); await tick();
  ergebnisseite(); await tick();
  const zf = zeilen(box());
  check('Fremdsprache: deutsche Zeilen auf der Ergebnisseite', zf.length > 0, zf.length);
  check('Kein Satz doppelt an derselben Stelle', zf.every((z) => !(z.nextElementSibling && z.nextElementSibling.classList.contains('de-netz') && z.nextElementSibling.getAttribute('data-de') === z.getAttribute('data-de'))));
  const z0 = zf[0];
  check('RTL: Zeile lang="de" dir="ltr", Vorsilbe arabisch mit lang="ar" dir="rtl"', z0 && z0.getAttribute('lang') === 'de' && z0.getAttribute('dir') === 'ltr' && z0.querySelector('.de-netz-v').textContent === 'بالألمانية:' && z0.querySelector('.de-netz-v').getAttribute('lang') === 'ar' && z0.querySelector('.de-netz-v').getAttribute('dir') === 'rtl');
  check('Zeile ist ein kleines <small>, kein Kasten, nur Text', z0 && z0.tagName === 'SMALL' && z0.children.length === 2 && !z0.querySelector('button, a, svg'));
  check('Rechtshinweis „keine Rechtsberatung“ mit deutscher Zeile', $('resRb').nextElementSibling && $('resRb').nextElementSibling.classList.contains('de-netz') && $('resRb').nextElementSibling.getAttribute('data-de') === I18N.de['rb.satz']);
  check('Keine Zeile in Bedienelementen (Knöpfe, Beschriftungen)', !d.querySelector('button .de-netz, label .de-netz, select .de-netz'));
  check('Keine Zeile im Blatt „Für Klient zusammenstellen“ (dort steht Deutsch schon daneben)', !d.querySelector('#klientBlatt .de-netz, #mappe .de-netz, #ergBlatt .de-netz'));

  // Englisch: Sprache wechseln ersetzt Vorsilbe
  setLang('en'); await tick();
  ergebnisseite(); await tick();
  check('[denetz-wechsel] Sprachwechsel: Vorsilbe überall in der neuen Sprache („German:“)', zeilen(box()).length > 0 && zeilen(box()).every((z) => z.querySelector('.de-netz-v').textContent === 'German:'), zeilen(box()).map((z) => z.querySelector('.de-netz-v').textContent + ' ' + z.getAttribute('data-de').slice(0, 60) + ' in ' + (z.closest('[id]') || {}).id).join(' | ').slice(0, 1500));

  // Schalter aus → keine Zeile; an → wieder da
  const btn = $('deNetzBtn');
  check('Schalter vorhanden, Standard an', btn && btn.getAttribute('aria-checked') === 'true' && btn.getAttribute('role') === 'switch');
  btn.click(); await tick();
  check('Schalter aus: keine deutsche Zeile, gespeichert', zeilen().length === 0 && store['lotse.deNetz'] === '0' && btn.getAttribute('aria-checked') === 'false');
  ergebnisseite(); await tick();
  check('Schalter aus: auch nach neuem Zeichnen keine Zeile', zeilen().length === 0);
  btn.click(); await tick();
  check('Schalter wieder an: Zeilen wieder da', zeilen(box()).length > 0 && store['lotse.deNetz'] === '1');

  // Nur deutsch vorhandene Bereiche (NurDeutsch in src/denetz.js): in RTL lang="de" dir="ltr", Hinweis „nur auf Deutsch“ einmal, Zurück richtig herum
  const warte = () => new Promise((r) => setTimeout(r, 80));
  setLang('ar'); await tick();
  d.querySelector('#appnav button[data-ansicht="start"]').click(); $('goBriefe').click(); $('brief-jc').click();
  if (!$('elSelbst').hidden) $('elSelbst').click();
  await warte();
  const form = $('bs-form'), deBlock = (el) => { const l = el && el.closest('[lang]'); return !!l && l.getAttribute('lang') === 'de' && l.closest('[dir]').getAttribute('dir') === 'ltr'; };
  check('ar Brief prüfen: deutsches Formular steht in lang="de" dir="ltr"', deBlock(form.querySelector('legend')) && deBlock(form.querySelector('label[for="bs-miete"]')), form.outerHTML.slice(0, 120));
  check('ar Brief prüfen: Formular als ganzer Block ausgezeichnet, nicht jede Zeile einzeln', form.getAttribute('lang') === 'de' || form.querySelectorAll('[data-nur-de]').length < 12, form.querySelectorAll('[data-nur-de]').length);
  if (process.env.ZEIG) console.log([...$('checkBox').querySelectorAll('[data-nur-de]')].filter((e) => !e.closest('[hidden]')).map((e) => e.tagName + '#' + e.id + '.' + e.className + ' ' + e.textContent.trim().slice(0, 40)).join('\n'));
  check('ar Brief prüfen: übersetzte Überschrift bleibt Arabisch (kein lang="de")', !deBlock($('p-bescheid').querySelector('h2[data-t]')));
  check('ar Brief prüfen: Hinweis „nur auf Deutsch“ genau einmal sichtbar, ohne deutsche Zeile darunter', !$('ppNurDe').hidden && $('ppNurDe').textContent === I18N.ar['briefe.nurDe'] && d.querySelectorAll('.nur-de-hinweis:not([hidden])').length === 1 && !($('ppNurDe').nextElementSibling || {}).classList?.contains('de-netz'));
  check('ar Brief prüfen: Zurück-Knopf nicht im deutschen Block', !deBlock($('briefZurueck')));
  setLang('de'); await tick(); await warte();
  check('Deutsch: keine Auszeichnung „nur Deutsch“ mehr', d.querySelectorAll('[data-nur-de]').length === 0);

  // Zurück auf Deutsch → keine Zeile
  setLang('de'); await tick();
  ergebnisseite(); await tick();
  check('Zurück auf Deutsch: keine Zeile', zeilen().length === 0, zeilen().length);
  check('Deutsch: Schalter erklärt „nur bei anderen Sprachen“', $('deNetzT').textContent === I18N.de['dn.set.nurFremd']);
  check('Keine Fehler im Fenster', errors.length === 0, errors.join(' | '));
  console.log(fails ? fails + ' Fehler' : 'Sicherheitsnetz-Test bestanden');
  process.exit(fails ? 1 : 0);
})();
