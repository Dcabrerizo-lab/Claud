// Selbstprobe des Liefer-Tests an absichtlich eingebauten Fehlern (test/daten/liefer-fehler.json): Jede Reise muss an ihrem Fehler rot werden, sonst zählt sie nicht.
// Aufruf: node tools/liefer/selbstprobe.js [--nur id,id] [--teil k/n] [--vorher <zuletzt gelieferte Datei>] [--breite 1366] [--ordner Ausgabe]. Der Quelltext bleibt unverändert: Eingebaut wird in eine Kopie im Temp-Ordner.
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), { spawnSync } = require('child_process'), ROOT = path.join(__dirname, '../..');
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i > 0 ? process.argv[i + 1] : d; }, NUR = arg('nur', '').split(',').filter(Boolean), [TEIL, VON] = arg('teil', '1/1').split('/').map(Number), ORDNER = path.resolve(arg('ordner', path.join(os.tmpdir(), 'liefer-selbst-' + process.pid)));
const { REISEN } = require('./reisen.js'), alle = JSON.parse(fs.readFileSync(path.join(ROOT, 'test/daten/liefer-fehler.json'), 'utf8')).fehler, alt = JSON.parse(fs.readFileSync(path.join(ROOT, 'test/daten/liefer-selbstprobe.json'), 'utf8')).funde, zeilen = [];
const ohne = Object.keys(REISEN).filter((r) => !alle.concat(alt).some((f) => f.reise === r)); let rot = ohne.length; if (ohne.length) { zeilen.push('- 🔴 Reisen ohne eingebauten Fehler: ' + ohne.join(', ')); console.log('Reisen ohne eingebauten Fehler (zählen nicht): ' + ohne.join(', ')); }
fs.mkdirSync(ORDNER, { recursive: true });
alle.filter((f, i) => (NUR.length ? NUR.includes(f.id) : i % VON === TEIL - 1)).forEach((f) => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'liefer-f-')), ziel = path.join(ORDNER, f.id); let gut = false, warum = '';
  try {
    for (const d of fs.readdirSync(ROOT)) if (!/^(\.git|node_modules|dist|docs|tmp|liefer)$/.test(d)) fs.cpSync(path.join(ROOT, d), path.join(tmp, d), { recursive: true, filter: (q) => !/[\\/](node_modules|www|android|ios)$/.test(q) });
    fs.symlinkSync(fs.realpathSync(path.join(ROOT, 'node_modules')), path.join(tmp, 'node_modules')); if (fs.existsSync(path.join(ROOT, 'app/node_modules'))) fs.symlinkSync(fs.realpathSync(path.join(ROOT, 'app/node_modules')), path.join(tmp, 'app/node_modules'));
    const q = path.join(tmp, f.datei), t = fs.readFileSync(q, 'utf8'); if (t.split(f.alt).length !== 2) throw new Error('Stelle nicht genau einmal in ' + f.datei + ': Eintrag anpassen'); fs.writeFileSync(q, t.split(f.alt).join(f.neu));
    const b = spawnSync('node', ['scripts/build.js'], { cwd: tmp, encoding: 'utf8' }), html = path.join(tmp, 'dist/solo-start.html'); if (b.status || !fs.existsSync(html)) throw new Error('Bau gescheitert: ' + (b.stderr || b.stdout).slice(-300));
    const erw = path.join(tmp, 'erwarte.json'); fs.writeFileSync(erw, JSON.stringify({ funde: [f] })); const args = [path.join(ROOT, 'tools/liefer-test.js'), html, '--reise', f.reise, '--breite', f.breite || arg('breite', '1366'), '--ordner', ziel, '--erwarte', erw].concat(arg('vorher', '') ? ['--vorher', path.resolve(arg('vorher', ''))] : [], f.args || []);
    const r = spawnSync('node', args, { encoding: 'utf8', env: Object.assign({}, process.env, { LIEFER_NUR: f.nur || '' }), maxBuffer: 1 << 28, timeout: 20 * 60000 }); gut = r.status === 0; warum = gut ? '' : (r.stdout + r.stderr).slice(-1500);
  } catch (e) { warum = e.message; }
  fs.rmSync(tmp, { recursive: true, force: true }); if (!gut) rot++; console.log((gut ? 'gesehen: ' : 'NICHT GESEHEN: ') + f.reise + ' – ' + f.was + (warum ? '\n' + warum : '')); zeilen.push('- ' + (gut ? '🟢' : '🔴') + ' **' + f.reise + '**: ' + f.was);
});
fs.writeFileSync(path.join(ORDNER, 'bericht.md'), '# Selbstprobe an eingebauten Fehlern\n\n' + zeilen.join('\n') + '\n'); console.log(rot ? 'Selbstprobe NICHT bestanden' : 'Selbstprobe bestanden'); process.exit(rot ? 1 : 0);
