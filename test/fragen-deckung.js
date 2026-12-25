// Dauertest „Stimmt alles?“ (Prüferfund 25.12.2026): Ändert eine gespeicherte Angabe den Vordruck, das Blatt oder den Brief, muss sich auch die Übersicht ändern. Sonst ginge etwas ungesehen in den Antrag.
// deckung({ F, A, V, w, T, andere, start, tag, land, form }) → Liste der Angaben, die im Antrag stehen, aber nicht in der Übersicht
'use strict';
const { zufall } = require('./fragen-lauf.js'), kopie = (x) => JSON.parse(JSON.stringify(x)), wert = (v, k) => (typeof v === 'function' ? v(k) : v);
// Merker der Rechenteile (für wen und für welche Wohnung bestätigt) sind keine Angaben
const MERKER = /^(stand|standFuer|wohnung|vermoegenN|fuer|bez|fam|seit|id|rolle|stamm)$|Stand$|Fuer$/;
function antwort(q, k, z) {
  if (q.zufall) return q.zufall(k, z); if (q.art === 'jn') return z.aus(['ja', 'nein']); if (q.art === 'wahl' || q.art === 'person') { const l = wert(q.wahl, k); return l && l.length ? z.aus(l)[0] : undefined; }
  if (q.art === 'mehr') { const l = (wert(q.wahl, k) || []).map((y) => y[0]), o = l.filter((y) => !/^(keine|offen|unbekannt)$/i.test(y)); return l.includes('Keine') && z() < 0.4 ? ['Keine'] : [z.aus(o.length ? o : l)]; }
  if (q.art === 'datum') return '0' + z.zahl(1, 9) + '.0' + z.zahl(1, 9) + '.' + z.zahl(2015, 2026); if (q.art === 'monat') return '0' + z.zahl(1, 9) + '.2027'; if (q.art === 'betrag') return z.zahl(10, 2500) + ',50'; if (q.art === 'zahl') return String(z.zahl(1, 9)); if (q.art === 'stand') return true;
  if (q.art === 'liste') { const e = {}; Object.keys(q.felder).forEach((f) => { const kk = Object.assign({}, k, { eintrag: e }); if (!q.felder[f].wenn || q.felder[f].wenn(kk)) e[f] = antwort(q.felder[f], kk, z); }); return [e]; } return 'Text' + z.zahl(1, 999);
}
function deckung(o) {
  const { F, A, V, w, T } = o, z = zufall(o.start * 131), p = (rolle, vor, geb) => ({ rolle, jn: {}, vor, nach: 'Beispiel', geb }), funde = [], form = o.form || '';
  const a = A.kennungen({ v: 1, zaehler: 0, autos: [], vermoegen: {}, gesehen: { haushalt: '-' }, personen: [Object.assign(p('ich', 'Mira', '04.05.1990'), { str: 'Musterweg', nr: '4', plz: '91054', ort: 'Musterstadt', tel: '0911 4711', geburtsort: 'Lima', geburtsland: 'Peru', staat: 'peruanisch', kasse: 'Musterkasse', geburtsname: 'Altname' })].concat(z() < 0.5 ? [p('partner', 'Ayşe', '01.02.1988')] : [], [p('kind', 'Leo', '14.03.2018')]) });
  const ctx = { akte: a, antraege: [T], tabellen: o.andere || [], tag: () => o.tag, land: () => o.land || '', form: () => form, vorgang: () => 'A', privat: null, pdf: {} }; F.oeffnen(w, ctx); const name = (i) => (a.personen[i] || {}).vor || '';
  for (const t of (o.andere || []).filter((y) => y !== T && z() < 0.3).concat(T)) for (let s = 0; s < 300; s++) { const l = F.offen(t).filter((e) => !e.x.weiter && e.q && e.q.setz && e.x.id !== 'kind'); if (!l.length) break; const e = l[0], k = { a, privat: { personen: {} }, tag: o.tag, land: o.land || '', form, i: e.x.person == null ? null : e.x.person, p: e.x.person == null ? null : a.personen[e.x.person], x: e.x, name: name(e.x.person), namen: name }, v = antwort(e.q, k, z); if (v !== undefined) e.q.setz(k, v); }
  const N = V.fuer(T), e = (x) => ({ a: x, privat: { personen: {} }, tag: o.tag, land: o.land || '', form }), druck = (x) => { try { return JSON.stringify([N.formulare(e(x)).map((f) => [f.vordruck, f.person, f.vordruck ? N.eintraege(e(x), f) : 0]), N.schreiben(e(x)), N.blatt(e(x))]); } catch (_) { return ''; } };
  F.oeffnen(w, ctx); const sicht = (x) => { const alt = kopie(a); Object.keys(a).forEach((f) => delete a[f]); Object.assign(a, x); try { return JSON.stringify(F.uebersicht(T)); } finally { Object.keys(a).forEach((f) => delete a[f]); Object.assign(a, alt); } }, d0 = druck(a), s0 = sicht(kopie(a)); if (!d0) return ['Rechenteil bricht ab'];
  const blaetter = (y, weg) => Object.keys(y).reduce((l, f) => (y[f] && typeof y[f] === 'object' ? l.concat(blaetter(y[f], weg.concat(f))) : MERKER.test(f) ? l : l.concat([weg.concat(f)])), []);
  for (const weg of blaetter(a, []).filter((x) => !/^(gefragt|gesehen|zaehler|v|fragenEntwurf|personenStand|familienstandPruefen)$/.test(x[0]))) {
    const alt = weg.reduce((x, f) => x[f], a); for (const neu of [alt === 'ja' ? 'nein' : alt === 'nein' ? 'ja' : typeof alt === 'string' && !/^\d/.test(alt) ? alt + 'x' : undefined, undefined]) { const x = kopie(a), y = weg.slice(0, -1).reduce((q, f) => q[f], x), f = weg[weg.length - 1]; if (neu === undefined) delete y[f]; else y[f] = neu; const d = druck(x); if (!d || d === d0) continue; if (sicht(x) === s0) { funde.push(weg.join('.') + ' = ' + JSON.stringify(alt)); } break; }
  }
  return funde;
}
module.exports = { deckung };
