// Kopie des Quelltexts bauen, ohne den Arbeitsordner zu ändern: für eingebaute Fehler (selbstprobe.js) und für die Reisen der Beratung mit Test-Lizenz.
// Aufruf: node tools/liefer/bauen.js <Ausgabe-Ordner>  → SoLo-Testlizenz.html (gleicher Quelltext, nur der öffentliche Lizenz-Schlüssel ist ein Testschlüssel) und test-lizenz.txt (Code zum Einfügen, gilt nur für diese Datei)
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), { spawnSync } = require('child_process'), { webcrypto } = require('crypto'), ROOT = path.join(__dirname, '../..');
function kopie(tmp, stand) {
  if (stand) { const r = spawnSync('sh', ['-c', 'git archive "$1" | tar -x -C "$2"', 'sh', stand, tmp], { cwd: ROOT, encoding: 'utf8' }); if (r.status || !fs.existsSync(path.join(tmp, 'src'))) throw new Error('Stand ' + stand + ' nicht da: ' + r.stderr); } else for (const d of fs.readdirSync(ROOT)) if (!/^(\.git|node_modules|dist|docs|tmp|liefer)$/.test(d)) fs.cpSync(path.join(ROOT, d), path.join(tmp, d), { recursive: true, filter: (q) => !/[\\/](node_modules|www|android|ios)$/.test(q) });
  fs.symlinkSync(fs.realpathSync(path.join(ROOT, 'node_modules')), path.join(tmp, 'node_modules')); if (fs.existsSync(path.join(ROOT, 'app/node_modules'))) fs.symlinkSync(fs.realpathSync(path.join(ROOT, 'app/node_modules')), path.join(tmp, 'app/node_modules'));
}
function bauen(tmp) { const b = spawnSync('node', ['scripts/build.js'], { cwd: tmp, encoding: 'utf8' }), html = path.join(tmp, 'dist/solo-start.html'); if (b.status || !fs.existsSync(html)) throw new Error('Bau gescheitert: ' + (b.stderr || b.stdout).slice(-300)); return html; }
// Eigenes Schlüsselpaar nur für diesen Bau: der öffentliche Teil kommt in die Kopie, der private bleibt im Speicher. → Pfad des Lizenz-Codes
async function lizenz(tmp) {
  const L = require('../../erweiterungen/lizenz.js'), kp = await webcrypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']), z = path.join(tmp, 'erweiterungen/lizenz-schluessel.json'), k = JSON.parse(fs.readFileSync(z, 'utf8')), pub = await webcrypto.subtle.exportKey('jwk', kp.publicKey);
  k.jwk = Object.assign({}, k.jwk, { x: pub.x, y: pub.y }); fs.writeFileSync(z, JSON.stringify(k)); const code = L.b64u.aus(Buffer.from(JSON.stringify(await L.signiere({ v: 1, id: 'TEST-1', stelle: 'Test-Beratungsstelle', plaetze: 1, ab: '2020-01-01', bis: '2099-12-31', ausgestellt: '2020-01-01' }, await webcrypto.subtle.exportKey('jwk', kp.privateKey))), 'utf8')), aus = path.join(tmp, 'test-lizenz.txt'); fs.writeFileSync(aus, code); return aus;
}
function mitLizenz(tmp) { const r = spawnSync('node', [__filename, '--lizenz', tmp], { encoding: 'utf8' }); if (r.status) throw new Error('Testlizenz: ' + r.stderr.slice(-300)); return path.join(tmp, 'test-lizenz.txt'); }
module.exports = { ROOT, kopie, bauen, mitLizenz };
if (require.main === module) (async () => {
  if (process.argv[2] === '--lizenz') { await lizenz(process.argv[3]); return; }
  const aus = path.resolve(process.argv[2] || path.join(os.tmpdir(), 'liefer-lizenz')), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'liefer-b-')); fs.mkdirSync(aus, { recursive: true });
  try { kopie(tmp); const l = await lizenz(tmp); fs.copyFileSync(bauen(tmp), path.join(aus, 'SoLo-Testlizenz.html')); fs.copyFileSync(l, path.join(aus, 'test-lizenz.txt')); console.log('gebaut: ' + aus); } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
})().catch((e) => { console.error(e.stack); process.exit(1); });
