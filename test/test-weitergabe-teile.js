// Weitergabe: Teile, die nicht mitgehen dürfen, und Widersprüche beim Vorgangswechsel (Prüfer-Funde 13.12.2026), SoLo Start (dist/solo-start.html, JSDOM).
// [wg-p-schreiben] Haken „Name und Anschrift“ ab → „Widersprüche“ sichtbar mit ab (Hinweis am Haken), Inhalt ohne lotse.schreiben und ohne Name;
//   „Widersprüche“ wieder an → „Name und Anschrift“ wieder an. Beide Richtungen (Beratung → Ratsuchende, Ratsuchende → Beratung) und
//   Weitergabe.vorgangBauen selbst (auch ohne Haken-Oberfläche). Ohne Name im Vorgang gehen Widersprüche weiter mit (nichts zu schützen).
// [wg-unsichtbar] Start empfängt einen Vorgang aus einer Vollversion mit Haushalt, Schulden, Pfändung, Ausziehen: Vorschau nennt sie
//   „in dieser App nicht verfügbar, wird nicht übernommen“ (ohne Haken), gespeichert wird nichts davon; Rückweg und Beratung bieten für
//   solche Teile nie einen Haken an (auch bei alten Daten im Vorgang).
// [schreiben-wechsel] Widerspruch erstellt und sofort (vor 300 ms) in einen anderen Vorgang gewechselt: Text steht im bisherigen Vorgang,
//   nicht im neuen; auch nach weiterem Tippen im neuen Vorgang nicht.
// [code-hinter-kommentar] (Folge im DOM) Name-Feld der Import-Vorschau hat ein Label (label[for=kwImpName]).
'use strict';
const { JSDOM } = require('jsdom');
const fs = require('fs'), path = require('path');
const nodeCrypto = require('crypto');
const { testLizenzen, lizenzEinlesen } = require('./profi-testlizenz.js');
const W = require('../src/weitergabe.js');
const ROH = fs.readFileSync(path.join(__dirname, '..', 'dist', 'solo-start.html'), 'utf8');
let n = 0, fails = 0;
const check = (name, ok, info) => { n++; if (!ok) { fails++; console.log('FAIL ' + name + (info !== undefined ? ' -> ' + JSON.stringify(info).slice(0, 500) : '')); } };
const warte = (ms) => new Promise((r) => setTimeout(r, ms || 0));
const bis = async (fn, ms = 6000) => { const t0 = Date.now(); while (!fn()) { if (Date.now() - t0 > ms) return false; await warte(25); } return true; };
class FakeFile { constructor(parts, name, o) { this.parts = parts; this.name = name; this.type = (o && o.type) || ''; this.size = parts.join('').length; } text() { return Promise.resolve(this.parts.join('')); } }
function app(html, store) {
  const errors = [];
  const dom = new JSDOM('<!doctype html><html><head><meta charset="utf-8"></head><body>' + html + '</body></html>', {
    runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://solo.test/#start',
    beforeParse(w) {
      w.__SOLO_TEST__ = true;
      w.addEventListener('error', (e) => errors.push(String(e.error || e.message)));
      w.HTMLElement.prototype.scrollIntoView = function () {}; w.scrollTo = function () {};
      Object.defineProperty(w, 'crypto', { value: nodeCrypto.webcrypto, configurable: true });
      w.CompressionStream = globalThis.CompressionStream; w.DecompressionStream = globalThis.DecompressionStream;
      w.TextEncoder = globalThis.TextEncoder; w.TextDecoder = globalThis.TextDecoder; w.File = FakeFile;
      w.navigator.canShare = (o) => !!(o && o.files && o.files.length); w.navigator.share = () => Promise.resolve();
      w.confirm = () => true;
      Object.defineProperty(w.navigator, 'languages', { value: ['de-DE', 'de'], configurable: true });
      Object.defineProperty(w, 'localStorage', { value: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } }, configurable: true });
    }
  });
  const w = dom.window, d = w.document;
  return { w, d, $: (id) => d.getElementById(id), errors, store };
}
const fire = (w, el, type) => el.dispatchEvent(new w.Event(type, { bubbles: true }));
const klick = (A, el) => el.dispatchEvent(new A.w.MouseEvent('click', { bubbles: true }));
const zuOrdner = (A) => { A.d.querySelector('#appnav [data-ansicht="ordner"]').click(); };
const zuCheck = (A) => { A.d.querySelector('#appnav [data-ansicht="start"]').click(); const g = A.$('goLeistungen'); if (g) g.click(); };
const vg = (A) => { try { return JSON.parse(A.store['lotse.vorgaenge']).klar; } catch (e) { return null; } };
const kwAusAuf = async (A) => { const d = A.$('kwAus'); d.open = true; fire(A.w, d, 'toggle'); await bis(() => !!A.$('kwAusCode'), 3000); };
const WID = 'Widerspruch gegen den Bescheid\nAbsender: Anna Muster, Hauptstr. 1\nAktenzeichen 123-ABC\nHiermit lege ich Widerspruch ein.';
async function befuellen(A, name) {
  zuCheck(A); await warte(150); A.$('p3').click(); await warte(150);
  if (name) [['p-name', name], ['p-ort', 'Erlangen']].forEach(([id, v]) => { const e = A.$(id); e.value = v; fire(A.w, e, 'input'); fire(A.w, e, 'change'); });
  const ta = A.$('bs-wid-text'); ta.value = WID; ta.hidden = false; fire(A.w, ta, 'input');
  await bis(() => (A.store['lotse.schreiben'] || '').includes('123-ABC'), 3000);
  ta.value = ''; ta.hidden = true;
  zuOrdner(A); await warte(250);
}
const ohneSchreiben = (inh) => !!inh && !('lotse.schreiben' in inh.daten) && !/Anna Muster|123-ABC/.test(JSON.stringify(inh));

(async () => {
  const TL = await testLizenzen(); const html = TL.html(ROH);

  // ---------- [wg-p-schreiben] Weitergabe.vorgangBauen (Kern, beide Richtungen nutzen ihn) ----------
  {
    const daten = { 'lotse.state': JSON.stringify({ s: { adults: 1, kids: 0, miete: 500 }, p: { name: 'Anna Muster', ort: 'Erlangen' } }), 'lotse.schreiben': JSON.stringify({ v: 1, e: [{ art: 'bs', text: WID, datum: '2026-12-13' }] }) };
    check('[wg-p-schreiben] vorgangBauen: alles gewählt → Name und Widerspruch gehen mit', 'lotse.schreiben' in W.vorgangBauen(daten, {}).daten);
    check('[wg-p-schreiben] vorgangBauen: „Name und Anschrift“ ab (Widersprüche nicht ausdrücklich ab) → kein Widerspruch, kein Name', ohneSchreiben(W.vorgangBauen(daten, { p: false })), W.vorgangBauen(daten, { p: false }));
    const ohneName = { 'lotse.state': JSON.stringify({ s: { adults: 1, kids: 0, miete: 500 }, p: {} }), 'lotse.schreiben': daten['lotse.schreiben'] };
    check('[wg-p-schreiben] Gegenprobe: ohne Name im Vorgang gehen Widersprüche mit', 'lotse.schreiben' in W.vorgangBauen(ohneName, { p: false }).daten);
  }
  // ---------- [wg-p-schreiben] Ratsuchende → Beratung (Rückweg) ----------
  {
    const R = app(html, { 'lotse.ack': '1', 'lotse-lang': 'de' });
    await warte(300); await befuellen(R, 'Anna Muster'); await kwAusAuf(R);
    const p = R.$('kwAusT-p'), s = R.$('kwAusT-schreiben'), h = R.$('kwAusT-PS');
    check('[wg-p-schreiben] Rückweg: Haken „Name und Anschrift“ und „Widersprüche“ an, Hinweis verborgen', !!p && !!s && p.checked && s.checked && !!h && h.hidden);
    if (p && s) {
      p.checked = false; fire(R.w, p, 'change'); await warte(20);
      check('[wg-p-schreiben] Rückweg: Name ab → Widersprüche sichtbar mit ab, Hinweis sichtbar (am Haken, Text sagt warum)', !s.checked && !h.hidden && /Widersprüche/.test(h.textContent) && /Name und Anschrift/.test(h.textContent) && s.getAttribute('aria-describedby') === h.id, h.textContent);
      check('[wg-p-schreiben] Rückweg: Inhalt ohne Widerspruch und ohne Name/Anschrift', ohneSchreiben(R.w.Klient.rsInhalt()), R.w.Klient.rsInhalt());
      s.checked = true; fire(R.w, s, 'change'); await warte(20);
      check('[wg-p-schreiben] Rückweg: Widersprüche wieder an → Name und Anschrift wieder an', p.checked && s.checked && h.hidden);
      check('[wg-p-schreiben] Rückweg: dann beide im Inhalt', 'lotse.schreiben' in R.w.Klient.rsInhalt().daten);
    }
    check('[wg-p-schreiben] Rückweg: keine Skriptfehler', R.errors.length === 0, R.errors);
    R.w.close();
  }
  // ---------- [wg-p-schreiben] Beratung → Ratsuchende (ganzer Vorgang) ----------
  {
    const B = app(html, { 'lotse.ack': '1', 'lotse-lang': 'de' });
    await warte(300); await befuellen(B, 'Anna Muster');
    zuCheck(B); await warte(100); await lizenzEinlesen(B.w, TL.gueltig); B.$('beratungBtn').click(); await warte(100);
    zuCheck(B); await warte(100); B.$('kbOpen').click(); await warte(100);
    const rv = B.$('kwModus-vorgang'); rv.checked = true; fire(B.w, rv, 'change'); await warte(50);
    const p = B.$('kwV-p'), s = B.$('kwV-schreiben');
    check('[wg-p-schreiben] Beratung: Haken für Name und Widersprüche da', !!p && !!s && p.checked && s.checked);
    if (p && s) {
      p.checked = false; fire(B.w, p, 'change'); await warte(20);
      check('[wg-p-schreiben] Beratung: Name ab → Widersprüche ab, Hinweis sichtbar', !s.checked && B.$('kwV-PS') && !B.$('kwV-PS').hidden);
      check('[wg-p-schreiben] Beratung: Inhalt ohne Widerspruch und ohne Name', ohneSchreiben(B.w.Klient.inhaltFuerWeitergabe()), B.w.Klient.inhaltFuerWeitergabe());
    }
    check('[wg-p-schreiben] Beratung: keine Skriptfehler', B.errors.length === 0, B.errors);
    B.w.close();
  }
  // ---------- [wg-unsichtbar] Vorgang aus einer Vollversion mit Haushalt, Schulden, Pfändung, Ausziehen ----------
  {
    const fremd = { 'lotse.haushalt': JSON.stringify({ v: 1, buch: [{ betrag: 12, text: 'Einkauf Geheimbuchung' }] }), 'lotse.schulden': JSON.stringify({ v: 1, glaeubiger: [{ name: 'Inkasso Geheim GmbH' }] }),
      'lotse.pfaendung': JSON.stringify({ art: 'lohn', netto: 1800 }), 'lotse.ausziehen': JSON.stringify({ v: 1, haken: { kaution: true } }) };
    const daten = Object.assign({ 'lotse.state': JSON.stringify({ s: { adults: 1, kids: 0, miete: 480 }, p: { name: 'Ben Beispiel' } }) }, fremd);
    const code = 'ABCD-EFGH-JKLM';
    const datei = W.datei(await W.packen({ s: 1, typ: 'vorgang', name: 'Aus Voll', datum: '2026-12-13', daten }, W.codeNorm(code) || code));
    const S = app(html, { 'lotse.ack': '1', 'lotse-lang': 'de' });
    await warte(300); zuOrdner(S); await warte(200);
    S.$('kwImport').open = true;
    const inp = S.$('kwDateiEin'); Object.defineProperty(inp, 'files', { value: [new FakeFile([datei], 'x.solo', { type: 'text/plain' })], configurable: true }); fire(S.w, inp, 'change');
    await bis(() => S.$('kwImpCode'));
    S.$('kwImpCode').value = code; fire(S.w, S.$('kwImpCode').form, 'submit'); await bis(() => S.$('kwImpSpeichern'));
    const teile = S.$('kwImpTeile');
    const haken = teile ? [...teile.querySelectorAll('input[data-kwimp]')].map((c) => (c.getAttribute('data-ids') || c.getAttribute('data-kwimp'))).join(' ') : '';
    const aus = teile ? [...teile.querySelectorAll('[data-kwimp-aus]')] : [];
    check('[wg-unsichtbar] Vorschau: keine Haken für Haushalt, Schulden, Pfändung, Ausziehen', !!teile && !/haushalt|schulden|pfaendung|ausziehen/.test(haken), haken);
    check('[wg-unsichtbar] Vorschau: diese Teile genannt „in dieser App nicht verfügbar, wird nicht übernommen“', aus.length >= 1 && aus.every((x) => /in dieser App nicht verfügbar, wird nicht übernommen/.test(x.textContent)) && /haushalt|schulden/.test(aus.map((x) => x.getAttribute('data-kwimp-aus')).join(' ')), aus.map((x) => x.textContent));
    check('[code-hinter-kommentar] Import-Vorschau: Name-Feld mit Label (label[for=kwImpName])', !!S.d.querySelector('label[for="kwImpName"]') && S.$('kwImpName').getAttribute('autocomplete') === 'off');
    S.$('kwImpSpeichern').click(); await bis(() => S.$('kwImpOeffnen'));
    await bis(() => vg(S) && vg(S).liste.some((v) => v.name === 'Aus Voll'), 3000);
    const neu = vg(S).liste.find((v) => v.name === 'Aus Voll');
    check('[wg-unsichtbar] gespeichert: nur sichtbare Teile, nichts von Haushalt/Schulden/Pfändung/Ausziehen', !!neu && neu.daten['lotse.state'] && !Object.keys(fremd).some((k) => k in neu.daten) && !/Geheim/.test(JSON.stringify(neu.daten)), neu && Object.keys(neu.daten));
    S.$('kwImpOeffnen').click(); await warte(300);
    await kwAusAuf(S);
    const rh = [...S.d.querySelectorAll('#kwAusT-Teile input[data-teil]')].map((x) => x.getAttribute('data-teil'));
    check('[wg-unsichtbar] Rückweg: keine Haken für unsichtbare Teile', rh.length > 0 && !rh.some((x) => ['haushalt', 'schulden', 'pfaendung', 'ausziehen'].includes(x)), rh);
    check('[wg-unsichtbar] keine Skriptfehler', S.errors.length === 0, S.errors);
    S.w.close();
    // Alte Daten (vor der Korrektur unsichtbar gespeichert): Rückweg und Beratung ohne Haken dafür, Inhalt ohne sie
    // geöffneter Vorgang: Angaben unter den bisherigen Schlüsseln (src/vorgaenge.js ohne PIN)
    const O = app(html, Object.assign({ 'lotse.ack': '1', 'lotse-lang': 'de' }, daten));
    await warte(400); zuOrdner(O); await warte(200); await kwAusAuf(O);
    const oh = [...O.d.querySelectorAll('#kwAusT-Teile input[data-teil]')].map((x) => x.getAttribute('data-teil'));
    const oi = O.w.Klient.rsInhalt();
    check('[wg-unsichtbar] alte Daten: Rückweg ohne Haken und ohne Inhalt für unsichtbare Teile', !oh.some((x) => ['haushalt', 'schulden', 'pfaendung', 'ausziehen'].includes(x)) && !!oi && !Object.keys(fremd).some((k) => k in oi.daten), { oh, oi: oi && Object.keys(oi.daten) });
    check('[wg-unsichtbar] alte Daten: keine Skriptfehler', O.errors.length === 0, O.errors);
    O.w.close();
  }
  // ---------- [schreiben-wechsel] Widerspruch erstellt, sofort Vorgang gewechselt ----------
  {
    const A = app(html, { 'lotse.ack': '1', 'lotse-lang': 'de' });
    await warte(300); zuOrdner(A); await warte(150);
    for (const nm of ['Fall Eins', 'Fall Zwei']) {
      A.$('vgPlus').click(); await warte(10);
      A.$('vgNameNeu').value = nm; A.$('vgNeuForm').dispatchEvent(new A.w.Event('submit', { cancelable: true }));
      await bis(() => { const c = vg(A); return c && c.liste.some((v) => v.name === nm && v.id === c.aktiv); });
    }
    const id2 = vg(A).aktiv;
    const T2 = 'Widerspruch Fall Zwei Aktenzeichen ZW-99';
    const ta = A.$('bs-wid-text'); ta.value = T2; ta.hidden = false; fire(A.w, ta, 'input'); // schreibenBald: 300 ms
    const z1 = A.d.querySelector('[data-vg-name="Fall Eins"]');
    klick(A, z1); // sofort wechseln (Klick-Erfassung startet die Uhr neu, dann wechselt die App)
    const zwei = () => { const c = vg(A), v = c && c.liste.find((x) => x.id === id2); return v && v.daten ? String(v.daten['lotse.schreiben'] || '') : ''; };
    await bis(() => { const c = vg(A); return c && c.aktiv !== id2 && /ZW-99/.test(zwei()); }, 1500);
    const c1 = vg(A), v1 = c1.liste.find((v) => v.name === 'Fall Eins');
    check('[schreiben-wechsel] gewechselt: Fall Eins offen', c1.aktiv === v1.id);
    check('[schreiben-wechsel] Text steht im bisherigen Vorgang (Fall Zwei)', /ZW-99/.test(zwei()), zwei());
    await warte(450);
    const ta2 = A.$('bs-wid-text'); if (ta2) fire(A.w, ta2, 'input');
    const kn = A.d.querySelector('#appnav [data-ansicht="start"]'); klick(A, kn); await warte(450);
    // geöffneter Vorgang (Fall Eins): Angaben unter den bisherigen Schlüsseln
    check('[schreiben-wechsel] nach 300 ms und weiteren Klicks: nichts davon im neuen Vorgang (Fall Eins), Fall Zwei behält den Text', vg(A).aktiv === v1.id && !/ZW-99/.test(String(A.store['lotse.schreiben'] || '')) && /ZW-99/.test(zwei()), { eins: A.store['lotse.schreiben'], zwei: zwei() });
    check('[schreiben-wechsel] keine Skriptfehler', A.errors.length === 0, A.errors);
    A.w.close();
  }
  console.log((fails ? 'FEHLER' : 'OK') + ' [wg-p-schreiben] [wg-unsichtbar] [schreiben-wechsel] Weitergabe-Teile: ' + (n - fails) + '/' + n);
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
