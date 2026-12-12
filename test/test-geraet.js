// Geräteschlüssel (src/geraet.js): Krypto-Rundreise, Umstellung alter Klartext-Werte (Migration), Reihenfolge beim Schreiben,
// Lesefehler (Schlüssel gerade nicht lesbar), neuer Schlüssel, Klartext-Rückfall, Zusammenspiel mit den Vorgängen (src/vorgaenge.js, PIN)
// und die Schlüsselquelle der App (natives Plugin). Den Browser-Weg (IndexedDB, nicht exportierbar) prüft test/e2e-sicherheit.js in Chromium.
// Aufruf: node test/test-geraet.js
'use strict';
const G = require('../src/geraet.js');
const Vorgaenge = require('../src/vorgaenge.js');
let n = 0, fails = 0;
const ck = (name, c, x) => { n++; if (!c) { fails++; console.log('FAIL', name, x === undefined ? '' : JSON.stringify(x)); } else console.log('ok  ', name); };
const sc = globalThis.crypto.subtle;
const schluessel = () => sc.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
const warte = (ms) => new Promise((r) => setTimeout(r, ms || 0));
const bereit = async (h) => { for (let i = 0; i < 200 && h.status() === 'laedt'; i++) await warte(5); await h.fertig(); await warte(5); };

// Speicher wie localStorage hinter StoreRoh (Rückrufe, synchron)
function speicher(start) {
  const m = new Map(Object.entries(start || {}));
  return {
    m,
    get: (k, cb) => cb(m.has(k) ? m.get(k) : null),
    set: (k, v, fehler, ok) => { m.set(k, String(v)); if (ok) ok(); },
    remove: (k) => { m.delete(k); },
    keys: (cb) => cb([...m.keys()])
  };
}
const holen = (h, k) => new Promise((res, rej) => h.get(k, res, () => rej(new Error('lesefehler'))));

(async () => {
  // 1. Rundreise und Bindung an den Namen
  const k1 = await schluessel();
  const e1 = await G.verschluesseln(k1, 'lotse.state', '{"a":"Gesundheit: Pflegegrad 3"}');
  ck('[geraet] Rundreise: Präfix SOLOG1:, kein Klartext', e1.startsWith('SOLOG1:') && !e1.includes('Pflegegrad'));
  ck('Rundreise: entschlüsselt gleich', (await G.entschluesseln(k1, 'lotse.state', e1)) === '{"a":"Gesundheit: Pflegegrad 3"}');
  ck('Zwei Verschlüsselungen desselben Werts unterscheiden sich (zufälliger IV)', (await G.verschluesseln(k1, 'lotse.state', 'x')) !== (await G.verschluesseln(k1, 'lotse.state', 'x')));
  ck('Unter anderem Namen nicht lesbar (Name ist mitgeschützt)', await G.entschluesseln(k1, 'lotse.einfach', e1).then(() => false, () => true));
  ck('Mit anderem Schlüssel nicht lesbar', await G.entschluesseln(await schluessel(), 'lotse.state', e1).then(() => false, () => true));
  const kaputt = e1.slice(0, -4) + (e1.slice(-4) === 'AAAA' ? 'BBBB' : 'AAAA');
  ck('Veränderter Wert wird erkannt (Prüfsumme)', await G.entschluesseln(k1, 'lotse.state', kaputt).then(() => false, () => true));

  // 2. Umstellung alter Klartext-Werte
  const alt = { 'lotse.state': '{"s":{"miete":"640"},"p":{"name":"Erika"}}', 'lotse.vorgaenge': '{"v":1,"tage":0}', 'lotse.ack': '1', 'lotse.vorlesenTempo': 'langsam', 'fremd.app': 'bleibt' };
  const s1 = speicher(alt);
  let gemeldet = null;
  const h1 = G.huelle(s1, () => Promise.resolve({ key: k1, neu: true }), { bereit: (st) => { gemeldet = st; } });
  let frueh = null; h1.get('lotse.state', (v) => { frueh = v; }); // vor dem Laden: wartet
  ck('Vor dem Laden: Anfrage wartet (keine Antwort mit leerem Stand)', frueh === null && h1.status() === 'laedt');
  await bereit(h1);
  ck('Nach dem Laden: Status „an“ gemeldet, wartende Anfrage beantwortet', gemeldet === 'an' && frueh === alt['lotse.state']);
  ck('Umstellung: lotse.* verschlüsselt im Speicher', ['lotse.state', 'lotse.vorgaenge', 'lotse.ack'].every((k) => s1.m.get(k).startsWith('SOLOG1:')), Object.fromEntries(s1.m));
  ck('Umstellung: kein Klartext mehr', ![...s1.m.values()].some((v) => v.includes('Erika')));
  ck('Umstellung: fremde Schlüssel bleiben im Klartext, altes Vorlesetempo (Vorlesen entfernt 08.12.2026) wird verschlüsselt', s1.m.get('fremd.app') === 'bleibt' && String(s1.m.get('lotse.vorlesenTempo')).indexOf('SOLOG1:') === 0);
  ck('Umstellung: Werte lesbar wie vorher', (await holen(h1, 'lotse.state')) === alt['lotse.state'] && (await holen(h1, 'lotse.ack')) === '1');
  ck('Umstellung gezählt (mit altem Vorlesetempo)', h1.info().umgestellt === 4, h1.info());

  // 3. Schreiben, Reihenfolge, Löschen
  let okN = 0;
  h1.set('lotse.state', 'eins', null, () => okN++); h1.set('lotse.state', 'zwei', null, () => okN++); h1.set('lotse.state', 'drei', null, () => okN++);
  ck('Lesen direkt nach dem Setzen: neuester Wert (aus dem Speicher der Seite)', (await holen(h1, 'lotse.state')) === 'drei');
  await h1.fertig();
  ck('Schreiben nacheinander: der letzte Wert kommt zuletzt an', (await G.entschluesseln(k1, 'lotse.state', s1.m.get('lotse.state'))) === 'drei' && okN === 3);
  h1.set('lotse.haken', '{"x":true}'); h1.remove('lotse.haken'); await h1.fertig();
  ck('Setzen, dann Löschen: gelöscht (Reihenfolge bleibt)', !s1.m.has('lotse.haken') && (await holen(h1, 'lotse.haken')) === null);
  h1.set('fremd.app', 'neu'); ck('Fremde Schlüssel: unverändert im Klartext', s1.m.get('fremd.app') === 'neu');

  // 4. Neustart mit demselben Schlüssel
  const h2 = G.huelle(s1, () => Promise.resolve({ key: k1, neu: false }));
  await bereit(h2);
  ck('Neustart: Werte lesbar, nichts umgestellt', (await holen(h2, 'lotse.state')) === 'drei' && h2.info().umgestellt === 0);

  // 5. Schlüssel neu (z. B. Website-Daten teilweise gelöscht): alte verschlüsselte Werte sind unlesbar und werden entfernt
  const h3 = G.huelle(speicher(Object.fromEntries(s1.m)), () => schluessel().then((key) => ({ key, neu: true })));
  await bereit(h3);
  ck('Neuer Schlüssel: alte Werte gelten als leer, unlesbar gezählt', (await holen(h3, 'lotse.state')) === null && h3.info().unlesbar >= 2, h3.info());
  // Vertriebsreife-Prüfung 12.12.2026, Fund 4: entfernte Werte gezählt (die App meldet sie einmal, src/app.js geraetUnlesbar); mit altem Schlüssel nichts entfernt
  ck('[vr-geraet-unlesbar] Neuer Schlüssel: entfernte Werte gezählt (info().entfernt), danach weg', h3.info().entfernt === h3.info().unlesbar && h3.info().entfernt >= 2, h3.info());
  { const s6 = speicher(Object.fromEntries(s1.m)); const h6 = G.huelle(s6, () => schluessel().then((key) => ({ key, neu: false }))); await bereit(h6);
    ck('[vr-geraet-unlesbar] Fremder, nicht neuer Schlüssel: nichts entfernt, nichts gemeldet', h6.info().entfernt === 0 && h6.info().unlesbar >= 2 && s6.m.has('lotse.state'), h6.info()); }

  // 6. Schlüssel gerade nicht lesbar (iPhone gesperrt, Keystore nicht bereit): nichts lesen, nichts überschreiben, später erneut
  let gibt = false;
  const s4 = speicher(Object.fromEntries(s1.m));
  const vorher = s4.m.get('lotse.state');
  const h4 = G.huelle(s4, () => (gibt ? Promise.resolve({ key: k1, neu: false }) : Promise.reject(new Error('gesperrt'))));
  await bereit(h4);
  ck('Lesefehler: Status „fehler“', h4.status() === 'fehler');
  ck('Lesefehler: Lesen meldet Fehler (nicht „leer“)', await holen(h4, 'lotse.state').then(() => false, () => true));
  let fehlerGemeldet = false; h4.set('lotse.state', 'überschreiben?', () => { fehlerGemeldet = true; }); await h4.fertig();
  ck('Lesefehler: Schreiben abgelehnt, alter Wert unverändert', fehlerGemeldet && s4.m.get('lotse.state') === vorher);
  gibt = true; h4.nochmal(); await bereit(h4);
  ck('Nach erneutem Versuch: lesbar', h4.status() === 'an' && (await holen(h4, 'lotse.state')) === 'drei');

  // 7. Keine sichere Ablage: wie bisher (Klartext)
  const s5 = speicher({ 'lotse.ack': '1' });
  const h5 = G.huelle(s5, () => Promise.resolve(null));
  await bereit(h5);
  h5.set('lotse.state', 'klar');
  ck('Ohne sichere Ablage: Status „klar“, Werte wie bisher', h5.status() === 'klar' && s5.m.get('lotse.state') === 'klar' && (await holen(h5, 'lotse.ack')) === '1');
  ck('Ohne Schlüsselquelle: der bisherige Speicher selbst (keine Änderung)', G.huelle(s5, null) === s5);

  // 8. Mit den Vorgängen und der PIN: im Speicher nie Klartext, nach Neustart alles da
  const s6 = speicher({ 'lotse.state': '{"s":{"gdb":"50"},"p":{"name":"Max"}}' });
  const h6 = G.huelle(s6, () => Promise.resolve({ key: k1, neu: false }));
  const tr = Vorgaenge.tresor(h6, { iter: 1000 });
  for (let i = 0; i < 100 && !tr.bereit(); i++) await warte(5);
  ck('Vorgänge: alter Stand übernommen', tr.bereit() && JSON.parse(await new Promise((r) => tr.get('lotse.state', r))).s.gdb === '50');
  tr.set('lotse.state', '{"s":{"gdb":"70"},"p":{"name":"Max Mustermann"}}'); tr.neu('Familie Beispiel');
  await tr.fertig(); await h6.fertig();
  // Suchwörter so, dass verschlüsselter Text (Base64) sie nicht zufällig enthält: „gdb“ allein kam darin vor (offener Einzelpunkt 05.12.2026).
  // Mit Anführungszeichen und Doppelpunkt kann Base64 sie nicht bilden; Namen mit Leerzeichen ebenso nicht.
  ck('Vorgänge: Speicher enthält keinen Klartext (Name des Vorgangs, Angaben)', ![...s6.m.values()].some((v) => /Max Mustermann|Familie Beispiel|"gdb"\s*:|"s"\s*:\s*\{/.test(v)), Object.fromEntries(s6.m));
  ck('Vorgänge: PIN zusätzlich setzbar', await tr.pinSetzen('480263'));
  await tr.fertig(); await h6.fertig();
  const h7 = G.huelle(s6, () => Promise.resolve({ key: k1, neu: false }));
  const tr2 = Vorgaenge.tresor(h7, { iter: 1000 });
  for (let i = 0; i < 100 && !tr2.gesperrt(); i++) await warte(5);
  ck('Neustart: mit PIN gesperrt', tr2.gesperrt());
  ck('Neustart: Entsperren mit PIN, Vorgänge da', (await tr2.entsperren('480263')).ok && tr2.liste().some((v) => v.name === 'Familie Beispiel'));

  // 9. Schlüsselquelle der App: Plugin liefert 32 Byte, daraus wird ein nicht exportierbarer Schlüssel
  const roh = new Uint8Array(32); globalThis.crypto.getRandomValues(roh);
  const q = G.nativQuelle({ holen: () => Promise.resolve({ schluessel: Buffer.from(roh).toString('base64'), neu: false }) });
  const r = await q();
  ck('App-Quelle: AES-GCM-Schlüssel, nicht exportierbar', r.key.algorithm.name === 'AES-GCM' && r.key.extractable === false && await sc.exportKey('raw', r.key).then(() => false, () => true));
  ck('App-Quelle: falsche Länge abgelehnt', await G.nativQuelle({ holen: () => Promise.resolve({ schluessel: 'AAAA', neu: true }) })().then(() => false, () => true));
  ck('App-Quelle: ohne Plugin keine Quelle (Klartext wie bisher)', G.nativQuelle(null) === null && G.nativQuelle({}) === null);
  ck('Browser-Quelle: ohne IndexedDB keine Quelle (Klartext wie bisher)', G.webQuelle(null) === null || typeof indexedDB !== 'undefined');

  console.log(fails ? '\n' + fails + ' von ' + n + ' FEHLGESCHLAGEN' : '\nGeräteschlüssel: ' + n + ' Prüfungen bestanden');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.log('FAIL Absturz', e); process.exit(1); });
