// Datenschutzerklärungen und Bausteine des nächsten Updates (PR #245): Die Absätze zu „Werte vom Kontoauszug übernehmen“, „Dokument-Scanner“,
// „Amtliches PDF-Formular ausfüllen“ und „Installierbare Web-App“ stehen schon in den Seiten, sind aber mit hidden verborgen,
// solange der Baustein nicht freigeschaltet ist (Schalter in scripts/build.js UMFAENGE.start bzw. PWA-Ordner auf GitHub Pages,
// docs/PWA.md „Freischalten“). Wird ein Schalter umgelegt, ohne den Absatz sichtbar zu machen (oder umgekehrt), wird dieser Test rot.
// Geprüft in Hauptordner, site/ und docs/ (gleich) für SoLo (Android/Web, iOS; Du) und SoLo Pflege & Rente (Android/Web und iOS, gleicher Text; Sie, nur PWA).
'use strict';
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');
const B = require('../scripts/build.js');
const ROOT = path.join(__dirname, '..');
let n = 0, f = 0;
const ok = (name, c, info) => { n++; if (!c) { f++; console.log('FEHLER', name, info !== undefined ? JSON.stringify(info).slice(0, 300) : ''); } };

const start = B.UMFAENGE.start;
const an = {
  kontoauszug: start.kontoauszug !== false,
  pdfAusfuellen: start.pdfAusfuellen !== false && start.ausfuellhilfe !== false,
  // Dokument-Scanner (docs/DOKUMENT-SCANNER.md): Schalter so, wie die Store-Fassung ihn baut (SoLo: Start-Version; Pflege & Rente: eigener Schalter)
  dokumentScanner: B.variante('solo', 'start').umfang.dokumentScanner !== false,
  dokumentScannerPflege: B.variante('pflege').umfang.dokumentScanner !== false,
  pwa: fs.existsSync(path.join(ROOT, 'docs', 'app', 'manifest.webmanifest')),
  pwaPflege: fs.existsSync(path.join(ROOT, 'docs', 'app-pflege', 'manifest.webmanifest')),
};
const SEITEN = [
  ['datenschutz.html', { kontoauszug: an.kontoauszug, pdfAusfuellen: an.pdfAusfuellen, dokumentScanner: an.dokumentScanner, pwa: an.pwa }, /\bdu\b|\bdein/i],
  ['datenschutz-ios.html', { kontoauszug: an.kontoauszug, pdfAusfuellen: an.pdfAusfuellen, dokumentScanner: an.dokumentScanner, pwa: an.pwa }, /\bdu\b|\bdein/i],
  ['datenschutz-pflege.html', { dokumentScanner: an.dokumentScannerPflege, pwa: an.pwaPflege }, /\bSie\b|\bIhre?\b/],
  ['datenschutz-pflege-ios.html', { dokumentScanner: an.dokumentScannerPflege, pwa: an.pwaPflege }, /\bSie\b|\bIhre?\b/],
];
for (const [datei, soll, anrede] of SEITEN) {
  const html = fs.readFileSync(path.join(ROOT, datei), 'utf8');
  for (const d of ['site', 'docs']) ok(`${d}/${datei} gleich wie im Hauptordner`, fs.readFileSync(path.join(ROOT, d, datei), 'utf8') === html);
  const doc = new JSDOM(html).window.document;
  const els = [...doc.querySelectorAll('[data-freischaltung]')];
  ok(`${datei}: nur bekannte Bausteine`, els.every((e) => e.getAttribute('data-freischaltung') in soll), els.map((e) => e.getAttribute('data-freischaltung')));
  for (const [baustein, frei] of Object.entries(soll)) {
    const teil = els.filter((e) => e.getAttribute('data-freischaltung') === baustein);
    ok(`${datei}: Absatz „${baustein}“ vorhanden`, teil.length >= 1);
    ok(`${datei}: Absatz „${baustein}“ ${frei ? 'sichtbar (freigeschaltet)' : 'verborgen bis zur Freischaltung'}`, teil.every((e) => e.hidden === !frei), teil.map((e) => e.hidden));
    ok(`${datei}: Absatz „${baustein}“ in der Anrede der App`, teil.some((e) => anrede.test(e.textContent)) || teil.every((e) => e.textContent.length < 160));
  }
}
// Pflege-Variante: Kontoauszug und PDF ausfüllen gibt es dort nicht (scripts/build.js: nur SoLo), also auch keine Absätze dazu
for (const datei of ['datenschutz-pflege.html', 'datenschutz-pflege-ios.html']) {
  const html = fs.readFileSync(path.join(ROOT, datei), 'utf8');
  ok(`${datei}: kein Absatz zu Kontoauszug oder PDF ausfüllen`, !/Kontoauszug|PDF-Formular ausfüllen/.test(html));
}
console.log(f ? `[ds-freischaltung] ${f} von ${n} Prüfungen fehlgeschlagen` : `[ds-freischaltung] Datenschutz-Absätze des nächsten Updates: alle ${n} Prüfungen bestanden`);
process.exit(f ? 1 : 0);
