// Wächter: Hinter einem Zeilenkommentar, der hinter Code steht, darf kein weiterer Code stehen. Er läuft sonst nie (Fund 25.12.2026: Regel „_kinder“ in src/wbs-antrag.js). Aufruf: node test/test-auskommentiert.js
'use strict';
const fs = require('fs'), path = require('path'), espree = require('espree'), SRC = path.join(__dirname, '..', 'src'), OPT = { ecmaVersion: 2022, sourceType: 'script' };
let n = 0, rot = 0; const ck = (t, ok, info) => { n++; if (!ok) { rot++; console.log('FAIL [auskommentiert] ' + t + (info ? ' – ' + info : '')); } };
// Ein Stück des Kommentars bis zu einem ; oder }, das sich als JavaScript lesen lässt, ist Code, auch wenn danach noch Text kommt. Ein Wort oder Beispiel mitten im Satz ist keiner
function code(k) {
  const t = k.trim(); if (!/[;}]/.test(t)) return '';
  for (const m of t.matchAll(/(^|[\s.;}])((?:if|for|while|switch)\s*\(|(?:return|var|throw|else|delete)\b|[A-Za-z_$][\w$.[\]]*(?:\(|\s*=[^=>]|\+\+))/g)) { const rest = t.slice(m.index + m[1].length).replace(/^else\b/, ''); for (const e of rest.matchAll(/[;}]+/g)) { const stueck = rest.slice(0, e.index + e[0].length); try { espree.parse('(function () {' + stueck + '\n})', OPT); return stueck; } catch (_) { /* Text */ } } }
  return '';
}
function funde(text) { const z = text.split('\n'); return espree.parse(text, Object.assign({ comment: true, loc: true }, OPT)).comments.filter((c) => c.type === 'Line' && z[c.loc.start.line - 1].slice(0, c.loc.start.column).trim() && code(c.value)).map((c) => c.loc.start.line + ': ' + code(c.value).slice(0, 80)); }
ck('erkennt den echten Fall', funde("function f(k) {\n  if (k) return 1; // Zwillinge möglich if (/_kinder$/.test(k)) return !k.length && !k.b;\n}").length === 1); ck('erkennt Code mit Text dahinter', funde('var a = 1; // Hinweis if (a) return 2; // mehr Text').length === 1 && funde('f(1); // Rest g(2); und dann geht der Satz weiter').length === 1); ck('erkennt Aufruf und Zuweisung', funde("var a = 1; // Hinweis dazu('x', a);\nvar b = 2; // Rest a.b = 3;").length === 2);
ck('Text, Beispiel und Zeichenkette sind kein Code', !funde("var a = 'http://x'; // frisch() gilt im Monat; danach return\nvar b = 1; // [id, wenn(k)] → { id, wert }\n// if (a) return;\nvar c = 2; // z. B. „nein“ (siehe oben)").length);
const dateien = fs.readdirSync(SRC).filter((f) => /\.js$/.test(f)).concat(fs.existsSync(path.join(SRC, 'fragen')) ? fs.readdirSync(path.join(SRC, 'fragen')).filter((f) => /\.js$/.test(f)).map((f) => 'fragen/' + f) : []);
dateien.forEach((f) => { const x = funde(fs.readFileSync(path.join(SRC, f), 'utf8')); ck(f + ': kein Code hinter einem Kommentar', !x.length, x.join(' | ')); }); ck('Dateien gefunden', dateien.length > 15);
console.log(rot ? rot + ' von ' + n + ' Prüfungen FEHLGESCHLAGEN' : 'Auskommentierter Code: ' + n + ' Prüfungen bestanden (' + dateien.length + ' Dateien)'); process.exit(rot ? 1 : 0);
