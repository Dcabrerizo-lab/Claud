// SoLo Pflege & Rente: Bedienungsprüfung 05.12.2026 („Alles auf grün“, Bericht bedienung.md)
// 1. Erst-Hinweis auf Unterseiten in voller Breite (SoLo und Variante, Fund 1) – Regel in src/template.html
// 2. Vorlesen: Ergebnis liest alle Karten (Fund 3), Knopf auch auf Pflegegrad-Fragen, Unterseiten (Fund 4), mindestens 48 px (Fund 10)
// 3. Große Schrift +28 % und untere Leiste in rem (Funde 5, 11)
// 4. „Ihre Angaben“ kurz mit „Antworten ändern“ (Fund 7)
// 5. Fragen für Rentner: Geburtsjahr bei „allein“, Rente zuerst, Jobcenter zuletzt (Fund 8)
// 6. Fachwörter: Mietenstufe, brutto, Vorgang, Beta, Geprüft (Fund 9)
// Dazu: SoLo bleibt ohne diese Weichen.
// Aufruf: node test/test-gruen-bedienung.js
'use strict';
const { JSDOM } = require('jsdom');
const fs = require('fs');
const path = require('path');
const { render } = require(path.join(__dirname, '..', 'scripts', 'build.js'));

let fails = 0;
const check = (n, c, x) => { if (!c) { fails++; console.log('FAIL', n, x === undefined ? '' : JSON.stringify(x)); } else console.log('ok  ', n); };
const ROOT = path.join(__dirname, '..');
const tpl = fs.readFileSync(path.join(ROOT, 'src', 'template.html'), 'utf8');
const stil = fs.readFileSync(path.join(ROOT, 'src', 'variante', 'pflege.html'), 'utf8');

// ---- 1. Erst-Hinweis (gilt für beide Fassungen) ----
check('[gruen-bedienung] Erst-Hinweis auf Unterseiten ohne Rand für die Werkzeuge, unter Lupe und Hilfe', /\.app:not\(\[data-ansicht="start"\]\) #firstNotice \{ margin-inline-end: 0; margin-top: var\(--wzh, 52px\); \}/.test(tpl));
check('Erst-Hinweis: alte Regel mit Rand var(--wz) entfernt', !/#firstNotice \{ margin-inline-end: var\(--wz/.test(tpl) && !/, \.app:not\(\[data-ansicht="start"\]\) #firstNotice \{ margin-inline-end: var/.test(tpl));
check('Variante: kein zusätzlicher Rand im Absatz des Hinweises', !/#firstNotice p \{ padding-inline-end/.test(stil));

// ---- CSS der Variante ----
const px = (re) => { const m = re.exec(stil); return m ? Number(m[1]) : 0; };
check('Große Schrift: Wurzel 21 px (mit .app.big 1.1rem = 23,1 px, +28 % gegenüber 18 px)', px(/html\.var-pflege\.big \{ font-size: (\d+)px/) >= 21 && /\.var-pflege \.app\.big \{ font-size: 1\.1rem; \}/.test(stil));
check('Untere Leiste in rem (wächst mit), nicht mehr an vw gebunden', /\.var-pflege \.appnav button \{ min-width: 0; font-size: \.9rem;/.test(stil) && !/3\.7vw/.test(stil));
check('Vorlesen-Knopf mindestens 48 px', /\.var-pflege \.var-vl \.vl-knopf \{[^}]*min-height: 48px/.test(stil) && !/\.var-vl \.vl-knopf \{[^}]*min-height: 44px/.test(stil));
check('Aufklappbare Zeilen, PDF wählen, Text einfügen mindestens 48 px', /\.var-pflege \.app summary \{ min-height: 48px !important; \}/.test(stil) && /#elPdf, #elPaste/.test(stil));
check('Telefon-Knopf bricht bei 200 % um', /\.var-pflege :is\(\.sen-tel-nr, \.var-tel-nr\) \{ white-space: normal; \}/.test(stil));
check('„Geprüft“ nicht an jeder Karte', /\.var-pflege #cards details\.siegel \{ display: none; \}/.test(stil));
check('Große Schrift: Sprachwahl in eigener Zeile', /html\.var-pflege\.schrift-gross \.top \.sprach-knopf \{ flex: 1 1 100%/.test(stil));

// ---- Variante im DOM ----
const gebaut = render({ variante: 'pflege' });
const I18N = new Function(gebaut.i18n.replace('if (typeof module !== "undefined") module.exports = I18N;', '') + '; return I18N;')();
const de = I18N.de;
check('Neue Texte in allen Sprachen der Variante', ['sux.q.gebAllein', 'sux.wohnort', 'sux.ueb.aendern'].every((k) => ['de', 'en', 'tr', 'ar', 'ru', 'uk', 'pl', 'ro', 'fr', 'fa-AF', 'fa'].every((l) => I18N[l] && I18N[l][k])));
check('Fachwörter (Deutsch): kein „brutto“ in der Rentenfrage, kein „Vorgang“ beim Anlegen, Wohnort ohne Mietenstufe',
  !/brutto/.test(de['sf.q.brutto.rente']) && !/Vorgang/.test(de['vg.plus'] + de['vg.plusWeiter'] + de['vg.liste.h']) && !/Mietenstufe/.test(de['sux.wohnort']) && !/SoLo-Datei/.test(de['kw.imp.t']));

const store = {};
const errors = [];
const dom = new JSDOM('<!doctype html><html><head><meta charset="utf-8"></head><body>' + gebaut.html + '</body></html>', {
  runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://example.org/',
  beforeParse(w) {
    w.__SOLO_TEST__ = true;
    w.addEventListener('error', (e) => errors.push(String(e.error || e.message)));
    w.HTMLElement.prototype.scrollIntoView = function () {}; w.scrollTo = function () {};
    Object.defineProperty(w.navigator, 'languages', { value: ['de-DE', 'de'], configurable: true });
    Object.defineProperty(w, 'localStorage', { value: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } }, configurable: true });
    // Sprachausgabe nachbilden: gesprochene Texte sammeln
    w.__gesprochen = [];
    const synth = { speaking: false, pending: false, paused: false, getVoices: () => [{ lang: 'de-DE', name: 'Test', localService: true, default: true, voiceURI: 'de' }],
      speak(u) { w.__gesprochen.push(u.text); setTimeout(() => { if (u.onend) u.onend({}); }, 0); }, cancel() {}, pause() {}, resume() {}, addEventListener() {}, removeEventListener() {} };
    Object.defineProperty(w, 'speechSynthesis', { get: () => synth, configurable: true });
    w.SpeechSynthesisUtterance = function (t) { this.text = t; this.lang = ''; this.rate = 1; };
  }
});
const w = dom.window, d = w.document, $ = (id) => d.getElementById(id);
const warte = (ms) => new Promise((r) => setTimeout(r, ms || 5));
const bis = async (f) => { for (let i = 0; i < 250 && !f(); i++) await warte(20); return f(); };

(async () => {
  await warte(30);
  check('Keine Skriptfehler beim Laden', errors.length === 0, errors);
  const FR = w.__soloVariante.fragen(w.Schritte.FRAGEN.slice());
  const f = (id) => FR.find((x) => x.id === id);
  const q = (id, s) => { const x = f(id).q; return typeof x === 'function' ? x(s) : x; };
  check('Allein: „In welchem Jahr sind Sie geboren?“', q('gebJahr', { adults: 1 }) === 'sux.q.gebAllein' && de['sux.q.gebAllein'] === 'In welchem Jahr sind Sie geboren?');
  check('Paar: weiter „die älteste erwachsene Person“', q('gebJahr', { adults: 2 }) === 'sf.q.geb');
  const opts = (id, s) => { const o = f(id).opts; return (typeof o === 'function' ? o(s) : o).map((x) => x[0]); };
  check('Einkommen: Rente oder Pension zuerst (ab Regelaltersgrenze und darunter)', opts('ek1Art', { gebJahr: 1950, adults: 1 })[0] === 'rente' && opts('ek1Art', { gebJahr: 1975, adults: 1 })[0] === 'rente', [opts('ek1Art', { gebJahr: 1950, adults: 1 }), opts('ek1Art', { gebJahr: 1975, adults: 1 })]);
  check('Einkommen: Auswahl sonst unverändert (dieselben Arten)', JSON.stringify(opts('ek1Art', { gebJahr: 1950, adults: 1 }).slice().sort()) === JSON.stringify(['lohn', 'ohne', 'rente', 'selbst', 'unt']));
  const bz = f('bezug').felder.map((x) => x[0]);
  check('„Was bekommen Sie schon?“: Jobcenter-Zeile nicht zuerst, sondern zuletzt', bz[0] !== 'grundsicherungsgeld' && bz[bz.length - 1] === 'grundsicherungsgeld' && bz.length === 5, bz);

  // „Ihre Angaben“ kurz
  w.__solo.set({ gebJahr: 1952, ek1Art: 'rente', ek1Brutto: 980, ek1Netto: 870, miete: 480, heizkosten: 70, plz: '91207', plzOrt: 'ja', mietstufe: '3', vermoegen: 2000 });
  $('goSelbst').click(); await warte(20);
  $('sen-selbst-check').click(); await warte(20);
  const startK = d.querySelector('.sen-start'); if (startK) startK.click(); await warte(20);
  const ids = w.Schritte.FRAGEN.map((x) => x.id);
  w.Schritte.laden({ pos: 'uebersicht', ja: ids }); w.Schritte.wegLaden('schritt', false); await warte(30);
  const box = $('schritte');
  await bis(() => box.querySelector('.sf-ueb-kurz'));
  const kurz = box.querySelector('.sf-ueb-kurz'), alle = box.querySelector('details.sf-ueb-alle');
  check('„Ihre Angaben“: kurze Zusammenfassung und zugeklappt „Antworten ändern“', !!kurz && !!alle && !alle.open && alle.querySelector('summary').textContent.indexOf(de['sux.ueb.aendern']) === 0);
  check('„Ihre Angaben“: höchstens eine Zeile je Abschnitt (≤ 5), Rente und Betrag stehen drin', kurz && kurz.children.length <= 5 && /Rente/.test(kurz.textContent) && /980|870/.test(kurz.textContent), kurz && kurz.textContent);
  check('„Ihre Angaben“: alle Fragen mit „ändern“ bleiben erreichbar', alle && alle.querySelectorAll('[data-aendern]').length >= 8);
  const sichtbar = [...box.childNodes].filter((n) => !(n.nodeType === 1 && n.matches('details.sf-ueb-alle, .sf-leiste-zu, #sfLeiste'))).map((n) => n.textContent).join(' ');
  check('„Ihre Angaben“: sichtbarer Text unter 90 Wörtern (vorher 280)', sichtbar.split(/\s+/).filter(Boolean).length < 90, sichtbar.split(/\s+/).filter(Boolean).length);
  const posErg = box.innerHTML.indexOf('id="sfErgebnis"'), posLeiste = box.innerHTML.indexOf('sf-mehr');
  check('„Weitere Möglichkeiten“ unter „Ergebnis zeigen“, nicht über der Überschrift', posErg > 0 && (posLeiste < 0 || posLeiste > posErg));
  check('Wohnort ohne „Mietenstufe“', !/Mietenstufe/.test(box.textContent));

  // Ergebnis: Vorlesen liest alle Karten
  $('sfErgebnis').click(); await bis(() => $('h-res') && !$('h-res').closest('[hidden]') && d.querySelector('#cards .card'));
  await warte(30);
  const vl = [...d.querySelectorAll('#v-leistungen .vl-knopf')].find((b) => !b.closest('[hidden]'));
  check('Ergebnis: Vorlesen-Knopf da', !!vl);
  w.__gesprochen.length = 0;
  if (vl) vl.click();
  await bis(() => w.__gesprochen.length > 5);
  await warte(100);
  const gesagt = w.__gesprochen.join(' ');
  const karte = d.querySelector('#cards .card h3, #cards .card summary');
  check('Ergebnis: Vorlesen liest die Karten, nicht nur Überschrift und ersten Satz (vorher 2 Blöcke)', w.__gesprochen.length > 5 && !!karte && gesagt.indexOf(karte.textContent.trim().split(/[\s✓]+/)[0]) >= 0, [w.__gesprochen.length, karte && karte.textContent.trim().slice(0, 40), gesagt.slice(0, 300)]);
  check('Ergebnis: „Geprüft“ wird nicht vorgelesen, „Zurück“ auch nicht', !/Geprüft/.test(gesagt) && !/Zurück/.test(gesagt));
  if (vl && vl.getAttribute('aria-pressed') === 'true') vl.click();

  // Pflegegrad-Fragen: Knopf auf jeder Frage
  w.__solo.set({});
  $('appnav').querySelector('[data-ansicht="start"]').click(); await warte(20);
  $('goAngeh').click(); await warte(20); $('sen-angeh-pflege').click(); await warte(20); $('sen-pflegegrad-schaetzen').click(); await warte(30);
  const jahre = $('pa-jahre'); if (jahre) { jahre.value = '83'; jahre.dispatchEvent(new w.Event('input', { bubbles: true })); }
  const weiter = [...d.querySelectorAll('#pflegeAssist button')].find((b) => /Weiter/.test(b.textContent)); if (weiter) weiter.click();
  await warte(40);
  const knopfDa = () => [...d.querySelectorAll('#v-pflege .vl-knopf')].some((b) => !b.closest('[hidden]'));
  check('Pflegegrad: Vorlesen auf der ersten Frage', await bis(knopfDa));
  const ant = [...d.querySelectorAll('#pflegeAssist .es-btn')].find((b) => !b.closest('[hidden]')); if (ant) ant.click();
  await warte(40);
  check('Pflegegrad: Vorlesen auch auf der nächsten Frage (neu gezeichnet)', await bis(knopfDa), $('pa-q') && $('pa-q').textContent);

  // Einstellungen → Anzeige und Sprache
  $('appnav').querySelector('[data-ansicht="einst"]').click(); await warte(20);
  d.querySelector('#einstListe .zeile[data-seite="anzeige"]').click(); await warte(30);
  check('Anzeige und Sprache: Vorlesen-Knopf auf der Unterseite', await bis(() => !!d.querySelector('#es-anzeige .vl-knopf')));

  check('Keine Skriptfehler', errors.length === 0, errors);

  // ---- SoLo: keine dieser Weichen ----
  const solo = render({ variante: 'solo' });
  check('SoLo: kein „Ihre Angaben kurz“, keine Pflege-Texte', /angabenKurz: VAR_PFLEGE/.test(solo.html) && !/var VARIANTE = "pflege"/.test(solo.html));
  const deSolo = new Function(solo.i18n.replace('if (typeof module !== "undefined") module.exports = I18N;', '') + '; return I18N;')().de;
  check('SoLo: Texte unverändert (brutto, Vorgang, Mietenstufe)', /brutto/.test(deSolo['sf.q.brutto.rente']) && /Vorgang/.test(deSolo['vg.plusWeiter']) && /Mietenstufe/.test(deSolo['plz.wohnort']) && !deSolo['sux.wohnort']);

  console.log(fails ? fails + ' Fehler' : 'alle ok');
  process.exit(fails ? 1 : 0);
})();
