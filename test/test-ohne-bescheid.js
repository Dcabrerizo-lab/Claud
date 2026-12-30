// [ohne-bescheid] Bescheid-Prüfung, Widerspruch, Einlesen von Briefen und Fristberechnung nur für Beratungsstellen (Auskunft des Anwalts, Entscheidung David
// 29.12.2026, claude/entscheidung-anwalt-bescheid-2026-12-29.md). Auftrag: „Finde einen Weg, einen Text oder einen Suchtreffer dorthin.“
//  1. Ohne freie Prüfung (keine Lizenz; abgelaufene Lizenz; Lizenz, aber Beratungsmodus aus; „Ansicht für Ratsuchende“): keine Kachel, keine Adresse (#briefe, #scan),
//     kein Suchwort (alle Wörter aller Sprachen), kein Knopf in Mein Ordner, kein Weg aus der Pflege-Einschätzung; kein Text aus VERBOTEN sichtbar, in allen 13 Sprachen und Einfacher Sprache.
//  2. Daten von der Beratungsstelle (Termin zum Widerspruch, Schreiben, Stand „Widerspruch“) bleiben lesbar und gespeichert, ohne Rechenweg und ohne das Wort.
//  3. Gegenprobe: Mit Lizenz und Beratungsmodus ist alles wieder da; beim Ausschalten schließt sich eine offene Prüfung.
'use strict';
const { JSDOM } = require('jsdom');
const fs = require('fs'), path = require('path');
const { testLizenzen, webcrypto } = require('./profi-testlizenz.js');
const B = require('../scripts/build.js'), WOERTER = path.join(__dirname, '..', 'src', 'lang', 'suche', 'woerter');
const ALLE = B.i18nSource ? (() => { const m = {}; const f = new Function('module', B.i18nSource(B.umfang('start')) + '\nreturn { I18N, I18N_EINFACH };'); Object.assign(m, f(undefined)); return m; })() : null;
let fehler = 0, n = 0;
const check = (name, ok, info) => { n++; if (!ok) { fehler++; console.log('FAIL [ohne-bescheid] ' + name + (info !== undefined ? ' -> ' + JSON.stringify(info).slice(0, 500) : '')); } };
const warte = (ms) => new Promise((r) => setTimeout(r, ms || 0));
async function bis(fn, ms) { const ende = Date.now() + (ms || 4000); while (Date.now() < ende) { if (fn()) return true; await warte(20); } return !!fn(); } // testguete: ok nur Wartezeit

// Feste Uhr: Die Termine unten liegen immer gleich weit weg
const JETZT = Date.UTC(2027, 1, 10, 11, 0, 0);
const DATEN = {
  'lotse.state': JSON.stringify({ s: { adults: 1, kids: 1, kidsU6: 0, kids14: 0, young: 0, ek1Art: 'lohn', ek1Brutto: 900, ek1Netto: 750, miete: 620, bezug: {}, plz: '91054', bundesland: 'BY', mietstufe: '3' }, p: { ort: '91054 Musterstadt' }, e: true }),
  // Wohngeld: Bescheid da; Kinderzuschlag: Widerspruch (von der Beratungsstelle); Kindergeld: seit über sechs Monaten keine Antwort (Untätigkeit)
  'lotse.antraege': JSON.stringify({ v: 1, a: { wohngeld: { s: 'bescheid', ab: '2026-12-01', bescheid: '2027-02-05' }, kiz: { s: 'wid', ab: '2026-10-01', bescheid: '2027-01-08', wid: '2027-01-20' }, ggeld: { s: 'ab', ab: '2026-06-01' } } }),
  'lotse.fristliste': JSON.stringify({ v: 1, e: [{ id: 'f1', art: 'eigen', titel: 'Gespräch Schule', basis: { fest: '2027-02-20' }, neu: 5 }].concat(
    [['wid', 'wg'], ['klage', 'jc'], ['ein', 'fk'], ['mb', null], ['vb', null]].map(([art, stelle], i) => ({ id: 'w' + i, art, stelle, basis: art === 'mb' || art === 'vb' ? { zugang: '2027-02-08' } : { datum: '2027-02-05' }, bis: '2027-03-1' + i, wort: 'gerechnet', neu: 4 - i }))) }),
  'lotse.schreiben': JSON.stringify({ v: 1, e: [{ art: 'wg', text: 'Sehr geehrte Damen und Herren, Testschreiben.', datum: '2027-02-08' }] })
};
function starte(html, mem, hash) {
  const errors = []; mem = Object.assign({ 'lotse.ack': '1', 'lotse-lang': 'de' }, mem || {});
  const dom = new JSDOM('<!doctype html><html><head><meta charset="utf-8"></head><body>' + html + '</body></html>', {
    runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://solo.test/#' + (hash || 'start'),
    beforeParse(w) {
      const D = w.Date, ab = Date.now(); w.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(JETZT + Date.now() - ab); } static now() { return JETZT + Date.now() - ab; } }; // testguete: ok feste Testzeit JETZT, die echte Uhr misst nur die vergangenen Millisekunden
      w.matchMedia = (q) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} });
      w.__SOLO_TEST__ = true; w.HTMLElement.prototype.scrollIntoView = function () {}; w.scrollTo = function () {};
      Object.defineProperty(w, 'localStorage', { value: { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; } }, configurable: true });
      Object.defineProperty(w, 'crypto', { value: webcrypto, configurable: true });
      Object.defineProperty(w.navigator, 'languages', { value: ['de-DE'], configurable: true });
      w.addEventListener('error', (e) => errors.push(e.message));
    }
  });
  const w = dom.window, d = w.document;
  return { w, d, errors, mem, $: (id) => d.getElementById(id), klick: (el) => el && el.dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true })) };
}
const sichtbar = (el) => !!el && !el.closest('[hidden]') && !el.closest('.var-aus');
const rein = (s) => String(s).replace(/­/g, '').replace(/\s+/g, ' ').trim();
function text(A, wurzel) {
  const w = A.d.createTreeWalker(wurzel || A.d.body, 4), r = [];
  for (let k = w.nextNode(); k; k = w.nextNode()) { const el = k.parentElement; if (el && sichtbar(el) && !el.closest('script, style, noscript')) r.push(k.nodeValue); }
  return rein(r.join(' '));
}
const ansicht = (A) => A.$('app').getAttribute('data-ansicht');
const pruefungOffen = (A) => sichtbar(A.$('v-briefe')) || sichtbar(A.$('checkBox'));
const taste = (A, id, wert) => { A.$(id).value = wert; A.$(id).dispatchEvent(new A.w.Event('input', { bubbles: true })); };
const treffer = (A, wort) => { taste(A, 'suFeld', wort); return [...A.d.querySelectorAll('#suTreffer [data-ziel]')].map((b) => b.getAttribute('data-ziel')); };
// Lizenz einlesen und Beratungsmodus schalten wie eine Fachkraft
async function lizenz(A, code) { A.$('plCode').value = code; A.klick(A.$('plEinlesen')); await bis(() => A.w.SoloProfi.status().grund !== 'keine' || A.w.SoloProfi.frei(), 2000); await warte(30); }
async function modus(A, an) { if ((A.$('beratungBtn').getAttribute('aria-checked') === 'true') !== an) A.klick(A.$('beratungBtn')); await warte(60); }
const hash = async (A, h) => { A.w.location.hash = '#' + h; await warte(40); };
// Was im deutschen Text eines Schlüssels steht, das Ratsuchende nicht sehen dürfen. „Einspruch“ und „Widerspruch“ nur als Rechtsbehelf
const WORT = /widerspr[uü]ch|einspruch|untätigkeitsklage|rechtsbehelf|überprüfungsantr|\bklage\b|bescheid prüfen|gutachten (prüfen|vergleichen)|brief prüfen|frist merken|\(ausgerechnet\)|bekannt gegeben/i;
const AUSN = /^(st|bw|hilfe\.fach|set\.beratung|pl|az|sl|gs|ms|kc|ip|sb|pf\.tipp|hb|pfl\.text)\./; // nur Fachkräfte bzw. Bereiche, die SoLo nicht ausliefert

(async () => {
  const T = await testLizenzen(), ROH = fs.readFileSync(path.join(__dirname, '..', 'dist', 'solo-start.html'), 'utf8'), HTML = T.html(ROH), { I18N } = ALLE;
  const geladen = (A) => bis(() => A.w.SoloProfi && A.w.SoloProfi.geladen() && A.w.Suche);
  const schluessel = Object.keys(I18N.de).filter((k) => k.indexOf('o.') !== 0 && WORT.test(I18N.de[k]) && !AUSN.test(k));
  check('Liste der verbotenen Texte ist nicht leer', schluessel.length > 60, schluessel.length);

  // Alle Ersatztexte: Rechtlich nötige gibt es in jeder Sprache, reine Umbenennungen nur auf Deutsch; kein Ersatztext enthält selbst ein verbotenes Wort
  const nurDe = Object.keys(JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'src', 'lang', 'ohne-namen', 'de.json'), 'utf8')));
  Object.keys(I18N.de).filter((k) => k.indexOf('o.') === 0).forEach((k) => {
    check('Ersatztext ' + k + ' gehört zu einem Schlüssel', k.slice(2) in I18N.de); check('Ersatztext ' + k + ' ohne verbotenes Wort', !WORT.test(I18N.de[k]), I18N.de[k]);
    if (nurDe.indexOf(k) < 0) B.LANGS.forEach((l) => check(l + ': ' + k + ' übersetzt', !!I18N[l][k] && (l === 'de' || I18N[l][k] !== I18N.de[k])));
    else check(k + ': nur umbenannt, vorher kein verbotenes Wort', !WORT.test(I18N.de[k.slice(2)]), I18N.de[k.slice(2)]);
  });

  // Alles ablaufen, was Ratsuchende erreichen
  async function rundgang(A, wo, l, einfach) {
    const verboten = schluessel.map((k) => [k, rein(String(I18N[l][k] || '').replace(/\s*\([^()]*§[^()]*\)/g, '').split(/\{\w+(?::[^}]*)?\}/).sort((a, b) => b.length - a.length)[0])]).filter((x) => x[1].length >= 9);
    const pruefe = (seite) => { const t = text(A), f = verboten.filter((x) => t.indexOf(x[1]) >= 0).map((x) => x[0]); check(wo + ', ' + l + (einfach ? ' einfach' : '') + ', ' + seite + ': kein verbotener Text', !f.length, f);
      if (l === 'de') { const m = WORT.exec(t); check(wo + (einfach ? ', einfach' : '') + ', ' + seite + ': kein verbotenes Wort', !m, m && t.slice(Math.max(0, m.index - 60), m.index + 60)); } check(wo + ', ' + l + ', ' + seite + ': Prüfung zu', !pruefungOffen(A)); };
    for (const h of ['start', 'briefe', 'scan', 'stelle', 'leistungen', 'pflegestart', 'pflegeinfo', 'einst', 'ordner']) { await hash(A, h); if (h === 'leistungen') A.d.querySelectorAll('#v-leistungen details').forEach((d) => { d.open = true; }); pruefe('#' + h); }
    for (const [id, seite] of [['or-fristliste', 'Termine'], ['or-antraege', 'Meine Anträge']]) {
      await hash(A, 'start'); await hash(A, 'ordner'); const z = A.d.querySelector('#ordner' + (id === 'or-antraege' ? 'Antraege' : 'Fristen')); if (z && !z.hidden) A.klick(z.querySelector('.us-zurueck button, button.us-zurueck, button'));
      check(wo + ', ' + l + ': Zeile ' + id + ' da', !!A.$(id)); A.klick(A.$(id)); await warte(30);
      if (seite === 'Meine Anträge') { A.d.querySelectorAll('#antListe details').forEach((d) => { d.open = true; d.dispatchEvent(new A.w.Event('toggle')); }); A.d.querySelectorAll('#antListe .ant-aendern-btn').forEach((b) => A.klick(b)); await warte(20);
        const br = A.$('antBrief-ggeld'); check(wo + ', ' + l + ': Nachfrage-Brief da, ohne Klage', !!br && /Sachstandsanfrage/.test(br.value) && !/klage|§/i.test(br.value), br && br.value.slice(-300)); check(wo + ', ' + l + ': Knopf Beratungsstelle finden', A.d.querySelectorAll('#antListe .ant-stelle').length === 2); check(wo + ', ' + l + ': drei Schritte', [...A.d.querySelectorAll('#antListe .ant-schritte')].every((o) => o.children.length === 3)); check(wo + ', ' + l + ': kein Stand Widerspruch wählbar', !A.d.querySelector('#antListe input[value="wid"]')); }
      else { check(wo + ', ' + l + ': alle Termine mit Datum', A.d.querySelectorAll('#friListe .fri-e .fri-bis b').length === 6, A.d.querySelectorAll('#friListe .fri-e').length); check(wo + ', ' + l + ': kein Rechenweg', !A.d.querySelector('#friListe .fri-det, #friListe .pill')); check(wo + ', ' + l + ': Datum nur beim eigenen Termin änderbar', [...A.d.querySelectorAll('#friListe .fri-e')].filter((e) => e.querySelectorAll('.btns .btn').length > 1).length === 1); }
      pruefe(seite);
    }
  }
  const gespeichert = (A) => A.w.Antraege.daten().a.kiz;

  // ---------- 1. Ohne Lizenz, alle Sprachen ----------
  for (const l of B.LANGS) {
    const A = starte(HTML, Object.assign({}, DATEN, { 'lotse-lang': l, 'lotse.lang': l })); await geladen(A); await bis(() => A.$('app').getAttribute('lang') === l); await warte(80);
    check(l + ': Sprache an', A.$('app').getAttribute('lang') === l, A.$('app').getAttribute('lang'));
    check(l + ': Kachel Brief weg, Beratungsstelle da', !sichtbar(A.$('goBriefe')) && sichtbar(A.$('goStelle')));
    await rundgang(A, 'ohne Lizenz', l);
    check(l + ': Stand der Beratungsstelle unverändert gespeichert', gespeichert(A).s === 'wid' && gespeichert(A).wid === '2027-01-20', gespeichert(A));
    // jedes Suchwort dieser Sprache und jedes deutsche
    const w = {}; [l, 'de'].forEach((x) => { const o = JSON.parse(fs.readFileSync(path.join(WOERTER, x + '.json'), 'utf8')); Object.values(o).forEach((v) => v.forEach((y) => { w[y] = 1; })); });
    const schlecht = Object.keys(w).filter((x) => treffer(A, x).some((z) => /^(brief|b-.*|p-gutachten)$/.test(z))); check(l + ': kein Suchwort führt zur Prüfung', !schlecht.length, schlecht);
    check(l + ': „Bescheid“ und „Widerspruch“ finden die Beratungsstelle', treffer(A, 'Bescheid')[0] === 'bescheid' && treffer(A, 'Widerspruch')[0] === 'bescheid'); taste(A, 'suFeld', '');
    check(l + ': keine Skriptfehler', !A.errors.length, A.errors); A.w.close();
  }
  // Einfache Sprache
  { const A = starte(HTML, Object.assign({}, DATEN, { 'lotse.einfachSprache': '1' })); await geladen(A); await warte(200); await rundgang(A, 'ohne Lizenz', 'de', true); A.w.close(); }

  // ---------- 2. Alle Türen von innen, je Lage ----------
  const LAGEN = [['ohne Lizenz', async () => {}], ['abgelaufene Lizenz', async (A) => { await lizenz(A, T.abgelaufen); await modus(A, true); }], ['Lizenz, Beratungsmodus aus', async (A) => { await lizenz(A, T.gueltig); await modus(A, false); }],
    ['Ansicht für Ratsuchende', async (A) => { await lizenz(A, T.gueltig); await modus(A, true); A.klick(A.$('rsAnBtn')); await warte(60); const j = [...A.d.querySelectorAll('button')].filter((b) => sichtbar(b) && /trotzdem|weiter|zeigen/i.test(b.textContent) && b.closest('[id*="rs"]'))[0]; if (j && !A.d.documentElement.classList.contains('rs-ansicht')) { A.klick(j); await warte(60); } }]];
  for (const [wo, los] of LAGEN) {
    const A = starte(HTML, DATEN); await geladen(A); await warte(80); await los(A);
    check(wo + ': SoloBeratung.bescheid() falsch', A.w.SoloBeratung.bescheid() === false); if (wo === 'Ansicht für Ratsuchende') check(wo + ': ist an', A.d.documentElement.classList.contains('rs-ansicht'));
    await hash(A, 'start'); A.klick(A.$('goBriefe')); await warte(30); check(wo + ': Klick auf die verborgene Kachel öffnet nichts', !pruefungOffen(A) && ansicht(A) === 'stelle', ansicht(A));
    for (const z of ['brief', 'b-jc', 'b-sa', 'b-wg', 'b-fk', 'b-pk', 'b-vm', 'b-ab', 'b-an', 'b-af', 'p-gutachten']) { check(wo + ': Suche erlaubt ' + z + ' nicht', !A.w.Suche.erlaubt(z)); A.w.Suche.gehe(z); await warte(10); check(wo + ': Ziel ' + z + ' öffnet keine Prüfung', !pruefungOffen(A)); }
    await rundgang(A, wo, 'de'); check(wo + ': keine Skriptfehler', !A.errors.length, A.errors); A.w.close();
  }

  // ---------- 3. Unverändertes „Stand ändern“ behält den Stand der Beratungsstelle; bekommenes Schreiben bleibt lesbar ----------
  {
    const A = starte(HTML, DATEN); await geladen(A); await warte(80); await hash(A, 'ordner'); check('Zeile Schreiben da', !!A.$('or-schreiben') && /Gespeicherte Schreiben/.test(rein(A.$('or-schreiben').textContent)), A.$('or-schreiben') && A.$('or-schreiben').textContent);
    A.klick(A.$('or-schreiben')); await warte(40); check('Schreiben lesbar, Titel neutral', /Testschreiben/.test(text(A)) && /Schreiben zum Bescheid: Wohngeld/.test(text(A)) && !WORT.test(text(A)), text(A).slice(0, 300)); A.w.close();
    const C = starte(HTML, DATEN); await geladen(C); await warte(80); await hash(C, 'ordner'); C.klick(C.$('or-antraege')); await warte(30); C.klick(C.d.querySelector('#ant-kiz .ant-aendern-btn')); await warte(20);
    C.d.querySelector('#ant-kiz form.ant-form').dispatchEvent(new C.w.Event('submit', { bubbles: true, cancelable: true })); await warte(30); check('ohne Änderung gespeichert: Stand Widerspruch bleibt', gespeichert(C).s === 'wid', gespeichert(C));
    check('laufender Widerspruch: „Das läuft schon“ statt „Geh bald“', /Das läuft schon/.test(C.d.querySelector('#ant-kiz .ant-beratung').textContent) && /Geh mit dem Bescheid/.test(C.d.querySelector('#ant-wohngeld .ant-beratung').textContent));
    C.klick(C.d.querySelector('#ant-kiz .ant-aendern-btn')); await warte(20); C.d.querySelector('#antDatum-kiz').value = '2027-01-07';
    C.d.querySelector('#ant-kiz form.ant-form').dispatchEvent(new C.w.Event('submit', { bubbles: true, cancelable: true })); await warte(30); const ck = gespeichert(C); check('nur Bescheid-Datum geändert: Stand Widerspruch bleibt', ck.s === 'wid' && ck.bescheid === '2027-01-07' && ck.wid === '2027-01-20', ck);
    { const G = starte(HTML, Object.assign({}, DATEN, { 'lotse.antraege': JSON.stringify({ v: 1, a: { kiz: { s: 'wid', ab: '2026-10-01', bescheid: '2027-02-05', wid: '2027-01-20' } } }) })); await geladen(G); await warte(80); await hash(G, 'ordner'); G.klick(G.$('or-antraege')); await warte(30); const q = G.d.querySelector('#ant-kiz .ant-beratung'); check('schon so gespeichert (Bescheid nach dem Widerspruch): Hinweis auf Fristen', !!q && !/Das läuft schon/.test(q.textContent), q && q.textContent); G.w.close(); }
    // Kette Widerspruch → späterer Bescheid (Prüfer 30.12.2026): ein neuer Bescheid hat wieder eigene Fristen, „Das läuft schon“ darf das nicht verdecken
    C.klick(C.d.querySelector('#ant-kiz .ant-aendern-btn')); await warte(20); C.d.querySelector('#antDatum-kiz').value = '2027-02-05'; C.d.querySelector('#ant-kiz form.ant-form').dispatchEvent(new C.w.Event('submit', { bubbles: true, cancelable: true })); await warte(30);
    const nb = gespeichert(C), kz = C.d.querySelector('#ant-kiz .ant-beratung'); check('späterer Bescheid nach dem Widerspruch: neuer Bescheid statt „läuft schon“', nb.s === 'bescheid' && nb.bescheid === '2027-02-05' && !!kz && /Geh mit dem Bescheid/.test(kz.textContent) && !/Das läuft schon/.test(kz.textContent), [nb, kz && kz.textContent]); C.w.close();
    // Gespeichertes Datum zeigen, nie selbst rechnen; ohne gespeichertes Datum „offen“ (Prüfer 29.12.2026)
    const F1 = starte(HTML, Object.assign({}, DATEN, { 'lotse.fristliste': JSON.stringify({ v: 1, e: [{ id: 'g1', art: 'wid', stelle: 'jc', basis: { datum: '2027-02-05' }, bis: '2027-03-03', wort: 'gerechnet', neu: 2 }, { id: 'g2', art: 'wid', stelle: 'wg', basis: { zugang: '2027-02-08' }, neu: 1 }] }) })); await geladen(F1); await warte(80); await hash(F1, 'ordner'); F1.klick(F1.$('or-fristliste')); await warte(30);
    check('Termin: gespeichertes Datum unverändert', /03\.03\.2027/.test(F1.$('fri-g1').textContent), F1.$('fri-g1').textContent); check('Termin ohne gespeichertes Datum: nichts gerechnet', !/\d\d\.\d\d\.2027/.test(F1.$('fri-g2').textContent), F1.$('fri-g2').textContent);
    check('Termin: keine falsche Herkunft', !/Beratungsstelle eingetragen/.test(F1.$('fri-g1').textContent) && /prüft SoLo nicht/.test(F1.$('fri-g1').textContent)); F1.w.close();
  }

  // ---------- 4. Pflege-Einschätzung: kein Gutachten-Vergleich, Höherstufung über den Pflegeantrag ohne Schreiben mit Begründung; Beratungsstelle finden ----------
  {
    const A = starte(HTML, DATEN); await geladen(A); await warte(80); const pa = A.$('pflegeAssist'), titel = () => (A.$('pa-q') || {}).textContent || '';
    A.klick(A.$('goPflege')); A.klick(A.$('pu-schaetzen'));
    for (let i = 0; i < 150 && !/^Wahrscheinlich/.test(titel()); i++) {
      const weiter = () => A.klick([...pa.querySelectorAll('button')].find((b) => /Weiter/.test(b.textContent))), inp = A.$('pa-jahre'); if (inp) { inp.value = '84'; weiter(); continue; }
      if (pa.querySelector('[data-m5]')) { A.klick(pa.querySelector('[data-m5="5.1"]')); weiter(); continue; } const k = [...pa.querySelectorAll('.es-wahl .es-btn')]; A.klick(/^Ja$/.test((k[0] || {}).textContent || '') ? k[0] : k[k.length - 1]);
    }
    check('Pflege: Ergebnis erreicht', /^Wahrscheinlich/.test(titel()), titel()); check('Pflege: Kacheln ohne Gutachten', !pa.querySelector('.pa-k-gutachten') && !!pa.querySelector('.pa-k-antrag') && !WORT.test(text(A, pa)), text(A, pa).slice(0, 300)); A.w.close();
    // Pflegegrad 1 ist da, die Einschätzung liegt höher: „Höherstufung beantragen“ öffnet den Antrag, nicht die Prüfung
    const st = JSON.parse(DATEN['lotse.state']); st.s.pflegegrad = '1'; const C = starte(HTML, Object.assign({}, DATEN, { 'lotse.pflegecheck': A.mem['lotse.pflegecheck'], 'lotse.state': JSON.stringify(st) })); await geladen(C); await warte(80);
    let auf = ''; const echt = C.w.AntragswegApp.oeffnen; C.w.AntragswegApp.oeffnen = function (id) { auf = id; return echt.apply(this, arguments); }; const cp = C.$('pflegeAssist');
    C.klick(C.$('goPflege')); C.klick(C.$('pu-schaetzen')); await warte(30); const erg = [...cp.querySelectorAll('button')].find((b) => /Ergebnis/.test(b.textContent)); if (erg && !/^Wahrscheinlich/.test((C.$('pa-q') || {}).textContent || '')) { C.klick(erg); await warte(30); }
    const kachel = cp.querySelector('.pa-k-antrag'); check('Pflege: Kachel Höherstufung ohne „mit deinen Antworten“', !!kachel && /Antrag an die Pflegekasse/.test(rein(kachel.textContent)), kachel && kachel.textContent); C.klick(kachel); await warte(60); check('Pflege: Höherstufung öffnet den Pflegeantrag', auf === 'pflege' && !pruefungOffen(C), auf); C.w.close();
    // Seite „Beratungsstelle finden“: von der Startseite, mit und ohne Postleitzahl; die Eingabe ändert den Check nicht
    const D = starte(HTML, DATEN); await geladen(D); await warte(80); D.klick(D.$('goStelle')); await warte(20); check('Beratungsstelle: Seite offen, Postleitzahl aus dem Check', ansicht(D) === 'stelle' && D.$('stellePlz').value === '91054', D.$('stellePlz').value);
    check('Beratungsstelle: Liste, Sozialberatung zuerst und offen', D.$('stelleListe').querySelectorAll('details').length === 4 && D.$('stelleListe').querySelector('details').open); taste(D, 'stellePlz', '90402'); const by = D.$('stelleListe').querySelectorAll('.bst-stelle').length; taste(D, 'stellePlz', '10115'); check('Beratungsstelle: Bayern mit Stellen, Berlin nur Suche', by > 0 && !D.$('stelleListe').querySelector('.bst-stelle'), by);
    await warte(400); check('Beratungsstelle: Check unverändert', !/10115|90402/.test(JSON.stringify(D.mem))); D.klick(D.d.querySelector('#v-stelle [data-nav-zurueck]')); await warte(40); check('Beratungsstelle: Zurück zur Startseite', ansicht(D) === 'start', ansicht(D)); check('Pflege/Beratungsstelle: keine Skriptfehler', !A.errors.length && !C.errors.length && !D.errors.length, [A.errors, C.errors, D.errors]); D.w.close();
  }

  // ---------- 5. Gegenprobe: mit Lizenz und Beratungsmodus alles da, beim Ausschalten zu ----------
  {
    const A = starte(HTML, DATEN); await geladen(A); await warte(80); await lizenz(A, T.gueltig); await modus(A, true); check('Gegenprobe: Prüfung frei', A.w.SoloBeratung.bescheid() === true);
    check('Gegenprobe: Suche findet die Prüfung, nicht die Ersatzseite', treffer(A, 'Bescheid')[0] === 'brief' && treffer(A, 'Bescheid').indexOf('bescheid') < 0, treffer(A, 'Bescheid')); taste(A, 'suFeld', '');
    await hash(A, 'ordner'); check('Gegenprobe: Fristen heißen Fristen', /Fristen/.test(A.$('or-fristliste') ? A.$('or-fristliste').textContent : ''), A.$('or-fristliste') && A.$('or-fristliste').textContent);
    A.klick(A.$('or-antraege')); await warte(30); check('Gegenprobe: vier Schritte, Bescheid prüfen, Frist merken', A.d.querySelector('#ant-wohngeld .ant-schritte').children.length === 4 && !!A.d.querySelector('#ant-wohngeld .ant-bescheid') && !!A.d.querySelector('#ant-wohngeld .fri-merken-btn'));
    A.klick(A.d.querySelector('#ant-wohngeld .ant-bescheid')); await warte(40); check('Gegenprobe: Prüfung öffnet sich', pruefungOffen(A) && ansicht(A) === 'briefe', ansicht(A));
    await modus(A, false); check('Beratungsmodus aus: offene Prüfung zu', !pruefungOffen(A) && ansicht(A) !== 'briefe', ansicht(A)); check('Beratungsmodus aus: Kachel Beratungsstelle', !A.$('goStelle').hidden && A.$('goBriefe').hidden);
    check('Gegenprobe: keine Skriptfehler', !A.errors.length, A.errors); A.w.close();
  }
  console.log(fehler ? fehler + ' von ' + n + ' Prüfungen fehlgeschlagen' : 'Ohne Bescheid-Prüfung [ohne-bescheid]: alle ' + n + ' Prüfungen bestanden'); process.exit(fehler ? 1 : 0);
})().catch((e) => { console.log('FAIL [ohne-bescheid] ' + (e && e.stack || e)); process.exit(1); });
