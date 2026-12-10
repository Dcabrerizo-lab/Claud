// Korrekturen veralteter Links aus amtlichen Rohdaten (tools/link-korrekturen.json, Link-Prüfung Issue #308, 10.12.2026).
// Prüft: jede Korrektur mit Grund und Prüfdatum, neue Adresse gültig oder null (Link entfernen), keine Ketten und Dubletten;
// angewendet in den Erzeugern (build-behoerden-pvog.js, build-beratung.js) und in den App-Daten: keine alte Adresse mehr in content/*.json,
// jede neue Adresse kommt dort vor; korrigiere() liefert neu, '' bzw. die unveränderte Adresse.
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
let n = 0, fails = 0;
const check = (name, c, x) => { n++; if (!c) { fails++; console.log('FAIL', name, x === undefined ? '' : JSON.stringify(x).slice(0, 400)); } };

const K = require('../tools/link-korrekturen.js');
const liste = K.liste;
check('[link-korrekturen] Liste nicht leer', Array.isArray(liste) && liste.length > 0);
const URL_RE = /^https?:\/\/[^\s"<>]+$/;
const schlecht = liste.filter((k) => !URL_RE.test(k.alt) || !(k.neu === null || /^https:\/\/[^\s"<>]+$/.test(k.neu)) || k.alt === k.neu
  || typeof k.grund !== 'string' || k.grund.length < 15 || !/^\d{1,2}\.\d{1,2}\.20\d\d$/.test(k.geprueft || ''));
check('[link-korrekturen] jede Korrektur: alte Adresse, neue https-Adresse oder null, Grund, Prüfdatum', schlecht.length === 0, schlecht.slice(0, 3));
const alt = liste.map((k) => k.alt);
check('[link-korrekturen] keine doppelte alte Adresse', new Set(alt).size === alt.length, alt.filter((a, i) => alt.indexOf(a) !== i));
const ketten = liste.filter((k) => k.neu && alt.includes(k.neu));
check('[link-korrekturen] keine Ketten (neue Adresse ist nie selbst eine alte)', ketten.length === 0, ketten.map((k) => k.alt));

// Funktion
const mitNeu = liste.find((k) => k.neu), ohne = liste.find((k) => k.neu === null);
check('[link-korrekturen] korrigiere: alt -> neu', mitNeu && K.korrigiere(mitNeu.alt) === mitNeu.neu);
check('[link-korrekturen] korrigiere: neu = null -> leerer Link', !ohne || K.korrigiere(ohne.alt) === '');
check('[link-korrekturen] korrigiere: andere Adresse bleibt', K.korrigiere('https://example.org/x') === 'https://example.org/x' && K.korrigiere('') === '');

// In den Erzeugern angewendet
['build-behoerden-pvog.js', 'build-beratung.js'].forEach((f) => {
  const s = fs.readFileSync(path.join(ROOT, 'tools', f), 'utf8');
  check('[link-korrekturen] ' + f + ' wendet die Korrekturen an', /require\('\.\/link-korrekturen\.js'\)/.test(s) && /linkKorrektur\(/.test(s));
});

// In den App-Daten: alle Zeichenketten aus content/*.json (ohne Rohabrufe in content/quellen/)
const C = path.join(ROOT, 'content');
const texte = new Set();
const sammle = (v) => { if (typeof v === 'string') texte.add(v); else if (v && typeof v === 'object') Object.values(v).forEach(sammle); };
fs.readdirSync(C).filter((f) => f.endsWith('.json')).forEach((f) => sammle(JSON.parse(fs.readFileSync(path.join(C, f), 'utf8'))));
const nochAlt = alt.filter((a) => texte.has(a));
check('[link-korrekturen] keine alte Adresse mehr in den App-Daten (content/*.json)', nochAlt.length === 0, nochAlt.slice(0, 5));
const ungenutzt = liste.filter((k) => k.neu && !texte.has(k.neu)).map((k) => k.neu);
check('[link-korrekturen] jede neue Adresse steht in den App-Daten', ungenutzt.length === 0, ungenutzt.slice(0, 5));

// Daten aus dem Portalverbund: Stellen ohne Link bleiben vollständig (Name und Anschrift)
const PV = JSON.parse(fs.readFileSync(path.join(C, 'behoerden-pvog.json'), 'utf8'));
const leerOhneAnschrift = PV.o.filter((e) => e[3] === '' && !(e[0] && e[1] && e[1].length === 2));
check('[link-korrekturen] Stelle ohne Link behält Name und Anschrift', leerOhneAnschrift.length === 0, leerOhneAnschrift.slice(0, 2));

console.log(`test-link-korrekturen: ${n - fails}/${n} ok`);
process.exit(fails ? 1 : 0);
