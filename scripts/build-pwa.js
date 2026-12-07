// Baut die installierbare Web-App (PWA) für Windows, Linux, Mac und Tablets (docs/PWA.md; Plan: docs/ERWEITERUNGEN-PLAN.md,
// „Übernächstes Update“, Entscheidung David 02.12.2026). Eigene Ausgabe dist/pwa/<Ordner>/, damit die normale Web-Datei
// (scripts/build.js), die Start-Version und die Store-Apps (scripts/build-app.js) unverändert bleiben.
// Schalter: Die PWA entsteht nur mit diesem Skript (npm run build:pwa). Veröffentlicht wird sie erst, wenn jemand den Ordner
// auf GitHub Pages legt (docs/PWA.md, „Freischalten“). Dieses Skript veröffentlicht nichts.
//
// Je Ziel ein Ordner mit:
//  - index.html: dieselbe App wie dist/<Datei>.html, im Kopf Manifest und Symbole, am Ende src/pwa/registrierung.js
//    (unter derselben CSP: auch dieses Skript nur über seine SHA-256-Prüfsumme)
//  - manifest.webmanifest: Name, Kennung (id), Symbole; eigene Kennung je Ziel, damit SoLo und SoLo Pflege & Rente getrennte Apps sind
//  - sw.js: src/pwa/sw.js mit Cache-Namen (Fassung + Prüfsumme der Dateien) und Dateiliste
//  - symbole/: aus den App-Symbolen (tools/mkicon-pwa.py)
// Aufruf: node scripts/build-pwa.js [solo] [start] [pflege]   (ohne Angabe: solo)
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { render, ohneInline, webCsp, webDokument, ROOT } = require('./build.js');

const PWA = path.join(ROOT, 'src', 'pwa');
// Ziele. SoLo Pflege & Rente bewusst als eigene App (eigener Name, eigene Kennung, eigenes Symbol, eigener Ordner und Cache),
// genau wie in den Stores (com.Sozialleistungslotse.pflege). Gemeinsam auf einer Herkunft stören sie sich nicht:
// jeder Ordner hat seinen eigenen Service Worker (scope ./) und löscht nur Caches mit seinem eigenen Präfix.
const ZIELE = {
  solo: { variante: 'solo', umfang: 'voll', ordner: 'solo', id: 'solo', symbol: 'solo',
    beschreibung: 'Orientierungscheck für Sozialleistungen. Offline, ohne Anmeldung, alle Angaben bleiben auf dem Gerät.' },
  start: { variante: 'solo', umfang: 'start', ordner: 'solo-start', id: 'solo-start', symbol: 'solo',
    beschreibung: 'Orientierungscheck für Sozialleistungen. Offline, ohne Anmeldung, alle Angaben bleiben auf dem Gerät.' },
  pflege: { variante: 'pflege', umfang: 'voll', ordner: 'pflege', id: 'solo-pflege', symbol: 'pflege',
    beschreibung: 'Orientierung zu Pflege, Rente und Sozialleistungen. Offline, ohne Anmeldung, alle Angaben bleiben auf dem Gerät.' }
};
const SYMBOLE = (s) => [
  { src: 'symbole/' + s + '-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
  { src: 'symbole/' + s + '-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
  { src: 'symbole/' + s + '-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
];

function manifest(ziel, vari) {
  return {
    id: ziel.id,
    name: vari.name,
    short_name: vari.kurzname,
    description: ziel.beschreibung,
    lang: 'de',
    dir: 'ltr',
    start_url: './',
    scope: './',
    display: 'standalone',
    background_color: '#fffaf3', // --bg der App (src/template.html)
    theme_color: '#fffaf3',
    icons: SYMBOLE(ziel.symbol)
  };
}

// Baut ein Ziel nach <aus>/<Ordner> und gibt die Dateiliste zurück. opts.render: fertiges render()-Ergebnis (Tests)
function bauen(name, aus, opts = {}) {
  const ziel = ZIELE[name];
  if (!ziel) throw new Error('Unbekanntes PWA-Ziel: ' + name + ' (bekannt: ' + Object.keys(ZIELE).join(', ') + ')');
  const r = opts.render || render({ variante: ziel.variante, umfang: ziel.umfang });
  const vari = r.variante;
  const reg = fs.readFileSync(path.join(PWA, 'registrierung.js'), 'utf8');
  const { html, hashes } = ohneInline(r.html + '\n<script>\n' + reg + '</script>');
  const kopf = '<link rel="manifest" href="manifest.webmanifest">\n<link rel="icon" type="image/png" sizes="192x192" href="symbole/' + ziel.symbol + '-192.png">\n' +
    '<link rel="apple-touch-icon" href="symbole/' + ziel.symbol + '-180.png">\n<meta name="apple-mobile-web-app-title" content="' + vari.kurzname + '">\n';
  const dateien = {
    'index.html': webDokument(html, webCsp(hashes), kopf),
    'manifest.webmanifest': JSON.stringify(manifest(ziel, vari), null, 2) + '\n'
  };
  ['192', '512', 'maskable-512', '180'].forEach((g) => { dateien['symbole/' + ziel.symbol + '-' + g + '.png'] = fs.readFileSync(path.join(PWA, 'symbole', ziel.symbol + '-' + g + '.png')); });
  // Cache-Name: Kennung, Fassung und Prüfsumme aller Dateien. Ändert sich eine Datei, ändert sich sw.js, und der Browser bietet die neue Fassung an.
  const h = crypto.createHash('sha256');
  Object.keys(dateien).sort().forEach((f) => { h.update(f); h.update(dateien[f]); });
  const cache = 'pwa:' + ziel.id + '@' + require(path.join(ROOT, 'package.json')).version + '-' + h.digest('hex').slice(0, 12);
  const sw = fs.readFileSync(path.join(PWA, 'sw.js'), 'utf8');
  if (!sw.includes("'/*CACHE*/'") || !sw.includes('/*DATEIEN*/[]')) throw new Error('Marken /*CACHE*/ oder /*DATEIEN*/ fehlen in src/pwa/sw.js');
  dateien['sw.js'] = sw.replace("'/*CACHE*/'", () => JSON.stringify(cache)).replace('/*DATEIEN*/[]', () => JSON.stringify(Object.keys(dateien).sort()));
  const ordner = path.join(aus, ziel.ordner);
  fs.rmSync(ordner, { recursive: true, force: true });
  Object.keys(dateien).forEach((f) => { fs.mkdirSync(path.dirname(path.join(ordner, f)), { recursive: true }); fs.writeFileSync(path.join(ordner, f), dateien[f]); });
  return { ordner, cache, dateien: Object.keys(dateien).sort(), name: vari.name };
}

module.exports = { bauen, manifest, ZIELE };
if (require.main === module) {
  const namen = process.argv.slice(2);
  (namen.length ? namen : ['solo']).forEach((n) => {
    const e = bauen(n, path.join(ROOT, 'dist', 'pwa'));
    console.log('PWA (' + e.name + '): ' + path.relative(ROOT, e.ordner) + '/ – ' + e.dateien.length + ' Dateien, Cache ' + e.cache);
  });
}
