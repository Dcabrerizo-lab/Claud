// [kette-vorgaenge-raender] Tresor (src/vorgaenge.js): Ränder, die die Oberfläche selten trifft (Qualitätstor Punkt 3, Mutationstest Abläufe,
// Überlebende vorgaenge.js „zuletzt“ beim Verschlüsseln, Fehlerzweig beim Speichern, Zähler der Fehlversuche nach „PIN aus“, unverändertes
// Setzen, Öffnen unbekannter Vorgänge, Weitergabe ohne Daten). Ohne Browser, WebCrypto aus Node.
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
const oeffne = (s, o) => V.tresor(s.roh, Object.assign({ iter: 2000, gesperrt: () => {}, fehler: () => {} }, o || {}));
const holen = (t, k) => { let r; t.get(k, (v) => { r = v; }); return r; };
const meta = (s) => { const k = Object.keys(s.mem).find((x) => /vorg/i.test(x) && s.mem[x].startsWith('{"v":')); return k ? JSON.parse(s.mem[k]) : null; };

(async () => {
  // 1. Geräte-PIN mit „automatisch löschen“: Der Zeitpunkt des letzten Öffnens (zuletzt) bleibt auch verschlüsselt gespeichert. Springt die
  //    Geräteuhr danach um mehr als ein Jahr vor, wird beim Start nicht ohne PIN gelöscht (erst nachgefragt). Gegenprobe: echter Ablauf → gelöscht.
  for (const sprung of [true, false]) {
    let uhr = Date.UTC(2026, 11, 14);
    const s = speicher(); let t = oeffne(s, { jetzt: () => uhr });
    t.neu('A'); t.set('lotse.state', '{"wer":"A"}'); t.tage(30); await t.fertig();
    ck('PIN setzen klappt', (await t.pinSetzen('482913')) === true); await t.fertig();
    const m = meta(s);
    ck('verschlüsselt gespeichert: zuletzt bleibt erhalten', m && m.pin && m.zuletzt > 0, m && { zuletzt: m.zuletzt, pin: !!m.pin });
    uhr += sprung ? 2 * 365 * TAG : 40 * TAG;
    t = oeffne(s, { jetzt: () => uhr, sprung: () => {} }); await t.fertig(); // gesperrt: gefragt wird erst nach dem Entsperren
    const m2 = meta(s);
    if (sprung) ck('Uhr um 2 Jahre vor (mit PIN, gesperrt): nicht ohne PIN gelöscht', !!(m2 && m2.pin), Object.keys(s.mem));
    else ck('Gegenprobe: echter Ablauf nach 40 Tagen (mit PIN): beim Start gelöscht', !(m2 && m2.pin), m2);
  }
  // 2. Verschlüsseln scheitert beim PIN-Setzen: false, die Angaben bleiben im Klartext lesbar (kein Datenverlust), keine PIN
  {
    const s = speicher(), t = oeffne(s);
    t.neu('A'); t.set('lotse.state', '{"wer":"A"}'); await t.fertig();
    const sub = globalThis.crypto.subtle, echt = sub.encrypt;
    sub.encrypt = () => Promise.reject(new Error('Test: Verschlüsseln geht nicht'));
    let r; try { r = await t.pinSetzen('482913'); await t.fertig(); } finally { sub.encrypt = echt; }
    ck('Verschlüsseln scheitert: pinSetzen gibt false', r === false, r);
    ck('Verschlüsseln scheitert: keine PIN, Angaben weiter im Gerätespeicher', !t.pinAn() && s.mem['lotse.state'] === '{"wer":"A"}', [t.pinAn(), s.mem['lotse.state']]);
  }
  // 3. „PIN aus“ setzt den Zähler der Fehlversuche zurück: Nach erneutem PIN-Setzen gibt es erst nach 5 neuen Fehlversuchen eine Wartezeit
  {
    const s = speicher(); let t = oeffne(s);
    t.neu('A'); t.set('lotse.state', '{"wer":"A"}'); await t.fertig();
    await t.pinSetzen('482913'); await t.fertig();
    ck('PIN aus', (await t.pinAus()) !== false); await t.fertig();
    await t.pinSetzen('482913'); await t.fertig();
    const m = meta(s);
    ck('nach PIN aus und neuer PIN: kein Zähler der Fehlversuche gespeichert', m && !m.fehl && !m.sperreBis, m && { fehl: m.fehl, sperreBis: m.sperreBis });
    t = oeffne(s); await t.fertig();
    let w = null;
    for (let i = 0; i < 4; i++) w = await t.entsperren('000000');
    ck('4 Fehlversuche nach neuer PIN: noch keine Wartezeit', w && w.ok === false && !w.warten, w);
    w = await t.entsperren('000000');
    ck('Gegenprobe: 5. Fehlversuch → Wartezeit', w && w.ok === false && w.warten > 0, w);
  }
  // 3b. Wartezeit nach Fehlversuchen läuft auf einer Uhr, die sich nicht verstellen lässt (performance.now): Stellt jemand die Geräteuhr
  //     während der Wartezeit eine Stunde vor, öffnet auch die richtige PIN noch nicht (S17)
  {
    const s = speicher(); let t = oeffne(s);
    t.neu('A'); t.set('lotse.state', '{"wer":"A"}'); await t.fertig();
    await t.pinSetzen('482913'); await t.fertig();
    t = oeffne(s); await t.fertig();
    for (let i = 0; i < 5; i++) await t.entsperren('000000');
    const echt = Date.now;
    let w;
    try { Date.now = () => echt() + 3600e3; w = await t.entsperren('482913'); } finally { Date.now = echt; }
    ck('Geräteuhr während der Wartezeit vorgestellt: richtige PIN öffnet noch nicht', w && w.ok === false && w.warten > 0 && !t.bereit(), w);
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
