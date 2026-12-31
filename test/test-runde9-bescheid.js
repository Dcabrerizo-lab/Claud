// [r9-bescheid] Prüfrunde 9, Teil „Check → Bescheid prüfen“ (20.12.2026). Fehlerart: Eine leere oder nicht übernommene Angabe aus dem Check gilt still
// als 0 oder „trifft nicht zu“. Je Angabe: richtiger Bescheid → kein Grund und nichts „zu wenig“; eingebauter Fehler → wird gefunden.
// r9-person-eink (Lohn/Rente nur brutto oder nur netto, Person ohne Angabe, „kein Einkommen“), r9-kind (Kind deckt seinen Bedarf selbst),
// r9-wohnlage (Wohneigentum, Verwandte, Kinder beim Sozialamt), r9-wfbm (Werkstattlohn), r9-heim (Regelbedarfsstufe 2 im Wohnheim).
// Zweite Runde: r9-wglohn (Wohngeld: Selbstständige, Minijob nach dem Betrag, Pauschale je Person, Zusatzrente), r9-alt (Schreiben passt nach jeder
// Änderung zum Ergebnis oder verschwindet), r9-zugang (Ankunftstag nur zwischen Briefdatum und heute).
// Aufruf: UMFANG=start node scripts/build.js && node test/test-runde9-bescheid.js
'use strict';
process.env.TZ = process.env.TZ || 'Europe/Berlin';
const K = require('./kette-hilfe.js'), T = require('./profi-testlizenz.js'), B = require('./kette-bescheid/briefe.js'), R = require('../src/rules.js');
const W = require('../erweiterungen/bescheid-wg.js'), KZ = require('../erweiterungen/bescheid-kiz.js'), G = require('../erweiterungen/bescheid-gsa.js');
const { ck, ende } = K.pruefer('r9-bescheid');
const ART = { bs: 'jc', ga: 'sa', wg: 'wg', kz: 'kz' }, RB = R.RULES.regelbedarf, r2 = (x) => Math.round(x * 100) / 100;
let profi = true, dat = '2026-12-10';

async function app(check, p, werte, nach) {
  let html = K.roh('start'), lic;
  if (profi) { lic = await T.testLizenzen(); html = lic.html(html); }
  html = '<script>(function(){var D=window.Date;window.__UHR=' + new Date(dat.slice(0, 8) + '20T10:00:00').getTime() + ';class N extends D{constructor(){if(arguments.length)super(...arguments);else super(window.__UHR);}static now(){return window.__UHR;}}window.Date=N;})()</script>' + html;
  const s = K.seite({ 'lotse.ack': '1' }, { html }); await K.warte(120);
  const k = (id) => s.$(id).dispatchEvent(new s.w.MouseEvent('click', { bubbles: true, cancelable: true }));
  if (profi) { await T.lizenzEinlesen(s.w, lic.gueltig); await K.bis(() => s.$('beratungBtn')); if (!s.w.SoloBeratung.an()) k('beratungBtn'); await K.warte(30); }
  s.w.__solo.set(Object.assign({ adults: 1, kids: 0, mietstufe: '3', gebJahr: 1985, vermoegen: 100, heizkosten: 100 }, check));
  k('goBriefe'); if (s.$('elPasteBox').hidden) k('elPaste');
  const text = B[ART[p]](werte).split(B.DATUM.de).join(dat.split('-').reverse().join('.')); s.$('elText').value = text; k('elLesen'); k('elJa');
  const u = s.$(p + '-erk-unten'); if (u && !u.hidden) k(p + '-erk-ok');
  if (p === 'kz') { const m = s.$('kz-b-jahre'); m.value = 'beide'; m.dispatchEvent(new s.w.Event('input', { bubbles: true })); m.dispatchEvent(new s.w.Event('change', { bubbles: true })); } // Monate liest SoLo nicht, die Person wählt sie ([kiz-monate])
  if (nach) nach(s);
  if (nach && nach.zweimal) { const t = s.$('elText').value || text; k('goBriefe'); if (s.$('elPasteBox').hidden) k('elPaste'); s.$('elText').value = t; k('elLesen'); k('elJa'); const v = s.$(p + '-erk-unten'); if (v && !v.hidden) k(p + '-erk-ok'); }
  const c = s.$(p + '-ungepr-ok'); if (c && !c.checked) { c.checked = true; K.fire(s, c, 'change'); }
  const erg = K.sichtbar(s.$(p + '-erg')).trim(); if (nach && nach.roh) return { s, k, err: s.errors }; k(p + '-wid-mach');
  const x = { erg, g: s.$(p + '-wid-text').value.split('\n').filter((z) => /^\d\. /.test(z)), err: s.errors.slice(), ae: s.$('wg-ae').checked };
  s.w.close(); return x; // viele Seiten nacheinander: Speicher freigeben
}
const fehlt = (x, re) => /Es fehlen noch/.test(x.erg) && re.test(x.erg) && !x.g.length && !x.err.length;
const ruhig = (x) => !x.g.length && !/zu wenig/.test(x.erg) && !/Es fehlen noch/.test(x.erg) && !x.err.length;
const gefunden = (x) => !/Es fehlen noch/.test(x.erg) && (profi ? /zu wenig/.test(x.erg) && x.g.length > 0 : /weicht/.test(x.erg));
const FRAGE = { kind: /Deckt ein Kind seinen Bedarf|für ein Kind schon aus/, eigentum: /bei Wohneigentum|laut Check im Eigentum/, kopf: /andere Personen mit in der Wohnung/, heim: /Wohnheim/ };
const kurz = (x) => [x.g, x.erg.slice(0, 260)];

async function lauf() {
  const N = ` ${dat.slice(0, 4)}${profi ? ' Profi' : ' privat'}`, frei = (b, k) => R.sgb2Freibetrag(b, !!k), J = +dat.slice(0, 4) + 0.95, kg = R.kindergeldFuer(J);
  const jc = (o) => Object.assign({ regel: RB.alleinstehend, gm: 600, heiz: 100, eink: 0, kg: 0 }, o), sa = (o) => Object.assign({ regel: RB.alleinstehend, gm: 600, heiz: 100, eink: 0 }, o), M = { miete: 700 };
  const ein = (id, v) => (s) => { const el = typeof id === 'function' ? id(s) : s.$(id); el.value = String(v); K.fire(s, el, 'input'); };
  const zeile = (i, f) => (s) => s.$('bs-personen').children[i].querySelectorAll('input')[f];
  const LOHN = { ek1Art: 'lohn', ek1Brutto: 1500, ek1Netto: 1130 }, PAAR = Object.assign({ adults: 2 }, LOHN, M), BR = { ek1Art: 'lohn', ek1Brutto: 1500, ek1Netto: '' }, NE = { ek1Art: 'lohn', ek1Brutto: '', ek1Netto: 1130 };
  const ein1 = r2(1130 - frei(1500)), paar = (e) => jc({ regel: 2 * RB.partner, eink: e });
  const kz = (f) => { const k = KZ.rechne(Object.assign({ datum: dat }, f), R); return { kiz: k.kiz, wohn: f.wohnkosten, bedarf: k.bedarf, eink: k.einkEltern }; };
  const E1 = { brutto: 1500, netto: 1130 }, KK = [{ alter: 8, unterhalt: 0 }, { alter: 8, unterhalt: 0 }], KP = { kids: 2, kidsAlter: true };

  // ---------- Einkommen je Person ----------
  let x;
  for (const [name, p, check, werte, re] of [
    ['Lohn nur brutto', 'bs', Object.assign({}, BR, M), jc({ eink: ein1 }), /Lohn netto von Person 1/],
    ['Lohn nur netto', 'bs', Object.assign({}, NE, M), jc({ eink: 1130 }), /Lohn brutto von Person 1/],
    ['Person 2: Rente nur brutto', 'bs', Object.assign({}, PAAR, { ek2Art: 'rente', ek2Brutto: 600 }), paar(ein1 + 500), /ausgezahlter Betrag von Person 2/],
    ['Person 2: Lohn nur netto', 'bs', Object.assign({}, PAAR, { ek2Art: 'lohn', ek2Netto: 500 }), paar(ein1 + 500), /Lohn brutto von Person 2/],
    ['Person 2 ohne Angabe', 'bs', PAAR, paar(ein1 + 470), /Einkommen von Person 2/],
    ['Rente nur brutto', 'ga', Object.assign({ gebJahr: 1950, ek1Art: 'rente', ek1Brutto: 700 }, M), sa({ eink: 620 }), /ausgezahlter Betrag von Person 1/],
    ['Person 2: Rente nur brutto', 'ga', Object.assign({ gebJahr: 1950, adults: 2, ek1Art: 'rente', ek1Brutto: 700, ek1Netto: 620, ek2Art: 'rente', ek2Brutto: 500 }, M), sa({ regel: 2 * RB.partner, eink: 1060 }), /ausgezahlter Betrag von Person 2/],
    ['Person 2 ohne Angabe', 'ga', Object.assign({ gebJahr: 1950, adults: 2, ek1Art: 'rente', ek1Brutto: 700, ek1Netto: 620 }, M), sa({ regel: 2 * RB.partner, eink: 1060 }), /Einkommen von Person 2/],
    ['Lohn nur brutto', 'kz', Object.assign({}, PAAR, BR, KP, { ek2Art: 'ohne' }), kz({ eltern: [E1, {}], kinder: KK, wohnkosten: 700 }), /Lohn netto von Person 1/],
    ['Lohn nur netto', 'kz', Object.assign({}, PAAR, NE, KP, { ek2Art: 'ohne' }), kz({ eltern: [E1, {}], kinder: KK, wohnkosten: 700 }), /Lohn brutto von Person 1/],
    ['Person 2 ohne Angabe', 'kz', Object.assign({}, PAAR, KP), kz({ eltern: [E1, { sonstiges: 500 }], kinder: KK, wohnkosten: 700 }), /Einkommen von Person 2/],
    ['Person 2: Rente nur brutto', 'kz', Object.assign({}, PAAR, KP, { ek2Art: 'rente', ek2Brutto: 600 }), kz({ eltern: [E1, { sonstiges: 530 }], kinder: KK, wohnkosten: 700 }), /ausgezahlter Betrag von Person 2/]]) {
    x = await app(check, p, werte); ck(`[r9-person-eink] ${ART[p]}${N}: ${name} → fehlt noch, kein Grund`, fehlt(x, re), kurz(x));
  }
  x = await app(Object.assign({}, BR, M), 'bs', jc({ eink: ein1 }), ein(zeile(0, 2), 1130)); ck(`[r9-person-eink] jc${N}: Netto nachgetragen → passt`, ruhig(x), kurz(x));
  x = await app(Object.assign({}, NE, M), 'bs', jc({ eink: 1130 }), ein(zeile(0, 1), 1500)); ck(`[r9-person-eink] Gegenprobe jc${N}: Brutto nachgetragen → fehlender Freibetrag wird gefunden`, gefunden(x), kurz(x));
  x = await app(PAAR, 'bs', paar(ein1), ein(zeile(1, 3), 0)); ck(`[r9-person-eink] jc${N}: 0 bei Person 2 ist eine Angabe → passt`, ruhig(x), kurz(x));
  { const f = (z) => W.rechne({ personen: 2, stufe: 3, bruttokalt: 600, mitglieder: [{ art: 'lohn', brutto: 1500, abzug: 20 }].concat(z), datum: dat }, R), r = f([{ art: 'ohne', unterhalt: 400 }]);
    const s = await app(PAAR, 'wg', { kalt: 600, miete: r.miete, eink: r.einkommen, wg: r.wohngeld, n: 2 }); ck(`[r9-person-eink] wg${N}: Person 2 ohne Angabe steht unter „nicht geprüft“`, /Einkommen von Person 2: Im Check steht dazu nichts/.test(s.erg), kurz(s)); }
  // Zweites Einkommen in jeder Reihenfolge, je mit fehlendem Betrag: nie still, und nach dem Dazuzählen stimmt der Vergleich
  const Z2 = { ek1bArt: 'lohn', ek1bBetrag: 400 }, zweiN = /Vom ersten Lohn fehlt im Check der ausgezahlte Betrag/, e16 = r2(1330 - frei(1600));
  for (const [p, c, werte] of [['bs', {}, jc({ eink: e16 })], ['ga', { gebJahr: 1950 }, sa({ eink: r2(1330 - Math.min(0.3 * 1600, 0.5 * RB.alleinstehend)) })], ['kz', Object.assign({ adults: 2, ek2Art: 'ohne' }, KP), kz({ eltern: [{ brutto: 1600, netto: 1330 }, {}], kinder: KK, wohnkosten: 700 })]]) {
    const felder = { bs: [zeile(0, 1), zeile(0, 2)], ga: ['ga-lohnb1', 'ga-lohn1'], kz: ['kz-b1', 'kz-n1'] }[p], basis = Object.assign({ ek1Art: 'lohn', ek1Brutto: 1200, ek1Netto: '' }, Z2, M, c);
    x = await app(basis, p, werte, ein(felder[0], 1600)); ck(`[r9-person-eink] ${ART[p]}${N}: zwei Löhne, Netto vom ersten fehlt → fehlt noch, kein Grund`, fehlt(x, zweiN), kurz(x));
    x = await app(basis, p, werte, (s) => { ein(felder[0], 1600)(s); ein(felder[1], 1330)(s); }); ck(`[r9-person-eink] ${ART[p]}${N}: beide Beträge dazugezählt → passt`, ruhig(x), kurz(x));
    if (p !== 'bs') { const beide = (s) => { ein(felder[0], 1600)(s); ein(felder[1], 1330)(s); }; beide.zweimal = true; x = await app(basis, p, werte, beide); ck(`[r9-person-eink] ${ART[p]}${N}: danach derselbe Brief noch einmal → fragt nicht wieder`, ruhig(x), kurz(x)); }
    if (p !== 'ga') { x = await app(Object.assign({}, basis, { ek1Brutto: '', ek1Netto: 930 }), p, werte); ck(`[r9-person-eink] ${ART[p]}${N}: zwei Löhne, Brutto fehlt → fehlt noch, kein Grund`, fehlt(x, /Bruttobetrag|brutto/), kurz(x)); }
  }
  x = await app(Object.assign({ ek1Art: 'rente', ek1Brutto: 700, ek1Netto: '' }, Z2, M), 'bs', jc({ eink: 900 })); ck(`[r9-person-eink] jc${N}: Rente nur brutto und zweiter Lohn → beides fehlt noch`, fehlt(x, /ausgezahlter Betrag von Person 1/), kurz(x));
  // „Kein Einkommen“, der Bescheid rechnet trotzdem Einkommen an: keine Sackgasse
  const OHNE = Object.assign({ ek1Art: 'ohne' }, M), w0 = W.rechne({ personen: 1, stufe: 3, bruttokalt: 600, mitglieder: [], datum: dat }, R), w9 = W.rechne({ personen: 1, stufe: 3, bruttokalt: 600, mitglieder: [{ art: 'ohne', unterhalt: 900 }], datum: dat }, R);
  for (const [p, falsch, richtig] of [['bs', jc({ eink: 372 }), jc({})], ['ga', sa({ eink: 300 }), sa({})], ['wg', { kalt: 600, miete: w9.miete, eink: 900, wg: w9.wohngeld, n: 1 }, { kalt: 600, miete: w0.miete, eink: 0, wg: w0.wohngeld, n: 1 }], ['kz', kz({ eltern: [{ sonstiges: 900 }], kinder: [{ alter: 8, unterhalt: 450 }], wohnkosten: 700 }), null]]) {
    const c = p === 'kz' ? Object.assign({}, OHNE, { kids: 1, unterhalt: 450 }) : OHNE, alt = p === 'kz' ? ein((s) => s.$('kz-kinder').children[0].querySelector('input'), 8) : null;
    x = await app(c, p, falsch, alt); ck(`[r9-person-eink] ${ART[p]}${N}: „kein Einkommen“, aber Einkommen im Bescheid → wird verglichen und gefunden`, (p === 'kz' && profi ? x.g.length === 1 && !/Nettolohn/.test(x.g[0]) : gefunden(x)) && !/\(\)/.test(x.erg + x.g), kurz(x));
    if (richtig) { x = await app(c, p, richtig); ck(`[r9-person-eink] Gegenprobe ${ART[p]}${N}: „kein Einkommen“ und keins im Bescheid → passt`, ruhig(x), kurz(x)); }
  }

  // ---------- Kind deckt seinen Bedarf selbst ----------
  const ae = r2(0.12 * RB.alleinstehend), AE = { ek1Art: 'ohne', kids: 1, kidsAlter: true, miete: 580, heizkosten: 80 };
  const kind = (o) => jc(Object.assign({ ae, gm: 500, heiz: 80 }, o));
  // 450 + Kindergeld gegen 390 + 290: Das Kind gehört nicht zur Bedarfsgemeinschaft
  x = await app(Object.assign({}, AE, { unterhalt: 450 }), 'bs', kind({ gm: 250, heiz: 40, eink: 0, kg: r2(450 + kg - RB.kind - 290) }), ein(zeile(1, 0), 8)); ck(`[r9-kind] jc${N}: Unterhalt deckt den Bedarf → kein Grund, dafür die Frage`, ruhig(x) && FRAGE.kind.test(x.erg), kurz(x));
  x = await app(Object.assign({}, AE, { unterhalt: 450 }), 'bs', kind({ regel: 463, gm: 250, heiz: 40, kg: 0 }), ein(zeile(1, 0), 8)); ck(`[r9-kind] Gegenprobe jc${N}: Regelbedarf auch ohne Kind zu niedrig → sicher`, gefunden(x) && (!profi || x.g.some((z) => z.includes('563,00') && z.includes('463,00'))), kurz(x));
  x = await app(Object.assign({}, AE, { unterhalt: 100 }), 'bs', kind({ regel: RB.alleinstehend, eink: 100, kg }), ein(zeile(1, 0), 8)); ck(`[r9-kind] Gegenprobe jc${N}: 100 € Unterhalt decken den Bedarf nicht, Kind fehlt → sicher`, gefunden(x) && !FRAGE.kind.test(x.erg), kurz(x));

  { // Nur der mögliche Vorschuss könnte reichen: Sind alle Kinder im Regelbedarf, bleibt jeder echte Fehler sicher
    const C2 = Object.assign({}, LOHN, { kids: 2, kidsAlter: true, miete: 540, heizkosten: 80 }), alle = RB.alleinstehend + 2 * RB.kind, a2 = r2(0.36 * RB.alleinstehend), f2 = r2(1130 - frei(1500, true)), alter = (s) => { ein(zeile(1, 0), 7)(s); ein(zeile(2, 0), 13)(s); };
    x = await app(C2, 'bs', jc({ regel: alle, ae: a2, gm: 380, heiz: 80, eink: f2, kg: 2 * kg }), alter); ck(`[r9-kind] Gegenprobe jc${N}: alle Kinder im Regelbedarf, Miete gekürzt → Grund bleibt`, (profi ? x.g.length === 1 && /tatsächlichen Kosten/.test(x.g[0]) : /weicht/.test(x.erg)) && !FRAGE.kind.test(x.erg), kurz(x));
    x = await app(C2, 'bs', jc({ regel: alle - 63, ae: a2, gm: 460, heiz: 80, eink: f2, kg: 2 * kg }), alter); ck(`[r9-kind] Gegenprobe jc${N}: Regelbedarf 63 € zu niedrig passt zu keinem Kind → sicher`, gefunden(x) && !FRAGE.kind.test(x.erg), kurz(x));
    // Zwei Kinder mit gleichem Regelbedarf, beide könnten gedeckt sein, nur eines ist es (500 € Unterhalt): egal, in welcher Zeile es steht
    for (const [a, b] of [[0, 1], [1, 0]]) {
      const CZ = { ek1Art: 'ohne', kids: 2, kidsAlter: true, miete: 480, heizkosten: 80 }, u = r2(500 + kg - RB.kind - 160), zwei = (s) => { ein(zeile(1, 0), 8 + 4 * a)(s); ein(zeile(2, 0), 8 + 4 * b)(s); ein(zeile(1 + b, 3), 500)(s); };
      x = await app(CZ, 'bs', jc({ regel: RB.alleinstehend + RB.kind, ae: a2, gm: r2(400 * 2 / 3), heiz: r2(80 * 2 / 3), eink: 0, kg: r2(kg + Math.min(kg, u)) }), zwei); ck(`[r9-kind] jc${N}: eines von zwei gleich alten Kindern gedeckt (Zeile ${1 + b}) → kein Grund`, ruhig(x) && FRAGE.kind.test(x.erg), kurz(x));
    }
    // Ein Kind ist wirklich gedeckt (Unterhalt 480 €); der Freibetrag der Mutter fehlt: sicher, gemessen an der Rechnung ohne das Kind
    const C1 = Object.assign({}, AE, { ek1Art: 'lohn', ek1Brutto: 1200, ek1Netto: 950, unterhalt: 480 }), f1 = r2(950 - frei(1200, true)), ueb = r2(480 + kg - RB.kind - 290), k8 = ein(zeile(1, 0), 8);
    x = await app(C1, 'bs', kind({ gm: 250, heiz: 40, eink: f1, kg: ueb }), k8); ck(`[r9-kind] jc${N}: Mutter mit Lohn, Kind gedeckt, richtiger Bescheid → kein Grund`, ruhig(x) && FRAGE.kind.test(x.erg), kurz(x));
    x = await app(C1, 'bs', kind({ gm: 250, heiz: 40, eink: 950, kg: ueb }), k8); ck(`[r9-kind] Gegenprobe jc${N}: Freibetrag der Mutter fehlt → wird gefunden, mit dem richtigen Betrag`, gefunden(x) && x.erg.includes(f1.toLocaleString('de-DE', { minimumFractionDigits: 2 })), kurz(x));
  }

  // ---------- Wohneigentum, andere Personen in der Wohnung ----------
  const RENTE = { gebJahr: 1950, ek1Art: 'rente', ek1Brutto: 700, ek1Netto: 620 }, WL = { eigentum: { wohnart: 'eigentum' }, kopf: { hhAndere: 'verwandte' } };
  for (const f of Object.keys(WL)) {
    x = await app(Object.assign({}, LOHN, M, WL[f]), 'bs', jc({ gm: 300, heiz: 50, eink: ein1 })); ck(`[r9-wohnlage] jc${N} ${f}: nur ein Teil der Wohnkosten → kein Grund, dafür die Frage`, ruhig(x) && FRAGE[f].test(x.erg), kurz(x));
    x = await app(Object.assign({}, LOHN, M, WL[f]), 'bs', jc({ regel: 463, gm: 300, heiz: 50, eink: ein1 + 100 })); ck(`[r9-wohnlage] Gegenprobe jc${N} ${f}: Regelbedarf und Einkommen falsch → sicher`, gefunden(x) && (!profi || x.g.length === 2), kurz(x));
    x = await app(Object.assign({}, RENTE, M, WL[f]), 'ga', sa({ gm: 300, heiz: 50, eink: 620 })); ck(`[r9-wohnlage] sa${N} ${f}: nur ein Teil der Wohnkosten → kein Grund, dafür die Frage`, ruhig(x) && FRAGE[f].test(x.erg), kurz(x));
    const alg = { eltern: [E1, {}], kinder: KK, datum: dat }, halb = KZ.rechne(Object.assign({ wohnkosten: 350 }, alg), R), kc = Object.assign({}, PAAR, KP, { ek2Art: 'ohne' }, WL[f]);
    x = await app(kc, 'kz', { kiz: halb.kiz, wohn: 350, bedarf: halb.bedarf, eink: halb.einkEltern }); ck(`[r9-wohnlage] kz${N} ${f}: Bedarf mit einem Teil der Wohnkosten → kein Grund, dafür die Frage`, ruhig(x) && FRAGE[f].test(x.erg), kurz(x));
    x = await app(kc, 'kz', { kiz: halb.kiz, wohn: 350, bedarf: r2(halb.bedarf - 200), eink: halb.einkEltern }); ck(`[r9-wohnlage] Gegenprobe kz${N} ${f}: Bedarf auch damit zu niedrig → gefunden`, profi ? x.g.length === 1 : /weicht/.test(x.erg), kurz(x));
  }
  x = await app(Object.assign({ kids: 1 }, RENTE, M), 'ga', sa({ gm: 300, heiz: 50, eink: 620 })); ck(`[r9-wohnlage] sa${N}: Kind in der Wohnung, Kopfteil im Bescheid → kein Grund`, ruhig(x) && FRAGE.kopf.test(x.erg), kurz(x));
  x = await app(Object.assign({}, LOHN, M), 'bs', jc({ gm: 300, heiz: 50, eink: ein1 })); ck(`[r9-wohnlage] Gegenprobe jc${N}: Mieter allein, Miete gekürzt → Grund bleibt`, profi ? x.g.length === 1 && /tatsächlichen Kosten/.test(x.g[0]) : /weicht/.test(x.erg), kurz(x));
  { const w = (pers, z, o) => W.rechne(Object.assign({ personen: pers, stufe: 3, bruttokalt: 600, mitglieder: [{ art: 'lohn', brutto: 1500, abzug: 20 }].concat(z), datum: dat }, o), R), zu = (r, n) => ({ kalt: 600, miete: r.miete, eink: r.einkommen, wg: r.wohngeld, n });
    const mutter = [{ art: 'rente', brutto: 900, abzug: 10 }], c = Object.assign({}, LOHN, M);
    x = await app(Object.assign({}, c, WL.kopf), 'wg', zu(w(2, mutter), 2)); ck(`[r9-wohnlage] wg${N}: Mutter zählt mit → kein Grund, dafür die Frage`, ruhig(x) && FRAGE.kopf.test(x.erg), kurz(x));
    x = await app(c, 'wg', zu(w(2, mutter), 2)); ck(`[r9-wohnlage] wg${N}: mehr Personen im Bescheid als im Check → kein Grund`, ruhig(x) && FRAGE.kopf.test(x.erg), kurz(x));
    x = await app(Object.assign({}, c, { kids: 1, unterhalt: 450 }, WL.kopf), 'wg', zu(w(3, mutter.concat({ art: 'ohne', unterhalt: 450 })), 3)); ck(`[r9-wohnlage] wg${N}: alleinerziehend mit Oma → kein Freibetrag § 17 Nr. 3 vorbelegt, kein Grund`, ruhig(x) && !x.ae, kurz(x));
    x = await app(Object.assign({}, c, WL.eigentum), 'wg', Object.assign(zu(w(1, [], { bruttokalt: 300 }), 1), { kalt: 300 })); ck(`[r9-wohnlage] wg${N}: Lastenzuschuss mit kleinerer Belastung → kein Grund, dafür die Frage`, ruhig(x) && FRAGE.eigentum.test(x.erg), kurz(x));
    const zuHoch = Object.assign(zu(w(1, []), 1), { eink: w(1, []).einkommen + 300 }); x = await app(Object.assign({}, c, WL.eigentum), 'wg', zuHoch); ck(`[r9-wohnlage] Gegenprobe wg${N}: Einkommen zu hoch bleibt auch bei Eigentum sicher`, gefunden(x) || (profi && x.g.length > 0), kurz(x)); }

  // ---------- Werkstattlohn, Wohnheim (Sozialamt) ----------
  const WF = Object.assign({ ek1Art: 'wfbm', ek1Brutto: 250, ek1Netto: 250, wfbm: true, erwerbsgemindert: true }, M), hoch = 89.81, tief = 63.81;
  for (const e of [hoch, tief]) { x = await app(WF, 'ga', sa({ eink: e })); ck(`[r9-wfbm] sa${N}: richtiges Einkommen ${e} € → passt`, ruhig(x) && !/weicht/.test(x.erg), kurz(x)); }
  x = await app(WF, 'ga', sa({ eink: 175 })); ck(`[r9-wfbm] Gegenprobe sa${N}: nur 30 % Freibetrag → wird gefunden`, gefunden(x) && x.erg.includes('89,81'), kurz(x));
  // Erwerbsminderungsrente und Werkstatt, in beiden Reihenfolgen; Lohn und Werkstatt wird genannt
  for (const [name, c] of [['Rente zuerst', { ek1Art: 'rente', ek1Brutto: 700, ek1Netto: 616, ek1bArt: 'wfbm', ek1bBetrag: 250 }], ['Werkstatt zuerst', { ek1Art: 'wfbm', ek1Brutto: 250, ek1Netto: 250, ek1bArt: 'rente', ek1bBetrag: 616 }]]) {
    const b = Object.assign({ erwerbsgemindert: true }, c, M);
    x = await app(b, 'ga', sa({ eink: 705.81 })); ck(`[r9-wfbm] sa${N} ${name}: Rente und Werkstattlohn, richtiger Bescheid → passt`, ruhig(x) && !/weicht/.test(x.erg), kurz(x));
    x = await app(b, 'ga', sa({ eink: 791 })); ck(`[r9-wfbm] Gegenprobe sa${N} ${name}: nur 30 % Freibetrag → wird gefunden`, gefunden(x) && x.erg.includes('705,81'), kurz(x));
  }
  x = await app(Object.assign({ ek1Art: 'lohn', ek1Brutto: 500, ek1Netto: 500, ek1bArt: 'wfbm', ek1bBetrag: 200 }, M), 'ga', sa({ eink: 400 }), ein('ga-lohnb1', 700)); ck(`[r9-wfbm] sa${N}: Lohn und Werkstattlohn → steht unter „nicht geprüft“`, /Lohn und Werkstattlohn zusammen/.test(x.erg), kurz(x));
  x = await app(Object.assign({}, RENTE, M), 'ga', sa({ regel: RB.partner, eink: 620 })); ck(`[r9-heim] sa${N}: Regelbedarf der Stufe 2 → kein Grund, dafür die Frage`, ruhig(x) && FRAGE.heim.test(x.erg), kurz(x));
  x = await app(Object.assign({}, RENTE, M), 'ga', sa({ regel: RB.partner - 50, eink: 620 })); ck(`[r9-heim] Gegenprobe sa${N}: Regelbedarf noch niedriger → sicher`, gefunden(x), kurz(x));
}
async function zweite() {
  const N = ` ${dat.slice(0, 4)}${profi ? ' Profi' : ' privat'}`, M = { miete: 700 }, wo = (b, n) => ({ kalt: 600, miete: b.miete, eink: b.einkommen, wg: b.wohngeld, n: n || 1 });
  // Sollwerte unabhängig vom Einkommensteil der Prüfung: Einkommen von Hand gerechnet, Miete und Formel aus rules.js
  const soll = (eink, n) => { const m = Math.min(600, R.wgCap(3, n || 1)) + R.wgHeiz(n || 1), roh = R.wgBetrag(n || 1, m, eink); return wo({ miete: r2(m), einkommen: r2(eink), wohngeld: roh < R.wgMin(+dat.slice(0, 4)).sicher ? 0 : Math.round(roh) }, n); };
  const brutto = (z, v) => (s) => { const el = s.$('wg-mitglieder').children[z].querySelector('input'); el.value = String(v); K.fire(s, el, 'input'); };
  const plus = (v) => (s) => { s.$('wg-plus').dispatchEvent(new s.w.MouseEvent('click', { bubbles: true })); brutto(s.$('wg-mitglieder').children.length - 1, v)(s); };
  const abzug = (z, v) => (s) => { const el = s.$('wg-mitglieder').children[z].querySelectorAll('select')[1]; el.value = String(v); K.fire(s, el, 'input'); K.fire(s, el, 'change'); ck(`[r9-wglohn] wg${N}: gewählter Abzug ${v} % bleibt stehen`, el.value === String(v), el.value); }, erst = (...f) => (s) => f.forEach((x) => x(s));
  const L = (b, n) => Object.assign({ ek1Art: 'lohn', ek1Brutto: b, ek1Netto: n }, M), wk = 102.5;
  for (const [name, check, eink, nach, n] of [
    ['Selbstständig, 20 % ohne Pauschale', Object.assign({ ek1Art: 'selbst', ek1Brutto: 1500, ek1Netto: 1200 }, M), 1200], ['Selbstständig, ohne Abzug', Object.assign({ ek1Art: 'selbst', ek1Brutto: 1300, ek1Netto: 1300 }, M), 1300],
    ['Minijob nur netto, Brutto nachgetragen', L('', 538), 538, brutto(0, 538)], ['Lohnzeile auf Minijob geändert', L(1500, 1130), 500, brutto(0, 500)],
    ['Rente und Minijob nachgetragen', Object.assign({ ek1Art: 'rente', ek1Brutto: 900, ek1Netto: 800, ek1bArt: 'lohn', ek1bBetrag: 500 }, M), (900 - 8.5) * 0.9 + 450, brutto(1, 500)],
    ['Arbeitslosengeld und Minijob nachgetragen', Object.assign({ ek1Art: 'alg', ek1Netto: 900, ek1bArt: 'lohn', ek1bBetrag: 165 }, M), 1065, brutto(1, 165)],
    ['Minijob des Kindes als eigene Zeile', Object.assign({ adults: 2, ek2Art: 'ohne', kids: 1, kindEink: 450 }, L(2200, 1600)), (2200 - wk) * 0.8 + 350, plus(450), 3],
    ['Abzug 10 % gewählt, dann auf Minijob berichtigt', L(1500, 1130), 450, erst(abzug(0, 10), brutto(0, 500))], ['auf Minijob berichtigt, dann Abzug 10 % gewählt', L(1500, 1130), 450, erst(brutto(0, 500), abzug(0, 10))],
    ['neue Zeile, Abzug 0 % gewählt, dann Minijob', Object.assign({ gebJahr: 1950, ek1Art: 'rente', ek1Brutto: 900, ek1Netto: 800 }, M), (900 - 8.5) * 0.9 + 500, erst(plus(''), abzug(1, 0), brutto(1, 500))],
    ['Zwei Löhne einer Person, bei beiden 10 % gewählt', Object.assign({ ek1bArt: 'lohn', ek1bBetrag: 500 }, L(1500, 1130)), (2200 - wk) * 0.9, erst(brutto(1, 700), abzug(0, 10), abzug(1, 10))],
    ['Minijob auf 1.500 € geändert, dann Abzug 10 % gewählt', L(500, 500), (1500 - wk) * 0.9, erst(brutto(0, 1500), abzug(0, 10))],
    ['Minijob, Abzug 20 % gewählt, dann 1.500 €', L(500, 500), (1500 - wk) * 0.8, erst(abzug(0, 20), brutto(0, 1500))],
    ['Zwei Löhne einer Person, eine Pauschale', Object.assign({ ek1bArt: 'lohn', ek1bBetrag: 560 }, L(1100, 850)), (1800 - wk) * 0.8, brutto(1, 700)],
    ['Zwei Renten einer Person, eine Pauschale', Object.assign({ ek1Art: 'rente', ek1Brutto: 800, ek1Netto: 710, ek1bArt: 'rente', ek1bBetrag: 300 }, M), (1140 - 8.5) * 0.9, brutto(1, 340)],
    ['Zusatzrente ohne Grundrenten-Freibetrag', Object.assign({ gebJahr: 1950, ek1Art: 'rente', ek1Brutto: 600, ek1Netto: 540, zusatzRente: 180, grundrente33: true }, M), (600 - 8.5) * 0.9 - 190, erst(brutto(0, 400), brutto(1, 200))]]) {
    const x = await app(check, 'wg', soll(eink, n), nach); ck(`[r9-wglohn] wg${N}: ${name}, richtiger Bescheid → kein Grund`, ruhig(x) && !/weicht/.test(x.erg), kurz(x));
  }
  for (const [name, check, eink, nach] of [['Minijob auf 1.500 € geändert, kein Abzug im Bescheid', L(538, 538), 1500, brutto(0, 1500)], ['Minijob, Abzug 20 % gewählt, dann 1.500 €, Pauschale fehlt', L(500, 500), 1200, erst(abzug(0, 20), brutto(0, 1500))], ['Selbstständig, 400 € zu viel', Object.assign({ ek1Art: 'selbst', ek1Brutto: 1000, ek1Netto: 900 }, M), 1400], ['Zwei Löhne, kein Abzug', Object.assign({ ek1bArt: 'lohn', ek1bBetrag: 560 }, L(1100, 850)), 1800, brutto(1, 700)]]) {
    const x = await app(check, 'wg', soll(eink), nach); ck(`[r9-wglohn] Gegenprobe wg${N}: ${name} → wird gefunden`, profi ? x.g.length > 0 : /weicht/.test(x.erg), kurz(x));
  }

  // Schreiben nach einer Änderung
  const roh = () => Object.assign(() => {}, { roh: true }), frei1 = r2(1130 - R.sgb2Freibetrag(1500, false)), kb = KZ.rechne({ eltern: [{ brutto: 1500, netto: 1130 }, {}], kinder: [{ alter: 8 }, { alter: 8 }], wohnkosten: 700, datum: dat }, R);
  for (const [p, check, werte, feld, gut] of [['bs', L(1500, 1130), { regel: RB.alleinstehend, gm: 500, heiz: 100, eink: frei1, kg: 0 }, 'bs-miete', 500], ['ga', Object.assign({ gebJahr: 1950, ek1Art: 'rente', ek1Brutto: 700, ek1Netto: 620 }, M), { regel: RB.alleinstehend, gm: 500, heiz: 100, eink: 620 }, 'ga-miete', 500],
    ['wg', L(1500, 1130), Object.assign(soll((1500 - wk) * 0.8), { eink: 1500 }), 'wg-b-eink', 1118], ['kz', Object.assign({ adults: 2, ek2Art: 'ohne', kids: 2, kidsAlter: true }, L(1500, 1130)), { kiz: kb.kiz, wohn: 700, bedarf: kb.bedarf, eink: kb.einkEltern + 200 }, 'kz-b-eink', kb.einkEltern]]) {
    const a = await app(check, p, werte, roh()), s = a.s, ta = s.$(p + '-wid-text'), grund = () => /^1\. /m.test(ta.value), setze = (id, v) => { const el = s.$(id); el.value = String(v); K.fire(s, el, 'input'); };
    const altWert = s.$(feld).value; a.k(p + '-wid-mach'); const vorher = profi ? grund() : ta.value.length > 0;
    setze(feld, gut); const weg = ta.hidden && ta.value === '' && s.$(p + '-wid-copy').hidden && /passt nicht mehr/.test(s.$(p + '-frist').textContent), bleibt = !ta.hidden && !grund();
    ck(`[r9-alt] ${ART[p]}${N}: Wert berichtigt → kein Schreiben mit altem Grund`, vorher && (profi ? weg : bleibt), [vorher, weg, ta.value.slice(0, 200)]);
    a.k(p + '-wid-mach'); ck(`[r9-alt] ${ART[p]}${N}: neu erstellt → ohne den alten Grund`, !ta.hidden && !grund(), ta.value.slice(0, 300));
    if (profi) {
      setze(feld, altWert); a.k(p + '-wid-mach'); const v = ta.value; setze(feld, altWert); const gleich = ta.value === v; ta.readOnly = false; ta.value = v + ' Mein Satz.'; setze(feld, gut);
      ck(`[r9-alt] ${ART[p]}${N}: ohne Änderung bleibt das Schreiben; selbst bearbeiteter Text bleibt mit Hinweis`, gleich && ta.value.endsWith('Mein Satz.') && /passt nicht mehr/.test(s.$(p + '-frist').textContent), [gleich, ta.value.slice(-40)]);
    }
    s.w.close();
  }

  // Ankunftstag: Bescheid vor gut zwei Monaten, Frist nach dem Briefdatum vorbei
  const heute = dat.slice(0, 8) + '20', alt = dat; dat = new Date(new Date(heute).getTime() - 75 * 864e5).toISOString().slice(0, 10);
  for (const p of ['bs', 'ga', 'wg', 'kz']) { // Uhr steht auf dem 20. des Briefmonats: über __UHR auf „heute“ stellen
    const a = await app(L(1500, 1130), p, { bs: { regel: RB.alleinstehend, gm: 600, heiz: 100, eink: frei1, kg: 0 }, ga: { regel: RB.alleinstehend, gm: 600, heiz: 100, eink: 0 }, wg: soll(1118), kz: { kiz: 200, wohn: 700, bedarf: 1304.68, eink: 1400 } }[p], roh()), s = a.s;
    s.w.__UHR = new Date(heute + 'T10:00:00').getTime(); K.fire(s, s.$(p + '-datum'), 'input');
    const frist = (z) => { s.$(p + '-zugang').value = z; K.fire(s, s.$(p + '-zugang'), 'input'); const x = s.$(p + '-fristbox').querySelector('.frist-wann'); return (x ? x.textContent : '') + (s.$(p + '-zugang-falsch').hidden ? '' : ' [Hinweis]'); };
    const ohne = frist(''), zukunft = frist('2028-01-05'), davor = frist(new Date(new Date(dat).getTime() - 5 * 864e5).toISOString().slice(0, 10)), gut = frist(new Date(new Date(heute).getTime() - 10 * 864e5).toISOString().slice(0, 10));
    ck(`[r9-zugang] ${ART[p]}${N}: Ankunftstag in der Zukunft oder vor dem Brief zählt nicht, mit Hinweis; ein möglicher Tag zählt`, /vorbei/.test(ohne) && zukunft === ohne + ' [Hinweis]' && davor === ohne + ' [Hinweis]' && /Widerspruch bis/.test(gut) && !/Hinweis/.test(gut), [ohne, zukunft, davor, gut]);
    s.w.close();
  }
  dat = alt;
}
// Dritte Runde: r9-mehrbedarf (leeres Feld „Mehrbedarf“, der Bescheid enthält ihn aber: Zeile ohne Art, Zahlbetrag), r9-check (Check danach geändert:
// kommt an, auch nach einem Nachtrag in der Tabelle; Nachgetragenes bleibt, solange der Check dort gleich ist)
async function dritte() {
  const N = ` ${dat.slice(0, 4)}${profi ? ' Profi' : ' privat'}`, M = { miete: 700, heizkosten: 100 }, L = (b, n) => ({ ek1Art: 'lohn', ek1Brutto: b, ek1Netto: n });
  const nach = Object.assign(() => {}, { roh: true }), b = RB, ae2 = r2(b.alleinstehend * 0.36), stat = { adults: 1, kids: 0, mietstufe: '3', gebJahr: 1990, vermoegen: 100 };
  const lies = (s, p, w, d, um) => { const el = s.$('elText'); s.$('goBriefe').click(); if (s.$('elPasteBox').hidden) s.$('elPaste').click(); el.value = (um || ((t) => t))(B[ART[p]](w).split(B.DATUM.de).join((d || dat).split('-').reverse().join('.'))); s.$('elLesen').click(); s.$('elJa').click(); const u = s.$(p + '-erk-unten'); if (u && !u.hidden) s.$(p + '-erk-ok').click(); };
  const erg = (s, p) => { s.$(p + '-wid-mach').click(); const g = s.$(p + '-wid-text').value.split('\n').filter((z) => /^\d\. /.test(z)), t = K.sichtbar(s.$(p + '-erg')); return { t, g, ok: !g.length && !/zu wenig/.test(t) && (profi ? /Alles passt/.test(t) : /stimmt mit der allgemeinen/.test(t)), fund: profi ? g.length > 0 : /weicht/.test(t) }; };
  const zelle = (s, p, i, f, v) => { const el = s.$({ bs: 'bs-personen', kz: 'kz-kinder', wg: 'wg-mitglieder' }[p]).children[i].querySelectorAll('input, select')[f]; el.value = String(v); K.fire(s, el, 'input'); K.fire(s, el, 'change'); };
  const kurz3 = (e) => [e.t.slice(0, 260), e.g];
  const jc = (o) => Object.assign({ regel: b.alleinstehend, gm: 600, heiz: 100, kg: 0 }, o), frei = r2(1130 - R.sgb2Freibetrag(1500, false)), freiK = r2(1130 - R.sgb2Freibetrag(1500, true));

  // Mehrbedarf ohne Art
  const AE = Object.assign({ kids: 2, kidsAlter: true, kidsU6: 1, unterhalt: 0 }, L(1500, 1130), M), wAE = jc({ regel: b.alleinstehend + b.kind0 + b.kind, ae: ae2, eink: freiK, kg: 518 });
  const nurM = (t) => t.replace('Mehrbedarf für Alleinerziehende', 'Mehrbedarf');
  for (const [name, um] of [['nur „Mehrbedarf“', nurM], ['„Mehrbedarf § 21 Abs. 3 SGB II“', (t) => t.replace('Mehrbedarf für Alleinerziehende', 'Mehrbedarf § 21 Abs. 3 SGB II')]]) {
    const a = await app(AE, 'bs', wAE, nach); lies(a.s, 'bs', wAE, dat, um); const e = erg(a.s, 'bs'); ck(`[r9-mehrbedarf] Jobcenter${N}: Zeile ${name}, richtiger Bescheid → kein Grund${/§/.test(name) ? ' (höchstens Frage)' : ''}`, a.s.$('bs-b-ae').value === '' && (e.ok || (/§/.test(name) && !e.g.length && !/zu wenig/.test(e.t) && /Steht im Bescheid ein Betrag/.test(e.t))), kurz3(e)); a.s.w.close();
  }
  for (const [name, w, um, sicher] of [['Mehrbedarf fehlt, Zahlbetrag entsprechend niedriger', Object.assign({}, wAE, { ae: 0 }), (t) => t.replace(/^.*Mehrbedarf für Alleinerziehende.*\n/m, ''), true], ['Mehrbedarf halb, Zeile ohne Art', Object.assign({}, wAE, { ae: r2(ae2 / 2) }), nurM, false]]) {
    const a = await app(AE, 'bs', wAE, nach); lies(a.s, 'bs', w, dat, um); const e = erg(a.s, 'bs');
    ck(`[r9-mehrbedarf] Gegenprobe Jobcenter${N}: ${name} → ${sicher ? 'wird gefunden' : 'wird nicht als passend gezeigt'}`, sicher ? e.fund : !e.ok, kurz3(e)); a.s.w.close();
  }
  { // Feld von Hand leer gelassen, Zahlbetrag passt: Frage statt Grund
    const a = await app(AE, 'bs', wAE, nach), s = a.s; lies(s, 'bs', wAE, dat); s.$('bs-b-ae').value = ''; K.fire(s, s.$('bs-b-ae'), 'input'); const e = erg(s, 'bs');
    ck(`[r9-mehrbedarf] Jobcenter${N}: Feld leer, Zahlbetrag passt → Frage, kein Grund`, !e.g.length && !/zu wenig/.test(e.t) && /Mehrbedarf/.test(e.t) && !/NaN|undefined/.test(e.t), kurz3(e)); s.w.close();
  }
  const GA = Object.assign({ gebJahr: 1950, ek1Art: 'rente', ek1Brutto: 700, ek1Netto: 620 }, M), g17 = r2(b.alleinstehend * 0.17), gaB = { regel: b.alleinstehend, gm: 600, heiz: 100, eink: 620 };
  for (const [name, mit] of [['„Mehrbedarf 17 %“', true], ['Mehrbedarf G fehlt ganz', false]]) {
    const a = await app(GA, 'ga', gaB, nach), s = a.s, z0 = b.alleinstehend + 80, eu = (x) => x.toFixed(2).replace('.', ',');
    lies(s, 'ga', gaB, dat, (t) => (mit ? t.replace('Grundmiete', `Mehrbedarf 17 % ${eu(g17)}\nGrundmiete`).split(eu(z0)).join(eu(z0 + g17)) : t)); s.$('ga-g1').checked = true; K.fire(s, s.$('ga-g1'), 'input'); K.fire(s, s.$('ga-g1'), 'change');
    const e = erg(s, 'ga'); ck(`[r9-mehrbedarf] ${mit ? '' : 'Gegenprobe '}Sozialamt${N}: ${name} → ${mit ? 'kein Grund' : 'wird gefunden'}`, mit ? e.ok : e.fund, kurz3(e)); s.w.close();
  }

  // Check danach geändert
  const K1 = Object.assign({ kids: 1, kidsAlter: true, unterhalt: 300 }, L(1500, 1130), M), ae1 = r2(b.alleinstehend * 0.12), w1 = (n, br, o) => jc(Object.assign({ regel: b.alleinstehend + b.kind, ae: ae1, eink: r2(n - R.sgb2Freibetrag(br, true) + 300), kg: 259 }, o));
  for (const neuLesen of [true, false]) {
    const a = await app(K1, 'bs', w1(1130, 1500), nach), s = a.s; zelle(s, 'bs', 1, 0, 8); const vor = erg(s, 'bs');
    s.w.__solo.set(Object.assign({}, stat, K1, L(1800, 1330), { miete: neuLesen ? 740 : 700 })); const w = w1(1330, 1800, { gm: 640 });
    if (neuLesen) lies(s, 'bs', w); else { s.$('goBriefe').click(); s.$('brief-jc').click(); }
    const e = erg(s, 'bs'), i = s.$('bs-personen').children, da = i[0].querySelectorAll('input')[1].value === '1800' && i[0].querySelectorAll('input')[2].value === '1330' && i[1].querySelector('input').value === '8' && s.$('bs-miete').value === (neuLesen ? '640' : '600');
    ck(`[r9-check] Jobcenter${N}: Alter nachgetragen, Lohn und Miete im Check geändert, ${neuLesen ? 'neuer richtiger Bescheid → kein Grund' : 'zurück ohne neues Einlesen → neue Werte'}, Alter bleibt`, vor.ok && da && (neuLesen ? e.ok : !e.g.length), [da, kurz3(vor), kurz3(e)]);
    if (neuLesen) { lies(s, 'bs', Object.assign({}, w, { eink: r2(w.eink + 250) })); const f = erg(s, 'bs'); ck(`[r9-check] Gegenprobe Jobcenter${N}: danach 250 € zu viel angerechnet → wird gefunden`, f.fund, kurz3(f)); }
    s.w.close();
  }
  { // Partner im Check ausgezogen; selbst geänderter Wert bleibt, solange der Check gleich ist
    const P = Object.assign({}, K1, { adults: 2, ek2Art: 'ohne', unterhalt: '' }), wP = jc({ regel: 2 * b.partner + b.kind, eink: freiK, kg: 259 }), a = await app(P, 'bs', wP, nach), s = a.s; zelle(s, 'bs', 2, 0, 8); zelle(s, 'bs', 0, 2, 1140);
    lies(s, 'bs', wP); ck(`[r9-check] Jobcenter${N}: Check gleich → eigene Einträge bleiben`, s.$('bs-personen').children[0].querySelectorAll('input')[2].value === '1140' && s.$('bs-personen').children[2].querySelector('input').value === '8', s.$('bs-personen').textContent);
    zelle(s, 'bs', 0, 2, 1130);
    s.w.__solo.set(Object.assign({}, stat, K1)); lies(s, 'bs', w1(1130, 1500)); const n = s.$('bs-personen').children.length; zelle(s, 'bs', 1, 0, 8); const e = erg(s, 'bs');
    ck(`[r9-check] Jobcenter${N}: Partner im Check ausgezogen → eine erwachsene Person, kein Grund`, n === 2 && e.ok, [n, kurz3(e)]); s.w.close();
  }
  { // Von Hand ergänzte Zeilen bleiben; kommt dieselbe Person im Check dazu, zählt sie einmal
    const C = Object.assign({}, L(1500, 1130), M), plusP = (s, r) => s.$(r === 'erw' ? 'bs-erw' : 'bs-kind').click(), rollen = (s) => [...s.$('bs-personen').children].map((tr) => tr.dataset.rolle + tr.querySelector('input').value).join();
    const e2 = (k) => r2(1130 - R.sgb2Freibetrag(1500, k) + 800 - R.sgb2Freibetrag(1000, k)), a = await app(C, 'bs', jc({ regel: 2 * b.partner, eink: e2(false) }), nach), s = a.s;
    plusP(s, 'erw'); [[0, 40], [1, 1000], [2, 800]].forEach(([f, v]) => zelle(s, 'bs', 1, f, v)); const vor = erg(s, 'bs');
    const K4 = Object.assign({}, C, { kids: 1, kidsU6: 1, kidsAlter: true, unterhalt: '' }), wK = jc({ regel: 2 * b.partner + b.kind0, eink: e2(true), kg: 259 }); s.w.__solo.set(Object.assign({}, stat, K4)); lies(s, 'bs', wK); const e = erg(s, 'bs');
    ck(`[r9-check] Jobcenter${N}: Partner von Hand, Kind im Check dazu → Partner bleibt, kein Grund`, vor.ok && s.$('bs-personen').children.length === 3 && /erw40/.test(rollen(s)) && !e.g.length && !/zu wenig/.test(e.t), [rollen(s), kurz3(vor), kurz3(e)]);
    s.w.__solo.set(Object.assign({}, stat, K4, { adults: 2, ek2Art: 'lohn', ek2Brutto: 1000, ek2Netto: 800 })); lies(s, 'bs', wK); const f = erg(s, 'bs');
    ck(`[r9-check] Jobcenter${N}: derselbe Partner kommt im Check dazu → eine Zeile mit Alter 40, kein Grund`, s.$('bs-personen').children.length === 3 && /erw40/.test(rollen(s)) && !f.g.length && !/zu wenig/.test(f.t), [rollen(s), kurz3(f)]); s.w.close();
    const c = await app(C, 'bs', jc({ eink: frei }), nach), t = c.s; plusP(t, 'kind'); zelle(t, 'bs', 1, 0, 8); t.w.__solo.set(Object.assign({}, stat, C, { kids: 1, kidsAlter: true, unterhalt: '' })); t.$('goBriefe').click(); t.$('brief-jc').click();
    ck(`[r9-check] Jobcenter${N}: Kind von Hand, dasselbe Kind im Check dazu → eine Zeile mit Alter 8`, t.$('bs-personen').children.length === 2 && /kind8/.test(rollen(t)), rollen(t));
    t.w.__solo.set(Object.assign({}, stat, C, { kids: 2, kidsU6: 1, kidsAlter: true, unterhalt: 300 })); t.$('goBriefe').click(); t.$('brief-jc').click();
    ck(`[r9-check] Jobcenter${N}: zweites Kind im Check dazu → Alter 8 bleibt`, t.$('bs-personen').children.length === 3 && /kind8/.test(rollen(t)), rollen(t)); t.w.close();
  }
  { // Kinderzuschlag: Kind 19 von Hand, Baby im Check dazu
    const Z = Object.assign({ kids: 1, kids14: 1, kidsAlter: true }, L(1800, 1350), M), a = await app(Z, 'kz', { kiz: 200, wohn: 700, bedarf: 1000, eink: 900 }, nach), s = a.s; s.$('kz-plus').click(); zelle(s, 'kz', 1, 0, 19);
    s.w.__solo.set(Object.assign({}, stat, Z, { kids: 2, kidsU6: 1 })); s.$('goBriefe').click(); s.$('brief-fk').click(); const l = [...s.$('kz-kinder').children].map((tr) => tr.querySelector('input').value);
    ck(`[r9-check] Kinderzuschlag${N}: Kind 19 von Hand, Baby im Check dazu → drei Kinder, 19 bleibt`, l.length === 3 && l.includes('19'), l); s.w.close();
  }
  { // Wohngeld: von Hand ergänztes Einkommen bleibt neben einem anderen Einkommen gleicher Art; dasselbe Einkommen zählt einmal
    const wgS = (y, n) => { const m = r2(Math.min(600, R.wgCap(3, n)) + R.wgHeiz(n)), roh = R.wgBetrag(n, m, y); return { kalt: 600, miete: m, eink: r2(y), wg: roh < R.wgMin(+dat.slice(0, 4)).sicher ? 0 : Math.round(roh), n }; };
    const lo = (x) => (x - 102.5) * 0.8, re = (x) => (x - 8.5) * 0.9, C = Object.assign({}, L(1500, 1130), M), Re = Object.assign({ gebJahr: 1950, ek1Art: 'rente', ek1Brutto: 1000, ek1Netto: 890 }, M);
    for (const [name, von, hand, zu, y, n, werte] of [
      ['Minijob 400 von Hand, Partnerin mit Lohn 1.000 im Check dazu', C, ['lohn', 400], { adults: 2, ek2Art: 'lohn', ek2Brutto: 1000, ek2Netto: 800 }, lo(1500) + lo(1000) + 400, 2, '1500,1000,400'],
      ['Witwenrente 300 von Hand, Rente des Partners im Check dazu', Re, ['rente', 300], { adults: 2, ek2Art: 'rente', ek2Brutto: 900, ek2Netto: 800 }, re(1000) + re(900) + 270, 2, '1000,900,300'],
      ['Lohn 1.000 von Hand, derselbe Lohn im Check dazu', C, ['lohn', 1000], { adults: 2, ek2Art: 'lohn', ek2Brutto: 1000, ek2Netto: 800 }, lo(1500) + lo(1000), 2, '1500,1000'],
      ['Lohn 1.000 von Hand, im Check nur ausgezahlt dazu', C, ['lohn', 1000], { adults: 2, ek2Art: 'lohn', ek2Netto: 800 }, lo(1500) + lo(1000), 2, '1500,1000']]) {
      const a = await app(von, 'wg', wgS(von === C ? lo(1500) : re(1000), 1), nach), s = a.s, z = () => [...s.$('wg-mitglieder').children]; s.$('wg-plus').click(); zelle(s, 'wg', 1, 0, hand[0]); z()[1].querySelector('input').value = String(hand[1]); K.fire(s, z()[1].querySelector('input'), 'input');
      s.w.__solo.set(Object.assign({}, stat, von, zu)); lies(s, 'wg', wgS(y, n)); const e = erg(s, 'wg'), ist = z().map((tr) => tr.querySelector('input').value).join();
      ck(`[r9-check] Wohngeld${N}: ${name} → kein Grund, nichts verloren`, ist === werte && !e.g.length && !/zu wenig|weicht/.test(e.t), [ist, kurz3(e)]); s.w.close();
    }
  }
  { // Wohngeld: nachgetragenes Brutto, Lohn im Check später anders; Sozialamt: Rente
    const wg = (br) => { const m = r2(Math.min(600, R.wgCap(3, 1)) + R.wgHeiz(1)), y = r2((br - 102.5) * 0.8), roh = R.wgBetrag(1, m, y); return { kalt: 600, miete: m, eink: y, wg: roh < R.wgMin(+dat.slice(0, 4)).sicher ? 0 : Math.round(roh), n: 1 }; };
    const a = await app(Object.assign({}, L('', 1010), M), 'wg', wg(1300), nach), s = a.s; zelle(s, 'wg', 0, 1, 1300); const vor = erg(s, 'wg'); s.w.__solo.set(Object.assign({}, stat, L(1900, 1400), M)); lies(s, 'wg', wg(1900)); const e = erg(s, 'wg');
    ck(`[r9-check] Wohngeld${N}: Brutto nachgetragen, Lohn im Check geändert → kein Grund`, vor.ok && e.ok && s.$('wg-mitglieder').children.length === 1, [kurz3(vor), kurz3(e)]); s.w.close();
    const g = await app(GA, 'ga', gaB, nach), t = g.s; t.w.__solo.set(Object.assign({}, stat, GA, { ek1Brutto: 770, ek1Netto: 680 })); t.$('goBriefe').click(); t.$('brief-sa').click();
    ck(`[r9-check] Sozialamt${N}: Rente im Check geändert, zurück ohne neues Einlesen → neuer Wert`, t.$('ga-rente1').value === '680', t.$('ga-rente1').value); t.w.close();
  }
  { // Kinderzuschlag: Baby im Check dazu, nachgetragene Alter und Unterhalt bleiben
    const Z = Object.assign({ kids: 2, kids14: 2, kidsAlter: true }, L(1800, 1350), M), kz = (alter) => { const x = KZ.rechne({ eltern: [{ brutto: 1800, netto: 1350 }], kinder: alter.map((y) => ({ alter: y })), wohnkosten: 700, datum: dat }, R); return { kiz: x.kiz, wohn: 700, bedarf: x.bedarf, eink: x.einkEltern }; };
    const a = await app(Z, 'kz', kz([15, 17]), nach), s = a.s; [[0, 15], [1, 17]].forEach(([i, y]) => { zelle(s, 'kz', i, 0, y); zelle(s, 'kz', i, 1, 0); }); s.w.__solo.set(Object.assign({}, stat, Z, { kids: 3, kidsU6: 1 })); lies(s, 'kz', kz([1, 15, 17]));
    const e = erg(s, 'kz'), l = [...s.$('kz-kinder').children].map((tr) => tr.querySelector('input').value); ck(`[r9-check] Kinderzuschlag${N}: Baby im Check dazu → drei Kinder, Alter 15 und 17 bleiben, kein Grund`, l.length === 3 && l.includes('15') && l.includes('17') && !e.g.length, [l, kurz3(e)]); s.w.close();
  }
  { // Empfänger nach dem Erstellen geändert: kein Schreiben an die alte Stelle
    const a = await app(L(1500, 1130), 'bs', jc({ heiz: 100, eink: frei }), nach), s = a.s; s.$('bs-wid-mach').click(); const da = !s.$('bs-wid-text').hidden; s.$('bs-jc').value = 'Jobcenter Musterstadt'; K.fire(s, s.$('bs-jc'), 'input');
    const weg = s.$('bs-wid-text').hidden; s.$('bs-wid-mach').click(); ck(`[r9-alt] Jobcenter${N}: Stelle geändert → altes Schreiben weg, neues nennt die neue Stelle`, da && weg && /Jobcenter Musterstadt/.test(s.$('bs-wid-text').value), [da, weg]); s.w.close();
  }
}
// Vierte Runde: r9-zusatzrente (Rente mit Betriebs- oder Privatrente im Check, 33 Jahre Grundrentenzeiten): Im Check steht nur die Summe, der
// Grundrenten-Freibetrag gilt nur für die gesetzliche Rente. Sollwerte von Hand: § 82a und § 82 Abs. 4 SGB XII, § 17a WoGG
async function vierte() {
  const N = ` ${dat.slice(0, 4)}${profi ? ' Profi' : ' privat'}`, M = { miete: 700, heizkosten: 100 }, nach = Object.assign(() => {}, { roh: true }), deckel = RB.alleinstehend / 2;
  const frei = (x) => Math.min(deckel, x <= 100 ? x : 100 + 0.3 * (x - 100)), zelle = (s, i, v) => { const el = s.$('wg-mitglieder').children[i].querySelector('input'); el.value = String(v); K.fire(s, el, 'input'); };
  const erg = (s, p) => { if (s.$(p + '-ungepr-ok')) { s.$(p + '-ungepr-ok').checked = true; K.fire(s, s.$(p + '-ungepr-ok'), 'change'); } s.$(p + '-wid-mach').click(); const t = K.sichtbar(s.$(p + '-erg')), g = s.$(p + '-wid-text').value.split('\n').filter((z) => /^\d\. /.test(z)); return { t, g, ok: !g.length && !/zu wenig|fehlen noch/.test(t) && (profi ? /Alles passt/.test(t) : /stimmt mit der allgemeinen/.test(t)), fund: profi ? g.length > 0 : /weicht/.test(t), fehlt: /fehlen noch/.test(t) }; };
  for (const [gb, gn, zb, zn, ohneNetto] of [[600, 525.9, 205, 180], [500, 438.25, 800, 665.81], [400, 350.6, 700, 587], [600, 525.9, 205, 180, true], [500, 438.25, 800, 665.81, true]]) {
    const C = Object.assign({ gebJahr: 1950, ek1Art: 'rente', ek1Brutto: gb + zb, ek1Netto: ohneNetto ? '' : r2(gn + zn), zusatzRente: zn, grundrente33: true }, M), name = `${gb} + ${zb} € brutto${ohneNetto ? ', Netto im Check leer' : ''}`;
    for (const mehr of [0, r2(frei(zn))]) { // Gegenprobe: Freibetrag für die Zusatzrente fehlt im Bescheid
      const eink = r2(gn - Math.min(gn, frei(gb)) + zn - frei(zn)); if (eink + mehr >= RB.alleinstehend + 700) continue;
      const a = await app(C, 'ga', { regel: RB.alleinstehend, gm: 600, heiz: 100, eink: r2(eink + mehr) }, nach), s = a.s, vor = erg(s, 'ga'), da = s.$('ga-rente1').value === (ohneNetto ? '' : String(r2(gn))) && s.$('ga-zus1').value === String(zn) && s.$('ga-brutto1').value === '';
      if (ohneNetto) { s.$('ga-rente1').value = String(gn); K.fire(s, s.$('ga-rente1'), 'input'); }
      s.$('ga-brutto1').value = String(gb); K.fire(s, s.$('ga-brutto1'), 'input'); const e = erg(s, 'ga');
      ck(`[r9-zusatzrente] ${mehr ? 'Gegenprobe ' : ''}Sozialamt${N}: ${name} → Renten getrennt, Brutto erfragt, ${mehr ? 'fehlender Freibetrag wird gefunden' : 'kein Grund'}`, da && vor.fehlt && !vor.g.length && (mehr ? e.fund : e.ok), [da, s.$('ga-rente1').value, s.$('ga-zus1').value, vor.t.slice(0, 200), e.t.slice(0, 260), e.g]); s.w.close();
    }
    for (const mehr of [0, r2(frei(gb))]) {
      const y = r2((gb + zb - 8.5) * 0.9 - frei(gb) + mehr), m = r2(Math.min(600, R.wgCap(3, 1)) + R.wgHeiz(1)), roh = R.wgBetrag(1, m, y);
      const a = await app(C, 'wg', { kalt: 600, miete: m, eink: y, wg: roh < R.wgMin(+dat.slice(0, 4)).sicher ? 0 : Math.round(roh), n: 1 }, nach), s = a.s, vor = erg(s, 'wg'); zelle(s, 0, gb); zelle(s, 1, zb); const e = erg(s, 'wg');
      ck(`[r9-zusatzrente] ${mehr ? 'Gegenprobe ' : ''}Wohngeld${N}: ${name} → Brutto je Rente erfragt, ${mehr ? 'fehlender Freibetrag wird gefunden' : 'kein Grund'}`, vor.fehlt && !vor.g.length && (mehr ? e.fund : e.ok), [vor.t.slice(0, 200), e.t.slice(0, 260), e.g]); s.w.close();
    }
  }
}
const teil = +process.argv[2] || 0; // 1: Runden 1 und 2, 2: Runden 3 bis 6 (getrennt wegen des Arbeitsspeichers), ohne Angabe alles
// Fünfte Runde, Marken [r9-aufteilung], [r9-kiz18], [r9-waisen], [r9-rentenwer], [r9-kap]: r9-aufteilung (Miete/Heizung anders aufgeteilt, Summe gleich), r9-kiz18 (Freibetrag bis 1.500 € nur mit minderjährigem Kind, § 11b Abs. 3
// SGB II), r9-waisen (Waisenrente zählt beim Kinderzuschlag zu 45 %), r9-rentenwer (33 Jahre und Betriebsrente bei der richtigen Person), r9-kap
async function fuenfte() {
  const N = ` ${dat.slice(0, 4)}${profi ? ' Profi' : ' privat'}`, nach = Object.assign(() => {}, { roh: true }), L = (b, n) => ({ ek1Art: 'lohn', ek1Brutto: b, ek1Netto: n }), M = { miete: 700, heizkosten: 100 }, b = RB;
  const frei = r2(1130 - R.sgb2Freibetrag(1500, false)), frei82a = (x) => Math.min(b.alleinstehend / 2, 100 + 0.3 * (x - 100));
  const erg = (s, p, haken) => { if (haken && s.$(p + '-ungepr-ok')) { s.$(p + '-ungepr-ok').checked = true; K.fire(s, s.$(p + '-ungepr-ok'), 'change'); } s.$(p + '-wid-mach').click(); const t = K.sichtbar(s.$(p + '-erg')), g = s.$(p + '-wid-text').value.split('\n').filter((z) => /^\d\. /.test(z)); return { t, g, ok: !g.length && !/zu wenig|fehlen noch/.test(t) && (profi ? /Alles passt/.test(t) : /stimmt mit der allgemeinen/.test(t)), fund: profi ? g.length > 0 : /weicht/.test(t), fehlt: /fehlen noch/.test(t) }; };
  const pruef = async (marke, name, check, p, werte, soll, tu, haken) => { const a = await app(check, p, werte, nach); if (tu) tu(a.s); const e = erg(a.s, p, haken !== false); ck(`[${marke}] ${soll === 'fund' ? 'Gegenprobe ' : ''}${ART[p]}${N}: ${name} → ${{ ok: 'kein Grund', fund: 'wird gefunden', ruhig: 'kein Grund, höchstens Frage' }[soll]}`, soll === 'ruhig' ? !e.g.length && !/zu wenig|fehlen noch/.test(e.t) : e[soll], [e.t.slice(0, 300), e.g]); a.s.w.close(); };
  const jc = (gm, heiz, eink) => ({ regel: b.alleinstehend, gm, heiz, eink: eink == null ? frei : eink, kg: 0 }), ga = (gm, heiz, eink) => ({ regel: b.alleinstehend, gm, heiz, eink }), Re = { gebJahr: 1950, ek1Art: 'rente', ek1Brutto: 700, ek1Netto: 620 };
  for (const [miete, heiz, soll] of [[700, 80, 'ok'], [700, 120, 'ok'], [760, 100, 'fund'], [760, 80, 'fund']]) {
    await pruef('r9-aufteilung', `Check ${miete - heiz} + ${heiz}, Bescheid 600 + 100`, Object.assign({ miete, heizkosten: heiz }, L(1500, 1130)), 'bs', jc(600, 100), soll);
    await pruef('r9-aufteilung', `Check ${miete - heiz} + ${heiz}, Bescheid 600 + 100`, Object.assign({ miete, heizkosten: heiz }, Re), 'ga', ga(600, 100, 620), soll);
  }
  // Kinderzuschlag, Sollwerte von Hand: Freibetrag 348 € ohne, 378 € mit minderjährigem Kind
  const kz = (eink, bedarf, kinder) => ({ kiz: r2(Math.max(0, kinder - 0.45 * Math.max(0, eink - bedarf))), wohn: 700, bedarf: r2(bedarf), eink: r2(eink) }), alter = (a) => (s) => a.forEach((y, i) => { const el = s.$('kz-kinder').children[i].querySelector('input'); el.value = String(y); K.fire(s, el, 'input'); });
  const bed19 = b.alleinstehend + r2(700 * R.kizWohnanteil(1, 1));
  await pruef('r9-kiz18', 'ein Kind mit 19 Jahren, Lohn 2.100', Object.assign({ young: 1 }, L(2100, 1560), M), 'kz', kz(1560 - 348, bed19, 297), 'ok', alter([19]));
  await pruef('r9-kiz18', 'ein Kind mit 19 Jahren, Freibetrag fehlt ganz', Object.assign({ young: 1 }, L(2100, 1560), M), 'kz', kz(1560, bed19, 297), 'fund', alter([19]));
  const bed9 = b.alleinstehend * 1.12 + r2(700 * R.kizWohnanteil(1, 1)), W = Object.assign({ kids: 1, kidsAlter: true, waisen: 200 }, L(1800, 1350), M);
  await pruef('r9-kiz18', 'ein Kind mit 9 Jahren, Lohn 2.100', Object.assign({ kids: 1, kidsAlter: true, unterhalt: 300 }, L(2100, 1560), M), 'kz', kz(1560 - 378, bed9, 297 - 135), 'ok', alter([9]));
  await pruef('r9-waisen', 'Halbwaisenrente 200, ein Kind: steht schon beim Kind', W, 'kz', kz(1350 - 378, bed9, 297 - 90), 'ok', alter([9]), false);
  { const a = await app(Object.assign({}, W, { kids: 2, waisen: 400 }), 'kz', kz(972, bed9, 400), nach), t = K.sichtbar(a.s.$('kz-erg')); ck(`[r9-waisen] ${ART.kz}${N}: zwei Kinder → Hinweis nennt die Spalte „Unterhalt“`, /Waisenrente[^.]*unter „Unterhalt“/.test(t), t.slice(0, 300)); a.s.w.close(); }
  // Rente nur beim Partner oder als zweites Einkommen; beide mit Rente
  const P = Object.assign({ adults: 2, gebJahr: 1950, grundrente33: true }, M), reg2 = { regel: 2 * b.partner, gm: 600, heiz: 100 }, mini = (n) => n - Math.min(n * 0.3, b.alleinstehend / 2);
  const NP = Object.assign({}, P, { ek1Art: 'lohn', ek1Brutto: 400, ek1Netto: 400, ek2Art: 'rente', ek2Brutto: 900, ek2Netto: 800 });
  await pruef('r9-rentenwer', 'nur der Partner hat Rente mit 33 Jahren', NP, 'ga', Object.assign({ eink: r2(mini(400) + 800 - frei82a(900)) }, reg2), 'ok');
  await pruef('r9-rentenwer', 'nur der Partner hat Rente, Freibetrag § 82a fehlt', NP, 'ga', Object.assign({ eink: r2(mini(400) + 800) }, reg2), 'fund');
  const brutto = (id, v) => (s) => { s.$(id).value = String(v); K.fire(s, s.$(id), 'input'); };
  await pruef('r9-rentenwer', 'Rente als zweites Einkommen', Object.assign({ gebJahr: 1950, grundrente33: true, ek1bArt: 'rente', ek1bBetrag: 500 }, L(400, 400), M), 'ga', ga(600, 100, r2(mini(400) + 500 - frei82a(560))), 'ok', brutto('ga-brutto1', 560));
  const BR = Object.assign({}, P, { ek1Art: 'rente', ek1Brutto: 900, ek1Netto: 800, ek2Art: 'rente', ek2Brutto: 300, ek2Netto: 267 });
  await pruef('r9-rentenwer', 'beide Rente, 33 Jahre beim Partner angekreuzt', BR, 'ga', Object.assign({ eink: r2(1067 - frei82a(300)) }, reg2), 'ok', (s) => { const el = s.$('ga-gr2'); ck(`[r9-rentenwer] ${ART.ga}${N}: beide Rente → keine Person vorab angekreuzt, SoLo fragt`, !s.$('ga-gr1').checked && !el.checked && /33 Jahre Grundrentenzeiten/.test(K.sichtbar(s.$('ga-erg')))); el.checked = true; K.fire(s, el, 'input'); K.fire(s, el, 'change'); });
  // Kapitalerträge: Bescheid rechnet sie mit (600 € im Jahr, 100 € frei) → kein Grund; großer Fehler wird gefunden
  const kap = r2(500 / 12), KE = Object.assign({ kapErtrag: 600 }, L(1500, 1130), M);
  await pruef('r9-kap', 'Zinsen 600 € im Jahr angerechnet', KE, 'bs', jc(600, 100, r2(frei + kap)), 'ruhig');
  await pruef('r9-kap', 'Zinsen 600 € im Jahr, dazu 250 € zu viel', KE, 'bs', jc(600, 100, r2(frei + kap + 250)), 'fund');
  await pruef('r9-kap', 'Zinsen 600 € im Jahr angerechnet', Object.assign({ kapErtrag: 600 }, Re, M), 'ga', ga(600, 100, r2(620 + kap)), 'ruhig');
  await pruef('r9-kap', 'Zinsen 600 € im Jahr, dazu 250 € zu viel', Object.assign({ kapErtrag: 600 }, Re, M), 'ga', ga(600, 100, r2(620 + kap + 250)), 'fund');
  const wm = r2(Math.min(600, R.wgCap(3, 1)) + R.wgHeiz(1)), wy = r2((1500 - 102.5) * 0.8 + kap), wroh = (y) => { const x = R.wgBetrag(1, wm, y); return x < R.wgMin(+dat.slice(0, 4)).sicher ? 0 : Math.round(x); };
  await pruef('r9-kap', 'Zinsen 600 € im Jahr angerechnet', KE, 'wg', { kalt: 600, miete: wm, eink: wy, wg: wroh(wy), n: 1 }, 'ruhig');
  await pruef('r9-kap', 'Zinsen 600 € im Jahr angerechnet', Object.assign({ kids: 1, kidsAlter: true, unterhalt: 300, kapErtrag: 600 }, L(2100, 1560), M), 'kz', kz(1560 - 378 + kap, bed9, 297 - 135), 'ruhig', alter([9]));
}
// Sechste Runde, Marken [r9-zeilen], [r9-uvgalter], [r9-muster] (Aufbau öffentlicher Musterbescheide): r9-zeilen (Bescheid-Text mit getrennten Zeilen: „Kosten der Unterkunft“ und „Heizkosten“, Regelbedarf und
// Kindergeld je Person, „Regelbedarfsstufe 1 563,00“; Netz: Posten ergeben nicht den Zahlbetrag → Frage), r9-uvgalter (Vorschuss nur bis zum Satz des Alters)
async function sechste() {
  const N = ` ${dat.slice(0, 4)}${profi ? ' Profi' : ' privat'}`, nach = Object.assign(() => {}, { roh: true }), b = RB, eu = (x) => x.toFixed(2).replace('.', ',').replace(/(\d)(\d{3},)/, '$1.$2'), L = (br, n) => ({ ek1Art: 'lohn', ek1Brutto: br, ek1Netto: n }), M = { miete: 560, heizkosten: 70 };
  const KOPF = { bs: `Jobcenter Musterstadt\nNummer der Bedarfsgemeinschaft: 73514//0012345\nDatum: ${dat.split('-').reverse().join('.')}\nBewilligungsbescheid Leistungen zur Sicherung des Lebensunterhalts (Grundsicherungsgeld)\n`, ga: `Stadt Musterstadt - Sozialamt\nAktenzeichen: 50-GSiA-4711\nDatum: ${dat.split('-').reverse().join('.')}\nBescheid über Grundsicherung im Alter und bei Erwerbsminderung nach dem SGB XII\n` };
  const ENDE = 'Rechtsbehelfsbelehrung\nGegen diesen Bescheid kann innerhalb eines Monats nach Bekanntgabe Widerspruch erhoben werden.';
  const lies = async (check, p, zeilen, tu) => {
    const a = await app(check, p, p === 'bs' ? { regel: 563, gm: 490, heiz: 70, eink: 0, kg: 0 } : { regel: 563, gm: 490, heiz: 70, eink: 0 }, nach), s = a.s; s.$('goBriefe').click(); if (s.$('elPasteBox').hidden) s.$('elPaste').click(); s.$('elText').value = KOPF[p] + zeilen.join('\n') + '\n' + ENDE; s.$('elLesen').click(); s.$('elJa').click(); const u = s.$(p + '-erk-unten'); if (u && !u.hidden) s.$(p + '-erk-ok').click(); if (tu) tu(s);
    s.$(p + '-wid-mach').click(); const t = K.sichtbar(s.$(p + '-erg')), g = s.$(p + '-wid-text').value.split('\n').filter((z) => /^\d\. /.test(z)), f = (id) => (s.$(p + '-b-' + id) ? s.$(p + '-b-' + id).value : ''); const e = { t, g, regel: f('regel'), kdu: f('kdu'), kg: f('kg'), ok: !g.length && !/zu wenig|fehlen noch/.test(t) && (profi ? /Alles passt/.test(t) : /stimmt mit der allgemeinen/.test(t)) }; s.w.close(); return e;
  };
  const frei = r2(1130 - R.sgb2Freibetrag(1500, false)), reg = b.alleinstehend, RE = Object.assign({ gebJahr: 1950, ek1Art: 'rente', ek1Brutto: 700, ek1Netto: 620 }, M), LO = Object.assign({}, L(1500, 1130), M);
  for (const [p, C, eink] of [['bs', LO, frei], ['ga', RE, 620]]) {
    const unt = (wort, m, h, regelText) => [`${regelText || 'Regelbedarf'} ${eu(reg)}`, `${wort} ${eu(m)}`, `Heizkosten ${eu(h)}`, `Gesamtbedarf ${eu(reg + m + h)}`, `anzurechnendes Einkommen ${eu(eink)}`, `Zahlbetrag ${eu(reg + m + h - eink)}`];
    for (const wort of ['Kosten der Unterkunft', 'Kosten der Unterkunft (Miete und Nebenkosten)']) { const e = await lies(C, p, unt(wort, 490, 70)); ck(`[r9-zeilen] ${ART[p]}${N}: „${wort}“ und „Heizkosten“ getrennt, richtiger Bescheid → Summe 560, kein Grund`, +e.kdu === 560 && e.ok, [e.kdu, e.t.slice(0, 260), e.g]); }
    const st = await lies(C, p, unt('Kosten der Unterkunft', 490, 70, 'Regelbedarfsstufe 1')); ck(`[r9-zeilen] ${ART[p]}${N}: „Regelbedarfsstufe 1 ${eu(reg)}“ → ${reg} €, kein Grund`, +st.regel === reg && st.ok, [st.regel, st.t.slice(0, 200), st.g]);
    const ku = await lies(C, p, unt('Kosten der Unterkunft', 420, 70)); ck(`[r9-zeilen] Gegenprobe ${ART[p]}${N}: 70 € gekürzt → Grund nennt 490 statt 560`, +ku.kdu === 490 && (profi ? ku.g.some((x) => /490,00/.test(x) && /560,00/.test(x)) : /weicht/.test(ku.t)), [ku.kdu, ku.t.slice(0, 260), ku.g]);
    const netz = await lies(C, p, [`Regelbedarf ${eu(reg)}`, `Kosten der Unterkunft und Heizung ${eu(490)}`, `Warme Nebenkostenpauschale ${eu(70)}`, `anzurechnendes Einkommen ${eu(eink)}`, `Zahlbetrag ${eu(reg + 560 - eink)}`]); ck(`[r9-zeilen] ${ART[p]}${N}: unbekannte Zeile, Posten ergeben nicht den Zahlbetrag → Frage statt Grund`, !netz.g.length && !/zu wenig/.test(netz.t) && /ergeben zusammen nicht den Zahlbetrag/.test(netz.t), [netz.t.slice(0, 300), netz.g]);
    const echt = await lies(C, p, [`Regelbedarf ${eu(reg)}`, `Kosten der Unterkunft und Heizung ${eu(490)}`, `Zuschuss ${eu(20)}`, `anzurechnendes Einkommen ${eu(eink)}`, `Zahlbetrag ${eu(reg + 490 + 20 - eink)}`]); ck(`[r9-zeilen] Gegenprobe ${ART[p]}${N}: Lücke kleiner als die Kürzung → wird gefunden`, profi ? echt.g.length > 0 : /weicht/.test(echt.t), [echt.t.slice(0, 260), echt.g]);
  }
  const PA = Object.assign({ adults: 2, ek2Art: 'ohne', kids: 1, kidsAlter: true }, L(1500, 1130), { miete: 560, heizkosten: 70 }), einkK = r2(1130 - R.sgb2Freibetrag(1500, true)), kg = R.kindergeldFuer(+dat.slice(0, 4) + 0.05);
  const pa = await lies(PA, 'bs', [`Regelbedarf Herr Muster ${eu(b.partner)}`, `Regelbedarf Frau Muster ${eu(b.partner)}`, `Regelbedarf Kind Lena ${eu(b.kind)}`, `Unterkunft und Heizung ${eu(560)}`, `Gesamtbedarf ${eu(2 * b.partner + b.kind + 560)}`, `anzurechnendes Einkommen ${eu(einkK)}`, `Kindergeld ${eu(kg)}`, `Zahlbetrag ${eu(2 * b.partner + b.kind + 560 - einkK - kg)}`]);
  ck(`[r9-zeilen] Jobcenter${N}: Regelbedarf je Person in eigener Zeile → Summe, kein Grund`, +pa.regel === 2 * b.partner + b.kind && pa.ok, [pa.regel, pa.t.slice(0, 260), pa.g]);
  const AE2 = Object.assign({ adults: 2, ek2Art: 'ohne', kids: 2, kidsAlter: true }, L(1500, 1130), M), k2 = await lies(AE2, 'bs', [`Regelbedarf ${eu(2 * b.partner + 2 * b.kind)}`, `Unterkunft und Heizung ${eu(560)}`, `anzurechnendes Einkommen ${eu(einkK)}`, `Kindergeld Lena ${eu(kg)}`, `Kindergeld Tom ${eu(kg)}`, `Zahlbetrag ${eu(2 * b.partner + 2 * b.kind + 560 - einkK - 2 * kg)}`]);
  ck(`[r9-zeilen] Jobcenter${N}: Kindergeld je Kind in eigener Zeile → Summe, kein Grund`, +k2.kg === 2 * kg && k2.ok, [k2.kg, k2.t.slice(0, 260), k2.g]);
  // Regelbedarf und Kindergeld je Person, mit Sofortzuschlag im Zahlbetrag (Nachprüfung PR #413): 1 und 2 Kinder, mit und ohne Zeile „Gesamtbedarf“ und „Sofortzuschlag“
  for (const n of [1, 2]) for (const [was, ges, zeile] of [['mit Gesamtbedarf und Zeile', 1, 1], ['ohne Gesamtbedarf', 0, 1], ['ohne Zeile Sofortzuschlag', 1, 0]]) {
    const rb = 2 * b.partner + n * b.kind, sz = 25 * n, zs = [['Herr Muster', b.partner], ['Frau Muster', b.partner], ['Kind Lena', b.kind], ['Kind Tom', b.kind]].slice(0, 2 + n).map(([x, y]) => `Regelbedarf ${x} ${eu(y)}`);
    const bau = (zahlAb, weg) => [...zs, `Kosten der Unterkunft ${eu(490)}`, `Heizkosten ${eu(70)}`, ...(ges ? [`Gesamtbedarf ${eu(rb + 560)}`] : []), `anzurechnendes Einkommen ${eu(einkK)}`, ...['Lena', 'Tom'].slice(0, n).map((x) => `Kindergeld ${x} ${eu(kg)}`), ...(zeile ? [`Sofortzuschlag ${eu(sz)}`] : []), `Zahlbetrag ${eu(rb + 560 - einkK - n * kg + sz - zahlAb)}`];
    const e = await lies(n === 1 ? PA : AE2, 'bs', bau(0)); ck(`[r9-zeilen] Jobcenter${N}: je Person und Sofortzuschlag, ${n} Kind(er), ${was} → Summe, kein Grund`, +e.regel === rb && +e.kg === n * kg && +e.kdu === 560 && e.ok, [e.regel, e.kg, e.kdu, e.t.slice(0, 260), e.g]);
    const f = await lies(n === 1 ? PA : AE2, 'bs', bau(13)); ck(`[r9-zeilen] Jobcenter${N}: je Person, ${n} Kind(er), ${was}, Zahlbetrag passt nicht → nie die erste Zeile als Betrag`, +f.regel !== b.partner && !f.g.some((x) => x.includes(eu(b.partner))), [f.regel, f.g]);
  }
  // Aufbau öffentlicher Muster mit Werten 2026/2027 nachgestellt (eigener Text, erfundene Personen): Spalten je Person wie beim Jobcenter Ingolstadt
  // (Grundmiete, Heizkosten und Nebenkosten je Person, Nummer „82746BG0033542“), Einzelzeilen wie im nicht amtlichen Muster von grundsicherungsgeld.de
  const sp = (w, ...x) => `${w}   ${x.map((y) => eu(y) + ' €').join('   ')}`, dr = [163.34, 163.33, 163.33], hz = [23.34, 23.33, 23.33], rb3 = [b.partner, b.partner, b.kind], su3 = rb3.map((x, i) => r2(x + dr[i] + hz[i]));
  const ing = (ab) => ['Ihr Zeichen   Mein Zeichen 82746BG0033542-Huber', 'Schritt 1: Ermittlung des Bedarfs', '   Georg Huber   Anna Huber   Lena Huber', sp('Regelbedarf', ...rb3), sp('Grundmiete', ...dr.map((x, i) => r2(x - (i ? 0 : ab)))), sp('Heizkosten', ...hz), sp('Summe Bedarf', ...su3.map((x, i) => r2(x - (i ? 0 : ab)))), `Die Summe der festgestellten Bedarfe für die Bedarfsgemeinschaft beträgt insgesamt ${eu(2 * b.partner + b.kind + 560 - ab)} €.`, 'Schritt 2: Ermittlung des anzurechnenden Einkommens', sp('Erwerbseinkommen', 1130), sp('bereinigtes Einkommen', einkK, 0, kg), `Gesamtsumme der Leistungen zur Sicherung des Lebensunterhalts ${eu(2 * b.partner + b.kind + 560 - ab - einkK - kg)} €`];
  for (const ab of [0, 70]) { const e = await lies(PA, 'bs', ing(ab)); ck(`[r9-muster] Jobcenter${N}: Spalten je Person (Muster Ingolstadt)${ab ? ', 70 € gekürzt' : ''} → ${ab ? 'nur Unterkunft weicht ab' : 'kein Grund'}`, +e.regel === 2 * b.partner + b.kind && +e.kdu === 560 - ab && !e.g.some((x) => !ab || /Regelbedarf|Einkommen/.test(x)) && (ab ? (profi ? e.g.length > 0 : /weicht/.test(e.t)) : !/zu wenig/.test(e.t)), [e.regel, e.kdu, e.kg, e.t.slice(0, 400), e.g]); }
  const offenB = ing(0).map((x) => (/^Die Summe der/.test(x) ? x.replace(eu(2 * b.partner + b.kind + 560), eu(2 * b.partner + b.kind + 588.15)) : /^Summe Bedarf/.test(x) ? 'Mehrbedarf siehe Anlage' : x)), eo = await lies(PA, 'bs', offenB);
  ck(`[r9-muster] Jobcenter${N}: Spalten je Person, Summe geht nicht auf → Feld leer, nie der Betrag einer Person`, eo.regel === '' && !eo.g.length && !/zu wenig/.test(eo.t), [eo.regel, eo.kdu, eo.t.slice(0, 300), eo.g]);
  // Mehrbedarf und Kindergeld je Spalte; Spalten „bisher | neu“ sind keine Personen (Nachprüfung PR #413)
  const ALO = Object.assign({ kids: 1, kidsAlter: true, unterhalt: 0 }, L(1500, 1130), M), spAE = (z2) => [sp('Regelbedarf', reg, b.kind), sp('Mehrbedarf für Alleinerziehende', ae0, 0), sp('Grundmiete', 245, 245), sp('Heizkosten', 35, 35), ...(z2 ? [`Die Summe der festgestellten Bedarfe für die Bedarfsgemeinschaft beträgt insgesamt ${eu(reg + b.kind + ae0 + 560)} €.`] : []), sp('Kindergeld', 0, kg)], ae0 = r2(reg * 0.12);
  for (const z2 of [1, 0]) { const e = await lies(ALO, 'bs', spAE(z2)); ck(`[r9-muster] Jobcenter${N}: alleinerziehend, Mehrbedarf in Spalten, ${z2 ? 'mit' : 'ohne'} Gesamtsumme → kein Grund`, !e.g.length && !/zu wenig|0,00 € angesetzt/.test(e.t) && (z2 ? +e.regel === reg + b.kind && +e.kdu === 560 : e.regel === ''), [e.regel, e.kdu, e.kg, e.t.slice(0, 400), e.g]); }
  const k4 = await lies(AE2, 'bs', [sp('Regelbedarf', b.partner, b.partner, b.kind, b.kind), sp('Grundmiete', 122.5, 122.5, 122.5, 122.5), sp('Heizkosten', 17.5, 17.5, 17.5, 17.5), `Gesamtbedarf ${eu(2 * b.partner + 2 * b.kind + 560)}`, sp('Kindergeld', 0, 0, kg, kg)]);
  ck(`[r9-muster] Jobcenter${N}: Kindergeld „0 | 0 | ${kg} | ${kg}“ je Person → ${2 * kg}`, +k4.kg === 2 * kg && +k4.regel === 2 * b.partner + 2 * b.kind && !k4.g.length, [k4.regel, k4.kg, k4.t.slice(0, 300), k4.g]);
  const PO = Object.assign({ adults: 2, ek2Art: 'ohne' }, L(1500, 1130), M), bn = await lies(PO, 'bs', [sp('Regelbedarf', 2 * b.partner, 2 * b.partner), sp('Unterkunft und Heizung', 560, 490), sp('Gesamtbedarf', 2 * b.partner + 560, 2 * b.partner + 490)]);
  ck(`[r9-muster] Jobcenter${N}: „bisher | neu“ → neue Spalte, nichts zusammengezählt`, +bn.regel === 2 * b.partner && +bn.kdu === 490, [bn.regel, bn.kdu, bn.t.slice(0, 300)]);
  const gsg = (m) => [`Regelbedarf (alleinstehend) ${eu(reg)}`, `Grundmiete ${eu(m)}`, `Kalte Betriebskosten ${eu(100)}`, `Heizkosten ${eu(70)}`, `Gesamtbedarf ${eu(reg + m + 170)}`, `Erwerbseinkommen (brutto) ${eu(1500)}`, `Anrechenbares Einkommen ${eu(frei)}`, `Bewilligter Leistungsanspruch ${eu(reg + m + 170 - frei)}`];
  const g1 = await lies(LO, 'bs', gsg(390)); ck(`[r9-muster] Jobcenter${N}: Grundmiete, kalte Betriebskosten, Heizkosten (Muster grundsicherungsgeld.de), richtig → kein Grund`, !g1.g.length && !/zu wenig/.test(g1.t), [g1.regel, g1.kdu, g1.t.slice(0, 400), g1.g]);
  const g2 = await lies(LO, 'bs', gsg(320)); ck(`[r9-muster] Gegenprobe Jobcenter${N}: 70 € gekürzt → nicht als richtig bestätigt`, !g2.ok, [g2.regel, g2.kdu, g2.t.slice(0, 400), g2.g]);
  // [r9-kizzeit] Kinderzuschlag nur Seite 1: zwei Zeiträume mit verschiedenen Beträgen → Hinweis; ohne angerechnetes Einkommen Frage statt Grund
  for (const [b1, b2, hin] of [['100,00', '120,00', true], ['100,00', '100,00', false]]) {
    const a = await app(Object.assign({ adults: 2, ek2Art: 'ohne', kids: 2, kidsAlter: true }, L(2500, 1900), M), 'kz', { kiz: 594, wohn: 560, bedarf: 1409.6, eink: 1522 }, nach), s = a.s; s.$('goBriefe').click(); if (s.$('elPasteBox').hidden) s.$('elPaste').click();
    s.$('elText').value = `Familienkasse Bayern Süd, 93013 Regensburg\nKindergeldnummer: 123FK456789\nDatum: ${dat.split('-').reverse().join('.')}\nKinderzuschlag nach § 6a Bundeskindergeldgesetz (BKGG)\nauf Ihren Antrag bewilligen wir Ihnen Kinderzuschlag für die Kinder Max und Mia Beispiel.\nDer Kinderzuschlag beträgt\n1.) für den Zeitraum von Januar bis einschließlich Februar monatlich\n${b1} Euro,\n2.) für den Zeitraum von März bis einschließlich Juni monatlich ${b2} Euro.`; s.$('elLesen').click(); s.$('elJa').click(); const u = s.$('kz-erk-unten'); if (u && !u.hidden) s.$('kz-erk-ok').click(); s.$('kz-wid-mach').click();
    const t = K.sichtbar(s.$('kz-erg')), g = s.$('kz-wid-text').value.split('\n').filter((z) => /^\d\. /.test(z)); ck(`[r9-kizzeit] Kinderzuschlag${N}: ${b1} und ${b2} → ${hin ? 'Hinweis auf mehrere Zeiträume' : 'kein Hinweis'}; kein sicherer Grund ohne Einkommen`, +s.$('kz-b-kiz').value === 100 && /mehrere Zeiträume/.test(t) === hin && !g.length && !/zu wenig/.test(t) && /Durchschnitt/.test(t), [s.$('kz-b-kiz').value, s.$('kz-b-eink').value, t.slice(0, 500), g]); s.w.close();
  }
  const PS = { adults: 2, gebJahr: 1950, gebJahr2: 1950, ek1Art: 'rente', ek1Brutto: 700, ek1Netto: 620, ek2Art: 'ohne', miete: 560, heizkosten: 70 }, ps = await lies(PS, 'ga', [`Regelbedarf Herr Muster ${eu(b.partner)}`, `Regelbedarf Frau Muster ${eu(b.partner)}`, `Bedarfe für Unterkunft ${eu(490)}`, `Heizkosten ${eu(70)}`, `anzurechnendes Einkommen ${eu(620)}`, `Zahlbetrag ${eu(2 * b.partner + 560 - 620)}`]);
  ck(`[r9-zeilen] Sozialamt${N}: „Bedarfe für Unterkunft“, Regelbedarf je Person → Summe, kein Grund`, +ps.regel === 2 * b.partner && +ps.kdu === 560 && !ps.g.length, [ps.regel, ps.kdu, ps.t.slice(0, 260), ps.g]);
  // Unterhaltsvorschuss: Kind 8 mit vollem Satz des Alters; 120 € zu viel angerechnet ist sicher (vorher nur Frage, weil der Satz ab 12 galt)
  const uv = R.uvgSatz(+dat.slice(0, 4) + 0.05).bis11, AL = Object.assign({ kids: 1, kidsAlter: true, unterhaltFehlt: true }, L(1500, 1130), M), ae = r2(reg * 0.12), al = (mehr) => [`Regelbedarf ${eu(reg + b.kind)}`, `Mehrbedarf für Alleinerziehende ${eu(ae)}`, `Unterkunft und Heizung ${eu(560)}`, `anzurechnendes Einkommen ${eu(einkK + uv + mehr)}`, `Kindergeld ${eu(kg)}`, `Zahlbetrag ${eu(Math.max(0, reg + b.kind + ae + 560 - einkK - uv - mehr - kg))}`];
  const kind = (s) => { const z = s.$('bs-personen').children[1].querySelectorAll('input'); z[0].value = '8'; K.fire(s, z[0], 'input'); z[3].value = String(uv); K.fire(s, z[3], 'input'); };
  for (const mehr of [0, 120]) { const e = await lies(AL, 'bs', al(mehr), kind); ck(`[r9-uvgalter] ${mehr ? 'Gegenprobe ' : ''}Jobcenter${N}: Kind 8, voller Vorschuss ${uv} €${mehr ? ', 120 € zu viel → wird gefunden' : ' → kein Grund'}`, mehr ? (profi ? e.g.length > 0 : /weicht/.test(e.t)) : !e.g.length && !/zu wenig/.test(e.t), [e.t.slice(0, 260), e.g]); }
}
(async () => {
  const f = (o) => G.pruefe({ personen: [Object.assign({ lohnNetto: 250 }, o)], miete: {}, bescheid: {} }, R).erwartet.einkommen;
  ck('[r9-wfbm] Rechenkern: Werkstatt 1/8 der Stufe 1 plus 50 %, sonst 30 %', f({ wfbm: true }) === 89.81 && f({}) === 175, [f({ wfbm: true }), f({})]);
  for (const d of ['2026-12-10', '2027-03-12']) for (const p of [true, false]) { dat = d; profi = p; if (teil !== 2) { await lauf(); await zweite(); } if (teil !== 1) { await dritte(); await vierte(); await fuenfte(); await sechste(); } }
  ende();
})().catch((e) => { console.log('FEHLER', e); process.exit(1); });
