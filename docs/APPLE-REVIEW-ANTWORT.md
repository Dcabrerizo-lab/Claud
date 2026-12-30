# Hinweise für Apple App Review (zum Kopieren)

Stand: 31.12.2026, **Version 1.12.0** (`UMFANG=start`, Build 157, noch nicht gebaut; neu: Anträge ausfüllen, Abruf leerer Formulare; ohne Brief- und Bescheid-Prüfung für Ratsuchende, Entscheidung David 29.12.2026). Ersetzt die Notizen von Build 140 (8 Sprachen, „keine Formulare“, ohne Bescheid-Prüfung)
und die Testschritte zu „Geld und Schulden“ (in der Start-Version ausgeblendet). Volle Fassung: Abschnitt „Hinweise für die App-Prüfung“ in `docs/STORE.md`.

Den Text zwischen den Linien in App Store Connect einfügen: App → Version → „App-Review-Informationen“ → Feld „Notizen“ (höchstens 4.000 Zeichen; dieser Text hat etwa 3.972).
Version 1.12.0 / Build 157 ist noch nicht gebaut (Stand 31.12.2026); 1.11.1 / 155 wurde nie veröffentlicht. Vor dem Einreichen: Build-Nummer im Abschnitt 1 prüfen und das Bildschirmvideo neu aufnehmen (Startseite mit „Was steht mir zu?“, „Pflege einschätzen“, „Antrag ausfüllen“, „Bescheid bekommen?“).

---

1. VERSION AND SCREEN RECORDING
Version 1.12.0 (build 157). A screen recording from a physical iPhone is attached. No account, no login, no user-generated content, no in-app purchases.

2. PURPOSE AND AUDIENCE
SoLo – Sozialleistungslotse ("social benefits guide") helps people in Germany find out which state benefits they may be entitled to and where to apply. The user answers simple questions; the app shows which of 32 benefits are likely, possible or unlikely, with an estimated amount, the documents needed and, by postcode, the responsible office. It fills in official application forms or writes a letter as application (PDF) and helps users find a free advice centre.
Audience: residents of Germany (families, pensioners, people with disabilities, carers, migrants). 13 languages (German, English, Turkish, Arabic, Russian, Ukrainian, Polish, Romanian, French, Dari, Farsi, Pashto, Somali) plus easy German.

3. HOW TO TEST (no login, no sample files)
- "Check starten" → answer a few questions (e.g. 1 adult, 1 child, rent 600 €, postcode 04109). Results show the responsible office. "Antrag vorbereiten" → answer the questions → PDF to print. The user signs and submits it personally.
- "Bescheid bekommen?" → enter postcode 04109 → free advice centres. The app does not check decisions, calculate deadlines or draft objections for users.
- "Pflege einschätzen" → benefits per care level or estimate the care level.
- Menu (top left) → "Mein Ordner": dates entered by the user and application status; optional local reminders (permission asked only after "Ja, erinnern").
- Camera: used only when the user photographs documents for an application or a bank statement; text recognition runs on the device (Apple Vision).

4. DATA PROCESSING ONLY ON THE DEVICE
Nothing is collected. No server, account, analytics, tracking, ads, AI service or transmitting SDK. Entries are stored encrypted on the device (AES-GCM, key in the Keychain, this device only), excluded from backups. Photos and PDFs are read on the device and deleted afterwards. Data leaves the device only if the user shares a file via the share sheet. Privacy label: "Data Not Collected"; PrivacyInfo.xcprivacy: UserDefaults reason CA92.1. Privacy policy, terms and imprint: Settings → "Impressum, Datenschutz, Lizenzen".

5. GUIDELINE 5.1.1(ix)
SoLo is an orientation tool without data collection: no financial, legal or medical service, no submission of applications, no contact with authorities. Income or health details stay on the device. The app states that it is not legal advice, that the authority decides, and that SoLo is not a government app.

6. REGIONS
Works identically in all regions; content concerns German social law. The postcode selects state rules and the responsible office.

7. SOURCES, SELLER
Rules and amounts come from public sources (laws, official tables, instructions of the Federal Employment Agency), checked against official government calculators. Official forms are not shipped: after a tap the app fetches the empty PDF from the authority's public website (no user data sent) and fills it in on the device. The seller is the account holder, Natascha Cabrerizo y Polo (individual), named as provider in the iOS imprint and privacy policy (https://dcabrerizo-lab.github.io/Claud/datenschutz-ios.html). Technical contact: David Cabrerizo y Polo (same address).

8. PROFESSIONAL LICENSE (GUIDELINE 3.1.3(c))
Settings → About → "Lizenz einlesen": counselling organisations can load a signed license file (checked offline, no account). It unlocks the counselling mode for trained staff: checking decisions, deadlines, objections and a bilingual conversation view. Licenses are sold only directly by us to organisations (welfare associations, advice centres) for their staff, outside the app. No consumer sales; no prices, purchase links or calls to action in the iOS app. All other features work without a license. A review license can be sent via App Review on request.


---

## Was Apple verlangt (hat) und wo es erledigt ist

| Apple-Punkt | Erledigt durch |
|---|---|
| Bildschirmvideo vom echten iPhone, beginnt mit App-Start | neu aufnehmen für 1.12.0 (Start-Version, ohne Vorlesen), Abschnitt 1 |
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

1. **Build testen:** TestFlight → SoLo → Build 157 (1.12.0) installieren, einmal durchtippen. Impressum (Einstellungen → „Impressum, Datenschutz, Lizenzen“): Anbieterin „Natascha Cabrerizo y Polo“. Startseite: „Bescheid bekommen?“ führt nur zu Beratungsstellen.
2. **Datenschutz:** „App-Datenschutz“ → Datenschutzrichtlinie `https://dcabrerizo-lab.github.io/Claud/datenschutz-ios.html`; Datenerfassung „Nein, wir erfassen keine Daten“.
3. **Version 1.12.0 anlegen:** Texte aus `docs/STORE-START.md` (Deutsch) bzw. `docs/STORE-START-SPRACHEN.md` (Untertitel, Schlüsselwörter, Werbetext, Beschreibung, Neu in dieser Version). Bilder: `store-bilder/ios-6.9` und `ios-6.5` (Start-Version). Support-URL `https://dcabrerizo-lab.github.io/Claud/`, Copyright `2026 Natascha Cabrerizo y Polo`.
4. **App-Review-Informationen:** „Anmeldung erforderlich“ aus; Kontakt; „Notizen“: der englische Text oben; Video als Anhang.
5. **Build 157** auswählen, Exportkonformität „nur Standardverschlüsselung“ (steht schon in `Info.plist`).
6. **Einreichen** – nur nach Freigabe durch David (keine Store-Aktion ohne Freigabe).
