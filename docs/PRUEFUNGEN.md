# Prüfungen

Übersicht der wiederkehrenden Prüfungen. Jede Prüfung hat einen eigenen Abschnitt.

## Prüfpakete Sprachen

Stand: 03.12.2026. Ziel: Ehrenamtliche Muttersprachler (z. B. Sprachmittlerpool, Migrationsberatung) prüfen in 1–2 Stunden die wichtigsten
Übersetzungen. Anschreiben an die Ehrenamtlichen: `docs/SPRACHPRUEFUNG.md`.

| Schritt | Befehl | Ergebnis |
|---|---|---|
| 1. Pakete erzeugen | `node tools/sprachpakete.js` (Optionen: `--aus <Ordner>`, `--sprachen ar,fa`, `--teil1 300`, `--zip <Datei>`) | je Sprache `SoLo-Sprachpaket-<code>.xlsx` und `SoLo-Sprachpakete.zip` in `/home/claude/sprachpakete/` (nicht ins Repo, je Datei etwa 0,3 MB) |
| 2. Verschicken | Datei der Sprache per E-Mail mit dem Anschreiben | – |
| 3. Rückläufer einlesen | `node tools/sprachpakete-einlesen.js <Dateien oder Ordner> --aus vorschlaege.md [--json vorschlaege.json]` | Liste der Änderungsvorschläge mit Datei, in der der Text steht. **Nichts wird automatisch übernommen.** |
| 4. In einer Sitzung prüfen | Liste durchgehen, Vorschläge von Hand in die genannte Datei unter `src/lang/` einpflegen | danach `npm run test:rules`; bei Texten mit Fristen/Beträgen `docs/PRUEFLISTE.md` angleichen |
| 5. Sprache als geprüft markieren | erst wenn Teil 1 vollständig geprüft ist: Sprache aus `SPRACHEN_UNGEPRUEFT` in `src/app.js` streichen (nur `so`, `ps`, `fa-AF` stehen dort) | Hinweis „noch nicht von Muttersprachlern geprüft“ verschwindet |

**Inhalt jeder Datei**

| Blatt | Inhalt |
|---|---|
| Anleitung | Deutsch und Englisch: worum es geht, wie ausfüllen, Anrede (seriöses Du; Persisch, Dari, Paschtu höflich), Amtsbegriffe in Klammern und Platzhalter `{n}` bleiben, Rückgabe per E-Mail. Enthält den Sprachcode (`language code: …`) und den Stand (Datum, Commit). |
| Teil 1 (wichtig) | die ersten 300 Zeilen nach Wichtigkeit |
| Teil 2 | der Rest (freiwillig) |

Spalten: Nr., Wichtigkeit, Bereich, Schlüssel, Deutsch, Übersetzung, Passt? (ja/nein) (Auswahlliste), Besserer Vorschlag, Anmerkung (die letzten drei gelb).
Bei Arabisch, Persisch, Dari und Paschtu ist die Übersetzungsspalte rechtsbündig mit Leserichtung rechts nach links.

**Welche Texte**

- Nur die Start-Version (`UMFANG=start`, wie im Store), zusammengeführt wie in `scripts/build.js` (`i18nSource(variante('solo', 'start'))`).
- Weggelassen: ausgeblendete Bereiche „Geld und Schulden“ (`hb`, `sl`, `gs`, `sp`, `tv`, `pf`, `ms`, `sb`, `ip`), „Ich ziehe aus“ (`az`), Formular-Hilfe (`sc`)
  (Liste `AUSGEBLENDET` in `tools/sprachpakete.js`); leere Texte, Texte ohne Buchstaben, `meta.*` und Texte, die in der Sprache bewusst Deutsch sind (Amts- und Leistungsnamen).
- Etwa 2 750–2 800 Zeilen je Sprache.

**Wichtigkeit** (automatisch, `wichtigkeit()` in `tools/sprachpakete.js`)

| Wert | Bedeutung | Regel |
|---|---|---|
| 1 | Fristen, Recht, Geld | zuerst Schlüssel- und Textmuster aus `src/lang/denetz/wichtig.json` (Fristen, Warnungen, Ausschlüsse; Textmuster nicht bei Bedienelementen der Liste „nie“), dann Schlüssel `bp.*`, `fri.*`, `t.*`, `ppx`/`ppm`, `rb.*`, `foot.*`, `first.text`, dann jeder Text mit €, Euro, %, Prozent oder § |
| 2 | Bedienung | Knöpfe, Überschriften, Beschriftungen, Auswahl (`.btn`, `.label`, `.h`, `.0` …), Navigation, Einstellungen, Hilfe, kurze Texte ohne Satzende |
| 3 | Rest | alles andere |

Innerhalb gleicher Wichtigkeit: Rang (wichtig.json vor Schlüsselmuster vor Betrag), dann Bereich, dann Reihenfolge in der App.

**Rückläufer:** `.xlsx` aus Excel, LibreOffice, Numbers oder Google Tabellen, auch `.csv` (Trennzeichen automatisch). Die Sprache kommt aus dem
Dateinamen oder der Anleitung. Hinweise je Vorschlag: Platzhalter weichen ab, deutscher Text oder Übersetzung inzwischen geändert, Schlüssel unbekannt,
„nein“ ohne Vorschlag. Test: `test/test-sprachpakete.js` (Liste `regeln`). Excel-Baustein ohne npm-Abhängigkeit: `tools/xlsx-mini.js`.
