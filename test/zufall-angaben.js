// Zufällige, aber wiederholbare Angaben für den Leistungs-Check (Eingabe von Rules.evaluate). Genutzt von test/test-rechenweg.js.
'use strict';
const { zufall } = require('./zufall.js');
module.exports = function angaben(start) {
  const z = zufall(start), w = (a) => a[Math.floor(z() * a.length)];
  return () => ({ adults: w([1, 2]), kids: w([0, 1, 1, 2, 3]), kidsU6: w([0, 1]), kids14: w([0, 1]), young: w([0, 0, 1]), art1: w(['lohn', 'lohn', 'rente', 'alg', 'eg', 'wfbm', 'ohne', 'unt']), art2: w(['lohn', 'rente', 'ohne', 'kg']),
    brutto: Math.round(z() * 400000) / 100, brutto2: Math.round(z() * 1500), netto: w(['', Math.round(z() * 250000) / 100]), miete: Math.round(z() * 150000) / 100, heizkosten: w(['', 80]), mietstufe: w(['', 1, 3, 6]), vermoegen: w([0, 0, 9000]),
    gebJahr: w([1950, 1961, 1990, 2003]), unterhalt: w(['', 0, 200.5]), unterhaltFehlt: w([true, false]), kindEink: w(['', 400, 900]), waisen: w(['', '', 150]), gdb: w(['', '100']), pflegegrad: w(['', '2', '3']), mzG: w([true, false]), grundrente33: w([true, false]),
    zusatzRente: w(['', 150]), emStd: w(['', '', 'unter3']), wohnform: w(['', '', '', 'eltern', 'heim']), schwanger: w([true, false]), warmwasser: w([true, false]), uzBetrag: w(['', 200]), uzTitel: w([true, false]), kapErtrag: w(['', '', 3000]), baby: w(['', '', 'da']),
    kidsAlter: w([true, false]), kinder12: w([true, false]), uvgWechsel: w([false, false, true]), heute: w([2026.5, 2027.2]), bezug: {} });
};
