// [vorgang-speichern] Fehlerart „stiller Datenverlust beim Speichern“ (Fund 15.12.2026, Fehlerstufe ernst): Scheitert ein Schreibschritt
// (Gerätespeicher voll/gesperrt), darf der neue Stand nicht verloren gehen: er bleibt im Arbeitsspeicher, die App meldet
// deutlich „nicht gesichert … nicht schließen … Erneut versuchen“, jedes weitere Speichern und „Erneut versuchen“ holt es nach, danach ist
// der Stand auch nach einem Neustart da. Gegenprobe: normales Speichern meldet nichts. Dazu die App: Meldung mit Knopf, Knopf holt nach, Meldung weg.
// Aufruf: node test/test-vorgang-speichern.js (vorher UMFANG=start node scripts/build.js)
'use strict';
const V = require('../src/vorgaenge.js');
const H = require('./kette-bild/hilfe.js');
const T = require('./profi-testlizenz.js');
const { check, ende } = H.pruefer('[vorgang-speichern]');
const { warte } = H;

// Gerätespeicher mit Schalter „voll“ (set ruft den Fehlerweg)
function speicher() {
  const mem = {}; const s = { mem, voll: false };
  s.roh = { get: (k, cb) => cb(k in mem ? mem[k] : null), set: (k, v, f, ok) => { if (s.voll) { if (f) f(); return; } mem[k] = String(v); if (ok) ok(); }, remove: (k) => { delete mem[k]; } };
  return s;
}
function oeffne(s, mel) { return V.tresor(s.roh, { fehler: () => { mel.fehler++; }, gesichert: () => { mel.gesichert++; } }); }
const holen = (t, k) => { let r; t.get(k, (v) => { r = v; }); return r; };

(async () => {
  // 5. Gerätespeicher voll: Stand bleibt, nachholen (auch die Angaben unter den bisherigen Schlüsseln), Neustart zeigt ihn
  {
    const s = speicher(), mel = { fehler: 0, gesichert: 0 }; let t = oeffne(s, mel);
    t.neu('A'); t.set('lotse.state', '{"v":1}'); await t.fertig();
    s.voll = true;
    t.set('lotse.state', '{"v":2}'); await t.fertig();
    check('Speicher voll: gemeldet, ungesichert, Stand im Arbeitsspeicher', mel.fehler > 0 && t.ungesichert() && holen(t, 'lotse.state') === '{"v":2}', mel);
    check('Speicher voll: noch alter Stand im Gerätespeicher', s.mem['lotse.state'] === '{"v":1}');
    const nochVoll = await t.nochmal();
    check('Erneut versuchen bei noch vollem Speicher: false, weiter ungesichert', nochVoll === false && t.ungesichert());
    s.voll = false;
    check('Erneut versuchen nach Platz: true, gesichert gemeldet', (await t.nochmal()) === true && !t.ungesichert() && mel.gesichert > 0);
    t = oeffne(s, { fehler: 0, gesichert: 0 }); await t.fertig();
    check('Neustart: neuester Stand', holen(t, 'lotse.state') === '{"v":2}' && s.mem['lotse.state'] === '{"v":2}', s.mem['lotse.state']);
  }
  // 6. Gegenprobe: normales Speichern meldet weder Fehler noch „gesichert“
  {
    const s = speicher(), mel = { fehler: 0, gesichert: 0 }, t = oeffne(s, mel);
    t.neu('A'); t.set('lotse.state', '{"v":1}'); await t.fertig(); t.set('lotse.state', '{"v":2}'); await t.fertig();
    check('Gegenprobe: kein Fehler, nicht ungesichert, keine Meldung', mel.fehler === 0 && mel.gesichert === 0 && !t.ungesichert(), mel);
  }

  // 7. App (SoLo Start): Meldung mit „Erneut versuchen“, Knopf holt nach, Meldung weg
  {
    let voll = false;
    const A = H.starte('solo-start.html', { crypto: T.webcrypto, setFehler: () => voll }); await warte(80);
    const { $ } = A;
    A.w.__solo.lang('de');
    A.w.__solo.set({ adults: 1, kids: 0, miete: 500, bezug: {} }); A.w.__solo.speichern(); await warte(50);
    voll = true;
    A.w.__solo.set({ adults: 2, kids: 0, miete: 700, bezug: {} }); A.w.__solo.speichern(); await warte(80);
    const f = $('vgFehler');
    check('App, Speicher voll: Meldung sichtbar, deutlicher Text, Knopf „Erneut versuchen“', f && !f.hidden && /nicht gesichert werden/.test(f.textContent) && /nicht schließen/.test(f.textContent) && !!$('vgNochmal'), f && f.textContent);
    A.klick('vgNochmal'); await warte(80);
    check('Erneut versuchen bei noch vollem Speicher: Meldung bleibt, Knopf wieder bedienbar', f && !f.hidden && $('vgNochmal') && !$('vgNochmal').disabled);
    voll = false;
    A.klick('vgNochmal'); await warte(120);
    check('Erneut versuchen mit Platz: Meldung weg', f.hidden, f.textContent);
    check('… neuer Stand im Gerätespeicher', /"adults":2/.test(A.mem['lotse.state'] || ''), (A.mem['lotse.state'] || '').slice(0, 120));
    check('App: keine Skriptfehler', !A.errors.length, A.errors);
    A.w.close();
  }
  // ===== Prüfer-Fund #379 =====
  // 9. [vorgang-speichern-async] ernst: Gerätespeicher schreibt asynchron nacheinander; der große Datenschlüssel scheitert, der kleine
  //    lotse.vorgaenge gelingt danach → nie „gesichert“, Angabe bleibt im Arbeitsspeicher, Nachholen schreibt sie
  {
    const mem = {}; let voll = false, schlange = Promise.resolve();
    const roh = { get: (k, cb) => cb(k in mem ? mem[k] : null), remove: (k) => { delete mem[k]; },
      set: (k, v, f, ok) => { schlange = schlange.then(() => new Promise((r) => setTimeout(r, 5))).then(() => { if (voll && k !== V.SCHLUESSEL) { if (f) f(); return; } mem[k] = String(v); if (ok) ok(); }); } };
    const mel = { fehler: 0, gesichert: 0 }, t = V.tresor(roh, { fehler: () => { mel.fehler++; }, gesichert: () => { mel.gesichert++; } });
    t.neu('A'); t.set('lotse.state', '{"v":1}'); await t.fertig(); await warte(40);
    voll = true;
    t.set('lotse.state', '{"v":2,"gross":"' + 'x'.repeat(2000) + '"}'); await t.fertig(); await warte(60); await t.fertig(); await warte(40);
    check('[vorgang-speichern-async] Datenschlüssel scheitert asynchron, lotse.vorgaenge gelingt: weiter ungesichert, nie „gesichert“', mel.fehler > 0 && t.ungesichert() && mel.gesichert === 0, mel);
    check('[vorgang-speichern-async] … Gerätespeicher hat noch den alten Stand, Arbeitsspeicher den neuen', mem['lotse.state'] === '{"v":1}' && /"v":2/.test(holen(t, 'lotse.state')));
    voll = false;
    const ok = await t.nochmal(); await warte(40);
    check('[vorgang-speichern-async] Nachholen: gesichert, neuer Stand im Gerätespeicher', ok === true && !t.ungesichert() && /"v":2/.test(mem['lotse.state'] || ''), [ok, (mem['lotse.state'] || '').slice(0, 20)]);
  }
  // Alles löschen, während etwas ungesichert ist: Meldung weg, App bedienbar
  {
    let voll = false; const A = H.starte('solo-start.html', { crypto: T.webcrypto, setFehler: () => voll }); await warte(80); A.w.__solo.lang('de'); A.w.__solo.set({ adults: 1, kids: 0, miete: 500, bezug: {} }); A.w.__solo.speichern(); await warte(50);
    voll = true; A.w.__solo.set({ adults: 2, kids: 0, miete: 777, bezug: {} }); A.w.__solo.speichern(); await warte(80); check('Vorbedingung: Meldung da', A.$('vgFehler') && !A.$('vgFehler').hidden);
    voll = false; A.w.__solo.loeschen(true); await warte(120); check('Alles löschen: Meldung weg, App bedienbar', A.$('vgFehler').hidden && !A.$('inhalt').hidden && !A.$('app').inert); check('… keine Skriptfehler', !A.errors.length, A.errors); A.w.close();
  }
  ende();
})().catch((e) => { console.log('ABSTURZ', e.stack); process.exit(1); });
