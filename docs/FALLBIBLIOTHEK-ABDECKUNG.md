# Fallbibliothek – wie viele Fehler findet sie?

> Erzeugt von `node tools/fallbibliothek-abdeckung.js` – nicht von Hand ändern. Fälle: 327 (Stand 2026-12-12).

**Kurz erklärt:** Wir bauen absichtlich kleine Fehler in die Rechenregeln ein (eine Zahl um 1 verändert, „kleiner“ statt „kleiner oder gleich“ …) und schauen, ob die Fallbibliothek es merkt. Jeder Fehler, den sie nicht merkt („überlebt“), zeigt eine Lücke: Dafür fehlt ein Fall. Dazu zählen wir, welche Grenzen von beiden Seiten geprüft sind und welche Leistungskarte mit welcher Einstufung in welcher Fassung vorkommt.

## Übersicht

| Messung | Heute | Mindestwert | |
|---|---|---|---|
| Eingebaute Fehler aus dem Mutationstest (`tools/mutationstest.js`, nur `src/rules.js`) gefangen, alle | 97 von 130 = 74,6 % | 74,6 % | ok |
| … davon **echte** (ohne gleichwertige) | 97 von 129 = **75,2 %** | 75,2 % (Ziel 90 %) | ok |
| Automatisch erzeugte Fehler (Werte ±1/×1,1, Vergleiche gedreht) gefangen, alle | 458 von 1815 = 25,2 % | 25,2 % | ok |
| … davon **echte** (ohne gleichwertige) | 458 von 1647 = **27,8 %** | 27,8 % (Ziel 70 %) | ok |
| Grenzen mit mindestens einem Fall | 88 | 88 | |
| Grenzen mit Fällen auf beiden Seiten | 59 | 59 | |
| Grenzen mit knappen Fällen auf beiden Seiten (Eingabewert höchstens einen Schritt vom Grenzwert, test/fallbibliothek/pruefe.js grenzPruefung) | 54 | 54 | |
| Karte × Einstufung abgedeckt: Start-Version | 81 von 96 = 84,4 % | 81 | |
| Karte × Einstufung abgedeckt: Vollversion | 81 von 96 = 84,4 % | 81 | |
| Karte × Einstufung abgedeckt: SoLo Pflege & Rente | 41 von 48 = 85,4 % | 41 | |

Regel: **Jede überlebende Mutation wird ein Fall** (mit Beleg von außen, siehe `docs/PRUEFUNGEN.md`, Abschnitt „Fallbibliothek“). Mindestwerte stehen in `test/fallbibliothek/abdeckung-mindest.json` und werden nur erhöht.

## a) Eingebaute Fehler

Lauf: 1815 von 1815 möglichen eigenen Fehlern (1381 Wert-Änderungen, 434 Vergleiche; Stichprobe Seed 20261212, `FB_MUT_ANZAHL=0`), Dauer 769 s.

| Art der eigenen Fehler | gefangen | geprüft | Quote |
|---|---|---|---|
| Wert ±1 | 213 | 738 | 28,9 % |
| Wert ×1,1 | 178 | 643 | 27,7 % |
| Vergleich | 67 | 434 | 15,4 % |

„Wert ±1“ fällt oft nur auf, wenn ein Fall genau auf der Grenze liegt; bei Beträgen mit Toleranz (z. B. ± 10 €) bleibt er unbemerkt. „Wert ×1,1“ zeigt, ob ein Wert überhaupt von einem Fall berührt wird.
Nicht jede überlebende Mutation ist eine echte Lücke: Manche Werte nutzt die App nur in Texten oder erst ab 2027, manche Vergleiche ändern das Ergebnis nie (z. B. `x > 0` bei ganzen Beträgen über 0). Solche Zeilen beim Abarbeiten kurz begründen.

### Gleichwertige Mutationen (herausgerechnet)

Aus `test/fallbibliothek/mutation-gleichwertig.json`: 169 Mutationen ohne Wirkung auf die Rechnung, die die Fallbibliothek prüft. Sie zählen in der Quote „echter“ Fehler nicht mit.

| Art | Anzahl | Bedeutung |
|---|---|---|
| Schalter aus | 34 | Wert/Zweig gilt erst nach Verkündung (Schalter R.<name>.verkuendet in src/rules.js steht auf false); Eintrag wird ungültig, sobald der Schalter umgestellt ist |
| außerhalb evaluate | 14 | Wert oder Funktion wird von Rules.evaluate nie benutzt (nur von anderen Rechnern der App, z. B. Pfändung, Familienversicherung im Bereich „Ich ziehe aus“); die Fallbibliothek prüft nur evaluate |
| Vergangenheit | 25 | Wert betrifft nur Jahrgänge/Zeiträume, die vor dem frühesten Rechentag (Dezember 2026) abgeschlossen sind; Ergebnis für jeden Rechentag ab 2026,9 gleich |
| Gleichstand ohne Wirkung | 64 | Vergleich < ↔ <= bzw. > ↔ >= ändert nur bei Gleichstand etwas; Gleichstand tritt in den Eingaben aller Tests auf, das ganze Ergebnis von evaluate bleibt dabei gleich (nachgerechnet) |
| nie gelesen | 32 | Wert wird bei keiner Eingabe aller Tests (rund 150.000 Aufrufe von evaluate) gelesen und hat keinen Aufruf aus evaluate (toter Wert) |

### Überlebende je Bereich (eigene Fehler)

Ohne gleichwertige Mutationen.

| Bereich (Tabelle R bzw. Funktion) | überlebt | geprüft |
|---|---|---|
| wbsLand | 201 | 203 |
| landBlind | 91 | 91 |
| lohn | 74 | 75 |
| wbsStufen | 62 | 62 |
| bafoeg | 56 | 63 |
| kiz | 51 | 73 |
| wbs | 48 | 54 |
| alg | 27 | 77 |
| derive | 23 | 34 |
| wgAbzugAuszahlung | 20 | 20 |
| beh | 18 | 53 |
| mehr | 16 | 22 |
| wgAbzug | 16 | 24 |
| rag | 14 | 20 |
| eg | 13 | 47 |
| kizRechnung0 | 13 | 16 |
| essenTag | 12 | 12 |
| pflegeHeimZuschlag | 12 | 12 |
| wbsBund | 12 | 12 |
| sgb2Eigentum | 11 | 11 |
| ggeldRechnung | 10 | 12 |
| grundsicherungAlter | 10 | 13 |
| lerzg | 10 | 10 |
| wohngeld | 10 | 14 |
| famgeld | 9 | 9 |
| kkg | 9 | 29 |
| offen | 9 | 9 |
| wfbm | 9 | 9 |
| wgHoechst | 9 | 9 |
| evaluateKern | 8 | 8 |
| uvgKarte | 8 | 13 |
| wohngeld0 | 8 | 11 |
| elterngeld0 | 7 | 8 |
| ggeldRechnung0 | 7 | 7 |
| mutter | 7 | 13 |
| uvg | 7 | 19 |
| wegeLage | 7 | 7 |
| alg10 | 6 | 10 |
| kap | 6 | 6 |
| krank | 6 | 8 |
| krankengeld | 6 | 7 |
| pflegeHeim | 6 | 15 |
| pflegeHmZuzahl | 6 | 6 |
| zukunft | 6 | 6 |
| blindenhilfe | 5 | 6 |
| grundsicherung | 5 | 9 |
| hilfeLebensunterhalt | 5 | 8 |
| kizRechnung | 5 | 7 |
| lohnsteuerMonat | 5 | 5 |
| mutterschaftsgeld | 5 | 5 |
| vorsorge | 5 | 7 |
| wgEinkommen | 5 | 5 |
| bafoeg0 | 4 | 5 |
| besondere | 4 | 4 |
| bruttoAusNetto | 4 | 4 |
| bruttoAusNettoRente | 4 | 4 |
| evaluate | 4 | 4 |
| schwerbRente | 4 | 5 |
| tarif | 4 | 4 |
| wgWerbung | 4 | 6 |
| autoPruefen | 3 | 3 |
| bafSchaetz | 3 | 3 |
| blindengeld0 | 3 | 4 |
| elterngeldBerechnen | 3 | 3 |
| pauschbetrag | 3 | 6 |
| pflege43a | 3 | 6 |
| pflegeFuer | 3 | 3 |
| pflegePausch | 3 | 15 |
| pflegeUnterst | 3 | 3 |
| schonUnterhalten | 3 | 3 |
| sgb2 | 3 | 15 |
| st56 | 3 | 3 |
| uzWG | 3 | 6 |
| wege | 3 | 3 |
| wgVorsichtig | 3 | 3 |
| zuzahlung | 3 | 3 |
| ? | 2 | 2 |
| altersrenteMoeglich | 2 | 2 |
| asylbewerber0 | 2 | 4 |
| asylblg | 2 | 5 |
| bafUnsicher | 2 | 2 |
| barbetragQuote | 2 | 2 |
| bildungTeilhabe | 2 | 4 |
| blhBetrag | 2 | 4 |
| egFrei | 2 | 2 |
| elterngeld | 2 | 2 |
| elterngeldFrei | 2 | 3 |
| gr | 2 | 5 |
| grundrente | 2 | 7 |
| jahresSteuer | 2 | 2 |
| je | 2 | 2 |
| kindDecktMit | 2 | 2 |
| kindergeld | 2 | 5 |
| kinderkrankengeld | 2 | 2 |
| schaetzNetto | 2 | 2 |
| srente | 2 | 7 |
| stufenTx | 2 | 2 |
| vermBald | 2 | 2 |
| versPauschale | 2 | 3 |
| vPauschAndere | 2 | 2 |
| wgKindFrei | 2 | 3 |
| wgMiete | 2 | 3 |
| wgUeber12 | 2 | 2 |
| anteilig | 1 | 1 |
| ausweis0 | 1 | 3 |
| bafAnrElternSpanne | 1 | 1 |
| bafBedarf | 1 | 1 |
| bafEink | 1 | 1 |
| bafoegAlter | 1 | 1 |
| bafPers | 1 | 1 |
| bafSchaetzIch | 1 | 1 |
| bafZahl | 1 | 1 |
| egNettoAmtlich | 1 | 1 |
| emrenteJung | 1 | 2 |
| erwerbsminderungsrente | 1 | 1 |
| est27 | 1 | 1 |
| euAusschluss | 1 | 1 |
| gsaArbeit | 1 | 4 |
| gsaEinkommen | 1 | 1 |
| hat | 1 | 1 |
| hilfeZurPflege | 1 | 3 |
| kartenHinweise | 1 | 1 |
| kindFreiSGB2 | 1 | 2 |
| kindOhneKiz | 1 | 1 |
| kizBezugAnwenden | 1 | 1 |
| lohnAnnahmen | 1 | 1 |
| lohnParam | 1 | 1 |
| nettoLohn | 1 | 1 |
| nettosJe | 1 | 1 |
| nettoSpanne | 1 | 1 |
| ohneBetrag | 1 | 1 |
| ohneVor | 1 | 1 |
| pflegeplus | 1 | 2 |
| regelBhPerson | 1 | 1 |
| roh | 1 | 1 |
| sgb2Freibetrag2b | 1 | 1 |
| sofortzuschlag | 1 | 3 |
| sv27 | 1 | 1 |
| svMonat | 1 | 1 |
| unterhaltAnrechenbar | 1 | 2 |
| uvgFormel | 1 | 1 |
| uzHinweise | 1 | 1 |
| blh | 0 | 2 |
| but | 0 | 6 |
| emHinzu | 0 | 14 |
| entlastungsbudget | 0 | 3 |
| famvers | 0 | 3 |
| hatBeh | 0 | 1 |
| haushaltsFreibetrag | 0 | 1 |
| hzp | 0 | 4 |
| landespflegegeld | 0 | 2 |
| lpg | 0 | 3 |
| minijob | 0 | 3 |
| minijob2027 | 0 | 3 |
| pflege | 0 | 15 |
| pflegeSach | 0 | 12 |
| pflegeTages | 0 | 12 |
| regelbedarf | 0 | 18 |
| wbsGrenze | 0 | 1 |

### Überlebende Fehler aus dem Mutationstest

| Zeile `src/rules.js` | Fehler |
|---|---|
| 3538 | Miete: Angemessenheitsgrenze 20 % statt 10 % |
| 779 | Wohngeld: ausgezahlte Beträge der ausführlichen Version wie Brutto behandelt |
| 3530 | 2027: antragsloses Kindergeld schon vor dem Inkrafttreten |
| 3728 | Künftige Leistung: keine zweite Rechnung |
| 3491 | Künftige Leistung: Elterngeld auch bei Paaren |
| 3495 | Künftige Leistung: Lohn bleibt zusätzlich |
| 830 | Unterhalt: Wohngeld ohne Titel schon vorsichtig abgezogen |
| 2413 | BAföG: Vermögensfreibetrag je Partner und Kind fehlt (§ 29 Abs. 1 Nr. 2, 3) |
| 2414 | BAföG: Kinderbetreuungszuschlag fehlt (§ 14b) |
| 2226 | BAföG: Mindestbetrag 10 € nicht beachtet (§ 51 Abs. 4) |
| 2226 | BAföG: Mindestbetrag ohne Rundung (§ 51 Abs. 3) |
| 2338 | BAföG: Elterneinkommen über dem Freibetrag voll statt zu 50 % angerechnet (Befund 10) |
| 2867 | Blindenhilfe: Asyl ohne Hinweis |
| 23 | KiZ: Wohnanteil Paar 2 Kinder 71,4 statt 71 % |
| 1575 | KiZ: Kind evtl. 6 Jahre nicht beachtet |
| 296 | WBS: Berlin WBS 180 falsch (1,6 statt 1,8) |
| 3277 | WBS: erreichte Stufe nach Abzügen statt nach Brutto |
| 1426 | Wohngeld: „wahrscheinlich“ ab 9,50 € statt 10 € ungerundet |
| 1434 | Wohngeld: Schätzung „etwa 10 €“ schon ab 9,50 € ungerundet |
| 2222 | Asyl: BAföG ohne Deckel |
| 229 | Landesblindengeld Hessen 800 statt 818,65 € |
| 3287 | WBS: falsches „nein“ ohne Reserve |
| 1266 | Kindergeld: Hinweis 21/25 fehlt |
| 1338 | Wohngeld: Elterngeld 300 € zählt doch |
| 787 | Grundsicherungsgeld: Mehrlingszuschlag gilt als Einkommen vor der Geburt (§ 10 Abs. 5 BEEG) |
| 1378 | Wohngeld: vorsichtige Schätzung mit Pauschbetrag auch über der Minijob-Grenze (Auszahlung statt Brutto) |
| 1380 | Wohngeld: Freibetrag § 17 Nr. 4 WoGG höher als die eigenen Einnahmen des Kindes |
| 1194 | Kinderzuschlag: Versicherungspauschale des Werkstatt-Beschäftigten mindert das Arbeitslosengeld des Partners |
| 3491 | Künftige Leistung: Krankengeld ohne Betrag verhindert die Rechnung mit Elterngeld |
| 2571 | Arbeitslosengeld: als zweites Einkommen nicht als „beziehst du schon“ erkannt |
| 98 | Lohn: KV-Arbeitnehmeranteil ermäßigt 7,0 % statt 7,3 % |
| 101 | Rente: Pflege 1,8 % (Arbeitnehmeranteil) statt 3,6 % allein |

Nicht gezählt: 2027: „Ich ziehe aus“ Familienversicherung nach Kalenderjahr (nicht zuständig, src/app.js); Formulare: Anlage KDU fehlt bei Miete (nicht zuständig, src/formulare.js); Formulare: Vorname und Nachname vertauscht (nicht zuständig, src/formulare.js).

### Überlebende eigene Fehler

| Zeile `src/rules.js` | Art | Fehler |
|---|---|---|
| 18 | Wert ±1 | R.kiz.restSicher: 100 → 101 |
| 18 | Wert ±1 | R.kiz.restSicher: 100 → 99 |
| 18 | Wert ×1,1 | R.kiz.restSicher: 100 → 110 |
| 18 | Wert ±1 | R.kiz.vermZwei: 55000 → 55001 |
| 18 | Wert ±1 | R.kiz.vermZwei: 55000 → 54999 |
| 18 | Wert ±1 | R.kiz.vermDrei: 70000 → 70001 |
| 18 | Wert ±1 | R.kiz.vermJeWeiteres: 15000 → 15001 |
| 18 | Wert ±1 | R.kiz.vermJeWeiteres: 15000 → 14999 |
| 18 | Wert ±1 | R.kiz.minPaar: 900 → 901 |
| 18 | Wert ×1,1 | R.kiz.minPaar: 900 → 990 |
| 18 | Wert ±1 | R.kiz.ampelGruenAb: 60 → 61 |
| 18 | Wert ±1 | R.kiz.ampelGruenAb: 60 → 59 |
| 18 | Wert ×1,1 | R.kiz.ampelGruenAb: 60 → 66 |
| 22 | Wert ±1 | R.kiz.erweitert: 100 → 101 |
| 22 | Wert ±1 | R.kiz.erweitert: 100 → 99 |
| 22 | Wert ×1,1 | R.kiz.erweitert: 100 → 110 |
| 23 | Wert ±1 | R.kiz.wohnAllein[0]: 1 → 2 |
| 23 | Wert ±1 | R.kiz.wohnAllein[0]: 1 → 0 |
| 23 | Wert ×1,1 | R.kiz.wohnAllein[1]: 0.77 → 0.847 |
| 23 | Wert ×1,1 | R.kiz.wohnAllein[2]: 0.63 → 0.693 |
| 23 | Wert ×1,1 | R.kiz.wohnAllein[3]: 0.53 → 0.583 |
| 23 | Wert ×1,1 | R.kiz.wohnAllein[3]: 0.53 → 0.481818 |
| 23 | Wert ×1,1 | R.kiz.wohnAllein[4]: 0.46 → 0.506 |
| 23 | Wert ×1,1 | R.kiz.wohnAllein[5]: 0.40 → 0.44 |
| 23 | Wert ×1,1 | R.kiz.wohnAllein[5]: 0.40 → 0.363636 |
| 23 | Wert ×1,1 | R.kiz.wohnAllein[6]: 0.36 → 0.396 |
| 23 | Wert ×1,1 | R.kiz.wohnAllein[6]: 0.36 → 0.327273 |
| 23 | Wert ×1,1 | R.kiz.wohnAllein[7]: 0.33 → 0.363 |
| 23 | Wert ×1,1 | R.kiz.wohnAllein[7]: 0.33 → 0.3 |
| 23 | Wert ×1,1 | R.kiz.wohnAllein[8]: 0.30 → 0.33 |
| 23 | Wert ×1,1 | R.kiz.wohnAllein[8]: 0.30 → 0.272727 |
| 23 | Wert ×1,1 | R.kiz.wohnAllein[9]: 0.27 → 0.297 |
| 23 | Wert ×1,1 | R.kiz.wohnAllein[9]: 0.27 → 0.245455 |
| 23 | Wert ×1,1 | R.kiz.wohnAllein[10]: 0.25 → 0.275 |
| 23 | Wert ×1,1 | R.kiz.wohnAllein[10]: 0.25 → 0.227273 |
| 23 | Wert ±1 | R.kiz.wohnPaar[0]: 1 → 2 |
| 23 | Wert ±1 | R.kiz.wohnPaar[0]: 1 → 0 |
| 23 | Wert ×1,1 | R.kiz.wohnPaar[2]: 0.71 → 0.781 |
| 23 | Wert ×1,1 | R.kiz.wohnPaar[4]: 0.55 → 0.605 |
| 23 | Wert ×1,1 | R.kiz.wohnPaar[5]: 0.50 → 0.55 |
| 23 | Wert ×1,1 | R.kiz.wohnPaar[5]: 0.50 → 0.454545 |
| 23 | Wert ×1,1 | R.kiz.wohnPaar[6]: 0.45 → 0.495 |
| 23 | Wert ×1,1 | R.kiz.wohnPaar[6]: 0.45 → 0.409091 |
| 23 | Wert ×1,1 | R.kiz.wohnPaar[7]: 0.41 → 0.451 |
| 23 | Wert ×1,1 | R.kiz.wohnPaar[7]: 0.41 → 0.372727 |
| 23 | Wert ×1,1 | R.kiz.wohnPaar[8]: 0.38 → 0.418 |
| 23 | Wert ×1,1 | R.kiz.wohnPaar[8]: 0.38 → 0.345455 |
| 23 | Wert ×1,1 | R.kiz.wohnPaar[9]: 0.35 → 0.385 |
| 23 | Wert ×1,1 | R.kiz.wohnPaar[9]: 0.35 → 0.318182 |
| 23 | Wert ×1,1 | R.kiz.wohnPaar[10]: 0.33 → 0.363 |
| 23 | Wert ×1,1 | R.kiz.wohnPaar[10]: 0.33 → 0.3 |
| 26 | Wert ±1 | R.wohngeld.vermoegenErste: 60000 → 60001 |
| 27 | Wert ±1 | R.wohngeld.vermoegenJeWeitere: 30000 → 30001 |
| 27 | Wert ±1 | R.wohngeld.vermoegenJeWeitere: 30000 → 29999 |
| 27 | Wert ×1,1 | R.wohngeld.vermoegenJeWeitere: 30000 → 33000 |
| 35 | Wert ×1,1 | R.wohngeld.mindestAnteil: 0.8 → 0.88 |
| 35 | Wert ×1,1 | R.wohngeld.mindestAnteil: 0.8 → 0.727273 |
| 36 | Wert ±1 | R.wohngeld.freibetragBehinderungMonat: 150 → 151 |
| 36 | Wert ±1 | R.wohngeld.freibetragBehinderungMonat: 150 → 149 |
| 37 | Wert ±1 | R.wohngeld.freibetragAlleinerzMonat: 110 → 111 |
| 37 | Wert ±1 | R.wohngeld.freibetragAlleinerzMonat: 110 → 109 |
| 40 | Wert ±1 | R.grundsicherung.knappPuffer: 100 → 101 |
| 40 | Wert ±1 | R.grundsicherung.knappPuffer: 100 → 99 |
| 40 | Wert ±1 | R.grundsicherung.sicherAb: 50 → 51 |
| 40 | Wert ±1 | R.grundsicherung.sicherAb: 50 → 49 |
| 40 | Wert ×1,1 | R.grundsicherung.sicherAb: 50 → 55 |
| 44 | Wert ±1 | R.sofortzuschlag: 25 → 26 |
| 48 | Wert ±1 | R.wege.puffer: 50 → 51 |
| 48 | Wert ±1 | R.wege.puffer: 50 → 49 |
| 48 | Wert ×1,1 | R.wege.puffer: 50 → 55 |
| 51 | Wert ±1 | R.sgb2.schon.: 10000 → 10001 |
| 51 | Wert ±1 | R.sgb2.schon.: 10000 → 9999 |
| 51 | Wert ×1,1 | R.sgb2.schon.: 10000 → 11000 |
| 96 | Wert ±1 | R.lohn.pap2026.gfb: 12348 → 12349 |
| 96 | Wert ±1 | R.lohn.pap2026.gfb: 12348 → 12347 |
| 96 | Wert ±1 | R.lohn.pap2026.z2: 17800 → 17801 |
| 96 | Wert ±1 | R.lohn.pap2026.z2: 17800 → 17799 |
| 96 | Wert ×1,1 | R.lohn.pap2026.z2: 17800 → 19580 |
| 96 | Wert ×1,1 | R.lohn.pap2026.a2: 914.51 → 1005.961 |
| 96 | Wert ×1,1 | R.lohn.pap2026.a2: 914.51 → 831.372727 |
| 96 | Wert ±1 | R.lohn.pap2026.z3: 69879 → 69880 |
| 96 | Wert ±1 | R.lohn.pap2026.z3: 69879 → 69878 |
| 96 | Wert ×1,1 | R.lohn.pap2026.z3: 69879 → 76867 |
| 96 | Wert ×1,1 | R.lohn.pap2026.a3: 173.1 → 190.41 |
| 96 | Wert ×1,1 | R.lohn.pap2026.a3: 173.1 → 157.363636 |
| 96 | Wert ×1,1 | R.lohn.pap2026.c3: 1034.87 → 1138.357 |
| 96 | Wert ×1,1 | R.lohn.pap2026.c3: 1034.87 → 940.790909 |
| 96 | Wert ±1 | R.lohn.pap2026.z4: 277826 → 277827 |
| 96 | Wert ±1 | R.lohn.pap2026.z4: 277826 → 277825 |
| 96 | Wert ×1,1 | R.lohn.pap2026.z4: 277826 → 305609 |
| 96 | Wert ×1,1 | R.lohn.pap2026.c4: 11135.63 → 12249.193 |
| 96 | Wert ×1,1 | R.lohn.pap2026.c4: 11135.63 → 10123.3 |
| 96 | Wert ×1,1 | R.lohn.pap2026.c5: 19470.38 → 21417.418 |
| 96 | Wert ×1,1 | R.lohn.pap2026.c5: 19470.38 → 17700.345455 |
| 97 | Wert ±1 | R.lohn.pap2026.w1: 14071 → 14072 |
| 97 | Wert ±1 | R.lohn.pap2026.w1: 14071 → 14070 |
| 97 | Wert ×1,1 | R.lohn.pap2026.w1: 14071 → 15478 |
| 97 | Wert ±1 | R.lohn.pap2026.w2: 34939 → 34940 |
| 97 | Wert ±1 | R.lohn.pap2026.w2: 34939 → 34938 |
| 97 | Wert ×1,1 | R.lohn.pap2026.w2: 34939 → 38433 |
| 97 | Wert ±1 | R.lohn.pap2026.w3: 222260 → 222261 |
| 97 | Wert ±1 | R.lohn.pap2026.w3: 222260 → 222259 |
| 97 | Wert ×1,1 | R.lohn.pap2026.w3: 222260 → 244486 |
| 97 | Wert ±1 | R.lohn.pap2026.kfb: 9756 → 9757 |
| 97 | Wert ±1 | R.lohn.pap2026.kfb: 9756 → 9755 |
| 97 | Wert ×1,1 | R.lohn.pap2026.kfb: 9756 → 10732 |
| 97 | Wert ±1 | R.lohn.pap2026.solzFrei: 20350 → 20351 |
| 97 | Wert ±1 | R.lohn.pap2026.solzFrei: 20350 → 20349 |
| 97 | Wert ×1,1 | R.lohn.pap2026.solzFrei: 20350 → 22385 |
| 97 | Wert ±1 | R.lohn.pap2026.papBbgRV: 101400 → 101401 |
| 97 | Wert ±1 | R.lohn.pap2026.papBbgRV: 101400 → 101399 |
| 97 | Wert ×1,1 | R.lohn.pap2026.papBbgRV: 101400 → 111540 |
| 97 | Wert ±1 | R.lohn.pap2026.papBbgKV: 69750 → 69751 |
| 97 | Wert ±1 | R.lohn.pap2026.papBbgKV: 69750 → 69749 |
| 97 | Wert ×1,1 | R.lohn.pap2026.papBbgKV: 69750 → 76725 |
| 98 | Wert ×1,1 | R.lohn.pap2026.rvAn: 0.093 → 0.1023 |
| 98 | Wert ×1,1 | R.lohn.pap2026.rvAn: 0.093 → 0.084545 |
| 98 | Wert ×1,1 | R.lohn.pap2026.avAn: 0.013 → 0.0143 |
| 98 | Wert ×1,1 | R.lohn.pap2026.avAn: 0.013 → 0.011818 |
| 98 | Wert ×1,1 | R.lohn.pap2026.kvBasis: 0.07 → 0.077 |
| 98 | Wert ×1,1 | R.lohn.pap2026.kvBasis: 0.07 → 0.063636 |
| 98 | Wert ×1,1 | R.lohn.pap2026.kvAn: 0.073 → 0.0803 |
| 98 | Wert ×1,1 | R.lohn.pap2026.kvAn: 0.073 → 0.066364 |
| 98 | Wert ×1,1 | R.lohn.pap2026.pv: 0.018 → 0.0198 |
| 98 | Wert ×1,1 | R.lohn.pap2026.pv: 0.018 → 0.016364 |
| 98 | Wert ×1,1 | R.lohn.pap2026.pvSachsen: 0.023 → 0.0253 |
| 98 | Wert ×1,1 | R.lohn.pap2026.pvSachsen: 0.023 → 0.020909 |
| 98 | Wert ×1,1 | R.lohn.pap2026.pvKinderlos: 0.006 → 0.0066 |
| 98 | Wert ×1,1 | R.lohn.pap2026.pvKinderlos: 0.006 → 0.005455 |
| 98 | Wert ×1,1 | R.lohn.pap2026.pvAbschlag: 0.0025 → 0.00275 |
| 98 | Wert ×1,1 | R.lohn.pap2026.pvAbschlag: 0.0025 → 0.002273 |
| 99 | Wert ±1 | R.lohn.bbg2026.rv: 8450 → 8451 |
| 99 | Wert ±1 | R.lohn.bbg2026.rv: 8450 → 8449 |
| 99 | Wert ×1,1 | R.lohn.bbg2026.rv: 8450 → 9295 |
| 99 | Wert ×1,1 | R.lohn.bbg2026.kv: 5812.5 → 6393.75 |
| 99 | Wert ×1,1 | R.lohn.bbg2026.kv: 5812.5 → 5284.090909 |
| 100 | Wert ×1,1 | R.lohn.kvz2026: 2.9 → 3.19 |
| 100 | Wert ×1,1 | R.lohn.kvz2026: 2.9 → 2.636364 |
| 100 | Wert ×1,1 | R.lohn.kvz2027: 2.9 → 3.19 |
| 100 | Wert ×1,1 | R.lohn.kvz2027: 2.9 → 2.636364 |
| 100 | Wert ±1 | R.lohn.uebergangBis: 2000 → 2001 |
| 100 | Wert ±1 | R.lohn.uebergangBis: 2000 → 1999 |
| 100 | Wert ×1,1 | R.lohn.uebergangBis: 2000 → 2200 |
| 101 | Wert ×1,1 | R.lohn.rente.kvHalb: 0.073 → 0.0803 |
| 101 | Wert ×1,1 | R.lohn.rente.kvHalb: 0.073 → 0.066364 |
| 101 | Wert ×1,1 | R.lohn.rente.pv: 0.036 → 0.0396 |
| 101 | Wert ×1,1 | R.lohn.rente.pv: 0.036 → 0.032727 |
| 111 | Wert ±1 | R.kap.freiSGB2Jahr: 100 → 101 |
| 111 | Wert ±1 | R.kap.freiSGB2Jahr: 100 → 99 |
| 111 | Wert ×1,1 | R.kap.freiSGB2Jahr: 100 → 110 |
| 111 | Wert ±1 | R.kap.freiWGJahr: 100 → 101 |
| 111 | Wert ±1 | R.kap.freiWGJahr: 100 → 99 |
| 111 | Wert ×1,1 | R.kap.freiWGJahr: 100 → 110 |
| 120 | Wert ±1 | R.alg.bbg: 8450 → 8451 |
| 120 | Wert ±1 | R.alg.bbg: 8450 → 8449 |
| 120 | Wert ×1,1 | R.alg.bbg: 8450 → 9295 |
| 120 | Wert ×1,1 | R.alg.netto[0]: 0.6 → 0.66 |
| 120 | Wert ×1,1 | R.alg.netto[0]: 0.6 → 0.545455 |
| 120 | Wert ×1,1 | R.alg.netto[1]: 0.72 → 0.792 |
| 120 | Wert ×1,1 | R.alg.netto[1]: 0.72 → 0.654545 |
| 120 | Wert ×1,1 | R.alg.nettoKlein: 0.8 → 0.88 |
| 120 | Wert ×1,1 | R.alg.nettoKlein: 0.8 → 0.727273 |
| 120 | Wert ±1 | R.alg.kleinBis: 2000 → 2001 |
| 120 | Wert ±1 | R.alg.kleinBis: 2000 → 1999 |
| 120 | Wert ×1,1 | R.alg.kleinBis: 2000 → 2200 |
| 120 | Wert ×1,1 | R.alg.svPausch: 0.2 → 0.22 |
| 120 | Wert ±1 | R.alg.dauer[0][0]: 48 → 47 |
| 120 | Wert ±1 | R.alg.dauer[0][1]: 58 → 59 |
| 120 | Wert ±1 | R.alg.dauer[1][0]: 36 → 35 |
| 120 | Wert ±1 | R.alg.dauer[1][1]: 55 → 56 |
| 120 | Wert ±1 | R.alg.dauer[2][0]: 30 → 29 |
| 120 | Wert ±1 | R.alg.dauer[2][1]: 50 → 51 |
| 120 | Wert ±1 | R.alg.dauer[3][0]: 24 → 23 |
| 120 | Wert ±1 | R.alg.dauer[3][1]: 0 → 1 |
| 120 | Wert ±1 | R.alg.dauer[4][0]: 20 → 19 |
| 120 | Wert ±1 | R.alg.dauer[4][1]: 0 → 1 |
| 120 | Wert ±1 | R.alg.dauer[5][0]: 16 → 15 |
| 120 | Wert ±1 | R.alg.dauer[5][1]: 0 → 1 |
| 120 | Wert ±1 | R.alg.dauer[6][0]: 12 → 11 |
| 120 | Wert ±1 | R.alg.dauer[6][1]: 0 → 1 |
| 124 | Wert ×1,1 | R.krank.satz: 0.7 → 0.636364 |
| 124 | Wert ×1,1 | R.krank.nettoMax: 0.9 → 0.99 |
| 124 | Wert ×1,1 | R.krank.nettoMax: 0.9 → 0.818182 |
| 124 | Wert ×1,1 | R.krank.bbg: 5812.5 → 6393.75 |
| 124 | Wert ×1,1 | R.krank.bbg: 5812.5 → 5284.090909 |
| 124 | Wert ×1,1 | R.krank.abzug: 0.125 → 0.1375 |
| 126 | Wert ±1 | R.versPauschale: 30 → 31 |
| 126 | Wert ±1 | R.versPauschale: 30 → 29 |
| 128 | Wert ×1,1 | R.asylblg.lohnFrei: 0.25 → 0.275 |
| 128 | Wert ×1,1 | R.asylblg.lohnFrei: 0.25 → 0.227273 |
| 130 | Wert ±1 | R.elterngeldFrei: 300 → 301 |
| 130 | Wert ±1 | R.elterngeldFrei: 300 → 299 |
| 135 | Wert ±1 | R.wfbm.afoeg: 52 → 53 |
| 135 | Wert ±1 | R.wfbm.afoeg: 52 → 51 |
| 135 | Wert ×1,1 | R.wfbm.afoeg: 52 → 57 |
| 135 | Wert ±1 | R.wfbm.achtel: 1 → 2 |
| 135 | Wert ±1 | R.wfbm.achtel: 1 → 0 |
| 135 | Wert ±1 | R.wfbm.achtel: 8 → 9 |
| 135 | Wert ±1 | R.wfbm.achtel: 8 → 7 |
| 135 | Wert ×1,1 | R.wfbm.rest: 0.5 → 0.55 |
| 135 | Wert ×1,1 | R.wfbm.rest: 0.5 → 0.454545 |
| 135 | Wert ×1,1 | R.gsaArbeit.quote: 0.3 → 0.33 |
| 138 | Wert ±1 | R.offen.essen: 90 → 91 |
| 138 | Wert ±1 | R.offen.essen: 90 → 89 |
| 138 | Wert ×1,1 | R.offen.essen: 90 → 99 |
| 138 | Wert ±1 | R.offen.elternKdu: 300 → 301 |
| 138 | Wert ±1 | R.offen.elternKdu: 300 → 299 |
| 138 | Wert ×1,1 | R.offen.elternKdu: 300 → 330 |
| 138 | Wert ±1 | R.offen.heimKdu: 700 → 701 |
| 138 | Wert ±1 | R.offen.heimKdu: 700 → 699 |
| 138 | Wert ×1,1 | R.offen.heimKdu: 700 → 770 |
| 144 | Wert ±1 | R.essenTag.2026: 137 → 138 |
| 144 | Wert ±1 | R.essenTag.2026: 137 → 136 |
| 144 | Wert ×1,1 | R.essenTag.2026: 137 → 151 |
| 144 | Wert ±1 | R.essenTag.2026: 30 → 31 |
| 144 | Wert ±1 | R.essenTag.2026: 30 → 29 |
| 144 | Wert ×1,1 | R.essenTag.2026: 30 → 33 |
| 144 | Wert ±1 | R.essenTag.2027: 141 → 142 |
| 144 | Wert ±1 | R.essenTag.2027: 141 → 140 |
| 144 | Wert ×1,1 | R.essenTag.2027: 141 → 155 |
| 144 | Wert ±1 | R.essenTag.2027: 30 → 31 |
| 144 | Wert ±1 | R.essenTag.2027: 30 → 29 |
| 144 | Wert ×1,1 | R.essenTag.2027: 30 → 33 |
| 146 | Wert ×1,1 | R.mehr.aeMax: 0.6 → 0.66 |
| 146 | Wert ×1,1 | R.mehr.aeMax: 0.6 → 0.545455 |
| 146 | Wert ×1,1 | R.mehr.teilhabe: 0.35 → 0.385 |
| 146 | Wert ×1,1 | R.mehr.teilhabe: 0.35 → 0.318182 |
| 146 | Wert ×1,1 | R.mehr.schwanger: 0.17 → 0.187 |
| 146 | Wert ×1,1 | R.mehr.schwanger: 0.17 → 0.154545 |
| 146 | Wert ×1,1 | R.mehr.ernaehrung: 0.2 → 0.22 |
| 146 | Wert ×1,1 | R.mehr.ernaehrung: 0.2 → 0.181818 |
| 148 | Wert ×1,1 | R.mehr.ww.erw: 0.023 → 0.0253 |
| 148 | Wert ×1,1 | R.mehr.ww.erw: 0.023 → 0.020909 |
| 148 | Wert ×1,1 | R.mehr.ww.kind14: 0.014 → 0.0154 |
| 148 | Wert ×1,1 | R.mehr.ww.kind14: 0.014 → 0.012727 |
| 148 | Wert ×1,1 | R.mehr.ww.kind: 0.012 → 0.0132 |
| 148 | Wert ×1,1 | R.mehr.ww.kind: 0.012 → 0.010909 |
| 148 | Wert ×1,1 | R.mehr.ww.kind0: 0.008 → 0.0088 |
| 148 | Wert ×1,1 | R.mehr.ww.kind0: 0.008 → 0.007273 |
| 156 | Wert ±1 | R.pflegeHeim.2: 805 → 806 |
| 156 | Wert ±1 | R.pflegeHeim.2: 805 → 804 |
| 156 | Wert ×1,1 | R.pflegeHeim.2: 805 → 886 |
| 156 | Wert ±1 | R.pflegeHeim.5: 2096 → 2097 |
| 156 | Wert ±1 | R.pflegeHeim.5: 2096 → 2095 |
| 156 | Wert ×1,1 | R.pflegeHeim.5: 2096 → 2306 |
| 156 | Wert ±1 | R.pflegeHeimZuschlag[0]: 15 → 16 |
| 156 | Wert ±1 | R.pflegeHeimZuschlag[0]: 15 → 14 |
| 156 | Wert ×1,1 | R.pflegeHeimZuschlag[0]: 15 → 17 |
| 156 | Wert ±1 | R.pflegeHeimZuschlag[1]: 30 → 31 |
| 156 | Wert ±1 | R.pflegeHeimZuschlag[1]: 30 → 29 |
| 156 | Wert ×1,1 | R.pflegeHeimZuschlag[1]: 30 → 33 |
| 156 | Wert ±1 | R.pflegeHeimZuschlag[2]: 50 → 51 |
| 156 | Wert ±1 | R.pflegeHeimZuschlag[2]: 50 → 49 |
| 156 | Wert ×1,1 | R.pflegeHeimZuschlag[2]: 50 → 55 |
| 156 | Wert ±1 | R.pflegeHeimZuschlag[3]: 75 → 76 |
| 156 | Wert ±1 | R.pflegeHeimZuschlag[3]: 75 → 74 |
| 156 | Wert ×1,1 | R.pflegeHeimZuschlag[3]: 75 → 83 |
| 156 | Wert ±1 | R.pflege43a.quote: 15 → 16 |
| 156 | Wert ±1 | R.pflege43a.quote: 15 → 14 |
| 156 | Wert ×1,1 | R.pflege43a.quote: 15 → 17 |
| 160 | Wert ±1 | R.pflegePausch.H: 1800 → 1801 |
| 160 | Wert ±1 | R.pflegePausch.H: 1800 → 1799 |
| 160 | Wert ×1,1 | R.pflegePausch.H: 1800 → 1980 |
| 164 | Wert ±1 | R.schonUnterhalten: 500 → 501 |
| 164 | Wert ±1 | R.schonUnterhalten: 500 → 499 |
| 164 | Wert ×1,1 | R.schonUnterhalten: 500 → 550 |
| 167 | Wert ×1,1 | R.srente.abschlag: 10.8 → 11.88 |
| 167 | Wert ×1,1 | R.srente.abschlag: 10.8 → 9.818182 |
| 193 | Wert ×1,1 | R.eg.bonus: 0.1 → 0.11 |
| 193 | Wert ×1,1 | R.eg.bonus: 0.1 → 0.090909 |
| 193 | Wert ±1 | R.eg.grenzeUnten: 1000 → 1001 |
| 193 | Wert ±1 | R.eg.grenzeOben: 1200 → 1199 |
| 193 | Wert ±1 | R.eg.einkommenGrenze: 175000 → 175001 |
| 193 | Wert ±1 | R.eg.einkommenGrenze: 175000 → 174999 |
| 193 | Wert ×1,1 | R.eg.einkommenGrenze: 175000 → 192500 |
| 193 | Wert ×1,1 | R.eg.svPausch: 0.09 → 0.099 |
| 193 | Wert ×1,1 | R.eg.svPausch: 0.09 → 0.081818 |
| 193 | Wert ×1,1 | R.eg.svPausch: 0.10 → 0.11 |
| 193 | Wert ×1,1 | R.eg.svPausch: 0.10 → 0.090909 |
| 193 | Wert ×1,1 | R.eg.svPausch: 0.02 → 0.022 |
| 193 | Wert ×1,1 | R.eg.svPausch: 0.02 → 0.018182 |
| 198 | Wert ×1,1 | R.barbetragQuote: 0.27 → 0.297 |
| 198 | Wert ×1,1 | R.barbetragQuote: 0.27 → 0.245455 |
| 201 | Wert ±1 | R.pflegeHmZuzahl.quote: 10 → 11 |
| 201 | Wert ±1 | R.pflegeHmZuzahl.quote: 10 → 9 |
| 201 | Wert ×1,1 | R.pflegeHmZuzahl.quote: 10 → 11 |
| 201 | Wert ±1 | R.pflegeHmZuzahl.max: 25 → 26 |
| 201 | Wert ±1 | R.pflegeHmZuzahl.max: 25 → 24 |
| 201 | Wert ×1,1 | R.pflegeHmZuzahl.max: 25 → 28 |
| 204 | Wert ±1 | R.sgb2Eigentum.haus: 140 → 141 |
| 204 | Wert ±1 | R.sgb2Eigentum.haus: 140 → 139 |
| 204 | Wert ×1,1 | R.sgb2Eigentum.haus: 140 → 154 |
| 204 | Wert ±1 | R.sgb2Eigentum.wohnung: 130 → 131 |
| 204 | Wert ±1 | R.sgb2Eigentum.wohnung: 130 → 129 |
| 204 | Wert ×1,1 | R.sgb2Eigentum.wohnung: 130 → 143 |
| 204 | Wert ±1 | R.sgb2Eigentum.personen: 4 → 5 |
| 204 | Wert ±1 | R.sgb2Eigentum.personen: 4 → 3 |
| 204 | Wert ±1 | R.sgb2Eigentum.je: 20 → 21 |
| 204 | Wert ±1 | R.sgb2Eigentum.je: 20 → 19 |
| 204 | Wert ×1,1 | R.sgb2Eigentum.je: 20 → 22 |
| 229 | Wert ±1 | R.landBlind.von: 350 → 351 |
| 229 | Wert ±1 | R.landBlind.von: 350 → 349 |
| 229 | Wert ×1,1 | R.landBlind.von: 350 → 385 |
| 229 | Wert ±1 | R.landBlind.bis: 952 → 953 |
| 229 | Wert ±1 | R.landBlind.bis: 952 → 951 |
| 229 | Wert ×1,1 | R.landBlind.bis: 952 → 1047 |
| 229 | Wert ±1 | R.landBlind.land.BW: 410 → 411 |
| 229 | Wert ±1 | R.landBlind.land.BW: 410 → 409 |
| 229 | Wert ×1,1 | R.landBlind.land.BW: 410 → 451 |
| 229 | Wert ×1,1 | R.landBlind.land.BE: 761.54 → 837.694 |
| 229 | Wert ×1,1 | R.landBlind.land.BE: 761.54 → 692.309091 |
| 229 | Wert ×1,1 | R.landBlind.land.BB: 443.03 → 487.333 |
| 229 | Wert ×1,1 | R.landBlind.land.BB: 443.03 → 402.754545 |
| 229 | Wert ×1,1 | R.landBlind.land.HB: 559.73 → 615.703 |
| 229 | Wert ×1,1 | R.landBlind.land.HB: 559.73 → 508.845455 |
| 229 | Wert ×1,1 | R.landBlind.land.HH: 724.99 → 797.489 |
| 229 | Wert ×1,1 | R.landBlind.land.HH: 724.99 → 659.081818 |
| 229 | Wert ×1,1 | R.landBlind.land.HE: 818.65 → 900.515 |
| 229 | Wert ×1,1 | R.landBlind.land.HE: 818.65 → 744.227273 |
| 229 | Wert ±1 | R.landBlind.land.MV: 430 → 431 |
| 229 | Wert ±1 | R.landBlind.land.MV: 430 → 429 |
| 229 | Wert ×1,1 | R.landBlind.land.MV: 430 → 473 |
| 229 | Wert ±1 | R.landBlind.land.NI: 450 → 451 |
| 229 | Wert ±1 | R.landBlind.land.NI: 450 → 449 |
| 229 | Wert ×1,1 | R.landBlind.land.NI: 450 → 495 |
| 229 | Wert ±1 | R.landBlind.land.RP: 410 → 411 |
| 229 | Wert ±1 | R.landBlind.land.RP: 410 → 409 |
| 229 | Wert ×1,1 | R.landBlind.land.RP: 410 → 451 |
| 229 | Wert ±1 | R.landBlind.land.SL: 460 → 461 |
| 229 | Wert ±1 | R.landBlind.land.SL: 460 → 459 |
| 229 | Wert ×1,1 | R.landBlind.land.SL: 460 → 506 |
| 229 | Wert ±1 | R.landBlind.land.SN: 380 → 381 |
| 229 | Wert ±1 | R.landBlind.land.SN: 380 → 379 |
| 229 | Wert ×1,1 | R.landBlind.land.SN: 380 → 418 |
| 229 | Wert ×1,1 | R.landBlind.land.ST: 479.96 → 527.956 |
| 229 | Wert ×1,1 | R.landBlind.land.ST: 479.96 → 436.327273 |
| 229 | Wert ±1 | R.landBlind.land.SH: 350 → 351 |
| 229 | Wert ±1 | R.landBlind.land.SH: 350 → 349 |
| 229 | Wert ×1,1 | R.landBlind.land.SH: 350 → 385 |
| 229 | Wert ±1 | R.landBlind.land.TH: 472 → 473 |
| 229 | Wert ±1 | R.landBlind.land.TH: 472 → 471 |
| 229 | Wert ×1,1 | R.landBlind.land.TH: 472 → 519 |
| 233 | Wert ±1 | R.landBlind.kind.BW: 205 → 206 |
| 233 | Wert ±1 | R.landBlind.kind.BW: 205 → 204 |
| 233 | Wert ×1,1 | R.landBlind.kind.BW: 205 → 226 |
| 233 | Wert ×1,1 | R.landBlind.kind.BE: 761.54 → 837.694 |
| 233 | Wert ×1,1 | R.landBlind.kind.BE: 761.54 → 692.309091 |
| 233 | Wert ×1,1 | R.landBlind.kind.BB: 221.51 → 243.661 |
| 233 | Wert ×1,1 | R.landBlind.kind.BB: 221.51 → 201.372727 |
| 233 | Wert ×1,1 | R.landBlind.kind.HB: 279.87 → 307.857 |
| 233 | Wert ×1,1 | R.landBlind.kind.HB: 279.87 → 254.427273 |
| 233 | Wert ×1,1 | R.landBlind.kind.HH: 724.99 → 797.489 |
| 233 | Wert ×1,1 | R.landBlind.kind.HH: 724.99 → 659.081818 |
| 233 | Wert ×1,1 | R.landBlind.kind.HE: 476.78 → 524.458 |
| 233 | Wert ×1,1 | R.landBlind.kind.HE: 476.78 → 433.436364 |
| 233 | Wert ×1,1 | R.landBlind.kind.MV: 273.05 → 300.355 |
| 233 | Wert ×1,1 | R.landBlind.kind.MV: 273.05 → 248.227273 |
| 233 | Wert ±1 | R.landBlind.kind.NI: 450 → 451 |
| 233 | Wert ±1 | R.landBlind.kind.NI: 450 → 449 |
| 233 | Wert ×1,1 | R.landBlind.kind.NI: 450 → 495 |
| 233 | Wert ×1,1 | R.landBlind.kind.NW: 476.78 → 524.458 |
| 233 | Wert ×1,1 | R.landBlind.kind.NW: 476.78 → 433.436364 |
| 233 | Wert ±1 | R.landBlind.kind.RP: 205 → 206 |
| 233 | Wert ±1 | R.landBlind.kind.RP: 205 → 204 |
| 233 | Wert ×1,1 | R.landBlind.kind.RP: 205 → 226 |
| 233 | Wert ±1 | R.landBlind.kind.SL: 327 → 328 |
| 233 | Wert ±1 | R.landBlind.kind.SL: 327 → 326 |
| 233 | Wert ×1,1 | R.landBlind.kind.SL: 327 → 360 |
| 233 | Wert ×1,1 | R.landBlind.kind.ST: 333.32 → 366.652 |
| 233 | Wert ×1,1 | R.landBlind.kind.ST: 333.32 → 303.018182 |
| 233 | Wert ±1 | R.landBlind.kind.SH: 250 → 251 |
| 233 | Wert ±1 | R.landBlind.kind.SH: 250 → 249 |
| 233 | Wert ×1,1 | R.landBlind.kind.SH: 250 → 275 |
| 233 | Wert ±1 | R.landBlind.kind.TH: 472 → 473 |
| 233 | Wert ±1 | R.landBlind.kind.TH: 472 → 471 |
| 233 | Wert ×1,1 | R.landBlind.kind.TH: 472 → 519 |
| 234 | Wert ±1 | R.landBlind.kindSN.unter: 285 → 286 |
| 234 | Wert ±1 | R.landBlind.kindSN.unter: 285 → 284 |
| 234 | Wert ×1,1 | R.landBlind.kindSN.unter: 285 → 314 |
| 234 | Wert ±1 | R.landBlind.kindSN.ab: 380 → 381 |
| 234 | Wert ±1 | R.landBlind.kindSN.ab: 380 → 379 |
| 234 | Wert ×1,1 | R.landBlind.kindSN.ab: 380 → 418 |
| 234 | Wert ±1 | R.landBlind.kindSN.alter: 14 → 15 |
| 234 | Wert ±1 | R.landBlind.kindSN.alter: 14 → 13 |
| 234 | Wert ×1,1 | R.landBlind.kindSN.alter: 14 → 15 |
| 236 | Wert ±1 | R.landBlind.nw.ab60: 473 → 474 |
| 236 | Wert ±1 | R.landBlind.nw.ab60: 473 → 472 |
| 236 | Wert ×1,1 | R.landBlind.nw.ab60: 473 → 520 |
| 236 | Wert ±1 | R.landBlind.nw.alter: 60 → 61 |
| 236 | Wert ±1 | R.landBlind.nw.alter: 60 → 59 |
| 236 | Wert ×1,1 | R.landBlind.nw.alter: 60 → 66 |
| 239 | Wert ×1,1 | R.blhBetrag.kind: 476.78 → 524.458 |
| 239 | Wert ×1,1 | R.blhBetrag.kind: 476.78 → 433.436364 |
| 245 | Wert ±1 | R.mutter.vor: 6 → 7 |
| 245 | Wert ±1 | R.mutter.vor: 6 → 5 |
| 245 | Wert ±1 | R.mutter.nach: 8 → 9 |
| 245 | Wert ±1 | R.mutter.nach: 8 → 7 |
| 245 | Wert ±1 | R.mutter.nachLang: 12 → 13 |
| 245 | Wert ±1 | R.mutter.nachLang: 12 → 11 |
| 245 | Wert ×1,1 | R.mutter.nachLang: 12 → 13 |
| 249 | Wert ±1 | R.kkg.2027.tage: 10 → 11 |
| 249 | Wert ±1 | R.kkg.2027.tage: 10 → 9 |
| 249 | Wert ×1,1 | R.kkg.2027.tage: 10 → 11 |
| 249 | Wert ±1 | R.kkg.2027.max: 25 → 26 |
| 249 | Wert ±1 | R.kkg.2027.max: 25 → 24 |
| 249 | Wert ×1,1 | R.kkg.2027.max: 25 → 28 |
| 249 | Wert ±1 | R.kkg.satz: 90 → 91 |
| 249 | Wert ±1 | R.kkg.satz: 90 → 89 |
| 249 | Wert ×1,1 | R.kkg.satz: 90 → 99 |
| 252 | Wert ±1 | R.famgeld.betrag: 250 → 251 |
| 252 | Wert ±1 | R.famgeld.betrag: 250 → 249 |
| 252 | Wert ×1,1 | R.famgeld.betrag: 250 → 275 |
| 252 | Wert ±1 | R.famgeld.ab3: 300 → 301 |
| 252 | Wert ±1 | R.famgeld.ab3: 300 → 299 |
| 252 | Wert ×1,1 | R.famgeld.ab3: 300 → 330 |
| 252 | Wert ±1 | R.famgeld.krippe: 100 → 101 |
| 252 | Wert ±1 | R.famgeld.krippe: 100 → 99 |
| 252 | Wert ×1,1 | R.famgeld.krippe: 100 → 110 |
| 257 | Wert ±1 | R.lerzg.k1: 150 → 151 |
| 257 | Wert ±1 | R.lerzg.k1: 150 → 149 |
| 257 | Wert ×1,1 | R.lerzg.k1: 150 → 165 |
| 257 | Wert ±1 | R.lerzg.k2: 200 → 201 |
| 257 | Wert ±1 | R.lerzg.k2: 200 → 199 |
| 257 | Wert ×1,1 | R.lerzg.k2: 200 → 220 |
| 257 | Wert ±1 | R.lerzg.k3: 300 → 301 |
| 257 | Wert ±1 | R.lerzg.k3: 300 → 299 |
| 257 | Wert ×1,1 | R.lerzg.k3: 300 → 330 |
| 259 | Wert ±1 | R.wbsBund.ein: 12000 → 12001 |
| 259 | Wert ±1 | R.wbsBund.ein: 12000 → 11999 |
| 259 | Wert ×1,1 | R.wbsBund.ein: 12000 → 13200 |
| 259 | Wert ±1 | R.wbsBund.zwei: 18000 → 18001 |
| 259 | Wert ±1 | R.wbsBund.zwei: 18000 → 17999 |
| 259 | Wert ×1,1 | R.wbsBund.zwei: 18000 → 19800 |
| 259 | Wert ±1 | R.wbsBund.weitere: 4100 → 4101 |
| 259 | Wert ±1 | R.wbsBund.weitere: 4100 → 4099 |
| 259 | Wert ×1,1 | R.wbsBund.weitere: 4100 → 4510 |
| 259 | Wert ±1 | R.wbsBund.kind: 500 → 501 |
| 259 | Wert ±1 | R.wbsBund.kind: 500 → 499 |
| 259 | Wert ×1,1 | R.wbsBund.kind: 500 → 550 |
| 278 | Wert ±1 | R.wbsLand.BW.ein: 60350 → 60351 |
| 278 | Wert ±1 | R.wbsLand.BW.ein: 60350 → 60349 |
| 278 | Wert ×1,1 | R.wbsLand.BW.ein: 60350 → 66385 |
| 278 | Wert ±1 | R.wbsLand.BW.zwei: 60350 → 60351 |
| 278 | Wert ±1 | R.wbsLand.BW.zwei: 60350 → 60349 |
| 278 | Wert ×1,1 | R.wbsLand.BW.zwei: 60350 → 66385 |
| 278 | Wert ±1 | R.wbsLand.BW.weitere: 9000 → 9001 |
| 278 | Wert ±1 | R.wbsLand.BW.weitere: 9000 → 8999 |
| 278 | Wert ×1,1 | R.wbsLand.BW.weitere: 9000 → 9900 |
| 278 | Wert ±1 | R.wbsLand.BW.kind: 0 → 1 |
| 278 | Wert ±1 | R.wbsLand.BW.hoch: 0 → 1 |
| 279 | Wert ±1 | R.wbsLand.BE.ein: 16800 → 16801 |
| 279 | Wert ±1 | R.wbsLand.BE.ein: 16800 → 16799 |
| 279 | Wert ×1,1 | R.wbsLand.BE.ein: 16800 → 18480 |
| 279 | Wert ±1 | R.wbsLand.BE.zwei: 25200 → 25201 |
| 279 | Wert ±1 | R.wbsLand.BE.zwei: 25200 → 25199 |
| 279 | Wert ×1,1 | R.wbsLand.BE.zwei: 25200 → 27720 |
| 279 | Wert ±1 | R.wbsLand.BE.weitere: 5740 → 5741 |
| 279 | Wert ±1 | R.wbsLand.BE.weitere: 5740 → 5739 |
| 279 | Wert ×1,1 | R.wbsLand.BE.weitere: 5740 → 6314 |
| 279 | Wert ±1 | R.wbsLand.BE.kind: 700 → 701 |
| 279 | Wert ±1 | R.wbsLand.BE.kind: 700 → 699 |
| 279 | Wert ×1,1 | R.wbsLand.BE.kind: 700 → 770 |
| 279 | Wert ×1,1 | R.wbsLand.BE.hoch: 2.2 → 2.42 |
| 279 | Wert ×1,1 | R.wbsLand.BE.hoch: 2.2 → 2 |
| 279 | Wert ×1,1 | R.wbsLand.BE.hoch: 1.4 → 1.54 |
| 279 | Wert ×1,1 | R.wbsLand.BE.hoch: 1.4 → 1.272727 |
| 280 | Wert ±1 | R.wbsLand.BB.ein: 18500 → 18501 |
| 280 | Wert ±1 | R.wbsLand.BB.ein: 18500 → 18499 |
| 280 | Wert ×1,1 | R.wbsLand.BB.ein: 18500 → 20350 |
| 280 | Wert ±1 | R.wbsLand.BB.zwei: 26000 → 26001 |
| 280 | Wert ±1 | R.wbsLand.BB.zwei: 26000 → 25999 |
| 280 | Wert ×1,1 | R.wbsLand.BB.zwei: 26000 → 28600 |
| 280 | Wert ±1 | R.wbsLand.BB.weitere: 5800 → 5801 |
| 280 | Wert ±1 | R.wbsLand.BB.weitere: 5800 → 5799 |
| 280 | Wert ×1,1 | R.wbsLand.BB.weitere: 5800 → 6380 |
| 280 | Wert ±1 | R.wbsLand.BB.kind: 2000 → 2001 |
| 280 | Wert ±1 | R.wbsLand.BB.kind: 2000 → 1999 |
| 280 | Wert ×1,1 | R.wbsLand.BB.kind: 2000 → 2200 |
| 280 | Wert ±1 | R.wbsLand.BB.hoch: 0 → 1 |
| 281 | Wert ±1 | R.wbsLand.HB.ein: 13200 → 13201 |
| 281 | Wert ±1 | R.wbsLand.HB.ein: 13200 → 13199 |
| 281 | Wert ×1,1 | R.wbsLand.HB.ein: 13200 → 14520 |
| 281 | Wert ±1 | R.wbsLand.HB.zwei: 19800 → 19801 |
| 281 | Wert ±1 | R.wbsLand.HB.zwei: 19800 → 19799 |
| 281 | Wert ×1,1 | R.wbsLand.HB.zwei: 19800 → 21780 |
| 281 | Wert ±1 | R.wbsLand.HB.weitere: 4510 → 4511 |
| 281 | Wert ±1 | R.wbsLand.HB.weitere: 4510 → 4509 |
| 281 | Wert ×1,1 | R.wbsLand.HB.weitere: 4510 → 4961 |
| 281 | Wert ±1 | R.wbsLand.HB.kind: 550 → 551 |
| 281 | Wert ±1 | R.wbsLand.HB.kind: 550 → 549 |
| 281 | Wert ×1,1 | R.wbsLand.HB.kind: 550 → 605 |
| 281 | Wert ×1,1 | R.wbsLand.HB.hoch: 1.6 → 1.76 |
| 281 | Wert ×1,1 | R.wbsLand.HB.hoch: 1.6 → 1.454545 |
| 281 | Wert ×1,1 | R.wbsLand.HB.hoch: 1.1 → 1.21 |
| 281 | Wert ×1,1 | R.wbsLand.HB.hoch: 1.1 → 1 |
| 282 | Wert ±1 | R.wbsLand.HH.ein: 19200 → 19201 |
| 282 | Wert ±1 | R.wbsLand.HH.ein: 19200 → 19199 |
| 282 | Wert ×1,1 | R.wbsLand.HH.ein: 19200 → 21120 |
| 282 | Wert ±1 | R.wbsLand.HH.zwei: 28800 → 28801 |
| 282 | Wert ±1 | R.wbsLand.HH.zwei: 28800 → 28799 |
| 282 | Wert ×1,1 | R.wbsLand.HH.zwei: 28800 → 31680 |
| 282 | Wert ±1 | R.wbsLand.HH.weitere: 6560 → 6561 |
| 282 | Wert ±1 | R.wbsLand.HH.weitere: 6560 → 6559 |
| 282 | Wert ×1,1 | R.wbsLand.HH.weitere: 6560 → 7216 |
| 282 | Wert ±1 | R.wbsLand.HH.kind: 800 → 801 |
| 282 | Wert ±1 | R.wbsLand.HH.kind: 800 → 799 |
| 282 | Wert ×1,1 | R.wbsLand.HH.kind: 800 → 880 |
| 282 | Wert ×1,1 | R.wbsLand.HH.hoch: 2.4 → 2.64 |
| 282 | Wert ×1,1 | R.wbsLand.HH.hoch: 2.4 → 2.181818 |
| 282 | Wert ×1,1 | R.wbsLand.HH.hoch: 1.6 → 1.76 |
| 282 | Wert ×1,1 | R.wbsLand.HH.hoch: 1.6 → 1.454545 |
| 283 | Wert ±1 | R.wbsLand.HE.ein: 20146 → 20147 |
| 283 | Wert ±1 | R.wbsLand.HE.ein: 20146 → 20145 |
| 283 | Wert ×1,1 | R.wbsLand.HE.ein: 20146 → 22161 |
| 283 | Wert ±1 | R.wbsLand.HE.zwei: 30565 → 30566 |
| 283 | Wert ±1 | R.wbsLand.HE.zwei: 30565 → 30564 |
| 283 | Wert ×1,1 | R.wbsLand.HE.zwei: 30565 → 33622 |
| 283 | Wert ±1 | R.wbsLand.HE.weitere: 6948 → 6949 |
| 283 | Wert ±1 | R.wbsLand.HE.weitere: 6948 → 6947 |
| 283 | Wert ×1,1 | R.wbsLand.HE.weitere: 6948 → 7643 |
| 283 | Wert ±1 | R.wbsLand.HE.kind: 924 → 925 |
| 283 | Wert ±1 | R.wbsLand.HE.kind: 924 → 923 |
| 283 | Wert ×1,1 | R.wbsLand.HE.kind: 924 → 1016 |
| 283 | Wert ±1 | R.wbsLand.HE.hoch: 0 → 1 |
| 284 | Wert ±1 | R.wbsLand.MV.ein: 25800 → 25801 |
| 284 | Wert ±1 | R.wbsLand.MV.ein: 25800 → 25799 |
| 284 | Wert ×1,1 | R.wbsLand.MV.ein: 25800 → 28380 |
| 284 | Wert ±1 | R.wbsLand.MV.zwei: 38700 → 38701 |
| 284 | Wert ±1 | R.wbsLand.MV.zwei: 38700 → 38699 |
| 284 | Wert ×1,1 | R.wbsLand.MV.zwei: 38700 → 42570 |
| 284 | Wert ±1 | R.wbsLand.MV.weitere: 8800 → 8801 |
| 284 | Wert ±1 | R.wbsLand.MV.weitere: 8800 → 8799 |
| 284 | Wert ×1,1 | R.wbsLand.MV.weitere: 8800 → 9680 |
| 284 | Wert ±1 | R.wbsLand.MV.kind: 1500 → 1501 |
| 284 | Wert ±1 | R.wbsLand.MV.kind: 1500 → 1499 |
| 284 | Wert ×1,1 | R.wbsLand.MV.kind: 1500 → 1650 |
| 284 | Wert ±1 | R.wbsLand.MV.hoch: 27000 → 27001 |
| 284 | Wert ±1 | R.wbsLand.MV.hoch: 27000 → 26999 |
| 284 | Wert ×1,1 | R.wbsLand.MV.hoch: 27000 → 29700 |
| 284 | Wert ±1 | R.wbsLand.MV.hoch: 25800 → 25801 |
| 284 | Wert ±1 | R.wbsLand.MV.hoch: 25800 → 25799 |
| 284 | Wert ×1,1 | R.wbsLand.MV.hoch: 25800 → 28380 |
| 285 | Wert ±1 | R.wbsLand.NI.ein: 21250 → 21251 |
| 285 | Wert ±1 | R.wbsLand.NI.ein: 21250 → 21249 |
| 285 | Wert ×1,1 | R.wbsLand.NI.ein: 21250 → 23375 |
| 285 | Wert ±1 | R.wbsLand.NI.zwei: 28750 → 28751 |
| 285 | Wert ±1 | R.wbsLand.NI.zwei: 28750 → 28749 |
| 285 | Wert ×1,1 | R.wbsLand.NI.zwei: 28750 → 31625 |
| 285 | Wert ±1 | R.wbsLand.NI.weitere: 3750 → 3751 |
| 285 | Wert ±1 | R.wbsLand.NI.weitere: 3750 → 3749 |
| 285 | Wert ×1,1 | R.wbsLand.NI.weitere: 3750 → 4125 |
| 285 | Wert ±1 | R.wbsLand.NI.kind: 3750 → 3751 |
| 285 | Wert ±1 | R.wbsLand.NI.kind: 3750 → 3749 |
| 285 | Wert ×1,1 | R.wbsLand.NI.kind: 3750 → 4125 |
| 285 | Wert ±1 | R.wbsLand.NI.hoch: 0 → 1 |
| 286 | Wert ±1 | R.wbsLand.NW.ein: 23540 → 23541 |
| 286 | Wert ±1 | R.wbsLand.NW.ein: 23540 → 23539 |
| 286 | Wert ±1 | R.wbsLand.NW.zwei: 28350 → 28351 |
| 286 | Wert ±1 | R.wbsLand.NW.zwei: 28350 → 28349 |
| 286 | Wert ×1,1 | R.wbsLand.NW.zwei: 28350 → 31185 |
| 286 | Wert ±1 | R.wbsLand.NW.weitere: 6530 → 6531 |
| 286 | Wert ±1 | R.wbsLand.NW.weitere: 6530 → 6529 |
| 286 | Wert ×1,1 | R.wbsLand.NW.weitere: 6530 → 7183 |
| 286 | Wert ±1 | R.wbsLand.NW.kind: 860 → 861 |
| 286 | Wert ±1 | R.wbsLand.NW.kind: 860 → 859 |
| 286 | Wert ×1,1 | R.wbsLand.NW.kind: 860 → 946 |
| 286 | Wert ×1,1 | R.wbsLand.NW.hoch: 1.4 → 1.272727 |
| 287 | Wert ×1,1 | R.wbsLand.RP.ein: 19998.91 → 21998.801 |
| 287 | Wert ×1,1 | R.wbsLand.RP.ein: 19998.91 → 18180.827273 |
| 287 | Wert ×1,1 | R.wbsLand.RP.zwei: 28665.10 → 31531.61 |
| 287 | Wert ×1,1 | R.wbsLand.RP.zwei: 28665.10 → 26059.181818 |
| 287 | Wert ×1,1 | R.wbsLand.RP.weitere: 6666.31 → 7332.941 |
| 287 | Wert ×1,1 | R.wbsLand.RP.weitere: 6666.31 → 6060.281818 |
| 287 | Wert ×1,1 | R.wbsLand.RP.kind: 1333.25 → 1466.575 |
| 287 | Wert ×1,1 | R.wbsLand.RP.kind: 1333.25 → 1212.045455 |
| 287 | Wert ±1 | R.wbsLand.RP.rund: 100 → 101 |
| 287 | Wert ±1 | R.wbsLand.RP.rund: 100 → 99 |
| 287 | Wert ×1,1 | R.wbsLand.RP.rund: 100 → 110 |
| 287 | Wert ×1,1 | R.wbsLand.RP.hoch: 1.6 → 1.76 |
| 287 | Wert ×1,1 | R.wbsLand.RP.hoch: 1.6 → 1.454545 |
| 288 | Wert ×1,1 | R.wbsLand.SH.ein: 19945.94 → 21940.534 |
| 288 | Wert ×1,1 | R.wbsLand.SH.ein: 19945.94 → 18132.672727 |
| 288 | Wert ×1,1 | R.wbsLand.SH.zwei: 29918.91 → 32910.801 |
| 288 | Wert ×1,1 | R.wbsLand.SH.zwei: 29918.91 → 27199.009091 |
| 288 | Wert ×1,1 | R.wbsLand.SH.weitere: 6925.68 → 7618.248 |
| 288 | Wert ×1,1 | R.wbsLand.SH.weitere: 6925.68 → 6296.072727 |
| 288 | Wert ×1,1 | R.wbsLand.SH.kind: 831.08 → 914.188 |
| 288 | Wert ×1,1 | R.wbsLand.SH.kind: 831.08 → 755.527273 |
| 288 | Wert ±1 | R.wbsLand.SH.rund: 100 → 101 |
| 288 | Wert ±1 | R.wbsLand.SH.rund: 100 → 99 |
| 288 | Wert ×1,1 | R.wbsLand.SH.rund: 100 → 110 |
| 288 | Wert ±1 | R.wbsLand.SH.plus1: 3000 → 3001 |
| 288 | Wert ±1 | R.wbsLand.SH.plus1: 3000 → 2999 |
| 288 | Wert ×1,1 | R.wbsLand.SH.plus1: 3000 → 3300 |
| 288 | Wert ±1 | R.wbsLand.SH.plus2: 2000 → 2001 |
| 288 | Wert ±1 | R.wbsLand.SH.plus2: 2000 → 1999 |
| 288 | Wert ×1,1 | R.wbsLand.SH.plus2: 2000 → 2200 |
| 288 | Wert ×1,1 | R.wbsLand.SH.hoch: 1.4 → 1.54 |
| 288 | Wert ×1,1 | R.wbsLand.SH.hoch: 1.4 → 1.272727 |
| 289 | Wert ±1 | R.wbsLand.SN.ein: 20520 → 20521 |
| 289 | Wert ±1 | R.wbsLand.SN.ein: 20520 → 20519 |
| 289 | Wert ×1,1 | R.wbsLand.SN.ein: 20520 → 22572 |
| 289 | Wert ±1 | R.wbsLand.SN.zwei: 30780 → 30781 |
| 289 | Wert ±1 | R.wbsLand.SN.zwei: 30780 → 30779 |
| 289 | Wert ×1,1 | R.wbsLand.SN.zwei: 30780 → 33858 |
| 289 | Wert ±1 | R.wbsLand.SN.weitere: 7011 → 7012 |
| 289 | Wert ±1 | R.wbsLand.SN.weitere: 7011 → 7010 |
| 289 | Wert ×1,1 | R.wbsLand.SN.weitere: 7011 → 7712 |
| 289 | Wert ±1 | R.wbsLand.SN.kind: 855 → 856 |
| 289 | Wert ±1 | R.wbsLand.SN.kind: 855 → 854 |
| 289 | Wert ×1,1 | R.wbsLand.SN.kind: 855 → 941 |
| 289 | Wert ±1 | R.wbsLand.SN.hoch: 0 → 1 |
| 290 | Wert ±1 | R.wbsLand.ST.ein: 12000 → 12001 |
| 290 | Wert ±1 | R.wbsLand.ST.ein: 12000 → 11999 |
| 290 | Wert ×1,1 | R.wbsLand.ST.ein: 12000 → 13200 |
| 290 | Wert ±1 | R.wbsLand.ST.zwei: 18000 → 18001 |
| 290 | Wert ±1 | R.wbsLand.ST.zwei: 18000 → 17999 |
| 290 | Wert ×1,1 | R.wbsLand.ST.zwei: 18000 → 19800 |
| 290 | Wert ±1 | R.wbsLand.ST.weitere: 4100 → 4101 |
| 290 | Wert ±1 | R.wbsLand.ST.weitere: 4100 → 4099 |
| 290 | Wert ×1,1 | R.wbsLand.ST.weitere: 4100 → 4510 |
| 290 | Wert ±1 | R.wbsLand.ST.kind: 500 → 501 |
| 290 | Wert ±1 | R.wbsLand.ST.kind: 500 → 499 |
| 290 | Wert ×1,1 | R.wbsLand.ST.kind: 500 → 550 |
| 290 | Wert ×1,1 | R.wbsLand.ST.hoch: 1.2 → 1.32 |
| 290 | Wert ×1,1 | R.wbsLand.ST.hoch: 1.2 → 1.090909 |
| 291 | Wert ±1 | R.wbsLand.TH.ein: 14400 → 14401 |
| 291 | Wert ±1 | R.wbsLand.TH.ein: 14400 → 14399 |
| 291 | Wert ×1,1 | R.wbsLand.TH.ein: 14400 → 15840 |
| 291 | Wert ±1 | R.wbsLand.TH.zwei: 21600 → 21601 |
| 291 | Wert ±1 | R.wbsLand.TH.zwei: 21600 → 21599 |
| 291 | Wert ×1,1 | R.wbsLand.TH.zwei: 21600 → 23760 |
| 291 | Wert ±1 | R.wbsLand.TH.weitere: 5000 → 5001 |
| 291 | Wert ±1 | R.wbsLand.TH.weitere: 5000 → 4999 |
| 291 | Wert ×1,1 | R.wbsLand.TH.weitere: 5000 → 5500 |
| 291 | Wert ±1 | R.wbsLand.TH.kind: 1000 → 1001 |
| 291 | Wert ±1 | R.wbsLand.TH.kind: 1000 → 999 |
| 291 | Wert ×1,1 | R.wbsLand.TH.kind: 1000 → 1100 |
| 291 | Wert ×1,1 | R.wbsLand.TH.hoch: 1.4 → 1.54 |
| 291 | Wert ×1,1 | R.wbsLand.TH.hoch: 1.4 → 1.272727 |
| 296 | Wert ±1 | R.wbsStufen.BE[0][1]: 1 → 2 |
| 296 | Wert ±1 | R.wbsStufen.BE[0][1]: 1 → 0 |
| 296 | Wert ×1,1 | R.wbsStufen.BE[1][1]: 1.8 → 1.98 |
| 296 | Wert ×1,1 | R.wbsStufen.BE[1][1]: 1.8 → 1.636364 |
| 296 | Wert ×1,1 | R.wbsStufen.BE[1][1]: 1.4 → 1.54 |
| 296 | Wert ×1,1 | R.wbsStufen.BE[1][1]: 1.4 → 1.272727 |
| 296 | Wert ×1,1 | R.wbsStufen.BE[2][1]: 2.2 → 2.42 |
| 296 | Wert ×1,1 | R.wbsStufen.BE[2][1]: 2.2 → 2 |
| 296 | Wert ×1,1 | R.wbsStufen.BE[2][1]: 1.4 → 1.54 |
| 296 | Wert ×1,1 | R.wbsStufen.BE[2][1]: 1.4 → 1.272727 |
| 297 | Wert ±1 | R.wbsStufen.HB[0][1]: 1 → 2 |
| 297 | Wert ±1 | R.wbsStufen.HB[0][1]: 1 → 0 |
| 297 | Wert ×1,1 | R.wbsStufen.HB[1][1]: 1.6 → 1.76 |
| 297 | Wert ×1,1 | R.wbsStufen.HB[1][1]: 1.6 → 1.454545 |
| 297 | Wert ×1,1 | R.wbsStufen.HB[1][1]: 1.1 → 1.21 |
| 297 | Wert ×1,1 | R.wbsStufen.HB[1][1]: 1.1 → 1 |
| 298 | Wert ±1 | R.wbsStufen.HH[0][1]: 1 → 2 |
| 298 | Wert ±1 | R.wbsStufen.HH[0][1]: 1 → 0 |
| 298 | Wert ±1 | R.wbsStufen.HH[1][1]: 2 → 3 |
| 298 | Wert ±1 | R.wbsStufen.HH[1][1]: 2 → 1 |
| 298 | Wert ×1,1 | R.wbsStufen.HH[1][1]: 1.6 → 1.76 |
| 298 | Wert ×1,1 | R.wbsStufen.HH[1][1]: 1.6 → 1.454545 |
| 298 | Wert ×1,1 | R.wbsStufen.HH[2][1]: 2.4 → 2.64 |
| 298 | Wert ×1,1 | R.wbsStufen.HH[2][1]: 2.4 → 2.181818 |
| 298 | Wert ×1,1 | R.wbsStufen.HH[2][1]: 1.6 → 1.76 |
| 298 | Wert ×1,1 | R.wbsStufen.HH[2][1]: 1.6 → 1.454545 |
| 299 | Wert ±1 | R.wbsStufen.MV[0][1]: 1 → 2 |
| 299 | Wert ±1 | R.wbsStufen.MV[0][1]: 1 → 0 |
| 299 | Wert ±1 | R.wbsStufen.MV[1][1].ein: 27000 → 27001 |
| 299 | Wert ±1 | R.wbsStufen.MV[1][1].ein: 27000 → 26999 |
| 299 | Wert ×1,1 | R.wbsStufen.MV[1][1].ein: 27000 → 29700 |
| 299 | Wert ±1 | R.wbsStufen.MV[1][1].zwei: 40500 → 40501 |
| 299 | Wert ±1 | R.wbsStufen.MV[1][1].zwei: 40500 → 40499 |
| 299 | Wert ×1,1 | R.wbsStufen.MV[1][1].zwei: 40500 → 44550 |
| 299 | Wert ±1 | R.wbsStufen.MV[1][1].weitere: 9200 → 9201 |
| 299 | Wert ±1 | R.wbsStufen.MV[1][1].weitere: 9200 → 9199 |
| 299 | Wert ×1,1 | R.wbsStufen.MV[1][1].weitere: 9200 → 10120 |
| 299 | Wert ±1 | R.wbsStufen.MV[1][1].kind: 1500 → 1501 |
| 299 | Wert ±1 | R.wbsStufen.MV[1][1].kind: 1500 → 1499 |
| 299 | Wert ×1,1 | R.wbsStufen.MV[1][1].kind: 1500 → 1650 |
| 300 | Wert ±1 | R.wbsStufen.NW[0][1]: 1 → 2 |
| 300 | Wert ±1 | R.wbsStufen.NW[0][1]: 1 → 0 |
| 300 | Wert ×1,1 | R.wbsStufen.NW[1][1]: 1.4 → 1.54 |
| 300 | Wert ×1,1 | R.wbsStufen.NW[1][1]: 1.4 → 1.272727 |
| 301 | Wert ±1 | R.wbsStufen.RP[0][1]: 1 → 2 |
| 301 | Wert ±1 | R.wbsStufen.RP[0][1]: 1 → 0 |
| 301 | Wert ×1,1 | R.wbsStufen.RP[1][1]: 1.6 → 1.76 |
| 301 | Wert ×1,1 | R.wbsStufen.RP[1][1]: 1.6 → 1.454545 |
| 302 | Wert ±1 | R.wbsStufen.SH[0][1]: 1 → 2 |
| 302 | Wert ±1 | R.wbsStufen.SH[0][1]: 1 → 0 |
| 302 | Wert ×1,1 | R.wbsStufen.SH[1][1]: 1.2 → 1.32 |
| 302 | Wert ×1,1 | R.wbsStufen.SH[1][1]: 1.2 → 1.090909 |
| 302 | Wert ×1,1 | R.wbsStufen.SH[2][1]: 1.4 → 1.54 |
| 302 | Wert ×1,1 | R.wbsStufen.SH[2][1]: 1.4 → 1.272727 |
| 303 | Wert ±1 | R.wbsStufen.ST[0][1]: 1 → 2 |
| 303 | Wert ±1 | R.wbsStufen.ST[0][1]: 1 → 0 |
| 303 | Wert ×1,1 | R.wbsStufen.ST[1][1]: 1.2 → 1.32 |
| 303 | Wert ×1,1 | R.wbsStufen.ST[1][1]: 1.2 → 1.090909 |
| 304 | Wert ±1 | R.wbsStufen.TH[0][1]: 1 → 2 |
| 304 | Wert ±1 | R.wbsStufen.TH[0][1]: 1 → 0 |
| 304 | Wert ×1,1 | R.wbsStufen.TH[1][1]: 1.4 → 1.54 |
| 304 | Wert ×1,1 | R.wbsStufen.TH[1][1]: 1.4 → 1.272727 |
| 308 | Wert ±1 | R.wgKindFrei: 100 → 101 |
| 308 | Wert ±1 | R.wgKindFrei: 100 → 99 |
| 310 | Wert ±1 | R.wgWerbung.lohn: 1230 → 1231 |
| 310 | Wert ±1 | R.wgWerbung.lohn: 1230 → 1229 |
| 310 | Wert ±1 | R.wgWerbung.rente: 102 → 103 |
| 310 | Wert ±1 | R.wgWerbung.rente: 102 → 101 |
| 314 | Wert ×1,1 | R.wgAbzug.lohn[0]: 0.1 → 0.11 |
| 314 | Wert ×1,1 | R.wgAbzug.lohn[0]: 0.1 → 0.090909 |
| 314 | Wert ×1,1 | R.wgAbzug.kg[0]: 0.1 → 0.11 |
| 314 | Wert ×1,1 | R.wgAbzug.kg[0]: 0.1 → 0.090909 |
| 314 | Wert ×1,1 | R.wgAbzug.kg[1]: 0.2 → 0.22 |
| 314 | Wert ×1,1 | R.wgAbzug.kg[1]: 0.2 → 0.181818 |
| 314 | Wert ±1 | R.wgAbzug.alg[0]: 0 → 1 |
| 314 | Wert ±1 | R.wgAbzug.alg[1]: 0 → 1 |
| 314 | Wert ±1 | R.wgAbzug.wfbm[0]: 0 → 1 |
| 314 | Wert ×1,1 | R.wgAbzug.wfbm[1]: 0.1 → 0.11 |
| 314 | Wert ×1,1 | R.wgAbzug.wfbm[1]: 0.1 → 0.090909 |
| 314 | Wert ±1 | R.wgAbzug.unt[0]: 0 → 1 |
| 314 | Wert ×1,1 | R.wgAbzug.unt[1]: 0.2 → 0.22 |
| 314 | Wert ×1,1 | R.wgAbzug.unt[1]: 0.2 → 0.181818 |
| 314 | Wert ±1 | R.wgAbzug.ohne[0]: 0 → 1 |
| 314 | Wert ±1 | R.wgAbzug.ohne[1]: 0 → 1 |
| 320 | Wert ±1 | R.wgAbzugAuszahlung.lohn[0]: 0 → 1 |
| 320 | Wert ×1,1 | R.wgAbzugAuszahlung.lohn[1]: 0.12 → 0.132 |
| 320 | Wert ×1,1 | R.wgAbzugAuszahlung.lohn[1]: 0.12 → 0.109091 |
| 320 | Wert ×1,1 | R.wgAbzugAuszahlung.rente[1]: 0.09 → 0.099 |
| 320 | Wert ×1,1 | R.wgAbzugAuszahlung.rente[1]: 0.09 → 0.081818 |
| 320 | Wert ±1 | R.wgAbzugAuszahlung.kg[0]: 0 → 1 |
| 320 | Wert ×1,1 | R.wgAbzugAuszahlung.kg[1]: 0.06 → 0.066 |
| 320 | Wert ×1,1 | R.wgAbzugAuszahlung.kg[1]: 0.06 → 0.054545 |
| 320 | Wert ±1 | R.wgAbzugAuszahlung.alg[0]: 0 → 1 |
| 320 | Wert ±1 | R.wgAbzugAuszahlung.alg[1]: 0 → 1 |
| 320 | Wert ±1 | R.wgAbzugAuszahlung.eg[0]: 0 → 1 |
| 320 | Wert ±1 | R.wgAbzugAuszahlung.eg[1]: 0 → 1 |
| 320 | Wert ±1 | R.wgAbzugAuszahlung.wfbm[0]: 0 → 1 |
| 320 | Wert ×1,1 | R.wgAbzugAuszahlung.wfbm[1]: 0.05 → 0.055 |
| 320 | Wert ×1,1 | R.wgAbzugAuszahlung.wfbm[1]: 0.05 → 0.045455 |
| 320 | Wert ±1 | R.wgAbzugAuszahlung.unt[0]: 0 → 1 |
| 320 | Wert ×1,1 | R.wgAbzugAuszahlung.unt[1]: 0.2 → 0.22 |
| 320 | Wert ×1,1 | R.wgAbzugAuszahlung.unt[1]: 0.2 → 0.181818 |
| 320 | Wert ±1 | R.wgAbzugAuszahlung.ohne[0]: 0 → 1 |
| 320 | Wert ±1 | R.wgAbzugAuszahlung.ohne[1]: 0 → 1 |
| 322 | Wert ±1 | R.grundrente.sockel: 100 → 101 |
| 322 | Wert ±1 | R.grundrente.sockel: 100 → 99 |
| 325 | Wert ±1 | R.vorsorge.sockel: 100 → 101 |
| 325 | Wert ±1 | R.vorsorge.sockel: 100 → 99 |
| 325 | Wert ×1,1 | R.vorsorge.quote: 0.3 → 0.272727 |
| 325 | Wert ×1,1 | R.vorsorge.max: 0.5 → 0.55 |
| 325 | Wert ×1,1 | R.vorsorge.max: 0.5 → 0.454545 |
| 327 | Wert ±1 | R.rag.1956: 10 → 11 |
| 327 | Wert ×1,1 | R.rag.1956: 10 → 11 |
| 327 | Wert ±1 | R.rag.1957: 11 → 12 |
| 327 | Wert ×1,1 | R.rag.1957: 11 → 12 |
| 327 | Wert ±1 | R.rag.1958: 12 → 13 |
| 327 | Wert ×1,1 | R.rag.1958: 12 → 13 |
| 327 | Wert ±1 | R.rag.1959: 14 → 15 |
| 327 | Wert ×1,1 | R.rag.1959: 14 → 15 |
| 327 | Wert ±1 | R.rag.1960: 16 → 17 |
| 327 | Wert ±1 | R.rag.1960: 16 → 15 |
| 327 | Wert ×1,1 | R.rag.1960: 16 → 18 |
| 327 | Wert ±1 | R.rag.1962: 20 → 21 |
| 327 | Wert ±1 | R.rag.1962: 20 → 19 |
| 327 | Wert ×1,1 | R.rag.1962: 20 → 22 |
| 332 | Wert ×1,1 | R.uvg.wk: 102.5 → 112.75 |
| 332 | Wert ×1,1 | R.uvg.wk: 102.5 → 93.181818 |
| 332 | Wert ±1 | R.uvg.azubi: 100 → 101 |
| 332 | Wert ±1 | R.uvg.azubi: 100 → 99 |
| 332 | Wert ×1,1 | R.uvg.azubi: 100 → 110 |
| 332 | Wert ×1,1 | R.uvg.haelfte: 0.5 → 0.55 |
| 332 | Wert ×1,1 | R.uvg.haelfte: 0.5 → 0.454545 |
| 335 | Wert ±1 | R.uzWG.kind: 250 → 251 |
| 335 | Wert ±1 | R.uzWG.ex: 500 → 501 |
| 335 | Wert ±1 | R.uzWG.ex: 500 → 499 |
| 338 | Wert ±1 | R.autoPruefen: 15000 → 15001 |
| 338 | Wert ±1 | R.autoPruefen: 15000 → 14999 |
| 338 | Wert ×1,1 | R.autoPruefen: 15000 → 16500 |
| 361 | Wert ±1 | R.bafoeg.freiAllein: 1690 → 1691 |
| 361 | Wert ±1 | R.bafoeg.freiAllein: 1690 → 1689 |
| 361 | Wert ×1,1 | R.bafoeg.freiAllein: 1690 → 1859 |
| 361 | Wert ±1 | R.bafoeg.freiPaar: 2540 → 2541 |
| 361 | Wert ±1 | R.bafoeg.freiPaar: 2540 → 2539 |
| 361 | Wert ×1,1 | R.bafoeg.freiPaar: 2540 → 2794 |
| 361 | Wert ±1 | R.bafoeg.jeKind: 770 → 771 |
| 361 | Wert ±1 | R.bafoeg.jeKind: 770 → 769 |
| 361 | Wert ×1,1 | R.bafoeg.jeKind: 770 → 847 |
| 361 | Wert ×1,1 | R.bafoeg.anrechFrei: 0.5 → 0.55 |
| 361 | Wert ×1,1 | R.bafoeg.anrechFrei: 0.5 → 0.454545 |
| 361 | Wert ×1,1 | R.bafoeg.anrechFreiKind: 0.05 → 0.055 |
| 361 | Wert ×1,1 | R.bafoeg.anrechFreiKind: 0.05 → 0.045455 |
| 361 | Wert ±1 | R.bafoeg.bedarfMax: 1088 → 1089 |
| 361 | Wert ±1 | R.bafoeg.bedarfMax: 1088 → 1087 |
| 361 | Wert ×1,1 | R.bafoeg.bedarfMax: 1088 → 1197 |
| 361 | Wert ±1 | R.bafoeg.vermBis29: 15000 → 15001 |
| 361 | Wert ±1 | R.bafoeg.vermBis29: 15000 → 14999 |
| 361 | Wert ±1 | R.bafoeg.vermAb30: 45000 → 45001 |
| 361 | Wert ±1 | R.bafoeg.vermAb30: 45000 → 44999 |
| 361 | Wert ×1,1 | R.bafoeg.vermAb30: 45000 → 49500 |
| 361 | Wert ±1 | R.bafoeg.vermJePerson: 2300 → 2301 |
| 361 | Wert ±1 | R.bafoeg.vermJePerson: 2300 → 2299 |
| 361 | Wert ×1,1 | R.bafoeg.vermJePerson: 2300 → 2530 |
| 361 | Wert ±1 | R.bafoeg.kindZuschlag: 160 → 161 |
| 361 | Wert ±1 | R.bafoeg.kindZuschlag: 160 → 159 |
| 361 | Wert ×1,1 | R.bafoeg.kindZuschlag: 160 → 176 |
| 361 | Wert ±1 | R.bafoeg.minZahlung: 10 → 11 |
| 361 | Wert ±1 | R.bafoeg.minZahlung: 10 → 9 |
| 361 | Wert ×1,1 | R.bafoeg.minZahlung: 10 → 11 |
| 362 | Wert ±1 | R.bafoeg.grund: 475 → 476 |
| 362 | Wert ±1 | R.bafoeg.grund: 475 → 474 |
| 362 | Wert ±1 | R.bafoeg.wohnEltern: 59 → 60 |
| 362 | Wert ±1 | R.bafoeg.wohnEltern: 59 → 58 |
| 362 | Wert ×1,1 | R.bafoeg.wohnEltern: 59 → 65 |
| 362 | Wert ±1 | R.bafoeg.wohnAus: 380 → 381 |
| 362 | Wert ±1 | R.bafoeg.wohnAus: 380 → 379 |
| 362 | Wert ±1 | R.bafoeg.kvStud: 137 → 138 |
| 362 | Wert ±1 | R.bafoeg.kvStud: 137 → 136 |
| 362 | Wert ±1 | R.bafoeg.kvAb30: 233 → 234 |
| 362 | Wert ±1 | R.bafoeg.kvAb30: 233 → 232 |
| 362 | Wert ×1,1 | R.bafoeg.kvAb30: 233 → 256 |
| 362 | Wert ±1 | R.bafoeg.wkJahr: 1230 → 1231 |
| 362 | Wert ±1 | R.bafoeg.wkJahr: 1230 → 1229 |
| 362 | Wert ×1,1 | R.bafoeg.wkJahr: 1230 → 1353 |
| 362 | Wert ×1,1 | R.bafoeg.pausch: 0.223 → 0.2453 |
| 362 | Wert ×1,1 | R.bafoeg.pausch: 0.223 → 0.202727 |
| 362 | Wert ±1 | R.bafoeg.pauschMaxJahr: 17200 → 17201 |
| 362 | Wert ±1 | R.bafoeg.pauschMaxJahr: 17200 → 17199 |
| 362 | Wert ×1,1 | R.bafoeg.pauschMaxJahr: 17200 → 18920 |
| 362 | Wert ±1 | R.bafoeg.freiEigen: 389 → 390 |
| 362 | Wert ±1 | R.bafoeg.freiEigen: 389 → 388 |
| 362 | Wert ×1,1 | R.bafoeg.freiEigen: 389 → 428 |
| 362 | Wert ±1 | R.bafoeg.freiEigenPartner: 850 → 851 |
| 362 | Wert ±1 | R.bafoeg.freiEigenPartner: 850 → 849 |
| 362 | Wert ×1,1 | R.bafoeg.freiEigenPartner: 850 → 935 |
| 375 | Wert ±1 | R.pflegeUnterst.wohngruppe: 224 → 225 |
| 375 | Wert ±1 | R.pflegeUnterst.wohngruppe: 224 → 223 |
| 375 | Wert ×1,1 | R.pflegeUnterst.wohngruppe: 224 → 246 |
| 380 | Wert ±1 | R.beh.grundfreibetrag: 12348 → 12349 |
| 380 | Wert ±1 | R.beh.grundfreibetrag: 12348 → 12347 |
| 380 | Wert ×1,1 | R.beh.grundfreibetrag: 12348 → 13583 |
| 381 | Wert ×1,1 | R.beh.blind.kuerzBlind: 159.62 → 175.582 |
| 381 | Wert ×1,1 | R.beh.blind.kuerzBlind: 159.62 → 145.109091 |
| 381 | Wert ×1,1 | R.beh.blind.kuerzHoch: 159.62 → 175.582 |
| 381 | Wert ×1,1 | R.beh.blind.kuerzHoch: 159.62 → 145.109091 |
| 382 | Wert ±1 | R.beh.verbrauch: 42 → 43 |
| 382 | Wert ±1 | R.beh.verbrauch: 42 → 41 |
| 382 | Wert ×1,1 | R.beh.verbrauch: 42 → 46 |
| 382 | Wert ±1 | R.beh.wohnumfeld: 4180 → 4181 |
| 382 | Wert ±1 | R.beh.wohnumfeld: 4180 → 4179 |
| 382 | Wert ×1,1 | R.beh.wohnumfeld: 4180 → 4598 |
| 383 | Wert ±1 | R.beh.budgetProzent: 75 → 76 |
| 383 | Wert ±1 | R.beh.budgetProzent: 75 → 74 |
| 383 | Wert ×1,1 | R.beh.budgetProzent: 75 → 83 |
| 383 | Wert ±1 | R.beh.zusatzurlaub: 5 → 6 |
| 383 | Wert ±1 | R.beh.zusatzurlaub: 5 → 4 |
| 387 | Wert ±1 | R.wbs.ein: 17500 → 17501 |
| 387 | Wert ±1 | R.wbs.ein: 17500 → 17499 |
| 387 | Wert ×1,1 | R.wbs.ein: 17500 → 19250 |
| 387 | Wert ±1 | R.wbs.zwei: 27500 → 27501 |
| 387 | Wert ×1,1 | R.wbs.zwei: 27500 → 30250 |
| 387 | Wert ±1 | R.wbs.weitere: 5000 → 5001 |
| 387 | Wert ±1 | R.wbs.weitere: 5000 → 4999 |
| 387 | Wert ×1,1 | R.wbs.weitere: 5000 → 5500 |
| 387 | Wert ±1 | R.wbs.kind: 1300 → 1301 |
| 387 | Wert ×1,1 | R.wbs.kind: 1300 → 1430 |
| 387 | Wert ±1 | R.wbs.maxEin: 28300 → 28301 |
| 387 | Wert ±1 | R.wbs.maxEin: 28300 → 28299 |
| 387 | Wert ±1 | R.wbs.maxZwei: 43200 → 43201 |
| 387 | Wert ±1 | R.wbs.maxZwei: 43200 → 43199 |
| 387 | Wert ×1,1 | R.wbs.maxZwei: 43200 → 47520 |
| 387 | Wert ±1 | R.wbs.maxWeitere: 10700 → 10701 |
| 387 | Wert ±1 | R.wbs.maxWeitere: 10700 → 10699 |
| 387 | Wert ×1,1 | R.wbs.maxWeitere: 10700 → 11770 |
| 387 | Wert ±1 | R.wbs.maxKind: 3200 → 3201 |
| 387 | Wert ±1 | R.wbs.maxKind: 3200 → 3199 |
| 387 | Wert ×1,1 | R.wbs.maxKind: 3200 → 3520 |
| 390 | Wert ±1 | R.wbs.schwerbFreiHoch: 4500 → 4501 |
| 390 | Wert ±1 | R.wbs.schwerbFreiHoch: 4500 → 4499 |
| 390 | Wert ×1,1 | R.wbs.schwerbFreiHoch: 4500 → 4950 |
| 390 | Wert ±1 | R.wbs.schwerbFreiPflege: 2100 → 2101 |
| 390 | Wert ±1 | R.wbs.schwerbFreiPflege: 2100 → 2099 |
| 390 | Wert ×1,1 | R.wbs.schwerbFreiPflege: 2100 → 2310 |
| 398 | Wert ±1 | R.wbs.byFreiGdb: 4000 → 4001 |
| 398 | Wert ±1 | R.wbs.byFreiGdb: 4000 → 3999 |
| 398 | Wert ×1,1 | R.wbs.byFreiGdb: 4000 → 4400 |
| 398 | Wert ±1 | R.wbs.byUntPerson: 4000 → 4001 |
| 398 | Wert ±1 | R.wbs.byUntPerson: 4000 → 3999 |
| 398 | Wert ×1,1 | R.wbs.byUntPerson: 4000 → 4400 |
| 398 | Wert ±1 | R.wbs.byUntEx: 6000 → 6001 |
| 398 | Wert ±1 | R.wbs.byUntEx: 6000 → 5999 |
| 398 | Wert ×1,1 | R.wbs.byUntEx: 6000 → 6600 |
| 435 | Vergleich | wgHoechst: >= → > in „let st = (Array.isArray(o.stufen) ? o.stufen : []).map(Number).filter((x) => Number.isInteger(x) && x >= 1 && “ |
| 435 | Vergleich | wgHoechst: <= → < in „let st = (Array.isArray(o.stufen) ? o.stufen : []).map(Number).filter((x) => Number.isInteger(x) && x >= 1 && “ |
| 438 | Vergleich | wgHoechst: <= → < in „const klima = n <= 5 ? KLIMA[n - 1] : KLIMA[4] + (n - 5) * KLIMA_WEITER;“ |
| 439 | Vergleich | wgHoechst: > → >= in „const warm = Number(o.warm) > 0 ? Number(o.warm) : 0;“ |
| 440 | Vergleich | wgHoechst: > → >= in „const heiz = Number(o.heiz) > 0 && Number(o.heiz) < warm ? Number(o.heiz) : 0; // wie derive(): nur gültig, we“ |
| 440 | Vergleich | wgHoechst: < → <= in „const heiz = Number(o.heiz) > 0 && Number(o.heiz) < warm ? Number(o.heiz) : 0; // wie derive(): nur gültig, we“ |
| 443 | Vergleich | wgHoechst: > → >= in „let vergleich = kalt > bis ? 'drueber' : kalt <= von ? 'drunter' : 'moeglich';“ |
| 443 | Vergleich | wgHoechst: <= → < in „let vergleich = kalt > bis ? 'drueber' : kalt <= von ? 'drunter' : 'moeglich';“ |
| 444 | Vergleich | wgHoechst: <= → < in „if (sv === sb && geschaetzt && Math.abs(kalt - von) <= 0.1 * von) vergleich = 'nah'; // ±10 % um die Grenze (G“ |
| 478 | Vergleich | wgUeber12: > → >= in „return k > 0 && wg > 0 ? Math.min(wg + WG_MEHR_UEBER12 * k, M) : wg;“ |
| 478 | Vergleich | wgUeber12: > → >= in „return k > 0 && wg > 0 ? Math.min(wg + WG_MEHR_UEBER12 * k, M) : wg;“ |
| 486 | Vergleich | wgMiete: > → >= in „if (!(warm > 0)) return cap + heiz;“ |
| 487 | Vergleich | wgMiete: < → <= in „const kalt = Math.max(0, warm - (heizIst > 0 && heizIst < warm ? heizIst : heiz));“ |
| 496 | Vergleich | ?: <= → < in „for (let st = 1; st <= 7; st++) { WG[st] = []; for (let n = 1; n <= 12; n++) WG[st].push(limits(st, n)); }“ |
| 496 | Vergleich | ?: <= → < in „for (let st = 1; st <= 7; st++) { WG[st] = []; for (let n = 1; n <= 12; n++) WG[st].push(limits(st, n)); }“ |
| 527 | Vergleich | sv27: >= → > in „const sv27 = (heute) => heute >= 2027 && R.svrg2027.verkuendet === true;“ |
| 529 | Vergleich | est27: >= → > in „const est27 = (heute) => Number(heute) >= 2027 && R.estr2027.verkuendet === true;“ |
| 540 | Vergleich | lohnParam: >= → > in „const L = R.lohn, j27 = heute >= 2027, s27 = sv27(heute);“ |
| 547 | Vergleich | tarif: < → <= in „if (X < P.gfb + 1) st = 0;“ |
| 548 | Vergleich | tarif: < → <= in „else if (X < P.z2) { const y = ab6((X - P.gfb) / 10000); st = ab0((y * P.a2 + 1400) * y); }“ |
| 549 | Vergleich | tarif: < → <= in „else if (X < P.z3) { const y = ab6((X - (P.z2 - 1)) / 10000); st = ab0((y * P.a3 + 2397) * y + P.c3); }“ |
| 550 | Vergleich | tarif: < → <= in „else if (X < P.z4) st = ab0(X * 0.42 - P.c4);“ |
| 560 | Vergleich | st56: > → >= in „if (ZZX > P.w2) {“ |
| 562 | Vergleich | st56: > → >= in „if (ZZX > P.w3) { st = ab0(st + (P.w3 - P.w2) * 0.42); st = ab0(st + (ZZX - P.w3) * 0.45); }“ |
| 567 | Vergleich | st56: > → >= in „if (ZZX > P.w1) { const vergl = st; const hoch = ab0(up(P.w1) + (ZZX - P.w1) * 0.42); st = Math.min(hoch, verg“ |
| 589 | Vergleich | lohnsteuerMonat: < → <= in „if (stkl < 6 && ZRE4J > 0) anp = ZRE4J < 1230 ? auf0(ZRE4J) : 1230;“ |
| 589 | Vergleich | lohnsteuerMonat: > → >= in „if (stkl < 6 && ZRE4J > 0) anp = ZRE4J < 1230 ? auf0(ZRE4J) : 1230;“ |
| 589 | Vergleich | lohnsteuerMonat: < → <= in „if (stkl < 6 && ZRE4J > 0) anp = ZRE4J < 1230 ? auf0(ZRE4J) : 1230;“ |
| 590 | Vergleich | lohnsteuerMonat: < → <= in „const sap = stkl < 6 ? 36 : 0, efa = stkl === 2 ? 4260 : 0, kztab = stkl === 3 ? 2 : 1;“ |
| 594 | Vergleich | jahresSteuer: < → <= in „if (zve < 1) zve = 0;“ |
| 596 | Vergleich | jahresSteuer: < → <= in „return stkl < 5 ? tarif(X, P) * kztab : st56(X, P);“ |
| 606 | Vergleich | lohnsteuerMonat: > → >= in „if (jbmg > frei) {“ |
| 622 | Vergleich | svMonat: <= → < in „const be = brutto <= P.uebergang && !o.ohneUebergang ? P.uebergang / (P.uebergang - P.minijob) * (brutto - P.m“ |
| 632 | Vergleich | nettoLohn: <= → < in „const t = brutto <= P.minijob ? { lst: 0, soli: 0, kist: 0 } : lohnsteuerMonat(brutto, o);“ |
| 650 | Vergleich | bruttoAusNettoRente: > → >= in „o = Object.assign({}, o, { kinderlos: !((o && o.kinder) > 0) });“ |
| 652 | Vergleich | bruttoAusNettoRente: < → <= in „for (let i = 0; i < 40 && hi - lo > 0.5; i++) { const m = (lo + hi) / 2; if (nettoRente(m, o) < netto) lo = m;“ |
| 652 | Vergleich | bruttoAusNettoRente: > → >= in „for (let i = 0; i < 40 && hi - lo > 0.5; i++) { const m = (lo + hi) / 2; if (nettoRente(m, o) < netto) lo = m;“ |
| 652 | Vergleich | bruttoAusNettoRente: < → <= in „for (let i = 0; i < 40 && hi - lo > 0.5; i++) { const m = (lo + hi) / 2; if (nettoRente(m, o) < netto) lo = m;“ |
| 660 | Vergleich | bruttoAusNetto: <= → < in „if (netto <= P.minijob) return netto;“ |
| 662 | Vergleich | bruttoAusNetto: < → <= in „for (let i = 0; i < 40 && hi - lo > 0.5; i++) { const m = (lo + hi) / 2; if (nettoLohn(m, o).netto < netto) lo“ |
| 662 | Vergleich | bruttoAusNetto: > → >= in „for (let i = 0; i < 40 && hi - lo > 0.5; i++) { const m = (lo + hi) / 2; if (nettoLohn(m, o).netto < netto) lo“ |
| 662 | Vergleich | bruttoAusNetto: < → <= in „for (let i = 0; i < 40 && hi - lo > 0.5; i++) { const m = (lo + hi) / 2; if (nettoLohn(m, o).netto < netto) lo“ |
| 672 | Vergleich | lohnAnnahmen: > → >= in „const stkl = h.adults === 2 ? (h.zweiVerdiener ? 4 : (wer === 2 ? 5 : 3)) : kinder > 0 && !h.hhAndere ? 2 : 1;“ |
| 681 | Vergleich | schaetzNetto: > → >= in „const zwei = adults === 2 && teile.every((x) => x[0] === 'lohn' && x[1] > 0);“ |
| 687 | Vergleich | schaetzNetto: >= → > in „const st = [1, 2, 3, 4, 5, 6].indexOf(Number(inp['stkl' + (i + 1)])) >= 0 ? Number(inp['stkl' + (i + 1)]) : o.“ |
| 802 | Vergleich | egFrei: > → >= in „if (!(b > 0)) return { sgbLo: 0, sgbHi: 0, wgLo: 0, wgHi: 0 };“ |
| 805 | Vergleich | egFrei: < → <= in „const plusSicher = art ? art === 'plus' : b < egOhneArbeit, basisSicher = art ? art === 'basis' : b > egPlusMa“ |
| 809 | Vergleich | ohneVor: <= → < in „const ohneVor = (plus) => b <= (plus ? thrBasis / 2 : thrBasis);“ |
| 870 | Vergleich | derive: < → <= in „const unterhaltDirekt = adults === 1 && kids > 0 && !blank(inp.unterhalt) && unterhalt < uvgHoch;“ |
| 879 | Vergleich | uvgFormel: > → >= in „const mitte12 = !!inp.kinder12 && kids14 === 0 && mitte > 0 ? 1 : 0;“ |
| 882 | Vergleich | derive: < → <= in „const ab12raus = kinder12 && bruttoEigen < R.uvg.min12;“ |
| 886 | Vergleich | derive: > → >= in „if (uvgGrund && !inp.unterhaltFehlt && unterhalt > 0) {“ |
| 892 | Vergleich | derive: > → >= in „} else if (uvgGrund && adults === 2 && (uvgPartner === '' \|\| (uvgPartner === 'eltern' && kids > 1))) {“ |
| 901 | Vergleich | derive: >= → > in „if (kidsU6 >= 1 \|\| (unter16 >= 2 && unter16 <= 3)) p = Math.max(p, R.mehr.ae36);“ |
| 906 | Vergleich | derive: >= → > in „if (kidsU6 === 0 && (kids - kids14 >= 1 \|\| kids >= 2) && p < R.mehr.ae36) mehrAEhoch = Math.min(R.mehr.ae36, R“ |
| 921 | Vergleich | derive: >= → > in „if (jahr >= 1900 && jahr <= 2010) {“ |
| 921 | Vergleich | derive: <= → < in „if (jahr >= 1900 && jahr <= 2010) {“ |
| 922 | Vergleich | derive: < → <= in „const ragJahre = jahr < 1947 ? 65 : jahr >= 1964 ? 67 : 65 + R.rag[jahr] / 12;“ |
| 924 | Vergleich | derive: <= → < in „alter = jahr + 1 + ragJahre <= heute;“ |
| 925 | Vergleich | derive: <= → < in „alterGrenz = !alter && jahr + ragJahre <= heute;“ |
| 927 | Vergleich | gr: < → <= in „const gr = (a) => (a < 30 ? '<30' : a < 40 ? '30-39' : a < 50 ? '40-49' : '50+'); // vollendete Lebensjahre“ |
| 974 | Vergleich | derive: > → >= in „mieteGegeben: !blank(inp.miete) && num(inp.miete) > 0,“ |
| 976 | Vergleich | derive: < → <= in „heizkosten: num(inp.heizkosten) > 0 && num(inp.heizkosten) < num(inp.miete) ? num(inp.heizkosten) : 0,“ |
| 980 | Vergleich | derive: >= → > in „minijob: heute >= 2027 ? R.minijob2027 : R.minijob, heute,“ |
| 981 | Vergleich | derive: >= → > in „lohnVorher: num(inp.lohnVorher), alterJahre: jahr >= 1900 && jahr <= 2010 ? heute - jahr - 0.5 : 0,“ |
| 981 | Vergleich | derive: <= → < in „lohnVorher: num(inp.lohnVorher), alterJahre: jahr >= 1900 && jahr <= 2010 ? heute - jahr - 0.5 : 0,“ |
| 1005 | Vergleich | derive: >= → > in „ausbildung: ['kind', 'kindBetrieb', 'ich'].indexOf(inp.ausbildung) >= 0 ? inp.ausbildung : '',“ |
| 1010 | Vergleich | derive: >= → > in „azubi2b: inp.ausbildung === 'ich' ? (jahr >= 1900 && jahr <= 2010 ? (heute - jahr - 0.5 < 25 ? 'ja' : '') : (g“ |
| 1010 | Vergleich | derive: <= → < in „azubi2b: inp.ausbildung === 'ich' ? (jahr >= 1900 && jahr <= 2010 ? (heute - jahr - 0.5 < 25 ? 'ja' : '') : (g“ |
| 1010 | Vergleich | derive: < → <= in „azubi2b: inp.ausbildung === 'ich' ? (jahr >= 1900 && jahr <= 2010 ? (heute - jahr - 0.5 < 25 ? 'ja' : '') : (g“ |
| 1015 | Vergleich | derive: >= → > in „bhPerson: ['minder', 'erwVor25', 'erwNach25'].indexOf(inp.bhPerson) >= 0 ? inp.bhPerson : '',“ |
| 1030 | Vergleich | derive: >= → > in „emDauer: ['ja', 'nein', 'weiss'].indexOf(inp.emDauer) >= 0 ? inp.emDauer : '',“ |
| 1031 | Vergleich | derive: >= → > in „paarAlter: adults === 2 && ['ja', 'nein', 'weiss'].indexOf(inp.paarAlter) >= 0 ? inp.paarAlter : '',“ |
| 1056 | Vergleich | sgb2Freibetrag2b: > → >= in „if (b > 520) f += 0.3 * (Math.min(b, 1000) - 520);“ |
| 1079 | Vergleich | unterhaltAnrechenbar: >= → > in „const pauschaleSchon = (h.vPausch \|\| 0) > 0 \|\| (h.erwerb && h.brutto - (h.brutto2 \|\| 0) >= R.versPauschale);“ |
| 1106 | Vergleich | kindFreiSGB2: <= → < in „if (ke <= h.minijob) return h.minijob;“ |
| 1134 | Vergleich | regelBhPerson: > → >= in „if (h.bhPerson === 'erwVor25' && h.young > 0) return R.regelbedarf.jungErwachsener;“ |
| 1165 | Vergleich | anteilig: > → >= in „const anteilig = () => pers.map((x) => (sumB > 0 ? h.netto * x[1] / sumB : h.netto / pers.length));“ |
| 1167 | Vergleich | nettosJe: < → <= in „if (pers.length !== 2 \|\| iL < 0 \|\| LOHNART[pers[1 - iL][0]] \|\| !(pers[1 - iL][1] > 0)) return anteilig();“ |
| 1184 | Vergleich | vPauschAndere: > → >= in „if (!(anders > 0) \|\| !(nichtArbeit > 0)) return a;“ |
| 1184 | Vergleich | vPauschAndere: > → >= in „if (!(anders > 0) \|\| !(nichtArbeit > 0)) return a;“ |
| 1204 | Vergleich | vermBald: > → >= in „const vermBald = (verm, grenze) => (verm > grenze && verm <= grenze * 1.1 ? [['verm.bald', { g: eur(grenze) }]“ |
| 1204 | Vergleich | vermBald: <= → < in „const vermBald = (verm, grenze) => (verm > grenze && verm <= grenze * 1.1 ? [['verm.bald', { g: eur(grenze) }]“ |
| 1208 | Vergleich | euAusschluss: > → >= in „const euAusschluss = (h) => h.eu && !h.euJahre5 && !h.euArbeit && !h.selbst && !(h.erwerb && h.brutto > 0);“ |
| 1244 | Vergleich | bafoegAlter: < → <= in „const bafoegAlter = (h) => (h.alterJahre ? h.alterJahre < 45 : (h.gruppe === '' \|\| h.gruppe === '<30' \|\| h.gru“ |
| 1265 | Vergleich | kindergeld: > → >= in „const bay = (!h.land \|\| h.land === 'BY') && h.kidsU6 > (h.babyDa \|\| 0) && h.heute < 2028;“ |
| 1265 | Vergleich | kindergeld: < → <= in „const bay = (!h.land \|\| h.land === 'BY') && h.kidsU6 > (h.babyDa \|\| 0) && h.heute < 2028;“ |
| 1278 | Vergleich | lerzg: > → >= in „if (!(h.kidsU6 > 0) \|\| h.land !== 'SN') return [];“ |
| 1347 | Vergleich | wgEinkommen: > → >= in „const wA = sumB > 0 ? yA / sumB : 0.9, wB = sumB > 0 ? yB / sumB : 0.7;“ |
| 1347 | Vergleich | wgEinkommen: > → >= in „const wA = sumB > 0 ? yA / sumB : 0.9, wB = sumB > 0 ? yB / sumB : 0.7;“ |
| 1354 | Vergleich | wgEinkommen: >= → > in „if (gdbNum(h) === 100 \|\| (gdbNum(h) >= 50 && h.pflegegrad > 0)) freib += R.wohngeld.freibetragBehinderungMonat“ |
| 1354 | Vergleich | wgEinkommen: > → >= in „if (gdbNum(h) === 100 \|\| (gdbNum(h) >= 50 && h.pflegegrad > 0)) freib += R.wohngeld.freibetragBehinderungMonat“ |
| 1378 | Vergleich | wgEinkommen: > → >= in „const kindAbzugPess = (h.kindEink \|\| 0) > h.minijob ? R.wgKindFrei : kindAbzug;“ |
| 1393 | Vergleich | wgVorsichtig: > → >= in „if (h.ausreise \|\| h.asylBezug \|\| h.bezug.grundsicherungsgeld \|\| h.bezug.sozialamt \|\| h.wohnform \|\| !(h.miete >“ |
| 1394 | Vergleich | wgVorsichtig: > → >= in „if (h.vermoegen > R.wohngeld.vermoegenErste + R.wohngeld.vermoegenJeWeitere * (h.persons - 1)) return 0;“ |
| 1398 | Vergleich | wgVorsichtig: >= → > in „return w >= WG_SICHER_ROH ? wgUeber12(h.persons, w, M) : 0;“ |
| 1415 | Vergleich | wohngeld0: <= → < in „if (h.miete <= 0) return mk(id, 'nein', 'vorausFehlt', [['wohngeld.keineMiete']]);“ |
| 1424 | Vergleich | wohngeld0: > → >= in „if (yOpt > yMaxHi) return mk(id, 'nein', 'einkoHoch', [['wohngeld.hoch'], grenze].concat(unb));“ |
| 1426 | Vergleich | wohngeld0: <= → < in „let level = yPess <= yMaxJa ? 'ja' : 'vielleicht';“ |
| 1434 | Vergleich | roh: >= → > in „const roh = (y) => { const w = wgBetrag(h.persons, M, y); return w >= WG_SICHER_ROH ? wgUeber12(h.persons, w, “ |
| 1436 | Vergleich | wohngeld0: < → <= in „if (b >= 10) sch = a >= 10 && a < b ? ['schaetz.spanne', { a: eur(a), b: eur(b) }] : a >= 10 ? ['schaetz.eins'“ |
| 1436 | Vergleich | wohngeld0: >= → > in „if (b >= 10) sch = a >= 10 && a < b ? ['schaetz.spanne', { a: eur(a), b: eur(b) }] : a >= 10 ? ['schaetz.eins'“ |
| 1445 | Vergleich | wohngeld0: > → >= in „if (h.miete > 0 && mittel < mindest) {“ |
| 1445 | Vergleich | wohngeld0: < → <= in „if (h.miete > 0 && mittel < mindest) {“ |
| 1455 | Vergleich | wohngeld0: > → >= in „tx = [[h.vermoegen > schonGS ? 'wohngeld.zuNiedrigVerm' : 'wohngeld.zuNiedrig'], grenze].concat(sch ? [sch] : “ |
| 1470 | Vergleich | altersrenteMoeglich: > → >= in „if (!(h.pers \|\| []).some((x) => x[0] === 'rente' && x[1] > 0)) return false;“ |
| 1471 | Vergleich | altersrenteMoeglich: >= → > in „if (h.alterJahre) return h.alterJahre >= 60;“ |
| 1523 | Vergleich | kizRechnung: > → >= in „const mitUnt = (h.pers \|\| []).some((x) => x[0] === 'unt' && x[1] > 0) ? h.unterhalt \|\| 0 : 0;“ |
| 1525 | Vergleich | kizRechnung: > → >= in „if (vermUeber > 0 && minBrutto < minEink) return vermNein();“ |
| 1525 | Vergleich | kizRechnung: < → <= in „if (vermUeber > 0 && minBrutto < minEink) return vermNein();“ |
| 1526 | Vergleich | kizRechnung: < → <= in „if (minBrutto < minEink && h.selbst) return mk(id, 'vielleicht', 'vielleicht', [['kiz.minEinkSelbst', { min: e“ |
| 1530 | Vergleich | kizRechnung: > → >= in „if (!(r.est > vermUeber)) return vermNein();“ |
| 1541 | Vergleich | kizRechnung0: > → >= in „const rentnerAllein = h.adults === 1 && h.alter && pe.length > 0 && pe.every((x) => x[0] === 'rente');“ |
| 1559 | Vergleich | kizRechnung0: > → >= in „const keEins = (h.kids14 \|\| 0) + (h.young \|\| 0) === 1 && (h.kindEink \|\| 0) > h.minijob“ |
| 1585 | Vergleich | kizRechnung0: > → >= in „if (kz > 0 && estMit(bemHoch, kzKnapp + keAnr) > 0) return mk(id, 'vielleicht', 'vielleicht', [['kiz.knappKind“ |
| 1585 | Vergleich | kizRechnung0: > → >= in „if (kz > 0 && estMit(bemHoch, kzKnapp + keAnr) > 0) return mk(id, 'vielleicht', 'vielleicht', [['kiz.knappKind“ |
| 1590 | Vergleich | kizRechnung0: > → >= in „if (ke > h.minijob) {“ |
| 1593 | Vergleich | kizRechnung0: > → >= in „if (estMit(bemHoch, kzKnapp + Math.max(0, ke - nErw * (h.minijob + frei))) > 0) return mk(id, 'vielleicht', 'v“ |
| 1596 | Vergleich | kizRechnung0: > → >= in „if (kz > 0 && estMit(bemHoch, keAnr) > 0) return mk(id, 'nein', 'einkoHoch', [['kiz.zuHoch'], ['kiz.kindEinkNe“ |
| 1596 | Vergleich | kizRechnung0: > → >= in „if (kz > 0 && estMit(bemHoch, keAnr) > 0) return mk(id, 'nein', 'einkoHoch', [['kiz.zuHoch'], ['kiz.kindEinkNe“ |
| 1607 | Vergleich | kizRechnung0: < → <= in „if (mitKiz + wgVorsichtig(h) + erweitert < gesamtBedarf) return mkE('vielleicht', 'einkoNiedrig', [['kiz.zuNie“ |
| 1610 | Vergleich | kizRechnung0: > → >= in „const sch = hi > lo ? ['schaetz.spanne', { a: eur(lo), b: eur(hi) }] : ['schaetz.eins', { a: eur(lo) }];“ |
| 1611 | Vergleich | kizRechnung0: < → <= in „if (mitKiz < gesamtBedarf) return mkE('vielleicht', 'vielleicht', [['kiz.mitWg', { max: eur(R.kiz.max) }], sch“ |
| 1616 | Vergleich | kizRechnung0: >= → > in „if (est >= R.kiz.ampelGruenAb && estU >= R.kiz.ampelGruenAb) return mkE('ja', 'ja', [['kiz.ja', { max: eur(R.k“ |
| 1616 | Vergleich | kizRechnung0: >= → > in „if (est >= R.kiz.ampelGruenAb && estU >= R.kiz.ampelGruenAb) return mkE('ja', 'ja', [['kiz.ja', { max: eur(R.k“ |
| 1684 | Vergleich | ggeldRechnung: > → >= in „const nurRente = (h.pers \|\| []).length > 0 && h.pers.every((x) => x[0] === 'rente' \|\| !(x[1] > 0)) && h.art1 =“ |
| 1684 | Vergleich | ggeldRechnung: > → >= in „const nurRente = (h.pers \|\| []).length > 0 && h.pers.every((x) => x[0] === 'rente' \|\| !(x[1] > 0)) && h.art1 =“ |
| 1706 | Vergleich | ggeldRechnung: > → >= in „if (h.adults === 2 \|\| h.children > 0) return mk(id, 'vielleicht', 'vielleicht', [['ggeld.ausbildungFamilie'], “ |
| 1729 | Vergleich | ggeldRechnung: < → <= in „const u25 = eltern && h.adults === 1 && h.children === 0 && h.alterJahre && h.alterJahre < 25;“ |
| 1736 | Vergleich | ggeldRechnung: < → <= in „const u25Ausn = eltern && h.adults === 1 && h.alterJahre && h.alterJahre < 25 && (h.schwanger \|\| h.baby === 'b“ |
| 1736 | Vergleich | ggeldRechnung: > → >= in „const u25Ausn = eltern && h.adults === 1 && h.alterJahre && h.alterJahre < 25 && (h.schwanger \|\| h.baby === 'b“ |
| 1749 | Vergleich | ggeldRechnung: > → >= in „if (h.ausbildung === 'kind' && h.young > 0) r = hm(r, 'ggeld.kindStudium');“ |
| 1750 | Vergleich | ggeldRechnung: > → >= in „if (h.eu && !h.euJahre5 && h.euArbeit && !h.selbst && !(h.erwerb && h.brutto > 0)) {“ |
| 1755 | Vergleich | ggeldRechnung: > → >= in „if ((h.kids > 0 \|\| h.young > 0) && (r.level === 'ja' \|\| r.level === 'vielleicht')) r = mk(r.id, r.level, r.hl,“ |
| 1755 | Vergleich | ggeldRechnung: > → >= in „if ((h.kids > 0 \|\| h.young > 0) && (r.level === 'ja' \|\| r.level === 'vielleicht')) r = mk(r.id, r.level, r.hl,“ |
| 1777 | Vergleich | kindOhneKiz: > → >= in „const kindOhneKiz = (h) => sozialamtKind(h) \|\| (kindNurEM(h) && h.bhPerson === 'erwVor25' && h.young > 0);“ |
| 1796 | Vergleich | ggeldRechnung0: > → >= in „h.kids > 0 && h.land && h.land !== 'BY' ? [['ggeld.schulbuch']] : [], h.miete > 0 ? [['kdu.angemessen']] : [])“ |
| 1796 | Vergleich | ggeldRechnung0: > → >= in „h.kids > 0 && h.land && h.land !== 'BY' ? [['ggeld.schulbuch']] : [], h.miete > 0 ? [['kdu.angemessen']] : [])“ |
| 1801 | Vergleich | ggeldRechnung0: > → >= in „const pufferUnt = h.children > 1 ? Math.max(0, unterhaltAnrechenbar(h, false, freiLo) - unterhaltAnrechenbarMi“ |
| 1809 | Vergleich | kindDecktMit: > → >= in „const kindDecktMit = (frei) => h.children > 0 && (h.kindZahl \|\| 0) + Math.max(0, (h.kindEink \|\| 0) - frei) >= “ |
| 1809 | Vergleich | kindDecktMit: >= → > in „const kindDecktMit = (frei) => h.children > 0 && (h.kindZahl \|\| 0) + Math.max(0, (h.kindEink \|\| 0) - frei) >= “ |
| 1812 | Vergleich | ggeldRechnung0: > → >= in „const sofortTx = sofort > 0 ? [['ggeld.sofort', { sz: eur(R.sofortzuschlag) }]] : [];“ |
| 1814 | Vergleich | ggeldRechnung0: >= → > in „if (luecke >= R.grundsicherung.sicherAb) r = mk(id, 'ja', 'ja', bedarfTx('ja', bedarf).concat([bHi > bLo ? ['s“ |
| 1814 | Vergleich | ggeldRechnung0: > → >= in „if (luecke >= R.grundsicherung.sicherAb) r = mk(id, 'ja', 'ja', bedarfTx('ja', bedarf).concat([bHi > bLo ? ['s“ |
| 1815 | Vergleich | ggeldRechnung0: > → >= in „else if (luecke > -(R.grundsicherung.knappPuffer + mb.offen + (h.mehrAEhoch \|\| 0) - (h.mehrAE \|\| 0) + (h.egFre“ |
| 1856 | Vergleich | wegeLage: <= → < in „if (rente) return Object.defineProperty(r, 'lage', { value: d <= -P ? 'bUeblich' : 'wahl', configurable: true “ |
| 1858 | Vergleich | wegeLage: >= → > in „if (d >= P) lage = 'aVor';“ |
| 1859 | Vergleich | wegeLage: > → >= in „else if (d > -P) lage = 'unklar';“ |
| 1861 | Vergleich | wegeLage: > → >= in „else if (a.kzReicht && h.children > 0 && -d <= R.kiz.erweitert + P && haushaltsFreibetrag(h) >= R.kiz.erweiter“ |
| 1861 | Vergleich | wegeLage: <= → < in „else if (a.kzReicht && h.children > 0 && -d <= R.kiz.erweitert + P && haushaltsFreibetrag(h) >= R.kiz.erweiter“ |
| 1861 | Vergleich | wegeLage: >= → > in „else if (a.kzReicht && h.children > 0 && -d <= R.kiz.erweitert + P && haushaltsFreibetrag(h) >= R.kiz.erweiter“ |
| 1866 | Vergleich | wegeLage: > → >= in „const key = a.kzOffen ? (a.wg > 0 \|\| a.wgOffen ? 'ggeld.vorrang' : 'ggeld.vorrangKiz') : 'ggeld.vorrangWg';“ |
| 1883 | Vergleich | bildungTeilhabe: > → >= in „const nurJung = h.kids === 0 && h.young > 0;“ |
| 1889 | Vergleich | bildungTeilhabe: > → >= in „: h.young === 0 && h.kids > 0 && h.kidsU6 === h.kids ? ['but.inhaltKlein', { teil: eur(R.but.teilhabeMonat) }]“ |
| 1939 | Vergleich | uvgKarte: > → >= in „if (h.kids === 0) return mk(id, 'nein', 'keinKind', [[h.young > 0 ? 'uvg.volljaehrig' : 'uvg.keinKind']]);“ |
| 1943 | Vergleich | uvgKarte: > → >= in „if (!(h.waisen > 0)) return mk(id, 'nein', 'vorausFehlt', [['uvg.unterhalt']]);“ |
| 1958 | Vergleich | uvgKarte: > → >= in „const kindTx = h.kindEink > 0 && h.kids14 > 0 ? [['uvg.kindEink', { wk: eur(R.uvg.wk), az: eur(R.uvg.azubi) }]“ |
| 1958 | Vergleich | uvgKarte: > → >= in „const kindTx = h.kindEink > 0 && h.kids14 > 0 ? [['uvg.kindEink', { wk: eur(R.uvg.wk), az: eur(R.uvg.azubi) }]“ |
| 1964 | Vergleich | uvgKarte: > → >= in „if (h.kids === 1 && anr >= hoch) return mk(id, 'nein', 'vorausFehlt', [h.waisen > 0 ? ['uvg.genugW', { u: eur(“ |
| 1965 | Vergleich | uvgKarte: >= → > in „if (h.uvgKindAnr > 0 && anr + h.uvgKindAnr >= hoch) return mk(id, 'nein', 'vorausFehlt', [['uvg.kindEinkGenug'“ |
| 1971 | Vergleich | uvgKarte: > → >= in „const teil = anr > 0 ? [h.waisen > 0 ? ['uvg.teilW', { u: eur(anr) }] : ['uvg.teil', { u: eur(anr) }]] : [];“ |
| 1978 | Vergleich | uvgKarte: > → >= in „if (h.uvgKindAnr > 0 \|\| (kindTx.length && h.kids === 1 && h.kindEink > R.uvg.wk)) return mk(id, 'vielleicht', “ |
| 2002 | Vergleich | gsaEinkommen: > → >= in „const nettos = pers.map((x) => (h.liste ? x[2] : sumB > 0 ? h.netto * x[1] / sumB : h.netto / pers.length));“ |
| 2063 | Vergleich | hilfeLebensunterhalt: > → >= in „const rente2 = h.liste ? (h.pers \|\| []).some((x) => x[5] === 2 && x[0] === 'rente' && x[1] > 0) : h.art2 === '“ |
| 2081 | Vergleich | hilfeLebensunterhalt: < → <= in „kindEigen < R.regelbedarf.kind0 + h.miete / h.persons - R.grundsicherung.sicherAb;“ |
| 2089 | Vergleich | hilfeLebensunterhalt: < → <= in „if (base.level === 'nein' \|\| base.level === 'na') return mk(id, base.level, base.hl, base.tx.filter((t) => HLU“ |
| 2091 | Vergleich | hilfeLebensunterhalt: > → >= in „const extra = (ohneG ? [['hlu.keinG']] : []).concat(h.kids > 0 ? [['hlu.kinder']] : [], h.hhAndere === 'wg' ? “ |
| 2092 | Vergleich | ohneBetrag: < → <= in „const ohneBetrag = (key) => mk(id, 'vielleicht', 'vielleicht', [[lage]].concat(key ? [[key]] : [], base.tx.fil“ |
| 2100 | Vergleich | hilfeLebensunterhalt: < → <= in „const r = mk(id, 'vielleicht', 'vielleicht', [[lage]].concat(base.tx.filter((t) => HLU_WEG.indexOf(t[0]) < 0),“ |
| 2162 | Vergleich | grundsicherungAlter: > → >= in „const hatRente = (h.pers \|\| []).some((x) => x[0] === 'rente' && x[1] > 0);“ |
| 2172 | Vergleich | grundsicherungAlter: > → >= in „!eigen && h.miete > 0 ? [['kdu.angemessen']] : []);“ |
| 2186 | Vergleich | grundsicherungAlter: >= → > in „if (luecke >= R.grundsicherung.sicherAb) {“ |
| 2188 | Vergleich | grundsicherungAlter: >= → > in „const sch = offen ? ['schaetz.mind', { a: eur(lo) }] : hi - lo >= 10 && lo >= 10 ? ['schaetz.spanne', { a: eur“ |
| 2188 | Vergleich | grundsicherungAlter: >= → > in „const sch = offen ? ['schaetz.mind', { a: eur(lo) }] : hi - lo >= 10 && lo >= 10 ? ['schaetz.spanne', { a: eur“ |
| 2188 | Vergleich | grundsicherungAlter: >= → > in „const sch = offen ? ['schaetz.mind', { a: eur(lo) }] : hi - lo >= 10 && lo >= 10 ? ['schaetz.spanne', { a: eur“ |
| 2189 | Vergleich | grundsicherungAlter: >= → > in „const sicher = ja && lueckeN >= R.grundsicherung.sicherAb;“ |
| 2190 | Vergleich | grundsicherungAlter: >= → > in „r = mk(id, sicher ? 'ja' : 'vielleicht', sicher ? 'ja' : 'vielleicht', bedarfTx(lueckeN >= R.grundsicherung.si“ |
| 2191 | Vergleich | grundsicherungAlter: > → >= in „} else if (luecke > -(R.grundsicherung.knappPuffer + offen + pvOffen + (eigen \|\| h.kidsAlter ? 0 : Math.max(0,“ |
| 2198 | Vergleich | grundsicherungAlter: > → >= in „if (!eigen && h.adults === 2 && ((h.erwerb2 && h.brutto2 > 0) \|\| h.art2 === 'alg' \|\| h.young > 0 \|\| h.kids14 >“ |
| 2235 | Vergleich | bafZahl: >= → > in „const bafZahl = (bedarf, anr) => { const x = Math.round(bedarf - anr); return x >= BAF.minZahlung ? x : 0; };“ |
| 2238 | Vergleich | bafBedarf: >= → > in „const famMoeglich = !ich \|\| h.adults === 2 \|\| !(h.alterJahre >= 25);“ |
| 2249 | Vergleich | bafPers: > → >= in „return h.pers.map((x, i) => ({ art: x[0], b: x[1], n: h.brutto > 0 ? h.netto * x[1] / h.brutto : (i === 0 ? h.“ |
| 2273 | Vergleich | bafEink: >= → > in „if (L.indexOf(x) >= 0 \|\| x.art === 'ohne') return;“ |
| 2329 | Vergleich | bafSchaetz: < → <= in „if (max < BAF.minZahlung) return null;“ |
| 2330 | Vergleich | bafSchaetz: < → <= in „if (min < BAF.minZahlung) return ['schaetz.bis', { b: eur(b) }];“ |
| 2331 | Vergleich | bafSchaetz: >= → > in „return a >= b ? ['schaetz.eins', { a: eur(a) }] : ['schaetz.spanne', { a: eur(a), b: eur(b) }];“ |
| 2345 | Vergleich | bafAnrElternSpanne: <= → < in „for (let k = 0; k <= ns; k++) {“ |
| 2372 | Vergleich | bafSchaetzIch: >= → > in „const beginnAb30 = h.gruppe === '40-49' \|\| (ab30 && h.alterJahre >= 37);“ |
| 2391 | Vergleich | bafoeg0: <= → < in „if (e21.ja <= fb) return mk(id, 'ja', 'ja', [['bafoeg.kindJa', p]].concat(bafSchaetzKind(h)));“ |
| 2399 | Vergleich | bafoeg0: <= → < in „if (kleinste <= bafoegNullGrenze(R.bafoeg.bedarfMax)) {“ |
| 2419 | Vergleich | bafoeg0: > → >= in „if (vermUeber / R.bafoeg.bwzMonate > bafoegNullGrenze(bedarfIch)) return mk(id, 'nein', 'vermHoch', [['bafoeg.“ |
| 2423 | Vergleich | bafoeg0: > → >= in „if (vermUeber > 0) return mk(id, 'vielleicht', 'vielleicht', [['bafoeg.vermTeil', { verm: eur(vermGrenze), mon“ |
| 2498 | Vergleich | erwerbsminderungsrente: > → >= in „const hatRente = (h.pers \|\| []).some((x) => x[0] === 'rente' && x[1] > 0);“ |
| 2528 | Vergleich | emrenteJung: >= → > in „if (h.wfbm) return h.wfbmJahre >= 20 ? mk(id, 'ja', 'ja', [[art], ['emrente.wfbm20'], emHinzuTx(h)]) : mk(id, “ |
| 2542 | Vergleich | nettoSpanne: > → >= in „const nettoSpanne = (b, nettoIII) => [R.alg.netto[0], Math.max(b <= R.alg.kleinBis ? R.alg.nettoKlein : R.alg.“ |
| 2564 | Vergleich | hat: > → >= in „const pers = h.pers \|\| [], hat = (p) => pers.some((x, i) => x[0] === 'rente' && x[1] > 0 && (h.liste ? x[5] ==“ |
| 2571 | Vergleich | alg10: > → >= in „if (h.art1 === 'alg' \|\| (h.adults === 2 && h.art2 === 'alg') \|\| (h.pers \|\| []).some((x) => x[0] === 'alg' && x“ |
| 2596 | Vergleich | alg10: > → >= in „const algAlterOffen = h.adults === 2 && R.alg.dauer.some((r) => r[1] > 0 && h.algMonate >= r[0]);“ |
| 2596 | Vergleich | alg10: >= → > in „const algAlterOffen = h.adults === 2 && R.alg.dauer.some((r) => r[1] > 0 && h.algMonate >= r[0]);“ |
| 2598 | Vergleich | alg10: >= → > in „const row = R.alg.dauer.find((r) => h.algMonate >= r[0] && h.alterJahre >= r[1]);“ |
| 2601 | Vergleich | alg10: > → >= in „if (h.lohnVorher > 0) {“ |
| 2622 | Vergleich | alg10: >= → > in „tx.push(lo >= hi ? ['schaetz.eins', { a: eur(hi) }] : ['schaetz.spanne', { a: eur(lo), b: eur(hi) }]);“ |
| 2637 | Vergleich | krankengeld: > → >= in „if (h.art1 === 'kg' \|\| (h.adults === 2 && h.art2 === 'kg') \|\| (h.pers \|\| []).some((x) => x[0] === 'kg' && x[1]“ |
| 2643 | Vergleich | krankengeld: > → >= in „if (h.lohnVorher > 0 && h.lohnVorher <= h.minijob) return mk(id, 'nein', 'vorausFehlt', [['krank.minijob', { m“ |
| 2649 | Vergleich | krankengeld: > → >= in „const rente = (h.pers \|\| []).some((x, i) => x[0] === 'rente' && x[1] > 0 && (h.liste ? x[5] : i + 1) === 1);“ |
| 2650 | Vergleich | krankengeld: >= → > in „if (rente) tx.unshift([h.heute >= 2027 ? 'krank.rente27' : 'krank.rente']);“ |
| 2651 | Vergleich | krankengeld: >= → > in „if (h.heute >= 2027) tx.push(['krank.ende27']);“ |
| 2652 | Vergleich | krankengeld: > → >= in „if (h.lohnVorher > 0) {“ |
| 2674 | Vergleich | elterngeldBerechnen: < → <= in „if (n < E.grenzeUnten) q = Math.min(1, E.satz + Math.floor((E.grenzeUnten - n) / 2) * 0.001);“ |
| 2675 | Vergleich | elterngeldBerechnen: > → >= in „else if (n > E.grenzeOben) q = Math.max(E.satzHoch, E.satz - Math.floor((n - E.grenzeOben) / 2) * 0.001);“ |
| 2679 | Vergleich | elterngeldBerechnen: > → >= in „let kern = o.nach > 0 ? Math.min(E.max, q * Math.max(0, Math.min(n, E.deckel) - Math.max(0, o.nach - E.pausch)“ |
| 2704 | Vergleich | egNettoAmtlich: <= → < in „if (brutto <= P.uebergang) return netto;“ |
| 2710 | Vergleich | elterngeld: > → >= in „if ((h.pers \|\| []).some((x) => x[0] === 'eg' && x[1] > 0)) return mk(id, 'na', 'na', [['eg.na']]);“ |
| 2721 | Vergleich | elterngeld: > → >= in „if (!(jahrArbeit > R.eg.einkommenGrenze) \|\| (r.level !== 'ja' && r.level !== 'vielleicht')) return r;“ |
| 2731 | Vergleich | elterngeld0: > → >= in „if (kinder > 1) tx.push(['eg.mehrlingeOhne', mehr]);“ |
| 2738 | Vergleich | elterngeld0: > → >= in „const vor = egNettoAmtlich(h, h.egVor, false), nach = h.egNach > 0 ? egNettoAmtlich(h, h.egNach, true) : h.egN“ |
| 2744 | Vergleich | elterngeld0: > → >= in „if (h.egNach > 0) {“ |
| 2746 | Vergleich | elterngeld0: <= → < in „tx.push([kern <= R.eg.min ? 'eg.teilzeitMin' : 'eg.teilzeit', { nach: eur(h.egNach), deckel: eur(R.eg.deckel),“ |
| 2750 | Vergleich | elterngeld0: > → >= in „if (kinder > 1) tx.push([kinder >= 3 ? 'eg.mehrlingeDrei' : 'eg.mehrlinge', mehr]);“ |
| 2750 | Vergleich | elterngeld0: >= → > in „if (kinder > 1) tx.push([kinder >= 3 ? 'eg.mehrlingeDrei' : 'eg.mehrlinge', mehr]);“ |
| 2751 | Vergleich | elterngeld0: >= → > in „if (geschw >= 2) tx.push(['eg.geschwister', { min: eur(R.eg.bonusMin) }]);“ |
| 2774 | Vergleich | hilfeZurPflege: < → <= in „if (h.pflegegrad < 1 && !h.pflegeAntrag) return mk(id, 'nein', 'vorausFehlt', [['hzp.keine']]);“ |
| 2815 | Vergleich | mutterschaftsgeld: > → >= in „const lohn = pers.filter((x) => x[0] === 'lohn' && x[1] > 0 && !x[4]), selbst = pers.some((x) => x[0] === 'loh“ |
| 2815 | Vergleich | mutterschaftsgeld: > → >= in „const lohn = pers.filter((x) => x[0] === 'lohn' && x[1] > 0 && !x[4]), selbst = pers.some((x) => x[0] === 'loh“ |
| 2816 | Vergleich | mutterschaftsgeld: > → >= in „const alg = pers.some((x) => x[0] === 'alg' && x[1] > 0), kg = pers.some((x) => x[0] === 'kg' && x[1] > 0);“ |
| 2816 | Vergleich | mutterschaftsgeld: > → >= in „const alg = pers.some((x) => x[0] === 'alg' && x[1] > 0), kg = pers.some((x) => x[0] === 'kg' && x[1] > 0);“ |
| 2825 | Vergleich | mutterschaftsgeld: <= → < in „if (lohn.some((x) => x[1] <= h.minijob)) tx.push(['mu.minijob', p]);“ |
| 2837 | Vergleich | kinderkrankengeld: > → >= in „if (!pers.some((x) => x[0] === 'lohn' && x[1] > h.minijob)) return mk(id, 'nein', 'vorausFehlt', [['kkg.ohne']“ |
| 2840 | Vergleich | kinderkrankengeld: >= → > in „const T = h.heute >= 2027 ? R.kkg[2027] : R.kkg[2026];“ |
| 2868 | Vergleich | blindenhilfe: > → >= in „if (vermSGB12(h) > R.grundsicherung.schonAllein * h.adults + 500 * h.children) return mk(id, 'nein', 'vermHoch“ |
| 2870 | Vergleich | blindenhilfe: <= → < in „const tx = [h.netto <= grenze ? ['blh.unter', { grenze: eur(grenze) }] : ['blh.ueber', { grenze: eur(grenze), “ |
| 2876 | Vergleich | blindenhilfe: >= → > in „const nw60 = h.land === 'NW' && h.bhPerson !== 'erwVor25' && h.adults === 1 && h.alterJahre >= R.landBlind.nw.“ |
| 2883 | Vergleich | blindenhilfe: >= → > in „if (landB && h.bhPerson !== 'minder' && !(h.pflegegrad >= 2 && h.land !== 'BY')) {“ |
| 2894 | Vergleich | blindenhilfe: >= → > in „if (h.pflegegrad >= 2) tx.push(['blh.pflege']);“ |
| 2930 | Vergleich | asylbewerber0: < → <= in „if (lueckeHoch < -R.grundsicherung.knappPuffer) return mk(id, 'nein', 'einkoHoch', tx);“ |
| 2932 | Vergleich | asylbewerber0: < → <= in „if (vermUeber > 0 \|\| h.netto > 0 \|\| luecke < R.grundsicherung.sicherAb) return mk(id, 'vielleicht', 'vielleich“ |
| 2948 | Vergleich | schwerbRente: >= → > in „if (!(j >= 1900 && j <= 2010) \|\| h.adults === 2) return mk(id, 'vielleicht', 'vielleicht', [['srente.allg', { “ |
| 2948 | Vergleich | schwerbRente: <= → < in „if (!(j >= 1900 && j <= 2010) \|\| h.adults === 2) return mk(id, 'vielleicht', 'vielleicht', [['srente.allg', { “ |
| 2949 | Vergleich | schwerbRente: <= → < in „const frei = j <= 1951 ? R.srente.bis1951 : j >= 1964 ? R.srente.frei : R.srente.frei - 2 + R.rag[j] / 12;“ |
| 2949 | Vergleich | schwerbRente: >= → > in „const frei = j <= 1951 ? R.srente.bis1951 : j >= 1964 ? R.srente.frei : R.srente.frei - 2 + R.rag[j] / 12;“ |
| 2997 | Vergleich | pauschbetrag: < → <= in „if (h.alter \|\| h.netto * 12 < gfbFuer(h.heute)) tx.push(['pausch.steuer']);“ |
| 2998 | Vergleich | pauschbetrag: < → <= in „if (g === 'H' && h.pflegegrad < 2) tx.push(['pflege.pauschbetrag', { betrag: eur(R.pflegePausch.H) }]);“ |
| 3000 | Vergleich | pauschbetrag: >= → > in „return !g && h.blind === 'blind' && !(h.pflegegrad >= 4) ? mk(id, 'vielleicht', 'vielleicht', tx) : mk(id, 'ja“ |
| 3025 | Vergleich | ausweis0: >= → > in „if (gdbEff(h) && g >= 30 && h.alter && h.adults === 1) return mk(id, 'nein', 'vorausFehlt', [['ausweis.niedrig“ |
| 3053 | Vergleich | blindengeld0: >= → > in „const fest = h.bhPerson === 'minder' ? LB.kind[h.land] : nwAlter ? (nwAlter >= LB.nw.alter ? LB.nw.ab60 : R.bl“ |
| 3057 | Vergleich | blindengeld0: >= → > in „return mk(id, 'ja', 'ja', [t1].concat(h.pflegegrad >= 2 ? [['blindengeld.pflegeLand']] : []));“ |
| 3065 | Vergleich | blindengeld0: >= → > in „return mk(id, 'ja', 'ja', [['blindengeld.landJa', { von: eur(R.landBlind.von), bis: eur(R.landBlind.bis) }], b“ |
| 3086 | Vergleich | je: <= → < in „const je = (b, ab) => { const o = {}; for (let g = 1; g <= 5; g++) o[g] = g >= ab ? (typeof b === 'object' ? b“ |
| 3086 | Vergleich | je: >= → > in „const je = (b, ab) => { const o = {}; for (let g = 1; g <= 5; g++) o[g] = g >= ab ? (typeof b === 'object' ? b“ |
| 3109 | Vergleich | pflegeFuer: >= → > in „pg = [1, 2, 3, 4, 5].indexOf(Number(pg)) >= 0 ? Number(pg) : 0;“ |
| 3110 | Vergleich | pflegeFuer: >= → > in „return pflegeLeistungen().filter((l) => pg >= l.ab && (pg > 0 \|\| l.ab === 0))“ |
| 3110 | Vergleich | pflegeFuer: > → >= in „return pflegeLeistungen().filter((l) => pg >= l.ab && (pg > 0 \|\| l.ab === 0))“ |
| 3133 | Vergleich | pflegeplus: >= → > in „if (h.wohnform === 'heim' && h.pflegegrad >= 2) return mk(id, 'vielleicht', 'vielleicht', [['pflege.wohnform',“ |
| 3194 | Vergleich | zuzahlung: >= → > in „if (gdbNum(h) >= 60 \|\| h.pflegegrad >= 3) tx.push(['zuzahl.chron']);“ |
| 3194 | Vergleich | zuzahlung: >= → > in „if (gdbNum(h) >= 60 \|\| h.pflegegrad >= 3) tx.push(['zuzahl.chron']);“ |
| 3197 | Vergleich | zuzahlung: >= → > in „if (gdbEff(h) === 'H' \|\| h.mzAG \|\| h.blind === 'blind' \|\| h.pflegegrad >= 3) tx.push(['zuzahl.fahrt']);“ |
| 3264 | Vergleich | gr: <= → < in „if (w.plus1 && h.persons <= 1) g += w.plus1; else if (w.plus2 && h.persons === 2) g += w.plus2;“ |
| 3277 | Vergleich | stufenTx: <= → < in „const du = ST.find((x) => jahr <= gS(x[1])), vl = ST.find((x) => nachAbzug <= gS(x[1]));“ |
| 3277 | Vergleich | stufenTx: <= → < in „const du = ST.find((x) => jahr <= gS(x[1])), vl = ST.find((x) => nachAbzug <= gS(x[1]));“ |
| 3280 | Vergleich | wbs: > → >= in „const gdS = gdbNum(h), pgS = h.pflegegrad > 0;“ |
| 3281 | Vergleich | wbs: >= → > in „const freiS = (gdS === 100 \|\| (gdS >= 80 && pgS) ? R.wbs.schwerbFreiHoch : gdS >= 50 && pgS ? R.wbs.schwerbFre“ |
| 3281 | Vergleich | wbs: >= → > in „const freiS = (gdS === 100 \|\| (gdS >= 80 && pgS) ? R.wbs.schwerbFreiHoch : gdS >= 50 && pgS ? R.wbs.schwerbFre“ |
| 3282 | Vergleich | wbs: <= → < in „if (jahr <= grenze) return mk(id, 'ja', 'ja', [['wbs.landGrenze', { land, grenze: eur(grenze), stand: L.stand “ |
| 3285 | Vergleich | wbs: > → >= in „const gdL = gdbNum(h), pgL = h.pflegegrad > 0;“ |
| 3286 | Vergleich | wbs: >= → > in „const freiL = (gdL === 100 \|\| (gdL >= 80 && pgL) ? R.wbs.schwerbFreiHoch : gdL >= 50 && pgL ? R.wbs.schwerbFre“ |
| 3286 | Vergleich | wbs: >= → > in „const freiL = (gdL === 100 \|\| (gdL >= 80 && pgL) ? R.wbs.schwerbFreiHoch : gdL >= 50 && pgL ? R.wbs.schwerbFre“ |
| 3287 | Vergleich | wbs: > → >= in „if (L.hoch && (jahr - wkW) * (1 - R.wbs.maxAbzug) - freiL > grenze * L.hoch * 1.05) return mk(id, 'nein', 'ein“ |
| 3291 | Vergleich | wbs: <= → < in „return jahr <= bund ? mk(id, 'ja', 'ja', [['wbs.landJa', { grenze: eur(bund) }], ['wbs.landStelle']]) : mk(id,“ |
| 3303 | Vergleich | wbs: >= → > in „const frei = (gd >= 50 ? R.wbs.byFreiGdb : 0) + (h.bhWeitere \|\| 0) * R.wbs.byFreiGdb + (h.uzTitel ? uzJahr : M“ |
| 3308 | Vergleich | wbs: <= → < in „if (netto <= grenze) return mk(id, 'vielleicht', 'vielleicht', [['wbs.rand', { grenze: eur(grenze) }], ['wbs.a“ |
| 3309 | Vergleich | wbs: <= → < in „if (netto <= max) return mk(id, 'vielleicht', 'vielleicht', [['wbs.gebiet', { grenze: eur(grenze), max: eur(ma“ |
| 3465 | Vergleich | uzHinweise: > → >= in „if (!(h.uzBetrag > 0)) return;“ |
| 3490 | Vergleich | zukunft: > → >= in „if (!(betrag > 0) && (krg.level === 'ja' \|\| krg.level === 'vielleicht') && (h.krankWochen === 'unter6' \|\| h.kr“ |
| 3490 | Vergleich | zukunft: > → >= in „if (!(betrag > 0) && (krg.level === 'ja' \|\| krg.level === 'vielleicht') && (h.krankWochen === 'unter6' \|\| h.kr“ |
| 3491 | Vergleich | zukunft: > → >= in „if (!(betrag > 0) && eg.level === 'ja' && h.baby === 'bald' && h.adults === 1 && h.egVor != null && !(h.egNach“ |
| 3491 | Vergleich | zukunft: > → >= in „if (!(betrag > 0) && eg.level === 'ja' && h.baby === 'bald' && h.adults === 1 && h.egVor != null && !(h.egNach“ |
| 3492 | Vergleich | zukunft: > → >= in „if (!quelle \|\| !(betrag > 0)) return null;“ |
| 3496 | Vergleich | zukunft: > → >= in „return { h: derive(inp2), quelle, betrag, ohneLohn: h.art1 === 'lohn' && b1 > 0 };“ |
| 3530 | Vergleich | kartenHinweise: >= → > in „else if (r.id === 'kindergeld' && h.heute >= 2027 && (r.level === 'ja' \|\| r.level === 'vielleicht' \|\| r.level “ |
| 3560 | Vergleich | besondere: > → >= in „if (h.autoWert > R.autoPruefen && !h.autoBraucht && (id === 'ggeld' \|\| id === 'kiz')) { kappe(r); zu(r, 'auto.“ |
| 3562 | Vergleich | besondere: > → >= in „if (h.autoWert > R.autoPruefen && !h.autoBraucht && !h.mzG && !h.mzAG && (id === 'gsa' \|\| id === 'hlu' \|\| id =“ |
| 3577 | Vergleich | besondere: > → >= in „if (id === 'ggeld' && ((h.adults === 1 && h.children > 0) \|\| h.uzBetrag > 0)) zu(r, 'ggeld.umgang');“ |
| 3577 | Vergleich | besondere: > → >= in „if (id === 'ggeld' && ((h.adults === 1 && h.children > 0) \|\| h.uzBetrag > 0)) zu(r, 'ggeld.umgang');“ |
| 3587 | Vergleich | bafUnsicher: < → <= in „if (i < 0) return tx;“ |
| 3591 | Vergleich | bafUnsicher: < → <= in „const neu = ps && ps[1].a.eur < b.eur ? ['schaetz.spanne', { a: ps[1].a, b }] : ps ? tx[i] : ['schaetz.bis', {“ |
| 3598 | Vergleich | evaluate: > → >= in „if (!(lv > 0 \|\| av > 0)) return out;“ |
| 3598 | Vergleich | evaluate: > → >= in „if (!(lv > 0 \|\| av > 0)) return out;“ |
| 3600 | Vergleich | evaluate: > → >= in „const p2 = lv > 0 ? evaluateKern(Object.assign({}, inp, ohne, { vermoegen: vm + lv })) : null;“ |
| 3601 | Vergleich | evaluate: > → >= in „const p3 = av > 0 ? evaluateKern(Object.assign({}, inp, ohne, { vermoegen: vm + lv + av })) : null;“ |
| 3680 | Vergleich | kizBezugAnwenden: > → >= in „if (gg.level === 'ja' && (!(rest > R.kiz.restSicher) \|\| vorrang)) { gg.level = 'vielleicht'; if (gg.hl === 'ja“ |
| 3724 | Vergleich | evaluateKern: > → >= in „const hK = kdu15 && h.miete > kdu15 ? Object.assign({}, h, { miete: kdu15 }) : h;“ |
| 3730 | Vergleich | evaluateKern: > → >= in „if (kdu && h.miete > kdu) { const ggK = grundsicherungsgeld(Object.assign({}, h, { miete: kdu })); lagen.push(“ |
| 3734 | Vergleich | evaluateKern: > → >= in „if (kdu && h.miete > kdu) {“ |
| 3750 | Vergleich | evaluateKern: >= → > in „pflegeplus(h), budgetArbeit(h), rundfunk(h, gg, gsa, { hzp, blh, baf, bab: babK, hlu }), zuzahlung(h), babK, w“ |
| 3768 | Vergleich | evaluateKern: >= → > in „const i = r.tx.findIndex((t) => HLU_VERWEIS.indexOf(t[0]) >= 0);“ |
| 3769 | Vergleich | evaluateKern: >= → > in „if (i >= 0) r.tx = r.tx.slice(0, i + 1).concat([['hlu.siehe']], r.tx.slice(i + 1));“ |
| 3777 | Vergleich | evaluateKern: >= → > in „if (zk) { const i = zus.findIndex((z) => ['z.grenzen', 'z.verfahren', 'z.stichtag'].indexOf(z[0]) >= 0); zus.s“ |
| 3777 | Vergleich | evaluateKern: < → <= in „if (zk) { const i = zus.findIndex((z) => ['z.grenzen', 'z.verfahren', 'z.stichtag'].indexOf(z[0]) >= 0); zus.s“ |

## b) Grenzen

Je Fall die Felder `"grenze"` (kurzer Name, z. B. „KiZ Mindesteinkommen Paar“) und `"seite"` (`unter`, `auf` oder `über`); mehrere Grenzen: `"grenzen": [{ "grenze": …, "seite": … }]`. Eine Grenze ist erst gut geprüft, wenn es Fälle auf beiden Seiten gibt (am besten genau darauf und knapp daneben).

| Grenze | darunter | genau darauf | darüber | beide Seiten |
|---|---|---|---|---|
| Altersgrenze 18 (UVG) | F134 | – | F133 | ja |
| Altersgrenze 6 (Schulbedarf) | F151 | – | – | **nein**, fehlt: genau darauf, darüber |
| Einkommensgrenze Elterngeld 175.000 € | F174 | – | F175 | ja |
| Elterngeld-Satz: Grenze 1.000 € (§ 2 Abs. 2 Satz 1 BEEG) | F162 | – | F163 | ja |
| Elterngeld-Satz: Grenze 1.200 € (§ 2 Abs. 2 Satz 2 BEEG) | F164 | – | F165 | ja |
| Höchstbetrag Elterngeld 1.800 € | – | – | F167 | **nein**, fehlt: darunter, genau darauf |
| Höchstbetrag Miete (Anlage 1 WoGG) | F102 | – | F103 | ja |
| Mietenstufe (Anlage 1 WoGG) | F104 | – | F105 | ja |
| Mindestbetrag 10 € (§ 21 Nr. 1 WoGG) | F101 | – | F100 | ja |
| Mindestbetrag Elterngeld 300 € | F160 | – | F161 | ja |
| Mindesteinkommen Kinderzuschlag 600 € (Alleinerziehende) | F115 | – | F116 | ja |
| Mindesteinkommen Kinderzuschlag 900 € (Paare) | F117 | – | – | **nein**, fehlt: genau darauf, darüber |
| Minijob-Grenze 2026 (603 €) | – | – | F403 | **nein**, fehlt: darunter, genau darauf |
| Minijob-Grenze 2027 (633 €) | F402 | – | – | **nein**, fehlt: genau darauf, darüber |
| Plausibilität Einnahmen mit Wohngeld 80 % (Nr. 15.01 WoGVwV) | F129 | – | F128 | ja |
| Teilzeit: Einkommen vor der Geburt höchstens 2.770 € | – | – | F168 | **nein**, fehlt: darunter, genau darauf |
| U25 (§ 7 Abs. 3 Nr. 4, § 20 Abs. 2 Satz 2 Nr. 1 SGB II) | F204 | – | F205 | ja |
| UVG ab 12: Einkommen des Elternteils 600 € | F131 | – | F132 | ja |
| Unterhalt in Höhe des UVG (299 €) | F138 | – | F137 | ja |
| Vermögen Wohngeld 60.000 € (Nr. 21.37 WoGVwV) | F145 | – | F146 | ja |
| Vermögensfreibetrag KiZ 40.000 € + 15.000 € je Person | F118, F188 | – | F119, F189 | ja |
| WBS Bayern Einkommensgrenze (Art. 4 BayWoBindG) | F190 | – | F191 | ja |
| WBS Bayern Höchstbetrag 28.300 € (Art. 11 BayWoFG) | F193 | – | F194 | ja |
| WBS NRW 23.540 € (1 Person) | F195 | – | – | **nein**, fehlt: genau darauf, darüber |
| WBS NRW Einkommensgruppe B (+40 %) | – | – | F196 | **nein**, fehlt: darunter, genau darauf |
| alg-50 | F372 | – | F373 | ja |
| alg-58 | F374 | – | F375 | ja |
| alg-anwartschaft | F369 | – | F368 | ja |
| alg-rag | F378 | F377 | F376 | ja |
| bafoeg-45 | F392 | – | F393 | ja |
| bafoeg-alter30 | – | – | F391 | **nein**, fehlt: darunter, genau darauf |
| bafoeg-vermoegen | F389 | – | F390 | ja |
| blind | F360 | – | – | **nein**, fehlt: genau darauf, darüber |
| chron-pg3 | F397 | – | – | **nein**, fehlt: genau darauf, darüber |
| em-3std | F332 | – | F333 | ja |
| em-6std | – | – | F334 | **nein**, fehlt: darunter, genau darauf |
| em-wfbm20 | F340 | – | F339 | ja |
| em-wfbm20-std | F341 | – | – | **nein**, fehlt: genau darauf, darüber |
| fahrt-900 | F350 | – | F351 | ja |
| gdb-30-gleichstellung | F346 | – | F347 | ja |
| gdb-50 | F345 | – | F348 | ja |
| gdb-60-chroniker | – | – | F349 | **nein**, fehlt: darunter, genau darauf |
| hzp-einkommen | F326 | – | F327 | ja |
| hzp-vermoegen | F328 | – | F329 | ja |
| hzp-vermoegen-paar | F330 | – | F331 | ja |
| kg-6wochen | F381 | – | F382 | ja |
| kg-78 | – | – | F385 | **nein**, fehlt: darunter, genau darauf |
| kgbeh-25 | F364 | – | F365 | ja |
| m4-36 | F310 | – | – | **nein**, fehlt: genau darauf, darüber |
| minijob-alg | F379 | – | F380 | ja |
| minijob-kg | F386 | – | – | **nein**, fehlt: genau darauf, darüber |
| pg-12,5 | F300 | – | F301 | ja |
| pg-27 | F302 | – | F303 | ja |
| pg-47,5 | F304 | – | F305 | ja |
| pg-70 | F306 | – | F307 | ja |
| pg-90 | F308 | – | F309 | ja |
| pg-faktor | – | – | F314 | **nein**, fehlt: darunter, genau darauf |
| pg-inkontinenz | F315 | – | F316 | ja |
| pg-kind18 | F312 | – | – | **nein**, fehlt: genau darauf, darüber |
| pg-m5-haeufigkeit | F319 | – | F320 | ja |
| pg-mobilitaet | F317 | – | – | **nein**, fehlt: genau darauf, darüber |
| pg-sonde | – | – | F318 | **nein**, fehlt: darunter, genau darauf |
| pg5-sonder | – | – | F311 | **nein**, fehlt: darunter, genau darauf |
| rag | F338 | F337 | F336 | ja |
| srente-jahrgang | F343 | – | F342 | ja |
| § 1 DV § 90 Abs. 2 Nr. 9 SGB XII: 10.000 € | F249 | – | F250 | ja |
| § 1 DV § 90 Abs. 2 Nr. 9 SGB XII: 2 × 10.000 € | – | – | F252 | **nein**, fehlt: darunter, genau darauf |
| § 11b Abs. 3 SGB II: 1000 € | F208 | – | F209 | ja |
| § 11b Abs. 3 SGB II: 1200 € | F210 | – | F211 | ja |
| § 11b Abs. 3 SGB II: 520 € | F206 | – | F207 | ja |
| § 11b Abs. 3 Satz 3 SGB II: 1.500 € | F213 | – | F214 | ja |
| § 12 Abs. 2 SGB II: 10.000 + 5.000 € | F228 | – | F229 | ja |
| § 12 Abs. 2 SGB II: 10000 € | F222 | – | F223 | ja |
| § 12 Abs. 2 SGB II: 12500 € | F224 | – | F225 | ja |
| § 12 Abs. 2 SGB II: 20000 € | F226 | – | F227 | ja |
| § 12 Abs. 2 SGB II: 5000 € | F220 | – | F221 | ja |
| § 12 Abs. 2 SGB II: höchstens 2 × 20.000 € | – | – | F233 | **nein**, fehlt: darunter, genau darauf |
| § 12 Abs. 2 SGB II: mindestens 20.000 + 5.000 € | F231 | – | F232 | ja |
| § 12 Abs. 2 Satz 2 SGB II: 12.500 / 20.000 € | F296 | – | – | **nein**, fehlt: genau darauf, darüber |
| § 12 Abs. 2 Satz 2 SGB II: 5.000 / 10.000 € | F230 | – | F297 | ja |
| § 12a SGB II: Bedarf durch vorrangige Leistungen gedeckt | – | – | F279 | **nein**, fehlt: darunter, genau darauf |
| § 41 Abs. 2 SGB XII: Jahrgang 1959 66 J. 2 M. | – | – | F240 | **nein**, fehlt: darunter, genau darauf |
| § 41 Abs. 2 SGB XII: Jahrgang 1960 66 J. 4 M. | F242 | – | – | **nein**, fehlt: genau darauf, darüber |
| § 41 Abs. 2 SGB XII: Jahrgang 1961 66 J. 6 M. | F241 | – | – | **nein**, fehlt: genau darauf, darüber |
| § 7 Abs. 1 Satz 4 SGB II: 5 Jahre | F269 | – | F270 | ja |
| § 7 Abs. 5 AsylbLG: 200 € je Person | F261 | – | F262 | ja |
| § 82a Abs. 1 SGB XII: 50 % RBS 1 | F245 | – | F246 | ja |
| § 9 Abs. 1 SGB II: Bedarf 1.063 € | F215 | – | F216 | ja |

Grenzfälle ohne Feld „grenze“ (nur Freitext „grenzfall“): F06, F07, F10, F12, F16, F17, F18, F23, F26, F30, F120, F121, F123, F166, F192.

## c) Leistungskarten × Einstufung × Fassung

Zelle: Fälle, in denen die App für diese Karte diese Einstufung zeigt und der Sollwert stimmt. **Lücke** = kein Fall, – = Karte gibt es in dieser Fassung nicht.
Start-Version und Vollversion zeigen dieselben Karten (siehe `test/fallbibliothek/pruefe.js`), deshalb sind ihre Spalten gleich.

| Karte | S wahrsc. | S möglic. | S unwahr. | V wahrsc. | V möglic. | V unwahr. | P wahrsc. | P möglic. | P unwahr. |
|---|---|---|---|---|---|---|---|---|---|
| Wohngeld (wohngeld) | F01, F02, F03, F04, F05, F16, F102, F103, F104, F105, F106, F107, F109, F111, F112, F113, F128, F145, F285, F410, F412, F417, F418, F420 | F06, F14, F100, F108, F143, F121, F114, F127, F129, F147, F419 | F07, F101, F110, F146, F287 | F01, F02, F03, F04, F05, F16, F102, F103, F104, F105, F106, F107, F109, F111, F112, F113, F128, F145, F285, F410, F412, F417, F418, F420 | F06, F14, F100, F108, F143, F121, F114, F127, F129, F147, F419 | F07, F101, F110, F146, F287 | F01, F02, F03, F04, F05, F16, F102, F103, F104, F105, F106, F107, F109, F111, F112, F113, F128, F145, F285, F410, F412, F417, F418, F420 | F06, F14, F100, F108, F143, F121, F114, F127, F129, F147, F419 | F07, F101, F110, F146, F287 |
| Grundsicherungsgeld (ggeld) | F14, F15, F17, F19, F29, F200, F201, F202, F203, F206, F207, F208, F209, F210, F211, F212, F213, F214, F218, F299, F220, F222, F224, F226, F228, F231, F270, F271, F275, F276, F280, F281, F282, F283, F289, F290, F295, F219, F236, F237, F238, F278 | F16, F18, F30, F204, F205, F215, F216, F230, F232, F234, F241, F272, F286, F288, F296, F279 | F20, F217, F221, F223, F225, F227, F229, F233, F240, F251, F256, F260, F265, F266, F269, F277, F297, F298 | F14, F15, F17, F19, F29, F200, F201, F202, F203, F206, F207, F208, F209, F210, F211, F212, F213, F214, F218, F299, F220, F222, F224, F226, F228, F231, F270, F271, F275, F276, F280, F281, F282, F283, F289, F290, F295, F219, F236, F237, F238, F278 | F16, F18, F30, F204, F205, F215, F216, F230, F232, F234, F241, F272, F286, F288, F296, F279 | F20, F217, F221, F223, F225, F227, F229, F233, F240, F251, F256, F260, F265, F266, F269, F277, F297, F298 | – | – | – |
| Rundfunkbeitrag-Befreiung (rundfunk) | F265, F287, F396 | F260, F290, F352, F399 | F217, F250, F255, F269, F398 | F265, F287, F396 | F260, F290, F352, F399 | F217, F250, F255, F269, F398 | F265, F287, F396 | F260, F290, F352, F399 | F217, F250, F255, F269, F398 |
| Wohnberechtigungsschein (wbs) | F190, F192, F195 | F191, F193 | F110, F111, F142, F194, F196 | F190, F192, F195 | F191, F193 | F110, F111, F142, F194, F196 | – | – | – |
| Kindergeld (kindergeld) | F133, F140, F404 | F110, F125, F142 | F141 | F133, F140, F404 | F110, F125, F142 | F141 | – | – | – |
| Kinderzuschlag (kiz) | F08, F09, F11, F118, F185, F186, F187, F188 | F13, F16, F17, F116, F120, F121, F123, F124, F126, F411, F413, F414, F415, F416 | F10, F12, F19, F20, F110, F115, F117, F119, F122, F125, F142, F189 | F08, F09, F11, F118, F185, F186, F187, F188 | F13, F16, F17, F116, F120, F121, F123, F124, F126, F411, F413, F414, F415, F416 | F10, F12, F19, F20, F110, F115, F117, F119, F122, F125, F142, F189 | – | – | – |
| Bildung und Teilhabe (but) | F08, F19, F110, F121, F150, F151 | F125, F142 | F20, F141 | F08, F19, F110, F121, F150, F151 | F125, F142 | F20, F141 | – | – | – |
| Unterhaltsvorschuss (uvg) | F19, F124, F130, F132, F134, F144 | F131, F135, F138, F139, F142, F148 | F133, F136, F137 | F19, F124, F130, F132, F134, F144 | F131, F135, F138, F139, F142, F148 | F133, F136, F137 | – | – | – |
| Grundsicherung im Alter (gsa) | F21, F22, F240, F243, F244, F245, F246, F247, F248, F249, F251, F256, F285, F298, F257, F258, F259 | F23, F242, F268, F235 | F200, F241, F250, F252, F255, F260, F267, F273, F290 | F21, F22, F240, F243, F244, F245, F246, F247, F248, F249, F251, F256, F285, F298, F257, F258, F259 | F23, F242, F268, F235 | F200, F241, F250, F252, F255, F260, F267, F273, F290 | F21, F22, F240, F243, F244, F245, F246, F247, F248, F249, F251, F253, F256, F285, F298, F257, F258, F259 | F23, F242, F268, F235 | F200, F241, F250, F252, F254, F255, F260, F267, F273, F290 |
| Hilfe zum Lebensunterhalt (hlu) | F256 | F241, F242, F259 | F200, F240, F260, F287, F290 | F256 | F241, F242, F259 | F200, F240, F260, F287, F290 | F256 | F241, F242, F254, F259 | F200, F240, F260, F287, F290 |
| BAföG (bafoeg) | **Lücke** | F389, F391, F392, F393 | F390, F394 | **Lücke** | F389, F391, F392, F393 | F390, F394 | – | – | – |
| Pflegegeld (pflege) | F24, F25, F26, F28, F301, F303, F305, F307, F309, F325 | F323, F324 | F300 | F24, F25, F26, F28, F301, F303, F305, F307, F309, F325 | F323, F324 | F300 | F24, F25, F26, F28, F301, F303, F305, F307, F309, F325 | F323, F324 | F27, F300, F321, F322 |
| Arbeitslosengeld (alg1) | F402, F403, F405, F406, F407, F408, F409, F368, F370, F371, F372, F373, F374, F375, F378, F380 | F369, F377, F379, F385 | F376 | F402, F403, F405, F406, F407, F408, F409, F368, F370, F371, F372, F373, F374, F375, F378, F380 | F369, F377, F379, F385 | F376 | – | – | – |
| Krankengeld (krankengeld) | F382, F383, F384 | F381 | F385, F386 | F382, F383, F384 | F381 | F385, F386 | – | – | – |
| Elterngeld (elterngeld) | F160, F161, F162, F163, F164, F165, F166, F167, F168, F169, F170, F171, F174 | F172, F175 | F173 | F160, F161, F162, F163, F164, F165, F166, F167, F168, F169, F170, F171, F174 | F172, F175 | F173 | – | – | – |
| Mutterschaftsgeld (mutter) | F180, F182 | F183 | F173, F181 | F180, F182 | F183 | F173, F181 | – | – | – |
| Kinderkrankengeld (kkg) | **Lücke** | F400, F401, F387, F388 | **Lücke** | **Lücke** | F400, F401, F387, F388 | **Lücke** | – | – | – |
| Hilfe zur Pflege (hzp) | **Lücke** | F326, F327, F328, F399 | F300, F329 | **Lücke** | F326, F327, F328, F399 | F300, F329 | **Lücke** | F321, F326, F327, F328, F330, F399 | F300, F329, F331 |
| Landespflegegeld (lpg) | F24, F303 | F323 | F26, F300, F301, F325 | F24, F303 | F323 | F26, F300, F301, F325 | F24, F303 | F321, F323 | F26, F300, F301, F325 |
| Asylbewerberleistungen (asylblg) | F260, F261, F267 | F30, F262, F264, F266, F268 | F200, F263, F290 | F260, F261, F267 | F30, F262, F264, F266, F268 | F200, F263, F290 | – | – | – |
| Kindergeld für erwachsene Kinder mit Behinderung (kgBeh) | F364 | **Lücke** | F365, F366 | F364 | **Lücke** | F365, F366 | F364 | **Lücke** | F365, F366 |
| Erwerbsminderungsrente (emrente) | F332, F333, F338, F339 | F335, F337, F340, F341, F385 | F334, F336 | F332, F333, F338, F339 | F335, F337, F340, F341, F385 | F334, F336 | F332, F333, F338, F339 | F335, F337, F340, F341, F385 | F334, F336 |
| Schwerbehinderten-Altersrente (srente) | **Lücke** | F342, F343, F344, F348 | F336, F345 | **Lücke** | F342, F343, F344, F348 | F336, F345 | **Lücke** | F342, F343, F344, F348 | F336, F345 |
| Eingliederungshilfe (eingl) | **Lücke** | F348, F364 | F367 | **Lücke** | F348, F364 | F367 | – | – | – |
| Behinderten-Pauschbetrag (pausch) | F307, F345, F346, F347, F348, F349, F350, F351, F352, F353, F354, F355, F356, F357, F358 | **Lücke** | F367 | F307, F345, F346, F347, F348, F349, F350, F351, F352, F353, F354, F355, F356, F357, F358 | **Lücke** | F367 | F307, F345, F346, F347, F348, F349, F350, F351, F352, F353, F354, F355, F356, F357, F358 | **Lücke** | F367 |
| Schwerbehindertenausweis (ausweis) | F348, F349, F355 | F345, F347 | F346, F357 | F348, F349, F355 | F345, F347 | F346, F357 | F348, F349, F355 | F345, F347 | F346, F357 |
| Blindengeld (blindengeld) | F358, F360, F361, F362, F363 | F359 | **Lücke** | F358, F360, F361, F362, F363 | F359 | **Lücke** | F358, F360, F361, F362, F363 | F359 | **Lücke** |
| Blindenhilfe (blh) | **Lücke** | F358, F361, F362, F363 | F360 | **Lücke** | F358, F361, F362, F363 | F360 | **Lücke** | F358, F361, F362, F363 | F360 |
| Pflege: weitere Leistungen (pflegeplus) | F301, F303 | F323 | F300 | F301, F303 | F323 | F300 | F301, F303 | F323 | F300, F321, F322 |
| Hilfen zur Arbeit (arbeit) | **Lücke** | **Lücke** | **Lücke** | **Lücke** | **Lücke** | **Lücke** | – | – | – |
| Zuzahlungsbefreiung (zuzahl) | **Lücke** | F348, F396, F397 | F398 | **Lücke** | F348, F396, F397 | F398 | **Lücke** | F348, F396, F397 | F398 |
| Berufsausbildungsbeihilfe (bab) | **Lücke** | F394 | F395 | **Lücke** | F394 | F395 | – | – | – |

S = Start-Version, V = Vollversion, P = SoLo Pflege & Rente; wahrsc. = wahrscheinlich, möglic. = möglich, unwahr. = unwahrscheinlich.

