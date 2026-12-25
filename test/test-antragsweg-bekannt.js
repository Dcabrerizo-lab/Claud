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
  ['Kindesunterhalt', { unterhalt: 250 }, 'ein|Unterhalt|0|ja', ein('Unterhalt'), 'ja'], ['Waisenrente', { waisen: 150 }, 'ein|Renten|0|ja', ein('Renten'), 'ja'],
  ['zahlt Unterhalt', { uzBetrag: 200 }, 'jn|zahltUnterhalt|1|ja', jn('zahltUnterhalt'), 'ja'],
  ...['schwanger', 'ernaehrung'].map((x) => [x, { [x]: true }, 'jn|' + x + '|0|ja', (a) => a.personen.some((p) => p.jn[x] === 'ja') ? 'ja' : 'nein', 'ja']),
  ['Behinderung', { bhPerson: 'erwNach25', gdb: '50' }, 'jn|behinderung|0|ja', (a) => a.personen.some((p) => p.jn.behinderung === 'ja') ? 'ja' : 'nein', 'ja'],
  ['kann unter 3 Stunden arbeiten', { emStd: 'unter3' }, 'jn|erwerbsfaehig|0|nein', (a) => a.personen.some((p) => p.jn.erwerbsfaehig === 'nein') ? 'nein' : 'ja', 'nein'],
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
  let a = frisch(KIND); W.oeffnen(w, ctx(a, KIND), 'einnahmen'); ck('Kindergeld: Frage mit Namen und vier Antworten', /Bekommt jemand Kindergeld für Kind1\?/.test(w.textContent) && alle('[data-aw-wahl="kindergeld"] button').map((b) => b.textContent).join() === 'Ja,Nein,Beantragt,Weiß ich nicht');
  weiter(); ck('Kindergeld: „Weiter“ beantwortet es nicht, Seite bleibt', titel() === 'Wer bekommt dieses Geld?' && !a.personen[1].kindergeld && offen(a) === 1); klick(knopf(UEBER)); ck('Kindergeld übersprungen: Lücke, im Formular weder „Kindergeld“ noch „Keine“', offen(a) === 1 && ek(a).length === 0 && A.vonHand(a, 'EK', 0, TAG).includes('kindergeld'), ek(a));
  W.oeffnen(w, ctx(a, KIND), 'einnahmen'); wahl('Weiß ich nicht'); weiter(); ck('Weiß ich nicht: weiter, aber nicht „Keine“, Liste von Hand nennt es', titel() !== 'Wer bekommt dieses Geld?' && !offen(a) && !ek(a).length && A.vonHand(a, 'EK', 0, TAG).includes('kindergeld'), titel());
  W.oeffnen(w, ctx(a, KIND), 'einnahmen'); wahl('Nein'); weiter(); ck('Nein: „Keine“ darf stehen', ek(a).join() === 'chbxEinnahmeKeine' && !A.vonHand(a, 'EK', 0, TAG).includes('kindergeld'), ek(a));
  W.oeffnen(w, ctx(a, KIND), 'einnahmen'); wahl('Ja'); ck('Ja, eine Person kommt in Frage: sichtbar angetippt und im Formular', knopf('Mira', $('[data-aw-frage="Kindergeld"]')).getAttribute('aria-pressed') === 'true' && ek(a).join() === 'chbxEinnahmeKindergeld'); wahl('Nein'); ck('Ja zurückgenommen: Kindergeld wieder weg', !A.bekommtKindergeld(a)); weiter();
  delete a.personen[0].jn.andereLeistung; durch(); ck('Aufbau: andere Leistungen „nein“', a.personen[0].jn.andereLeistung === 'nein'); W.oeffnen(w, ctx(a, KIND), 'einnahmen'); wahl('Beantragt'); weiter();
  ck('Beantragt: „andere Leistungen beantragt“ steht da und wird noch einmal gezeigt, kein Kreuz bei Kindergeld', titel() === 'Auf wen trifft das zu?' && a.personen[0].jn.andereLeistung === 'ja' && !ek(a).includes('chbxEinnahmeKindergeld'), titel());
  a = frisch(PAAR); W.oeffnen(w, ctx(a, PAAR), 'einnahmen'); wahl('Ja'); weiter(); ck('Paar, Ja ohne Person: Widerspruch, SoLo rät nicht', titel() === 'Wer bekommt dieses Geld?' && /wer es bekommt/.test($('.aw-meldung').textContent) && !A.bekommtKindergeld(a), $('.aw-meldung').textContent); klick(knopf('Pat', $('[data-aw-frage="Kindergeld"]'))); weiter(); ck('Paar: Person angetippt, weiter', !A.widersprueche(a, TAG).some((x) => x.id === 'Kindergeld') && ek(a, 1).includes('chbxEinnahmeKindergeld'));
  a = frisch(PAAR); a.personen.forEach((p) => { if (p.rolle !== 'kind') p.jn.andereLeistung = 'nein'; }); W.oeffnen(w, ctx(a, PAAR), 'einnahmen'); wahl('Beantragt'); ck('Paar, Beantragt gegen zweimal „nein“: Widerspruch', A.widersprueche(a, TAG).some((x) => x.id === 'andereLeistung'));
  const gefragt = (state, mehr) => { const x = frisch(state, mehr); return A.kindergeldFragen(x, TAG).length; };
  ck('Gefragt: 24 ja, 25 nein, ohne Kind nein, zwei Kinder zweimal, im Check angegeben nein', gefragt(KIND, (x) => { x.personen[1].geb = '16.01.2002'; }) === 1 && gefragt(KIND, (x) => { x.personen[1].geb = '15.01.2002'; }) === 0 && gefragt(ALLEIN) === 0 && gefragt(Object.assign({}, KIND, { kids: 2 })) === 2 && gefragt(Object.assign({}, KIND, { bezug: { kindergeld: true } })) === 0);
}
// Konto
const IBAN = 'DE89370400440532013000', PRIV = { iban: IBAN, personen: {} };
{ let a = grund(A.ausCheck(A.leer(), ALLEIN, PERSON, F, TAG)); W.oeffnen(w, ctx(a, ALLEIN, { privat: KOPIE(PRIV) })); durch(); ck('IBAN bekannt: Konto steht unter Vermögen', a.vermoegen.konto === 'ja');
  a = grund(A.ausCheck(A.leer(), ALLEIN, PERSON, F, TAG)); W.oeffnen(w, ctx(a, ALLEIN)); durch(); ck('ohne IBAN: kein Konto', a.vermoegen.konto === 'nein' && titel() === 'Dein Antrag ist vorbereitet');
  let geholt = 0; W.oeffnen(w, ctx(a, ALLEIN, { pdf: { lib: () => { geholt++; return Promise.resolve({}); }, vordruck: () => Promise.resolve(null), ausgeben: () => {} } })); const f = $('[data-aw-privat="iban"]'); f.value = IBAN; f.dispatchEvent(new dom.window.Event('input', { bubbles: true })); klick($('.aw-unten .aw-weiter'));
  ck('IBAN erst am Ende eingetragen, vorher „kein Konto“: kein Speichern, Hinweis', geholt === 0 && /passen nicht zusammen/.test($('.aw-meldung').textContent) && titel() === 'Fast fertig'); klick(knopf('Jetzt ansehen')); weiter(); ck('Vermögen: Satz erklärt die IBAN', /IBAN eingetragen/.test($('.aw-meldung').textContent), titel());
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
  ck('M1 geändert: Haushalt wieder offen, Hinweis, nichts ersetzt', titel() === 'Wer gehört zum Haushalt?' && /Im Check steht jetzt: 2 Erwachsene/.test(w.textContent) && /Im Check steht jetzt: 2 Kinder/.test(w.textContent) && a.personen.length === vorher.length && a.personen[0].str === 'Musterweg' && a.wohnen === 'miete' && a.personen[0].einnahmen.join() === 'Kindergeld', w.textContent);
  weiter(); ck('M1 Anschrift', titel() === 'Wo wohnst du?' && /Im Check steht jetzt: Neue Str\. 9/.test(w.textContent), titel()); weiter();
  ck('M1 Einnahmen: neu und gestrichen', titel() === 'Wer bekommt dieses Geld?' && /Im Check steht jetzt nicht mehr: Kindergeld/.test(w.textContent) && /Im Check steht: Wohngeld/.test(w.textContent), titel()); weiter(); ck('M1 neuer Bezug: nicht über Weiter', titel() === 'Wer bekommt dieses Geld?'); klick(knopf('Mira', $('[data-aw-frage="Wohngeld"]'))); weiter();
  ck('M1 Wohnen', titel() === 'Wohnung und Kosten' && /Im Check steht jetzt: Eigenes Haus/.test(w.textContent), titel()); weiter(); ck('M1 alles gesehen: fertig', titel() === 'Dein Antrag ist vorbereitet', titel());
  W.oeffnen(w, Object.assign(ctx(a, S2), { check: { state: S2, person: Object.assign({}, PERSON, { strasse: 'Neue Str. 9' }), teile: F } })); ck('M1 kein zweites Mal', titel() === 'Dein Antrag ist vorbereitet'); }

// M3: Entfernen rückgängig
{ const a = grund(A.ausCheck(A.leer(), Object.assign({}, KIND, { kids: 2 }), PERSON, F, TAG)); let platz = null; const S = Object.assign({}, KIND, { kids: 2 });
  W.oeffnen(w, ctx(a, S, { privat: { personen: { [a.personen[1].id]: { steuer: '86095742719' } } }, speichernPrivat: (x) => { platz = KOPIE(x); } })); durch(); const vorher = JSON.stringify(a.personen);
  W.oeffnen(w, ctx(a, S, { privat: { personen: { [a.personen[1].id]: { steuer: '86095742719' } } }, speichernPrivat: (x) => { platz = KOPIE(x); } }), 'haushalt'); klick(alle('button').filter((b) => b.textContent === 'Entfernen')[0]);
  ck('Entfernt: Rückgängig wird angeboten, Nummern weg', a.personen.length === 2 && !!knopf('Rückgängig') && !JSON.stringify(platz).includes('86095742719')); klick(knopf('Rückgängig'));
  ck('Rückgängig: Person, Stelle, Antworten und Nummern wieder da', JSON.stringify(a.personen) === vorher && JSON.stringify(platz).includes('86095742719') && a.personenWohnung === '3' && !knopf('Rückgängig'), [a.personen.length, a.personenWohnung]);
  klick(alle('button').filter((b) => b.textContent === 'Entfernen')[0]); weiter(); W.gehe('haushalt'); ck('Nach dem Verlassen der Seite kein Rückgängig mehr', !knopf('Rückgängig')); }
console.log(fails ? fails + ' von ' + n + ' Prüfungen FEHLGESCHLAGEN (aw-bekannt)' : 'Antragsweg, Bekanntes bleibt: alle ' + n + ' Prüfungen bestanden');
process.exit(fails ? 1 : 0);
