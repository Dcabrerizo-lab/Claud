# Vordrucke Wohngeld, Wohnberechtigungsschein, Sozialhilfe und Rundfunkbeitrag je Land (Stand 25.12.2026)

PDFs nie ins Repo. Mitliefern neben der App: Abschnitt „Mitliefern“. Vor dem Bau jeder Fassung die Datei neu laden und mit `tools/pdf-fingerabdruck.js` festhalten.

## Lückenliste Leistung × Land (Stand 25.12.2026, 23:30)
**V** vorhanden: SoLo füllt den amtlichen Vordruck aus. **K** nur für genannte Kreise oder Städte, sonst Blatt. **S** die Person holt die Datei auf der Seite des Amts und wählt sie aus. **F** Vordruck gibt es, die Datei fehlt noch (bis dahin Blatt). **B** Blatt zum Abschreiben, kein landesweiter Vordruck gefunden.

| Land | Wohngeld (Miete) | Wohnberechtigungsschein | Schwerbehinderung | Elterngeld | Unterhaltsvorschuss | Bildung und Teilhabe | Sozialhilfe, Grundsicherung im Alter |
|---|---|---|---|---|---|---|---|
| BW | V | K (Anlage 4, Datei Karlsbad) | B | B (eigener Antrag ohne Felder) | K Göppingen, Esslingen | K Heilbronn | B |
| BY | V | V | V | B (eigener Antrag ohne Felder) | K Rosenheim | B | K Straubing-Bogen |
| BE | V | V | V | V | B | B | F |
| BB | V | V | V | V | B | B | B |
| HB | V (bundesweites Muster) | F (403) | F (403) | V | F | F (403) | F (403) |
| HH | S | B | F | V | B | B | B |
| HE | V (bundesweites Muster, Datei Kreis Groß-Gerau) | B | V | V | B | B | B |
| MV | V | B | B | V | B | B | B |
| NI | V | B | V | V | V („möglich“) | B | K Region Hannover |
| NW | S | F | F | V | B | F Recklinghausen | B |
| RP | V | K Herrstein-Rhaunen | B | V | B | B | B |
| SL | V | B | F | V | B | B | B |
| SN | V (bundesweites Muster, Datei Dresden) | B | B | V | B | B | B |
| ST | V | B | F | V | F Jerichower Land | B | B |
| SH | B | B | F | V | B | B | B |
| TH | V | B | B | V | B | B | B |

Bundesweit gleich in allen 16 Ländern: Grundsicherungsgeld (14 Formulare, seit 27.12.2026 mit UH2 und BB) **V**, Kindergeld (mit KG 12a Pflegekind und Anlage EU) **V**, Kinderzuschlag (mit Kurzantrag KiZ 1-K, KiZ 5c Unterhalt, KiZ 6 Vermögen) **V**, BAföG **V**. Bewusst nicht (27.12.2026): KiZ 5a und Anlage EKS (Selbständige: fast nur Monatstabellen), Anlage UF (Unfall, 7 Seiten) und KG 51 (Ausland, 150 Felder), fast alles von Hand; KiZ 5, KG 54 (Arbeitgeber) und KiZ 7, MEB (Arzt). Ohne Vordruck: Arbeitslosengeld und Rundfunkbeitrag (nur online, SoLo gibt Blatt oder Brief), Pflegegrad (Brief), Asylbewerberleistungen (Blatt). Lastenzuschuss: eigener Zweig.

**Familienkasse, Fassung Januar 2027** (von arbeitsagentur.de geladen und verglichen am 28.12.2026): KG 1 Vorblatt 01.27 (der Antrag selbst bleibt 01.25, Stand September 2025), KiZ 1-AnA 01.27, KiZ 1-K 01.27. Alle Felder sind gleich geblieben, SoLo nimmt deshalb die alte und die neue Datei an. Geändert ist nur Text: Kinderzuschlag höchstens 304 € statt 297 €, „Kinderkrankengeld“ ausgeschrieben. Ob die Familienkasse die alte Fassung 2027 noch annimmt, steht dort nicht. Eine früher auf dem Gerät behaltene alte KiZ 1-AnA oder KiZ 1-K nimmt SoLo nicht mehr, es holt sie einmal neu (`ab` in `DATEIEN`, `src/antragsweg-app.js`).

**Reine Textänderungen erkennt nur der Vordruck-Wächter,** nicht die App: Die App vergleicht die Felder, nicht den Text. Der Wächter läuft deshalb täglich.

Elterngeld „V“: bundeseinheitlicher Antrag April 2025, Datei des Landkreises Zwickau; dass jedes dieser Länder ihn annimmt, ist nicht je Land belegt.

- **Schleswig-Holstein, Wohngeld:** Das Bundesportal nennt für SH nur das „Formular Ihrer zuständigen Behörde“, keinen Landesvordruck (https://verwaltung.bund.de/leistungsverzeichnis/de/leistung/99107023037001/herausgeber/SH-279169726/region/010000000000, gelesen 25.12.2026). schleswig-holstein.de war hier nicht erreichbar → Blatt und zuständige Stelle.
- **Bayern, Wohngeld:** Es gilt der eigene Vordruck mit 8 Seiten, Stand Januar 2023. Das Ministerium verlinkt am 25.12.2026 genau diese Datei (https://www.stmb.bayern.de/wohnen/wohnraum_nutzen/wohngeld/index.php). Die Bekanntmachung vom 17.02.2022 (BayMBl. Nr. 166) macht die Vordrucke auf der Seite des Ministeriums verbindlich; Behörden dürfen Name und Wappen einfügen, inhaltlich nichts ändern, andere Vordrucke nur mit Zulassung im Einzelfall. Sie gilt bis 28.02.2027: danach prüfen (https://www.gesetze-bayern.de/Content/Document/BayVV_2330_B_12834/true). Eine Fassung 2024 mit 11 Seiten fand sich bei keiner amtlichen Stelle in Bayern; 11 Seiten hat das Bundesmuster. Neu seit Februar 2024 ist nur der Online-Antrag.

## Mitliefern (Auftrag David 25.12.2026, Schalter Standard AUS)
Am PC füllt SoLo die Formulare ohne Herunterladen aus: Die leeren Dateien liegen neben der App und werden erst beim Ausfüllen geladen. **Mitliefern ist erlaubt** (David 30.12.2026 zur Auskunft des Anwalts). **Veröffentlichen erst, wenn der Absatz „Mitgelieferte leere Formulare“ in der Datenschutzerklärung steht** (Anwaltsliste E28). Aus = Weg wie bisher.

| Schritt | Befehl |
|---|---|
| 1. Holen und prüfen (Ordner außerhalb des Projekts) | `node tools/vordrucke-mitliefern.js --nach <Ordner>` |
| 2. Größe ansehen | `node tools/vordrucke-mitliefern.js --zahlen <Ordner>` |
| 3. Bauen | `VORDRUCKE_MITLIEFERN=daneben VORDRUCKE_ORDNER=<Ordner> npm run build:pwa` (oder `UMFANG=start node scripts/build.js`) |
| Nur ein Bundesland | zusätzlich `VORDRUCKE_LAND=BY` |
| In die Einzeldatei | `VORDRUCKE_MITLIEFERN=innen` (sprengt die Grenze, siehe Zahlen) |

- **Haltbarkeit:** Jede Datei gilt höchstens 60 Tage ab Abruf, bei bekanntem Enddatum nur bis dahin (Bayern Wohngeld 28.02.2027; `ENDE` in `tools/vordrucke-mitliefern.js`). Danach nimmt die App sie nicht mehr und zeigt „Formulare vom Amt holen“. Also mindestens alle 60 Tage neu holen und bauen.
- **Meldet der Vordruck-Wächter eine Änderung: Datei sofort vom Server nehmen.** Dateiname steht in `liste.json` (gleiche Datei kann bei mehreren Ländern stehen). Aus `vordrucke/` löschen genügt: SoLo zeigt dann den Weg mit eigenem Herunterladen. Erst nach Prüfung neu holen, bauen und hochladen.
- **Textstand:** Seit 26.12.2026 auch für Wohngeld Saarland und Bremen (WG-SL, WG-HB) und alle sieben Lastenzuschuss-Dateien (WGL-…), übernommen aus dem Lauf des Vordruck-Wächters vom selben Tag. Das Werkzeug meldet „kein Vergleichsstand“, falls später einer fehlt.
- **Abrufdatum:** Beim Holen steht der Tag in `liste.json`. Örtliche Dateien (`--lager`) brauchen daneben `<Kennung>.pdf.abruf` mit dem Tag des Herunterladens (jjjj-mm-tt), sonst bleiben sie draußen. Geht die Uhr des Geräts mehr als einen Tag vor dem Abrufdatum, nimmt die App die Datei nicht.
- Aufgenommen wird nur eine Datei, deren Felder SoLo kennt und deren Text dem gespeicherten Stand entspricht. Neue Fassung oder geänderter Text: bleibt draußen, bis der Vordruck-Wächter abgearbeitet ist. Sperren werden nicht umgangen.
- Die App prüft jede Datei beim Laden (Prüfwert) und noch einmal am Fingerabdruck der Felder. Fehlt sie oder ist sie verändert: Seite „Formulare vom Amt holen“.
- Kein Vordruck am Wohnort: Blatt zum Abschreiben und zuständige Stelle, nie der Vordruck eines anderen Landes oder Kreises. Ausnahme bundesweites Muster (HB, NW, HE, SN, Elterngeld): Die App nennt vor dem Ausfüllen die Herkunft („Bundesweites Muster, Datei von …“, Karlsbad: „Datei der Gemeinde Karlsbad“) und „gilt möglicherweise nicht überall“ (nicht beim Mietzuschuss NRW, dort ist die Datei bytegleich).
- Die Apps für Android und iPhone holen die Formulare weiter selbst beim Amt; der Schalter wirkt dort nicht. Ohne Internet: Beim ersten Mal muss die Datei von der Website geladen werden, der Service Worker speichert sie nicht.

**Zahlen (26.12.2026, mit Lastenzuschuss):** 69 Einträge, 56 verschiedene Dateien.

| Auswahl | Dateien | Größe | gepackt |
|---|---|---|---|
| alle Länder | 56 | 71,8 MB | 60,3 MB |
| ein Land, kleinste (HH, NW, SH) | 21 | 14,2 MB | 10,7 MB |
| Bayern | 27 | 16,5 MB | 12,7 MB |
| ein Land, größte (Berlin) | 26 | 28,2 MB | 23,0 MB |

Startgrenze 4 MB: daneben gelegt nicht berührt. Browser-Datei höchstens 12 MB (David 27.12.2026, vorher 8 MB), heute schon 9,3 MB: Auch ein einzelnes Land passt nicht hinein.

**Nachweis (26.12.2026):** Jeder Eintrag „vorhanden“ mit Datei-Adresse entsteht am PC im echten Browser ohne eigene Datei, Feld für Feld wie im Ausfüll-Nachweis; bei der Familienkasse stimmen auch die eingebetteten Daten (XFA), die Acrobat zeigt. Die Sperre `nurApp` in `src/wohngeld-antrag.js` greift nur noch mit unrepariertem pdf.js und bleibt als Schutz. Saarland: saarland.de antwortete auf GitHub mal mit einer Sperre (403), mal mit der Datei (zuletzt 26.12.2026, 69 von 69 geholt). Fehlt sie beim Holen, gilt dort der Weg mit eigenem Herunterladen.

**Für den Anwalt:** Mitliefern ist beantwortet: erlaubt (David 30.12.2026). Noch offen: Reicht die Angabe der Herkunft? **Rechtsgrundlage** für das Laden der mitgelieferten Formulare von GitHub Pages: Bereitstellung der gewünschten Funktion (Art. 6 Abs. 1 lit. b DSGVO, wie bei „Leere Formulare vom Amt“) oder berechtigtes Interesse (lit. f, wie bei „Diese Website“)? Bundes- und Landesbehörden stehen in `liste.json`. Dateien von Gemeinden und Kreisen einzeln:

| Datei von | Vordruck | SoLo bietet sie an in |
|---|---|---|
| Landkreis Zwickau | Elterngeld, bundeseinheitlich (EG-BUND) | allen Ländern außer BY und BW |
| Stadt Dresden | Wohngeld Mietzuschuss und Lastenzuschuss, bundesweites Muster (WG-SN, WGL-SN) | Sachsen |
| Kreis Groß-Gerau | Wohngeld Mietzuschuss, bundesweites Muster (WG-HE) | Hessen |
| Gemeinde Karlsbad | Wohnberechtigungsschein, Anlage 4 zu § 15 LWoFG (WBS-BW) | Baden-Württemberg |
| Verbandsgemeinde Herrstein-Rhaunen | Wohnberechtigungsschein (WBS-RP) | Landkreis Birkenfeld |
| Landkreis Göppingen, Landkreis Esslingen, Stadt Rosenheim | Unterhaltsvorschuss (UVG) | nur dort |
| Landkreis Heilbronn | Bildung und Teilhabe (BUT) | nur dort |
| Region Hannover, Landkreis Straubing-Bogen | Sozialhilfe (SGB12-H, SGB12-SR) | nur dort |

Dazu Bremen und Nordrhein-Westfalen: Datei des Landes Baden-Württemberg (WG-HB, WGL-HB, WG-NW, WGL-NW).

**Entwurf für die Datenschutzerklärung (erst beim Einschalten; die öffentliche Erklärung ist unverändert):**
1. In „Kurz gesagt“ **ergänzen**: „Nur wenn du es antippst, holt die App ein leeres Antragsformular von der Internetseite der Behörde oder, im Browser, von derselben Internetseite wie SoLo, ohne Angaben aus deinem Fall (siehe „Leere Formulare vom Amt“ und „Mitgelieferte leere Formulare“).“
2. In „Antrag ausfüllen lassen“ den Satz „Die leeren Formulare holt die App … du kannst sie auch selbst laden und auswählen, im Browser geht nur das.“ **ersetzen** durch: „Die leeren Formulare holt die App von der Seite der Behörde, wenn du auf „Antrag erstellen“ tippst (siehe „Leere Formulare vom Amt“). Im Browser liegen die meisten leeren Formulare bei SoLo und werden beim Ausfüllen von derselben Internetseite wie SoLo geladen (siehe „Mitgelieferte leere Formulare“). Fehlt eines oder ist es zu alt, lädst du es selbst bei der Behörde und wählst es aus.“
3. Nach „Leere Formulare vom Amt“ **neuer Absatz**: „Mitgelieferte leere Formulare (nur im Browser): Lässt du einen Antrag ausfüllen, lädt dein Browser die nötigen leeren Formulare von derselben Internetseite wie SoLo. GitHub Pages, wo diese Internetseite liegt, erfährt dabei deine IP-Adresse, den Zeitpunkt und welche Formular-Dateien geladen werden (siehe „Diese Website (GitHub Pages)“). Das kann zeigen, um welche Leistung und welches Bundesland oder welchen Kreis es geht. Angaben aus deinem Fall werden nicht gesendet; ausgefüllt wird auf deinem Gerät. Dein Browser kann die leeren Formulare zwischenspeichern; sie enthalten keine deiner Angaben. [Rechtsgrundlage: offen, klärt der Anwalt]“
4. Alle Stellen auch in `docs/datenschutz-ios.html` (gleiche Sätze) ändern.

## Wohngeld, Mietzuschuss (Erstantrag)
Fast überall das „Bundesmuster“ mit 11 Seiten und denselben Fragen, technisch in vier Fassungen. Dazu zwei eigene Vordrucke.

| Fassung | Länder, Datei selbst geprüft | Vermutlich gleich, Datei hier nicht abrufbar | Felder |
|---|---|---|---|
| A1 (Bundesmuster barrierefrei v2.3) | BW, BB, SL; dazu HB und HH: Datei geprüft (von David geschickt, 25.12.2026); NW: Datei geprüft (von David geschickt, 29.12.2026) | | 434 |
| A2 (Bundesmuster, Namen `MZ1.3-…`) | BE, SN (Dresden) | | 434 |
| B (Bundesmuster 01/2023, Feldnamen nur Zahlen) | HE, MV, RP (Datei bitgleich) | | 408 |
| C (Formularservice) | NI, TH | | 404 |
| BY (eigener Vordruck, 8 Seiten) | BY | | 385 |
| ST (eigener Vordruck 251001, 9 Seiten) | ST | | 377 |

- HB: bytegleich mit BW. Dass die Datei aus Bremen kommt, ist aus dem Dateinamen geschlossen („Antrag auf Mietzuschuss“ steht laut Suche auf bau.bremen.de; der Abruf dort wird mit 403 abgelehnt). SoLo holt deshalb das bundesweite Muster von der Adresse Baden-Württembergs und sagt das.
- HH (GS-4090-1, 07.24): gleicher Prüfwert wie A1, alle 434 Felder an derselben Stelle. Abweichend nur der letzte Hinweis (Absätze zum Datenschutz, Link statt Text) und die Formularnummer. hamburg.de war hier nicht erreichbar → SoLo nennt nur die Seite des Amts, die Person lädt die Datei selbst herunter.
- NW: Datei von der Landesseite (von David, 29.12.2026) bytegleich mit BW (3.169.350 Bytes, SHA-256 38b27b1bab4e…; BW am selben Tag neu geladen und verglichen). mhkbd.nrw ist von hier nicht erreichbar, deshalb holt SoLo die Datei von der Adresse Baden-Württembergs und nennt diese Herkunft, ohne „gilt möglicherweise nicht überall“.
- Seiten laut Suche 25.12.2026:
  - NW https://www.mhkbd.nrw/themenportal/wohngeld (Datei dort: mietzuschuss-nach-dem-wohngeldgesetz-bund-bf-v2.3.pdf)
  - HB https://bau.bremen.de/bau/wohngeld-plus/antraege-anlagen-3573 (Datei: Antrag auf Mietzuschuss.pdf)
  - HH https://www.hamburg.de/politik-und-verwaltung/behoerden/behoerde-fuer-stadtentwicklung-und-wohnen/themen/wohnen/wohnfoerderung/wohngeld/wohngeld-neu-189982
- Nicht aufgenommen: Vordruck NRW 2013 aus recht.nrw.de (13650-18884-mbl32-4anlage1.pdf): ohne Felder, mit Bankleitzahl, veraltet.
- A1 und A2: 289 Felder auf den nummerierten Seiten, 288 davon an derselben Stelle.
- Schleswig-Holstein: laut Übersicht kein Landesvordruck, Kommunen nutzen das Bundesmuster (Beispiel Kiel, Datei hier nicht abrufbar).
- Viele Städte haben zusätzlich eigene Dateien; der Fingerabdruck entscheidet, unbekannte Datei → nichts eintragen.
- Offen: Weiterleistungsantrag, neue Vordrucke zur Wohngeldreform 2027.

## Wohngeld, Lastenzuschuss (eigenes Haus, eigene Wohnung; Stand 25.12.2026)
Fragen 1 bis 20 wie beim Mietzuschuss, 21 bis 33 zum Eigentum (`src/wohngeld-eigentum.js`, Texte `src/wohngeld-eigentum-fragen.js`). Weiche `a.wg.art`: mehr als zwei Wohnungen im eigenen Haus und Genossenschaft → Mietzuschuss (Hinweis im Vordruck selbst).

| Fassung | Länder | Felder | Von Hand |
|---|---|---|---|
| LAST-1 (Bundesmuster barrierefrei) | BW, BB (geladen); HB, HH, NW (Dateien von David, gleicher Fingerabdruck): HB und NW nutzen die Datei von BW mit „gilt möglicherweise nicht überall“ (Text der Landesdateien nicht verglichen), HH verlinkt die Seite des Amts | 477 | |
| LAST-2 | BE, SN (Datei der Stadt Dresden → „möglich“) | 477 | Frage 27 „ja“, Frage 30 Garage aus Kredit „ja“, Familienstand Person 1 und 4 (Felder doppelt benannt) |
| LAST-3 (01/2023, Feldnamen nur Zahlen) | RP, MV | 450 | |
| Blatt zum Abschreiben | BY (Datei hat keine ausfüllbaren Felder), ST (404), SL (403), HE, NI, TH, SH (keine amtliche Adresse gefunden) | | alles |

- Kredit nur für Instandhaltung oder Reparatur: laut Vordruck nicht berücksichtigungsfähig → nie eingetragen, Hinweis.
- Nebenkosten zu Frage 28 darf man je Monat, Vierteljahr, Halbjahr oder Jahr nennen; SoLo rechnet auf den Monat um.
- Fallen (nach Lage auf der Seite zugeordnet, nicht nach Feldnamen): Namen von „Verhältnis“ und „Erwerbsstatus“ vertauscht; „Erbbauberechtigter“ und „Landwirtschaft“ vertauscht; Geburtsdatum von Person 4 heißt „Geburtsname“; Garage und Stellplatz in LAST-2 vertauscht; Dresden druckt die Anschrift der Behörde vor.
- Test am Original: `WG_PDF=<Ordner> PDFJS=<pdfjs-dist> node test/test-lastenzuschuss.js` (L_BW, L_BB, L_HH, L_NW, L_BE, L_SN, L_RP, L_MV).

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
- Stand: `a.wg.stand` (`bestaetige()`) gilt nur im Kalendermonat; danach trägt SoLo nur ein, was in `FEST` steht, und die Stammdaten.
- Test am Original: `WG_PDF=<Ordner> PDFJS=<pdfjs-dist> node test/test-wohngeld-antrag.js`.
- Fallen: A2 nennt den Familienstand von Person 1 und 4 gleich (bleibt leer). A1 nennt „männlich“ bei Person 2 `Auswahl1`. Fragen 18 und 19: Feldnamen passen nicht zur Beschriftung (nicht genutzt). Dresden druckt die Anschrift der Behörde vor.
- Bayern und Sachsen-Anhalt: eigene Fragenlisten (`HAUS_BY`, `HAUS_ST`), weil manche Fragen etwas anderes meinen (Bayern 11, 14, 15, 17, 23, 29; Sachsen-Anhalt 18: 3 Jahre statt 12 Monate). Sachsen-Anhalt: In der Tabelle zu Frage 6 passen Feldname und Spalte nicht zusammen.
- Noch nicht in der App: Oberfläche, Texte, Paket.

## Quellen (geladen 25.12.2026)
- Lastenzuschuss: BW https://sbwmedia.landbw.de/documents/wm/wohngeld/Lastenzuschuss%20nach%20dem%20Wohngeldgesetz%20BUND%20bf%20v2.3.pdf · BB https://mil.brandenburg.de/sixcms/media.php/9/Lastenzuschuss_nach_WoGG_BUND.pdf · BE https://www.berlin.de/sen/stadt/_assets/service/formular-center/bereich-wohnen/bauwohnwog1-2.pdf · SN https://www.dresden.de/media/pdf/sozialamt/formulare/Wohngeldantrag_Lastenzuschuss.pdf · RP https://mkbwk.rlp.de/fileadmin/07/Bilder/Themen/Bauen_und_Wohnen/Wohngeld/Antrag_auf_Lastenzuschuss.pdf · MV https://land-mv.de/sites/default/files/documents/Antrag%2520auf%2520Lastenzuschuss.pdf · BY https://www.bauministerium.bayern.de/assets/stmi/wohnen/wohngeld/35_lz_antrag.pdf (nicht ausfüllbar)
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

## Grundsicherung im Alter und bei Erwerbsminderung, Hilfe zum Lebensunterhalt (SGB XII, Stand 25.12.2026)

# Pflegegrad beantragen (Stand 25.12.2026)
Kein Einheitsformular, ein formloser Antrag genügt. `src/pflegegrad-antrag.js`: Schreiben an die Pflegekasse (`brief()`), Datenblatt für das Formular, das die Kasse danach schickt (`datenblatt()`). Test `test/test-pflegegrad-antrag.js`.
Quellen, gelesen am 25.12.2026: § 33 Abs. 1 SGB XI https://www.gesetze-im-internet.de/sgb_11/__33.html · § 18a Abs. 5 und 6 https://www.gesetze-im-internet.de/sgb_11/__18a.html · § 18c Abs. 2 https://www.gesetze-im-internet.de/sgb_11/__18c.html
Wer für Kinder und Jugendliche den Antrag stellt (Abruf 23. und 24.12.2026): § 1688 Abs. 1 und 3 BGB https://www.gesetze-im-internet.de/bgb/__1688.html · § 36 SGB I https://www.gesetze-im-internet.de/sgb_1/__36.html. Für die Feststellung einer Behinderung ist die Übertragbarkeit nicht geklärt (Rechtsprüfung offen): dort „Jemand anderes“ ohne Eintrag.

# Feststellung einer Behinderung, Schwerbehindertenausweis (Stand 25.12.2026)
Kein Bundesmuster. `src/ausweis-antrag.js`, Test am Original: `SB_PDF=<Ordner mit by.pdf, by-bf.pdf, be.pdf, bb.pdf, he.pdf, he-alt.pdf, ni.pdf> node test/test-ausweis-antrag.js`.

| Land | Vordruck | Felder | Stand in SoLo | Quelle, geladen 25.12.2026 |
|---|---|---|---|---|
| BY | ZBFS Nr. 1700, Juni 2026 | 187 | ausfüllbar | https://www.zbfs.bayern.de/imperia/md/content/stmas/zbfs_2022/fb_iii/schwbg-antrag_2026_barrierefrei.pdf |
| BY | ZBFS Nr. 1700, Juni 2026, zweite Datei auf derselben Seite (`by-bf.pdf`): gleiche Fragen; Seite 5 wiederholt Name und Anschrift aus den Feldern von Seite 1 | 189 | ausfüllbar | https://www.zbfs.bayern.de/imperia/md/content/stmas/zbfs_2022/fb_iii/schwerbehinderten-antrag_barrierefrei.pdf |
| BE | LAGeSo, Datei 20.02.2026 | 173 | ausfüllbar | https://www.berlin.de/lageso/_assets/behinderung/schwerbehinderung-versorgungsamt/publikationen/antrag-auf-feststellung-einer-behinderung.pdf |
| BB | LASV 09/2024 | 174 | ausfüllbar | https://lasv.brandenburg.de/sixcms/media.php/9/11_09%20Antrag_SchwbR_barrierefrei.pdf |
| HE | HAVS, März 2026: gleiche Fragen, „Telefon“ hat jetzt ein eigenes Feld | 189 | ausfüllbar | https://rp-giessen.hessen.de/sites/rp-giessen.hessen.de/files/2026-03/erst_neufeststellungsantrag-sgb-ix-und-anhang_2026_formular_bf.pdf |
| HE | HAVS, April 2025 (`he-alt.pdf`), bleibt ausfüllbar | 189 | ausfüllbar, Straße und Telefon von Hand | https://rp-giessen.hessen.de/sites/rp-giessen.hessen.de/files/2025-04/erst_aenderungsantrag_sgb_ix_002_april_2025_bf.pdf |
| NI | SGB IX 10 LS, 01/26 | 84 + Auswahllisten | ausfüllbar | https://soziales.niedersachsen.de/download/227485 |
| ST | 432001 | | Datei nachreichen (Verbindung abgebrochen) | https://landesverwaltungsamt.sachsen-anhalt.de/fileadmin/Bibliothek/Politik_und_Verwaltung/LVWA/LVwA/Dokumente/5_famgesjugvers/511_schwb/432001.pdf |
| HH | Erstantrag | | Datei nachreichen (Verbindung abgebrochen) | https://www.hamburg.de/resource/blob/43364/3ef22c23eca266455113330c3c3217d0/erstantrag-nach-dem-schwerbehindertenrecht-data.pdf |
| HB | Erstantrag | | Datei nachreichen (403) | https://www.avib.bremen.de/sixcms/media.php/13/Erstantragformular-mit-EV-und-DSGVO.pdf |
| SH, SL | Seite nicht abrufbar | | Datei nachreichen | schleswig-holstein.de (LASG), saarland.de (LAS) |
| NW | Datei der Stadt Bielefeld nicht abrufbar | | Datei nachreichen | https://service.bielefeld.de/detail/-/vr-bis-detail/dokument/768278/download |
| BW, MV, RP, SN, TH | keine amtliche Landesdatei gefunden | | Datenblatt | |

Fallen: HE nannte Straße und Telefon bis April 2025 gleich, BB beide Aktenzeichen (verschiedene Bedeutung), NI „beantragt am“ bei Unfall und Rente → von Hand. BB zeigt Antragsdatum, Pflegegrad und „ab“ (3.5) nur als leere Kästchen; das Feld „Rente ab“ heißt dort „Nein der Antrag wurde abgelehnt“. BE nennt „neu/verschlimmert“ auf der vierten Seite ja/nein. NI: Einverständnis zu weiteren Gesundheitsstörungen steht im Original schon auf „Ja“ → wird geleert; Geschlecht und Erwerbstätigkeit speichern den Wert nicht richtig → von Hand. Die Steuer-ID einzutragen heißt der Übermittlung an das Finanzamt zuzustimmen → nie ausfüllen.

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

# Grundsicherung im Alter und bei Erwerbsminderung, Hilfe zum Lebensunterhalt (SGB XII, Stand 25.12.2026)
Kein Bundesmuster und kein Landesvordruck gefunden, auch nicht für Bayern: Das BayernPortal verlinkt keinen Vordruck. Jede Stadt und jeder Landkreis hat einen eigenen, meist einen für beide Leistungen. Verglichene Dateien stimmen technisch nicht überein.

| Sozialamt | Datei | Stand |
|---|---|---|
| Region Hannover (NI) | ausfüllbar, zugeordnet (814 Felder, 567 Schlüssel) | 09-2026 |
| Landkreis Straubing-Bogen (BY) | ausfüllbar, zugeordnet (573 Felder, 385 Schlüssel) | 01.03.2020, am 25.12.2026 noch so im Netz |
| Landkreis Marburg-Biedenkopf (HE) | ausfüllbar (1.121 Felder), bewusst nicht zugeordnet → Datenblatt | |
| Stadt Schwabach (BY) | ausfüllbar, aber PDF von 2006 → Datenblatt | 2006 |
| Bremen, Berlin, Landkreise Passau, Altenburger Land, Städte Traunstein, Neustadt | hier nicht abrufbar (403, 404, Zertifikat, Zeitüberschreitung) → Datenblatt, Datei nachreichen | |
| alle anderen | Datenblatt | |

- `src/sozialhilfe-antrag.js`: `fehlende()`, `eintraege()`, `vonHand()`, `datenblatt()`, `fuellen(P, L, …)`. Test am Original: `GSA_PDF=<Ordner> PDFJS=<pdfjs-dist> node test/test-sozialhilfe-antrag.js`.
- Beide Vordrucke gelten nur für das genannte Sozialamt (`nurStelle`). Andere Stelle oder unbekannte Fassung → Datenblatt. Marburg-Biedenkopf wird nicht zugeordnet (nur ein Landkreis, Entscheidung 25.12.2026).
- Schwerbehindertenausweis: § 152 Abs. 5 SGB IX https://www.gesetze-im-internet.de/sgb_9_2018/__152.html (gelesen 25.12.2026).
- In jeder Fassung werden alle Einnahmearten gefragt. Arten ohne eigene Zeile zählen unter „Sonstige Einkünfte“ mit und werden in `vonHand()` genannt; „Kein Einkommen“ nur, wenn alles verneint ist.
- `stelle()`: Hinweis, ob vielleicht eine andere Stelle oder Leistung passt (§ 41 Abs. 2, 3 und 3a, § 21 SGB XII, gelesen 25.12.2026: https://www.gesetze-im-internet.de/sgb_12/__41.html, https://www.gesetze-im-internet.de/sgb_12/__21.html). Keine Sperre, keine Zusage.
- Falle XFA: Die Datei Straubing-Bogen enthält eine zweite Fassung der Daten. pdf.js schreibt gleichnamige Felder dort falsch hinein (Vorname des Kindes beim Partner). Adobe zeigt bei solchen Dateien die XFA-Daten. Deshalb wird XFA vorher mit pdf-lib entfernt.
- Falle Hannover: Frage 511 (Mittagessen), Person 2, „Nein“ hängt im PDF an Frage 510 (Ernährung) → von Hand. Feldnummern weichen ab Zeile 308 um eins ab, mehrere Betragsfelder tragen fremde Nummern. Die Betragsfelder in den Zeilen 313 bis 315 fassen nur vier Ziffern.
- Falle Straubing-Bogen: Reihenfolge der Spalten wechselt je Zeile; Betrag „Strom in den Heizkosten“ heißt `Kabelfernsehen[2]`. Vermögen verlangt ein eigenes Formblatt.

Quellen (geladen 25.12.2026):
- Hannover https://www.hannover.de/Leichte-Sprache/content/download/753293/file/Antrag-auf-Leistungen-nach-SGB-XII_Stand-2026-10.pdf
- Straubing-Bogen https://www.landkreis-straubing-bogen.de/media/8579/erstantrag.pdf
- Marburg-Biedenkopf https://www.marburg-biedenkopf.de/soziales/Antrag_SGB_XII.pdf
- Schwabach https://schwabach.de/images/referate/referat_2/downloads/Formulare/FamilieundSoziales/Antrag_Grundsicherung.pdf
- BayernPortal https://www.bayernportal.de/dokumente/leistung/295757274442

# Befreiung vom Rundfunkbeitrag (bundesweit, Stand 25.12.2026)
Der Beitragsservice bietet auf seiner Seite keine leere PDF-Datei an. Der Antrag wird online ausgefüllt, ausgedruckt, unterschrieben und mit Kopie des Nachweises per Post geschickt. Das Papierformular gibt es laut Beitragsservice auch bei Städten und Gemeinden (Datei nachreichen, falls ausfüllbar vorhanden).
- `src/rundfunk-antrag.js`: Datenblatt in der Reihenfolge des Online-Formulars (Gründe und Pflichtangaben am 25.12.2026 dort gelesen, nichts abgesendet). Ohne vorliegenden Bescheid kein Datenblatt.
- Nur für Volljährige, die selbst in der Wohnung wohnen (§ 2 Abs. 2 RBStV https://www.gesetze-bayern.de/Content/Document/RBeitrStV-2, gelesen 25.12.2026). Landespflegegeld und LAG-Freibetrag (§ 4 Abs. 1 Nr. 7, 8) haben im Online-Formular keine Auswahl → Schreiben.
- Zwei Härtefälle stehen nicht im Online-Formular: Verzicht auf eine bewilligte Leistung und Studierende ohne BAföG-Anspruch. Dafür erzeugt `schreiben()` einen formlosen Antrag (§ 4 Abs. 6 RBStV: „gesonderter Antrag“).
- Grund und Bescheid gelten nur im Monat der Bestätigung. Weitere volljährige Bewohner stehen im Datenblatt (§ 4 Abs. 7 Satz 4 RBStV).

Quellen (gelesen 25.12.2026):
- Formular https://www.rundfunkbeitrag.de/buergerinnen-und-buerger/formulare/befreiung-oder-ermaessigung-beantragen
- Sozialleistungen https://www.rundfunkbeitrag.de/buergerinnen-und-buerger/informationen/empfaenger-von-sozialleistungen
- Behinderung https://www.rundfunkbeitrag.de/buergerinnen-und-buerger/informationen/menschen-mit-behinderung
- Infobroschüre (Stand Dezember 2025, Anschrift) https://www.rundfunkbeitrag.de/pxy/assets/4529007aa410988a5eb1ef46b440d342102bb3cf/Infobrosch%C3%BCre%20Befreiung%20%26%20Erm%C3%A4%C3%9Figung.pdf
- Studierende https://www.rundfunkbeitrag.de/buergerinnen-und-buerger/informationen/informationen-fuer-studierende
- § 4 RBStV https://www.gesetze-bayern.de/Content/Document/RBeitrStV-4

# Unterhaltsvorschuss (Stand 25.12.2026)
Zuständig: Jugendamt (Unterhaltsvorschussstelle). Kein amtlich vorgeschriebenes Bundesformular gefunden, aber ein gemeinsamer Vordruck („EfA-Version“, 12 Seiten), der in mehreren Ländern im Einsatz ist. Dieselben Fragen und dieselbe Reihenfolge der Felder, drei technische Fassungen:

| Fassung | Datei selbst geprüft | Felder | Besonderheit |
|---|---|---|---|
| UVG-NI | Land Niedersachsen bis 12/2026 (alte Adresse /download/153806/) | 351 | ältere Texte: fragt nur nach Leistungen, die das Kind schon erhält |
| UVG-BW-2026-01 | Göppingen; Esslingen gleich; seit 12/2026 auch Land Niedersachsen (Felder und Text gleich) | 351 | Schrift der Textfelder fehlt in der Göppinger Datei → `AntragBogen.fuellen` ergänzt sie; Esslingen druckt die Stelle und ein Aktenzeichen vor → beides wird geleert und gemeldet |
| UVG-BY-2026-01 | Rosenheim | 332 | kein Feld für Auslandsschuljahr von/bis und Nettolohn; ein Name für zwei Felder in 1.5 und bei der Lebensversicherung (bleibt frei); Geburtsdatum in 3.7 passt nicht in die Spalte |

- Nur Datenblatt: Dresden (eigener Vordruck 51.506/1, 221 Felder, andere Fragen), Ludwigsburg und Paderborn (keine Formularfelder), Dortmund (XFA, Stand 2017, Ändern gesperrt) und alle Stellen mit eigenem Vordruck.
- Datei nachreichen: Bremen (zwei Dateien, Abruf abgelehnt), Jerichower Land (Verbindung abgebrochen). Nicht mehr unter der gefundenen Adresse: Nordsachsen, Ahrweiler, Aurich, Tübingen. Nicht geprüft: BE, BB, HE, HH, MV, SL, SH, TH.
- Technik: `src/uvg-antrag.js` (Fragen, `fehlende`, `eintraege`, `vonHand`, `datenblatt`), `src/uvg-felder.js` (Feldnummern), `src/antrag-bogen.js` (gemeinsamer Rechenteil). Test am Original: `UVG_PDF=<Ordner mit ni.pdf (neu), ni-alt.pdf, bw.pdf, by.pdf, es.pdf> node test/test-uvg-antrag.js`.

Quellen (geladen 25.12.2026):
- NI https://www.ms.niedersachsen.de/download/208763/Antragsvordruck_Unterhaltsvorschuss.pdf
- BW https://www.landkreis-goeppingen.de/site/LRA-GP-Internet-2024/get/params_E-1363055254/22289546/Antrag_Unterhaltsvorschuss_UA_aktual_07-2026.pdf
- BW https://www.landkreis-esslingen.de/site/LRA-ES-Internet-2019/get/params_E1505832370/17137560/UVG%20Antrag%20%2809.2026%29.pdf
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

## Arbeitslosengeld (SGB III, bundesweit, Suche 25.12.2026)

Kein öffentlicher Vordruck gefunden. Der Antrag läuft online; SoLo liefert ein Blatt mit den Antworten und den Fristen (`src/alg-antrag.js`).

| Quelle | Stand | Was daraus belegt ist |
|---|---|---|
| Agentur für Arbeit Iserlohn, Arbeitshilfe Antrag auf Arbeitslosengeld (ba262186, arbeitsagentur.de/vor-ort/datei) | August 2026 | Online-Konto; Schritt 4 „Werdegang“ mit Anforderung der Arbeitsbescheinigung beim Arbeitgeber und dessen Adresse; Punkt 11 speichern oder absenden |
| Agentur für Arbeit Aschaffenburg, Arbeitslosengeld beantragen (ba229852) | Oktober 2024 | Punkt 4 „Werdegang“: Beschäftigungen und weitere Zeiten; Telefon 0800 4 5555 00 |
| alg_online_anleitung_ba217874.pdf | Datei Juli 2025 | wie oben |
| arbeitsagentur.de, „Wie Sie sich arbeitslos melden“ | Abruf 24.12.2026 | Online-Meldung nur mit Ausweis mit Online-Funktion und PIN; sonst persönlich, auch ohne Termin; frühestens 3 Monate vorher, spätestens am ersten Tag |
| SGB III §§ 38, 136, 138, 141, 147, 149, 153, 155, 156, 159 (`docs/gesetze-stand.json`) | Abruf 03.12.2026 | Fristen und alle übrigen Fragen |

Offen: Reihenfolge der übrigen Punkte des Online-Antrags (nicht öffentlich beschrieben). Das Blatt sagt das dazu.

## Asylbewerberleistungen (AsylbLG, Suche 25.12.2026)

Kein Landesvordruck gefunden; Städte und Landkreise haben eigene. SoLo liefert ein Blatt (`src/asylblg-antrag.js`) in der Reihenfolge des Dresdner Antrags.

| Quelle | Stand | Ergebnis |
|---|---|---|
| Landeshauptstadt Dresden, Vdr. 50.539/1 | 10/2021 | gelesen, Grundlage des Blatts |
| Main-Kinzig-Kreis, Druck-Nr. 400 | 01.01.2015 | gelesen, veraltet (nennt Arbeitslosengeld II), nicht verwendet |
| Bremen, AntragAsylbLG.pdf | unbekannt | Server lehnt ab (403): Datei nachreichen, prüfen, ob sie landesweit gilt |
| Potsdam 2024 | unbekannt | Verbindung abgebrochen: Datei nachreichen |
| Berlin (service.berlin.de/dienstleistung/324475) | – | nicht geöffnet, offen |

# Bayerisches Landespflegegeld (Stand 27.12.2026)
Ein Vordruck für ganz Bayern: „Antrag auf Landespflegegeld“, Landesamt für Pflege, 46 Felder, Datei vom 03.09.2026. `src/lpg-antrag.js`, Fragen `src/fragen/landespflegegeld.js`, Test am Original: `LPG_PDF=<Datei> node test/test-lpg-antrag.js`.

- Quellen (geladen 27.12.2026): Datei https://www.lfp.bayern.de/wp-content/uploads/2024/01/Antrag_Landespflegegeld.pdf (verlinkt im BayernPortal, https://www.bayernportal.de/dokumente/leistung/012516151850); lfp.bayern.de/landespflegegeld führt über bestellen.bayern.de zur bytegleichen Datei. Gesetz: https://www.gesetze-bayern.de/Content/Document/BayLPflGG/true (Fassung ab 01.01.2026).
- Angeboten nur bei Meldung in Bayern (Frage), ab Pflegegrad 2 und wenn es noch nicht bewilligt ist (der Antrag wirkt fort, Art. 3 Abs. 1 Satz 3).
- 31 Felder füllt SoLo, 12 stehen in „selbst eintragen“, 3 haben einen Grund (BIC nur Ausland, Kreuze zu den Anlagen).
- Fallen: Das Feld für die E-Mail der vertretenden Person heißt wie die Einwilligung zum KI-Training. Feldhilfe „Wohnort“ steht am Feld Straße. Felder in Kästchen: Nachname, Vorname höchstens 30, Straße und Ort höchstens 21 Zeichen; längeres steht in „selbst eintragen“.

# Beratungshilfe und Prozess- oder Verfahrenskostenhilfe (Stand 27.12.2026, Anwaltsprüfung steht aus)
**Schalter:** `GERICHT` in `src/antragsweg-app.js`, seit 27.12.2026 **aus**, bis der Anwalt zustimmt (die Browser-Tests überspringen beide dann mit Hinweis). `false` nimmt beide Vordrucke, ihre Einträge und Adressen weg (Test `test/test-gericht-schalter.js`). `src/recht-antrag.js` (Rechenteil), `src/recht-fragen.js` (ein Wortlaut für beide), `src/fragen/beratungshilfe.js`, `src/fragen/prozesskostenhilfe.js`. Test am Original: `RECHT_PDF=<Ordner mit BH-BY.pdf, PKH.pdf> node test/test-recht-antrag.js`.

| Vordruck | Geltung | Datei | Felder | SoLo füllt | selbst | Quelle, geladen 27.12.2026 |
|---|---|---|---|---|---|---|
| Antrag auf Bewilligung von Beratungshilfe (AVR 070, 07.26) | Formular nach Anlage 1 BerHFV, bundesweit vorgeschrieben; SoLo nimmt die Datei nur in Bayern | 05.11.2026 | 121 | 96 | 18 (7 füllt das Gericht) | https://www.justiz.bayern.de/media/pdf/lebenslagen/bayernportal/antrag_auf_bewilligung_von_beratungshilfe.pdf, verlinkt auf https://www.bayernportal.de/dokumente/leistung/765535030442 |
| Erklärung über die persönlichen und wirtschaftlichen Verhältnisse | bundesweit, § 1 PKHFV | 08.07.2026 | 286 (2 Unterschriftsfelder) | 208 | 78 | https://service.justiz.de/Erklaerung_Prozesskostenhilfe.pdf (gleiche Felder: mv-justiz.de) |

Beratungshilfe, andere Dateien (geladen 27.12.2026), bewusst nicht aufgenommen → Blatt, Hinweis auf Amtsgericht und service.justiz.de:

| Land | Datei | Grund |
|---|---|---|
| NI | JV 200, Amtsgerichte Northeim (113 Felder, 2021) und Bersenbrück (114, 2020) | Text veraltet („Arbeitslosengeld II“) |
| NI | JV 200, Amtsgericht Hannover (64, 2008) | Fassung vor der Verordnung von 2014 |
| SN | Amtsgericht Leipzig (186) | vier Personenzeilen teilen einen Feldnamen; Knopf „Absenden“ und Adressen eines Testservers in der Datei |
| SN | Amtsgericht Marienberg | ausgefülltes Muster, kein leerer Vordruck |
| NW | justiz.nrw | Verbindung abgebrochen: Datei nachreichen |
| HH, HB | – | öffentliche Rechtsberatung statt Beratungshilfe (§ 12 Abs. 1 BerHG) |

- Offen für den Anwalt: Darf die Datei aus Bayern bundesweit angeboten werden? Das Formular ist nach § 1 Nr. 1 BerHFV überall dasselbe.
- Fallen: Die Schrift der Felder ist nach MacRoman kodiert, Umlaute stünden falsch im Ausdruck; zwei Felder der Beratungshilfe sind niedriger als ihre Schrift, der Eintrag wäre unsichtbar. `FrageBau.fuellen` behebt beides vor dem Füllen. Feldnamen der Erklärung sind nach 100 Zeichen abgeschnitten. „Raten laufen bis“ fasst zwei Zeichen, „Ich zahle davon“ (D) höchstens zwei Ziffern → von Hand.
- Recht (gelesen 27.12.2026, gesetze-im-internet.de): §§ 1, 2 BerHFV, §§ 6, 12 BerHG, §§ 114, 117 ZPO, § 1 PKHFV, § 113 FamFG. Nicht abrufbar: § 2 PKHFV (die Regel zur Sozialhilfe steht im Vordruck selbst).

# Änderung beim Jobcenter mitteilen (Stand 27.12.2026)
`src/jcmeldung-antrag.js`, Fragen `src/fragen/jcmeldung.js`, Test am Original: `VAEM_PDF=<Ordner mit VAEM-K.pdf, VAEM-S.pdf> node test/test-jcmeldung-antrag.js`. Einstieg: Auswahl der Anträge und Seite „Hat sich etwas geändert?“ beim Grundsicherungsgeld.

| Jobcenter | Vordruck | Felder | SoLo füllt | selbst | Quelle, geladen 27.12.2026 |
|---|---|---|---|---|---|
| Köln | Jobcenter-VÄM - 04/2026 | 105 | 103 | 2 (Datum der Unterschriften) | https://www.jobcenterkoeln.de/wp-content/uploads/2026/06/veraenderungsmitteilung-sgb2.pdf |
| Stuttgart | Jobcenter VÄM 07/26 | 89 | 86 | 3 (dazu das Aktenzeichen) | https://www.stuttgart.de/medien/ibs/antrag_vaem.pdf |
| alle anderen | Brief mit denselben Angaben | | | Anschrift des Jobcenters | § 60 Abs. 1 Satz 1 Nr. 2 und Abs. 2 SGB I |

- Welches Jobcenter zahlt, wählt die Person selbst. Aus dem Wohnort wird nichts abgeleitet: Nach einem Umzug wäre das neue Jobcenter falsch.
- Der Kölner Vordruck sieht aus wie ein bundesweites Muster der Bundesagentur für Arbeit. Die Bundesagentur veröffentlicht ihn aber nicht: „Das PDF-Formular … erhalten Sie bei Bedarf bei Ihrem Jobcenter“ (https://www.arbeitsagentur.de/arbeitslos-arbeit-finden/downloads-arbeitslos-arbeit-finden, gelesen 27.12.2026). Deshalb gilt er in SoLo nur für Köln.
- Falle Stuttgart: Spalten der Tabelle „Einzug“ heißen `TextField`, `TextField_1` …, die letzte Spalte der ersten Zeile heißt `Person`. Kein Kreuz für „Anspruch gegenüber Dritten“ und „Unfall“ → Hinweis.

# Zuzahlungsbefreiung der Krankenkasse: nicht gebaut (geprüft 27.12.2026)
§ 62 SGB V (docs/gesetze-stand.json, Abruf 03.12.2026) nennt keine Form. Trotzdem kein eigenes Schreiben:
- Abs. 1 und 2: Die Kasse rechnet mit den Bruttoeinnahmen des ganzen Jahres aller Angehörigen im Haushalt, Freibeträgen und den gezahlten Zuzahlungen. SoLo kennt diese Jahreswerte und Quittungen nicht, sie müssten ganz neu gefragt werden. Bei schwerer chronischer Krankheit braucht die Kasse zusätzlich den Nachweis der Dauerbehandlung (Abs. 1 Satz 6).
- § 60 Abs. 2 SGB I: Vorgesehene Vordrucke sollen benutzt werden, jede Kasse hat ihren eigenen.
- Die Karte „Zuzahlungen“ nennt Grenze, Stelle und Quittungen schon; ein Brief ohne diese Angaben brächte nur den Vordruck der Kasse ins Haus.
