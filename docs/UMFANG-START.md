# Start-Version (UMFANG=start)

Stand: 02.12.2026 (Entscheidung David): Zum Markteintritt im Store erscheint SoLo schlanker. Gleicher Code, ein Schalter beim Bauen.

| Fassung | Bereiche | Bauen |
|---|---|---|
| **start** (Store ab 1.11.0) | „Welche Hilfen stehen mir zu?“ (mit Antrag vorbereiten, „Lohnt sich mehr Arbeit?“, Beratungsstellen), „Ich habe einen Brief bekommen“, „Pflege“, „Mein Ordner“ (Fristen, Meine Anträge, Antragsmappe, Erinnerung) | `npm run build:web:start` → `dist/solo-start.html` · `npm run build:app:start` (App) |
| **voll** (Standard) | alle, zusätzlich „Geld und Schulden“ und „Ich ziehe aus“ | `npm run build:web` → `dist/sozialleistungslotse.html` · `npm run build:app` |

SoLo Pflege & Rente (`VARIANTE=pflege`) ist davon nicht betroffen: dort gilt `UMFANG` nicht.

## Was in der Start-Version ausgeblendet ist

| Bereich | Ansichten (Adressen) | ausgeblendet an diesen Stellen |
|---|---|---|
| Geld und Schulden (`geld`) | `#sparen`, `#schulden`, `#haushalt`, `#pfaendung` | Startkachel, Suche (alle Ziele `geld`, `g-…`), Zeilen in „Mein Ordner“ (Haushaltsplan, Schulden-Liste, Pfändung), Knopf „Pfändung: Was muss mir bleiben?“ im Brief „Anderer Brief“, Löschliste in den Einstellungen |
| Ich ziehe aus (`ausziehen`) | `#ausziehen` | Startkachel, Suche (`ausziehen`, `a-…`), Zeile in „Mein Ordner“, Löschliste |

- Adressen und alte gespeicherte Ansichten in diese Bereiche öffnen die Startseite.
- Suche: Wörter zu Inkasso und Mahnbescheid führen zu „Anderer Brief“ (dort sind beide Briefarten erklärt).
- Texte, die anders lauten (13 Sprachen + Einfache Sprache): `src/lang/start/` (Löschen ohne „Schulden-Liste“ und „Pfändungsrechner“).
- **Gespeicherte Daten bleiben erhalten** (Schulden-Liste, Haushaltsplan, Pfändung, Haken „Ich ziehe aus“): Sie werden nicht gezeigt, aber auch nicht
  gelöscht. Weitergabe (SoLo-Datei/QR), Kopieren und Löschen von Vorgängen arbeiten wie bisher mit allen Daten. Nach einer Freischaltung sind sie wieder da.
- Der Code der Bereiche bleibt in der Datei (keine Größenersparnis, dafür Freischaltung ohne Umbau).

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
  Daten bleiben, 13 Sprachen ohne leere Texte, volle Fassung unverändert.
- CI baut zusätzlich `dist/solo-start.html` (Schritt „Start-Version bauen“).
