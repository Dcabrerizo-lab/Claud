// Fehlerart „Offene Blätter beim Vorgangswechsel“ (Opus-Prüfer 13.12.2026, ernst): Kontoauszug-Blatt blieb beim Vorgangswechsel offen,
// „Ausgewählte übernehmen“ schrieb Werte in den anderen Vorgang, Buchungstext blieb sichtbar; Ausfüllhilfe zeigte nach „Neuer Vorgang“
// bzw. über „Mein Ordner“ weiter Werte des vorigen Vorgangs; Meldung „2 Werte übernommen“ blieb stehen. Marke [blaetter-vorgang].
//  - jedes Blatt (Kontoauszug, Ausfüllhilfe, Antragsmappe, Suche, Hilfe, Impressum) × jeder Auslöser (Vorgang wechseln, neuer Vorgang,
//    „Mein Ordner“, Angaben löschen, alles löschen, Sperre): danach zu, ohne Inhalt des vorigen Vorgangs, keine Statusmeldung
//  - zweite Sicherung: Ist das Kontoauszug-Blatt trotzdem noch offen (Schließen ausgefallen), übernimmt es nichts in den anderen Vorgang
//    und schließt; die Ausfüllhilfe zeichnet in einem anderen Vorgang nicht neu, sondern schließt
//  - Quelltext: blaetterZu() schließt alle bekannten Blätter und läuft bei Sperre und Ansicht für Ratsuchende
// Geprüft an SoLo Start (dist/solo-start.html, ohne Lizenz). Aufruf: node test/test-blaetter-vorgang.js
'use strict';
const { JSDOM } = require('jsdom');
const fs = require('fs'), path = require('path');
const DATEI = path.join(__dirname, '..', 'dist', process.env.SOLO_DATEI || 'solo-start.html');
let fehler = 0, n = 0;
let neuNr = 0; // fortlaufende Namen statt Zufall (wiederholbar)
const check = (name, ok, info) => { n++; if (!ok) { fehler++; console.log('FEHLER [blaetter-vorgang] ' + name + (info !== undefined ? ' -> ' + JSON.stringify(info).slice(0, 500) : '')); } };
const warte = (ms) => new Promise((r) => setTimeout(r, ms || 0));
const sichtbar = (el) => !!el && !el.hidden && !el.closest('[hidden]');

function starte(html) {
  const errors = [], mem = { 'lotse.ack': '1', 'lotse.checkWeg': 'alles' };
  const dom = new JSDOM(html, {
    runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://solo.test/#leistungen',
    beforeParse(w) {
      w.__SOLO_TEST__ = true; w.__soloNeuStart = function () {}; w.HTMLElement.prototype.scrollIntoView = function () {}; w.scrollTo = function () {}; w.confirm = () => true;
      Object.defineProperty(w, 'localStorage', { value: { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; } }, configurable: true });
      Object.defineProperty(w.navigator, 'languages', { value: ['de-DE'], configurable: true });
      w.addEventListener('error', (e) => errors.push(e.message));
    }
  });
  const w = dom.window, d = w.document, $ = (id) => d.getElementById(id);
  const klick = (el) => el.dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  return { w, d, $, klick, errors, mem };
}
const FALL_A = { adults: 1, kids: 1, kidsU6: 0, kids14: 0, young: 0, ek1Art: 'lohn', ek1Brutto: 2777, ek1Netto: 1900, miete: 812, heizkosten: 90, bezug: {}, plz: '91054', bundesland: 'BY', mietstufe: '3' };
const AUSZUG = '01.11.2026 Gutschrift Firma Geheimname GmbH Gehalt 2.345,00\n03.11.2026 Dauerauftrag Hausverwaltung Miete -777,00';

const id = (a, name) => (a.w.__solo.vgListe().find((v) => v.name === name) || {}).id;
async function kaMitZeilen(a) {
  a.klick(a.d.querySelector('[data-ka-einstieg]')); for (let i = 0; i < 100 && !a.$('kaTextBtn'); i++) await warte(10);
  a.klick(a.$('kaTextBtn')); a.$('kaText').value = AUSZUG; a.klick(a.$('kaSuchen')); await warte(10);
  a.d.querySelectorAll('#ka input[data-ka-an]').forEach((c) => { if (!c.disabled) { c.checked = true; c.dispatchEvent(new a.w.Event('change', { bubbles: true })); } });
}
async function afhOffen(a) { a.w.Ausfuellhilfe.oeffnen('ggeld'); for (let i = 0; i < 100 && !(a.$('afh') && !a.$('afh').hidden); i++) await warte(10); }
const BLAETTER = {
  kontoauszug: { auf: kaMitZeilen, offen: (a) => sichtbar(a.$('ka')), rest: (a) => /Geheimname|2\.345|777,00/.test(a.$('ka') ? a.$('ka').textContent : '') },
  ausfuellhilfe: { auf: afhOffen, offen: (a) => sichtbar(a.$('afh')), rest: (a) => /812,00|1\.900|1900/.test(a.$('afh') ? a.$('afh').textContent : '') },
  antragsweg: { auf: async (a) => { a.w.AntragswegApp.oeffnen(); for (let i = 0; i < 100 && !(a.$('aw') && !a.$('aw').hidden); i++) await warte(10); const v = a.d.querySelector('#aw [data-aw="vor"]'); if (v) { v.value = 'Geheimname'; v.dispatchEvent(new a.w.Event('input', { bubbles: true })); } }, offen: (a) => sichtbar(a.$('aw')), rest: (a) => !!a.$('aw') && [...a.$('aw').querySelectorAll('input')].some((e) => e.value === 'Geheimname') },
  mappe: { auf: async (a) => { a.w.SoloMappe.oeffnenMit('ggeld'); await warte(10); }, offen: (a) => sichtbar(a.$('mappe')), rest: () => false },
  suche: { auf: async (a) => { a.w.Suche.oeffnen(); await warte(5); }, offen: (a) => !!(a.w.Suche.offen && a.w.Suche.offen()), rest: () => false },
  hilfe: { auf: async (a) => { a.w.Bausteine.hilfeOeffnen(); await warte(5); }, offen: (a) => !!(a.w.Bausteine.hilfeOffen && a.w.Bausteine.hilfeOffen()), rest: () => false }
};
const AUSLOESER = {
  'Vorgang wechseln': async (a, ids) => { a.w.__solo.vgOeffnen(ids.b); await warte(30); },
  'neuer Vorgang': async (a) => { a.w.__solo.vgAnlegen('Neu ' + (++neuNr)); await warte(30); },
  '„Mein Ordner“': async (a) => { a.klick(a.d.querySelector('button[data-ansicht="ordner"]')); await warte(30); },
  'Angaben löschen': async (a) => { a.w.__solo.loeschen(false); await warte(30); },
  'alles löschen': async (a) => { a.w.__solo.loeschen(true); await warte(30); },
  'Sperre': async (a) => { a.w.__solo.sperren(); await warte(30); }
};

(async () => {
  if (!fs.existsSync(DATEI)) { console.log('FEHLER: ' + DATEI + ' fehlt (UMFANG=start node scripts/build.js)'); process.exit(1); }
  const html = fs.readFileSync(DATEI, 'utf8');
  for (const [bn, B] of Object.entries(BLAETTER)) {
    for (const [an, A] of Object.entries(AUSLOESER)) {
      const a = starte(html); for (let i = 0; i < 300 && !(a.w.__solo && a.w.__solo.set); i++) await warte(10); await warte(50);
      a.w.__solo.set(JSON.parse(JSON.stringify(FALL_A))); await warte(20);
      a.w.__solo.vgAnlegen('Vorgang A'); await warte(20); a.w.__solo.set(JSON.parse(JSON.stringify(FALL_A))); a.w.__solo.speichern(); await warte(20);
      const idA = id(a, 'Vorgang A');
      a.w.__solo.vgAnlegen('Vorgang B'); await warte(20); const idB = id(a, 'Vorgang B');
      a.w.__solo.vgOeffnen(idA); await warte(30); a.w.location.hash = '#leistungen'; await warte(20);
      await B.auf(a);
      check(bn + ': Blatt öffnet (Vorbedingung)', B.offen(a));
      await A(a, { a: idA, b: idB });
      check(bn + ' × ' + an + ': Blatt zu', !B.offen(a));
      check(bn + ' × ' + an + ': kein Inhalt des vorigen Vorgangs sichtbar', !B.rest(a));
      check(bn + ' × ' + an + ': keine Meldung „Werte übernommen“ am Knopf', ![...a.d.querySelectorAll('.ka-status')].some((p) => !p.hidden && /übernommen/.test(p.textContent)));
      check(bn + ' × ' + an + ': keine Skriptfehler', a.errors.length === 0, a.errors);
      a.w.close();
    }
  }

  // Zweite Sicherung: Schließen fällt aus → Kontoauszug übernimmt nichts in den anderen Vorgang, Ausfüllhilfe zeichnet nicht neu
  {
    const a = starte(html); for (let i = 0; i < 300 && !(a.w.__solo && a.w.__solo.set); i++) await warte(10); await warte(50);
    a.w.__solo.vgAnlegen('Vorgang A'); await warte(20); a.w.__solo.set(JSON.parse(JSON.stringify(FALL_A))); a.w.__solo.speichern(); await warte(20);
    const idA = id(a, 'Vorgang A');
    a.w.__solo.vgAnlegen('Vorgang B'); await warte(20); a.w.__solo.set({ adults: 1, kids: 0, young: 0, ek1Art: '', miete: '', bezug: {} }); a.w.__solo.speichern(); await warte(20);
    const idB = id(a, 'Vorgang B');
    a.w.location.hash = '#leistungen'; await warte(20);
    await kaMitZeilen(a);
    const K = a.w.Kontoauszug, zu = K.zuruecksetzen; K.zuruecksetzen = function () {}; // Schließen fällt aus
    a.w.__solo.vgOeffnen(idA); await warte(30);
    if (a.$('kaOk')) a.klick(a.$('kaOk')); await warte(20);
    const s = a.w.__solo.state();
    check('Zweite Sicherung Kontoauszug: nichts in Vorgang A übernommen (Lohn 1900, Miete 812 bleiben)', s.ek1Netto === 1900 && s.miete === 812, [s.ek1Netto, s.miete]);
    check('Zweite Sicherung Kontoauszug: Blatt zu, Buchungstext weg', !sichtbar(a.$('ka')) && !/Geheimname/.test(a.$('ka') ? a.$('ka').textContent : ''));
    K.zuruecksetzen = zu;
    a.w.__solo.vgOeffnen(idB); await warte(30);
    await afhOffen(a);
    const F = a.w.Ausfuellhilfe, fz = F.zuruecksetzen; F.zuruecksetzen = function () {};
    a.w.__solo.vgOeffnen(idA); await warte(30);
    F.sprache(); await warte(10); // neu zeichnen (z. B. Sprachwechsel) im anderen Vorgang
    check('Zweite Sicherung Ausfüllhilfe: zeichnet im anderen Vorgang nicht neu, sondern schließt', !sichtbar(a.$('afh')) && !/812,00/.test(a.$('afh') ? a.$('afh').textContent : ''));
    F.zuruecksetzen = fz;
    check('Zweite Sicherung: keine Skriptfehler', a.errors.length === 0, a.errors);
    a.w.close();
  }

  // Quelltext: blaetterZu() kennt alle Blätter und läuft bei Sperre und Ansicht für Ratsuchende
  {
    const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'app.js'), 'utf8');
    // Eine zweite Funktion mit demselben Namen überdeckt die erste ohne Fehlermeldung (Fund 26.12.2026: blaetterZu doppelt, bei Sperre blieben Blätter offen)
    const namen = [...src.matchAll(/^ {2}function (\w+)\(/gm)].map((m) => m[1]), doppelt = [...src.matchAll(/^ {2}function (\w+)\(/gm)].filter((m) => namen.filter((x) => x === m[1]).length > 1).map((m) => m[1] + ' Zeile ' + src.slice(0, m.index).split('\n').length); check('kein Funktionsname doppelt', namen.length > 300 && !doppelt.length, doppelt);
    const f = (src.match(/function blaetterZu\(\) \{[\s\S]*?\n {2}\}/) || [''])[0];
    ['Kontoauszug.zuruecksetzen', 'Ausfuellhilfe.zuruecksetzen', 'Suche.schliessen', 'hilfeSchliessen', 'Klient.schliessen', 'ebSchliessen', 'closeMappe', 'legal', 'Schulden.zurueck', 'Faelle.zuruecksetzen'].forEach((x) => check('blaetterZu schließt ' + x, f.includes(x)));
    // Alle Blätter der App finden: jede Stelle, die #app auf „Blatt offen“ (Klasse pm) stellt. Jede bekannte Stelle braucht ihr Gegenstück
    // in blaetterZu(); eine neue Stelle (neues Blatt) macht den Test rot, bis sie hier und in blaetterZu() eingetragen ist.
    const BEKANNT = { // Datei → [Anzahl Stellen, Gegenstück in blaetterZu]
      'src/app.js': [3, ['closeMappe', 'ebSchliessen', 'legal-an']], // Antragsmappe, Ergebnisblatt, Impressum/Datenschutz
      'src/kontoauszug.js': [1, ['Kontoauszug.zuruecksetzen']],
      'src/ausfuellhilfe.js': [1, ['Ausfuellhilfe.zuruecksetzen']],
      'src/antragsweg-app.js': [1, ['AntragswegApp.zuruecksetzen']],
      'src/stat-beratung.js': [1, ['StatBeratung.zuruecksetzen']],
      'src/schulden.js': [1, ['Schulden.zurueck']]
    };
    const ROOT = path.join(__dirname, '..');
    const dateien = ['src', 'erweiterungen'].flatMap((o) => fs.readdirSync(path.join(ROOT, o)).filter((x) => x.endsWith('.js')).map((x) => o + '/' + x));
    dateien.forEach((rel) => {
      const anz = (fs.readFileSync(path.join(ROOT, rel), 'utf8').match(/classList\.add\(\s*'pm'/g) || []).length;
      if (!anz) return;
      const b = BEKANNT[rel];
      check('Blatt in ' + rel + ' ist in blaetterZu() bekannt (neues Blatt? in blaetterZu und BEKANNT eintragen)', !!b && anz <= b[0], { anz, bekannt: b && b[0] });
      if (b) b[1].forEach((x) => check('blaetterZu kennt das Blatt aus ' + rel + ' (' + x + ')', f.includes(x)));
    });
    // Überlagerungen ohne Klasse pm: Suche, Hilfe, Klient (Beratung), Berater-Startseite (Formular „Neuer Fall“, Suche)
    [['src/suche.js', 'Suche.schliessen'], ['src/bausteine.js', 'hilfeSchliessen'], ['src/faelle.js', 'Faelle.zuruecksetzen']].forEach(([d, x]) => {
      if (fs.existsSync(path.join(ROOT, d))) check('blaetterZu kennt die Überlagerung aus ' + d, f.includes(x));
    });
    check('Sperre schließt die Blätter', /function vgSperrenJetzt\(\) \{[^}]*blaetterZu\(\)/.test(src));
    check('Ansicht für Ratsuchende schließt die Blätter', /function rsSetzen\(an\) \{[\s\S]{0,400}blaetterZu\(\)/.test(src));
    // Davor nur das Merken, ob gerade eingelesen wird (Hinweis „Einlesen abgebrochen“; blaetterZu setzt den Kontoauszug zurück)
    check('Vorgangswechsel/neu/löschen (einleseResteLeeren) schließt die Blätter', /function einleseResteLeeren\(\) \{\s*(?:\/\/[^\n]*\n\s*)*(?:var laeuft = [^\n]*\n\s*)?blaetterZu\(\)/.test(src));
    check('Module bekommen den Vorgang (ctx.vorgang)', (src.match(/vorgang: function \(\) \{ return tresor/g) || []).length >= 2);
  }

  console.log(fehler ? 'blaetter-vorgang: ' + fehler + ' von ' + n + ' Prüfungen FEHLGESCHLAGEN' : 'blaetter-vorgang: alle ' + n + ' Prüfungen bestanden');
  process.exit(fehler ? 1 : 0);
})().catch((e) => { console.log('FEHLER [blaetter-vorgang] Absturz ' + (e && e.stack)); process.exit(1); });
