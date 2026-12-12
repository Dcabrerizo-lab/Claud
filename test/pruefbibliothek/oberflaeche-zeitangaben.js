#!/usr/bin/env node
// Prüfbibliothek Oberfläche – Zeitangaben App und Store gleich, in jeder Store-Sprache (Auftrag David 12.12.2026; Fund der Verkaufsreife SoLo Start 02.12.2026:
// „Zeitangaben App vs. Store widersprüchlich“). Marke [pb-zeit-sprachen]. Ohne Browser, unter 2 s.
// Je Fassung und Sprache: Jede Minutenangabe in den Store-Texten (docs/STORE*.md, Abschnitt je Sprache „## … (`xx`)“) muss als
// Minutenangabe auch in den Texten stehen, die diese Fassung in dieser Sprache ausliefert (scripts/build.js i18nSource), z. B.
// „in etwa 5 Minuten“ (Store) ↔ „Etwa 5 Minuten“ (home.hero.meta). Spannen („10 bis 15 Minuten“) zählen als ein Wert „10-15“.
// Deutsch prüft schon [pb-zeit] (test/pruefbibliothek/inhalte-store.js, Store und Website); hier nur die übrigen Store-Sprachen.
'use strict';
const fs = require('fs');
const path = require('path');
const build = require('../../scripts/build.js');
const WURZEL = path.join(__dirname, '..', '..');

const STORE = [
  { datei: 'docs/STORE-START.md', fassung: 'start' }, { datei: 'docs/STORE-START-SPRACHEN.md', fassung: 'start' },
  { datei: 'docs/STORE.md', fassung: 'voll' }, { datei: 'docs/STORE-SPRACHEN.md', fassung: 'voll' },
  { datei: 'docs/STORE-PFLEGE.md', fassung: 'pflege' }
];
const VAR = { start: ['solo', 'start'], voll: ['solo', 'voll'], pflege: ['pflege', 'voll'] };
// Wort für „Minute(n)“ je Sprache
const MIN = { de: 'Minute', en: 'minute', fr: 'minute', pl: 'minut', ro: 'minut', tr: 'dakika', ru: 'минут', uk: 'хвилин', ar: 'دقائق|دقيقة|دقيقتين', fa: 'دقیقه', 'fa-AF': 'دقیقه', ps: 'دقیق', so: 'daqiiq' };
const ZIFFERN = (s) => s.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660)).replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x6f0));
function minuten(text, lang) {
  const w = MIN[lang]; if (!w) return [];
  const t = ZIFFERN(String(text));
  const re = new RegExp('(\\d+)(?:\\s*(?:bis|to|à|do|la|–|-|ila|до|до|تا|إلى|ilaa)\\s*(\\d+))?\\s*(?:\\S+\\s+)?(?:' + w + ')', 'giu');
  const out = []; let m;
  while ((m = re.exec(t))) out.push(m[2] ? m[1] + '-' + m[2] : m[1]);
  return out;
}

let n = 0, f = 0;
const ok = (name, c, info) => { n++; if (!c) { f++; console.log('FEHLER [pb-zeit-sprachen] ' + name + (info ? ' – ' + info : '')); } };
const appCache = {};
function appMinuten(fassung, lang) {
  const k = fassung + '|' + lang;
  if (appCache[k]) return appCache[k];
  if (!appCache[fassung]) {
    const v = build.variante(VAR[fassung][0], VAR[fassung][1]);
    const m = {};
    new Function('module', build.i18nSource(v).replace(/if \(typeof module[^\n]*\n/, '') + '; module.I18N = I18N;')(m);
    appCache[fassung] = m.I18N;
  }
  const texte = appCache[fassung][lang] || {};
  appCache[k] = new Set(Object.values(texte).flatMap((x) => minuten(x, lang)));
  return appCache[k];
}

let geprueft = 0;
for (const s of STORE) {
  const roh = fs.readFileSync(path.join(WURZEL, s.datei), 'utf8');
  // Abschnitte je Sprache; Dateien ohne Sprachabschnitte sind Deutsch. Tabellen-/Regelzeilen („| Zeit | …“) sind Erklärungen, keine Store-Texte.
  const teile = [];
  const re = /^## [^\n]*\(`([a-z]{2}(?:-[A-Z]{2})?)`\)\s*$/gm;
  const kopf = [...roh.matchAll(re)];
  if (!kopf.length) teile.push({ lang: 'de', text: roh });
  else kopf.forEach((k, i) => teile.push({ lang: k[1], text: roh.slice(k.index, i + 1 < kopf.length ? kopf[i + 1].index : roh.length) }));
  for (const t of teile) {
    if (t.lang === 'de') continue; // Deutsch: [pb-zeit] in inhalte-store.js
    const text = t.text.split('\n').filter((z) => !/^\s*\|/.test(z) && !/^\s*>/.test(z)).join('\n');
    const store = [...new Set(minuten(text, t.lang))];
    for (const x of store) {
      geprueft++;
      const app = appMinuten(s.fassung, t.lang);
      ok(s.datei + ' (' + t.lang + ', ' + s.fassung + '): „' + x + ' Minuten“ steht so auch in der App', app.has(x), 'App nennt: ' + ([...app].join(', ') || 'keine Minutenangabe'));
    }
  }
}
// Selbsttest: die Erkennung findet „etwa 5 Minuten“ / „10 bis 15 Minuten“ / „約 5 دقائق“
ok('Selbsttest Erkennung', minuten('in etwa 5 Minuten', 'de')[0] === '5' && minuten('Etwa 10 bis 15 Minuten', 'de')[0] === '10-15' && minuten('خلال ٥ دقائق', 'ar')[0] === '5');
ok('mindestens eine Minutenangabe im Store gefunden (sonst prüft der Test nichts)', geprueft > 0);
console.log(f ? `\n${f} von ${n} Prüfungen FEHLGESCHLAGEN` : `Zeitangaben App = Store: ${n} Prüfungen bestanden (${geprueft} Minutenangaben in ${STORE.length} Store-Dateien)`);
process.exit(f ? 1 : 0);
