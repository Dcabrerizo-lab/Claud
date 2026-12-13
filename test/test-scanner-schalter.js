// Dokument-Scanner (docs/DOKUMENT-SCANNER.md): Schalter, Paketinhalt und Datenschutz-Absätze passen zusammen.
// Entscheidung David 13.12.2026: in SoLo (Start, Store-Fassung) AN. SoLo Pflege & Rente (nicht ausgeliefert): aus.
// Wird der Schalter umgelegt, ohne den Datenschutz-Absatz anzupassen (oder umgekehrt), wird dieser Test rot.
// Aufruf: node test/test-scanner-schalter.js (ohne Browser; Teil der Testliste regeln)
'use strict';
const fs = require('fs');
const path = require('path');
const B = require('../scripts/build.js');

const ROOT = path.join(__dirname, '..');
let n = 0, f = 0;
const ok = (name, c, info) => { n++; if (!c) { f++; console.log('FAIL', name, info !== undefined ? JSON.stringify(info).slice(0, 300) : ''); } };

const an = {
  start: B.variante('solo', 'start').umfang.dokumentScanner !== false,
  voll: B.variante('solo', 'voll').umfang.dokumentScanner !== false,
  pflege: B.variante('pflege').umfang.dokumentScanner !== false,
};
ok('Start (Store-Fassung): Scanner an (Entscheidung David 13.12.2026)', an.start === true);
ok('Pflege & Rente: Scanner aus (nicht ausgeliefert, nicht freigegeben)', an.pflege === false);

// Paketinhalt: Code-Schalter und Hinweistext „mehrere Seiten“
const HINWEIS = /Mehrere Seiten\? Alle Seiten nacheinander fotografieren/;
for (const [name, o, soll] of [['Start', { umfang: 'start' }, an.start], ['voll', { umfang: 'voll' }, an.voll], ['Pflege', { variante: 'pflege' }, an.pflege]]) {
  const r = B.render(o);
  ok(`${name}: DOKUMENT_SCANNER = ${soll}`, new RegExp('var DOKUMENT_SCANNER =\\s+' + soll).test(r.html));
  if (soll) ok(`${name}: Hinweistext im Paket`, HINWEIS.test(r.html + (r.i18n || '')));
  ok(`${name}: Hinweis-Absatz #elSeiten startet verborgen (nur App mit Scanner zeigt ihn)`, /<p [^>]*id="elSeiten"[^>]*hidden/.test(r.html));
}
// Typprüfung des Schalters
B.UMFAENGE.start.dokumentScanner = 'ja';
let wurf = false; try { B.umfang('start'); } catch (e) { wurf = /dokumentScanner muss true oder false/.test(e.message); }
delete B.UMFAENGE.start.dokumentScanner;
ok('Schalter nur true/false', wurf);

// Datenschutz-Absatz „Dokument-Scanner beim Fotografieren“: sichtbar genau dann, wenn der Scanner in der Fassung an ist; alle Kopien gleich
const SEITEN = [
  ['datenschutz.html', an.start, /\bdu\b|\bdein/i], ['datenschutz-ios.html', an.start, /\bdu\b|\bdein/i],
  ['datenschutz-pflege.html', an.pflege, /\bSie\b|\bIhre?\b/], ['datenschutz-pflege-ios.html', an.pflege, /\bSie\b|\bIhre?\b/],
];
for (const [datei, soll, anrede] of SEITEN) {
  const kopien = ['', 'site', 'docs'].map((o) => path.join(ROOT, o, datei)).filter((p) => fs.existsSync(p));
  const absaetze = kopien.map((p) => (fs.readFileSync(p, 'utf8').match(/<li[^>]*data-freischaltung="dokumentScanner"[^>]*>[\s\S]*?<\/li>/g) || []));
  ok(`${datei}: genau ein Scanner-Absatz je Kopie (${kopien.length} Kopien)`, absaetze.every((a) => a.length === 1), absaetze.map((a) => a.length));
  ok(`${datei}: Kopien gleich`, new Set(absaetze.map((a) => a[0])).size === 1);
  const li = absaetze[0][0] || '';
  const sichtbar = !/^<li[^>]*\shidden[\s>]/.test(li);
  ok(`${datei}: Absatz ${soll ? 'sichtbar' : 'verborgen'} (Schalter ${soll ? 'an' : 'aus'})`, sichtbar === soll);
  ok(`${datei}: Anrede passt zur Fassung`, anrede.test(li.replace(/<[^>]+>/g, '')));
  ok(`${datei}: nennt Play-Dienste-Download und iPhone ohne Internet`, /Play-Dienste/.test(li) && /VisionKit/.test(li) && /ohne Internet/.test(li));
}

console.log(f ? `[scanner-schalter] ${f} von ${n} Prüfungen FEHLGESCHLAGEN` : `[scanner-schalter] alle ${n} Prüfungen bestanden`);
process.exit(f ? 1 : 0);
