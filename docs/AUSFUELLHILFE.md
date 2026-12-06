# Ausfüllhilfe für die 5 häufigsten Anträge (Plan Punkt 9)

Stand: 03.12.2026. Entscheidung David 02.12.2026. **In der Start-Version aus**, in der vollen Fassung an.

## Was sie macht

| Teil | Inhalt |
|---|---|
| Anträge | Grundsicherungsgeld (Hauptantrag HA + Anlagen KDU, EK, VM, KI, WEP), Wohngeld-Mietzuschuss (erklärt nach dem bayerischen Vordruck; andere Länder: Hinweis auf eigenen Vordruck), Kinderzuschlag (KiZ 1, Anlage Antragsteller/Partner, Anlage Kind), Pflegegrad (formlos, Formular der eigenen Pflegekasse), Grundsicherung im Alter (Formular des Sozialamts) |
| Aufbau | Karte „Das zählt jetzt“ (Frist/Beginn, amtliches Formular, Online-Weg, Fassung) → Anlagen nach den Angaben → Abschnitte als aufklappbare Karten → je Frage: was gemeint ist, Werte aus dem Check mit Kopier-Knopf, „Unterlagen und typische Fehler“ zum Aufklappen, Quelle mit Stand |
| Sprache | Deutsch und Einfache Sprache in den Modulen. Die 12 anderen App-Sprachen (seit 03.12.2026): `src/lang/ausfuellhilfe/<Sprache>.json`, Schlüssel `afh.*` (Oberfläche `afh.ui.*`, Werte `afh.w.*`, PDF `afh.pdf.*`, Inhalte `afh.<Antrag>.<Abschnitt>.<Frage>.<Feld>`; Liste `Ausfuellhilfe.texte()`). Formular- und Behördenbegriffe, Vordruck-Namen (Anlage KDU …), Feldnummern, „Ja“/„Ab sofort“ bleiben deutsch in Klammern bzw. Anführungszeichen; Quellen, Vordruck-Fassungen und Werte zum Abschreiben bleiben deutsch (`lang="de"`). Fehlt eine Übersetzung: deutscher Text mit Hinweis `pu.nurDe`. **Nicht muttersprachlich geprüft.** |
| Laden | Erst bei Bedarf (Startgröße): beim Start nur `src/ausfuellhilfe-lader.js`. Web: Code als gepackter Datenblock `solo-daten-ausfuellhilfe`, beim ersten Öffnen als Skript eingefügt (CSP: Prüfsumme, kein eval). App: `module/ausfuellhilfe.js` im Paket. Übersetzungen kommen mit der Sprache. |
| Keine Vordrucke | nur Links auf amtliche Formularseiten |
| Einstieg | Antragsmappe: Knopf „Antragsformular ausfüllen“ je Antrag (`data-afh`); Brief-Karte „Antragsformular“ (`#scan`, in der Start-Version nach Freischaltung `#afStart`): Auswahl der 5 Anträge |

## Dateien

| Datei | Inhalt |
|---|---|
| `src/ausfuellhilfe-daten.js` | alle Texte, Quellen (`QUELLEN`), Feld-Zuordnung zum PDF (`felder[].pdf`) |
| `src/ausfuellhilfe.js` | Werte aus dem Check (`WERTE`, `werte()`), `plan()`, `pdfFelder()` (für Punkt 10), Oberfläche (Blatt `#afh`) |
| `scripts/build.js` | Schalter `UMFAENGE.start.ausfuellhilfe: false`; aus = Modul nicht im Paket, `AUSFUELLHILFE = false` in `src/app.js` |
| `test/test-ausfuellhilfe.js` | Datenstruktur (jede Frage mit Quelle, jede Leistung mit Formular-Link und Stand, Einfache Sprache), Werte, PDF-Felder |
| `test/test-ausfuellhilfe-dom.js` | Anzeige, Kopier-Werte, Einfache Sprache, Englisch/Arabisch übersetzt, Laden bei Bedarf, Start-Version ohne Ausfüllhilfe |
| `src/lang/ausfuellhilfe/*.json` | Übersetzungen (12 Sprachen); `_de-stand.json`: deutscher Stand, nach dem übersetzt wurde |
| `test/test-ausfuellhilfe-sprachen.js` | alle Schlüssel in allen Sprachen, Zahlen/§/Platzhalter/Vordruck-Kürzel wie im Deutschen, höfliche Anrede fa/fa-AF/ps; schlägt fehl, wenn sich der deutsche Text seit der Übersetzung geändert hat (dann nachziehen, `node test/test-ausfuellhilfe-sprachen.js --stand`) |

## Freischalten (eine Zeile)

In `scripts/build.js`, `UMFAENGE.start`, die Angabe `ausfuellhilfe: false` streichen, neu bauen. Dann erscheint in `#afStart` der Knopf
„Antragsformular ausfüllen“ und in der Antragsmappe je Antrag ein Knopf. Danach `test/test-ausfuellhilfe-dom.js` (Abschnitt Start-Version) anpassen.
SoLo Pflege & Rente: immer aus.

## PDF direkt ausfüllen (Plan Punkt 10)

Stand: 03.12.2026. Entscheidung David 02.12.2026. **Nur in der App** und **in der Start-Version aus** (Schalter `pdfAusfuellen`).

| Teil | Inhalt |
|---|---|
| Ablauf | Ausfüllhilfe → Antrag Grundsicherungsgeld → Karte „PDF-Formular direkt ausfüllen“ → Person lädt das PDF selbst von arbeitsagentur.de und öffnet es → SoLo erkennt die Fassung → Kontrollansicht → „Als neue Datei teilen oder speichern“ (Android zusätzlich „Downloads“) |
| Formulare | Hauptantrag HA, Anlage KDU, EK, VM (Fassung 10/2026). Anlage KI und WEP: keine Zuordnung, gelten als unbekannt. |
| Kinderzuschlag | KiZ 1, KiZ 1-AnA, KiZ 1-AnK sind **verschlüsselt** (Rechteschutz, geprüft 03.12.2026); pdf-lib kann sie nicht beschreiben. Karte zeigt nur den Hinweis „geschützt“, Kopier-Knöpfe und kiz-digital.de bleiben. |
| Fassungserkennung | Fingerabdruck aller Formularfelder (Name + Art, sortiert, Prüfwert cyrb53) muss genau passen. Ein Feld mehr, weniger oder anders → „Diese Fassung kennt SoLo nicht. SoLo trägt deshalb nichts ein.“ `fuellen()` prüft die Fassung beim Speichern noch einmal. |
| Was eingetragen wird | nur Textfelder aus der Liste `sicher` der Fassung, nur Stammdaten aus „Meine Angaben“: Kopf (Vor-, Nachname, Geburtsdatum TT.MM.JJJJ) in HA, KDU, EK, VM; Anschrift und Telefon (HA, Telefon mit Hinweis „freiwillig“); Anschrift der Unterkunft (KDU, mit Hinweis „Adresse der Wohnung“). Vor- und Nachname nur bei eindeutiger Trennung (genau zwei Wörter oder „Nachname, Vorname“). Werte aus `Ausfuellhilfe.pdfFelder()` und `KOPF`; Formprüfung (Datum, PLZ). |
| Was nie eingetragen wird | Ankreuzfelder, Ja/Nein-Knöpfe, Datum der Unterschrift, Unterschrift, Konto/IBAN, Steuer-ID, **alle Beträge und Zahlen aus dem Check**: Lohn, Miete, Heizkosten, Personenzahl, Auto-Wert (siehe Prüfvermerk). Dafür bleiben die Kopier-Knöpfe der Ausfüllhilfe. |
| Kontrollansicht | Hinweis „Bitte alle Felder prüfen, du unterschreibst den Antrag.“; „Das Formular ist danach noch nicht fertig.“; jeder Wert änderbar oder leer; Feldname im PDF klein dazu; steht im PDF schon etwas, bleibt es (Vorschlag nur angezeigt) |
| Datei | neue Datei `<Name>-ausgefuellt.pdf`, Original unverändert (pdf-lib bekommt nur Kopien), Felder bleiben ausfüllbar. Namen mit Zeichen außerhalb von Helvetica (z. B. ı, ş): Noto Sans wird eingebettet (ganz, nicht als Teilmenge: Teilmengen zeichnet pdf-lib 1.17 in Formularfeldern lückenhaft). |
| Datenschutz | offline, nichts verlässt das Gerät (Teilen nur auf Wunsch der Person) |
| Browser-Fassung | keine Karte: pdf-lib steckt nur im App-Modul `www/pdf.js` (app/pdf/pdf-entry.js, `LotsePdf.pdfLib`, `LotsePdf.fontkit`), das erst bei Bedarf geladen wird |
| Online-Anträge | nur Kopier-Knöpfe je Frage (gibt es in der Ausfüllhilfe) |
| Haftung | vorausgefüllte Felder: Frage im Anwaltspaket (`docs/PRUEFUNG-ANWALT.md`, Abschnitt 4) |

| Datei | Inhalt |
|---|---|
| `src/pdf-ausfuellen.js` | Fassungen (`FASSUNGEN`: Fingerabdruck, Quelle, Abrufdatum, `sicher`), `lesen()`, `erkennen()`, `vorschlag()`, `fuellen()`, Karte und Kontrollansicht |
| `tools/pdf-fingerabdruck.js` | Fingerabdruck (und mit `--liste` die Feldliste) eines amtlichen PDFs ausgeben |
| `test/daten/pdf-feldnamen-ba.json` | Feldnamen und -arten der vier Vordrucke (nur Namen, keine PDFs; Quelle, Abrufdatum) |
| `test/test-pdf-ausfuellen.js` | Test-PDFs mit den echten Feldnamen: Fassung erkannt/unbekannt, Werte, nur erlaubte Felder, Original unverändert, verschlüsselt, Zeichen, Länge, Kontrollansicht (JSDOM), Bau. Braucht pdf-lib aus `app/node_modules` (CI), lokal sonst übersprungen. |
| `scripts/build.js` | `UMFAENGE.start.pdfAusfuellen: false`; aus (oder Ausfüllhilfe aus) = Modul nicht im Paket, `PDF_AUSFUELLEN = false` |

**Freischalten:** in `scripts/build.js`, `UMFAENGE.start`, `pdfAusfuellen: false` streichen (braucht die freigeschaltete Ausfüllhilfe), neu bauen. Dazu in datenschutz.html und datenschutz-ios.html (Hauptordner, site/, docs/) beim Punkt „Amtliches PDF-Formular ausfüllen“ `hidden` entfernen (`data-freischaltung="pdfAusfuellen"`, Test `test/test-datenschutz-freischaltung.js`).

**Neue Fassung der Bundesagentur:** PDF laden, `node tools/pdf-fingerabdruck.js datei.pdf --liste`, Feldbedeutung im PDF (Feldhilfe/Tooltip) prüfen,
neue Fassung in `FASSUNGEN` eintragen (alte bleibt, solange die Jobcenter sie annehmen), Feldliste in `test/daten/pdf-feldnamen-ba.json`, Test anpassen.
Feldnamen der Fassung 10/2026 am 03.12.2026 mit pdf-lib aus den PDFs auf arbeitsagentur.de ausgelesen (HA ba042689, KDU ba032980, EK ba032960, VM ba033055).

## Quellen (alle abgerufen am 03.12.2026)

| Schlüssel | Quelle | Stand |
|---|---|---|
| baHA, baKDU, baEK, baVM, baKI, baWEP | Vordrucke Grundsicherungsgeld, arbeitsagentur.de/datei/… | 10/2026 |
| baAH | Ausfüllhinweise Grundsicherungsgeld, arbeitsagentur.de/grundsicherung/ausfuellhinweise | 10/2026 (Sonstige Wohnkosten 11/2026) |
| fkKiz1 / fkAnA / fkAnK / fkH | Kinderzuschlag KiZ 1 / Anlage Antragsteller / Anlage Kind / Ausfüllhinweise KiZ 1-H | 09/2024 / 07/2026 / 07/2026 / 07/2026 |
| byMZ, byErl / byNachweise | Bayern: Antrag auf Mietzuschuss und Erläuterungen / Hinweisblatt Nachweise (StMB) | Januar 2023 / 07/2026 |
| pfAntrag, pfCheck | gesund.bund.de: Pflegeleistungen beantragen; Checkliste Pflegebegutachtung | 08.06.2026; 23.06.2026 |
| gsDRV, gsBY | Deutsche Rentenversicherung: Grundsicherung; BayernPortal: Grundsicherung im Alter | ohne Datum; 24.10.2026 |
| sgb1_16, sgb11_33, sgb12_44 | § 16 SGB I, § 33 SGB XI, § 44 SGB XII (gesetze-im-internet.de) | geltende Fassung |
| sgb2_37, wogg25, sgb11_18c, sgb11_7b, sgb12_46 | § 37 SGB II, § 25 WoGG, § 18c und § 7b SGB XI, § 46 SGB XII (gesetze-im-internet.de) | geltende Fassung |

Hinweis: Der bayerische Wohngeld-Vordruck (Stand Januar 2023) nennt noch „Bürgergeld“; die Hilfe sagt das dazu.

## Offen

- Übersetzungen (03.12.2026, maschinell durch Claude, Stichproben rückübersetzt): muttersprachliche Prüfung offen. Bei jeder Änderung am deutschen Text die 12 Sprachen nachziehen (Test erzwingt es).
- Unabhängige Prüfung der Inhalte: erledigt am 03.12.2026 (siehe Prüfvermerk). Offen daraus: Folgeantrag Grundsicherung im Alter (Rechtsprechung), Vordruck-Nummern KiZ.
- Wohngeld anderer Länder: nur allgemeiner Hinweis (keine Landesvordrucke geprüft).
- PDF direkt ausfüllen: Test auf echten Geräten (Android/iOS: Dateiauswahl, Teilen). Unabhängige Prüfung der Feldzuordnung: erledigt 03.12.2026 (Prüfvermerk unten).
- PDF direkt ausfüllen: Der Fingerabdruck prüft Feldnamen und Feldart, nicht die Feldhilfe (Bedeutung). Ändert die BA nur die Bedeutung eines Felds bei gleichen Namen, bliebe das unbemerkt. Bei jeder neuen Fassung die Feldhilfen der Felder in `sicher` neu lesen; mögliche Härtung: Feldhilfe (`/TU`) in den Fingerabdruck aufnehmen.
- PDF direkt ausfüllen: Haftung für vorausgefüllte Felder ist weiter offen (Anwaltspaket).

## Prüfvermerk (03.12.2026)

Unabhängige Prüfung aller Texte in `src/ausfuellhilfe-daten.js` (Deutsch und Einfache Sprache) und der `WERTE` in `src/ausfuellhilfe.js`.
Alle Quellen direkt abgerufen am 03.12.2026: Vordrucke HA, KDU, EK, VM, KI, WEP (10/2026) und Ausfüllhinweise der Bundesagentur, KiZ 1 / AnA / AnK / KiZ 1-H der Familienkasse,
bayerischer Mietzuschuss-Antrag mit Erläuterungen und Hinweisblatt (StMB), gesund.bund.de, Deutsche Rentenversicherung, BayernPortal, gesetze-im-internet.de.

| Befund | Schwere | Korrektur | Quelle |
|---|---|---|---|
| Wohngeld nach Ablehnung: „bis Ende des Folgemonats“ war ungenau. Die Frist läuft bis zum Ende des Monats nach dem Monat, in dem man von der Ablehnung **erfährt**. Fundstelle ist Abs. 3, nicht Abs. 2 | mittel | Text (beide Sprachen) genauer gefasst, Quelle `wogg25` ergänzt | § 25 Abs. 3 WoGG; Erläuterungen Bayern 01/2023 |
| Kontoauszüge Grundsicherung im Alter: `src/formulare.js` nannte bundesweit „3 Monate“ ohne Quelle, die Ausfüllhilfe für Bayern 6 Monate | mittel | `formulare.js` (GSA und Hilfe zum Lebensunterhalt) angeglichen: „wie viele Monate, sagt dein Sozialamt“, bei GSA mit Bayern-Hinweis 6 Monate. Die 3 Monate gelten nur beim Jobcenter (HA, Abschnitt H) | BayernPortal, Stand 24.10.2026; HA 10/2026 |
| Kinderzuschlag: Vordruck-Nummern „KiZ 5“, „KiZ 5c“, „KiZ 6“ stehen in keinem der geprüften Vordrucke (nur „KiZ 7“) | mittel | Nummern gestrichen, amtliche Namen der Anlagen genannt | KiZ 1-AnA, KiZ 1-AnK, KiZ 1-H (07/2026) |
| Kinderzuschlag, Einfache Sprache: „Meist kreuzt man Nein an“ legt eine Antwort nahe | mittel | ersetzt durch „Kreuz Ja nur an, wenn ihr zusammen mehr habt“ | KiZ 1-AnA Punkt 3 |
| Grundsicherung im Alter: „Danach brauchst du einen neuen Antrag“ als feste Aussage | niedrig | abgeschwächt: Sozialamt verlangt in der Regel einen neuen Antrag, rechtzeitig kümmern | DRV-Seite („Danach müssen Sie einen neuen Antrag stellen“); § 44 Abs. 3 SGB XII nennt nur den Zeitraum |
| Grundsicherung im Alter: „bei einer anderen Stelle“ / „bei einem anderen Amt“ zu weit | niedrig | genau: Rentenversicherung, anderer Sozialleistungsträger, Gemeinde; Quelle `sgb12_46` ergänzt | § 16 Abs. 1 und 2 SGB I; § 46 SGB XII |
| Grundsicherungsgeld, Kontoauszüge: „einzelne Ausgaben schwärzen“ zu weit. Erlaubt sind nur besonders persönliche Angaben bei Ausgaben, die Buchung muss nachvollziehbar bleiben | mittel | Text (beide Sprachen) angepasst | Ausfüllhinweise BA, „Kontoauszüge“, 10/2026 |
| Grundsicherungsgeld: „Für eine Schwangerschaft gibt es einen Mehrbedarf“ als Zusage | niedrig | „kann es einen Mehrbedarf geben“ | Ausfüllhinweise BA, „Mehrbedarfe“ |
| Grundsicherungsgeld, Anlage EK: „Grundbetrag wird pauschal nicht angerechnet“ missverständlich | niedrig | „Vom Einkommen aus Arbeit zieht das Jobcenter pauschal einen Grundbetrag ab“ | Ausfüllhinweise BA, „Werbungskosten, Absetzungen“ |
| Nummern: Abschnitt A im HA reicht bis Nr. 22 (nicht 16), Anlage EK beginnt bei Nr. 1; Anlage EK „für jede Person“ → ab 15 Jahren; Eltern bei Antragstellern unter 25: Anlage WEP; Selbstständige: Anlage EKS | niedrig | korrigiert bzw. ergänzt | HA, EK 10/2026 |
| Pflege: 25 Arbeitstage und Beratung binnen zwei Wochen stimmten, hatten aber nur die Sekundärquelle | niedrig | Gesetzesquellen `sgb11_18c`, `sgb11_7b` ergänzt; Einfache Sprache zum Beginn genauer | § 18c Abs. 1, § 7b Abs. 1, § 33 Abs. 1 SGB XI |
| Bestätigt ohne Änderung: Begriff „Grundsicherungsgeld“ (steht im HA 10/2026 und in § 44 Abs. 3 SGB XII), Rückwirkung zum Monatsersten (§ 37 Abs. 2 SGB II, § 44 Abs. 2 SGB XII), Wohngeld in der Regel 12 Monate (§ 25 Abs. 1 WoGG: „soll“), Satz zum bayerischen Vordruck („Bürgergeld“ steht dort bei Nr. 11), KiZ-Mehrbedarf und Vermögens-Verweis, 6 Monate Bemessung und Bewilligung, `WERTE` | – | keine | wie genannt |
| Sicherheit: `src/ausfuellhilfe.js` nutzt kein `innerHTML`, speichert nichts, Links mit `rel="noopener"`; keine neuen Farben, keine neue Startkachel | – | keine | Code-Durchsicht |

Offen: (1) Ob nach zwölf Monaten Grundsicherung im Alter rechtlich ein neuer Antrag nötig ist, ist in der Rechtsprechung anders beurteilt worden als auf der DRV-Seite; die Urteile wurden nicht abgerufen, der Text ist deshalb vorsichtig gefasst.
(2) Die amtlichen Nummern der KiZ-Zusatzanlagen (Vermögen, Unterhalt, Verdienstbescheinigung) vor einer Wiederaufnahme auf der Formularseite der Familienkasse prüfen.
(3) Wohngeld anderer Länder weiterhin ungeprüft (nur allgemeiner Hinweis).


## Prüfvermerk (03.12.2026) – PDF direkt ausfüllen

Unabhängige Prüfung von `src/pdf-ausfuellen.js`. Die vier Vordrucke wurden am 03.12.2026 direkt von arbeitsagentur.de geladen
(HA ba042689, KDU ba032980, EK ba032960, VM ba033055; Fußzeile „Jobcenter-… - 10/2026“), Feldhilfen (`/TU`) ausgelesen, Modul gegen die echten PDFs gelaufen.

| Befund | Schwere | Korrektur | Quelle (Abruf 03.12.2026) |
|---|---|---|---|
| KDU `numfBedarfHeizkosten`: Feldhilfe „Geben Sie den monatlichen Bedarf für Heizkosten in Euro an“ (Nr. 20, Abschnitt C „Wohnen zur Miete“), gehört zum Ankreuzfeld `chbxBedarfHeizkosten` („Kreuzen Sie an, welche Bedarfe … entstehen“), das SoLo nicht setzt. Der Check fragt freiwillig „Davon Heizkosten im Monat“ (Abschlag, auch bei Eigentum: dort gilt Abschnitt D). Die Ausfüllhinweise der BA erklären das Feld nicht. Bedeutung nicht eindeutig gleich. | hoch | aus `sicher` gestrichen; Kopier-Knopf bleibt | Anlage KDU, arbeitsagentur.de/datei/anlagekdu_ba032980.pdf; Ausfüllhinweise, arbeitsagentur.de/grundsicherung/ausfuellhinweise (Stand 10/2026, „Sonstige Wohnkosten“ 11/2026) |
| VM `numfKfZWertZ1`: Feldhilfe „Wert des Kraftfahrzeugs in Euro - Zeile 1“; gehört zur Ja/Nein-Frage Nr. 12 und zur Zeile mit Eigentümer, Modell, Baujahr, Kilometerstand; verlangt wird ein Nachweis („Wertermittlung aus dem Internet“). Der Check fragt den Wert nur „ungefähr“. Ein Schätzwert in der Vermögenserklärung kann eine falsche Angabe sein. | hoch | aus `sicher` gestrichen; Kopier-Knopf bleibt | Anlage VM, arbeitsagentur.de/datei/anlagevm_ba033055.pdf; § 60 Abs. 1 Satz 1 Nr. 1 SGB I, gesetze-im-internet.de/sgb_1/__60.html |
| KDU `numfUnterkunftAnzahlPersonen`: Feldhilfe „Wie viele Personen wohnen in der Unterkunft? Zählen Sie sich selbst auch dazu.“ Der Check liefert nur Erwachsene + Kinder der Familie, keine Mitbewohner (die Ausfüllhilfe warnt selbst davor). | hoch | aus `sicher` gestrichen | Anlage KDU Nr. 9 (wie oben) |
| Vor- und Nachname wurden aus einem Namensfeld geraten (letztes Wort = Nachname): „Ana García López“ → Nachname „López“, „Anna von der Heide“ → „Heide“. | mittel | Name nur bei eindeutiger Trennung (zwei Wörter oder „Nachname, Vorname“), sonst trägt die Person ihn selbst ein; Test ergänzt | HA Nr. 1 und 2 (Feldhilfe „Vorname/Nachname der antragstellenden Person“), arbeitsagentur.de/datei/antrag-sgb2_ba042689.pdf |
| KDU Nr. 5–8 meinen die „Adresse der Unterkunft“ (Feldname trotzdem `txtfPersonStr` …), HA Nr. 9–12 die Anschrift der Person. In aller Regel gleich, aber nicht immer. | niedrig | bleibt in `sicher`, Kontrollansicht zeigt Hinweis „Gemeint ist die Adresse der Wohnung …“ | Anlage KDU, Abschnitt B |
| HA `txtfPersonTel` ist laut Feldhilfe eine „freiwillige Angabe für Rückfragen“. | niedrig | bleibt, Kontrollansicht zeigt „Freiwillige Angabe. Du kannst das Feld leer lassen.“ | HA Nr. 14 |
| UI-Text versprach „eindeutige Beträge“; „Alle anderen Felder bleiben leer“ stimmt nicht, wenn im PDF schon etwas steht; „Mach zuerst den Check“ ist für Stammdaten nicht nötig. | mittel | Texte (Deutsch und Einfache Sprache) angepasst; neu: „Das Formular ist danach noch nicht fertig.“ | – |
| Fassungserkennung: Fingerabdrücke aller vier echten PDFs stimmen mit `FASSUNGEN` überein; unbekannte Fassung → `verarbeiten()` bricht vor den Vorschlägen ab, `fuellen()` prüft erneut und wirft `fassung`. Echte PDFs: nach dem Füllen nur die drei Kopf-Felder geändert, alle Ankreuzfelder und Ja/Nein-Knöpfe gleich, Bytes des Originals gleich, Barrierefreiheits-Struktur und Metadaten erhalten. | in Ordnung | keine | eigene Messung an den amtlichen PDFs |
| Datenschutz und Sicherheit: kein Netzabruf im Modul, keine Speicherung (weder localStorage noch `Vorgaenge.DATEN`), kein `innerHTML` (nur `textContent`), Dateiname bereinigt, Teilen-Datei wird nach dem Teilen aus dem Cache gelöscht. Android „Downloads“: bewusste Ablage durch die Person. | in Ordnung | keine | `src/pdf-ausfuellen.js`, `src/app.js` `pdfFormularCtx()` |
| KiZ 1 (ba036540) ist verschlüsselt: bestätigt. | in Ordnung | keine | arbeitsagentur.de/datei/kiz1-antrag_ba036540.pdf |

Offen: Feldhilfe nicht im Fingerabdruck (siehe „Offen“); Haftungsfrage beim Anwalt; Test auf echten Geräten. Die Zuordnungen `pdf:` für Heizkosten, Personen und Auto in
`src/ausfuellhilfe-daten.js` bleiben als Feldname zur Orientierung stehen; eingetragen wird nur, was in `sicher` steht (Test „in keiner Fassung ein Betrags- oder Zahlenfeld“).
