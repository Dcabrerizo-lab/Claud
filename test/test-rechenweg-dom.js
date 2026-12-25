// „So haben wir gerechnet“ und „Was wäre, wenn?“ in der gebauten App SoLo Start [rechenweg-app] (src/rechenweg-app.js, src/rechenweg-lader.js). Auftrag: „Finde Fehler“.
//  - sicht:   Ohne Lizenz, ohne Beratungsmodus und in der Ansicht für Ratsuchende steht nichts davon im DOM, auch nicht bei direktem Aufruf; nach Ansichtswechsel oder Lizenz entfernen verschwindet Offenes.
//  - weg:     Rechenweg der Karte: dieselben Zeilen und derselbe Endbetrag wie Rechenweg.fuer und die Karte; Quellen nur gesetze-im-internet.de; Druckblatt mit denselben Beträgen, ohne Namen.
//  - wenn:    Jede Änderung: höchstens zwei Zusatzfragen, Ergebnis wie Mehrarbeit.wasWaereWenn, Angaben im Fall und Speicher unverändert; keine Rohschlüssel; unsicher nie als fester Betrag.
//  - wechsel: Fallwechsel: nichts vom vorigen Fall sichtbar.
// Aufruf: node test/test-rechenweg-dom.js (vorher UMFANG=start node scripts/build.js)
'use strict';
const K = require('./kette-hilfe.js'), TL = require('./profi-testlizenz.js'), R = require('../src/rules.js'), M = require('../src/mehrarbeit.js'), RW = require('../src/rechenweg.js');
const { ck, ende } = K.pruefer('rechenweg-app');
const S = { adults: 1, kids: 1, kidsU6: 0, kids14: 0, kidsAlter: true, young: 0, art1: 'lohn', ek1Art: 'lohn', ek1Brutto: 1500, ek1Netto: 1200, brutto: 1500, netto: 1200, miete: 700, mietstufe: '4', vermoegen: 0, gebJahr: 1990, unterhalt: 300, bezug: {}, plz: '' };
const auf = async (s, d) => { d.open = true; d.dispatchEvent(new s.w.Event('toggle')); await K.bis(() => d.querySelector('.rw').firstChild, 4000); return d.querySelector('.rw'); };
const kaesten = (s) => s.d.querySelectorAll('.rw-auf, .rw').length, tx = (e) => (e ? e.textContent.replace(/\u00a0/g, ' ').replace(/\s+/g, ' ') : '');
const setze = (s, k, v) => { const e = s.d.querySelector('#rw-wenn [data-feld="' + k + '"]'); if (!e) throw new Error('Feld fehlt: ' + k); e.value = v; K.fire(s, e, e.tagName === 'SELECT' ? 'change' : 'input'); };
const erg = (s) => s.d.querySelector('#rw-wenn .rw-ausgabe');
async function berater(modus) {
  const LIZ = await TL.testLizenzen(), s = K.seite({ 'lotse.ack': '1', 'lotse-lang': 'de' }, { fassung: 'start', html: LIZ.html(K.roh('start')) }); await K.warte(80); await TL.lizenzEinlesen(s.w, LIZ.gueltig);
  K.nav(s, 'einst'); if (modus !== false && s.$('beratungBtn').getAttribute('aria-checked') !== 'true') s.$('beratungBtn').click(); await K.warte(30); return s;
}
const fall = async (s, o) => { s.w.__solo.set(Object.assign({}, S, o)); await K.warte(20); };
(async () => {
  // ---------- sicht ----------
  { const s = K.seite({ 'lotse.ack': '1', 'lotse-lang': 'de' }, { fassung: 'start' }); await K.warte(80); await fall(s); ck('sicht: ohne Lizenz nichts im DOM', kaesten(s) === 0 && !!s.$('c-wohngeld'));
    await new Promise((r) => s.w.AntragswegApp.laden(r)); const b = s.d.createElement('div'); s.d.body.appendChild(b); const e = { out: R.evaluate(S), angaben: S };
    ck('sicht: ohne Lizenz auch direkt nichts', !!s.w.RechenwegApp && ['zeige', 'rechenweg', 'wasWenn'].every((f) => s.w.RechenwegApp[f](b, e, 'wohngeld') === false && !b.textContent)); s.w.RechenwegKarten.setzen(s.$('cards')); ck('sicht: ohne Lizenz setzt der Einstieg nichts', kaesten(s) === 1);
    const sf = s.$('suFeld') || s.d.querySelector('#v-start input[type="search"], #v-start input'); if (sf) { for (const q of ['Rechenweg', 'Was wäre wenn', 'gerechnet']) { sf.value = q; K.fire(s, sf, 'input'); await K.warte(250); ck('sicht: ohne Lizenz kein Suchtreffer: ' + q, !/So haben wir gerechnet|Was wäre, wenn/.test(K.sichtbar(s.$('app')))); } } else ck('sicht: Suchfeld gefunden', false); s.w.close(); }
  { const s = await berater(false); await fall(s); ck('sicht: Lizenz ohne Beratungsmodus: nichts', kaesten(s) === 0); s.w.close(); }

  const s = await berater(); await fall(s); const sofort = s.d.querySelectorAll('.rw-auf').length;
  ck('sicht: Beratungsmodus: Kästen da, Inhalt erst beim Aufklappen', sofort >= 3 && !!s.$('rw-wenn') && ![...s.d.querySelectorAll('.rw')].some((x) => x.firstChild), sofort);
  // ---------- weg ----------
  const regeln = s.w.eval('Rules'), out = regeln.evaluate(S);
  for (const id of ['wohngeld', 'kiz']) {
    const k = s.$('rw-' + id), b = await auf(s, k), soll = RW.fuer(R.evaluate(S), id), z = [...b.querySelectorAll('.rw-tab')];
    ck('weg: ' + id + ': jede Seite eine Tabelle, alle Zeilen da', z.length === soll.seiten.length && z.every((t, i) => t.querySelectorAll('tbody tr:not(.rw-block)').length === soll.seiten[i].zeilen.length), z.length);
    const cent = (x) => Math.abs(x).toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
    ck('weg: ' + id + ': Beträge wie im Rechenteil, Abzüge mit Minus', z.every((t, i) => [...t.querySelectorAll('tbody tr:not(.rw-block)')].every((r, j) => { const y = soll.seiten[i].zeilen[j], w = tx(r.querySelector('.rw-z')); return w.endsWith(cent(y.betrag)) && /^−/.test(w) === (y.art === 'abzug' || y.betrag < 0); })));
    ck('weg: ' + id + ': Endbetrag steht auf der Karte', soll.seiten.every((x) => tx(s.$('c-' + id)).includes(Math.round(x.angezeigt).toLocaleString('de-DE'))));
    ck('weg: ' + id + ': Quellen amtlich, neues Fenster', [...b.querySelectorAll('a')].length > 0 && [...b.querySelectorAll('a')].every((a) => /^https:\/\/www\.gesetze-im-internet\.de\//.test(a.href) && a.target === '_blank' && /noopener/.test(a.rel)));
    ck('weg: ' + id + ': keine Rohschlüssel', !/\b(rw|ww|erg|seite|block|st|tab|art|f)\.[a-z]/.test(b.textContent) && !/\{\w+\}/.test(b.textContent), (b.textContent.match(/\b(rw|ww|erg|seite|block)\.[a-zA-Z]+/) || [])[0]);
  }
  { let blatt = null; const pr = s.w.print; s.w.print = () => { s.aus.druck++; blatt = s.$('druckBrief').cloneNode(true); }; s.$('rw-wohngeld').querySelector('.rw-druck').click(); s.w.print = pr; const soll = RW.fuer(R.evaluate(S), 'wohngeld');
    ck('weg: Druckfassung: alle Zeilen, Hinweis Schätzung', s.aus.druck === 1 && !!blatt && blatt.querySelectorAll('dl > div').length === soll.seiten.reduce((a, x) => a + x.zeilen.length, 0) && /Schätzung/.test(blatt.textContent) && /Wohngeld/.test(blatt.querySelector('h3').textContent), blatt && blatt.querySelectorAll('dl > div').length); }
  await fall(s, { miete: 650 }); await K.bis(() => s.$('rw-wohngeld').querySelector('.rw').firstChild);
  ck('weg: Angabe geändert: offener Rechenweg bleibt offen und rechnet neu', s.$('rw-wohngeld').open && tx(s.$('rw-wohngeld')).includes('650,00 €') && !tx(s.$('rw-wohngeld')).includes('700,00 €')); await fall(s);
  // ---------- wenn ----------
  await auf(s, s.$('rw-wenn')); const vorher = JSON.stringify(s.w.__solo.state ? s.w.__solo.state() : null), mem = JSON.stringify(s.mem);
  const SCHLECHT = (r) => { const b = Math.ceil(-r.bleibtNachMieteVon - 0.005).toLocaleString('de-DE') + ' € weniger.'; return r.leist.vorher.ids.length + r.leist.vorher.offen.length ? 'Im ungünstigsten Fall, wenn du heute Hilfen bekommst und danach nicht mehr alle bewilligt werden: bis zu ' + b : 'Im ungünstigsten Fall hast du bis zu ' + b; };
  const FAELLE = [['miete', [['miete', '800']], { miete: 800 }], ['partnerEin', [['wer', 'neu'], ['lohnP', '2200']], { person: 'partnerEin', partner: { wer: 'neu', art: 'lohn', brutto: 2200 } }], ['kindEin', [['alter', '8']], { person: 'kindEin', alter: 8 }],
    ['kindEin', [['alter', '19'], ['ausb', 'weiss']], { person: 'kindEin', alter: 19 }], ['kindEin', [['alter', '19'], ['ausb', 'ja']], { person: 'kindEin', alter: 19, ausbildung: true }], ['kindAus', [['alter', '8']], { person: 'kindAus', alter: 8 }], ['baby', [], { person: 'kindEin', alter: 0 }],
    ['lohn', [['lohn', '1700']], { lohn: 200 }], ['lohn', [['lohn', '0']], { lohn: -1500 }], ['unterhalt', [], { unterhalt: 0 }]];
  for (const [art, felder, a] of FAELLE) {
    setze(s, 'art', art); let zuFrueh = false; felder.forEach(([k, v], i) => { if (tx(erg(s))) zuFrueh = true; setze(s, k, v); if (i > 1) zuFrueh = true; });
    const r = M.wasWaereWenn(S, a, R), e = tx(erg(s)), n = 'wenn: ' + art + ' ' + felder.map((x) => x[1]).join(' '), dd = [...erg(s).querySelectorAll('.rw-erg dd')].map(tx);
    ck(n + ': höchstens zwei Zusatzfragen, Ergebnis erst mit allen Antworten', s.d.querySelectorAll('#rw-wenn [data-feld]').length <= 3 && !zuFrueh && !!e, [zuFrueh, e]);
    const reihe = [...erg(s).children].map((x) => (x.tagName === 'UL' ? 'hinweise' : x.classList.contains('rw-vgl') ? 'tabelle' : x.classList.contains('rw-erg') ? 'ergebnis' : '')).filter(Boolean); ck(n + ': Reihenfolge Ergebnis, Bitte beachten, Tabelle', reihe.join() === ['ergebnis', 'hinweise', 'tabelle'].filter((x) => reihe.includes(x)).join(), reihe);
    const wort = (x) => { x = Math.round(x); return x > 0 ? x.toLocaleString('de-DE') + ' € mehr' : x < 0 ? (-x).toLocaleString('de-DE') + ' € weniger' : 'gleich viel'; };
    if (r.bleibt !== null) ck(n + ': fester Betrag wie im Rechenteil', (dd.includes(wort(r.bleibt)) || dd.includes('Vor Abzug der Miete: ' + wort(r.bleibt))) && (r.bleibt === r.bleibtNachMiete || dd[0] === wort(r.bleibtNachMiete)), [dd, r.bleibt]);
    else if (r.pfade && r.pfade.length) ck(n + ': benannte Wege, keine Riesenspanne', dd.length === r.pfade.length && dd.length <= 3 && dd.every((x) => /^(etwa |gleich viel|nicht genau berechenbar)/.test(x)) && !/voraussichtlich zwischen/.test(e) && new RegExp('Geld im Monat ' + (r.bleibtVon === r.bleibtNachMieteVon ? 'insgesamt' : 'nach Abzug der Miete') + ':').test(e) && (!(r.bleibtNachMieteVon < 0) || e.includes(SCHLECHT(r))) && !/\b(ihr|euch|eure?)\b/.test(e) && [...new Set(r.pfade.flatMap((p) => p.vor.concat(p.nach)))].every((id) => [...erg(s).querySelectorAll('.rw-vgl tbody th')].some((h) => tx(h) === R.NAMES[id])), [dd, r.pfade]);
    else ck(n + ': unsicher nie als fester Betrag', dd.every((x) => /voraussichtlich/.test(x)) && (r.bleibtVon === null ? /Eine Summe können wir hier nicht nennen/.test(e) && !dd.length : dd.length > 0), [dd, r.bleibtVon]);
    ck(n + ': alle Hinweise da, keine Rohschlüssel', r.hinweise.every((h) => e.includes(M.WW_TEXTE[h].replace(/\u00a0/g, ' '))) && !/\b(rw|ww|erg|st|tab|art|f)\.[a-z]/.test(e) && !/\{\w+\}/.test(e), e);
  }
  { setze(s, 'art', 'kindEin'); setze(s, 'alter', '30'); ck('wenn: Alter 30: klarer Satz, keine Zahl', /passt nicht/.test(tx(erg(s)))); setze(s, 'art', 'kindAus'); setze(s, 'alter', '2'); ck('wenn: Kind, das es nicht gibt: klarer Satz', /steht nicht im Fall/.test(tx(erg(s))));
    setze(s, 'art', 'miete'); setze(s, 'miete', 'abc'); ck('wenn: keine Zahl: klarer Satz', /passt nicht/.test(tx(erg(s)))); setze(s, 'miete', ''); ck('wenn: leeres Feld: kein altes Ergebnis', !tx(erg(s)));
    setze(s, 'art', 'kindEin'); setze(s, 'alter', '19'); setze(s, 'alter', '9'); ck('wenn: Alter wieder unter 18: Frage zur Ausbildung weg', !s.d.querySelector('#rw-wenn [data-feld="ausb"]') && !!tx(erg(s))); }
  ck('wenn: Angaben im Fall und Speicher unverändert', vorher === JSON.stringify(s.w.__solo.state ? s.w.__solo.state() : null) && mem === JSON.stringify(s.mem) && !/übernehmen/i.test(tx(s.$('rw-wenn'))));
  // zwei Fälle, Miete beim Amt und keine Summe
  await fall(s, { kids: 0, unterhalt: '', art1: 'ohne', ek1Art: 'ohne', ek1Brutto: '', ek1Netto: '', brutto: '', netto: '', miete: 300, mietstufe: '3', gebJahr: 2002, wohnform: 'eltern' }); await K.bis(() => s.d.querySelector('#rw-wenn [data-feld="art"]')); setze(s, 'art', 'miete'); setze(s, 'miete', '250');
  ck('wenn: nur möglich: zwei Fälle und Satz zur Ablehnung', erg(s).querySelectorAll('.rw-erg > div').length === 2 && /Mit Grundsicherungsgeld ?gleich viel/.test(tx(erg(s))) && /Wenn du heute und danach keine dieser Hilfen bekommst ?etwa 50 € mehr/.test(tx(erg(s))), tx(erg(s)));
  await fall(s, { kids: 0, unterhalt: '', art1: 'ohne', ek1Art: 'ohne', ek1Brutto: '', ek1Netto: '', brutto: '', netto: '', miete: 500, mietstufe: '3' }); await K.bis(() => s.d.querySelector('#rw-wenn [data-feld="art"]')); setze(s, 'art', 'miete'); setze(s, 'miete', '700');
  ck('wenn: Miete steigt beim Amt: ein Weg nach der Miete, Kürzung genannt, Hinweis Zusage', /^Geld im Monat nach Abzug der Miete: ?Mit Grundsicherungsgeld ?gleich viel/.test(tx(erg(s))) && /Erkennt das Amt die Miete nicht ganz an, hast du beim Grundsicherungsgeld zusätzlich bis zu 200 € weniger/.test(tx(erg(s))) && /Hol dir vor einem Umzug die Zusage/.test(tx(erg(s))), tx(erg(s)));
  // Zelle wie auf der Karte: ein Betrag, Spanne, „bis zu“, „mindestens“, jeweils sicher und nur möglich
  { const Z = (stand, lo, hi) => tx({ textContent: s.w.RechenwegApp.zelle({ id: 'wohngeld', vorher: { stand, lo, hi } }, 'vorher', { enthalten: [] }) });
    ck('wenn: Zelle für alle vier Arten', JSON.stringify([Z('ja', 100, 100), Z('ja', 100, 150), Z('ja', null, 100), Z('ja', 100, null), Z('ja', null, null), Z('vielleicht', 100, 100), Z('vielleicht', 100, 150), Z('vielleicht', null, 100), Z('vielleicht', 100, null)]) === JSON.stringify(['100 €', '100 € bis 150 €', 'bis zu 100 €', 'mindestens 100 €', 'ja, Betrag offen', 'möglich, 100 €', 'möglich, 100 € bis 150 €', 'möglich, bis zu 100 €', 'möglich, mindestens 100 €']));
    const fsn = require('fs'), D = require('path').join(__dirname, 'fallbibliothek'), arten = {}, falsch = []; fsn.readdirSync(D).filter((f) => /^faelle.*\.json$/.test(f)).forEach((f) => JSON.parse(fsn.readFileSync(D + '/' + f, 'utf8')).faelle.forEach((x) => { if (!x.eingaben) return; const i = Object.assign({ heute: x.rechentag || 2026.95 }, x.eingaben), r = M.wasWaereWenn(i, { miete: (Number(i.miete) || 0) + 50 }, R), o = R.evaluate(Object.assign({}, i, { bezug: {} }));
      ['wohngeld', 'kiz', 'ggeld', 'gsa', 'hlu'].forEach((id) => { const k = o.results.find((y) => y.id === id), y = r.je.find((q) => q.id === id), t = k.tx.find((q) => /^schaetz\./.test(q[0])); if (!t || !/^(ja|vielleicht)$/.test(y.vorher.stand)) return; arten[t[0]] = 1; const c = tx({ textContent: s.w.RechenwegApp.zelle(y, 'vorher', { enthalten: [] }) }); if (/bis zu/.test(c) !== (t[0] === 'schaetz.bis') || /mindestens/.test(c) !== (t[0] === 'schaetz.mind')) falsch.push([x.id, id, t[0], c]); }); }));
    ck('wenn: Zelle sagt dasselbe wie die Karte (Fallbibliothek)', !falsch.length && Object.keys(arten).length >= 3, [falsch.slice(0, 3), arten]); }
  // Nur was neu zählt, braucht einen Antrag; was wegfällt, steht als solches da
  await fall(s, { ek1Brutto: 2000, ek1Netto: 1500, brutto: 2000, netto: 1500, miete: 680 }); await K.bis(() => s.d.querySelector('#rw-wenn [data-feld="art"]')); setze(s, 'art', 'lohn'); setze(s, 'lohn', '0'); ck('wenn: Grundsicherungsgeld neu dazu: nur dafür ein Antrag, Wohngeld fällt weg', /neu dazu: Grundsicherungsgeld\. Dafür ist ein Antrag nötig/.test(tx(erg(s))) && /Fällt voraussichtlich weg: [^.]*Wohngeld/.test(tx(erg(s))) && !/ statt Wohngeld\. Dafür/.test(tx(erg(s))), tx(erg(s)));
  { const V = { unterhalt: '', ek1Brutto: 2400, ek1Netto: 1721.82, brutto: 2400, netto: 1721.82, miete: 680 }; await fall(s, V); await K.bis(() => s.d.querySelector('#rw-wenn [data-feld="art"]')); setze(s, 'art', 'lohn'); setze(s, 'lohn', '3200'); const r = M.wasWaereWenn(Object.assign({}, S, V), { lohn: 800 }, R), neu = r.leist.nachher.ids.filter((x) => !r.leist.vorher.ids.includes(x)); ck('wenn: fällt nur etwas weg: kein neuer Antrag', !neu.length && r.leist.vorher.ids.length > r.leist.nachher.ids.length && !/Antrag nötig/.test(tx(erg(s))) && /Fällt voraussichtlich weg: Wohngeld\./.test(tx(erg(s))), [r.leist.vorher.ids, r.leist.nachher.ids, tx(erg(s))]); }
  // Schritt für Schritt „Nein“ bei „Ist jemand in Ausbildung oder Studium?“ und ein Kind ab 18: Kindergeld offen
  { const x = await berater(); x.w.Schritte.wegLaden('schritt'); await fall(x, { young: 1 }); x.w.Schritte.laden({ pos: 'ergebnis', ja: ['ausbildung'] }); await fall(x, { young: 1, miete: 710 }); await auf(x, x.$('rw-wenn')); setze(x, 'art', 'lohn'); setze(x, 'lohn', '1600'); const da = x.w.Schritte.weg() === 'schritt' && x.w.Schritte.stand().ja.includes('ausbildung');
    ck('wenn: ausdrückliches „Nein“ zur Ausbildung: Hinweis zum Kindergeld ab 18', da && tx(erg(x)).includes(M.WW_TEXTE['ww.kindAb18']), [da, tx(erg(x))]); x.w.close(); }
  ck('sicht: Ausdruck des Ergebnisses ohne Rechenweg', /@media print \{ \.rw-auf \{ display: none !important; \} \}/.test(K.roh('start')));
  // zeige() für den Arbeitsplatz
  { const b = s.d.createElement('div'); s.d.body.appendChild(b); ck('weg: zeige(): Auswahl der Leistung, Rechenweg und „Was wäre, wenn?“', s.w.RechenwegApp.zeige(b, { out: regeln.evaluate(S), angaben: S }) === true && b.querySelectorAll('.rw-teil').length === 2 && b.querySelectorAll('select')[0].options.length >= 2 && !!b.querySelector('.rw-tab')); b.remove(); }
  // Ungünstigster Fall: mit Bedingung, wenn heute eine Hilfe da ist; ohne Grenze offen gesagt statt weggelassen
  for (const [was, x, art, felder, a] of [['Grenze da', { ...S }, 'lohn', [['lohn', '0']], { lohn: -1500 }], ['Grenze fehlt', { adults: 1, kids: 0, kidsU6: 0, kids14: 0, kidsAlter: true, young: 0, mietstufe: '3', vermoegen: 0, bezug: {}, heute: 2026.95, wohnart: 'eigentum', gebJahr: 1950, miete: 0, brutto: 0, art1: 'ohne' }, 'baby', [], { person: 'kindEin', alter: 0 }]]) {
    const r = M.wasWaereWenn(x, a, R), b = s.d.createElement('div'); s.d.body.appendChild(b); s.w.RechenwegApp.wasWenn(b, { out: regeln.evaluate(x), angaben: x }); for (const [k, v] of [['art', art], ...felder]) { const f = b.querySelector('[data-feld="' + k + '"]'); f.value = v; K.fire(s, f, f.tagName === 'SELECT' ? 'change' : 'input'); }
    const e = tx(b.querySelector('.rw-ausgabe')), offen = 'Wie viel im ungünstigsten Fall fehlt, lässt sich hier nicht sagen. Fällt eine Hilfe weg, die du heute bekommst, fehlt ihr ganzer Betrag.', heute = r.leist.vorher.ids.length + r.leist.vorher.offen.length > 0;
    ck('wenn: ungünstigster Fall, ' + was, !!(r.pfade && r.pfade.length) && heute && (was === 'Grenze fehlt' ? r.bleibtNachMieteVon === null && e.includes(offen) && !/bis zu [\d.]+ € weniger\./.test(e) : r.bleibtNachMieteVon < 0 && e.includes(SCHLECHT(r)) && !e.includes(offen)), [e, r.bleibtNachMieteVon]); b.remove();
  }
  ck('wenn: ohne Ergebnis kein Fehler', out.results.length > 10 && !s.errors.length, s.errors);
  // ---------- wechsel ----------
  { const x = await berater(); await fall(x); await auf(x, x.$('rw-wohngeld')); await auf(x, x.$('rw-wenn')); setze(x, 'art', 'miete'); setze(x, 'miete', '987'); await K.warte(700); K.nav(x, 'ordner'); await K.warte(30); K.anlegen(x, 'Zweiter Fall'); await K.warte(200);
    ck('wechsel: neuer Fall: nichts vom vorigen', kaesten(x) === 0 && !/987/.test(K.sichtbar(x.$('app'))), kaesten(x)); await fall(x, { miete: 610 }); await K.warte(60);
    ck('wechsel: im neuen Fall alles zugeklappt und leer', x.d.querySelectorAll('.rw-auf').length >= 3 && ![...x.d.querySelectorAll('.rw-auf')].some((k) => k.open || k.querySelector('.rw').firstChild)); x.w.close(); }
  // ---------- sicht: Wechsel der Ansicht ----------
  await fall(s); await auf(s, s.$('rw-wohngeld')); s.$('rsAnBtn').click(); await K.warte(60); ck('sicht: Ansicht für Ratsuchende: nichts davon im DOM', kaesten(s) === 0, kaesten(s)); s.w.close();
  { const x = await berater(); await fall(x); await auf(x, x.$('rw-wohngeld')); x.w.SoloProfi.entfernen(); await K.warte(60); ck('sicht: Lizenz entfernt: nichts davon im DOM', kaesten(x) === 0, kaesten(x)); x.w.close(); }
  { const x = await berater(); await fall(x); await auf(x, x.$('rw-wohngeld')); K.nav(x, 'einst'); x.$('beratungBtn').click(); await K.warte(60); ck('sicht: Beratungsmodus aus: nichts davon im DOM', kaesten(x) === 0, kaesten(x)); x.w.close(); }
  ende();
})().catch((e) => { console.log('FAIL [rechenweg-app] Abbruch', e.stack); process.exit(1); });
