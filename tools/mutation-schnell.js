// Schneller lokaler Mutations-Messlauf für die Abläufe (Hilfe zu tools/mutation-ablaeufe.js, Qualitätstor Punkt 3, Issue #357):
// Statt je Fehler alle drei Fassungen neu zu bauen (~7 s), wird der Fehler direkt in die fertigen dist-Dateien eingesetzt (die Quelldateien
// stehen dort Zeile für Zeile in derselben Reihenfolge; Zuordnung Quelle → dist der Reihe nach). Zusätzlich wird die Quelldatei selbst
// geändert (für Tests, die das Modul in Node laden). Zeilen, die sich nicht eindeutig zuordnen lassen, werden übersprungen und gemeldet.
// Gedacht für die Vollerhebung einer Datei mit wenigen, schnellen Tests; die verbindliche Messung bleibt tools/mutation-ablaeufe.js (CI).
//
// Aufruf: MUT_DATEI=erweiterungen/vorschau.js MUT_TESTS=test-kette-pflege.js[,…] node tools/mutation-schnell.js
//   MUT_ZEILEN=100-400   nur diese Zeilen    MUT_PARALLEL=2    Fehler gleichzeitig    MUT_ZEIT=120 Zeitlimit je Test in s
//   MUT_AUS=datei.txt    Überlebende zusätzlich in diese Datei
//   MUT_STELLEN=liste.txt  nur diese Stellen (je Zeile „datei:zeile:spalte“ oder „datei:zeile“ = alle Fehler der Zeile; z. B. Überlebende eines früheren Laufs)
// Vorher bauen: node scripts/build.js && UMFANG=start node scripts/build.js && VARIANTE=pflege node scripts/build.js
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn, execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const DATEI = process.env.MUT_DATEI;
const TESTS = (process.env.MUT_TESTS || '').split(',').map((x) => x.trim()).filter(Boolean);
if (!DATEI || !TESTS.length) { console.log('MUT_DATEI und MUT_TESTS angeben'); process.exit(2); }
const PARALLEL = Number(process.env.MUT_PARALLEL) || 2;
const ZEIT = (Number(process.env.MUT_ZEIT) || 120) * 1000;
const [VON, BIS] = (process.env.MUT_ZEILEN || '1-999999').split('-').map(Number);

// Fehlerliste wie im verbindlichen Lauf (gleiche Fehlerarten, gleichwertige ausgenommen)
const liste = execFileSync(process.execPath, [path.join(__dirname, 'mutation-ablaeufe.js')], { cwd: ROOT, env: Object.assign({}, process.env, { MUT_LISTE: '1', MUT_ANZAHL: '0', MUT_NUR: '' }), maxBuffer: 64 << 20 }).toString();
const re = /^(\S+):(\d+) Sp\. (\d+) Nr\. (\d+) {2}(.+?) {2}\| /;
const quelle = fs.readFileSync(path.join(ROOT, DATEI), 'utf8').split('\n');
const STELLEN = process.env.MUT_STELLEN ? new Set(fs.readFileSync(process.env.MUT_STELLEN, 'utf8').split('\n').map((z) => (z.match(/^\S+?:\d+(:\d+)?/) || [''])[0]).filter(Boolean)) : null;
const fehler = [];
for (const z of liste.split('\n')) {
  const m = re.exec(z); if (!m || m[1] !== DATEI) continue;
  const zeile = +m[2], spalte = +m[3]; if (zeile < VON || zeile > BIS) continue;
  if (STELLEN && !STELLEN.has(DATEI + ':' + zeile + ':' + spalte) && !STELLEN.has(DATEI + ':' + zeile)) continue;
  fehler.push({ zeile, spalte, art: m[5] });
}
// alt/neu wie in mutation-ablaeufe.js rekonstruieren
function altNeu(f) {
  const z = quelle[f.zeile - 1];
  if (f.art === 'Bedingung negiert') {
    let tiefe = 0, e = -1;
    for (let k = f.spalte + 3; k < z.length; k++) { if (z[k] === '(') tiefe++; else if (z[k] === ')') { tiefe--; if (tiefe === 0) { e = k; break; } } }
    return { alt: z.slice(f.spalte, e + 1), neu: 'if (!(' + z.slice(f.spalte + 4, e) + '))' };
  }
  const m = /\((.+) → (.+)\)$/.exec(f.art); const a = m[1], n = m[2];
  const wort = /^(true|false|0|1)$/.test(a);
  return { alt: wort ? a : ' ' + a + ' ', neu: wort ? n : ' ' + n + ' ' };
}
// Zuordnung Quellzeile → Position in einer dist-Datei (der Reihe nach)
function zuordnung(d) {
  const pos = {}; let cur = -1, start = -1;
  // Anker: erste lange, eindeutige Zeile
  for (let i = 0; i < quelle.length; i++) { const t = quelle[i].trim(); if (t.length < 40) continue; const a = d.indexOf(t); if (a >= 0 && d.indexOf(t, a + 1) < 0) { start = i; cur = a; break; } }
  if (start < 0) return pos;
  // rückwärts bis zum Anfang nicht nötig: ab dem Anker vorwärts, davor rückwärts mit lastIndexOf
  let c = cur;
  for (let i = start; i < quelle.length; i++) { const t = quelle[i].trim(); if (!t) continue; const a = d.indexOf(t, c); if (a < 0 || a - c > 20000) continue; pos[i + 1] = a; c = a + t.length; }
  c = cur;
  for (let i = start - 1; i >= 0; i--) { const t = quelle[i].trim(); if (!t) continue; const a = d.lastIndexOf(t, c - 1); if (a < 0 || c - a > 20000) continue; pos[i + 1] = a; c = a; }
  return pos;
}
const DIST = ['sozialleistungslotse.html', 'solo-start.html', 'solo-pflege.html'].filter((d) => fs.existsSync(path.join(ROOT, 'dist', d)));
const distText = {}, distPos = {};
for (const d of DIST) { distText[d] = fs.readFileSync(path.join(ROOT, 'dist', d), 'utf8'); distPos[d] = zuordnung(distText[d]); }

// Temp-Kopie: test, dist, src, erweiterungen kopiert, Rest verlinkt
const tmpBasis = fs.mkdtempSync(path.join(os.tmpdir(), 'mut-schnell-'));
const KOPIE = new Set(['test', 'dist', 'src', 'erweiterungen']);
function arbeitsordner(n) {
  const t = path.join(tmpBasis, 'w' + n); fs.mkdirSync(t);
  for (const e of fs.readdirSync(ROOT)) { if (e === '.git') continue; if (KOPIE.has(e)) fs.cpSync(path.join(ROOT, e), path.join(t, e), { recursive: true }); else fs.symlinkSync(path.join(ROOT, e), path.join(t, e)); }
  return t;
}
function lauf(dir, t) {
  return new Promise((res) => {
    const k = spawn(process.execPath, ['-r', './test/haenger.js', 'test/' + t], { cwd: dir, stdio: 'ignore', env: Object.assign({}, process.env, { ZUFALLSREISEN_SEEDS: '1', ZUFALLSREISEN_SCHRITTE: '150', GRUNDREGELN_N: '12' }) });
    const uhr = setTimeout(() => { k.kill('SIGKILL'); res(true); }, ZEIT);
    k.on('exit', (code) => { clearTimeout(uhr); res(code !== 0); });
  });
}
async function pruefe(dir, f) {
  const { alt, neu } = altNeu(f);
  const z = quelle[f.zeile - 1];
  if (z.slice(f.spalte, f.spalte + alt.length) !== alt) return 'ungueltig';
  const ein = z.trimStart().length, abz = z.length - ein; // Einrückung
  const q = quelle.slice(); q[f.zeile - 1] = z.slice(0, f.spalte) + neu + z.slice(f.spalte + alt.length);
  fs.writeFileSync(path.join(dir, DATEI), q.join('\n'));
  for (const d of DIST) {
    const p = distPos[d][f.zeile];
    if (p === undefined) { fs.writeFileSync(path.join(dir, DATEI), quelle.join('\n')); return 'nicht zugeordnet'; }
    const s = distText[d], o = p + (f.spalte - abz);
    if (s.slice(o, o + alt.length) !== alt) { fs.writeFileSync(path.join(dir, DATEI), quelle.join('\n')); return 'nicht zugeordnet'; }
    fs.writeFileSync(path.join(dir, 'dist', d), s.slice(0, o) + neu + s.slice(o + alt.length));
  }
  let rot = null;
  for (const t of TESTS) { if (await lauf(dir, t)) { rot = t; break; } }
  fs.writeFileSync(path.join(dir, DATEI), quelle.join('\n'));
  for (const d of DIST) fs.writeFileSync(path.join(dir, 'dist', d), distText[d]);
  return rot ? 'entdeckt' : 'ÜBERLEBT';
}
(async () => {
  console.log(DATEI + ': ' + fehler.length + ' Fehler, Tests ' + TESTS.join(', '));
  const dirs = Array.from({ length: PARALLEL }, (_, i) => arbeitsordner(i));
  // Grundlauf
  for (const t of TESTS) if (await lauf(dirs[0], t)) { console.log('Grundlauf rot: ' + t); process.exit(1); }
  const reihe = fehler.slice(), erg = [];
  await Promise.all(dirs.map(async (dir) => {
    while (reihe.length) {
      const f = reihe.shift(), r = await pruefe(dir, f);
      erg.push({ f, r });
      if (r !== 'entdeckt') console.log(r + ': ' + DATEI + ':' + f.zeile + ':' + f.spalte + ' ' + f.art + ' | ' + quelle[f.zeile - 1].trim().slice(0, 120));
    }
  }));
  fs.rmSync(tmpBasis, { recursive: true, force: true });
  const n = erg.filter((e) => e.r === 'entdeckt' || e.r === 'ÜBERLEBT').length, ent = erg.filter((e) => e.r === 'entdeckt').length;
  console.log('\nErgebnis ' + DATEI + ': ' + ent + ' von ' + n + ' entdeckt (' + (n ? Math.round(1000 * ent / n) / 10 : 100) + ' %), nicht zugeordnet ' + erg.filter((e) => e.r === 'nicht zugeordnet').length);
  if (process.env.MUT_AUS) fs.writeFileSync(process.env.MUT_AUS, erg.filter((e) => e.r === 'ÜBERLEBT').sort((a, b) => a.f.zeile - b.f.zeile || a.f.spalte - b.f.spalte).map((e) => DATEI + ':' + e.f.zeile + ':' + e.f.spalte + ' ' + e.f.art + ' | ' + quelle[e.f.zeile - 1].trim()).join('\n') + '\n');
})();
