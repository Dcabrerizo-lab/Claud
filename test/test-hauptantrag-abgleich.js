// Hauptantrag in „Fehlendes ergänzen“: Steht in einem anderen Antrag eine Leistung, die hier verneint ist, muss die Frage kommen und sich auf beiden Wegen lösen lassen. Marke [ha-abgleich]
// Fund 28.12.2026 beim Zusammenführen: Der Widerspruch lief in die Frage „Im Check steht …“, die diese Angabe nicht kennt
'use strict';
const path = require('path'), src = (n) => require(path.join(__dirname, '..', 'src', n)); global.Akte = src('akte.js'); const LB = src('leistungen-bekannt.js'), V = src('fragen/verzeichnis.js'), FP = src('formulare-paket.js'), H = require('../tools/ausfuell-haushalte.js'), A = global.Akte;
let n = 0, rot = 0; const ck = (t, ok, info) => { n++; if (!ok) { rot++; console.log('FAIL [ha-abgleich] ' + t + (info === undefined ? '' : ' -> ' + JSON.stringify(info).slice(0, 500))); } }; LB.streng = true;
const T0 = src('hauptantrag-fragen.js'), r = { T: V.tabelle(T0), N: V.fuer(T0), tabellen: [] };
// [Name, was im anderen Antrag steht, was hier geantwortet ist, steht danach die Leistung hier?]
const FAELLE = [
  ['Rente aus dem Wohngeld', (p) => { p.brutto = [{ art: 'Rente', betrag: '900' }]; }, (p) => { p.einnahmen = ['Keine']; }, (p) => p.einnahmen.includes('Renten') && !p.einnahmen.includes('Keine')],
  ['Asylbewerberleistungen aus dem Bildungspaket', (p, a) => { (a.personen.find((x) => x.rolle === 'kind') || p).but = { asylblg: 'bewilligt' }; }, (p, a) => a.personen.forEach((x) => { (x.jn = x.jn || {}).asylblg = 'nein'; x.staat = 'syrisch'; }), (p, a) => a.personen.some((x) => x.jn.asylblg === 'ja')],
  ['Rente beantragt beim Schwerbehindertenausweis', (p) => { p.sb = { rente: { stand: 'laeuft' } }; }, (p, a) => a.personen.forEach((x) => { (x.jn = x.jn || {}).andereLeistung = 'nein'; }), (p, a) => a.personen.some((x) => x.jn.andereLeistung === 'ja')]
];
const lage = (a) => FP.offen(r, { a, privat: { personen: {} }, tag: H.TAG, land: 'BY', form: '' }).filter((x) => x.bekannt);
FAELLE.forEach(([name, dort, hier, da]) => {
  const bau = (mit) => { const a = A.kennungen(H.HAUSHALT.einfach()), p = a.personen[0]; hier(p, a); if (mit) dort(p, a); return a; }, a = bau(true), l = lage(a); ck(name + ': eine Frage', l.length === 1 && l[0].id === 'anderswo', l); ck(name + ': Gegenprobe ohne andere Angabe keine Frage', !lage(bau(false)).length); if (l.length !== 1) return;
  const e = { a, privat: { personen: {} }, tag: H.TAG, land: 'BY', form: '' }, q = FP.frage(r.T, l[0], []), w = q.wahl(FP.kontext(e, l[0])); ck(name + ': Auswahl nennt jemanden', w.length > 0 && w.every((x) => x[1] && !/undefined/.test(x[1])), w); ck(name + ': nicht voll, solange offen', !FP.rechnen(Object.assign({ e }, r)).voll);
  const b = JSON.parse(JSON.stringify(a)); FP.antworten(r, { a: b, privat: { personen: {} }, tag: H.TAG, land: 'BY', form: '' }, l[0], w[0][0]); ck(name + ': angetippt = steht hier', da(b.personen[0], b), b.personen[0].einnahmen); ck(name + ': danach keine Frage mehr', !lage(b).length, lage(b));
  const c = JSON.parse(JSON.stringify(a)); LB.bestaetigt(c, l[0].bekannt); ck(name + ': „Meine Antwort hier stimmt“ löst es', !lage(c).length); ck(name + ': dabei bleibt die eigene Antwort', !da(c.personen[0], c));
});
{ const a = A.kennungen(H.HAUSHALT.einfach()), i = a.personen.findIndex((p) => p.rolle === 'kind'); if (i > 0) { a.personen[i].kindergeld = 'nein'; a.personen[0].kg = {}; a.personen[i].kg = { status: 'beziehe' }; const l = lage(a); ck('Kindergeld: eigene Frage beim richtigen Kind', l.length === 1 && l[0].id === 'kindergeld' && l[0].person === i, l); } else ck('Kindergeld: Haushalt mit Kind', false); }
// [vorbereitet-gleich] Der Antrag sagt „Dein Antrag ist vorbereitet“ (nichts fehlt, jede Seite mit „Weiter“ bestätigt): Dann fragt auch „Deine Formulare“ nichts mehr. Was SoLo nur gefolgert hat und niemand gesehen hat, bleibt offen
{ const SEITEN = src('antragsweg.js').SEITEN.map((x) => x[0]), offen = (a) => FP.offen(r, { a: JSON.parse(JSON.stringify(a)), privat: { personen: {} }, tag: H.TAG, land: 'BY', form: '' }); let mitAuto = 0;
  Object.keys(H.HAUSHALT).forEach((name) => {
    const a = A.kennungen(H.HAUSHALT[name]()), JN = A.JN.concat(A.EKJN).map((q) => q[0]), W = { arbeit: 'nein', ag: 'Bäckerei Beispiel', agStr: 'Marktplatz', agNr: '1', agPlz: '91054', agOrt: 'Erlangen', lohnMonat: 'laufend', kasse: 'Musterkasse', einnahmen: ['Keine'], kindergeld: 'nein' };
    r.T.lauf(a, H.TAG); a.beginn = 'sofort'; a.sonstigeKosten = 'nein'; a.warmwasser = 'zentral'; delete a.wohnungPruefen; A.wohnungMerken(a); A.folgern(a, H.TAG, null);
    for (let k = 0; k < 4; k++) A.fehlende(a, H.TAG, null).forEach((x) => { const p = a.personen[x.person]; if (p && JN.includes(x.id)) (p.jn = p.jn || {})[x.id] = /^(erwerbsfaehig|nichtPflicht)$/.test(x.id) ? 'ja' : 'nein'; else if (x.seite === 'vermoegen') (a.vermoegen = a.vermoegen || {})[x.id] = 'nein'; else if (p && x.id in W) p[x.id] = W[x.id]; else if (x.id === 'pauschal') a.pauschal = 'ja'; else if (x.id === 'pauschalmiete') a.pauschalmiete = '620'; });
    if (A.fehlende(a, H.TAG, null).length) { ck('[vorbereitet-gleich] ' + name + ': Testhaushalt vollständig', false, A.fehlende(a, H.TAG, null).slice(0, 5)); return; }
    if (![a, a.vermoegen].concat(a.personen).some((o) => Object.keys((o || {})._auto || {}).length)) return; mitAuto++;
    ck('[vorbereitet-gleich] ' + name + ': gefolgert, nicht bestätigt → „Deine Formulare“ fragt', offen(a).length > 0);
    SEITEN.forEach((s) => A.bestaetige(a, s, H.TAG)); ck('[vorbereitet-gleich] ' + name + ': alles bestätigt → keine Frage mehr', !offen(a).length, offen(a));
    const b = JSON.parse(JSON.stringify(a)); b.personen.push({ id: 'pneu', rolle: 'andere', vor: 'Uwe', nach: 'Neu', geb: '01.02.1980', jn: {} }); ck('[vorbereitet-gleich] ' + name + ': danach eine Person mehr → wieder offen', offen(b).length > 0);
  }); ck('[vorbereitet-gleich] Haushalte mit Gefolgertem dabei', mitAuto >= 2, mitAuto); }
console.log(rot ? rot + ' von ' + n + ' Prüfungen FEHLGESCHLAGEN (ha-abgleich)' : 'Hauptantrag und andere Anträge: alle ' + n + ' Prüfungen bestanden'); process.exit(rot ? 1 : 0);
