// [vb-*] Bescheid-Prüfung und Pflege (erweiterungen/vorschau.js): Beträge, Datum und Personenwechsel. Vollerhebung vorschau.js 22.12.2026 (Issue #409),
// Entscheidung David 22.12.2026: Vor dem Pilot werden die Lücken bei Beträgen, Fristen und Personenwechsel geschlossen. Gebaute Start-Fassung (JSDOM).
// Fehlerarten „falsche Zahl“, „erfundener Grund“, „eigene Eingabe geht beim Wechsel der Person verloren“, „ungeprüfte Angabe gilt nach dem Laden als geprüft“.
// Aufruf: UMFANG=start node scripts/build.js && node test/test-kette-vorschau-betraege.js
'use strict';
const fs = require('fs'), path = require('path');
const K = require('./kette-hilfe.js'), T = require('./profi-testlizenz.js');
global.Pflege = require('../erweiterungen/pflege.js'); global.PflegeFragen = require('../erweiterungen/pflege-fragen.js');
const PA = require('../erweiterungen/pflege-assistent.js');
const { ck, ende } = K.pruefer('vorschau-betraege');
const J = JSON.stringify, txt = (e) => (e ? e.textContent.replace(/\s+/g, ' ').trim() : '');

// Feste Uhr (10.12.2026): Fristen und Werte hängen am Tag; mit echter Uhr wäre der Test ab Januar 2027 rot
const UHR = new Date('2026-12-10T10:00:00').getTime(), ZEIT = '<script>(function(){var D=window.Date;class N extends D{constructor(){if(arguments.length)super(...arguments);else super(' + UHR + ');}static now(){return ' + UHR + ';}}window.Date=N;})()</script>', START = ZEIT + K.roh('start');

(async () => {
  const s = K.seite({ 'lotse.ack': '1' }, { html: START }); await K.warte(80);
  const L = s.w.PruefpaketLesen, $ = s.$, w = (id) => $(id).value;
  const ok = async (p) => { const u = $(p + '-erk-unten'); if (u && !u.hidden) $(p + '-erk-ok').click(); await K.warte(15); };
  const setz = (id, v) => { const el = $(id); if (el.type === 'checkbox') el.checked = v; else el.value = v; K.fire(s, el, 'input'); K.fire(s, el, 'change'); };
  const lies = async (art, felder, hh, x, text) => { L.fuelle(art, Object.assign({ felder, datum: '2026-12-01' }, x), hh, text ? { text } : undefined); await K.warte(10); };
  const ERW = (x) => Object.assign({ art: 'lohn', brutto: 1000, netto: 800, alter: 40, ausb: 'nein' }, x), HH = (erw, x) => Object.assign({ erwachsene: erw, kinder: [], weitere: {}, miete: 500, heiz: 80 }, x);
  const zeile = (i) => [...$('bs-personen').children[i].querySelectorAll('input')].map((e) => (e.type === 'checkbox' ? e.checked : e.value));

  // ---------- 1. Jobcenter: Rente (kein Lohn) und dazu ein Lohn: im Feld „Lohn netto“ steht genau der Lohn [vb-betrag] ----------
  await lies('jc', { 'bs-b-regel': 563, 'bs-b-kdu': 580, 'bs-b-eink': 300, 'bs-b-zahl': 843 }, HH([ERW({ art: 'rente', brutto: 0, netto: 500, zweit: { art: 'lohn', betrag: 400 } }), ERW({ zweit: { art: 'lohn', betrag: 150 } })]));
  ck('[vb-betrag] Jobcenter, Rente und Lohn: Lohn netto 400, Rente 500', zeile(0)[2] === '400' && zeile(0)[3] === '500', zeile(0));
  ck('[vb-betrag] … zwei Löhne: netto 800 + 150', zeile(1)[2] === '950', zeile(1));
  await ok('bs'); ck('[vb-betrag] … Lohn brutto fehlt je Person mit der richtigen Nummer, genau einmal', [1, 2].every((n) => txt($('bs-erg')).split('von Person ' + n).length === 2 && txt($('bs-erg')).includes('Lohn brutto von Person ' + n + ': ')), txt($('bs-erg')).slice(0, 300));

  { const RL = ERW({ art: 'rente', brutto: 0, netto: 500, zweit: { art: 'lohn', betrag: 400 } }); await lies('jc', { 'bs-b-regel': 563, 'bs-b-kdu': 580, 'bs-b-eink': 300, 'bs-b-zahl': 843 }, HH([RL, RL])); await ok('bs');
    ck('[vb-betrag] … beide mit Rente und Lohn: je Person genau eine Nachfrage', [1, 2].every((n) => txt($('bs-erg')).split('von Person ' + n).length === 2), txt($('bs-erg')).slice(0, 500)); }

  // ---------- 2. Kinderzuschlag: Einkommen des zweiten Elternteils zählt genau [vb-betrag] ----------
  const kz = async (erw) => { await lies('fk', { 'kz-b-bedarf': 1700, 'kz-b-eink': 1500, 'kz-b-kiz': 297, 'kz-b-wohn': 900 }, { erwachsene: erw, kinder: [{ alter: 3 }, { alter: 8 }], weitere: {} }); setz('kz-wohn', '1000'); await ok('kz'); };
  const eink = () => { const m = /Einkommen der ElternIm Bescheid: 1\.500,00 € · Allgemeine Rechnung: ([\d.,]+) €/.exec(txt($('kz-erg'))); return m ? +m[1].replace(/\./g, '').replace(',', '.') : txt($('kz-erg')).slice(0, 300); };
  const P1 = ERW({ brutto: 2000, netto: 1500 }), OHNE = ERW({ art: 'ohne', brutto: 0, netto: 0 }), EG = ERW({ art: 'eg', brutto: 0, netto: 350, eg: { betrag: 350, vor: 2000, plus: false } });
  await kz([P1, OHNE]); const allein = eink();
  await kz([P1, ERW({ art: 'rente', brutto: 0, netto: 400 })]); ck('[vb-betrag] Kinderzuschlag, Rente 400 € des zweiten Elternteils: 370 € mehr (30 € Pauschale, § 6 Bürgergeld-V)', eink() - allein === 370, [allein, eink()]);
  await kz([P1, EG]); const egZwei = eink();
  ck('[vb-betrag] … Elterngeld 350 € mit Arbeit vor der Geburt: 300 € frei, 30 € Pauschale, 20 € zählen (§ 10 BEEG)', egZwei - allein === 20, [allein, egZwei]);
  setz('kz-s2', '0'); await ok('kz'); ck('[vb-betrag] … Elterngeld im Feld auf 0 gesetzt: zählt nicht mehr mit, kein Rest', eink() === allein, [allein, eink()]);

  // ---------- 3. Sozialamt: Werkstattlohn und zweiter Lohn sind „nicht geprüft“, je Person mit Nummer [vb-betrag] ----------
  const W1 = 'Lohn und Werkstattlohn zusammen (Person 1)', W2 = 'Lohn und Werkstattlohn zusammen (Person 2)';
  for (const [was, erw, soll] of [['Werkstatt und Lohn', [ERW({ art: 'wfbm', zweit: { art: 'lohn', betrag: 300 } })], [true, false]], ['Lohn und Werkstatt, zweite Person', [OHNE, ERW({ zweit: { art: 'wfbm', betrag: 200 } })], [false, true]],
    ['ohne Angabe der Art = Lohn, dazu Werkstatt', [ERW({ art: undefined, zweit: { art: 'wfbm', betrag: 200 } })], [true, false]], ['nur Werkstatt', [ERW({ art: 'wfbm' })], [false, false]], ['Werkstatt und Rente', [ERW({ art: 'wfbm', zweit: { art: 'rente', betrag: 300 } })], [false, false]]]) {
    await lies('sa', { 'ga-b-regel': 563, 'ga-b-kdu': 580, 'ga-b-zahl': 700 }, HH(erw)); await ok('ga'); const t = txt($('ga-erg')); ck('[vb-betrag] Sozialamt, ' + was, t.includes(W1) === soll[0] && t.includes(W2) === soll[1], t.slice(0, 400));
  }

  // ---------- 4. Aufrechnung und Direktzahlung beim Ergebnis genannt, mit dem richtigen Betrag [vb-betrag] ----------
  for (const [art, p] of [['jc', 'bs'], ['sa', 'ga']]) for (const [was, x, aufr, direkt] of [['beides', { aufrechnung: 50, anspruch: 1143, direkt: 580 }, '50,00 €', '580,00 €'], ['kleine Beträge', { aufrechnung: 0.8, anspruch: 1143, direkt: 0.5 }, '0,80 €', '0,50 €'], ['keins', {}, null, null]]) {
    await lies(art, { [p + '-b-regel']: 563, [p + '-b-kdu']: 580, [p + '-b-zahl']: 1143 }, HH([OHNE]), x); await ok(p); const t = txt($(p + '-erg'));
    ck(`[vb-betrag] ${art}, Aufrechnung und Direktzahlung, ${was}`, (aufr ? t.includes('Aufrechnung von ' + aufr) : !/Aufrechnung von/.test(t)) && (direkt ? t.includes('Ein Teil (' + direkt + ') geht direkt') : !/geht direkt an andere/.test(t)), t.slice(0, 500));
  }

  // ---------- 5. Wohngeld: Ausbildungsvergütung bis zur Geringverdienergrenze (325 €): kein Pauschalabzug, ab dem ersten Euro [vb-betrag] ----------
  for (const [b, soll] of [[1, '0'], [325, '0'], [326, '20']]) {
    await lies('wg', { 'wg-b-wg': 200 }, HH([ERW({ brutto: b, netto: b, ausb: 'ja', alter: 19, azubi: true, ausbArt: 'azubi' })])); const z = $('wg-mitglieder').children[0]; const v = [...z.querySelectorAll('input,select')].map((e) => e.value);
    ck(`[vb-betrag] Wohngeld, Ausbildung mit ${b} € im Monat: Lohn, Abzug ${soll} %`, v[0] === 'lohn' && v[1] === String(b) && v[2] === soll && z.dataset.azubi === (soll === '0' ? 'gv' : '1'), v);
  }

  // ---------- 6. Brief einer anderen Person: „Der Brief gehört zum selben Haushalt“ [vb-person] ----------
  const brief = (n) => { const m = n === 'Peter Beispiel'; return `Amt Musterstadt\n${m ? 'Herrn' : 'Frau'}\n${n}\nTestweg 3\n90402 Nürnberg\nBescheid\nSehr geehrte${m ? 'r Herr' : ' Frau'} ${n.split(' ')[1]},\nText\n`; };
  const felder = (p) => Object.fromEntries([...$(p + '-form').querySelectorAll('input,select')].filter((e) => e.id && !e.closest('tbody') && !e.id.startsWith(p + '-b-')).map((e) => [e.id, e.type === 'checkbox' ? e.checked : e.value]));
  const NEU = { bs: { 'bs-ww': true }, ga: { 'ga-ww': true, 'ga-zahl': '2', 'ga-miete': '333', 'ga-gr1': true }, wg: { 'wg-ae': true, 'wg-sb': '1', 'wg-n': '3' }, kz: { 'kz-zahl': '2', 'kz-wohn': '777', 'kz-n2': '555' } };
  const EIGEN = { bs: { 'bs-ww': true }, ga: { 'ga-ww': true, 'ga-g1': true }, wg: { 'wg-ae': true, 'wg-stufe': '3' }, kz: {} }; // vor dem fremden Brief selbst eingetragen: Haken und Auswahl müssen genau zurückkommen
  for (const [art, p] of [['jc', 'bs'], ['sa', 'ga'], ['wg', 'wg'], ['fk', 'kz']]) for (const [neu, eigen] of [[{}, {}], [NEU[p], {}], [{}, EIGEN[p]]]) {
    const hh = HH([ERW()], { kinder: art === 'sa' ? [] : [{ alter: 8 }] }), was = `${art}, ${Object.keys(neu).length ? 'dabei selbst eingetragen' : Object.keys(eigen).length ? 'vorher Haken und Auswahl gesetzt' : 'nichts eingetragen'}`;
    s.w.__solo.vgAnlegen('Fall ' + was); await K.warte(60);
    await lies(art, {}, hh, {}, brief('Maria Muster')); for (const [id, v] of Object.entries(eigen)) setz(id, v); const vor = felder(p);
    await lies(art, {}, hh, { datum: '2026-12-02' }, brief('Peter Beispiel'));
    ck(`[vb-person] ${was}: Hinweis „andere Person“, eigene Angaben nicht sichtbar`, !!$(p + '-fremd') && Object.keys(vor).every((k) => vor[k] === false || vor[k] === '' || vor[k] === '0' || k === 'ga-zahl' || felder(p)[k] !== vor[k]), felder(p));
    for (const [id, v] of Object.entries(neu)) setz(id, v);
    $(p + '-fremd-aus').click(); await K.warte(10); const nach = felder(p), soll = Object.assign({}, vor, neu);
    ck(`[vb-person] ${was}: selbst Eingetragenes bleibt, der Rest kommt genau zurück`, J(nach) === J(soll) && !$(p + '-fremd'), [nach, soll]);
  }

  // ---------- 7. Fall wechseln und zurück: Offenes bleibt offen, nichts gilt nach dem Laden als geprüft [vb-laden] ----------
  const wechsel = async (name) => { s.w.__solo.speichern(); await K.warte(40); const id = s.w.__solo.vgListe().find((v) => v.name === name).id; s.w.__solo.vgAnlegen('Zwischen ' + name); await K.warte(60); s.w.__solo.vgOeffnen(id); await K.warte(80); };
  s.w.__solo.vgAnlegen('Offen'); await K.warte(60);
  await lies('jc', { 'bs-b-regel': 563, 'bs-b-kdu': 580, 'bs-b-zahl': 843 }, HH([ERW({ art: 'rente', brutto: 0, netto: 500, zweit: { art: 'lohn', betrag: 400 } }), OHNE], { kinder: [{ alter: 8 }], weitere: { kap: 120, uz: 50 } })); await ok('bs');
  const vorher = txt($('bs-erg')); ck('[vb-laden] Vorbedingung: Lohn brutto offen, Kapitalerträge und Unterhalt nicht geprüft', /Lohn brutto von Person 1: /.test(vorher) && /nicht geprüft: Kapitalerträge/.test(vorher) && /nicht geprüft: Unterhalt, den du zahlst/.test(vorher), vorher.slice(0, 500));
  await wechsel('Offen'); ck('[vb-laden] nach dem Fallwechsel: genau dieselben offenen Angaben', txt($('bs-erg')) === vorher, txt($('bs-erg')).slice(0, 500));
  { const el = $('bs-personen').children[0].querySelectorAll('input')[1]; el.value = '500'; K.fire(s, el, 'input'); await K.warte(20); }
  ck('[vb-laden] … Lohn brutto nachgetragen: nicht mehr verlangt, der Rest bleibt „nicht geprüft“', !/Lohn brutto von Person 1/.test(txt($('bs-erg'))) && /nicht geprüft: Kapitalerträge/.test(txt($('bs-erg'))), txt($('bs-erg')).slice(0, 400));
  $('bs-ungepr-ok').checked = true; K.fire(s, $('bs-ungepr-ok'), 'change'); await K.warte(20); const fertig = txt($('bs-erg')); ck('[vb-laden] … Haken gesetzt: Vergleich frei', !/Es fehlen noch/.test(fertig), fertig.slice(0, 300));
  await wechsel('Offen'); ck('[vb-laden] … Haken und Ergebnis nach dem Fallwechsel gleich', $('bs-ungepr-ok') && $('bs-ungepr-ok').checked && txt($('bs-erg')) === fertig, txt($('bs-erg')).slice(0, 400));

  // Bescheid ohne Rechtsbehelfsbelehrung (dann gilt meist ein Jahr): der Hinweis steht auch nach dem Fallwechsel noch da [vb-frist]
  const BESCHEID = (rb) => 'Jobcenter Musterstadt\nDatum: 01.12.2026\nBewilligungsbescheid nach dem SGB II\nSehr geehrte Frau Muster,\nRegelbedarf 563,00\nGesamtbedarf 1.143,00\nZahlbetrag 1.143,00\n' + (rb ? 'Rechtsbehelfsbelehrung\nGegen diesen Bescheid kann innerhalb eines Monats nach Bekanntgabe Widerspruch erhoben werden.\n' : 'Mit freundlichen Grüßen\nIm Auftrag\n');
  for (const rb of [false, true]) { const name = 'Belehrung ' + rb; s.w.__solo.vgAnlegen(name); await K.warte(60); s.$('goBriefe').click(); s.$('brief-jc').click(); await K.warte(40);
    if (s.$('elPasteBox').hidden) s.$('elPaste').click(); s.$('elText').value = BESCHEID(rb); s.$('elLesen').click(); await K.bis(() => s.$('elJa') && !s.$('elJa').closest('[hidden]'), 3000); s.$('elJa').click(); await K.warte(80); await ok('bs'); const d = $('p-bescheid').querySelector('.pp-datum-ok'); if (d) d.click(); await K.warte(20); 
    const frist = () => txt($('p-bescheid').querySelector('.frist')), v = frist(); ck('[vb-frist] Bescheid ' + (rb ? 'mit' : 'ohne') + ' Rechtsbehelfsbelehrung: Frist 05.01.2027' + (rb ? ', kein Hinweis auf ein Jahr' : ', Hinweis auf die fehlende Belehrung'), /Widerspruch bis 05\.01\.2027/.test(v) && /keine Rechtsbehelfsbelehrung gefunden/.test(v) === !rb, v);
    await wechsel(name); ck('[vb-frist] … nach dem Fallwechsel genau gleich', frist() === v, frist()); }
  // Beschädigte Zusatzangaben im gespeicherten Fall: Beträge bleiben, kein Skriptfehler [vb-laden]
  for (const [p, id] of [['bs', 'bs-miete'], ['ga', 'ga-miete'], ['wg', 'wg-kalt'], ['kz', 'kz-wohn']]) for (const ug of ['text', { erwachsene: 'x' }, { erwachsene: [], kinder: 5 }, null]) {
    const x = K.seite({ 'lotse.ack': '1', 'lotse.pruefung': J({ v: 1, [p]: { f: { [id]: ['432'] }, z: [], st: { ug } } }) }, { html: START }); await K.bis(() => x.$(id) && x.$(id).value !== '', 1500);
    ck(`[vb-laden] ${p}, beschädigte Zusatzangabe (${J(ug)}): Betrag bleibt, nichts wird beiseitegelegt`, x.$(id).value === '432' && !x.mem['lotse.pruefung.defekt'] && !x.errors.length, [x.$(id).value, x.mem['lotse.pruefung.defekt'], x.errors.slice(0, 1)]); x.w.close();
  }
  // Zwei Kinder von Hand ergänzt, danach stehen beide auch im Check: jedes behält seine eigenen Angaben [vb-person]
  s.w.__solo.vgAnlegen('Kinder'); await K.warte(60); await lies('jc', { 'bs-b-regel': 563 }, HH([OHNE])); const plus = [...$('bs-form').querySelectorAll('button')].filter((b) => /Kind/.test(b.textContent)); 
  plus[0].click(); plus[0].click(); { const zl = [...$('bs-personen').children].slice(-2); zl.forEach((z, i) => { const e = z.querySelectorAll('input'); e[0].value = '8'; K.fire(s, e[0], 'input'); e[3].value = String(40 + i * 10); K.fire(s, e[3], 'input'); }); await lies('jc', { 'bs-b-regel': 563 }, HH([OHNE], { kinder: [{ alter: 8 }, { alter: 8 }] })); const kl = [...$('bs-personen').children].slice(1).map((z, i) => zeile(i + 1).slice(0, 4).join('|')).sort(); ck('[vb-person] zwei gleich alte Kinder von Hand und im Check: beide Zeilen mit eigenem Einkommen', kl.join() === '8|||40,8|||50', kl); }
  // Kapitalerträge 1.200 € im Jahr ohne anderes Einkommen: sicher ist nur, was über 100 € im Monat hinaus angerechnet wurde [vb-betrag]
  s.w.__solo.vgAnlegen('Kapital'); await K.warte(60); await lies('jc', { 'bs-b-regel': 563, 'bs-b-kdu': 580, 'bs-b-eink': 400, 'bs-b-zahl': 743 }, HH([OHNE], { weitere: { kap: 1200 } })); await ok('bs'); if ($('bs-ungepr-ok')) { $('bs-ungepr-ok').checked = true; K.fire(s, $('bs-ungepr-ok'), 'change'); } await K.warte(20); ck('[vb-betrag] Jobcenter, Kapitalerträge 100 € im Monat: genau 100 € als höchstes Einkommen, Zahlbetrag genau 1.043 €', /Im Bescheid: 400,00 € · Allgemeine Rechnung: 100,00 €/.test(txt($('bs-erg'))) && /Im Bescheid: 743,00 € · Allgemeine Rechnung: 1\.043,00 €/.test(txt($('bs-erg'))), txt($('bs-erg')).slice(0, 700));

  // ---------- 8. Neuer Brief: gelbe Markierungen des vorigen sind weg [vb-brief] ----------
  s.w.__solo.vgAnlegen('Marken'); await K.warte(60); const gelb = () => [...$('p-bescheid').querySelectorAll('.pp-erkannt')].map((e) => e.id).filter((x) => /^bs-/.test(x)).sort().join();
  await lies('jc', { 'bs-b-regel': 563, 'bs-b-kdu': 580, 'bs-b-zahl': 843 }, HH([OHNE])); const g1 = gelb(); await lies('jc', { 'bs-b-zahl': 700 }, HH([OHNE]), { datum: '2026-12-05' });
  ck('[vb-brief] zweiter Brief: nur seine Werte sind markiert, die des ersten weg', g1 === 'bs-b-kdu,bs-b-regel,bs-b-zahl,bs-datum' && gelb() === 'bs-b-zahl,bs-datum' && w('bs-b-regel') === '' && w('bs-b-zahl') === '700', [g1, gelb(), w('bs-b-regel')]);
  ck('keine Skriptfehler', !s.errors.length, s.errors.slice(0, 2));

  // ---------- 9. Pflege: Gutachten gegen eigene Einschätzung, zwei Personen (Beratungsmodus) ----------
  const PK = fs.readFileSync(path.join(__dirname, 'erweiterungen/muster/feste/pk-bescheid-gutachten-kette.txt'), 'utf8').replace('oder über Sonde', 'oder über Sonde entfällt').replace(/\{BRIEFDATUM\}/g, '16.11.2026');
  const liz = await T.testLizenzen();
  async function pflege(stufen) {
    const a = PA.neu(); a.alterJahre = '80'; a.vor = { 1: true, 2: false, 3: false, 4: true, 5: true, 6: false }; a.stufen = Object.assign({}, a.stufen, { '4.1': 3 }, stufen);
    const p = K.seite({ 'lotse.ack': '1', 'lotse.pflegecheck': J({ antworten: a, schaetzung: null }) }, { html: ZEIT + liz.html(K.roh('start')) }); await K.warte(150);
    await T.lizenzEinlesen(p.w, liz.gueltig); await K.bis(() => p.$('beratungBtn')); if (!p.w.SoloBeratung.an()) p.$('beratungBtn').click(); await K.warte(30);
    p.$('goBriefe').click(); p.$('brief-pk').click(); await K.warte(60);
    p.setz = (id, v) => { p.$(id).value = v; K.fire(p, p.$(id), 'input'); K.fire(p, p.$(id), 'change'); };
    p.lies = async (t, ohneM5) => { if (p.$('elPasteBox').hidden) p.$('elPaste').click(); p.$('elText').value = t; p.$('elLesen').click(); await K.bis(() => p.$('elJa') && !p.$('elJa').closest('[hidden]'), 3000); p.$('elJa').click(); await K.warte(80);
      const d = p.d.querySelector('#elErg .pp-datum-ok'); if (d) d.click(); if (p.$('pf-erk-ok') && !p.$('pf-erk-unten').hidden) p.$('pf-erk-ok').click(); if (!ohneM5 && p.$('pf-m5-ok')) p.$('pf-m5-ok').click(); await K.warte(30); };
    p.karte = (id) => p.$('pf-wid-liste').querySelector('[data-id="' + id + '"]'); p.brief = () => { p.$('pf-wid-mach').click(); return p.$('pf-wid-text').value; };
    return p;
  }
  const SUMME = /Gesamtpunktzahl von 38,75 angegeben[^]*komme ich auf 45 Punkte/;
  {
    const p = await pflege({}); await p.lies(PK); for (const t of p.$('pf-wid-liste').querySelectorAll('textarea')) { t.value = 'Alltag.'; K.fire(p, t, 'input'); }
    let t = p.brief(); ck('[vb-pflege] andere Gesamtpunktzahl, alles bestätigt: steht im Schreiben', SUMME.test(t), t.slice(0, 900));
    p.setz('pf-1.1', ''); t = p.brief(); ck('[vb-pflege] … eine Bewertung fehlt: kein Vorwurf falscher Gesamtpunkte', !/Gesamtpunktzahl/.test(t), t.slice(0, 900)); p.setz('pf-1.1', '0'); ck('[vb-pflege] … wieder eingetragen: wieder da', SUMME.test(p.brief()));
    ck('keine Skriptfehler (Pflege)', !p.errors.length, p.errors.slice(0, 1)); p.w.close();
  }
  { // 5.16 (Diät, Anweisungen) wird nicht gelesen: ist offen, ob das Gutachten dort Punkte gibt, kein Vorwurf falscher Gesamtpunkte, keine Karte 5.16
    const p = await pflege({ '5.16': 2 }); await p.lies(PK.replace('1x täglich (7x / Woche)', '4x täglich').replace(/^4\.5\.(3|12) .*\n/gm, '').replace(/Umrechnung der Häufigkeiten: 1 Punkt .*/, 'Gewichtete Punkte Modul 5: 10,00'), true);
    const auf = p.$('pf-5.16'); let t = p.brief(); ck('[vb-pflege] 5.16 offen: markiert, keine Karte, kein Vorwurf falscher Gesamtpunkte', auf.classList.contains('pp-fehlt') && !p.karte('5.16') && !!p.karte('4.1') && /4\.1 /.test(t) && !/Gesamtpunktzahl/.test(t), t.slice(300, 1200));
    p.setz('pf-5.16', '0'); await K.warte(30); t = p.brief(); ck('[vb-pflege] … selbst eingetragen: Karte und abweichende Gesamtpunkte im Schreiben', !auf.classList.contains('pp-fehlt') && !!p.karte('5.16') && /Gesamtpunktzahl von 38,75/.test(t), t.slice(300, 1200));
    p.w.close();
  }
  { // 5.16 eigene Einschätzung „überwiegend unselbständig“ (2) gegen das Gutachten 0, 1, 2, 3: Karte nur, wenn das Gutachten niedriger ist, mit dem richtigen Wert
    const p = await pflege({ '5.16': 2 }); await p.lies(PK);
    for (const [g, soll] of [['0', '(selbständig)'], ['1', '(überwiegend selbständig)'], ['2', null], ['3', null], ['0', '(selbständig)']]) { p.setz('pf-5.16', g); await K.warte(30); const k = p.karte('5.16'), ist = k ? txt(k.querySelector('.pw-ist')) : null; ck(`[vb-pflege] 5.16, Gutachten ${g}, eigene Einschätzung 2`, soll ? !!ist && ist.includes(soll) : !k, ist); }
    p.w.close();
  }
  { // Zwei Personen: „Es ist dieselbe Person“ füllt nur leere Felder [vb-person]
    const p = await pflege({}); await p.lies(PK); p.setz('pf-gepflegt', 'Erna Beispiel'); p.setz('pf-alter', '81');
    await p.lies(PK.replace(/X999999999/g, 'Y123456789')); ck('[vb-person] Pflege, Brief mit anderer Nummer: Name und Alter der ersten Person nicht sichtbar', !!p.$('pf-fremd') && p.$('pf-gepflegt').value === '' && p.$('pf-alter').value === '', [p.$('pf-gepflegt').value, p.$('pf-alter').value]);
    p.setz('pf-gepflegt', 'Erna Beispiel-Neu'); p.$('pf-fremd-aus').click(); await K.warte(30);
    ck('[vb-person] … „dieselbe Person“: selbst eingetragener Name bleibt, das leere Alter kommt zurück', p.$('pf-gepflegt').value === 'Erna Beispiel-Neu' && p.$('pf-alter').value === '81' && !p.$('pf-fremd'), [p.$('pf-gepflegt').value, p.$('pf-alter').value]);
    // Datum des Bescheids: nur ein gültiges Datum aus dem Brief wird übernommen [vb-frist]
    p.$('pf-datum').classList.remove('pp-erkannt'); p.setz('pf-datum', '2026-12-10'); const PP = p.w.PruefpaketPflege;
    for (const r of [{ felder: {}, datum: '2026-12-09' }, null, {}, { felder: {}, datum: 'unlesbar' }, { felder: {}, datum: '2026-13-45' }]) { let f = null; if (r && r.datum === '2026-12-09') { PP.kopf(r); continue; } try { PP.kopf(r); } catch (e) { f = e.message; } ck('[vb-frist] Pflege, Datum im Brief nicht lesbar (' + J(r) + '): Feld leer statt altem oder erfundenem Datum, nichts als gelesen markiert', !f && p.$('pf-datum').value === '' && !p.$('pf-datum').classList.contains('pp-erkannt'), [f, p.$('pf-datum').value]); }
    PP.kopf({ felder: {}, datum: '2026-12-11' }); ck('[vb-frist] … gültiges Datum: übernommen und als gelesen markiert', p.$('pf-datum').value === '2026-12-11' && p.$('pf-datum').classList.contains('pp-erkannt'));
    ck('keine Skriptfehler (zwei Personen)', !p.errors.length, p.errors.slice(0, 1)); p.w.close();
  }
  ende();
})().catch((e) => { console.log('FAIL Abbruch: ' + (e && e.stack || e)); process.exit(1); });
