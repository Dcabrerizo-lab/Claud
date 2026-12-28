// Fehlerart „Weiter macht aus Bekanntem ein Nein“ (Prüfer-Funde E2, M1, M3 zu PR #452, 25.12.2026), Marke [aw-bekannt].
// Jede Antwort, die aus dem Check, aus Konto und Nummern oder von einer anderen Seite bekannt ist, kann nicht über „Weiter, sonst trifft nichts zu“ zum
// Gegenteil werden: Sie steht vorausgefüllt da oder ist ein sichtbarer Widerspruch, bis die Person antippt oder „Stimmt nicht mehr“ sagt.
// Dazu Gegenprobe (ohne Fakt kein Widerspruch), Check geändert (Hinweis, nichts ersetzt), Person entfernen und zurückholen. Aufruf: node test/test-antragsweg-bekannt.js
'use strict';
const path = require('path'), { JSDOM } = require('jsdom'), SRC = path.join(__dirname, '..', 'src');
const A = require(path.join(SRC, 'akte.js')), W = require(path.join(SRC, 'antragsweg.js')), F = require(path.join(SRC, 'formulare.js'));
let n = 0, fails = 0;
const ck = (name, c, x) => { n++; if (!c) { fails++; console.log('FAIL [aw-bekannt] ' + name + (x === undefined ? '' : ' -> ' + JSON.stringify(x).slice(0, 400))); } };
const dom = new JSDOM('<!doctype html><html lang="de"><body><main id="w"></main></body></html>'); global.document = dom.window.document; global.window = dom.window; dom.window.scrollTo = () => {};
const w = dom.window.document.getElementById('w'), $ = (s) => w.querySelector(s), alle = (s) => [...w.querySelectorAll(s)], TAG = '2027-01-15';
const klick = (e) => e.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true })), knopf = (t, in1) => [...(in1 || w).querySelectorAll('button')].find((b) => b.textContent === t);
const titel = () => $('h2').textContent, weiter = () => klick($('.aw-weiter')), KOPIE = (o) => JSON.parse(JSON.stringify(o)), UEBER = 'Weiß ich gerade nicht, ich trage es später selbst ein';
const PERSON = { name: 'Mira Beispiel', geb: '04.05.1990', strasse: 'Musterweg 4', ort: '91054 Musterstadt' };
const ctx = (akte, state, mehr) => Object.assign({ akte, tag: () => TAG, vorgang: () => 'A', speichern: () => {}, check: state ? { state, person: PERSON, teile: F } : null, pdf: { lib: () => Promise.resolve({}), vordruck: () => Promise.resolve(null), ausgeben: () => {} } }, mehr);
// Nur Freitextfelder und Auswahl ausfüllen; keine einzige Ja/Nein-Frage antippen
function grund(a, mehr) {
  const T = { vor: 'Mira', nach: 'Beispiel', geb: '04.05.1990', str: 'Musterweg', nr: '4', plz: '91054', ort: 'Musterstadt', geburtsort: 'Fürth', geburtsland: 'Deutschland', staat: 'deutsch', kasse: 'Kasse', familienstand: 'ledig', ag: 'X', agStr: 'Y', agNr: '1', agPlz: '91054', agOrt: 'Z', lohnMonat: 'laufend' };
  a.personen.forEach((p, i) => { const g = p.rolle === 'kind' ? { vor: 'Kind' + i, geb: '14.03.2018', beziehung: 'leiblich' } : i ? { vor: 'Pat', geb: '01.02.1991' } : {}; Object.keys(T).forEach((k) => { if (!p[k]) p[k] = g[k] || T[k]; }); if (g.beziehung) p.beziehung = g.beziehung; p.jn.gesetzlich = 'ja'; if (p.rolle === 'kind') p.kindergeld = 'nein'; });
  Object.assign(a, { wohnen: a.wohnen || 'miete', personenWohnung: String(a.personen.length), pauschal: 'ja', pauschalmiete: '500', warmwasser: a.warmwasser || 'zentral', beginn: 'sofort' }); if (mehr) mehr(a); return a;
}
// Alle Seiten mit „Weiter“ durchgehen, ohne etwas anzutippen; bleibt eine Seite stehen, ist das Ergebnis die Seite mit dem Widerspruch
function durch() { const halt = {}; for (let k = 0; k < 40 && !/vorbereitet|Fast fertig/.test(titel()); k++) { const t = titel(); weiter(); if (titel() === t) { const u = knopf(UEBER); if (u) klick(u); else { if (halt[t]) { W.gehe('paket'); break; } halt[t] = $('.aw-meldung').textContent; klick(knopf('Später')); } if (titel() === t) break; } } return halt; }

const ALLEIN = { adults: 1, kids: 0, young: 0, miete: 500 }, KIND = Object.assign({}, ALLEIN, { kids: 1 }), PAAR = Object.assign({}, KIND, { adults: 2 });
const jn = (id, i) => (a) => (a.personen[i || 0].jn || {})[id], ein = (x) => (a) => a.personen.some((p) => (p.einnahmen || []).includes(x)) ? 'ja' : 'nein', vm = (id) => (a) => a.vermoegen[id];
// [Name, Angaben im Check, Fakt, Wert in der Akte, richtig]
const FAKTEN = [
  ['Lohn → arbeitet', { einkommen: [{ art: 'lohn', b: 900, p: 1 }] }, 'arbeit|arbeit|1|ja', (a) => a.personen[0].arbeit, 'ja'],
  ['Lohn Partner → arbeitet', { einkommen: [{ art: 'lohn', b: 900, p: 2 }] }, 'arbeit|arbeit|2|ja', (a) => (a.personen.find((p) => p.rolle === 'partner') || {}).arbeit, 'ja', [PAAR]],
  ['selbständig', { einkommen: [{ art: 'selbst', b: 900, p: 1 }] }, 'jn|selbstJetzt|1|ja', jn('selbstJetzt'), 'ja'],
  ...[['rente', 'Renten'], ['alg', 'Arbeitslosengeld'], ['kg', 'Krankengeld'], ['eg', 'Elterngeld'], ['unt', 'Unterhalt']].map(([k, x]) => ['Einkommen ' + x, { einkommen: [{ art: k, b: 300, p: 1 }] }, 'ein|' + x + '|1|ja', ein(x), 'ja']),
  ...[['kindergeld', 'Kindergeld'], ['wohngeld', 'Wohngeld'], ['kiz', 'Kinderzuschlag'], ['sozialamt', 'Sozialhilfe']].map(([k, x]) => ['bekommt schon ' + x, { bezug: { [k]: true } }, 'ein|' + x + '|0|ja', ein(x), 'ja']),
  ['bekommt schon Grundsicherungsgeld', { bezug: { grundsicherungsgeld: true } }, 'jn|bezug3Jahre|0|ja', (a) => a.personen.some((p) => p.jn.bezug3Jahre === 'ja') ? 'ja' : 'nein', 'ja'],
  ['Kindesunterhalt', { unterhalt: 250 }, 'ein|Unterhalt|K|ja', ein('Unterhalt'), 'ja', [KIND, PAAR]], ['Waisenrente', { waisen: 150 }, 'ein|Renten|K|ja', ein('Renten'), 'ja', [KIND, PAAR]],
  ['zahlt Unterhalt', { uzBetrag: 200 }, 'jn|zahltUnterhalt|1|ja', jn('zahltUnterhalt'), 'ja'],
  ...['schwanger', 'ernaehrung'].map((x) => [x, { [x]: true }, 'jn|' + x + '|0|ja', (a) => a.personen.some((p) => p.jn[x] === 'ja') ? 'ja' : 'nein', 'ja']),
  ['Behinderung', { bhPerson: 'erwNach25', gdb: '50' }, 'jn|behinderung|E|ja', (a) => a.personen.some((p) => p.jn.behinderung === 'ja') ? 'ja' : 'nein', 'ja'],
  ['kann unter 3 Stunden arbeiten', { emStd: 'unter3' }, 'jn|erwerbsfaehig|E|nein', (a) => a.personen.some((p) => p.jn.erwerbsfaehig === 'nein') ? 'nein' : 'ja', 'nein'],
  ['in Ausbildung', { ausbildung: 'ich' }, 'jn|schueler|1|ja', jn('schueler'), 'ja'],
  ['Auto', { autoWert: 3000 }, 'vm|auto|0|ja', vm('auto'), 'ja'], ['Vermögen', { vermoegen: 2000 }, 'vm|geld|0|ja', (a) => ['konto', 'sparen', 'bargeld'].some((x) => a.vermoegen[x] === 'ja') ? 'ja' : 'nein', 'ja']
];
for (const [name, check, fakt, lies, soll, nur] of FAKTEN) for (const basis of nur || [ALLEIN, KIND, PAAR]) for (const alt of [false, true]) {
  const state = Object.assign({}, basis, check), wo = `${name} (${basis.adults} Erw., ${basis.kids} Kind${alt ? ', Akte war schon da' : ''})`;
  let a = A.leer(); if (alt) { A.ausCheck(a, basis, PERSON, F, TAG); delete a.ausCheck; delete a.checkStand; a.personen.forEach((p) => { p.einnahmen = ['Keine']; p.arbeit = 'nein'; }); } else A.ausCheck(a, state, PERSON, F, TAG);
  grund(a); W.oeffnen(w, ctx(a, state)); const halt = durch(), offen = A.widersprueche(a, TAG).filter((x) => x.fakt === fakt);
  ck(wo + ': Fakt gemerkt', a.checkStand.fakten.includes(fakt), a.checkStand.fakten);
  ck(wo + ': steht richtig da oder ist ein sichtbarer Widerspruch', lies(a) === soll || (offen.length === 1 && Object.keys(halt).length > 0), [lies(a), offen, halt]);
  if (offen.length) {
    ck(wo + ': kein Speichern trotz Widerspruch', titel() === 'Fast fertig', titel()); klick(knopf('Jetzt ansehen')); const k = alle('[data-aw-fakt]').find((e) => e.getAttribute('data-aw-fakt') === fakt);
    ck(wo + ': Seite sagt „Im Check steht“', !!k && /Im Check steht: /.test(k.textContent) && !/undefined|null/.test(k.textContent), titel()); if (k) klick(knopf('Stimmt nicht mehr', k));
    ck(wo + ': „Stimmt nicht mehr“ löst den Widerspruch', !A.widersprueche(a, TAG).some((x) => x.fakt === fakt));
  }
}
{ const a = grund(A.ausCheck(A.leer(), KIND, PERSON, F, TAG)); W.oeffnen(w, ctx(a, KIND)); const h = durch(); ck('Gegenprobe ohne Fakten: keine Seite bleibt stehen, kein Hinweis', !Object.keys(h).length && titel() === 'Dein Antrag ist vorbereitet', [h, titel()]); }

// Andere Seiten: alleinerziehend + eigenes Kind → Elternteil außerhalb, UH3
const uh3 = (a) => A.formulare(a, TAG).some((x) => x.vordruck === 'UH3');
{ const a = grund(A.ausCheck(A.leer(), KIND, PERSON, F, TAG)); W.oeffnen(w, ctx(a, KIND)); durch();
  ck('alleinerziehend mit eigenem Kind: Elternteil außerhalb steht da, Anlage UH3 genannt', a.personen[0].jn.alleinerziehend === 'ja' && a.personen[1].jn.elternteilAussen === 'ja' && uh3(a) && /Anlage UH3/.test(w.textContent));
  W.oeffnen(w, ctx(a, KIND), 'lage'); klick(alle('[data-aw-frage="elternteilAussen"] button')[0]); weiter(); ck('abgewählt: Widerspruch, UH3 fehlt nicht still', /passen nicht zusammen/.test($('.aw-meldung').textContent) && A.widersprueche(a, TAG).some((x) => x.id === 'elternteilAussen'));
  klick(alle('[data-aw-frage="elternteilTot"] button')[0]); weiter(); ck('gestorben: kein Widerspruch, keine UH3', !A.widersprueche(a, TAG).length && !uh3(a) && a.personen[1].jn.elternteilAussen === 'nein');
  W.oeffnen(w, ctx(a, KIND), 'lage'); klick(alle('[data-aw-frage="elternteilTot"] button')[0]); ck('gestorben zurückgenommen: wieder außerhalb', a.personen[1].jn.elternteilAussen === 'ja' && uh3(a)); }
{ const S = Object.assign({}, PAAR), a = grund(A.ausCheck(A.leer(), S, PERSON, F, TAG)); W.oeffnen(w, ctx(a, S)); durch(); ck('Gegenprobe Paar mit gemeinsamem Kind: kein Elternteil außerhalb erfunden', a.personen[2].jn.elternteilAussen === 'nein' && !uh3(a)); 
  a.personen[2].beziehung = 'partnerkind'; delete a.personen[2].jn.elternteilAussen; delete a.gesehen; W.oeffnen(w, ctx(a, S)); durch(); ck('Kind nur der Partnerin oder des Partners: Elternteil außerhalb steht da', a.personen[2].jn.elternteilAussen === 'ja' && uh3(a)); }
// Arbeit, Selbständigkeit, Eigentum
{ const a = grund(A.ausCheck(A.leer(), ALLEIN, PERSON, F, TAG), (x) => { x.personen[0].arbeit = 'ja'; x.personen[0].jn.selbstJetzt = 'ja'; x.wohnen = 'eigentum'; }); W.oeffnen(w, ctx(a, ALLEIN)); durch();
  ck('jetzt angestellt, selbständig, Eigentum: auf den anderen Seiten nie „nein“', a.personen[0].jn.angestellt5Jahre === 'ja' && a.personen[0].jn.selbst5Jahre === 'ja' && a.vermoegen.selbstImHaushalt === 'ja' && a.vermoegen.eigenheim === 'ja', a.vermoegen); }
// Kindergeld (Entscheidung 25.12.2026): Kind unter 25, nichts im Check → ausdrücklich fragen, „Weiter“ beantwortet es nie
{ const frisch = (state, mehr) => { const a = grund(A.ausCheck(A.leer(), state, PERSON, F, TAG), mehr); a.personen.forEach((p) => { delete p.kindergeld; }); return a; };
  const wahl = (t, i) => klick(knopf(t, alle('[data-aw-wahl="kindergeld"]')[i || 0])), ek = (a, i) => A.eintraege(a, 'EK', i || 0, TAG).filter((e) => /^chbxEinnahme/.test(e.feld)).map((e) => e.feld), offen = (a) => A.fehlende(a, TAG).filter((x) => x.id === 'kindergeld').length;
  let a = frisch(KIND); W.oeffnen(w, ctx(a, KIND), 'einnahmen'); ck('Kindergeld: Frage mit Namen und vier Antworten', /Bekommst du Kindergeld für Kind1\?/.test(w.textContent) && alle('[data-aw-wahl="kindergeld"] button').map((b) => b.textContent).join() === 'Ja,Nein, aber jemand außerhalb,Nein,Beantragt,Weiß ich nicht');
  weiter(); ck('Kindergeld: „Weiter“ beantwortet es nicht, Seite bleibt', titel() === 'Wer bekommt dieses Geld?' && !a.personen[1].kindergeld && offen(a) === 1); klick(knopf(UEBER)); ck('Kindergeld übersprungen: Lücke, im Formular weder „Kindergeld“ noch „Keine“', offen(a) === 1 && ek(a).length === 0 && A.vonHand(a, 'EK', 0, TAG).includes('kindergeld'), ek(a));
  W.oeffnen(w, ctx(a, KIND), 'einnahmen'); wahl('Weiß ich nicht'); weiter(); ck('Weiß ich nicht: weiter, aber nicht „Keine“, Liste von Hand nennt es', titel() !== 'Wer bekommt dieses Geld?' && !offen(a) && !ek(a).length && A.vonHand(a, 'EK', 0, TAG).includes('kindergeld'), titel());
  W.oeffnen(w, ctx(a, KIND), 'einnahmen'); wahl('Nein'); weiter(); ck('Nein: „Keine“ darf stehen', ek(a).join() === 'chbxEinnahmeKeine' && !A.vonHand(a, 'EK', 0, TAG).includes('kindergeld'), ek(a));
  W.oeffnen(w, ctx(a, KIND), 'einnahmen'); wahl('Ja'); ck('Ja, eine Person kommt in Frage: sichtbar angetippt und im Formular', knopf('Mira', $('[data-aw-frage="Kindergeld"]')).getAttribute('aria-pressed') === 'true' && ek(a).join() === 'chbxEinnahmeKindergeld'); wahl('Nein'); ck('Ja zurückgenommen: Kindergeld wieder weg', !A.bekommtKindergeld(a)); weiter();
  delete a.personen[0].jn.andereLeistung; durch(); ck('Aufbau: andere Leistungen „nein“', a.personen[0].jn.andereLeistung === 'nein'); W.oeffnen(w, ctx(a, KIND), 'einnahmen'); wahl('Beantragt'); weiter();
  ck('Beantragt: „andere Leistungen beantragt“ steht da und wird noch einmal gezeigt, kein Kreuz bei Kindergeld', titel() === 'Auf wen trifft das zu?' && a.personen[0].jn.andereLeistung === 'ja' && !ek(a).includes('chbxEinnahmeKindergeld'), titel());
  a = frisch(PAAR); W.oeffnen(w, ctx(a, PAAR), 'einnahmen'); wahl('Ja'); weiter(); ck('Paar, Ja ohne Person: Widerspruch, SoLo rät nicht', titel() === 'Wer bekommt dieses Geld?' && /wer es bekommt/.test($('.aw-meldung').textContent) && !A.bekommtKindergeld(a), $('.aw-meldung').textContent); klick(knopf('Pat', $('[data-aw-frage="Kindergeld"]'))); weiter(); ck('Paar: Person angetippt, weiter', !A.widersprueche(a, TAG).some((x) => x.id === 'Kindergeld') && ek(a, 1).includes('chbxEinnahmeKindergeld'));
  a = frisch(PAAR); a.personen.forEach((p) => { if (p.rolle !== 'kind') p.jn.andereLeistung = 'nein'; }); W.oeffnen(w, ctx(a, PAAR), 'einnahmen'); wahl('Beantragt'); ck('Paar, Beantragt gegen zweimal „nein“: Widerspruch', A.widersprueche(a, TAG).some((x) => x.id === 'andereLeistung'));
  // [aw-kg-aussen] K1: Kindergeld bekommt der andere Elternteil außerhalb
  for (const [S, antwort] of [[KIND, 'Nein, aber jemand außerhalb'], [PAAR, 'Ja, aber jemand außerhalb']]) for (const vorher of ['', 'Ja', 'Nein', 'Beantragt', 'Weiß ich nicht']) {
    const x = frisch(S), wo = `[aw-kg-aussen] ${S.adults} Erw., vorher „${vorher}“`; W.oeffnen(w, ctx(x, S), 'einnahmen'); ck(wo + ': Frage', (S.adults === 1 ? /Bekommst du Kindergeld für Kind1\?/ : /Bekommt jemand bei euch im Haushalt Kindergeld für Kind2\?/).test(w.textContent));
    if (vorher) { wahl(vorher); weiter(); W.oeffnen(w, ctx(x, S), 'einnahmen'); } wahl(antwort); weiter(); W.gehe('einnahmen'); weiter();
    ck(wo + ': wie Nein, kein Widerspruch, nichts offen', titel() !== 'Wer bekommt dieses Geld?' && !A.widersprueche(x, TAG).some((y) => y.seite === 'einnahmen') && !offen(x) && !A.bekommtKindergeld(x) && ek(x).join() === 'chbxEinnahmeKeine' && !A.vonHand(x, 'EK', 0, TAG).includes('kindergeld'), [titel(), ek(x)]);
    const S2 = Object.assign({}, S, { bezug: { kindergeld: true } }); W.oeffnen(w, ctx(x, S2)); ck(wo + ': auch nicht, wenn im Check später Kindergeld steht', !A.widersprueche(x, TAG).some((y) => /Kindergeld/.test(y.fakt || y.id)));
  }
  a = frisch(KIND); W.oeffnen(w, ctx(a, KIND), 'einnahmen'); wahl('Ja'); klick(knopf('Mira', $('[data-aw-frage="Kindergeld"]'))); weiter(); ck('[aw-kg-aussen] Ja, Kreuz weggenommen: Meldung nennt „jemand außerhalb“', /jemand außerhalb/.test($('.aw-meldung').textContent), $('.aw-meldung').textContent); wahl('Nein, aber jemand außerhalb'); weiter(); ck('[aw-kg-aussen] danach geht es weiter', titel() !== 'Wer bekommt dieses Geld?');
  // Einziges Kind entfernt: automatisches Kreuz weg, mit „Rückgängig“ wieder da; selbst Angetipptes bleibt
  a = frisch(KIND); W.oeffnen(w, ctx(a, KIND), 'einnahmen'); wahl('Ja'); W.gehe('haushalt'); klick(knopf('Entfernen')); ck('Kind entfernt: automatisches Kindergeld weg', !A.bekommtKindergeld(a)); klick(knopf('Rückgängig')); ck('Rückgängig: Kindergeld wieder da', A.bekommtKindergeld(a) && a.personen[1].kindergeld === 'ja');
  a = frisch(KIND); W.oeffnen(w, ctx(a, KIND), 'einnahmen'); klick(knopf('Mira', $('[data-aw-frage="Kindergeld"]'))); W.gehe('haushalt'); klick(knopf('Entfernen')); ck('selbst angetippt bleibt', A.bekommtKindergeld(a));
  // Eigene Rente des Elternteils, Waisenrente bei Kindern unter und ab 15: trotzdem fragen
  { const S = Object.assign({}, KIND, { kids: 2, waisen: 200, einkommen: [{ art: 'rente', b: 500, p: 1 }] }), baue = () => frisch(S, (x) => { x.personen[2].geb = '01.03.2010'; x.personen.forEach((p) => { p.kindergeld = 'nein'; }); }), waise = (x) => A.widersprueche(x, TAG).some((y) => y.fakt === 'ein|Renten|K|ja');
    for (const [name, i] of [['Kind1', 0], ['Kind2', 2]]) { const x = baue(); W.oeffnen(w, ctx(x, S), 'einnahmen'); x.personen.forEach((p) => { if (p.rolle === 'kind') p.kindergeld = 'nein'; }); weiter(); ck('eigene Rente, Waisenrente: fragt trotzdem (' + name + ')', waise(x) && !!knopf('Für ' + name)); klick(knopf('Für ' + name)); weiter(); ck('beantwortet für ' + name, !waise(x) && x.personen[i].einnahmen.includes('Renten') && (i === 2 || !(x.personen[2].einnahmen || []).includes('Renten')), x.personen.map((p) => p.einnahmen)); } }
  const gefragt = (state, mehr) => { const x = frisch(state, mehr); return A.kindergeldFragen(x, TAG).length; };
  ck('Gefragt: 24 ja, 25 nein, ohne Kind nein, zwei Kinder zweimal, im Check angegeben nein', gefragt(KIND, (x) => { x.personen[1].geb = '16.01.2002'; }) === 1 && gefragt(KIND, (x) => { x.personen[1].geb = '15.01.2002'; }) === 0 && gefragt(ALLEIN) === 0 && gefragt(Object.assign({}, KIND, { kids: 2 })) === 2 && gefragt(Object.assign({}, KIND, { bezug: { kindergeld: true } })) === 0);
}
// Konto
const IBAN = 'DE89370400440532013000', PRIV = { iban: IBAN, personen: {} };
{ let a = grund(A.ausCheck(A.leer(), ALLEIN, PERSON, F, TAG)); W.oeffnen(w, ctx(a, ALLEIN, { privat: KOPIE(PRIV) })); durch(); ck('IBAN bekannt: Konto steht unter Vermögen', a.vermoegen.konto === 'ja');
  a = grund(A.ausCheck(A.leer(), ALLEIN, PERSON, F, TAG)); W.oeffnen(w, ctx(a, ALLEIN)); durch(); ck('ohne IBAN: kein Konto', a.vermoegen.konto === 'nein' && titel() === 'Dein Antrag ist vorbereitet');
  let geholt = 0; W.oeffnen(w, ctx(a, ALLEIN, { pdf: { lib: () => { geholt++; return Promise.resolve({}); }, vordruck: () => Promise.resolve(null), ausgeben: () => {} } })); const f = $('[data-aw-privat="iban"]'); f.value = IBAN; f.dispatchEvent(new dom.window.Event('input', { bubbles: true })); klick($('.aw-unten .aw-weiter'));
  ck('IBAN erst am Ende eingetragen, vorher „kein Konto“: kein Speichern, Hinweis', geholt === 0 && /passen nicht zusammen/.test($('.aw-meldung').textContent) && titel() === 'Fast fertig'); ck('N1: Karte „Konto und Nummern“ bleibt bei diesem Widerspruch sichtbar und offen', !!$('.aw-privat') && $('.aw-privat').open && !!$('[data-aw-privat="inhaber"]')); klick(knopf('Jetzt ansehen')); weiter(); ck('Vermögen: Satz erklärt die IBAN', /IBAN eingetragen/.test($('.aw-meldung').textContent), titel());
  const inh = $('.aw-konto [data-aw="inhaber"]'); inh.value = 'Pat Anders'; inh.dispatchEvent(new dom.window.Event('input', { bubbles: true })); weiter(); ck('N1: Name dort eingetragen, keine Sackgasse, Konto bleibt „nein“', titel() === 'Dein Antrag ist vorbereitet' && a.vermoegen.konto === 'nein', [titel(), a.vermoegen.konto]);
  ck('Konto von jemand anderem: kein Widerspruch', !A.widersprueche(a, TAG, { iban: IBAN, inhaber: 'Pat Anders' }).length && A.widersprueche(a, TAG, { iban: IBAN, inhaber: 'mira beispiel' }).length === 1); }
// Aufenthaltstitel nie über „Weiter“
{ const a = grund(A.ausCheck(A.leer(), KIND, PERSON, F, TAG), (x) => { x.personen.forEach((p) => { p.staat = 'syrisch'; }); }); W.oeffnen(w, ctx(a, KIND), 'aufenthalt'); weiter();
  ck('Aufenthaltstitel: „Weiter“ beantwortet nichts, je Person Ja/Nein', a.personen.every((p) => !p.jn.aufenthalt) && a.personen.every((p) => p.jn.asylblg === 'nein') && alle('[data-aw-wahl="aufenthalt"]').length === 2 && /2 Angaben fehlen/.test($('.aw-meldung').textContent), [a.personen.map((p) => p.jn), $('.aw-meldung').textContent]);
  klick(knopf(UEBER)); durch(); ck('übersprungen: bleibt im Formular leer', !A.eintraege(a, 'HA', 0, TAG).some((e) => e.feld === 'rbtnAufenthalt') && !A.eintraege(a, 'KI', 1, TAG).some((e) => e.feld === 'rbtnAufenthalt') && A.fehlende(a, TAG).filter((x) => x.id === 'aufenthalt').length === 2);
  W.oeffnen(w, ctx(a, KIND), 'aufenthalt'); klick(knopf('Ja', alle('[data-aw-wahl="aufenthalt"]')[0])); klick(knopf('Nein', alle('[data-aw-wahl="aufenthalt"]')[1])); ck('eigene Antwort je Person', a.personen[0].jn.aufenthalt === 'ja' && a.personen[1].jn.aufenthalt === 'nein'); }

// M1: Check später geändert
{ const S1 = Object.assign({}, KIND, { bezug: { kindergeld: true } }), a = grund(A.ausCheck(A.leer(), S1, PERSON, F, TAG)); W.oeffnen(w, ctx(a, S1)); durch(); ck('M1 Aufbau: fertig', titel() === 'Dein Antrag ist vorbereitet', titel());
  W.oeffnen(w, ctx(a, S1)); ck('M1 unverändert: kein Hinweis, Paket', titel() === 'Dein Antrag ist vorbereitet');
  const vorher = KOPIE(a.personen), S2 = { adults: 2, kids: 2, young: 0, miete: 500, wohnart: 'eigentum', bezug: { wohngeld: true } }; W.oeffnen(w, Object.assign(ctx(a, S2), { check: { state: S2, person: Object.assign({}, PERSON, { strasse: 'Neue Str. 9' }), teile: F } }));
  ck('M1 geändert: Haushalt wieder offen, Hinweis, nichts ersetzt', titel() === 'Wer gehört zum Haushalt?' && /Im Check sind es zwei Erwachsene, hier steht nur eine/.test(w.textContent) && /Im Check sind es 2 Kinder, hier steht nur eins/.test(w.textContent) && a.personen.length === vorher.length && a.personen[0].str === 'Musterweg' && a.wohnen === 'miete' && a.personen[0].einnahmen.join() === 'Kindergeld', w.textContent);
  weiter(); ck('M1 Haushalt: „Weiter“ wartet auf die Antwort', titel() === 'Wer gehört zum Haushalt?'); klick(knopf('Ja, stimmt so')); klick(knopf('Ja, stimmt so')); weiter(); ck('M1 Anschrift', titel() === 'Wo wohnst du?' && /Im Check steht jetzt: Neue Str\. 9/.test(w.textContent), titel()); weiter();
  ck('M1 Einnahmen: neu und gestrichen', titel() === 'Wer bekommt dieses Geld?' && /Im Check steht jetzt nicht mehr: Kindergeld/.test(w.textContent) && /Im Check steht: Wohngeld/.test(w.textContent), titel()); weiter(); ck('M1 neuer Bezug: nicht über Weiter', titel() === 'Wer bekommt dieses Geld?'); klick(knopf('Mira', $('[data-aw-frage="Wohngeld"]'))); weiter();
  ck('M1 Wohnen', titel() === 'Wohnung und Kosten' && /Im Check steht jetzt: Eigenes Haus/.test(w.textContent), titel()); weiter(); ck('M1 alles gesehen: fertig', titel() === 'Dein Antrag ist vorbereitet', titel());
  W.oeffnen(w, Object.assign(ctx(a, S2), { check: { state: S2, person: Object.assign({}, PERSON, { strasse: 'Neue Str. 9' }), teile: F } })); ck('M1 kein zweites Mal', titel() === 'Dein Antrag ist vorbereitet'); }

// M3: Entfernen rückgängig
{ const a = grund(A.ausCheck(A.leer(), Object.assign({}, KIND, { kids: 2 }), PERSON, F, TAG)); let platz = null; const S = Object.assign({}, KIND, { kids: 2 });
  W.oeffnen(w, ctx(a, S, { privat: { personen: { [a.personen[1].id]: { steuer: '86095742719' } } }, speichernPrivat: (x) => { platz = KOPIE(x); } })); durch(); const vorher = JSON.stringify(a.personen);
  W.oeffnen(w, ctx(a, S, { privat: { personen: { [a.personen[1].id]: { steuer: '86095742719' } } }, speichernPrivat: (x) => { platz = KOPIE(x); } }), 'haushalt'); klick(alle('button').filter((b) => b.textContent === 'Entfernen')[0]);
  ck('Entfernt: Rückgängig wird angeboten, Nummern weg', a.personen.length === 2 && !!knopf('Rückgängig') && !JSON.stringify(platz).includes('86095742719')); klick(knopf('Rückgängig'));
  ck('Rückgängig: Person, Stelle, Antworten und Nummern wieder da', JSON.stringify(a.personen) === vorher && JSON.stringify(platz).includes('86095742719') && a.personenWohnung === '3' && !knopf('Rückgängig'), [a.personen.length, a.personenWohnung]);
  klick(alle('button').filter((b) => b.textContent === 'Entfernen')[0]); klick(knopf('Ja, stimmt so')); weiter(); W.gehe('haushalt'); ck('Nach dem Verlassen der Seite kein Rückgängig mehr', !knopf('Rückgängig')); }
{ const S = PAAR, a = grund(A.ausCheck(A.leer(), S, PERSON, F, TAG)); W.oeffnen(w, ctx(a, S), 'haushalt'); klick(knopf('Entfernen')); klick(knopf('+ Partnerin oder Partner')); ck('Partner entfernt, neuer dazu: kein Rückgängig, nie zwei Partner', !knopf('Rückgängig') && a.personen.filter((p) => p.rolle === 'partner').length === 1); }
{ const a = A.ausCheck(A.leer(), ALLEIN, {}, F, TAG); a.personen[0].vor = 'Mira'; A.ausCheck(a, ALLEIN, PERSON, F, TAG); ck('Nachname fehlt noch: kein Hinweis „Im Check steht jetzt“ zum Namen', !A.checkHinweise(a, 'haushalt', TAG).some((h) => h.k === 'name')); a.personen[0].nach = 'Anders'; A.ausCheck(a, ALLEIN, Object.assign({}, PERSON, { name: 'Mira B.' }), F, TAG); ck('Gegenprobe: anderer Name wird gemeldet', A.checkHinweise(a, 'haushalt', TAG).some((h) => h.k === 'name')); }

// Fehlerart „Fakt meint eine Person, die der Vordruck nicht oder woanders fragt“ (Prüfer-Funde N2, N3), Marke [aw-wer]: jeder Fakt aus dem Check × Haushalt × Alter der Kinder.
// Erwartung hier unabhängig vom Code: wer im Check gemeint ist und wo der Vordruck fragt (unter 15 Anlage KI, 15 bis 24 WEP und EK, ab 25 gar nicht)
{ const GEB = { 8: '01.03.2018', 14: '16.01.2012', 15: '15.01.2012', 17: '16.01.2009', 20: '01.03.2006', 26: '01.03.2000' }, erw = (p) => p.rolle !== 'kind', jung = (p) => p.x < 15, mittel = (p) => p.x >= 15 && p.x < 25, ab18 = (p) => p.x >= 18, KIFRAGT = ['ernaehrung', 'schueler', 'bezug3Jahre'];
  const M = [ // Check, Art, Frage, Antwort, gemeint
    [{ einkommen: [{ art: 'lohn', b: 900, p: 1 }] }, 'arbeit', 'arbeit', 'ja', (p) => p.rolle === 'ich'], [{ einkommen: [{ art: 'lohn', b: 900, p: 2 }] }, 'arbeit', 'arbeit', 'ja', (p) => p.rolle === 'partner'], [{ einkommen: [{ art: 'selbst', b: 9, p: 1 }] }, 'jn', 'selbstJetzt', 'ja', (p) => p.rolle === 'ich'],
    [{ einkommen: [{ art: 'rente', b: 9, p: 1 }] }, 'ein', 'Renten', 'ja', (p) => p.rolle === 'ich'], [{ einkommen: [{ art: 'alg', b: 9, p: 2 }] }, 'ein', 'Arbeitslosengeld', 'ja', (p) => p.rolle === 'partner'], [{ uzBetrag: 9 }, 'jn', 'zahltUnterhalt', 'ja', (p) => p.rolle === 'ich'],
    [{ bhPerson: 'minder' }, 'jn', 'behinderung', 'ja', (p) => !erw(p) && p.x < 18], [{ bhPerson: 'erwVor25', gdb: '80' }, 'jn', 'behinderung', 'ja', (p) => !erw(p) && ab18(p)], [{ bhPerson: 'erwNach25' }, 'jn', 'behinderung', 'ja', (p) => erw(p) || ab18(p)], [{ gdb: '50' }, 'jn', 'behinderung', 'ja', () => true],
    [{ emStd: 'unter3' }, 'jn', 'erwerbsfaehig', 'nein', (p) => erw(p) || ab18(p)], [{ schwanger: true }, 'jn', 'schwanger', 'ja', (p) => erw(p) || p.x >= 12], [{ ernaehrung: true }, 'jn', 'ernaehrung', 'ja', () => true], [{ ausbildung: 'ich' }, 'jn', 'schueler', 'ja', (p) => p.rolle === 'ich'], [{ ausbildung: 'kind' }, 'jn', 'schueler', 'ja', (p) => !erw(p)], [{ ausbildung: 'kindBetrieb' }, 'jn', 'schueler', 'ja', (p) => !erw(p)],
    [{ bezug: { grundsicherungsgeld: true } }, 'jn', 'bezug3Jahre', 'ja', () => true], [{ unterhalt: 200 }, 'ein', 'Unterhalt', 'ja', (p) => !erw(p)], [{ waisen: 200 }, 'ein', 'Renten', 'ja', (p) => !erw(p)]];
  let faelle = 0;
  for (const [check, art, id, soll, gemeint] of M) for (const adults of [1, 2]) for (const alter of [[], [8], [14], [15], [17], [20], [26], [8, 16.5], [8, 20]]) {
    const kinder = alter.map((x) => (x === 16.5 ? 17 : x)), S = Object.assign({ adults, kids: kinder.length, young: 0, miete: 500 }, check);
    if ((check.einkommen || []).some((e) => e.p === 2) && adults === 1) continue;
    const neu = () => { const a = A.ausCheck(A.leer(), S, PERSON, F, TAG); let k = 0; a.personen.forEach((p) => { if (p.rolle === 'kind') p.geb = GEB[kinder[k++]]; }); return grund(a); };
    const a = neu(), pp = a.personen.map((p) => ({ rolle: p.rolle, x: A.alter(p.geb, TAG) })), G = pp.map((p, i) => i).filter((i) => gemeint(pp[i])), wo = `[aw-wer] ${JSON.stringify(check)}, ${adults} Erw., Kinder ${kinder.join('/') || '–'}`; faelle++;
    // Wo steht die Antwort für die gemeinte Person? [Personen] oder [] = der Vordruck fragt sie nicht
    const platz = (i) => { const p = pp[i]; if (erw(p) || mittel(p)) return [i]; if (!jung(p)) return []; return art === 'ein' ? pp.map((q, k) => k).filter((k) => erw(pp[k])) : KIFRAGT.includes(id) ? [i] : []; };
    const lies = (x, i) => { const p = x.personen[i]; return art === 'arbeit' ? p.arbeit : art === 'jn' ? (p.jn || {})[id] : (p.einnahmen || []).includes(id) ? 'ja' : 'nein'; }, gefragt = [...new Set(G.flatMap(platz))];
    const falsch = (x) => x.personen.map((p, i) => i).filter((i) => lies(x, i) === soll && !gefragt.includes(i)), streit = (x) => A.widersprueche(x, TAG).filter((y) => y.fakt);
    const folge = art === 'jn' && id === 'schueler' && kinder.some((k) => k >= 7 && k < 15); // Schulkind wird unabhängig vom Check vorausgefüllt
    if (!folge) ck(wo + ': nie bei einer nicht gemeinten Person vorausgefüllt', !falsch(a).length, falsch(a));
    W.oeffnen(w, ctx(a, S)); durch(); const richtig = gefragt.some((i) => lies(a, i) === soll), st = streit(a);
    ck(wo + (gefragt.length ? ': über „Weiter“ nie still das Gegenteil' : ': gemeinte Person wird nicht gefragt, kein Widerspruch'), gefragt.length ? richtig || st.length === 1 : !st.length, [gefragt, st]);
    if (!st.length) continue;
    for (const i of G) { // jede gemeinte Person lässt sich angeben, ohne etwas Falsches anzukreuzen
      const x = KOPIE(a); W.oeffnen(w, ctx(x, S), st[0].seite); const karte = $('[data-aw-fakt]'), name = String(x.personen[i].vor), k = knopf('Gemeint ist ' + name, karte) || knopf('Für ' + name, karte), frage = $(`[data-aw-frage="${id}"]`), ziel = platz(i);
      ck(wo + ', gemeint ' + name + ': Weg vorhanden', !!k || (!!frage && ziel.length > 0 && !!knopf(x.personen[ziel[0]].vor, frage))); if (k) klick(k); if (streit(x).length || !k) { const f = $(`[data-aw-frage="${id}"]`), z = f && ziel.length && knopf(x.personen[ziel[0]].vor, f); if (z && lies(x, ziel[0]) !== soll) klick(z); }
      ck(wo + ', gemeint ' + name + ': gelöst, Kreuz nur dort, wo der Vordruck diese Person fragt', !streit(x).length && (ziel.length ? ziel.some((z) => lies(x, z) === soll) : true) && x.personen.every((p, z) => ziel.includes(z) || lies(x, z) !== soll || lies(a, z) === soll), [streit(x), ziel]);
    }
  }
  ck('[aw-wer] genug Fälle geprüft', faelle > 300, faelle);
}
// [aw-seit] „Seit wann?“ gehört zum Familienstand: getrennt → geschieden übernimmt nie still das Trennungsdatum
{ const DAT = '01.02.2020', feldD = (a) => A.eintraege(a, 'HA', 0, TAG).filter((e) => e.feld === 'dateGetrennt').map((e) => e.wert).join(), seitI = () => $('[data-aw="getrenntSeit"]');
  for (const alt of ['getrennt', 'geschieden', 'aufgehoben']) for (const neu of ['getrennt', 'geschieden', 'aufgehoben']) for (const alteAkte of [false, true]) {
    const wo = `[aw-seit] ${alt} → ${neu}${alteAkte ? ' (Akte ohne Stand)' : ''}`, a = grund(A.ausCheck(A.leer(), ALLEIN, PERSON, F, TAG)), p = a.personen[0]; if (alteAkte) { p.familienstand = neu; p.getrenntSeit = DAT; } else { p.familienstand = alt; W.oeffnen(w, ctx(a, ALLEIN), 'familie'); seitI().value = DAT; seitI().dispatchEvent(new dom.window.Event('input', { bubbles: true })); ck(wo + ': eingetragen', feldD(a) === DAT); p.familienstand = neu; }
    const gilt = !alteAkte && alt === neu; W.oeffnen(w, ctx(a, ALLEIN), 'familie'); ck(wo + ': nur beim selben Stand im Formular', feldD(a) === (gilt ? DAT : '') && seitI().value === (gilt ? DAT : '') && A.fehlende(a, TAG).some((x) => x.id === 'getrenntSeit') === !gilt, [feldD(a), seitI().value]); if (gilt) continue;
    weiter(); ck(wo + ': „Weiter“ übernimmt es nicht, altes Datum steht zum Bestätigen da und ist nicht gelöscht', titel() === 'Familienstand' && !feldD(a) && /Bisher stand hier der 01\.02\.2020/.test(w.textContent) && p.getrenntSeit === DAT); klick(knopf('Ja, dieses Datum stimmt')); ck(wo + ': bestätigt', feldD(a) === DAT && !knopf('Ja, dieses Datum stimmt'));
    if (!alteAkte) { p.familienstand = alt; ck(wo + ' → zurück: wieder nur nach Bestätigung', !feldD(a) && A.seitAlt(p, TAG) === DAT); }
  }
}
// [aw-umzug] Miete und Wohnung gehören zur Anschrift: Nach einem Umzug nie still im Antrag, egal wo die Anschrift geändert wurde
{ const N = require(path.join(SRC, 'akte-anlagen.js')), S = Object.assign({}, KIND), P2 = Object.assign({}, PERSON, { strasse: 'Neue Allee 9', ort: '90402 Nürnberg' });
  const fertig = (mehr) => { const a = grund(A.ausCheck(A.leer(), S, PERSON, F, TAG), (x) => { Object.assign(x, { pauschal: 'nein', grundmiete: '430', nebenkosten: '100', heizkosten: '90', sonstigeKosten: 'nein' }); delete x.pauschalmiete; x.personen[1].kindergeld = 'nein'; if (mehr) mehr(x); }); W.oeffnen(w, ctx(a, S)); durch(); a.wba = { stand: TAG, haushaltStimmt: 'ja', wohnungStimmt: 'ja' }; return a; };
  const spur = (a) => ['HA', 'KDU'].flatMap((v) => A.eintraege(a, v, 0, TAG)).concat(N.eintraege(a, 'WBA', 0, TAG)).filter((e) => /Bedarf|AnzahlPersonen|chbxWohnenMiete|chbxWohnenEigentum|chbxWasser|rbtnMiete|rbtnEigentum/.test(e.feld)).map((e) => e.feld), betraege = (a) => [a.grundmiete, a.nebenkosten, a.heizkosten].join();
  { const a = fertig(); ck('[aw-umzug] Aufbau: fertig, Miete in KDU und Weiterbewilligung', titel() === 'Dein Antrag ist vorbereitet' && spur(a).filter((f) => f === 'numfBedarfGrundmiete').length === 2 && A.wohnungGilt(a), [titel(), spur(a)]); }
  const setzt = (id, v) => { const e = $(`[data-aw="${id}"]`); e.value = v; e.dispatchEvent(new dom.window.Event('input', { bubbles: true })); };
  const WEGE = { // wo wird die Anschrift geändert?
    'im Jobcenter-Antrag': (a) => { W.oeffnen(w, ctx(a, S), 'adresse'); setzt('str', 'Neue Allee'); setzt('nr', '9'); setzt('plz', '90402'); setzt('ort', 'Nürnberg'); weiter(); },
    'im Check geändert und danach hier berichtigt': (a) => { const k = Object.assign(ctx(a, S), { check: { state: S, person: P2, teile: F } }); W.oeffnen(w, k); ck('[aw-umzug] Check: Hinweis auf die neue Anschrift', /Im Check steht jetzt: Neue Allee 9/.test(w.textContent), titel()); setzt('str', 'Neue Allee'); setzt('nr', '9'); setzt('plz', '90402'); setzt('ort', 'Nürnberg'); weiter(); },
    'in einem anderen Antrag (dieselbe Akte)': (a) => { Object.assign(a.personen[0], { str: 'Neue Allee', nr: '9', plz: '90402', ort: 'Nürnberg' }); a.kiz = { wohnFuer: 'Neue Allee 9, 90402 Nürnberg' }; W.oeffnen(w, ctx(a, S)); },
    'nur die Hausnummer': (a) => { a.personen[0].nr = '40'; W.oeffnen(w, ctx(a, S)); },
    'erst Hausnummer gelöscht, dann eine andere': (a) => { a.personen[0].nr = ''; W.oeffnen(w, ctx(a, S)); ck('[aw-umzug] nur gelöscht: keine Umzugsfrage', !A.umzugOffen(a)); a.personen[0].nr = '7'; W.oeffnen(w, ctx(a, S)); },
    'kein fester Wohnsitz mehr': (a) => { a.personen[0].jn.keinWohnsitz = 'ja'; W.oeffnen(w, ctx(a, S)); }
  };
  for (const [name, tun] of Object.entries(WEGE)) for (const andere of [true, false]) {
    const wo = `[aw-umzug] ${name}, ${andere ? 'andere Wohnung' : 'nur anders geschrieben'}`, a = fertig(), alt = betraege(a); tun(a); W.gehe('wohnen');
    ck(wo + ': Frage mit alter und neuer Anschrift', /Ist das eine andere Wohnung\?/.test(w.textContent) && /Bisher: Musterweg 4, 91054 Musterstadt/.test(w.textContent) && !$('[data-aw="grundmiete"]'), w.textContent.slice(0, 200));
    ck(wo + ': bis zur Antwort nichts von der Wohnung eingetragen, nichts gelöscht', !spur(a).length && betraege(a) === alt && A.formulare(a, TAG).some((x) => x.vordruck === 'KDU') && N.fehlende(a, 'WBA', 0, TAG).some((x) => x.id === 'umgezogen'), spur(a));
    weiter(); ck(wo + ': „Weiter“ beantwortet es nicht', A.umzugOffen(a) && /andere Wohnung/.test($('.aw-meldung').textContent)); W.gehe('paket'); klick($('.aw-unten .aw-weiter')); ck(wo + ': kein Speichern', titel() === 'Fast fertig'); W.gehe('wohnen');
    klick(knopf(andere ? 'Ja, andere Wohnung' : 'Nein, nur anders geschrieben'));
    if (!andere) { ck(wo + ': alles gilt weiter, keine zweite Frage', A.wohnungGilt(a) && spur(a).filter((f) => f === 'numfBedarfGrundmiete').length === 2 && !A.widersprueche(a, TAG).length, spur(a)); continue; }
    ck(wo + ': Beträge sichtbar, noch nichts eingetragen', $('[data-aw="grundmiete"]').value === '430' && /bisherigen Wohnung/.test(w.textContent) && !spur(a).length); setzt('grundmiete', '555'); weiter();
    ck(wo + ': nach „Weiter“ bestätigt; neue Miete in KDU, Weiterbewilligung fragt eigens nach', A.wohnungGilt(a) && A.eintraege(a, 'KDU', 0, TAG).some((e) => e.feld === 'numfBedarfGrundmiete' && e.wert === '555,00') && !N.eintraege(a, 'WBA', 0, TAG).some((e) => /BedarfGrundmiete/.test(e.feld)) && N.fehlende(a, 'WBA', 0, TAG).some((x) => x.id === 'wohnungStimmt'), titel());
    W.oeffnen(w, ctx(a, S)); ck(wo + ': nicht noch einmal gefragt', A.wohnungGilt(a));
  }
  for (const [str, nr, ort] of [['Musterweg', ' 4', 'Musterstadt'], ['musterweg 4', '', 'Musterstadt'], ['Muster-Weg', '4', 'MUSTERSTADT']]) { const a = fertig(); Object.assign(a.personen[0], { str, nr, ort }); ck(`[aw-umzug] nur andere Schreibweise „${str}${nr}“: keine Frage`, A.wohnungGilt(a)); }
  { const a = A.leer(); Object.assign(a.personen[0], { str: 'Neue Allee', nr: '9', plz: '90402', ort: 'Nürnberg' }); Object.assign(a, { wohnen: 'miete', pauschal: 'nein', grundmiete: '430', kiz: { wohnFuer: 'Musterweg 4, 91054 Musterstadt' } }); ck('[aw-umzug] Miete nur in einem anderen Antrag eingegeben, dort andere Anschrift gemerkt: gefragt', A.umzugOffen(a) && !A.eintraege(a, 'KDU', 0, TAG).some((e) => /Bedarf/.test(e.feld))); }
  // Ganze Art: Anschrift geändert, dann jeder Vordruck, jedes Blatt und jedes Schreiben aller Anträge. Beträge 551 bis 555 kommen nur aus der alten Wohnung
  { const fs = require('fs'), V = require(path.join(SRC, 'fragen', 'verzeichnis.js')), T = fs.readdirSync(path.join(SRC, 'fragen')).map((f) => require(path.join(SRC, 'fragen', f))).filter((t) => t.antrag), ALT = /(^|[^\d])55[1-5](,00)?([^\d]|$)/, zentral = /zentral|ww_/i;
    const alt = (mehr) => { const a = fertig((x) => { Object.assign(x, { grundmiete: '551', nebenkosten: '552', heizkosten: '553', sonstigeKosten: 'ja', sonstigerBetrag: '554', warmwasser: 'zentral', bgNr: '1' }, mehr); }); a.gs = { stand: TAG, wohnart: 'miete', flaeche: '555', heizart: 'gas' }; a.wbs = {}; a.kiz = {}; T.forEach((t) => { if (t.lauf) t.lauf(a, TAG, 'BY'); }); a.kiz.wohnFuer = 'Musterweg 4, 91054 Musterstadt'; return a; };
    const jc = (a) => { const o = []; A.formulare(a, TAG).filter((x) => /^(HA|WEP|KI|KDU|EK|VM)$/.test(x.vordruck)).forEach((x) => A.eintraege(a, x.vordruck, x.person || 0, TAG).forEach((e) => o.push([x.vordruck, e.feld, e.wert || e.kreuz || e.ja]))); N.formulare(a, TAG).concat([{ vordruck: 'WBA' }]).forEach((x) => N.eintraege(a, x.vordruck, x.person || 0, TAG).forEach((e) => o.push([x.vordruck, e.feld, e.wert || e.kreuz || e.ja]))); return o; };
    const andere = (a) => T.flatMap((t) => { const n1 = V.fuer(t), o = [], e = { a, privat: null, tag: TAG, land: 'BY', form: t.antrag === 'sozialhilfe' ? 'H' : '' }; n1.formulare(e).forEach((x) => { if (x.vordruck) n1.eintraege(e, x).forEach((y) => o.push([t.antrag, y.feld || y.k, y.wert])); }); (n1.blatt(e) || []).forEach((z) => o.push([t.antrag + ' Blatt', z.name, z.wert])); return o; });
    const treffer = (l) => l.filter((x) => ALT.test(String(x[2])) || (/^sozialhilfe/.test(x[0]) && zentral.test(x[1] + x[2]) && /warmwasser|ww_/i.test(x[1])) || /chbxWasser|chbxBedarf(Grund|Neben|Heiz|Sonst)/.test(x[1])), a = alt(), vor = treffer(jc(a)), vorA = treffer(andere(a));
    ck('[aw-umzug] Aufbau: alte Beträge stehen vorher in KDU, Weiterbewilligung und Sozialhilfe', ['KDU', 'WBA'].every((v) => vor.some((x) => x[0] === v)) && vorA.some((x) => /^sozialhilfe/.test(x[0]) && /warmwasser|ww_/i.test(x[1])), [vor.map((x) => x[0]), vorA]);
    Object.assign(a.personen[0], { str: 'Neue Allee', nr: '9', plz: '90402', ort: 'Nürnberg' }); const nach = treffer(jc(a)).concat(treffer(andere(a))); ck('[aw-umzug] neue Anschrift: in keinem der ' + (T.length + 1) + ' Anträge noch etwas von der alten Wohnung', !nach.length, nach);
    ck('[aw-umzug] Weggelassenes steht in „Das trägst du selbst ein“', ['HA', 'KDU', 'VM'].every((v) => A.vonHand(a, v, 0, TAG).includes('wohnungAlt')) && N.vonHand(a, 'WBA', 0, TAG).includes('wohnungAlt') && !!W.HAND.wohnungAlt);
    // Eine Antwort für alle Anträge, in beide Richtungen; „nur anders geschrieben“ behält die Bestätigung
    const KIZ = require(path.join(SRC, 'kinderzuschlag-antrag.js')), kizFragt = (b) => KIZ.fehlende(b, TAG).some(V.umzugsfrage), kizT = T.find((t) => t.antrag === 'kinderzuschlag');
    for (const wahl of ['ja', 'nein']) { const b = KOPIE(a), c = KOPIE(a); ck('[aw-umzug] beide Anträge würden fragen', A.umzugOffen(b) && kizFragt(b));
      V.umzug(b, kizT, wahl, TAG, () => KIZ.wohnungNeu(b, wahl === 'ja')); ck('[aw-umzug] im Kinderzuschlag „' + wahl + '“: Jobcenter fragt nicht noch einmal, ' + (wahl === 'ja' ? 'Seite bleibt zu bestätigen' : 'Bestätigung bleibt'), !A.umzugOffen(b) && A.bestaetigt(b, 'wohnen', TAG) === (wahl === 'nein') && A.wohnungGilt(b) === (wahl === 'nein') && !!treffer(jc(b)).length === (wahl === 'nein'), treffer(jc(b)));
      W.oeffnen(w, ctx(c, S), 'wohnen'); klick(knopf(wahl === 'ja' ? 'Ja, andere Wohnung' : 'Nein, nur anders geschrieben')); ck('[aw-umzug] im Jobcenter-Antrag „' + wahl + '“: Kinderzuschlag fragt nicht noch einmal', !kizFragt(c) && !A.umzugOffen(c)); }
  }
  { const a = fertig((x) => { x.wohnen = 'keine'; x.personenWohnung = ''; }); a.personen[0].str = 'Neue Allee'; ck('[aw-umzug] „keine Kosten“ bestätigt, dann umgezogen: gefragt', !A.bestaetigt(a, 'wohnen', TAG) && A.umzugOffen(a) && !A.eintraege(a, 'HA', 0, TAG).some((e) => e.feld === 'rbtnBedarfUnterkunft')); }
  { const a = fertig((x) => { x.wohnen = 'eigentum'; }), vm = () => A.eintraege(a, 'VM', 0, TAG).some((e) => e.feld === 'rbtnBGImmobBewohnt'); ck('[aw-umzug] Eigenheim steht im Vermögen', vm()); a.personen[0].str = 'Neue Allee'; ck('[aw-umzug] nach dem Umzug erst nach der Antwort', !vm()); }
}
console.log(fails ? fails + ' von ' + n + ' Prüfungen FEHLGESCHLAGEN (aw-bekannt)' : 'Antragsweg, Bekanntes bleibt: alle ' + n + ' Prüfungen bestanden');
process.exit(fails ? 1 : 0);
