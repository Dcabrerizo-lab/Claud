// Prüfbibliothek Inhalte – Quellen der Regelwerte (Auftrag David 12.12.2026; CLAUDE.md: „Jede Zahl … braucht eine amtliche Quelle mit Datum“).
//  1. [pb-quellen] jeder Wert im Regelobjekt R (src/rules.js, oberste Ebene) hat im Kommentar direkt davor oder in seinen Zeilen
//     eine Quelle (Paragraf, Verordnung, amtliche Adresse …) und ein Datum (Abruf/Stand/Fundstelle). Fehlt etwas: bekannte Liste (GELB),
//     ein NEUER Wert ohne Quelle oder Datum ist ROT.
//  2. Warnung (nicht rot, Tests ohne Ablaufdatum): jüngstes Datum eines Werts älter als 12 Monate (Bezug: heute bzw. HEUTE=JJJJ-MM-TT)
//  3. [pb-quellen] Rechtsstand: R.stand steht so in den Store-Texten und auf der Website („Rechtsstand: …“ bzw. „Rechtsstand <Jahr>“)
// Aufruf: node test/pruefbibliothek/inhalte-quellen.js
'use strict';
const G = require('./inhalte-gemeinsam.js');
const { pruefe, ende } = G.sammler('pb-quellen');

const z = G.lies('src/rules.js').split('\n');
const beg = z.findIndex((l) => /^ {2}const R = \{/.test(l));
let end = beg + 1; while (end < z.length && !/^ {2}\};/.test(z[end])) end++;
const OHNE = ['stand', 'pruefenAb']; // Verwaltungsangaben, keine Rechtswerte
const QUELLE = /§|https?:|BGBl|Verordnung|VwV|\bDA[- ]|Bekanntmachung|BT-Drs|BR-Drs|Gesetz|RBSFV|SVBezGrV|WoGG|SGB|BKGG|BEEG|EStG|UVG|BAföG|ZPO|Anlage|Richtlinie|BMF|BMG|Bundesagentur|Familienkasse|ZBFS|Weisung|Art\. \d/;
const MONATE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
const DATUM = new RegExp('\\b(\\d{1,2})\\.\\s?(\\d{1,2})\\.\\s?(20\\d\\d)\\b|\\b(' + MONATE.join('|') + ')\\s+(20\\d\\d)\\b|\\b(20\\d\\d)-(\\d\\d)-(\\d\\d)\\b', 'g');

const werte = []; let kom = [], cur = null;
for (let i = beg + 1; i < end; i++) {
  const l = z[i], m = /^ {4}([A-Za-z0-9_]+):/.exec(l);
  if (/^ {4}\/\//.test(l)) { kom.push(l); continue; }
  if (m) { cur = { k: m[1], zeile: i + 1, t: kom.join('\n') + '\n' + l }; werte.push(cur); kom = []; } else if (cur) cur.t += '\n' + l;
}
const heute = process.env.HEUTE && /^\d{4}-\d{2}-\d{2}$/.test(process.env.HEUTE) ? new Date(process.env.HEUTE) : new Date();
const fehlt = [], alt = [];
for (const w of werte.filter((x) => !OHNE.includes(x.k))) {
  const q = QUELLE.test(w.t);
  const daten = [...w.t.matchAll(DATUM)].map((m) => m[3] ? new Date(+m[3], +m[2] - 1, +m[1]) : m[5] ? new Date(+m[5], MONATE.indexOf(m[4]), 28) : new Date(+m[6], +m[7] - 1, +m[8]));
  if (!q || !daten.length) { fehlt.push(`${w.k}: src/rules.js Zeile ${w.zeile} ${!q ? 'ohne Quelle' : ''}${!q && !daten.length ? ' und ' : ''}${!daten.length ? 'ohne Datum' : ''}`); continue; }
  const neu = new Date(Math.max(...daten));
  if ((heute - neu) / 864e5 > 365) alt.push(`${w.k} (jüngstes Datum ${neu.toISOString().slice(0, 10)})`);
}
pruefe('r-quelle-datum', `[pb-quellen] ${werte.length - OHNE.length} Werte in R (src/rules.js): jeder mit Quelle und Datum im Kommentar`, fehlt);
if (alt.length) console.log(`WARNUNG [pb-quellen] Quelle älter als 12 Monate – neu prüfen: ${alt.join(', ')}`);

// 3. Rechtsstand
const stand = (z[beg + 1].match(/stand: '([^']+)'/) || [])[1];
const jahr = (stand || '').match(/20\d\d/)[0];
const f = [];
for (const datei of ['docs/STORE.md', 'docs/STORE-START.md', 'docs/STORE-PFLEGE.md', 'docs/index.html', 'docs/pflege.html', 'site/index.html', 'site/pflege.html', 'nutzungsbedingungen.html']) {
  if (!G.gibt(datei)) continue;
  for (const m of G.lies(datei).replace(/<[^>]+>/g, ' ').matchAll(/Rechtsstand:?\s+((?:Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember)\s+)?(20\d\d)/g)) {
    const ist = (m[1] || '') + m[2];
    if (m[1] ? ist !== stand : m[2] !== jahr) f.push(`${datei}: „${m[0]}“, in der App ${stand}`);
  }
}
pruefe('rechtsstand', `[pb-quellen] Rechtsstand in Store-Texten und Website wie in der App (R.stand = ${stand})`, f);
ende('Quellen der Regelwerte');
