// Werte-Wächter (tools/werte-waechter.js), ohne Netz, Marke [werte-waechter]: Er muss melden, wenn eine Bundesseite einen Betrag nennt, den SoLo nicht kennt. Eingebauter Fehler: der Stand vom 28.12.2026 (SoLo rechnet 2027 mit 297 €, die Seite nennt 304 €)
'use strict';
const W = require('../tools/werte-waechter.js'), Rules = require('../src/rules.js');
let n = 0, rot = 0; const ck = (t, ok, info) => { n++; if (!ok) { rot++; console.log('FAIL [werte-waechter] ' + t + (info === undefined ? '' : ' -> ' + JSON.stringify(info))); } };
const KIZ = W.WERTE.find((w) => /Kinderzuschlag/.test(w.name)), UV = W.WERTE.find((w) => /Unterhaltsvorschuss/.test(w.name)), seite = (b) => '<p>Der Kinderzuschlag betr&auml;gt ab 1. Januar 2027 pro Kind bis zu <b>' + b + '&nbsp;Euro</b> im Monat, abhängig von der Situation. Die Grenze beträgt für Elternpaare 900 Euro.</p>';
ck('Seite nennt 304 €: stimmt, auch schon im Dezember 2026', [2026, 2027].every((j) => W.pruefe(KIZ, seite(304), j).stand === 'stimmt'), W.pruefe(KIZ, seite(304), 2027));
ck('noch der alte Betrag im Januar: kein Befund', W.pruefe(KIZ, seite(297), 2027).stand === 'stimmt'); { const r = W.pruefe(KIZ, seite('315,50'), 2027); ck('unbekannter Betrag: Befund', r.stand === 'Befund' && r.neu.join() === '315.5', r); }
{ const N = Rules.RULES.kiz.ab2027, alt = N.existenz; N.existenz = 0; const r = W.pruefe(KIZ, seite(304), 2026); N.existenz = alt; ck('eingebauter Fehler: SoLo rechnet 2027 noch mit 297 € → Befund', r.stand === 'Befund' && r.neu.join() === '304', r); }
ck('Satz nicht gefunden oder Seite leer: nicht prüfbar, kein Befund', ['', '<p>Seite umgebaut</p>'].every((h) => W.pruefe(KIZ, h, 2027).stand === 'nicht prüfbar'));
{ const h = (a) => '<li>für Kinder bis 5 Jahren: ' + a + ' Euro monatlich</li><li>für Kinder von 6 Jahren bis 11 Jahren: 312 Euro monatlich</li>'; ck('Unterhaltsvorschuss: Werte 2026 und 2027 stimmen, andere nicht', W.pruefe(UV, h(227), 2027).stand === 'stimmt' && W.pruefe(UV, h(238), 2027).stand === 'stimmt' && W.pruefe(UV, h(245), 2027).stand === 'Befund', W.pruefe(UV, h(238), 2027)); }
ck('Bericht nennt Befund und Ziel', /\*\*Befund: 315\.5/.test(W.bericht([W.pruefe(KIZ, seite('315,50'), 2027)])));
console.log(rot ? rot + ' von ' + n + ' Prüfungen FEHLGESCHLAGEN (werte-waechter)' : 'Werte-Wächter: alle ' + n + ' Prüfungen bestanden'); process.exit(rot ? 1 : 0);
