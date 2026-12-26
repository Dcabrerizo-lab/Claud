# Google Play: Formular „Datensicherheit“ – Beleg und Anleitung

Stand: 03.12.2026. Gilt für die App ab **Build 155** (Start-Version 1.11.1, gebaut 08.12.2026; nächster Build 156). Kurzfassung steht auch in `docs/STORE.md`, Abschnitt „Google Play: Datensicherheit“.
Diese Datei ist die ausführliche Unterlage: Was verarbeitet die Texterkennung (Google ML Kit)? Was kreuzt David an? Wie prüft David selbst am Handy nach?

## 1. Das Wichtigste in einem Satz

SoLo ist ab Build 155 so gebaut, dass es **keine Daten** an David oder an Google sendet (gemessen bisher nur im Emulator, siehe Kasten unten). Im Formular gilt dann: **„Erhebt Daten: Nein. Teilt Daten: Nein.“** –
aber erst umstellen, wenn **kein** Track mehr einen Build 153 oder älter anbietet (siehe Abschnitt 4).

> **Stand 03.12.2026:** Der automatische Netzmitschnitt (Abschnitt 7) hatte eine Verbindung der App gefunden: Die eingebaute
> WebView fragte bei Formularen `content-autofill.googleapis.com` ab (Issue #256). Abhilfe in der App (WebView-Netzsperre, Abschnitt 7);
> Mitschnitt danach **grün** (Lauf 47182100355, Testlauf auf Branch `claude/pr-netz`). Die Änderung ist in main und damit im Build 155 (gebaut 08.12.2026 vom Stand auf main).
> **Gemessen ist nur:** Emulator (Android 15), Test-Version der App (Debug), WebView 124. Die Store-Version (Build 155) auf einem echten Handy ist **noch nicht gemessen**.
> Darum vor dem Umstellen des Formulars einmal den Handtest aus Abschnitt 5 mit Build 155 (oder neuer) machen.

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
Er ist der laufende Beleg, ersetzt den Handtest am echten Handy (Abschnitt 5) aber **nicht ganz**: Store-Version, echtes Handy und neuere WebView misst er nicht (Grenze in Abschnitt 7).
Den Handtest darum einmal mit Build 155 (oder neuer) machen, bevor das Formular umgestellt wird.
Stand 03.12.2026: **grün** nach Abhilfe gegen die Autofill-Abfrage der WebView (Lauf 47182100355, Abschnitt 7).

## 4. Was David im Formular „Datensicherheit“ ankreuzt

Play Console → SoLo → **Richtlinien und Programme** → **App-Inhalte** → **Datensicherheit** → „Starten“ bzw. „Bearbeiten“.

| Frage im Formular | Antwort ab Build 155 | Begründung |
|---|---|---|
| Erhebt oder teilt deine App erforderliche Nutzerdatentypen? | **Nein** | Kein Datum verlässt das Gerät durch SoLo. Was Nutzer selbst teilen (PDF, SoLo-Datei, QR-Code über den Teilen-Dialog), gilt nach der Play-Hilfe nicht als Erhebung. Quelle: Play Console-Hilfe „Provide information for Google Play's Data safety section“, support.google.com/googleplay/android-developer/answer/10787469 (abgerufen 21.11.2026). |
| Abruf leerer Formulare beim Amt (seit 25.12.2026, noch in keinem Paket) | ändert die Antwort voraussichtlich **nicht** | SoLo ruft nach Hinweis und Tippen ein leeres PDF von der Seite der Behörde ab (`VordruckPlugin`). Die Anfrage enthält keine Angaben der Person und keine Gerätekennung; die Behörde sieht wie bei jedem Seitenaufruf die IP-Adresse. SoLo selbst erhält und speichert sie nicht. Ob Google das genauso sieht, vor dem nächsten Paket in der Play-Hilfe (answer/10787469) nachlesen; offen in `docs/PRUEFUNG-ANWALT.md`, E24. |
| (Folgefragen zu Datentypen) | entfallen | – |
| Werden alle Nutzerdaten bei der Übertragung verschlüsselt? | entfällt bzw. „Es werden keine Daten übertragen“ | – |
| Können Nutzer das Löschen ihrer Daten beantragen? | entfällt bei „Nein“; sonst: Angaben löschen in der App bzw. Deinstallation | – |

**Wann umstellen?** Solange in irgendeinem Track (intern, geschlossen, offen, Produktion) noch Build **153 oder älter** angeboten wird, gilt die alte
Angabe weiter: „Erhebt: Ja. Teilt: Nein.“ → „App-Informationen und Leistung: Diagnose“ und „Geräte- oder andere IDs“, Zweck „Analyse“.
Erst wenn **alle** Tracks Build 155 oder neuer haben, auf „Nein“ umstellen und speichern.

**Vorher:** den Netzmitschnitt am Handy (Abschnitt 5) einmal mit Build 155 (oder neuer) machen, dann umstellen. Grund: Der automatische Mitschnitt (Abschnitt 7) misst nur den Emulator und die Test-Version.
David ist für die Angabe allein verantwortlich; sie muss jederzeit stimmen (Play Console-Hilfe, answer/10787469, abgerufen 03.12.2026).

## 5. Netzmitschnitt am Handy (für David, ohne Technikwissen)

Ziel: zeigen, dass SoLo beim Scannen eines Briefs **keine Verbindung ins Internet** aufbaut.
Werkzeug: die kostenlose App **PCAPdroid** (Google Play, quelloffen). Sie braucht keinen Root-Zugang; sie zeichnet die Verbindungen einer gewählten App auf.

| Schritt | Was du tust | Was du siehst |
|---|---|---|
| 1 | SoLo (Build 155 oder neuer, z. B. aus dem internen Test) installieren und einmal öffnen. | – |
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

## 7. Automatischer Netzmitschnitt (Emulator, ergänzt den Handtest)

Seit 03.12.2026 läuft bei jedem Lauf der **Schweren Tests** (`.github/workflows/schwer.yml`: sonntags, vor Releases, von Hand)
im Job „Android-Emulator API 35“ ein Netzmitschnitt der echten Debug-APK. Nur dieser Teil: Actions → Schwere Tests → Run workflow → Haken „nur_netz“.

**Was passiert** (`tools/netz-mitschnitt.sh`, Bedienung `tools/netz-bedienung.js`, Auswertung `tools/netz-auswertung.js`):

| Schritt | Was |
|---|---|
| Aufzeichnung | Der Emulator schreibt allen Netzverkehr des Geräts mit (Option `-tcpdump`, Datei `netz-mitschnitt.pcap`). WLAN ist dabei aus, damit alles über die aufgezeichnete Mobilfunk-Schnittstelle läuft. |
| Zuordnung zur App | Kernel-Zähler nur für die UID von SoLo (iptables), Kontrollregel für root (2 Pings müssen gezählt werden), offene Verbindungen der App alle 0,3 s, Android-Datenzählung je App (dieselbe wie „Datennutzung“ in den Einstellungen). |
| Bedienung (fest) | Start, Leistungs-Check mit Postleitzahl, Brief prüfen mit Text, Brief als eingescanntes PDF (Foto-Attrappe), Texterkennung ML Kit direkt (muss Text erkennen), Pflege-Einschätzung bis zum Ergebnis, Fristen, Einstellungen (Sprache, Einfache Sprache, Schrift, Thema, Erinnerung). Danach 45 s Ruhe, alle geplanten Hintergrund-Aufgaben der App sofort ausführen, zweiter Kaltstart. |
| Entscheidung | **Befund** = irgendein Zähler der App über 0 → Job rot, Issue mit Label `pruefung-netz`. Ausnahmen (nur Hinweis): Schriftdaten, die die Google Play-Dienste laden und SoLo zurechnen (Issue #275, fünf Bedingungen, siehe „Grenze der Abhilfe“, Zeile „Emoji-Schrift“), und die IPv6-Prüfung der WebView (UDP ohne Paket, Zeile „IPv6-Prüfung der WebView“). **Unvollständig** = ein Beleg fehlt (z. B. Kontrollregel zählt nicht, Mitschnitt leer, ML Kit nicht ausgelöst) → Job rot. Sonst **OK**. |

**So liest man das Ergebnis:** Im Lauf unter „Summary“ steht der Bericht; Rohdaten im Artefakt `netz-mitschnitt` (pcap mit Wireshark lesbar, Bericht `netz/bericht.md`, Bildschirmfotos).

| Zeile im Bericht | Erwartet | Bedeutung |
|---|---|---|
| Kernel-Zähler | 0 Pakete | Kein einziges Paket von SoLo hat das Gerät verlassen. |
| Kontrolle der Zählregeln | > 0 | Beweist, dass die Zählung funktioniert (sonst wäre „0“ wertlos). |
| Android-Datenzählung | 0 Bytes (oder nur Schriftdaten der Play-Dienste mit Hinweis im Bericht, Issue #275) | Zweite, unabhängige Zählung von Android selbst. |
| Sockets der App nach außen | keine (oder nur die IPv6-Prüfung der WebView: UDP, kein Paket, mit Hinweis) | Keine offene Verbindung zu einer Adresse im Internet. |
| Datatransport verworfen | ≥ 1 Mal | Logcat der App: ML Kit wollte Diagnose melden, das Ereignis wurde verworfen, weil der Sendeweg „cct“ entfernt ist (Abschnitt 3). |
| Alle Ziele im Mitschnitt | beliebig | Verkehr des **Systems** (Netzprüfung `connectivitycheck.gstatic.com`, Google Play-Dienste, Uhrzeit). Er läuft unter anderen UIDs; hätte SoLo ihn ausgelöst, stünden die Zähler oben nicht bei 0. Ziele der Firebase-Diagnose sind markiert (Hinweis): Andere Apps im Emulator-Abbild nutzen Firebase selbst. |

**Abruf leerer Formulare (25.12.2026):** Die feste Bedienung öffnet „Formulare vom Amt holen“ nicht. Die Zähler müssen darum weiter 0 sein; das belegt zugleich, dass SoLo von selbst nichts holt.

**Grenze:** Emulator (Android 15, Abbild „google_apis“), Debug-APK: gleicher Quelltext, gleiche Bibliotheken und gleiches Manifest wie die Store-Version; die Store-Version ist zusätzlich verkleinert (minify) und hat eine andere Paket-Kennung (ohne „.test“).
Eine Verbindung, die nur in der Release-Version, nur auf bestimmten Handys (andere WebView-Version, WebView oder Autofill-Dienst des Herstellers) entstünde, sähe der Emulator nicht; dafür bleibt Abschnitt 5.
Gemessen ist nur WebView 124; aktuelle Handys haben eine neuere WebView. Ob die Netzsperre dort genauso wirkt, ist **möglich**, aber nicht gemessen.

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
Dasselbe Verhalten melden andere Entwickler auch bei abgeschaltetem Autofill-Dienst (forum.ionicframework.com, Thema 232382, abgerufen 03.12.2026; keine amtliche Quelle, nur Hinweis).

**Abhilfe (03.12.2026, `app/android/app/src/main/java/de/sozialleistungslotse/app/MainActivity.java`, Branch `claude/pr-netz`, PR #258):**

| Schritt | Was | Ergebnis im Mitschnitt |
|---|---|---|
| 1 | WebView, Nachfahren und Fensterwurzel vom Android-Autofill ausgenommen (`setImportantForAutofill(IMPORTANT_FOR_AUTOFILL_NO_EXCLUDE_DESCENDANTS)`, ab Android 8), dazu `setSaveFormData(false)`. Nur in SoLo, Autofill des Handys bleibt sonst unverändert. | **reicht nicht** (Lauf 47176659015): weiter Abfrage an `content-autofill.googleapis.com`. Chromium fragt den Server offenbar unabhängig vom Android-Autofill ab; ein Schalter dafür wurde in `WebSettings` und androidx.webkit nicht gefunden (Durchsicht 03.12.2026). |
| 2 | Netzsperre nur für die WebViews von SoLo: androidx.webkit `ProxyController` leitet ihren Netzverkehr an einen Proxy auf dem Gerät, den es nicht gibt (127.0.0.1, Port 9), ohne direkten Ausweichweg. Die App-Seiten kommen aus dem Paket (`https://localhost`, vor dem Netz abgefangen), `localhost` ist ausgenommen. Native Teile (ML Kit, gebündelt) sind nicht betroffen. | **grün** (Lauf 47182100355, 03.12.2026): Kernel-Zähler der App 0 Pakete, Android-Datenzählung 0 Bytes, keine Sockets nach außen, kein `content-autofill` im Mitschnitt; Bedienablauf ohne Fehler (Leistungs-Check, Brief mit Text und Scan, ML Kit, Pflege, Fristen, Einstellungen). |

Kein `autocomplete="off"` im Web-Teil: Es ändert an der Server-Abfrage von Chromium nichts und ist mit der Netzsperre überflüssig.

**Grenze der Abhilfe:**

| Punkt | Stand |
|---|---|
| Geltung | Nur die WebViews von SoLo (Einstellung je App-Prozess), nicht das Handy. Quelle: developer.android.com/reference/androidx/webkit/ProxyController („process-specific override“, „all WebViews in the app“), abgerufen 03.12.2026. |
| Alte WebView | Die Netzsperre braucht eine WebView mit „Proxy-Override“ (`WebViewFeature.PROXY_OVERRIDE`; die Android-Doku nennt keine Versionsnummer, möglich: ab WebView 72). Fehlt das, startet SoLo trotzdem, dann wirkt nur Schritt 1, und der reicht nicht. |
| Start | Laut Android-Doku greift die Sperre nicht sicher sofort: „Network connections are not guaranteed to immediately use the new proxy setting; wait for the listener before loading a page. This listener will be called in the provided executor.“ (developer.android.com/reference/androidx/webkit/ProxyController, `setProxyOverride`, abgerufen 03.12.2026). Seit Branch `claude/pr-netz-warten` wartet SoLo darauf: WebView und Plugins werden wie bisher angelegt, das Laden der ersten Seite wird angehalten und erst nach der Bestätigung (Listener) gestartet. Bleibt die Bestätigung aus, lädt die Seite nach etwa 3 Sekunden trotzdem (App startet wie vorher, dann ohne bestätigte Sperre). Ein einfaches Warten (CountDownLatch) vor dem Anlegen der WebView geht nicht: Chromium übernimmt die Einstellung und ruft den Listener auf dem Haupt-Thread auf, der dabei blockiert wäre (Chromium-Quelltext, Zweig `main`: `android_webview/browser/aw_proxy_controller.cc`, `android_webview/browser/network_service/aw_proxy_config_monitor.cc`, `net/proxy_resolution/proxy_config_service_android.cc`, abgerufen 03.12. und 04.12.2026; die Android-Doku selbst sagt dazu nichts, gelesen ist der aktuelle Quelltext, nicht der von WebView 124). Grenze: Zwischen dem Anlegen der WebView und der Bestätigung (im Emulator rund 0,5 bis 1 Sekunde, siehe unten; echte Handys nicht gemessen) ist die Sperre noch nicht sicher aktiv; in dieser Zeit lädt SoLo keine Seite (das von Capacitor gestartete Laden wird sofort wieder angehalten). Eigene Abfragen von Chromium ohne Seite sind in dieser Zeit nicht ganz ausgeschlossen (möglich, im Mitschnitt nicht beobachtet). Die Wartezeit steht im Android-Protokoll (Kennung `SoLoNetz`); gemessen im Emulator (API 35, ohne Grafikkarte): 1094 ms beim ersten und 548 ms beim zweiten Kaltstart, jeweils ab dem Setzen der Sperre (Lauf 47212519658, Datei `netz/logcat-auszug.txt`). Nicht eigens gemessen: ob das Warten eine Abfrage verhindert, die es vorher gab (in den Läufen ohne Warten gab es auch keine). |
| Kein Ausweichweg | Dass die WebView bei nicht erreichbarem Proxy **nicht** direkt sendet, steht nicht in der Android-Doku. Beleg ist der Mitschnitt (Lauf 47182100355). |
| Gemessen | Emulator Android 15, Debug-APK, WebView 124, „Autofill mit Google“. Nicht gemessen: Store-Version, echtes Handy, neuere WebView, Android 8 bis 14 (Emulator-Tests API 26 und 30 laufen erst im nächsten vollen Lauf der Schweren Tests mit dieser Änderung). |
| Links nach außen | Öffnen über das Browser-Plugin den Browser (andere App), die Sperre betrifft sie nach dem Aufbau nicht. Im Mitschnitt nicht eigens geprüft. Teilen, Drucken und PDF speichern liefen im selben Lauf fehlerfrei (Emulator-Test API 35). |
| iPhone | Unverändert: Die Änderung liegt nur im Android-Teil. |
| IPv6-Prüfung der WebView (Lauf 49012663919, 12.12.2026) | **Kein Verkehr, keine Datenübertragung.** Der Netz-Test sah einmal (eine Abfrage alle 0,3 s, 20:10:27, kurz nach einer Eingabe im Leistungs-Check) einen Socket der App zu `[2001:4860:4860::8888]:443` (Google Public DNS). Es war ein UDP-Socket (Zeilennummer 1604 = Hash-Platz der UDP-Tabelle; eine TCP-Verbindung hätte Pakete gebraucht) ohne ein einziges Paket: kein Paket mit dem lokalen Port 59300 im Mitschnitt, Kernel-Zähler der App 0 (Kontroll-Ping 28), Android-Datenzählung 0, keine DNS-Anfrage zu einem Namen der App. **Ursache:** Chromium (WebView 124.0.6367.219, Quelltext chromium.googlesource.com, abgerufen 12.12.2026) beginnt jede Namensauflösung mit einer IPv6-Prüfung (`host_resolver_manager_request_impl.cc`, `STATE_IPV6_REACHABILITY`); `host_resolver_manager.cc` legt dafür einen UDP-Socket an, `connect()` zu `kIPv6ProbeAddress` („Google DNS address used for IPv6 probes“, 2001:4860:4860::8888) Port 443, liest nur die eigene Adresse und sendet nichts (Ergebnis 1 s gespeichert). `connect()` bei UDP verschickt kein Paket. Auslöser in SoLo ist wahrscheinlich die Netzsperre: Die Anfrage der WebView (z. B. Autofill zu einem Formular) geht an den Proxy 127.0.0.1, auch das läuft durch die Namensauflösung. Das ist **möglich**, nicht belegt. Nicht die Ursache: „Privates DNS“ des Systems (läuft im DNS-Dienst unter eigener UID) und Safe Browsing (fragt über die Play-Dienste). Frühere grüne Läufe hatten dieselbe WebView; der Socket lebt nur Millisekunden und fällt der Abfrage alle 0,3 s selten auf. **Abstellen in der App:** keine Einstellung bekannt. Die öffentliche WebView-Schnittstelle (`WebSettings`, androidx.webkit `WebViewFeature`) bietet dafür nichts; ob es einen anderen Weg gibt, ist nicht geprüft. **Netz-Test:** Hinweis statt Befund nur, wenn alles zutrifft: Art `udp6` (Mitschnitt schreibt die Art seit 12.12.2026 mit), genau dieses Ziel und dieser Port, lokaler Port bekannt, kein Paket mit dem lokalen Port im Mitschnitt, Kernel-Zähler bestätigt 0, eigene ip6tables-Zählregel der App vorhanden und durch einen IPv6-Kontroll-Ping von root bestätigt, WLAN aus, Mitschnitt nicht leer (`tools/netz-auswertung.js`, `IPV6_PROBE`, 12 Selbsttests). Ältere Mitschnitte ohne Art bleiben Befund. Text für Nutzer: nicht nötig (nichts gesendet). |
| Emoji-Schrift (Issue #275) | **Ursache belegt (04.12.2026): nicht SoLo, sondern die WebView und die Google Play-Dienste.** Die WebView (Chromium 124) fragt beim Start jeder App vier Schriften beim Schriftanbieter der Play-Dienste an (Google Sans 400/500/700, „Noto Color Emoji Compat“). Fehlt die Emoji-Schrift dort noch, laden die Play-Dienste sie von `fonts.gstatic.com` und rechnen den Verkehr der App zu, die zuerst gefragt hat; im selben Zug laden sie ihr Schriften-Verzeichnis (`directory025.pb`, FontLog im Lauf 47245780067: „Updating from directory version 0 to 25“). Zusammen gemessen: 2,9 bis 4,3 MB. Das kann SoLo sein oder eine andere App (im Emulator z. B. Google Messages); deshalb trat der Befund nicht in jedem Lauf auf. SoLo selbst sendet dabei nichts: Kernel-Zähler 0, kein Socket. Die WebView übergibt dem Schriftanbieter nur Name und Stärke der Schrift (Abfrageform im FontLog und im Chromium-Quelltext), keine Eingaben aus SoLo. Was die Play-Dienste beim Abruf von `fonts.gstatic.com` mitsenden, ist verschlüsselt und aus dem Mitschnitt nicht belegbar; der Server sieht wie bei jedem Abruf die IP-Adresse des Geräts. **Folge für Nutzer:** In den Android-Einstellungen können unter „Datennutzung“ bei SoLo etwa 3 bis 4 MB stehen. „Einmalig“ ist **nicht** belegt und steht darum nicht im Text für Nutzer: Jeder Lauf beginnt mit einem frischen Emulator. Belegt ist nur, dass der zweite Kaltstart im selben Lauf nichts neu lädt (Lauf 47245780067, FontLog 01:53:36: Emoji-Schrift ohne neuen Download). Ob die Play-Dienste später neu laden (neue Fassung der Schrift oder des Verzeichnisses, geleerter Speicher der Play-Dienste), ist möglich und nicht gemessen; die Android-Doku sagt dazu nichts (developer.android.com/develop/ui/views/text-and-emoji/downloadable-fonts, „Last updated 2026-12-02 UTC“, abgerufen 05.12.2026: Schriftanbieter der Google Play-Dienste, „the font is fetched over the network when needed“, Schriften werden zwischengespeichert und von mehreren Apps geteilt). Auf vielen Handys steht bei SoLo gar nichts, weil eine andere App die Schrift schon früher angefragt hat. **Text für Nutzer (Freigabe David 05.12.2026, Wortlaut nach Prüfung angepasst):** „In den Android-Einstellungen können bei SoLo unter Datennutzung etwa 3 bis 4 MB stehen. Das sind Schriftdaten, vor allem eine Emoji-Schrift. Die Google Play-Dienste auf deinem Gerät laden sie für die Anzeige. SoLo selbst sendet nichts.“ Er steht in der App-Hilfe (nur Android, `hilfe.faq.datennutzung`, 13 Sprachen und Einfache Sprache) und in `datenschutz.html` (Berechtigungen, Internet). **Formular Datensicherheit:** Die Play-Hilfe (answer/10787469, abgerufen 05.12.2026) nennt Bibliotheken, SDKs und WebView der App, nicht aber Abrufe der Google Play-Dienste für eine App; dass dieser Abruf keine „Erhebung“ durch SoLo ist, ist darum nur möglich, nicht von Google bestätigt (übergeben werden Name und Stärke der Schrift, keine Nutzerdaten aus SoLo). **Belege:** (1) Läufe 47224784628, 47217877558, 47238428396: Die Datenzählung mit Marke 0x6001 deckt sich auf das Byte und Paket mit der Verbindung zu `fonts.gstatic.com` im Mitschnitt (2.903.070 / 4.275.295 / 3.471.597 Bytes empfangen), zugerechnet SoLo bzw. einer anderen App. (2) Lauf 47238428396, Logcat der Play-Dienste („FontLog“): Abfragen `name=…&weight=…&besteffort=false` 0,7–0,9 s nach jedem Start von SoLo und der Kontroll-App `com.android.htmlviewer` (dort nennt das Log die App beim Namen), dann „Download finished for https://fonts.gstatic.com/s/a/….ttf“. (2a) Lauf 47245780067 zeigt die ganze Kette in einem Lauf: Start von SoLo 01:50:48, Abfragen der WebView 01:50:54,7–54,9 (FontLog), Download der Schrift 01:50:56–58 (zwei Verbindungen zu `fonts.gstatic.com`, zusammen 3.394.746 Bytes und 2.681 Pakete empfangen), genau diese Menge mit Marke 0x6001 bei SoLo gezählt, Kernel-Zähler 0, kein Socket; Ergebnis des Netz-Tests: OK mit Hinweis. (3) Chromium-Quelltext 124.0.6367.219 (chromium.googlesource.com, abgerufen 04.12.2026): `FontUniqueNameLookupAndroid::Init` ruft `FetchAllFontFiles`; `AndroidFontLookupImpl` fragt `com.google.android.gms.fonts` mit genau dieser Abfrageform; Schalter `AndroidDownloadableFontsMatching` und `GMSCoreEmoji` sind ab Werk an. (4) Zurechnung an eine andere UID: `TrafficStats.setThreadStatsUid` („assign blame to another UIDs“, nur mit Systemrecht; android.googlesource.com, Connectivity, android15-release, abgerufen 04.12.2026). Die Marke 0x6001 ist ein Messwert, keine amtliche Angabe. **Abstellen in der App:** nicht möglich (keine Einstellung der WebView dafür). **Netz-Test:** wertet diesen Fall als Hinweis statt Befund, nur wenn alles zutrifft: Kernel-Zähler bestätigt 0, kein Socket, ganze Datenzählung unter Marke 0x6001, nicht mehr als der Verkehr mit `fonts.gstatic.com`, Abfrage im FontLog während der App-Zeit (`tools/netz-auswertung.js`; Freigabe David 05.12.2026). Jeder eigene Verkehr von SoLo bleibt Befund: Kernel-Zähler über 0, ein Socket nach außen, Datenzählung ohne Marke, nur zum Teil mit Marke oder mit anderer Marke, nicht bestätigte Zählregeln (Selbsttests in `--selbsttest`). **Früherer Verdacht** `EmojiCompatInitializer` (androidx.emoji2): nicht die Ursache (Lauf 47224784628 mit entferntem Initializer zeigte den Download weiter); der Eintrag bleibt entfernt, damit kein zweiter Weg zur selben Schrift besteht (Form nach developer.android.com/develop/ui/views/text-and-emoji/emoji2, abgerufen 04.12.2026). |

## 8. Dokument-Scanner (Update Dezember 2026, Anwalt prüfen)

Ausführlich: `docs/DOKUMENT-SCANNER.md`. Neu: `com.google.android.gms:play-services-mlkit-document-scanner:16.0.0` (Bibliothek in der App, klein).
Der Scanner selbst (Oberfläche, Modelle) kommt aus den **Google Play-Diensten** und läuft dort auf dem Gerät; die Play-Dienste laden ihn
einmalig nach (Quelle: developers.google.com/ml-kit/vision/doc-scanner/android, abgerufen 07.12.2026).

| Punkt | Stand |
|---|---|
| Bibliothek in SoLo | bringt Datatransport mit Backend „cct“ mit (POM 16.0.0, abgerufen 07.12.2026); wird wie bei der Texterkennung durch `tools:node="remove"` entfernt, `tools/apk-pruefen.sh` prüft die fertige APK |
| Play-Dienste | eigener Prozess, eigene UID. Was sie beim Scannen an Google melden (Google nennt für „thin features“ eine Gerätekennung für Diagnose), kann SoLo nicht abschalten |
| Formular | „Erhebt: Nein. Teilt: Nein.“ bleibt **möglich**, Entscheidung bei David nach Frage E18 an den Anwalt (`docs/PRUEFUNG-ANWALT.md`) und Handtest (Abschnitt 5, beim Scannen) |
| Netz-Test im Emulator | öffnet den Scanner nicht (Grund und Folge in `docs/DOKUMENT-SCANNER.md`) |

## Prüfvermerk (03.12.2026)

Unabhängige Prüfung von PR #258 (Netzmitschnitt, Autofill-Ausnahme, WebView-Netzsperre). Quellen abgerufen am 03.12.2026.

| Befund | Schwere | Korrektur | Quelle |
|---|---|---|---|
| „Ersetzt den Handtest“ (Abschnitte 3 und 7) war zu weit: gemessen sind nur Emulator, Debug-APK und WebView 124 | mittel | Text geändert: ergänzt den Handtest; Handtest mit Build 154 vor dem Umstellen des Formulars (Abschnitte 1, 3, 4, 7) | Läufe 47176659015 (rot) und 47182100355 (grün), Bericht im Lauf; Play Console-Hilfe answer/10787469 („You alone are responsible …“, „must remain accurate and complete at all times“) |
| Sperre gilt nur für die WebViews der App, nicht systemweit | kein Fehler | bestätigt, Quelle ergänzt | developer.android.com/reference/androidx/webkit/ProxyController |
| Feature-Prüfung `PROXY_OVERRIDE`, Fehlerfälle (`UnsupportedOperationException`, `IllegalArgumentException`) abgefangen, App startet auch ohne Sperre | kein Fehler | – | wie oben |
| Die Sperre wird gesetzt, aber nicht abgewartet (Android-Doku: erst nach dem Listener laden). Kommentar im Code sagte „gilt dann schon für die erste Seite“ | niedrig | Kommentar in `MainActivity.java` und Tabelle „Grenze der Abhilfe“ berichtigt; zunächst Code unverändert; nachgezogen in Branch `claude/pr-netz-warten`: erste Seite wartet auf den Listener (höchstens 3 s), siehe „Grenze der Abhilfe“, Zeile „Start“ | wie oben |
| „Ab WebView 72“ und „kein Ausweichweg“ stehen nicht in der Android-Doku | niedrig | als „möglich“ bzw. „Beleg nur Mitschnitt“ gekennzeichnet | developer.android.com/reference/androidx/webkit/ProxyConfig.Builder |
| `localhost` und `127.0.0.1` sind schon von selbst ausgenommen; die zwei Ausnahme-Regeln im Code sind doppelt, schaden aber nicht | Hinweis | – | ProxyConfig.Builder, `removeImplicitRules()` |
| Zahlen im Text (0 Pakete, 0 Bytes, keine Sockets, WebView 124.0.6367.219, ML Kit 6 Mal verworfen) | kein Fehler | mit dem Protokoll beider Läufe verglichen | Läufe 47176659015, 47182100355 |
| Ein grüner Lauf auf einem Zweig schließt das Issue (hier #256), obwohl main die Abhilfe noch nicht hat | niedrig | offen (Ablauf nicht geändert); nach dem Zusammenführen stimmt der Stand | `.github/workflows/schwer.yml` |
| Android 8 bis 14 (Emulator API 26, 30), Store-Version und echtes Handy mit der Netzsperre nicht gemessen | offen | im Text als Grenze genannt; Schwere Tests laufen vor jedem Release | – |
| Zweite unabhängige Prüfung: Satz in Abschnitt 1 („sendet keine Daten“) war ohne Einschränkung, obwohl die Store-Version nicht gemessen ist | niedrig | Satz eingeschränkt („so gebaut, dass …“, gemessen nur im Emulator) | Lauf 47182100355 (Debug-APK, Emulator API 35) |
| Zweite Prüfung, Code: Feature-Prüfung vor `getInstance()`, Aufruf vor dem Anlegen der WebView, Sperre je App-Prozess, `localhost` von selbst ausgenommen; App-Seiten, Schriften und pdf.js kommen aus dem Paket; Links nach außen öffnet das Browser-Plugin (`src/app.js`, Klick auf `a[href]`) | kein Fehler | – | developer.android.com/reference/androidx/webkit/ProxyController und …/ProxyConfig.Builder, abgerufen 03.12.2026 |
| Zweite Prüfung, Belege: Lauf 47176659015 rot (Commit 1960b7939, nur Autofill-Ausnahme), Lauf 47182100355 grün (Commit 3176c9383, mit Netzsperre); im grünen Lauf lief auch der Emulator-Test mit Teilen, Drucken und PDF speichern | kein Fehler | – | GitHub Actions, beide Läufe, abgerufen 03.12.2026 |
| Play-Hilfe: „Collect“ heißt Übertragen vom Gerät weg; die Angabe gilt für alle angebotenen Versionen und schließt Bibliotheken und WebView der App ein | kein Fehler | – | support.google.com/googleplay/android-developer/answer/10787469, abgerufen 03.12.2026 |

## Prüfvermerk (04.12.2026)

Unabhängige Prüfung von PR #270 (erste Seite wartet auf die Bestätigung der Netzsperre). Quellen abgerufen am 04.12.2026.

| Befund | Schwere | Korrektur | Quelle |
|---|---|---|---|
| „Bruchteile einer Sekunde“ bis zur Bestätigung war nicht belegt; gemessen sind 548 und 1094 ms, nur im Emulator | mittel | Zeile „Start“ und Kommentar in `MainActivity.java` auf die Messwerte umgestellt, „echte Handys nicht gemessen“ ergänzt | Lauf 47212519658, Artefakt `netz-mitschnitt`, `netz/logcat-auszug.txt` |
| Listener auf dem Haupt-Thread, darum kein CountDownLatch: stimmt nach dem Chromium-Quelltext. Der Beleg war unvollständig: Dass die „Main Sequence“ der Haupt-Thread ist, steht erst in `aw_proxy_config_monitor.cc` (beide Task-Runner = aufrufender Thread). Die Android-Doku sagt nur „in the provided executor“ | niedrig | Quelle ergänzt; im Code Absicherung: kommt der Listener von einem anderen Thread, wird er auf den Haupt-Thread gelegt | developer.android.com/reference/androidx/webkit/ProxyController; Chromium `main`: `aw_proxy_controller.cc`, `aw_proxy_config_monitor.cc`, `proxy_config_service_android.cc`, `AwProxyController.java` |
| Zitat der Android-Doku („Network connections are not guaranteed …“) | kein Fehler | Wortlaut verglichen | developer.android.com/reference/androidx/webkit/ProxyController |
| Ablauf: Listener kann nicht vor dem Anhalten kommen (Chromium legt die Aufgabe erst nach `onCreate` auf den Haupt-Thread; käme er doch früher, lädt die Seite ohne Anhalten). Kein doppeltes Laden (ein Merker, Zeitlimit wird gelöscht). Kein weißer Bildschirm auf Dauer (nach etwa 3 s wird geladen). Drehen und Neustart des Prozesses: neue Activity wartet neu oder gar nicht, wenn die Sperre schon bestätigt ist. Rückkehr aus dem Hintergrund: kein neues `onCreate`, kein Warten | kein Fehler | – | Code `MainActivity.java`; Capacitor Android 8.6.3 (`BridgeActivity.java`, `Bridge.java`: `reload()` lädt dieselbe Start-Adresse) |
| „Höchstens 3 Sekunden“: das Zeitlimit läuft auf dem Haupt-Thread und kann sich bei Last leicht verschieben | niedrig | „etwa 3 Sekunden“ | Code |
| Der Emulator-Test (Start, Bedienung, Teilen, Drucken, PDF) lief mit dem Warten nur auf API 35 durch; Drehen des Bildschirms und echte Handys sind nicht getestet | offen | als Grenze genannt | Läufe 47212519658, 47216448156 |
| Nutzen des Wartens ist nicht gemessen (vorher wie nachher keine Abfrage der WebView im Mitschnitt) | Hinweis | Satz in Zeile „Start“ ergänzt | Läufe 47182100355, 47212519658 |
| Protokoll-Zeile `SoLoNetz` enthält nur die Wartezeit in Millisekunden, keine persönlichen Daten | kein Fehler | – | Code |

## Prüfvermerk (05.12.2026)

Unabhängige Prüfung von PR #276 (Issue #275: Schriftdaten der Google Play-Dienste, Regel im Netz-Test, Text für Nutzer). Quellen abgerufen am 05.12.2026.

| Befund | Schwere | Korrektur | Quelle |
|---|---|---|---|
| „Einmalig“ im Text für Nutzer ist nicht belegt: Jeder Lauf nutzt einen frischen Emulator; belegt ist nur, dass der zweite Kaltstart im selben Lauf nicht neu lädt. Das Schriften-Verzeichnis der Play-Dienste hat Fassungen („version 0 to 25“) | mittel | „einmalig“ gestrichen, keine Aussage zur Häufigkeit | Lauf 47245780067, Artefakt `netz-mitschnitt`, `netz/logcat-schrift.txt`; developer.android.com/develop/ui/views/text-and-emoji/downloadable-fonts (sagt nichts zu neuen Fassungen) |
| „Etwa 3 MB“: gemessen sind 2.903.070, 3.394.746, 3.471.597 und 4.275.295 Bytes | niedrig | „etwa 3 bis 4 MB“ | Läufe 47224784628, 47245780067, 47238428396, 47217877558 |
| „Emoji-Schrift“: geladen werden zwei Dateien, das Schriften-Verzeichnis (`directory025.pb`) und die Emoji-Schrift (`….ttf`) | niedrig | „Schriftdaten, vor allem eine Emoji-Schrift“ | Lauf 47245780067, FontLog („Download finished for …“) |
| „Android (Google Play-Dienste)“: Es lädt nicht Android selbst, sondern die Google Play-Dienste (eigene App von Google auf dem Gerät); die WebView fragt nur an | niedrig | „Die Google Play-Dienste auf deinem Gerät laden sie für die Anzeige.“ | developer.android.com/develop/ui/views/text-and-emoji/downloadable-fonts („font provider from Google Play services“); FontLog (Prozess der Play-Dienste) |
| „SoLo selbst sendet nichts“ | kein Fehler | Lauf nachgerechnet: Kernel-Zähler 0 Pakete, Kontroll-Ping 59 Pakete, kein Socket, ganze Datenzählung (3.419.795 Bytes, davon 25.049 gesendet) unter Marke 0x6001. Gilt für Emulator, Debug-APK, WebView 124 | Lauf 47245780067, Auswertung mit `tools/netz-auswertung.js` am 05.12.2026 wiederholt |
| „An Google geht nur der Name der Schrift“ war zu weit: Der Abruf der Play-Dienste ist verschlüsselt | niedrig | Satz berichtigt (WebView übergibt nur Name und Stärke; Inhalt des Abrufs nicht belegbar, IP-Adresse sichtbar) | Lauf 47245780067, FontLog; Chromium 124 `AndroidFontLookupImpl` |
| Regel in `tools/netz-auswertung.js`: Die Gründe „Kernel-Zähler“ und „Socket“ hängen nicht von der Ausnahme ab; die Ausnahme nimmt nur den Grund „Android-Datenzählung“ weg und nur, wenn alle Bedingungen gelten | kein Fehler | 8 Selbsttests ergänzt (Kernel-Zähler über 0, Socket, Marke nur zum Teil, zweite Marke, Zählregeln nicht bestätigt, kein Kernel-Zähler, FontLog ohne Abfrage der WebView, Ausgangslage). Jede Bedingung einzeln ausgeschaltet: Selbsttest schlägt an (außer `schriftBytes > 0`, das in `bytes <= schriftBytes` enthalten ist) | `node tools/netz-auswertung.js --selbsttest`, 05.12.2026 |
| Obergrenze „nicht mehr als der Verkehr mit `fonts.gstatic.com`“ ist grob: gezählt wird der Verkehr zu den Adressen dieses Namens (Port 443) bis 60 s nach der App-Zeit; Google nutzt Adressen für mehrere Dienste. Die Abfrage im FontLog nennt bei SoLo keine App und gilt für jede Schrift | Hinweis | nicht geändert: Eigener Verkehr fällt schon am Kernel-Zähler und an den Sockets auf; Hinweistext nennt jetzt „Schriften (auch die Emoji-Schrift)“ | `tools/netz-auswertung.js` (`schriftVerkehr`, `schriftAbfragen`) |
| Zeile in `docs/PRUEFLISTE.md` hieß „Keine Emoji-Schrift aus dem Netz“; die Schrift kommt aber weiter aus dem Netz (über die Play-Dienste) | niedrig | Zeile umbenannt, neue Zeilen `faq-datennutzung` und `netz-schrift` | Lauf 47224784628 (Download trotz entferntem Initializer) |
| Formular „Datensicherheit“: Die Play-Hilfe behandelt Abrufe der Google Play-Dienste für eine App nicht | offen | als „möglich“ gekennzeichnet; Entscheidung bleibt bei David | support.google.com/googleplay/android-developer/answer/10787469 |
| Nicht gemessen: echtes Handy, Store-Version, neuere WebView, Geräte ohne Google Play-Dienste; Übersetzungen Paschtu und Somali ohne Muttersprachler | offen | im Text keine Zusage dazu | – |
