// [statistik-dom] Statistik ohne Namen (Monatssummen) für Beratungsstellen in der ausgelieferten Fassung (SoLo Start, dist/solo-start.html), Entscheidung David 13.12.2026:
// 1. Ohne Lizenz: Schalter #stAnBtn und #stBereich unsichtbar, kein Text „Statistik ohne Namen (Monatssummen)“ sichtbar, es wird nichts gezählt.
// 2. Mit Lizenz im Beratungsmodus: Schalter sichtbar, Standard aus (zählt nicht); eingeschaltet als Prozesskette in der echten App:
//    Vorgang anlegen → Check → Abschluss → Briefart → Antragsmappe drucken → Widerspruch → Weitergabe per QR (aus) und per Datei (ein).
//    Löschen eines Vorgangs ändert die Zähler nicht. Übersicht (#stTabelle), CSV (#stCsv), Druck (#stDruck, #stBlatt), Datei für die Leitung (#stDatei),
//    Einlesen (#stEinlesen, #stEinDatei: andere Geräte zusammenzählen, böse/eigene Dateien ablehnen, #stZusammen, #stNurGeraet), keine Namen,
//    Beträge, PLZ der Testdaten im Export. Zurücksetzen (#stReset, Meldung #stMsg) und „Alles löschen“ (#vgAlle) löschen die Statistik.
// 3. Ansicht für Ratsuchende: Schalter und Übersicht unsichtbar, nichts wird gezählt (auch wenn die Statistik eingeschaltet ist).
// 4. SoLo Pflege & Rente: keine Statistik (kein Beratungsmodus).
'use strict';
const { JSDOM } = require('jsdom');
const fs = require('fs'), path = require('path');
const { testLizenzen, webcrypto } = require('./profi-testlizenz.js');
const W = require('../src/weitergabe.js');
const S = require('../src/statistik.js');
const DIST = path.join(__dirname, '..', 'dist');
let fehler = 0, n = 0;
const check = (name, ok, info) => { n++; if (!ok) { fehler++; console.log('FAIL [statistik-dom] ' + name + (info !== undefined ? ' -> ' + JSON.stringify(info).slice(0, 400) : '')); } };
const warte = (ms) => new Promise((r) => setTimeout(r, ms || 0));
async function bis(fn, ms) { const ende = Date.now() + (ms || 4000); while (Date.now() < ende) { if (fn()) return true; await warte(20); } return !!fn(); }
class FakeFile { constructor(parts, name, o) { this.parts = parts; this.name = name; this.type = (o && o.type) || ''; this.size = parts.join('').length; } text() { return Promise.resolve(this.parts.join('')); } }

function starte(html, mem) {
  const errors = [], aus = { gedruckt: null };
  mem = Object.assign({ 'lotse.ack': '1', 'lotse-lang': 'de' }, mem || {});
  const dom = new JSDOM('<!doctype html><html><head><meta charset="utf-8"></head><body>' + html + '</body></html>', {
    runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://solo.test/#start',
    beforeParse(w) {
      w.__SOLO_TEST__ = true; w.HTMLElement.prototype.scrollIntoView = function () {}; w.scrollTo = function () {};
      Object.defineProperty(w, 'localStorage', { value: { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; } }, configurable: true });
      Object.defineProperty(w, 'crypto', { value: webcrypto, configurable: true });
      Object.defineProperty(w.navigator, 'languages', { value: ['de-DE'], configurable: true });
      w.CompressionStream = globalThis.CompressionStream; w.DecompressionStream = globalThis.DecompressionStream;
      w.TextEncoder = globalThis.TextEncoder; w.TextDecoder = globalThis.TextDecoder;
      w.confirm = () => true; w.alert = () => {};
      w.print = () => { const b = w.document.getElementById('stBlatt'); aus.gedruckt = b ? b.textContent : ''; aus.klasse = w.document.documentElement.classList.contains('st-druck'); };
      w.URL.createObjectURL = () => 'blob:x'; w.URL.revokeObjectURL = () => {};
      w.addEventListener('error', (e) => errors.push(e.message));
    }
  });
  const w = dom.window, d = w.document;
  return { w, d, errors, mem, aus, $: (id) => d.getElementById(id), klick: (el) => el.dispatchEvent(new w.MouseEvent('click', { bubbles: true })) };
}
const sichtbar = (el) => !!el && !el.closest('[hidden]') && !el.closest('.var-aus');
function sichtbarText(A) {
  const tw = A.d.createTreeWalker(A.d.body, 4), r = [];
  for (let x = tw.nextNode(); x; x = tw.nextNode()) { const el = x.parentElement; if (el && sichtbar(el) && !el.closest('script, style')) r.push(x.nodeValue); }
  return r.join(' ');
}
const fire = (A, el, type) => el.dispatchEvent(new A.w.Event(type, { bubbles: true }));
const dateien = (A, input, liste) => { Object.defineProperty(input, 'files', { value: liste.map(([text, name]) => new FakeFile([text], name, { type: 'application/json' })), configurable: true }); fire(A, input, 'change'); };
const verstecken = (A) => { Object.defineProperty(A.d, 'visibilityState', { value: 'hidden', configurable: true }); fire(A, A.d, 'visibilitychange'); Object.defineProperty(A.d, 'visibilityState', { value: 'visible', configurable: true }); };
const FALL = { adults: 1, kids: 2, kidsAges: [4, 9], income: 1234, rent: 780, plz: '91054', vermoegen: 0 };
const PERS = ['Erika', 'Mustermann', '91054', '1234', '1.234', '780'];
const zahl = (A, k) => { const s = A.w.__solo.statRoh(); const mo = S.monat(); return s && s.m[mo] ? s.m[mo][k] || 0 : 0; };
const summeAlle = (A) => { const s = A.w.__solo.statRoh(); return s ? Object.values(s.m).reduce((a, z) => a + Object.values(z).reduce((x, y) => x + y, 0), 0) : 0; };
const fach = async (A) => { A.w.__solo.unterseite('einst', 'fach'); await warte(20); };

(async () => {
  const T = await testLizenzen();
  const ROH = fs.readFileSync(path.join(DIST, 'solo-start.html'), 'utf8'), html = T.html(ROH);
  check('Paket enthält das Modul (Statistik.zaehle) und die Texte', ROH.includes('solo-statistik') && ROH.includes('Statistik ohne Namen (Monatssummen)'));

  // ---------- 1. Ohne Lizenz ----------
  {
    const A = starte(html, { 'lotse.beratung': '1' });
    await bis(() => A.w.SoloProfi && A.w.SoloProfi.geladen()); await warte(50);
    await fach(A);
    check('ohne Lizenz: keine Skriptfehler', A.errors.length === 0, A.errors);
    check('ohne Lizenz: Schalter und Übersicht unsichtbar', !sichtbar(A.$('stAnBtn')) && !sichtbar(A.$('stBereich')) && !sichtbar(A.$('stCsv')));
    check('ohne Lizenz: kein Text „Statistik ohne Namen (Monatssummen)“ sichtbar', !/Statistik ohne Namen|Statistik ansehen/.test(sichtbarText(A)));
    A.w.__solo.vgAnlegen('Erika Mustermann'); A.w.__solo.set(FALL); A.w.__solo.brief('jc'); verstecken(A); await warte(30);
    check('ohne Lizenz: nichts gezählt, nichts gespeichert', A.w.__solo.statRoh() === null && !JSON.stringify(A.mem).includes('beratung|'));
    A.w.Statistik.zaehle('beratung', 'neu');
    check('ohne Lizenz: auch direkter Aufruf zählt nicht', A.w.__solo.statRoh() === null);
  }

  // ---------- 2. Mit Lizenz: Prozesskette ----------
  let memB;
  {
    const A = starte(html, { 'lotse.beratung': '1', 'lotse.profi': T.gueltig });
    await bis(() => A.w.SoloProfi && A.w.SoloProfi.geladen()); await warte(80);
    await fach(A);
    check('mit Lizenz: keine Skriptfehler', A.errors.length === 0, A.errors);
    check('mit Lizenz: Schalter sichtbar, Standard aus, Übersicht noch zu', sichtbar(A.$('stAnBtn')) && A.$('stAnBtn').getAttribute('aria-checked') === 'false' && !sichtbar(A.$('stBereich')) && sichtbar(A.$('stAnT')));
    A.w.__solo.vgAnlegen('Vorher'); A.w.__solo.set(FALL); verstecken(A); await warte(20);
    check('aus: zählt nicht', summeAlle(A) === 0);
    A.klick(A.$('stAnBtn')); await warte(30);
    check('eingeschaltet: Schalter an, Übersicht sichtbar, gespeichert', A.$('stAnBtn').getAttribute('aria-checked') === 'true' && sichtbar(A.$('stBereich')) && A.w.__solo.statRoh().an === true);
    // Vorgang → Check
    A.w.__solo.vgAnlegen('Erika Mustermann'); await warte(20);
    check('Kette: neuer Vorgang = 1 Beratung, Sprache Deutsch', zahl(A, 'beratung|neu') === 1 && zahl(A, 'sprache|de') === 1, A.w.__solo.statRoh());
    A.w.__solo.set(Object.assign({}, FALL, { income: 300 })); A.w.__solo.set(FALL); await warte(10);
    check('Kette: Check vor dem Abschluss noch nicht gezählt', Object.keys(A.w.__solo.statRoh().m[S.monat()] || {}).every((k) => !k.startsWith('leistung|')));
    const erwartet = A.w.__solo.eval().results.filter((r) => (r.level === 'ja' || r.level === 'vielleicht') && r.hl !== 'angabeFehlt').map((r) => r.id);
    verstecken(A); await warte(20);
    check('Kette: Abschluss zählt die Leistungen mit wahrscheinlich/möglich', erwartet.length > 0 && erwartet.every((id) => zahl(A, 'leistung|' + id) === 1), { erwartet, st: A.w.__solo.statRoh().m });
    verstecken(A); await warte(10);
    check('Kette: zweiter Abschluss zählt nicht doppelt', erwartet.every((id) => zahl(A, 'leistung|' + id) === 1));
    // Briefart
    A.w.__solo.brief('jc'); A.w.__solo.brief('an'); A.w.__solo.brief('jc');
    check('Kette: Briefart je Vorgang einmal', zahl(A, 'brief|jc') === 1 && zahl(A, 'brief|an') === 1);
    // Antragsmappe drucken
    A.klick(A.$('mappePrint')); A.klick(A.$('mappeCopy')); await warte(10);
    const antr = Object.keys(A.w.__solo.statRoh().m[S.monat()]).filter((k) => k.startsWith('antrag|'));
    check('Kette: Antragsmappe ausgegeben = Anträge je Leistung einmal', antr.length > 0 && antr.every((k) => zahl(A, k) === 1), antr);
    // Widerspruch (Textfeld wie in „Brief prüfen“)
    let ta = A.$('bs-wid-text'); if (!ta) { ta = A.d.createElement('textarea'); ta.id = 'bs-wid-text'; A.d.body.appendChild(ta); }
    ta.hidden = false; ta.value = 'Widerspruch gegen den Bescheid vom 01.12.2026'; A.w.__solo.schreibenMerken(); await warte(10);
    ta.value += ' – ergänzt'; A.w.__solo.schreibenMerken(); await warte(10);
    check('Kette: Widerspruch einmal gezählt (Änderungen am Text nicht)', zahl(A, 'widerspruch|bs') === 1);
    // Weitergabe aus (QR-Code an Ratsuchende)
    A.w.Klient.oeffnen(); await warte(30);
    // Ganze Zusammenstellung ist für einen QR-Code zu groß („bitte als SoLo-Datei teilen“): dann zählt der QR-Weg nicht, die Datei schon
    const qr = await A.w.Klient.qrZeigen();
    check('Kette: QR-Code zu groß = nicht gezählt', qr === false && zahl(A, 'weitergabe|qr-aus') === 0, qr);
    await A.w.Klient.dateiTeilen(); await A.w.Klient.dateiTeilen();
    check('Kette: SoLo-Datei an Ratsuchende gezählt (einmal je Vorgang)', zahl(A, 'weitergabe|datei-aus') === 1, A.w.__solo.statRoh().m);
    if (A.w.Klient.schliessen) A.w.Klient.schliessen();
    // Weitergabe ein (SoLo-Datei von Ratsuchenden)
    const code = W.codeVorschlag();
    const datei = W.datei(await W.packen({ s: 1, typ: 'vorgang', von: 'rs', l: 'ar', name: 'Erika', daten: { 'lotse.state': JSON.stringify({ s: { adults: 1 } }) } }, code));
    A.$('kwImport').open = true; dateien(A, A.$('kwDateiEin'), [[datei, 'x.solo']]); await bis(() => A.$('kwImpPin'));
    A.$('kwImpPin').value = code; fire(A, A.$('kwImpPin').form, 'submit'); await bis(() => A.$('kwImpSpeichern'));
    A.$('kwImpSpeichern').click(); await bis(() => A.$('kwImpOk'));
    check('Kette: Datei von Ratsuchenden = Beratung empfangen, Weitergabe ein, Sprache des Absenders', zahl(A, 'beratung|empfangen') === 1 && zahl(A, 'weitergabe|datei-ein') === 1 && zahl(A, 'sprache|ar') === 1, A.w.__solo.statRoh().m);
    // Vorgang löschen ändert nichts
    const vorher = JSON.stringify(A.w.__solo.statRoh().m);
    const fremd = A.w.__solo.vgListe().filter((v) => v.name === 'Vorher')[0];
    A.w.__solo.unterseite('einst', 'sicher'); await warte(20);
    if (fremd) { A.w.__solo.vgOeffnen(fremd.id); await warte(20); A.w.__solo.unterseite('einst', 'sicher'); await warte(20); const b = A.$('clear2'); if (b) { A.klick(b); await warte(10); const ja = A.$('loeschJa'); if (ja) A.klick(ja); await warte(30); } }
    check('Vorgang löschen ändert die Zähler nicht', JSON.stringify(A.w.__solo.statRoh().m) === vorher && !A.w.__solo.vgListe().some((v) => v.name === 'Vorher'));
    // Übersicht und Export
    await fach(A); A.$('stBereich').open = true; fire(A, A.$('stBereich'), 'toggle'); await warte(20);
    check('Übersicht: Tabelle mit Beratungen, kleine Werte nicht genau (unter 3 / mindestens)', /Angelegte Vorgänge/.test(A.$('stTabelle').textContent) && /unter 3|mindestens/.test(A.$('stTabelle').textContent));
    check('Übersicht: Jahreswahl #stJahr steht auf dem laufenden Jahr', A.$('stJahr').value === String(new Date().getFullYear()));
    A.klick(A.$('stCsv')); const csv = A.w.Statistik.letzteAusgabe();
    check('CSV: Name, BOM, Kopfzeile', /^SoLo-Statistik-\d{4}\.csv$/.test(csv.name) && csv.text.charCodeAt(0) === 0xfeff && csv.text.includes('Monat;Kategorie;Merkmal;Wert'));
    A.klick(A.$('stDatei')); const leit = A.w.Statistik.letzteAusgabe();
    check('Datei für die Leitung: gültig und genau', /^SoLo-Statistik-Geraet-\d{4}-\d\d\.json$/.test(leit.name) && S.ausDatei(leit.text).m[S.monat()]['beratung|neu'] === 1);
    A.klick(A.$('stDruck')); await warte(10);
    check('Druck: Jahresübersicht im Druckblatt, danach wieder weg', A.aus.klasse === true && /Jahresübersicht/.test(A.aus.gedruckt || '') && /unter 3/.test(A.aus.gedruckt) && (await bis(() => !A.$('stBlatt'), 2000)));
    const exp = [csv.text, leit.text, A.aus.gedruckt, JSON.stringify(A.w.__solo.statRoh())].join('\n');
    PERS.forEach((x) => check('kein „' + x + '“ aus den Testdaten in Speicher und Export', !(/^\d+$/.test(x) ? new RegExp('(^|\\D)' + x + '(\\D|$)') : { test: (e) => e.includes(x) }).test(exp))); // Zahlen nur als ganze Zahl (in Kennungen und Zeitstempeln stehen zufällige Ziffernfolgen)
    // Einlesen: anderes Gerät, eigene Datei, kaputte Datei, Weitergabe-Datei
    const anderes = S.leer(true); anderes.m[S.monat()] = { 'beratung|neu': 2 };
    dateien(A, A.$('stEinDatei'), [[S.datei(anderes), 'b.json'], [leit.text, 'eigen.json'], ['{kaputt', 'kaputt.json'], [datei, 'x.solo'], [S.datei(anderes), 'b2.json']]);
    await bis(() => !A.$('stZusammen').hidden);
    const meld = A.$('stMsg').textContent;
    check('Einlesen: anderes Gerät zusammengezählt (1 + 2 = 3)', !A.$('stZusammen').hidden && /Angelegte Vorgänge/.test(A.$('stTabelle').textContent) && sichtbar(A.$('stNurGeraet')) && [...A.$('stTabelle').querySelectorAll('tr')].some((tr) => tr.cells.length === 2 && tr.cells[0].textContent === 'Neuer Vorgang angelegt' && tr.cells[1].textContent === '3'), A.$('stTabelle').textContent);
    check('Einlesen: eigene, kaputte, fremde und doppelte Datei abgelehnt (mit Meldung)', /eigen\.json/.test(meld) && /kaputt\.json/.test(meld) && /x\.solo/.test(meld) && /b2\.json/.test(meld), meld);
    check('Einlesen ändert die eigenen Zähler nicht', zahl(A, 'beratung|neu') === 1);
    // Neuere Datei desselben Geräts ersetzt die ältere, in jeder Reihenfolge und auch im selben Monat; nie doppelt (Prüfrunde 8, Zusatzrunde) [stat-neuer]
    { const tab = () => { const tr = [...A.$('stTabelle').querySelectorAll('tr')].find((x) => x.cells.length === 2 && x.cells[0].textContent === 'Neuer Vorgang angelegt'); return tr ? tr.cells[1].textContent : ''; };
      const spaeter = JSON.parse(JSON.stringify(anderes)); spaeter.m[S.monat()]['beratung|neu'] = 6;
      dateien(A, A.$('stEinDatei'), [[S.datei(spaeter), 'b-neu.json']]); await bis(() => tab() === '7');
      check('[stat-neuer] neuere Datei desselben Geräts ersetzt die ältere (1 + 6 = 7), ohne Meldung „schon eingelesen“', tab() === '7' && !/b-neu/.test(A.$('stMsg').textContent), [tab(), A.$('stMsg').textContent]);
      dateien(A, A.$('stEinDatei'), [[S.datei(anderes), 'b-alt.json']]); await bis(() => /b-alt/.test(A.$('stMsg').textContent));
      check('[stat-neuer] Gegenprobe: ältere Datei danach ändert nichts und wird gemeldet', tab() === '7' && /b-alt\.json/.test(A.$('stMsg').textContent), [tab(), A.$('stMsg').textContent]);
      const naechster = JSON.parse(S.datei(anderes)); naechster.stand = '2099-01'; naechster.m['2026-01'] = { 'beratung|neu': 4 };
      dateien(A, A.$('stEinDatei'), [[JSON.stringify(naechster), 'b-2099.json']]); await warte(80);
      check('[stat-neuer] Gerät zurückgesetzt: kleinere Zahl im selben Monat macht die Summe nie kleiner', Number(tab()) >= 7, [tab(), A.$('stMsg').textContent]); }
    A.klick(A.$('stNurGeraet')); await warte(10);
    check('„Nur dieses Gerät zeigen“', A.$('stZusammen').hidden);
    memB = JSON.parse(JSON.stringify(A.mem));
    // Zurücksetzen
    const gAlt = A.w.__solo.statRoh().g; A.klick(A.$('stReset')); await warte(20);
    // Neue Gerätekennung: Die Leitung nimmt je Gerät und Monat den höheren Wert; mit alter Kennung fehlte die Zählung nach dem Zurücksetzen
    check('[p4-stat] Zurücksetzen: neue Gerätekennung', /^[0-9a-f]{8}$/.test(A.w.__solo.statRoh().g) && A.w.__solo.statRoh().g !== gAlt, [gAlt, A.w.__solo.statRoh().g]);
    check('Zurücksetzen: Zähler leer, Schalter bleibt an, Meldung', summeAlle(A) === 0 && A.w.__solo.statRoh().an === true && A.$('stMsg').textContent.length > 0);
    // Prüfer-Fund 6 (13.12.2026): Ausschalten zählt den laufenden Check noch (Abschluss vor dem Umschalten) [stat-aus-abschluss]
    A.w.__solo.vgAnlegen('Vor dem Ausschalten'); A.w.__solo.set(FALL); await warte(10);
    const lauf = A.w.__solo.eval().results.filter((r) => (r.level === 'ja' || r.level === 'vielleicht') && r.hl !== 'angabeFehlt').map((r) => r.id);
    await fach(A); A.klick(A.$('stAnBtn')); await warte(20);
    check('[stat-aus-abschluss] Ausschalten: laufender Check noch gezählt, danach aus', lauf.length > 0 && lauf.every((id) => zahl(A, 'leistung|' + id) === 1) && A.w.__solo.statRoh().an === false, A.w.__solo.statRoh());
    A.w.__solo.set(Object.assign({}, FALL, { kids: 0 })); verstecken(A); A.w.__solo.vgAnlegen('Danach'); await warte(10);
    check('[stat-aus-abschluss] ausgeschaltet: danach nichts mehr gezählt', zahl(A, 'beratung|neu') === 1);
    check('mit Lizenz: keine Skriptfehler am Ende', A.errors.length === 0, A.errors);
  }

  // ---------- Neustart behält die Statistik; „Alles löschen“ löscht sie ----------
  {
    const A = starte(html, memB);
    await bis(() => A.w.SoloProfi && A.w.SoloProfi.geladen()); await warte(80);
    check('Neustart: Statistik noch da und an', A.w.__solo.statRoh() && A.w.__solo.statRoh().an === true && zahl(A, 'beratung|neu') === 1);
    A.w.__solo.unterseite('einst', 'sicher'); await warte(20);
    A.klick(A.$('vgAlle')); await warte(10); const ja = A.$('loeschJa'); if (ja) A.klick(ja); await warte(50);
    check('„Alles löschen“ löscht die Statistik (und schaltet sie aus)', A.w.__solo.statRoh() === null && !JSON.stringify(A.mem).includes('beratung|'), ja ? null : 'kein loeschJa');
  }

  // ---------- [stat-speicher] Fehlerschutz beim Speichern: Speicher voll oder gesperrt (schreiben wirft oder meldet false) ----------
  {
    const A = starte(html, { 'lotse.beratung': '1', 'lotse.profi': T.gueltig }); await bis(() => A.w.SoloProfi && A.w.SoloProfi.geladen()); await warte(80);
    let roh = { v: 1, an: true, g: '12345678', m: {} }, art = 'wirft', versucht = 0, vorgang = 'A'; const S1 = A.w.Statistik, start = JSON.stringify(roh);
    S1.verbinden({ darf: () => true, lesen: () => JSON.parse(JSON.stringify(roh)), schreiben: (x) => { versucht++; if (art === 'wirft') throw new Error('QuotaExceededError'); if (art === 'nein') return false; roh = x; return true; }, vorgang: () => vorgang });
    const still = (tun) => { try { return [tun()]; } catch (e) { return 'geworfen: ' + e.message; } }, L1 = (id) => ({ id, level: 'ja' }), code = (JSON.stringify(S1.zaehle('brief', 'jc', { einmal: true })), 'jc');
    for (art of ['wirft', 'nein']) { versucht = 0; const r = still(() => S1.zaehle('brief', code, { einmal: true })); check('[stat-speicher] Zählen (' + art + '): versucht, nichts geworfen, meldet „nicht gezählt“', Array.isArray(r) && r[0] === false && versucht === 1, [r, versucht]); }
    art = 'wirft'; vorgang = 'B'; let r = still(() => { S1.ergebnis([]); S1.ergebnis([L1('wohngeld')]); vorgang = 'C'; S1.ergebnis([]); }); check('[stat-speicher] Vorgang wechseln: Abschluss wirft nicht', Array.isArray(r), r);
    { const zl = () => (Object.values(roh.m)[0] || {})['leistung|wohngeld'] || 0; art = 'gut'; vorgang = 'B'; S1.ergebnis([L1('wohngeld')]); vorgang = 'C'; S1.ergebnis([]); check('[stat-speicher] Abschluss fehlgeschlagen, Vorgang wieder offen: Leistung zählt jetzt nach', zl() === 1, roh.m); vorgang = 'B'; S1.ergebnis([L1('wohngeld')]); vorgang = 'C'; S1.ergebnis([]); check('[stat-speicher] … und nur einmal', zl() === 1, roh.m);
      art = 'nein'; vorgang = 'D'; S1.ergebnis([]); S1.ergebnis([L1('wohngeld')]); S1.abschluss(); check('[stat-speicher] Abschluss schlägt fehl: noch nicht gezählt', zl() === 1); art = 'gut'; S1.abschluss(); S1.abschluss(); check('[stat-speicher] derselbe Vorgang, Speicher frei: zählt genau einmal', zl() === 2, roh.m); roh = JSON.parse(start); art = 'wirft'; }
    r = still(() => A.klick(A.$('stAnBtn'))); await warte(20); check('[stat-speicher] Schalter: Meldung statt Absturz, Stand unverändert', Array.isArray(r) && !!A.$('stMsg').textContent && JSON.stringify(roh) === start && !A.errors.length, [r, A.errors]);
    art = 'gut'; check('[stat-speicher] Speicher wieder frei: dasselbe Ereignis zählt jetzt, danach nicht doppelt', S1.zaehle('brief', code, { einmal: true }) === true && S1.zaehle('brief', code, { einmal: true }) === false && Object.values(roh.m)[0]['brief|jc'] === 1, roh.m);
  }

  // ---------- Daten da, aber nicht lesbar (Prüfrunde 8): der Schalter überschreibt nie ----------
  {
    const A = starte(html, { 'lotse.beratung': '1', 'lotse.profi': T.gueltig });
    await bis(() => A.w.SoloProfi && A.w.SoloProfi.geladen()); await warte(80);
    let roh = { v: 2, an: true, g: '12345678', m: { '2026-11': { 'beratung|neu': 40 } } }, geschrieben = 0;
    A.w.Statistik.verbinden({ darf: () => true, lesen: () => roh, schreiben: (x) => { roh = x; geschrieben++; return true; }, vorgang: () => 'A' });
    await fach(A); A.klick(A.$('stAnBtn')); await warte(20);
    check('[stat-codes] unlesbarer Speicher: Schalter schreibt nichts, Meldung erscheint', geschrieben === 0 && roh.v === 2 && !!A.$('stMsg').textContent, [geschrieben, A.$('stMsg').textContent]);
    A.w.Statistik.zeichnen(); check('[stat-codes] unlesbarer Speicher: Bereich mit „Zurücksetzen“ erreichbar', !A.$('stBereich').hidden);
  }

  // ---------- 3. Ansicht für Ratsuchende ----------
  {
    const A = starte(html, { 'lotse.beratung': '1', 'lotse.profi': T.gueltig });
    await bis(() => A.w.SoloProfi && A.w.SoloProfi.geladen()); await warte(80);
    await fach(A); A.klick(A.$('stAnBtn')); await warte(20);
    A.klick(A.$('rsAnBtn')); await warte(50);
    await fach(A);
    check('Ansicht für Ratsuchende: Schalter und Übersicht unsichtbar', !sichtbar(A.$('stAnBtn')) && !sichtbar(A.$('stBereich')) && !/Statistik ohne Namen/.test(sichtbarText(A)));
    A.w.__solo.set(FALL); A.w.__solo.brief('jc'); verstecken(A); A.w.Statistik.zaehle('beratung', 'neu'); await warte(20);
    check('Ansicht für Ratsuchende: nichts gezählt (Statistik bleibt an, aber leer)', A.w.__solo.statRoh() && A.w.__solo.statRoh().an === true && summeAlle(A) === 0, A.w.__solo.statRoh());
    check('Ansicht für Ratsuchende: keine Skriptfehler', A.errors.length === 0, A.errors);
  }

  // ---------- 4. SoLo Pflege & Rente: nie ----------
  {
    const P = fs.readFileSync(path.join(DIST, 'solo-pflege.html'), 'utf8');
    const A = starte(T.html(P), { 'lotse.beratung': '1', 'lotse.profi': T.gueltig });
    await warte(400);
    A.w.Statistik.zaehle('beratung', 'neu');
    check('Pflege & Rente: Schalter unsichtbar, nichts gezählt', !sichtbar(A.$('stAnBtn')) && (!A.w.__solo.statRoh || A.w.__solo.statRoh() === null));
  }

  console.log((fehler ? 'FEHLER' : 'OK') + ' [statistik-dom] ' + (n - fehler) + '/' + n);
  process.exit(fehler ? 1 : 0);
})().catch((e) => { console.log('FAIL [statistik-dom] Ausnahme', e); process.exit(1); });
