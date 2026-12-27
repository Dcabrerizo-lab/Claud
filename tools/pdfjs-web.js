// Repariertes pdf.js für die Browser-Fassung von SoLo Start erzeugen: src/vendor/pdfjs/*.js.gz (Mozilla pdf.js 4.10.38, Apache-2.0; Lizenz in src/lizenzen.html).
// Warum selbst ausliefern: Die Fassung von jsDelivr füllt die Vordrucke der Familienkasse falsch (scripts/pdfjs-xfa.js). Inhalt wie im App-Paket (scripts/build-app.js).
// Aufruf: node tools/pdfjs-web.js          schreibt die Dateien neu (braucht cd app && npm ci)
//         node tools/pdfjs-web.js --pruefen vergleicht nur (test/test-antraege-einbau.js)
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const ROOT = path.join(__dirname, '..'), MODS = path.join(ROOT, 'app', 'node_modules'), ZIEL = path.join(ROOT, 'src', 'vendor', 'pdfjs'), VER = '4.10.38', DATEIEN = ['pdf.min', 'pdf.worker.min'];
// null: Module fehlen
function erzeugen() {
  const pkg = path.join(MODS, 'pdfjs-dist', 'package.json'); if (!fs.existsSync(pkg) || !fs.existsSync(path.join(MODS, 'esbuild'))) return null;
  const v = JSON.parse(fs.readFileSync(pkg, 'utf8')).version; if (v !== VER) throw new Error('pdfjs-dist ' + v + ' statt ' + VER);
  return DATEIEN.map((d) => [d, require(path.join(MODS, 'esbuild')).transformSync(require('../scripts/pdfjs-xfa.js').repariere(fs.readFileSync(path.join(MODS, 'pdfjs-dist', 'legacy', 'build', d + '.mjs'), 'utf8'), d + '.mjs'),
    { format: 'esm', target: ['safari15', 'chrome69'], minify: true, legalComments: 'inline', charset: 'utf8' }).code]);
}
function lies(d) { return zlib.gunzipSync(fs.readFileSync(path.join(ZIEL, d + '.js.gz'))).toString('utf8'); }
module.exports = { erzeugen, lies, DATEIEN };
if (require.main === module) {
  const l = erzeugen(); if (!l) { console.log('app/node_modules fehlt (cd app && npm ci)'); process.exit(1); }
  if (process.argv.includes('--pruefen')) { const alt = l.filter(([d, code]) => lies(d) !== code).map((x) => x[0]); console.log(alt.length ? 'ANDERS: ' + alt : 'gleich'); process.exit(alt.length ? 1 : 0); }
  fs.mkdirSync(ZIEL, { recursive: true }); l.forEach(([d, code]) => fs.writeFileSync(path.join(ZIEL, d + '.js.gz'), zlib.gzipSync(Buffer.from(code, 'utf8'), { level: 9 })));
}
