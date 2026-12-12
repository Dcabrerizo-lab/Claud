// Abdeckung der Fallbibliothek darf nicht sinken (Auftrag David 12.12.2026). Schnell, ohne Mutationen (die laufen in
// .github/workflows/fallbibliothek-mutation.yml). Prüft gegen test/fallbibliothek/abdeckung-mindest.json:
//  - Grenzen-Inventar (Felder "grenze"/"seite" der Fälle): Zahl der Grenzen mit Fall und mit Fällen auf beiden Seiten,
//  - Karten-Abdeckung: Leistungskarte × Einstufung (ja/vielleicht/nein) je Fassung (start/voll/pflege),
//  - dass die Mutationsmessung ihre Fehler findet (Liste M aus tools/mutationstest.js, eigene Fehler aus src/rules.js).
// Steigt ein Wert, meldet der Test, dass der Mindestwert erhöht werden kann (nie senken).
// Aufruf: node test/test-fallbibliothek-abdeckung.js
'use strict';
const A = require('../tools/fallbibliothek-abdeckung.js');
const fs = require('fs');
const path = require('path');

let n = 0, fehler = 0;
const check = (name, ok, info) => { n++; if (!ok) { fehler++; console.log('FAIL ' + name + (info !== undefined ? ' – ' + (typeof info === 'string' ? info : JSON.stringify(info)) : '')); } };

const M = A.leseMindest();
const zahl = (x) => typeof x === 'number' && x >= 0;
check('[fb-abdeckung] Mindestwerte vollständig (mutation, grenzen, karten je Fassung)',
  zahl(M.mutation.altQuoteMin) && M.mutation.altQuoteMin <= 100 && zahl(M.mutation.eigenQuoteMin) && M.mutation.eigenQuoteMin <= 100 &&
  (M.mutation.altEchtMin == null || (zahl(M.mutation.altEchtMin) && M.mutation.altEchtMin <= 100)) && (M.mutation.eigenEchtMin == null || (zahl(M.mutation.eigenEchtMin) && M.mutation.eigenEchtMin <= 100)) &&
  zahl(M.grenzen.mitFall) && zahl(M.grenzen.beideSeiten) && ['start', 'voll', 'pflege'].every((f) => zahl(M.karten[f])), M);

const f = A.messeFaelle();
const g = f.grenzen;
check('[fb-abdeckung] Grenzangaben gültig („grenze“ mit Namen, „seite“ unter/auf/über)', g.ungueltig.length === 0, g.ungueltig.join('; '));
check('[fb-abdeckung] Grenzen mit Fall nicht weniger als ' + M.grenzen.mitFall, g.mitFall >= M.grenzen.mitFall, g.mitFall);
check('[fb-abdeckung] Grenzen mit Fällen auf beiden Seiten nicht weniger als ' + M.grenzen.beideSeiten, g.beideSeiten >= M.grenzen.beideSeiten, g.beideSeiten);
const hoeher = [];
if (g.mitFall > M.grenzen.mitFall) hoeher.push('grenzen.mitFall ' + g.mitFall);
if (g.beideSeiten > M.grenzen.beideSeiten) hoeher.push('grenzen.beideSeiten ' + g.beideSeiten);
for (const fa of f.P.FASSUNGEN) {
  const k = f.karten.je[fa];
  check('[fb-abdeckung] Karten × Einstufung abgedeckt (' + fa + ') nicht weniger als ' + M.karten[fa], k.gedeckt >= M.karten[fa], k.gedeckt + ' von ' + k.moeglich);
  if (k.gedeckt > M.karten[fa]) hoeher.push('karten.' + fa + ' ' + k.gedeckt);
}
check('[fb-abdeckung] Start-Version und Vollversion gleich abgedeckt (gleiche Karten)', f.karten.je.start.gedeckt === f.karten.je.voll.gedeckt, f.karten.je);

// Grenzen-Inventar rechnet richtig (feste Mini-Fälle)
const inv = A.grenzenInventar([
  { id: 'X1', grenze: 'G1', seite: 'unter' }, { id: 'X2', grenze: 'G1', seite: 'über' }, { id: 'X3', grenzen: [{ grenze: 'G2', seite: 'auf' }] },
  { id: 'X4', grenzfall: 'Freitext' }, { id: 'X5', grenze: 'G3', seite: 'irgendwo' }
]);
check('[fb-abdeckung] Grenzen-Inventar: beide Seiten, eine Seite, ohne Name, ungültig',
  inv.mitFall === 2 && inv.beideSeiten === 1 && inv.ohneName.join() === 'X4' && inv.ungueltig.length === 1, inv);

// Mutationsmessung findet ihre Fehler (ohne sie laufen zu lassen)
const alt = A.altMutationen();
check('[fb-abdeckung] Liste M aus tools/mutationstest.js lesbar (über 50 Fehler)', alt.length > 50 && alt.every((m) => m.name && typeof m.alt === 'string'), alt.length);
const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'rules.js'), 'utf8');
const eigen = A.eigeneMutationen(src);
const art = (a) => eigen.filter((m) => m.art === a).length;
check('[fb-abdeckung] eigene Fehler: Werte ±1, Werte ×1,1 und Vergleiche gefunden (je über 100)', art('Wert ±1') > 100 && art('Wert ×1,1') > 100 && art('Vergleich') > 100, { pm1: art('Wert ±1'), x11: art('Wert ×1,1'), vgl: art('Vergleich') });
const rb = eigen.find((m) => m.name === 'R.regelbedarf.alleinstehend: 563 → 564');
check('[fb-abdeckung] eigene Fehler treffen genau die Zahl der Tabelle (Regelbedarf 563)', !!rb && src.slice(rb.start, rb.ende) === '563', rb && src.slice(rb.start, rb.ende));
const vg = eigen.filter((m) => m.art === 'Vergleich');
check('[fb-abdeckung] eigene Fehler drehen nur Vergleichszeichen', vg.every((m) => /^(<|<=|>|>=)$/.test(src.slice(m.start, m.ende))));
// Gleichwertige Mutationen (test/fallbibliothek/mutation-gleichwertig.json): jeder Eintrag passt zu einer aktuellen Mutation, hat eine erlaubte
// Art und einen Grund; „Schalter aus“ nur, solange der Schalter in src/rules.js noch aus ist (sonst Eintrag entfernen und Fall anlegen)
{
  const G = A.leseGleich();
  const R = require('../src/rules.js');
  const namen = new Set(eigen.map((m) => 'eigen|' + m.name).concat(alt.map((m) => 'alt|' + m.name)));
  const doppelt = eigen.filter((m, i) => eigen.findIndex((x) => x.name === m.name) !== i).map((m) => m.name);
  check('[fb-abdeckung] mutation-gleichwertig.json gelesen (Einträge vorhanden)', G.length > 0, G.length);
  const veraltet = G.filter((e) => !namen.has(e.quelle + '|' + e.mutation));
  check('[fb-abdeckung] gleichwertige Mutationen passen zu aktuellen Mutationen (sonst Eintrag entfernen oder anpassen)', veraltet.length === 0, veraltet.slice(0, 5).map((e) => e.mutation).join('; '));
  check('[fb-abdeckung] gleichwertige Mutationen eindeutig benannt (kein Name doppelt)', !G.some((e) => doppelt.includes(e.mutation)) && new Set(G.map((e) => e.quelle + '|' + e.mutation)).size === G.length);
  const schlecht = G.filter((e) => !A.GLEICH_ARTEN[e.art] || !(typeof e.grund === 'string' && e.grund.length > 20));
  check('[fb-abdeckung] gleichwertige Mutationen mit erlaubter Art und Grund', schlecht.length === 0, schlecht.slice(0, 3));
  const an = G.filter((e) => e.solange && !(R.RULES[e.solange] && R.RULES[e.solange].verkuendet === false));
  check('[fb-abdeckung] „Schalter aus“: Schalter noch nicht verkündet (sonst Einträge entfernen und Fälle mit den verkündeten Werten anlegen)', an.length === 0, an.slice(0, 3).map((e) => e.solange + ': ' + e.mutation));
  check('[fb-abdeckung] „Schalter aus“ nennt den Schalter (solange)', G.filter((e) => e.art === 'Schalter aus').every((e) => !!e.solange));
}
if (M.grenzen.beideSeitenKnapp != null) {
  check('[fb-abdeckung] Grenzen mit knappen Fällen auf beiden Seiten nicht weniger als ' + M.grenzen.beideSeitenKnapp, g.beideSeitenKnapp >= M.grenzen.beideSeitenKnapp, g.beideSeitenKnapp);
  if (g.beideSeitenKnapp > M.grenzen.beideSeitenKnapp) hoeher.push('grenzen.beideSeitenKnapp ' + g.beideSeitenKnapp);
}
const s1 = A.stichprobe(eigen, 50, 7), s2 = A.stichprobe(eigen, 50, 7);
check('[fb-abdeckung] Stichprobe mit festem Seed wiederholbar', s1.length === 50 && s1.every((m, i) => m === s2[i]));

console.log(fehler ? fehler + ' von ' + n + ' Prüfungen FEHLGESCHLAGEN' :
  '[fb-abdeckung] Abdeckung der Fallbibliothek gehalten: Karten ' + f.P.FASSUNGEN.map((fa) => fa + ' ' + f.karten.je[fa].gedeckt + '/' + f.karten.je[fa].moeglich).join(', ') +
  ', Grenzen ' + g.mitFall + ' (beide Seiten ' + g.beideSeiten + '), ' + n + ' Prüfungen');
if (!fehler && hoeher.length) console.log('Hinweis: Mindestwerte in test/fallbibliothek/abdeckung-mindest.json können erhöht werden: ' + hoeher.join(', '));
process.exit(fehler ? 1 : 0);
