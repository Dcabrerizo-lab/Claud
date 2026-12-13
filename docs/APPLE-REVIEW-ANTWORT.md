# Hinweise für Apple App Review (zum Kopieren)

Stand: 10.12.2026, **Start-Version 1.11.1** (`UMFANG=start`, Build 155; neu: Abschnitt 8 Profi-Lizenz, Apple 3.1.3(c)). Ersetzt die Notizen von Build 140 (8 Sprachen, „keine Formulare“, ohne Bescheid-Prüfung)
und die Testschritte zu „Geld und Schulden“ (in der Start-Version ausgeblendet). Volle Fassung: Abschnitt „Hinweise für die App-Prüfung“ in `docs/STORE.md`.

Den Text zwischen den Linien in App Store Connect einfügen: App → Version → „App-Review-Informationen“ → Feld „Notizen“ (höchstens 4.000 Zeichen; dieser Text hat etwa 3.991).
Versionen: gebaut am 08.12.2026 ist **1.11.1 / Build 155** (diese Notizen); der nächste Build ist **156** (erst nach Davids Veröffentlichung von 155). Wird 156 eingereicht, Version und Build in Abschnitt 1 und in den Schritten unten anpassen. Vor dem Einreichen: Build-Nummer im Abschnitt 1 prüfen und das Bildschirmvideo neu aufnehmen (Startseite mit drei Kacheln, kein „Geld und Schulden“).

---

1. VERSION AND SCREEN RECORDING
Version 1.11.1 (build 155). A screen recording from a physical iPhone is attached; it starts with launching the app. No account, no login, no user-generated content, no in-app purchases.

2. PURPOSE AND AUDIENCE
SoLo – Sozialleistungslotse ("social benefits guide") helps people in Germany find out which state benefits they may be entitled to and where to apply. The user answers simple questions; the app shows which of 32 benefits are likely, possible or unlikely, with an estimated amount, the documents needed and, by postcode, the responsible office. It writes informal applications as a PDF, explains letters from authorities and finds deadlines.
Audience: residents of Germany (low-income families, single parents, pensioners, people with disabilities, carers, migrants). 13 languages (German, English, Turkish, Arabic, Russian, Ukrainian, Polish, Romanian, French, Dari, Farsi, Pashto, Somali) plus easy German.

3. HOW TO TEST (no login, no sample files)
- "Welche Hilfen stehen mir zu?" → "Alles auf einer Seite" → answer a few questions (e.g. 1 adult, 1 child, rent 600 €, postcode 04109). Results show the responsible office. "Antrag vorbereiten" → last step "Drucken oder teilen".
- "Ich habe einen Brief bekommen" → "Jobcenter" → "Werte selbst eingeben" → enter any plausible amounts. The app explains the letter, points out what should be checked by a free advice centre and saves the deadline. It does not draft legal reasoning.
- "Pflege" → benefits per care level or estimate the care level.
- Tab "Mein Ordner": deadlines and application status; optional local reminders (permission asked only after "Ja, erinnern").
- The PIN lock in Settings is optional. "Diesen Brief scannen" uses the camera; text recognition runs on the device (Apple Vision).

4. DATA PROCESSING ONLY ON THE DEVICE
Nothing is collected. No server, account, analytics, tracking, ads, AI service or transmitting SDK. Entries are stored encrypted on the device (AES-GCM, key in the Keychain, this device only), excluded from backups. Photos and PDFs are read on the device and deleted afterwards. Data leaves the device only if the user shares a file via the share sheet. Privacy label: "Data Not Collected"; PrivacyInfo.xcprivacy: UserDefaults reason CA92.1. Privacy policy, terms and imprint: Settings → "Impressum, Datenschutz, Lizenzen".

5. GUIDELINE 5.1.1(ix)
SoLo is an orientation tool without data collection: no financial, legal or medical service, no submission of applications, no contact with authorities. Income or health details stay on the device. The app states that it is not legal advice, that the authority decides, and that SoLo is not a government app.

6. REGIONS
Works identically in all regions; content concerns German social law. The postcode selects state rules and the responsible office (public Portalverbund data; if uncertain, only the type of office).

7. SOURCES, SELLER
Rules and amounts come from public sources (laws, official tables, instructions of the Federal Employment Agency), checked against official government calculators. The app links to official forms; it does not ship or prefill them. The seller is the account holder, Natascha Cabrerizo y Polo (individual), named as provider in the iOS imprint and privacy policy (https://dcabrerizo-lab.github.io/Claud/datenschutz-ios.html). David Cabrerizo y Polo (same address) is the technical contact.

8. PROFESSIONAL LICENSE (GUIDELINE 3.1.3(c))
Settings → About → "Lizenz einlesen": counselling organisations can load a signed license file (checked offline, no account). It unlocks the detailed letter analysis and the bilingual conversation view in counselling mode. Licenses are sold only directly by us to organisations (welfare associations, advice centres) for their staff, outside the app. No consumer sales; no prices, purchase links or calls to action in the iOS app. All other features work without a license. A review license can be sent via App Review on request.


---

## Was Apple verlangt (hat) und wo es erledigt ist

| Apple-Punkt | Erledigt durch |
|---|---|
| Bildschirmvideo vom echten iPhone, beginnt mit App-Start | neu aufnehmen für 1.11.1 (Start-Version, ohne Vorlesen), Abschnitt 1 |
| Zweck und Zielgruppe | Abschnitt 2 |
| Bedienung, Zugangsdaten, Beispieldateien | Abschnitt 3 (kein Login, keine Beispieldateien nötig) |
| Externe Dienste, Datenverarbeitung | Abschnitt 4 (keine; nur auf dem Gerät); `app/ios/App/App/PrivacyInfo.xcprivacy` |
| 5.1.1(ix) sensible Daten | Abschnitt 5 (Orientierung ohne Datenerhebung). Restrisiko: Apple kann trotzdem eine juristische Person verlangen (siehe `docs/PRUEFUNG-ANWALT.md`, Verkäuferfrage). |
| Regionale Unterschiede | Abschnitt 6 |
| Quellen, Verkäufer ≠ Rechteinhaber (5.2.1) | Abschnitt 7; schriftliche Rechteeinräumung David → Natascha fehlt noch (`docs/PRUEFUNG-ANWALT.md`) |
| 2.3.3 Bildschirmfotos | neu mit `tools/store-bilder.js` (Start-Version, ohne „Geld und Schulden“) |
| 3.1.1 In-App-Käufe | keine; Preis einmalig (Entscheidung offen, `docs/STORE.md`) |
| 3.1.3(c) Profi-Lizenz für Beratungsstellen | Abschnitt 8; kein Anfrage-Link in der App (seit 13.12.2026 auf keiner Plattform); Beratungsmodus und Zeile „Für Fachkräfte“ nur mit gültiger Lizenz (`src/app.js` fachFrei). Prüf-Lizenz für Apple: mit `tools/lizenz.js ausstellen` erzeugen (kurze Laufzeit, Stelle „Apple App Review“), nur auf Anfrage über App Review schicken; Privatschlüssel nie ins Repo |

## Schritt für Schritt (App Store Connect am PC, Konto von Natascha)

1. **Build testen:** TestFlight → SoLo → Build 155 (1.11.1) installieren, einmal durchtippen. Impressum (Einstellungen → „Impressum, Datenschutz, Lizenzen“): Anbieterin „Natascha Cabrerizo y Polo“. Startseite: drei Kacheln, kein „Geld und Schulden“.
2. **Datenschutz:** „App-Datenschutz“ → Datenschutzrichtlinie `https://dcabrerizo-lab.github.io/Claud/datenschutz-ios.html`; Datenerfassung „Nein, wir erfassen keine Daten“.
3. **Version 1.11.1 anlegen:** Texte aus `docs/STORE-START.md` (Deutsch) bzw. `docs/STORE-START-SPRACHEN.md` (Untertitel, Schlüsselwörter, Werbetext, Beschreibung, Neu in dieser Version). Bilder: `store-bilder/ios-6.9` und `ios-6.5` (Start-Version). Support-URL `https://dcabrerizo-lab.github.io/Claud/`, Copyright `2026 Natascha Cabrerizo y Polo`.
4. **App-Review-Informationen:** „Anmeldung erforderlich“ aus; Kontakt; „Notizen“: der englische Text oben; Video als Anhang.
5. **Build 155** auswählen, Exportkonformität „nur Standardverschlüsselung“ (steht schon in `Info.plist`).
6. **Einreichen** – nur nach Freigabe durch David (keine Store-Aktion ohne Freigabe).
