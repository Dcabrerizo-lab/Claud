#!/usr/bin/env node
// Texte je Sprache für die muttersprachliche Prüfung ausgeben (Fahrplan Stufe 1d, 10.12.2026)
// Je Sprache eine CSV-Datei (UTF-8 mit BOM, Trennzeichen „;“, öffnet direkt in Excel/LibreOffice):
//   Vorrang | Bereich | Schlüssel | Deutsch | Übersetzung | Fehler? (ja/nein) | Bessere Fassung | Anmerkung
// Quelle: src/lang/<l>.json und src/lang/<bereich>/<l>.json, jeweils gegen die deutsche Datei daneben.
// Nicht dabei: Einfache Sprache und Sie-Form (Varianten des Deutschen), Suchwörter (keine Sätze), Texte, die gleich wie das Deutsche sind.
// Dazu eine Übersicht (uebersicht.csv) mit Zahl der Texte und Wörter je Sprache, als Grundlage für Angebote von Übersetzern.
// Aufruf: node tools/sprachpruefung-export.js <Zielordner> [sprache …]   (ohne Sprachen: alle)
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const LANG = path.join(ROOT, 'src', 'lang');
const OHNE = new Set(['einfach', 'sie', 'suche']);
// Vorrang 2: Bereiche, die in der Store-Fassung (Start-Version) noch ausgeblendet sind (docs/UMFANG-START.md: Geld und Schulden,
// Haushaltsplan, Ich ziehe aus). Alles andere Vorrang 1 = zuerst prüfen.
const SPAETER = new Set(['schulden', 'haushalt', 'ausziehen']);
const NAMEN = { ar: 'Arabisch', en: 'Englisch', 'fa-AF': 'Dari', fa: 'Farsi', fr: 'Französisch', pl: 'Polnisch', ps: 'Paschtu', ro: 'Rumänisch', ru: 'Russisch', so: 'Somali', tr: 'Türkisch', uk: 'Ukrainisch' };

const ziel = process.argv[2];
if (!ziel) { console.log('Aufruf: node tools/sprachpruefung-export.js <Zielordner> [sprache …]'); process.exit(2); }
const sprachen = process.argv.slice(3).length ? process.argv.slice(3) : Object.keys(NAMEN);

const lies = (p) => { try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch (e) { return null; } };
const flach = (o, pre, out) => { for (const [k, v] of Object.entries(o || {})) { const kk = pre ? pre + '.' + k : k; if (v && typeof v === 'object') flach(v, kk, out); else if (typeof v === 'string') out[kk] = v; } return out; };
const vr = (r) => (SPAETER.has(r.bereich) ? 2 : 1);
const csv = (x) => '"' + String(x == null ? '' : x).replace(/"/g, '""').replace(/\r?\n/g, ' ') + '"';
const woerter = (s) => (String(s).replace(/<[^>]+>|\{[^}]+\}/g, ' ').match(/[\p{L}\p{N}]+/gu) || []).length;

// Bereiche: Hauptdatei und Unterordner mit de.json
const bereiche = [['Allgemein', LANG]];
for (const e of fs.readdirSync(LANG, { withFileTypes: true })) {
  if (e.isDirectory() && !OHNE.has(e.name) && fs.existsSync(path.join(LANG, e.name, 'de.json'))) bereiche.push([e.name, path.join(LANG, e.name)]);
}

function zeilen(l) {
  const out = [];
  for (const [bereich, dir] of bereiche) {
    const de = flach(lies(path.join(dir, 'de.json')), '', {}), x = flach(lies(path.join(dir, l + '.json')), '', {});
    for (const k of Object.keys(de)) {
      if (k.startsWith('meta.') || !(k in x)) continue;
      if (x[k] === de[k] || !String(de[k]).trim()) continue; // unverändert übernommen (Eigennamen, Paragrafen) oder leer
      out.push({ bereich, k, de: de[k], x: x[k] });
    }
  }
  return out;
}

fs.mkdirSync(ziel, { recursive: true });
const ueb = [['Sprache', 'Code', 'Texte', 'Wörter (Deutsch)', 'davon Vorrang 1: Texte', 'davon Vorrang 1: Wörter', 'Datei'].map(csv).join(';')];
for (const l of sprachen) {
  if (!NAMEN[l]) { console.log('Unbekannte Sprache: ' + l); process.exit(2); }
  const z = zeilen(l);
  const datei = 'SoLo-Sprachpruefung-' + NAMEN[l] + '-' + l + '.csv';
  const kopf = ['Vorrang', 'Bereich', 'Schlüssel', 'Deutsch', 'Übersetzung (' + NAMEN[l] + ')', 'Fehler? (ja/nein)', 'Bessere Fassung', 'Anmerkung'].map(csv).join(';');
  fs.writeFileSync(path.join(ziel, datei), '﻿' + [kopf].concat(z.sort((a, b) => vr(a) - vr(b)).map((r) => [vr(r), r.bereich, r.k, r.de, r.x, '', '', ''].map(csv).join(';'))).join('\r\n') + '\r\n');
  const w = z.reduce((s, r) => s + woerter(r.de), 0), z1 = z.filter((r) => vr(r) === 1), w1 = z1.reduce((s, r) => s + woerter(r.de), 0);
  ueb.push([NAMEN[l], l, z.length, w, z1.length, w1, datei].map(csv).join(';'));
  console.log(NAMEN[l].padEnd(12) + String(z.length).padStart(6) + ' Texte ' + String(w).padStart(8) + ' Wörter, Vorrang 1: ' + String(w1).padStart(7) + ' Wörter  → ' + datei);
}
fs.writeFileSync(path.join(ziel, 'uebersicht.csv'), '﻿' + ueb.join('\r\n') + '\r\n');
