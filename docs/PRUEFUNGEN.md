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

## Lesbarkeit

Prüfung: `node test/test-lesbarkeit.js` (in `npm run test:rules`). Stand des Berichts: 03.12.2026.

**Was gemessen wird** (je Text in `src/lang/de.json`, `src/lang/*/de.json`, `src/lang/einfach/**`, `src/lang/*/einfach.json`, Sie-Ebene `src/lang/sie/`):

| Maß | Einfache Sprache | Standardtext | Quelle |
|---|---|---|---|
| Wörter je Satz (längster Satz) | höchstens 15 | höchstens 25 | Einfache Sprache: „kurze Sätze, die bis zu 15 Wörter umfassen können“ (KOMMUNAL.DE, U. Roth, „Barrierefreie Kommunikation: Kurze Sätze, bitte!“, 29.06.2018). Standard: eigene Festlegung; amtliche Leitfäden nennen keine Zahl, nur „Seien Sie sparsam mit langen Sätzen“ (Bayer. StMI, „Freundlich, korrekt und klar“, 2008, Abschn. 3.5). |
| Nebensätze je Satz (Schachtelsatz) | höchstens 1 | höchstens 2 | DIN 8581-1:2024-05 (Einfache Sprache „kann Nebensätze enthalten“, vermeidet „komplexe Satzkonstruktionen“, nach DIN Media, abgerufen 03.12.2026); „Vermeiden Sie Schachtelsätze“ (Bayer. StMI 2008, Abschn. 3.5). |
| LIX (ab 30 Wörtern) | höchstens 45 | höchstens 55 | Björnsson 1968; Einordnung unter 40 leicht, 40–50 mittel, 50–60 schwer, über 60 sehr schwer (Lenhard & Lenhard, psychometrica.de, abgerufen 03.12.2026). |
| Wortlänge, Flesch nach Amstad | nur Bericht | nur Bericht | FRE = 180 − ASL − 58,5 × ASW (Amstad 1978). Silben genähert, darum keine Regel. Lange Wörter sind oft amtliche Namen (z. B. „Grundsicherungsgeld“), die bleiben müssen. |

Ausgenommen: förmliche Schreiben an Behörden (Briefformeln wie „Sehr geehrte“, „Hiermit“), Suchwörter (`src/lang/suche/woerter/`), Meta-Schlüssel. Einträge „=“ in Einfacher Sprache werden mit dem Standardtext und den strengen Regeln geprüft.

**Basisliste:** `test/listen/lesbarkeit-basis.json` hält den Ist-Stand vom 03.12.2026. Der Test meldet nur neue Verstöße; die Zahl der alten darf nur sinken (`--basis-aufraeumen` entfernt behobene Einträge, fügt nie neue hinzu). Satz- und Nebensatz-Erkennung ist eine Näherung (Abkürzungen, Ordinalzahlen und Platzhalter werden vorher geglättet).

| Ist-Stand | Texte | Satz zu lang | Schachtelsatz | LIX zu hoch |
|---|---|---|---|---|
| Einfache Sprache | 4889 | 151 | 25 | 11 |
| Standard/Sie | 4610 | 63 | 0 | 8 |

**Die 30 schwersten Texte** (gemessen an der Überschreitung der Richtwerte):

| # | Datei | Schlüssel | Art | Wörter | längster Satz | Nebens. | LIX | Flesch | Verstoß | längster Satz (Auszug) |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | einfach/brief/brief.json | `texte.Nicht geprüft: kostenaufwändige Ernährung, …` | einfach | 97 | 65 | 3 | 63 | 44 | satz, schachtel, lix | Geld für teures Essen wegen Krankheit, Mehrbedarf bei Behinderung, einmalige Kosten, Kürzungen (Sanktionen), … |
| 2 | einfach/brief/brief.json | `texte.Nicht geprüft: Mietenstufe der Gemeinde (bi…` | einfach | 77 | 54 | 1 | 52 | 46 | satz, lix | Das prüft SoLo nicht: die Mietenstufe der Gemeinde (bitte aus dem Bescheid nehmen), Geld aus Selbständigkeit,… |
| 3 | einfach/brief/brief.json | `texte.Einzutragen sind alle Personen der Bedarfsg…` | einfach | 34 | 34 | 2 | 55 | 53 | satz, schachtel, lix | Trag alle Personen ein, für die das Jobcenter zusammen rechnet: du, dein Partner oder deine Partnerin und eur… |
| 4 | einfach/b.json | `t.mu.frist` | einfach | 88 | 32 | 1 | 27 | 72 | satz | Nach einer Fehlgeburt ab der 13․ Schwangerschaftswoche darfst du eine Zeit lang nicht arbeiten: ab der 13․ Wo… |
| 5 | sie/einfach.json | `el.ks.d.karenz` | einfach | 84 | 32 | 1 | 31 | 77 | satz | Das freie erste Jahr gilt nicht, wenn die Miete über der Mietpreisbremse liegt, über einer Höchstgrenze pro Q… |
| 6 | einfach/brief/brief.json | `texte.Nicht geprüft: ob einzelne Beträge zu hoch …` | einfach | 38 | 29 | 1 | 45 | 58 | satz | Das prüft SoLo nicht: ob einzelne Beträge zu hoch sind (Wirtschaftlichkeitsgebot), was im Mietvertrag steht, … |
| 7 | einfach/a.json | `t.alg1.nahtlos` | einfach | 36 | 19 | 2 | 37 | 62 | satz, schachtel | Das gilt auch, wenn du wegen Krankheit nur eingeschränkt arbeiten kannst, solange die Rentenversicherung prüf… |
| 8 | einfach/a.json | `t.ggeld.u25Eltern` | einfach | 64 | 19 | 2 | 27 | 81 | satz, schachtel | Dann nimmt das Jobcenter an, dass deine Eltern dich unterstützen, wenn sie genug verdienen (§ 9 Abs․ 5 SGB II… |
| 9 | einfach/brief/brief.json | `texte.Nicht geprüft: kostenaufwändige Ernährung, …` | einfach | 37 | 26 | 1 | 39 | 60 | satz | Geld für teures Essen wegen Krankheit, den Mehrbedarf von 35 % bei Eingliederungshilfe, einmalige Kosten, Ver… |
| 10 | de.json | `t.kindergeld.mehr` | standard | 57 | 43 | 1 | 53 | 51 | satz | Kindergeld gibt es auch für Kinder bis 21, die keine Arbeit haben und bei der Agentur für Arbeit arbeitsuchen… |
| 11 | einfach/a.json | `t.uvg.getrennt` | einfach | 37 | 25 | 1 | 34 | 76 | satz | Er ist auch möglich, wenn dein Ehepartner lange weg ist: mindestens 6 Monate in einer Klinik, einem Heim oder… |
| 12 | einfach/pflege/pflege.json | `ui.erg.grenzen` | einfach | 39 | 25 | 0 | 39 | 82 | satz | Pflegegrad 1 gibt es ab 12,5 Punkten, Pflegegrad 2 ab 27, Pflegegrad 3 ab 47,5, Pflegegrad 4 ab 70 und Pflege… |
| 13 | einfach/scanpruef.json | `bp.vb.quellen` | einfach | 25 | 25 | 0 | 33 | 92 | satz | Quellen: (§ 44 SGB X; § 40 Abs․ 1 SGB II; § 116a SGB XII; § 11 Abs․ 5 BKGG; §§ 66, 67, 84 SGG; Wohngeld: §§ 5… |
| 14 | sie/einfach.json | `z.grenzen` | einfach | 48 | 25 | 0 | 43 | 52 | satz | Die App rechnet diese Dinge nur grob oder gar nicht: die genaue Mietobergrenze Ihrer Stadt, stark schwankende… |
| 15 | einfach/ausziehen2.json | `az.p.kindergeld.t` | einfach | 94 | 17 | 2 | 31 | 75 | satz, schachtel | Nach der ersten Ausbildung nur, wenn du höchstens 20 Stunden pro Woche arbeitest (§ 32 Abs․ 4 EStG). |
| 16 | einfach/ausziehen2.json | `az.p.papiere.t` | einfach | 38 | 18 | 0 | 63 | 9 | satz, lix | Für Ausbildung oder Job braucht dein Arbeitgeber deine Steuer-ID, dein Geburtsdatum (§ 39e Abs․ 4 EStG) und d… |
| 17 | de.json | `el.ks.d.karenz` | standard | 163 | 40 | 2 | 40 | 64 | satz | Ob das 1,5-Fache auch gilt, wenn dein erstes Jahr vor dem 1․7․2026 begonnen hat, ist nicht ausdrücklich gereg… |
| 18 | einfach/brief/brief.json | `texte.Ein Guthaben wird vom {1} im Monat nach der…` | einfach | 28 | 24 | 1 | 28 | 87 | satz | Ein Guthaben zieht das X im Monat danach von der Miete ab, die es zahlt (§ 22 Abs․ 3 SGB II, im SGB XII genau… |
| 19 | sie/de.json | `el.ks.d.karenz` | standard | 163 | 40 | 2 | 40 | 64 | satz | Ob das 1,5-Fache auch gilt, wenn Ihr erstes Jahr vor dem 1․7․2026 begonnen hat, ist nicht ausdrücklich gerege… |
| 20 | sie/einfach.json | `bp.w.bg` | einfach | 33 | 24 | 1 | 29 | 77 | satz | Sie, Ihr Partner oder Ihre Partnerin und Ihre Kinder unter 25, die bei Ihnen wohnen und nicht verheiratet sin… |
| 21 | einfach/ausziehen2.json | `az.p.wohngeld.t` | einfach | 61 | 16 | 2 | 30 | 80 | satz, schachtel | Bist du in einer Ausbildung oder einem Studium, für das es BAföG oder Berufsausbildungsbeihilfe geben kann? |
| 22 | einfach/f.json | `vg.auto.frage` | einfach | 31 | 16 | 2 | 26 | 89 | satz, schachtel | Wenn du das so einstellst, löscht die App sofort Vorgänge, die du länger nicht geändert hast. |
| 23 | einfach/pflege/pflege.json | `text.3.9.0` | einfach | 16 | 16 | 2 | 16 | 87 | satz, schachtel | Wie oft muss jemand helfen, weil die Person Dinge sieht oder glaubt, die nicht echt sind? |
| 24 | sie/einfach.json | `vg.auto.frage` | einfach | 31 | 16 | 2 | 26 | 83 | satz, schachtel | Wenn Sie das so einstellen, löscht die App sofort Vorgänge, die Sie länger nicht geändert haben. |
| 25 | ausziehen/de.json | `az.p.u25.t` | standard | 125 | 39 | 2 | 39 | 70 | satz | Das Jobcenter muss zusagen, wenn du aus schwerwiegenden sozialen Gründen nicht bei deinen Eltern wohnen kanns… |
| 26 | de.json | `el.ks.d.tod` | standard | 38 | 38 | 0 | 56 | 53 | satz, lix | Waren die Kosten vorher angemessen und ist ein Mitglied des Haushalts gestorben, muss die Miete mindestens 12… |
| 27 | einfach/a.json | `t.uvg.mitwirken` | einfach | 40 | 11 | 2 | 33 | 77 | schachtel | Sag dem Jugendamt alles, was du über den anderen Elternteil weißt. |
| 28 | einfach/ausziehen.json | `az.p.kv.t` | einfach | 100 | 14 | 2 | 29 | 77 | schachtel | Oder wenn du mehr als X im Monat verdienst (im Minijob gilt die Minijob-Grenze). |
| 29 | einfach/b.json | `t.pflegeplus.budget` | einfach | 42 | 15 | 2 | 30 | 71 | schachtel | Du kannst sie nutzen, wenn die Person, die dich pflegt, ausfällt oder eine Pause braucht. |
| 30 | einfach/brief/brief.json | `texte.Eine Anhörung kommt, bevor das Amt etwas zu…` | einfach | 51 | 14 | 2 | 22 | 85 | schachtel | Wenn du nicht antwortest, entscheidet das Amt nur mit dem, was es schon weiß. |

## Sicherheit der Abhängigkeiten

Workflow: `.github/workflows/sicherheit-abhaengigkeiten.yml` (montags 02:41 UTC und von Hand). Auswertung: `tools/sicherheit-auswerten.js`. Label: `pruefung-sicherheit`.

| Was | Wie |
|---|---|
| npm (Web und App) | `npm audit --omit=dev` für `package-lock.json` und `app/package-lock.json`, dazu OSV-Scanner (google/osv-scanner, feste Version mit Prüfsumme) |
| Android | Gradle-Lockfile wird im Lauf erzeugt (Init-Skript `dependencyLocking`, Repo bleibt unverändert). Geprüft wird nur `releaseRuntimeClasspath` (was in der App landet). Build-Werkzeuge (Lint, AAPT, Kotlin-Compiler) bleiben draußen: Sie brachten im ersten Lauf 39 Fehlalarme (netty, protobuf, guava-jre), die nie auf ein Handy kommen |
| iOS | Die App nutzt Swift Package Manager, kein CocoaPods. `Package.resolved` wird im Lauf erzeugt, soweit das unter Linux geht; sonst steht es im Bericht unter „nicht geprüft“. Die iOS-Plugins sind dieselben npm-Pakete wie in `app/package-lock.json` |
| Befund | hoch/kritisch (CVSS ab 7,0; FIRST CVSS v3.1, Abschnitt 5) oder Schadcode (MAL-…) in Paketen, die mit der App ausgeliefert werden. Dann Issue mit Label `pruefung-sicherheit` (ein offenes Issue wird aktualisiert, nie doppelt), Lauf rot. Ohne Befund wird das offene Issue geschlossen |
| Nicht als Befund | Entwicklungswerkzeuge (dev: Capacitor-CLI, ESLint, Playwright …). Sie landen nicht in der App und stehen nur im Bericht des Laufs |
| MobSF (Statikscan der APK) | weggelassen: APK-Build plus MobSF-Image kosten etwa 15–20 Minuten je Lauf; die Befunde (Manifest, Rechte, Netzwerk) decken `test/test-sicherheit.js` und `test/e2e-sicherheit.js` schon ab, der Rest wären ohne Handpflege meist Fehlalarme |

**Stand 03.12.2026 (lokal, OSV-Scanner v2.7.0):** `npm audit --omit=dev`: 0 Lücken in beiden Lockfiles. OSV: 0 Meldungen in ausgelieferten Paketen; 20 Meldungen (19 hoch, 1 mittel) im Entwicklungswerkzeug `tar` 7.5.22 (über die Capacitor-CLI in `app/package-lock.json`, dev), behoben ab 7.5.24 bzw. 8.0.0. Kein Befund für die App; `tar` bei Gelegenheit aktualisieren.

**Erster Lauf auf GitHub (03.12.2026, Lauf 47157803179):** kein Befund. Geprüft: beide package-lock.json, 95 Android-Bibliotheken der App (releaseRuntimeClasspath), iOS `Package.resolved` (unter Linux auflösbar). Der Lauf davor (alle Gradle-Konfigurationen) hatte Issue #253 angelegt (Fehlalarm aus Build-Werkzeugen); der Lauf ohne Befund hat es selbst geschlossen.

## Link-Prüfung

| Was | Wert |
|---|---|
| Workflow | `.github/workflows/link-pruefung.yml` (Name „Link-Prüfung“) |
| Zeitplan | montags 03:41 UTC, zusätzlich von Hand (workflow_dispatch) |
| Programm | `tools/link-pruefung.js`, Offline-Test `test/test-link-pruefung.js` |
| Meldung | ein Issue mit Label `pruefung-links` (angelegt bzw. aktualisiert; ohne Befund geschlossen) |
| Ergebnis | Artefakt `link-pruefung` (90 Tage): `link-pruefung.json` (alle Links mit Status, Ziel, Titel), `bericht.md`, `link-pruefung-titel.json` |

**Was gesammelt wird:** alle externen Links aus `src/template.html`, `src/*.js`, `src/*.html`, `src/lang/**/*.json`, `erweiterungen/*`, `content/*.json` (App-Daten; nicht `content/quellen/`, das sind Rohabrufe). `docs/` steht als eigener Abschnitt „nur Doku“. Links nur in Code-Kommentaren stehen als „Quellenangaben im Code“.

**Was geprüft wird:** HTTP-Status (Dateien wie PDF per HEAD, sonst GET), Weiterleitungsziel, bei PDFs Typ und Größe, bei Seiten der Titel. Höflich: 1,5 s Pause je Domain, höchstens 10 Domains gleichzeitig (je Domain nacheinander), Kennung „SoLo-Linkpruefung“, 20 s Zeitlimit, bei 429/502–504 bis zu 2 Wiederholungen. Netzfehler (keine Antwort, Zeitlimit) werden nach einer Minute ein zweites Mal geprüft; antworten 3 Links einer Domain in Folge nicht, wird der Rest dieser Domain nicht mehr einzeln abgefragt. Höchstens 180 s je Link.

**Befunde lesen:**

| Befund | Bedeutung | Was tun |
|---|---|---|
| tot | 404/410, Weiterleitung auf Fehlerseite oder Domain gibt es nicht mehr | neue amtliche Seite suchen, ersetzen, `docs/PRUEFLISTE.md` angleichen |
| kein PDF | PDF-Link liefert eine Webseite | Formular wurde verschoben |
| andere Domain | Weiterleitung auf eine fremde Domain | Ziel ansehen; amtlich und passend → Link ersetzen, sonst entfernen |
| Startseite | tiefer Link landet auf der Startseite | meist entferntes Formular: neues suchen |
| Titel geändert | Formularseite hat einen anderen Titel als gespeichert | Seite ansehen; passt sie noch, Vergleichsdatei erneuern (unten) |
| Zertifikat | Zertifikat abgelaufen/falsch, der Browser zeigt eine Sicherheitswarnung | Stelle prüfen; ggf. andere amtliche Adresse |
| Serverfehler / nicht erreichbar | 5xx oder Verbindung abgelehnt, auch beim zweiten Versuch | nächste Woche abwarten; bleibt es, von Hand prüfen |
| umgezogen (Hinweis, aufgeklappt) | Startseite einer Stelle leitet auf eine neue Domain, Link funktioniert | bei Gelegenheit neue Adresse eintragen; löst allein kein Issue aus |
| nicht prüfbar | keine Verbindung von GitHub aus (Zeitlimit/Abbruch; viele deutsche Behördenserver sperren Rechenzentren im Ausland), Bot-Schutz (401/403/428/429) oder unvollständige Zertifikatskette | kein Befund; Stichproben im Browser. Domains mit vielen Links stehen in einer Zeile, Einzelliste im Artefakt |

**Ausnahmen** (`tools/link-pruefung-ausnahmen.json`, jede mit Grund): `ignorieren` (keine Links für Nutzer, z. B. XML-Namensraum), `nicht_pruefbar` (Domain wird trotzdem abgefragt; Fehler erscheinen unter „nicht prüfbar“, nie verschwiegen), `weiterleitung_ok` (bekannte, geprüfte Umzüge), `kein_formular` (Seite ändert ihren Titel ständig).

**Titel-Vergleich erneuern:** aus dem Artefakt `link-pruefung-titel.json` nach `tools/link-pruefung-titel.json` kopieren und per PR einreichen (nur nach Sichtprüfung der geänderten Seiten).

**gesetze-im-internet.de** antwortet Servern von GitHub nicht (Zeitüberschreitung in allen Läufen am 03.12.2026). Die Links stehen deshalb als „von GitHub nicht prüfbar“ unter „nicht prüfbar“, nicht als tot (Ausnahme mit `nur_netzfehler`: antwortet die Seite doch, zählen 404 usw. normal). Prüfen in einer Sitzung mit Zugang: `node tools/link-pruefung.js --nur-gii --md /tmp/gii.md` (ohne `--issue`; vom Cloud-Rechner der Claude-Sitzung war die Seite am 03.12.2026 ebenfalls nicht erreichbar, also auf einem Rechner in Deutschland). Allgemein: `--nur-domain <host>`.

**Lokal:** `node tools/link-pruefung.js --sammeln` listet alle Links ohne Netz. Probelauf auf einem Arbeitszweig: `tools/link-pruefung-auftrag.txt` ändern und pushen (mit Zeile `issue: ja` auch Issue-Meldung).
