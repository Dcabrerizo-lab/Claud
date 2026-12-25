// Weitere Jobcenter-Vordrucke aus der Haushaltsakte (src/akte-anlagen.js): WBA, UH3, VE, HG, UH1, SV, Marke [akte-anlagen]. Test-PDFs mit den echten Feldnamen 10/2026.
// Aufruf: node test/test-akte-anlagen.js. Am Original: AMT_PDF=<Ordner mit den amtlichen PDFs> [AMT_AUS=<Ordner>] node test/test-akte-anlagen.js (PDFs nie ins Repo)
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const A = require(path.join(ROOT, 'src', 'akte.js')), N = require(path.join(ROOT, 'src', 'akte-anlagen.js')), P = require(path.join(ROOT, 'src', 'pdf-ausfuellen.js'));
const FIX = JSON.parse(fs.readFileSync(path.join(ROOT, 'test', 'daten', 'pdf-feldnamen-ba.json'), 'utf8')).vordrucke;
let n = 0, fails = 0;
const ck = (name, c, x) => { n++; if (!c) { fails++; console.log('FAIL [akte-anlagen] ' + name + (x === undefined ? '' : ' -> ' + JSON.stringify(x).slice(0, 600))); } };
const TAG = '2027-01-15', NEU = ['WBA', 'UH3', 'VE', 'HG', 'UH1', 'SV'];
const nein = (l, o) => Object.assign(Object.fromEntries(l.map((x) => [x, 'nein'])), o || {});
const JNALLE = A.JN.map((x) => x[0]).concat(A.EKJN.map((x) => x[0]));
const mensch = (rolle, vor, nach, geb, mehr, j) => Object.assign({ rolle, vor, nach, geb, geburtsort: 'Bamberg', geburtsland: 'Deutschland', staat: 'deutsch', kasse: 'Musterkasse', arbeit: 'nein', einnahmen: ['Keine'], jn: nein(JNALLE, Object.assign({ erwerbsfaehig: 'ja', gesetzlich: 'ja' }, j)) }, mehr);
// 0 ich (geschieden, arbeitet), 1 Partner (getrennt, 55, privat versichert), 2 Kind 8 und 3 Kind 11 (gleicher Vater außerhalb), 4 Kind 16 des Partners, 5 Kind 25 (HG), 6 Oma (andere, verwandt), 7 Mitbewohner (nicht verwandt)
const AUSSEN = (v, o) => Object.fromEntries(Object.entries(Object.assign({ Vor: 'Cem', Nach: 'Muster', Geb: '5.6.1985', GebName: 'Alt', Str: 'Fernweg', Nr: '9', Plz: '04109', Ort: 'Leipzig', Land: 'Deutschland', Bei: 'Familie Muster' }, o)).map(([k, w]) => [v + k, w]));
const VERTR = { vertretung: 'ja', vertretungDurch: 'anwalt', vertretungName: 'Kanzlei Beispiel', vertretungStr: 'Hof', vertretungNr: '2', vertretungPlz: '91054', vertretungOrt: 'Erlangen' };
const UH3 = Object.assign({ e2Stand: 'bekannt', elternEhe: 'nein', vaterschaft: 'ja', vaterschaftAm: '1.2.2019', unterhalt: 'ja', unterhaltBetrag: '100', vereinbarung: 'ja', vereinbartBetrag: '300,5', vorschuss: 'nein', vorschussAntrag: 'ja', vorschussEnde: 'nein',
  lernort: 'schule', schule: 'Grundschule Mitte', schuleEnde: '7.2029', ausbildungGeplant: 'nein' }, AUSSEN('e2'), VERTR, { vertretungDurch: 'jugendamt' });
const voll = () => {
  const a = { v: 1, bgNr: '12345BG0001234', beginn: 'sofort', wohnen: 'miete', personenWohnung: '8', pauschal: 'nein', grundmiete: '530', nebenkosten: '120', heizkosten: '90', sonstigeKosten: 'ja', sonstigerBetrag: '25', warmwasser: 'zentral', autos: [], vermoegen: nein(A.VMJN.map((x) => x[0])),
    personen: [
      mensch('ich', 'Ana', 'Beispiel', '1.2.1990', { str: 'Musterweg', nr: '4', plz: '91054', ort: 'Erlangen', familienstand: 'geschieden', getrenntSeit: '3.4.2022', arbeit: 'ja', ag: 'Bäckerei Beispiel', agStr: 'M', agNr: '1', agPlz: '91054', agOrt: 'Erlangen', lohnMonat: 'laufend', einnahmen: ['Kindergeld', 'Wohngeld', 'Sonstige'] }, { angestellt5Jahre: 'ja', ehrenamt: 'ja' }),
      mensch('partner', 'Ali', 'Muster', '03.04.1971', { familienstand: 'getrennt', getrenntSeit: '5.5.2025', einnahmen: ['Renten'] }, { nichtPflicht: 'ja', gesetzlich: 'nein' }),
      mensch('kind', 'Leo', 'Beispiel', '16.01.2018', { beziehung: 'leiblich' }, { schueler: 'ja', elternteilAussen: 'ja' }), mensch('kind', 'Mia', 'Beispiel', '14.03.2015', { beziehung: 'leiblich' }, { schueler: 'ja', elternteilAussen: 'ja', wechselmodell: 'ja' }),
      mensch('kind', 'Tom', 'Muster', '10.10.2010', { beziehung: 'partnerkind', familienstand: 'ledig' }, { schueler: 'ja', elternteilAussen: 'ja' }), mensch('kind', 'Jan', 'Beispiel', '10.10.2001', { beziehung: 'leiblich', familienstand: 'ledig' }),
      { rolle: 'andere', vor: 'Uta', nach: 'Alt', geb: '1.1.1950' }, { rolle: 'andere', vor: 'Kim', nach: 'Dritt', geb: '2.2.1992' }] };
  A.kennungen(a);
  Object.assign(N.ablage(a, 2, 'UH3'), UH3); Object.assign(N.ablage(a, 3, 'UH3'), UH3, { elternWie: 'p3', schule: 'Mittelschule' });
  Object.assign(N.ablage(a, 4, 'UH3'), UH3, { e2Stand: 'unbekannt', elternEhe: 'ja', vorschuss: 'ja', unterhalt: 'nein', vereinbarung: 'nein', vertretung: 'nein', lernort: 'ausbildung', schule: 'Berufsschule', beruf: 'Koch', ausbildungGeplant: 'ja', ausbildungAb: '9.2027' });
  Object.assign(N.ablage(a, 0, 'UH1'), { exVerstorben: 'nein', unterhalt: 'nein', vereinbarung: 'nein', vertretung: 'nein' }, AUSSEN('ex'));
  Object.assign(N.ablage(a, 1, 'UH1'), { eheSeit: '1.1.2000', scheidungsantrag: 'ja', scheidungsantragAm: '1.6.2026', exVerstorben: 'ja', unterhalt: 'ja', unterhaltBetrag: '50', vereinbarung: 'ja', vereinbartBetrag: '60' }, VERTR, AUSSEN('ex', { Vor: 'Eva' }));
  Object.assign(N.ablage(a, 1, 'VE'), { ueberEinJahr: 'nein', gemeinsamesKind: 'nein', versorgen: 'nein', verfuegen: 'nein', gruende: 'Wir haben getrennte Kassen.' });
  Object.assign(N.ablage(a, 1, 'SV'), { privat: 'ja', hauptberuflichSelbst: 'nein', beihilfe: 'nein', versicherungsfrei: 'ja', zuschuss: 'ja' });
  Object.assign(N.ablage(a, 5, 'HG'), { hilfe: 'nein', wohnungInhaber: 'nein', wohntKostenlos: 'nein', beteiligung: '150' });
  N.ablage(a, 6).verwandt = 'ja'; Object.assign(N.ablage(a, 6, 'HG'), { mitWem: 'p1', verhaeltnis: 'Großmutter', hilfe: 'ja', hilfeWer: 'p1', hilfeBetrag: '50', hilfeWann: 'monatlich', wohnungInhaber: 'ja', wirKostenlos: 'nein', wirZahlen: '400', gesamtkosten: '900' });
  N.ablage(a, 7).verwandt = 'nein'; Object.assign(N.ablage(a, 7, 'VE'), { partner: 'nein', ueberEinJahr: 'ja', gemeinsamesKind: 'nein', versorgen: 'nein', verfuegen: 'nein' });
  Object.assign(N.ablageWba(a), { ende: '2.2027', haushaltStimmt: 'ja', wohnungStimmt: 'ja', geldStimmt: 'ja', anspruchStimmt: 'ja', verhaeltnis: { p7: 'Großmutter', p8: 'nicht verwandt' }, lohn: { p1: '520' }, kinderEinkommen: 'nein', kinderSozial: 'nein',
    leistungen: { p1: { Kindergeld: { stelle: 'Familienkasse', betrag: '518' }, Wohngeld: { stelle: 'Stadt Erlangen', betrag: '100' } }, p2: { Renten: { stelle: 'DRV Bund', betrag: '400' } } }, andereArt: 'Trinkgeld',
    absetzung: 'ja', absetzungen: [{ wem: 'p1', art: 'Fahrtkosten', betrag: '49', tag: '1.12.2026' }], ehrenaemter: [{ wem: 'p1', art: 'Trainerin', tag: '15.12.2026' }], absehbar: ['Umzug', 'Sonstiges'], absehbarText: 'Beginn einer Ausbildung',
    vergangen: 'ja', aenderungen: [{ wem: 'p2', art: 'neues Konto', tag: '1.10.2026' }] });
  return a;
};
const o = (l) => Object.fromEntries(l.map((e) => [e.feld, e.kreuz ? 'X' : typeof e.ja === 'boolean' ? (e.ja ? 'ja' : 'nein') : e.wert]));
const e = (a, v, i) => o(N.eintraege(a, v, i || 0, TAG)), fehlt = (a, v, i) => N.fehlende(a, v, i || 0, TAG).map((x) => x.id + (x.person == null ? '' : x.person) + (x.grund ? '!' : '')).join(), hand = (a, v, i) => N.vonHand(a, v, i || 0, TAG);
const mit = (fn) => { const a = voll(); fn(a); return a; };
const BLAETTER = [['WBA', 0], ['UH3', 2], ['UH3', 3], ['UH3', 4], ['UH1', 0], ['UH1', 1], ['VE', 1], ['VE', 7], ['HG', 5], ['HG', 6], ['SV', 1]];

// ===== Welche Anlagen =====
ck('Anlagen des Haushalts', N.formulare(voll(), TAG).filter((x) => NEU.includes(x.vordruck)).map((x) => x.vordruck + x.person).sort().join() === 'HG5,HG6,SV1,UH10,UH11,UH32,UH33,UH34,VE1,VE7' && !N.formulare(voll(), TAG).some((x) => x.vordruck === '?'), N.formulare(voll(), TAG));
ck('andere Person: erst fragen, ob verwandt; vorher Rückfrage und kein Eintrag', (() => { const a = mit((x) => { delete x.anlagen.p7.verwandt; }); return fehlt(a, '?', 6) === 'verwandt6' && N.formulare(a, TAG).some((x) => x.vordruck === '?' && x.person === 6) && !N.eintraege(a, 'HG', 6, TAG).length; })());
ck('antragstellende Person unter 25 mit Verwandten: Rückfrage bleibt (Eltern → Anlage WEP)', N.formulare(mit((a) => { a.personen[0].geb = '1.2.2004'; }), TAG).some((x) => x.vordruck === '?' && x.person === 6));
ck('Weiterbewilligung: WBA und VM immer, EKS und UF nur bei „ja“', N.formulareWba(voll(), TAG).map((x) => x.vordruck).join() === 'WBA,VM' && N.formulareWba(mit((a) => { a.personen[1].jn.selbstJetzt = 'ja'; a.personen[2].jn.unfall = 'ja'; }), TAG).map((x) => x.vordruck + (x.person || '')).join() === 'WBA,VM,EKS1,UF2');
ck('nicht nötige Anlage bleibt leer', !N.eintraege(voll(), 'UH3', 1, TAG).length && !N.eintraege(voll(), 'SV', 0, TAG).length && !N.eintraege(voll(), 'VE', 2, TAG).length && !N.eintraege(voll(), 'HG', 2, TAG).length && !N.eintraege(voll(), 'EKS', 0, TAG).length && hand(voll(), 'SV', 0).includes('ganz'));
ck('verheiratetes Paar: keine VE; Familienstand offen: VE bleibt leer, Familienstand fehlt', (() => { const v = mit((a) => { a.personen[0].familienstand = a.personen[1].familienstand = 'verheiratet'; }), u = mit((a) => { delete a.personen[1].familienstand; }); return !N.eintraege(v, 'VE', 1, TAG).length && !N.eintraege(u, 'VE', 1, TAG).length && fehlt(u, 'VE', 1) === 'familienstand1'; })());

// ===== Vollständig, nie still „nein“ =====
BLAETTER.forEach(([v, i]) => ck(v + i + ': vollständig, nichts fehlt', fehlt(voll(), v, i) === '', fehlt(voll(), v, i)));
// Jede eigene Antwort einzeln weglassen: Sie steht in fehlende() oder vonHand(), und ihr Feld bleibt leer
BLAETTER.filter(([v, i]) => v !== 'WBA' && !(v === 'UH3' && i === 3)).forEach(([v, i]) => {
  const id = 'p' + (i + 1), a0 = voll(), schluessel = Object.keys(a0.anlagen[id][v]); let schlecht = [];
  schluessel.forEach((k) => {
    const q = N.FRAGEN[v].find((x) => x.id === k), a = voll(); delete a.anlagen[id][v][k]; const vor = e(a0, v, i), nach = e(a, v, i), weg = Object.keys(vor).filter((f) => !(f in nach));
    const gilt = weg.length || ['nein', 'schule', 'ausbildung'].includes(a0.anlagen[id][v][k]) && !(q && q.wenn && k !== 'versicherungsfrei' && !fehlt(a, v, i));
    if (gilt && !fehlt(a, v, i).split(',').includes(k + i) && !(q.hand && hand(a, v, i).includes(q.hand))) schlecht.push(k);
    if (Object.keys(nach).some((f) => nach[f] !== vor[f])) schlecht.push(k + ' erfindet etwas');
  });
  ck(v + i + ': weggelassene Antwort wird genannt und nichts erfunden', schlecht.length === 0, schlecht);
});
ck('WBA ganz ohne Antworten: nur Kopf, alles in fehlende()', (() => { const a = mit((x) => { N.neuerWba(x); }), f = fehlt(a, 'WBA'); return Object.keys(e(a, 'WBA')).every((k) => /^(txtfPerson(Vorname|Nachname)|datePersonGebDatum|txtfBGNr)$/.test(k)) &&
  ['ende', 'haushaltStimmt', 'wohnungStimmt', 'geldStimmt', 'anspruchStimmt', 'absetzung', 'absehbar', 'vergangen', 'kinderEinkommen', 'kinderSozial', 'lohn0', 'verhaeltnis6', 'leistungen0', 'andereArt', 'ehrenaemter'].every((k) => f.split(',').includes(k)); })(), fehlt(mit((x) => { N.neuerWba(x); }), 'WBA'));

// ===== Werte im richtigen Feld =====
const u2 = e(voll(), 'UH3', 2), u3 = e(voll(), 'UH3', 3), u4 = e(voll(), 'UH3', 4);
ck('UH3: Kind, Elternteil im Haushalt aus der Akte, anderer Elternteil aus der Frage', u2.txtfPersonVorname === 'Ana' && u2.txtfUHBVorname === 'Leo' && u2.chbxElternBekannt === 'X' && u2.txtfElternVorname === 'Ana' && u2.txtfElternOrt === 'Erlangen' && u2.chbxEltern2Bekannt === 'X' && u2.txtfEltern2Vorname === 'Cem' && u2.dateEltern2GebDatum === '05.06.1985' && u2.txtfEltern2Plz === '04109', u2);
ck('UH3: Vaterschaft, Wechselmodell, Unterhalt, Vorschuss, Vertretung, Schule', u2.rbtnUHBElternVerheiratet === 'nein' && u2.dateUHBVaterschaft === '01.02.2019' && !('rbtnUHBVerfahren' in u2) && u2.rbtnWechselmodell === 'nein' && u3.rbtnWechselmodell === 'ja' && u2.numfUHZahlung === '100,00' && u2.numfUHZahlungVereinbart === '300,50' &&
  u2.rbtnUHVS === 'nein' && u2.rbtnUHVSBeantragt === 'ja' && u2.rbtnUHVSEingestellt === 'nein' && u2.chbxVertretungJugendamt === 'X' && !u2.chbxVertretungRechtsanwalt && u2.txtfSchuleName === 'Grundschule Mitte' && u2.txtfSchuleEnde === '07.2029' && !u2.txtfAusbildungsberuf);
ck('UH3 Geschwister: dieselben Eltern einmal gefragt, eigenes Kind bleibt eigenes Kind', u3.txtfUHBVorname === 'Mia' && u3.txtfEltern2Vorname === 'Cem' && u3.txtfSchuleName === 'Mittelschule' && N.elternWahl(voll(), 3, TAG).join() === 'p3' && fehlt(mit((a) => { delete a.anlagen.p4.UH3.elternWie; }), 'UH3', 3) === 'elternWie3' && !e(mit((a) => { delete a.anlagen.p4.UH3.elternWie; }), 'UH3', 3).txtfEltern2Vorname);
ck('UH3 Geschwister: fehlt etwas zum Elternteil, steht es bei beiden; „andere Eltern“ fragt neu', fehlt(mit((a) => { delete a.anlagen.p3.UH3.e2Ort; }), 'UH3', 3) === 'e2Ort2' && !e(mit((a) => { a.anlagen.p4.UH3 = Object.assign({}, UH3, { elternWie: 'andere', e2Vor: 'Paul' }); }), 'UH3', 3).txtfEltern2Vorname.includes('Cem'));
ck('UH3 Kind des Partners: der Partner ist der eine Elternteil; anderer unbekannt → keine Angaben', u4.txtfElternVorname === 'Ali' && u4.chbxEltern2Unbekannt === 'X' && !Object.keys(u4).some((k) => /^(txtf|date|txtarea)Eltern2/.test(k)) && !('rbtnUHBVaterschaft' in u4) && !('rbtnUHVSBeantragt' in u4) && !u4.numfUHZahlung && u4.txtfAusbildungsberuf === 'Koch' && u4.txtfAusbildungBeginn === '09.2027');
ck('UH3 ohne Elternteil im Haushalt (Geschwisterkind): beide Eltern und Wechselmodell werden gefragt', (() => { const f = fehlt(mit((a) => { a.personen[2].beziehung = 'geschwister'; }), 'UH3', 2); return /e1Stand2/.test(f) && /wechsel2/.test(f) && !e(mit((a) => { a.personen[2].beziehung = 'geschwister'; }), 'UH3', 2).txtfElternVorname; })());
ck('UH3 verstorben: Kreuz, Angaben und Hinweis auf Erben; Ausland: keine deutsche Postleitzahl, sondern von Hand', (() => { const a = mit((x) => { Object.assign(x.anlagen.p3.UH3, { e2Stand: 'verstorben', e2Land: 'Türkei', e2Plz: '35000' }); }), x = e(a, 'UH3', 2); return x.chbxEltern2Verstorben === 'X' && !x.chbxEltern2Bekannt && hand(a, 'UH3', 2).includes('erben') && !x.txtfEltern2Plz && hand(a, 'UH3', 2).includes('plzAusland') && !/Plz/.test(fehlt(a, 'UH3', 2)); })());
ck('UH3 ohne festen Wohnsitz: alte Anschrift nicht eingetragen, von Hand genannt', (() => { const a = mit((x) => { x.personen[0].jn.keinWohnsitz = 'ja'; }); return !e(a, 'UH3', 2).txtfElternStr && hand(a, 'UH3', 2).includes('anschrift'); })());
const h0 = e(voll(), 'UH1', 0), h1 = e(voll(), 'UH1', 1);
ck('UH1 geschieden: Datum bei Scheidung, keine Fragen zum Getrenntleben', h0.txtfUHBVorname === 'Ana' && h0.chbxUHBScheidung === 'X' && h0.dateUHBScheidung === '03.04.2022' && !h0.chbxUHBVerheiratet && !h0.dateUHBGetrennt && h0.dataUHBEheGebDatum === '05.06.1985' && !h0.chbxUHBEheVerstorben && !h0.chbxVertretungRechtsanwalt, h0);
ck('UH1 getrennt: Heirat, Trennung und Scheidungsantrag je im eigenen Feld', h1.txtfPersonVorname === 'Ana' && h1.txtfUHBVorname === 'Ali' && h1.chbxUHBVerheiratet === 'X' && h1.dateUHBVerheiratet === '01.01.2000' && h1.dateUHBGetrennt === '05.05.2025' && h1.chbxUHBScheidungAntrag === 'X' && h1.dateUHBScheidungAntrag === '01.06.2026' && !h1.chbxUHBScheidung && h1.chbxUHBEheVerstorben === 'X' && hand(voll(), 'UH1', 1).includes('erben') && h1.txtfUHBEheVorname === 'Eva' && h1.chbxVertretungRechtsanwalt === 'X');
ck('UH1: Heirat nach der Trennung kann nicht stimmen → noch einmal fragen', fehlt(mit((a) => { a.anlagen.p2.UH1.eheSeit = '1.1.2026'; }), 'UH1', 1) === 'eheSeit1' && !e(mit((a) => { a.anlagen.p2.UH1.eheSeit = '1.1.2026'; }), 'UH1', 1).dateUHBVerheiratet);
const v1 = e(voll(), 'VE', 1), v7 = e(voll(), 'VE', 7);
ck('VE: Partner steht schon in der Akte, andere Person wird gefragt; Gründe nur in eigenen Worten', v1.rbtnPartner === 'ja' && v1.txtfVerwandterVorname === 'Ali' && v1.txtfEinstehensgemeinschaft === 'Wir haben getrennte Kassen.' && v7.rbtnPartner === 'nein' && v7.rbtnGleicherHaushalt === 'ja' && !v7.txtfEinstehensgemeinschaft && hand(voll(), 'VE', 7).includes('gruende') && !hand(voll(), 'VE', 1).includes('gruende'));
ck('VE alles „nein“: kein Hinweis auf Gründe; „ist Partner“ bei anderer Rolle = Widerspruch, nichts eingetragen', !hand(mit((a) => { a.anlagen.p8.VE.ueberEinJahr = 'nein'; }), 'VE', 7).includes('gruende') && (() => { const a = mit((x) => { x.anlagen.p8.VE.partner = 'ja'; }); return fehlt(a, 'VE', 7) === 'partner7!' && !N.eintraege(a, 'VE', 7, TAG).length && hand(a, 'VE', 7).includes('ganz'); })());
ck('VE: Geburtsdatum der anderen Person wird verlangt, obwohl die Akte es nicht braucht', fehlt(mit((a) => { a.personen[7].geb = ''; }), 'VE', 7) === 'geb7');
const g5 = e(voll(), 'HG', 5), g6 = e(voll(), 'HG', 6);
ck('HG: erwachsenes Kind mit bekannter Verwandtschaft, zahlt mit; keine Felder des anderen Wegs', g5.txtfDritteVorname === 'Jan' && g5.txtfBGVorname === 'Ana' && g5.txtfVerwandschaftsverhaeltnis === 'Kind' && g5.rbtnUnterkunftEigentuemer === 'nein' && g5.numfUnterkunftKostenBeteiligung === '150,00' && !('rbtnBGUnterkunftKostenlos' in g5) && !g5.txtfUnterstuetzterVorname);
ck('HG: Oma mit eigener Wohnung, Unterstützung und Kosten', g6.txtfVerwandschaftsverhaeltnis === 'Großmutter' && g6.txtfUnterstuetzterVorname === 'Ana' && g6.numfUnterstuetzung === '50,00' && g6.txtfZahlungsrhythmus === 'monatlich' && g6.rbtnBGUnterkunftKostenlos === 'nein' && g6.numfUnterkunftKosten === '400,00' && g6.numfUnterkunftGesamtzahlung === '900,00' && !('rbtnUnterkunftKostenlos' in g6));
ck('HG: alte Antwort auf dem verlassenen Weg verschwindet', (() => { const x = e(mit((a) => { a.anlagen.p7.HG.wohnungInhaber = 'nein'; a.anlagen.p7.HG.wohntKostenlos = 'ja'; }), 'HG', 6); return x.rbtnUnterkunftKostenlos === 'ja' && !x.numfUnterkunftKosten && !('rbtnBGUnterkunftKostenlos' in x) && !x.numfUnterkunftGesamtzahlung; })());
ck('HG: Verweis nur auf Personen der Bedarfsgemeinschaft', fehlt(mit((a) => { a.anlagen.p7.HG.mitWem = 'p6'; }), 'HG', 6) === 'mitWem6');
ck('SV: Frage 11 nur ab vollendetem 55. Lebensjahr', e(voll(), 'SV', 1).rbtnVersFrei === 'ja' && e(voll(), 'SV', 1).txtfBGVorname === 'Ali' && (() => { const a = mit((x) => { x.personen[1].geb = '16.01.1972'; }); return !('rbtnVersFrei' in e(a, 'SV', 1)) && fehlt(a, 'SV', 1) === ''; })() && 'rbtnVersFrei' in e(mit((x) => { x.personen[1].geb = '15.01.1972'; }), 'SV', 1));
ck('SV alles „nein“: Hinweis, eine Krankenkasse zu wählen; Merkblätter immer genannt', hand(mit((a) => { Object.assign(a.anlagen.p2.SV, { privat: 'nein', versicherungsfrei: 'nein' }); }), 'SV', 1).includes('kasseWaehlen') && !hand(voll(), 'SV', 1).includes('kasseWaehlen') && hand(voll(), 'SV', 1).includes('merkblaetter') && !hand(mit((a) => { a.anlagen.p2.SV = {}; }), 'SV', 1).includes('kasseWaehlen'));

// ===== WBA =====
const w = e(voll(), 'WBA');
ck('WBA: Kopf, Anschrift, Mitbewohner in ganzen Zeilen', w.txtfWBAZeitraum === '02.2027' && w.txtfBGNr === '12345BG0001234' && w.txtfPersonOrt === 'Erlangen' && w.rbtnWohnsituation === 'nein' && w.txtfWohnenVornameZ1 === 'Ali' && w.txtfWohnenVerwandtZ1 === 'Partner/in' && w.txtfWohnenVerwandtZ2 === 'Kind' && w.txtfWohnenVerwandtZ4 === 'Kind Partner/in' && w.txtfWohnenVerwandtZ6 === 'Großmutter' && w.txtfWohnenVerwandtZ7 === 'nicht verwandt', w);
ck('WBA: Wohnkosten', w.rbtnBedarfUnterkunft === 'ja' && w.rbtnMiete === 'ja' && w.rbtnEigentum === 'nein' && w.numfBedarfGrundmiete === '530,00' && w.chbxBedarfSonstiges === 'X' && !w.chbxEigentumZinsen);
ck('WBA: Arbeit, Ausgaben, Ehrenamt, Leistungen ab Zeile Z2, andere Einnahmen', w.rbtnBGEinkommen === 'ja' && w.txtfEinkNameZ1 === 'Ana Beispiel' && w.txtfEinkAGZ1 === 'Bäckerei Beispiel' && w.numfEinkEuroZ1 === '520,00' && w.rbtnAusgaben === 'ja' && w.dateAusgabenAenderungZ1 === '01.12.2026' && w.rbtnBGEinkommenFreiberuf === 'nein' && w.dateAufwandZahlungZ1 === '15.12.2026' &&
  w.txtfEKSozialArtZ2 === 'Wohngeld' && w.txtfEKSozialArtZ3 === 'Kindergeld' && w.txtfEKSozialNameZ4 === 'Ali Muster' && w.txtfEKSozialArtZ4 === 'Rente' && !w.txtfEKSozialArtZ5 && w.rbtnBGEinkommenAndere === 'ja' && w.txtfBGEinkommenAndere === 'Trinkgeld');
ck('WBA: Änderungen', w.chbxAenderungUmzug === 'X' && w.txtfAenderungSonstiges === 'Beginn einer Ausbildung' && !w.chbxAenderungFamilie && w.rbtnAenderungVergangen === 'ja' && w.txtfAenderungNameZ2 === 'Ali Muster' && w.dateAenderungTagZ2 === '01.10.2026' && w.rbtnBGAenderungAnspruch === 'nein');
[['haushaltStimmt', 'txtfPersonStr', 'rbtnWohnsituation', 'txtfWohnenVornameZ1'], ['wohnungStimmt', 'rbtnBedarfUnterkunft', 'rbtnMiete', 'numfBedarfGrundmiete'], ['geldStimmt', 'rbtnBGEinkommen', 'rbtnBGEinkommenSozial', 'numfEinkEuroZ1', 'rbtnBGEinkommenAndere'], ['anspruchStimmt', 'rbtnBGAenderungAnspruch', 'rbtnBGAenderungUnfall']].forEach(([k, ...f]) => {
  ck('WBA: Abschnitt ohne „stimmt heute noch“ bleibt leer (' + k + ')', [undefined, 'nein'].every((v) => { const a = mit((x) => { x.wba[k] = v; }), x = e(a, 'WBA'); return f.every((y) => y in w && !(y in x)) && fehlt(a, 'WBA') === k + (v ? '!' : ''); }));
});
ck('WBA: „keine Änderung“ nur nach ausdrücklicher Antwort', (() => { const x = e(mit((a) => { delete a.wba.vergangen; delete a.wba.absetzung; a.wba.absehbar = []; }), 'WBA'), y = mit((a) => { a.wba.vergangen = a.wba.absetzung = 'nein'; a.wba.absehbar = ['Keine']; }), z = e(y, 'WBA'); return !('rbtnAenderungVergangen' in x) && !('rbtnAusgaben' in x) && z.rbtnAenderungVergangen === 'nein' && z.rbtnAusgaben === 'nein' && !z.txtfAenderungNameZ2 && !z.txtfAusgabenNameZ1 && !Object.keys(z).some((k) => /^chbxAenderung/.test(k)) && fehlt(y, 'WBA') === ''; })());
ck('WBA: Kinder unter 15 werden nicht still mit „nein“ beantwortet', (() => { const a = mit((x) => { x.personen[0].jn.ehrenamt = 'nein'; delete x.wba.kinderEinkommen; delete x.wba.kinderSozial; x.personen[0].einnahmen = x.personen[1].einnahmen = ['Keine']; }), x = e(a, 'WBA'); return !['rbtnBGEinkommenFreiberuf', 'rbtnBGEinkommenEhrenamt', 'rbtnBGEinkommenSozial', 'rbtnBGEinkommenAndere'].some((k) => k in x) && fehlt(a, 'WBA') === 'kinderEinkommen,kinderSozial'; })());
ck('WBA: Leistung eines Kindes: eigene Zeile; ohne Angabe fehlt sie', (() => { const a = mit((x) => { x.wba.kinderSozial = 'ja'; }); const f = fehlt(a, 'WBA'); a.wba.leistungen.p3 = { Unterhaltsvorschuss: { stelle: 'Jugendamt', betrag: '299' } }; return f === 'leistungen' && fehlt(a, 'WBA') === '' && e(a, 'WBA').txtfEKSozialNameZ5 === 'Leo Beispiel' && !hand(a, 'WBA').includes('mehrLeistungen'); })());
ck('WBA: jemand ab 15 ohne Antwort: kein „nein“ für alle', (() => { const x = e(mit((a) => { delete a.personen[4].jn.selbstJetzt; a.personen[4].einnahmen = []; a.personen[0].einnahmen = a.personen[1].einnahmen = ['Keine']; }), 'WBA'); return !('rbtnBGEinkommenFreiberuf' in x) && !('rbtnBGEinkommenSozial' in x); })());
ck('WBA: keine halben Zeilen (Lohn, Leistung, Mitbewohner, Änderung, Absetzung)', (() => { const a = mit((x) => { x.wba.lohn = {}; delete x.wba.leistungen.p1.Wohngeld.betrag; x.personen[6].geb = ''; x.wba.aenderungen[0].tag = '1.1.2030'; x.wba.absetzungen[0].art = ''; }), x = e(a, 'WBA'), f = fehlt(a, 'WBA');
  return !x.txtfEinkNameZ1 && x.txtfEKSozialArtZ2 === 'Kindergeld' && x.txtfWohnenVornameZ6 === 'Kim' && !x.txtfWohnenVornameZ7 && !x.txtfAenderungNameZ2 && !x.txtfAusgabenNameZ1 && f === 'geb6,lohn0,leistungen0,absetzungen,aenderungen'; })(), fehlt(mit((x) => { x.wba.lohn = {}; delete x.wba.leistungen.p1.Wohngeld.betrag; x.personen[6].geb = ''; x.wba.aenderungen[0].tag = '1.1.2030'; x.wba.absetzungen[0].art = ''; }), 'WBA'));
ck('WBA: zu viele Zeilen werden genannt', (() => { const a = mit((x) => { x.wba.aenderungen = [1, 2, 3, 4, 5].map((i) => ({ wem: 'p1', art: 'A' + i, tag: '1.10.2026' })); x.personen[1].einnahmen = ['Renten', 'Krankengeld', 'Unterhalt']; ['Krankengeld', 'Unterhalt'].forEach((k) => { x.wba.leistungen.p2[k] = { stelle: 'S', betrag: '1' }; }); x.personen.push({ rolle: 'andere', vor: 'X', nach: 'Y', geb: '1.1.1990' }); }), h = hand(a, 'WBA'); return ['mehrAenderungen', 'mehrLeistungen', 'mehrPersonen'].every((k) => h.includes(k)) && !['mehrAenderungen', 'mehrLeistungen', 'mehrPersonen', 'mitbewohner'].some((k) => hand(voll(), 'WBA').includes(k)); })());
ck('WBA: mehr Menschen in der Wohnung als erfasst wird genannt', hand(mit((a) => { a.personenWohnung = '9'; }), 'WBA').includes('mitbewohner'));
ck('WBA: Unfall oder Anspruch nur bei jemand anderem: offen lassen und nennen, nicht „nein“', (() => { const a = mit((x) => { x.personen[2].jn.unfall = x.personen[1].jn.anspruchDritte = 'ja'; }), x = e(a, 'WBA'), h = hand(a, 'WBA'); return !('rbtnBGAenderungUnfall' in x) && !('rbtnBGAenderungAnspruch' in x) && h.includes('unfallAndere') && h.includes('anspruchAndere'); })());
ck('WBA Eigentum: nur ausdrückliche Kreuze, keine Mietbeträge', (() => { const a = mit((x) => { x.wohnen = 'eigentum'; x.wba.zinsen = 'ja'; x.wba.nebenkostenEigentum = 'nein'; }), x = e(a, 'WBA'); return x.rbtnMiete === 'nein' && x.rbtnEigentum === 'ja' && x.chbxEigentumZinsen === 'X' && !x.chbxEigentumNebenkosten && !Object.keys(x).some((k) => /^(numf|chbx)Bedarf/.test(k)) && fehlt(a, 'WBA') === 'heizkostenEigentum'; })());
ck('WBA ohne Wohnkosten: Frage 11 „nein“, 12 bis 15 leer', (() => { const x = e(mit((a) => { a.wohnen = 'keine'; }), 'WBA'); return x.rbtnBedarfUnterkunft === 'nein' && !('rbtnMiete' in x) && !('rbtnEigentum' in x) && !x.numfBedarfGrundmiete; })());
ck('WBA: neuer Bewilligungszeitraum fragt alles neu', (() => { const a = voll(); N.neuerWba(a); return !a.wba.vergangen && !e(a, 'WBA').rbtnBGEinkommen; })());

// ===== Antworten gehören zum Menschen =====
ck('Person entfernt: Verweise und Antworten weg, die anderen bleiben', (() => { const a = voll(); a.personen.splice(1, 1); const x = e(a, 'WBA'), f = fehlt(a, 'WBA'); return e(a, 'UH3', 1).txtfUHBVorname === 'Leo' && !JSON.stringify(x).includes('Ali') && f.includes('aenderungen') && !x.txtfAenderungNameZ2; })());
ck('Karte mit anderem Menschen überschrieben: Antworten weg; Tippfehler berichtigt: bleiben', (() => { const a = mit((x) => { Object.assign(x.personen[1], { vor: 'Rolf', nach: 'Neu', geb: '1.1.1960' }); }), b = mit((x) => { x.personen[1].vor = 'Alia'; }); return !e(a, 'UH1', 1).txtfUHBEheVorname && !e(a, 'SV', 1).rbtnPKV && !('rbtnGleicherHaushalt' in e(a, 'VE', 1)) && !e(a, 'WBA').txtfAenderungNameZ2 && e(b, 'UH1', 1).txtfUHBEheVorname === 'Eva'; })());
ck('andere Person stellt den Antrag: WBA-Antworten weg', (() => { const a = mit((x) => { Object.assign(x.personen[0], { vor: 'Rolf', nach: 'Neu', geb: '1.1.1960' }); }); return !('rbtnBGEinkommen' in e(a, 'WBA')) && fehlt(a, 'WBA').includes('vergangen') && !e(a, 'UH1', 0).txtfUHBEheVorname; })());
ck('ablage() räumt auf und merkt sich den neuen Menschen', (() => { const a = voll(); Object.assign(a.personen[1], { vor: 'Rolf', nach: 'Neu', geb: '1.1.1960' }); N.ablage(a, 1, 'SV').privat = 'nein'; return !a.anlagen.p2.UH1 && e(a, 'SV', 1).rbtnPKV === 'nein'; })());
ck('Lesen verändert die Akte nicht', (() => { const a = voll(), v = JSON.stringify(a); BLAETTER.forEach(([x, i]) => { N.fehlende(a, x, i, TAG); N.eintraege(a, x, i, TAG); N.vonHand(a, x, i, TAG); }); N.formulare(a, TAG); N.formulareWba(a, TAG); return JSON.stringify(a) === v; })());

// ===== Freigaben und Vollständigkeit der Felder =====
const NIE = /^dateUnterschrift/, FREI = { UH3: ['txtareaSonstiges'], UH1: ['txtareaSonstiges'] };
NEU.forEach((v) => {
  const fa = P.FASSUNGEN.find((x) => x.vordruck === v), a = Object.fromEntries(FIX[v].felder), alle = fa.sicher.concat(fa.akte, fa.kreuze, fa.knoepfe);
  ck(v + ': freigegebene Felder gibt es, richtige Art, keins doppelt, keine Unterschrift', fa.sicher.concat(fa.akte).every((x) => a[x] === 'T') && fa.kreuze.every((x) => a[x] === 'C') && fa.knoepfe.every((x) => a[x] === 'R') && new Set(alle).size === alle.length && !alle.some((x) => NIE.test(x) || /IBAN|StID|RVNr/.test(x)), alle.filter((x) => !a[x]));
  ck(v + ': jedes Feld ist freigegeben, Unterschrift oder ausdrücklich frei', Object.keys(a).every((x) => alle.includes(x) || NIE.test(x) || (FREI[v] || []).includes(x)), Object.keys(a).filter((x) => !alle.includes(x) && !NIE.test(x)));
});
BLAETTER.forEach(([v, i]) => { const fa = P.FASSUNGEN.find((x) => x.vordruck === v), l = N.eintraege(voll(), v, i, TAG); ck(v + i + ': jeder Eintrag freigegeben, gültig, kein Feld doppelt; Unterschrift von Hand', new Set(l.map((x) => x.feld)).size === l.length && l.every((x) => x.aus === 'akte' && (x.kreuz ? fa.kreuze : typeof x.ja === 'boolean' ? fa.knoepfe : fa.sicher.concat(fa.akte)).includes(x.feld) && (x.wert === undefined || P.gueltig(x.feld, x.wert))) && hand(voll(), v, i).includes('unterschrift')); });
ck('jeder Von-Hand-Schlüssel und jede Frage hat einen Text', (() => { const src = fs.readFileSync(path.join(ROOT, 'src', 'akte-anlagen.js'), 'utf8'), wba = src.slice(src.indexOf('function vonHandWba'), src.indexOf('var HAND ='));
  const k = [...src.matchAll(/dazu\('([^']+)'\)/g), ...wba.matchAll(/, '([\w:]+)'\);/g)].map((m) => m[1]); return k.length > 18 && k.every((x) => N.HAND[x]) && Object.values(N.FRAGEN).every((l) => l.every((q) => q.frage && (!q.hand || N.HAND[q.hand]))); })());
ck('UH1: Geburtsdatum mit Tippfehler im Feldnamen („data…“) wird als Datum geprüft', P.gueltig('dataUHBEheGebDatum', '05.06.1985') && !P.gueltig('dataUHBEheGebDatum', '1985'));

(async () => {
  let L = null;
  for (const x of [process.env.PDFLIB_PFAD, path.join(ROOT, 'app', 'node_modules', 'pdf-lib')].filter(Boolean)) { try { L = L || require(x); } catch (f) { /* weiter */ } }
  if (!L && process.env.CI) ck('pdf-lib vorhanden (cd app && npm ci)', false);
  if (!L) console.log('Anlagen der Haushaltsakte: Prüfungen am PDF übersprungen (cd app && npm ci)');
  else {
    const pdf = async (v) => {
      const doc = await L.PDFDocument.create(), pg = doc.addPage([595, 842]), form = doc.getForm(); let y = 800;
      for (const [name, art] of FIX[v].felder) {
        y = y < 40 ? 800 : y - 4;
        if (art === 'T') form.createTextField(name).addToPage(pg, { x: 20, y, width: 200, height: 3 });
        else if (art === 'C') form.createCheckBox(name).addToPage(pg, { x: 230, y, width: 3, height: 3 });
        else { const r = form.createRadioGroup(name); r.addOptionToPage('ja, fuellen Sie auch', pg, { x: 240, y, width: 3, height: 3 }); r.addOptionToPage('nein - weiter mit 42', pg, { x: 250, y, width: 3, height: 3 }); }
      }
      return doc.save();
    };
    const holen = async (v) => (process.env.AMT_PDF ? new Uint8Array(fs.readFileSync(path.join(process.env.AMT_PDF, FIX[v].url.split('/').pop()))) : pdf(v));
    const lies = async (b) => Object.fromEntries((await L.PDFDocument.load(b)).getForm().getFields().map((f) => [f.getName(), f instanceof L.PDFTextField ? f.getText() || '' : f instanceof L.PDFCheckBox ? (f.isChecked() ? 'X' : '') : (/^(ja|nein)/.exec(f.getSelected() || '') || [''])[0]]));
    for (const [v, i] of BLAETTER) {
      const fa = P.FASSUNGEN.find((x) => x.vordruck === v), l = N.eintraege(voll(), v, i, TAG), soll = o(l), neu = await P.fuellen(L, await holen(v), fa.id, l), ist = await lies(neu);
      if (process.env.AMT_AUS) fs.writeFileSync(path.join(process.env.AMT_AUS, v + i + '.pdf'), neu);
      ck(v + i + ': im PDF steht genau das, sonst nichts', Object.keys(ist).length === FIX[v].felder.length && Object.keys(ist).every((k) => ist[k] === (soll[k] || '')), Object.keys(ist).filter((k) => ist[k] !== (soll[k] || '')));
    }
    // Mehrzeilige Felder: zu langer Text wird abgelehnt statt abgeschnitten
    const doc = await L.PDFDocument.create(), pg = doc.addPage([595, 842]), form = doc.getForm();
    FIX.VE.felder.forEach(([name, art]) => { if (art === 'T') { const f = form.createTextField(name); if (/Einstehens/.test(name)) f.enableMultiline(); f.addToPage(pg, { x: 20, y: 300, width: 495, height: 40 }); f.setFontSize(9); } else { const r = form.createRadioGroup(name); r.addOptionToPage('ja', pg, { x: 1, y: 1, width: 3, height: 3 }); r.addOptionToPage('nein', pg, { x: 9, y: 1, width: 3, height: 3 }); } });
    const ve = await doc.save(), lang = async (t) => { try { await P.fuellen(L, ve, 'VE-2026-10', [{ feld: 'txtfEinstehensgemeinschaft', wert: t, aus: 'akte' }]); return ''; } catch (x) { return x.code; } };
    ck('mehrzeilig: passender Text geht, zu langer wird gemeldet', await lang('Wir haben getrennte Kassen. '.repeat(8)) === '' && await lang('Wir haben getrennte Kassen. '.repeat(40)) === 'zuLang' && await lang('x'.repeat(300)) === 'zuLang');
    const code = async (x1) => { try { await P.fuellen(L, await pdf('WBA'), 'WBA-2026-10', [x1]); return ''; } catch (x) { return x.code; } };
    ck('WBA: Unterschrift gesperrt, Lohn nur mit Antwort aus der Akte', await code({ feld: 'dateUnterschriftPerson', wert: '01.01.2027', aus: 'akte' }) === 'nichtErlaubt' && await code({ feld: 'numfEinkEuroZ1', wert: '520,00' }) === 'nichtErlaubt');
  }
  console.log(fails ? fails + ' von ' + n + ' Prüfungen FEHLGESCHLAGEN (akte-anlagen)' : 'Anlagen der Haushaltsakte: alle ' + n + ' Prüfungen bestanden');
  process.exit(fails ? 1 : 0);
})().catch((x) => { console.log('FAIL [akte-anlagen] Abbruch: ' + (x && x.stack)); process.exit(1); });
