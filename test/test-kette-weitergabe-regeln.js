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

// fremdStellen: Texte in fremder Schrift im empfangenen Vorgang zählen (Hinweis „enthält Text in einer anderen Sprache“).
// Fristen: je Frist einmal (Liste e); andere Teile: jeder Text zählt – auch ein Objekt mit einem Schlüssel „e“ wird ganz gezählt.
{
  const AR = 'عائلة', vg = (daten, name) => ({ typ: 'vorgang', name: name || 'Test', daten: Object.fromEntries(Object.entries(daten).map(([k, v]) => [k, JSON.stringify(v)])) });
  const zaehl = (r, id) => { const x = r.find((y) => y.id === id); return x ? x.n : 0; };
  ck('fremdStellen: Name in fremder Schrift', zaehl(W.fremdStellen(vg({}, AR)), 'name') === 1);
  ck('fremdStellen: Fristen je Eintrag (2 fremde Titel → 2)', zaehl(W.fremdStellen(vg({ 'lotse.fristliste': { v: 1, e: [{ titel: AR }, { titel: AR, notiz: AR }, { titel: 'Miete' }] } })), 'fristliste') === 2);
  ck('fremdStellen: anderes Objekt mit Schlüssel „e“ wird ganz gezählt (3 Texte)', zaehl(W.fremdStellen(vg({ 'lotse.haken': { e: [AR], x: AR, y: { z: AR } } })), 'haken') === 3, W.fremdStellen(vg({ 'lotse.haken': { e: [AR], x: AR, y: { z: AR } } })));
  ck('fremdStellen: nur lateinische Schrift → nichts', W.fremdStellen(vg({ 'lotse.haken': { a: 'Müller', b: 'Ça va' } }, 'Familie Öz')).length === 0);
  const tief = (k) => { let x = AR; for (let i = 0; i < k; i++) x = { a: x }; return x; };
  ck('fremdStellen: Text in Ebene 8 zählt, in Ebene 9 nicht (Tiefengrenze)', zaehl(W.fremdStellen(vg({ 'lotse.haken': tief(8) })), 'haken') === 1 && zaehl(W.fremdStellen(vg({ 'lotse.haken': tief(9) })), 'haken') === 0);
  ck('fremdStellen: Tiefengrenze auch im Check (s)', zaehl(W.fremdStellen(vg({ 'lotse.state': { s: tief(8) } })), 'state') === 1 && zaehl(W.fremdStellen(vg({ 'lotse.state': { s: tief(9) } })), 'state') === 0);
  let r0 = null, f0 = null; try { r0 = W.fremdStellen(vg({ 'lotse.haken': { a: null, b: AR, c: [null, AR] } })); } catch (e) { f0 = e; }
  ck('fremdStellen: leere Werte (null) ohne Absturz', !f0 && zaehl(r0, 'haken') === 2, f0 && f0.message);
  ck('fremdStellen: genaue Liste, jeder Teil höchstens einmal', JSON.stringify(W.fremdStellen(vg({ 'lotse.state': { s: { a: AR }, p: { name: AR } }, 'lotse.fristliste': { v: 1, e: [{ titel: AR }] }, 'lotse.haken': { x: AR } }, AR))) === JSON.stringify([{ id: 'name', n: 1 }, { id: 'p', n: 1 }, { id: 'state', n: 1 }, { id: 'fristliste', n: 1 }, { id: 'haken', n: 1 }]), W.fremdStellen(vg({ 'lotse.state': { s: { a: AR }, p: { name: AR } }, 'lotse.fristliste': { v: 1, e: [{ titel: AR }] }, 'lotse.haken': { x: AR } }, AR)));
  ck('fremdStellen: kein Vorgang → leer', W.fremdStellen({ typ: 'blatt', name: AR }).length === 0);
  ck('fremdStellen: Angaben im Check (p) einmal, s je Text', zaehl(W.fremdStellen(vg({ 'lotse.state': { s: { a: AR, b: AR }, p: { name: AR, ort: AR } } })), 'p') === 1 && zaehl(W.fremdStellen(vg({ 'lotse.state': { s: { a: AR, b: AR }, p: {} } })), 'state') === 2);
}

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
