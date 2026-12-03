// Regressionstest-Korpus aus der Prüfung „Brief“ vom 02.12.2026 (unverändert übernommen). Prüfkorpus: realistische Brieftexte (erfundene Daten), teils mit typischen OCR-Fehlern.
// soll: art = was die App erkennen sollte (null = Art wird nicht unterstützt, App muss ehrlich bleiben),
// datum = Briefdatum ISO, frist = fester Tag ISO oder Dauer ('1M','2W'...) oder null, flags
module.exports = [
{ id: '01 JC Bewilligung sauber', kachel: 'jc', soll: { art: 'jc', datum: '2026-12-01', wid: '2027-01-05' }, text: `Jobcenter Erlangen-Höchstadt
Nägelsbachstraße 1, 91052 Erlangen
Datum: 01.12.2026
BG-Nummer: 73514//0001234
Herrn Max Beispiel
Bescheid über die Bewilligung von Leistungen zur Sicherung des Lebensunterhalts nach dem Zweiten Buch Sozialgesetzbuch (SGB II) – Grundsicherungsgeld
Sehr geehrter Herr Beispiel,
auf Ihren Antrag vom 15.11.2026 werden Leistungen für die Zeit vom 01.01.2027 bis 30.06.2027 bewilligt.
Berechnungsbogen für die Bedarfsgemeinschaft
Regelbedarf 563,00
Kosten der Unterkunft und Heizung 612,50
Anzurechnendes Einkommen 0,00
Zahlbetrag monatlich 1.175,50
Rechtsbehelfsbelehrung
Gegen diesen Bescheid kann innerhalb eines Monats nach Bekanntgabe Widerspruch erhoben werden.` },
{ id: '02 JC Bewilligung OCR-Fehler', kachel: 'jc', soll: { art: 'jc', datum: '2026-12-01', wid: '2027-01-05' }, text: `J0bcenter Nürnberg-Stadt
Richard-Wagner-P1atz 5, 9O443 Nürnberg
Datum: O1.12.2O26
Bescheid über Leistungen nach dem SGB ll - Grund-
sicherungsgeld
Bewilligungszeitraum 0l.01.2027 bis 30.06.2027
Bedarfs gemeinschaft
Rege1bedarf l.0l2,OO
Kosten der Unterkunft und Heizung 755, 00
Anzurechnendes Einkommen O,OO
Zahlbetrag monatlich l.767,OO
Rechtsbehe1fsbelehrung
Gegen diesen Bescheid kann innerha1b eines Monats nach Bekanntgabe Wider-
spruch erhoben werden.` },
{ id: '03 JC Bewilligung Datum mit Monatsname', kachel: 'jc', soll: { art: 'jc', datum: '2026-12-01', wid: '2027-01-05' }, text: `Jobcenter Fürth Stadt
Fürth, 1. Dezember 2026
Bewilligungsbescheid
Leistungen nach dem Zweiten Buch Sozialgesetzbuch (SGB II) – Grundsicherungsgeld
für die Bedarfsgemeinschaft Beispiel
Bewilligungszeitraum: 01.01.2027 bis 31.12.2027
Regelbedarf 563,00 EUR
Kosten der Unterkunft und Heizung 540,00 EUR
Zahlbetrag 1.103,00 EUR
Rechtsbehelfsbelehrung: Gegen diesen Bescheid kann innerhalb eines Monats nach Bekanntgabe Widerspruch erhoben werden.` },
{ id: '04 JC Bescheid, Datum nur im Spaltenkopf, Antrag vom früher', kachel: null, soll: { art: 'jc', datum: '2026-12-01', wid: '2027-01-05' }, text: `Jobcenter Landkreis Forchheim
Ihr Zeichen   Unser Zeichen   Datum
              412-BG-4455     01.12.2026
Änderungsbescheid
Mein Bescheid vom 03.09.2026 wird für die Zeit ab 01.01.2027 geändert.
Leistungen nach dem SGB II (Grundsicherungsgeld) für die Bedarfsgemeinschaft
Regelbedarf 563,00
Kosten der Unterkunft und Heizung 498,00
Zahlbetrag 1.061,00
Rechtsbehelfsbelehrung
Gegen diesen Bescheid kann innerhalb eines Monats nach Bekanntgabe Widerspruch erhoben werden.` },
{ id: '05 Wohngeldbescheid', kachel: 'wg', soll: { art: 'wg', datum: '2026-12-01', wid: '2027-01-05' }, text: `Stadt Erlangen – Wohngeldstelle
Erlangen, den 01.12.2026
Aktenzeichen: 50-WG-2026/01234
Wohngeldbescheid
Ihnen wird Wohngeld in Höhe von 214,00 EUR monatlich für die Zeit vom 01.12.2026 bis 30.11.2027 bewilligt.
Zahl der zu berücksichtigenden Haushaltsmitglieder: 3
Monatliches Gesamteinkommen 1.850,00 EUR
Zu berücksichtigende Miete 640,00 EUR
Rechtsbehelfsbelehrung
Gegen diesen Bescheid kann innerhalb eines Monats nach seiner Bekanntgabe Klage beim Bayerischen Verwaltungsgericht Ansbach erhoben werden.` },
{ id: '06 Wohngeld Ablehnung', kachel: null, soll: { art: 'wg', datum: '2026-11-27', wid: '2027-01-04' }, text: `Landratsamt Erlangen-Höchstadt
Wohngeldbehörde
Datum 27.11.2026
Ablehnungsbescheid
Ihr Antrag auf Wohngeld vom 02.10.2026 wird abgelehnt.
Gründe: Das Gesamteinkommen übersteigt die Höchstgrenze nach dem Wohngeldgesetz (WoGG).
Rechtsbehelfsbelehrung: Gegen diesen Bescheid kann innerhalb eines Monats nach Bekanntgabe Klage erhoben werden.` },
{ id: '07 Familienkasse KiZ Ablehnung', kachel: 'fk', soll: { art: 'fk', datum: '2026-12-01', wid: '2027-01-05' }, text: `Familienkasse Bayern Nord
90316 Nürnberg
Kindergeld-Nr.: 123FK456789
Datum: 01.12.2026
Bescheid
Ihr Antrag auf Kinderzuschlag vom 20.10.2026 wird abgelehnt.
Begründung: Mit dem zu berücksichtigenden Einkommen der Eltern in Höhe von 2.950,00 Euro wird die Höchsteinkommensgrenze überschritten (§ 6a Bundeskindergeldgesetz – BKGG).
Rechtsbehelfsbelehrung
Gegen diesen Bescheid ist der Widerspruch zulässig. Der Widerspruch ist innerhalb eines Monats nach Bekanntgabe bei der oben bezeichneten Familienkasse einzulegen.` },
{ id: '08 Familienkasse Kindergeld Aufhebung (Einspruch)', kachel: 'fk', soll: { art: 'kg', datum: '2026-12-01', wid: '2027-01-05' }, text: `Familienkasse Bayern Nord
Kindergeld-Nr.: 123FK456789
01.12.2026
Bescheid über die Aufhebung der Kindergeldfestsetzung
Die Festsetzung des Kindergeldes für das Kind Lena wird ab Januar 2027 gemäß § 70 Abs. 2 EStG aufgehoben.
Rechtsbehelfsbelehrung
Dieser Bescheid kann mit dem Einspruch angefochten werden. Der Einspruch ist bei der Familienkasse schriftlich einzureichen. Die Frist für die Einlegung des Einspruchs beträgt einen Monat.` },
{ id: '09 Mahnbescheid', kachel: 'ab', soll: { art: 'mb', frist: '2W-Zustellung' }, text: `Amtsgericht Coburg
– Zentrales Mahngericht –
Geschäftsnummer: 25-1234567-0-1
Mahnbescheid
vom 26.11.2026
Antragsteller: Energie Franken GmbH
macht gegen Sie folgenden Anspruch geltend:
Hauptforderung 482,17 EUR
Kosten 36,00 EUR
Das Gericht hat nicht geprüft, ob dem Antragsteller der Anspruch zusteht.
Es fordert Sie hiermit auf, innerhalb von zwei Wochen seit der Zustellung dieses Bescheids entweder die vorstehend bezeichneten Beträge zu begleichen oder dem Gericht auf dem beigefügten Vordruck mitzuteilen, ob und in welchem Umfang Sie dem Anspruch widersprechen.
Wenn Sie die geforderten Beträge nicht begleichen und auch nicht Widerspruch erheben, kann der Antragsteller nach Ablauf der Frist einen Vollstreckungsbescheid erwirken.` },
{ id: '10 Mahnbescheid OCR-Fehler', kachel: 'ab', soll: { art: 'mb', frist: '2W-Zustellung' }, text: `Amtsgericht Hagen
Zentrales Mahn gericht
Mahn bescheid vom 26.ll.2026
Antragsteller: Telekom Deutschland GmbH
Hauptforderung 2l9,4O EUR
Das Gericht hat nicht geprüft, ob dem Antragsteller der Anspruch zusteht.
Es fordert Sie auf, innerhalb von zwei Wochen seit der Zu-
stellung dieses Bescheids die Beträge zu begleichen oder mitzuteilen, ob Sie dem Anspruch wider-
sprechen.` },
{ id: '11 Vollstreckungsbescheid', kachel: 'ab', soll: { art: 'vb', frist: '2W-Zustellung' }, text: `Amtsgericht Coburg – Zentrales Mahngericht
Geschäftsnummer: 25-1234567-0-1
Vollstreckungsbescheid
Auf der Grundlage des Mahnbescheids, zugestellt am 28.11.2026, ergeht Vollstreckungsbescheid wegen
Hauptforderung 482,17 EUR
Gegen diesen Vollstreckungsbescheid können Sie innerhalb einer Notfrist von zwei Wochen seit der Zustellung Einspruch einlegen.` },
{ id: '12 Inkasso mit Zahlungsfrist und Drohung', kachel: 'ab', soll: { art: 'inkasso', fest: '2026-12-15' }, text: `EOS Deutscher Inkasso-Dienst GmbH
Hamburg, 01.12.2026
Aktenzeichen: 1234567890
Forderung der Otto GmbH & Co KG
Sehr geehrter Herr Beispiel,
unsere Auftraggeberin hat uns mit dem Einzug der Forderung beauftragt.
Hauptforderung 189,90 EUR
Inkassokosten 40,95 EUR
Gesamtforderung 230,85 EUR
Bitte überweisen Sie den Gesamtbetrag bis zum 15.12.2026 auf das unten genannte Konto.
Sollte die Zahlung ausbleiben, werden wir ohne weitere Ankündigung einen gerichtlichen Mahnbescheid beantragen.` },
{ id: '13 Inkasso „binnen 7 Tagen"', kachel: 'ab', soll: { art: 'inkasso', dauer: '7T' }, text: `Riverty Services GmbH
Inkasso
Letzte Mahnung vor gerichtlichen Schritten
Offener Betrag: 97,43 €
Zahlen Sie den Betrag binnen 7 Tagen. Andernfalls leiten wir das gerichtliche Mahnverfahren ein.` },
{ id: '14 Anhörung fester Tag', kachel: 'jc', soll: { art: 'anh', datum: '2026-12-01', fest: '2026-12-18' }, text: `Jobcenter Erlangen-Höchstadt
Datum: 01.12.2026
BG-Nummer: 73514//0001234
Anhörung nach § 24 SGB X
Sehr geehrte Frau Beispiel,
nach meinen Erkenntnissen haben Sie in der Zeit vom 01.08.2026 bis 31.10.2026 Grundsicherungsgeld in Höhe von 1.240,00 Euro zu Unrecht bezogen.
Sie haben eine Beschäftigung aufgenommen und dies nicht mitgeteilt.
Es ist beabsichtigt, die Bewilligung aufzuheben und den Betrag zurückzufordern (§ 48 SGB X, § 50 SGB X).
Sie erhalten Gelegenheit, sich bis zum 18.12.2026 zu dem Sachverhalt zu äußern.` },
{ id: '15 Anhörung Dauer „zwei Wochen nach Zugang"', kachel: 'ab', soll: { art: 'anh', datum: '2026-12-01', dauer: '2W' }, text: `Stadt Nürnberg – Sozialamt
Nürnberg, den 01.12.2026
Anhörung gemäß § 24 SGB X
Wir beabsichtigen, die Leistung ab 01.01.2027 herabzusetzen.
Bevor wir entscheiden, geben wir Ihnen Gelegenheit, sich innerhalb von zwei Wochen nach Zugang dieses Schreibens zu äußern.
Ihre Leistungen wurden bis zum 31.03.2027 bewilligt.` },
{ id: '16 Mitwirkung, Frist mit Monatsname', kachel: 'jc', soll: { art: 'mit', datum: '2026-12-01', fest: '2026-12-15' }, text: `Jobcenter Bamberg Stadt
Datum: 01.12.2026
Aufforderung zur Mitwirkung
Für die Entscheidung über Ihren Weiterbewilligungsantrag vom 20.11.2026 werden noch Unterlagen benötigt:
- Kontoauszüge der letzten drei Monate
- Mietbescheinigung
Bitte reichen Sie diese Unterlagen bis spätestens 15. Dezember 2026 ein.
Haben Sie bis zum genannten Termin nicht reagiert, können die Leistungen ganz versagt werden (§§ 60, 66 SGB I).` },
{ id: '17 Mitwirkung OCR-Fehler', kachel: 'ab', soll: { art: 'mit', datum: '2026-12-01', fest: '2026-12-15' }, text: `Jobcenter Bamberg Stadt
Datum: 01.12.2026
Aufforderung zur Mit-
wirkung
Es fehlen noch Unter1agen: Kontoauszüge, Lohnabrechnungen Oktober bis November.
Bitte legen Sie die Nachweise bis zum 15.l2.2026 vor.
Rechtsfolgen: § 66 SGB l` },
{ id: '18 Rentenbescheid (nicht unterstützt)', kachel: 'ab', soll: { art: null, datum: '2026-12-01', dauer: '1M' }, text: `Deutsche Rentenversicherung Nordbayern
Versicherungsnummer 12 010160 B 123
Datum 01.12.2026
Rentenbescheid
Ihre Regelaltersrente beginnt am 01.02.2027. Die monatliche Rente beträgt 1.284,36 EUR.
Rechtsbehelfsbelehrung: Gegen diesen Bescheid können Sie innerhalb eines Monats nach seiner Bekanntgabe Widerspruch erheben.` },
{ id: '19 Pflegekasse Pflegegrad-Bescheid', kachel: 'pk', soll: { art: 'pk', datum: '2026-12-01', wid: '2027-01-05' }, text: `AOK Bayern – Die Gesundheitskasse – Pflegekasse
Versichertennummer: A123456789
Datum: 01.12.2026
Bescheid über Ihren Antrag auf Leistungen der Pflegeversicherung
Der Medizinische Dienst hat Sie begutachtet. Bei Ihnen liegt Pflegegrad 2 vor (SGB XI).
Gesamtpunkte 34,5
Ab 01.11.2026 erhalten Sie Pflegegeld in Höhe von 347,00 EUR monatlich.
Rechtsbehelfsbelehrung: Gegen diesen Bescheid können Sie innerhalb eines Monats nach Bekanntgabe Widerspruch einlegen.` },
{ id: '20 JC Aufhebungs- und Erstattungsbescheid', kachel: 'jc', soll: { art: 'jc-aufhebung', datum: '2026-12-01', wid: '2027-01-05' }, text: `Jobcenter Erlangen-Höchstadt
Datum: 01.12.2026
BG-Nummer: 73514//0001234
Aufhebungs- und Erstattungsbescheid
Die Entscheidung über die Bewilligung von Grundsicherungsgeld nach dem SGB II wird für die Zeit vom 01.08.2026 bis 31.10.2026 teilweise aufgehoben (§ 48 SGB X).
Die zu Unrecht gezahlten Leistungen in Höhe von 1.240,00 Euro sind von Ihnen zu erstatten (§ 50 SGB X).
Bitte überweisen Sie den Betrag bis zum 15.01.2027 an die Bundesagentur für Arbeit.
Rechtsbehelfsbelehrung
Gegen diesen Bescheid kann innerhalb eines Monats nach Bekanntgabe Widerspruch erhoben werden.` },
{ id: '21 JC Minderungsbescheid (Sanktion)', kachel: 'jc', soll: { art: 'jc-minderung', datum: '2026-12-01', wid: '2027-01-05' }, text: `Jobcenter Nürnberg-Stadt
Datum: 01.12.2026
Bescheid über die Minderung des Grundsicherungsgeldes
Ihr Regelbedarf wird für die Zeit vom 01.01.2027 bis 31.03.2027 um 30 Prozent gemindert, das sind 168,90 Euro monatlich (§§ 31, 31a, 31b SGB II).
Begründung: Sie haben eine zumutbare Arbeit ohne wichtigen Grund nicht aufgenommen.
Rechtsbehelfsbelehrung
Gegen diesen Bescheid kann innerhalb eines Monats nach Bekanntgabe Widerspruch erhoben werden. Der Widerspruch hat keine aufschiebende Wirkung (§ 39 SGB II).` },
{ id: '22 JC Ablehnungsbescheid', kachel: null, soll: { art: 'jc-ablehnung', datum: '2026-12-01', wid: '2027-01-05' }, text: `Jobcenter Fürth Land
Zirndorf, 01.12.2026
Ablehnungsbescheid
Ihr Antrag vom 10.11.2026 auf Leistungen nach dem SGB II (Grundsicherungsgeld) wird abgelehnt.
Sie sind nicht hilfebedürftig, weil das anzurechnende Einkommen von 1.950,00 Euro den Bedarf übersteigt.
Rechtsbehelfsbelehrung
Gegen diesen Bescheid kann innerhalb eines Monats nach Bekanntgabe Widerspruch erhoben werden.` },
{ id: '23 JC Einladung Meldetermin', kachel: 'ab', soll: { art: 'termin', datum: '2026-12-01', fest: '2026-12-10' }, text: `Jobcenter Erlangen-Höchstadt
Datum: 01.12.2026
Einladung
Bitte kommen Sie am 10.12.2026 um 09:30 Uhr in das Jobcenter, Zimmer 214.
Ich möchte mit Ihnen über Ihre berufliche Situation sprechen.
Dies ist eine Einladung nach § 59 SGB II in Verbindung mit § 309 SGB III.
Rechtsfolgenbelehrung: Wenn Sie ohne wichtigen Grund nicht erscheinen, wird Ihr Grundsicherungsgeld gemindert.` },
{ id: '24 Sozialamt Grundsicherung im Alter', kachel: 'sa', soll: { art: 'sa', datum: '2026-12-01', wid: '2027-01-05' }, text: `Stadt Erlangen
Amt für Soziales
Erlangen, den 01.12.2026
Aktenzeichen: 50.2-GS-778
Bescheid über Grundsicherung im Alter und bei Erwerbsminderung nach dem SGB XII
Regelsatz 563,00
Kosten der Unterkunft und Heizung 520,00
Einzusetzendes Einkommen 742,18
Zahlbetrag 340,82
Rechtsbehelfsbelehrung: Gegen diesen Bescheid kann innerhalb eines Monats nach Bekanntgabe Widerspruch erhoben werden.` },
{ id: '25 Nebenkostenabrechnung', kachel: 'vm', soll: { art: 'vm' }, text: `Hausverwaltung Müller GmbH
Erlangen, 01.12.2026
Betriebskostenabrechnung 2025
Abrechnungszeitraum: 01.01.2025 bis 31.12.2025
Grundsteuer 1.240,00 € 186,00 €
Müllabfuhr 980,00 € 147,00 €
Hausmeister 2.400,00 € 360,00 €
Ihre Vorauszahlungen gesamt 1.800,00 €
Nachzahlung 312,40 €
Bitte überweisen Sie den Betrag innerhalb von 30 Tagen.` },
{ id: '26 Krankenkasse Ablehnung (nicht unterstützt)', kachel: 'ab', soll: { art: null, datum: '2026-12-01', dauer: '1M' }, text: `Techniker Krankenkasse
Hamburg, 01.12.2026
Ihr Antrag auf Kostenübernahme
Sehr geehrte Frau Beispiel,
leider können wir die Kosten für das beantragte Hilfsmittel nicht übernehmen.
Rechtsbehelfsbelehrung: Gegen diesen Bescheid können Sie innerhalb eines Monats nach Bekanntgabe Widerspruch einlegen.` },
{ id: '27 Bescheid OHNE Rechtsbehelfsbelehrung', kachel: 'jc', soll: { art: 'jc', datum: '2026-12-01', wid: '1 Jahr (§ 66 SGG)' }, text: `Jobcenter Erlangen-Höchstadt
Datum: 01.12.2026
Bescheid
Leistungen nach dem SGB II – Grundsicherungsgeld – für die Bedarfsgemeinschaft
Regelbedarf 563,00
Kosten der Unterkunft und Heizung 480,00
Zahlbetrag 1.043,00
Mit freundlichen Grüßen` },
{ id: '28 JC Bescheid, Jahr falsch gelesen (2O26->2028)', kachel: 'jc', soll: { art: 'jc', datum: '2026-12-01', wid: '2027-01-05' }, text: `Jobcenter Erlangen-Höchstadt
Datum: 01.12.2028
Bescheid über Grundsicherungsgeld nach dem SGB II
Bedarfsgemeinschaft
Regelbedarf 563,00
Zahlbetrag 1.043,00` },
{ id: '29 JC Bescheid, Tag falsch gelesen (01->07)', kachel: 'jc', soll: { art: 'jc', datum: '2026-12-01', wid: '2027-01-05' }, text: `Jobcenter Erlangen-Höchstadt
Datum: 07.12.2026
Bescheid über Grundsicherungsgeld nach dem SGB II
Bedarfsgemeinschaft
Regelbedarf 563,00
Zahlbetrag 1.043,00` },
{ id: '30 Anhörung zum Kindergeld (Familienkasse)', kachel: 'fk', soll: { art: 'anh', datum: '2026-12-01', dauer: '2W' }, text: `Familienkasse Bayern Nord
01.12.2026
Kindergeld-Nr.: 123FK456789
Anhörung
Nach den vorliegenden Unterlagen hat Ihr Kind die Ausbildung im August 2026 beendet. Es ist beabsichtigt, die Kindergeldfestsetzung aufzuheben und 765,00 Euro Kindergeld zurückzufordern.
Bitte nehmen Sie hierzu innerhalb von 2 Wochen Stellung.` },
{ id: '31 JC Bewilligung Foto (Kopfzeile mit Adressblock vermischt, Satzzeichen vor Datum und BG-Nummer)', kachel: 'jc', soll: { art: 'jc', datum: '2026-10-14', bg: '48213//0005719' }, text: `Jobcenter Musterstadt
Beispielweg 3, 12345 Musterstadt
Mein Zeichen: 67890
BG-Nummer. _48213//0005719
Frau (Bei jeder Antwort bitte angeben)
Erika Beispiel
Lindenallee 9 Telefon: 0123/4567-100
12345 Musterstadt Telefax:
E-Mail
Datum ‚14.10.2026
Bewilligung von Leistungen zur Sicherung des Lebensunterhalts
Sehr geehrte Frau Beispiel,
auf Ihren Antrag vom 20.09.2026 bewillige ich Ihnen und den mit Ihnen in einer Bedarfsgemeinschaft lebenden
Personen für die Zeit vom 01.10.2026 bis 30.09.2027 folgende Leistungen:
Monatlicher Gesamtbetrag für Oktober 2026 bis September 2027 in Höhe von 1.234,56 Euro
Wie sich die Leistungen nach dem Zweiten Buch Sozialgesetzbuch - SGB Il im Einzelnen zusammensetzen,
können Sie dem beiliegenden Berechnungsbogen entnehmen.` }
];
