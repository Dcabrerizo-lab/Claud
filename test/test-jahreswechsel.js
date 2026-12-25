// Jahreswechsel: Die Rechenregeln gelten für 2026. Am 31.12.2026 darf kein Hinweis kommen, ab dem 1.1.2027 muss
// deutlich darauf hingewiesen werden (bis die Regeln aktualisiert sind). Die App muss dabei weiter fehlerfrei rechnen,
// auch Altersgrenzen (Rentenalter) müssen sich mit dem Datum richtig verschieben.
'use strict';
const { JSDOM } = require('jsdom');
const fs = require('fs');
const KARTEN = require('./karten.js');
const Rules = require('../src/rules.js');
const html = fs.readFileSync(__dirname + '/../dist/sozialleistungslotse.html', 'utf8');

let n = 0, fails = 0;
const ck = (name, c, x) => { n++; if (!c) { fails++; console.log('FAIL', name, x === undefined ? '' : x); } };

function seite(iso, vorbelegt) {
  const errors = [];
  const store = Object.assign({}, vorbelegt || {});
  const dom = new JSDOM('<!doctype html><html><head><meta charset="utf-8"></head><body>' + html + '</body></html>', {
    runScripts: 'dangerously', pretendToBeVisual: true,
    beforeParse(w) {
      const echt = w.Date, fest = new echt(iso).getTime();
      class Fest extends echt { constructor(...a) { super(...(a.length ? a : [fest])); } static now() { return fest; } }
      w.Date = Fest;
      w.addEventListener('error', (e) => errors.push(String(e.error || e.message)));
      w.HTMLElement.prototype.scrollIntoView = function () {}; w.scrollTo = function () {};
      Object.defineProperty(w.navigator, 'languages', { value: ['de-DE', 'de'], configurable: true });
      Object.defineProperty(w, 'localStorage', { value: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } }, configurable: true });
    }
  });
  return { d: dom.window.document, errors, schliessen: () => dom.window.close() };
}

const vor = seite('2026-12-31T22:00:00');
ck('31.12.2026: kein Hinweis auf veraltete Regeln', vor.d.getElementById('altNotice').hidden === true);
ck('31.12.2026: App startet ohne Skriptfehler', vor.d.getElementById('cards').innerHTML === '' && vor.errors.length === 0, vor.errors.join('; '));
vor.schliessen(); // JSDOM-Fenster freigeben (sonst wächst der Speicher bei vielen Seiten auf mehrere GB)

const nach = seite('2027-01-01T08:00:00');
const alt = nach.d.getElementById('altNotice');
ck('1.1.2027: deutlicher Hinweis auf veraltete Regeln, neutral (nur ein Teil eingearbeitet, Beträge bei der Stelle prüfen, keine Einzelwerte)', alt.hidden === false && /2026/.test(alt.textContent) && /nur ein Teil/.test(alt.textContent) && /zuständigen Stelle/.test(alt.textContent) && !/633|Minijob/.test(alt.textContent), alt.textContent);
ck('1.1.2027: App startet weiter ohne Skriptfehler', nach.d.getElementById('cards').innerHTML === '' && nach.errors.length === 0, nach.errors.join('; '));
// Rundfunkbeitrag: eigene Karte oder Zeile bei der Hauptleistung, nie beides und nie keins ([rf-koppeln], wie test/dom-test.js)
const alleKarten = (d) => { const eigen = !!d.getElementById('c-rundfunk'), zeile = !!d.querySelector('#cards .karte-rf'); return eigen !== zeile && d.querySelectorAll('#cards .card:not(.startcard)').length + (zeile ? 1 : 0) === KARTEN.length; };
// Eingabe nach dem Jahreswechsel: Karten erscheinen, keine Fehler
const kinder = nach.d.querySelector('[data-step="kids"][data-d="1"]');
if (kinder) kinder.click();
ck('1.1.2027: nach einer Eingabe alle Karten, keine Skriptfehler', alleKarten(nach.d) && nach.errors.length === 0, nach.d.querySelectorAll('#cards .card').length + ' ' + nach.errors.join('; '));
nach.schliessen();

const spaet = seite('2029-06-15T12:00:00');
ck('2029: Hinweis bleibt, App läuft', spaet.d.getElementById('altNotice').hidden === false && spaet.errors.length === 0, spaet.errors.join('; '));
spaet.schliessen();

// Rentenalter verschiebt sich mit dem Datum: Jahrgang 1960 (Regelaltersgrenze 66 J. 4 M.) erreicht es je nach Geburtsmonat
// zwischen Mai 2026 und April 2027: vorher nein, dazwischen möglich (mit Hinweis), danach wahrscheinlich
// Mit zwei Wegen gerechnet: Wohngeld nimmt den Anspruch auf Grundsicherung im Alter nicht (BSG 23.03.2021, B 8 SO 2/20 R), die Karte bleibt „wahrscheinlich“
const gsa = (heute) => Rules.evaluate({ adults: 1, kids: 0, young: 0, art1: 'rente', brutto: 700, netto: 700, miete: 450, vermoegen: 0, gebJahr: 1960, heute, bezug: {} }).results.find((x) => x.id === 'gsa');
ck('Jahrgang 1960: Anfang 2026 noch nicht im Rentenalter', gsa(2026.2).level === 'nein');
ck('Jahrgang 1960: Mitte 2026 je nach Geburtsmonat (möglich, mit Hinweis)', gsa(2026.5).level === 'vielleicht' && gsa(2026.5).tx.some((t) => t[0] === 'gsa.grenz'));
ck('Jahrgang 1960: Mitte 2027 sicher im Rentenalter', gsa(2027.5).level === 'ja');

// Ganze Ergebnisseiten nach dem Jahreswechsel in allen 13 Sprachen: keine Skriptfehler, keine kaputten Texte
// (undefined, NaN, offene Platzhalter, fehlende Übersetzungsschlüssel), und die 2027-Werte stehen wirklich auf den Karten.
const SPRACHEN = fs.readdirSync(__dirname + '/../src/lang').filter((f) => f.endsWith('.json')).map((f) => f.replace('.json', ''));
const leer = { adults: 1, kids: 0, kidsU6: 0, kids14: 0, young: 0, ek1Art: '', ek1Brutto: '', ek1Netto: '', ek2Art: '', ek2Brutto: '', ek2Netto: '', unterhalt: '', kindEink: '', baby: '', aufenthalt: '', miete: '', mietstufe: '', plz: '', vermoegen: '', gebJahr: '', pflegegrad: '', gdb: '', bezug: {} };
const HH = {
  allein620: { kids: 1, kidsU6: 1, ek1Art: 'lohn', ek1Brutto: '620', ek1Netto: '620', miete: '600', plz: '90402', vermoegen: '0', baby: 'bald' , kindKrank: true },
  paar: { adults: 2, kids: 2, kidsU6: 1, ek1Art: 'lohn', ek1Brutto: '2400', ek1Netto: '1750', ek2Art: 'lohn', ek2Brutto: '500', ek2Netto: '500', miete: '850', plz: '10115', vermoegen: '2000' },
  rente: { ek1Art: 'rente', ek1Brutto: '900', ek1Netto: '820', miete: '480', plz: '01067', vermoegen: '3000', gebJahr: '1958', pflegegrad: '2', gdb: '80' },
  alg: { kids: 1, ek1Art: 'alg', ek1Netto: '1100', miete: '700', plz: '50667', vermoegen: '0', baby: 'da' },
};
const kaputt = /undefined|NaN|\[object|\{[a-zA-Z0-9]+\}|\b[a-z]{2,}\.[a-zA-Z0-9]+\.[a-zA-Z0-9.]+\b/;
// Asynchron mit kurzer Pause nach jeder Seite: jsdom nutzt WeakRefs, deren Ziele bis zum Ende des laufenden
// (synchronen) Durchlaufs festgehalten werden. Ohne Pause blieben alle ~100 geschlossenen Fenster im Speicher (fast 5 GB).
(async () => {
for (const iso of ['2026-12-31T22:00:00', '2027-01-01T08:00:00']) {
  for (const lang of SPRACHEN) {
    for (const [name, hh] of Object.entries(HH)) {
      const st = { 'lotse-lang': lang, 'lotse.ack': '1', 'lotse.state': JSON.stringify({ s: Object.assign({}, leer, hh), p: {}, e: true }) };
      const pg = seite(iso, st);
      await new Promise((r) => setTimeout(r, 0)); // Startsprache gilt, sobald die Seite fertig gelesen ist (src/sprachladen.js)
      const txt = pg.d.getElementById('cards').textContent;
      const m = txt.replace(/\b[a-z0-9-]+(\.[a-z0-9-]+)*\.(de|eu|org|com|net)\b/g, '').match(kaputt); // Internetadressen (servicesuche.bund.de) sind keine Rohschlüssel
      ck(`${iso.slice(0, 10)} ${lang} ${name}: Karten ohne Skriptfehler und ohne kaputte Texte`, pg.errors.length === 0 && alleKarten(pg.d) && !m, (pg.errors.join('; ') || '') + (m ? ' Text: …' + txt.slice(Math.max(0, m.index - 60), m.index + 60) + '…' : ''));
      if (lang === 'de' && name === 'allein620') {
        const kkg = pg.d.getElementById('c-kkg'), k = kkg ? kkg.textContent : '';
        if (iso.startsWith('2026')) ck('31.12.2026: 620 € Lohn ist kein Minijob, Kinderkrankengeld möglich mit 30 Tagen (alleinerziehend)', /Möglich/.test(k) && /30 Arbeitstage/.test(k) && /höchstens 70/.test(k), k.slice(0, 200));
        else ck('1.1.2027: 620 € Lohn ist jetzt Minijob (Grenze 633 €), kein Kinderkrankengeld', /Unwahrscheinlich/.test(k) && /Minijob/.test(k) && !/Arbeitstage/.test(k), k.slice(0, 200));
      }
      pg.schliessen();
      await new Promise((r) => setImmediate(r));
    }
  }
}

console.log(fails ? '\n' + fails + ' von ' + n + ' FEHLGESCHLAGEN' : 'Jahreswechsel-Test bestanden: ' + n + ' Prüfungen');
process.exit(fails ? 1 : 0);
})();
