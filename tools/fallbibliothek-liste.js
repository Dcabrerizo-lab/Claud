#!/usr/bin/env node
// Erzeugt docs/FALLBIBLIOTHEK.md: Freigabeliste der Fallbibliothek für David (Fall, Kurzbeschreibung, App-Ergebnis, Erwartet, Beleg, Ankreuzfeld).
// Aufruf: node tools/fallbibliothek-liste.js   (nach jeder Änderung an test/fallbibliothek/faelle.json oder an den Regeln neu erzeugen;
// test/test-fallbibliothek.js meldet, wenn die Datei nicht mehr aktuell ist)
'use strict';
const fs = require('fs');
const path = require('path');
const P = require('../test/fallbibliothek/pruefe.js');

const zelle = (s) => String(s).replace(/\|/g, '\\|').replace(/\n/g, ' ');
const datum = (d) => d.split('-').reverse().join('.');

function erzeuge(erg) {
  erg = erg || P.pruefeAlle();
  const D = P.daten();
  const rot = erg.filter((x) => !x.ok);
  const offen = erg.filter((x) => (x.fall.freigabe || {}).status === 'offen').length;
  const z = [];
  z.push('# Fallbibliothek – Freigabeliste');
  z.push('');
  z.push('> Erzeugt von `node tools/fallbibliothek-liste.js` aus `test/fallbibliothek/faelle.json` – nicht von Hand ändern.');
  z.push('');
  z.push('**So gehst du vor:** Lies je Zeile die Kurzbeschreibung und vergleiche „Erwartet“ mit dem Beleg (Link öffnen). ' +
    'Stimmt der Sollwert, setze in der letzten Spalte ✓, sonst ✗ mit kurzer Notiz. ' +
    'Claude trägt deine Freigabe danach in `faelle.json` ein (Feld „freigabe“); „App-Ergebnis“ zeigt nur, was die App heute rechnet – geprüft wird der Sollwert, nicht die App.');
  z.push('');
  z.push('Stand der Fälle: ' + datum(D.stand) + ' · Rechentag ' + D.rechentag + ' (Werte 2026) · ' + erg.length + ' Fälle · ' +
    (rot.length ? '**' + rot.length + ' Abweichung(en) App gegen Beleg**' : 'keine Abweichung App gegen Beleg') + ' · Freigabe offen: ' + offen);
  z.push('');
  z.push('Fassungen: **S** = Start-Version, **V** = Vollversion, **P** = SoLo Pflege & Rente (dort keine Kinder-Leistungen wie Kinderzuschlag oder Bildung und Teilhabe, kein Grundsicherungsgeld). Alle drei rechnen mit denselben Regeln.');
  z.push('');
  z.push('| Fall | Kurzbeschreibung | App-Ergebnis | Erwartet | Beleg (Link) | ✓/✗ |');
  z.push('|---|---|---|---|---|---|');
  for (const x of erg) {
    const f = x.fall;
    const fa = P.FASSUNGEN.filter((k) => x.fassungen[k].leistungen.length).map((k) => k[0].toUpperCase());
    const pNur = x.fassungen.pflege && x.fassungen.pflege.leistungen.length && x.fassungen.pflege.leistungen.length < Object.keys(f.erwartet).length
      ? ' (P nur ' + x.fassungen.pflege.leistungen.map((i) => P.LEISTUNG[i]).join(', ') + ')' : '';
    const kurz = '**' + f.titel + '**' + (f.grenzfall ? ' (Grenzfall)' : '') + '<br>' + f.beschreibung + '<br>_' + f.kategorie + ' · Fassungen ' + fa.join(', ') + pNur + '_';
    const ids = Object.keys(f.erwartet);
    const app = ids.map((id) => P.LEISTUNG[id] + ': ' + x.je[id].app + (x.je[id].ok ? '' : ' **✗ ' + x.je[id].gruende.join('; ') + '**')).join('<br>') +
      (f.bekannterFehler ? '<br>**Bekannter Fehler:** ' + P.bfText(f) : '');
    const soll = ids.map((id) => P.LEISTUNG[id] + ': ' + x.je[id].soll).join('<br>');
    const beleg = f.beleg.map((b) => '[' + b.quelle + '](' + b.url + ') (' + b.fundstelle + '; abgerufen ' + datum(b.abruf) + ')').join('<br>');
    const fr = f.freigabe || {};
    const status = fr.status === 'freigegeben' ? '✓ ' + (fr.wer || '') + ' ' + (fr.wann ? datum(fr.wann) : '') : fr.status === 'abgelehnt' ? '✗ ' + (fr.wer || '') : '';
    z.push('| ' + [f.id, kurz, app, soll, beleg, status.trim()].map(zelle).join(' | ') + ' |');
  }
  z.push('');
  return z.join('\n');
}

module.exports = { erzeuge };
if (require.main === module) {
  const ziel = path.join(P.ROOT, 'docs', 'FALLBIBLIOTHEK.md');
  fs.writeFileSync(ziel, erzeuge());
  console.log('geschrieben: docs/FALLBIBLIOTHEK.md');
}
