# Automatische Prüfungen

Je Prüfung ein eigener Abschnitt (mehrere Sitzungen ergänzen diese Datei; nur den eigenen Abschnitt ändern).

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
