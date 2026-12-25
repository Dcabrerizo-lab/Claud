# Vordrucke Wohngeld und Wohnberechtigungsschein je Land (Stand 25.12.2026)

PDFs nie ins Repo. Vor dem Bau jeder Fassung die Datei neu laden und mit `tools/pdf-fingerabdruck.js` festhalten.

## Wohngeld, Mietzuschuss (Erstantrag)
Fast überall das „Bundesmuster“ mit 11 Seiten und denselben Fragen, technisch in vier Fassungen. Dazu zwei eigene Vordrucke.

| Fassung | Länder, Datei selbst geprüft | Vermutlich gleich, Datei hier nicht abrufbar | Felder |
|---|---|---|---|
| A1 (Bundesmuster barrierefrei v2.3) | BW, BB, SL | HB, HH, NW | 434 |
| A2 (Bundesmuster, Namen `MZ1.3-…`) | BE, SN (Dresden) | | 434 |
| B (Bundesmuster 01/2023, Feldnamen nur Zahlen) | HE, MV, RP (Datei bitgleich) | | 408 |
| C (Formularservice) | NI, TH | | 404 |
| BY (eigener Vordruck, 8 Seiten) | BY | | 385 |
| ST (eigener Vordruck 251001, 9 Seiten) | ST | | 377 |

- A1 und A2: 289 Felder auf den nummerierten Seiten, 288 davon an derselben Stelle.
- Schleswig-Holstein: laut Übersicht kein Landesvordruck, Kommunen nutzen das Bundesmuster (Beispiel Kiel, Datei hier nicht abrufbar).
- Viele Städte haben zusätzlich eigene Dateien; der Fingerabdruck entscheidet, unbekannte Datei → nichts eintragen.
- Offen: Lastenzuschuss (Eigentum), Weiterleistungsantrag, neue Vordrucke zur Wohngeldreform 2027.

## Wohnberechtigungsschein
Kein Bundesmuster. Landesvordruck gefunden: BY (WBS I, Stabau III a/b), BE (BauWohn 502 + Einkommenserklärung), BB (landeseinheitlich vorgeschrieben), HB, SL, RP, ST. In BW, NW, NI, HE, SH, SN, MV, TH je Stadt/Kreis verschieden oder noch nicht geklärt.
Regel: Landesvordruck → ausfüllen. Sonst Datenblatt mit denselben Angaben zum Beilegen/Abschreiben und zuständige Stelle.

## Technik (gebaut 25.12.2026: alle sechs Fassungen)
- `src/wohngeld-antrag.js`: Fragen, `fehlende()`, `eintraege()`, `vonHand()`, `fuellen()` mit pdf.js (verschlüsselte, aber zum Ausfüllen freigegebene Dateien). `src/wohngeld-felder.js` erzeugt `tools/wohngeld-felder.js`.
- Test am Original: `WG_PDF=<Ordner> PDFJS=<pdfjs-dist> node test/test-wohngeld-antrag.js`.
- Fallen: A2 nennt den Familienstand von Person 1 und 4 gleich (bleibt leer). A1 nennt „männlich“ bei Person 2 `Auswahl1`. Fragen 18 und 19: Feldnamen passen nicht zur Beschriftung (nicht genutzt). Dresden druckt die Anschrift der Behörde vor.
- Bayern und Sachsen-Anhalt: eigene Fragenlisten (`HAUS_BY`, `HAUS_ST`), weil manche Fragen etwas anderes meinen (Bayern 11, 14, 15, 17, 23, 29; Sachsen-Anhalt 18: 3 Jahre statt 12 Monate). Sachsen-Anhalt: In der Tabelle zu Frage 6 passen Feldname und Spalte nicht zusammen.
- Noch nicht in der App: Oberfläche, Texte, Paket.

## Quellen (geladen 25.12.2026)
- BW https://sbwmedia.landbw.de/documents/wm/wohngeld/Mietzuschuss%20nach%20dem%20Wohngeldgesetz%20BUND%20bf%20v2.3.pdf
- BB https://mil.brandenburg.de/sixcms/media.php/9/Mietzuschuss_nach_WoGG_BUND.pdf
- SL https://www.saarland.de/SharedDocs/Downloads/DE/mibs/tp_bauen_und_wohnen/wohngeld/Antrag_Mietzuschuss.pdf?__blob=publicationFile&v=9
- BE https://www.berlin.de/sen/stadt/_assets/service/formular-center/bereich-wohnen/bauwohnwog1-1.pdf
- SN (Dresden) https://www.dresden.de/media/pdf/sozialamt/formulare/Wohngeldantrag_Mietzuschuss.pdf
- RP https://mkbwk.rlp.de/fileadmin/07/Bilder/Themen/Bauen_und_Wohnen/Wohngeld/Antrag_auf_Mietzuschuss.pdf
- MV https://land-mv.de/sites/default/files/documents/Antrag%2520auf%2520Mietzuschuss.pdf
- HE (Kreis Groß-Gerau) https://www.kreisgg.de/fileadmin/Soziale_Sicherung_Chancengleichheit/Wohngeldstelle/Formulare/MZAntrag2023Hessen.pdf
- NI https://www.bus.formularservice.niedersachsen.de/cpa/cfs/eject/pdf?MANDANTID=4&FORMID=3692&INFODIENSTE_OE_ID=347453745
- TH https://thformular.thueringen.de/thueform/cfs/eject/pdf/4366.pdf?MANDANTID=18&FORMUID=WOHNG-113-DE-FL
- BY https://www.stmb.bayern.de/assets/stmi/wohnen/wohngeld/35_mz_antrag_bildschirm.pdf
- ST https://mid.sachsen-anhalt.de/api/media/251001.pdf?collection=document

## BAföG, Berufsausbildungsbeihilfe, Ausbildungsgeld (bundesweit, Abruf 25.12.2026)
| Vordruck | Stand | Lösung |
|---|---|---|
| Formblatt 01 Antrag | „Stand 2025“, Datei vom 02.06.2026, 235 Felder | ausfüllbar |
| Formblatt 03 Einkommenserklärung (je Elternteil/Ehegatte) | „Stand 2025“, Datei vom 12.05.2026, 127 Felder | ausfüllbar |
| Formblatt 04 eigene Kinder | „Stand 2025“, Datei vom 05.05.2025, 50 Felder | ausfüllbar |
| Formblatt 02 | – | füllt die Ausbildungsstätte aus, nur genannt |
| Formblätter 05 bis 10 | „v2025“ | nur genannt (05, 06, 07, 08), nicht gebaut |
| Berufsausbildungsbeihilfe | kein öffentlicher Vordruck gefunden | Datenblatt; Antrag online, persönlich oder telefonisch 0800 4 5555 00 |
| Ausbildungsgeld | „Formulare: auf Anfrage“, online möglich | Datenblatt |

- Übersicht: https://www.xn--bafg-7qa.de/bafoeg/de/bafoeg-foerderung/antrag-stellen/bafoeg-formblaetter-und-unterlagen/bafoeg-formblaetter-und-unterlagen_node.html (Dateien unter /bafoeg/shareddocs/downloads/formblaetter/v2025/formblatt_1.pdf, _3.pdf, _4.pdf)
- BAB: https://www.arbeitsagentur.de/bildung/ausbildung/berufsausbildungsbeihilfe-bab, https://www.arbeitsagentur.de/datei/merkblatt-bab_ba013469.pdf
- Ausbildungsgeld: https://www.arbeitsagentur.de/datei/erlaeuterung-ausbildungsgeld_ba047268.pdf (Einkommen zählt nur während der beruflichen Ausbildung)
- Reihenfolge des BAB-Datenblatts nach dem Vordruck „BAB01neu – 06/2021“ der Bundesagentur für Arbeit (veröffentlicht über FragDenStaat, nicht ausfüllbar, möglicherweise überholt): https://media.frag-den-staat.de/files/foi/836301/anlage2-antragaufberufsausbildungsbeihilfe0621.pdf
- Recht (gesetze-im-internet.de, Abruf 25.12.2026): § 11 Abs. 2a, 3, § 28 Abs. 2, 4 BAföG; § 60, § 67 SGB III
- Fallen: Formblatt 04 vertauscht die Kreuzwerte bei „wohnt mit mir in einem Haushalt“ (Kästchen „ja“ heißt „nein“). Formblatt 01 nennt „studentisch gesetzlich versichert“ intern „studentisch familienversichert“. Kopffelder haben auf mehreren Seiten denselben Namen. Datum in Kästchen TTMMJJJJ ohne Punkte. Schrift fest 12 pt: Die Spalten im Werdegang fassen nur etwa 15 Zeichen, sonst Beiblatt.
- Test am Original: `BAF_PDF=<Ordner> PDFJS=<pdfjs-dist> node test/test-bafoeg-antrag.js`.
