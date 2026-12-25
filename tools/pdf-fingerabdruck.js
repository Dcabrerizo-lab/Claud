#!/usr/bin/env node
// Fingerabdruck der Formularfelder amtlicher PDF-Vordrucke (Plan Punkt 10, src/pdf-ausfuellen.js, docs/AUSFUELLHILFE.md Abschnitt PDF).
// Aufruf: node tools/pdf-fingerabdruck.js <datei.pdf> [<datei.pdf> …] [--liste]
//  - gibt je Datei Anzahl der Felder und Prüfwert (hash) aus, so wie src/pdf-ausfuellen.js sie beim Öffnen berechnet
//  - --liste: zusätzlich die Feldliste [[Name, Art], …] als JSON (für test/daten/pdf-feldnamen-ba.json)
// Die amtlichen PDFs NICHT ins Repo legen (Urheber, Größe): selbst von der Amtsseite laden, dann dieses Werkzeug laufen lassen.
// pdf-lib kommt aus app/node_modules (cd app && npm ci) oder aus PDFLIB_PFAD.
'use strict';
const fs = require('fs');
const path = require('path');
const P = require(path.join(__dirname, '..', 'src', 'pdf-ausfuellen.js'));

function pdfLib() {
  const wege = [process.env.PDFLIB_PFAD, path.join(__dirname, '..', 'app', 'node_modules', 'pdf-lib'), 'pdf-lib'].filter(Boolean);
  for (const w of wege) { try { return require(w); } catch (e) { /* nächster Weg */ } }
  console.log('pdf-lib fehlt: cd app && npm ci (oder PDFLIB_PFAD setzen)'); process.exit(2);
  return null;
}
const L = pdfLib();
const args = process.argv.slice(2), liste = args.includes('--liste');
(async () => {
  for (const f of args.filter((a) => a !== '--liste')) {
    const r = await P.lesen(L, new Uint8Array(fs.readFileSync(f)));
    if (r.fehler) { console.log(path.basename(f) + ': ' + r.fehler); continue; }
    const fa = P.fingerabdruck(r.felder), bek = P.erkennen(r.felder);
    console.log(path.basename(f) + ': anzahl ' + fa.anzahl + ', hash ' + fa.hash + (bek ? ' (bekannt: ' + bek.id + ')' : ' (unbekannt)'));
    if (liste) console.log(JSON.stringify(r.felder.map((x) => [x.name, x.art])));
  }
})();
