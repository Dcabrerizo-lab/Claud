// Haushaltsakte → Check (src/akte-check.js). Auftrag: „Finde Fehler“.
//  [akte-check-rund]     hin und zurück über Fallbibliothek und Zufallshaushalte: Check → Akte → Check ergibt keinen Unterschied; aus leerem Check entsteht derselbe Haushalt und dieselbe Rechnung
//  [akte-check-einzeln]  genau eine Änderung in der Akte: genau ein Unterschied, nichts still überschrieben, übernommen nur nach Antwort
//  [akte-check-verwechselt] brutto/netto, warm/kalt, einmalig/jährlich, Kind außerhalb, Mitbewohner, alte Wohnung, Vorbelegtes: nie als sicher
//  [akte-check-zeit]     neuere Angabe erkennbar, Entscheidung gilt nur für genau diese Werte
'use strict';
const fs = require('fs'), path = require('path'), R = require('../src/rules.js'), A = require('../src/akte.js'), C = require('../src/akte-check.js'), WG = require('../src/wohngeld-antrag.js');
let n = 0, rot = 0; const ck = (t, ok, info) => { n++; if (!ok) { rot++; console.log('FAIL ' + t + (info === undefined ? '' : ' -> ' + JSON.stringify(info).slice(0, 700))); } };
const TAG = '2026-12-25', kopie = (x) => JSON.parse(JSON.stringify(x)), de = (x) => x.toFixed(2).replace('.', ',');
let saat = 7; const z = () => { saat = (saat * 16807) % 2147483647; return saat / 2147483647; }, zw = (a, b) => a + Math.floor(z() * (b - a + 1)), aus = (l) => l[zw(0, l.length - 1)];
const geb = (alter) => '15.06.' + (2026 - alter);
const NAME = { lohn: 'Lohn', rente: 'Rente', selbst: 'Selbständige Arbeit', alg: 'Arbeitslosengeld', eg: 'Elterngeld', unt: 'Unterhalt' }, BR = /^(lohn|rente|selbst)$/;
// Angaben wie in der App (lotse.state) aus den Eingaben der Fallbibliothek
function roh(i) {
  const s = { adults: i.adults === 2 ? 2 : 1, kids: i.kids | 0, kidsU6: i.kidsU6 | 0, kids14: i.kids14 | 0, young: i.young | 0, kinder12: !!i.kinder12 || (i.kids14 | 0) > 0, kidsAlter: !!i.kidsAlter, gebJahr: i.gebJahr || '', miete: i.miete === undefined ? '' : i.miete, unterhalt: i.unterhalt || '', schwanger: !!i.schwanger, warmwasser: false, bezug: {}, plz: '91054' };
  const l = Array.isArray(i.einkommen) ? i.einkommen : [{ art: i.art1 || 'lohn', b: (Number(i.brutto) || 0) - (s.adults === 2 ? Number(i.brutto2) || 0 : 0), p: 1 }].concat(s.adults === 2 ? [{ art: i.art2 || 'lohn', b: Number(i.brutto2) || 0, p: 2 }] : []);
  [1, 2].forEach((p) => { if (p > s.adults) return; const e = l.filter((x) => (Number(x.p) === 2 ? 2 : 1) === p && Number(x.b) > 0)[0]; const art = e && NAME[e.art] ? e.art : 'ohne'; s['ek' + p + 'Art'] = art; s['ek' + p + 'Brutto'] = BR.test(art) ? Number(e.b) : ''; s['ek' + p + 'Netto'] = art !== 'ohne' && !BR.test(art) ? Number(e.b) : ''; });
  return s;
}
// Die Person beantwortet die Fragen der Anträge genau so, wie es im Check steht
function akteAus(s, wie) {
  const a = A.leer(), h = R.haushaltZahlen(s); A.ausCheck(a, s, { geb: s.gebJahr ? '01.03.' + s.gebJahr : '' }, null, TAG);
  a.personen = a.personen.filter((p) => p.rolle !== 'kind'); const k12 = s.kinder12 && !h.kids14;
  const al = [].concat(Array(h.kidsU6).fill(3), Array(h.kids14).fill(15), Array(Math.max(0, h.kids - h.kidsU6 - h.kids14)).fill(8).map((x, i) => (k12 && !i ? 12 : x)), Array(h.young).fill(19));
  al.forEach((x) => a.personen.push({ rolle: 'kind', geb: geb(x), jn: x >= 18 ? { schueler: 'ja' } : {}, bruttoKeine: true })); A.kennungen(a);
  Object.assign(a.personen[0], { str: 'Musterweg', nr: '4', plz: s.plz || '91054', ort: 'Musterstadt' }); a.gefragt = { wg: [{ id: 'anschrift' }, { id: 'wohnen' }, { id: 'warmwasser' }] };
  a.personen.forEach((p, i) => { if (p.rolle === 'kind') return; p.jn.schwanger = s.schwanger && !i ? 'ja' : 'nein'; a.gefragt.wg.push({ id: 'schwanger', person: p.id }); const e = 'ek' + (i + 1), art = s[e + 'Art']; if (art === 'ohne' || !art) p.bruttoKeine = true; else p.brutto = [{ art: NAME[art], betrag: de(Number(BR.test(art) ? s[e + 'Brutto'] : s[e + 'Netto'])), turnus: 'monat', kosten: art === 'selbst' ? 'nach' : undefined }]; });
  const kind = a.personen.find((p) => p.rolle === 'kind'); if (kind && Number(s.unterhalt) > 0) { kind.brutto = [{ art: 'Unterhalt', betrag: de(Number(s.unterhalt)), turnus: 'monat' }]; delete kind.bruttoKeine; }
  a.wohnen = s.wohnart === 'eigentum' ? 'eigentum' : 'miete'; a.warmwasser = s.warmwasser ? 'dezentral' : 'zentral'; const m = Number(s.miete);
  if (a.wohnen === 'miete' && m > 0) {
    if (wie === 'wg') { a.wg = { schonDa: 'ja', gesamtmiete: de(m), enthalten: { heizung: { da: 'ja', ohne: true }, warmwasser: { da: 'nein' }, strom: { da: 'nein' }, garage: { da: 'nein' }, service: { da: 'nein' } } }; a.wg.wohnung = WG.wohnungJetzt(a); }
    else if (wie === 'eins') { a.pauschal = 'ja'; a.pauschalmiete = de(m); } else { a.pauschal = 'nein'; a.grundmiete = de(m * 0.7); a.nebenkosten = de(m * 0.2); a.heizkosten = de(m - Number((m * 0.7).toFixed(2)) - Number((m * 0.2).toFixed(2))); a.sonstigeKosten = 'nein'; }
  }
  a.wohnungFuer = A.wohnort(a); A.bestaetige(a, 'haushalt', TAG); return a;
}
const rechne = (s) => { const e = (p) => ({ art: s['ek' + p + 'Art'] || 'ohne', b: Number(BR.test(s['ek' + p + 'Art']) ? s['ek' + p + 'Brutto'] : s['ek' + p + 'Netto']) || 0, p }); return JSON.stringify(R.evaluate({ adults: s.adults, kids: s.kids, kidsU6: s.kidsU6, kids14: s.kids14, kidsAlter: true, young: s.young, kinder12: !!s.kinder12, gebJahr: s.gebJahr, miete: s.miete, mietstufe: '3', unterhalt: s.unterhalt, schwanger: !!s.schwanger, warmwasser: !!s.warmwasser, wohnart: s.wohnart || '', vermoegen: 0, bezug: {}, heute: 2026.95, einkommen: s.adults === 2 ? [e(1), e(2)] : [e(1)] }).results.map((r) => [r.id, r.level, r.tx])); };

// ---------- hin und zurück ----------
const lib = []; fs.readdirSync(path.join(__dirname, 'fallbibliothek')).filter((f) => /^faelle.*\.json$/.test(f)).forEach((f) => JSON.parse(fs.readFileSync(path.join(__dirname, 'fallbibliothek', f), 'utf8')).faelle.forEach((x) => { if (x.eingaben) lib.push(roh(x.eingaben)); }));
const zufall = () => { const k = z() < 0.4 ? 0 : zw(1, 4), u6 = zw(0, k), k14 = zw(0, k - u6), ad = zw(1, 2), s = { adults: ad, kids: k, kidsU6: u6, kids14: k14, kidsAlter: true, young: z() < 0.2 ? 1 : 0, kinder12: k14 > 0 || (k > u6 + k14 && z() < 0.5), gebJahr: zw(1950, 2004), miete: zw(200, 1400) + aus([0, 0.5, 0.37]), unterhalt: k && z() < 0.4 ? zw(50, 400) : '', schwanger: z() < 0.1, warmwasser: z() < 0.3, wohnart: z() < 0.1 ? 'eigentum' : '', bezug: {}, plz: '91054' };
  for (let p = 1; p <= ad; p++) { const art = aus(['lohn', 'rente', 'selbst', 'alg', 'eg', 'unt', 'ohne']), b = zw(100, 3500) + aus([0, 0.25]); s['ek' + p + 'Art'] = art; s['ek' + p + 'Brutto'] = BR.test(art) ? b : ''; s['ek' + p + 'Netto'] = art !== 'ohne' && !BR.test(art) ? b : ''; } return s; };
const alle = lib.concat(Array.from({ length: 1500 }, zufall)), W = ['drei', 'eins', 'wg'], laut = [], anders = [], rechnung = [], geaendert = []; let gefuellt = 0, gerechnet = 0;
alle.forEach((s, i) => {
  const a = akteAus(s, W[i % 3]), a0 = JSON.stringify(a), s0 = JSON.stringify(s), d = C.unterschiede(s, a, TAG).filter((x) => x.art !== 'leer'); if (d.length) laut.push([i, d.map((x) => [x.feld, x.imCheck, x.inAkte, x.grund])]);
  const l = C.unterschiede({}, a, TAG, { begonnen: false }), r = C.anwenden({}, l), c = r.check; gefuellt += r.gefuellt.length; if (l.some((x) => x.art !== 'leer') || r.offen.length) anders.push([i, l.filter((x) => x.art !== 'leer')]);
  const h = R.haushaltZahlen(s), h2 = R.haushaltZahlen(c); if (JSON.stringify([h.erw, h.kids, h.kidsU6, h.kids14, h.young]) !== JSON.stringify([h2.erw, h2.kids, h2.kidsU6, h2.kids14, h2.young])) anders.push([i, h, h2]);
  if (s.miete !== '' && s.gebJahr && s.kids + s.young === h.kids + h.young) { gerechnet++; const c2 = Object.assign({}, c, { miete: s.wohnart === 'eigentum' || !(Number(s.miete) > 0) ? s.miete : c.miete }), s2 = Object.assign({}, s, { kids: h.kids, kidsU6: h.kidsU6, kids14: h.kids14 }); if (rechne(s2) !== rechne(c2)) rechnung.push([i, s2, c2]); }
  if (JSON.stringify(a) !== a0 || JSON.stringify(s) !== s0) geaendert.push(i);
});
ck('[akte-check-rund] Fallbibliothek und 1.500 Zufallshaushalte: gleiche Antworten ergeben keinen Unterschied', alle.length > 1900 && !laut.length, [laut.length, laut.slice(0, 3)]);
ck('[akte-check-rund] leerer Check wird ganz aus der Akte gefüllt, gleicher Haushalt', !anders.length && gefuellt > 10000, [anders.length, anders.slice(0, 3), gefuellt]);
ck('[akte-check-rund] gleiche Karten und Beträge nach dem Weg über die Akte', !rechnung.length && gerechnet > 1500, [rechnung.length, rechnung.slice(0, 1), gerechnet]);
ck('[akte-check-rund] Akte und Check selbst nie verändert', !geaendert.length, geaendert.slice(0, 5));

// ---------- genau eine Änderung ----------
const AEND = [['miete', (a) => { a.pauschalmiete = de(Number(a.pauschalmiete.replace(',', '.')) + 230); }], ['einkommen1', (a) => { a.personen[0].brutto = [{ art: 'Lohn', betrag: '3.999,00', turnus: 'monat' }]; delete a.personen[0].bruttoKeine; }], ['plz', (a) => { a.personen[0].plz = '10115'; a.wohnungFuer = A.wohnort(a); }],
  ['kinder', (a) => { a.personen.push({ id: 'p99', rolle: 'kind', geb: geb(9), jn: {}, bruttoKeine: true }); A.bestaetige(a, 'haushalt', TAG); }], ['gebJahr', (a) => { a.personen[0].geb = '01.03.1949'; A.bestaetige(a, 'haushalt', TAG); }], ['wohnart', (a) => { a.wohnen = 'eigentum'; }]], schlecht = [];
alle.filter((s, i) => i % 5 === 0 && s.gebJahr && Number(s.miete) > 0 && s.wohnart !== 'eigentum').forEach((s, i) => AEND.forEach(([f, tu]) => {
  const a = akteAus(s, 'eins'); tu(a); const l = C.unterschiede(s, a, TAG).filter((x) => x.art !== 'leer'), g = () => l.map((x) => [x.feld, x.art]);
  if (l.length !== 1 || l[0].feld !== f || l[0].art !== 'widerspruch' || !/^.+: Im Antrag steht .+, im Check .+\. Was stimmt\?$/.test(l[0].frage)) { schlecht.push([i, f, g()]); return; }
  const still = C.anwenden(s, l), nein = C.anwenden(s, l, { [f]: 'check' }), ja = C.anwenden(s, l, { [f]: 'akte' });
  if (JSON.stringify(still.check) !== JSON.stringify(s) || still.offen.length !== 1) schlecht.push([i, f, 'still überschrieben']); if (JSON.stringify(nein.check) !== JSON.stringify(s) || nein.offen.length) schlecht.push([i, f, 'Nein nicht beachtet']);
  if (ja.geaendert.join() !== f || C.unterschiede(ja.check, a, TAG).some((x) => x.art !== 'leer') || ja.plzNeu !== (f === 'plz')) schlecht.push([i, f, 'nach Übernahme', C.unterschiede(ja.check, a, TAG).map((x) => x.feld)]);
}));
ck('[akte-check-einzeln] eine Änderung in der Akte: genau eine Frage, nie still überschrieben, nach der Antwort erledigt', !schlecht.length, [schlecht.length, schlecht.slice(0, 5)]);

// ---------- nicht verwechseln ----------
const S = { adults: 1, kids: 1, kidsU6: 0, kids14: 0, kidsAlter: true, young: 0, kinder12: false, gebJahr: 1990, miete: 480, unterhalt: '', schwanger: false, warmwasser: false, bezug: {}, plz: '91054', ek1Art: 'lohn', ek1Brutto: 1500, ek1Netto: 1200 };
const mit = (tu, wie, s) => { const a = akteAus(s || S, wie || 'eins'); tu(a); return a; }, u = (a, s, o) => C.unterschiede(s || S, a, TAG, o), f = (l, x) => l.find((y) => y.feld === x);
{ const a = mit((x) => { x.pauschalmiete = '710'; }), m = f(u(a), 'miete'); ck('[akte-check-einzeln] Frage im Wortlaut', m.frage.replace(/\u00a0/g, ' ') === 'Miete mit Nebenkosten und Heizung: Im Antrag steht 710 €, im Check 480 €. Was stimmt?' && m.sicher && m.imCheck === 480 && m.inAkte === 710, m); }
{ const nie = (t, a, feld, s) => { const x = f(u(a, s), feld), leer = Object.assign({}, s || S, feld === 'miete' ? { miete: '' } : feld === 'kinder' ? {} : { ek1Art: '', ek1Brutto: '', ek1Netto: '' }), r = C.anwenden(leer, u(a, leer), { [feld]: 'akte' }); ck('[akte-check-verwechselt] ' + t, (!x || (x.art === 'unklar' && !x.sicher && !x.setzt && !!x.grund && !!x.frage)) && !r.gefuellt.concat(r.geaendert).includes(feld), x); };
  const w = (o) => mit((a) => { Object.assign(a.wg.enthalten, o); a.wg.gesamtmiete = '710'; }, 'wg');
  nie('Miete ohne Heizung ist nicht die Warmmiete', w({ heizung: { da: 'nein' } }), 'miete'); nie('Heizung noch nicht beantwortet', w({ heizung: {} }), 'miete'); nie('Garage in der Miete', w({ garage: { da: 'ja', ohne: true } }), 'miete');
  nie('nur Kaltmiete eingetragen', mit((a) => { a.pauschal = 'nein'; a.grundmiete = '400'; delete a.nebenkosten; delete a.heizkosten; }, 'eins'), 'miete'); nie('umgezogen, alte Miete', mit((a) => { a.personen[0].str = 'Neuer Platz'; a.pauschalmiete = '710'; }), 'miete'); nie('Mitbewohner: ganze Miete ist nicht der Anteil', mit((a) => { a.personenWohnung = '4'; a.pauschalmiete = '710'; }), 'miete');
  nie('zwei Anträge, zwei Mieten', mit((a) => { a.pauschal = 'ja'; a.pauschalmiete = '500'; a.wg.gesamtmiete = '710'; }, 'wg'), 'miete'); nie('neue Wohnung noch nicht bezogen', mit((a) => { a.wg.schonDa = 'nein'; a.wg.gesamtmiete = '710'; }, 'wg'), 'miete');
  const ek = (l) => mit((a) => { a.personen[0].brutto = l; }); nie('Weihnachtsgeld und Lohn im Jahr', ek([{ art: 'Lohn', betrag: '18.000', turnus: 'jahr' }]), 'einkommen1'); nie('einmalige Zahlung', ek([{ art: 'Lohn', betrag: '900', turnus: 'einmal' }]), 'einkommen1'); nie('zwei Löhne', ek([{ art: 'Lohn', betrag: '900', turnus: 'monat' }, { art: 'Lohn', betrag: '300', turnus: 'monat' }]), 'einkommen1');
  nie('Krankengeld brutto ist nicht der ausgezahlte Betrag', ek([{ art: 'Krankengeld', betrag: '900', turnus: 'monat' }]), 'einkommen1'); nie('BAföG gibt es im Check nicht als Art', ek([{ art: 'BAföG oder BAB', betrag: '900', turnus: 'monat' }]), 'einkommen1'); nie('Selbständig vor Abzug der Kosten', ek([{ art: 'Selbständige Arbeit', betrag: '900', turnus: 'monat', kosten: 'vor' }]), 'einkommen1'); nie('Betrag fehlt noch', ek([{ art: 'Lohn', turnus: 'monat' }]), 'einkommen1');
  nie('„keine Einnahmen“ und Betrag zugleich', mit((a) => { a.personen[0].bruttoKeine = true; a.personen[0].brutto = [{ art: 'Lohn', betrag: '900', turnus: 'monat' }]; }), 'einkommen1');
  const kind = (o) => mit((a) => { a.personen.push(Object.assign({ id: 'p9', rolle: 'kind', jn: {}, bruttoKeine: true }, o)); A.bestaetige(a, 'haushalt', TAG); }); nie('Kind ohne Geburtsdatum', kind({}), 'kinder'); nie('Kind 19 ohne Angabe zur Ausbildung', kind({ geb: geb(19) }), 'kinder'); nie('Kind 27', kind({ geb: geb(27) }), 'kinder'); nie('Wechselmodell', kind({ geb: geb(9), jn: { wechselmodell: 'ja' } }), 'kinder');
  ck('[akte-check-verwechselt] Kind lebt woanders: zählt nicht mit', [{ lebtWoanders: true }, { kg: { beiMir: 'nein' } }, { kindergeld: 'aussen' }].every((o) => !f(u(kind(Object.assign({ geb: geb(9) }, o))), 'kinder')));
  const wgp = (v) => mit((a) => { a.personen.push({ id: 'p9', rolle: 'andere', geb: geb(40), jn: {}, wgVerwandt: v }); A.bestaetige(a, 'haushalt', TAG); }); ck('[akte-check-verwechselt] Mitbewohner, Verwandte: kein Erwachsener im Check, eigene Angabe', !f(u(wgp('nein')), 'erwachsene') && f(u(wgp('nein')), 'andere').inAkte === 'wg' && f(u(wgp('eltern')), 'andere').inAkte === 'verwandte' && f(u(wgp('')), 'andere').art === 'unklar');
  ck('[akte-check-verwechselt] nur aus dem Check vorbelegt, nichts bestätigt: keine Unterschiede', (() => { const a = A.leer(); A.ausCheck(a, S, { geb: '01.03.1990' }, null, TAG); return !u(a, Object.assign({}, S, { adults: 2, kids: 3, miete: 900, wohnart: 'eigentum', gebJahr: 1970 })).length; })()); }
{ const a = mit(() => {}), nurNetto = Object.assign({}, S, { ek1Brutto: '' }), l = u(a, nurNetto), r = C.anwenden(nurNetto, l); ck('[akte-check-verwechselt] im Check nur Netto: Brutto wird ergänzt, Netto bleibt', f(l, 'einkommen1').art === 'leer' && r.check.ek1Brutto === 1500 && r.check.ek1Netto === 1200, r.check);
  const b = mit((x) => { x.personen[0].brutto[0].betrag = '1.900'; }), r2 = C.anwenden(S, u(b), { einkommen1: 'akte' }); ck('[akte-check-verwechselt] neues Brutto übernommen: altes Netto wird geleert, nie als neues Netto genommen', r2.check.ek1Brutto === 1900 && r2.check.ek1Netto === '', r2.check);
  const zweit = Object.assign({}, S, { ek1bArt: 'unt', ek1bBetrag: 200 }); ck('[akte-check-verwechselt] zweites Einkommen im Check: nachfragen, nie ersetzen', f(u(b, zweit), 'einkommen1').art === 'unklar'); }
{ const a = mit((x) => { x.warmwasser = 'dezentral'; x.personen[0].jn.schwanger = 'ja'; }), l = u(a), l2 = u(a, S, { beantwortet: ['warmwasser', 'schwanger'] }); ck('[akte-check-einzeln] kein Haken im Check ist leer, ausdrückliches „Nein“ ist ein Widerspruch', ['warmwasser', 'schwanger'].every((k) => f(l, k).art === 'leer' && f(l2, k).art === 'widerspruch')); }
{ const h = Object.assign({}, S, { heizkosten: 90 }), r = C.anwenden(h, u(mit((x) => { x.pauschalmiete = '710'; }), h), { miete: 'akte' }); ck('[akte-check-einzeln] neue Miete: „davon Heizkosten“ der alten Miete fällt weg', r.check.miete === 710 && r.check.heizkosten === ''); }

// ---------- Zeit und Entscheidung ----------
{ const a = mit(() => {}); let st = C.merke(null, S, a, TAG, 100); const a2 = kopie(a); a2.pauschalmiete = '710'; st = C.merke(st, S, a2, TAG, 200); let m = f(u(a2, S, { stand: st }), 'miete'); ck('[akte-check-zeit] Antrag zuletzt geändert', m.neuer === 'akte' && m.zeit.check === 100 && m.zeit.akte === 200, m);
  const s2 = Object.assign({}, S, { miete: 500 }); st = C.merke(st, s2, a2, TAG, 300); m = f(u(a2, s2, { stand: st }), 'miete'); ck('[akte-check-zeit] Check zuletzt geändert, trotzdem Frage statt Übernahme', m.neuer === 'check' && m.art === 'widerspruch');
  st = C.entscheide(st, m, 'check'); ck('[akte-check-zeit] „Im Check stimmt es“: nicht noch einmal fragen', !f(u(a2, s2, { stand: st }), 'miete')); const a3 = kopie(a2); a3.pauschalmiete = '720'; ck('[akte-check-zeit] anderer Wert: wieder fragen', !!f(u(a3, s2, { stand: st }), 'miete') && !!f(u(a2, S, { stand: st }), 'miete'));
  const x = f(u(mit((y) => { y.personen[0].brutto.push({ art: 'Lohn', betrag: '300', turnus: 'monat' }); })), 'einkommen1'); ck('[akte-check-zeit] auch „unklar“ lässt sich abschließen', !f(u(mit((y) => { y.personen[0].brutto.push({ art: 'Lohn', betrag: '300', turnus: 'monat' }); }), S, { stand: C.entscheide(null, x, 'check') }), 'einkommen1'), x); }
ck('[akte-check-einzeln] leere oder fehlende Akte: nichts', !C.unterschiede(S, null, TAG).length && !C.unterschiede(S, {}, TAG).length && !C.unterschiede(S, A.leer(), TAG).length);
console.log(rot ? rot + ' von ' + n + ' Prüfungen fehlgeschlagen' : '[akte-check] bestanden: ' + n + ' Prüfungen, ' + alle.length + ' Haushalte'); process.exit(rot ? 1 : 0);
