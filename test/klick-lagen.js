// Lagen für test/test-klick-ziele.js: In welchem Zustand steht die App, wenn jeder Knopf gedrückt wird? bauen(s, S) stellt die Lage einmal wie eine Person her
// (s: Sitzung, S: test/pruefbibliothek/seiten.js); danach(s) läuft nach jedem Neustart (z. B. den Fall öffnen). breiten: Standard Handy 390 und PC 1366.
/* global window, document, Antragsfragen */
'use strict';
const CHECK = { adults: 1, kids: 1, kidsU6: 0, kids14: 0, young: 0, ek1Art: 'lohn', ek1Brutto: 900, ek1Netto: 750, miete: 620, bezug: {}, plz: '91054', bundesland: 'BY', mietstufe: '3' };
const AKTE = { v: 1, zaehler: 3, autos: [], vermoegen: {}, personen: [{ id: 'p1', rolle: 'ich', jn: {}, vor: 'Mira', nach: 'Beispiel', geb: '04.05.1990', str: 'Musterweg', nr: '4', plz: '91054', ort: 'Musterstadt' }, { id: 'p2', rolle: 'kind', jn: {}, vor: 'Leo', nach: 'Beispiel', geb: '14.03.2018' }] };
const tag = (n) => { const x = new Date(); x.setHours(12, 0, 0, 0); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); }, deutsch = (t) => t.split('-').reverse().join('.'); // testguete: ok Fristen müssen in der Zukunft liegen, geprüft werden Wege, keine Daten
const fristen = (n, titel) => JSON.stringify({ v: 1, e: [{ id: 'f1', art: 'eigen', titel, basis: { fest: tag(n) }, neu: 1 }] });
const daten = (mehr) => Object.assign({ 'lotse.state': JSON.stringify({ s: CHECK, p: { ort: '91054 Musterstadt' }, e: true }) }, mehr);
const mitAntrag = () => daten({ 'lotse.akte': JSON.stringify(AKTE), 'lotse.antraege': JSON.stringify({ v: 1, a: { wohngeld: { s: 'vor' }, kiz: { s: 'ab', d: tag(-20) } } }), 'lotse.fristliste': fristen(12, 'Unterlagen Wohngeld'), 'lotse.ort': 'antrag/wohngeld' });
// Vorgänge wie in src/vorgaenge.js; der erste ist geöffnet und steht zusätzlich klar im Speicher
const vorgaenge = (l) => { const jetzt = Date.now(), liste = l.map(([name, d], i) => ({ id: String(i + 1).padStart(12, '0'), name, erstellt: jetzt - i * 864e5, geaendert: jetzt - i * 36e5, daten: d })); return Object.assign({ 'lotse.vorgaenge': JSON.stringify({ v: 1, tage: 0, zuletzt: 0, klar: { aktiv: liste[0].id, liste } }) }, liste[0].daten); }; // testguete: ok Fristen müssen in der Zukunft liegen, geprüft werden Wege, keine Daten
const auf = async (s, S, mehr) => { const r = await S.geheZu(s, Object.assign({ hash: 'start' }, mehr)); if (!r.ok) throw new Error(r.grund); await s.page.evaluate(() => window.__solo.fertig()); return { url: s.page.url().split('#')[0] }; };
const los = (s, sel, zeit) => s.page.locator(sel).locator('visible=true').first().click({ timeout: zeit || 5000 });
const fall = (name) => async (s) => { await los(s, '#bwStart button:has-text("' + name + '")'); await s.page.waitForFunction((n) => window.__solo.aktiv() === n, name); await s.page.waitForTimeout(400); }; // testguete: ok Lage herstellen, danach wird der Zustand geprüft
const DREI = () => vorgaenge([['Fall Mira', mitAntrag()], ['Fall Okan', daten({ 'lotse.fristliste': fristen(4, 'Widerspruch Jobcenter') })], ['Fall Lena', {}]]);
// Bis zur Schlussseite eines Antrags („Fast fertig“): jede Seite mit „Später“, wie jemand, der noch nicht alles weiß
const bisSchluss = (id) => (s) => s.page.evaluate(async (id) => {
  const w = (ms) => new Promise((r) => setTimeout(r, ms)); window.AntragswegApp.oeffnen(id); for (let i = 0; i < 100 && !document.querySelector('#aw .aw button'); i++) await w(30); // testguete: ok Lage herstellen, danach wird der Zustand geprüft
  for (let i = 0; i < 90; i++) {
    const seite = typeof Antragsfragen !== 'undefined' ? String(Antragsfragen.seite() || '') : '', box = document.querySelector('#aw .aw'), h = ((box && box.querySelector('h2')) || {}).textContent || ''; if (!box || /^schluss/.test(seite) || /Fast fertig/.test(h)) return;
    const l = [...box.querySelectorAll('button')].filter((e) => e.getClientRects().length), b = l.find((e) => e.classList.contains('aw-link') && e.textContent === 'Später') || l.find((e) => e.classList.contains('aw-weiter')); if (!b) return; b.click(); await w(25);
  }
}, id);
const ANTRAEGE = ['wohngeld', 'ggeld', 'kindergeld', 'kiz', 'elterngeld', 'wbs', 'rundfunk', 'gsa', 'uvg', 'but', 'bafoeg', 'ausweis', 'pflege', 'alg1', 'asylblg', 'lpg', 'wba', 'vaem', 'anlagen', 'kizkurz'];
// voll: true = jeder Knopf, auch die Felder und Schalter in Formularen; als Muster (Seite · Knopf) nur diese: Knöpfe, die es nur in dieser Lage gibt, müssen dort geklickt werden
module.exports = {
  // Ratsuchende
  leer: { voll: true, bauen: (s, S) => auf(s, S) },
  check: { voll: true, bauen: (s, S) => auf(s, S, { speicher: daten() }) },
  antrag: { voll: '„Ansehen“|„on“|#kwAusT', bauen: async (s, S) => { // Wohngeld angefangen: Haushalt bestätigt, erste Frage beantwortet, dann „Später weitermachen“
    const z = await auf(s, S, { speicher: daten({ 'lotse.akte': JSON.stringify(AKTE) }) }), p = s.page; await los(s, '#dwAntrag, #pc-dwAntrag'); await los(s, '[data-aw-wahl="wohngeld"]'); await los(s, '#aw .aw-weiter'); await p.waitForTimeout(400); // testguete: ok Lage herstellen, danach wird der Zustand geprüft
    await los(s, '#aw .aw-chip'); await los(s, '#aw .spaeter-k'); await p.waitForFunction(() => !document.getElementById('app').classList.contains('pm')); await p.evaluate(() => window.__solo.fertig()); return z; } },
  brief: { /* seit 29.12.2026 nur mit Lizenz und Beratungsmodus; hier die Knöpfe der Prüfung selbst, im Test freigeschaltet (test/pruefung-frei.js) */ voll: '^briefe|#kwAusT', bauen: async (s, S) => { // Bescheid eingelesen, Frist gemerkt
    const z = await auf(s, S, { hash: 'briefe', frei: true, speicher: daten() }), p = s.page; await los(s, '#elPaste');
    await p.fill('#elText', 'Jobcenter Musterstadt\nDatum: ' + deutsch(tag(-5)) + '\nBescheid über Grundsicherungsgeld nach dem SGB II\nRegelbedarf 563,00\nKosten der Unterkunft und Heizung 540,00\nZahlbetrag 1.103,00\nGegen diesen Bescheid kann innerhalb eines Monats Widerspruch erhoben werden.');
    await los(s, '#elLesen'); await p.waitForTimeout(300); await los(s, '#elJa'); await p.waitForTimeout(500); await los(s, '.pp-datum-ok'); await p.waitForTimeout(500); await los(s, '.fri-merken-btn'); await p.waitForTimeout(300); await p.evaluate(() => window.__solo.fertig()); return z; } }, // testguete: ok Lage herstellen, danach wird der Zustand geprüft
  vorgaenge: { voll: '#kwAusT', bauen: (s, S) => auf(s, S, { speicher: vorgaenge([['Ich', mitAntrag()], ['Mama', daten({ 'lotse.fristliste': fristen(4, 'Widerspruch Pflegekasse') })], ['Oma', {}]]) }) },
  // Beratungsstelle mit Test-Lizenz
  berater0: { voll: '@ergebnis', bauen: (s, S) => auf(s, S, { lizenz: true }) },
  berater1: { bauen: (s, S) => auf(s, S, { lizenz: true, speicher: vorgaenge([['Fall Mira', mitAntrag()]]) }) },
  berater3: { bauen: (s, S) => auf(s, S, { lizenz: true, speicher: DREI() }) },
  // im geöffneten Fall, ab dort alle Reiter
  fall: { voll: '@|^einst/fach|#elSelbst|#nk-(mitpruefen|ew-mach)|^briefe/\\S+ · (#bp-schw-2|#np-f-1|„(Person 2|Einkommen 2|Posten 1) entfernen“)', bauen: (s, S) => auf(s, S, { lizenz: true, speicher: DREI() }), danach: fall('Fall Mira') },
  // „Mit Klient ansehen“ aus einem Fall heraus (ein Fall: ohne Hinweis)
  klient: { bauen: (s, S) => auf(s, S, { lizenz: true, speicher: vorgaenge([['Fall Mira', mitAntrag()]]) }), breiten: [1366], danach: async (s) => { await fall('Fall Mira')(s); await los(s, '#apKlient'); await s.page.waitForTimeout(400); } } // testguete: ok Lage herstellen, danach wird der Zustand geprüft
};
// Schlussseite jedes Antrags und alles, was von dort abgeht (Handy und PC)
// Die einzelnen Fragen des Checks sehen in jeder Lage gleich aus: durchgeklickt in „leer“, „check“ und „berater0“, sonst nur hin und zurück.
// Hilfe und die reinen Einstellungsseiten sind überall gleich: ganz durchgeklickt ohne Angaben, ohne Fall und im Fall; sonst nur hin und zurück
['check', 'antrag', 'brief', 'vorgaenge', 'berater1', 'berater3', 'klient', 'fall'].forEach((l) => { module.exports[l].nur = '^(?!' + (l === 'fall' ? '-' : '\\[hilfeFenster|einst/(anzeige|erinnern|about)') + (l === 'check' ? '' : '|leistungen/sf-(?!uebersicht|ergebnis)') + ')'; });
// Fall und Klientenansicht am PC dauern zu lange für einen Lauf (28.12.2026: über 500 Knöpfe blieben ungeklickt), darum je drei Teile. Aufgeteilt werden nur die Seiten, die direkt von der ersten abgehen;
// alles darunter klickt der Teil, der hinkommt. So geht keine Seite verloren
['fall', 'klient'].forEach((l) => { const F = module.exports[l]; [0, 1, 2].forEach((h) => { module.exports[l + '-' + (h + 1)] = Object.assign({}, F, { breiten: [1366], wie: l, haelfte: h, teile: 3 }); }); if (l === 'fall') F.breiten = [390]; else Object.defineProperty(module.exports, l, { enumerable: false, value: F }); /* nur für Tests, die die Lage beim Namen nennen (test-fall-wege-browser.js) */ });
ANTRAEGE.forEach((id) => { module.exports['ende-' + id] = { bauen: module.exports.antrag.bauen, danach: bisSchluss(id), tiefe: 1, nur: ':', breiten: [390, 1366] }; });
