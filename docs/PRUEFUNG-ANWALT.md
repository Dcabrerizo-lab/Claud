# SoLo – Sozialleistungslotse: Unterlage für die rechtliche Prüfung

Stand: 2. Dezember 2026, **Version 1.11.0, Start-Version** (Store-Fassung zum Markteintritt, `docs/UMFANG-START.md`). Ersetzt den Stand vom
14.11.2026 (Version 1.1.0). Für eine Rechtsanwältin oder einen Rechtsanwalt mit Schwerpunkt Sozial-/Verwaltungsrecht und IT-/Legal-Tech-Recht;
Markenfrage gegebenenfalls getrennt. Ziel: **in 2–4 Stunden** Risiken bewerten und konkrete Änderungen empfehlen. Grundlage der Fragen:
Prüfung „Verkaufsreife“ vom 02.12.2026 (Recht/Store, Brief-Funktion).

## 1. Was die App ist (Start-Version)
- Offline-App für Android und iPhone (dazu eine Web-Datei), für Laien. Keine Server, keine Konten; Angaben bleiben verschlüsselt auf dem Gerät.
- **Welche Hilfen stehen mir zu?** Fragebogen → 32 Karten (Leistungen) mit „wahrscheinlich / möglich / unwahrscheinlich“, grobem Betrag oder Spanne,
  Unterlagen, Hinweisen. **Zuständige Stelle per Postleitzahl** bundesweit aus dem Portalverbund (PVOG), je Leistung für 43–89 % der Gemeinden;
  sonst nur die Art der Stelle (`docs/BEHOERDEN-BUNDESWEIT.md`). **Antrag vorbereiten:** formlose Anträge und Antragsmappe als PDF.
- **Ich habe einen Brief bekommen:** Brief scannen/PDF/Text oder Werte eingeben → Art des Briefs erkennen, Fristen berechnen, Bescheid nachrechnen,
  Entwurf eines Widerspruchs (siehe Abschnitt 3).
- **Pflege:** Leistungen je Pflegegrad, Einschätzung des Pflegegrads nach § 15 SGB XI.
- **Fristen & Anträge:** Fristen mit lokaler Erinnerung, Stand der Anträge.
- Ausgeblendet (gleicher Code, später freischaltbar): „Geld und Schulden“ (Pfändung, Schulden-Liste, Inkasso, Haushaltsplan), „Ich ziehe aus“.
- 10 Sprachen + Einfache Sprache (Somali, Paschtu, Dari ausgeblendet); Übersetzungen maschinell, nicht muttersprachlich geprüft, Hinweis „deutscher Text gilt“.
- Verkauf: einmalig über Google Play und App Store (Preis noch offen, geplant 1,49 €). **Zwei Verkäufer:** Google: David Cabrerizo; Apple: Natascha Cabrerizo y Polo.

## 2. Hinweise, die die App heute gibt
- Erststart, Ergebnis, Ergebnisblatt, Impressum: „Orientierung … keine Rechtsberatung … prüft keinen Einzelfall rechtlich … Über deinen Anspruch entscheidet
  immer die zuständige Stelle … kostenlose Sozialberatungen“. Impressum: Schätzungen ohne Gewähr, maßgeblich ist der Bescheid.
- Bescheid prüfen: „Erste Einschätzung, keine Rechtsberatung. Es entscheidet das Amt, im Streit das Gericht.“ (`rb.satz`); den Widerspruchsentwurf prüft, ergänzt und unterschreibt die Person selbst.
- Startkachel „Ich habe einen Brief bekommen“: „Bescheid, Abrechnung oder Gutachten prüfen und Widerspruch schreiben.“ (App-Text; bei der Prüfung mit bewerten).
- Anschriften: Quelle und Abrufdatum, „Bitte vor dem Absenden prüfen“.
- Store-Texte (`docs/STORE-START.md`): Bescheid-Satz bis zur Prüfung entschärft auf „zeigt, wo dein Bescheid von der allgemeinen Rechnung abweicht –
  lass das von einer Beratung prüfen“; „keine Rechtsberatung“, „keine App einer Behörde“.

## 3. Fragen an die Prüfung (bitte je Frage: Risiko gering/mittel/hoch + empfohlene Änderung)

**A. Rechtsdienstleistungsgesetz (Kernfrage)**
1. **Bescheid prüfen mit Widerspruchsbegründung:** Die App rechnet einen *konkreten* Bescheid (Grundsicherungsgeld, Grundsicherung im Alter, Wohngeld,
   Kinderzuschlag, Pflegegutachten, Nebenkostenabrechnung) mit den eigenen Regeln nach, zeigt Abweichungen mit Paragraf und fügt sie als Begründung in
   einen Widerspruchsentwurf ein (`erweiterungen/bescheid-*.js`, `erweiterungen/widerspruch.js`, Texte `src/lang/zusatz/de.json`). Ist das noch
   ein abstrakter Dokumentgenerator (BGH, 9.9.2021, I ZR 113/20, „Smartlaw“) oder schon „Prüfung des Einzelfalls“ (§ 2 Abs. 1 RDG)? Ändert der
   Verkaufspreis etwas? Welche Gestaltung wäre sicher (z. B. nur Abweichung zeigen, Begründung als Lückentext, Pflicht-Hinweis auf Beratung, kostenlos)?
2. **Leistungs-Einschätzung** („wahrscheinlich“, Betrag) und formlose Anträge: weiter unbedenklich im Sinne von Smartlaw?
3. **Brief-Erkennung:** Die App erkennt die Art eines Briefs (Bescheid, Anhörung, Aufforderung zur Mitwirkung, Mahnung …) per Stichwörtern und nennt
   daraus eine Frist (`erweiterungen/brief-lesen.js`; Fristrecht §§ 37 Abs. 2 SGB X, 84 SGG, 66 SGG). Bei Fehlerkennung droht eine falsche Frist
   (in der Prüfung 02.12.2026 gefunden und in Arbeit). Reicht der Hinweis „Datum und Art bitte mit dem Brief vergleichen“? Braucht es „Beta“?
4. **Werbeaussagen** im Store (`docs/STORE-START.md`): zulässig? Kritische Wörter: „prüfen“, „zuständige Stelle“, „Bescheid nachgerechnet“.

**B. Haftung und Verbraucherrecht**
5. Haftung bei falscher Einschätzung, falscher Frist oder falscher Anschrift (Vermögensschaden, z. B. versäumter Widerspruch)?
6. **Nutzungsbedingungen-Entwurf** `site/nutzungsbedingungen.html` (gleich `docs/nutzungsbedingungen.html`; im Repo als „Entwurf – vor Veröffentlichung
   anwaltlich prüfen“ gekennzeichnet, noch nirgends verlinkt): Leistungsbeschreibung, Haftungsklausel (§ 309 Nr. 7 BGB), Aktualisierungszusage
   (§ 327f BGB: jährliche Prüfung zum Jahreswechsel, Updates für die Dauer der Bereitstellung), gesetzliche Mängelrechte, Verhältnis zur Apple-EULA,
   Hinweis Verbraucherschlichtung (§ 36 VSBG). Wirksam und ausreichend? Wer ist bei Store-Käufen Vertragspartner für Gewährleistung und Updates?
7. Reicht die Aktualisierungszusage, wenn die App ab 1.1. einen Hinweis „Regeln teilweise veraltet“ zeigt, bis das Update kommt?

**C. Verkäufer, Gewerbe, Plattformen**
8. **Zwei Verkäufer** (Google: David, Apple: Natascha; Rechte am Code bei David): Reicht ein schriftlicher Lizenz-/Rechtevertrag David → Natascha
   (Apple 5.2.1), oder besser ein Verkäufer für beide Stores bzw. eine GbR? Folgen für Impressum, Haftung, Steuer.
9. **Trader-Angaben (EU Digital Services Act):** Beide Stores verlangen bei Bezahl-Apps Anschrift, Telefon und E-Mail und zeigen sie öffentlich.
   Pflicht für eine Nebentätigkeit mit geringen Umsätzen? Zulässig mit Geschäftsanschrift/Postfach?
10. Apple 5.1.1(ix) (sensible Daten, eher juristische Person erwartet) – Einschätzung des Risikos für einen Einzelverkäufer (Review-Notizen: `docs/APPLE-REVIEW-ANTWORT.md`).

**D. Marke**
11. **„LeistungsLotse“** ist ein Unternehmen im gleichen Feld (LeistungsLotse GmbH, Berlin; Online-Anträge für Bürgergeld, Wohngeld, Grundsicherung).
    App-Name „SoLo – Sozialleistungslotse“: Verwechslungsgefahr? „SoLo“ allein (viele Marken in Klasse 9)? Eintragungsfähigkeit von
    „SoLo Sozialleistungslotse“ (beschreibend?) und sinnvolle Klassen (9, 35, 42, 45). Registerrecherche (DPMA, TMview, EUIPO) wurde nicht gemacht.

**E. Datenschutz, Impressum**
12. `datenschutz.html` / `datenschutz-ios.html` (inkl. Hosting GitHub Pages, ML Kit auf Android, lokale Mitteilungen) und Impressum nach § 5 DDG
    (Name vollständig? Impressum für iOS auf der Website verlinkt).

## 4. Formulare und Anschriften (Stand Start-Version)
- **Mitgelieferte Vordrucke gibt es nicht mehr** (`content/formulare/` entfernt). Die App bietet „Formular erklären lassen“ (Erklärung der Felder
  und nötigen Nachweise) und **Links zu den amtlichen Formularseiten**. Sie füllt keine amtlichen Vordrucke aus.
- Anschriften: PVOG-Suchdienst (öffentlich, § 4 DNG), BayernPortal, Impressen der Behörden; je Anschrift Quelle und Datum. Unsichere Fälle: nur Art der Stelle.
- Frage: Reicht „Bitte vor dem Absenden prüfen“ bei Anschriften aus amtlichen Verzeichnissen?

## 5. Fachliche Prüfung der Rechenregeln (optional, stichprobenartig)
- `docs/PRUEFLISTE.md`: je Leistung Voraussetzungen, Freibeträge, Sonderregeln mit Status (✓ gerechnet, ◐ Hinweis/„möglich“, ○ nicht gerechnet).
- Abgleich mit amtlichen Rechnern: Wohngeld (60 Haushalte), Elterngeld (33), Kinderzuschlag (40) – alle gleich (`test/test-amtlich.js`).
- Bekannte Näherungen: angemessene Wohnkosten (WoGG-Höchstbetrag + 10 % statt örtlicher Richtlinie), Selbstständige, Eigentum, Verwandte in der
  Wohnung, EU-Bürger, schwankendes Einkommen, Landesrecht außerhalb Bayerns (Blindengeld, WBS nur als Hinweis).

## 6. Bitte um Rückmeldung
Kurz je Frage aus Abschnitt 3: Risiko und Änderung (Text oder Funktion). Besonders: A1 (Bescheid/Widerspruch), B6 (Nutzungsbedingungen), C8 (Verkäufer)
und D11 (Marke) – davon hängt der Verkaufsstart ab. Nach der Prüfung: Nutzungsbedingungen in App, Store und Startseite verlinken, Entwurfs-Kommentar entfernen.
