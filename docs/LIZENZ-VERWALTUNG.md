# Lizenzverwaltung für Beratungsstellen (Weg A)

Stand: 13.12.2026 (Entscheidung David). Werkzeug: `tools/lizenz.js`. Läuft nur auf Davids eigenem Rechner.

## So funktioniert es

- Eine Beratungsstelle bekommt eine **Lizenzdatei** (oder einen **Code** zum Einfügen). Sie liest sie in SoLo ein: Einstellungen → Über die App → „Für Fachkräfte: Lizenz einlesen“.
- Die App prüft die Lizenz **ohne Internet** (digitale Unterschrift). Niemand kann Name, Plätze oder Datum ändern, ohne dass die Lizenz ungültig wird.
- **Plätze werden nicht technisch gezählt.** Die Zahl steht in der Lizenz und im Vertrag. Die App zählt keine Geräte.
- 30 Tage vor Ablauf zeigt die App: „Ihre Lizenz läuft am … ab.“ Nach Ablauf ist der Beratungsmodus aus. Die Ansicht für Ratsuchende bleibt.

## Einmalig vorher

| Schritt | Befehl / Handlung |
|---|---|
| 1. Schlüssel erzeugen (nur einmal im Leben der App) | `node tools/lizenz-schluessel.js` |
| 2. Der private Schlüssel liegt danach hier | `~/.solo-lizenz/privat.jwk` (versteckter Ordner im eigenen Benutzerordner) |
| 3. Sicherung | Kopie auf einen USB-Stick, sicher verwahren |
| 4. Öffentlichen Schlüssel ins Repository | Die Datei `erweiterungen/lizenz-schluessel.json` wurde geändert: per Pull Request übernehmen, dann neu bauen |

## Die Befehle

Alle Befehle im Projektordner in der Konsole eingeben.

| Was will ich? | Befehl | Was passiert |
|---|---|---|
| Neue Lizenz ausstellen | `node tools/lizenz.js ausstellen --stelle "Caritas Erlangen" --plaetze 10 --bis 2027-12-31` | Nummer wird automatisch vergeben (z. B. `L-2026-0001`). Gilt ab heute. Lizenzdatei und Code erscheinen. |
| … mit späterem Beginn | zusätzlich `--ab 2027-01-01` | Gilt erst ab diesem Tag |
| Lizenz verlängern | `node tools/lizenz.js verlaengern --nummer L-2026-0001 --bis 2028-12-31` | Gleiche Nummer, neues Ende. Neue Lizenzdatei an die Stelle schicken, sie liest sie neu ein. |
| … und Plätze ändern | zusätzlich `--plaetze 12` | |
| Lizenz sperren | `node tools/lizenz.js sperren --nummer L-2026-0001` | Nummer kommt in die Sperrliste. **Wirkt erst mit dem nächsten App-Update** (siehe unten). Kein Schlüssel nötig. |
| Alle Lizenzen ansehen | `node tools/lizenz.js liste` | Nummer, Stelle, Plätze, Zeitraum, Status |
| Was läuft bald ab? | `node tools/lizenz.js bald` | Alle Lizenzen, die in den nächsten 30 Tagen ablaufen (`--tage 60` für 60 Tage) |

Datum geht als `2027-12-31` oder `31.12.2027`. Das Ende (`--bis`) ist der **letzte gültige Tag**.

## Wo liegt was?

| Was | Wo | Darf ins Repository? |
|---|---|---|
| Privater Schlüssel | `~/.solo-lizenz/privat.jwk` (anderer Ort: `--schluessel PFAD` oder Umgebungsvariable `SOLO_LIZENZ_SCHLUESSEL`) | **Nie** |
| Liste aller Lizenzen (öffnet in Excel) | `~/SoLo-Lizenzen/lizenzen.csv` (anderer Ort: `--liste PFAD`) | Nein (enthält Namen) |
| Lizenzdateien zum Verschicken | `~/SoLo-Lizenzen/SoLo-Lizenz-<Nummer>-bis-<Datum>.json` (anderer Ort: `--ziel ORDNER`) | Nein (enthält Namen) |
| Sperrliste | `erweiterungen/lizenz-sperrliste.json` | Ja, enthält **nur Nummern** |
| Öffentlicher Schlüssel | `erweiterungen/lizenz-schluessel.json` | Ja |

Das Werkzeug verweigert Schlüssel, Liste und Lizenzdateien im Projektordner.

## Liste in Excel

Spalten: Nummer · Stelle · Plätze · Gültig ab · Gültig bis · Status · Ausgestellt am · Letzte Änderung.
In der Datei steht als Status nur „aktiv“ oder „gesperrt“. Ob eine Lizenz abgelaufen ist, zeigt `liste`. Die Datei nicht in Excel bearbeiten und speichern (das Werkzeug pflegt sie); nur ansehen.

## Sperren: wann wirkt es?

| Schritt | Wer |
|---|---|
| 1. `node tools/lizenz.js sperren --nummer …` | David |
| 2. Änderung an `erweiterungen/lizenz-sperrliste.json` per Pull Request übernehmen | Claude oder David |
| 3. Neue App-Version bauen und veröffentlichen | wie immer |
| 4. Nach dem Update lehnt die App die Lizenz ab, auch eine schon gespeicherte. Meldung: „Diese Lizenz ist nicht mehr gültig. Bitte wenden Sie sich an die Stelle, von der Sie die Lizenz bekommen haben.“ | App |

Bis zum Update gilt eine gesperrte Lizenz weiter (die App fragt keinen Server).

## Wichtig

- **Den privaten Schlüssel nie weitergeben**: nicht per E-Mail, nicht in einen Chat, nicht in die Cloud, **nie ins Repository**. Wer ihn hat, kann beliebig Lizenzen ausstellen.
- Den Schlüssel nie neu erzeugen, solange Lizenzen laufen: Alle ausgestellten Lizenzen würden ungültig.
- Schlüssel verloren? Neuen Schlüssel erzeugen, App-Update bauen, allen Stellen neue Lizenzen schicken.
- Fehlt der Schlüssel, meldet das Werkzeug: „Kein privater Schlüssel gefunden …“ und ändert nichts.

Tests: `test/test-lizenz-verwaltung.js` (Marken `[lizenz-verw]`, `[lizenz-verw-sperre]`, `[lizenz-verw-erinnerung]`).
