// Startbild (Splash) für „SoLo Pflege & Rente“ (Variante pflege, docs/VARIANTE-PFLEGE.md): gleicher Aufbau wie das SoLo-Startbild
// (cremefarbener bzw. dunkler Grund, Symbol in der Mitte), aber mit dem Pflege-Symbol in Pflege-Blau (wie tools/mkicon-pflege.js).
// SoLo bleibt unverändert: Die Dateien liegen nur dort, wo ausschließlich die Variante sie nutzt:
//  - Android: app/android/app/src/pflege/res-symbol/drawable*/splash.png (alle 26 Ordner wie src/main/res, sonst gewänne dort ein
//    genauer passender SoLo-Ordner, z. B. drawable-port-hdpi). build.gradle nimmt res-symbol nur bei VARIANTE=pflege dazu.
//  - iOS: app/ios/App/App/Assets.xcassets/SplashPflege.imageset (Symbol) und SplashGrundPflege.colorset (Grund hell/dunkel); nur das
//    Target „App Pflege“ nutzt sie (UILaunchScreen in App/Info-Pflege.plist). SoLo zeigt weiter LaunchScreen.storyboard mit „Splash“.
// Maße wie SoLo (gemessen 05.12.2026): Android Symbol = 30 % der Bildbreite.
// Aufruf: node tools/mksplash-pflege.js   (Playwright-Chromium; anderes Chromium mit CHROME_PFAD=…)
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const MAIN = path.join(ROOT, 'app', 'android', 'app', 'src', 'main', 'res');
const RES = path.join(ROOT, 'app', 'android', 'app', 'src', 'pflege', 'res-symbol');
const IOS = path.join(ROOT, 'app', 'ios', 'App', 'App', 'Assets.xcassets', 'SplashPflege.imageset');
const BLAU = '#3d67a3', CREME = '#fffaf3', KORALLE = '#ff7a59', DUNKEL = '#1b1815'; // wie tools/mkicon-pflege.js; Grund wie SoLo-Startbild
const BLASE = `<path d="M30 26h40a12 12 0 0 1 12 12v20a12 12 0 0 1-12 12H50L36 82V70h-6a12 12 0 0 1-12-12V38a12 12 0 0 1 12-12z" fill="${CREME}"/>` +
  `<path d="M37 48l9 9 18-18" fill="none" stroke="${KORALLE}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>`;
const HERZ = `<circle cx="74" cy="74" r="15" fill="${CREME}" stroke="${BLAU}" stroke-width="3"/>` +
  `<path d="M74 84l-8.2-8.1a5.3 5.3 0 0 1 7.5-7.5l.7.7.7-.7a5.3 5.3 0 0 1 7.5 7.5z" fill="${KORALLE}"/>`;
const SYMBOL = `<rect width="100" height="100" rx="26" fill="${BLAU}"/><g transform="translate(50 50) scale(.86) translate(-50 -52)">${BLASE}${HERZ}</g>`;

function groesse(f) { const b = fs.readFileSync(f); return [b.readUInt32BE(16), b.readUInt32BE(20)]; }

(async () => {
  const b = await chromium.launch(process.env.CHROME_PFAD ? { executablePath: process.env.CHROME_PFAD } : {});
  const p = await b.newPage();
  const render = async (w, h, s, grund, ziel) => {
    await p.setViewportSize({ width: w, height: h });
    await p.setContent(`<body style="margin:0;background:${grund};width:${w}px;height:${h}px;display:flex;align-items:center;justify-content:center">` +
      `<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}" viewBox="0 0 100 100">${SYMBOL}</svg></body>`);
    fs.mkdirSync(path.dirname(ziel), { recursive: true });
    await p.screenshot({ path: ziel });
  };
  const ordner = fs.readdirSync(MAIN).filter((d) => /^drawable/.test(d) && fs.existsSync(path.join(MAIN, d, 'splash.png')));
  for (const d of ordner) {
    const [w, h] = groesse(path.join(MAIN, d, 'splash.png'));
    await render(w, h, Math.round(w * 0.3), /night/.test(d) ? DUNKEL : CREME, path.join(RES, d, 'splash.png'));
  }
  // iOS: Startbildschirm über UILaunchScreen in Info-Pflege.plist (kein Storyboard nötig): Symbol 96 pt in der Mitte (SoLo: ca. 95 pt
  // bei 390 pt Breite), Grundfarbe aus der Farbe SplashGrundPflege (hell/dunkel wie SoLo).
  fs.rmSync(IOS, { recursive: true, force: true });
  const bilder = [];
  for (const [f, px] of [['1x', 96], ['2x', 192], ['3x', 288]]) {
    await p.setViewportSize({ width: px, height: px });
    await p.setContent('<body style="margin:0;background:transparent"><svg xmlns="http://www.w3.org/2000/svg" width="' + px + '" height="' + px + '" viewBox="0 0 100 100">' + SYMBOL + '</svg></body>');
    fs.mkdirSync(IOS, { recursive: true });
    await p.screenshot({ path: path.join(IOS, 'SplashPflege@' + f + '.png'), omitBackground: true });
    bilder.push({ idiom: 'universal', filename: 'SplashPflege@' + f + '.png', scale: f });
  }
  fs.writeFileSync(path.join(IOS, 'Contents.json'), JSON.stringify({ images: bilder, info: { version: 1, author: 'xcode' } }, null, 2) + '\n');
  const farbe = (hex) => ({ 'color-space': 'srgb', components: { red: '0x' + hex.slice(1, 3), green: '0x' + hex.slice(3, 5), blue: '0x' + hex.slice(5, 7), alpha: '1.000' } });
  const GRUND = path.join(path.dirname(IOS), 'SplashGrundPflege.colorset');
  fs.mkdirSync(GRUND, { recursive: true });
  fs.writeFileSync(path.join(GRUND, 'Contents.json'), JSON.stringify({ colors: [
    { idiom: 'universal', color: farbe(CREME) },
    { idiom: 'universal', appearances: [{ appearance: 'luminosity', value: 'dark' }], color: farbe(DUNKEL) }
  ], info: { version: 1, author: 'xcode' } }, null, 2) + '\n');
  await b.close();
  console.log('Startbild Pflege: ' + ordner.length + ' Android-Ordner, iOS SplashPflege + SplashGrundPflege');
})().catch((e) => { console.error(e); process.exit(1); });
