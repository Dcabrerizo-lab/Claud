// [kette-weitergabe-empfang] Weitergabe-Empfang und Teile-Auswahl (src/weitergabe.js) an den Rändern, ohne Browser (kleine Seiten-Attrappe):
// - vorgangTeile: gespeicherte Check-Angaben ohne Teil „s“ führen nicht zum Absturz; nur echte Angaben zählen (Grundwerte, leere/falsche Werte nicht)
// - qrMatrix: QR-Code nur aus Text
// - scanMoeglich / ausBild: QR-Code von einem Foto nur, wo das Gerät es kann; zu großes Bild, kein Bild, Gerät ohne Scanner, Bild nicht lesbar,
//   kein Code im Bild → klare Meldung, nie still; ein überholter Leseversuch meldet nichts mehr (neuer Versuch zählt)
// Qualitätstor Punkt 3, Mutationstest Abläufe (Überlebende weitergabe.js:371, :451, :659, :674). Aufruf: node test/test-kette-weitergabe-empfang.js
'use strict';
const els = {};
const neuEl = (id) => {
  const e = { id: id || '', textContent: '', hidden: false, value: '', open: false, disabled: false, children: [], dataset: {}, style: {},
    addEventListener() {}, removeEventListener() {}, click() {}, focus() {}, select() {}, remove() {},
    querySelector: () => null, querySelectorAll: () => [], setAttribute(k, v) { if (k === 'id') e.id = v; }, getAttribute: () => null, removeAttribute() {}, hasAttribute: () => false,
    appendChild(c) { e.children.push(c); return c; }, append(...c) { e.children.push(...c); }, insertBefore(c) { e.children.push(c); return c; }, replaceChildren() { e.children = []; },
    classList: { toggle() {}, add() {}, remove() {}, contains: () => false } };
  return e;
};
const el = (id) => els[id] || (els[id] = neuEl(id));
global.document = { getElementById: el, createElement: () => neuEl(), createTextNode: (t) => ({ textContent: t }), querySelector: () => null, querySelectorAll: () => [] };
const W = require('../src/weitergabe.js');
let n = 0, fehler = 0;
const ck = (name, ok, info) => { n++; if (!ok) { fehler++; console.log('FEHLER [kette-weitergabe-empfang] ' + name + (info !== undefined ? ' -> ' + JSON.stringify(info).slice(0, 400) : '')); } };
const warte = (ms) => new Promise((r) => setTimeout(r, ms || 0));

(async () => {
  // ---------- vorgangTeile ----------
  const teile = (daten) => W.vorgangTeile(Object.fromEntries(Object.entries(daten).map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]))).map((x) => x.id);
  let ab = null, r = null; try { r = teile({ 'lotse.state': { x: 1 } }); } catch (e) { ab = e; }
  ck('Check-Angaben ohne „s“: kein Absturz, kein Teil „state“', !ab && !r.includes('state'), ab && ab.message);
  ck('nur Grundwerte (1 Erwachsener, keine Kinder): kein Teil „state“', !teile({ 'lotse.state': { s: { adults: 1, kids: 0, kidsU6: '0', young: 0 } } }).includes('state'));
  ck('2 Erwachsene: Teil „state“', teile({ 'lotse.state': { s: { adults: 2 } } }).includes('state'));
  ck('Bezug einer Leistung (ja): Teil „state“', teile({ 'lotse.state': { s: { bezug: { wg: true } } } }).includes('state'));
  ck('Bezug nur „nein“: kein Teil „state“', !teile({ 'lotse.state': { s: { bezug: { wg: false } } } }).includes('state'));
  ck('leere/falsche Werte zählen nicht, ein echter Wert schon', !teile({ 'lotse.state': { s: { miete: '', ok: false, x: null } } }).includes('state') && teile({ 'lotse.state': { s: { miete: 650 } } }).includes('state'));

  // ---------- qrMatrix ----------
  ck('qrMatrix: nur aus Text (Zahl, null → null)', W.qrMatrix(12345) === null && W.qrMatrix(null) === null);
  const q = W.qrMatrix('SOLO:test');
  ck('qrMatrix: Text → Matrix mit Version 1–' + W.QR_MAX, q && q.n >= 21 && q.version >= 1 && q.version <= W.QR_MAX, q && [q.n, q.version]);

  // ---------- scanMoeglich / ausBild ----------
  W.importInit({ t: (k) => k, hinweis() {} });
  const msg = () => el('kwImpMsg').textContent;
  delete globalThis.BarcodeDetector; delete globalThis.createImageBitmap;
  ck('scanMoeglich: ohne Scanner nein', W.scanMoeglich() === false);
  globalThis.BarcodeDetector = function () {}; ck('scanMoeglich: nur Scanner ohne Bildlesen nein', W.scanMoeglich() === false);
  globalThis.createImageBitmap = () => Promise.resolve({}); ck('scanMoeglich: beides da → ja', W.scanMoeglich() === true);
  delete globalThis.BarcodeDetector; ck('scanMoeglich: nur Bildlesen nein', W.scanMoeglich() === false);

  const bild = { size: 1000, type: 'image/jpeg' };
  ck('ausBild ohne Datei: false', (await W.ausBild(null)) === false);
  ck('ausBild: zu großes Bild → „kein Code“', (await W.ausBild({ size: 1e9, type: 'image/jpeg' })) === false && msg() === 'kw.imp.keinCode', msg());
  ck('ausBild: keine Bilddatei → „kein Code“', (await W.ausBild({ size: 1000, type: 'application/pdf' })) === false && msg() === 'kw.imp.keinCode', msg());
  globalThis.BarcodeDetector = function () { throw new Error('nicht da'); };
  ck('ausBild: Gerät ohne Scanner → „kein Scan“', (await W.ausBild(bild)) === false && msg() === 'kw.imp.keinScan', msg());
  globalThis.BarcodeDetector = function () { this.detect = () => Promise.resolve([]); };
  globalThis.createImageBitmap = () => Promise.reject(new Error('kaputt'));
  ck('ausBild: Bild nicht lesbar → „kein Code“', (await W.ausBild(bild)) === false && msg() === 'kw.imp.keinCode', msg());
  globalThis.createImageBitmap = () => Promise.resolve({});
  ck('ausBild: kein Code im Bild → „kein Code“', (await W.ausBild(bild)) === false && msg() === 'kw.imp.keinCode', msg());
  globalThis.BarcodeDetector = function () { this.detect = () => Promise.resolve([{ rawValue: 'irgendwas' }, { rawValue: 42 }]); };
  ck('ausBild: nur fremde Codes → „kein Code“', (await W.ausBild(bild)) === false && msg() === 'kw.imp.keinCode', msg());
  // überholter Versuch: erstes Bild wird erst nach dem Start eines zweiten unlesbar → keine Meldung vom ersten
  let ablehnen;
  globalThis.createImageBitmap = () => new Promise((res, rej) => { ablehnen = rej; });
  const erster = W.ausBild(bild);
  const abl1 = ablehnen;
  globalThis.createImageBitmap = () => new Promise(() => {}); // zweiter Versuch läuft noch
  W.ausBild(bild); await warte(5);
  el('kwImpMsg').textContent = 'zweiter läuft';
  abl1(new Error('kaputt'));
  ck('überholter Leseversuch: false, überschreibt die Meldung des neuen Versuchs nicht', (await erster) === false && msg() === 'zweiter läuft', msg());
  // Scanner liefert null bzw. leere Einträge → „kein Code“, kein Absturz
  globalThis.createImageBitmap = () => Promise.resolve({});
  globalThis.BarcodeDetector = function () { this.detect = () => Promise.resolve(null); };
  let r1 = 'x'; try { r1 = await W.ausBild(bild); } catch (e) { r1 = 'Absturz ' + e.message; }
  ck('ausBild: Scanner liefert null → „kein Code“, kein Absturz', r1 === false && msg() === 'kw.imp.keinCode', [r1, msg()]);
  // echter Code im Foto (nach leeren Einträgen): Einlesen startet (Code-Abfrage), nicht „kein Code“
  const code = W.codeVorschlag();
  const solo = await W.packen({ s: 1, typ: 'vorgang', name: 'Test', datum: '2026-12-14', daten: { 'lotse.haken': '{"a":1}' } }, code);
  globalThis.BarcodeDetector = function () { this.detect = () => Promise.resolve([null, { rawValue: 7 }, { rawValue: solo }]); };
  let r2 = 'x'; try { r2 = await W.ausBild(bild); } catch (e) { r2 = 'Absturz ' + e.message; }
  ck('ausBild: echter Code im Foto (nach leeren/fremden Einträgen) → Einlesen startet, keine Meldung „kein Code“', r2 !== false && typeof r2 !== 'string' && msg() !== 'kw.imp.keinCode', [r2, msg()]);
  // überholter Versuch nach dem Erkennen: false (das neuere Einlesen gilt)
  let fertigErkennen;
  globalThis.BarcodeDetector = function () { this.detect = () => new Promise((res) => { fertigErkennen = res; }); };
  const alt = W.ausBild(bild); await warte(5);
  const fe1 = fertigErkennen;
  globalThis.BarcodeDetector = function () { this.detect = () => new Promise(() => {}); };
  W.ausBild(bild); await warte(5);
  fe1([{ rawValue: solo }]);
  ck('überholter Versuch nach dem Erkennen: false', (await alt) === false);
  delete globalThis.BarcodeDetector; delete globalThis.createImageBitmap;

  console.log((fehler ? 'FEHLER: ' : 'OK: ') + '[kette-weitergabe-empfang] ' + (n - fehler) + ' von ' + n + ' Prüfungen bestanden');
  process.exit(fehler ? 1 : 0);
})().catch((e) => { console.log('ABSTURZ', e.stack); process.exit(1); });
