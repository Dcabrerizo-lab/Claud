// Haushaltsakte (src/akte.js) → amtliche PDF-Formulare (src/pdf-ausfuellen.js), Marke [akte]. Test-PDFs mit den echten Feldnamen 10/2026.
// Ganzer Haushalt: nur fragen, was fehlt; richtige Formulare; jeder Wert im richtigen Feld; Fallen (Arbeitgeber im Hauptantrag, offene Frage ≠ „nein“).
// Aufruf: node test/test-akte.js (pdf-lib aus app/node_modules; fehlt es lokal, laufen nur die Prüfungen ohne PDF, in CI rot)
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const A = require(path.join(ROOT, 'src', 'akte.js')), P = require(path.join(ROOT, 'src', 'pdf-ausfuellen.js'));
const FIX = JSON.parse(fs.readFileSync(path.join(ROOT, 'test', 'daten', 'pdf-feldnamen-ba.json'), 'utf8')).vordrucke;
let n = 0, fails = 0;
const ck = (name, c, x) => { n++; if (!c) { fails++; console.log('FAIL [akte] ' + name + (x === undefined ? '' : ' -> ' + JSON.stringify(x).slice(0, 500))); } };
const TAG = '2027-01-15';
const nein = (ids, o) => Object.assign(Object.fromEntries(ids.map((x) => [x, 'nein'])), o || {});
const EK = A.EKJN.map((x) => x[0]), alle = A.JN.map((x) => x[0]);
const voll = () => A.kennungen({ v: 1, bgNr: '12345BG0001234', beginn: 'sofort', wohnen: 'miete', personenWohnung: '4', pauschal: 'nein', grundmiete: '530', nebenkosten: '120,5', heizkosten: '90 €', sonstigeKosten: 'nein', warmwasser: 'dezentral',
  personen: [
    { rolle: 'ich', vor: 'Ana María', nach: 'von der Heide', geb: '1.2.1990', str: 'Musterweg', nr: '4', plz: '91054', ort: 'Erlangen', geburtsort: 'Bamberg', geburtsland: 'Deutschland', staat: 'deutsch', familienstand: 'verheiratet',
      kasse: 'Musterkasse', arbeit: 'ja', ag: 'Bäckerei Beispiel', agStr: 'Marktplatz', agNr: '1', agPlz: '91054', agOrt: 'Erlangen', lohnMonat: 'folge', einnahmen: ['Kindergeld'], jn: nein(alle.concat(EK), { erwerbsfaehig: 'ja', gesetzlich: 'ja', angestellt5Jahre: 'ja' }) },
    { rolle: 'partner', vor: 'Ali', nach: 'Beispiel', geb: '03.04.1988', geburtsort: 'Izmir', geburtsland: 'Türkei', staat: 'türkisch', familienstand: 'verheiratet', kasse: 'Musterkasse', arbeit: 'nein', einnahmen: ['Keine'],
      jn: nein(alle.concat(EK), { erwerbsfaehig: 'ja', gesetzlich: 'ja', aufenthalt: 'ja', angestellt5Jahre: 'ja', lohnOffen: 'nein' }) },
    { rolle: 'kind', beziehung: 'leiblich', vor: 'Leo', nach: 'Beispiel', geb: '16.01.2012', geburtsort: 'Fürth', geburtsland: 'Deutschland', staat: 'deutsch', kasse: 'Musterkasse', jn: nein(alle, { schueler: 'ja', gesetzlich: 'ja' }) },
    { rolle: 'kind', beziehung: 'leiblich', vor: 'Mia', nach: 'Beispiel', geb: '15.01.2012', geburtsort: 'Fürth', geburtsland: 'Deutschland', staat: 'deutsch', familienstand: 'ledig', kasse: 'Musterkasse', arbeit: 'nein', einnahmen: ['Keine'],
      jn: nein(alle.concat(EK), { erwerbsfaehig: 'ja', schueler: 'ja', gesetzlich: 'ja' }) }],
  vermoegen: nein(A.VMJN.map((x) => x[0]), { auto: 'ja', konto: 'ja' }),
  autos: [{ wem: 'Ali Beispiel', modell: 'Kleinwagen', wert: '3.500' }] });
const o = (l) => Object.fromEntries(l.map((e) => [e.feld, e.kreuz ? 'X' : typeof e.ja === 'boolean' ? (e.ja ? 'ja' : 'nein') : e.wert]));
const arten = (v) => Object.fromEntries(FIX[v].felder);
const mit = (k, v) => { const a = voll(); a[k] = v; return a; };
const person = (i, x) => { const a = voll(); Object.assign(a.personen[i], x); return a; };
const jn = (i, x) => { const a = voll(); Object.assign(a.personen[i].jn, x); return a; };
const blaetter = (a) => A.formulare(a, TAG).map((x) => x.vordruck + (x.person || ''));
const e = (a, v, i) => o(A.eintraege(a, v, i || 0, TAG));

// Schreibweisen: nie raten
ck('Betrag: übliche Schreibweisen', A.betrag('530') === '530,00' && A.betrag('1.250,5') === '1.250,50' && A.betrag('1250') === '1.250,00' && A.betrag('90 €') === '90,00');
ck('Betrag: mehrdeutig oder falsch → leer', ['1.25', '12,345', '-5', 'abc', '1,250.00', '0.530', ''].every((x) => A.betrag(x) === ''));
ck('Datum: Form ergänzt, unmögliche Tage abgelehnt', A.datum('1.2.1990') === '01.02.1990' && ['31.02.2020', '1990-02-01', '1.2.90', '0.1.2000'].every((x) => A.datum(x) === ''));
ck('Alter genau am Geburtstag', A.alter('15.01.2012', TAG) === 15 && A.alter('16.01.2012', TAG) === 14 && A.alter('16.01.2027', TAG) === null);

// Nur fragen, was fehlt und was gilt
ck('vollständig: nichts fehlt', A.fehlende(voll(), TAG).length === 0, A.fehlende(voll(), TAG));
const fl = A.fehlende(A.leer(), TAG).map((x) => x.id);
ck('leer: Miete, Trennungsdatum, Aufenthalt, Lohn erst fragen, wenn nötig', !['grundmiete', 'getrenntSeit', 'beginnAb', 'aufenthalt', 'lohnOffen', 'teilhabe', 'ag'].some((x) => fl.includes(x)) && fl.includes('wohnen') && fl.includes('arbeit'), fl);
const fehlt = (a) => A.fehlende(a, TAG).map((x) => x.id + (x.person || '')).join();
ck('eine Angabe weg: genau diese fehlt', ['grundmiete', 'warmwasser', 'personenWohnung', 'beginn'].every((k) => fehlt(mit(k, '')) === k) && ['geburtsort', 'kasse', 'familienstand', 'plz', 'ag'].every((k) => fehlt(person(0, { [k]: '' })) === k));
ck('jede offene Ja/Nein-Frage fehlt, statt still „nein“ zu sein', A.JN.filter((q) => q[2] && !q[6]).every((q) => { const a = jn(0, { [q[0]]: '' }); return fehlt(a).split(',')[0] === q[0] && !(q[2] in e(a, 'HA')); }));
ck('Vermögen: offene Frage fehlt, statt still „nein“ zu sein', A.VMJN.every((q) => { const a = voll(); delete a.vermoegen[q[0]]; return fehlt(a) === q[0] && !(q[1] in e(a, 'VM')); }));
ck('geschieden: Datum wird gefragt', fehlt(person(0, { familienstand: 'geschieden' })) === 'getrenntSeit');
ck('Pauschalmiete: nur der eine Betrag', fehlt(mit('pauschal', 'ja')) === 'pauschalmiete');
ck('Kind unter 15: keine Fragen nach Arbeit, Einnahmen, Familienstand', !A.fehlende((() => { const a = voll(); a.personen[2] = { rolle: 'kind', geb: '16.01.2012' }; return a; })(), TAG).some((x) => x.person === 2 && /arbeit|einnahmen|familienstand|erwerbs/.test(x.id)));
ck('kein fester Wohnsitz: Anschrift wird nicht verlangt und nicht eingetragen', (() => { const a = jn(0, { keinWohnsitz: 'ja' }); a.personen[0].str = ''; return fehlt(a) === '' && !e(a, 'HA').txtfPersonPlz; })());

ck('Datum passt zur Zeit: späterer Beginn nicht vorbei, Geburt und Trennung nicht in der Zukunft', fehlt(Object.assign(mit('beginn', 'spaeter'), { beginnAb: '01.01.2020' })) === 'beginnAb' && fehlt(Object.assign(mit('beginn', 'spaeter'), { beginnAb: '01.03.2027' })) === '' &&
  fehlt(person(0, { familienstand: 'geschieden', familienstandSeit: { stand: 'geschieden', am: '01.01.2090' } })) === 'getrenntSeit' && fehlt(person(0, { geb: '01.01.2090' })).includes('geb'));
ck('weniger Personen in der Wohnung als erfasst: noch einmal fragen, nichts eintragen', fehlt(mit('personenWohnung', '1')) === 'personenWohnung' && !e(mit('personenWohnung', '1'), 'KDU').numfUnterkunftAnzahlPersonen);
ck('Auto mit unklarem Wert oder ohne Zeile: fehlt, statt still wegzufallen', fehlt(mit('autos', [{ wem: 'Ali', modell: 'X', wert: 'ca. 3500' }])) === 'autos' && fehlt(mit('autos', [])) === 'autos');
ck('sonstige Wohnkosten: gefragt und eingetragen', fehlt(mit('sonstigeKosten', 'ja')) === 'sonstigerBetrag' && e(Object.assign(mit('sonstigeKosten', 'ja'), { sonstigerBetrag: '25' }), 'KDU').numfBedarfSonstiges === '25,00');
ck('zweite Stelle: wird gefragt und als „von Hand“ genannt', fehlt(jn(0, { zweiteStelle: '' })) === 'zweiteStelle' && A.vonHand(jn(0, { zweiteStelle: 'ja' }), 'EK', 0, TAG).includes('zu:zweiteStelle'));
ck('nur selbständig: Erwerbseinkommen „ja“, kein Arbeitgeber verlangt, Anlage EKS', (() => { const a = jn(1, { selbstJetzt: 'ja' }); return fehlt(a) === 'selbst5Jahre1,selbstImHaushalt' && e(a, 'EK', 1).rbtnEinkommen === 'ja' && blaetter(a).includes('EKS1'); })());

ck('Widersprüche werden gemeldet: Arbeit, Versicherung, Eigenheim', fehlt(jn(0, { angestellt5Jahre: 'nein' })) === 'angestellt5Jahre' && fehlt(jn(2, { gesetzlich: 'nein' })) === 'nichtPflicht2' && fehlt(mit('wohnen', 'eigentum')) === 'eigenheim');
ck('Merkzeichen G: nur bei Behinderung und nicht erwerbsfähig gefragt', (() => { const a = jn(1, { behinderung: 'ja', erwerbsfaehig: 'nein', merkzeichenG: '' }); return fehlt(a) === 'merkzeichenG1' && !('rbtnMEBBehinderung' in e(voll(), 'WEP', 1)); })());

// Welche Formulare
ck('Formulare des Haushalts (Kind 14: KI, Kind 15: WEP und EK)', blaetter(voll()).join() === 'HA,WEP1,KI2,WEP3,KDU,EK,EK1,EK3,VM', blaetter(voll()));
ck('Kind ab 25 oder verheiratet: Anlage HG statt WEP; andere Person: Rückfrage', blaetter(person(3, { geb: '14.01.2002' })).includes('HG3') && blaetter(person(3, { familienstand: 'verheiratet' })).includes('HG3') && blaetter(person(3, { rolle: 'andere' })).includes('?3') && !blaetter(person(3, { geb: '14.01.2002' })).includes('EK3'));
ck('ohne Wohnkosten: keine Anlage KDU, Hauptantrag Nr. 81 nein', !blaetter(mit('wohnen', 'keine')).includes('KDU') && e(mit('wohnen', 'keine'), 'HA').rbtnBedarfUnterkunft === 'nein');
[['ernaehrung', 'MEB'], ['besondererBedarf', 'BB'], ['unfall', 'UF'], ['nichtPflicht', 'SV'], ['selbstJetzt', 'EKS']].forEach(([q, v]) => ck('Zusatzanlage ' + v + ' bei „ja“ (' + q + '), sonst nicht', blaetter(jn(1, { [q]: 'ja' })).includes(v + '1') && !blaetter(voll()).includes(v + '1')));
ck('UH1 bei Trennung, UH2 bei Schwangerschaft ohne Ehe, UH3 Kind mit Elternteil außerhalb', blaetter(person(0, { familienstand: 'geschieden' })).includes('UH1') && !blaetter(jn(0, { schwanger: 'ja' })).includes('UH2') &&
  blaetter((() => { const a = jn(0, { schwanger: 'ja' }); a.personen[0].familienstand = 'ledig'; return a; })()).includes('UH2') && blaetter(jn(2, { elternteilAussen: 'ja' })).includes('UH32'));
const unverh = (() => { const a = voll(); a.personen[0].familienstand = a.personen[1].familienstand = 'ledig'; return a; })();
ck('Partner ohne Ehe: Kreuz „Partner“ und Anlage VE; mit Ehe: keins davon', blaetter(unverh).includes('VE1') && e(unverh, 'WEP', 1).chbxPartner === 'X' && !e(unverh, 'WEP', 1).chbxEhegatte && !blaetter(voll()).includes('VE1') && e(voll(), 'WEP', 1).chbxEhegatte === 'X' && !e(voll(), 'WEP', 1).chbxPartner);

ck('Geschwister und andere ab 15: kein Kreuz „Kinder“, keine WEP, keine EK, sondern HG bzw. VE', ['geschwister', 'sonstig'].every((b) => { const a = person(3, { beziehung: b }), l = blaetter(a); return !e(a, 'HA').chbxWohnenKind && !A.eintraege(a, 'WEP', 3, TAG).length && !l.includes('EK3') && l.includes((b === 'sonstig' ? 'VE' : 'HG') + '3') && A.vonHand(a, 'HA', 0, TAG).includes('mitbewohner'); }));
ck('Kind ab 15, noch verheiratet (getrennt): Rückfrage statt WEP', blaetter(person(3, { familienstand: 'getrennt' })).includes('?3'));
ck('Mitbewohner werden nicht verschwiegen (auch ohne Wohnkosten)', ['miete', 'keine'].every((w) => { const a = mit('personenWohnung', '6'); a.wohnen = w; return A.formulare(a, TAG).some((x) => x.mitbewohner) && A.vonHand(a, 'HA', 0, TAG).includes('mitbewohner') && fehlt(Object.assign(mit('personenWohnung', ''), { wohnen: w })) === 'personenWohnung'; }) && !A.formulare(voll(), TAG).some((x) => x.mitbewohner));
ck('EKS nicht bei früherer Selbständigkeit; UH2 bei der Partnerin nur „vielleicht“', !blaetter(jn(0, { selbst5Jahre: 'ja' })).includes('EKS') && (() => { const a = jn(1, { schwanger: 'ja' }); a.personen[1].familienstand = 'ledig'; return A.formulare(a, TAG).some((x) => x.vordruck === 'UH2' && x.vielleicht); })());
{ const h = (a, v, i, pr) => A.vonHand(a, v, i || 0, TAG, pr), KTO = { iban: 'DE89370400440532013000' }; ck('von Hand: Nummern für Ausländer nur ohne deutsche Staatsangehörigkeit; Grund ohne Konto nur ohne IBAN; Postfach', h(voll(), 'WEP', 1).includes('auslaenderNummern') && !h(voll(), 'HA').includes('auslaenderNummern') && !h(voll(), 'KI', 2).includes('auslaenderNummern') && h(person(0, { staat: 'türkisch' }), 'HA').includes('auslaenderNummern') && h(voll(), 'HA').includes('kontoGrund') && !h(voll(), 'HA', 0, KTO).includes('kontoGrund') && h(voll(), 'HA', 0, KTO).includes('postfach')); }
ck('von Hand: Einreise und Lebensunterhalt genannt, wenn es zutrifft', A.vonHand(voll(), 'WEP', 1, TAG).includes('einreise') && !A.vonHand(voll(), 'HA', 0, TAG).includes('einreise') && A.vonHand(voll(), 'WEP', 3, TAG).includes('lebensunterhalt') && !A.vonHand(voll(), 'WEP', 1, TAG).includes('lebensunterhalt'));

// Werte im richtigen Feld
const ha = e(voll(), 'HA'), kdu = e(voll(), 'KDU'), ek0 = e(voll(), 'EK'), ek1 = e(voll(), 'EK', 1), vm = e(voll(), 'VM'), wep = e(voll(), 'WEP', 1), ki = e(voll(), 'KI', 2);
ck('HA: Name getrennt erfasst, kein Raten', ha.txtfPersonVorname === 'Ana María' && ha.txtfPersonNachname === 'von der Heide' && ha.datePersonGebDatum === '01.02.1990');
ck('HA: Familienstand, Beginn, Mitbewohner, nicht allein', Object.keys(ha).filter((k) => /FamStand/.test(k)).join() === 'chbxFamStandVerheiratet' && ha.chbxBUEGSofort === 'X' && !ha.chbxBUEGSpaeter && ha.chbxWohnenEhegatte === 'X' && ha.chbxWohnenKindU15 === 'X' && ha.chbxWohnenKind === 'X' && ha.rbtnWohnsituation === 'nein', ha);
ck('HA: Fragen zum Aufenthalt bei deutscher Staatsangehörigkeit leer, sonst beantwortet', !('rbtnAufenthalt' in ha) && wep.rbtnAufenthalt === 'ja');
ck('HA: der jetzige Arbeitgeber steht NIE im Feld für offenen Lohn (Nr. 62 bis 66)', !Object.keys(ha).some((k) => /^txtfAG/.test(k)));
ck('WEP: Angaben des Partners, Kopf der antragstellenden Person', wep.txtfPersonVorname === 'Ana María' && wep.txtfBGVorname === 'Ali' && wep.txtfBGGebOrt === 'Izmir' && wep.rbtnAngestellt === 'ja' && wep.rbtnLohnanspruch === 'nein');
ck('KI: Angaben des Kindes', ki.txtfKindVorname === 'Leo' && ki.dateKindGebDatum === '16.01.2012' && ki.chbxBeziehungAdoptiv === 'X' && ki.rbtnSchueler === 'ja' && ki.rbtnElternHaushalt === 'nein');
ck('falsches Blatt für die Person bleibt leer', A.eintraege(voll(), 'KI', 1, TAG).length === 0 && A.eintraege(voll(), 'WEP', 2, TAG).length === 0 && A.eintraege(voll(), 'EK', 2, TAG).length === 0);
ck('KDU: Beträge mit Kreuz, Personenzahl aus der eigenen Antwort', kdu.numfBedarfGrundmiete === '530,00' && kdu.numfBedarfNebenkosten === '120,50' && kdu.numfBedarfHeizkosten === '90,00' && kdu.chbxBedarfHeizkosten === 'X' && kdu.numfUnterkunftAnzahlPersonen === '4' && kdu.chbxWasserDezentral === 'X' && !kdu.chbxWasserZentral, kdu);
const kp = e(Object.assign(mit('pauschal', 'ja'), { pauschalmiete: '700' }), 'KDU'), ke = e(mit('wohnen', 'eigentum'), 'KDU');
ck('KDU: Pauschalmiete verdrängt alte Einzelbeträge', kp.numfBedarfPauschalmiete === '700,00' && !kp.numfBedarfGrundmiete && !kp.chbxBedarfHeizkosten, kp);
ck('KDU: Eigentum → keine Mietbeträge', ke.chbxWohnenEigentum === 'X' && !ke.chbxWohnenMiete && !Object.keys(ke).some((k) => /Bedarf/.test(k)), ke);
ck('KDU: 0 € → kein Kreuz und kein Betrag', !e(mit('nebenkosten', '0'), 'KDU').chbxBedarfNebenkosten);
ck('EK: Person der Anlage, Arbeitgeber, Lohn im Folgemonat, Einnahmen', ek0.txtfBGVorname === 'Ana María' && ek0.txtfAGName === 'Bäckerei Beispiel' && ek0.chbxEinkommenFolgemonat === 'X' && !ek0.chbxEinkommenMonat && ek0.chbxEinnahmeKindergeld === 'X' && !ek0.chbxEinnahmeKeine && ek0.rbtnEinkommen === 'ja');
ck('EK Partner: kein Arbeitgeber der anderen, ausdrücklich keine Einnahmen', ek1.txtfPersonNachname === 'von der Heide' && ek1.txtfBGVorname === 'Ali' && !ek1.txtfAGName && ek1.rbtnEinkommen === 'nein' && ek1.chbxEinnahmeKeine === 'X', ek1);
const vor = person(0, { arbeit: 'nein' });
ck('Arbeit ja → nein: alter Arbeitgeber verschwindet', !Object.keys(e(vor, 'EK')).some((k) => /AG|Einkommen(Monat|Folge)|AusgabeFahrt/.test(k)));
ck('VM: Auto mit eigenem Wert; „kein Auto“ → keine alten Zeilen', vm.txtfKfZNameZ1 === 'Ali Beispiel' && vm.numfKfZWertZ1 === '3.500,00' && vm.rbtnBGKfZ === 'ja' && (() => { const a = voll(); a.vermoegen.auto = 'nein'; const x = e(a, 'VM'); return x.rbtnBGKfZ === 'nein' && !x.txtfKfZNameZ1; })());
ck('von Hand: Einzelheiten nach „ja“ werden genannt', A.vonHand(voll(), 'WEP', 1, TAG).includes('zu:angestellt5Jahre') && A.vonHand(voll(), 'VM', 0, TAG).includes('zu:konto') && A.vonHand(voll(), 'HA', 0, TAG).includes('konto'));
const BLATT = { HA: 0, WEP: 1, KI: 2, KDU: 0, EK: 0, VM: 0 };
Object.keys(BLATT).forEach((v) => {
  const fa = P.FASSUNGEN.find((x) => x.vordruck === v), a = arten(v), kn = fa.knoepfe || [];
  ck(v + ': freigegebene Felder gibt es im Vordruck, richtige Art, nichts Verbotenes', fa.akte.every((x) => a[x] === 'T') && fa.kreuze.every((x) => a[x] === 'C') && kn.every((x) => a[x] === 'R') && !fa.akte.concat(fa.kreuze).some((x) => /IBAN|KontoNr|txtfKonto|StID|RVNr|Unterschrift/.test(x) && !(v === 'VM' && /^txtf(Konto(Name|Nr)|(SparEinlage|SparBrief)KontoNr)Z\d+$/.test(x))), fa.kreuze.concat(fa.akte, kn).filter((x) => !a[x]));
  ck(v + ': jeder Eintrag ist freigegeben, kein Feld doppelt', (() => { const l = A.eintraege(voll(), v, BLATT[v], TAG); return new Set(l.map((x) => x.feld)).size === l.length && l.every((x) => (x.kreuz ? fa.kreuze : typeof x.ja === 'boolean' ? kn : fa.sicher.concat(fa.akte)).includes(x.feld)); })());
  ck(v + ': Unterschrift immer von Hand', A.vonHand(voll(), v, BLATT[v], TAG).includes('unterschrift'));
});

// So viel wie möglich von selbst: nur dieselbe Tatsache, nie Eigenes überschreiben
const F = require(path.join(ROOT, 'src', 'formulare.js'));
const CHECK = { adults: 2, kids: 2, young: 0, miete: 620, heizkosten: 90, warmwasser: true, autoWert: 3000, einkommen: [{ art: 'lohn', b: '900', p: 1 }, { art: 'alg', b: 700, p: 2 }] };
const cc = A.ausCheck(A.leer(), CHECK, { name: 'Mira Beispiel', geb: '4.5.1990', strasse: 'Musterweg 4a', ort: '91054 Erlangen', tel: '0123' }, F);
ck('aus dem Check: Haushalt, Name, Anschrift, Arbeit, Arbeitslosengeld, Mietwohnung, Boiler', cc.personen.map((p) => p.rolle).join() === 'ich,partner,kind,kind' && cc.personen[0].vor === 'Mira' && cc.personen[0].geb === '04.05.1990' && cc.personen[0].nr === '4a' && cc.personen[0].plz === '91054' && cc.personen[0].arbeit === 'ja' && cc.personen[1].einnahmen.join() === 'Arbeitslosengeld' && cc.wohnen === 'miete' && cc.warmwasser === 'dezentral', cc);
ck('aus dem Check: keine Beträge, kein Auto, kein „nein“ erfunden', !['grundmiete', 'heizkosten', 'pauschalmiete', 'pauschal'].some((k) => k in cc) && !cc.autos.length && !JSON.stringify(cc).includes('nein'));
ck('aus dem Check: eigene Antworten und Personen bleiben', (() => { const a = voll(), v = JSON.stringify(a); A.ausCheck(a, { adults: 1, kids: 5, miete: 0, wohnart: 'eigentum' }, { name: 'Andere Person', geb: '1.1.2000' }, F); delete a.ausCheck; delete a.checkStand; delete a.quelleFuer; return JSON.stringify(a) === v; })());
ck('aus dem Check nur einmal: Abgewähltes, Gelöschtes und entfernte Personen kommen nicht zurück', (() => { const a = A.ausCheck(A.leer(), CHECK, { name: 'Mira Beispiel', tel: '0123' }, F); a.personen.splice(1, 1); a.personen[0].tel = ''; a.personen[0].einnahmen = ['Keine']; A.ausCheck(a, CHECK, { name: 'Mira Beispiel', tel: '0123' }, F); return a.personen.length === 3 && !a.personen[0].tel && a.personen[0].einnahmen.join() === 'Keine'; })());
ck('Verwandte oder Mitbewohner laut Check: weder Personenzahl noch alleinerziehend gefolgert', (() => { const a = A.ausCheck(A.leer(), { adults: 1, kids: 1, miete: 500, hhAndere: 'verwandte' }, {}, F); a.personen[1].geb = '14.03.2018'; A.folgern(a, TAG); return !a.personenWohnung && !a.personen[0].jn.alleinerziehend; })());
ck('mehrteiliger Name wird nicht geraten', !A.ausCheck(A.leer(), {}, { name: 'Ana García López' }, F).personen[0].vor);
const fg = A.folgern({ personen: [{ rolle: 'ich' }, { rolle: 'kind', geb: '14.03.2018' }, { rolle: 'kind', geb: '01.01.2011' }], wohnen: 'miete' }, TAG);
ck('Folgerungen: Schulkind, ledig unter 18, alleinerziehend, Personenzahl; nicht bei Erwachsenen im Haushalt; allein wird gefragt', fg.personen[1].jn.schueler === 'ja' && !fg.personen[2].jn.schueler && fg.personen[2].familienstand === 'ledig' && fg.personen[0].jn.alleinerziehend === 'ja' && fg.personenWohnung === '3' &&
  !A.folgern({ personen: [{ rolle: 'ich' }, { rolle: 'andere' }, { rolle: 'kind', geb: '14.03.2018' }] }, TAG).personen[0].jn.alleinerziehend && !A.folgern({ personen: [{ rolle: 'ich' }], wohnen: 'miete' }, TAG).personenWohnung);
ck('Folgerungen überschreiben nichts', (() => { const a = voll(); a.personen[2].jn.schueler = 'nein'; const v = JSON.stringify(a); A.folgern(a, TAG); return JSON.stringify(a) === v; })());
ck('Folgerungen veralten nicht: Geburtsdatum, Haushalt und Personenzahl geändert → neu gezogen; eigene Antwort bleibt', (() => {
  const a = { personen: [{ rolle: 'ich' }, { rolle: 'kind', geb: '14.03.2018' }], wohnen: 'miete' }; A.folgern(a, TAG); const k = a.personen[1];
  k.geb = '14.03.2024'; A.folgern(a, TAG); const klein = !k.jn.schueler; k.geb = '14.03.2010'; A.folgern(a, TAG); const teen = k.familienstand === 'ledig'; k.geb = '14.03.2001'; A.folgern(a, TAG); const gross = !k.familienstand && !a.personen[0].jn.alleinerziehend;
  a.personen.push({ rolle: 'partner' }); A.folgern(a, TAG); const drei = a.personenWohnung === '3'; a.personenWohnung = '5'; a.personen.pop(); A.folgern(a, TAG);
  return klein && teen && gross && drei && a.personenWohnung === '5';
})());
ck('abgeleitete Antworten verschwinden mit ihrem Grund (Arbeit, Selbständigkeit, Eigenheim)', (() => { const a = { personen: [{ rolle: 'ich', arbeit: 'ja', jn: { selbstJetzt: 'ja' } }], wohnen: 'eigentum' }; A.folgern(a, TAG); const p = a.personen[0], da = p.jn.angestellt5Jahre === 'ja' && p.jn.selbst5Jahre === 'ja' && a.vermoegen.selbstImHaushalt === 'ja' && a.vermoegen.eigenheim === 'ja';
  p.arbeit = 'nein'; p.jn.selbstJetzt = 'nein'; a.wohnen = 'miete'; A.folgern(a, TAG); return da && !p.jn.angestellt5Jahre && !p.jn.selbst5Jahre && !a.vermoegen.selbstImHaushalt && !a.vermoegen.eigenheim; })());
ck('Widerspruch: alleinerziehend mit Partner, Miete mit Eigenheim', fehlt(jn(0, { alleinerziehend: 'ja' })) === 'alleinerziehend' && (() => { const a = voll(); a.vermoegen.eigenheim = 'ja'; return fehlt(a) === 'eigenheim'; })());
ck('Bestätigung gilt nur, solange die Grundlage gleich bleibt', (() => { const a = voll(), alle1 = ['haushalt', 'adresse', 'familie', 'lage', 'kasse', 'arbeit', 'einnahmen', 'frueher', 'wohnen', 'vermoegen', 'beginn']; const vorher = alle1.every((x) => !A.bestaetigt(a, x, TAG)); alle1.forEach((x) => A.bestaetige(a, x, TAG)); const ok = alle1.every((x) => A.bestaetigt(a, x, TAG));
  a.personen[2].geb = '01.01.2023'; const geb = !A.bestaetigt(a, 'lage', TAG) && A.bestaetigt(a, 'beginn', TAG); a.personen[2].geb = '16.01.2012'; a.wohnen = 'eigentum'; const w1 = !A.bestaetigt(a, 'vermoegen', TAG) && A.bestaetigt(a, 'lage', TAG); a.personen[1].arbeit = 'ja'; const ar = !A.bestaetigt(a, 'frueher', TAG); a.personen.pop(); return vorher && ok && geb && w1 && ar && !A.bestaetigt(a, 'wohnen', TAG) && !A.bestaetigt(a, 'einnahmen', TAG); })());
const TD1 = ['I<UTOD231458907<<<<<<<<<<<<<<<', '7408122F1204159UTO<<<<<<<<<<<6', 'ERIKSSON<<ANNA<MARIA<<<<<<<<<<'], TD3 = ['P<UTOERIKSSON<<ANNA<MARIA<<<<<<<<<<<<<<<<<<<', 'L898902C36UTO7408122F1204159ZE184226B<<<<<10'];
ck('Ausweis: abgeschnittener Name wird gemeldet', (() => { const l = 'ERIKSSON<<ANNA<MARIA<JOSEFINEX'; return l.length === 30 && A.ausweis([TD1[0], TD1[1], l].join('\n'), TAG).gekuerzt && !A.ausweis(TD1.join('\n'), TAG).gekuerzt; })());
ck('Personentausch bei gleicher Zahl und Kind wird 15: jede abhängige Seite wieder offen, auch Vermögen', (() => { const S1 = ['adresse', 'familie', 'lage', 'gesundheit', 'kasse', 'arbeit', 'einnahmen', 'frueher', 'wohnen', 'vermoegen'];
  const b = voll(); S1.forEach((x) => A.bestaetige(b, x, TAG)); const alt = b.personen.splice(1, 1)[0]; b.personen.splice(1, 0, Object.assign({}, alt, { id: undefined })); A.kennungen(b);
  const k = voll(), ki = k.personen.findIndex((p) => p.rolle === 'kind'); k.personen[ki].geb = '10.01.2012'; S1.forEach((x) => A.bestaetige(k, x, '2027-01-04')); return S1.every((x) => !A.bestaetigt(b, x, TAG)) && S1.every((x) => A.bestaetigt(k, x, '2027-01-05') && !A.bestaetigt(k, x, '2027-01-11')); })());
// Ausweis: Prüfziffern selbst berechnet (ICAO Doc 9303-3), Muster ERIKSSON aus Doc 9303-5 (TD1) und 9303-4 (Reisepass)
const aw = A.ausweis('Rückseite\n' + TD1.join('\n'), TAG), pass = A.ausweis(TD3.join('\n'), TAG);
ck('Ausweis und Reisepass gelesen, keine Ausweisnummer im Ergebnis', aw && aw.vor === 'Anna Maria' && aw.nach === 'Eriksson' && aw.geb === '12.08.1974' && pass && pass.geb === '12.08.1974' && pass.nach === 'Eriksson' && !/D23145890|L898902C3/.test(JSON.stringify([aw, pass])), [aw, pass]);
ck('Ausweis: O statt 0 im Datum wird über die Prüfziffer gerettet, jede verfälschte Ziffer abgelehnt', !!A.ausweis([TD1[0], TD1[1].replace('7408122', '74O8122'), TD1[2]].join('\n'), TAG) && [0, 1, 2, 3, 4, 5].every((i) => { const l = TD1[1].split(''); l[i] = String((+l[i] + 1) % 10); return A.ausweis([TD1[0], l.join(''), TD1[2]].join('\n'), TAG) === null; }));
ck('Ausweis: fehlende Zeile, Fließtext oder leer → nichts', A.ausweis(TD1.slice(1).join('\n'), TAG) === null && A.ausweis('Personalausweis Mira Beispiel 04.05.1990', TAG) === null && A.ausweis('', TAG) === null);

// Konto, Steuer-ID, Rentennummer, Geschlecht: Prüfziffern, eigener Weg, nie in der Akte. Muster: IBAN DE89… (ISO 13616), Steuer-ID 86095742719 und RV 15070649C103 (öffentliche Beispiele)
ck('Prüfziffern: Muster gültig, jede geänderte Ziffer und Zahlendreher abgelehnt', A.iban('DE89 3704 0044 0532 0130 00') === 'DE89370400440532013000' && A.steuer('86 095 742 719') === '86095742719' && A.rente('15 070649 C 103') === '15070649C103' &&
  [['iban', 'DE89370400440532013000'], ['steuer', '86095742719'], ['rente', '15070649C103']].every(([f, v]) => [...v].every((z, i) => !/\d/.test(z) || A[f](v.slice(0, i) + ((+z + 1) % 10) + v.slice(i + 1)) === '')) && A.iban('AT611904300234573201') === '');
const GEHEIM = { inhaber: 'Ana von der Heide', iban: 'DE89370400440532013000', personen: { p1: { steuer: '86095742719', rv: '15070649C103', geschlecht: 'w' }, p2: { geschlecht: 'm', steuer: '123' }, p3: { geschlecht: 'k' } } };
const pe = (v, i) => o(A.privatEintraege(voll(), GEHEIM, v, i, TAG));
ck('privat: richtige Felder je Formular, Ungültiges bleibt leer, andere Formulare leer', pe('HA', 0).txtfKontoIBAN === 'DE89370400440532013000' && pe('HA', 0).chbxWeiblich === 'X' && pe('HA', 0).txtfRVNr === '15070649C103' && pe('WEP', 1).chbxBGMaennlich === 'X' && !pe('WEP', 1).numfStIDNr && pe('KI', 2).chbxKindKeine === 'X' && !pe('HA', 0).chbxMaennlich && A.privatEintraege(voll(), GEHEIM, 'EK', 0, TAG).length === 0 && A.privatEintraege(voll(), GEHEIM, 'KI', 1, TAG).length === 0 && A.privatEintraege(voll(), null, 'HA', 0, TAG).length === 0);
ck('Konto und Nummern hängen an der Person, nicht an der Reihenfolge; Kennungen werden nie wiederverwendet', (() => { const a = voll(); a.personen.splice(1, 1); const ki = o(A.privatEintraege(a, GEHEIM, 'KI', 1, TAG)); a.personen.push({ rolle: 'partner' }); A.kennungen(a); return ki.chbxKindKeine === 'X' && !ki.chbxKindMaennlich && a.personen[a.personen.length - 1].id === 'p5'; })());
ck('Karte mit anderem Menschen überschrieben: Nummern weg; geheiratet: bleiben; anderer Vorname (Zwilling oder Tippfehler?): stehen nirgends, bleiben aber gespeichert, bis die Person antwortet', (() => { const g = () => { const x = JSON.parse(JSON.stringify(GEHEIM)); x.personen.p1.fuer = A.wer(voll().personen[0]); return x; }, mit = (o1) => { const a = voll(); Object.assign(a.personen[0], o1); return a; };
  const hat = (a) => A.privatEintraege(a, g(), 'HA', 0, TAG).some((x) => x.wert === '86095742719' || String(x.wert).replace(/\D/g, '') === '86095742719'); return hat(voll()) && !hat(mit({ vor: 'Jan', nach: 'Anders', geb: '01.01.1988' })) && hat(mit({ nach: 'Verheiratet' })) && !hat(mit({ vor: 'Lea' })) && !!A.privatPassend(mit({ vor: 'Lea' }), g(), true).personen.p1; })());
ck('Kontoinhaber leer: Name der antragstellenden Person, auch nach einer Korrektur', (() => { const a = voll(); a.personen[0].vor = 'Mira'; a.personen[0].nach = 'Neu'; return o(A.privatEintraege(a, { iban: GEHEIM.iban }, 'HA', 0, TAG)).txtfKonto === 'Mira Neu'; })());
ck('andere Person stellt den Antrag: Konto der alten Person weg, auch mit eigenem Inhaber; geheiratet: bleibt', (() => { const g = (inh) => ({ inhaber: inh, iban: GEHEIM.iban, fuer: A.wer(voll().personen[0]) }), a = voll(), b = voll(); Object.assign(a.personen[0], { vor: 'Jan', nach: 'Anders', geb: '01.01.1988' }); b.personen[0].nach = 'Verheiratet';
  const hat = (x, inh) => A.privatEintraege(x, g(inh), 'HA', 0, TAG).some((y) => /^txtfKonto/.test(y.feld)); return hat(voll()) && hat(b) && !hat(a) && !hat(a, 'Mira Alt') && A.vonHand(a, 'HA', 0, TAG, g()).includes('konto'); })());
ck('gleiche Steuer-ID oder Rentennummer bei zwei Personen: bei beiden leer und von Hand', (() => { const a = voll(), g = { personen: { p1: { steuer: '86095742719', rv: '15070649C103' }, p2: { steuer: '86 095 742 719', rv: '15070649 C 103' } } }; const f = a.personen.map((p, i) => A.privatEintraege(a, g, ['HA', 'WEP'][i] || 'KI', i, TAG)); return f.every((x) => !x.length) && A.vonHand(a, 'HA', 0, TAG, g).includes('nummern'); })());
ck('Familienstand offen: Anlage VE nur „wenn ihr nicht verheiratet seid“', (() => { const a = voll(); a.personen[0].familienstand = ''; return A.formulare(a, TAG).filter((x) => x.vordruck === 'VE').every((x) => /nicht verheiratet/.test(x.vielleicht)) && A.formulare(a, TAG).some((x) => x.vordruck === 'VE'); })());
ck('Mitbewohner ohne Geburtsdatum hält nicht auf; Kennungen ohne Zähler doppeln sich nicht', (() => { const a = voll(); a.personen.push({ rolle: 'andere', vor: 'Uta', nach: 'Muster' }); delete a.zaehler; A.kennungen(a); const n = a.personen.length - 1; return !A.fehlende(a, TAG).some((x) => x.person === n && x.id === 'geb') && new Set(a.personen.map((p) => p.id)).size === n + 1; })());
ck('privat steht nie in den Einträgen der Akte', Object.keys(BLATT).every((v) => A.eintraege(Object.assign(voll(), GEHEIM.iban ? { iban: GEHEIM.iban } : {}), v, BLATT[v], TAG).every((x) => x.aus === 'akte' && !/IBAN|txtfKonto|StID|RVNr/.test(x.feld))));
ck('von Hand: Erledigtes fällt weg, Unterschrift bleibt', A.vonHand(voll(), 'HA', 0, TAG, GEHEIM).every((x) => !['konto', 'nummern', 'geschlecht'].includes(x)) && A.vonHand(voll(), 'HA', 0, TAG, GEHEIM).includes('unterschrift') && A.vonHand(voll(), 'WEP', 1, TAG, GEHEIM).includes('nummern'));

(async () => {
  let L = null;
  for (const w of [process.env.PDFLIB_PFAD, path.join(ROOT, 'app', 'node_modules', 'pdf-lib')].filter(Boolean)) { try { L = L || require(w); } catch (e) { /* weiter */ } }
  if (!L && process.env.CI) ck('pdf-lib vorhanden (cd app && npm ci)', false);
  if (!L) console.log('Haushaltsakte: Prüfungen am PDF übersprungen (cd app && npm ci)');
  else {
    const pdf = async (v) => {
      const doc = await L.PDFDocument.create(), pg = doc.addPage([595, 842]), form = doc.getForm(); let y = 800;
      for (const [name, art] of FIX[v].felder) {
        y = y < 40 ? 800 : y - 4;
        if (art === 'T') form.createTextField(name).addToPage(pg, { x: 20, y, width: 200, height: 3 });
        else if (art === 'C') form.createCheckBox(name).addToPage(pg, { x: 230, y, width: 3, height: 3 });
        else { const r = form.createRadioGroup(name); r.addOptionToPage('ja, fuegen Sie Nachweise bei', pg, { x: 240, y, width: 3, height: 3 }); r.addOptionToPage('nein - weiter mit 42', pg, { x: 250, y, width: 3, height: 3 }); }
      }
      return doc.save();
    };
    const lies = async (b) => Object.fromEntries((await L.PDFDocument.load(b)).getForm().getFields().map((f) => [f.getName(), f instanceof L.PDFTextField ? f.getText() || '' : f instanceof L.PDFCheckBox ? (f.isChecked() ? 'X' : '') : (/^(ja|nein)/.exec(f.getSelected() || '') || [''])[0]]));
    // AMT_PDF=<Ordner mit den amtlichen PDFs>: derselbe Test an den echten Vordrucken (von Hand, die PDFs liegen nicht im Repo)
    const echt = (v) => { const d = process.env.AMT_PDF; if (!d) return null; const f = path.join(d, FIX[v].url.split('/').pop()); return new Uint8Array(fs.readFileSync(f)); };
    for (const v of Object.keys(BLATT)) {
      const fa = P.FASSUNGEN.find((x) => x.vordruck === v), leer = echt(v) || await pdf(v), l = A.eintraege(voll(), v, BLATT[v], TAG), soll = o(l);
      const neu = await P.fuellen(L, leer, fa.id, l), ist = await lies(neu);
      if (process.env.AMT_AUS) fs.writeFileSync(path.join(process.env.AMT_AUS, v + '.pdf'), neu);
      ck(v + ': im PDF steht genau das, sonst nichts', Object.keys(ist).every((k) => ist[k] === (soll[k] || '')), Object.keys(ist).filter((k) => ist[k] !== (soll[k] || '')));
    }
    // Schon benutzte Datei (Prüfer-Funde 25.12.2026): ablehnen, statt Angaben einer anderen Person stehen zu lassen oder Eigenes zu löschen
    const nochmal = async (v, i0, i1) => { const fa = P.FASSUNGEN.find((x) => x.vordruck === v), b1 = await P.fuellen(L, echt(v) || await pdf(v), fa.id, A.eintraege(voll(), v, i0, TAG)); try { await P.fuellen(L, b1, fa.id, A.eintraege(voll(), v, i1, TAG)); return ''; } catch (x) { return x.code; } };
    ck('schon ausgefüllte Datei wird abgelehnt (gleiche und andere Person)', await nochmal('EK', 0, 1) === 'nichtLeer' && await nochmal('WEP', 1, 3) === 'nichtLeer' && await nochmal('HA', 0, 0) === 'nichtLeer');
    // Druckdatei: alle Seiten, Werte fest im Bild, keine Felder mehr
    {
      const teile = []; for (const v of ['HA', 'KDU']) teile.push(await P.fuellen(L, echt(v) || await pdf(v), P.FASSUNGEN.find((x) => x.vordruck === v).id, A.eintraege(voll(), v, 0, TAG)));
      const n1 = (await Promise.all(teile.map((b) => L.PDFDocument.load(b)))).reduce((a, d) => a + d.getPageCount(), 0), eine = await P.zusammen(L, teile), d1 = await L.PDFDocument.load(eine);
      if (process.env.AMT_AUS) fs.writeFileSync(path.join(process.env.AMT_AUS, 'komplett.pdf'), eine);
      ck('eine Druckdatei: alle Seiten, keine offenen Felder', d1.getPageCount() === n1 && d1.getForm().getFields().length === 0);
      ck('Druckdatei: keine toten Verweise auf den Seiten', d1.getPages().every((pg) => { const an = pg.node.Annots(); return !an || an.asArray().every((x) => d1.context.lookup(x)); }));
    }
    for (const [v, i] of [['HA', 0], ['WEP', 1], ['KI', 2]]) {
      const fa = P.FASSUNGEN.find((x) => x.vordruck === v), l = A.eintraege(voll(), v, i, TAG).concat(A.privatEintraege(voll(), GEHEIM, v, i, TAG)), soll = o(l), ist = await lies(await P.fuellen(L, echt(v) || await pdf(v), fa.id, l));
      ck(v + ' mit Konto und Nummern: im PDF steht genau das', Object.keys(ist).every((k) => ist[k] === (soll[k] || '')) && P.PRIVAT[v].every((f) => arten(v)[f]), Object.keys(ist).filter((k) => ist[k] !== (soll[k] || '')));
    }
    const kduPdf = await pdf('KDU'), code = async (x1) => { try { await P.fuellen(L, kduPdf, 'KDU-2026-10', [x1]); return ''; } catch (x) { return x.code; } };
    ck('Betrag ohne Antwort aus der Akte bleibt gesperrt (Check-Wert)', await code({ feld: 'numfBedarfHeizkosten', wert: '90,00' }) === 'nichtErlaubt');
    ck('Kreuz ohne Antwort aus der Akte bleibt gesperrt', await code({ feld: 'chbxWohnenMiete', kreuz: true }) === 'nichtErlaubt');
    ck('Miete direkt an Vermieter nur mit eigener Antwort, IBAN und Unterschrift auch mit Akte gesperrt', await code({ feld: 'rbtnMieteDirekt', ja: true }) === 'nichtErlaubt' && await code({ feld: 'rbtnMieteDirekt', ja: true, aus: 'akte' }) === '' && await code({ feld: 'txtfVermieterIBAN', wert: 'DE00', aus: 'akte' }) === 'nichtErlaubt' && await code({ feld: 'dateUnterschriftPerson', wert: '01.01.2027', aus: 'akte' }) === 'nichtErlaubt');
    ck('ungültiger Betrag aus der Akte wird abgelehnt', await code({ feld: 'numfBedarfHeizkosten', wert: '90 Euro', aus: 'akte' }) === 'ungueltig');
  }
  // Was SoLo selbst setzt, nimmt SoLo auch zurück (Prüferfund G1, 25.12.2026): Auslöser an → aus, danach steht wieder, was vorher dastand
  { const neu = (vor) => A.kennungen({ v: 1, gesehen: { lage: 'x' }, vermoegen: {}, personen: [{ rolle: 'ich', geb: '04.05.1990', jn: vor ? { andereLeistung: vor } : {} }, { rolle: 'kind', geb: '01.02.2016', beziehung: 'leiblich', jn: {} }, { rolle: 'kind', geb: '01.02.2018', beziehung: 'leiblich', jn: {} }] }), al = (a) => a.personen[0].jn.andereLeistung;
    for (const vor of ['nein', undefined]) for (const danach of ['nein', 'ja', 'aussen']) { const a = neu(vor); A.kindergeldAntwort(a, 1, 'beantragt', TAG); const an = al(a); a.gesehen.lage = 'x'; A.kindergeldAntwort(a, 1, danach, TAG); ck('[akte-auto] Kindergeld „beantragt“ → „' + danach + '“: andere Leistung wieder ' + (vor || 'offen'), an === 'ja' && al(a) === vor && !a.gesehen.lage && !a.leistungAuto, al(a)); }
    { const a = neu('nein'); A.kindergeldAntwort(a, 1, 'beantragt', TAG); A.kindergeldAntwort(a, 2, 'beantragt', TAG); A.kindergeldAntwort(a, 1, 'nein', TAG); ck('[akte-auto] zweites Kind noch beantragt: bleibt', al(a) === 'ja'); a.personen.splice(2, 1); A.haushaltGeaendert(a); ck('[akte-auto] Kind entfernt: zurück', al(a) === 'nein'); }
    { const a = neu('ja'); A.kindergeldAntwort(a, 1, 'beantragt', TAG); A.kindergeldAntwort(a, 1, 'nein', TAG); ck('[akte-auto] eigenes „ja“ von vorher bleibt', al(a) === 'ja'); } { const a = neu('ja'); a.personen[0].jn = {}; A.kindergeldAntwort(a, 1, 'beantragt', TAG); a.personen[0].jn.andereLeistung = 'nein'; A.kindergeldAntwort(a, 1, 'nein', TAG); ck('[akte-auto] eigenes „nein“ danach bleibt', al(a) === 'nein'); }
    { const a = neu(); A.kindergeldAntwort(a, 1, 'ja', TAG); const an = (a.personen[0].einnahmen || []).includes('Kindergeld'); A.kindergeldAntwort(a, 1, 'nein', TAG); ck('[akte-auto] Kreuz „Kindergeld“ bei den Einnahmen: gesetzt und zurückgenommen', an && !(a.personen[0].einnahmen || []).includes('Kindergeld')); }
    // Folgerungen: [Name, an, aus, lesen]
    const F = [['alleinerziehend', (a) => { a.personen.length = 2; }, (a) => { a.personen.push({ id: 'p9', rolle: 'partner', jn: {} }); }, (a) => a.personen[0].jn.alleinerziehend], ['eigenheim', (a) => { a.wohnen = 'eigentum'; }, (a) => { a.wohnen = 'miete'; }, (a) => a.vermoegen.eigenheim], ['angestellt5Jahre', (a) => { a.personen[0].arbeit = 'ja'; }, (a) => { a.personen[0].arbeit = 'nein'; }, (a) => a.personen[0].jn.angestellt5Jahre],
      ['selbst5Jahre', (a) => { a.personen[0].jn.selbstJetzt = 'ja'; }, (a) => { a.personen[0].jn.selbstJetzt = 'nein'; }, (a) => a.personen[0].jn.selbst5Jahre], ['selbstImHaushalt', (a) => { a.personen[0].jn.selbstJetzt = 'ja'; }, (a) => { a.personen[0].jn.selbstJetzt = 'nein'; }, (a) => a.vermoegen.selbstImHaushalt], ['schueler', (a) => { a.personen[1].geb = '01.02.2016'; }, (a) => { a.personen[1].geb = '01.02.2023'; }, (a) => a.personen[1].jn.schueler],
      ['familienstand', (a) => { a.personen[1].geb = '01.02.2010'; }, (a) => { a.personen[1].geb = '01.02.2005'; }, (a) => a.personen[1].familienstand], ['elternteilAussen', (a) => { a.personen[1].jn.wechselmodell = 'ja'; a.personen.push({ id: 'p9', rolle: 'partner', jn: {} }); }, (a) => { a.personen[1].jn.wechselmodell = 'nein'; }, (a) => a.personen[1].jn.elternteilAussen], ['personenWohnung', (a) => { a.wohnen = 'miete'; }, (a) => { a.wohnen = ''; }, (a) => a.personenWohnung]];
    for (const [name, an, aus, lies] of F) { const a = neu(); an(a); A.folgern(a, TAG, null); const x = lies(a); aus(a); A.folgern(a, TAG, null); ck('[akte-auto] Folgerung ' + name + ': gesetzt und zurückgenommen', x !== undefined && lies(a) === undefined, [x, lies(a)]); }
    { const k = { iban: 'DE89370400440532013000', personen: {} }, a = neu(); A.folgern(a, TAG, k); const x = a.vermoegen.konto; A.folgern(a, TAG, { personen: {} }); ck('[akte-auto] Folgerung Konto: gesetzt und zurückgenommen', x === 'ja' && a.vermoegen.konto === undefined); } }
  console.log(fails ? fails + ' von ' + n + ' Prüfungen FEHLGESCHLAGEN (akte)' : 'Haushaltsakte: alle ' + n + ' Prüfungen bestanden');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.log('FAIL [akte] Abbruch: ' + (e && e.stack)); process.exit(1); });
