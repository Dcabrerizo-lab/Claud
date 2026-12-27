# Abgabe-Prüfung: fünf Tore (verbindlich, David 27.12.2026)

Gilt vor jeder Weitergabe an Beratungsstellen oder andere von außen (Pilot) und vor jeder Version. Ersetzt die frühere Punkteliste „Qualitätstor (1) bis (13)“ und den Prüfprompt „Vollprüfung“ vom 24.11.2026. Fassung für David mit Risiken und Begründung: Projekt-Dokument `claude/pruefkonzept-abgabe-2026-12-27.md`. Das nächste Tor öffnet erst, wenn das vorige bestanden ist.

## Fehlerstufen

| Stufe | Was | Folge |
|---|---|---|
| **Ernst** | falsche Zahl, Frist, Rechtsbehelf oder Stelle; erfundener Grund; Datenverlust; Daten anderer sichtbar; Absturz oder Sackgasse; **falscher Eintrag oder falsches Kreuz im Antrag, falsche Person, falsche Kontonummer, veralteter Vordruck, Angabe fehlt ohne Hinweis** | hält immer auf, wird nie übergangen |
| **Klein** | Schönheitsfehler ohne Folgen | Liste, hält nicht auf |

## Schlussregel: kein ernster Fehler geht hinaus, und das Prüfen hat ein Ende

1. **Jeder ernste Fund:** beheben, Test für die ganze Fehlerart und Katalogeintrag, diesen Bereich samt ähnlichen Stellen nachprüfen. Die Nachprüfung muss **ohne ernsten Fund** enden.
2. **Zwei oder mehr ernste Funde in einer Runde:** gemeinsame Ursache suchen, dann eine weitere Runde mit gleichem Umfang.
3. **Danach wieder zwei oder mehr:** Steckt die Ursache in einem einzelnen Antrag oder einer abtrennbaren Funktion, wird sie **abgeschaltet** (Datenblatt statt Vordruck) und nicht ausgeliefert. Das Abschalten braucht selbst einen Test.
4. **Steckt sie im Kern** (Rechnen, Fristen, Trennung der Fälle, Speichern, Weitergabe), wird **nicht abgegeben**, bis sie behoben und die Runde ohne ernsten Fund wiederholt ist.
5. Den Umfang einer Runde nicht unterwegs erweitern. Ernstes außerhalb trotzdem beheben, Kleines auf die Liste.

## Tor 0: Einfrieren

- Die Automatisierung der Anträge ist fertig (David 25.12.2026: vorher kein Pilot). Was davon offen ist, ist benannt und von David in die nächste Version geschoben.
- Ein fester Stand auf main (Commit, Version). Danach nur Korrekturen. Neue Wünsche in die nächste Version, außer David sagt „noch rein“; dann beginnt Tor 1 neu.
- main ist geschützt. David hat die Testfassung angesehen.
- Nach einer Korrektur am Abgabestand: CI neu und die betroffenen Prüfungen neu. Tor 1 gilt nur für genau einen Commit: vor Tor 4 einmal komplett auf dem endgültigen Stand.

## Tor 1: Maschine (GitHub, kein Guthaben)

Actions → **„Abgabe-Prüfung Tor 1“** → Run workflow → Zweig wählen → `starten`. Wenn alles durch ist: dasselbe mit `bericht` (oder `node tools/abgabe.js --bericht main`). Die Tabelle kommt ins Freigabeblatt. Gewertet werden nur von Hand gestartete, vollständige Läufe auf genau diesem Stand; Probeläufe an Pull Requests, Teilläufe und abgebrochene zählen nicht. Solange der Ablauf nicht auf main liegt: `node tools/abgabe.js --start <Zweig>` in einer Sitzung.

| Prüfung | Bestanden, wenn |
|---|---|
| CI, Freigabe-Prüfung (SoLo), Layout, WebKit und Firefox | grün. Ab 01.01.2027 läuft die CI mit echter Uhr 2027: ein Lauf danach ist Pflicht |
| Schwere Tests mit Emulator, Netzmitschnitt, iOS; ältere Android-Handys | grün, nichts Ungeplantes im Mitschnitt |
| Eingebaute Fehler, Satz Abläufe und Satz Anträge | je Satz mindestens 90 % entdeckt |
| Überlebende im Satz Anträge | alle zu Person, Betrag, Datum, Kreuz, Konto geschlossen |
| Vollerhebung einer Datei (`mutation-voll.yml`) | **nur bei Bedarf:** wenn die Stichprobe in einer Datei unter 80 % liegt. Bei `vorschau.js` bleiben Beträge, Fristen und Personenwechsel vor dem Pilot Pflicht (David 22.12.2026) |
| Amtliche Rechner | keine ungeklärte Abweichung (läuft auf einer Kopie, weil er Testfälle in seinen Zweig schreibt) |
| Vordruck-Wächter, Ausfüll-Nachweis | 0 Fehler, kein offener Befund (von Hand gestartet ist ein Befund rot). Nicht prüfbare Vordrucke von Hand laden und örtlich prüfen oder abschalten |
| Landkarte | 100 % der Funktionen und Abläufe mit Test |

**Fassung:** Geprüft wird die ausgelieferte (`UMFANG=start`, `dist/solo-start.html`). Bis 27.12.2026 liefen Freigabe-Prüfung, 390-px-Test, Android-Emulator, Netzmitschnitt, Fototest, iOS-Bau und die Test-APK der CI auf der Vollversion, der „Antrag ausfüllen lassen“ fehlt.

## Tor 2: Fachprüfung

### Runde 10 „Anträge“ (fester Umfang)
- **Haushalte:** (1) alleinerziehend, Teilzeit, ein Kind; (2) Patchwork, ein Kind ab 15; (3) Rentnerin, Pflegegrad; (4) Paar mit Eigentumswohnung; (5) Geflüchtete, Name mit Sonderzeichen; (6) Auszubildender bei den Eltern. Jeder Antrag mit mindestens zwei passenden.
- **Drei Gruppen, je ein Opus-Prüfer, gleichzeitig** (eigene Arbeitskopie, nur lesen und bedienen, keine Korrekturen):

| Gruppe | Anträge | Störungen |
|---|---|---|
| A Lebensunterhalt | Jobcenter mit Anlagen, Weiterbewilligung, Sozialhilfe und Grundsicherung im Alter, Arbeitslosengeld, Asylbewerberleistungen | Umzug, Trennung |
| B Familie | Kindergeld, Kinderzuschlag, Unterhaltsvorschuss, Bildung und Teilhabe, Elterngeld, BAföG/BAB | Kind dazu, Kind zieht aus, abbrechen und weitermachen |
| C Wohnen und Gesundheit | Wohngeld (Miete und Eigentum), Wohnberechtigungsschein, Pflegegrad, Schwerbehindertenausweis, Rundfunkbeitrag | Fallwechsel, Weitergabe hin und zurück, Gerät oder Browser verloren (R7) |

- **Methode:** Der Prüfer schreibt zuerst aus Haushalt und amtlichem Vordruck auf, was in jedem Feld stehen muss. Erst dann öffnet er das Ergebnis von SoLo und vergleicht Feld für Feld. Auftrag: „Finde Fehler“, nicht „prüfe, ob es läuft“. Er hat nicht mitgebaut.
- **Ergebnis je Antrag:** Haushalt, geprüfte Felder, Funde mit Stufe und Fehlerart, was nicht geprüft wurde.

### Recht
Ein Fable-Durchgang für alle Regeln, Beträge, Grenzen, Fristen und Rechtssätze, die seit der letzten Rechtsprüfung neu, geändert oder offen sind, dazu Abweichungen aus dem Abgleich mit dem Bundesgesetzblatt. Unverändertes, schon Geprüftes nicht noch einmal. **Jedes eingeschaltete Gesetz ist verkündet und abgeglichen, sonst Schalter aus** (`docs/GESETZES-WAECHTER.md`).

## Tor 3: Abnahme durch Menschen

Fast alle anderen Prüfer sind KI und können dieselben Fehler übersehen. Dieses Tor ist nicht ersetzbar. Checklisten: Projekt-Dokument `claude/checklisten-qualitaetstor.md`.

- David: 5 echte Fälle am Handy und PC, je Fall einen Antrag drucken und Feld für Feld lesen; echte Geräte; vier PDFs in Adobe
- **Beratungsfachkraft:** 10 Ergebnisse oder Widersprüche und 5 Anträge, „Würde ich so abgeben“. **Ohne ihr Ja kein Pilot** (David 27.12.2026)
- 10 bis 20 echte geschwärzte Bescheide: keine falsche Frist, kein erfundener Grund
- 3 bis 5 Nutzer; Anwalt (was er nicht freigibt, bleibt ausgeschaltet); Muttersprachler (sonst bleibt der Hinweis „nicht geprüft“)

## Tor 4: Freigabe

- Opus nur für Urteilsfragen und Neues: `node tools/pruefbibliothek.js --rest --seit <Commit der letzten Freigabe>` (zuletzt 123b035b8). Dazu ein freier Durchgang mit Dingen, die laut den früheren Berichten noch niemand getestet hat. Keine Tests wiederholen.
- Die **Datei, die hinausgeht**, selbst prüfen: starten, einen Antrag ausfüllen, Version ablesen, Prüfsumme notieren.
- Zurück-Weg einmal üben (`docs/NOTFALL-KORREKTUR.md`).
- Freigabeblatt (Vorlage im Projekt-Dokument, Abschnitt 7) als `claude/freigabe-<datum>.md`. **David entscheidet.**
- Vor einer Store-Veröffentlichung zusätzlich Teil B (Store und Markt, CLAUDE.md) und `docs/FREIGABE-CHECKLISTE.md`.

## Tor 5: Pilot

Eine wohlgesonnene Stelle, offen als Pilot, feste Ansprechperson. „Fehler melden“ hängt technische Angaben an (Version, Gerät, Seite, letzte Fehlermeldung), nie persönliche Daten. Ernster Fehler: Funktion sofort nicht mehr nutzen lassen, Stelle informieren, korrigieren. Weitere Stellen erst nach 2 bis 3 Wochen ohne ernsten Fehler.

## Was bewusst nicht mehr läuft (David 27.12.2026: nur, was Mehrwert hat)

| Entfernt | Warum |
|---|---|
| Android- und iPhone-Probebau der Pflege-App, Pflege-App auf alten Handys, Vollversion und Pflege-App in Layout-Wächter, Freigabe-Prüfung, 390-px-Test und großen Zufallsreisen | Werden nicht ausgeliefert. Die normalen Tests ihres gemeinsamen Codes laufen weiter |
| Vollerhebung jeden Monat und vor jeder Version | Tagelange Läufe, die die Warteschlange blockieren. Die Stichprobe zeigt schwache Dateien, dort dann gezielt |
| Prüfbibliothek noch einmal von Hand vor der Abgabe | Wiederholt nur die CI, die in Tor 1 ohnehin läuft. Der Wochenbericht bleibt |
| „Ein älterer Bereich reihum“ und Urteilsprüfung von schon Geprüftem | Ohne Anlass kein neuer Erkenntnisgewinn; ersetzt durch den freien Durchgang in Tor 4 |
