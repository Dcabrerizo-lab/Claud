# Gesetzes-Wächter – angekündigte Änderungen

Regel: Eine Änderung wird erst eingebaut, wenn sie im Bundesgesetzblatt verkündet ist, und dann mit Fable-Rechtsprüfung
(Stufe 3 der Prüfpyramide). Bis dahin steht sie nur hier. Werte, die nach Verkündung noch offen sind, in der App nur als „möglich“.

**Ausnahme, Entscheidung David vom 19.12.2026 („Schalte die Werte jetzt schon frei“):** Für die Gesetze der Tabelle „Stand 19.12.2026“ genügt die
endgültige Billigung durch Bundestag und Bundesrat. Sie werden nach der Fable-Prüfung eingeschaltet und wirken erst ab Rechendatum 01.01.2027.
Im Code ehrlich gekennzeichnet (`src/rules.js`, Funktion `gilt`): `beschlossen: true` nur mit BR-Drucksache (`drs`) und Datum der Billigung
(`bundesrat`); `verkuendet: true` nur mit BGBl.-Fundstelle (`fundstelle`). Ein bloßer Entwurf wirkt nie (Test [recht-geltend]).

**PFLICHT vor jeder Weitergabe nach außen (Pilot, Store):** Jedes eingeschaltete Gesetz muss im BGBl. verkündet und Wert für Wert mit dem
verkündeten Text abgeglichen sein. Fehlt das, wird sein Schalter vorher wieder ausgeschaltet. Steht auch in `docs/FREIGABE-CHECKLISTE.md`.

## Stand 19.12.2026 (amtlich festgestellt, alle Quellen abgerufen 19.12.2026)

BGBl. Teil I durchgesehen bis Nr. 389 vom 18.12.2026 (https://www.recht.bund.de/de/bundesgesetzblatt/bgbl-1/bgbl-1_node.html).

| Gesetz | Bundesrat | Verkündet | Schalter |
|---|---|---|---|
| SV-Rechengrößen 2027 | Zustimmung 20.11.2026, TOP 48 (BR-Drs. 576/26) | **ja: BGBl. 2026 I Nr. 387 vom 18.12.2026** | `svrg2027` an, `verkuendet: true`, Werte am BGBl. abgeglichen |
| Wohngeldreform | Zustimmung 18.12.2026, TOP 61 (BR-Drs. 738/26, https://www.bundesrat.de/bv.html?id=0738-26) | nein | `wogg2027` an, `beschlossen: true` |
| Pflegeneuordnungsgesetz | 18.12.2026, TOP 50: kein Vermittlungsausschuss (BR-Drs. 727/26, https://www.bundesrat.de/bv.html?id=0727-26) | nein | `pnog2027` an, `beschlossen: true` |
| Haushaltsbegleitgesetz 2027 (Nullrunde) | gebilligt 18.12.2026, TOP 1b (BR-Drs. 688/26) | nein | keiner nötig, die Beträge 2026 gelten weiter |
| Einkommensteuerreform (Kindergeld 267 €, Grundfreibetrag 12.564 €) | nicht auf der Tagesordnung vom 18.12.2026 | nein, nur Entwurf (BT-Drs. 21/8235) | `estr2027` bleibt aus, es gelten 259 € und 12.348 € |

Ebenfalls eingebaut (verkündet): **Mindestunterhalt 2027** (BGBl. 2026 I Nr. 376 vom 14.12.2026: 497 / 571 / 669 € ab 01.01.2027). Mit Kindergeld 259 €
ergibt das Unterhaltsvorschuss 238 / 312 / 410 € (§ 2 UVG). `mindestunterhalt2027`, `uvgSatz` in `src/rules.js`, wirkt ab Rechendatum 01.01.2027.

## Abgleich am 04.01.2027 (kurze Liste je Gesetz)

| Gesetz | Abgleichen |
|---|---|
| SV-Rechengrößen | ☑ erledigt 19.12.2026 (BGBl. 2026 I Nr. 387) |
| Wohngeldreform | BGBl.-Nummer suchen; Text Wort für Wort gegen BR-Drs. 738/26: Inkrafttreten, §§ 5, 12, 14, 17, 19, 20, 21, 27, 43, 47, Anlage 1, Anlage zur WoGV; dann `verkuendet: true` + `fundstelle` |
| Pflegeneuordnungsgesetz | BGBl.-Nummer suchen; Text gegen BR-Drs. 727/26: Inkrafttreten je Artikel, alle Werte der Tabelle unten; dann `verkuendet: true` + `fundstelle` |
| Haushaltsbegleitgesetz | BGBl.-Nummer in `docs/WERTE-2027.md` eintragen; Regelbedarfe unverändert (§ 134 SGB XII) |
| nicht verkündet | Schalter wieder aus, David melden |
Allgemeine Werte 2027: `docs/WERTE-2027.md`.

## Pflegereform 2027 (Stand 19.12.2026, eingepflegt)

Quelle: Gesetzesbeschluss BR-Drs. 727/26 (https://dserver.bundestag.de/brd/2026/0727-26.pdf, abgerufen 19.12.2026); Bundesrat 18.12.2026, TOP 50: kein
Vermittlungsausschuss. Inkrafttreten Art. 15: 01.01.2027, einzelne Teile 01.01.2028, 01.07.2028 und 01.01.2029. Noch nicht verkündet.

| Regel | Fundstelle | Im Code |
|---|---|---|
| Pflegegrade ab 15 / 30 / 50 / 70 / 90 Punkten; Kinder bis 18 Monate 15 / 30 / 50 / 70 | § 15 Abs. 3 und 7 | `GRAD_AB_27` |
| **Neue Punktbereiche in Anlage 2** für Module 1 (4–6, 7–9), 4 (0–3, 4–9, 10–24, 25–39, 40–54) und 6 (0–1, 2–3); fehlte bisher in dieser Liste | Anlage 2 | `ANLAGE2_27` |
| Es zählt der Tag des Antrags, bei Wiederholungsbegutachtung der Tag der Begutachtung; kein Verlust des Pflegegrads allein durch die neuen Grenzen | § 142b | `recht27`, Auswahl „Wann wurde der Antrag gestellt?“ |
| Entlastungsbetrag 393 € je Vierteljahr, Pflegegrad 2–5; Pflegegrad 1 nur Bestand vom 31.12.2026 bis 30.06.2028 | § 45b, § 144 Abs. 8 | `pflegeWerte` |
| Überbrückungsbetrag 3.539 €; Verhinderungspflege höchstens 1.100 / 1.650 / 2.375 / 3.000 € | § 39, § 39b | `pnog2027.verh` |
| **Übertragung nicht genutzter Beträge bis 30. Juni fehlt in der Neufassung**; keine Übergangsregel gefunden. SoLo verspricht ab 2027 nichts und verweist an die Pflegekasse. Am BGBl.-Text gegenprüfen | § 45b Abs. 1 | Texte `pfl.pu.entl.m2.27`, `pfl.pi.entl.2.27`, `hb.hw.pflege.d.27` |
| Pflegehilfsmittel zum Verbrauch nur bis zum 25. Geburtstag | § 40 Abs. 1 | Text |
| Heim: kein Zuschuss bei Pflegegrad 1 (Bestand 2026 bleibt) | § 43, § 144 Abs. 7 | `pflegeFuer`, Text |
| Rentenbeiträge für Pflegepersonen mit Altersrente bis zur Regelaltersgrenze | § 44 Abs. 1 | `pflege.renteAlt27` |
| Beitragszuschlag für Kinderlose 0,9 | § 55 Abs. 3 | `lohnParam` |
| Pflegegeld 356 / 608 / 809 / 999 € ab 01.01.2028 | Art. 2 Nr. 6a | `geld28` |

**Nicht in der App (bewusst, nur hier notiert):** Begutachtungsfrist 01.01.–30.04.2027 ausgesetzt (§ 142b Abs. 3; steht seit 19.12.2026 als Hinweis in der Ausfüllhilfe „Wie lange es dauert“), Zuschlag für mitversicherte Ehegatten ab 2028 (§ 55c), Pflegebegleitung ab 01.07.2028 (§ 7c), SoLo Pflege & Rente
(eigene Texte `sen.*`, wird nicht ausgeliefert). Lohnsteuer weiter nach dem Programmablaufplan 2026.

## Wohngeldreform 2027 (Stand 19.12.2026, eingepflegt)

Quellen: Regierungsentwurf BT-Drs. 21/8284 (https://dserver.bundestag.de/btd/21/082/2108284.pdf); Beschlussempfehlung und Bericht des
Ausschusses für Wohnen BT-Drs. 21/9694 vom 09.12.2026 (Inkrafttreten: Art. 3, Synopse etwa S. 82; S. 91: Wegfall § 42e WoGG und
Landsberg am Lech – Seitenzahlen laut Abruf der Fable-Nachprüfung PR #375, bitte am PDF gegenlesen); Ausschuss am 09.12.2026 (hib 1018/2026,
https://www.bundestag.de/1244236); Bundestag beschlossen am 11.12.2026 in der Fassung der Beschlussempfehlung; Bundesrat: Zustimmung
18.12.2026 (TOP 61); Inkrafttreten 01.01.2027 (Art. 3). Übergang: § 41 Abs. 1 und 2 WoGG (https://www.gesetze-im-internet.de/wogg/__41.html) –
vor dem Inkrafttreten entschiedene Anträge behalten für die Leistung das bisherige Recht, bei Inkrafttreten noch nicht entschiedene werden
ab dann nach neuem Recht beschieden. Abgerufen 15.12.2026; BT-Drs. 21/9694 und Landsberg-Hinweis nach Fable-Nachprüfung PR #373. Noch nicht verkündet; eingeschaltet als „beschlossen“
(Entscheidung David 19.12.2026, Fable-Rechtsprüfung 19.12.2026). Betroffen: `src/rules.js` (Wohngeld-Abschnitt, Kommentar „Stand 15.12.2026“), `erweiterungen/bescheid-wg.js`,
Mietenstufen-Zuordnung (WoGV-Anlage), Texte und Tests, Abgleich mit dem amtlichen Rechner (`gross-abgleich.yml`).

| Regel ab 01.01.2027 (Gesetzesbeschluss BR-Drs. 738/26) | Im Code |
|---|---|
| Höchstbeträge, Klimakomponente (Anlage 1 neu), Heizkostenkomponente, Formel: **unverändert**; keine Fortschreibung 2027 (§ 43 Abs. 11) | `HOECHST`, `KLIMA`, `HEIZ`, `WGF` – Anlage 1 neu verglichen |
| Kleinster Betrag 15 € statt 10 € (§ 21 Abs. 1 Nr. 1) | `wgMin` |
| Vermögen 60.000 € + 30.000 € je weitere Person, höchstens 120.000 € (§ 21 Abs. 2) | `wgVermGrenze` |
| Freibetrag 1.800 €: GdB 100 **oder** mindestens Pflegegrad 3 (§ 17 Nr. 1) | `freiPG` |
| Werbungskosten nur pauschal; pauschal besteuerter Minijob ohne (§ 14 Abs. 1) | `wgEinkommen`, `bescheid-wg.js` |
| Sparer-Pauschbetrag zählt nicht mehr als Einkommen (§ 14 Abs. 2 Nr. 15 a. F. gestrichen) | `sparerPausch` (1.000 €) |
| Wohngeld höchstens die zu berücksichtigende Miete (§ 19 Abs. 4) | `wgEnde` |
| Kinder im Wechselmodell: eigenes Einkommen zur Hälfte (§ 5 Abs. 4) | nur obere Schätzung |
| Neue Mietenstufen (Art. 2, 1.880 Zeilen) | `content/plz-data.json` (`stufen27`), Quelle `content/quellen/roh/wogv-2027.txt` |
| Übergang (§ 41): Datum des Bescheids entscheidet; Monate vor 2027 nach altem Recht → Frage statt „zu wenig“ | `uebergang27` in `bescheid-wg.js` |

**Nicht in der App (bewusst, nur hier notiert):** Änderung während des Bezugs erst ab drei zusammenhängenden Monaten (§ 27), Mütterrenten-Zuschlag 2027
zählt nicht als Einkommen (§ 47), Garage 36 € (§ 6 WoGV), weitere Personen mit Pflegegrad ab 3 ohne GdB (die App fragt sie nicht), Wegfall § 14 Abs. 2 Nr. 14 a. F. (Arbeitgeberbeiträge
zur Betriebsrente), § 5 Abs. 4 Satz 3 a. F., § 9 Abs. 3 (Heim: Miete = Gesamtbetrag einschließlich Klimakomponente).

**Fable-Rechtsprüfung 19.12.2026 (PR #401):** alle Gesetze bestätigt, 5 ernste und 4 kleine Funde eingearbeitet (Test `test/test-recht-27.js`): Übertragung
Entlastungsbetrag, Mietenstufe von rund 60 Gemeinden und den Inseln (schon vorher falsch, jetzt auch für 2026 richtig), Bescheid mit Datum 2026 mit alter
Mietenstufe, Unterhaltsvorschuss 2027, 25-Tage-Frist, Deckel Verhinderungspflege, Pflegegrad 1 ab Juli 2028.
**Opus-Prüfung 19.12.2026 (PR #401):** 7 ernste und 6 kleine Funde eingearbeitet (Testmarken `plz-einmal`, `wg-stufe-alt`, `pflege-27`). Ortsteile mit eigenem
Namen: Zuordnung in `tools/build-plz-data.js` (`ORTE_FEST`) nach Allgemeinwissen, ohne amtliche Einzelquelle; am 04.01.2027 stichprobenhaft gegen das amtliche
Gemeindeverzeichnis prüfen. Im April 2027: Fristhinweis „Januar bis April 2027“ aus der Ausfüllhilfe nehmen.

**Übergang in der App (seit 15.12.2026, erweitert nach der Fable-Nachprüfung PR #373):**
- Wohngeld-Bescheid-Prüfung: Bescheide mit Datum ab 01/2027 nie sicher (`reform27` in `erweiterungen/bescheid-wg.js`: „bitte prüfen“ mit Hinweis
  „Der Bundestag hat für 2027 eine Wohngeldreform beschlossen; SoLo kennt die neuen Werte noch nicht.“, alle Sprachen, Test [wg-reform27]).
  Stichtag nach dem Datum des Bescheids (= Entscheidung, § 41 Abs. 2 WoGG); ohne Datum zählt das heutige Datum; auch Format TT.MM.JJJJ.
- Check selbst: ab Rechendatum 01.01.2027 Karte Wohngeld nur „möglich“, ohne geschätzten Betrag, Hinweis `t.wohngeld.reform27`; Zeile zum
  Wohngeld-Höchstbetrag mit Hinweis `wgmax.reform27` (`wgReform27` in `src/rules.js`, `mietgrenzeZeile` in der App, Test [wg-reform27-check]).
- Seit 19.12.2026 eingepflegt: Schalter `R.wogg2027` (`beschlossen`). Die Vorsicht oben greift automatisch wieder, wenn der Schalter aus ist
  (`beschlossen: false`), auch in `erweiterungen/bescheid-wg.js` (Test [wg-reform27-check] läuft mit ausgeschaltetem Schalter).
