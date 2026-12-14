// Fehlerart „nächster Pflegegrad / fehlende Punkte bei Kindern bis 18 Monate“ (Fable-Rechtsprüfung 14.12.2026, ERNST):
// Ein Kind bis 18 Monate mit unter 12,5 Punkten bekam „Bis Pflegegrad 1 fehlen 12,5 Punkte“. Für diese Kinder gibt es keinen Pflegegrad 1,
// ab 12,5 Punkten gilt Pflegegrad 2 (§ 15 Abs. 7 SGB XI). Ab 70 Punkten haben sie schon Pflegegrad 5 (dann kein „nächster Grad“).
//  [pflege-naechster]  Rechnung (erweiterungen/pflege.js rechne: naechsterPg, fehltBisNaechster) und alle Ausgaben, die daraus Texte bauen
//                      (zusammenfassung, Assistent-Texte erg.fehlt/erg.knapp in allen Sprachdateien über den Platzhalter {pg}), für
//                      Säuglinge über alle Punktbereiche (0, 12, 12,5, 27, 47,5, 70, 90 …) mit Gegenprobe Erwachsene/ältere Kinder.
// Aufruf: node test/test-pflege-naechster.js
'use strict';
const fs = require('fs'), path = require('path');
const P = require('../erweiterungen/pflege.js');
let n = 0, f = 0;
const ok = (name, c, info) => { n++; if (!c) { f++; console.log('FEHLER', name, info !== undefined ? JSON.stringify(info).slice(0, 400) : ''); } };

// 1) Feste Punktwerte direkt über grad(): erwarteter nächster Grad je Punktbereich
const GRENZEN = P.GRAD_AB; // [12.5, 27, 47.5, 70, 90]
const erwNaechster = (gesamt, saeugling) => {
  const ohne = P.grad(gesamt, false);
  if (ohne >= 5) return null;
  const n2 = P.grad(GRENZEN[ohne], saeugling);
  return n2 > P.grad(gesamt, saeugling) ? n2 : null;
};
for (const [p, sae, soll] of [[0, true, 2], [12, true, 2], [12.49, true, 2], [12.5, true, 3], [26.99, true, 3], [27, true, 4], [47.5, true, 5], [69.99, true, 5], [70, true, null], [90, true, null],
  [0, false, 1], [12, false, 1], [12.5, false, 2], [27, false, 3], [47.5, false, 4], [70, false, 5], [90, false, null]]) {
  ok(`[pflege-naechster] Punkte ${p}, ${sae ? 'Kind bis 18 Monate' : 'Gegenprobe ab 18 Monate'}: nächster Grad ${soll}`, erwNaechster(p, sae) === soll, erwNaechster(p, sae));
}

// 2) Echte Rechnung: viele zufällige Gutachten (fester Startwert), je als Säugling (8 Monate) und als älteres Kind/Erwachsener
let seed = 14122026;
const zufall = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const HFG = ['5.13', '5.14', '5.K'];
const gesehen = { sae: new Set(), alt: new Set() };
const texteAlle = [];
for (let i = 0; i < 4000; i++) {
  const stufen = {};
  const dichte = zufall();
  for (const k of P.KRITERIEN) if (zufall() < dichte) stufen[k.id] = Math.floor(zufall() * P.SKALA[k.s].punkte.length);
  const m5 = {};
  for (const id of HFG) if (zufall() < dichte / 2) m5[id] = { woche: 1 + Math.floor(zufall() * 3) };
  const k4K = zufall() < 0.2;
  for (const [alter, sae] of [[8, true], [17, true], [0, true], [20, false], [600, false]]) {
    const g = { stufen, m5, k4K, alterJahre: alter === 600 ? 50 : '', alterMonate: alter === 600 ? '' : alter };
    const r = P.rechne(g);
    ok(`[pflege-naechster] Alter ${alter} Monate als Säugling erkannt: ${sae}`, r.saeugling === sae, r.saeugling);
    gesehen[sae ? 'sae' : 'alt'].add(P.grad(r.gesamt, false));
    const soll = erwNaechster(r.gesamt, sae);
    if (soll == null) {
      ok('[pflege-naechster] kein nächster Grad → keine fehlenden Punkte', r.fehltBisNaechster == null && r.naechsterPg == null, { g: r.gesamt, pg: r.pg, f: r.fehltBisNaechster, n: r.naechsterPg });
    } else {
      ok('[pflege-naechster] nächster Grad passt zu den Punktgrenzen', r.naechsterPg === soll, { g: r.gesamt, sae, pg: r.pg, n: r.naechsterPg, soll });
      ok('[pflege-naechster] nächster Grad liegt über dem jetzigen', r.naechsterPg > r.pg, { pg: r.pg, n: r.naechsterPg });
      ok('[pflege-naechster] mit den fehlenden Punkten wird der nächste Grad wirklich erreicht', P.grad(Math.round((r.gesamt + r.fehltBisNaechster) * 100) / 100, sae) === r.naechsterPg, { g: r.gesamt, f: r.fehltBisNaechster });
      ok('[pflege-naechster] knapp darunter noch nicht', P.grad(r.gesamt + r.fehltBisNaechster - 0.01, sae) === r.pg || r.fehltBisNaechster < 0.01, { g: r.gesamt, f: r.fehltBisNaechster });
    }
    if (sae) ok('[pflege-naechster] Kind bis 18 Monate: nie Pflegegrad 1, nie „nächster Grad 1“', r.pg !== 1 && r.naechsterPg !== 1, { pg: r.pg, n: r.naechsterPg });
    if (sae && r.pg === 5) ok('[pflege-naechster] Kind bis 18 Monate mit Pflegegrad 5: kein „Bis Pflegegrad …“', r.fehltBisNaechster == null, r);
    const z = P.zusammenfassung(g, r).join(' ');
    const m = /Bis Pflegegrad (\d) fehlen/.exec(z);
    if (m) {
      ok('[pflege-naechster] Zusammenfassung nennt den gerechneten nächsten Grad', +m[1] === r.naechsterPg && +m[1] > r.pg, { z, pg: r.pg });
      if (sae) ok('[pflege-naechster] Zusammenfassung Säugling: nie „Bis Pflegegrad 1“', m[1] !== '1', z);
    } else ok('[pflege-naechster] ohne nächsten Grad keine Zeile „Bis Pflegegrad“', r.fehltBisNaechster == null || r.besonders, { z, f: r.fehltBisNaechster });
    if (r.hebel && r.hebel.moeglich) ok('[pflege-naechster] Hebel nur mit nächstem Grad', r.naechsterPg != null, r.hebel);
    if (i < 3) texteAlle.push(z);
  }
}
// Abdeckung: Säuglinge und Gegenprobe in mehreren Punktbereichen erreicht (sonst prüft der Zufall zu wenig)
ok('[pflege-naechster] Abdeckung Säuglinge: Punktbereiche 0 bis 3 erreicht', [0, 1, 2, 3].every((x) => gesehen.sae.has(x)), [...gesehen.sae]);
ok('[pflege-naechster] Abdeckung Gegenprobe: Punktbereiche 0 bis 4 erreicht', [0, 1, 2, 3, 4].every((x) => gesehen.alt.has(x)), [...gesehen.alt]);

// 3) Feste Beispiele aus dem Fund: 0 Punkte mit 8 Monaten → „Bis Pflegegrad 2 fehlen 12,5 Punkte“; Gegenprobe 30 Monate → Pflegegrad 1
const r8 = P.rechne({ stufen: {}, alterJahre: '', alterMonate: 8 }), r30 = P.rechne({ stufen: {}, alterJahre: '', alterMonate: 30 });
ok('[pflege-naechster] Fund F1: 8 Monate, 0 Punkte → Pflegegrad 2, 12,5 Punkte', r8.naechsterPg === 2 && r8.fehltBisNaechster === 12.5, [r8.naechsterPg, r8.fehltBisNaechster]);
ok('[pflege-naechster] Fund F1 Text', P.zusammenfassung({ alterMonate: 8 }, r8).some((s) => s === 'Bis Pflegegrad 2 fehlen 12,5 Punkte.'), P.zusammenfassung({ alterMonate: 8 }, r8));
ok('[pflege-naechster] Gegenprobe 30 Monate, 0 Punkte → Pflegegrad 1', r30.naechsterPg === 1 && r30.fehltBisNaechster === 12.5, [r30.naechsterPg, r30.fehltBisNaechster]);

// 4) Alle Sprachdateien: die Sätze „nächster Pflegegrad / fehlende Punkte“ setzen den Grad nur über {pg} ein (keine feste Zahl)
const LANG = path.join(__dirname, '..', 'src', 'lang');
const dateien = [];
const lauf = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) lauf(p); else if (e.name.endsWith('.json')) dateien.push(p); } };
lauf(LANG);
let gefunden = 0;
for (const d of dateien) {
  let j; try { j = JSON.parse(fs.readFileSync(d, 'utf8')); } catch (e) { continue; }
  for (const [k, v] of Object.entries(j)) {
    if (!/(^|\.)erg\.(fehlt|knapp)$/.test(k) || typeof v !== 'string' || v === '=' || (!k.startsWith('pfl.') && !/pflege/.test(d))) continue; // „=“: einfache Fassung wie Grundtext
    gefunden++;
    ok(`[pflege-naechster] ${path.relative(LANG, d)} ${k}: Grad über {pg}, Punkte über {f}`, v.includes('{pg}') && v.includes('{f}') && !/\d/.test(v.replace(/\{[a-z]+\}/g, '')), v);
  }
}
ok('[pflege-naechster] Sätze erg.fehlt/erg.knapp in mehreren Sprachdateien gefunden', gefunden >= 10, gefunden);

console.log(`${n - f}/${n} Prüfungen ok`);
process.exit(f ? 1 : 0);
