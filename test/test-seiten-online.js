// Seiten, die App und Store-Einträge unter https://dcabrerizo-lab.github.io/Claud/… verlinken, müssen online sein (10.12.2026).
// GitHub Pages veröffentlicht den Hauptordner des Repos (nicht docs/ oder site/). Fund der Link-Prüfung #308:
// nutzungsbedingungen.html (Link in SoLo) und pflege.html (Support-URL im Store-Eintrag der Pflege-App) fehlten dort → 404.
// Prüft: jede verlinkte Seite liegt im Hauptordner und ist gleich wie die Fassung in docs/ (und site/, falls vorhanden).
// Aufruf: node test/test-seiten-online.js
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
let fehler = 0, ok = 0;
const check = (name, bed) => { if (bed) ok++; else { fehler++; console.log('FEHLER: ' + name); } };

const dateien = [];
const sammeln = (d) => {
  for (const e of fs.readdirSync(path.join(ROOT, d), { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) { if (!/node_modules|entwuerfe/.test(e.name)) sammeln(p); }
    else if (/\.(js|html|json|md)$/.test(e.name)) dateien.push(p);
  }
};
sammeln('src');
for (const f of fs.readdirSync(path.join(ROOT, 'docs'))) if (/^(STORE|APPLE|PLAY).*\.md$/i.test(f)) dateien.push(path.join('docs', f));

const seiten = new Set();
for (const f of dateien) {
  const t = fs.readFileSync(path.join(ROOT, f), 'utf8');
  for (const m of t.matchAll(/dcabrerizo-lab\.github\.io\/Claud\/([a-z0-9-]+\.html)/gi)) seiten.add(m[1]);
  // src/app.js baut die Pflege-Datenschutz-Adresse zusammen
  if (/Claud\/datenschutz-pflege' \+/.test(t)) { seiten.add('datenschutz-pflege.html'); seiten.add('datenschutz-pflege-ios.html'); }
}
check('mindestens die bekannten Seiten gefunden', ['datenschutz.html', 'datenschutz-ios.html', 'nutzungsbedingungen.html', 'pflege.html', 'datenschutz-pflege.html'].every((s) => seiten.has(s)));
for (const s of seiten) {
  const haupt = path.join(ROOT, s);
  check(s + ': liegt im Hauptordner (wird von GitHub Pages veröffentlicht)', fs.existsSync(haupt));
  if (!fs.existsSync(haupt)) continue;
  const h = fs.readFileSync(haupt, 'utf8');
  for (const d of ['docs', 'site']) {
    const p = path.join(ROOT, d, s);
    if (fs.existsSync(p)) check(s + ': gleich wie ' + d + '/' + s, fs.readFileSync(p, 'utf8') === h);
  }
}
console.log((fehler ? 'FEHLER' : 'OK') + ': ' + ok + ' Prüfungen bestanden, ' + fehler + ' Fehler (Seiten: ' + [...seiten].sort().join(', ') + ')');
process.exit(fehler ? 1 : 0);
