// Gemeinsame Hilfen der Prozessketten-Tests (test/test-kette-*.js): gebaute App (dist) in JSDOM laden, bedienen, warten.
// Nur Bedienung über die Oberfläche (Knöpfe, Felder, Formulare); der Speicher wird nicht vorbelegt (außer „lotse.ack“, Erststart-Hinweis).
'use strict';
const fs = require('fs');
const path = require('path');
const { webcrypto } = require('crypto');
const DATEI = { voll: 'sozialleistungslotse.html', start: 'solo-start.html', pflege: 'solo-pflege.html' };
const cache = {};
function roh(fassung) { const f = DATEI[fassung || 'voll']; return cache[f] || (cache[f] = fs.readFileSync(path.join(__dirname, '..', 'dist', f), 'utf8')); }
// opt: fassung (voll|start|pflege), breite (390|1280), lang (Gerätesprache), html (eigenes HTML, z. B. mit Testlizenz), confirm, uhr (ms Versatz),
//      clip ('ok' = Zwischenablage nimmt den Text an, aus.clip; 'fehler' = Kopieren scheitert; sonst keine Zwischenablage), ohneTeilen (kein navigator.share)
function seite(mem, opt) {
  opt = opt || {};
  const errors = [], aus = { druck: 0, geteilt: null, neuStart: 0, clip: null };
  const { JSDOM } = require('jsdom'); // erst hier: reine Rechentests laufen ohne jsdom (Mutationstest)
  const dom = new JSDOM('<!doctype html><html><head><meta charset="utf-8"></head><body>' + (opt.html || roh(opt.fassung)) + '</body></html>', {
    runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://solo.test/',
    beforeParse(w) {
      w.__SOLO_TEST__ = true; if (process.env.SOLO_EINZELPIN) w.__SOLO_EINZELPIN__ = true; w.HTMLElement.prototype.scrollIntoView = function () {}; w.scrollTo = function () {};
      w.confirm = () => (typeof opt.confirm === 'function' ? opt.confirm() : opt.confirm !== false);
      w.print = () => { aus.druck++; };
      const breite = opt.breite || 390;
      Object.defineProperty(w, 'innerWidth', { value: breite, configurable: true });
      w.matchMedia = (q) => {
        let m = false;
        const mx = /max-width:\s*(\d+)/.exec(q), mn = /min-width:\s*(\d+)/.exec(q);
        if (mx) m = breite <= +mx[1]; else if (mn) m = breite >= +mn[1];
        return { matches: m, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} };
      };
      Object.defineProperty(w, 'crypto', { value: webcrypto, configurable: true });
      w.TextEncoder = globalThis.TextEncoder; w.TextDecoder = globalThis.TextDecoder;
      w.CompressionStream = globalThis.CompressionStream; w.DecompressionStream = globalThis.DecompressionStream;
      if (!opt.ohneTeilen) { w.navigator.share = (o) => { aus.geteilt = o; return Promise.resolve(); }; w.navigator.canShare = () => true; }
      if (opt.clip) Object.defineProperty(w.navigator, 'clipboard', { value: { writeText: (t) => (opt.clip === 'ok' ? (aus.clip = String(t), Promise.resolve()) : Promise.reject(new Error('verweigert'))) }, configurable: true });
      if (opt.clip === 'fehler') w.document.execCommand = () => false; // auch der alte Weg scheitert
      Object.defineProperty(w.navigator, 'languages', { value: [opt.lang || 'de-DE'], configurable: true });
      Object.defineProperty(w, 'localStorage', { value: { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; } }, configurable: true });
      if (opt.uhr) { const D = w.Date, echt = D.now.bind(D); D.now = () => echt() + opt.uhr(); }
      w.__soloNeuStart = () => { aus.neuStart++; };
      w.addEventListener('error', (e) => errors.push(String((e.error && e.error.stack) || e.message)));
    }
  });
  const w = dom.window, d = w.document;
  return { w, d, $: (id) => d.getElementById(id), errors, mem, aus };
}
const warte = (ms) => new Promise((r) => setTimeout(r, ms || 0));
const bis = async (fn, ms) => { const t0 = Date.now(); while (!fn()) { if (Date.now() - t0 > (ms || 8000)) return false; await warte(25); } return true; };
const submit = (s, form) => form.dispatchEvent(new s.w.Event('submit', { bubbles: true, cancelable: true }));
const fire = (s, el, typ) => el.dispatchEvent(new s.w.Event(typ, { bubbles: true }));
const nav = (s, a) => s.d.querySelector('#appnav [data-ansicht="' + a + '"]').click();
const tippe = (s, id, wert) => { const e = s.$(id); e.value = wert; fire(s, e, 'input'); fire(s, e, 'change'); };
const knopf = (root, text) => [...root.querySelectorAll('button')].find((b) => b.textContent.trim() === text);
// Vorgänge in „Mein Ordner“
const anlegen = (s, name) => { if (!s.$('vgNameNeu')) s.$('vgPlus').click(); s.$('vgNameNeu').value = name; submit(s, s.$('vgNeuForm')); };
const zeilen = (s) => [...s.d.querySelectorAll('#setHaushalte .vg-zeile[data-vg-name]')].map((z) => z.getAttribute('data-vg-name'));
const zeile = (s, name) => { const z = s.d.querySelector('#setHaushalte [data-vg-name="' + name.replace(/"/g, '\\"') + '"]'); return z && z.closest('li'); };
const offenName = (s) => { const z = s.d.querySelector('#setHaushalte .vg-offen [data-vg-name]'); return z ? z.getAttribute('data-vg-name') : ''; };
const bearbeiten = (s, an) => { const b = s.$('vgBearb'); if (b && (b.getAttribute('aria-pressed') === 'true') !== (an !== false)) b.click(); };
const sprache = (s, l) => { const sel = s.$('lang'); sel.value = l; fire(s, sel, 'change'); };
// Text, der sichtbar ist (ohne [hidden]-Teilbäume)
function sichtbar(el) {
  if (!el || el.hidden) return '';
  let t = '';
  for (const k of el.childNodes) { if (k.nodeType === 3) t += k.textContent; else if (k.nodeType === 1 && !k.hidden && k.tagName !== 'SCRIPT' && k.tagName !== 'TEMPLATE') t += ' ' + sichtbar(k); }
  return t.replace(/\s+/g, ' ');
}
function pruefer(tag) {
  let n = 0, fehl = 0;
  const ck = (name, ok, info) => { n++; if (!ok) { fehl++; console.log('FAIL [' + tag + '] ' + name + (info !== undefined ? ' -> ' + String(typeof info === 'string' ? info : JSON.stringify(info)).slice(0, 400) : '')); } };
  const ende = () => { console.log(fehl ? fehl + ' von ' + n + ' Prüfungen [' + tag + '] fehlgeschlagen' : 'OK [' + tag + ']: ' + n + ' Prüfungen'); process.exit(fehl ? 1 : 0); };
  return { ck, ende };
}
module.exports = { seite, roh, warte, bis, submit, fire, nav, tippe, knopf, anlegen, zeilen, zeile, offenName, bearbeiten, sprache, sichtbar, pruefer };
