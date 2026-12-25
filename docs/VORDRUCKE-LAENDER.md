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

# Unterhaltsvorschuss (Stand 25.12.2026)
Zuständig: Jugendamt (Unterhaltsvorschussstelle). Kein amtlich vorgeschriebenes Bundesformular gefunden, aber ein gemeinsamer Vordruck („EfA-Version“, 12 Seiten), der in mehreren Ländern im Einsatz ist. Dieselben Fragen und dieselbe Reihenfolge der Felder, drei technische Fassungen:

| Fassung | Datei selbst geprüft | Felder | Besonderheit |
|---|---|---|---|
| UVG-NI | Land Niedersachsen | 351 | ältere Texte: fragt nur nach Leistungen, die das Kind schon erhält |
| UVG-BW-2026-01 | Göppingen; Esslingen gleich | 351 | Schrift der Textfelder fehlt in der Göppinger Datei → `AntragBogen.fuellen` ergänzt sie; Esslingen druckt die Stelle und ein Aktenzeichen vor → beides wird geleert und gemeldet |
| UVG-BY-2026-01 | Rosenheim | 332 | kein Feld für Auslandsschuljahr von/bis und Nettolohn; ein Name für zwei Felder in 1.5 und bei der Lebensversicherung (bleibt frei); Geburtsdatum in 3.7 passt nicht in die Spalte |

- Nur Datenblatt: Dresden (eigener Vordruck 51.506/1, 221 Felder, andere Fragen), Ludwigsburg und Paderborn (keine Formularfelder), Dortmund (XFA, Stand 2017, Ändern gesperrt) und alle Stellen mit eigenem Vordruck.
- Datei nachreichen: Bremen (zwei Dateien, Abruf abgelehnt), Jerichower Land (Verbindung abgebrochen). Nicht mehr unter der gefundenen Adresse: Nordsachsen, Ahrweiler, Aurich, Tübingen. Nicht geprüft: BE, BB, HE, HH, MV, SL, SH, TH.
- Technik: `src/uvg-antrag.js` (Fragen, `fehlende`, `eintraege`, `vonHand`, `datenblatt`), `src/uvg-felder.js` (Feldnummern), `src/antrag-bogen.js` (gemeinsamer Rechenteil). Test am Original: `UVG_PDF=<Ordner mit ni.pdf, bw.pdf, by.pdf> node test/test-uvg-antrag.js`.

Quellen (geladen 25.12.2026):
- NI https://www.ms.niedersachsen.de/download/153806/Antragsvordruck_Unterhaltsvorschuss.pdf
- BW https://www.landkreis-goeppingen.de/site/LRA-GP-Internet-2024/get/params_E-1363055254/22289546/Antrag_Unterhaltsvorschuss_UA_aktual_07-2026.pdf
- BW https://www.landkreis-esslingen.de/site/LRA-ES-Internet-2019/get/params_E-1513760983/17137560/UVG%20Antrag%2032-101%2812.2025%29.pdf
- BY https://www.rosenheim.de/fileadmin/Buergerservice/Kinder-und-Jugendliche/Unterhaltsvorschuss/UVG_Antrag_2026.pdf
- SN (Dresden) https://www.dresden.de/media/pdf/jugend/UVG_Antrag.pdf

# Bildung und Teilhabe (Stand 25.12.2026)
Kein Bundesmuster und in der Suche kein Landesvordruck gefunden: Städte und Landkreise haben eigene Vordrucke. Standard ist daher das Datenblatt (`ButAntrag.datenblatt`) mit allen üblichen Angaben je Kind.

| Leistung, die das Kind bezieht | Art der Stelle (nie eine Anschrift von selbst) |
|---|---|
| Grundsicherungsgeld (SGB II) | Jobcenter |
| Sozialhilfe, Grundsicherung (SGB XII) | Sozialamt |
| Asylbewerberleistungen | die Stelle, die sie zahlt |
| Wohngeld, Kinderzuschlag | Stelle für Bildung und Teilhabe der Stadt, Gemeinde oder des Landkreises (je Land verschieden) |

- Ausfüllbar zugeordnet: Landkreis Heilbronn (53 Felder, Datei von Juli 2025; gilt nicht für das Jobcenter → dann nur Datenblatt). Falle: Die Textfelder nennen keine Schrift, der Text wäre im Ausdruck unsichtbar → `AntragBogen.fuellen` ergänzt sie. „Lebensunterhalt“ heißt dort die zweite Zeile der Anschrift. „DE“ der IBAN ist vorgedruckt.
- Nur Datenblatt: Bielefeld (59 Felder, Stand 2021 mit überholten Beträgen), Freising (keine Formularfelder, 2012).
- Datei nachreichen: Bremen V119a (Abruf abgelehnt), Kreis Recklinghausen und Fürstenfeldbruck (Verbindung abgebrochen). Nicht geprüft: Köln, Karlsruhe, Berlin (eigene Formularseite der Senatsverwaltung), Anlage der Jobcenter.
- Test am Original: `BUT_PDF=<Ordner mit hn.pdf> node test/test-but-antrag.js`.

Quellen (geladen 25.12.2026):
- Heilbronn https://www.landkreis-heilbronn.de/antrag-auf-leistungen-fuer-bildung-und-teilhabe-barrierefrei-pdf.128481.htm
- Bielefeld https://www.bielefeld.de/sites/default/files/datei/2021/0A-Antrag-BuT-02-2021.pdf
- Freising https://rs-fs.kreis-freising.de/images/static/Antrag_teilhabe.pdf
