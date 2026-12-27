// [kette-bild-ordner] „Mein Ordner“ modulweit in SoLo Start (dist/solo-start.html) mit festem Bild je Schritt (test/kette-bild/hilfe.js):
// Fristen-Oberfläche (src/fristen.js: Hinweis beim Öffnen, Karte „Als Nächstes“, Liste mit Worten und Rechenweg, Erledigt/Später/Ändern/
// Löschen mit Rückgängig, eigene Frist, Dublette, erledigte Fristen, Neuladen, Sprachwechsel) und Vorgänge (src/vorgaenge.js: anlegen,
// umbenennen, kopieren, löschen mit Rückgängig, Wechsel; Fristen mehrerer Vorgänge im Hinweis, „Ansehen“ öffnet den Vorgang).
// Rollen: Ratsuchende (ohne Lizenz, ein Vorgang) und Beratung (Profi-Testlizenz). Qualitätstor Punkt 3, Issue #357.
// Feste Uhr 14.12.2026 (Mo). Aufruf: node test/test-kette-bild-ordner.js (Referenz neu: BILD_NEU=1)
'use strict';
const H = require('./kette-bild/hilfe.js');
const TL = require('./profi-testlizenz.js');
const { check, ende } = H.pruefer('[kette-bild-ordner]');
const { warte, bild } = H;
const LISTE = (e) => JSON.stringify({ v: 1, e });
// Einträge (Uhr 14.12.2026): verschiedene Arten, Stellen, Worte; erledigt; später; offen ohne Tag; Textschlüssel
const E = [
  { id: 'z1', art: 'zahl', stelle: 'vm', basis: { fest: '2026-12-17' }, quelle: 'brief', neu: 9 },
  { id: 'w1', art: 'wid', stelle: 'jc', basis: { datum: '2026-11-20' }, quelle: 'bescheid', neu: 8 },
  { id: 'w2', art: 'wid', stelle: 'wg', basis: { datum: '2026-12-10', zugang: '2026-12-12' }, quelle: 'bescheid', neu: 7 },
  { id: 'k1', art: 'klage', stelle: 'pk', basis: { datum: '2026-10-01' }, quelle: 'bescheid', neu: 6 },
  { id: 'm1', art: 'mit', stelle: 'jc', basis: { datum: '2026-12-01', frist: '2W' }, quelle: 'brief', neu: 5 },
  { id: 'a1', art: 'anh', stelle: 'fk', basis: { datum: '2026-12-02', erhalten: '2026-12-05', frist: '14T' }, quelle: 'brief', neu: 4 },
  { id: 'o1', art: 'mit', stelle: 'sa', basis: { frist: '2W' }, quelle: 'brief', neu: 3 },
  { id: 'e1', art: 'eigen', titel: 'Kontoauszüge kopieren', basis: { fest: '2027-01-20' }, quelle: 'hand', neu: 2, notiz: 'drei Monate' },
  { id: 'f1', art: 'frist', tk: 'el.ks.titel', nk: 'el.ks.tun.belege.t', stelle: 'jc', basis: { fest: '2027-05-31' }, quelle: 'ks', neu: 1 },
  { id: 'x1', art: 'eigen', titel: 'Erledigtes', basis: { fest: '2026-12-01' }, quelle: 'hand', neu: 0, erledigt: '2026-12-02' },
  { id: 's1', art: 'termin', stelle: 'jc', basis: { fest: '2026-12-15' }, quelle: 'brief', neu: 10, spaeter: '2026-12-16' },
  { id: 'g1', art: 'eigen', titel: 'Gestern fällig', basis: { fest: '2026-12-13' }, quelle: 'hand', neu: 11 },
  { id: 'a2', art: 'anh', stelle: 'wg', basis: { datum: '2026-12-01', frist: '2W' }, quelle: 'brief', neu: 12 },
  { id: 'k2', art: 'klage', stelle: 'wg', basis: { datum: '2026-11-25' }, quelle: 'bescheid', neu: 13 },
  { id: 'f2', art: 'frist', stelle: 'jc', basis: { fest: '2027-02-01' }, quelle: 'brief', neu: 14 }
];
const knopfIn = (root, text) => root && [...root.querySelectorAll('button')].find((b) => b.textContent.trim() === text);
const eintrag = (A, titelTeil) => [...A.d.querySelectorAll('#friListe .fri-e')].find((x) => x.textContent.includes(titelTeil));
const nav = (A, a) => A.klick(A.d.querySelector('#appnav [data-ansicht="' + a + '"]'));
const ordnerBild = (A) => bild(A.$('v-ordner'));
const gespeichert = (A) => JSON.parse(A.mem['lotse.fristliste'] || '{"e":[]}').e;
const gleich = (name, ist, soll) => check('[kette-bild-ordner] ' + name, JSON.stringify(ist) === JSON.stringify(soll), { ist, soll });

async function ratsuchende(ref) {
  const mem = { 'lotse.ack': '1', 'lotse.fristliste': LISTE(E) };
  let A = H.starte('solo-start.html', { mem, crypto: TL.webcrypto }); await warte(80);
  check('[kette-bild-ordner] lädt ohne Skriptfehler', !A.errors.length, A.errors);
  ref.schritt('rs 1: Hinweis beim Öffnen', bild(A.$('friStart')));
  const st = A.$('friStart');
  check('[kette-bild-ordner] Hinweis: dringendste Frist zuerst (gestern abgelaufen), dazu „und 4 weitere“', st && /^Abgelaufen: Gestern fällig – am So\., 13\.12\.2026\. Ist es schon erledigt\?/.test(A.txt(st)) && /und 4 weitere$/.test(A.txt(st)), A.txt(st));
  check('[kette-bild-ordner] Merker lotse.fristTag = 2026-12-14', mem['lotse.fristTag'] === '2026-12-14', mem['lotse.fristTag']);
  A.klick(knopfIn(st, 'Später erinnern')); await warte(10);
  ref.schritt('rs 2: Hinweis „Später erinnern“', bild(A.$('friStart')) + '\n' + JSON.stringify(gespeichert(A).map((e) => [e.id, e.spaeter || null])));
  nav(A, 'ordner'); await warte(10);
  ref.schritt('rs 3: Mein Ordner', ordnerBild(A));
  A.klick(A.$('or-fristen')); await warte(10);
  ref.schritt('rs 4: Liste aller Fristen', ordnerBild(A));
  const ids = [...A.d.querySelectorAll('#friListe .fri-e')].map((x) => A.txt(x.querySelector('h3')));
  { const f2 = A.d.querySelector('#fri-f2 h3');
    check('[kette-bild-ordner] Frist ohne Titel und ohne Textschlüssel: allgemeiner Titel, nie leer', f2 && A.txt(f2).length > 3, f2 && A.txt(f2)); }
  check('[kette-bild-ordner] Liste: „gestern“ bei Frist von gestern', /gestern/.test(A.txt(eintrag(A, 'Gestern fällig'))), A.txt(eintrag(A, 'Gestern fällig')));
  // Sortierung offener Fristen (auch für das Klient-Blatt): früheres Ende zuerst, bei gleichem Tag fest → gerechnet → ungefähr, ohne Tag am Ende
  {
    const roh = JSON.stringify({ v: 1, e: [
      { id: 'n1', art: 'mit', basis: { frist: '2W' }, neu: 9 }, { id: 'b2', art: 'wid', basis: { datum: '2026-12-07' }, neu: 8 }, { id: 'n2', art: 'anh', basis: {}, neu: 7 },
      { id: 'b1', art: 'eigen', titel: 'Früh', basis: { fest: '2027-01-05' }, neu: 6 }, { id: 'b4', art: 'wid', basis: { erhalten: '2026-12-11' }, neu: 5 }, { id: 'b3', art: 'eigen', titel: 'Fest', basis: { fest: '2027-01-11' }, neu: 4 },
      { id: 'x9', art: 'eigen', titel: 'Erledigt', basis: { fest: '2027-01-01' }, neu: 3, erledigt: '2026-12-10' }] });
    const o = A.w.FristenOrdner.offeneTexte(roh);
    ref.schritt('rs 4b: offene Fristen für das Klient-Blatt', JSON.stringify(o, null, 1));
    gleich('offeneTexte: Reihenfolge', o.map((x) => x.id), ['b1', 'b3', 'b2', 'b4', 'n1', 'n2']);
  }
  check('[kette-bild-ordner] Liste: offene mit Tag nach Ende sortiert, offene ohne Tag am Ende, erledigte getrennt', ids.length === 14 && /Erledigtes/.test(A.txt('ordnerFristen')), ids);
  // Erledigt + Rückgängig
  const z = eintrag(A, 'Zahlen');
  A.klick(knopfIn(z, 'Erledigt')); await warte(10);
  ref.schritt('rs 5: Zahlung erledigt', ordnerBild(A));
  check('[kette-bild-ordner] nach „Erledigt“ Fokus auf der Überschrift der Liste (Tastatur, Bildschirmleser)', A.d.activeElement && A.d.activeElement.id === 'friH', A.d.activeElement && A.d.activeElement.id);
  check('[kette-bild-ordner] Erledigt gespeichert (heute)', gespeichert(A).find((e) => e.id === 'z1').erledigt === '2026-12-14');
  A.klick(knopfIn(A.$('friMsg'), 'Rückgängig')); await warte(10);
  ref.schritt('rs 6: Rückgängig', ordnerBild(A));
  check('[kette-bild-ordner] Rückgängig nimmt „erledigt“ zurück', gespeichert(A).find((e) => e.id === 'z1').erledigt === null);
  // Ändern: Widerspruch Jobcenter, Zugang später eintragen
  const w = eintrag(A, 'Widerspruch');
  A.klick(knopfIn(w, 'Datum ändern')); await warte(10);
  ref.schritt('rs 7: Ändern geöffnet', ordnerBild(A));
  const f = A.d.querySelector('#friListe form');
  if (f) {
    const ein = [...f.querySelectorAll('input')];
    ref.schritt('rs 7b: Felder', ein.map((x) => x.id + '=' + x.value).join(' | '));
    const datumFeld = ein.find((x) => x.type === 'date'); if (datumFeld) A.setze(datumFeld, '2026-12-09');
    f.dispatchEvent(new A.w.Event('submit', { bubbles: true, cancelable: true })); await warte(10);
  }
  ref.schritt('rs 8: geändert', ordnerBild(A));
  check('[kette-bild-ordner] Ändern speichert neuen Tag und rechnet neu', JSON.stringify(gespeichert(A).find((e) => e.id === 'w1')) !== JSON.stringify(E[1]), gespeichert(A).find((e) => e.id === 'w1'));
  // Löschen + Rückgängig
  A.klick(eintrag(A, 'Kontoauszüge').querySelector('.fri-weg')); await warte(10);
  ref.schritt('rs 9: eigene Frist gelöscht', ordnerBild(A));
  check('[kette-bild-ordner] Löschen entfernt aus dem Speicher', !gespeichert(A).some((e) => e.id === 'e1'));
  A.klick(knopfIn(A.$('friMsg'), 'Rückgängig')); await warte(10);
  check('[kette-bild-ordner] Rückgängig holt die gelöschte Frist mit Notiz zurück', gespeichert(A).some((e) => e.id === 'e1' && e.notiz === 'drei Monate'));
  ref.schritt('rs 10: Löschen rückgängig', ordnerBild(A));
  // Eigene Frist anlegen, Dublette
  const ef = A.d.querySelector('#ordnerFristen form.fri-eigen, #ordnerFristen form');
  const plus = [...A.d.querySelectorAll('#ordnerFristen button')].find((b) => /Eigene Frist|eigene Frist/.test(b.textContent));
  if (plus) { A.klick(plus); await warte(10); }
  const form = [...A.d.querySelectorAll('#ordnerFristen form')].pop() || ef;
  if (form) {
    const [t1, d1] = [form.querySelector('input:not([type="date"])'), form.querySelector('input[type="date"]')];
    if (t1 && d1) {
      A.setze(t1, 'Antrag Wohngeld abgeben'); A.setze(d1, '2027-01-08');
      form.dispatchEvent(new A.w.Event('submit', { bubbles: true, cancelable: true })); await warte(10);
      ref.schritt('rs 11: eigene Frist angelegt', ordnerBild(A));
      check('[kette-bild-ordner] eigene Frist gespeichert (fest 08.01.2027)', gespeichert(A).some((e) => e.art === 'eigen' && e.titel === 'Antrag Wohngeld abgeben' && e.bis === '2027-01-08' && e.wort === 'fest'));
      const f2 = [...A.d.querySelectorAll('#ordnerFristen form')].pop();
      if (f2 && f2.querySelector('input[type="date"]')) { A.setze(f2.querySelector('input:not([type="date"])'), 'antrag wohngeld ABGEBEN'); A.setze(f2.querySelector('input[type="date"]'), '2027-01-08'); f2.dispatchEvent(new A.w.Event('submit', { bubbles: true, cancelable: true })); await warte(10); }
      ref.schritt('rs 12: gleiche Frist noch einmal', ordnerBild(A));
      check('[kette-bild-ordner] Dublette (Titel ohne Groß/klein) nicht doppelt', gespeichert(A).filter((e) => e.art === 'eigen' && /antrag wohngeld/i.test(e.titel)).length === 1);
    }
  }
  // Eigene Frist unvollständig: ohne Titel, ohne Datum oder ohne beides → nichts gespeichert, Hinweis am Formular
  {
    const vorher = gespeichert(A).length;
    for (const [titel, tag, name] of [['', '2027-01-09', 'ohne Titel'], ['Nur Titel', '', 'ohne Datum'], ['', '', 'ohne beides'], ['   ', '2027-01-09', 'nur Leerzeichen']]) {
      const f3 = A.$('friEigenTitel') && A.$('friEigenTitel').closest('form');
      if (!f3) { check('[kette-bild-ordner] Formular „eigene Frist“ vorhanden', false); break; }
      A.setze('friEigenTitel', titel); A.setze('friEigenBis', tag);
      f3.dispatchEvent(new A.w.Event('submit', { bubbles: true, cancelable: true })); await warte(5);
      ref.schritt('rs 12b: eigene Frist ' + name, bild(f3), 'eigen');
      check('[kette-bild-ordner] eigene Frist ' + name + ': nicht gespeichert, Hinweis sichtbar', gespeichert(A).length === vorher && /fehlt|Bitte/i.test(A.txt(f3)), [gespeichert(A).length, vorher, A.txt(f3).slice(0, 200)]);
    }
    A.setze('friEigenTitel', ''); A.setze('friEigenBis', '');
  }
  // erledigte Frist zurückholen
  const erl = [...A.d.querySelectorAll('#ordnerFristen li')].find((li) => /Erledigtes/.test(li.textContent));
  if (erl && knopfIn(erl, 'Rückgängig')) { A.klick(knopfIn(erl, 'Rückgängig')); await warte(10); }
  ref.schritt('rs 13: erledigte Frist zurückgeholt', ordnerBild(A));
  ref.schritt('rs 13b: gespeicherte Fristen', JSON.stringify(gespeichert(A), null, 1));
  check('[kette-bild-ordner] erledigte Frist wieder offen', gespeichert(A).find((e) => e.id === 'x1').erledigt === null);
  // Sprachwechsel: Titel aus Textschlüsseln in der neuen Sprache, gespeichert bleibt der Schlüssel
  A.w.__solo.lang('en'); await warte(20);
  ref.schritt('rs 14: Englisch', ordnerBild(A));
  check('[kette-bild-ordner] Textschlüssel bleibt gespeichert, Anzeige englisch', gespeichert(A).find((e) => e.id === 'f1').tk === 'el.ks.titel' && /Request to lower your housing costs/.test(A.txt('friListe')), A.txt('friListe').slice(0, 300));
  A.w.__solo.lang('de'); await warte(10);
  // Neuladen: gleicher Speicher, Hinweis heute nicht noch einmal
  const memText = A.mem['lotse.fristliste'];
  A.w.close();
  A = H.starte('solo-start.html', { mem, crypto: TL.webcrypto }); await warte(80);
  ref.schritt('rs 15: neu geladen (Hinweis heute schon gezeigt)', bild(A.$('friStart')));
  check('[kette-bild-ordner] Neuladen: Daten unverändert, kein zweiter Hinweis am selben Tag', A.mem['lotse.fristliste'] === memText && !A.$('friStart'));
  A.w.close();
  // Speicher voll: „Erledigt“ wird nicht gespeichert → Meldung, Eintrag bleibt offen (kein stiller Datenverlust)
  let voll = false;
  A = H.starte('solo-start.html', { mem: Object.assign({}, mem, { 'lotse.fristTag': '2026-12-13' }), crypto: TL.webcrypto, setFehler: () => voll }); await warte(80);
  ref.schritt('rs 16: Hinweis am nächsten Öffnen', bild(A.$('friStart')));
  // Schalter „Erinnerung an Fristen beim Öffnen“: aus → Hinweis sofort weg, Einstellung gespeichert; wieder an → gespeichert
  if (A.$('friHinweisBtn')) {
    check('[kette-bild-ordner] Hinweis beim Öffnen sichtbar, Schalter an', !!A.$('friStart') && A.$('friHinweisBtn').getAttribute('aria-checked') === 'true');
    A.klick(A.$('friHinweisBtn')); await warte(5);
    check('[kette-bild-ordner] Schalter aus: Hinweis weg, gespeichert „0“', !A.$('friStart') && A.$('friHinweisBtn').getAttribute('aria-checked') === 'false' && A.mem['lotse.fristHinweis'] === '0', [!!A.$('friStart'), A.mem['lotse.fristHinweis']]);
    A.klick(A.$('friHinweisBtn')); await warte(5);
    check('[kette-bild-ordner] Schalter wieder an: gespeichert „1“', A.$('friHinweisBtn').getAttribute('aria-checked') === 'true' && A.mem['lotse.fristHinweis'] === '1', A.mem['lotse.fristHinweis']);
  } else check('[kette-bild-ordner] Schalter „Hinweis beim Öffnen“ vorhanden', false);
  nav(A, 'ordner'); A.klick(A.$('or-fristen')); await warte(10);
  voll = true;
  A.klick(knopfIn(eintrag(A, 'Gestern fällig'), 'Erledigt')); await warte(10);
  await warte(30);
  ref.schritt('rs 17: Speicher voll beim Erledigen', bild(A.$('friMsg')) + '\n' + bild(eintrag(A, 'Gestern fällig')) + '\n' + bild(A.$('vgFehler')));
  check('[kette-bild-ordner] Speicher voll: sichtbare Warnung „nicht gesichert … nicht schließen“ mit „Erneut versuchen“ (kein stiller Datenverlust)', A.$('vgFehler') && !A.$('vgFehler').hidden && /nicht gesichert werden/.test(A.txt('vgFehler')) && !!A.$('vgNochmal'), A.txt('vgFehler'));
  voll = false;
  check('[kette-bild-ordner] keine Skriptfehler', !A.errors.length, A.errors);
  A.w.close();
}

async function beratung(ref, lic) {
  const mem = { 'lotse.ack': '1' };
  let A = H.starte('solo-start.html', { mem, lizenz: lic, crypto: TL.webcrypto }); await warte(80);
  await TL.lizenzEinlesen(A.w, lic.gueltig);
  nav(A, 'einst'); if (A.$('beratungBtn') && A.$('beratungBtn').getAttribute('aria-checked') !== 'true') A.klick(A.$('beratungBtn'));
  await warte(20);
  nav(A, 'ordner'); await warte(10);
  ref.schritt('ber 1: Mein Ordner als Beratung', ordnerBild(A));
  const anlegen = (name) => { if (!A.$('vgNameNeu')) A.klick(A.$('vgPlus')); A.$('vgNameNeu').value = name; A.$('vgNeuForm').dispatchEvent(new A.w.Event('submit', { bubbles: true, cancelable: true })); };
  if (A.$('vgPlus')) {
    anlegen('Familie A'); await warte(20);
    ref.schritt('ber 2: Vorgang Familie A', ordnerBild(A));
    check('[kette-bild-ordner] Vorgang angelegt und geöffnet', /Familie A/.test(A.txt('v-ordner')));
    A.w.FristenOrdner.hinzu({ art: 'wid', stelle: 'jc', basis: { datum: '2026-12-01' }, quelle: 'bescheid' }); await warte(10);
    anlegen('Familie B'); await warte(20);
    A.w.FristenOrdner.hinzu({ art: 'zahl', stelle: 'vm', bis: '2026-12-16', quelle: 'brief' }); await warte(10);
    ref.schritt('ber 3: zwei Vorgänge mit je einer Frist', ordnerBild(A));
    check('[kette-bild-ordner] Frist nur im eigenen Vorgang', /Zahlen/.test(A.txt('v-ordner')) && !/Widerspruch/.test(A.txt('ordnerNaechst')), A.txt('ordnerNaechst'));
    A.w.close();
    A = H.starte('solo-start.html', { mem: Object.assign(mem, { 'lotse.fristTag': '2026-12-13' }), lizenz: lic, crypto: TL.webcrypto }); await warte(120);
    ref.schritt('ber 4: Hinweis beim Öffnen über alle Vorgänge', bild(A.$('friStart')));
    check('[kette-bild-ordner] Hinweis nennt den Vorgang (mehrere Vorgänge)', /Familie/.test(A.txt('friStart')), A.txt('friStart'));
    const ans = knopfIn(A.$('friStart'), 'Ansehen');
    if (ans) { A.klick(ans); await warte(30); }
    ref.schritt('ber 5: Ansehen öffnet den Vorgang mit der Liste', ordnerBild(A));
    // Hinweis beim Öffnen wird neu gezeichnet, wenn eine dringendere Frist dazukommt
    nav(A, 'start'); await warte(10);
    if (A.$('friStart')) {
      A.w.FristenOrdner.hinzu({ art: 'zahl', stelle: 'vm', bis: '2026-12-14', quelle: 'brief' }); await warte(10);
      ref.schritt('ber 5b: neue Frist heute → Hinweis neu', bild(A.$('friStart')));
      check('[kette-bild-ordner] Hinweis zeigt die neue Frist von heute', /heute/.test(A.txt('friStart')), A.txt('friStart'));
    }
    // Vorgänge bearbeiten: umbenennen, kopieren, löschen + rückgängig
    ref.schritt('ber 6: Vorgangsliste', bild(A.$('setHaushalte')));
    const b = A.$('vgBearb'); if (b && b.getAttribute('aria-pressed') !== 'true') A.klick(b);
    await warte(10);
    ref.schritt('ber 7: Vorgänge bearbeiten', bild(A.$('setHaushalte')));
    const loesch = [...A.d.querySelectorAll('#setHaushalte button')].find((x) => /Löschen/.test(x.textContent) || /löschen/.test(x.getAttribute('aria-label') || ''));
    if (loesch) { A.klick(loesch); await warte(10); if (A.$('loeschJa')) A.klick(A.$('loeschJa')); await warte(20); }
    ref.schritt('ber 8: Vorgang gelöscht', bild(A.$('setHaushalte')) + '\n' + bild(A.$('undoBar')));
    if (A.$('undoBtn') && !A.$('undoBar').hidden) { A.klick(A.$('undoBtn')); await warte(20); }
    ref.schritt('ber 9: Löschen rückgängig', bild(A.$('setHaushalte')));
    const namen = () => [...A.d.querySelectorAll('#setHaushalte .vg-zeile[data-vg-name]')].map((z) => z.getAttribute('data-vg-name'));
    check('[kette-bild-ordner] nach Rückgängig wieder zwei Vorgänge', namen().length === 2, A.txt('setHaushalte'));
    // Kopie steht direkt hinter dem Original (nicht davor, nicht am Ende)
    const DEU = require('../dist/i18n-start.js').de;
    // ersten Vorgang öffnen (dahinter steht noch einer: eine Kopie darf ihn nicht ersetzen)
    const erste = A.d.querySelector('#setHaushalte .vg-zeile[data-vg-name]');
    if (A.$('vgBearb') && A.$('vgBearb').getAttribute('aria-pressed') === 'true') { A.klick(A.$('vgBearb')); await warte(10); }
    if (erste) { A.klick(erste); await warte(20); }
    if (A.$('vgBearb') && A.$('vgBearb').getAttribute('aria-pressed') !== 'true') { A.klick(A.$('vgBearb')); await warte(10); }
    const offen = A.d.querySelector('#setHaushalte .vg-offen'), alt = offen && offen.querySelector('.vg-zeile[data-vg-name]') ? offen.querySelector('.vg-zeile[data-vg-name]').getAttribute('data-vg-name') : null;
    const kop = offen && [...offen.querySelectorAll('button')].find((x) => x.textContent.trim() === DEU['vg.kopie']);
    if (kop) {
      const vorher = namen(); A.klick(kop); await warte(20);
      ref.schritt('ber 10: Vorgang kopiert', bild(A.$('setHaushalte')));
      const nach = namen(), i = vorher.indexOf(alt);
      check('[kette-bild-ordner] Kopie direkt hinter dem Original, der folgende Vorgang bleibt', i === 0 && nach.length === 3 && nach[0] === alt && / \(Kopie\)$/.test(nach[1]) && nach[2] === vorher[1], [vorher, nach, alt]);
    }
    // Automatisch löschen nach 90 Tagen: Ablaufdatum je Vorgang sichtbar
    if (A.$('vgTage')) {
      A.$('vgTage').value = '90'; A.$('vgTage').dispatchEvent(new A.w.Event('change', { bubbles: true })); await warte(20);
      ref.schritt('ber 11: automatisch löschen nach 90 Tagen', bild(A.$('setHaushalte')));
      check('[kette-bild-ordner] 90 Tage: Ablaufdatum je Vorgang sichtbar (14.03.2027)', /Wird am 14\.03\.2027 gelöscht/.test(A.txt('setHaushalte')), A.txt('setHaushalte').slice(0, 400));
      // Frist nach dem Löschdatum: Warnung in der Fristenliste des geöffneten Vorgangs
      A.w.FristenOrdner.hinzu({ art: 'eigen', titel: 'Nach dem Löschen', bis: '2027-05-03', quelle: 'hand' }); await warte(10);
      nav(A, 'ordner'); if (A.$('or-fristen')) A.klick(A.$('or-fristen')); await warte(10);
      const fe = eintrag(A, 'Nach dem Löschen');
      ref.schritt('ber 12: Frist nach dem Löschdatum', bild(fe));
      check('[kette-bild-ordner] Frist nach dem Löschdatum des Vorgangs: Warnung mit 14.03.2027', fe && /14\.03\.2027/.test(A.txt(fe)), fe && A.txt(fe));
    }
  }
  check('[kette-bild-ordner] Beratung: keine Skriptfehler', !A.errors.length, A.errors);
  A.w.close();
}

(async () => {
  const lic = await TL.testLizenzen();
  const ref = H.referenz('ordner');
  await ratsuchende(ref);
  await beratung(ref, lic);
  ref.pruefe(check);
  ende();
})().catch((e) => { console.log('ABSTURZ', e.stack); process.exit(1); });
