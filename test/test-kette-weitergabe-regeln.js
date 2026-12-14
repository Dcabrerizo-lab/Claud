// [kette-weitergabe-regeln] Strenge Prüfung empfangener Daten (src/weitergabe.js pruefen/tiefOk) an den Grenzen und gleichverteilte Ziffern-PIN
// (pinVorschlag ohne Modulo-Verzerrung). Qualitätstor Punkt 3, Mutationstest Abläufe (Überlebende weitergabe.js:129, :220–228).
// Grenzen: Tiefe 8, Liste 2000 Einträge (MAX_LISTE), 300 Schlüssel je Objekt, Text 5000 Zeichen (Widersprüche 20 000), nur endliche Zahlen,
// harmlose Schlüssel, Texte ohne Steuerzeichen. Fehlerart „fremde Datei mit Übergröße/Schadform wird angenommen“. Aufruf: node test/test-kette-weitergabe-regeln.js
'use strict';
const W = require('../src/weitergabe.js');
let n = 0, fehler = 0;
const ck = (name, ok, info) => { n++; if (!ok) { fehler++; console.log('FEHLER [kette-weitergabe-regeln] ' + name + (info !== undefined ? ' -> ' + JSON.stringify(info).slice(0, 400) : '')); } };
// Vorgang mit einem Feld lotse.haken (frei geformtes Objekt, nur die allgemeinen Grenzen gelten)
const mit = (wertJson) => W.pruefen({ s: 1, typ: 'vorgang', name: 'Test', datum: '2026-12-14', daten: { 'lotse.haken': wertJson } });
const ok = (wert) => !!mit(JSON.stringify(wert));
const tiefObj = (k) => { let x = 1; for (let i = 0; i < k; i++) x = { a: x }; return x; };
const tiefArr = (k) => { let x = 1; for (let i = 0; i < k; i++) x = [x]; return x; };

// Tiefe: lotse.haken ist selbst ein Objekt (Ebene 0); Werte bis Ebene 8 erlaubt, Ebene 9 nicht
ck('Tiefe 8 (Objekte) angenommen', ok({ x: tiefObj(7) }));
ck('Tiefe 9 (Objekte) abgelehnt', !ok({ x: tiefObj(8) }));
ck('Tiefe 8 (Listen) angenommen', ok({ x: tiefArr(7) }));
ck('Tiefe 9 (Listen) abgelehnt', !ok({ x: tiefArr(8) }));
// Listenlänge
ck(`Liste mit ${W.MAX_LISTE} Einträgen angenommen`, W.MAX_LISTE === 2000 && ok({ x: new Array(2000).fill(0) }));
ck('Liste mit 2001 Einträgen abgelehnt', !ok({ x: new Array(2001).fill(0) }));
// Schlüssel je Objekt
const viele = (k) => Object.fromEntries(Array.from({ length: k }, (_, i) => ['k' + i, 1]));
ck('300 Schlüssel angenommen', ok({ x: viele(300) }));
ck('301 Schlüssel abgelehnt', !ok({ x: viele(301) }));
// Textlänge und Steuerzeichen
ck('Text 5000 Zeichen angenommen', ok({ x: 'a'.repeat(5000) }));
ck('Text 5001 Zeichen abgelehnt', !ok({ x: 'a'.repeat(5001) }));
ck('Text mit Steuerzeichen abgelehnt', !ok({ x: 'a\u0007b' }));
// Zahlen, Typen
ck('unendliche Zahl abgelehnt (1e999)', !mit('{"x":1e999}'));
ck('null, true, false, Zahl angenommen', ok({ a: null, b: true, c: false, d: -3.5 }));
// Schlüssel
ck('Schlüssel „prototype“ abgelehnt', !mit('{"prototype":1}'));
ck('Schlüssel mit Leerzeichen abgelehnt', !ok({ 'a b': 1 }));
ck('Schlüssel „constructor“ abgelehnt', !mit('{"constructor":1}'));
// Widersprüche (lotse.schreiben) bis 20 000 Zeichen
const schr = (t) => W.pruefen({ s: 1, typ: 'vorgang', name: 'T', daten: { 'lotse.schreiben': JSON.stringify({ v: 1, e: [{ art: 'bs', text: t }] }) } });
ck('Widerspruch 20 000 Zeichen angenommen', !!schr('a'.repeat(20000)));
ck('Widerspruch 20 001 Zeichen abgelehnt', !schr('a'.repeat(20001)));

// pinVorschlag: Werte ab der größten Vielfachen von 1 000 000 unter 2^32 werden verworfen (sonst Verzerrung), dann der nächste Zufallswert
{
  const max = Math.floor(4294967296 / 1000000) * 1000000;
  const echt = globalThis.crypto;
  const folge = [max, 4294967295, 123456789];
  Object.defineProperty(globalThis, 'crypto', { value: { getRandomValues: (a) => { a[0] = folge.shift(); return a; }, subtle: echt.subtle }, configurable: true });
  const p = W.pinVorschlag();
  Object.defineProperty(globalThis, 'crypto', { value: echt, configurable: true });
  ck('pinVorschlag verwirft Werte ab der Grenze und nimmt den nächsten (123456789 → „456789“)', p === '456789' && folge.length === 0, [p, folge.length]);
  const q = W.pinVorschlag();
  ck('pinVorschlag: 6 Ziffern', /^\d{6}$/.test(q), q);
}
console.log((fehler ? 'FEHLER: ' : 'OK: ') + '[kette-weitergabe-regeln] ' + (n - fehler) + ' von ' + n + ' Prüfungen bestanden');
process.exit(fehler ? 1 : 0);
