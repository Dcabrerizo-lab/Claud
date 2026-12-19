// Feste Ausfüllhilfen für die 5 häufigsten Anträge (docs/ERWEITERUNGEN-PLAN.md Punkt 9, Entscheidung David 02.12.2026).
// NUR DATEN (Texte, Quellen, Feld-Zuordnung). Anzeige und Logik: src/ausfuellhilfe.js. Doku: docs/AUSFUELLHILFE.md.
//
// Aufbau
//  QUELLEN[key] = { titel, von, stand, url, abruf }    amtliche Quelle mit Fassung/Stand und Abrufdatum
//  ANTRAEGE[id] = {
//    leistung      Karten-ID aus src/rules.js (ggeld, wohngeld, kiz, pflege, gsa)
//    titel, stelle Texte [Deutsch, Einfache Sprache]
//    formular      { titel, url, stand, q } amtliche Formularseite (keine mitgelieferten Vordrucke)
//    land          optional: { BY: {...} } Formularseite je Bundesland; ohne Eintrag gilt landHinweis
//    online        optional { url, text }
//    vordrucke     { KÜRZEL: { name, stand, q } } die erklärten Vordrucke mit Fassung
//    jetzt         [{ t: [de, einfach], q: [Quellen] }] „Das zählt jetzt“
//    abschnitte    [{ id, titel, vordruck, nr, wenn?, fragen: [Frage] }]
//  }
//  Frage = { id, nr, titel, was, unterlage?, fehler?, q: [Quellen], felder?: [{ w: Wert-Schlüssel, pdf?: PDF-Feldname }] }
//    Texte immer als [Deutsch, Einfache Sprache]. nr = Nummer im amtlichen Vordruck (bei Wohngeld: Bayern).
//    felder: Werte aus dem Check zum Abschreiben (src/ausfuellhilfe.js WERTE). pdf = Name des Formularfelds im amtlichen
//    PDF (ausgelesen am 03.12.2026 mit pypdf aus den Vordrucken der Bundesagentur, Fassung 10/2026) – Grundlage für den
//    späteren Baustein „PDF direkt ausfüllen“ (Punkt 10). Ja/Nein-Knöpfe (rbtn…: Werte /0 und /1) sind bewusst NICHT
//    zugeordnet: welcher Wert „Ja“ ist, muss Punkt 10 am Vordruck prüfen.
//  wenn: Schlüssel aus src/ausfuellhilfe.js BEDINGUNG (Abschnitt nur zeigen, wenn er nach den Angaben gebraucht wird; ohne Check: immer).
//
// Inhalte sind Recht: jede Aussage steht in der genannten Quelle (abgerufen am 03.12.2026). Keine Beträge und Grenzen aus dem
// Gedächtnis; wo die Quelle eine Zahl nennt, nennt die Hilfe die Stelle im Formular statt der Zahl (ändert sich mit dem Vordruck).
// Prüfung: unabhängige Prüfung (Fable) vor der Freischaltung, Liste im Bericht und in docs/AUSFUELLHILFE.md.
var AusfuellhilfeDaten = (function () {
  'use strict';
  var ABRUF = '2026-12-03';
  var BA = 'Bundesagentur für Arbeit';
  var FK = 'Familienkasse der Bundesagentur für Arbeit';
  var STMB = 'Bayerisches Staatsministerium für Wohnen, Bau und Verkehr';
  var BMG = 'Bundesministerium für Gesundheit (gesund.bund.de)';
  var GII = 'Bundesministerium der Justiz (gesetze-im-internet.de)';
  var Q = {
    baHA: { titel: 'Hauptantrag Grundsicherungsgeld (HA)', von: BA, stand: '10/2026', url: 'https://www.arbeitsagentur.de/datei/antrag-sgb2_ba042689.pdf' },
    baAH: { titel: 'Ausfüllhinweise Grundsicherungsgeld', von: BA, stand: '10/2026 (Sonstige Wohnkosten: 11/2026)', url: 'https://www.arbeitsagentur.de/grundsicherung/ausfuellhinweise' },
    baKDU: { titel: 'Anlage KDU (Unterkunft und Heizung)', von: BA, stand: '10/2026', url: 'https://www.arbeitsagentur.de/datei/anlagekdu_ba032980.pdf' },
    baEK: { titel: 'Anlage EK (Einkommen)', von: BA, stand: '10/2026', url: 'https://www.arbeitsagentur.de/datei/anlageek_ba032960.pdf' },
    baVM: { titel: 'Anlage VM (Vermögen)', von: BA, stand: '10/2026', url: 'https://www.arbeitsagentur.de/datei/anlagevm_ba033055.pdf' },
    baKI: { titel: 'Anlage KI (Kind unter 15 Jahren)', von: BA, stand: '10/2026', url: 'https://www.arbeitsagentur.de/datei/anlageki_ba033000.pdf' },
    baWEP: { titel: 'Anlage WEP (weitere Person ab 15 Jahren)', von: BA, stand: '10/2026', url: 'https://www.arbeitsagentur.de/datei/anlagewep_ba033100.pdf' },
    baSeite: { titel: 'Downloads: Formulare Grundsicherungsgeld', von: BA, stand: 'Seite ohne Datum, Vordrucke 10/2026', url: 'https://www.arbeitsagentur.de/arbeitslos-arbeit-finden/downloads-arbeitslos-arbeit-finden' },
    sgb2_37: { titel: '§ 37 SGB II (Antragserfordernis)', von: GII, stand: 'geltende Fassung', url: 'https://www.gesetze-im-internet.de/sgb_2/__37.html' },
    sgb1_16: { titel: '§ 16 SGB I (Antragstellung)', von: GII, stand: 'geltende Fassung', url: 'https://www.gesetze-im-internet.de/sgb_1/__16.html' },
    // § 36 SGB I (Handlungsfähigkeit ab 15, kann vom gesetzlichen Vertreter eingeschränkt werden) und § 13 Abs. 1 S. 3 SGB X (Vollmacht auf Verlangen
    // schriftlich nachweisen): ergänzt nach der Fable-Rechtsprüfung 14.12.2026, Abruf 14.12.2026
    sgb1_36: { titel: '§ 36 SGB I (Handlungsfähigkeit)', von: GII, stand: 'geltende Fassung', url: 'https://www.gesetze-im-internet.de/sgb_1/__36.html', abrufEigen: '2026-12-14' },
    sgb10_13: { titel: '§ 13 SGB X (Bevollmächtigte und Beistände)', von: GII, stand: 'geltende Fassung', url: 'https://www.gesetze-im-internet.de/sgb_10/__13.html', abrufEigen: '2026-12-14' },
    fkSeite: { titel: 'Formulare Kinderzuschlag', von: FK, stand: 'Seite ohne Datum', url: 'https://www.arbeitsagentur.de/familie-und-kinder/downloads-familie-und-kinder/formulare-kinderzuschlag' },
    fkKiz1: { titel: 'Antrag auf Kinderzuschlag (KiZ 1)', von: FK, stand: 'September 2024 (Vorblatt: Januar 2025)', url: 'https://www.arbeitsagentur.de/datei/kiz1-antrag_ba036540.pdf' },
    fkAnA: { titel: 'Anlage Antragsteller(in) und Partner(in) (KiZ 1-AnA)', von: FK, stand: 'Juli 2026', url: 'https://www.arbeitsagentur.de/datei/kiz1-ana_ba034980.pdf' },
    fkAnK: { titel: 'Anlage Kind (KiZ 1-AnK)', von: FK, stand: 'Juli 2026', url: 'https://www.arbeitsagentur.de/datei/kiz1-ank_ba035005.pdf' },
    fkH: { titel: 'Ausfüllhinweise zum Antrag auf Kinderzuschlag (KiZ 1-H)', von: FK, stand: 'Juli 2026', url: 'https://www.arbeitsagentur.de/datei/kiz1-hinweise_ba036545.pdf' },
    bySeite: { titel: 'Wohngeld (mit Formularen und Hinweisen)', von: STMB, stand: 'Seite ohne Datum', url: 'https://www.stmb.bayern.de/wohnen/wohnraum_nutzen/wohngeld/index.php' },
    byMZ: { titel: 'Antrag auf Wohngeld – Mietzuschuss (Bayern)', von: STMB, stand: 'Januar 2023', url: 'https://www.stmb.bayern.de/assets/stmi/wohnen/wohngeld/35_mz_antrag_bildschirm.pdf' },
    byErl: { titel: 'Erläuterungen zum Antrag auf Mietzuschuss (Bayern)', von: STMB, stand: 'Januar 2023', url: 'https://www.stmb.bayern.de/assets/stmi/wohnen/wohngeld/35_mz_erl%C3%A4uterungen.pdf' },
    byNachweise: { titel: 'Hinweisblatt Nachweise zum Wohngeldantrag (Mietzuschuss)', von: STMB, stand: '07/2026', url: 'https://www.stmb.bayern.de/assets/stmi/wohnen/wohngeld/hinweisblatt_nachweise_f%C3%BCr_mietzuschuss.pdf' },
    wogg25: { titel: '§ 25 WoGG (Bewilligungszeitraum)', von: GII, stand: 'geltende Fassung', url: 'https://www.gesetze-im-internet.de/wogg/__25.html' },
    pfAntrag: { titel: 'Pflegeleistungen beantragen', von: BMG, stand: '08.06.2026', url: 'https://gesund.bund.de/pflegeleistungen-beantragen' },
    pfCheck: { titel: 'Checkliste Pflegebegutachtung', von: BMG, stand: '23.06.2026', url: 'https://gesund.bund.de/pflege/checkliste-pflegebegutachtung' },
    sgb11_33: { titel: '§ 33 SGB XI (Leistungsvoraussetzungen)', von: GII, stand: 'geltende Fassung', url: 'https://www.gesetze-im-internet.de/sgb_11/__33.html' },
    sgb11_18c: { titel: '§ 18c SGB XI (Entscheidung über den Antrag, Fristen)', von: GII, stand: 'geltende Fassung', url: 'https://www.gesetze-im-internet.de/sgb_11/__18c.html' },
    sgb11_7b: { titel: '§ 7b SGB XI (Beratungsangebot, Beratungsgutscheine)', von: GII, stand: 'geltende Fassung', url: 'https://www.gesetze-im-internet.de/sgb_11/__7b.html' },
    sgb12_46: { titel: '§ 46 SGB XII (Zusammenarbeit mit den Trägern der Rentenversicherung)', von: GII, stand: 'geltende Fassung', url: 'https://www.gesetze-im-internet.de/sgb_12/__46.html' },
    gsDRV: { titel: 'Die Grundsicherung für Bedürftige', von: 'Deutsche Rentenversicherung', stand: 'Seite ohne Datum', url: 'https://www.deutsche-rentenversicherung.de/DRV/DE/Rente/Allgemeine-Informationen/Rentenarten-und-Leistungen/Grundsicherung/grundsicherung_node.html' },
    gsBY: { titel: 'Sozialhilfe; Beantragung von Grundsicherung im Alter und bei Erwerbsminderung', von: 'BayernPortal (Freistaat Bayern)', stand: '24.10.2026', url: 'https://www.bayernportal.de/dokumente/leistung/295757274442' },
    sgb12_44: { titel: '§ 44 SGB XII (Antragserfordernis, Bewilligungszeitraum)', von: GII, stand: 'geltende Fassung', url: 'https://www.gesetze-im-internet.de/sgb_12/__44.html' }
  };
  Object.keys(Q).forEach(function (k) { Q[k].abruf = Q[k].abrufEigen || ABRUF; delete Q[k].abrufEigen; });

  // ===================================================================================================================
  // 1) Grundsicherungsgeld (Jobcenter): Hauptantrag HA 10/2026 und die wichtigsten Anlagen
  // ===================================================================================================================
  var ggeld = {
    leistung: 'ggeld',
    titel: ['Antrag auf Grundsicherungsgeld', 'Antrag auf Grundsicherungsgeld'],
    stelle: ['Beim Jobcenter. Der Antrag besteht aus dem Hauptantrag und Anlagen.', 'Beim Jobcenter. Es gibt einen Haupt-Antrag und Zusatz-Blätter (Anlagen).'],
    formular: { titel: 'Hauptantrag und Anlagen (Bundesagentur für Arbeit)', url: Q.baSeite.url, stand: '10/2026', q: 'baSeite' },
    online: { url: 'https://www.jobcenter.digital', text: ['Du kannst den Antrag auch online stellen und Nachweise dort hochladen: jobcenter.digital', 'Es geht auch online. Dort kannst du auch Fotos von Unterlagen hochladen: jobcenter.digital'], q: ['baHA'] },
    vordrucke: {
      HA: { name: 'Hauptantrag (HA)', stand: '10/2026', q: 'baHA' },
      KDU: { name: 'Anlage KDU', stand: '10/2026', q: 'baKDU' },
      EK: { name: 'Anlage EK', stand: '10/2026', q: 'baEK' },
      VM: { name: 'Anlage VM', stand: '10/2026', q: 'baVM' },
      KI: { name: 'Anlage KI', stand: '10/2026', q: 'baKI' },
      WEP: { name: 'Anlage WEP', stand: '10/2026', q: 'baWEP' }
    },
    jetzt: [
      { t: ['Der Antrag wirkt in der Regel auf den Ersten des Monats zurück, in dem du ihn stellst. Stell ihn deshalb noch in diesem Monat.', 'Das Geld gibt es meist ab dem 1. Tag des Monats, in dem du den Antrag stellst. Stell den Antrag deshalb noch in diesem Monat.'], q: ['baAH', 'sgb2_37'] },
      { t: ['Fehlt noch eine Unterlage, gib den Antrag trotzdem ab. Das Amt muss darauf hinwirken, dass unvollständige Angaben ergänzt werden.', 'Fehlt noch ein Papier? Gib den Antrag trotzdem ab. Das Amt sagt dir dann, was noch fehlt.'], q: ['sgb1_16'] },
      { t: ['Leg nur Kopien bei, keine Originale. In Kontoauszügen darfst du nur bei Ausgaben besonders persönliche Angaben schwärzen (zum Beispiel Partei, Religion, Gesundheit); Betrag und Art der Buchung müssen erkennbar bleiben. Einnahmen nie schwärzen.', 'Gib nur Kopien ab. Keine Original-Papiere. Auf Konto-Auszügen darfst du bei Ausgaben sehr persönliche Angaben schwarz machen. Zum Beispiel den Namen von einer Partei oder Kirche. Der Betrag muss lesbar bleiben. Einnahmen nie schwarz machen.'], q: ['baHA', 'baAH'] }
    ],
    abschnitte: [
      { id: 'a', titel: ['Persönliche Daten', 'Angaben zu dir'], vordruck: 'HA', nr: 'A, Nr. 1–22', fragen: [
        { id: 'name', nr: '1–4', titel: ['Name, Geburtsdatum, Geburtsname', 'Name und Geburtstag'],
          was: ['Dein Vorname, Nachname und Geburtsdatum wie im Ausweis. Geburtsname nur, wenn du früher anders hießt.', 'Schreib deinen Namen wie im Ausweis. Und deinen Geburtstag. Hattest du früher einen anderen Nachnamen? Dann schreib ihn auch auf.'],
          unterlage: ['Personalausweis oder Pass', 'Ausweis oder Pass'],
          q: ['baHA'], felder: [{ w: 'vorname', pdf: 'txtfPersonVorname' }, { w: 'nachname', pdf: 'txtfPersonNachname' }, { w: 'geb', pdf: 'datePersonGebDatum' }] },
        { id: 'anschrift', nr: '9–16', titel: ['Anschrift und Telefon', 'Adresse und Telefon'],
          was: ['Wo du wohnst. Ohne festen Wohnsitz: Nr. 15 mit Ja und bei Nr. 16, bei wem du wohnst. Die Telefonnummer ist freiwillig; damit kann das Jobcenter Fragen am Telefon klären.', 'Schreib deine Adresse auf. Du hast keine feste Wohnung? Dann kreuz bei Nr. 15 Ja an. Die Telefon-Nummer musst du nicht angeben. Mit Nummer kann das Amt dich anrufen, wenn es Fragen hat.'],
          q: ['baHA'], felder: [{ w: 'strasse', pdf: 'txtfPersonStr' }, { w: 'hausnr', pdf: 'txtfPersonHausNr' }, { w: 'plz', pdf: 'txtfPersonPlz' }, { w: 'ort', pdf: 'txtfPersonOrt' }, { w: 'tel', pdf: 'txtfPersonTel' }] },
        { id: 'konto', nr: '17–19', titel: ['Bankverbindung', 'Konto'],
          was: ['Kontoinhaber und IBAN (22 Stellen). Die IBAN steht auf dem Kontoauszug, im Online-Banking oder auf der Bankkarte. Ohne Konto: Jede Bank oder Sparkasse muss dir grundsätzlich ein Basiskonto einrichten; schreib bei Nr. 19, warum du keines eröffnen kannst.', 'Schreib auf, wem das Konto gehört. Und die IBAN. Die IBAN hat 22 Zeichen. Sie steht auf dem Konto-Auszug oder auf der Bank-Karte. Du hast kein Konto? Jede Bank muss dir ein einfaches Konto geben (Basis-Konto).'],
          fehler: ['IBAN unvollständig abgeschrieben. Zähl die Zeichen: In Deutschland sind es 22.', 'Ein Zeichen der IBAN fehlt. Zähl nach: Es sind 22 Zeichen.'],
          q: ['baHA', 'baAH'] },
        { id: 'nummern', nr: '20–21', titel: ['Rentenversicherungsnummer und Steuer-Identifikationsnummer', 'Renten-Nummer und Steuer-Nummer'],
          was: ['Die Renten- bzw. Sozialversicherungsnummer steht auf dem Sozialversicherungsausweis (sonst bei Rentenversicherung oder Krankenkasse erfragen). Die steuerliche Identifikationsnummer steht in der Lohnbescheinigung oder Steuererklärung (sonst beim Bundeszentralamt für Steuern erfragen).', 'Die Renten-Nummer steht auf dem Sozial-Versicherungs-Ausweis. Die Steuer-Nummer (Steuer-ID) steht auf der Lohn-Abrechnung oder dem Brief vom Steuer-Amt. Du findest sie nicht? Frag bei der Kranken-Kasse oder der Renten-Versicherung.'],
          q: ['baHA', 'baAH'] },
        { id: 'betreuung', nr: '22', titel: ['Betreuung oder Vollmacht', 'Betreuer oder Vollmacht'],
          was: ['Nur wenn eine gesetzliche Betreuerin, ein Betreuer, eine bevollmächtigte Person oder ein Vormund für dich handelt.', 'Hast du einen Betreuer vom Gericht? Oder hilft dir jemand mit Vollmacht? Dann kreuz Ja an.'],
          unterlage: ['Bestellungsurkunde, Vollmacht oder Betreuerausweis', 'Den Ausweis vom Betreuer oder die Vollmacht'],
          q: ['baHA'] }
      ] },
      { id: 'b', titel: ['Nationalität', 'Staats-Angehörigkeit'], vordruck: 'HA', nr: 'B, Nr. 23–28', fragen: [
        { id: 'aufenthalt', nr: '23–28', titel: ['Aufenthaltstitel und Asylbewerberleistungen', 'Aufenthalt'],
          was: ['Nur für Menschen ohne deutsche Staatsangehörigkeit wichtig: gültiger Aufenthaltstitel, Bezug von Asylbewerberleistungen, Verpflichtungserklärung. Wer Leistungen nach dem Asylbewerberleistungsgesetz bekommen kann, bekommt kein Grundsicherungsgeld.', 'Das ist nur wichtig, wenn du nicht Deutsche oder Deutscher bist. Du bekommst Asyl-Leistungen? Dann gibt es kein Grundsicherungs-Geld.'],
          unterlage: ['Aufenthaltstitel; beim BAMF-Bescheid reichen die Seiten mit Rechtsgrundlage und Gültigkeit', 'Den Aufenthalts-Titel. Vom Bescheid vom BAMF brauchst du nur die Seiten, auf denen steht, wie lange du bleiben darfst.'],
          q: ['baHA', 'baAH'] }
      ] },
      { id: 'c', titel: ['Ab wann?', 'Ab wann?'], vordruck: 'HA', nr: 'C, Nr. 29–31', fragen: [
        { id: 'ab', nr: '29–30', titel: ['Ab wann du Geld beantragst', 'Ab wann du Geld willst'],
          was: ['„Ab sofort“ heißt: in der Regel ab dem Ersten des Antragsmonats. Das Jobcenter braucht deshalb deine Angaben für den ganzen Monat. Du kannst auch einen späteren Tag angeben, zum Beispiel den Folgemonat.', '„Ab sofort“ heißt: meist ab dem 1. Tag von diesem Monat. Du kannst auch einen späteren Tag wählen.'],
          q: ['baHA', 'baAH'] }
      ] },
      { id: 'd', titel: ['Deine Lebenssituation', 'Wie du lebst'], vordruck: 'HA', nr: 'D, Nr. 32–50', fragen: [
        { id: 'famstand', nr: '32–33', titel: ['Familienstand', 'Familien-Stand'],
          was: ['Ledig, verheiratet, verwitwet usw. Bei „dauernd getrennt lebend“, „geschieden“ oder „aufgehobene Lebenspartnerschaft“ gehört die Anlage UH1 dazu (Unterhalt).', 'Bist du ledig, verheiratet, getrennt oder geschieden? Bei getrennt oder geschieden brauchst du noch das Blatt UH1.'],
          unterlage: ['Bei Unterhalt: Urteil, Beschluss, Urkunde des Jugendamts oder Vereinbarung; aus einem Scheidungsurteil nur den Unterhaltstitel', 'Gibt es einen Unterhalts-Beschluss? Dann leg ihn bei.'],
          q: ['baHA', 'baAH'] },
        { id: 'erwerbsfaehig', nr: '34', titel: ['Erwerbsfähig?', 'Kannst du arbeiten?'],
          was: ['Erwerbsfähig heißt: Du kannst gesundheitlich mindestens drei Stunden am Tag arbeiten, egal in welchem Beruf. Grundsicherungsgeld gibt es nur, wenn mindestens eine Person deiner Bedarfsgemeinschaft erwerbsfähig ist.', 'Kannst du jeden Tag 3 Stunden arbeiten? Egal welche Arbeit? Dann kreuz Ja an.'],
          q: ['baHA', 'baAH'] },
        { id: 'allein', nr: '35–38', titel: ['Alleinerziehend, schwanger, jünger als 25', 'Allein mit Kind, schwanger, unter 25'],
          was: ['Für eine Schwangerschaft kann es einen Mehrbedarf geben. Schwanger und nicht verheiratet: auch Anlage UH2. Unter 25 und ein Elternteil wohnt nicht bei dir: Anlage UH3.', 'Bist du schwanger? Dann kann es mehr Geld geben. Schwanger und nicht verheiratet: Du brauchst das Blatt UH2.'],
          unterlage: ['Schwangerschaft: Mutterpass oder ärztliche Bescheinigung (das Jobcenter nimmt keine Kopie zur Akte; Kosten für eine Bescheinigung übernimmt es nicht)', 'Schwanger: Zeig den Mutter-Pass.'],
          q: ['baHA', 'baAH'], felder: [{ w: 'entbindung' }] },
        { id: 'schule', nr: '39–41', titel: ['Schule, Studium, Ausbildung', 'Schule, Studium, Ausbildung'],
          was: ['Gehst du zur Schule, studierst du oder machst du eine Ausbildung? Dann prüft das Jobcenter, ob dir BAföG, Berufsausbildungsbeihilfe oder Ausbildungsgeld zusteht; das musst du dann nutzen. Kosten für Schulbücher und Arbeitshefte (Nr. 40) können übernommen werden, wenn die Schule sie vorgibt.', 'Gehst du zur Schule oder machst du eine Ausbildung? Dann sag es. Vielleicht gibt es dafür BAföG. Schul-Bücher kann das Amt bezahlen, wenn die Schule sie verlangt.'],
          unterlage: ['Schulbescheinigung, Immatrikulationsbescheinigung oder Ausbildungsvertrag; für Schulbücher Nachweis der Schule und Quittung mit ISBN', 'Bescheinigung von der Schule oder den Ausbildungs-Vertrag. Für Bücher: Quittung mit der ISBN-Nummer.'],
          q: ['baHA', 'baAH'] },
        { id: 'andere', nr: '42–43', titel: ['Andere Leistungen', 'Anderes Geld vom Amt'],
          was: ['Kreuz an, was du schon beantragt hast oder beantragen willst, zum Beispiel Wohngeld, Kindergeld, Kinderzuschlag, Arbeitslosengeld, Rente.', 'Hast du schon anderes Geld beantragt? Zum Beispiel Kinder-Geld oder Wohn-Geld? Dann kreuz es an.'],
          unterlage: ['Bescheide oder Anträge, soweit möglich', 'Die Briefe dazu, wenn du sie hast'],
          q: ['baHA'] },
        { id: 'mehrbedarf', nr: '44–47', titel: ['Ernährung, Behinderung, besonderer Bedarf', 'Krankheit, Behinderung, besondere Kosten'],
          was: ['Nr. 44: kostenaufwändige Ernährung aus medizinischen Gründen (Anlage MEB, Bescheinigung der Ärztin oder des Arztes). Nr. 45–46: Behinderung und Leistungen zur Teilhabe. Nr. 47: unabweisbarer besonderer Bedarf, zum Beispiel Kosten für den Umgang mit dem Kind bei getrennten Eltern (Anlage BB).', 'Brauchst du wegen einer Krankheit besonderes Essen? Dann brauchst du das Blatt MEB. Der Arzt füllt einen Teil aus. Hast du andere Kosten, die du nicht sparen kannst? Zum Beispiel Fahrten zu deinem Kind? Dann brauchst du das Blatt BB.'],
          fehler: ['Bedenken wegen einer Krankheit? Du kannst die Unterlagen in einem verschlossenen Umschlag abgeben; der Ärztliche Dienst des Jobcenters prüft sie.', 'Du willst die Krankheit nicht dem Sachbearbeiter zeigen? Gib die Papiere in einem geschlossenen Umschlag ab.'],
          q: ['baHA', 'baAH'] },
        { id: 'stationaer', nr: '48–50', titel: ['Krankenhaus, Heim, Haft', 'Krankenhaus oder Heim'],
          was: ['Nur wenn du jetzt oder bald in einer Einrichtung bist (zum Beispiel Krankenhaus, Reha, Justizvollzugsanstalt): Art und voraussichtliche Dauer angeben.', 'Bist du bald im Krankenhaus oder in einem Heim? Dann schreib auf, wo und wie lange.'],
          q: ['baHA', 'baAH'] }
      ] },
      { id: 'e', titel: ['Bisherige Lebenssituation', 'Was vorher war'], vordruck: 'HA', nr: 'E, Nr. 51–75', fragen: [
        { id: 'vorher', nr: '51–58', titel: ['Früher Grundsicherungsgeld oder Sozialhilfe?', 'Früher Geld vom Amt?'],
          was: ['Hast du in den letzten drei Jahren Bürgergeld, Grundsicherungsgeld oder Sozialhilfe beantragt oder bekommen? Dann Art, Zeitraum und die Stelle angeben.', 'Hast du in den letzten 3 Jahren Bürger-Geld, Grundsicherungs-Geld oder Sozial-Hilfe bekommen? Dann schreib auf, wann und von welchem Amt.'],
          q: ['baHA'] },
        { id: 'fuenf', nr: '59–73', titel: ['Die letzten fünf Jahre', 'Die letzten 5 Jahre'],
          was: ['Arbeit, Selbstständigkeit, Krankengeld oder Arbeitslosengeld, Freiwilligendienst, Pflege von Angehörigen in den letzten fünf Jahren. Trifft nichts zu, schreib bei Nr. 73, wovon du gelebt hast (zum Beispiel Hilfe von Verwandten, Ersparnisse).', 'Was hast du in den letzten 5 Jahren gemacht? Gearbeitet? Krankengeld bekommen? Wenn nichts davon: Schreib auf, wovon du gelebt hast.'],
          unterlage: ['Nachweise zu den Angaben (zum Beispiel Arbeitsvertrag, Bescheide)', 'Papiere dazu, zum Beispiel den Arbeits-Vertrag'],
          q: ['baHA'] },
        { id: 'dritte', nr: '61, 74–75', titel: ['Geld von anderen und Unfälle', 'Geld von anderen, Unfall'],
          was: ['Ansprüche gegen andere, zum Beispiel ausstehender Lohn, Schadensersatz, Erbschaft, Rückforderung einer Schenkung. Bei einem Unfall durch andere gehört die Anlage UF dazu.', 'Schuldet dir jemand Geld? Zum Beispiel Lohn oder ein Erbe? Dann kreuz Ja an. Hattest du einen Unfall, an dem jemand anderes schuld war? Dann brauchst du das Blatt UF.'],
          q: ['baHA', 'baAH'] }
      ] },
      { id: 'f', titel: ['Kranken- und Pflegeversicherung', 'Kranken-Kasse'], vordruck: 'HA', nr: 'F, Nr. 76–78', fragen: [
        { id: 'kv', nr: '76–78', titel: ['Krankenkasse', 'Kranken-Kasse'],
          was: ['Name der Krankenkasse. Zu Beginn kannst du eine gesetzliche Krankenkasse selbst wählen: dann innerhalb von zwei Wochen, am besten mit dem Antrag, eine Mitgliedsbescheinigung abgeben. Sonst bleibst du bei deiner bisherigen Kasse. Privat, freiwillig oder nicht versichert: Anlage SV.', 'Bei welcher Kranken-Kasse bist du? Du willst eine andere Kasse? Dann gib in den ersten 2 Wochen eine Bescheinigung von der neuen Kasse ab. Bist du privat versichert? Dann brauchst du das Blatt SV.'],
          unterlage: ['Aktueller Nachweis der Versicherung; ersatzweise Kopie der letzten Gesundheitskarte', 'Eine Kopie von deiner Kranken-Kassen-Karte'],
          q: ['baHA', 'baAH'] }
      ] },
      { id: 'g', titel: ['Wer wohnt bei dir?', 'Wer wohnt mit dir?'], vordruck: 'HA', nr: 'G, Nr. 79–81', fragen: [
        { id: 'mitwohnen', nr: '79–80', titel: ['Personen in der Wohnung', 'Wer wohnt mit dir?'],
          was: ['Wer mit dir wohnt, entscheidet über die Anlagen: Partnerin oder Partner und Kinder von 15 bis 24 Jahren je eine Anlage WEP, Kinder unter 15 je eine Anlage KI, Verwandte je eine Anlage HG (Eltern, wenn du selbst unter 25 bist: Anlage WEP). Bei anderen Mitbewohnern prüft das Jobcenter, ob es die Anlage VE braucht.', 'Wer wohnt mit dir? Für jede Person gibt es ein eigenes Blatt: für den Partner und Kinder ab 15 das Blatt WEP. Für Kinder unter 15 das Blatt KI.'],
          fehler: ['Für jedes Kind und jede Person ein eigenes Blatt. Ein Blatt für alle Kinder reicht nicht.', 'Jedes Kind braucht ein eigenes Blatt.'],
          q: ['baHA'], felder: [{ w: 'personen' }] },
        { id: 'kdu', nr: '81', titel: ['Kosten für Wohnung und Heizung', 'Kosten für die Wohnung'],
          was: ['Zahlst du Miete oder hast du Kosten für dein Eigentum? Dann Ja und die Anlage KDU ausfüllen (siehe unten).', 'Zahlst du Miete? Dann kreuz Ja an. Du brauchst dann das Blatt KDU.'],
          q: ['baHA'] }
      ] },
      { id: 'h', titel: ['Anlagen und Unterschrift', 'Zusatz-Blätter und Unterschrift'], vordruck: 'HA', nr: 'H und I, Nr. 82–85', fragen: [
        { id: 'immer', nr: 'H', titel: ['Was immer dazugehört', 'Was du immer brauchst'],
          was: ['Anlage VM einmal für die ganze Bedarfsgemeinschaft; Anlage EK für jede Person ab 15 Jahren; Kontoauszüge der letzten drei Monate von allen Konten aller Personen, vollständig und lückenlos. Anlage EKS bei Selbstständigkeit.', 'Das Blatt VM brauchst du einmal. Das Blatt EK für jede Person ab 15 Jahren. Dazu Konto-Auszüge von den letzten 3 Monaten. Von allen Konten.'],
          fehler: ['Kontoauszüge fehlen oder haben Lücken. Auch PayPal und andere Online-Konten zählen.', 'Es fehlen Konto-Auszüge. Auch PayPal ist ein Konto.'],
          q: ['baHA', 'baVM'] },
        { id: 'unterschrift', nr: '82–85', titel: ['Datum und Unterschrift', 'Datum und Unterschrift'],
          was: ['Mit der Unterschrift bestätigst du, dass alles stimmt. Änderungen (zum Beispiel neue Arbeit, Umzug, Einzug oder Auszug von Personen) musst du dem Jobcenter danach sofort melden. Bei Kindern unter 15 unterschreibt die sorgeberechtigte Person; ab 15 Jahren kann man in der Regel selbst unterschreiben.', 'Unterschreib den Antrag. Damit sagst du: Alles stimmt. Wenn sich später etwas ändert, sag es sofort dem Amt. Zum Beispiel bei neuer Arbeit oder Umzug. Ist die Person unter 15 Jahre alt, unterschreibt, wer das Sorge-Recht hat. Ab 15 Jahren kann man meistens selbst unterschreiben.'],
          q: ['baHA', 'sgb1_36'] }
      ] },
      { id: 'kdu', titel: ['Anlage KDU: Wohnung und Heizung', 'Blatt KDU: Wohnung'], vordruck: 'KDU', nr: 'Nr. 5–36', wenn: 'miete', fragen: [
        { id: 'unterkunft', nr: '5–18', titel: ['Wohnung: Adresse, Personen, Fläche', 'Wohnung: Adresse, Personen, Größe'],
          was: ['Adresse der Wohnung, wie viele Personen dort wohnen (du zählst mit), Zahl der Räume und die Fläche in Quadratmetern. Vermietest du einen Teil, steht das bei Nr. 16.', 'Schreib die Adresse auf. Wie viele Menschen wohnen dort? Du zählst mit. Wie groß ist die Wohnung? Das steht im Miet-Vertrag.'],
          unterlage: ['Mietvertrag', 'Miet-Vertrag'],
          fehler: ['Personenzahl: Mitbewohner, die nicht zur Familie gehören, zählen hier auch mit.', 'Zähl alle Menschen in der Wohnung. Auch Mitbewohner.'],
          q: ['baKDU'], felder: [{ w: 'strasse', pdf: 'txtfPersonStr' }, { w: 'hausnr', pdf: 'txtfPersonHausNr' }, { w: 'plz', pdf: 'txtfPersonPlz' }, { w: 'ort', pdf: 'txtfPersonOrt' }, { w: 'personen', pdf: 'numfUnterkunftAnzahlPersonen' }] },
        { id: 'miete', nr: '19–20', titel: ['Miete aufteilen', 'Die Miete'],
          was: ['Trag die Miete aufgeteilt ein: Grundmiete (ohne Neben- und Heizkosten), Nebenkosten (ohne Heizung), Heizkosten, jeweils im Monat. Nur bei einer Pauschalmiete (alles in einem Betrag) die letzte Zeile.', 'Teil die Miete auf: Kalt-Miete, Neben-Kosten, Heiz-Kosten. Die Beträge stehen im Miet-Vertrag.'],
          unterlage: ['Mietvertrag oder Mietbescheinigung, aktuelle Heiz- und Betriebskostenabrechnung', 'Miet-Vertrag und die letzte Neben-Kosten-Abrechnung'],
          fehler: ['Die ganze Miete bei „Grundmiete“ eingetragen. SoLo kennt nur deine Gesamtmiete: Nimm die Aufteilung aus dem Mietvertrag. Strom, Kabelgebühren und Telefon gehören grundsätzlich nicht zu den Wohnkosten.', 'Nicht die ganze Miete bei Kalt-Miete schreiben. Strom und Telefon gehören nicht dazu.'],
          q: ['baKDU', 'baAH'], felder: [{ w: 'miete' }, { w: 'heizkosten', pdf: 'numfBedarfHeizkosten' }] },
        { id: 'energie', nr: '24–29', titel: ['Heizung und Warmwasser', 'Heizung und warmes Wasser'],
          was: ['Womit du heizt und kochst. Wichtig ist Nr. 28: Kommt das Warmwasser aus einem Boiler oder Durchlauferhitzer in der Wohnung (dezentral), gibt es dafür einen Mehrbedarf. Füll diesen Abschnitt deshalb unbedingt aus.', 'Wie heizt du? Kommt warmes Wasser aus einem Boiler oder Durchlauf-Erhitzer in der Wohnung? Dann kreuz bei Nr. 28 „dezentral“ an. Dafür gibt es mehr Geld.'],
          unterlage: ['Abschnitt aus dem Mietvertrag oder Mietbescheinigung zum Warmwasser', 'Die Stelle im Miet-Vertrag über warmes Wasser'],
          q: ['baKDU', 'baAH'], felder: [{ w: 'warmwasser' }] },
        { id: 'vermieter', nr: '30–36', titel: ['Miete direkt an Vermieter?', 'Miete direkt an den Vermieter?'],
          was: ['Du kannst wählen, ob das Jobcenter die Miete direkt an die Vermieterin oder den Vermieter überweist. Dann Name, Anschrift und IBAN des Vermieters angeben. Willst du das nicht, darfst du die Angaben zum Vermieter in der Kopie des Mietvertrags schwärzen.', 'Soll das Amt die Miete direkt an den Vermieter zahlen? Dann schreib Name und Konto vom Vermieter auf.'],
          q: ['baKDU', 'baAH'] }
      ] },
      { id: 'ek', titel: ['Anlage EK: Einkommen', 'Blatt EK: Einkommen'], vordruck: 'EK', nr: 'Nr. 1–37', fragen: [
        { id: 'fuer', nr: '1–7', titel: ['Für wen?', 'Für wen?'],
          was: ['Eine Anlage EK für jede Person ab 15 Jahren. Oben (A) stehen immer deine Daten, in B die Person, um die es geht.', 'Jede Person ab 15 Jahren braucht ein eigenes Blatt EK. Oben stehst immer du. Darunter die Person, um die es geht.'],
          q: ['baEK'], felder: [{ w: 'vorname', pdf: 'txtfPersonVorname' }, { w: 'nachname', pdf: 'txtfPersonNachname' }, { w: 'geb', pdf: 'datePersonGebDatum' }] },
        { id: 'arbeit', nr: '8–20', titel: ['Arbeit und Arbeitgeber', 'Arbeit'],
          was: ['Alle Einkünfte aus Arbeit, auch Minijob, Ferienjob, Ausbildung. Name und Anschrift des Arbeitgebers und ob der Lohn im laufenden Monat oder im Folgemonat kommt.', 'Arbeitest du? Auch Mini-Job zählt. Schreib den Namen von der Firma auf. Und wann der Lohn kommt: im selben Monat oder im nächsten Monat.'],
          unterlage: ['Lohnabrechnungen zusammen mit Kontoauszügen; Einkommensbescheinigung (füllt der Arbeitgeber aus)', 'Lohn-Abrechnungen und Konto-Auszüge'],
          q: ['baEK'], felder: [{ w: 'lohn1' }] },
        { id: 'einnahmen', nr: '21–23', titel: ['Andere Einnahmen', 'Anderes Geld'],
          was: ['Alles ankreuzen, was die Person bekommt, auch für Kinder unter 15 (zum Beispiel Kindergeld): Wohngeld, Arbeitslosengeld, Krankengeld, Elterngeld, Kinderzuschlag, Unterhalt, Unterhaltsvorschuss, Renten, auch Einnahmen aus Plattformen wie Instagram, TikTok, YouTube oder ebay. Grundsicherungsgeld nicht eintragen. Bei Selbstständigkeit (Nr. 21) kommt die Anlage EKS dazu.', 'Kreuz alles an, was die Person an Geld bekommt. Auch Kinder-Geld. Auch Geld von Internet-Seiten wie ebay oder YouTube.'],
          fehler: ['Kindergeld vergessen: Es gehört in die Anlage EK, auch wenn es für ein Kind unter 15 ist.', 'Das Kinder-Geld vergessen. Schreib es auf.'],
          q: ['baEK'] },
        { id: 'ausgaben', nr: '24–37', titel: ['Fahrtkosten, Versicherungen, Unterhalt', 'Ausgaben'],
          was: ['Fahrten zur Arbeit (kürzeste Strecke in km, Tage pro Woche), Arbeitsmittel, Kfz-Haftpflicht, Riester-Rente, gezahlter Unterhalt. Vom Einkommen aus Arbeit zieht das Jobcenter pauschal einen Grundbetrag ab; höhere Ausgaben prüft es einzeln.', 'Fährst du zur Arbeit? Wie viele Kilometer? Zahlst du Auto-Versicherung oder Unterhalt? Schreib es auf. Das Amt zieht manche Kosten ab.'],
          unterlage: ['Fahrschein, Versicherungspolicen, Unterhaltstitel und Zahlungsnachweise', 'Fahr-Karte, Versicherungs-Brief, Nachweis über Unterhalt'],
          q: ['baEK', 'baAH'] }
      ] },
      { id: 'vm', titel: ['Anlage VM: Vermögen', 'Blatt VM: Erspartes und Besitz'], vordruck: 'VM', nr: 'Nr. 5–31', fragen: [
        { id: 'einmal', nr: 'A–E', titel: ['Einmal für alle', 'Ein Blatt für alle'],
          was: ['Einmal für die ganze Bedarfsgemeinschaft. Anzugeben ist alles, auch im Ausland: Immobilien, Autos, Schenkungen der letzten zehn Jahre, Bargeld, alle Konten (auch PayPal und Kreditkarten), Sparbücher, Wertpapiere, Bausparverträge, Altersvorsorge, Versicherungen, Schmuck, Kryptowährungen.', 'Ein Blatt für alle in der Familie. Schreib alles auf: Konten, Sparbuch, Auto, Bargeld, Schmuck. Auch was im Ausland ist.'],
          unterlage: ['Kontoauszüge, Depotauszug, Bausparvertrag mit Jahreskontoauszug, Fahrzeugschein (Zulassungsbescheinigung Teil I) und Foto vom Kilometerstand', 'Konto-Auszüge, Fahrzeug-Schein und ein Foto vom Kilometer-Stand'],
          fehler: ['Ein Konto vergessen. Das Amt kann die Kontodaten beim Bundeszentralamt für Steuern abfragen.', 'Ein Konto vergessen. Das Amt kann deine Konten beim Steuer-Amt abfragen.'],
          q: ['baVM'], felder: [{ w: 'auto', pdf: 'numfKfZWertZ1' }] }
      ] },
      { id: 'kinder', titel: ['Anlagen KI und WEP: Kinder und weitere Personen', 'Blätter für Kinder und andere Personen'], vordruck: 'KI', nr: 'je Person', wenn: 'mitPersonen', fragen: [
        { id: 'ki', nr: 'KI 1–', titel: ['Anlage KI für jedes Kind unter 15', 'Blatt KI für Kinder unter 15'],
          was: ['Für jedes Kind unter 15 eine eigene Anlage KI: Daten des Kindes, Steuer-Identifikationsnummer, Schule oder Einschulung. Lebt ein Elternteil nicht bei euch, gehört die Anlage UH3 dazu.', 'Jedes Kind unter 15 bekommt ein eigenes Blatt KI. Wohnt der andere Eltern-Teil woanders? Dann brauchst du das Blatt UH3.'],
          unterlage: ['Geburtsurkunde; die Angabe zur Religion darfst du in der Kopie schwärzen', 'Geburts-Urkunde'],
          q: ['baKI', 'baAH'] },
        { id: 'wep', nr: 'WEP', titel: ['Anlage WEP für jede weitere Person ab 15', 'Blatt WEP für Personen ab 15'],
          was: ['Für die Partnerin oder den Partner und jedes Kind ab 15 Jahren eine eigene Anlage WEP. Die Fragen sind wie im Hauptantrag. Für Kinder ab 15 eine Schulbescheinigung beilegen.', 'Dein Partner und jedes Kind ab 15 bekommen ein Blatt WEP. Für Kinder ab 15: Bescheinigung von der Schule.'],
          q: ['baWEP', 'baHA'] }
      ] }
    ]
  };

  // ===================================================================================================================
  // 2) Wohngeld – Mietzuschuss. Vordrucke je Land verschieden; erklärt nach dem bayerischen Vordruck (Nummern = Bayern)
  // ===================================================================================================================
  var wohngeld = {
    leistung: 'wohngeld',
    titel: ['Antrag auf Wohngeld (Mietzuschuss)', 'Antrag auf Wohn-Geld (für Mieter)'],
    stelle: ['Bei der Wohngeldbehörde deiner Stadt oder deines Landkreises.', 'Beim Wohngeld-Amt von deiner Stadt oder deinem Land-Kreis.'],
    formular: { titel: 'Antrag auf Mietzuschuss (Bayern)', url: Q.bySeite.url, stand: 'Januar 2023', q: 'bySeite' },
    land: { BY: true },
    landHinweis: ['Jedes Bundesland hat einen eigenen Vordruck. SoLo erklärt den bayerischen; die Fragen sind ähnlich, die Nummern können bei dir anders sein. Den Vordruck bekommst du bei der Wohngeldstelle deiner Stadt oder deines Landkreises, meist auch auf deren Internetseite.', 'Jedes Bundes-Land hat ein eigenes Formular. SoLo erklärt das Formular aus Bayern. Bei dir sind die Fragen ähnlich. Die Nummern können anders sein. Das Formular bekommst du beim Wohngeld-Amt.'],
    online: { url: 'https://www.bayernportal.de/dokumente/onlineservice/41887779239?localize=false', text: ['In Bayern geht der Antrag auch online über das BayernPortal (Ortsauswahl führt zu deiner Wohngeldbehörde).', 'In Bayern geht es auch online im Bayern-Portal.'], q: ['bySeite'], nurLand: 'BY' },
    vordrucke: {
      MZ: { name: 'Antrag auf Mietzuschuss (Bayern)', stand: 'Januar 2023', q: 'byMZ' },
      ERL: { name: 'Erläuterungen zum Antrag (Bayern)', stand: 'Januar 2023', q: 'byErl' }
    },
    jetzt: [
      { t: ['Wohngeld gibt es in der Regel erst ab dem Monat, in dem du den Antrag stellst. Stell ihn deshalb bald.', 'Wohn-Geld gibt es meist erst ab dem Monat, in dem du den Antrag stellst. Stell den Antrag bald.'], q: ['bySeite', 'wogg25'] },
      { t: ['Hast du einen Nachweis vergessen, kannst du ihn nachreichen.', 'Fehlt ein Papier? Du kannst es später schicken.'], q: ['bySeite'] },
      { t: ['Wohngeld gibt es in der Regel für zwölf Monate. Danach brauchst du einen neuen Antrag.', 'Wohn-Geld gibt es meist für 12 Monate. Dann musst du einen neuen Antrag stellen.'], q: ['bySeite', 'wogg25'] }
    ],
    abschnitte: [
      { id: 'person', titel: ['Antragsteller und Haushalt', 'Du und dein Haushalt'], vordruck: 'MZ', nr: 'Nr. 1–10', fragen: [
        { id: 'wer', nr: '1', titel: ['Wer stellt den Antrag?', 'Wer stellt den Antrag?'],
          was: ['Den Antrag stellt, wer den Mietvertrag abgeschlossen hat und die Wohnung selbst nutzt. Haben mehrere unterschrieben, bestimmen sie gemeinsam, wer den Antrag stellt.', 'Den Antrag stellt, wer den Miet-Vertrag unterschrieben hat.'],
          unterlage: ['Mietvertrag oder Mietbescheinigung', 'Miet-Vertrag'],
          fehler: ['Beim Geschlecht gilt der amtliche Eintrag (Einwohnermeldeamt oder Standesamt).', 'Beim Geschlecht gilt, was beim Amt eingetragen ist.'],
          q: ['byMZ', 'byErl'], felder: [{ w: 'nachname' }, { w: 'vorname' }, { w: 'geb' }, { w: 'anschrift' }, { w: 'tel' }] },
        { id: 'mitglieder', nr: '4–9', titel: ['Weitere Haushaltsmitglieder', 'Wer gehört zum Haushalt?'],
          was: ['Zum Haushalt gehören Ehe- oder Lebenspartner, Partner in Verantwortungsgemeinschaft und Verwandte (zum Beispiel Kinder, Eltern, Geschwister), wenn sie mit dir wohnen und dort ihren Lebensmittelpunkt haben. Untermieter und andere Mitbewohner kommen nicht in Nr. 4, sondern in Nr. 8. Teilen sich getrennte Eltern die Betreuung eines Kindes (Nr. 9), Anteile angeben.', 'Schreib alle auf, die mit dir als Familie wohnen. Zum Beispiel Partner, Kinder oder Eltern. Untermieter schreibst du bei Nr. 8 auf.'],
          unterlage: ['Bei geteilter Betreuung: gerichtliche Regelung, sonst schriftliche Vereinbarung oder Erklärung beider Eltern', 'Bei Kindern, die bei beiden Eltern wohnen: eine Erklärung von beiden Eltern'],
          q: ['byMZ', 'byErl', 'byNachweise'], felder: [{ w: 'personen' }] }
      ] },
      { id: 'transfer', titel: ['Andere Sozialleistungen', 'Anderes Geld vom Amt'], vordruck: 'MZ', nr: 'Nr. 11–12', fragen: [
        { id: 'transfer', nr: '11', titel: ['Grundsicherungsgeld, Sozialhilfe und Ähnliches', 'Grundsicherungs-Geld oder Sozial-Hilfe'],
          was: ['Wer solche Leistungen bekommt oder beantragt hat und dabei Wohnkosten berücksichtigt werden, ist in der Regel vom Wohngeld ausgeschlossen. Im bayerischen Vordruck steht dafür noch „Bürgergeld“. Wird ein solcher Antrag abgelehnt, kannst du Wohngeld auch rückwirkend beantragen: bis zum Ende des Monats nach dem Monat, in dem du von der Ablehnung erfahren hast (Ablehnungsbescheid beilegen).', 'Bekommst du schon Geld vom Jobcenter oder Sozial-Amt für die Wohnung? Dann gibt es meist kein Wohn-Geld. Wurde dein Antrag dort abgelehnt? Dann kannst du Wohn-Geld auch für früher beantragen. Das geht bis zum Ende vom nächsten Monat, nachdem du die Ablehnung bekommen hast. Leg den Brief mit der Ablehnung bei.'],
          unterlage: ['Bescheide über die Leistungen', 'Die Briefe vom Amt'],
          q: ['byMZ', 'byErl', 'wogg25'] },
        { id: 'andere', nr: '12', titel: ['Rente, Unterhaltsvorschuss, Kinderzuschlag, BAföG', 'Rente, Kinder-Zuschlag und anderes'],
          was: ['Kreuz alle diese Leistungen an, auch wenn sie nur beantragt sind. Schon den Antrag musst du der Wohngeldbehörde mitteilen.', 'Kreuz an, was du bekommst oder beantragt hast.'],
          unterlage: ['Aktuelle Bescheide', 'Die Briefe vom Amt'],
          q: ['byMZ', 'byErl', 'byNachweise'] }
      ] },
      { id: 'einkommen', titel: ['Einkommen und Vermögen', 'Geld und Erspartes'], vordruck: 'MZ', nr: 'Nr. 13–21', fragen: [
        { id: 'einnahmen', nr: '13', titel: ['Alle Einnahmen, brutto', 'Alles Geld, das ihr bekommt'],
          was: ['Jede Einnahme jedes Haushaltsmitglieds einzeln mit dem Bruttobetrag im Monat, auch Minijob, Rente, Unterhalt, Zinsen, Elterngeld, Einnahmen aus dem Ausland. Anzugeben sind die Einnahmen, die ab dem Antrag in den nächsten zwölf Monaten zu erwarten sind. Dahinter je Einnahme ankreuzen, ob Steuern, Renten- und Krankenversicherungsbeiträge gezahlt werden.', 'Schreib jedes Geld einzeln auf. Für jede Person. Immer den Betrag vor Abzügen (brutto). Auch Mini-Job, Rente und Unterhalt.'],
          unterlage: ['Lohn: Verdienstbescheinigung (Vordruck, füllt der Arbeitgeber aus) und letzte Abrechnung oder Abrechnungen der letzten 12 Monate; Rentenbescheid; Bescheide über andere Leistungen', 'Lohn-Abrechnungen. Renten-Brief. Briefe vom Amt.'],
          fehler: ['Netto statt brutto eingetragen oder Einnahmen zusammengefasst. Jede Art einzeln und brutto.', 'Nicht den Betrag nach Abzügen schreiben. Schreib den Betrag vor Abzügen.'],
          q: ['byMZ', 'byErl', 'byNachweise'], felder: [{ w: 'lohn1' }, { w: 'lohn2' }] },
        { id: 'sonder', nr: '14–16', titel: ['Einmalzahlungen und Änderungen', 'Extra-Geld und Änderungen'],
          was: ['Abfindungen der letzten zwölf Monate, Weihnachts- und Urlaubsgeld, und ob sich Einnahmen in den nächsten zwölf Monaten ändern (zum Beispiel neue Arbeit, Rente beantragt).', 'Bekommst du Weihnachts-Geld oder Urlaubs-Geld? Ändert sich bald dein Einkommen? Schreib es auf.'],
          q: ['byMZ'] },
        { id: 'vermoegen', nr: '17', titel: ['Vermögen', 'Erspartes'],
          was: ['Ungefähre Werte von Immobilien, Geldvermögen, Wertgegenständen (zum Beispiel Auto, Schmuck) und sonstigem (zum Beispiel Bausparvertrag, Lebensversicherung) aller Haushaltsmitglieder.', 'Wie viel habt ihr gespart? Habt ihr ein Auto oder Schmuck? Schreib ungefähr auf, was es wert ist.'],
          unterlage: ['Kontoauszüge, Depotauszug, Nachweise zu Bausparverträgen und Versicherungen', 'Konto-Auszüge und Spar-Verträge'],
          q: ['byMZ', 'byNachweise'] },
        { id: 'frei', nr: '19–21', titel: ['Freibeträge: Behinderung, Pflege, Kindergeld, Unterhalt', 'Was abgezogen wird'],
          was: ['Schwerbehinderung, Pflegegrad und gezahlter Unterhalt können zu Freibeträgen führen; trag sie ein und leg Nachweise bei. Nr. 20: für welche Kinder Kindergeld gezahlt wird.', 'Hat jemand einen Schwerbehinderten-Ausweis oder einen Pflege-Grad? Zahlst du Unterhalt? Schreib es auf. Dann zählt weniger Einkommen.'],
          unterlage: ['Schwerbehindertenausweis, Pflegegrad-Bescheid, Unterhaltstitel und Zahlungsnachweise', 'Ausweis, Pflege-Bescheid, Nachweis über Unterhalt'],
          q: ['byMZ', 'byErl', 'byNachweise'] }
      ] },
      { id: 'wohnung', titel: ['Wohnung und Miete', 'Wohnung und Miete'], vordruck: 'MZ', nr: 'Nr. 22–30', fragen: [
        { id: 'art', nr: '22–24', titel: ['Mietverhältnis, Vermieter, Fläche', 'Vermieter und Größe'],
          was: ['Hauptmieter, Untermieter oder Heimbewohner; Name und Anschrift der Vermieterin oder des Vermieters; ob ihr verwandt seid; Gesamtfläche der Wohnung (bei Untermiete nur deine Räume).', 'Wer ist dein Vermieter? Wie groß ist die Wohnung? Das steht im Miet-Vertrag.'],
          unterlage: ['Mietvertrag oder Mietbescheinigung', 'Miet-Vertrag'],
          q: ['byMZ'] },
        { id: 'miete', nr: '25', titel: ['Miete im Monat (Warmmiete)', 'Miete mit allen Kosten'],
          was: ['Die Miete einschließlich der Nebenkosten im Monat („Warmmiete“). Darunter ankreuzen, was darin enthalten ist, und die Beträge angeben, soweit vereinbart: Heizung und Warmwasser, Haushaltsstrom, Garage oder Stellplatz, sonstige Kosten.', 'Schreib die ganze Miete im Monat auf. Mit Neben-Kosten und Heizung. Darunter: was in der Miete drin ist. Zum Beispiel Heizung oder Garage.'],
          unterlage: ['Aktuelles Mietänderungsschreiben oder Mietbescheinigung, Mietzahlungsnachweis (zum Beispiel Kontoauszug)', 'Brief vom Vermieter über die Miete und ein Konto-Auszug'],
          fehler: ['Garage, Stellplatz oder Haushaltsstrom in der Miete? Dann ankreuzen und den Betrag nennen, sonst rechnet die Behörde falsch.', 'Ist eine Garage in der Miete? Dann kreuz es an.'],
          q: ['byMZ', 'byNachweise'], felder: [{ w: 'miete' }, { w: 'heizkosten' }] },
        { id: 'sonst', nr: '26–30', titel: ['Mietminderung, Untervermietung, Förderung', 'Weniger Miete, Untermieter'],
          was: ['Mietminderung, Untervermietung (Fläche und Entgelt), öffentlich geförderte Wohnung und Zuschüsse zur Miete angeben.', 'Zahlst du gerade weniger Miete? Hast du einen Untermieter? Schreib es auf.'],
          q: ['byMZ'] }
      ] },
      { id: 'schluss', titel: ['Auszahlung und Unterschrift', 'Konto und Unterschrift'], vordruck: 'MZ', nr: 'Nr. 32 und Erklärung', fragen: [
        { id: 'konto', nr: '32', titel: ['Konto für das Wohngeld', 'Konto'],
          was: ['An wen das Wohngeld gehen soll, mit IBAN.', 'Auf welches Konto soll das Geld? Schreib die IBAN auf.'],
          q: ['byMZ'] },
        { id: 'unterschrift', nr: 'Erklärung', titel: ['Unterschrift', 'Unterschrift'],
          was: ['Mit der Unterschrift bestätigst du, dass die Angaben richtig und vollständig sind. Änderungen (zum Beispiel weniger Personen, deutlich mehr Einkommen, Umzug) musst du der Wohngeldbehörde sofort mitteilen.', 'Unterschreib den Antrag. Wenn sich etwas ändert, sag es sofort dem Amt.'],
          q: ['byMZ'] }
      ] }
    ]
  };

  // ===================================================================================================================
  // 3) Kinderzuschlag (Familienkasse, bundeseinheitlich): KiZ 1 + Anlage Antragsteller/Partner + Anlage Kind
  // ===================================================================================================================
  var kiz = {
    leistung: 'kiz',
    titel: ['Antrag auf Kinderzuschlag', 'Antrag auf Kinder-Zuschlag'],
    stelle: ['Bei der Familienkasse. Die Vordrucke sind bundesweit gleich.', 'Bei der Familien-Kasse. Das Formular ist überall gleich.'],
    formular: { titel: 'Formulare Kinderzuschlag (Familienkasse)', url: Q.fkSeite.url, stand: 'KiZ 1: September 2024; Anlagen und Hinweise: Juli 2026', q: 'fkSeite' },
    online: { url: 'https://www.kiz-digital.de', text: ['Am einfachsten online: kiz-digital.de. Mit BundID ganz ohne Ausdruck und Unterschrift.', 'Am einfachsten online: kiz-digital.de. Mit BundID brauchst du nichts auszudrucken.'], q: ['fkKiz1', 'fkH'] },
    vordrucke: {
      KIZ1: { name: 'Antrag KiZ 1', stand: 'September 2024', q: 'fkKiz1' },
      ANA: { name: 'Anlage Antragsteller(in) und Partner(in)', stand: 'Juli 2026', q: 'fkAnA' },
      ANK: { name: 'Anlage Kind', stand: 'Juli 2026', q: 'fkAnK' }
    },
    jetzt: [
      { t: ['Kinderzuschlag gibt es erst ab dem Monat des Antrags. Stell ihn deshalb noch in diesem Monat.', 'Kinder-Zuschlag gibt es erst ab dem Monat, in dem du den Antrag stellst. Stell ihn noch in diesem Monat.'], q: ['fkH'] },
      { t: ['Die Familienkasse braucht dein Einkommen aus den sechs Monaten vor dem Antrag. Bewilligt wird für sechs Monate, danach brauchst du einen neuen Antrag.', 'Die Familien-Kasse will dein Einkommen von den letzten 6 Monaten sehen. Du bekommst das Geld für 6 Monate. Dann stellst du einen neuen Antrag.'], q: ['fkH'] },
      { t: ['Fehlen noch Nachweise, kannst du den Antrag trotzdem stellen und sie später nachreichen.', 'Fehlt ein Papier? Stell den Antrag trotzdem. Du kannst es später schicken.'], q: ['fkH'] }
    ],
    abschnitte: [
      { id: 'antrag', titel: ['Antrag KiZ 1', 'Antrag KiZ 1'], vordruck: 'KIZ1', nr: 'Punkt 1–7', fragen: [
        { id: 'person', nr: '1', titel: ['Angaben zu dir', 'Angaben zu dir'],
          was: ['Den Antrag stellt der Elternteil, der das Kindergeld bekommt. Name, Anschrift, Staatsangehörigkeit, Familienstand.', 'Den Antrag stellt, wer das Kinder-Geld bekommt.'],
          unterlage: ['Mit einer Staatsangehörigkeit außerhalb von EU, EWR und Schweiz: Kopie des Aufenthaltstitels (nicht nötig, wenn der Familienkasse schon ein gültiger vorliegt)', 'Bist du nicht aus der EU? Dann leg eine Kopie vom Aufenthalts-Titel bei.'],
          q: ['fkKiz1', 'fkH'], felder: [{ w: 'famname' }, { w: 'anschrift' }, { w: 'tel' }] },
        { id: 'partner', nr: '2', titel: ['Partnerin oder Partner', 'Dein Partner'],
          was: ['Die Person, mit der du zusammen wohnst und gemeinsam den Lebensunterhalt bestreitest, egal ob verheiratet oder nicht. Bekommt sie Kindergeld für eigene Kinder im Haushalt, stellt ihr den Antrag gemeinsam und beide unterschreiben.', 'Wohnst du mit einem Partner zusammen? Auch ohne Heirat? Dann schreib ihn hier auf.'],
          q: ['fkKiz1', 'fkH'] },
        { id: 'konto', nr: '3', titel: ['Konto', 'Konto'],
          was: ['Das Konto, auf das Kindergeld und Kinderzuschlag gehen sollen. In der Regel zahlt die Familienkasse beides zusammen.', 'Auf welches Konto soll das Geld? Meist das Konto für das Kinder-Geld.'],
          q: ['fkKiz1', 'fkH'] },
        { id: 'kinder', nr: '4–7', titel: ['Kinder und andere Personen im Haushalt', 'Kinder im Haushalt'],
          was: ['Bei Punkt 4 die Kinder unter 25 in deinem Haushalt, für die du (oder deine Partnerin, dein Partner bei gemeinsamem Antrag) Kindergeld bekommst. Punkt 5: Kinder, die nicht ständig bei dir sind (zum Beispiel beim anderen Elternteil; ungefähre Tage reichen). Punkt 6 und 7: weitere Kinder und Personen im Haushalt.', 'Schreib die Kinder unter 25 auf, für die du Kinder-Geld bekommst. Ist ein Kind oft beim anderen Eltern-Teil? Schreib es bei Punkt 5 auf.'],
          fehler: ['Für jedes Kind eine eigene „Anlage Kind“, auch für Kinder unter 25 im Haushalt ohne Kindergeld.', 'Jedes Kind braucht ein eigenes Blatt „Anlage Kind“.'],
          q: ['fkKiz1', 'fkH'] },
        { id: 'unterschrift', nr: 'Erklärung', titel: ['Unterschrift', 'Unterschrift'],
          was: ['Unterschreiben, im Original zusammen mit den Anlagen an die Familienkasse schicken (Postanschrift, nicht die Besucheradresse). Bei gemeinsamem Antrag unterschreibt die Partnerin oder der Partner als zweite antragstellende Person.', 'Unterschreib den Antrag. Schick ihn mit allen Blättern an die Familien-Kasse.'],
          q: ['fkKiz1', 'fkH'] }
      ] },
      { id: 'ana', titel: ['Anlage Antragsteller(in) und Partner(in)', 'Blatt für dich und deinen Partner'], vordruck: 'ANA', nr: 'Punkt 1–6', fragen: [
        { id: 'wohnen', nr: '2', titel: ['Wohnkosten', 'Wohnung'],
          was: ['Zur Miete: Nachweise für den Antragsmonat (Mietvertrag oder Mietbescheinigung, Heiz- und Nebenkosten). Im Eigentum: Kosten des ganzen letzten Kalenderjahres. Haushaltsstrom zählt nicht. Darunter, ob das Warmwasser zentral oder dezentral (Boiler, Durchlauferhitzer) erzeugt wird.', 'Wohnst du zur Miete? Dann leg den Miet-Vertrag bei. Strom zählt nicht. Kreuz an, wie das warme Wasser gemacht wird.'],
          unterlage: ['Mietvertrag oder aktuelle Mietbescheinigung; Kontoauszug, wenn der Mietvertrag älter als ein Jahr ist; Wohngeldbescheid, wenn beantragt', 'Miet-Vertrag. Ist er älter als 1 Jahr? Dann auch ein Konto-Auszug.'],
          q: ['fkAnA', 'fkH'], felder: [{ w: 'miete' }, { w: 'heizkosten' }, { w: 'warmwasser' }] },
        { id: 'vermoegen', nr: '3', titel: ['Erhebliches Vermögen', 'Viel Erspartes?'],
          was: ['Eine Selbstauskunft für die ganze Familie: Ja nur, wenn ihr zusammen erhebliches Vermögen habt. Die Grenzen je Personenzahl stehen im Formular bei Punkt 3. Bei Ja kommt die „Anlage zum erheblichen Vermögen“ dazu.', 'Habt ihr sehr viel Geld gespart? Die Grenze steht im Formular bei Punkt 3. Kreuz Ja nur an, wenn ihr zusammen mehr habt.'],
          q: ['fkAnA', 'fkH'] },
        { id: 'mehrbedarf', nr: '4', titel: ['Mehrbedarfe', 'Besondere Kosten'],
          was: ['Freiwillig: Schwangerschaft (mit Entbindungstermin), Schwerbehinderung, kostenaufwändige Ernährung (KiZ 7), Alleinerziehung. Ein Mehrbedarf erhöht den Kinderzuschlag nicht; er kann aber dazu führen, dass weniger Einkommen angerechnet wird oder dass statt Kinderzuschlag Grundsicherungsgeld in Frage kommt.', 'Das musst du nicht ausfüllen. Bist du schwanger? Dann schreib den Geburts-Termin auf. Der Kinder-Zuschlag wird dadurch nicht höher. Aber vielleicht zählt dann weniger von deinem Einkommen.'],
          q: ['fkAnA', 'fkH'], felder: [{ w: 'entbindung' }] },
        { id: 'einnahmen', nr: '5', titel: ['Einnahmen der letzten sechs Monate', 'Geld der letzten 6 Monate'],
          was: ['Alle Einnahmen von dir und deiner Partnerin oder deinem Partner in den sechs Monaten vor dem Antrag: Lohn (auch Minijob), Selbstständigkeit, Freiwilligendienst, andere Leistungen, Unterhalt für euch selbst, Vermietung, Sonstiges.', 'Schreib alles Geld auf, das ihr in den letzten 6 Monaten bekommen habt. Auch Mini-Job.'],
          unterlage: ['Lohnabrechnungen der sechs Monate oder der Vordruck „Verdienstbescheinigung des Arbeitgebers“; Bescheide über andere Leistungen mit Nachweis der Auszahlung', 'Lohn-Abrechnungen von 6 Monaten'],
          fehler: ['Einnahmen auf Kontoauszügen geschwärzt. Einnahmen dürfen nicht geschwärzt werden.', 'Einnahmen auf dem Konto-Auszug nicht schwarz machen.'],
          q: ['fkAnA', 'fkH'], felder: [{ w: 'lohn1' }, { w: 'lohn2' }] },
        { id: 'ausgaben', nr: '6', titel: ['Ausgaben der letzten sechs Monate', 'Ausgaben'],
          was: ['Fahrtkosten zur Arbeit (Monatskarte, beim Auto einfache Strecke in km und Arbeitstage pro Woche), Kfz-Haftpflicht, Riester-Rente, gezahlter Unterhalt, Kinderbetreuungskosten. Private Versicherungen wie Hausrat oder Haftpflicht brauchen keine Nachweise; sie werden pauschal abgesetzt.', 'Wie kommst du zur Arbeit? Wie viele Kilometer? Zahlst du Unterhalt oder Kita? Schreib es auf.'],
          q: ['fkAnA', 'fkH'] }
      ] },
      { id: 'ank', titel: ['Anlage Kind (für jedes Kind)', 'Blatt für jedes Kind'], vordruck: 'ANK', nr: 'Punkt 1–4', fragen: [
        { id: 'kind', nr: '1–2', titel: ['Angaben zum Kind', 'Angaben zum Kind'],
          was: ['Name, Geburtsdatum, Verwandtschaft; ob das Kind verheiratet ist, eine berufsbildende Schule besucht oder studiert, auswärts untergebracht ist. Mehrbedarf des Kindes freiwillig.', 'Schreib den Namen und den Geburtstag vom Kind auf.'],
          unterlage: ['Bei Schule oder Studium aktuelle Nachweise', 'Bescheinigung von der Schule'],
          q: ['fkAnK', 'fkH'] },
        { id: 'unterhalt', nr: '3', titel: ['Einnahmen des Kindes, Unterhalt', 'Geld vom Kind, Unterhalt'],
          was: ['Einnahmen des Kindes in den sechs Monaten vor dem Antrag, auch Unterhalt oder Unterhaltsvorschuss. Lebt der andere Elternteil nicht bei euch, kann die „Anlage zu Unterhalt und Unterhaltsvorschuss“ nötig sein; wann, steht im Formular bei Punkt 3.', 'Bekommt das Kind Unterhalt? Dann schreib es auf. Wohnt der andere Eltern-Teil woanders? Dann brauchst du vielleicht das Blatt „Anlage zu Unterhalt und Unterhaltsvorschuss“.'],
          unterlage: ['Kontoauszüge mit den Unterhaltszahlungen, Bescheid über Unterhaltsvorschuss', 'Konto-Auszüge mit dem Unterhalt'],
          q: ['fkAnK', 'fkH'] }
      ] }
    ]
  };

  // ===================================================================================================================
  // 4) Pflegegrad (Pflegekasse): kein einheitlicher Vordruck – formloser Antrag, Formular der eigenen Pflegekasse
  // ===================================================================================================================
  var pflege = {
    leistung: 'pflege',
    titel: ['Antrag auf einen Pflegegrad', 'Antrag auf einen Pflege-Grad'],
    stelle: ['Bei der Pflegekasse; sie gehört zur Krankenkasse. Privat Versicherte: beim privaten Pflegeversicherungsunternehmen.', 'Bei der Pflege-Kasse. Die gehört zu deiner Kranken-Kasse.'],
    formular: { titel: 'Pflegeleistungen beantragen (gesund.bund.de)', url: Q.pfAntrag.url, stand: '08.06.2026', q: 'pfAntrag' },
    keinVordruck: ['Es gibt keinen einheitlichen amtlichen Vordruck. Jede Pflegekasse hat ein eigenes Formular und schickt es dir nach dem ersten Antrag zu. SoLo erklärt deshalb die Schritte und was die Formulare fragen.', 'Es gibt kein Formular, das überall gleich ist. Jede Pflege-Kasse hat ihr eigenes. Sie schickt es dir zu.'],
    vordrucke: {},
    jetzt: [
      { t: ['Der Antrag geht formlos: Ein Satz wie „Hiermit beantrage ich Leistungen der Pflegeversicherung“ reicht, schriftlich oder mündlich.', 'Ein Satz reicht: „Hiermit beantrage ich Leistungen der Pflege-Versicherung.“ Du kannst ihn schreiben oder sagen.'], q: ['pfAntrag'] },
      { t: ['Leistungen gibt es ab dem Antrag; stellst du ihn später als im Monat, in dem die Pflegebedürftigkeit begonnen hat, ab Beginn des Antragsmonats. Stell ihn deshalb früh.', 'Geld gibt es frühestens ab dem Monat, in dem du den Antrag stellst. Für frühere Monate gibt es nichts. Stell ihn früh.'], q: ['sgb11_33', 'pfAntrag'] },
      { t: ['Am Telefon hast du keinen Beleg über den Tag des Antrags. Besser schriftlich oder im Kundenzentrum quittieren lassen; nach einem Anruf um eine schriftliche Eingangsbestätigung bitten.', 'Rufst du an? Dann bitte um eine schriftliche Bestätigung. Besser: Schreib einen Brief.'], q: ['pfAntrag', 'pfCheck'] }
    ],
    abschnitte: [
      { id: 'antrag', titel: ['Der erste Antrag', 'Der erste Antrag'], vordruck: '', nr: 'Schritt 1', fragen: [
        { id: 'formlos', nr: '1', titel: ['Formlos stellen', 'Antrag ohne Formular'],
          was: ['Per Post, Telefon, Fax oder E-Mail an die Pflegekasse. Danach schickt sie dir ihr Antragsformular und einen Termin für die Pflegeberatung oder einen Beratungsgutschein.', 'Schick der Pflege-Kasse einen Brief oder eine E-Mail. Dann schickt sie dir ein Formular.'],
          q: ['pfAntrag'], felder: [{ w: 'vorname' }, { w: 'nachname' }, { w: 'geb' }, { w: 'anschrift' }] },
        { id: 'vollmacht', nr: '1', titel: ['Für jemand anderen beantragen', 'Für einen anderen Menschen'],
          was: ['Kann die pflegebedürftige Person den Antrag nicht selbst stellen, kann eine bevollmächtigte Person oder die gesetzliche Betreuung ihn stellen. Leg eine Kopie der Vollmacht bei. Fehlt sie, kann die Pflegekasse sie verlangen und bearbeitet den Antrag oft erst danach.', 'Du stellst den Antrag für einen anderen Menschen? Dann leg eine Kopie der Vollmacht bei.'],
          unterlage: ['Kopie der Vollmacht oder der Betreuungsurkunde bzw. des Betreuerausweises', 'Kopie der Vollmacht'],
          q: ['pfAntrag', 'pfCheck', 'sgb10_13'] }
      ] },
      { id: 'formular', titel: ['Das Formular der Pflegekasse', 'Das Formular der Pflege-Kasse'], vordruck: '', nr: 'Schritt 2', fragen: [
        { id: 'angaben', nr: '2', titel: ['Angaben zur Person', 'Angaben zur Person'],
          was: ['Im Antragsformular machst du Angaben zur Person, die Pflege braucht (zum Beispiel Name und Anschrift).', 'Schreib Name und Adresse auf.'],
          q: ['pfAntrag'], felder: [{ w: 'vorname' }, { w: 'nachname' }, { w: 'geb' }, { w: 'anschrift' }, { w: 'tel' }] },
        { id: 'leistungen', nr: '2', titel: ['Welche Leistungen?', 'Welche Hilfe willst du?'],
          was: ['Schon im Formular gibst du an, welche Leistungen du willst. Überleg vorher: Pflege zu Hause oder im Heim? Pflegen Angehörige? Braucht es einen ambulanten Pflegedienst? Ändern geht später jederzeit mit einem Änderungsantrag.', 'Im Formular kreuzt du an, welche Hilfe du willst. Zum Beispiel Geld für Angehörige oder einen Pflege-Dienst. Du kannst es später ändern.'],
          fehler: ['Unsicher? Die Pflegeberatung ist kostenlos. Die Pflegekasse muss dir einen Termin innerhalb von zwei Wochen nach dem Antrag anbieten oder einen Beratungsgutschein geben.', 'Lass dir helfen. Die Pflege-Beratung kostet nichts.'],
          q: ['pfAntrag', 'sgb11_7b'] }
      ] },
      { id: 'begutachtung', titel: ['Die Begutachtung vorbereiten', 'Der Besuch vom Gutachter'], vordruck: '', nr: 'Schritt 3', fragen: [
        { id: 'unterlagen', nr: '3', titel: ['Unterlagen bereitlegen', 'Papiere bereitlegen'],
          was: ['Für den Termin mit dem Medizinischen Dienst: aktueller Medikamentenplan, Arzt- und Krankenhausberichte, Bescheide anderer Stellen (zum Beispiel Schwerbehindertenbescheid), Liste der Hilfsmittel und regelmäßigen Behandlungen, ein Pflegetagebuch.', 'Leg bereit: Medikamenten-Plan, Arzt-Briefe, eine Liste mit Hilfs-Mitteln (zum Beispiel Rollator). Schreib ein Pflege-Tagebuch.'],
          fehler: ['Beim Termin nichts beschönigen und nicht extra aufräumen: Die Gutachterin soll deinen normalen Alltag sehen. Die Pflegeperson sollte dabei sein.', 'Zeig deinen normalen Alltag. Räum nicht extra auf. Die Person, die dich pflegt, soll dabei sein.'],
          q: ['pfCheck'] },
        { id: 'frist', nr: '3', titel: ['Wie lange es dauert', 'Wie lange es dauert'],
          was: ['In der Regel hat die Pflegekasse 25 Arbeitstage für die Entscheidung; in bestimmten Fällen (zum Beispiel Krankenhaus, Hospiz) kürzer. Nach der beschlossenen Pflegereform gilt diese Frist vom 1. Januar bis 30. April 2027 nicht. Ausnahme: besonders dringende Fälle.', 'Meist entscheidet die Pflege-Kasse in 25 Arbeits-Tagen. Von Januar bis April 2027 kann es länger dauern. In sehr dringenden Fällen bleibt es bei 25 Arbeits-Tagen.'],
          q: ['pfAntrag', 'sgb11_18c'] }
      ] }
    ]
  };

  // ===================================================================================================================
  // 5) Grundsicherung im Alter und bei Erwerbsminderung (Sozialamt, SGB XII): Vordruck je Sozialamt
  // ===================================================================================================================
  var gsa = {
    leistung: 'gsa',
    titel: ['Antrag auf Grundsicherung im Alter und bei Erwerbsminderung', 'Antrag auf Grundsicherung im Alter'],
    stelle: ['Beim Sozialamt deiner Stadt oder deines Landkreises. Die Rentenversicherung nimmt den Antrag auch an und leitet ihn weiter; schneller geht es direkt beim Sozialamt.', 'Beim Sozial-Amt. Du kannst den Antrag auch bei der Renten-Versicherung abgeben. Direkt beim Sozial-Amt geht es schneller.'],
    formular: { titel: 'Die Grundsicherung für Bedürftige (Deutsche Rentenversicherung)', url: Q.gsDRV.url, stand: 'Seite ohne Datum, abgerufen 03.12.2026', q: 'gsDRV' },
    land: { BY: { titel: 'BayernPortal: Grundsicherung im Alter beantragen', url: Q.gsBY.url, stand: '24.10.2026', q: 'gsBY' } },
    keinVordruck: ['Es gibt keinen bundesweit einheitlichen Vordruck. Das Sozialamt hat ein eigenes Formular; bei kleiner Rente legt die Rentenversicherung ein Antragsformular dem Rentenbescheid bei. Sonst forderst du es beim Sozialamt an. SoLo erklärt, was die Formulare fragen.', 'Es gibt kein Formular, das überall gleich ist. Das Sozial-Amt hat ein eigenes Formular. Bei kleiner Rente kommt es mit dem Renten-Bescheid.'],
    vordrucke: {},
    jetzt: [
      { t: ['Grundsicherung gibt es nur auf Antrag. Er wirkt auf den Ersten des Monats zurück, in dem du ihn stellst, wenn die Voraussetzungen in diesem Monat vorliegen. Für frühere Monate gibt es nichts.', 'Grundsicherung gibt es nur, wenn du einen Antrag stellst. Das Geld gibt es ab dem 1. Tag von dem Monat. Für frühere Monate gibt es kein Geld.'], q: ['sgb12_44', 'gsDRV'] },
      { t: ['Bewilligt wird in der Regel für zwölf Monate. Danach prüft das Sozialamt neu und verlangt aktuelle Nachweise: rechtzeitig vor Ablauf kümmern.', 'Du bekommst das Geld meist für 12 Monate. Dann prüft das Amt neu und will neue Nachweise. Kümmere dich vorher darum.'], q: ['sgb12_44', 'gsDRV'] },
      { t: ['Ein Antrag bei der Rentenversicherung, einem anderen Sozialleistungsträger (zum Beispiel Krankenkasse, Jobcenter) oder einer Gemeinde wird an das Sozialamt weitergeleitet und zählt ab dem Tag, an dem er dort eingegangen ist. Lass dir den Eingang bestätigen.', 'Du kannst den Antrag auch bei der Renten-Versicherung oder im Rathaus abgeben. Er zählt ab dem Tag, an dem du ihn dort abgibst. Lass dir den Tag bestätigen.'], q: ['sgb1_16', 'sgb12_46', 'gsDRV'] }
    ],
    abschnitte: [
      { id: 'person', titel: ['Angaben zu dir und deinem Haushalt', 'Du und dein Haushalt'], vordruck: '', nr: 'Abschnitt Person', fragen: [
        { id: 'person', nr: '–', titel: ['Person und Ausweis', 'Angaben zu dir'],
          was: ['Name, Anschrift, Geburtsdatum, Staatsangehörigkeit. Bei voller Erwerbsminderung: seit wann und ob sie dauerhaft ist. Bei Betreuung oder Vollmacht: wer dich vertritt.', 'Schreib Name, Adresse und Geburtstag auf.'],
          unterlage: ['Personalausweis, Reisepass oder Aufenthaltstitel (Kopie); gegebenenfalls Nachweis der dauerhaften vollen Erwerbsminderung; Betreuerausweis oder Vollmacht', 'Kopie vom Ausweis. Wenn du nicht arbeiten kannst: der Bescheid dazu.'],
          q: ['gsBY'], felder: [{ w: 'nachname' }, { w: 'vorname' }, { w: 'geb' }, { w: 'anschrift' }, { w: 'tel' }] },
        { id: 'partner', nr: '–', titel: ['Ehe- oder Lebenspartner', 'Dein Partner'],
          was: ['Einkommen und Vermögen der nicht getrennt lebenden Ehe- oder Lebenspartnerin bzw. des Partners zählen mit, soweit sie über deren eigenen Bedarf hinausgehen. Deshalb fragt das Formular auch nach ihren oder seinen Angaben.', 'Bist du verheiratet? Dann zählt auch das Geld von deinem Partner.'],
          q: ['gsBY'] }
      ] },
      { id: 'geld', titel: ['Einkommen und Vermögen', 'Geld und Erspartes'], vordruck: '', nr: 'Abschnitt Einkommen', fragen: [
        { id: 'einkommen', nr: '–', titel: ['Rente und andere Einnahmen', 'Rente und anderes Geld'],
          was: ['Alle Renten und anderen Einnahmen, zum Beispiel Arbeitslosengeld, Versorgungsbezüge.', 'Schreib jede Rente auf. Und alles andere Geld.'],
          unterlage: ['Rentenbescheid, Bescheide über andere Leistungen (Kopie), Beitragsbescheid der Krankenkasse', 'Renten-Bescheid und Briefe vom Amt'],
          q: ['gsBY'] },
        { id: 'vermoegen', nr: '–', titel: ['Vermögen und Konten', 'Erspartes und Konten'],
          was: ['Vermögens- und Einkommenserklärung mit allen Konten. Bei Haus- und Grundeigentum gibt es eigene Nachweise.', 'Schreib alle Konten auf. Auch Sparbücher.'],
          unterlage: ['Kontoauszüge aller Konten mit abschließendem Kontostand – wie viele Monate, sagt dein Sozialamt (in Bayern laut BayernPortal: die letzten 6 Monate); bei Eigentum Einheitswertbescheid und Brandversicherungsurkunde', 'Konto-Auszüge von allen Konten. Frag das Amt, von wie vielen Monaten.'],
          q: ['gsBY'] }
      ] },
      { id: 'wohnen', titel: ['Wohnung und Pflege', 'Wohnung und Pflege'], vordruck: '', nr: 'Abschnitt Wohnung', fragen: [
        { id: 'miete', nr: '–', titel: ['Miete und Heizkosten', 'Miete'],
          was: ['Miete, Nebenkosten und Heizung, wie im Mietvertrag.', 'Wie viel Miete zahlst du? Mit Neben-Kosten und Heizung.'],
          unterlage: ['Mietvertrag und gegebenenfalls letztes Mieterhöhungsschreiben (Kopie)', 'Miet-Vertrag'],
          q: ['gsBY'], felder: [{ w: 'miete' }, { w: 'heizkosten' }] },
        { id: 'pflege', nr: '–', titel: ['Pflegegrad', 'Pflege-Grad'],
          was: ['Hast du einen Pflegegrad, gehört der Bescheid der Pflegeversicherung dazu.', 'Hast du einen Pflege-Grad? Dann leg den Bescheid bei.'],
          unterlage: ['Bescheid der Pflegeversicherung (Kopie)', 'Brief von der Pflege-Kasse'],
          q: ['gsBY'] }
      ] },
      { id: 'danach', titel: ['Nach dem Antrag', 'Nach dem Antrag'], vordruck: '', nr: 'Fristen', fragen: [
        { id: 'fristen', nr: '–', titel: ['Fristen des Sozialamts', 'Fristen'],
          was: ['Setzt das Sozialamt eine Frist für Unterlagen, halte sie ein oder bitte rechtzeitig um Verlängerung. Sonst kann es die Leistung wegen fehlender Mitwirkung verweigern.', 'Das Amt will Papiere bis zu einem Tag? Gib sie rechtzeitig ab. Schaffst du es nicht? Bitte um mehr Zeit.'],
          q: ['gsBY'] }
      ] }
    ]
  };

  return { QUELLEN: Q, ANTRAEGE: { ggeld: ggeld, wohngeld: wohngeld, kiz: kiz, pflege: pflege, gsa: gsa }, REIHENFOLGE: ['ggeld', 'wohngeld', 'kiz', 'pflege', 'gsa'], ABRUF: ABRUF };
})();
if (typeof module !== 'undefined') module.exports = AusfuellhilfeDaten;
