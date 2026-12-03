# Ausfüllhilfe für die 5 häufigsten Anträge (Plan Punkt 9)

Stand: 03.12.2026. Entscheidung David 02.12.2026. **In der Start-Version aus**, in der vollen Fassung an.

## Was sie macht

| Teil | Inhalt |
|---|---|
| Anträge | Grundsicherungsgeld (Hauptantrag HA + Anlagen KDU, EK, VM, KI, WEP), Wohngeld-Mietzuschuss (erklärt nach dem bayerischen Vordruck; andere Länder: Hinweis auf eigenen Vordruck), Kinderzuschlag (KiZ 1, Anlage Antragsteller/Partner, Anlage Kind), Pflegegrad (formlos, Formular der eigenen Pflegekasse), Grundsicherung im Alter (Formular des Sozialamts) |
| Aufbau | Karte „Das zählt jetzt“ (Frist/Beginn, amtliches Formular, Online-Weg, Fassung) → Anlagen nach den Angaben → Abschnitte als aufklappbare Karten → je Frage: was gemeint ist, Werte aus dem Check mit Kopier-Knopf, „Unterlagen und typische Fehler“ zum Aufklappen, Quelle mit Stand |
| Sprache | Deutsch und Einfache Sprache. Andere App-Sprachen: deutscher Text (lang="de") mit Hinweis `pu.nurDe`; Knöpfe mit vorhandenen Übersetzungen (`briefe.formular`, `sc.copy`, `sc.kopiert`, `f.copyFail`, `f.formsLink`, `sc.tipp`) |
| Keine Vordrucke | nur Links auf amtliche Formularseiten |
| Einstieg | Antragsmappe: Knopf „Antragsformular ausfüllen“ je Antrag (`data-afh`); Brief-Karte „Antragsformular“ (`#scan`, in der Start-Version nach Freischaltung `#afStart`): Auswahl der 5 Anträge |

## Dateien

| Datei | Inhalt |
|---|---|
| `src/ausfuellhilfe-daten.js` | alle Texte, Quellen (`QUELLEN`), Feld-Zuordnung zum PDF (`felder[].pdf`) |
| `src/ausfuellhilfe.js` | Werte aus dem Check (`WERTE`, `werte()`), `plan()`, `pdfFelder()` (für Punkt 10), Oberfläche (Blatt `#afh`) |
| `scripts/build.js` | Schalter `UMFAENGE.start.ausfuellhilfe: false`; aus = Modul nicht im Paket, `AUSFUELLHILFE = false` in `src/app.js` |
| `test/test-ausfuellhilfe.js` | Datenstruktur (jede Frage mit Quelle, jede Leistung mit Formular-Link und Stand, Einfache Sprache), Werte, PDF-Felder |
| `test/test-ausfuellhilfe-dom.js` | Anzeige, Kopier-Werte, Einfache Sprache, andere Sprache, Start-Version ohne Ausfüllhilfe |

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
| Was eingetragen wird | nur Textfelder aus der Liste `sicher` der Fassung: Kopf (Vor-, Nachname, Geburtsdatum TT.MM.JJJJ), Anschrift, Telefon (HA); Anschrift, Personenzahl, Heizkosten (KDU); Auto-Wert Zeile 1 (VM). Werte aus `Ausfuellhilfe.pdfFelder()` und `KOPF`; Formprüfung (Datum, Betrag, PLZ). |
| Was nie eingetragen wird | Ankreuzfelder, Ja/Nein-Knöpfe, Datum der Unterschrift, Unterschrift, Konto/IBAN, Steuer-ID, Lohn, Gesamtmiete (Aufteilung Grundmiete/Nebenkosten unbekannt) |
| Kontrollansicht | Hinweis „Bitte alle Felder prüfen, du unterschreibst den Antrag.“; jeder Wert änderbar oder leer; Feldname im PDF klein dazu; steht im PDF schon etwas, bleibt es (Vorschlag nur angezeigt) |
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

**Freischalten:** in `scripts/build.js`, `UMFAENGE.start`, `pdfAusfuellen: false` streichen (braucht die freigeschaltete Ausfüllhilfe), neu bauen.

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

Hinweis: Der bayerische Wohngeld-Vordruck (Stand Januar 2023) nennt noch „Bürgergeld“; die Hilfe sagt das dazu.

## Offen

- Übersetzung der Inhalte in die 12 anderen Sprachen (zurzeit Deutsch mit Hinweis).
- Unabhängige Prüfung der Inhalte (Fable) vor der Freischaltung.
- Wohngeld anderer Länder: nur allgemeiner Hinweis (keine Landesvordrucke geprüft).
- PDF direkt ausfüllen: Test auf echten Geräten (Android/iOS: Dateiauswahl, Teilen) und unabhängige Prüfung der Feldzuordnung vor der Freischaltung.
