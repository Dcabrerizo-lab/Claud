#!/usr/bin/env node
// Eigenständige Vorschau von SoLo Start (Design „Stil 4“, Standard seit 14.12.2026) als EINE HTML-Datei, alles eingebettet
// (Sprachen, Daten, Skripte; beim Start wird nichts von fremden Seiten geladen).
// Ohne Lizenz und ohne Personendaten. Nur zum Anklicken am Handy und PC, nicht zum Veröffentlichen.
// Aufruf: node tools/design-vorschau.js <Zieldatei>
'use strict';
const fs = require('fs');
const path = require('path');
const B = require('../scripts/build.js');
const ziel = process.argv[2];
if (!ziel) { console.error('Aufruf: node tools/design-vorschau.js <Zieldatei>'); process.exit(2); }
const r = B.render({ umfang: 'start' });
if (!/classList\.add\('design-weich'\)/.test(r.html)) throw new Error('Design „Stil 4“ fehlt in der Vorschau');
if (/lotse\.profi"\s*:/.test(r.html)) throw new Error('Vorschau darf keine Lizenz enthalten');
const { html, hashes } = B.ohneInline(r.html);
const doc = B.webDokument(html, B.webCsp(hashes));
fs.mkdirSync(path.dirname(path.resolve(ziel)), { recursive: true });
fs.writeFileSync(ziel, doc);
console.log('Vorschau geschrieben:', ziel, (Buffer.byteLength(doc) / 1024).toFixed(0), 'KB');
