# Rechtsmatrix Texte und Sprachen (Stand 24.11.2026)

Grundlage: Vollprüfung vom 24.11.2026 (Teil `texte-sprachen` und Fable-Prüfung „Schulden/Texte“), bereinigt nach den Korrekturen auf Branch `claude/b-vp-texte`.
Test: `node test/test-rechtsmatrix-texte.js` (Fälle in `test/rechtsmatrix/texte.json`, läuft in `test/listen/regeln.txt`).
Sprachen: de, en, ar, fa, fa-AF, fr, pl, ps, ro, ru, so, tr, uk und Einfache Sprache. Anrede: seriöses Du; fa, fa-AF, ps höflich.

## 1. Rechtsaussagen in Texten (Abruf aller Quellen am 24.11.2026)

| Aussage | Schlüssel | Rechtsgrundlage | Quelle | Soll in allen Sprachen |
|---|---|---|---|---|
| Gemischte Bedarfsgemeinschaft: Sozialamt nur ab Regelaltersgrenze oder bei **dauerhafter** voller Erwerbsminderung; nicht dauerhaft → auch Jobcenter möglich | `t.ggeld.gemischt` | § 41 Abs. 3 SGB XII; § 7 Abs. 3, § 19 Abs. 1 Satz 2 SGB II | gesetze-im-internet.de/sgb_12/__41.html, /sgb_2/__19.html | „dauerhaft“ + Satz zur nicht dauerhaften EM (in main schon richtig) |
| Unterhaltsrückgriff auf Eltern erst, wenn **ein Elternteil mehr als 100.000 €** im Jahr hat (Grenze je Elternteil); darüber kann das Sozialamt Unterhalt verlangen, die Grundsicherung kann es trotzdem geben; bei Eingliederungshilfe oder Pflegegrad nur ein kleiner fester Betrag (kein Euro-Betrag im Text) | `t.gsa.eltern` | § 94 Abs. 1a, 2 SGB XII („jeweils mehr als 100 000 Euro“; „bis zu 20 Euro monatlich“) | gesetze-im-internet.de/sgb_12/__94.html, Abruf 03.12.2026 | Betrag als `{eur:100000}`, sonst keine Ziffern |
| Besondere Wohnform: Geld bekommt die Person und zahlt das Wohnheim; Direktzahlung nur auf Wunsch oder wo gesetzlich vorgesehen | `t.gsa.heim` | § 43a Abs. 2, 3 SGB XII | gesetze-im-internet.de/sgb_12/__43a.html, Abruf 03.12.2026 | sinngleich in allen Sprachen |
| Mittagessen Werkstatt: {betrag} je Arbeitstag (2026: 137 € / 30 = 4,57 €; 2027: 141 € / 30 = 4,70 €), ab 2028 erst nach Verkündung | `t.gsa.essenTag` | § 42b Abs. 2 Satz 3 SGB XII i. V. m. § 2 Abs. 1 Satz 2 Nr. 2 SvEV; 2027: BGBl. 2026 I Nr. 324 | gesetze-im-internet.de/sgb_12/__42b.html, /svev/__2.html; recht.bund.de/bgbl/1/2026/324/VO.html, Abruf 03.12.2026 | `{betrag}`, `{jahr}` (T68) |
| Antrag wirkt auf den Monatsersten zurück; im Monat des 18. Geburtstags stellen; Bewilligung meist 12 Monate | `t.gsa.antrag` | § 44 Abs. 2, 3 SGB XII | gesetze-im-internet.de/sgb_12/__44.html, Abruf 03.12.2026 | Zahlen 18, 12 (T69) |
| Erben müssen die Grundsicherung nicht zurückzahlen (nicht bei der Hilfe zum Lebensunterhalt angezeigt) | `t.gsa.erben` | § 102 Abs. 5 SGB XII | gesetze-im-internet.de/sgb_12/__102.html, Abruf 03.12.2026 | sinngleich |
| Dauerhaft im Heim: Mietzuschuss möglich, nicht neben Grundsicherung oder Hilfe zum Lebensunterhalt | `t.hzp.wohngeld` | § 3 Abs. 1 Satz 2 Nr. 3, § 7 Abs. 1 Satz 1 Nr. 5, 6 WoGG | gesetze-im-internet.de/wogg/__3.html, __7.html; stmb.bayern.de (Wohngeld), Abruf 03.12.2026 | „kann“ (möglich) |
| Wohngeld: Bewilligung meist 12 Monate, danach neuer Antrag | `s.wohngeld.tip` | § 25 Abs. 1 WoGG | gesetze-im-internet.de/wogg/__25.html; stmb.bayern.de (Wohngeld), Abruf 03.12.2026 | Zahl 12 (T67) |
| BAföG: Elterneinkommen **nach den Abzügen des BAföG-Amts** unter dem Freibetrag | `t.bafoeg.kindJa` | §§ 21, 25 BAföG | gesetze-im-internet.de/baf_g/__25.html | Einschub in jeder Sprache („BAföG“ zweimal) |
| Zusätzlicher Vermögensfreibetrag 2.300 € je Ehe-/Lebenspartner und Kind | `t.bafoeg.vermEvtl`, `t.bafoeg.vermTeil` | § 29 Abs. 1 BAföG | gesetze-im-internet.de/baf_g/__29.html | `{eur:2300}` |
| KiZ-Vermögen 40.000 € erste Person + 15.000 € je weitere | `t.kiz.verm` | § 6a Abs. 3 BKGG | gesetze-im-internet.de/bkgg_1996/__6a.html | `{eur:40000}`, `{eur:15000}` |
| Grundrentenfreibetrag 100 € + 30 %, höchstens 50 % Regelbedarfsstufe 1 (2026: 281,50 €) | `t.gsa.grundrente`, `es.tipp.grundrente` | § 82a SGB XII | gesetze-im-internet.de/sgb_12/__82a.html | `{eur:100}`, `{max}` aus `R.grundrente.max × R.regelbedarf.alleinstehend` |
| Zusatzrente (Betriebs-, Riester-, private Rente) 100 € + 30 %, höchstens 50 % RS 1 | `ek.zusatzRente.hint` | § 82 Abs. 4 SGB XII | gesetze-im-internet.de/sgb_12/__82.html | `{max}` aus `R.vorsorge.max × R.regelbedarf.alleinstehend` (src/app.js `freiMax`) |
| Miete: Karenzzeit 1 Jahr, aber höchstens das Eineinhalbfache der Grenze; danach Kostensenkungsaufforderung, zu hohe Miete in der Regel noch **bis zu 6 Monate**, dann nur die Grenze | `t.kdu.angemessen`, `t.kdu.hoch`, `el.ks.kern` | § 22 Abs. 1 Satz 2, 6, 9, 10 SGB II i. d. F. ab 1.7.2026 (BGBl. 2026 I Nr. 107) | buzer.de/22_SGB_II.htm | Zahlen 22, 6 (kdu.hoch zusätzlich 10) |
| Schonvermögen nach Alter: unter 30 / ab 30 / ab 40 / ab 50 | `hb.hw.verm.d.ggeld` | § 12 Abs. 2 SGB II n. F. | buzer.de/12_SGB_II.htm | alte Etiketten `gruppe.*` gelöscht |
| „Bürgergeld“ nur als früherer Name | alle | Umgestaltung der Grundsicherung seit 1.7.2026 | bundesregierung.de/breg-de/aktuelles/neue-grundsicherung-2399562 | Regel T53 |

Weitere Zahlen-Regeln (Krankengeld, ALG, UVG, Fristen, P-Konto, Strom, Pflege …): T01–T47 in `test/rechtsmatrix/texte.json`, je mit Quelle.

## 2. Format- und Stilregeln

| Regel | Test |
|---|---|
| Feste Beträge in Texten als `{eur:N}` (Landesformat, z. B. en „€40,000“), aus Regeln abgeleitete als Parameter | T23, T37, T59–T63, T66 (Englisch ohne „40.000 €“) |
| Gesetzesbezeichnungen in jeder Übersetzung wie im Deutschen | T54 |
| Rumänisch durchgehend Du (Mehrzahl „voi“ nur, wo Deutsch „ihr“ sagt) | T52, T65 |
| Store-Text: Pflege nicht „in 13 Sprachen“, solange `src/lang/pflege/ps.json` und `so.json` fehlen (Entscheidung David: Deutsch bis zur Muttersprachler-Prüfung) | T56 |
| `test/test-feste-zahlen.js` erkennt jetzt auch `{eur:N}` in de.json | – |

## 3. Nicht in diesem Zweig (SoLo Pflege & Rente)

| Nr | Thema |
|---|---|
| TS-06 | `sen/src/lang/fr.json` `nh.kirche.q` duzt („Paies-tu …“), Variante siezt → Eintrag in `sen/src/lang/sie/fr.json` |
| K-1 | Variante: Pflege und Senioren auf ps/so fehlen (493 Schlüssel Deutsch) |
| K-2 | Variante hat keine eigenen Store-Texte |

## 4. Bei der nächsten Aktualitätsprüfung (vor 1.1.2027)

- Regelbedarf 2027: `{max}` wandert automatisch mit `R.regelbedarf.alleinstehend`.
- § 94 Abs. 1a SGB XII (100.000 €), § 6a BKGG, § 29 BAföG: Beträge in `test/test-feste-zahlen.js` (GESETZ) bzw. `R` prüfen.

## Prüfvermerk (03.12.2026) – PR #268

Quellen selbst abgerufen am 03.12.2026: gesetze-im-internet.de, recht.bund.de, bundesrat.de, stmb.bayern.de, bayernportal.de.

| Befund | Schwere | Korrektur | Quelle |
|---|---|---|---|
| Mittagessen je Arbeitstag: „Wert 2027 nicht verkündet“ war falsch. Die Siebzehnte Verordnung zur Änderung der SvEV ist verkündet (Mittagessen 141 €, in Kraft 1.1.2027). Die App hätte ab 1.1.2027 keinen Betrag gezeigt | mittel | `R.essenTag` je Jahr (2026: 137/30 = 4,57 €; 2027: 141/30 = 4,70 €), Text `t.gsa.essenTag` mit `{jahr}` in allen 13 Sprachen und Einfacher Sprache; ab 2028 kein Betrag bis zur Verkündung; Tests und T68 angeglichen | BGBl. 2026 I Nr. 324 vom 29.10.2026, recht.bund.de/bgbl/1/2026/324/VO.html; BR-Drs. 503/26 (Beschluss) vom 16.10.2026; § 42b Abs. 2 Satz 3 SGB XII |
| Antragsmappe Wohngeld außerhalb Bayerns: „Nachweise zum Vermögen“ stand als feste Unterlage, belegt ist das nur für Bayern (Hinweisblatt StMB) | niedrig | andere Länder: „Angaben zum Vermögen …; Nachweise, wenn die Wohngeldstelle sie verlangt“ | § 21 Nr. 3, § 23 Abs. 1 WoGG; Hinweisblätter StMB 07/2026 |
| Fundstelle Sachbezugswert ungenau („§ 2 Abs. 1 SvEV“) | niedrig | „§ 2 Abs. 1 Satz 2 Nr. 2 SvEV“ in Code-Kommentar, Prüfliste, Rechtsmatrix | § 42b Abs. 2 Satz 3 SGB XII, § 2 SvEV |
| `t.gsa.eltern`: „Anspruch auf Eingliederungshilfe“ statt Gesetzeswortlaut „in der Eingliederungshilfe leistungsberechtigt (§ 99 Abs. 1 bis 3 SGB IX)“. Etwas enger als das Gesetz, keine falsche Zusage; kein Euro-Betrag im Text (die Beträge ändern sich mit dem Kindergeld) | niedrig | keine (bewusst einfache Sprache); offen für eine spätere Textrunde | § 94 Abs. 1a, 2 SGB XII |
| `t.gsa.eltern`: „mehr als 100.000 € im Jahr hat“ (Einfach: „verdient“) ließ offen, dass das jährliche Gesamteinkommen gemeint ist (Summe aller Einkünfte, nicht nur Lohn) | niedrig | „mehr als 100.000 € Einkommen im Jahr (alle Einkünfte zusammen)“ in 13 Sprachen, Einfacher Sprache und Sie-Form, Wortlaut wie PR #271 | § 94 Abs. 1a Satz 1 SGB XII i. V. m. § 16 SGB IV |
| `t.gsa.antrag`: Der Satz zum 18. Geburtstag erscheint auch bei älteren Erwachsenen (Werkstatt, Wohnheim). Inhaltlich richtig, für sie ohne Nutzen | niedrig | keine; offen (Anzeige nach Alter einschränken) | § 44 Abs. 2 SGB XII |
| Lastenzuschuss-Unterlagen stehen auch außerhalb Bayerns in der Liste; Quelle ist das bayerische Hinweisblatt | niedrig | keine; die Liste nennt übliche Nachweise zur Belastung, die Wohngeldstelle fordert Fehlendes nach | § 3 Abs. 2 WoGG; Hinweisblatt Lastenzuschuss StMB 07/2026 |
| Bestätigt ohne Änderung: Lastenzuschuss bei Eigentum (§ 3 Abs. 2 WoGG); Verdienstbescheinigung und letzte Abrechnung oder 12 Abrechnungen; Vermögen aller Haushaltsmitglieder; Schwärzen nur Empfänger und Verwendungszweck (Art. 9 DSGVO), nicht Betrag; Schulbescheinigung ab 16; Bescheid über Pflegegrad; kein Personalausweis; Online-Antrag BayernPortal; Bewilligung Wohngeld „soll“ 12 Monate (§ 25 Abs. 1 WoGG); Merkzeichen G (§ 30 Abs. 1 SGB XII); Zahlung an die Person, Direktzahlung auf Wunsch oder nach Gesetz (§ 43a Abs. 2, 3); Unterhalt erst über 100.000 € je Elternteil, Grundsicherung trotzdem möglich (§ 94 Abs. 1a, § 43 SGB XII ohne Ausschluss); Antrag wirkt auf den Monatsersten, in der Regel 12 Monate (§ 44 Abs. 2, 3); kein Kostenersatz der Erben nur für das Vierte Kapitel (§ 102 Abs. 5), deshalb nicht bei Hilfe zum Lebensunterhalt; Heim: Mietzuschuss, kein Lastenzuschuss (§ 3 Abs. 1 Satz 2 Nr. 3 WoGG); Ausschluss bei Grundsicherung und Hilfe zum Lebensunterhalt (§ 7 Abs. 1 Satz 1 Nr. 5, 6 WoGG), Hilfe zur Pflege dort nicht genannt | – | – | wie oben |
| Sicherheit und Datenschutz: zweiter Link mit `esc()` und fester Adresse, `rel="noopener"`; Ausdruck nennt nur die Adressen der Formulare; keine neue Speicherung, keine neue Startkachel, keine neuen Farben | – | – | `src/app.js` (antraegeHtml, Mappe) |
