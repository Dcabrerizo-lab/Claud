#!/usr/bin/env node
// Freigabe-Prüfung 13 „Rechtschreibung“ (Auftrag David 05.12.2026, docs/FREIGABE-CHECKLISTE.md): prüft die deutschen Texte der App
// gegen ein Wörterbuch (nspell + dictionary-de, Hunspell-Wörterbuch de_DE) und eine Fachwort-Liste im Repo.
//   SoLo:   src/lang/de.json, src/lang/einfach.json und die deutschen Texte aller Modul-Ordner (src/lang/<Ordner>/de.json, einfach.json)
//   Pflege: dieselben ohne die Module, die die Variante nicht einbaut, plus die Ordner der Variante (VARIANTEN.pflege.sprachOrdner:
//           sen-ui, senioren, sen-ux, sen-fragen, sie, vorlesen). Ordner der Start-Version (src/lang/start) mit SoLo.
// Zusammengesetzte Wörter (Wohngeldantrag, Pflegegradrechner) zerlegt das Werkzeug selbst in bekannte Teile (mit Fugen-s/-n/-es/-en),
// weil nspell die Wortbildung des deutschen Hunspell-Wörterbuchs nicht kennt. Was dann noch unbekannt ist, ist ein Befund.
// Fachwörter, Namen und Abkürzungen stehen in test/listen/rechtschreibung-ausnahmen.txt (ein Wort je Zeile, # Kommentar).
// Aufruf: node tools/freigabe/rechtschreibung.js [--app solo|pflege|beide] [--aus <Ordner>] [--alle] (--alle: auch Wörter, die nur
//         die Zerlegung erkannt hat, als Liste ausgeben)
// Rückgabe: 0 ohne Befund, 1 mit Befund, 2 bei Fehler. Bericht: <aus>/rechtschreibung.md, <aus>/rechtschreibung.json
'use strict';
const fs = require('fs'), path = require('path');
const nspell = require('nspell');
const WURZEL = path.join(__dirname, '..', '..');
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i > 0 ? process.argv[i + 1] : d; };
const APP = arg('app', 'beide');
const AUS = path.resolve(arg('aus', path.join(WURZEL, 'freigabe-aus')));
const { VARIANTEN } = require(path.join(WURZEL, 'scripts', 'build.js'));

const dictDir = path.join(WURZEL, 'node_modules', 'dictionary-de');
const spell = nspell({ aff: fs.readFileSync(path.join(dictDir, 'index.aff')), dic: fs.readFileSync(path.join(dictDir, 'index.dic')) });
const AUSNAHMEN_DATEI = path.join(WURZEL, 'test', 'listen', 'rechtschreibung-ausnahmen.txt');
const ausnahmen = new Set(fs.readFileSync(AUSNAHMEN_DATEI, 'utf8').split('\n').map((z) => z.replace(/#.*/, '').trim()).filter(Boolean));
const ausnahmeKlein = new Set([...ausnahmen].map((w) => w.toLowerCase()));

const cache = new Map();
const bekanntEinfach = (w) => {
  if (!w) return false;
  if (ausnahmen.has(w) || ausnahmeKlein.has(w.toLowerCase())) return true;
  if (spell.correct(w)) return true;
  const k = w.toLowerCase(), g = w[0].toUpperCase() + w.slice(1).toLowerCase();
  return spell.correct(k) || spell.correct(g);
};
// Zerlegung: w = Teil + Rest, Teil bekannt (auch ohne Fuge), Rest bekannt oder weiter zerlegbar. Erster Teil mindestens 3, Rest mindestens 4 Buchstaben oder ein Grundwort aus KURZ (sonst gilt „Behröde“ als „Behr“ + „öde“).
// Wortenden aus 3 Buchstaben nur aus dieser Liste (häufige Grundwörter), sonst Rest mindestens 4 Buchstaben
const KURZ = new Set(['Tag', 'Amt', 'Job', 'Ort', 'Rad', 'Box', 'Tür', 'Rat', 'Weg', 'Bad', 'Ruf', 'Tal', 'Zug', 'Arm', 'Bus', 'Eis', 'Not', 'Ohr', 'Öl', 'Uhr', 'Ehe', 'Gas', 'Kur', 'Not', 'Mut', 'Rad', 'Rot', 'See', 'Tee', 'Tod', 'Zeh']);
const FUGEN = ['', 's', 'n', 'es', 'en', 'er', 'e'];
function zerlegbar(w, tiefe) {
  if (tiefe > 4) return false;
  for (let i = w.length - 3; i >= 3; i--) {
    const links = w.slice(0, i), rest = w.slice(i);
    const restG = rest[0].toUpperCase() + rest.slice(1);
    if (rest.length === 3 && !KURZ.has(restG)) continue;
    if (!(bekanntEinfach(restG) || bekanntEinfach(rest) || zerlegbar(restG, tiefe + 1))) continue;
    for (const f of FUGEN) {
      if (f && !links.toLowerCase().endsWith(f)) continue;
      const kern = f ? links.slice(0, links.length - f.length) : links;
      if (kern.length < 3) continue;
      if (bekanntEinfach(kern) || bekanntEinfach(kern + 'e') || bekanntEinfach(kern.slice(0, 1).toUpperCase() + kern.slice(1))) return true;
    }
  }
  return false;
}
function pruefe(w) {
  if (cache.has(w)) return cache.get(w);
  let r = 'ok';
  if (!bekanntEinfach(w)) r = zerlegbar(w, 0) ? 'zerlegt' : 'unbekannt';
  cache.set(w, r);
  return r;
}

// Text aufbereiten: HTML-Tags, Platzhalter {x}, Links, E-Mail, Paragrafen, Zahlen raus
function woerter(s) {
  const t = String(s)
    .replace(/<[^>]+>/g, ' ').replace(/&[a-z]+;|&#\d+;/g, ' ')
    .replace(/\{[^}]*\}/g, ' ').replace(/https?:\/\/\S+|www\.\S+|\S+@\S+/g, ' ')
    .replace(/[A-Za-zÄÖÜäöüß]+\.(de|com|org|eu|html|json|pdf)\b/g, ' ');
  const out = [];
  for (const m of t.matchAll(/[A-Za-zÄÖÜäöüßéèàç]+(?:[-‐‑][A-Za-zÄÖÜäöüßéèàç]+)*/g)) {
    for (const teil of m[0].split(/[-‐‑]/)) {
      if (teil.length < 3) continue;
      if (/^[A-ZÄÖÜ0-9]+$/.test(teil)) continue; // Abkürzungen (SGB, BAföG nicht: gemischt, steht in der Liste)
      if (/[A-ZÄÖÜ].*[A-ZÄÖÜ]/.test(teil.slice(1)) && !/^[A-ZÄÖÜ][a-zäöüß]+$/.test(teil)) { out.push(teil); continue; }
      out.push(teil);
    }
  }
  return out;
}

function quellen(app) {
  // Grundtexte, Einfache Sprache und alle Modul-Ordner der App (src/lang/<Ordner>/de.json, einfach.json); Ordner der anderen Variante
  // und Module, die die Variante nicht einbaut (VARIANTEN.<app>.ohne), bleiben außen vor
  const eigen = VARIANTEN[app].sprachOrdner, ohne = VARIANTEN[app].ohne || [];
  const fremd = Object.values(VARIANTEN).flatMap((v) => v.sprachOrdner).filter((o) => !eigen.includes(o));
  const ordner = fs.readdirSync(path.join(WURZEL, 'src', 'lang'), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name)
    .filter((o) => !fremd.includes(o) && !(ohne.includes(o) && o !== 'haushalt') && (o !== 'start' || app === 'solo'));
  const dateien = ['src/lang/de.json', 'src/lang/einfach.json'];
  ordner.sort().forEach((o) => {
    if (o === 'einfach') fs.readdirSync(path.join(WURZEL, 'src', 'lang', o)).filter((f) => f.endsWith('.json')).sort().forEach((f) => dateien.push('src/lang/einfach/' + f));
    else dateien.push('src/lang/' + o + '/de.json', 'src/lang/' + o + '/einfach.json');
  });
  return dateien.filter((f) => fs.existsSync(path.join(WURZEL, f)));
}

const apps = APP === 'beide' ? ['solo', 'pflege'] : [APP];
const funde = new Map(); // wort -> { n, stellen: Set, apps: Set }
const zerlegt = new Map();
let texte = 0;
const dateienGesamt = new Set();
for (const app of apps) {
  for (const f of quellen(app)) {
    dateienGesamt.add(f);
    const j = JSON.parse(fs.readFileSync(path.join(WURZEL, f), 'utf8'));
    for (const [k, v] of Object.entries(j)) {
      if (typeof v !== 'string') continue;
      texte++;
      for (const w of woerter(v)) {
        const r = pruefe(w);
        if (r === 'ok') continue;
        const ziel = r === 'unbekannt' ? funde : zerlegt;
        const e = ziel.get(w) || { n: 0, stellen: new Set(), apps: new Set() };
        e.n++; if (e.stellen.size < 4) e.stellen.add(f.replace('src/lang/', '') + ' ' + k); e.apps.add(app);
        ziel.set(w, e);
      }
    }
  }
}

const liste = [...funde.entries()].sort((a, b) => a[0].localeCompare(b[0], 'de'));
fs.mkdirSync(AUS, { recursive: true });
let md = '## 13 Rechtschreibung\n\n';
md += `Geprüft: ${texte} Texte aus ${dateienGesamt.size} Dateien (${apps.join(', ')}) · Wörterbuch: dictionary-de (Hunspell de_DE) · Ausnahmen: ${ausnahmen.size} (test/listen/rechtschreibung-ausnahmen.txt) · zerlegt erkannt: ${zerlegt.size} Wörter\n\n`;
md += liste.length ? `**${liste.length} unbekannte Wörter** (Tippfehler beheben oder als Fachwort in die Ausnahmeliste):\n\n| Wort | Anzahl | App | Stellen |\n|---|---|---|---|\n` + liste.slice(0, 400).map(([w, e]) => `| ${w} | ${e.n} | ${[...e.apps].join(', ')} | ${[...e.stellen].join('; ').replace(/\|/g, '\\|')} |`).join('\n') + '\n' : '**Kein unbekanntes Wort.**\n';
if (process.argv.includes('--alle')) md += '\n### Nur durch Zerlegung erkannt\n\n' + [...zerlegt.keys()].sort().join(', ') + '\n';
fs.writeFileSync(path.join(AUS, 'rechtschreibung.md'), md);
fs.writeFileSync(path.join(AUS, 'rechtschreibung.json'), JSON.stringify({ ampel: liste.length ? 'rot' : 'gruen', befunde: liste.map(([w, e]) => ({ wort: w, n: e.n, apps: [...e.apps], stellen: [...e.stellen] })) }, null, 1));
console.log(md.split('\n').slice(0, 80).join('\n'));
if (liste.length > 80) console.log('… (alle in ' + path.join(AUS, 'rechtschreibung.md') + ')');
process.exit(liste.length ? 1 : 0);
