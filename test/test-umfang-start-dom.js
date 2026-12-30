// Start-Version (UMFANG=start, Entscheidung David 02.12.2026): schlanke Store-Fassung mit „Welche Hilfen stehen mir zu?“, „Ich habe einen Brief
// bekommen“, „Pflege“ und „Mein Ordner“. „Geld und Schulden“ und „Ich ziehe aus“ sind ausgeblendet (scripts/build.js UMFAENGE, src/app.js BEREICHE_AUS).
// Baut beide Fassungen im Speicher (scripts/build.js render) und prüft in JSDOM:
//  - nur 3 Startkacheln + Leiste (Start, Mein Ordner, Einstellungen)
//  - Suche: keine Treffer in Schulden, Pfändung, Haushalt, Spartipps, Ausziehen
//  - keine sichtbaren Wege in die Bereiche auf Start, Ergebnis, Brief, Pflege, Ordner, Hilfe, Einstellungen
//  - Adressen (#sparen, #schulden …) und alte gespeicherte Ansichten fallen auf die Startseite zurück
//  - gespeicherte Daten der Bereiche bleiben erhalten (spätere Freischaltung); „Alle Angaben löschen“ nennt die Bereiche nicht
//  - alle 13 Sprachen ohne leere Texte; Somali, Paschtu, Dari komplett in der Start-Version (Entscheidung David 02.12.2026) mit Hinweis
//    „noch nicht von Muttersprachlern geprüft“; Mechanismus UMFAENGE.sprachenAus (ausblenden, gespeicherte Wahl → Deutsch mit Hinweis) bleibt geprüft
//  - „Formular erklären lassen“ ausgeblendet: Antragsformular → kurze Karte (Antrag vorbereiten, amtliches Formular finden), #scan → Brief-Startseite
//  - volle Fassung unverändert (Kacheln, Suche, Ordner-Zeilen)
//  - „Mein Ordner“ zeigt Fristen, „Meine Anträge“, „Mein letztes Ergebnis“ und „Pflege-Einschätzung“ (UMFAENGE.start.ordner, Ergebnis/Pflege seit
//    David 13.12.2026): Frist merken aus dem Brief landet in Fristen, „Antrag vorbereiten“ in „Meine Anträge“, Ergebnis-/Pflege-Zeile führen zur
//    richtigen Seite (0/1 Vorgang, Beratungsmodus); keine Zeilen/Suchziele zu Vorgängen; Vorgänge-Liste im Beratungsmodus und bei mehreren Vorgängen
//  - Kacheln Check, Pflege, Brief wie in der Vollversion (David 13.12.2026, [start-reihenfolge]); Module geld/schulden/haushalt/ausziehen nicht im
//    Paket, kein Hinweis „Behalten/Löschen“ (umf.daten; David 13.12.2026, „komplett raus“, Test test-ohne-geld.js)
// Aufruf: node test/test-umfang-start-dom.js
'use strict';
const { JSDOM } = require('jsdom');
const { testLizenzen, webcrypto } = require('./profi-testlizenz.js'); // Beratungsmodus nur mit gültiger Profi-Lizenz (13.12.2026)
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const { render, UMFAENGE, LANGS, ORDNER_TEILE_ALLE, NUR_DEUTSCH } = require(path.join(ROOT, 'scripts', 'build.js'));

let fails = 0, n = 0;
const check = (name, c, x) => { n++; if (!c) { fails++; console.log('FAIL [umfang-start] ' + name + (x === undefined ? '' : ' -> ' + JSON.stringify(x).slice(0, 400))); } };

const start = render({ umfang: 'start' });
const voll = render({ umfang: 'voll' });
const I18N = new Function(start.i18n.replace('if (typeof module !== "undefined") module.exports = I18N;', '') + '; return I18N;')();
const I18N_VOLL = new Function(voll.i18n.replace('if (typeof module !== "undefined") module.exports = I18N;', '') + '; return I18N;')();
const EINFACH_START = new Function(start.i18n.replace('if (typeof module !== "undefined") module.exports = I18N;', '') + '; return I18N_EINFACH;')();

// ---------- Bau ----------
check('Bau: Liste der ausgeblendeten Bereiche an einer Stelle (scripts/build.js)', JSON.stringify(UMFAENGE.start.aus) === '["geld","ausziehen"]' && UMFAENGE.voll.aus.length === 0);
check('Bau: Start-Datei mit UMFANG "start" und Bereichen', /var UMFANG = "start";/.test(start.html) && /var BEREICHE_AUS = \["geld","ausziehen"\];/.test(start.html) && start.variante.datei === 'solo-start.html');
check('Bau: volle Fassung mit UMFANG voll, Datei unverändert', /var UMFANG = +'voll';/.test(voll.html) && /var BEREICHE_AUS = +\[\];/.test(voll.html) && voll.variante.datei === 'sozialleistungslotse.html');
check('Bau: Ordner-Teile der Start-Version an einer Stelle (Fristen, Meine Anträge, Änderung, Ergebnis, Pflege)', JSON.stringify(UMFAENGE.start.ordner) === '["fristen","antraege","aenderung","ergebnis","pflege"]' && !UMFAENGE.voll.ordner && ORDNER_TEILE_ALLE.length > 2);
check('Bau: Start-Datei mit ORDNER_TEILE, volle Fassung ohne Auswahl', /var ORDNER_TEILE = \["fristen","antraege","aenderung","ergebnis","pflege"\];/.test(start.html) && /var ORDNER_TEILE = +null;/.test(voll.html));
{ let fehler = ''; try { require(path.join(ROOT, 'scripts', 'build.js')).umfang('start'); UMFAENGE.start.ordner.push('quatsch'); require(path.join(ROOT, 'scripts', 'build.js')).umfang('start'); } catch (e) { fehler = String(e.message); } UMFAENGE.start.ordner = UMFAENGE.start.ordner.filter((x) => x !== 'quatsch'); check('Bau: unbekannter Ordner-Teil bricht den Bau ab', /unbekannter Ordner-Teil quatsch/.test(fehler), fehler); }
check('Bau: Module Geld, Schulden, Haushalt, Ausziehen fehlen in der Start-Datei (David 13.12.2026), volle Fassung hat sie', ['Haushalt', 'Ausziehen', 'Schulden', 'Geld'].every((m) => !new RegExp('var ' + m + ' = ').test(start.html) && new RegExp('var ' + m + ' = ').test(voll.html)));
check('Bau: Texte der Schulden-Liste, des Haushaltsplans und von „Ich ziehe aus“ fehlen in der Start-Fassung', !('sl.h' in I18N.de) && !('hb.h' in I18N.de) && !('az.h' in I18N.de) && 'sl.h' in I18N_VOLL.de && 'hb.h' in I18N_VOLL.de && 'az.h' in I18N_VOLL.de);
check('Bau: kein Hinweis „Behalten/Löschen“ mehr (umf.daten)', !/umf\.daten|umfangDatenHinweis/.test(start.html) && !Object.keys(I18N.de).some((k) => /^umf\.daten/.test(k)));
check('Bau: Pflege-App unverändert (UMFANG gilt dort nicht)', render({ variante: 'pflege', umfang: 'start' }).variante.umfang.id === 'voll');
// Sprachen (Entscheidung David 02.12.2026, Ausnahme): Somali, Paschtu, Dari komplett in der Start-Version, obwohl noch nicht muttersprachlich geprüft
// (hebt die Ausblendung aus PR #225 auf). Der Mechanismus sprachenAus bleibt für später und wird mit einer vorübergehend ausgeblendeten Sprache geprüft.
const SPR_NEU = ['so', 'ps', 'fa-AF'];
check('Bau: keine Sprache ausgeblendet (Start und voll)', Array.isArray(UMFAENGE.start.sprachenAus) && UMFAENGE.start.sprachenAus.length === 0 && !UMFAENGE.voll.sprachenAus);
check('Bau: Start-Datei und volle Fassung mit leerem SPRACHEN_AUS', /var SPRACHEN_AUS = \[\];/.test(start.html) && /var SPRACHEN_AUS = +\[\];/.test(voll.html));
// SoLo Pflege & Rente bietet Paschtu und Somali seit 05.12.2026 nicht an (VARIANTEN.pflege.sprachenAus, test/test-variante-gruen.js): dort 10 Sprachdaten
check('Bau: Start-Datei und volle Fassung mit allen 12 Sprachdaten, SoLo Pflege & Rente mit 10 (ohne Paschtu und Somali)', LANGS.filter((l) => l !== 'de').every((l) => start.html.includes('id="solo-sprache-' + l + '"') && voll.html.includes('id="solo-sprache-' + l + '"')) && (() => { const p = render({ variante: 'pflege', umfang: 'start' }); return LANGS.filter((l) => l !== 'de').every((l) => p.html.includes('id="solo-sprache-' + l + '"') === !['ps', 'so'].includes(l)) && /var SPRACHEN_AUS = \["ps","so"\];/.test(p.html); })());
for (const l of SPR_NEU) { const fehlt = Object.keys(I18N.de).filter((k) => !NUR_DEUTSCH.includes(k)).filter((k) => typeof I18N[l][k] !== 'string' || (!I18N[l][k].trim() && I18N.de[k].trim())); check('Texte ' + l + ' (Start): kein Schlüssel fehlt oder ist leer, auch Pflege (pfl.*)', fehlt.length === 0 && Object.keys(I18N.de).filter((k) => k.startsWith('pfl.')).length > 400, fehlt.slice(0, 8)); }
{ // Dari: ein Wort für „Bescheid“ (Amt): تصمیم رسمی; kein فیصله/حکم für Bescheide des Amts, kein Iran-Persisch دادگاه/فیش حقوقی (Entwurf 02.12.2026)
  const amt = Object.keys(I18N.de).filter((k) => /[Bb]escheid/.test(I18N.de[k]) && !/Mahnbescheid|Vollstreckungsbescheid|Mahn- und/.test(I18N.de[k]));
  const fs1 = amt.filter((k) => /فیصله(?! محکمه)/.test(I18N['fa-AF'][k])) // „فیصله محکمه“ = Beschluss des Gerichts, erlaubt;
  const iran = Object.keys(I18N['fa-AF']).filter((k) => /دادگاه|فیش حقوق/.test(I18N['fa-AF'][k]));
  check('[dari-begriffe] fa-AF: Bescheid des Amts nicht als فیصله, kein دادگاه/فیش حقوقی', fs1.length === 0 && iran.length === 0 && amt.filter((k) => /تصمیم رسمی/.test(I18N['fa-AF'][k])).length > 30, fs1.concat(iran).slice(0, 8));
}
{ const nat = render({ umfang: 'start', native: true }); const f = Object.keys(nat.sprachDateien); check('Bau App (Start): alle 12 Sprachdateien, auch so/ps/fa-AF', f.length === 12 && SPR_NEU.every((l) => f.includes(l + '.js')), f); }
{ let fehler = ''; UMFAENGE.start.sprachenAus.push('xx'); try { require(path.join(ROOT, 'scripts', 'build.js')).umfang('start'); } catch (e) { fehler = String(e.message); } UMFAENGE.start.sprachenAus = UMFAENGE.start.sprachenAus.filter((x) => x !== 'xx'); check('Bau: unbekannte Sprache in sprachenAus bricht den Bau ab', /unbekannte oder unzulässige Sprache xx/.test(fehler), fehler); }
// Mechanismus (für später): Somali vorübergehend ausgeblendet → keine Sprachdaten, Sprachwahl ohne Somali; danach wieder leer
UMFAENGE.start.sprachenAus.push('so');
const startOhneSo = render({ umfang: 'start' });
UMFAENGE.start.sprachenAus = [];
check('Mechanismus sprachenAus: Start-Datei mit SPRACHEN_AUS ["so"], ohne Somali-Daten, mit den übrigen 11', /var SPRACHEN_AUS = \["so"\];/.test(startOhneSo.html) && !startOhneSo.html.includes('id="solo-sprache-so"') && LANGS.filter((l) => l !== 'de' && l !== 'so').every((l) => startOhneSo.html.includes('id="solo-sprache-' + l + '"')));
check('Mechanismus sprachenAus: Liste danach wieder leer', UMFAENGE.start.sprachenAus.length === 0);
const distStart = path.join(ROOT, 'dist', 'solo-start.html');
if (fs.existsSync(distStart)) check('dist/solo-start.html ist die Start-Fassung', /var UMFANG = "start";/.test(fs.readFileSync(distStart, 'utf8')));
// Texte der Start-Fassung: alle 13 Sprachen gefüllt, ohne Schulden/Pfändung
const startTexte = ['l.einsKurz', 'clear.teil.mehr'];
LANGS.forEach((l) => startTexte.forEach((k) => check('Texte ' + l + ': ' + k + ' gefüllt', typeof I18N[l][k] === 'string' && I18N[l][k].trim().length > 3)));
check('Einfache Sprache: kein eigener Name mehr (seit 13.12.2026 überall „Mein Ordner“)', !Object.values(EINFACH_START).some((v) => /Fristen und Anträge/.test(v)), Object.keys(EINFACH_START).filter((k) => /Fristen und Anträge/.test(EINFACH_START[k])));
check('Volle Fassung: Texte unverändert „Mein Ordner“', I18N_VOLL.de['nav.ordner'] === 'Mein Ordner' && /Mein Ordner/.test(I18N_VOLL.de['fri.gemerkt']));
check('Texte: Löschen nennt keine Schulden-Liste und keinen Pfändungsrechner', !/Schulden|Pfändung/.test(I18N.de['l.einsKurz'] + I18N.de['clear.teil.mehr']));

// ---------- Oberfläche ----------
function app(html, store, hash) {
  const errors = [];
  const dom = new JSDOM('<!doctype html><html><head><meta charset="utf-8"></head><body>' + html + '</body></html>', {
    runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://solo.test/' + (hash || '#start'),
    beforeParse(w) {
      w.__SOLO_TEST__ = true;
      w.addEventListener('error', (e) => errors.push(String(e.error || e.message)));
      w.HTMLElement.prototype.scrollIntoView = function () {}; w.scrollTo = function () {}; w.print = function () {};
      w.confirm = () => true;
      Object.defineProperty(w, 'crypto', { value: webcrypto, configurable: true });
      Object.defineProperty(w.navigator, 'languages', { value: ['de-DE', 'de'], configurable: true });
      Object.defineProperty(w, 'localStorage', { value: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } }, configurable: true });
    }
  });
  const w = dom.window, d = w.document;
  return { w, d, $: (id) => d.getElementById(id), errors, ansicht: () => d.getElementById('app').getAttribute('data-ansicht'), zu: () => w.close() };
}
// Feste Pausen x6: unter Last (Mutationstest, parallele Teile) reichten 3–10 ms nicht (rot am 6.12.2026). Kostet insgesamt nur wenige Sekunden.
const warte = (ms) => new Promise((r) => setTimeout(r, (ms || 5) * 6));
// Wartet, bis die Bedingung erfüllt ist (höchstens ms). Feste Pausen von 5–10 ms reichen unter Last nicht (Mutationstest 6.12.2026).
const warteBis = async (fn, ms = 3000) => { const ende = Date.now() + ms; while (Date.now() < ende) { try { if (fn()) return true; } catch (e) { /* noch nicht da */ } await new Promise((r) => setTimeout(r, 20)); } return false; };
// .or-klient: ohne Beratungsmodus per CSS weg (src/template.html, html:not(.ber-an)); jsdom rechnet das nicht, die Regel selbst wird unten geprüft
const sichtbar = (el) => !!el && !el.hidden && !el.closest('[hidden], .umfang-aus, .var-aus') && !(el.closest('.or-klient') && !el.ownerDocument.documentElement.classList.contains('ber-an'));
// Wege in die ausgeblendeten Bereiche: Knöpfe/Links mit diesen Namen oder Kennungen
const WEG_TEXT = /Geld und Schulden|Schulden-Liste|Haushaltsplan|Haushaltsbuch|Pfändung|P-Konto|ziehe aus|Spartipp|Sparen im Alltag|Geld sparen|Krisen-Check/i;
const WEG_ID = /^(goGeld|goAusziehen|an-pfaendung|or-haushalt|or-schulden|or-pfaendung|or-ausziehen|sl-|hb-|gs-|az-)/;
function wege(d, wurzel) {
  const r = [];
  (wurzel || d).querySelectorAll('button, a, summary, [role="button"]').forEach((b) => {
    if (!sichtbar(b)) return;
    const txt = b.textContent.replace(/\s+/g, ' ').trim();
    if (WEG_TEXT.test(txt) || WEG_ID.test(b.id || '')) r.push((b.id || b.className) + ': ' + txt.slice(0, 60));
  });
  return r;
}
const ZIEL_AUS = /^(geld|g-.+|ausziehen|a-.+)$/;
// Sichtbarer Text und Beschriftungen (aria-label, title) mit dem alten Startnamen „Fristen & Anträge“ (seit 13.12.2026 heißt es in allen
// Fassungen „Mein Ordner“, Entscheidung David)
function ordnerReste(d, wurzel, wort) {
  const r = [], re = wort || /Fristen (&|und) Anträge/;
  const w = d.createTreeWalker(wurzel, 4);
  for (let n = w.nextNode(); n; n = w.nextNode()) { const el = n.parentElement; if (el && sichtbar(el) && !el.closest('script, style, template') && re.test(n.nodeValue)) r.push(n.nodeValue.trim().slice(0, 80)); }
  wurzel.querySelectorAll('[aria-label], [title]').forEach((el) => { if (sichtbar(el) && re.test((el.getAttribute('aria-label') || '') + (el.getAttribute('title') || ''))) r.push('@' + (el.id || el.tagName) + ': ' + (el.getAttribute('aria-label') || el.getAttribute('title'))); });
  return r;
}
const SUCHWOERTER = ['Schulden', 'Schuldenliste', 'Pfändung', 'P-Konto', 'Konto gepfändet', 'Haushaltsplan', 'Haushaltsbuch', 'Spartipps', 'Strom sparen', 'Inkasso',
  'Mahnbescheid', 'Schuldnerberatung', 'ausziehen', 'erste Wohnung', 'Kaution', 'Tarife vergleichen', 'Privatinsolvenz', 'Mahnung', 'Geld', 'Abschlag'];

// gespeicherte Daten der Bereiche (wie aus einer vollen Fassung): bleiben in der Start-Version erhalten, werden nur nicht gezeigt
const DATEN = {
  'lotse.schulden': JSON.stringify({ v: 1, liste: [{ id: 'aaaa01', g: 'Stadtwerke', art: 'energie', stand: 5000, st: 'mahnung' }] }),
  'lotse.pfaendung': JSON.stringify({ art: 'konto', schritt: 2, netto: 1200, pers: 0, kg: 0, kiz: 0 }),
  'lotse.haushalt': JSON.stringify({ v: 1, plan: { kg: 25000, leist: 100000, sonst: 0, aus: { essen: 30000 } }, buch: [] })
};
// Pflege-Einschätzung (für die Ordner-Zeile „Pflege-Einschätzung“, Start seit 13.12.2026)
const PFLEGE = { 'lotse.pflegecheck': JSON.stringify({ antworten: {}, schaetzung: { pg: 2, punkte: 32.5, datum: '2026-12-01' } }) };

(async () => {
  // ===== Volle Fassung: unverändert =====
  {
    const store = Object.assign({}, DATEN);
    const a = app(voll.html, store);
    await warte(30);
    check('Voll: keine Skriptfehler', a.errors.length === 0, a.errors);
    const kacheln = [...a.d.querySelectorAll('#v-start .start-raster > .sk')].filter(sichtbar).map((b) => b.id);
    check('Voll: Name „Mein Ordner“ unverändert', a.d.querySelector('#appnav button[data-ansicht="ordner"]').textContent.trim() === 'Mein Ordner');
    // Stil 4 (Standard seit 14.12.2026): Check, (Frist nur mit Frist), Pflege, Brief, Antrag ausfüllen, dann Geld und Ausziehen
    check('Voll: Startkacheln Stil 4', JSON.stringify(kacheln) === JSON.stringify(['goLeistungen', 'goPflege', 'goBriefe', 'dwAntrag', 'goGeld', 'goAusziehen']), kacheln);
    a.$('goGeld').click(); await warte(5);
    check('Voll: Geld und Schulden öffnet', a.ansicht() === 'sparen');
    a.w.location.hash = '#schulden'; a.w.dispatchEvent(new a.w.HashChangeEvent('hashchange')); await warte(5);
    check('Voll: Adresse #schulden öffnet die Schulden-Liste', a.ansicht() === 'schulden', a.ansicht());
    a.d.querySelector('#appnav button[data-ansicht="ordner"]').click(); await warte(10);
    const zeilen = [...a.d.querySelectorAll('#ordnerKarten .zeile, #ordnerKarten button')].map((b) => b.closest('li') && b.closest('li').id || b.id).join(' ');
    check('Voll: Ordner zeigt Haushaltsplan, Schulden-Liste, Pfändung', /haushalt/.test(zeilen) && /schulden/.test(zeilen) && /pfaendung/.test(zeilen), zeilen);
    check('Voll: keine feste Zeile „Fristen“ (Ordner wie bisher)', !a.$('or-fristliste') && !a.$('or-antraege'));
    a.w.__solo.set({ adults: 1, kids: 1, ek1Art: 'lohn', ek1Brutto: 1600, ek1Netto: 1250, brutto: 1600, netto: 1250, miete: 700, mietstufe: '3', plz: '91054', bundesland: 'BY' });
    a.$('goLeistungen').click(); await warte(10);
    a.d.querySelector('#appnav button[data-ansicht="ordner"]').click(); await warte(10);
    check('Voll: Ordner zeigt „Mein letztes Ergebnis“ wie bisher', !!a.$('or-ergebnis'));
    check('Voll: Vorgänge-Bereich sichtbar (ein Vorgang)', sichtbar(a.$('setHaushalte')));
    a.$('suLupeStart') && a.$('suLupeStart').click(); await warte(5);
    a.$('suFeld').value = 'Schulden'; a.w.Suche.zeigen();
    check('Voll: Suche findet Geld und Schulden', [...a.d.querySelectorAll('#suTreffer [data-ziel]')].some((b) => ZIEL_AUS.test(b.getAttribute('data-ziel'))));
    a.zu();
  }

  // ===== Start-Version =====
  const store = Object.assign({}, DATEN);
  const a = app(start.html, store);
  const { d, $, w } = a;
  await warte(30);
  w.__solo.lang('de'); await warte(5);
  check('Start: keine Skriptfehler beim Laden', a.errors.length === 0, a.errors);
  check('Start: Klasse umfang-start am Dokument', d.documentElement.classList.contains('umfang-start'));
  const kacheln = [...d.querySelectorAll('#v-start .start-raster > .sk')].filter(sichtbar).map((b) => b.id);
  // Stil 4 (14.12.2026) mit Davids Vorgabe vom 13.12.2026 „Pflege vor Brief“: Check, Pflege einschätzen, Brief verstehen, Antrag ausfüllen (Frist nur mit Frist)
  check('[start-reihenfolge] Start: Startkacheln Check, Pflege, Brief, Antrag (Stil 4)', JSON.stringify(kacheln) === JSON.stringify(['goLeistungen', 'goPflege', 'goBriefe', 'dwAntrag']), kacheln);
  check('[start-reihenfolge] Start: Raster wie Vollversion (keine eigenen Regeln .umfang-start im Startraster; Stil 4: Check volle Breite, Antrag am Handy volle Breite, ohne Bescheid-Prüfung steht dort „Bescheid bekommen?“)', !/\.umfang-start[^{]*\.start-raster/.test(start.html) && /html\.design-weich \.start-raster \.sk-haupt \{ grid-column: 1 \/ -1;/.test(start.html) && /html\.design-weich:not\(\.ohne-bescheid\) \.start-raster > \.sk-antrag, html\.design-weich \.start-raster > \.sk-stelle \{ grid-column: 1 \/ -1;/.test(start.html) && $('goBriefe') === $('goPflege').nextElementSibling);
  check('Start: kein Hinweis „Behalten/Löschen“ trotz alter Daten', !$('umfDaten'));
  check('Start: Name „Mein Ordner“ im Reiter und in der Überschrift, mit Untertitel', d.querySelector('#appnav button[data-ansicht="ordner"]').textContent.trim() === 'Mein Ordner' && $('h-ordner').textContent.trim() === 'Mein Ordner' && $('ordnerUnter').textContent.trim().length > 5, d.querySelector('#appnav button[data-ansicht="ordner"]').textContent);
  check('Start: Kacheln Geld und Ausziehen nicht im Raster (versteckt im Dokument)', !!$('goGeld') && !!$('goAusziehen') && !sichtbar($('goGeld')) && !sichtbar($('goAusziehen')) && !$('goGeld').closest('.start-raster'));
  // Leiste: drei Bereiche; dazu nur der Eintrag „Hilfe“ (#navHilfe), den das CSS allein im Menü links (PC, Beratungsmodus) zeigt
  const nav = [...d.querySelectorAll('#appnav button')].filter(sichtbar).map((b) => b.getAttribute('data-ansicht') || b.id);
  // Stil 4: dazu „Fristen“, „Suchen“, „Statistik“ (CSS: Suchen in der Leiste, Fristen/Statistik nur Beratungsmodus am PC; Einstellungen über das Zahnrad)
  check('Start: Menü mit Start, Mein Ordner, Fristen/Statistik (nur Berater), Suchen, Sprache, Hilfe, Einstellungen', JSON.stringify(nav) === '["start","ordner","navFristen","navSuche","navStat","navSprache","navHilfe","einst"]' && d.querySelectorAll('#appnav button[data-ansicht]').length === 3 && /\.appnav \.nav-hilfe \{ display: none; \}/.test(start.html) && /\.appnav \.nav-fristen, \.appnav \.nav-stat/.test(start.html), nav);
  check('Start: keine Wege auf der Startseite', wege(d, $('v-start')).length === 0, wege(d, $('v-start')));
  check('Start: kein alter Name „Fristen & Anträge“ auf Startseite und Leiste', ordnerReste(d, d.getElementById('app')).length === 0 && ordnerReste(d, d.getElementById('appnav')).length === 0, ordnerReste(d, d.body));
  const startKnoepfe = [...$('v-start').querySelectorAll('button, a')].filter((b) => sichtbar(b) && !b.closest('#firstNotice')).map((b) => b.id);
  check('Start: Startseite nur mit den Kacheln und der Datenschutz-Zeile (Stil 4)', startKnoepfe.every((id) => ['goLeistungen', 'goBriefe', 'goPflege', 'dwAntrag', 'dwFrist', 'startSicher'].includes(id)), startKnoepfe);

  // Suche
  $('suLupeStart').click(); await warte(5);
  const suTreffer = {};
  SUCHWOERTER.forEach((q) => {
    $('suFeld').value = q; w.Suche.zeigen();
    const z = [...d.querySelectorAll('#suTreffer [data-ziel]')].map((b) => b.getAttribute('data-ziel'));
    suTreffer[q] = z;
    check('Suche „' + q + '“: kein Treffer in weggelassenen Bereichen', !z.some((id) => ZIEL_AUS.test(id)), z);
  });
  $('suFeld').value = 'Wohngeld'; w.Suche.zeigen();
  check('Suche: Wohngeld wird weiter gefunden', [...d.querySelectorAll('#suTreffer [data-ziel]')].some((b) => b.getAttribute('data-ziel') === 'l-wohngeld'));
  ['Inkasso', 'Mahnbescheid'].forEach((q) => { $('suFeld').value = q; w.Suche.zeigen(); check('Suche „' + q + '“ führt zu „Anderer Brief“', [...d.querySelectorAll('#suTreffer [data-ziel]')].some((b) => b.getAttribute('data-ziel') === 'b-an')); });
  $('suFeld').value = 'Pflegegrad'; w.Suche.zeigen();
  check('Suche: Pflegegrad wird weiter gefunden', [...d.querySelectorAll('#suTreffer [data-ziel]')].some((b) => /^p-|^pflege$/.test(b.getAttribute('data-ziel'))));
  $('suFeld').value = ''; w.Suche.zeigen();
  w.Suche.schliessen(false); await warte(5);

  // Adressen und alte gespeicherte Ansichten
  for (const h of ['sparen', 'schulden', 'haushalt', 'pfaendung', 'ausziehen']) {
    w.location.hash = '#leistungen'; w.dispatchEvent(new w.HashChangeEvent('hashchange')); await warte(3);
    w.location.hash = '#' + h; w.dispatchEvent(new w.HashChangeEvent('hashchange')); await warte(3);
    check('Adresse #' + h + ' öffnet den Bereich nicht', a.ansicht() !== h && $('v-' + h).hidden, a.ansicht());
  }
  a.zu();
  for (const h of ['sparen', 'schulden', 'haushalt', 'pfaendung', 'ausziehen']) {
    const b = app(start.html, Object.assign({}, DATEN), '#' + h);
    await warte(25);
    check('Beim Öffnen mit #' + h + ': Startseite', b.ansicht() === 'start' && b.$('v-' + h).hidden && b.errors.length === 0, [b.ansicht(), b.errors]);
    b.zu();
  }

  // Formular-Hilfe (Entscheidung David 02.12.2026): „Formular erklären lassen“ ist in der Start-Version ausgeblendet. Ein Antragsformular
  // (erkannt oder gewählt) führt zu einer kurzen Karte „Antrag ausfüllen lassen“ / „Formular und Amt finden“; #scan → Brief-Startseite.
  {
    const f = app(start.html, {});
    await warte(30); f.w.__solo.lang('de'); await warte(5);
    check('Formular aus: Abschnitt „Formular erklären“ versteckt', !!f.$('scan') && !sichtbar(f.$('scan')) && f.$('scan').classList.contains('umfang-aus'));
    f.$('goBriefe').click(); await warte(5); f.$('brief-ab').click(); await warte(3); f.$('brief-af').click(); await warte(5);
    check('Formular aus: „Antragsformular“ führt zur kurzen Karte', sichtbar(f.$('afStart')) && !sichtbar(f.$('scan')) && f.$('afStart').textContent.includes(I18N.de['af.start.h']) && sichtbar(f.$('afAntrag')) && sichtbar(f.$('afFinden')));
    check('Formular aus: keine Feld-Erklärungen, kein „Formular scannen“', !f.d.querySelector('#sc-out .sc-row') && !sichtbar(f.$('sc-take')) && !sichtbar(f.$('sc-file')));
    check('Formular aus: Unterkarte heißt „Antragsformular“', f.$('brief-af').textContent.includes(I18N.de['briefe.formular']) && I18N.de['briefe.formular'] === 'Antragsformular');
    f.$('afFinden').click(); await warte(10);
    check('Formular aus: „Formular und Amt finden“ öffnet den Check', f.ansicht() === 'leistungen', f.ansicht());
    f.d.querySelector('#appnav button[data-ansicht="start"]').click(); await warte(5); f.$('goBriefe').click(); await warte(5);
    if (sichtbar(f.$('briefZurueck'))) { f.$('briefZurueck').click(); await warte(3); }
    if (sichtbar(f.$('briefZurueck'))) { f.$('briefZurueck').click(); await warte(3); }
    f.$('elPaste').click(); f.$('elText').value = 'Antrag auf Wohngeld\nBitte ankreuzen\nFamilienname, Vorname\nGeburtsdatum\nIBAN\nOrt, Datum\nUnterschrift des Antragstellers'; f.$('elLesen').click(); await warte(5);
    check('Formular aus: erkanntes Formular erst im Bestätigungsschritt', !!f.$('elVsWas') && f.$('elVsWas').textContent === I18N.de['el.art.af'], f.$('elErg').textContent.slice(0, 200));
    f.$('elJa').click(); await warte(5);
    check('Formular aus: nach „Ja“ die kurze Karte statt Formular-Erklärung', sichtbar(f.$('afStart')) && !sichtbar(f.$('scan')));
    check('Formular aus: keine Skriptfehler', f.errors.length === 0, f.errors);
    f.zu();
    const g2 = app(start.html, {}, '#scan'); await warte(25);
    check('Beim Öffnen mit #scan: Brief-Startseite', g2.ansicht() === 'briefe' && sichtbar(g2.$('elScan')) && g2.errors.length === 0, [g2.ansicht(), g2.errors]);
    g2.zu();
    const v2 = app(voll.html, {}); await warte(25);
    check('Voll: „Formular erklären lassen“ unverändert (Abschnitt da, keine Karte afStart)', !!v2.$('scan') && !v2.$('afStart') && !v2.$('scan').classList.contains('umfang-aus'));
    v2.zu();
    LANGS.forEach((l) => ['af.start.h', 'af.start.t', 'af.start.antrag', 'af.start.finden', 'af.start.selbst', 'briefe.formular.t'].forEach((k) => check('Texte ' + l + ': ' + k + ' gefüllt', typeof I18N[l][k] === 'string' && I18N[l][k].trim().length > 3)));
  }

  // Neue Instanz für die Seiten
  const s2 = Object.assign({}, DATEN);
  const c = app(start.html, s2);
  await warte(30);
  c.w.__solo.lang('de'); await warte(5);
  const C = c.$, D = c.d;
  // Ergebnis (ausführliche Fassung mit Karten; alle Karten und Tipps aufgeklappt)
  c.w.__solo.set({ adults: 1, kids: 2, kidsU6: 1, ek1Art: 'lohn', ek1Brutto: 1600, ek1Netto: 1250, brutto: 1600, netto: 1250, miete: 800, mietstufe: '3', vermoegen: 500, plz: '91054', bundesland: 'BY', schulden: 'ja' });
  C('goLeistungen').click(); await warte(10);
  if (C('sfAllesBtn') && sichtbar(C('sfAllesBtn'))) { C('sfAllesBtn').click(); await warte(10); }
  D.querySelectorAll('#v-leistungen details').forEach((x) => { x.open = true; });
  check('Ergebnis: Karten vorhanden', D.querySelectorAll('#cards article').length > 3, D.querySelectorAll('#cards article').length);
  check('Ergebnis: keine Wege in weggelassene Bereiche', wege(D, C('v-leistungen')).length === 0, wege(D, C('v-leistungen')));
  check('Ergebnis: kein alter Name „Fristen & Anträge“ (Name „Fristen & Anträge“)', ordnerReste(D, C('v-leistungen')).length === 0, ordnerReste(D, C('v-leistungen')));
  check('Ergebnis: „Lohnt sich mehr Arbeit?“ und Beratungsstellen bleiben', !!D.querySelector('#v-leistungen [id="mehrarbeit"], #mehrarbeit') && !!D.querySelector('#beratung'));
  // Briefe: Übersicht und jede Kachel
  D.querySelector('#appnav button[data-ansicht="start"]').click(); await warte(5);
  C('goBriefe').click(); await warte(5);
  check('Briefe: keine Wege in der Übersicht', wege(D, C('v-briefe')).length === 0, wege(D, C('v-briefe')));
  const briefe = [...D.querySelectorAll('#briefKacheln button[id^="brief-"]')].map((k) => k.id); // Kacheln sind button.brief-zeile (früher .kachel: prüfte nur die Unterkarten)
  check('Briefe: mindestens 4 Absender-Kacheln', briefe.length >= 4, briefe);
  for (const id of briefe.concat(['brief-an', 'brief-af'])) {
    C('goBriefe').click(); await warte(3);
    if (id === 'brief-an' || id === 'brief-af') { C('brief-ab').click(); await warte(3); }
    const k = C(id); if (!k) { check('Brief-Kachel ' + id + ' vorhanden', false); continue; }
    k.click(); await warte(5);
    D.querySelectorAll('#v-briefe details').forEach((x) => { x.open = true; });
    check('Brief ' + id + ': keine Wege in weggelassene Bereiche', wege(D, C('v-briefe')).length === 0, wege(D, C('v-briefe')));
  }
  check('Brief „Anderer Brief“: Knopf zum Pfändungsrechner versteckt', !!C('an-pfaendung') && !sichtbar(C('an-pfaendung')));
  // Pflege
  D.querySelector('#appnav button[data-ansicht="start"]').click(); await warte(5);
  C('goPflege').click(); await warte(5);
  D.querySelectorAll('#v-pflegestart details').forEach((x) => { x.open = true; });
  check('Pflege: keine Wege', wege(D, C('v-pflegestart')).length === 0, wege(D, C('v-pflegestart')));
  const pflegeWeiter = [...D.querySelectorAll('#v-pflegestart button')].filter(sichtbar)[1];
  if (pflegeWeiter) { pflegeWeiter.click(); await warte(5); D.querySelectorAll('#v-pflegestart details').forEach((x) => { x.open = true; }); check('Pflege (Unterseite): keine Wege', wege(D, C('v-pflegestart')).length === 0, wege(D, C('v-pflegestart'))); }
  // Mein Ordner: gespeicherte Daten der Bereiche nicht als Zeilen
  D.querySelector('#appnav button[data-ansicht="ordner"]').click(); await warte(10);
  D.querySelectorAll('#v-ordner details').forEach((x) => { x.open = true; });
  check('Ordner: keine Zeilen Haushaltsplan, Schulden-Liste, Pfändung, Ausziehen', !D.querySelector('#or-haushalt, #or-schulden, #or-pfaendung, #or-ausziehen'), [...D.querySelectorAll('#ordnerKarten li')].map((x) => x.id));
  check('Ordner: keine Wege', wege(D, C('v-ordner')).length === 0, wege(D, C('v-ordner')));
  check('Fristen & Anträge: kein alter Name „Fristen & Anträge“ sichtbar (Übersicht, Weitergabe aufgeklappt)', ordnerReste(D, C('v-ordner')).length === 0, ordnerReste(D, C('v-ordner')));
  for (const sub of ['fristen', 'antraege']) { c.w.__solo.unterseite('ordner', sub); await warte(5); D.querySelectorAll('#v-ordner details').forEach((x) => { x.open = true; }); check('Fristen & Anträge „' + sub + '“: kein alter Name „Fristen & Anträge“ sichtbar', ordnerReste(D, C('v-ordner')).length === 0, ordnerReste(D, C('v-ordner'))); }
  c.w.__solo.unterseite('ordner', ''); await warte(5);
  // Einstellungen und alle Unterseiten
  D.querySelector('#appnav button[data-ansicht="einst"]').click(); await warte(5);
  check('Einstellungen: keine Wege', wege(D, C('v-einst')).length === 0, wege(D, C('v-einst')));
  for (const z of [...D.querySelectorAll('#einstListe .zeile')].map((b) => b.getAttribute('data-seite'))) {
    c.w.__solo.unterseite('einst', z); await warte(5);
    D.querySelectorAll('#v-einst details').forEach((x) => { x.open = true; });
    check('Einstellungen „' + z + '“: keine Wege', wege(D, C('v-einst')).length === 0, wege(D, C('v-einst')));
    check('Einstellungen „' + z + '“: kein alter Name „Fristen & Anträge“', ordnerReste(D, C('v-einst')).length === 0, ordnerReste(D, C('v-einst')));
  }
  // Löschen: Text nennt die ausgeblendeten Bereiche nicht
  const sicherText = C('v-einst').textContent;
  check('Einstellungen: Löschen nennt Haushaltsplan, Schulden-Liste, Ich ziehe aus nicht', !/Haushaltsplan und Haushaltsbuch|„Meine Schulden-Liste“|„Ich ziehe aus“|Pfändungsrechner/.test(sicherText));
  // Hilfe-Fenster
  c.w.Bausteine.hilfeOeffnen(); await warte(5);
  check('Hilfe: geöffnet, keine Wege', sichtbar(C('hilfeFenster')) && wege(D, C('hilfeFenster')).length === 0, wege(D, C('hilfeFenster')));
  check('Hilfe: kein alter Name „Fristen & Anträge“', ordnerReste(D, C('hilfeFenster')).length === 0, ordnerReste(D, C('hilfeFenster')));
  check('Hilfe: „Was die App kann“ verspricht keine Schulden-/Haushaltsfunktion', !/Haushaltsplan|Schulden-Liste|Spartipp|ziehe aus/.test(C('hilfeFenster').textContent));
  c.w.Bausteine.hilfeSchliessen(false);
  check('Keine Skriptfehler beim Durchgehen der Seiten', c.errors.length === 0, c.errors);
  // fremde gespeicherte Daten bleiben unangetastet (David 13.12.2026: in Start nie gespeichert; Module nicht im Paket)
  c.w.__solo.speichern(); await warte(10);
  check('Daten der Bereiche bleiben gespeichert (Schulden, Pfändung, Haushalt)', /Stadtwerke/.test(s2['lotse.schulden'] || '') && /konto/.test(s2['lotse.pfaendung'] || '') && /essen/.test(s2['lotse.haushalt'] || ''), Object.keys(s2));
  c.zu();
  // Freischaltung simuliert: dieselben Daten in der vollen Fassung sind da
  {
    const v = app(voll.html, s2);
    await warte(30);
    v.d.querySelector('#appnav button[data-ansicht="ordner"]').click(); await warte(10);
    check('Nach Freischaltung (volle Fassung): Schulden-Liste wieder im Ordner', !!v.d.querySelector('#or-schulden'));
    v.zu();
  }

  // ===== Mein Ordner in der Start-Version: Fristen, „Meine Anträge“, Ergebnis, Pflege-Einschätzung =====
  {
    const so = {};
    const o = app(start.html, so);
    const O = o.$, OD = o.d;
    await warte(30);
    o.w.__solo.lang('de'); await warte(5);
    const zum = async () => { OD.querySelector('#appnav button[data-ansicht="ordner"]').click(); await warte(10); };
    const zeilenIds = () => [...OD.querySelectorAll('#ordnerKarten .zeile')].filter(sichtbar).map((b) => b.id);
    await zum();
    check('Ordner (leer): genau die Zeilen Fristen und Meine Anträge', JSON.stringify(zeilenIds()) === '["or-fristliste","or-antraege"]', zeilenIds());
    check('Ordner (leer): Zeilen beschriftet', /Fristen/.test(O('or-fristliste').textContent) && /Keine offene Frist/.test(O('or-fristliste').textContent) && /Meine Anträge/.test(O('or-antraege').textContent) && /Noch keine Anträge/.test(O('or-antraege').textContent), [O('or-fristliste').textContent, O('or-antraege').textContent]);
    check('Ordner (leer): Vorgänge-Liste ausgeblendet (ein Vorgang)', !sichtbar(O('setHaushalte')) && !sichtbar(O('vgPlus')));
    check('Ordner (leer): Überschrift „Gespeichert“ ausgeblendet', !sichtbar(O('orInhaltH')));
    check('Ordner: „Frist eintragen“ bleibt', sichtbar(O('orFristNeu')));
    check('Ordner: „Von der Beratung bekommen“ bleibt (Weitergabe)', sichtbar(O('kwImport')));
    // Erlaubte Bedienelemente in der Übersicht: nur Fristen, Anträge, „Als Nächstes“, Frist eintragen, Weitergabe-Empfang
    const ERLAUBT = /^(or-fristliste|or-antraege|or-fristen|or-ant-naechst|or-ergebnis|or-pflege|orFristNeu|kwDatei|kwScan)$/;
    const knoepfe = () => [...O('ordnerHaupt').querySelectorAll('button, a, summary')].filter((b) => sichtbar(b) && !b.closest('#kwImport, #kwAus') || b.id === 'kwDatei' || b.id === 'kwScan').filter((b) => !ERLAUBT.test(b.id)).map((b) => (b.id || b.className) + ': ' + b.textContent.trim().slice(0, 40));
    check('„Für Klient zusammenstellen“: ohne Beratungsmodus ausgeblendet', !O('orKlient') || (!!O('orKlient').closest('.or-klient') && !OD.documentElement.classList.contains('ber-an') && [...OD.querySelectorAll('style')].some((x) => /html:not\(\.ber-an\) \.or-klient\s*\{\s*display:\s*none/.test(x.textContent))));
    check('Ordner (leer): keine Knöpfe zu ausgeblendeten Teilen', knoepfe().length === 0, knoepfe());
    O('or-fristliste').click(); await warte(5);
    check('Zeile Fristen öffnet die Unterseite Fristen', sichtbar(O('ordnerFristen')) && !sichtbar(O('ordnerHaupt')));
    o.w.__solo.unterseite('ordner', ''); await warte(5);
    O('or-antraege').click(); await warte(5);
    check('Zeile Meine Anträge öffnet die Unterseite', sichtbar(O('ordnerAntraege')) && /Noch keine Anträge/.test(O('antListe').textContent));
    o.w.__solo.unterseite('ordner', ''); await warte(5);
    // Frist merken aus einem Brief → Fristen
    const brief = 'Jobcenter Musterstadt\nDatum: 01.12.2026\nAufforderung zur Mitwirkung\nBitte reichen Sie die fehlenden Unterlagen bis zum 28.12.2026 ein.';
    const k = o.w.FristenOrdner.briefKnopf(brief, 'mit'); OD.body.appendChild(k);
    const mk = [...k.querySelectorAll('button')].find((b) => b.classList.contains('fri-merken-btn') || b.textContent.trim() === 'Frist merken');
    check('Brief: Knopf „Frist merken“ da', !!mk);
    if (mk) mk.click(); await warte(5);
    check('Brief: Meldung verweist auf „Mein Ordner“', /Mein Ordner/.test(k.textContent) && !/Fristen & Anträge/.test(k.textContent), k.textContent.slice(0, 200));
    k.remove();
    await zum();
    check('Frist aus dem Brief: „Als Nächstes“ und Zeile Fristen zeigen sie', sichtbar(O('or-fristen')) && /Alle Fristen \(1\)/.test(O('or-fristliste').textContent), [O('or-fristen') && O('or-fristen').textContent, O('or-fristliste').textContent]);
    O('or-fristliste').click(); await warte(5);
    check('Frist aus dem Brief steht in der Unterseite Fristen', /Mitwirkung|Unterlagen|mitwirk/i.test(O('friListe').textContent) || O('friListe').querySelectorAll('.fri-eintrag, li, article').length > 0, O('friListe').textContent.slice(0, 200));
    o.w.__solo.unterseite('ordner', ''); await warte(5);
    // Antrag vorbereiten aus dem Ergebnis → Meine Anträge; Ergebnis bekommt eine Zeile (seit 13.12.2026), „Meine Anträge“ nur einmal
    o.w.__solo.set({ adults: 1, kids: 2, kidsU6: 1, ek1Art: 'lohn', ek1Brutto: 1600, ek1Netto: 1250, brutto: 1600, netto: 1250, miete: 800, mietstufe: '3', vermoegen: 500, plz: '91054', bundesland: 'BY' });
    O('goLeistungen').click(); await warte(10);
    const ab = OD.querySelector('#cards [data-antrag]');
    check('Ergebnis: Knopf „Antrag vorbereiten“ an einer Karte', !!ab);
    if (ab) { ab.click(); await warte(10); }
    await zum();
    check('Nach „Antrag vorbereiten“: Zeile Meine Anträge zeigt den Stand', !!O('or-antraege') && !/Noch keine Anträge/.test(O('or-antraege').textContent), O('or-antraege') && O('or-antraege').textContent);
    check('[start-ordner] Mit Ergebnis: genau Fristen, Meine Anträge (einmal) und „Mein letztes Ergebnis“', JSON.stringify(zeilenIds()) === '["or-fristliste","or-antraege","or-ergebnis"]' && !O('or-pflege'), zeilenIds());
    if (O('or-ergebnis')) { O('or-ergebnis').click(); await warte(10); check('[start-ordner] Zeile „Mein letztes Ergebnis“ öffnet die Ergebnisse', o.ansicht() === 'leistungen' && sichtbar(O('ergebnis')), o.ansicht()); await zum(); }
    O('or-antraege').click(); await warte(5);
    check('Unterseite Meine Anträge zeigt die Leistung', O('antListe').querySelectorAll('[data-leistung], li, article, details').length > 0 && !/Noch keine Anträge/.test(O('antListe').textContent), O('antListe').textContent.slice(0, 200));
    o.w.__solo.unterseite('ordner', ''); await warte(5);
    check('Mit Inhalten: keine Knöpfe zu ausgeblendeten Teilen', knoepfe().length === 0, knoepfe());
    // Suche: keine Ziele zu ausgeblendeten Ordner-Teilen, Fristen weiter auffindbar
    O('suLupeStart') && O('suLupeStart').click(); await warte(5);
    const ziele = (q) => { O('suFeld').value = q; o.w.Suche.zeigen(); return [...OD.querySelectorAll('#suTreffer [data-ziel]')].map((b) => b.getAttribute('data-ziel')); };
    check('[start-ordner] Suche „letztes Ergebnis“: Ziel „Mein letztes Ergebnis“ im Ordner', ziele('letztes Ergebnis').includes('o-ergebnis'), ziele('letztes Ergebnis'));
    check('Suche „Fristen“: Fristen im Ordner werden gefunden', ziele('Fristen').includes('o-fristen'), ziele('Fristen'));
    ziele('Ordner');
    check('Suche „Ordner“: findet „Mein Ordner“', [...OD.querySelectorAll('#suTreffer [data-ziel]')].some((b) => b.getAttribute('data-ziel') === 'ordner' && /Mein Ordner/.test(b.textContent)) && ordnerReste(OD, O('suTreffer')).length === 0, [O('suTreffer').textContent.slice(0, 200), ordnerReste(OD, O('suTreffer'))]);
    ziele('Anträge');
    check('Suche „Anträge“: Treffer-Gruppe heißt „Mein Ordner“', /Mein Ordner/.test(O('suTreffer').textContent) && ordnerReste(OD, O('suTreffer')).length === 0, O('suTreffer').textContent.slice(0, 200));
    O('suFeld').value = ''; o.w.Suche.zeigen(); o.w.Suche.schliessen(false); await warte(5);
    check('Ordner: keine Skriptfehler', o.errors.length === 0, o.errors);
    o.zu();
  }
  // Pflege-Einschätzung im Ordner (Start seit 13.12.2026): Zeile erscheint mit Stand und führt zur Pflege-Seite; ein Vorgang und Beratungsmodus
  for (const fall of [{ name: 'ein Vorgang', st: {} }, { name: 'Beratungsmodus', st: { 'lotse.beratung': '1' } }]) {
    const pf = app(start.html, Object.assign({}, PFLEGE, fall.st));
    await warte(30); pf.w.__solo.lang('de'); await warte(5);
    pf.d.querySelector('#appnav button[data-ansicht="ordner"]').click(); await warteBis(() => pf.$('or-pflege'));
    const zp = pf.$('or-pflege');
    check('[start-ordner] Pflege-Einschätzung (' + fall.name + '): Zeile sichtbar mit Pflegegrad', !!zp && sichtbar(zp) && /Pflege/.test(zp.textContent) && /2/.test(zp.textContent), zp && zp.textContent);
    if (zp) { zp.click(); await warte(10); check('[start-ordner] Pflege-Einschätzung (' + fall.name + '): Zeile öffnet die Pflege-Seite', pf.ansicht() === 'pflegestart', pf.ansicht()); }
    check('[start-ordner] Pflege-Einschätzung (' + fall.name + '): keine Skriptfehler', pf.errors.length === 0, pf.errors);
    pf.zu();
  }
  { // Gegenprobe ohne Einschätzung und ohne Ergebnis (0 Angaben): keine leeren Zeilen
    const leer = app(start.html, {});
    await warte(30); leer.w.__solo.lang('de'); await warte(5);
    leer.d.querySelector('#appnav button[data-ansicht="ordner"]').click(); await warte(10);
    check('[start-ordner] Ohne Angaben: keine Zeilen Ergebnis und Pflege', !leer.$('or-pflege') && !leer.$('or-ergebnis'));
    leer.zu();
  }
  // Gegenprobe: Vorgänge bleiben, wo sie technisch nötig sind
  {
    const TL = await testLizenzen();
    const g = app(TL.html(start.html), { 'lotse.beratung': '1', 'lotse.profi': TL.gueltig });
    await warteBis(() => g.w.SoloBeratung && g.w.SoloBeratung.an()); g.w.__solo.lang('de'); await warte(5);
    g.d.querySelector('#appnav button[data-ansicht="ordner"]').click(); await warte(10);
    check('Gegenprobe Beratungsmodus: Vorgänge-Liste sichtbar (Wechsel zwischen Klienten)', sichtbar(g.$('setHaushalte')) && sichtbar(g.$('vgPlus')));
    g.w.__solo.beratung(false); await warte(5);
    check('Gegenprobe: Beratungsmodus aus → Vorgänge-Liste wieder aus', !sichtbar(g.$('setHaushalte')));
    g.w.__solo.beratung(true); await warte(5);
    for (const nm of ['Klient A', 'Klient B']) { // der erste leere Vorgang bekommt nur den Namen, der zweite ist neu
      g.$('vgPlus').click(); await warte(5);
      g.$('vgNameNeu').value = nm; g.$('vgNeuForm').dispatchEvent(new g.w.Event('submit', { cancelable: true }));
      await warteBis(() => new RegExp(nm).test(g.$('setHaushalte').textContent));
    }
    g.w.__solo.beratung(false); await warte(5);
    g.d.querySelector('#appnav button[data-ansicht="start"]').click(); await warte(5);
    g.d.querySelector('#appnav button[data-ansicht="ordner"]').click();
    await warteBis(() => sichtbar(g.$('setHaushalte')) && sichtbar(g.$('orInhaltH')) && /Klient B/.test(g.$('orInhaltH').textContent));
    check('Gegenprobe zwei Vorgänge: Liste bleibt sichtbar (Wechseln, Löschen)', sichtbar(g.$('setHaushalte')) && g.d.querySelectorAll('#setHaushalte .vg-liste li').length >= 3, g.d.querySelectorAll('#setHaushalte .vg-liste li').length);
    check('Gegenprobe zwei Vorgänge: Überschrift mit Namen', sichtbar(g.$('orInhaltH')) && /Klient B/.test(g.$('orInhaltH').textContent), g.$('orInhaltH').textContent);
    check('Gegenprobe: Einstellungen „Sicherheit“ mit automatisch löschen', (g.w.__solo.unterseite('einst', 'sicher'), !!g.$('vgTage')));
    check('Gegenprobe: keine Skriptfehler', g.errors.length === 0, g.errors);
    g.zu();
  }

  // Sprachwahl: alle 13 Sprachen in der Start-Version (Startseite und Einstellungen); so/ps/fa-AF mit Hinweis „noch nicht von Muttersprachlern geprüft“
  {
    const sp = app(start.html, {});
    await warte(30);
    const opt = (id) => [...sp.d.querySelectorAll('#' + id + ' option')].map((o) => o.value);
    check('Sprachwahl Einstellungen (Start): alle 13 Sprachen, auch so/ps/fa-AF', opt('lang').length === 13 && SPR_NEU.every((l) => opt('lang').includes(l)), opt('lang'));
    check('Sprachwahl nur in den Einstellungen (Start): kein Sprachknopf oben (13.12.2026)', !sp.$('langTop') && !sp.d.querySelector('.sprach-knopf'));
    check('Hinweis ungeprüft: auf Deutsch versteckt', sp.$('langUngeprueft').hidden && sp.$('ungeprueftNotice').hidden);
    for (const l of SPR_NEU) {
      sp.w.__solo.lang(l); await warte(15);
      const h = sp.$('langUngeprueft'), h2 = sp.$('ungeprueftNotice');
      check('Sprachwahl (Start): ' + l + ' lässt sich einstellen', sp.d.documentElement.getAttribute('lang') === l, sp.d.documentElement.getAttribute('lang'));
      check('Hinweis ungeprüft (' + l + '): unter der Sprachwahl in den Einstellungen und über den Ergebnissen, in der Sprache', !h.hidden && !h2.hidden && h.textContent === I18N[l]['lang.ungeprueft'] && h2.textContent === I18N[l]['lang.ungeprueft'] && h.textContent.length > 30 && h.textContent !== I18N.de['lang.ungeprueft'], h.textContent);
      check('Pflege (' + l + '): übersetzt, kein Hinweis „nur auf Deutsch“', I18N[l]['pfl.pu.h'] && I18N[l]['pfl.pu.h'] !== I18N.de['pfl.pu.h'] && I18N[l]['pfl.text.1.1.0'] !== I18N.de['pfl.text.1.1.0']);
    }
    for (const l of ['en', 'fa', 'de']) { sp.w.__solo.lang(l); await warte(15); check('Hinweis ungeprüft (' + l + '): versteckt', sp.$('langUngeprueft').hidden && sp.$('ungeprueftNotice').hidden); }
    check('Sprachwahl (Start): keine Hinweis-Meldung „Sprache nicht in dieser Version“', !sp.$('sprachFehler'));
    check('Sprachwahl (Start): keine Skriptfehler', sp.errors.length === 0, sp.errors);
    sp.zu();
    const vo = app(voll.html, {});
    await warte(30);
    const ov = [...vo.d.querySelectorAll('#lang option')].map((o) => o.value);
    check('Sprachwahl (voll): alle 13 Sprachen', ov.length === 13 && SPR_NEU.every((l) => ov.includes(l)), ov);
    vo.zu();
  }
  // gespeicherte Sprache so/ps/fa-AF (z. B. aus PR #225): bleibt erhalten, kein Rückfall-Hinweis
  for (const l of SPR_NEU) {
    const st = { 'lotse-lang': l };
    const g = app(start.html, st);
    await warte(40);
    check('Gespeicherte Sprache ' + l + ' (Start): bleibt, kein Rückfall-Hinweis', st['lotse-lang'] === l && !(g.$('sprachFehler') && g.$('sprachFehler').getAttribute('data-sprache-aus')), st['lotse-lang']);
    check('Gespeicherte Sprache ' + l + ' (Start): keine Skriptfehler', g.errors.length === 0, g.errors);
    g.zu();
  }
  // Mechanismus (für später): mit ausgeblendetem Somali fällt eine gespeicherte Wahl einmal mit Hinweis auf Deutsch zurück
  {
    const st = { 'lotse-lang': 'so' };
    const g = app(startOhneSo.html, st);
    await warte(30);
    const h = g.$('sprachFehler');
    check('Mechanismus: gespeichertes Somali bei ausgeblendetem Somali → Deutsch mit Hinweis, danach Deutsch gespeichert', g.d.documentElement.getAttribute('lang') === 'de' && !!h && sichtbar(h) && h.getAttribute('data-sprache-aus') === 'so' && /gibt es in dieser Version noch nicht/.test(h.textContent) && st['lotse-lang'] === 'de', h && h.textContent);
    check('Mechanismus: Sprachwahl ohne Somali', ![...g.d.querySelectorAll('#lang option')].some((o) => o.value === 'so'));
    g.w.__solo.lang('en'); await warte(15);
    check('Mechanismus: Hinweis verschwindet beim Sprachwechsel', !g.$('sprachFehler'));
    check('Mechanismus: keine Skriptfehler', g.errors.length === 0, g.errors);
    g.zu();
  }
  { // SoLo Pflege & Rente unverändert: Pflege in Somali/Paschtu weiter Deutsch, kein Hinweis „ungeprüft“
    const p = render({ variante: 'pflege' });
    const IP = new Function(p.i18n.replace('if (typeof module !== "undefined") module.exports = I18N;', '') + '; return I18N;')();
    check('SoLo Pflege & Rente: Pflege-Texte in so/ps fehlen weiter (Deutsch mit Hinweis), Dari vorhanden', ['so', 'ps'].every((l) => !('pfl.text.1.1.0' in IP[l]) && !('pfl.pu.h' in IP[l])) && 'pfl.text.1.1.0' in IP['fa-AF']);
    // Seit 05.12.2026 (Verkaufsprüfung Pflege, Sprachen F5): in der Variante Hinweis für alle Fremdsprachen, SoLo unverändert so, ps, fa-AF
    check('SoLo Pflege & Rente: Hinweis „ungeprüft“ für alle Fremdsprachen', /var SPRACHEN_UNGEPRUEFT = VARIANTE === 'pflege' \? \['en', 'tr', 'ar', 'ru', 'uk', 'pl', 'ro', 'fr', 'fa-AF', 'fa', 'ps', 'so'\] : \['so', 'ps', 'fa-AF'\];/.test(p.html) && /var VARIANTE = "pflege";/.test(p.html));
  }

  // alle 13 Sprachen: keine leeren Texte auf Start, Ordner, Einstellungen, Hilfe
  const e = app(start.html, {});
  await warte(30);
  for (const l of LANGS) {
    e.w.__solo.lang(l); await warte(15);
    const leer = [...e.d.querySelectorAll('[data-t]')].filter((x) => sichtbar(x) && x.closest('#v-start, #appnav, #hilfeFenster, #v-ordner, #v-einst') && !x.textContent.trim() && !x.querySelector('input, select')).map((x) => x.getAttribute('data-t'));
    check('Sprache ' + l + ': keine leeren Texte (Start, Leiste, Hilfe, Ordner, Einstellungen)', leer.length === 0, leer);
    const kt = ['goLeistungen', 'goPflege', 'goBriefe'].map((id) => e.$(id).textContent.trim());
    check('Sprache ' + l + ': Kacheln beschriftet', kt.every((x) => x.length > 3), kt);
    const NAME = I18N_VOLL[l]['nav.ordner']; // seit 13.12.2026 in allen Fassungen „Mein Ordner“
    const ALT_NAME = { de: 'Fristen & Anträge', en: 'Deadlines & applications', tr: 'Süreler ve başvurular', ar: 'المهل والطلبات', ru: 'Сроки и заявления', uk: 'Строки та заяви', pl: 'Terminy i wnioski', ro: 'Termene și cereri', fr: 'Délais et demandes', fa: 'مهلت‌ها و درخواست‌ها', 'fa-AF': 'مهلت‌ها و درخواست‌ها', ps: 'مودې او غوښتنلیکونه', so: 'Muddooyinka iyo codsiyada' }[l];
    const ALT = new RegExp(ALT_NAME.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    e.d.querySelector('#appnav button[data-ansicht="ordner"]').click(); await warte(10);
    check('Sprache ' + l + ': Reiter und Überschrift „' + NAME + '“', e.d.querySelector('#appnav button[data-ansicht="ordner"]').textContent.trim().replace(/\u00a0/g, ' ') === NAME && e.$('h-ordner').textContent.trim().replace(/\u00a0/g, ' ') === NAME, e.d.querySelector('#appnav button[data-ansicht="ordner"]').textContent); // geschütztes Leerzeichen nach „و“ (Bildvergleich 03.12.2026)
    check('Sprache ' + l + ': alter Startname „' + ALT_NAME + '“ nirgends sichtbar (Start, Leiste, Fristen & Anträge, Hilfe)', ['app', 'appnav'].every((id) => ordnerReste(e.d, e.$(id), ALT).length === 0), ordnerReste(e.d, e.d.body, ALT));
    ['el.ks.frist.ok', 'el.ks.frist.da', 'fri.merken.t', 'fri.gemerkt', 'fri.schonDa', 'fri.push.mehr', 'kw.intro', 'kw.qr.hilfe', 'kw.imp.neu'].forEach((k) => check('Sprache ' + l + ': ' + k + ' ohne alten Startnamen „' + ALT_NAME + '“', !ALT.test(I18N[l][k]), I18N[l][k])); // Name gebeugt je Sprache (z. B. „в Моей папке“): nur der alte Startname darf nicht vorkommen
    const oz = [...e.d.querySelectorAll('#ordnerKarten .zeile')].filter(sichtbar);
    const ozt = oz.map((b) => [b.querySelector('b').textContent.trim(), b.querySelector('.zeile-st').textContent.trim()]);
    check('Sprache ' + l + ': Ordner ohne Angaben genau Fristen + Meine Anträge, beschriftet, ohne Platzhalter', JSON.stringify(oz.map((b) => b.id)) === '["or-fristliste","or-antraege"]' && ozt.every((x) => x[0].length > 2 && x[1].length > 3 && !/\{[a-z]+\}|undefined|^(fri|ant|or)\./.test(x.join(' '))), ozt);
    e.d.querySelector('#appnav button[data-ansicht="start"]').click(); await warte(5);
    check('Sprache ' + l + ': keine Platzhalter/Schlüssel sichtbar', !/\bundefined\b|\{[a-z]+\}|\b(home|hilfe|nav)\.[a-z]/.test(e.$('v-start').textContent + e.$('appnav').textContent));
  }
  check('Sprachen: keine Skriptfehler', e.errors.length === 0, e.errors);
  e.zu();

  console.log(fails ? fails + ' von ' + n + ' Prüfungen fehlgeschlagen' : 'Start-Version (UMFANG=start): ' + n + ' Prüfungen bestanden');
  process.exit(fails ? 1 : 0);
})().catch((err) => { console.log('FAIL [umfang-start] Abbruch: ' + (err && err.stack || err)); process.exit(1); });
