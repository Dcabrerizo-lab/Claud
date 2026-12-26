// [vbz-*] Bescheid-Prüfung und Nebenkosten (erweiterungen/vorschau.js): Eingaben der Zeilen und Felder kommen genau in der Rechnung an.
// Vollerhebung vorschau.js (Lauf 51169536328, Issue #409): leseWG, wgStufeAlt, wgAbzugPool, leseNK, zeigeNK, fehltSGB2, mietKarte. Gebaute Start-Fassung (JSDOM), feste Uhr.
// Fehlerarten: leeres Feld zählt als 1 €; Betrag aus dem falschen Feld; kleiner Betrag (1 €) wird übersehen; Antwort zur Miete geht verloren oder bleibt fälschlich stehen.
// Aufruf: UMFANG=start node scripts/build.js && node test/test-kette-vorschau-zeilen.js
'use strict';
const K = require('./kette-hilfe.js'), T = require('./profi-testlizenz.js'), W = require('../erweiterungen/bescheid-wg.js'), R = require('../src/rules.js');
const { ck, ende } = K.pruefer('vorschau-zeilen');
const J = JSON.stringify, UHR = new Date('2026-12-10T10:00:00').getTime();
const ZEIT = '<script>(function(){var D=window.Date;class N extends D{constructor(){if(arguments.length)super(...arguments);else super(' + UHR + ');}static now(){return ' + UHR + ';}}window.Date=N;})()</script>';
const eu = (x) => (Math.round(x * 100) / 100).toFixed(2).replace('.', ',').replace(/(\d)(\d{3},)/, '$1.$2') + ' €';

(async () => {
  const liz = await T.testLizenzen(), s = K.seite({ 'lotse.ack': '1' }, { html: ZEIT + liz.html(K.roh('start')) }); await K.warte(150);
  const $ = s.$, w = s.w; let ein = null;
  const txt = (id) => $(id).textContent.replace(/\s+/g, ' ');
  w.PruefpaketSpeicher = { laden: (cb) => cb(ein), schreiben: () => {}, defekt: () => {} };
  // Prüfung mit gespeicherten Feldern (f) und Zeilen (z) öffnen
  const lade = (p, f, z, st, d) => { const zf = (x) => [typeof x === 'boolean' ? x : String(x)]; ein = J({ v: 1, [p]: { f: Object.fromEntries(Object.entries(f).map(([k, v]) => [k, zf(v)])), z: (z || []).map((l, i) => ({ d: (d && d[i]) || {}, f: l.map(zf) })), st: st || {} } }); w.PruefpaketLeeren(); w.PruefpaketNeuLaden(); };
  const tippe = (id, v) => { const el = typeof id === 'string' ? $(id) : id; if (el.type === 'checkbox') el.checked = v; else el.value = v; K.fire(s, el, 'input'); K.fire(s, el, 'change'); };

  // ---------- 1. Nebenkosten [vbz-nk] ----------
  const NK = { 'nk-voraus': 100 }, nk = (f, z) => { lade('nk', Object.assign({}, NK, f), z); return txt('nk-erg'); }, M = ['Müllabfuhr', '', 100, false];
  const nkPruefen = (wer, profi) => {
    const hat = (name, t, ...soll) => ck(`[vbz-nk] ${wer}: ${name}`, soll.every((x) => (x[0] === '!' ? !t.includes(x.slice(1)) : t.includes(x))), t.slice(0, 700));
    hat('Vorauszahlung leer: ganze Summe nachzuzahlen', nk({ 'nk-voraus': '' }, [M]), 'Laut Abrechnung 100,00 € Nachzahlung');
    hat('Nachzahlung 1 €', nk({ 'nk-voraus': 99, 'nk-leist': 'sgb2' }, [M]), 'Laut Abrechnung 1,00 € Nachzahlung', 'Eine Nachzahlung muss in der Regel das Jobcenter übernehmen', '!Ein Guthaben');
    hat('Guthaben 1 €', nk({ 'nk-voraus': 101, 'nk-leist': 'gsa' }, [M]), 'Laut Abrechnung 1,00 € Guthaben', 'Ein Guthaben wird vom Sozialamt', '!Eine Nachzahlung muss');
    hat('Posten ohne Anteil: 0 €', nk({}, [['Müllabfuhr', '', '', false], M]), 'Müllabfuhr Straßenreinigung und Müllbeseitigung0,00 €');
    const FL = { 'nk-voraus': 0, 'nk-wfl': 50, 'nk-gfl': 500 }, auf = 'ergibt sich ein Anteil von';
    hat('nach Wohnfläche: 1.000 € im Haus, 50 von 500 m²: 100 €, berechnet 150 €', nk(FL, [['Müllabfuhr', 1000, 150, true]]), 'Nach Wohnfläche (50 von 500 m²) ergibt sich ein Anteil von 100,00 €, berechnet sind 150,00 €');
    for (const [name, f, z] of [['Kosten im Haus fehlen', {}, ['Müllabfuhr', '', 150, true]], ['eigene Wohnfläche fehlt', { 'nk-wfl': '' }, ['Müllabfuhr', 1000, 150, true]], ['Fläche des Hauses fehlt', { 'nk-gfl': '' }, ['Müllabfuhr', 1, 150, true]]]) hat(`nach Wohnfläche, ${name}: kein Vorwurf`, nk(Object.assign({}, FL, f), [z]), '!' + auf);
    hat('CO₂-Kosten leer: kein Anteil des Vermieters', nk({ 'nk-kg': 30 }, [M]), '!CO₂');
    if (!profi) return;
    hat('Heizkosten 200 € nicht nach Verbrauch: 30 € Kürzung', nk({ 'nk-heiz': 200, 'nk-verbr': 0 }, [M]), 'um 15 % gekürzt werden (§ 12 Abs. 1 HeizkostenV), hier 30,00 €', '30,00 € sind strittig');
    hat('Heizkosten leer: 0 € Kürzung', nk({ 'nk-verbr': 0 }, [M]), 'hier 0,00 €', '!sind strittig');
    hat('1 € strittig, 1 € Nachzahlung bleibt', nk({}, [['Bankgebühr', '', 1, false], ['Müllabfuhr', '', 101, false]]), '1,00 € sind strittig. Ohne sie bleiben 1,00 € Nachzahlung.');
    hat('mehr strittig als nachzuzahlen: Guthaben', nk({}, [['Bankgebühr', '', 30, false], ['Müllabfuhr', '', 90, false]]), '30,00 € sind strittig. Ohne sie ergibt sich 10,00 € Guthaben.');
  };
  nkPruefen('Ratsuchende', false);

  // ---------- 2. Jobcenter: welche Angaben fehlen [vbz-fehlt] ----------
  const fehlt = (p) => { const x = $(p + '-erg').querySelector('.pp-fehlt-liste'); return x ? x.textContent.replace(/\s+/g, ' ').replace('Es fehlen noch: ', '') : ''; };
  const BS = { 'bs-miete': 500, 'bs-heiz': 80 }, erw = (b, n, so) => ['40', b, n, so, false], E = [{ rolle: 'erw' }];
  for (const [name, f, z, soll] of [
    ['1 € Einkommen im Bescheid, bei der Person nichts', { 'bs-b-eink': 1 }, erw('', '', ''), 'Einkommen der Personen (im Bescheid wird Einkommen angerechnet).'],
    ['0 € Einkommen im Bescheid, bei der Person nichts', { 'bs-b-eink': 0 }, erw('', '', ''), 'Einkommen von Person 1 (0, wenn keins).'],
    ['nur Einkommen im Bescheid, Lohn brutto 1 €', { 'bs-b-eink': 100 }, erw(1, '', ''), 'Lohn netto von Person 1 (der ausgezahlte Betrag).'],
    ['nur Zahlbetrag im Bescheid, Lohn netto 1 €', { 'bs-b-zahl': 100 }, erw('', 1, ''), 'Lohn brutto von Person 1 (steht auf der Lohnabrechnung).'],
    ['weder Einkommen noch Zahlbetrag im Bescheid: Lohn wird nicht gebraucht', { 'bs-b-regel': 563 }, erw(1, '', ''), ''],
    ['alles da', { 'bs-b-eink': 0, 'bs-b-zahl': 900 }, erw('', '', 0), '']
  ]) { lade('bs', Object.assign({}, BS, f), [z], {}, E); ck(`[vbz-fehlt] Jobcenter: ${name}`, fehlt('bs') === soll, [fehlt('bs'), txt('bs-erg').slice(0, 200)]); }

  // ---------- 3. Wohngeld: Zeilen → Rechnung [vbz-wg] ----------
  // ---------- Beratungsansicht ----------
  await T.lizenzEinlesen(w, liz.gueltig); await K.bis(() => $('beratungBtn')); if (!w.SoloBeratung.an()) $('beratungBtn').click(); await K.warte(30);
  nkPruefen('Beratung', true);

  // Zeile in der Reihenfolge der Seite: Art, Brutto, Abzug, Elterngeld-Art, Kinder der Geburt, Unterhalt. Soll = Rechnung aus erweiterungen/bescheid-wg.js mit denselben Angaben
  const WG = { 'wg-datum': '2026-12-01', 'wg-n': 2, 'wg-stufe': 3, 'wg-kalt': 500, 'wg-b-miete': 10 };
  const Z = (a, b, ab, eg, k, u) => [a, b, String(ab || 0), eg || '', String(k || 1), u === undefined ? '' : u], BASIS = { personen: 2, stufe: 3, bruttokalt: 500, datum: '2026-12-01' };
  const wgText = () => (/Nach SoLo: Miete ([\d.,]+ €) .*?Einkommen ([\d.,]+ €), Wohngeld/.exec(txt('wg-erg')) || []).slice(1);
  for (const [name, z, m, f, mehr] of [
    ['Basiselterngeld, ein Kind: 300 € frei', [[Z('eg', 800, 0, 'basis', 1)]], [{ art: 'eg', brutto: 800, egPlus: false, egKinder: 1 }]],
    ['ElterngeldPlus, ein Kind: 150 € frei', [[Z('eg', 800, 0, 'plus', 1)]], [{ art: 'eg', brutto: 800, egPlus: true, egKinder: 1 }]],
    ['Basiselterngeld, Zwillinge: 600 € frei', [[Z('eg', 800, 0, 'basis', 2)]], [{ art: 'eg', brutto: 800, egPlus: false, egKinder: 2 }]],
    ['Elterngeld, Art unbekannt: vorsichtig 150 € frei', [[Z('eg', 800, 0, '', 1)]], [{ art: 'eg', brutto: 800, egKinder: 1 }]],
    ['zwei Löhne derselben Person: Pauschale einmal', [[Z('lohn', 1200, 20), Z('lohn', 700, 20)], [{ person: '1' }, { person: '1' }]], [{ art: 'lohn', brutto: 1200, abzug: 20, person: '1' }, { art: 'lohn', brutto: 700, abzug: 20, person: '1' }]],
    ['zwei Löhne, zwei Personen: Pauschale zweimal', [[Z('lohn', 1200, 20), Z('lohn', 700, 20)], [{ person: '1' }, { person: '2' }]], [{ art: 'lohn', brutto: 1200, abzug: 20, person: '1' }, { art: 'lohn', brutto: 700, abzug: 20, person: '2' }]],
    ['nur Unterhalt in der Lohnzeile zählt als Einkommen', [[Z('lohn', '', 20, '', 1, 400)]], [{ art: 'lohn', brutto: 0, abzug: 20, unterhalt: 400 }]],
    ['fehlendes Brutto nachgetragen, 1 €', [[Z('lohn', 1, 20), Z('ohne', '', 0, '', 1, 400)], [{ bruttoFehlt: '1', ausbezahlt: '1' }]], [{ art: 'lohn', brutto: 1, abzug: 0, minijob: true, unterhalt: 400 }]],
    ['Miete 0 €', [[Z('ohne', '', 0, '', 1, 400)]], [{ art: 'ohne', unterhalt: 400 }], { 'wg-kalt': 0 }, { bruttokalt: 0 }]
  ]) { lade('wg', Object.assign({}, WG, f), z[0], {}, z[1]); await K.warte(0); const r = W.rechne(Object.assign({}, BASIS, { mitglieder: m }, mehr), R); ck(`[vbz-wg] ${name}`, J(wgText()) === J([eu(r.miete), eu(r.einkommen)]), [wgText(), eu(r.miete), eu(r.einkommen), fehlt('wg'), txt('wg-erg').slice(0, 300)]); }

  // Mietenstufe aus dem Check, Bescheid ab 2027 mit Monaten vor 2027 (§ 41 Abs. 1 WoGG): alte Stufe des Orts zählt mit, solange die Stufe aus dem Check dasteht
  const UE = /Betrifft der Bescheid Monate vor Januar 2027/, Zl = [Z('ohne', '', 0, '', 1, 400)], miete = (st, jahr) => W.rechne(Object.assign({}, BASIS, { stufe: st, bruttokalt: 900, datum: jahr + '-02-01', mitglieder: [] }), R).miete;
  for (const [name, datum, stufe, alt, imBescheid, soll, frage] of [
    ['2027, Bescheid mit der alten Stufe 2', '2027-02-01', 4, '2', miete(2, 2026), miete(4, 2027), true],
    ['2027, Stufe von Hand 5: alte Stufe aus dem Check zählt nicht', '2027-02-01', 5, '2', miete(2, 2026), miete(5, 2027), false],
    ['2027, alte Stufe unbekannt: eine darunter ist möglich', '2027-02-01', 4, '', miete(3, 2026), miete(4, 2027), true],
    ['2027, alte Stufe bekannt: eine andere passt nicht', '2027-02-01', 4, '2', miete(3, 2026), miete(4, 2027), false],
    ['2026: die eingetragene Stufe zählt, nicht die alte', '2026-12-01', 4, '2', 10, miete(4, 2026), false]
  ]) { lade('wg', Object.assign({}, WG, { 'wg-kalt': 900, 'wg-datum': datum, 'wg-stufe': stufe, 'wg-b-miete': imBescheid }), [Zl[0]], { stufen: { neu: '4', alt, hand: true } }); await K.warte(0);
    ck(`[vbz-stufe] ${name}`, wgText()[0] === eu(soll) && UE.test(txt('wg-erg')) === frage, [wgText(), eu(soll), imBescheid, txt('wg-erg').slice(0, 700)]); }
  // Pauschalabzug je Person: nur Einkommen derselben Person mit offenem Abzug teilen sich die Spanne
  const abzug = () => [...$('wg-mitglieder').children].map((tr) => `${tr.querySelectorAll('select')[1].value}${tr.dataset.abzugOffen ? '+' : ''}${tr.dataset.abzugBis ? 'bis' + tr.dataset.abzugBis : ''}`).join(', ');
  for (const [name, z, d, soll] of [
    ['Lohn und Rente einer Person: 10 bis 30 %', [Z('lohn', 1200, 20), Z('rente', 700, 10)], [{ person: '1', abzugOffen: '1' }, { person: '1', abzugOffen: '1' }], '10+bis30, 10+bis30'],
    ['zwei Renten einer Person: 10 bis 20 %', [Z('rente', 900, 10), Z('rente', 700, 10)], [{ person: '1', abzugOffen: '1' }, { person: '1', abzugOffen: '1' }], '10+bis20, 10+bis20'],
    ['Lohn und Krankengeld einer Person: Krankengeld bleibt bei 10 %', [Z('lohn', 1200, 20), Z('kg', 700, 10)], [{ person: '1', abzugOffen: '1' }, { person: '1', abzugFest: '1' }], '20+, 10'],
    ['zwei Personen: jede für sich', [Z('lohn', 1200, 20), Z('rente', 700, 10)], [{ person: '1', abzugOffen: '1' }, { person: '2', abzugOffen: '1' }], '20+, 10+'],
    ['zwei von Hand ergänzte Zeilen ohne Person: jede für sich', [Z('lohn', 1200, 20), Z('rente', 700, 10)], [{ abzugOffen: '1' }, { abzugOffen: '1' }], '20+, 10+']
  ]) { lade('wg', WG, z, {}, d); await K.warte(0); ck(`[vbz-abzug] ${name}`, abzug() === soll, [abzug(), soll]); }
  // Möglicher Unterhaltsvorschuss: Aus dem Check kommen 600 € und 100 € Unterhalt (start 700). Was dort mehr steht, zählt schon; weniger ändert nichts am Vorschuss
  for (const [uvg, u, soll] of [[200, 100, 'höchstens 900,00 €'], [200, 60, 'höchstens 860,00 €'], [200, 101, 'höchstens 900,00 €'], [200, 300, '900,00 €'], [200, 301, '901,00 €'], [1, 100, 'höchstens 701,00 €'], [0, 100, '700,00 €']]) {
    lade('wg', Object.assign({}, WG, { 'wg-b-miete': '', 'wg-b-eink': 950 }), [Z('ohne', '', 0, '', 1, 600), Z('ohne', '', 0, '', 1, u), Z('ohne', '')], { check: { uvg, start: 700 } }); await K.warte(0); const m = /Gesamteinkommen im Monat.*?Nach SoLo: ((?:höchstens )?[\d.,]+ €)/.exec(txt('wg-erg')); ck(`[vbz-uvg] ${uvg} € möglich, zweite Zeile ${u} €: Einkommen ${soll}`, !!m && m[1] === soll, txt('wg-erg').slice(0, 600)); }

  // ---------- 4. Fragen zur Miete: Antworten [vbz-miete] ----------
  const miet = () => lade('bs', { 'bs-datum': '2026-12-01', 'bs-miete': 650, 'bs-heiz': 80, 'bs-b-regel': 563, 'bs-b-kdu': 555, 'bs-b-miete': 475, 'bs-b-heiz': 80 }, [erw('', '', 0)], {}, E), k = (...ids) => ids.forEach((id) => $('bs-mf-' + id).click());
  const an = (id) => { const b = $('bs-mf-' + id); return !!b && b.getAttribute('aria-pressed') === 'true'; }, grenze = () => $('bs-mf-grenze') && $('bs-mf-grenze').value, klein = () => /Der Betrag ist zu klein/.test(txt('bs-erg')), pd = (t) => s.d.dispatchEvent(new w.Event(t, { bubbles: true }));
  miet(); k('aus-nein', 'jahr-nein', 'brief-nein'); ck('[vbz-miete] Testaufbau: drei Antworten, dann die Frage nach der Grenze', an('aus-nein') && an('jahr-nein') && an('brief-nein') && grenze() === '', txt('bs-erg').slice(0, 300));
  k('jahr-ja'); ck('[vbz-miete] weniger als 12 Monate „Ja“: Frage nach der Mitteilung fällt weg', an('jahr-ja') && !$('bs-mf-brief-nein') && !!$('bs-mf-grenze'));
  miet(); k('aus-nein', 'jahr-weiss', 'brief-nein', 'jahr-nein'); ck('[vbz-miete] von „Weiß ich nicht“ auf „Nein“: Antwort zur Mitteilung bleibt', an('jahr-nein') && an('brief-nein'));
  tippe('bs-mf-grenze', '475'); k('brief-kurz'); ck('[vbz-miete] Mitteilung „weniger als 6 Monate“: Grenze bleibt', an('brief-kurz') && grenze() === '475' && !klein(), grenze());
  for (const b of ['lang', 'weiss']) { tippe('bs-mf-grenze', '475'); k('brief-' + b, 'brief-nein'); ck(`[vbz-miete] Mitteilung „${b}“: Grenze gilt nicht mehr, danach neu gefragt`, an('brief-nein') && grenze() === '', grenze()); }
  tippe('bs-mf-grenze', '20'); ck('[vbz-miete] Grenze 20 € in das leere Feld: Hinweis „zu klein“', klein());
  k('grenze-weiss'); ck('[vbz-miete] „weiß ich nicht“: Hinweis weg', an('grenze-weiss') && !klein()); tippe('bs-mf-grenze', '20'); ck('[vbz-miete] danach 20 €: „weiß ich nicht“ gilt weiter, Hinweis „zu klein“', an('grenze-weiss') && klein());
  tippe('bs-mf-grenze', '475'); ck('[vbz-miete] 475 €: gilt, kein Hinweis', grenze() === '475' && !klein() && !an('grenze-weiss')); tippe('bs-mf-grenze', ''); ck('[vbz-miete] Betrag gelöscht: Grenze wieder offen, kein Hinweis', grenze() === '' && !klein() && !/Vermutlich/.test(txt('bs-erg')), txt('bs-erg').slice(0, 300));
  const taste = (key) => $('bs-mf-grenze').dispatchEvent(new w.KeyboardEvent('keydown', { key, bubbles: true }));
  { let f = $('bs-mf-grenze'); taste('Tab'); tippe(f, '475'); const gleich = $('bs-mf-grenze') === f; await K.warte(10); ck('[vbz-miete] Tab: Feld bleibt, bis der Fokus weiter ist, dann neu gezeichnet', gleich && $('bs-mf-grenze') !== f && grenze() === '475');
    f = $('bs-mf-grenze'); taste('5'); tippe(f, '480'); ck('[vbz-miete] ohne Tab: sofort neu gezeichnet', $('bs-mf-grenze') !== f && grenze() === '480');
    f = $('bs-mf-grenze'); pd('pointerdown'); tippe(f, '490'); pd('pointerup'); await K.warte(60); const n = $('bs-mf-grenze'); pd('pointerdown'); pd('pointerup'); await K.warte(60); ck('[vbz-miete] Klick beim Verlassen: genau einmal neu gezeichnet, spätere Klicks ändern nichts', n !== f && $('bs-mf-grenze') === n && grenze() === '490'); }
  // ---------- 5. Jobcenter: Kind deckt seinen Bedarf selbst (§ 7 Abs. 3 Nr. 4 SGB II), genau an den Rändern [vbz-kind] ----------
  // [Name, Erwachsene, Lohn der ersten Person [brutto, netto], Kinder [Alter, brutto, netto, anderes], [Miete, Heizung], Bescheid, je Posten „nach SoLo | im Bescheid | Bewertung“, „zu wenig“ in der Überschrift]
  const POSTEN = { Regelbedarfe: 'regel', 'Mehrbedarf für Alleinerziehende': 'ae', 'Mehrbedarf bei Schwangerschaft': 'schw', 'Angerechnetes Einkommen': 'eink', 'Angerechnetes Kindergeld': 'kg', 'Unterkunft und Heizung': 'kdu', 'Zahlbetrag im Monat': 'zahl' };
  for (const [name, n, lohn, kinder, [m, h], b, soll, wenig] of [
    ['ohne Wohnkosten, Unterhalt 50 Cent unter dem Bedarf: Kind kann gedeckt sein', 1, null, [[8, 0, 0, 130.5]], [0, 0], { regel: 563, kdu: 0, zahl: 563 },
      { regel: '953,00 | 563,00 | bitte prüfen', ae: '67,56 | 0,00 | zu deinen Lasten', zahl: '630,56 | 563,00 | zu deinen Lasten' }, '67,56'],
    ['Lohn 1.500 € des Kindes deckt den Bedarf nach Abzug von 348 € Freibetrag gerade so', 1, null, [[18, 1500, 992, 0]], [800, 100], { regel: 563, zahl: 1013 },
      { regel: '1.014,00 | 563,00 | bitte prüfen', zahl: '1.013,00 | 1.013,00 | passt' }, ''],
    ['Lohn des Kindes liegt 1,50 € unter dem Bedarf: sicher zu wenig', 1, null, [[18, 600, 688.5, 0]], [500, 80], { regel: 563, zahl: 853 },
      { regel: '1.014,00 | 563,00 | zu deinen Lasten', zahl: '854,50 | 853,00 | zu deinen Lasten' }, '1,50'],
    ['zwei gleich alte Kinder, 50 Cent Unterschied, erstes Kind höher', 1, null, [[8, 0, 0, 400.5], [8, 0, 0, 400]], [500, 100], { regel: 953, kdu: 400, eink: 400.5, zahl: 694 },
      { regel: '1.343,00 | 953,00 | bitte prüfen', ae: '202,68 | 0,00 | zu deinen Lasten', eink: '400,50 | 400,50 | passt', kdu: '600,00 | 400,00 | bitte prüfen', zahl: '760,51 | 694,00 | zu deinen Lasten' }, '66,51'],
    ['zwei gleich alte Kinder, 50 Cent Unterschied, zweites Kind höher', 1, null, [[8, 0, 0, 400], [8, 0, 0, 400.5]], [500, 100], { regel: 953, kdu: 400, eink: 400.5, zahl: 694 },
      { regel: '1.343,00 | 953,00 | bitte prüfen', ae: '202,68 | 0,00 | zu deinen Lasten', eink: '400,50 | 400,50 | passt', kdu: '600,00 | 400,00 | bitte prüfen', zahl: '760,51 | 694,00 | zu deinen Lasten' }, '66,51'],
    ['eines von zwei Kindern gedeckt, zu viel Kindergeld und zu wenig Geld', 1, [1500, 1100], [[8, 0, 0, 419.13], [8, 0, 0, 281.61]], [600, 80], { regel: 952, ae: 172.68, kdu: 453.33, kg: 548, zahl: 60.27 },
      { regel: '1.343,00 | 952,00 | bitte prüfen', ae: '202,68 | 172,68 | zu deinen Lasten', kg: '259,00 | 548,00 | zu deinen Lasten', kdu: '680,00 | 453,33 | bitte prüfen', zahl: '208,88 | 60,27 | zu deinen Lasten' }, '148,61'],
    ['ohne Regelbedarf im Bescheid, Kindergeld doppelt', 1, [1500, 1100], [[3, 0, 0, 127]], [0, 60], { schw: 260, kdu: 700, kg: 518 },
      { regel: '920,00 | – | bitte prüfen', schw: '0,00 | 260,00 | zu deinen Gunsten', kg: '259,00 | 518,00 | zu deinen Lasten', kdu: '60,00 | 700,00 | passt' }, '259,00'],
    ['Paar, eines von zwei Kindern gedeckt, Regelbedarf 50 Cent höher', 2, null, [[3, 0, 0, 413.35], [3, 0, 0, 201]], [400, 0], { regel: 1369.5, ae: 0, kdu: 0, eink: 0, kg: 0, zahl: 751 },
      { regel: '1.726,00 | 1.369,50 | bitte prüfen', eink: '413,35 | 0,00 | zu deinen Gunsten', kg: '259,00 | 0,00 | zu deinen Gunsten', kdu: '400,00 | 0,00 | bitte prüfen', zahl: '909,00 | 751,00 | passt' }, ''],
    ['ohne Regelbedarf im Bescheid, Mehrbedarf 30 € zu niedrig', 1, [1500, 1100], [[8, 0, 0, 580]], [300, 60], { ae: 37.56, kdu: 180, eink: 1202, kg: 259.6, zahl: 100 },
      { regel: '953,00 | – | bitte prüfen', ae: '67,56 | 37,56 | zu deinen Lasten', eink: '1.302,00 | 1.202,00 | bitte prüfen', kg: '259,00 | 259,60 | passt', kdu: '360,00 | 180,00 | bitte prüfen', zahl: '0,00 | 100,00 | bitte prüfen' }, '30,00'],
    ['Unterkunft im Bescheid nur 50 Cent', 1, null, [[8, 0, 0, 130.25]], [400, 0], { kdu: 0.5, kg: 0, zahl: 371.81 },
      { regel: '953,00 | – | bitte prüfen', kg: '259,00 | 0,00 | bitte prüfen', kdu: '400,00 | 0,50 | bitte prüfen', zahl: '631,06 | 371,81 | zu deinen Lasten' }, '259,25'],
    ['Bescheid ohne Kind, Mehrbedarf für Alleinerziehende fehlt', 1, [1500, 1100], [[8, 0, 0, 330]], [400, 0], { regel: 563, ae: 0, zahl: 108.56 },
      { regel: '953,00 | 563,00 | bitte prüfen', ae: '67,56 | 0,00 | zu deinen Lasten', zahl: '108,56 | 108,56 | passt' }, '67,56'],
    ['zwei gleich alte Kinder mit fast gleichem Unterhalt', 1, [1500, 1100], [[8, 0, 0, 131], [8, 0, 0, 131.02]], [0, 0], { regel: 953, kdu: 0, kg: 779, zahl: 43.66 },
      { regel: '1.343,00 | 953,00 | bitte prüfen', ae: '202,68 | – | bitte prüfen', kg: '259,00 | 779,00 | zu deinen Lasten', zahl: '43,66 | 43,66 | passt' }, '520,00'],
    ['Regelbedarf höher als für alle: normale Prüfung', 1, [1500, 1100], [[15, 1300, 1063.3, 432.4], [3, 0, 0, 0]], [600, 60], { regel: 1392.5, kg: 548 },
      { regel: '1.391,00 | 1.392,50 | zu deinen Gunsten', ae: '202,68 | 0,00 | zu deinen Lasten', kg: '518,00 | 548,00 | zu deinen Lasten' }, '232,68'],
    ['Regelbedarf passt zu keiner Zahl von Kindern: sicher zu wenig', 1, [1500, 1100], [[3, 0, 0, 510.33], [3, 0, 0, 251.35]], [400, 60], { regel: 921.5, kdu: 700, eink: 752, zahl: 743.08 },
      { regel: '1.277,00 | 921,50 | zu deinen Lasten', ae: '202,68 | – | bitte prüfen', eink: '1.483,68 | 752,00 | zu deinen Gunsten', kdu: '460,00 | 700,00 | passt', zahl: '228,00 | 743,08 | zu deinen Gunsten' }, '355,50'],
    ['zwei junge Erwachsene, einer mit Lohn', 1, null, [[18, 0, 0, 334.83], [18, 600, 500, 333.93]], [400, 80], { regel: 1014, kdu: 430, kg: 0, zahl: 732 },
      { regel: '1.465,00 | 1.014,00 | bitte prüfen', kg: '259,00 | 0,00 | zu deinen Gunsten', kdu: '480,00 | 430,00 | bitte prüfen', zahl: '880,17 | 732,00 | passt' }, ''],
    ['Lohn des Kindes nur ausgezahlt bekannt (400 €, 160 € frei): deckt den Bedarf nicht', 1, null, [[24, 0, 400, 0]], [100, 80], { regel: 563 },
      { regel: '1.014,00 | 563,00 | zu deinen Lasten' }, '451,00']
  ]) {
    const z = Array.from({ length: n }, (_, i) => (i || !lohn ? erw('', '', 0) : erw(lohn[0], lohn[1], ''))).concat(kinder.map(([a, br, ne, so]) => [a, br || '', ne || '', so || (br || ne ? '' : 0), false])), f = { 'bs-datum': '2026-12-01', 'bs-miete': m, 'bs-heiz': h };
    for (const [k1, v] of Object.entries(b)) f['bs-b-' + k1] = v; lade('bs', f, z, {}, z.map((_, i) => ({ rolle: i < n ? 'erw' : 'kind' }))); await K.warte(0);
    const ist = Object.fromEntries([...$('bs-erg').querySelectorAll('tbody tr')].map((tr) => { const c = [...tr.children].map((x) => x.textContent.replace(/\s+/g, ' ').trim()), e = Object.keys(POSTEN).find((x) => c[0].startsWith(x)); return [POSTEN[e] || c[0], c.slice(1, 4).map((x) => x.replace(/ €| \(deine Angabe\)/g, '')).join(' | ')]; }));
    const w1 = (/Vermutlich ([\d.,]+) €/.exec(txt('bs-erg')) || ['', ''])[1], frage = /für ein Kind schon aus|Deckt ein Kind seinen Bedarf/.test(txt('bs-erg'));
    ck(`[vbz-kind] ${name}`, J([ist, w1, frage]) === J([soll, wenig, /bitte prüfen/.test(J(soll)) && !/Regelbedarf (höher|passt)/.test(name)]), [ist, w1, frage, fehlt('bs')]);
  }
  ck('keine Skriptfehler', !s.errors.length, s.errors.slice(0, 2));
  ende();
})().catch((e) => { console.log('FAIL Abbruch: ' + (e && e.stack || e)); process.exit(1); });
