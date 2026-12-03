# Automatische Prüfungen (GitHub Actions)

Jede Prüfung hat einen eigenen Abschnitt. Befunde kommen als GitHub-Issue mit Label `pruefung-<name>` (ein Issue je Prüfung, wird aktualisiert).

## Link-Prüfung

| Was | Wert |
|---|---|
| Workflow | `.github/workflows/link-pruefung.yml` (Name „Link-Prüfung“) |
| Zeitplan | montags 03:41 UTC, zusätzlich von Hand (workflow_dispatch) |
| Programm | `tools/link-pruefung.js`, Offline-Test `test/test-link-pruefung.js` |
| Meldung | ein Issue mit Label `pruefung-links` (angelegt bzw. aktualisiert; ohne Befund geschlossen) |
| Ergebnis | Artefakt `link-pruefung` (90 Tage): `link-pruefung.json` (alle Links mit Status, Ziel, Titel), `bericht.md`, `link-pruefung-titel.json` |

**Was gesammelt wird:** alle externen Links aus `src/template.html`, `src/*.js`, `src/*.html`, `src/lang/**/*.json`, `erweiterungen/*`, `content/*.json` (App-Daten; nicht `content/quellen/`, das sind Rohabrufe). `docs/` steht als eigener Abschnitt „nur Doku“. Links nur in Code-Kommentaren stehen als „Quellenangaben im Code“.

**Was geprüft wird:** HTTP-Status (Dateien wie PDF per HEAD, sonst GET), Weiterleitungsziel, bei PDFs Typ und Größe, bei Seiten der Titel. Höflich: 1,5 s Pause je Domain, höchstens 6 Domains gleichzeitig, Kennung „SoLo-Linkpruefung“, 20 s Zeitlimit, 2 Wiederholungen, Fehler nach einer Minute noch einmal geprüft.

**Befunde lesen:**

| Befund | Bedeutung | Was tun |
|---|---|---|
| tot | 404/410, Weiterleitung auf Fehlerseite oder Domain gibt es nicht mehr | neue amtliche Seite suchen, ersetzen, `docs/PRUEFLISTE.md` angleichen |
| andere Domain | Weiterleitung auf eine fremde Domain | Ziel ansehen; amtlich und passend → Link ersetzen, sonst entfernen |
| Startseite | tiefer Link landet auf der Startseite | meist entferntes Formular: neues suchen |
| Titel geändert | Formularseite hat einen anderen Titel als gespeichert | Seite ansehen; passt sie noch, Vergleichsdatei erneuern (unten) |
| kein PDF | PDF-Link liefert eine Webseite | Formular wurde verschoben |
| nicht erreichbar / Serverfehler | auch nach Wiederholung keine Antwort | nächste Woche abwarten; bleibt es, von Hand prüfen |
| nicht prüfbar | Seite blockt automatische Abrufe (Bot-Schutz, 403) | von Hand im Browser prüfen; Dauerfälle mit Grund in `tools/link-pruefung-ausnahmen.json` |

**Ausnahmen** (`tools/link-pruefung-ausnahmen.json`, jede mit Grund): `ignorieren` (keine Links für Nutzer, z. B. XML-Namensraum), `nicht_pruefbar` (Domain wird trotzdem abgefragt; Fehler erscheinen unter „nicht prüfbar“, nie verschwiegen), `weiterleitung_ok` (bekannte, geprüfte Umzüge), `kein_formular` (Seite ändert ihren Titel ständig).

**Titel-Vergleich erneuern:** aus dem Artefakt `link-pruefung-titel.json` nach `tools/link-pruefung-titel.json` kopieren und per PR einreichen (nur nach Sichtprüfung der geänderten Seiten).

**Lokal:** `node tools/link-pruefung.js --sammeln` listet alle Links ohne Netz. Probelauf auf einem Arbeitszweig: `tools/link-pruefung-auftrag.txt` ändern und pushen (mit Zeile `issue: ja` auch Issue-Meldung).
