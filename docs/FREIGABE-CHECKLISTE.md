# Freigabe-Checkliste vor jedem Release

Für SoLo (nur diese App wird ausgeliefert). Gehört zu Tor 3 und 4 der Abgabe-Prüfung (`docs/ABGABE-PRUEFUNG.md`): erst die automatische Prüfung, dann die drei Punkte von Hand.

## Pflichtpunkt zuerst: Nur verkündete Gesetze nach außen geben (David, 19.12.2026)

☐ Vor jeder Weitergabe nach außen (Pilot, Store): Jedes eingeschaltete Gesetz in `src/rules.js` ist im BGBl. **verkündet** und mit dem BGBl.-Text
abgeglichen (`verkuendet: true` mit `fundstelle`). Steht irgendwo noch `beschlossen: true` ohne `verkuendet: true`, den Schalter vorher ausschalten.
Abgleich-Liste: `docs/GESETZES-WAECHTER.md`.

## Pflichtpunkt: Amtliche Vordrucke aktuell (David, 25.12.2026)

☐ Vor jeder Version, besonders im **Januar und Juli** (dann ändern die Ämter ihre Vordrucke am häufigsten): GitHub → Actions → „Vordruck-Wächter“ → „Run workflow“.
Alle Befunde (Issue `pruefung-vordrucke`) abgearbeitet; die im Bericht als „Datei nicht prüfbar“ genannten Vordrucke von Hand im Browser geladen und örtlich
geprüft; Online-Formular zum Rundfunkbeitrag angesehen. Ablauf: `docs/PRUEFUNGEN.md`, Abschnitt „Vordruck-Wächter“.

## Schritt 1: Automatische Prüfung (Punkte 10–15)

Läuft in Tor 1 mit (Actions → „Abgabe-Prüfung Tor 1“). Einzeln: GitHub → Actions → „Freigabe-Prüfung“ → „Run workflow“ → Start. Dauer etwa 45 Minuten.

| Punkt | Was wird geprüft? | Ampel |
|---|---|---|
| 10 | Jeder Knopf auf jeder Seite einmal gedrückt: keine Fehler, keine Sackgasse, „Zurück“ geht | ☐ grün |
| 11 | Hauptseiten auf schmalen Handys (390 und 360 px), Deutsch und Arabisch: nichts abgeschnitten, nichts überlappt | ☐ grün |
| 12 | Gleiches Aussehen: Knöpfe, Karten, Schriftgrößen, nur Farben der App | ☐ grün oder gelb angesehen |
| 13 | Rechtschreibung der deutschen Texte | ☐ grün |
| 14 | Update: Daten der alten Version (Vorgänge, Fristen, Angaben, Einstellungen) sind nach dem Update noch da | ☐ grün |
| 15 | Daten: verschlüsselt, Löschen löscht alles, SoLo-Datei (.solo) geht, nichts geht ins Internet | ☐ grün |

Rot = Claude behebt es vor dem Bau. Gelb = Claude sieht es an und sagt, ob es so gewollt ist.

## Schritt 2: Echte Geräte (Punkt 16)

Test-App installieren (APK aus dem CI-Lauf bzw. TestFlight). Je Gerät 10 Minuten.

| Gerät | SoLo | Auffälligkeiten |
|---|---|---|
| Kleines Android-Handy (z. B. 5,5 Zoll) | ☐ | |
| Großes Android-Handy | ☐ | |
| Altes Android (Version 9 oder 10) | ☐ | |
| iPhone (klein, z. B. SE) | ☐ | |
| iPhone (groß) | ☐ | |
| Tablet (Android oder iPad) | ☐ | |

Auf jedem Gerät abhaken:

| Prüfen | ☐ |
|---|---|
| App startet ohne Internet (Flugmodus) | ☐ |
| Große Schrift im Handy eingestellt: alles lesbar, nichts abgeschnitten | ☐ |
| Dunkles Design des Handys: alles gut lesbar | ☐ |
| Zurück-Taste (Android) bzw. Wischen vom Rand (iPhone) führt immer eine Seite zurück | ☐ |
| Brief fotografieren: Kamera öffnet, Text wird erkannt | ☐ |
| „Antrag ausfüllen lassen“: Vordruck wird vom Amt geholt, das fertige PDF öffnet, alle Einträge lesbar, Drucken geht | ☐ |
| Kein Knopf „Vorlesen“ mehr (entfernt in 1.11.1) | ☐ |
| Brief fotografieren: Dokument-Scanner öffnet (Android ohne Play-Dienste: Kamera), 2 Seiten in einem Durchgang, Text wird erkannt, Abbruch ohne Fehlermeldung, kein Bild in der Galerie (Gerätetest durch David, `docs/DOKUMENT-SCANNER.md`) | ☐ |
| Erinnerung an eine Frist kommt als Mitteilung | ☐ |
| App schließen und öffnen: Angaben sind da, nirgends wird eine PIN verlangt | ☐ |
| Update über die alte Version installiert: Daten noch da | ☐ |

## Schritt 3: Test mit 3–5 Nutzern (Punkt 17)

Menschen aus der Zielgruppe, mindestens eine Person über 60 und eine mit wenig Deutsch. Nicht helfen, nur zusehen und notieren.

| Aufgabe für die Testperson | Person 1 | Person 2 | Person 3 | Person 4 | Person 5 |
|---|---|---|---|---|---|
| „Finden Sie heraus, welche Hilfen Ihnen zustehen.“ | ☐ | ☐ | ☐ | ☐ | ☐ |
| „Sie haben diesen Brief bekommen. Was müssen Sie tun?“ | ☐ | ☐ | ☐ | ☐ | ☐ |
| „Tragen Sie eine Frist ein.“ | ☐ | ☐ | ☐ | ☐ | ☐ |
| „Stellen Sie die Schrift größer.“ | ☐ | ☐ | ☐ | ☐ | ☐ |
| „Füllen Sie einen Antrag aus und zeigen Sie mir, was Sie abgeben würden.“ | ☐ | ☐ | ☐ | ☐ | ☐ |

Notieren: Wo hat die Person gezögert, falsch getippt oder gefragt? Welche Wörter waren unklar? Ergebnis an Claude geben.

## Schritt 4: Store-Vorprüfung (Punkt 18)

| Prüfen | SoLo |
|---|---|
| Versionsnummer und VersionCode richtig (nächster Code laut CLAUDE.md, derzeit 156) | ☐ |
| **Stand-Angaben vor Bau prüfen:** Stimmen „Rechtsstand 2026“ bzw. Stand-Monate noch mit dem Stand der Regeln und Werte in der App überein (Stand der Zahlen in der App, z. B. Siegel „Stand“ im Ergebnis)? Stellen: Store-Texte (`docs/STORE-START.md`, `docs/STORE-START-SPRACHEN.md`, `docs/STORE.md`), Website (`docs/index.html`, Kommentar „Prüfpunkt“), App-Doku (`docs/APPLE-REVIEW-ANTWORT.md`, `docs/PLAY-DATENSICHERHEIT.md`). Ab Werte 2027 überall anpassen; kein Stand versprechen, den die gebaute App nicht hat. | ☐ |
| Store-Texte aktuell (docs/STORE-START.md), „Neuigkeiten“ geschrieben | ☐ |
| Bildschirmfotos zeigen die aktuelle Version | ☐ |
| Datenschutzerklärung online und gleich wie in der App | ☐ |
| **Datenschutzerklärung ohne PIN** (28.12.2026, Entscheidung David): Der neue Text soll erst mit der Veröffentlichung 2027 online stehen, nicht vorher. Achtung: Die Seiten in `docs/` sind die öffentliche Website (GitHub Pages, siehe `docs/DAVID-START-CHECKLISTE.md`); ein Zusammenführen nach `main` stellt sie sofort online. Vorher festlegen, wie der alte Text bis dahin stehen bleibt. Neue Sätze: Anwaltsliste E27 | ☐ |
| Play Console: Angaben zur Datensicherheit stimmen (docs/PLAY-DATENSICHERHEIT.md) | ☐ |
| Apple: Datenschutz-Angaben („Nutzungsdaten“) und Altersfreigabe stimmen | ☐ |
| Kontakt-E-Mail und Impressum im Store eingetragen | ☐ |
| Pre-Launch-Bericht in der Play Console ohne Abstürze | ☐ |
| Signatur des Bundles beginnt mit C8:E4:5D:61 | ☐ |

Alles abgehakt: Freigabe für den Upload geben.
