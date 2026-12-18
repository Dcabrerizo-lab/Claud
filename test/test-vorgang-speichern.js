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
  // ===== Prüfer-Fund #379 =====
  // 9. [vorgang-speichern-async] ernst: Gerätespeicher schreibt asynchron nacheinander; der große Datenschlüssel scheitert, der kleine
  //    lotse.vorgaenge gelingt danach → nie „gesichert“, Angabe bleibt im Arbeitsspeicher, Nachholen schreibt sie
  {
    const mem = {}; let voll = false, schlange = Promise.resolve();
    const roh = { get: (k, cb) => cb(k in mem ? mem[k] : null), remove: (k) => { delete mem[k]; },
      set: (k, v, f, ok) => { schlange = schlange.then(() => new Promise((r) => setTimeout(r, 5))).then(() => { if (voll && k !== V.SCHLUESSEL) { if (f) f(); return; } mem[k] = String(v); if (ok) ok(); }); } };
    const mel = { fehler: 0, gesichert: 0 }, t = V.tresor(roh, { iter: 2000, gesperrt: () => {}, fehler: () => { mel.fehler++; }, gesichert: () => { mel.gesichert++; } });
    t.neu('A'); t.set('lotse.state', '{"v":1}'); await t.fertig(); await warte(40);
    voll = true;
    t.set('lotse.state', '{"v":2,"gross":"' + 'x'.repeat(2000) + '"}'); await t.fertig(); await warte(60); await t.fertig(); await warte(40);
    check('[vorgang-speichern-async] Datenschlüssel scheitert asynchron, lotse.vorgaenge gelingt: weiter ungesichert, nie „gesichert“', mel.fehler > 0 && t.ungesichert() && mel.gesichert === 0, mel);
    check('[vorgang-speichern-async] … Gerätespeicher hat noch den alten Stand, Arbeitsspeicher den neuen', mem['lotse.state'] === '{"v":1}' && /"v":2/.test(holen(t, 'lotse.state')));
    voll = false;
    const ok = await t.nochmal(); await warte(40);
    check('[vorgang-speichern-async] Nachholen: gesichert, neuer Stand im Gerätespeicher', ok === true && !t.ungesichert() && /"v":2/.test(mem['lotse.state'] || ''), [ok, (mem['lotse.state'] || '').slice(0, 20)]);
  }
  // 10. gZuJetzt: geöffneter einzeln gesperrter Vorgang wird sofort geschlossen, Klartext nur im Arbeitsspeicher, später gesichert
  {
    const s = speicher(), mel = { fehler: 0, gesichert: 0 }, t = oeffne(s, mel);
    t.neu('Offen'); t.set('lotse.state', '{"o":1}'); t.neu('Geheim'); t.set('lotse.state', '{"v":1}'); await t.fertig();
    const g = t.aktiv().id;
    await t.gSperren(g, '482913', ''); await t.gOeffnen(g, '482913'); await t.fertig();
    verschluesselnKaputt(true);
    t.set('lotse.state', '{"v":2}'); await t.fertig();
    check('[vorgang-sperre-ungesichert] Vorbedingung: ungesichert', t.ungesichert());
    check('[vorgang-sperre-ungesichert] gZuJetzt: geschlossen, anderer Vorgang offen, Klartext nicht mehr sichtbar', t.gZuJetzt() === true && t.aktiv().id !== g && holen(t, 'lotse.state') !== '{"v":2}', holen(t, 'lotse.state'));
    verschluesselnKaputt(false);
    check('[vorgang-sperre-ungesichert] danach Nachholen gelingt', (await t.nochmal()) === true && !t.ungesichert());
    const r = await t.gOeffnen(g, '482913'); t.oeffnen(g); await t.fertig();
    check('[vorgang-sperre-ungesichert] mit PIN wieder geöffnet: neuester Stand {"v":2}', r.ok && holen(t, 'lotse.state') === '{"v":2}', holen(t, 'lotse.state'));
    // Ansicht für Ratsuchende: gZuJetzt(true) öffnet einen neuen leeren Vorgang, nie einen fremden
    await t.gOeffnen(g, '482913'); await t.fertig();
    const vor = t.liste().length; t.gZuJetzt(true); await t.fertig();
    check('[vorgang-sperre-ungesichert] gZuJetzt(leer): neuer leerer Vorgang statt eines fremden', t.liste().length === vor + 1 && holen(t, 'lotse.state') == null && t.aktiv().name === '', [t.liste().length, holen(t, 'lotse.state')]);
  }
  // 11. klein (a): Sperre wird aufgehoben, während der ausstehende Vorgang verschlüsselt wird → kein TypeError, Kette speichert weiter;
  //     (d) Löschen eines ausstehenden Vorgangs entfernt seinen Klartext sofort
  {
    const s = speicher(), mel = { fehler: 0, gesichert: 0 }, t = oeffne(s, mel);
    t.neu('Offen'); t.neu('Geheim'); t.set('lotse.state', '{"v":1}'); await t.fertig();
    const g = t.aktiv().id, o = t.liste().find((v) => v.name === 'Offen').id;
    await t.gSperren(g, '482913', ''); await t.gOeffnen(g, '482913'); await t.fertig();
    verschluesselnKaputt(true); t.set('lotse.state', '{"v":2}'); t.oeffnen(o); await t.fertig();
    let frei; sub.encrypt = function () { const a = arguments; return new Promise((r) => { frei = () => r(echtEnc.apply(sub, a)); }); };
    const n = t.nochmal(); await warte(10);
    sub.encrypt = echtEnc;
    const auf = t.gAufheben(g, '482913'); await warte(10); if (frei) frei();
    await n; await auf; await t.fertig();
    t.set('lotse.state', '{"o":9}'); await t.fertig();
    check('(a) Sperre während des Nachholens aufgehoben: Kette speichert weiter', s.mem['lotse.state'] === '{"o":9}' || /"o":9/.test(JSON.stringify(s.mem)), Object.keys(s.mem));
    const s2 = speicher(), t2 = oeffne(s2, { fehler: 0, gesichert: 0 });
    t2.neu('Offen'); t2.neu('Geheim'); t2.set('lotse.state', '{"v":1}'); await t2.fertig();
    const g2 = t2.aktiv().id, o2 = t2.liste().find((v) => v.name === 'Offen').id;
    await t2.gSperren(g2, '482913', ''); await t2.gOeffnen(g2, '482913'); await t2.fertig();
    verschluesselnKaputt(true); t2.set('lotse.state', '{"v":2}'); t2.oeffnen(o2); await t2.fertig();
    t2.loeschen(g2); await t2.fertig();
    check('(d) ausstehenden gesperrten Vorgang gelöscht: Klartext sofort weg, nichts mehr ungesichert trotz kaputtem Verschlüsseln', (await t2.nochmal()) === true && !t2.ungesichert());
    verschluesselnKaputt(false);
  }
  // 12. App mit App-PIN, Speicher dauerhaft voll: Sperren sperrt SOFORT (ohne Neuladen), Inhalt verborgen; Entsperren prüft nur die PIN,
  //     Angaben bleiben, Nachholen; (c) „Alles löschen“ setzt aufgeschobenes Sperren und Meldung zurück
  {
    let voll = false;
    const A = H.starte('solo-start.html', { crypto: T.webcrypto, setFehler: () => voll }); await warte(80);
    const { $ } = A;
    A.w.__solo.lang('de');
    let neuStart = 0; A.w.__soloNeuStart = () => { neuStart++; };
    A.w.location.hash = '#einst'; await warte(80);
    $('vgPinSchalter').click(); await warte(30);
    $('vgPin1').value = '482915'; $('vgPin2').value = '482915'; $('vgPin1').closest('form').dispatchEvent(new A.w.Event('submit', { cancelable: true }));
    for (let i = 0; i < 300 && $('vgPinSchalter').getAttribute('aria-checked') !== 'true'; i++) await warte(50);
    check('[vorgang-sperre-ungesichert] Vorbedingung App-PIN an', $('vgPinSchalter').getAttribute('aria-checked') === 'true');
    A.w.__solo.set({ adults: 1, kids: 0, miete: 500, bezug: {} }); A.w.__solo.speichern(); for (let i = 0; i < 100; i++) await warte(20);
    voll = true;
    A.w.__solo.set({ adults: 2, kids: 0, miete: 777, bezug: {} }); A.w.__solo.speichern(); for (let i = 0; i < 100; i++) await warte(20);
    A.w.__solo.sperren(); for (let i = 0; i < 60; i++) await warte(20);
    const sp = $('vgSperre');
    check('[vorgang-sperre-ungesichert] ungesichert + Sperren: sofort gesperrt ohne Neuladen, Inhalt verborgen und inert', neuStart === 0 && sp && !sp.hidden && $('inhalt').hidden && $('inhalt').inert && $('app').inert, [neuStart, sp && sp.hidden, $('inhalt').hidden]);
    $('vgPinEin').value = '111111'; $('vgPinEin').closest('form').dispatchEvent(new A.w.Event('submit', { cancelable: true }));
    const knopfS = $('vgPinEin').closest('form').querySelector('button');
    await warte(30); for (let i = 0; i < 300 && knopfS.disabled && !/\d/.test($('vgSperreMsg').textContent); i++) await warte(30);
    check('[vorgang-sperre-ungesichert] falsche PIN: bleibt gesperrt', !sp.hidden && $('inhalt').hidden);
    for (let i = 0; i < 400 && knopfS.disabled; i++) await warte(30); // Wartezeit nach einem Fehlversuch abwarten
    $('vgPinEin').value = '482915'; $('vgPinEin').closest('form').dispatchEvent(new A.w.Event('submit', { cancelable: true }));
    for (let i = 0; i < 300 && !sp.hidden; i++) await warte(30);
    check('[vorgang-sperre-ungesichert] richtige PIN: entsperrt ohne Neuladen, Angaben noch da (miete 777)', sp.hidden && !$('inhalt').hidden && !$('app').inert && neuStart === 0 && A.w.__solo.state().miete == 777, [sp.hidden, neuStart, A.w.__solo.state().miete]);
    check('[vorgang-sperre-ungesichert] Speicher noch voll: Meldung „Erneut versuchen“ bleibt', $('vgFehler') && !$('vgFehler').hidden && !!$('vgNochmal'));
    voll = false;
    A.klick('vgNochmal'); for (let i = 0; i < 100 && !$('vgFehler').hidden; i++) await warte(30);
    check('[vorgang-sperre-ungesichert] Nachholen gelingt: Meldung weg, kein erneutes Sperren nach dem Entsperren', $('vgFehler').hidden && neuStart === 0, neuStart);
    // (c) Alles löschen während ungesichert: Meldung weg, kein aufgeschobenes Sperren mehr
    voll = true; A.w.__solo.set({ adults: 1, kids: 1, miete: 600, bezug: {} }); A.w.__solo.speichern(); for (let i = 0; i < 100; i++) await warte(20);
    A.w.__solo.sperren(); for (let i = 0; i < 60; i++) await warte(20);
    $('vgPinEin').value = '482915'; $('vgPinEin').closest('form').dispatchEvent(new A.w.Event('submit', { cancelable: true }));
    for (let i = 0; i < 300 && !$('vgSperre').hidden; i++) await warte(30);
    A.w.__solo.sperren(); for (let i = 0; i < 40; i++) await warte(20); // erneut aufschieben, dann löschen
    check('[vorgang-sperre-vergessen] Vorbedingung: Sperre steht über der Oberfläche', !$('vgSperre').hidden && $('inhalt').hidden);
    voll = false; A.w.__solo.loeschen(true); for (let i = 0; i < 100; i++) await warte(20);
    check('[vorgang-sperre-vergessen] „PIN vergessen → Alles löschen“: Sperre weg, App bedienbar (keine Sackgasse ohne PIN)', $('vgSperre').hidden && !$('inhalt').hidden && !$('inhalt').inert && !$('app').inert, [$('vgSperre').hidden, $('inhalt').hidden]);
    check('(c) Alles löschen: Speicher-Meldung weg, kein aufgeschobenes Sperren', (!$('vgFehler') || $('vgFehler').hidden || $('vgFehler').getAttribute('data-art') !== 'speicher'), $('vgFehler') && $('vgFehler').textContent.slice(0, 80));
    check('App mit PIN: keine Skriptfehler', !A.errors.length, A.errors.slice(0, 2));
    A.w.close();
  }
  ende();
})().catch((e) => { console.log('ABSTURZ', e.stack); process.exit(1); });
