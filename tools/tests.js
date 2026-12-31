#!/usr/bin/env node
// Testlisten ausführen: node tools/tests.js <liste> [<liste> …] [-j N] [--alle]
//  - Listen stehen in test/listen/<liste>.txt (eine Zeile je Test, z. B. „node test/test-x.js“ oder „HEUTE=2027.05 node test/y.js 8000“).
//    Grund: Die Testlisten standen als eine lange Zeile in package.json; jeder neue Test eines parallelen PRs gab dort einen Konflikt.
//    Zeilenlisten werden per .gitattributes (merge=union) konfliktfrei zusammengeführt; doppelte Zeilen laufen nur einmal.
//  - -j N: höchstens N Tests gleichzeitig (Standard 1 = nacheinander wie früher, Ausgabe live, Abbruch beim ersten Fehler).
//    Mit N > 1 laufen alle Tests (auch nach einem Fehler), die Ausgabe je Test steht am Stück, am Ende eine Tabelle.
//    CI nutzt -j 3 (mehr nicht: test-jahreswechsel.js braucht allein über 3 GB Speicher).
//  - Rot (Rückgabe 1), wenn ein Test nicht mit 0 endet, abstürzt oder vom System beendet wird (z. B. Speicher, Signal),
//    wenn eine Liste eine fehlende Datei nennt oder eine Datei test/test-*.js in KEINER Liste steht (vergessener Test).
//  - --alle: auch nacheinander nach einem Fehler weitermachen.
'use strict';
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const ROOT = path.join(__dirname, '..');
const LISTEN = path.join(ROOT, 'test', 'listen');
const args = process.argv.slice(2);
let N = Number(process.env.TESTS_PARALLEL) || 1, alle = false, teil = null, zeigen = false;
const namen = [];
for (let i = 0; i < args.length; i++) {
  if (args[i] === '-j') N = Number(args[++i]);
  else if (args[i] === '--alle') alle = true;
  else if (args[i] === '--zeigen') zeigen = true; // nur die Auswahl ausgeben (eine Zeile je Test), nichts ausführen
  else if (args[i] === '--teil') { const m = /^(\d+)\/(\d+)$/.exec(args[++i] || ''); if (!m || +m[1] < 1 || +m[1] > +m[2]) { console.log('--teil k/n ungültig'); process.exit(2); } teil = [+m[1], +m[2]]; }
  else namen.push(args[i]);
}
if (!namen.length || !(N >= 1)) { console.log('Aufruf: node tools/tests.js <liste> [<liste> …] [-j N] [--alle] [--teil k/n]'); process.exit(2); }

const lies = (name) => {
  const f = path.join(LISTEN, name + '.txt');
  if (!fs.existsSync(f)) { console.log('FEHLER: Testliste fehlt: test/listen/' + name + '.txt'); process.exit(1); }
  return fs.readFileSync(f, 'utf8').split('\n').map((z) => z.trim()).filter((z) => z && !z.startsWith('#'));
};
const ZEILE = /^((?:[A-Z_][A-Z0-9_]*=\S+\s+)*)node\s+(\S+)((?:\s+\S+)*)$/;
const zerlege = (z) => {
  const m = ZEILE.exec(z);
  if (!m) return null;
  const env = Object.fromEntries(m[1].trim().split(/\s+/).filter(Boolean).map((e) => [e.slice(0, e.indexOf('=')), e.slice(e.indexOf('=') + 1)]));
  return { zeile: z, env, datei: m[2], argv: m[3].trim().split(/\s+/).filter(Boolean) };
};

// Wächter 1: jede Zeile hat die Form „[VAR=wert …] node <datei> [argumente]“ und die Datei gibt es
const fehlerListe = [];
const tests = [];
const gesehen = new Set();
for (const name of namen) {
  for (const z of lies(name)) {
    const t = zerlege(z);
    if (!t) { fehlerListe.push('test/listen/' + name + '.txt: Zeile nicht lesbar: „' + z + '“ (erlaubt: [VAR=wert …] node <datei> [argumente])'); continue; }
    if (!fs.existsSync(path.join(ROOT, t.datei))) { fehlerListe.push('test/listen/' + name + '.txt: Datei fehlt: ' + t.datei); continue; }
    if (gesehen.has(z)) continue; // doppelte Zeile (z. B. nach merge=union) nur einmal
    gesehen.add(z); tests.push(t);
  }
}
// Wächter 2: jede Datei test/test-*.js und test/dom-test.js steht in irgendeiner Liste (oder in ausgenommen.txt)
const alleListen = fs.readdirSync(LISTEN).filter((f) => f.endsWith('.txt'));
const genannt = new Set();
for (const f of alleListen) for (const z of lies(f.replace(/\.txt$/, ''))) { const t = zerlege(z) || { datei: z.split(/\s+/)[0] }; genannt.add(path.normalize(t.datei)); }
for (const f of fs.readdirSync(path.join(ROOT, 'test'))) {
  if (!/^test-.*\.js$|^dom-test\.js$/.test(f)) continue;
  if (!genannt.has(path.normalize('test/' + f))) fehlerListe.push('test/' + f + ' steht in keiner Testliste (test/listen/*.txt). Eintragen oder mit Grund in test/listen/ausgenommen.txt.');
}
// Wächter 3: package.json ruft die Listen auf (nach einem Konflikt darf dort keine lange Testkette zurückkommen)
const sk = require(path.join(ROOT, 'package.json')).scripts;
for (const [k, soll] of [['test:rules', 'node tools/tests.js regeln'], ['test:dom', 'node tools/tests.js oberflaeche']]) {
  if (sk[k] !== soll) fehlerListe.push('package.json „' + k + '“ muss „' + soll + '“ lauten. Neue Tests als eigene Zeile in test/listen/*.txt eintragen, nicht in package.json.');
}
if (fehlerListe.length) { console.log('FEHLER in den Testlisten:\n- ' + fehlerListe.join('\n- ')); process.exit(1); }

// Lange Tests zuerst starten (nur Reihenfolge, bei -j > 1 kürzere Gesamtzeit). Gemessen in CI am 21.11.2026.
const LANG = ['test-jahreswechsel.js', 'test-anzeige.js', 'dom-test.js', 'test-mietgrenze-dom.js', 'test-altstaende.js', 'test-vorgaenge-app.js',
  'test-schritte.js', 'test-strict.js', 'test-weitergabe-boese.js', 'test-fristen-dom.js', 'test-raster.js'];
// Gemessene Spitzen (lokal, 21.11.2026): test-anzeige.js 3,8 GB, test-jahreswechsel.js 3,2 GB, alle anderen unter 1,8 GB.
// 13.12.2026: test-fallbibliothek-oberflaeche.js (497 Fälle × 3 Fassungen) 2,1 GB mit Heap-Grenze; neben einem anderen schweren Test vom System beendet.
const SPEICHER = require('os').totalmem() < 12 * 2 ** 30 ? ['test-jahreswechsel.js', 'test-anzeige.js', 'test-fallbibliothek-oberflaeche.js', 'test-zufallsreisen.js'] : [];
const rang = (t) => { const i = LANG.indexOf(path.basename(t.datei)); return i < 0 ? LANG.length : i; };
// --teil k/n (CI-Matrix): Tests nach gemessener Dauer gleichmäßig auf n Teile verteilt (jeder Test in genau einem Teil,
// alle Teile zusammen = die ganze Liste; feste Verteilung, unabhängig vom Rechner). Sekunden aus CI, einzeln gemessen am 21.11.2026.
const DAUER = { 'test-runde9.js': 543, 'test-runde9-bescheid.js': 530, 'test-p1-bescheid.js': 98, 'test-jahreswechsel.js': 113, 'test-anzeige.js': 329, 'dom-test.js': 49, 'test-altstaende.js': 21, 'test-mietgrenze-dom.js': 21,
  'test-strict.js': 20, 'test-vorgaenge-app.js': 18, 'test-schritte.js': 13, 'test-fristen-dom.js': 12, 'test-weitergabe-boese.js': 11, 'test-raster.js': 11, 'test-vorgang-wechsel-dom.js': 10, 'test-umfang-start-dom.js': 72,
  // lokal gemessen 05.12.2026 (Block B): neue Oberflächentests
  'test-sie-dom.js': 28, 'test-rechtsbehelf-matrix.js': 20, 'test-gutachten-vollstaendig.js': 12, 'test-brief-rot.js': 22, 'test-brief-sg.js': 25,
  // lokal gemessen 13.12.2026 (Qualitätstor): Zufallsreisen 3 Fassungen × 3 Startwerte × 200 Schritte
  'test-zufallsreisen.js': 63,
  // Regeltests, CI-Lauf 52238559255 (28.12.2026); bei Tests in Teilen der Durchschnitt je Teil
  'test-weitergabe-verneint.js': 389, 'test-antwort-bindung.js': 189, 'test-antragsfragen.js': 145, 'test-antrag-breite.js': 94, 'test-antrag-referenz.js': 122, 'test-antrag-fertig.js': 111, 'test-fragen-jobcenter.js': 95, 'test-personenfrage-paare.js': 64, 'test-fragen-rueckzug.js': 78, 'test-fragen-wbs.js': 70,
  'test-fragen-wohngeld.js': 57, 'test-antragsweg-bekannt.js': 54, 'test-angaben-abgleich.js': 60, 'test-antrag-herkunft.js': 45, 'test-alt-webview.js': 47, 'test-fragen-sozialhilfe.js': 43,
  // Oberfläche, CI-Lauf 52846775429 (30.12.2026): ein Teil lief über 20 Minuten
  'test-ansicht-rs-leck.js': 144, 'test-aenderung-wartet-app.js': 140, 'test-kette-einkommen.js': 138, 'test-check-rueckwege.js': 136, 'test-fehlerarten-bescheid.js': 135, 'test-pflege-r8.js': 121, 'test-nackte-textnamen.js': 110, 'test-akte-check-app.js': 82, 'test-leer-einheitlich.js': 81, 'test-ohne-bescheid.js': 76, 'test-rs-leerer-vorgang.js': 75, 'test-ohne-pin-dom.js': 70, 'test-navigation-ruecksprung.js': 64, 'test-kette-antraege.js': 63, 'test-blaetter-vorgang.js': 62, 'test-kette-bild-bescheid.js': 62, 'test-kette-async-wechsel.js': 56, 'test-kette-bescheid-abgleich.js': 46, 'test-kette-vorschau-betraege.js': 44, 'test-ort-geheim.js': 43, 'test-ohne-geld.js': 42, 'test-kette-pflege.js': 41, 'test-ergebnis-dom.js': 36, 'test-fachsprache.js': 35, 'test-fri-wort.js': 34, 'test-pflege-schreiben-alt.js': 34, 'test-arbeitsplatz.js': 33, 'test-fehltipp-speicher.js': 32, 'test-kette-vorschau-personen.js': 32, 'test-kette-start.js': 31, 'test-design-weich.js': 31, 'test-kette-pruefung-fall2.js': 30, 'test-reise-eingaben.js': 30, 'test-kette-antragsweg-app.js': 30, 'test-kette-antraege-stoerung.js': 30, 'test-kette-antraege-haushalt.js': 28, 'test-weitergabe-rueckweg.js': 28, 'test-kette-pruefung-fall.js': 28, 'test-pc-ansicht.js': 26, 'test-verkaufsreife-d.js': 24, 'test-kleine-listen-3.js': 24, 'test-kette-ordner.js': 23, 'test-miet-frage.js': 23, 'test-kette-bild-pflege.js': 23, 'test-fri-aendern-wirkt.js': 22, 'test-weitergabe-akte.js': 21, 'test-pc-handy-funde.js': 21, 'test-kette-profi.js': 20, 'test-weitergabe-schema.js': 20, 'test-berater-faelle.js': 20, 'test-kette-brief-felder.js': 19, 'test-haushalt-derive.js': 19, 'test-kette-vorschau-einkommen.js': 18, 'test-kinderzahl.js': 17, 'test-kette-bild-klient.js': 16, 'test-bescheid-neuladen.js': 16, 'test-kette-bescheid.js': 16, 'test-weitergabe-teile.js': 16, 'test-ausfuellhilfe-dom.js': 16, 'test-statistik-dom.js': 16, 'test-kette-absender.js': 15, 'test-aenderung-zustaende.js': 14, 'test-ansicht-ratsuchende.js': 14, 'test-kette-kontoauszug.js': 14, 'test-kurzcheck.js': 13, 'test-kontoauszug-dom.js': 13, 'test-kette-vorschau-zeilen.js': 13, 'test-rechtslinks.js': 13, 'test-sicherheit.js': 12 };
let auswahl = tests;
if (teil) {
  const last = Array(teil[1]).fill(0), zu = new Map();
  const nachDauer = [...tests].sort((a, b) => (DAUER[path.basename(b.datei)] || 4) - (DAUER[path.basename(a.datei)] || 4));
  for (const t of nachDauer) { const k = last.indexOf(Math.min(...last)); zu.set(t, k); last[k] += DAUER[path.basename(t.datei)] || 4; }
  auswahl = tests.filter((t) => zu.get(t) === teil[0] - 1);
  console.log('Teil ' + teil.join('/') + ': ' + auswahl.length + ' von ' + tests.length + ' Tests (geschätzt ' + last[teil[0] - 1] + ' s): ' + auswahl.map((t) => path.basename(t.datei)).join(', '));
}
if (zeigen) { auswahl.forEach((t) => console.log(t.zeile)); process.exit(0); }
const reihe = N > 1 ? [...auswahl].sort((a, b) => rang(a) - rang(b)) : auswahl;

const ergebnisse = [];
// Warnungen der Tests (z. B. Startgröße ab 98 % der Grenze, tools/startgroesse.js): am Ende noch einmal gesammelt zeigen, damit sie im langen Log auffallen
const warnungen = [];
const lauf = (t) => new Promise((fertig) => {
  const start = Date.now();
  const live = N === 1;
  const p = spawn(process.execPath, ['-r', path.join(ROOT, 'test', 'haenger.js'), t.datei, ...t.argv], { cwd: ROOT, env: { ...process.env, ...t.env }, stdio: live ? 'inherit' : ['ignore', 'pipe', 'pipe'] });
  let aus = '';
  if (!live) { p.stdout.on('data', (d) => { aus += d; }); p.stderr.on('data', (d) => { aus += d; }); }
  p.on('error', (e) => { aus += '\nStart fehlgeschlagen: ' + e.message; });
  p.on('close', (code, signal) => {
    const r = { zeile: t.zeile, s: (Date.now() - start) / 1000, ok: code === 0 && !signal, code, signal };
    ergebnisse.push(r);
    for (const z of aus.split('\n')) if (/^::warning\b|^!{8} WARNUNG/.test(z.trim())) warnungen.push(z.trim());
    if (!live) process.stdout.write('\n===== ' + (r.ok ? 'bestanden' : 'ROT') + ' (' + r.s.toFixed(1) + ' s): ' + t.zeile + ' =====\n' + aus + (aus.endsWith('\n') ? '' : '\n'));
    else if (!r.ok) console.log('===== ROT: ' + t.zeile + (signal ? ' (beendet durch ' + signal + ')' : ' (Rückgabe ' + code + ')'));
    fertig(r);
  });
});

(async () => {
  const t0 = Date.now();
  let abbruch = false;
  if (N === 1) {
    for (const t of reihe) { const r = await lauf(t); if (!r.ok && !alle) { abbruch = true; break; } }
  } else {
    // Speicherhungrige Tests (je über 3 GB) nie gleichzeitig, damit kein Test vom System beendet wird
    const offen = [...reihe], laufend = new Set();
    let schwerLaeuft = false;
    await new Promise((alleFertig) => {
      const weiter = () => {
        while (laufend.size < N) {
          // nur auf Rechnern mit wenig Speicher (unter 12 GB, z. B. die Sitzungs-Umgebung mit 8 GB) getrennt
          const k = offen.findIndex((t) => !(schwerLaeuft && SPEICHER.includes(path.basename(t.datei))));
          if (k < 0) break;
          const t = offen.splice(k, 1)[0], schwer = SPEICHER.includes(path.basename(t.datei));
          if (schwer) schwerLaeuft = true;
          const p = lauf(t).then(() => { laufend.delete(p); if (schwer) schwerLaeuft = false; weiter(); });
          laufend.add(p);
        }
        if (!offen.length && !laufend.size) alleFertig();
      };
      weiter();
    });
  }
  const rot = ergebnisse.filter((r) => !r.ok);
  if (N > 1 || rot.length || process.env.CI) {
    console.log('\nTest                                                     Sek.  Ergebnis');
    for (const r of [...ergebnisse].sort((a, b) => b.s - a.s)) console.log(r.zeile.padEnd(55).slice(0, 55) + ' ' + r.s.toFixed(1).padStart(6) + '  ' + (r.ok ? 'bestanden' : 'ROT' + (r.signal ? ' (' + r.signal + ')' : ' (' + r.code + ')')));
  }
  if (warnungen.length) console.log('\nWarnungen (nicht rot):\n' + [...new Set(warnungen)].map((x) => x.replace(/^::warning[^:]*::/, '')).join('\n'));
  const gesamt = ((Date.now() - t0) / 1000).toFixed(0);
  if (!abbruch && ergebnisse.length !== auswahl.length) { console.log('FEHLER: ' + ergebnisse.length + ' von ' + auswahl.length + ' Tests gelaufen'); process.exit(1); }
  if (rot.length) { console.log('\n' + rot.length + ' von ' + auswahl.length + ' Tests ROT (' + namen.join(', ') + ', ' + gesamt + ' s)' + (abbruch ? ' – nach dem ersten Fehler abgebrochen (--alle: weitermachen)' : '') + ':\n- ' + rot.map((r) => r.zeile).join('\n- ')); process.exit(1); }
  console.log('\nAlle ' + auswahl.length + ' Tests bestanden (' + namen.join(', ') + (teil ? ' Teil ' + teil.join('/') : '') + ', ' + gesamt + ' s, ' + N + ' gleichzeitig)');
})();
