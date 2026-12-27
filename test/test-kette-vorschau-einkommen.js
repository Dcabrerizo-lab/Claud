// [vbe-*] Bescheid-Prüfung (erweiterungen/vorschau.js): Angaben aus dem Check kommen in jeder der vier Prüfungen genau an – Betrag, Art, Abzug, Person.
// Vollerhebung vorschau.js (Lauf 51169536328, Issue #409): Funktion eigenesFuellen mit wgEink. Gebaute Start-Fassung (JSDOM), feste Uhr.
// Fehlerarten: Einkommen aus dem Check fehlt oder steht im falschen Feld; Betrag ab 1 € geht verloren; Rückfrage nennt die falsche Person;
// Betrag der bisherigen Angabe bleibt stehen, obwohl der Check geändert wurde; Betrag eines Kindes wird bei mehreren Kindern doppelt gezählt.
// Aufruf: UMFANG=start node scripts/build.js && node test/test-kette-vorschau-einkommen.js
'use strict';
const K = require('./kette-hilfe.js');
const { ck, ende } = K.pruefer('vorschau-einkommen');
const J = JSON.stringify, UHR = new Date('2026-12-10T10:00:00').getTime();
const ZEIT = '<script>(function(){var D=window.Date;class N extends D{constructor(){if(arguments.length)super(...arguments);else super(' + UHR + ');}static now(){return ' + UHR + ';}}window.Date=N;})()</script>';
const ART = { jc: 'Jobcenter', sa: 'Sozialamt', wg: 'Wohngeld', fk: 'Kinderzuschlag' }, TEIL = { jc: 'bs', sa: 'ga', wg: 'wg', fk: 'kz' }, SEC = { bs: 'p-bescheid', ga: 'p-gsa', wg: 'p-wg', kz: 'p-kiz' };
const FELDER = { jc: { 'bs-b-regel': 563, 'bs-b-kdu': 580, 'bs-b-eink': 300, 'bs-b-zahl': 843 }, sa: { 'ga-b-regel': 563, 'ga-b-kdu': 580, 'ga-b-zahl': 700 }, wg: { 'wg-b-miete': 500, 'wg-b-eink': 900, 'wg-b-wg': 200 }, fk: { 'kz-b-bedarf': 1700, 'kz-b-eink': 1500, 'kz-b-kiz': 297 } };

(async () => {
  const s = K.seite({ 'lotse.ack': '1' }, { html: ZEIT + K.roh('start') }); await K.warte(100);
  const $ = s.$, w = s.w; let ein = null, aus = null;
  w.PruefpaketSpeicher = { laden: (cb) => cb(ein), schreiben: (t) => { aus = t; }, defekt: () => {} };
  const leer = () => { ein = null; w.PruefpaketLeeren(); w.PruefpaketNeuLaden(); };
  const lies = (art, hh, x) => w.PruefpaketLesen.fuelle(art, Object.assign({ felder: FELDER[art], datum: '2026-12-01' }, x), hh);
  const ok = async (p) => { const u = $(p + '-erk-unten'); if (u && !u.hidden) $(p + '-erk-ok').click(); await K.warte(0); };
  const stand = async (p) => { K.fire(s, $(SEC[p]) || $(p + '-form').closest('section'), 'click'); await K.warte(0); return (JSON.parse(aus) || {})[p]; };
  const tippe = (el, v) => { if (el.type === 'checkbox') el.checked = v; else el.value = v; K.fire(s, el, 'input'); K.fire(s, el, 'change'); };
  // Was die Person in der Prüfung sieht, als kurzer Text. Jobcenter: Rolle Alter|Lohn brutto|Lohn netto|anderes; Sozialamt je Person nur gefüllte Felder;
  // Wohngeld: Art brutto Abzug, bei offenem Abzug „bis“, Person, Kennungen; Kinderzuschlag: brutto|netto|anderes je Elternteil, dann Kinder Alter|Unterhalt
  const zeilen = (p) => {
    const tr = (id) => [...$(id).children].map((z) => [z, [...z.querySelectorAll('input')].map((e) => e.value), [...z.querySelectorAll('select')].map((e) => e.value)]);
    if (p === 'bs') return tr('bs-personen').map(([z, i]) => `${z.dataset.rolle} ${i.slice(0, 4).join('|')}`).join(', ');
    if (p === 'ga') return [1, 2].slice(0, +$('ga-zahl').value).map((n) => ['rente', 'brutto', 'zus', 'lohn', 'lohnb', 'sonst'].filter((f) => $('ga-' + f + n).value !== '').map((f) => f + ' ' + $('ga-' + f + n).value).join(' ') + ($('ga-gr' + n).checked ? ' 33' : '')).join(', ');
    if (p === 'wg') return tr('wg-mitglieder').map(([z, i, a]) => { const d = z.dataset; return [a[0], i[0] || '-', a[0] === 'eg' ? `${a[2] || 'offen'}/${a[3]}` : a[1] + (d.abzugOffen ? '+' : '') + (d.abzugBis ? 'bis' + d.abzugBis : '') + (d.abzugFest ? 'fest' : ''), i[1] ? 'unterhalt ' + i[1] : '', d.person ? 'P' + d.person : '', d.minijob ? 'mini' : '', d.azubi ? 'azubi ' + d.azubi : '', d.bruttoFehlt ? 'fehlt/' + (d.ausbezahlt || '') : ''].filter(Boolean).join(' '); }).join(', ');
    return [1, 2].slice(0, +$('kz-zahl').value).map((n) => ['b', 'n', 's'].map((f) => $('kz-' + f + n).value).join('|')).concat(tr('kz-kinder').map(([, i]) => 'Kind ' + i.slice(0, 2).join('|'))).join(', ');
  };
  // Rückfragen in Kurzform („Es fehlen noch: …“)
  const fehlt = (p) => { const x = $(p + '-erg').querySelector('.pp-fehlt-liste'); return !x ? '' : x.textContent.replace(/\s+/g, ' ').replace('Es fehlen noch: ', '').replace(/\.$/, '')
    .replace(/(Lohn (?:brutto|netto)) (?:von Person|Elternteil) (\d): Im Check steht ein zweites Einkommen \((.*?), (.*?) ausgezahlt\)\. Bitte den Bruttobetrag eintragen bzw\. dazuzählen/g, 'P$2 $1 (zweites Einkommen $3 $4)')
    .replace(/Lohn netto von Person (\d): Vom ersten Lohn fehlt im Check der ausgezahlte Betrag, bitte dazuzählen/g, 'P$1 erster Lohn netto').replace(/ausgezahlter Betrag von Person (\d) \(im Check steht nur der Betrag brutto: (.*?)\)/g, 'P$1 ausgezahlt (brutto $2)')
    .replace(/Bruttobetrag für (.*?) aus deinem Check/g, 'brutto $1').replace(/gesetzliche Rente brutto von Person (\d), ohne Betriebs- oder Privatrente \(steht im Rentenbescheid\)/g, 'P$1 gesetzliche Rente brutto').replace(/ausgezahlte gesetzliche Rente von Person (\d), ohne Betriebs- oder Privatrente/g, 'P$1 gesetzliche Rente ausgezahlt')
    .replace(/nicht geprüft: Mindestens 33 Jahre[^,]*?: bitte oben bei der Person angeben, für die das gilt/g, '33 Jahre bei wem').replace(/nicht geprüft: Betriebsrente, Riester-Rente oder private Rente \(laut Check (.*?) im Monat ausgezahlt\).*$/, 'Zusatzrente $1 bei wem').replace(/nicht geprüft: Einkommen von Person (\d):.*$/, 'P$1 Einkommen fehlt im Check').replace(/nicht geprüft: Unterhalt oder Unterhaltsvorschuss der Kinder aus deinem Check \((.*?) im Monat\).*$/, 'Kindesunterhalt $1 bei wem')
    .replace(/Einkommen von Person (\d) \(0, wenn keins\)/g, 'P$1 Einkommen'); };
  const P = (x) => Object.assign({ art: 'lohn', brutto: 1000, netto: 800, alter: 40, ausb: 'nein' }, x), R = (x) => P(Object.assign({ art: 'rente', brutto: 900, netto: 800 }, x)), O = { art: 'ohne', brutto: '', netto: '', alter: 38 };
  const HH = (erw, x) => Object.assign({ erwachsene: erw, kinder: [], weitere: {}, miete: 500, heiz: 80, warm: 580, stufe: 3, stufeAlt: 3 }, x), Z = (art, betrag) => ({ zweit: { art, betrag } });
  // [Name, Erwachsene oder [Erwachsene, übriger Haushalt], Brief, je Prüfung [Zeilen, Rückfragen]]; Kinderzuschlag ohne Kind im Fall: mit einem Kind (8)
  const FAELLE = [
    ['Lohn, 1 € ausgezahlt', [P({ netto: 1 }), O], {}, { jc: ['erw 40|1000|1|, erw 38|||0'], sa: ['lohn 1 lohnb 1000, sonst 0'], wg: ['lohn 1000 20+ P1'], fk: ['1000|1|, ||0, Kind 8|'] }],
    ['Rente, 1 € ausgezahlt', [P({ art: 'rente', netto: 1 }), O], {}, { jc: ['erw 40|||1, erw 38|||0'], sa: ['rente 1 brutto 1000, sonst 0'], wg: ['rente 1000 10+ P1'], fk: ['||1, ||0, Kind 8|'] }],
    ['Arbeitslosengeld nur brutto, 1 €', [O, P({ art: 'alg', brutto: 1, netto: '' })], {}, { jc: ['erw 38|||0, erw 40|||', 'P2 ausgezahlt (brutto 1,00 €)'], sa: ['sonst 0, ', 'P2 ausgezahlt (brutto 1,00 €)'], wg: ['alg 1 0fest P2'], fk: ['||0, ||, Kind 8|', 'P2 ausgezahlt (brutto 1,00 €)'] }],
    ['Lohn und zweiter Lohn 1 €', [O, P(Z('lohn', 1))], {}, { jc: ['erw 38|||0, erw 40|1000|801|', 'P2 Lohn brutto (zweites Einkommen Lohn 1,00 €)'], sa: ['sonst 0, lohn 801 lohnb 1000', 'P2 Lohn brutto (zweites Einkommen Lohn 1,00 €)'], wg: ['lohn 1000 20+bis30 P2, lohn - 20+bis30 P2 fehlt/1', 'brutto Lohn (ausgezahlt 1,00 €)'], fk: ['||0, 1000|801|, Kind 8|', 'P2 Lohn brutto (zweites Einkommen Lohn 1,00 €)'] }],
    ['Lohn und Arbeitslosengeld 1 €', [O, P(Z('alg', 1))], {}, { jc: ['erw 38|||0, erw 40|1000|800|1'], sa: ['sonst 0, lohn 800 lohnb 1000 sonst 1'], wg: ['lohn 1000 0+bis30 P2, alg 1 0+bis30fest P2'], fk: ['||0, 1000|800|1, Kind 8|'] }],
    ['Rente und Lohn', [R(Z('lohn', 300)), O], {}, { jc: ['erw 40||300|800, erw 38|||0', 'P1 Lohn brutto (zweites Einkommen Lohn 300,00 €)'], sa: ['rente 800 brutto 900 lohn 300, sonst 0'], wg: ['rente 900 10+bis30 P1, lohn - 10+bis30 P1 fehlt/300', 'brutto Lohn (ausgezahlt 300,00 €)'], fk: ['|300|800, ||0, Kind 8|', 'P1 Lohn brutto (zweites Einkommen Lohn 300,00 €)'] }],
    ['erster Lohn nur brutto 1 €, zweiter Lohn', [P({ brutto: 1, netto: '', ...Z('lohn', 300) }), O], {}, { jc: ['erw 40|1|300|, erw 38|||0', 'P1 Lohn brutto (zweites Einkommen Lohn 300,00 €), P1 erster Lohn netto'], sa: ['lohn 300 lohnb 1, sonst 0', 'P1 Lohn brutto (zweites Einkommen Lohn 300,00 €), P1 erster Lohn netto'], wg: ['lohn 1 0+bis30 P1 mini, lohn - 0+bis30 P1 fehlt/300', 'brutto Lohn (ausgezahlt 300,00 €)'], fk: ['1|300|, ||0, Kind 8|', 'P1 Lohn brutto (zweites Einkommen Lohn 300,00 €), P1 erster Lohn netto'] }],
    ['erster Lohn 1 € ausgezahlt, zweiter Lohn', [P({ netto: 1, ...Z('lohn', 300) }), O], {}, { jc: ['erw 40|1000|301|, erw 38|||0', 'P1 Lohn brutto (zweites Einkommen Lohn 300,00 €)'], sa: ['lohn 301 lohnb 1000, sonst 0', 'P1 Lohn brutto (zweites Einkommen Lohn 300,00 €)'], wg: ['lohn 1000 20+bis30 P1, lohn - 20+bis30 P1 fehlt/300', 'brutto Lohn (ausgezahlt 300,00 €)'], fk: ['1000|301|, ||0, Kind 8|', 'P1 Lohn brutto (zweites Einkommen Lohn 300,00 €)'] }],
    ['erster Lohn nicht lesbar, zweiter Lohn', [P({ netto: '?', ...Z('lohn', 300) })], {}, { jc: ['erw 40|1000|300|', 'P1 Lohn brutto (zweites Einkommen Lohn 300,00 €), P1 erster Lohn netto'] }],
    ['Lohn als Text mit Null am Ende, zweiter Lohn', [P({ netto: '800.50', ...Z('lohn', 300) })], {}, { sa: ['lohn 800.50 lohnb 1000', 'P1 Lohn netto (zweites Einkommen Lohn 300,00 €), P1 Lohn brutto (zweites Einkommen Lohn 300,00 €)'], fk: ['1000|800.50|, Kind 8|', 'P1 Lohn netto (zweites Einkommen Lohn 300,00 €), P1 Lohn brutto (zweites Einkommen Lohn 300,00 €)'] }],
    ['erster Lohn nur brutto, Person 2', [O, P({ netto: '', ...Z('lohn', 300) })], {}, { jc: ['erw 38|||0, erw 40|1000|300|', 'P2 Lohn brutto (zweites Einkommen Lohn 300,00 €), P2 erster Lohn netto'], sa: ['sonst 0, lohn 300 lohnb 1000', 'P2 Lohn brutto (zweites Einkommen Lohn 300,00 €), P2 erster Lohn netto'], wg: ['lohn 1000 20+bis30 P2, lohn - 20+bis30 P2 fehlt/300', 'brutto Lohn (ausgezahlt 300,00 €)'], fk: ['||0, 1000|300|, Kind 8|', 'P2 Lohn brutto (zweites Einkommen Lohn 300,00 €), P2 erster Lohn netto'] }],
    ['„kein Einkommen“ mit stehen gebliebenem Betrag', [P({ art: 'ohne' }), P()], {}, { jc: ['erw 40|||0, erw 40|1000|800|'], sa: ['sonst 0, lohn 800 lohnb 1000'], wg: ['lohn 1000 20+ P2'], fk: ['||0, 1000|800|, Kind 8|'] }],
    ['Person 1 ohne Angabe', [P({ brutto: '', netto: '' }), P()], {}, { jc: ['erw 40|||, erw 40|1000|800|', 'P1 Einkommen'], sa: [', lohn 800 lohnb 1000', 'P1 Einkommen'], wg: ['lohn 1000 20+ P2', 'P1 Einkommen fehlt im Check'], fk: ['||, 1000|800|, Kind 8|', 'P1 Einkommen'] }],
    ['niemand hat Einkommen', [O, O], {}, { jc: ['erw 38|||0, erw 38|||0'], sa: ['sonst 0, sonst 0'], wg: ['ohne - 0fest'], fk: ['||0, ||0, Kind 8|'] }],
    ['keine Angaben im Check', null, {}, { jc: ['erw |||'], sa: ['', 'Miete, Heizkosten (0, wenn keine), Rente oder anderes Einkommen (0, wenn keins)'], wg: ['lohn - 20+', 'Personen im Haushalt, Miete ohne Heizung, Mietenstufe (steht im Bescheid), Einkommen im Haushalt (im Bescheid steht ein Gesamteinkommen)'], fk: [''] }],
    ['Kind als Zahl', [[P()], { kinder: [8] }], {}, { jc: ['erw 40|1000|800|, kind 8|||'], fk: ['1000|800|, Kind 8|'] }],
    ['ein Kind, Unterhalt 1 €', [[P()], { kinder: [{ alter: 8 }], weitere: { unterhaltKind: 1 }}], {}, { jc: ['erw 40|1000|800|, kind 8|||1'], wg: ['lohn 1000 20+ P1, ohne - 0fest unterhalt 1'], fk: ['1000|800|, Kind 8|1'] }],
    ['ein Kind, Waisenrente 1 €', [[P()], { kinder: [{ alter: 8 }], weitere: { waisen: 1 }}], {}, { jc: ['erw 40|1000|800|, kind 8|||1'], wg: ['lohn 1000 20+ P1, waisen 1 0+'], fk: ['1000|800|, Kind 8|1'] }],
    ['ein Kind, Unterhalt und Waisenrente', [[P()], { kinder: [{ alter: 8 }], weitere: { unterhaltKind: 100, waisen: 50 }}], {}, { jc: ['erw 40|1000|800|, kind 8|||150'], wg: ['lohn 1000 20+ P1, ohne - 0fest unterhalt 100, waisen 50 0+'], fk: ['1000|800|, Kind 8|150'] }],
    ['zwei Kinder, Unterhalt', [[P()], { kinder: [{ alter: 8 }, { alter: 9 }], weitere: { unterhaltKind: 100 }}], {}, { jc: ['erw 40|1000|800|, kind 8|||, kind 9|||', 'Kindesunterhalt 100,00 € bei wem'], fk: ['1000|800|, Kind 8|, Kind 9|', 'Kindesunterhalt 100,00 € bei wem'] }],
    ['nur ein junger Erwachsener, Unterhalt', [[P()], { kinder: [], weitere: { junge: 1, unterhaltKind: 100 }}], {}, { jc: ['erw 40|1000|800|, kind |||100', 'Alter jedes Kindes'], fk: ['1000|800|, Kind |100', 'Alter jedes Kindes'] }],
    ['Kind und junger Erwachsener ohne Unterhalt', [[P()], { kinder: [{ alter: 8 }], weitere: { junge: 1 }}], {}, { jc: ['erw 40|1000|800|, kind 8|||, kind |||', 'Alter jedes Kindes'], fk: ['1000|800|, Kind 8|, Kind |', 'Alter jedes Kindes'] }],
    ['Rente brutto 1 €, 1 € ausgezahlt', [P({ art: 'rente', brutto: 1, netto: 1 })], {}, { wg: ['rente 1 10+ P1'] }],
    ['Person 1 ohne Angabe, bei Person 2 fehlt der erste Lohn netto', [P({ brutto: '', netto: '' }), P({ netto: '', ...Z('lohn', 300) })], {}, { jc: ['erw 40|||, erw 40|1000|300|', 'P2 Lohn brutto (zweites Einkommen Lohn 300,00 €), P2 erster Lohn netto, P1 Einkommen'], sa: [', lohn 300 lohnb 1000', 'P1 Einkommen, P2 Lohn brutto (zweites Einkommen Lohn 300,00 €), P2 erster Lohn netto'], fk: ['||, 1000|300|, Kind 8|', 'P1 Einkommen, P2 Lohn brutto (zweites Einkommen Lohn 300,00 €), P2 erster Lohn netto'] }],
    ['Zusatzrente 1 €, 33 Jahre', [R({ zusatzRente: 1, grundrente33: true })], {}, { sa: ['rente 799 zus 1 33', 'P1 gesetzliche Rente brutto'], wg: ['rente33 - 10+bis20 P1 fehlt/799, rente - 10+bis20 P1 fehlt/1', 'brutto Rente mit 33 Jahren Grundrentenzeiten (ausgezahlt 799,00 €), brutto Rente (ausgezahlt 1,00 €)'] }],
    ['Zusatzrente ohne 33 Jahre', [R({ zusatzRente: 100 })], {}, { sa: ['rente 700 zus 100'], wg: ['rente 900 10+ P1'] }],
    ['Zusatzrente höher als die Rente, 33 Jahre', [R({ zusatzRente: 900, grundrente33: true })], {}, { sa: ['zus 900 33', 'P1 gesetzliche Rente ausgezahlt, P1 gesetzliche Rente brutto'], wg: ['rente33 - 10+bis20 P1 fehlt/, rente - 10+bis20 P1 fehlt/900', 'brutto Rente mit 33 Jahren Grundrentenzeiten, brutto Rente (ausgezahlt 900,00 €)'] }],
    ['Lohn und Rente mit 33 Jahren und Zusatzrente', [P({ zusatzRente: 100, grundrente33: true, ...Z('rente', 500) })], {}, { sa: ['rente 400 zus 100 lohn 800 lohnb 1000 33', 'P1 gesetzliche Rente brutto'], wg: ['lohn 1000 10+bis30 P1, rente33 - 10+bis30 P1 fehlt/400, rente - 10+bis30 P1 fehlt/100', 'brutto Rente mit 33 Jahren Grundrentenzeiten (ausgezahlt 400,00 €), brutto Rente (ausgezahlt 100,00 €)'] }],
    ['Lohn und Rente mit 33 Jahren', [P({ grundrente33: true, ...Z('rente', 500) })], {}, { sa: ['rente 500 lohn 800 lohnb 1000 33', 'P1 gesetzliche Rente brutto'], wg: ['lohn 1000 10+bis30 P1, rente33 - 10+bis30 P1 fehlt/500', 'brutto Rente mit 33 Jahren Grundrentenzeiten (ausgezahlt 500,00 €)'] }],
    ['Rente mit 33 Jahren und zweite Rente', [R({ grundrente33: true, ...Z('rente', 500) })], {}, { wg: ['rente33 900 10+bis20 P1, rente - 10+bis20 P1 fehlt/500', 'brutto Rente (ausgezahlt 500,00 €)'] }],
    ['zwei Renten, 33 Jahre und Zusatzrente offen', [R({ grundrente33: true, zusatzRente: 100 }), R({ netto: 1 })], {}, { sa: ['rente 800, rente 1', 'P1 gesetzliche Rente brutto, P2 gesetzliche Rente brutto, 33 Jahre bei wem, Zusatzrente 100,00 € bei wem'], wg: ['rente - 10+ P1 fehlt/800, rente - 10+ P2 fehlt/1', 'brutto Rente (ausgezahlt 800,00 €), brutto Rente (ausgezahlt 1,00 €), 33 Jahre bei wem, Zusatzrente 100,00 € bei wem'] }],
    ['zwei Renten mit offener Zusatzrente, dazu Lohn', [R({ grundrente33: true, zusatzRente: 100 }), R({ netto: '' }), P()], {}, { wg: ['rente - 10+ P1 fehlt/800, rente 900 10+ P2, lohn 1000 20+ P3', 'brutto Rente (ausgezahlt 800,00 €), 33 Jahre bei wem, Zusatzrente 100,00 € bei wem'] }],
    ['Lohn 1 €', [P({ brutto: 1, netto: 1 })], {}, { wg: ['lohn 1 0+ P1 mini'] }],
    ['Lohn 603 €', [P({ brutto: 603, netto: 603 })], {}, { wg: ['lohn 603 0+ P1 mini'] }],
    ['Lohn 620 €', [P({ brutto: 620, netto: 603 })], {}, { wg: ['lohn 620 20+ P1'] }],
    ['Lohn 620 €, Bescheid 2027', [P({ brutto: 620, netto: 603 })], { datum: '2027-02-01' }, { wg: ['lohn 620 0+ P1 mini'] }],
    ['Lohn nur ausgezahlt, 1 €', [P({ brutto: '', netto: 1 })], {}, { wg: ['lohn - 20+ P1 fehlt/1', 'brutto Lohn (ausgezahlt 1,00 €)'] }],
    ['Lohn nur brutto, 1 €', [P({ brutto: 1, netto: '' }), P()], {}, { wg: ['lohn 1 0+ P1 mini, lohn 1000 20+ P2'] }],
    ['Ausbildung 1 €', [P({ brutto: 1, netto: 1, azubi: true })], {}, { wg: ['lohn 1 0+ P1 azubi gv'] }],
    ['Ausbildung 1.000 €', [P({ azubi: true })], {}, { wg: ['lohn 1000 20+ P1 azubi 1'] }],
    ['Ausbildung nur ausgezahlt', [P({ azubi: true, brutto: '' })], {}, { wg: ['lohn - 20+ P1 azubi 1 fehlt/800', 'brutto Lohn (ausgezahlt 800,00 €)'] }],
    ['selbstständig, Werkstatt, Krankengeld', [P({ art: 'selbst' }), P({ art: 'wfbm' }), P({ art: 'kg' })], {}, { wg: ['selbst 1000 0+bis30 P1, lohn 1000 0fest P2, kg 1000 10fest P3'] }],
    ['Unterhalt', [P({ art: 'unt', brutto: '', netto: 200 })], {}, { wg: ['ohne - 20 unterhalt 200 P1'] }],
    ['Personenzahl nicht aus dem Check, eine Person', [[P()], { check: false }], {}, { wg: ['lohn 1000 20+ P1', 'Personen im Haushalt'], fk: ['Kind 8|', 'Eltern im Haushalt'] }],
    ['Personenzahl nicht aus dem Check, zwei Personen', [[P(), P()], { check: false }], {}, { sa: ['lohn 800 lohnb 1000, lohn 800 lohnb 1000'], wg: ['lohn 1000 20+ P1, lohn 1000 20+ P2', 'Personen im Haushalt'], fk: ['1000|800|, 1000|800|, Kind 8|'] }]
  ];
  for (const [name, hh, x, soll] of FAELLE) for (const art of Object.keys(soll)) {
    const [e, mehr] = hh && (Array.isArray(hh[0]) ? hh : [hh]) || [], p = TEIL[art]; leer(); lies(art, hh && HH(e, Object.assign(art === 'fk' ? { kinder: [{ alter: 8 }] } : {}, mehr)), x); const ist = zeilen(p); await ok(p); const f = fehlt(p);
    ck(`[vbe-check] ${ART[art]}, ${name}`, ist === soll[art][0] && f === (soll[art][1] || ''), [ist, f, soll[art]]);
  }

  // ---------- 2. Check geändert, während in der Prüfung etwas von Hand steht: geändertes Einkommen kommt neu, die andere Person behält ihre Eingabe [vbe-neu] ----------
  const zwei = (n1, n2) => HH([P({ netto: n1 }), P({ art: 'alg', netto: n2 })], { kinder: [{ alter: 8 }] });
  for (const [art, lohn, sonst] of [['sa', 'ga-lohn1', 'ga-sonst2'], ['fk', 'kz-n1', 'kz-s2']]) for (const [was, neu, soll] of [['Person 1', zwei(850, 600), ['850', '77']], ['Person 2', zwei(800, 650), ['66', '650']], ['niemand', zwei(800, 600), ['66', '77']]]) {
    leer(); lies(art, zwei(800, 600)); tippe($(lohn), '66'); tippe($(sonst), '77'); lies(art, neu);
    ck(`[vbe-neu] ${ART[art]}: Einkommen im Check geändert bei: ${was}`, J([$(lohn).value, $(sonst).value]) === J(soll), [$(lohn).value, $(sonst).value]); }
  { leer(); $('kz-plus').click(); const vor = $('kz-kinder').children.length; lies('fk', HH([P()], { kinder: [{ alter: 8 }, { alter: 3 }] })); ck('[vbe-neu] Kinderzuschlag, leere Zeile von Hand: die Kinder aus dem Check ersetzen sie', vor === 1 && /Kind 8\|, Kind 3\|$/.test(zeilen('kz')) && $('kz-kinder').children.length === 2, [vor, zeilen('kz')]); }
  // Lohn schon als Summe beider Löhne von Hand eingetragen: keine Frage nach dem Netto; anderer Betrag bleibt stehen
  for (const [art, id] of [['sa', 'ga-lohn1'], ['fk', 'kz-n1']]) for (const v of ['1100', '77']) { const hh = HH([P(Z('lohn', 300))], { kinder: [{ alter: 8 }] });
    leer(); lies(art, hh); tippe($(id), v); lies(art, hh); await ok(TEIL[art]); ck(`[vbe-neu] ${ART[art]}: ${v} € von Hand bleibt, keine Frage nach dem Lohn netto`, $(id).value === v && !/netto/.test(fehlt(TEIL[art])), [$(id).value, fehlt(TEIL[art])]); }

  // ---------- 3. Was sich die Prüfung zum Check merkt (gespeicherter Stand) [vbe-merk] ----------
  for (const art of Object.keys(TEIL)) { const p = TEIL[art];
    leer(); lies(art, null); let t = (await stand(p)).st; ck(`[vbe-merk] ${ART[art]}, ohne Angaben im Check: nichts gilt als „aus dem Check“`, !t.tabhh && !t.tab && !t.gem, [t.tabhh, t.tab]);
    leer(); lies(art, HH([P()], { kinder: [] })); t = (await stand(p)).st; ck(`[vbe-merk] ${ART[art]}, eine Person ohne Kind: Tabelle gilt als „aus dem Check“`, !!t.tabhh && !!t.tab === (art !== 'sa') && t.tabhh.pers.length === 2 && t.tabhh.pers[1] === 'null' && /800/.test(t.tabhh.pers[0]) && !t.gem, t);
    leer(); lies(art, HH([P(), P({ netto: 700 })], { gemischt: true })); t = (await stand(p)).st; ck(`[vbe-merk] ${ART[art]}, zwei Personen: jede mit ihrem Einkommen; Paar mit zwei Ämtern gemerkt`, /800/.test(t.tabhh.pers[0]) && /700/.test(t.tabhh.pers[1]) && t.gem === true, t.tabhh.pers); }
  for (const [name, x, soll] of [['nur Werkstatt', P({ art: 'wfbm' }), true], ['Werkstatt und Rente', P({ art: 'wfbm', ...Z('rente', 300) }), true], ['Werkstatt und Lohn', P({ art: 'wfbm', ...Z('lohn', 300) }), false], ['nur Rente', R(), false], ['Rente und Werkstatt', R(Z('wfbm', 200)), true], ['Rente und Lohn', R(Z('lohn', 200)), false], ['Lohn und Werkstatt', P(Z('wfbm', 200)), false]]) {
    leer(); lies('sa', HH([O, x])); const t = (await stand('ga')).st.check.wfbm; ck(`[vbe-merk] Sozialamt, ${name}: Freibetrag für Werkstattlohn ${soll ? 'ja' : 'nein'}`, J(t) === J([false, soll]), t); }
  { leer(); lies('jc', HH([P({ geb: '2004-05-01', alter: 22, alterOffen: true, ausb: 'ja' })])); const d = $('bs-personen').children[0].dataset; ck('[vbe-merk] Jobcenter: Geburtstag aus dem Check bleibt an der Zeile (Freibetrag unter 25)', d.geb === '2004-05-01' && d.offen === '1' && d.ausb === 'ja', Object.assign({}, d)); }

  // ---------- 4. Mietenstufe: Brief geht vor Check, ohne Stufe im Brief gilt der Check [vbe-stufe] ----------
  leer(); lies('wg', HH([P()], { stufe: 4, stufeAlt: 2 })); ck('[vbe-stufe] Stufe nicht im Brief: alte Stufe aus dem Check (Bescheid 2026)', $('wg-stufe').value === '2', $('wg-stufe').value);
  tippe($('wg-datum'), '2027-02-01'); ck('[vbe-stufe] … Datum 2027: neue Stufe', $('wg-stufe').value === '4', $('wg-stufe').value);
  leer(); lies('wg', HH([P()], { stufe: 4, stufeAlt: 2 }), { felder: { 'wg-stufe': 5, 'wg-b-wg': 200 } }); tippe($('wg-datum'), '2027-02-01'); ck('[vbe-stufe] Stufe im Brief: bleibt auch nach geändertem Datum', $('wg-stufe').value === '5', $('wg-stufe').value);

  // ---------- 5. Wohngeld: möglicher Unterhaltsvorschuss, erst mit eingetragenem Unterhalt erledigt [vbe-uvg] ----------
  { const hh = HH([P()], { kinder: [{ alter: 3, gruppe: 'u6' }, { alter: 8, gruppe: '6bis13' }], weitere: { uvg: 200 }, alleinerziehend: true });
    leer(); lies('wg', hh, { felder: { 'wg-b-miete': 500, 'wg-b-eink': 700, 'wg-b-wg': 300 } }); await ok('wg'); const u = () => /Unterhaltsvorschuss/.test($('wg-erg').textContent), feld = $('wg-mitglieder').children[0].querySelectorAll('input')[1], vor = u();
    ck('[vbe-uvg] nichts eingetragen: Frage nach Unterhaltsvorschuss', vor);
    // Genauer Rand: 1 € offen → ein um 1,50 € höheres Einkommen im Bescheid kann daran liegen; nichts mehr offen → sichere Abweichung, keine Frage
    for (const [v, frage] of [['199', true], ['200', false], ['0', false]]) { tippe(feld, v); tippe($('wg-b-eink'), '10'); await K.warte(0); const m = /Gesamteinkommen im MonatIm Bescheid: 10,00 € · Allgemeine Rechnung: ([\d.,]+) €/.exec($('wg-erg').textContent), e = m ? +m[1].replace(/\./g, '').replace(',', '.') : 0;
      tippe($('wg-b-eink'), String(Math.round((e + 1.5) * 100) / 100)); await K.warte(0); ck(`[vbe-uvg] ${v} € Unterhalt eingetragen, 200 € möglich: ${frage ? 'Frage bleibt' : 'keine Frage mehr'}`, e > 0 && /Gesamteinkommen im Monat/.test($('wg-erg').textContent) && u() === frage, [e, $('wg-erg').textContent.slice(0, 600)]); } }

  // ---------- 6. Hinweis zum Elterngeld-Freibetrag: nur solange das Elterngeld offen ist, im nächsten Fall weg [vbe-eg] ----------
  for (const [art, p] of [['jc', 'bs'], ['sa', 'ga'], ['fk', 'kz']]) { const da = () => !!$(p + '-eg-hinweis') && !$(p + '-eg-hinweis').hidden, eg = (vor) => HH([P(), P({ art: 'eg', brutto: 0, netto: 300, eg: { betrag: 300, vor, plus: false } })], { kinder: [{ alter: 1, gruppe: 'u6' }] });
    leer(); lies(art, eg('')); const a = da(); leer(); const b = da(); lies(art, eg(2000)); ck(`[vbe-eg] ${ART[art]}: Hinweis nur bei offener Angabe, nach „Alles leeren“ weg`, a && !b && !da(), [a, b, da()]); }
  ck('keine Skriptfehler', !s.errors.length, s.errors.slice(0, 2));
  ende();
})().catch((e) => { console.log('FAIL Abbruch: ' + (e && e.stack || e)); process.exit(1); });
