# Store-Texte der Start-Version (UMFANG=start)

Stand: 02.12.2026. Fertige Texte für **Version 1.11.0** (Markteintritt, Entscheidung David 02.12.2026). Die Store-App wird mit `UMFANG=start` gebaut
(siehe `docs/UMFANG-START.md`): nur die Bereiche **„Welche Hilfen stehen mir zu?“** (mit Antrag vorbereiten, „Lohnt sich mehr Arbeit?“, Beratungsstellen),
**„Ich habe einen Brief bekommen“**, **„Pflege“** und **„Fristen & Anträge“** (Fristen und Meine Anträge). „Geld und Schulden“ (Schulden-Liste, Pfändung/P-Konto,
Haushaltsplan und Haushaltsbuch, Spartipps, Inkasso), „Ich ziehe aus“ und die Liste gespeicherter Vorgänge sind in dieser Fassung **ausgeblendet**. Die Texte unten versprechen sie nicht.

Deutsch steht in dieser Datei. Die übrigen 12 Sprachen (en, tr, ar, ru, uk, pl, ro, fr, fa, fa-AF, ps, so) stehen fertig in `docs/STORE-START-SPRACHEN.md`.
Entscheidung David 02.12.2026: Somali, Paschtu und Dari kommen doch in die Start-Version (alle 13 Sprachen).

| Regel | Umsetzung |
|---|---|
| Hauptbotschaft | „Zuständige Stelle per Postleitzahl – bundesweit, offline, ohne Konto“ (Kurzbeschreibung, erster Absatz, Werbetext, Bilder) |
| Anschriften ehrlich | Seit dem PVOG-Abruf vom 01.12.2026 (`docs/BEHOERDEN-BUNDESWEIT.md`) nennt die App bundesweit Anschriften, je Leistung für 43–89 % der Gemeinden (Berlin 0 %), sonst die Art der Stelle. Darum „für viele Leistungen“, nie „für jede Gemeinde“ und nie mehr „nur in Bayern“. |
| Landesrecht | Blindengeld und Wohnberechtigungsschein rechnet die App nach bayerischen Regeln und sagt das für andere Länder dazu (`t.land.*`). Der Text sagt das in einem Satz. |
| Keine falschen Zusagen | Nichts aus „Geld und Schulden“ und „Ich ziehe aus“, kein „plane dein Geld“, kein „Vorgänge speichern“, kein „Mein Ordner“. |
| Brief prüfen (Entscheidung David 02.12.2026: Aufteilung Privat / Profi, `docs/PRUEFUNG-ANWALT.md`) | „zeigt Stellen, die du von einer Beratung prüfen lassen solltest, und merkt dir die Frist“. Nicht „hilft beim Widerspruch“, nicht „Fehler“, nicht „zu deinen Lasten“, keine Widerspruchsbegründung. Beratungsmodus und Profi-Lizenz werden im Store nicht beworben. |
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
32 Hilfen prüfen, zuständige Stelle per PLZ – bundesweit, offline, ohne Konto.
```
(78 Zeichen)

### Beschreibung, Google Play und App Store (max. 4.000)

```
Welche Hilfen stehen dir zu – und wo musst du hin? SoLo prüft in etwa 5 Minuten 32 Sozialleistungen und Vergünstigungen und nennt dir per Postleitzahl die zuständige Stelle. Bundesweit, offline, ohne Konto.

✓ Zuständige Stelle per Postleitzahl
✓ Deine Daten bleiben auf deinem Handy
✓ 13 Sprachen und Einfache Sprache

Welche Hilfen stehen mir zu?
Du siehst, was wahrscheinlich, möglich oder unwahrscheinlich ist, mit ungefährem Betrag, den nächsten Schritten und den nötigen Unterlagen. Zum Beispiel: Wohngeld, Kinderzuschlag, Kindergeld, Elterngeld, Mutterschaftsgeld, Grundsicherungsgeld (früher Bürgergeld), Arbeitslosengeld I, Krankengeld, Bildung und Teilhabe, Unterhaltsvorschuss, Grundsicherung im Alter und bei Erwerbsminderung, Hilfe zum Lebensunterhalt, BAföG, Berufsausbildungsbeihilfe, Pflegegeld, Hilfe zur Pflege, Leistungen bei Behinderung, Landesleistungen (z. B. Landespflegegeld in Bayern, Landesblindengeld), Wohnberechtigungsschein, Befreiung vom Rundfunkbeitrag und von Zuzahlungen. Dazu: Lohnt sich mehr Arbeit? Und Hinweise auf kostenlose Beratungsstellen.

Wo muss ich hin?
Gib deine Postleitzahl ein: Für viele Leistungen nennt SoLo die zuständige Stelle mit Anschrift – in ganz Deutschland, ohne Internet, aus amtlichen Verzeichnissen. Wo die Stelle nicht sicher feststeht, nennt SoLo die Art der Stelle. So schreibst du nicht an die falsche Adresse.

Antrag vorbereiten
SoLo schreibt dir formlose Anträge auf Deutsch. Damit sicherst du bei vielen Leistungen den Startmonat. Dazu die Antragsmappe mit Checkliste der Unterlagen, als PDF zum Drucken oder Teilen.

Ich habe einen Brief bekommen
Bescheid vom Jobcenter, Sozialamt, von der Wohngeldstelle oder Familienkasse, Pflegegutachten oder Nebenkostenabrechnung: Scanne den Brief, wähle ein PDF oder trage die Zahlen selbst ein. SoLo erklärt den Brief, zeigt Stellen, die du von einer Beratung prüfen lassen solltest, und merkt dir die Frist. Links zu den amtlichen Formularen stehen bei den Ergebnissen.

Pflege
Leistungen je Pflegegrad, Hilfen für pflegende Angehörige und eine Einschätzung des Pflegegrads.

Fristen & Anträge
Die Fristen-Übersicht zeigt, was bis wann zu tun ist, auf Wunsch mit Erinnerung. Meine Anträge zeigt den Stand je Antrag. Eine PIN schützt deine Angaben.

Für alle gemacht
Deutsch, Englisch, Türkisch, Arabisch, Russisch, Ukrainisch, Polnisch, Rumänisch, Französisch, Dari, Farsi, Paschtu und Somali, dazu Einfache Sprache. Amtsbegriffe bleiben deutsch. Große Schrift, heller und dunkler Modus. Auf Wunsch liest SoLo vor, mit der Stimme deines Geräts, wenn es eine für deine Sprache hat.

Deine Daten bleiben bei dir
Kein Konto, keine Werbung, kein Tracking. SoLo rechnet und speichert offline auf deinem Gerät, verschlüsselt. Auch Briefe werden auf dem Gerät gelesen.

Rechtsstand 2026. Die Regeln werden jedes Jahr zum Jahreswechsel geprüft und per Update aktualisiert. Einige Landesleistungen (z. B. Blindengeld, Wohnberechtigungsschein) rechnet SoLo bisher nach den Regeln in Bayern; für andere Länder sagt die App das dazu.

Wichtig: SoLo ist eine Orientierung, keine Rechtsberatung. Über deinen Anspruch entscheidet immer die zuständige Stelle.

Quellen: gesetze-im-internet.de, arbeitsagentur.de, familienportal.de, bmas.de, deutsche-rentenversicherung.de. SoLo ist keine App einer Behörde.
```
(3.304 Zeichen)

### Neuigkeiten / Neu in dieser Version (max. 500)

```
Übersichtlicher: SoLo konzentriert sich auf drei Bereiche – Welche Hilfen stehen mir zu?, Ich habe einen Brief bekommen und Pflege – dazu Fristen & Anträge. Neu: die zuständige Stelle mit Anschrift per Postleitzahl jetzt in ganz Deutschland (für viele Leistungen). SoLo liest vor (Stimme deines Geräts, Einstellungen → Anzeige und Sprache).
```
(340 Zeichen)

### App Store: Untertitel (max. 30)

```
Wohngeld, Bürgergeld & Briefe
```
(29 Zeichen)

### App Store: Schlüsselwörter (max. 100, kommagetrennt)

Wörter aus Name und Untertitel (Wohngeld, Bürgergeld) wiederholen sich hier nicht. „Pfändung“ und „Budget“ entfallen (Bereich ausgeblendet).

```
Grundsicherung,Kinderzuschlag,Elterngeld,Kindergeld,Jobcenter,Bescheid,Pflegegrad,Antrag,Amt,Rente
```
(98 Zeichen)

### App Store: Werbetext (max. 170)

```
Welche Hilfen stehen dir zu und wo musst du hin? Prüfe 32 Leistungen und finde die zuständige Stelle per Postleitzahl. Bundesweit, offline, ohne Konto.
```
(151 Zeichen)

---

## Screenshots

`tools/store-bilder.js` ist auf die Start-Version umgestellt (ab 02.12.2026): vorher `npm run build:app:start` (oder `UMFANG=start node scripts/build-app.js`),
dann `node tools/store-bilder.js`. Motive: Startseite („Welche Hilfen stehen dir zu?“), Ergebnis mit Beträgen, **Stelle per PLZ** (Anschrift einer Stelle
außerhalb Bayerns, Muster-PLZ in Leipzig), Brief vom Amt (Musterbescheid → Widerspruchsfrist, ohne Nachrechnen; kein Bild mit Widerspruchsbegründung), Pflege, Antragsmappe, **Fristen & Anträge**, **Daten bleiben bei dir** (Einstellungen →
Sicherheit und Daten), Arabisch, nur iOS: eine Frage pro Seite. Keine Bilder mit „Geld und Schulden“, Haushaltsplan, Schulden-Liste, Pfändung oder „Ich ziehe aus“.
Keine Wappen und Behördenlogos.

### Store-Bilder erzeugen – alle 13 Sprachen (Anleitung, Stand 03.12.2026)

Das Skript bricht ab, wenn die Quelle nicht die Start-Version ist. Es erzeugt **je Sprache** (de, en, tr, ar, ru, uk, pl, ro, fr, fa, fa-AF, ps, so)
eigene Bilder: Oberfläche in der Sprache (gewählt wie ein Nutzer über Einstellungen → Anzeige und Sprache), Bildtexte aus `tools/store-bilder-texte.js`
(von Claude übersetzt, muttersprachliche Prüfung offen). RTL (ar, fa, fa-AF, ps) wird geprüft: falsche Schreibrichtung → Abbruch.
Motive (Play 8, iOS 10): Start mit den drei Kacheln, Ergebnis mit Musterhaushalt (Beispiel p1, PLZ 04109), Stelle per PLZ, **Brief prüfen** (fiktiver
Musterbescheid per „Text einfügen“ → erkannte Widerspruchsfrist; kein Nachrechnen, das ist der Profi-Lizenz vorbehalten), Pflege (Pflegegrad 3),
nur iOS: Antragsmappe („Maria Muster“), Fristen & Anträge (zwei gemerkte Muster-Fristen, relativ zu heute), Einstellungen → Sicherheit und Daten,
„In 13 Sprachen“ (Ergebnis in anderer Sprache), nur iOS: eine Frage pro Seite.

| Schritt | Befehl / Klick |
|---|---|
| 1 | Quelle bauen: `npm run build:app:start` (App) **oder** `npm run build:web:start` (Web-Fassung `dist/solo-start.html`, reicht; wird genommen, wenn `app/www` fehlt, `QUELLE=web` erzwingt sie) |
| 2 | Schriften: bei der Web-Fassung `SCHRIFTEN=<Ordner mit @fontsource/nunito, atkinson-hyperlegible, noto-sans-arabic>` (Standard `app/node_modules`) |
| 3 | `AUSGABE=/home/claude/store-bilder node tools/store-bilder.js` (ohne `AUSGABE`: `store-bilder/` im Repo, steht in `.gitignore`, **nicht committen**). `SPRACHEN=de,ar` für einzelne Sprachen, `CHROME_PFAD=<chrome>` für einen anderen Browser, `DEBUG=1` legt bei Fehler `fehler.png` ab |
| 4 | Ergebnis: `<AUSGABE>/<sprache>/play/` (8 × 1080 × 1920), `ios-6.9/` und `ios-6.5/` (je 10), `play-werbegrafik-1024x500.png`; im Hauptordner `play-symbol-512.png`, `logo-1024.png`. Rohaufnahmen in `<sprache>/roh/` (nicht hochladen) |
| 5 | Zip ohne Rohaufnahmen: `cd <AUSGABE> && zip -qr SoLo-Store-Bilder.zip . -x '*/roh/*'` |
| 6 | Vorher Stichproben ansehen: keine echten Daten (nur „Maria Muster“, PLZ 04109, „Jobcenter Musterstadt“), keine Behördenlogos, Texte nicht abgeschnitten; Skript meldet „WARNUNG Bildtext passt nicht“, wenn ein Bildtext nicht passt |

Technik: ein Browser nach dem anderen (je Sprache ein eigener Start mit `--lang`, damit Datumsfelder z. B. TT.MM.JJJJ zeigen; Paschtu und Somali kennt
Chrome nicht → deutsches Datumsformat). Dauer etwa 20–25 s je Sprache auf 2 Kernen.
