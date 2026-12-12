// Korrekturen veralteter Anschriften aus dem Portalverbund (tools/anschrift-korrekturen.json, Fahrplan 1f, 12.12.2026).
// Prüft: jede Korrektur mit Stelle, alter/neuer Anschrift (2 Zeilen, PLZ Ort), amtlicher Quelle, Grund und Prüfdatum; keine Dubletten;
// angewendet in build-behoerden-pvog.js; in den App-Daten steht keine alte Anschrift mehr bei der Stelle, jede neue steht dort.
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
let n = 0, fails = 0;
const check = (name, c, x) => { n++; if (!c) { fails++; console.log('FAIL', name, x === undefined ? '' : JSON.stringify(x).slice(0, 400)); } };

const K = require('../tools/anschrift-korrekturen.js');
const liste = K.liste;
check('[anschrift-korrekturen] Liste nicht leer', Array.isArray(liste) && liste.length > 0);
const zeilen = (a) => Array.isArray(a) && a.length === 2 && a[0].trim().length > 2 && /^\d{5} \S/.test(a[1]);
const schlecht = liste.filter((k) => typeof k.stelle !== 'string' || k.stelle.length < 4 || !zeilen(k.alt) || !zeilen(k.neu)
  || k.alt.join('|') === k.neu.join('|') || !/^https:\/\/[^\s"<>]+$/.test(k.quelle || '')
  || typeof k.grund !== 'string' || k.grund.length < 20 || !/^\d{1,2}\.\d{1,2}\.20\d\d$/.test(k.geprueft || ''));
check('[anschrift-korrekturen] jede Korrektur: Stelle, alte und neue Anschrift, https-Quelle, Grund, Prüfdatum', schlecht.length === 0, schlecht.slice(0, 3));
const sch = liste.map((k) => k.stelle + '|' + k.alt.join('|'));
check('[anschrift-korrekturen] keine Dublette', new Set(sch).size === sch.length);

// Funktion
const k0 = liste[0];
check('[anschrift-korrekturen] korrigiere: Stelle + alte Anschrift -> neu', K.korrigiere('Amt ' + k0.stelle, k0.alt.slice()).join('|') === k0.neu.join('|'));
check('[anschrift-korrekturen] korrigiere: andere Stelle bleibt', K.korrigiere('Andere Stelle', k0.alt.slice()).join('|') === k0.alt.join('|'));
check('[anschrift-korrekturen] korrigiere: 0/leer bleibt', K.korrigiere(k0.stelle, 0) === 0 && K.korrigiere(k0.stelle, null) === null);

// Im Erzeuger angewendet
const s = fs.readFileSync(path.join(ROOT, 'tools', 'build-behoerden-pvog.js'), 'utf8');
check('[anschrift-korrekturen] build-behoerden-pvog.js wendet die Korrekturen an', /require\('\.\/anschrift-korrekturen\.js'\)/.test(s) && /anschriftKorrektur\(/.test(s));

// In den App-Daten
const PV = JSON.parse(fs.readFileSync(path.join(ROOT, 'content', 'behoerden-pvog.json'), 'utf8'));
liste.forEach((k) => {
  const bei = PV.o.filter((e) => e[0].indexOf(k.stelle) >= 0);
  const hat = (a) => bei.some((e) => [e[1], e[2]].some((z) => Array.isArray(z) && z.join('|') === a.join('|')));
  check('[anschrift-korrekturen] ' + k.stelle + ': alte Anschrift nicht mehr in den App-Daten', !hat(k.alt));
  check('[anschrift-korrekturen] ' + k.stelle + ': neue Anschrift in den App-Daten', hat(k.neu), bei.slice(0, 2));
});
// Jobcenter Leipzig: Postanschrift (Postfach) bleibt unverändert
const jl = PV.o.find((e) => e[0] === 'Jobcenter Leipzig');
check('[anschrift-korrekturen] Jobcenter Leipzig: Postfach bleibt Briefanschrift', jl && jl[1].join('|') === 'Postfach 10 08 31|04008 Leipzig', jl);

console.log(`test-anschrift-korrekturen: ${n - fails}/${n} ok`);
process.exit(fails ? 1 : 0);
