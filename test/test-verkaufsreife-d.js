// Auftrag D (05.12.2026): offene Funde der Verkaufsreife-Prüfung „SoLo Pflege & Rente“ und offene Einzelpunkte. Gebaute App im Speicher (JSDOM).
// 1. Pflege-App: die drei Zusatzfragen (Heim, Erwerbsminderung auf Dauer, Alter des Partners) auch im Formular „Alles auf einer Seite“
// 2. Pflege-App: „Ihre Angaben“-Kurzfassung mit Beschriftungen („Geburtsjahr: 1950“)
// 3. Pflege-App: Brief → Pflegekasse → Werte eingeben unter 250 Wörtern; kein „null“ im Text (beide Apps)
// 4. Brief (beide Apps): telefonische Begutachtung (§ 142a SGB XI), Medicproof (§ 23 Abs. 6 SGB XI), Einspruchsentscheidung der Familienkasse
//    (§ 348 Nr. 1 AO, § 47 FGO), 4.5.16 nicht gelesen (Anlage 2 zu § 15 SGB XI)
// 5. Pflege-App: SoLo-Datei (.solo) öffnet sauber, Angaben ohne Gegenstück werden nicht übernommen und genannt
// 6. Pflege-App: „Mit Claude auswerten“ nirgends sichtbar; kein Vorlesen auf der Brief-Seite (entfernt 08.12.2026)
// Erfundene Briefe: test/erweiterungen/muster/pflege-rot/ (P4, P5, K1, G2). Aufruf: node test/test-verkaufsreife-d.js
'use strict';
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');
const { webcrypto } = require('crypto');
const { render } = require('../scripts/build.js');
const W = require('../src/weitergabe.js');
const S = require('../tools/sie-schluessel.js');

const rot = (name) => fs.readFileSync(path.join(__dirname, 'erweiterungen', 'muster', 'pflege-rot', name), 'utf8');
let n = 0, f = 0;
const ok = (name, c, info) => { n++; if (!c) { f++; console.log('FEHLER', name, info !== undefined ? JSON.stringify(info).slice(0, 600) : ''); } };
const warte = (ms) => new Promise((r) => setTimeout(r, ms || 5));
const bis = async (fn, ms = 4000) => { const t0 = Date.now(); while (!fn()) { if (Date.now() - t0 > ms) return false; await warte(25); } return true; };
class FakeFile { constructor(parts, name, o) { this.parts = parts; this.name = name; this.type = (o && o.type) || ''; this.size = parts.join('').length; } text() { return Promise.resolve(this.parts.join('')); } }
const HTML = {};
const html = (variante, umfang) => { const k = variante + (umfang || ''); if (!HTML[k]) HTML[k] = render({ variante, umfang }).html; return HTML[k]; };

// Feste Uhr: Die Briefe sind vom November 2026. Ab 31.12.2026 waren ihre Fristen vorbei und der Test rot
const UHR = new Date('2026-12-10T10:00:00').getTime(), ZEIT = '<script>(function(){var D=window.Date;class N extends D{constructor(){if(arguments.length)super(...arguments);else super(' + UHR + ');}static now(){return ' + UHR + ';}}window.Date=N;})()</script>';
function app(h, opt) {
  const o = opt || {}, errors = [], mem = Object.assign({ 'lotse.ack': '1' }, o.store || {});
  const dom = new JSDOM('<!doctype html><html><head><meta charset="utf-8"></head><body>' + ZEIT + h + '</body></html>', {
    runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://solo.test/#start',
    beforeParse(w) {
      w.__SOLO_TEST__ = true; w.HTMLElement.prototype.scrollIntoView = function () {}; w.scrollTo = function () {}; w.confirm = () => true; w.print = function () {};
      Object.defineProperty(w, 'crypto', { value: webcrypto, configurable: true });
      w.CompressionStream = globalThis.CompressionStream; w.DecompressionStream = globalThis.DecompressionStream; w.TextEncoder = globalThis.TextEncoder; w.TextDecoder = globalThis.TextDecoder; w.File = FakeFile;
      Object.defineProperty(w, 'localStorage', { value: { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; } }, configurable: true });
      Object.defineProperty(w.navigator, 'languages', { value: ['de-DE', 'de'], configurable: true });
      if (o.claude) w.claude = { use: () => Promise.resolve({ limits: () => Promise.resolve({ images: 1 }) }) };
      w.addEventListener('error', (e) => errors.push(String(e.error || e.message)));
    }
  });
  const w = dom.window, d = w.document, $ = (id) => d.getElementById(id);
  const klick = (el) => el && el.dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  const aendern = (el, v) => { el.value = v; el.dispatchEvent(new w.Event('change', { bubbles: true })); };
  async function brief(text, kachel) {
    if ($('v-briefe').hidden) { klick(d.querySelector('#appnav button[data-ansicht="start"]')); await warte(); klick($('goBriefe')); await warte(); }
    if ($('briefKacheln').hidden) { klick($('briefZurueck')); await warte(); }
    if ($('v-briefe').hidden) { klick(d.querySelector('#appnav button[data-ansicht="start"]')); await warte(); klick($('goBriefe')); await warte(); }
    if (kachel && $('brief-' + kachel)) klick($('brief-' + kachel));
    await warte();
    klick($('elPaste')); $('elText').value = text; klick($('elLesen')); await warte(10);
    const vs = $('elVs').textContent.replace(/\s+/g, ' ');
    klick($('elJa')); await warte(10);
    return vs;
  }
  const datumOk = async () => { for (let i = 0; i < 4; i++) { await warte(10); d.querySelectorAll('.pp-datum-ok').forEach((x) => { if (!x.closest('[hidden]') && x.isConnected) klick(x); }); } await warte(10); };
  // sichtbarer Text (ohne verborgene Teile, Textfelder, Auswahllisten und zugeklappte Inhalte)
  const sichtbar = (el) => { for (let e = el; e && e !== d.body; e = e.parentElement) { if (e.hidden || /^(OPTION|SCRIPT|STYLE|TEXTAREA)$/.test(e.tagName) || e.classList.contains('var-aus')) return false; if (e.parentElement && e.parentElement.tagName === 'DETAILS' && !e.parentElement.open && e.tagName !== 'SUMMARY') return false; } return true; };
  const text = (wurzel) => { const out = [], tw = d.createTreeWalker(wurzel || $('v-briefe'), 4); for (let t = tw.nextNode(); t; t = tw.nextNode()) { if (!sichtbar(t.parentElement)) continue; const s = t.nodeValue.replace(/\s+/g, ' ').trim(); if (s) out.push(s); } return out.join(' | '); };
  return { w, d, $, klick, aendern, brief, datumOk, text, errors, mem };
}
const woerter = (s) => s.split(/\s+/).filter((x) => /[\p{L}\p{N}]/u.test(x)).length;

(async () => {
  // ---------- 1. Formular „Alles auf einer Seite“ (Pflege-App) ----------
  {
    const a = app(html('pflege')); await warte(60);
    const { $, w, aendern } = a, T = (x) => '[d-formular] ' + x;
    w.Schritte.wegLaden('alles', false); await warte(20);
    ok(T('drei Auswahlfelder im Formular'), !!$('pflegeOrt') && !!$('emDauer') && !!$('paarAlter'));
    ok(T('Felder stehen direkt nach Pflegegrad, Erwerbsminderung, Geburtsjahr'), $('pflegegrad').closest('.field').nextElementSibling === $('pflegeOrtFeld') && $('emStd').closest('.field').nextElementSibling === $('emDauerFeld') && $('gebJahr').closest('.field').nextElementSibling === $('paarAlterFeld'));
    ok(T('ohne passende Angaben verborgen'), $('pflegeOrtFeld').hidden && $('emDauerFeld').hidden && $('paarAlterFeld').hidden);
    w.__solo.set({ gebJahr: 1950, ek1Art: 'rente', ek1Brutto: 1000, ek1Netto: 880, miete: 520, heizkosten: 80, mietstufe: '4', vermoegen: 0, bundesland: 'BY', pflegegrad: '3' }); await warte(30);
    ok(T('mit Pflegegrad: Frage „Wo lebt die Person?“ sichtbar, Antworten in Sie-Form'), !$('pflegeOrtFeld').hidden && /Wo lebt die Person mit Pflegegrad\?/.test($('pflegeOrtFeld').textContent) && [...$('pflegeOrt').options].map((x) => x.value).join() === ',zuhause,heim');
    ok(T('vor der Wahl: Pflegegeld „wahrscheinlich“'), w.__solo.eval().results.find((r) => r.id === 'pflege').level === 'ja');
    aendern($('pflegeOrt'), 'heim'); await warte(30);
    const pf = w.__solo.eval().results.find((r) => r.id === 'pflege');
    ok(T('[d-heim-formular] „Dauerhaft im Pflegeheim“ im Formular: Pflegegeld nicht „wahrscheinlich“'), w.__solo.state().pflegeOrt === 'heim' && pf.level === 'nein' && pf.tx[0][0] === 'pflege.heim', [w.__solo.state().pflegeOrt, pf.level]);
    ok(T('Karte im Formular-Ergebnis nicht „Wahrscheinlich“'), !a.d.querySelector('#cards article[data-id="pflege"] .pill.ja'));
    aendern($('pflegegrad'), ''); await warte(30);
    ok(T('Pflegegrad weg: Frage verborgen, Antwort gelöscht'), $('pflegeOrtFeld').hidden && !w.__solo.state().pflegeOrt);
    w.__solo.set({ gebJahr: 1975, ek1Art: 'rente', ek1Brutto: 800, ek1Netto: 704, miete: 430, mietstufe: '3', vermoegen: 0, emStd: 'unter3', em5: true }); await warte(30);
    ok(T('volle Erwerbsminderung: Frage „auf Dauer?“ sichtbar'), !$('emDauerFeld').hidden && [...$('emDauer').options].map((x) => x.value).join() === ',ja,nein,weiss');
    aendern($('emDauer'), 'nein'); await warte(30);
    ok(T('[d-emdauer-formular] „auf Zeit“ im Formular: keine Grundsicherung bei Erwerbsminderung'), w.__solo.eval().results.find((r) => r.id === 'gsa').tx[0][0] === 'gsa.emBefristet');
    w.__solo.set({ adults: 2, gebJahr: 1956, ek1Art: 'rente', ek1Brutto: 1000, ek1Netto: 880, ek2Art: 'ohne', miete: 600, mietstufe: '3', vermoegen: 0 }); await warte(30);
    ok(T('Paar im Rentenalter: Frage „beide im Rentenalter?“ sichtbar'), !$('paarAlterFeld').hidden);
    aendern($('paarAlter'), 'nein'); await warte(30);
    ok(T('[d-paar-formular] „eine Person jünger“ im Formular: Grundsicherung höchstens „möglich“'), w.__solo.eval().results.find((r) => r.id === 'gsa').level === 'vielleicht');
    w.__solo.lang('en'); await warte(30);
    ok(T('Sprachwechsel: Frage und Antworten übersetzt'), /Where does the person/.test($('pflegeOrtFeld').textContent) && /beide|both/i.test([...$('paarAlter').options].map((x) => x.textContent).join(' ')) && !/Haben Sie beide/.test($('paarAlterFeld').textContent));
    ok(T('ohne Skriptfehler'), !a.errors.length, a.errors);
    const s = app(html('solo')); await warte(60);
    ok('[d-formular] SoLo: keine Zusatzfelder im Formular', !s.$('pflegeOrt') && !s.$('emDauer') && !s.$('paarAlter') && !s.errors.length, s.errors);
  }

  // ---------- 2. „Ihre Angaben“ mit Beschriftungen ----------
  {
    const a = app(html('pflege')); await warte(60);
    const { $, w, d } = a, T = (x) => '[d-angaben] ' + x;
    w.__solo.set({ gebJahr: 1952, ek1Art: 'rente', ek1Brutto: 980, ek1Netto: 870, miete: 480, heizkosten: 70, plz: '91207', plzOrt: 'ja', mietstufe: '3', vermoegen: 2000 });
    a.klick($('goSelbst')); await warte(20); a.klick($('sen-selbst-check')); await warte(20); const st = d.querySelector('.sen-start'); if (st) a.klick(st); await warte(20);
    w.Schritte.laden({ pos: 'uebersicht', ja: w.Schritte.FRAGEN.map((x) => x.id) }); w.Schritte.wegLaden('schritt', false); await warte(30);
    await bis(() => $('schritte').querySelector('.sf-ueb-kurz'));
    const kurz = ($('schritte').querySelector('.sf-ueb-kurz') || {}).textContent || '';
    ok(T('Geburtsjahr, Betrag, Miete, Erspartes mit Beschriftung'), /Geburtsjahr: 1952/.test(kurz) && /Betrag: 870/.test(kurz) && /Miete: 480/.test(kurz) && /Erspartes: 2\.000/.test(kurz), kurz);
    ok(T('keine nackte Jahreszahl und kein Platzhalter'), !/(^|[:·]\s*)1952\b(?!\s*€)/.test(kurz.replace('Geburtsjahr: 1952', '')) && !/sux\.kl\./.test(kurz), kurz);
    const sicht = [...$('schritte').childNodes].filter((x) => !(x.nodeType === 1 && x.matches('details.sf-ueb-alle, .sf-leiste-zu, #sfLeiste'))).map((x) => x.textContent).join(' ');
    ok(T('Kurzfassung bleibt kurz (unter 100 Wörtern)'), woerter(sicht) < 100, woerter(sicht));
    ok(T('Sie-Form, kein Du'), !S.hatDu(kurz), kurz);
    w.__solo.lang('fa'); await warte(40);
    const fa = ($('schritte').querySelector('.sf-ueb-kurz') || {}).textContent || '';
    ok(T('Persisch: Beschriftung übersetzt'), /سال تولد/.test(fa), fa);
  }

  // ---------- 3. Brief → Pflegekasse → Werte eingeben: kurz, kein „null“ ----------
  for (const [name, v, u] of [['SoLo Start', 'solo', 'start']]) {
    const a = app(html(v, u)); await warte(60);
    const { $ } = a, T = (x) => '[d-pk-seite] ' + name + ': ' + x;
    a.klick($('goBriefe')); await warte(); a.klick($('brief-pk')); await warte(); a.klick($('elSelbst')); await warte(30);
    const t = a.text();
    ok(T('kein „null“ im sichtbaren Text'), !/(^|\s|\|)null(\s|\||$)/.test(t), t.slice(0, 300));
    if (v === 'pflege') {
      ok(T('[d-pk-kurz] unter 250 Wörtern (vorher 559)'), woerter(t) < 250, woerter(t));
      ok(T('Schreiben vorbereiten zum Aufklappen, Hinweis auf die eigene Einschätzung sichtbar'), !!$('pf-wid-mehr') && !$('pf-wid-mehr').open && /Noch keine eigene Einschätzung/.test(t) && !/Ihre Angaben für das Schreiben/.test(t));
      ok(T('Felder für das Schreiben bleiben erreichbar'), !!$('pf-wid-mehr').querySelector('#pf-wid-mach') && !!$('pf-wid-mehr').querySelector('#pf-art-w'));
    }
    ok(T('ohne Skriptfehler'), !a.errors.length, a.errors);
  }

  // ---------- 4. Brief: Telefon, Medicproof, Einspruchsentscheidung, 4.5.16 ----------
  for (const [name, v, u] of [['SoLo Start', 'solo', 'start']]) {
    const sie = v === 'pflege', T = (x) => '[d-brief] ' + name + ': ' + x;
    {
      const a = app(html(v, u)); await warte(60);
      const vs = await a.brief(rot('P4-md-telefon.txt'), null);
      const erg = a.$('elErg').textContent, t = a.text();
      ok(T('[d-telefon] Telefon-Begutachtung: Vorschlag „Einladung zu einem Termin“, Termin am 09.12.2026'), /Einladung zu einem Termin/.test(vs) && /Termin am 09\.12\.2026/.test(erg), [vs.slice(-120), erg.slice(0, 120)]);
      ok(T('[d-telefon] Hinweise für das Telefon, Besuch zu Hause auf Wunsch (§ 142a Abs. 4 SGB XI)'), !!a.d.querySelector('#elErg .pp-pk-telefon') && /am Telefon/.test(erg) && /Besuch zu Hause/.test(erg) && /§ 142a Abs\. 4 SGB XI/.test(erg) && !/Am Termin zu Hause sein/.test(erg), erg.slice(0, 600));
      ok(T('[d-telefon] keine Widerspruchsfrist, kein Ergebnis-Block'), !/Widerspruch bis|Klage bis|von 100 Punkten/.test(t) && /noch kein Bescheid/.test(erg));
      if (sie) ok(T('Telefon-Hinweise ohne Du'), !S.hatDu(a.d.querySelector('#elErg .pp-pk-termin').textContent));
      ok(T('ohne Skriptfehler (Telefon)'), !a.errors.length, a.errors);
    }
    {
      const a = app(html(v, u)); await warte(60);
      await a.brief(rot('P5-medicproof-termin.txt'), null);
      const erg = a.$('elErg').textContent;
      ok(T('[d-medicproof] Medicproof: Hinweis private Pflegeversicherung, kein § 18a SGB XI, keine Pflegekasse als Entscheider'), !!a.d.querySelector('#elErg .pp-pk-privat') && /Medicproof/.test(erg) && /Versicherungsunternehmen/.test(erg) && !/§ 18a/.test(erg) && !/entscheidet die Pflegekasse/.test(erg), erg.slice(0, 700));
      ok(T('[d-medicproof] Hausbesuch: Hinweise für den Besuch, nicht für das Telefon'), /Am Termin zu Hause sein/.test(erg) && !a.d.querySelector('#elErg .pp-pk-telefon'));
      ok(T('ohne Skriptfehler (Medicproof)'), !a.errors.length, a.errors);
    }
    {
      const a = app(html(v, u)); await warte(60);
      const vs = await a.brief(rot('K1-fk-einspruchsentscheidung.txt'), null);
      await a.datumOk();
      const erg = a.$('elErg').textContent, t = a.text();
      ok(T('[d-esb] Einspruchsentscheidung erkannt (Familienkasse)'), /Familienkasse|Kindergeld/.test(vs), vs.slice(-160));
      ok(T('[d-esb] Erklärung: kein neuer Einspruch, nur Klage beim Finanzgericht'), /Einspruchsentscheidung/.test(erg) && /Finanzgericht/.test(erg) && /§ 47 FGO/.test(erg) && !/heißt das hier Einspruch, nicht Widerspruch/.test(erg), erg.slice(0, 500));
      ok(T('[d-esb] nach bestätigtem Datum „Klage bis …“, nie „Einspruch bis …“'), /Klage bis \d{2}\.\d{2}\.\d{4}/.test(t) && !/Einspruch bis/.test(t) && !!a.d.querySelector('#elErg .pp-esb'), t.slice(0, 800));
      if (sie) ok(T('Einspruchsentscheidung ohne Du'), !S.hatDu(a.$('elErg').textContent), a.$('elErg').textContent.slice(0, 300));
      ok(T('ohne Skriptfehler (Einspruchsentscheidung)'), !a.errors.length, a.errors);
    }
    {
      // Gelber Fund Opus 07.12.2026: Brief der privaten Pflegeversicherung, der auf „Anderer Brief“ landet → Hinweis trotzdem, keine Jahresfrist
      const a = app(html(v, u)); await warte(60);
      await a.brief('Musterversicherung a.G.\nIhre Pflegeversicherung, Tarif PVN\n\nSehr geehrter Herr Muster,\ndas Gutachten der Medicproof GmbH hat ergeben, dass die Voraussetzungen für einen höheren Pflegegrad nicht vorliegen.\n', null);
      await a.datumOk();
      const erg = a.$('elErg').textContent;
      ok(T('[d-pv-andere] private Pflegeversicherung ohne Kachel: Hinweis „kein Widerspruch mit gesetzlicher Frist“, kein Jahresfrist-Hinweis'), /keinen Widerspruch mit gesetzlicher Frist/.test(erg) && !/ein Jahr \(§ 66|Rechtsbehelfsbelehrung gefunden/.test(erg), erg.slice(0, 500));
      if (sie) ok(T('[d-pv-andere] Sie-Form'), !S.hatDu(a.d.querySelector('#elErg .pp-pv').textContent));
      ok(T('ohne Skriptfehler (private PV, anderer Brief)'), !a.errors.length, a.errors);
    }
    {
      // Prüfung Opus 10.12.2026: Grundsicherungs-Bescheid, der nur Beiträge zur privaten Pflegeversicherung nennt → Monatsfrist bleibt, kein PV-Hinweis
      const a = app(html(v, u)); await warte(60);
      await a.brief('Landratsamt Musterkreis, Sozialamt\nBescheid über Grundsicherung im Alter und bei Erwerbsminderung\nDatum: 01.12.2026\nBei Ihrem Bedarf berücksichtigen wir Beiträge zur privaten Pflegeversicherung in Höhe von 30,00 Euro.\nRechtsbehelfsbelehrung\nGegen diesen Bescheid kann innerhalb eines Monats nach Bekanntgabe Widerspruch erhoben werden.\n', null);
      await a.datumOk();
      const erg = a.$('elErg').textContent;
      ok(T('[d-pv-amt] Behördenbescheid mit Beitrag private PV: kein PV-Hinweis'), !/keinen Widerspruch mit gesetzlicher Frist/.test(erg), erg.slice(0, 500));
      ok(T('ohne Skriptfehler (Behördenbescheid mit privater PV)'), !a.errors.length, a.errors);
    }
    {
      // Unabhängige Prüfung PR #300, Punkt 1: Hausbesuch mit angekündigtem Anruf ist keine Begutachtung am Telefon
      const BL = require('../erweiterungen/brief-lesen.js');
      const haus = 'Medizinischer Dienst Musterland\nIhre Pflegekasse hat uns mit der Begutachtung beauftragt.\nUnser Gutachter besucht Sie am 12.12.2026 um 10:00 Uhr in Ihrer Wohnung.\n';
      for (const satz of ['Die Gutachterin wird Sie am Vortag anrufen, um den Termin zu bestätigen.', 'Unsere Gutachterin ruft Sie kurz vorher an.', 'Wir werden Sie gegebenenfalls vorab anrufen.']) {
        ok(T('[d-telefon-nein] Hausbesuch mit „' + satz.slice(0, 30) + '…“: keine Telefon-Begutachtung'), BL.begutachtung(haus + satz) && !BL.telefonisch(haus + satz));
      }
      // Fund 07.12.2026: Anruf mit Zeitfenster ist die Telefon-Begutachtung, auch wenn „zu Hause gut erreichbar“ dabei steht
      const tel = 'Medizinischer Dienst Musterland\nEinladung zur Pflegebegutachtung\nIhre Pflegekasse hat uns mit der Begutachtung beauftragt. Die Gutachterin wird Sie am 15.12.2026 zwischen 9 und 11 Uhr telefonisch anrufen. Bitte sorgen Sie dafür, dass Sie zu Hause gut erreichbar sind.\n';
      ok(T('[d-telefon-fenster] „zwischen 9 und 11 Uhr telefonisch anrufen“ = Telefon-Begutachtung'), BL.begutachtung(tel) && BL.telefonisch(tel));
      const hausTel = haus.replace('um 10:00 Uhr', 'zwischen 9 und 11 Uhr') + 'Die Gutachterin wird Sie vorher telefonisch anrufen, um den Termin zu bestätigen.';
      ok(T('[d-telefon-fenster] Hausbesuch mit „vorher telefonisch anrufen … Termin bestätigen“ bleibt Hausbesuch'), BL.begutachtung(hausTel) && !BL.telefonisch(hausTel));
      const a = app(html(v, u)); await warte(60);
      await a.brief(haus + 'Die Gutachterin wird Sie am Vortag anrufen, um den Termin zu bestätigen.', null);
      const erg = a.$('elErg').textContent;
      ok(T('[d-telefon-nein] Oberfläche: Hinweise für den Hausbesuch („Am Termin zu Hause sein“)'), /Am Termin zu Hause sein/.test(erg) && !a.d.querySelector('#elErg .pp-pk-telefon'), erg.slice(0, 300));
      const b = app(html(v, u)); await warte(60);
      await b.brief(rot('P4-md-telefon.txt'), null);
      ok(T('[d-telefon] Telefon-Hinweis nennt § 66 SGB I und die Ausschlüsse nach § 142a Abs. 2 SGB XI, nicht § 18a'), /§ 66 SGB I/.test(b.$('elErg').textContent) && /§ 142a Abs\. 2 SGB XI/.test(b.$('elErg').textContent) && /kein Pflegegrad festgestellt/.test(b.$('elErg').textContent) && !/§ 18a/.test(b.$('elErg').textContent));
    }
    {
      // Unabhängige Prüfung PR #300, Punkt 2: private Pflegeversicherung – kein Verwaltungsakt, keine Widerspruchsfrist (§ 54 Abs. 5 SGG)
      const a = app(html(v, u)); await warte(60);
      await a.brief(rot('P7-ppv-mitteilung.txt'), null);
      await a.datumOk();
      const t1 = a.text();
      ok(T('[d-ppv] Mitteilung der privaten Pflegeversicherung: kein „Widerspruch bis …“, Hinweis ohne gesetzliche Frist'), !/Widerspruch bis|Klage bis/.test(t1) && /keinen Widerspruch mit gesetzlicher Frist/.test(t1) && /Sozialgericht/.test(t1), t1.slice(0, 600));
      ok(T('[d-ppv] kein „Frist merken“ oben'), !a.d.querySelector('#elErg .frist-merken, #elErg [data-frist-merken]') && !/Frist merken/.test(a.$('elErg').textContent));
      a.$('pf-datum').value = '2026-01-10'; a.$('pf-datum').dispatchEvent(new a.w.Event('input', { bubbles: true })); a.$('pf-datum').dispatchEvent(new a.w.Event('change', { bubbles: true })); await warte(20);
      if (a.$('pf-wid-mehr')) a.$('pf-wid-mehr').open = true;
      a.klick(a.$('pf-wid-mach')); await warte(30);
      const fr = a.$('pf-frist').textContent, vb = a.$('pf-vorbei').textContent;
      ok(T('[d-ppv] Pflege-Seite: kein § 44 SGB X, keine abgelaufene Frist, kein „Frist merken“, Hinweis private Versicherung'), /keinen Widerspruch mit gesetzlicher Frist/.test(fr + vb) && !/§ 44|Frist für den Widerspruch|Widerspruch bis/.test(fr + vb) && !a.$('pf-merken') && !a.$('pf-frist').classList.contains('frist'), [fr, vb]);
      if (sie) ok(T('[d-ppv] Sie-Form'), /Sie können dem Versicherungsunternehmen Ihre Einwände/.test(fr + vb) && !S.hatDu(fr + vb), fr + vb);
      else ok(T('[d-ppv] SoLo duzt'), /Du kannst dem Versicherungsunternehmen deine Einwände/.test(fr + vb), fr + vb);
      // Koordinator-Fund 06.12.2026: SoLo zeigt bei privater Pflegeversicherung keine Sie-Texte (zeigePfArt: Sie-Fassung nur in der Pflege-App)
      if (!sie) {
        for (const art of ['pf-art-w', 'pf-art-h']) {
          const r = a.$(art); if (r) { r.checked = true; r.dispatchEvent(new a.w.Event('change', { bubbles: true })); } await warte(20);
          const alle = []; const tw = a.d.createTreeWalker(a.$('v-briefe'), 4);
          for (let x = tw.nextNode(); x; x = tw.nextNode()) { if (!x.parentElement.closest('textarea, script, style')) { const s0 = x.nodeValue.replace(/\s+/g, ' ').trim(); if (s0) alle.push(s0); } }
          const sieT = alle.filter((x) => /\b(?:Sie|Ihre[nmrs]?|Ihnen)\b/.test(x) && !/^(?:Sie|Ihre?)\b.{0,3}$/.test(x));
          ok(T('[d-ppv-du] SoLo, private Pflegeversicherung, ' + art + ': „Beschreibe …“ und keine Sie-Anrede in „Brief prüfen“'), /^Beschreibe bei jeder Bewertung/.test(a.$('pf-art-text').textContent) && sieT.length === 0, sieT.slice(0, 4));
        }
      }
      ok(T('ohne Skriptfehler (private Pflegeversicherung)'), !a.errors.length, a.errors);
    }
    {
      // 4.5.16: Bereich 5 passt nach Anlage 2 (10 gewichtete Punkte), 5.16 ist nicht gelesen (1 bis 3 Einzelpunkte wären möglich)
      const a = app(html(v, u)); await warte(60);
      await a.brief(rot('G2-gutachten-516.txt'), 'pk');
      a.klick(a.$('pf-erk-ok')); await warte(20);
      a.aendern(a.$('pf-4.13'), '0'); await warte(20);
      const erg = () => a.$('pf-erg').textContent;
      ok(T('[d-4516] Ergebnis ohne Nachfrage zu Bereich 5, Hinweis „5.16 nicht gelesen“, Feld markiert'), !!a.d.querySelector('#pf-erg .big') && !a.d.querySelector('#pf-erg .pf-m5-offen') && !!a.d.querySelector('#pf-erg .pf-16-offen') && a.$('pf-5.16').classList.contains('pp-fehlt'), erg().slice(0, 400));
      ok(T('[d-4516] Pflegegrad bleibt richtig (Bereich 5: 10 von 20)'), /Umgang mit Krankheit und Behandlung[^/]*10 \/ 20/.test(erg()) && /dieselbe Gesamtpunktzahl: 50/.test(erg()), erg().match(/[^.]*Gesamtpunktzahl[^.]*/g));
      a.w.PruefpaketPflege.eigene({ stufen: {}, m5: { '5.16': 2 }, inkontinenz: {} }); await warte(20);
      ok(T('[d-4516] 5.16 kommt nicht als „im Gutachten niedriger“ in die Liste, solange es nicht gelesen ist'), !a.$('pf-wid-liste').querySelector('[data-id="5.16"]'));
      a.aendern(a.$('pf-5.16'), '1'); await warte(20);
      ok(T('[d-4516] selbst eingetragen: Hinweis weg, Markierung weg'), !a.d.querySelector('#pf-erg .pf-16-offen') && !a.$('pf-5.16').classList.contains('pp-fehlt'));
      ok(T('[d-4516] danach vergleicht SoLo 5.16 wie jede Bewertung'), !!a.$('pf-wid-liste').querySelector('[data-id="5.16"]'));
      ok(T('ohne Skriptfehler (4.5.16)'), !a.errors.length, a.errors);
    }
  }

  // ---------- 5. SoLo-Datei in der Pflege-App ----------
  {
    const store = {};
    const a = app(html('pflege'), { store }), { $, w, d } = a, T = (x) => '[d-solo-datei] ' + x;
    await warte(60);
    w.__solo.set({ gebJahr: 1950, miete: 400 }); await bis(() => store['lotse.state'] || store['lotse.vorgaenge']);
    const daten = {
      'lotse.state': JSON.stringify({ s: { adults: 1, gebJahr: 1958, ek1Art: 'rente', ek1Netto: 900, ek1Brutto: 1000, miete: 500, arbeitSit: 'arbeitslos', algMonate: '24', ausbildung: 'ich', schwanger: true, ek1bArt: 'eg', ek1bBetrag: 300, bezug: {} } }),
      'lotse.haushalt': JSON.stringify({ a: 1 })
    };
    const code = 'SOLO:' + W.b64url(new Uint8Array([1, 0, ...Buffer.from(JSON.stringify({ s: 1, typ: 'vorgang', name: 'Von der Beratung', daten }))]));
    a.klick(d.querySelector('#appnav [data-ansicht="ordner"]')); await warte(30);
    const inp = $('kwDateiEin');
    ok(T('Pflege-App: „Von der Beratung bekommen“ (Datei öffnen) vorhanden'), !!inp);
    if (inp) {
      Object.defineProperty(inp, 'files', { value: [new FakeFile([W.datei(code)], 'x.solo', { type: 'text/plain' })], configurable: true });
      inp.dispatchEvent(new w.Event('change', { bubbles: true }));
      await bis(() => $('kwImpTeile'));
      ok(T('Datei wird gelesen und zeigt die Teile'), !!$('kwImpTeile'), $('kwImpMsg') && $('kwImpMsg').textContent);
      if ($('kwImpSpeichern')) {
        a.klick($('kwImpSpeichern'));
        await bis(() => $('kwImpOk')); await bis(() => $('kwImpVar'), 1000);
        ok(T('[d-solo-hinweis] gespeichert, mit Hinweis: Angaben ohne Gegenstück nicht übernommen, App SoLo genannt'), !!$('kwImpOk') && !!$('kwImpVar') && /nicht übernommen/.test($('kwImpVar').textContent) && /App SoLo/.test($('kwImpVar').textContent) && !S.hatDu($('kwImpVar').textContent));
        a.klick($('kwImpOeffnen')); await warte(80);
        const s = w.__solo.state();
        ok(T('[d-solo-sauber] geöffneter Vorgang: gleiche Angaben, aber ohne Arbeit, Ausbildung, Schwangerschaft, Elterngeld'), s.gebJahr === 1958 && Number(s.miete) === 500 && s.ek1Art === 'rente' && !s.arbeitSit && !s.algMonate && !s.ausbildung && !s.schwanger && s.ek1bArt !== 'eg' && !s.ek1bBetrag, s);
      }
    }
    ok(T('ohne Skriptfehler'), !a.errors.length, a.errors);
    // Gegenprobe: Datei nur mit Angaben, die die Pflege-App kennt → kein Hinweis
    const b = app(html('pflege'), { store: {} }); await warte(60);
    const V = b.w.__soloVariante;
    const d2 = { 'lotse.state': JSON.stringify({ s: { adults: 1, gebJahr: 1950, ek1Art: 'rente', ek1Netto: 900, pflegegrad: '2', pflegeOrt: 'zuhause' } }) };
    ok(T('Datei ohne fremde Angaben: nichts weggelassen, Inhalt gleich'), V.importieren(d2) === false && JSON.parse(d2['lotse.state']).s.pflegeOrt === 'zuhause');
  }

  // ---------- 6. Claude nirgends sichtbar, kein Vorlesen auf der Brief-Seite ----------
  {
    const a = app(html('pflege'), { claude: true }); await warte(80);
    const { $, d } = a, T = (x) => '[d-claude] ' + x;
    const claudeSichtbar = () => { const out = []; const tw = d.createTreeWalker(d.body, 4); for (let t = tw.nextNode(); t; t = tw.nextNode()) { if (/Claude/.test(t.nodeValue) && !t.parentElement.closest('script, style')) { let weg = false; for (let e = t.parentElement; e; e = e.parentElement) if (e.hidden || (e.classList && e.classList.contains('var-aus'))) weg = true; if (!weg) out.push(t.nodeValue.slice(0, 60)); } } return out; };
    ok(T('Startseite: „Claude“ nirgends sichtbar'), !claudeSichtbar().length, claudeSichtbar());
    for (const ansicht of ['briefe', 'leistungen', 'einstellungen', 'ordner']) { a.klick(d.querySelector('#appnav [data-ansicht="' + ansicht + '"]') || $('goBriefe')); await warte(30); ok(T(ansicht + ': „Claude“ nirgends sichtbar'), !claudeSichtbar().length, claudeSichtbar()); }
    a.klick(d.querySelector('#appnav [data-ansicht="start"]')); await warte(); a.klick($('goBriefe')); await warte(20); a.klick($('brief-pk')); await warte(20); a.klick($('elSelbst')); await warte(30);
    ok(T('Pflegekasse-Seite: „Claude“ nirgends sichtbar'), !claudeSichtbar().length, claudeSichtbar());
    ok('[d-vorlesen] Brief-Seite der Pflege-App: kein Knopf „Vorlesen“ (entfernt 08.12.2026)', !$('v-briefe').querySelector('.var-vl, .vl-knopf'));
    ok('[d-claude] ohne Skriptfehler', !a.errors.length, a.errors);
  }

  console.log(f ? `\n${f} von ${n} Prüfungen fehlgeschlagen` : `[verkaufsreife-d] Auftrag D (Formular, Ihre Angaben, Pflegekasse-Seite, Brief, .solo, Claude): alle ${n} Prüfungen bestanden`);
  process.exit(f ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
