#!/usr/bin/env node
// Eigenständige Vorschau des Testdesigns „Stil 4 – weich und übersichtlich“ (src/design.js): SoLo Start als EINE HTML-Datei, alles eingebettet
// (Sprachen, Daten, Skripte; beim Start wird nichts von fremden Seiten geladen), Testdesign standardmäßig an (abschaltbar wie in der App).
// Ohne Lizenz und ohne Personendaten. Nur zum Anklicken am Handy und PC, nicht zum Veröffentlichen.
// Aufruf: node tools/design-vorschau.js <Zieldatei>
'use strict';
const fs = require('fs');
const path = require('path');
const B = require('../scripts/build.js');
const ziel = process.argv[2];
if (!ziel) { console.error('Aufruf: node tools/design-vorschau.js <Zieldatei>'); process.exit(2); }
const r = B.render({ umfang: 'start', designAn: true });
if (!/\/\*DESIGN-STANDARD\*\//.test(fs.readFileSync(path.join(B.ROOT, 'src', 'design.js'), 'utf8'))) throw new Error('Marke fehlt in src/design.js');
if (!/var STANDARD = true;/.test(r.html)) throw new Error('Testdesign ist in der Vorschau nicht als Standard gesetzt');
if (/lotse\.profi"\s*:/.test(r.html)) throw new Error('Vorschau darf keine Lizenz enthalten');
const { html, hashes } = B.ohneInline(r.html);
const doc = B.webDokument(html, B.webCsp(hashes));
fs.mkdirSync(path.dirname(path.resolve(ziel)), { recursive: true });
fs.writeFileSync(ziel, doc);
console.log('Vorschau geschrieben:', ziel, (Buffer.byteLength(doc) / 1024).toFixed(0), 'KB');
