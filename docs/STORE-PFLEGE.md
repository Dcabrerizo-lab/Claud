# Store-Unterlagen „SoLo Pflege & Rente“

Stand: 05.12.2026. Entwurf für die **erste Veröffentlichung** der zweiten App (Android `com.Sozialleistungslotse.pflege`, iOS `com.Sozialleistungslotse.pflege`,
siehe `docs/VARIANTE-PFLEGE.md`). **Noch nichts davon ist in einem Store eingetragen.** Eintragen und Hochladen nur durch David bzw. nach seiner Freigabe.
Die Texte gehen vor dem Start an den Anwalt (`docs/PRUEFUNG-ANWALT.md`, Fragen A5 und P1–P8).

## Regeln für diese Texte

| Regel | Umsetzung |
|---|---|
| Kein Preis | In keinem Text steht ein Preis oder „kostenlos“. Den Preis zeigt der Store. |
| Anrede | „Sie“ in allen Sprachen (Farsi und Dari höflich mit شما), wie in der App. |
| Kein medizinisches Versprechen | Zweckbestimmung in `docs/ZWECKBESTIMMUNG-PFLEGE.md`: Orientierung zu Sozialleistungen. Nie „Diagnose“ als Leistung der App, nie „erkennt Pflegebedarf“, „Gesundheits-Check“, „Pflegeplanung“, „DiPA“, „auf Rezept“. Jede Beschreibung sagt: keine Rechtsberatung, keine medizinische Beratung, keine Diagnose, keine Pflegeplanung. |
| Pflegegrad | „einschätzen“; „welcher Pflegegrad sich nach Ihren Angaben ergäbe“; „Den Pflegegrad legt die Pflegekasse nach einer Begutachtung fest.“ |
| Brief und Widerspruch | Wie bei SoLo: „zeigt Stellen, die Sie von einer Beratung prüfen lassen sollten, und merkt die Frist“. Kein „hilft beim Widerspruch“, keine Widerspruchsbegründung, kein „Fehler im Gutachten“ (Entscheidung 05.12.2026: in der Pflege-App bis zur Anwaltsprüfung nur fristwahrend ohne Begründung). |
| Keine Zahl der Leistungen | Die Texte nennen Beispiele, keine Anzahl. |
| Anschriften ehrlich | „für viele Leistungen“; „Wo die Stelle nicht sicher feststeht, nennt die App die Art der Stelle.“ |
| Landesrecht | Blindengeld rechnet die App nach bayerischen Regeln und sagt das für andere Länder dazu. Ein Satz im Text. |
| Sprachen | **11 Sprachen**: Deutsch, Englisch, Türkisch, Arabisch, Russisch, Ukrainisch, Polnisch, Rumänisch, Französisch, Farsi, Dari, dazu Einfache Sprache. **Paschtu und Somali sind in der Pflege-App ausgeblendet**, bis sie übersetzt und muttersprachlich geprüft sind (Entscheidung 05.12.2026). Die Zahl 11 gilt erst, wenn diese Ausblendung auf main ist; vor dem Eintragen prüfen. |
| Vorlesen | „liest die Stimme Ihres Geräts vor, wenn es eine Stimme für die Sprache hat“. Kein „in allen Sprachen“. |
| Update-Zusage (§ 327f BGB) | „Die Regeln werden jedes Jahr zum Jahreswechsel geprüft und per Update aktualisiert.“ Quelle: https://www.gesetze-im-internet.de/bgb/__327f.html (Abruf 03.12.2026, wie `docs/STORE-START.md`). |
| Pflichtzeile | Letzte Zeile: Quellen und „keine App einer Behörde oder Kasse“ (Google Play verlangt bei Apps mit staatlichen Informationen Quelle und Hinweis; answer/9514050, siehe `docs/STORE.md`). |
| Übersetzungen | Von Claude übersetzt, **nicht muttersprachlich geprüft**. Jede fremdsprachige Fassung sagt, dass Übersetzungen Fehler enthalten können. Amtsbegriffe stehen in Klammern auf Deutsch. Arabisch, Farsi und Dari sind rechts-nach-links: Text unverändert einfügen. Der App Store bietet kein Farsi und kein Dari an: diese nur bei Google Play eintragen (darum dort keine Apple-Felder). |
| Längen | Google Play: App-Name 30, Kurzbeschreibung 80, Beschreibung 4.000, Neuigkeiten 500. Apple: Name 30, Untertitel 30, Schlüsselwörter 100, Werbetext 170. Zeichen per Skript gezählt. `test/test-variante-recht.js` prüft Längen, Zeichenzahl, Pflichtsätze, verbotene Wörter und „kein Preis“. |

## Grunddaten

| Feld | Vorschlag |
|---|---|
| App-Name (beide Stores) | **SoLo Pflege & Rente** (19 Zeichen). Unter dem Symbol: „SoLo Pflege“. Marke siehe `docs/PRUEFUNG-ANWALT.md`, D14 und P7. |
| Anbieter | Google Play: David Cabrerizo. App Store: Natascha Cabrerizo y Polo. Wie bei SoLo (Frage C10). |
| Datenschutz-URL | Google Play: `https://dcabrerizo-lab.github.io/Claud/datenschutz-pflege.html` · App Store: `https://dcabrerizo-lab.github.io/Claud/datenschutz-pflege-ios.html` (dieselben Adressen wie in der App) |
| Support-URL / Website | `https://dcabrerizo-lab.github.io/Claud/pflege.html` (Kurzbeschreibung, Kontakt, häufige Fragen, Links zu Datenschutz und Impressum) |
| Nutzungsbedingungen | **nicht eintragen.** Entwurf in `docs/entwuerfe/nutzungsbedingungen-pflege.html`, Veröffentlichung erst nach der Anwaltsprüfung (Entscheidung David). Bei Apple gilt bis dahin die Standard-Lizenzvereinbarung. |
| Version zum Start | offen (Entscheidung David): gemeinsame Nummer mit SoLo oder eigene Zählung |
| Preis | steht nicht in dieser Datei (Entscheidung David, nach der Anwaltsprüfung) |

## Kategorie (Vorschlag, Entscheidung David)

| Store | Vorschlag | Warum | Nicht |
|---|---|---|---|
| Google Play | **Finanzen** (wie SoLo); Ausweichmöglichkeit *Lifestyle* | Die App handelt von Geldleistungen, Anträgen und Fristen. Google nennt als Beispiele für „Finanzen“ unter anderem Versicherungen und Steuern. | **Nicht „Medizin“** (Beispiele von Google: Arzneimittelverzeichnisse, klinische Nachschlagewerke, Handbücher für Gesundheitsdienstleister) und nicht „Gesundheit & Fitness“ (Fitness, Ernährung): Beides widerspräche der Zweckbestimmung. |
| App Store | **Finanzen**, Zweitkategorie *Lifestyle* oder *Dienstprogramme* | wie oben | **Nicht „Medizin“ und nicht „Gesundheit und Fitness“.** Apple prüft medizinische Apps strenger (Richtlinie 1.4.1) und erwartet bei Diensten in stark regulierten Bereichen wie dem Gesundheitswesen eine juristische Person als Anbieter (5.1.1(ix)). |

Quellen (abgerufen am 05.12.2026): Google Play Console-Hilfe, „Kategorie und Tags für eine App oder ein Spiel auswählen“, https://support.google.com/googleplay/android-developer/answer/9859673?hl=de ·
Apple, App Review Guidelines (Stand „Last Updated: October 16, 2026“), https://developer.apple.com/app-store/review/guidelines/ (1.4.1, 5.1.1(ix)).
Die Kategorienliste von Apple wurde nicht eigens abgerufen; die Namen sind die aus `docs/STORE.md` (SoLo).

## Inhaltsbewertung und Altersfreigabe

| Feld | Antwort |
|---|---|
| Google Play, Fragebogen zur Inhaltsbewertung (IARC) | Kategorie „Dienstprogramm, Produktivität, Kommunikation oder Sonstiges“; alle Fragen zu Gewalt, Sexualität, Sprache, Drogen, Glücksspiel: Nein; kein Austausch zwischen Nutzern, keine Standortfreigabe, keine Käufe in der App. Ergebnis wie bei SoLo erwartet: ab 0 (USK). Das Ergebnis vergibt der Fragebogen, nicht diese Datei. |
| Google Play, Zielgruppe | Erwachsene (18+); nicht für Kinder gestaltet |
| Apple, Altersfreigabe | 4+ erwartet (im Fragebogen überall „Keine“; kein uneingeschränkter Webzugang, keine Inhalte von Nutzern), wie SoLo. Frage zu medizinischen Informationen im Fragebogen: siehe unten „Offen“. |
| Werbung | Nein |
| Behörden-App? | **Nein.** Hinweis „keine App einer Behörde oder Kasse“ steht am Ende jeder Beschreibung. |
| Finanz-Funktionen (Google) | Keine Finanzdienstleistung (keine Kredite, kein Zahlungsverkehr, keine Anlageberatung); Rechner nur zur Orientierung |

### Google Play: Erklärung zu Gesundheits-Apps

Google verlangt die Erklärung von allen Apps, auch von Apps ohne Gesundheitsfunktionen.

| Möglichkeit | Bewertung |
|---|---|
| „My app doesn't provide any health features“ (keine Gesundheitsfunktionen) | **Vorschlag**, passend zur Zweckbestimmung: Angaben zu Pflegegrad und Behinderung dienen nur der Prüfung von Sozialleistungen und bleiben auf dem Gerät (so auch SoLo, `docs/STORE.md`). |
| „Healthcare Services and Management“ oder „Medical Reference and Education“ | **möglich**, falls Google die Pflege-Einschätzung als Gesundheitsfunktion ansieht. Dann wahrheitsgemäß nachtragen. Nie „Medical Device Apps“ (nur für regulierte Apps). |

**Offen (möglich):** Ob Google und Apple die App wegen der Pflege-Einschätzung als Gesundheits-App einordnen, lässt sich vorher nicht sicher sagen. Entscheidung David nach der Anwaltsprüfung (P3).
Quelle (abgerufen am 05.12.2026): Google Play Console-Hilfe, „Health apps declaration“, https://support.google.com/googleplay/android-developer/answer/14738291

## Datensicherheit (Google Play) und App-Datenschutz (Apple)

Die Technik ist dieselbe wie bei SoLo (gleicher Code, gleiches Android-Manifest). Belege und Einzelheiten: `docs/PLAY-DATENSICHERHEIT.md` und `docs/STORE.md`, Abschnitt „Datensicherheit“.

| Frage | Antwort für SoLo Pflege & Rente |
|---|---|
| Erhebt oder teilt die App Nutzerdaten? | **Erhebt: Nein. Teilt: Nein.** Kein Datum verlässt das Gerät durch die App; die Angaben bleiben verschlüsselt auf dem Gerät. Daten verlassen das Gerät nur, wenn die Person selbst teilt (PDF, SoLo-Datei, QR-Code). Die erste Version der Pflege-App hat den Sendeweg der Google-Texterkennung von Anfang an entfernt (gleiches Manifest wie SoLo ab Build 154); es gibt hier keine älteren Builds. |
| Daten verschlüsselt übertragen? | Es werden keine Daten übertragen. |
| Können Nutzer das Löschen beantragen? | Ja für die Angaben in der App: „Meine Angaben löschen“ (geöffneter Vorgang), „Alles auf diesem Gerät löschen“ (alle Vorgänge und PIN) oder Deinstallation. Beim Anbieter liegen keine Daten. |
| Berechtigungen (Android) | wie SoLo: `INTERNET` (WebView lädt die App über eine interne Adresse), `POST_NOTIFICATIONS` (erst nach „Ja, erinnern“), `RECEIVE_BOOT_COMPLETED`. Keine Kamera-Berechtigung, kein Speicherzugriff. Sicherung aus. |
| Vorlesen | Die App übergibt den sichtbaren Text an die Sprachausgabe des Geräts (Android TextToSpeech, iOS AVSpeechSynthesizer) und sendet selbst nichts. **Möglich:** Ist auf dem Gerät eine Online-Stimme eingestellt, sendet die Sprachausgabe des Geräts den Text an ihren Anbieter. Das ist keine Erhebung durch die App, steht aber in der Datenschutzerklärung (mit dem Weg zum Abstellen). In der Pflege-App ist Vorlesen ein Hauptmerkmal; ein Netzmitschnitt **mit Vorlesen** steht noch aus. |
| **Offener Punkt „möglich“: Schriftdaten der Google Play-Dienste** (Issue #275, wie SoLo) | In den Android-Einstellungen können bei der App unter „Datennutzung“ etwa 3 bis 4 MB stehen. Nach dem Befund bei SoLo lädt nicht die App, sondern laden die Google Play-Dienste Schriftdaten (vor allem eine Emoji-Schrift) von `fonts.gstatic.com`, und Android rechnet die Menge der App zu, die zuerst gefragt hat. Die WebView übergibt nur Name und Stärke der Schrift. Was die Play-Dienste beim Abruf mitsenden, ist nicht belegbar. Für die Angabe „Erhebt: Nein“ gilt deshalb wie bei SoLo: **vertretbar, aber nicht bewiesen**; für die Pflege-App gibt es noch **keine eigene Messung** (kein Netz- und kein Emulatortest der Variante). Vor dem Ausfüllen: Netzlauf der Pflege-Test-App. Der Satz dazu steht in der Datenschutzerklärung der Pflege-App. |
| Apple, App-Datenschutz | „Daten werden nicht erfasst“ (`PrivacyInfo.xcprivacy` wie SoLo: kein Tracking, keine erhobenen Daten). Datenschutzrichtlinie: die iOS-Adresse oben. |
| Quellen | wie `docs/STORE.md` (Google, „ML Kit – Android data disclosure“, Stand 15.07.2026, erneut abgerufen am 05.12.2026; Google Play Console-Hilfe, „Provide information for Google Play's Data safety section“) und `docs/PLAY-DATENSICHERHEIT.md` (Issue #275) |

## Barrierefreiheit

Wie `docs/STORE-BARRIEREFREIHEIT.md` (gleicher Code). Für die Pflege-App zusätzlich: Grundschrift 18 px, Tippflächen mindestens 48 px, Knopf „Vorlesen“ auf jeder Seite.
Die Angaben bei Apple (Bedienungshilfen im Store-Eintrag) erst eintragen, nachdem die Pflege-App auf einem echten iPhone mit VoiceOver und großer Schrift geprüft ist.

## Hinweise für die Apple-Prüfung (Richtlinie 4.3(a))

**Risiko:** Zwei Apps aus demselben Code. Apple verbietet in Richtlinie 4.3(a), mehrere Bundle-IDs derselben App anzulegen; als Beispiel nennt Apple eine eigene Karten-App je Stadt
statt einer App, in der man jede Stadt suchen kann. Bei Varianten für bestimmte Orte, Vereine oder Hochschulen rät Apple zu einer einzigen App.
Google Play hat eine vergleichbare Regel („Repetitive Content“: keine mehreren Apps mit sehr ähnlicher Funktion, ähnlichem Inhalt und ähnlicher Bedienung).
Ob Apple die Pflege-App annimmt, ist **nicht sicher**. Die Notizen unten erklären, warum es keine Kopie ist.

Quellen (abgerufen am 05.12.2026): Apple, App Review Guidelines, 4.3 Spam (a), Stand „Last Updated: October 16, 2026“, https://developer.apple.com/app-store/review/guidelines/ ·
Google Play Console-Hilfe, Richtlinie „Spam“, Abschnitt „Repetitive Content“, https://support.google.com/googleplay/android-developer/answer/9899034

| Unterschied | SoLo | SoLo Pflege & Rente |
|---|---|---|
| Zielgruppe | alle Haushalte, vor allem Familien, Menschen mit wenig Einkommen, Zugewanderte | Menschen in Rente, Menschen mit Erwerbsminderung, pflegende Angehörige (60 und älter) |
| Startseite | Kacheln nach Themen | zwei Einstiege: „Ich brauche selbst Hilfe“, „Ich pflege einen Angehörigen“ |
| Inhalt | 32 Leistungen, darunter Kindergeld, Kinderzuschlag, Elterngeld, Grundsicherungsgeld, BAföG | Pflege, Rente, Behinderung, Geld im Alter; **keine** Leistungen für Kinder, Arbeit und Ausbildung. Eigene Inhalte: Pflegegrad beantragen Schritt für Schritt, Hilfen für pflegende Angehörige, Briefe von Rentenversicherung, Versorgungsamt und Krankenkasse |
| Anrede und Gestaltung | Du, normale Schrift | Sie, größere Grundschrift, größere Tippflächen, Telefonnummern zum Antippen, eigenes Symbol in Blau |
| Vorlesen | in den Einstellungen | Knopf „Vorlesen“ auf der Startseite und auf jeder Seite |
| Fragen | ausführlicher Fragebogen | kurzer Fragepfad, eine Frage pro Seite, ohne Fragen zu Kindern und Arbeit |

Text für App Store Connect → „App-Review-Informationen“ → „Notizen“ (Englisch, zum Kopieren; vor dem Einreichen Build-Nummer eintragen und ein Bildschirmvideo vom echten iPhone anhängen):

```
1. VERSION
Version [x.y.z] (build [nnn]). A screen recording from a physical iPhone is attached. No account, no login, no user-generated content, no in-app purchases.

2. PURPOSE AND AUDIENCE
SoLo Pflege & Rente ("care and pension") is an orientation tool on German social benefits for older people, people with reduced earning capacity and family carers. It shows which benefits of the long-term care insurance, the pension insurance and social assistance may apply, estimates the care level from the user's own answers using the statutory point rules (section 15 SGB XI), explains letters from insurance funds and authorities, and remembers deadlines.

3. RELATION TO OUR OTHER APP (GUIDELINE 4.3(a))
The same seller also offers "SoLo – Sozialleistungslotse", a general benefits guide for all households. SoLo Pflege & Rente is not a copy with a different name. It is a separate product for a different audience:
- Audience: people aged 60+ and family carers, instead of families and working-age households.
- Content: only care, pension, disability and old-age income. No child, family, work or education benefits. Own content that the other app does not have: applying for a care level step by step, support for family carers, letters from the pension insurance, the pension office (Versorgungsamt) and the health insurance fund.
- Design for older users: formal address ("Sie"), larger base font, larger touch targets, tappable phone numbers, two entry points on the home screen ("Ich brauche selbst Hilfe", "Ich pflege einen Angehörigen"), a short question path with one question per screen.
- Read-aloud button on every screen (device voice).
A single combined app would force older users through content and wording made for families and young adults; that is why this audience gets its own app.

4. HOW TO TEST (no login, no sample files)
- Home → "Ich brauche selbst Hilfe" → "Welche Hilfen stehen mir zu?" → answer a few questions (e.g. born 1950, pension 900 €, rent 500 €, postcode 04109).
- Home → "Ich pflege einen Angehörigen" → "Pflegegrad einschätzen" → answer the questions; the result says that the care insurance fund decides.
- "Vorlesen" reads the visible page with the device voice.
- Tab "Mein Ordner": deadlines, optional local reminders (permission asked only after "Ja, erinnern").

5. NOT A MEDICAL APP
The app has no medical purpose. It makes no diagnosis, gives no treatment or care advice, measures nothing and does not use HealthKit. The care-level estimate only adds up points defined by German social law from answers the user gives about everyday life; it is about entitlement to benefits. The app states that it is not legal or medical advice and that the insurance fund or authority decides.

6. DATA PROCESSING ONLY ON THE DEVICE (GUIDELINE 5.1.1)
Nothing is collected. No server, no account, no analytics, no tracking, no ads. Entries are stored encrypted on the device and marked as excluded from backups. Photos and PDFs are read on the device (Apple Vision) and deleted afterwards. Read-aloud uses AVSpeechSynthesizer. Privacy label: "Data Not Collected". Privacy policy: https://dcabrerizo-lab.github.io/Claud/datenschutz-pflege-ios.html

7. SELLER
The seller is the account holder, Natascha Cabrerizo y Polo (individual), named as provider in the iOS imprint and privacy policy. David Cabrerizo (same address) is the technical developer.
```

Vor dem Einreichen prüfen: Testschritte in Abschnitt 4 am echten Gerät nachtippen (Knopfnamen), Abschnitt 7 mit der Verkäuferfrage (C10) abgleichen.
Antwort bei Ablehnung nach 4.3(a): sachlich die Tabelle oben wiederholen, Bildschirmfotos beider Startseiten nebeneinander anhängen. Bleibt Apple dabei, wäre der Ausweg **eine** App mit Auswahl beim ersten Start; das ist dann eine Entscheidung von David.

## Store-Bilder

`VARIANTE=pflege node tools/store-bilder.js` erzeugt die Bilder der Pflege-App (Deutsch): vorher `VARIANTE=pflege npm run build:app`.
Die Bilder liegen **nicht im Repo** (`store-bilder/` steht in `.gitignore`); `AUSGABE=<Ordner>` legt sie woanders ab.

| Format | Größe | Bilder |
|---|---|---|
| Google Play | 1080 × 1920 | 8 |
| iPhone 6,9 Zoll | 1320 × 2868 | 9 |
| iPhone 6,5 Zoll | 1242 × 2688 | 9 |
| dazu | `play-symbol-512.png`, `logo-1024.png`, `play-werbegrafik-1024x500.png` | Symbol in Pflege-Blau mit Herz |

Motive: Startseite mit zwei Einstiegen · „Ich brauche selbst Hilfe“ · Ergebnis „Welche Hilfen stehen mir zu?“ · Pflegegrad einschätzen (eine Frage) · Was zahlt die Pflegekasse? ·
Hilfen für pflegende Angehörige · Brief bekommen · Daten bleiben bei Ihnen (Einstellungen → Sicherheit und Daten) · nur iOS: Arabisch.
Musterdaten (Musterhaushalt, Muster-PLZ 04109 Leipzig), keine echten Personen, keine Wappen und Behördenlogos, kein Bild mit Widerspruchsbegründung, kein Preis.
Vor dem Hochladen jedes Bild ansehen. Wird die Bedienung geändert (andere Arbeitszweige vom 05.12.2026), Bilder neu erzeugen.

## Offen

| Punkt | Wer |
|---|---|
| Anwaltsprüfung der Texte (A5, P1–P8), danach erst eintragen | David / Anwalt |
| Kategorie, Preis, Versionsnummer zum Start | David |
| „11 Sprachen“ erst richtig, wenn Paschtu und Somali in der Pflege-App ausgeblendet sind | Claude (anderer Arbeitszweig) |
| Netzmitschnitt der Pflege-Test-App, mit Vorlesen; danach Datensicherheit ausfüllen | Claude nach Freigabe der Workflows |
| Muttersprachliche Prüfung der 10 Übersetzungen | David |
| Apple: Frage zu medizinischen Informationen im Alters-Fragebogen, Erklärung zu Gesundheits-Apps bei Google | David nach P3 |

# Texte zum Einfügen

---

## Deutsch (`de`)

### Google Play und App Store: App-Name (max. 30)

```
SoLo Pflege & Rente
```
(19 Zeichen)

### Google Play: Kurzbeschreibung (max. 80)

```
Pflegegrad, Rente, Grundsicherung: Hilfen finden. Offline, mit Vorlesen.
```
(72 Zeichen)

### Beschreibung, Google Play und App Store (max. 4.000)

```
Hilfe bei Pflege und Geld im Alter – für Sie und für pflegende Angehörige. SoLo Pflege & Rente zeigt, welche Leistungen in Frage kommen und wo Sie sie beantragen. Offline, ohne Konto, mit großer Schrift und Vorlesen.

✓ Zwei klare Wege: „Ich brauche selbst Hilfe“ und „Ich pflege einen Angehörigen“
✓ Ihre Daten bleiben auf Ihrem Gerät
✓ Vorlesen und große Schrift

Welche Hilfen stehen mir zu?
Wenige Fragen, eine Frage pro Seite. Sie sehen, was wahrscheinlich, möglich oder unwahrscheinlich ist, meist mit ungefährem Betrag, den nächsten Schritten und den nötigen Unterlagen. Zum Beispiel: Pflegegeld und weitere Leistungen der Pflegekasse, Hilfe zur Pflege, Grundsicherung im Alter und bei Erwerbsminderung, Wohngeld, Erwerbsminderungsrente, Schwerbehindertenausweis, Befreiung vom Rundfunkbeitrag und von Zuzahlungen.

Pflegegrad einschätzen
Sie beantworten Fragen zum Alltag. Die App zählt die Punkte nach den gesetzlichen Regeln und zeigt, welcher Pflegegrad sich nach Ihren Angaben ergäbe. Den Pflegegrad legt die Pflegekasse nach einer Begutachtung fest.

Was zahlt die Pflegekasse?
Leistungen je Pflegegrad, verständlich erklärt. Dazu: Pflegegrad beantragen, Schritt für Schritt.

Für pflegende Angehörige
Auszeit und Entlastung, Pflege und Beruf, Rente für Pflegende.

Ich habe einen Brief bekommen
Brief von der Pflegekasse, der Rentenversicherung oder einem Amt: Die App erklärt den Brief, zeigt Stellen, die Sie von einer Beratung prüfen lassen sollten, und merkt die Frist, auf Wunsch mit Erinnerung.

Wo muss ich hin?
Mit Ihrer Postleitzahl nennt die App für viele Leistungen die zuständige Stelle mit Anschrift, in ganz Deutschland und ohne Internet. Wo die Stelle nicht sicher feststeht, nennt die App die Art der Stelle.

Leicht zu bedienen
Anrede „Sie“, große Schrift, große Knöpfe, heller und dunkler Modus, Telefonnummern zum Antippen. Auf Wunsch liest die Stimme Ihres Geräts die Seite vor, wenn es eine Stimme für die Sprache hat. 11 Sprachen: Deutsch, Englisch, Türkisch, Arabisch, Russisch, Ukrainisch, Polnisch, Rumänisch, Französisch, Farsi und Dari, dazu Einfache Sprache. Amtsbegriffe bleiben deutsch.

Ihre Daten bleiben bei Ihnen
Kein Konto, keine Werbung, kein Tracking. Die App rechnet und speichert offline auf Ihrem Gerät, verschlüsselt. Auch Briefe und Gutachten werden nur auf dem Gerät gelesen.

Rechtsstand 2026. Die Regeln werden jedes Jahr zum Jahreswechsel geprüft und per Update aktualisiert. Einige Landesleistungen (z. B. Blindengeld) rechnet die App bisher nach den Regeln in Bayern; für andere Länder sagt die App das dazu.

Wichtig: Die App ist eine Orientierung zu Sozialleistungen. Sie ist keine Rechtsberatung und keine medizinische Beratung. Sie stellt keine Diagnose und plant keine Pflege. Es entscheidet immer die Kasse oder das Amt.

Quellen: gesetze-im-internet.de, bundesgesundheitsministerium.de, deutsche-rentenversicherung.de, bmas.de. SoLo Pflege & Rente ist keine App einer Behörde oder Kasse.
```
(2.956 Zeichen)

### Neuigkeiten / Neu in dieser Version (max. 500)

```
Erste Version von SoLo Pflege & Rente: Hilfen bei Pflege und im Alter finden, Pflegegrad einschätzen, Leistungen der Pflegekasse, Hilfen für pflegende Angehörige, Briefe verstehen und Fristen merken. Mit großer Schrift und Vorlesen (Stimme Ihres Geräts, Einstellungen → Anzeige und Sprache).
```
(291 Zeichen)

### App Store: Untertitel (max. 30)

```
Pflegegrad, Hilfen im Alter
```
(27 Zeichen)

### App Store: Schlüsselwörter (max. 100)

```
Pflegegeld,Pflegekasse,Grundsicherung,Wohngeld,Angehörige,Erwerbsminderung,Antrag,Senioren,Vorlesen
```
(99 Zeichen)

### App Store: Werbetext (max. 170)

```
Hilfe bei Pflege und Geld im Alter: Leistungen finden, Pflegegrad einschätzen, Briefe verstehen. Offline, ohne Konto, mit großer Schrift und Vorlesen.
```
(150 Zeichen)

---

## Englisch (`en`)

### Google Play und App Store: App-Name (max. 30)

```
SoLo Pflege & Rente
```
(19 Zeichen)

### Google Play: Kurzbeschreibung (max. 80)

```
Care level, pension, basic income in Germany. Offline, with read-aloud.
```
(71 Zeichen)

### Beschreibung, Google Play und App Store (max. 4.000)

```
Help with care and money in old age in Germany – for you and for family carers. SoLo Pflege & Rente shows which benefits may apply and where to apply. Offline, no account, large text and read-aloud.

✓ Two clear paths: “I need help myself” and “I care for a family member”
✓ Your data stays on your device
✓ Read-aloud and large text

Which benefits can I get?
A few questions, one per page. You see what is likely, possible or unlikely, usually with an approximate amount, the next steps and the documents you need. For example: care allowance (Pflegegeld) and other benefits of the care insurance fund (Pflegekasse), help with care (Hilfe zur Pflege), basic income in old age and with reduced earning capacity (Grundsicherung), housing benefit (Wohngeld), reduced earning capacity pension (Erwerbsminderungsrente), the disabled person's pass (Schwerbehindertenausweis), exemption from the broadcasting fee and from co-payments.

Estimate the care level
You answer questions about everyday life. The app adds up the points under the statutory rules and shows which care level (Pflegegrad) would result from your answers. The care level is set by the care insurance fund after an assessment.

What does the care insurance fund pay?
Benefits for each care level, explained simply. Plus: applying for a care level, step by step.

For family carers
Time off and relief, care and work, pension for carers.

I got a letter
A letter from the care insurance fund, the pension insurance or an office: the app explains the letter, shows points you should have checked by an advice centre and remembers the deadline, with a reminder if you like.

Where do I go?
With your postcode the app names the office in charge with its address for many benefits, across Germany and without internet. Where the office is not certain, the app names the type of office.

Easy to use
Formal address, large text, large buttons, light and dark mode, phone numbers you can tap. If you like, your device's voice reads the page aloud, if it has a voice for the language. 11 languages: German, English, Turkish, Arabic, Russian, Ukrainian, Polish, Romanian, French, Farsi and Dari, plus plain German. Official terms stay in German. Translations may contain errors.

Your data stays with you
No account, no ads, no tracking. The app calculates and stores offline on your device, encrypted. Letters and assessments are read on the device only.

Legal status 2026. The rules are checked every year at the turn of the year and updated. Some state benefits (e.g. the allowance for blind people) are calculated under Bavarian rules so far; the app says so for other states.

Important: the app gives orientation on social benefits. It is not legal advice and not medical advice. It makes no diagnosis and does not plan care. The fund or the office always decides.

Sources: gesetze-im-internet.de, bundesgesundheitsministerium.de, deutsche-rentenversicherung.de, bmas.de. SoLo Pflege & Rente is not an app of a public authority or an insurance fund.
```
(3.012 Zeichen)

### Neuigkeiten / Neu in dieser Version (max. 500)

```
First version of SoLo Pflege & Rente: find benefits for care and old age, estimate the care level, benefits of the care insurance fund, help for family carers, understand letters and remember deadlines. With large text and read-aloud (your device's voice, Einstellungen → Anzeige und Sprache).
```
(293 Zeichen)

### App Store: Untertitel (max. 30)

```
Care level & help in old age
```
(28 Zeichen)

### App Store: Schlüsselwörter (max. 100)

```
Pflegegeld,Pflegegrad,Grundsicherung,Wohngeld,carer,pension,Germany,benefits,senior,read aloud
```
(94 Zeichen)

### App Store: Werbetext (max. 170)

```
Help with care and money in old age in Germany: find benefits, estimate the care level, understand letters. Offline, no account, large text and read-aloud.
```
(155 Zeichen)

---

## Türkisch (`tr`)

### Google Play und App Store: App-Name (max. 30)

```
SoLo Pflege & Rente
```
(19 Zeichen)

### Google Play: Kurzbeschreibung (max. 80)

```
Bakım derecesi, emeklilik, temel güvence. Çevrimdışı, sesli okuma ile.
```
(70 Zeichen)

### Beschreibung, Google Play und App Store (max. 4.000)

```
Almanya'da bakım ve yaşlılıkta geçim için yardım – sizin için ve yakınına bakanlar için. SoLo Pflege & Rente hangi yardımların söz konusu olabileceğini ve nereye başvuracağınızı gösterir. Çevrimdışı, hesapsız, büyük yazı ve sesli okuma ile.

✓ İki açık yol: “Benim yardıma ihtiyacım var” ve “Bir yakınıma bakıyorum”
✓ Verileriniz cihazınızda kalır
✓ Sesli okuma ve büyük yazı

Hangi yardımları alabilirim?
Az sayıda soru, her sayfada bir soru. Neyin muhtemel, mümkün veya düşük ihtimalli olduğunu görürsünüz; çoğunlukla yaklaşık tutar, sonraki adımlar ve gerekli belgelerle birlikte. Örneğin: bakım parası (Pflegegeld) ve bakım sigortasının (Pflegekasse) diğer yardımları, bakım yardımı (Hilfe zur Pflege), yaşlılıkta ve çalışma gücü azaldığında temel güvence (Grundsicherung), kira yardımı (Wohngeld), malulen emeklilik (Erwerbsminderungsrente), ağır engelli kimliği (Schwerbehindertenausweis), yayın ücretinden ve katkı paylarından muafiyet.

Bakım derecesini tahmin edin
Günlük yaşamla ilgili soruları yanıtlarsınız. Uygulama puanları yasal kurallara göre toplar ve yanıtlarınıza göre hangi bakım derecesinin (Pflegegrad) çıkacağını gösterir. Bakım derecesini, bir değerlendirmeden sonra bakım sigortası belirler.

Bakım sigortası ne öder?
Her bakım derecesi için yardımlar, anlaşılır biçimde. Ayrıca: bakım derecesi başvurusu, adım adım.

Yakınına bakanlar için
Mola ve destek, bakım ve iş, bakım verenler için emeklilik.

Bir mektup aldım
Bakım sigortasından, emeklilik sigortasından veya bir daireden mektup: Uygulama mektubu açıklar, bir danışma merkezine kontrol ettirmeniz gereken yerleri gösterir ve süreyi kaydeder; isterseniz hatırlatma ile.

Nereye gitmeliyim?
Posta kodunuzla uygulama, birçok yardım için yetkili kurumu adresiyle birlikte gösterir; tüm Almanya'da ve internetsiz. Kurum kesin değilse uygulama kurumun türünü söyler.

Kullanımı kolay
“Siz” hitabı, büyük yazı, büyük düğmeler, açık ve koyu mod, dokunulabilir telefon numaraları. İsterseniz cihazınızın sesi sayfayı okur; cihazda o dil için ses varsa. 11 dil: Almanca, İngilizce, Türkçe, Arapça, Rusça, Ukraynaca, Lehçe, Rumence, Fransızca, Farsça ve Darice, ayrıca kolay Almanca. Resmî terimler Almanca kalır. Çevirilerde hata olabilir.

Verileriniz sizde kalır
Hesap yok, reklam yok, izleme yok. Uygulama cihazınızda çevrimdışı hesaplar ve şifreli olarak saklar. Mektuplar ve raporlar da yalnızca cihazda okunur.

Hukuki durum 2026. Kurallar her yıl yılbaşında kontrol edilir ve güncellenir. Bazı eyalet yardımları (ör. körlük parası) şimdilik Bavyera kurallarına göre hesaplanır; diğer eyaletler için uygulama bunu belirtir.

Önemli: Uygulama sosyal yardımlar hakkında bir yön göstericidir. Hukuki danışmanlık değildir ve tıbbi danışmanlık değildir. Teşhis koymaz ve bakım planlamaz. Kararı her zaman sigorta veya daire verir.

Kaynaklar: gesetze-im-internet.de, bundesgesundheitsministerium.de, deutsche-rentenversicherung.de, bmas.de. SoLo Pflege & Rente bir resmî kurumun veya sigortanın uygulaması değildir.
```
(2.991 Zeichen)

### Neuigkeiten / Neu in dieser Version (max. 500)

```
SoLo Pflege & Rente'nin ilk sürümü: bakım ve yaşlılık için yardımları bulun, bakım derecesini tahmin edin, bakım sigortasının yardımları, yakınına bakanlar için destek, mektupları anlayın ve süreleri kaydedin. Büyük yazı ve sesli okuma ile (cihazınızın sesi, Einstellungen → Anzeige und Sprache).
```
(296 Zeichen)

### App Store: Untertitel (max. 30)

```
Bakım derecesi ve yardımlar
```
(27 Zeichen)

### App Store: Schlüsselwörter (max. 100)

```
Pflegegeld,Pflegegrad,Grundsicherung,Wohngeld,bakım,emeklilik,Almanya,yardım,yaşlı,sesli okuma
```
(94 Zeichen)

### App Store: Werbetext (max. 170)

```
Almanya'da bakım ve yaşlılıkta geçim için yardım: yardımları bulun, bakım derecesini tahmin edin, mektupları anlayın. Çevrimdışı, hesapsız, sesli okuma ile.
```
(156 Zeichen)

---

## Arabisch (`ar`)

### Google Play und App Store: App-Name (max. 30)

```
SoLo Pflege & Rente
```
(19 Zeichen)

### Google Play: Kurzbeschreibung (max. 80)

```
درجة الرعاية، التقاعد، الضمان الأساسي في ألمانيا. بدون إنترنت، مع القراءة بصوت.
```
(79 Zeichen)

### Beschreibung, Google Play und App Store (max. 4.000)

```
مساعدة في الرعاية والمال في سن الشيخوخة في ألمانيا – لكم ولمن يرعى أحد أقاربه. يعرض SoLo Pflege & Rente المساعدات التي قد تنطبق عليكم وأين تقدمون الطلب. بدون إنترنت، بدون حساب، بخط كبير ومع القراءة بصوت عالٍ.

✓ طريقان واضحان: «أنا أحتاج إلى المساعدة» و«أرعى أحد أقاربي»
✓ بياناتكم تبقى على جهازكم
✓ قراءة بصوت عالٍ وخط كبير

ما المساعدات التي يحق لي الحصول عليها؟
أسئلة قليلة، سؤال واحد في كل صفحة. ترون ما هو مرجَّح أو ممكن أو غير مرجَّح، وغالباً مع مبلغ تقريبي والخطوات التالية والمستندات المطلوبة. مثلاً: بدل الرعاية (Pflegegeld) ومساعدات أخرى من صندوق الرعاية (Pflegekasse)، المساعدة في الرعاية (Hilfe zur Pflege)، الضمان الأساسي في الشيخوخة وعند نقص القدرة على العمل (Grundsicherung)، إعانة السكن (Wohngeld)، معاش نقص القدرة على العمل (Erwerbsminderungsrente)، بطاقة ذوي الإعاقة الشديدة (Schwerbehindertenausweis)، الإعفاء من رسوم البث ومن المساهمات المالية.

تقدير درجة الرعاية
تجيبون عن أسئلة حول الحياة اليومية. يجمع التطبيق النقاط وفق القواعد القانونية ويعرض درجة الرعاية (Pflegegrad) التي قد تنتج عن إجاباتكم. درجة الرعاية يحددها صندوق الرعاية بعد التقييم.

ماذا يدفع صندوق الرعاية؟
المساعدات لكل درجة رعاية، بشرح مبسط. وأيضاً: طلب درجة الرعاية خطوة بخطوة.

لمن يرعى أحد أقاربه
استراحة وتخفيف، الرعاية والعمل، التقاعد لمقدمي الرعاية.

وصلتني رسالة
رسالة من صندوق الرعاية أو تأمين التقاعد أو دائرة حكومية: يشرح التطبيق الرسالة، ويعرض المواضع التي ينبغي أن يراجعها مركز استشارات، ويحفظ الموعد النهائي، مع تذكير إن رغبتم.

إلى أين أذهب؟
برمزكم البريدي يذكر التطبيق الجهة المختصة مع عنوانها لكثير من المساعدات، في كل ألمانيا وبدون إنترنت. إذا لم تكن الجهة مؤكدة، يذكر التطبيق نوع الجهة.

سهل الاستخدام
مخاطبة رسمية، خط كبير، أزرار كبيرة، وضع فاتح وداكن، أرقام هاتف يمكن النقر عليها. إن رغبتم يقرأ صوت جهازكم الصفحة، إذا كان في الجهاز صوت لهذه اللغة. 11 لغة: الألمانية، الإنجليزية، التركية، العربية، الروسية، الأوكرانية، البولندية، الرومانية، الفرنسية، الفارسية والدرية، إضافة إلى الألمانية المبسطة. المصطلحات الرسمية تبقى بالألمانية. قد تحتوي الترجمات على أخطاء.

بياناتكم تبقى عندكم
لا حساب، لا إعلانات، لا تتبع. التطبيق يحسب ويحفظ على جهازكم بدون إنترنت وبشكل مشفَّر. الرسائل والتقارير تُقرأ على الجهاز فقط.

الوضع القانوني 2026. تُراجَع القواعد كل عام عند رأس السنة وتُحدَّث. بعض مساعدات الولايات (مثل بدل المكفوفين) تُحسب حتى الآن وفق قواعد بافاريا؛ ويذكر التطبيق ذلك للولايات الأخرى.

مهم: التطبيق توجيه حول المساعدات الاجتماعية. وليس استشارة قانونية وليس استشارة طبية. لا يضع تشخيصاً ولا يخطط للرعاية. القرار دائماً للصندوق أو للدائرة.

المصادر: gesetze-im-internet.de, bundesgesundheitsministerium.de, deutsche-rentenversicherung.de, bmas.de. SoLo Pflege & Rente ليس تطبيقاً لجهة حكومية أو لصندوق تأمين.
```
(2.617 Zeichen)

### Neuigkeiten / Neu in dieser Version (max. 500)

```
الإصدار الأول من SoLo Pflege & Rente: العثور على مساعدات الرعاية والشيخوخة، تقدير درجة الرعاية، مساعدات صندوق الرعاية، دعم لمن يرعى أحد أقاربه، فهم الرسائل وحفظ المواعيد. بخط كبير ومع القراءة بصوت عالٍ (صوت جهازكم، Einstellungen ← Anzeige und Sprache).
```
(252 Zeichen)

### App Store: Untertitel (max. 30)

```
درجة الرعاية ومساعدات الشيخوخة
```
(30 Zeichen)

### App Store: Schlüsselwörter (max. 100)

```
Pflegegeld,Pflegegrad,Grundsicherung,Wohngeld,رعاية,تقاعد,ألمانيا,مساعدات,كبار السن
```
(83 Zeichen)

### App Store: Werbetext (max. 170)

```
مساعدة في الرعاية والمال في الشيخوخة في ألمانيا: اعثروا على المساعدات، قدّروا درجة الرعاية، افهموا الرسائل. بدون إنترنت، بدون حساب، مع القراءة بصوت عالٍ.
```
(153 Zeichen)

---

## Russisch (`ru`)

### Google Play und App Store: App-Name (max. 30)

```
SoLo Pflege & Rente
```
(19 Zeichen)

### Google Play: Kurzbeschreibung (max. 80)

```
Степень ухода, пенсия, базовое обеспечение. Офлайн, с чтением вслух.
```
(68 Zeichen)

### Beschreibung, Google Play und App Store (max. 4.000)

```
Помощь по уходу и деньгам в пожилом возрасте в Германии – для вас и для тех, кто ухаживает за близкими. SoLo Pflege & Rente показывает, какие выплаты возможны и куда подавать заявление. Офлайн, без аккаунта, с крупным шрифтом и чтением вслух.

✓ Два понятных пути: «Помощь нужна мне» и «Я ухаживаю за родственником»
✓ ваши данные остаются на вашем устройстве
✓ Чтение вслух и крупный шрифт

Какая помощь мне положена?
Немного вопросов, по одному на странице. Вы видите, что вероятно, возможно или маловероятно, обычно с примерной суммой, следующими шагами и нужными документами. Например: пособие по уходу (Pflegegeld) и другие выплаты кассы по уходу (Pflegekasse), помощь по уходу (Hilfe zur Pflege), базовое обеспечение в старости и при снижении трудоспособности (Grundsicherung), жилищное пособие (Wohngeld), пенсия по снижению трудоспособности (Erwerbsminderungsrente), удостоверение инвалида (Schwerbehindertenausweis), освобождение от сбора за телерадиовещание и от доплат.

Оценить степень ухода
Вы отвечаете на вопросы о повседневной жизни. Приложение считает баллы по правилам закона и показывает, какая степень ухода (Pflegegrad) получилась бы по вашим ответам. Степень ухода устанавливает касса по уходу после освидетельствования.

Что платит касса по уходу?
Выплаты для каждой степени ухода, простыми словами. А также: заявление на степень ухода, шаг за шагом.

Для ухаживающих близких
Отдых и разгрузка, уход и работа, пенсия для ухаживающих.

Я получил письмо
Письмо от кассы по уходу, пенсионного страхования или ведомства: приложение объясняет письмо, показывает места, которые стоит проверить в консультации, и запоминает срок, при желании с напоминанием.

Куда обращаться?
По почтовому индексу приложение называет ответственное учреждение с адресом для многих выплат, по всей Германии и без интернета. Если учреждение точно не известно, приложение называет вид учреждения.

Просто пользоваться
Обращение на «вы», крупный шрифт, большие кнопки, светлый и тёмный режим, номера телефонов для нажатия. При желании голос вашего устройства читает страницу вслух, если в устройстве есть голос для этого языка. 11 языков: немецкий, английский, турецкий, арабский, русский, украинский, польский, румынский, французский, фарси и дари, а также простой немецкий. Официальные термины остаются на немецком. В переводах возможны ошибки.

Ваши данные остаются у вас
Без аккаунта, без рекламы, без отслеживания. Приложение считает и хранит данные офлайн на вашем устройстве, в зашифрованном виде. Письма и заключения читаются только на устройстве.

Правовое состояние: 2026. Правила проверяются каждый год к началу года и обновляются. Некоторые земельные выплаты (например, пособие для слепых) пока считаются по правилам Баварии; для других земель приложение об этом сообщает.

Важно: приложение даёт ориентир по социальным выплатам. Оно не заменяет ни юридическую консультацию, ни медицинскую консультацию. Оно не ставит диагноз и не планирует уход. Решение всегда принимает касса или ведомство.

Источники: gesetze-im-internet.de, bundesgesundheitsministerium.de, deutsche-rentenversicherung.de, bmas.de. SoLo Pflege & Rente не является приложением государственного органа или кассы.
```
(3.186 Zeichen)

### Neuigkeiten / Neu in dieser Version (max. 500)

```
Первая версия SoLo Pflege & Rente: найти помощь по уходу и в пожилом возрасте, оценить степень ухода, выплаты кассы по уходу, помощь ухаживающим близким, понять письма и запомнить сроки. С крупным шрифтом и чтением вслух (голос вашего устройства, Einstellungen → Anzeige und Sprache).
```
(284 Zeichen)

### App Store: Untertitel (max. 30)

```
Степень ухода и помощь
```
(22 Zeichen)

### App Store: Schlüsselwörter (max. 100)

```
Pflegegeld,Pflegegrad,Grundsicherung,Wohngeld,уход,пенсия,Германия,пособия,пожилые,чтение вслух
```
(95 Zeichen)

### App Store: Werbetext (max. 170)

```
Помощь по уходу и деньгам в пожилом возрасте в Германии: найти выплаты, оценить степень ухода, понять письма. Офлайн, без аккаунта, с чтением вслух.
```
(148 Zeichen)

---

## Ukrainisch (`uk`)

### Google Play und App Store: App-Name (max. 30)

```
SoLo Pflege & Rente
```
(19 Zeichen)

### Google Play: Kurzbeschreibung (max. 80)

```
Ступінь догляду, пенсія, базове забезпечення. Офлайн, із читанням уголос.
```
(73 Zeichen)

### Beschreibung, Google Play und App Store (max. 4.000)

```
Допомога з доглядом і грошима в літньому віці в Німеччині – для вас і для тих, хто доглядає близьких. SoLo Pflege & Rente показує, які виплати можливі та куди подавати заяву. Офлайн, без облікового запису, з великим шрифтом і читанням уголос.

✓ Два зрозумілі шляхи: «Допомога потрібна мені» і «Я доглядаю за родичем»
✓ ваші дані залишаються на вашому пристрої
✓ Читання вголос і великий шрифт

Яка допомога мені належить?
Небагато запитань, по одному на сторінці. Ви бачите, що ймовірно, можливо або малоймовірно, зазвичай з приблизною сумою, наступними кроками та потрібними документами. Наприклад: допомога з догляду (Pflegegeld) та інші виплати каси догляду (Pflegekasse), допомога на догляд (Hilfe zur Pflege), базове забезпечення в старості та при зниженій працездатності (Grundsicherung), житлова допомога (Wohngeld), пенсія через знижену працездатність (Erwerbsminderungsrente), посвідчення особи з тяжкою інвалідністю (Schwerbehindertenausweis), звільнення від збору за мовлення та від доплат.

Оцінити ступінь догляду
Ви відповідаєте на запитання про повсякденне життя. Застосунок рахує бали за правилами закону і показує, який ступінь догляду (Pflegegrad) вийшов би за вашими відповідями. Ступінь догляду встановлює каса догляду після огляду.

Що платить каса догляду?
Виплати для кожного ступеня догляду, простими словами. А також: заява на ступінь догляду, крок за кроком.

Для тих, хто доглядає близьких
Відпочинок і розвантаження, догляд і робота, пенсія для доглядальників.

Я отримав лист
Лист від каси догляду, пенсійного страхування чи відомства: застосунок пояснює лист, показує місця, які варто перевірити в консультації, і запам'ятовує строк, за бажанням із нагадуванням.

Куди звертатися?
За поштовим індексом застосунок називає відповідальну установу з адресою для багатьох виплат, по всій Німеччині та без інтернету. Якщо установа точно не відома, застосунок називає вид установи.

Просто користуватися
Звертання на «ви», великий шрифт, великі кнопки, світлий і темний режим, номери телефонів для натискання. За бажанням голос вашого пристрою читає сторінку вголос, якщо в пристрої є голос для цієї мови. 11 мов: німецька, англійська, турецька, арабська, російська, українська, польська, румунська, французька, фарсі та дарі, а також проста німецька. Офіційні терміни залишаються німецькою. У перекладах можливі помилки.

Ваші дані залишаються у вас
Без облікового запису, без реклами, без відстеження. Застосунок рахує і зберігає дані офлайн на вашому пристрої, у зашифрованому вигляді. Листи та висновки читаються лише на пристрої.

Правовий стан: 2026. Правила перевіряються щороку до початку року та оновлюються. Деякі земельні виплати (наприклад, допомога для незрячих) поки рахуються за правилами Баварії; для інших земель застосунок про це повідомляє.

Важливо: застосунок дає орієнтир щодо соціальних виплат. Він не замінює ні юридичну консультацію, ні медичну консультацію. Він не ставить діагноз і не планує догляд. Рішення завжди ухвалює каса або відомство.

Джерела: gesetze-im-internet.de, bundesgesundheitsministerium.de, deutsche-rentenversicherung.de, bmas.de. SoLo Pflege & Rente не є застосунком державного органу чи каси.
```
(3.165 Zeichen)

### Neuigkeiten / Neu in dieser Version (max. 500)

```
Перша версія SoLo Pflege & Rente: знайти допомогу з догляду та в літньому віці, оцінити ступінь догляду, виплати каси догляду, допомога тим, хто доглядає близьких, зрозуміти листи й запам'ятати строки. З великим шрифтом і читанням уголос (голос вашого пристрою, Einstellungen → Anzeige und Sprache).
```
(299 Zeichen)

### App Store: Untertitel (max. 30)

```
Ступінь догляду й допомога
```
(26 Zeichen)

### App Store: Schlüsselwörter (max. 100)

```
Pflegegeld,Pflegegrad,Grundsicherung,Wohngeld,догляд,пенсія,Німеччина,виплати,літні,читання вголос
```
(98 Zeichen)

### App Store: Werbetext (max. 170)

```
Допомога з доглядом і грошима в літньому віці в Німеччині: знайти виплати, оцінити ступінь догляду, зрозуміти листи. Офлайн, без облікового запису.
```
(147 Zeichen)

---

## Polnisch (`pl`)

### Google Play und App Store: App-Name (max. 30)

```
SoLo Pflege & Rente
```
(19 Zeichen)

### Google Play: Kurzbeschreibung (max. 80)

```
Stopień opieki, emerytura, zabezpieczenie podstawowe. Offline, z czytaniem.
```
(75 Zeichen)

### Beschreibung, Google Play und App Store (max. 4.000)

```
Pomoc w sprawach opieki i pieniędzy na starość w Niemczech – dla Państwa i dla osób opiekujących się bliskimi. SoLo Pflege & Rente pokazuje, jakie świadczenia mogą przysługiwać i gdzie złożyć wniosek. Offline, bez konta, z dużą czcionką i czytaniem na głos.

✓ Dwie jasne drogi: „Potrzebuję pomocy dla siebie” i „Opiekuję się bliską osobą”
✓ Państwa dane zostają na Państwa urządzeniu
✓ Czytanie na głos i duża czcionka

Jaka pomoc mi przysługuje?
Kilka pytań, jedno pytanie na stronie. Widzą Państwo, co jest prawdopodobne, możliwe lub mało prawdopodobne, zwykle z przybliżoną kwotą, kolejnymi krokami i potrzebnymi dokumentami. Na przykład: zasiłek pielęgnacyjny (Pflegegeld) i inne świadczenia kasy opiekuńczej (Pflegekasse), pomoc w opiece (Hilfe zur Pflege), zabezpieczenie podstawowe na starość i przy ograniczonej zdolności do pracy (Grundsicherung), dodatek mieszkaniowy (Wohngeld), renta z tytułu ograniczonej zdolności do pracy (Erwerbsminderungsrente), legitymacja osoby ze znacznym stopniem niepełnosprawności (Schwerbehindertenausweis), zwolnienie z opłaty radiowo-telewizyjnej i z dopłat.

Oszacuj stopień opieki
Odpowiadają Państwo na pytania o codzienne życie. Aplikacja liczy punkty według zasad ustawowych i pokazuje, jaki stopień opieki (Pflegegrad) wynikałby z Państwa odpowiedzi. Stopień opieki ustala kasa opiekuńcza po ocenie.

Co płaci kasa opiekuńcza?
Świadczenia dla każdego stopnia opieki, prostym językiem. Do tego: wniosek o stopień opieki, krok po kroku.

Dla opiekujących się bliskimi
Odpoczynek i odciążenie, opieka i praca, emerytura dla opiekunów.

Dostałem pismo
Pismo z kasy opiekuńczej, ubezpieczenia emerytalnego lub urzędu: aplikacja wyjaśnia pismo, pokazuje miejsca, które warto sprawdzić w poradni, i zapamiętuje termin, na życzenie z przypomnieniem.

Dokąd mam się zgłosić?
Po kodzie pocztowym aplikacja podaje właściwy urząd z adresem dla wielu świadczeń, w całych Niemczech i bez internetu. Gdy urząd nie jest pewny, aplikacja podaje rodzaj urzędu.

Łatwa obsługa
Forma grzecznościowa, duża czcionka, duże przyciski, tryb jasny i ciemny, numery telefonów do dotknięcia. Na życzenie głos Państwa urządzenia czyta stronę na głos, jeśli urządzenie ma głos dla danego języka. 11 języków: niemiecki, angielski, turecki, arabski, rosyjski, ukraiński, polski, rumuński, francuski, farsi i dari, a także prosty niemiecki. Terminy urzędowe pozostają po niemiecku. Tłumaczenia mogą zawierać błędy.

Państwa dane zostają u Państwa
Bez konta, bez reklam, bez śledzenia. Aplikacja liczy i zapisuje dane offline na Państwa urządzeniu, w postaci zaszyfrowanej. Pisma i opinie są odczytywane tylko na urządzeniu.

Stan prawny: 2026. Zasady są sprawdzane co roku na przełomie roku i aktualizowane. Niektóre świadczenia krajów związkowych (np. zasiłek dla niewidomych) są na razie liczone według zasad Bawarii; dla innych krajów związkowych aplikacja o tym informuje.

Ważne: aplikacja daje orientację w świadczeniach socjalnych. Aplikacja nie zastępuje porady prawnej ani porady medycznej. Nie stawia diagnozy i nie planuje opieki. Zawsze decyduje kasa lub urząd.

Źródła: gesetze-im-internet.de, bundesgesundheitsministerium.de, deutsche-rentenversicherung.de, bmas.de. SoLo Pflege & Rente nie jest aplikacją urzędu ani kasy.
```
(3.253 Zeichen)

### Neuigkeiten / Neu in dieser Version (max. 500)

```
Pierwsza wersja SoLo Pflege & Rente: znajdź pomoc w opiece i na starość, oszacuj stopień opieki, świadczenia kasy opiekuńczej, pomoc dla opiekujących się bliskimi, zrozum pisma i zapamiętaj terminy. Z dużą czcionką i czytaniem na głos (głos Państwa urządzenia, Einstellungen → Anzeige und Sprache).
```
(298 Zeichen)

### App Store: Untertitel (max. 30)

```
Stopień opieki i pomoc
```
(22 Zeichen)

### App Store: Schlüsselwörter (max. 100)

```
Pflegegeld,Pflegegrad,Grundsicherung,Wohngeld,opieka,emerytura,Niemcy,zasiłki,seniorzy,czytanie
```
(95 Zeichen)

### App Store: Werbetext (max. 170)

```
Pomoc w sprawach opieki i pieniędzy na starość w Niemczech: znajdź świadczenia, oszacuj stopień opieki, zrozum pisma. Offline, bez konta, z czytaniem na głos.
```
(158 Zeichen)

---

## Rumänisch (`ro`)

### Google Play und App Store: App-Name (max. 30)

```
SoLo Pflege & Rente
```
(19 Zeichen)

### Google Play: Kurzbeschreibung (max. 80)

```
Grad de îngrijire, pensie, venit de bază. Offline, cu citire cu voce tare.
```
(74 Zeichen)

### Beschreibung, Google Play und App Store (max. 4.000)

```
Ajutor pentru îngrijire și bani la bătrânețe în Germania – pentru dumneavoastră și pentru cei care îngrijesc o rudă. SoLo Pflege & Rente arată ce prestații pot fi posibile și unde depuneți cererea. Offline, fără cont, cu text mare și citire cu voce tare.

✓ Două căi clare: „Eu am nevoie de ajutor” și „Îngrijesc o rudă”
✓ Datele dumneavoastră rămân pe dispozitivul dumneavoastră
✓ Citire cu voce tare și text mare

Ce ajutoare mi se cuvin?
Câteva întrebări, câte una pe pagină. Vedeți ce este probabil, posibil sau puțin probabil, de obicei cu o sumă aproximativă, pașii următori și documentele necesare. De exemplu: indemnizația de îngrijire (Pflegegeld) și alte prestații ale casei de îngrijire (Pflegekasse), ajutorul pentru îngrijire (Hilfe zur Pflege), venitul de bază la bătrânețe și la capacitate de muncă redusă (Grundsicherung), ajutorul pentru locuință (Wohngeld), pensia pentru capacitate de muncă redusă (Erwerbsminderungsrente), legitimația pentru persoane cu handicap grav (Schwerbehindertenausweis), scutirea de taxa radio-TV și de coplăți.

Estimați gradul de îngrijire
Răspundeți la întrebări despre viața de zi cu zi. Aplicația adună punctele după regulile legale și arată ce grad de îngrijire (Pflegegrad) ar rezulta din răspunsurile dumneavoastră. Gradul de îngrijire îl stabilește casa de îngrijire după o evaluare.

Ce plătește casa de îngrijire?
Prestațiile pentru fiecare grad de îngrijire, explicate simplu. În plus: cererea pentru gradul de îngrijire, pas cu pas.

Pentru cei care îngrijesc o rudă
Pauză și sprijin, îngrijire și serviciu, pensie pentru îngrijitori.

Am primit o scrisoare
Scrisoare de la casa de îngrijire, de la asigurarea de pensii sau de la o autoritate: aplicația explică scrisoarea, arată punctele pe care ar trebui să le verifice un centru de consiliere și reține termenul, la cerere cu memento.

Unde trebuie să merg?
Cu codul poștal, aplicația numește pentru multe prestații instituția competentă cu adresă, în toată Germania și fără internet. Unde instituția nu este sigură, aplicația numește tipul instituției.

Ușor de folosit
Adresare politicoasă, text mare, butoane mari, mod luminos și întunecat, numere de telefon pe care se poate apăsa. La cerere, vocea dispozitivului dumneavoastră citește pagina, dacă dispozitivul are o voce pentru limba respectivă. 11 limbi: germană, engleză, turcă, arabă, rusă, ucraineană, poloneză, română, franceză, farsi și dari, plus germană simplă. Termenii oficiali rămân în germană. Traducerile pot conține greșeli.

Datele dumneavoastră rămân la dumneavoastră
Fără cont, fără reclame, fără urmărire. Aplicația calculează și salvează offline pe dispozitivul dumneavoastră, criptat. Scrisorile și evaluările sunt citite doar pe dispozitiv.

Situația juridică: 2026. Regulile sunt verificate în fiecare an la trecerea dintre ani și actualizate. Unele prestații ale landurilor (de ex. indemnizația pentru nevăzători) sunt calculate deocamdată după regulile din Bavaria; pentru alte landuri aplicația spune acest lucru.

Important: aplicația oferă o orientare privind prestațiile sociale. Nu este consultanță juridică și nu este consultanță medicală. Nu pune diagnostic și nu planifică îngrijirea. Decide întotdeauna casa sau autoritatea.

Surse: gesetze-im-internet.de, bundesgesundheitsministerium.de, deutsche-rentenversicherung.de, bmas.de. SoLo Pflege & Rente nu este aplicația unei autorități sau a unei case de asigurări.
```
(3.414 Zeichen)

### Neuigkeiten / Neu in dieser Version (max. 500)

```
Prima versiune SoLo Pflege & Rente: găsiți ajutoare pentru îngrijire și bătrânețe, estimați gradul de îngrijire, prestațiile casei de îngrijire, sprijin pentru cei care îngrijesc o rudă, înțelegeți scrisorile și rețineți termenele. Cu text mare și citire cu voce tare (vocea dispozitivului, Einstellungen → Anzeige und Sprache).
```
(328 Zeichen)

### App Store: Untertitel (max. 30)

```
Grad de îngrijire și ajutoare
```
(29 Zeichen)

### App Store: Schlüsselwörter (max. 100)

```
Pflegegeld,Pflegegrad,Grundsicherung,Wohngeld,îngrijire,pensie,Germania,ajutoare,seniori,citire
```
(95 Zeichen)

### App Store: Werbetext (max. 170)

```
Ajutor pentru îngrijire și bani la bătrânețe în Germania: găsiți prestații, estimați gradul de îngrijire, înțelegeți scrisorile. Offline, fără cont.
```
(148 Zeichen)

---

## Französisch (`fr`)

### Google Play und App Store: App-Name (max. 30)

```
SoLo Pflege & Rente
```
(19 Zeichen)

### Google Play: Kurzbeschreibung (max. 80)

```
Degré de soins, retraite, minimum vieillesse. Hors ligne, lecture à voix haute.
```
(79 Zeichen)

### Beschreibung, Google Play und App Store (max. 4.000)

```
De l'aide pour les soins et l'argent à un âge avancé en Allemagne – pour vous et pour les proches aidants. SoLo Pflege & Rente montre quelles prestations peuvent entrer en ligne de compte et où faire la demande. Hors ligne, sans compte, avec grands caractères et lecture à voix haute.

✓ Deux chemins clairs : « J'ai besoin d'aide pour moi » et « Je m'occupe d'un proche »
✓ Vos données restent sur votre appareil
✓ Lecture à voix haute et grands caractères

Quelles aides puis-je obtenir ?
Peu de questions, une par page. Vous voyez ce qui est probable, possible ou peu probable, le plus souvent avec un montant approximatif, les prochaines étapes et les documents nécessaires. Par exemple : l'allocation de soins (Pflegegeld) et d'autres prestations de la caisse de soins (Pflegekasse), l'aide aux soins (Hilfe zur Pflege), le minimum vieillesse et en cas de capacité de travail réduite (Grundsicherung), l'aide au logement (Wohngeld), la pension pour capacité de travail réduite (Erwerbsminderungsrente), la carte de personne gravement handicapée (Schwerbehindertenausweis), l'exonération de la redevance audiovisuelle et des participations aux frais.

Estimer le degré de soins
Vous répondez à des questions sur la vie quotidienne. L'application additionne les points selon les règles légales et montre quel degré de soins (Pflegegrad) résulterait de vos réponses. Le degré de soins est fixé par la caisse de soins après une évaluation.

Que paie la caisse de soins ?
Les prestations pour chaque degré de soins, expliquées simplement. En plus : demander un degré de soins, étape par étape.

Pour les proches aidants
Répit et soutien, soins et travail, retraite des aidants.

J'ai reçu un courrier
Courrier de la caisse de soins, de l'assurance retraite ou d'une administration : l'application explique le courrier, montre les points à faire vérifier par un centre de conseil et retient le délai, avec rappel si vous le souhaitez.

Où dois-je m'adresser ?
Avec votre code postal, l'application indique pour de nombreuses prestations le service compétent avec son adresse, dans toute l'Allemagne et sans internet. Si le service n'est pas certain, l'application indique le type de service.

Facile à utiliser
Vouvoiement, grands caractères, grands boutons, mode clair et sombre, numéros de téléphone à toucher. Si vous le souhaitez, la voix de votre appareil lit la page, si l'appareil a une voix pour la langue. 11 langues : allemand, anglais, turc, arabe, russe, ukrainien, polonais, roumain, français, farsi et dari, plus l'allemand simplifié. Les termes officiels restent en allemand. Les traductions peuvent contenir des erreurs.

Vos données restent chez vous
Pas de compte, pas de publicité, pas de suivi. L'application calcule et enregistre hors ligne sur votre appareil, de façon chiffrée. Les courriers et les expertises sont lus uniquement sur l'appareil.

État du droit : 2026. Les règles sont vérifiées chaque année au changement d'année et mises à jour. Certaines prestations des Länder (p. ex. l'allocation pour personnes aveugles) sont pour l'instant calculées selon les règles de la Bavière ; pour les autres Länder, l'application le signale.

Important : l'application donne une orientation sur les prestations sociales. Ce n'est pas un conseil juridique ni un conseil médical. Elle ne pose aucun diagnostic et ne planifie pas les soins. C'est toujours la caisse ou l'administration qui décide.

Sources : gesetze-im-internet.de, bundesgesundheitsministerium.de, deutsche-rentenversicherung.de, bmas.de. SoLo Pflege & Rente n'est pas l'application d'une administration ou d'une caisse.
```
(3.604 Zeichen)

### Neuigkeiten / Neu in dieser Version (max. 500)

```
Première version de SoLo Pflege & Rente : trouver des aides pour les soins et la vieillesse, estimer le degré de soins, prestations de la caisse de soins, soutien aux proches aidants, comprendre les courriers et retenir les délais. Avec grands caractères et lecture à voix haute (voix de votre appareil, Einstellungen → Anzeige und Sprache).
```
(341 Zeichen)

### App Store: Untertitel (max. 30)

```
Degré de soins et aides
```
(23 Zeichen)

### App Store: Schlüsselwörter (max. 100)

```
Pflegegeld,Pflegegrad,Grundsicherung,Wohngeld,soins,retraite,Allemagne,aides,seniors,aidant
```
(91 Zeichen)

### App Store: Werbetext (max. 170)

```
De l'aide pour les soins et l'argent à un âge avancé en Allemagne : trouver des prestations, estimer le degré de soins, comprendre les courriers. Hors ligne.
```
(157 Zeichen)

---

## Farsi (`fa`)

### Google Play und App Store: App-Name (max. 30)

```
SoLo Pflege & Rente
```
(19 Zeichen)

### Google Play: Kurzbeschreibung (max. 80)

```
درجهٔ مراقبت، بازنشستگی، تأمین پایه در آلمان. آفلاین، با خواندن با صدا.
```
(71 Zeichen)

### Beschreibung, Google Play (max. 4.000)

```
کمک برای مراقبت و پول در دوران سالمندی در آلمان – برای شما و برای کسانی که از یکی از بستگان خود مراقبت می‌کنند. SoLo Pflege & Rente نشان می‌دهد کدام کمک‌ها ممکن است به شما تعلق بگیرد و کجا درخواست بدهید. آفلاین، بدون حساب کاربری، با خط بزرگ و خواندن با صدای بلند.

✓ دو راه روشن: «خودم به کمک نیاز دارم» و «از یکی از اعضای خانواده‌ام مراقبت می‌کنم»
✓ اطلاعات شما روی دستگاه خودتان می‌ماند
✓ خواندن با صدای بلند و خط بزرگ

چه کمک‌هایی به من تعلق می‌گیرد؟
چند پرسش، در هر صفحه یک پرسش. می‌بینید چه چیزی محتمل، ممکن یا کم‌احتمال است، بیشتر وقت‌ها با مبلغ تقریبی، گام‌های بعدی و مدارک لازم. برای نمونه: پول مراقبت (Pflegegeld) و کمک‌های دیگر صندوق مراقبت (Pflegekasse)، کمک برای مراقبت (Hilfe zur Pflege)، تأمین پایه در سالمندی و هنگام کاهش توان کار (Grundsicherung)، کمک‌هزینهٔ مسکن (Wohngeld)، مستمری کاهش توان کار (Erwerbsminderungsrente)، کارت معلولیت شدید (Schwerbehindertenausweis)، معافیت از هزینهٔ رادیو و تلویزیون و از پرداخت‌های اضافی.

برآورد درجهٔ مراقبت
شما به پرسش‌هایی دربارهٔ زندگی روزمره پاسخ می‌دهید. برنامه امتیازها را طبق قواعد قانونی جمع می‌کند و نشان می‌دهد با پاسخ‌های شما چه درجهٔ مراقبتی (Pflegegrad) به دست می‌آید. درجهٔ مراقبت را صندوق مراقبت پس از ارزیابی تعیین می‌کند.

صندوق مراقبت چه می‌پردازد؟
کمک‌ها برای هر درجهٔ مراقبت، به زبان ساده. همچنین: درخواست درجهٔ مراقبت، گام به گام.

برای مراقبان خانوادگی
استراحت و سبک‌شدن بار، مراقبت و کار، بازنشستگی برای مراقبان.

نامه‌ای دریافت کرده‌ام
نامه از صندوق مراقبت، بیمهٔ بازنشستگی یا یک اداره: برنامه نامه را توضیح می‌دهد، بخش‌هایی را نشان می‌دهد که بهتر است یک مرکز مشاوره بررسی کند، و مهلت را به خاطر می‌سپارد؛ اگر بخواهید با یادآوری.

کجا باید بروم؟
با کد پستی شما، برنامه برای بسیاری از کمک‌ها ادارهٔ مسئول را با نشانی نام می‌برد؛ در سراسر آلمان و بدون اینترنت. اگر اداره قطعی نباشد، برنامه نوع اداره را می‌گوید.

استفادهٔ آسان
خطاب محترمانه، خط بزرگ، دکمه‌های بزرگ، حالت روشن و تیره، شماره‌های تلفن قابل لمس. اگر بخواهید صدای دستگاه شما صفحه را می‌خواند، به شرطی که دستگاه برای آن زبان صدا داشته باشد. 11 زبان: آلمانی، انگلیسی، ترکی، عربی، روسی، اوکراینی، لهستانی، رومانیایی، فرانسوی، فارسی و دری، و نیز آلمانی ساده. اصطلاحات اداری به آلمانی می‌مانند. ترجمه‌ها ممکن است خطا داشته باشند.

اطلاعات شما نزد خودتان می‌ماند
بدون حساب کاربری، بدون تبلیغ، بدون ردیابی. برنامه آفلاین روی دستگاه شما حساب می‌کند و به‌صورت رمزگذاری‌شده ذخیره می‌کند. نامه‌ها و گزارش‌های ارزیابی هم فقط روی دستگاه خوانده می‌شوند.

وضعیت حقوقی: 2026. قواعد هر سال هنگام تغییر سال بررسی و به‌روز می‌شوند. برخی کمک‌های ایالتی (مانند کمک‌هزینهٔ نابینایان) فعلاً طبق قواعد بایرن حساب می‌شوند؛ برای ایالت‌های دیگر برنامه این را می‌گوید.

مهم: برنامه یک راهنمای کلی دربارهٔ کمک‌های اجتماعی است، نه مشاوره حقوقی و نه مشاورهٔ پزشکی. برنامه تشخیص پزشکی نمی‌دهد و برای مراقبت برنامه‌ریزی نمی‌کند. تصمیم همیشه با صندوق یا اداره است.

منابع: gesetze-im-internet.de, bundesgesundheitsministerium.de, deutsche-rentenversicherung.de, bmas.de. SoLo Pflege & Rente برنامهٔ هیچ ادارهٔ دولتی یا صندوق بیمه نیست.
```
(2.940 Zeichen)

### Neuigkeiten / Neu in dieser Version (max. 500)

```
نسخهٔ نخست SoLo Pflege & Rente: یافتن کمک‌ها برای مراقبت و سالمندی، برآورد درجهٔ مراقبت، کمک‌های صندوق مراقبت، پشتیبانی برای مراقبان خانوادگی، فهمیدن نامه‌ها و به خاطر سپردن مهلت‌ها. با خط بزرگ و خواندن با صدای بلند (صدای دستگاه شما، Einstellungen ← Anzeige und Sprache).
```
(271 Zeichen)

---

## Dari (`fa-AF`)

### Google Play und App Store: App-Name (max. 30)

```
SoLo Pflege & Rente
```
(19 Zeichen)

### Google Play: Kurzbeschreibung (max. 80)

```
درجهٔ مراقبت، تقاعد، تأمین پایه در آلمان. آفلاین، با خواندن با صدا.
```
(67 Zeichen)

### Beschreibung, Google Play (max. 4.000)

```
کمک برای مراقبت و پول در دوران سالمندی در آلمان – برای شما و برای کسانی که از یکی از اعضای فامیل خود مراقبت می‌کنند. SoLo Pflege & Rente نشان می‌دهد کدام کمک‌ها ممکن است به شما تعلق بگیرد و کجا درخواست بدهید. آفلاین، بدون حساب کاربری، با خط بزرگ و خواندن با صدای بلند.

✓ دو راه روشن: «خودم به کمک ضرورت دارم» و «از یکی از اعضای فامیلم مراقبت می‌کنم»
✓ اطلاعات شما روی دستگاه خودتان می‌ماند
✓ خواندن با صدای بلند و خط بزرگ

چه کمک‌هایی به من تعلق می‌گیرد؟
چند پرسش، در هر صفحه یک پرسش. می‌بینید چه چیزی محتمل، ممکن یا کم‌احتمال است، بیشتر وقت‌ها با مبلغ تقریبی، گام‌های بعدی و مدارک لازم. برای نمونه: پول مراقبت (Pflegegeld) و کمک‌های دیگر صندوق مراقبت (Pflegekasse)، کمک برای مراقبت (Hilfe zur Pflege)، تأمین پایه در سالمندی و هنگام کاهش توان کار (Grundsicherung)، کمک‌هزینهٔ کرایه (Wohngeld)، مستمری کاهش توان کار (Erwerbsminderungsrente)، کارت معلولیت شدید (Schwerbehindertenausweis)، معافیت از هزینهٔ رادیو و تلویزیون و از پرداخت‌های اضافی.

برآورد درجهٔ مراقبت
شما به پرسش‌هایی دربارهٔ زندگی روزمره پاسخ می‌دهید. برنامه امتیازها را طبق قواعد قانونی جمع می‌کند و نشان می‌دهد با پاسخ‌های شما چه درجهٔ مراقبتی (Pflegegrad) به دست می‌آید. درجهٔ مراقبت را صندوق مراقبت پس از ارزیابی تعیین می‌کند.

صندوق مراقبت چه می‌پردازد؟
کمک‌ها برای هر درجهٔ مراقبت، به زبان ساده. همچنین: درخواست درجهٔ مراقبت، گام به گام.

برای اعضای فامیل که مراقبت می‌کنند
استراحت و سبک‌شدن بار، مراقبت و کار، تقاعد برای مراقبان.

نامه‌ای دریافت کرده‌ام
نامه از صندوق مراقبت، بیمهٔ تقاعد یا یک اداره: برنامه نامه را توضیح می‌دهد، بخش‌هایی را نشان می‌دهد که بهتر است یک مرکز مشاوره بررسی کند، و مهلت را به خاطر می‌سپارد؛ اگر بخواهید با یادآوری.

کجا باید بروم؟
با کود پستی شما، برنامه برای بسیاری از کمک‌ها ادارهٔ مسئول را با آدرس نام می‌برد؛ در سراسر آلمان و بدون اینترنت. اگر اداره قطعی نباشد، برنامه نوع اداره را می‌گوید.

استفادهٔ آسان
خطاب محترمانه، خط بزرگ، دکمه‌های بزرگ، حالت روشن و تیره، شماره‌های تلفن قابل لمس. اگر بخواهید صدای دستگاه شما صفحه را می‌خواند، به شرطی که دستگاه برای آن زبان صدا داشته باشد. 11 زبان: آلمانی، انگلیسی، ترکی، عربی، روسی، اوکراینی، لهستانی، رومانیایی، فرانسوی، فارسی و دری، و نیز آلمانی ساده. اصطلاحات اداری به آلمانی می‌مانند. ترجمه‌ها ممکن است خطا داشته باشند.

اطلاعات شما نزد خودتان می‌ماند
بدون حساب کاربری، بدون تبلیغ، بدون ردیابی. برنامه آفلاین روی دستگاه شما حساب می‌کند و به‌صورت رمزگذاری‌شده ذخیره می‌کند. نامه‌ها و گزارش‌های ارزیابی هم فقط روی دستگاه خوانده می‌شوند.

وضعیت حقوقی: 2026. قواعد هر سال هنگام تغییر سال بررسی و به‌روز می‌شوند. برخی کمک‌های ایالتی (مانند کمک‌هزینهٔ نابینایان) فعلاً طبق قواعد بایرن حساب می‌شوند؛ برای ایالت‌های دیگر برنامه این را می‌گوید.

مهم: برنامه یک راهنمای کلی دربارهٔ کمک‌های اجتماعی است، نه مشاوره حقوقی و نه مشاورهٔ پزشکی. برنامه تشخیص پزشکی نمی‌دهد و برای مراقبت برنامه‌ریزی نمی‌کند. تصمیم همیشه با صندوق یا اداره است.

منابع: gesetze-im-internet.de, bundesgesundheitsministerium.de, deutsche-rentenversicherung.de, bmas.de. SoLo Pflege & Rente برنامهٔ هیچ ادارهٔ دولتی یا صندوق بیمه نیست.
```
(2.948 Zeichen)

### Neuigkeiten / Neu in dieser Version (max. 500)

```
نسخهٔ نخست SoLo Pflege & Rente: یافتن کمک‌ها برای مراقبت و سالمندی، برآورد درجهٔ مراقبت، کمک‌های صندوق مراقبت، پشتیبانی برای اعضای فامیل که مراقبت می‌کنند، فهمیدن نامه‌ها و به خاطر سپردن مهلت‌ها. با خط بزرگ و خواندن با صدای بلند (صدای دستگاه شما، Einstellungen ← Anzeige und Sprache).
```
(284 Zeichen)
