// Regressionstest Fotos/Texterkennung (Fototest 03.12.2026) ohne Texterkennung: 15 fiktive Musterbriefe, fotografiert und mit
// tesseract 5 (deu) gelesen. test/fotos-ocr/mNN/: f*.txt = Foto roh, PSM 3; p4f*.txt = roh, PSM 4; b3f*.txt / b4f*.txt = Foto wie im
// Browser vorbereitet (src/bildlage.js), PSM 3 / PSM 4. Soll in test/fotos-ocr/soll.json.
// Grundsatz (David, 03.12.2026): Ein falscher Wert ist schlimmer als ein fehlender. Darum ist jeder gelesene Wert, der vom Soll abweicht,
// ein Fehler; fehlende Werte sind erlaubt, aber die Zahl richtig gelesener Werte darf nicht unter den Stand vom 03.12.2026 fallen.
// Dazu eigene Regel-Fälle mit ausgedachten Texten (Teil 2).
'use strict';
const fs = require('fs');
const path = require('path');
const L = require('../erweiterungen/brief-lesen.js');

let n = 0, f = 0;
const ok = (name, c, info) => { n++; if (!c) { f++; console.log('FEHLER', name, info !== undefined ? JSON.stringify(info) : ''); } };

// ---------- Teil 1: 15 Musterbriefe ----------
const DIR = path.join(__dirname, 'fotos-ocr');
const SOLL = JSON.parse(fs.readFileSync(path.join(DIR, 'soll.json'), 'utf8')).briefe;
// Bekannte Abweichungen (Feld-ID je Brief und Fassung) mit Grund. Stand 03.12.2026: keine.
const AUSNAHMEN = {};
// Mindestzahl richtig gelesener Felder je Fassung (Stand 03.12.2026, von 44 Soll-Feldern): Rückschritte fallen auf
const MINDEST = { roh3: 16, roh4: 15, roh34: 16, bild34: 25 };
// Nebenkosten M15: richtige Posten (Gesamtkosten, Ihr Anteil)
const POSTEN = { m15: [['Grundsteuer', 1240, 186], ['Müll', 980, 147], ['Hausmeister', 2400, 360], ['Gebäudeversicherung', 1120, 168], ['Allgemeinstrom', 360, 54], ['Wasser', 2300, 345]] };

const lesen = (d, f1) => fs.readFileSync(path.join(d, f1), 'utf8');
const summe = {};
for (const nr of Object.keys(SOLL).sort()) {
  const s = SOLL[nr], d = path.join(DIR, nr), dat = fs.readdirSync(d);
  const fotos = dat.filter((x) => /^f\d\.txt$/.test(x)).sort().map((x) => x.slice(1, 2));
  const hat = (x) => dat.indexOf(x) >= 0;
  const fassungen = {
    roh3: fotos.map((i) => lesen(d, 'f' + i + '.txt')).join('\n'),
    roh4: fotos.map((i) => lesen(d, hat('p4f' + i + '.txt') ? 'p4f' + i + '.txt' : 'f' + i + '.txt')).join('\n'),
    // wie src/app.js: je Foto beide Durchläufe mit Marken
    roh34: fotos.map((i) => (hat('p4f' + i + '.txt') ? L.zweiDurchlaeufe(lesen(d, 'f' + i + '.txt'), lesen(d, 'p4f' + i + '.txt')) : lesen(d, 'f' + i + '.txt'))).join('\n'),
    bild34: fotos.map((i) => L.zweiDurchlaeufe(lesen(d, 'b3f' + i + '.txt'), lesen(d, 'b4f' + i + '.txt'))).join('\n')
  };
  for (const [fa, t] of Object.entries(fassungen)) {
    const tag = nr + ' ' + fa, r = L.lies(t, null, { foto: true }), v = L.vorschlag(t), aus = AUSNAHMEN[tag] || {};
    ok(tag + ': Art', r.art === s.art, r.art);
    ok(tag + ': Vorschlag', v.absender === s.vorschlag.absender && v.art === s.vorschlag.art, v);
    ok(tag + ': Datum falsch', r.datum == null || r.datum === s.datum, r.datum);
    let richtig = 0;
    for (const [id, w] of Object.entries(r.felder)) {
      if (!(id in s.felder)) continue;
      if (w === s.felder[id]) richtig++; else if (!aus[id]) ok(tag + ': ' + id + ' falsch', false, { ist: w, soll: s.felder[id] });
    }
    // Felder, die das Soll nicht kennt, nur für Briefe ohne Rechenteil zulassen, wenn sie Kennungen sind (Stelle, Zeichen)
    for (const id of Object.keys(r.felder)) if (!(id in s.felder)) ok(tag + ': unerwartetes Feld ' + id, /-(jc|stelle|verm|kasse|az|bg)$/.test(id), r.felder[id]);
    for (const p of r.posten || []) {
      const soll = (POSTEN[nr] || []).find((x) => p.bez.toLowerCase().indexOf(x[0].toLowerCase()) === 0 || x[0].toLowerCase().indexOf(p.bez.toLowerCase()) === 0);
      ok(tag + ': Posten ' + p.bez, soll && (p.gesamt === '' || p.gesamt === soll[1]) && p.anteil === soll[2], p);
    }
    summe[fa] = (summe[fa] || 0) + richtig;
  }
}
// ---------- Teil 1b: dieselben Briefe mit der Texterkennung des Geräts (ML Kit, Android-Emulator API 35, Lauf 47204439742 vom 03.12.2026) ----------
// test/fotos-mlkit/mNN/fN.txt: Zeilen, wie das Plugin sie liefert (in Blöcken, nicht nach Lage). Je Foto gelesen wie in der App.
const ML = path.join(__dirname, 'fotos-mlkit');
// Bekannte Abweichung: Stelle länger als im Soll, aber richtig (Abteilung der Stadt), kein falscher Empfänger
const ML_AUSNAHMEN = { 'm02 f4.txt wg-stelle': 'Stadt Musterstadt Wohngeldstelle' };
let mlRichtig = 0, mlDatum = 0;
for (const nr of Object.keys(SOLL).sort()) {
  const s = SOLL[nr], d = path.join(ML, nr); if (!fs.existsSync(d)) continue;
  const fl = fs.readdirSync(d).filter((x) => /^f\d\.txt$/.test(x)).sort(), texte = fl.map((x) => lesen(d, x));
  const alle = texte.join('\n'), r = L.lies(alle, null, { foto: true }), v = L.vorschlag(alle);
  ok(nr + ' mlkit: Art', r.art === s.art, r.art);
  ok(nr + ' mlkit: Vorschlag', v.absender === s.vorschlag.absender && v.art === s.vorschlag.art, v);
  ok(nr + ' mlkit: Datum falsch', r.datum == null || r.datum === s.datum, r.datum);
  if (r.datum === s.datum) mlDatum++;
  const gut = new Set();
  texte.forEach((t, i) => {
    const ri = L.lies(t, s.art, { foto: true }), tag = nr + ' ' + fl[i];
    ok(tag + ' mlkit: Datum falsch', ri.datum == null || ri.datum === s.datum, ri.datum);
    for (const [id, w] of Object.entries(ri.felder)) {
      if (ML_AUSNAHMEN[tag + ' ' + id] === w) continue;
      if (id in s.felder) { if (w === s.felder[id]) gut.add(id); else ok(tag + ' mlkit: ' + id + ' falsch', false, { ist: w, soll: s.felder[id] }); }
      else ok(tag + ' mlkit: unerwartetes Feld ' + id, /-(jc|stelle|verm|kasse|az|bg)$/.test(id), w);
    }
  });
  mlRichtig += gut.size;
}
ok('ML Kit: richtig gelesene Felder mindestens 12', mlRichtig >= 12, mlRichtig);
ok('ML Kit: Briefdatum mindestens 15 von 15', mlDatum >= 15, mlDatum);
summe.mlkit = mlRichtig;

for (const [fa, m] of Object.entries(MINDEST)) ok('Richtig gelesene Felder ' + fa + ' mindestens ' + m, summe[fa] >= m, summe[fa]);

// ---------- Teil 2: eigene Regel-Fälle (ausgedachte Texte) ----------
// Datum aus dem Kopf der Folgeseite, wenn Seite 1 keines liefert
const FOLGE = `Jobcenter Musterstadt
Bescheid über Grundsicherungsgeld
Sehr geehrte Frau Beispiel,
Seite 2
Jobcenter Musterstadt · BG-Nummer 99999//0012345 · Bescheid vom 01.12.2026 · Seite 2 von 3
Rechtsbehelfsbelehrung`;
ok('Folgeseitenkopf: Datum', L.lies(FOLGE, null).datum === '2026-12-01', L.lies(FOLGE, null).datum);
ok('Verweis „mein Bescheid vom“ ist kein Datum', L.lies('Jobcenter Musterstadt\nÄnderungsbescheid\nmein Bescheid vom 01.10.2026 wird geändert.', null).datum == null);

// Komma verloren: ganze Zahl ab 4 Ziffern vor „€“ in einem Brief mit Cent-Beträgen → leer und unsicher, nie ÷ 100 geraten
const NK = `Hausverwaltung Muster GmbH
Betriebskostenabrechnung 2025
Abrechnungszeitraum: 01.01.2025 bis 31.12.2025
Ihre Wohnfläche: 60,00 m² Gesamtwohnfläche: 600,00 m²
Umlageschlüssel | Gesamtkosten | Ihr Anteil
Grundsteuer Wohnfläche 1.000,00 € 100,00 €
Müllabfuhr Wohnfläche 800,00 €
Heiz- und Warmwasserkosten laut Abrechnung Verbrauch 65430 €
Summe Ihrer Kosten
Ihre Vorauszahlungen gesamt (12 x 120,00 €)
Nachzahlung 33,00 €`;
const rNk = L.lies(NK, 'vm');
ok('Komma verloren: nk-heiz leer', rNk.felder['nk-heiz'] == null, rNk.felder['nk-heiz']);
ok('Komma verloren: nk-heiz unsicher', rNk.unsicher.indexOf('nk-heiz') >= 0, rNk.unsicher);
ok('Faktor-Klammer: 12 × 120,00 = 1.440,00', rNk.felder['nk-voraus'] === 1440, rNk.felder['nk-voraus']);
ok('Posten mit nur einem Betrag bei zwei Spalten weg', rNk.posten.length === 1 && rNk.posten[0].anteil === 100, rNk.posten);
ok('Posten: Anteil passt nicht zur Wohnfläche → weg', L.lies(NK.replace('€ 100,00 €', '€ 150,00 €'), 'vm').posten.length === 0);
ok('Posten: Umlageschlüssel-Ziffer ist kein Tausender', JSON.stringify(L.lies('Hausverwaltung Muster\nKostenart Gesamtkosten Umlageschlüssel Ihr Anteil\nMüllkosten 143,16€ 3 143,16€\nGrundsteuer 203,12€ 1 203,12€\nSumme 346,28 €', 'vm').posten.map((p) => p.anteil)) === '[143.16,203.12]');

// Führende Nullen: kein Betrag
ok('Führende Nullen: kein Betrag', L.betraege('Kinderzuschlag 0000087200 EUR').length === 0, L.betraege('Kinderzuschlag 0000087200 EUR'));
ok('Tabellenstrich ist keine 1', JSON.stringify(L.betraege('Kinderzuschlag | 372,00 |')) === '[372]');
ok('Punkt statt Komma am Zeilenende', JSON.stringify(L.betraege('Heizkosten 65.00')) === '[65]');
ok('Punkt am Zeilenende nicht bei §', L.betraege('nach § 22.10').length === 0);

// Berechnungstabelle Sozialamt: Werte stehen eine Zeile tiefer (Spalten getrennt gelesen) → Verschiebung erkannt oder leer, nie falsch
const GSA = `Stadt Musterstadt – Amt für Soziales
Bescheid über Grundsicherung im Alter und bei Erwerbsminderung (SGB XII)
Datum: 01.12.2026
Berechnung
Regelsatz (Regelbedarfsstufe 1)
Grundmiete 563,00
Nebenkosten 380,00
Heizkosten 75,00
Kosten der Unterkunft und Heizung 65,00
Gesamtbedarf 520,00
Einzusetzendes Einkommen 1.083,00
Zahlbetrag 742,18
Summe 340,82`;
const RICHTIG_GSA = { 'ga-b-regel': 563, 'ga-b-kdu': 520, 'ga-b-eink': 742.18, 'ga-b-zahl': 340.82, 'ga-heiz': 65, 'ga-miete': 455 };
const rG = L.lies(GSA, null);
for (const [id, w] of Object.entries(rG.felder)) if (id in RICHTIG_GSA) ok('Verrutschte Tabelle: ' + id + ' richtig oder leer', w === RICHTIG_GSA[id], w);
ok('Verrutschte Tabelle: Werte erkannt', Object.keys(rG.felder).filter((id) => id in RICHTIG_GSA).length >= 3, rG.felder);
// Spaltentrennung: Betrag nur darunter und durch keine Prüfung bestätigt → leer und unsicher
const SPALTE = `Stadt Musterstadt
Bescheid über Grundsicherung im Alter (SGB XII)
Regelsatz (Regelbedarfsstufe 1)
380,00
Nebenkosten
Heizkosten
Kosten der Unterkunft und Heizung
1.083,00
Zahlbetrag`;
const rS = L.lies(SPALTE, 'sa');
ok('Spalten: Unterkunft aus der Zeile darunter nicht ungeprüft', rS.felder['ga-b-kdu'] == null && rS.unsicher.indexOf('ga-b-kdu') >= 0, rS);
ok('Spalten: Regelsatz keine Regelbedarfsstufe → leer', rS.felder['ga-b-regel'] == null, rS.felder);
ok('Tabellenzeile Zeitraum | Betrag unter der Kopfzeile gilt', L.lies('Jobcenter Musterstadt\nBescheid\n| Zeitraum | monatlicher Gesamtbetrag |\n| 01.12.2026 bis 30.11.2027 | 1.868,00 EUR |', 'jc').felder['bs-b-zahl'] === 1868);

// Aufhebung und Erstattung: keine Werte für das Nachrechnen der Bewilligung
const AUF = `Jobcenter Musterstadt
Datum: 01.12.2026
Aufhebungs- und Erstattungsbescheid
Die Entscheidung über die Bewilligung wird für die Zeit vom 01.09.2026 bis 30.09.2026 teilweise aufgehoben.
Zu erstatten sind:
Regelbedarf 415,00
Kosten der Unterkunft 415,00
Erstattungsbetrag 830,00 €`;
const rA = L.lies(AUF, 'jc');
ok('Aufhebung: keine bs-b-*', !Object.keys(rA.felder).some((id) => /^bs-b-|^bs-heiz$/.test(id)), rA.felder);

// Mahnbescheid ohne gelesene Überschrift
const MB = `Amtsgericht Musterstadt – Zentrales Mahngericht
Antragsteller: Muster Versand GmbH
Antragsgegner: Frau Erika Beispiel
Bezeichnung des Anspruchs: Warenlieferung
Hauptforderung 482,17 EUR
Der Antragsgegner kann gegen den Anspruch Widerspruch erheben. Sind seit der Zustellung zwei Wochen verstrichen,
kann auf Antrag ein Vollstreckungsbescheid erlassen werden (§§ 688, 692 ZPO).`;
ok('Mahnbescheid ohne Überschrift', L.vorschlag(MB).art === 'mb', L.vorschlag(MB));
ok('Mahnbescheid: Lesefehler „58 688“', L.vorschlag(MB.replace('§§ 688', '58 688')).art === 'mb');
// Musterbrief M06 nur Seite 2 (Widerspruchsformular, Fototest m06/f2): als Mahnbescheid erkannt (§ 692 Abs. 1 Nr. 5 ZPO); Inkasso-Rückantwort nicht
{
  const f2 = fs.readFileSync(path.join(__dirname, 'fotos-mlkit-lage', 'm06', 'f2.txt'), 'utf8');
  ok('[m06-seite2] M06 nur Seite 2 (Widerspruchsformular): Mahnbescheid', L.vorschlag(f2).art === 'mb' && L.andere(f2).mahnbescheid, L.vorschlag(f2));
  const sauber = 'Widerspruch gegen den Mahnbescheid\nGeschäftsnummer des Mahnbescheids 26-0123456-0-9\nIch widerspreche dem Anspruch insgesamt.\nOrt, Datum, Unterschrift';
  ok('Widerspruchsformular (sauberer Text): Mahnbescheid', L.vorschlag(sauber).art === 'mb');
  // Gegenproben (unabhängige Prüfung PR #305): Inkasso-Brief, Abgabenachricht des Mahngerichts, Anwaltsbrief sind kein Widerspruchsformular
  const kopf = 'Geschäftsnummer des Mahnbescheids 26-0123456-0-9\n';
  ok('[m06-seite2] Inkasso-Brief „Sie haben gegen den Mahnbescheid Widerspruch erhoben“: kein Mahnbescheid', !L.andere('Muster Inkasso GmbH\n' + kopf + 'Sie haben gegen den Mahnbescheid Widerspruch erhoben. Wir widersprechen Ihrer Darstellung.').mahnbescheid);
  ok('[m06-seite2] Abgabenachricht des Mahngerichts: kein Mahnbescheid', !L.andere(kopf + 'Der Antragsgegner hat Widerspruch erhoben. Das Verfahren wird an das Amtsgericht Musterstadt abgegeben. Ich widerspreche hiermit nicht.').mahnbescheid);
  ok('[m06-seite2] Anwaltsbrief mit „widersprechen“: kein Mahnbescheid', !L.andere('Kanzlei Beispiel\n' + kopf + 'Namens unseres Mandanten widersprechen wir der Forderung. Ich widerspreche dem Anspruch insgesamt.').mahnbescheid);
  ok('Inkasso-Schreiben mit „Mahnbescheid beantragen“: kein Mahnbescheid', L.vorschlag('Muster Inkasso GmbH\nForderung 300,00 EUR\nZahlen Sie bis zum 20.12.2026, sonst werden wir einen Mahnbescheid beantragen.').art !== 'mb');
}

// Einladung mit Rechtsbehelfsbelehrung bleibt Einladung
const EIN = `Jobcenter Musterstadt
Datum: 01.12.2026
Einladung
Sehr geehrter Herr Beispiel,
bitte kommen Sie am 10.12.2026 um 09:30 Uhr in das Jobcenter Musterstadt, Zimmer 301.
Rechtsgrundlage: § 59 SGB II in Verbindung mit § 309 SGB III.
Rechtsbehelfsbelehrung
Gegen diese Einladung kann innerhalb eines Monats Widerspruch erhoben werden.`;
ok('Einladung mit Rechtsbehelfsbelehrung', L.vorschlag(EIN).art === 'termin', L.vorschlag(EIN));
ok('Einladung: Logo-Rest vor dem Betreff', L.vorschlag(EIN.replace('\nEinladung\n', '\nES Einladung zu einem Gespräch\n')).art === 'termin');

// Kennungen
const KOPF = `Feng Jobcenter Musterstadt
Bescheid
BG-Nummer 99999//10012345
Datum: 01.12.2026
Regelbedarf 563,00`;
const rK = L.lies(KOPF, 'jc');
ok('Logo-Rest vor Jobcenter', rK.felder['bs-jc'] === 'Jobcenter Musterstadt', rK.felder['bs-jc']);
ok('BG-Nummer //10… → //0…, unsicher', rK.felder['bs-bg'] === '99999//0012345' && rK.unsicher.indexOf('bs-bg') >= 0, rK);
ok('Aktenzeichen ohne Leerzeichen', L.lies('Stadt Musterstadt\nAktenzeichen 50. 3-GS-0778\nBescheid', 'sa').felder['ga-az'] === '50.3-GS-0778');

// Zwei Durchläufe: verschieden gelesene Werte bleiben leer und gelten als unsicher; gleiche bleiben
const D1 = 'Stadt Musterstadt\nBescheid Wohngeld\nDatum: 01.12.2026\nmonatliches Wohngeld 214,00 €\nAktenzeichen 50.2-WG-1', D2 = D1.replace('214,00', '274,00');
const rD = L.lies(L.zweiDurchlaeufe(D1, D2), 'wg');
ok('Zwei Durchläufe uneins: leer', rD.felder['wg-b-wg'] == null && rD.unsicher.indexOf('wg-b-wg') >= 0, rD.felder);
ok('Zwei Durchläufe einig: bleibt', L.lies(L.zweiDurchlaeufe(D1, D1), 'wg').felder['wg-b-wg'] === 214);
ok('Zwei Durchläufe: Datum aus dem zweiten', L.lies(L.zweiDurchlaeufe(D1.replace('Datum: 01.12.2026', ''), D1), 'wg').datum === '2026-12-01');

// ML Kit (Blöcke statt Zeilen)
ok('Stelle ohne Trennzeichen: Anschrift weg', L.lies('Jobcenter Musterstadt Amtsweg 1 99999 Musterstadt\nBescheid', 'jc').felder['bs-jc'] === 'Jobcenter Musterstadt');
ok('Stelle mit angehängtem Strich', L.lies('Stadt Musterstadt- Wohngeldstelle- Rathausplatz 2 99999 Musterstadt\nBescheid', 'wg').felder['wg-stelle'] === 'Stadt Musterstadt');
ok('Betreff „Wohngeldbescheid“ ist keine Stelle', L.lies('Wohngeldbescheid\nText', 'wg').felder['wg-stelle'] == null);
ok('Datum allein vor „Seite 1 von 2“', L.lies('Jobcenter Musterstadt\nMein Zeichen\nDatum\nText\n412-BG 1\n01.12.2026\nSeite 1 von 2', 'jc').datum === '2026-12-01');
ok('Datum mit Komma ist kein Betrag', L.betraege('vom 01,12.2026 bis 30,11.2027').length === 0, L.betraege('vom 01,12.2026 bis 30,11.2027'));
const MIT = 'Jobcenter Musterstadt\nAufforderung zur Mitwirkung\nSehr geehrter Herr Beispiel,\n• Nachweis über das Kindergeld (Bescheid der Familienkasse)\nBitte reichen Sie die Unterlagen bis 15.12.2026 ein (§§ 60, 66 SGB I).';
ok('Mitwirkung mit „(Bescheid der Familienkasse)“ in der Liste', L.vorschlag(MIT).art === 'mit', L.vorschlag(MIT));
const WGB = 'Stadt Musterstadt\nWohngeldbescheid\nDatum: 01.12.2026\nMonatliches Gesamteinkommen\nensto\n214,00 EUR';
ok('Foto: Betrag aus Nachbarzeilen ohne Prüfung leer', L.lies(WGB, 'wg', { foto: true }).felder['wg-b-eink'] == null && L.lies(WGB, 'wg', { foto: true }).unsicher.indexOf('wg-b-eink') >= 0);
ok('PDF/eingefügt: wie bisher', L.lies(WGB, 'wg').felder['wg-b-eink'] === 214);

// ---------- Teil 1c: ML Kit mit Zeilen nach Lage (Plugin ab PR #267, Lauf 47217977565 vom 03.12.2026, 47 Fotos) ----------
// test/fotos-mlkit-lage/mNN/*.txt: Text je Foto, wie ihn die App vom Plugin bekommt. Kein gelesener Wert darf vom Soll abweichen.
const MLL = path.join(__dirname, 'fotos-mlkit-lage');
let mllRichtig = 0;
for (const nr of Object.keys(SOLL).sort()) {
  const s = SOLL[nr], d = path.join(MLL, nr); if (!fs.existsSync(d)) continue;
  const gut = new Set();
  for (const x of fs.readdirSync(d).filter((y) => /\.txt$/.test(y)).sort()) {
    const ri = L.lies(lesen(d, x), s.art, { foto: true }), tag = nr + ' ' + x + ' mlkit-lage';
    ok(tag + ': Datum falsch', ri.datum == null || ri.datum === s.datum, ri.datum);
    for (const [id, w] of Object.entries(ri.felder)) {
      if (id in s.felder) { if (w === s.felder[id]) gut.add(id); else ok(tag + ': ' + id + ' falsch', false, { ist: w, soll: s.felder[id] }); }
      else ok(tag + ': unerwartetes Feld ' + id, /-(jc|stelle|verm|kasse|az|bg)$/.test(id), w);
    }
    for (const p of ri.posten || []) {
      const soll = (POSTEN[nr] || []).find((y) => p.bez.toLowerCase().indexOf(y[0].toLowerCase()) === 0 || y[0].toLowerCase().indexOf(p.bez.toLowerCase()) === 0);
      ok(tag + ': Posten ' + p.bez, soll && (p.gesamt === '' || p.gesamt === soll[1]) && p.anteil === soll[2], p);
    }
  }
  mllRichtig += gut.size;
}
// 25 (03.12.2026) → 30 (07.12.2026: Betrag in der Zeile vor der Bezeichnung mit Summenprüfung, Lesefehler „Bruttokaltrmiete“, Datum über „Datum“)
ok('ML Kit nach Lage: richtig gelesene Felder mindestens 30', mllRichtig >= 30, mllRichtig);
summe.mlkitLage = mllRichtig;
ok('ML Kit nach Lage: geknickte Anhörung bleibt Anhörung', L.vorschlag(lesen(path.join(MLL, 'm08'), 'f2.txt')).art === 'anh', L.vorschlag(lesen(path.join(MLL, 'm08'), 'f2.txt')));
// Regeln aus dem Lauf
ok('Zusatz „bei der …kasse“ ist keine Stelle', L.lies('Muster-Plegekasse\nbei der Muster-Krankenkasse\nBescheid', 'pk').felder['pf-kasse'] == null);
ok('Nur „Jobcenter“ ohne Ort ist keine Stelle', L.lies('Jobcenter\nBescheid\nText', 'jc').felder['bs-jc'] == null);
const rFl = L.lies('Hausverwaltung Muster GmbH\nNebenkostenabrechnung\nGesamtwohnfläche: 480,00 m²\nIhre Wohnfläche: 72,00 m²', 'vm');
ok('Gesamtwohnfläche ist nicht die eigene Wohnfläche', rFl.felder['nk-wfl'] === 72 && rFl.felder['nk-gfl'] === 480, rFl.felder);
const rFl2 = L.lies('Hausverwaltung Muster GmbH\nNebenkostenabrechnung\nGesamtwohnfläche: 72,00 m²\nIhre Wohnfläche: 480,00 m²', 'vm');
ok('Wohnfläche nicht kleiner als Gesamtfläche: beide leer', rFl2.felder['nk-wfl'] == null && rFl2.felder['nk-gfl'] == null, rFl2.felder);

// ---------- Teil 3: Prüfung PR #267 (03.12.2026) ----------
// Sauberer Text (PDF/eingefügt): Bescheid mit weiterem Posten (Mehrbedarf Ernährung, Beitrag Krankenversicherung, Paar-Regelsatz). Die Summe
// geht nicht auf, die Werte in der Zeile ihres Stichworts sind aber richtig und bleiben. Beim Foto bleiben sie leer (lieber leer als falsch).
const MEHR = `Jobcenter Musterstadt
Bescheid
Datum: 02.11.2026
Gesamt Max Erika Kind
Regelbedarf 1.402,00 506,00 506,00 390,00
Mehrbedarf kostenaufwändige Ernährung 56,30 56,30 0,00 0,00
Kosten der Unterkunft und Heizung 810,00 270,00 270,00 270,00
Gesamtbedarf 2.268,30 832,30 776,00 660,00
zu berücksichtigendes Gesamteinkommen 859,00 300,00 300,00 259,00
Leistungsanspruch 1.409,30 532,30 476,00 401,00`;
ok('Weiterer Mehrbedarf, sauberer Text: Regelbedarf bleibt', L.lies(MEHR, 'jc').felder['bs-b-regel'] === 1402, L.lies(MEHR, 'jc').felder);
ok('Weiterer Mehrbedarf, Foto: Regelbedarf leer und unsicher', L.lies(MEHR, 'jc', { foto: true }).felder['bs-b-regel'] == null && L.lies(MEHR, 'jc', { foto: true }).unsicher.indexOf('bs-b-regel') >= 0);
const KV = `Stadt Musterstadt Sozialamt
Bescheid über Grundsicherung im Alter und bei Erwerbsminderung
Datum: 02.11.2026
Regelsatz 1.012,00
Beiträge Kranken- und Pflegeversicherung 210,00
Kosten der Unterkunft und Heizung 520,00
Gesamtbedarf 1.742,00
anzurechnendes Einkommen 742,18
Zahlbetrag 999,82`;
const rKv = L.lies(KV, 'sa'), rKvF = L.lies(KV, 'sa', { foto: true });
ok('Sozialamt Paar mit Beitrag, sauberer Text: Regelsatz und Unterkunft bleiben', rKv.felder['ga-b-regel'] === 1012 && rKv.felder['ga-b-kdu'] === 520, rKv.felder);
ok('Sozialamt Paar mit Beitrag, Foto: nichts Falsches', (rKvF.felder['ga-b-regel'] == null || rKvF.felder['ga-b-regel'] === 1012) && (rKvF.felder['ga-b-kdu'] == null || rKvF.felder['ga-b-kdu'] === 520), rKvF.felder);
// Heizkostenanteil größer als die Summe der eigenen Kosten: leer und unsicher, nie durch 100 geteilt
const rHz = L.lies('Hausverwaltung Muster\nNebenkostenabrechnung\nHeizkosten 81240 €\nSumme Ihrer Kosten 1.900,00 €', 'vm');
ok('Heizkosten über der Summe: leer, nicht ÷ 100', rHz.felder['nk-heiz'] == null && rHz.unsicher.indexOf('nk-heiz') >= 0, rHz.felder);
// Datum allein vor „Seite 1 von N“: nicht nach „vom“/„bis“, nie in der Zukunft
ok('Datum vor „Seite 1 von 2“ nach „bis“ ist kein Briefdatum', L.lies('Jobcenter Musterstadt\nText\nBewilligung bis\n30.11.2026\nSeite 1 von 2', 'jc').datum == null);
ok('Datum in der Zukunft vor „Seite 1 von 2“ ist kein Briefdatum', L.lies('Jobcenter Musterstadt\n' + 'Hier steht nur Text\n'.repeat(16) + '31.12.2099\nSeite 1 von 2', 'jc').datum == null);
ok('Datum von heute oder früher vor „Seite 1 von 2“ gilt', L.lies('Jobcenter Musterstadt\n' + 'Hier steht nur Text\n'.repeat(16) + '01.12.2026\nSeite 1 von 2', 'jc').datum === '2026-12-01');
// Zwei Durchläufe: Anzeige nur einmal, ohne Marken
const zwei = L.zweiDurchlaeufe('Erster Text', 'Zweiter Text') + '\nSeite 2';
ok('einDurchlauf: nur der erste Durchlauf, keine Marken', L.einDurchlauf(zwei).trim() === 'Erster Text\n\nSeite 2' && !/[⁡-⁤]/.test(L.einDurchlauf(zwei)), L.einDurchlauf(zwei));
ok('einDurchlauf: Text ohne Marken bleibt gleich', L.einDurchlauf('Ein Brief\nZeile 2') === 'Ein Brief\nZeile 2');

console.log(f ? `\n${f} von ${n} Prüfungen fehlgeschlagen` : `Fotos/Texterkennung: alle ${n} Prüfungen bestanden (richtig gelesen: ${Object.entries(summe).map(([k, v]) => k + ' ' + v).join(', ')} von je 44)`);
process.exit(f ? 1 : 0);
