// Testdesign „Stil 4 – weich und übersichtlich“ (src/design.js, nur zuschaltbar; Auftrag David 13.12.2026), SoLo Start.
// [design-weich] Standard = bisheriges Aussehen (keine Klasse, #dwStart nicht gezeigt). Schalter Einstellungen → Über die App → „Neues Design
//   testen“ an/aus, gespeichert in localStorage „lotse-design“, gilt nach Neustart; URL ?design=weich bzw. ?design=aus schaltet und speichert.
//   „Check starten“ öffnet den Check, Zahnrad öffnet die Einstellungen, Kacheln Brief/Pflege/Antrag öffnen die bestehenden Ziele, Suche in der Leiste
//   öffnet das Such-Fenster. Frist-Kachel nur mit offener Frist (und öffnet die Fristen). Ohne Lizenz nichts für Berater; mit Lizenz im
//   Beratungsmodus bleibt die Berater-Startseite (Stil-Regel html.ber-an blendet #dwStart aus). Alle Texte dw.* in 13 Sprachen + Einfache Sprache.
// [design-weich-zahnrad] Zahnrad auf jeder Seite oben rechts neben „Hilfe“ (auch Antragsmappe, Ausfüllhilfe, Unterseiten): öffnet die Einstellungen,
//   „← Zurück“ führt zur selben Stelle mit denselben Eingaben; PIN-Sperre und Ansicht für Ratsuchende werden nicht umgangen.
// [design-weich-antrag] „Antrag ausfüllen“: ohne Check-Ergebnis Auswahl der Ausfüllhilfe, mit Ergebnis die Antragsmappe.
// [design-weich-kontrast] Farbpaare des Testdesigns erfüllen WCAG AA (Text mind. 4,5 : 1).
'use strict';
const { JSDOM } = require('jsdom');
const fs = require('fs'), path = require('path');
const { testLizenzen, webcrypto } = require('./profi-testlizenz.js');
const ROOT = path.join(__dirname, '..');
const ROH = fs.readFileSync(path.join(ROOT, 'dist', 'solo-start.html'), 'utf8');
let fehler = 0, n = 0;
const check = (name, ok, info) => { n++; if (!ok) { fehler++; console.log('FAIL ' + name + (info !== undefined ? ' -> ' + JSON.stringify(info).slice(0, 400) : '')); } };
const warte = (ms) => new Promise((r) => setTimeout(r, ms || 0));
async function bis(fn, ms) { const ende = Date.now() + (ms || 4000); while (Date.now() < ende) { if (fn()) return true; await warte(20); } return !!fn(); }
const zwei = (x) => (x < 10 ? '0' : '') + x;
const tagIn = (k) => { const d = new Date(); d.setDate(d.getDate() + k); return d.getFullYear() + '-' + zwei(d.getMonth() + 1) + '-' + zwei(d.getDate()); };

function starte(html, mem, suche) {
  const errors = [];
  const dom = new JSDOM('<!doctype html><html><head><meta charset="utf-8"></head><body>' + html + '</body></html>', {
    runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://solo.test/' + (suche || '') + '#start',
    beforeParse(w) {
      w.__SOLO_TEST__ = true; w.HTMLElement.prototype.scrollIntoView = function () {}; w.scrollTo = function () {};
      w.confirm = () => true;
      Object.defineProperty(w, 'localStorage', { value: { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; } }, configurable: true });
      Object.defineProperty(w, 'crypto', { value: webcrypto, configurable: true });
      Object.defineProperty(w.navigator, 'languages', { value: ['de-DE'], configurable: true });
      w.addEventListener('error', (e) => errors.push(e.message));
    }
  });
  const w = dom.window, d = w.document;
  return { w, d, errors, mem, $: (id) => d.getElementById(id), klick: (el) => el.dispatchEvent(new w.MouseEvent('click', { bubbles: true })) };
}
const weich = (A) => A.d.documentElement.classList.contains('design-weich');
const ansicht = (A) => A.$('app').getAttribute('data-ansicht');
const nav = (A, a) => A.klick(A.d.querySelector('#appnav [data-ansicht="' + a + '"]'));
const bereit = (A) => bis(() => !!A.w.Suche && A.w.Suche.erlaubt && A.w.Suche.erlaubt('check') && ansicht(A) === 'start', 6000);

// ---------- Kontrast (WCAG 2.x relative Leuchtdichte) ----------
function lum(hex) {
  const c = hex.replace('#', '').match(/../g).map((x) => parseInt(x, 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
const kontrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

(async () => {
  const tpl = fs.readFileSync(path.join(ROOT, 'src', 'template.html'), 'utf8');
  // ---------- [design-weich-kontrast] ----------
  const var_ = (name) => { const m = new RegExp('--' + name + ':\\s*(#[0-9A-Fa-f]{6})').exec(tpl.slice(tpl.indexOf('Testdesign „Stil 4'))); return m && m[1]; };
  const PAARE = [['dw-amber-ink', 'dw-amber', 'Check-Kachel'], ['dw-lila-ink', 'dw-lila', 'Brief'], ['dw-gruen-ink', 'dw-gruen', 'Pflege'], ['dw-koralle-ink', 'dw-koralle', 'Antrag'], ['dw-rot-ink', 'dw-rot', 'Frist']];
  PAARE.forEach(([a, b, was]) => { const k = var_(a) && var_(b) ? kontrast(var_(a), var_(b)) : 0; check('[design-weich-kontrast] ' + was + ' ' + var_(a) + ' auf ' + var_(b) + ' mind. 4,5 : 1', k >= 4.5, k.toFixed(2)); });
  [['#ffffff', '#412402', 'Knopf „Check starten“'], ['#2b2a28', '#FBF7F2', 'Text auf warmem Grund'], ['#5f5a52', '#FBF7F2', 'graue Unterzeile auf Grund'], ['#0f6b5c', '#FBF7F2', 'Petrol (Knöpfe, Links) auf Grund'],
    ['#0f6b5c', '#dff2ec', 'aktiver Leistenpunkt'], ['#5f5a52', '#ffffff', 'Leiste (inaktiv) auf Weiß']].forEach(([a, b, was]) => check('[design-weich-kontrast] ' + was + ' mind. 4,5 : 1', kontrast(a, b) >= 4.5, kontrast(a, b).toFixed(2)));
  check('[design-weich-kontrast] Farben wie vorgegeben', var_('dw-amber') === '#FAC775' && var_('dw-lila') === '#CECBF6' && var_('dw-gruen') === '#9FE1CB' && var_('dw-koralle') === '#F5C4B3' && var_('dw-rot') === '#FCEBEB');
  // Beratungsmodus: Startseite und Leiste unverändert (nur Farben/Rundungen)
  check('[design-weich] Stil: #dwStart und neue Leiste nur ohne Beratungsmodus (html.design-weich:not(.ber-an))', /html\.design-weich:not\(\.ber-an\) #dwStart \{ display: block; \}/.test(tpl) && !/html\.design-weich #dwStart/.test(tpl) && /#dwStart, \.appnav \.nav-suche, \.appnav \.dw-marke \{ display: none; \}/.test(tpl));

  // ---------- Texte: 13 Sprachen + Einfache Sprache ----------
  const KEYS = ['dw.hallo', 'dw.check.h', 'dw.check.los', 'dw.brief', 'dw.brief.t', 'dw.pflege', 'dw.pflege.t', 'dw.antrag', 'dw.antrag.t', 'dw.frist.h', 'dw.set.label', 'dw.set.t'];
  const SPR = ['de', 'en', 'ar', 'fa', 'fa-AF', 'fr', 'pl', 'ps', 'ro', 'ru', 'so', 'tr', 'uk'];
  SPR.forEach((l) => { const o = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'lang', 'bausteine', l + '.json'), 'utf8')); const fehlt = KEYS.filter((k) => !o[k] || !String(o[k]).trim()); check('[design-weich] Texte vollständig: ' + l, !fehlt.length, fehlt); });
  { const e = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'lang', 'einfach', 'bausteine.json'), 'utf8')); check('[design-weich] Einfache Sprache vollständig', KEYS.every((k) => e[k])); }
  const vorlage = (id) => new RegExp('id="' + id + '"').test(tpl);
  check('[design-weich] Bausteine in der Vorlage: dwStart, dwCheck, dwZahnrad, dwHilfe, dwFrist, dwBrief, dwPflege, dwAntrag, designBtn, navSuche', ['dwStart', 'dwCheck', 'dwZahnrad', 'dwHilfe', 'dwFrist', 'dwBrief', 'dwPflege', 'dwAntrag', 'designBtn', 'navSuche'].every(vorlage));

  // ---------- Standard: altes Aussehen ----------
  {
    const A = starte(ROH, { 'lotse.ack': '1', 'lotse-lang': 'de' }); await bereit(A); await warte(50);
    check('[design-weich] Standard: bisheriges Aussehen (keine Klasse design-weich, nichts gespeichert)', !weich(A) && !('lotse-design' in A.mem));
    check('[design-weich] Standard: Schalter aus, Zustand „Aus“', A.$('designBtn').getAttribute('aria-checked') === 'false' && A.$('designBtn').querySelector('.schalter-zst').textContent === 'Aus');
    check('[design-weich] Standard: bisherige Kacheln und Knöpfe unverändert da', !!A.$('goLeistungen') && !!A.$('goBriefe') && !!A.$('goPflege') && !!A.$('h-start'));
    // Schalter an
    A.w.__solo.unterseite('einst', 'about'); await warte(20);
    A.klick(A.$('designBtn')); await warte(20);
    check('[design-weich] Schalter an: Klasse gesetzt, gespeichert „weich“, Zustand „An“', weich(A) && A.mem['lotse-design'] === 'weich' && A.$('designBtn').getAttribute('aria-checked') === 'true' && A.$('designBtn').querySelector('.schalter-zst').textContent === 'An');
    // nach Neustart weiter an
    const B = starte(ROH, Object.assign({}, A.mem)); await bereit(B); await warte(50);
    check('[design-weich] Neustart: Testdesign bleibt an', weich(B) && B.$('designBtn').getAttribute('aria-checked') === 'true');
    // Schalter aus
    B.w.__solo.unterseite('einst', 'about'); await warte(20);
    B.klick(B.$('designBtn')); await warte(20);
    check('[design-weich] Schalter aus: Klasse weg, gespeichert „aus“', !weich(B) && B.mem['lotse-design'] === 'aus');
    check('[design-weich] keine Skriptfehler (Standard, Schalter)', !A.errors.length && !B.errors.length, A.errors.concat(B.errors));
    A.w.close(); B.w.close();
  }
  // ---------- URL-Parameter ----------
  {
    const A = starte(ROH, { 'lotse.ack': '1', 'lotse-lang': 'de' }, '?design=weich'); await bereit(A); await warte(50);
    check('[design-weich] ?design=weich schaltet an und speichert', weich(A) && A.mem['lotse-design'] === 'weich' && A.$('designBtn').getAttribute('aria-checked') === 'true');
    const B = starte(ROH, Object.assign({}, A.mem), '?design=aus'); await bereit(B); await warte(50);
    check('[design-weich] ?design=aus schaltet aus', !weich(B) && B.mem['lotse-design'] === 'aus');
    A.w.close(); B.w.close();
  }
  // ---------- Bedienung im Testdesign (ohne Lizenz) ----------
  {
    const A = starte(ROH, { 'lotse.ack': '1', 'lotse-lang': 'de', 'lotse-design': 'weich' }); await bereit(A); await warte(100);
    check('[design-weich] Texte gesetzt: „Hallo“, „Was steht mir zu?“, „Check starten“', A.d.querySelector('.dw-hallo').textContent === 'Hallo' && A.d.querySelector('.dw-haupt-h').textContent === 'Was steht mir zu?' && A.$('dwCheck').textContent.includes('Check starten'));
    check('[design-weich] ohne Frist: keine Frist-Kachel', A.$('dwFrist').hidden === true);
    check('[design-weich] Kacheln der Start-Fassung sichtbar: Brief, Pflege, Antrag', !A.$('dwBrief').hidden && !A.$('dwPflege').hidden && !A.$('dwAntrag').hidden);
    A.klick(A.$('dwCheck')); await warte(50);
    check('[design-weich] „Check starten“ öffnet den Check', ansicht(A) === 'leistungen', ansicht(A));
    nav(A, 'start'); await warte(30);
    A.klick(A.$('dwZahnrad')); await warte(30);
    check('[design-weich] Zahnrad öffnet die Einstellungen', ansicht(A) === 'einst', ansicht(A));
    nav(A, 'start'); await warte(30);
    A.klick(A.$('dwBrief')); await warte(30);
    check('[design-weich] „Brief verstehen“ öffnet „Brief prüfen“', ansicht(A) === 'briefe', ansicht(A));
    nav(A, 'start'); await warte(30);
    A.klick(A.$('dwPflege')); await warte(30);
    check('[design-weich] „Pflege einschätzen“ öffnet Pflege', /^pflege/.test(ansicht(A) || ''), ansicht(A));
    nav(A, 'start'); await warte(30);
    A.klick(A.$('dwAntrag')); await bis(() => !!A.$('afh') && !A.$('afh').hidden, 3000); await warte(50);
    check('[design-weich-antrag] „Antrag ausfüllen“ ohne Check-Ergebnis: Auswahl der Ausfüllhilfe (5 Anträge), keine leere Mappe, kein stummer Sprung zum Check', !!A.$('afh') && !A.$('afh').hidden && A.d.querySelectorAll('[data-afh-wahl]').length === 5 && A.$('mappe').hidden === true && ansicht(A) === 'start', ansicht(A));
    A.klick(A.$('afhClose')); await warte(50);
    check('[design-weich-antrag] Zurück aus der Ausfüllhilfe: wieder die Startseite', A.$('afh').hidden && ansicht(A) === 'start' && !A.$('app').classList.contains('pm'));
    nav(A, 'start'); await warte(30);
    A.klick(A.$('navSuche')); await warte(30);
    check('[design-weich] Suche in der Leiste öffnet das Such-Fenster', A.$('suFenster').hidden === false);
    A.w.Suche.schliessen(false); await warte(10);
    // Ratsuchende: nichts für Berater
    check('[design-weich] ohne Lizenz: keine Berater-Inhalte (kein ber-an, Berater-Startseite leer, kein Band, kein Regler sichtbar)', !A.d.documentElement.classList.contains('ber-an') && A.$('bwStart').hidden && !A.$('bwStart').textContent.trim() && A.$('beratungBand').hidden && !/Für Fachkräfte|Beratungsmodus|Fälle/.test(A.$('dwStart').textContent));
    // Sprache: Arabisch von rechts nach links, Texte übersetzt
    if (A.w.__solo.sprache) { A.w.__solo.sprache('ar'); } else { const s = A.$('lang'); if (s) { s.value = 'ar'; s.dispatchEvent(new A.w.Event('change', { bubbles: true })); } }
    await bis(() => A.$('app').getAttribute('dir') === 'rtl', 4000); await warte(50);
    check('[design-weich] Arabisch: von rechts nach links, Kacheln übersetzt', A.$('app').getAttribute('dir') === 'rtl' && A.d.querySelector('.dw-haupt-h').textContent === 'ما الذي يحق لي؟' && A.$('designBtn').querySelector('.schalter-zst').textContent !== 'An', [A.$('app').getAttribute('dir'), A.d.querySelector('.dw-haupt-h').textContent]);
    check('[design-weich] keine Skriptfehler (Bedienung)', !A.errors.length, A.errors);
    A.w.close();
  }
  // ---------- „Antrag ausfüllen“ mit Check-Ergebnis: Antragsmappe öffnet ----------
  {
    const HH = { adults: 1, kids: 1, kidsU6: 1, kids14: 0, young: 0, ek1Art: 'lohn', ek1Brutto: '1600', ek1Netto: '1250', miete: '750', plz: '90402', vermoegen: '500', bezug: {} };
    const A = starte(ROH, { 'lotse.ack': '1', 'lotse-lang': 'de', 'lotse-design': 'weich', 'lotse.state': JSON.stringify({ s: HH, p: {}, e: true }), 'lotse.checkWeg': 'alles' }); await bereit(A); await warte(200);
    A.klick(A.$('dwAntrag')); await bis(() => A.$('mappe').hidden === false, 4000);
    check('[design-weich-antrag] „Antrag ausfüllen“ mit Check-Ergebnis: Antragsmappe öffnet (wie bisher)', A.$('mappe').hidden === false, ansicht(A));
    check('[design-weich] keine Skriptfehler (Antragsmappe)', !A.errors.length, A.errors);
    A.w.close();
  }
  // ---------- [design-weich-zahnrad] Zahnrad auf jeder Seite, Rückweg ohne Datenverlust ----------
  {
    const HH = { adults: 1, kids: 1, kidsU6: 1, kids14: 0, young: 0, ek1Art: 'lohn', ek1Brutto: '1600', ek1Netto: '1250', miete: '750', plz: '90402', vermoegen: '500', bezug: {} };
    const A = starte(ROH, { 'lotse.ack': '1', 'lotse-lang': 'de', 'lotse-design': 'weich', 'lotse.state': JSON.stringify({ s: HH, p: {}, e: true }), 'lotse.checkWeg': 'alles' }); await bereit(A); await warte(200);
    const Z = A.$('dwZahnradW');
    check('[design-weich-zahnrad] Zahnrad steht in den Werkzeugen oben rechts neben „Hilfe“ (gleiche Stelle auf allen Seiten außer Start), Startseite hat ihr eigenes daneben', !!Z && Z.parentNode === A.$('werkzeuge') && Z.previousElementSibling === A.$('hilfeKnopf') && A.$('dwZahnrad').previousElementSibling === A.$('dwHilfe'));
    check('[design-weich-zahnrad] Stil: Zahnrad nur im Testdesign, auf allen Seiten und über Antragsmappe/Ausfüllhilfe; Leistenknopf Einstellungen im Testdesign aus (Handy und PC)',
      /\.werkzeuge \.dw-zahnrad-w, #dwEinstZurueckZeile\[hidden\] \{ display: none; \}/.test(tpl) && /html\.design-weich:not\(\.ber-an\) \.app:not\(\[data-ansicht="start"\]\) \.werkzeuge \.dw-zahnrad-w \{ display: grid; \}/.test(tpl) &&
      /html\.design-weich:not\(\.ber-an\) \.app\.pm \.werkzeuge > \.dw-zahnrad-w \{ display: grid !important; \}/.test(tpl) && (tpl.match(/html\.design-weich:not\(\.ber-an\) \.appnav \[data-ansicht="einst"\] \{ display: none; \}/g) || []).length === 2);
    const zustand = () => ({ a: ansicht(A), us: [...A.d.querySelectorAll('#v-' + ansicht(A) + ' .unterseite:not([hidden])')].map((u) => u.getAttribute('data-seite')).join(), mappe: !A.$('mappe').hidden, afh: !!A.$('afh') && !A.$('afh').hidden, h: [...A.d.querySelectorAll('#v-' + ansicht(A) + ' h2, #v-' + ansicht(A) + ' h3, #afh h2, #mappe h2')].filter((h) => !h.closest('[hidden]')).map((h) => h.textContent.trim()).slice(0, 3).join(' | ') });
    async function rundreise(name, vorbereiten) {
      await vorbereiten(); await warte(150);
      const vorher = zustand(), miete = A.$('miete').value;
      A.klick(A.$(vorher.a === 'start' && !vorher.afh && !vorher.mappe ? 'dwZahnrad' : 'dwZahnradW')); await warte(80);
      const inEinst = ansicht(A) === 'einst' && !A.$('dwEinstZurueckZeile').hidden;
      A.klick(A.$('dwEinstZurueck')); await bis(() => JSON.stringify(zustand()) === JSON.stringify(vorher), 3000); await warte(50);
      const nachher = zustand();
      check('[design-weich-zahnrad] ' + name + ': Zahnrad öffnet die Einstellungen, „Zurück“ führt zur selben Stelle mit denselben Eingaben', inEinst && JSON.stringify(nachher) === JSON.stringify(vorher) && A.$('miete').value === miete, { inEinst, vorher, nachher });
    }
    const zuStart = async () => { if (A.$('afh') && !A.$('afh').hidden) A.klick(A.$('afhClose')); if (!A.$('mappe').hidden) A.klick(A.$('mappeClose')); await warte(30); nav(A, 'start'); await warte(50); };
    await rundreise('Startseite', async () => { await zuStart(); });
    await rundreise('Check mit Eingabe', async () => { await zuStart(); A.klick(A.$('dwCheck')); await warte(80); const m = A.$('miete'); m.value = '777'; m.dispatchEvent(new A.w.Event('input', { bubbles: true })); m.dispatchEvent(new A.w.Event('change', { bubbles: true })); });
    await rundreise('Brief prüfen → Jobcenter', async () => { await zuStart(); A.klick(A.$('dwBrief')); await warte(80); A.klick(A.$('brief-jc')); });
    await rundreise('Pflege', async () => { await zuStart(); A.klick(A.$('dwPflege')); });
    await rundreise('Mein Ordner', async () => { await zuStart(); nav(A, 'ordner'); });
    await rundreise('Mein Ordner → Fristen', async () => { await zuStart(); nav(A, 'ordner'); await warte(50); A.klick(A.$('or-fristliste')); });
    await rundreise('Mein Ordner → Meine Anträge', async () => { await zuStart(); nav(A, 'ordner'); await warte(50); A.klick(A.$('or-antraege')); });
    await rundreise('Antragsmappe', async () => { await zuStart(); A.klick(A.$('dwAntrag')); await bis(() => !A.$('mappe').hidden, 3000); });
    await rundreise('Ausfüllhilfe Auswahl', async () => { await zuStart(); A.w.Ausfuellhilfe.oeffnen(null); await bis(() => !!A.$('afh') && !A.$('afh').hidden, 3000); });
    await rundreise('Ausfüllhilfe Wohngeld über der Antragsmappe', async () => { await zuStart(); A.klick(A.$('dwAntrag')); await bis(() => !A.$('mappe').hidden, 3000); A.w.Ausfuellhilfe.oeffnen('wohngeld'); await bis(() => !!A.$('afh') && !A.$('afh').hidden, 3000); });
    // nach der Ausfüllhilfe über der Mappe: Zurück aus dem Blatt führt wieder in die Mappe
    A.klick(A.$('afhClose')); await warte(50);
    check('[design-weich-zahnrad] nach dem Rückweg: Ausfüllhilfe schließen führt wieder in die Antragsmappe', !A.$('mappe').hidden);
    A.klick(A.$('mappeClose')); await warte(30);
    // Einstellungen anders verlassen (Leiste): Rückweg verfällt
    nav(A, 'ordner'); await warte(30); A.klick(A.$('dwZahnradW')); await warte(50); nav(A, 'start'); await warte(50); nav(A, 'einst'); await warte(30);
    check('[design-weich-zahnrad] Einstellungen über die Leiste/anders verlassen: kein alter Rückweg', A.$('dwEinstZurueckZeile').hidden);
    // PIN-Sperre: App dahinter inert → Zahnrad öffnet nichts
    nav(A, 'ordner'); await warte(30); A.$('app').inert = true; A.klick(A.$('dwZahnradW')); await warte(50);
    check('[design-weich-zahnrad] PIN-Sperre (App inert): Zahnrad öffnet nichts', ansicht(A) === 'ordner'); A.$('app').inert = false;
    check('[design-weich-zahnrad] keine Skriptfehler (Zahnrad)', !A.errors.length, A.errors);
    A.w.close();
  }
  // ---------- [design-weich-zahnrad] Ansicht für Ratsuchende: Zahnrad zeigt nur, was dort erlaubt ist ----------
  {
    const T = await testLizenzen();
    const A = starte(T.html(ROH), { 'lotse.ack': '1', 'lotse-lang': 'de', 'lotse.beratung': '1', 'lotse.profi': T.gueltig, 'lotse-design': 'weich', 'lotse.rsAnsicht': '1' });
    await bis(() => A.w.SoloProfi && A.w.SoloProfi.geladen(), 8000); await warte(300);
    nav(A, 'ordner'); await warte(50);
    A.klick(A.$('dwZahnradW')); await warte(80);
    const vis = (id) => { const e = A.$(id); return !!e && !e.closest('[hidden]') && !e.hidden; };
    check('[design-weich-zahnrad] Ansicht für Ratsuchende: Zahnrad öffnet die Einstellungen ohne Berater-Teile (kein Regler, keine Lizenz-Verwaltung, kein Beratungsmodus)', ansicht(A) === 'einst' && !A.d.documentElement.classList.contains('ber-an') && !vis('beratungBtn') && !vis('plEntfernen') && !vis('rsAnBtn'), ansicht(A));
    A.w.__solo.unterseite('einst', 'sicher'); await warte(50);
    check('[design-weich-zahnrad] Ansicht für Ratsuchende: unter „Sicherheit und Daten“ weiter keine PIN-Änderung und kein „Alles löschen“ (wie ohne Testdesign)', !vis('vgPin1') && !vis('vgPinSchalter') && !/Alles auf diesem Gerät löschen/.test([...A.$('es-sicher').querySelectorAll('button')].filter((b) => !b.closest('[hidden]')).map((b) => b.textContent).join(' ')));
    A.klick(A.d.querySelector('#es-sicher [data-nav-zurueck]')); await warte(50);
    A.klick(A.$('dwEinstZurueck')); await bis(() => ansicht(A) === 'ordner', 3000);
    check('[design-weich-zahnrad] Ansicht für Ratsuchende: Zurück führt wieder nach „Mein Ordner“, Ansicht bleibt an', ansicht(A) === 'ordner' && A.mem['lotse.rsAnsicht'] === '1');
    check('[design-weich-zahnrad] keine Skriptfehler (Ratsuchende)', !A.errors.length, A.errors);
    A.w.close();
  }
  // ---------- Frist-Kachel nur mit Frist ----------
  {
    const mem = { 'lotse.ack': '1', 'lotse-lang': 'de', 'lotse-design': 'weich' };
    const A = starte(ROH, mem); await bereit(A); await warte(100);
    A.w.FristenOrdner.hinzu({ art: 'eigen', titel: 'Testfrist Kachel', bis: tagIn(9), quelle: 'hand' }); await warte(20);
    nav(A, 'ordner'); await warte(20); nav(A, 'start'); await bis(() => !A.$('dwFrist').hidden, 3000);
    check('[design-weich] mit Frist: Frist-Kachel zeigt Titel und Datum', !A.$('dwFrist').hidden && A.$('dwFristT').textContent === 'Testfrist Kachel' && /Bis/.test(A.$('dwFristD').textContent), A.$('dwFrist').textContent);
    A.klick(A.$('dwFrist')); await bis(() => ansicht(A) === 'ordner' && A.$('ordnerFristen').hidden === false, 3000);
    check('[design-weich] Frist-Kachel öffnet die Fristen in „Mein Ordner“', ansicht(A) === 'ordner' && A.$('ordnerFristen').hidden === false, ansicht(A));
    // altes Aussehen: Frist-Kachel nie sichtbar
    nav(A, 'start'); await warte(20);
    A.w.Design.umschalten(false); await warte(20);
    check('[design-weich] altes Aussehen: Frist-Kachel versteckt', A.$('dwFrist').hidden === true);
    check('[design-weich] keine Skriptfehler (Frist)', !A.errors.length, A.errors);
    A.w.close();
  }
  // ---------- Mit Lizenz im Beratungsmodus: Berater-Startseite bleibt ----------
  {
    const T = await testLizenzen();
    const A = starte(T.html(ROH), { 'lotse.ack': '1', 'lotse-lang': 'de', 'lotse.beratung': '1', 'lotse.profi': T.gueltig, 'lotse-design': 'weich' });
    await bis(() => A.w.SoloProfi && A.w.SoloProfi.geladen(), 8000); await bis(() => A.w.SoloBeratung && A.w.SoloBeratung.an(), 8000);
    nav(A, 'start'); await warte(50);
    check('[design-weich] Beratungsmodus mit Lizenz: html.ber-an gesetzt, Berater-Startseite da, Testdesign nur Farben', weich(A) && A.d.documentElement.classList.contains('ber-an') && !A.$('bwStart').hidden);
    check('[design-weich] keine Skriptfehler (Beratungsmodus)', !A.errors.length, A.errors);
    A.w.close();
  }
  console.log((fehler ? 'FEHLER ' : 'OK ') + (n - fehler) + '/' + n + ' Prüfungen (test-design-weich)');
  process.exit(fehler ? 1 : 0);
})().catch((e) => { console.log('FAIL Absturz', e && e.stack); process.exit(1); });
