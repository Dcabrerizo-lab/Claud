// Breite Haushalte für alle Anträge, Marke [antrag-breite] (Mutationstest „Anträge“, 28.12.2026): Zu jedem festen Zufallshaushalt (test/breite-antraege.js, test/breite-schirme.js) steht eine Prüfzahl über alles,
// was herauskommt, in test/daten/antrag-breite.json. Ändert sich irgendwo eine Zeile, eine Person, ein Betrag, ein Tag, ein Kreuz oder ein Bildschirm, wird der Test rot. Er zeigt, DASS sich etwas ändert,
// nicht ob es richtig ist: Richtigkeit prüfen test/test-antrag-herkunft.js (Eintrag = Eingabe) und die Tests je Antrag. Ablauf bei Rot:
//   1. node test/test-antrag-breite.js wohngeld --gegen <Commit davor>   zeigt die geänderten Zeilen (ohne Commit: HEAD, also deine Änderung)
//   2. Jede Art Zeile ansehen. Gewollt? node test/test-antrag-breite.js wohngeld --neu
// Aufruf: node test/test-antrag-breite.js [Einheit,…] [k/n]
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto'), { execFileSync } = require('child_process'), ROOT = path.join(__dirname, '..'), DATEI = path.join(__dirname, 'daten/antrag-breite.json');
const args = process.argv.slice(2), NEU = args.includes('--neu'), gi = args.indexOf('--gegen'), GEGEN = gi < 0 ? '' : args[gi + 1] && !/^--/.test(args[gi + 1]) ? args[gi + 1] : 'HEAD', teil = args.map((x) => /^(\d+)\/(\d+)$/.exec(x)).find(Boolean), NUR = (args.find((x, i) => /^[a-z][a-z,-]+$/.test(x) && !(gi >= 0 && i === gi + 1)) || '').split(',').filter(Boolean);
const quellen = [require('./breite-antraege.js'), require('./breite-schirme.js'), require('./breite-pdf.js'), require('./breite-akte.js')], einheiten = (ort) => [].concat(...quellen.map((q) => q.einheiten((p) => require(path.join(ort, 'src', p)))));
(async () => {
  const alle = einheiten(ROOT), dran = alle.filter((u, i) => (!NUR.length || NUR.includes(u.name)) && (!teil || i % +teil[2] === +teil[1] - 1)), soll = fs.existsSync(DATEI) ? JSON.parse(fs.readFileSync(DATEI, 'utf8')) : {};
  if (NUR.some((x) => !alle.some((u) => u.name === x))) { console.log('Unbekannt: ' + NUR.join() + ' (gibt es: ' + alle.map((u) => u.name).join(', ') + ')'); process.exit(2); }
  if (GEGEN) {
    const tmp = fs.mkdtempSync(path.join(require('os').tmpdir(), 'breite-')); execFileSync('sh', ['-c', 'git archive "$1" src | tar x -C "$2"', '-', GEGEN, tmp], { cwd: ROOT }); fs.symlinkSync(path.join(ROOT, 'node_modules'), path.join(tmp, 'node_modules')); const vor = einheiten(tmp); let n = 0;
    for (const u of dran) for (let i = 0; i < u.haushalte && n < 60; i++) { const a = [], b = []; await vor.find((x) => x.name === u.name).lauf(i, (z) => a.push(z)); await u.lauf(i, (z) => b.push(z)); const k = a.findIndex((z, j) => z !== b[j]); if (k < 0 && a.length === b.length) continue; const x = a[k] || '(nichts)', y = b[k] || '(nichts)'; let p = 0; while (p < x.length && x[p] === y[p]) p++; n++; console.log(u.name + ' ' + i + ', Zeile ' + k + ' „' + y.slice(0, 40).replace(/\n/g, ' ') + '“\n  vorher …' + x.slice(Math.max(0, p - 80), p + 160).replace(/\n/g, ' ') + '\n  jetzt  …' + y.slice(Math.max(0, p - 80), p + 160).replace(/\n/g, ' ')); }
    fs.rmSync(tmp, { recursive: true, force: true }); console.log(n ? n + ' Haushalte anders (je Haushalt nur die erste Zeile)' : 'nichts anders'); process.exit(0);
  }
  let n = 0, rot = 0, zeilen = 0; const krach = new Set();
  for (const u of dran) {
    const ist = []; for (let i = 0; i < u.haushalte; i++) { const h = crypto.createHash('sha256'); await u.lauf(i, (z) => { zeilen++; h.update(z + '\n'); const f = /FEHLER [^"\n]*/.exec(z); if (f) krach.add(u.name + ' ' + i + ': ' + f[0]); }); ist.push(h.digest('hex').slice(0, 8)); } n++;
    if (NEU) { soll[u.name] = ist; continue; } const l = ist.map((x, i) => (x === (soll[u.name] || [])[i] ? -1 : i)).filter((i) => i >= 0); if (l.length || (soll[u.name] || []).length !== ist.length) { rot++; console.log('FAIL [antrag-breite] ' + u.name + ': bei ' + l.length + ' von ' + ist.length + ' Haushalten kommt etwas anderes heraus (' + l.slice(0, 6).join(', ') + '). Ansehen: node test/test-antrag-breite.js ' + u.name + ' --gegen HEAD   Gewollt: --neu'); }
  }
  n++; if (krach.size) { rot++; console.log('FAIL [antrag-breite] Absturz beim Rechnen oder Tippen: ' + [...krach].slice(0, 5).join(' | ')); } if (!teil && !NUR.length || teil) { n++; if (zeilen < 4000) { rot++; console.log('FAIL [antrag-breite] Test prüft zu wenig: ' + zeilen); } }
  if (NEU) { fs.writeFileSync(DATEI, '{\n' + Object.keys(soll).filter((k) => alle.some((u) => u.name === k)).sort().map((k) => JSON.stringify(k) + ': ' + JSON.stringify(soll[k])).join(',\n') + '\n}\n'); console.log('festgehalten: ' + dran.map((u) => u.name).join(', ')); process.exit(rot ? 1 : 0); }
  console.log(rot ? rot + ' von ' + n + ' Prüfungen FEHLGESCHLAGEN (antrag-breite)' : 'Breite Haushalte: alle ' + n + ' Prüfungen bestanden (' + zeilen + ' Ergebnisse verglichen)'); process.exit(rot ? 1 : 0);
})().catch((x) => { console.log('FAIL [antrag-breite] ' + x.stack); process.exit(1); });
