// „Was wäre, wenn …?“ (src/mehrarbeit.js wasWaereWenn): Lohn, Miete, Unterhalt, Person zieht ein oder aus.
//  [ww-gleich]  ohne Änderung kein Unterschied; bei mehr Lohn dasselbe wie „Lohnt sich mehr Arbeit?“ (rechne)
//  [ww-check]   vorher und nachher sind die Karten des normalen Checks, Wege wie im Check, die Angaben selbst bleiben unverändert
//  [ww-summe]   jede Leistung zum Leben ist gezählt, in der Grundsicherung enthalten, nur statt des üblichen Wegs möglich oder genannt; ohne festen Betrag keine Summe
//  [ww-enthalten] Hilfe zum Lebensunterhalt gilt nur in belegten Fällen als in der Grundsicherung enthalten (nie bei Eltern, im Heim, mit Mitbewohnern oder Verwandten)
//  [ww-miete]   Amt zahlt nachher Miete und sie steigt, weniger Personen oder Amt neu: immer unsicher mit Hinweis, nie „gleich viel übrig“ als sicher
//  [ww-spanne]  „voraussichtlich zwischen … und …“: passt zu den Karten einzeln nachgerechnet (Miete beim Amt nach Orientierung); keine Spanne nur, wenn eine Karte keine Grenze hat
//  [ww-pfade]   breite Spanne: höchstens drei benannte Wege, je höchstens 150 € breit, nie Wohngeld mit Hilfe vom Amt; bei gleicher Annahme liegt das Ergebnis im Weg
//  [ww-moeglich] feste Zahl nur, wenn alle gezählten Karten „ja“ sind; vorher und nachher nur möglich: zwei Fälle
//  [ww-ab18]    Kind ab 18 zieht ein ohne Angabe zur Ausbildung oder zieht aus: nie sicher; Kind ab 18, das schon da ist und bleibt, zählt (außer ausdrücklich „Nein“)
//  [ww-faelle]  einzelne Fälle, auch mit Liste der Einkommen; unmögliche Änderungen ergeben null
'use strict';
const fs = require('fs'), path = require('path');
const R = require('../src/rules.js'), M = require('../src/mehrarbeit.js');
let n = 0, fails = 0;
const ck = (name, c, x) => { n++; if (!c) { fails++; console.log('FAIL', name, x === undefined ? '' : JSON.stringify(x).slice(0, 700)); } };
const B = { adults: 1, kids: 1, kidsU6: 0, kids14: 0, kidsAlter: true, young: 0, art1: 'lohn', brutto: 2000, netto: 1500, miete: 680, vermoegen: 0, mietstufe: 4, heute: 2026.95, unterhalt: 300, bezug: {} };
const mit = (o) => Object.assign({}, B, o), w = (a, inp) => M.wasWaereWenn(inp || B, a, R), je = (r, id) => r.je.find((x) => x.id === id);
{
  const D = path.join(__dirname, 'fallbibliothek'), laut = [], anders = [], karten = []; let faelle = 0, lohn = 0, gleiche = 0;
  fs.readdirSync(D).filter((f) => /^faelle.*\.json$/.test(f)).forEach((f) => JSON.parse(fs.readFileSync(path.join(D, f), 'utf8')).faelle.forEach((x) => {
    if (!x.eingaben) return; const inp = Object.assign({ heute: x.rechentag || 2026.95 }, x.eingaben, { bezug: {} }), roh = JSON.stringify(inp); faelle++;
    const r = w({}, inp); if (r.bleibt || r.wechsel || r.je.some((y) => y.geaendert)) laut.push(x.id);
    const m = w({ miete: (Number(inp.miete) || 0) + 50 }, inp), o = R.evaluate(Object.assign({}, inp, { miete: (Number(inp.miete) || 0) + 50 }));
    if (JSON.stringify(m.wege.nachher) !== JSON.stringify(o.wege) || o.results.some((k) => { const z = je(m, k.id).nachher; if (k.id === 'kindergeld' && o.h.young) return false; return z.stand !== 'andererWeg' && z.stand !== 'fehlt' && z.stand !== k.level; })) karten.push(x.id);
    const p = M.rechne(inp, R, [200]);
    if (p) { lohn++; const q = w({ lohn: 200 }, inp), z = p.zeilen[0], sgb2 = q.leist.vorher.ok && q.leist.nachher.ok && !q.leist.vorher.ids.concat(q.leist.nachher.ids).some((y) => /^(gsa|hlu|asylblg)$/.test(y)); if (Math.abs(q.netto.nachher - q.netto.vorher - z.nettoPlus) > 0.011) anders.push([x.id, 'Netto']); if (sgb2) gleiche++; if (sgb2 && (Math.abs(q.leist.nachher.wert - q.leist.vorher.wert - z.leistPlus) > 0.011 || q.wechsel !== z.wechsel)) anders.push([x.id, z.leistPlus, q.leist]); }
    if (JSON.stringify(inp) !== roh) anders.push([x.id, 'Angaben verändert']);
  }));
  ck('[ww-gleich] ohne Änderung kein Unterschied (Fallbibliothek)', faelle > 400 && !laut.length, laut);
  ck('[ww-gleich] mehr Lohn: dieselben Werte wie „Lohnt sich mehr Arbeit?“', lohn > 100 && gleiche > 100 && !anders.length, [lohn, gleiche, anders.slice(0, 3)]);
  // W1 (Prüfung 25.12.2026): Grundsicherung im Alter fehlte in der Summe, gezählt wurde stattdessen Wohngeld
  const LEBEN = ['wohngeld', 'kiz', 'ggeld', 'gsa', 'hlu', 'asylblg'], falsch = [], kam = {}; let sicher = 0;
  const z = require('./zufall-angaben.js')(77), inps = []; for (let i = 0; i < 1500; i++) inps.push(z());
  fs.readdirSync(D).filter((f) => /^faelle.*\.json$/.test(f)).forEach((f) => JSON.parse(fs.readFileSync(path.join(D, f), 'utf8')).faelle.forEach((x) => { if (x.eingaben) inps.push(Object.assign({ heute: x.rechentag || 2026.95 }, x.eingaben)); }));
  inps.forEach((inp, nr) => [{}, { miete: (Number(inp.miete) || 0) + 100 }, { person: 'partnerAus' }, { person: 'partnerEin' }, { unterhalt: 0 }, { person: 'kindEin', alter: 0 }].forEach((a) => {
    const r = w(a, inp), f = (t) => falsch.push([nr, Object.keys(a).join(), t]); if (!r) return;
    ['vorher', 'nachher'].forEach((s) => { const l = r.leist[s], st = {}, karte = {}; r.je.forEach((y) => { st[y.id] = y[s].stand; karte[y.id] = y[s]; });
      l.ids.forEach((id) => { kam[id] = (kam[id] || 0) + 1; if (st[id] === 'andererWeg') f('gezählt, aber nur anderer Weg: ' + id); if (karte[id].lo == null || karte[id].hi == null) f('gezählt ohne Betrag: ' + id); });
      LEBEN.forEach((id) => { if (/^(ja|vielleicht|fehlt)$/.test(st[id]) && !l.ids.concat(l.enthalten, l.offen).includes(id)) f('fehlt still: ' + id); });
      if (l.enthalten.length && (l.enthalten.join() !== 'hlu' || !(l.ids.concat(l.offen)).includes('gsa'))) f('enthalten ohne Grundsicherung'); if (l.ids.length > 1 && l.ids.join() !== 'wohngeld,kiz') f('zusammengezählt: ' + l.ids);
      if (l.ok !== (l.wert !== null) || (l.ohneBetrag.length && l.ok) || (l.ok && l.offen.length && !l.wahl)) f('Summe trotz offener Karte'); });
    if ((!r.leist.vorher.ok || !r.leist.nachher.ok) && !r.unsicher) f('nicht als unsicher gemeldet'); if (r.unsicher !== (r.bleibt === null) || r.unsicher !== (r.bleibtNachMiete === null)) f('Summe trotz unsicher'); if (!r.unsicher) sicher++;
    r.je.forEach((y) => { if ((y.vorher.stand === 'andererWeg' || y.nachher.stand === 'andererWeg') && y.diff !== null) f('Unterschied bei anderem Weg: ' + y.id); });
  }));
  ck('[ww-summe] Fallbibliothek und 1.500 zufällige Haushalte: nie der andere Weg gezählt, keine Karte fehlt still, ohne Betrag keine Summe', !falsch.length && sicher > 1000 && ['wohngeld', 'kiz', 'ggeld', 'gsa', 'hlu'].every((id) => kam[id]), [falsch.length, falsch.slice(0, 5), sicher, kam]);
  // Spanne: Ausgänge direkt aus den Karten (möglich = auch 0, „bis zu“ ab 0, Miete beim Amt nur bis zur alten Miete bzw. Orientierung) liegt darin
  const raus = [], AMT = ['ggeld', 'gsa', 'hlu'], WEGE = [['wohngeld', 'kiz'], ['ggeld'], ['gsa'], ['hlu'], ['asylblg']]; const festMoeglich = [], jungFest = [], mieteFest = [], zwei = []; let faelle2 = 0, jungN = 0, mieteN = 0, schaetz = 0;
  let spannen = 0, neuNutzbar = 0, ohne = 0, gekuerzt = 0;
  const lage = (o) => { const m = {}; o.results.forEach((k) => { m[k.id] = k; }); return m; }, offenK = (k) => /^(ja|vielleicht)$/.test(k.level) && k.hl !== 'vorrang';
  const werte = (k) => { if (!offenK(k)) return [0]; const t = k.tx.find((y) => /^schaetz\./.test(y[0])); if (!t || t[0] === 'schaetz.mind') return null; const p = t[1], v = t[0] === 'schaetz.eins' ? [p.a.eur] : t[0] === 'schaetz.spanne' ? [p.a.eur, p.b.eur] : [0, p.b.eur]; return k.level === 'ja' ? v : [0].concat(v); };
  inps.filter((x, i) => i % 3 === 0).forEach((inp, nr) => [{ miete: (Number(inp.miete) || 0) + 150 }, { lohn: 200 }, { lohn: -400 }, { person: 'partnerAus' }, { person: 'partnerEin' }, { person: 'kindAus', alter: 8 }, { person: 'kindEin', alter: 8 }, { person: 'kindEin', alter: 19 }, { person: 'kindAus', alter: 19 }, { unterhalt: 0 }].forEach((a) => {
    const r = w(a, inp), alt = Object.assign({}, inp, { bezug: {} }); if (!r || JSON.stringify(r.angaben) === JSON.stringify(alt)) return; const o = [R.evaluate(alt), R.evaluate(r.angaben)], sum = [[], []]; let grenzenlos = false;
    // (a) feste Zahl nur mit lauter „ja“; (b) Kind ab 18 nie sicher; (c) Miete beim Amt
    const nurM = ['vorher', 'nachher'].some((s, i) => r.leist[s].ids.some((id) => lage(o[i])[id].level !== 'ja')); if (nurM && (!r.unsicher || r.bleibt !== null || r.bleibtNachMiete !== null)) festMoeglich.push([nr, a]); if (r.schaetzung !== null) { schaetz++; if (!nurM || !r.unsicher) festMoeglich.push([nr, a, 'Schätzung']); }
    if (/^kind/.test(a.person || '') && a.alter >= 18) { jungN++; if (!r.unsicher || !r.hinweise.includes(a.person === 'kindEin' ? 'ww.kindAb18' : 'ww.kindAuszug18')) jungFest.push([nr, a]); } else if (r.hinweise.some((x) => /18$/.test(x))) jungFest.push([nr, a, 'Hinweis ohne Grund']);
    if (o[0].h.young && !a.person && !a.unterhalt) { const kg = je(r, 'kindergeld'); if (kg.vorher.lo !== kg.vorher.hi && kg.vorher.stand === 'ja') jungFest.push([nr, a, 'bleibt offen']); }
    const zahlt = ['vorher', 'nachher'].map((s) => AMT.some((id) => /^(ja|vielleicht|fehlt)$/.test(je(r, id)[s].stand))), H = o.map((x) => x.h);
    if (zahlt[1] && H[1].wohnform !== 'heim' && H[1].miete > 0 && (H[1].miete > H[0].miete || H[1].persons < H[0].persons || !zahlt[0])) { mieteN++; if (!r.unsicher || !r.hinweise.includes(H[1].miete > H[0].miete ? 'ww.mieteAngemessen' : 'ww.mieteGrenze')) mieteFest.push([nr, a]); }
    const bd = r.je.filter((y) => WEGE.some((l) => l.includes(y.id)) && y.vorher.stand === 'vielleicht' && y.nachher.stand === 'vielleicht' && !r.leist.vorher.enthalten.concat(r.leist.nachher.enthalten).includes(y.id)).length > 0 && r.bleibtVon !== null;
    if (bd !== !!r.wennBewilligt || bd !== !!r.wennNicht) zwei.push([nr, a, 'fehlt']); else if (bd) { faelle2++; [r.wennBewilligt, r.wennNicht].forEach((f) => { if (f.von > f.bis || f.von < r.bleibtVon - 0.01 || f.bis > r.bleibtBis + 0.01 || Math.abs(f.von - f.nachMieteVon - H[1].miete + H[0].miete) > 0.011) zwei.push([nr, a, f]); }); if (r.schaetzung !== null && r.leist.vorher.ids.concat(r.leist.nachher.ids).every((id) => je(r, id).vorher.stand === je(r, id).nachher.stand) && (r.schaetzung < r.wennBewilligt.von - 0.01 || r.schaetzung > r.wennBewilligt.bis + 0.01)) zwei.push([nr, a, 'Schätzung außerhalb', r.schaetzung, r.wennBewilligt]); }
    ['vorher', 'nachher'].forEach((s, i) => { const m = lage(o[i]), h = o[i].h, st = {}; r.je.forEach((y) => { st[y.id] = y[s].stand; });
      const da = WEGE.map((l) => l.filter((id) => offenK(m[id]) && st[id] !== 'andererWeg')).filter((l) => l.length), enth = r.leist[s].enthalten; if (!da.length) sum[i].push(0);
      da.forEach((l) => { if (enth.includes(l[0])) return; let ss = [0]; l.forEach((id) => { const v = st[id] === 'fehlt' ? null : werte(m[id]); if (!v) grenzenlos = true; else ss = [].concat(...ss.map((x) => v.map((y) => x + y))); }); sum[i].push(...ss); });
      // Amt erkennt weniger Miete an: ganz neuer Check mit der anerkannten Miete
      const cap = h.stufe && !h.eigentum && !h.wohnform ? R.wgCap(h.stufe, h.persons) * 1.1 + R.wgHeiz(h.persons) : Infinity, an = Math.min(cap, h.miete, i ? o[0].h.miete : Infinity);
      if (i && an < h.miete && h.wohnform !== 'heim' && (o[0].h.miete !== h.miete || o[0].h.persons !== h.persons)) { const k = lage(R.evaluate(Object.assign({}, r.angaben, { miete: an, heizkosten: '' }))); AMT.forEach((id) => { if (st[id] === 'ja' && k[id].level === 'ja' && !enth.includes(id)) { gekuerzt++; sum[i].push(...(werte(k[id]) || [])); } }); } });
    if (grenzenlos !== (r.bleibtVon === null) || (r.bleibtVon === null) !== (r.bleibtBis === null)) { raus.push([nr, a, 'Grenze', grenzenlos, r.bleibtVon]); return; } if (grenzenlos) { ohne++; return; } spannen++; if (r.unsicher) neuNutzbar++;
    const kgO = a.person === 'kindAus' && a.alter >= 18 ? [0, 0] : ['vorher', 'nachher'].map((s) => { const y = je(r, 'kindergeld')[s]; return y.hi - y.lo; }), fest = r.netto.nachher - r.netto.vorher + r.kinder.nachher - r.kinder.vorher, tol = 10.02; // Karten runden auf 10 €
    [fest + Math.max(0, kgO[1] - kgO[0]), fest - Math.max(0, kgO[0] - kgO[1])].forEach((f) => { if (f + Math.max(...sum[1]) - Math.min(...sum[0]) > r.bleibtBis + tol || f + Math.min(...sum[1]) - Math.max(...sum[0]) < r.bleibtVon - tol) raus.push([nr, a, 'Kindergeld']); });
    sum[0].forEach((x) => sum[1].forEach((y) => { const t = fest + y - x; if (t < r.bleibtVon - tol || t > r.bleibtBis + tol) raus.push([nr, a, t, r.bleibtVon, r.bleibtBis]); }));
    if (r.bleibt !== null && (r.bleibt < r.bleibtVon - 0.01 || r.bleibt > r.bleibtBis + 0.01)) raus.push([nr, a, 'fester Wert außerhalb']);
    const dm = o[1].h.miete - o[0].h.miete; if (Math.abs(r.bleibtNachMieteVon - r.bleibtVon + dm) > 0.011 || Math.abs(r.bleibtNachMieteBis - r.bleibtBis + dm) > 0.011) raus.push([nr, a, 'nach Miete']);
    const uv = (x) => x.h.uvgOffen; if (uv(o[0]) !== uv(o[1])) { const t = [fest + Math.max(...sum[1]) - Math.min(...sum[0]) + uv(o[1]), fest + Math.min(...sum[1]) - Math.max(...sum[0]) - uv(o[0])]; if (t[0] > r.bleibtBis + tol || t[1] < r.bleibtVon - tol) raus.push([nr, a, 'Unterhaltsvorschuss', t]); }
  }));
  ck('[ww-spanne] Fallbibliothek und Zufallshaushalte × 10 Änderungen: Ausgänge aus den einzelnen Karten liegen in der Spanne', !raus.length && spannen > 1500 && neuNutzbar > 300 && ohne > 100 && gekuerzt > 100, [raus.length, raus.slice(0, 4), { spannen, neuNutzbar, ohne, gekuerzt }]);
  // Benannte Wege: aus den Karten einzeln nachgerechnet; Wohngeld zusätzlich mit der Formel bei fünf gleichen Annahmen zum Einkommen auf beiden Seiten
  const pfF = [], VOM_AMT = /^(ggeld|gsa|hlu|asylblg)$/; let wegeN = 0, formel = 0, ungenau = 0, pfFest = 0;
  const kv = (o, id) => { const k = lage(o)[id], t = k.tx.find((y) => /^schaetz\./.test(y[0])), p = t[1]; return t[0] === 'schaetz.eins' ? [p.a.eur, p.a.eur] : t[0] === 'schaetz.spanne' ? [p.a.eur, p.b.eur] : [0, p.b.eur]; };
  const wgWert = (o, t) => { const s = lage(o).wohngeld.tx.find((y) => y[0] === 'schaetz.spanne'); if (!s) return null; const a = R.rechenwerte(s[1].a), b = R.rechenwerte(s[1].b); if (!a || !b || a.M !== b.M) return null; const y = a.y + (b.y - a.y) * t, n1 = a.h.persons, f = R.wgFormel(n1, a.M, y); return R.wgEnde(n1, f.betrag, a.M, a.h.heute); };
  inps.filter((x, i) => i % 3 === 1).forEach((inp, nr) => [{ miete: (Number(inp.miete) || 0) + 150 }, { lohn: -300 }, { person: 'partnerAus' }, { person: 'partnerEin' }, { person: 'kindAus', alter: 8 }, { person: 'kindEin', alter: 8 }, { person: 'kindEin', alter: 19 }, { unterhalt: 0 }].forEach((a) => {
    const r = w(a, inp); if (!r) return; const f = (...x) => pfF.push([nr, a, ...x]), breit = r.bleibtVon === null || r.bleibtBis - r.bleibtVon > 150; if (!r.unsicher) { pfFest++; if (r.pfade !== null) f('Wege trotz fester Zahl'); return; }
    if (breit !== (r.pfade !== null) && JSON.stringify(r.angaben) !== JSON.stringify(Object.assign({}, inp, { bezug: {} }))) f('breit ohne Wege', r.bleibtVon, r.bleibtBis); if (!r.pfade) return; if (!r.pfade.length) { ungenau++; return; } if (r.pfade.length > 3 || !r.pfade.some((p) => p.genau)) f('Zahl der Wege');
    const o = [R.evaluate(Object.assign({}, inp, { bezug: {} })), R.evaluate(r.angaben)], H = o.map((x) => x.h), nam = r.pfade.map((p) => JSON.stringify([p.vor, p.nach, p.kg, p.uvg])), kgO = ['vorher', 'nachher'].some((s) => { const y = je(r, 'kindergeld')[s]; return y.hi !== y.lo; }), uvO = Math.abs(H[0].uvgOffen - H[1].uvgOffen) > 0.005 || H[1].uvgEst > H[0].uvgEst + 0.005; if (new Set(nam).size !== nam.length) f('Weg doppelt', nam);
    const heuteJa = ['wohngeld', 'kiz', 'ggeld', 'gsa', 'hlu', 'asylblg'].some((id) => je(r, id).vorher.stand === 'ja');
    r.pfade.forEach((p) => {
      if (heuteJa && !p.vor.length) f('heute sicher eine Hilfe, Weg tut, als gäbe es keine', p); if (p.von !== null && r.bleibtVon !== null && (p.von < r.bleibtVon - 0.02 || p.bis > r.bleibtBis + 0.02)) f('Weg außerhalb der Gesamtspanne', p, r.bleibtVon, r.bleibtBis);
      [p.vor, p.nach].forEach((l, i) => { if (l.some((x) => VOM_AMT.test(x)) && l.length > 1) f('Ausschluss', l); l.forEach((id) => { if (!offenK(lage(o[i])[id]) || je(r, id)[i ? 'nachher' : 'vorher'].stand === 'andererWeg') f('Karte gibt es nicht', id); }); });
      if (!p.genau) return; wegeN++; if (p.bis - p.von > 150.01 || p.von > p.bis || Math.abs(p.nachMieteVon - p.von + H[1].miete - H[0].miete) > 0.011) f('Breite', p); if (p.kg || p.uvg || kgO || uvO) return;
      const fest = r.netto.nachher - r.netto.vorher + r.kinder.nachher - r.kinder.vorher, d = [0, 1].map((s) => p.vor.concat(p.nach).filter((x, i, l) => l.indexOf(x) === i).reduce((z1, id) => z1 + (p.nach.includes(id) ? kv(o[1], id)[s] : 0) - (p.vor.includes(id) ? kv(o[0], id)[p.nach.includes(id) ? s : 1 - s] : 0), fest)); d.forEach((x) => { if (x < p.von - 0.02 || x > p.bis + 0.02) f('gleiche Annahme außerhalb', p, x); });
      if (p.vor.join() === 'wohngeld' && p.nach.join() === 'wohngeld') [0, 0.25, 0.5, 0.75, 1].forEach((t) => { const x = wgWert(o[0], t), y = wgWert(o[1], t); if (x === null || y === null) return; formel++; const e = fest + y - x; if (e < p.von - 11 || e > p.bis + 11) f('Formel außerhalb', p, e); });
    });
  }));
  ck('[ww-pfade] benannte Wege: höchstens drei, eng, Ausschlüsse beachtet, gleiche Annahme liegt darin', !pfF.length && wegeN > 800 && formel > 100 && pfFest > 300, [pfF.length, pfF.slice(0, 4), { wegeN, formel, ungenau, pfFest }]);
  if (process.env.WW_ZAHLEN) console.log({ wegeN, formel, ungenau, pfFest }, { spannen, neuNutzbar, ohne, gekuerzt, faelle2, jungN, mieteN, schaetz });
  ck('[ww-moeglich] feste Zahl nur, wenn alle gezählten Karten „ja“ sind; Mittelwert nur als Schätzung', !festMoeglich.length && schaetz > 100, [festMoeglich.length, festMoeglich.slice(0, 4), schaetz]);
  ck('[ww-moeglich] dieselbe Karte vorher und nachher nur möglich: zwei Fälle, beide in der Spanne', !zwei.length && faelle2 > 100, [zwei.length, zwei.slice(0, 4), faelle2]);
  ck('[ww-ab18] Kind ab 18 zieht ein ohne Angabe oder zieht aus: nie sicher, immer mit Hinweis; sonst kein Hinweis', !jungFest.length && jungN > 100, [jungFest.length, jungFest.slice(0, 4), jungN]);
  ck('[ww-miete] Amt zahlt nachher Miete und sie steigt, weniger Personen oder Amt neu: immer Hinweis, nie sicher', !mieteFest.length && mieteN > 300, [mieteFest.length, mieteFest.slice(0, 4), mieteN]);
  ck('[ww-check] Miete + 50 €: Karten und Wege wie im normalen Check', !karten.length, karten);
}
{
  const miete = w({ miete: 800 });
  ck('[ww-faelle] Miete steigt: Wohngeld steigt, nach der Miete bleibt weniger', je(miete, 'wohngeld').diff > 0 && je(miete, 'wohngeld').vorher.stand === 'ja' && je(miete, 'ggeld').vorher.stand === 'andererWeg' && miete.bleibt === je(miete, 'wohngeld').diff && miete.bleibtNachMiete === miete.bleibt - 120, [miete.bleibt, miete.bleibtNachMiete]);
  const weg = w({ lohn: -2000 });
  ck('[ww-faelle] Lohn fällt weg: Grundsicherungsgeld statt Wohngeld, nie zusammengezählt', weg.wechsel && weg.leist.nachher.ids.join() === 'ggeld' && je(weg, 'ggeld').nachher.stand === 'ja' && je(weg, 'wohngeld').nachher.stand === 'andererWeg' && weg.netto.nachher === 0, weg.leist);
  ck('[ww-faelle] Lohn kann nicht unter 0 sinken', JSON.stringify(w({ lohn: -9000 }).leist) === JSON.stringify(weg.leist) && w({ lohn: -9000 }).angaben.brutto === 0);
  const u = w({ unterhalt: 0 }, mit({ unterhaltFehlt: false }));
  ck('[ww-faelle] Unterhalt fällt weg: Unterhaltsvorschuss möglich, 1 € weniger', /ja|vielleicht/.test(je(u, 'uvg').nachher.stand) && je(u, 'uvg').nachher.hi === 299 && u.kinder.nachher - u.kinder.vorher === -1 && u.unsicher && u.bleibt === null && u.hinweise.includes('ww.uvgAntrag'), [je(u, 'uvg'), u.kinder]);
  const k = w({ person: 'kindEin', alter: 0 });
  ck('[ww-faelle] Baby: Kindergeld + 259 €, Kinderzuschlag steigt, Hinweis zum Unterhalt', je(k, 'kindergeld').diff === 259 && je(k, 'kiz').diff > 0 && k.angaben.kids === 2 && k.angaben.kidsU6 === 1 && k.hinweise.includes('ww.unterhaltPruefen') && k.hinweise.includes('ww.baby') && k.bleibt === null, k);
  const k8 = w({ person: 'kindEin', alter: 8 }); ck('[ww-faelle] älteres Kind: kein Hinweis zum Elterngeld', !k8.hinweise.includes('ww.baby'), k8.hinweise);
  const ka = w({ person: 'kindAus', alter: 8 });
  ck('[ww-faelle] Kind zieht aus: kein Kindergeld, kein Kinderzuschlag, Kindergeld zählt im Unterschied mit', je(ka, 'kindergeld').nachher.stand === 'nein' && je(ka, 'kiz').nachher.stand === 'nein' && ka.kinder.nachher === 0 && ka.kinder.vorher === 559 && ka.hinweise.includes('ww.selbstUnterhalt') && !w({ person: 'kindEin', alter: 8 }).hinweise.includes('ww.selbstUnterhalt'));
  ck('[ww-faelle] volljähriges Kind zieht ein; 14 und 12 Jahre richtig eingeordnet', w({ person: 'kindEin', alter: 19 }).angaben.young === 1 && w({ person: 'kindEin', alter: 14 }).angaben.kids14 === 1 && w({ person: 'kindEin', alter: 12 }).angaben.kinder12 === true && w({ person: 'kindEin', alter: 12 }).angaben.kids14 === 0);
  const bb = mit({ kids: 0, baby: 'da', egKinder: 1, kidsAlter: true, unterhalt: '' });
  ck('[ww-faelle] Baby da, bei „Kinder“ nicht mitgezählt: weiteres Kind und Auszug zählen richtig', je(w({ person: 'kindEin', alter: 5 }, bb), 'kindergeld').diff === 259 && je(w({ person: 'kindEin', alter: 9 }, bb), 'kindergeld').diff === 259 && je(w({ person: 'kindAus', alter: 0 }, bb), 'kindergeld').nachher.stand === 'nein');
  const p = w({ person: 'partnerEin', partner: { art: 'lohn', brutto: 2200, wer: 'neu' } });
  ck('[ww-faelle] Partner zieht ein: beide Löhne zählen, Hinweis Steuerklasse', p.angaben.adults === 2 && p.angaben.brutto === 4200 && p.netto.nachher > 3000 && je(p, 'kiz').nachher.stand === 'nein' && p.hinweise.join() === 'ww.steuerklasse', [p.netto, p.hinweise]);
  ck('[ww-faelle] ohne Angabe, wer einzieht: Hinweis zum Unterhaltsvorschuss', w({ person: 'partnerEin' }).hinweise.includes('ww.partnerWer') && w({ person: 'partnerEin' }).netto.nachher === 1500);
  const zurueck = w({ person: 'partnerAus' }, p.angaben);
  ck('[ww-faelle] Partner zieht wieder aus: eigenes Einkommen bleibt übrig (Netto auf 60 € genau, andere Steuerklasse)', zurueck.angaben.adults === 1 && zurueck.angaben.brutto === 2000 && Math.abs(zurueck.netto.nachher - 1500) < 60 && !('art2' in zurueck.angaben), zurueck.netto);
  const r = w({ person: 'partnerAus' }, mit({ adults: 2, art1: 'ohne', art2: 'rente', brutto: 900, brutto2: 900, netto: 800 }));
  ck('[ww-faelle] Partner mit dem einzigen Einkommen zieht aus: kein Einkommen übrig', r.netto.nachher === 0 && r.angaben.brutto === 0, r.netto);
  // Von Hand: Grundsicherung = Bedarf − Einkommen, also gleicht sie die höhere Miete genau aus
  const A = { adults: 1, kids: 0, art1: 'rente', brutto: 500, netto: 445, miete: 500, mietstufe: 3, vermoegen: 0, gebJahr: 1950, heute: 2026.95, bezug: {} }, alt = w({ miete: 700 }, A);
  ck('[ww-summe] Rentner, Miete 500 → 700: Grundsicherung steigt höchstens mit, nach der Miete bleiben 0 bis 200 € weniger', alt.leist.vorher.ids.join() === 'gsa' && alt.unsicher && alt.bleibt === null && alt.bleibtVon === 0 && alt.bleibtBis === 200 && alt.bleibtNachMieteVon === -200 && alt.bleibtNachMieteBis === 0 && je(alt, 'wohngeld').diff === null, [alt.leist, alt.bleibtNachMiete]);
  const paar = w({ person: 'partnerAus' }, Object.assign({}, A, { adults: 2, art2: 'rente', brutto: 1100, brutto2: 800, netto: 980, miete: 600 }));
  ck('[ww-summe] Rentnerpaar, Partner zieht aus: Grundsicherung 630 → 900, Hilfe zum Lebensunterhalt darin enthalten, wegen der Miete nicht sicher', paar.bleibtVon === -442.73 && paar.bleibtBis === -442.73 && paar.bleibt === null && paar.leist.vorher.enthalten.join() === 'hlu' && paar.unsicher && paar.hinweise.includes('ww.mieteGrenze'), [paar.leist, paar.bleibt]);
  const em = w({ miete: 600 }, Object.assign({}, A, { art1: 'ohne', brutto: 0, netto: 0, gebJahr: 1980, emStd: 'unter3', emDauer: 'dauer' }));
  ck('[ww-summe] voll erwerbsgemindert, Miete + 100: nach der Miete höchstens gleich viel', em.bleibtNachMiete === null && em.bleibtNachMieteVon === -100 && em.bleibtNachMieteBis === 0 && em.leist.nachher.ids.join() === 'gsa', [em.leist, em.bleibtNachMiete]);
  // W2 (Nachprüfung 25.12.2026): Bei den Eltern und im Heim rechnet die Grundsicherung nur für die Person selbst, das Kind steckt nicht darin. In der WG gilt § 39 SGB XII.
  const E = { adults: 1, kids: 0, kidsAlter: true, art1: 'ohne', brutto: 0, netto: 0, miete: 200, mietstufe: 3, vermoegen: 0, gebJahr: 1995, emStd: 'unter3', emDauer: 'ja', unterhalt: '', heute: 2026.95, bezug: {} }, wf = [];
  [{ wohnform: 'eltern' }, { wohnform: 'heim' }, { hhAndere: 'wg' }, { hhAndere: 'verwandte' }].forEach((o) => [['kindEin', 0, 'nachher'], ['kindAus', 1, 'vorher']].forEach(([p, kids, s]) => {
    const q = w({ person: p, alter: 8 }, Object.assign({}, E, o, { kids })); if (q.leist[s].enthalten.length || q.leist[s].ok || !q.leist[s].ohneBetrag.includes('hlu') || !q.unsicher || q.bleibt !== null || q.bleibtVon !== null) wf.push([o, p, q.leist[s], q.bleibt]); }));
  ck('[ww-enthalten] Wohnform und Mitbewohner × Kind ein/aus: nie enthalten, keine Summe', !wf.length, wf);
  const pe = w({ person: 'partnerAus' }, Object.assign({}, A, { adults: 2, art2: 'rente', brutto: 1100, brutto2: 800, netto: 980, miete: 600, wohnform: 'eltern' }));
  ck('[ww-enthalten] Rentnerpaar bei den Eltern: Partner steckt nicht in der Grundsicherung', !pe.leist.vorher.enthalten.length && (pe.leist.vorher.ids.length === 0 || !/gsa/.test(pe.leist.vorher.ids.join())) , pe.leist.vorher);
  const ein = w({ person: 'kindEin', alter: 8 }, E), aus = w({ person: 'kindAus', alter: 8 }, Object.assign({}, E, { kids: 1 }));
  ck('[ww-enthalten] eigene Wohnung × Kind ein/aus: enthalten, + 459 € und − 459 €', ein.leist.nachher.enthalten.join() === 'hlu' && ein.bleibt === 459 && aus.leist.vorher.enthalten.join() === 'hlu' && aus.bleibtVon === -459 && aus.bleibtBis === -459 && !ein.unsicher && aus.unsicher && aus.hinweise.includes('ww.mieteGrenze'), [ein.bleibt, aus.bleibt]);
  const k15 = w({ person: 'kindEin', alter: 15 }, E); ck('[ww-enthalten] Kind ab 14 (vielleicht beim Jobcenter): nicht enthalten', !k15.leist.nachher.enthalten.length && k15.unsicher, k15.leist.nachher);
  // W3: höhere Miete beim Amt
  const G = { adults: 1, kids: 0, art1: 'ohne', brutto: 0, netto: 0, miete: 500, mietstufe: 3, vermoegen: 0, gebJahr: 1990, heute: 2026.95, bezug: {} }, hm = 'ww.mieteAngemessen';
  ck('[ww-miete] Miete 500 → 1.500 bei Grundsicherung und Grundsicherungsgeld: Hinweis, unsicher, im schlechtesten Fall etwa 1.000 € weniger', [A, G].every((i) => { const q = w({ miete: 1500 }, i); return q.hinweise.includes(hm) && q.unsicher && q.bleibtNachMiete === null && q.bleibtNachMieteVon <= -1000 && q.bleibtNachMieteVon >= -1010; }), w({ miete: 1500 }, G));
  ck('[ww-miete] Miete sinkt beim Amt oder steigt mit Wohngeld: kein Hinweis, sicher', [w({ miete: 450 }, G), w({ miete: 800 })].every((q) => !q.hinweise.includes(hm) && !q.unsicher), w({ miete: 450 }, G).hinweise);
  const p2 = Object.assign({}, G, { adults: 2, art2: 'ohne', brutto2: 0 });
  ck('[ww-miete] Partner oder Kind zieht aus, Miete bleibt: Hinweis ohne Umzug, unsicher, auch bei kleiner Miete; ist sie nun zu hoch, wird die Spanne breiter', [[p2, { person: 'partnerAus' }], [Object.assign({}, G, { kids: 1, kidsAlter: true }), { person: 'kindAus', alter: 8 }]].every(([i, a]) => { const h = w(a, Object.assign({}, i, { miete: 720 })), t = w(a, i); return [h, t].every((q) => q.hinweise.includes('ww.mieteGrenze') && !q.hinweise.includes(hm) && q.unsicher && q.bleibt === null) && h.bleibtVon < h.bleibtBis && t.bleibtVon === t.bleibtBis; }));
  ck('[ww-miete] jemand zieht ein und die neue Miete ist höher: Hinweis, unsicher', [{ person: 'kindEin', alter: 8, miete: 650 }, { person: 'partnerEin', miete: 650 }].every((a) => { const q = w(a, G); return q.hinweise.includes(hm) && q.unsicher; }));
  ck('[ww-miete] Lohn fällt weg, Amt zahlt neu: Hinweis ohne Umzug, auch unter der Orientierung; Mietstufe unbekannt und Person zieht aus: unsicher', [900, 550].every((m) => { const q = w({ lohn: -4000 }, mit({ kids: 0, unterhalt: '', miete: m, brutto: 4000, netto: 2600 })); return q.hinweise.includes('ww.mieteGrenze') && !q.hinweise.includes(hm) && q.unsicher; }) && w({ person: 'partnerAus' }, Object.assign({}, p2, { mietstufe: '' })).unsicher);
  // Kind ab 18, von Hand: 4.500 € brutto, keine Leistungen zum Leben, nur Kindergeld
  const V = Object.assign({}, G, { art1: 'lohn', brutto: 4500, netto: 2800, gebJahr: 1975 }), v1 = w({ person: 'kindEin', alter: 19 }, V), v2 = w({ person: 'kindAus', alter: 19 }, Object.assign({}, V, { young: 1 })), v3 = w({ person: 'kindEin', alter: 19, ausbildung: true }, V);
  ck('[ww-ab18] Kind 19 zieht ein oder aus: 0 bis 259 € mehr oder weniger; mit Ausbildung sicher 259 €', v1.bleibt === null && v1.bleibtVon === 0 && v1.bleibtBis === 259 && v2.bleibt === null && v2.bleibtVon === -259 && v2.bleibtBis === 0 && v3.bleibt === 259 && !v3.hinweise.includes('ww.kindAb18') && v2.hinweise.includes('ww.kindAuszug18') && !v2.hinweise.includes('ww.kindAb18'), [v1.bleibtVon, v1.bleibtBis, v2.bleibtVon, v2.bleibtBis, v3.bleibt]);
  ck('[ww-ab18] Auszug unter 25: Hinweis zur Zusage vom Jobcenter vor dem Mietvertrag, nicht bei Kindern unter 18', v2.hinweise.includes('ww.auszugU25') && /Zusage vom Jobcenter vor dem Mietvertrag/.test(M.WW_TEXTE['ww.auszugU25']) && !w({ person: 'kindAus', alter: 8 }).hinweise.includes('ww.auszugU25') && /mehr Unterhalt zahlt/.test(M.WW_TEXTE['ww.kindAuszug18']));
  const v4 = w({ person: 'kindEin', alter: 19 }, Object.assign({}, V, { brutto: 2600, netto: 1800, miete: 600 })), v5 = w({ lohn: 100 }, Object.assign({}, V, { young: 1, ausbildungNein: true })), v6 = w({ lohn: 100 }, Object.assign({}, V, { young: 1 }));
  const av = [{ ausbildung: true }, {}].map((x) => w(Object.assign({ person: 'kindAus', alter: 19 }, x), Object.assign({}, V, { young: 1 }))), am = w({ miete: 450 }, Object.assign({}, G, { young: 1 })), az = w({ person: 'kindAus', alter: 19 }, Object.assign({}, V, { young: 1, brutto: 2600, netto: 1800, miete: 600 }));
  ck('[ww-ab18] Auszug nie sicher, auch mit Ausbildung; Obergrenze ohne Verlust beim Kindergeld, Kinderzuschlag fällt weg', av.every((x) => x.unsicher && x.bleibt === null && x.bleibtVon === -259 && x.bleibtBis === 0) && az.unsicher && je(az, 'kiz').nachher.stand === 'nein' && az.bleibtBis - az.bleibtVon >= 259, [av.map((x) => [x.bleibtVon, x.bleibtBis]), az.bleibtVon, az.bleibtBis]);
  ck('[ww-ab18] bestehendes Kind ab 18, nur Miete oder Lohn ändert sich: sicher, kein Hinweis', !am.unsicher && am.bleibt === -50 && !am.hinweise.length && !v6.unsicher && !v6.hinweise.length, [am.bleibt, am.hinweise]);
  ck('[ww-ab18] Kinderzuschlag zählt beim Einzug nur als möglich; Kind schon im Haushalt mit ausdrücklichem „Nein“: unsicher', v4.bleibtVon === 0 && v4.bleibtBis > 259 && je(v4, 'kiz').nachher.hi > 0 && v5.unsicher && v5.hinweise.includes('ww.kindAb18') && v5.bleibtVon === v5.bleibtBis && v6.bleibt === v5.bleibtVon, [v4.bleibtVon, v4.bleibtBis, v5.bleibtVon, v6.bleibt]);
  // Dieselbe Leistung vorher und nachher nur möglich, von Hand: unter 25 bei den Eltern
  const mg = w({ miete: 450 }, Object.assign({}, G, { gebJahr: 2002, wohnform: 'eltern' })), f2 = [mg.wennBewilligt, mg.wennNicht];
  ck('[ww-moeglich] Grundsicherungsgeld nur möglich, Miete sinkt um 50 €: bewilligt 50 € weniger, sonst gleich viel; nach der Miete 0 oder 50 € mehr', mg.bleibt === null && mg.schaetzung === -50 && f2[0].von === -50 && f2[0].bis === -50 && f2[0].nachMieteVon === 0 && f2[1].von === 0 && f2[1].bis === 0 && f2[1].nachMieteBis === 50, [mg.leist, mg.schaetzung, f2]);
  // Benannte Wege, von Hand (Bild vom 25.12.2026): Alleinerziehend, Lohn 1.500 €, Miete 700 → 850 €. Wohngeld 270–380 → 310–440 €, Kinderzuschlag 160 € gleich, Grundsicherungsgeld danach 510 €
  const bp = w({ miete: 850 }, { adults: 1, kids: 1, kidsAlter: true, art1: 'lohn', brutto: 1500, netto: 1200, miete: 700, unterhalt: 300, mietstufe: 4, vermoegen: 0, gebJahr: 1990, heute: 2026.95, bezug: {} }).pfade.map((p) => [p.vor.join('+'), p.nach.join('+'), p.nachMieteVon, p.nachMieteBis, p.kuerzung]);
  ck('[ww-pfade] Miete 700 → 850 €: drei Wege von Hand', JSON.stringify(bp) === JSON.stringify([['wohngeld+kiz', 'wohngeld+kiz', -110, -90, 0], ['wohngeld+kiz', 'ggeld', -180, -70, 150], ['wohngeld+kiz', '', -690, -580, 0]]), bp);
  const gp = w({ miete: 700 }, G).pfade; ck('[ww-pfade] Grundsicherungsgeld, Miete + 200 €: ein Weg, gleich viel, bis zu 200 € weniger bei gekürzter Miete', gp.length === 1 && gp[0].nachMieteVon === 0 && gp[0].nachMieteBis === 0 && gp[0].kuerzung === 200, gp);
  const kp = v1.pfade; ck('[ww-pfade] Kind 19 zieht ein: mit Kindergeld 259 € mehr, ohne gleich viel', kp.length === 2 && kp[0].kg === 'mit' && kp[0].von === 259 && kp[1].kg === 'ohne' && kp[1].bis === 0, kp);
  // Baby ohne Lohn im Haushalt
  ck('[ww-faelle] Baby ohne Lohn: Hinweis nur zum Elterngeld', (() => { const x = w({ person: 'kindEin', alter: 0 }, G).hinweise, y = w({ person: 'kindEin', alter: 0, lohn: 900 }, G).hinweise; return x.includes('ww.babyOhneLohn') && !x.includes('ww.baby') && y.includes('ww.baby') && !/Lohn|Elternzeit/.test(M.WW_TEXTE['ww.babyOhneLohn']); })());
  const offen = w({ person: 'partnerEin' }, A); ck('[ww-summe] Karte ohne Betrag: unsicher, keine Summe', offen.unsicher && offen.bleibt === null && offen.bleibtNachMiete === null && offen.leist.nachher.wert === null && offen.leist.nachher.ohneBetrag.includes('ggeld'), offen.leist);
  const l = { adults: 1, kids: 1, kidsAlter: true, einkommen: [{ art: 'lohn', b: 1500, n: 1200, p: 1 }], miete: 600, vermoegen: 0, mietstufe: 4, heute: 2026.95, bezug: {} }, lp = w({ person: 'partnerEin', partner: { brutto: 1000 } }, l);
  ck('[ww-faelle] Liste der Einkommen: Partner mit Lohn dazu (Netto aus dem Netto-Rechner) und wieder weg', lp.angaben.einkommen.length === 2 && lp.angaben.einkommen[1].p === 2 && lp.angaben.einkommen[1].n > 600 && lp.angaben.einkommen[1].n < 1000 && l.einkommen.length === 1 && w({ person: 'partnerAus' }, lp.angaben).angaben.einkommen.length === 1, lp.angaben.einkommen);
  const neu = w({ lohn: 800 }, mit({ art1: 'ohne', brutto: 0, netto: 0 }));
  ck('[ww-faelle] ohne Lohn: neue Arbeit', neu.angaben.art1 === 'lohn' && neu.netto.nachher > 500, neu.netto);
  ck('[ww-faelle] mehreres zugleich', (() => { const x = w({ person: 'kindEin', alter: 3, miete: 850, lohn: -300 }); return x.angaben.kids === 2 && x.angaben.miete === 850 && x.angaben.brutto === 1700; })());
  ck('[ww-faelle] Haken „bekomme ich schon“: trotzdem mit Beträgen, Angaben unverändert', (() => { const i = mit({ bezug: { wohngeld: true } }), x = w({ miete: 800 }, i); return x.leist.vorher.wert === miete.leist.vorher.wert && i.bezug.wohngeld === true; })());
  ck('[ww-faelle] Unmögliches ergibt null', [w({ person: 'partnerAus' }), w({ person: 'partnerEin' }, mit({ adults: 2 })), w({ person: 'kindAus', alter: 3 }), w({ person: 'kindAus' }), w({ person: 'kindEin', alter: 30 }), w({ person: 'quatsch' }), w({ miete: -5 }), w({ unterhalt: -1 }), w({ lohn: -100 }, mit({ art1: 'ohne', brutto: 0, netto: 0 }))].every((x) => x === null));
  const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'mehrarbeit.js'), 'utf8');
  ck('[ww-faelle] jeder Hinweis hat einen Vorschlagstext', [...src.matchAll(/hin\.push\('([^']+)'\)/g)].every((m) => M.WW_TEXTE[m[1]]));
}
console.log(fails ? fails + ' von ' + n + ' Prüfungen fehlgeschlagen' : '[was-waere-wenn] bestanden: ' + n + ' Prüfungen');
process.exit(fails ? 1 : 0);
