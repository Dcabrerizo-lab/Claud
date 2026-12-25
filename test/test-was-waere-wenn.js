// „Was wäre, wenn …?“ (src/mehrarbeit.js wasWaereWenn): Lohn, Miete, Unterhalt, Person zieht ein oder aus.
//  [ww-gleich]  ohne Änderung kein Unterschied; bei mehr Lohn dasselbe wie „Lohnt sich mehr Arbeit?“ (rechne)
//  [ww-check]   vorher und nachher sind die Karten des normalen Checks, Wege wie im Check, die Angaben selbst bleiben unverändert
//  [ww-faelle]  einzelne Fälle, auch mit Liste der Einkommen; unmögliche Änderungen ergeben null
'use strict';
const fs = require('fs'), path = require('path');
const R = require('../src/rules.js'), M = require('../src/mehrarbeit.js');
let n = 0, fails = 0;
const ck = (name, c, x) => { n++; if (!c) { fails++; console.log('FAIL', name, x === undefined ? '' : JSON.stringify(x).slice(0, 700)); } };
const B = { adults: 1, kids: 1, kidsU6: 0, kids14: 0, kidsAlter: true, young: 0, art1: 'lohn', brutto: 2000, netto: 1500, miete: 680, vermoegen: 0, mietstufe: 4, heute: 2026.95, unterhalt: 300, bezug: {} };
const mit = (o) => Object.assign({}, B, o), w = (a, inp) => M.wasWaereWenn(inp || B, a, R), je = (r, id) => r.je.find((x) => x.id === id);
{
  const D = path.join(__dirname, 'fallbibliothek'), laut = [], anders = [], karten = []; let faelle = 0, lohn = 0;
  fs.readdirSync(D).filter((f) => /^faelle.*\.json$/.test(f)).forEach((f) => JSON.parse(fs.readFileSync(path.join(D, f), 'utf8')).faelle.forEach((x) => {
    if (!x.eingaben) return; const inp = Object.assign({ heute: x.rechentag || 2026.95 }, x.eingaben, { bezug: {} }), roh = JSON.stringify(inp); faelle++;
    const r = w({}, inp); if (r.bleibt || r.wechsel || r.je.some((y) => y.geaendert)) laut.push(x.id);
    const m = w({ miete: (Number(inp.miete) || 0) + 50 }, inp), o = R.evaluate(Object.assign({}, inp, { miete: (Number(inp.miete) || 0) + 50 }));
    if (JSON.stringify(m.wege.nachher) !== JSON.stringify(o.wege) || o.results.some((k) => { const z = je(m, k.id).nachher; return z.stand !== 'andererWeg' && z.stand !== 'fehlt' && z.stand !== k.level; })) karten.push(x.id);
    const p = M.rechne(inp, R, [200]);
    if (p) { lohn++; const q = w({ lohn: 200 }, inp), z = p.zeilen[0]; if (Math.abs(q.netto.nachher - q.netto.vorher - z.nettoPlus) > 0.011 || Math.abs(q.leist.nachher.wert - q.leist.vorher.wert - z.leistPlus) > 0.011 || q.wechsel !== z.wechsel) anders.push([x.id, z.leistPlus, q.leist]); }
    if (JSON.stringify(inp) !== roh) anders.push([x.id, 'Angaben verändert']);
  }));
  ck('[ww-gleich] ohne Änderung kein Unterschied (Fallbibliothek)', faelle > 400 && !laut.length, laut);
  ck('[ww-gleich] mehr Lohn: dieselben Werte wie „Lohnt sich mehr Arbeit?“', lohn > 100 && !anders.length, [lohn, anders.slice(0, 3)]);
  ck('[ww-check] Miete + 50 €: Karten und Wege wie im normalen Check', !karten.length, karten);
}
{
  const miete = w({ miete: 800 });
  ck('[ww-faelle] Miete steigt: Wohngeld steigt, nach der Miete bleibt weniger', je(miete, 'wohngeld').diff > 0 && je(miete, 'wohngeld').vorher.stand === 'ja' && je(miete, 'ggeld').vorher.stand === 'andererWeg' && miete.bleibt === je(miete, 'wohngeld').diff && miete.bleibtNachMiete === miete.bleibt - 120, [miete.bleibt, miete.bleibtNachMiete]);
  const weg = w({ lohn: -2000 });
  ck('[ww-faelle] Lohn fällt weg: Grundsicherungsgeld statt Wohngeld, nie zusammengezählt', weg.wechsel && weg.leist.nachher.ids.join() === 'ggeld' && je(weg, 'ggeld').nachher.stand === 'ja' && je(weg, 'wohngeld').nachher.stand === 'andererWeg' && weg.netto.nachher === 0, weg.leist);
  ck('[ww-faelle] Lohn kann nicht unter 0 sinken', JSON.stringify(w({ lohn: -9000 }).leist) === JSON.stringify(weg.leist) && w({ lohn: -9000 }).angaben.brutto === 0);
  const u = w({ unterhalt: 0 }, mit({ unterhaltFehlt: false }));
  ck('[ww-faelle] Unterhalt fällt weg: Unterhaltsvorschuss möglich, 1 € weniger', /ja|vielleicht/.test(je(u, 'uvg').nachher.stand) && je(u, 'uvg').nachher.hi === 299 && u.kinder.nachher - u.kinder.vorher === -1, [je(u, 'uvg'), u.kinder]);
  const k = w({ person: 'kindEin', alter: 0 });
  ck('[ww-faelle] Baby: Kindergeld + 259 €, Kinderzuschlag steigt, Hinweis zum Unterhalt', je(k, 'kindergeld').diff === 259 && je(k, 'kiz').diff > 0 && k.angaben.kids === 2 && k.angaben.kidsU6 === 1 && k.hinweise.includes('ww.unterhaltPruefen') && k.bleibt === k.leist.nachher.wert - k.leist.vorher.wert + 259, k);
  const ka = w({ person: 'kindAus', alter: 8 });
  ck('[ww-faelle] Kind zieht aus: kein Kindergeld, kein Kinderzuschlag, Kindergeld zählt im Unterschied mit', je(ka, 'kindergeld').nachher.stand === 'nein' && je(ka, 'kiz').nachher.stand === 'nein' && ka.kinder.nachher === 0 && ka.kinder.vorher === 559);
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
