# Ausfüllhilfe für die 5 häufigsten Anträge (Plan Punkt 9)

Stand: 13.12.2026. Entscheidung David 02.12.2026; **in SoLo Start an** (Entscheidung David 13.12.2026, übernommen aus `claude/naechstes-update`). Für Ratsuchende ohne Lizenz sichtbar, ohne Berater-Inhalte (`[ansicht-rs]`). SoLo Pflege & Rente: aus. „PDF direkt ausfüllen“ (Plan Punkt 10) ist **nicht** übernommen.

## Was sie macht

| Teil | Inhalt |
|---|---|
| Anträge | Grundsicherungsgeld (Hauptantrag HA + Anlagen KDU, EK, VM, KI, WEP), Wohngeld-Mietzuschuss (erklärt nach dem bayerischen Vordruck; andere Länder: Hinweis auf eigenen Vordruck), Kinderzuschlag (KiZ 1, Anlage Antragsteller/Partner, Anlage Kind), Pflegegrad (formlos, Formular der eigenen Pflegekasse), Grundsicherung im Alter (Formular des Sozialamts) |
| Aufbau | Karte „Das zählt jetzt“ (Frist/Beginn, amtliches Formular, Online-Weg, Fassung) → Anlagen nach den Angaben → Abschnitte als aufklappbare Karten → je Frage: was gemeint ist, Werte aus dem Check mit Kopier-Knopf, „Unterlagen und typische Fehler“ zum Aufklappen, Quelle mit Stand |
| Sprache | Deutsch und Einfache Sprache in den Modulen. Die 12 anderen App-Sprachen (seit 03.12.2026): `src/lang/ausfuellhilfe/<Sprache>.json`, Schlüssel `afh.*` (Oberfläche `afh.ui.*`, Werte `afh.w.*`, PDF `afh.pdf.*`, Inhalte `afh.<Antrag>.<Abschnitt>.<Frage>.<Feld>`; Liste `Ausfuellhilfe.texte()`). Formular- und Behördenbegriffe, Vordruck-Namen (Anlage KDU …), Feldnummern, „Ja“/„Ab sofort“ bleiben deutsch in Klammern bzw. Anführungszeichen; Quellen, Vordruck-Fassungen und Werte zum Abschreiben bleiben deutsch (`lang="de"`). Fehlt eine Übersetzung: deutscher Text mit Hinweis `pu.nurDe`. **Nicht muttersprachlich geprüft.** |
| Laden | Erst bei Bedarf (Startgröße): beim Start nur `src/ausfuellhilfe-lader.js`. Web: Code als gepackter Datenblock `solo-daten-ausfuellhilfe`, beim ersten Öffnen als Skript eingefügt (CSP: Prüfsumme, kein eval). App: `module/ausfuellhilfe.js` im Paket. Übersetzungen kommen mit der Sprache. |
| Keine Vordrucke | nur Links auf amtliche Formularseiten |
| Einstieg | Antragsmappe: Knopf „Antragsformular ausfüllen“ je Antrag (`data-afh`); Brief-Karte „Antragsformular“ (dort „Selbst ausfüllen, SoLo erklärt das Formular“; `#afStart` in SoLo Start, `#scan` in der vollen Fassung): Auswahl der 5 Anträge |

## Dateien

| Datei | Inhalt |
|---|---|
| `src/ausfuellhilfe-daten.js` | alle Texte, Quellen (`QUELLEN`), Feld-Zuordnung zum PDF (`felder[].pdf`, vorgemerkt für ein späteres „PDF direkt ausfüllen“, derzeit ungenutzt) |
| `src/ausfuellhilfe.js` | Werte aus dem Check (`WERTE`, `werte()`), `plan()`, `pdfFelder()` (vorgemerkt, derzeit ungenutzt), Oberfläche (Blatt `#afh`) |
| `scripts/build.js` | Schalter `UMFAENGE.start.ausfuellhilfe: false`; aus = Modul nicht im Paket, `AUSFUELLHILFE = false` in `src/app.js` |
| `test/test-ausfuellhilfe.js` | Datenstruktur (jede Frage mit Quelle, jede Leistung mit Formular-Link und Stand, Einfache Sprache), Werte, PDF-Felder |
| `test/test-ausfuellhilfe-dom.js` | Anzeige, Kopier-Werte, Einfache Sprache, Englisch/Arabisch übersetzt, Laden bei Bedarf; Kette Check → Antragsmappe → Ausfüllhilfe → zurück mit eingebauten Fehlern (`[kette-ausfuellhilfe]`), `[ansicht-rs]` |
| `src/lang/ausfuellhilfe/*.json` | Übersetzungen (12 Sprachen); `_de-stand.json`: deutscher Stand, nach dem übersetzt wurde |
| `test/test-ausfuellhilfe-sprachen.js` | alle Schlüssel in allen Sprachen, Zahlen/§/Platzhalter/Vordruck-Kürzel wie im Deutschen, höfliche Anrede fa/fa-AF/ps; schlägt fehl, wenn sich der deutsche Text seit der Übersetzung geändert hat (dann nachziehen, `node test/test-ausfuellhilfe-sprachen.js --stand`) |

## Schalter

`scripts/build.js`, `UMFAENGE[..].ausfuellhilfe` (fehlt = an; `false` = Modul nicht im Paket, kein Knopf). In SoLo Start an (13.12.2026), in SoLo Pflege & Rente
immer aus. In `#afStart` erscheint der Knopf „Selbst ausfüllen, SoLo erklärt das Formular“ (Hauptweg dort: „Antrag ausfüllen lassen“), in der Antragsmappe je Antrag ein Knopf.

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
| sgb1_36, sgb10_13 | § 36 SGB I (Handlungsfähigkeit ab 15, „in der Regel“), § 13 Abs. 1 S. 3 SGB X (Vollmacht auf Verlangen schriftlich nachweisen) (gesetze-im-internet.de) | geltende Fassung, Abruf 14.12.2026 (Fable-Rechtsprüfung) |
| sgb2_37, wogg25, sgb11_18c, sgb11_7b, sgb12_46 | § 37 SGB II, § 25 WoGG, § 18c und § 7b SGB XI, § 46 SGB XII (gesetze-im-internet.de) | geltende Fassung |

Hinweis: Der bayerische Wohngeld-Vordruck (Stand Januar 2023) nennt noch „Bürgergeld“; die Hilfe sagt das dazu.

## Offen

- Übersetzungen (03.12.2026, maschinell durch Claude, Stichproben rückübersetzt): muttersprachliche Prüfung offen. Bei jeder Änderung am deutschen Text die 12 Sprachen nachziehen (Test erzwingt es).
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

## PDF direkt ausfüllen und Haushaltsakte

Stand 25.12.2026. David (25.12.2026): Die Automatisierung kommt vor den Pilot. Seit 25.12.2026 in SoLo Start eingebaut (`UMFAENGE.start.antragsweg`), nicht in Voll und Pflege.

| Teil | Inhalt |
|---|---|
| `src/akte.js` | Haushaltsakte: Fragen, die genau das meinen, was im Vordruck steht; `fehlende()` (nur was fehlt und gilt), `formulare()` (welche Anlagen), `eintraege()` (Werte je Formular), `vonHand()` |
| `src/fragen/weiterbewilligung.js`, `src/fragen/anlagen.js`, `src/fragen/jobcenter.js` | Fragen dazu (Bildschirm `src/antragsfragen.js`). Einstieg: Auswahl der Anträge (`wba`; `anlagen` nur bei Bedarf) und Ende des Hauptantrags. `ZUSATZ` in `src/antragsweg-app.js`: keine eigene Leistung, nicht in `alle()`. Test `[fragen-jobcenter]` |
| `src/akte-anlagen.js` | Weiterbewilligungsantrag (WBA) und Anlagen UH3, VE, HG, UH1, SV, UH2, BB: eigene Fragen (`FRAGEN`, `FRAGENWBA`), `formulare()` (löst „?“ über die Frage „verwandt?“), `formulareWba()`, `fehlende()`, `eintraege()`, `vonHand()` mit Texten `HAND`. Schreiben nur über `ablage(…, tag)`/`ablageWba(a, tag)`, Eltern wie Geschwister über `gleicheEltern()`, „stimmt noch“ über `bestaetige()`. Ausfüllen über `AkteAnlagen.fuellen()`: zu lange Werte lassen nur ihre Zeile leer, `vonHand(…, ergebnis)` nennt sie. Test `[akte-anlagen]`, am Original mit `AMT_PDF` wie unten (25.12.2026 grün) |
| WBA | Die Akte kann alt sein: Jeder Abschnitt (auch Anlage VM, `vermoegenStimmt`) erst nach „Stimmt das heute noch?“ = ja. Antworten gelten nur im Kalendermonat; danach bleiben sie gespeichert, werden aber erst nach der Frage `stand` (`bestaetige()`) wieder eingetragen. **Oberfläche: Diese Frage muss die Angaben mit Beträgen zeigen.** Fragen zum Zeitraum stellt der nächste Antrag immer neu (`neuerWba()` nach der Abgabe aufrufen; alte Antworten in `a.wba.frueher`). Vor jedem Schreiben `ablageWba(a, tag)` aufrufen: Es merkt sich das alte Ende. Möglicher Personenwechsel: Blatt gesperrt, Frage `person`, Antwort über `dieselbePerson(a, person, ja)`; nichts wird still gelöscht. „Nein“ für alle nur, wenn sicher ist, wer zur Bedarfsgemeinschaft gehört, und auch Kinder unter 15 gefragt sind |
| Fallen in den Vordrucken | WBA Nr. 20 und 26: erste Zeile heißt `…Z2`. UH1 Nr. 11 heißt `dataUHBEheGebDatum`. SV: Unterschrift bestätigt auch zwei gelesene Merkblätter |
| `src/pdf-ausfuellen.js` | Fassung erkennen, Kontrollansicht, neue Datei. Je Fassung: `sicher` (Stammdaten), `akte`, `kreuze` und `knoepfe` (nur mit eigener Antwort aus der Haushaltsakte) |
| Aus dem Check | weiterhin nur Stammdaten, nie Beträge: Heizkosten, Personenzahl und Auto-Wert meinen dort etwas anderes (Prüfvermerk 03.12.2026 im Zweig `claude/naechstes-update`) |
| Falle | Hauptantrag Nr. 62 bis 66 meint den Arbeitgeber, der noch Lohn schuldet. Der jetzige gehört nur in die Anlage EK Nr. 9 bis 13 (Test `[akte]`) |
| Nie | Unterschrift, Datum der Unterschrift |
| Eigener Speicherplatz | Konto/IBAN, Steuer-ID, Rentenversicherungsnummer, Geschlecht (David 25.12.2026): im Vorgang gespeichert, damit sie für weitere Anträge da sind; eigenes Objekt `privat` je Personen-Kennung, bei der Weitergabe nur mit eigenem Haken; Einträge mit `aus: 'privat'`, Prüfziffern Pflicht |
| Bestätigen | `bestaetigt()`: jede Seite einmal mit „Weiter“, sonst kein Speichern; Merker `gesehen` mit Grundlage je Seite |
| Ja/Nein-Knöpfe | nur mit eigener Antwort; offene Frage bleibt leer und steht in `fehlende()`, nie still „nein“ |
| Test am Original | PDFs von arbeitsagentur.de in einen Ordner laden, `AMT_PDF=<Ordner> AMT_AUS=<Ordner> node test/test-akte.js` (zuletzt 25.12.2026, alle sechs Vordrucke grün) |
| `src/antragsweg.js` | Oberfläche: 14 Themen, nur offene Seiten; bekommt alles über `ctx`. Erwerbsfähigkeit ist umgekehrt gefragt. Schon benutzte PDFs lehnt SoLo ab (`nichtLeer`) |
| Automatik (David 25.12.2026: „höchster Automatisierungsgrad“) | `ausCheck()` übernimmt nur dieselbe Tatsache (nie Beträge), `folgern()` füllt sichtbar voraus (Schulkind, ledig unter 18, alleinerziehend, Personenzahl), `ausweis()` liest die Zeilen auf der Rückseite (ICAO Doc 9303, Prüfziffern Pflicht; Nummer und Bild werden nicht behalten) |
| Druckdatei | `zusammen()`: alle Formulare fest in einer Datei; die einzelnen Dateien bleiben ausfüllbar |
| `src/antragsweg-app.js`, `src/antragsweg-lader.js` | Einbau: Blatt über Mappe oder „Meine Anträge“, Laden erst bei Bedarf, Speicher `lotse.akte` und `lotse.akte-privat` je Vorgang, Seite „Formulare vom Amt holen“ (Person lädt und wählt die PDFs; nur im Arbeitsspeicher). Browser: pdf-lib, fontkit, Noto Sans gepackt in der Seite (`src/vendor/pdf/`, ohne Internet, seit 30.12.2026); App: aus dem Paket. Test `test/test-antragsweg-app-browser.js`, am Original mit `AMT_PDF=<Ordner>` |
| `src/belege.js`, `src/belege-seite.js` | „Vom Papier übernehmen“: Ausweis-Rückseite (nur App), Lohnabrechnung, Mietvertrag, Gesundheitskarte lesen (Texterkennung und Scanner aus `src/app.js`), Seite „Stimmt das so?“. Lieber leer als falsch: Einmalzahlungen, Heizung in den Nebenkosten, zwei Beträge in einer Zeile → kein Wert, sondern der Grund. Netto, Abrechnungsmonat, Steuerklasse, Vermieter und Mietbeginn braucht zurzeit meist kein Antrag: nur zur Ansicht, nicht gespeichert. Tests `test/test-belege.js`, `test/test-belege-browser.js` |
| Offen | Übersetzung und Einfache Sprache der Fragen, Weitergabe mit eigenem Haken, Fotos von Ausweis, Karte, Lohnabrechnung und Mietvertrag auf echten Geräten prüfen (Ausweis im Browser aus), Haftung (Anwalt), Vordrucke mitliefern oder selbst laden (Anwalt) |
| Neue Fassung der BA | PDF laden, `node tools/pdf-fingerabdruck.js datei.pdf --liste`, Feldhilfen lesen, `FASSUNGEN` und `test/daten/pdf-feldnamen-ba.json` ergänzen |

