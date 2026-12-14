// Mutationstest für Abläufe (Qualitätstor Punkt 3, Auftrag David 13.12.2026): baut absichtlich kleine Fehler in den Code der Abläufe
// (Weitergabe, Klient-Blatt, Vorschau/Bescheid-Prüfung, Widerspruch, Fristen, Vorgänge) und prüft, ob die Ablauf-Tests sie finden.
// Vorbild: tools/mutationstest.js (Regeln) und tools/fallbibliothek-abdeckung.js (automatisch erzeugte Fehler mit festem Startwert).
//
// Fehlerarten (automatisch aus dem Quelltext, nur außerhalb von Kommentaren und Zeichenketten):
//   Vergleiche umkehren (=== ↔ !==, < ↔ >=, > ↔ <=), Bedingungen negieren (if (x) → if (!(x))), && ↔ ||, Werte vertauschen (true ↔ false, 0 ↔ 1)
// Ablauf: Kopie des Projekts in einen Temp-Ordner (node_modules, content, app verlinkt) → je Fehler: Datei ändern, alle drei Fassungen neu
// bauen, Ablauf-Tests parallel laufen lassen (test/test-kette-*.js, test/test-weitergabe-*.js, test/test-zufallsreisen.js, test/test-grundregeln.js).
// Entdeckt = ein Test wird rot (oder hängt länger als MUT_ZEIT). Mutationsquote = entdeckt / geprüft. Überlebende mit Datei:Zeile.
//
// Aufruf: node tools/mutation-ablaeufe.js
//   MUT_ANZAHL   Zahl der Fehler (Stichprobe, Standard 48; 0 = alle)       MUT_SEED   Startwert der Stichprobe (Standard 20261213)
//   SHARD=k/n    nur jeder n-te Fehler (CI-Matrix)                         MUT_PARALLEL  Tests gleichzeitig (Standard 4)
//   MUT_MINDEST  Mindestquote in % (Standard 90; darunter Ausgang 1)        MUT_BERICHT   Markdown-Bericht in diese Datei
//   MUT_ZEIT     Zeitlimit je Test in s (Standard 420)                     MUT_LISTE=1   nur die Fehlerliste zeigen
//   MUT_NUR      nur die Fehler dieser Stellen, z. B. "src/klient.js:129,erweiterungen/widerspruch.js:45" (alle Fehlerarten der Zeile;
//                Nachweis, dass ein neuer Test genau diese Überlebenden findet; ersetzt die Stichprobe)
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execSync, spawn } = require('child_process');
const { zufall } = require('../test/zufall.js');

const ROOT = path.join(__dirname, '..');
const DATEIEN = ['src/weitergabe.js', 'src/klient.js', 'erweiterungen/vorschau.js', 'erweiterungen/widerspruch.js', 'src/fristen.js', 'src/vorgaenge.js'];
const ANZAHL = process.env.MUT_ANZAHL === undefined ? 48 : Number(process.env.MUT_ANZAHL);
const SEED = Number(process.env.MUT_SEED) || 20261213;
const PARALLEL = Number(process.env.MUT_PARALLEL) || 4;
const MINDEST = process.env.MUT_MINDEST === undefined ? 90 : Number(process.env.MUT_MINDEST);
const ZEIT = (Number(process.env.MUT_ZEIT) || 420) * 1000;
// Ablauf-Tests im Mutationslauf etwas kürzer (gleiche Regeln, weniger Zufallsschritte)
const TEST_ENV = { ZUFALLSREISEN_SEEDS: process.env.ZUFALLSREISEN_SEEDS || '1', ZUFALLSREISEN_SCHRITTE: process.env.ZUFALLSREISEN_SCHRITTE || '150', GRUNDREGELN_N: process.env.GRUNDREGELN_N || '12' };

// ---------- Fehler erzeugen ----------
// Stellen außerhalb von Kommentaren, Zeichenketten und Regex-ähnlichen Literalen einer Zeile (einfacher Scanner, je Zeile)
function codeMaske(zeile, imBlock) {
  const m = new Array(zeile.length).fill(false);
  let q = null, block = imBlock;
  for (let i = 0; i < zeile.length; i++) {
    const c = zeile[i], n = zeile[i + 1];
    if (block) { if (c === '*' && n === '/') { block = false; i++; } continue; }
    if (q) { if (c === '\\') { i++; continue; } if (c === q) q = null; continue; }
    if (c === '/' && n === '/') break;
    if (c === '/' && n === '*') { block = true; i++; continue; }
    if (c === '"' || c === "'" || c === '`') { q = c; continue; }
    m[i] = true;
  }
  return { m, block };
}
const OPS = [
  [' === ', ' !== ', 'Vergleich umgekehrt'], [' !== ', ' === ', 'Vergleich umgekehrt'],
  [' < ', ' >= ', 'Vergleich umgekehrt'], [' > ', ' <= ', 'Vergleich umgekehrt'], [' <= ', ' > ', 'Vergleich umgekehrt'], [' >= ', ' < ', 'Vergleich umgekehrt'],
  [' && ', ' || ', 'Bedingung vertauscht'], [' || ', ' && ', 'Bedingung vertauscht'],
  ['true', 'false', 'Wert vertauscht', true], ['false', 'true', 'Wert vertauscht', true], ['0', '1', 'Wert vertauscht', true], ['1', '0', 'Wert vertauscht', true]
];
function fehlerListe() {
  const alle = [];
  for (const datei of DATEIEN) {
    const p = path.join(ROOT, datei);
    if (!fs.existsSync(p)) continue;
    const zeilen = fs.readFileSync(p, 'utf8').split('\n');
    let block = false;
    zeilen.forEach((z, i) => {
      const { m, block: b } = codeMaske(z, block); block = b;
      const t = z.trim();
      if (!t || t.startsWith('//') || t.startsWith('*') || /^(['"]use strict['"]|module\.exports|if \(typeof module)/.test(t)) return;
      const ok = (a, len) => { for (let k = a; k < a + len; k++) if (!m[k]) return false; return true; };
      for (const [alt, neu, art, wort] of OPS) {
        let a = -1;
        while ((a = z.indexOf(alt, a + 1)) >= 0) {
          if (!ok(a, alt.length)) continue;
          if (wort && (/[\w.$]/.test(z[a - 1] || '') || /[\w.$]/.test(z[a + alt.length] || ''))) continue; // nur ganze Wörter/Zahlen (nicht 10, 0.5, x1)
          alle.push({ datei, zeile: i + 1, spalte: a, alt, neu, art: art + ' (' + alt.trim() + ' → ' + neu.trim() + ')' });
        }
      }
      // Bedingung negieren: if (…) → if (!(…))
      let a = -1;
      while ((a = z.indexOf('if (', a + 1)) >= 0) {
        if (!ok(a, 4) || /[\w$]/.test(z[a - 1] || '')) continue;
        let tiefe = 0, e = -1;
        for (let k = a + 3; k < z.length; k++) { if (!m[k]) continue; if (z[k] === '(') tiefe++; else if (z[k] === ')') { tiefe--; if (tiefe === 0) { e = k; break; } } }
        if (e < 0) continue;
        alle.push({ datei, zeile: i + 1, spalte: a, alt: z.slice(a, e + 1), neu: 'if (!(' + z.slice(a + 4, e) + '))', art: 'Bedingung negiert' });
      }
    });
  }
  return alle;
}
// Stichprobe: reproduzierbar gemischt, abwechselnd aus den Dateien (jede Datei kommt vor)
function stichprobe(alle) {
  if (!ANZAHL) return alle;
  const rnd = zufall(SEED), jeDatei = {};
  for (const f of alle) (jeDatei[f.datei] = jeDatei[f.datei] || []).push(f);
  for (const k of Object.keys(jeDatei)) { const a = jeDatei[k]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } }
  const out = [], keys = DATEIEN.filter((d) => jeDatei[d]);
  for (let r = 0; out.length < ANZAHL && keys.some((k) => jeDatei[k].length > r); r++) for (const k of keys) if (jeDatei[k][r] && out.length < ANZAHL) out.push(jeDatei[k][r]);
  return out;
}
function anwenden(text, f) {
  const z = text.split('\n'), zeile = z[f.zeile - 1];
  if (zeile.slice(f.spalte, f.spalte + f.alt.length) !== f.alt) return null;
  z[f.zeile - 1] = zeile.slice(0, f.spalte) + f.neu + zeile.slice(f.spalte + f.alt.length);
  return z.join('\n');
}

const SHARD = /^(\d+)\/(\d+)$/.exec(process.env.SHARD || '1/1');
const ALLE = fehlerListe();
const NUR = process.env.MUT_NUR ? new Set(process.env.MUT_NUR.split(',').map((x) => x.trim()).filter(Boolean)) : null;
const AUSWAHL = (NUR ? ALLE.filter((f) => NUR.has(f.datei + ':' + f.zeile)) : stichprobe(ALLE)).filter((_, i) => i % +SHARD[2] === +SHARD[1] - 1);
if (process.env.MUT_LISTE === '1') { console.log(ALLE.length + ' mögliche Fehler, Stichprobe ' + AUSWAHL.length + ':'); AUSWAHL.forEach((f) => console.log(f.datei + ':' + f.zeile + '  ' + f.art)); process.exit(0); }

// ---------- Temp-Kopie, Bauen, Testen ----------
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mut-ablauf-'));
const LINK = new Set(['node_modules', 'content', 'app', '.git']);
for (const e of fs.readdirSync(ROOT)) {
  if (LINK.has(e)) { if (e !== '.git') fs.symlinkSync(path.join(ROOT, e), path.join(tmp, e)); continue; }
  fs.cpSync(path.join(ROOT, e), path.join(tmp, e), { recursive: true });
}
const TESTS = fs.readdirSync(path.join(tmp, 'test')).filter((f) => /^test-(kette-.*|weitergabe-.*|zufallsreisen|grundregeln)\.js$/.test(f)).sort()
  // langsame zuerst starten (laufen parallel)
  .sort((a, b) => { const L = ['test-zufallsreisen.js', 'test-weitergabe-rueckweg.js', 'test-grundregeln.js', 'test-kette-pflege.js']; const x = (t) => (L.indexOf(t) < 0 ? 99 : L.indexOf(t)); return x(a) - x(b); });
const bauen = () => { for (const env of [{}, { UMFANG: 'start' }, { VARIANTE: 'pflege' }]) execSync('node scripts/build.js', { cwd: tmp, stdio: 'ignore', env: Object.assign({}, process.env, env) }); };
function testLauf(t) {
  return new Promise((res) => {
    const k = spawn(process.execPath, ['test/' + t], { cwd: tmp, stdio: 'ignore', env: Object.assign({}, process.env, TEST_ENV) });
    const uhr = setTimeout(() => { k.kill('SIGKILL'); res({ t, rot: true, zeit: true }); }, ZEIT);
    k.on('exit', (code) => { clearTimeout(uhr); res({ t, rot: code !== 0 }); });
    laufend.add(k); k.on('exit', () => laufend.delete(k));
  });
}
const laufend = new Set();
// Alle Tests, höchstens PARALLEL gleichzeitig; beim ersten roten Test werden die übrigen abgebrochen (Ergebnis steht fest)
async function alleTests() {
  const reihe = TESTS.slice(); let rot = null;
  const arbeiter = async () => { while (reihe.length && !rot) { const r = await testLauf(reihe.shift()); if (r.rot && !rot) { rot = r; laufend.forEach((k) => k.kill('SIGKILL')); } } };
  await Promise.all(Array.from({ length: PARALLEL }, arbeiter));
  return rot;
}

(async () => {
  const t0 = Date.now();
  console.log('Mutationstest Abläufe: ' + ALLE.length + ' mögliche Fehler in ' + DATEIEN.length + ' Dateien, geprüft ' + AUSWAHL.length + (+SHARD[2] > 1 ? ' (Teil ' + SHARD[1] + '/' + SHARD[2] + ')' : '') + ', Startwert ' + SEED);
  console.log('Ablauf-Tests: ' + TESTS.join(', '));
  bauen();
  const grund = await alleTests();
  if (grund) {
    console.log('Ohne Fehler laufen die Ablauf-Tests nicht durch (rot: ' + grund.t + (grund.zeit ? ', Zeitlimit' : '') + ') – erst reparieren.');
    fs.rmSync(tmp, { recursive: true, force: true }); process.exit(1);
  }
  const ORIG = {}, ergebnis = [];
  for (const f of AUSWAHL) {
    const p = path.join(tmp, f.datei);
    ORIG[f.datei] = ORIG[f.datei] || fs.readFileSync(p, 'utf8');
    const neu = anwenden(ORIG[f.datei], f);
    if (neu === null) { console.log('UNGÜLTIG: ' + f.datei + ':' + f.zeile); continue; }
    fs.writeFileSync(p, neu);
    let r;
    try { bauen(); r = await alleTests(); } catch (e) { r = { t: 'Bau', rot: true }; } // Bau bricht ab = Fehler sofort sichtbar
    fs.writeFileSync(p, ORIG[f.datei]);
    ergebnis.push({ f, r });
    console.log((r ? 'entdeckt' : 'NICHT ENTDECKT') + ': ' + f.datei + ':' + f.zeile + ' ' + f.art + (r ? ' (von ' + r.t + (r.zeit ? ', Zeitlimit' : '') + ')' : ''));
  }
  fs.rmSync(tmp, { recursive: true, force: true });
  const entdeckt = ergebnis.filter((x) => x.r).length, quote = ergebnis.length ? Math.round(1000 * entdeckt / ergebnis.length) / 10 : 100;
  const ueber = ergebnis.filter((x) => !x.r);
  const md = ['# Mutationstest Abläufe', '', 'Stand: ' + new Date().toISOString().slice(0, 10) + ', Startwert ' + SEED + ', ' + ergebnis.length + ' eingebaute Fehler' + (+SHARD[2] > 1 ? ' (Teil ' + SHARD[1] + '/' + SHARD[2] + ')' : '') + ', Dauer ' + Math.round((Date.now() - t0) / 60000) + ' min', '',
    '**Mutationsquote: ' + quote + ' %** (' + entdeckt + ' von ' + ergebnis.length + ' entdeckt; Mindestwert ' + MINDEST + ' %)', '',
    '| Datei | geprüft | entdeckt |', '|---|---|---|'].concat(DATEIEN.map((d) => { const x = ergebnis.filter((e) => e.f.datei === d); return '| ' + d + ' | ' + x.length + ' | ' + x.filter((e) => e.r).length + ' |'; }),
    ['', ueber.length ? '## Überlebende Fehler (kein Ablauf-Test merkt sie)' : 'Alle eingebauten Fehler wurden entdeckt.', ''], ueber.map((x) => '- `' + x.f.datei + ':' + x.f.zeile + '` ' + x.f.art + ': `' + x.f.alt.slice(0, 80) + '` → `' + x.f.neu.slice(0, 80) + '`'),
    ['', 'Nachstellen: `MUT_SEED=' + SEED + ' MUT_ANZAHL=' + ANZAHL + ' node tools/mutation-ablaeufe.js`. Abarbeiten: je Überlebendem einen Ablauf-Test ergänzen (oder als gleichwertig begründen), Katalog `qt-mutation-ablaeufe`.']).join('\n');
  if (process.env.MUT_BERICHT) fs.writeFileSync(process.env.MUT_BERICHT, md + '\n');
  console.log('\n' + md);
  process.exit(quote < MINDEST ? 1 : 0);
})().catch((e) => { console.log('ABSTURZ', e.stack); try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (x) { /* egal */ } process.exit(1); });
