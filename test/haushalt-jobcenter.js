// Erfundene Haushalte für das Jobcenter (Hauptantrag, Weiterbewilligung, Anlagen): test/test-akte-anlagen.js und tools/ausfuell-haushalte.js.
'use strict';
const A = require('../src/akte.js'), N = require('../src/akte-anlagen.js'), TAG = '2027-01-15';
const nein = (l, o) => Object.assign(Object.fromEntries(l.map((x) => [x, 'nein'])), o || {});
const JNALLE = A.JN.map((x) => x[0]).concat(A.EKJN.map((x) => x[0]));
const kopie = (x) => JSON.parse(JSON.stringify(x));
const mensch = (rolle, vor, nach, geb, mehr, j) => Object.assign({ rolle, vor, nach, geb, geburtsort: 'Bamberg', geburtsland: 'Deutschland', staat: 'deutsch', kasse: 'Musterkasse', arbeit: 'nein', einnahmen: ['Keine'], jn: nein(JNALLE, Object.assign({ erwerbsfaehig: 'ja', gesetzlich: 'ja' }, j)) }, mehr);
// 0 ich (geschieden, arbeitet), 1 Partner (getrennt, 55, privat versichert), 2 Kind 8 und 3 Kind 11 (gleicher Vater außerhalb), 4 Kind 16 des Partners, 5 Kind 25 (HG), 6 Oma (andere, verwandt), 7 Mitbewohner (nicht verwandt)
const AUSSEN = (v, o) => Object.fromEntries(Object.entries(Object.assign({ Vor: 'Cem', Nach: 'Muster', Geb: '5.6.1985', GebName: 'Alt', Str: 'Fernweg', Nr: '9', Plz: '04109', Ort: 'Leipzig', Land: 'Deutschland', Bei: 'Familie Muster' }, o)).map(([k, w]) => [v + k, w]));
const VERTR = { vertretung: 'ja', vertretungDurch: 'anwalt', vertretungName: 'Kanzlei Beispiel', vertretungStr: 'Hof', vertretungNr: '2', vertretungPlz: '91054', vertretungOrt: 'Erlangen' };
const UH3 = Object.assign({ e2Stand: 'bekannt', elternEhe: 'nein', vaterschaft: 'ja', vaterschaftAm: '1.2.2019', unterhalt: 'ja', unterhaltBetrag: '100', vereinbarung: 'ja', vereinbartBetrag: '300,5', vorschuss: 'nein', vorschussAntrag: 'ja', vorschussEnde: 'nein',
  lernort: 'schule', schule: 'Grundschule Mitte', schuleEnde: '7.2029', ausbildungGeplant: 'nein' }, AUSSEN('e2'), VERTR, { vertretungDurch: 'jugendamt' });
const voll = () => {
  const a = { v: 1, bgNr: '12345BG0001234', beginn: 'sofort', wohnen: 'miete', personenWohnung: '8', pauschal: 'nein', grundmiete: '530', nebenkosten: '120', heizkosten: '90', sonstigeKosten: 'ja', sonstigerBetrag: '25', warmwasser: 'zentral', autos: [], vermoegen: nein(A.VMJN.map((x) => x[0])),
    personen: [
      mensch('ich', 'Ana', 'Beispiel', '1.2.1990', { str: 'Musterweg', nr: '4', plz: '91054', ort: 'Erlangen', familienstand: 'geschieden', familienstandSeit: { stand: 'geschieden', am: '3.4.2022' }, arbeit: 'ja', ag: 'Bäckerei Beispiel', agStr: 'M', agNr: '1', agPlz: '91054', agOrt: 'Erlangen', lohnMonat: 'laufend', einnahmen: ['Kindergeld', 'Wohngeld', 'Sonstige'] }, { angestellt5Jahre: 'ja', ehrenamt: 'ja' }),
      mensch('partner', 'Ali', 'Muster', '03.04.1971', { familienstand: 'getrennt', familienstandSeit: { stand: 'getrennt', am: '5.5.2025' }, einnahmen: ['Renten'] }, { nichtPflicht: 'ja', gesetzlich: 'nein' }),
      mensch('kind', 'Leo', 'Beispiel', '16.01.2018', { beziehung: 'leiblich' }, { schueler: 'ja', elternteilAussen: 'ja' }), mensch('kind', 'Mia', 'Beispiel', '14.03.2015', { beziehung: 'leiblich' }, { schueler: 'ja', elternteilAussen: 'ja', wechselmodell: 'ja' }),
      mensch('kind', 'Tom', 'Muster', '10.10.2010', { beziehung: 'partnerkind', familienstand: 'ledig' }, { schueler: 'ja', elternteilAussen: 'ja' }), mensch('kind', 'Jan', 'Beispiel', '10.10.2001', { beziehung: 'leiblich', familienstand: 'ledig' }),
      { rolle: 'andere', vor: 'Uta', nach: 'Alt', geb: '1.1.1950' }, { rolle: 'andere', vor: 'Kim', nach: 'Dritt', geb: '2.2.1992' }] };
  A.kennungen(a);
  Object.assign(N.ablage(a, 2, 'UH3', TAG), UH3); Object.assign(N.ablage(a, 3, 'UH3', TAG), UH3, { elternWie: 'p3', schule: 'Mittelschule' });
  Object.assign(N.ablage(a, 4, 'UH3', TAG), UH3, { e2Stand: 'unbekannt', elternEhe: 'ja', vorschuss: 'ja', unterhalt: 'nein', vereinbarung: 'nein', vertretung: 'nein', lernort: 'ausbildung', schule: 'Berufsschule', beruf: 'Koch', ausbildungGeplant: 'ja', ausbildungAb: '9.2027' });
  Object.assign(N.ablage(a, 0, 'UH1', TAG), { scheidungAm: '4.4.2022', exVerstorben: 'nein', unterhalt: 'nein', vereinbarung: 'nein', vertretung: 'nein' }, AUSSEN('ex'));
  Object.assign(N.ablage(a, 1, 'UH1', TAG), { eheSeit: '1.1.2000', scheidungsantrag: 'ja', scheidungsantragAm: '1.6.2026', exVerstorben: 'ja', unterhalt: 'ja', unterhaltBetrag: '50', vereinbarung: 'ja', vereinbartBetrag: '60' }, VERTR, AUSSEN('ex', { Vor: 'Eva' }));
  Object.assign(N.ablage(a, 1, 'VE', TAG), { ueberEinJahr: 'nein', gemeinsamesKind: 'nein', versorgen: 'nein', verfuegen: 'nein', gruende: 'Wir haben getrennte Kassen.' });
  Object.assign(N.ablage(a, 1, 'SV', TAG), { privat: 'ja', hauptberuflichSelbst: 'nein', beihilfe: 'nein', versicherungsfrei: 'ja', zuschuss: 'ja' });
  Object.assign(N.ablage(a, 5, 'HG', TAG), { hilfe: 'nein', wohnungInhaber: 'nein', wohntKostenlos: 'nein', beteiligung: '150' });
  N.ablage(a, 6).verwandt = 'ja'; Object.assign(N.ablage(a, 6, 'HG', TAG), { mitWem: 'p1', verhaeltnis: 'Großmutter', hilfe: 'ja', hilfeWer: 'p1', hilfeBetrag: '50', hilfeWann: 'monatlich', wohnungInhaber: 'ja', wirKostenlos: 'nein', wirZahlen: '400', gesamtkosten: '900' });
  N.ablage(a, 7).verwandt = 'nein'; Object.assign(N.ablage(a, 7, 'VE', TAG), { partner: 'nein', ueberEinJahr: 'ja', gemeinsamesKind: 'nein', versorgen: 'nein', verfuegen: 'nein' });
  Object.assign(N.ablageWba(a, TAG), { ende: '2.2027', haushaltStimmt: 'ja', wohnungStimmt: 'ja', geldStimmt: 'ja', anspruchStimmt: 'ja', vermoegenStimmt: 'ja', verhaeltnis: { p7: 'Großmutter', p8: 'nicht verwandt' }, lohn: { p1: '520' }, kinderEinkommen: 'nein', kinderSozial: 'nein',
    leistungen: { p1: { Kindergeld: { stelle: 'Familienkasse', betrag: '518' }, Wohngeld: { stelle: 'Stadt Erlangen', betrag: '100' } }, p2: { Renten: { stelle: 'DRV Bund', betrag: '400' } } }, andereArt: 'Trinkgeld',
    absetzung: 'ja', absetzungen: [{ wem: 'p1', art: 'Fahrtkosten', betrag: '49', tag: '1.12.2026' }], ehrenaemter: [{ wem: 'p1', art: 'Trainerin', tag: '15.12.2026' }], absehbar: ['Umzug', 'Sonstiges'], absehbarText: 'Beginn einer Ausbildung',
    vergangen: 'ja', aenderungen: [{ wem: 'p2', art: 'neues Konto', tag: '1.10.2026' }] });
  return a;
};

// ---------- Für den Ausfüll-Nachweis: [Name, Akte, Tag] ----------
const alles = () => {
  const a = voll(); a.personen = a.personen.slice(0, 6); a.personenWohnung = '6'; a.personen[5].geb = '10.10.2003'; a.personen[0].familienstand = a.personen[1].familienstand = 'verheiratet'; delete a.personen[0].familienstandSeit; delete a.personen[1].familienstandSeit;
  Object.assign(a.personen[0], { nach: 'Ahrens', lohnMonat: 'folge', tel: '09131 4711' }); Object.assign(a.personen[1], { staat: 'türkisch', geburtsland: 'Türkei', arbeit: 'ja', ag: 'Druckerei Beispiel', agStr: 'Hafenweg', agNr: '3', agPlz: '90402', agOrt: 'Nürnberg', lohnMonat: 'laufend' }); a.personen[1].jn.aufenthalt = 'ja';
  a.vermoegen = Object.assign(nein(A.VMJN.map((x) => x[0])), { auto: 'ja', konto: 'ja', bargeld: 'ja' }); a.autos = [{ wem: 'Ali Muster', modell: 'Kleinwagen', wert: '3.500', baujahr: '2014', km: '128.400' }]; besitz(a, 'konto', 2); besitz(a, 'bargeld', 1);
  a.mieteDirekt = 'ja'; a.vermieter = { name: 'Hausverwaltung Probe', str: 'Lindenplatz', nr: '12', plz: '90402', ort: 'Nürnberg' }; Object.assign(a.personen[0], { versicherungen: ['kfz', 'altersvorsorge', 'kinder', 'gesetzlich'], fahrt: { wo: 'anders', str: 'Hafenweg', nr: '3', plz: '90402', ort: 'Nürnberg', km: '18,5', tage: '4', wie: ['kfz', 'oeffis', 'sonst'], sonst: 'Fahrrad', zuschuss: 'nein' } }); a.personen[0].jn.fahrtkosten = 'ja'; return a;
};
// Einzelheiten zum Besitz, reihum auf die Personen der Bedarfsgemeinschaft verteilt
function besitz(a, art, n) { const l = a.personen.filter((p, i) => A.blatt(p, i, TAG)); (a.besitz = a.besitz || {})[art] = Array.from({ length: n }, (_, i) => { const p = l[i % l.length], z = { wem: p.id, fuer: A.wer(p), wert: (art === 'konto' && i === 1 ? '-' : '') + String(100 + i * 11) + ',50' }; if (art !== 'bargeld') z.art = 'Probe ' + art + ' ' + (i + 1); return z; }); }
const jaSager = () => { const a = alles(); a.beginn = 'spaeter'; a.beginnAb = '01.03.2027'; a.warmwasser = 'dezentral'; a.wohnen = 'eigentum'; A.VMJN.forEach((x) => { a.vermoegen[x[0]] = 'ja'; }); Object.keys(A.BESITZLISTE).forEach((x) => besitz(a, x, A.BESITZLISTE[x][0])); a.autos = Array.from({ length: 6 }, (_, i) => ({ wem: 'Ana Beispiel', modell: 'Modell ' + (i + 1), wert: '1.000', baujahr: String(2005 + i), km: String(90000 + i) })); a.personen.forEach((p) => { Object.keys(p.jn).forEach((k) => { p.jn[k] = p.jn[k] === 'ja' ? 'nein' : 'ja'; }); delete p.jn.keinWohnsitz; }); a.personen[0].staat = 'türkisch'; a.personen[0].geburtsland = 'Türkei'; Object.assign(a.personen[2], { staat: 'syrisch', geburtsland: 'Syrien' }); return a; };
// Ohne feste Wohnung, ohne Konto, in den letzten fünf Jahren ohne Arbeit
const ohneAlles = () => { const a = einfach(); Object.assign(a.personen[0], { str: '', nr: '', plz: '', ort: '' }); Object.assign(a.personen[0].jn, { keinWohnsitz: 'ja', angestellt5Jahre: 'nein', selbst5Jahre: 'nein', ersatzleistung5Jahre: 'nein', dienst5Jahre: 'nein', pflege5Jahre: 'nein' }); a.ohneKonto = true; return a; };
const einfach = () => { const a = voll(); a.personen = a.personen.slice(0, 1); a.personenWohnung = '1'; Object.assign(a.personen[0], { familienstand: 'ledig', arbeit: 'nein', einnahmen: ['Keine'] }); a.pauschal = 'ja'; a.pauschalmiete = '610'; return a; };
// Zweite Person mit Anlage SV
const privat = () => { const a = voll(); Object.assign(a.personen[0].jn, { gesetzlich: 'nein', nichtPflicht: 'ja' }); Object.assign(N.ablage(a, 0, 'SV', TAG), { privat: 'nein', hauptberuflichSelbst: 'ja', beihilfe: 'ja', versicherungsfrei: 'nein', zuschuss: 'nein' }); return a; };
const faelle = () => [['einfach', einfach(), TAG], ['voll', alles(), TAG], ['einfach ohne Wohnung und Konto', ohneAlles(), TAG], ['voll Gegenteil', jaSager(), TAG], ['voll Anlagen', voll(), TAG], ['voll privat versichert', privat(), TAG]];
module.exports = { TAG, nein, JNALLE, kopie, mensch, AUSSEN, VERTR, UH3, anlagen: voll, faelle };
