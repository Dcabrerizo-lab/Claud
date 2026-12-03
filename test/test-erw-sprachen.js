// „Brief prüfen“ in der App-Sprache (Erweiterungen-Plan Punkt 7; src/lang/erweiterungen/*.json, erweiterungen/sprache.js)
// 1. Jeder sichtbare feste deutsche Text des Prüfpakets (vorschau.html, vorschau.js; ohne brief-lesen.js und ohne Schreiben an Ämter)
//    und die Knöpfe/Hinweise zum Abgeben der Schreiben (src/app.js) hat einen Schlüssel ppx.* in de.json; keine Altlasten.
// 2. Alle 12 Sprachen: jeder Schlüssel vorhanden, nicht leer, Platzhalter wie im Deutschen; Arabisch, Persisch, Dari, Paschtu mit
//    lateinischen Ziffern. (Zahlen und Paragrafen prüft test/test-sprachen-zahlen.js, Amtsbegriffe test/test.js.)
// 3. In der App: andere Sprache → Formular und Ergebnis übersetzt, Widerspruch bleibt deutsch und förmlich, übersetzte Teile nicht als
//    Deutsch ausgezeichnet; zurück auf Deutsch → deutscher Text.
// Hinweis: keine muttersprachliche Prüfung der Übersetzungen (maschinell erstellt, Stichproben rückübersetzt).
'use strict';
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');
const { alle, norm } = require('./brief-einfach-texte.js');
const ROOT = path.join(__dirname, '..');
const DIR = path.join(ROOT, 'src', 'lang', 'erweiterungen');
const lies = (l) => JSON.parse(fs.readFileSync(path.join(DIR, l + '.json'), 'utf8'));
const SPRACHEN = ['en', 'tr', 'ar', 'ru', 'uk', 'pl', 'ro', 'fr', 'fa-AF', 'fa', 'ps', 'so'];
let n = 0, f = 0;
const ok = (name, c, info) => { n++; if (!c) { f++; console.log('FEHLER', name, info !== undefined ? JSON.stringify(info).slice(0, 400) : ''); } };

// 1. Abdeckung
const DE = lies('de');
const a = alle(), bl = new Set(a.briefLesen);
const roem = (s) => /^[IVX]+$/.test(s); // Mietenstufen I–VII: bleiben
// Schreiben abgeben (src/app.js, SCHREIBEN/ABGEBEN): erscheinen unter „Brief prüfen“
const app = fs.readFileSync(path.join(ROOT, 'src', 'app.js'), 'utf8');
const abg = app.slice(app.indexOf('var ABGEBEN = {'), app.indexOf('};', app.indexOf('var ABGEBEN = {')));
const appTexte = [...abg.matchAll(/: '([^']+)'/g)].map((m) => m[1]).concat([...app.slice(app.indexOf('function schreibenKnopf'), app.indexOf('function schreibenKnoepfe')).matchAll(/knopf\('([^']+)'/g)].map((m) => m[1]));
// Einzelwörter in Kleinschrift hält brief-einfach-texte.js für Kennungen; diese sind sichtbarer Text in vorschau.html
const EINZEL = ['schwanger', 'alleinstehend', 'brutto', 'bis', 'nein'];
const vhtml = fs.readFileSync(path.join(ROOT, 'erweiterungen', 'vorschau.html'), 'utf8');
ok('Einzelwörter stehen noch in vorschau.html', EINZEL.every((x) => vhtml.includes('>' + x + '<')), EINZEL.filter((x) => !vhtml.includes('>' + x + '<')));
const texte = [...new Set(a.statisch.concat(a.skript).filter((t) => !bl.has(t) && !roem(t)).concat(appTexte, EINZEL))];
// Zusätzlich übersetzt: sichtbare Texte aus den Rechen-Modulen (Namen der Posten, Hinweise, „Nicht geprüft“ in bescheid-*.js).
// Sie gelten als vorhanden, wenn sie wörtlich (Platzhalter = beliebiger Wert) in erweiterungen/*.js stehen.
const QUELLEN = fs.readdirSync(path.join(ROOT, 'erweiterungen')).filter((x) => x.endsWith('.js')).map((x) => fs.readFileSync(path.join(ROOT, 'erweiterungen', x), 'utf8')).join('\n');
const imCode = (v) => v.split(/\{\w+\}/).every((teil) => QUELLEN.includes(teil));
const werte = new Set(Object.values(DE).map(norm));
const fehlt = texte.filter((t) => !werte.has(norm(t)));
ok('Jeder sichtbare Text hat einen Schlüssel in src/lang/erweiterungen/de.json', fehlt.length === 0, fehlt.slice(0, 15));
const tset = new Set(texte.map(norm));
const alt = Object.entries(DE).filter(([, v]) => !tset.has(norm(v)) && !imCode(v)).map(([k]) => k);
ok('Keine Schlüssel für Texte, die es nicht mehr gibt', alt.length === 0, alt.slice(0, 15));
ok('Schlüssel nur im Namensraum ppx.', Object.keys(DE).every((k) => /^ppx\.\d{3}$/.test(k)));
ok('Abgeben-Texte aus src/app.js gefunden', appTexte.length >= 6, appTexte);

// 2. Sprachen
const ph = (s) => (String(s).match(/\{\w+\}/g) || []).sort().join();
for (const l of SPRACHEN) {
  const L = lies(l);
  const ohne = Object.keys(DE).filter((k) => typeof L[k] !== 'string' || !L[k].trim());
  ok(l + ': alle ' + Object.keys(DE).length + ' Texte vorhanden', ohne.length === 0, ohne.slice(0, 10));
  ok(l + ': keine überzähligen Schlüssel', Object.keys(L).every((k) => k in DE), Object.keys(L).filter((k) => !(k in DE)));
  const p = Object.keys(DE).filter((k) => L[k] && ph(L[k]) !== ph(DE[k]));
  ok(l + ': Platzhalter wie im Deutschen', p.length === 0, p.map((k) => k + ' ' + L[k]).slice(0, 5));
  if (['ar', 'fa', 'fa-AF', 'ps'].includes(l)) { const z = Object.keys(L).filter((k) => /[٠-٩۰-۹]/.test(L[k])); ok(l + ': lateinische Ziffern', z.length === 0, z); }
  const gleich = Object.keys(DE).filter((k) => L[k] === DE[k] && DE[k].split(' ').length >= 3);
  ok(l + ': längere Texte wirklich übersetzt', gleich.length <= 2, gleich);
}

// 3. In der App (gebaute Datei)
const html = fs.readFileSync(path.join(ROOT, 'dist', 'sozialleistungslotse.html'), 'utf8');
const errors = [], mem = { 'lotse.ack': '1' };
const dom = new JSDOM('<!doctype html><html><head><meta charset="utf-8"></head><body>' + html + '</body></html>', {
  runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://solo.test/#start',
  beforeParse(w) {
    w.__SOLO_TEST__ = true; w.HTMLElement.prototype.scrollIntoView = function () {}; w.scrollTo = function () {};
    Object.defineProperty(w, 'localStorage', { value: { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; } }, configurable: true });
    Object.defineProperty(w.navigator, 'languages', { value: ['de-DE'], configurable: true });
    w.addEventListener('error', (e) => errors.push(String(e.error || e.message)));
  }
});
const w = dom.window, d = w.document, $ = (id) => d.getElementById(id);
const klick = (el) => el.dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
const warte = (ms) => new Promise((r) => setTimeout(r, ms || 0));
const I18N = require('../dist/i18n.js');
setTimeout(async () => {
  ok('Keine Skriptfehler beim Laden', errors.length === 0, errors);
  ok('Wörterbuch in der App (I18N, alle Sprachen)', SPRACHEN.every((l) => I18N[l]['ppx.038'] === lies(l)['ppx.038']));
  klick($('goBriefe')); klick($('brief-jc')); if ($('elSelbst')) klick($('elSelbst'));
  klick($('bs-beispiel')); await warte(30);
  for (const l of ['en', 'ar', 'uk']) {
    const L = lies(l);
    w.__solo.lang(l); await warte(80);
    klick($('bs-beispiel')); await warte(80);
    const t = $('p-bescheid').textContent;
    ok(l + ': Formular übersetzt (Feldname, Hilfe „Wo steht das?“)', t.includes(L['ppx.059']) && t.includes(L['ppx.428']) && !t.includes(DE['ppx.059']), t.slice(0, 300));
    const aria = [...d.querySelectorAll('#p-bescheid [aria-label]')].map((x) => x.getAttribute('aria-label'));
    const re = (s) => new RegExp('^' + s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\\\{1\\\}/, '\\d+') + '$');
    ok(l + ': „Person {1}: Alter“ mit Wert übersetzt (aria-label)', aria.some((x) => re(L['ppx.297']).test(x)), aria.slice(0, 4));
    ok(l + ': „Person {1}: Lohn brutto“: eingesetzter Text übersetzt', aria.some((x) => x.includes(L['ppx.048'])) && !aria.some((x) => x.includes(DE['ppx.048'])), aria.slice(0, 4));
    const lab = [...d.querySelectorAll('#p-bescheid label')].find((x) => x.textContent.includes(L['ppx.059']));
    ok(l + ': übersetzter Text nicht als Deutsch ausgezeichnet', !!lab && !lab.closest('[data-nur-de]'));
    const erg = $('bs-erg').textContent;
    ok(l + ': Ergebnis übersetzt (Name des Postens, „Nicht geprüft“)', erg.includes(L['ppx.483']) && erg.includes(L['ppx.495'].slice(0, 30)) && !erg.includes(DE['ppx.495'].slice(0, 30)), erg.slice(0, 300));
    klick($('bs-wid-mach')); await warte(30);
    ok(l + ': Widerspruch bleibt deutsch und förmlich', /Sehr geehrte Damen und Herren/.test($('bs-wid-text').value));
  }
  w.__solo.lang('de'); await warte(80);
  const t = $('p-bescheid').textContent;
  ok('Zurück auf Deutsch: deutscher Text', t.includes(DE['ppx.059']) && !t.includes(lies('uk')['ppx.059']), t.slice(0, 200));
  ok('Keine Skriptfehler', errors.length === 0, errors);
  console.log(f ? `[erw-sprachen] ${f} von ${n} Prüfungen fehlgeschlagen` : `[erw-sprachen] Brief prüfen in der App-Sprache: alle ${n} Prüfungen bestanden`);
  process.exit(f ? 1 : 0);
}, 300);
