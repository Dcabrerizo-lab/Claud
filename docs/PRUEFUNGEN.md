# Automatische Prüfungen

> **Seit 27.12.2026 (David): Alle Prüfungen laufen nur noch auf der Auslieferfassung** (`node scripts/build.js` → `dist/solo-start.html`). Wo unten „drei Fassungen“, „Vollversion“ oder „SoLo Pflege & Rente“ steht, gilt das nur für ältere Stände. Ausnahme: Der Update-Test baut die veröffentlichte 1.10.0 als Vollversion.

> „Qualitätstor Punkt n“ in dieser Datei und in Testkommentaren ist die alte Nummerierung vom 13.12.2026. Verbindlich sind seit 27.12.2026 die fünf Tore in `docs/ABGABE-PRUEFUNG.md`.

> **Prüfpyramide nach Risiko (verbindlich seit 12.12.2026, ersetzt „Fable pausiert“ vom 12.12.2026 und „Fable sparsam“ vom 06.12.2026):** (1) GitHub: Tests, Fall- und Prüfbibliothek, amtliche Rechner bei jeder Änderung; (2) je PR ein Opus-Prüfer nur für die Änderung (Diff + betroffene Regeln/Fälle, keine Testwiederholung); (3) Fable nur für die Rechtsprüfung (Regeln, Beträge, Grenzen, Fristen, Rechtsaussagen) bei Gesetzesänderung und einmal vor jeder Version; (4) Urteilsfragen Opus nur vor einer Version mit Rest-Prüfauftrag; (5) Geräte, Nutzer, Muttersprachler: David. Risiko niedrig = nur Tests. Wo unten „Fable“ für andere Prüfungen steht, gilt Opus. Einzelheiten, Katalog aller Prüfungen und Wochenlauf: Abschnitt „Prüfbibliothek“ und `docs/PRUEFBIBLIOTHEK.md`.

Übersicht der wiederkehrenden Prüfungen. Je Prüfung ein eigener Abschnitt (mehrere Sitzungen ergänzen diese Datei; nur den eigenen Abschnitt ändern). Ergebnisse zeigt `tools/sitzung-start.sh` zu Beginn jeder Sitzung.

## Abgabe-Prüfung in fünf Toren

Seit 27.12.2026 (David) fest verankert, ersetzt die frühere Verkaufsreife-Prüfung: **`docs/ABGABE-PRUEFUNG.md`**. Tor 1 startet mit einem Knopfdruck: Actions → „Abgabe-Prüfung Tor 1“ (`.github/workflows/abgabe.yml`, `tools/abgabe.js`, Test `test/test-abgabe.js`).
Der Abgleich mit den amtlichen Rechnern bleibt Pflicht vor jeder Version und nach jeder Werte-Umstellung (nach den Werten 2027 erst, wenn die amtlichen Rechner umgestellt sind). Neue Fehlerarten werden ein dauerhafter Test mit Katalogeintrag.

## Prüfbibliothek Inhalte (Stufe 1, kostenlos auf GitHub, seit 12.12.2026)

Was Prüf-Agenten bei jeder Verkaufsreife von Hand angesehen haben, läuft automatisch mit `npm test` (Liste `test/listen/regeln.txt`), für alle drei Fassungen.

| Datei | Prüft |
|---|---|
| `test/pruefbibliothek/inhalte-sprachen.js` | Zahlen/Platzhalter je Sprache, Glossar (`inhalte-glossar.json`), Anrede, Schreibrichtung |
| `test/pruefbibliothek/inhalte-store.js` | Pflege-Store ohne ausgeblendete Bereiche, Zeitangaben, Stand-Angaben, Versionsnummern |
| `test/pruefbibliothek/inhalte-recht.js` | Impressum, Anbieter-Name, Anrede, Datenschutz ↔ Code (`inhalte-datenschutz.json`), Nutzungsbedingungen |
| `test/pruefbibliothek/inhalte-quellen.js` | Quelle + Datum je Wert in R, Rechtsstand in Store/Website |
| `test/pruefbibliothek/inhalte-technik.js` | Bauwächter Demo-Schlüssel, „Alles löschen“ + alter Stand, CSV-Formelschutz, Fremdverbindungen, Startgröße Start |
| `test/pruefbibliothek/inhalte-brief.js` | Briefdatum-Schreibweisen, Briefe ohne Bescheid |

Ampel: bekannter Fund (`test/pruefbibliothek/inhalte-bekannte-funde.json`, mit Fundstelle) = GELB, Test grün. Neuer Fund = ROT. Behoben, aber Eintrag noch da = ROT (Eintrag löschen). Befund abarbeiten: in `src/`/`docs/` beheben, Eintrag aus der Liste löschen. Alle Funde auf einmal: `PB_ALLE=1 node test/pruefbibliothek/inhalte-<teil>.js`.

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

**Auslegungsfrage geklärt (unabhängige Prüfung 03.12.2026): Die App ist richtig.** Kinder bis 18 Monate mit besonderer
Bedarfskonstellation (Gebrauchsunfähigkeit beider Arme und Beine) bekommen Pflegegrad 5, auch unter 70 Punkten. § 15 Abs. 7 SGB XI
(„abweichend von den Absätzen 3, 4 und 6 Satz 2“) ersetzt nur die Punktgrenzen (70 statt 90), schließt Abs. 4 aber nicht aus: Der
Gesetzgeber überlässt den Richtlinien, „ob und inwieweit eine besondere Bedarfskonstellation auch für Kinder und bezogen auf welche
Altersstufen gelten soll“ (BT-Drs. 18/5926 S. 114). Die vom BMG genehmigten Richtlinien regeln es ausdrücklich. App, Referenz und
Test kennen jetzt nur noch diese eine Lesart (`pgBri`/`auslegungsfrage` entfernt, drei feste Grenzfälle ergänzt).

**Annahmen der Referenz, die nicht im Gesetz stehen** (BRi vom 26.08.2026, alle bestätigt): Bei Kindern bis 18 Monate zählen die
Module 1, 2 und 6 nicht (BRi 6.5.1, 6.5.2, 6.5.6, 6.6.1; aus Modul 1 nur KF 4.1.B, statt Modul 4 nur KF 4.4.0); „bis zu 18 Monaten“
= unter 18 Monaten (BRi Kapitel 6: bis zum Tag, an dem das Kind den 18. Lebensmonat vollendet, §§ 187, 188 BGB); Kind im Sinne von
5.K = unter 18 Jahren (BRi Kapitel 6: bis zum vollendeten 18. Lebensjahr).

### Prüfvermerk (03.12.2026)

| Befund | Schwere | Korrektur | Quelle |
|---|---|---|---|
| Pflegegrad 5 bei Kindern bis 18 Monate mit besonderer Bedarfskonstellation: App richtig, keine Rechenänderung | Kein Fehler | Referenz und Test auf eine Lesart gestellt, feste Grenzfälle (0 Punkte, 17 Monate, 18 Monate) | § 15 Abs. 4 und 7 SGB XI, gesetze-im-internet.de/sgb_11/__15.html; BRi vom 26.08.2026 (genehmigt BMG 28.09.2026, in Kraft 01.10.2026), 6.6.1 und KF 4.1.B, md-bund.de; BT-Drs. 18/5926 S. 114, dserver.bundestag.de. Abruf jeweils 03.12.2026 |
| Ergebnistext nannte auch bei Kindern bis 18 Monate „weniger als 90 Punkten“; dort liegt die Grenze bei 70 | Mittel (falsche Zahl im Text, Ergebnis richtig) | Text mit Platzhalter `{punkte}` (70 oder 90) in allen 13 Sprachen und in Einfacher Sprache; Türkisch wegen der Endung umgestellt („{punkte} sınırının altında“) | § 15 Abs. 7 Nr. 4 SGB XI; BRi 6.6.1 |
| Quellenangabe im Code: „BRi Kapitel 5, 5.5.x, Fassung AOK-Download“ (nicht amtlich, alte Nummerierung) | Gering | Auf die geltende Fassung des Medizinischen Dienstes Bund umgestellt (Kinder jetzt Kapitel 6, 6.5.x, 6.6.1) | md-bund.de, „Übersicht über zentrale Änderungen“ vom 26.08.2026 |
| Module 1, 2, 6 bei Kindern bis 18 Monate; Altersgrenzen 18 Monate und 18 Jahre | Kein Fehler | Quellen in der Referenz ergänzt | BRi Kapitel 6, 6.5.1, 6.5.2, 6.5.6, 6.6.1 |

Die beiden offenen Punkte dieser Prüfung (Hinweis für Säuglinge, Hilfetexte gegen die neue BRi-Fassung) sind im folgenden Vermerk erledigt.

### Prüfvermerk (03.12.2026, Hilfetexte gegen die Begutachtungs-Richtlinien vom 26.08.2026)

Geprüft: Fragen und Hilfetexte der Selbsteinschätzung (`erweiterungen/pflege-fragen.js`, `pflege-assistent.js`, `pflege.js`,
`src/lang/pflege/*.json`, Einfache Sprache, Sie-Fassung) gegen die Begutachtungs-Richtlinien des Medizinischen Dienstes Bund vom 26.08.2026 (genehmigt BMG 28.09.2026, in Kraft 01.10.2026), Kapitel 5.8.3, 5.9.1 bis 5.9.6, 5.10.1, 6.5.1 bis 6.5.6, 6.6.1.
Quelle: md-bund.de/fileadmin/dokumente/Publikationen/SPV/Begutachtungsgrundlagen/261016_MDB_48_002_RICHTLINIE_PFLEGE_2026_16.pdf und „Übersicht zu den zentralen Änderungen“ (_Zentrale_AEnderungen_der_BRi_Pflege_2026_08_26.pdf), Abruf 03.12.2026. Rechenlogik unverändert, Referenz und Gegenrechnung unverändert grün (40.000 Fälle).

| Befund | Schwere | Korrektur | Quelle |
|---|---|---|---|
| Kinder bis 18 Monate: Die Frage nach beiden Armen und Beinen hatte nur den Hinweis für Erwachsene. Kein Baby kann stehen oder gehen; ein falsches „Ja“ ergibt sofort Pflegegrad 5 | Hoch (falsche Zusage möglich) | Eigener Hinweis `bk.hinweisBaby` für Kinder bis 18 Monate: gemeint ist, dass keine Bewegungen der Arme und Beine zu erkennen sind. 13 Sprachen und Einfache Sprache, Test `[pflege-sonderregel]` | BRi 6.5.1 [KF 4.1.B] („Eine besondere Bedarfskonstellation liegt auch dann vor, wenn bei Säuglingen keine Bewegungen der Extremitäten erkennbar sind“), 6.6.1 |
| Hilfetext 5.16 nannte „Verbote nach einer Operation“. Das steht nicht in den Richtlinien (nur Diät und Vorschriften zu vitalen Funktionen, mindestens sechs Monate) und es fehlte, dass die Einsicht bewertet wird, nicht das Vorbereiten der Diät | Mittel (Überschätzung möglich) | Text neu: ärztlich angeordnete Diät oder Vorschrift für Atmung oder Kreislauf, Beispiele aus den Richtlinien, „Das Zubereiten der Diät zählt hier nicht“. 13 Sprachen und Einfache Sprache | BRi 5.9.5 [F 4.5.16], 6.5.5 [KF 4.5.16]; BSG 12.12.2024, B 3 P 9/23 R, bsg.bund.de (Abruf 03.12.2026) |
| Hilfetext 5.1 nannte nur „Tropfen“. Seit 01.10.2026 zählen ausdrücklich auch Nasentropfen und Nasenspray | Gering | „Tropfen und Spray für Augen, Ohren oder Nase“. 13 Sprachen und Einfache Sprache | BRi 5.9.5 [F 4.5.1], 6.5.5 [KF 4.5.1]; Übersicht zu den zentralen Änderungen |
| Alte Fundstellen: Matrix „BRi 4.9.1“, Testfälle „BRi Abschnitt 5.6.1“, Kommentare „Kap. 5“ und „Kap. 6.2“ | Gering | Auf die neue Nummerierung gestellt (Erwachsene 5.9.x und 5.10.1, Kinder 6.5.x und 6.6.1, Formulargutachten 7.2) | Übersicht zu den zentralen Änderungen („Mit Einfügen des Kapitels 4 sind nachfolgende Kapitel … angepasst“) |
| Modul 6, „überwiegend selbständig“ bei 6.1 und 6.4 (neu gefasst: auch wer selbst planen kann, aber wegen Kommunikation oder Sinneswahrnehmung Hilfe beim Abstimmen braucht) | Kein Fehler | Keine Änderung: Die App hat je Kriterium keine eigenen Stufentexte, Fragen und Beispiele passen | BRi 5.9.6 [F 4.6.1], [F 4.6.4] |
| Bewertungsstufen (0/1/2/3, Modul 3: 0/1/3/5), Häufigkeiten in Modul 5 (Umrechnung auf den Tag: Monat durch 30, Woche durch 7; 5.12 bis 5.15: 4,3 bzw. 8,6 je Woche; Punktgrenzen), Kriterienliste der Module 1 bis 6, Beispiele Modul 3 | Kein Fehler | Keine Änderung | BRi 5.8.3, 5.9.1 bis 5.9.6, 5.10.1 (Berechnungsregeln Modul 5); Anlage 1 zu § 15 SGB XI |

Offen (nicht umgesetzt, Entscheidung oder eigener Auftrag nötig):

| Punkt | Schwere | Vorschlag | Quelle |
|---|---|---|---|
| Bereich 5: Die App sagt nirgends, dass nur ärztlich angeordnete Maßnahmen zählen (zum Beispiel Eincremen: allgemeine Hautpflege zählt nicht) | Mittel (Überschätzung möglich, besteht schon länger) | Satz im Hinweis zur Liste „Wobei hilft jemand?“ ergänzen; Wortlaut wegen 5.K (Frühförderung) abstimmen | BRi 5.9.5 „Bewertung“ |
| Modul 3 bei Kindern: Unruhe bei Unterzuckerung und Kratzen bei Neurodermitis zählen nicht in Bereich 3, sondern mit den Maßnahmen in Bereich 5. Der Hinweis zu 3.3 nennt „sich kratzen“ ohne diese Abgrenzung | Gering | Abgrenzung im Hinweis zu 3.3 oder im Kinder-Hinweis ergänzen | BRi 6.5.3 |
| Kinder von 18 Monaten bis 10 Jahre: Die Richtlinien legen je Kriterium fest, ab welchem Alter es bewertet wird (zum Beispiel 4.4.1 ab 2 Jahren, 4.4.11/4.4.12 ab 5 Jahren). Die App zeigt nur den allgemeinen Kinder-Hinweis | Mittel (Ergebnis bei Kleinkindern nur grob; besteht schon länger) | Eigener Auftrag: Alterstabellen der Kapitel 6.5 und 6.6.1 einbauen oder Ergebnis bei Kindern unter 11 Jahren deutlicher als grob kennzeichnen | BRi 6.5.x, 6.6.1 |
| Hinweis zu 4.K nennt „Ernährung über eine Sonde“; die Richtlinien nennen Trinkschwäche, sehr häufige oder tröpfchenweise Nahrungsaufnahme, Schluckstörungen, Erbrechen | Gering | Beispiel an die Richtlinien angleichen | BRi 6.5.4 [KF 4.4.0] |
| Stufe „schafft es meistens allein“ wird mit „braucht nur ab und zu Hilfe“ erklärt. Nach den Richtlinien ist auch überwiegend selbständig, wer jedes Mal nur wenig Hilfe braucht (Bereitlegen, Auffordern, Anwesenheit zur Sicherheit) | Gering | Erklärung auf „nur wenig Hilfe“ umstellen | BRi 5.8.3 |
| Neue Übersetzungen (3 Texte je Sprache) ohne muttersprachliche Prüfung, vor allem Paschtu und Somali | Gering | In die Sprachpakete aufnehmen | – |

### Prüfvermerk (03.12.2026, Gutachten-Import: Kästchen lesen und Gegenrechnung der gewichteten Punkte, PR #264)

Geprüft: `erweiterungen/pflege-import.js` (`kaestchen`, `angabenAus`, `gegenrechnung`), Hinweis in `erweiterungen/vorschau.js` (`#pf-gegen`), Einfache Sprache in `src/lang/einfach/brief/brief.json`.
Quellen (alle Abruf 03.12.2026): § 15 SGB XI, Anlage 1 und Anlage 2 zu § 15 (gesetze-im-internet.de/sgb_11/__15.html, anlage_1.html, anlage_2.html); Begutachtungs-Richtlinien des Medizinischen Dienstes Bund vom 26.08.2026 (md-bund.de/fileadmin/dokumente/Publikationen/SPV/Begutachtungsgrundlagen/BRi_Pflege_26_08_2026.pdf): Kapitel 5.10.1 (Berechnungsregeln), Kapitel 6 (Kinder), Formulargutachten Erwachsene und Kinder; § 84 Abs. 1 und § 66 SGG (Widerspruchsfrist).

| Befund | Schwere | Korrektur | Quelle |
|---|---|---|---|
| Punktbereiche und gewichtete Punkte aller 6 Module, Höchstsummen 15 / 33 / 65 / 54 / 15 / 18, Modul 3 Spalten 0 / 1 / 3 / 5, Kriteriennummern 4.1.1 bis 4.6.6 (Kinder: KF …) | Kein Fehler | – | Anlage 1 und 2 zu § 15 SGB XI; BRi 5.10.1 und Formulargutachten |
| Muster: Modul 1 Summe 5 → 5 (Gutachten 2,50), Modul 6 Summe 6 → 7,5 (Gutachten 3,75) wird richtig gemeldet | Kein Fehler | – | Anlage 2: Modul 1 „4 – 5“ → 5; Modul 6 „4 – 6“ → 7,5 |
| Module 2 und 3 haben nur einen gemeinsamen Wert (der höhere). Schreibt ein Gutachten beim niedrigeren Modul 0 („entfällt“) oder bei beiden den gemeinsamen Wert, kam der Hinweis „passen nicht zur gesetzlichen Tabelle“ zu Unrecht | Mittel (falscher Hinweis) | Kein Hinweis bei 0 im nicht höheren Modul und beim gemeinsamen Wert; fehlt das andere Modul, wird nur gemeldet, was nie stimmen kann (über 0, unter dem Tabellenwert). Test über alle Kombinationen der Summen und Werte | § 15 Abs. 3 Satz 2 SGB XI; Anlage 2 („Höchster Wert aus Modul 2 oder Modul 3“); BRi 5.10.1 |
| „11.25“ (Punkt statt Komma) wurde als 11 gelesen, „2 50“ als 2 → falscher Hinweis möglich | Mittel (falscher Hinweis) | Punkt als Dezimalzeichen erlaubt; Hinweis nur, wenn der gelesene Wert ein Tabellenwert des Moduls ist (sonst eher Lesefehler) | Anlage 2 (nur 5 Werte je Modul möglich) |
| Hinweistext behauptete als Tatsache „Die Punkte im Gutachten passen nicht …“; kein Wort dazu, dass auch das Lesen falsch sein kann, dass der Pflegegrad gleich bleiben kann, und wogegen man sich wehrt | Mittel (zu sichere Aussage) | Neuer Text: „Bitte nachsehen bei Modul … Gelesen wurden … Nach der gesetzlichen Tabelle wären es … Zuerst beide Zahlen mit dem Gutachten vergleichen … prüfen lassen … Ob sich der Pflegegrad dadurch ändert, steht nicht fest. Gegen den Bescheid der Pflegekasse ist Widerspruch möglich. Die Frist steht im Bescheid, meist 1 Monat.“ Ohne Du-Anrede, auch in Einfacher Sprache | § 84 Abs. 1 SGG (1 Monat nach Bekanntgabe), § 66 Abs. 2 SGG (1 Jahr ohne richtige Belehrung); das Gutachten selbst ist kein Bescheid |
| Hinweis „… ist im Gutachten kein Kästchen oder mehr als ein Kästchen angekreuzt“ stimmte nicht immer (auch bei fehlender Spaltenzeile, anderer Zahl von Kästchen, unpassendem Namen) | Gering | „Nicht sicher erkannte Kreuze: N. Diese Bewertungen bitte selbst aus dem Gutachten eintragen.“ | Code `kaestchen` |
| Modul 5: Die Einzelpunkte sind immer ganze Zahlen (0 bis 15), die Tabelle gilt. Gegengerechnet wird nur bei ganzer „Summe der Einzelpunkte Modul 5“; Angaben wie „1,5 Punkte“ oder Häufigkeiten werden zu Recht nicht gegengerechnet | Kein Fehler | – | Anlage 1 Modul 5 (Umrechnung in Einzelpunkte 0/1/2/3 bzw. 0/1/2/3/6), Anlage 2 |
| Kinder: Die Tabelle Summe → gewichtete Punkte gilt unverändert, auch bis 18 Monate (dort nur Module 3, 5 und 20 Einzelpunkte für KF 4.4.0; anders sind nur die Pflegegrad-Grenzen). Gegenrechnung muss nicht abschalten | Kein Fehler | Quelle im Code ergänzt | § 15 Abs. 6 und 7 SGB XI; Anlage 1 Ziffer 4.K; BRi Kapitel 6 („Gewichtung der Summe der Einzelpunkte erfolgt ebenfalls analog der Beurteilung Erwachsener“) |
| Sicherheit: Hinweise über `textContent`, nichts wird gespeichert, kein Muster-Gutachten im Repo | Kein Fehler | – | Code |

**Offen (gering, kein falscher Hinweis möglich):**
- Das amtliche Formulargutachten schreibt je Modul nur „Summe der Einzelpunkte: … Gewichtete Punkte: …“ ohne „Modul N“. Dort greift die Gegenrechnung nicht (kein Hinweis). Eine Zuordnung über die Überschrift wäre möglich, braucht aber echte Muster.
- Kinder unter 11 Jahren: Die Einzelpunkte ergeben sich aus dem Vergleich mit altersentsprechend entwickelten Kindern (BRi Kapitel 6), nicht allein aus der angekreuzten Spalte. Der Import übernimmt die Spalte; die Summe der App kann deshalb von der Summe im Gutachten abweichen (bestand schon beim Lesen aus Text; der Ergebnistext weist bei Kindern auf den Vergleich hin). Zeilen mit „KF 4.1.1“ (KF als eigenes Wort) werden aus Kästchen nicht übernommen.
- Die beiden Hinweise gibt es nur auf Deutsch und in Einfacher Sprache.

## Prüfpakete Sprachen

Stand: 03.12.2026. Ziel: Ehrenamtliche Muttersprachler (z. B. Sprachmittlerpool, Migrationsberatung) prüfen in 1–2 Stunden die wichtigsten
Übersetzungen. Anschreiben an die Ehrenamtlichen: `docs/SPRACHPRUEFUNG.md`.

| Schritt | Befehl | Ergebnis |
|---|---|---|
| 1. Pakete erzeugen | `node tools/sprachpakete.js` (Optionen: `--aus <Ordner>`, `--sprachen ar,fa`, `--teil1 300`, `--zip <Datei>`) | je Sprache `SoLo-Sprachpaket-<code>.xlsx` und `SoLo-Sprachpakete.zip` in `/home/claude/sprachpakete/` (nicht ins Repo, je Datei etwa 0,3 MB) |
| 2. Verschicken | Datei der Sprache per E-Mail mit dem Anschreiben | – |
| 3. Rückläufer einlesen | `node tools/sprachpakete-einlesen.js <Dateien oder Ordner> --aus vorschlaege.md [--json vorschlaege.json]` | Liste der Änderungsvorschläge mit Datei, in der der Text steht. **Nichts wird automatisch übernommen.** |
| 4. In einer Sitzung prüfen | Liste durchgehen, Vorschläge von Hand in die genannte Datei unter `src/lang/` einpflegen | danach `npm run test:rules`; bei Texten mit Fristen/Beträgen `docs/PRUEFLISTE.md` angleichen |
| 5. Sprache als geprüft markieren | erst wenn Teil 1 vollständig geprüft ist: Sprache aus `SPRACHEN_UNGEPRUEFT` in `src/app.js` streichen (SoLo: `so`, `ps`, `fa-AF`; SoLo Pflege & Rente seit 05.12.2026: alle 12 Fremdsprachen) | Hinweis „noch nicht von Muttersprachlern geprüft“ verschwindet |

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

**gesetze-im-internet.de** antwortet Servern von GitHub oft nicht (Zeitüberschreitung in den ersten Läufen am 03.12.2026; im Probelauf 4 am selben Abend dagegen alle 203 Links beantwortet). Zeitlimits und Verbindungsabbrüche zählen dort deshalb als „von GitHub nicht prüfbar“ unter „nicht prüfbar“, nicht als tot (Ausnahme mit `nur_netzfehler`: antwortet die Seite, zählen 404 usw. normal). Bleibt die Seite länger unerreichbar, von Hand prüfen: `node tools/link-pruefung.js --nur-gii --md /tmp/gii.md` (ohne `--issue`; in einer Claude-Sitzung mit `NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS=~/.ccr/ca-bundle.crt`). Allgemein: `--nur-domain <host>`.

**Lokal:** `node tools/link-pruefung.js --sammeln` listet alle Links ohne Netz. Probelauf auf einem Arbeitszweig: `tools/link-pruefung-auftrag.txt` ändern und pushen (mit Zeile `issue: ja` auch Issue-Meldung).
## Netzmitschnitt

Workflow: `.github/workflows/schwer.yml`, Job „Android-Emulator API 35“ (sonntags 02:37 UTC, vor Releases, von Hand; nur dieser Teil: Run workflow → „nur_netz“). Skripte: `tools/netz-mitschnitt.sh` (Aufzeichnung), `tools/netz-bedienung.js` (fester Bedienablauf), `tools/netz-auswertung.js` (Entscheidung, `--selbsttest`). Label: `pruefung-netz`. Ausführlich: `docs/PLAY-DATENSICHERHEIT.md`, Abschnitt 7.

| Was | Wie |
|---|---|
| Warum in schwer.yml und kein eigener Workflow | APK-Bau und Emulator-Start sind dort schon da; der Mitschnitt kostet ca. 5 Minuten mehr statt eines eigenen Laufs mit Bau und Start (ca. 15 Minuten) |
| Bedienablauf | Start, Leistungs-Check mit Postleitzahl, Brief prüfen (Text und Scan-PDF), Texterkennung ML Kit (muss Text erkennen), Pflege-Einschätzung, Fristen, Einstellungen; danach 45 s Ruhe, Hintergrund-Aufgaben sofort ausführen, zweiter Kaltstart |
| Befund | ein Zähler der App-UID über 0 (iptables, Android-Datenzählung) oder ein Socket der App nach außen → Job rot, Issue `pruefung-netz` (offenes Issue wird ergänzt, nie doppelt). Ohne Befund wird ein offenes Issue geschlossen |
| Hinweis statt Befund (seit 05.12.2026, Issue #275) | nur Schriftdaten, die die Google Play-Dienste von fonts.gstatic.com laden und SoLo zurechnen: Kernel-Zähler bestätigt 0, kein Socket, ganze Android-Datenzählung unter Marke 0x6001, nicht mehr als der Verkehr mit fonts.gstatic.com, Abfrage im Logcat „FontLog“ in der App-Zeit. Fehlt eine Bedingung: Befund |
| Unvollständig (Job rot, kein Issue) | ein Beleg fehlt: Kontrollregel zählt nicht, Mitschnitt leer, WLAN an, ML Kit nicht ausgelöst |
| Kein Befund | Verkehr anderer UIDs (System, Google Play-Dienste); steht nur in der Ziel-Tabelle des Berichts |
| Befund lesen | Summary des Laufs, Abschnitt „Verbindungen der App“: Ziel, TLS-Name (SNI), Bytes. Rohdaten im Artefakt `netz-mitschnitt` (pcap für Wireshark) |

**Erste Läufe (03.12.2026, Läufe 47159635851 und 47173461669): Befund**, Issue #256. Die App (WebView im App-Prozess) hat Abfragen an `content-autofill.googleapis.com` geschickt (Autofill-Vorhersagen von Chromium zu Formularfeldern), ca. 8–10 s nach dem Start; Autofill-Dienst im Emulator: „Autofill mit Google“. ML Kit/Datatransport hat nichts gesendet (6 Ereignisse verworfen). Abhilfe (PR #258): Netzsperre für die WebView der App (androidx.webkit `ProxyController`); die Autofill-Ausnahme allein reichte nicht (Lauf 47176659015). Danach **kein Befund** (Lauf 47182100355, Testlauf auf dem Branch). Siehe `docs/PLAY-DATENSICHERHEIT.md`, Abschnitt 7.

## Werte-Wächter

`tools/werte-waechter.js` läuft mit dem Gesetzes-Wächter (montags, von Hand) und meldet ins selbe Issue `pruefung-gesetze`. Er vergleicht Beträge auf dem Familienportal des Bundes mit `src/rules.js`: Kinderzuschlag und Unterhaltsvorschuss. Grund: Der Höchstbetrag beim Kinderzuschlag steht nicht im Gesetz, er folgt aus Existenzminimum und Kindergeld. Der Gesetzes-Wächter kann ihn deshalb nicht sehen (28.12.2026: SoLo rechnete für 2027 noch mit 297 € statt 304 €). „nicht prüfbar“ heißt: Seite nicht erreichbar oder umgebaut. Zweimal hintereinander ist das ein Befund, dann von Hand ansehen. Das Issue entsteht auch, wenn der Gesetzes-Wächter abbricht. Test: `test/test-werte-waechter.js`.

## Vordruck-Wächter

Stand 25.12.2026 (Wunsch David: „man muss überprüfen, ob es neue Anträge gibt“). Merkt jede Woche, ob ein Amt einen Vordruck geändert, verschoben oder ersetzt hat, den SoLo ausfüllt.

| Was | Wo |
|---|---|
| Werkzeug | `tools/vordruck-waechter.js` (`--liste`, `--nur ID,ID`, `--bericht`, `--json`, `--stand-neu`, `--dateien <Ordner>`) |
| Adressen und Fassungen | dort, wo die App sie liest: `src/antragsweg-app.js` (DATEIEN), `src/pdf-ausfuellen.js`, `src/ausfuellhilfe-daten.js`, Listen `FASSUNGEN` der Rechenteile |
| Amtliche Seite je Vordruck | `tools/vordruck-seiten.json` (nur Seite und Suchwort, keine Datei-Adressen) |
| Vergleichsstand (Felder, Text je Seite, Dateien auf der Amtsseite) | `docs/vordruck-stand.json`, vom Werkzeug erzeugt |
| Workflow | `.github/workflows/vordruck-waechter.yml`: täglich 04:47 UTC und von Hand; Ausfüll-Nachweis und Mitliefern mittwochs. Ein Befund wird immer als Issue gemeldet, auch nach einem Push; bleibt er gleich, kommt kein neuer Kommentar. Rechnername nicht gefunden: erst nach dem zweiten Versuch „tot“ |
| Meldung | ein offenes Issue mit Label `pruefung-vordrucke` (wird aktualisiert, nie doppelt; schließt sich nicht von selbst) |
| Offline-Test | `test/test-vordruck-waechter.js`: Jede Fassung braucht Adresse, amtliche Seite (oder Grund) und Feldliste |

| Befund | Bedeutung | Was tun |
|---|---|---|
| neue Fassung | SoLo erkennt die Datei nicht mehr und nimmt sie nicht an; der Bericht nennt neue, weggefallene und umbenannte Felder | Felder neu zuordnen, Fassung **zusätzlich** eintragen (alte Datei kann noch im Umlauf sein) |
| Seite verlinkt unsere Datei nicht mehr | meist gibt es einen Nachfolger; der Wächter prüft die dort verlinkte Datei gleich mit | Adresse ändern, bei unbekannter Fassung vorher zuordnen |
| neue Datei auf der Seite | zusätzlicher Vordruck, z. B. für das neue Jahr | ansehen, wenn nötig aufnehmen |
| Felder gleich, Text geändert | Eine Frage, ein Betrag oder nur der Stand kann sich geändert haben | genannte Seiten lesen |
| Adresse tot | 404 oder keine PDF mehr | neue Datei suchen |
| nicht prüfbar | 403, Zeitlimit, Serverfehler (nach zweitem Versuch): kein Befund | im Browser laden, dann `node tools/vordruck-waechter.js --dateien <Ordner>` |

**Vergleichsstand erneuern:** erst die Befunde abarbeiten, dann aus dem Artefakt `vordruck-pruefung` die Datei `vordruck-stand.json` nach `docs/` kopieren und per PR einreichen. Eine unbekannte Fassung überschreibt den alten Stand nie.
**Neuer Vordruck in SoLo:** Der Test verlangt einen Eintrag in `tools/vordruck-seiten.json` und die Feldliste (`--dateien <Ordner> --stand-neu docs/vordruck-stand.json`).
**Höflich:** nacheinander, 2 s Pause je Rechner, Kennung „SoLo-Vordruck-Waechter“, ein zweiter Versuch nach einer Minute. Sperren werden nicht umgangen. PDFs bleiben im Arbeitsspeicher.
**Grenzen:** Der Wächter kennt nur Vordrucke, die SoLo schon ausfüllt. Neue Landesvordrucke für Länder ohne Eintrag, das Online-Formular zum Rundfunkbeitrag und reine Auswahllisten im Feldvergleich sieht er nicht.

## Ausfüll-Nachweis

Stand 25.12.2026 (Frage David: „Wie können wir sicherstellen, dass die angegebenen Formulare auch ausgefüllt werden?“). Füllt jede Woche und nach jeder Änderung an den Rechenteilen **jeden** Vordruck am amtlichen Original mit erfundenen Haushalten aus, öffnet die Datei neu und liest alles zurück.

| Was | Wo |
|---|---|
| Werkzeug | `tools/ausfuell-nachweis.js` (`--nur ID`, `--teil 1/4`, `--bericht`, `--lager <Ordner außerhalb>`, `--dateien`, `--offen`, `--vorschlag`, `--stand-neu`) |
| Liste der Vordrucke | aus dem Code, dieselbe wie beim Vordruck-Wächter; dazu ältere Fassungen (`weitere` in `tools/vordruck-seiten.json`) |
| Haushalte | `tools/ausfuell-haushalte.js`: „einfach“ (eine Person, ein Kind) und „voll“ (Paar, drei Kinder, Großmutter, Lohn, Miete) und „groß“ (dazu zwei Kinder und ein Erwachsener); die Fragen von SoLo werden dafür wirklich beantwortet. Jobcenter: `test/haushalt-jobcenter.js` |
| Was mit jedem Feld ist | `tools/ausfuell-felder.json`: Muster → Punkt aus „selbst eintragen“ oder Grund |
| Vergleichsstand | `tools/ausfuell-stand.json`: Prüfwert der Zuordnung, ungeklärte, nie gefüllte Felder und übliche Einträge je Fassung |
| Workflow | `vordruck-waechter.yml`, Job `ausfuellen`; Bericht als Tabelle in der Zusammenfassung und als Artefakt `ausfuell-nachweis` |
| Meldung | ein offenes Issue mit Label `pruefung-ausfuellen` |
| Offline-Test | `test/test-ausfuell-nachweis.js` mit eingebauten Fehlern (Feld vertauscht, Eintrag weggelassen, gekürzt, Unterschrift ausgefüllt …) |

| Rot, wenn | Was tun |
|---|---|
| ein geplanter Eintrag fehlt, im falschen Feld steht, gekürzt oder im Ausdruck nicht zu lesen ist; etwas Ungeplantes oder die Unterschrift ausgefüllt ist | Rechenteil berichtigen |
| etwas nicht passte und nicht in „selbst eintragen“ steht | `vonHand()` oder Text ergänzen |
| Zuordnung der Felder geändert | am Original ansehen (gefüllte Seite als Bild), dann Stand erneuern |
| neue ungeklärte Felder, oder ein sonst üblicher Eintrag (mindestens jeder fünfte Haushalt) kommt gar nicht mehr vor. Seltene Felder sind nur ein Hinweis | Feld zuordnen, Regel ergänzen oder den weggefallenen Eintrag zurückholen |

**Stand erneuern:** Abweichungen ansehen, dann `ausfuell-stand.json` aus dem Artefakt nach `tools/` kopieren (oder örtlich `--nur ID --stand-neu`). **Nicht geprüft** (403, Zeitlimit, Datei holt die Person selbst) steht immer in der Tabelle, nie als grün; solche Dateien im Browser laden und mit `--dateien <Ordner>` prüfen.
**Grenzen:** Ob ein Feld dasselbe fragt wie SoLo, sieht das Werkzeug nur bei Namen, Geburtsdatum, Anschrift, Telefon, IBAN und Ja/Nein an der Beschriftung. Alles andere sichert der Prüfwert der Zuordnung: Sie wurde einmal am Bild geprüft und darf sich nicht unbemerkt ändern. Umrisse für fremde Buchstaben sind kein lesbarer Text (`test/test-schriftzug.js`).

**Mitgelieferte Vordrucke** (Schalter, Standard aus; docs/VORDRUCKE-LAENDER.md „Mitliefern“): Job `mitliefern` in `vordruck-waechter.yml` holt die Dateien in einen temporären Ordner und lässt `test/test-vordrucke-mitliefern-browser.js` jeden Vordruck im echten Browser am PC ausfüllen, Schalter an und aus, Feld für Feld gleich wie der Ausfüll-Nachweis. Bei der Familienkasse vergleicht er auch die eingebetteten Daten (XFA). Rot: gleiche Datei zuerst mit `tools/ausfuell-nachweis.js --nur ID` prüfen; ist sie dort grün, liegt es am Weg in der App. Örtlich: `VORDRUCKE_ORDNER=<Ordner> NUR=WG-BY node test/test-vordrucke-mitliefern-browser.js`. Ohne Dateien prüft `test/test-vordrucke-mitliefern.js` den Bau.

## Teilweise gefüllte Formulare

Eine einfache Regel (`src/formulare-paket.js`, Entscheidung 28.12.2026):

| Stand des Antrags | Was SoLo einträgt |
|---|---|
| Alle Fragen beantwortet | alles, genau über den normalen Weg |
| Noch etwas offen | nur Name, Geburtsdatum, Anschrift und Telefon der antragstellenden Person, in den Feldern der Liste `FEST`, und nur, wenn der Wert wörtlich die eigene Angabe ist |
| Vordruck steht noch nicht fest (`KLAEREN`, z. B. Miete oder Eigentum, für welches Kind) | nichts; SoLo nennt die klärende Frage |
| Formular hätte noch keinen einzigen Eintrag | keine Datei, „Noch keine Datei“ |

„Formular ansehen“ (`src/formular-ansicht.js`) zeigt dieselbe Datei als Bild mit Nummern. Welche Frage zu welchem Feld gehört, sagt `src/formular-stellen.js`: nur Anzeige, nie zum Eintragen. Test `[formular-ansicht]`. Abschalten: `ANSICHT` in `src/antragsweg-app.js`.

Neuer Vordruck: Felder erst in `FEST` eintragen, wenn sie am Vordruck geprüft sind. Test `[paket-teil]` (`test/test-formulare-paket.js`) vergleicht jeden Eintrag mit vollständigen Fortsetzungen zufälliger Haushalte; der Startwert wechselt täglich. Meldet er etwas: ernster Fehler, mit `S=… NUR=… SPUR=1` wiederholen. Die Tabelle der Abhängigkeiten (feinere Regel) liegt abgeschaltet auf dem Zweig `claude/formular-tabelle`.

## Gesetzes-Wächter

Stand 03.12.2026. Erkennt jede Woche, ob sich der Wortlaut einer Vorschrift geändert hat, auf die SoLo sich stützt.

| Was | Wo |
|---|---|
| Werkzeug | `tools/gesetze-waechter.js` (`--liste`, `--pruefen [--bericht datei.md]`, `--stand [--nur "SGB II § 22,…"]`) |
| Zitierte Vorschriften mit Fundstellen | `docs/gesetze-liste.json` (wird bei jedem Lauf neu gesammelt) |
| Vergleichsstand (Normtext, Prüfsumme, Quelle, Änderungsvermerk, Abrufdatum) | `docs/gesetze-stand.json` |
| Workflow | `.github/workflows/gesetze-waechter.yml`: montags 04:23 UTC und von Hand (Modus `pruefen` oder `stand`) |
| Meldung | ein offenes Issue mit Label `pruefung-gesetze` (wird bei weiteren Befunden aktualisiert, nie doppelt) |
| Offline-Test des Parsers | `test/test-gesetze-waechter.js` (in `test/listen/regeln.txt`) |

**Was gesammelt wird:** Zitate wie „§ 6a BKGG“, „§ 22 Abs. 3 SGB II“, „§§ 19, 20 SGB II“, „Art. 12 AGVwGO“, „Anlage 1 WoGG“
und Links auf gesetze-im-internet.de bzw. gesetze-bayern.de in `src/`, `erweiterungen/`, `docs/QUELLEN.md`, `docs/PRUEFLISTE.md`,
`docs/rechtsmatrix/` und `docs/WERTE-2027.md` (03.12.2026: 411 Normen). Geprüft wird die ganze Norm (Absatz- und Satzangaben
zählen zur Norm). Nicht geprüft: Recht anderer Länder (z. B. GHBG NRW, LPflGG Berlin), EU-Recht (DSGVO), Gesetze ohne Eintrag in
der Tabelle `GESETZE` im Werkzeug. Neues Gesetz: dort Abkürzung und Kürzel der amtlichen Seite eintragen (und in `RIS`, wenn das
Portal es enthält).

**Quellen (alle amtlich)**

| Quelle | Wofür | Im Workflow |
|---|---|---|
| Rechtsinformationsportal des Bundes (Testphase, `testphase.rechtsinformationen.bund.de`, API `/v1/legislation`) | Bundesgesetze aus der Tabelle `RIS` (03.12.2026: 29 Gesetze, u. a. SGB II, SGB XII, WoGG, BKGG, UVG, BEEG, SGG, VwGO, AufenthG; 171 Normen). Je Gesetz die heute geltende Fassung als ZIP und der Vermerk „zuletzt geändert durch …“ | ja |
| gesetze-bayern.de | Bayerisches Landesrecht, je Norm die Seite (Vermerk „Text gilt ab …“, „Fassung …“); 20 Normen | ja |
| gesetze-im-internet.de | Bundesgesetze, die das Portal noch nicht hat (BGB, ZPO, EStG, SGB I, III, V, VI, VIII, IX, X, XI, BAföG, AO, AsylbLG …; 220 Normen). Je Gesetz die XML-Fassung (`…/<kürzel>/xml.zip`) | **nein**: von GitHub-Runnern aus nicht erreichbar (Verbindungs-Zeitüberschreitung, Läufe vom 03.12.2026). Lokal prüfen (unten) |

Texte verschiedener Quellen werden nicht miteinander verglichen (andere Aufbereitung); wechselt eine Norm die Quelle (z. B. weil das
Portal ein Gesetz neu aufnimmt), gilt sie als „neu zitiert“ und kommt mit dem nächsten `--stand` in den Vergleichsstand.
Der Vermerk „zuletzt geändert durch …“ gilt für das ganze Gesetz; gemeldet wird deshalb nur, wenn sich der Text der zitierten
Norm selbst ändert. Text normalisiert (ohne Auszeichnung, Leerraum vereinheitlicht), SHA-256 (16 Zeichen).
Höflich: nacheinander, 1,5 s Pause, Kennung „SoLo-Gesetzes-Waechter“, bis zu 3 Wiederholungen; nach 3 Fehlschlägen wird eine Seite
übersprungen. Workflow etwa 90 Abrufe, 3 Minuten.

**Was als Befund zählt (Issue):** Normtext geändert, oder eine Norm mit gespeichertem Stand ist nicht mehr auffindbar
(aufgehoben oder umnummeriert). Kein Befund: Netzfehler, neu zitierte Normen, unbekannte Kürzel, nicht geprüfte Normen
(stehen nur im Bericht). Der Lauf wird **rot**, wenn mehr als 20 % der geprüften Normen nicht abrufbar sind (gestörte Prüfung
soll nicht als „ok“ durchgehen). Beide Quellen zeigen die geltende Fassung: eine beschlossene Änderung (z. B. zum 1.1.2027) wird
gemeldet, sobald sie in Kraft ist und eingepflegt wurde. Das Portal ist in der Testphase; es kann später als gesetze-im-internet.de
aktualisiert werden.

**Bericht lesen:** Zusammenfassung des Laufs bzw. Issue. Je geänderter Norm: amtliche Seite, Änderungsvermerk alt/neu,
Fundstellen im Repo (Datei, Zeilen), aufklappbarer Unterschied (− alt, + neu). Darunter die Übersicht (geprüft je Quelle, neu,
nicht abrufbar, nicht geprüft).

**Befund abarbeiten**
1. Im Issue je Norm Vermerk, Unterschied und Fundstellen lesen.
2. Betroffene Regeln, Texte (alle Sprachen, Einfache Sprache), Briefe und `docs/QUELLEN.md` prüfen und mit Quelle und Datum anpassen
   (Datumsschalter, wenn die Änderung erst später gilt). Bei Text- oder Anschriftenänderungen `docs/PRUEFLISTE.md` angleichen.
3. Vergleichsstand erneuern: `node tools/gesetze-waechter.js --stand --nur "BKGG § 6a"` (nur geprüfte Normen) oder Workflow mit
   Modus `stand` starten und `docs/gesetze-stand.json` aus dem Artefakt „gesetze-stand“ übernehmen (Einträge für Normen, die der
   Workflow nicht prüft, bleiben dabei erhalten). Committen, Issue schließen.

**Lokal prüfen (auch die Gesetze, die nur auf gesetze-im-internet.de stehen):** in einer Claude-Sitzung mit Proxy
`NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS=~/.ccr/ca-bundle.crt node tools/gesetze-waechter.js --pruefen` (etwa 5 bis 8 Minuten).
Ohne `GW_OHNE_GII=1` werden alle Quellen gelesen. Ein Befund erscheint dann nur im Bericht (kein Issue).
Fehlt ein Gesetz im Portal und kommt der Text ersatzweise von gesetze-im-internet.de (oder umgekehrt), wird der reine Wortlaut verglichen (seit 21.12.2026; vorher galt es still als „neu zitiert“, so geschehen beim SGB XII).

## Bildvergleich

Workflow: `.github/workflows/bildvergleich.yml` (mittwochs 03:17 UTC, von Hand, Probelauf bei Push auf Arbeitszweige). Werkzeug: `tools/bildvergleich.js`. Label: `pruefung-bild`.

| Was | Wie |
|---|---|
| Umfang | Start-Version wie im Store (`UMFANG=start`, `dist/solo-start.html`), 13 Sprachen (de en ar tr ru uk pl ro fr fa fa-AF ps so), 360 und 412 px breit, 780 px hoch. 13 Ansichten: Start, Leistungs-Check mit Beispiel-Haushalt, Briefe, Pflegegrad, Fristen und Anträge (Übersicht, Fristen, Meine Anträge), Einstellungen (Übersicht und 5 Unterseiten) |
| Schriften | wie auf dem Handy: Atkinson Hyperlegible und Nunito (liefert die App mit), Roboto und Noto Sans Arabic statt Systemschrift (@fontsource 5.3.0, feste Versionen). Ohne sie hängen Umbrüche von den Schriften des Rechners ab |
| Befund: Überlauf | Seite scrollt seitlich, oder ein Element ragt über den Rand (gewollt seitlich scrollende Behälter ausgenommen) |
| Befund: abgeschnitten | Text größer als sein Kasten, der abschneidet (overflow hidden/clip, Ellipse, Zeilenbegrenzung) bei Überschrift, Knopf, Reiter, Zeilen-Titel. Gewollt gekürzte Unterzeilen („…“, `.zeile-st`/`.k-t`, z. B. Beschreibung unter einer Briefart) sind nur Hinweis |
| Befund: Wortumbruch | Wort über zwei Zeilen in Überschriften, Reitern der Leiste unten, Zeilen-Titeln (erlaubt: nach Binde-/Schrägstrich, `hyphens: auto`). Dazu „و“ allein am Zeilenende in kurzen Titeln (bis 4 Wörter) und ein einbuchstabiges Wort allein in einer Zeile |
| Befund: Überlappung | zwei Bedienelemente überdecken sich (verglichen ohne Innenabstand: der Fuß der Ergebniskarten ist gewollt 14 px in den Innenabstand des Karten-Titels gezogen); ganz unten gescrollt liegt Inhalt unter der festen Leiste |
| Befund: Richtung | ar, fa, fa-AF, ps: `dir=rtl`, Inhalt rtl, erster Reiter rechts, keine fest links ausgerichteten Absätze; übrige Sprachen ltr |
| Hinweis: Pixelvergleich | Bilder je Sprache/Breite/Ansicht im Artefakt `bildvergleich-bilder` (30 Tage). Der Lauf lädt die Bilder des letzten main-Laufs und meldet Bilder mit ≥ 1 % geänderten Pixeln (Farbabstand > 32). Nur Hinweis: Textänderungen ändern Bilder gewollt |

**Befund abarbeiten:** Issue `pruefung-bild` öffnen, Zeile lesen (Sprache, Breite, Ansicht, was). Bild im Artefakt des Laufs ansehen (`<sprache>-<breite>-<ansicht>.png`). Lokal nachstellen: `UMFANG=start node scripts/build.js`, dann `SCHRIFTEN=<Ordner mit @fontsource> node tools/bildvergleich.js --sprachen ru --breiten 360 --ansichten einst-sicher` (Bilder und `befunde.json` in `bildvergleich-aus/`). Beheben meist in `src/template.html` (CSS) oder im Text (z. B. geschütztes Leerzeichen nach „و“). Ein Lauf ohne Befund schließt das Issue selbst.

**Stand 03.12.2026:** behoben: Überschriften neben den Werkzeugen oben brachen mitten im Wort (ru, uk, pl, so bei 360 px; Platzhalter statt Rand, das Wort rutscht unter die Werkzeuge); „و“ allein am Zeilenende in fa/fa-AF (Reiter „مهلت‌ها و درخواست‌ها“, „امنیت و …“: geschütztes Leerzeichen). Die gemeldete Datenschutzzeile auf Somali unter der Leiste unten ließ sich im Web-Stand (360/412 px, Höhen 640–1000) nicht nachstellen; die Prüfung „unter der festen Leiste“ deckt den Fall künftig ab.
## Fototest (ML Kit)

Stand 03.12.2026. Prüft, wie gut „Brief prüfen → Foto“ echte Handyfotos liest: mit der Texterkennung der Android-App (Google ML Kit, auf dem Gerät) und der Auswertung der App (`erweiterungen/brief-lesen.js`).

| Was | Wo |
|---|---|
| Fotos (47 Stück, fiktive Musterbriefe M01–M15, ohne Metadaten) | `test/fotos/mNN/*.jpg`, Beschreibung `test/fotos/LIESMICH.md` |
| Soll-Werte je Brief und Zuordnung Foto → Brief, Seite, Aufnahmeart (gerade, schief, geknickt, schatten, quer) | `test/fotos/soll.json` |
| Bedienung im Emulator | `tools/emulator-fotos.js` |
| Vergleich und Bericht | `tools/fotos-vergleich.js` (auch ohne Emulator: `--texte <ordner>` mit Textdateien je Foto) |
| Lauf | `.github/workflows/schwer.yml`, Job „Fototest ML Kit (Android-Emulator API 35)“: sonntags mit den schweren Tests, allein über Actions → Schwere Tests → Run workflow mit Haken `nur_fotos` (ca. 20 Minuten) |

**Dokument-Scanner (seit 07.12.2026, `docs/DOKUMENT-SCANNER.md`):** Die Fotos laufen über den Scanner-Anschluss der App (ein Test-Ersatz für das Plugin `DokumentScanner` liefert das Testfoto als einzige Seite), das erste Foto über den Rückfall auf die Kamera (Ersatz meldet `NICHT_VERFUEGBAR`). Rot, wenn diese Wege nicht genommen werden. Vorher eine Probe des echten Scanners der Play-Dienste (nur Hinweis, nie rot; Bild `emulator-scanner.png` im Artefakt). Ein echtes Blatt scannt im Emulator niemand: **Gerätetest durch David** (`docs/FREIGABE-CHECKLISTE.md`, Schritt 2).

**Ablauf je Foto:** `adb push` und Kopie in den Cache der Debug-App (`run-as`) → ein Test-Ersatz für die Kamera gibt genau diese Datei zurück (die Kamera im Emulator zeigt nur eine Testszene) → ab hier echte App: Knopf „Foto“ (`#elScan`) → ML Kit → Einlesen → Vorschlag „Das ist wahrscheinlich …“. Abgegriffen werden die ML-Kit-Zeilen und der angezeigte Vorschlag.

**Ergebnis lesen:** Job-Zusammenfassung (Tabelle je Brief und je Foto), Rohdaten im Artefakt `fotos-ergebnis` (`fotos-ergebnis.json`: erkannter Text je Foto, Werte, Vergleich). „ok“ = wie erwartet, „leer“ = nichts gelesen, „falsch“ = anderer Wert gelesen (auch „EXTRA“: Betrag gelesen, der nicht erwartet ist). „Je Brief“ nimmt je Seite das gerade Foto (sonst quer), wie ein Nutzer, der Seite für Seite fotografiert. „schlechter als gerade“ nennt Prüfpunkte, die beim geraden Foto derselben Seite stimmten.

**Rot** nur bei Absturz der App, wenn kein Foto Text liefert oder ein gerades Foto keinen Text liefert. Falsche oder fehlende Werte sind Befunde für die Erkennung (kein Issue, keine rote Prüfung), weil sich die Erkennung gerade noch ändert. Wer einen Befund abarbeitet: Text des Fotos aus `fotos-ergebnis.json` als Testfall für `erweiterungen/brief-lesen.js` übernehmen.

### Erster Lauf (03.12.2026, Emulator API 35, Lauf 47202058496)

Alle 47 Fotos gelesen, kein Absturz, kein Foto ohne Text (auch das quer fotografierte M01 Seite 3). Je Brief: ok 52, leer 30, falsch 7. Zweiter Lauf nach dem Zusammenführen mit main (47204439742): genau derselbe erkannte Text bei allen 47 Fotos, ML Kit arbeitet also gleichbleibend.

| Brief | Art | Vorschlag | Datum | Frist (gelesen) | Felder ok/erwartet | Abweichungen |
|---|---|---|---|---|---|---|
| M01 Jobcenter Bewilligung | jc ✓ | jc/bescheid ✓ | leer | Monat | 7/9 | bs-b-eink −259 statt 0; bs-jc mit Anschrift |
| M02 Wohngeld | wg ✓ | wg/bescheid ✓ | leer | Monat | 1/7 | wg-b-eink 214 statt 1850; wg-stelle mit Anschrift; Miete, Haushalt, Az. leer |
| M03 Kinderzuschlag | fk ✓ | fk/bescheid ✓ | leer | Monat | 1/5 | Berechnungswerte leer |
| M04 Kindergeld Aufhebung | kg ✓ | fk/kg ✓ | leer | – | – | – |
| M05 Grundsicherung im Alter | sa ✓ | sa/bescheid ✓ | leer | Monat | 0/7 | alle Werte leer |
| M06 Mahnbescheid | – ✓ | an/mb ✓ | ✓ | – | – | – |
| M07 Inkasso | – ✓ | an/inkasso ✓ | leer | – | – | – |
| M08 Anhörung | anh ✓ | jc/anh ✓ | leer | 18.12.2026 | – | – |
| M09 Mitwirkung | jc ✗ | jc/bescheid ✗ | leer | 15.12.2026 | – | als Bescheid erkannt (beim Schatten-Foto richtig) |
| M10 Meldetermin | termin ✓ | jc/termin ✓ | leer | 10.12.2026 ✓ | – | – |
| M11 Antragsformular | af ✓ | af/af ✓ | – | – | – | – |
| M12 Aufhebung/Erstattung | jc ✓ | jc/bescheid ✓ | ✓ | Monat | 1/2 | erstattung leer |
| M13 Pflegegrad | pk ✓ | pk/pflege ✓ | leer | Monat | 1/2 | pf-kasse leer |
| M14 Rente | – ✓ | an/bescheid ✓ | leer | – | – | – |
| M15 Betriebskosten | vm ✓ | vm/abrechnung ✓ | leer | – | 4/6 | nk-voraus 150 statt 1800; nk-heiz leer |

Hauptbefund: ML Kit liefert den Text **in Blöcken**, nicht Zeile für Zeile. Im Briefkopf stehen dadurch die Bezeichnungen („Datum“, „Aktenzeichen“) getrennt von ihren Werten, ebenso Tabellenspalten (Bezeichnung und Betrag). Daher fehlt das Briefdatum meist (13 von 15 Briefen), und Tabellenwerte sind oft leer oder einer falschen Zeile zugeordnet. Möglicher Weg: Zeilen im TextRecognition-Plugin nach ihrer Lage auf dem Bild ordnen, oder `brief-lesen.js` auf getrennte Bezeichnung/Wert einstellen (beides nicht Teil dieses Tests). Aufnahmeart: schief, geknickt und Schatten kosten nur einzelne Werte (z. B. M08 geknickt: als Bescheid statt Anhörung vorgeschlagen; M02 schief: Wohngeldbetrag verloren).

### Lauf nach PR #267 (03.12.2026, Emulator API 35, Lauf 47217977565)

Stand: Plugin ordnet die Zeilen nach ihrer Lage im Bild (mit Ausgleich der Schräglage), Brieflesen im Foto-Modus. Android-Paket gebaut, alle 47 Fotos gelesen, kein Absturz, kein Foto ohne Text. Je Brief: ok 74, leer 14, falsch 1 (erster Lauf: ok 52, leer 30, falsch 7).

| Brief | Art | Vorschlag | Datum | Frist (gelesen) | Felder ok/erwartet | falsch | Abweichungen |
|---|---|---|---|---|---|---|---|
| M01 Jobcenter Bewilligung | jc ✓ | jc/bescheid ✓ | ✓ | Monat | 3/9 | 0 | Regelbedarf, Unterkunft, Kindergeld, Einkommen, Heizung, Miete leer |
| M02 Wohngeld | wg ✓ | wg/bescheid ✓ | ✓ | Monat | 3/7 | 0 | Einkommen, Miete, Haushalt leer |
| M03 Kinderzuschlag | fk ✓ | fk/bescheid ✓ | ✓ | Monat | 5/5 | 0 | – |
| M04 Kindergeld Aufhebung | kg ✓ | fk/kg ✓ | ✓ | – | – | 0 | – |
| M05 Grundsicherung im Alter | sa ✓ | sa/bescheid ✓ | ✓ | Monat | 5/7 | 0 | Einkommen, Zahlbetrag leer |
| M06 Mahnbescheid | – ✓ | an/mb ✓ | ✓ | – | – | 0 | – |
| M07 Inkasso | – ✓ | an/inkasso ✓ | ✓ | – | – | 0 | – |
| M08 Anhörung | anh ✓ | jc/anh ✓ | ✓ | 18.12.2026 ✓ | – | 0 | – |
| M09 Mitwirkung | mit ✓ | jc/mit ✓ | ✓ | 15.12.2026 ✓ | – | 0 | – |
| M10 Meldetermin | termin ✓ | jc/termin ✓ | ✓ | 10.12.2026 ✓ | – | 0 | – |
| M11 Antragsformular | af ✓ | af/af ✓ | – | – | – | 0 | – |
| M12 Aufhebung/Erstattung | jc ✓ | jc/bescheid ✓ | ✓ | Monat | 2/2 | 0 | – |
| M13 Pflegegrad | pk ✓ | pk/pflege ✓ | ✓ | Monat | 2/2 | 0 | – |
| M14 Rente | – ✓ | an/bescheid ✓ | ✓ | – | – | 0 | – |
| M15 Betriebskosten | vm ✓ | vm/abrechnung ✓ | leer | – | 4/6 | 1 | Wohnfläche 480 statt 72 (behoben, siehe unten); Heizkosten leer |

Der Vergleich (`tools/fotos-vergleich.js`) las bis zu diesem Lauf ohne Foto-Modus, die App liest Fotos immer im Foto-Modus. Das ist angeglichen. Die erkannten Texte des Laufs liegen als Regressionssatz in `test/fotos-mlkit-lage` (`test/test-fotos-ocr.js`, Teil 1c).

### Lauf 2 nach PR #267 (03./04.12.2026, Emulator API 35, Lauf 47224080291)

Stand 34a904fe9 (PR #267, gemergt als 584265abc). Alle 47 Fotos gelesen, kein Absturz, 0 Fotos ohne Text. Je Brief: ok 75, leer 14, falsch 0 (Lauf davor: ok 74, leer 14, falsch 1).

| Brief | Datum | Felder ok/erwartet | falsch | leer |
|---|---|---|---|---|
| M01 | ok | 3/9 | 0 | Regelbedarf, KdU, Kindergeld, Einkommen, Heizung, Miete |
| M02 | ok | 3/7 | 0 | Einkommen, Miete, Kaltmiete, Haushalt |
| M03 | ok | 5/5 | 0 | – |
| M05 | ok | 5/7 | 0 | Einkommen, Zahlbetrag |
| M12, M13 | ok | 2/2 | 0 | – |
| M15 | leer | 5/6 | 0 | Datum, Heizkosten |
| M04, M06–M11, M14 | Art, Vorschlag und Frist richtig | 0 | – |

Grenze: Einzelfotos nur von Seite 2 (m04/f2, m06/f2, m12/f2, m15/f2) erkennen die Art nicht. Es gibt keinen falschen Wert, die App fragt nach.

### Großer Testsatz ohne echte Daten (07.12.2026, Auftrag Fotoerkennung)

Vorgabe David: sehr geringe Fehlerquote, lieber leer als falsch; Ziel Einzelwerte über 95 % gelesen, 0 falsch.

| Was | Wo |
|---|---|
| Generator: 208 erfundene Briefe (je 16: Jobcenter-Bewilligung mit Berechnungsbogen, Grundsicherung im Alter, Wohngeld, Kinderzuschlag, Kindergeld-Aufhebung, Pflegekasse, Rentenbescheid, Anhörung, Mitwirkung, Meldetermin, Mahnbescheid, Inkasso, Betriebskosten), fester Zufalls-Seed, Soll-Werte mitgeschrieben | `tools/brief-generator.js` |
| Nachgebildet | Text je Seite so, wie ML Kit ihn liefert: Zeilen mit vier Eckpunkten, in Blöcken geordnet. Tabellen mit Bezeichnung und Betrag in getrennten Spalten (rechtsbündig, Euro-Zeichen getrennt, „Gesamt“ und Personenspalten, Umlageschlüssel), Infoblock in Spalten oder „Datum: …“, Schriften (Höhe, Breite, Zeilenabstand), Logo-Reste, Fußzeilen, mehrere Seiten. Je Seite ein Foto: gerade, schief (1,5–4,5°), Perspektive (Schräglage ändert sich über die Höhe), Knick, Schatten (verlorene Zeilen, mehr Lesefehler), quer (90°). Lesefehler l/I/1, O/0, ü/ű, rn/m, Komma verloren |
| Nicht nachgebildet | vertauschte Ziffern (8 statt 3). Dagegen helfen nur Summenprüfungen und die Markierung „Bitte prüfen“ |
| Test (normale CI, rund 3 s) | `test/test-brief-generator.js` (Liste `regeln.txt`): Regeln einzeln, Testsatz mit Seed 20261207 und drei weiteren Seeds, beide Wege, falsch muss 0 sein |
| Bericht je Feld und Briefart | `node tools/brief-generator.js` (`--seed N`, `--anzahl N`); `--svg <ordner>` schreibt die Seiten als Bilder (SVG) samt `soll.json` für einen späteren Lauf im Emulator, nicht Teil der CI |

**Kennzahlen (Seed 20261207, 208 Briefe, 594 Einzelwerte):**

| Stand | gelesen | leer | falsch | Art/Vorschlag/Datum/Frist (672) | Posten Nebenkosten |
|---|---|---|---|---|---|
| vorher: Brieflesen vor diesem PR, Zeilen nach Höhe (Plugin bis PR #267) | 472 (79,5 %) | 116 | **6** | ok 641, leer 31, falsch 0 | ok 54, leer 19 |
| heute in der App: Brieflesen neu, Zeilen nach Höhe | 503 (84,7 %) | 91 | 0 | ok 648, leer 24, falsch 0 | ok 54, leer 19 |
| Zeilen nach Lage (`BriefLesen.zeilenNachLage`) | **577 (97,1 %)** | 17 | **0** | ok 670, leer 2, falsch 0 | ok 73, leer 0 |

Die 6 falschen Werte vorher: Stelle mit Lesefehler („Landratsamt Teshausen“), Aktenzeichen mit angehängter Spalte, Stelle aus verdrehtem Text (quer), Wohngeld-Miete = Höchstbetrag.

Gegenprobe mit anderen Seeds (07.12.2026, Seeds 131–330, 41 600 Briefe, beide Wege): nach Lage 113 196 gelesen · 4 342 leer · **1 falsch** (96,3 %), Merkmale 134 122 ok · 278 leer · 0 falsch; nach Höhe 103 437 · 14 096 · 6 falsch, Merkmale 2 falsch (quer fotografierter Mahnbescheid als „anderer Brief“; die App fragt nach). Die dabei gefundenen Fehlerarten (Betriebskosten quer, zerrissene Postenzeilen, verrutschte Kinderzuschlag-Tabelle) sind behoben und als Regel getestet; der eine Rest nach Lage ist derselbe Lesefehler im Namen der Stelle, der öfter vorkommt als die richtige Schreibung („Mustcr-Pflegekasse“ zweimal, „Muster-Pflegekasse“ einmal) – darum zeigt die App jetzt die Herkunft jedes Werts. Lokal nachrechnen: `node tools/brief-generator.js --seed N`.

Nach Briefart (nach Lage): Jobcenter 145/146 Einzelwerte, Sozialamt 125/128, Wohngeld 106/112 (Wohngeld-Betrag im umbrochenen Satz 4× leer), Kinderzuschlag 76/80, Pflegekasse 32/32, Betriebskosten 93/96 und Posten 73/73; Kindergeld, Rente, Anhörung, Mitwirkung, Meldetermin, Mahnbescheid, Inkasso: Art, Vorschlag, Datum, Frist 445/447.

**Echter Regressionssatz** (`test/fotos-mlkit-lage`, 47 Fotos, Auswertung je Brief wie `tools/fotos-vergleich.js --texte`): vorher ok 75 · leer 14 · falsch 0, jetzt **ok 81 · leer 8 · falsch 0** (M02 Einkommen, Bruttokaltmiete, Haushaltsmitglieder; M05 Einkommen, Zahlbetrag; M15 Datum). Je Foto (Teil 1c in `test/test-fotos-ocr.js`): 25 → 30 richtig gelesene Felder, Mindestwert auf 30 gesetzt. Rest: M01 Seite 3 ist quer fotografiert; das Plugin dreht die Lage bei 90° nicht zurück, die Tabelle steht verdreht da (jetzt erkannt, keine Werte daraus). Das löst erst `zeilenNachLage` mit Eckpunkten.

**Zeilen nach Lage** (`BriefLesen.zeilenNachLage(stuecke)`, `stuecke: [{ t, p: [x0, y0, x1, y1, x2, y2, x3, y3] }]` = ML-Kit-Zeile mit `cornerPoints`): Laufrichtung aus den langen Zeilen (jeder Winkel, auch quer und kopfüber), Perspektive als Schräglage, die sich über die Höhe ändert, Zeilen über gleiche Bezugshöhe, zusammengeratene Zeilen nach der Höhe getrennt, ein Stück fast gleich nah an zwei Zeilen bleibt allein. `src/app.js` (`ocrText`) nutzt sie, sobald das TextRecognition-Plugin `stuecke` mitliefert; sonst wie bisher `lines`. **Offen:** Das Android-Plugin (`TextRecognitionPlugin.java`, `ergebnis()`) muss dafür je Zeile Text und `getCornerPoints()` als `stuecke` zurückgeben (Abstimmung mit der Sitzung „Dokument-Scanner“, die `android/` und `ios/` ändert).

**Neue Foto-Regeln in `erweiterungen/brief-lesen.js`** (alle mit Test in `test/test-brief-generator.js`):

| Fall | Regel |
|---|---|
| Betrag eine Zeile über oder unter seiner Bezeichnung (Fototest M05: „742,18“ / „Einzusetzendes Einkommen“) | Alle Zuordnungen durchprobieren; gilt nur, wenn jede bestmögliche Zuordnung denselben Betrag nennt und eine Summe ihn bestätigt; zwei mögliche Zuordnungen: leer |
| Monatseinkommen Wohngeld aus der Nachbarzeile | nur wenn × 12 das Jahreseinkommen ergibt |
| Folgezeile hängt sich als Bezeichnung an („Gesamtbetrag Kinderzuschlag 252,00 EUR“ / „Dienstgebäude …“) | Betrag bleibt gültig, wenn das Stichwort in der eigenen Zeile steht |
| Personenspalten (Kopf „Gesamt Person 1 …“): ein Betrag fehlt oder steht allein | leer; ein einzelner Betrag nur, wenn er mit genau einer Nachbarzeile eine aufgehende Zeile bildet |
| Komma verloren („1.52400 €“, „12 x 22300 €“, „75000 m²“, Posten „21300 €“) | kein Betrag, leer und unsicher |
| Name der Stelle | nur, wenn er mindestens zweimal gleich im Brief steht und öfter als fast gleiche Schreibweisen |
| Kindergeld im Gesamteinkommen: Zeile verlesen („Kinergeld“), verloren oder unbekannte Zeile zwischen Bedarf und Einkommen | Einkommen leer |
| Wohngeld: „zu berücksichtigende Miete“ verlesen | nicht der Höchstbetrag, leer |
| „Nebenkosten“ verlesen | Miete ohne Heizung nur, wenn Grundmiete + Heizkosten = Unterkunft |
| Satztext zwischen Bezeichnung und Betrag („… Höhe von 87,00 EUR monatlich bewilligt“) | nur mit Prüfung |
| Quer fotografiert ohne Lage-Ausgleich (Spalten als Zeilen) | keine Tabellenwerte aus diesem Foto |
| Kinderzuschlag: „Regelbedarfe der Eltern“ keine Regelbedarfsstufe oder Regelbedarfe + Anteil Wohnkosten ≠ Gesamtbedarf | keine Werte aus der Berechnung |
| Betriebskosten: Postenzeile zerrissen (ein Betrag, daneben eine Zeile nur mit Betrag oder Umlageschlüssel) oder Kopf „Ihr Anteil“ verlesen | Posten weglassen; Klammer „(12 x …)“ einer anderen Bezeichnung derselben Zeile wird nicht gerechnet |
| Aktenzeichen | nur in derselben Zeile, ohne angehängte Wörter („BIC …“, „Seite 1 von 1“) |
| Datum eine Zeile über „Datum“, Frist-Satz über zwei Zeilen, Wohngeld-Satz umbrochen, Anhörung/Mahnbescheid/Mitwirkung ohne gelesene Überschrift, Lesefehler „Bruttokaltrmiete“, „Medlzinische“, „2.2O7,l5“ | gelesen (mit den bisherigen Ausschlüssen) |

**Herkunft und „Bitte prüfen“** (`erweiterungen/vorschau.js` `herkunftZeigen`, Test `test/test-herkunft-dom.js`): Nach dem Einlesen steht unter jedem Feld „Im Brief gelesen: „…““ mit der Zeile aus dem Brief (`BriefLesen.lies(…).herkunft`). Unsichere und beim Foto nicht gelesene Felder: Feld gelb mit Rand, gelber Knopf „Bitte prüfen“ mit Zeichen (nicht nur Farbe), mindestens 48 px; antippen zeigt die Zeile aus dem Brief bzw. „Nicht sicher gelesen. Bitte im Brief nachsehen …“, „Wert ändern“ setzt den Cursor ins Feld. Eigene Eingabe oder „Werte stimmen“ nimmt die Hinweise weg. Die Zeile aus dem Brief bleibt deutsch (nicht übersetzt, nicht vereinfacht). Texte `ppx.559`–`ppx.562` in allen Sprachen, Sie-Form in `src/lang/sie/erw`, Einfache Sprache in `src/lang/einfach/brief/brief.json`.

### Prüfvermerk (03.12.2026, PR #267, unabhängige Prüfung)

| Befund | Schwere | Korrektur | Quelle |
|---|---|---|---|
| Zwei Durchläufe der Texterkennung standen doppelt (mit unsichtbaren Marken) im Textfeld der Pflege-Prüfung und gingen an Erklärungen, Fristen und „Formular erklären“ | mittel | `BriefLesen.einDurchlauf`: Nur `BriefLesen.lies` und der Vorschlag bekommen beide Durchläufe, alles andere den ersten | `src/app.js` (briefAnwenden, runLocal) |
| Android: Zeilen wurden nur nach der Höhe im Bild verbunden. Bei 2 bis 3° Schräglage steht der Betrag am rechten Rand eine Zeile höher oder tiefer: fremder Betrag in der Zeile der Bezeichnung | hoch | Lage vor dem Ordnen um die Schräglage zurückdrehen (Eckpunkte der Zeilen, Median); im Lauf bei den schiefen Fotos kein falscher Wert | `TextRecognitionPlugin.java`, Lauf 47217977565 |
| Android: `OutOfMemoryError` beim Dekodieren großer Fotos wurde nicht gefangen (Absturz des Aufrufs) | mittel | `catch (Throwable)`, dann der alte Weg direkt aus der Datei | `TextRecognitionPlugin.java` |
| Summenprüfung löschte bei sauberem Text (PDF, eingefügt) richtige Werte, wenn der Bescheid weitere Posten hat (Mehrbedarf Ernährung, Beiträge Krankenversicherung, Paar-Regelsatz, Aufrechnung) | mittel | Ohne Foto bleiben Werte in der Zeile ihres Stichworts; beim Foto bleiben sie leer | `tabellePruefen`, Test Teil 3 |
| Heizkosten über der Summe der eigenen Kosten wurden durch 100 geteilt (geraten) | mittel | leer und unsicher | `lies1`, Test Teil 3 |
| „Datum allein vor Seite 1 von N“ nahm auch ein Datum nach „vom/bis/geboren“ oder in der Zukunft (Beginn, Ende der Bewilligung) | mittel | beides ausgeschlossen | `bescheidDatum`, Test Teil 3 |
| Lauf: „Gesamtwohnfläche: 480 m²“ als eigene Wohnfläche gelesen | hoch | Wortgrenze vor „Wohnfläche“; eigene Fläche nicht kleiner als Gesamtfläche → beide leer | Lauf 47217977565, M15 |
| Lauf: „bei der Muster-Krankenkasse“ (Zusatz unter dem Namen) und Fußzeile mit Öffnungszeiten als Stelle; nur „Jobcenter“ ohne Ort | hoch (Empfänger) | solche Zeilen sind keine Stelle, bloßes Gattungswort bleibt leer | Lauf 47217977565, M13, M01 |
| Lauf: geknickte Anhörung („Anhôrung nach ş 24 Zehntes Buch“) als Bescheid vorgeschlagen | mittel | Lesefehler in den Merkmalen der Anhörung zugelassen | Lauf 47217977565, M08 |
| Regelbedarfsstufen der Summenprüfung kommen aus `src/rules.js` (keine Zahl doppelt). 2026 gelten die Beträge von 2025 weiter | – | keine | § 1 Abs. 2 RBSFV 2026, gesetze-im-internet.de, abgerufen 03.12.2026 |
| Mahnbescheid: Widerspruch binnen zwei Wochen ab Zustellung; Vollstreckungsbescheid: Einspruch | – | keine | § 692 Abs. 1 Nr. 3, § 700 ZPO, gesetze-im-internet.de, abgerufen 03.12.2026 |

Offen: (1) Beträge für 2027 sind in dieser Prüfung nicht geprüft; weicht ein Regelsatz im Bescheid von den Stufen der App ab, bleibt er beim Foto leer, wenn keine Summe ihn bestätigt (sichere Richtung). (2) Ein Foto, das nur Seite 2 zeigt, wird allein oft nicht richtig eingeordnet (M04, M06, M12, M15); die App fragt dann nach. (3) Knicke und starke Perspektive gleicht das Plugin nicht aus; dort bleiben Werte leer. (4) Die Texterkennung im Browser (Tesseract, zweiter Durchlauf) ist nur über die gespeicherten Texte geprüft, nicht im Gerät.

### Prüfvermerk (05.12.2026, PR #283, unabhängige Zweitprüfung „Brief prüfen: rote Funde Pflege“)

Geprüft: `erweiterungen/vorschau.js` (PK_TERMIN, pfOffen, pfLeer, pfGesamtHinweis, Hinweis „nur Klage“), `erweiterungen/brief-lesen.js` (`begutachtung`, `unterart`), `erweiterungen/pflege-import.js` (Modul 5, Gesamtpunkte). Fixtures `test/erweiterungen/muster/pflege-rot/` und erfundene Grenzfälle. Alle Abrufe gesetze-im-internet.de, 05.12.2026.

| Befund | Schwere | Korrektur | Quelle |
|---|---|---|---|
| Modul 5: falsche Häufigkeit gelesen bei „1,5x täglich“ (→ 5), „1-2x“ und „1 bis 2x“ (→ 2), „nicht mehr 3x täglich“ (→ 3), „bis zu“, „ca.“, „4x täglich = 28x wöchentlich“ (doppelt gezählt), „1x monatlich …, 1x monatlich …“ (→ 1 statt 2), zweite Angabe hinter „2.5 mg“ abgeschnitten | hoch | Bleibt neben den gelesenen Häufigkeiten eine Ziffer übrig, steht dieselbe Einheit zweimal da oder schränkt ein Wort die Angabe ein: Zeile bleibt leer und gilt als „nicht sicher gelesen“. Zeilenende nur noch bei „4.x.y“ | Anlage 1 zu § 15 SGB XI, Ziffer 5 (Spalten pro Tag, Woche, Monat; 5.12 täglich als Kreuz; 5.13 bis 5.15 und 5.K nur Woche und Monat) |
| Modul 5: Zahlwort („zweimal täglich“) galt als leere Formularzeile, wurde also nicht gemeldet | mittel | gilt als „nicht sicher gelesen“ | wie oben |
| Nur die Seite mit Modul 5 eingelesen: Ergebnis erschien mit 48 leeren Bewertungen | mittel | Lücken-Sperre greift auch dann (`pfLuecken`) | – |
| Gesamtpunkte: Spanne aus der Legende („Gesamtpunktzahl 12,5 bis unter 27“) als Angabe des Gutachtens gelesen | mittel | Zahl vor „bis“ zählt nicht | § 15 Abs. 3 SGB XI |
| `begutachtung`: Anhörung mit Gesprächstermin, Absage eines Hausbesuchs, Einladung von Jobcenter oder Versorgungsamt (erwähnt Pflegegrad oder Pflegekasse) und Deckblatt eines Gutachtens galten als Termin zur Pflegebegutachtung | hoch | ausgeschlossen (Anhörung, Absage, andere Stellen, Gericht, Überschrift „Gutachten …“); bloßes „Pflegegrad“ genügt nicht mehr | § 18a Abs. 2 SGB XI; § 24 SGB X |
| Widerspruchsbescheid nicht erkannt bei gesperrter Überschrift, Überschrift hinter dem Betreff, „Teilabhilfe- und Widerspruchsbescheid“, langem Briefkopf, fehlender Überschrift: Die App zeigte dann wieder „Widerspruch bis …“ | hoch | `unterart` erkennt diese Fälle; ohne Überschrift nur mit „Gegen diesen Widerspruchsbescheid“ oder „Widerspruch … zurückgewiesen“ plus Klage-Belehrung und ohne Widerspruchs-Belehrung; Schreiben des Gerichts, Eingangsbestätigung, Abhilfebescheid bleiben ausgenommen | § 78 Abs. 1, § 87 Abs. 1 und 2 SGG |
| Texte: Klage binnen eines Monats nach Bekanntgabe des Widerspruchsbescheids; Klage zu Protokoll der Geschäftsstelle; Gutachten kommt mit dem Bescheid, auf Wunsch auch später; ohne Einverständnis zur Untersuchung kann die Pflegekasse die Leistung verweigern; gewichtete Punkte Modul 5: 0, 5, 10, 15, 20 | – | keine, stimmt | § 87, § 90 SGG; § 18c Abs. 2, § 18a Abs. 2 SGB XI; Anlage 2 zu § 15 SGB XI |
| Sie-Ebene und Einfache Sprache: neue Texte ohne Anrede, kurze Sätze, keine Zusage („Ob sich der Pflegegrad ändert, steht nicht fest“) | – | keine | – |

Offen (niedrig): (1) Ankündigung einer telefonischen Begutachtung („ruft Sie am … an“) wird nicht als Termin erkannt; sie läuft in die Gutachten-Prüfung und zeigt dort „Noch kein Ergebnis“. (2) Bei Medicproof (private Pflegeversicherung) nennt der Hinweis „Pflegekasse“ und § 18a SGB XI; dort gelten die Versicherungsbedingungen. (3) 4.5.16 wird nie gelesen; passen die Punkte des Gutachtens trotzdem zum Gelesenen (gleiche Stufe nach Anlage 2), fragt die App nicht nach. Das Ergebnis bleibt gleich, das Feld 5.16 bleibt leer. (4) Das Test-Gutachten G1 nummeriert 4.5.3 und 4.5.12 mit Absicht anders als Anlage 1 (Probe „Name passt nicht zur Nummer“). (5) `test/erweiterungen/e2e-vorschau.js` lief lokal nicht (lange Tests nur auf GitHub).

### Prüfvermerk (05.12.2026, Auftrag D: offene Punkte der Zweitprüfung PR #283 und Einzelpunkte)

| Befund | Korrektur | Quelle |
|---|---|---|
| (1) Telefonische Begutachtung („ruft Sie am … an“) nicht als Termin erkannt | `BriefLesen.telefonisch`, Termin auch „zwischen … Uhr“; eigene Hinweise (erreichbar sein, Unterlagen am Telefon, Besuch zu Hause auf Wunsch geht vor); keine Frist, kein Widerspruch | § 142a Abs. 2, 4 SGB XI, gesetze-im-internet.de, Abruf 05.12.2026 |
| (2) Medicproof: Hinweis nannte Pflegekasse und § 18a SGB XI | `BriefLesen.privatPflege`: Versicherungsunternehmen entscheidet, gleiche Maßstäbe, Verfahren nach den Versicherungsbedingungen | § 23 Abs. 6 Nr. 1 SGB XI; § 51 Abs. 1 Nr. 2 SGG; Abruf 05.12.2026 |
| (3) 4.5.16 wird nie gelesen; bei passender Stufe nach Anlage 2 fragte die App nicht nach, 5.16 stand als „selbständig“ da | Kann 5.16 bei gleicher Stufe 1 bis 3 Punkte haben (Summe 2, 4 oder ab 6): Feld markiert, Hinweis „nicht gelesen, Pflegegrad bleibt“, nicht in der Liste „im Gutachten niedriger“; die Nachfrage zu Bereich 5 nennt 5.16 | Anlage 1 und 2 zu § 15 SGB XI; Test `[d-4516]`, Muster G2 |
| Einspruchsentscheidung der Familienkasse wie Kindergeld-Bescheid behandelt („Einspruch bis …“) | `unterart` 'esb': „Klage bis …“ beim Finanzgericht, ein Monat; kein Einspruch | § 348 Nr. 1 AO; §§ 44, 47 Abs. 1, 64 Abs. 1 FGO; Abruf 05.12.2026 |
| „null“ als Wort unter „Noch kein Ergebnis“ (beide Apps) | `pfLeer` filtert leere Teile | – |
## Fallbibliothek

Stand 12.12.2026 (Fahrplan 1e). Zentrale Sammlung fester Referenzfälle, deren Sollwert **von außen** belegt ist – nie aus der App abgeleitet.

| Was | Wo |
|---|---|
| Fälle (`test/fallbibliothek/faelle.json` und `faelle-*.json`, darunter `faelle-luecken.json` F400–F599 für Lücken aus der Mutationsmessung; ursprünglich 30: Grundsicherungsgeld, Wohngeld, Kinderzuschlag, Bildung und Teilhabe, Grundsicherung im Alter, Pflege mit Pflegegrad und Beträgen, Unterhalt/UVG, Selbstständige, humanitärer Aufenthalt; 10 Grenzfälle) | `test/fallbibliothek/faelle.json` |
| Je Fall | Beschreibung, Eingaben wie in der App (Objekt für `src/rules.js` evaluate, bei Pflegegrad zusätzlich das Gutachten für `erweiterungen/pflege.js`), Sollwert je Leistung (Einstufung, Betrag, Bedarf, Einzelbeträge) mit begründeter Toleranz, Beleg (amtlicher Rechner, amtliches Rechenbeispiel oder Gesetz mit URL und Abrufdatum), Fassungen, Freigabe `{wer, wann, status}` |
| Test (ohne Internet, unter 1 s, bei jedem `npm test`) | `test/test-fallbibliothek.js` über `test/listen/regeln.txt`; rechnet jeden Fall in Start-Version, Vollversion und SoLo Pflege & Rente (dort nur die Karten aus `VAR_KARTEN`) |
| Test durch die Oberfläche (ohne Internet, etwa 1,5 min bei 200 Fällen, Liste `test/listen/oberflaeche.txt`) | `test/test-fallbibliothek-oberflaeche.js`: jeder Fall in der gebauten App (JSDOM) in allen drei Fassungen, normal und in Einfacher Sprache – Karte sichtbar je Fassung, Plakette, Betrag, Sollwert mit den angezeigten Zahlen, Rohschlüssel, undefined/NaN, Sie-Form; bekannte Anzeige-Fehler in `BEKANNT` (gelb) |
| Freigabeliste für David | `docs/FALLBIBLIOTHEK.md`, erzeugt mit `node tools/fallbibliothek-liste.js` (der Test meldet, wenn sie veraltet ist) |
| Messung: wie viele Fehler findet sie? | `node tools/fallbibliothek-abdeckung.js` → `docs/FALLBIBLIOTHEK-ABDECKUNG.md`: (a) eingebaute Fehler (Liste aus `tools/mutationstest.js` plus automatisch erzeugte: jede Zahl der Werte-Tabelle R ±1 und ×1,1, jeder Vergleich < ↔ <=, > ↔ >=; seit 12.12.2026 alle (`FB_MUT_ANZAHL=0`), Stichprobe mit `FB_MUT_ANZAHL=n` und festem Seed), je Fehler nur `test/test-fallbibliothek.js` in einer Kopie; (b) Grenzen-Inventar aus den Feldern `"grenze"`/`"seite"` (unter, auf, über); (c) Leistungskarte × Einstufung × Fassung |
| Mindestwerte | `test/fallbibliothek/abdeckung-mindest.json` (Stand 12.12.2026: Mutationstest-Fehler 74,6 % / echt 75,2 %, eigene Fehler 25,2 % / echt 27,8 % – Ziel echt 90 % bzw. 70 %; Karten S/V/P 81/81/41, Grenzen 88, beide Seiten 59, davon knapp 54). Nur erhöhen, nie senken. (b) und (c) prüft `test/test-fallbibliothek-abdeckung.js` bei jedem `npm test` (Marke `fb-abdeckung`); (a) läuft in `.github/workflows/fallbibliothek-mutation.yml` (von Hand, sonntags, bei Push auf main mit Änderung an `test/fallbibliothek/**` oder `src/rules.js`; etwa 3–6 Minuten; rot unter dem Mindestwert; Bericht als Artefakt, Überlebende im Log) |

**Regeln**
- Passt ein Fall nicht: zuerst Beleg und Eingabe prüfen. Nie den Sollwert an die App anpassen. Ist die App falsch, den Fall mit `"bekannterFehler": "<Beschreibung>"` markieren (Test meldet ihn sichtbar, bleibt grün) und den Fehler beheben; danach die Markierung entfernen (sonst wird der Test rot).
- **Jeder gefundene Rechenfehler wird ein neuer Fall** (nächste freie Id, Beleg von außen, Freigabe „offen“).
- **Jede überlebende Mutation wird ein Fall:** Steht in `docs/FALLBIBLIOTHEK-ABDECKUNG.md` ein überlebender Fehler, einen Fall mit Beleg von außen anlegen, der ihn fängt (bei Grenzen: Fälle genau auf und knapp neben der Grenze, mit `"grenze"` und `"seite"`). Bleibt er bewusst offen (Wert nur im Text, erst ab 2027, Vergleich ohne Wirkung), kurz im Fall-PR begründen. Danach Mindestwerte erhöhen.
- **Prüfarten je Sollwert (seit 12.12.2026, `test/fallbibliothek/pruefe.js`):** `einstufung` (auch „schon vorhanden“ = Leistung wird bezogen), `betrag` (mit `vergleich: "obere"`), **`betragVon`** bzw. **`spanne: { von, bis }`** (untere Grenze der angezeigten Spanne), `hoechstens`, `bedarf` (genau; Abweichung nur mit `bedarfToleranz` + Grund), `werte` (Zahl in einem Text), `ohneText` und **`mitText`** (Textschlüssel darf nicht / muss erscheinen). Toleranzen: Beträge, die die App auf 10 € rundet, werden genau mit dem auf 10 € gerundeten Sollwert verglichen (10 € nur an einer Rundungskante).
- **Rechentag je Fall** (`"rechentag": 2027.05`): für den Jahreswechsel. Fälle ab 2027 nennen die Verkündungs-Schalter, die sie voraussetzen (`"schalter": { "estr2027": false, "svrg2027": false }`, siehe `R.*.verkuendet` in `src/rules.js`, `docs/WERTE-2027.md`). Wird ein Schalter umgestellt, wird der Fall rot: Sollwert mit dem verkündeten Wert neu belegen. Werte ab 1.1.2027 dürfen 2026 nicht erscheinen (Gegenfall mit Rechentag Dezember 2026).
- **Grenzfälle wirklich knapp:** Jeder Fall mit `"grenze"`/`"seite"` nennt `"grenzwert"` (Zahl aus dem Gesetz) und `"pruefFeld"` (Pfad im Fall, z. B. `eingaben.vermoegen`, Sonderfeld `alterImJahr`) oder `"pruefWert"` + `"pruefRechnung"`; der Test prüft, dass der Wert höchstens einen Schritt (`"schritt"`, Standard 1; größer nur mit `"schrittGrund"`) unter/auf/über der Grenze liegt. Bewusst weite Fälle: `"knapp": false` + `"knappGrund"` (dann nur die Seite). Auswahlgrenzen ohne Zahl: `"grenzArt": "Auswahl"`.
- **Fassungen:** Fälle mit Fragen, die es nur in SoLo Pflege & Rente gibt (`pflegeOrt`, `emDauer`, `paarAlter`), gelten in Start- und Vollversion nicht (dort `"fassungen"` leer).
- **`bekannterFehler` eng:** `{ "leistung": "kiz", "beschreibung": "…", "ist": { "einstufung": "wahrscheinlich" } }` oder `"ist": { "betrag": 1930, "toleranz": 10 }` – nur genau diese Abweichung ist gelb, jede andere Abweichung bleibt rot (altes Textformat gilt übergangsweise für den ganzen Fall).
- **Gleichwertige Mutationen:** `test/fallbibliothek/mutation-gleichwertig.json` (Art + Grund; Arten in `tools/fallbibliothek-abdeckung.js` `GLEICH_ARTEN`: Schalter aus, außerhalb evaluate, Vergangenheit, Gleichstand ohne Wirkung, nie gelesen). Sie werden in der Quote „echter“ Fehler herausgerechnet; `test/test-fallbibliothek-abdeckung.js` prüft, dass jeder Eintrag zu einer aktuellen Mutation passt und Schalter noch aus sind. Die Messung läuft seit 12.12.2026 über alle Mutationen (`FB_MUT_ANZAHL` Standard 0).
- Freigabe: Alle Fälle stehen auf „offen“, bis David sie in `docs/FALLBIBLIOTHEK.md` ankreuzt; dann `freigabe` in `faelle.json` eintragen und die Liste neu erzeugen.
- **Werte 2027:** Bei der Umstellung auf die Werte 2027 alle Fälle neu rechnen (Rechentag in `faelle.json` auf 2027.x), jeden Sollwert mit neuem Beleg 2027 erneuern (amtliche Rechner neu abfragen, Gesetzestexte neu abrufen) und jede Änderung gezielt prüfen; Fälle 2026 nicht stillschweigend überschreiben, sondern als Fälle 2027 neu belegen.
- Sollwerte der Wohngeld- und KiZ-Fälle stammen aus dem Abgleich mit den amtlichen Rechnern (14.11.2026, `test/amtlich-*.json`); Toleranz Wohngeld wie `test/test-amtlich.js`.

## Freigabe-Prüfung vor jedem Release

Auftrag David 05.12.2026. Workflow: `.github/workflows/freigabe.yml` (von Hand: Actions → „Freigabe-Prüfung“ → Run workflow, nur SoLo in der ausgelieferten Fassung `dist/solo-start.html`; bis 27.12.2026 lief hier die Vollversion; Probelauf bei Pull Requests, die die Prüfung selbst ändern). Werkzeuge: `tools/freigabe/`. Ergebnis: Ampel je Punkt und App in der Zusammenfassung des Laufs, Berichte im Artefakt `freigabe-<app>-klick` / `freigabe-<app>-berichte`, Bilder in `freigabe-<app>-bilder` (Referenz für den nächsten Lauf). Danach die Handprüfung `docs/FREIGABE-CHECKLISTE.md` (Punkte 16–18).

| Punkt | Werkzeug | Rot, wenn | Gelb, wenn |
|---|---|---|---|
| 10 Klick-Vollabdeckung | `tools/freigabe/klick-abdeckung.js` | Skript-/Konsolenfehler, Sackgasse (Seite ohne Weg hinaus), Android-Zurück schließt ein Blatt nicht oder führt nicht genau eine Ebene hoch, seitliches Scrollen, NaN/undefined, App verlassen, App hängt (25 s), Anfrage ins Netz | Zeit (40 min) reichte nicht für jeden Knopf, Seite über den Klickweg nicht wieder erreichbar |
| 11 Bildvergleich | `tools/bildvergleich.js --variante pflege` bzw. `--datei solo-start.html`, `--konsole`, 390 und 360 px, de + ar | Befund wie in „Bildvergleich“ (Überlauf, abgeschnitten, Wortumbruch, Überlappung, Richtung) oder Skript-/Konsolenfehler | – (Pixelvergleich mit dem letzten Lauf auf main nur als Hinweis) |
| 12 Design-Einheitlichkeit | `tools/freigabe/design.js` (15/16 Hauptseiten, hell und dunkel) | Farbe außerhalb der Palette in `:root` (auch keine Mischung zweier Palettenfarben) | Knopf- oder Kartenart in mehreren Fassungen, seltene Schriftgröße, Abstand außerhalb des 2-px-Rasters |
| 13 Rechtschreibung | `tools/freigabe/rechtschreibung.js` (nspell + dictionary-de, Zerlegung zusammengesetzter Wörter) | unbekanntes Wort in den deutschen Texten (`src/lang/de.json`, `einfach.json`, alle Modul-Ordner, Pflege-Ordner) | – |
| 14 Update-Test | `tools/freigabe/update-test.js`, alte Version aus `tools/freigabe/versionen.json` | Daten der alten Version (Vorgang, Angaben, Name, Frist, große Schrift, dunkles Design) fehlen nach dem Update oder nach erneutem Start, Klartext im Speicher, Skriptfehler | – |
| 15 Daten-Test | `tools/freigabe/daten-test.js` + `test-krypto`, `test-sicherheit*`, `test-weitergabe*`, `test-vorgaenge-app`, `e2e-sicherheit` | nicht verschlüsselt, Export/Import `.solo` scheitert oder enthält Klartext, „Alles löschen“ lässt Reste, Anfrage ins Netz, ein Test rot | – |

**Lokal nachstellen** (lange Läufe auf GitHub, lokal nur einzelne Punkte): `UMFANG=start node scripts/build.js` bzw. `VARIANTE=pflege node scripts/build.js`, dann z. B. `node tools/freigabe/klick-abdeckung.js --datei solo-pflege.html --zeit 300` (Abdeckungsliste: `freigabe-aus/klick-pflege-abdeckung.txt`, jeder Knopf mit Ergebnis), `node tools/freigabe/rechtschreibung.js`, `node tools/freigabe/design.js`. Mit `CHROME_PFAD` ein eigener Chromium.

**Befund abarbeiten:** Zeile in der Zusammenfassung lesen (Seite › Knopf). Klick-Befund: Klickweg steht in der Abdeckungsliste, lokal mit `FV_LOG=1` nachklicken. Rechtschreibung: Tippfehler im Text beheben; echte Fachwörter, Namen und Abkürzungen in `test/listen/rechtschreibung-ausnahmen.txt`. Design: Farbe aus der Palette nehmen (`docs/FARBEN.md`), Hinweise (gelb) ansehen und gewollte Abweichungen so lassen. Nach jeder Veröffentlichung `tools/freigabe/versionen.json` nachtragen (Version, Commit auf main).

**390-px-Test bei Pull Requests (B1):** Job „Oberfläche 390 px“ (ausgelieferte Fassung) in `ci.yml`, nur wenn ein PR Oberflächendateien ändert (Vorlage, CSS, `src/app.js` und Module mit Anzeige, `src/lang/*`, `src/variante/*`, `erweiterungen/*`, Bauskripte). 390 px, de + ar: Hauptseiten mit den Prüfungen aus `tools/bildvergleich.js` und eine kurze Klick-Runde (zwei Ebenen, 100 s); Ziel unter 5 Minuten.

**Erster Lauf (05.12.2026):** behoben: SoLo Pflege & Rente, „Was steht mir zu?“ → Thema → Leistung → Zurück landete auf der Startseite mit offenem Such-Fenster statt auf dem Thema (Leistungskarten nutzten den Sprung der Suche; `src/app.js` senCtx, Test in `test/test-variante-pflege.js`). SoLo: Pflege → „Welche Unterstützung gibt es?“ → Pflegegrad X → „Höherstufung prüfen“ bzw. „Pflegegrad selbst einschätzen“ → Zurück führte zur Pflege-Auswahl statt zurück zur Liste des Pflegegrads (`src/app.js` paStartSeite, Test in `test/test-navigation.js`).
## Dauerhafte Tests aus Block B (05.12.2026)

Laufen bei jedem PR in der normalen CI (Listen `test/listen/oberflaeche.txt` bzw. `regeln.txt`). Alle Briefe sind erfunden; Daten relativ zu heute (laufen nie von selbst ab).

| Test | Prüft |
|---|---|
| `test/test-rechtsbehelf-matrix.js` | Briefart × Stelle (Jobcenter, Sozialamt, Wohngeldstelle, Familienkasse, Pflegekasse, Rentenversicherung, Krankenkasse, Versorgungsamt, Finanzamt, Mahngericht) → angezeigter Rechtsbehelf (Widerspruch, Einspruch, Klage, keiner) und Frist; fehlende Belehrung (Jahr); Normen im Kopf der Datei (SGG §§ 66, 78, 84, 87; VwGO §§ 58, 68, 70, 74; AO §§ 347, 355, 356; FGO § 47; ZPO §§ 339, 692, 700). Dazu feste Musterbriefe `test/erweiterungen/muster/feste/` (Pflegekasse mit/ohne Gutachten, Einladung Begutachtung, Rentenbescheid, Anhörung, Widerspruchsbescheide). Beide Apps |
| `test/test-gutachten-vollstaendig.js` | Gutachten-Import liest alle 6 Bereiche; fehlt ein Bereich oder eine Bewertung: Ergebnis gesperrt mit Hinweis, nie eine stille Punktzahl. Beide Apps |
| `test/test-sie-dom.js` | Pflege-App ohne Du in de, ar, fa, fa-AF, en: alle Hauptseiten und „Brief prüfen“ (sichtbare Texte inkl. deutscher Ersatztexte), keine rohen Schlüssel. Ergänzt `test/test-sie-ebene.js` |
| `test/test-sprachen-je-app.js` | Je App (SoLo, Start, Pflege) hat jede wählbare Sprache alle ausgelieferten Texte; im Code genannte Schlüssel haben Text |
| `test/test-ohne-vorlesen.js` | Vorlesen entfernt (08.12.2026, Version 1.11.1): kein Knopf, kein Schalter, keine Texte, kein Plugin, Gerätestimme wird nie benutzt. SoLo voll, Start, Pflege & Rente, Web und App |
| `tools/startgroesse.js` | Startgrenze 4 MB (David 20.12.2026, vorher 3 MB): ab 98 % gelbe Warnung (`::warning::` in CI, Sammlung am Ende von `tools/tests.js`), rot erst über der Grenze |

### Prüfvermerk (05.12.2026, unabhängige Prüfung PR #300 – Korrekturen)

| Befund | Korrektur | Quelle |
|---|---|---|
| Hausbesuch mit angekündigtem Anruf („ruft Sie am Vortag an“, „kurz vorher an“, „gegebenenfalls vorab anrufen“) galt als Begutachtung am Telefon (Gefahr: Person nicht zu Hause) | Nur ausdrücklich (telefonische Begutachtung, Telefoninterview, per Telefon/Video); „anrufen“ nur ohne Hausbesuch-Merkmal; Telefon-Text nennt § 66 SGB I und die Ausschlüsse | § 142a Abs. 2, 4 SGB XI; § 66 Abs. 1, 3 SGB I; Test `[d-telefon-nein]` |
| Private Pflegeversicherung: „Widerspruch bis …“, „Frist merken“, § 44 SGB X | Kein Verwaltungsakt: kein Widerspruch mit gesetzlicher Frist, Einwände an das Versicherungsunternehmen, Leistungsklage beim Sozialgericht; Brief wird der Pflege-Seite zugeordnet, Zustand `pfPrivatBrief` | § 54 Abs. 5, § 51 Abs. 1 Nr. 2 SGG; BSG 22.02.2024, B 3 P 8/22 R (bsg.bund.de); Test `[d-ppv]` |
| Kinderzuschlag läuft: Grundsicherungsgeld pauschal „möglich“; Nachprüfung: Wohngeld nicht berücksichtigt (1.300 € netto, 2 Kinder: „wahrscheinlich 870 €“, obwohl Wohngeld und KiZ decken) | Höchst-Kinderzuschlag × Kinder und, wenn Wohngeld nicht schon läuft, die untere Wohngeld-Schätzung abziehen; bleibt mehr als 100 €, „wahrscheinlich“; „möglich“ auch, wenn die Rechnung ohne KiZ-Bezug „Vorrang“ ergibt; Text: Antrag bald stellen | § 6a Abs. 1 Nr. 3, Abs. 2, 7 BKGG; § 37 Abs. 2 SGB II; Referenz und Raster gleichgezogen |
| Jobcenter-Hinweis auch bei (vorgezogener) Altersrente | Satz: dann Sozialamt zuständig | § 7 Abs. 4 SGB II |

## Prüfbibliothek

Stand 12.12.2026 (Auftrag David). Anleitung für Laien: `docs/PRUEFBIBLIOTHEK.md`.

| Was | Wo |
|---|---|
| Katalog aller wiederkehrenden Prüfungen (Bereich, Art automatisch/teilweise/manuell/Lücke, Risiko, Fassungen, Stufe der Prüfpyramide) | `test/pruefbibliothek/katalog.json` |
| Wächter (jede laufende Testdatei genau einmal im Katalog, Verweise zeigen auf laufende Tests/Jobs, Schema) | `test/test-pruefbibliothek-katalog.js` (Liste `regeln`, Marke `pb-katalog`) |
| Wochenlauf | `.github/workflows/pruefbibliothek.yml`: sonntags 05:43 UTC (nach `schwer.yml` und `fallbibliothek-mutation.yml`) und von Hand; baut alle drei Fassungen, ruft `ci.yml` nur, wenn dessen letzter vollständiger Lauf auf main nicht grün, älter als 7 Tage oder für anderen Code war; liest die letzten Läufe der anderen Prüf-Workflows und offene `pruefung-*`-Issues |
| Ergebnis | Bericht (Ampel je Bereich, rote Prüfungen) in der Zusammenfassung und im Artefakt `pruefbibliothek-bericht` (mit `rest-pruefauftrag.md`); bei Rot Issue mit Label `pruefung-bibliothek` (ohne Rot geschlossen) |
| Werkzeug | `tools/pruefbibliothek.js` (`--pruefen`, `--zaehlen`, `--rest [--seit <Commit>]`, `--bericht`) |

**Befund abarbeiten:** Im Issue bzw. Bericht unter „Rote Prüfungen“ steht je Katalogeintrag der rote Test (bei Testlisten die Zeile) oder Job mit Link. Beheben wie bei der jeweiligen Prüfung oben; gelb „veraltet“ heißt: der Workflow lief zu lange nicht auf main (von Hand starten).

## Prüfbibliothek Oberfläche

Auftrag David 12.12.2026 (Prüfpyramide Stufe 1: automatische, kostenlose Prüfungen auf GitHub). Bereich Bedienung, alle drei Fassungen: Start-Version (`UMFANG=start`, Du), Vollversion (Du), SoLo Pflege & Rente (`VARIANTE=pflege`, Sie, 60+). Ergänzt die vorhandenen Prüfungen, statt sie zu wiederholen: `test/a11y.js` (axe nur Vollversion, 20 Ansichten), `tools/bildvergleich.js` (Hauptseiten voll/pflege), `test/e2e-klein.js` (320 px/200 % nur Leistungs-Check), Klick-Vollabdeckung (Freigabe 10, Knöpfe/Zurück), `test/test-sie-dom.js` (Hauptseiten Pflege).

| Teil | Datei | Liste / Lauf | Prüft | Dauer |
|---|---|---|---|---|
| Seiten-Crawler `[pb-seiten]` | `test/pruefbibliothek/oberflaeche-seiten.js` | `test/listen/oberflaeche-browser.txt`, CI-Job „Tests b (Prüfbibliothek Oberfläche …)“ bei jedem Code-PR (`npm run test:pb-oberflaeche`) | jede Seite der Seitenkarte + Zusatzseiten (Ergebnis mit Haushalt, Antragsmappe, Einfache Version), Deutsch, 390 px: axe, Überlauf/abgeschnitten/Überlappung, feste Elemente verdecken nichts, Tippziele 44 (Pflege 48) px, Tastatur und sichtbarer Fokus, Weg hinaus, rohe Schlüssel/undefined/NaN/null/{a}, Skript-/Konsolenfehler, Netz, Anrede, Fachwörter, Wortzahl (Pflege streng), Design aus CSS-Variablen (Warnliste). Selbsttest mit eingebauten Fehlern auf der ersten Seite | Start 1,5 min, Voll 3 min, Pflege 2 min |
| Listen `[pb-listen]` | `oberflaeche-listen.js` | wie oben | Fristen, Meine Anträge, Vorgänge mit 0 und 50 Einträgen (lange Titel): kein leerer Kasten, Einträge sichtbar, Suche ab vielen Einträgen, Seiten-Prüfungen | 1 min |
| Schwer `[pb-schwer]` | `oberflaeche-schwer.js` | `test/listen/oberflaeche-schwer.txt`, `schwer.yml` Job „Prüfbibliothek Oberfläche schwer“ (sonntags, von Hand) | jede Seite in 320 px, Systemschrift 200 %, Arabisch (RTL), Einfacher Sprache, Pflege auch Persisch (Sie) | je Fassung 6–12 min |
| Zeitangaben `[pb-zeit-sprachen]` | `oberflaeche-zeitangaben.js` | `test/listen/oberflaeche.txt` | Minutenangaben der Store-Texte je Sprache und Fassung = App (Deutsch: `[pb-zeit]`) | < 1 s |

**Seitenkarte** (`test/pruefbibliothek/oberflaeche-karte.json`): Klickweg zu jeder Seite, erzeugt aus der Klick-Vollabdeckung (`tools/freigabe/klick-abdeckung.js` schreibt seit 12.12.2026 das Feld `karte`). Meldet der Crawler „Seite nicht erreichbar – Karte veraltet?“, Karte neu erzeugen: `node test/pruefbibliothek/oberflaeche-seiten.js --karte-neu [start,voll,pflege]` (startet die Klick-Vollabdeckung, je Fassung 10–15 min) oder aus den Artefakten der Freigabe-Prüfung: `--karte-neu --aus-klick <ordner>` (Unterordner `start/`, `voll/`, `pflege/` mit `klick-*.json`). Neue Seiten in der App kommen erst mit der neuen Karte in die Prüfung: nach größeren Oberflächen-Änderungen Karte erneuern.

**Ampel und bekannte Funde** (`test/pruefbibliothek/oberflaeche-bekannte-funde.json`): bekannter Fund = GELB (Test grün), neuer Fund = ROT, bekannter Fund, der nicht mehr auftritt = ROT („behoben – Eintrag löschen“). Funde werden je Fassung, Art und Text über alle Seiten zusammengefasst; Bericht in der Konsole und in der Zusammenfassung des Laufs. Echte App-Fehler behebt eine Sitzung mit Auftrag in `src/`, nicht der Prüfzweig. Fachwörter: `oberflaeche-fachwoerter.json` (Liste erweiterbar, dort auch Seiten ohne Wortzahl-Budget).

**Lokal:** alle drei Fassungen bauen (`node scripts/build.js`, `UMFANG=start node scripts/build.js`, `VARIANTE=pflege node scripts/build.js`), dann z. B. `node test/pruefbibliothek/oberflaeche-seiten.js pflege`. Teilläufe: `PB_SEITEN=briefe,einst` (Teil des Seitennamens), `PB_MAX=5`, schwer `PB_EINSTELLUNGEN=ar`.

**Erster Lauf (12.12.2026):** siehe bekannte Funde. Wichtigster: SoLo Pflege & Rente erreicht über Briefe › Anderer Brief › Brief mit Frist oder Mahnung › „Pfändung: Was muss mir bleiben?“ den Pfändungsrechner mit Du-Überschrift „Pfändung: Was bleibt dir?“ (`pf.h`; `tools/sie-schluessel.js` führt `pf.*` als unerreichbar).

## Mutationstest Abläufe (Qualitätstor Punkt 3)

Qualitätstor Punkt 3 (13.12.2026, Bewertung geändert durch David am 14.12.2026). `tools/mutation-ablaeufe.js` baut Fehler in die Abläufe (Weitergabe, Klient-Blatt, Vorschau/Bescheid- und Pflege-Prüfung, Widerspruch, Fristen, Vorgänge) und prüft, ob die Ablauf-Tests sie finden. Workflow `mutation-ablaeufe.yml` (sonntags und auf Knopfdruck): **128 Fehler je Lauf** (Stichprobe, 8 Teile × 16), **bewertet wird die Gesamtquote des Laufs über alle Teile: mindestens 90 %** (Job „Gesamtquote“, Bericht `mutation-ablaeufe-gesamt.md`). Ein einzelner Teil entscheidet nicht (mit 16 Fehlern schwankt seine Quote stark); Teile liefern ihr Ergebnis als `mutation-ablaeufe-<n>.json`. Issue `pruefung-mutation-ablaeufe` bei Gesamtquote unter 90 % (oder rotem Zufallsreisen-/Grundregeln-Lauf), mit allen Überlebenden (Datei:Zeile). Abarbeiten: Ablauf-Tests für ganze Module (`test/test-kette-bild-*.js`, Bild je Schritt gegen geprüfte Referenz, `test/kette-bild/hilfe.js`) statt einzelner Nachzügler; gleichwertige Fehler mit Begründung in `tools/mutation-ablaeufe-gleichwertig.json`. Lokal: `tools/mutation-schnell.js` (Fehler direkt in dist, `MUT_STELLEN` = Liste von Überlebenden), `tools/abdeckung-ablaeufe.js` (nie ausgeführte Zeilen). Gesamtquote aus vorhandenen Teil-Ergebnissen: `MUT_GESAMT=<ordner> node tools/mutation-ablaeufe.js`. Katalog `qt-mutation-ablaeufe`; Einzelheiten `docs/PRUEFBIBLIOTHEK.md`.

**Zweiter Satz „Anträge“ (27.12.2026):** `MUT_SATZ=antraege` baut Fehler in die Teile, die Anträge ausfüllen (Haushaltsakte, Fragen, Rechenteil je Antrag, PDF, Antrag ohne Vordruck). Eigene Jobs im selben Workflow, 200 Fehler je Lauf (8 Teile), eigene Gesamtquote mindestens 90 %. Je Datei laufen zuerst die schnellen Modultests, dann die Ketten des Antragswegs in der gebauten Start-Fassung. Die PDF-Tests brauchen `cd app && npm ci`, sonst überspringen sie. Auf einem Zweig startet eine Änderung an `tools/mutation-ablaeufe-auftrag.txt` den Lauf. Katalog `qt-mutation-antraege`.

**Breite und Herkunft (28.12.2026):** `test/test-antrag-breite.js` vergleicht feste Zufallshaushalte je Antrag mit Prüfzahlen (`test/daten/antrag-breite.json`). Er zeigt, DASS sich etwas ändert. Bei Rot: `node test/test-antrag-breite.js <Einheit> --gegen <Commit davor>` zeigt die geänderten Zeilen; erst ansehen, dann `--neu`. `test/test-antrag-herkunft.js` prüft, ob der Eintrag RICHTIG ist: Jede Eingabe ist einmalig, Mensch, Sorte, Frage und Ja/Nein müssen passen. Schnelle Messung aller Fehler dieser Dateien: Workflow `mutation-breite.yml` (startet durch Änderung an `tools/mutation-breite-auftrag.txt`, 16 Teile), Überlebende je Teil als Artefakt.

**Angaben-Abgleich (28.12.2026):** `test/test-angaben-abgleich.js` prüft jedes Paar „bekannte Leistung × Frage“ über alle Anträge, mit Zufallshaushalten und Gegenprobe. Regeln und Matrix: `docs/ANGABEN-ABGLEICH.md`.

**Vollerhebung je Datei (Freigabe 15.12.2026):** Workflow `mutation-voll.yml` (nur auf Knopfdruck; Eingaben Datei und Zahl der Teile) prüft ALLE eingebauten Fehler einer Datei mit demselben Werkzeug (`MUT_DATEI`, gleiche Fehlerarten, Ablauf-Tests und Ausnahmeliste). Ergebnis: Quote der Datei und `ueberlebende.txt` (Artefakt `mutation-voll-<datei>`, je Zeile `datei:zeile:spalte`, nutzbar für `tools/mutation-schnell.js` mit `MUT_STELLEN`). Grund: Die Stichprobe von 128 Fehlern zieht jeden Lauf neue Stellen; gezielt erledigte Überlebende kommen selten wieder vor, die Quote zeigt so nur die Gesamtabdeckung (Läufe 14./15.12.2026: 76,6–86,7 %). Abarbeiten blockweise nach Funktion (Tests der ganzen Funktion, App-Code nur bei echten Fehlern).

**Nur bei Bedarf (seit 27.12.2026):** Der Monatslauf und die Vollerhebung vor jeder Version sind entfallen; sie dauerte Tage. Gestartet wird sie von Hand für eine Datei, in der die Stichprobe schwach ist. Überlebende werden Issue `pruefung-mutation-voll` und blockweise nach Funktion abgearbeitet.

**Abarbeitung der Vollerhebung 18./19.12.2026 (Issues #390–#393):** vier Modultests laden je eine Quelldatei allein (Sekunden statt Minuten): `test-kette-tresor-schutz.js` (vorgaenge.js), `test-kette-klient-modul.js`, `test-kette-fristen-modul.js`, `test-kette-weitergabe-modul.js`. Neue Überlebende dieser Dateien zuerst dort ergänzen, nicht über die ganze App. Gleichwertige Fehler mit Begründung in `tools/mutation-ablaeufe-gleichwertig.json`.

**Abarbeitung 21.12.2026 (Issues #392, #393, #409):** fristen.js und vorgaenge.js: alle Überlebenden des Laufs vom 18.12. gefunden (drei neue Prüfungen in `test-kette-tresor-schutz.js`) oder gleichwertig. vorschau.js: Lauf 50475412285 lieferte nur 61 von 120 Teilen und lief vor dem Umbau durch Runde 9 (63 Zeilen gibt es so nicht mehr); abgearbeitet sind „Anderer Brief“/Frist (`test-kette-andere-brief.js`), Foto-Plausibilität (`test-kette-brief-foto.js`) und Lücken vor dem Vergleich (`test-kette-bescheid-luecken.js`). Diese Tests laden die Start-Fassung und rufen die Schnittstellen `PruefpaketLesen.fuelle`, `PruefpaketAndere.zeige`, `PruefpaketFrist.monat` direkt (Sekunden statt Minuten). Nächster Block: Pflege (Zeilen um `m5Geprueft`, `pfLuecken`, `machePflegeWiderspruch`). Danach die Vollerhebung von vorschau.js neu laufen lassen. Hinweis: `tools/mutation-schnell.js` liest die Fehlerliste über eine Pipe; bricht die Ausgabe ab (große Liste), meldet es „0 Fehler“. Dann die Liste vorher in eine Datei schreiben (`MUT_LISTE=1 … > liste.txt`).
**Nachtests für vorschau.js (21.12.2026, Issue #409):** Die Tests der Prüfrunden 8 und 9, der Miet-Frage und der Bescheid-Fehlerarten bedienen genau dieses Modul, liefen im Mutationslauf aber nicht mit. Sie laufen jetzt als `NACHTESTS` (in `tools/mutation-ablaeufe.js`) erst dann, wenn kein Ablauf-Test den Fehler gemerkt hat (je bis zu 7 Minuten). Kommt ein neuer Test für ein Modul der Abläufe dazu: Name `test-kette-…` wählen oder dort eintragen.

**Hängende Tests (19.12.2026):** `test/haenger.js` ist jedem Test vorgeschaltet (`tools/tests.js`, Mutationswerkzeuge). Endet ein Test, ohne ein Ergebnis zu melden, ist er rot; vorher galt er als grün, weil Node sich beim Warten auf ein nie kommendes Versprechen mit 0 beendet. Ein neuer Test muss deshalb am Ende ein Ergebnis ausgeben (z. B. „… bestanden“).

## Klick-Ziele

Auftrag David 27.12.2026: Jeder Klick führt dorthin, wo er soll. `test/test-klick-ziele.js` (Marke `[klick-ziele]`), Ablauf `klick-ziele.yml` (zwanzig Teile, bei Änderungen an der Oberfläche). Jeder verschiedene Knopf mindestens einmal, am Handy und am PC (David 28.12.2026); jede Antwort im Antrag und im Check: ausgewählt, weiter, „Zurück“ mit behaltener Antwort. Die Auswertung nennt „verschiedene Knöpfe / geklickt / nie geklickt“ und ist rot, wenn etwas ohne begründete Ausnahme (`ausnahmen` in der Tabelle) ungeklickt bleibt.

| Datei | Inhalt |
|---|---|
| `test/daten/klick-ziele.json` | Zieltabelle: welches Ziel die Beschriftung verspricht (Seite, Überschrift, Adresse), Ziele der Suche, bekannte Funde mit Grund |
| `test/klick-lagen.js` | Lagen: in welchem Zustand die App steht (leer, Antrag angefangen, drei Fälle …) |

**Rot, was tun?** „ohne Eintrag“: neuer Knopf. Erst aus der Beschriftung aufschreiben, wohin er führen soll, dann in die Tabelle eintragen. „Ziel“, „Überschrift“, „Zurück“, „Suche“: Der Knopf führt woanders hin; App reparieren, nicht die Tabelle. „ohne Wirkung“: Knopf tut nichts.
Lokal nur ein Stück: `node test/test-klick-ziele.js --lage check --breite 390 --zeit 200`, mit `KZ_LOG=1` jeder Klick einzeln; Suche allein: `--lage keine --suche 1`.

## Browser-Technik WebKit und Firefox

Qualitätstor Punkt 7 (13.12.2026). `test/test-browser-engines.js` (Marke `[engines]`), Liste `test/listen/browser-engines.txt`, Workflow `browser-engines.yml` (Matrix webkit, firefox; bei Code-PRs als eigener Check, nicht Pflicht; sonntags; Issue `pruefung-engines` bei Rot auf main). Drei Teile: `seiten` (jede Seite der Seitenkarte, alle drei Fassungen: erreichbar, keine Fehler, nichts Kaputtes, kein seitliches Scrollen, kein Netz), `ablaeufe` (Check → Ergebnis → Antragsmappe → Brief „Text einfügen“ → Frist → Mein Ordner → „An meine Beratungsstelle geben“ → Beratungsmodus → Datei mit Code empfangen; Pflege-Datei nimmt die Vollversion an), `e2e` (e2e-rundgang, -briefe, -pflege, -variante-kinder mit `BROWSER=…`). Befund abarbeiten: lokal `npx playwright install webkit firefox`, dann `BROWSER=webkit node test/test-browser-engines.js --teil ablaeufe`; Werkzeug-Effekt (Zeitablauf) oder echter Engine-Unterschied? Echte Funde in `src/` beheben, Test bleibt.

**Erster Lauf (13.12.2026, lokal):** WebKit alle drei Teile grün (172 Seiten); Firefox Seiten und Abläufe grün, `e2e-rundgang` rot: zwei Klicks im selben Augenblick („Start“ und gleich „Leistungs-Check“) – Firefox meldet den Verlaufsschritt von „Start“ (`history.go`, `src/navigation.js`) erst danach und führt zurück auf Start. Ab 30 ms Abstand (Menschen) nicht nachstellbar: Werkzeug-Effekt, im Test 80 ms Abstand.

## Liefer-Test (die fertige Datei wie ein Mensch benutzen)

Liefer-Tor L3 bis L5 und L7 (David 27.12.2026, `docs/ABGABE-PRUEFUNG.md`). Katalog `be-liefer-reisen` und `be-liefer-selbstprobe`.

| Was | Wo |
|---|---|
| Workflow | `.github/workflows/liefer-test.yml`: bei jeder Änderung an App-Dateien auf `main` und den Arbeitszweigen, sonntags 02:37 UTC, von Hand (mit Commit der zuletzt gelieferten Datei). Ein neuer Lauf bricht den alten desselben Zweigs ab |
| Werkzeug | `tools/liefer-test.js` (Reisen in `tools/liefer/reisen.js`, erfundene Personen in `tools/liefer/personen.js`) |
| Rot | jeder ernste Fund, jede Frage, die der Test nicht kennt, und jede bekannte Schwäche, die die Selbstprobe nicht sieht |
| Befund abarbeiten | Zusammenfassung des Laufs lesen (Reise, letzte Klicks, Bild im Artefakt); Fehler in der App beheben oder neue Frage in `personen.js` beantworten |
| Reisen | Anträge bis zur PDF (`allein`, `paar`, `rente`), `pause`, `zahlen`, `person`, `update`, `zurueck`, `sprache` (alle Sprachen), `bescheid` (Kürzungen, richtiger Bescheid ohne erfundenen Grund, Frist, Widerspruch, Ordner), `gutachten`, Beratung (`beratung`, `rueckweg`, `zweifaelle`, `weitergabe`, `abschluss`). In jeder Reise auf jeder Seite: kein kaputter Text, nirgends eine PIN der App |
| Selbstprobe | jede Reise muss an einem eingebauten Fehler rot werden: `test/daten/liefer-fehler.json`, `node tools/liefer/selbstprobe.js` |
| Zweitprüfung ohne SoLo | alle Eingaben je Person und die Adressen der Vordrucke: `test/daten/liefer-personen/` |
| Fertige PDF | erwartete Einträge je Person in `test/daten/liefer-pdf/`; neu schreiben mit `LIEFER_PDF_NEU=1`, dann jede Zeile gegen die Person prüfen. Amtliche PDFs kommen nie ins Repo oder ins Artefakt |

## Layout-Wächter

Qualitätstor Punkt 8 (13.12.2026). `test/test-layout-waechter.js` (Marke `[layout]`), Liste `test/listen/layout.txt` (6 Zeilen: je Fassung Handy und groß), Workflow `layout-waechter.yml` (6 Teile; bei Oberflächen-PRs als eigener Check, nicht Pflicht; sonntags; Issue `pruefung-layout`). Einstellungen: 360 px (100 %, 200 %, Arabisch), 390 px Arabisch 200 %, 768 px (Deutsch, Arabisch 200 %), 1280 px (100 %, 200 %) – ergänzt `pb-seiten` (390 px) und `pb-schwer` (320 px; 390 px 200 %; 390 px Arabisch). Prüft: seitliches Scrollen, abgeschnittener Text, Text ohne Umbruch läuft aus dem Kasten, Überlappung von Bedienelementen und von Textzeilen (auf die sichtbare Fläche zugeschnitten), Tippziele 44/48 px, verdeckt unter festen Leisten, Schreibrichtung, Schrift unter der kleinsten Stufe (`--fs-xs`, 5 % Spielraum); Zwischenstufen und Abstände außerhalb `--sp-*` nur Warnliste. Bekannte Funde: `oberflaeche-bekannte-funde.json` mit `"test": "layout"`. Selbsttest mit eingebauten Fehlern. Lokal: `LW_EINSTELLUNGEN=h360 PB_SEITEN=briefe node test/test-layout-waechter.js voll`.

**Erster Lauf (13.12.2026, lokal, Voll 4 und Pflege 8 Einstellungen) – behoben in `src/template.html`:** Leiste unten 12,5 px (0.78rem) → `--fs-xs` (alle Fassungen, alle Sprachen bei 320 px ohne Überlauf geprüft); Schritte „Meine Anträge“ 13,1 px → `--fs-xs`; Pflege: Knopf „Leiste mit dem Ergebnis“ bei großer Schrift 44 → 48 px, Link „Vollständige Datenschutzerklärung“ 44 → 48 px; Arabisch 200 %: Kachel „Bitte um Forderungsaufstellung“ (deutsches Wort ohne Trennstelle) schob die Seite 52 px seitlich → `overflow-wrap: anywhere`. Fehlalarme des ersten Entwurfs (abgeschnittene „…“-Zeilen zählten als Überlappung; px-Größen bei simulierten 200 %) im Test korrigiert.

## Ältere Android-Handys

Qualitätstor Punkt 13 (13.12.2026). `android-alt.yml`: Emulator API 24 (Android 7.0 = `minSdkVersion`) und API 28 (Android 9) × Start-App und Pflege-App, Gerät „Galaxy Nexus“ (720×1280), 2 GB RAM. `tools/emulator-alt.sh` installiert und startet die Debug-APK, `tools/emulator-alt.js` (Marke `[android-alt]`) bedient sie über das WebView-Debugging (CDP per WebSocket, ES5-Befehle, geht auch mit alten WebViews): Start → Leistungs-Check mit Beispiel → Ergebnis → Mein Ordner → „An meine Beratungsstelle geben“ → Code → Datei (Teilen-Dialog). Rot bei Absturz, ANR, Speichermangel, JS-Fehler, seitlichem Scrollen, kaputter Anzeige. Artefakt: Fotos je Schritt und Logcat. Läuft sonntags und von Hand vor jeder Version (nicht bei PRs); Issue `pruefung-android-alt`. Hinweis: Das Emulator-Abbild hat die WebView-Version seines Erscheinungsjahrs (Ausgabe „WebView: versionName=…“ im Log); echte Geräte aktualisieren die WebView über den Play Store. Scheitert nur API 24 an der alten WebView, ist das kein App-Fehler auf aktuellen Geräten – im Issue vermerken. Stand 14.12.2026: Beide Abbilder (API 24 und 28) laden die WebView aus Chrome 69.0.3497.100 (Logcat „WebViewFactory: Loading com.android.chrome version …“); das ist die kleinste unterstützte WebView. JS-Fehler wie „… is not a function“ oder „… is not defined“: Fehlerart „zu neue Funktion“ – fehlende Funktion in `src/ergaenzung-alt.js` ergänzen (oder vorher abfragen) und in `test/test-alt-webview.js` (Marke `[alt-webview]`, Katalog `ts-alt-webview`) eintragen; der Test prüft alle gebauten Dateien gegen die Grenze `ZIEL_ALT` (`scripts/build-app.js`).

**Grenzen der Prüfung „ältere WebViews“ (`[alt-webview]`):** Die Liste verbotener Laufzeit-Funktionen ist eine Namensliste. Sie findet keine
Funktionen, die über berechnete Namen aufgerufen werden, keine Unterschiede im Verhalten bei gleichem Namen (z. B. instabiles Sortieren,
fehlende Optionswerte wie `currencyDisplay: 'narrowSymbol'` – dafür eigene Gegenproben im Test) und nichts in fremden Bibliotheken
(pdf.js, pdf-lib: dort nur Syntax). CSS prüft der Test über eine feste Liste von Angaben und Selektoren über Chrome 69 und über die
„Chrome-69-Sicht“ (unbekanntes CSS entfernt) im modernen Browser – Darstellungsunterschiede alter Layout-Engines selbst sieht er nicht.
Maßgeblich bleibt deshalb der Emulator-Lauf `android-alt.yml` mit Bildschirmfotos (Fotos von API 24 ansehen). Neue Lücke gefunden:
Ergänzung (`src/ergaenzung-alt.js`) bzw. Rückfall (`scripts/css-alt.js`) mit Gegenprobe im Test und Eintrag in der passenden Liste.
