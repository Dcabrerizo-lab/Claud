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

# Pflegegrad beantragen (Stand 25.12.2026)
Kein Einheitsformular, ein formloser Antrag genügt. `src/pflegegrad-antrag.js`: Schreiben an die Pflegekasse (`brief()`), Datenblatt für das Formular, das die Kasse danach schickt (`datenblatt()`). Test `test/test-pflegegrad-antrag.js`.
Quellen, gelesen am 25.12.2026: § 33 Abs. 1 SGB XI https://www.gesetze-im-internet.de/sgb_11/__33.html · § 18a Abs. 5 und 6 https://www.gesetze-im-internet.de/sgb_11/__18a.html · § 18c Abs. 2 https://www.gesetze-im-internet.de/sgb_11/__18c.html

# Feststellung einer Behinderung, Schwerbehindertenausweis (Stand 25.12.2026)
Kein Bundesmuster. `src/ausweis-antrag.js`, Test am Original: `SB_PDF=<Ordner mit by.pdf, be.pdf, bb.pdf, he.pdf, ni.pdf> node test/test-ausweis-antrag.js`.

| Land | Vordruck | Felder | Stand in SoLo | Quelle, geladen 25.12.2026 |
|---|---|---|---|---|
| BY | ZBFS Nr. 1700, Juni 2026 | 187 | ausfüllbar | https://www.zbfs.bayern.de/imperia/md/content/stmas/zbfs_2022/fb_iii/schwbg-antrag_2026_barrierefrei.pdf |
| BE | LAGeSo, Datei 20.02.2026 | 173 | ausfüllbar | https://www.berlin.de/lageso/_assets/behinderung/schwerbehinderung-versorgungsamt/publikationen/antrag-auf-feststellung-einer-behinderung.pdf |
| BB | LASV 09/2024 | 174 | ausfüllbar | https://lasv.brandenburg.de/sixcms/media.php/9/11_09%20Antrag_SchwbR_barrierefrei.pdf |
| HE | HAVS, April 2025 | 189 | ausfüllbar | https://rp-giessen.hessen.de/sites/rp-giessen.hessen.de/files/2025-04/erst_aenderungsantrag_sgb_ix_002_april_2025_bf.pdf |
| NI | SGB IX 10 LS, 01/26 | 84 + Auswahllisten | ausfüllbar | https://soziales.niedersachsen.de/download/227485 |
| ST | 432001 | | Datei nachreichen (Verbindung abgebrochen) | https://landesverwaltungsamt.sachsen-anhalt.de/fileadmin/Bibliothek/Politik_und_Verwaltung/LVWA/LVwA/Dokumente/5_famgesjugvers/511_schwb/432001.pdf |
| HH | Erstantrag | | Datei nachreichen (Verbindung abgebrochen) | https://www.hamburg.de/resource/blob/43364/3ef22c23eca266455113330c3c3217d0/erstantrag-nach-dem-schwerbehindertenrecht-data.pdf |
| HB | Erstantrag | | Datei nachreichen (403) | https://www.avib.bremen.de/sixcms/media.php/13/Erstantragformular-mit-EV-und-DSGVO.pdf |
| SH, SL | Seite nicht abrufbar | | Datei nachreichen | schleswig-holstein.de (LASG), saarland.de (LAS) |
| NW | Datei der Stadt Bielefeld nicht abrufbar | | Datei nachreichen | https://service.bielefeld.de/detail/-/vr-bis-detail/dokument/768278/download |
| BW, MV, RP, SN, TH | keine amtliche Landesdatei gefunden | | Datenblatt | |

Fallen: HE nennt Straße und Telefon gleich, BB beide Aktenzeichen (verschiedene Bedeutung), NI „beantragt am“ bei Unfall und Rente → von Hand. BB zeigt Antragsdatum, Pflegegrad und „ab“ (3.5) nur als leere Kästchen; das Feld „Rente ab“ heißt dort „Nein der Antrag wurde abgelehnt“. BE nennt „neu/verschlimmert“ auf der vierten Seite ja/nein. NI: Einverständnis zu weiteren Gesundheitsstörungen steht im Original schon auf „Ja“ → wird geleert; Geschlecht und Erwerbstätigkeit speichern den Wert nicht richtig → von Hand. Die Steuer-ID einzutragen heißt der Übermittlung an das Finanzamt zuzustimmen → nie ausfüllen.

# Elterngeld (Stand 25.12.2026)
Es gibt einen bundeseinheitlichen Antrag. `src/elterngeld-antrag.js`, Test am Original: `EG_PDF=<Ordner mit eg.pdf> node test/test-elterngeld-antrag.js`.

| Land | Vordruck | Felder | Stand in SoLo | Quelle, geladen 25.12.2026 |
|---|---|---|---|---|
| SN (Landkreis Zwickau) | Bundeseinheitlich, Geburten ab 01.04.2025, „Antragsversion April 2025“ | 692 | ausfüllbar (Hauptantrag, Anlagen von Hand) | https://landkreis-zwickau.de/uploads/formulare/BundeseinheitlicherElterngeldantragab01042025_851.pdf |
| BY | Eigener Antrag 01/2025, Hauptseiten ohne Felder, nennt noch die Grenze 200.000 Euro | – | Datenblatt | https://www.zbfs.bayern.de/imperia/md/content/zbfs_intranet/produktgruppe_i/formulare/beeg-antrag/2025_01_antragsunterlagen_gesamt.pdf |
| BW | Eigener Antrag L-Bank 07.26, ab 01.05.2025, ohne Felder | – | Datenblatt | https://www.l-bank.de/download/version/b469c9f9-27c1-4f60-a819-677d2565b02f/20260729_antrag_elterngeld_07.26_01-05-2025.pdf |
| BE (Pankow) | Bundeseinheitlich April 2024, ohne Felder, für Geburten bis 31.03.2025 | – | Datenblatt, neue Datei nachreichen | https://berlin.de/jugendamt-pankow/_assets/fachdienst-2/dokumente/240612-bundeseinheitlicher-antrag-fuer-geburten-ab-dem-01042024_1.pdf |
| NI | Bundeseinheitlich 12/2023, veraltet | 24 Seiten | Datenblatt, neue Datei nachreichen | https://www.ms.niedersachsen.de/download/190608/Antrag_auf_Elterngeld.pdf |
| BB, HB, NW, SH | nicht abrufbar (404, 403, 503, Verbindung abgebrochen) | | Datei nachreichen | brandenburg.de, buergerservice.bremen.de, bonn.de, schleswig-holstein.de |
| HE, HH, MV, RP, SL, ST, TH | keine Datei gesucht oder gefunden | | Datei nachreichen | |

Jede Datei mit demselben Fingerabdruck geht in jedem Land; unbekannte Datei → Datenblatt.
Fallen: „männlich“ ist im PDF falsch kodiert; Feldnamen passen oft nicht zur Frage (6c „Ausklammern 2E1 bis 2E6“, 2e „Familienstand 23 bis 29“). poppler (pdftoppm) zeigt die Kreuze dieser Datei nicht an, PDFium (Chrome) und eingeebnete Fassung schon: am Bild nur mit PDFium prüfen.

Regeln für die Lebensmonate (`pruefeMonate()`), gelesen am 25.12.2026 auf gesetze-im-internet.de: § 4 BEEG (Basis je Elternteil höchstens 12, zusammen 12 + 2; Basis bis Monat 14; ab Monat 15 ohne Lücke; Mindestbezug 2; Frühgeburt 13/14/15/16 ab 6/8/12/16 Wochen; gleichzeitig nur ein Monat in den ersten zwölf, Ausnahmen Abs. 6), § 4b (Bonus 2 bis 4 Monate, gleichzeitig, am Stück), § 4c (allein), § 7 Abs. 1 (rückwirkend drei Lebensmonate), § 2a (Geschwister, angenommene Kinder ab Aufnahme).
Nicht sicher und deshalb nie eingetragen (Grund `klaeren`): zählt der Partnerschaftsbonus für den Mindestbezug, Mutterschaftsmonate der Mutter im gemeinsamen Umfang, Stiefkind-Adoption (ab Geburt oder ab Aufnahme).
