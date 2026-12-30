# Store-Texte der Start-Version (UMFANG=start)

Stand: 27.12.2026. Fertige Texte für **Version 1.12.0** (Anträge ausfüllen, „Mein Ordner“, neues Design und Logo). Die Store-App wird mit `UMFANG=start` gebaut
(siehe `docs/UMFANG-START.md`): **„Was steht mir zu?“** (Check, Ergebnis, „Lohnt sich mehr Arbeit?“, Beratungsstellen), **„Antrag ausfüllen“**, **„Bescheid bekommen?“** (nur Beratungsstellen), **„Pflege einschätzen“** und **„Mein Ordner“** (Termine und Meine Anträge).
„Geld und Schulden“, „Ich ziehe aus“ und die Liste gespeicherter Vorgänge sind in dieser Fassung **ausgeblendet**. Die Texte unten versprechen sie nicht.

Deutsch steht in dieser Datei. Die übrigen 12 Sprachen (en, tr, ar, ru, uk, pl, ro, fr, fa, fa-AF, ps, so) stehen fertig in `docs/STORE-START-SPRACHEN.md`.
Entscheidung David 02.12.2026: Somali, Paschtu und Dari kommen doch in die Start-Version (alle 13 Sprachen).

| Regel | Umsetzung |
|---|---|
| Hauptbotschaft | „Hilfen prüfen, Anträge ausfüllen, Beratung finden – ohne Konto“ (Kurzbeschreibung, erster Absatz, Werbetext, Bilder; seit 1.12.0, vorher „Stelle per Postleitzahl“) |
| Internet ehrlich | SoLo rechnet und speichert ohne Internet. Nur auf Antippen holt die App ein leeres Formular von der Seite des Amts, ohne Angaben der Person (`docs/datenschutz.html`, „Leere Formulare vom Amt“). Darum nie nur „offline“ schreiben, wo Anträge beworben werden. |
| Formulare | Genannt werden nur Leistungen, deren amtlichen Vordruck SoLo ausfüllt (`tools/ausfuell-stand.json`): Grundsicherungsgeld, Kindergeld, Kinderzuschlag bundesweit; Wohngeld „in vielen Bundesländern“. SoLo reicht nichts ein. |
| Anschriften ehrlich | Seit dem PVOG-Abruf vom 01.12.2026 (`docs/BEHOERDEN-BUNDESWEIT.md`) nennt die App bundesweit Anschriften, je Leistung für 43–89 % der Gemeinden (Berlin 0 %), sonst die Art der Stelle. Darum „für viele Leistungen“, nie „für jede Gemeinde“ und nie mehr „nur in Bayern“. |
| Landesrecht | Blindengeld und Wohnberechtigungsschein rechnet die App nach bayerischen Regeln und sagt das für andere Länder dazu (`t.land.*`). Der Text sagt das in einem Satz. |
| Keine falschen Zusagen | Nichts aus „Geld und Schulden“ und „Ich ziehe aus“, kein „plane dein Geld“, kein „Vorgänge speichern“. „Mein Ordner“ heißt der Bereich seit 13.12.2026 und darf genannt werden. |
| Bescheid bekommen (Entscheidung David 29.12.2026 nach Auskunft des Anwalts) | Nur: „SoLo hilft dir, eine kostenlose Beratungsstelle zu finden“ (geprüfte Liste bisher nur Bayern, sonst Links zur Suche). Nichts versprechen, was es nur mit Profi-Lizenz und Beratungsmodus gibt: Bescheid prüfen, Brief einlesen, Frist berechnen, Widerspruch. Beratungsmodus und Profi-Lizenz werden im Store nicht beworben. |
| Pflichtangaben | „keine Rechtsberatung“; letzte Zeile: Quellen und „SoLo ist keine App einer Behörde“ (Google Play, answer/9514050, siehe `docs/STORE.md`). |
| Zeit | „in etwa 5 Minuten“ – wie die App-Startseite („Etwa 5 Minuten“, `home.hero.meta` und `home.leistungen.t` in `src/lang/de.json`; geprüft 03.12.2026) |
| Update-Zusage (§ 327f BGB) | Ein Satz nach „Rechtsstand 2026“: „Die Regeln werden jedes Jahr zum Jahreswechsel geprüft und per Update aktualisiert.“ (alle 13 Sprachen, 03.12.2026). Gleiche Zusage in `docs/nutzungsbedingungen.html`, Abschnitt 4. Quelle: § 327f BGB, https://www.gesetze-im-internet.de/bgb/__327f.html (Abruf 03.12.2026). |
| Grundsicherungsgeld | So heißt die Leistung seit 2026 im Text. „Bürgergeld“ nur als Suchwort (Apple-Untertitel) und im Text als „(früher Bürgergeld)“. |
| Sprachen | 13 Sprachen + Einfache Sprache. Pflege in allen 13 Sprachen (seit 02.12.2026 auch Paschtu und Somali; Somali, Paschtu, Dari ohne muttersprachliche Prüfung, Prüfung vorgesehen). Wird eine Sprache ausgeblendet, Zahl und Liste in allen Fassungen anpassen. |
| Längen | Google Play: App-Name 30, Kurzbeschreibung 80, Beschreibung 4.000, Neuigkeiten 500. Apple: Untertitel 30, Schlüsselwörter 100, Werbetext 170. Zeichen per Skript gezählt (Unicode-Zeichen, Zeilenumbrüche mitgezählt). `test/test-store-start.js` prüft Längen, Zahlen und verbotene Aussagen. |
| Freischaltung später | Wird ein Bereich per Update freigeschaltet, den passenden Absatz aus `docs/STORE.md` wieder aufnehmen. |

Unverändert aus `docs/STORE.md`: Grunddaten (Anbieter, URLs), Datensicherheit, Altersfreigabe, Barrierefreiheit (`docs/STORE-BARRIEREFREIHEIT.md`).

| Feld | Start-Version |
|---|---|
| App-Name Google Play | Vorschlag „SoLo – Sozialleistungen prüfen“ (Suchwort im Titel, 07-markt T9). Alternative: beim bisherigen Namen bleiben. Nie „Leistungslotse“ (Marke, siehe `docs/PRUEFUNG-ANWALT.md`). |
| App-Name Apple | unverändert „SoLo – Sozialleistungslotse“ (27), Suchwörter im Untertitel |
| Kategorie | Play: *Finanzen* (oder *Tools*); Apple: *Finanzen*, Zweitkategorie *Dienstprogramme*. „Behördenangelegenheiten“ gibt es nicht als Kategorie (Play höchstens als Tag). |
| Website im Store | `https://dcabrerizo-lab.github.io/Claud/` – die Seite verlinkt Impressum (Android/Web), Impressum iOS; Nutzungsbedingungen (Entwurf) erst nach der Anwaltsprüfung dort verlinken. |
| Bewertungsfragebogen / Review | Hinweise für die App-Prüfung: `docs/APPLE-REVIEW-ANTWORT.md` (Start-Version) |

---

## Deutsch (`de`)

### Google Play: App-Name (max. 30)

```
SoLo – Sozialleistungen prüfen
```
(30 Zeichen)

### Google Play: Kurzbeschreibung (max. 80)

```
32 Hilfen prüfen, Anträge ausfüllen, Beratung finden. Ohne Konto.
```
(65 Zeichen)

### Beschreibung, Google Play und App Store (max. 4.000)

```
Welche Hilfen stehen dir zu – und wie kommst du an sie? SoLo prüft in etwa 5 Minuten 32 Sozialleistungen und Vergünstigungen, füllt Anträge für dich aus und nennt dir per Postleitzahl die zuständige Stelle. Bundesweit, ohne Konto.

✓ Anträge ausfüllen lassen
✓ Zuständige Stelle per Postleitzahl
✓ Deine Daten bleiben auf deinem Handy
✓ 13 Sprachen und Einfache Sprache

Welche Hilfen stehen mir zu?
Du siehst, was wahrscheinlich, möglich oder unwahrscheinlich ist, mit ungefährem Betrag, den nächsten Schritten und den nötigen Unterlagen. Zum Beispiel: Wohngeld, Kinderzuschlag, Kindergeld, Elterngeld, Mutterschaftsgeld, Grundsicherungsgeld (früher Bürgergeld), Arbeitslosengeld I, Krankengeld, Bildung und Teilhabe, Unterhaltsvorschuss, Grundsicherung im Alter und bei Erwerbsminderung, Hilfe zum Lebensunterhalt, BAföG, Berufsausbildungsbeihilfe, Pflegegeld, Hilfe zur Pflege, Leistungen bei Behinderung, Landesleistungen (z. B. Landespflegegeld in Bayern, Landesblindengeld), Wohnberechtigungsschein, Befreiung vom Rundfunkbeitrag und von Zuzahlungen. Dazu: Lohnt sich mehr Arbeit? Und Hinweise auf kostenlose Beratungsstellen.

Wo muss ich hin?
Gib deine Postleitzahl ein: Für viele Leistungen nennt SoLo die zuständige Stelle mit Anschrift – in ganz Deutschland, ohne Internet, aus amtlichen Verzeichnissen. Wo die Stelle nicht sicher feststeht, nennt SoLo die Art der Stelle.

Antrag ausfüllen
Du beantwortest einfache Fragen, SoLo trägt deine Angaben in das amtliche Formular ein, zum Beispiel für Grundsicherungsgeld, Kindergeld, Kinderzuschlag und in vielen Bundesländern Wohngeld. Deine Angaben gibst du nur einmal ein. Wo SoLo kein Formular ausfüllen kann, bekommst du einen fertigen Brief als Antrag. Dazu die Liste der Unterlagen. Du prüfst, unterschreibst und gibst selbst ab: SoLo schickt nichts ans Amt.

Bescheid bekommen?
SoLo hilft dir, eine kostenlose Beratungsstelle zu finden. Dort prüft man deinen Bescheid mit dir. Es gelten Fristen: Welche, steht am Ende des Bescheids. SoLo selbst prüft keine Bescheide.

Pflege
Leistungen je Pflegegrad, Hilfen für pflegende Angehörige und eine Einschätzung des Pflegegrads.

Mein Ordner
Hier stehen deine Termine, auf Wunsch mit Erinnerung. Meine Anträge zeigt den Stand je Antrag.

Für alle gemacht
Deutsch, Englisch, Türkisch, Arabisch, Russisch, Ukrainisch, Polnisch, Rumänisch, Französisch, Dari, Farsi, Paschtu und Somali, dazu Einfache Sprache. Amtsbegriffe bleiben deutsch. Große Schrift, heller und dunkler Modus.

Deine Daten bleiben bei dir
Kein Konto, keine Werbung, kein Tracking. SoLo rechnet und speichert auf deinem Gerät, verschlüsselt und ohne Internet. Auch fotografierte Unterlagen werden auf dem Gerät gelesen. Nur wenn du es antippst, holt SoLo ein leeres Formular von der Internetseite des Amts. Deine Angaben werden dabei nicht mitgeschickt.

Rechtsstand 2026. Die Regeln werden jedes Jahr zum Jahreswechsel geprüft und per Update aktualisiert. Einige Landesleistungen (z. B. Blindengeld, Wohnberechtigungsschein) rechnet SoLo bisher nach den Regeln in Bayern; für andere Länder sagt die App das dazu.

Wichtig: SoLo ist eine Orientierung, keine Rechtsberatung. Über deinen Anspruch entscheidet immer die zuständige Stelle.

Quellen: gesetze-im-internet.de, arbeitsagentur.de, familienportal.de, bmas.de, deutsche-rentenversicherung.de. SoLo ist keine App einer Behörde.
```
(3.356 Zeichen)

### Neuigkeiten / Neu in dieser Version (max. 500)

```
Neu: SoLo füllt Anträge für dich aus, zum Beispiel für Grundsicherungsgeld, Kindergeld, Kinderzuschlag und Wohngeld. Deine Angaben gibst du nur einmal ein. Dazu ein neues, klares Design mit neuem Logo und einem Menü oben links. Bescheide prüft SoLo nicht mehr: Geh damit zu einer Beratungsstelle.
```
(296 Zeichen)

### App Store: Untertitel (max. 30)

```
Wohngeld, Bürgergeld & Antrag
```
(29 Zeichen)

### App Store: Schlüsselwörter (max. 100, kommagetrennt)

Wörter aus Name und Untertitel (Wohngeld, Bürgergeld) wiederholen sich hier nicht. „Pfändung“ und „Budget“ entfallen (Bereich ausgeblendet).

```
Grundsicherung,Kinderzuschlag,Elterngeld,Kindergeld,Jobcenter,Bescheid,Pflegegrad,Beratung,Amt,Rente
```
(100 Zeichen)

### App Store: Werbetext (max. 170)

```
Welche Hilfen stehen dir zu? Prüfe 32 Leistungen, lass Anträge ausfüllen und behalte deine Termine im Blick. Bundesweit, ohne Konto.
```
(132 Zeichen)

---

## Screenshots

Motive (seit 27.12.2026, neues Logo und Design), in dieser Reihenfolge: Startseite, Ergebnis mit Beträgen, **Antrag ausfüllen lassen**, Beratungsstelle finden, Pflege, Stelle per PLZ (Leipzig),
Fristen, Daten bleiben bei dir; nur iOS zusätzlich: Arabisch, eine Frage nach der anderen. Keine Bilder mit „Geld und Schulden“, Haushaltsplan, Schulden-Liste, Pfändung oder „Ich ziehe aus“, kein Widerspruch mit Begründung.
Keine Wappen und Behördenlogos. **Beträge und Fristen auf den Bildern gelten am Tag der Aufnahme:** nach dem Jahreswechsel neu aufnehmen.

### Store-Bilder erzeugen (Anleitung, geprüft 03.12.2026)

Das Skript bricht ab, wenn `app/www` nicht die Start-Version ist. Die Bilder sind **deutsch** (Bildtexte
und App-Oberfläche), dazu Motiv 9 mit arabischer Oberfläche. Für die übrigen 12 Sprachen gibt es keine eigenen Bilder: Google Play und App Store zeigen
dann die Bilder der Standardsprache (Deutsch). Eigene Bilder je Sprache wären ein späterer Schritt (Bildtexte in 13 Sprachen, Abläufe ohne deutsche
Knopftexte); für den Start nicht nötig.

| Schritt | Befehl / Klick |
|---|---|
| 1 | Auf einem Rechner mit Node.js (nicht während andere Agenten laufen; braucht etwa 1–2 GB Speicher): `cd app && npm install && cd ..` |
| 2 | `npx playwright install chromium` (einmalig) |
| 3 | `npm run build:app:start` |
| 4 | `node tools/store-bilder.js` → Ordner `store-bilder/` (steht in `.gitignore`, **nicht ins Repo**). `AUSGABE=<Ordner>` legt sie woanders ab. |
| 4a | Erscheint die Version erst später: `UHR=2027-01-12` davorsetzen, dann zeigen die Bilder Datum und Werte dieses Tages (vorher Werte prüfen). |
| 4b | `GERAET=tablet AUSGABE=store-bilder-ipad node tools/store-bilder.js` → `ios-ipad-13/` (10 Bilder, 2064 × 2752). Apple verlangt sie, weil die App auch auf dem iPad läuft. |
| 5 | Hochladen: `store-bilder/play/*.png` (8 Bilder, 1080 × 1920), `play-symbol-512.png`, `play-werbegrafik-1024x500.png` in die Play Console; `store-bilder/ios-6.9/` und `ios-6.5/` und `ios-ipad-13/` (je 10 Bilder) in App Store Connect |
| 6 | Vorher jedes Bild ansehen: keine echten Daten (nur „Maria Muster“, PLZ 04109), kein Widerspruch mit Begründung, keine Behördenlogos |
