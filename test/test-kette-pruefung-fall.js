// Eingaben der Bescheid-Prüfung bleiben im Fall [pruefung-fall] (Entscheidung David 20.12.2026, F7; Risiko hoch: Beträge, Datenschutz, Fristen).
// Fehlerarten: „Daten verloren beim Wechsel“ (früher: Fallwechsel löschte alle Eingaben), „Daten anderer Vorgänge sichtbar“ (Fall B zeigt Werte aus A),
// „ungeprüfter Wert gilt als bestätigt“ (nach dem Laden ohne „Werte stimmen“), „Weitergabe enthält mehr als gewählt“ (lotse.pruefung geht ohne eigenen Haken nie mit).
// Auftrag an den Test: „Finde Fehler“. Prozesskette: Fall A mit Bescheid und Miet-Antworten → Fall B (leer) → zurück zu A: alles da, gleiches Ergebnis,
// gleiches Schreiben. Dazu: unbestätigte Werte bleiben unbestätigt, gesperrter Vorgang mit PIN, Neuladen der App, „Angaben löschen“, Fall löschen und
// „Rückgängig“, Kopie, Privatansicht ohne Lizenz (keine Bewertung, [ansicht-rs]), kaputter Stand, Weitergabe ohne diese Angaben.
// Aufruf: UMFANG=start node scripts/build.js && node test/test-kette-pruefung-fall.js
'use strict';
const K = require('./kette-hilfe.js'), T = require('./profi-testlizenz.js'), R = require('../src/rules.js'), W = require('../src/weitergabe.js');
process.env.SOLO_EINZELPIN = '1'; // alter Weg: einzeln gesperrte Vorgänge lassen sich weiter öffnen (seit 26.12.2026 nicht mehr neu sperren)
const I18N = require('../dist/i18n-start.js'), DE = I18N.de;
const { ck, ende } = K.pruefer('pruefung-fall');
const J = JSON.stringify;
const rb = R.RULES.regelbedarf.alleinstehend, eu = (x) => x.toFixed(2).replace('.', ',').replace(/(\d)(\d{3},)/, '$1.$2');
const JC = `Jobcenter Musterstadt\nBG-Nummer: 73514//0012345\nDatum: 20.11.2026\nBewilligungsbescheid über Leistungen zur Sicherung des Lebensunterhalts nach dem SGB II\nRegelbedarf ${eu(rb)}\nKosten der Unterkunft in Höhe von 475,00 EUR zuzüglich 85,00 EUR Heizkosten (insgesamt 560,00 EUR)\nGesamtbedarf ${eu(rb + 560)}\nZahlbetrag ${eu(rb + 560)}\n`;
const CJ = { adults: 1, kids: 0, mietstufe: '4', gebJahr: 1985, vermoegen: 100, miete: 735, heizkosten: 85, ek1Art: 'ohne' };
const UHR = new Date('2026-11-25T10:00:00').getTime();
const zeit = '<script>(function(){var D=window.Date;window.__UHR=' + UHR + ';class N extends D{constructor(){if(arguments.length)super(...arguments);else super(window.__UHR);}static now(){return window.__UHR;}}window.Date=N;})()</script>';
const BS = ['bs-b-regel', 'bs-b-kdu', 'bs-b-miete', 'bs-b-heiz', 'bs-b-zahl', 'bs-datum', 'bs-jc', 'bs-bg', 'bs-miete', 'bs-heiz'];
let LIZ = null;

async function app(profi, mem) {
  let html = K.roh('start');
  if (profi) { LIZ = LIZ || await T.testLizenzen(); html = LIZ.html(html); }
  const s = K.seite(mem || { 'lotse.ack': '1' }, { html: zeit + html }); await K.warte(120);
  const k = (id) => s.$(id).dispatchEvent(new s.w.MouseEvent('click', { bubbles: true, cancelable: true }));
  if (profi && !(s.w.SoloBeratung && s.w.SoloBeratung.an())) {
    if (!s.w.Profi || !s.w.Profi.aktiv()) await T.lizenzEinlesen(s.w, LIZ.gueltig);
    await K.bis(() => s.$('beratungBtn')); if (!s.w.SoloBeratung.an()) k('beratungBtn'); await K.warte(30);
  }
  const A = {
    s, k, mem: s.mem,
    lies(t, bestaetigen) { k('goBriefe'); if (s.$('elPasteBox').hidden) k('elPaste'); s.$('elText').value = t; k('elLesen'); k('elJa'); const u = s.$('bs-erk-unten'); if (bestaetigen !== false && u && !u.hidden) k('bs-erk-ok'); },
    jc() { k('goBriefe'); k('brief-jc'); },
    erg: () => K.sichtbar(s.$('bs-erg')).trim(),
    wid() { k('bs-wid-mach'); return s.$('bs-wid-text').value; },
    werte: () => BS.map((id) => s.$(id).value),
    tipp(id, v) { const el = s.$(id); el.value = v; K.fire(s, el, 'input'); K.fire(s, el, 'change'); },
    id: (name) => (s.w.__solo.vgListe().find((v) => v.name === name) || {}).id,
    async oeffne(name) { s.w.__solo.vgOeffnen(A.id(name)); await K.warte(40); },
    async neu(name) { s.w.__solo.vgAnlegen(name); await K.warte(40); },
    async ruhe() { await K.warte(60); }
  };
  return A;
}
const mfAntworten = (A) => { for (const id of ['aus-nein', 'jahr-nein', 'brief-nein']) A.k('bs-mf-' + id); A.tipp('bs-mf-grenze', '475'); };
const gedrueckt = (A, id) => !!A.s.$(id) && A.s.$(id).getAttribute('aria-pressed') === 'true';
const klar = (mem) => { try { return JSON.parse(mem['lotse.vorgaenge']).klar; } catch (e) { return null; } };
const datenVon = (mem, name) => { const k = klar(mem), v = k && k.liste.find((x) => x.name === name); if (!v) return null; if (v.id !== k.aktiv) return v.daten || {}; const d = {}; for (const x of require('../src/vorgaenge.js').DATEN) if (mem[x] != null) d[x] = mem[x]; return d; };

(async () => {
  // ---------- Kette in der Beratungsansicht: A → B → A ----------
  const A = await app(true);
  const { s } = A;
  await A.neu('Fall A'); s.w.__solo.set(Object.assign({}, CJ)); s.w.__solo.speichern(); await A.ruhe();
  A.lies(JC); mfAntworten(A); await A.ruhe();
  const erg1 = A.erg(), w1 = A.wid(), werte1 = A.werte(); await A.ruhe();
  ck('Vorbedingung: Fall A mit Bescheid, Miet-Antworten, Ergebnis „175 € zu wenig“ und Widerspruch mit Grund', /Vermutlich 175,00 €/.test(erg1) && /nicht mitgeteilt/.test(w1) && werte1[0] !== '' && werte1[5] !== '', [erg1.slice(0, 200), werte1]);
  ck('Gespeichert im geöffneten Fall unter lotse.pruefung, ohne Brieftext', !!A.mem['lotse.pruefung'] && !/Bewilligungsbescheid|Gesamtbedarf/.test(A.mem['lotse.pruefung']) && JSON.parse(A.mem['lotse.pruefung']).v === 1, (A.mem['lotse.pruefung'] || '').slice(0, 200));
  ck('Fertiges Schreiben nicht im Abbild', !/Widerspruch gegen|Mit freundlichen/.test(A.mem['lotse.pruefung'] || ''));

  await A.neu('Fall B'); A.jc();
  ck('[pruefung-fall] Fall B: neuer Vorgang, Prüfung leer (nichts aus A)', s.w.__solo.vgListe().length === 2 && A.werte().slice(0, 8).every((v) => v === '') && !s.$('bs-mf') && !/175,00/.test(A.erg()), A.werte());
  ck('[pruefung-fall] Fall B: kein Schreiben aus A, kein Abbild im Speicher', s.$('bs-wid-text').hidden && !A.mem['lotse.pruefung']);
  A.tipp('wg-b-kalt', '5117.31'); await A.ruhe();
  ck('Fall B: eigene Eingabe im Wohngeld gespeichert', /5117\.31/.test(A.mem['lotse.pruefung'] || ''));

  await A.oeffne('Fall A'); A.jc();
  ck('[pruefung-fall] zurück zu A: alle Felder wieder da', J(A.werte()) === J(werte1), [A.werte(), werte1]);
  ck('[pruefung-fall] zurück zu A: Miet-Antworten wieder da', gedrueckt(A, 'bs-mf-aus-nein') && gedrueckt(A, 'bs-mf-jahr-nein') && gedrueckt(A, 'bs-mf-brief-nein') && s.$('bs-mf-grenze').value === '475');
  ck('[pruefung-fall] zurück zu A: gleiches Ergebnis', A.erg() === erg1, [A.erg().slice(0, 300), erg1.slice(0, 300)]);
  ck('[pruefung-fall] zurück zu A: Schreiben erst per Klick, dann gleich', s.$('bs-wid-text').hidden && A.wid() === w1);
  ck('[pruefung-fall] zurück zu A: Werte bestätigt (kein „bitte prüfen“), Wohngeld aus B nicht da', s.$('bs-erk-unten').hidden && !s.d.querySelector('#p-bescheid .pp-erkannt') && s.$('wg-b-kalt').value === '', s.$('wg-b-kalt').value);
  await A.oeffne('Fall B');
  ck('[pruefung-fall] Fall B: eigene Wohngeld-Eingabe wieder da, Jobcenter leer', s.$('wg-b-kalt').value === '5117.31' && s.$('bs-b-regel').value === '');

  // ---------- Weitergabe: lotse.pruefung geht ohne eigenen Haken nie mit (mit Haken: test-kette-pruefung-fall2.js [wg-pruefung]) ----------
  const dA = datenVon(A.mem, 'Fall A'), dB = datenVon(A.mem, 'Fall B');
  const iA = W.vorgangBauen(dA || {}, {}, { name: 'A' }), iB = W.vorgangBauen(dB || {}, {}, { name: 'B' });
  ck('[pruefung-fall] Weitergabe: Fall A hat das Abbild, der Inhalt der Weitergabe nicht', !!dA && !!dA['lotse.pruefung'] && !/lotse\.pruefung/.test(J(iA)), dA && Object.keys(dA));
  ck('[pruefung-fall] Weitergabe: Eingabe aus Fall B nicht im Inhalt', !!dB && !!dB['lotse.pruefung'] && !/5117/.test(J(iB)));
  ck('[pruefung-fall] Weitergabe: lotse.pruefung nicht vorgewählt, gesicherter Stand (.defekt) nie; beide in DATEN', !W.teilAn('pruefung', {}) && !W.FELDER.includes('lotse.pruefung.defekt') && require('../src/vorgaenge.js').DATEN.includes('lotse.pruefung') && require('../src/vorgaenge.js').DATEN.includes('lotse.pruefung.defekt'));
  ck('[pruefung-fall] Leer-Prüfung: Fall mit Abbild zählt als Angabe, leerer nicht', !W.vorgangLeer({ 'lotse.pruefung': dB['lotse.pruefung'] }) && W.vorgangLeer({}) && !W.vorgangLeer({ 'lotse.pruefung.defekt': '{kaputt' }));

  // ---------- Unbestätigte Werte bleiben unbestätigt ----------
  await A.neu('Fall C'); s.w.__solo.set(Object.assign({}, CJ)); s.w.__solo.speichern(); await A.ruhe();
  A.lies(JC, false); await A.ruhe();
  ck('Vorbedingung: Fall C mit erkannten, nicht bestätigten Werten', !s.$('bs-erk-unten').hidden && !!s.d.querySelector('#bs-b-regel.pp-erkannt'));
  await A.oeffne('Fall A'); await A.oeffne('Fall C'); A.jc();
  ck('[pruefung-fall] unbestätigt bleibt unbestätigt: gelb markiert, „Werte stimmen“ da, Ergebnis gesperrt', !!s.d.querySelector('#bs-b-regel.pp-erkannt') && !s.$('bs-erk-unten').hidden && /erkannten Werte prüfen/.test(A.erg()) && !/Vermutlich/.test(A.erg()), A.erg().slice(0, 200));
  ck('[pruefung-fall] unbestätigtes Datum: erst „Stimmt das Datum?“, keine Frist', !!s.d.querySelector('#bs-fristbox .pp-datum-frage') && !s.d.querySelector('#bs-fristbox .frist-wann'));
  A.k('bs-erk-ok'); await A.ruhe();
  ck('[pruefung-fall] nach „Werte stimmen“: Ergebnis und Frist', /Ergebnis/.test(A.erg()) && !/erkannten Werte prüfen/.test(A.erg()) && !!s.d.querySelector('#bs-fristbox .frist-wann'), A.erg().slice(0, 200));
  await A.oeffne('Fall A'); await A.oeffne('Fall C');
  ck('[pruefung-fall] Bestätigung bleibt nach dem Wechsel', !s.d.querySelector('#p-bescheid .pp-erkannt') && s.$('bs-erk-unten').hidden && !!s.d.querySelector('#bs-fristbox .frist-wann'));

  // ---------- Kopie eines Falls ----------
  await A.oeffne('Fall A'); K.nav(s, 'ordner'); await K.warte(20); K.bearbeiten(s, true);
  K.knopf(K.zeile(s, 'Fall A'), DE['vg.kopie']).click(); await K.warte(60); K.bearbeiten(s, false);
  const kopie = s.w.__solo.vgListe().find((v) => /Fall A/.test(v.name) && v.name !== 'Fall A');
  A.jc();
  ck('[pruefung-fall] Kopie: geöffnet, gleiche Eingaben und gleiches Ergebnis', !!kopie && J(A.werte()) === J(werte1) && A.erg() === erg1, kopie && kopie.name);
  A.tipp('bs-bg', 'KOPIE-1'); await A.ruhe();
  await A.oeffne('Fall A');
  ck('[pruefung-fall] Kopie geändert: Original unverändert', s.$('bs-bg').value === werte1[7], s.$('bs-bg').value);
  K.nav(s, 'ordner'); await K.warte(20); K.bearbeiten(s, true);
  K.knopf(K.zeile(s, kopie.name), DE['vg.loeschen']).click(); s.$('loeschJa').click(); await K.warte(60); K.bearbeiten(s, false);
  await A.oeffne('Fall A');

  // ---------- Fall löschen und „Rückgängig“ ----------
  K.nav(s, 'ordner'); await K.warte(20); K.bearbeiten(s, true);
  K.knopf(K.zeile(s, 'Fall A'), DE['vg.loeschen']).click(); s.$('loeschJa').click(); await K.warte(60);
  ck('[pruefung-fall] Fall A gelöscht: Fall B geöffnet, nichts mehr von A auf dem Bildschirm', !s.w.__solo.vgListe().some((v) => v.name === 'Fall A') && K.offenName(s) === 'Fall B' && A.werte().slice(0, 8).every((v) => v === '') && !/Vermutlich 175,00/.test(A.erg()), [K.offenName(s), A.werte()]);
  s.$('undoBtn').click(); await K.warte(60);
  const aktiv = s.w.__solo.vgListe().find((v) => v.name === 'Fall A');
  if (K.offenName(s) !== 'Fall A' && aktiv) await A.oeffne('Fall A');
  A.jc();
  ck('[pruefung-fall] „Rückgängig“: Fall A mit allen Eingaben und gleichem Ergebnis zurück', !!aktiv && J(A.werte()) === J(werte1) && A.erg() === erg1, A.werte());
  K.bearbeiten(s, false);

  // ---------- „Angaben löschen“ (nur der geöffnete Fall) ----------
  await A.oeffne('Fall C'); s.w.__solo.loeschen(false); await A.ruhe(); A.jc();
  ck('[pruefung-fall] „Angaben löschen“: Prüfung leer, Abbild weg', A.werte().slice(0, 8).every((v) => v === '') && !A.mem['lotse.pruefung'], A.werte());
  await A.oeffne('Fall A'); A.jc();
  ck('[pruefung-fall] „Angaben löschen“ in C: Fall A unberührt', J(A.werte()) === J(werte1));
  ck('keine Skriptfehler (Kette)', s.errors.length === 0, s.errors.slice(0, 2));

  // ---------- Neuladen der App ----------
  s.w.__solo.speichern(); await A.ruhe();
  const mem2 = Object.assign({}, A.mem); s.w.close();
  const B = await app(true, mem2); await K.warte(100); B.jc();
  ck('[pruefung-fall] Neustart der App: Fall A wieder mit allen Eingaben, Antworten und gleichem Ergebnis', J(B.werte()) === J(werte1) && gedrueckt(B, 'bs-mf-brief-nein') && B.erg() === erg1, [B.werte(), B.erg().slice(0, 200)]);
  ck('[pruefung-fall] Neustart: gleiches Schreiben', B.wid() === w1);

  // ---------- Gesperrter Vorgang (eigene PIN) ----------
  K.nav(B.s, 'ordner'); await K.warte(20); K.bearbeiten(B.s, true);
  K.knopf(K.zeile(B.s, 'Fall A'), DE['vgp.sperren']).click();
  B.s.$('vgGPin').value = '482913'; B.s.$('vgGPin2').value = '482913'; if (B.s.$('vgGKurz')) B.s.$('vgGKurz').value = '';
  K.submit(B.s, B.s.$('vgGForm')); await K.bis(() => !B.s.$('vgGForm'), 40000); await K.warte(200);
  const roh = J(B.mem);
  ck('[pruefung-fall] gesperrt: Fall A zu, Eingaben vom Bildschirm weg', B.werte().slice(0, 8).every((v) => v === ''), B.werte());
  ck('[pruefung-fall] gesperrt: Eingaben nicht im Klartext im Speicher', !roh.includes('0012345') && !/"bs-mf-grenze"|475/.test(String(B.mem['lotse.pruefung'] || '')));
  const g = B.s.d.querySelector('#setHaushalte .vg-gesperrt button.vg-zeile');
  if (g) g.click(); await K.bis(() => !!B.s.$('vgGPin'), 3000);
  if (B.s.$('vgGPin')) { B.s.$('vgGPin').value = '482913'; K.submit(B.s, B.s.$('vgGForm')); }
  await K.bis(() => B.s.$('bs-bg').value === werte1[7], 40000); B.jc();
  ck('[pruefung-fall] mit PIN geöffnet: alle Eingaben und gleiches Ergebnis', J(B.werte()) === J(werte1) && B.erg() === erg1, B.werte());
  ck('keine Skriptfehler (Neustart, Sperre)', B.s.errors.length === 0, B.s.errors.slice(0, 2));
  B.s.w.close();

  // ---------- Privatansicht ohne Lizenz: keine Bewertung [ansicht-rs] ----------
  const P = await app(false);
  await P.neu('Ich'); P.s.w.__solo.set(Object.assign({}, CJ)); P.s.w.__solo.speichern(); await P.ruhe();
  P.lies(JC); mfAntworten(P); await P.ruhe();
  const ergP = P.erg();
  await P.neu('Nachbar'); await P.oeffne('Ich'); P.jc();
  ck('[pruefung-fall] [ansicht-rs] Privatansicht: nach dem Wechsel gleiche Antworten, keine Bewertung, kein Grund', P.erg() === ergP && gedrueckt(P, 'bs-mf-brief-nein') && /mit der Beratung besprechen/.test(P.erg()) && !/zu wenig|zu deinen Lasten|175,00/.test(P.erg()) && !/nicht mitgeteilt/.test(P.wid()), P.erg().slice(0, 300));
  ck('[pruefung-fall] [ansicht-rs] Privatansicht: kein Regler, keine Profi-Inhalte nach dem Laden', !/Für Fachkräfte/.test(K.sichtbar(P.s.$('p-bescheid'))));
  ck('keine Skriptfehler (Privatansicht)', P.s.errors.length === 0, P.s.errors.slice(0, 2));
  P.s.w.close();

  // ---------- Kaputter Stand ----------
  const V = require('../src/vorgaenge.js'), v0 = V.neu('', {}, UHR);
  const memK = (pr) => ({ 'lotse.ack': '1', 'lotse.vorgaenge': J({ v: 1, tage: 0, zuletzt: 0, klar: { aktiv: v0.id, liste: [v0] } }), 'lotse.pruefung': pr });
  { const X = await app(false, memK('{kaputt')); await X.ruhe(); X.jc();
    ck('[pruefung-fall] kaputter Stand: Rohtext unter lotse.pruefung.defekt gesichert, leer gestartet', X.mem['lotse.pruefung.defekt'] === '{kaputt' && !X.mem['lotse.pruefung'] && X.s.$('bs-b-regel').value === '' && X.s.errors.length === 0, [X.mem['lotse.pruefung.defekt'], X.s.errors.slice(0, 1)]);
    X.s.w.close(); }
  { const X = await app(false, memK(J({ v: 2, bs: {} }))); await X.ruhe();
    ck('[pruefung-fall] unbekannte Fassung: nicht überschrieben, sondern gesichert', /"v":2/.test(X.mem['lotse.pruefung.defekt'] || '') && !X.mem['lotse.pruefung']);
    X.s.w.close(); }
  { // Unbekannte Felder und Angaben übergehen, fremde Felder (außerhalb der Prüfung) nie setzen
    const st = { v: 1, bs: { f: { 'bs-b-regel': ['563'], 'gibt-es-nicht': ['x'], 'miete': ['999'], 'nk-voraus': ['77'] }, z: [{ d: { rolle: 'kind', gruppe: 'constructor' }, f: [['7']] }], st: { ua: 5, miet: 'x', erst: 'viel', ug: { erwachsene: 'kaputt' } } }, xy: 1 };
    const X = await app(false, memK(J(st))); await X.ruhe(); X.jc();
    ck('[pruefung-fall] unbekannte Felder übergangen, bekannte geladen, nichts außerhalb gesetzt', X.s.$('bs-b-regel').value === '563' && X.s.$('nk-voraus').value === '' && X.s.$('miete').value !== '999' && X.s.errors.length === 0, [X.s.$('bs-b-regel').value, X.s.errors.slice(0, 1)]);
    const tr = X.s.$('bs-personen').children[0];
    ck('[pruefung-fall] unbekannte Altersgruppe nicht übernommen', !!tr && tr.dataset.rolle === 'kind' && !tr.dataset.gruppe && tr.querySelector('input').value === '7');
    X.s.w.close(); }
  // ---------- Fehlerart „Zeile entfernt → Wechsel oder Neustart → Check geändert“ (Prüfung PR #416, E1): Zeile bleibt weg, kein Skriptfehler ----------
  for (const art of ['wechsel', 'neustart']) {
    const Z = await app(true), C = Object.assign({}, CJ, { kids: 1, kidsU6: 0 });
    await Z.neu('Fall Z'); Z.s.w.__solo.set(C); Z.s.w.__solo.speichern(); await Z.ruhe();
    Z.lies(JC); await Z.ruhe();
    const tb = () => Z.s.$('bs-personen'), kind = [...tb().children].find((t) => t.dataset.rolle === 'kind'), x = kind && [...kind.querySelectorAll('button')].pop();
    if (x) x.click(); await Z.ruhe();
    const vor = tb().children.length;
    let Y = Z;
    if (art === 'wechsel') { await Z.neu('anderer'); await Z.oeffne('Fall Z'); } else { Y = await app(true, Object.assign({}, Z.mem)); Z.s.w.close(); }
    Y.s.w.__solo.set(Object.assign({}, C, { ek1Art: 'lohn', ek1Brutto: 1000, ek1Netto: 800 })); Y.s.w.__solo.speichern(); await Y.ruhe(); Y.jc(); await Y.ruhe();
    ck(`[pruefung-fall] entfernte Zeile bleibt nach ${art} weg, kein Skriptfehler`, !!kind && vor === 1 && Y.s.$('bs-personen').children.length === 1 && !Y.s.errors.length, [vor, Y.s.$('bs-personen').children.length, Y.s.errors.slice(0, 1)]);
    Y.s.w.close();
  }
  for (const n of [1, 2]) { // manipulierte Zeilenverweise (halt.z, tabhh.zeilen) aus dem Zufallstest des Prüfers
    const st = require('fs').readFileSync(__dirname + `/kette-bild/pruefung-fall-zeile-weg-${n}.json`, 'utf8'), X = await app(true, memK(st));
    X.s.w.__solo.set(Object.assign({}, CJ, { kids: 1 })); X.s.w.__solo.speichern(); await X.ruhe(); X.jc(); await X.ruhe();
    ck(`[pruefung-fall] manipulierter Stand ${n}: kein Skriptfehler beim Auffrischen`, !X.s.errors.length, X.s.errors.slice(0, 1)); X.s.w.close();
  }
  ende();
})().catch((e) => { console.log('FAIL [pruefung-fall] Abbruch: ' + (e && e.stack || e)); process.exit(1); });
