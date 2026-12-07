# Dokument-Scanner vor der Texterkennung

Stand: 07.12.2026 (Branch `claude/foto-scanner`, Update-Zweig `claude/naechstes-update`). Gilt für SoLo und SoLo Pflege & Rente (App), nicht für die Web-Version.

## Was ändert sich für Nutzer?

| Vorher | Jetzt (App) |
|---|---|
| „Brief fotografieren“ öffnet die normale Kamera, ein Foto je Durchgang | „Brief fotografieren“ öffnet einen **Dokument-Scanner**: Blatt wird erkannt, ausgeschnitten, gerade gerückt; Filter gegen Schatten und für Kontrast; **mehrere Seiten nacheinander** in einem Durchgang |
| Texterkennung (ML Kit bzw. Apple Vision) | unverändert, jetzt Seite für Seite in der Reihenfolge des Scans; danach wie bisher „Das ist wahrscheinlich …“ → Bestätigung |
| Foto danach gelöscht | alle Seitenbilder danach gelöscht (auch, wenn die Erkennung bei einer Seite scheitert) |

Kein Scanner auf dem Gerät → die App nimmt **die bisherige Kamera** (gleiches Verhalten wie vorher). Abbruch im Scanner → keine Meldung.
Web/PWA: unverändert (Datei bzw. Kamera des Browsers). Eine eigene Entzerrung im Browser ist bewusst weggelassen (nicht klein und robust genug).

Neuer Text: `el.seiten` („Mehrere Seiten? Alle Seiten nacheinander fotografieren.“), 13 Sprachen in `src/lang/scanner/`, Einfache Sprache in
`src/lang/einfach/scanner.json`, Sie-Fassung für pl, ro, tr in `src/lang/sie/`. Er steht unter den Knöpfen in den Ansichten je Brief; auf der
Brief-Startseite blendet das Design kleine Hinweise aus (wie den Datenschutz-Satz).

## Technik

| Teil | Datei |
|---|---|
| Schalter | `scripts/build.js`: `dokumentScanner` (fehlt = an; `false` = aus, dann Kamera wie bisher, Hinweis verborgen). **Stand: voll an** (Test-Apps aus der CI, damit David testen kann), **Start-Version (Store) und SoLo Pflege & Rente aus** (`UMFAENGE.start.dokumentScanner = false;`, `VARIANTEN.pflege.dokumentScanner = false;`, eigene Zeilen wie beim Kontoauszug). |
| Anschluss in JavaScript | `src/app.js`: `fotoText()` → Plugin `DokumentScanner.scannen({ seiten: 20 })` → je Seite `TextRecognition.recognize` → Dateien löschen. Code `NICHT_VERFUEGBAR` → `kameraText()` (bisheriger Weg). |
| Android | `app/android/app/src/main/java/de/sozialleistungslotse/app/DokumentScannerPlugin.java`, Bibliothek `com.google.android.gms:play-services-mlkit-document-scanner:16.0.0` |
| iOS | Klasse `DokumentScannerPlugin` in `app/ios/App/App/TextRecognitionPlugin.swift` (Apple VisionKit, `VNDocumentCameraViewController`) |
| Tests (jede CI) | `test/app-test-scanner.js` (in `npm run test:app`): 2 Seiten, Rückfall auf Kamera, Abbruch, Fehler bei Seite 2, alte App-Hülle, Schalter an/aus. `test/test-datatransport.js` „[scanner]“: Einstellungen der Plugins. `test/test-datenschutz-freischaltung.js`: Absatz passt zum Schalter. |
| Emulator (Schwere Tests, Fototest) | `tools/emulator-fotos.js`: alle 47 Fotos laufen über den Scanner-Anschluss (Ersatz-Scanner liefert das Testfoto als Seite), das erste über den Rückfall auf die Kamera. Dazu eine **Probe des echten Scanners** (nur Hinweis): öffnen, Bildschirm `emulator-scanner.png`, mit „Zurück“ schließen. |

### Android: Einstellungen

| Einstellung | Wert | Grund |
|---|---|---|
| Modus | `SCANNER_MODE_BASE_WITH_FILTER` | Erkennen, Zuschneiden, Drehen, Filter. **Nicht** `FULL`: der kann zusätzlich „document image cleaning“ (Flecken, Finger wegradieren); bei Bescheiden soll nichts entfernt werden, was Text sein könnte. |
| Galerie-Import | aus | Nur Kamera, wie bisher |
| Ergebnis | nur JPEG | kein PDF nötig, spart Zeit |
| Seiten | höchstens 20 je Durchgang | danach „Weitere Seite scannen“ |

## Datenschutz: läuft auf dem Gerät? lädt oder sendet etwas?

| Frage | Android (Google ML Kit Document Scanner) | iOS (VisionKit) |
|---|---|---|
| Wo läuft die Bildverarbeitung? | Auf dem Gerät. Google: „The entire document scanner flow operates on-device.“ (developers.google.com/ml-kit/vision/doc-scanner, abgerufen 07.12.2026) | Auf dem Gerät (Teil von iOS) |
| Wer zeigt den Scanner? | Die **Google Play-Dienste** (eigener Bildschirm, eigene Kamera-Erlaubnis der Play-Dienste). SoLo braucht keine Kamera-Erlaubnis dafür. Google: „No camera permission is needed from your app.“ | iOS selbst; Kamera-Erlaubnis von SoLo (Text in `Info.plist` vorhanden) |
| Wird etwas nachgeladen? | **Ja, einmalig durch Google Play, nicht durch SoLo:** „The models, scanning logic and UI flow are dynamically downloaded by Google Play services.“ „Users might have to wait for the models, logic and UI flow to download before first use.“ (developers.google.com/ml-kit/vision/doc-scanner/android, abgerufen 07.12.2026). **Gemessen im Emulator (Schwere Tests, Lauf 47853745518, 07.12.2026):** Fehlt das Modul, öffnen die Play-Dienste beim ersten Tippen einen eigenen Download-Bildschirm (`com.google.android.gms/.chimera.container.ui.ModuleDownloadActivity`). Bricht man ihn ab, gilt das als Abbruch (keine Meldung, keine Kamera); beim nächsten Tippen erneut. Ohne Internet beim ersten Mal: Verhalten nicht gemessen (Gerätetest Nr. 1b). | Nein |
| Was meldet Google? | Für ML-Kit-Funktionen nennt Google allgemein Geräte- und App-Informationen, Leistungswerte, Fehlercodes; für „thin features“ (über die Play-Dienste) zusätzlich „Device identifier used for diagnostics and usage analytics“. Bilder und Text nennt Google dort nicht. („ML Kit – Android data disclosure“, Stand 15.07.2026, abgerufen 07.12.2026.) Die Bibliothek in SoLo bringt Google Datatransport mit (auch Backend „cct“); dieser Sendeweg ist in SoLo schon entfernt (`AndroidManifest.xml`, `tools/apk-pruefen.sh`). **Was die Play-Dienste in ihrem eigenen Prozess melden, kann SoLo nicht abschalten.** | Keine Daten an Dritte (Apple-Framework ohne Netz) |
| Sendet SoLo etwas? | Nein. Die Seitenbilder kommen als Dateien zurück, SoLo liest und löscht sie. | Nein. Bilder im eigenen temporären Ordner `solo-scan`, vor jedem Scan geleert, nach dem Lesen gelöscht. |
| Gerät ohne Play-Dienste, unter 1,7 GB RAM (Google: Fehler `UNSUPPORTED`), Modul nicht geladen | Rückfall auf die Kamera | Gerät ohne Scanner (z. B. Simulator): Rückfall auf die Kamera |

### Netz-Test (Emulator) und Play-Datensicherheit

| Punkt | Stand |
|---|---|
| Probe im Fototest | Echter Scanner im Emulator (API 35, google_apis): Play-Dienste vorhanden, `getStartScanIntent` klappt, oben erscheint der Download-Bildschirm der Play-Dienste, „Zurück“ → Abbruch. Ein echtes Blatt wird dort nicht gescannt. |
| Netz-Mitschnitt (`tools/netz-mitschnitt.sh`) | Bedienung unverändert: der Scanner wird dort **nicht** geöffnet. Grund: Der Scanner läuft im Prozess der Play-Dienste (andere UID); deren Verkehr ist dort ohnehin „kein Befund“. Ob die Play-Dienste den Download des Moduls SoLo zurechnen (wie die Schriftdaten, Issue #275), ist **nicht gemessen**. Falls ja, wäre es heute ein Befund (die Ausnahme gilt nur für Schriftdaten); dann die Ausnahme in `tools/netz-auswertung.js` mit eigenen Bedingungen ergänzen, nicht pauschal. |
| Play-Formular „Datensicherheit“ | „Erhebt: Nein. Teilt: Nein.“ bleibt **möglich**: SoLo selbst sendet nichts, der Sendeweg der Bibliothek ist entfernt. Offen (**Anwalt prüfen**, Frage E18 in `docs/PRUEFUNG-ANWALT.md`): eigene Diagnosedaten der Play-Dienste beim Scannen. Siehe `docs/PLAY-DATENSICHERHEIT.md`, Abschnitt 8. |
| Datenschutzerklärungen | Neuer Absatz „Dokument-Scanner beim Fotografieren“ (`hidden data-freischaltung="dokumentScanner"`) in `datenschutz.html`, `datenschutz-ios.html`, `datenschutz-pflege.html`, `datenschutz-pflege-ios.html` (je auch `site/`, `docs/`). **Verborgen**, solange der Scanner in der Store-Fassung aus ist; `test/test-datenschutz-freischaltung.js` prüft je App, dass Schalter der Store-Fassung (SoLo: Start-Version, Pflege & Rente: eigener Schalter) und Absatz zusammenpassen. **Anwalt prüfen** (E18). |

## SPÄTER FREISCHALTEN

Erst nach Antwort des Anwalts (Frage E18) und dem Gerätetest unten.

| Schritt | SoLo (Start-Version) | SoLo Pflege & Rente |
|---|---|---|
| 1. Schalter | in `scripts/build.js` die Zeile `UMFAENGE.start.dokumentScanner = false;` streichen | die Zeile `VARIANTEN.pflege.dokumentScanner = false;` streichen |
| 2. Datenschutz | in `datenschutz.html` und `datenschutz-ios.html` (Hauptordner, `site/`, `docs/`) beim Absatz `data-freischaltung="dokumentScanner"` das `hidden` entfernen | dasselbe in `datenschutz-pflege.html` und `datenschutz-pflege-ios.html` |
| 3. Prüfen | `node test/test-datenschutz-freischaltung.js` und `npm run test:app` (Test erwartet dann „an“: `test/app-test-scanner.js` anpassen) | wie links |
| 4. Play-Formular | Abschnitt 8 in `docs/PLAY-DATENSICHERHEIT.md` | wie links |

## Gerätetest durch David (nicht im Emulator automatisierbar)

Die Kamera im Emulator zeigt nur eine Testszene, ein echtes Blatt lässt sich dort nicht scannen. Darum von Hand, mit der Test-App der **vollen Fassung** aus dem CI-Lauf (Android) bzw. einem TestFlight-Bau der vollen Fassung (iPhone; der Store-Umfang „start“ hat den Scanner noch aus):

| Nr. | Was tun | Erwartet |
|---|---|---|
| 1 | Android mit Google Play: „Brief prüfen“ → „Brief fotografieren“ (beim ersten Mal mit Internet) | Erst ein Download-Bildschirm der Play-Dienste (im Emulator gesehen), dann der Scanner. Notieren: Wie lange? Versteht man den Bildschirm? |
| 1b | Wie 1, aber vorher Flugmodus an (frisch installiert, Modul noch nicht geladen) | Notieren, was passiert (Fehlermeldung, Abbruch oder Kamera). Nicht gemessen |
| 2 | Einen 2-seitigen Brief scannen: Seite 1, Seite 2, fertig | Beide Seiten gelesen, „Das ist wahrscheinlich …“ erscheint |
| 3 | Brief schräg, mit Schatten fotografieren | Blatt wird ausgeschnitten und gerade; Werte so gut oder besser als vorher |
| 4 | Im Scanner abbrechen | Zurück in SoLo, keine Fehlermeldung |
| 5 | Galerie und „Dateien“ ansehen | **Kein** Bild des Briefs gespeichert |
| 6 | Flugmodus an, nochmal scannen (Modul schon geladen) | Scanner geht auch ohne Internet |
| 7 | Netzmitschnitt mit PCAPdroid (`docs/PLAY-DATENSICHERHEIT.md`, Abschnitt 5) beim Scannen | Keine Zeile für SoLo. Zeilen für „Google Play-Dienste“ notieren (gehören nicht zu SoLo, aber für Frage E18 wichtig) |
| 8 | Altes Android ohne Play-Dienste oder Huawei (falls vorhanden) | Normale Kamera wie bisher |
| 9 | iPhone: „Brief fotografieren“, 2 Seiten, abbrechen, Flugmodus | VisionKit-Scanner, beide Seiten gelesen, ohne Internet |
| 10 | Test-App der Start-Version bzw. SoLo Pflege & Rente | Normale Kamera wie bisher (Scanner dort aus bis zur Freischaltung) |
