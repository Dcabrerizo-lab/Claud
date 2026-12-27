# Variante „SoLo Pflege & Rente“

> Seit 27.12.2026 baut GitHub diese Variante nicht mehr als App (Jobs `android-pflege` und `ios-pflege-probebau.yml` entfernt, wird nicht ausgeliefert). Bei Bedarf aus der Git-Geschichte zurückholen.

Eigene App für Menschen in Rente, dauerhaft Erwerbsgeminderte und pflegende Angehörige, aus demselben Code wie SoLo
(Entscheidung David 24.11.2026). Name: **SoLo Pflege & Rente**, unter dem Symbol auf dem Handy **SoLo Pflege**.

## Kennungen

| | SoLo | SoLo Pflege & Rente |
|---|---|---|
| Web-Datei | `dist/sozialleistungslotse.html` | `dist/solo-pflege.html` |
| Android Paket-ID (Store) | `com.Sozialleistungslotse` | `com.Sozialleistungslotse.pflege` |
| Android Test-App | `com.Sozialleistungslotse.test` („SoLo Test“) | `com.Sozialleistungslotse.pflege.test` („SoLo Pflege Test“) |
| iOS Bundle-ID | `com.Sozialleistungslotse` | `com.Sozialleistungslotse.pflege` |
| Symbol | § aus Bahnen, Gelbgrün auf Dunkelgrün | Pflege-Blau, Sprechblase mit Haken und Herz (`tools/mkicon-pflege.js`) |
| Startbild (Splash) | Petrol-Logo | Pflege-Symbol auf hellem bzw. dunklem Grund (`tools/mksplash-pflege.js`) |
| Mitteilungsfarbe (Android) | Petrol `#0f6b5c` | Pflege-Blau `#3d67a3` |
| iOS-Target / Schema | `App` | `App Pflege` |
| Version | `package.json` (1.11.1), versionCode bis 9999 (nächster 156, siehe CLAUDE.md) | 1.0.0, versionCode ab 10001 (gebaut 10001, nächster 10002) |
| Dateityp `.solo` | Besitzer (exportiert) | liest `.solo` mit (importiert, Rang „Alternate“) |

Name, Kurzname und App-ID stehen in `VARIANTEN` in `scripts/build.js`. Die nativen Dateien (unten) wiederholen sie;
`test/test-variante-nativ.js` prüft, dass alles zusammenpasst und SoLo unverändert bleibt.

## Bauen (nur auf Davids Anweisung)

**Web:** `VARIANTE=pflege node scripts/build.js`

**Android:**
```
VARIANTE=pflege npm run build:app        # schreibt app/www mit variante.json, dann cap sync
cd app/android && ./gradlew assembleDebug   # Test-App „SoLo Pflege Test“
ANDROID_KEYSTORE_FILE=… ./gradlew bundleRelease   # Store-Paket
```
- Keine productFlavors: Die Gradle-Aufgaben heißen wie bei SoLo (CI, `tools/paket-bauen.sh` bleiben gleich).
- `app/android/app/build.gradle` liest `src/main/assets/public/variante.json` (kommt mit `cap sync` aus `app/www`).
  Paket-ID, Name und Symbol folgen also immer dem Web-Inhalt. Ohne die Datei: SoLo.
- Optional `-Pvariante=pflege`: passt es nicht zum Web-Inhalt, bricht der Bau mit Hinweis ab (kein SoLo-Inhalt unter Pflege-ID und umgekehrt).
- Name und Symbol liegen nur in `app/android/app/src/pflege/` (`res-symbol`, `res-name`, `res-name-test`) und kommen nur bei der Variante dazu.
- `npm run build:app` schreibt nach `cap sync` mit `scripts/variante-nach-sync.js` die Mitteilungsfarbe Pflege-Blau, appId und appName der
  Variante in die erzeugten Capacitor-Einstellungen (nicht im Repo). Bei SoLo tut das Skript nichts.
- Startbild: `src/pflege/res-symbol/drawable*/splash.png` in allen 26 Ordnern von SoLo (sonst gewänne ein genauer passender SoLo-Ordner).
- Paket mit einem Befehl: `VARIANTE=pflege tools/paket-bauen.sh <VC ab 10001> <Ordner> <upload.jks> <Passwortdatei>` (Pakete „SoLo-Pflege…“,
  Prüfung `com.Sozialleistungslotse.pflege.test` / `.pflege`, App-Test `test/app-test-pflege.js`). Trockenlauf ohne Schlüssel und ohne Bau:
  `TROCKEN=1 VARIANTE=pflege tools/paket-bauen.sh 10001 /tmp/x - -` (zeigt Plan und fehlende Unterlagen, z. B. Datenschutzseiten und Store-Texte).
- CI: Job „Android Pflege (Test-App)“ in `ci.yml` bei jedem Code-PR (Teil des Pflicht-Checks). Prüft mit aapt2 Paket, Name „SoLo Pflege Test“,
  versionName 1.0.0, Symbol und Startbild (Byte-Vergleich mit `src/pflege`), Mitteilungsfarbe, Test-Schlüssel, `apk-pruefen.sh`.
  **Test-App für David:** Actions → letzter CI-Lauf → Artefakt `android-pflege-test-apk` (Datei `SoLo-Pflege-Test-1.0.0-<Nummer>.apk`).
  Nicht für den Store signiert, kein Upload.

**iOS:**
```
VARIANTE=pflege npm run build:app
cd app/ios/App && xcodebuild -project App.xcodeproj -scheme "App Pflege" -configuration Release …
```
- Eigenes Target **„App Pflege“** im Xcode-Projekt (gleiche Swift-Dateien, Ressourcen und Capacitor-Pakete wie „App“). Grundeinstellungen aus
  `app/ios/App/pflege.xcconfig` (Release) bzw. `pflege-debug.xcconfig` (Debug): Bundle-ID, Anzeigename (`SOLO_ANZEIGENAME`), Symbol
  (`AppIconPflege`), `INFOPLIST_FILE = App/Info-Pflege.plist`, `MARKETING_VERSION = 1.0.0`. Das Target setzt diese Werte nicht selbst.
- Warum kein `-xcconfig` mehr: Probebau 05.12.2026 (Lauf 47498095397) scheiterte, weil die Werte auch für die Capacitor-Pakete galten
  (ion-ios-camera: „kein Symbol AppIconPflege“). Mit dem eigenen Target grün (Lauf 47498326144): Bundle-ID, Name, Symbol, Startbild, Web-Inhalt
  stimmen, kein eingebettetes Paket trägt die Bundle-ID der App.
- `Info-Pflege.plist` = `Info.plist` bis auf: Berechtigungstexte in Sie-Form, Startbildschirm `UILaunchScreen` (Bild `SplashPflege`, Grund
  `SplashGrundPflege`) statt `LaunchScreen.storyboard`, `.solo` nur importiert. `test/test-variante-nativ.js` prüft, dass sonst alles gleich ist.
- Das Target „App“ bleibt unverändert `com.Sozialleistungslotse` (einzige Bundle-ID im Projekt). `ios-testflight.yml` lädt weiter nur SoLo hoch.
  Die neuen Bilder liegen im gemeinsamen Asset-Katalog, SoLo zeigt sie nicht an (wenige KB mehr im SoLo-Paket).
- Probebau auf GitHub: Actions → „iOS Probebau Pflege“ → Run workflow (`.github/workflows/ios-pflege-probebau.yml`; Simulator, ohne Signatur,
  kein Upload, kein TestFlight). Weg „xcconfig“ nur noch zum Vergleich.

**Symbol neu erzeugen:** `node tools/mkicon-pflege.js [vorschau.png]` (Playwright-Chromium; anderes Chromium mit `CHROME_PFAD=…`).

## Ohne „Geld und Schulden“ und „Ich ziehe aus“ (Entscheidung David 13.12.2026)
„Komplett raus. Da wurde noch nichts gespeichert.“ Gleicher Mechanismus wie die Start-Version (`docs/UMFANG-START.md`):
- **Nicht im Paket** (`VARIANTEN.pflege.ohne` in `scripts/build.js`): `src/geld.js`, `src/schulden.js`, `src/haushalt.js`, `src/ausziehen.js` und ihre
  Texte. Einzige Ausnahme: die zwei Texte `sb.finden.link`, `sb.finden.link.t` für den Link „Beratungsstelle in Ihrer Nähe suchen“ zum externen
  Verzeichnis meine-schulden.de auf der Seite „Geld zum Leben“ (reine Info, kein Weg in einen Geld-Bereich der App; Satz `sv.schulden`).
- **Ausgeblendet** (`VARIANTEN.pflege.aus` → `BEREICHE_AUS` in `src/app.js`): Teile, deren Code in `src/app.js` steht – Sparen, Pfändungsrechner
  (vorher über „Anderer Brief“ erreichbar), Startkachel, Adressen `#sparen`, `#schulden`, `#pfaendung`, `#haushalt`, `#ausziehen` (→ Startseite),
  Suchziele (auch „Beratungsstelle finden“, vorher über „Schulden“ erreichbar; `varZiel`). Inkasso/Mahnbescheid in der Suche → „Anderer Brief“.
- Kein Hinweis „Behalten/Löschen“. Sie-Fassungen der Schulden-Liste (`sl.hilfe.*`, `pl.abschlag.t`) aus `src/lang/sie/` entfernt.
- Test: `test/test-ohne-geld.js` (Marke `ohne-geld`).

## Version (Auftrag David 05.12.2026)
- Die Variante startet mit **1.0.0** (`VARIANTEN.pflege.version` in `scripts/build.js`), angezeigt in den Einstellungen und im E-Mail-Entwurf
  „Fehler melden“. Android übernimmt sie aus `variante.json` als versionName, iOS aus `pflege.xcconfig` (`MARKETING_VERSION`, Test prüft Gleichheit).
- **versionCode-Bereich der Variante: ab 10001** (`versionCodeAb`). Erste Store-Version: 1.0.0 / 10001, danach 10002 … SoLo zählt getrennt weiter
  (nächster SoLo-Code 156, siehe CLAUDE.md); die Pflege-App bekommt nie eine SoLo-Nummer. `build.gradle` bricht einen signierten Bau der Variante mit kleinerem
  versionCode ab, `tools/paket-bauen.sh` ebenso schon vor dem Bau. Test-Apps aus der CI: 10000 + Laufnummer.
- iOS: Build-Nummer (`CURRENT_PROJECT_VERSION`) bei TestFlight frei wählbar; empfohlen dieselbe Zahl wie der Android-versionCode.

## Dateityp `.solo` (Entscheidung Claude 05.12.2026)
Die Variante behält `.solo` und liest solche Dateien mit; es gibt keine eigene Endung. Gründe:
- Die Datei kommt meist von einer Beratungsstelle, die mit SoLo arbeitet („Von der Beratung bekommen“). Mit eigener Endung könnte die
  Pflege-App sie nicht öffnen; der Inhalt ist in beiden Apps derselbe (`src/weitergabe.js`).
- iOS: SoLo bleibt Besitzer des Typs `com.Sozialleistungslotse.solo` (exportiert, Rang „Owner“). Die Variante deklariert ihn nur als
  importiert mit Rang „Alternate“ (`Info-Pflege.plist`). So gibt es keine doppelte Typ-Deklaration; ohne SoLo öffnet die Variante `.solo` trotzdem.
- Android: Beide Apps stehen bei einer `.solo`-Datei in „Öffnen mit“, beide können sie lesen. Das ist gewollt.
- Die Variante schreibt beim Teilen ebenfalls `.solo` (gleicher Code), SoLo kann diese Dateien öffnen.

## Netz- und Emulatortest
- Schwere Tests mit der Eingabe **`variante: pflege`** (Actions → Schwere Tests → Run workflow): baut die Test-App der Variante und läuft nur
  im Emulator API 35. Netzmitschnitt mit eigenem Bedienablauf (Check „Ich brauche selbst Hilfe“ bis zum Ergebnis, Prüfung „kein Vorlesen“, „Ich pflege einen
  Angehörigen“, Texterkennung, Pflege-Einschätzung, Fristen, Einstellungen), danach Emulator-Test (Start, Update, Angaben bleiben).
  Befund: Issue mit Label `pruefung-netz-pflege` (getrennt von SoLo). Artefakte `netz-mitschnitt-pflege`, `emulator-api-35-pflege`.
- Umschalten: `APP_PKG=com.Sozialleistungslotse.pflege.test VARIANTE=pflege` für `tools/netz-mitschnitt.sh`, `tools/emulator-test.sh`,
  `tools/netz-bedienung.js`, `tools/emulator-bedienung.js`. Ohne Angaben: SoLo wie bisher.

## App-Test
`test/app-test-pflege.js` (Teil von `npm run test:app`) baut die Variante in einen eigenen Ordner und prüft für Android und iPhone: offline,
CSP, keine Skriptfehler, Version 1.0.0, Impressum-Link (Anbieter je Plattform, Anschrift, E-Mail), Datenschutz-Link (Seite vorhanden, iPhone
eigene Erklärung, öffnet im Systembrowser), Sie-Form auf Startseite, „Ich brauche selbst Hilfe“, Einstellungen, Häufige Fragen, „Fehler melden“.
Impressum und Datenschutz-Kurzfassung sind noch die SoLo-Fassung (Du-Form): Der Test meldet das als Hinweis und wird dort automatisch streng,
sobald das Impressum den Namen „SoLo Pflege & Rente“ trägt.

## Hilfe
„Häufige Fragen“ und „Fehler melden“ sind in der Variante sichtbar (vorher ausgeblendet). Sie-Fassungen in `src/lang/sie/` für de, Einfache
Sprache, tr, ru, uk, pl, ro, fr; für en, ar, fa, fa-AF nur die Antwort „Brauche ich Internet?“ ohne Antragsmappe. Der E-Mail-Entwurf heißt
„SoLo Pflege: Fehler melden (1.0.0)“.

## Was David vor der ersten Veröffentlichung tun muss
1. **Google Play:** neue App in der Play Console anlegen (Paket `com.Sozialleistungslotse.pflege`), eigener Store-Eintrag,
   Datensicherheit, Inhaltsbewertung. Der Upload-Schlüssel kann derselbe sein (Play App Signing je App).
2. **App Store:** neue App-ID `com.Sozialleistungslotse.pflege` im Apple-Developer-Konto und neue App in App Store Connect.
3. Store-Texte und Hinweise für die Prüfung: `docs/STORE-PFLEGE.md` (Deutsch und 10 weitere Sprachen, ohne Preis; erstellt 05.12.2026). Durchsehen, dem Anwalt geben, dann eintragen.
   Store-Bilder: `VARIANTE=pflege node tools/store-bilder.js` (nicht im Repo).
4. Datenschutz-URL eintragen: Google Play `…/Claud/datenschutz-pflege.html`, App Store `…/Claud/datenschutz-pflege-ios.html`; Support-URL `…/Claud/pflege.html`.

## Rechtstexte der Variante (05.12.2026)

| Was | Wo | Stand |
|---|---|---|
| Impressum, Datenschutz-Kurzfassung, Hinweis in der App | `src/variante/pflege.html` (TEIL legal, TEIL hinweis); `scripts/build.js` setzt sie statt der SoLo-Absätze in `#legal` ein | Name „SoLo Pflege & Rente“, Sie-Form; Anbieter je Plattform wie SoLo (Android/Web David, iOS Natascha) |
| Datenschutzerklärung | `datenschutz-pflege.html`, `datenschutz-pflege-ios.html` (gleich in `site/` und `docs/`) | Sie-Form; neu: Pflegegutachten und Angaben über Angehörige, Schriftdaten der Google Play-Dienste. Die App verlinkt je Plattform die passende Seite (`src/app.js`). |
| Nutzungsbedingungen | `docs/entwuerfe/nutzungsbedingungen-pflege.html` | **Entwurf, nicht veröffentlicht, in der App kein Link** (Entscheidung David: erst nach dem Anwalt). Nach der Prüfung: nach `docs/` und `site/` legen, in der App und im Store verlinken. |
| Zweckbestimmung (kein medizinischer Zweck) | `docs/ZWECKBESTIMMUNG-PFLEGE.md` | gilt für alle Texte; offen: Anwaltsfrage P3 |
| Seite zur App (Support-URL) | `docs/pflege.html`, `site/pflege.html` | Kontakt, häufige Fragen, Links |
| Fragen an den Anwalt | `docs/PRUEFUNG-ANWALT.md`, P1–P8 | offen |
| Test | `test/test-variante-recht.js` | läuft mit `npm run test:dom` |

## Offen
- Erledigt 05.12.2026: iOS-Target „App Pflege“ statt `-xcconfig`, Android-Test-App in der CI, iOS-Probebau, `paket-bauen.sh` mit `VARIANTE=pflege`,
  Netz- und Emulatortest, App-Test, Startbild, Mitteilungsfarbe, Version, Dateityp, Hilfe.
- Play-Upload (`android-play.yml` hat das Paket fest eingetragen) und TestFlight (`ios-testflight.yml`, Schema „App“) für die Variante: erst nach
  Davids Freigabe für Store-Aktionen. Für TestFlight dann `-scheme "App Pflege"` und die Bundle-ID-Prüfung auf das Target umstellen.
- Datenschutzseiten der Variante: `tools/paket-bauen.sh` erwartet `datenschutz-pflege.html` und `datenschutz-pflege-ios.html` (fehlen noch;
  ohne sie gibt das Skript einen Hinweis), Store-Texte `docs/STORE-PFLEGE.md` ebenso.
- Vorlesen ist seit 08.12.2026 in beiden Apps entfernt (Entscheidung David, ersetzt „Pflege-App mit Vorlesen“ vom 24.11.2026): `src/vorlesen.js`, Texte und Plugin `@capacitor-community/text-to-speech` gelöscht; `test/test-ohne-vorlesen.js` prüft das. Für Apple 4.3(a) fällt damit ein Unterschied zu SoLo weg (`docs/STORE-PFLEGE.md`).

## Kinder unter 25 im Haushalt (Auftrag David 25.11.2026)
- Frage „Leben Kinder unter 25 Jahren in Ihrem Haushalt?“ direkt nach der Haushaltsfrage (`senKinder` in `varFragen`, `src/app.js`).
- Bei „Ja“: Zahl der Kinder unter 18, davon unter 6 und 14 bis 17, Kinder 18 bis 24 in Schule/Ausbildung/Studium, Sammelfrage
  „Trifft etwas davon auf die Kinder zu?“ (Unterhalt, Waisenrente, eigenes Einkommen; Betrag wird erst bei Haken gefragt).
  „Ein Kind unter 18“ bei der Behinderungsfrage nur mit Kindern unter 18. „Nein“ löscht alle Angaben zu Kindern.
- Die Regeln rechnen die Kinder wie in SoLo (richtige Beträge bei Wohngeld und Grundsicherung). Angezeigt wird dafür nur zusätzlich
  „Kindergeld für erwachsene Kinder mit Behinderung“ (`VAR_KARTEN_KINDER = ['kgBeh']`). Kindergeld, Kinderzuschlag, Bildung und Teilhabe und
  Unterhaltsvorschuss zeigt die Variante nicht, auch nicht die Hinweise dazu (`VAR_HINWEISE_AUS`). Stattdessen steht mit Kindern unter den Karten
  der Hinweis `sux.kinder.solo` („… nutzen Sie bitte die App SoLo“). Entscheidung David 25.11.2026: Fokus auf Rente und Pflege.
- Tests: `test/test-variante-pfad.js` (Fall „EM-Rente mit 2 Kindern“: Wohngeld gleich SoLo, etwa 660 €, keine Kinder-Karten, Hinweis auf SoLo), `test/e2e-variante-kinder.js` (Browser).

## Auftrag „alles auf grün“ (David 05.12.2026): Fragen, Karten, Sprachen, Schreiben

Grundlage: Verkaufsreife-Prüfung Pflege vom 05.12.2026 (Rechnen Funde 4 bis 7 und 9, Sprachen F1/F2, Recht R2/R5). SoLo bleibt unverändert.

| Punkt | Was die Variante jetzt tut | Wo |
|---|---|---|
| Frage „Wo lebt die Person mit Pflegegrad?“ | Nach dem Pflegegrad (nur mit Pflegegrad 1 bis 5): zu Hause oder dauerhaft im Pflegeheim. Im Heim: Pflegegeld und Verhinderungspflege „Voraussetzung nicht erfüllt“, Karte Hilfe zur Pflege mit dem Betrag der Pflegekasse an das Heim und dem Zuschlag; Grundsicherung und Wohngeld höchstens „möglich“, ohne Betrag | `varFragen` (`pflegeOrt`) in `src/app.js`; `pflege`, `pflegeplus`, `hilfeZurPflege`, `heimAnwenden` in `src/rules.js` |
| Frage „Ist die volle Erwerbsminderung auf Dauer festgestellt?“ | Nach „weniger als 3 Stunden“, nicht bei Werkstatt: Ja, Nein (auf Zeit), Weiß nicht. Auf Zeit: keine Grundsicherung bei Erwerbsminderung, dafür Hilfe zum Lebensunterhalt „möglich“ | `emDauer`; `grundsicherungAlter`, `hilfeLebensunterhalt` |
| Frage „Haben Sie beide das Rentenalter erreicht?“ | Beim Paar, wenn die älteste Person im Rentenalter ist: Ja, Nein, Weiß nicht. Eine Person jünger oder unbekannt: Grundsicherung im Alter höchstens „möglich“. Beide: keine Frage zur Erwerbsminderung mehr | `paarAlter`; `grundsicherungAlter`, `ggeldRechnung`, `erwerbsminderungsrente`, `varUnter67` |
| Jobcenter | Karte Grundsicherungsgeld bleibt weg. Ergeben die Regeln sie als „wahrscheinlich“ oder „möglich“, steht unter den Karten ein Hinweis auf das Jobcenter, ohne Betrag (der kurze Fragepfad fragt nicht nach Arbeit) | `varFilter`, `varJcHinweis`; Text `sux.jc.hinweis` |
| Kindergeld für erwachsene Kinder mit Behinderung | Karte auch ohne „Kinder unter 25“, sobald „Ja, ein Kind ab 18“ gewählt ist; der Hinweis zur Frage sagt, dass das Kind heute älter als 25 sein darf | `varKarten`; Text `sux.h.bhPerson` |
| Sprachen | Paschtu und Somali sind nicht in der Sprachwahl und nicht im Paket. Gespeicherte Wahl: Deutsch mit kurzem Hinweis. Die Variante hat damit 11 Sprachen (Deutsch und 10 weitere) | `VARIANTEN.pflege.sprachenAus` in `scripts/build.js`; `SPRACHEN_AUS` in `src/app.js` |
| „Mit Claude auswerten“ | In der Variante aus, auch wenn die Web-Version in Claude läuft; die Sätze dazu im Datenschutz-Hinweis sind ausgeblendet | `initClaude`, `varInit` |
| Widerspruch und Höherstufung (ohne Profi-Lizenz) | Widerspruch gegen den Pflegebescheid nur fristwahrend ohne Begründung; Höherstufung als reiner Antrag; die Abweichungen stehen in der Liste „Das sollte eine Beratung prüfen“ (kopieren, teilen, drucken). Kein errechneter Ziel-Pflegegrad im Schreiben und im Hinweis darunter | `pfPrivat`, `pfBerListe` in `erweiterungen/vorschau.js`; `beratungslistePflege` in `erweiterungen/widerspruch.js` |

- Neue Texte: `src/lang/sen-fragen/` (Deutsch und 10 Sprachen, Sie-Form bzw. höflich) und `src/lang/einfach/sen-fragen.json`. Für Paschtu und Somali gibt es dort bewusst keine Dateien.
- Die Übersetzungen sind nicht von Muttersprachlern geprüft (wie die übrigen Texte, Sprachen F4).
- Tests: `test/test-variante-gruen.js`, Rechtsmatrix `GR-*` in `test/rechtsmatrix/pflege.json` (Übersicht in `docs/rechtsmatrix/pflege.md`).
- Wieder mit Paschtu und Somali: `sprachenAus` leeren, `src/lang/senioren/` und `src/lang/sen-fragen/` für beide Sprachen ergänzen, `FALLBACK_DE` in `test/test-sprachen-zahlen.js` anpassen.
- Offen: Die Pflegegrad-Einschätzung selbst nennt weiter „käme Pflegegrad X in Frage“ (Frage P2 an den Anwalt). Die drei Zusatzfragen stehen seit Auftrag D (05.12.2026) auch im Formular „Alles auf einer Seite“ (`VAR_ZUSATZ`, `varFormFelder` in `src/app.js`).

## Auftrag D (05.12.2026): offene Funde der Verkaufsreife-Prüfung

| Punkt | Was die Variante jetzt tut | Wo |
|---|---|---|
| Formular „Alles auf einer Seite“ | Heim/zu Hause, Erwerbsminderung auf Dauer, Alter des Partners als Auswahlfelder direkt nach Pflegegrad, Erwerbsminderung, Geburtsjahr; gleiche Bedingungen wie im Fragepfad | `VAR_ZUSATZ`, `varFormFelder`, `varFormFuellen`, `varFormZeigen` |
| „Ihre Angaben“ (Kurzfassung) | Kurze Beschriftung, wo die Antwort allein nichts sagt („Geburtsjahr: 1950“, „Miete: 520 €“) | `ctx.kurzLabel` in `src/schritte.js`, Texte `sux.kl.*` in `src/lang/sen-fragen/` |
| Brief → Pflegekasse → Werte eingeben | „Schreiben vorbereiten“ und „Wo stehen die Bewertungen?“ zum Aufklappen, Zähler „0 von … eingetragen“ erst ab der ersten Eingabe: 186 statt 335 sichtbare Wörter | `pfWidKompakt`, `pfLeer`, `pfZaehlen` in `erweiterungen/vorschau.js` |
| SoLo-Datei (.solo) | Öffnet sauber; Angaben ohne Gegenstück (Arbeit, Ausbildung, Elterngeld, Schwangerschaft, Unterhaltsvorschuss, Haushaltsplan, „Ich ziehe aus“, Pfändung, Schulden-Liste) werden nicht übernommen, Hinweis `sux.imp.teile` | `varImport` |
| „Mit Claude auswerten“ | weiter aus; dauerhafter Test: „Claude“ in keiner Ansicht sichtbar | `test/test-verkaufsreife-d.js` |
| Nachgeprüft ohne Änderung | Pflegegeld im Heim (#290, jetzt auch im Formular), Jobcenter-Hinweis unter der Altersgrenze, Kindergeld für erwachsene Kinder mit Behinderung (§ 32 Abs. 4 Satz 1 Nr. 3 EStG), Vorlesen auf der Brief-Seite, Tippziele 48 px (CSS `src/variante/pflege.html`) | `test/test-variante-gruen.js`, `test/test-gruen-bedienung.js` |
