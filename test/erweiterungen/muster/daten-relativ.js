// Daten relativ zu heute für die erfundenen Musterbriefe (damit Fristen und Termine nie von selbst ablaufen).
// Platzhalter in den Briefen: {BRIEFDATUM} (3 Tage vor heute), {VORHER} (60 Tage vor heute), {ALT} (70 Tage vor heute),
// {TERMIN} (10 Tage nach heute, am Wochenende der nächste Montag), {TERMIN_WOCHENTAG} (Wochentag des Termins), {FRIST} (14 Tage nach heute).
// Gleiche Abstände wie in test/test-rechtsbehelf-matrix.js. ENDE: Fristende eines Monats nach Bekanntgabe zum Briefdatum (wie die App).
'use strict';
const fs = require('fs');
const path = require('path');
const F = require('../../../erweiterungen/fristen.js');

const de = (d) => `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()}`;
const datum = (nTage) => new Date(Date.now() + nTage * 864e5);
const tag = (nTage) => de(datum(nTage));
const iso = (s) => s.split('.').reverse().join('-');
const WOCHENTAG = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];

const termin = datum(10);
while (termin.getDay() === 0 || termin.getDay() === 6) termin.setDate(termin.getDate() + 1);

const D = {
  BRIEFDATUM: tag(-3), VORHER: tag(-60), ALT: tag(-70), TERMIN: de(termin), TERMIN_WOCHENTAG: WOCHENTAG[termin.getDay()], FRIST: tag(14)
};
D.ENDE = F.widerspruch({ datum: iso(D.BRIEFDATUM) }).fristende.split('-').reverse().join('.');

const platz = (t) => t.replace(/\{(BRIEFDATUM|VORHER|ALT|TERMIN_WOCHENTAG|TERMIN|FRIST)\}/g, (_, k) => D[k]);
// Musterbrief aus test/erweiterungen/muster/<ordner>/<name> mit eingesetzten Daten
const lies = (ordner, name) => platz(fs.readFileSync(path.join(__dirname, ordner, name), 'utf8'));

module.exports = { D, tag, iso, platz, lies };
