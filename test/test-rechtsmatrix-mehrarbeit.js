// Rechtsmatrix „Lohnt sich mehr Arbeit?“ (src/mehrarbeit.js): Fälle mit Quelle in test/rechtsmatrix/mehrarbeit.json, Übersicht in
// docs/rechtsmatrix/mehrarbeit.md. Erwartete Werte sind unabhängig aus dem Gesetz gerechnet (Freibeträge § 11b SGB II, Abschmelzen
// § 6a Abs. 6 BKGG); Toleranz 10 €, weil die Karten Beträge auf 10 € runden. Exit 1 bei einer Abweichung.
'use strict';
const path = require('path');
const Rules = require(path.join(__dirname, '..', 'src', 'rules.js'));
const M = require(path.join(__dirname, '..', 'src', 'mehrarbeit.js'));
const FAELLE = require('./rechtsmatrix/mehrarbeit.json');
const kiz = (out) => { const r = out.results.find((x) => x.id === 'kiz'); const b = M.betrag(r); return (b.lo + b.hi) / 2; };
let ok = 0, fehl = 0;
for (const f of FAELLE) {
  const p = [];
  if (f.keineRechnung) { if (M.rechne(f.h, Rules) !== null || M.moeglich(f.h, Rules)) p.push('Rechnung erwartet null'); }
  else if (f.nichtAngeboten) { if (M.moeglich(f.h, Rules)) p.push('sollte nicht angeboten werden'); }
  else {
    if (!M.moeglich(f.h, Rules)) p.push('sollte angeboten werden');
    const res = M.rechne(f.h, Rules, f.stufen);
    for (const e of f.erwartet) {
      const z = res.zeilen.find((x) => x.plus === e.plus);
      if (!z) { p.push('+' + e.plus + ': Zeile fehlt'); continue; }
      const tol = e.toleranz == null ? 10 : e.toleranz;
      if (typeof e.bleibt === 'number' && Math.abs(z.bleibt - e.bleibt) > tol) p.push(`+${e.plus}: bleibt ${z.bleibt} statt ${e.bleibt} (±${tol})`);
      if (e.weg && z.weg.join(',') !== e.weg.join(',')) p.push(`+${e.plus}: Weg ${z.weg} statt ${e.weg}`);
      if (e.wegVorher && z.wegVorher.join(',') !== e.wegVorher.join(',')) p.push(`+${e.plus}: Weg vorher ${z.wegVorher} statt ${e.wegVorher}`);
      if (typeof e.wechsel === 'boolean' && z.wechsel !== e.wechsel) p.push(`+${e.plus}: Wechsel ${z.wechsel} statt ${e.wechsel}`);
      if (z.unsicher) p.push(`+${e.plus}: unerwartet unsicher`);
      if (e.bleibtZwischenNullUndNetto && !(z.bleibt >= -10 && z.bleibt <= z.nettoPlus + 10)) p.push(`+${e.plus}: bleibt ${z.bleibt} außerhalb 0 … ${z.nettoPlus}`);
      if (e.kizAnteil) {
        const v = M.variante(f.h, e.plus, Rules), d = kiz(Rules.evaluate(v.inp)) - kiz(Rules.evaluate(f.h)), soll = -e.kizAnteil * z.nettoPlus;
        if (Math.abs(d - soll) > (e.kizToleranz || 10)) p.push(`+${e.plus}: Kinderzuschlag ändert sich um ${d} statt ${soll.toFixed(2)}`);
      }
      if (e.nettoWieRechner) {
        const o = Rules.lohnAnnahmen({ adults: f.h.adults, kids: f.h.kids, young: f.h.young, heute: f.h.heute, land: f.h.bundesland }, 1);
        const soll = Rules.nettoLohn(2000 + e.plus, o).netto - Rules.nettoLohn(2000, o).netto;
        if (Math.abs(z.nettoPlus - soll) > 0.01) p.push(`+${e.plus}: Netto-Zuwachs ${z.nettoPlus} statt ${soll}`);
      }
    }
  }
  if (p.length) { fehl++; console.log('FAIL ' + f.id + ' – ' + f.beschreibung.slice(0, 90) + '\n    ' + p.join('\n    ')); } else ok++;
}
console.log(fehl ? fehl + ' von ' + FAELLE.length + ' Fällen der Rechtsmatrix Mehrarbeit abweichend' : '[rechtsmatrix-mehrarbeit] bestanden: ' + ok + ' Fälle');
process.exit(fehl ? 1 : 0);
