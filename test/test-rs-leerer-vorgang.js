// Rückweg aus der Ansicht für Ratsuchende nach dem Schließen von SoLo [rs-leerer-vorgang] (Liefer-Test 28.12.2026, Reise „rueckweg“, ernst). SoLo beginnt beim Öffnen mit einem leeren Vorgang;
// mitgezählt verlangte der Rückweg bei nur EINEM Fall eine PIN, die es nicht gab. Nicht zählen darf nur ein nachweislich ganz leerer Vorgang: Die Sperre schützt die Daten anderer.
//  - ein Fall + leerer Vorgang: Rückweg geht. Jeder andere Inhalt (Name, Frist, Notiz, Antrag, jeder Datenschlüssel, gesperrt, nicht lesbar) zählt mit: Rückweg bleibt zu, kein Name im DOM.
//  - Einschalten: Ist der geöffnete Vorgang leer und ein anderer hat Inhalt, ist zuerst eine PIN nötig. Mit PIN fragt der Rückweg immer die PIN.
// Aufruf (nach node scripts/build.js): node test/test-rs-leerer-vorgang.js
'use strict';
const K = require('./kette-hilfe.js'), TL = require('./profi-testlizenz.js'), V = require('../src/vorgaenge.js');
const { ck, ende } = K.pruefer('rs-leerer-vorgang');
const CHECK = JSON.stringify({ s: { adults: 1, kids: 1, kidsU6: 0, kids14: 0, young: 0, ek1Art: 'lohn', ek1Brutto: 900, ek1Netto: 750, miete: 620, bezug: {}, plz: '91054' }, p: {}, e: true });
const fall = (id, name, daten) => ({ id: id.padStart(12, '0'), name, erstellt: 1, geaendert: 1, daten: daten || {} });
let LIZ = null;
async function start(mem) {
  const s = K.seite(mem, { fassung: 'start', breite: 1280, html: '<script>window.__SOLO_FRISCH__ = true;</script>' + LIZ.html(K.roh('start')) }); // __SOLO_FRISCH__: Start mit leerem Vorgang wie beim Nutzer (andere Tests schalten ihn ab; darum fiel der Fehler dort nicht auf)
  await K.bis(() => s.w.__solo && s.w.SoloProfi && s.w.SoloProfi.geladen && s.w.SoloProfi.geladen() && s.w.__solo.vgListe); await K.warte(120); return s;
}
const speicher = (liste, extra) => { const m = Object.assign({ 'lotse.ack': '1', 'lotse.checkWeg': 'alles', 'lotse.beratung': '1', 'lotse.profi': LIZ.gueltig, 'lotse.vorgaenge': JSON.stringify({ v: 1, tage: 0, zuletzt: 0, klar: { aktiv: liste[0].id, liste } }) }, extra || {}); Object.assign(m, liste[0].daten); return m; };
const gespeichert = (m) => JSON.parse(m['lotse.vorgaenge']).klar;
const zurueck = async (s) => { K.nav(s, 'einst'); await K.warte(20); s.$('rsZurueck').click(); await K.warte(60); };
const inhalt = (k) => (k === 'lotse.state' ? CHECK : k === 'lotse.fallnotiz' ? 'Zyxwq anrufen' : /defekt$/.test(k) ? '{kaputt' : JSON.stringify({ v: 1, e: [{ id: 'x', titel: 'Zyxwq' }], text: 'Zyxwq' }));
(async () => {
  LIZ = await TL.testLizenzen();
  // ---------- ein Fall, keine PIN: ganzer Weg über die Knöpfe ----------
  { const mem = speicher([fall('a1', 'Fall Mira', { 'lotse.state': CHECK })]); let s = await start(mem);
    s.w.__solo.vgOeffnen('a1'.padStart(12, '0')); await K.warte(60); s.$('rsAnBtn').click(); await K.bis(() => mem['lotse.rsAnsicht'] === '1'); ck('ein Fall geöffnet: Ansicht geht ohne PIN an', mem['lotse.rsAnsicht'] === '1'); s.w.close();
    s = await start(mem); const l = gespeichert(mem).liste; ck('Vorbedingung: Nach dem Öffnen ist ein leerer Vorgang dazugekommen (sonst prüft der Test nichts)', s.w.__solo.aktiv() !== 'Fall Mira' && !s.$('rsZurueckZeile').hidden, l.length);
    await zurueck(s); ck('ein Fall + leerer Vorgang: Rückweg geht', mem['lotse.rsAnsicht'] === '0', s.$('rsZurueckMsg') && s.$('rsZurueckMsg').textContent); K.nav(s, 'start'); await K.warte(60); ck('danach steht der Fall wieder in der Fallliste', /Fall Mira/.test(s.$('bwStart').textContent)); ck('keine Skriptfehler', !s.errors.length, s.errors); s.w.close(); }
  // ---------- alles, was nicht nachweislich leer ist, zählt mit ----------
  const ZWEI = [['nur Name', fall('b2', 'Klient Zyxwq')], ['gesperrt', Object.assign(fall('b2', ''), { daten: null, sperre: { salt: 'AA==', iter: 1, iv: 'AA==', ct: 'AA==' } })]].concat(V.DATEN.map((k) => ['nur ' + k, fall('b2', '', { [k]: inhalt(k) })]),
    [['verschachteltes „v“ mit Inhalt', fall('b2', '', { 'lotse.antraege': JSON.stringify({ v: 1, a: { x: { v: 'Zyxwq' } } }) })], ['Check: nur zwei Erwachsene', fall('b2', '', { 'lotse.state': JSON.stringify({ s: { adults: 2, kids: 0, bezug: {} }, p: {}, e: false }) })], ['Check: nur „Allein“ beantwortet', fall('b2', '', { 'lotse.state': JSON.stringify({ s: { adults: 1, bezug: {} }, p: {}, e: false, sf: { pos: 'kids', ja: ['adults'] } }) })], ['Check: nur Name der Person', fall('b2', '', { 'lotse.state': JSON.stringify({ s: { adults: 1, bezug: {} }, p: { name: 'Zyxwq' }, e: false }) })]]);
  for (const [was, b] of ZWEI) {
    const mem = speicher([fall('a1', 'Fall Mira', { 'lotse.state': CHECK }), b], { 'lotse.rsAnsicht': '1' }), s = await start(mem); await zurueck(s);
    ck('zweiter Vorgang, ' + was + ': Rückweg ohne PIN bleibt zu', mem['lotse.rsAnsicht'] === '1' && !s.w.SoloBeratung.an(), mem['lotse.rsAnsicht']);
    ck('zweiter Vorgang, ' + was + ': nichts vom anderen Fall zu sehen', !/Zyxwq|Fall Mira/.test(s.d.getElementById('inhalt').textContent)); s.w.close();
  }
  // ---------- leerer Vorgang geöffnet, ein Fall mit Inhalt daneben: Einschalten nur mit PIN; Rückweg mit PIN fragt die PIN ----------
  { const mem = speicher([fall('a1', 'Fall Mira', { 'lotse.state': CHECK })]); let s = await start(mem);
    ck('Vorbedingung: leerer Vorgang geöffnet', s.w.__solo.aktiv() !== 'Fall Mira'); s.$('rsAnBtn').click(); await K.warte(80);
    ck('leer geöffnet, anderer Fall mit Inhalt: zuerst PIN festlegen', mem['lotse.rsAnsicht'] !== '1' && !!s.$('vgPin1'));
    s.$('vgPin1').value = s.$('vgPin2').value = '482915'; K.submit(s, s.$('vgPinForm')); await K.bis(() => mem['lotse.rsAnsicht'] === '1', 20000); await zurueck(s);
    ck('mit PIN: Rückweg fragt die PIN', mem['lotse.rsAnsicht'] === '1' && !s.$('rsPinForm').hidden);
    s.$('rsPin').value = '593026'; K.submit(s, s.$('rsPinForm')); await K.bis(() => s.$('rsPinMsg').textContent, 20000); ck('falsche PIN: bleibt zu', mem['lotse.rsAnsicht'] === '1');
    await K.bis(() => !s.$('rsPinOk').disabled, 20000); s.$('rsPin').value = '482915'; K.submit(s, s.$('rsPinForm')); await K.bis(() => mem['lotse.rsAnsicht'] === '0', 20000); ck('richtige PIN: zurück', mem['lotse.rsAnsicht'] === '0'); s.w.close(); }
  // ---------- zwei echte Fälle, keine PIN: Einschalten verlangt PIN ----------
  { const mem = speicher([fall('a1', 'Fall Mira', { 'lotse.state': CHECK }), fall('b2', 'Klient Zyxwq', { 'lotse.state': CHECK })]), s = await start(mem); s.w.__solo.vgOeffnen('a1'.padStart(12, '0')); await K.warte(60); s.$('rsAnBtn').click(); await K.warte(80);
    ck('zwei Fälle ohne PIN: Ansicht geht nicht an, erst PIN', mem['lotse.rsAnsicht'] !== '1' && !!s.$('vgPin1')); s.w.close(); }
  ende();
})().catch((e) => { console.log('FAIL [rs-leerer-vorgang] Abbruch: ' + (e && e.stack)); process.exit(1); });
