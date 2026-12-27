# Farbkonzept (aus dem Logo, David 26.12.2026)

Alle Farben stehen als CSS-Variablen an **einer** Stelle: ganz oben in `src/template.html` (`:root`, Dunkelmodus in `@media (prefers-color-scheme: dark)` und `:root[data-theme="dark"]`).
Im übrigen CSS stehen nur Variablen. Ausnahme: Druckstile und die Logo-Zeichnungen.
`npm test` prüft beides mit `tools/kontrast-pruefen.js` (alle Paare, hell und dunkel). Tabelle: `node tools/kontrast-pruefen.js --tabelle`.

## Regeln
- **Farbe nur mit Aufgabe.** Je Seite eine Hervorhebung, alles andere weiß mit feiner Linie. Keine farbigen Flächen nebeneinander.
- **Dunkelgrün** (`--marke`, `--accent`): Knöpfe, Symbolfelder, Check-Kachel, „Nächster Schritt“. **Gelbgrün** (`--marke-hell`): der eine wichtigste Knopf und Zeichen auf Dunkelgrün, nie als Schrift oder Zeichen auf Weiß.
- Alle Bereiche haben dieselben Symbolfelder; unterschieden wird über Symbol und Text. Farbe ist nie die einzige Information.
- Auswahl neutral (`--accent-soft`), aktueller Menüpunkt zart gelbgrün (`--marke-zart`).
- Grün, Gold, Rot nur für den Status: wahrscheinlich, möglich/offen, Frist/Fehler. Klein, als Schrift oder Plakette.
- Startseite: nur Check-Kachel und eine offene Frist sind farbig.

| Rolle | Variable | hell | dunkel |
|---|---|---|---|
| Marke dunkel / hell / zart | `--marke` / `--marke-hell` / `--marke-zart` | #0c2f26 / #d4f545 / #eff9d4 | #35796a / #d4f545 / #2b4a2f |
| Startbild, dunkle Fläche am PC | `--marke-tief` | #0c2f26 | #0c2f26 |
| Bedienfarbe / Schrift darauf | `--accent` / `--accent-ink` | #0c2f26 / #ffffff | #d4f545 / #0c2f26 |
| Schrift / Nebentext / Feldrand | `--ink` / `--muted` / `--field` | #0f241e / #4c5c57 / #76847f | #eaf1ec / #aebdb5 / #7c9087 |
| Grund / Fläche / Linie | `--bg` / `--surface` / `--line` | #f6f8f5 / #ffffff / #dce1dc | #0b1a16 / #12261f / #284036 |
| Wahrscheinlich | `--ok` / `--ok-bg` | #1e643d / #d7f4e0 | #a5e3ba / #173a26 |
| Möglich, offen | `--warn` / `--warn-bg` | #6a5205 / #fbf1c7 | #f0d679 / #3a300c |
| Frist, Fehler | `--bad` / `--bad-bg` | #932d1c / #fee7e2 | #ffb3a3 / #45201a |

Schrift: Inter (`src/schrift/inter-solo.woff2`, Lateinisch und Kyrillisch), Überschriften 520, Fett 530 bis 540, Knöpfe 500, Menü 430, Text 400. Arabische Schriften: Schrift des Geräts.

## Zustände und Hinweise
| Zweck | Variablen |
|---|---|
| Wahrscheinlich (Plakette eckig) | `--ok` / `--ok-bg` |
| Möglich, Warnung | `--warn` / `--warn-bg` |
| Frist, Nicht, Fehler, „fehlt“, Löschen (einzige Verwendung von Rot) | `--bad` / `--bad-bg`, Schrift auf `--bad`: `--bad-on` |
| Keine Angabe, Info | `--na` / `--na-bg` |
| Tipp, persönlicher Hinweis, Beratungsmodus (hellgrün, kein Rot) | `--hint` / `--hint-bg`, Randbalken `--hint-rand` |
| Vom Brief erkanntes Feld | `--mark-bg`, `--mark-line`, `--mark-ink` |
| Antragsmappe (Papier bleibt weiß) | `--papier`, `--papier-ink`, `--papier-ink2`, `--papier-link`, `--papier-accent` (= `--accent` hell) |
| Fokusrahmen (Dunkelgrün, dunkel Weiß) | `--focus` |
| Feldrand, Kante, Dialog-Hintergrund | `--field`, `--kante`, `--overlay` |

## Unterkacheln `.uk-karte` (alle Unterseiten)
| Teil | Regel |
|---|---|
| Raster | `.uk-raster` (wie `.start-raster`: zwei Spalten, bei großer Schrift eine) |
| Karte | `<button class="uk-karte">`: weiß (`--surface`), Rand `--line`, Kante `--kante`, Radius `--r-kachel` (26 px), mind. 150 px hoch |
| Inhalt | Symbol (`.sk-sym`, `.kachel-sym` oder `.weg-sym` mit Linien-SVG), Titel `<b>`, Zusatz `<span>` (oder `.sk-txt` mit `b` und `span` wie auf der Startseite) |
| Farbe | Symbolfeld `--marke` mit Zeichen in `--marke-hell`, in jedem Bereich gleich |
| Übergang | Jede `.sk` außerhalb von `.start-raster` wird automatisch als weiße Unterkachel gezeigt; dazu die Themen-Listen in Geld sparen, Pfändung und Pflege. Neue Seiten bitte direkt mit `.uk-karte` bauen |

## Bausteine (Gestaltungs-System, Block am Ende des CSS in `src/template.html`)
| Baustein | Regel |
|---|---|
| Frist | `.frist` (Fläche `--bad-bg`, Balken 6 px `--bad`, Kalender-Symbol, Titel `.frist-wann` in `--fs-l`). Steht immer ganz oben im Ergebnis. Genutzt in Brief prüfen (erkannte Frist, Mahn- und Vollstreckungsbescheid, Widerspruchsfrist bei Bescheiden), Fristen-Hinweis auf der Startseite (`.fri-start`), Mein Ordner (`.fri-bis`). Unsichere Erkennung bleibt im Text gekennzeichnet, in normaler Größe |
| Hinweis-Kästen | drei Sorten: Tipp (`--hint`), Achtung (`--warn`), Frist/Fehler (`--bad`) |
| Plaketten | `.pill`: eckig (`--r-tag` 6 px), ohne Rand, Wort plus Zeichen; nie in der Bedienfarbe |
| Eingabefelder | überall derselbe Stil: Rand 2 px `--field`, Radius `--r-feld` (12 px), mind. 48 px hoch, im Fokus Rand `--accent` und Fokusrahmen `--focus` |
| Knöpfe | drei Ränge: Hauptknopf `.btn` (Fläche `--accent`, im Prüfpaket `.btn.primary`), Zweitknopf `.btn.ghost` (Rand 2 px `--accent`), Textlink `.linkbtn`. Chips (`.chip`) nur für Auswahl. Symbole in Knöpfen als Linien-SVG `.knopf-sym`, keine Emoji |
| Schrift | sechs Stufen: `--fs-xs` .875 rem (nur Zusatzangaben: Datum, Plakette, Status) · `--fs-s` 1 rem (Fließtext, alle Hinweise) · `--fs-m` 1,125 · `--fs-l` 1,25 · `--fs-xl` 1,5 · `--fs-xxl` 1,75 rem. Keine automatische Worttrennung in Überschriften, Plaketten und Knöpfen (`hyphens: none`); Kachel-Titel trennen mit Trennstrich statt ohne |
| Ergebnisblatt | bis 640 px Breite je Leistung eine Karte (Spaltenname aus `data-l`), im Druck Tabelle |
