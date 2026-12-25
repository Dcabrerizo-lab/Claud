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

## Wohnberechtigungsschein (Stand 25.12.2026)
Kein Bundesmuster. Landesvordruck → ausfüllen (`src/wbs-antrag.js`, Felder `src/wbs-felder.js`). Sonst `datenblatt()`: dieselben Angaben geordnet zum Abschreiben oder Beilegen.

| Land | Stand | Was SoLo einträgt | Von Hand |
|---|---|---|---|
| BE | gebaut: BauWohn 502 (11.26) und Einkommenserklärung BauWohn 504 (08.26) je Person | fast alles | Einzelheiten bei „ja“, zweite Anschrift |
| BY | gebaut: WBS I (April 2026), Stabau III a und III b | WBS I fast alles; III a/b nur Personen und „eigene Einnahmen“ | Beträge in III a/b (Datei rechnet Summen nur im PDF-Programm), Miete je m² |
| BB | gebaut: landeseinheitlich vorgeschriebener Vordruck (ABl. 5/2020) | fast alles, Einkommen bis 4 Zeilen je Person | laufende Nummern bei Personenkreisen, Einzelheiten bei „ja“ |
| BW | „möglich“, immer mit Datenblatt: Anlage 4 zu § 15 LWoFG (2010, Datei der Gemeinde Karlsbad). Die neuere Anlage 4 (Kirchheim am Neckar, 20.09.2024) hat keine ausfüllbaren Felder; viele Städte nutzen eigene Fassungen | Personen, Merkmale, jetzige Sozialwohnung | Einkommen, Vermögen, Raumbedarf (Felder mehrfach gleich benannt) |
| RP | „möglich“, immer mit Datenblatt: Anlage 3.1 zu § 17 LWoFG (Datei der Verbandsgemeinde Herrstein-Rhaunen, deren Anschrift vorgedruckt ist → `behoerde`, anderswo nicht verwenden) | Personen, Behinderung, Pflege, Ja/Nein-Fragen; 3 weitere Personen | Familienstand, Erwerb, Verhältnis (Auswahllisten), Anlage Einkommen (Datei fehlt) |
| HB | Datenblatt; Vordruck vorhanden, bau.bremen.de und buergerservice.bremen.de antworten hier mit 403 | | **Datei nachreichen** (Antrag „ausfüllbar“, Anlage 1 Stand Juli 2024) |
| NW | Datenblatt; Anlage 1 und 2 zum Runderlass vom 12.12.2009 (recht.nrw.de), Verbindung hier abgebrochen; Städte haben eigene Vordrucke | | **Datei nachreichen**, dann prüfen, ob noch gültig |
| SL, ST, MV, NI, SH, HE, SN, TH, HH (HE, SN, HH eigens gesucht; HH-Seite hier nicht erreichbar; SN: Dresden hat einen eigenen Hauptantrag) | Datenblatt; in der Suche am 25.12.2026 nur Vordrucke einzelner Städte und Kreise oder keiner gefunden (kein Beweis, dass es keinen Landesvordruck gibt) | | |

Fallen in den Dateien:
- BB: Bei „Ort, Datum“ steht im leeren Original „, 21.01.2020“ → wird geleert. Name und Vorname sind ein Feld.
- BY Stabau III a/b: Summen mit „0,00“ vorbelegt; beim Ausfüllen durch SoLo rechnet die Datei nicht. Deshalb keine Beträge; die Nullen werden geleert.
- BY WBS I: Feld „Datuum Beginn“ (Ehe) nimmt nur Tag/Monat an → von Hand.
- RP: Auswahllisten sind mit „nicht eheliche Lebensgemeinschaft“ und „Nichterwerbstätigkeit“ vorbelegt und bei allen Personen dasselbe Feld → werden geleert, von Hand.
- BE: In Teil 3 der Einkommenserklärung steht „Nein“ links von „Ja“. BE BauWohn 502 hat Kästchen mit Tippfehler im Namen (`Kontrollkästche99`, `Kontrollkästche100`).
- Lange Namen: feste Schriftgrößen (BE 12, BY 10) lassen sich beim Speichern nicht ändern. BE trennt am Bindestrich; passt es nicht, bleibt die ganze Zeile leer und steht in `vonHand()`.
- Zeichen wie „ı“ oder „ş“ zeichnet `src/schriftzug.js` als Umrisse (repariertes pdf.js nötig); ohne Zeichner bleibt die Zeile leer und wird gemeldet. „ı“, „Ł“, „ł“ hielt pdf.js für bekannt und ließ sie über den Feldrand laufen (behoben in `scripts/pdfjs-xfa.js`).
- BW: „monatl. Betrag“, „Name“, „Begründung …“ und „Art und Wert des Vermögens …“ kommen mehrfach vor.

Test am Original: `WBS_PDF=<Ordner> PDFJS=<pdfjs-dist> node test/test-wbs-antrag.js`. Noch nicht in der App: Oberfläche, Texte, Paket.

Quellen WBS (25.12.2026; BauWohn 502, WBS I und Stabau III a/b lagen schon vor, Fundstelle laut Suche, übrige Dateien neu geladen):
- BE https://www.berlin.de/sen/stadt/_assets/service/formular-center/bereich-wohnen/bauwohn502.pdf und …/bauwohn-504---einkommenserklaerung.pdf
- BY https://stmb.bayern.de/assets/stmi/wohnen/wohnberechtigungundrecht/formblatt_wbs_i_ausfüllbar.pdf ; Stabau III a https://mobilitaet.bayern.de/assets/stmi/wohnen/foerderung/antrag_stabau_iiia.pdf, III b https://mobilitaet.bayern.de/assets/stmi/wohnen/wohnberechtigungundrecht/antrag_stabau_iiib_mai_2018.pdf (beide bitgleich)
- BB https://bravors.brandenburg.de/verwaltungsvorschriften/wbs_2020 (Vorschrift: Vordruck ist landeseinheitlich zu verwenden), Datei https://bravors.brandenburg.de/sixcms/media.php/66/Antrag%20WBS.pdf
- BW https://www.karlsbad.de/resources/ecics_3302.pdf; neuere Anlage 4 ohne Felder https://kirchheim-neckar.de/resources/ecics_102.pdf
- RP https://www.vg-hr.de/bilder-dokumente/dokumente-pdf-s-formulare/formulare-allgemein/9-vordruck-antrag-wohnberechtigungsschein-17-lwofg.pdf
- Nicht abrufbar: HB https://bau.bremen.de/sixcms/media.php/13/Antrag%20auf%20den%20Wohnberechtigungsschein_ausf%C3%BCllbar.pdf (403), NW https://recht.nrw.de/system/files/BA/13805-10541-smbl_238_20091212_a_anlage1u2.pdf (Verbindungsabbruch), HH https://www.hamburg.de/service/info/11268748/n0/ (keine Antwort)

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
