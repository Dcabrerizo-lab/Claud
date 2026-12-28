// Ansicht für Ratsuchende und der leere Vorgang vom Start [rs-leerer-vorgang] (Liefer-Test 28.12.2026, Reise „rueckweg“, ernst). SoLo beginnt beim Öffnen mit einem leeren Vorgang.
// Mitgezählt käme bei nur EINEM Fall der Hinweis „Auf diesem Gerät sind weitere Fälle“, obwohl es keinen gibt. Nicht zählen darf nur ein nachweislich ganz leerer Vorgang.
//  - ein Fall + leerer Vorgang: Ansicht ohne Hinweis an, Rückweg mit einem Tipp. Jeder andere Inhalt (Name, Frist, Notiz, Antrag, jeder Datenschlüssel) zählt mit: erst der Hinweis; danach kein Name im DOM.
// Aufruf (nach node scripts/build.js): node test/test-rs-leerer-vorgang.js
'use strict';
const K = require('./kette-hilfe.js'), TL = require('./profi-testlizenz.js'), V = require('../src/vorgaenge.js');
const { ck, ende } = K.pruefer('rs-leerer-vorgang');
const CHECK = JSON.stringify({ s: { adults: 1, kids: 1, kidsU6: 0, kids14: 0, young: 0, ek1Art: 'lohn', ek1Brutto: 900, ek1Netto: 750, miete: 620, bezug: {}, plz: '91054' }, p: {}, e: true });
const fall = (id, name, daten) => ({ id: id.padStart(12, '0'), name, erstellt: 1, geaendert: 1, daten: daten || {} });
let LIZ = null;
async function start(mem, ohneFrisch) {
  const s = K.seite(mem, { fassung: 'start', breite: 1280, html: (ohneFrisch ? '' : '<script>window.__SOLO_FRISCH__ = true;</script>') + LIZ.html(K.roh('start')) }); // __SOLO_FRISCH__: Start mit leerem Vorgang wie beim Nutzer (andere Tests schalten ihn ab; darum fiel der Fehler dort nicht auf)
  await K.bis(() => s.w.__solo && s.w.SoloProfi && s.w.SoloProfi.geladen && s.w.SoloProfi.geladen() && s.w.__solo.vgListe); await K.warte(120); return s;
}
const speicher = (liste, extra) => { const m = Object.assign({ 'lotse.ack': '1', 'lotse.checkWeg': 'alles', 'lotse.beratung': '1', 'lotse.profi': LIZ.gueltig, 'lotse.vorgaenge': JSON.stringify({ v: 1, tage: 0, zuletzt: 0, klar: { aktiv: liste[0].id, liste } }) }, extra || {}); Object.assign(m, liste[0].daten); return m; };
const gespeichert = (m) => JSON.parse(m['lotse.vorgaenge']).klar;
const zurueck = async (s) => { K.nav(s, 'einst'); await K.warte(20); s.$('rsZurueck').click(); await K.warte(60); };
const inhalt = (k) => (k === 'lotse.state' ? CHECK : k === 'lotse.fallnotiz' ? 'Zyxwq anrufen' : /defekt$/.test(k) ? '{kaputt' : JSON.stringify({ v: 1, e: [{ id: 'x', titel: 'Zyxwq' }], text: 'Zyxwq' }));
(async () => {
  LIZ = await TL.testLizenzen();
  // ---------- ein Fall: ganzer Weg über die Knöpfe ----------
  { const mem = speicher([fall('a1', 'Fall Mira', { 'lotse.state': CHECK })]); let s = await start(mem);
    s.w.__solo.vgOeffnen('a1'.padStart(12, '0')); await K.warte(60); s.$('rsAnBtn').click(); await K.bis(() => mem['lotse.rsAnsicht'] === '1'); ck('ein Fall geöffnet: Ansicht geht sofort an, ohne Hinweis', mem['lotse.rsAnsicht'] === '1' && !s.$('rsHinweis')); s.w.close();
    s = await start(mem); const l = gespeichert(mem).liste; ck('Vorbedingung: Nach dem Öffnen ist ein leerer Vorgang dazugekommen (sonst prüft der Test nichts)', s.w.__solo.aktiv() !== 'Fall Mira' && !s.$('rsZurueckZeile').hidden, l.length);
    await zurueck(s); ck('ein Fall + leerer Vorgang: Rückweg geht', mem['lotse.rsAnsicht'] === '0'); K.nav(s, 'start'); await K.warte(60); ck('danach steht der Fall wieder in der Fallliste', /Fall Mira/.test(s.$('bwStart').textContent)); ck('keine Skriptfehler', !s.errors.length, s.errors); s.w.close(); }
  // ---------- alles, was nicht nachweislich leer ist, zählt mit ----------
  const ZWEI = [['nur Name', fall('b2', 'Klient Zyxwq')]].concat(V.DATEN.map((k) => ['nur ' + k, fall('b2', '', { [k]: inhalt(k) })]),
    [['verschachteltes „v“ mit Inhalt', fall('b2', '', { 'lotse.antraege': JSON.stringify({ v: 1, a: { x: { v: 'Zyxwq' } } }) })], ['Check: nur zwei Erwachsene', fall('b2', '', { 'lotse.state': JSON.stringify({ s: { adults: 2, kids: 0, bezug: {} }, p: {}, e: false }) })], ['Check: nur „Allein“ beantwortet', fall('b2', '', { 'lotse.state': JSON.stringify({ s: { adults: 1, bezug: {} }, p: {}, e: false, sf: { pos: 'kids', ja: ['adults'] } }) })], ['Check: nur Name der Person', fall('b2', '', { 'lotse.state': JSON.stringify({ s: { adults: 1, bezug: {} }, p: { name: 'Zyxwq' }, e: false }) })]]);
  for (const [was, b] of ZWEI) {
    const mem = speicher([fall('a1', 'Fall Mira', { 'lotse.state': CHECK }), b]), s = await start(mem, true); s.$('rsAnBtn').click(); await K.warte(40);
    ck('zweiter Vorgang, ' + was + ': erst der Hinweis, noch nicht an', mem['lotse.rsAnsicht'] !== '1' && !!s.$('rsHinweis') && !/Zyxwq/.test(s.$('rsHinweis').textContent), mem['lotse.rsAnsicht']);
    s.$('rsHinweisJa').click(); await K.warte(60);
    ck('zweiter Vorgang, ' + was + ': nach dem Hinweis an, nichts vom anderen Fall zu sehen', mem['lotse.rsAnsicht'] === '1' && !/Zyxwq/.test(s.$('inhalt').textContent)); s.w.close();
  }
  // ---------- leerer Vorgang geöffnet, ein Fall mit Inhalt daneben: Der andere Fall zählt, also Hinweis ----------
  { const mem = speicher([fall('a1', 'Fall Mira', { 'lotse.state': CHECK })]), s = await start(mem);
    ck('Vorbedingung: leerer Vorgang geöffnet', s.w.__solo.aktiv() !== 'Fall Mira'); s.$('rsAnBtn').click(); await K.warte(80);
    ck('leer geöffnet, anderer Fall mit Inhalt: erst der Hinweis', mem['lotse.rsAnsicht'] !== '1' && !!s.$('rsHinweis')); s.w.close(); }
  ende();
})().catch((e) => { console.log('FAIL [rs-leerer-vorgang] Abbruch: ' + (e && e.stack)); process.exit(1); });
