// Eingaben aus „Brief prüfen“ im Fall, Schritt 2 [pruefung-fall2] (Fahrplan Paket 3, 21.12.2026; Risiko hoch: Gesundheitsdaten, Fristen, Weitergabe).
// Pflege-Gutachten und Nebenkosten bleiben im Fall; Weitergabe nur mit eigenem Haken [wg-pruefung]; K1 bis K5 aus der Prüfung von PR #416.
// Fehlerarten: „Daten verloren beim Wechsel“, „Daten anderer Vorgänge/Personen sichtbar“, „ungeprüfter Wert gilt als bestätigt“, „Weitergabe enthält mehr
// als gewählt“, „erfundener Grund nach dem Laden“. Auftrag an den Test: „Finde Fehler“.
// Aufruf: UMFANG=start node scripts/build.js && node test/test-kette-pruefung-fall2.js
'use strict';
const fs = require('fs'), path = require('path');
const K = require('./kette-hilfe.js'), T = require('./profi-testlizenz.js'), W = require('../src/weitergabe.js'), V = require('../src/vorgaenge.js');
global.Pflege = require('../erweiterungen/pflege.js'); global.PflegeFragen = require('../erweiterungen/pflege-fragen.js');
const PA = require('../erweiterungen/pflege-assistent.js');
const I18N = require('../dist/i18n.js'), DE = I18N.de;
const { ck, ende } = K.pruefer('pruefung-fall2');
const J = JSON.stringify, txt = (e) => (e ? e.textContent.replace(/\s+/g, ' ').trim() : '');
const UHR = new Date('2026-11-25T10:00:00').getTime();
const zeit = '<script>(function(){var D=window.Date;window.__UHR=' + UHR + ';class N extends D{constructor(){if(arguments.length)super(...arguments);else super(window.__UHR);}static now(){return window.__UHR;}}window.Date=N;})()</script>';
const PK = fs.readFileSync(path.join(__dirname, 'erweiterungen/muster/feste/pk-bescheid-gutachten-kette.txt'), 'utf8').replace('oder über Sonde', 'oder über Sonde entfällt').replace(/\{BRIEFDATUM\}/g, '16.11.2026');
let LIZ = null;

// Eigene Einschätzung, wie die App sie speichert (lotse.pflegecheck): bei 1.5 und 4.1 bis 4.6 mehr Hilfe als im Gutachten
const antworten = () => { const a = PA.neu(); a.alterJahre = '80'; a.vor = { 1: true, 2: false, 3: false, 4: true, 5: false, 6: false }; a.stufen = Object.assign({}, a.stufen, { '1.5': 3, '4.1': 3, '4.2': 3, '4.3': 3, '4.4': 3, '4.5': 3, '4.6': 3 }); return a; };
const fall = (dat) => { const v0 = V.neu('Fall A', {}, UHR); return Object.assign({ 'lotse.ack': '1', 'lotse.vorgaenge': J({ v: 1, tage: 0, zuletzt: 0, klar: { aktiv: v0.id, liste: [v0] } }) }, dat); };

async function app(profi, mem) {
  let html = K.roh('start');
  if (profi) { LIZ = LIZ || await T.testLizenzen(); html = LIZ.html(html); }
  const s = K.seite(mem || { 'lotse.ack': '1' }, { html: zeit + html }); await K.warte(150);
  const k = (id) => s.$(id).dispatchEvent(new s.w.MouseEvent('click', { bubbles: true, cancelable: true }));
  if (profi && !(s.w.SoloBeratung && s.w.SoloBeratung.an())) {
    if (!s.w.Profi || !s.w.Profi.aktiv()) await T.lizenzEinlesen(s.w, LIZ.gueltig);
    await K.bis(() => s.$('beratungBtn')); if (!s.w.SoloBeratung.an()) k('beratungBtn'); await K.warte(30);
  }
  const A = { s, k, mem: s.mem,
    async kachel(id) { k('goBriefe'); k('brief-' + id); await K.warte(60); },
    async lies(t) { if (s.$('elPasteBox').hidden) k('elPaste'); s.$('elText').value = t; k('elLesen'); await K.bis(() => s.$('elJa') && !s.$('elJa').closest('[hidden]'), 3000); k('elJa'); await K.warte(100); },
    tipp(id, v) { const el = s.$(id); if (el.type === 'checkbox' || el.type === 'radio') el.checked = v; else el.value = v; K.fire(s, el, 'input'); K.fire(s, el, 'change'); },
    id: (name) => (s.w.__solo.vgListe().find((v) => v.name === name) || {}).id,
    async oeffne(name) { s.w.__solo.vgOeffnen(A.id(name)); await K.warte(60); },
    async neu(name) { s.w.__solo.vgAnlegen(name); await K.warte(60); },
    pf: () => J([...s.$('p-pflege').querySelectorAll('input, select')].filter((e) => /^pf-/.test(e.id) && e.type !== 'file').map((e) => [e.id, e.type === 'checkbox' || e.type === 'radio' ? e.checked : e.value])),
    karten: () => J([...s.$('pf-wid-liste').children].map((z) => [z.dataset.id, z.querySelector('.pw-mit').checked, z.querySelector('textarea').value, [...z.querySelectorAll('select')].map((x) => x.value), txt(z.querySelector('.pw-ist')), txt(z.querySelector('.pw-soll'))])),
    brief() { k('pf-wid-mach'); return s.$('pf-wid-text').value; },
    nk: () => J([...s.$('p-nk').querySelectorAll('input, select')].filter((e) => e.type !== 'file').map((e) => (e.type === 'checkbox' ? e.checked : e.value)))
  };
  return A;
}
const bestaetigen = (A) => { const s = A.s, ok = s.d.querySelector('#elErg .pp-datum-ok'); if (ok) ok.click(); if (s.$('pf-erk-ok') && !s.$('pf-erk-unten').hidden) A.k('pf-erk-ok'); if (s.$('pf-m5-ok')) A.k('pf-m5-ok'); };
const abbild = (A) => { try { return JSON.parse(A.mem['lotse.pruefung']); } catch (e) { return null; } };

(async () => {
  // ---------- 1. Pflege: Bescheid mit Gutachten → Karten → anderer Fall → zurück ----------
  const A = await app(true, fall({ 'lotse.pflegecheck': J({ antworten: antworten(), schaetzung: null }) })), { s } = A;
  await A.kachel('pk'); await A.lies(PK); await K.warte(60);
  const offen = { gelb: s.$('p-pflege').querySelectorAll('.pp-erkannt:not([id^="pp-mf"])').length, pf: A.pf() };
  ck('Vorbedingung: Gutachten gelesen, Werte noch nicht bestätigt, Ergebnis gesperrt', offen.gelb > 10 && !s.$('pf-erk-unten').hidden && /erkannten Werte prüfen/.test(txt(s.$('pf-erg'))), [offen.gelb, txt(s.$('pf-erg')).slice(0, 200)]);
  await A.neu('Fall B'); await A.kachel('pk');
  ck('[pruefung-fall2] Pflege: neuer Fall leer (Felder, Karten, Kopf, Schreiben)', [...s.$('p-pflege').querySelectorAll('#pf-form2 select, #pf-form2 input, #pf-kasse, #pf-vnr, #pf-datum')].every((e) => e.type === 'checkbox' ? !e.checked : e.value === '' || e.id === 'pf-5.16') && !s.$('pf-wid-liste').children.length && !A.mem['lotse.pruefung']);
  await A.oeffne('Fall A'); await A.kachel('pk');
  ck('[pruefung-fall2] Pflege: unbestätigt bleibt unbestätigt (gleich viele gelbe Felder, Ergebnis gesperrt)', s.$('p-pflege').querySelectorAll('.pp-erkannt:not([id^="pp-mf"])').length === offen.gelb && !s.$('pf-erk-unten').hidden && /erkannten Werte prüfen/.test(txt(s.$('pf-erg'))) && A.pf() === offen.pf, [s.$('p-pflege').querySelectorAll('.pp-erkannt:not([id^="pp-mf"])').length, offen.gelb]);
  ck('[pruefung-fall2] Pflege: gesperrt auch im Schreiben', (A.k('pf-wid-mach'), s.$('pf-wid-text').hidden));
  bestaetigen(A); await K.warte(60);
  const karte = s.$('pf-wid-liste').querySelector('[data-id="4.1"]');
  ck('Vorbedingung: Vergleich mit der eigenen Einschätzung, Karten da', !!karte && /Ergebnis/.test(txt(s.$('pf-erg'))), txt(s.$('pf-ab-info')).slice(0, 300));
  karte.querySelector('textarea').value = 'Schafft das Waschen nur mit Hilfe.'; K.fire(s, karte.querySelector('textarea'), 'input');
  A.k('pf-wid-plus'); const eigen = s.$('pf-wid-liste').lastElementChild; { const sel = eigen.querySelectorAll('select'); sel[0].value = '1.1'; K.fire(s, sel[0], 'change'); sel[1].value = '3'; K.fire(s, sel[1], 'change'); eigen.querySelector('textarea').value = 'Selbst ergänzt.'; K.fire(s, eigen.querySelector('textarea'), 'input'); }
  const ab = s.$('pf-wid-liste').querySelector('[data-id="4.2"] .pw-mit'); if (ab) { ab.checked = false; K.fire(s, ab, 'change'); }
  A.tipp('pf-wer-v', true); A.tipp('pf-gepflegt', 'Erna Beispiel'); K.fire(s, s.$('pf-form2'), 'input'); await K.warte(60);
  const v1 = { pf: A.pf(), karten: A.karten(), erg: txt(s.$('pf-erg')), brief: A.brief(), frist: txt(s.$('pf-frist')) }; await K.warte(60);
  ck('Vorbedingung: Schreiben mit Alltagstext, eigener Karte und Vertretung', /Schafft das Waschen/.test(v1.brief) && /Selbst ergänzt/.test(v1.brief) && /Erna Beispiel/.test(v1.brief), v1.brief.slice(0, 600));
  ck('[pruefung-fall2] Pflege: Abbild ohne Gutachten-Text und ohne Schreiben', !!abbild(A) && !!abbild(A).pf && !/Sehr geehrte|Rechtsbehelfsbelehrung|Mit freundlichen/.test(A.mem['lotse.pruefung']));
  await A.oeffne('Fall B'); await A.oeffne('Fall A'); await A.kachel('pk');
  const gleich = (X, was) => { ck(`[pruefung-fall2] Pflege ${was}: Felder`, X.pf() === v1.pf); ck(`[pruefung-fall2] Pflege ${was}: Karten (Text, Haken, Auswahl)`, X.karten() === v1.karten, [X.karten(), v1.karten]);
    ck(`[pruefung-fall2] Pflege ${was}: gleiches Ergebnis`, txt(X.s.$('pf-erg')) === v1.erg, [txt(X.s.$('pf-erg')).slice(0, 300), v1.erg.slice(0, 300)]); ck(`[pruefung-fall2] Pflege ${was}: gleiches Schreiben, gleiche Frist`, X.s.$('pf-wid-text').hidden && X.brief() === v1.brief && txt(X.s.$('pf-frist')) === v1.frist, X.s.$('pf-wid-text').value.slice(0, 400)); };
  gleich(A, 'nach dem Wechsel');
  ck('keine Skriptfehler (Pflege)', !s.errors.length, s.errors.slice(0, 2));
  s.w.__solo.speichern(); await K.warte(60);
  const mem2 = Object.assign({}, A.mem), pfAbbild = A.mem['lotse.pruefung']; s.w.close();
  const A2 = await app(true, mem2); await A2.kachel('pk'); gleich(A2, 'nach dem Neustart');

  // ---------- 2. Pflege: Brief einer anderen Person bleibt nach dem Laden fremd ----------
  const FREMD = PK.replace(/(Versichertennummer:?\s*)[A-Z]?\d+/i, '$1X999888777');
  ck('Vorbedingung: zweiter Brief mit anderer Nummer', FREMD !== PK);
  await A2.lies(FREMD); await K.warte(60);
  ck('Vorbedingung: Hinweis „andere Person“', !!A2.s.$('pf-fremd') && !A2.s.$('pf-gepflegt').value);
  await A2.oeffne('Fall B'); ck('[pruefung-fall2] anderer Fall ohne Hinweis „andere Person“', !A2.s.$('pf-fremd'));
  await A2.oeffne('Fall A'); await A2.kachel('pk'); bestaetigen(A2); await K.warte(60);
  ck('[pruefung-fall2] Pflege: Brief bleibt fremd, eigene Einschätzung wird nicht verglichen (kein erfundener Grund)', !!A2.s.$('pf-fremd') && !A2.s.$('pf-eigen-oben').textContent && !/Deine Einschätzung/.test(txt(A2.s.$('pf-ab-info'))), txt(A2.s.$('pf-ab-info')).slice(0, 200));
  { const d = { 'lotse.state': A2.mem['lotse.state'], 'lotse.pruefung': A2.mem['lotse.pruefung'] }; const x = W.pruefungAuszug(d['lotse.pruefung']);
    ck('[wg-pruefung] Brief einer anderen Person: nie im Auszug, weder Nummer noch Name', !x || (!JSON.parse(x).pf && !/999888777|Erna/.test(x)), x && x.slice(0, 200)); }
  A2.k('pf-fremd-aus'); await K.warte(60);
  ck('[pruefung-fall2] „Es ist dieselbe Person“ nach dem Laden: Name der Person zurück, Vergleich wieder da', A2.s.$('pf-gepflegt').value === 'Erna Beispiel' && /Deine Einschätzung/.test(txt(A2.s.$('pf-ab-info'))), [A2.s.$('pf-gepflegt').value, txt(A2.s.$('pf-ab-info')).slice(0, 200)]);
  ck('keine Skriptfehler (andere Person)', !A2.s.errors.length, A2.s.errors.slice(0, 2));

  // ---------- 2b. Karten [pf-karten] (Prüfung PR #421, Funde 1 bis 5 und 7): je Bewertung und Form unverändert; Texte zu einer anderen Person bleiben hier ----------
  { const KR = global.Pflege.KRITERIEN, SK = global.Pflege.SKALA, f = {}; KR.forEach((k) => { f['pf-' + k.id] = ['0']; });
    const karten = KR.flatMap((k) => [{ id: k.id, auto: true, eigen: '1', fest: true, w: '1', mit: true, t: 'auto ' + k.id }, { id: k.id, fest: true, w: '1', mit: false, t: 'fest ' + k.id }].concat(k.s === 'sonde' ? [] : [{ id: k.id, w: String(SK[k.s].kurz.length - 1), mit: true, t: 'eigen ' + k.id }]));
    const X = await app(true, fall({ 'lotse.pruefung': J({ v: 1, pf: { f, st: { pf: { karten } } } }) })); await X.kachel('pk');
    const bild = () => [...X.s.$('pf-wid-liste').children].map((z) => [z.dataset.id, z.querySelector('textarea').value, z.querySelector('.pw-mit').checked, [...z.querySelectorAll('select')].pop().value]);
    const soll = karten.map((k) => [k.id, k.t, k.mit, k.w]), falsch = soll.filter((x, i) => J(x) !== J(bild()[i]));
    ck('[pf-karten] jede Bewertung in jeder Form: gleiche Bewertung, gleicher Text, nichts verloren', bild().length === karten.length && !falsch.length, [bild().length, karten.length, falsch.slice(0, 3)]);
    ck('[pf-karten] Text zur Sonde (4.13) steht nie unter einer anderen Bewertung', bild().filter((x) => /4\.13$/.test(x[1])).every((x) => x[0] === '4.13'));
    await X.neu('Zwei'); await X.oeffne('Fall A'); await X.kachel('pk'); ck('[pf-karten] zweites Speichern und Laden: gleich', J(bild()) === J(soll)); ck('[pf-karten] keine Skriptfehler', !X.s.errors.length, X.s.errors.slice(0, 1)); X.s.w.close(); }
  { // eigener Brief → fremder Brief mit Text → eigener Brief: Der fremde Text bleibt ohne Haken da, geht aber nie mit
    const X = await app(true, fall({ 'lotse.pflegecheck': J({ antworten: antworten(), schaetzung: null }) })), S = X.s;
    const text = (id, t) => { let z = [...S.$('pf-wid-liste').children].find((q) => q.dataset.id === id && !q.querySelector('textarea').value); if (!z) { X.k('pf-wid-plus'); z = S.$('pf-wid-liste').lastElementChild; const q = z.querySelector('select'); q.value = id; K.fire(S, q, 'change'); } const a = z.querySelector('textarea'); a.value = t; K.fire(S, a, 'input'); };
    await X.kachel('pk'); await X.lies(PK); bestaetigen(X); await K.warte(40); text('4.1', 'Text eigene Person'); await K.warte(40);
    await X.lies(FREMD); bestaetigen(X); await K.warte(40); text('1.2', 'Text andere Person'); await K.warte(40);
    await X.lies(PK); bestaetigen(X); await K.warte(60);
    const aus = () => W.pruefungAuszug(X.mem['lotse.pruefung']) || '';
    ck('[pf-karten] Vorbedingung: beide Texte im Fall, eigener Brief offen', /Text andere Person/.test(X.mem['lotse.pruefung']) && /Text eigene Person/.test(X.mem['lotse.pruefung']) && !S.$('pf-fremd'));
    ck('[wg-pruefung] Text zu einer anderen Person geht nie mit, der eigene schon', !/andere Person/.test(aus()) && /Text eigene Person/.test(aus()), aus().slice(-600));
    const kB = () => [...S.$('pf-wid-liste').children].find((q) => /andere Person/.test(q.querySelector('textarea').value)).querySelector('.pw-mit'), hak = async (an) => { kB().checked = an; K.fire(S, kB(), 'change'); await K.warte(40); };
    ck('[pf-karten] Text zur anderen Person ohne Haken, nicht im Schreiben', !kB().checked && !/andere Person/.test(X.brief()));
    await hak(true); const mitH = /andere Person/.test(aus()); await hak(false);
    ck('[wg-pruefung] Haken gesetzt: Text gilt für diesen Brief; wieder entfernt: geht nicht mit', mitH && !/andere Person/.test(aus()));
    await X.neu('Zwei'); await X.oeffne('Fall A'); await X.kachel('pk'); ck('[wg-pruefung] ebenso nach dem Laden', !/andere Person/.test(aus()) && /Text eigene Person/.test(aus()) && /Text andere Person/.test(X.karten()));
    const o = JSON.parse(W.pruefungAuszug(X.mem['lotse.pruefung'], true)); ck('[wg-pruefung] ohne Pflege-Einschätzung: Alter daraus bleibt hier', !o.pf.f['pf-alter'] && !!JSON.parse(aus()).pf.f['pf-alter'], o.pf.f['pf-alter']);
    { // Nummer von Hand geleert, dann der eigene Brief: Person wechselt trotzdem, Haken fällt weg
      X.tipp('pf-alter', '77'); await K.warte(40); const p = JSON.parse(W.pruefungAuszug(X.mem['lotse.pruefung'], true)).pf; ck('[wg-pruefung] ohne Pflege-Einschätzung: geändertes Alter ohne den Wert daraus, keine ihrer Karten', p.f['pf-alter'][0] === '77' && !(p.f['pf-alter'][1] || {}).ausCheck && !p.st.pf.karten.some((q) => q.fest || q.typ || q.auto), p.st.pf.karten);
      await X.lies(FREMD); bestaetigen(X); await K.warte(40); await hak(true); X.tipp('pf-vnr', ''); await X.lies(PK); bestaetigen(X); await K.warte(60);
      ck('[pf-karten] Nummer geleert, eigener Brief: Text zur anderen Person ohne Haken, nicht im Schreiben, nicht im Auszug, Hinweis da', !kB().checked && !/andere Person/.test(X.brief()) && !/andere Person/.test(aus()) && /anderen Fall/.test(txt(S.$('pf-gegen'))), [kB().checked, txt(S.$('pf-gegen')).slice(0, 200)]); }
    ck('[pf-karten] keine Skriptfehler (zwei Personen)', !S.errors.length, S.errors.slice(0, 1)); S.w.close(); }
  { // Fund 7: gesperrtes Ergebnis, „Im Gutachten: …“ steht trotzdem auf der Karte
    const X = await app(true, fall({ 'lotse.pruefung': J({ v: 1, pf: { f: { 'pf-4.1': ['1', null, 1] }, st: { pf: { karten: [{ id: '4.1', w: '3', mit: true, t: 'x' }] } } } }) })); await X.kachel('pk');
    ck('[pf-karten] Wert des Gutachtens auf der Karte auch bei gesperrtem Ergebnis', /^Im Gutachten: ./.test(txt(X.s.d.querySelector('#pf-wid-liste .pw-ist')))); X.s.w.close(); }

  // ---------- 3. Nebenkosten ----------
  await A2.oeffne('Fall B'); await A2.kachel('vm'); A2.k('nk-beispiel'); A2.tipp('nk-verm', 'Hausverwaltung Test'); await K.warte(60);
  const n1 = { w: A2.nk(), erg: txt(A2.s.$('nk-erg')) }; A2.k('nk-ew-mach'); const nb = A2.s.$('nk-text').value; await K.warte(60);
  ck('Vorbedingung: Nebenkosten mit 7 Posten', A2.s.$('nk-posten').children.length === 7 && /strittig/.test(n1.erg));
  await A2.oeffne('Fall A'); await A2.kachel('vm');
  ck('[pruefung-fall2] Nebenkosten: anderer Fall leer', A2.s.$('nk-posten').children.length === 1 && !A2.s.$('nk-voraus').value && A2.s.$('nk-text').hidden);
  await A2.oeffne('Fall B'); await A2.kachel('vm');
  ck('[pruefung-fall2] Nebenkosten: alle Angaben, Posten und Ergebnis wieder da', A2.nk() === n1.w && txt(A2.s.$('nk-erg')) === n1.erg, [A2.nk(), n1.w]);
  A2.k('nk-ew-mach'); ck('[pruefung-fall2] Nebenkosten: gleiches Schreiben', A2.s.$('nk-text').value === nb);
  { const x = [...A2.s.$('nk-posten').children].pop().querySelector('button'); x.click(); await K.warte(60); await A2.oeffne('Fall A'); await A2.oeffne('Fall B'); ck('[pruefung-fall2] Nebenkosten: entfernter Posten bleibt weg', A2.s.$('nk-posten').children.length === 6); }

  // ---------- 4. Weitergabe: eigener Haken [wg-pruefung] ----------
  A2.s.w.__solo.set({ adults: 1, kids: 0, miete: 500, heizkosten: 80, ek1Art: 'ohne', mietstufe: '4' }); A2.s.w.__solo.speichern(); await K.warte(400);
  const daten = { 'lotse.state': J(Object.assign(JSON.parse(A2.mem['lotse.state']), { p: { name: 'Mara Muster', geb: '', strasse: 'Testweg 1', ort: '90402 Nürnberg', tel: '' } })), 'lotse.pruefung': A2.mem['lotse.pruefung'], 'lotse.pflegecheck': J({ antworten: antworten(), schaetzung: null }) };
  const inh = (w, d) => { const i = W.vorgangBauen(d || daten, w, { name: 'B' }); return i && i.daten['lotse.pruefung'] ? JSON.parse(i.daten['lotse.pruefung']) : null; };
  ck('[wg-pruefung] angeboten, aber nicht vorgewählt', W.vorgangTeile(daten).some((x) => x.id === 'pruefung' && x.ok) && !inh({}) && !inh(null) && !W.teilAn('pruefung', {}) && W.teilAn('state', {}));
  ck('[wg-pruefung] mit Haken: Nebenkosten gehen mit', !!inh({ pruefung: true }) && !!inh({ pruefung: true }).nk);
  ck('[wg-pruefung] ohne „Name und Anschrift“ oder ohne Check: geht nie mit', !inh({ pruefung: true, p: false }) && !inh({ pruefung: true, state: false }));
  { const d = Object.assign({}, daten, { 'lotse.pruefung': pfAbbild }), mit = inh({ pruefung: true }, d), ohne = inh({ pruefung: true, pflegecheck: false }, d);
    ck('[wg-pruefung] Pflege-Einschätzung abgewählt: ihre Karten und ihr Merker gehen nicht mit, selbst ergänzte bleiben', mit.pf.st.pf.karten.some((k) => k.auto) && !!mit.pf.st.pf.eigen && !ohne.pf.st.pf.karten.some((k) => k.auto) && !ohne.pf.st.pf.eigen && ohne.pf.st.pf.karten.some((k) => k.t === 'Selbst ergänzt.')); }
  const paket = W.vorgangBauen(daten, { pruefung: true }, { name: 'B' }), CODE = W.codeVorschlag(), kode = await W.packen(paket, CODE), aus = await W.auspacken(kode, CODE);
  ck('[wg-pruefung] gepackt und wieder gelesen: gleich', J(aus.daten) === J(paket.daten));
  { const alt = W.pruefen(Object.assign({}, paket, { fv: 3 })), neu = W.pruefen(Object.assign({}, paket, { fv: 4 })); ck('[wg-pruefung] Formatversion 3 bekannt, 4 nicht', W.FV === 3 && !!alt && !neu); }
  for (const [was, j] of [['unbekannter Teil', { v: 1, xy: {}, nk: { f: {} } }], ['falsche Version', { v: 2, nk: { f: {} } }], ['ohne Prüfung', { v: 1 }], ['Feld eines anderen Teils', { v: 1, nk: { f: { 'pf-datum': ['2026-01-01'] } } }], ['Text statt Liste', { v: 1, nk: { f: { 'nk-von': 'x' } } }], ['zu tief', { v: 1, nk: { f: {}, st: { a: { b: { c: { d: { e: { f: { g: { h: { i: 1 } } } } } } } } } } }], ['Prototyp', JSON.parse('{"v":1,"nk":{"f":{},"st":{"__proto__":{"a":1}}}}')]])
    ck(`[wg-pruefung] fremde Datei, ${was}: abgelehnt`, W.pruefen({ s: 1, typ: 'vorgang', name: '', datum: null, daten: { 'lotse.pruefung': J(j) } }) === null);

  // ---------- 5. Oberfläche: Beratung stellt zusammen, Ratsuchende empfangen, prüfen weiter ----------
  A2.s.w.Klient.oeffnen(); { const r = A2.s.$('kwModus-vorgang'); r.checked = true; K.fire(A2.s, r, 'change'); }
  const h = (id) => A2.s.$('kwV-' + id), setz = (id, an) => { h(id).checked = an; K.fire(A2.s, h(id), 'change'); };
  ck('[wg-pruefung] Beratung: Haken da, aus, mit Erklärung; nicht in der Übersicht', !!h('pruefung') && !h('pruefung').checked && txt(A2.s.$('kwV-PQ')) === DE['kw.teil.pruefungT'] && !txt(A2.s.$('kbSeite')).includes(DE['kw.teil.pruefung']));
  setz('state', false); setz('pruefung', true);
  ck('[wg-pruefung] Haken setzen: „Angaben“ geht sichtbar mit', h('state').checked && txt(A2.s.$('kbSeite')).includes(DE['kw.teil.pruefung']));
  // Vollerhebung 22.12.2026 (#427): auch die Auswahl selbst (Übersicht „Was mitgeht“), nicht nur die Haken
  const ueb = () => txt(A2.s.$('kbSeite'));
  ck('[wg-pruefung] Haken setzen: „Angaben“ und „Name und Anschrift“ gehen auch in der Auswahl mit', (!h('p') || (h('p').checked && ueb().includes(DE['kw.teil.p']))) && ueb().includes(DE['kw.teil.state']), ueb().slice(0, 300));
  setz('state', false); ck('[wg-pruefung] „Angaben“ abwählen: „Brief prüfen“ sichtbar mit ab', !h('pruefung').checked);
  ck('[wg-pruefung] „Angaben“ abwählen: bleibt ab, „Brief prüfen“ auch nicht mehr in der Auswahl', !h('state').checked && !ueb().includes(DE['kw.teil.pruefung']) && !ueb().includes(DE['kw.teil.state']), ueb().slice(0, 300));
  if (h('p')) { setz('state', true); setz('pruefung', true); setz('p', false);
    ck('[wg-pruefung] „Name und Anschrift“ abwählen: „Brief prüfen“ ab, auch in der Auswahl', !h('pruefung').checked && !ueb().includes(DE['kw.teil.pruefung']), ueb().slice(0, 300)); }
  // „Angaben“ noch einmal an (schon an): „Brief prüfen“ bleibt an
  setz('state', true); setz('pruefung', true); setz('state', true);
  ck('[wg-pruefung] „Angaben“ bleibt an: „Brief prüfen“ bleibt an', h('pruefung').checked && ueb().includes(DE['kw.teil.pruefung']), ueb().slice(0, 300));
  // Andere Haken ändern „Brief prüfen“ nicht
  setz('state', true); setz('pruefung', true); { const anderer = ['fristliste', 'schreiben', 'haken', 'antraege'].find((x) => h(x)); if (anderer) { setz(anderer, !h(anderer).checked);
    ck('[wg-pruefung] anderer Haken: „Brief prüfen“ bleibt an', h('pruefung').checked && ueb().includes(DE['kw.teil.pruefung'])); } }
  A2.s.w.Klient.schliessen(); A2.s.w.close();
  // Mit Name und Anschrift: Kopplung auch mit „Name und Anschrift“, in den Haken und in der Auswahl (Vollerhebung klient.js #427)
  { const mem3 = Object.assign({}, mem2); mem3['lotse.state'] = J(Object.assign(JSON.parse(mem3['lotse.state']), { p: { name: 'Mara Muster', geb: '', strasse: 'Testweg 1', ort: '90402 Nürnberg', tel: '' } }));
    const A3 = await app(true, mem3); A3.s.w.Klient.oeffnen(); { const r = A3.s.$('kwModus-vorgang'); r.checked = true; K.fire(A3.s, r, 'change'); }
    const h3 = (id) => A3.s.$('kwV-' + id), setz3 = (id, an) => { h3(id).checked = an; K.fire(A3.s, h3(id), 'change'); }, ueb3 = () => txt(A3.s.$('kbSeite'));
    ck('[wg-pruefung] mit Name und Anschrift: Haken angeboten', !!h3('p') && !!h3('pruefung'));
    if (h3('p') && h3('pruefung')) {
      setz3('p', false); setz3('pruefung', true);
      ck('[wg-pruefung] „Brief prüfen“ an: „Name und Anschrift“ geht mit, auch in der Auswahl', h3('p').checked && ueb3().includes(DE['kw.teil.p']) && ueb3().includes(DE['kw.teil.pruefung']), ueb3().slice(0, 300));
      setz3('p', false);
      ck('[wg-pruefung] „Name und Anschrift“ ab: „Brief prüfen“ ab, auch in der Auswahl', !h3('pruefung').checked && !ueb3().includes(DE['kw.teil.pruefung']), ueb3().slice(0, 300));
      setz3('p', true); setz3('pruefung', true); setz3('p', true);
      ck('[wg-pruefung] „Name und Anschrift“ bleibt an: „Brief prüfen“ bleibt an', h3('pruefung').checked && ueb3().includes(DE['kw.teil.pruefung']), ueb3().slice(0, 300));
    }
    ck('[wg-pruefung] mit Name und Anschrift: keine Skriptfehler', !A3.s.errors.length, A3.s.errors.slice(0, 2));
    A3.s.w.Klient.schliessen(); A3.s.w.close(); }

  const R = await app(false, { 'lotse.ack': '1' });
  K.nav(R.s, 'ordner'); await K.warte(30);
  await R.s.w.Weitergabe.importStart(kode); R.s.$('kwImpPin').value = CODE; K.submit(R.s, R.s.$('kwImpPin').closest('form')); await K.bis(() => R.s.$('kwImpSpeichern'), 40000);
  const cb = (id) => R.s.d.querySelector(`[data-kwimp="${id}"]`);
  cb('lotse.state').checked = false; K.fire(R.s, cb('lotse.state'), 'change');
  ck('[wg-pruefung] Empfang: ohne „Angaben“ auch „Brief prüfen“ ab', !cb('lotse.pruefung').checked);
  cb('lotse.pruefung').checked = true; K.fire(R.s, cb('lotse.pruefung'), 'change'); ck('[wg-pruefung] Empfang: „Brief prüfen“ an, „Angaben“ wieder an', cb('lotse.state').checked);
  R.k('kwImpSpeichern'); await K.warte(60); R.k('kwImpOeffnen'); await K.warte(100); await R.kachel('vm');
  ck('[wg-pruefung] Ratsuchende: Nebenkosten angekommen, ohne Bewertung der Beratung [ansicht-rs]', R.s.$('nk-posten').children.length === 6 && R.s.$('nk-voraus').value === '1800' && !/strittig|Fehler/.test(txt(R.s.$('nk-erg'))), txt(R.s.$('nk-erg')).slice(0, 200));
  ck('keine Skriptfehler (Empfang)', !R.s.errors.length, R.s.errors.slice(0, 2)); R.s.w.close();

  { // Empfänger wählt die Pflege-Einschätzung ab: ihre Karten kommen nicht als Gründe an
    const p2 = W.vorgangBauen(Object.assign({}, daten, { 'lotse.pruefung': pfAbbild }), { pruefung: true }, { name: 'C' }), c2 = W.codeVorschlag(), k2 = await W.packen(p2, c2), X = await app(false, { 'lotse.ack': '1' });
    K.nav(X.s, 'ordner'); await K.warte(30); await X.s.w.Weitergabe.importStart(k2); X.s.$('kwImpPin').value = c2; K.submit(X.s, X.s.$('kwImpPin').closest('form')); await K.bis(() => X.s.$('kwImpSpeichern'), 40000);
    const e = X.s.d.querySelector('[data-kwimp="lotse.pflegecheck"]'); e.checked = false; K.fire(X.s, e, 'change'); X.k('kwImpSpeichern'); await K.warte(60); X.k('kwImpOeffnen'); await K.warte(100); await X.kachel('pk');
    ck('[wg-pruefung] Empfang ohne Pflege-Einschätzung: nur die selbst ergänzte Karte', X.s.$('pf-wid-liste').children.length === 1 && /Selbst ergänzt/.test(X.karten()), X.karten()); X.s.w.close(); }

  // K3: Fall nur mit Eingaben aus „Brief prüfen“
  { const X = await app(false, fall({ 'lotse.pruefung': J({ v: 1, nk: { f: { 'nk-voraus': ['900'] }, z: [], st: {} } }) }));
    K.nav(X.s, 'ordner'); await K.warte(60); const d = X.s.$('kwAus'); d.open = true; K.fire(X.s, d, 'toggle'); await K.bis(() => X.s.$('kwAusT-pruefung'), 3000);
    ck('[pruefung-fall2] K3: nur Prüf-Eingaben: Weitergabe wird angeboten, Haken aus', !d.hidden && !!X.s.$('kwAusT-pruefung') && !X.s.$('kwAusT-pruefung').checked);
    await K.warte(400); X.k('kwAusDateiBtn'); await K.warte(80); ck('[pruefung-fall2] K3: ohne Haken klare Meldung', txt(X.s.$('kwAusMsg')) === DE['kw.imp.nichts'], txt(X.s.$('kwAusMsg')));
    X.s.$('kwAusT-pruefung').checked = true; K.fire(X.s, X.s.$('kwAusT-pruefung'), 'change'); const i = X.s.w.Klient.rsInhalt(); ck('[pruefung-fall2] K3: mit Haken geht genau das mit', !!i && Object.keys(i.daten).join() === 'lotse.pruefung', i && Object.keys(i.daten)); X.s.w.close(); }

  // ---------- 6. K1: Haushalt und Name aus dem Brief nur bei „andere Person“ ----------
  { const X = await app(true); await X.neu('K1'); X.s.w.__solo.set({ adults: 1, kids: 0, miete: 735, heizkosten: 85, ek1Art: 'ohne', mietstufe: '4' }); X.s.w.__solo.speichern(); await K.warte(60);
    await X.kachel('jc'); await X.lies('Jobcenter Musterstadt\nFrau\nLena Beispiel\nTestweg 3\n90402 Nürnberg\nBG-Nummer: 73514//0012345\nDatum: 20.11.2026\nBewilligungsbescheid nach dem SGB II\nSehr geehrte Frau Beispiel,\nRegelbedarf 563,00\nGesamtbedarf 1.123,00\nZahlbetrag 1.123,00\n');
    const lf = abbild(X) && abbild(X).bs.st.lf; ck('[pruefung-fall2] K1: eigener Brief ohne Kopie des Haushalts und ohne Namen aus dem Brief', !!lf && lf.hh === null && lf.wer === null, lf); X.s.w.close(); }

  // ---------- 7. K2: beschädigter Teil ----------
  { const gut = { f: { 'nk-voraus': ['900'] }, z: [], st: {} };
    const X = await app(false, fall({ 'lotse.pruefung': J({ v: 1, bs: 'kaputt', nk: gut }), 'lotse.pruefung.defekt': '{frueher' })); await K.warte(60);
    ck('[pruefung-fall2] K2: lesbarer Teil bleibt, nur der beschädigte ist weg', X.s.$('nk-voraus').value === '900' && !!abbild(X) && !!abbild(X).nk && !abbild(X).bs, X.mem['lotse.pruefung']);
    ck('[pruefung-fall2] K2: beide Stände gesichert (früherer nicht überschrieben)', /\{frueher/.test(X.mem['lotse.pruefung.defekt']) && /kaputt/.test(X.mem['lotse.pruefung.defekt']) && !/900/.test(X.mem['lotse.pruefung.defekt']), X.mem['lotse.pruefung.defekt']);
    ck('[pruefung-fall2] K2: Hinweis bei der betroffenen Prüfung, nur dort', txt(X.s.$('bs-defekt')) === DE['pb.defekt'] && !X.s.$('nk-defekt'));
    await X.neu('Leer'); ck('[pruefung-fall2] K2: Hinweis nicht im nächsten Fall', !X.s.$('bs-defekt') && !X.s.errors.length, X.s.errors.slice(0, 1)); X.s.w.close(); }
  { // Zufällig verfälschte Pflege-Stände: nie Skriptfehler, nie Endlosschleife (Personen im Kreis), Karten nur mit bekannten Bewertungen
    const st = { v: 1, pf: { f: { 'pf-1.1': ['2'], 'pf-pgb': ['9'], 'bs-miete': ['5'] }, st: { pf: { im: { gefunden: 'x', a5: [], gesamt: 'viel' }, m5Offen: 1, karten: [null, { typ: 'boese', id: '4.1', auto: true, w: '9', t: 'a' }, { typ: 'm5', id: '"]<img>', t: 'b' }, { id: 'gibtsnicht', auto: true, w: '1', t: 'c' }], wer: { akt: 'n:1', eig: 'n:1', pers: [['__proto__', ['a', 'b', 'c']], ['n:1', 5]], gleich: [['n:1', 'n:2'], ['n:2', 'n:1'], ['constructor', 'n:1']] }, lab: ['pf-harn', 'miete'], brief: 7 } } } };
    const X = await app(false, fall({ 'lotse.pruefung': J(st) })); await X.kachel('pk'); await X.lies(PK); ck('[pruefung-fall2] verfälschter Stand: kein Skriptfehler, keine fremden Felder, keine erfundene Karte', !X.s.errors.length && X.s.$('bs-miete').value === '' && !X.s.d.querySelector('#pf-wid-liste img') && X.s.$('pf-wid-liste').children.length === 0, [X.s.errors.slice(0, 1), X.karten()]); X.s.w.close(); }

  // ---------- 8. K4 und K5 ----------
  { const X = await app(false, fall({ 'lotse.pruefung': J({ v: 1, nk: { f: { 'nk-voraus': ['900'] }, z: [], st: {} } }) })), S = X.s.w.PruefpaketSpeicher, echt = S.laden; let los = null;
    S.laden = (cb) => { los = () => echt(cb); }; X.s.w.PruefpaketNeuLaden();
    ck('[pruefung-fall2] K4: bis zum Laden nehmen die Prüfungen keine Eingaben an', X.s.$('p-nk').inert === true && X.s.$('p-pflege').inert === true);
    los(); S.laden = echt; ck('[pruefung-fall2] K4: danach frei, Werte da', X.s.$('p-nk').inert === false && X.s.$('nk-voraus').value === '900'); X.s.w.close(); }
  { const js = fs.readFileSync(path.join(__dirname, '../src/app.js'), 'utf8'), n = (re) => (js.match(re) || []).length, i = js.indexOf('function vgNeuLaden()'), t = js.slice(i, js.indexOf('\n  }\n', i));
    ck('[pruefung-fall2] K5: geleert wird nur in vgNeuLaden, danach wird immer geladen (sonst würde nichts mehr gespeichert)', n(/window\.PruefpaketLeeren\(\)/g) === 1 && n(/[^\w]einleseResteLeeren\(\);/g) === 1 && t.indexOf('einleseResteLeeren();') > 0 && t.indexOf('PruefpaketNeuLaden()') > t.indexOf('einleseResteLeeren();'), [n(/window\.PruefpaketLeeren\(\)/g), n(/[^\w]einleseResteLeeren\(\);/g)]); }
  ende();
})().catch((e) => { console.log('FAIL [pruefung-fall2] Abbruch: ' + (e && e.stack || e)); process.exit(1); });
