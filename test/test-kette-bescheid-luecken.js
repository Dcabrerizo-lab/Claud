// [kette-bescheid-luecken] Lücken vor dem Vergleich in den Bescheid-Prüfungen (erweiterungen/vorschau.js fehltSGB2, ungeprSetzen):
// Was fehlt oder aus dem Check „nicht geprüft“ ist, sperrt den Vergleich bzw. steht als Hinweis beim Ergebnis. Gebaute Start-Fassung (JSDOM),
// Bescheid und Check-Angaben direkt über PruefpaketLesen.fuelle. Qualitätstor Punkt 3, Vollerhebung vorschau.js (Issue #409).
// Fehlerarten „leeres Feld als 0“ und „Einkommensart aus dem Check fehlt in der Bescheid-Prüfung“ (falsche Zahl, ernst), je mit Gegenprobe:
//  - Jobcenter: Kindergeld oder Mehrbedarf für Alleinerziehende im Bescheid, aber kein Kind eingetragen → „Kinder“ fehlen (ab dem ersten Cent)
//  - Jobcenter: in Ausbildung laut Check, Alter leer, mit Einkommen → „Alter von Person n“ (richtige Nummer)
//  - Kinderzuschlag: eigenes Einkommen der Kinder, gezahlter Unterhalt, Kapitalerträge ab dem ersten Cent „nicht geprüft“
//  - Kinderzuschlag: Freibetrag unter 25 in Ausbildung (erster Elternteil, Alter, Alter offen, Lohn brutto oder netto)
//  - Kinderzuschlag: Hinweis zum zweiten Elternteil mit Lohn (nur Lohn, brutto oder netto, nur wenn es ihn gibt)
// Aufruf: node test/test-kette-bescheid-luecken.js
'use strict';
const K = require('./kette-hilfe.js');
const { ck, ende } = K.pruefer('kette-bescheid-luecken');

(async () => {
  const mem = { 'lotse.ack': '1' };
  const s = K.seite(mem, { fassung: 'start' });
  await K.warte(80);
  const L = s.w.PruefpaketLesen;
  ck('PruefpaketLesen vorhanden', !!L && typeof L.fuelle === 'function');
  const ok = async (p) => { const u = s.$(p + '-erk-unten'); if (u && !u.hidden) s.$(p + '-erk-ok').click(); await K.warte(20); };
  const txt = (id) => s.$(id).textContent.replace(/\s+/g, ' ');
  const jc = async (hh, b) => {
    L.fuelle('jc', { felder: Object.assign({ 'bs-b-regel': 563, 'bs-b-kdu': 530, 'bs-b-eink': 400, 'bs-b-zahl': 693 }, b || {}), datum: '2026-12-01' }, hh); await K.warte(10);
    K.tippe(s, 'bs-miete', '450'); K.tippe(s, 'bs-heiz', '80'); await ok('bs'); return txt('bs-erg');
  };
  // nach: Felder, die die Person in der Prüfung selbst ergänzt (z. B. der fehlende Nettolohn; der Check bleibt, wie er ist)
  const kz = async (hh, nach) => {
    L.fuelle('fk', { felder: { 'kz-b-bedarf': 1700, 'kz-b-eink': 1500, 'kz-b-kiz': 297, 'kz-b-wohn': 900 }, datum: '2026-12-01' }, hh); await K.warte(10);
    for (const [id, v] of Object.entries(nach || {})) K.tippe(s, id, v);
    K.tippe(s, 'kz-wohn', '1000'); await ok('kz'); return txt('kz-erg');
  };
  const ERW = (x) => Object.assign({ art: 'lohn', brutto: 1000, netto: 800 }, x);
  const KINDER = 'Kinder (im Bescheid stehen Kindergeld oder Mehrbedarf für Alleinerziehende)';

  // 1. Jobcenter: Kinder fehlen
  for (const [name, b, soll] of [['Kindergeld', { 'bs-b-kg': 255, 'bs-b-zahl': 438 }, true], ['Kindergeld 0,01 €', { 'bs-b-kg': 0.01, 'bs-b-zahl': 692.99 }, true],
    ['Mehrbedarf Alleinerziehende', { 'bs-b-ae': 67.56, 'bs-b-zahl': 760.56 }, true], ['Mehrbedarf 0,01 €', { 'bs-b-ae': 0.01, 'bs-b-zahl': 693.01 }, true],
    ['beides 0 €', { 'bs-b-kg': 0, 'bs-b-ae': 0 }, false]]) {
    const t = await jc({ erwachsene: [ERW()], kinder: [], weitere: {} }, b);
    ck('Jobcenter, kein Kind eingetragen, ' + name + ': „Kinder“ ' + (soll ? 'fehlen' : 'nicht verlangt'), t.includes(KINDER) === soll && !t.includes('Alter jedes Kindes'), t.slice(0, 300));
  }
  {
    const t = await jc({ erwachsene: [ERW()], kinder: [{ alter: 8 }], weitere: {} }, { 'bs-b-kg': 255, 'bs-b-zahl': 438 });
    ck('Gegenprobe: Kind eingetragen: „Kinder“ nicht verlangt', !t.includes(KINDER), t.slice(0, 300));
  }
  // 2. Jobcenter: in Ausbildung, Alter leer
  {
    const AUSB = 'in Ausbildung: unter 25 Jahren bleibt mehr vom Lohn frei';
    let t = await jc({ erwachsene: [ERW({ ausb: 'ja', alter: '' })], kinder: [], weitere: {} });
    ck('in Ausbildung, Alter leer, mit Lohn: „Alter von Person 1 (in Ausbildung …)“', t.includes('Alter von Person 1 (' + AUSB + ')'), t.slice(0, 300));
    t = await jc({ erwachsene: [ERW({ ausb: 'nein', alter: 40 }), ERW({ ausb: 'ja', alter: '' })], kinder: [], weitere: {} });
    ck('… zweite Person: „Alter von Person 2“', t.includes('Alter von Person 2 (' + AUSB + ')') && !t.includes('Alter von Person 1 (' + AUSB), t.slice(0, 300));
    for (const [name, x] of [['nicht in Ausbildung', { ausb: 'nein', alter: '' }], ['Alter eingetragen', { ausb: 'ja', alter: 22 }], ['ohne Einkommen', { ausb: 'ja', alter: '', brutto: 0, netto: 0 }]]) {
      t = await jc({ erwachsene: [ERW(x)], kinder: [], weitere: {} });
      ck('Gegenprobe ' + name + ': keine Frage nach dem Alter wegen Ausbildung', !t.includes(AUSB), t.slice(0, 300));
    }
  }
  // 3. Kinderzuschlag: nicht geprüfte Angaben aus dem Check ab dem ersten Cent
  {
    const HH = (weitere) => ({ erwachsene: [ERW({ brutto: 2500, netto: 1900 })], kinder: [{ alter: 3 }, { alter: 8 }], weitere });
    let t = await kz(HH({ kindEink: 0.01, uz: 0.01, kap: 0.01 }));
    ck('Kinderzuschlag: eigenes Einkommen der Kinder, gezahlter Unterhalt, Kapitalerträge (je 0,01 €): nicht geprüft', /nicht geprüft: eigenes Einkommen der Kinder/.test(t) && /nicht geprüft: Unterhalt, den du zahlst/.test(t) && /nicht geprüft: Kapitalerträge/.test(t) && !!s.$('kz-ungepr'), t.slice(0, 400));
    s.$('kz-ungepr-ok').checked = true; K.fire(s, s.$('kz-ungepr-ok'), 'change'); await K.warte(20); t = txt('kz-erg');
    // Paket 1, Punkt 11 (21.12.2026): nach dem Haken als „selbst eingetragen oder geklärt“ beim Ergebnis, nicht mehr „Nicht geprüft“ (Test [p1-haken])
    ck('… Haken „selbst eingetragen oder geklärt“: Vergleich frei, Hinweis bleibt als „selbst eingetragen“ beim Ergebnis', !/Es fehlen noch/.test(t) && /Im Bescheid/.test(t) && /Selbst eingetragen oder mit einer Beratung geklärt: eigenes Einkommen der Kinder/.test(t) && !/Nicht geprüft: eigenes Einkommen der Kinder/.test(t), t.slice(0, 300));
    t = await kz(HH({ kindEink: 0, uz: 0, kap: 0 }));
    ck('Gegenprobe 0 €: nichts „nicht geprüft“, Vergleich frei', !/nicht geprüft:/.test(t) && !s.$('kz-ungepr') && /Im Bescheid/.test(t), t.slice(0, 300));
  }
  // 4. Kinderzuschlag: Freibetrag unter 25 in Ausbildung (erster Elternteil); zweiter Elternteil ohne Ausbildung, 40 Jahre, ohne Lohn
  {
    const FB = 'nicht geprüft: Freibetrag für Eltern unter 25';
    const P2 = { art: 'ohne', ausb: 'nein', alter: 40, alterOffen: false, brutto: 0, netto: 0 };
    const fall = async (e1, mitP2) => kz({ erwachsene: mitP2 === false ? [ERW(e1)] : [ERW(e1), P2], kinder: [{ alter: 3 }], weitere: {} });
    for (const [name, e1, p2, soll] of [
      ['22 Jahre, Lohn brutto 0,01 €', { ausb: 'ja', alter: 22, brutto: 0.01, netto: 0 }, true, true],
      ['22 Jahre, Lohn netto 0,01 €', { ausb: 'ja', alter: 22, brutto: 0, netto: 0.01 }, true, true],
      ['allein erziehend, 22 Jahre', { ausb: 'ja', alter: 22 }, false, true],
      ['30 Jahre, aber Alter offen', { ausb: 'ja', alter: 30, alterOffen: true }, true, true],
      ['25 Jahre', { ausb: 'ja', alter: 25 }, true, false],
      ['nicht in Ausbildung', { ausb: 'nein', alter: 22 }, true, false],
      ['ohne Lohn', { ausb: 'ja', alter: 22, brutto: 0, netto: 0 }, true, false]]) {
      const t = await fall(e1, p2);
      ck('Kinderzuschlag, erster Elternteil in Ausbildung, ' + name + ': Freibetrag ' + (soll ? '„nicht geprüft“' : 'kein Thema'), t.includes(FB) === soll, t.slice(0, 300));
    }
  }
  // 5. Kinderzuschlag: Hinweis zum zweiten Elternteil mit Lohn (nur Hinweis beim Ergebnis)
  {
    const HW = 'Ist der zweite Elternteil unter 25';
    for (const [name, erw, soll, nach] of [
      ['Lohn brutto 0,01 € (netto selbst ergänzt)', [ERW({ art: 'rente' }), ERW({ brutto: 0.01, netto: 0 })], true, { 'kz-n2': '0' }],
      ['Lohn netto 0,01 € (brutto selbst ergänzt)', [ERW({ art: 'rente' }), ERW({ brutto: 0, netto: 0.01 })], true, { 'kz-b2': '0' }],
      ['Einkommen ohne Art', [ERW({ art: 'rente' }), ERW({ art: undefined })], true],
      ['zweiter Elternteil mit Rente', [ERW(), ERW({ art: 'rente' })], false],
      ['zweiter Elternteil ohne Einkommen', [ERW(), ERW({ brutto: 0, netto: 0 })], false, { 'kz-b2': '0', 'kz-n2': '0' }],
      ['allein erziehend mit Lohn', [ERW()], false]]) {
      const f0 = s.errors.length;
      const t = await kz({ erwachsene: erw, kinder: [{ alter: 3 }], weitere: {} }, nach);
      ck('Kinderzuschlag, ' + name + ': Hinweis zum zweiten Elternteil ' + (soll ? 'da' : 'nicht da') + ', Ergebnis frei, kein Skriptfehler', t.includes(HW) === soll && /Im Bescheid/.test(t) && s.errors.length === f0, [t.slice(0, 200), s.errors.slice(f0)]);
    }
  }
  ck('keine Skriptfehler', s.errors.length === 0, s.errors);
  ende();
})().catch((e) => { console.log('FAIL [kette-bescheid-luecken] Abbruch: ' + (e && e.stack || e)); process.exit(1); });
