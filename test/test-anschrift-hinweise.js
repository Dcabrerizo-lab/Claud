// Keine Hinweissätze oder Platzhalter als Adresszeile (Verkaufsreife-Prüfung 02.12.2026: Landratsamt Görlitz stand mit „Landratsamt Görlitz -
// Bei Schriftverkehr bitte betreffendes Amt mit angeben!“ als erster Briefzeile in der App). Prüft alle Anschriften (Paare „Zeile, PLZ Ort“) in
// content/behoerden-*.json und die Regel in tools/build-behoerden-pvog.js (hinweisZeile). Aufruf: node test/test-anschrift-hinweise.js
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
let n = 0, fails = 0;
const ck = (name, ok, info) => { n++; if (!ok) { fails++; console.log('FAIL ' + name + (info !== undefined ? ' ' + JSON.stringify(info) : '')); } };
const HINWEIS = /\bbitte\b|schriftverkehr|\bangeben\b|\bhinweis\b|!|navigationsger|^postfach\.?$|^n\.? ?n\.?$|^postanschrift:/i;
let paare = 0;
const schlecht = [];
const lauf = (x, datei) => {
  if (Array.isArray(x)) {
    if (x.length === 2 && typeof x[0] === 'string' && typeof x[1] === 'string' && /^\d{5} \S/.test(x[1])) {
      paare++;
      if (HINWEIS.test(x[0].trim()) || (!/^postfach\b/i.test(x[0]) && /\b\d{5} [A-ZÄÖÜ]/.test(x[0]))) schlecht.push(datei + ': ' + x.join(' / '));
    }
    x.forEach((y) => lauf(y, datei));
  } else if (x && typeof x === 'object') Object.values(x).forEach((y) => lauf(y, datei));
};
for (const f of fs.readdirSync(path.join(ROOT, 'content')).filter((d) => /^behoerden-.*\.json$/.test(d))) lauf(JSON.parse(fs.readFileSync(path.join(ROOT, 'content', f), 'utf8')), f);
ck('[anschrift-hinweis] Keine Adresszeile mit Hinweissatz, Platzhalter oder zweiter PLZ (' + paare + ' Anschriften)', schlecht.length === 0 && paare > 4000, schlecht.slice(0, 10));
// Görlitz: amtliche Postanschrift (kreis-goerlitz.de, Abruf 02.12.2026)
const P = JSON.parse(fs.readFileSync(path.join(ROOT, 'content', 'behoerden-pvog.json'), 'utf8'));
const gr = P.o.filter((o) => /Görlitz/.test(o[0]) && o[1][1] === '02806 Görlitz');
ck('[anschrift-hinweis] Landratsamt Görlitz: Postfach 30 01 52, 02806 Görlitz, Name mit Behörde', gr.length >= 4 && gr.every((o) => o[1][0] === 'Postfach 30 01 52' && /Landratsamt Görlitz|Jobcenter/.test(o[0])), gr.map((o) => o[0] + ' | ' + o[1].join(', ')));
// Regel der Daten-Aufbereitung: hinweisZeile aus dem Skript (ohne es auszuführen)
const src = fs.readFileSync(path.join(ROOT, 'tools', 'build-behoerden-pvog.js'), 'utf8');
const LW = new Function(src.match(/const LEISTUNGSWORT = [^\n]+/)[0] + '; return LEISTUNGSWORT;')(); // eslint-disable-line no-new-func
const hz = new Function('LEISTUNGSWORT', src.match(/function hinweisZeile\(z\) \{[\s\S]*?\n\}/)[0] + '; return hinweisZeile;')(LW); // eslint-disable-line no-new-func
ck('[anschrift-hinweis] Regel erkennt Hinweise und Platzhalter', ['Landratsamt Görlitz - Bei Schriftverkehr bitte betreffendes Amt mit angeben!', 'Postfach', 'n.n', 'Postanschrift: Landkreis Celle Postfach 2133 in 29261 Celle', 'Eingliederungshilfe', '1220 , 78556 Gosheim'].every(hz));
ck('[anschrift-hinweis] Regel lässt echte Anschriften stehen', ['Postfach 30 01 52', 'Postfach 10944', 'Rathausplatz 1', 'Theodor-Klinker-Platz', 'Kreishaus am Schloßplatz', 'Steinmetzstraße 1 - 11', 'Am Markt 17 h'].every((a) => !hz(a)));
console.log(fails ? fails + ' von ' + n + ' FEHLGESCHLAGEN' : '[anschrift-hinweis] ' + n + ' Prüfungen bestanden (' + paare + ' Anschriften ohne Hinweissatz)');
process.exit(fails ? 1 : 0);
