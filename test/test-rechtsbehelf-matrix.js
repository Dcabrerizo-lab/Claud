// Rechtsbehelf-Matrix und feste Musterbriefe (Block B, Punkte 2 und 7; Übergabe 05.12.2026). Läuft gegen die echte Brief-Erkennung
// (erweiterungen/brief-lesen.js) und die gebaute App im Speicher (JSDOM): SoLo Start-Version und SoLo Pflege & Rente (Code gemeinsam).
// Je Fall: Briefart × Stelle → erkannte Stelle und Art, angezeigter Rechtsbehelf (Widerspruch, Einspruch, Klage oder keiner) und Frist.
// Alle Briefe sind erfunden. Das Briefdatum liegt immer 3 Tage vor heute, damit die Fristen nie von selbst ablaufen.
//
// Erwartungen mit amtlicher Norm (gesetze-im-internet.de, Abruf 05.12.2026):
//  - Widerspruch gegen einen Verwaltungsakt der Sozialverwaltung: 1 Monat nach Bekanntgabe (§ 84 Abs. 1 SGG); Vorverfahren vor der Klage (§ 78 Abs. 1 SGG).
//    Gilt für Jobcenter (SGB II), Sozialamt (SGB XII), Pflegekasse (SGB XI), Rentenversicherung, Krankenkasse, Versorgungsamt (SGB IX)
//    und Kinderzuschlag (Sozialgerichtsbarkeit, § 15 BKGG).
//  - Wohngeld: Widerspruch 1 Monat nach Bekanntgabe (§ 70 Abs. 1 VwGO); kein Vorverfahren, wenn ein Gesetz das bestimmt (§ 68 Abs. 1 Satz 2 VwGO),
//    deshalb der Hinweis auf die Klage in manchen Bundesländern.
//  - Widerspruchsbescheid: kein neuer Widerspruch, nur Klage, 1 Monat nach Bekanntgabe des Widerspruchsbescheids (§ 87 Abs. 1 und 2 SGG;
//    Verwaltungsgericht: § 74 Abs. 1 VwGO).
//  - Kindergeld (Familienkasse) und Steuerbescheid (Finanzamt): Einspruch (§ 347 Abs. 1 AO), 1 Monat nach Bekanntgabe (§ 355 Abs. 1 AO).
//    Einspruchsentscheidung der Familienkasse: kein neuer Einspruch (§ 348 Nr. 1 AO), nur Klage beim Finanzgericht, 1 Monat nach Bekanntgabe
//    (§ 47 Abs. 1 FGO; gesetze-im-internet.de/ao_1977/__348.html, fgo/__47.html, Abruf 06.12.2026). Seit PR #300 zeigt die App „Klage bis …“.
//  - Fehlt die Rechtsbehelfsbelehrung oder ist sie falsch: 1 Jahr (§ 66 Abs. 2 SGG, § 58 Abs. 2 VwGO, § 356 Abs. 2 AO). SoLo nennt dann nie
//    „zu spät“, sondern weist auf das Jahr hin; ohne Belehrung im Brief einer anderen Stelle rechnet SoLo keine Frist.
//  - Mahnbescheid: Widerspruch, 2 Wochen ab Zustellung (§ 692 Abs. 1 Nr. 3 ZPO); Vollstreckungsbescheid: Einspruch, 2 Wochen, Notfrist
//    (§ 700 Abs. 1, § 339 Abs. 1 ZPO). SoLo rechnet hier nicht mit dem Briefdatum (Zustellung zählt).
//  - Anhörung (§ 24 SGB X), Aufforderung zur Mitwirkung (§§ 60, 66 SGB I), Einladung zur Begutachtung (auch telefonisch, § 142a SGB XI):
//    keine Entscheidung, kein Rechtsbehelf; es zählt die Frist bzw. der Termin im Brief.
'use strict';
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');
const { webcrypto } = require('crypto');
const { render } = require('../scripts/build.js');
const L = require('../erweiterungen/brief-lesen.js');
const F = require('../erweiterungen/fristen.js');

let n = 0, f = 0;
const ok = (name, c, info) => { n++; if (!c) { f++; console.log('FEHLER', name, info !== undefined ? JSON.stringify(info).slice(0, 500) : ''); } };
const warte = (ms) => new Promise((r) => setTimeout(r, ms || 5));

// ---------- Daten relativ zu heute ----------
const tag = (nTage) => { const d = new Date(Date.now() + nTage * 864e5); return `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()}`; };
const iso = (de) => de.split('.').reverse().join('-');
const DATUM = tag(-3), VORHER = tag(-60), ALT = tag(-70), TERMIN = tag(10), FRIST = tag(14);
const ENDE = F.widerspruch({ datum: iso(DATUM) }).fristende.split('-').reverse().join('.'); // 4. Tag nach dem Datum + 1 Monat, Werktag
const platz = (t) => t.replace(/\{BRIEFDATUM\}/g, DATUM).replace(/\{VORHER\}/g, VORHER).replace(/\{ALT\}/g, ALT).replace(/\{TERMIN\}/g, TERMIN).replace(/\{FRIST\}/g, FRIST);
const muster = (name) => platz(fs.readFileSync(path.join(__dirname, 'erweiterungen', 'muster', 'feste', name), 'utf8'));
{ // Unabhängige Gegenprobe der Fristrechnung: Ende 1 Monat + 4 Tage nach dem Datum, höchstens 3 Tage später (Wochenende, Feiertag)
  const tage = (Date.parse(iso(ENDE)) - Date.parse(iso(DATUM))) / 864e5;
  ok('Frist: Ende 32 bis 38 Tage nach dem Briefdatum', tage >= 32 && tage <= 38, [DATUM, ENDE, tage]);
}

// ---------- Briefe ----------
const adr = `\nFrau Gisela Beispiel\nLindenallee 3a\n99999 Musterstadt\nDatum ${DATUM}\n\n`;
const RB_W = '\nRechtsbehelfsbelehrung\nGegen diesen Bescheid kann innerhalb eines Monats nach Bekanntgabe Widerspruch erhoben werden.';
const RB_K = (g) => `\nRechtsbehelfsbelehrung\nGegen diesen Widerspruchsbescheid können Sie innerhalb eines Monats nach Bekanntgabe Klage beim ${g} Musterstadt erheben.`;
const WSB = (st, g) => st + adr + `Widerspruchsbescheid\n\nDer Widerspruch vom ${VORHER} gegen den Bescheid vom ${ALT} wird als unbegründet zurückgewiesen.\n` + RB_K(g);
const GRUSS = (st) => `\n\nMit freundlichen Grüßen\n${st}`;
const JC = 'Jobcenter Musterstadt' + adr + 'Bescheid über die Bewilligung von Grundsicherungsgeld (SGB II)\nBG-Nummer 12345//0001234\nZahlbetrag monatlich 1.000,00 EUR';

// soll: abs (Stelle im Vorschlag), art (Art im Vorschlag), wsb (Unterart Widerspruchsbescheid), wort (angezeigter Rechtsbehelf mit Frist ENDE oder null),
// extra (weitere Prüfung des sichtbaren Texts), norm (Fundstelle)
const MATRIX = [
  { id: 'Jobcenter × Bescheid', text: JC + RB_W, abs: 'jc', art: 'bescheid', wort: 'Widerspruch', norm: '§ 84 Abs. 1 SGG' },
  { id: 'Jobcenter × Widerspruchsbescheid', text: WSB('Jobcenter Musterstadt', 'Sozialgericht'), abs: 'jc', art: 'bescheid', wsb: true, wort: 'Klage', norm: '§ 87 Abs. 1 und 2 SGG' },
  { id: 'Sozialamt × Bescheid', text: 'Sozialamt Musterstadt' + adr + 'Bescheid über Grundsicherung im Alter und bei Erwerbsminderung (SGB XII)\nRegelsatz 563,00\nZahlbetrag 407,60' + RB_W, abs: 'sa', art: 'bescheid', wort: 'Widerspruch', norm: '§ 84 Abs. 1 SGG' },
  { id: 'Sozialamt × Widerspruchsbescheid', text: WSB('Sozialamt Musterstadt', 'Sozialgericht'), abs: 'sa', art: 'bescheid', wsb: true, wort: 'Klage', norm: '§ 87 SGG' },
  { id: 'Wohngeldstelle × Bescheid', text: 'Stadt Musterstadt\nWohngeldstelle' + adr + 'Wohngeldbescheid\nWohngeld monatlich 188,00 EUR' + RB_W, abs: 'wg', art: 'bescheid', wort: 'Widerspruch', norm: '§ 70 Abs. 1, § 68 Abs. 1 Satz 2 VwGO',
    extra: [['Hinweis: in manchen Ländern nur Klage', (t) => /In manchen Bundesländern gibt es keinen Widerspruch/.test(t)]] },
  { id: 'Wohngeldstelle × Widerspruchsbescheid', text: WSB('Stadt Musterstadt\nWohngeldstelle', 'Verwaltungsgericht'), abs: 'wg', art: 'bescheid', wsb: true, wort: 'Klage', norm: '§ 74 Abs. 1 VwGO' },
  { id: 'Familienkasse × Kinderzuschlag', text: 'Familienkasse Musterstadt' + adr + 'Bescheid über Kinderzuschlag\nGesamtbetrag Kinderzuschlag 297,00 EUR' + RB_W, abs: 'fk', art: 'bescheid', wort: 'Widerspruch', norm: '§ 84 SGG, § 15 BKGG' },
  { id: 'Familienkasse × Kindergeld', text: 'Familienkasse Musterstadt' + adr + 'Bescheid über die Festsetzung von Kindergeld\nKindergeldnummer 123FK456789\nDas Kindergeld wird nach § 70 EStG festgesetzt.\nRechtsbehelfsbelehrung\nGegen diesen Bescheid kann innerhalb eines Monats nach Bekanntgabe Einspruch eingelegt werden.', abs: 'fk', art: 'kg', wort: 'Einspruch', norm: '§§ 347, 355 AO' },
  { id: 'Pflegekasse × Bescheid', text: 'Muster-Pflegekasse' + adr + 'Bescheid über Ihren Antrag auf Leistungen der Pflegeversicherung\nWir bewilligen Ihnen Pflegegrad 2.' + RB_W, abs: 'pk', art: 'pflege', wort: 'Widerspruch', norm: '§ 84 Abs. 1 SGG' },
  { id: 'Pflegekasse × Widerspruchsbescheid', text: WSB('Muster-Pflegekasse', 'Sozialgericht'), abs: 'pk', art: 'bescheid', wsb: true, wort: 'Klage', norm: '§ 87 SGG' },
  { id: 'Rentenversicherung × Bescheid', text: 'Deutsche Rentenversicherung Musterland' + adr + 'Rentenbescheid\nRente wegen voller Erwerbsminderung\nZahlbetrag 980,12 EUR' + RB_W, abs: 'an', art: 'bescheid', wort: 'Widerspruch', norm: '§ 84 Abs. 1 SGG' },
  { id: 'Rentenversicherung × Widerspruchsbescheid', text: WSB('Deutsche Rentenversicherung Musterland\nWiderspruchsstelle', 'Sozialgericht'), abs: 'an', art: 'bescheid', wsb: true, wort: 'Klage', norm: '§ 87 SGG' },
  { id: 'Krankenkasse × Bescheid', text: 'Musterkrankenkasse' + adr + 'Bescheid\nIhr Antrag auf Krankengeld wird abgelehnt.' + RB_W, abs: 'an', art: 'bescheid', wort: 'Widerspruch', norm: '§ 84 Abs. 1 SGG' },
  { id: 'Versorgungsamt × Bescheid (GdB)', text: 'Landratsamt Musterkreis\nVersorgungsamt' + adr + 'Bescheid nach dem SGB IX\nDer Grad der Behinderung beträgt 30.' + RB_W, abs: 'an', art: 'bescheid', wort: 'Widerspruch', norm: '§ 84 Abs. 1 SGG' },
  { id: 'Finanzamt × Steuerbescheid', text: 'Finanzamt Musterstadt' + adr + 'Bescheid für 2025 über Einkommensteuer\nFestgesetzt werden 1.234,00 EUR\nRechtsbehelfsbelehrung\nDer Bescheid kann mit dem Einspruch angefochten werden. Der Einspruch ist innerhalb eines Monats nach Bekanntgabe einzulegen.', abs: 'an', art: 'bescheid', wort: 'Einspruch', norm: '§§ 347, 355 AO',
    extra: [['nicht als Kindergeld-Bescheid der Familienkasse erkannt', (t, vs) => !/Kindergeld|Familienkasse/.test(vs)]] },
  { id: 'Finanzamt × Steuerbescheid mit Kindergeld-Prüfung', text: 'Finanzamt Musterstadt' + adr + 'Bescheid für 2025 über Einkommensteuer\nFestgesetzt werden 1.234,00 EUR\nDie Freibeträge für Kinder sind günstiger als der Anspruch auf Kindergeld.\nRechtsbehelfsbelehrung\nDer Bescheid kann mit dem Einspruch angefochten werden. Der Einspruch ist innerhalb eines Monats nach Bekanntgabe einzulegen.', abs: 'an', art: 'bescheid', wort: 'Einspruch', norm: '§§ 347, 355 AO',
    extra: [['nicht als Kindergeld-Bescheid der Familienkasse erkannt', (t, vs) => !/Kindergeld-Bescheid|Familienkasse/.test(vs)]] },
  // Fehlende Rechtsbehelfsbelehrung (§ 66 Abs. 2 SGG): SoLo rechnet beim Jobcenter mit dem frühesten Ende (1 Monat) – das ist nie zu spät;
  // ist diese Frist vorbei, nennt SoLo das Jahr. Bei einer anderen Stelle ohne Belehrung: keine erfundene Frist.
  { id: 'Jobcenter × Bescheid ohne Belehrung', text: JC, abs: 'jc', art: 'bescheid', wort: 'Widerspruch', norm: '§ 66 Abs. 2 SGG (frühestes Ende genannt)' },
  { id: 'Jobcenter × alter Bescheid ohne Belehrung', text: JC.replace(DATUM, ALT), datum: ALT, abs: 'jc', art: 'bescheid', wort: null, norm: '§ 66 Abs. 2 SGG',
    extra: [['nennt das Jahr bei fehlender Belehrung, kein „nicht mehr möglich“', (t) => /Rechtsbehelfsbelehrung“ oder ist er falsch\? Dann hast du ein Jahr Zeit|Rechtsbehelfsbelehrung“ oder ist er falsch\? Dann haben Sie ein Jahr Zeit/.test(t) && !/nicht mehr möglich|zu spät/i.test(t)],
      ['„Überprüfung beantragen“ angeboten', (t) => /Überprüfung beantragen/.test(t)]] },
  { id: 'Rentenversicherung × Bescheid ohne Belehrung', text: 'Deutsche Rentenversicherung Musterland' + adr + 'Rentenbescheid\nRente wegen Alters\nZahlbetrag 980,12 EUR', abs: 'an', art: 'bescheid', wort: null, norm: '§ 66 Abs. 2 SGG',
    extra: [['keine erfundene Frist, Hinweis „heißt nicht, dass es keine gibt“', (t) => /Keine Frist gefunden/.test(t) && /Das heißt nicht, dass es keine gibt/.test(t)]] },
  // Einspruchsentscheidung der Familienkasse (Kindergeld): nur Klage beim Finanzgericht, 1 Monat (§ 348 Nr. 1 AO, § 47 Abs. 1 FGO)
  { id: '[esb-klage] Familienkasse × Einspruchsentscheidung', text: 'Familienkasse Musterstadt' + adr + 'Kindergeldnummer 123FK456789\nEinspruchsentscheidung\n\nIhr Einspruch vom ' + VORHER + ' gegen den Bescheid über die Aufhebung der Festsetzung des Kindergeldes vom ' + ALT + ' wird als unbegründet zurückgewiesen.\nRechtsbehelfsbelehrung\nGegen diese Einspruchsentscheidung kann Klage beim Finanzgericht Musterland erhoben werden. Die Klage ist innerhalb eines Monats nach Bekanntgabe zu erheben.', abs: 'fk', art: 'kg', esb: true, wort: 'Klage', norm: '§ 348 Nr. 1 AO, § 47 Abs. 1 FGO',
    extra: [['Hinweis: kein neuer Einspruch, Klage beim Finanzgericht', (t, vs, erg) => /Ein neuer Einspruch ist dagegen nicht möglich/.test(erg) && /Finanzgericht/.test(erg) && !/Einspruch bis/.test(t)]] },
  // Erkennbar vollständiger Bescheid ohne Rechtsbehelfsbelehrung (Grußformel am Ende, keine Seite fehlt): frühestes Ende (1 Monat) als Frist,
  // dazu der Hinweis auf die Jahresfrist (§ 66 Abs. 2 SGG, § 58 Abs. 2 VwGO, § 356 Abs. 2 AO). rbFehlt: Hinweis erwartet.
  { id: 'Jobcenter × vollständiger Bescheid ohne Belehrung', text: JC + GRUSS('Ihr Jobcenter Musterstadt'), abs: 'jc', art: 'bescheid', wort: 'Widerspruch', rbFehlt: true, norm: '§ 66 Abs. 2 SGG' },
  { id: 'Wohngeldstelle × vollständiger Bescheid ohne Belehrung', text: 'Stadt Musterstadt\nWohngeldstelle' + adr + 'Wohngeldbescheid\nWohngeld monatlich 188,00 EUR\nSeite 2 von 2' + GRUSS('Ihre Wohngeldstelle'), abs: 'wg', art: 'bescheid', wort: 'Widerspruch', rbFehlt: true, norm: '§ 58 Abs. 2 VwGO' },
  { id: 'Pflegekasse × vollständiger Bescheid ohne Belehrung', text: 'Muster-Pflegekasse' + adr + 'Bescheid über Ihren Antrag auf Leistungen der Pflegeversicherung\nWir bewilligen Ihnen Pflegegrad 2.' + GRUSS('Ihre Pflegekasse'), abs: 'pk', art: 'pflege', wort: 'Widerspruch', rbFehlt: true, norm: '§ 66 Abs. 2 SGG' },
  { id: 'Rentenversicherung × vollständiger Bescheid ohne Belehrung', text: 'Deutsche Rentenversicherung Musterland' + adr + 'Rentenbescheid\nRente wegen Alters\nZahlbetrag 980,12 EUR' + GRUSS('Deutsche Rentenversicherung'), abs: 'an', art: 'bescheid', wort: null, rbFehlt: true, norm: '§ 66 Abs. 2 SGG',
    extra: [['keine erfundene Frist', (t) => /Keine Frist gefunden/.test(t)]] },
  // Nicht sicher erkennbar: Seite 1 von 2 (Belehrung vielleicht auf Seite 2), Verweis auf die Rückseite, ohne Grußformel → kein Hinweis
  { id: 'Jobcenter × Seite 1 von 2 ohne Belehrung', text: JC + '\nSeite 1 von 2' + GRUSS('Ihr Jobcenter Musterstadt'), abs: 'jc', art: 'bescheid', wort: 'Widerspruch', norm: '§ 66 Abs. 2 SGG (nicht sicher)' },
  { id: 'Jobcenter × Verweis auf Rückseite', text: JC + '\nBitte beachten Sie die Hinweise auf der Rückseite.' + GRUSS('Ihr Jobcenter Musterstadt'), abs: 'jc', art: 'bescheid', wort: 'Widerspruch', norm: '§ 66 Abs. 2 SGG (nicht sicher)' },
  // Unabhängige Prüfung PR #305: kein Hinweis bei Anhörung (§ 24 SGB X; auch mit „…bescheid“ im Betreff – das ist keine Entscheidung),
  // Absicht/Plan, Verweis auf weitere Teile (umseitig, Erläuterungen, „Seite 1“ ohne „von“)
  { id: '[anh-kein-bescheid] Jobcenter × Anhörung zum beabsichtigten Aufhebungsbescheid', text: 'Jobcenter Musterstadt' + adr + 'Anhörung zum beabsichtigten Aufhebungsbescheid\n\nWir beabsichtigen, den Bewilligungsbescheid vom ' + ALT + ' aufzuheben. Sie haben Gelegenheit, sich bis zum ' + FRIST + ' zu äußern (§ 24 SGB X).' + GRUSS('Ihr Jobcenter Musterstadt'), abs: 'jc', art: 'anh', wort: null, norm: '§ 24 SGB X',
    extra: [['Frist aus dem Brief: ' + FRIST, (t, vs, erg) => erg.includes(FRIST)]] },
  { id: '[anh-kein-bescheid] Rentenversicherung × Anhörung vor Erlass eines Aufhebungsbescheids', text: 'Deutsche Rentenversicherung Musterland' + adr + 'Anhörung vor Erlass eines Aufhebungsbescheids\n\nSie können sich bis zum ' + FRIST + ' dazu äußern.' + GRUSS('Deutsche Rentenversicherung'), abs: 'an', art: 'anh', wort: null, norm: '§ 24 SGB X',
    extra: [['Frist aus dem Brief: ' + FRIST, (t, vs, erg) => erg.includes(FRIST)]] },
  { id: 'Jobcenter × Bescheid mit „geplant“', text: JC + '\nDie geplante Änderung ab Januar teilen wir Ihnen gesondert mit.' + GRUSS('Ihr Jobcenter Musterstadt'), abs: 'jc', art: 'bescheid', wort: 'Widerspruch', norm: '§ 66 Abs. 2 SGG (nicht sicher)' },
  { id: 'Jobcenter × Bescheid mit Verweis „umseitig“', text: JC + '\nDie Berechnung finden Sie umseitig.' + GRUSS('Ihr Jobcenter Musterstadt'), abs: 'jc', art: 'bescheid', wort: 'Widerspruch', norm: '§ 66 Abs. 2 SGG (nicht sicher)' },
  { id: 'Jobcenter × Bescheid mit „Erläuterungen auf Seite 2“', text: JC + '\nErläuterungen auf Seite 2.' + GRUSS('Ihr Jobcenter Musterstadt'), abs: 'jc', art: 'bescheid', wort: 'Widerspruch', norm: '§ 66 Abs. 2 SGG (nicht sicher)' },
  { id: 'Jobcenter × Bescheid mit „Seite 1“ ohne „von“', text: JC + '\nSeite 1' + GRUSS('Ihr Jobcenter Musterstadt'), abs: 'jc', art: 'bescheid', wort: 'Widerspruch', norm: '§ 66 Abs. 2 SGG (nicht sicher)' },
  // Erinnerung und Aufforderung zum Weiterbewilligungsantrag: keine Entscheidung, keine Widerspruchsfrist (Mitwirkung; Frist aus dem Brief).
  // Gegenproben: echte Bescheide mit Hinweis auf den Weiterbewilligungsantrag bleiben Bescheide (unabhängige Prüfung PR #305)
  { id: '[jc-erinnerung] Jobcenter × Erinnerung: Bewilligungsbescheid läuft aus', text: 'Jobcenter Musterstadt' + adr + 'Erinnerung: Ihr Bewilligungsbescheid läuft am ' + TERMIN + ' aus\n\nBitte stellen Sie rechtzeitig einen Weiterbewilligungsantrag.' + GRUSS('Ihr Jobcenter Musterstadt'), abs: 'jc', art: 'mit', wort: null, norm: 'kein Verwaltungsakt' },
  { id: '[jc-erinnerung] Jobcenter × Weiterbewilligungsantrag – Bescheid erst nach Vorlage', text: 'Jobcenter Musterstadt' + adr + 'Weiterbewilligungsantrag – Bescheid erst nach Vorlage\n\nBitte reichen Sie den Weiterbewilligungsantrag bis zum ' + FRIST + ' ein. Ihr Bescheid wird erst danach erteilt.' + GRUSS('Ihr Jobcenter Musterstadt'), abs: 'jc', art: 'mit', wort: null, norm: '§ 37 SGB II (Antrag), §§ 60, 66 SGB I',
    extra: [['Frist aus dem Brief: ' + FRIST, (t, vs, erg) => erg.includes(FRIST)]] },
  { id: '[jc-erinnerung] Jobcenter × Mitwirkung mit langem Abstand „reichen Sie … ein“', text: 'Jobcenter Musterstadt' + adr + 'Fehlende Nachweise\n\nBitte reichen Sie die Kontoauszüge der letzten drei Monate und die Lohnabrechnungen für Oktober und November 2026 bis zum ' + FRIST + ' ein.' + GRUSS('Ihr Jobcenter Musterstadt'), abs: 'jc', art: 'mit', wort: null, norm: '§ 60 SGB I',
    extra: [['Frist aus dem Brief: ' + FRIST, (t, vs, erg) => erg.includes(FRIST)]] },
  { id: '[jc-erinnerung] Gegenprobe: Bewilligungsbescheid mit Hinweis auf Weiterbewilligungsantrag', text: JC + '\nBitte stellen Sie rechtzeitig vor Ende des Bewilligungszeitraums einen Weiterbewilligungsantrag.' + RB_W, abs: 'jc', art: 'bescheid', wort: 'Widerspruch', norm: '§ 84 Abs. 1 SGG' },
  { id: '[jc-erinnerung] Gegenprobe: Bewilligungsbescheid ohne Belehrung mit Hinweis auf Weiterbewilligungsantrag', text: JC + '\nBitte reichen Sie den Weiterbewilligungsantrag rechtzeitig ein.', abs: 'jc', art: 'bescheid', wort: 'Widerspruch', norm: '§ 66 Abs. 2 SGG (frühestes Ende)' },
  { id: '[jc-erinnerung] Gegenprobe: Ablehnungsbescheid', text: 'Jobcenter Musterstadt' + adr + 'Bescheid\nIhr Antrag auf Weiterbewilligung von Grundsicherungsgeld wird abgelehnt.' + RB_W, abs: 'jc', art: 'bescheid', wort: 'Widerspruch', norm: '§ 84 Abs. 1 SGG' },
  { id: '[jc-erinnerung] Gegenprobe: Aufhebungs- und Erstattungsbescheid', text: 'Jobcenter Musterstadt' + adr + 'Aufhebungs- und Erstattungsbescheid\nDie Bewilligung wird ab 01.11.2026 aufgehoben. Zu erstatten sind 830,00 EUR. Reichen Sie künftig Änderungen sofort ein.' + RB_W, abs: 'jc', art: 'bescheid', wort: 'Widerspruch', norm: '§ 84 Abs. 1 SGG' },
  { id: '[jc-erinnerung] Gegenprobe: Erstattungsbescheid ohne Belehrung', text: 'Jobcenter Musterstadt' + adr + 'Erstattungsbescheid\nSie haben 412,00 EUR zu erstatten.', abs: 'jc', art: 'bescheid', wort: 'Widerspruch', norm: '§ 66 Abs. 2 SGG (frühestes Ende)' },
  { id: 'Jobcenter × mit Belehrung und Grußformel', text: JC + RB_W + GRUSS('Ihr Jobcenter Musterstadt'), abs: 'jc', art: 'bescheid', wort: 'Widerspruch', norm: '§ 84 Abs. 1 SGG' },
  // Gericht: Mahnbescheid und Vollstreckungsbescheid (Zustellung zählt, kein Briefdatum)
  { id: 'Mahngericht × Mahnbescheid', text: 'Amtsgericht Musterstadt\n– Mahngericht –\nGeschäftsnummer 26-1234567-0-1\nDatum ' + DATUM + '\nMahnbescheid\nAntragsteller: Stadtwerke Muster GmbH\nAntragsgegner: Gisela Beispiel\nHauptforderung 310,55 EUR\nDas Gericht hat nicht geprüft, ob dem Antragsteller der Anspruch zusteht.\nSie können innerhalb von zwei Wochen seit der Zustellung Widerspruch erheben.', abs: 'an', art: 'mb', wort: null, norm: '§ 692 Abs. 1 Nr. 3 ZPO',
    extra: [['Widerspruch innerhalb von 2 Wochen ab Zustellung', (t, vs, erg) => /Widerspruch am besten innerhalb von 2 Wochen ab Zustellung/.test(erg)]] },
  { id: 'Mahngericht × Vollstreckungsbescheid', text: 'Amtsgericht Musterstadt\n– Mahngericht –\nGeschäftsnummer 26-1234567-0-1\nDatum ' + DATUM + '\nVollstreckungsbescheid\nauf der Grundlage des Mahnbescheids vom ' + VORHER + '\nGegen diesen Vollstreckungsbescheid können Sie innerhalb von zwei Wochen Einspruch einlegen.', abs: 'an', art: 'vb', wort: null, norm: '§§ 700, 339 ZPO',
    extra: [['Einspruch nur innerhalb von 2 Wochen ab Zustellung', (t, vs, erg) => /Einspruch nur innerhalb von 2 Wochen ab Zustellung/.test(erg)]] },
  // Kein Rechtsbehelf: Anhörung und Mitwirkung (Frist im Brief)
  { id: 'Jobcenter × Mitwirkung', text: 'Jobcenter Musterstadt' + adr + 'Aufforderung zur Mitwirkung\nBitte reichen Sie bis zum ' + FRIST + ' die Kontoauszüge ein.\n§§ 60, 66 SGB I', abs: 'jc', art: 'mit', wort: null, norm: '§§ 60, 66 SGB I',
    extra: [['Frist aus dem Brief', (t, vs, erg) => erg.includes(FRIST)]] }
];
// Feste Musterbriefe (Punkt 7): test/erweiterungen/muster/feste/
const MUSTER = [
  { id: 'Muster Pflegekasse: Bescheid mit Gutachten', text: muster('pk-bescheid-mit-gutachten.txt'), abs: 'pk', art: 'pflege', wort: 'Widerspruch', norm: '§ 84 Abs. 1 SGG',
    extra: [['Gutachten unvollständig (nur Bereich 1): Ergebnis gesperrt, Hinweis auf fehlende Bewertungen', (t, vs, erg, a) => !a.d.querySelector('#pf-erg .big') && /Es fehlen noch Bewertungen|Bitte zuerst die erkannten Werte prüfen/.test(a.$('pf-erg').textContent)]] },
  { id: 'Muster Pflegekasse: Bescheid ohne Gutachten', text: muster('pk-bescheid-ohne-gutachten.txt'), abs: 'pk', art: 'pflege', wort: 'Widerspruch', norm: '§ 84 Abs. 1 SGG',
    extra: [['kein Ergebnis-Block, keine Punkte als Aussage', (t, vs, erg, a) => !a.d.querySelector('#pf-erg .big') && !/von 100 Punkten/.test(t)]] },
  { id: 'Muster Pflegekasse: Einladung zur Begutachtung', text: muster('pk-einladung-begutachtung.txt'), abs: 'pk', art: 'termin', wort: null, norm: '§ 18 SGB XI (kein Bescheid)',
    extra: [['Termin am ' + TERMIN, (t, vs, erg) => erg.includes('Termin am ' + TERMIN)], ['Hinweise zur Begutachtung', (t, vs, erg, a) => !!a.d.querySelector('#elErg .pp-pk-termin')]] },
  // Einladung zur telefonischen Begutachtung (§ 142a SGB XI): Termin, keine Frist, kein Rechtsbehelf
  { id: 'Medizinischer Dienst: Einladung telefonische Begutachtung', text: 'Medizinischer Dienst Musterland' + adr + 'Ankündigung einer telefonischen Begutachtung\n\nIhre Pflegekasse hat uns beauftragt, ein Gutachten zur Feststellung der Pflegebedürftigkeit zu erstellen.\nDie Begutachtung führen wir als strukturiertes Telefoninterview durch. Unsere Gutachterin ruft Sie\nam ' + TERMIN + ' zwischen 9:00 und 11:00 Uhr\nunter der Nummer an, die Sie im Antrag angegeben haben.\nWünschen Sie stattdessen eine Begutachtung in Ihrer Wohnung, teilen Sie uns das bitte mit.', abs: 'pk', art: 'termin', wort: null, norm: '§ 142a SGB XI (kein Bescheid, keine Frist)',
    extra: [['Termin am ' + TERMIN, (t, vs, erg) => erg.includes('Termin am ' + TERMIN)], ['Hinweise für das Telefon, kein Rechtsbehelf', (t, vs, erg, a) => !!a.d.querySelector('#elErg .pp-pk-telefon') && /noch kein Bescheid/.test(erg) && !/Widerspruch bis|Klage bis|Einspruch bis/.test(t)]] },
  { id: 'Muster Rentenversicherung: Rentenbescheid', text: muster('drv-rentenbescheid.txt'), abs: 'an', art: 'bescheid', wort: 'Widerspruch', norm: '§ 84 Abs. 1 SGG' },
  { id: 'Muster Rentenversicherung: Anhörung', text: muster('drv-anhoerung.txt'), abs: 'an', art: 'anh', wort: null, norm: '§ 24 SGB X',
    extra: [['Frist aus dem Brief: ' + FRIST, (t, vs, erg) => erg.includes(FRIST)], ['erklärt: Anhörung ist noch keine Entscheidung', (t, vs, erg) => /Anhörung/.test(erg)]] },
  { id: 'Muster Rentenversicherung: Widerspruchsbescheid', text: muster('drv-widerspruchsbescheid.txt'), abs: 'an', art: 'bescheid', wsb: true, wort: 'Klage', norm: '§ 87 SGG' },
  { id: 'Muster Sozialamt: Widerspruchsbescheid', text: muster('sa-widerspruchsbescheid.txt'), abs: 'sa', art: 'bescheid', wsb: true, wort: 'Klage', norm: '§ 87 SGG' }
];
const FAELLE = MATRIX.concat(MUSTER);

// ---------- 1. Erkennung (ohne Oberfläche) ----------
for (const x of FAELLE) {
  const v = L.vorschlag(x.text, null);
  ok(`Erkennung: ${x.id}: Stelle ${x.abs}, Art ${x.art}`, v.absender === x.abs && v.art === x.art && v.sicher, v);
  ok(`Erkennung: ${x.id}: ${x.wsb ? '' : 'kein '}Widerspruchsbescheid`, (L.unterart(x.text) === 'wsb') === !!x.wsb, L.unterart(x.text));
  ok(`Erkennung: ${x.id}: ${x.esb ? '' : 'keine '}Einspruchsentscheidung`, (L.unterart(x.text) === 'esb') === !!x.esb, L.unterart(x.text));
  ok(`Erkennung: ${x.id}: Briefdatum ${x.datum || DATUM}`, ['mb', 'vb'].includes(x.art) || L.lies(x.text, null).datum === iso(x.datum || DATUM), L.lies(x.text, null).datum);
}
for (const x of FAELLE) ok(`[rb-fehlt] Erkennung: ${x.id}: Bescheid ohne Belehrung ${x.rbFehlt ? '' : 'nicht '}sicher erkannt`, L.ohneBelehrung(x.text) === !!x.rbFehlt, L.ohneBelehrung(x.text));
ok('Erkennung: Einladung zur Begutachtung: Termin', (L.begutachtung(muster('pk-einladung-begutachtung.txt')) || {}).frist === TERMIN);
ok('Erkennung: Anhörung: Frist im Brief', (L.fristFuer(muster('drv-anhoerung.txt'), 'anh') || {}).frist === FRIST);

// ---------- 2. Oberfläche: angezeigter Rechtsbehelf und Frist ----------
function app(html) {
  const errors = [], mem = { 'lotse.ack': '1' };
  const dom = new JSDOM('<!doctype html><html><head><meta charset="utf-8"></head><body>' + html + '</body></html>', {
    runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://solo.test/#start',
    beforeParse(w) {
      w.__SOLO_TEST__ = true; w.HTMLElement.prototype.scrollIntoView = function () {}; w.scrollTo = function () {}; w.confirm = () => true;
      Object.defineProperty(w, 'crypto', { value: webcrypto, configurable: true });
      Object.defineProperty(w, 'localStorage', { value: { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; } }, configurable: true });
      Object.defineProperty(w.navigator, 'languages', { value: ['de-DE', 'de'], configurable: true });
      w.addEventListener('error', (e) => errors.push(String(e.error || e.message)));
    }
  });
  const w = dom.window, d = w.document, $ = (id) => d.getElementById(id);
  const klick = (el) => el && el.dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  const sichtbar = (el) => el && !el.closest('[hidden]');
  async function zurStart() { klick(d.querySelector('#appnav button[data-ansicht="start"]')); await warte(); klick($('goBriefe')); await warte(); }
  // Brief einlesen wie ein Nutzer (Brief-Seite, Text einfügen, „Ja“), dann das gefundene Datum bestätigen
  async function brief(text) {
    if ($('v-briefe').hidden) await zurStart();
    if ($('briefKacheln').hidden) { klick($('briefZurueck')); await warte(); }
    if ($('v-briefe').hidden || $('briefKacheln').hidden) await zurStart();
    klick($('elPaste')); $('elText').value = text; klick($('elLesen')); await warte(10);
    const vs = $('elVs') ? $('elVs').textContent.replace(/\s+/g, ' ') : '';
    klick($('elJa')); await warte(10);
    for (let i = 0; i < 4; i++) { await warte(10); d.querySelectorAll('.pp-datum-ok').forEach((x) => { if (sichtbar(x) && x.isConnected) klick(x); }); }
    await warte(10);
    return vs;
  }
  const text = (wurzel) => {
    const out = [], tw = d.createTreeWalker(wurzel || $('v-briefe'), 4);
    for (let t = tw.nextNode(); t; t = tw.nextNode()) { if (t.parentElement.closest('textarea, script, style, [hidden], option')) continue; const s = t.nodeValue.replace(/\s+/g, ' ').trim(); if (s) out.push(s); }
    return out.join(' | ');
  };
  return { w, d, $, brief, text, errors };
}

(async () => {
  for (const [name, opt] of [['SoLo Start', { variante: 'solo', umfang: 'start' }], ['SoLo Pflege & Rente', { variante: 'pflege' }]]) {
    const a = app(render(opt).html); await warte(60);
    for (const x of FAELLE) {
      const T = (s) => `[${name}] ${x.id} (${x.norm}): ${s}`;
      const vs = await a.brief(x.text);
      const t = a.text(), erg = a.text(a.$('elErg'));
      const gezeigt = [...new Set(t.match(/(Widerspruch|Einspruch|Klage) bis \d\d\.\d\d\.\d{4}/g) || [])];
      if (x.wort) ok(T(`„${x.wort} bis ${ENDE}“ und kein anderer Rechtsbehelf`), gezeigt.length === 1 && gezeigt[0] === `${x.wort} bis ${ENDE}`, [gezeigt, vs.slice(-80)]);
      else ok(T('kein „Widerspruch/Einspruch/Klage bis <Datum>“'), gezeigt.length === 0, gezeigt);
      ok(T(x.rbFehlt ? '[rb-fehlt] Hinweis: ohne Belehrung meist ein Jahr, sicherer 1 Monat' : 'kein Hinweis auf fehlende Belehrung'), [...a.d.querySelectorAll('#v-briefe .pp-rb-fehlt')].some((e) => !e.closest('[hidden]')) === !!x.rbFehlt && (!x.rbFehlt || /meist ein Jahr \(§ 66 Abs\. 2 SGG \/ § 58 Abs\. 2 VwGO \/ § 356 Abs\. 2 AO\)\. Sicherer ist es, innerhalb eines Monats zu handeln\./.test(t)), t.slice(0, 600));
      if (x.wsb) ok(T('Hinweis: nur noch Klage, kein Widerspruchsschreiben'), /Ein neuer Widerspruch ist dagegen nicht möglich/.test(t) && /Rechtsantragstelle/.test(t));
      for (const [was, pruef] of x.extra || []) ok(T(was), pruef(t, vs, erg, a), [vs.slice(-80), erg.slice(0, 300)]);
    }
    ok(`[${name}] ohne Skriptfehler`, !a.errors.length, a.errors);
  }
  console.log(f ? `\n${f} von ${n} Prüfungen fehlgeschlagen` : `[rechtsbehelf-matrix] Briefart × Stelle → Rechtsbehelf und Frist, feste Musterbriefe: alle ${n} Prüfungen bestanden`);
  process.exit(f ? 1 : 0);
})();
