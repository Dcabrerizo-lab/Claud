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

// Fable-Rechtsprüfung 13.12.2026 (gelb): „Kurz gesagt“ nennt die Ausnahme Scanner/Play-Dienste (nur Android-Fassung; iOS nutzt VisionKit, sendet
// nichts), Schlusssatz „Deine Angaben verlassen …“, Google als eigener Verantwortlicher mit Firma; alle Kopien (Hauptordner, site/, docs/) gleich
for (const [datei, kurz] of [['datenschutz.html', true], ['datenschutz-ios.html', false]]) {
  const kop = ['', 'site', 'docs'].map((o) => path.join(ROOT, o, datei)).filter((p) => fs.existsSync(p)).map((p) => fs.readFileSync(p, 'utf8'));
  ok(`[ds-scanner] ${datei}: alle ${kop.length} Kopien identisch`, kop.length >= 2 && kop.every((t) => t === kop[0]));
  const t = kop[0].replace(/\s+/g, ' ');
  const kg = (t.match(/Kurz gesagt:<\/strong>(.*?)<\/p>/) || [])[1] || '';
  ok(`[ds-scanner] ${datei}: „Kurz gesagt“ ${kurz ? 'nennt' : 'ohne'} Ausnahme Dokument-Scanner/Play-Dienste`, /Ausnahme: Der Dokument-Scanner auf Android gehört zu den Google Play-Diensten/.test(kg) === kurz, kg);
  ok(`[ds-scanner] ${datei}: Schlusssatz „Deine Angaben verlassen dein Gerät nur …“`, t.includes('Deine Angaben verlassen dein Gerät nur, wenn du sie selbst weitergibst oder teilst.') && !t.includes('Die Daten verlassen dein Gerät'));
  const li = (t.match(/<li[^>]*data-freischaltung="dokumentScanner"[^>]*>.*?<\/li>/) || [])[0] || '';
  ok(`[ds-scanner] ${datei}: Scanner-Absatz nennt Google als Verantwortlichen (Google Ireland Limited, mit Quelle)`, /Google selbst verantwortlich/.test(li) && /Google Ireland Limited/.test(li) && /policies\.google\.com\/privacy, abgerufen am 13\.12\.2026/.test(li));
}

// Native Teile (Code-Prüfung ohne Android-SDK/Xcode; gebaut wird in schwer.yml): Scan-Bilder bleiben nie liegen (Opus-Prüfung 13.12.2026)
{
  const java = fs.readFileSync(path.join(ROOT, 'app/android/app/src/main/java/de/sozialleistungslotse/app/DokumentScannerPlugin.java'), 'utf8');
  const methode = (name) => { const i = java.indexOf(name); if (i < 0) return ''; const a = java.indexOf('{', i); let t = 1, j = a + 1; while (t && j < java.length) { if (java[j] === '{') t++; else if (java[j] === '}') t--; j++; } return java.slice(a, j); };
  ok('[scanner-aufraeumen] Android: beim Laden (App-Start) Scan-Ordner leeren', /allesLeeren\(\)/.test(methode('public void load()')));
  ok('[scanner-aufraeumen] Android: vor jedem Scan leeren', /allesLeeren\(\)/.test(methode('public void scannen(')));
  ok('[scanner-aufraeumen] Android: Abbruch leert', /RESULT_CANCELED\) \{ allesLeeren\(\)/.test(java));
  ok('[scanner-aufraeumen] Android: Methode aufraeumen für die App', /@PluginMethod\s+public void aufraeumen\(PluginCall call\) \{\s+allesLeeren\(\);/.test(java));
  ok('[scanner-aufraeumen] Android: leert eigenen Ordner und Scanner-Ordner', /leeren\(ordner\(\)\)/.test(java) && /mlkit_docscan_ui_client/.test(java));
  const erg = methode('private void ergebnis(');
  ok('[scanner-aufraeumen] Android: Seiten in den eigenen Ordner übernommen, nie die Scanner-Adresse weitergegeben', /uebernehmen\(u,/.test(erg) && !/seiten\.put\(u\.toString\(\)\)/.test(erg));
  ok('[scanner-aufraeumen] Android: Original nach dem Übernehmen gelöscht', /renameTo\(ziel\)/.test(java) && /getContentResolver\(\)\.delete\(u/.test(java));
  const tr = fs.readFileSync(path.join(ROOT, 'app/android/app/src/main/java/de/sozialleistungslotse/app/TextRecognitionPlugin.java'), 'utf8');
  ok('[foto-lage] Android-Texterkennung gibt Zeilen mit vier Eckpunkten zurück (stuecke: { t, p[8] }), nur wenn alle Zeilen Eckpunkte haben',
    /s\.put\("t", line\.getText\(\)\)/.test(tr) && /for \(int k = 0; k < 4; k\+\+\) \{ pa\.put\(p\[k\]\.x\); pa\.put\(p\[k\]\.y\); \}/.test(tr) && /stueckeJs\.length\(\) == zeilen\.size\(\)[^;]*result\.put\("stuecke", stueckeJs\)/.test(tr) && /result\.put\("lines", lines\)/.test(tr));
  const swift = fs.readFileSync(path.join(ROOT, 'app/ios/App/App/TextRecognitionPlugin.swift'), 'utf8');
  ok('[scanner-aufraeumen] iOS: beim Laden und mit aufraeumen den Scan-Ordner löschen', /override public func load\(\) \{\s+try\? FileManager\.default\.removeItem\(at: ordner\)/.test(swift) && /CAPPluginMethod\(name: "aufraeumen"/.test(swift) && /@objc func aufraeumen/.test(swift));
  const app = fs.readFileSync(path.join(ROOT, 'src', 'app.js'), 'utf8');
  const i = app.indexOf('function fotoText()'), ft = app.slice(i, app.indexOf('function kameraText()', i));
  ok('[scanner-aufraeumen] App: nach dem Lesen jede Seite löschen und aufraeumen, auch bei Fehlern', /deleteFile\(\{ path: p \}\)/.test(ft) && /sc\.aufraeumen\(\)/.test(ft) && /function \(e\) \{ weg\(\); throw e; \}/.test(ft));
}

console.log(f ? `[scanner-schalter] ${f} von ${n} Prüfungen FEHLGESCHLAGEN` : `[scanner-schalter] alle ${n} Prüfungen bestanden`);
process.exit(f ? 1 : 0);
