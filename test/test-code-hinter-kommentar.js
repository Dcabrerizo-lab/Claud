// [code-hinter-kommentar] Fehlerart „Zusammenführungs-Umbruch“ (Prüfer-Fund 13.12.2026): Beim Zusammenführen rutschte Code an das Ende einer
// Kommentarzeile und wurde dadurch nie ausgeführt (src/weitergabe.js: label for=kwImpName fehlte; src/app.js: Rückkehr aus dem Pflege-Ergebnis
// scrollte/fokussierte nicht mehr). Der Test sucht in allem ausgelieferten Code (src/, erweiterungen/, scripts/) Kommentare, die wie Code aussehen:
// Methodenaufruf mit Argumenten und Semikolon, „if (…) {“ oder „var/let/const x = …;“. Prosa mit „f()“ ohne Argumente zählt nicht.
// Dazu die Gegenprobe: der Detektor erkennt die beiden echten Fälle von damals, und der Name im Import ist wieder beschriftet.
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
let n = 0, f = 0;
const ck = (name, ok, info) => { n++; if (!ok) { f++; console.log('FAIL [code-hinter-kommentar] ' + name + (info !== undefined ? ' -> ' + JSON.stringify(info).slice(0, 600) : '')); } };
const RE = [/[\w$\]]\.[\w$]+\([^()\s][^()]*(\([^()]*\))?[^()]*\)\s*;/, /\bif\s*\([^)]*\)\s*\{/, /\b(var|let|const)\s+[\w$]+\s*=\s*[^;]+;/];
// Kommentartext einer Zeile (außerhalb von Strings und Regex), sonst null
function kommentar(z) {
  let q = null;
  for (let j = 0; j < z.length; j++) {
    const c = z[j];
    if (q) { if (c === '\\') j++; else if (c === q) q = null; continue; }
    if (c === '/' && z[j + 1] === '/' && z[j - 1] !== ':') return z.slice(j + 2);
    if (c === "'" || c === '"' || c === '`') q = c;
    else if (c === '/' && /[=(,:!&|?{};]\s*$/.test(z.slice(0, j))) { // Regex-Literal überspringen
      for (j++; j < z.length && z[j] !== '/'; j++) { if (z[j] === '\\') j++; else if (z[j] === '[') { while (j < z.length && z[j] !== ']') { if (z[j] === '\\') j++; j++; } } }
    }
  }
  return null;
}
const verdaechtig = (z) => { const k = kommentar(z); return k !== null && RE.some((r) => r.test(k)); };
// Gegenprobe: die beiden echten Fälle und Prosa
ck('Detektor erkennt Fall weitergabe.js', verdaechtig("    if (rs) ni.value = x; // Vorschlag mit Datum (Verwechslung) ni.setAttribute('autocomplete', 'off'); nl.setAttribute('for', 'kwImpName');"));
ck('Detektor erkennt Fall app.js', verdaechtig("    if (karte) karteAuf(karte.id); // zurück in die aufgeklappte Karte if (el) { try { el.scrollIntoView({ block: 'center' }); } catch (e) {} }"));
ck('Detektor lässt Prosa stehen', !verdaechtig('  // Der Plan liest und schreibt sie über ctx.daten() / ctx.setze(); vorhandene Werte nur nach Rückfrage.') && !verdaechtig("  // briefOeffnen('pk') übergibt die Antworten") && !verdaechtig("  var u = 'https://x.de/a'; // Quelle"));
const dateien = [];
for (const d of ['src', 'erweiterungen', 'scripts']) for (const x of fs.readdirSync(path.join(ROOT, d))) if (x.endsWith('.js')) dateien.push(path.join(d, x));
const funde = [];
for (const d of dateien) fs.readFileSync(path.join(ROOT, d), 'utf8').split('\n').forEach((z, i) => { if (verdaechtig(z)) funde.push(d + ':' + (i + 1) + ': ' + z.trim().slice(0, 120)); });
ck('kein Code hinter einem //-Kommentar (' + dateien.length + ' Dateien)', funde.length === 0, funde);
// Folge des Einzelfalls: Name-Feld im Import ist beschriftet
const wg = fs.readFileSync(path.join(ROOT, 'src', 'weitergabe.js'), 'utf8');
ck("Import: nl.setAttribute('for', 'kwImpName') steht als Code", wg.split('\n').some((z) => /nl\.setAttribute\('for', 'kwImpName'\)/.test(z) && !/\/\/.*nl\.setAttribute/.test(z)));
console.log((f ? 'FEHLER' : 'OK') + ' [code-hinter-kommentar] ' + (n - f) + '/' + n);
process.exit(f ? 1 : 0);
