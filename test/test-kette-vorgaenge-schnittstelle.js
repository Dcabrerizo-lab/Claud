// [kette-vorgaenge-schnittstelle] Schnittstelle des Tresors (src/vorgaenge.js) an den Rändern, die die Oberfläche selten trifft:
// Löschen eines unbekannten und des geöffneten Vorgangs, Uhrsprung, Rückgängig, Speicherstand einer alten Testfassung (nicht zu öffnen, nichts wird übernommen).
// Qualitätstor Punkt 3, Mutationstest Abläufe (Überlebende vorgaenge.js:90, :396, :397, :416, :491). Ohne Browser, WebCrypto aus Node.
// Aufruf: node test/test-kette-vorgaenge-schnittstelle.js
'use strict';
const V = require('../src/vorgaenge.js'), ALT = require('./daten/speicher-alt-pin.json').ganz;
let n = 0, fehler = 0;
const ck = (name, ok, info) => { n++; if (!ok) { fehler++; console.log('FEHLER [kette-vorgaenge-schnittstelle] ' + name + (info !== undefined ? ' -> ' + JSON.stringify(info).slice(0, 600) : '')); } };
function speicher() {
  const mem = {};
  return { mem, roh: { get: (k, cb) => cb(k in mem ? mem[k] : null), set: (k, v, f, ok) => { mem[k] = String(v); if (ok) ok(); }, remove: (k) => { delete mem[k]; } } };
}
const oeffne = (s) => V.tresor(s.roh, { fehler: () => {} });
const holen = (t, k) => { let r; t.get(k, (v) => { r = v; }); return r; };

(async () => {
  // Löschen
  {
    const s = speicher(), t = oeffne(s);
    t.neu('A'); t.set('lotse.state', '{"wer":"A"}'); t.neu('B'); t.set('lotse.state', '{"wer":"B"}'); await t.fertig();
    const vorher = t.liste().map((v) => v.name).join();
    ck('Löschen eines unbekannten Vorgangs: false, nichts ändert sich', t.loeschen('gibtsnicht') === false && t.liste().map((v) => v.name).join() === vorher, [vorher]);
    const a = t.liste().find((v) => v.name === 'A').id;
    ck('Löschen eines vorhandenen Vorgangs: true, er ist weg', t.loeschen(a) === true && !t.liste().some((v) => v.name === 'A'));
    await t.fertig();
    ck('Nach dem Löschen eines anderen Vorgangs bleiben die Angaben des geöffneten im Gerätespeicher ', s.mem['lotse.state'] === '{"wer":"B"}', s.mem['lotse.state']);
    t.oeffnen(t.liste().find((v) => v.name === 'B').id); await t.fertig();
    t.neu('C'); t.set('lotse.state', '{"wer":"C"}'); await t.fertig();
    ck('neuer Vorgang C: seine Angaben im Gerätespeicher', s.mem['lotse.state'] === '{"wer":"C"}', s.mem['lotse.state']);
    t.loeschen(t.aktiv().id); await t.fertig();
    const jetzt = holen(t, 'lotse.state');
    ck('Geöffneten Vorgang löschen: Gerätespeicher zeigt genau die Angaben des jetzt geöffneten Vorgangs, nichts vom gelöschten', (s.mem['lotse.state'] == null ? null : s.mem['lotse.state']) === (jetzt == null ? null : jetzt) && !JSON.stringify(s.mem).includes('"wer":"C"'), [s.mem['lotse.state'], jetzt]);
  }
  // Uhr springt beim Start weit vor (über 1 Jahr) und „automatisch löschen“ ist an: erst fragen, nie still löschen
  {
    const TAG = 86400000; let uhr = Date.parse('2026-12-14T10:00:00Z');
    const s = speicher(), mk = (sprung) => V.tresor(s.roh, { fehler: () => {}, jetzt: () => uhr, sprung });
    let t = mk(null);
    t.neu('Alt'); t.set('lotse.state', '{"wer":"Alt"}'); t.tage(30); await t.fertig();
    uhr += 400 * TAG;
    let gefragt = 0, ja = null;
    t = mk((weiter) => { gefragt++; ja = weiter; }); await t.fertig();
    ck('Uhrsprung beim Start mit „automatisch löschen“: Rückfrage, noch nichts gelöscht', gefragt === 1 && t.liste().some((v) => v.name === 'Alt'), [gefragt, t.liste().map((v) => v.name)]);
    ja(); await t.fertig();
    ck('nach „Ja“: abgelaufener Vorgang gelöscht', !t.liste().some((v) => v.name === 'Alt'), t.liste().map((v) => v.name));
    // im laufenden Betrieb (nicht beim Start): Einstellung ändern fragt nicht
    uhr += 400 * TAG; gefragt = 0; t.tage(90); await t.fertig();
    ck('im laufenden Betrieb keine Rückfrage zum Uhrsprung', gefragt === 0, gefragt);
    // ohne „automatisch löschen“: kein Uhrsprung-Dialog
    const s2 = speicher(); let uhr2 = Date.parse('2026-12-14T10:00:00Z'), g2 = 0;
    let t2 = V.tresor(s2.roh, { fehler: () => {}, jetzt: () => uhr2 });
    t2.neu('X'); await t2.fertig(); uhr2 += 400 * TAG;
    t2 = V.tresor(s2.roh, { fehler: () => {}, jetzt: () => uhr2, sprung: () => { g2++; } }); await t2.fertig();
    ck('ohne „automatisch löschen“: keine Rückfrage, nichts gelöscht', g2 === 0 && t2.liste().some((v) => v.name === 'X'), [g2]);
    // ohne Rückfrage-Funktion (sprung fehlt): wie bisher löschen, keine Ausnahme
    const s3 = speicher(); let uhr3 = Date.parse('2026-12-14T10:00:00Z');
    let t3 = V.tresor(s3.roh, { fehler: () => {}, jetzt: () => uhr3 });
    t3.neu('Y'); t3.tage(30); await t3.fertig(); uhr3 += 400 * TAG;
    t3 = V.tresor(s3.roh, { fehler: () => {}, jetzt: () => uhr3 }); await t3.fertig();
    ck('ohne Rückfrage-Funktion: abgelaufener Vorgang gelöscht', !t3.liste().some((v) => v.name === 'Y'), t3.liste().map((v) => v.name));
  }
  // Rückgängig (sicherung/zurueck): nur der gelöschte Vorgang kommt zurück, was inzwischen in
  // anderen geändert wurde, bleibt (Prüfer-Fund #394; bis 19.12.2026 überschrieb das Abbild auch die übrigen Vorgänge)
  {
    const s = speicher(), t = oeffne(s);
    const b = t.neu('B'); t.set('lotse.state', '{"wer":"B"}'); t.neu('A'); t.set('lotse.state', '{"stand":"alt"}'); await t.fertig();
    const a = t.aktiv().id, alt = t.sicherung();
    ck('A löschen: B oder ein anderer ist offen', t.loeschen(a) === true && t.aktiv().id !== a); t.oeffnen(b); t.umbenennen(b, 'B neu'); t.set('lotse.state', '{"wer":"B","neu":1}'); await t.fertig();
    ck('Rückgängig klappt', t.zurueck(alt) === true); await t.fertig();
    ck('nach Rückgängig: A wieder geöffnet, Stand im Tresor und im Gerätespeicher', t.aktiv().id === a && holen(t, 'lotse.state') === '{"stand":"alt"}' && s.mem['lotse.state'] === '{"stand":"alt"}', [holen(t, 'lotse.state'), s.mem['lotse.state']]);
    t.oeffnen(b); await t.fertig(); ck('… Änderungen und neuer Name in B bleiben', t.aktiv().name === 'B neu' && holen(t, 'lotse.state') === '{"wer":"B","neu":1}', [t.aktiv().name, holen(t, 'lotse.state')]);
  }
  // Speicherstand einer alten Testfassung mit PIN: nicht bereit, nichts wird übernommen, geändert oder gelöscht
  {
    const s = speicher(); Object.assign(s.mem, JSON.parse(JSON.stringify(ALT))); const vorher = JSON.stringify(s.mem), t = oeffne(s); await t.fertig();
    ck('alte Fassung: gemeldet, nicht bereit', t.alteFassung() && !t.bereit() && !t.liste().length);
    const r = [t.tage(30), t.set('lotse.state', '{"x":1}'), t.neu('X'), t.oeffnen('x'), t.loeschen('x'), t.importieren('Y', { 'lotse.state': '{}' }), t.umbenennen('x', 'y'), t.alteLoeschen(), t.sicherung()]; await t.fertig();
    ck('alte Fassung: jeder Schreibweg abgelehnt, Speicher Zeichen für Zeichen gleich', r.every((x) => !x) && JSON.stringify(s.mem) === vorher, r);
    await t.allesLoeschen(); await t.fertig(); ck('erst „Alles löschen“ macht den Tresor frei', t.bereit() && !t.alteFassung() && t.set('lotse.state', '{"x":1}') === true);
  }
  console.log((fehler ? 'FEHLER: ' : 'OK: ') + '[kette-vorgaenge-schnittstelle] ' + (n - fehler) + ' von ' + n + ' Prüfungen bestanden');
  process.exit(fehler ? 1 : 0);
})().catch((e) => { console.log('ABSTURZ', e.stack); process.exit(1); });
