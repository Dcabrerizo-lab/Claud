// Abdeckung der Ablauf-Dateien durch die Ablauf-Tests (Hilfe zum Mutationstest Abläufe, Qualitätstor Punkt 3, Issue #357):
// Fehler in Zeilen, die kein Ablauf-Test je ausführt, überleben sicher. Diese Auswertung zeigt solche Zeilen je Datei, ohne einen einzigen
// Mutationslauf: Tests einmal mit NODE_V8_COVERAGE laufen lassen (die Seiten-Skripte in JSDOM werden mitgezählt), dann auswerten.
//
//   NODE_V8_COVERAGE=/tmp/cov node test/test-kette-pflege.js   (für jeden Ablauf-Test, Ordner vorher leeren)
//   node tools/abdeckung-ablaeufe.js /tmp/cov [erweiterungen/vorschau.js] [--zeilen]
// Ausgabe: je Datei Zahl der möglichen Fehler (wie tools/mutation-ablaeufe.js) und davon in nie ausgeführten Zeilen; mit --zeilen die Zeilen.
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const COV = process.argv[2];
const NUR = process.argv.slice(3).filter((a) => !a.startsWith('--'));
const ZEILEN = process.argv.includes('--zeilen');
if (!COV) { console.log('Aufruf: node tools/abdeckung-ablaeufe.js <cov-Ordner> [datei] [--zeilen]'); process.exit(2); }

// Skripte der fertigen Seiten (Inhalt zwischen <script> und </script>), nach Länge
const skripte = new Map();
for (const d of fs.readdirSync(path.join(ROOT, 'dist')).filter((x) => x.endsWith('.html'))) {
  const t = fs.readFileSync(path.join(ROOT, 'dist', d), 'utf8'); const re = /<script\b[^>]*>([\s\S]*?)<\/script>/g; let m;
  while ((m = re.exec(t))) { const s = m[1]; if (s.length < 1000) continue; const l = skripte.get(s.length) || []; if (!l.includes(s)) l.push(s); skripte.set(s.length, l); }
}
// Abdeckung je Skripttext: Liste [start, ende, zahl] (Blockabdeckung, kleinste umfassende Spanne zählt), zusammengeführt über alle Läufe
const abd = new Map(); // text → Array von Spannenlisten
const knoten = new Map(); // Datei (relativ) → Array von Spannenlisten (Modul direkt in Node geladen; Versatz = Quelltext)
for (const f of fs.readdirSync(COV)) {
  let r; try { r = JSON.parse(fs.readFileSync(path.join(COV, f), 'utf8')).result; } catch (e) { continue; }
  for (const s of r) {
    if (s.url.startsWith('node:') || s.url.includes('node_modules')) continue;
    const spannen = s.functions.flatMap((fn) => fn.ranges.map((x) => [x.startOffset, x.endOffset, x.count]));
    if (s.url.startsWith('file://')) { const rel = path.relative(ROOT, s.url.slice(7)); const l = knoten.get(rel) || []; l.push(spannen); knoten.set(rel, l); continue; }
    const len = Math.max(0, ...spannen.map((x) => x[1]));
    const kand = skripte.get(len); if (!kand || kand.length !== 1) continue;
    const l = abd.get(kand[0]) || []; l.push(spannen); abd.set(kand[0], l);
  }
}
function ausgefuehrt(text, off, listen) {
  for (const spannen of listen || abd.get(text) || []) {
    let best = null;
    for (const sp of spannen) if (sp[0] <= off && off < sp[1] && (!best || sp[1] - sp[0] < best[1] - best[0])) best = sp;
    if (best && best[2] > 0) return true;
  }
  return false;
}
// Fehlerliste wie im verbindlichen Lauf
const liste = execFileSync(process.execPath, [path.join(__dirname, 'mutation-ablaeufe.js')], { cwd: ROOT, env: Object.assign({}, process.env, { MUT_LISTE: '1', MUT_ANZAHL: '0', MUT_NUR: '' }), maxBuffer: 64 << 20 }).toString();
const re = /^(\S+):(\d+) Sp\. (\d+) Nr\. (\d+) {2}(.+?) {2}\| /;
const jeDatei = {};
for (const z of liste.split('\n')) { const m = re.exec(z); if (m) (jeDatei[m[1]] = jeDatei[m[1]] || []).push({ zeile: +m[2], spalte: +m[3], art: m[5] }); }
for (const datei of Object.keys(jeDatei)) {
  if (NUR.length && !NUR.includes(datei)) continue;
  const q = fs.readFileSync(path.join(ROOT, datei), 'utf8').split('\n');
  // Skript finden, das die Datei enthält (lange eindeutige Zeile), Zeilen der Reihe nach zuordnen
  let text = null;
  const lang = q.map((x) => x.trim()).filter((x) => x.length > 60 && !x.startsWith('//')).slice(0, 40);
  let bestN = 0;
  for (const t of abd.keys()) { const n = lang.filter((a) => t.includes(a)).length; if (n > bestN) { bestN = n; text = t; } }
  if (bestN < lang.length / 2) text = null;
  const anker = text ? lang.filter((a) => text.indexOf(a) >= 0 && text.indexOf(a, text.indexOf(a) + 1) < 0) : [];
  if (!anker.length) text = null;
  const qText = q.join('\n'), zAnf = []; { let o = 0; for (const z of q) { zAnf.push(o); o += z.length + 1; } }
  const pos = {};
  let c = text ? text.indexOf(anker[0]) : -1; const start = text ? q.findIndex((x) => x.trim() === anker[0]) : q.length;
  for (let i = start; i < q.length; i++) { const t = q[i].trim(); if (!t) continue; const a = text.indexOf(t, c); if (a < 0 || a - c > 20000) continue; pos[i + 1] = a; c = a + t.length; }
  c = text ? text.indexOf(anker[0]) : 0;
  for (let i = text ? start - 1 : -1; i >= 0; i--) { const t = q[i].trim(); if (!t) continue; const a = text.lastIndexOf(t, c - 1); if (a < 0 || c - a > 20000) continue; pos[i + 1] = a; c = a; }
  const tot = [], unbek = [];
  for (const f of jeDatei[datei]) {
    const ein = q[f.zeile - 1].length - q[f.zeile - 1].trimStart().length;
    const inNode = knoten.has(datei) && ausgefuehrt(qText, zAnf[f.zeile - 1] + f.spalte, knoten.get(datei));
    if (inNode) continue;
    const p = pos[f.zeile]; if (p === undefined) { if (!knoten.has(datei)) unbek.push(f); else tot.push(f); continue; }
    if (!ausgefuehrt(text, p + Math.max(0, f.spalte - ein))) tot.push(f);
  }
  const n = jeDatei[datei].length;
  console.log(datei + ': ' + n + ' mögliche Fehler, davon in nie ausgeführtem Code ' + tot.length + ' (' + Math.round(100 * tot.length / n) + ' %), nicht zuordenbar ' + unbek.length);
  if (ZEILEN) {
    const zz = {}; for (const f of tot) (zz[f.zeile] = zz[f.zeile] || []).push(f);
    for (const z of Object.keys(zz).map(Number).sort((a, b) => a - b)) console.log('  ' + z + ' (' + zz[z].length + ')  ' + q[z - 1].trim().slice(0, 130));
  }
}
