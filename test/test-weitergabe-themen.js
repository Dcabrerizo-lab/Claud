// [wg-themen] Vorschau der Weitergabe „Angaben für Anträge“ (Prüfer-Fund 28.12.2026, Datenschutz): Jede Gesundheitsangabe, die mitgeht, steht vorher als Thema „Gesundheit“ da, egal an welcher Stelle der Akte sie liegt
// (eigene Antwort, aus dem Check vorbereitet, nur im Merker des Checks, „Stimmt nicht mehr“). Ohne den Check geht auch nichts mit, was die Akte über ihn gemerkt hat. Aufenthalt: ohne eigenen Haken nirgends eine Spur.
// Aufruf: node test/test-weitergabe-themen.js
'use strict';
const W = require('../src/weitergabe.js'), A = require('../src/akte.js'), J = JSON.stringify, TAG = '2026-12-28', kopie = (o) => JSON.parse(J(o));
let n = 0, rot = 0; const ck = (t, ok, info) => { n++; if (!ok) { rot++; console.log('FAIL [wg-themen] ' + t + (info === undefined ? '' : ' -> ' + J(info).slice(0, 400))); } };
const LEER = { adults: 1, kids: 0, kidsU6: 0, kids14: 0, young: 0, bezug: {}, plz: '91054', miete: 500 }, P = { name: 'Rosa Beispiel', geb: '04.05.1988', strasse: 'Musterweg 4', ort: '91054 Erlangen' };
const GESUND = { Schwangerschaft: { schwanger: true }, Ernährung: { ernaehrung: true }, 'Behinderung (Grad)': { gdb: '50', bhPerson: 'ich' }, 'Behinderung eines Kindes': { kids: 1, bhPerson: 'minder' }, 'Merkzeichen G': { mzG: true, gdb: '80', bhPerson: 'ich' }, Erwerbsminderung: { emStd: 'unter3' }, Krankengeld: { einkommen: [{ p: 1, art: 'kg', b: 900 }] } };
const AUFENTHALT = { 'Asylbewerberleistungen als Einkommen': { einkommen: [{ p: 1, art: 'asylblg', b: 400 }] } }, SPUR = /schwanger|ernaehrung|behinderung|merkzeichen|erwerbsfaehig|krankengeld/i, ASYL = /asyl/i;
// Wo steht die Angabe? s = Check, gibt die Akte zurück
const neu = (s) => { const a = { v: 1, zaehler: 0, autos: [], vermoegen: {}, personen: [{ rolle: 'ich', jn: {}, vor: 'Rosa', nach: 'Beispiel', geb: '04.05.1988' }] }; A.ausCheck(a, s, P, null, TAG); return a; }, ohneAntwort = (a) => { a.personen.forEach((p) => { p.jn = {}; delete p.einnahmen; delete p.arbeit; }); return a; };
const STELLEN = {
  'aus dem Check vorbereitet': (s) => neu(s), 'nur im Merker des Checks': (s) => ohneAntwort(neu(s)),
  'erst später im Check ergänzt': (s) => { const a = neu(Object.assign({}, LEER, { kids: s.kids || 0 })); A.ausCheck(a, s, P, null, TAG); return ohneAntwort(a); }, 'im Check wieder gestrichen': (s) => { const a = neu(s); A.ausCheck(a, Object.assign({}, LEER, { kids: s.kids || 0 }), P, null, TAG); return a; },
  'mit „Stimmt nicht mehr“ beantwortet': (s) => { const a = ohneAntwort(neu(s)); a.checkStand.fakten.forEach((f) => A.stimmtNicht(a, f)); return a; }, '„Stimmt nicht mehr“, danach im Check gestrichen': (s) => { const a = ohneAntwort(neu(s)); a.checkStand.fakten.forEach((f) => A.stimmtNicht(a, f)); a.checkStand.fakten = []; return a; }
};
const daten = (a, s) => ({ 'lotse.state': J({ s, p: P, e: true }), 'lotse.akte': J(a) }), geben = (a, s, mitCheck) => { const o = W.vorgangBauen(daten(a, s), { state: mitCheck, p: true, akte: true }, { name: 'x', datum: TAG }), p = o && W.pruefen(o); return p && p.daten['lotse.akte']; };
const thema = (a, s) => ((W.vorgangTeile(daten(a, s)).find((x) => x.id === 'akte') || {}).themen || []).map((x) => x.id);
let mit = 0; for (const [wo, bau] of Object.entries(STELLEN)) {
  for (const [was, extra] of Object.entries(GESUND)) { const s = Object.assign({}, LEER, extra), a = bau(s), t = thema(a, s);
    for (const check of [true, false]) { const g = geben(a, s, check); if (!g) { ck(was + ', ' + wo + ': Weitergabe baut', false); continue; } if (SPUR.test(g)) mit++; ck(was + ', ' + wo + (check ? ', mit' : ', ohne') + ' Check: Thema steht da oder die Angabe geht nicht mit', !SPUR.test(g) || t.includes('gesundheit'), [t, (g.match(SPUR) || [])[0]]); if (!check) ck(was + ', ' + wo + ': ohne Check kein Merker aus dem Check', !/checkStand|checkNeu|dochNicht|fuerKind|faktWert|quelleNachweis/.test(g)); ck(was + ', ' + wo + ': „Stimmt nicht mehr“ bleibt auf dem Gerät', !/dochNicht|faktWert/.test(g)); ck(was + ', ' + wo + ': kein falsches „weggelassen“', !/weggelassen/.test(g)); } }
  for (const [was, extra] of Object.entries(AUFENTHALT)) { const s = Object.assign({}, LEER, extra), a = bau(s); for (const check of [true, false]) { const g = geben(a, s, check); ck(was + ', ' + wo + (check ? ', mit' : ', ohne') + ' Check: ohne eigenen Haken keine Spur', !ASYL.test(g), (g.match(ASYL) || [])[0]); } }
}
ck('Vorbedingung: Gesundheitsangaben gingen in vielen Lagen wirklich mit', mit > 20, mit);
{ const a = neu(LEER); ck('Gegenprobe: ohne Gesundheitsangabe kein Thema Gesundheit', !thema(a, LEER).includes('gesundheit'), thema(a, LEER)); }
// Empfänger ohne den Check: öffnet, fragt nach und stürzt nicht ab
{ const s = Object.assign({}, LEER, GESUND.Schwangerschaft), b = JSON.parse(geben(neu(s), s, false)); let ok = true; try { A.faktenOffen(b, TAG); A.checkHinweise(b, 'person', TAG); A.fehlende(b, TAG); A.ausCheck(b, LEER, P, null, TAG); A.ausCheck(b, Object.assign({}, LEER, { einkommen: [{ p: 1, art: 'rente', b: 300 }] }), P, null, TAG); } catch (e) { ok = e.stack; } ck('Empfänger ohne Check: kein Absturz', ok === true, ok); const c = kopie(b); c.personen[0].einnahmen = ['Keine']; ck('… eigener Check dort: fehlende Rente hält an', A.fehlende(c, TAG).some((x) => x.fakt === 'ein|Renten|1|ja')); }
console.log(rot ? rot + ' von ' + n + ' Prüfungen rot (wg-themen)' : 'OK [wg-themen] ' + n + ' Prüfungen'); process.exit(rot ? 1 : 0);
