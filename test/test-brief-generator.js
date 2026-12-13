// Großer Testsatz „Brief prüfen → Foto“ ohne echte Daten (tools/brief-generator.js, Auftrag Fotoerkennung 07.12.2026) und Zeilen nach Lage
// (BriefLesen.zeilenNachLage). Grundsatz (David): lieber leer als falsch. Darum muss jeder gelesene Wert stimmen (falsch = 0), auch bei
// weiteren Zufalls-Seeds; die Quote gelesener Einzelwerte darf nicht unter den Stand vom 07.12.2026 fallen.
// Kennzahlen je Feld und Briefart: node tools/brief-generator.js (Bericht), Stand in docs/PRUEFUNGEN.md („Großer Testsatz“).
'use strict';
const L = require('../erweiterungen/brief-lesen.js');
const G = require('../tools/brief-generator.js');

let n = 0, f = 0;
const ok = (name, c, info) => { n++; if (!c) { f++; console.log('FEHLER', name, info !== undefined ? JSON.stringify(info).slice(0, 600) : ''); } };

// ---------- Teil 1: zeilenNachLage ----------
// Stück mit Mittelpunkt-Grundlinie (x1, y) bis x2, Höhe h, gedreht um w (Grad) um (cx, cy)
function stueck(t, x1, x2, y, h, w, cx, cy) {
  const r = (w || 0) * Math.PI / 180, c = Math.cos(r), s = Math.sin(r), dx = cx || 0, dy = cy || 0;
  const p = [[x1, y - h / 2], [x2, y - h / 2], [x2, y + h / 2], [x1, y + h / 2]].flatMap(([x, yy]) => [dx + (x - dx) * c - (yy - dy) * s, dy + (x - dx) * s + (yy - dy) * c]);
  return { t, p };
}
const TAB = (w) => [
  stueck('Sehr geehrte Frau Beispiel, auf Ihren Antrag erhalten Sie Leistungen der Grundsicherung.', 100, 1000, 100, 24, w, 600, 400),
  stueck('Regelsatz (Regelbedarfsstufe 1)', 100, 480, 160, 24, w, 600, 400), stueck('Grundmiete', 100, 240, 200, 24, w, 600, 400),
  stueck('Gesamtbedarf', 100, 260, 240, 24, w, 600, 400), stueck('563,00', 900, 990, 162, 24, w, 600, 400), stueck('EUR', 1000, 1050, 160, 24, w, 600, 400),
  stueck('380,00', 900, 990, 198, 24, w, 600, 400), stueck('EUR', 1000, 1050, 200, 24, w, 600, 400), stueck('1.083,00 EUR', 870, 1050, 243, 24, w, 600, 400),
  stueck('Der Betrag wird monatlich im Voraus auf Ihr Konto überwiesen, bitte prüfen Sie den Bescheid.', 100, 1040, 300, 24, w, 600, 400)
];
const SOLL_TAB = ['Sehr geehrte Frau Beispiel, auf Ihren Antrag erhalten Sie Leistungen der Grundsicherung.', 'Regelsatz (Regelbedarfsstufe 1) 563,00 EUR', 'Grundmiete 380,00 EUR', 'Gesamtbedarf 1.083,00 EUR', 'Der Betrag wird monatlich im Voraus auf Ihr Konto überwiesen, bitte prüfen Sie den Bescheid.'];
for (const w of [0, 3, -4, 90, -90, 180]) {
  const z = L.zeilenNachLage(TAB(w));
  ok('[foto-lage] Tabelle, Euro getrennt, gedreht um ' + w + '°: Bezeichnung und Betrag in einer Zeile', JSON.stringify(z) === JSON.stringify(SOLL_TAB), z);
}
// ML-Kit-Reihenfolge (erst alle Bezeichnungen, dann alle Beträge) ändert nichts
ok('[foto-lage] Reihenfolge der Stücke egal', JSON.stringify(L.zeilenNachLage(TAB(2).reverse())) === JSON.stringify(SOLL_TAB));
// Betrag genau zwischen zwei Zeilen: keiner Zeile zuordnen (eigene Zeile)
{
  const z = L.zeilenNachLage([stueck('Lange Zeile Fließtext oben, damit die Laufrichtung bekannt ist, und noch etwas mehr Text', 100, 1000, 100, 24),
    stueck('Grundmiete', 100, 240, 160, 24), stueck('Nebenkosten', 100, 250, 196, 24), stueck('Heizkosten', 100, 240, 232, 24),
    stueck('380,00', 900, 990, 160, 24), stueck('75,00', 900, 990, 214, 24), stueck('65,00', 900, 990, 232, 24)]);
  ok('[foto-lage] Betrag zwischen zwei Zeilen bleibt allein', z.includes('75,00') && z.includes('Grundmiete 380,00') && z.includes('Heizkosten 65,00') && z.includes('Nebenkosten'), z);
}
// Perspektive: Schräglage oben 0°, unten 2° (aus den langen Zeilen geschätzt); Beträge rechts liegen unten im Bild eine halbe Zeile tiefer
{
  const st = [];
  for (let i = 0; i < 12; i++) {
    const y = 100 + i * 40, w = 2 * i / 11;
    if (i % 3 === 0) st.push(stueck('Fließtext Zeile ' + i + ' mit vielen Wörtern, damit sie lang genug ist für die Schätzung', 100, 1000, y, 24, w, 100, y));
    else { st.push(stueck('Posten ' + i, 100, 230, y, 24, w, 100, y)); st.push(stueck(i + '0,00 EUR', 880, 1000, y, 24, w, 100, y)); }
  }
  const z = L.zeilenNachLage(st);
  ok('[foto-lage] Perspektive: jede Bezeichnung mit ihrem Betrag', [1, 2, 4, 5, 7, 8, 10, 11].every((i) => z.includes('Posten ' + i + ' ' + i + '0,00 EUR')), z);
}
ok('[foto-lage] Kästchen (box) statt Eckpunkte', JSON.stringify(L.zeilenNachLage([{ t: 'Zahlbetrag', box: [100, 100, 260, 124] }, { t: '340,82 €', box: [880, 102, 1000, 126] }])) === '["Zahlbetrag 340,82 €"]');
ok('[foto-lage] Stücke ohne Lage ans Ende, leere weg', JSON.stringify(L.zeilenNachLage([{ t: 'ohne' }, { t: '  ' }, { t: 'mit', box: [0, 0, 50, 20] }])) === '["mit","ohne"]');
ok('[foto-lage] leer', JSON.stringify(L.zeilenNachLage([])) === '[]' && JSON.stringify(L.zeilenNachLage(null)) === '[]');

// ---------- Teil 2: Regeln aus dem Testsatz (lies im Foto-Modus) ----------
const F = { foto: true };
ok('[foto-regel] Betrag in der eigenen Zeile, Folgezeile fremde Bezeichnung', L.lies('Familienkasse Musterstadt\nGesamtbetrag Kinderzuschlag 252,00 EUR\nDienstgebäude Öffnungszeiten', 'fk', F).felder['kz-b-kiz'] === 252);
ok('[foto-regel] Stichwort nur in der angehängten Folgezeile: aus der Nachbarzeile, beim Foto leer', L.lies('Stadt Musterstadt\nWohngeldbescheid\nIhr Antrag 214,00 EUR\nWohngeld monatlich', 'wg', F).felder['wg-b-wg'] == null);
ok('[foto-regel] Stelle nur einmal im Brief (Lesefehler möglich): beim Foto leer', L.lies('Landratsamt Teshausen\nSozialamt\nBescheid über Grundsicherung im Alter\nLandratsamt Testhausen', 'sa', F).felder['ga-stelle'] == null);
ok('[foto-regel] Stelle zweimal gleich: bleibt', L.lies('Landratsamt Testhausen\nSozialamt\nBescheid über Grundsicherung im Alter\nLandratsamt Testhausen, Kreisweg 3', 'sa', F).felder['ga-stelle'] === 'Landratsamt Testhausen');
// Betrag in der Zeile vor der Bezeichnung (Fototest M05): nur mit aufgehender Summe
const GSA = 'Stadt Musterstadt Amt für Soziales\nBescheid über Grundsicherung im Alter\nRegelsatz (Regelbedarfsstufe 1) 563,00\nGrundmiete 380,00\nNebenkosten 75,00\nHeizkosten 65,00\nKosten der Unterkunft und Heizung 520,00\nGesamtbedarf 1.083,00\n742,18\nAltersrente (Zahlbetrag)\n742,18\nEinzusetzendes Einkommen\n340,82\nZahlbetrag\nDer Betrag wird überwiesen.\nStadt Musterstadt';
const rG = L.lies(GSA, 'sa', F);
ok('[foto-regel] Betrag eine Zeile höher, Summe bestätigt: Einkommen und Zahlbetrag', rG.felder['ga-b-eink'] === 742.18 && rG.felder['ga-b-zahl'] === 340.82, rG.felder);
// Zwei Zuordnungen gehen beide auf: leer
const ZWEI = 'Stadt Musterstadt Amt für Soziales\nBescheid über Grundsicherung im Alter\nGesamtbedarf 1.000,00\n400,00\nEinzusetzendes Einkommen\n600,00\nZahlbetrag\n400,00\nStadt Musterstadt';
const rZ = L.lies(ZWEI, 'sa', F);
ok('[foto-regel] zwei mögliche Zuordnungen: Einkommen und Zahlbetrag leer', rZ.felder['ga-b-eink'] == null && rZ.felder['ga-b-zahl'] == null, rZ.felder);
// Summe geht mit keiner Zuordnung auf: leer
const rN = L.lies(GSA.replace('340,82\nZahlbetrag', '333,33\nZahlbetrag'), 'sa', F);
ok('[foto-regel] keine Zuordnung geht auf: leer', rN.felder['ga-b-eink'] == null && rN.felder['ga-b-zahl'] == null, rN.felder);
ok('[foto-regel] Datum eine Zeile über „Datum“', L.lies('Hausverwaltung Muster GmbH\nMax Beispiel 01.12.2026\nDatum\nBetriebskostenabrechnung 2025', 'vm', F).datum === '2026-12-01');
ok('[foto-regel] Datum über „Datum“, aber Antragsdatum: nicht', L.lies('Hausverwaltung Muster GmbH\nIhr Antrag vom 01.11.2026\nDatum\nText', 'vm', F).datum == null);
ok('[foto-regel] Komma verloren „1.52400 €“: kein Betrag', L.betraege('Summe 1.52400 €').length === 0, L.betraege('Summe 1.52400 €'));
ok('[foto-regel] „2.2O7,l5 EUR“ = 2.207,15', JSON.stringify(L.betraege('Monatliches Gesamteinkommen 2.2O7,l5 EUR')) === '[2207.15]', L.betraege('Monatliches Gesamteinkommen 2.2O7,l5 EUR'));
ok('[foto-regel] Klammer mit verlorenem Komma (12 x 22300 €): leer', L.lies('Hausverwaltung Muster\nBetriebskostenabrechnung\nGrundsteuer 100,00 €\nMüll 20,00 €\nWasser 30,00 €\nIhre Vorauszahlungen gesamt (12 x 22300 €)', 'vm', F).felder['nk-voraus'] == null);
const rFl = L.lies('Hausverwaltung Muster GmbH\nBetriebskostenabrechnung\nGesamtwohnfläche: 75000 m²\nIhre Wohnfläche: 72,00 m²', 'vm', F);
ok('[foto-regel] Fläche mit verlorenem Komma: leer und unsicher', rFl.felder['nk-gfl'] == null && rFl.unsicher.includes('nk-gfl') && rFl.felder['nk-wfl'] === 72, rFl);
const WG = 'Stadt Musterstadt Wohngeldstelle\nWohngeldbescheid\nBruttokaltmiete laut Mietbescheinigung 700,00 EUR\nHöchstbetrag nach § 12 WoGG 798,00 EUR\nZu bercksichtigende Miete 852,00 EUR\nStadt Musterstadt Wohngeldstelle';
ok('[foto-regel] Foto: Höchstbetrag ist nicht die Miete (Bezeichnung verlesen)', L.lies(WG, 'wg', F).felder['wg-b-miete'] == null && L.lies(WG, 'wg', F).unsicher.includes('wg-b-miete'));
ok('[foto-regel] Foto: „zu berücksichtigende Miete“ gilt', L.lies(WG.replace('bercksichtigende', 'berücksichtigende'), 'wg', F).felder['wg-b-miete'] === 852);
ok('[foto-regel] Lesefehler „Bruttokaltrmiete“', L.lies('Stadt Musterstadt Wohngeldstelle\nWohngeldbescheid\nBruttokaltrmiete laut Mietbescheinigung 640,00 EUR', 'wg', F).felder['wg-kalt'] === 640);
ok('[foto-regel] Monatseinkommen aus Nachbarzeile nur mit × 12 = Jahreseinkommen', L.lies('Stadt Musterstadt Wohngeldstelle\nWohngeldbescheid\nJahreseinkommen des Haushalts 22.200,00 EUR\n1.850,00 EUR\nMonatliches Gesamteinkommen\nStadtkasse Musterstadt Wohngeldstelle', 'wg', F).felder['wg-b-eink'] === 1850);
ok('[foto-regel] … sonst leer', L.lies('Stadt Musterstadt Wohngeldstelle\nWohngeldbescheid\nJahreseinkommen des Haushalts 22.200,00 EUR\n1.800,00 EUR\nMonatliches Gesamteinkommen\nStadtkasse', 'wg', F).felder['wg-b-eink'] == null);
ok('[foto-regel] Zahl der Haushaltsmitglieder in der Zeile davor', L.lies('Stadt Musterstadt Wohngeldstelle\nWohngeldbescheid\n3\nZahl der zu berűcksichtigenden Haushaltsmitglieder', 'wg', F).felder['wg-n'] === 3);
ok('[foto-regel] Aktenzeichen nicht aus der nächsten Zeile', L.lies('Stadt Musterstadt Wohngeldstelle\nAktenzeichen\nFrau Zimmer 1.31\nWohngeldbescheid', 'wg', F).felder['wg-az'] == null);
const JC = 'Jobcenter Musterstadt\nBescheid\nRegelbedarf 920,00\nKosten der Unterkunft und Heizung 600,00\nGesamtbedarf 1.520,00\nEinkommen aus Erwerbstätigkeit 300,00\nKinergeld 259,00\nzu berücksichtigendes Gesamteinkommen 559,00\nZahlbetrag 961,00\nJobcenter Musterstadt';
ok('[foto-regel] Kindergeld verlesen („Kinergeld“): Einkommen leer statt mit Kindergeld', L.lies(JC, 'jc', F).felder['bs-b-eink'] == null, L.lies(JC, 'jc', F).felder);
ok('[foto-regel] Kindergeld gelesen: Einkommen ohne Kindergeld', L.lies(JC.replace('Kinergeld', 'Kindergeld'), 'jc', F).felder['bs-b-eink'] === 300, L.lies(JC.replace('Kinergeld', 'Kindergeld'), 'jc', F).felder);
ok('[foto-regel] Zeile ohne Bezeichnung zwischen Bedarf und Einkommen: Einkommen leer', L.lies(JC.replace('Kinergeld 259,00', '259,00'), 'jc', F).felder['bs-b-eink'] == null);
ok('[foto-regel] Personenspalten, ein Betrag fehlt: leer', L.lies('Jobcenter Musterstadt\nBescheid\nRegelbedarf 1.012,00 506,00 506,00\nNebenkosten 49,50 49,50\nGrundmiete 500,00 250,00 250,00\nHeizkosten 100,00 50,00 50,00\nJobcenter Musterstadt', 'jc', F).felder['bs-miete'] == null);
ok('[foto-regel] Anhörung ohne gelesene Überschrift', L.vorschlag('Jobcenter Musterstadt\nSehr geehrte Frau Probe,\nEs ist beabsichtigt, die Entscheidung über die Bewilligung teilweise\naufzuheben und den Betrag zurückzufordern.\nÄußern Sie sich nicht, entscheide ich nach Aktenlage.').art === 'anh');
ok('[foto-regel] Frist: Satz läuft in die nächste Zeile', (L.fristFuer('Anhörung\nBevor ich entscheide, erhalten Sie Gelgenheit, sich bis zum 03.12.2026 zu den für die\nEntscheidung erheblichen Tatsachen zu äußern.', 'anh') || {}).frist === '03.12.2026');
ok('[foto-regel] Wohngeld: Satz umbrochen', L.lies('Stadt Musterstadt Wohngeldstelle\nWohngeldbescheid\naufgrund Ihres Antrags wird Ihnen nach dem Wohngeldgesetz (WoGG) Wohngeld in\nHöhe von 448,00 EUR monatlich bewilligt.', 'wg', F).felder['wg-b-wg'] === 448);
ok('[foto-regel] Wohngeld: kurze Tabellenzeile „Wohngeld in“ nicht', L.lies('Stadt Musterstadt Wohngeldstelle\nWohngeldbescheid\nWohngeld in\nHöhe von 448,00 EUR', 'wg', F).felder['wg-b-wg'] == null);

ok('[foto-regel] quer ohne Lage gelesen (Spalten als Zeilen): keine Tabellenwerte', (() => { const r = L.lies('Stadt Musterstadt Amt für Soziales\nBescheid über Grundsicherung im Alter\nHeizkosten Nebenkosten Grundmiete Regelsatz\nZahlbetrag 340,82\n563,00 380,00 75,00 65,00\n520,00 1.083,00 742,18\nStadt Musterstadt', 'sa', F); return r.felder['ga-b-zahl'] == null && r.verdreht; })());
ok('[foto-regel] Aktenzeichen ohne angehängte Spalte', L.lies('Stadt Musterstadt Wohngeldstelle\nAktenzeichen 50.2-WG-2026/55755 BIC MUSTDEXXXXX\nWohngeldbescheid\nStadt Musterstadt Wohngeldstelle', 'wg', F).felder['wg-az'] === '50.2-WG-2026/55755');
ok('[foto-regel] Aktenzeichen „Seite 1 von 1“: leer', L.lies('Stadt Musterstadt Wohngeldstelle\nAktenzeichen Seite 1 von 1\nWohngeldbescheid', 'wg', F).felder['wg-az'] == null);
ok('[foto-regel] Satztext zwischen Bezeichnung und Betrag: nicht ohne Prüfung', L.lies('Stadt Musterstadt Wohngeldstelle\nWohngeldbescheid\nBruttokaltmiete laut Mietbescheinigung Höhe von 87,00 EUR monatlich bewilligt.\nStadt Musterstadt Wohngeldstelle', 'wg', F).felder['wg-kalt'] == null);

// ---------- Teil 3: großer Testsatz ----------
const SEED = 20261207, ANZAHL = 208;
const briefe = G.erzeuge({ seed: SEED, anzahl: ANZAHL });
ok('Testsatz: ' + ANZAHL + ' Briefe, 13 Arten', briefe.length === ANZAHL && new Set(briefe.map((b) => b.typ)).size === 13);
ok('Testsatz: gleich bei gleichem Seed', JSON.stringify(G.erzeuge({ seed: SEED, anzahl: 3 })) === JSON.stringify(G.erzeuge({ seed: SEED, anzahl: 3 })));
const nach = G.auswerten(briefe, (st) => L.zeilenNachLage(st).join('\n'));
const vor = G.auswerten(briefe, (st) => G.pluginZeilen(st).join('\n'));
const q = (z) => z.ok / (z.ok + z.leer + z.falsch);
const falsche = nach.briefe.flatMap((b) => b.pruef.filter((p) => p.status === 'falsch').map((p) => b.nr + ' ' + b.typ + ' ' + p.name + ': ' + JSON.stringify(p.ist) + ' statt ' + JSON.stringify(p.soll)));
ok('Testsatz nach Lage: kein falscher Wert (Felder, Art/Vorschlag/Datum/Frist, Posten)', falsche.length === 0, falsche.slice(0, 10));
// Stand 07.12.2026: Felder 97,1 %, Merkmale 670/672
ok('Testsatz nach Lage: Einzelwerte gelesen mindestens 96 %', q(nach.felder) >= 0.96, nach.felder);
ok('Testsatz nach Lage: Art, Vorschlag, Datum, Frist mindestens 99 %', q(nach.merkmale) >= 0.99, nach.merkmale);
ok('Testsatz nach Lage: Posten mindestens 95 %', q(nach.posten) >= 0.95, nach.posten);
// Heutiger Weg der App, solange das Plugin keine Eckpunkte liefert (Zeilen nach Höhe, quer fotografiert ohne Ausgleich): ebenfalls nie falsch
const falscheVor = vor.briefe.flatMap((b) => b.pruef.filter((p) => p.status === 'falsch').map((p) => b.nr + ' ' + b.typ + ' ' + p.name + ': ' + JSON.stringify(p.ist)));
ok('Testsatz Zeilen nach Höhe (Plugin bis PR #267): kein falscher Wert', falscheVor.length === 0, falscheVor.slice(0, 10));
// Herkunft (Anzeige in der Bestätigung): jedes gelesene Feld hat seine Zeile aus dem Brief
{
  let mit = 0, alle = 0; const ohne = [];
  for (const b of nach.briefe) for (const id of Object.keys(b.r.felder)) { alle++; if (b.r.herkunft && b.r.herkunft[id]) mit++; else if (ohne.length < 5) ohne.push(b.nr + ' ' + id); }
  ok('Testsatz: jedes gelesene Feld mit Herkunft (Zeile aus dem Brief)', mit === alle, { mit, alle, ohne });
}
// weitere Seeds: keine falschen Werte (andere Briefe, andere Fotos)
for (const sd of [1, 2, 3]) {
  const bs = G.erzeuge({ seed: sd, anzahl: ANZAHL });
  for (const [wie, weg] of [['nach Lage', (st) => L.zeilenNachLage(st).join('\n')], ['nach Höhe', (st) => G.pluginZeilen(st).join('\n')]]) {
    const a = G.auswerten(bs, weg);
    const fa = a.briefe.flatMap((b) => b.pruef.filter((p) => p.status === 'falsch').map((p) => b.nr + ' ' + p.name + ': ' + JSON.stringify(p.ist)));
    ok('Testsatz Seed ' + sd + ' ' + wie + ': kein falscher Wert', fa.length === 0, fa.slice(0, 5));
  }
}

const pz = (z) => `gelesen ${z.ok} · leer ${z.leer} · falsch ${z.falsch} (${(100 * q(z)).toFixed(1)} %)`;
console.log(`Testsatz ${ANZAHL} Briefe: Zeilen nach Höhe (Plugin bis PR #267) ${pz(vor.felder)} → nach Lage ${pz(nach.felder)}`);
console.log(f ? `\n${f} von ${n} Prüfungen fehlgeschlagen` : `Brief-Generator und Zeilen nach Lage: alle ${n} Prüfungen bestanden`);
process.exit(f ? 1 : 0);
