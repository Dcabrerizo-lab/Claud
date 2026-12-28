#!/usr/bin/env node
// Schnelle Vollerhebung zum Satz „Anträge“ (Ergänzung zu tools/mutation-ablaeufe.js): ALLE eingebauten Fehler gegen die Tests, die nur festgehaltene Ergebnisse vergleichen
// (test/breite-antraege.js, test/breite-schirme.js), im selben Prozess statt je Fehler ein neuer Lauf. Findet in Minuten, welche Art Zeile kein breiter Test sieht. Die verbindliche Quote misst weiter
// tools/mutation-ablaeufe.js. Fehlerliste, Fehlerarten und Ausnahmen kommen von dort (MUT_LISTE).
// Aufruf: node tools/mutation-breite.js [src/wohngeld-antrag.js,…] [--n 20] [--teil k/n] [--jeder m] [--aus Datei]   --stellen Datei: nur diese Stellen („datei:zeile:spalte …“ je Zeile, z. B. eine Datei aus --aus); --versatz v: bei welchem Fehler das Zählen beginnt; --n: Haushalte je Antrag (Standard: wie im Test), --jeder m: nur jeder m-te Fehler
'use strict';
const fs = require('fs'), path = require('path'), { fork, execFileSync } = require('child_process'), Module = require('module'), ROOT = path.join(__dirname, '..'), SRC = path.join(ROOT, 'src') + path.sep;
const wert = (n, s) => { const i = process.argv.indexOf(n); return i < 0 ? s : process.argv[i + 1]; };
if (process.send) {
  // Kind: hält den richtigen Stand im Speicher und vergleicht Zeile für Zeile; die erste Abweichung genügt
  let fremd = null; const js = Module._extensions['.js']; Module._extensions['.js'] = function (m, f) { if (fremd && f === fremd.f) { m._compile(fremd.text, f); return; } js(m, f); };
  const frisch = () => { Object.keys(require.cache).forEach((k) => { if (k.startsWith(SRC)) delete require.cache[k]; }); return (p) => require(SRC + p); };
  const quellen = ['breite-antraege', 'breite-schirme', 'breite-pdf'].map((x) => path.join(ROOT, 'test', x + '.js')).filter((f) => fs.existsSync(f)).map((f) => require(f)), alle = () => { const l = frisch(); return [].concat(...quellen.map((q) => q.einheiten(l))); };
  const soll = {}; const basis = async (name, i) => { const k = name + i; if (!soll[k]) { const s = fremd; fremd = null; const l = []; await alle().filter((u) => u.name === name)[0].lauf(i, (z) => l.push(z)); soll[k] = l; fremd = s; } return soll[k]; };
  process.on('message', async (a) => {
    const f = path.join(ROOT, a.datei), t = fs.readFileSync(f, 'utf8').split('\n'), z = t[a.zeile - 1]; if (!z.startsWith(a.alt, a.spalte)) { process.send({ nr: a.nr, r: 'ungültig' }); return; } t[a.zeile - 1] = z.slice(0, a.spalte) + a.neu + z.slice(a.spalte + a.alt.length);
    let r = ''; const paare = []; try { fremd = null; const namen = alle().filter((u) => u.dateien.includes(a.datei)).map((u) => [u.name, u.haushalte]); for (const [x, h] of namen) for (let i = 0; i < (a.n || h || 20); i++) { await basis(x, i); paare.push([x, i]); } paare.sort((x, y) => x[1] - y[1]);
      fremd = { f, text: t.join('\n') }; const u = {}; alle().forEach((x) => { u[x.name] = x; });
      for (const [x, i] of paare) { const s = basis2(x, i); let k = 0; let anders = false; try { await u[x].lauf(i, (y) => { if (anders || y !== s[k++]) { anders = true; throw new Error('ANDERS'); } }); if (anders) throw new Error('ANDERS'); if (k !== s.length) throw new Error('kürzer'); } catch (g) { r = x + ' ' + i + ': ' + String(g.message).slice(0, 60); break; } }
    } catch (g) { r = 'Laden: ' + String(g.message).slice(0, 80); } fremd = null; process.send({ nr: a.nr, r });
  });
  const basis2 = (x, i) => soll[x + i];
} else {
  const re = /^(\S+):(\d+) Sp\. (\d+) Nr\. (\d+) {2}(.+?) {2}\| /, D = process.argv[2] && !/^--/.test(process.argv[2]) ? process.argv[2].split(',') : null, [K, N] = wert('--teil', '1/1').split('/').map(Number), M = +wert('--jeder', 1), V = +wert('--versatz', 0), ST = wert('--stellen', '') ? new Set(fs.readFileSync(wert('--stellen', ''), 'utf8').split('\n').map((x) => x.split(' ')[0]).filter(Boolean)) : null;
  const OP = { umgekehrt: 1, vertauscht: 1 }; void OP;
  const liste = execFileSync(process.execPath, [path.join(__dirname, 'mutation-ablaeufe.js')], { cwd: ROOT, env: Object.assign({}, process.env, { MUT_SATZ: 'antraege', MUT_LISTE: '1', MUT_ANZAHL: '0', MUT_NUR: '', MUT_DATEI: '' }), maxBuffer: 64 << 20 }).toString().split('\n').map((z) => re.exec(z)).filter((m) => m && (!D || D.includes(m[1])) && (!ST || ST.has(m[1] + ':' + m[2] + ':' + m[3]))).filter((_, i) => (i + V) % (N * M) === (K - 1) * M).map((m) => {
    const f = { datei: m[1], zeile: +m[2], spalte: +m[3], art: m[5] }, z = (liste0(m[1]))[f.zeile - 1], t = /\((\S+) → (\S+)\)/.exec(m[5]);
    if (t) { const s = /^[<>=!&|]+$/.test(t[1]) ? ' ' : ''; f.alt = s + t[1] + s; f.neu = s + t[2] + s; } else { let tiefe = 0, q = null, i = f.spalte + 3; for (; i < z.length; i++) { const c = z[i]; if (q) { if (c === '\\') i++; else if (c === q) q = null; continue; } if (c === "'" || c === '"') { q = c; continue; } if (c === '(') tiefe++; else if (c === ')' && !--tiefe) break; } f.alt = z.slice(f.spalte, i + 1); f.neu = 'if (!(' + z.slice(f.spalte + 4, i) + '))'; } return f; });
  function liste0(d) { liste0[d] = liste0[d] || fs.readFileSync(path.join(ROOT, d), 'utf8').split('\n'); return liste0[d]; }
  const jeDatei = {}, ueber = [], zeit = []; const schreib = () => { if (wert('--aus', '')) fs.writeFileSync(wert('--aus', ''), ueber.concat(zeit.map((x) => 'ZEIT ' + x)).join('\n') + '\n'); }; let nr = 0, kind = null, uhr = null; const t0 = Date.now(), n = +wert('--n', 0);
  const weiter = () => { if (nr >= liste.length) { fertig(); return; } if (!kind) { kind = fork(__filename, [], { stdio: ['ignore', 'ignore', 'ignore', 'ipc'], execArgv: ['--max-old-space-size=3000', '--unhandled-rejections=none'] }); const k = kind; kind.on('message', (m) => { if (k === kind) ergebnis(m.r); }); kind.on('exit', () => { if (k === kind) { kind = null; ergebnis('Absturz'); } }); }
    uhr = setTimeout(() => { const k = kind; kind = null; k.kill('SIGKILL'); ergebnis('Zeitlimit'); }, 240000); kind.send(Object.assign({ nr, n }, liste[nr])); };
  const ergebnis = (r) => { clearTimeout(uhr); const f = liste[nr++], j = jeDatei[f.datei] = jeDatei[f.datei] || [0, 0]; j[0]++; if (/^(Zeitlimit|Absturz)$/.test(r)) zeit.push(f.datei + ':' + f.zeile + ':' + f.spalte + '  ' + r + '  ' + f.art); if (r) j[1]++; else ueber.push(f.datei + ':' + f.zeile + ':' + f.spalte + '  ' + f.art + '  | ' + liste0(f.datei)[f.zeile - 1].slice(Math.max(0, f.spalte - 70), f.spalte + 90)); if (nr % 50 === 0) schreib(); if (nr % 100 === 0) console.log(nr + '/' + liste.length + ' ' + Math.round((Date.now() - t0) / 1000) + ' s, offen ' + ueber.length); weiter(); };
  const fertig = () => { if (kind) { const k = kind; kind = null; k.kill(); } Object.keys(jeDatei).forEach((d) => console.log(d + ': ' + jeDatei[d][1] + ' von ' + jeDatei[d][0] + ' (' + Math.round(1000 * jeDatei[d][1] / jeDatei[d][0]) / 10 + ' %)')); console.log('gesamt ' + (liste.length - ueber.length) + ' von ' + liste.length + ', ' + Math.round((Date.now() - t0) / 1000) + ' s'); zeit.forEach((x) => console.log('Zeitlimit oder Absturz (prüfen): ' + x)); schreib(); if (!wert('--aus', '')) ueber.forEach((x) => console.log(x)); };
  weiter();
}
