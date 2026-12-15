// [vorgang-speichern] Fehlerart „stiller Datenverlust beim Speichern“ (Fund 15.12.2026, Fehlerstufe ernst): Scheitert ein Schreibschritt
// (Verschlüsseln, Gerätespeicher voll/gesperrt), darf der neue Stand nicht verloren gehen: er bleibt im Arbeitsspeicher, die App meldet
// deutlich „nicht gesichert … nicht schließen … Erneut versuchen“, jedes weitere Speichern und „Erneut versuchen“ holt es nach, danach ist
// der Stand auch nach einem Neustart da. Je Speicherpfad: einzeln gesperrter Vorgang (geöffnet und beim Wechsel), Geräte-PIN, ohne PIN
// (Gerätespeicher voll). Gegenprobe: normales Speichern meldet nichts. Dazu die App: Meldung mit Knopf, Knopf holt nach, Meldung weg;
// Sperren lädt nicht neu, solange etwas nicht gesichert ist (sonst wäre es weg), und sperrt nach dem Gelingen.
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
// Verschlüsseln an/aus (WebCrypto aus Node)
const sub = globalThis.crypto.subtle, echtEnc = sub.encrypt;
const verschluesselnKaputt = (an) => { sub.encrypt = an ? () => Promise.reject(new Error('Test: Verschlüsseln geht nicht')) : echtEnc; };
function oeffne(s, mel) { return V.tresor(s.roh, { iter: 2000, gesperrt: () => {}, fehler: () => { mel.fehler++; }, gesichert: () => { mel.gesichert++; } }); }
const holen = (t, k) => { let r; t.get(k, (v) => { r = v; }); return r; };

(async () => {
  // 1. Einzeln gesperrter Vorgang ist geöffnet, Verschlüsseln scheitert: Stand bleibt, Meldung, nachholen
  {
    const s = speicher(), mel = { fehler: 0, gesichert: 0 }, t = oeffne(s, mel);
    t.neu('Offen'); t.neu('Geheim'); t.set('lotse.state', '{"v":1}'); await t.fertig();
    const g = t.aktiv().id, o = t.liste().find((v) => v.name === 'Offen').id;
    await t.gSperren(g, '482913', ''); await t.fertig();
    await t.gOeffnen(g, '482913'); await t.fertig();
    verschluesselnKaputt(true);
    t.set('lotse.state', '{"v":2}'); await t.fertig();
    check('gesperrt+geöffnet, Verschlüsseln scheitert: Fehler gemeldet, ungesichert', mel.fehler > 0 && t.ungesichert(), mel);
    check('… neuer Stand im Arbeitsspeicher', holen(t, 'lotse.state') === '{"v":2}');
    // 2. Wechsel zu einem anderen Vorgang, während Verschlüsseln weiter scheitert: der Stand darf nicht weggeworfen werden
    t.oeffnen(o); await t.fertig();
    check('Wechsel bei scheiterndem Verschlüsseln: weiterhin ungesichert (nicht still verworfen)', t.ungesichert());
    verschluesselnKaputt(false);
    const ok = await t.nochmal();
    check('Erneut versuchen: gelingt, gesichert gemeldet', ok === true && !t.ungesichert() && mel.gesichert > 0, [ok, mel]);
    const r = await t.gOeffnen(g, '482913'); await t.fertig(); t.oeffnen(g); await t.fertig();
    check('gesperrten Vorgang wieder öffnen: neuester Stand {"v":2}', r.ok && holen(t, 'lotse.state') === '{"v":2}', holen(t, 'lotse.state'));
    // Neustart: Stand auch im Gerätespeicher
    const t2 = oeffne(s, { fehler: 0, gesichert: 0 }); await t2.fertig();
    await t2.gOeffnen(g, '482913'); t2.oeffnen(g); await t2.fertig();
    check('nach Neustart: neuester Stand {"v":2} gespeichert', holen(t2, 'lotse.state') === '{"v":2}', holen(t2, 'lotse.state'));
  }
  // 3. Wechsel weg vom geöffneten gesperrten Vorgang, Verschlüsseln scheitert genau dann; wieder öffnen VOR dem Nachholen: neuester Stand
  {
    const s = speicher(), mel = { fehler: 0, gesichert: 0 }, t = oeffne(s, mel);
    t.neu('Offen'); t.neu('Geheim'); t.set('lotse.state', '{"v":1}'); await t.fertig();
    const g = t.aktiv().id, o = t.liste().find((v) => v.name === 'Offen').id;
    await t.gSperren(g, '482913', ''); await t.gOeffnen(g, '482913'); await t.fertig();
    t.set('lotse.state', '{"v":3}'); await t.fertig();
    verschluesselnKaputt(true);
    t.oeffnen(o); await t.fertig();
    verschluesselnKaputt(false);
    const r = await t.gOeffnen(g, '482913'); t.oeffnen(g); await t.fertig();
    check('wieder geöffnet, bevor nachgeholt wurde: neuester Stand {"v":3} (nicht der alte verschlüsselte)', r.ok && holen(t, 'lotse.state') === '{"v":3}', holen(t, 'lotse.state'));
    check('danach gesichert', (await t.nochmal()) === true && !t.ungesichert());
  }
  // 4. Geräte-PIN, Verschlüsseln scheitert: Stand bleibt, nachholen, Neustart mit PIN zeigt ihn
  {
    const s = speicher(), mel = { fehler: 0, gesichert: 0 }; let t = oeffne(s, mel);
    t.neu('A'); t.set('lotse.state', '{"v":1}'); await t.fertig();
    await t.pinSetzen('482913'); await t.fertig();
    verschluesselnKaputt(true);
    t.set('lotse.state', '{"v":2}'); await t.fertig();
    check('Geräte-PIN, Verschlüsseln scheitert: gemeldet, ungesichert, Stand im Arbeitsspeicher', mel.fehler > 0 && t.ungesichert() && holen(t, 'lotse.state') === '{"v":2}');
    verschluesselnKaputt(false);
    check('Erneut versuchen gelingt', (await t.nochmal()) === true && !t.ungesichert());
    t = oeffne(s, { fehler: 0, gesichert: 0 }); await t.fertig(); await t.entsperren('482913'); await t.fertig();
    check('Neustart mit PIN: neuester Stand', holen(t, 'lotse.state') === '{"v":2}', holen(t, 'lotse.state'));
  }
  // 5. Ohne PIN, Gerätespeicher voll: Stand bleibt, nachholen (auch die Angaben unter den bisherigen Schlüsseln), Neustart zeigt ihn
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

  // 7. App (SoLo Start): Meldung mit „Erneut versuchen“, Knopf holt nach, Meldung weg; Sperren lädt nicht neu, solange ungesichert
  {
    let voll = false;
    const A = H.starte('solo-start.html', { crypto: T.webcrypto, setFehler: () => voll }); await warte(80);
    const { $ } = A;
    A.w.__solo.lang('de');
    let neuStart = 0; A.w.__soloNeuStart = () => { neuStart++; };
    A.w.__solo.set({ adults: 1, kids: 0, miete: 500, bezug: {} }); A.w.__solo.speichern(); await warte(50);
    voll = true;
    A.w.__solo.set({ adults: 2, kids: 0, miete: 700, bezug: {} }); A.w.__solo.speichern(); await warte(80);
    const f = $('vgFehler');
    check('App, Speicher voll: Meldung sichtbar, deutlicher Text, Knopf „Erneut versuchen“', f && !f.hidden && /nicht gesichert werden/.test(f.textContent) && /nicht schließen/.test(f.textContent) && !!$('vgNochmal'), f && f.textContent);
    A.w.__solo.sperren(); await warte(80);
    check('Sperren bei ungesicherten Angaben: kein Neuladen (Angaben blieben sonst weg), Meldung bleibt', neuStart === 0 && f && !f.hidden, neuStart);
    A.klick('vgNochmal'); await warte(80);
    check('Erneut versuchen bei noch vollem Speicher: Meldung bleibt, Knopf wieder bedienbar', f && !f.hidden && $('vgNochmal') && !$('vgNochmal').disabled);
    voll = false;
    A.klick('vgNochmal'); await warte(120);
    check('Erneut versuchen mit Platz: Meldung weg', f.hidden, f.textContent);
    check('… aufgeschobenes Sperren wird jetzt ausgeführt', neuStart === 1, neuStart);
    check('… neuer Stand im Gerätespeicher', /"adults":2/.test(A.mem['lotse.state'] || ''), (A.mem['lotse.state'] || '').slice(0, 120));
    check('App: keine Skriptfehler', !A.errors.length, A.errors);
    A.w.close();
  }
  // 8. Gegenprobe App: normales Sperren ohne Fehler lädt sofort neu
  {
    const A = H.starte('solo-start.html', { crypto: T.webcrypto }); await warte(80);
    let neuStart = 0; A.w.__soloNeuStart = () => { neuStart++; };
    A.w.__solo.set({ adults: 1, kids: 0, miete: 500, bezug: {} }); A.w.__solo.speichern(); await warte(50);
    A.w.__solo.sperren(); await warte(80);
    check('Gegenprobe App: Sperren ohne Fehler lädt neu, keine Meldung', neuStart === 1 && (!A.$('vgFehler') || A.$('vgFehler').hidden), neuStart);
    A.w.close();
  }
  ende();
})().catch((e) => { console.log('ABSTURZ', e.stack); process.exit(1); });
