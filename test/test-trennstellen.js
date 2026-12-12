// Weiche Trennstellen für deutsche Überschriften (tools/trennstellen.js → src/trennung.js; Prüfbibliothek 12.12.2026, 320 px)
// Marke [trennstellen]: Funde der Prüfbibliothek getrennt, bekannte Fehlzerlegungen nie, gebaute Apps tragen die Tabelle.
'use strict';
const fs = require('fs');
const path = require('path');
const T = require('../tools/trennstellen.js');
let fehler = 0;
const check = (name, ok, info) => { console.log((ok ? 'ok   ' : 'FAIL ') + '[trennstellen] ' + name + (ok ? '' : ' -> ' + (info || ''))); if (!ok) fehler++; };

// Funde der Prüfbibliothek (de-320) und frühere Einzelfälle: mindestens diese Trennstellen
const SOLL = {
  Grundsicherungsgeld: 'Grund·sicherungs·geld',
  Wohnberechtigungsschein: 'Wohn·berechtigungs·schein',
  Vollstreckungsbescheid: 'Voll·streckungs·bescheid',
  Schwerbehindertenausweis: 'Schwer·be·hinderten·ausweis',
  Antragsformular: 'Antrags·formular',
  Wohngeldstelle: 'Wohn·geld·stelle',
  Nebenkostenabrechnung: 'Neben·kosten·abrechnung',
  Entlastungsbetrag: 'Entlastungs·betrag',
  Pflegehilfsmittel: 'Pflege·hilfs·mittel'
};
Object.entries(SOLL).forEach(([w, soll]) => check(w + ' → ' + soll, T.trennen(w, '·') === soll, T.trennen(w, '·')));

// Fehlzerlegungen aus der Entwicklung (Wörterbuch kennt beide Teile, Trennung wäre falsch): diese Stellen nie
const NIE = [['Lohnsteuer', 'Lohnst·euer'], ['Einkommensteuer', 'Einkommens·teuer'], ['Alleinerziehende', 'Alleiner·ziehende'], ['Übernachtungen', 'Übern·achtungen'],
  ['Zusammenleben', 'Zus·ammen'], ['Umstandskleidung', 'Ums·tands'], ['Arbeitsamt', 'Arbeit·samt'], ['Versorgungsamt', 'Versorgung·samt'], ['Früherkennung', 'Früher·kennung'],
  ['Texterkennung', 'Texter·kennung'], ['Studierendenwerk', 'Studier·enden'], ['allgemeinbildende', 'bild·ende'], ['Kompressionsstrümpfe', 'Kompress·ions'],
  ['Pfändungstabelle', 'tab·elle'], ['unterschrieben', 'schri·eben'], ['Instandhaltung', 'Ins·tand'], ['Berufsausbildung', 'Beruf·saus'], ['Sachstandsanfrage', 'Sachs·tands'],
  // Opus-Prüfung PR #343: „Verb“ und „Bean“ (über Fugen-n aus „Bea“) sind keine Wortteile
  ['Verbraucher', 'Verb·raucher'], ['Verbraucherzentrale', 'Verb·raucher'], ['Verbraucherzentralen', 'Verb·raucher'], ['Verbraucherschützer', 'Verb·raucher'],
  ['Stromverbrauch', 'verb·rauch'], ['Beantragen', 'Bean·tragen'], ['beantragen', 'bean·tragen'], ['beanstanden', 'bean·standen'], ['Krankentransport', 'Kran·kentransport']];
NIE.forEach(([w, falsch]) => { const r = T.trennen(w, '·'); check(w + ' nie „' + falsch + '“', !r.includes(falsch), r); });

// Mindestens 3 Buchstaben vor und nach jeder Stelle; Wörter unter MIN bleiben unverändert
check('kurze Wörter unverändert', T.stellen('Wohngeld').length === 0 && T.stellen('Krankengeld'.slice(0, 9)).length === 0);
['Grundsicherungsgeld', 'Arbeitsunfähigkeitsbescheinigung', 'Mietschuldenfreiheitsbescheinigung'].forEach((w) => check(w + ': Stellen mit 3 Buchstaben Abstand zum Rand', T.stellen(w).every((p) => p >= 3 && w.length - p >= 3), T.stellen(w).join(',')));

// Gebaute Apps (alle drei Fassungen): Tabelle eingesetzt, Beobachter gestartet, Titel-Stile ohne hyphens: none
const DIST = path.join(__dirname, '..', 'dist');
['sozialleistungslotse.html', 'solo-start.html', 'solo-pflege.html'].forEach((f) => {
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { if (f === 'sozialleistungslotse.html') check(f + ' gebaut', false, 'npm run build:web'); else console.log('-    [trennstellen] ' + f + ' nicht gebaut: übersprungen (test/test-trennung-browser.js prüft alle drei)'); return; }
  const h = fs.readFileSync(p, 'utf8');
  check(f + ': Trennstellen-Tabelle mit Grund·sicherungs·geld', h.includes('Grund·sicherungs·geld') && !h.includes("/*TRENNSTELLEN*/''"));
  check(f + ': Trennung.init beim Start', h.includes('window.Trennung.init(document.body)'));
  check(f + ': Überschriften nicht hyphens: none (schaltet &shy; ab)', !/h1, h2, h3, h4, legend, summary[^{]*\{ hyphens: none/.test(h));
});

console.log(fehler ? '\n' + fehler + ' Fehler' : '\nAlle Prüfungen bestanden');
process.exit(fehler ? 1 : 0);
