// [stat-beratung-dom] „Beratung abschließen“ in der ausgelieferten Fassung (dist/solo-start.html): ohne Lizenz, ohne eingeschaltete Statistik und in der Ansicht für Ratsuchende unsichtbar;
// mit Lizenz als Kette: Fall → Brief benutzt → abschließen (vorausgefüllt) → ändern → zählen → rückgängig → zweite Beratung → nicht zählen → Auswertung → ändern, löschen → Themen anpassen →
// Themenliste auf zweites Gerät → Datei für die Leitung → Zeitmessung (aus, an, Sperre, ausschalten) → alles löschen.
'use strict';
const { JSDOM } = require('jsdom'), fs = require('fs'), path = require('path'), { testLizenzen, webcrypto } = require('./profi-testlizenz.js'), S = require('../src/statistik.js');
let f = 0, n = 0; const ck = (t, ok, x) => { n++; if (!ok) { f++; console.log('FAIL [stat-beratung-dom] ' + t + (x !== undefined ? ' -> ' + JSON.stringify(x).slice(0, 500) : '')); } };
const warte = (ms) => new Promise((r) => setTimeout(r, ms || 0)), bis = async (fn, ms) => { const e = Date.now() + (ms || 5000); while (Date.now() < e) { if (fn()) return true; await warte(20); } return !!fn(); }; // testguete: ok nur Wartegrenze
class Datei { constructor(t, name) { this.t = t; this.name = name; this.size = t.length; } text() { return Promise.resolve(this.t); } }
function starte(html, mem) {
  const errors = []; let uhr = 0; mem = Object.assign({ 'lotse.ack': '1', 'lotse-lang': 'de' }, mem || {}); const o = { frage: true, neustart: 0, gedruckt: '' };
  const dom = new JSDOM('<!doctype html><html><head><meta charset="utf-8"></head><body>' + html + '</body></html>', { runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://solo.test/#start', beforeParse(w) {
    w.__SOLO_TEST__ = true; w.matchMedia = (q) => ({ matches: /min-width: 1024px/.test(q), media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }); w.__soloNeuStart = () => { o.neustart++; }; w.HTMLElement.prototype.scrollIntoView = function () {}; w.scrollTo = function () {};
    Object.defineProperty(w, 'localStorage', { value: { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; } }, configurable: true });
    Object.defineProperty(w, 'crypto', { value: webcrypto, configurable: true }); Object.defineProperty(w.navigator, 'languages', { value: ['de-DE'], configurable: true });
    ['CompressionStream', 'DecompressionStream', 'TextEncoder', 'TextDecoder'].forEach((k) => { w[k] = globalThis[k]; });
    const p = w.performance.now.bind(w.performance); w.performance.now = () => p() + uhr;
    w.confirm = () => o.frage; w.alert = () => {}; w.URL.createObjectURL = () => 'blob:x'; w.URL.revokeObjectURL = () => {}; w.print = () => { const b = w.document.getElementById('stBlatt'); o.gedruckt = b ? b.textContent : ''; };
    w.addEventListener('error', (e) => errors.push(e.message)); } });
  const w = dom.window, d = w.document;
  return Object.assign(o, { w, d, errors, mem, $: (id) => d.getElementById(id), klick: (e) => e.dispatchEvent(new w.MouseEvent('click', { bubbles: true })), vor: (min) => { uhr += min * 60000; },
    arbeite: (min) => { for (let i = 0; i < min; i++) { uhr += 60000; d.dispatchEvent(new w.Event('pointerdown', { bubbles: true })); } } });
}
const sicht = (e) => !!e && !e.closest('[hidden]') && !e.closest('.var-aus');
const wahl = (A, name) => [...A.d.querySelectorAll('#sbBlatt input[name="' + name + '"]')].filter((i) => i.checked).map((i) => i.value);
const setz = (A, name, wert, wo) => { const i = [...A.d.querySelectorAll((wo || '#sbBlatt') + ' input[name="' + name + '"]')].find((x) => x.value === wert); i.checked = true; i.dispatchEvent(new A.w.Event('change', { bubbles: true })); };
const roh = (A) => A.w.__solo.statRoh(), b = (A) => (roh(A) || {}).b || [];
const aendere = (A, e, v) => { if (typeof v === 'boolean') e.checked = v; else e.value = v; e.dispatchEvent(new A.w.Event('change', { bubbles: true })); };
const fach = async (A) => { A.w.__solo.unterseite('einst', 'fach'); await warte(20); A.$('stBereich').open = true; A.$('stBereich').dispatchEvent(new A.w.Event('toggle')); await warte(20); };
const M = S.monat(), VM = M.endsWith('-01') ? (+M.slice(0, 4) - 1) + '-12' : M.slice(0, 5) + String(+M.slice(5) - 1).padStart(2, '0');
(async () => {
  const T = await testLizenzen(), html = T.html(fs.readFileSync(path.join(__dirname, '..', 'dist', 'solo-start.html'), 'utf8')), liz = { 'lotse.beratung': '1', 'lotse.profi': T.gueltig };
  const los = async (mem) => { const A = starte(html, mem); await bis(() => A.w.SoloProfi && A.w.SoloProfi.geladen()); await warte(80); return A; };
  {
    const A = await los({}); A.w.__solo.vgAnlegen('Erika'); A.w.__solo.vgAnlegen('Bernd'); await warte(20);
    ck('ohne Lizenz: kein Knopf, Seite öffnet nicht, keine Zeit', !A.$('sbEnde') && A.w.StatBeratung.oeffnen() === false && !A.$('sbBlatt') && A.w.Fallzeit.einschalten(true) === false && ![...A.d.querySelectorAll('button')].filter(sicht).some((x) => /Beratung abschließen/.test(x.textContent))); A.w.close();
  }
  const A = await los(liz); A.w.__solo.vgAnlegen('Erika Mustermann'); await warte(20);
  ck('Statistik aus: kein Knopf', !A.$('sbEnde') && A.w.StatBeratung.oeffnen() === false);
  await fach(A); A.klick(A.$('stAnBtn')); await warte(20); ck('eingeschaltet: Knopf am Fall', sicht(A.$('sbEnde')));
  A.w.__solo.set({ adults: 1, kids: 0, gebJahr: String(new Date().getFullYear() - 50), plz: '91054' }); A.w.__solo.brief('jc'); await warte(10); // testguete: ok Alter 50 gilt in jedem Jahr
  A.klick(A.$('sbEnde')); await warte(10);
  ck('Seite offen, Fokus auf der Überschrift, Fall genannt', sicht(A.$('sbBlatt')) && A.d.activeElement === A.d.querySelector('#sbBlatt h2') && /Erika/.test(A.$('apKopf').textContent));
  // Vorgabe David 25.12.2026 (alle Seiten gleiche Logik): am PC im Rahmen des Falls, kein Blatt über allem; Menü oder Reiter verlassen die Seite, ohne zu zählen
  const app = (k) => A.$('app').classList.contains(k); ck('PC: Rahmen des Falls mit Menü und Reitern, genau ein gefüllter Hauptknopf', app('ap-abschluss') && !app('pm') && sicht(A.$('apKopf')) && !!A.$('apR-angaben') && A.$('apEnde').getAttribute('aria-current') === 'page' && A.d.querySelectorAll('#sbBlatt .pc-haupt').length === 1);
  A.klick(A.$('apR-angaben')); await warte(20); ck('Reiter: Seite zu, nichts gezählt, Reiter offen', !sicht(A.$('sbBlatt')) && !app('ap-abschluss') && b(A).length === 0 && A.$('apR-angaben').getAttribute('aria-current') === 'page');
  A.klick(A.$('apEnde')); await warte(5); ck('wieder geöffnet aus dem Kopf des Falls', sicht(A.$('sbBlatt'))); A.klick(A.d.querySelector('#appnav [data-ansicht="start"]')); await warte(20); ck('Menü „Fälle“: Seite zu', !sicht(A.$('sbBlatt')) && !app('ap-abschluss') && b(A).length === 0);
  A.klick(A.$('bwWz-ende')); await warte(5); A.klick(A.$('sbClose')); await warte(5); ck('von der Startseite: zurück mit Fokus am selben Knopf', A.d.activeElement.id === 'bwWz-ende', A.d.activeElement.id); A.w.__solo.unterseite('einst', 'sicher'); await warte(20); A.klick(A.$('sbEnde')); await warte(5);
  ck('vorausgefüllt: Themen aus dem Brief, Alter aus dem Fall; Dauer und Art nicht geraten', wahl(A, 'sbThema').join() === 'jc,br' && wahl(A, 'sbAlter').join() === 'a40' && wahl(A, 'sbDauer').join() === '' && wahl(A, 'sbArt').join() === '', [wahl(A, 'sbThema'), wahl(A, 'sbAlter')]);
  setz(A, 'sbThema', 'wi'); setz(A, 'sbArt', 'p'); ck('Dauer ohne Vorauswahl', !A.d.querySelector('#sbBlatt input[name="sbDauer"]:checked')); A.klick(A.$('sbZaehlen')); await warte(5); ck('Dauer nicht gewählt: Hinweis statt Zählen', b(A).length === 0 && /Bitte die Dauer wählen/.test(A.$('sbBlatt').textContent)); setz(A, 'sbDauer', 'x'); A.klick(A.$('sbZaehlen')); await warte(5);
  ck('eigene Zahl fehlt: Hinweis, nichts gezählt', b(A).length === 0 && /Bitte Minuten/.test(A.$('sbBlatt').textContent));
  A.$('sbMinuten').value = '47'; A.klick(A.$('sbZaehlen')); await warte(10);
  ck('gezählt: genau eine Zeile ohne Name, Fall, Tag, Uhrzeit', JSON.stringify(b(A)) === JSON.stringify([{ m: M, t: ['br', 'jc', 'wi'], d: 45, a: 'a40', p: 'p' }]) && !sicht(A.$('sbBlatt')) && /Beratung gezählt/.test(A.$('sbGezaehlt').textContent) && A.d.activeElement.id === 'sbEnde', b(A));
  ck('nichts zur Person in der Statistik', !/Erika|Muster|91054/.test(JSON.stringify(roh(A))) && !A.w.__solo.vgListe().some((v) => JSON.stringify(roh(A)).includes(v.id)));
  A.klick(A.$('sbZurueck')); await warte(10); ck('Rückgängig: weg und gesagt', b(A).length === 0 && /zählt nicht/.test(A.$('sbGezaehlt').textContent) && !A.$('sbZurueck')); A.klick(A.$('sbEnde')); await warte(5); ck('Vorschläge wieder da', wahl(A, 'sbThema').join() === 'jc,br');
  setz(A, 'sbDauer', '30'); A.klick(A.$('sbZaehlen')); await warte(5);
  ck('nach dem Zählen gleich zurück im Fall, Fokus am Knopf', !sicht(A.$('sbBlatt')) && b(A).length === 1 && A.d.activeElement.id === 'sbEnde', A.d.activeElement.id);
  A.klick(A.$('sbEnde')); await warte(5); ck('zweite Beratung im selben Fall: beginnt neu, Art wie zuletzt', wahl(A, 'sbThema').length === 0 && wahl(A, 'sbArt').join() === 'p', [wahl(A, 'sbThema'), wahl(A, 'sbArt')]);
  setz(A, 'sbMonat', VM); setz(A, 'sbDauer', '15'); A.klick(A.$('sbZaehlen')); await warte(5); ck('voriger Monat wählbar', b(A).some((x) => x.m === VM && x.d === 15)); A.klick(A.$('sbZurueck')); await warte(5); ck('auch dort rückgängig', b(A).length === 1); A.klick(A.$('sbEnde')); await warte(5);
  A.klick(A.$('sbNicht')); await warte(5); ck('„Nicht zählen“: nichts gezählt, Seite zu', b(A).length === 1 && !sicht(A.$('sbBlatt')));
  A.klick(A.$('sbEnde')); await warte(5); A.w.__solo.vgAnlegen('Bernd'); await warte(20); ck('Fallwechsel schließt die Seite', !sicht(A.$('sbBlatt')) && !/Erika/.test((A.$('sbBlatt') || {}).textContent || ''));
  A.klick(A.$('sbEnde')); await warte(5); A.klick(A.$('sbClose')); await warte(20); ck('Zurück schließt ohne zu zählen', !sicht(A.$('sbBlatt')) && b(A).length === 1);
  for (let i = 0; i < 3; i++) { A.klick(A.$('sbEnde')); await warte(5); setz(A, 'sbThema', 'wo'); setz(A, 'sbDauer', '60'); setz(A, 'sbAlter', 'a65'); setz(A, 'sbArt', 't'); A.klick(A.$('sbZaehlen')); await warte(5); }

  A.w.AntragswegApp.oeffnen('wohngeld'); await bis(() => sicht(A.$('aw'))); A.klick(A.$('awClose')); await bis(() => !sicht(A.$('aw'))); await warte(20); A.klick(A.$('sbEnde')); await warte(5);
  ck('geöffneter Antrag wird als Thema vorgeschlagen', wahl(A, 'sbThema').join() === 'wo,an', wahl(A, 'sbThema')); A.klick(A.$('sbNicht')); await warte(5);

  ck('Kennzahl zählt nur Abgeschlossene', A.w.StatBeratung.imMonat() === b(A).length);
  A.w.__solo.unterseite('einst', 'sicher'); await warte(20); ck('Meldung weg nach Ansichtswechsel', !A.$('sbGezaehlt'));

  // Auswertung, ändern, löschen
  await fach(A); const ber = () => A.$('stBer').textContent;
  ck('Auswertung: 4 Beratungen, Wohngeld 3, kleine Zahl verdeckt', b(A).length === 4 && /Abgeschlossene Beratungen4/.test(ber()) && /Wohngeld und Wohnen3/.test(ber()) && /Brief oder Bescheidunter 3/.test(ber()), ber().slice(0, 400));
  A.klick(A.$('sbLoeschen0')); await warte(5); ck('Löschen einer Zeile', b(A).length === 3);
  A.klick(A.$('sbAendern0')); await warte(5); setz(A, 'sbDauer', '90', '#stBer'); A.klick(A.$('sbSpeichern')); await warte(5); ck('Ändern einer Zeile', b(A).length === 3 && b(A).filter((x) => x.d === 90).length === 1, b(A));
  aendere(A, A.$('stZeit'), M.slice(5) === '01' ? '02' : '01'); await warte(5); ck('anderer Monat: nichts gezählt', /noch keine abgeschlossene/.test(ber())); aendere(A, A.$('stZeit'), 'j'); await warte(5);

  // Eigene Seite am PC: links Zeitraum und Auswahl, rechts ein Teil; Verlassen stellt „Für Fachkräfte“ wieder her
  {
    const h = A.d.documentElement.classList, da = (t) => A.$('stBereich').getAttribute('data-teil') === t; ck('Seite „Statistik“: Rahmen, Titel, fünf Teile, Auswertung zuerst', h.contains('st-seite') && A.$('stTitel').textContent === 'Statistik' && A.d.querySelectorAll('#stNav .pc-thema').length === 5 && da('aus') && A.$('stLinks').contains(A.$('stZeit')) && A.$('stRechts').contains(A.$('stBer')));
    const ohne = [...A.d.querySelectorAll('#stRechts > *, #stBer > *')].filter((e) => !/^(stTeilH|stBer|stMsg|stEinDatei)$/.test(e.id) && !e.getAttribute('data-st')); ck('jedes Stück gehört zu einem Teil', !ohne.length, ohne.map((e) => e.outerHTML.slice(0, 80)));
    A.klick(A.$('stT-liste')); ck('Teil gewählt: Überschrift, Fokus, aufgeklappt', da('liste') && A.d.activeElement.id === 'stTeilH' && A.$('stTeilH').textContent === 'Gezählte Beratungen' && A.$('sbListe').open);
    A.klick(A.$('stSchalterZeigen')); await warte(20); ck('zum Schalter: Seite zu, Fokus dort', !h.contains('st-seite') && A.d.activeElement.id === 'stAnBtn'); await fach(A); A.klick(A.$('stZurueck')); await warte(30); ck('„Alle Fälle“: Start, Seite zu', A.$('app').getAttribute('data-ansicht') === 'start' && !h.contains('st-seite') && !A.$('stBereich').open);
    A.klick(A.$('navStat')); await warte(120); ck('Menü „Statistik“ öffnet die Seite', h.contains('st-seite') && A.$('navStat').getAttribute('aria-current') === 'page');
  }

  // Themen anpassen
  A.$('sbNeu').value = 'Mietschulden'; A.klick(A.$('sbNeuBtn')); await warte(5);
  aendere(A, A.$('sbName-jc'), 'Jobcenter'); await warte(5); aendere(A, A.$('sbDa-rf'), false); await warte(5); aendere(A, A.$('sbFeld-art'), false); await warte(5);
  const t = roh(A).t; ck('Themen: eigenes, umbenannt, ausgeblendet, Angabe aus', t.eigen[0].n === 'Mietschulden' && t.name.jc === 'Jobcenter' && t.weg.join() === 'rf' && t.aus.join() === 'art', t);
  aendere(A, A.$('sbName-wo'), 'Jobcenter'); await warte(5); ck('doppelter Name abgelehnt', !roh(A).t.name.wo && /gibt es schon/.test(A.$('stMsg').textContent));
  A.klick(A.$('sbEnde')); await warte(5); const seite = A.$('sbBlatt').textContent; ck('Seite folgt der Anpassung', /Mietschulden/.test(seite) && !/Rundfunkbeitrag/.test(seite) && !/Art der Beratung/.test(seite));
  setz(A, 'sbThema', t.eigen[0].id); setz(A, 'sbDauer', ''); A.klick(A.$('sbZaehlen')); await warte(5); await fach(A);
  A.klick(A.$('sbThemenAus')); const liste = A.w.Statistik.letzteAusgabe(); A.klick(A.$('stDatei')); const leitung = A.w.Statistik.letzteAusgabe(); A.klick(A.$('stCsv')); const csv = A.w.Statistik.letzteAusgabe(); A.klick(A.$('stDruck')); await warte(20);
  ck('Themenliste ohne Zahlen', /Themen\.json$/.test(liste.name) && !/"b"|"m"|"s"/.test(liste.text), liste.text);
  ck('Datei für die Leitung: Summen, keine Zeilen', S.ausDatei(leitung.text).s[M].n === 4 && !('b' in JSON.parse(leitung.text)) && S.ausDatei(leitung.text).nr === 1);
  ck('Satz zu kleinen Zahlen in CSV, Druck und bei den Dateien', [csv.text, A.gedruckt, A.$('stBereich').textContent].every((x) => /Kleine Zahlen vor der Weitergabe nach außen prüfen/.test(x)));
  ck('CSV und Druck mit den Beratungen', csv.text.includes('Themen;Wohngeld und Wohnen;') && csv.text.includes('Abgeschlossene Beratungen;4') && /Abgeschlossene Beratungen/.test(A.gedruckt) && !/Erika|Bernd/.test(csv.text + A.gedruckt));
  {
    const L = await los(liz); await fach(L); L.klick(L.$('stAnBtn')); await warte(10); await fach(L);
    const rein = async (id, txt) => { Object.defineProperty(L.$(id), 'files', { value: [new Datei(txt, 'x.json')], configurable: true }); L.$(id).dispatchEvent(new L.w.Event('change', { bubbles: true })); await warte(30); };
    await rein('sbThemenDatei', '{"x":1}'); ck('fremde Themenliste abgelehnt', /keine Themenliste/.test(L.$('stMsg').textContent) && !roh(L).t);
    await rein('sbThemenDatei', liste.text); ck('Themenliste übernommen, gleiche Kennung', JSON.stringify(roh(L).t) === JSON.stringify(roh(A).t));
    await rein('stEinDatei', leitung.text); ck('Leitung sieht die Summen', /Abgeschlossene Beratungen4/.test(L.$('stBer').textContent) && b(L).length === 0, L.$('stBer').textContent.slice(0, 200));
    await rein('stEinDatei', leitung.text); ck('gleiche Datei nicht doppelt', /Abgeschlossene Beratungen4/.test(L.$('stBer').textContent));
    A.klick(A.$('sbLoeschen0')); await warte(5); A.klick(A.$('stDatei')); await rein('stEinDatei', A.w.Statistik.letzteAusgabe().text); ck('neuere Datei nach einer Löschung gilt ganz', /Abgeschlossene Beratungen3/.test(L.$('stBer').textContent), L.$('stBer').textContent.slice(0, 200));
    ck('zweites Gerät: keine Skriptfehler', L.errors.length === 0, L.errors); L.w.close();
  }

  // Zeitmessung
  const min = () => A.w.Fallzeit.minuten(A.w.__solo.vgListe().find((v) => v.name === 'Bernd').id); A.arbeite(5); ck('Zeitmessung Standard aus', !A.$('sbZeit').checked && min() === null);
  aendere(A, A.$('sbZeit'), true); await warte(5); A.arbeite(20); ck('eingeschaltet: aktive Minuten', min() === 20, min()); A.vor(60); A.arbeite(1); ck('lange Pause zählt nur 2 Minuten', min() <= 23, min());
  ck('kein eigener Schlüssel im Speicher', !Object.keys(A.mem).some((k) => /fallzeit/.test(k)));
  A.klick(A.$('sbEnde')); await warte(5); ck('gemessene Zeit auf 5 Minuten vorgeschlagen und so bezeichnet', wahl(A, 'sbDauer').join() === '20' && /gemessen/.test(A.$('sbBlatt').textContent), wahl(A, 'sbDauer'));
  A.klick(A.$('sbZaehlen')); await warte(5); ck('danach beginnt die Zeit neu', min() === 0 && b(A).some((x) => x.d === 20)); A.klick(A.$('sbZurueck')); await warte(5); ck('Rückgängig: Minuten wieder da', min() >= 20, min());
  const vorher = min(); A.vor(1.5); A.w.__solo.sperren(); await bis(() => A.neustart > 0); ck('Sperre: letzte Minuten vorher gespeichert', A.neustart > 0 && min() >= vorher + 1, [vorher, min()]);
  await fach(A); A.frage = false; aendere(A, A.$('sbZeit'), false); await warte(5); ck('Ausschalten abgelehnt: bleibt an', A.$('sbZeit').checked && min() > 0);
  A.frage = true; aendere(A, A.$('sbZeit'), false); await warte(5); ck('Ausschalten löscht die Minuten, Beratungen bleiben', min() === null && b(A).length === 3); aendere(A, A.$('sbZeit'), true); await warte(5); ck('wieder an: beginnt bei 0', min() === 0, min());
  A.w.__solo.loeschen(true); await warte(40); ck('Alles löschen: Zeilen, Themen, Minuten weg', !roh(A) || (!roh(A).b && !roh(A).t), roh(A));
  ck('keine Skriptfehler', A.errors.length === 0, A.errors); A.w.close();
  {
    const C = await los(liz); await fach(C); C.klick(C.$('stAnBtn')); await C.w.__solo.vgAnlegen('Erika'); await warte(20); ck('Vorbedingung: Knopf da', sicht(C.$('sbEnde'))); C.klick(C.$('sbEnde')); await warte(5); C.klick(C.$('rsAnBtn')); await warte(60);
    ck('Ansicht für Ratsuchende: Knopf und Seite weg, Zählen geht nicht', C.mem['lotse.rsAnsicht'] === '1' && !sicht(C.$('sbEnde')) && !sicht(C.$('sbBlatt')) && C.w.StatBeratung.oeffnen() === false, C.mem['lotse.rsAnsicht']); C.w.close();
  }
  {
    // Statistik nur auf Deutsch (Entscheidung David 25.12.2026): bei Arabisch deutscher Text, links nach rechts, die App bleibt arabisch
    const R = await los(Object.assign({}, liz, { 'lotse-lang': 'ar' })); await bis(() => R.d.documentElement.dir === 'rtl'); R.w.__solo.vgAnlegen('Erika'); await fach(R); R.klick(R.$('stAnBtn')); await fach(R); R.w.NurDeutsch.jetzt();
    const de = (e, txt) => !!e && txt.test(e.textContent) && !!e.closest('[lang="de"][dir="ltr"]') && !/[\u0600-\u06FF]/.test(e.textContent);
    ck('Arabisch: App läuft von rechts nach links', R.d.documentElement.lang === 'ar' && R.d.documentElement.dir === 'rtl');
    ck('Arabisch: Schalter, Hinweis und ganze Auswertung deutsch und von links nach rechts', de(R.d.querySelector('#stAnBtn .schalter-t'), /Statistik ohne Namen/) && de(R.$('stAnT'), /Beratung abschließen/) && de(R.$('stBereich'), /Zeitraum/), R.$('stBereich').textContent.slice(0, 300));
    ck('Arabisch: Knopf am Fall', de(R.$('sbEnde'), /^Beratung abschließen$/), R.$('sbEnde') && R.$('sbEnde').outerHTML);
    ck('Arabisch: Knopf und Kennzahl auf der Startseite', de(R.$('bwWz-ende'), /Beratung abschließen/) && de(R.$('bwKpiBeratungen'), /Abgeschlossene Beratungen/), (R.$('bwStart') || {}).textContent);
    R.klick(R.$('sbEnde')); await warte(5); ck('Arabisch: Seite „Beratung abschließen“', de(R.d.querySelector('#sbBlatt .stb'), /Dauer/)); setz(R, 'sbDauer', '15'); R.klick(R.$('sbZaehlen')); await warte(5); ck('Arabisch: Meldung nach dem Zählen', de(R.$('sbGezaehlt'), /Beratung gezählt/) && b(R).length === 1);
    ck('Arabisch: keine Skriptfehler', R.errors.length === 0, R.errors); R.w.close();
  }
  console.log(f ? 'FEHLER [stat-beratung-dom] ' + (n - f) + '/' + n : 'OK [stat-beratung-dom] ' + n + ' Prüfungen'); process.exit(f ? 1 : 0);
})().catch((e) => { console.log('FAIL [stat-beratung-dom] Ausnahme', e); process.exit(1); });
