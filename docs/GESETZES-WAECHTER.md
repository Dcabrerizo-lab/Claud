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
| Wohngeldreform | Zustimmung 18.12.2026, TOP 61 (BR-Drs. 738/26, https://www.bundesrat.de/bv.html?id=0738-26) | nein | aus, Einbau läuft |
| Pflegeneuordnungsgesetz | 18.12.2026, TOP 50: kein Vermittlungsausschuss (BR-Drs. 727/26, https://www.bundesrat.de/bv.html?id=0727-26) | nein | aus, Einbau läuft |
| Haushaltsbegleitgesetz 2027 (Nullrunde) | gebilligt 18.12.2026, TOP 1b (BR-Drs. 688/26) | nein | keiner nötig, die Beträge 2026 gelten weiter |
| Einkommensteuerreform (Kindergeld 267 €, Grundfreibetrag 12.564 €) | nicht auf der Tagesordnung vom 18.12.2026 | nein, nur Entwurf (BT-Drs. 21/8235) | `estr2027` bleibt aus, es gelten 259 € und 12.348 € |

Gefunden, noch nicht eingebaut: **Mindestunterhalt 2027** (BGBl. 2026 I Nr. 376 vom 14.12.2026: 497 / 571 / 669 € ab 01.01.2027). Mit Kindergeld 259 €
ergibt das Unterhaltsvorschuss 238 / 312 / 410 € (§ 2 UVG). Einbau mit Fable-Prüfung in der Vollprüfung am 04.01.2027.

## Abgleich am 04.01.2027 (kurze Liste je Gesetz)

| Gesetz | Abgleichen |
|---|---|
| SV-Rechengrößen | ☑ erledigt 19.12.2026 (BGBl. 2026 I Nr. 387) |
| Wohngeldreform | BGBl.-Nummer suchen; Text Wort für Wort gegen BR-Drs. 738/26: Inkrafttreten, §§ 5, 12, 14, 17, 19, 20, 21, 27, 43, 47, Anlage 1, Anlage zur WoGV; dann `verkuendet: true` + `fundstelle` |
| Pflegeneuordnungsgesetz | BGBl.-Nummer suchen; Text gegen BR-Drs. 727/26: Inkrafttreten je Artikel, alle Werte der Tabelle unten; dann `verkuendet: true` + `fundstelle` |
| Haushaltsbegleitgesetz | BGBl.-Nummer in `docs/WERTE-2027.md` eintragen; Regelbedarfe unverändert (§ 134 SGB XII) |
| nicht verkündet | Schalter wieder aus, David melden |
Allgemeine Werte 2027: `docs/WERTE-2027.md`.

## Pflegereform 2027 (Stand 13.12.2026)

Quelle: BR-Drs. 727/26; Bundestag beschlossen am 11.12.2026; Bundesrat voraussichtlich 18.12.2026.
Noch nicht verkündet. **Umstellung erst nach Verkündung im BGBl, mit Fable-Prüfung.** Betroffen vor allem
`erweiterungen/pflege.js`, `erweiterungen/pflege-assistent.js`, `src/rules.js` (Pflegewerte), Texte und Tests.

| Thema | Geplante Änderung |
|---|---|
| Punktgrenzen Pflegegrad (§ 15 Abs. 3 SGB XI) | Pflegegrad 1–5 ab 15 / 30 / 50 / 70 / 90 Punkten |
| Kinder bis 18 Monate (§ 15 Abs. 7 SGB XI) | Grenzen 15 / 30 / 50 / 70 |
| Bestandsschutz | § 142b SGB XI (neu) |
| Entlastungsbetrag | 393 € je Vierteljahr für Pflegegrad 2–5; für Pflegegrad 1 entfällt er (Bestand: 131 € bis 30.06.2028) |
| Pflegegrad 1 im Heim | Zuschuss gestrichen |
| Überbrückungsbetrag | 3.539 € |
| Verhinderungs- und Kurzzeitpflege | bis 8 Wochen |
| Pflegehilfsmittel | Anspruch bis zum 25. Geburtstag (Regelung für junge Menschen) |
| Begutachtung | Begutachtungsfrist vom 01.01. bis 30.04.2027 ausgesetzt |
| Rentenbeiträge für Pflegepersonen | nur bis zur Regelaltersgrenze |
| Beitragszuschlag für Kinderlose | 0,9 Prozentpunkte |
| Pflegegeld 2028 | 356 / 608 / 809 / 999 € (Pflegegrad 2–5) – **nur „möglich“**, bis amtlich bestätigt |

Beim Umstellen: Stichtag-Schalter wie bei den Werten 2027 (`heute >= …`), alte Werte bis zum Stichtag, jeder Wert mit
BGBl-Fundstelle und Abrufdatum im Code-Kommentar, Test + Katalogeintrag je geänderter Regel.

## Wohngeldreform 2027 (Stand 15.12.2026)

Quellen: Regierungsentwurf BT-Drs. 21/8284 (https://dserver.bundestag.de/btd/21/082/2108284.pdf); Beschlussempfehlung und Bericht des
Ausschusses für Wohnen BT-Drs. 21/9694 vom 09.12.2026 (Inkrafttreten: Art. 3, Synopse etwa S. 82; S. 91: Wegfall § 42e WoGG und
Landsberg am Lech – Seitenzahlen laut Abruf der Fable-Nachprüfung PR #375, bitte am PDF gegenlesen); Ausschuss am 09.12.2026 (hib 1018/2026,
https://www.bundestag.de/1244236); Bundestag beschlossen am 11.12.2026 in der Fassung der Beschlussempfehlung; Bundesrat voraussichtlich
18.12.2026; Inkrafttreten geplant 01.01.2027 (Art. 3). Übergang: § 41 Abs. 1 und 2 WoGG (https://www.gesetze-im-internet.de/wogg/__41.html) –
vor dem Inkrafttreten entschiedene Anträge behalten für die Leistung das bisherige Recht, bei Inkrafttreten noch nicht entschiedene werden
ab dann nach neuem Recht beschieden. Abgerufen 15.12.2026; BT-Drs. 21/9694 und Landsberg-Hinweis nach Fable-Nachprüfung PR #373. Noch nicht verkündet. **Werte erst nach Verkündung im BGBl
einpflegen, mit Fable-Prüfung.** Betroffen: `src/rules.js` (Wohngeld-Abschnitt, Kommentar „Stand 15.12.2026“), `erweiterungen/bescheid-wg.js`,
Mietenstufen-Zuordnung (WoGV-Anlage), Texte und Tests, Abgleich mit dem amtlichen Rechner (`gross-abgleich.yml`).

| Thema | Geplante Änderung (laut Entwurf und Beschluss, vor Verkündung zu bestätigen) |
|---|---|
| Fortschreibung zum 01.01.2027 | ausgesetzt (neuer § 43 Abs. 11 WoGG, Art. 1 Nr. 26 g) – Höchstbeträge und Formelwerte bleiben voraussichtlich |
| Mietenstufen | neue Zuordnung der Gemeinden (WoGV-Anlage, Art. 2); laut Beschlussfassung u. a. **Landkreis** Landsberg am Lech Stufe IV statt V (die Stadt Landsberg am Lech bleibt Stufe VI) – beim Umstellen die PLZ-Zuordnung gegen die verkündete Anlage abgleichen |
| Werbungskosten | nur noch pauschal (§ 14 WoGG) |
| Einkommenskatalog | geänderter Katalog der Einnahmen (§ 14 WoGG) |
| Heizkostenkomponente | Die im Entwurf geplante Kürzung ist im Ausschuss gestrichen (hib 1018/2026 vom 09.12.2026); Werte bleiben voraussichtlich |
| Klimakomponente | steht künftig in Anlage 1 (Höchstbeträge), § 12 Abs. 7 WoGG gestrichen – beim Umstellen `KLIMA` in `src/rules.js` gegen die neue Anlage 1 prüfen (laut Fable-Nachprüfung PR #375) |
| § 42e WoGG | entfällt (laut Beschlussempfehlung, S. 91 laut Abruf) |
| Vorab-Hinweis | ab Dezember 2026 im Check: „Wird ein Antrag erst 2027 entschieden, gelten ab Januar 2027 neue Werte“ (§ 41 Abs. 1 WoGG); ab 2027 im Wege-Vergleich kein Vorrang aus alten Wohngeldwerten; „Stand 2026“ an Grenze und Mietenstufe; Hinweis auch bei „eher nicht“ wegen Einkommens (Test [wg-reform27-check]) |

**Übergang in der App (seit 15.12.2026, erweitert nach der Fable-Nachprüfung PR #373):**
- Wohngeld-Bescheid-Prüfung: Bescheide mit Datum ab 01/2027 nie sicher (`reform27` in `erweiterungen/bescheid-wg.js`: „bitte prüfen“ mit Hinweis
  „Der Bundestag hat für 2027 eine Wohngeldreform beschlossen; SoLo kennt die neuen Werte noch nicht.“, alle Sprachen, Test [wg-reform27]).
  Stichtag nach dem Datum des Bescheids (= Entscheidung, § 41 Abs. 2 WoGG); ohne Datum zählt das heutige Datum; auch Format TT.MM.JJJJ.
- Check selbst: ab Rechendatum 01.01.2027 Karte Wohngeld nur „möglich“, ohne geschätzten Betrag, Hinweis `t.wohngeld.reform27`; Zeile zum
  Wohngeld-Höchstbetrag mit Hinweis `wgmax.reform27` (`wgReform27` in `src/rules.js`, `mietgrenzeZeile` in der App, Test [wg-reform27-check]).
- Abschalten: `R.wohngeld.werte2027 = true` in `src/rules.js`, sobald die neuen Werte nach Verkündung eingepflegt und durch Fable geprüft sind;
  dann auch `reform27` in `erweiterungen/bescheid-wg.js` auf die neuen Werte umstellen.
