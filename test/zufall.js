// Gemeinsamer Zufallsgenerator für Zufalls- und Rastertests (01.12.2026).
// Lineare Kongruenz mod 2^31 (Faktor 1103515245, Summand 12345), exakt in 32 Bit gerechnet (Math.imul).
// Vorher stand in rund 15 Dateien seed * 1103515245 als Gleitkommazahl: Das Produkt überschreitet 2^53, die unteren Stellen
// gingen verloren und die Folge wiederholte sich nach 10.466 Werten (große Läufe prüften immer wieder dieselben Haushalte).
// Gleiche Seeds bleiben nutzbar; volle Periode 2^31.
'use strict';
const lcg = (s) => (Math.imul(s, 1103515245) + 12345) & 0x7fffffff;
// zufall(seed) liefert eine Funktion mit Werten in [0, 1)
function zufall(seed) {
  let s = seed >>> 0;
  return () => { s = lcg(s); return s / 2147483648; };
}
module.exports = { lcg, zufall };
