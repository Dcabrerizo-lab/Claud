#!/usr/bin/env node
// Ampel-Zusammenfassung der Freigabe-Prüfung (Workflow freigabe.yml): liest aus einem Ordner die Dateien ampel-<punkt>-<app>.txt
// (Inhalt: gruen, gelb oder rot) und die Berichte (*.md) und schreibt eine Tabelle Punkt × App, danach die Einzelberichte.
// Aufruf: node tools/freigabe/ampel.js <Ordner> [> zusammenfassung.md]   Rückgabe: 1, wenn ein Punkt rot ist (oder fehlt), sonst 0.
'use strict';
const fs = require('fs'), path = require('path');
const DIR = path.resolve(process.argv[2] || 'freigabe-aus');
const PUNKTE = [
  ['10', 'Klick-Vollabdeckung', 'klick'], ['11', 'Bildvergleich 390/360 px, de + ar', 'bild'], ['12', 'Design-Einheitlichkeit', 'design'],
  ['13', 'Rechtschreibung', 'rechtschreibung'], ['14', 'Update-Test alt → neu', 'update'], ['15', 'Daten-Test (Verschlüsselung, Löschen, .solo, offline)', 'daten']
];
const APPS = [['solo', 'SoLo'], ['pflege', 'SoLo Pflege & Rente']];
const ZEICHEN = { gruen: '🟢 grün', gelb: '🟡 gelb', rot: '🔴 rot' };
const dateien = fs.existsSync(DIR) ? fs.readdirSync(DIR, { recursive: true }).map(String) : [];
const finde = (name) => dateien.find((f) => path.basename(f) === name);
const lies = (f) => fs.readFileSync(path.join(DIR, f), 'utf8');
const apps = APPS.filter(([k]) => dateien.some((f) => new RegExp('^ampel-\\d+-' + k + '\\.txt$').test(path.basename(f))));
let rot = false;
let md = '# Freigabe-Prüfung\n\n| Punkt | ' + apps.map((a) => a[1]).join(' | ') + ' |\n|---|' + apps.map(() => '---').join('|') + '|\n';
PUNKTE.forEach(([nr, titel]) => {
  md += `| ${nr} ${titel} | ` + apps.map(([k]) => {
    const f = finde(`ampel-${nr}-${k}.txt`);
    const a = f ? lies(f).trim() : 'fehlt';
    if (a !== 'gruen' && a !== 'gelb') rot = true;
    return ZEICHEN[a] || '⚪ fehlt (Schritt nicht gelaufen)';
  }).join(' | ') + ' |\n';
});
md += '\ngrün = in Ordnung · gelb = ansehen (Hinweise, kein Fehler) · rot = Fehler, vor dem Release beheben. Danach von Hand: docs/FREIGABE-CHECKLISTE.md (Punkte 16–18).\n\n';
// Einzelberichte: je App in der Reihenfolge der Punkte
apps.forEach(([k, name]) => {
  md += `\n---\n\n# ${name}\n\n`;
  PUNKTE.forEach(([, , teil]) => {
    const f = dateien.filter((x) => path.basename(x) === `${teil}-${k}.md`).sort()[0];
    if (f) md += lies(f).slice(0, 12000) + '\n\n';
  });
});
process.stdout.write(md);
process.exit(rot ? 1 : 0);
