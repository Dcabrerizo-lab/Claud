'use strict';
// Aushang fürs Wartezimmer (A4) als PDF bauen. Ohne Internet, Schriften und Logo werden eingebettet.
//   node docs/plakat/bauen.js                                  Entwurf mit sichtbarem Platzhalter statt QR-Code
//   node docs/plakat/bauen.js --adresse https://beispiel.de/x  fertig: QR-Code und Adresse zum Abtippen
//   weitere Angaben: --ziel <Ordner> (Standard: out/plakat neben dem Repo-Ordner), --schriften <Ordner, der @fontsource enthält; mehrere mit :>
const fs = require('fs'), path = require('path'), os = require('os'), { pathToFileURL } = require('url');
const HIER = __dirname, ROOT = path.join(HIER, '..', '..');
const arg = (n) => { const i = process.argv.indexOf('--' + n); if (i < 0) return null; const w = process.argv[i + 1]; if (!w || w.startsWith('--')) throw new Error('Angabe fehlt: --' + n); return w; };
const esc = (s) => s.replace(/[&<>"]/g, (c) => '&#' + c.charCodeAt(0) + ';');

// Paket, Schriftname, Stärken, Zeichensätze; unicode-range wie bei Fontsource
const LAT = 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212';
const EXT = 'U+0100-0130,U+0132-0151,U+0154-02BA,U+1E00-1EFF', KYR = 'U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116';
const SCHRIFTEN = [['nunito', 'Nunito', [800], ['latin', 'latin-ext']], ['atkinson-hyperlegible', 'Atkinson Hyperlegible', [400], ['latin', 'latin-ext']],
  ['noto-sans', 'Noto Sans', [400], ['latin', 'latin-ext', 'cyrillic']], ['noto-sans-arabic', 'Noto Sans Arabic', [400], ['arabic']]];
function schriften(orte) {
  let css = '';
  for (const [paket, name, staerken, saetze] of SCHRIFTEN) for (const w of staerken) for (const s of saetze) {
    const f = orte.map((o) => path.join(o, '@fontsource', paket, 'files', `${paket}-${s}-${w}-normal.woff2`)).find((x) => fs.existsSync(x));
    if (!f) throw new Error(`Schrift fehlt: ${paket} (${s}, ${w}). In app/ „npm install“ ausführen oder --schriften angeben.`);
    const bereich = { latin: LAT, 'latin-ext': EXT, cyrillic: KYR }[s];
    css += `@font-face{font-family:'${name}';font-weight:${w};src:url(data:font/woff2;base64,${fs.readFileSync(f).toString('base64')}) format('woff2');${bereich ? 'unicode-range:' + bereich : ''}}\n`;
  }
  return css;
}
function adressePruefen(a) {
  let u; try { u = new URL(a); } catch (e) { throw new Error('Keine gültige Adresse: ' + a); }
  if (u.protocol !== 'https:' || !u.hostname.includes('.') || u.username || u.search || u.hash) throw new Error('Bitte eine feste https-Adresse ohne Zusätze (?, #) angeben: ' + a);
  return u.href.replace(/\/$/, '');
}
function qr(text) {
  const qrcode = new Function(fs.readFileSync(path.join(ROOT, 'src', 'vendor', 'qrcode.js'), 'utf8') + '\nreturn qrcode;')();
  const q = qrcode(0, 'Q'); q.addData(text); q.make();
  const n = q.getModuleCount(), r = 4; let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x + r} ${y + r}h1v1h-1z`;
  return `<svg viewBox="0 0 ${n + 2 * r} ${n + 2 * r}" shape-rendering="crispEdges" role="img" aria-label="QR-Code"><path fill="#fff" d="M0 0h${n + 2 * r}v${n + 2 * r}H0z"/><path d="${d}"/></svg>`;
}
function seite(adresse, orte) {
  const teile = {
    SCHRIFTEN: schriften(orte),
    LOGO: fs.readFileSync(path.join(ROOT, 'tools', 'logo', 'sprechblase.svg'), 'utf8').replace(/<!--[\s\S]*?-->/, '').replace(/ width="1024" height="1024"/, ''),
    CODE: adresse ? `<div class="code">${qr(adresse)}</div>` : '<div class="code leer"><span class="gross">PLATZHALTER</span><span>Hier kommt der<br>QR-Code hin.<br>Noch nicht aushängen.</span></div>',
    ADRESSE: adresse ? `<b>${esc(adresse.replace(/^https:\/\//, ''))}</b>` : '<b class="leer">PLATZHALTER: Adresse folgt</b>'
  };
  return fs.readFileSync(path.join(HIER, 'plakat.html'), 'utf8').replace(/\{\{([A-Z]+)\}\}/g, (g, k) => teile[k] ?? g);
}
async function main() {
  const roh = arg('adresse'), adresse = roh && adressePruefen(roh), ziel = path.resolve(arg('ziel') || path.join(ROOT, '..', 'out', 'plakat'));
  const orte = [...(arg('schriften') || '').split(':').filter(Boolean), path.join(ROOT, 'app', 'node_modules')];
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'plakat-')), html = path.join(tmp, 'plakat.html');
  fs.writeFileSync(html, seite(adresse, orte)); fs.mkdirSync(ziel, { recursive: true });
  const { chromium } = require('playwright');
  const b = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
  try {
    const p = await b.newPage({ viewport: { width: 794, height: 1123 } });
    await p.goto(pathToFileURL(html).href); await p.evaluate(() => document.fonts.ready);
    // Nichts darf abgeschnitten sein oder in den Nachbarn laufen
    const zuViel = await p.evaluate(() => {
      const f = [], blatt = document.querySelector('.blatt'); if (blatt.scrollHeight > blatt.clientHeight + 1) f.push('Blatt läuft über um ' + (blatt.scrollHeight - blatt.clientHeight) + ' px');
      const teile = [...blatt.children]; teile.forEach((t, i) => {
        const r = t.getBoundingClientRect(), name = t.className || t.tagName;
        for (const k of t.querySelectorAll('*')) { const q = k.getBoundingClientRect(); if (q.bottom > r.bottom + 1 || q.right > r.right + 1 || q.left < r.left - 1) { f.push(`läuft über: ${name} (${k.textContent.trim().slice(0, 30)})`); break; } }
        if (i && r.top < teile[i - 1].getBoundingClientRect().bottom - 1) f.push('überlappt: ' + name);
      });
      return f;
    });
    if (zuViel.length) throw new Error(zuViel.join('; '));
    const datei = path.join(ziel, adresse ? 'SoLo-Aushang-Wartezimmer.pdf' : 'SoLo-Aushang-Wartezimmer-ENTWURF.pdf');
    await p.pdf({ path: datei, width: '210mm', height: '297mm', printBackground: true, preferCSSPageSize: true });
    console.log(datei);
  } finally { await b.close(); fs.rmSync(tmp, { recursive: true, force: true }); }
}
module.exports = { adressePruefen, qr, seite };
if (require.main === module) main().catch((e) => { console.error(e.message); process.exit(1); });
