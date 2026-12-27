// App-Symbole und Startbilder von SoLo aus dem Logo erzeugen (David 26.12.2026): tools/logo/solo-zeichen.svg (Kachel) und tools/logo/solo-logo.svg (ganzes Logo).
// Schreibt jede vorhandene Bilddatei in ihrer Größe neu: app/assets, Android (Symbole, Startbilder), iOS (AppIcon, Splash). Danach python3 tools/mkicon-pwa.py (Web-App).
// SoLo Pflege & Rente hat eigene Symbole (tools/mkicon-pflege.js) und bleibt unverändert.
// Aufruf: node tools/mkicon.js   (anderes Chromium: CHROME_PFAD=…)
'use strict';
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const R = path.join(__dirname, '..'), GRUND = '#0c2f26';
const innen = (f) => fs.readFileSync(path.join(__dirname, 'logo', f), 'utf8').replace(/<!--[\s\S]*?-->/g, '').replace(/^[\s\S]*?<svg[^>]*>|<\/svg>\s*$/g, '');
const ZEICHEN = innen('solo-zeichen.svg').replace(/<rect[^>]*\/>/, ''), LOGO = innen('solo-logo.svg'), LV = /viewBox="([^"]+)"/.exec(fs.readFileSync(path.join(__dirname, 'logo', 'solo-logo.svg'), 'utf8'))[1].split(' ').map(Number);
const svg = (w, h, inhalt) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${inhalt}</svg>`;
const flaeche = (w, h, r) => `<rect width="${w}" height="${h}" rx="${r || 0}" fill="${GRUND}"/>`;
const zeichen = (w, k) => `<g transform="translate(${w * (1 - k) / 2} ${w * (1 - k) / 2}) scale(${w * k / 100})">${ZEICHEN}</g>`;
const startbild = (w, h) => { const b = Math.min(w * 0.76, h * 0.9, 1100), k = b / LV[2]; return flaeche(w, h) + `<g transform="translate(${(w - b) / 2} ${(h - LV[3] * k) / 2}) scale(${k})">${LOGO}</g>`; };
const groesse = (f) => { const b = fs.readFileSync(f); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
const bilder = [];
const dazu = (f, fn, durchsichtig) => bilder.push([f, fn, durchsichtig]);
const A = path.join(R, 'app', 'assets'), RES = path.join(R, 'app/android/app/src/main/res'), X = path.join(R, 'app/ios/App/App/Assets.xcassets');
['icon-only.png', 'icon.png'].forEach((n) => dazu(path.join(A, n), (w) => flaeche(w, w) + zeichen(w, 1))); // vollflächig: die Stores und iOS runden selbst ab
dazu(path.join(A, 'icon-foreground.png'), (w) => zeichen(w, 0.86), true); dazu(path.join(A, 'icon-background.png'), (w) => flaeche(w, w));
['logo.png', 'logo-dark.png'].forEach((n) => dazu(path.join(A, n), (w) => flaeche(w, w, w * 0.26) + zeichen(w, 1), true));
fs.readdirSync(RES).forEach((d) => {
  const o = path.join(RES, d);
  if (/^mipmap-.*dpi$/.test(d)) {
    dazu(path.join(o, 'ic_launcher.png'), (w) => flaeche(w, w, w * 0.22) + zeichen(w, 1), true); dazu(path.join(o, 'ic_launcher_round.png'), (w) => flaeche(w, w, w / 2) + zeichen(w, 0.86), true);
    dazu(path.join(o, 'ic_launcher_foreground.png'), (w) => zeichen(w, 0.86), true); dazu(path.join(o, 'ic_launcher_background.png'), (w) => flaeche(w, w)); // ic_launcher.xml setzt 16,7 % Rand; etwas kleiner, damit die Kreismaske nichts abschneidet
  }
  if (/^drawable/.test(d) && fs.existsSync(path.join(o, 'splash.png'))) dazu(path.join(o, 'splash.png'), startbild);
});
dazu(path.join(X, 'AppIcon.appiconset', 'AppIcon-512@2x.png'), (w) => flaeche(w, w) + zeichen(w, 1));
fs.readdirSync(path.join(X, 'Splash.imageset')).filter((n) => /\.png$/.test(n)).forEach((n) => dazu(path.join(X, 'Splash.imageset', n), startbild));
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME_PFAD || undefined });
  for (const [f, fn, durchsichtig] of bilder) {
    const [w, h] = groesse(f), p = await b.newPage({ viewport: { width: w, height: h } });
    await p.setContent('<body style="margin:0;background:transparent"><style>svg{display:block}</style>' + svg(w, h, fn(w, h)) + '</body>');
    fs.writeFileSync(f, await p.screenshot({ omitBackground: !!durchsichtig })); await p.close();
  }
  await b.close(); console.log(bilder.length + ' Bilder geschrieben');
})();
