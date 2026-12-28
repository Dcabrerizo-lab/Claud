// „Formular ansehen“ (src/formular-ansicht.js), Marke [formular-ansicht]: Jede markierte Stelle gehört zur richtigen Frage der richtigen Person.
// Unabhängige Probe: Nur diese eine Frage mit einem auffälligen Wert beantworten. Wo der Wert im Formular auftaucht, muss die Marke dieser Frage stehen, und nirgends die einer anderen.
// NUR=wbs  ZEIGE=1
'use strict';
const path = require('path'), R = path.join(__dirname, '..'), src = (n) => require(path.join(R, 'src', n));
global.Akte = src('akte.js'); global.Gleich = src('gleich.js'); global.FragenVerzeichnis = src('fragen/verzeichnis.js'); global.FragenGemeinsam = src('fragen/gemeinsam.js');
const H = require('../tools/ausfuell-haushalte.js'), V = global.FragenVerzeichnis, FP = src('formulare-paket.js'), FA = src('formular-ansicht.js'), nur = (process.env.NUR || '').split(',').filter(Boolean);
let n = 0, rot = 0; const ck = (t, ok, info) => { n++; if (!ok) { rot++; console.log('FAIL [formular-ansicht] ' + t + (info === undefined ? '' : ' -> ' + JSON.stringify(info).slice(0, 600))); } return ok; };
const hilfs = ['kindergeld', 'unterhaltsvorschuss'].map((x) => V.tabelle(src('fragen/' + x + '.js'))), kopie = (o) => JSON.parse(JSON.stringify(o));
// Felder der Fassung als erfundene Seite: jedes Feld eine eigene Stelle
const FASSUNG = { KG1: 'kindergeld', KG1ANK: 'kindergeld', KIZ1: 'kinderzuschlag', KIZ1ANA: 'kinderzuschlag', KIZ1ANK: 'kinderzuschlag', 'WBS-BY': 'wbs', 'WBS-BE': 'wbs', 'WBS-BB': 'wbs', 'WBS-BW': 'wbs', 'EG-BUND': 'elterngeld', UVG: 'uvg', BAF1: 'bafoeg', BAF3: 'bafoeg' };
function felder(v) { const m = FASSUNG[v]; if (!m) return null; const l = m === 'wbs' ? src('wbs-felder.js').FASSUNGEN : src(m + '-antrag.js').FASSUNGEN, f = l.find((x) => x.art === v.replace(/^WBS-/, '') || x.art === v); return f ? Object.assign({}, f.kopf, f.felder) : null; }
function widgets(F) { const l = []; let i = 0; const dazu = (name, aus) => { if (!l.some((w) => w.name === name && w.aus === aus)) l.push({ name, aus, seite: 1 + Math.floor(i / 50), x: 0.1, y: (i++ % 50) / 50, b: 0.2, h: 0.01 }); }; Object.values(F).forEach((z) => { if (z && z.teile) z.felder.forEach((x) => dazu(x, '')); else if (Array.isArray(z)) dazu(z[0], z[1]); else dazu(z, ''); }); return l; }
const TAB = { kindergeld: ['BY'], kinderzuschlag: ['BY'], wbs: ['BY', 'BE', 'BB', 'BW'], elterngeld: ['NI'], unterhaltsvorschuss: ['NI'], bafoeg: ['NI'] };
const PROBE = { text: ['Qwxa', 'Qwxb'], datum: ['17.03.1987', '18.03.2019'] }; let proben = 0;
for (const [name, faelle] of Object.entries(TAB)) for (const land of faelle) {
  if (nur.length && !nur.includes(name)) continue; const T0 = src('fragen/' + name + '.js'), T = V.tabelle(T0), r = { T, N: V.fuer(T0), tabellen: hilfs }; let hier = 0, marken = 0;
  for (const art of ['einfach', 'voll']) for (const luecke of [['vor', 'staat'], ['geb', 'nach'], ['geburtsort', 'familienstand', 'beziehung'], []]) {
    const a = global.Akte.kennungen(H.HAUSHALT[art]()); a.personen.forEach((p) => luecke.forEach((f) => { delete p[f]; })); if (name === 'bafoeg') a.personen[0].baf = { will: 'bafoeg' };
    const e = { a, privat: H.privat(a), tag: H.TAG, land, form: '' };
    FP.offen(r, e).filter((x) => /^(status|antrag)$/.test(x.id)).forEach((x) => { const q = FP.frage(T, x, hilfs), w = (typeof q.wahl === 'function' ? q.wahl(FP.kontext(e, x)) : q.wahl || [['ja']]).map((y) => y[0]); FP.antworten(r, e, x, w.find((y) => /^(beantragen|ja)$/.test(y)) || w[0]); }); // für wen beantragt wird
    const t = FP.rechnen(Object.assign({ e, genau: true, laeufe: 1 }, r)); if (t.gesperrt || t.keinKind) continue;
    const id = (x) => JSON.stringify([x.id, x.person, x.wer, x.bereich, x.elternteil, x.nr, x.bei, x.teil]), offen = FP.offen(r, e);
    for (const f of t.formulare) {
      const F = felder(f.x.vordruck.replace(/^UVG.*/, 'UVG')); if (!F) continue; const W = widgets(F), voll = f.liste.map(FP.feldVon), l = FA.plan({ key: f.key, offen: t.offen, voll, felder: F, widgets: W, frage: (x) => ({ key: id(x), text: id(x) }), hand: [{ k: 'unterschrift', text: 'Unterschrift' }] }), wo = name + ' ' + land + ' ' + art + ' ' + luecke + ' ' + f.key;
      marken += l.filter((x) => x.stellen.length).length; ck(wo + ': jede offene Frage steht einmal da', l.filter((x) => x.art === 'frage').length === new Set(t.offen.map((y) => id(y.x))).size); const nrn = l.filter((x) => x.nr && !x.mit).map((x) => x.nr); ck(wo + ': Nummern 1, 2, 3 … in Leserichtung', nrn.every((x, i) => x === i + 1), nrn);
      const alle = l.flatMap((x) => x.stellen); ck(wo + ': keine Stelle doppelt vergeben', new Set(alle).size === alle.length); ck(wo + ': nichts markiert, was schon eingetragen ist', !l.some((x) => x.felder.some((k) => voll.includes(k))));
      for (const x of offen) { const q = FP.frage(T, x, hilfs), werte = q && q.setz && PROBE[q.art]; if (!werte) continue;
        for (const w of werte) { const e2 = Object.assign({}, e, { a: kopie(e.a), privat: kopie(e.privat) }); let E = null; try { FP.antworten(r, e2, x, w); if (FP.offen(r, e2).some((y) => /widerspruch|sperre/.test(y.grund || ''))) continue; E = FP.eintraege(r, e2)[f.key]; } catch (_) { continue; } if (!E) continue;
          const treffer = Object.keys(E.feld).filter((k) => !voll.includes(k) && String(E.feld[k]).includes(w)), mein = l.find((y) => y.key === id(x)), ort = (mein.mit || mein).stellen; if (!treffer.length) continue; proben++; hier++;
          for (const k of treffer) { const z = F[k], nm = z && (z.teile ? z.felder[0] : Array.isArray(z) ? z[0] : z), s = W.find((y) => y.name === nm); if (!s) continue; const besitzer = l.find((y) => y.stellen.includes(s)); ck(wo + ': Stelle von ' + id(x) + ' (' + k + ') trägt die Nummer dieser Frage', ort.includes(s), besitzer && besitzer.key); } } }
    }
  }
  if (process.env.ZEIGE) console.log(name, land, hier + ' Proben', marken + ' Marken'); ck(name + ' ' + land + ': es gibt Marken und Proben', marken > 0 && (hier > 0 || name === 'unterhaltsvorschuss'), [marken, hier]);
}
console.log(rot ? rot + ' von ' + n + ' Prüfungen FEHLGESCHLAGEN (formular-ansicht)' : 'Formular ansehen: alle ' + n + ' Prüfungen bestanden (' + proben + ' Proben)'); process.exit(rot ? 1 : 0);
