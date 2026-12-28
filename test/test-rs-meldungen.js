// Ansicht für Ratsuchende einschalten: Keine noch offene Meldung, Rückfrage oder Eingabe zu einem anderen Fall bleibt stehen, und kein Knopf holt ihn zurück [rs-meldungen]
// (Prüfer-Fund 28.12.2026, ernst: „Rückgängig“ nach dem Löschen nannte den Namen des anderen Falls und holte ihn zurück; danach war der Rückweg gesperrt.)
// Aufruf (nach node scripts/build.js): node test/test-rs-meldungen.js
'use strict';
const K = require('./kette-hilfe.js'), TL = require('./profi-testlizenz.js');
const { ck, ende } = K.pruefer('rs-meldungen'), FREMD = /Zyxwq/;
const CHECK = JSON.stringify({ s: { adults: 1, kids: 1, kidsU6: 0, kids14: 0, young: 0, ek1Art: 'lohn', ek1Brutto: 900, ek1Netto: 750, miete: 620, bezug: {}, plz: '91054' }, p: {}, e: true }), A = 'a1'.padStart(12, '0'), B = 'b2'.padStart(12, '0');
const fall = (id, name) => ({ id, name, erstellt: 1, geaendert: 1, daten: { 'lotse.state': CHECK } }); let LIZ = null;
const alles = (s) => { const k = s.$('inhalt').cloneNode(true); k.querySelectorAll('script,style').forEach((e) => e.remove()); return k.innerHTML.replace(/\u00ad/g, '') + ' ' + s.$('undoBar').innerHTML + [...s.d.querySelectorAll('input,textarea')].map((e) => e.value).join(' '); };
async function start() {
  const l = [fall(A, 'Fall Mira'), fall(B, 'Klient Zyxwq')], mem = Object.assign({ 'lotse.ack': '1', 'lotse.checkWeg': 'alles', 'lotse.beratung': '1', 'lotse.profi': LIZ.gueltig, 'lotse.vorgaenge': JSON.stringify({ v: 1, tage: 0, zuletzt: 0, klar: { aktiv: A, liste: l } }) }, l[0].daten);
  const s = K.seite(mem, { fassung: 'start', breite: 1280, html: LIZ.html(K.roh('start')) }); await K.bis(() => s.w.__solo && s.w.SoloProfi && s.w.SoloProfi.geladen && s.w.SoloProfi.geladen() && s.w.SoloBeratung.an(), 20000); await K.warte(120); return s;
}
const loeschKnopf = (s, name) => [...K.zeile(s, name).querySelectorAll('button')].filter((b) => /löschen/i.test(b.textContent)).pop();
const loesche = async (s) => { K.nav(s, 'ordner'); await K.warte(40); K.bearbeiten(s); await K.warte(20); loeschKnopf(s, 'Klient Zyxwq').click(); await K.warte(20); s.$('loeschJa').click(); await K.warte(60); };
const oben = (s, id) => { s.$('rsAnBtn').click(); return K.bis(() => s.mem['lotse.rsAnsicht'] === '1', id || 4000); };
(async () => {
  LIZ = await TL.testLizenzen();
  // ---------- anderen Fall löschen, „Rückgängig“ noch offen ----------
  for (const [was, vorher] of [['anderer Fall gelöscht', null], ['geöffneter Fall gelöscht, dann der andere geöffnet', async (s) => { s.w.__solo.vgOeffnen(B); await K.warte(40); }]]) {
    const s = await start(); if (vorher) await vorher(s); await loesche(s); if (s.w.__solo.aktiv() !== 'Fall Mira') { s.w.__solo.vgOeffnen(A); await K.warte(40); }
    if (!vorher) ck(was + ': Vorbedingung, „Rückgängig“ steht da und nennt den anderen Fall', !s.$('undoBar').hidden && FREMD.test(s.$('undoText').textContent));
    ck(was + ': Ansicht geht an', await oben(s)); await K.warte(60); ck(was + ': Leiste zu, kein Name im Dokument', s.$('undoBar').hidden && !FREMD.test(alles(s)), (alles(s).match(/.{60}Zyxwq.{30}/) || [])[0]);
    s.$('undoBtn').click(); await K.warte(80); const l = JSON.parse(s.mem['lotse.vorgaenge']).klar.liste; ck(was + ': „Rückgängig“ holt nichts zurück', l.length === 1 && !FREMD.test(JSON.stringify(l)), l.length);
    K.nav(s, 'einst'); await K.warte(20); s.$('rsZurueck').click(); await K.warte(60); ck(was + ': Rückweg geht', s.mem['lotse.rsAnsicht'] === '0'); ck(was + ': keine Skriptfehler', !s.errors.length, s.errors); s.w.close();
  }
  // ---------- zwei Fälle mit PIN: alles, was offen stehen kann ----------
  const s = await start(); s.$('rsAnBtn').click(); await K.warte(60); s.$('vgPin1').value = s.$('vgPin2').value = '482915'; K.submit(s, s.$('vgPinForm')); await K.bis(() => s.mem['lotse.rsAnsicht'] === '1', 30000);
  const zurueck = async () => { K.nav(s, 'einst'); await K.warte(20); if (s.$('rsPinForm').hidden) s.$('rsZurueck').click(); s.$('rsPin').value = '482915'; K.submit(s, s.$('rsPinForm')); await K.bis(() => s.mem['lotse.rsAnsicht'] === '0', 30000); await K.warte(60); }; await zurueck();
  const ordner = async () => { K.nav(s, 'ordner'); await K.warte(30); };
  const LAGEN = [
    ['Löschen-Rückfrage offen', async () => { await ordner(); K.bearbeiten(s); await K.warte(20); loeschKnopf(s, 'Klient Zyxwq').click(); await K.warte(20); }, () => !!s.$('loeschFrage') && FREMD.test(s.$('loeschFrage').textContent)],
    ['Liste in Bearbeitung', async () => { await ordner(); K.bearbeiten(s); await K.warte(20); }, () => FREMD.test(s.$('setHaushalte').textContent)],
    ['Meldung „… ist geöffnet“', async () => { s.w.__solo.vgOeffnen(B); await ordner(); s.w.__solo.vgOeffnen(B); s.w.__solo.vgOeffnen(A); s.w.__solo.vgOeffnen(B); await K.warte(40); s.w.__solo.vgOeffnen(A); await K.warte(40); }, () => true],
    ['Fall in der Suche getippt', async () => { K.nav(s, 'start'); await K.warte(30); const f = s.$('bwStart').querySelector('input[type="search"], input'); if (f) { f.value = 'Zyxwq'; K.fire(s, f, 'input'); } await K.warte(30); }, () => FREMD.test(alles(s))],
    ['Neuer Fall, Name getippt', async () => { await ordner(); const p = s.$('vgPlus'); if (p) p.click(); await K.warte(20); if (s.$('vgNameNeu')) s.$('vgNameNeu').value = 'Zyxwq neu'; }, () => !!s.$('vgNameNeu') && FREMD.test(s.$('vgNameNeu').value)]
  ];
  for (const [was, tun, vor] of LAGEN) { await tun(); ck(was + ': Vorbedingung', vor()); ck(was + ': Ansicht geht an', await oben(s)); await K.warte(60); ck(was + ': nichts vom anderen Fall im Dokument', !FREMD.test(alles(s)), (alles(s).match(/.{80}Zyxwq.{30}/) || [])[0]); await zurueck(); }
  ck('keine Skriptfehler', !s.errors.length, s.errors); s.w.close(); ende();
})().catch((e) => { console.log('FAIL [rs-meldungen] Abbruch: ' + (e && e.stack)); process.exit(1); });
