# Google Play: Formular „Datensicherheit“ – Beleg und Anleitung

Stand: 03.12.2026. Gilt für die App ab **Build 154** (Start-Version 1.11.0). Kurzfassung steht auch in `docs/STORE.md`, Abschnitt „Google Play: Datensicherheit“.
Diese Datei ist die ausführliche Unterlage: Was verarbeitet die Texterkennung (Google ML Kit)? Was kreuzt David an? Wie prüft David selbst am Handy nach?

## 1. Das Wichtigste in einem Satz

SoLo sendet ab Build 154 **keine Daten** an David oder an Google. Im Formular gilt deshalb: **„Erhebt Daten: Nein. Teilt Daten: Nein.“** –
aber erst umstellen, wenn **kein** Track mehr einen Build 153 oder älter anbietet (siehe Abschnitt 4).

## 2. Was ML Kit laut Google verarbeitet

SoLo nutzt auf Android die Texterkennung von Google ML Kit, **gebündelt** (`com.google.mlkit:text-recognition:16.0.1` in `app/android/app/build.gradle`):
Das Erkennungsmodell steckt in der App, es wird nichts nachgeladen. Das Foto wird **auf dem Handy** gelesen.

Google beschreibt auf der Seite „ML Kit – Android data disclosure“ (developers.google.com/ml-kit/android-data-disclosure, „Last updated 2026-07-15 UTC“,
abgerufen 03.12.2026), welche Daten die Bibliothek selbst an Google meldet:

| Google sagt (Zitat, englisch) | Bedeutung |
|---|---|
| „Device information (such as manufacturer, model, OS version and build)“, package name and app versions, device or other identifiers, performance metrics, API configuration, input/output size, feature version, event type, error codes | Technische Daten über Gerät und Nutzung der Texterkennung – **nicht** das Foto, **nicht** der erkannte Text |
| „Used for diagnostics and usage analytics.“ | Zweck: Diagnose und Nutzungsstatistik für Google |
| ML Kit „does not transfer this data to third-parties.“ | Keine Weitergabe an Dritte |
| „ML Kit encrypts the data in transit using HTTPS.“ | Verschlüsselte Übertragung |
| Gerätekennung „For bundled features“: nur Kennungen je Installation, die Nutzer oder Gerät nicht eindeutig erkennen | gilt für SoLo (gebündelt) |

Google sagt auf der Seite **nicht**, wie man das Melden abschaltet, und gibt **keine** fertigen Antworten für das Formular vor.

## 3. Was SoLo dagegen tut (Beleg im Code)

| Maßnahme | Wo | Prüfung |
|---|---|---|
| Der einzige Sendeweg der Bibliothek (Google Datatransport, Backend „cct“) ist aus der App entfernt: `TransportBackendDiscovery` mit `tools:node="remove"`. Ohne Backend verwirft Datatransport jedes Ereignis, bevor es gespeichert oder gesendet würde. | `app/android/app/src/main/AndroidManifest.xml` | `test/test-datatransport.js` (jede CI) |
| Fertige APK geprüft: kein `TransportBackendDiscovery`, kein Backend „cct“, Sicherung aus | `tools/apk-pruefen.sh` | CI-Schritt „Keine Diagnosedaten an Google (Datatransport ohne Backend)“ bei jedem Android-Bau |
| Keine Firebase-, Analyse- oder Werbe-Bibliothek; `google-services` nicht aktiv (keine `google-services.json`) | `app/android/app/build.gradle` | Durchsicht 02.12.2026 |
| Sicherung in der Cloud und Übertragung von Gerät zu Gerät aus | `android:allowBackup="false"`, `res/xml/data_extraction_rules.xml` | `test/test-store-start.js` |

**Noch offen:** ein Netzmitschnitt am echten Handy (Abschnitt 5). Er bestätigt den Befund zusätzlich. Er ist keine Pflicht, aber der sicherste Beleg.

## 4. Was David im Formular „Datensicherheit“ ankreuzt

Play Console → SoLo → **Richtlinien und Programme** → **App-Inhalte** → **Datensicherheit** → „Starten“ bzw. „Bearbeiten“.

| Frage im Formular | Antwort ab Build 154 | Begründung |
|---|---|---|
| Erhebt oder teilt deine App erforderliche Nutzerdatentypen? | **Nein** | Kein Datum verlässt das Gerät durch SoLo. Was Nutzer selbst teilen (PDF, SoLo-Datei, QR-Code über den Teilen-Dialog), gilt nach der Play-Hilfe nicht als Erhebung. Quelle: Play Console-Hilfe „Provide information for Google Play's Data safety section“, support.google.com/googleplay/android-developer/answer/10787469 (abgerufen 21.11.2026). |
| (Folgefragen zu Datentypen) | entfallen | – |
| Werden alle Nutzerdaten bei der Übertragung verschlüsselt? | entfällt bzw. „Es werden keine Daten übertragen“ | – |
| Können Nutzer das Löschen ihrer Daten beantragen? | entfällt bei „Nein“; sonst: Angaben löschen in der App bzw. Deinstallation | – |

**Wann umstellen?** Solange in irgendeinem Track (intern, geschlossen, offen, Produktion) noch Build **153 oder älter** angeboten wird, gilt die alte
Angabe weiter: „Erhebt: Ja. Teilt: Nein.“ → „App-Informationen und Leistung: Diagnose“ und „Geräte- oder andere IDs“, Zweck „Analyse“.
Erst wenn **alle** Tracks Build 154 oder neuer haben, auf „Nein“ umstellen und speichern.

Wer ganz vorsichtig sein will: erst den Netzmitschnitt (Abschnitt 5) machen, dann umstellen.

## 5. Netzmitschnitt am Handy (für David, ohne Technikwissen)

Ziel: zeigen, dass SoLo beim Scannen eines Briefs **keine Verbindung ins Internet** aufbaut.
Werkzeug: die kostenlose App **PCAPdroid** (Google Play, quelloffen). Sie braucht keinen Root-Zugang; sie zeichnet die Verbindungen einer gewählten App auf.

| Schritt | Was du tust | Was du siehst |
|---|---|---|
| 1 | SoLo (Build 154 oder neuer, z. B. aus dem internen Test) installieren und einmal öffnen. | – |
| 2 | Im Play Store **PCAPdroid** installieren und öffnen. | Startbildschirm mit großem „Start“-Knopf |
| 3 | Oben bei „Ziel-Apps“ bzw. „Target apps“ **SoLo** auswählen (nur diese App aufzeichnen). | SoLo steht als Ziel da |
| 4 | **Start** tippen. Android fragt nach einer „VPN-Verbindung“: **OK**. (Es ist kein echtes VPN; die Daten bleiben auf dem Handy.) | Schlüssel-Symbol oben in der Leiste |
| 5 | SoLo öffnen → „Ich habe einen Brief bekommen“ → einen Brief **scannen** (Foto). Danach ein PDF wählen. Dann einen Leistungs-Check mit Postleitzahl machen. Etwa 5 Minuten lang alles normal benutzen. **Keine Links antippen** (die öffnen den Browser, das ist eine andere App). | – |
| 6 | Zurück zu PCAPdroid → **Stopp**. | – |
| 7 | Reiter **„Verbindungen“** bzw. „Connections“ ansehen. | **Erwartet: leer** – keine Zeile für SoLo |
| 8 | Bildschirmfoto der leeren Liste machen und mit Datum aufheben (Beleg). | – |

**Wenn doch Zeilen erscheinen:** Bildschirmfoto machen, Adresse notieren (Spalte „Ziel“ bzw. „Destination“) und an Claude geben. Adressen wie
`firebaselogging…googleapis.com` oder `play.googleapis.com/log` wären Diagnosedaten von Google – dann **nicht** auf „Nein“ umstellen.

Danach PCAPdroid wieder deinstallieren (wird nicht mehr gebraucht).

## 6. Apple (zum Vergleich)

iPhone: Texterkennung mit Apple Vision auf dem Gerät, keine Bibliothek von Google. Angabe in App Store Connect: „Keine Daten erfasst“
(`docs/APPLE-REVIEW-ANTWORT.md`, `app/ios/App/App/PrivacyInfo.xcprivacy`: kein Tracking, keine erhobenen Daten).
