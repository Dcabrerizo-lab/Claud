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
| sgb2_37, wogg25, sgb11_18c, sgb11_7b, sgb12_46 | § 37 SGB II, § 25 WoGG, § 18c und § 7b SGB XI, § 46 SGB XII (gesetze-im-internet.de) | geltende Fassung |

Hinweis: Der bayerische Wohngeld-Vordruck (Stand Januar 2023) nennt noch „Bürgergeld“; die Hilfe sagt das dazu.

## Offen

- Übersetzung der Inhalte in die 12 anderen Sprachen (zurzeit Deutsch mit Hinweis).
- Unabhängige Prüfung der Inhalte: erledigt am 03.12.2026 (siehe Prüfvermerk). Offen daraus: Folgeantrag Grundsicherung im Alter (Rechtsprechung), Vordruck-Nummern KiZ.
- Wohngeld anderer Länder: nur allgemeiner Hinweis (keine Landesvordrucke geprüft).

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
