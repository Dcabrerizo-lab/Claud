// Hilfsmodul (kein eigener Test): SoLo Pflege & Rente im Speicher (JSDOM) und die Wege zu den Hauptseiten.
// Genutzt von test/test-sie-dom.js (sichtbare Texte ohne Du-Formen je Sprache). Vorlesen ist seit 08.12.2026 entfernt (Version 1.11.1);
// die Textsammlung (früher src/vorlesen.js) steht deshalb hier: sichtbare Blöcke ohne Verborgenes und ohne Navigation.
'use strict';
const { JSDOM } = require('jsdom');
const { webcrypto } = require('crypto');

const warte = (ms) => new Promise((r) => setTimeout(r, ms || 5));
const SKIP = /^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE|SVG|INPUT|SELECT|TEXTAREA|NAV|IFRAME|CANVAS|OPTION|DIALOG|OBJECT|IMG|VIDEO|AUDIO)$/;
const INLINE = /^(A|SPAN|STRONG|EM|B|I|U|S|SMALL|ABBR|CODE|BDI|BDO|MARK|TIME|BR|SUP|SUB|Q|CITE|DFN|KBD|SAMP|VAR|WBR|DATA|LABEL)$/;

// Sichtbare Textblöcke einer Seite: nichts mit hidden, aria-hidden, display:none, zugeklappte <details> nur mit Überschrift, keine Navigation
function bloecke(w, wurzel) {
  const versteckt = (el) => {
    if (el.nodeType !== 1) return false;
    if (SKIP.test(el.tagName.toUpperCase())) return true;
    if (el.hidden || el.getAttribute('aria-hidden') === 'true' || el.getAttribute('role') === 'navigation') return true;
    if (el.classList && (el.classList.contains('nav-kopf') || el.classList.contains('pa-zur'))) return true;
    const p = el.parentElement;
    if (p && p.tagName === 'DETAILS' && !p.open && el.tagName !== 'SUMMARY') return true;
    const cs = w.getComputedStyle(el);
    return cs.display === 'none' || cs.visibility === 'hidden';
  };
  const nurInline = (el) => { for (let c = el.firstElementChild; c; c = c.nextElementSibling) { if (versteckt(c)) continue; if (!INLINE.test(c.tagName.toUpperCase()) || !nurInline(c)) return false; } return true; };
  const alsBlock = (el) => { const d = w.getComputedStyle(el).display; return !!d && d !== 'inline' && d !== 'contents'; };
  const textVon = (el) => {
    let out = '';
    for (let n = el.firstChild; n; n = n.nextSibling) {
      if (n.nodeType === 3) out += n.nodeValue;
      else if (n.nodeType === 1 && !versteckt(n)) out += (n.tagName === 'BR' ? ' ' : (alsBlock(n) ? ' ' + textVon(n) + ' ' : textVon(n)));
    }
    return out;
  };
  const sauber = (x) => String(x || '').replace(/\s+/g, ' ').trim();
  const out = [];
  const sammle = (el) => {
    if (versteckt(el)) return;
    if (nurInline(el)) { const x = sauber(textVon(el)); if (x) out.push(x); return; }
    let lose = '';
    const fluss = () => { const x = sauber(lose); if (x) out.push(x); lose = ''; };
    for (let n = el.firstChild; n; n = n.nextSibling) {
      if (n.nodeType === 3) lose += n.nodeValue;
      else if (n.nodeType === 1) {
        if (versteckt(n)) continue;
        if (INLINE.test(n.tagName.toUpperCase()) && nurInline(n)) lose += ' ' + textVon(n) + ' ';
        else { fluss(); sammle(n); }
      }
    }
    fluss();
  };
  if (wurzel) sammle(wurzel);
  return out;
}

// html: render({ variante: 'pflege' }).html; lang: gespeicherte App-Sprache
function app(html, lang) {
  const errors = [], mem = { 'lotse.ack': '1' };
  if (lang && lang !== 'de') { mem['lotse-lang'] = lang; mem['lotse.lang'] = lang; }
  const dom = new JSDOM('<!doctype html><html><head><meta charset="utf-8"></head><body>' + html + '</body></html>', {
    runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://solo.test/#start',
    beforeParse(w) {
      w.__SOLO_TEST__ = true; w.HTMLElement.prototype.scrollIntoView = function () {}; w.scrollTo = function () {}; w.confirm = () => true;
      Object.defineProperty(w, 'crypto', { value: webcrypto, configurable: true });
      Object.defineProperty(w, 'localStorage', { value: { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; } }, configurable: true });
      Object.defineProperty(w.navigator, 'languages', { value: ['de-DE', 'de'], configurable: true });
      w.addEventListener('error', (e) => errors.push(String(e.error || e.message)));
    }
  });
  const w = dom.window, d = w.document, $ = (id) => d.getElementById(id);
  const klick = (el) => el && el.dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  const sichtbar = (el) => !!el && !el.closest('[hidden]') && (() => { for (let e = el; e && e.nodeType === 1; e = e.parentElement) { if (w.getComputedStyle(e).display === 'none') return false; } return true; })();
  const ansicht = () => d.querySelector('.app').dataset.ansicht;
  const nav = async (a) => { klick(d.querySelector('#appnav [data-ansicht="' + a + '"]')); await warte(30); };
  // Zurück zur Startseite: warten, bis sie wirklich steht (Navigation über den Verlauf läuft verzögert)
  const start = async () => { await nav('start'); for (let i = 0; i < 50 && ansicht() !== 'start'; i++) await warte(10); await warte(40); };
  // Hauptseiten: Name, Weg dorthin, Wurzel des Inhalts (für die sichtbaren Texte)
  const SEITEN = [
    { name: 'Startseite', weg: async () => { await start(); }, wurzel: () => $('v-start') },
    { name: 'Ich brauche selbst Hilfe', weg: async () => { await start(); klick($('goSelbst')); await warte(30); }, wurzel: () => $('v-sen') },
    { name: 'Ich pflege einen Angehörigen', weg: async () => { await start(); klick($('goAngeh')); await warte(30); }, wurzel: () => $('v-sen') },
    { name: 'Hilfen für pflegende Angehörige', weg: async () => { await start(); klick($('goAngeh')); await warte(30); klick($('sen-angeh-hilfen')); await warte(30); }, wurzel: () => $('v-sen') },
    { name: 'Pflegegrad', weg: async () => { await start(); klick($('goSelbst')); await warte(30); klick($('sen-selbst-pflege')); await warte(30); }, wurzel: () => $('v-sen') },
    { name: 'Pflegegrad einschätzen (erste Frage)', weg: async () => {
      await start(); klick($('goAngeh')); await warte(20); klick($('sen-angeh-pflege')); await warte(20); klick($('sen-pflegegrad-schaetzen')); await warte(30);
      const j = $('pa-jahre'); if (j) { j.value = '83'; j.dispatchEvent(new w.Event('input', { bubbles: true })); }
      const weiter = [...d.querySelectorAll('#pflegeAssist button')].find((b) => sichtbar(b) && b.classList.contains('primary')); klick(weiter); await warte(40);
    }, wurzel: () => $('v-pflege') },
    { name: 'Was steht mir zu? (erste Frage)', weg: async () => { await start(); klick($('goSelbst')); await warte(30); klick($('sen-selbst-check')); await warte(30); const s = d.querySelector('.sen-start'); if (s && sichtbar(s)) { klick(s); await warte(30); } }, wurzel: () => $('v-leistungen') },
    { name: 'Brief bekommen', weg: async () => { await start(); klick($('goSelbst')); await warte(30); klick($('sen-selbst-brief')); await warte(30); klick($('briefWahlBtn')); await warte(10); }, wurzel: () => $('v-briefe') },
    { name: 'Mein Ordner', weg: async () => { await nav('ordner'); }, wurzel: () => $('v-ordner') },
    { name: 'Einstellungen', weg: async () => { await nav('einst'); }, wurzel: () => $('v-einst') },
    { name: 'Einstellungen: Anzeige und Sprache', weg: async () => { await nav('einst'); klick(d.querySelector('#einstListe .zeile[data-seite="anzeige"]')); await warte(30); }, wurzel: () => $('v-einst') }
  ];
  // Sichtbare Texte (ohne Verborgenes, zugeklappte Details nur mit Überschrift) plus Beschriftungen
  const texte = (wurzel) => {
    const b = bloecke(w, wurzel);
    for (const el of wurzel.querySelectorAll('[aria-label], [placeholder], [title]')) if (sichtbar(el)) for (const at of ['aria-label', 'placeholder', 'title']) { const v = el.getAttribute(at); if (v && v.trim()) b.push(v.trim()); }
    return b;
  };
  return { w, d, $, klick, sichtbar, ansicht, nav, SEITEN, texte, errors, mem };
}
module.exports = { app, warte };
