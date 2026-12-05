# Start-Version (UMFANG=start)

Stand: 02.12.2026 (Entscheidung David): Zum Markteintritt im Store erscheint SoLo schlanker. Gleicher Code, ein Schalter beim Bauen.

| Fassung | Bereiche | Bauen |
|---|---|---|
| **start** (Store ab 1.11.0) | „Welche Hilfen stehen mir zu?“ (mit Antrag vorbereiten, „Lohnt sich mehr Arbeit?“, Beratungsstellen), „Ich habe einen Brief bekommen“, „Pflege“, „Fristen & Anträge“ (= „Mein Ordner“ der vollen Fassung, nur Fristen mit Erinnerung und Meine Anträge mit Antragsmappe) | `npm run build:web:start` → `dist/solo-start.html` · `npm run build:app:start` (App) |
| **voll** (Standard) | alle, zusätzlich „Geld und Schulden“ und „Ich ziehe aus“ | `npm run build:web` → `dist/sozialleistungslotse.html` · `npm run build:app` |

SoLo Pflege & Rente (`VARIANTE=pflege`) ist davon nicht betroffen: dort gilt `UMFANG` nicht.

## Was in der Start-Version ausgeblendet ist

| Bereich | Ansichten (Adressen) | ausgeblendet an diesen Stellen |
|---|---|---|
| Geld und Schulden (`geld`) | `#sparen`, `#schulden`, `#haushalt`, `#pfaendung` | Startkachel, Suche (alle Ziele `geld`, `g-…`), Zeilen in „Mein Ordner“ (Haushaltsplan, Schulden-Liste, Pfändung), Knopf „Pfändung: Was muss mir bleiben?“ im Brief „Anderer Brief“, Löschliste in den Einstellungen |
| Ich ziehe aus (`ausziehen`) | `#ausziehen` | Startkachel, Suche (`ausziehen`, `a-…`), Zeile in „Mein Ordner“, Löschliste |
| Formular-Hilfe „Formular erklären lassen“ (Entscheidung David 02.12.2026) | `#scan` (öffnet die Brief-Startseite) | Abschnitt `#scan` (Felder erklären, „Formular scannen“ `sc.take`, Texte `sc.*`) ist versteckt (`FORMULAR_AUS` in `src/app.js`). Erkennt die Brief-Funktion ein Antragsformular (Briefart `af`) oder wählt man „Antragsformular“ (Unterkarte, Suchziel `b-af`), kommt eine kurze Karte `#afStart`: „Das ist ein Antragsformular. So geht's weiter:“ mit „Antrag vorbereiten“ (Antragsmappe, ohne Angaben erst der Check) und „Amtliches Formular und zuständige Stelle finden“ (Leistungs-Check; Links und Stellen stehen in den Ergebnis-Karten). Keine Feld-Erklärungen. Texte `af.start.*` in 13 Sprachen + Einfache Sprache; Unterkarte heißt „Antragsformular“ (`src/lang/start/`). Volle Fassung und SoLo Pflege & Rente unverändert |
| Ausfüllhilfe für die 5 häufigsten Anträge (Plan Punkt 9, 03.12.2026) | Blatt `#afh` | Schalter `UMFAENGE.start.ausfuellhilfe: false`: Modul nicht im Paket, kein Knopf in der Antragsmappe, `#afStart` unverändert. Volle Fassung: Knopf je Antrag in der Mappe und „Antragsformular ausfüllen“ in `#scan`. Freischalten und Inhalte: `docs/AUSFUELLHILFE.md` |

- Adressen und alte gespeicherte Ansichten in diese Bereiche öffnen die Startseite.
- Suche: Wörter zu Inkasso und Mahnbescheid führen zu „Anderer Brief“ (dort sind beide Briefarten erklärt).
- Texte, die anders lauten (13 Sprachen + Einfache Sprache): `src/lang/start/` (Löschen ohne „Schulden-Liste“ und „Pfändungsrechner“).
- **Gespeicherte Daten bleiben erhalten** (Schulden-Liste, Haushaltsplan, Pfändung, Haken „Ich ziehe aus“): Sie werden nicht gezeigt, aber auch nicht
  gelöscht. Weitergabe (SoLo-Datei/QR), Kopieren und Löschen von Vorgängen arbeiten wie bisher mit allen Daten. Nach einer Freischaltung sind sie wieder da.
- Der Code der Bereiche bleibt in der Datei (keine Größenersparnis, dafür Freischaltung ohne Umbau).

## Sprachen (Entscheidung David 02.12.2026, ausdrücklich als Ausnahme)

Somali (`so`), Paschtu (`ps`) und Dari (`fa-AF`) sind **komplett in der Start-Version**, obwohl noch kein Muttersprachler geprüft hat
(**ohne muttersprachliche Prüfung, Prüfung vorgesehen**). Das hebt die Ausblendung aus PR #225 auf.

| Was | Start-Version und volle Fassung (SoLo) | SoLo Pflege & Rente |
|---|---|---|
| Sprachwahl (Startseite oben und Einstellungen) | alle 13 Sprachen + Einfache Sprache | alle 13, unverändert |
| Sprachdaten im Paket | alle 12 Fremdsprachen | alle |
| Pflege (Übersicht, Erklärseite, Einschätzung) | auch auf Somali und Paschtu übersetzt (`src/lang/pflege/so.json`, `ps.json`; Somali seriöses Du, Paschtu höflich) | Somali und Paschtu weiter Deutsch mit Hinweis „nur auf Deutsch“ (eigene Entscheidung; `PFLEGE_NUR_SOLO` in `scripts/build.js`) |
| Hinweis bei `so`, `ps`, `fa-AF` | in der jeweiligen Sprache unter der Sprachwahl in den Einstellungen und über den Ergebnissen: „Diese Übersetzung wurde noch nicht von Muttersprachlern geprüft. Im Zweifel gilt die deutsche Fassung.“ (`lang.ungeprueft`, `SPRACHEN_UNGEPRUEFT` in `src/app.js`) | kein Hinweis (unverändert) |
| Store-Texte | für `so`, `ps`, `fa-AF` eintragen (Google Play; ohne muttersprachliche Prüfung, Prüfung vorgesehen) | wie bisher |

Mechanismus für später bleibt: `UMFAENGE.start.sprachenAus` in `scripts/build.js` (zurzeit leer, in `src/app.js` als `SPRACHEN_AUS`). Eine Sprache dort
eintragen = nicht in der Sprachwahl, keine Sprachdaten im Paket, gespeicherte Wahl → Deutsch mit einmaligem Hinweis. Nach der Prüfung durch Muttersprachler
die Sprache aus `SPRACHEN_UNGEPRUEFT` streichen (Hinweis verschwindet). Entwürfe und offene Begriffe: `docs/entwuerfe/sprachen/so-fa-AF-entwurf-2026-12-02.md`.
Test: `test/test-umfang-start-dom.js` (Sprachwahl, Hinweis, Pflege übersetzt, Paketinhalt, Mechanismus mit vorübergehend ausgeblendeter Sprache, SoLo Pflege & Rente unverändert).

## Startseite und „Fristen & Anträge“ (Entscheidung David 02.12.2026)

| Was | Start-Version | Wo |
|---|---|---|
| Startkacheln | „Welche Hilfen stehen mir zu?“, darunter „Ich habe einen Brief bekommen“ (volle Breite, groß), darunter „Pflege“ (schmale Zeile) | `src/app.js` (VAR_START, Reihenfolge), CSS `.umfang-start .start-raster` in `src/template.html` |
| Name von „Mein Ordner“ | „Fristen & Anträge“ (Reiter, Überschrift, Suche, Meldungen „gemerkt in …“, Weitergabe-Hinweise), 13 Sprachen + Einfache Sprache („Fristen und Anträge“). Reiter bricht bei großer Schrift zweizeilig um statt abzuschneiden | `src/lang/start/*.json` (`nav.ordner` und 9 Texte) |
| Zeilen in „Fristen & Anträge“ | immer genau „Fristen“ und „Meine Anträge“ (auch leer); darüber „Als Nächstes“ (nächste Frist bzw. nächster Antragsschritt), darunter „Frist eintragen“ | `UMFAENGE.start.ordner = ['fristen', 'antraege']` in `scripts/build.js`, `src/app.js` ORDNER_TEILE |
| ausgeblendet | Zeilen „Mein letztes Ergebnis“, „Pflege-Einschätzung“ (Ergebnis und Pflege erreicht man über die Startkacheln), Liste der Vorgänge mit „Weiteren Vorgang anlegen“, Überschrift „Gespeichert“, Suchziel „Mein letztes Ergebnis“ | wie oben |
| bleibt sichtbar (technisch nötig) | „Von der Beratung bekommen“ und das Blatt von der Beratung (Weitergabe per QR/SoLo-Datei; die App öffnet SoLo-Dateien dort), Link „PIN-Sperre und automatisch löschen“. Die Vorgänge-Liste erscheint im Beratungsmodus und sobald es mehr als einen Vorgang gibt (z. B. nach einer Weitergabe), sonst könnte man nicht wechseln oder einzelne Vorgänge löschen | `vgSicht()` in `src/app.js` |

Freischalten einer Ordner-Zeile: den Teil in `UMFAENGE.start.ordner` ergänzen (bekannte Teile: `ORDNER_TEILE_ALLE` in `scripts/build.js`). Den alten
Namen „Mein Ordner“ bekommt die Start-Version zurück, wenn man `nav.ordner` und die 9 Texte aus `src/lang/start/*.json` löscht.

## Bescheid-Prüfung: Privat und Profi (Entscheidung David 02.12.2026)

Gilt in **allen** Fassungen (start, voll, SoLo Pflege & Rente). Grund: § 2 Abs. 1 RDG (Prüfung des Einzelfalls); Beratungsstellen dürfen nach § 8 RDG.

| | Privat (ohne Profi-Lizenz, Standard) | Profi (Beratungsmodus **und** gültige Profi-Lizenz) |
|---|---|---|
| Ergebnis | „An diesen Stellen weicht dein Bescheid von der allgemeinen Rechnung ab. Lass das von einer Beratungsstelle prüfen.“ Je Stelle: Posten, Wert im Bescheid, allgemeine Rechnung. Keine Richtung, kein Grund, kein „Fehler“/„zu deinen Lasten“/„zu wenig“ | wie bisher: „Vermutlich … zu wenig“, Karten mit Grund und Paragraf, Bewertung je Posten |
| Mitnehmen | „Liste für die Beratung“ (Drucken/Teilen), „Beratungsstelle finden“, Frist merken | – |
| Schreiben | fristwahrender Widerspruch bzw. Überprüfungsantrag: „… lege ich Widerspruch ein. … Die Begründung reiche ich nach.“ mit Hinweis, die Begründung mit einer Beratung zu erarbeiten | Widerspruch mit Begründung wie bisher |
| Nebenkosten | „Belege beim Vermieter anfordern“ (Belegeinsicht, Einwendungen vorbehalten); Abweichungen als „prüfen lassen“ | Einwände mit Gründen wie bisher |
| Pflege | unverändert (Höherstufung und Widerspruch bestehen nur aus den eigenen Angaben der Nutzer) | unverändert |

Ohne Lizenz im Beratungsmodus: Hinweis „Die vollständige Bescheid-Auswertung gibt es mit der Profi-Lizenz für Beratungsstellen“ mit Kontakt (E-Mail). Keine Kaufabwicklung.
Lizenz einlesen: Einstellungen > Für Fachkräfte > Profi-Lizenz (Datei oder Code). Technik: `docs/ERWEITERUNGEN.md`, Abschnitt „Profi-Lizenz“.

## Später freischalten (eine Zeile)

In `scripts/build.js`, Objekt `UMFAENGE`, den Bereich aus der Liste `aus` streichen:

```js
start: { aus: ['geld', 'ausziehen'], … }   // z. B. nur noch ['ausziehen'] → „Geld und Schulden“ ist wieder da
```

Dann neu bauen. In der App liest `src/app.js` die Liste als `BEREICHE_AUS`; was zu einem Bereich gehört, steht dort in `BEREICH_TEILE`
(Ansichten, Startkachel, Suchziele, Löschliste). Danach: Test `test/test-umfang-start-dom.js` anpassen, Store-Texte (`docs/STORE-START.md`,
`docs/STORE-SPRACHEN.md`) um den Bereich ergänzen. Sollen alle Bereiche zurück, einfach mit `UMFANG=voll` bauen.

## Store-Bau

| Weg | Umfang |
|---|---|
| `tools/paket-bauen.sh <VC> <Ordner> <jks> <pwdatei>` | Standard **start**; volle Fassung mit `UMFANG=voll tools/paket-bauen.sh …`. Die Tests laufen immer mit der vollen Fassung; das Skript prüft, dass `app/www` den gewünschten Umfang hat, und legt die passende Web-Datei ins Paket. |
| Workflows „Android zu Google Play“, „iOS zu TestFlight“ | Eingabe `umfang` (Standard `start`) |
| Von Hand | `UMFANG=start npm run build:app` bzw. `npm run build:app:start` |

## Tests

- `test/test-umfang-start-dom.js` (in `test/listen/oberflaeche.txt`, läuft in der CI): baut beide Fassungen im Speicher und prüft 3 Kacheln + Leiste,
  Suche ohne Treffer in den Bereichen, keine sichtbaren Wege (Start, Ergebnis, alle Briefe, Pflege, Ordner, Hilfe, Einstellungen), Adressen,
  Daten bleiben, 13 Sprachen ohne leere Texte, volle Fassung unverändert, Formular-Hilfe aus (Karte „Antragsformular“, `#scan` → Brief-Startseite).
- CI baut zusätzlich `dist/solo-start.html` (Schritt „Start-Version bauen“).
