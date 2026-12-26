// Gemeinsame Bausteine (src/bausteine.js, Benchmark 01.12.2026), Marke [bausteine]:
// - Fehler nach GOV.UK: Meldung direkt über dem Feld, rot (Klasse feld-fehler), „Fehler:“ für Vorlesefunktionen, aria-invalid,
//   aria-describedby, Fokus ins Feld, verschwindet beim Tippen; mehrere Fehler: Zusammenfassung oben mit Sprunglinks
// - Hilfe an fester Stelle (WCAG 3.2.6): Knopf auf jeder Seite, Fenster als Dialog, Esc schließt, Fokus zurück
// - Große Schrift: html.schrift-gross, Ergebnis-Leiste einklappbar (aria-expanded)
// - Texte in allen 13 Sprachen und in Einfacher Sprache
'use strict';
const fs = require('fs'), path = require('path');
const { JSDOM } = require('jsdom');
const ROOT = path.join(__dirname, '..');
const { LANGS } = require(path.join(ROOT, 'scripts', 'build.js'));
let fehler = 0, n = 0;
const check = (name, ok, info) => { n++; if (!ok) { fehler++; console.log('FAIL [bausteine] ' + name + (info !== undefined ? ' -> ' + JSON.stringify(info) : '')); } };

// ---------- Texte ----------
const KEYS = ['fe.praefix', 'fe.titel', 'hilfe.knopf', 'hilfe.h', 'hilfe.beratung.h', 'hilfe.app.h', 'jump.leiste'];
LANGS.forEach((l) => {
  const f = path.join(ROOT, 'src', 'lang', 'bausteine', l + '.json');
  const o = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {};
  KEYS.forEach((k) => check(l + ': Text ' + k, typeof o[k] === 'string' && o[k].trim(), o[k]));
});
const ein = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'lang', 'einfach', 'bausteine.json'), 'utf8'));
KEYS.forEach((k) => check('Einfache Sprache: ' + k, typeof ein[k] === 'string' && ein[k].trim()));

// ---------- DOM ----------
const dist = fs.readFileSync(path.join(ROOT, 'dist', 'sozialleistungslotse.html'), 'utf8');
function starte() {
  const errors = [], mem = {};
  const dom = new JSDOM('<!doctype html><html><head><meta charset="utf-8"></head><body>' + dist + '</body></html>', {
    runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://solo.test/#start',
    beforeParse(w) {
      w.__SOLO_TEST__ = true; w.HTMLElement.prototype.scrollIntoView = function () {}; w.scrollTo = function () {};
      Object.defineProperty(w, 'localStorage', { value: { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; } }, configurable: true });
      Object.defineProperty(w.navigator, 'languages', { value: ['de-DE'], configurable: true });
      w.addEventListener('error', (e) => errors.push(e.message));
    }
  });
  return { w: dom.window, d: dom.window.document, errors };
}
const warte = (ms) => new Promise((r) => setTimeout(r, ms || 40));
const klick = (w, el) => el.dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));

(async () => {
  const { w, d, errors } = starte();
  await warte(150);
  const $ = (id) => d.getElementById(id);
  const ok = $('firstOk'); if (ok) klick(w, ok);

  // 1) Brief prüfen: „Text lesen“ ohne Text -> Fehler am Feld
  klick(w, $('goBriefe')); await warte(); klick(w, $('brief-jc')); await warte();
  if ($('elPasteBox').hidden) klick(w, $('elPaste'));
  await warte();
  const tx = $('elText'); tx.value = ''; klick(w, $('elLesen')); await warte();
  const fe = $('elText-fehler');
  check('Brief: Fehler-Element über dem Feld', !!fe && fe.nextElementSibling === tx && fe.classList.contains('feld-fehler'), fe && fe.outerHTML.slice(0, 120));
  check('Brief: Fehlertext mit „Fehler:“ für Vorlesefunktionen', !!fe && fe.textContent === 'Fehler: Bitte zuerst Text einfügen.' && fe.querySelector('.vh'), fe && fe.textContent);
  check('Brief: aria-invalid und aria-describedby am Feld', tx.getAttribute('aria-invalid') === 'true' && (tx.getAttribute('aria-describedby') || '').split(' ').includes('elText-fehler'));
  check('Brief: Fokus im Feld', d.activeElement === tx);
  check('Brief: Gruppe mit rotem Balken (hat-fehler)', !!tx.closest('.field.hat-fehler'));
  check('Brief: alte graue Meldung leer', !$('elMsg').textContent.trim(), $('elMsg').textContent);
  tx.value = 'J'; tx.dispatchEvent(new w.Event('input', { bubbles: true })); await warte();
  check('Brief: Tippen nimmt den Fehler weg', !$('elText-fehler') && !tx.hasAttribute('aria-invalid') && !(tx.getAttribute('aria-describedby') || '').includes('elText-fehler') && !tx.closest('.hat-fehler'));

  // 2) Mehrere Fehler: Zusammenfassung oben mit Sprunglinks (Fristen, „Eigene Frist eintragen“)
  klick(w, d.querySelector('#appnav [data-ansicht=ordner]')); await warte();
  const fn = $('orFristNeu'); if (fn) klick(w, fn); await warte(80);
  const form = d.querySelector('.fri-eigen form');
  check('Fristen: Formular da', !!form);
  if (form) {
    form.dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true })); await warte();
    const box = form.querySelector('.fehler-liste');
    const links = box ? [...box.querySelectorAll('a')] : [];
    check('Fristen: Zusammenfassung oben im Formular', !!box && form.firstElementChild === box && box.getAttribute('role') === 'alert');
    check('Fristen: Überschrift „Es gibt ein Problem“', !!box && box.querySelector('h2').textContent === 'Es gibt ein Problem');
    check('Fristen: zwei Sprunglinks zu den Feldern', links.length === 2 && links[0].getAttribute('href') === '#friEigenTitel' && links[1].getAttribute('href') === '#friEigenBis', links.map((a) => a.getAttribute('href')));
    check('Fristen: Fokus auf der Zusammenfassung', d.activeElement === box);
    check('Fristen: beide Felder mit Fehler am Feld', $('friEigenTitel').getAttribute('aria-invalid') === 'true' && $('friEigenBis').getAttribute('aria-invalid') === 'true' && !!$('friEigenTitel-fehler') && !!$('friEigenBis-fehler'));
    if (links[1]) { klick(w, links[1]); await warte(); check('Fristen: Sprunglink setzt den Fokus ins Feld', d.activeElement === $('friEigenBis')); }
    $('friEigenTitel').value = 'Test'; $('friEigenTitel').dispatchEvent(new w.Event('input', { bubbles: true })); await warte();
    check('Fristen: korrigiertes Feld verschwindet aus der Zusammenfassung', form.querySelectorAll('.fehler-liste li').length === 1 && !$('friEigenTitel-fehler'));
  }

  // 3) Hilfe an fester Stelle: auf jeder Seite ein Knopf, Fenster als Dialog
  for (const a of ['start', 'ordner', 'einst']) {
    klick(w, d.querySelector('#appnav [data-ansicht=' + a + ']')); await warte();
    // Menü mit drei Strichen (David 26.12.2026): Hilfe steht auf jeder Seite darin, der Menü-Knopf ist immer zu sehen
    const m = $('mnKnopf'), k = $('navHilfe'); check('Hilfe: Menü-Knopf sichtbar (' + a + ')', w.getComputedStyle(m).display !== 'none' && !m.closest('[hidden]'));
    klick(w, m); await warte(); check('Hilfe: Punkt im geöffneten Menü sichtbar (' + a + ')', w.getComputedStyle(k).display !== 'none' && w.getComputedStyle(k.parentElement).display !== 'none' && k.textContent.trim() === 'Hilfe', [w.getComputedStyle(k).display, w.getComputedStyle(k.parentElement).display]);
    klick(w, m); await warte();
  }
  klick(w, $('mnKnopf')); await warte(); $('navHilfe').focus(); klick(w, $('navHilfe')); await warte();
  const hf = $('hilfeFenster');
  check('Hilfe: Fenster offen, Dialog mit Überschrift', !hf.hidden && hf.getAttribute('role') === 'dialog' && hf.getAttribute('aria-modal') === 'true' && $('hilfeH').textContent === 'Hilfe');
  check('Hilfe: Beratungsstellen genannt', /Caritas/.test(hf.textContent) && /Schuldnerberatung/.test(hf.textContent) && /Pflegestützpunkt/.test(hf.textContent));
  check('Hilfe: Rest der App gesperrt (inert)', $('inhalt').inert === true && $('appnav').inert === true);
  check('Hilfe: Fokus auf der Überschrift', d.activeElement === $('hilfeH'));
  hf.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await warte();
  check('Hilfe: Esc schließt, Fokus zurück auf den Menü-Knopf', hf.hidden && d.activeElement === $('mnKnopf') && !$('inhalt').inert);
  klick(w, $('navHilfe')); await warte(); klick(w, $('hilfeZu')); await warte();
  check('Hilfe: Zurück schließt', hf.hidden);
  klick(w, $('navHilfe')); await warte(); klick(w, d.querySelector('#appnav [data-ansicht=start]')); await warte();
  check('Hilfe: Wechsel der Seite schließt das Fenster', hf.hidden && !$('inhalt').inert);

  // 4) Große Schrift und Ergebnis-Leiste
  w.Bausteine.messen();
  check('Normale Schrift: kein schrift-gross', !d.documentElement.classList.contains('schrift-gross'));
  $('app').classList.add('big'); d.documentElement.classList.add('big'); w.Bausteine.messen();
  check('App-Schalter große Schrift: html.schrift-gross', d.documentElement.classList.contains('schrift-gross'), w.getComputedStyle($('app')).fontSize);
  const jz = $('jumpZu');
  check('Ergebnis-Leiste: Einklapp-Knopf mit Namen und aria-expanded', !!jz && jz.getAttribute('aria-label') === 'Leiste mit dem Ergebnis' && jz.getAttribute('aria-expanded') === 'true');
  klick(w, jz);
  check('Ergebnis-Leiste: eingeklappt', $('jump').classList.contains('zu') && jz.getAttribute('aria-expanded') === 'false');
  klick(w, jz);
  check('Ergebnis-Leiste: wieder offen', !$('jump').classList.contains('zu') && jz.getAttribute('aria-expanded') === 'true');

  // 5) Meldung mit Hinweis (kein Fehler): bisheriger Stil, kein aria-invalid
  const f0 = d.createElement('input'); f0.id = 'testFeld'; const m0 = d.createElement('p'); d.body.appendChild(f0); d.body.appendChild(m0);
  w.Bausteine.meldung(f0, m0, 'Ungewöhnlich hoch', false);
  check('Hinweis: kein Fehler, kein aria-invalid, aber beschrieben', !m0.classList.contains('fehler') && !f0.hasAttribute('aria-invalid') && f0.getAttribute('aria-describedby') === m0.id && m0.textContent === 'Ungewöhnlich hoch');
  w.Bausteine.meldung(f0, m0, '', false);
  check('Hinweis weg: Element versteckt, Beschreibung weg', m0.hidden && !f0.hasAttribute('aria-describedby'));

  check('keine Skriptfehler', errors.length === 0, errors);
  console.log(fehler ? fehler + ' von ' + n + ' Prüfungen fehlgeschlagen' : 'Bausteine-Test bestanden: ' + n + ' Prüfungen');
  process.exit(fehler ? 1 : 0);
})().catch((e) => { console.log('FEHLER', e); process.exit(1); });
