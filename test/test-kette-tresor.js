// Prozesskette Speicher der Vorgänge [kette-tresor] (Mutationstest Abläufe, Issue #357, 14.12.2026): Statistik im Speicher, Rückgängig nach dem Löschen, auch bei einem Speicherstand, der sich nicht öffnen lässt.
// Fehlerart „Daten verloren oder fremder Stand zurückgeholt“ (zurueck/stat).
// Aufruf: node test/test-kette-tresor.js
'use strict';
const V = require('../src/vorgaenge.js'), ALT = require('./daten/speicher-alt-pin.json').ganz;
let n = 0, fehl = 0;
const ck = (name, c, x) => { n++; if (!c) { fehl++; console.log('FAIL [kette-tresor] ' + name + (x === undefined ? '' : ' -> ' + JSON.stringify(x).slice(0, 300))); } };
function speicher(start) {
  const mem = Object.assign({}, start), s = { mem };
  s.roh = { get: (k, cb) => cb(k in mem ? mem[k] : null), set: (k, v, f, ok) => { mem[k] = String(v); if (ok) ok(); }, remove: (k) => { delete mem[k]; } };
  return s;
}
let uhr = Date.UTC(2026, 11, 14, 10, 0, 0);
const opt = (x) => Object.assign({ jetzt: () => uhr }, x || {});
const holen = (t, k) => { let r; t.get(k, (v) => { r = v; }); return r; };

(async () => {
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
    const t2 = V.tresor(s.roh, opt()); await t2.fertig(); ck('neu geöffnet: Statistik wieder da', JSON.stringify(t2.stat()) === JSON.stringify(st));
    const a = speicher(ALT), t3 = V.tresor(a.roh, opt()); ck('alte Fassung: Statistik weder lesbar noch schreibbar', t3.stat() === null && t3.statSetzen({ v: 1, an: false, m: {} }) === false);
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
    const a2 = speicher(ALT), vorher = JSON.stringify(a2.mem), t2 = V.tresor(a2.roh, opt());
    ck('alte Fassung: Rückgängig abgelehnt, Speicher unverändert', t2.zurueck(sicher) === false && JSON.stringify(a2.mem) === vorher && t2.sicherung() === null);
  }
  console.log(fehl ? fehl + ' von ' + n + ' Prüfungen [kette-tresor] fehlgeschlagen' : 'OK [kette-tresor]: ' + n + ' Prüfungen');
  process.exit(fehl ? 1 : 0);
})().catch((e) => { console.log('FAIL [kette-tresor] Abbruch: ' + (e && e.stack || e)); process.exit(1); });
