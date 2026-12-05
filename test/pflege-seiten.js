// Hilfsmodul (kein eigener Test): SoLo Pflege & Rente im Speicher (JSDOM) mit nachgebauter Sprachausgabe und die Wege zu den Hauptseiten.
// Genutzt von test/test-vorlesen.js (Vorlesen je Hauptseite) und test/test-sie-dom.js (sichtbare Texte ohne Du-Formen je Sprache).
'use strict';
const { JSDOM } = require('jsdom');
const { webcrypto } = require('crypto');

const warte = (ms) => new Promise((r) => setTimeout(r, ms || 5));

// html: render({ variante: 'pflege' }).html; lang: gespeicherte App-Sprache
function app(html, lang) {
  const errors = [], mem = { 'lotse.ack': '1' };
  if (lang && lang !== 'de') { mem['lotse-lang'] = lang; mem['lotse.lang'] = lang; }
  const stimmen = ['de-DE', 'en-GB', 'ar-SA', 'fa-IR', 'tr-TR', 'ru-RU', 'uk-UA', 'pl-PL', 'ro-RO', 'fr-FR'];
  const dom = new JSDOM('<!doctype html><html><head><meta charset="utf-8"></head><body>' + html + '</body></html>', {
    runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://solo.test/#start',
    beforeParse(w) {
      w.__SOLO_TEST__ = true; w.HTMLElement.prototype.scrollIntoView = function () {}; w.scrollTo = function () {}; w.confirm = () => true;
      Object.defineProperty(w, 'crypto', { value: webcrypto, configurable: true });
      Object.defineProperty(w, 'localStorage', { value: { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; } }, configurable: true });
      Object.defineProperty(w.navigator, 'languages', { value: ['de-DE', 'de'], configurable: true });
      w.addEventListener('error', (e) => errors.push(String(e.error || e.message)));
      w.__gesprochen = [];
      const synth = { speaking: false, pending: false, paused: false, getVoices: () => stimmen.map((l) => ({ lang: l, name: l, localService: true, default: l === 'de-DE', voiceURI: l })),
        speak(u) { w.__gesprochen.push(u.text); setTimeout(() => { if (u.onend) u.onend({}); }, 0); }, cancel() {}, pause() {}, resume() {}, addEventListener() {}, removeEventListener() {} };
      Object.defineProperty(w, 'speechSynthesis', { get: () => synth, configurable: true });
      w.SpeechSynthesisUtterance = function (t) { this.text = t; this.lang = ''; this.rate = 1; };
    }
  });
  const w = dom.window, d = w.document, $ = (id) => d.getElementById(id);
  const klick = (el) => el && el.dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  const sichtbar = (el) => !!el && !el.closest('[hidden]') && (() => { for (let e = el; e && e.nodeType === 1; e = e.parentElement) { if (w.getComputedStyle(e).display === 'none') return false; } return true; })();
  const ansicht = () => d.querySelector('.app').dataset.ansicht;
  const nav = async (a) => { klick(d.querySelector('#appnav [data-ansicht="' + a + '"]')); await warte(30); };
  // Zurück zur Startseite: warten, bis sie wirklich steht (Navigation über den Verlauf läuft verzögert)
  const start = async () => { await nav('start'); for (let i = 0; i < 50 && ansicht() !== 'start'; i++) await warte(10); await warte(40); };
  // Hauptseiten: Name, Weg dorthin, Wurzel des Inhalts (für Text und Vorlesen)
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
    { name: 'Brief bekommen', weg: async () => { await start(); klick($('goSelbst')); await warte(30); klick($('sen-selbst-brief')); await warte(30); }, wurzel: () => $('v-briefe') },
    { name: 'Mein Ordner', weg: async () => { await nav('ordner'); }, wurzel: () => $('v-ordner') },
    { name: 'Einstellungen', weg: async () => { await nav('einst'); }, wurzel: () => $('v-einst') },
    { name: 'Einstellungen: Anzeige und Sprache', weg: async () => { await nav('einst'); klick(d.querySelector('#einstListe .zeile[data-seite="anzeige"]')); await warte(30); }, wurzel: () => $('v-einst') }
  ];
  // Sichtbare Texte wie beim Vorlesen (src/vorlesen.js: ohne Verborgenes, zugeklappte Details nur mit Überschrift) plus Beschriftungen
  const texte = (wurzel) => {
    const b = w.VORLESEN._bloecke(wurzel).map((x) => x.text);
    for (const el of wurzel.querySelectorAll('[aria-label], [placeholder], [title]')) if (sichtbar(el)) for (const at of ['aria-label', 'placeholder', 'title']) { const v = el.getAttribute(at); if (v && v.trim()) b.push(v.trim()); }
    return b;
  };
  return { w, d, $, klick, sichtbar, ansicht, nav, SEITEN, texte, errors, mem };
}
module.exports = { app, warte };
