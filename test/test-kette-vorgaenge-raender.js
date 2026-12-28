// [kette-vorgaenge-raender] Tresor (src/vorgaenge.js): Ränder, die die Oberfläche selten trifft (Qualitätstor Punkt 3, Mutationstest Abläufe,
// unverändertes Setzen, Öffnen unbekannter Vorgänge, Weitergabe ohne Daten, letzter Öffnungstag). Ohne Browser.
// Aufruf: node test/test-kette-vorgaenge-raender.js
'use strict';
const V = require('../src/vorgaenge.js');
let n = 0, fehler = 0;
const ck = (name, ok, info) => { n++; if (!ok) { fehler++; console.log('FEHLER [kette-vorgaenge-raender] ' + name + (info !== undefined ? ' -> ' + JSON.stringify(info).slice(0, 600) : '')); } };
function speicher() {
  const mem = {};
  return { mem, roh: { get: (k, cb) => cb(k in mem ? mem[k] : null), set: (k, v, f, ok) => { mem[k] = String(v); if (ok) ok(); }, remove: (k) => { delete mem[k]; } } };
}
const TAG = 864e5;
const oeffne = (s, o) => V.tresor(s.roh, Object.assign({ fehler: () => {} }, o || {}));
const holen = (t, k) => { let r; t.get(k, (v) => { r = v; }); return r; };
const meta = (s) => { const k = Object.keys(s.mem).find((x) => /vorg/i.test(x) && s.mem[x].startsWith('{"v":')); return k ? JSON.parse(s.mem[k]) : null; };

(async () => {
  // 1. „Automatisch löschen“: Springt die Geräteuhr um mehr als ein Jahr vor, wird beim Start erst nachgefragt. Gegenprobe: echter Ablauf → gelöscht
  for (const sprung of [true, false]) {
    let uhr = Date.UTC(2026, 11, 14), gefragt = 0; const s = speicher(); let t = oeffne(s, { jetzt: () => uhr });
    t.neu('A'); t.set('lotse.state', '{"wer":"A"}'); t.tage(30); await t.fertig(); ck('letzter Öffnungstag gespeichert', meta(s) && meta(s).zuletzt > 0, meta(s));
    uhr += sprung ? 2 * 365 * TAG : 40 * TAG; t = oeffne(s, { jetzt: () => uhr, sprung: () => { gefragt++; } }); await t.fertig();
    if (sprung) ck('Uhr um 2 Jahre vor: gefragt, nichts gelöscht', gefragt === 1 && t.liste().some((v) => v.name === 'A')); else ck('Gegenprobe: echter Ablauf nach 40 Tagen: gelöscht, ohne Frage', !gefragt && !t.liste().some((v) => v.name === 'A'));
  }
  // 4. Unverändert setzen: true (kein Fehler); Öffnen eines unbekannten oder des schon geöffneten Vorgangs: false, nichts ändert sich
  {
    const s = speicher(), t = oeffne(s);
    t.neu('A'); t.set('lotse.state', '{"wer":"A"}'); await t.fertig();
    ck('gleichen Wert noch einmal setzen: true', t.set('lotse.state', '{"wer":"A"}') === true);
    ck('Wert ändern: true', t.set('lotse.state', '{"wer":"A2"}') === true && holen(t, 'lotse.state') === '{"wer":"A2"}');
    t.neu('B'); await t.fertig();
    const b = t.aktiv().id;
    let r, fe = null; try { r = t.oeffnen('gibtsnicht'); } catch (e) { fe = e; }
    ck('unbekannten Vorgang öffnen: false, kein Fehler, B bleibt geöffnet', !fe && r === false && t.aktiv().id === b, [r, fe && fe.message]);
    ck('schon geöffneten Vorgang öffnen: false', t.oeffnen(b) === false && t.aktiv().id === b);
    const a = t.liste().find((v) => v.name === 'A').id;
    ck('anderen Vorgang öffnen: true', t.oeffnen(a) === true && t.aktiv().id === a);
  }
  // 5. Weitergabe ohne Daten: importieren gibt null, kein Fehler, kein neuer Vorgang
  {
    const s = speicher(), t = oeffne(s);
    t.neu('A'); await t.fertig();
    const anzahl = t.liste().length;
    for (const [name, d] of [['null', null], ['Text', 'kein Objekt'], ['leer', {}], ['fremde Schlüssel', { fremd: 'x' }]]) {
      let r, fe = null; try { r = t.importieren('X', d); } catch (e) { fe = e; }
      ck(`importieren mit ${name}: null, kein Fehler, kein neuer Vorgang`, !fe && r === null && t.liste().length === anzahl, [r, fe && fe.message]);
    }
    const id = t.importieren('Y', { 'lotse.state': '{"wer":"Y"}' });
    ck('Gegenprobe: importieren mit gültigen Daten legt einen Vorgang an', !!id && t.liste().length === anzahl + 1);
  }
  console.log((fehler ? 'FEHLER: ' : 'OK: ') + '[kette-vorgaenge-raender] ' + (n - fehler) + ' von ' + n + ' Prüfungen bestanden');
  process.exit(fehler ? 1 : 0);
})().catch((e) => { console.log('ABSTURZ', e.stack); process.exit(1); });
