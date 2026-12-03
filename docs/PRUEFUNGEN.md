# Automatische Prüfungen

Übersicht der wiederkehrenden Prüfungen. Je Prüfung ein eigener Abschnitt (mehrere Sitzungen ergänzen diese Datei; nur den eigenen Abschnitt ändern). Ergebnisse zeigt `tools/sitzung-start.sh` zu Beginn jeder Sitzung.

## Pflege-Gegenrechnung

Stand 03.12.2026. Prüft, ob die App den Pflegegrad und die Pflegebeträge genau so rechnet wie das Gesetz.

| Was | Wo |
|---|---|
| Unabhängige Referenz (eigene Tabellen aus dem Gesetz, nicht aus dem App-Code) | `test/referenz-pflege.js` |
| Vergleichstest | `test/test-pflege-referenz.js [Anzahl je Weg]` |
| Schnell (je 20.000 Fälle, wenige Sekunden) | `test/listen/regeln.txt` (läuft bei jedem `npm test`) |
| Groß (je 1.000.000 Fälle, etwa 5 bis 7 Minuten) | `.github/workflows/schwer.yml`, Job „Logik-Test“, Schritt „Pflege-Gegenrechnung“ (sonntags, von Hand, bei Änderung an `src/rules.js`) |

**Quellen** (Volltext gelesen am 03.12.2026, gesetze-im-internet.de): § 15 SGB XI mit Anlage 1 (Einzelpunkte) und Anlage 2
(Punktbereiche, gewichtete Punkte); §§ 28a, 30, 36, 37, 40, 41, 42a, 43, 45b, 45f SGB XI. Die Beträge im Gesetzestext gelten seit
1.1.2025 (Bek. v. 14.11.2024, BAnz AT 12.12.2024 B7); § 30 SGB XI sieht die nächste Anpassung erst zum 1.1.2028 vor.

**Was verglichen wird**

| Weg | Eingabe | Verglichen |
|---|---|---|
| 1 Antworten | Zufallsantworten der geführten Selbsteinschätzung (`PflegeAssistent.eingabe` → `Pflege.rechne`): alle Bereiche, Vorfragen ja/nein/leer, alle Altersgruppen (Säugling, Grenze 18 Monate, Kind, Grenze 18 Jahre, Erwachsene), Bereich 5 mit den Antwortlisten der App, Inkontinenz, 4.K, besondere Bedarfskonstellation | Einzelpunkte und gewichtete Punkte je Modul, Wert Module 2/3, Gesamtpunkte, Säugling ja/nein, Pflegegrad |
| 2 Gutachten | Zufallsgutachten direkt an `Pflege.rechne`: alle Kategorien, freie Häufigkeiten pro Tag/Woche/Monat in Bereich 5, 5.12 täglich, 5.K, nur Monate angegeben | wie Weg 1 |
| Feste Grenzfälle | 12,5 Punkte genau, 3 × 4,3 = 12,9 (Gleitkomma-Falle), 5.12 täglich, Säugling mit 4.K, 5.K nur bei Kindern, 100 Punkte | Pflegegrad und Gesamtpunkte in App und Referenz |
| Beträge | `Rules.pflegeFuer(1..5)`, `RULES`, `Pflege.geld`, `Rules.pflegeKombi` | Pflegegeld § 37, Sachleistung § 36, Tages-/Nachtpflege § 41, Gemeinsamer Jahresbetrag § 42a, Entlastungsbetrag § 45b, Verbrauchshilfsmittel § 40 Abs. 2, Wohnumfeld § 40 Abs. 4, Wohngruppenzuschlag § 45f, Heim § 43; Pflegegrad 1 nur mit den Leistungen aus § 28a; Einheiten |

Empfindlichkeit von Hand geprüft (03.12.2026): eingebaute Fehler in der App (andere Bereichsgrenze Modul 4, anderer gewichteter
Wert Modul 3, Schwelle Pflegegrad 2 auf 28 bzw. Pflegegrad 4 auf 70,5, Faktor bei 4.9, Punkte „häufig“ in Modul 3, Faktor 5.13)
fallen alle auf. Hinweis: Eine Schwelle 27,5 statt 27 fällt nicht auf, weil Gesamtpunkte immer Vielfache von 1,25 sind (27 ist
nicht erreichbar); das ist gleichwertig und kein Fehler.

**Ergebnis des ersten Laufs:** keine Abweichung zwischen App und Gesetz (Pflegegrad, Punkte, Beträge).

**Offene Auslegungsfrage (für die Fable-Prüfung, App nicht geändert):** Kinder bis 18 Monate mit besonderer Bedarfskonstellation
(Gebrauchsunfähigkeit beider Arme und Beine). § 15 Abs. 7 SGB XI stuft Säuglinge „abweichend von den Absätzen 3, 4 und 6 Satz 2“
ein; nach dem Wortlaut gilt Abs. 4 (Pflegegrad 5 unter 90 Punkten) dort nicht. Die App folgt den Begutachtungs-Richtlinien und gibt
auch Säuglingen Pflegegrad 5 (`erweiterungen/pflege.js`, `rechne`, `besonders`). Der Test lässt hier beide Lesarten zu und zählt die
Fälle. Nicht eindeutig, daher keine Änderung; zu klären mit der aktuellen BRi-Fassung.

**Annahmen der Referenz, die nicht im Gesetz stehen** (BRi): Bei Kindern bis 18 Monate zählen die Module 1, 2 und 6 nicht (auch
gesunde Säuglinge sind dort unselbständig, § 15 Abs. 6); „bis zu 18 Monaten“ = unter 18 Monaten; Kind im Sinne von 5.K = unter 18 Jahren.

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
