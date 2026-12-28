// [kette-tresor-schutz] Tresor (src/vorgaenge.js) bei Störungen und in seltenen Reihenfolgen: beschädigter Gerätespeicher, Speicher wirft eine Ausnahme, asynchrones Lesen,
// Meldung beim automatischen Löschen, Rückgängig. Überall gilt: keine Angabe verloren, klare Antwort statt Absturz. Qualitätstor Punkt 3, Vollerhebung 18.12.2026 (Issue #393). Ohne Browser.
// Aufruf: node test/test-kette-tresor-schutz.js
'use strict';
const V = require('../src/vorgaenge.js');
let n = 0, fehler = 0;
const ck = (name, ok, info) => { n++; if (!ok) { fehler++; console.log('FEHLER [kette-tresor-schutz] ' + name + (info !== undefined ? ' -> ' + JSON.stringify(info).slice(0, 600) : '')); } };
const TAG = 864e5, VG = 'lotse.vorgaenge', ST = 'lotse.state';
function speicher(start) {
  const mem = Object.assign({}, start), s = { mem, wirft: null, schreib: [] };
  s.roh = { get: (k, cb) => cb(k in mem ? mem[k] : null), remove: (k) => { delete mem[k]; },
    set: (k, v, f, ok) => { if (s.wirft === k) throw new Error('Test: Gerätespeicher wirft'); s.schreib.push(k); mem[k] = String(v); if (ok) ok(); } };
  return s;
}
const oeffne = (s, o) => V.tresor(s.roh, Object.assign({ fehler: () => {} }, o || {}));
const holen = (t, k) => { let r; t.get(k || ST, (v) => { r = v; }); return r; };
const klar = (s) => JSON.parse(s.mem[VG]).klar;
const faengt = async (f) => { try { return await f(); } catch (e) { return 'Ausnahme: ' + (e && e.message); } };
const eintrag = (t, id) => t.liste().find((v) => v.id === id);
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
    // „geöffnet“ zeigt auf einen Vorgang, den es nicht gibt: der erste wird geöffnet
    const c = { aktiv: 'weg', liste: [gut, { ...gut, id: 'b1', name: 'B' }] };
    ck('geöffneter Vorgang fehlt: erster Vorgang offen', oeffne(speicher({ [VG]: JSON.stringify({ v: 1, tage: 0, klar: c }) })).aktiv().id === 'a1');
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
    const s = speicher(), t = oeffne(s); t.set(ST, 'x'); t.tage(30); await t.fertig();
    const t2 = oeffne(s); await t2.allesLoeschen(); await t2.fertig();
    let gefragt = 0; const t3 = oeffne(s, { sprung: () => { gefragt++; } });
    ck('Alles löschen: Einstellung bleibt, kein Uhrsprung-Hinweis, nichts ungesichert', !t2.ungesichert() && gefragt === 0 && t3.tage() === 30 && holen(t3) === null, [gefragt, t3.tage()]);
  }
  // 4. Lesen des Gerätespeichers: „erneut versuchen“ liest nie doppelt und nie über einen geladenen Stand
  {
    const s = speicher({ [ST]: '{"x":1}' }), zaehl = {}; let art = 'fehler', offen = [], nochmal = null, bereit = 0;
    s.roh.get = (k, cb, f) => { zaehl[k] = (zaehl[k] || 0) + 1; if (art === 'fehler') return f(); offen.push(() => cb(k in s.mem ? s.mem[k] : null)); };
    const t = oeffne(s, { lesefehler: (f) => { nochmal = f; }, bereit: () => { bereit++; } });
    ck('Lesefehler: kein Absturz, tage() ist 0', !t.bereit() && t.tage() === 0);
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
    // Nur lotse.vorgaenge scheitert (Angaben selbst passen noch): nie „gesichert“ melden; „Alles löschen“ danach: nichts mehr offen
    let gesichert = 0; const s = speicher(), t = oeffne(s, { gesichert: () => { gesichert++; } }); t.set(ST, '{"x":1}'); await t.fertig();
    const echt = s.roh.set; s.roh.set = (k, v, f, ok) => (k === VG ? f() : echt(k, v, f, ok));
    t.umbenennen(t.aktiv().id, 'Neu'); await t.fertig(); const r = await t.nochmal();
    ck('nur die Vorgangsliste scheitert: weiter ungesichert', r === false && t.ungesichert() && gesichert === 0, [r, gesichert]);
    s.roh.set = echt; t.allesLoeschen(); ck('„Alles löschen“ nach einem Speicherfehler: nichts mehr ungesichert', t.ungesichert() === false);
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
  {
    const s = speicher(), t = oeffne(s), a = t.aktiv().id; t.set(ST, '{"wer":"A"}'); await t.fertig(); const alt = t.sicherung(); t.loeschen(a);
    const neu = t.neu('Neu'); t.set(ST, '{"wer":"Neu"}'); await t.fertig(); t.zurueck(alt); await t.fertig();
    ck('Rückgängig löscht keinen inzwischen angelegten Vorgang; der leere Ersatz verschwindet', t.liste().length === 2 && t.aktiv().id === a && t.ueberall(ST).find((v) => v.id === neu).wert === '{"wer":"Neu"}', t.liste());
    const t2 = oeffne(s); ck('… auch nach Neustart', t2.liste().length === 2 && holen(t2) === '{"wer":"A"}');
  }
  for (const art of ['nur Name', 'nur Angaben', 'ganz leer']) {
    const s = speicher(), t = oeffne(s), a = t.aktiv().id; t.umbenennen(a, 'A'); await t.fertig(); const alt = t.sicherung(), x = t.neu(art === 'nur Name' ? 'X' : ''); if (art !== 'nur Name' && art !== 'ganz leer') t.set(ST, '{"x":1}'); await t.fertig();
    t.zurueck(alt); await t.fertig();
    ck('nach dem Abbild angelegt (' + art + '): ' + (art === 'ganz leer' ? 'verschwindet' : 'bleibt'), !!eintrag(t, x) === (art !== 'ganz leer') && t.aktiv().id === a, t.liste());
    ck('unbrauchbares Abbild: false, nichts ändert sich', t.zurueck(null) === false && t.zurueck({ liste: [] }) === false && t.aktiv().id === a);
  }
  // 13. Lesefehler: auch der zweite „erneut versuchen“ liest wieder
  {
    let nochmal = null, zahl = 0, geht = false; const s = speicher({ [ST]: 'x' }), get = s.roh.get; s.roh.get = (k, cb, f) => { if (k === VG) zahl++; if (geht) get(k, cb); else f(); };
    const t = oeffne(s, { lesefehler: (f) => { nochmal = f; } }); nochmal(); nochmal(); geht = true; nochmal(); ck('mehrfach „erneut versuchen“: am Ende geladen', zahl === 4 && t.bereit() && holen(t) === 'x', zahl);
  }
  // c) „Erneut versuchen“ nach gescheitertem Schreiben der Angaben: schreibt die Angaben nach und meldet „gesichert“
  {
    let gesichert = 0; const s = speicher(), t = oeffne(s, { gesichert: () => { gesichert++; } }); t.set(ST, '{"x":1}'); await t.fertig();
    const echtSet = s.roh.set; s.roh.set = (k, v, f, ok) => (k === ST ? f && f() : echtSet(k, v, f, ok)); t.set(ST, '{"x":2}'); await t.fertig(); s.roh.set = echtSet;
    ck('Angaben nicht geschrieben: ungesichert', t.ungesichert() && s.mem[ST] === '{"x":1}', [t.ungesichert(), s.mem[ST]]);
    const r = await t.nochmal();
    ck('„Erneut versuchen“: Angaben nachgeschrieben, gesichert gemeldet', r === true && s.mem[ST] === '{"x":2}' && !t.ungesichert() && gesichert > 0, [r, s.mem[ST], gesichert]);
  }
  console.log((fehler ? 'FEHLER: ' : 'OK: ') + '[kette-tresor-schutz] ' + (n - fehler) + ' von ' + n + ' Prüfungen bestanden');
  process.exit(fehler ? 1 : 0);
})().catch((e) => { console.log('ABSTURZ', e.stack); process.exit(1); });
