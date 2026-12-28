// Links zu Datenschutz und Nutzungsbedingungen je Gerät (Web, Android, iOS) und Hilfe-Fenster in der Auslieferfassung.
// Übernommen aus test-variante-recht.js und test-sie-dom.js (entfallen 27.12.2026, dort liefen die SoLo-Punkte nur nebenbei). Marke [rechtslinks]
'use strict';
const { JSDOM } = require('jsdom');
const { render } = require('../scripts/build.js');
let n = 0, fehler = 0;
const ck = (name, ok, info) => { n++; if (!ok) { fehler++; console.log('FAIL [rechtslinks] ' + name + (info !== undefined ? ' -> ' + String(info).slice(0, 300) : '')); } };
const warte = (ms) => new Promise((r) => setTimeout(r, ms));
const BASIS = 'https://dcabrerizo-lab.github.io/Claud/';

function app(html, plattform) {
  const js = [], store = { 'lotse.ack': '1', 'lotse-lang': 'de' };
  const dom = new JSDOM('<!doctype html><html><head><meta charset="utf-8"></head><body>' + html + '</body></html>', {
    runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://solo.test/',
    beforeParse(w) {
      w.__SOLO_TEST__ = true;
      w.addEventListener('error', (e) => js.push(String(e.error || e.message)));
      w.HTMLElement.prototype.scrollIntoView = function () {}; w.scrollTo = function () {};
      Object.defineProperty(w.navigator, 'languages', { value: ['de-DE'], configurable: true });
      Object.defineProperty(w, 'localStorage', { value: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } }, configurable: true });
      if (plattform) {
        const st = {};
        w.Capacitor = { getPlatform: () => plattform, isNativePlatform: () => true, Plugins: { Preferences: { get: (o) => Promise.resolve({ value: o.key in st ? st[o.key] : null }), set: (o) => { st[o.key] = o.value; return Promise.resolve(); }, remove: (o) => { delete st[o.key]; return Promise.resolve(); }, keys: () => Promise.resolve({ keys: Object.keys(st) }) } } };
      }
    }
  });
  return { $: (id) => dom.window.document.getElementById(id), js, zu: () => dom.window.close() };
}

(async () => {
  const web = render({ umfang: 'start' }).html, nativ = render({ umfang: 'start', native: true }).html;
  for (const [geraet, datei] of [[null, 'datenschutz.html'], ['android', 'datenschutz.html'], ['ios', 'datenschutz-ios.html']]) {
    const a = app(geraet ? nativ : web, geraet), $ = a.$, name = geraet || 'web';
    await warte(400);
    ck(name + ': beide Datenschutz-Links zeigen auf ' + datei, $('legalDsLink').href === BASIS + datei && $('infoDatenschutz').href === BASIS + datei, $('legalDsLink').href + ' ' + $('infoDatenschutz').href);
    ck(name + ': sichtbarer Text des Links nennt dieselbe Seite', $('legalDsLink').textContent === (BASIS + datei).replace('https://', ''), $('legalDsLink').textContent);
    ck(name + ': beide Links zu den Nutzungsbedingungen da und gleich', /\/nutzungsbedingungen\.html$/.test($('legalNbLink').href) && $('infoNutzung').href === $('legalNbLink').href && $('infoNutzung').parentNode.hidden !== true, $('legalNbLink').href);
    if (!geraet) {
      $('hilfeKnopf').click(); await warte(30);
      ck('Hilfe: Fenster geht auf, mindestens 7 häufige Fragen', !$('hilfeFenster').hidden && $('hilfeFaq').querySelectorAll('details').length >= 7, $('hilfeFaq').querySelectorAll('details').length);
    }
    ck(name + ': keine Skriptfehler', a.js.length === 0, a.js.join(' | '));
    a.zu();
  }
  console.log(fehler ? fehler + ' von ' + n + ' FEHLGESCHLAGEN' : '[rechtslinks] ' + n + ' Prüfungen bestanden');
  process.exit(fehler ? 1 : 0);
})();
