// Native Einstellungen der Variante „SoLo Pflege & Rente“ (docs/VARIANTE-PFLEGE.md) passen zu VARIANTEN in scripts/build.js,
// und SoLo bleibt unverändert: Android (build.gradle ohne productFlavors, Namen/Symbole nur in src/pflege), iOS (Target „App“
// weiter com.Sozialleistungslotse, Anzeigename über SOLO_ANZEIGENAME, pflege.xcconfig). Ohne Android-SDK/Xcode, nur Dateiprüfung.
// Aufruf: node test/test-variante-nativ.js
'use strict';
const fs = require('fs');
const path = require('path');
const { VARIANTEN } = require(path.join(__dirname, '..', 'scripts', 'build.js'));

const R = path.join(__dirname, '..');
const lies = (f) => fs.readFileSync(path.join(R, f), 'utf8');
let fails = 0;
const check = (n, c, x) => { if (!c) { fails++; console.log('FAIL', n, x === undefined ? '' : x); } else console.log('ok  ', n); };
const p = VARIANTEN.pflege, s = VARIANTEN.solo;
const str = (xml, name) => (xml.match(new RegExp('<string name="' + name + '">([^<]*)</string>')) || [])[1];

// Android
const gradle = lies('app/android/app/build.gradle');
check('Android: keine productFlavors (Aufgabennamen assembleDebug/bundleRelease bleiben)', !/productFlavors|flavorDimensions/.test(gradle.replace(/\/\/.*$/gm, '')));
check('Android: Paket-ID je Variante (SoLo zuerst, test/test.js prüft das erste applicationId)', (gradle.match(/applicationId\s+"([^"]+)"/) || [])[1] === s.appId && new RegExp("soloVariante == 'pflege'\\) applicationId \"" + p.appId.replace(/\./g, '\\.') + '"').test(gradle));
check('Android: Variante aus variante.json, Abbruch bei Widerspruch', /assets\/public\/variante\.json/.test(gradle) && /GradleException\("Variante/.test(gradle));
const rel = lies('app/android/app/src/pflege/res-name/values/strings.xml');
const dbg = lies('app/android/app/src/pflege/res-name-test/values/strings.xml');
check('Android: Name auf dem Startbildschirm = Kurzname', str(rel, 'app_name') === p.kurzname && str(rel, 'title_activity_main') === p.kurzname, str(rel, 'app_name'));
check('Android: Test-App „… Test“', str(dbg, 'app_name') === p.kurzname + ' Test');
check('Android: package_name/custom_url_scheme der Variante', [rel, dbg].every((x) => str(x, 'package_name') === p.appId && str(x, 'custom_url_scheme') === p.appId));
check('Android: SoLo-Namen unverändert', str(lies('app/android/app/src/main/res/values/strings.xml'), 'app_name') === 'SoLo' && str(lies('app/android/app/src/debug/res/values/strings.xml'), 'app_name') === 'SoLo Test');
const dichten = ['ldpi', 'mdpi', 'hdpi', 'xhdpi', 'xxhdpi', 'xxxhdpi'];
const namen = ['ic_launcher.png', 'ic_launcher_round.png', 'ic_launcher_foreground.png', 'ic_launcher_background.png'];
const fehlt = [];
dichten.forEach((d) => namen.forEach((n) => {
  const f = path.join(R, 'app/android/app/src/pflege/res-symbol/mipmap-' + d, n);
  const g = path.join(R, 'app/android/app/src/main/res/mipmap-' + d, n);
  if (!fs.existsSync(f)) { fehlt.push(d + '/' + n); return; }
  const w = (x) => fs.readFileSync(x).readUInt32BE(16);
  if (w(f) !== w(g)) fehlt.push(d + '/' + n + ' (Größe ' + w(f) + ' statt ' + w(g) + ')');
}));
check('Android: alle Symbole der Variante in den Größen von SoLo', fehlt.length === 0, fehlt.join(', '));

// iOS
const pbx = lies('app/ios/App/App.xcodeproj/project.pbxproj');
const ids = [...new Set(pbx.match(/PRODUCT_BUNDLE_IDENTIFIER = [^;]*/g))];
check('iOS: Target „App“ bleibt com.Sozialleistungslotse (Prüfung in ios-testflight.yml)', ids.length === 1 && ids[0] === 'PRODUCT_BUNDLE_IDENTIFIER = ' + s.appId, ids.join(' | '));
check('iOS: SOLO_ANZEIGENAME = SoLo in Debug und Release', (pbx.match(/SOLO_ANZEIGENAME = SoLo;/g) || []).length === 2);
check('iOS: Anzeigename aus SOLO_ANZEIGENAME', /<key>CFBundleDisplayName<\/key>\s*<string>\$\(SOLO_ANZEIGENAME\)<\/string>/.test(lies('app/ios/App/App/Info.plist')));
const xc = lies('app/ios/App/pflege.xcconfig');
const xv = (k) => (xc.match(new RegExp('^' + k + ' = (.*)$', 'm')) || [])[1];
check('iOS: pflege.xcconfig Bundle-ID, Name, Symbol', xv('PRODUCT_BUNDLE_IDENTIFIER') === p.appId && xv('SOLO_ANZEIGENAME') === p.kurzname && xv('ASSETCATALOG_COMPILER_APPICON_NAME') === 'AppIconPflege');
const ic = JSON.parse(lies('app/ios/App/App/Assets.xcassets/AppIconPflege.appiconset/Contents.json'));
const icf = path.join(R, 'app/ios/App/App/Assets.xcassets/AppIconPflege.appiconset', ic.images[0].filename);
check('iOS: Symbol 1024 px vorhanden', fs.existsSync(icf) && fs.readFileSync(icf).readUInt32BE(16) === 1024);


// iOS: eigenes Target „App Pflege“ (Probebau 05.12.2026: -xcconfig galt auch für die Capacitor-Pakete). Werte nur in pflege.xcconfig,
// das Target setzt sie nicht selbst (Target-Werte hätten Vorrang vor der xcconfig).
const tBlock = (pbx.match(/\/\* App Pflege \*\/ = \{\s*isa = PBXNativeTarget;[\s\S]*?\n\t\t\};/) || [''])[0];
check('iOS: Target „App Pflege“ vorhanden und im Projekt eingetragen', !!tBlock && /targets = \([^)]*\/\* App Pflege \*\//.test(pbx));
const cfgs = [...pbx.matchAll(/\/\* (Debug|Release) \(App Pflege\) \*\/ = \{\s*isa = XCBuildConfiguration;\s*baseConfigurationReference = \w+ \/\* ([^*]+) \*\/;\s*buildSettings = \{([\s\S]*?)\n\t\t\t\};/g)];
check('iOS: App Pflege Debug/Release mit pflege-debug.xcconfig bzw. pflege.xcconfig', cfgs.length === 2 && cfgs.find((m) => m[1] === 'Debug')[2].trim() === 'pflege-debug.xcconfig' && cfgs.find((m) => m[1] === 'Release')[2].trim() === 'pflege.xcconfig');
check('iOS: App Pflege setzt Bundle-ID, Symbol, Name, Info.plist und Version nicht selbst', cfgs.every((m) => !/PRODUCT_BUNDLE_IDENTIFIER|ASSETCATALOG_COMPILER_APPICON_NAME|SOLO_ANZEIGENAME|INFOPLIST_FILE|MARKETING_VERSION/.test(m[3])));
check('iOS: pflege-debug.xcconfig bindet debug.xcconfig und pflege.xcconfig ein', /#include "\.\.\/debug\.xcconfig"/.test(lies('app/ios/App/pflege-debug.xcconfig')) && /#include "pflege\.xcconfig"/.test(lies('app/ios/App/pflege-debug.xcconfig')));
check('iOS: pflege.xcconfig mit eigener Info-Pflege.plist und Version der Variante', xv('INFOPLIST_FILE') === 'App/Info-Pflege.plist' && xv('MARKETING_VERSION') === p.version, xv('MARKETING_VERSION'));
// Info-Pflege.plist = Info.plist bis auf die gewollten Unterschiede (Sie-Form, Startbild, Dateityp nur importiert)
const ip = lies('app/ios/App/App/Info.plist'), ipp = lies('app/ios/App/App/Info-Pflege.plist');
const norm = (x) => x.replace(/<!--[\s\S]*?-->/g, '').replace(/deinem|deiner/g, 'X').replace(/Ihrem|Ihrer/g, 'X')
  .replace(/<key>LSHandlerRank<\/key>\s*<string>\w+<\/string>/, 'RANG').replace(/UT(Ex|Im)portedTypeDeclarations/, 'UTTYP')
  .replace(/<key>UILaunchStoryboardName<\/key>\s*<string>LaunchScreen<\/string>/, 'START').replace(/<key>UILaunchScreen<\/key>\s*<dict>[\s\S]*?<\/dict>/, 'START').replace(/\s+/g, ' ');
check('iOS: Info-Pflege.plist gleich Info.plist bis auf die gewollten Unterschiede', norm(ip) === norm(ipp));
check('iOS: SoLo bleibt Besitzer des Dateityps .solo, die Variante importiert ihn (Rang Alternate)', /UTExportedTypeDeclarations/.test(ip) && /<string>Owner<\/string>/.test(ip) && /UTImportedTypeDeclarations/.test(ipp) && /<string>Alternate<\/string>/.test(ipp) && !/UTExported/.test(ipp));
check('iOS: Startbild der Variante (UILaunchScreen SplashPflege), SoLo weiter LaunchScreen.storyboard', /<key>UIImageName<\/key>\s*<string>SplashPflege<\/string>/.test(ipp) && /<key>UIColorName<\/key>\s*<string>SplashGrundPflege<\/string>/.test(ipp) && /<key>UILaunchStoryboardName<\/key>\s*<string>LaunchScreen<\/string>/.test(ip));
check('iOS: Berechtigungstexte der Variante in Sie-Form', !/\b(dein|deine|deinem|deiner)\b/.test(ipp.replace(/<!--[\s\S]*?-->/g, '')));
const xa = 'app/ios/App/App/Assets.xcassets/';
check('iOS: SplashPflege (1x/2x/3x) und SplashGrundPflege (hell/dunkel) vorhanden', JSON.parse(lies(xa + 'SplashPflege.imageset/Contents.json')).images.every((i) => fs.existsSync(path.join(R, xa, 'SplashPflege.imageset', i.filename))) && JSON.parse(lies(xa + 'SplashGrundPflege.colorset/Contents.json')).colors.length === 2);
// Android: Startbild der Variante in allen Ordnern und Größen von SoLo (sonst gewänne ein genauer passender SoLo-Ordner)
const MRES = path.join(R, 'app/android/app/src/main/res'), sp = [];
fs.readdirSync(MRES).filter((d) => fs.existsSync(path.join(MRES, d, 'splash.png'))).forEach((d) => {
  const f = path.join(R, 'app/android/app/src/pflege/res-symbol', d, 'splash.png');
  const g = (x) => { const b = fs.readFileSync(x); return b.readUInt32BE(16) + 'x' + b.readUInt32BE(20); };
  if (!fs.existsSync(f)) sp.push(d + ' fehlt'); else if (g(f) !== g(path.join(MRES, d, 'splash.png'))) sp.push(d + ' Größe');
});
check('Android: Startbild der Variante in allen ' + fs.readdirSync(MRES).filter((d) => fs.existsSync(path.join(MRES, d, 'splash.png'))).length + ' Ordnern von SoLo', sp.length === 0, sp.join(', '));
// Version und Mitteilungsfarbe
check('Version der Variante: 1.0.0, eigener versionCode-Bereich ab 10001 (nie SoLo-Codes wie 154)', p.version === '1.0.0' && p.versionCodeAb === 10001 && !s.version);
check('Android: versionName aus variante.json, Abbruch bei versionCode unter dem Bereich (signierter Bau)', /soloVariante == 'pflege' && soloVarianteJson\.version\) versionName soloVarianteJson\.version/.test(gradle) && /versionCodeAb/.test(gradle) && /ANDROID_KEYSTORE_FILE/.test(gradle));
const blau = (lies('tools/mkicon-pflege.js').match(/const BLAU = '(#[0-9a-f]{6})'/) || [])[1];
check('Mitteilungsfarbe der Variante = Pflege-Blau des Symbols', !!blau && lies('scripts/variante-nach-sync.js').includes("pflege: '" + blau + "'") && /variante-nach-sync\.js/.test(require(path.join(R, 'package.json')).scripts['build:app']));
check('SoLo-Mitteilungsfarbe = Dunkelgrün des Logos (capacitor.config.json)', JSON.parse(lies('app/capacitor.config.json')).plugins.LocalNotifications.iconColor === '#0c2f26');
const pb = lies('tools/paket-bauen.sh');
check('tools/paket-bauen.sh kennt VARIANTE=pflege (eigene Paket-ID, Bereichsprüfung, Trockenlauf)', /pflege\)/.test(pb) && /PKG=com\.Sozialleistungslotse\.pflege/.test(pb) && /VCAB/.test(pb) && /TROCKEN/.test(pb));

console.log(fails ? fails + ' Fehler' : 'Alle Prüfungen bestanden');
process.exit(fails ? 1 : 0);
