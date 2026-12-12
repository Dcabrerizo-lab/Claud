// 10-€-Grenze beim Wohngeld (Leistungs-Check, alle Fassungen nutzen dieselben Regeln).
// Gesetz: Anlage 3 Nr. 3 WoGG rundet kaufmännisch auf volle Euro (https://www.gesetze-im-internet.de/wogg/anlage_3.html), § 21 Nr. 1 WoGG:
// kein Wohngeld unter 10 € (https://www.gesetze-im-internet.de/wogg/__21.html), Abruf 12.12.2026.
// Amtlicher Wohngeldrechner (BMWSB, test/amtlich-gross-wggrenz.json, 12.12.2026): bei ungerundet 9,50 bis 9,99 € (SoLo-Rechnung) mal 0 €, mal 10 €.
// Deshalb dort höchstens „möglich“ ohne Betrag „etwa 10 €“; ab 10 € ungerundet wie bisher.
'use strict';
const R = require('./rules-de.js');
let n = 0, fails = 0;
const ck = (name, c, x) => { n++; if (!c) { fails++; console.log('FAIL', name, x === undefined ? '' : JSON.stringify(x)); } };

// 1 Person, Mietenstufe III, Kaltmiete über dem Höchstbetrag, Heizkosten angegeben (Miete M = Höchstbetrag + Heizkostenkomponente).
// Einkommen: Arbeitslosengeld (kein Pauschalabzug, keine Werbungskosten), also Y = Betrag; vorsichtige und obere Schätzung gleich.
const M = R.wgCap(3, 1) + R.wgHeiz(1);
const yFuer = (w) => { let lo = 0, hi = 5000; for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; if (R.wgBetrag(1, M, m) > w) lo = m; else hi = m; } return Math.floor(lo * 100) / 100; };
const karte = (y) => R.evaluate({ heute: '2026.12', vermoegen: 0, bezug: {}, ohneWege: true, adults: 1, kids: 0, einkommen: [{ art: 'alg', b: y, p: 1 }], miete: 600, heizkosten: 100, mietstufe: '3', gebJahr: 1980 }).results.find((r) => r.id === 'wohngeld');
const schaetz = (k) => k.tx.find((x) => /^schaetz\./.test(x[0]));

const k97 = karte(yFuer(9.7)), k95 = karte(yFuer(9.51)), k104 = karte(yFuer(10.4)), k94 = karte(yFuer(9.4));
ck('[wg-grenz10] Vorbedingung: Fall rechnet ungerundet 9,70 € bzw. 10,40 €', Math.abs(R.wgBetrag(1, M, yFuer(9.7)) - 9.7) < 0.01 && Math.abs(R.wgBetrag(1, M, yFuer(10.4)) - 10.4) < 0.01);
ck('[wg-grenz10] ungerundet 9,70 €: höchstens „möglich“ (Grenzbereich), nicht „wahrscheinlich“', k97.level === 'vielleicht' && k97.tx[0][0] === 'wohngeld.vielleicht', k97);
ck('[wg-grenz10] ungerundet 9,70 €: keine Schätzung „etwa 10 €“', !schaetz(k97), k97.tx);
ck('[wg-grenz10] ungerundet 9,51 €: „möglich“, nicht „nein“, kein Betrag', k95.level === 'vielleicht' && !schaetz(k95), k95);
ck('[wg-grenz10] ungerundet 10,40 €: „wahrscheinlich“ mit etwa 10 €', k104.level === 'ja' && schaetz(k104) && schaetz(k104)[0] === 'schaetz.eins' && schaetz(k104)[1].a === '10 €', k104);
ck('[wg-grenz10] ungerundet 9,40 €: „nein“ (Einkommen zu hoch)', k94.level === 'nein', k94);
// Umkehrrechnung: Grenze für „wahrscheinlich“ (10 €) liegt unter der angezeigten Grenze (9,50 €), beide passen zur Formel
const y10 = R.wgYmax(1, M, 10), y95 = R.wgYmax(1, M);
ck('[wg-grenz10] wgYmax: Grenze 10 € unter Grenze 9,50 €, Formel trifft beide', y10 < y95 && Math.abs(R.wgBetrag(1, M, y10) - 10) < 1e-6 && Math.abs(R.wgBetrag(1, M, y95) - 9.5) < 1e-6, { y10, y95 });

console.log(fails ? `\n${fails} von ${n} Prüfungen fehlgeschlagen` : `10-€-Grenze Wohngeld: alle ${n} Prüfungen bestanden`);
process.exit(fails ? 1 : 0);
