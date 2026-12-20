// Miet-Frage beim Prüfen eines Bescheids (Entscheidung David 20.12.2026, Rechtsprüfung 20.12.2026): Ist die Miete ohne Heizung gekürzt, klären wenige
// Fragen, ob das sicher zu wenig ist (§ 22 Abs. 1, 1a SGB II; § 35 SGB XII). Marke [miet-frage]. Falsch „zu deinen Lasten“ wäre ein ernster Fehler.
'use strict';
const K = require('./kette-hilfe.js'), T = require('./profi-testlizenz.js'), R = require('../src/rules.js'), B = require('../erweiterungen/bescheid-sgb2.js');
let n = 0, rot = 0; const ck = (name, ok, info) => { n++; if (!ok) { rot++; console.log('FAIL [miet-frage] ' + name + ' -> ' + JSON.stringify(info)); } };
const J = JSON.stringify, e0 = { ist: 650, anerkannt: 475, gesamtDiff: 175, datum: '2026-11-20' }, f = (a, e) => B.mietFrage(Object.assign({}, e0, e), a);

// ---------- Regel ----------
for (const [was, a, e, soll] of [
  ['nicht gekürzt', {}, { anerkannt: 650, gesamtDiff: 0 }, null],
  ['nur Aufteilung anders, Summe gleich', {}, { gesamtDiff: 0 }, null],
  ['Bescheid vor Juli 2026', { aus: 'nein', jahr: 'ja', grenze: '475' }, { datum: '2026-06-30' }, { stand: 'pruefen', grund: 'alt' }],
  ['ohne Datum', { aus: 'nein', jahr: 'ja', grenze: '475' }, { datum: '' }, { stand: 'pruefen', grund: 'alt' }],
  ['zuerst die Ausschluss-Frage', {}, {}, { stand: 'frage', naechste: 'aus' }],
  ['dann das erste Jahr', { aus: 'nein' }, {}, { stand: 'frage', naechste: 'jahr' }],
  ['erstes Jahr → Grenze fragen', { aus: 'nein', jahr: 'ja' }, {}, { stand: 'frage', naechste: 'grenze' }],
  ['erstes Jahr, Grenze 475: volle Miete', { aus: 'nein', jahr: 'ja', grenze: '475' }, {}, { stand: 'sicher', grund: 'jahr', betrag: 175, soll: 650, bisZu: false }],
  ['erstes Jahr, Grenze 400: höchstens 600', { aus: 'nein', jahr: 'ja', grenze: '400' }, {}, { stand: 'sicher', grund: 'jahr', betrag: 125, soll: 600, bisZu: false }],
  ['erstes Jahr, Amt hat schon das 1,5-Fache anerkannt → kein Fehler', { aus: 'nein', jahr: 'ja', grenze: '400' }, { ist: 900, anerkannt: 600, gesamtDiff: 300 }, { stand: 'pruefen', grund: 'deckel' }],
  ['erstes Jahr, Grenze unbekannt → nie ein Betrag', { aus: 'nein', jahr: 'ja', grenze: 'weiss' }, {}, { stand: 'pruefen', grund: 'grenze' }],
  ['nicht im ersten Jahr, keine Mitteilung, Grenze unbekannt → bis zu', { aus: 'nein', jahr: 'nein', brief: 'nein', grenze: 'weiss' }, {}, { stand: 'sicher', grund: 'ohne', betrag: 175, soll: 650, bisZu: true }],
  ['keine Mitteilung, sehr hohe Miete → nur bis zum 1,5-Fachen', { aus: 'nein', jahr: 'nein', brief: 'nein', grenze: '400' }, { ist: 900, anerkannt: 400, gesamtDiff: 500 }, { stand: 'sicher', grund: 'ohne', betrag: 200, soll: 600, bisZu: false }],
  ['Jahr unklar, keine Mitteilung, Grenze unbekannt → nie ein Betrag', { aus: 'nein', jahr: 'weiss', brief: 'nein', grenze: 'weiss' }, {}, { stand: 'pruefen', grund: 'grenze' }],
  ['Jahr unklar, keine Mitteilung, Grenze bekannt', { aus: 'nein', jahr: 'weiss', brief: 'nein', grenze: '475' }, {}, { stand: 'sicher', grund: 'ohne', betrag: 175, soll: 650, bisZu: false }],
  ['Mitteilung unter 6 Monaten', { aus: 'nein', jahr: 'nein', brief: 'kurz', grenze: '475' }, {}, { stand: 'sicher', grund: 'frueh', betrag: 175, soll: 650, bisZu: false }],
  ['Mitteilung 6 Monate oder länger', { aus: 'nein', jahr: 'nein', brief: 'lang' }, {}, { stand: 'pruefen', grund: 'lang' }],
  ['erste Frage unklar: eigener Text', { aus: 'weiss' }, {}, { stand: 'pruefen', grund: 'weiss' }],
  ['Mitteilung unbekannt', { aus: 'nein', jahr: 'nein', brief: 'weiss' }, {}, { stand: 'pruefen', grund: 'brief' }],
  ['Betrag höchstens der Unterschied der Summe', { aus: 'nein', jahr: 'ja', grenze: '475' }, { gesamtDiff: 100 }, { stand: 'sicher', grund: 'jahr', betrag: 100, soll: 650, bisZu: false }]
]) { const x = f(a, e); ck(was, J(x) === J(soll), x); }
for (const aus of ['um', 'pers', 'qm', 'wohn', 'weiss']) ck(`Ausschluss „${aus}“ → nie sicher, egal was sonst geantwortet ist`, f({ aus, jahr: 'ja', grenze: '475', brief: 'nein' }).stand === 'pruefen');
// Alle Kombinationen: sicher nur mit „Nichts davon“; nie mehr als die Miete, das 1,5-Fache oder der Unterschied
for (const aus of ['', 'um', 'nein', 'weiss']) for (const jahr of ['', 'ja', 'nein', 'weiss']) for (const brief of ['', 'nein', 'kurz', 'lang', 'weiss']) for (const grenze of ['', 'weiss', '300', '475', '700']) for (const [ist, an] of [[650, 475], [900, 450], [500, 499.5]]) {
  const x = f({ aus, jahr, brief, grenze }, { ist, anerkannt: an, gesamtDiff: ist - an });
  if (x && x.stand === 'sicher') ck(`Kombination ${[aus, jahr, brief, grenze, ist, an]}`, aus === 'nein' && (jahr === 'ja' || brief === 'nein' || brief === 'kurz') && x.betrag > 1 && x.betrag <= ist - an + 0.01 && an + x.betrag <= 1.5 * (+grenze || an) + 0.01 && (+grenze > 0 || jahr === 'nein'), x);
  else if (x) ck('ohne „sicher“ kein Betrag', x.betrag === undefined, x);
}
for (const sa of [false, true]) for (const g of ['jahr', 'ohne', 'frueh']) { const s = B.mietSatz({ grund: g, betrag: 175, bisZu: g === 'ohne' }, 475, sa); ck(`Satz ${sa ? 'Sozialamt' : 'Jobcenter'} ${g}: richtiges Gesetz, Betrag`, (sa ? /SGB XII/.test(s) && !/SGB II\b/.test(s) : /SGB II\b/.test(s) && !/SGB XII/.test(s)) && /475,00 €/.test(s) && /175,00 €/.test(s) && /bis zu 175/.test(s) === (g === 'ohne'), s); }

// ---------- In der App ----------
async function app(profi, p, zeilen, check) {
  let html = K.roh('start'), lic; if (profi) { lic = await T.testLizenzen(); html = lic.html(html); }
  html = '<script>(function(){var D=window.Date;window.__UHR=' + new Date('2026-11-25T10:00:00').getTime() + ';class N extends D{constructor(){if(arguments.length)super(...arguments);else super(window.__UHR);}static now(){return window.__UHR;}}window.Date=N;})()</script>' + html;
  const s = K.seite({ 'lotse.ack': '1' }, { html }); await K.warte(120); const k = (id) => s.$(id).dispatchEvent(new s.w.MouseEvent('click', { bubbles: true, cancelable: true }));
  if (profi) { await T.lizenzEinlesen(s.w, lic.gueltig); await K.bis(() => s.$('beratungBtn')); if (!s.w.SoloBeratung.an()) k('beratungBtn'); await K.warte(30); }
  s.w.__solo.set(Object.assign({ adults: 1, kids: 0, mietstufe: '4', gebJahr: 1985, vermoegen: 100 }, check));
  const lies = (t) => { k('goBriefe'); if (s.$('elPasteBox').hidden) k('elPaste'); s.$('elText').value = t; k('elLesen'); k('elJa'); const u = s.$(p + '-erk-unten'); if (u && !u.hidden) k(p + '-erk-ok'); }; lies(zeilen);
  return { s, k, lies, erg: () => K.sichtbar(s.$(p + '-erg')), wid: () => { k(p + '-wid-mach'); return s.$(p + '-wid-text').value.split('\n').filter((z) => /^\d\. /.test(z)); }, tipp: (id, v) => { const el = s.$(id); el.value = v; K.fire(s, el, 'input'); K.fire(s, el, 'change'); } };
}
const rb = R.RULES.regelbedarf.alleinstehend, eu = (x) => x.toFixed(2).replace('.', ',').replace(/(\d)(\d{3},)/, '$1.$2');
const JC = (heiz) => `Jobcenter Musterstadt\nBG-Nummer: 73514//0012345\nDatum: 20.11.2026\nBewilligungsbescheid über Leistungen zur Sicherung des Lebensunterhalts nach dem SGB II\nRegelbedarf ${eu(rb)}\nKosten der Unterkunft in Höhe von 475,00 EUR zuzüglich ${eu(heiz)} EUR Heizkosten (insgesamt ${eu(475 + heiz)} EUR)\nGesamtbedarf ${eu(rb + 475 + heiz)}\nZahlbetrag ${eu(rb + 475 + heiz)}\n`;
const SA = `Stadt Musterstadt, Sozialamt\nAktenzeichen: 50-GSiA-4711\nDatum: 20.11.2026\nBescheid über Grundsicherung im Alter und bei Erwerbsminderung nach dem SGB XII\nRegelbedarf ${eu(rb)}\nKosten der Unterkunft in Höhe von 475,00 EUR zuzüglich 85,00 EUR Heizkosten (insgesamt 560,00 EUR)\nanzurechnendes Einkommen 620,00\nZahlbetrag ${eu(rb + 560 - 620)}\n`;
const CJ = { miete: 735, heizkosten: 85, ek1Art: 'ohne' }, CS = { miete: 735, heizkosten: 85, gebJahr: 1950, ek1Art: 'rente', ek1Brutto: 700, ek1Netto: 620 };
(async () => {
  for (const [p, text, c] of [['bs', JC(85), CJ], ['ga', SA, CS]]) {
    const a = await app(true, p, text, c), { s, k } = a, A = p === 'bs' ? 'Jobcenter' : 'Sozialamt';
    ck(`${A}, Beratung: Karte da, erst nur die erste Frage, kein sicherer Betrag`, !!s.$(p + '-mf-aus-nein') && !s.$(p + '-mf-jahr-ja') && !/zu wenig/.test(a.erg()), a.erg().slice(0, 400));
    ck(`${A}: Frage zu Wohnformen nur beim Sozialamt`, !!s.$(p + '-mf-aus-wohn') === (p === 'ga'));
    k(p + '-mf-aus-nein'); ck(`${A}: Fokus bleibt auf der Antwort`, s.w.document.activeElement === s.$(p + '-mf-aus-nein') && s.$(p + '-mf-aus-nein').getAttribute('aria-pressed') === 'true');
    k(p + '-mf-jahr-nein'); k(p + '-mf-brief-nein'); ck(`${A}: vor der Grenze noch kein Betrag`, !/zu wenig/.test(a.erg()));
    a.tipp(p + '-mf-grenze', '475'); const g1 = a.wid();
    ck(`${A}: keine Mitteilung → 175 € zu wenig, Grund im Schreiben, nur einmal`, /Vermutlich 175,00 €/.test(a.erg()) && g1.length === 1 && /Miete ohne Heizung/.test(g1[0]) && /nicht mitgeteilt/.test(g1[0]) && /175,00 €/.test(g1[0]) && /175,00 € im Monat zu wenig/.test(K.sichtbar(s.$(p + '-mf'))), [a.erg().slice(0, 300), g1]);
    k(p + '-mf-aus-um'); const t2 = s.$(p + '-wid-text'); ck(`${A}: Antwort geändert → altes Schreiben weg`, t2.hidden || !/nicht mitgeteilt/.test(t2.value));
    ck(`${A}: Umzug → wieder nur „bitte prüfen“, spätere Antworten weg`, !/zu wenig/.test(a.erg()) && !s.$(p + '-mf-jahr-ja') && !a.wid().some((x) => /nicht mitgeteilt/.test(x)), a.erg().slice(0, 300));
    k(p + '-mf-aus-nein'); k(p + '-mf-jahr-ja'); k(p + '-mf-grenze-weiss'); ck(`${A}: erstes Jahr ohne Grenze → kein Betrag`, !/zu wenig/.test(a.erg()) && /1,5-Fache/.test(a.erg()), a.erg().slice(0, 500));
    a.tipp(p + '-mf-grenze', '400'); const g3 = a.wid(); ck(`${A}: erstes Jahr, Grenze 400 → 125 €`, /Vermutlich 125,00 €/.test(a.erg()) && /Karenzzeit/.test(g3[0] || ''), [a.erg().slice(0, 200), g3]);
    a.lies(text.replace('20.11.2026', '21.11.2026')); ck(`${A}: neuer Bescheid → Antworten weg`, !!s.$(p + '-mf-aus-nein') && s.$(p + '-mf-aus-nein').getAttribute('aria-pressed') === 'false' && !/zu wenig/.test(a.erg()));
    ck(`${A}: keine Skriptfehler`, !s.errors.length, s.errors); s.w.close();
    const v = await app(false, p, text, c), E = () => v.erg();
    ck(`${A}, privat: gleiche Fragen`, !!v.s.$(p + '-mf-aus-nein'));
    v.k(p + '-mf-aus-nein'); v.k(p + '-mf-jahr-nein'); v.k(p + '-mf-brief-nein'); v.tipp(p + '-mf-grenze', '475');
    ck(`${A}, privat: keine Bewertung, kein Grund`, /mit der Beratung besprechen/.test(E()) && !/zu wenig|zu deinen Lasten|falsch|175,00/.test(E()) && !v.wid().length, E().slice(0, 600));
    v.k(p + '-ber-mach'); ck(`${A}, privat: Antworten stehen in der Liste für die Beratung`, /Meine Antworten zur Miete:/.test(v.s.$(p + '-ber-text').value) && /475,00 €/.test(v.s.$(p + '-ber-text').value) && /zu hoch ist\? Nein/.test(v.s.$(p + '-ber-text').value), v.s.$(p + '-ber-text').value.slice(-900));
    v.s.w.close();
  }
  { const a = await app(true, 'bs', JC(70), CJ); for (const id of ['aus-nein', 'jahr-nein', 'brief-kurz', 'grenze-weiss']) a.k('bs-mf-' + id); const g = a.wid();
    ck('Miete und Heizung gekürzt: Miete sicher „bis zu“, Heizkosten bleiben eine eigene Zeile', g.length === 2 && /bis zu 175,00 €/.test(g[0]) && /sechs Monate/.test(g[0]) && /Heizkosten/.test(g[1]) && /70,00/.test(g[1]) && /Vermutlich bis zu 175,00 €/.test(a.erg()), [g, a.erg().slice(0, 300)]); a.s.w.close(); }
  // ---------- Prüfung PR #415: Die Miet-Frage darf keinen Vorbehalt aufheben und nie mehr nennen, als beim Zahlbetrag wirklich fehlt ----------
  const zahlJC = (zahl, o = {}) => { const reg = o.regel || rb; return `Jobcenter Musterstadt\nBG-Nummer: 73514//0012345\nDatum: 20.11.2026\nBewilligungsbescheid über Leistungen zur Sicherung des Lebensunterhalts nach dem SGB II\nRegelbedarf ${eu(reg)}\nKosten der Unterkunft in Höhe von 475,00 EUR zuzüglich ${eu(o.heiz || 85)} EUR Heizkosten (insgesamt ${eu(475 + (o.heiz || 85))} EUR)\nGesamtbedarf ${eu(reg + 475 + (o.heiz || 85))}\n${o.eink ? `anzurechnendes Einkommen ${eu(o.eink)}\n` : ''}Zahlbetrag ${eu(zahl)}\n`; };
  const zahlSA = (eink, zahl) => SA.replace('620,00', eu(eink)).replace(/Zahlbetrag .*/, 'Zahlbetrag ' + eu(zahl)), rente = (x) => Object.assign({}, CS, { ek1Brutto: x + 150, ek1Netto: x });
  const voll = rb + 735, gek = rb + 560, part = R.RULES.regelbedarf.partner;
  // [Name, Teil, Text, Check, Betrag in der Überschrift (0 = kein sicherer Betrag), Felder von Hand, keine Fragen]
  for (const [was, p, text, c, soll, hand, ohneFragen] of [
    ['Wohneigentum Jobcenter', 'bs', JC(85), { ...CJ, wohnart: 'eigentum' }, 0, {}, 1], ['Wohneigentum Sozialamt', 'ga', SA, { ...CS, wohnart: 'eigentum' }, 0, {}, 1],
    ['Verwandte in der Wohnung', 'bs', JC(85), { ...CJ, hhAndere: 'verwandte' }, 0, {}, 1], ['Zahlbetrag enthält schon die volle Miete', 'bs', zahlJC(voll), CJ, 0],
    ['Paar, nur ein Partner im Bescheid', 'bs', zahlJC(part + 560, { regel: part }), { ...CJ, adults: 2 }, 0, {}, 1],
    ['Rente höher als der Bedarf mit voller Miete', 'ga', zahlSA(voll + 2, 0), rente(voll + 2), 0], ['dasselbe, Feld Zahlbetrag leer', 'ga', zahlSA(voll + 2, 0), rente(voll + 2), 0, { 'ga-b-zahl': '' }],
    ['Rente knapp darunter: nur der Rest', 'ga', zahlSA(voll - 98, 0), rente(voll - 98), 98], ['Feld Zahlbetrag leer, Anspruch da', 'ga', SA, CS, 175, { 'ga-b-zahl': '' }],
    ['Lohn deckt den Bedarf', 'bs', zahlJC(0, { eink: 1302 }), { ...CJ, ek1Art: 'lohn', ek1Brutto: 2300, ek1Netto: 1650 }, 0],
    ['Amt zahlt 100 € mehr, als seine Posten ergeben', 'bs', zahlJC(gek + 100), CJ, 75], ['Zahlbetrag noch 100 € zu niedrig', 'bs', zahlJC(gek - 100), CJ, 275],
    ['Gesamtfeld leer, Teile 475 + 70', 'bs', zahlJC(gek - 15, { heiz: 70 }), CJ, 175, { 'bs-b-kdu': '' }], ['Gesamtfeld leer, Heizung im Bescheid 100 € höher', 'ga', SA.replace(/Zahlbetrag .*/, 'Zahlbetrag ' + eu(gek + 100 - 620)), CS, 75, { 'ga-b-kdu': '', 'ga-b-heiz': '185' }]
  ]) {
    const a = await app(true, p, text, c); for (const [id, v] of Object.entries(hand || {})) a.tipp(id, v);
    ck(`${was}: ${ohneFragen ? 'keine' : 'mit'} Fragen`, !a.s.$(p + '-mf') === !!ohneFragen, a.erg().slice(0, 300));
    if (!ohneFragen) { for (const id of ['aus-nein', 'jahr-nein', 'brief-nein']) a.k(p + '-mf-' + id); a.tipp(p + '-mf-grenze', '475'); }
    const g = a.wid(), m = g.filter((x) => /nicht mitgeteilt/.test(x)), kopf = (a.erg().match(/Vermutlich [\d.,]+ €/) || [''])[0];
    ck(`${was}: ${soll ? eu(soll) + ' €' : 'kein sicherer Betrag, kein Grund im Schreiben'}`, kopf === (soll ? `Vermutlich ${eu(soll)} €` : '') && m.length === (soll ? 1 : 0) && (!soll || soll > 175 || m[0].includes(eu(soll) + ' €')), [kopf, g, a.erg().slice(0, 300)]);
    ck(`${was}: keine Skriptfehler`, !a.s.errors.length, a.s.errors); a.s.w.close();
  }
  { // Bedienung: unbrauchbare Grenze, anderes Datum von Hand, Klick und Tab beim Verlassen des Felds
    const a = await app(true, 'bs', JC(85), CJ), { s, k } = a, D = s.w.document, pd = (t) => D.dispatchEvent(new s.w.Event(t, { bubbles: true })); for (const id of ['aus-nein', 'jahr-ja']) k('bs-mf-' + id);
    a.tipp('bs-mf-grenze', '475'); ck('Karenzzeit: Satz nennt das Ende', /bis zum Ende der Karenzzeit/.test(a.wid()[0] || ''), a.wid());
    a.tipp('bs-mf-grenze', '20'); ck('Grenze 20 → alter Betrag gilt nicht mehr, Hinweis', !/zu wenig/.test(a.erg()) && /Betrag ist zu klein/.test(a.erg()), a.erg().slice(0, 600));
    const alt = s.$('bs-mf-grenze'); alt.value = '400'; pd('pointerdown'); K.fire(s, alt, 'change'); ck('Klick beim Verlassen: Knöpfe bleiben stehen, bis der Klick fertig ist', s.$('bs-mf-grenze') === alt); pd('pointerup'); await K.warte(60); ck('… danach neu gezeichnet', s.$('bs-mf-grenze') !== alt && /Vermutlich 125,00 €/.test(a.erg()));
    const t = s.$('bs-mf-grenze'); t.focus(); t.value = '420'; t.dispatchEvent(new s.w.KeyboardEvent('keydown', { key: 'Tab', bubbles: true })); K.fire(s, t, 'change'); s.$('bs-mf-grenze-weiss').focus(); await K.warte(20); ck('Tab: Fokus bleibt auf dem nächsten Knopf', D.activeElement && D.activeElement.id === 'bs-mf-grenze-weiss' && /Vermutlich 155,00 €/.test(a.erg()), D.activeElement && D.activeElement.id);
    a.tipp('bs-datum', '2026-10-05'); ck('anderes Datum von Hand → Antworten weg', s.$('bs-mf-aus-nein').getAttribute('aria-pressed') === 'false' && !/zu wenig/.test(a.erg())); s.w.close(); }
  { const a = await app(true, 'bs', JC(85), { miete: 560, heizkosten: 85, ek1Art: 'ohne' }); ck('Miete voll anerkannt → keine Fragen', !a.s.$('bs-mf')); a.s.w.close(); }
  { const a = await app(true, 'bs', JC(85).replace('20.11.2026', '20.06.2026'), CJ); ck('Bescheid vor Juli 2026 → keine Fragen, Hinweis auf andere Regeln', !a.s.$('bs-mf') && /vor Juli 2026/.test(a.erg()), a.erg().slice(0, 500)); a.s.w.close(); }
  console.log(rot ? `${rot} von ${n} Prüfungen [miet-frage] fehlgeschlagen` : `OK [miet-frage]: ${n} Prüfungen`); process.exit(rot ? 1 : 0);
})();
