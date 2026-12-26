// Testdesign „Stil 4 – weich und übersichtlich“ (src/design.js, nur zuschaltbar; Auftrag David 13.12.2026), SoLo Start.
// Design „Stil 4“ als Standard (Entscheidung David 14.12.2026; vorher Testdesign zum Zuschalten).
// [design-weich] SoLo hat immer html.design-weich; kein Schalter, kein ?design= mehr, ein alter Wert „lotse-design“ wird gelöscht; SoLo Pflege & Rente
//   bekommt das Modul nicht. Startkacheln sind die bestehenden Knöpfe (#goLeistungen „Was steht mir zu?“/„Check starten“, #goBriefe, #goPflege) plus
//   #dwFrist und #dwAntrag.
//   „Check starten“ öffnet den Check, Zahnrad öffnet die Einstellungen, Kacheln Brief/Pflege/Antrag öffnen die bestehenden Ziele, Suche in der Leiste
//   öffnet das Such-Fenster. Frist-Kachel nur mit offener Frist (und öffnet die Fristen). Ohne Lizenz nichts für Berater; mit Lizenz im
//   Beratungsmodus bleibt die Berater-Startseite (Stil-Regel html.ber-an blendet #dwStart aus). Alle Texte dw.* in 13 Sprachen + Einfache Sprache.
// [design-weich-zahnrad] Zahnrad auf jeder Seite oben rechts neben „Hilfe“ (auch Antragsmappe, Ausfüllhilfe, Unterseiten): öffnet die Einstellungen,
//   „← Zurück“ führt zur selben Stelle mit denselben Eingaben; PIN-Sperre und Ansicht für Ratsuchende werden nicht umgangen.
// [design-weich-antrag] „Antrag ausfüllen“: direkt die Auswahl der Anträge (src/antragsweg-app.js wahlSeite); mit Check-Ergebnis passende zuerst und ein Link zur Antragsmappe.
// [design-weich-wechsel] Fehlerart „Daten anderer sichtbar“ (Fund 14.12.2026, ansicht-rs-leck zeitweise rot): Die Frist-Kachel zeigt nach einem
//   Vorgangswechsel sofort nichts mehr vom vorigen Vorgang (Gegenprobe: zurück zum Vorgang mit Frist zeigt sie wieder).
// [design-weich-kontrast] Farbpaare erfüllen WCAG AA (Text mind. 4,5 : 1), auch Seitenleiste, Kennzahlen und Farbmarken der Berater-Ansicht.
// [design-weich-berater] Beratungsmodus (Skizze A): Gruß nach Tageszeit + „Neuer Fall“, Kennzahlen Fälle / Fristen in 7 Tagen / Beratungen diesen Monat
//   (nur mit eingeschalteter Statistik, sonst keine Karte), Farbmarken Check/Pflege/Bescheid nur aus vorhandenen Angaben (Gegenprobe: Fall ohne Angaben
//   ohne Marke; gesperrter Fall ohne Marke), „nur Kürzel“ bleibt; Seitenleiste „Fristen“ zeigt nur Fälle mit Frist, „Alle Fälle zeigen“ zurück;
//   „Statistik“ nur wenn eingeschaltet. Ohne Lizenz: nichts davon (Kennzahlen, Marken, Leistenpunkte bleiben aus).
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
const kzVon = (S, id) => { const e = S.$(id); return e ? e.querySelector('.bw-kpi-z').textContent : null; };
const kontrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

(async () => {
  const tpl = fs.readFileSync(path.join(ROOT, 'src', 'template.html'), 'utf8');
  // ---------- [design-weich-kontrast] ----------
  const var_ = (name) => { const m = new RegExp('--' + name + ':\\s*(#[0-9A-Fa-f]{6})').exec(tpl); return m && m[1]; }; // Palette (:root), erster Treffer = hell
  const PAARE = [['dw-amber-ink', 'dw-amber', 'Check-Kachel'], ['dw-lila-ink', 'dw-lila', 'Brief'], ['dw-gruen-ink', 'dw-gruen', 'Pflege'], ['dw-koralle-ink', 'dw-koralle', 'Antrag'], ['dw-rot-ink', 'dw-rot', 'Frist']];
  PAARE.forEach(([a, b, was]) => { const k = var_(a) && var_(b) ? kontrast(var_(a), var_(b)) : 0; check('[design-weich-kontrast] ' + was + ' ' + var_(a) + ' auf ' + var_(b) + ' mind. 4,5 : 1', k >= 4.5, k.toFixed(2)); });
  [['#ffffff', '#412402', 'Knopf „Check starten“'], ['#2b2a28', '#FBF7F2', 'Text auf warmem Grund'], ['#5f5a52', '#FBF7F2', 'graue Unterzeile auf Grund'], ['#0f6b5c', '#FBF7F2', 'Petrol (Knöpfe, Links) auf Grund'],
    ['#0f6b5c', '#dff2ec', 'aktiver Leistenpunkt'], ['#5f5a52', '#ffffff', 'Leiste (inaktiv) auf Weiß'],
    ['#DCE8E5', '#1F3A36', 'Seitenleiste Berater: Eintrag'], ['#ffffff', '#3A524E', 'Seitenleiste Berater: aktiver Eintrag'], ['#ffffff', '#1F3A36', 'Seitenleiste: Marke'],
    ['#791F1F', '#FEF5F5', 'Kennzahl Fristen'], ['#5f5a52', '#ffffff', 'Kennzahl-Unterzeile'], ['#412402', '#FAEBCB', 'Marke Check'], ['#04342C', '#D9F2EA', 'Marke Pflege'], ['#26215C', '#E6E4F8', 'Marke Bescheid']].forEach(([a, b, was]) => check('[design-weich-kontrast] ' + was + ' mind. 4,5 : 1', kontrast(a, b) >= 4.5, kontrast(a, b).toFixed(2)));
  // Davids Vorgabe; Lila, Koralle, Rot leicht angepasst für Rot-/Grünschwäche (tools/kontrast-pruefen.js, ΔE ≥ 12 zwischen den Startkacheln)
  check('[design-weich-kontrast] Farben wie vorgegeben bzw. leicht angepasst', var_('dw-amber') === '#FAC775' && var_('dw-lila') === '#D3D0F7' && var_('dw-gruen') === '#9FE1CB' && var_('dw-koralle') === '#F2B4A0' && var_('dw-rot') === '#FEF5F5', [var_('dw-lila'), var_('dw-koralle'), var_('dw-rot')]);
  check('[design-weich-kontrast] keine Farbwerte im Stil-Block (alle in der Palette, tools/kontrast-pruefen.js)', !/#[0-9a-f]{3,8}\b|rgba?\(/i.test(tpl.slice(tpl.indexOf('/* ===== Design „Stil 4 – weich und übersichtlich“ (Standard'), tpl.indexOf('/*VAR-STIL*/'))));
  // Beratungsmodus: Startseite und Leiste unverändert (nur Farben/Rundungen)
  check('[design-weich] Stil: #dwStart nur ohne Beratungsmodus; Suche/Marke/Fristen/Statistik in der Leiste standardmäßig aus', /html\.design-weich:not\(\.ber-an\) #dwStart \{ display: block; \}/.test(tpl) && !/html\.design-weich #dwStart/.test(tpl) && /#dwStart, \.appnav \.nav-suche, \.appnav \.dw-marke, \.appnav \.nav-fristen, \.appnav \.nav-stat, \.appnav \.nav-ber \{ display: none; \}/.test(tpl));
  check('[design-weich-berater] „Fälle“ im Start-Knopf bleibt ohne Beratungsmodus auch bei großer Schrift aus (!important gegen html.schrift-gross … > span)', /\.appnav button > \.nav-ber \{ display: none !important; \}/.test(tpl) && /> \.nav-ber \{ display: inline !important; \}/.test(tpl));
  check('[design-weich-berater] Farbmarken haben eigene Klassen (nicht die Klasse „check“ der Ankreuzfelder)', /\.bw-m-check \{/.test(tpl) && !/\.bw-m\.check/.test(tpl));
  check('[design-weich-berater] Stil: Fristen/Suche nur Beratungsmodus am PC, Statistik nur eingeschaltet, Seitenleiste #1F3A36, keine asymmetrischen Rundungen im Berater-Teil',
    /html\.design-weich\.ber-an \.appnav \.nav-fristen, html\.design-weich\.ber-an \.appnav \.nav-suche \{ display: flex; \}/.test(tpl) && /html\.design-weich\.ber-an\.bw-stat-an \.appnav \.nav-stat \{ display: flex; \}/.test(tpl) &&
    /html\.design-weich\.ber-an \.appnav \{ background: var\(--s4-seite\);/.test(tpl) && var_('s4-seite') === '#1F3A36' && !/border-(end|start)-(start|end)-radius/.test(tpl.slice(tpl.indexOf('Beratungsmodus am PC, Skizze A'), tpl.indexOf('/*VAR-STIL*/'))));

  // ---------- Texte: 13 Sprachen + Einfache Sprache ----------
  const KEYS = ['dw.hallo', 'dw.check.h', 'dw.check.los', 'dw.brief', 'dw.brief.t', 'dw.pflege', 'dw.pflege.t', 'dw.antrag', 'dw.antrag.t', 'dw.frist.h'];
  const BKEYS = ['bw.gruss.morgen', 'bw.gruss.tag', 'bw.gruss.abend', 'bw.kpi.faelle', 'bw.kpi.fristen', 'bw.m.check', 'bw.m.pflege', 'bw.m.bescheid', 'bw.nurFristen', 'bw.alle'];
  const SPR = ['de', 'en', 'ar', 'fa', 'fa-AF', 'fr', 'pl', 'ps', 'ro', 'ru', 'so', 'tr', 'uk'];
  SPR.forEach((l) => { const o = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'lang', 'bausteine', l + '.json'), 'utf8')); const fehlt = KEYS.filter((k) => !o[k] || !String(o[k]).trim()); check('[design-weich] Texte vollständig: ' + l, !fehlt.length, fehlt); });
  SPR.forEach((l) => { const o = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'lang', 'faelle', l + '.json'), 'utf8')); const fehlt = BKEYS.filter((k) => !o[k] || !String(o[k]).trim()); check('[design-weich-berater] Texte vollständig: ' + l, !fehlt.length, fehlt); });
  { const de = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'lang', 'faelle', 'de.json'), 'utf8')); check('[design-weich-berater] Berater-Texte auf Deutsch in Sie-Form (kein du/dein/dir)', !Object.values(de).some((x) => /\b(du|dein\w*|dir|dich)\b/i.test(x)), Object.values(de).filter((x) => /\b(du|dein\w*|dir|dich)\b/i.test(x))); }
  { const e = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'lang', 'einfach', 'bausteine.json'), 'utf8')); check('[design-weich] Einfache Sprache vollständig', KEYS.every((k) => e[k])); }
  SPR.concat(['einfach']).forEach((l) => { const f = l === 'einfach' ? path.join(ROOT, 'src', 'lang', 'einfach', 'bausteine.json') : path.join(ROOT, 'src', 'lang', 'bausteine', l + '.json'); check('[design-weich] Schalter-Texte des Testdesigns entfernt: ' + l, !/"dw\.set\./.test(fs.readFileSync(f, 'utf8'))); });
  const vorlage = (id) => new RegExp('id="' + id + '"').test(tpl);
  check('[design-weich] Bausteine in der Vorlage: dwStart, dwZahnrad, dwHilfe, dwFrist, dwAntrag, navSuche, navFristen, navStat; kein Schalter, keine Doppel-Kacheln', ['dwStart', 'dwZahnrad', 'dwHilfe', 'dwFrist', 'dwAntrag', 'navSuche', 'navFristen', 'navStat'].every(vorlage) && !['designBtn', 'dwCheck', 'dwBrief', 'dwPflege'].some(vorlage));
  check('[design-weich] Startkacheln: Reihenfolge Check, Frist, Pflege, Brief, Antrag (Pflege vor Brief, David 13.12.2026); Frist und Antrag stehen im Raster der bestehenden Knöpfe', /<div class="start-raster">\s*<button[^>]*id="goLeistungen"[\s\S]*?id="dwFrist"[\s\S]*?id="goPflege"[\s\S]*?id="goBriefe"[\s\S]*?id="dwAntrag"/.test(tpl));
  { const pf = fs.existsSync(path.join(ROOT, 'dist', 'solo-pflege.html')) ? fs.readFileSync(path.join(ROOT, 'dist', 'solo-pflege.html'), 'utf8') : null; check('[design-weich] SoLo Start hat das Design, SoLo Pflege & Rente nicht (Modul fehlt dort)', /classList\.add\('design-weich'\)/.test(ROH) && (pf === null || !/classList\.add\('design-weich'\)/.test(pf))); }

  // ---------- Standard: immer Stil 4, alter Testwert wird gelöscht ----------
  {
    const A = starte(ROH, { 'lotse.ack': '1', 'lotse-lang': 'de', 'lotse-design': 'aus' }); await bereit(A); await warte(50);
    check('[design-weich] Standard: Klasse design-weich immer gesetzt (auch mit altem Testwert „aus“), kein Schalter, Bausteine freigegeben', weich(A) && !A.$('designBtn') && !A.$('dwStart').hidden && !A.$('navSuche').hidden);
    const B = starte(ROH, { 'lotse.ack': '1', 'lotse-lang': 'de' }, '?design=aus'); await bereit(B); await warte(50);
    check('[design-weich] Standard: ?design=aus wirkt nicht mehr', weich(B));
    check('[design-weich] keine Skriptfehler (Standard)', !A.errors.length && !B.errors.length, A.errors.concat(B.errors));
    A.w.close(); B.w.close();
  }
  // ---------- Bedienung (ohne Lizenz) ----------
  {
    const A = starte(ROH, { 'lotse.ack': '1', 'lotse-lang': 'de' }); await bereit(A); await warte(100);
    check('[design-weich] Texte gesetzt: „Hallo“, „Was steht mir zu?“, „Check starten“, „Brief verstehen“, „Pflege einschätzen“', A.d.querySelector('.dw-hallo').textContent === 'Hallo' && A.$('goLeistungen').querySelector('b').textContent === 'Was steht mir zu?' && A.$('goLeistungen').textContent.includes('Check starten') && A.$('goBriefe').querySelector('b').textContent === 'Brief verstehen' && A.$('goPflege').querySelector('b').textContent === 'Pflege einschätzen');
    check('[design-weich] ohne Frist: keine Frist-Kachel', A.$('dwFrist').hidden === true);
    check('[design-weich] Kacheln der Start-Fassung sichtbar: Brief, Pflege, Antrag', !A.$('goBriefe').hidden && !A.$('goPflege').hidden && !A.$('dwAntrag').hidden);
    A.klick(A.$('goLeistungen')); await warte(50);
    check('[design-weich] „Check starten“ öffnet den Check', ansicht(A) === 'leistungen', ansicht(A));
    nav(A, 'start'); await warte(30);
    A.klick(A.$('dwZahnrad')); await warte(30);
    check('[design-weich] Zahnrad öffnet die Einstellungen', ansicht(A) === 'einst', ansicht(A));
    nav(A, 'start'); await warte(30);
    A.klick(A.$('goBriefe')); await warte(30);
    check('[design-weich] „Brief verstehen“ öffnet „Brief prüfen“', ansicht(A) === 'briefe', ansicht(A));
    nav(A, 'start'); await warte(30);
    A.klick(A.$('goPflege')); await warte(30);
    check('[design-weich] „Pflege einschätzen“ öffnet Pflege', /^pflege/.test(ansicht(A) || ''), ansicht(A));
    nav(A, 'start'); await warte(30);
    A.klick(A.$('dwAntrag')); await bis(() => !!A.$('aw') && !A.$('aw').hidden, 8000); await warte(50);
    check('[design-weich-antrag] „Antrag ausfüllen“ ohne Check-Ergebnis: Auswahl aller 16 Anträge, kein Link zu einer leeren Mappe, kein stummer Sprung zum Check', !!A.$('aw') && !A.$('aw').hidden && A.d.querySelectorAll('#aw [data-aw-wahl]').length === 16 && !A.d.querySelector('#aw .aw-zur-mappe') && !!A.d.querySelector('#aw .aw-zum-check') && A.$('mappe').hidden === true && ansicht(A) === 'start', ansicht(A));
    A.klick(A.$('awClose')); await warte(50);
    check('[design-weich-antrag] Zurück aus der Auswahl: wieder die Startseite', A.$('aw').hidden && ansicht(A) === 'start' && !A.$('app').classList.contains('pm'));
    nav(A, 'start'); await warte(30);
    A.klick(A.$('navSuche')); await warte(30);
    check('[design-weich] Suche in der Leiste öffnet das Such-Fenster', A.$('suFenster').hidden === false);
    A.w.Suche.schliessen(false); await warte(10);
    // Ratsuchende: nichts für Berater
    check('[design-weich] ohne Lizenz: keine Berater-Inhalte (kein ber-an, Berater-Startseite leer, kein Band, kein Regler sichtbar)', !A.d.documentElement.classList.contains('ber-an') && A.$('bwStart').hidden && !A.$('bwStart').textContent.trim() && A.$('beratungBand').hidden && !/Für Fachkräfte|Beratungsmodus|Fälle/.test(A.$('dwStart').textContent));
    // Sprache: Arabisch von rechts nach links, Texte übersetzt
    if (A.w.__solo.sprache) { A.w.__solo.sprache('ar'); } else { const s = A.$('lang'); if (s) { s.value = 'ar'; s.dispatchEvent(new A.w.Event('change', { bubbles: true })); } }
    await bis(() => A.$('app').getAttribute('dir') === 'rtl', 4000); await warte(50);
    check('[design-weich] Arabisch: von rechts nach links, Kacheln übersetzt', A.$('app').getAttribute('dir') === 'rtl' && A.$('goLeistungen').querySelector('b').textContent === 'ما الذي يحق لي؟', [A.$('app').getAttribute('dir'), A.$('goLeistungen').querySelector('b').textContent]);
    check('[design-weich] keine Skriptfehler (Bedienung)', !A.errors.length, A.errors);
    A.w.close();
  }
  // ---------- „Antrag ausfüllen“ mit Check-Ergebnis: Auswahl mit passenden Anträgen, von dort zur Antragsmappe ----------
  {
    const HH = { adults: 1, kids: 1, kidsU6: 1, kids14: 0, young: 0, ek1Art: 'lohn', ek1Brutto: '1600', ek1Netto: '1250', miete: '750', plz: '90402', vermoegen: '500', bezug: {} };
    const A = starte(ROH, { 'lotse.ack': '1', 'lotse-lang': 'de', 'lotse.state': JSON.stringify({ s: HH, p: {}, e: true }), 'lotse.checkWeg': 'alles' }); await bereit(A); await warte(200);
    A.klick(A.$('dwAntrag')); await bis(() => !!A.d.querySelector('#aw .aw-zur-mappe'), 8000);
    check('[design-weich-antrag] mit Check-Ergebnis: passende Anträge zuerst, übrige zugeklappt', !!A.d.querySelector('#aw .aw > .aw-antraege [data-aw-wahl]') && !!A.d.querySelector('#aw details.aw-mehr:not([open]) [data-aw-wahl]') && A.d.querySelectorAll('#aw [data-aw-wahl]').length === 16);
    A.klick(A.d.querySelector('#aw .aw-zur-mappe')); await bis(() => A.$('mappe').hidden === false, 4000);
    check('[design-weich-antrag] Link „Zur Antragsmappe“: Mappe offen, Auswahl zu', A.$('mappe').hidden === false && A.$('aw').hidden, ansicht(A));
    check('[design-weich] keine Skriptfehler (Antragsmappe)', !A.errors.length, A.errors);
    A.w.close();
  }
  // ---------- [design-weich-zahnrad] Zahnrad auf jeder Seite, Rückweg ohne Datenverlust ----------
  {
    const HH = { adults: 1, kids: 1, kidsU6: 1, kids14: 0, young: 0, ek1Art: 'lohn', ek1Brutto: '1600', ek1Netto: '1250', miete: '750', plz: '90402', vermoegen: '500', bezug: {} };
    const A = starte(ROH, { 'lotse.ack': '1', 'lotse-lang': 'de', 'lotse.state': JSON.stringify({ s: HH, p: {}, e: true }), 'lotse.checkWeg': 'alles' }); await bereit(A); await warte(200);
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
    await rundreise('Check mit Eingabe', async () => { await zuStart(); A.klick(A.$('goLeistungen')); await warte(80); const m = A.$('miete'); m.value = '777'; m.dispatchEvent(new A.w.Event('input', { bubbles: true })); m.dispatchEvent(new A.w.Event('change', { bubbles: true })); });
    await rundreise('Brief prüfen → Jobcenter', async () => { await zuStart(); A.klick(A.$('goBriefe')); await warte(80); A.klick(A.$('brief-jc')); });
    await rundreise('Pflege', async () => { await zuStart(); A.klick(A.$('goPflege')); });
    await rundreise('Mein Ordner', async () => { await zuStart(); nav(A, 'ordner'); });
    await rundreise('Mein Ordner → Fristen', async () => { await zuStart(); nav(A, 'ordner'); await warte(50); A.klick(A.$('or-fristliste')); });
    await rundreise('Mein Ordner → Meine Anträge', async () => { await zuStart(); nav(A, 'ordner'); await warte(50); A.klick(A.$('or-antraege')); });
    await rundreise('Antragsmappe', async () => { await zuStart(); A.klick(A.$('dwAntrag')); await bis(() => !!A.d.querySelector('#aw .aw-zur-mappe'), 8000); A.klick(A.d.querySelector('#aw .aw-zur-mappe')); await bis(() => !A.$('mappe').hidden, 3000); });
    await rundreise('Ausfüllhilfe Auswahl', async () => { await zuStart(); A.w.Ausfuellhilfe.oeffnen(null); await bis(() => !!A.$('afh') && !A.$('afh').hidden, 3000); });
    await rundreise('Ausfüllhilfe Wohngeld über der Antragsmappe', async () => { await zuStart(); A.klick(A.$('dwAntrag')); await bis(() => !!A.d.querySelector('#aw .aw-zur-mappe'), 8000); A.klick(A.d.querySelector('#aw .aw-zur-mappe')); await bis(() => !A.$('mappe').hidden, 3000); A.w.Ausfuellhilfe.oeffnen('wohngeld'); await bis(() => !!A.$('afh') && !A.$('afh').hidden, 3000); });
    // nach der Ausfüllhilfe über der Mappe: Zurück aus dem Blatt führt wieder in die Mappe
    A.klick(A.$('afhClose')); await warte(50);
    check('[design-weich-zahnrad] nach dem Rückweg: Ausfüllhilfe schließen führt wieder in die Antragsmappe', !A.$('mappe').hidden);
    A.klick(A.$('mappeClose')); await warte(30);
    // Einstellungen anders verlassen (Leiste): Rückweg verfällt
    nav(A, 'ordner'); await warte(30); A.klick(A.$('dwZahnradW')); await warte(50); nav(A, 'start'); await warte(50); nav(A, 'einst'); await warte(30);
    if (A.d.documentElement.classList.contains('pc-rs')) { // PC-Ansicht ab 1024 px: „Einstellungen“ steht in der Leiste, „Zurück“ führt zur Seite davor (hier Start), nie zum alten Rückweg
      check('[design-weich-zahnrad] PC: Einstellungen über die Leiste haben „Zurück“', !A.$('dwEinstZurueckZeile').hidden); A.klick(A.$('dwEinstZurueckZeile').querySelector('button')); await warte(60); check('[design-weich-zahnrad] PC: Rückweg zur Seite davor, kein alter', ansicht(A) === 'start', ansicht(A));
    } else check('[design-weich-zahnrad] Einstellungen über die Leiste/anders verlassen: kein alter Rückweg', A.$('dwEinstZurueckZeile').hidden);
    // PIN-Sperre: App dahinter inert → Zahnrad öffnet nichts
    nav(A, 'ordner'); await warte(30); A.$('app').inert = true; A.klick(A.$('dwZahnradW')); await warte(50);
    check('[design-weich-zahnrad] PIN-Sperre (App inert): Zahnrad öffnet nichts', ansicht(A) === 'ordner'); A.$('app').inert = false;
    check('[design-weich-zahnrad] keine Skriptfehler (Zahnrad)', !A.errors.length, A.errors);
    A.w.close();
  }
  // ---------- [design-weich-zahnrad] Ansicht für Ratsuchende: Zahnrad zeigt nur, was dort erlaubt ist ----------
  {
    const T = await testLizenzen();
    const A = starte(T.html(ROH), { 'lotse.ack': '1', 'lotse-lang': 'de', 'lotse.beratung': '1', 'lotse.profi': T.gueltig, 'lotse.rsAnsicht': '1' });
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
    const mem = { 'lotse.ack': '1', 'lotse-lang': 'de' };
    const A = starte(ROH, mem); await bereit(A); await warte(100);
    A.w.FristenOrdner.hinzu({ art: 'eigen', titel: 'Testfrist Kachel', bis: tagIn(9), quelle: 'hand' }); await warte(20);
    nav(A, 'ordner'); await warte(20); nav(A, 'start'); await bis(() => !A.$('dwFrist').hidden, 3000);
    check('[design-weich] mit Frist: Frist-Kachel zeigt Titel und Datum', !A.$('dwFrist').hidden && A.$('dwFristT').textContent === 'Testfrist Kachel' && /Bis/.test(A.$('dwFristD').textContent), A.$('dwFrist').textContent);
    A.klick(A.$('dwFrist')); await bis(() => ansicht(A) === 'ordner' && A.$('ordnerFristen').hidden === false, 3000);
    check('[design-weich] Frist-Kachel öffnet die Fristen in „Mein Ordner“', ansicht(A) === 'ordner' && A.$('ordnerFristen').hidden === false, ansicht(A));
    check('[design-weich] keine Skriptfehler (Frist)', !A.errors.length, A.errors);
    A.w.close();
  }
  // ---------- [design-weich-wechsel] Frist-Kachel beim Vorgangswechsel ----------
  {
    const K = require('./kette-hilfe.js');
    const jetzt = Date.now();
    const liste = [
      { id: '0000000000b1', name: 'Vorgang Bfrist', erstellt: jetzt, geaendert: jetzt, daten: { 'lotse.fristliste': JSON.stringify({ v: 1, e: [{ id: 'fb', art: 'eigen', titel: 'Qwzfrist Wechsel', basis: { fest: tagIn(5) }, neu: 1 }] }) } },
      { id: '0000000000a1', name: 'Vorgang Aleer', erstellt: jetzt - 1000, geaendert: jetzt - 1000, daten: {} }
    ];
    const mem = { 'lotse.ack': '1', 'lotse-lang': 'de', 'lotse.vorgaenge': JSON.stringify({ v: 1, tage: 0, zuletzt: 0, klar: { aktiv: liste[0].id, liste } }), 'lotse.fristliste': liste[0].daten['lotse.fristliste'] };
    const S = K.seite(mem, { fassung: 'start' }); await K.warte(100);
    await K.bis(() => !S.$('dwFrist').hidden, 4000);
    check('[design-weich-wechsel] Vorgang mit Frist geöffnet: Kachel zeigt seine Frist', !S.$('dwFrist').hidden && /Qwzfrist Wechsel/.test(S.$('dwFrist').textContent));
    await K.warte(4300); // nach den Nachlade-Zeitgebern beim Start (src/design.js, bis 4 s): nur der Wechsel selbst darf die Kachel leeren
    K.nav(S, 'ordner'); await K.warte(30);
    const zA = S.d.querySelector('[data-vg-name="Vorgang Aleer"]'); if (zA) zA.click();
    await K.bis(() => S.$('dwFrist').hidden, 3000);
    check('[design-weich-wechsel] nach Wechsel zu einem Vorgang ohne Frist: Kachel weg, kein Text des vorigen Vorgangs im DOM', !!zA && S.$('dwFrist').hidden && !/Qwzfrist/.test(S.$('dwFrist').textContent), [!!zA, S.$('dwFrist').hidden, S.$('dwFrist').textContent]);
    K.nav(S, 'ordner'); await K.warte(30);
    const zB = S.d.querySelector('[data-vg-name="Vorgang Bfrist"]'); if (zB) zB.click();
    await K.bis(() => !S.$('dwFrist').hidden, 3000);
    check('[design-weich-wechsel] Gegenprobe: zurück zum Vorgang mit Frist zeigt sie wieder', !S.$('dwFrist').hidden && /Qwzfrist Wechsel/.test(S.$('dwFrist').textContent));
    check('[design-weich-wechsel] keine Skriptfehler', !S.errors.length, S.errors);
    S.w.close();
  }
  // ---------- [design-weich-berater] Beratungsmodus, Skizze A ----------
  {
    const K = require('./kette-hilfe.js'), TL = require('./profi-testlizenz.js');
    const LIZ = await TL.testLizenzen();
    const jetzt = Date.now();
    const fall = (i, name, daten) => ({ id: ('00000000000' + (i + 1).toString(16)).slice(-12), name, erstellt: jetzt - i * 86400000, geaendert: jetzt - i * 3600000, daten });
    const liste = [
      fall(0, 'Frau Alpha', { 'lotse.state': JSON.stringify({ s: { adults: 1, miete: '500' }, p: {}, e: true }), 'lotse.fristliste': JSON.stringify({ v: 1, e: [{ id: 'f1', art: 'eigen', titel: 'Widerspruch', basis: { fest: tagIn(3) }, neu: 1 }] }) }),
      fall(1, 'Herr Beta', { 'lotse.pflegecheck': JSON.stringify({ a: { '1.1': 2 } }), 'lotse.antraege': JSON.stringify({ v: 1, a: { wohngeld: { s: 'bescheid' } } }) }),
      fall(2, 'Gamma', {})
    ];
    const memVon = (l, extra) => { const m = Object.assign({ 'lotse.ack': '1', 'lotse-lang': 'de', 'lotse.vorgaenge': JSON.stringify({ v: 1, tage: 0, zuletzt: 0, klar: { aktiv: l.length ? l[0].id : null, liste: l } }) }, extra || {}); if (l.length) for (const k in l[0].daten) m[k] = l[0].daten[k]; return m; };
    const berater = async (mem) => {
      const S = K.seite(mem, { fassung: 'start', breite: 1280, html: LIZ.html(K.roh('start')) }); await K.warte(80);
      await TL.lizenzEinlesen(S.w, LIZ.gueltig); K.nav(S, 'einst');
      if (S.$('beratungBtn').getAttribute('aria-checked') !== 'true') S.$('beratungBtn').click();
      await K.warte(30); K.nav(S, 'start'); await K.warte(40); return S;
    };
    const zeile = (S, name) => [...S.d.querySelectorAll('#bwTab tbody tr')].find((tr) => (tr.querySelector('.bw-name') || {}).textContent === name);
    const marken = (S, name) => { const z = zeile(S, name); return z ? [...z.querySelectorAll('.bw-m')].map((m) => m.className.replace('bw-m bw-m-', '')).join() : 'fehlt'; };
    const S = await berater(memVon(liste));
    const h = S.d.documentElement;
    check('[design-weich-berater] Beratungsmodus: ber-an, Berater-Startseite, kein Ratsuchenden-Kopf', h.classList.contains('ber-an') && !S.$('bwStart').hidden);
    check('[design-weich-berater] Gruß nach Tageszeit und „Neuer Fall“ oben', ['Guten Morgen', 'Guten Tag', 'Guten Abend'].includes((S.d.querySelector('.bw-gruss') || {}).textContent) && S.$('bwNeu').closest('.bw-top') !== null);
    const kz = (id) => { const e = S.$(id); return e ? e.querySelector('.bw-kpi-z').textContent + '|' + e.querySelector('.bw-kpi-t').textContent : null; };
    check('[design-weich-berater] Kennzahlen: 3 Fälle, 1 Frist in 7 Tagen (rot); ohne Statistik keine Karte „Abgeschlossene Beratungen diesen Monat“', kz('bwKpiFaelle') === '3|Fälle' && kz('bwKpiFristen') === '1|Fristen in 7 Tagen' && S.$('bwKpiFristen').classList.contains('bw-kpi-frist') && !S.$('bwKpiBeratungen'), [kz('bwKpiFaelle'), kz('bwKpiFristen'), !!S.$('bwKpiBeratungen')]);
    check('[design-weich-berater] Farbmarken nur aus vorhandenen Angaben: Alpha Check, Beta Pflege + Bescheid, Gamma keine (Gegenprobe)', marken(S, 'Frau Alpha') === 'check' && marken(S, 'Herr Beta') === 'pflege,bescheid' && marken(S, 'Gamma') === '', [marken(S, 'Frau Alpha'), marken(S, 'Herr Beta'), marken(S, 'Gamma')]);
    check('[design-weich-berater] Frist mit Datum in der Zeile (Alpha), keine erfundene Frist bei Beta/Gamma', /\d{2}\.\d{2}\.\d{4}/.test(zeile(S, 'Frau Alpha').querySelector('.bw-c3').textContent) && /keine/.test(zeile(S, 'Gamma').querySelector('.bw-c3').textContent) && /keine/.test(zeile(S, 'Herr Beta').querySelector('.bw-c3').textContent));
    check('[design-weich-berater] Statistik aus: kein Leistenpunkt „Statistik“ (html.bw-stat-an fehlt)', !h.classList.contains('bw-stat-an'));
    // Seitenleiste „Fristen“
    S.$('navFristen').click(); await K.warte(40);
    const namen = () => [...S.d.querySelectorAll('#bwTab tbody .bw-name')].map((e) => e.textContent);
    check('[design-weich-berater] „Fristen“: nur Fälle mit offener Frist, Hinweis mit „Alle Fälle zeigen“, Leistenpunkt aktiv', namen().join() === 'Frau Alpha' && !!S.$('bwFilter') && S.$('navFristen').getAttribute('aria-current') === 'page' && S.d.querySelector('#appnav [data-ansicht="start"]').getAttribute('aria-current') !== 'page' && h.classList.contains('bw-nur-fristen'), namen());
    S.$('bwAlle').click(); await K.warte(40);
    check('[design-weich-berater] „Alle Fälle zeigen“: wieder alle 3, Filter aus', namen().length === 3 && !S.$('bwFilter') && !h.classList.contains('bw-nur-fristen'));
    S.$('navFristen').click(); await K.warte(30); K.nav(S, 'start'); await K.warte(40);
    check('[design-weich-berater] „Fälle“ in der Leiste setzt den Filter zurück', namen().length === 3 && !S.$('bwFilter'));
    // Statistik einschalten: Karte und Leistenpunkt erscheinen
    K.nav(S, 'einst'); await K.warte(20); S.w.__solo.unterseite('einst', 'fach'); await K.warte(20); S.$('stAnBtn').click(); await K.warte(30); K.nav(S, 'start'); await K.warte(60);
    check('[design-weich-berater] Statistik an: Karte „Abgeschlossene Beratungen diesen Monat“ (Zahl aus der Statistik), Leistenpunkt „Statistik“', !!S.$('bwKpiBeratungen') && /^\d+\|Abgeschlossene Beratungen diesen Monat$/.test(kz('bwKpiBeratungen')) && h.classList.contains('bw-stat-an'), kz('bwKpiBeratungen'));
    S.$('navStat').click(); await K.bis(() => S.$('stBereich') && S.$('stBereich').open, 3000);
    check('[design-weich-berater] Leistenpunkt „Statistik“ öffnet die Statistik', S.$('app').getAttribute('data-ansicht') === 'einst' && S.$('stBereich').open);
    check('[design-weich-berater] keine Skriptfehler', !S.errors.length, S.errors);
    S.w.close();
    // nur Kürzel: Namen weg, Marken bleiben (enthalten keine Namen)
    const S2 = await berater(memVon(liste, { 'lotse.faelleKuerzel': '1' }));
    const t2 = S2.$('bwTab') ? S2.$('bwTab').textContent : '';
    check('[design-weich-berater] „nur Kürzel“: keine Namen in Tabelle, Kennzahlen und Gruß; Marken weiter da', !/Alpha|Beta|Gamma/.test(t2 + S2.$('bwKpi').textContent + S2.d.querySelector('.bw-top').textContent) && S2.d.querySelectorAll('#bwTab .bw-m').length === 3, t2.slice(0, 200));
    S2.w.close();
    // 0 Fälle: Kennzahlen 0 / 0, Hinweis „Noch keine Fälle“
    const S0 = await berater(memVon([]));
    check('[design-weich-berater] 0 Fälle: Kennzahlen 0 und 0, Hinweis „Noch keine Fälle“', kzVon(S0, 'bwKpiFaelle') === '0' && kzVon(S0, 'bwKpiFristen') === '0' && !!S0.$('bwLeer'));
    S0.w.close();
    // ohne Lizenz: nichts davon
    const R = K.seite(memVon(liste), { fassung: 'start', breite: 1280 }); await K.warte(120);
    check('[design-weich-berater] ohne Lizenz: keine Kennzahlen, kein Gruß, keine Marken, kein ber-an (Fristen/Statistik in der Leiste bleiben aus)', !R.$('bwKpi') && !R.d.querySelector('.bw-gruss, .bw-m') && !R.d.documentElement.classList.contains('ber-an') && !R.d.documentElement.classList.contains('bw-stat-an'));
    R.w.close();
  }
  console.log((fehler ? 'FEHLER ' : 'OK ') + (n - fehler) + '/' + n + ' Prüfungen (test-design-weich)');
  process.exit(fehler ? 1 : 0);
})().catch((e) => { console.log('FAIL Absturz', e && e.stack); process.exit(1); });
