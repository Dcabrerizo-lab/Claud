// Nach „cap sync“ (Teil von npm run build:app): Capacitor-Einstellungen der App-Variante in die erzeugten Kopien schreiben.
// cap sync kopiert app/capacitor.config.json nach android/app/src/main/assets/ und ios/App/App/ (beide nicht im Repo, bei jedem Sync neu).
// Für SoLo Pflege & Rente (www/variante.json vorhanden): Mitteilungsfarbe in Pflege-Blau (LocalNotifications.iconColor, nur Android nutzt sie),
// appId und appName der Variante. Für SoLo tut das Skript nichts, die Kopien bleiben wie von cap sync erzeugt.
// Farbe: --c-pflege, dieselbe wie Symbol und Startbild (tools/mkicon-pflege.js, tools/mksplash-pflege.js).
'use strict';
const fs = require('fs');
const path = require('path');

const APP = path.join(__dirname, '..', 'app');
const FARBE = { pflege: '#3d67a3' };
const vj = path.join(APP, 'www', 'variante.json');
if (!fs.existsSync(vj)) process.exit(0);
const v = JSON.parse(fs.readFileSync(vj, 'utf8'));
if (!FARBE[v.id]) throw new Error('variante-nach-sync: keine Mitteilungsfarbe für Variante ' + v.id);
const kopien = ['android/app/src/main/assets/capacitor.config.json', 'ios/App/App/capacitor.config.json'].map((f) => path.join(APP, f)).filter((f) => fs.existsSync(f));
if (!kopien.length) throw new Error('variante-nach-sync: keine Capacitor-Einstellungen gefunden (lief cap sync?)');
kopien.forEach((f) => {
  const c = JSON.parse(fs.readFileSync(f, 'utf8'));
  c.appId = v.appId; c.appName = v.appName;
  c.plugins = c.plugins || {}; c.plugins.LocalNotifications = Object.assign({}, c.plugins.LocalNotifications, { iconColor: FARBE[v.id] });
  fs.writeFileSync(f, JSON.stringify(c, null, 2) + '\n');
});
console.log('Variante ' + v.name + ': Mitteilungsfarbe ' + FARBE[v.id] + ', appId ' + v.appId + ' in ' + kopien.length + ' Capacitor-Einstellungen');
