// Warnung „In diesem Brief steht noch deine Anschrift.“ (src/aenderung-app.js, anschriftDrin): schlägt an, wenn die eigene Anschrift wirklich im Text steht, und nur dann. Aufruf: node test/test-aenderung-anschrift.js
// Fehlalarm vom 26.12.2026: Ort der Stelle oder Wörter wie „essen“, „Bahnhof“. Übersehen darf die Prüfung nichts: Es geht um einen geheimen Wohnort.
'use strict';
const fs = require('fs'), path = require('path'), drin = new Function(fs.readFileSync(path.join(__dirname, '../src/aenderung-app.js'), 'utf8') + '; return AenderungApp.anschriftDrin;')();
let n = 0, rot = 0; const ck = (t, ok) => { n++; if (!ok) { rot++; console.log('FAIL [aenderung-anschrift] ' + t); } };
const ab = (str, plz, ort) => ({ zeilen: ['Mira Muster', str, plz + ' ' + ort], ort }), T = (...z) => ['Mira Muster', ''].concat(z, ['Sehr geehrte Damen und Herren,', 'ich bin umgezogen.']).join('\n');
const ORTE = [['Neuweg 2', '10115', 'Berlin'], ['Kettwiger Straße 5', '45127', 'Essen'], ['Altstadt 7', '95028', 'Hof'], ['Hauptstr. 1', '06108', 'Halle (Saale)'], ['Am Markt 3', '79098', 'Freiburg im Breisgau'], ['Ring 4', '86150', 'Au']];
ORTE.forEach(([str, plz, ort]) => {
  const a = ab(str, plz, ort), nein = (t, text, stelle) => ck(ort + ': kein Alarm: ' + t, drin(text, a, stelle) === false), ja = (t, text, stelle) => ck(ort + ': Alarm: ' + t, drin(text, a, stelle) === true);
  nein('ohne Anschrift', T()); nein('Stelle im selben Ort selbst eingetragen, andere Postleitzahl', T('Jugendamt', 'Rathausplatz 9', '99999 ' + ort)); nein('Stelle nur mit Namen und Ort', T('Jugendamt der Stadt ' + ort, ort)); nein('Stelle aus der App mit derselben Postleitzahl', T('Jugendamt', plz + ' ' + ort), ['Jugendamt', plz + ' ' + ort]);
  nein('Ort im Satz', T('Das Amt in ' + ort + ' weiß Bescheid.')); nein('Ort am Zeilenanfang ohne Datum', T(ort + ', das ist mein Amt')); nein('andere lange Nummer', T('Aktenzeichen 7' + plz + '3'));
  ja('ganze Anschrift', T(str, plz + ' ' + ort)); ja('nur Straße', T('Ich wohne ' + str + '.')); ja('Straße ausgeschrieben oder gekürzt', T(str.replace(/Straße/, 'Str.').replace(/str\./, 'straße'))); ja('eigene Postleitzahl', T(plz)); ja('Postleitzahl im Satz', T('Meine neue Postleitzahl ist ' + plz + '.'));
  ja('Ort und Datum', T(ort + ', 26.12.2026')); ja('Ort, den Datum', T('  ' + ort + ', den 26. Dezember 2026')); ja('Großbuchstaben und Leerzeichen', T(str.toUpperCase().replace(' ', '   '))); ja('Stelle aus der App, eigene Straße daneben', T('Jugendamt', plz + ' ' + ort, str), ['Jugendamt', plz + ' ' + ort]);
  ck(ort + ': Anschrift in einer Zeile gespeichert', drin(T(str), { zeilen: ['Mira Muster', str + ', ' + plz + ' ' + ort], ort: '' }) && drin(T(plz + ' X'), { zeilen: ['Mira Muster', str + ', ' + plz + ' ' + ort], ort: '' }));
});
['Wir essen mittags in der Kita.', 'Das Essen kostet 60 Euro.'].forEach((x) => ck('Essen: „' + x + '“', !drin(T(x), ab(...ORTE[1])))); ['Treffpunkt ist der Bahnhof.', 'Die Kinder spielen im Hof.', 'Hof und Garten gehören dazu.'].forEach((x) => ck('Hof: „' + x + '“', !drin(T(x), ab(...ORTE[2]))));
ck('Essen: „Essen, 26.12.2026“ ist Ort und Datum', drin(T('Essen, 26.12.2026'), ab(...ORTE[1]))); ck('leerer Absender: kein Alarm, kein Fehler', !drin(T('x'), { zeilen: [], ort: '' }) && !drin('', undefined, undefined));
console.log(rot ? rot + ' von ' + n + ' Prüfungen FEHLGESCHLAGEN (aenderung-anschrift)' : 'Eigene Anschrift im Brief erkennen: alle ' + n + ' Prüfungen bestanden'); process.exit(rot ? 1 : 0);
