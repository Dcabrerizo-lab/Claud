# Veröffentlichung: Checkliste

Reihenfolge so, wie Profis es machen: erst geschlossen testen, dann schrittweise öffentlich.

## 0. Einmalig vorbereiten

- [ ] **App-ID festlegen.** Sie kann nach der ersten Veröffentlichung nicht mehr geändert werden. Derzeit `com.Sozialleistungslotse` (so in der Play Console angelegt; der interne Java-Namespace bleibt `de.sozialleistungslotse.app`, das ist erlaubt). Falls du eine eigene Domain hast, eher `de.<deine-domain>.sozialleistungslotse`. Ändern in `app/capacitor.config.json`, `app/android/app/build.gradle` (`namespace`, `applicationId`, Java-Paket `de/sozialleistungslotse/app`) und in Xcode (Bundle Identifier).
- [ ] **Impressum prüfen.** Die App und `datenschutz.html` zeigen Name und Privatanschrift. Für Apps mit Impressumspflicht ist eine ladungsfähige Anschrift nötig. Wer die Privatadresse nicht zeigen will, nutzt eine Geschäfts- oder Impressumsadresse (Dienstleister).
- [ ] **Datenschutz-URL online.** Den Branch in `main` zusammenführen. GitHub Pages veröffentlicht dann `https://dcabrerizo-lab.github.io/Claud/datenschutz.html` (Einstellungen → Pages → Quelle: `main`, Ordner `/`). Im Browser prüfen, ob die Seite erreichbar ist.
- [ ] **Konten anlegen:** Google Play Console (einmalig 25 US-$, Identitätsprüfung dauert einige Tage), Apple Developer Program (99 US-$ pro Jahr).

## 1. Android: Signierschlüssel (einmalig)

Google empfiehlt **Play App Signing**: Google verwahrt den eigentlichen App-Schlüssel, du hast nur einen *Upload-Schlüssel*. Geht er verloren, kann Google ihn ersetzen.

```bash
keytool -genkeypair -v -keystore upload.jks -alias upload -keyalg RSA -keysize 4096 -validity 10000
base64 -w0 upload.jks > upload.jks.b64     # macOS: base64 -i upload.jks -o upload.jks.b64
```

- [ ] `upload.jks` und die Passwörter **sicher aufbewahren** (Passwortmanager plus Kopie offline). Niemals ins Repo, `.gitignore` schließt `*.jks` aus.
- [ ] In GitHub unter Settings → Secrets and variables → Actions vier Secrets anlegen:
  `ANDROID_KEYSTORE_BASE64` (Inhalt von `upload.jks.b64`), `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` (`upload`), `ANDROID_KEY_PASSWORD`

## 2. Version erhöhen und Release bauen

1. In `package.json` die `version` erhöhen (z. B. `1.0.0` → `1.0.1`). Das ist der sichtbare `versionName`.
2. Committen, nach `main` zusammenführen und einen Tag setzen: `git tag v1.0.1 && git push origin v1.0.1`
3. Die CI baut alles, testet alles und erzeugt bei vorhandenen Secrets das signierte **App-Bundle (AAB)** als Artefakt `android-release-aab`. Die `versionCode` ist die CI-Laufnummer und steigt damit automatisch.

## 3. Android testen und veröffentlichen

- [ ] Debug-APK aus der CI (Artefakt `android-debug-apk`) auf mindestens **zwei echten Geräten** installieren, eins davon älter (Android 8–10):
  - App startet ohne weißen Bildschirm
  - Beispiel laden, Felder ändern, App schließen und wieder öffnen: Angaben sind noch da
  - „Formular fotografieren“: Kamera öffnet, Felder werden erkannt
  - Antragsmappe → „Als PDF teilen“: PDF öffnet sich, Umlaute stimmen, Drucken und E-Mail funktionieren
  - Zurück-Taste: schließt Mappe und Impressum, beendet am Ende die App
  - Arabisch: Schreibrichtung rechts nach links
- [ ] Play Console: App anlegen, Store-Eintrag aus `docs/STORE.md`, Datensicherheit, Inhaltsbewertung, Zielgruppe ausfüllen
- [ ] AAB in **Interner Test** hochladen (bis 100 Tester, sofort verfügbar)
- [ ] **Geschlossener Test:** Neue private Entwicklerkonten müssen vor der Produktion mindestens **12 Tester über 14 Tage** im geschlossenen Test haben. Gute Tester sind Menschen aus Sozialberatung, Familie und Bekanntenkreis.
- [ ] Danach Produktion mit **gestaffeltem Rollout** (z. B. 20 % → 50 % → 100 %)

## 4. iOS (braucht einen Mac mit Xcode)

```bash
npm ci && (cd app && npm ci) && npm run build:app:start   # Store-Fassung ab 1.11.0 (UMFANG=start, docs/UMFANG-START.md); volle Fassung: npm run build:app
cd app && npx cap open ios
```

- [ ] In Xcode: Target *App* → Signing & Capabilities → Team wählen, Bundle Identifier prüfen
- [ ] Version: *General* → Version (`1.0.1`) und Build (fortlaufend)
- [ ] Auf einem echten iPhone testen (dieselbe Liste wie bei Android, zusätzlich: Teilen-Dialog, Kamera-Erlaubnis-Text)
- [ ] Product → Archive → Distribute App → App Store Connect
- [ ] App Store Connect: Store-Eintrag, App-Datenschutz, Review-Hinweis aus `docs/STORE.md`
- [ ] **TestFlight** mit externen Testern (kurze Beta-Prüfung durch Apple), danach zur Prüfung einreichen

Später automatisierbar mit fastlane und App-Store-Connect-API-Schlüssel in der CI. Das lohnt sich ab regelmäßigen Releases.

## 5. Vor jedem Release

- [ ] `npm test`, `npm run test:e2e`, `npm run test:app` grün (macht die CI)
- [ ] `npm run test:mutation` grün: Die Tests finden jeden absichtlich eingebauten Rechenfehler
- [ ] Prüfliste vom Gesetz her (`docs/PRUEFLISTE.md`) durchgesehen; bei neuen Regeln oder zum 1. Januar ergänzt. `npm test` scheitert, wenn eine Karte keinen Abschnitt hat, eine Regel ohne Test ist oder ein ✗ drinsteht
- [ ] Rechtsstand prüfen: Regelsätze, Wohngeld, Kindergeld zum 1. Januar, siehe `docs/QUELLEN.md` und `src/rules.js` (`stand`)
- [ ] **Daten aktualisieren (mindestens jährlich):** Auf dem eigenen Rechner `python3 tools/quellen-abrufen.py` starten (höflich, mit Pausen; Seiten, die Abrufe ablehnen, werden übersprungen, nicht umgangen). Danach `npm run build:data`. Bricht das Skript ab, hat sich eine Quelle geändert, etwa eine Behörde, die umgezogen ist, oder neue Mietenstufen. Dann prüfen, anpassen und `npm test` laufen lassen.
- [ ] Datenschutzerklärung passt noch zu dem, was die App tut
- [ ] Übersetzungen neuer Texte von Muttersprachlern gegenlesen lassen

## Bekannte offene Punkte

- **Echte Geräte:** Kamera, Texterkennung, PDF-Teilen und Speichern sind im Browser mit nachgeahmten Plugins getestet, nicht auf echten Geräten. Dass Android und iOS kompilieren, prüft die CI. Der iOS-Build läuft nur für Version-Tags und auf Knopfdruck (Actions → CI → Run workflow) auf einem Intel-Mac-Runner, weil die arm64-Runner oft ausgelastet sind.
- **Behörden außerhalb Bayerns:** PLZ, Mietenstufe und zuständige Stelle mit Anschrift gibt es nur für Bayern. In anderen Ländern nennt die App das Bundesland und die Art der Stelle.
- **Familienkasse in der nördlichen Oberpfalz** (Amberg, Weiden, Amberg-Sulzbach, Cham, Neustadt a. d. Waldnaab, Schwandorf, Tirschenreuth): Das BayernPortal nennt dort Nord **und** Süd. Die App nennt deshalb beide Familienkassen mit Postanschrift und die kostenlose Servicenummer der Familienkassen (0800 4 5555 30). Im Anschreiben steht allgemein „Familienkasse der Bundesagentur für Arbeit“. Auch die Seiten der Standorte Schwandorf und Regensburg nennen keinen Zuständigkeitsbereich.
- **Ohne Anschrift, weil sie vom Einzelfall abhängt:** Pflegekasse und Krankenkasse (die eigene Kasse), Deutsche Rentenversicherung (der eigene Rentenversicherungsträger), Agentur für Arbeit (Arbeitslosengeld, noch ohne Verzeichnis), Finanzamt (Pauschbetrag in der Steuererklärung), Studierendenwerk (BAföG im Studium), Agentur für Arbeit (Berufsausbildungsbeihilfe), Wohnberechtigungsschein (in Bayern teils Gemeinde, teils Landratsamt).
- **Übersetzungen** sind maschinell und sollten von Muttersprachlern geprüft werden.
- **Fachliche Prüfung:** 10–20 echte Fälle mit einer Sozialberatung durchgehen. Vier simulierte Nutzertests (IQ 70 bis 135, verschiedene Lebenslagen) sind eingearbeitet, die Fälle stehen als Tests in `test/test-faelle.js`.
- **Prüfung der Rechnung:** `test/referenz.js` rechnet Grundsicherungsgeld, Grundsicherung im Alter/bei Erwerbsminderung (mit Werkstattlohn und Wohnform), Wohngeld und Kinderzuschlag unabhängig von der App nach dem Gesetz. `test/test-raster.js` vergleicht über rund 137.000 Haushalte, davon ein vollständiges Raster für Werkstatt-Beschäftigte, und prüft Eigenschaften wie „mehr Einkommen verbessert nie die Grundsicherung“. Absichtlich eingebaute Rechenfehler werden erkannt (Mutationstest). Das sichert ab, dass die App ihre Regeln richtig rechnet. Ob die Regeln selbst vollständig sind, muss weiter eine Fachstelle prüfen.
- **Gesetzestexte nicht automatisch abrufbar:** gesetze-im-internet.de und buzer.de lehnen automatische Abrufe ab. Die Werte für Werkstatt-Beschäftigte stammen deshalb aus der Kenntnis der Vorschriften und sind im Code mit Paragraph belegt: § 82 Abs. 2 Nr. 5 und Abs. 3 SGB XII (Werkstattlohn, Arbeitsförderungsgeld 52 €, Freibetrag bei Lohn), § 42a (Eltern, Wohnheim), § 30 Abs. 1 (Merkzeichen G), Regelbedarfsstufen 1 und 2. Bitte von einer Fachstelle gegenlesen lassen. Bewusst ohne feste Zahl: der Mehrbedarf für das Mittagessen in der Werkstatt (§ 42b Abs. 2), die Wohnkosten bei den Eltern ohne Mietvertrag und im Wohnheim. Dort zeigt die App „mindestens“ bzw. „möglich“.
- **Einfache Version (Leichte Sprache):** Die Texte sind nach den Regeln der Leichten Sprache geschrieben, aber nicht von einer Prüfgruppe mit Lernschwierigkeiten geprüft. Das sollte vor der Veröffentlichung passieren (z. B. über ein Büro für Leichte Sprache oder eine Werkstatt).
- **Geschätzte Beträge** (Grundsicherung, Kinderzuschlag, Wohngeld, Arbeitslosengeld, Krankengeld) sind bewusst grob. Das Netto wird für ALG I und Krankengeld mit 60–72 % des Bruttos angenommen.
- **Wohngeld-Reform 1.1.2027:** Sobald sie beschlossen ist, Tabellen in `src/rules.js` aktualisieren. Die Tests in `test/test.js` rechnen die Grenzen unabhängig nach.
