// Landkarte aller Funktionen und Abläufe (tools/landkarte.js, Vorgabe David 13.12.2026, Qualitätstor Punkt 1), Marke [landkarte]:
//  - Werkzeug läuft für alle drei Fassungen, Landkarte nicht leer (Ansichten, Startkacheln, Bedienelemente, Briefarten, Karten, Erweiterungen)
//  - docs/ABLAEUFE.md: jede Zeile mit Nr, Schritten, Rollen und Fassungen, Spalte „Test“ verständlich; der Prüfer erkennt Fehler
//  - Bericht (Markdown + JSON) wird erzeugt (in ein Temp-Verzeichnis, das Repo bleibt unverändert)
//  - Abdeckung: Pflicht (LK.SCHWELLE = 100, Qualitätstor Punkt 1) nur für die ausgelieferte Fassung (LK.AUSGELIEFERT = Start, „Eine App“,
//    David 13.12.2026); Voll und Pflege & Rente werden berechnet und als „nicht ausgeliefert“ gemeldet
//  - Ausnahmen: jede mit Grund, Schlüssel vorhanden, nicht schon getestet (sonst überflüssig), zusammen höchstens LK.AUSNAHMEN_MAX %
//  - Fassungs-Schalter: Testdatei mit „start“-Argument (FASSUNG_START) zählt für Start nur, wenn sie wirklich mit „start“ läuft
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
ck('JSON: Fassungen, Abläufe, Funktionen, Ausnahmen mit Grund, ausgelieferte Fassung', js.fassungen.voll && js.ablaeufe.length === r.ablaeufe.length && js.funktionen.length === F.length &&
  Array.isArray(js.ausnahmen) && js.ausnahmen.every((a) => a.schluessel && a.grund) && JSON.stringify(js.ausgeliefert) === JSON.stringify(LK.AUSGELIEFERT));
ck('Bericht: Fassungen als „ausgeliefert“ / „nicht ausgeliefert“ gekennzeichnet, Abschnitt Ausnahmen', md.includes('ja (Pflicht)') && md.includes('nicht ausgeliefert') && md.includes('## Ausnahmen'));
const k = LK.kurzwerte(r);
ck('Kurzwerte für den Wochenbericht', typeof k.funktionen === 'number' && typeof k.ablaeufe === 'number');
ck('Ampel: 100 grün, unter Schwelle rot, sonst gelb', LK.ampel(100, 100) === 'gruen' && LK.ampel(99, 100) === 'rot' && LK.ampel(50, 0) === 'gelb');
fs.rmSync(tmp, { recursive: true, force: true });

// Ausgelieferte Fassung: nur Start (Entscheidung David 13.12.2026); Voll und Pflege nicht ausgeliefert, aber weiter berechnet
ck('ausgeliefert ist genau die Start-Version', JSON.stringify(LK.AUSGELIEFERT) === '["start"]' && r.fassungen.start.ausgeliefert === true && r.fassungen.voll.ausgeliefert === false && r.fassungen.pflege.ausgeliefert === false);
ck('Kurzwerte (Wochenbericht) nur aus der ausgelieferten Fassung', k.funktionen === r.fassungen.start.funktionen.prozent && k.ablaeufe === r.fassungen.start.ablaeufe.prozent, k);

// Ausnahmen: begründet, vorhanden, nicht überflüssig, wenige
const pflichtGesamt = LK.AUSGELIEFERT.reduce((n, fa) => n + r.fassungen[fa].funktionen.gesamt + r.fassungen[fa].funktionen.ausnahmen, 0);
r.ausnahmen.forEach((a) => {
  ck('Ausnahme ' + a.schluessel + ': Grund mit mindestens 40 Zeichen', typeof a.grund === 'string' && a.grund.trim().length >= 40, a.grund);
  ck('Ausnahme ' + a.schluessel + ': gibt es in der Landkarte (keine veraltete Ausnahme)', a.gefunden, a);
  ck('Ausnahme ' + a.schluessel + ': nicht überflüssig (hat noch keinen Test; sonst Ausnahme streichen)', !a.getestet, a);
});
const anteil = 100 * r.ausnahmen.filter((a) => a.fassungen.some((fa) => LK.AUSGELIEFERT.includes(fa))).length / Math.max(1, pflichtGesamt);
ck('Ausnahmen höchstens ' + LK.AUSNAHMEN_MAX + ' % der Pflicht-Funktionen', anteil <= LK.AUSNAHMEN_MAX, anteil.toFixed(2) + ' %');
ck('Ausnahmen zählen nicht mit (weder gesamt noch getestet)', F.filter((f) => f.ausnahme && f.fassungen.includes('start')).length === r.fassungen.start.funktionen.ausnahmen);

// Fassungs-Schalter: Datei mit FASSUNG_START zählt für Start nur, wenn sie mit „start“ läuft
const SL = LK.startLaeufe();
ck('Start-Läufe gefunden (Testliste mit „start“, SOLO_DATEI=… in npm-Skripten)', SL.has('test/test-suche.js') && SL.has('test/e2e-klein.js') && SL.has('test/app-test.js'), [...SL]);
{
  const K0 = { texte: new Map([['test/a.js', 'const FASSUNG_START = 1; // [marke-a]'], ['test/b.js', 'ohne Schalter']]), dateien: ['test/a.js', 'test/b.js'] };
  const abl0 = LK.ladeAblaeufe('| Nr | Ablauf | Schritte | Rollen | Fassungen | Test |\n|---|---|---|---|---|---|\n| A01 | Probe | a → b | privat | start, voll | test/a.js |\n| A02 | Probe | a → b | privat | start | test/b.js |\n');
  const ohne = LK.ablaufAbdeckung(abl0, K0, new Set()), mit = LK.ablaufAbdeckung(abl0, K0, new Set(['test/a.js']));
  ck('Fassungs-Schalter: ohne Start-Lauf für Start nicht abgedeckt (Voll schon), mit Start-Lauf abgedeckt; Datei ohne Schalter zählt', !ohne[0].abgedeckt.start && ohne[0].abgedeckt.voll && mit[0].abgedeckt.start && ohne[1].abgedeckt.start, [ohne[0].abgedeckt, mit[0].abgedeckt, ohne[1].abgedeckt]);
}
ck('A27 Store-App ohne Netz: auch für Start (Store-App ist SoLo Start)', r.ablaeufe.some((a) => a.id === 'A27' && a.fassungen.includes('start') && a.abgedeckt.start));
ck('Bereich nach Funktion: Geld-Teile in src/app.js (spRender, pfRender) in Start ausgeblendet', !hat('id:gs-klient-wechseln', 'start') && hat('id:gs-klient-wechseln', 'voll') && !hat('id:pfKiz', 'start'));

// Schwelle: Pflicht nur für die ausgelieferte Fassung
ck('Schwelle für das Qualitätstor: 100 %', LK.SCHWELLE === 100);
LK.AUSGELIEFERT.forEach((fa) => {
  const x = r.fassungen[fa];
  ck(fa + ': Abdeckung Funktionen mindestens ' + LK.SCHWELLE + ' %', x.funktionen.prozent >= LK.SCHWELLE, F.filter((f) => f.fassungen.includes(fa) && !f.getestet && !f.ausnahme).map((f) => f.schluessel));
  ck(fa + ': Abdeckung Abläufe mindestens ' + LK.SCHWELLE + ' %', x.ablaeufe.prozent >= LK.SCHWELLE, r.ablaeufe.filter((a) => a.fassungen.includes(fa) && !a.abgedeckt[fa]).map((a) => a.id));
});
const meld = LK.FASSUNG_IDS.map((fa) => r.fassungen[fa].name + ' ' + r.fassungen[fa].funktionen.prozent + ' % / ' + r.fassungen[fa].ablaeufe.prozent + ' %').join(', ');
console.log(fails ? '\n' + fails + ' von ' + n + ' FEHLGESCHLAGEN' : '[landkarte] in Ordnung (' + n + ' Prüfungen). Abdeckung Funktionen / Abläufe: ' + meld + ' (Pflicht ' + LK.SCHWELLE + ' % für ' + LK.AUSGELIEFERT.join(', ') + '; ' + r.ausnahmen.length + ' Ausnahmen)');
process.exit(fails ? 1 : 0);
