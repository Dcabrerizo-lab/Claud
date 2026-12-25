// Alle Karten der App an EINER Stelle. Die Tests leiten die erwartete Anzahl hieraus ab (keine festen Zahlen im Testcode).
// Rundfunkbeitrag, wenn eine befreiende Leistung im Ergebnis steht: Zeile .karte-rf in deren Karte statt eigener Karte (src/app.js gekoppelt); zählt als eine Karte.
// Eine neue Karte: hier eintragen UND in docs/PRUEFLISTE.md einen Abschnitt mit <!-- karten: id --> anlegen (prüft test-pruefliste.js).
module.exports = ['kindergeld', 'wohngeld', 'kiz', 'ggeld', 'but', 'uvg', 'gsa', 'bafoeg', 'pflege', 'kgBeh', 'emrente', 'eingl', 'pausch', 'ausweis', 'blindengeld', 'blh', 'pflegeplus', 'arbeit', 'rundfunk', 'zuzahl', 'bab', 'wbs', 'alg1', 'krankengeld', 'srente', 'elterngeld', 'hzp', 'lpg', 'mutter', 'kkg', 'asylblg', 'hlu'];
// Anzahl im Dokument (JSDOM oder Browser): Karten, dazu die Zeile für den gekoppelten Rundfunkbeitrag; steht beides da, stimmt die Anzahl nicht
Object.defineProperty(module.exports, 'zaehle', { enumerable: false, value: (d) => d.querySelectorAll('#cards .card:not(.startcard)').length + (d.querySelector('#cards .karte-rf') ? 1 : 0) });
