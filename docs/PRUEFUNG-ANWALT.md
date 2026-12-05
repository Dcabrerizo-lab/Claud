# SoLo – Sozialleistungslotse: Unterlage für die rechtliche Prüfung

Stand: 3. Dezember 2026, **Version 1.11.0, Start-Version** (Store-Fassung zum Markteintritt, `docs/UMFANG-START.md`). Ersetzt den Stand vom
2.12.2026. Für eine Rechtsanwältin oder einen Rechtsanwalt mit Schwerpunkt Sozial-/Verwaltungsrecht und IT-/Legal-Tech-Recht;
Markenfrage gegebenenfalls getrennt. Ziel: **in 2–4 Stunden** Risiken bewerten und konkrete Änderungen empfehlen.
Bitte je Frage: **Risiko gering / mittel / hoch** und **empfohlene Änderung** (Text oder Funktion).

## Fragenliste (Kurzfassung; Einzelheiten in Abschnitt 3)

| Nr. | Frage | Vorrang |
|---|---|---|
| **A1** | RDG: Reicht die Aufteilung **Privat / Profi** bei der Bescheid-Prüfung (Privat: nur neutrale Abweichungen + fristwahrender Widerspruch ohne Begründung; Profi: volle Auswertung nur für Beratungsstellen mit Lizenz)? Teilfragen a–e | **Start hängt davon ab** |
| A2 | **Pflege-Widerspruch und Höherstufungsantrag** mit Begründung aus eigenen Angaben der Nutzer (auch in der Privatansicht) – Grenzfall § 2 Abs. 1 RDG? | hoch |
| A3 | Leistungs-Einschätzung („wahrscheinlich“, Betrag) und formlose Anträge – weiter unbedenklich (Smartlaw)? | mittel |
| A4 | Brief-Erkennung und berechnete Fristen: reicht der Hinweis „mit dem Brief vergleichen“? | mittel |
| A5 | Werbeaussagen im Store (13 Sprachen): zulässig? | mittel |
| **B6** | **Nutzungsbedingungen-Entwurf** (`docs/nutzungsbedingungen.html`): wirksam und ausreichend? Aktualisierungszusage nach § 327f BGB? | **Start hängt davon ab** |
| B7 | Haftung bei falscher Einschätzung, Frist oder Anschrift | mittel |
| B8 | Aktualisierungszusage und Hinweis „Regeln teilweise veraltet“ ab 1.1. bis zum Update | gering |
| B9 | **Künftig:** Haftung für **vorausgefüllte Felder** beim Übertragen von Angaben in amtliche PDF und bei **festen Ausfüllhilfen** | für Update danach |
| **C10** | **Verkäufer:** zwei Verkäufer (Google: David, Apple: Natascha) oder einer? Rechteeinräumung (Muster in `docs/DAVID-START-CHECKLISTE.md`, Abschnitt 5) | **Start hängt davon ab** |
| C11 | Händler-Angaben (DSA): Pflicht im Nebenerwerb? Postfach/Geschäftsanschrift zulässig? Verhältnis zum Impressum | mittel |
| C12 | Apple 5.1.1(ix) (sensible Daten): Risiko für Einzelverkäufer | mittel |
| C13 | Vertrieb der Profi-Lizenz an Beratungsstellen (Apple 3.1.1 / 3.1.3(c), Google-Zahlungsregeln, B2B-Vertrag) | für später |
| **D14** | **Marke:** „SoLo“, „Sozialleistungslotse“, Kollision mit **LeistungsLotse GmbH, Berlin** | **Start hängt davon ab** |
| E15 | Datenschutzerklärungen (Android/Web, iOS), Impressum § 5 DDG | gering |
| E16 | Anschriften aus amtlichen Verzeichnissen: reicht „Bitte vor dem Absenden prüfen“? | gering |
| E17 | Urheberrecht: (a) Schutz für mit KI-Unterstützung erzeugten Code (§ 2 Abs. 2 UrhG) – was kann David einräumen und lizenzieren? (b) Rohkopien fremder Behördenseiten im öffentlichen Repo (`content/quellen/roh/`) – zulässig oder entfernen/privat ablegen? | mittel |

## 1. Was die App ist (Start-Version)
- Offline-App für Android und iPhone (dazu eine Web-Datei), für Laien. Keine Server, keine Konten; Angaben bleiben verschlüsselt auf dem Gerät.
- **Welche Hilfen stehen mir zu?** Fragebogen → 32 Karten (Leistungen) mit „wahrscheinlich / möglich / unwahrscheinlich“, grobem Betrag oder Spanne,
  Unterlagen, Hinweisen. **Zuständige Stelle per Postleitzahl** bundesweit aus dem Portalverbund (PVOG), je Leistung für 43–89 % der Gemeinden;
  sonst nur die Art der Stelle (`docs/BEHOERDEN-BUNDESWEIT.md`). **Antrag vorbereiten:** formlose Anträge und Antragsmappe als PDF.
- **Ich habe einen Brief bekommen:** Brief scannen/PDF/Text oder Werte eingeben → Art des Briefs erkennen, Fristen berechnen und merken, Bescheid mit der
  allgemeinen Rechnung vergleichen. **Aufteilung Privat / Profi ist umgesetzt** (Entscheidung David 02.12.2026, Tabelle in A1).
  Startkachel: „Bescheid, Abrechnung oder Gutachten prüfen und Frist merken.“
- **Pflege:** Leistungen je Pflegegrad, Einschätzung des Pflegegrads nach § 15 SGB XI, Pflegegutachten-Check, Höherstufungsantrag, Widerspruch (siehe A2).
- **Fristen & Anträge:** Fristen mit lokaler Erinnerung, Stand der Anträge.
- Ausgeblendet (gleicher Code, später freischaltbar): „Geld und Schulden“ (Pfändung, Schulden-Liste, Inkasso, Haushaltsplan), „Ich ziehe aus“,
  „Formular erklären lassen“, Liste gespeicherter Vorgänge.
- 13 Sprachen + Einfache Sprache; Übersetzungen maschinell erstellt, Somali, Paschtu und Dari ohne muttersprachliche Prüfung (Hinweis in der App „Im Zweifel gilt die deutsche Fassung“).
- Verkauf: einmalig über Google Play und App Store (Preis noch offen, geplant 1,49 €). **Zwei Verkäufer:** Google: David Cabrerizo; Apple: Natascha Cabrerizo y Polo.

## 2. Hinweise, die die App heute gibt
- Erststart, Ergebnis, Ergebnisblatt, Impressum: „SoLo ist keine App einer Behörde … erste Orientierung … Keine Rechtsberatung … Über deinen Anspruch
  entscheidet das Amt“. Impressum: Schätzungen ohne Gewähr, maßgeblich ist der Bescheid.
- Bescheid prüfen: „Erste Einschätzung, keine Rechtsberatung. Es entscheidet das Amt, im Streit das Gericht.“ (`rb.satz`).
- Anschriften: Quelle und Abrufdatum, „Bitte vor dem Absenden prüfen“.
- Einstellungen → „Über die App“ (Zeile zeigt „Impressum, Datenschutz, Lizenzen“): Impressum, Datenschutzerklärung je Plattform, **Nutzungsbedingungen (Entwurf, schon verlinkt)**, volle Lizenztexte.
- Store-Texte (`docs/STORE-START.md`, 13 Sprachen): Bescheid nur „zeigt Stellen, die du von einer Beratung prüfen lassen solltest, und merkt dir
  die Frist“; keine Widerspruchsbegründung, Beratungsmodus/Profi-Lizenz nicht beworben; „keine Rechtsberatung“, „keine App einer Behörde“;
  neu: „Die Regeln werden jedes Jahr zum Jahreswechsel geprüft und per Update aktualisiert.“

## 3. Fragen im Einzelnen

**A. Rechtsdienstleistungsgesetz (Kernfrage)**

**A1. Bescheid prüfen – Aufteilung Privat / Profi (umgesetzt, gilt in allen Fassungen).**
Vorher rechnete die App einen *konkreten* Bescheid (Grundsicherungsgeld, Grundsicherung im Alter, Wohngeld, Kinderzuschlag, Nebenkostenabrechnung) nach,
zeigte Abweichungen mit Paragraf und fügte sie als Begründung in einen Widerspruchsentwurf ein (`erweiterungen/bescheid-*.js`, `erweiterungen/widerspruch.js`).
Das geht über den Smartlaw-Fall (BGH, 9.9.2021, I ZR 113/20, abstrakter Dokumentgenerator) hinaus und kommt der „Prüfung des Einzelfalls“ (§ 2 Abs. 1 RDG) nahe.

| | Privat (ohne Profi-Lizenz, Standard) | Profi (Beratungsmodus **und** gültige Profi-Lizenz) |
|---|---|---|
| Ergebnis | „An diesen Stellen weicht dein Bescheid von der allgemeinen Rechnung ab. Lass das von einer Beratungsstelle prüfen.“ Je Stelle: Posten, Wert im Bescheid, allgemeine Rechnung. Keine Richtung, kein Grund, kein „Fehler“/„zu wenig“ | „Vermutlich … zu wenig“, Karten mit Grund und Paragraf, Bewertung je Posten |
| Mitnehmen | „Liste für die Beratung“, „Beratungsstelle finden“, Frist merken | – |
| Schreiben | fristwahrender Widerspruch bzw. Überprüfungsantrag: „… lege ich Widerspruch ein. … Die Begründung reiche ich nach.“ mit Hinweis, die Begründung mit einer Beratung zu erarbeiten | Widerspruch mit Begründung |
| Nebenkosten | „Belege beim Vermieter anfordern“ (Belegeinsicht, Einwendungen vorbehalten) | Einwände mit Gründen |

Technik: `erweiterungen/profi.js`, `docs/ERWEITERUNGEN.md` (Abschnitt „Profi-Lizenz“), `docs/UMFANG-START.md` (Abschnitt „Bescheid-Prüfung“).

Fragen: **(a)** Sind neutrale Abweichungshinweise ohne Bewertung noch keine Rechtsdienstleistung, auch gegen Entgelt? **(b)** Darf die Privatfassung
nennen, *welcher* Posten abweicht (z. B. „Miete: im Bescheid 450 €, allgemeine Rechnung 600 €“), oder nur, *dass* etwas abweicht? **(c)** Ist der
fristwahrende Widerspruch ohne Begründung als abstrakte Vorlage zulässig (Name, Datum, Aktenzeichen aus dem Brief)? **(d)** Profi-Fassung für Stellen
nach § 8 RDG (Wohlfahrtsverbände, Verbraucherzentralen, Behörden): Erbringt der Anbieter selbst eine Rechtsdienstleistung, wenn er die Software
lizenziert? Braucht es eine Beschränkung des Kundenkreises (Nachweis § 8 RDG) oder Vorgaben zur Anleitung durch eine juristisch qualifizierte Person
(§ 8 Abs. 2 i. V. m. § 7 Abs. 2 RDG)? **(e)** Reicht die technische Sperre (Lizenzdatei, nur im Beratungsmodus), oder muss die Profi-Funktion ganz aus der Store-App?

**A2. Pflege: Widerspruch gegen das Pflegegutachten und Antrag auf Höherstufung (Grenzfall).**
Beide bleiben in der Privatansicht **mit Begründung** (Entscheidung nach Prüfung 02.12.2026, `docs/ERWEITERUNGEN-PLAN.md`). Die Begründung besteht nur aus
**eigenen Angaben** der Person (eigene Einstufung je Kriterium, eigener Alltagstext); SoLo zählt Punkte nach der gesetzlichen Tabelle (§ 15 SGB XI,
Anlagen 1 und 2) und prüft weder das Gutachten noch die Angaben rechtlich. Der Höherstufungsantrag ist ein gewöhnlicher Leistungsantrag (§ 33 Abs. 1 SGB XI).
Wortlaut entschärft: „Wo du es anders einschätzt als das Gutachten“; „Nach deinen Angaben ergäbe die Punkte-Rechnung Pflegegrad X. Ob das so ist,
entscheidet die Pflegekasse nach einer neuen Begutachtung.“
**Restrisiko:** Die Liste wird aus dem Vergleich mit dem Gutachten vorbelegt, und das Schreiben nennt einen Ziel-Pflegegrad.
Frage: Reicht das, oder soll der Pflege-Widerspruch in der Privatansicht wie bei A1 fristwahrend ohne Begründung werden?
Dateien: `erweiterungen/pflege.js`, `erweiterungen/pflege-fragen.js`, `erweiterungen/pflege-import.js`, Texte `src/lang/pflege/de.json`.

**A3. Leistungs-Einschätzung und formlose Anträge:** weiter unbedenklich im Sinne von Smartlaw (allgemeine Regeln, kein Einzelfall-Urteil)?

**A4. Brief-Erkennung:** Die App erkennt die Art eines Briefs (Bescheid, Anhörung, Aufforderung zur Mitwirkung, Mahnung …) per Stichwörtern und nennt
daraus eine Frist (`erweiterungen/brief-lesen.js`; §§ 37 Abs. 2 SGB X, 84 und 66 SGG). Bei Fehlerkennung droht eine falsche Frist. Reicht
„Datum und Art bitte mit dem Brief vergleichen“? Braucht es eine Kennzeichnung „Beta“?

**A5. Werbeaussagen** im Store (`docs/STORE-START.md`, `docs/STORE-START-SPRACHEN.md`): zulässig? Kritische Wörter: „prüfen“ (App-Name Google
Play „SoLo – Sozialleistungen prüfen“), „zuständige Stelle“, „zeigt Stellen, die du von einer Beratung prüfen lassen solltest“.

**B. Haftung und Verbraucherrecht**

**B6. Nutzungsbedingungen-Entwurf** `docs/nutzungsbedingungen.html` (gleich `site/nutzungsbedingungen.html`; im Repo als „Entwurf – vor Veröffentlichung
anwaltlich prüfen“ gekennzeichnet). **Die App verlinkt die Seite bereits** (Einstellungen → Über die App, Impressum) – Prüfung vor dem Store-Upload nötig.
Inhalt: Anbieter je Plattform, Leistungsbeschreibung, „keine Rechtsberatung“, **Aktualisierungen nach § 327f BGB** (jährliche Prüfung zum Jahreswechsel,
Updates während der Bereitstellung und so lange, wie Nutzer es erwarten dürfen; Folgen nicht installierter Updates nach § 327f Abs. 2 BGB;
https://www.gesetze-im-internet.de/bgb/__327f.html), gesetzliche Mängelrechte (§§ 327 ff. BGB), Haftung (§ 309 Nr. 7 BGB), Nutzung auch in
Beratungsstellen, Verhältnis zur Apple-EULA, Verbraucherschlichtung (§ 36 VSBG), Rechtswahl.
Fragen: Wirksam und ausreichend? Wer ist bei Store-Käufen Vertragspartner für Gewährleistung und Updates (Store oder Anbieter)? Ist „so lange, wie du es
nach Art und Zweck der App erwarten kannst“ bestimmt genug, oder besser ein fester Zeitraum? Fehlt etwas (z. B. Widerrufsrecht bei digitalen Inhalten – regeln das die Stores)?

**B7. Haftung** bei falscher Einschätzung, falscher Frist oder falscher Anschrift (Vermögensschaden, z. B. versäumter Widerspruch): Reicht die Haftungsklausel in B6?

**B8.** Reicht die Aktualisierungszusage, wenn die App ab 1.1. einen Hinweis „Regeln teilweise veraltet“ zeigt, bis das Update kommt?

**B9. Künftige Funktionen: vorausgefüllte Felder und feste Ausfüllhilfen** (`docs/ERWEITERUNGEN-PLAN.md`, Zeilen 9 und 10):
- *Feste Ausfüllhilfen* (übernächstes Update): für die 5 häufigsten Anträge (Grundsicherungsgeld-Hauptantrag mit Anlagen, Wohngeld, Kinderzuschlag,
  Pflegegrad-Antrag, Grundsicherung im Alter) Frage für Frage erklärt, Werte aus dem Check zum Abschreiben, jede Erklärung mit amtlicher Quelle, keine
  mitgelieferten Vordrucke.
- *Danach:* SoLo überträgt Angaben aus dem Check in ein **vom Nutzer selbst geladenes** amtliches PDF (Fassungserkennung, unbekannte Fassung → nichts eintragen,
  Kontrollansicht aller Felder vor dem Speichern).
Fragen: Haftung für falsch vorausgefüllte Felder (z. B. falsches Einkommen im Antrag → Rückforderung, Vorwurf falscher Angaben § 60 SGB I)?
Reicht eine Pflicht-Kontrollansicht mit Bestätigung? Wird das Erklären einzelner Formularfragen zur Rechtsdienstleistung? Braucht es Hinweise im Formular selbst?

**C. Verkäufer, Gewerbe, Plattformen**

**C10. Zwei Verkäufer** (Google: David, Apple: Natascha; Rechte am Code bei David). Optionen A–D mit Folgen und Mustertext einer Rechteeinräumung:
`docs/DAVID-START-CHECKLISTE.md`, Abschnitt 5. Apple erlaubt eine App-Übertragung erst nach mindestens einer veröffentlichten Version.
Fragen: Reicht der Mustervertrag (Apple 5.2.1)? Besser ein Verkäufer oder eine GbR? Folgen für Impressum, Haftung, Steuer, Gewährleistung.

**C11. Händler-Angaben (EU Digital Services Act).** Google Play (bestehende Konten bis 01.02.2027; Anzeige ab 01.03.2027) zeigt bei persönlichen
Konten Telefonnummer und Anschrift; Apple zeigt Anschrift oder Postfach, Telefon und E-Mail (Quellen in der Checkliste, Abschnitt 4).
Fragen: Händler auch im Nebenerwerb mit geringen Umsätzen (ja, vermutlich)? Postfach oder Geschäftsanschrift zulässig, und reicht für das Impressum
(§ 5 DDG) dann trotzdem nur eine ladungsfähige Anschrift?

**C12. Apple 5.1.1(ix)** (Apps mit sensiblen Daten eher von juristischen Personen): Risiko für einen Einzelverkäufer (Review-Notizen: `docs/APPLE-REVIEW-ANTWORT.md`).

**C13. Vertrieb der Profi-Lizenz an Organisationen:** Apple 3.1.1 verlangt In-App-Kauf für freigeschaltete Funktionen; Ausnahme 3.1.3(c) „Enterprise
Services“. Google Play hat ähnliche Zahlungsregeln. Trägt die Ausnahme für eine Lizenzdatei, die Beratungsstellen per Rechnung kaufen?
Vertragsgestaltung (B2B-Lizenzvertrag, keine Auftragsverarbeitung, weil keine Daten beim Anbieter)?

**D. Marke**

**D14.** **„LeistungsLotse“** ist ein Unternehmen im gleichen Feld (**LeistungsLotse GmbH, Berlin**; Online-Anträge für Bürgergeld, Wohngeld, Grundsicherung).
Der App-Name enthält das Wort: „SoLo – Sozialleistung**slotse**“ (App Store), Google Play künftig „SoLo – Sozialleistungen prüfen“ (ohne „Lotse“).
Fragen: (a) Verwechslungsgefahr „Sozialleistungslotse“ ↔ „LeistungsLotse“ (Firmenname, ggf. Marke)? Soll „Sozialleistungslotse“ auch bei Apple
aus dem Namen? (b) „SoLo“ allein: viele Marken in Klasse 9 – nutzbar? (c) Eintragungsfähigkeit von „SoLo Sozialleistungslotse“ (beschreibend?),
sinnvolle Klassen (9, 35, 42, 45). (d) Eine Registerrecherche (DPMA, TMview, EUIPO) wurde **nicht** gemacht – bitte mit anbieten.

**E. Datenschutz, Impressum, Anschriften**

**E15.** `datenschutz.html` / `datenschutz-ios.html` (inkl. Hosting GitHub Pages, ML Kit auf Android mit abgeschaltetem Diagnoseversand,
lokale Mitteilungen) und Impressum nach § 5 DDG (Name vollständig? iOS-Impressum mit Anbieterin Natascha). Beleg zu ML Kit: `docs/PLAY-DATENSICHERHEIT.md`. **Nächstes Update:** Kontoauszug übernehmen, PDF-Formular ausfüllen und installierbare Web-App sind in der Datenschutzerklärung beschrieben (Stand 03.12.2026, Fable-geprüft gegen den Code). Frage dazu: Ein Kontoauszug kann besondere Kategorien nach Art. 9 DSGVO zeigen (Arztpraxis, Gewerkschaft, Kirche) – reicht der Rechtsgrundlagen-Absatz (bisher nur Gesundheitsangaben genannt)? Passt „keine Server“ im Kurztext noch, wenn die Web-App von GitHub Pages kommt?

**E16.** Anschriften: PVOG-Suchdienst (öffentlich), BayernPortal, Impressen der Behörden; je Anschrift Quelle und Datum; unsichere Fälle nur Art der Stelle.
Reicht „Bitte vor dem Absenden prüfen“?

**E17.** Urheberrecht. (a) Der Code ist mit KI-Unterstützung entstanden. Ob und wieweit er urheberrechtlich geschützt ist (persönliche geistige Schöpfung, § 2 Abs. 2 UrhG), ist offen; das betrifft die Rechteeinräumung an Natascha/Apple (C10), die LICENSE „Alle Rechte vorbehalten“ und den Verkauf. (b) Im öffentlichen Repo liegen Rohkopien amtlicher Webseiten als Quellenbelege (`content/quellen/roh/`). Amtliche Werke nach § 5 UrhG sind teils gemeinfrei, Behördenseiten insgesamt aber nicht zwingend. Fragen: zulässig, nur Auszüge, oder aus dem öffentlichen Repo entfernen? Lizenzhinweis „Alle Rechte vorbehalten“ am 03.12.2026 eingefügt (LICENSE, README, App) – Wortlaut bitte prüfen.

## 4. Formulare (Stand Start-Version)
- **Mitgelieferte Vordrucke gibt es nicht** (`content/formulare/` entfernt). „Formular erklären lassen“ ist ausgeblendet. Erkennt die App ein Antragsformular,
  verweist sie auf „Antrag vorbereiten“ und die **Links zu den amtlichen Formularseiten** in den Ergebnis-Karten. Sie füllt keine amtlichen Vordrucke aus.
- Geplant: feste Ausfüllhilfen und später das Übertragen in vom Nutzer geladene amtliche PDF (siehe B9).
- Umsetzung fürs nächste Update (03.12.2026, in der Start-Version aus): feste Ausfüllhilfen für 5 Anträge; PDF-Übertragung nur Textfelder mit Stammdaten (Name, Geburtsdatum, Anschrift, Telefon), nie Ankreuzfelder, Beträge oder Unterschrift, Kontrollansicht mit Hinweis „Bitte alle Felder prüfen, du unterschreibst den Antrag.“, neue Datei statt Original (Einzelheiten `docs/AUSFUELLHILFE.md`).

## 5. Fachliche Prüfung der Rechenregeln (optional, stichprobenartig)
- `docs/PRUEFLISTE.md`: je Leistung Voraussetzungen, Freibeträge, Sonderregeln mit Status (✓ gerechnet, ◐ Hinweis/„möglich“, ○ nicht gerechnet).
- Abgleich mit amtlichen Rechnern: Wohngeld, Elterngeld, Kinderzuschlag (`test/test-amtlich.js`).
- Bekannte Näherungen: angemessene Wohnkosten (WoGG-Höchstbetrag + 10 % statt örtlicher Richtlinie), Selbstständige, Eigentum, Verwandte in der
  Wohnung, EU-Bürger, schwankendes Einkommen, Landesrecht außerhalb Bayerns (Blindengeld, WBS nach bayerischen Regeln mit Hinweis).

## 6. Bitte um Rückmeldung
Kurz je Frage: Risiko und Änderung. Vorrangig: **A1, B6, C10, D14** (davon hängt der Verkaufsstart ab), dann A2. Nach der Prüfung:
Entwurfs-Kommentar in den Nutzungsbedingungen entfernen, Nutzungsbedingungen im Store und auf der Startseite verlinken.

## 7. Dateien für den Anwalt

Am einfachsten als PDF ausdrucken (Browser → Drucken → „Als PDF speichern“) oder den Link auf github.com schicken.

| Datei | Wozu | Frage |
|---|---|---|
| `docs/PRUEFUNG-ANWALT.md` (diese Datei) | Überblick und Fragen | alle |
| `docs/nutzungsbedingungen.html` (online: https://dcabrerizo-lab.github.io/Claud/nutzungsbedingungen.html) | Entwurf Nutzungsbedingungen | B6–B8 |
| `docs/datenschutz.html`, `docs/datenschutz-ios.html` (online unter derselben Adresse) | Datenschutzerklärungen und Impressum | E15 |
| `docs/STORE-START.md` (Deutsch), `docs/STORE-START-SPRACHEN.md` (12 weitere Sprachen) | Store-Texte | A5, D14 |
| `docs/UMFANG-START.md` | was die Start-Version zeigt, Aufteilung Privat/Profi | A1 |
| `docs/ERWEITERUNGEN.md` (Abschnitt „Profi-Lizenz“), `docs/ERWEITERUNGEN-PLAN.md` | Profi-Lizenz, Pflege-Grenzfall, geplante Ausfüllhilfen | A1, A2, B9, C13 |
| `docs/DAVID-START-CHECKLISTE.md` (Abschnitte 4 und 5) | Händler-Angaben, Verkäuferoptionen, Mustertext Rechteeinräumung | C10, C11 |
| `docs/APPLE-REVIEW-ANTWORT.md` | Angaben gegenüber Apple | C12 |
| `docs/PLAY-DATENSICHERHEIT.md` | Beleg zu ML Kit und Angaben gegenüber Google | E15 |
| Bildschirmfotos: Ergebnis, Bescheid-Prüfung (Privat), fristwahrender Widerspruch, Pflege-Widerspruch | Ansicht der Texte, wie Nutzer sie sehen | A1, A2 |
| optional `docs/PRUEFLISTE.md` | Rechenregeln | Abschnitt 5 |
