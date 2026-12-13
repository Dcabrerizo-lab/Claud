# SoLo Prüfpaket – Erweiterungen (getrennt von der App)

Stand: 17.11.2026. Die Bausteine liegen im Ordner `erweiterungen/` und haben eigene Tests. Seit dem neuen Aufbau (nach Build 140)
sind die Prüfungen **in der App eingebaut**, im Bereich „Brief prüfen“ (die Widerspruchsfrist steht beim jeweiligen Schreiben; einen eigenen Bereich „Fristen“ gibt es seit Build 142 nicht mehr).
Eine Quelle für beides: `scripts/build.js` übernimmt die Abschnitte aus `vorschau.html` (Stile auf `.pp` beschränkt) und die
Bausteine samt `vorschau.js`. Seit 02.12.2026 ist auch die Profi-Lizenz in der App (`lizenz.js`, `profi.js`, siehe unten „Privat und Profi“). Getestet in `test/e2e-briefe.js`, `test/a11y.js` und `test/test-profi-dom.js`.

## Ausprobieren

```
npm run build:erweiterungen     # baut dist/solo-pruefpaket-vorschau.html
npm run test:erweiterungen      # alle Tests der Erweiterungen
```

Die Vorschau ist eine einzelne HTML-Datei. Sie läuft offline im Browser, am Handy und am PC.

## Bausteine

| Datei | Inhalt | Rechtsgrundlage |
|---|---|---|
| `pflege.js` | Pflegegutachten nachrechnen, Grenzfälle finden, jede Bewertung in Alltagssprache erklären, Alter berücksichtigen | § 15 SGB XI mit Anlage 1 und 2 (am Gesetzestext geprüft) |
| `pflege-import.js` | Bewertungen aus Gutachten-Text lesen (PDF oder Texterkennung); jede Zahl bestätigt der Nutzer | – |
| `bescheid-sgb2.js` | Bescheid Grundsicherungsgeld mit den App-Regeln vergleichen | §§ 11, 11b, 20, 21, 22 SGB II |
| `bescheid-gsa.js` | Bescheid Grundsicherung im Alter und bei Erwerbsminderung nachrechnen, auch mit dem Freibetrag für Betriebs-, Riester- und private Renten (fehlt in der App) | §§ 27a, 30, 35, 42a, 82, 82a SGB XII |
| `bescheid-wg.js` | Wohngeldbescheid nachrechnen (Miete, Einkommen, Formel); gegen den amtlichen Wohngeldrechner geprüft | §§ 11–17, 19, 21 WoGG |
| `bescheid-kiz.js` | Bescheid Kinderzuschlag nachrechnen (Bedarf der Eltern, Einkommen, 45 % Anrechnung) | § 6a BKGG |
| `nebenkosten.js` | Nebenkostenabrechnung prüfen: Fristen, nicht umlagefähige Posten, Verteilung nach Fläche, Heizkosten, CO₂-Aufteilung; Einwände an den Vermieter und Antrag auf Übernahme der Nachzahlung beim Jobcenter oder Sozialamt | § 556, § 556a, § 259 BGB; §§ 1, 2 BetrKV; §§ 7, 12 HeizkostenV; CO2KostAufG; § 22 SGB II, § 35 SGB XII |
| `fristen.js` | Widerspruchsfrist (frühester möglicher Tag) und Erinnerung an Folgeanträge | § 37 Abs. 2 SGB X, §§ 64, 66, 84 SGG |
| `widerspruch.js` | Widerspruch (Grundsicherungsgeld, Wohngeld, Kinderzuschlag, Pflege) und Antrag auf Höherstufung des Pflegegrades; der Nutzer prüft und unterschreibt | Dokumentvorlage (vgl. BGH I ZR 113/20); Höherstufung § 33 SGB XI, § 48 SGB X |
| `lizenz.js` | Profi-Lizenz für Beratungsstellen, offline per Signatur geprüft | – |
| `profi.js` | Profi-Lizenz in der App: einlesen (Datei oder Code), speichern, entfernen; volle Auswertung nur mit Lizenz **und** Beratungsmodus | § 2 Abs. 1, § 8 RDG |
| `vorschau.html`, `vorschau.js` | Oberfläche der Vorschau | – |

### Pflegegutachten: Verständlichkeit

- Jeder Bereich hat einen einfachen Namen (z. B. „Sich selbst versorgen“ statt „Selbstversorgung“); der Name aus dem Gutachten steht klein darunter.
- Jede Bewertungsstufe ist in Alltagssprache erklärt, z. B. „überwiegend selbständig“: *Das schafft die Person meistens allein. Sie braucht nur ab und zu Hilfe, zum Beispiel Erinnern, Bereitlegen oder kurzes Stützen.*
- Ergebnis als kurze Sätze: Punkte, Pflegegrad, Vergleich mit dem Bescheid, Abstand zum nächsten Grad, Geld.
- Punkteleiste mit den Grenzen der Pflegegrade, Erklärung „So rechnet die Pflegekasse“.
- Der Test prüft, dass jede Erklärung höchstens 30 Wörter pro Satz hat.

### Pflegegutachten: Alter

Das Alter wird abgefragt (Jahre, bei Kindern unter 2 Jahren zusätzlich Monate):

- **unter 18 Jahren:** Hinweis, dass der Gutachter mit gesunden Kindern gleichen Alters vergleicht (§ 15 Abs. 6); Frühförderung (5.K) wird abgefragt und gezählt.
- **unter 18 Monaten:** 4.1 bis 4.13 werden durch 4.K ersetzt, der Pflegegrad ist eine Stufe höher (§ 15 Abs. 7).
- **ohne Alter:** Hinweis, das Alter einzutragen.

### Grenzen (bewusst nicht geprüft)

- Pflege: Ob eine Bewertung im Alltag stimmt, kann nur der Nutzer beurteilen. SoLo zeigt nur, wo es knapp ist.
- Grundsicherungsgeld: Ernährung, Mehrbedarf bei Behinderung, einmalige Bedarfe, Sanktionen, Aufrechnungen, Selbständige, Azubis, Schüler, Studierende, Kindergeld-Überschuss, Angemessenheit der Miete. Eine gekürzte Miete wird als „bitte prüfen“ gezeigt, nicht als sicherer Fehler.
- Fristen: Es zählen nur bundesweite Feiertage; die Bekanntgabe wird nicht verschoben. Dadurch nennt SoLo eher einen zu frühen als einen zu späten Tag.

## Privat und Profi (Entscheidung David 02.12.2026)

Aus rechtlichen Gründen (§ 2 Abs. 1 RDG: Prüfung des Einzelfalls; Beratungsstellen nach § 8 RDG; vgl. BGH 9.9.2021, I ZR 113/20 „Smartlaw“: abstrakte Vorlagen sind erlaubt) gibt es zwei Ansichten der Bescheid-Prüfung:

| | Privat (alle Fassungen, ohne Lizenz) | Profi (Beratungsmodus mit gültiger Lizenz) |
|---|---|---|
| Grundsicherungsgeld, Grundsicherung im Alter, Wohngeld, Kinderzuschlag | neutrale Liste der Stellen mit Abweichung (Posten, Wert im Bescheid, allgemeine Rechnung; beide Richtungen und „bitte prüfen“), „Liste für die Beratung“ (`Widerspruch.beratungsliste`), „Beratungsstelle finden“ (`Beratung.SUCHE.soz`), Frist merken | volle Nachrechnung mit Bewertung, Grund und Paragraf |
| Widerspruch / Überprüfung | fristwahrend, ohne Begründung (`Widerspruch.text({ fristwahrend: true })`: „Die Begründung reiche ich nach.“), Hinweis: Begründung mit einer Beratung erarbeiten | mit Begründung wie bisher |
| Nebenkosten | „Belege beim Vermieter anfordern“ (`Nebenkosten.belegeinsicht`: Einsicht in die Belege, Einwendungen vorbehalten), Befunde als „prüfen lassen“ ohne „Fehler“ und ohne „strittig“-Summe; Antrag an Jobcenter/Sozialamt ohne den Satz „Einwendungen erhoben“ | Einwände mit Gründen wie bisher |
| Pflege (Widerspruch, Höherstufung) | unverändert: Die Schreiben bestehen aus den eigenen Angaben (eigene Einschätzung, eigene Beschreibung des Alltags); SoLo bewertet das Gutachten nicht rechtlich. Antrag auf Höherstufung ist ein Antrag, kein Rechtsbehelf gegen eine Entscheidung (§ 48 SGB X, § 33 SGB XI) | unverändert |
| Gesprächsansicht (zweisprachig, 03.12.2026) | aus: Schalter ausgegraut mit Hinweis „Mit der Profi-Lizenz für Beratungsstellen“ und Kontakt | Ergebnis, Brief-Erklärung, Fristen und Pflege-Leistungen nebeneinander: links Sprache der Ratsuchenden, rechts Deutsch (nur wenn die App-Sprache nicht Deutsch ist) |

- Der Schalter „Beratungsmodus“ (Paragrafen zeigen) bleibt frei. Nur die volle Auswertung hängt an der Lizenz.
- Beratungsmodus ohne Lizenz: Hinweis auf die Profi-Lizenz mit Kontakt (E-Mail). **Keine Kaufabwicklung** (Apple 3.1.1/3.1.3(c) offen; Vertrieb klärt David).
- Einlesen: Einstellungen > Für Fachkräfte > Profi-Lizenz: Lizenzdatei wählen oder Code einfügen (`tools/lizenz.js` gibt beides aus). Anzeige: Lizenznehmer und „gültig bis“, Knopf „Lizenz entfernen“. Gespeichert unter `lotse.profi` (nur gültige Lizenzen).
- Abgelaufen, noch nicht gültig, falsch signiert oder Demo-Lizenz → Privatansicht. **Demo-Lizenzen gelten nur in der Vorschau**, nie in der App (die Demo-Lizenz liegt öffentlich im Repository).
- Wechsel der Ansicht (Lizenz eingelesen/entfernt, Beratungsmodus geschaltet): Ergebnisse werden neu gezeichnet, fertige Schreiben der anderen Ansicht entfernt.
- Texte: `pb.*` (Privatansicht) und `pl.*` (Einstellungen) in `src/lang/zusatz/` (13 Sprachen) und `src/lang/einfach/zusatz.json`. Schreiben an Ämter und Vermieter bleiben förmlich Deutsch.
- Gesprächsansicht (zweisprachig, Wunsch David 03.12.2026, gehört zur Profi-Lizenz): Einstellungen > Für Fachkräfte > „Gesprächsansicht (zweisprachig)“ (`lotse.zweisprachig`). Aktiv nur mit `SoloProfi.aktiv()` (gültige Lizenz **und** Beratungsmodus) und App-Sprache ≠ Deutsch. Technik: dieselbe Render-Funktion zweimal (zweites Mal mit `lang = 'de'`, `zsDe` in `src/app.js`; Rechenlogik unverändert), Nebeneinander in `src/klient.js` (`Gespraech`): Zeilen `.zs-zeile` mit `.zs-links` (lang/dir der App-Sprache, RTL bei ar, fa, fa-AF, ps) und `.zs-rechts` (lang="de"), deutsche Fassung mit IDs `zsde-*`, Details auf beiden Seiten gleich aufgeklappt. Ab 1000 px nebeneinander (Ergebnis dann über die volle Breite), schmaler je Karte „Auf Deutsch zeigen“ / „Zurück zur eigenen Sprache“; Druck zweispaltig. Texte `kb.gs.*` in `src/lang/klient/` (13 Sprachen) und `src/lang/einfach/klient.json`. Test: `test/test-gespraech-dom.js`.
- Tests: `test/test-profi-dom.js` (Privatansicht ohne Bewertungswörter, Regex über alle 13 Sprachen; Profiansicht mit Testlizenz; abgelaufen/fremd/Demo → Privat; gespeicherte Lizenz beim Start). Die Testlizenz signiert ein Schlüsselpaar, das nur im Speicher des Tests entsteht (`test/profi-testlizenz.js`); der Test ersetzt dafür im gebauten HTML den öffentlichen Schlüssel.

## Profi-Lizenz

- Eine Lizenz ist eine JSON-Datei mit Name der Stelle, Plätzen, Laufzeit und einer Signatur (ECDSA P-256).
- Jede Änderung (Name, Datum, Plätze) macht die Signatur ungültig.
- Die Prüfung läuft offline, ohne Server.

**Im Repository liegt nur ein Demo-Schlüssel.** Sein privater Teil wurde nach dem Signieren der Demo-Lizenz verworfen, er existiert nirgends. Die App nimmt mit diesem Schlüssel keine Lizenz an (Demo-Lizenzen gelten nur in der Vorschau), bis ein eigener Schlüssel erzeugt ist. Vor dem Verkauf:

1. Auf dem eigenen PC einmal ausführen: `node tools/lizenz-schluessel.js`.
   - Der private Schlüssel kommt nach `~/.solo-lizenz/privat.jwk`.
   - Er darf **nie** ins Repository, in eine E-Mail oder in einen Chat. Bitte auf einem USB-Stick sichern.
   - Das Werkzeug weigert sich, den Schlüssel im Projektordner abzulegen oder einen vorhandenen zu überschreiben.
2. Die neue Datei `erweiterungen/lizenz-schluessel.json` (öffentlicher Teil) committen.
3. Lizenz ausstellen: `node tools/lizenz.js ausstellen --stelle "Name der Stelle" --plaetze 10 --bis 2027-12-31` (Verlängern, Sperren, Liste: `docs/LIZENZ-VERWALTUNG.md`).

## Tests

| Test | Prüfungen |
|---|---|
| `test-pflege.js` | 5.704: alle Punktbereiche der Anlage 2, alle Gewichte, Modul 5 an jeder Grenze, Alter, Verständlichkeit, 600 Zufallsfälle |
| `test-bescheid.js` | 72: durchgerechnete Beispiele, Mehrbedarfe, Freibeträge, Fristen, Widerspruch, Höherstufung, Gutachten-Import |
| `test-gsa.js` | 21 und 1.347 Rentner: gleicher Betrag wie die App |
| `test-nebenkosten.js` | 75: Einordnung von 39 typischen Posten, Fristen, CO₂-Stufen, ganze Abrechnung, beide Schreiben |
| `test-wohngeld.js` | 21 und 7.060 Ergebnisse des amtlichen Wohngeldrechners: höchstens 1 € Abweichung, 91 % auf den Euro genau |
| `test-kiz.js` | 17 und 1.054 Zufallsfamilien: gleicher Betrag wie die App |
| `test-lizenz.js` | 27: Fälschungen, Ablauf, kein privater Schlüssel im Repository, Werkzeuge |
| `e2e-vorschau.js` | 145: Browser hell und dunkel, Anzeige = Rechnung, Alter, eingeschleuster Code, axe WCAG 2.2 AA, Tippflächen 44 px, 320 px |

Zu den 600 Zufallsfällen in `test-pflege.js`: Jede vorgeschlagene Grenzfall-Kombination wird nachgerechnet, ob sie den nächsten Pflegegrad wirklich erreicht. Außerdem wird geprüft, dass es keine kürzere Kombination gibt.

### Widerspruch oder Höherstufung (Pflege)

- **Widerspruch:** Das Gutachten war schon damals falsch. Frist ein Monat.
- **Höherstufung:** Damals stimmte es, seitdem ist es schlimmer geworden. Jederzeit möglich, mehr Geld ab dem Monat des Antrags.

Die Vorschau erklärt den Unterschied und erstellt das passende Schreiben.

### Wohngeld: Genauigkeit

Der amtliche Wohngeldrechner rundet intern anders: Er liegt bei 9 % der Fälle 1 € unter der Formel. SoLo meldet deshalb erst Abweichungen über 1 €.

## Vor dem Einbau in die App offen

- PDF direkt öffnen. Dafür soll die Bibliothek pdf.js (Mozilla, Apache-Lizenz 2.0) in die Vorschau. Das Installieren braucht deine Freigabe.

- Übersetzungen (bisher nur Deutsch)
- Dokumentscanner (Apple VisionKit, Google ML Kit) und PDF über „Teilen → SoLo“
- Mitteilungen auf dem Handy für die Erinnerungen (Plugin für lokale Mitteilungen)
- Kauf in der App für das Prüfpaket
- Prüfung durch einen Anwalt
