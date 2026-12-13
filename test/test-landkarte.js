// Landkarte aller Funktionen und Abläufe (tools/landkarte.js, Vorgabe David 13.12.2026, Qualitätstor Punkt 1), Marke [landkarte]:
//  - Werkzeug läuft für alle drei Fassungen, Landkarte nicht leer (Ansichten, Startkacheln, Bedienelemente, Briefarten, Karten, Erweiterungen)
//  - docs/ABLAEUFE.md: jede Zeile mit Nr, Schritten, Rollen und Fassungen, Spalte „Test“ verständlich; der Prüfer erkennt Fehler
//  - Bericht (Markdown + JSON) wird erzeugt (in ein Temp-Verzeichnis, das Repo bleibt unverändert)
//  - Abdeckung: wird nur gemeldet; rot erst unter LK.SCHWELLE (tools/landkarte.js, zurzeit 0, für das Qualitätstor auf 100 stellen)
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const LK = require('../tools/landkarte.js');

let n = 0, fails = 0;
const ck = (name, c, x) => { n++; if (!c) { fails++; console.log('FAIL [landkarte] ' + name + (x === undefined ? '' : ' -> ' + JSON.stringify(x).slice(0, 400))); } };

const r = LK.erstelle();
const F = r.funktionen;
ck('Landkarte nicht leer (über 200 Funktionen)', F.length > 200, F.length);
['Ansicht', 'Unterseite', 'Startkachel', 'Bedienelement', 'Bedienelement (dynamisch)', 'Briefart', 'Leistung (Karte)', 'Brief-Erweiterung'].forEach((a) => ck('Art „' + a + '“ gefunden', F.some((f) => f.art === a)));
LK.FASSUNG_IDS.forEach((fa) => {
  const x = r.fassungen[fa];
  ck(fa + ': Funktionen gezählt', x.funktionen.gesamt > 100, x.funktionen);
  ck(fa + ': Abläufe gezählt', x.ablaeufe.gesamt > 0, x.ablaeufe);
  ck(fa + ': Prozent zwischen 0 und 100', x.funktionen.prozent >= 0 && x.funktionen.prozent <= 100 && x.ablaeufe.prozent >= 0 && x.ablaeufe.prozent <= 100);
});
const hat = (s, fa) => F.some((f) => f.schluessel === s && f.fassungen.includes(fa));
ck('Startkachel goBriefe in allen Fassungen gezählt (Start, Voll)', hat('kachel:goBriefe', 'start') && hat('kachel:goBriefe', 'voll'));
ck('Start-Version: Geld und Schulden ausgeblendet (zählt nicht)', !hat('kachel:goGeld', 'start') && hat('kachel:goGeld', 'voll') && !hat('ansicht:schulden', 'start'));
ck('Pflege & Rente: eigene Ansicht „sen“ und Briefart Rentenversicherung, nicht in SoLo', hat('ansicht:sen', 'pflege') && !hat('ansicht:sen', 'voll') && hat('brief:rv', 'pflege') && !hat('brief:rv', 'voll'));
ck('Pflege & Rente: Karte Kinderzuschlag ausgeblendet', !hat('karte:kiz', 'pflege') && hat('karte:kiz', 'voll'));
ck('dynamische Bedienelemente aus src/*.js (z. B. Vorgänge, Fristen)', F.some((f) => f.art === 'Bedienelement (dynamisch)' && /^src\//.test(f.quelle)));

// Abdeckung: Tests, die laufen; eigene Dateien zählen nicht
const lauf = LK.laufendeTests();
ck('laufende Tests gefunden (Listen, npm-Skripte, Workflows, Prüfbibliothek)', lauf.length > 100 && lauf.includes('test/test.js') && lauf.includes('test/e2e-rundgang.js') && lauf.some((f) => f.startsWith('test/pruefbibliothek/')), lauf.length);
ck('Werkzeug, sein Test und test/karten.js zählen nicht als Test', !lauf.includes('tools/landkarte.js') && !lauf.includes('test/test-landkarte.js') && !lauf.includes('test/karten.js'));
ck('jede getestete Funktion nennt ihre Testdateien', F.filter((f) => f.getestet).every((f) => f.tests.length && f.tests.every((t) => lauf.includes(t))));

// Abläufe
ck('docs/ABLAEUFE.md ohne Fehler', r.ablaufFehler.length === 0, r.ablaufFehler);
ck('mindestens 20 Abläufe', r.ablaeufe.length >= 20, r.ablaeufe.length);
r.ablaeufe.forEach((a) => ck(a.id + ': Rollen und Fassungen', a.rollen.length > 0 && a.fassungen.length > 0 && a.rollen.every((x) => LK.ROLLEN.includes(x)) && a.fassungen.every((x) => LK.FASSUNG_IDS.includes(x))));
['privat', 'berater', 'weitergabe'].forEach((ro) => ck('Rolle „' + ro + '“ kommt vor', r.ablaeufe.some((a) => a.rollen.includes(ro))));
ck('Ablauf mit vorhandener Marke [wg-rueckweg] ist abgedeckt', r.ablaeufe.some((a) => a.tests.some((t) => t.ziel === '[wg-rueckweg]') && a.abgedeckt.voll));
const kaputt = LK.pruefeAblaeufe(LK.ladeAblaeufe('| Nr | Ablauf | Schritte | Rollen | Fassungen | Test |\n|---|---|---|---|---|---|\n| A1 | x | ohne Pfeil | chef | mars | irgendwas |\n| A02 | Gut | a → b | privat | voll | test/x.js (pflege) |\n'));
ck('Prüfer erkennt falsche Nr, fehlende Schritte, unbekannte Rolle/Fassung, unverständlichen Test, fremde Fassung', ['Nr muss', 'Schritte fehlen', 'Rollen', 'Fassungen', 'unverständlich', 'nennt eine Fassung'].every((w) => kaputt.some((k) => k.includes(w))), kaputt);

// Bericht
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'landkarte-'));
const md = LK.markdown(r), js = LK.jsonAus(r);
fs.writeFileSync(path.join(tmp, 'LANDKARTE.md'), md);
ck('Bericht: Kurz-Tabelle, Bereiche, Lücken, Abläufe, Liste ohne Test', ['## Kurz', '## Je Bereich und Fassung', '## Die größten Lücken', '## Abläufe', '## Funktionen ohne Test'].every((h) => md.includes(h)));
ck('JSON: Fassungen, Abläufe, Funktionen', js.fassungen.voll && js.ablaeufe.length === r.ablaeufe.length && js.funktionen.length === F.length);
const k = LK.kurzwerte(r);
ck('Kurzwerte für den Wochenbericht', typeof k.funktionen === 'number' && typeof k.ablaeufe === 'number');
ck('Ampel: 100 grün, unter Schwelle rot, sonst gelb', LK.ampel(100, 100) === 'gruen' && LK.ampel(99, 100) === 'rot' && LK.ampel(50, 0) === 'gelb');
fs.rmSync(tmp, { recursive: true, force: true });

// Schwelle (zurzeit nur melden)
LK.FASSUNG_IDS.forEach((fa) => {
  const x = r.fassungen[fa];
  ck(fa + ': Abdeckung Funktionen mindestens ' + LK.SCHWELLE + ' %', x.funktionen.prozent >= LK.SCHWELLE, x.funktionen.prozent);
  ck(fa + ': Abdeckung Abläufe mindestens ' + LK.SCHWELLE + ' %', x.ablaeufe.prozent >= LK.SCHWELLE, x.ablaeufe.prozent);
});
const meld = LK.FASSUNG_IDS.map((fa) => r.fassungen[fa].name + ' ' + r.fassungen[fa].funktionen.prozent + ' % / ' + r.fassungen[fa].ablaeufe.prozent + ' %').join(', ');
console.log(fails ? '\n' + fails + ' von ' + n + ' FEHLGESCHLAGEN' : '[landkarte] in Ordnung (' + n + ' Prüfungen). Abdeckung Funktionen / Abläufe: ' + meld + ' (Schwelle ' + LK.SCHWELLE + ' %, Ziel 100 %)');
process.exit(fails ? 1 : 0);
