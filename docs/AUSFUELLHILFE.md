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

## Punkt 10 (PDF direkt ausfüllen)

`Ausfuellhilfe.pdfFelder(id, state, person)` liefert `[{ vordruck: 'HA', feld: 'txtfPersonVorname', wert: 'Maria', w: 'vorname' }, …]`.
Feldnamen ausgelesen am 03.12.2026 (pypdf) aus HA, KDU, EK, VM der Fassung 10/2026. Ja/Nein-Knöpfe (`rbtn…`, Werte `/0` und `/1`)
sind bewusst nicht zugeordnet: welcher Wert „Ja“ ist, muss Punkt 10 am Vordruck prüfen. Ändert die Bundesagentur den Vordruck, Feldnamen neu auslesen.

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
