// [kette-vorgaenge-schnittstelle] Schnittstelle des Tresors (src/vorgaenge.js) an den Rändern, die die Oberfläche selten trifft:
// Löschen eines unbekannten Vorgangs, PIN-Öffnen eines nicht gesperrten, unbekannten oder schon geöffneten Vorgangs, Sperre aufheben beim
// geöffneten Vorgang (Klartext-Angaben danach wieder da), Löschen mit und ohne Geräte-PIN (nie Klartext bei Geräte-PIN).
// Qualitätstor Punkt 3, Mutationstest Abläufe (Überlebende vorgaenge.js:90, :396, :397, :416, :491). Ohne Browser, WebCrypto aus Node.
// Aufruf: node test/test-kette-vorgaenge-schnittstelle.js
'use strict';
const V = require('../src/vorgaenge.js');
let n = 0, fehler = 0;
const ck = (name, ok, info) => { n++; if (!ok) { fehler++; console.log('FEHLER [kette-vorgaenge-schnittstelle] ' + name + (info !== undefined ? ' -> ' + JSON.stringify(info).slice(0, 600) : '')); } };
function speicher() {
  const mem = {};
  return { mem, roh: { get: (k, cb) => cb(k in mem ? mem[k] : null), set: (k, v, f, ok) => { mem[k] = String(v); if (ok) ok(); }, remove: (k) => { delete mem[k]; } } };
}
const oeffne = (s) => V.tresor(s.roh, { iter: 2000, gesperrt: () => {}, fehler: () => {} });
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
    ck('Nach dem Löschen eines anderen Vorgangs bleiben die Angaben des geöffneten im Gerätespeicher (Klartext, ohne PIN)', s.mem['lotse.state'] === '{"wer":"B"}', s.mem['lotse.state']);
    t.oeffnen(t.liste().find((v) => v.name === 'B').id); await t.fertig();
    t.neu('C'); t.set('lotse.state', '{"wer":"C"}'); await t.fertig();
    ck('neuer Vorgang C: seine Angaben im Gerätespeicher', s.mem['lotse.state'] === '{"wer":"C"}', s.mem['lotse.state']);
    t.loeschen(t.aktiv().id); await t.fertig();
    const jetzt = holen(t, 'lotse.state');
    ck('Geöffneten Vorgang löschen: Gerätespeicher zeigt genau die Angaben des jetzt geöffneten Vorgangs, nichts vom gelöschten', (s.mem['lotse.state'] == null ? null : s.mem['lotse.state']) === (jetzt == null ? null : jetzt) && !JSON.stringify(s.mem).includes('"wer":"C"'), [s.mem['lotse.state'], jetzt]);
  }
  // Einzelnen Vorgang sperren / öffnen / Sperre aufheben
  {
    const s = speicher(), t = oeffne(s);
    t.neu('Offen'); t.set('lotse.state', '{"wer":"O"}'); t.neu('Geheim'); t.set('lotse.state', '{"wer":"G"}'); await t.fertig();
    const g = t.aktiv().id, o = t.liste().find((v) => v.name === 'Offen').id;
    t.oeffnen(o); await t.fertig();
    ck('gOeffnen eines nicht gesperrten Vorgangs: ok false', (await t.gOeffnen(o, '482913')).ok === false);
    ck('gOeffnen eines unbekannten Vorgangs: ok false', (await t.gOeffnen('gibtsnicht', '482913')).ok === false);
    ck('sperren klappt', (await t.gSperren(g, '482913', '')) === true);
    await t.fertig();
    ck('gesperrt: Name nicht lesbar, Angaben nicht im Speicher', !JSON.stringify(s.mem).includes('Geheim') && !JSON.stringify(s.mem).includes('"wer":"G"'));
    ck('gOeffnen mit falscher PIN: ok false', (await t.gOeffnen(g, '000000')).ok === false);
    ck('gOeffnen mit richtiger PIN: ok true', (await t.gOeffnen(g, '482913')).ok === true);
    ck('schon geöffnet: gOeffnen gibt ok true auch ohne neue PIN-Prüfung', (await t.gOeffnen(g, '000000')).ok === true);
    t.oeffnen(g); await t.fertig();
    ck('geöffneter gesperrter Vorgang: Angaben im Tresor lesbar, aber nicht im Klartext im Gerätespeicher', holen(t, 'lotse.state') === '{"wer":"G"}' && s.mem['lotse.state'] !== '{"wer":"G"}', s.mem['lotse.state']);
    const r = await t.gAufheben(g, '482913'); await t.fertig();
    ck('Sperre aufheben beim geöffneten Vorgang: ok, Name wieder da, Angaben wieder im Gerätespeicher', r && r.ok === true && t.liste().some((v) => v.name === 'Geheim') && s.mem['lotse.state'] === '{"wer":"G"}', [r, s.mem['lotse.state']]);
    // Aufheben eines anderen (nicht geöffneten) Vorgangs: Angaben des geöffneten bleiben unverändert im Klartext
    ck('sperren B erneut', (await t.gSperren(o, '482913', '')) === true); await t.fertig();
    await t.gAufheben(o, '482913'); await t.fertig();
    ck('Sperre eines anderen Vorgangs aufheben: im Gerätespeicher bleiben die Angaben des geöffneten', s.mem['lotse.state'] === '{"wer":"G"}', s.mem['lotse.state']);
  }
  // Geräte-PIN: nie Klartext, auch nicht nach Löschen des geöffneten Vorgangs
  {
    const s = speicher(), t = oeffne(s);
    t.neu('A'); t.set('lotse.state', '{"wer":"A"}'); t.neu('B'); t.set('lotse.state', '{"wer":"B"}'); await t.fertig();
    ck('Geräte-PIN setzen', (await t.pinSetzen('482913')) !== false); await t.fertig();
    t.loeschen(t.aktiv().id); await t.fertig();
    ck('Geräte-PIN an: nach dem Löschen des geöffneten Vorgangs keine Angaben im Klartext', !('lotse.state' in s.mem) && !JSON.stringify(s.mem).includes('"wer":"A"'), Object.keys(s.mem));
    const andere = t.liste()[0].id; t.neu('C'); await t.fertig(); t.loeschen(andere); await t.fertig();
    ck('Geräte-PIN an: Löschen eines anderen Vorgangs schreibt keinen Klartext', !('lotse.state' in s.mem), Object.keys(s.mem));
  }
  // Uhr springt beim Start weit vor (über 1 Jahr) und „automatisch löschen“ ist an: erst fragen, nie still löschen
  {
    const TAG = 86400000; let uhr = Date.parse('2026-12-14T10:00:00Z');
    const s = speicher(), mk = (sprung) => V.tresor(s.roh, { iter: 2000, gesperrt: () => {}, fehler: () => {}, jetzt: () => uhr, sprung });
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
    let t2 = V.tresor(s2.roh, { iter: 2000, gesperrt: () => {}, fehler: () => {}, jetzt: () => uhr2 });
    t2.neu('X'); await t2.fertig(); uhr2 += 400 * TAG;
    t2 = V.tresor(s2.roh, { iter: 2000, gesperrt: () => {}, fehler: () => {}, jetzt: () => uhr2, sprung: () => { g2++; } }); await t2.fertig();
    ck('ohne „automatisch löschen“: keine Rückfrage, nichts gelöscht', g2 === 0 && t2.liste().some((v) => v.name === 'X'), [g2]);
    // ohne Rückfrage-Funktion (sprung fehlt): wie bisher löschen, keine Ausnahme
    const s3 = speicher(); let uhr3 = Date.parse('2026-12-14T10:00:00Z');
    let t3 = V.tresor(s3.roh, { iter: 2000, gesperrt: () => {}, fehler: () => {}, jetzt: () => uhr3 });
    t3.neu('Y'); t3.tage(30); await t3.fertig(); uhr3 += 400 * TAG;
    t3 = V.tresor(s3.roh, { iter: 2000, gesperrt: () => {}, fehler: () => {}, jetzt: () => uhr3 }); await t3.fertig();
    ck('ohne Rückfrage-Funktion: abgelaufener Vorgang gelöscht', !t3.liste().some((v) => v.name === 'Y'), t3.liste().map((v) => v.name));
  }
  // oeffneGesperrt (Klient-Blatt): nicht gesperrter Vorgang → eigener Fehler „nicht gesperrt“ (keine PIN-Prüfung, kein Fehlversuch)
  {
    const s = speicher(), t = oeffne(s);
    t.neu('Offen'); await t.fertig();
    let fe = null; try { await t.oeffneGesperrt(t.aktiv().id, '482913'); } catch (e) { fe = e; }
    ck('oeffneGesperrt eines nicht gesperrten Vorgangs: Fehler „nicht gesperrt“', fe && fe.message === 'nicht gesperrt', fe && fe.message);
    let fu = null; try { await t.oeffneGesperrt('gibtsnicht', '482913'); } catch (e) { fu = e; }
    ck('oeffneGesperrt eines unbekannten Vorgangs: Fehler „nicht gesperrt“', fu && fu.message === 'nicht gesperrt', fu && fu.message);
  }
  // Rückgängig (sicherung/zurueck) ohne Geräte-PIN: nur der gelöschte Vorgang kommt zurück (mit Klartext im Gerätespeicher), was inzwischen in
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
  // Gesperrter Tresor (Geräte-PIN, noch nicht entsperrt): „automatisch löschen“ wird nicht übernommen
  {
    const s = speicher(); let t = oeffne(s);
    t.neu('A'); await t.fertig(); await t.pinSetzen('482913'); await t.fertig();
    t = oeffne(s); await t.fertig();
    ck('neu geladen mit Geräte-PIN: gesperrt, nicht bereit', t.gesperrt() && !t.bereit());
    ck('gesperrt: tage(30) wird nicht übernommen (0)', t.tage(30) === 0 && t.tage() === 0, [t.tage()]);
    // 5 falsche PINs → Wartezeit: auch die richtige PIN öffnet erst danach (ok false mit Wartezeit, weiter gesperrt)
    for (let i = 0; i < 5; i++) await t.entsperren('000000');
    const w = await t.entsperren('482913'); await t.fertig();
    ck('Wartezeit nach 5 Fehlversuchen: richtige PIN → ok false mit Wartezeit, Tresor bleibt gesperrt', w && w.ok === false && w.warten > 0 && !t.bereit(), w);
    const t2 = oeffne(s); await t2.fertig();
    const w2 = await t2.entsperren('482913');
    ck('Wartezeit gilt auch nach Neustart', w2 && w2.ok === false && w2.warten > 0 && !t2.bereit(), w2);
  }
  console.log((fehler ? 'FEHLER: ' : 'OK: ') + '[kette-vorgaenge-schnittstelle] ' + (n - fehler) + ' von ' + n + ' Prüfungen bestanden');
  process.exit(fehler ? 1 : 0);
})().catch((e) => { console.log('ABSTURZ', e.stack); process.exit(1); });
