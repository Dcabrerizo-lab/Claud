// [fri-wort-alt] Weitergabe von Fristen mit den neuen Arten (Einspruch, Klage gegen die Einspruchsentscheidung, Klage ohne Vorverfahren; Prüfrunde 6
// F1) an ältere Fassungen (Nachprüfung Fable PR #377, Entscheidung „sicherer Weg“): Export trägt den Rückfall art 'wid', stelle 'andere' und art2/stelle2.
//  - simulierter alter Import (kennt art2 nicht): Frist bleibt erhalten, gleiches Fristende, neutrales Wort („Widerspruch, Einspruch oder Klage“)
//  - neuer Import: richtige Art und Stelle (Einspruch …), gleiches Fristende
//  - unbekannte Art mit gültigem Ende (z. B. aus einer neueren Fassung): als Frist mit festem Tag behalten statt verwerfen
//  - Gegenprobe: alte Arten (wid, klage, mit) gehen unverändert mit, ohne art2
// Aufruf: node test/test-fri-wort-alt.js
'use strict';
const W = require('../src/weitergabe.js');
const F = require('../src/fristen.js');
let n = 0, fehl = 0;
const ck = (name, ok, info) => { n++; if (!ok) { fehl++; console.log('FAIL ' + name + (info !== undefined ? ' -> ' + JSON.stringify(info).slice(0, 300) : '')); } };
const iso = (k) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + k); return d.toISOString().slice(0, 10); };
const E = [
  { id: 'a1', art: 'ein', stelle: 'fk', basis: { datum: iso(-3) }, quelle: 'brief', neu: 1 },
  { id: 'a2', art: 'klageein', stelle: 'fk', basis: { zugang: iso(-2) }, quelle: 'brief', neu: 2 },
  { id: 'a3', art: 'klagebe', stelle: null, basis: { datum: iso(-4) }, quelle: 'brief', neu: 3 },
  { id: 'a4', art: 'wid', stelle: 'jc', basis: { datum: iso(-3) }, quelle: 'brief', neu: 4 },
  { id: 'a5', art: 'klage', stelle: 'jc', basis: { datum: iso(-3) }, quelle: 'brief', neu: 5 },
  { id: 'a6', art: 'mit', stelle: 'jc', basis: { datum: iso(-3), frist: '2W' }, quelle: 'brief', neu: 6 }
];
const lokal = E.map((e) => F.eintragSauber(e));
ck('[fri-wort-alt] Vorbedingung: alle Einträge lokal gültig', lokal.every(Boolean), lokal.map((e) => e && e.art));
const o = W.vorgangBauen({ 'lotse.fristliste': JSON.stringify({ v: 1, e: lokal }) }, {}, { name: 'Test' });
const ex = JSON.parse(o.daten['lotse.fristliste']).e;
for (const [i, e] of lokal.entries()) {
  const x = ex.find((y) => y.id === e.id);
  const neuArt = ['ein', 'klageein', 'klagebe'].includes(e.art);
  if (neuArt) {
    ck(`[fri-wort-alt] Export ${e.art}: Rückfall art 'wid', stelle 'andere', art2 = ${e.art}`, x.art === 'wid' && x.stelle === 'andere' && x.art2 === e.art && (x.stelle2 || null) === (e.stelle || null), x);
    // alter Import: kennt art2/stelle2 nicht (Felder fallen weg)
    const alt = Object.assign({}, x); delete alt.art2; delete alt.stelle2;
    const a = F.eintragSauber(alt);
    ck(`[fri-wort-alt] alter Import ${e.art}: Frist bleibt, gleiches Ende ${e.bis}`, !!a && a.art === 'wid' && a.bis === e.bis, a && [a.art, a.bis]);
    ck(`[fri-wort-alt] alter Import ${e.art}: neutrales Wort (keine falsche Stelle)`, !!a && (a.stelle === 'andere' || a.stelle === null));
  } else ck(`[fri-wort-alt] Gegenprobe ${e.art}: unverändert, ohne art2`, x.art === e.art && x.stelle === e.stelle && x.art2 === undefined, x);
  const b = F.eintragSauber(x);
  ck(`[fri-wort-alt] neuer Import ${e.art}: richtige Art, Stelle und gleiches Ende`, !!b && b.art === e.art && b.stelle === e.stelle && b.bis === e.bis, b && [b.art, b.stelle, b.bis]);
  void i;
}
// Unbekannte Art mit gültigem Ende → feste Frist; ohne gültiges Ende → verworfen
const u = F.eintragSauber({ id: 'u1', art: 'zukunftsart', bis: iso(20), titel: 'Neue Art', quelle: 'brief', neu: 9 });
ck('[fri-wort-alt] unbekannte Art mit gültigem Ende: als feste Frist behalten', !!u && u.art === 'frist' && u.bis === iso(20) && u.wort === 'fest', u);
ck('[fri-wort-alt] unbekannte Art ohne gültiges Ende: verworfen', F.eintragSauber({ id: 'u2', art: 'zukunftsart', bis: 'morgen' }) === null);
console.log(fehl ? 'FAIL [fri-wort-alt] ' + fehl + ' von ' + n + ' Prüfungen fehlgeschlagen' : 'OK [fri-wort-alt]: ' + n + ' Prüfungen');
process.exit(fehl ? 1 : 0);
