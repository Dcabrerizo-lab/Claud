# Google Play: Formular „Datensicherheit“ – Beleg und Anleitung

Stand: 03.12.2026. Gilt für die App ab **Build 154** (Start-Version 1.11.0). Kurzfassung steht auch in `docs/STORE.md`, Abschnitt „Google Play: Datensicherheit“.
Diese Datei ist die ausführliche Unterlage: Was verarbeitet die Texterkennung (Google ML Kit)? Was kreuzt David an? Wie prüft David selbst am Handy nach?

## 1. Das Wichtigste in einem Satz

SoLo sendet ab Build 154 **keine Daten** an David oder an Google. Im Formular gilt deshalb: **„Erhebt Daten: Nein. Teilt Daten: Nein.“** –
aber erst umstellen, wenn **kein** Track mehr einen Build 153 oder älter anbietet (siehe Abschnitt 4).

> **Stand 03.12.2026:** Der automatische Netzmitschnitt (Abschnitt 7) hatte eine Verbindung der App gefunden: Die eingebaute
> WebView fragte bei Formularen `content-autofill.googleapis.com` ab (Issue #256). Abhilfe in der App (WebView-Netzsperre, Abschnitt 7);
> Mitschnitt danach **grün** (Lauf 47182100355, Testlauf auf Branch `claude/pr-netz`). Gilt, sobald diese Änderung in main und im Build 154 ist.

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

**Automatischer Beleg:** Netzmitschnitt der echten App im Emulator bei jedem Lauf der schweren Tests (Abschnitt 7).
Ist er grün, ersetzt er den Handtest am echten Handy (Abschnitt 5); der bleibt als zusätzlicher Beleg möglich.
Stand 03.12.2026: **grün** nach Abhilfe gegen die Autofill-Abfrage der WebView (Lauf 47182100355, Abschnitt 7).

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

## 7. Automatischer Netzmitschnitt (Emulator, ersetzt den Handtest)

Seit 03.12.2026 läuft bei jedem Lauf der **Schweren Tests** (`.github/workflows/schwer.yml`: sonntags, vor Releases, von Hand)
im Job „Android-Emulator API 35“ ein Netzmitschnitt der echten Debug-APK. Nur dieser Teil: Actions → Schwere Tests → Run workflow → Haken „nur_netz“.

**Was passiert** (`tools/netz-mitschnitt.sh`, Bedienung `tools/netz-bedienung.js`, Auswertung `tools/netz-auswertung.js`):

| Schritt | Was |
|---|---|
| Aufzeichnung | Der Emulator schreibt allen Netzverkehr des Geräts mit (Option `-tcpdump`, Datei `netz-mitschnitt.pcap`). WLAN ist dabei aus, damit alles über die aufgezeichnete Mobilfunk-Schnittstelle läuft. |
| Zuordnung zur App | Kernel-Zähler nur für die UID von SoLo (iptables), Kontrollregel für root (2 Pings müssen gezählt werden), offene Verbindungen der App alle 0,3 s, Android-Datenzählung je App (dieselbe wie „Datennutzung“ in den Einstellungen). |
| Bedienung (fest) | Start, Leistungs-Check mit Postleitzahl, Brief prüfen mit Text, Brief als eingescanntes PDF (Foto-Attrappe), Texterkennung ML Kit direkt (muss Text erkennen), Pflege-Einschätzung bis zum Ergebnis, Fristen, Einstellungen (Sprache, Einfache Sprache, Schrift, Thema, Erinnerung). Danach 45 s Ruhe, alle geplanten Hintergrund-Aufgaben der App sofort ausführen, zweiter Kaltstart. |
| Entscheidung | **Befund** = irgendein Zähler der App über 0 → Job rot, Issue mit Label `pruefung-netz`. **Unvollständig** = ein Beleg fehlt (z. B. Kontrollregel zählt nicht, Mitschnitt leer, ML Kit nicht ausgelöst) → Job rot. Sonst **OK**. |

**So liest man das Ergebnis:** Im Lauf unter „Summary“ steht der Bericht; Rohdaten im Artefakt `netz-mitschnitt` (pcap mit Wireshark lesbar, Bericht `netz/bericht.md`, Bildschirmfotos).

| Zeile im Bericht | Erwartet | Bedeutung |
|---|---|---|
| Kernel-Zähler | 0 Pakete | Kein einziges Paket von SoLo hat das Gerät verlassen. |
| Kontrolle der Zählregeln | > 0 | Beweist, dass die Zählung funktioniert (sonst wäre „0“ wertlos). |
| Android-Datenzählung | 0 Bytes | Zweite, unabhängige Zählung von Android selbst. |
| Sockets der App nach außen | keine | Keine offene Verbindung zu einer Adresse im Internet. |
| Datatransport verworfen | ≥ 1 Mal | Logcat der App: ML Kit wollte Diagnose melden, das Ereignis wurde verworfen, weil der Sendeweg „cct“ entfernt ist (Abschnitt 3). |
| Alle Ziele im Mitschnitt | beliebig | Verkehr des **Systems** (Netzprüfung `connectivitycheck.gstatic.com`, Google Play-Dienste, Uhrzeit). Er läuft unter anderen UIDs; hätte SoLo ihn ausgelöst, stünden die Zähler oben nicht bei 0. Ziele der Firebase-Diagnose sind markiert (Hinweis): Andere Apps im Emulator-Abbild nutzen Firebase selbst. |

**Grenze:** Emulator (Android 15, Abbild „google_apis“), Debug-APK: gleicher Quelltext, gleiche Bibliotheken und gleiches Manifest wie die Store-Version; die Store-Version ist zusätzlich verkleinert (minify) und hat eine andere Paket-Kennung (ohne „.test“).
Eine Verbindung, die nur in der Release-Version oder nur auf bestimmten Handys entstünde, sähe der Emulator nicht; dafür bleibt Abschnitt 5.

**Ergebnis erster Lauf (03.12.2026, Lauf 47159635851): BEFUND** (Issue #256, Label `pruefung-netz`).

| Beleg | Wert |
|---|---|
| Verbindung der App | `content-autofill.googleapis.com` (172.217.118.4:443, TLS), erste Abfrage ca. 8 s nach dem Start (Leistungs-Check mit Formularfeldern), Verbindung danach offen |
| Kernel-Zähler / Android-Datenzählung der App | 42 Pakete (11.763 Bytes) / 30.074 Bytes |
| ML Kit / Datatransport | Texterkennung lief, 6 Diagnose-Ereignisse in der App **verworfen**, keine Firebase-Verbindung der App: Abschnitt 3 wirkt |
| Kontrolle | Zählregeln zählen (Kontroll-Ping 26 Pakete), WLAN aus, Mitschnitt mit 89.834 Paketen |
| Zweiter Lauf (47173461669) | gleiches Bild: 1 Verbindung zu `content-autofill.googleapis.com` (8.148 Bytes Nutzdaten vom Gerät). Umgebung: Autofill-Dienst „Autofill mit Google“ (`com.google.android.gms/.autofill.service.AutofillService`, wie auf vielen Handys voreingestellt), WebView 124.0.6367.219 |

**Was das ist:** Die WebView von Android (Chromium) läuft im Prozess von SoLo. Sie fragt zu Formularfeldern bei Google
„Autofill-Vorhersagen“ ab (welche Art Feld ist das). Die Abfrage ist verschlüsselt: Was genau gesendet wird (nur Merkmale
des Formulars oder mehr), ist aus dem Mitschnitt **nicht** belegbar.
Eine Quelle von Google, die das für WebView beschreibt oder ein Abschalten anbietet, wurde nicht gefunden (Suche 03.12.2026).
Dasselbe Verhalten melden andere Entwickler auch bei abgeschaltetem Autofill-Dienst (forum.ionicframework.com, Thema 232382, abgerufen 03.12.2026).

**Abhilfe (03.12.2026, `app/android/app/src/main/java/de/sozialleistungslotse/app/MainActivity.java`, Branch `claude/pr-netz`, PR #258):**

| Schritt | Was | Ergebnis im Mitschnitt |
|---|---|---|
| 1 | WebView, Nachfahren und Fensterwurzel vom Android-Autofill ausgenommen (`setImportantForAutofill(IMPORTANT_FOR_AUTOFILL_NO_EXCLUDE_DESCENDANTS)`, ab Android 8), dazu `setSaveFormData(false)`. Nur in SoLo, Autofill des Handys bleibt sonst unverändert. | **reicht nicht** (Lauf 47176659015): weiter Abfrage an `content-autofill.googleapis.com`. Chromium fragt den Server unabhängig vom Android-Autofill ab; einen Schalter dafür bieten `WebSettings` und androidx.webkit nicht. |
| 2 | Netzsperre nur für die WebViews von SoLo: androidx.webkit `ProxyController` leitet ihren Netzverkehr an einen Proxy auf dem Gerät, den es nicht gibt (127.0.0.1, Port 9), ohne direkten Ausweichweg. Die App-Seiten kommen aus dem Paket (`https://localhost`, vor dem Netz abgefangen), `localhost` ist ausgenommen. Native Teile (ML Kit, gebündelt) sind nicht betroffen. | **grün** (Lauf 47182100355, 03.12.2026): Kernel-Zähler der App 0 Pakete, Android-Datenzählung 0 Bytes, keine Sockets nach außen, kein `content-autofill` im Mitschnitt; Bedienablauf ohne Fehler (Leistungs-Check, Brief mit Text und Scan, ML Kit, Pflege, Fristen, Einstellungen). |

Kein `autocomplete="off"` im Web-Teil: Es ändert an der Server-Abfrage von Chromium nichts und ist mit der Netzsperre überflüssig.

**Grenze der Abhilfe:** Die Netzsperre braucht eine WebView mit „Proxy-Override“ (ab WebView 72, auf aktuellen Handys vorhanden).
Fehlt das, startet SoLo trotzdem, dann wirkt nur Schritt 1. Der Mitschnitt lief mit WebView 124 und „Autofill mit Google“ als Autofill-Dienst.
Links nach außen öffnen weiter den Browser (andere App), das ist von der Sperre nicht betroffen.
