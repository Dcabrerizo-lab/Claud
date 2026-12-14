// Prozesskette Speicher der Vorgänge [kette-tresor] (Mutationstest Abläufe, Issue #357, 14.12.2026): PIN prüfen ohne zu entsperren
// (Rückweg aus der Ansicht für Ratsuchende), Statistik im Speicher, Rückgängig nach dem Löschen – auch im gesperrten Zustand.
// Fehlerarten: „PIN-Sperre umgangen“ (ernst: während der Wartezeit galt jede PIN, Überlebender vorgaenge.js pinPruefen), „Daten verloren
// oder fremder Stand zurückgeholt“ (zurueck/stat), „Zähler falsch“ (Fehlversuche, Wartezeit, Zurücksetzen nach richtiger PIN).
// Aufruf: node test/test-kette-tresor.js
'use strict';
const V = require('../src/vorgaenge.js');
let n = 0, fehl = 0;
const ck = (name, c, x) => { n++; if (!c) { fehl++; console.log('FAIL [kette-tresor] ' + name + (x === undefined ? '' : ' -> ' + JSON.stringify(x).slice(0, 300))); } };
function speicher(start) {
  const mem = Object.assign({}, start), s = { mem };
  s.roh = { get: (k, cb) => cb(k in mem ? mem[k] : null), set: (k, v, f, ok) => { mem[k] = String(v); if (ok) ok(); }, remove: (k) => { delete mem[k]; } };
  return s;
}
let uhr = Date.UTC(2026, 11, 14, 10, 0, 0), lauf = 1000;
const opt = (x) => Object.assign({ iter: 2000, jetzt: () => uhr, mono: () => lauf }, x || {});
const holen = (t, k) => { let r; t.get(k, (v) => { r = v; }); return r; };
const meta = (s) => JSON.parse(s.mem['lotse.vorgaenge'] || '{}');
const M = async (t, s) => { await t.fertig(); await new Promise((r) => setTimeout(r, 5)); await t.fertig(); return meta(s); };
const PIN = '284719';

(async () => {
  // ---------- PIN prüfen (ohne Entsperren) ----------
  {
    const s = speicher({}), t = V.tresor(s.roh, opt());
    ck('ohne PIN: pinPruefen immer falsch', (await t.pinPruefen(PIN)) === false && (await t.pinPruefen('')) === false);
    t.set('lotse.state', '{"s":{"miete":500}}');
    ck('PIN setzen', await t.pinSetzen(PIN)); await t.fertig();
    ck('richtige PIN: wahr, bleibt entsperrt', (await t.pinPruefen(PIN)) === true && t.bereit());
    ck('PIN im falschen Format: falsch, zählt nicht als Fehlversuch', (await t.pinPruefen('12')) === false && (await t.pinPruefen('abcdef')) === false && !(await M(t, s)).fehl);
    for (let i = 1; i <= 4; i++) {
      ck('Fehlversuch ' + i + ': falsch, Zähler ' + i + ', noch keine Wartezeit', (await t.pinPruefen('111111')) === false && (await M(t, s)).fehl === i && !(await M(t, s)).sperreBis && t.sperrRest() === 0, (await M(t, s)));
    }
    ck('nach 4 Fehlversuchen gilt die richtige PIN noch, Zähler zurück auf 0', (await t.pinPruefen(PIN)) === true && !(await M(t, s)).fehl && !(await M(t, s)).sperreBis, (await M(t, s)));
    for (let i = 1; i <= 5; i++) await t.pinPruefen('111111');
    const m5 = (await M(t, s));
    ck('5. Fehlversuch: Wartezeit 30 s gespeichert (Uhr und Laufzeituhr)', m5.fehl === 5 && m5.sperreBis === uhr + 30000 && t.sperrRest() === 30000, m5);
    ck('[pin-sperre] während der Wartezeit: auch die richtige PIN gilt nicht', (await t.pinPruefen(PIN)) === false);
    ck('[pin-sperre] während der Wartezeit: falsche PIN auch nicht, Zähler unverändert', (await t.pinPruefen('999999')) === false && (await M(t, s)).fehl === 5);
    uhr += 30001; lauf += 30001;
    ck('Wartezeit vorbei: falsche PIN → 6. Fehlversuch, Wartezeit 60 s', (await t.pinPruefen('111111')) === false && (await M(t, s)).fehl === 6 && (await M(t, s)).sperreBis === uhr + 60000, (await M(t, s)));
    uhr += 60001; lauf += 60001;
    ck('danach richtige PIN: wahr, Zähler und Wartezeit zurückgesetzt und gespeichert', (await t.pinPruefen(PIN)) === true && !(await M(t, s)).fehl && !(await M(t, s)).sperreBis && t.sperrRest() === 0, (await M(t, s)));
    // gesperrt (neu geöffnet): pinPruefen zählt auch dort, ohne zu entsperren
    const t2 = V.tresor(s.roh, opt());
    ck('neu geöffnet mit PIN: gesperrt', !t2.bereit() && t2.gesperrt());
    ck('gesperrt: falsche PIN zählt (im Speicher), bleibt gesperrt', (await t2.pinPruefen('121212')) === false && (await M(t2, s)).fehl === 1 && !t2.bereit(), (await M(t2, s)));
    ck('gesperrt: richtige PIN wahr, entsperrt aber nicht', (await t2.pinPruefen(PIN)) === true && !t2.bereit() && !(await M(t2, s)).fehl);
    ck('nach richtiger PIN zählt der nächste Fehlversuch wieder ab 1', (await t2.pinPruefen('454545')) === false && (await M(t2, s)).fehl === 1, (await M(t2, s)).fehl);
    await t2.pinPruefen(PIN);
    // Speicher kaputt während eines Fehlversuchs (gesperrt, Zähler wird direkt geschrieben): PIN gilt trotzdem nie
    {
      const s3 = speicher(s.mem); s3.roh.set = (k, v, fehlerRuf) => { if (fehlerRuf) fehlerRuf(); };
      const t3 = V.tresor(s3.roh, opt());
      ck('[pin-sperre] Speicherfehler beim Fehlversuch: falsche PIN bleibt falsch', (await t3.pinPruefen('565656')) === false && !t3.bereit());
    }
    // gleichzeitige Versuche umgehen die Wartezeit nicht
    for (let i = 0; i < 5; i++) await t2.pinPruefen('333333');
    const r = await Promise.all([t2.pinPruefen(PIN), t2.pinPruefen(PIN), t2.pinPruefen(PIN)]);
    ck('[pin-sperre] gleichzeitig gestartete Versuche während der Wartezeit: alle falsch', r.every((x) => x === false), r);
  }

  // ---------- Statistik im Speicher ----------
  {
    const s = speicher({}), t = V.tresor(s.roh, opt());
    ck('Statistik: anfangs keine', t.stat() === null);
    const st = { v: 1, an: true, m: { '2026-12': { leistung: { wg: 2 } } } };
    ck('Statistik speichern: wahr', t.statSetzen(st) === true);
    const x = t.stat();
    ck('Statistik lesen: gleicher Inhalt, eigene Kopie', JSON.stringify(x) === JSON.stringify(st) && x !== st && (x.m['2026-12'].leistung.wg = 9) && t.stat().m['2026-12'].leistung.wg === 2);
    ck('Statistik löschen (null)', t.statSetzen(null) === true && t.stat() === null);
    t.statSetzen(st); await t.fertig();
    await t.pinSetzen(PIN); await t.fertig();
    const t2 = V.tresor(s.roh, opt());
    ck('gesperrt: Statistik weder lesbar noch schreibbar', t2.stat() === null && t2.statSetzen({ v: 1, an: false, m: {} }) === false);
    ck('entsperrt: Statistik wieder da (verschlüsselt gespeichert)', (await t2.entsperren(PIN)).ok && JSON.stringify(t2.stat()) === JSON.stringify(st));
  }

  // ---------- Rückgängig nach dem Löschen ----------
  {
    const s = speicher({}), t = V.tresor(s.roh, opt());
    const a = t.aktiv().id; t.umbenennen(a, 'A'); t.set('lotse.state', '{"s":{"miete":1}}');
    const b = t.neu('B'); t.set('lotse.state', '{"s":{"miete":2}}');
    t.statSetzen({ v: 1, an: true, m: { x: 1 } });
    const sicher = t.sicherung();
    t.loeschen(b); await t.fertig();
    t.statSetzen({ v: 1, an: true, m: { x: 2 } });
    ck('gelöscht: nur noch A, A geöffnet', t.liste().map((v) => v.name).join() === 'A' && t.aktiv().id === a);
    ck('Rückgängig: B wieder da, geöffnet wie vorher, Angaben von B zurück', t.zurueck(sicher) === true && t.liste().map((v) => v.name).join() === 'A,B' && t.aktiv().id === b && holen(t, 'lotse.state') === '{"s":{"miete":2}}');
    ck('Rückgängig: Statistik bleibt beim Stand von jetzt', JSON.stringify(t.stat().m) === '{"x":2}', t.stat());
    t.statSetzen(null); const s2 = t.sicherung(); t.statSetzen({ v: 1, an: false, m: {} });
    t.zurueck(s2);
    ck('Rückgängig: Statistik von jetzt bleibt (auch wenn die Sicherung keine hatte)', t.stat() && t.stat().an === false);
    // aktiver Vorgang der Sicherung fehlt: erster wird geöffnet
    const kaputt = JSON.parse(JSON.stringify(t.sicherung())); kaputt.aktiv = 'gibt-es-nicht';
    ck('Sicherung mit unbekanntem offenen Vorgang: der erste wird geöffnet', t.zurueck(kaputt) === true && t.aktiv().id === t.liste()[0].id);
    ck('ungültige Sicherung: abgelehnt, nichts geändert', t.zurueck({ v: 1 }) === false && t.zurueck(null) === false && t.liste().length === 2);
    await t.fertig();
    await t.pinSetzen(PIN); await t.fertig();
    const vorher = s.mem['lotse.vorgaenge'];
    const t2 = V.tresor(s.roh, opt());
    ck('gesperrt: Rückgängig abgelehnt, Speicher unverändert', t2.zurueck(sicher) === false && s.mem['lotse.vorgaenge'] === vorher && t2.sicherung() === null);
  }
  console.log(fehl ? fehl + ' von ' + n + ' Prüfungen [kette-tresor] fehlgeschlagen' : 'OK [kette-tresor]: ' + n + ' Prüfungen');
  process.exit(fehl ? 1 : 0);
})().catch((e) => { console.log('FAIL [kette-tresor] Abbruch: ' + (e && e.stack || e)); process.exit(1); });
