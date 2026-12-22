// [kette-tresor-schutz] Tresor (src/vorgaenge.js) bei Störungen und in seltenen Reihenfolgen: beschädigter Gerätespeicher, Speicher wirft eine
// Ausnahme, Verschlüsseln oder Schlüssel-Ableitung scheitert, Löschen während Sperren/Öffnen/Aufheben, asynchrones Lesen, Meldung beim
// automatischen Löschen, Fehlversuche, Rückgängig bei geöffnetem gesperrtem Vorgang. Überall gilt: keine Angabe verloren, nichts im
// Klartext, klare Antwort statt Absturz. Qualitätstor Punkt 3, Vollerhebung 18.12.2026 (Issue #393). Ohne Browser, WebCrypto aus Node.
// Aufruf: node test/test-kette-tresor-schutz.js
'use strict';
const V = require('../src/vorgaenge.js');
let n = 0, fehler = 0;
const ck = (name, ok, info) => { n++; if (!ok) { fehler++; console.log('FEHLER [kette-tresor-schutz] ' + name + (info !== undefined ? ' -> ' + JSON.stringify(info).slice(0, 600) : '')); } };
const TAG = 864e5, VG = 'lotse.vorgaenge', ST = 'lotse.state', PIN = '482913', P2 = '705162';
function speicher(start) {
  const mem = Object.assign({}, start), s = { mem, wirft: null, schreib: [] };
  s.roh = { get: (k, cb) => cb(k in mem ? mem[k] : null), remove: (k) => { delete mem[k]; },
    set: (k, v, f, ok) => { if (s.wirft === k) throw new Error('Test: Gerätespeicher wirft'); s.schreib.push(k); mem[k] = String(v); if (ok) ok(); } };
  return s;
}
const oeffne = (s, o) => V.tresor(s.roh, Object.assign({ iter: 2000, gesperrt: () => {}, fehler: () => {} }, o || {}));
const holen = (t, k) => { let r; t.get(k || ST, (v) => { r = v; }); return r; };
const klar = (s) => JSON.parse(s.mem[VG]).klar;
const faengt = async (f) => { try { return await f(); } catch (e) { return 'Ausnahme: ' + (e && e.message); } };
const eintrag = (t, id) => t.liste().find((v) => v.id === id);
// Tresor mit offenem Vorgang O und gesperrtem G (Inhalt {"wer":"G"}); geöffnet ist danach O
async function mitGesperrt(s, o) {
  const t = oeffne(s, o); t.umbenennen(t.aktiv().id, 'O'); t.set(ST, '{"wer":"O"}'); const offen = t.aktiv().id;
  const g = t.neu('G'); t.set(ST, '{"wer":"G"}'); await t.fertig();
  t.oeffnen(offen); await t.fertig();
  ck('Vorbereitung: G gesperrt', (await t.gSperren(g, PIN, '')) === true); await t.fertig();
  return { t, o: offen, g };
}
const sub = globalThis.crypto.subtle;
async function kaputt(was, f) { const echt = sub[was]; sub[was] = () => Promise.reject(new Error('Test: ' + was)); try { return await f(); } finally { sub[was] = echt; } }

(async () => {
  // 1. Beschädigter oder fremder Gerätespeicher: nie halb übernehmen, sondern leerer Vorgang; die Angaben unter lotse.state bleiben
  {
    const gut = { id: 'a1', name: 'A', erstellt: 1, geaendert: 1, daten: null };
    for (const [was, v] of [['Kennung keine Zeichenkette', { ...gut, id: 5 }], ['Name fehlt', { ...gut, name: undefined }], ['Änderungsdatum fehlt', { ...gut, geaendert: undefined }], ['Eintrag null', null]]) {
      const s = speicher({ [VG]: JSON.stringify({ v: 1, tage: 0, klar: { aktiv: 'a1', liste: [v] } }), [ST]: '{"x":1}' });
      const r = await faengt(() => { const t = oeffne(s), a = t.aktiv(); return { id: typeof a.id, lang: String(a.id).length, name: a.name, datum: typeof a.geaendert, st: holen(t) }; });
      ck('Speicher beschädigt (' + was + '): neuer gültiger Vorgang, Angaben bleiben', r.id === 'string' && r.lang > 2 && r.name === '' && r.datum === 'number' && r.st === '{"x":1}', r);
    }
    const t = oeffne(speicher({ [VG]: JSON.stringify({ v: 2, tage: 30, klar: { aktiv: 'a1', liste: [gut] } }) }));
    ck('fremde Formatversion: nicht als eigener Stand gelesen', t.tage() === 0 && t.aktiv().name === '', [t.tage(), t.aktiv().name]);
    // „geöffnet“ zeigt auf einen Vorgang, den es nicht gibt: der erste wird geöffnet (ohne und mit PIN)
    const c = { aktiv: 'weg', liste: [gut, { ...gut, id: 'b1', name: 'B' }] };
    ck('geöffneter Vorgang fehlt: erster Vorgang offen', oeffne(speicher({ [VG]: JSON.stringify({ v: 1, tage: 0, klar: c }) })).aktiv().id === 'a1');
    const salt = new Uint8Array(16).fill(3), key = await V.schluessel(PIN, salt, 2000), c2 = { aktiv: 'weg', liste: c.liste.map((v) => ({ ...v, daten: {} })) }, e = await V.verschluesseln(key, c2);
    const tp = oeffne(speicher({ [VG]: JSON.stringify({ v: 1, tage: 0, pin: { salt: Buffer.from(salt).toString('base64'), iter: 2000, iv: e.iv, ct: e.ct } }) }));
    ck('… ebenso nach dem Entsperren mit PIN', (await tp.entsperren(PIN)).ok && tp.aktiv().id === 'a1');
    const d = { aktiv: 'weg', liste: [{ daten: {} }, { daten: {} }] };
    ck('wertSetzen: ohne gültigen geöffneten Vorgang in den ersten; unverändert = false', V.wertSetzen(d, ST, 'x', 1) === true && d.liste[0].daten[ST] === 'x' && V.wertSetzen(d, ST, 'x', 2) === false && d.liste[0].geaendert === 1);
  }
  // 2. Automatisches Löschen: Rechenregel
  ck('Ablauf: 1 Tag zählt, 0 Tage = nie', V.ablauf({ geaendert: 5 }, 1) === 5 + TAG && V.ablauf({ geaendert: 5 }, 0) === null);
  {
    const c = V.leer(0);
    ck('Aufräumen: 0 Tage löscht nichts und meldet 0', V.aufraeumen(c, 0, 900 * TAG) === 0);
    ck('Aufräumen: 1 Tag', V.aufraeumen(c, 1, TAG - 1) === 0 && V.aufraeumen(c, 1, TAG) === 1);
  }
  // 3. Automatisches Löschen beim Start wird in jedem Weg gemeldet, danach ist nie ein gesperrter Vorgang halb offen
  {
    let uhr = Date.UTC(2026, 11, 1); const s = speicher(), zeit = { jetzt: () => uhr };
    const t = oeffne(s, zeit), g = t.aktiv().id; t.umbenennen(g, 'G');
    const a = t.neu('A'); t.set(ST, '{"wer":"A"}'); await t.fertig();
    uhr += 20 * TAG; t.oeffnen(g); t.set(ST, '{"wer":"G"}'); await t.fertig(); await t.gSperren(g, PIN, ''); await t.fertig();
    ck('Vorbereitung: A ist geöffnet, G gesperrt an erster Stelle', t.aktiv().id === a && t.liste()[0].id === g);
    t.tage(30); await t.fertig(); uhr += 15 * TAG; // A 35 Tage alt, G 15
    let gel = []; const t2 = oeffne(s, { ...zeit, geloescht: (z) => gel.push(z) }); await t2.fertig();
    ck('A abgelaufen: gelöscht und gemeldet, neuer leerer Vorgang offen, G bleibt gesperrt', gel.join() === '1' && !eintrag(t2, a) && eintrag(t2, g).gesperrt && !t2.aktiv().gesperrt && t2.set(ST, '{"n":1}') === true, [gel, t2.liste()]);
    ck('… G mit PIN vollständig', (await t2.gOeffnen(g, PIN)).ok && holen(t2) === '{"wer":"G"}');
  }
  {
    // zuletzt war der gesperrte Vorgang offen (anderer Startweg)
    let uhr = Date.UTC(2026, 11, 1); const s = speicher(), zeit = { jetzt: () => uhr }, { t, o, g } = await mitGesperrt(s, zeit);
    uhr += 20 * TAG; t.neu('Neu'); t.set(ST, '{"wer":"Neu"}'); await t.fertig(); await t.gOeffnen(g, PIN); t.set(ST, '{"wer":"G2"}'); await t.fertig(); t.tage(30); await t.fertig();
    ck('Vorbereitung: gesperrter Vorgang ist der geöffnete', klar(s).aktiv === g);
    uhr += 15 * TAG; let gel = []; const t2 = oeffne(s, { ...zeit, geloescht: (z) => gel.push(z) }); await t2.fertig();
    ck('Start nach geöffnetem gesperrtem Vorgang: Löschen gemeldet, offener Vorgang gespeichert', gel.join() === '1' && !eintrag(t2, o) && klar(s).aktiv !== g && klar(s).aktiv === t2.aktiv().id && holen(t2) === '{"wer":"Neu"}', [gel, klar(s).aktiv]);
  }
  {
    // ohne Ablauf: auch dann wird der neu gewählte offene Vorgang gespeichert
    const s = speicher(), { t, o, g } = await mitGesperrt(s); await t.gOeffnen(g, PIN); await t.fertig();
    const t2 = oeffne(s); await t2.fertig();
    ck('Neustart bei geöffnetem gesperrtem Vorgang: Speicher zeigt auf den offenen', klar(s).aktiv === o && s.mem[ST] === '{"wer":"O"}', klar(s).aktiv);
  }
  {
    // mit Geräte-PIN: nach dem Entsperren gemeldet, Zeitpunkt des Öffnens gespeichert
    let uhr = Date.UTC(2026, 11, 1); const s = speicher(), zeit = { jetzt: () => uhr }, t = oeffne(s, zeit);
    t.umbenennen(t.aktiv().id, 'Alt'); uhr += 20 * TAG; t.neu('Neu'); t.tage(30); await t.pinSetzen(PIN); await t.fertig();
    uhr += 15 * TAG; let gel = []; let t2 = oeffne(s, { ...zeit, geloescht: (z) => gel.push(z) }); await t2.entsperren(PIN); await t2.fertig();
    ck('Geräte-PIN: Löschen nach dem Entsperren gemeldet', gel.join() === '1' && t2.liste().map((v) => v.name).join() === 'Neu', gel);
    uhr += 3 * TAG; t2 = oeffne(s, zeit); await t2.entsperren(PIN); await t2.fertig();
    ck('Geräte-PIN: Zeitpunkt des Öffnens wird gespeichert', JSON.parse(s.mem[VG]).zuletzt === uhr, JSON.parse(s.mem[VG]).zuletzt);
  }
  {
    // Uhrsprung: nach „Ja“ wird das Löschen gemeldet
    let uhr = Date.UTC(2026, 11, 1), ja = null, gel = []; const s = speicher(), t = oeffne(s, { jetzt: () => uhr });
    t.umbenennen(t.aktiv().id, 'A'); t.tage(30); await t.fertig(); uhr += 400 * TAG;
    const t2 = oeffne(s, { jetzt: () => uhr, sprung: (f) => { ja = f; }, geloescht: (z) => gel.push(z) });
    ck('Uhrsprung: vor der Antwort nichts gelöscht', gel.length === 0 && t2.aktiv().name === 'A'); ja();
    ck('Uhrsprung: nach „Ja“ gelöscht und gemeldet', gel.join() === '1' && t2.aktiv().name === '', gel);
  }
  {
    // Alles löschen mit „automatisch löschen“: der nächste Start fragt nicht nach einem Uhrsprung
    const s = speicher(), t = oeffne(s); t.set(ST, 'x'); t.tage(30); await t.pinSetzen(PIN); await t.fertig();
    const t2 = oeffne(s); await t2.allesLoeschen(); await t2.fertig();
    let gefragt = 0; const t3 = oeffne(s, { sprung: () => { gefragt++; } });
    ck('Alles löschen: Einstellung bleibt, kein Uhrsprung-Hinweis, nichts ungesichert', !t2.ungesichert() && gefragt === 0 && t3.tage() === 30 && holen(t3) === null, [gefragt, t3.tage()]);
  }
  // 4. Lesen des Gerätespeichers: „erneut versuchen“ liest nie doppelt und nie über einen geladenen Stand
  {
    const s = speicher({ [ST]: '{"x":1}' }), zaehl = {}; let art = 'fehler', offen = [], nochmal = null, bereit = 0;
    s.roh.get = (k, cb, f) => { zaehl[k] = (zaehl[k] || 0) + 1; if (art === 'fehler') return f(); offen.push(() => cb(k in s.mem ? s.mem[k] : null)); };
    const t = oeffne(s, { lesefehler: (f) => { nochmal = f; }, bereit: () => { bereit++; } });
    ck('Lesefehler: Entsperren antwortet ok false (kein Absturz), tage() ist 0', (await faengt(() => t.entsperren(PIN))).ok === false && t.tage() === 0);
    art = 'warten'; nochmal(); nochmal();
    ck('zweimal „erneut versuchen“ während des Lesens: Hauptschlüssel nur einmal gelesen', zaehl[VG] === 2, zaehl[VG]);
    offen.splice(0).forEach((f) => f()); nochmal();
    ck('… ebenso während die Angaben gelesen werden', zaehl[VG] === 2 && zaehl[ST] === 1, zaehl);
    offen.splice(0).forEach((f) => f());
    t.set(ST, '{"x":2}'); nochmal(); offen.splice(0).forEach((f) => f()); offen.splice(0).forEach((f) => f());
    ck('… und nach dem Laden gar nicht mehr', bereit === 1 && zaehl[VG] === 2 && holen(t) === '{"x":2}', [bereit, zaehl[VG]]);
  }
  // 5. Gerätespeicher wirft eine Ausnahme: gemeldet, späteres Speichern klappt wieder, nichts verloren
  {
    let gemeldet = 0; const s = speicher(), t = oeffne(s, { fehler: () => { gemeldet++; } });
    ck('frischer Tresor: nichts ungesichert', t.ungesichert() === false); await t.fertig();
    s.wirft = VG; t.umbenennen(t.aktiv().id, 'Eins'); await t.fertig();
    ck('Ausnahme beim Schreiben: gemeldet, ungesichert', gemeldet > 0 && t.ungesichert());
    s.wirft = null; t.umbenennen(t.aktiv().id, 'Zwei'); await t.fertig();
    ck('danach wird wieder gespeichert', klar(s).liste[0].name === 'Zwei' && !t.ungesichert());
    s.schreib.length = 0; t.umbenennen(t.aktiv().id, 'a'); t.umbenennen(t.aktiv().id, 'b'); t.umbenennen(t.aktiv().id, 'c'); await t.fertig();
    ck('drei schnelle Änderungen: ein Schreibvorgang mit dem neuesten Stand', s.schreib.filter((k) => k === VG).length === 1 && klar(s).liste[0].name === 'c', s.schreib);
  }
  {
    const s = speicher(), { t, g } = await mitGesperrt(s); s.wirft = VG;
    await t.gOeffnen(g, PIN); await t.fertig(); await t.fertig();
    ck('gesperrten Vorgang öffnen, Speicher wirft: Angaben des vorher geöffneten bleiben im Gerätespeicher', s.mem[ST] === '{"wer":"O"}', s.mem[ST]);
  }
  {
    const s = speicher(), t = oeffne(s); t.set(ST, '{"x":1}'); const a = t.aktiv().id; await t.fertig(); s.wirft = VG;
    const r = await faengt(() => t.gSperren(a, PIN, ''));
    ck('Sperren, Speicher wirft: Antwort false, Eingaben werden wieder angenommen', r === false && t.sperrtGerade() === false, [r, t.sperrtGerade()]);
  }
  {
    // Nur lotse.vorgaenge scheitert (Angaben selbst passen noch): nie „gesichert“ melden; „Alles löschen“ danach: nichts mehr offen
    let gesichert = 0; const s = speicher(), t = oeffne(s, { gesichert: () => { gesichert++; } }); t.set(ST, '{"x":1}'); await t.fertig();
    const echt = s.roh.set; s.roh.set = (k, v, f, ok) => (k === VG ? f() : echt(k, v, f, ok));
    t.umbenennen(t.aktiv().id, 'Neu'); await t.fertig(); const r = await t.nochmal();
    ck('nur die Vorgangsliste scheitert: weiter ungesichert', r === false && t.ungesichert() && gesichert === 0, [r, gesichert]);
    s.roh.set = echt; t.allesLoeschen(); ck('„Alles löschen“ nach einem Speicherfehler: nichts mehr ungesichert', t.ungesichert() === false);
  }
  // 5b. Zwei gesperrte Vorgänge warten gleichzeitig auf das Verschlüsseln: jeder behält genau seinen eigenen neuesten Stand
  for (const art of ['nachholen', 'öffnen', 'aufheben', 'löschen', 'löschen währenddessen']) {
    const s = speicher(), { t, o, g } = await mitGesperrt(s), h = t.neu('H'); t.set(ST, '{"wer":"H"}'); await t.fertig(); t.oeffnen(o); await t.fertig(); await t.gSperren(h, P2, ''); await t.fertig();
    const echt = sub.encrypt; sub.encrypt = () => Promise.reject(new Error('Test')); let r1 = null;
    try { for (const [id, pin] of [[g, PIN], [h, P2]]) { await t.gOeffnen(id, pin); t.set(ST, '{"neu":"' + (id === g ? 'G' : 'H') + '"}'); await t.fertig(); } t.oeffnen(o); await t.fertig();
      if (art === 'öffnen') { r1 = true; for (const [id, pin, x] of [[g, PIN, 'G'], [h, P2, 'H']]) { r1 = r1 && (await t.gOeffnen(id, pin)).ok && holen(t) === '{"neu":"' + x + '"}' && t.aktiv().name === x; t.oeffnen(o); await t.fertig(); } }
      if (art === 'aufheben') { r1 = await t.gAufheben(h, P2); r1 = r1.ok && t.ueberall(ST).find((v) => v.id === h).wert === '{"neu":"H"}'; }
      if (art === 'löschen') r1 = t.loeschen(h);
    } finally { sub.encrypt = echt; }
    ck('zwei warten (' + art + '): noch ungesichert', t.ungesichert() && r1 !== false, r1);
    if (art === 'löschen währenddessen') { let frei = []; sub.encrypt = function () { const a = arguments; return new Promise((ja) => frei.push(() => ja(echt.apply(sub, a)))); }; const p = t.nochmal(); await new Promise((x) => setTimeout(x, 5)); t.loeschen(h); sub.encrypt = echt; frei.forEach((f) => f()); ck('… dieses Nachholen gilt als gelungen', (await p) === true && !t.ungesichert()); await t.fertig(); }
    ck('zwei warten (' + art + '): nachgeholt', (await t.nochmal()) === true && !t.ungesichert());
    const t2 = oeffne(s); await t2.fertig(); const lies = async (id, pin) => { await t2.gOeffnen(id, pin); t2.oeffnen(id); return holen(t2); };
    ck('zwei warten (' + art + '): nach Neustart G mit seinem neuesten Stand', (await lies(g, PIN)) === '{"neu":"G"}' && t2.aktiv().name === 'G');
    if (art.startsWith('löschen')) ck('… H bleibt gelöscht', !eintrag(t2, h)); else ck('… H mit seinem neuesten Stand', (await lies(h, P2)) === '{"neu":"H"}' && t2.aktiv().name === 'H', holen(t2));
  }
  {
    const s = speicher(), { t, o, g } = await mitGesperrt(s); await t.gOeffnen(g, PIN); await t.fertig(); const zahl = t.liste().length;
    ck('sofort schließen: vorhandener offener Vorgang, kein neuer', t.gZuJetzt() === true && t.aktiv().id === o && t.liste().length === zahl); await t.fertig();
  }
  // 6. Verschlüsselung selbst scheitert: überall false, Angaben unverändert
  {
    const s = speicher(), t = oeffne(s); t.set(ST, '{"x":1}'); await t.fertig(); const a = t.aktiv().id;
    ck('PIN ausschalten ohne PIN: false', (await t.pinAus()) === false);
    ck('Schlüssel-Ableitung scheitert: pinSetzen false, keine PIN', (await kaputt('importKey', () => faengt(() => t.pinSetzen(PIN)))) === false && !t.pinAn() && s.mem[ST] === '{"x":1}');
    ck('Verschlüsseln scheitert: gSperren false, Vorgang offen mit Angaben', (await kaputt('encrypt', () => faengt(() => t.gSperren(a, PIN, '')))) === false && !eintrag(t, a).gesperrt && holen(t) === '{"x":1}' && !t.sperrtGerade());
  }
  // 7. Gesperrte Vorgänge: unbekannte, schon gesperrte, während des Vorgangs gelöschte
  {
    const s = speicher(), { t, o, g } = await mitGesperrt(s);
    ck('unbekannten oder schon gesperrten Vorgang sperren: false', (await faengt(() => t.gSperren('gibtsnicht', PIN))) === false && (await faengt(() => t.gSperren(g, P2))) === false && !t.ungesichert() && (await t.gOeffnen(g, PIN)).ok === true);
    t.oeffnen(o); await t.fertig();
    ck('nicht gesperrten Vorgang „aufheben“: ok false', (await faengt(() => t.gAufheben(o, PIN))).ok === false);
    ck('kein geöffneter gesperrter Vorgang: sofort schließen gibt false', (await faengt(() => t.gZuJetzt())) === false);
    for (const art of ['gOeffnen', 'gAufheben']) {
      const x = t.neu('X'); t.set(ST, '{"wer":"X"}'); await t.fertig(); t.oeffnen(o); await t.fertig(); await t.gSperren(x, PIN, ''); await t.fertig();
      const p = t[art](x, PIN); t.loeschen(x); const r = await faengt(() => p); await t.fertig();
      ck(art + ', währenddessen gelöscht: ok false, bleibt gelöscht', r.ok === false && !eintrag(t, x) && t.aktiv().id === o && !JSON.stringify(s.mem).includes('"wer":"X"'), r);
    }
    const y = t.neu('Y'); t.oeffnen(o); await t.fertig(); const p = t.gSperren(y, PIN, ''); t.loeschen(y);
    ck('gSperren, währenddessen gelöscht: false, bleibt gelöscht', (await faengt(() => p)) === false && !eintrag(t, y)); await t.fertig();
    // Sperre eines anderen aufheben: der mit PIN geöffnete bleibt offen
    const h = t.neu('H'); t.set(ST, '{"wer":"H"}'); await t.fertig(); t.oeffnen(o); await t.fertig(); await t.gSperren(h, P2, ''); await t.gOeffnen(g, PIN); await t.fertig();
    ck('Sperre von H aufheben', (await t.gAufheben(h, P2)).ok === true); await t.fertig();
    ck('… G bleibt geöffnet mit Namen und Angaben', eintrag(t, g).offen && t.aktiv().name === 'G' && holen(t) === '{"wer":"G"}', t.aktiv());
  }
  {
    // richtige PIN, aber beschädigter Inhalt: wie eine falsche PIN, kein halb geöffneter Vorgang
    for (const [was, inhalt] of [['null', null], ['Name keine Zeichenkette', { name: 5, daten: {} }], ['Angaben fehlen', { name: 'x', daten: null }], ['Angaben kein Objekt', { name: 'x', daten: 'text' }]]) {
      const s = speicher(), { g } = await mitGesperrt(s), m = JSON.parse(s.mem[VG]), sp = m.klar.liste.find((v) => v.id === g).sperre;
      const e = await V.verschluesseln(await V.schluessel(PIN, Uint8Array.from(Buffer.from(sp.salt, 'base64')), sp.iter), inhalt); sp.iv = e.iv; sp.ct = e.ct; s.mem[VG] = JSON.stringify(m);
      const t = oeffne(s), r = await faengt(() => t.gOeffnen(g, PIN));
      ck('gesperrter Inhalt beschädigt (' + was + '): nicht geöffnet', r.ok === false && r.falsch === true && !eintrag(t, g).offen, r);
    }
  }
  // 8. Fehlversuche: klare Antwort „falsch“ oder „warten“; keine Wartezeit vor dem 5. Versuch, auch direkt nach dem Start (Uhr bei 0)
  {
    const s = speicher(), { t, g } = await mitGesperrt(s), fang = async (pin) => { try { return await t.oeffneGesperrt(g, pin); } catch (e) { return e; } };
    const f1 = await fang('000000');
    ck('nur lesen, falsche PIN: „falsche PIN“ ohne Wartezeit', f1.message === 'falsche PIN' && f1.falsch === true && f1.warten === 0, [f1.message, f1.warten]);
    for (let i = 0; i < 4; i++) await t.gOeffnen(g, '000000');
    const w = await t.gOeffnen(g, PIN), f2 = await fang(PIN);
    ck('in der Wartezeit: „warten“, nicht „falsch“', w.ok === false && w.warten > 0 && w.falsch === false && f2.message === 'warten' && f2.falsch === false && f2.warten > 0, [w, f2.message]);
  }
  {
    const s = speicher(), z = { mono: () => 0 }; let t = oeffne(s, z);
    ck('Uhr seit dem Start bei 0: keine Wartezeit', t.sperrRest() === 0); await t.pinSetzen(PIN); await t.fertig();
    t = oeffne(s, z); await t.entsperren('000000');
    ck('… auch nicht nach einem Fehlversuch', t.sperrRest() === 0, t.sperrRest());
    ck('… und nicht nach dem Entsperren', (await t.entsperren(PIN)).ok && t.sperrRest() === 0, t.sperrRest()); await t.fertig();
    ck('schon entsperrt: erneutes Entsperren ist ok und zählt nicht als Fehlversuch', (await t.entsperren('000000')).ok === true && (await t.fertig(), !JSON.parse(s.mem[VG]).fehl));
    const zu = oeffne(s);
    ck('gesperrter Tresor: Löschen und Nachholen geben false', zu.loeschen('x') === false && (await faengt(() => zu.nochmal())) === false);
  }
  // 9. Kopie, Weitergabe, bekannte Schlüssel
  {
    const s = speicher(), t = oeffne(s), a = t.aktiv().id; t.set(ST, '{"wer":"A"}'); t.neu('B'); t.set(ST, '{"wer":"B"}'); await t.fertig();
    t.kopie(a, 'A2'); await t.fertig();
    ck('Kopie eines anderen Vorgangs: Gerätespeicher zeigt die Angaben der geöffneten Kopie', s.mem[ST] === '{"wer":"A"}' && holen(t) === '{"wer":"A"}', s.mem[ST]);
    const zahl = t.liste().length;
    ck('Weitergabe: nur Texte werden übernommen', t.importieren('X', { [ST]: 5 }) === null && t.importieren('X', { [ST]: { a: 1 } }) === null && t.liste().length === zahl);
    ck('bekannte Datenschlüssel', t.hat(ST) === true && t.hat('lotse.fristliste') === true && t.hat('lotse.fremd') === false);
  }
  // 10. Rückgängig, während inzwischen ein gesperrter Vorgang mit PIN geöffnet wurde: er wird wieder geschlossen, seine letzte Änderung bleibt
  for (const spaet of [false, true]) {
    const s = speicher(), { t, o, g } = await mitGesperrt(s), weg = t.neu('Weg'); t.oeffnen(o); await t.fertig();
    const alt = t.sicherung(); t.loeschen(weg); await t.fertig();
    await t.gOeffnen(g, PIN); await t.fertig(); t.set(ST, '{"wer":"G","neu":1}'); if (!spaet) await t.fertig();
    ck('Rückgängig klappt', t.zurueck(alt) === true); await t.fertig(); await t.fertig();
    ck('Rückgängig: gelöschter Vorgang wieder da, O geöffnet, G zu und nicht lesbar', !!eintrag(t, weg) && t.aktiv().id === o && !eintrag(t, g).offen && t.ueberall(ST).find((v) => v.id === g).wert === null && s.mem[ST] === '{"wer":"O"}' && !JSON.stringify(s.mem).includes('"neu":1'));
    ck('Rückgängig' + (spaet ? ' direkt nach einer Änderung' : '') + ': letzte Änderung in G erhalten', (await t.gOeffnen(g, PIN)).ok && holen(t) === '{"wer":"G","neu":1}', holen(t));
  }
  // 11. Offenen gesperrten Vorgang ändern, sofort löschen, zurückholen: neuester Stand, auch wenn das Verschlüsseln gerade nicht geht
  for (const art of ['sofort', 'Verschlüsseln kaputt', 'geschlossen, wartet noch']) {
    const s = speicher(), { t, o, g } = await mitGesperrt(s); await t.gOeffnen(g, PIN); await t.fertig();
    const echt = sub.encrypt; let alt; if (art !== 'sofort') sub.encrypt = () => Promise.reject(new Error('Test'));
    try { t.set(ST, '{"wer":"G","neu":1}'); if (art !== 'sofort') await t.fertig(); if (art.startsWith('geschlossen')) { t.oeffnen(o); await t.fertig(); }
      alt = t.sicherung(); ck('Abbild verrät den wartenden Klartext nicht beim Speichern', !('wartend' in JSON.parse(JSON.stringify(alt)))); ck('geöffneten gesperrten Vorgang löschen: kein Absturz', (await faengt(() => t.loeschen(g))) === true && !eintrag(t, g)); await t.fertig();
    } finally { sub.encrypt = echt; }
    ck('zurückholen', t.zurueck(alt) === true); await t.fertig(); await t.fertig();
    ck('gelöscht und zurückgeholt (' + art + '): gesperrt, nichts im Klartext', eintrag(t, g).gesperrt && !eintrag(t, g).offen && !JSON.stringify(s.mem).includes('"neu":1') && !JSON.stringify(s.mem).includes('neu\\":1'));
    const t2 = oeffne(s); await t2.fertig(); ck('… neuester Stand auch nach Neustart', (await t2.gOeffnen(g, PIN)).ok && holen(t2) === '{"wer":"G","neu":1}' && t2.aktiv().name === 'G', holen(t2));
  }
  {
    const s = speicher(), t = oeffne(s), a = t.aktiv().id; t.set(ST, '{"wer":"A"}'); await t.fertig(); const alt = t.sicherung(); t.loeschen(a);
    const neu = t.neu('Neu'); t.set(ST, '{"wer":"Neu"}'); await t.fertig(); t.zurueck(alt); await t.fertig();
    ck('Rückgängig löscht keinen inzwischen angelegten Vorgang; der leere Ersatz verschwindet', t.liste().length === 2 && t.aktiv().id === a && t.ueberall(ST).find((v) => v.id === neu).wert === '{"wer":"Neu"}', t.liste());
    const t2 = oeffne(s); ck('… auch nach Neustart', t2.liste().length === 2 && holen(t2) === '{"wer":"A"}');
  }
  {
    // Abbild, während G geöffnet ist; danach G weiter geändert: Rückgängig lässt G offen und behält den neueren Stand
    const s = speicher(), { t, g } = await mitGesperrt(s), weg = t.neu('Weg'); await t.fertig(); await t.gOeffnen(g, PIN); t.set(ST, '{"g":1}'); await t.fertig();
    const alt = t.sicherung(); t.loeschen(weg); t.set(ST, '{"g":2}'); await t.fertig(); t.zurueck(alt); await t.fertig();
    ck('Rückgängig bei geöffnetem G: bleibt offen, neuester Stand, gelöschter Vorgang wieder da', t.aktiv().id === g && eintrag(t, g).offen && holen(t) === '{"g":2}' && !!eintrag(t, weg), [holen(t), eintrag(t, g)]);
    const t2 = oeffne(s); await t2.fertig(); ck('… auch nach Neustart', (await t2.gOeffnen(g, PIN)).ok && holen(t2) === '{"g":2}', holen(t2));
  }
  {
    // … und G vor dem Rückgängig schon wieder geschlossen: nie der ältere Stand aus dem Abbild
    const s = speicher(), { t, o, g } = await mitGesperrt(s), weg = t.neu('Weg'); await t.fertig(); await t.gOeffnen(g, PIN); t.set(ST, '{"g":1}'); await t.fertig();
    const alt = t.sicherung(); t.loeschen(weg); t.set(ST, '{"g":2}'); await t.fertig(); t.oeffnen(o); await t.fertig(); await t.fertig(); t.zurueck(alt); await t.fertig(); await t.fertig();
    ck('Rückgängig nach Ändern und Schließen von G: neuester Stand', (await t.gOeffnen(g, PIN)).ok && holen(t) === '{"g":2}', holen(t));
  }
  for (const art of ['nur Name', 'nur Angaben', 'gesperrt', 'ganz leer']) {
    const s = speicher(), t = oeffne(s), a = t.aktiv().id; t.umbenennen(a, 'A'); await t.fertig(); const alt = t.sicherung(), x = t.neu(art === 'nur Name' ? 'X' : ''); if (art !== 'nur Name' && art !== 'ganz leer') t.set(ST, '{"x":1}'); await t.fertig();
    if (art === 'gesperrt') { await t.gSperren(x, PIN, ''); await t.fertig(); } t.zurueck(alt); await t.fertig();
    ck('nach dem Abbild angelegt (' + art + '): ' + (art === 'ganz leer' ? 'verschwindet' : 'bleibt'), !!eintrag(t, x) === (art !== 'ganz leer') && t.aktiv().id === a, t.liste());
    ck('unbrauchbares Abbild: false, nichts ändert sich', t.zurueck(null) === false && t.zurueck({ liste: [] }) === false && t.aktiv().id === a);
  }
  // 12. Wartender gesperrter Vorgang wird automatisch gelöscht: danach nichts mehr ungesichert
  {
    let uhr = Date.UTC(2026, 11, 1); const s = speicher(), { t, o, g } = await mitGesperrt(s, { jetzt: () => uhr }), echt = sub.encrypt;
    sub.encrypt = () => Promise.reject(new Error('Test')); try { await t.gOeffnen(g, PIN); t.set(ST, '{"wer":"G3"}'); await t.fertig(); t.oeffnen(o); await t.fertig(); } finally { sub.encrypt = echt; }
    ck('wartet noch', t.ungesichert()); uhr += 40 * TAG; t.set(ST, '{"wer":"O2"}'); t.tage(30); await t.fertig(); ck('automatisch gelöscht: nichts mehr ungesichert', !eintrag(t, g) && !t.ungesichert() && s.mem[ST] === '{"wer":"O2"}', [t.liste().length, t.ungesichert()]);
  }
  // 13. Lesefehler: auch der zweite „erneut versuchen“ liest wieder
  {
    let nochmal = null, zahl = 0, geht = false; const s = speicher({ [ST]: 'x' }), get = s.roh.get; s.roh.get = (k, cb, f) => { if (k === VG) zahl++; if (geht) get(k, cb); else f(); };
    const t = oeffne(s, { lesefehler: (f) => { nochmal = f; } }); nochmal(); nochmal(); geht = true; nochmal(); ck('mehrfach „erneut versuchen“: am Ende geladen', zahl === 4 && t.bereit() && holen(t) === 'x', zahl);
  }
  // Vollerhebung 20.12.2026 (Issue #393, Rest): drei Überlebende
  // a) App-PIN wird ausgeschaltet, während das Sperren eines Vorgangs gerade die Liste verschlüsselt: das Sperren gilt trotzdem (kein Zurückrollen)
  {
    const s = speicher(), t = oeffne(s); t.umbenennen(t.aktiv().id, 'O'); t.set(ST, '{"wer":"O"}'); const g = t.neu('G'); t.set(ST, '{"wer":"G"}');
    await t.pinSetzen(PIN); await t.fertig();
    const echt = sub.encrypt; let zahl = 0;
    sub.encrypt = function () { zahl++; if (zahl === 2) t.pinAus(); return echt.apply(sub, arguments); };
    let r; try { r = await t.gSperren(g, P2, ''); } finally { sub.encrypt = echt; }
    await t.fertig(); await t.fertig();
    const gg = klar(s).liste.find((v) => v.id === g);
    ck('App-PIN aus während des Sperrens: Sperren gilt, G bleibt gesperrt und ohne Klartext', r === true && zahl >= 2 && gg && gg.sperre && !gg.daten && !t.ungesichert(), [r, zahl, gg && !!gg.sperre]);
    const t2 = oeffne(s); await t2.fertig();
    ck('… nach dem Neustart: G nur mit seiner PIN, Inhalt vollständig', (await t2.gOeffnen(g, P2)).ok && holen(t2) === '{"wer":"G"}');
  }
  // b) Sofort sperren (gZuJetzt) direkt nach einer Änderung im mit PIN geöffneten Vorgang: die Änderung geht nicht verloren, kein Klartext
  {
    const s = speicher(), { t, g } = await mitGesperrt(s); await t.gOeffnen(g, PIN); await t.fertig();
    t.set(ST, '{"wer":"G neu"}');
    ck('gZuJetzt: geschlossen', t.gZuJetzt() === true && t.aktiv().id !== g); await t.fertig(); await t.fertig();
    ck('… keine Klartext-Angaben von G in der Liste', !klar(s).liste.find((v) => v.id === g).daten && !JSON.stringify(s.mem).includes('G neu'));
    const t2 = oeffne(s); await t2.fertig();
    ck('… nach dem Neustart: letzte Änderung von G da', (await t2.gOeffnen(g, PIN)).ok && holen(t2) === '{"wer":"G neu"}', holen(t2));
  }
  // c) „Erneut versuchen“ nach gescheitertem Schreiben der Angaben (ohne PIN): schreibt die Angaben nach und meldet „gesichert“
  {
    let gesichert = 0; const s = speicher(), t = oeffne(s, { gesichert: () => { gesichert++; } }); t.set(ST, '{"x":1}'); await t.fertig();
    const echtSet = s.roh.set; s.roh.set = (k, v, f, ok) => (k === ST ? f && f() : echtSet(k, v, f, ok)); t.set(ST, '{"x":2}'); await t.fertig(); s.roh.set = echtSet;
    ck('Angaben nicht geschrieben: ungesichert', t.ungesichert() && s.mem[ST] === '{"x":1}', [t.ungesichert(), s.mem[ST]]);
    const r = await t.nochmal();
    ck('„Erneut versuchen“: Angaben nachgeschrieben, gesichert gemeldet', r === true && s.mem[ST] === '{"x":2}' && !t.ungesichert() && gesichert > 0, [r, s.mem[ST], gesichert]);
  }
  // Vollerhebung 22.12.2026 (Lauf 51055692853): zwei Überlebende. [tresor-klartext]
  {
    const s = speicher(), { t, o } = await mitGesperrt(s);
    for (const [was, id] of [['nicht gesperrt', o], ['unbekannt', 'gibtsnicht']]) { const r = await faengt(() => t.gAufheben(id, PIN)); ck('[tresor-klartext] Sperre aufheben, Vorgang ' + was + ': nur ok false, kein PIN-Versuch', JSON.stringify(r) === '{"ok":false}', r); }
  }
  for (const appPin of [false, true]) {
    // Sofort sperren: mit App-PIN darf nie etwas im Klartext in den Gerätespeicher; ohne App-PIN stehen dort sofort die Angaben des jetzt offenen Vorgangs
    const s = speicher(), { t, o, g } = await mitGesperrt(s); if (appPin) { ck('[tresor-klartext] App-PIN an', (await t.pinSetzen(P2)) !== false); await t.fertig(); }
    await t.gOeffnen(g, PIN); await t.fertig(); const ab = s.schreib.length; ck('[tresor-klartext] sofort sperren', t.gZuJetzt() === true && t.aktiv().id === o); const gleich = s.mem[ST];
    await t.fertig(); await t.fertig();
    // „"wer"“ mit Anführungszeichen suchen: die drei Buchstaben allein kommen zufällig auch im verschlüsselten Text (Base64) vor
    if (appPin) ck('[tresor-klartext] mit App-PIN: Angaben nie im Klartext geschrieben', !s.schreib.slice(ab).includes(ST) && !/"wer\\*"/.test(JSON.stringify(s.mem)), [s.schreib.slice(ab), s.mem[ST]]);
    else ck('[tresor-klartext] ohne App-PIN: sofort die Angaben des offenen Vorgangs, nicht die des gesperrten', gleich === '{"wer":"O"}' && s.mem[ST] === '{"wer":"O"}', [gleich, s.mem[ST]]);
  }
  console.log((fehler ? 'FEHLER: ' : 'OK: ') + '[kette-tresor-schutz] ' + (n - fehler) + ' von ' + n + ' Prüfungen bestanden');
  process.exit(fehler ? 1 : 0);
})().catch((e) => { console.log('ABSTURZ', e.stack); process.exit(1); });
