// [ansicht-rs] Reine Ansicht für Ratsuchende (Entscheidung David 13.12.2026): „Der Beratungsmodus soll gar nicht zu sehen sein und es gibt keinen
// Regler. Alles, was für Berater gedacht ist, soll der Kunde gar nicht sehen.“ Je Fassung (Voll, Start, SoLo Pflege & Rente):
// - Ohne gültige Profi-Lizenz: keine Zeile „Für Fachkräfte“, kein Regler (#beratungBtn), kein Element aus BERATER_IDS sichtbar oder per Tastatur
//   erreichbar, auch nicht über die Suche oder die Adresse #einst; ein gespeicherter Beratungsmodus (lotse.beratung = '1') wird ausgeschaltet.
// - „Über die App“ hat ganz unten den kleinen Link „Für Fachkräfte: Lizenz einlesen“; er öffnet die Unterseite NUR mit dem Einlesen.
//   SoLo Pflege & Rente hat keinen Beratungsmodus (Entscheidung David 13.12.2026): kein Link, keine Lizenz-Annahme; auch mit gespeicherter oder
//   eingelesener Testlizenz nichts für Berater (Fehlerart „Berater-Inhalte in Pflege“, [berater-in-pflege]).
// - Mit gültiger Lizenz (Start): Zeile und Regler erscheinen; Lizenz entfernen → alles weg, Modus aus. Abgelaufene/fremde Lizenz → nichts.
// - Nirgends ein Link „Profi-Lizenz anfragen“.
// - Mein Ordner: Hinweis „Von Ratsuchenden bekommen“ und Kasten-Titel „Von Ratsuchenden bekommen“ nur im Beratungsmodus; kein Link
//   „PIN-Sperre und automatisch löschen“ mehr im Ordner (Einstellungen → Sicherheit bleibt erreichbar).
// - Sprache: kein Sprachknopf außerhalb der Einstellungen; Suche „Sprache“ (auch „dil“, „язык“) führt direkt zum Sprachfeld.
// [ansicht-rs-knopf] Mit Lizenz im Beratungsmodus: Band „Beratungsmodus · Stelle“ und Hilfe für Fachkräfte; Knopf „Ansicht für Ratsuchende
//   zeigen“ → nichts aus BERATER_IDS sichtbar (außer „Zurück zur Beratungsansicht“), keine Namen anderer Vorgänge, kein Lizenz-Link; bleibt nach
//   Neustart; bei mehreren Vorgängen erst PIN festlegen, Rückweg nur mit richtiger PIN (falsche PIN: bleibt in der Ansicht für Ratsuchende).
'use strict';
const { JSDOM } = require('jsdom');
const fs = require('fs'), path = require('path');
const { testLizenzen, webcrypto } = require('./profi-testlizenz.js');
const DIST = path.join(__dirname, '..', 'dist');
let fehler = 0, n = 0;
const check = (name, ok, info) => { n++; if (!ok) { fehler++; console.log('FAIL [ansicht-rs] ' + name + (info !== undefined ? ' -> ' + JSON.stringify(info).slice(0, 400) : '')); } };
const warte = (ms) => new Promise((r) => setTimeout(r, ms || 0));
async function bis(fn, ms) { const ende = Date.now() + (ms || 3000); while (Date.now() < ende) { if (fn()) return true; await warte(20); } return !!fn(); }

// Alle Elemente, die nur für Berater gedacht sind (ohne gültige Lizenz nie sichtbar). Der Test prüft jede ID dieser Liste.
const BERATER_IDS = ['beratungBtn', 'beratungT', 'sfAllesBtn', 'sfAllesT', 'zsBtn', 'zsT', 'setFach', 'stFach', 'kbOpen', 'klientBlatt', 'vgAktiv', 'kwHerkunft', 'ergBlatt',
  'beratungBand', 'rsAnBand', 'rsAnBtn', 'hilfeBerTeil', 'rsZurueckZeile', 'rsPinForm',
  'stAnBtn', 'stAnT', 'stBereich', // Statistik ohne Namen (Monatssummen) (src/statistik.js, 13.12.2026; eigener Test test/test-statistik-dom.js [statistik-dom])
  'apKopf', 'apFlaeche', // Arbeitsplatz am PC (src/arbeitsplatz.js, 25.12.2026; eigener Test test/test-arbeitsplatz.js)
  'bwStart', 'bwKzBtn', 'bwKzT']; // Berater-Startseite „Fälle“ und Schalter „nur Kürzel“ (src/faelle.js, 13.12.2026; eigener Test test/test-berater-faelle.js [bw-faelle])
const FASSUNGEN = [
  // Vollversion wird seit 13.12.2026 nicht mehr ausgeliefert (Entscheidung David): neue Tests nur für Start und Pflege
  { id: 'start', datei: 'solo-start.html', lizenz: true },
  { id: 'pflege', datei: 'solo-pflege.html', lizenz: false } // kein Beratungsmodus in Pflege (Entscheidung David 13.12.2026)
];

function starte(html, mem) {
  const errors = [];
  mem = Object.assign({ 'lotse.ack': '1', 'lotse-lang': 'de' }, mem || {});
  const dom = new JSDOM('<!doctype html><html><head><meta charset="utf-8"></head><body>' + html + '</body></html>', {
    runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://solo.test/#start',
    beforeParse(w) {
      w.matchMedia = (q) => ({ matches: !/max-width|prefers|print/.test(q), media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }); // PC-Breite: auch die PC-Ansicht zeigt nichts für Berater
      w.__SOLO_TEST__ = true; w.HTMLElement.prototype.scrollIntoView = function () {}; w.scrollTo = function () {};
      Object.defineProperty(w, 'localStorage', { value: { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; } }, configurable: true });
      Object.defineProperty(w, 'crypto', { value: webcrypto, configurable: true });
      Object.defineProperty(w.navigator, 'languages', { value: ['de-DE'], configurable: true });
      w.addEventListener('error', (e) => errors.push(e.message));
    }
  });
  const w = dom.window, d = w.document;
  return { w, d, errors, mem, $: (id) => d.getElementById(id), klick: (el) => el.dispatchEvent(new w.MouseEvent('click', { bubbles: true })) };
}
// sichtbar: im Dokument, nicht in [hidden], nicht per Klasse var-aus ausgeblendet
const sichtbar = (el) => !!el && !el.closest('[hidden]') && !el.closest('.var-aus');
const geladen = (A) => bis(() => A.w.SoloProfi && A.w.SoloProfi.geladen());
function suche(A, text) {
  A.$('suFeld').value = text; A.$('suFeld').dispatchEvent(new A.w.Event('input', { bubbles: true }));
  return [...A.d.querySelectorAll('#suTreffer [data-ziel]')].map((b) => b.getAttribute('data-ziel'));
}
function beraterSichtbar(A) { return BERATER_IDS.filter((id) => sichtbar(A.$(id))); }
const fachZeile = (A) => A.d.querySelector('#einstListe [data-seite="fach"]');
// sichtbarer Text (Textknoten außerhalb verborgener Bereiche)
function sichtbarText(A, wurzel) {
  const w = A.d.createTreeWalker(wurzel || A.d.body, 4), r = [];
  for (let n = w.nextNode(); n; n = w.nextNode()) { const el = n.parentElement; if (el && sichtbar(el) && !el.closest('script, style')) r.push(n.nodeValue); }
  return r.join(' ');
}

(async () => {
  const T = await testLizenzen();
  for (const F of FASSUNGEN) {
    const ROH = fs.readFileSync(path.join(DIST, F.datei), 'utf8'), html = T.html(ROH), N = F.id + ': ';
    check(N + 'kein Text „Profi-Lizenz anfragen“ im Paket', !/Profi-Lizenz anfragen|plKontakt|zsKontakt/.test(ROH));

    // ---------- 1. Ohne Lizenz, gespeicherter Beratungsmodus ----------
    {
      const A = starte(html, { 'lotse.beratung': '1', 'lotse.herkunft': JSON.stringify({ v: 1, von: 'rs', datum: '2026-12-01', l: 'tr' }) });
      await geladen(A); await warte(30);
      check(N + 'ohne Lizenz: keine Skriptfehler', A.errors.length === 0, A.errors);
      check(N + 'ohne Lizenz: gespeicherter Beratungsmodus wird aus (gespeichert)', A.$('beratungBtn').getAttribute('aria-checked') === 'false' && A.mem['lotse.beratung'] === '0', A.mem['lotse.beratung']);
      check(N + 'ohne Lizenz: SoloBeratung.an() falsch', A.w.SoloBeratung.an() === false);
      A.w.location.hash = '#einst'; await warte(30);
      check(N + 'ohne Lizenz (#einst): keine Zeile „Für Fachkräfte“', !sichtbar(fachZeile(A)));
      check(N + 'ohne Lizenz: kein Berater-Element sichtbar', beraterSichtbar(A).length === 0, beraterSichtbar(A));
      // Tastatur: kein fokussierbares Element aus BERATER_IDS außerhalb verborgener Bereiche
      const tab = [...A.d.querySelectorAll('button, a[href], input, select, textarea, [tabindex]')].filter(sichtbar).map((e) => e.id);
      check(N + 'ohne Lizenz: per Tastatur nichts für Berater erreichbar', !tab.some((id) => BERATER_IDS.includes(id)));
      // Test-Hilfe und Klick auf den (verborgenen) Regler schalten nicht ein
      A.w.__solo.beratung(true); A.klick(A.$('beratungBtn')); await warte(20);
      check(N + 'ohne Lizenz: Einschalten über Regler/Test-Hilfe bleibt wirkungslos', A.w.SoloBeratung.an() === false && A.mem['lotse.beratung'] === '0');
      // Suche: keine Treffer zu Berater-Inhalten
      for (const q of ['Beratungsmodus', 'Fachkraft', 'Berater', 'Für Fachkräfte', 'Rechenweg', 'Was wäre wenn', 'Zweisprachig', 'Fallliste', 'Statistik', 'Beratungszeit']) check(N + 'ohne Lizenz: Suche „' + q + '“ ohne Treffer „Für Fachkräfte“', !suche(A, q).includes('e-fach'));
      // Kleiner Link in „Über die App“
      A.w.__solo.unterseite('einst', 'about'); await warte(10);
      const link = A.$('fachLizenzBtn');
      if (F.lizenz) {
        check(N + 'Link „Für Fachkräfte: Lizenz einlesen“ ganz unten in „Über die App“', sichtbar(link) && link.textContent === 'Für Fachkräfte: Lizenz einlesen' && A.$('es-about').lastElementChild.contains(link), link && link.textContent);
        A.klick(link); await warte(20);
        check(N + 'Link öffnet nur das Einlesen (kein Regler, kein Berater-Element)', sichtbar(A.$('profiLizenz')) && sichtbar(A.$('plCode')) && beraterSichtbar(A).length === 0, beraterSichtbar(A));
        check(N + 'kein Anfrage-Link auf der Einlese-Seite', !A.d.querySelector('#es-fach a[href^="mailto:"]'));
      } else {
        check(N + 'Pflege: kein Link zum Einlesen, kein Einlese-Feld', !sichtbar(link) && !sichtbar(A.$('profiLizenz')));
      }
      // Mein Ordner
      A.w.__solo.unterseite('ordner', ''); await warte(30);
      check(N + 'Ordner: Hinweis „Von Ratsuchenden bekommen“ ausgeblendet (Daten bleiben)', !sichtbar(A.$('kwHerkunft')) && !!A.mem['lotse.herkunft']);
      const sum = A.d.querySelector('#kwImport summary');
      check(N + 'Ordner: Kasten heißt „Von der Beratung bekommen“', !sum || sum.getAttribute('data-t') === 'kw.imp.h', sum && sum.getAttribute('data-t'));
      check(N + 'Ordner: kein Link „PIN-Sperre und automatisch löschen“', !A.$('vgZuSicher') && !A.$('vgSicherP'));
      // Name „Mein Ordner“ in allen Fassungen, mit Untertitel
      check(N + 'Ordner heißt „Mein Ordner“, mit Untertitel', A.$('h-ordner').textContent === 'Mein Ordner' && sichtbar(A.$('ordnerUnter')) && A.$('ordnerUnter').textContent === 'Fristen, Anträge und Unterlagen', [A.$('h-ordner').textContent, A.$('ordnerUnter').textContent]);
      // Ein Vorgang ohne Lizenz: keine Vorgänge-Liste, kein „Bearbeiten“; „Neuen Vorgang anlegen“ nur als kleiner Link (Start: gar nicht)
      const plus = A.$('vgPlus');
      check(N + 'ein Vorgang: keine Vorgänge-Liste, kein Verwalten', !sichtbar(A.$('vgBearb')) && [...A.d.querySelectorAll('#setHaushalte .vg-liste > li:not(.vg-plus-li)')].length === 0);
      if (F.id === 'start') check(N + 'Start, ein Vorgang: kein „Neuen Vorgang anlegen“', !sichtbar(plus));
      else check(N + 'ein Vorgang: „Neuen Vorgang anlegen“ nur als kleiner Link unten', sichtbar(plus) && plus.classList.contains('linkbtn') && !plus.querySelector('.vg-kreis') && A.$('ordnerUnten').contains(plus), plus && plus.className);
      for (const [l, name] of [['en', 'My folder'], ['tr', 'Klasörüm']]) {
        A.w.__solo.lang(l); await warte(30);
        check(N + 'Ordner heißt in ' + l + ' „' + name + '“', A.$('h-ordner').textContent === name && A.$('ordnerUnter').textContent.length > 5, A.$('h-ordner').textContent);
      }
      A.w.__solo.lang('de'); await warte(30);
      A.w.__solo.unterseite('einst', 'sicher'); await warte(20);
      check(N + 'Einstellungen → Sicherheit und Daten weiter erreichbar', sichtbar(A.$('es-sicher')) && sichtbar(A.$('setSicher')));
      // Sprache nur in den Einstellungen; Suche führt zum Feld
      const sprachWahl = [...A.d.querySelectorAll('select')].filter((s) => [...s.options].some((o) => o.value === 'tr') && s.id !== 'lang' && s.id !== 'kbSprache');
      check(N + 'kein Sprachknopf außerhalb der Einstellungen', !A.$('langTop') && !A.d.querySelector('.sprach-knopf') && sprachWahl.length === 0, sprachWahl.map((s) => s.id));
      for (const q of ['Sprache', 'dil', 'язык', 'Türkçe']) {
        const tr = suche(A, q);
        check(N + 'Suche „' + q + '“: erster Treffer ist die Sprache', tr[0] === 'e-sprache', tr);
      }
      suche(A, 'Sprache'); A.klick(A.d.querySelector('#suTreffer [data-ziel="e-sprache"]')); await warte(20);
      check(N + 'Treffer „Sprache“ öffnet Einstellungen → Anzeige mit Fokus auf dem Sprachfeld', sichtbar(A.$('lang')) && A.d.activeElement === A.$('lang'), A.d.activeElement && A.d.activeElement.id);
      // Alles löschen nennt keine Lizenz für Fachkräfte
      check(N + 'ohne Lizenz: „Alles löschen“ ohne Hinweis auf die Lizenz', A.$('vgAlle') && !/Lizenz/.test(A.$('vgAlle').textContent));
    }

    // ---------- 2. Abgelaufene und fremde Lizenz ----------
    for (const art of ['abgelaufen', 'fremd']) {
      const A = starte(html, { 'lotse.beratung': '1', 'lotse.profi': T[art] });
      await geladen(A); await warte(30);
      A.w.__solo.unterseite('einst', ''); await warte(10);
      check(N + art + 'e Lizenz: nichts für Berater sichtbar, Modus aus', !sichtbar(fachZeile(A)) && beraterSichtbar(A).length === 0 && A.w.SoloBeratung.an() === false && A.mem['lotse.beratung'] === '0', beraterSichtbar(A));
    }

    // ---------- 3. Gültige Lizenz ----------
    if (!F.lizenz) {
      const A = starte(html, { 'lotse.beratung': '1', 'lotse.profi': T.gueltig });
      await geladen(A); await warte(30);
      A.w.__solo.unterseite('einst', ''); await warte(10);
      // Fehlerart „Berater-Inhalte in Pflege“: auch mit gespeicherter oder eingelesener Lizenz nichts für Berater
      const leer = () => !sichtbar(fachZeile(A)) && beraterSichtbar(A).length === 0 && A.w.SoloBeratung.an() === false && !A.w.SoloProfi.frei() && !A.w.SoloProfi.aktiv() && !sichtbar(A.$('fachLizenzBtn')) && !sichtbar(A.$('profiLizenz'));
      check(N + '[berater-in-pflege] gespeicherte gültige Lizenz wirkt nicht: kein Beratungsmodus, nichts sichtbar', leer(), beraterSichtbar(A));
      const r = await A.w.SoloProfi.einlesen(T.gueltig, true); await warte(30);
      A.w.__solo.beratung(true); await warte(20);
      A.w.__solo.unterseite('einst', ''); await warte(10);
      check(N + '[berater-in-pflege] Lizenz einlesen (auch direkt) wird abgelehnt, Regler/Band/Hilfe/Knopf nie sichtbar', !r.gueltig && leer(), beraterSichtbar(A));
      A.w.__solo.unterseite('einst', 'about'); await warte(10);
      check(N + '[berater-in-pflege] „Über die App“ ohne Link „Lizenz einlesen“', !sichtbar(A.$('fachLizenzBtn')));
      check(N + '[berater-in-pflege] Suche „Beratungsmodus“ ohne Treffer „Für Fachkräfte“', !suche(A, 'Beratungsmodus').includes('e-fach'));
      check(N + '[berater-in-pflege] keine Skriptfehler', A.errors.length === 0, A.errors);
      continue;
    }
    {
      const A = starte(html, {});
      await geladen(A); await warte(20);
      A.w.__solo.unterseite('einst', 'about'); await warte(10);
      A.klick(A.$('fachLizenzBtn')); await warte(10);
      A.$('plCode').value = T.gueltig; A.klick(A.$('plEinlesen'));
      await bis(() => /Test-Beratungsstelle/.test(A.$('plStatus').textContent));
      await warte(20);
      check(N + 'nach dem Einlesen: Regler auf derselben Seite sichtbar', sichtbar(A.$('beratungBtn')) && sichtbar(A.$('setFach')));
      A.w.__solo.unterseite('einst', ''); await warte(10);
      check(N + 'nach dem Einlesen: Zeile „Für Fachkräfte“ sichtbar, Link in „Über die App“ weg', sichtbar(fachZeile(A)) && !sichtbar(A.$('fachLizenzBtn')));
      check(N + 'mit Lizenz: Suche „Beratungsmodus“ findet „Für Fachkräfte“', suche(A, 'Beratungsmodus').includes('e-fach'));
      A.klick(fachZeile(A)); await warte(10);
      A.klick(A.$('beratungBtn')); await warte(20);
      check(N + 'mit Lizenz: Beratungsmodus einschaltbar und gespeichert', A.w.SoloBeratung.an() === true && A.mem['lotse.beratung'] === '1' && A.$('stFach').textContent === 'Beratungsmodus: An');
      A.w.__solo.unterseite('ordner', ''); await warte(20);
      const sum = A.d.querySelector('#kwImport summary');
      check(N + 'mit Lizenz im Beratungsmodus: Kasten „Von Ratsuchenden bekommen“', !sum || sum.getAttribute('data-t') === 'kw.imp.h.rs');
      check(N + 'mit Lizenz im Beratungsmodus: „Neuen Vorgang anlegen“ groß wie bisher', sichtbar(A.$('vgPlus')) && A.$('vgPlus').classList.contains('vg-zeile'));
      // Lizenz entfernen → alles weg, Modus aus
      A.w.__solo.unterseite('einst', 'fach'); await warte(10);
      A.klick(A.$('plEntfernen')); await warte(30);
      A.w.__solo.unterseite('einst', ''); await warte(10);
      check(N + 'Lizenz entfernt: Zeile weg, Modus aus (gespeichert), Link wieder da', !sichtbar(fachZeile(A)) && A.w.SoloBeratung.an() === false && A.mem['lotse.beratung'] === '0' && beraterSichtbar(A).length === 0, { m: A.mem['lotse.beratung'], b: beraterSichtbar(A) });
      check(N + 'Lizenz entfernt: Suche ohne „Für Fachkräfte“', !suche(A, 'Beratungsmodus').includes('e-fach'));
      check(N + 'mit Lizenz: keine Skriptfehler', A.errors.length === 0, A.errors);
    }
    // ---------- [ansicht-rs-knopf] Ansicht für Ratsuchende, Band, Hilfe für Fachkräfte ----------
    {
      const mem = { 'lotse.beratung': '1', 'lotse.profi': T.gueltig };
      const A = starte(html, mem);
      await geladen(A); await bis(() => A.w.SoloBeratung.an());
      const K = '[ansicht-rs-knopf] ' + N;
      check(K + 'Band „Beratungsmodus · Test-Beratungsstelle“ sichtbar, im Fluss (nicht fest)', sichtbar(A.$('beratungBand')) && A.$('beratungBandT').textContent === 'Beratungsmodus · Test-Beratungsstelle' && !/fixed|sticky/.test(A.w.getComputedStyle(A.$('beratungBand')).position), A.$('beratungBandT').textContent);
      check(K + 'Hilfe für Fachkräfte im Beratungsmodus vorhanden', !A.$('hilfeBerTeil').hidden && A.$('hilfeBerTeil').querySelectorAll('li').length === 6);
      // zwei Vorgänge (Namen anderer Fälle dürfen in der Ansicht für Ratsuchende nicht erscheinen)
      A.w.__solo.unterseite('ordner', ''); await warte(20);
      for (const nm of ['Klient Alpha', 'Klient Beta']) {
        A.klick(A.$('vgPlus')); await warte(10);
        A.$('vgNameNeu').value = nm; A.$('vgNeuForm').dispatchEvent(new A.w.Event('submit', { cancelable: true }));
        await bis(() => A.d.getElementById('setHaushalte').textContent.includes(nm));
      }
      check(K + 'Beratungsmodus: Vorgänge mit Namen sichtbar (Vorbedingung)', /Klient Alpha/.test(A.$('setHaushalte').textContent));
      A.w.__solo.unterseite('einst', 'fach'); await warte(10);
      A.klick(A.$('rsAnBtn')); await warte(50);
      // zwei Vorgänge ohne PIN: erst PIN festlegen, danach ist die Ansicht sofort an ([ansicht-rs-pin])
      check(K + 'zwei Vorgänge ohne PIN: erst PIN festlegen', A.mem['lotse.rsAnsicht'] !== '1' && sichtbar(A.$('vgPin1')));
      A.$('vgPin1').value = '482915'; A.$('vgPin2').value = '482915';
      A.$('vgPin1').closest('form').dispatchEvent(new A.w.Event('submit', { cancelable: true }));
      await bis(() => A.mem['lotse.rsAnsicht'] === '1', 15000); await warte(200);
      const nachher = () => beraterSichtbar(A).filter((id) => id !== 'rsZurueckZeile');
      check(K + 'Ansicht an: kein Berater-Element sichtbar, Modus aus (gemerkt), Band und Hilfe weg', nachher().length === 0 && A.w.SoloBeratung.an() === false && A.mem['lotse.beratung'] === '1' && A.mem['lotse.rsAnsicht'] === '1', nachher());
      A.w.__solo.unterseite('ordner', ''); await warte(20);
      { const tx = sichtbarText(A, A.$('app')); const i = tx.search(/Klient Alpha/); check(K + 'Ansicht an: keine Namen anderer Vorgänge sichtbar', i < 0, tx.slice(Math.max(0, i - 80), i + 40)); }
      A.w.__solo.unterseite('einst', ''); await warte(10);
      check(K + 'Ansicht an: keine Zeile „Für Fachkräfte“, kein Lizenz-Link, aber „Zurück zur Beratungsansicht“', !sichtbar(fachZeile(A)) && !sichtbar(A.$('fachLizenzBtn')) && sichtbar(A.$('rsZurueck')) && A.$('rsZurueck').textContent === 'Zurück zur Beratungsansicht');
      check(K + 'Ansicht an: Suche ohne „Für Fachkräfte“', !suche(A, 'Beratungsmodus').includes('e-fach'));
      // Neustart (mit PIN: Sperrbildschirm, entsperren): bleibt in der Ansicht für Ratsuchende
      const B = starte(html, A.mem);
      await geladen(B); await bis(() => B.$('vgPinEin'), 4000);
      B.$('vgPinEin').value = '482915'; B.$('vgPinEin').form.dispatchEvent(new B.w.Event('submit', { bubbles: true, cancelable: true }));
      await bis(() => !B.$('vgSperre') || B.$('vgSperre').hidden, 15000); await warte(100);
      check(K + 'nach Neustart: Ansicht für Ratsuchende bleibt', B.w.SoloBeratung.an() === false && beraterSichtbar(B).filter((id) => id !== 'rsZurueckZeile').length === 0 && !B.$('rsZurueckZeile').hidden);
      // Rückweg: mehrere Vorgänge → immer mit PIN (Entscheidung David 13.12.2026, [ansicht-rs-pin])
      B.w.__solo.unterseite('einst', ''); await warte(30);
      B.klick(B.$('rsZurueck')); await warte(10);
      check(K + 'mit PIN: Rückweg fragt die PIN ab', sichtbar(B.$('rsPinForm')) && B.w.SoloBeratung.an() === false);
      // Bedienung wie am Gerät: Knopf „Zurück zur Beratungsansicht“ (rsPinOk) tippen; während der Prüfung gesperrt (kein doppeltes Absenden)
      B.$('rsPin').value = '111111'; B.klick(B.$('rsPinOk'));
      check(K + '[rs-pin-knopf] Knopf während der PIN-Prüfung gesperrt', B.$('rsPinOk').disabled === true);
      await bis(() => B.$('rsPinMsg').textContent.length > 0, 15000);
      check(K + '[rs-pin-knopf] nach falscher PIN: Knopf wieder bedienbar', B.$('rsPinOk').disabled === false);
      check(K + 'falsche PIN: bleibt in der Ansicht für Ratsuchende', B.w.SoloBeratung.an() === false && B.$('rsPinMsg').textContent === 'Die PIN stimmt nicht.' && beraterSichtbar(B).filter((id) => !['rsZurueckZeile', 'rsPinForm'].includes(id)).length === 0);
      B.$('rsPin').value = '482915'; B.$('rsPinForm').dispatchEvent(new B.w.Event('submit', { cancelable: true }));
      await bis(() => B.w.SoloBeratung.an(), 15000);
      check(K + 'richtige PIN: zurück im Beratungsmodus, Band wieder da', B.w.SoloBeratung.an() === true && B.$('rsZurueckZeile').hidden && sichtbar(B.$('beratungBand')) && B.mem['lotse.rsAnsicht'] === '0');
      check(K + 'keine Skriptfehler', A.errors.length === 0 && B.errors.length === 0, A.errors.concat(B.errors));
    }
    // Gespeicherte gültige Lizenz und Beratungsmodus: nach der Prüfung wieder an
    {
      const A = starte(html, { 'lotse.beratung': '1', 'lotse.profi': T.gueltig });
      await geladen(A); await bis(() => A.w.SoloBeratung.an());
      check(N + 'gespeicherte gültige Lizenz: Beratungsmodus kommt wieder', A.w.SoloBeratung.an() === true && A.mem['lotse.beratung'] === '1');
    }
  }
  console.log((fehler ? 'FEHLER' : 'OK') + ' [ansicht-rs] Ansicht für Ratsuchende: ' + (n - fehler) + '/' + n);
  process.exit(fehler ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
