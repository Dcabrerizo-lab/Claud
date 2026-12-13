// [ohne-geld] „Geld und Schulden“ und „Ich ziehe aus“ komplett raus aus SoLo (Start-Version, UMFANG=start) und SoLo Pflege & Rente
// (Entscheidung David 13.12.2026: „Komplett raus. Da wurde noch nichts gespeichert.“). Vollversion (UMFANG=voll) bleibt unverändert.
// Baut die drei Fassungen im Speicher (scripts/build.js render) und prüft in JSDOM:
//  - Paket: Module src/geld.js, src/schulden.js, src/haushalt.js, src/ausziehen.js und ihre Textordner fehlen (Ausnahme: Link-Text
//    „Beratungsstelle in Ihrer Nähe suchen“ für die Pflege-Seite „Geld zum Leben“); BEREICHE_AUS ["geld","ausziehen"]; kein Hinweis umf.daten
//  - keine sichtbare Kachel, kein Link, kein Knopf in diese Bereiche auf allen Seiten: Start, Ergebnis, alle Brief-Kacheln (auch „Anderer Brief“,
//    Inkasso/Mahnung), Pflege, Mein Ordner (auch mit alten Daten aus einer Vollversion), Einstellungen mit Unterseiten, Hilfe; Pflege: alle Seiten
//    von „Ich brauche selbst Hilfe“ / „Ich pflege einen Angehörigen“ (senRender)
//  - Suche nach Schulden, Inkasso, Pfändung, Umzug, ausziehen, Haushaltsbuch, Sparen … (Deutsch, Arabisch, Türkisch, Ukrainisch; dazu die
//    Alltagswörter dieser Bereiche aus src/lang/suche/woerter) ohne Treffer in diesen Bereichen; Inkasso/Mahnbescheid → „Anderer Brief“
//  - Adressen #schulden, #pfaendung, #ausziehen, #sparen, #haushalt führen zur Startseite (beim Öffnen und beim Wechsel)
//  - „Alle Angaben löschen“ nennt die Bereiche nicht
//  - Vollversion: Kacheln, Adressen, Suche, Module weiterhin da
// Aufruf: node test/test-ohne-geld.js
'use strict';
const { JSDOM } = require('jsdom');
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const { render, VARIANTEN, UMFAENGE } = require(path.join(ROOT, 'scripts', 'build.js'));

let fails = 0, n = 0;
const check = (name, c, x) => { n++; if (!c) { fails++; console.log('FAIL [ohne-geld] ' + name + (x === undefined ? '' : ' -> ' + JSON.stringify(x).slice(0, 400))); } };
const i18n = (r, was) => new Function(r.i18n.replace('if (typeof module !== "undefined") module.exports = I18N;', '') + '; return ' + (was || 'I18N') + ';')();

const FASSUNGEN = {
  start: render({ umfang: 'start' }),
  pflege: render({ variante: 'pflege' })
};
const voll = render({ umfang: 'voll' });
const I18N_VOLL = i18n(voll);
const MODULE = ['Geld', 'Schulden', 'Haushalt', 'Ausziehen'];

// ---------- Paket ----------
check('Bau: Pflege blendet dieselben Bereiche aus wie Start (eine Liste je Fassung in scripts/build.js)', JSON.stringify(VARIANTEN.pflege.aus) === '["geld","ausziehen"]' && JSON.stringify(UMFAENGE.start.aus) === '["geld","ausziehen"]');
check('Bau: Module fehlen in Start und Pflege (ohne)', ['geld', 'schulden', 'haushalt', 'ausziehen'].every((m) => VARIANTEN.pflege.ohne.includes(m) && UMFAENGE.start.ohne.includes(m)));
check('Bau: Vollversion ohne ausgeblendete Bereiche und ohne weggelassene Module', UMFAENGE.voll.aus.length === 0 && !UMFAENGE.voll.ohne && VARIANTEN.solo.ohne.length === 0);
for (const [name, r] of Object.entries(FASSUNGEN)) {
  const I = i18n(r), E = i18n(r, 'I18N_EINFACH');
  check(name + ': BEREICHE_AUS im Paket', /var BEREICHE_AUS = \["geld","ausziehen"\];/.test(r.html));
  check(name + ': Module Geld, Schulden, Haushalt, Ausziehen nicht im Paket', MODULE.every((m) => !new RegExp('var ' + m + ' = \\(function').test(r.html)), MODULE.filter((m) => new RegExp('var ' + m + ' = \\(function').test(r.html)));
  const reste = Object.keys(I.de).filter((k) => /^(sl|hb|az|kc|ip|ms|ra|tv)\./.test(k) || (/^sb\./.test(k) && !/^sb\.finden\.link(\.t)?$/.test(k)));
  check(name + ': Texte von Schulden-Liste, Haushaltsplan, Ich ziehe aus, Krisen-Check, Musterschreiben nicht im Paket', reste.length === 0, reste.slice(0, 10));
  check(name + ': Einfache Sprache ohne diese Texte', !Object.keys(E).some((k) => /^(sl|hb|az)\./.test(k)));
  check(name + ': kein Hinweis „Behalten/Löschen“ (umf.daten)', !/umfangDatenHinweis|umf\.daten/.test(r.html) && !Object.keys(I.de).some((k) => /^umf\./.test(k)));
  check(name + ': Link-Text zur externen Stellensuche bleibt (Pflege-Seite „Geld zum Leben“)', typeof I.de['sb.finden.link'] === 'string' && typeof I.de['sb.finden.link.t'] === 'string');
}
check('Voll: Module und Texte weiterhin im Paket', MODULE.every((m) => new RegExp('var ' + m + ' = \\(function').test(voll.html)) && ['sl.h', 'hb.h', 'az.h', 'kc.h'].every((k) => k in I18N_VOLL.de) && /var BEREICHE_AUS = +\[\];/.test(voll.html));

// ---------- Oberfläche ----------
function app(html, store, hash) {
  const errors = [];
  const dom = new JSDOM('<!doctype html><html><head><meta charset="utf-8"></head><body>' + html + '</body></html>', {
    runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://solo.test/' + (hash || '#start'),
    beforeParse(w) {
      w.__SOLO_TEST__ = true;
      w.addEventListener('error', (e) => errors.push(String(e.error || e.message)));
      w.HTMLElement.prototype.scrollIntoView = function () {}; w.scrollTo = function () {}; w.print = function () {};
      w.confirm = () => true; w.open = () => null;
      Object.defineProperty(w.navigator, 'languages', { value: ['de-DE', 'de'], configurable: true });
      Object.defineProperty(w, 'localStorage', { value: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } }, configurable: true });
    }
  });
  const w = dom.window, d = w.document;
  return { w, d, $: (id) => d.getElementById(id), errors, ansicht: () => d.getElementById('app').getAttribute('data-ansicht'), zu: () => w.close() };
}
const warte = (ms) => new Promise((r) => setTimeout(r, (ms || 5) * 6));
const warteBis = async (fn, ms = 3000) => { const ende = Date.now() + ms; while (Date.now() < ende) { try { if (fn()) return true; } catch (e) { /* noch nicht da */ } await new Promise((r) => setTimeout(r, 20)); } return false; };
const sichtbar = (el) => !!el && !el.hidden && !el.closest('[hidden], .umfang-aus, .var-aus');
// Wege in die Bereiche: Knöpfe/Links mit diesen Namen (Du- und Sie-Form) oder Kennungen der Bereiche
const WEG_TEXT = /Geld und Schulden|Schulden-Liste|Schuldenliste|Haushaltsplan|Haushaltsbuch|Pfändung|P-Konto|ziehe aus|Spartipp|Sparen im Alltag|Geld sparen|Krisen-Check|Ratenplan|Ratenzahlung anbieten|Musterschreiben|Beratungsstelle finden|Inkasso prüfen/i;
const WEG_ID = /^(goGeld|goAusziehen|an-pfaendung|or-haushalt|or-schulden|or-pfaendung|or-ausziehen|sl-|hb-|gs-|az-|kc-|ra-|ms-|pf-zur|gs_)/;
const ZIEL_AUS = /^(geld|g-.+|ausziehen|a-.+)$/;
function wege(d, wurzel) {
  const r = [];
  if (!wurzel) return r;
  wurzel.querySelectorAll('button, a, summary, [role="button"]').forEach((b) => {
    if (!sichtbar(b)) return;
    const txt = b.textContent.replace(/\s+/g, ' ').trim();
    const href = b.getAttribute('href') || '';
    if (WEG_TEXT.test(txt) || WEG_ID.test(b.id || '') || /#(schulden|sparen|pfaendung|haushalt|ausziehen)\b/.test(href)) r.push((b.id || b.className) + ': ' + txt.slice(0, 60));
  });
  return r;
}
// Alte Daten wie aus einer Vollversion (David: dort nie gespeichert – trotzdem darf nichts davon sichtbar werden)
const DATEN = {
  'lotse.ack': '1',
  'lotse.schulden': JSON.stringify({ v: 1, liste: [{ id: 'aaaa01', g: 'Stadtwerke', art: 'energie', stand: 5000, st: 'mahnung' }] }),
  'lotse.pfaendung': JSON.stringify({ art: 'konto', schritt: 2, netto: 1200, pers: 0, kg: 0, kiz: 0 }),
  'lotse.haushalt': JSON.stringify({ v: 1, plan: { kg: 25000, leist: 100000, sonst: 0, aus: { essen: 30000 } }, buch: [] }),
  'lotse.ausziehen': JSON.stringify({ von: 'eltern', h: { a1: true }, n: 1 }),
  'lotse.beratung-haken': JSON.stringify({ a: true })
};
// Suchwörter: fest (Auftrag) plus Alltagswörter der Bereiche je Sprache (src/lang/suche/woerter)
const FEST = ['Schulden', 'Inkasso', 'Pfändung', 'Umzug', 'ausziehen', 'Haushaltsbuch', 'Sparen', 'Mahnbescheid', 'Schuldnerberatung', 'P-Konto', 'Ratenzahlung', 'Krisen-Check'];
function woerter(l) {
  const f = path.join(ROOT, 'src', 'lang', 'suche', 'woerter', l + '.json');
  const w = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {};
  const aus = Object.keys(w).filter((k) => ZIEL_AUS.test(k)).flatMap((k) => w[k].slice(0, 2));
  const titel = ['gs.inkasso', 'sl.h', 'hb.kachel', 'gs.bleibt', 'sb.finden', 'az.h'].map((k) => I18N_VOLL[l] && I18N_VOLL[l][k]).filter((x) => typeof x === 'string' && x.length > 2);
  return [...new Set((l === 'de' ? FEST : []).concat(aus, titel))];
}
function suche(a, q) {
  a.$('suFeld').value = q; a.w.Suche.zeigen();
  return [...a.d.querySelectorAll('#suTreffer [data-ziel]')].map((b) => b.getAttribute('data-ziel'));
}
const offneSuche = async (a) => { const l = a.$('suLupeStart') || a.d.querySelector('.su-lupe-knopf'); if (l) { l.click(); await warte(5); } };

async function fassung(name, html) {
  const pflege = name === 'pflege';
  // ===== Seiten mit alten Daten =====
  const store = Object.assign({}, DATEN);
  const a = app(html, store);
  await warte(30);
  a.w.__solo.lang('de'); await warte(5);
  check(name + ': keine Skriptfehler beim Laden', a.errors.length === 0, a.errors);
  check(name + ': Module zur Laufzeit nicht vorhanden', MODULE.every((m) => !a.w[m]), MODULE.filter((m) => a.w[m]));
  check(name + ': kein Hinweis „Behalten/Löschen“ trotz alter Daten', !a.$('umfDaten'));
  check(name + ': Kacheln Geld und Ausziehen unsichtbar', !sichtbar(a.$('goGeld')) && !sichtbar(a.$('goAusziehen')));
  check(name + ': Startseite ohne Wege', wege(a.d, a.$('v-start')).length === 0, wege(a.d, a.$('v-start')));
  // Ergebnis
  a.w.__solo.set({ adults: 1, kids: 1, ek1Art: 'lohn', ek1Brutto: 1600, ek1Netto: 1250, brutto: 1600, netto: 1250, miete: 800, mietstufe: '3', vermoegen: 500, plz: '91054', bundesland: 'BY', schulden: 'ja', gebJahr: pflege ? '1950' : '1985' });
  a.w.__solo.zeige ? a.w.__solo.zeige('leistungen') : a.$('goLeistungen').click(); await warte(10);
  if (a.ansicht() !== 'leistungen') { a.w.__solo.unterseite('leistungen', ''); await warte(10); }
  if (a.$('sfAllesBtn') && sichtbar(a.$('sfAllesBtn'))) { a.$('sfAllesBtn').click(); await warte(10); }
  a.d.querySelectorAll('#v-leistungen details').forEach((x) => { x.open = true; });
  check(name + ': Ergebnisseite ohne Wege', wege(a.d, a.$('v-leistungen')).length === 0, wege(a.d, a.$('v-leistungen')));
  // Briefe: Übersicht, jede Kachel, „Anderer Brief“ mit Unterkarten
  const briefeOeffnen = async () => { a.$('goBriefe').click(); await warte(5); for (let i = 0; i < 3 && sichtbar(a.$('briefZurueck')); i++) { a.$('briefZurueck').click(); await warte(3); } };
  await briefeOeffnen();
  check(name + ': Brief-Übersicht ohne Wege', a.ansicht() === 'briefe' && wege(a.d, a.$('v-briefe')).length === 0, [a.ansicht(), wege(a.d, a.$('v-briefe'))]);
  const kacheln = [...a.d.querySelectorAll('#briefKacheln button[id^="brief-"]')].filter(sichtbar).map((k) => k.id).filter(Boolean);
  const unter = [...a.d.querySelectorAll('#v-briefe [id^="brief-a"]')].map((k) => k.id).filter((id) => id !== 'brief-ab');
  let geprueft = 0;
  for (const id of kacheln.concat(unter)) {
    await briefeOeffnen();
    if (/^brief-a[a-z]$/.test(id) && id !== 'brief-ab' && a.$('brief-ab')) { a.$('brief-ab').click(); await warte(3); }
    const k = a.$(id); if (!k || !sichtbar(k)) continue;
    k.click(); await warte(5); geprueft++;
    a.d.querySelectorAll('#v-briefe details').forEach((x) => { x.open = true; });
    check(name + ': Brief „' + id + '“ ohne Wege', wege(a.d, a.$('v-briefe')).length === 0, wege(a.d, a.$('v-briefe')));
  }
  check(name + ': Brief-Kacheln geprüft (mindestens 4)', geprueft >= 4, geprueft);
  check(name + ': „Anderer Brief“: Knopf zum Pfändungsrechner versteckt', !sichtbar(a.$('an-pfaendung')));
  // Pflege (Übersicht) bzw. Pflege-Seiten der Variante
  if (!pflege) {
    a.d.querySelector('#appnav button[data-ansicht="start"]').click(); await warte(5);
    a.$('goPflege').click(); await warte(5);
    a.d.querySelectorAll('#v-pflegestart details').forEach((x) => { x.open = true; });
    check(name + ': Pflege ohne Wege', wege(a.d, a.$('v-pflegestart')).length === 0, wege(a.d, a.$('v-pflegestart')));
  } else {
    const V = a.w.__soloVariante;
    check('pflege: Test-Zugang zu allen Pflege-Seiten', !!(V && V.sen && V.senSeiten && V.senSeiten.length >= 10), V && V.senSeiten);
    for (const s of (V && V.senSeiten) || []) {
      V.sen(s); await warte(5);
      const box = a.$('v-sen');
      if (box) box.querySelectorAll('details').forEach((x) => { x.open = true; });
      check('pflege: Seite „' + s + '“ ohne Wege in Geld/Ausziehen', a.ansicht() === 'sen' && wege(a.d, box).length === 0, [a.ansicht(), wege(a.d, box)]);
      // Schuldnerberatung nur als Info mit Link zum externen Verzeichnis, kein Weg in den Geld-Bereich
      const sb = a.$('sen-sb');
      if (sb && sichtbar(sb)) check('pflege: Seite „' + s + '“: Schuldnerberatung nur als externer Link', /^https:\/\/www\.meine-schulden\.de\//.test(sb.getAttribute('href') || (sb.querySelector('a') && sb.querySelector('a').getAttribute('href')) || ''), sb.outerHTML.slice(0, 200));
    }
  }
  // Mein Ordner: keine Zeilen der Bereiche, auch mit alten Daten
  a.d.querySelector('#appnav button[data-ansicht="ordner"]').click(); await warte(10);
  a.d.querySelectorAll('#v-ordner details').forEach((x) => { x.open = true; });
  check(name + ': Mein Ordner ohne Zeilen Haushaltsplan, Schulden-Liste, Pfändung, Ausziehen', !a.d.querySelector('#or-haushalt, #or-schulden, #or-pfaendung, #or-ausziehen'), [...a.d.querySelectorAll('#ordnerKarten [id^="or-"]')].map((x) => x.id));
  check(name + ': Mein Ordner ohne Wege', wege(a.d, a.$('v-ordner')).length === 0, wege(a.d, a.$('v-ordner')));
  // Einstellungen mit allen Unterseiten, Löschliste
  a.d.querySelector('#appnav button[data-ansicht="einst"]').click(); await warte(5);
  check(name + ': Einstellungen ohne Wege', wege(a.d, a.$('v-einst')).length === 0, wege(a.d, a.$('v-einst')));
  for (const z of [...a.d.querySelectorAll('#einstListe .zeile')].map((b) => b.getAttribute('data-seite')).filter(Boolean)) {
    a.w.__solo.unterseite('einst', z); await warte(5);
    a.d.querySelectorAll('#v-einst details').forEach((x) => { x.open = true; });
    check(name + ': Einstellungen „' + z + '“ ohne Wege', wege(a.d, a.$('v-einst')).length === 0, wege(a.d, a.$('v-einst')));
  }
  a.w.__solo.unterseite('einst', 'sicher'); await warte(5);
  check(name + ': „Alle Angaben löschen“ nennt die Bereiche nicht', !/Haushaltsplan|Schulden-Liste|Schuldenliste|„Ich ziehe aus“|Pfändungsrechner/.test(a.$('v-einst').textContent), (a.$('v-einst').textContent.match(/.{0,40}(Haushaltsplan|Schulden|ziehe aus|Pfändung).{0,40}/) || [])[0]);
  // Hilfe und „So rechnet SoLo“
  if (a.w.Bausteine && a.w.Bausteine.hilfeOeffnen) {
    a.w.Bausteine.hilfeOeffnen(); await warte(5);
    a.d.querySelectorAll('#hilfeFenster details').forEach((x) => { x.open = true; });
    check(name + ': Hilfe ohne Wege und ohne Versprechen zu Schulden/Haushalt/Ausziehen', wege(a.d, a.$('hilfeFenster')).length === 0 && !/Haushaltsplan|Schulden-Liste|Spartipp|ziehe aus|Pfändungsrechner/.test(a.$('hilfeFenster').textContent), wege(a.d, a.$('hilfeFenster')));
    a.w.Bausteine.hilfeSchliessen(false);
  }
  check(name + ': keine Skriptfehler beim Durchgehen', a.errors.length === 0, a.errors);
  a.w.__solo.speichern && a.w.__solo.speichern(); await warte(10);
  check(name + ': fremde alte Daten werden nicht überschrieben (nichts verloren)', /Stadtwerke/.test(store['lotse.schulden'] || '') && /essen/.test(store['lotse.haushalt'] || ''));
  a.zu();

  // ===== Suche in mehreren Sprachen =====
  const s = app(html, { 'lotse.ack': '1' });
  await warte(30);
  for (const l of ['de', 'ar', 'tr', 'uk']) {
    s.w.__solo.lang(l); await warte(15);
    await offneSuche(s);
    for (const q of woerter(l)) {
      const z = suche(s, q);
      check(name + ' Suche [' + l + '] „' + q + '“: kein Treffer in Geld/Ausziehen', !z.some((id) => ZIEL_AUS.test(id)), z.filter((id) => ZIEL_AUS.test(id)));
    }
    if (s.w.Suche.schliessen) s.w.Suche.schliessen(false);
    await warte(3);
  }
  s.w.__solo.lang('de'); await warte(10); await offneSuche(s);
  for (const q of ['Inkasso', 'Mahnbescheid']) check(name + ' Suche „' + q + '“ führt zu „Anderer Brief“', suche(s, q).includes('b-an'), suche(s, q));
  check(name + ' Suche „Pflegegrad“ findet weiter etwas (Gegenprobe)', suche(s, 'Pflegegrad').length > 0);
  check(name + ': Suche ohne Skriptfehler', s.errors.length === 0, s.errors);
  s.zu();

  // ===== Adressen =====
  for (const h of ['schulden', 'pfaendung', 'ausziehen', 'sparen', 'haushalt']) {
    const b = app(html, Object.assign({}, DATEN), '#' + h);
    await warte(25);
    check(name + ': beim Öffnen mit #' + h + ' Startseite', b.ansicht() === 'start' && (!b.$('v-' + h) || b.$('v-' + h).hidden) && b.errors.length === 0, [b.ansicht(), b.errors]);
    b.w.location.hash = '#einst'; b.w.dispatchEvent(new b.w.HashChangeEvent('hashchange')); await warte(5);
    b.w.location.hash = '#' + h; b.w.dispatchEvent(new b.w.HashChangeEvent('hashchange')); await warte(5);
    check(name + ': Wechsel zu #' + h + ' öffnet den Bereich nicht', b.ansicht() !== h, b.ansicht());
    b.zu();
  }
}

(async () => {
  for (const [name, r] of Object.entries(FASSUNGEN)) await fassung(name, r.html);

  // ===== Vollversion: alles weiterhin da =====
  const v = app(voll.html, Object.assign({}, DATEN));
  await warte(30);
  v.w.__solo.lang('de'); await warte(5);
  check('Voll: Module geladen', MODULE.every((m) => !!v.w[m]));
  check('Voll: Kacheln Geld und Ausziehen sichtbar', sichtbar(v.$('goGeld')) && sichtbar(v.$('goAusziehen')));
  v.$('goGeld').click(); await warte(5);
  check('Voll: Geld und Schulden öffnet', v.ansicht() === 'sparen', v.ansicht());
  for (const h of ['schulden', 'haushalt', 'pfaendung', 'ausziehen']) {
    v.w.location.hash = '#' + h; v.w.dispatchEvent(new v.w.HashChangeEvent('hashchange')); await warte(5);
    check('Voll: Adresse #' + h + ' öffnet den Bereich', v.ansicht() === h, v.ansicht());
  }
  v.d.querySelector('#appnav button[data-ansicht="ordner"]').click(); await warte(10);
  check('Voll: Mein Ordner zeigt Schulden-Liste und Haushaltsplan', !!v.$('or-schulden') && !!v.$('or-haushalt'));
  await offneSuche(v);
  for (const [q, re] of [['Schulden', /^(geld|g-)/], ['Inkasso', /^g-inkasso$/], ['Pfändung', /^g-(bleibt|lohn|konto)$/], ['ausziehen', /^(ausziehen|a-)/], ['Haushaltsbuch', /^g-haushalt$/]]) {
    check('Voll: Suche „' + q + '“ findet den Bereich', suche(v, q).some((id) => re.test(id)), suche(v, q));
  }
  v.d.querySelector('#appnav button[data-ansicht="start"]').click(); await warte(5);
  v.$('goBriefe').click(); await warte(5); if (v.$('brief-ab')) { v.$('brief-ab').click(); await warte(3); } if (v.$('brief-an')) { v.$('brief-an').click(); await warte(5); }
  check('Voll: „Anderer Brief“ mit Knopf zum Pfändungsrechner', sichtbar(v.$('an-pfaendung')));
  await warteBis(() => true, 10);
  check('Voll: keine Skriptfehler', v.errors.length === 0, v.errors);
  v.zu();

  console.log(fails ? fails + ' von ' + n + ' Prüfungen fehlgeschlagen' : 'OK [ohne-geld]: ' + n + ' Prüfungen');
  process.exit(fails ? 1 : 0);
})().catch((err) => { console.log('FAIL [ohne-geld] Abbruch: ' + (err && err.stack || err)); process.exit(1); });
